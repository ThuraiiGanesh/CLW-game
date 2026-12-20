import { MISSIONS, type MissionId } from '../data/missions';

export const STORAGE_KEY = 'clw_quest_v1';

export interface VisitorProfile {
  name: string;
  school: string;
  phone: string;
  pdpaConsent: boolean;
  signedInAt: number;
}

export interface MissionScoreEntry {
  points: number;
  answerTimeMs: number;
  timedOut: boolean;
}

export interface ProgressState {
  profile: VisitorProfile | null;
  noticeboardSeen: boolean;
  completedIds: MissionId[];
  attemptsByMission: Partial<Record<MissionId, number>>;
  missionScores: Partial<Record<MissionId, MissionScoreEntry>>;
  startedAt: number | null;
  completedAt: number | null;
  passCode: string | null;
  redeemedAt: number | null;
  leaderboardSubmitted: boolean;
  submittedRank: number | null;
  submittedMode: 'live' | 'local' | null;
  duplicatePhoneNotice: boolean;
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
    startedAt: null,
    completedAt: null,
    passCode: null,
    redeemedAt: null,
    leaderboardSubmitted: false,
    submittedRank: null,
    submittedMode: null,
    duplicatePhoneNotice: false,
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
            phone: typeof parsed.profile.phone === 'string' ? parsed.profile.phone.trim() : '',
            pdpaConsent: Boolean(parsed.profile.pdpaConsent),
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
      duplicatePhoneNotice: Boolean(parsed.duplicatePhoneNotice),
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
): ProgressState {
  // Never overwrite an already-recorded official mission score on replay
  if (state.missionScores[id]) return state;
  return {
    ...state,
    missionScores: {
      ...state.missionScores,
      [id]: {
        points: Math.max(0, Math.round(points)),
        answerTimeMs: Math.max(0, Math.round(answerTimeMs)),
        timedOut,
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
    next = recordMissionScore(next, id, scoreMeta.points, scoreMeta.answerTimeMs, scoreMeta.timedOut);
  }

  return { state: next, newlyCompleted: !already, allDone };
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
      tagline: 'Flawless run! Zero fines across NP LegalTech Street.',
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
    tagline: 'Tested, learned, and automated every safeguard on the street.',
  };
}
