import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../../src/data/missions';
import {
  completeMission,
  countFirstTryClears,
  createInitialProgress,
  generatePassCode,
  getArchetype,
  getCurrentStopIndex,
  getTotalAnswerTimeMs,
  getTotalScore,
  loadProgress,
  markNoticeboardSeen,
  recordMissionAttempt,
  redeemGoodiePass,
  resetProgress,
  saveProgress,
  setVisitorProfile,
  type StorageLike,
} from '../../src/state/progress';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('progress state', () => {
  it('completes all 6 missions in order, advancing getCurrentStopIndex 0 -> 6', () => {
    let state = createInitialProgress();
    for (let i = 0; i < MISSIONS.length; i++) {
      expect(getCurrentStopIndex(state)).toBe(i);
      const res = completeMission(state, MISSIONS[i].id, 1000 + i * 10000);
      state = res.state;
      expect(res.newlyCompleted).toBe(true);
      if (i < MISSIONS.length - 1) {
        expect(res.allDone).toBe(false);
        expect(state.passCode).toBeNull();
      } else {
        expect(res.allDone).toBe(true);
        expect(state.passCode).toMatch(/^CLW-N16-[A-Z0-9]{4}$/);
      }
    }
    expect(getCurrentStopIndex(state)).toBe(6);
    expect(countFirstTryClears(state)).toBe(6);
    expect(getArchetype(state).title).toBe('LegalTech Guardian');
  });

  it('tracks wrong attempts before clear and switches archetype appropriately', () => {
    let state = createInitialProgress();
    state = recordMissionAttempt(state, 'boba');
    state = recordMissionAttempt(state, 'arcade');
    state = recordMissionAttempt(state, 'esports');
    for (const m of MISSIONS) {
      state = completeMission(state, m.id, 50000).state;
    }
    expect(countFirstTryClears(state)).toBe(3);
    expect(getArchetype(state).title).toBe('Compliance Architect');
  });

  it('persists profile, noticeboard flag, redemption, scores, and preserves preferences across reset', () => {
    const store = makeMemoryStorage();
    let state = createInitialProgress();
    state.muted = true;
    state.showDpad = true;
    state = setVisitorProfile(state, { name: 'Jamie', school: 'NP Sec', signedInAt: 1000 });
    state = markNoticeboardSeen(state);
    state = completeMission(state, 'boba', 5000, {
      points: 180,
      answerTimeMs: 5000,
      timedOut: false,
      streakBonus: 0,
      streakCount: 1,
    }).state;
    state = completeMission(state, 'arcade', 10000, {
      points: 205,
      answerTimeMs: 5000,
      timedOut: false,
      streakBonus: 25,
      streakCount: 2,
    }).state;
    expect(state.currentStreak).toBe(2);
    expect(state.bestStreak).toBe(2);

    // Wrong attempt resets currentStreak while keeping bestStreak!
    state = recordMissionAttempt(state, 'esports');
    expect(state.currentStreak).toBe(0);
    expect(state.bestStreak).toBe(2);

    state = redeemGoodiePass(state, 20000);
    saveProgress(state, store);

    const loaded = loadProgress(store);
    expect(loaded.profile?.name).toBe('Jamie');
    expect(loaded.noticeboardSeen).toBe(true);
    expect(getTotalScore(loaded)).toBe(385);
    expect(getTotalAnswerTimeMs(loaded)).toBe(10000);
    expect(loaded.bestStreak).toBe(2);
    expect(loaded.redeemedAt).toBe(20000);

    const afterReset = resetProgress(loaded, store);
    expect(afterReset.profile).toBeNull();
    expect(afterReset.noticeboardSeen).toBe(false);
    expect(afterReset.completedIds).toEqual([]);
    expect(afterReset.currentStreak).toBe(0);
    expect(afterReset.bestStreak).toBe(0);
    expect(getTotalScore(afterReset)).toBe(0);
    expect(afterReset.muted).toBe(true);
    expect(afterReset.showDpad).toBe(true);
  });

  it('always generates valid 4-char pass codes with no undefined chars', () => {
    const base = Date.now();
    for (let i = 0; i < 500; i++) {
      const code = generatePassCode(base + i * 99991);
      expect(code).toMatch(/^CLW-N16-[A-HJ-NP-Z2-9]{4}$/);
      expect(code).not.toContain('undefined');
    }
  });
});
