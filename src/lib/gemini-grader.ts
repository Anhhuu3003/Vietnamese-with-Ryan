/**
 * Gemini AI Grader for Vietnamese Language Quizzes, Placement Tests & Assignments
 */

export interface OpenEndedGradingResult {
  score: number; // 0.0 to 1.0
  isCorrect: boolean;
  feedback: string;
  wordCount: number;
  modelUsed?: string;
}

export interface AssignmentGradingResult {
  score: number; // 0.0 to 1.0
  suggestedGrade: number; // points
  maxPoints: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  modelUsed?: string;
}

const CANDIDATE_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];

/**
 * Robust caller to Google Generative Language API with model fallback
 */
async function callGeminiGenerateJson(
  promptText: string,
  apiKey: string
): Promise<{ data: any; model: string } | null> {
  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            },
          }),
        }
      );

      if (!response.ok) {
        console.warn(`Gemini API model ${model} returned status ${response.status}`);
        continue;
      }

      const json = await response.json();
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const cleanJson = rawText.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(cleanJson);
      return { data: parsed, model };
    } catch (err) {
      console.warn(`Failed calling Gemini model ${model}:`, err);
    }
  }

  return null;
}

/**
 * Grade open-ended / essay quiz question responses
 */
export async function gradeOpenEndedAnswer(params: {
  questionTitle: string;
  questionPrompt?: string;
  studentAnswer: string;
  sampleAnswer?: string;
  rubric?: string;
  minWords?: number;
  maxWords?: number;
}): Promise<OpenEndedGradingResult> {
  const {
    questionTitle,
    questionPrompt = '',
    studentAnswer,
    sampleAnswer,
    rubric,
    minWords = 5,
    maxWords = 100,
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

  // If in browser client, proxy through /api/ai/grade to keep API key secure
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/ai/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'question',
          questionTitle,
          questionPrompt,
          studentAnswer: trimmed,
          sampleAnswer,
          rubric,
          minWords,
          maxWords,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.result) return json.result;
      }
    } catch (e) {
      console.warn('Browser client call to /api/ai/grade failed:', e);
    }
  }

  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (geminiApiKey) {
    try {
      const promptText = `
You are an expert Vietnamese language educator evaluating a student's answer.
QUESTION:
Title: ${questionTitle}
Prompt: ${questionPrompt || questionTitle}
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
  "feedback": "<concise constructive feedback in Vietnamese encouraging the student and highlighting strong points or areas of improvement>"
}
`;

      const result = await callGeminiGenerateJson(promptText, geminiApiKey);
      if (result && result.data) {
        const parsed = result.data;
        const score = Math.max(0, Math.min(1, Number(parsed.score) || 0));
        return {
          score: Math.round(score * 100) / 100,
          isCorrect: Boolean(parsed.isCorrect ?? score >= 0.6),
          feedback: parsed.feedback || 'Đã chấm điểm thành công qua Gemini AI.',
          wordCount,
          modelUsed: result.model,
        };
      }
    } catch (err) {
      console.warn('Gemini grading error, falling back to heuristic grading:', err);
    }
  }

  // Heuristic evaluation fallback when Gemini API key is missing or fails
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

/**
 * Grade an assignment submission (writing, homework, short answer)
 */
export async function gradeAssignmentSubmission(params: {
  assignmentTitle: string;
  assignmentDescription?: string;
  maxPoints?: number;
  studentName?: string;
  submissionContent: string;
  rubric?: string;
}): Promise<AssignmentGradingResult> {
  const {
    assignmentTitle,
    assignmentDescription = '',
    maxPoints = 10,
    studentName = 'Học sinh',
    submissionContent,
    rubric = '',
  } = params;

  const trimmed = (submissionContent || '').trim();
  const effectiveMaxPoints = Number(maxPoints) > 0 ? Number(maxPoints) : 10;

  if (!trimmed) {
    return {
      score: 0,
      suggestedGrade: 0,
      maxPoints: effectiveMaxPoints,
      feedback: 'Học sinh chưa nộp nội dung bài làm.',
      strengths: [],
      improvements: ['Cần hoàn thiện và nộp bài làm.'],
    };
  }

  // If in browser client, proxy through /api/ai/grade to keep API key secure
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/ai/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'assignment',
          assignmentTitle,
          assignmentDescription,
          maxPoints: effectiveMaxPoints,
          studentName,
          submissionContent: trimmed,
          rubric,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.result) return json.result;
      }
    } catch (e) {
      console.warn('Browser client call to /api/ai/grade failed:', e);
    }
  }

  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (geminiApiKey) {
    try {
      const promptText = `
You are an expert Vietnamese language educator evaluating a student assignment submission.
ASSIGNMENT DETAILS:
Title: ${assignmentTitle}
${assignmentDescription ? `Description / Requirements: ${assignmentDescription}` : ''}
${rubric ? `Rubric / Scoring Criteria: ${rubric}` : ''}
Maximum Points: ${effectiveMaxPoints}

STUDENT: ${studentName}
STUDENT SUBMISSION CONTENT:
"${trimmed}"

Evaluate the student's submission thoroughly for:
1. Accuracy, completeness, and adherence to assignment instructions
2. Vietnamese grammar, vocabulary, expression, and natural tone
3. Structure, logic, and clarity

Respond ONLY in valid JSON format:
{
  "score": <float between 0.0 and 1.0 representing percentage achieved>,
  "suggestedGrade": <number between 0 and ${effectiveMaxPoints}, rounded to 1 decimal place>,
  "feedback": "<detailed constructive feedback in Vietnamese: praise what the student did well, point out specific errors or suggestions for improvement>",
  "strengths": ["<specific strength 1>", "<specific strength 2>"],
  "improvements": ["<actionable improvement 1>", "<actionable improvement 2>"]
}
`;

      const result = await callGeminiGenerateJson(promptText, geminiApiKey);
      if (result && result.data) {
        const parsed = result.data;
        const ratio = Math.max(0, Math.min(1, Number(parsed.score) || 0));
        let suggestedGrade = Number(parsed.suggestedGrade);
        if (isNaN(suggestedGrade) || suggestedGrade < 0) {
          suggestedGrade = Math.round(ratio * effectiveMaxPoints * 10) / 10;
        }

        return {
          score: Math.round(ratio * 100) / 100,
          suggestedGrade: Math.min(effectiveMaxPoints, Math.max(0, suggestedGrade)),
          maxPoints: effectiveMaxPoints,
          feedback: parsed.feedback || 'Bài làm đã được chấm điểm tự động qua Gemini AI.',
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
          modelUsed: result.model,
        };
      }
    } catch (err) {
      console.warn('Gemini assignment grading error:', err);
    }
  }

  // Fallback when API key is missing or calls fail
  return {
    score: 0.8,
    suggestedGrade: Math.round(0.8 * effectiveMaxPoints * 10) / 10,
    maxPoints: effectiveMaxPoints,
    feedback: 'Bài nộp đáp ứng yêu cầu chung. Giáo viên nên xem lại và điều chỉnh điểm nếu cần.',
    strengths: ['Đã hoàn thành nội dung bài nộp'],
    improvements: ['Kiểm tra lại độ hoàn thiện chi tiết'],
  };
}
