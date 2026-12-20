import { normalizePhone } from '../state/scoring';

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

export interface StaffWinnerEntry extends PublicLeaderboardEntry {
  phone: string;
  passCode: string;
  pdpaConsentAt: number | null;
}

export interface LeaderboardResponse {
  mode: 'live' | 'local';
  totalPlayers: number;
  entries: PublicLeaderboardEntry[];
}

export interface SubmitScorePayload {
  name: string;
  school: string;
  phone: string;
  pdpaConsent: boolean;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
  passCode: string;
}

export interface SubmitScoreResult {
  mode: 'live' | 'local';
  saved: boolean;
  duplicatePhone: boolean;
  rank: number | null;
  totalPlayers: number;
  entry: PublicLeaderboardEntry | null;
  error?: string;
}

const LOCAL_PUBLIC_KEY = 'clw_quest_local_lb_v1';
const LOCAL_PRIVATE_KEY = 'clw_quest_local_private_v1';
const LOCAL_STAFF_PIN = 'CLW2026';

interface LocalPrivateMap {
  [id: string]: {
    phone: string;
    passCode: string;
    pdpaConsentAt: number;
  };
}

function sortEntries(entries: PublicLeaderboardEntry[]): PublicLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.totalTimeMs !== b.totalTimeMs) return a.totalTimeMs - b.totalTimeMs;
    return a.submittedAt - b.submittedAt;
  });
}

function readLocalPublic(): PublicLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_PUBLIC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sortEntries(parsed) : [];
  } catch {
    return [];
  }
}

function readLocalPrivate(): LocalPrivateMap {
  try {
    const raw = localStorage.getItem(LOCAL_PRIVATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalData(pub: PublicLeaderboardEntry[], priv: LocalPrivateMap): void {
  try {
    localStorage.setItem(LOCAL_PUBLIC_KEY, JSON.stringify(pub));
    localStorage.setItem(LOCAL_PRIVATE_KEY, JSON.stringify(priv));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardResponse> {
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'GET',
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as {
        mode?: string;
        totalPlayers?: number;
        entries?: PublicLeaderboardEntry[];
      };
      if (data.mode === 'live' && Array.isArray(data.entries)) {
        return {
          mode: 'live',
          totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : data.entries.length,
          entries: data.entries,
        };
      }
    }
  } catch {
    // Seamless local fallback when backend unavailable (e.g., local vite preview or offline)
  }

  const local = readLocalPublic();
  return {
    mode: 'local',
    totalPlayers: local.length,
    entries: local,
  };
}

export async function submitScore(payload: SubmitScorePayload): Promise<SubmitScoreResult> {
  const normalizedPhone = normalizePhone(payload.phone);

  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, phone: normalizedPhone }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        mode?: string;
        saved?: boolean;
        duplicatePhone?: boolean;
        rank?: number | null;
        totalPlayers?: number;
        entry?: PublicLeaderboardEntry | null;
      };
      if (data.mode === 'live') {
        return {
          mode: 'live',
          saved: Boolean(data.saved),
          duplicatePhone: Boolean(data.duplicatePhone),
          rank: typeof data.rank === 'number' ? data.rank : null,
          totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : 0,
          entry: data.entry ?? null,
        };
      }
    }
  } catch {
    // Fall back to local leaderboard storage
  }

  // Local fallback enforces the same 1-official-entry-per-phone & separate private contact rules
  const pubList = readLocalPublic();
  const privMap = readLocalPrivate();

  if (normalizedPhone) {
    const dupId = Object.keys(privMap).find((id) => privMap[id]?.phone === normalizedPhone);
    if (dupId) {
      const sorted = sortEntries(pubList);
      const existingIdx = sorted.findIndex((e) => e.id === dupId);
      return {
        mode: 'local',
        saved: false,
        duplicatePhone: true,
        rank: existingIdx >= 0 ? existingIdx + 1 : null,
        totalPlayers: sorted.length,
        entry: existingIdx >= 0 ? sorted[existingIdx] : null,
      };
    }
  }

  const now = Date.now();
  const id = `loc_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: PublicLeaderboardEntry = {
    id,
    name: payload.name.trim().slice(0, 24),
    school: payload.school.trim().slice(0, 40),
    score: Math.max(0, Math.min(1200, Math.round(payload.score))),
    totalTimeMs: Math.max(0, Math.round(payload.totalTimeMs)),
    firstTryClears: Math.max(0, Math.min(6, Math.round(payload.firstTryClears))),
    prizeEligible: Boolean(normalizedPhone),
    submittedAt: now,
  };

  pubList.push(entry);
  const sorted = sortEntries(pubList);
  privMap[id] = {
    phone: normalizedPhone,
    passCode: payload.passCode,
    pdpaConsentAt: payload.pdpaConsent ? now : 0,
  };
  writeLocalData(sorted, privMap);

  const rank = sorted.findIndex((e) => e.id === id) + 1;
  return {
    mode: 'local',
    saved: true,
    duplicatePhone: false,
    rank,
    totalPlayers: sorted.length,
    entry,
  };
}

export async function fetchStaffWinners(
  pin: string,
): Promise<{ ok: true; mode: 'live' | 'local'; winners: StaffWinnerEntry[] } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/staff-winners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    if (res.status === 401) {
      return { ok: false, error: 'Incorrect staff PIN.' };
    }
    if (res.ok) {
      const data = (await res.json()) as { mode?: string; winners?: StaffWinnerEntry[] };
      if (data.mode === 'live' && Array.isArray(data.winners)) {
        return { ok: true, mode: 'live', winners: data.winners };
      }
    }
  } catch {
    // Fall back to local demo check
  }

  if (pin.trim() !== LOCAL_STAFF_PIN) {
    return { ok: false, error: 'Incorrect staff PIN.' };
  }

  const pub = readLocalPublic();
  const priv = readLocalPrivate();
  const winners: StaffWinnerEntry[] = pub.map((e) => ({
    ...e,
    phone: priv[e.id]?.phone ?? '',
    passCode: priv[e.id]?.passCode ?? '',
    pdpaConsentAt: priv[e.id]?.pdpaConsentAt || null,
  }));
  return { ok: true, mode: 'local', winners };
}

export async function clearStaffLeaderboard(
  pin: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/staff-winners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, action: 'clear', confirm: 'RESET_OPEN_HOUSE' }),
    });
    if (res.status === 401) {
      return { ok: false, error: 'Incorrect staff PIN.' };
    }
    if (res.ok) {
      const data = (await res.json()) as { mode?: string; cleared?: boolean };
      if (data.mode === 'live' && data.cleared) {
        return { ok: true };
      }
    }
  } catch {
    // Local fallback
  }

  if (pin.trim() !== LOCAL_STAFF_PIN) {
    return { ok: false, error: 'Incorrect staff PIN.' };
  }
  try {
    localStorage.removeItem(LOCAL_PUBLIC_KEY);
    localStorage.removeItem(LOCAL_PRIVATE_KEY);
  } catch {
    // ignore
  }
  return { ok: true };
}
