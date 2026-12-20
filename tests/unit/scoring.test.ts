import { describe, expect, it } from 'vitest';
import {
  MISSION_TIME_LIMIT_MS,
  calculateMissionScore,
  formatTimeSeconds,
  shuffleArray,
} from '../../src/state/scoring';

describe('scoring engine & option shuffler', () => {
  it('awards 200 pts for instant first-try answer and scales speed bonus cleanly', () => {
    expect(calculateMissionScore(MISSION_TIME_LIMIT_MS, false, false)).toEqual({
      points: 200,
      answerTimeMs: 0,
    });
    expect(calculateMissionScore(MISSION_TIME_LIMIT_MS / 2, false, false)).toEqual({
      points: 150,
      answerTimeMs: 12_500,
    });
    expect(calculateMissionScore(2_500, false, false)).toEqual({
      points: 110,
      answerTimeMs: 22_500,
    });
  });

  it('awards 0 pts on wrong attempt or timeout even with remaining time', () => {
    expect(calculateMissionScore(20_000, true, false).points).toBe(0);
    expect(calculateMissionScore(20_000, false, true).points).toBe(0);
    expect(calculateMissionScore(0, false, false).points).toBe(0);
    expect(formatTimeSeconds(12340)).toBe('12.3s');
  });

  it('shuffles array without mutating input and preserves all elements', () => {
    const input = ['A', 'B', 'C', 'D'];
    const result = shuffleArray(input, () => 0.25);
    expect(input).toEqual(['A', 'B', 'C', 'D']); // untouched
    expect([...result].sort()).toEqual(['A', 'B', 'C', 'D']);

    // Verify random runs produce multiple distinct orders
    const orders = new Set<string>();
    for (let i = 0; i < 40; i++) {
      orders.add(shuffleArray(['A', 'B', 'C']).join(''));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});
