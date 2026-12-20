import { MISSIONS } from '../data/missions';
import type { VisitorProfile } from '../state/progress';
import { isValidPhone, normalizePhone } from '../state/scoring';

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
  npTag.textContent = 'NP · N16';
  const prizeTag = document.createElement('span');
  prizeTag.className = 'title-open-tag';
  prizeTag.textContent = '🏆 TOP 3 GRAND PRIZE';
  badges.append(npTag, prizeTag);

  const logo = document.createElement('h1');
  logo.className = 'title-logo';
  logo.textContent = 'CLW QUEST';

  const subtitle = document.createElement('p');
  subtitle.className = 'title-subtitle';
  subtitle.textContent = 'Sign in to join NP LegalTech Street & compete for the Top 3!';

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

  // Phone input (optional for casual, needed for Top 3 Grand Prize)
  const phoneGroup = document.createElement('div');
  phoneGroup.className = 'checkin-field';
  const phoneLabel = document.createElement('label');
  phoneLabel.className = 'checkin-label';
  phoneLabel.htmlFor = 'checkin-phone';
  phoneLabel.textContent = 'Phone (optional — for Top 3 Grand Prize)';
  const phoneInput = document.createElement('input');
  phoneInput.id = 'checkin-phone';
  phoneInput.type = 'tel';
  phoneInput.inputMode = 'tel';
  phoneInput.className = 'checkin-input';
  phoneInput.dataset.testid = 'checkin-phone';
  phoneInput.placeholder = 'e.g. 9123 4567 (kept private)';
  phoneInput.maxLength = 16;
  phoneInput.autocomplete = 'tel';
  phoneInput.value = options.existingProfile?.phone ?? '';
  phoneGroup.append(phoneLabel, phoneInput);

  // PDPA Consent Checkbox
  const consentLabel = document.createElement('label');
  consentLabel.className = 'checkin-consent';
  const consentBox = document.createElement('input');
  consentBox.type = 'checkbox';
  consentBox.className = 'checkin-checkbox';
  consentBox.dataset.testid = 'checkin-consent';
  consentBox.checked = options.existingProfile?.pdpaConsent ?? false;
  const consentText = document.createElement('span');
  consentText.textContent =
    'PDPA: My name & school may appear on the leaderboard. My phone stays private and is used only to contact Top 3 winners (deleted after Open House).';
  consentLabel.append(consentBox, consentText);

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
      ? `CONTINUE QUEST (${options.completedCount}/${MISSIONS.length})`
      : options.existingProfile && options.completedCount === MISSIONS.length
        ? 'OPEN STREET (6/6)'
        : 'SIGN IN & PLAY';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const school = schoolInput.value.trim();
    const normalizedPhone = normalizePhone(phoneInput.value);
    const consent = consentBox.checked;

    if (!name) {
      errorBox.textContent = 'Please enter your name or nickname to start!';
      errorBox.hidden = false;
      nameInput.focus();
      return;
    }
    if (normalizedPhone && !isValidPhone(normalizedPhone)) {
      errorBox.textContent = 'Please enter a valid phone number (8–15 digits), or leave it blank.';
      errorBox.hidden = false;
      phoneInput.focus();
      return;
    }
    if (normalizedPhone && !consent) {
      errorBox.textContent = 'Please tick the PDPA consent box to include your phone for the Grand Prize.';
      errorBox.hidden = false;
      consentBox.focus();
      return;
    }

    errorBox.hidden = true;
    options.onCheckIn({
      name: name.slice(0, 24),
      school: school.slice(0, 40),
      phone: normalizedPhone,
      pdpaConsent: consent,
      signedInAt: options.existingProfile?.signedInAt ?? Date.now(),
    });
  });

  form.append(nameGroup, schoolGroup, phoneGroup, consentLabel, errorBox, playBtn);

  const secondaryRow = document.createElement('div');
  secondaryRow.className = 'title-secondary-row';

  const lbBtn = document.createElement('button');
  lbBtn.type = 'button';
  lbBtn.className = 'px-btn px-btn--primary title-lb-btn';
  lbBtn.dataset.testid = 'title-leaderboard-btn';
  lbBtn.textContent = '🏆 LEADERBOARD';
  lbBtn.addEventListener('click', () => options.onOpenLeaderboard());

  secondaryRow.append(lbBtn);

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
    <div><strong>Singapore Law:</strong> Apply PDPA privacy, copyright, contracts &amp; cyber law.</div>
    <div><strong>LegalTech &amp; AI:</strong> Create smart tools that catch legal risks fast.</div>
  `;

  infoToggle.addEventListener('click', () => {
    const open = infoPanel.hidden;
    infoPanel.hidden = !open;
    infoToggle.setAttribute('aria-expanded', String(open));
  });

  card.append(badges, logo, subtitle, form, secondaryRow, infoToggle, infoPanel);
  overlay.append(card);

  queueMicrotask(() => (options.existingProfile ? playBtn.focus() : nameInput.focus()));
  return overlay;
}
