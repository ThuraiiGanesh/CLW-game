import { sfx } from '../audio/sfx';
import { MISSIONS, type MissionData } from '../data/missions';
import { drawNpcPortrait } from '../game/sprites';

export interface MissionModalCallbacks {
  onClose: () => void;
  onWrongAttempt: (id: MissionData['id']) => void;
  onComplete: (id: MissionData['id']) => { allDone: boolean; completedCount: number };
  onOpenPass: () => void;
}

function buildArtifactContent(mission: MissionData): HTMLElement {
  const wrap = document.createElement('div');

  if (mission.artifactKind === 'promo-form') {
    wrap.className = 'promo-form';
    wrap.innerHTML = `
      <div class="promo-field">
        <span class="promo-field-key">Name</span>
        <span class="promo-field-val">Alex Tan</span>
      </div>
      <div class="promo-field">
        <span class="promo-field-key">Free Drink</span>
        <span class="promo-field-val">Brown Sugar Boba</span>
      </div>
      <div class="promo-field artifact-hazard" data-testid="hazard-field">
        <span class="promo-field-key">Full NRIC <span class="hazard-pill">PDPA RISK</span></span>
        <span class="promo-field-val">S0712345A</span>
      </div>
    `;
    return wrap;
  }

  if (mission.artifactKind === 'asset-pack') {
    wrap.className = 'asset-grid';
    wrap.innerHTML = `
      <div class="asset-card">
        <div class="asset-sprite-icon">🟢</div>
        <div class="asset-name">Slime Boss</div>
        <div class="asset-src">Original art</div>
      </div>
      <div class="asset-card artifact-hazard" data-testid="hazard-field">
        <div class="asset-sprite-icon">⚔️</div>
        <div class="asset-name">Anime Hero <span class="hazard-pill">STOLEN IP</span></div>
        <div class="asset-src">Google Img</div>
      </div>
      <div class="asset-card">
        <div class="asset-sprite-icon">🪙</div>
        <div class="asset-name">Gold Coin</div>
        <div class="asset-src">CC0 pack</div>
      </div>
    `;
    return wrap;
  }

  if (mission.artifactKind === 'contract-xray') {
    wrap.className = 'contract-doc';
    wrap.innerHTML = `
      <div class="contract-line"><strong>1.</strong> Check in 15 min before match.</div>
      <div class="contract-line"><strong>2.</strong> Play fair — no cheats or bots.</div>
      <div class="contract-line artifact-hazard" data-testid="hazard-field">
        <strong>3.</strong> Sponsor owns your face, clips &amp; streams forever for $0. <span class="hazard-pill">TRAP</span>
      </div>
      <div class="contract-line"><strong>4.</strong> Prizes paid within 14 days.</div>
    `;
    return wrap;
  }

  if (mission.artifactKind === 'json-leak') {
    wrap.className = 'json-box';
    wrap.innerHTML = `
      <span class="json-row">{</span>
      <span class="json-row">  <span class="json-key">"user"</span>: <span class="json-val">"ryan_sg"</span>,</span>
      <span class="json-row">  <span class="json-key">"fav_kopi"</span>: <span class="json-val">"Kopi-O Kosong"</span>,</span>
      <span class="json-row artifact-hazard" data-testid="hazard-field">  <span class="json-key">"nric"</span>: <span class="json-val">"S0891234Z"</span>, <span class="hazard-pill">EXPOSED</span></span>
      <span class="json-row artifact-hazard">  <span class="json-key">"password"</span>: <span class="json-val">"kopi123"</span> <span class="hazard-pill">LEAKED</span></span>
      <span class="json-row">}</span>
    `;
    return wrap;
  }

  if (mission.artifactKind === 'ai-citation') {
    wrap.className = 'ai-memo';
    wrap.innerHTML = `
      <div class="cite-row">
        <span>PDPA 2012 (s.13)</span>
        <span class="cite-status">REAL</span>
      </div>
      <div class="cite-row">
        <span>Computer Misuse Act</span>
        <span class="cite-status">REAL</span>
      </div>
      <div class="cite-row artifact-hazard" data-testid="hazard-field">
        <span>Cyber-Boba Act 2099</span>
        <span class="cite-status">FAKE?</span>
      </div>
    `;
    return wrap;
  }

  return wrap;
}

export function createMissionModal(
  mission: MissionData,
  alreadyCleared: boolean,
  callbacks: MissionModalCallbacks,
): { el: HTMLElement; destroy: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.dataset.testid = `mission-modal-${mission.id}`;

  const card = document.createElement('div');
  card.className = 'mission-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'mission-modal-title');

  // Header
  const header = document.createElement('div');
  header.className = 'mission-header';

  const portraitFrame = document.createElement('div');
  portraitFrame.className = 'portrait-frame';
  const portraitCanvas = document.createElement('canvas');
  portraitCanvas.className = 'portrait-canvas';
  portraitCanvas.width = 48;
  portraitCanvas.height = 48;
  portraitFrame.append(portraitCanvas);

  const headMeta = document.createElement('div');
  headMeta.className = 'mission-head-meta';
  const topicChip = document.createElement('span');
  topicChip.className = `mission-topic-chip${alreadyCleared ? ' is-done' : ''}`;
  topicChip.textContent = alreadyCleared ? `✓ CLEARED · ${mission.topic}` : mission.topic;

  const title = document.createElement('h2');
  title.id = 'mission-modal-title';
  title.className = 'mission-title';
  title.textContent = mission.stationName;

  const npcLabel = document.createElement('div');
  npcLabel.className = 'mission-npc-name';
  npcLabel.textContent = `${mission.npcName} · Mission ${mission.order}/${MISSIONS.length}`;

  headMeta.append(topicChip, title, npcLabel);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'modal-close-btn';
  closeBtn.setAttribute('aria-label', 'Close mission');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => callbacks.onClose());

  header.append(portraitFrame, headMeta, closeBtn);
  card.append(header);

  // Portrait animation loop
  let isClearedNow = alreadyCleared;
  let portraitFrameIdx = 0;
  drawNpcPortrait(portraitCanvas, mission.id, isClearedNow, 0);
  const portraitInterval = window.setInterval(() => {
    portraitFrameIdx += 1;
    drawNpcPortrait(portraitCanvas, mission.id, isClearedNow, portraitFrameIdx);
  }, 480);

  // Dynamic body container so Replay swaps cleanly
  const body = document.createElement('div');
  body.style.display = 'flex';
  body.style.flexDirection = 'column';
  body.style.gap = '0.75rem';
  card.append(body);

  const renderCompletedView = (completedCount: number, allDone: boolean, freshUnlock: boolean) => {
    isClearedNow = true;
    topicChip.classList.add('is-done');
    topicChip.textContent = `✓ CLEARED · ${mission.topic}`;
    drawNpcPortrait(portraitCanvas, mission.id, true, 0);

    body.replaceChildren();

    const banner = document.createElement('div');
    banner.className = 'feedback-box feedback-box--success';
    banner.dataset.testid = 'mission-success';
    const bTitle = document.createElement('span');
    bTitle.className = 'feedback-title';
    bTitle.textContent = freshUnlock ? `✓ ${mission.successHeadline}` : '✓ MISSION ALREADY CLEARED';
    banner.append(bTitle, document.createTextNode(mission.successFeedback));

    const badgeCard = document.createElement('div');
    badgeCard.className = 'badge-unlock-card';
    badgeCard.innerHTML = `
      <div class="badge-unlock-icon" aria-hidden="true">${mission.badgeIcon}</div>
      <div>
        <div class="badge-unlock-name">${mission.badgeName}</div>
        <div class="badge-unlock-rule">${mission.takeaway}</div>
      </div>
    `;

    const actionRow = document.createElement('div');
    actionRow.className = 'pass-actions-row';

    if (allDone) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'px-btn px-btn--gold';
      claimBtn.dataset.testid = 'claim-pass-btn';
      claimBtn.textContent = 'CLAIM GOODIE PASS!';
      claimBtn.addEventListener('click', () => callbacks.onOpenPass());
      actionRow.append(claimBtn);
    } else {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'px-btn px-btn--jade';
      backBtn.dataset.testid = 'back-to-street-btn';
      backBtn.textContent = `BACK TO STREET (${completedCount}/${MISSIONS.length})`;
      backBtn.addEventListener('click', () => callbacks.onClose());
      actionRow.append(backBtn);
    }

    if (!freshUnlock) {
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'px-btn px-btn--ghost';
      replayBtn.textContent = 'REPLAY';
      replayBtn.addEventListener('click', () => renderActiveMission());
      actionRow.append(replayBtn);
    }

    body.append(banner, badgeCard, actionRow);
    queueMicrotask(() => (actionRow.querySelector('button') as HTMLButtonElement | null)?.focus());
  };

  const renderActiveMission = () => {
    body.replaceChildren();

    const speech = document.createElement('div');
    speech.className = 'speech-box';
    speech.textContent = `"${mission.crisis}"`;

    const stage = document.createElement('div');
    stage.className = 'artifact-stage';
    const stageLabel = document.createElement('div');
    stageLabel.className = 'artifact-label';
    const labelText = document.createElement('span');
    labelText.textContent = mission.artifactTitle;
    const labelStatus = document.createElement('span');
    labelStatus.textContent = 'UNSCANNED';
    stageLabel.append(labelText, labelStatus);
    stage.append(stageLabel);

    let scanned = false;
    let selectedIf = '';
    let selectedThen = '';

    const insightBox = document.createElement('div');
    insightBox.className = 'scan-insight';
    insightBox.hidden = true;
    const iStrong = document.createElement('strong');
    iStrong.textContent = `🔍 ${mission.scanInsightTitle}`;
    insightBox.append(iStrong, document.createTextNode(mission.scanInsight));

    const feedbackBox = document.createElement('div');
    feedbackBox.hidden = true;
    feedbackBox.setAttribute('role', 'alert');

    const choicesWrap = document.createElement('div');
    choicesWrap.className = 'choices-group';
    choicesWrap.hidden = true;

    const scanBtn = document.createElement('button');
    scanBtn.type = 'button';
    scanBtn.className = 'px-btn px-btn--gold scan-btn';
    scanBtn.dataset.testid = 'scan-btn';
    scanBtn.textContent = `🔍 ${mission.scanButtonLabel}`;

    const revealChoices = () => {
      if (scanned) return;
      scanned = true;
      sfx.playScan();
      stage.classList.add('is-scanning');
      scanBtn.disabled = true;
      scanBtn.textContent = 'SCANNING...';
      window.setTimeout(() => {
        stage.classList.remove('is-scanning');
        stage.classList.add('is-scanned');
        labelStatus.textContent = 'FLAGGED!';
        labelStatus.style.color = '#9E2123';
        scanBtn.hidden = true;
        insightBox.hidden = false;
        choicesWrap.hidden = false;
        sfx.playAlert();
      }, 620);
    };

    scanBtn.addEventListener('click', revealChoices);

    if (mission.artifactKind === 'rule-builder' && mission.ruleBuilder) {
      const rb = mission.ruleBuilder;
      const builder = document.createElement('div');
      builder.className = 'rule-builder';

      const whenBlock = document.createElement('div');
      whenBlock.className = 'rule-block rule-block--when';
      whenBlock.innerHTML = `<span class="rule-tag">WHEN</span><span class="rule-static">${rb.whenText}</span>`;

      const ifBlock = document.createElement('div');
      ifBlock.className = 'rule-block rule-block--if';
      const ifTag = document.createElement('span');
      ifTag.className = 'rule-tag';
      ifTag.textContent = 'IF';
      const ifOpts = document.createElement('div');
      ifOpts.className = 'rule-options';
      const ifBtns: HTMLButtonElement[] = [];

      const thenBlock = document.createElement('div');
      thenBlock.className = 'rule-block rule-block--then';
      const thenTag = document.createElement('span');
      thenTag.className = 'rule-tag';
      thenTag.textContent = 'THEN';
      const thenOpts = document.createElement('div');
      thenOpts.className = 'rule-options';
      const thenBtns: HTMLButtonElement[] = [];

      const deployBtn = document.createElement('button');
      deployBtn.type = 'button';
      deployBtn.className = 'px-btn px-btn--jade scan-btn';
      deployBtn.dataset.testid = 'deploy-rule-btn';
      deployBtn.textContent = '⚡ DEPLOY RULE';
      deployBtn.disabled = true;

      const syncDeploy = () => {
        deployBtn.disabled = !(selectedIf && selectedThen);
      };

      rb.ifOptions.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rule-chip';
        b.dataset.testid = `if-opt-${opt.id}`;
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          selectedIf = opt.id;
          ifBtns.forEach((x) => x.classList.toggle('is-selected', x === b));
          feedbackBox.hidden = true;
          syncDeploy();
        });
        ifBtns.push(b);
        ifOpts.append(b);
      });

      rb.thenOptions.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rule-chip';
        b.dataset.testid = `then-opt-${opt.id}`;
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          selectedThen = opt.id;
          thenBtns.forEach((x) => x.classList.toggle('is-selected', x === b));
          feedbackBox.hidden = true;
          syncDeploy();
        });
        thenBtns.push(b);
        thenOpts.append(b);
      });

      deployBtn.addEventListener('click', () => {
        if (selectedIf === rb.correctIf && selectedThen === rb.correctThen) {
          const result = callbacks.onComplete(mission.id);
          renderCompletedView(result.completedCount, result.allDone, true);
        } else {
          callbacks.onWrongAttempt(mission.id);
          sfx.playWrong();
          const msg = rb.wrongByCombo(selectedIf, selectedThen);
          feedbackBox.className = 'feedback-box feedback-box--wrong';
          feedbackBox.dataset.testid = 'wrong-feedback';
          feedbackBox.replaceChildren();
          const ft = document.createElement('span');
          ft.className = 'feedback-title';
          ft.textContent = `⚠ ${msg.headline}`;
          feedbackBox.append(ft, document.createTextNode(msg.feedback));
          feedbackBox.hidden = false;
        }
      });

      ifBlock.append(ifTag, ifOpts);
      thenBlock.append(thenTag, thenOpts);
      builder.append(whenBlock, ifBlock, thenBlock);
      stage.append(builder);

      const heading = document.createElement('div');
      heading.className = 'choices-heading';
      heading.textContent = 'SELECT IF + THEN ABOVE, THEN DEPLOY:';
      choicesWrap.append(heading, deployBtn);
    } else {
      stage.append(buildArtifactContent(mission));
      const heading = document.createElement('div');
      heading.className = 'choices-heading';
      heading.textContent = 'MAKE YOUR LEGALTECH CALL:';
      choicesWrap.append(heading);

      for (const ch of mission.choices ?? []) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.dataset.testid = `choice-${ch.id}`;
        const key = document.createElement('span');
        key.className = 'choice-key';
        key.textContent = ch.keyLabel;
        const txt = document.createElement('span');
        txt.textContent = ch.label;
        btn.append(key, txt);
        btn.addEventListener('click', () => {
          if (ch.correct) {
            const result = callbacks.onComplete(mission.id);
            renderCompletedView(result.completedCount, result.allDone, true);
          } else {
            callbacks.onWrongAttempt(mission.id);
            sfx.playWrong();
            feedbackBox.className = 'feedback-box feedback-box--wrong';
            feedbackBox.dataset.testid = 'wrong-feedback';
            feedbackBox.replaceChildren();
            const ft = document.createElement('span');
            ft.className = 'feedback-title';
            ft.textContent = `⚠ ${ch.wrongHeadline ?? 'Try Again!'}`;
            feedbackBox.append(
              ft,
              document.createTextNode(`${ch.wrongFeedback ?? ''} Pick another option to clear!`),
            );
            feedbackBox.hidden = false;
          }
        });
        choicesWrap.append(btn);
      }
    }

    body.append(speech, stage, scanBtn, insightBox, feedbackBox, choicesWrap);
    queueMicrotask(() => scanBtn.focus());
  };

  if (alreadyCleared) {
    renderCompletedView(MISSIONS.length, false, false);
  } else {
    renderActiveMission();
  }

  backdrop.append(card);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) callbacks.onClose();
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') callbacks.onClose();
  };
  window.addEventListener('keydown', onKey);

  return {
    el: backdrop,
    destroy() {
      window.clearInterval(portraitInterval);
      window.removeEventListener('keydown', onKey);
    },
  };
}
