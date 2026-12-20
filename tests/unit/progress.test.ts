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

  it('sanitizes tampered localStorage XSS/NaN payloads safely in loadProgress', () => {
    const store = makeMemoryStorage();
    store.setItem(
      'clw_quest_v1',
      JSON.stringify({
        profile: { name: 'A'.repeat(60), school: 'S'.repeat(80), signedInAt: 'bad' },
        completedIds: ['boba', 'invalid_id', 'boba'],
        attemptsByMission: { boba: -5, arcade: 'NaN', evil: 9 },
        missionScores: {
          boba: { points: '<img src=x onerror=alert(1)>', answerTimeMs: 1000, timedOut: false },
          arcade: { points: 99999, answerTimeMs: -10, timedOut: false, streakBonus: 999, streakCount: 99 },
          evil: { points: 100, answerTimeMs: 1000, timedOut: false },
        },
        currentStreak: 99,
        bestStreak: -3,
        submittedRank: -1,
      }),
    );

    const loaded = loadProgress(store);
    expect(loaded.profile?.name.length).toBe(24);
    expect(loaded.profile?.school.length).toBe(40);
    expect(loaded.completedIds).toEqual(['boba']);
    expect(loaded.missionScores.boba).toBeUndefined();
    expect(loaded.missionScores.arcade?.points).toBe(1575);
    expect(loaded.missionScores.arcade?.answerTimeMs).toBe(0);
    expect(loaded.missionScores.arcade?.streakBonus).toBe(125);
    expect(loaded.missionScores.arcade?.streakCount).toBe(6);
    expect('evil' in loaded.missionScores).toBe(false);
    expect(loaded.attemptsByMission.boba).toBeUndefined();
    expect('evil' in loaded.attemptsByMission).toBe(false);
    expect(loaded.currentStreak).toBe(6);
    expect(loaded.bestStreak).toBe(0);
    expect(loaded.submittedRank).toBeNull();
  });

  it('forces 0 pts and resets streak if completeMission is called after a prior wrong attempt', () => {
    let state = createInitialProgress();
    state = recordMissionAttempt(state, 'boba');
    const res = completeMission(state, 'boba', 5000, {
      points: 200,
      answerTimeMs: 2000,
      timedOut: false,
      streakBonus: 25,
      streakCount: 2,
    });
    expect(res.state.missionScores.boba?.points).toBe(0);
    expect(res.state.missionScores.boba?.streakBonus).toBe(0);
    expect(res.state.currentStreak).toBe(0);
  });
});
