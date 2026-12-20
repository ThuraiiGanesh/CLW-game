import { MISSIONS } from '../data/missions';

export function createTitleScreen(options: {
  completedCount: number;
  onPlay: () => void;
}): HTMLElement {
  const overlay = document.createElement('div');
  overlay.className = 'title-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'CLW Quest welcome screen');

  const card = document.createElement('div');
  card.className = 'title-card';

  const badges = document.createElement('div');
  badges.className = 'title-badge-row';
  const npTag = document.createElement('span');
  npTag.className = 'title-course-tag';
  npTag.textContent = 'NP · N16';
  const ohTag = document.createElement('span');
  ohTag.className = 'title-open-tag';
  ohTag.textContent = 'OPEN HOUSE';
  badges.append(npTag, ohTag);

  const logo = document.createElement('h1');
  logo.className = 'title-logo';
  logo.textContent = 'CLW QUEST';

  const subtitle = document.createElement('p');
  subtitle.className = 'title-subtitle';
  subtitle.textContent = 'Scan 6 tech-law traps on NP LegalTech Street. Earn your Goodie Pass!';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'px-btn px-btn--gold title-cta';
  playBtn.dataset.testid = 'play-btn';
  playBtn.textContent =
    options.completedCount > 0 && options.completedCount < MISSIONS.length
      ? `CONTINUE (${options.completedCount}/${MISSIONS.length})`
      : options.completedCount === MISSIONS.length
        ? 'OPEN STREET (6/6)'
        : 'PLAY';
  playBtn.addEventListener('click', () => options.onPlay());

  const meta = document.createElement('div');
  meta.className = 'title-meta';
  meta.textContent = '~2 min · Mobile friendly · No login';

  const infoToggle = document.createElement('button');
  infoToggle.type = 'button';
  infoToggle.className = 'title-info-toggle';
  infoToggle.setAttribute('aria-expanded', 'false');
  infoToggle.textContent = 'What is Computing with Law?';

  const infoPanel = document.createElement('div');
  infoPanel.className = 'title-info-panel';
  infoPanel.hidden = true;
  infoPanel.innerHTML = `
    <div><strong>Computing:</strong> Build software, apps, and automated safeguards.</div>
    <div><strong>Singapore Law:</strong> Apply PDPA privacy, copyright, contracts & cyber law.</div>
    <div><strong>LegalTech &amp; AI:</strong> Create smart tools that catch legal risks fast.</div>
  `;

  infoToggle.addEventListener('click', () => {
    const open = infoPanel.hidden;
    infoPanel.hidden = !open;
    infoToggle.setAttribute('aria-expanded', String(open));
  });

  card.append(badges, logo, subtitle, playBtn, meta, infoToggle, infoPanel);
  overlay.append(card);

  queueMicrotask(() => playBtn.focus());
  return overlay;
}
