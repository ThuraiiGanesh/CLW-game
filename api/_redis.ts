import { createHash, timingSafeEqual } from 'node:crypto';
import { Redis } from '@upstash/redis';

export const ZSET_KEY = 'clw:lb:zset';
export const PUBLIC_HASH_KEY = 'clw:lb:public';
export const PRIVATE_HASH_KEY = 'clw:lb:private';
export const PHONE_HASH_KEY = 'clw:lb:phones';

export interface PublicLeaderboardEntry {
  id: string;
  name: string;
  school: string;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
  prizeEligible: boolean;
  submittedAt: number;
}

export interface PrivateContactRecord {
  phone: string;
  passCode: string;
  pdpaConsentAt: number;
}

export interface StaffWinnerEntry extends PublicLeaderboardEntry {
  phone: string;
  passCode: string;
  pdpaConsentAt: number | null;
}

export interface RedisLike {
  zrange(key: string, start: number, stop: number, opts?: { rev?: boolean }): Promise<string[]>;
  zcard(key: string): Promise<number>;
  zrevrank(key: string, member: string): Promise<number | null>;
  zadd(key: string, item: { score: number; member: string }): Promise<unknown>;
  hget<T = unknown>(key: string, field: string): Promise<T | null>;
  hmget<T extends Record<string, unknown>>(key: string, ...fields: string[]): Promise<T | null>;
  hset(key: string, values: Record<string, unknown>): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
}

let cachedRedis: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    cachedRedis = null;
    return null;
  }
  try {
    cachedRedis = new Redis({ url, token });
  } catch (err) {
    console.error('Failed to initialize Upstash Redis client:', err);
    cachedRedis = null;
  }
  return cachedRedis;
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizePhoneServer(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 10 && digits.startsWith('65')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function hashPhone(normalizedPhone: string): string {
  const salt = process.env.PHONE_HASH_SALT || 'clw-n16-openhouse';
  return createHash('sha256').update(`${salt}:${normalizedPhone}`).digest('hex');
}

export function computeCompositeRankScore(score: number, totalTimeMs: number): number {
  const safeScore = Math.max(0, Math.min(1200, Math.round(score)));
  const clampedTime = Math.max(0, Math.min(999_999, Math.round(totalTimeMs)));
  return safeScore * 1_000_000 + (999_999 - clampedTime);
}

export interface ValidatedScorePayload {
  name: string;
  school: string;
  phone: string;
  pdpaConsent: boolean;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
  passCode: string;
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
  const phone = normalizePhoneServer(obj.phone);
  const pdpaConsent = Boolean(obj.pdpaConsent);

  if (phone && !/^\d{8,15}$/.test(phone)) {
    return { ok: false, error: 'Please enter a valid phone number (8–15 digits).' };
  }
  if (phone && !pdpaConsent) {
    return { ok: false, error: 'PDPA consent is required to enter your phone number.' };
  }

  const score = Number(obj.score);
  const totalTimeMs = Number(obj.totalTimeMs);
  const firstTryClears = Number(obj.firstTryClears);

  if (!Number.isFinite(score) || !Number.isInteger(score) || score < 0 || score > 1200) {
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

  // Anti-tamper invariant: each 1st-try clear yields at most 200 pts
  if (score > firstTryClears * 200) {
    return { ok: false, error: 'Score exceeds maximum possible for first-try clears.' };
  }
  if (firstTryClears === 0 && score !== 0) {
    return { ok: false, error: 'Score must be 0 when no missions were cleared on first try.' };
  }

  const passCode = sanitizeText(obj.passCode, 20) || 'CLW-N16';

  return {
    ok: true,
    data: {
      name,
      school,
      phone,
      pdpaConsent,
      score,
      totalTimeMs: Math.round(totalTimeMs),
      firstTryClears,
      passCode,
    },
  };
}

export function verifyStaffPin(pin: unknown): boolean {
  if (typeof pin !== 'string' || !pin.trim()) return false;
  const expected = process.env.STAFF_PIN || 'CLW2026';
  const a = Buffer.from(pin.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function parsePublicEntry(raw: unknown): PublicLeaderboardEntry | null {
  if (!raw) return null;
  const obj = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>);
  if (!obj || typeof obj.id !== 'string' || typeof obj.name !== 'string') return null;
  // Strictly construct public object — never forward phone/passCode!
  return {
    id: obj.id,
    name: obj.name,
    school: typeof obj.school === 'string' ? obj.school : '',
    score: Number(obj.score) || 0,
    totalTimeMs: Number(obj.totalTimeMs) || 0,
    firstTryClears: Number(obj.firstTryClears) || 0,
    prizeEligible: Boolean(obj.prizeEligible),
    submittedAt: Number(obj.submittedAt) || 0,
  };
}

function parsePrivateRecord(raw: unknown): PrivateContactRecord | null {
  if (!raw) return null;
  const obj = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>);
  if (!obj) return null;
  return {
    phone: typeof obj.phone === 'string' ? obj.phone : '',
    passCode: typeof obj.passCode === 'string' ? obj.passCode : '',
    pdpaConsentAt: typeof obj.pdpaConsentAt === 'number' ? obj.pdpaConsentAt : 0,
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
  const pHash = data.phone ? hashPhone(data.phone) : null;

  if (pHash) {
    const existingId = await redis.hget<string>(PHONE_HASH_KEY, pHash);
    if (existingId) {
      const [rankIdx, existingRaw] = await Promise.all([
        redis.zrevrank(ZSET_KEY, existingId),
        redis.hget(PUBLIC_HASH_KEY, existingId),
      ]);
      const existing = parsePublicEntry(existingRaw);
      return {
        status: 200,
        payload: {
          mode: 'live',
          saved: false,
          duplicatePhone: true,
          rank: rankIdx !== null ? rankIdx + 1 : null,
          entry: existing,
        },
      };
    }
  }

  const id = `e_${now}_${Math.random().toString(36).slice(2, 8)}`;
  const publicEntry: PublicLeaderboardEntry = {
    id,
    name: data.name,
    school: data.school,
    score: data.score,
    totalTimeMs: data.totalTimeMs,
    firstTryClears: data.firstTryClears,
    prizeEligible: Boolean(data.phone),
    submittedAt: now,
  };

  const compositeScore = computeCompositeRankScore(data.score, data.totalTimeMs);
  await redis.zadd(ZSET_KEY, { score: compositeScore, member: id });
  await redis.hset(PUBLIC_HASH_KEY, { [id]: JSON.stringify(publicEntry) });

  const privateRecord: PrivateContactRecord = {
    phone: data.phone,
    passCode: data.passCode,
    pdpaConsentAt: data.pdpaConsent ? now : 0,
  };
  await redis.hset(PRIVATE_HASH_KEY, { [id]: JSON.stringify(privateRecord) });

  if (pHash) {
    await redis.hset(PHONE_HASH_KEY, { [pHash]: id });
  }

  const [rankIdx, totalPlayers] = await Promise.all([
    redis.zrevrank(ZSET_KEY, id),
    redis.zcard(ZSET_KEY),
  ]);

  return {
    status: 200,
    payload: {
      mode: 'live',
      saved: true,
      duplicatePhone: false,
      rank: rankIdx !== null ? rankIdx + 1 : totalPlayers,
      totalPlayers,
      entry: publicEntry,
    },
  };
}

export async function handleStaffWinners(
  redis: RedisLike | null,
  body: unknown,
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (!verifyStaffPin(obj.pin)) {
    return { status: 401, payload: { error: 'Invalid staff PIN.' } };
  }
  if (!redis) {
    return { status: 200, payload: { mode: 'unconfigured', winners: [] } };
  }

  if (obj.action === 'clear') {
    if (obj.confirm !== 'RESET_OPEN_HOUSE') {
      return { status: 400, payload: { error: 'Confirmation phrase missing.' } };
    }
    await redis.del(ZSET_KEY, PUBLIC_HASH_KEY, PRIVATE_HASH_KEY, PHONE_HASH_KEY);
    return { status: 200, payload: { mode: 'live', cleared: true, winners: [] } };
  }

  const ids = await redis.zrange(ZSET_KEY, 0, 29, { rev: true });
  if (!ids || ids.length === 0) {
    return { status: 200, payload: { mode: 'live', winners: [] } };
  }

  const [pubMap, privMap] = await Promise.all([
    redis.hmget<Record<string, unknown>>(PUBLIC_HASH_KEY, ...ids),
    redis.hmget<Record<string, unknown>>(PRIVATE_HASH_KEY, ...ids),
  ]);

  const winners: StaffWinnerEntry[] = [];
  for (const id of ids) {
    const pub = parsePublicEntry(pubMap?.[id]);
    if (!pub) continue;
    const priv = parsePrivateRecord(privMap?.[id]);
    winners.push({
      ...pub,
      phone: priv?.phone ?? '',
      passCode: priv?.passCode ?? '',
      pdpaConsentAt: priv?.pdpaConsentAt || null,
    });
  }

  return { status: 200, payload: { mode: 'live', winners } };
}
