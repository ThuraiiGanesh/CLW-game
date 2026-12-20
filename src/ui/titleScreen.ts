import { MISSIONS } from '../data/missions';
import type { VisitorProfile } from '../state/progress';

const NP_CLW_URL =
  'https://www.np.edu.sg/schools-courses/academic-schools/school-of-infocomm-technology/diploma-in-computing-with-law';

export function createTitleScreen(options: {
  existingProfile: VisitorProfile | null;
  completedCount: number;
  onCheckIn: (profile: VisitorProfile) => void;
  onOpenLeaderboard: () => void;
}): HTMLElement {
  const overlay = document.createElement('div');
  overlay.className = 'title-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'CLW Quest check-in');

  const card = document.createElement('div');
  card.className = 'title-card';

  const badges = document.createElement('div');
  badges.className = 'title-badge-row';
  const npTag = document.createElement('span');
  npTag.className = 'title-course-tag';
  npTag.textContent = '❄️ NP · N16';
  const prizeTag = document.createElement('span');
  prizeTag.className = 'title-open-tag';
  prizeTag.textContent = '🏆 TOP 3 GRAND PRIZE';
  badges.append(npTag, prizeTag);

  const logo = document.createElement('h1');
  logo.className = 'title-logo';
  logo.textContent = 'CLW QUEST';

  const subtitle = document.createElement('p');
  subtitle.className = 'title-subtitle';
  subtitle.textContent = 'Follow the snowy trail, scan 6 tech-law traps & climb the Top 3!';

  const form = document.createElement('form');
  form.className = 'checkin-form';
  form.noValidate = true;

  // Name input (required)
  const nameGroup = document.createElement('div');
  nameGroup.className = 'checkin-field';
  const nameLabel = document.createElement('label');
  nameLabel.className = 'checkin-label';
  nameLabel.htmlFor = 'checkin-name';
  nameLabel.innerHTML = 'Name / Nickname <span class="req-star">*</span>';
  const nameInput = document.createElement('input');
  nameInput.id = 'checkin-name';
  nameInput.type = 'text';
  nameInput.className = 'checkin-input';
  nameInput.dataset.testid = 'checkin-name';
  nameInput.placeholder = 'e.g. Jamie Lim';
  nameInput.maxLength = 24;
  nameInput.required = true;
  nameInput.autocomplete = 'name';
  nameInput.value = options.existingProfile?.name ?? '';
  nameGroup.append(nameLabel, nameInput);

  // School input (optional)
  const schoolGroup = document.createElement('div');
  schoolGroup.className = 'checkin-field';
  const schoolLabel = document.createElement('label');
  schoolLabel.className = 'checkin-label';
  schoolLabel.htmlFor = 'checkin-school';
  schoolLabel.textContent = 'School (optional — if student)';
  const schoolInput = document.createElement('input');
  schoolInput.id = 'checkin-school';
  schoolInput.type = 'text';
  schoolInput.className = 'checkin-input';
  schoolInput.dataset.testid = 'checkin-school';
  schoolInput.placeholder = 'e.g. Clementi Town Sec';
  schoolInput.maxLength = 40;
  schoolInput.autocomplete = 'organization';
  schoolInput.value = options.existingProfile?.school ?? '';
  schoolGroup.append(schoolLabel, schoolInput);

  const errorBox = document.createElement('div');
  errorBox.className = 'checkin-error';
  errorBox.dataset.testid = 'checkin-error';
  errorBox.setAttribute('role', 'alert');
  errorBox.hidden = true;

  const playBtn = document.createElement('button');
  playBtn.type = 'submit';
  playBtn.className = 'px-btn px-btn--gold title-cta';
  playBtn.dataset.testid = 'play-btn';
  playBtn.textContent =
    options.existingProfile && options.completedCount > 0 && options.completedCount < MISSIONS.length
      ? `CONTINUE (${options.completedCount}/${MISSIONS.length})`
      : options.existingProfile && options.completedCount === MISSIONS.length
        ? 'OPEN TRAIL (6/6)'
        : 'SIGN IN & PLAY';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const school = schoolInput.value.trim();

    if (!name) {
      errorBox.textContent = 'Please enter your name or nickname to start!';
      errorBox.hidden = false;
      nameInput.focus();
      return;
    }

    errorBox.hidden = true;
    options.onCheckIn({
      name: name.slice(0, 24),
      school: school.slice(0, 40),
      signedInAt: options.existingProfile?.signedInAt ?? Date.now(),
    });
  });

  form.append(nameGroup, schoolGroup, errorBox, playBtn);

  const secondaryRow = document.createElement('div');
  secondaryRow.className = 'title-secondary-row';

  const lbBtn = document.createElement('button');
  lbBtn.type = 'button';
  lbBtn.className = 'px-btn px-btn--primary title-lb-btn';
  lbBtn.dataset.testid = 'title-leaderboard-btn';
  lbBtn.textContent = '🏆 LEADERBOARD';
  lbBtn.addEventListener('click', () => options.onOpenLeaderboard());

  secondaryRow.append(lbBtn);

  const infoLink = document.createElement('a');
  infoLink.href = NP_CLW_URL;
  infoLink.target = '_blank';
  infoLink.rel = 'noopener noreferrer';
  infoLink.className = 'title-info-toggle';
  infoLink.dataset.testid = 'np-clw-link';
  infoLink.textContent = 'What is Computing with Law? ↗';

  card.append(badges, logo, subtitle, form, secondaryRow, infoLink);
  overlay.append(card);

  queueMicrotask(() => (options.existingProfile ? playBtn.focus() : nameInput.focus()));
  return overlay;
}
