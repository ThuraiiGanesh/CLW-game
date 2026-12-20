import { describe, expect, it } from 'vitest';
import {
  MAX_STORED_ENTRIES,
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
  const counters = new Map<string, number>();

  const sortedMembersDesc = (key: string) => {
    const map = zsets.get(key) ?? new Map<string, number>();
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([m]) => m);
  };

  const sortedMembersAsc = (key: string) => [...sortedMembersDesc(key)].reverse();

  return {
    async zrange(key, start, stop, opts) {
      const list = opts?.rev ? sortedMembersDesc(key) : sortedMembersAsc(key);
      return list.slice(start, stop + 1);
    },
    async zcard(key) {
      return (zsets.get(key) ?? new Map()).size;
    },
    async zrevrank(key, member) {
      const idx = sortedMembersDesc(key).indexOf(member);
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
    async incr(key) {
      const next = (counters.get(key) ?? 0) + 1;
      counters.set(key, next);
      return next;
    },
    async expire() {
      return 1;
    },
    async zremrangebyrank(key, start, stop) {
      const map = zsets.get(key);
      if (!map) return 0;
      const asc = sortedMembersAsc(key);
      const victims = asc.slice(start, stop + 1);
      for (const v of victims) map.delete(v);
      return victims.length;
    },
    async hdel(key, ...fields) {
      const map = hashes.get(key);
      if (!map) return 0;
      let removed = 0;
      for (const f of fields) {
        if (map.delete(f)) removed += 1;
      }
      return removed;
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
    // Valid 6/6 combo score (18s -> max speed adjusted = 1575 - 72 + 6 = 1509)
    expect(validateScorePayload({ name: 'Pro', score: 1500, totalTimeMs: 18000, firstTryClears: 6 }).ok).toBe(true);
    // Time-vs-score tamper: claiming perfect 1575 pts after taking 120s must fail
    expect(validateScorePayload({ name: 'SlowCheat', score: 1575, totalTimeMs: 120000, firstTryClears: 6 }).ok).toBe(false);
    // Exceeds ceiling for 2 first-try clears (max 425)
    expect(validateScorePayload({ name: 'Cheat', score: 500, totalTimeMs: 5000, firstTryClears: 2 }).ok).toBe(false);
    // Exceeds global ceiling (1575)
    expect(validateScorePayload({ name: 'Cheat', score: 1600, totalTimeMs: 5000, firstTryClears: 6 }).ok).toBe(false);
  });

  it('survives corrupt JSON rows in Redis hash and re-sanitizes display text', async () => {
    const redis = createMockRedis();
    await redis.zadd('clw:lb:zset', { score: 900_000_000, member: 'bad_json' });
    await redis.hset('clw:lb:public', { bad_json: '{not-valid-json' });
    await redis.zadd('clw:lb:zset', { score: 800_000_000, member: 'dirty_name' });
    await redis.hset('clw:lb:public', {
      dirty_name: JSON.stringify({
        id: 'dirty_name',
        name: '<script>Sam</script>',
        school: 'NP<b>',
        score: 800,
        totalTimeMs: 10000,
        firstTryClears: 5,
        submittedAt: 100,
      }),
    });

    const pub = await handleGetLeaderboard(redis, 50);
    expect(pub.entries.length).toBe(1);
    expect(pub.entries[0].name).not.toContain('<');
    expect(pub.entries[0].school).not.toContain('<');
  });

  it('enforces per-name and per-IP rate limits with HTTP 429', async () => {
    const redis = createMockRedis();
    const payload = { name: 'Spammer', school: 'NP', score: 500, totalTimeMs: 15000, firstTryClears: 4 };
    for (let i = 0; i < 3; i++) {
      const okRes = await handlePostScore(redis, payload, 1000 + i, '203.0.113.10');
      expect(okRes.status).toBe(200);
    }
    const nameLimited = await handlePostScore(redis, payload, 2000, '203.0.113.10');
    expect(nameLimited.status).toBe(429);

    // Distinct names from the same IP should hit the shared-WiFi-safe IP ceiling (40/min)
    const redis2 = createMockRedis();
    for (let i = 0; i < 40; i++) {
      const r = await handlePostScore(
        redis2,
        { name: `Player${i}`, school: 'NP', score: 400, totalTimeMs: 15000, firstTryClears: 3 },
        1000 + i,
        '198.51.100.7',
      );
      expect(r.status).toBe(200);
    }
    const ipLimited = await handlePostScore(
      redis2,
      { name: 'Player41', school: 'NP', score: 400, totalTimeMs: 15000, firstTryClears: 3 },
      5000,
      '198.51.100.7',
    );
    expect(ipLimited.status).toBe(429);
  });

  it('caps stored leaderboard entries at MAX_STORED_ENTRIES (500)', async () => {
    const redis = createMockRedis();
    for (let i = 0; i < MAX_STORED_ENTRIES + 5; i++) {
      const r = await handlePostScore(
        redis,
        { name: `Visitor${i}`, school: 'NP', score: 200 + (i % 100), totalTimeMs: 12000, firstTryClears: 2 },
        1000 + i,
      );
      expect(r.status).toBe(200);
    }
    const count = await redis.zcard('clw:lb:zset');
    expect(count).toBe(MAX_STORED_ENTRIES);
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
