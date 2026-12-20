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
  heading.textContent = 'TOWN NOTICEBOARD';
  const greeting = document.createElement('p');
  greeting.className = 'noticeboard-sub';
  greeting.textContent = options.playerName
    ? `Welcome, ${options.playerName}! Read how to win the Top 3:`
    : 'How to play & win the Top 3 Grand Prize:';
  header.append(heading, greeting);

  const notes = document.createElement('div');
  notes.className = 'noticeboard-notes';
  notes.innerHTML = `
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">🚶</div>
      <div class="note-copy">
        <strong>1. Explore &amp; Tap [ ! ]</strong>
        <span>Walk to all 6 shops on NP LegalTech Street. Tap any shop, ground tile, or use D-Pad / Map Guide.</span>
      </div>
    </div>
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">🔍</div>
      <div class="note-copy">
        <strong>2. Run LegalTech Scanner</strong>
        <span>Hit Scan first to reveal the Singapore law trap before answering. Zero textbook walls!</span>
      </div>
    </div>
    <div class="pinned-note">
      <span class="pin-tack" aria-hidden="true"></span>
      <div class="note-icon" aria-hidden="true">⏱️</div>
      <div class="note-copy">
        <strong>3. Fast + Correct = Max Points</strong>
        <span>A <strong>25s timer</strong> starts after scanning. 1st-try right = <strong>100–200 pts</strong>. Wrong or timeout = <strong>0 pts</strong> (retry still earns your badge!).</span>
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
