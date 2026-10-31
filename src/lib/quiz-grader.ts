import { QuizQuestion, normalizeBlanks } from './quiz-db';
import { gradeOpenEndedAnswer } from './gemini-grader';

export function removeVietnameseAccents(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (m) => (m === 'đ' ? 'd' : 'D'));
}

export interface QuestionGradeResult {
  isCorrect: boolean;
  score: number; // 0.0 to 1.0
  feedback?: string;
  explanation?: string;
}

export async function gradeQuestionAnswer(
  question: QuizQuestion,
  studentAnswer: any
): Promise<QuestionGradeResult> {
  const content = question.content || {};
  const questionExplanation = content.explanation || question.explanation || undefined;

  switch (question.qtype) {
    case 'multiple_choice':
    case 'multi_select': {
      const isMulti = Boolean(content.multiple_answers) || question.qtype === 'multi_select';
      const marks = Number(content.marks) > 0 ? Number(content.marks) : 1.0;

      if (!isMulti) {
        const isCorrect = String(studentAnswer).trim() === String(content.correctAnswer || '').trim();
        return {
          isCorrect,
          score: isCorrect ? marks : 0.0,
          explanation: questionExplanation,
        };
      }

      // Multi-select grading
      const studentArr: string[] = Array.isArray(studentAnswer)
        ? studentAnswer
        : studentAnswer ? [String(studentAnswer)] : [];
      const correctArr: string[] = Array.isArray(content.correctAnswers)
        ? content.correctAnswers
        : content.correctAnswer ? [String(content.correctAnswer)] : [];

      const sSet = new Set(studentArr.map((s) => String(s).trim()));
      const cSet = new Set(correctArr.map((c) => String(c).trim()));

      if (cSet.size === 0) return { isCorrect: true, score: marks };

      const allowPartial = content.allow_partial_grading !== false;

      if (!allowPartial) {
        // Strict grading: exact match required
        const isExact = sSet.size === cSet.size && [...sSet].every((x) => cSet.has(x));
        return {
          isCorrect: isExact,
          score: isExact ? marks : 0.0,
          explanation: questionExplanation,
        };
      }

      // Partial grading
      let correctMatches = 0;
      for (const item of sSet) {
        if (cSet.has(item)) correctMatches++;
      }
      const mistakes = sSet.size - correctMatches;
      const ratio = Math.max(0, (correctMatches - mistakes * 0.5) / cSet.size);
      const score = Math.round(ratio * marks * 100) / 100;
      const isCorrect = ratio >= 0.99;

      return {
        isCorrect,
        score,
        explanation: questionExplanation,
      };
    }

    case 'true_false': {
      const isCorrect = Boolean(studentAnswer) === Boolean(content.correctAnswer);
      return {
        isCorrect,
        score: isCorrect ? 1.0 : 0.0,
        explanation: questionExplanation,
      };
    }

    case 'fill_in_blanks': {
      const blanks = normalizeBlanks(content.blanks);
      if (blanks.length === 0) {
        return { isCorrect: true, score: 1.0, explanation: questionExplanation };
      }

      const ignoreAccents = content.ignore_accent_marks !== false; // default true
      const allowPartial = content.allow_partial_grading !== false; // default true
      const marks = Number(content.marks) > 0 ? Number(content.marks) : 1.0;

      let correctCount = 0;

      for (let i = 0; i < blanks.length; i++) {
        const b = blanks[i];
        const studentRaw = String(
          Array.isArray(studentAnswer)
            ? studentAnswer[i]
            : studentAnswer?.[i] ?? studentAnswer?.[b.id] ?? ''
        ).trim();

        // Build list of acceptable answers:
        // When separate_boxes is true, only primary answer is allowed (no alternatives)
        const acceptableAnswers = [b.answer, ...(b.separate_boxes ? [] : b.alternatives || [])]
          .map((a) => String(a).trim())
          .filter(Boolean);

        let isMatch = false;
        for (const target of acceptableAnswers) {
          if (ignoreAccents) {
            if (
              removeVietnameseAccents(studentRaw.toLowerCase()) ===
              removeVietnameseAccents(target.toLowerCase())
            ) {
              isMatch = true;
              break;
            }
          } else {
            if (studentRaw.toLowerCase() === target.toLowerCase()) {
              isMatch = true;
              break;
            }
          }
        }

        if (isMatch) {
          correctCount++;
        }
      }

      const fraction = correctCount / blanks.length;
      const isAllCorrect = correctCount === blanks.length;
      const finalScore = allowPartial
        ? Math.round(fraction * marks * 100) / 100
        : isAllCorrect
        ? marks
        : 0.0;

      return {
        isCorrect: isAllCorrect,
        score: finalScore,
        explanation: questionExplanation,
      };
    }

    case 'open_ended': {
      const grading = await gradeOpenEndedAnswer({
        questionTitle: question.title,
        questionPrompt: content.prompt || question.title,
        studentAnswer: String(studentAnswer || ''),
        sampleAnswer: content.sampleAnswer,
        rubric: content.rubric,
        minWords: content.minWords !== undefined ? Number(content.minWords) : 5,
        maxWords: content.maxWords !== undefined ? Number(content.maxWords) : 100,
      });

      return {
        isCorrect: grading.isCorrect,
        score: grading.score,
        feedback: grading.feedback,
        explanation: questionExplanation,
      };
    }

    case 'passage': {
      // Child questions inside passage
      const children: QuizQuestion[] = content.questions || [];
      if (children.length === 0) return { isCorrect: true, score: 1.0 };

      let totalScore = 0;
      const childAnswers: Record<string, any> =
        typeof studentAnswer === 'object' && studentAnswer !== null ? studentAnswer : {};

      for (const child of children) {
        const res = await gradeQuestionAnswer(child, childAnswers[child.id]);
        totalScore += res.score;
      }

      const avgScore = totalScore / children.length;
      return {
        isCorrect: avgScore >= 0.7,
        score: Math.round(avgScore * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'drag_and_drop': {
      // content.slots: Record<string, string> or content.blanks: string[]
      const slots: Record<string, string> = content.slots || {};
      const blanks: string[] = content.blanks || [];
      const expectedKeys =
        Object.keys(slots).length > 0
          ? Object.keys(slots)
          : blanks.map((_: any, i: number) => String(i));
      if (expectedKeys.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const k of expectedKeys) {
        const expected = slots[k] || blanks[Number(k)] || '';
        const studentVal = String(studentAnswer?.[k] || studentAnswer?.[Number(k)] || '').trim();
        if (studentVal.toLowerCase() === expected.toLowerCase()) {
          matches++;
        }
      }

      const score = matches / expectedKeys.length;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'dropdown': {
      // content.dropdowns or content.blanks or content.slots
      const dropdowns = content.dropdowns || {};
      const blanks = content.blanks || [];
      const expectedKeys =
        Object.keys(dropdowns).length > 0
          ? Object.keys(dropdowns)
          : blanks.map((_: any, i: number) => String(i));
      if (expectedKeys.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const k of expectedKeys) {
        const expected = dropdowns[k]?.correct || blanks[Number(k)] || '';
        const studentVal = String(studentAnswer?.[k] || studentAnswer?.[Number(k)] || '').trim();
        if (studentVal.toLowerCase() === expected.toLowerCase()) {
          matches++;
        }
      }

      const score = matches / expectedKeys.length;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'categorize': {
      // Strictly sanitize categories and items to avoid scoring phantom or corrupted entries
      const categories: string[] = Array.isArray(content?.categories)
        ? content.categories
            .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
            .filter(Boolean)
        : [];
      const rawItems = Array.isArray(content?.items) ? content.items : [];
      const items: Array<{ id: string; correctCategory: string }> = rawItems
        .filter(
          (i: any) =>
            i &&
            typeof i === 'object' &&
            !Array.isArray(i) &&
            typeof i.text === 'string' &&
            i.text.trim()
        )
        .map((i: any, idx: number) => ({
          id: String(i.id || `cat_item_${idx}`),
          correctCategory: String(i.correctCategory || '').trim(),
        }))
        .filter((i: any) => categories.includes(i.correctCategory));

      if (items.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const item of items) {
        if (studentAnswer?.[item.id] === item.correctCategory) {
          matches++;
        }
      }

      const score = matches / items.length;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'reorder': {
      // content.correctOrder: string[]
      const correctOrder: string[] = content.correctOrder || [];
      const studentOrder: string[] = Array.isArray(studentAnswer) ? studentAnswer : [];

      if (correctOrder.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (let i = 0; i < correctOrder.length; i++) {
        if (studentOrder[i] === correctOrder[i]) {
          matches++;
        }
      }

      const isPartial = content.allow_partial_grading !== false;
      const score = isPartial
        ? matches / correctOrder.length
        : matches === correctOrder.length
        ? 1.0
        : 0.0;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'match': {
      // content.pairs: Array<{ left: string, right: string }>
      const pairs: Array<{ left: string; right: string }> = content.pairs || [];
      if (pairs.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const pair of pairs) {
        if (studentAnswer?.[pair.left] === pair.right) {
          matches++;
        }
      }

      const score = matches / pairs.length;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'hot_text': {
      const correctChoices: string[] = content.correctChoices || [];
      const correctIndices: number[] = content.correctIndices || [];

      if (correctChoices.length > 0) {
        const sArr: string[] = Array.isArray(studentAnswer)
          ? studentAnswer.map((s) => String(s).trim().toLowerCase())
          : studentAnswer
          ? [String(studentAnswer).trim().toLowerCase()]
          : [];
        const cSet = new Set(correctChoices.map((c) => c.trim().toLowerCase()));
        const sSet = new Set(sArr);

        if (cSet.size === 0) return { isCorrect: true, score: 1.0 };
        let matches = 0;
        for (const item of sSet) {
          if (cSet.has(item)) matches++;
        }
        const mistakes = sSet.size - matches;
        const score = Math.max(0, (matches - mistakes * 0.5) / cSet.size);
        return {
          isCorrect: score >= 0.99,
          score: Math.round(score * 100) / 100,
          explanation: questionExplanation,
        };
      }

      const studentIndices: number[] = Array.isArray(studentAnswer) ? studentAnswer : [];
      const cSet = new Set(correctIndices);
      const sSet = new Set(studentIndices);

      if (cSet.size === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const idx of sSet) {
        if (cSet.has(idx)) matches++;
      }
      const mistakes = sSet.size - matches;
      const score = Math.max(0, (matches - mistakes * 0.5) / cSet.size);

      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'match_table_grid': {
      // content.correctGrid: Record<string, string> -> rowId: colId
      const correctGrid = content.correctGrid || {};
      const keys = Object.keys(correctGrid);
      if (keys.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const row of keys) {
        if (studentAnswer?.[row] === correctGrid[row]) {
          matches++;
        }
      }

      const isPartial = content.allow_partial_grading !== false;
      const score = isPartial
        ? matches / keys.length
        : matches === keys.length
        ? 1.0
        : 0.0;
      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'labeling': {
      // content.labels: Array<{ id: string, name: string, pinId: string }>
      const pins: Array<{ id: string; correctLabel: string }> = content.pins || [];
      if (pins.length === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const pin of pins) {
        if (
          String(studentAnswer?.[pin.id] || '').trim().toLowerCase() ===
          String(pin.correctLabel || '').trim().toLowerCase()
        ) {
          matches++;
        }
      }

      const isPartial = content.allow_partial_grading !== false;
      const score = isPartial
        ? matches / pins.length
        : matches === pins.length
        ? 1.0
        : 0.0;

      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    case 'hotspot': {
      // content.hotspots: Array<{ id: string, isCorrect: boolean }>
      const hotspots: Array<{ id: string; isCorrect: boolean }> = content.hotspots || [];
      const correctIds = new Set(hotspots.filter((h) => h.isCorrect).map((h) => h.id));
      const studentIds = new Set(
        Array.isArray(studentAnswer)
          ? studentAnswer
          : studentAnswer
          ? [studentAnswer]
          : []
      );

      if (correctIds.size === 0) return { isCorrect: true, score: 1.0 };

      let matches = 0;
      for (const id of studentIds) {
        if (correctIds.has(id)) matches++;
      }
      const mistakes = studentIds.size - matches;

      const isPartial = content.allow_partial_grading !== false;
      const score = isPartial
        ? Math.max(0, (matches - mistakes * 0.5) / correctIds.size)
        : matches === correctIds.size && mistakes === 0
        ? 1.0
        : 0.0;

      return {
        isCorrect: score >= 0.99,
        score: Math.round(score * 100) / 100,
        explanation: questionExplanation,
      };
    }

    default:
      return { isCorrect: true, score: 1.0 };
  }
}
