export interface PublicLeaderboardEntry {
  id: string;
  name: string;
  school: string;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
  submittedAt: number;
}

export interface LeaderboardResponse {
  mode: 'live' | 'local';
  totalPlayers: number;
  entries: PublicLeaderboardEntry[];
}

export interface SubmitScorePayload {
  name: string;
  school: string;
  score: number;
  totalTimeMs: number;
  firstTryClears: number;
}

export interface SubmitScoreResult {
  mode: 'live' | 'local';
  saved: boolean;
  rank: number | null;
  totalPlayers: number;
  entry: PublicLeaderboardEntry | null;
  error?: string;
}

const LOCAL_PUBLIC_KEY = 'clw_quest_local_lb_v2';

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

function writeLocalPublic(pub: PublicLeaderboardEntry[]): void {
  try {
    localStorage.setItem(LOCAL_PUBLIC_KEY, JSON.stringify(pub));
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
    // Seamless local fallback when backend unavailable
  }

  const local = readLocalPublic();
  return {
    mode: 'local',
    totalPlayers: local.length,
    entries: local,
  };
}

export async function submitScore(payload: SubmitScorePayload): Promise<SubmitScoreResult> {
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        mode?: string;
        saved?: boolean;
        rank?: number | null;
        totalPlayers?: number;
        entry?: PublicLeaderboardEntry | null;
      };
      if (data.mode === 'live') {
        return {
          mode: 'live',
          saved: Boolean(data.saved),
          rank: typeof data.rank === 'number' ? data.rank : null,
          totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : 0,
          entry: data.entry ?? null,
        };
      }
    }
  } catch {
    // Fall back to local leaderboard storage
  }

  const pubList = readLocalPublic();
  const now = Date.now();
  const id = `loc_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: PublicLeaderboardEntry = {
    id,
    name: payload.name.trim().slice(0, 24),
    school: payload.school.trim().slice(0, 40),
    score: Math.max(0, Math.min(1200, Math.round(payload.score))),
    totalTimeMs: Math.max(0, Math.round(payload.totalTimeMs)),
    firstTryClears: Math.max(0, Math.min(6, Math.round(payload.firstTryClears))),
    submittedAt: now,
  };

  pubList.push(entry);
  const sorted = sortEntries(pubList);
  writeLocalPublic(sorted);

  const rank = sorted.findIndex((e) => e.id === id) + 1;
  return {
    mode: 'local',
    saved: true,
    rank,
    totalPlayers: sorted.length,
    entry,
  };
}
