import { MISSIONS, type MissionId } from '../data/missions';

export const STORAGE_KEY = 'clw_quest_v1';

export interface ProgressState {
  completedIds: MissionId[];
  attemptsByMission: Partial<Record<MissionId, number>>;
  startedAt: number | null;
  completedAt: number | null;
  passCode: string | null;
  redeemedAt: number | null;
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
    completedIds: [],
    attemptsByMission: {},
    startedAt: null,
    completedAt: null,
    passCode: null,
    redeemedAt: null,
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

    return {
      completedIds,
      attemptsByMission:
        parsed.attemptsByMission && typeof parsed.attemptsByMission === 'object'
          ? { ...parsed.attemptsByMission }
          : {},
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      completedAt: typeof parsed.completedAt === 'number' ? parsed.completedAt : null,
      passCode: typeof parsed.passCode === 'string' ? parsed.passCode : null,
      redeemedAt: typeof parsed.redeemedAt === 'number' ? parsed.redeemedAt : null,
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

export function completeMission(
  state: ProgressState,
  id: MissionId,
  now: number = Date.now(),
): { state: ProgressState; newlyCompleted: boolean; allDone: boolean } {
  const already = state.completedIds.includes(id);
  const completedIds = already ? state.completedIds : [...state.completedIds, id];
  const allDone = completedIds.length >= MISSIONS.length;
  const attempts = state.attemptsByMission[id] ?? 0;

  const next: ProgressState = {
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

  return { state: next, newlyCompleted: !already, allDone };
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
