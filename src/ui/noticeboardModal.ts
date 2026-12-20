export function createNoticeboardModal(options: {
  playerName?: string;
  onStart: () => void;
}): { el: HTMLElement; destroy: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.dataset.testid = 'noticeboard-modal';

  const board = document.createElement('div');
  board.className = 'noticeboard-card';
  board.setAttribute('role', 'dialog');
  board.setAttribute('aria-modal', 'true');
  board.setAttribute('aria-label', 'How to play CLW Quest');

  const header = document.createElement('div');
  header.className = 'noticeboard-header';
  const heading = document.createElement('h2');
  heading.className = 'noticeboard-title';
  heading.textContent = '❄️ FROST TOWN NOTICEBOARD';
  const greeting = document.createElement('p');
  greeting.className = 'noticeboard-sub';
  greeting.textContent = options.playerName
    ? `Welcome, ${options.playerName}! Read how to clear the route:`
    : 'How to play & win the Top 3 Grand Prize:';
  header.append(heading, greeting);

  const notes = document.createElement('div');
  notes.className = 'noticeboard-notes';
  notes.innerHTML = `
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">🕹️</div>
      <div class="note-copy">
        <strong>1. Follow the Route</strong>
        <span>Slide &amp; hold your finger anywhere on screen (or use D-Pad / Arrow Keys) to follow the golden arrows from Stop 1 to Stop 6!</span>
      </div>
    </div>
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">🔍</div>
      <div class="note-copy">
        <strong>2. Run LegalTech Scanner</strong>
        <span>Clear each stop to unlock the gate ahead! Hit Scan first to reveal the Singapore law trap before answering.</span>
      </div>
    </div>
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">⏱️</div>
      <div class="note-copy">
        <strong>3. Fast + Streaks = Top 3!</strong>
        <span><strong>25s timer</strong> after scanning, shuffled choices! 1st-try = <strong>100–200 pts</strong> + <strong>+25 pt</strong> streak bonus (2×, 3×, 4×…). Wrong = <strong>0 pts</strong>.</span>
      </div>
    </div>
  `;

  const prizeBanner = document.createElement('div');
  prizeBanner.className = 'noticeboard-prize';
  prizeBanner.innerHTML = `🏆 <strong>Top 3 scores</strong> win the Grand Prize · Clear all <strong>6/6</strong> for your Booth Goodie Pass!`;

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'px-btn px-btn--jade title-cta';
  startBtn.dataset.testid = 'noticeboard-start-btn';
  startBtn.textContent = "LET'S GO!";
  startBtn.addEventListener('click', () => options.onStart());

  board.append(header, notes, prizeBanner, startBtn);
  backdrop.append(board);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') options.onStart();
  };
  window.addEventListener('keydown', onKey);
  queueMicrotask(() => startBtn.focus());

  return {
    el: backdrop,
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
