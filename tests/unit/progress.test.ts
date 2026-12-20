import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../../src/data/missions';
import {
  completeMission,
  countFirstTryClears,
  createInitialProgress,
  generatePassCode,
  getArchetype,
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
  it('completes all 6 missions, generates pass code at 6/6, and assigns archetype', () => {
    let state = createInitialProgress();
    for (let i = 0; i < MISSIONS.length; i++) {
      const m = MISSIONS[i];
      const res = completeMission(state, m.id, 1000 + i * 10000);
      state = res.state;
      expect(res.newlyCompleted).toBe(true);
      expect(state.completedIds.length).toBe(i + 1);
      if (i < MISSIONS.length - 1) {
        expect(res.allDone).toBe(false);
        expect(state.passCode).toBeNull();
      } else {
        expect(res.allDone).toBe(true);
        expect(state.passCode).toMatch(/^CLW-N16-[A-Z0-9]{4}$/);
      }
    }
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

  it('persists redemption and preserves preferences across reset', () => {
    const store = makeMemoryStorage();
    let state = createInitialProgress();
    state.muted = true;
    state.showDpad = true;
    for (const m of MISSIONS) {
      state = completeMission(state, m.id, 10000).state;
    }
    state = redeemGoodiePass(state, 20000);
    saveProgress(state, store);

    const loaded = loadProgress(store);
    expect(loaded.completedIds.length).toBe(6);
    expect(loaded.redeemedAt).toBe(20000);
    expect(loaded.muted).toBe(true);

    const afterReset = resetProgress(loaded, store);
    expect(afterReset.completedIds).toEqual([]);
    expect(afterReset.redeemedAt).toBeNull();
    expect(afterReset.passCode).toBeNull();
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

  it('persists visitor profile, noticeboard flag, and mission scores cleanly', () => {
    const store = makeMemoryStorage();
    let state = createInitialProgress();
    state = setVisitorProfile(state, {
      name: 'Jamie',
      school: 'NP Sec',
      phone: '91234567',
      pdpaConsent: true,
      signedInAt: 1000,
    });
    state = markNoticeboardSeen(state);
    state = completeMission(state, 'boba', 5000, { points: 180, answerTimeMs: 5000, timedOut: false }).state;
    state = completeMission(state, 'arcade', 10000, { points: 0, answerTimeMs: 25000, timedOut: false }).state;
    saveProgress(state, store);

    const loaded = loadProgress(store);
    expect(loaded.profile?.name).toBe('Jamie');
    expect(loaded.noticeboardSeen).toBe(true);
    expect(getTotalScore(loaded)).toBe(180);
    expect(getTotalAnswerTimeMs(loaded)).toBe(30000);

    const fresh = resetProgress(loaded, store);
    expect(fresh.profile).toBeNull();
    expect(fresh.noticeboardSeen).toBe(false);
    expect(getTotalScore(fresh)).toBe(0);
  });
});
