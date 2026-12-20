import { MISSIONS, type MissionId } from '../data/missions';

export const STORAGE_KEY = 'clw_quest_v1';

export interface VisitorProfile {
  name: string;
  school: string;
  signedInAt: number;
}

export interface MissionScoreEntry {
  points: number;
  answerTimeMs: number;
  timedOut: boolean;
  streakBonus?: number;
  streakCount?: number;
}

export interface ProgressState {
  profile: VisitorProfile | null;
  noticeboardSeen: boolean;
  completedIds: MissionId[];
  attemptsByMission: Partial<Record<MissionId, number>>;
  missionScores: Partial<Record<MissionId, MissionScoreEntry>>;
  currentStreak: number;
  bestStreak: number;
  startedAt: number | null;
  completedAt: number | null;
  passCode: string | null;
  redeemedAt: number | null;
  leaderboardSubmitted: boolean;
  submittedRank: number | null;
  submittedMode: 'live' | 'local' | null;
  muted: boolean;
  showDpad: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ArchetypeResult {
  title: string;
  tagline: string;
}

const VALID_IDS = new Set<MissionId>(MISSIONS.map((m) => m.id));

function getSafeStorage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createInitialProgress(): ProgressState {
  return {
    profile: null,
    noticeboardSeen: false,
    completedIds: [],
    attemptsByMission: {},
    missionScores: {},
    currentStreak: 0,
    bestStreak: 0,
    startedAt: null,
    completedAt: null,
    passCode: null,
    redeemedAt: null,
    leaderboardSubmitted: false,
    submittedRank: null,
    submittedMode: null,
    muted: false,
    showDpad: false,
  };
}

export function generatePassCode(seedNow: number = Date.now()): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = Math.floor(Math.random() * 0x7fffffff);
  let value = (((seedNow | 0) ^ rand) >>> 0);
  let code = '';
  for (let i = 0; i < 4; i++) {
    const idx = Math.abs(value) % alphabet.length;
    code += alphabet[idx];
    value = ((Math.imul(value, 1664525) + 1013904223) >>> 0);
  }
  return `CLW-N16-${code}`;
}

export function loadProgress(customStorage?: StorageLike): ProgressState {
  const store = getSafeStorage(customStorage);
  if (!store) return createInitialProgress();

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const completedIds = Array.isArray(parsed.completedIds)
      ? Array.from(new Set(parsed.completedIds.filter((id): id is MissionId => VALID_IDS.has(id as MissionId))))
      : [];

    const profile =
      parsed.profile &&
      typeof parsed.profile === 'object' &&
      typeof parsed.profile.name === 'string' &&
      parsed.profile.name.trim().length > 0
        ? {
            name: parsed.profile.name.trim(),
            school: typeof parsed.profile.school === 'string' ? parsed.profile.school.trim() : '',
            signedInAt: typeof parsed.profile.signedInAt === 'number' ? parsed.profile.signedInAt : Date.now(),
          }
        : null;

    return {
      profile,
      noticeboardSeen: Boolean(parsed.noticeboardSeen),
      completedIds,
      attemptsByMission:
        parsed.attemptsByMission && typeof parsed.attemptsByMission === 'object'
          ? { ...parsed.attemptsByMission }
          : {},
      missionScores:
        parsed.missionScores && typeof parsed.missionScores === 'object'
          ? { ...parsed.missionScores }
          : {},
      currentStreak: typeof parsed.currentStreak === 'number' ? Math.max(0, Math.floor(parsed.currentStreak)) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, Math.floor(parsed.bestStreak)) : 0,
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      completedAt: typeof parsed.completedAt === 'number' ? parsed.completedAt : null,
      passCode: typeof parsed.passCode === 'string' ? parsed.passCode : null,
      redeemedAt: typeof parsed.redeemedAt === 'number' ? parsed.redeemedAt : null,
      leaderboardSubmitted: Boolean(parsed.leaderboardSubmitted),
      submittedRank: typeof parsed.submittedRank === 'number' ? parsed.submittedRank : null,
      submittedMode:
        parsed.submittedMode === 'live' || parsed.submittedMode === 'local'
          ? parsed.submittedMode
          : null,
      muted: Boolean(parsed.muted),
      showDpad: Boolean(parsed.showDpad),
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: ProgressState, customStorage?: StorageLike): void {
  const store = getSafeStorage(customStorage);
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private-mode errors cleanly
  }
}

export function setVisitorProfile(state: ProgressState, profile: VisitorProfile): ProgressState {
  return {
    ...state,
    profile: { ...profile },
  };
}

export function markNoticeboardSeen(state: ProgressState): ProgressState {
  return { ...state, noticeboardSeen: true };
}

export function ensureStarted(state: ProgressState, now: number = Date.now()): ProgressState {
  if (state.startedAt !== null) return state;
  return { ...state, startedAt: now };
}

export function recordMissionAttempt(state: ProgressState, id: MissionId): ProgressState {
  const prev = state.attemptsByMission[id] ?? 0;
  return {
    ...state,
    currentStreak: 0,
    attemptsByMission: {
      ...state.attemptsByMission,
      [id]: prev + 1,
    },
  };
}

export function recordMissionScore(
  state: ProgressState,
  id: MissionId,
  points: number,
  answerTimeMs: number,
  timedOut: boolean,
  streakBonus = 0,
  streakCount = 0,
): ProgressState {
  if (state.missionScores[id]) return state;
  return {
    ...state,
    missionScores: {
      ...state.missionScores,
      [id]: {
        points: Math.max(0, Math.round(points)),
        answerTimeMs: Math.max(0, Math.round(answerTimeMs)),
        timedOut,
        streakBonus: Math.max(0, Math.round(streakBonus)),
        streakCount: Math.max(0, Math.floor(streakCount)),
      },
    },
  };
}

export function completeMission(
  state: ProgressState,
  id: MissionId,
  now: number = Date.now(),
  scoreMeta?: MissionScoreEntry,
): { state: ProgressState; newlyCompleted: boolean; allDone: boolean } {
  const already = state.completedIds.includes(id);
  const completedIds = already ? state.completedIds : [...state.completedIds, id];
  const allDone = completedIds.length >= MISSIONS.length;
  const attempts = state.attemptsByMission[id] ?? 0;

  let next: ProgressState = {
    ...state,
    startedAt: state.startedAt ?? now,
    completedIds,
    attemptsByMission: {
      ...state.attemptsByMission,
      [id]: already ? attempts : attempts + 1,
    },
    completedAt: allDone ? (state.completedAt ?? now) : state.completedAt,
    passCode: allDone ? (state.passCode ?? generatePassCode(now)) : state.passCode,
  };

  if (!already && scoreMeta) {
    const newStreak =
      scoreMeta.points > 0
        ? (typeof scoreMeta.streakCount === 'number' ? scoreMeta.streakCount : state.currentStreak + 1)
        : 0;
    next = {
      ...recordMissionScore(
        next,
        id,
        scoreMeta.points,
        scoreMeta.answerTimeMs,
        scoreMeta.timedOut,
        scoreMeta.streakBonus ?? 0,
        newStreak,
      ),
      currentStreak: newStreak,
      bestStreak: Math.max(state.bestStreak, newStreak),
    };
  }

  return { state: next, newlyCompleted: !already, allDone };
}

/**
 * Returns the 0-based index of the next sequential stop on the route (0..5), or 6 if all cleared.
 */
export function getCurrentStopIndex(state: ProgressState): number {
  const doneSet = new Set(state.completedIds);
  for (let i = 0; i < MISSIONS.length; i++) {
    if (!doneSet.has(MISSIONS[i].id)) return i;
  }
  return MISSIONS.length;
}

export function getTotalScore(state: ProgressState): number {
  let total = 0;
  for (const m of MISSIONS) {
    total += state.missionScores[m.id]?.points ?? 0;
  }
  return total;
}

export function getTotalAnswerTimeMs(state: ProgressState): number {
  let total = 0;
  for (const m of MISSIONS) {
    total += state.missionScores[m.id]?.answerTimeMs ?? 0;
  }
  return total;
}

export function redeemGoodiePass(state: ProgressState, now: number = Date.now()): ProgressState {
  if (state.redeemedAt !== null) return state;
  return { ...state, redeemedAt: now };
}

export function resetProgress(state: ProgressState, customStorage?: StorageLike): ProgressState {
  const fresh: ProgressState = {
    ...createInitialProgress(),
    muted: state.muted,
    showDpad: state.showDpad,
  };
  saveProgress(fresh, customStorage);
  return fresh;
}

export function countFirstTryClears(state: ProgressState): number {
  return state.completedIds.filter((id) => (state.attemptsByMission[id] ?? 1) === 1).length;
}

export function getElapsedSeconds(state: ProgressState, now: number = Date.now()): number {
  if (!state.startedAt) return 0;
  const end = state.completedAt ?? now;
  return Math.max(0, Math.round((end - state.startedAt) / 1000));
}

export function getArchetype(state: ProgressState): ArchetypeResult {
  const firstTries = countFirstTryClears(state);
  const elapsed = getElapsedSeconds(state);

  if (firstTries === MISSIONS.length) {
    return {
      title: 'LegalTech Guardian',
      tagline: 'Flawless run! Zero fines across NP LegalTech Trail.',
    };
  }
  if (elapsed > 0 && elapsed <= 135 && firstTries >= 4) {
    return {
      title: 'Cyber-Law Specialist',
      tagline: 'Sharp instincts and fast compliance calls under pressure.',
    };
  }
  return {
    title: 'Compliance Architect',
    tagline: 'Tested, learned, and automated every safeguard along the route.',
  };
}
