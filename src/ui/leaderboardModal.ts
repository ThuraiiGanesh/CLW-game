import {
  clearStaffLeaderboard,
  fetchLeaderboard,
  fetchStaffWinners,
  type PublicLeaderboardEntry,
  type StaffWinnerEntry,
} from '../api/leaderboardClient';
import { formatTimeSeconds } from '../state/scoring';

export interface LeaderboardModalOptions {
  currentPlayerName?: string;
  currentPlayerScore?: number;
  currentRank?: number | null;
  onClose: () => void;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadWinnersCsv(winners: StaffWinnerEntry[]): void {
  const headers = ['Rank', 'Name', 'School', 'Phone', 'Score', 'AnswerTimeSec', 'FirstTryClears', 'PassCode', 'PrizeEligible'];
  const rows = winners.map((w, idx) => [
    idx + 1,
    w.name,
    w.school,
    w.phone,
    w.score,
    (w.totalTimeMs / 1000).toFixed(2),
    w.firstTryClears,
    w.passCode,
    w.prizeEligible ? 'YES' : 'NO',
  ]);
  const csv = [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clw-quest-winners-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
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

  const footer = document.createElement('div');
  footer.className = 'lb-footer';
  const privacyNote = document.createElement('span');
  privacyNote.className = 'lb-privacy-note';
  privacyNote.textContent = 'PDPA Safe: Phone numbers are never shown publicly.';

  const staffToggleBtn = document.createElement('button');
  staffToggleBtn.type = 'button';
  staffToggleBtn.className = 'lb-staff-link';
  staffToggleBtn.dataset.testid = 'staff-panel-toggle';
  staffToggleBtn.textContent = '🔒 Staff Winners';

  footer.append(privacyNote, staffToggleBtn);
  card.append(header, body, footer);
  backdrop.append(card);

  let staffView = false;
  let unlockedPin: string | null = null;
  let lastPublicEntries: PublicLeaderboardEntry[] = [];
  let destroyed = false;

  const renderPublicBoard = (mode: 'live' | 'local', entries: PublicLeaderboardEntry[], totalPlayers: number) => {
    modeBadge.className = `lb-mode-pill ${mode === 'live' ? 'is-live' : 'is-local'}`;
    modeBadge.textContent = mode === 'live' ? '● LIVE BOARD' : '● LOCAL DEVICE';
    title.textContent = 'LEADERBOARD';
    staffToggleBtn.textContent = '🔒 Staff Winners';
    refreshBtn.hidden = false;

    body.replaceChildren();

    if (options.currentRank) {
      const myBanner = document.createElement('div');
      myBanner.className = 'lb-you-banner';
      myBanner.textContent = `Your rank: #${options.currentRank} of ${Math.max(totalPlayers, options.currentRank)} · ${options.currentPlayerScore ?? 0} pts`;
      body.append(myBanner);
    }

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = 'No scores yet! Complete all 6 missions fast & accurately to claim #1.';
      body.append(empty);
      return;
    }

    // Top 3 Pixel Podium (ordered 2nd, 1st, 3rd on screen for podium silhouette)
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
        pTime.textContent = `${formatTimeSeconds(entry.totalTimeMs)}${entry.prizeEligible ? ' · 🎁' : ''}`;

        slot.append(medal, pName, pSchool, pScore, pTime);
      }
      podium.append(slot);
    }
    body.append(podium);

    // Full ranked list (Top 50)
    const list = document.createElement('ol');
    list.className = 'lb-list';
    list.dataset.testid = 'lb-list';

    entries.forEach((entry, idx) => {
      const li = document.createElement('li');
      const isYou =
        Boolean(options.currentPlayerName) &&
        entry.name === options.currentPlayerName &&
        entry.score === options.currentPlayerScore &&
        (options.currentRank ? idx + 1 === options.currentRank : true);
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
      rSub.textContent = `${entry.school || 'Visitor'} · ${formatTimeSeconds(entry.totalTimeMs)}${entry.prizeEligible ? ' · Prize entry' : ''}`;
      info.append(rName, rSub);

      const pts = document.createElement('span');
      pts.className = 'lb-row-score';
      pts.textContent = `${entry.score}`;

      li.append(rank, info, pts);
      list.append(li);
    });

    body.append(list);
  };

  const renderStaffResults = (mode: 'live' | 'local', winners: StaffWinnerEntry[]) => {
    modeBadge.className = `lb-mode-pill ${mode === 'live' ? 'is-live' : 'is-local'}`;
    modeBadge.textContent = mode === 'live' ? '🔒 STAFF · LIVE' : '🔒 STAFF · LOCAL';
    body.replaceChildren();

    const controls = document.createElement('div');
    controls.className = 'pass-actions-row';

    const csvBtn = document.createElement('button');
    csvBtn.type = 'button';
    csvBtn.className = 'px-btn px-btn--jade';
    csvBtn.textContent = 'EXPORT CSV';
    csvBtn.disabled = winners.length === 0;
    csvBtn.addEventListener('click', () => downloadWinnersCsv(winners));

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'px-btn px-btn--ghost';
    clearBtn.textContent = 'CLEAR BOARD';
    let armed = false;
    clearBtn.addEventListener('click', async () => {
      if (!unlockedPin) return;
      if (!armed) {
        armed = true;
        clearBtn.className = 'px-btn px-btn--danger';
        clearBtn.textContent = 'CONFIRM CLEAR?';
        return;
      }
      const res = await clearStaffLeaderboard(unlockedPin);
      if (res.ok) {
        renderStaffResults(mode, []);
        lastPublicEntries = [];
      }
    });

    controls.append(csvBtn, clearBtn);
    body.append(controls);

    if (winners.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = 'No submissions recorded yet.';
      body.append(empty);
      return;
    }

    const list = document.createElement('ol');
    list.className = 'lb-list';
    list.dataset.testid = 'staff-winners-list';

    winners.forEach((w, idx) => {
      const li = document.createElement('li');
      li.className = `lb-row${idx < 3 && w.prizeEligible ? ' is-you' : ''}`;

      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = `#${idx + 1}`;

      const info = document.createElement('div');
      info.className = 'lb-row-info';
      const name = document.createElement('div');
      name.className = 'lb-row-name';
      name.textContent = `${w.name} (${w.school || 'Visitor'})`;
      const meta = document.createElement('div');
      meta.className = 'lb-row-sub';
      meta.textContent = `Phone: ${w.phone || 'Not provided'} · Pass: ${w.passCode} · ${formatTimeSeconds(w.totalTimeMs)}`;
      info.append(name, meta);

      const pts = document.createElement('span');
      pts.className = 'lb-row-score';
      pts.textContent = `${w.score}`;

      li.append(rank, info, pts);
      list.append(li);
    });

    body.append(list);
  };

  const renderStaffPinGate = (errorMsg?: string) => {
    title.textContent = 'STAFF WINNERS';
    staffToggleBtn.textContent = '← Public Board';
    refreshBtn.hidden = true;
    modeBadge.className = 'lb-mode-pill';
    modeBadge.textContent = 'PIN REQUIRED';
    body.replaceChildren();

    const form = document.createElement('form');
    form.className = 'staff-pin-form';

    const label = document.createElement('label');
    label.className = 'checkin-label';
    label.htmlFor = 'staff-pin-input';
    label.textContent = 'Enter NP CLW Booth Staff PIN';

    const input = document.createElement('input');
    input.id = 'staff-pin-input';
    input.type = 'password';
    input.className = 'checkin-input';
    input.dataset.testid = 'staff-pin-input';
    input.placeholder = 'Booth PIN';
    input.autocomplete = 'off';

    const err = document.createElement('div');
    err.className = 'checkin-error';
    err.setAttribute('role', 'alert');
    err.hidden = !errorMsg;
    err.textContent = errorMsg ?? '';

    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'px-btn px-btn--primary';
    submit.dataset.testid = 'staff-pin-submit';
    submit.textContent = 'UNLOCK WINNERS';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = input.value.trim();
      submit.disabled = true;
      submit.textContent = 'CHECKING...';
      const res = await fetchStaffWinners(pin);
      if (destroyed) return;
      if (!res.ok) {
        renderStaffPinGate(res.error);
        return;
      }
      unlockedPin = pin;
      renderStaffResults(res.mode, res.winners);
    });

    const note = document.createElement('p');
    note.className = 'lb-privacy-note';
    note.textContent = 'Shows Top-3 contenders with private phone numbers for prize collection only. Remember to delete data after Open House.';

    form.append(label, input, err, submit, note);
    body.append(form);
    queueMicrotask(() => input.focus());
  };

  const loadPublic = async () => {
    modeBadge.textContent = 'LOADING...';
    const data = await fetchLeaderboard();
    if (destroyed || staffView) return;
    lastPublicEntries = data.entries;
    renderPublicBoard(data.mode, data.entries, data.totalPlayers);
  };

  refreshBtn.addEventListener('click', () => {
    if (!staffView) void loadPublic();
  });

  staffToggleBtn.addEventListener('click', () => {
    staffView = !staffView;
    if (staffView) {
      if (unlockedPin) {
        void fetchStaffWinners(unlockedPin).then((res) => {
          if (destroyed) return;
          if (res.ok) renderStaffResults(res.mode, res.winners);
          else renderStaffPinGate(res.error);
        });
      } else {
        renderStaffPinGate();
      }
    } else {
      void loadPublic();
      if (lastPublicEntries.length > 0) {
        // Optimistic immediate paint before refresh completes
        renderPublicBoard('local', lastPublicEntries, lastPublicEntries.length);
      }
    }
  });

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
