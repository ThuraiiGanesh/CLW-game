import { describe, expect, it } from 'vitest';
import {
  computeCompositeRankScore,
  handleGetLeaderboard,
  handlePostScore,
  resolveRedisEnv,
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
  };
}

describe('public leaderboard API', () => {
  it('breaks ties by fastest answer time in composite ranking score', () => {
    const fast = computeCompositeRankScore(1000, 18_000);
    const slow = computeCompositeRankScore(1000, 42_000);
    const higher = computeCompositeRankScore(1001, 90_000);
    expect(fast).toBeGreaterThan(slow);
    expect(higher).toBeGreaterThan(fast);
  });

  it('accepts valid combo scores and rejects empty name or tampered score ceilings', () => {
    expect(validateScorePayload({ name: '   ', score: 500, totalTimeMs: 10000, firstTryClears: 4 }).ok).toBe(false);
    // Valid 6/6 combo score (up to 1575)
    expect(validateScorePayload({ name: 'Pro', score: 1520, totalTimeMs: 18000, firstTryClears: 6 }).ok).toBe(true);
    // Exceeds ceiling for 2 first-try clears (max 425)
    expect(validateScorePayload({ name: 'Cheat', score: 500, totalTimeMs: 5000, firstTryClears: 2 }).ok).toBe(false);
    // Exceeds global ceiling (1575)
    expect(validateScorePayload({ name: 'Cheat', score: 1600, totalTimeMs: 5000, firstTryClears: 6 }).ok).toBe(false);
  });

  it('stores and ranks entries cleanly with no private contact fields', async () => {
    const redis = createMockRedis();

    const r1 = await handlePostScore(
      redis,
      { name: 'Jamie Lim', school: 'NP Sec', score: 1000, totalTimeMs: 20_000, firstTryClears: 6 },
      1000,
    );
    expect(r1.status).toBe(200);
    expect(r1.payload.rank).toBe(1);

    await handlePostScore(
      redis,
      { name: 'Ryan Koh', school: 'Clementi Town', score: 1000, totalTimeMs: 45_000, firstTryClears: 5 },
      2000,
    );

    const pub = await handleGetLeaderboard(redis, 50);
    expect(pub.mode).toBe('live');
    expect(pub.entries.length).toBe(2);
    expect(pub.entries[0].name).toBe('Jamie Lim');
    expect(pub.entries[1].name).toBe('Ryan Koh');
    expect(JSON.stringify(pub)).not.toContain('phone');
  });

  it('auto-discovers Upstash, KV, and prefixed Marketplace Redis env vars', () => {
    expect(
      resolveRedisEnv({
        UPSTASH_REDIS_REST_URL: 'https://upstash.example',
        UPSTASH_REDIS_REST_TOKEN: 'tok1',
      }),
    ).toEqual({ url: 'https://upstash.example', token: 'tok1' });

    expect(
      resolveRedisEnv({
        KV_REST_API_URL: 'https://kv.example',
        KV_REST_API_TOKEN: 'tok2',
      }),
    ).toEqual({ url: 'https://kv.example', token: 'tok2' });

    expect(
      resolveRedisEnv({
        STORAGE_KV_REST_API_URL: 'https://prefixed.example',
        STORAGE_KV_REST_API_TOKEN: 'tok3',
      }),
    ).toEqual({ url: 'https://prefixed.example', token: 'tok3' });

    expect(
      resolveRedisEnv({
        MYAPP_UPSTASH_REDIS_REST_URL: 'https://uprefix.example',
        MYAPP_UPSTASH_REDIS_REST_TOKEN: 'tok4',
      }),
    ).toEqual({ url: 'https://uprefix.example', token: 'tok4' });

    expect(resolveRedisEnv({})).toBeNull();
  });
});
