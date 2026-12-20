export const MISSION_TIME_LIMIT_MS = 25_000;
export const BASE_CORRECT_POINTS = 100;
export const MAX_SPEED_BONUS = 100;
export const MAX_MISSION_POINTS = BASE_CORRECT_POINTS + MAX_SPEED_BONUS;
export const STREAK_STEP_BONUS = 25;

/**
 * Escalating combo bonus for consecutive 1st-try correct answers:
 * 1× = 0, 2× = +25, 3× = +50, 4× = +75, 5× = +100, 6× = +125.
 */
export function calculateStreakBonus(streak: number): number {
  if (streak < 2) return 0;
  return (streak - 1) * STREAK_STEP_BONUS;
}

/**
 * Maximum theoretically achievable score given `firstTryClears` (0..6),
 * including maximum speed bonus + maximum consecutive streak bonuses.
 */
export function maxPossibleScoreForFirstTries(firstTryClears: number): number {
  const k = Math.max(0, Math.min(6, Math.floor(firstTryClears)));
  const maxBaseAndSpeed = k * MAX_MISSION_POINTS;
  const maxStreakSum = k > 1 ? ((k - 1) * k * STREAK_STEP_BONUS) / 2 : 0;
  return maxBaseAndSpeed + maxStreakSum;
}

export const MAX_TOTAL_POINTS = maxPossibleScoreForFirstTries(6); // 1575

export interface MissionScoreResult {
  points: number;
  baseAndSpeedPoints: number;
  streakBonus: number;
  newStreak: number;
  answerTimeMs: number;
}

/**
 * Pure per-mission speed + streak combo calculator.
 * - First-try correct before timer expires: 100 base + up to 100 speed bonus + streak bonus.
 * - Wrong answer first OR timeout: 0 pts & streak resets to 0.
 */
export function calculateMissionScore(
  remainingMs: number,
  hadPriorMistake: boolean,
  timedOut: boolean,
  prevStreak = 0,
): MissionScoreResult {
  if (hadPriorMistake || timedOut || remainingMs <= 0) {
    return {
      points: 0,
      baseAndSpeedPoints: 0,
      streakBonus: 0,
      newStreak: 0,
      answerTimeMs: MISSION_TIME_LIMIT_MS,
    };
  }
  const clamped = Math.max(0, Math.min(MISSION_TIME_LIMIT_MS, remainingMs));
  const speedBonus = Math.round((clamped / MISSION_TIME_LIMIT_MS) * MAX_SPEED_BONUS);
  const baseAndSpeedPoints = BASE_CORRECT_POINTS + speedBonus;
  const newStreak = Math.max(0, Math.floor(prevStreak)) + 1;
  const streakBonus = calculateStreakBonus(newStreak);
  return {
    points: baseAndSpeedPoints + streakBonus,
    baseAndSpeedPoints,
    streakBonus,
    newStreak,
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
