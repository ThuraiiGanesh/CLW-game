import { describe, expect, it } from 'vitest';
import {
  MAX_TOTAL_POINTS,
  MISSION_TIME_LIMIT_MS,
  calculateMissionScore,
  calculateStreakBonus,
  formatTimeSeconds,
  maxPossibleScoreForFirstTries,
  shuffleArray,
} from '../../src/state/scoring';

describe('scoring engine, streaks & option shuffler', () => {
  it('computes escalating +25 pt streak bonus for consecutive 1st-try answers', () => {
    expect(calculateStreakBonus(0)).toBe(0);
    expect(calculateStreakBonus(1)).toBe(0);
    expect(calculateStreakBonus(2)).toBe(25);
    expect(calculateStreakBonus(3)).toBe(50);
    expect(calculateStreakBonus(4)).toBe(75);
    expect(calculateStreakBonus(5)).toBe(100);
    expect(calculateStreakBonus(6)).toBe(125);
    expect(MAX_TOTAL_POINTS).toBe(1575);
    expect(maxPossibleScoreForFirstTries(2)).toBe(425);
  });

  it('adds streak bonus on 1st-try answers and resets streak to 0 on wrong/timeout', () => {
    const first = calculateMissionScore(MISSION_TIME_LIMIT_MS, false, false, 0);
    expect(first.points).toBe(200);
    expect(first.streakBonus).toBe(0);
    expect(first.newStreak).toBe(1);

    const second = calculateMissionScore(MISSION_TIME_LIMIT_MS / 2, false, false, 1);
    expect(second.baseAndSpeedPoints).toBe(150);
    expect(second.streakBonus).toBe(25);
    expect(second.points).toBe(175);
    expect(second.newStreak).toBe(2);

    const wrong = calculateMissionScore(20_000, true, false, 4);
    expect(wrong.points).toBe(0);
    expect(wrong.newStreak).toBe(0);

    const timeout = calculateMissionScore(20_000, false, true, 3);
    expect(timeout.points).toBe(0);
    expect(timeout.newStreak).toBe(0);
    expect(formatTimeSeconds(12340)).toBe('12.3s');
  });

  it('shuffles array without mutating input and preserves all elements', () => {
    const input = ['A', 'B', 'C', 'D'];
    const result = shuffleArray(input, () => 0.25);
    expect(input).toEqual(['A', 'B', 'C', 'D']);
    expect([...result].sort()).toEqual(['A', 'B', 'C', 'D']);

    const orders = new Set<string>();
    for (let i = 0; i < 40; i++) {
      orders.add(shuffleArray(['A', 'B', 'C']).join(''));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});
