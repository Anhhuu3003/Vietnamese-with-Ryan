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
    console.warn('RECAPTCHA_SECRET_KEY not configured. Allowing request.');
    return { isValid: true, score: 1.0 };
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

    const data: RecaptchaVerifyResult = await res.json();

    if (!data.success) {
      console.warn('reCAPTCHA verification failed:', data['error-codes']);
      return {
        isValid: false,
        score: 0,
        error: 'Xác thực reCAPTCHA không thành công',
      };
    }

    // reCAPTCHA v3 returns a score between 0.0 (bot) and 1.0 (human)
    const score = data.score ?? 1.0;
    const isHuman = score >= 0.3; // Standard threshold for reCAPTCHA v3

    return {
      isValid: isHuman,
      score,
      error: isHuman ? undefined : 'Hệ thống nghi ngờ hành vi bất thường, vui lòng thử lại.',
    };
  } catch (err: any) {
    console.error('Error verifying reCAPTCHA:', err);
    // In case of network timeout with Google verification API, log and allow gracefully
    return { isValid: true, score: 0.5 };
  }
}
