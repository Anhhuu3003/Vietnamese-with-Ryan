/**
 * Gemini AI Grader for Open-Ended Quiz Questions
 */

export interface OpenEndedGradingResult {
  score: number; // 0.0 to 1.0
  isCorrect: boolean;
  feedback: string;
  wordCount: number;
}

export async function gradeOpenEndedAnswer(params: {
  questionTitle: string;
  questionPrompt: string;
  studentAnswer: string;
  sampleAnswer?: string;
  rubric?: string;
  minWords?: number;
  maxWords?: number;
}): Promise<OpenEndedGradingResult> {
  const {
    questionTitle,
    questionPrompt,
    studentAnswer,
    sampleAnswer,
    rubric,
    minWords = 5,
    maxWords = 250,
  } = params;

  const trimmed = (studentAnswer || '').trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  if (wordCount === 0) {
    return {
      score: 0,
      isCorrect: false,
      feedback: 'Chưa có câu trả lời. Vui lòng nhập nội dung.',
      wordCount: 0,
    };
  }

  if (wordCount < minWords) {
    return {
      score: 0.2,
      isCorrect: false,
      feedback: `Câu trả lời quá ngắn (${wordCount} từ). Yêu cầu tối thiểu ${minWords} từ.`,
      wordCount,
    };
  }

  if (maxWords && wordCount > maxWords * 1.5) {
    return {
      score: 0.5,
      isCorrect: false,
      feedback: `Câu trả lời vượt quá giới hạn từ cho phép (${wordCount}/${maxWords} từ). Vui lòng tóm lược lại ngắn gọn.`,
      wordCount,
    };
  }

  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (geminiApiKey) {
    try {
      const promptText = `
You are an expert Vietnamese language educator evaluating a student's answer.
QUESTION:
Title: ${questionTitle}
Prompt: ${questionPrompt}
${sampleAnswer ? `Sample/Reference Answer: ${sampleAnswer}` : ''}
${rubric ? `Rubric / Grading Criteria: ${rubric}` : ''}
Word count requirement: ${minWords} - ${maxWords} words.

STUDENT ANSWER:
"${trimmed}" (Word count: ${wordCount})

Evaluate this answer carefully for:
1. Understanding and completeness
2. Vocabulary usage and grammar in Vietnamese
3. Adherence to length guidelines

Respond ONLY in valid JSON format:
{
  "score": <float between 0.0 and 1.0>,
  "isCorrect": <boolean: true if score >= 0.6, else false>,
  "feedback": "<concise feedback in Vietnamese encouraging the student and highlighting strong points or areas of improvement>"
}
`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (response.ok) {
        const json = await response.json();
        const candidateText =
          json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          const parsed = JSON.parse(candidateText);
          const score = Math.max(0, Math.min(1, Number(parsed.score) || 0));
          return {
            score: Math.round(score * 100) / 100,
            isCorrect: Boolean(parsed.isCorrect ?? score >= 0.6),
            feedback: parsed.feedback || 'Đã chấm điểm thành công.',
            wordCount,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini grading error, falling back to heuristic grading:', err);
    }
  }

  // Heuristic evaluation fallback when Gemini API key is not provided
  let heuristicScore = 0.7;
  let feedback = 'Câu trả lời đầy đủ và đáp ứng yêu cầu số lượng từ.';

  if (sampleAnswer) {
    const sampleWords = sampleAnswer.toLowerCase().split(/\s+/).filter(Boolean);
    const answerLower = trimmed.toLowerCase();
    const matchedCount = sampleWords.filter((w) => answerLower.includes(w)).length;
    const similarity = matchedCount / Math.max(1, sampleWords.length);
    if (similarity > 0.4) {
      heuristicScore = Math.min(1.0, 0.7 + similarity * 0.3);
      feedback = 'Câu trả lời rất tốt, truyền tải đúng các ý chính.';
    } else {
      heuristicScore = 0.6;
      feedback = 'Câu trả lời cơ bản đạt yêu cầu về độ dài, hãy chú ý bám sát hơn vào câu hỏi.';
    }
  }

  return {
    score: Math.round(heuristicScore * 100) / 100,
    isCorrect: heuristicScore >= 0.6,
    feedback,
    wordCount,
  };
}
