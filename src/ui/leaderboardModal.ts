import { fetchLeaderboard, type PublicLeaderboardEntry } from '../api/leaderboardClient';
import { formatTimeSeconds } from '../state/scoring';

export interface LeaderboardModalOptions {
  currentPlayerName?: string;
  currentPlayerScore?: number;
  currentRank?: number | null;
  currentEntryId?: string | null;
  onClose: () => void;
}

export function createLeaderboardModal(
  options: LeaderboardModalOptions,
): { el: HTMLElement; destroy: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.dataset.testid = 'leaderboard-modal';

  const card = document.createElement('div');
  card.className = 'lb-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', 'CLW Quest Leaderboard');

  // Header
  const header = document.createElement('div');
  header.className = 'lb-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'lb-title';
  title.textContent = 'LEADERBOARD';
  const modeBadge = document.createElement('span');
  modeBadge.className = 'lb-mode-pill';
  modeBadge.textContent = 'LOADING...';
  titleWrap.append(title, modeBadge);

  const headerBtns = document.createElement('div');
  headerBtns.style.display = 'flex';
  headerBtns.style.gap = '0.4rem';

  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.className = 'px-btn lb-refresh-btn';
  refreshBtn.setAttribute('aria-label', 'Refresh leaderboard');
  refreshBtn.textContent = '↻';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'modal-close-btn';
  closeBtn.setAttribute('aria-label', 'Close leaderboard');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => options.onClose());

  headerBtns.append(refreshBtn, closeBtn);
  header.append(titleWrap, headerBtns);

  const body = document.createElement('div');
  body.className = 'lb-body';

  card.append(header, body);
  backdrop.append(card);

  let destroyed = false;

  const renderPublicBoard = (mode: 'live' | 'local', entries: PublicLeaderboardEntry[], totalPlayers: number) => {
    modeBadge.className = `lb-mode-pill ${mode === 'live' ? 'is-live' : 'is-local'}`;
    modeBadge.textContent = mode === 'live' ? '● LIVE BOARD' : '● LOCAL DEVICE';

    body.replaceChildren();

    const liveMatchIdx = options.currentEntryId
      ? entries.findIndex((e) => e.id === options.currentEntryId)
      : -1;
    const displayRank = liveMatchIdx >= 0 ? liveMatchIdx + 1 : options.currentRank;

    if (displayRank) {
      const myBanner = document.createElement('div');
      myBanner.className = 'lb-you-banner';
      myBanner.textContent = `Your rank: #${displayRank} of ${Math.max(totalPlayers, displayRank)} · ${options.currentPlayerScore ?? 0} pts`;
      body.append(myBanner);
    }

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = 'No scores yet! Complete all 6 missions fast & accurately to claim #1.';
      body.append(empty);
      return;
    }

    // Top 3 Pixel Podium (ordered 2nd, 1st, 3rd on screen)
    const podium = document.createElement('div');
    podium.className = 'lb-podium';
    podium.dataset.testid = 'lb-podium';
    const order = [1, 0, 2];
    const medals = ['🥇', '🥈', '🥉'];
    const placeClasses = ['is-first', 'is-second', 'is-third'];

    for (const idx of order) {
      const slot = document.createElement('div');
      slot.className = `lb-podium-slot ${placeClasses[idx]}`;
      const entry = entries[idx];
      if (!entry) {
        slot.classList.add('is-empty');
        slot.innerHTML = `<span class="lb-medal">${medals[idx]}</span><span class="lb-pod-name">—</span>`;
      } else {
        const medal = document.createElement('span');
        medal.className = 'lb-medal';
        medal.textContent = medals[idx];

        const pName = document.createElement('div');
        pName.className = 'lb-pod-name';
        pName.textContent = entry.name;

        const pSchool = document.createElement('div');
        pSchool.className = 'lb-pod-school';
        pSchool.textContent = entry.school || 'Visitor';

        const pScore = document.createElement('div');
        pScore.className = 'lb-pod-score';
        pScore.textContent = `${entry.score} pts`;

        const pTime = document.createElement('div');
        pTime.className = 'lb-pod-time';
        pTime.textContent = formatTimeSeconds(entry.totalTimeMs);

        slot.append(medal, pName, pSchool, pScore, pTime);
      }
      podium.append(slot);
    }
    body.append(podium);

    // Ranked Top 50 list
    const list = document.createElement('ol');
    list.className = 'lb-list';
    list.dataset.testid = 'lb-list';

    entries.forEach((entry, idx) => {
      const li = document.createElement('li');
      const isYou = options.currentEntryId
        ? entry.id === options.currentEntryId
        : Boolean(options.currentPlayerName) &&
          entry.name === options.currentPlayerName &&
          entry.score === options.currentPlayerScore &&
          (displayRank ? idx + 1 === displayRank : true);
      li.className = `lb-row${isYou ? ' is-you' : ''}`;

      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = `#${idx + 1}`;

      const info = document.createElement('div');
      info.className = 'lb-row-info';
      const rName = document.createElement('div');
      rName.className = 'lb-row-name';
      rName.textContent = `${entry.name}${isYou ? ' (YOU)' : ''}`;
      const rSub = document.createElement('div');
      rSub.className = 'lb-row-sub';
      rSub.textContent = `${entry.school || 'Visitor'} · ${formatTimeSeconds(entry.totalTimeMs)}`;
      info.append(rName, rSub);

      const pts = document.createElement('span');
      pts.className = 'lb-row-score';
      pts.textContent = `${entry.score}`;

      li.append(rank, info, pts);
      list.append(li);
    });

    body.append(list);
  };

  const loadPublic = async () => {
    modeBadge.textContent = 'LOADING...';
    const data = await fetchLeaderboard();
    if (destroyed) return;
    renderPublicBoard(data.mode, data.entries, data.totalPlayers);
  };

  refreshBtn.addEventListener('click', () => void loadPublic());

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) options.onClose();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') options.onClose();
  };
  window.addEventListener('keydown', onKey);

  void loadPublic();
  queueMicrotask(() => closeBtn.focus());

  return {
    el: backdrop,
    destroy() {
      destroyed = true;
      window.removeEventListener('keydown', onKey);
    },
  };
}
