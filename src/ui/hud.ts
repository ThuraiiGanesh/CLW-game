import { MISSION_MAP, MISSIONS, type MissionId } from '../data/missions';
import type { Facing } from '../game/sprites';

export interface HudCallbacks {
  onToggleGuide: () => void;
  onOpenLeaderboard: () => void;
  onOpenNoticeboard: () => void;
  onToggleDpad: () => void;
  onToggleMute: () => void;
  onOpenPass: () => void;
  onTalkNearby: () => void;
  onDpadDirection: (dir: Facing | null) => void;
}

export interface HudController {
  root: HTMLElement;
  update: (state: {
    completedIds: MissionId[];
    totalScore: number;
    currentStreak: number;
    currentStopIndex: number;
    nearbyStationId: MissionId | null;
    muted: boolean;
    showDpad: boolean;
    guideOpen: boolean;
  }) => void;
  showToast: (message: string, durationMs?: number) => void;
  hideToast: () => void;
  destroy: () => void;
}

const SVG_DPAD = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3zm2 2v6H5v2h6v6h2v-6h6v-2h-6V5h-2z"/></svg>`;
const SVG_SOUND_ON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3V9zm12.5-1.5a6 6 0 0 1 0 9l-1.4-1.4a4 4 0 0 0 0-6.2l1.4-1.4zm2.8-2.8a10 10 0 0 1 0 14.6l-1.4-1.4a8 8 0 0 0 0-11.8l1.4-1.4z"/></svg>`;
const SVG_SOUND_OFF = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3V9zm13.4 3 3.3-3.3-1.4-1.4L15 10.6l-3.3-3.3-1.4 1.4 3.3 3.3-3.3 3.3 1.4 1.4 3.3-3.3 3.3 3.3 1.4-1.4-3.3-3.3z"/></svg>`;
const SVG_TROPHY = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3h12v3h3v3c0 2.5-1.8 4.4-4.2 4.8A5.99 5.99 0 0 1 13 17.9V20h4v2H7v-2h4v-2.1A5.99 5.99 0 0 1 7.2 13.8C4.8 13.4 3 11.5 3 9V6h3V3zm0 5H5v1c0 1.2.7 2.2 1.8 2.6-.5-.8-.8-1.7-.8-2.6V8zm12 0v1c0 .9-.3 1.8-.8 2.6 1.1-.4 1.8-1.4 1.8-2.6V8h-1z"/></svg>`;

export function createHud(callbacks: HudCallbacks): HudController {
  const root = document.createElement('div');
  root.style.pointerEvents = 'none';
  root.style.position = 'absolute';
  root.style.inset = '0';

  const topBar = document.createElement('div');
  topBar.className = 'hud-top';

  const progressBtn = document.createElement('button');
  progressBtn.type = 'button';
  progressBtn.className = 'hud-progress-btn';
  progressBtn.dataset.testid = 'progress-btn';
  progressBtn.setAttribute('aria-label', 'Open Route Log');
  progressBtn.addEventListener('click', () => callbacks.onToggleGuide());

  const progressRow = document.createElement('div');
  progressRow.className = 'hud-progress-row';
  const progressLabel = document.createElement('span');
  progressLabel.className = 'hud-progress-label';
  progressLabel.dataset.testid = 'progress-label';
  const leds = document.createElement('div');
  leds.className = 'hud-leds';
  const ledEls = MISSIONS.map(() => {
    const d = document.createElement('span');
    d.className = 'hud-led';
    leds.append(d);
    return d;
  });
  progressRow.append(progressLabel, leds);

  const metaRow = document.createElement('div');
  metaRow.className = 'hud-meta-row';
  const scoreBadge = document.createElement('span');
  scoreBadge.className = 'hud-score-badge';
  scoreBadge.dataset.testid = 'hud-score';
  scoreBadge.textContent = '★ 0 PTS';
  const streakBadge = document.createElement('span');
  streakBadge.className = 'hud-streak-badge';
  streakBadge.dataset.testid = 'hud-streak';
  streakBadge.hidden = true;
  const progressSub = document.createElement('span');
  progressSub.className = 'hud-progress-sub';
  progressSub.textContent = 'ROUTE LOG';
  metaRow.append(scoreBadge, streakBadge, progressSub);

  progressBtn.append(progressRow, metaRow);

  const actions = document.createElement('div');
  actions.className = 'hud-actions';

  const passBtn = document.createElement('button');
  passBtn.type = 'button';
  passBtn.className = 'px-btn px-btn--gold hud-pass-btn';
  passBtn.dataset.testid = 'hud-pass-btn';
  passBtn.textContent = 'PASS';
  passBtn.hidden = true;
  passBtn.addEventListener('click', () => callbacks.onOpenPass());

  const lbBtn = document.createElement('button');
  lbBtn.type = 'button';
  lbBtn.className = 'hud-icon-btn';
  lbBtn.dataset.testid = 'hud-leaderboard-btn';
  lbBtn.setAttribute('aria-label', 'Open Leaderboard');
  lbBtn.innerHTML = SVG_TROPHY;
  lbBtn.addEventListener('click', () => callbacks.onOpenLeaderboard());

  const helpBtn = document.createElement('button');
  helpBtn.type = 'button';
  helpBtn.className = 'hud-icon-btn';
  helpBtn.dataset.testid = 'hud-help-btn';
  helpBtn.setAttribute('aria-label', 'Open How to Play Noticeboard');
  helpBtn.textContent = '?';
  helpBtn.addEventListener('click', () => callbacks.onOpenNoticeboard());

  const dpadToggle = document.createElement('button');
  dpadToggle.type = 'button';
  dpadToggle.className = 'hud-icon-btn';
  dpadToggle.dataset.testid = 'dpad-toggle';
  dpadToggle.setAttribute('aria-label', 'Toggle on-screen D-Pad');
  dpadToggle.innerHTML = SVG_DPAD;
  dpadToggle.addEventListener('click', () => callbacks.onToggleDpad());

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'hud-icon-btn';
  muteBtn.dataset.testid = 'mute-toggle';
  muteBtn.setAttribute('aria-label', 'Toggle music and sound effects');
  muteBtn.innerHTML = SVG_SOUND_ON;
  muteBtn.addEventListener('click', () => callbacks.onToggleMute());

  actions.append(passBtn, lbBtn, helpBtn, dpadToggle, muteBtn);
  topBar.append(progressBtn, actions);

  const bottomBar = document.createElement('div');
  bottomBar.className = 'hud-bottom';

  const hintPill = document.createElement('div');
  hintPill.className = 'hud-hint-pill';
  hintPill.textContent = 'Slide & hold anywhere to walk → Stop 1: BobaDrop';

  const talkBtn = document.createElement('button');
  talkBtn.type = 'button';
  talkBtn.className = 'px-btn hud-talk-btn';
  talkBtn.dataset.testid = 'talk-nearby-btn';
  talkBtn.hidden = true;
  talkBtn.addEventListener('click', () => callbacks.onTalkNearby());

  bottomBar.append(hintPill, talkBtn);

  // Optional Virtual D-Pad Layer
  const dpadLayer = document.createElement('div');
  dpadLayer.className = 'dpad-layer';
  dpadLayer.hidden = true;

  const pad = document.createElement('div');
  pad.className = 'dpad-pad';
  const dirButtons: Array<{ dir: Facing; cls: string; symbol: string; label: string }> = [
    { dir: 'up', cls: 'dpad-btn--up', symbol: '▲', label: 'Move up' },
    { dir: 'left', cls: 'dpad-btn--left', symbol: '◀', label: 'Move left' },
    { dir: 'right', cls: 'dpad-btn--right', symbol: '▶', label: 'Move right' },
    { dir: 'down', cls: 'dpad-btn--down', symbol: '▼', label: 'Move down' },
  ];

  const activePointers = new Map<number, Facing>();
  for (const b of dirButtons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dpad-btn ${b.cls}`;
    btn.textContent = b.symbol;
    btn.setAttribute('aria-label', b.label);

    const release = (e: PointerEvent) => {
      if (activePointers.get(e.pointerId) === b.dir) {
        activePointers.delete(e.pointerId);
      }
      btn.classList.remove('is-pressed');
      const remaining = Array.from(activePointers.values());
      callbacks.onDpadDirection(remaining[remaining.length - 1] ?? null);
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      activePointers.set(e.pointerId, b.dir);
      btn.classList.add('is-pressed');
      callbacks.onDpadDirection(b.dir);
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    pad.append(btn);
  }
  const centerHub = document.createElement('div');
  centerHub.className = 'dpad-btn--center';
  pad.append(centerHub);

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'dpad-action-btn';
  actionBtn.setAttribute('aria-label', 'Talk to nearby station');
  actionBtn.innerHTML = 'A<span>TALK</span>';
  actionBtn.addEventListener('click', () => callbacks.onTalkNearby());

  dpadLayer.append(pad, actionBtn);

  // Route Log Drawer (read-only milestone tracker — NO teleport!)
  const drawerBackdrop = document.createElement('div');
  drawerBackdrop.className = 'drawer-backdrop';
  drawerBackdrop.hidden = true;
  drawerBackdrop.addEventListener('click', (e) => {
    if (e.target === drawerBackdrop) callbacks.onToggleGuide();
  });

  const drawer = document.createElement('div');
  drawer.className = 'guide-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', 'Route Log');

  const drawerHeader = document.createElement('div');
  drawerHeader.className = 'guide-header';
  const drawerTitle = document.createElement('h2');
  drawerTitle.className = 'guide-title';
  drawerTitle.textContent = 'ROUTE LOG';
  const closeDrawer = document.createElement('button');
  closeDrawer.type = 'button';
  closeDrawer.className = 'modal-close-btn';
  closeDrawer.setAttribute('aria-label', 'Close route log');
  closeDrawer.textContent = '✕';
  closeDrawer.addEventListener('click', () => callbacks.onToggleGuide());
  drawerHeader.append(drawerTitle, closeDrawer);

  const guideList = document.createElement('ul');
  guideList.className = 'guide-list';

  const guideFooter = document.createElement('div');
  guideFooter.className = 'guide-footer';
  guideFooter.textContent = 'Slide your finger on screen to walk the trail & unlock each gate!';

  drawer.append(drawerHeader, guideList, guideFooter);
  drawerBackdrop.append(drawer);

  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  toastEl.hidden = true;
  let toastTimer: number | null = null;

  root.append(topBar, bottomBar, dpadLayer, drawerBackdrop, toastEl);

  const renderGuideItems = (completedIds: MissionId[], currentStopIndex: number) => {
    const doneSet = new Set(completedIds);
    guideList.replaceChildren();
    MISSIONS.forEach((m, idx) => {
      const done = doneSet.has(m.id);
      const isCurrent = idx === currentStopIndex;
      const li = document.createElement('li');
      li.className = `guide-item${done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`;

      const info = document.createElement('div');
      info.className = 'guide-item-info';
      const name = document.createElement('div');
      name.className = 'guide-item-name';
      name.textContent = `${m.order}. ${m.badgeIcon} ${m.stationName}`;
      const topic = document.createElement('div');
      topic.className = 'guide-item-topic';
      topic.textContent = done
        ? `✓ Cleared · ${m.badgeName}`
        : isCurrent
          ? `▶ Current Stop · ${m.topic}`
          : `🔒 Clear Stop ${m.order - 1} to unlock`;
      info.append(name, topic);

      const chip = document.createElement('span');
      chip.className = `route-status-chip${done ? ' is-done' : isCurrent ? ' is-current' : ''}`;
      chip.textContent = done ? 'DONE' : isCurrent ? 'NEXT' : 'LOCKED';

      li.append(info, chip);
      guideList.append(li);
    });
  };

  return {
    root,
    update(state) {
      const count = state.completedIds.length;
      progressLabel.textContent = `${count}/${MISSIONS.length}`;
      scoreBadge.textContent = `★ ${state.totalScore} PTS`;
      if (state.currentStreak >= 2) {
        streakBadge.hidden = false;
        streakBadge.textContent = `🔥${state.currentStreak}×`;
        progressSub.hidden = true;
      } else {
        streakBadge.hidden = true;
        progressSub.hidden = false;
      }
      const doneSet = new Set(state.completedIds);
      MISSIONS.forEach((m, idx) => {
        ledEls[idx].classList.toggle('is-done', doneSet.has(m.id));
      });

      passBtn.hidden = count < MISSIONS.length;
      dpadToggle.classList.toggle('is-active', state.showDpad);
      dpadToggle.setAttribute('aria-pressed', String(state.showDpad));
      dpadLayer.hidden = !state.showDpad;

      muteBtn.innerHTML = state.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
      muteBtn.setAttribute('aria-pressed', String(state.muted));
      muteBtn.setAttribute('aria-label', state.muted ? 'Unmute music and sound effects' : 'Mute music and sound effects');

      if (state.nearbyStationId) {
        const m = MISSION_MAP[state.nearbyStationId];
        const done = doneSet.has(m.id);
        hintPill.hidden = true;
        talkBtn.hidden = false;
        talkBtn.replaceChildren();
        const line1 = document.createTextNode(
          done ? `VIEW ${m.shortName.toUpperCase()}` : `TALK TO ${m.npcName.toUpperCase()}`,
        );
        const sub = document.createElement('span');
        sub.className = 'hud-talk-sub';
        sub.textContent = done ? `Cleared · ${m.badgeName}` : `Stop ${m.order}/6 · ${m.topic}`;
        talkBtn.append(line1, sub);
      } else {
        talkBtn.hidden = true;
        hintPill.hidden = false;
        if (count === MISSIONS.length) {
          hintPill.textContent = 'All 6 cleared! Tap PASS to claim your prize.';
        } else {
          const next = MISSIONS[state.currentStopIndex];
          hintPill.textContent = `Stop ${next.order}/6: Slide & hold to walk → ${next.shortName}`;
        }
      }

      drawerBackdrop.hidden = !state.guideOpen;
      if (state.guideOpen) {
        renderGuideItems(state.completedIds, state.currentStopIndex);
      }
    },
    showToast(message, durationMs = 2400) {
      toastEl.textContent = message;
      toastEl.hidden = false;
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toastEl.hidden = true;
      }, durationMs);
    },
    hideToast() {
      if (toastTimer !== null) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
      toastEl.hidden = true;
    },
    destroy() {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
    },
  };
}
