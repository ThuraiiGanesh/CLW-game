import { describe, expect, it } from 'vitest';
import {
  MISSION_TIME_LIMIT_MS,
  calculateMissionScore,
  formatTimeSeconds,
  isValidPhone,
  normalizePhone,
} from '../../src/state/scoring';

describe('scoring engine', () => {
  it('awards 200 pts for instant first-try answer', () => {
    const res = calculateMissionScore(MISSION_TIME_LIMIT_MS, false, false);
    expect(res.points).toBe(200);
    expect(res.answerTimeMs).toBe(0);
  });

  it('scales speed bonus proportionally between 100 and 200 pts', () => {
    const half = calculateMissionScore(MISSION_TIME_LIMIT_MS / 2, false, false);
    expect(half.points).toBe(150);
    expect(half.answerTimeMs).toBe(12_500);

    const late = calculateMissionScore(2_500, false, false);
    expect(late.points).toBe(110);
    expect(late.answerTimeMs).toBe(22_500);
  });

  it('awards 0 pts on wrong attempt or timeout even with remaining time', () => {
    expect(calculateMissionScore(20_000, true, false).points).toBe(0);
    expect(calculateMissionScore(20_000, false, true).points).toBe(0);
    expect(calculateMissionScore(0, false, false).points).toBe(0);
  });

  it('normalizes and validates Singapore and international phone numbers', () => {
    expect(normalizePhone('+65 9123 4567')).toBe('91234567');
    expect(normalizePhone('65-8888-1234')).toBe('88881234');
    expect(normalizePhone('   ')).toBe('');
    expect(isValidPhone('91234567')).toBe(true);
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(formatTimeSeconds(12340)).toBe('12.3s');
  });
});
