import './styles/tokens.css';
import './styles/main.css';
import './styles/modals.css';

import { sfx } from './audio/sfx';
import { MISSION_MAP, MISSIONS, type MissionId } from './data/missions';
import { GameEngine } from './game/engine';
import {
  completeMission,
  ensureStarted,
  loadProgress,
  recordMissionAttempt,
  redeemGoodiePass,
  resetProgress,
  saveProgress,
  type ProgressState,
} from './state/progress';
import { createGoodiePassModal } from './ui/goodiePass';
import { createHud } from './ui/hud';
import { createMissionModal } from './ui/missionModal';
import { createTitleScreen } from './ui/titleScreen';

function bootstrap(): void {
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
      nearbyStationId,
      muted: state.muted,
      showDpad: state.showDpad,
      guideOpen,
    });
    engine.setCompletedIds(state.completedIds);
  };

  const openGoodiePass = () => {
    closeActiveModal();
    hud.hideToast();
    guideOpen = false;
    activeModal = createGoodiePassModal(state, {
      onClose: closeActiveModal,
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
        hud.showToast('Ready for next visitor! 0/6');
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
    activeModal = createMissionModal(mission, alreadyCleared, {
      onClose: closeActiveModal,
      onWrongAttempt: (mid) => {
        state = recordMissionAttempt(state, mid);
        saveProgress(state);
      },
      onComplete: (mid) => {
        const res = completeMission(state, mid);
        state = res.state;
        saveProgress(state);
        syncHud();
        if (res.allDone && res.newlyCompleted) {
          sfx.playFanfare();
          engine.celebrateStation(mid, true);
          hud.showToast('6/6 CLEARED! GOODIE PASS UNLOCKED!', 3200);
        } else if (res.newlyCompleted) {
          sfx.playSuccess();
          engine.celebrateStation(mid, false);
          hud.showToast(`Badge Unlocked: ${MISSION_MAP[mid].badgeName}!`);
        } else {
          sfx.playSuccess();
        }
        return { allDone: res.allDone, completedCount: state.completedIds.length };
      },
      onOpenPass: openGoodiePass,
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
    onWalkToStation: (id) => {
      engine.walkToStation(id);
    },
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
    onFirstMove: () => {
      const next = ensureStarted(state);
      if (next !== state) {
        state = next;
        saveProgress(state);
      }
    },
  });

  // Expose title dismiss helper for smooth UX testing
  titleEl = createTitleScreen({
    completedCount: state.completedIds.length,
    onPlay: () => {
      sfx.unlock();
      sfx.playInteract();
      state = ensureStarted(state);
      saveProgress(state);
      titleOpen = false;
      titleEl?.remove();
      titleEl = null;
      syncHud();
      syncInputBlock();
      if (state.completedIds.length === 0) {
        hud.showToast('Explore NP LegalTech Street · 6 missions!', 2600);
      } else if (state.completedIds.length === MISSIONS.length) {
        hud.showToast('All 6 cleared! Tap GOODIE PASS!', 2600);
      }
    },
  });
  uiLayer.append(titleEl);

  syncHud();
  syncInputBlock();
  engine.start();
}

bootstrap();
