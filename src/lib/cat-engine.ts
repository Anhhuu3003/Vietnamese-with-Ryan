/**
 * Computerized Adaptive Testing (CAT) Engine
 * Based on Item Response Theory (IRT 2PL / 3PL) and Maximum Fisher Information (MFI)
 * Compatible with EduCAT (Computerized Adaptive Testing: A Python Library)
 */

export interface CATItem {
  id: string;
  cat_a: number; // Discrimination (typical: 0.5 to 2.5)
  cat_b: number; // Difficulty (typical: -3.0 to +3.0)
  cat_c: number; // Guessing parameter (typical: 0.0 to 0.25)
  times_answered: number;
  times_correct: number;
}

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const CEFR_DIFFICULTY_MAP: Record<CEFRLevel, number> = {
  A1: -2.0,
  A2: -1.0,
  B1: 0.0,
  B2: 1.0,
  C1: 2.0,
  C2: 2.5,
};

/**
 * 3PL / 2PL IRT Probability Function:
 * P(theta) = c + (1 - c) / (1 + exp(-1.702 * a * (theta - b)))
 * Using D = 1.702 to align logistic metric with normal ogive.
 */
export function irtProbability(theta: number, a: number, b: number, c: number = 0): number {
  const D = 1.702;
  const exponent = -D * a * (theta - b);
  // Prevent overflow
  if (exponent > 40) return c;
  if (exponent < -40) return 1.0;
  const logistic = 1 / (1 + Math.exp(exponent));
  return c + (1 - c) * logistic;
}

/**
 * Fisher Information for 3PL IRT:
 * I(theta) = D^2 * a^2 * (P - c)^2 / (1 - c)^2 * (1 - P) / P
 */
export function fisherInformation(theta: number, a: number, b: number, c: number = 0): number {
  const P = irtProbability(theta, a, b, c);
  if (P <= 0 || P >= 1) return 0;
  const D = 1.702;
  const num = Math.pow(P - c, 2) * (1 - P);
  const den = Math.pow(1 - c, 2) * P;
  if (den <= 0) return 0;
  return Math.pow(D * a, 2) * (num / den);
}

/**
 * MFI Strategy (Maximum Fisher Information):
 * Select the question from available pool that maximizes Fisher Information at current theta.
 */
export function selectNextQuestionMFI(
  theta: number,
  availableItems: CATItem[],
  administeredIds: Set<string>
): CATItem | null {
  let bestItem: CATItem | null = null;
  let maxInfo = -1;

  for (const item of availableItems) {
    if (administeredIds.has(item.id)) continue;
    const info = fisherInformation(theta, item.cat_a, item.cat_b, item.cat_c);
    if (info > maxInfo) {
      maxInfo = info;
      bestItem = item;
    }
  }

  return bestItem;
}

/**
 * MAP (Maximum A Posteriori) Ability Estimation via Newton-Raphson:
 * Given response history [{ item, score }], estimate current theta.
 */
export function estimateAbilityMAP(
  responses: Array<{ a: number; b: number; c: number; score: number }>,
  initialTheta: number = 0.0,
  maxIterations: number = 20,
  tolerance: number = 0.001
): { theta: number; standardError: number } {
  if (responses.length === 0) {
    return { theta: initialTheta, standardError: 1.0 };
  }

  let theta = initialTheta;
  const D = 1.702;
  const priorVariance = 1.0; // Standard normal prior N(0, 1)

  for (let iter = 0; iter < maxIterations; iter++) {
    let d1 = -theta / priorVariance; // First derivative of log-posterior
    let d2 = -1 / priorVariance;     // Second derivative of log-posterior

    for (const r of responses) {
      const P = irtProbability(theta, r.a, r.b, r.c);
      const Q = 1 - P;
      if (P <= 0 || P >= 1 || P <= r.c) continue;

      const pStar = (P - r.c) / (1 - r.c);
      const dp = D * r.a * pStar * Q; // dP/dtheta
      
      // Score residual
      const w = dp / (P * Q);
      d1 += (r.score - P) * w;
      
      // Negative Fisher info approximation
      const info = Math.pow(dp, 2) / (P * Q);
      d2 -= info;
    }

    if (Math.abs(d2) < 1e-7) break;
    const delta = d1 / d2;
    theta = theta - delta;

    // Constrain theta to reasonable interval [-3.5, 3.5]
    theta = Math.max(-3.5, Math.min(3.5, theta));

    if (Math.abs(delta) < tolerance) {
      break;
    }
  }

  // Calculate Standard Error of estimation: SE = 1 / sqrt(total Fisher Information)
  let totalInfo = 1 / priorVariance;
  for (const r of responses) {
    totalInfo += fisherInformation(theta, r.a, r.b, r.c);
  }
  const standardError = 1 / Math.sqrt(totalInfo);

  return { theta: Math.round(theta * 100) / 100, standardError: Math.round(standardError * 100) / 100 };
}

/**
 * Map ability theta to CEFR Level
 */
export function thetaToCEFR(theta: number): CEFRLevel {
  if (theta < -1.5) return 'A1';
  if (theta < -0.5) return 'A2';
  if (theta < 0.5) return 'B1';
  if (theta < 1.5) return 'B2';
  if (theta < 2.3) return 'C1';
  return 'C2';
}

/**
 * Online Item Parameter Calibration:
 * Adjusts question difficulty (cat_b) based on examinee's response and ability.
 * Following online gradient descent / Robbins-Monro stochastic approximation.
 */
export function calibrateItemOnline(
  currentB: number,
  currentA: number,
  currentC: number,
  timesAnswered: number,
  examineeTheta: number,
  score: number // 1 for correct, 0 for incorrect, or float between 0 and 1
): { newB: number; timesAnswered: number; timesCorrectIncrement: number } {
  const predicted = irtProbability(examineeTheta, currentA, currentB, currentC);
  
  // Adaptive learning rate: decays with more answers to stabilize parameters
  const eta = Math.max(0.02, 0.2 / Math.sqrt(1 + (timesAnswered / 5)));
  
  // Gradient update: if examinee got it right (score > predicted), question was easier -> b decreases
  // If examinee got it wrong (score < predicted), question was harder -> b increases
  const deltaB = -eta * (score - predicted);
  const newB = Math.max(-3.5, Math.min(3.5, currentB + deltaB));

  return {
    newB: Math.round(newB * 100) / 100,
    timesAnswered: timesAnswered + 1,
    timesCorrectIncrement: score >= 0.5 ? 1 : 0,
  };
}
