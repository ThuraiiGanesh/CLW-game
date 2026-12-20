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
 * Non-mutating Fisher-Yates shuffle for scrambling answer & rule options every attempt.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatTimeSeconds(ms: number): string {
  const sec = Math.max(0, ms) / 1000;
  return `${sec.toFixed(1)}s`;
}
