import { describe, expect, it } from 'vitest';
import {
  computeCompositeRankScore,
  handleGetLeaderboard,
  handlePostScore,
  handleStaffWinners,
  validateScorePayload,
  type RedisLike,
} from '../../api/_redis';

function createMockRedis(): RedisLike {
  const zsets = new Map<string, Map<string, number>>();
  const hashes = new Map<string, Map<string, unknown>>();

  const sortedMembers = (key: string) => {
    const map = zsets.get(key) ?? new Map<string, number>();
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([m]) => m);
  };

  return {
    async zrange(key, start, stop) {
      return sortedMembers(key).slice(start, stop + 1);
    },
    async zcard(key) {
      return (zsets.get(key) ?? new Map()).size;
    },
    async zrevrank(key, member) {
      const idx = sortedMembers(key).indexOf(member);
      return idx >= 0 ? idx : null;
    },
    async zadd(key, item) {
      let map = zsets.get(key);
      if (!map) {
        map = new Map();
        zsets.set(key, map);
      }
      map.set(item.member, item.score);
    },
    async hget<T = unknown>(key: string, field: string) {
      return ((hashes.get(key)?.get(field) as T | undefined) ?? null);
    },
    async hmget<T extends Record<string, unknown>>(key: string, ...fields: string[]) {
      const map = hashes.get(key);
      if (!map) return null;
      const out: Record<string, unknown> = {};
      for (const f of fields) {
        out[f] = map.get(f) ?? null;
      }
      return out as T;
    },
    async hset(key, values) {
      let map = hashes.get(key);
      if (!map) {
        map = new Map();
        hashes.set(key, map);
      }
      for (const [k, v] of Object.entries(values)) {
        map.set(k, v);
      }
    },
    async del(...keys) {
      for (const k of keys) {
        zsets.delete(k);
        hashes.delete(k);
      }
    },
  };
}

describe('leaderboard API & PDPA privacy', () => {
  it('breaks ties by fastest answer time in composite ranking score', () => {
    const fast = computeCompositeRankScore(1000, 18_000);
    const slow = computeCompositeRankScore(1000, 42_000);
    const higher = computeCompositeRankScore(1001, 90_000);
    expect(fast).toBeGreaterThan(slow);
    expect(higher).toBeGreaterThan(fast);
  });

  it('rejects missing consent with phone and rejects tampered score ceilings', () => {
    expect(
      validateScorePayload({
        name: 'Kai',
        phone: '91234567',
        pdpaConsent: false,
        score: 800,
        totalTimeMs: 20_000,
        firstTryClears: 5,
      }).ok,
    ).toBe(false);

    expect(
      validateScorePayload({
        name: 'Hacker',
        phone: '',
        pdpaConsent: false,
        score: 1200,
        totalTimeMs: 5_000,
        firstTryClears: 2,
      }).ok,
    ).toBe(false);
  });

  it('keeps phone private on public leaderboard, enforces 1 entry per phone, and gates staff view by PIN', async () => {
    const redis = createMockRedis();

    // Player A (fast, 1000 pts)
    const resA = await handlePostScore(
      redis,
      {
        name: 'Jamie Lim',
        school: 'NP Sec',
        phone: '+65 9123 4567',
        pdpaConsent: true,
        score: 1000,
        totalTimeMs: 20_000,
        firstTryClears: 6,
        passCode: 'CLW-N16-AAA1',
      },
      1000,
    );
    expect(resA.status).toBe(200);
    expect(resA.payload.saved).toBe(true);
    expect(resA.payload.rank).toBe(1);

    // Duplicate phone blocked from re-entering Top 3
    const dup = await handlePostScore(
      redis,
      {
        name: 'Jamie Retry',
        school: 'NP Sec',
        phone: '91234567',
        pdpaConsent: true,
        score: 1200,
        totalTimeMs: 1_000,
        firstTryClears: 6,
        passCode: 'CLW-N16-BBB2',
      },
      2000,
    );
    expect(dup.payload.saved).toBe(false);
    expect(dup.payload.duplicatePhone).toBe(true);

    // Player B (same score 1000 pts, SLOWER -> rank #2)
    await handlePostScore(
      redis,
      {
        name: 'Ryan Koh',
        school: 'Clementi Town',
        phone: '81112222',
        pdpaConsent: true,
        score: 1000,
        totalTimeMs: 45_000,
        firstTryClears: 5,
        passCode: 'CLW-N16-CCC3',
      },
      3000,
    );

    // Public GET must NOT contain any phone number or pass code!
    const pub = await handleGetLeaderboard(redis, 50);
    expect(pub.mode).toBe('live');
    expect(pub.entries.length).toBe(2);
    expect(pub.entries[0].name).toBe('Jamie Lim');
    expect(pub.entries[1].name).toBe('Ryan Koh');
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('91234567');
    expect(serialized).not.toContain('81112222');
    expect(serialized).not.toContain('CLW-N16-AAA1');

    // Staff endpoint rejects wrong PIN
    const bad = await handleStaffWinners(redis, { pin: '0000' });
    expect(bad.status).toBe(401);

    // Staff endpoint returns phone + passCode for valid PIN
    const ok = await handleStaffWinners(redis, { pin: 'CLW2026' });
    expect(ok.status).toBe(200);
    const winners = ok.payload.winners as Array<{ name: string; phone: string; passCode: string }>;
    expect(winners[0].name).toBe('Jamie Lim');
    expect(winners[0].phone).toBe('91234567');
    expect(winners[0].passCode).toBe('CLW-N16-AAA1');

    // Clear board action works with confirm phrase
    const cleared = await handleStaffWinners(redis, {
      pin: 'CLW2026',
      action: 'clear',
      confirm: 'RESET_OPEN_HOUSE',
    });
    expect(cleared.payload.cleared).toBe(true);
    const afterClear = await handleGetLeaderboard(redis);
    expect(afterClear.entries.length).toBe(0);
  });
});
