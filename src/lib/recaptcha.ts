/**
 * Google reCAPTCHA v3 Server-side Verification
 */

export interface RecaptchaVerifyResult {
  success: boolean;
  score?: number;
  action?: string;
  challenge_ts?: string;
  hostname?: string;
  'error-codes'?: string[];
}

export async function verifyRecaptchaToken(
  token: string,
  expectedAction: string = 'placement_test_start'
): Promise<{ isValid: boolean; score: number; error?: string }> {
  const secretKey =
    process.env.RECAPTCHA_SECRET_KEY ||
    '6LdivAUuAAAAAMwViH_Z7RGrO8_d8GQC8G9vkfHV';

  if (!secretKey) {
    console.warn('RECAPTCHA_SECRET_KEY not configured.');
    return { isValid: false, score: 0, error: 'Chưa cấu hình secret key reCAPTCHA' };
  }

  if (!token || !token.trim()) {
    return { isValid: false, score: 0, error: 'Thiếu mã xác thực reCAPTCHA' };
  }

  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: secretKey,
        response: token.trim(),
      }).toString(),
    });

    if (!res.ok) {
      console.error('Google siteverify returned HTTP status:', res.status);
      return { isValid: false, score: 0, error: 'Không thể kết nối đến máy chủ xác thực Google' };
    }

    const data: RecaptchaVerifyResult = await res.json();

    if (!data.success) {
      console.warn('reCAPTCHA verification failed:', data['error-codes']);
      return {
        isValid: false,
        score: 0,
        error: 'Mã xác thực reCAPTCHA không hợp lệ hoặc đã hết hạn',
      };
    }

    // Check action match if returned
    if (data.action && expectedAction && data.action !== expectedAction) {
      console.warn(`reCAPTCHA action mismatch: expected ${expectedAction}, got ${data.action}`);
      return {
        isValid: false,
        score: data.score ?? 0,
        error: 'Hành động reCAPTCHA không trùng khớp',
      };
    }

    // reCAPTCHA v3 returns a score between 0.0 (bot) and 1.0 (human)
    // Threshold 0.5 effectively blocks automated bots and scrapers
    const score = data.score ?? 0.0;
    const isHuman = score >= 0.5;

    if (!isHuman) {
      console.warn(`reCAPTCHA score too low (${score} < 0.5). Request rejected as bot.`);
      return {
        isValid: false,
        score,
        error: 'Hệ thống phát hiện hành vi tự động bất thường (Bot). Vui lòng thử lại.',
      };
    }

    return {
      isValid: true,
      score,
    };
  } catch (err: any) {
    console.error('Error verifying reCAPTCHA:', err);
    return { isValid: false, score: 0, error: 'Lỗi xác thực reCAPTCHA: ' + err.message };
  }
}
