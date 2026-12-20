import { sfx } from '../audio/sfx';
import { MISSIONS } from '../data/missions';
import { drawTrophyFrame } from '../game/sprites';
import {
  countFirstTryClears,
  getArchetype,
  getTotalAnswerTimeMs,
  getTotalScore,
  type ProgressState,
} from '../state/progress';
import { MAX_TOTAL_POINTS, formatTimeSeconds } from '../state/scoring';

export interface GoodiePassCallbacks {
  onClose: () => void;
  onOpenLeaderboard: () => void;
  onRedeem: () => ProgressState;
  onReset: () => void;
}

function formatClock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function createGoodiePassModal(
  initialState: ProgressState,
  callbacks: GoodiePassCallbacks,
): { el: HTMLElement; destroy: () => void } {
  let state = initialState;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.dataset.testid = 'goodie-pass-modal';

  const card = document.createElement('div');
  card.className = 'pass-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', 'CLW Certified Goodie Pass');

  // Top bar: LIVE clock + Close
  const header = document.createElement('div');
  header.className = 'pass-header';

  const livePill = document.createElement('div');
  livePill.className = 'pass-live-pill';
  livePill.dataset.testid = 'pass-live-clock';
  const dot = document.createElement('span');
  dot.className = 'live-dot';
  const clockText = document.createElement('span');
  clockText.textContent = `LIVE ${formatClock(new Date())}`;
  livePill.append(dot, clockText);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'modal-close-btn';
  closeBtn.setAttribute('aria-label', 'Close pass');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => callbacks.onClose());
  header.append(livePill, closeBtn);

  // Hero ticket banner with animated pixel trophy
  const hero = document.createElement('div');
  hero.className = 'pass-hero';
  const trophyCanvas = document.createElement('canvas');
  trophyCanvas.className = 'trophy-canvas';
  trophyCanvas.width = 60;
  trophyCanvas.height = 60;
  let trophyFrame = 0;
  drawTrophyFrame(trophyCanvas, 0);

  const heroMeta = document.createElement('div');
  const arch = getArchetype(state);
  const title = document.createElement('h2');
  title.className = 'pass-title';
  title.textContent = 'CLW CERTIFIED';
  const sub = document.createElement('p');
  sub.className = 'pass-sub';
  sub.textContent = state.profile
    ? `${state.profile.name}${state.profile.school ? ` · ${state.profile.school}` : ''}`
    : arch.title;
  const code = document.createElement('div');
  code.className = 'pass-code';
  code.textContent = `PASS: ${state.passCode ?? 'CLW-N16-OPEN'}`;
  heroMeta.append(title, sub, code);
  hero.append(trophyCanvas, heroMeta);

  const stampEl = document.createElement('div');
  stampEl.className = 'claimed-stamp';
  stampEl.dataset.testid = 'claimed-stamp';
  stampEl.textContent = 'CLAIMED';
  stampEl.hidden = state.redeemedAt === null;
  hero.append(stampEl);

  // Stats strip: Score / Rank / Time + 1st-try
  const totalScore = getTotalScore(state);
  const totalTimeMs = getTotalAnswerTimeMs(state);
  const firstTries = countFirstTryClears(state);

  const stats = document.createElement('div');
  stats.className = 'pass-stats';
  stats.innerHTML = `
    <div class="pass-stat">
      <span class="pass-stat-val" data-testid="pass-score-val">${totalScore}/${MAX_TOTAL_POINTS}</span>
      <span class="pass-stat-label">Points</span>
    </div>
    <div class="pass-stat">
      <span class="pass-stat-val" data-testid="pass-rank-val">${state.submittedRank ? `#${state.submittedRank}` : `${firstTries}/6`}</span>
      <span class="pass-stat-label">${state.submittedRank ? 'Board Rank' : '1st-Try'}</span>
    </div>
    <div class="pass-stat">
      <span class="pass-stat-val">${totalTimeMs > 0 ? formatTimeSeconds(totalTimeMs) : 'FAST'}</span>
      <span class="pass-stat-label">Quiz Time</span>
    </div>
  `;

  // Optional duplicate-phone notice
  if (state.duplicatePhoneNotice) {
    const dupNote = document.createElement('div');
    dupNote.className = 'pass-dup-note';
    dupNote.textContent = '1st official score already locked for this phone — this run was Practice Mode.';
    card.append(header, hero, dupNote, stats);
  } else {
    card.append(header, hero, stats);
  }

  // All 6 earned badges
  const badgesGrid = document.createElement('div');
  badgesGrid.className = 'pass-badges-grid';
  for (const m of MISSIONS) {
    const tile = document.createElement('div');
    tile.className = 'pass-badge-tile';
    const ms = state.missionScores[m.id]?.points ?? 0;
    tile.innerHTML = `
      <span class="pass-badge-emoji" aria-hidden="true">${m.badgeIcon}</span>
      <span class="pass-badge-name">${m.badgeName}</span>
      <span class="pass-badge-pts">${ms} pts</span>
    `;
    badgesGrid.append(tile);
  }

  // 2-step Booth Staff Redemption Box
  const redeemBox = document.createElement('div');
  redeemBox.className = 'pass-redeem-box';
  const redeemBtn = document.createElement('button');
  redeemBtn.type = 'button';
  redeemBtn.className = 'px-btn px-btn--danger';
  redeemBtn.dataset.testid = 'staff-redeem-btn';
  const redeemNote = document.createElement('div');
  redeemNote.className = 'pass-redeem-note';

  let confirmRedeem = false;
  const syncRedeemUi = () => {
    if (state.redeemedAt !== null) {
      stampEl.hidden = false;
      redeemBtn.disabled = true;
      redeemBtn.textContent = '✓ GOODIE CLAIMED';
      redeemBtn.className = 'px-btn px-btn--ghost';
      redeemNote.textContent = `Stamped at ${formatClock(new Date(state.redeemedAt))} · Show staff only once.`;
    } else if (confirmRedeem) {
      redeemBtn.disabled = false;
      redeemBtn.className = 'px-btn px-btn--danger';
      redeemBtn.textContent = 'CONFIRM: STAMP CLAIMED?';
      redeemNote.textContent = 'Staff tap again to permanently stamp this pass CLAIMED.';
    } else {
      redeemBtn.disabled = false;
      redeemBtn.className = 'px-btn px-btn--gold';
      redeemBtn.textContent = 'BOOTH STAFF: TAP TO REDEEM';
      redeemNote.textContent = 'Live ticking clock prevents static screenshots. Show at the NP CLW booth!';
    }
  };
  syncRedeemUi();

  redeemBtn.addEventListener('click', () => {
    if (state.redeemedAt !== null) return;
    if (!confirmRedeem) {
      confirmRedeem = true;
      syncRedeemUi();
      return;
    }
    sfx.playStamp();
    state = callbacks.onRedeem();
    syncRedeemUi();
  });
  redeemBox.append(redeemBtn, redeemNote);

  // Actions row: Leaderboard + Explore + Reset
  const actionsRow = document.createElement('div');
  actionsRow.className = 'pass-actions-row';

  const lbBtn = document.createElement('button');
  lbBtn.type = 'button';
  lbBtn.className = 'px-btn px-btn--primary';
  lbBtn.dataset.testid = 'pass-leaderboard-btn';
  lbBtn.textContent = '🏆 LEADERBOARD';
  lbBtn.addEventListener('click', () => callbacks.onOpenLeaderboard());

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'px-btn px-btn--ghost';
  resetBtn.dataset.testid = 'reset-game-btn';
  resetBtn.textContent = 'NEXT VISITOR';
  let confirmReset = false;
  resetBtn.addEventListener('click', () => {
    if (!confirmReset) {
      confirmReset = true;
      resetBtn.className = 'px-btn px-btn--danger';
      resetBtn.textContent = 'CONFIRM RESET?';
      return;
    }
    callbacks.onReset();
  });

  actionsRow.append(lbBtn, resetBtn);

  // Pitch footer
  const pitch = document.createElement('div');
  pitch.className = 'pass-footer-pitch';
  pitch.innerHTML = `
    <strong>NP Diploma in Computing with Law (N16)</strong><br />
    Computing + Singapore Tech Law + LegalTech &amp; AI. Ask our booth seniors how to apply!
  `;

  card.append(badgesGrid, redeemBox, actionsRow, pitch);
  backdrop.append(card);

  // Live clock + trophy sparkle timer
  const clockInterval = window.setInterval(() => {
    clockText.textContent = `LIVE ${formatClock(new Date())}`;
  }, 500);
  const trophyInterval = window.setInterval(() => {
    trophyFrame += 1;
    drawTrophyFrame(trophyCanvas, trophyFrame);
  }, 360);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) callbacks.onClose();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') callbacks.onClose();
  };
  window.addEventListener('keydown', onKey);

  queueMicrotask(() => closeBtn.focus());

  return {
    el: backdrop,
    destroy() {
      window.clearInterval(clockInterval);
      window.clearInterval(trophyInterval);
      window.removeEventListener('keydown', onKey);
    },
  };
}
