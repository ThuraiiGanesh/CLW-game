import { Redis } from '@upstash/redis';

export const ZSET_KEY = 'clw:lb:zset';
export const PUBLIC_HASH_KEY = 'clw:lb:public';

export interface PublicLeaderboardEntry {
  id: string;
  name: string;
  school: string;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
  submittedAt: number;
}

export interface RedisLike {
  zrange(key: string, start: number, stop: number, opts?: { rev?: boolean }): Promise<string[]>;
  zcard(key: string): Promise<number>;
  zrevrank(key: string, member: string): Promise<number | null>;
  zadd(key: string, item: { score: number; member: string }): Promise<unknown>;
  hmget<T extends Record<string, unknown>>(key: string, ...fields: string[]): Promise<T | null>;
  hset(key: string, values: Record<string, unknown>): Promise<unknown>;
}

let cachedRedis: Redis | null = null;
let cachedKey = '';

export function resolveRedisEnv(
  env: Record<string, string | undefined> = process.env,
): { url: string; token: string } | null {
  const directPairs: Array<[string, string]> = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
  ];

  for (const [urlKey, tokenKey] of directPairs) {
    const url = env[urlKey]?.trim();
    const token = env[tokenKey]?.trim();
    if (url && token) return { url, token };
  }

  // Fallback for Marketplace connection prefixes (e.g., STORAGE_KV_REST_API_URL)
  for (const key of Object.keys(env)) {
    if (key.endsWith('_KV_REST_API_URL')) {
      const prefix = key.slice(0, -'_KV_REST_API_URL'.length);
      const url = env[key]?.trim();
      const token = env[`${prefix}_KV_REST_API_TOKEN`]?.trim();
      if (url && token) return { url, token };
    }
    if (key.endsWith('_UPSTASH_REDIS_REST_URL')) {
      const prefix = key.slice(0, -'_UPSTASH_REDIS_REST_URL'.length);
      const url = env[key]?.trim();
      const token = env[`${prefix}_UPSTASH_REDIS_REST_TOKEN`]?.trim();
      if (url && token) return { url, token };
    }
  }

  return null;
}

export function getRedis(): Redis | null {
  const creds = resolveRedisEnv(process.env);
  if (!creds) return null;

  const key = `${creds.url}|${creds.token}`;
  if (cachedRedis && cachedKey === key) return cachedRedis;

  try {
    cachedRedis = new Redis({ url: creds.url, token: creds.token });
    cachedKey = key;
    return cachedRedis;
  } catch (err) {
    console.error('Failed to initialize Upstash Redis client:', err);
    return null;
  }
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export const MAX_TOTAL_SCORE = 1575; // 6 * 200 + (0+25+50+75+100+125)

export function maxAllowedScoreForFirstTries(firstTryClears: number): number {
  const k = Math.max(0, Math.min(6, Math.floor(firstTryClears)));
  return k * 200 + (k > 1 ? ((k - 1) * k * 25) / 2 : 0);
}

export function computeCompositeRankScore(score: number, totalTimeMs: number): number {
  const safeScore = Math.max(0, Math.min(MAX_TOTAL_SCORE, Math.round(score)));
  const clampedTime = Math.max(0, Math.min(999_999, Math.round(totalTimeMs)));
  return safeScore * 1_000_000 + (999_999 - clampedTime);
}

export interface ValidatedScorePayload {
  name: string;
  school: string;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
}

export function validateScorePayload(
  body: unknown,
): { ok: true; data: ValidatedScorePayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request payload.' };
  }
  const obj = body as Record<string, unknown>;
  const name = sanitizeText(obj.name, 24);
  if (!name) {
    return { ok: false, error: 'Name is required.' };
  }

  const school = sanitizeText(obj.school, 40);
  const score = Number(obj.score);
  const totalTimeMs = Number(obj.totalTimeMs);
  const firstTryClears = Number(obj.firstTryClears);

  if (!Number.isFinite(score) || !Number.isInteger(score) || score < 0 || score > MAX_TOTAL_SCORE) {
    return { ok: false, error: 'Invalid score value.' };
  }
  if (!Number.isFinite(totalTimeMs) || totalTimeMs < 0 || totalTimeMs > 600_000) {
    return { ok: false, error: 'Invalid completion time.' };
  }
  if (
    !Number.isFinite(firstTryClears) ||
    !Number.isInteger(firstTryClears) ||
    firstTryClears < 0 ||
    firstTryClears > 6
  ) {
    return { ok: false, error: 'Invalid first-try count.' };
  }

  // Anti-tamper invariant: speed + max consecutive streak bonuses for k first-try clears
  if (score > maxAllowedScoreForFirstTries(firstTryClears)) {
    return { ok: false, error: 'Score exceeds maximum possible for first-try clears.' };
  }
  if (firstTryClears === 0 && score !== 0) {
    return { ok: false, error: 'Score must be 0 when no missions were cleared on first try.' };
  }

  return {
    ok: true,
    data: {
      name,
      school,
      score,
      totalTimeMs: Math.round(totalTimeMs),
      firstTryClears,
    },
  };
}

function parsePublicEntry(raw: unknown): PublicLeaderboardEntry | null {
  if (!raw) return null;
  const obj = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>);
  if (!obj || typeof obj.id !== 'string' || typeof obj.name !== 'string') return null;
  return {
    id: obj.id,
    name: obj.name,
    school: typeof obj.school === 'string' ? obj.school : '',
    score: Number(obj.score) || 0,
    totalTimeMs: Number(obj.totalTimeMs) || 0,
    firstTryClears: Number(obj.firstTryClears) || 0,
    submittedAt: Number(obj.submittedAt) || 0,
  };
}

export async function handleGetLeaderboard(
  redis: RedisLike | null,
  limit = 50,
): Promise<{ mode: 'live' | 'unconfigured'; totalPlayers: number; entries: PublicLeaderboardEntry[] }> {
  if (!redis) {
    return { mode: 'unconfigured', totalPlayers: 0, entries: [] };
  }
  const [totalPlayers, ids] = await Promise.all([
    redis.zcard(ZSET_KEY),
    redis.zrange(ZSET_KEY, 0, Math.max(0, limit - 1), { rev: true }),
  ]);

  if (!ids || ids.length === 0) {
    return { mode: 'live', totalPlayers: 0, entries: [] };
  }

  const rawMap = await redis.hmget<Record<string, unknown>>(PUBLIC_HASH_KEY, ...ids);
  const entries: PublicLeaderboardEntry[] = [];
  if (rawMap) {
    for (const id of ids) {
      const parsed = parsePublicEntry(rawMap[id]);
      if (parsed) entries.push(parsed);
    }
  }
  return { mode: 'live', totalPlayers, entries };
}

export async function handlePostScore(
  redis: RedisLike | null,
  body: unknown,
  now = Date.now(),
): Promise<{
  status: number;
  payload: Record<string, unknown>;
}> {
  const validation = validateScorePayload(body);
  if (!validation.ok) {
    return { status: 400, payload: { error: validation.error } };
  }
  if (!redis) {
    return { status: 200, payload: { mode: 'unconfigured', saved: false } };
  }

  const data = validation.data;
  const id = `e_${now}_${Math.random().toString(36).slice(2, 8)}`;
  const publicEntry: PublicLeaderboardEntry = {
    id,
    name: data.name,
    school: data.school,
    score: data.score,
    totalTimeMs: data.totalTimeMs,
    firstTryClears: data.firstTryClears,
    submittedAt: now,
  };

  const compositeScore = computeCompositeRankScore(data.score, data.totalTimeMs);
  await redis.zadd(ZSET_KEY, { score: compositeScore, member: id });
  await redis.hset(PUBLIC_HASH_KEY, { [id]: JSON.stringify(publicEntry) });

  const [rankIdx, totalPlayers] = await Promise.all([
    redis.zrevrank(ZSET_KEY, id),
    redis.zcard(ZSET_KEY),
  ]);

  return {
    status: 200,
    payload: {
      mode: 'live',
      saved: true,
      rank: rankIdx !== null ? rankIdx + 1 : totalPlayers,
      totalPlayers,
      entry: publicEntry,
    },
  };
}
