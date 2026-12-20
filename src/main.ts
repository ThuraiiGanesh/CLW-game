import { inject } from '@vercel/analytics';

import './styles/tokens.css';
import './styles/main.css';
import './styles/modals.css';

import { submitScore } from './api/leaderboardClient';
import { sfx } from './audio/sfx';
import { MISSION_MAP, MISSIONS, type MissionId } from './data/missions';
import { GameEngine } from './game/engine';
import {
  completeMission,
  countFirstTryClears,
  ensureStarted,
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
  type ProgressState,
} from './state/progress';
import { createGoodiePassModal } from './ui/goodiePass';
import { createHud } from './ui/hud';
import { createLeaderboardModal } from './ui/leaderboardModal';
import { createMissionModal } from './ui/missionModal';
import { createNoticeboardModal } from './ui/noticeboardModal';
import { createTitleScreen } from './ui/titleScreen';

function bootstrap(): void {
  inject();
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiLayer = document.getElementById('ui-layer') as HTMLElement | null;
  if (!canvas || !uiLayer) throw new Error('Missing root app elements');

  let state: ProgressState = loadProgress();
  sfx.setMuted(state.muted);

  let titleOpen = true;
  let guideOpen = false;
  let nearbyStationId: MissionId | null = null;
  let activeModal: { el: HTMLElement; destroy: () => void } | null = null;
  let titleEl: HTMLElement | null = null;
  let submitting = false;

  const syncInputBlock = () => {
    engine.setInputBlocked(titleOpen || guideOpen || activeModal !== null);
  };

  const closeActiveModal = () => {
    if (!activeModal) return;
    activeModal.destroy();
    activeModal.el.remove();
    activeModal = null;
    syncInputBlock();
  };

  const syncHud = () => {
    hud.update({
      completedIds: state.completedIds,
      totalScore: getTotalScore(state),
      currentStreak: state.currentStreak,
      currentStopIndex: getCurrentStopIndex(state),
      nearbyStationId,
      muted: state.muted,
      showDpad: state.showDpad,
      guideOpen,
    });
    engine.setCompletedIds(state.completedIds);
  };

  const maybeSubmitLeaderboardScore = async () => {
    if (submitting || state.leaderboardSubmitted || state.completedIds.length < MISSIONS.length) return;
    if (!state.profile) return;
    submitting = true;
    try {
      const res = await submitScore({
        name: state.profile.name,
        school: state.profile.school,
        score: getTotalScore(state),
        totalTimeMs: getTotalAnswerTimeMs(state),
        firstTryClears: countFirstTryClears(state),
      });
      if (res.saved) {
        state = {
          ...state,
          leaderboardSubmitted: true,
          submittedEntryId: res.entry?.id ?? null,
          submittedRank: res.rank,
          submittedMode: res.mode,
        };
        saveProgress(state);
        if (activeModal?.el.dataset.testid === 'goodie-pass-modal') {
          openGoodiePass();
        }
      } else if (res.error) {
        hud.showToast(res.error, 2800);
      }
    } finally {
      submitting = false;
    }
  };

  const mountTitleScreen = () => {
    titleEl?.remove();
    titleOpen = true;
    titleEl = createTitleScreen({
      existingProfile: state.profile,
      completedCount: state.completedIds.length,
      onCheckIn: (profile) => {
        sfx.startBgm();
        sfx.playInteract();
        state = setVisitorProfile(state, profile);
        state = ensureStarted(state);
        saveProgress(state);
        titleOpen = false;
        titleEl?.remove();
        titleEl = null;
        syncHud();
        syncInputBlock();

        if (!state.noticeboardSeen) {
          openNoticeboard();
        } else if (state.completedIds.length === MISSIONS.length) {
          hud.showToast('All 6 cleared! Tap PASS to claim your prize!', 2600);
        } else {
          hud.showToast(`Welcome back, ${profile.name}!`, 2200);
        }
      },
      onOpenLeaderboard: () => openLeaderboard(),
    });
    uiLayer.append(titleEl);
    syncInputBlock();
  };

  const openNoticeboard = () => {
    closeActiveModal();
    hud.hideToast();
    guideOpen = false;
    activeModal = createNoticeboardModal({
      playerName: state.profile?.name,
      onStart: () => {
        sfx.unlock();
        sfx.playInteract();
        state = markNoticeboardSeen(state);
        saveProgress(state);
        closeActiveModal();
        hud.showToast('Slide & hold anywhere to walk → Stop 1!', 2600);
      },
    });
    uiLayer.append(activeModal.el);
    syncInputBlock();
  };

  const openLeaderboard = () => {
    closeActiveModal();
    hud.hideToast();
    guideOpen = false;
    activeModal = createLeaderboardModal({
      currentPlayerName: state.profile?.name,
      currentPlayerScore: state.completedIds.length >= MISSIONS.length ? getTotalScore(state) : undefined,
      currentRank: state.submittedRank,
      currentEntryId: state.submittedEntryId,
      onClose: closeActiveModal,
    });
    uiLayer.append(activeModal.el);
    syncInputBlock();
  };

  const openGoodiePass = () => {
    closeActiveModal();
    hud.hideToast();
    guideOpen = false;
    activeModal = createGoodiePassModal(state, {
      onClose: closeActiveModal,
      onOpenLeaderboard: openLeaderboard,
      onRedeem: () => {
        state = redeemGoodiePass(state);
        saveProgress(state);
        return state;
      },
      onReset: () => {
        closeActiveModal();
        state = resetProgress(state);
        engine.resetPlayer();
        syncHud();
        mountTitleScreen();
        hud.showToast('Ready for next visitor!', 2000);
      },
    });
    uiLayer.append(activeModal.el);
    syncInputBlock();
  };

  const openMission = (id: MissionId) => {
    if (titleOpen) return;
    closeActiveModal();
    hud.hideToast();
    guideOpen = false;
    const mission = MISSION_MAP[id];
    const alreadyCleared = state.completedIds.includes(id);
    const priorAttempts = state.attemptsByMission[id] ?? 0;
    activeModal = createMissionModal(mission, alreadyCleared, state.missionScores[id], state.currentStreak, priorAttempts, {
      onClose: closeActiveModal,
      onWrongAttempt: (mid) => {
        state = recordMissionAttempt(state, mid);
        saveProgress(state);
        syncHud();
      },
      onComplete: (mid, scoreMeta) => {
        const res = completeMission(state, mid, Date.now(), {
          points: scoreMeta.points,
          answerTimeMs: scoreMeta.answerTimeMs,
          timedOut: scoreMeta.timedOut,
          streakBonus: scoreMeta.streakBonus,
          streakCount: scoreMeta.newStreak,
        });
        state = res.state;
        saveProgress(state);
        syncHud();
        const streak = scoreMeta.newStreak;
        if (res.allDone && res.newlyCompleted) {
          sfx.playFanfare();
          engine.celebrateStation(mid, true, streak, scoreMeta.streakBonus);
          hud.showToast(`6/6 CLEARED! ${getTotalScore(state)} PTS!`, 3200);
          void maybeSubmitLeaderboardScore();
        } else if (res.newlyCompleted) {
          if (streak >= 2) {
            sfx.playCombo(streak);
          } else {
            sfx.playSuccess();
          }
          engine.celebrateStation(mid, false, streak, scoreMeta.streakBonus);
          const nextIdx = getCurrentStopIndex(state);
          const nextHint = nextIdx < MISSIONS.length ? ` Gate open → ${MISSIONS[nextIdx].shortName}!` : '';
          const comboTag = streak >= 2 ? ` 🔥${streak}×!` : '';
          hud.showToast(
            scoreMeta.points > 0
              ? `+${scoreMeta.points} PTS${comboTag}${nextHint}`
              : `Cleared!${nextHint}`,
            3000,
          );
        } else {
          sfx.playSuccess();
        }
        return { allDone: res.allDone, completedCount: state.completedIds.length };
      },
      onOpenPass: () => {
        if (!state.leaderboardSubmitted) {
          void maybeSubmitLeaderboardScore();
        }
        openGoodiePass();
      },
    });
    uiLayer.append(activeModal.el);
    syncHud();
    syncInputBlock();
  };

  const hud = createHud({
    onToggleGuide: () => {
      guideOpen = !guideOpen;
      syncHud();
      syncInputBlock();
    },
    onOpenLeaderboard: openLeaderboard,
    onOpenNoticeboard: openNoticeboard,
    onToggleDpad: () => {
      state = { ...state, showDpad: !state.showDpad };
      saveProgress(state);
      syncHud();
    },
    onToggleMute: () => {
      state = { ...state, muted: !state.muted };
      sfx.setMuted(state.muted);
      saveProgress(state);
      syncHud();
    },
    onOpenPass: openGoodiePass,
    onTalkNearby: () => {
      engine.interactNearby();
    },
    onDpadDirection: (dir) => {
      engine.setDpadDirection(dir);
    },
  });
  uiLayer.append(hud.root);

  const engine = new GameEngine(canvas, {
    onOpenStation: openMission,
    onNearbyStationChange: (id) => {
      nearbyStationId = id;
      syncHud();
    },
    onGateBlocked: (reqId) => {
      const m = MISSION_MAP[reqId];
      hud.showToast(`Clear Stop ${m.order}: ${m.stationName} first!`, 2200);
    },
    onFirstMove: () => {
      const next = ensureStarted(state);
      if (next !== state) {
        state = next;
        saveProgress(state);
      }
    },
  });

  syncHud();
  mountTitleScreen();
  engine.start();
}

bootstrap();
