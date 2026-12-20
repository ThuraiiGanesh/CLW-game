export const MISSION_TIME_LIMIT_MS = 25_000;
export const BASE_CORRECT_POINTS = 100;
export const MAX_SPEED_BONUS = 100;
export const MAX_MISSION_POINTS = BASE_CORRECT_POINTS + MAX_SPEED_BONUS;
export const MAX_TOTAL_POINTS = MAX_MISSION_POINTS * 6;

export interface MissionScoreResult {
  points: number;
  answerTimeMs: number;
}

/**
 * Pure per-mission speed-scoring calculator.
 * - First-try correct before timer expires: 100 base + up to 100 speed bonus (max 200).
 * - Wrong answer first OR timeout: 0 pts (player may still retry to finish the badge/Goodie Pass).
 */
export function calculateMissionScore(
  remainingMs: number,
  hadPriorMistake: boolean,
  timedOut: boolean,
): MissionScoreResult {
  if (hadPriorMistake || timedOut || remainingMs <= 0) {
    return {
      points: 0,
      answerTimeMs: MISSION_TIME_LIMIT_MS,
    };
  }
  const clamped = Math.max(0, Math.min(MISSION_TIME_LIMIT_MS, remainingMs));
  const speedBonus = Math.round((clamped / MISSION_TIME_LIMIT_MS) * MAX_SPEED_BONUS);
  return {
    points: BASE_CORRECT_POINTS + speedBonus,
    answerTimeMs: Math.round(MISSION_TIME_LIMIT_MS - clamped),
  };
}

/**
 * Normalizes a phone number string to digits only.
 * Strips spaces, dashes, parentheses, and a leading "+65" / "65" for 8-digit SG mobiles.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length === 10 && digits.startsWith('65')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidPhone(normalized: string): boolean {
  if (!normalized) return true;
  return /^\d{8,15}$/.test(normalized);
}

export function formatTimeSeconds(ms: number): string {
  const sec = Math.max(0, ms) / 1000;
  return `${sec.toFixed(1)}s`;
}
