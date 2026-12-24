/* ==========================================================================
   USER_02 — Investigative Applications
   - Photos: Visual inspection against Viktor Hall's official passenger record
   - Records: Side-by-side 00:21 carbon sheet vs 00:31 official record comparison
   - Timeline: 6-event chronological reconstruction + contradiction linking
   - Original Log & Messages: Recovered carbon sheet -> 3 distinct moral endings
   ========================================================================== */

window.HeliosApps = (() => {
  function defaultUI() {
    return {
      selectedMail: 'mail_elias',
      mailView: 'inbox',
      selectedPhoto: 'photo_clara_window',
      loupeEnabled: true,
      mobileZoom: false,
      pendingPin: null,
      photoFeedback: null,
      selectedFolder: 'documents',
      openFile: null,
      diffFeedback: null,
      selectedTrayCard: null,
      timelineFeedback: null,
      wrongSlotIndices: []
    };
  }

  let ui = defaultUI();

  function resetUI() {
    ui = defaultUI();
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderApp(appId, container, options = {}) {
    if (!container) return;

    if (appId === 'mail' && options.view) ui.mailView = options.view;
    if (appId === 'files') {
      if (options.folder) ui.selectedFolder = options.folder;
      if (options.fileId !== undefined) ui.openFile = options.fileId;
      else if (!ui.openFile) ui.openFile = 'snapshot_diff';
    }

    switch (appId) {
      case 'briefing':
        renderBriefing(container);
        break;
      case 'mail':
        renderMail(container);
        break;
      case 'photos':
        renderPhotos(container);
        break;
      case 'files':
        renderFiles(container);
        break;
      case 'caseboard':
        renderCaseBoard(container);
        break;
      case 'terminal':
        renderTerminal(container);
        break;
      default:
        break;
    }
  }

  function refreshApp(appId, container, options = {}) {
    renderApp(appId, container, options);
  }

  /* ------------------------------------------------------------------------
     1. BRIEFING (README.txt — SETS THE MYSTERY, NOT A WALKTHROUGH)
     ------------------------------------------------------------------------ */
  function renderBriefing(container) {
    container.innerHTML = `
      <article class="paper-doc">
        <p class="paper-kicker">SEAT 02 · CAR 04</p>
        <h2 class="paper-title">Seat 02</h2>
        <p>Clara Vale disappeared one year ago. The passenger log says she left at Halewick at midnight.</p>
        <p>The train never stopped.</p>
        <p>Someone kept a second record. It is somewhere between this machine and the carriages.</p>
        <div class="paper-actions">
          <button class="btn-primary" data-jump="mail" type="button">Open messages</button>
          <button class="btn-paper-secondary" data-jump="photos" type="button">Open camera roll</button>
        </div>
      </article>
    `;
    container.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => { window.HeliosAudio.click(); window.HeliosOS.openApp(btn.getAttribute('data-jump')); });
    });
  }

  /* ------------------------------------------------------------------------
     2. MAIL (INBOX + 3-ENDING FINAL DISPATCH)
     ------------------------------------------------------------------------ */
  function renderMail(container) {
    const s = window.HeliosOS.getState();
    const emails = window.USER02_DATA.emails;
    const canDispatch = Boolean(s.vaultDecrypted || s.contradictionVerified);
    if (ui.mailView === 'dispatch' && !canDispatch) ui.mailView = 'inbox';
    const activeEmail = emails.find((e) => e.id === ui.selectedMail) || emails[0];
    const sidebarHTML = emails.map((mail) => {
      const unread = mail.unreadDefault && !s.readEmails.includes(mail.id);
      const selected = ui.mailView === 'inbox' && mail.id === activeEmail.id;
      return `<button class="mail-item ${unread ? 'unread' : ''} ${selected ? 'selected' : ''}" data-mail-id="${mail.id}" type="button"><div class="mail-item-top"><span class="mail-sender">${mail.senderShort}</span><span class="mail-time">${mail.time}</span></div><span class="mail-subject">${mail.subject}</span></button>`;
    }).join('');
    let readerHTML = '';
    if (ui.mailView === 'dispatch' && canDispatch) {
      readerHTML = `
        <div class="mail-meta-header"><p class="paper-kicker">FINAL DECISION · NIGHT EXPRESS 407</p><h3 class="mail-reader-subject">What happens to the original carbon sheet?</h3><div class="mail-meta-row"><span>Original record recovered</span><span>Seat 02 · Car 04</span></div></div>
        <div class="dispatch-choice"><h4>Give it to the police</h4><p>Hand over the original carbon sheet, the 00:17 photograph, and admit you lied in your 2025 statement.</p><button class="btn-primary" data-dispatch="police" type="button">Send to police</button></div>
        <div class="dispatch-choice"><h4>Send it to a journalist</h4><p>Publish the original record and the 00:17 photograph before Viktor can bury them — knowing your own statement will be exposed too.</p><button class="btn-paper-secondary" data-dispatch="journalist" type="button">Send to the press</button></div>
        <div class="dispatch-choice"><h4>Delete everything</h4><p>Destroy the evidence and protect yourself. Clara’s disappearance stays officially unresolved.</p><button class="btn-paper-secondary" data-dispatch="delete" type="button">Delete the evidence</button></div>`;
    } else {
      const attachmentHTML = activeEmail.attachment ? `<div class="mail-attachment"><div><div class="mail-attachment-name">${activeEmail.attachment.name}</div><div class="mail-attachment-sub">${activeEmail.attachment.desc}</div></div><button class="btn-primary" data-open-attachment="1" type="button">OPEN</button></div>` : '';
      readerHTML = `<div class="mail-meta-header"><h3 class="mail-reader-subject">${activeEmail.subject}</h3><div class="mail-meta-row"><span>FROM: ${escapeHTML(activeEmail.from)}</span><span>TIME: ${activeEmail.time}</span></div></div><div class="mail-body">${activeEmail.body.map((line) => `<p>${escapeHTML(line)}</p>`).join('')}</div>${attachmentHTML}`;
    }
    container.innerHTML = `<div class="mail-layout"><aside class="mail-sidebar"><div class="mail-sidebar-head">MESSAGES (${emails.length})</div><div class="mail-sidebar-list">${sidebarHTML}</div><button class="mail-dispatch-tab ${canDispatch ? '' : 'locked'}" data-mail-dispatch-tab="1" type="button">${canDispatch ? 'Final decision' : 'Final decision · locked'}</button></aside><div class="mail-reader">${readerHTML}</div></div>`;
    if (ui.mailView === 'inbox' && activeEmail.unreadDefault && !s.readEmails.includes(activeEmail.id)) window.HeliosOS.updateState({readEmails:[...s.readEmails,activeEmail.id]});
    container.querySelectorAll('[data-mail-id]').forEach((btn) => btn.addEventListener('click', () => { window.HeliosAudio.click(); ui.mailView='inbox'; ui.selectedMail=btn.getAttribute('data-mail-id'); const st=window.HeliosOS.getState(); if(!st.readEmails.includes(ui.selectedMail)) window.HeliosOS.updateState({readEmails:[...st.readEmails,ui.selectedMail]}); renderMail(container); }));
    const tab=container.querySelector('[data-mail-dispatch-tab]');
    if(tab) tab.addEventListener('click',()=>{ const st=window.HeliosOS.getState(); if(!(st.vaultDecrypted || st.contradictionVerified)){window.HeliosAudio.error(); return;} window.HeliosAudio.click(); ui.mailView='dispatch'; renderMail(container); });
    const att=container.querySelector('[data-open-attachment]');
    if(att && activeEmail.attachment) att.addEventListener('click',()=>{ window.HeliosAudio.click(); window.HeliosOS.openApp(activeEmail.attachment.openApp,{folder:activeEmail.attachment.folder,fileId:activeEmail.attachment.fileId}); });
    container.querySelectorAll('[data-dispatch]').forEach((btn)=>btn.addEventListener('click',()=>window.HeliosOS.showEnding(btn.getAttribute('data-dispatch'))));
  }

  /* ------------------------------------------------------------------------
     3. PUZZLE 1 — PHOTOS (FORENSIC VISUAL AUDIT & CLAIM DEDUCTION)
     ------------------------------------------------------------------------ */
  function renderPhotos(container) {
    const s = window.HeliosOS.getState();
    const trainState = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    const photos = window.USER02_DATA.photos.filter((p) => (!p.requires || Boolean(s[p.requires])) && (!p.requiresTrain || Boolean(trainState[p.requiresTrain])));
    const claims = window.USER02_DATA.photoClaims;
    if (s.vaultDecrypted && !s.taggedPhotoEvidence.includes('ev_nora_back')) ui.selectedPhoto = 'photo_nora_platform';
    if (!photos.some((p) => p.id === ui.selectedPhoto)) ui.selectedPhoto = photos[0].id;
    const current = photos.find((p) => p.id === ui.selectedPhoto) || photos[0];
    const isMobile = window.innerWidth <= 768;

    const toggleLabel = isMobile
      ? ui.mobileZoom ? 'ZOOM: 1.9x (TAP TO RESET)' : 'TAP TO ZOOM 1.9x'
      : ui.loupeEnabled ? 'OPTICAL LOUPE: ON (2.4x)' : 'OPTICAL LOUPE: OFF';
    const toggleActive = isMobile ? ui.mobileZoom : ui.loupeEnabled;

    // Render pinned markers ONLY for already-discovered targets on this photo
    const pinsHTML = current.targets
      .filter((t) => s.taggedPhotoEvidence.includes(t.id))
      .map(
        (t) => `
        <div class="forensic-pin verified" style="left:${t.x + t.w / 2}%; top:${t.y + t.h / 2}%;" title="${t.label}">
          <span class="pin-dot"></span>
          <span class="pin-tag">${t.label}</span>
        </div>`
      )
      .join('');

    // Render pending pin if player just clicked an unverified real detail
    const pendingPinHTML =
      ui.pendingPin && ui.pendingPin.photoId === current.id
        ? `<div class="forensic-pin pending" style="left:${ui.pendingPin.cx}%; top:${ui.pendingPin.cy}%;">
             <span class="pin-dot"></span>
             <span class="pin-tag">${ui.pendingPin.target.label}</span>
           </div>`
        : '';

    const thumbsHTML = photos
      .map((p) => {
        const foundCount = p.targets.filter((t) => s.taggedPhotoEvidence.includes(t.id)).length;
        return `
          <button class="photo-thumb ${p.id === current.id ? 'active' : ''}" data-photo-id="${p.id}" type="button" title="${p.filename} (${p.timestamp})">
            <img src="${p.src}" alt="${p.filename}" width="72" height="54" loading="lazy" />
            <span class="thumb-time">${p.timestamp}</span>
            ${foundCount > 0 ? `<span class="thumb-check">${foundCount}</span>` : ''}
          </button>`;
      })
      .join('');

    // Build Forensic Claim Audit panel (Right column)
    let assignBoxHTML = '';
    if (ui.pendingPin && ui.pendingPin.photoId === current.id) {
      const t = ui.pendingPin.target;
      assignBoxHTML = `
        <div class="claim-assign-box" id="claim-assign-box">
          <span class="exif-heading">DETAIL PINNED ON PHOTO</span>
          <strong class="assign-title">${t.label}</strong>
          <p class="assign-detail">${t.detail}</p>
          <p class="assign-prompt">Which report claim does this detail challenge?</p>
          <div class="assign-buttons">
            ${claims.map((c) => `<button class="assign-btn" data-assign-claim="${c.id}" type="button">${c.code}</button>`).join('')}
          </div>
        </div>
      `;
    }

    const claimNames = {
      claim_after_midnight: 'Clara after midnight (00:17)',
      claim_carriage: 'Same sleeper bay (Car 04)'
    };
    const inspectButtonsHTML = current.targets
      .map((t) => {
        const done = s.taggedPhotoEvidence.includes(t.id);
        return `
          <button class="claim-card ${done ? 'resolved' : ''}" data-quick-target="${t.id}" type="button" style="width:100%; text-align:left;">
            <div class="claim-head">
              <span class="claim-code">${t.claimId ? (claimNames[t.claimId] || t.label) : 'Platform 4 · 23:08'}</span>
              <span class="claim-status">${done ? 'NOTED' : 'INSPECT'}</span>
            </div>
            <div class="claim-short-name">${t.label}</div>
          </button>
        `;
      })
      .join('');

    const derivedKeyBanner = current.id === 'photo_nora_platform' && s.taggedPhotoEvidence.includes('ev_nora_back')
      ? `<div class="photo-complete-banner"><span class="mono"><strong>Someone stood behind you on Platform 4 tonight.</strong></span><button class="btn-primary" data-open-final-dispatch="1" type="button">Make the final decision</button></div>`
      : current.id !== 'photo_nora_platform' && s.photoAuditComplete
        ? `<div class="photo-complete-banner"><span class="mono"><strong>V. Hall:</strong> “Put those photographs away, Nora.”</span><button class="btn-primary" data-goto-audit-lock="1" type="button">Compare passenger records</button></div>`
        : '';

    const feedbackHTML = ui.photoFeedback
      ? `<div class="photo-feedback fb-${ui.photoFeedback.type}">${ui.photoFeedback.text}</div>`
      : `<div class="photo-feedback fb-info">Click the photograph or select a detail on the right to inspect it.</div>`;

    container.innerHTML = `
      <div class="photos-layout">
        <div class="photos-stage-col">
          <div class="photos-toolbar">
            <span class="photos-filename">${current.filename} · <span class="text-amber">${current.timestamp}</span></span>
            <button class="loupe-toggle ${toggleActive ? 'active' : ''}" data-toggle-loupe="1" type="button">
              ${toggleLabel}
            </button>
          </div>
          <div class="photo-viewport">
            <div class="photo-frame ${isMobile && ui.mobileZoom ? 'mobile-zoomed' : ''}" id="photo-frame">
              <img src="${current.src}" alt="${current.caption}" width="1152" height="864" />
              ${pinsHTML}
              ${pendingPinHTML}
              <div class="loupe-lens hidden" id="loupe-lens" style="background-image:url('${current.src}');">
                <div class="loupe-crosshair"></div>
              </div>
            </div>
          </div>
          ${feedbackHTML}
          <div class="photos-strip">${thumbsHTML}</div>
        </div>

        <aside class="photos-exif">
          <div class="exif-compact">
            <h3 class="exif-heading">INSPECT DETAILS</h3>
            <span class="mono photo-meta">${current.exif.LOCATION} · ${current.timestamp}</span>
          </div>
          ${derivedKeyBanner}
          <div class="claims-stack">${inspectButtonsHTML}</div>
        </aside>
      </div>
    `;

    const frame = container.querySelector('#photo-frame');
    const lens = container.querySelector('#loupe-lens');
    const zoom = 2.4;

    container.querySelectorAll('[data-photo-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.selectedPhoto = btn.getAttribute('data-photo-id');
        ui.mobileZoom = false;
        ui.pendingPin = null;
        ui.photoFeedback = null;
        renderPhotos(container);
      });
    });

    container.querySelector('[data-toggle-loupe]').addEventListener('click', () => {
      window.HeliosAudio.click();
      if (window.innerWidth <= 768) {
        ui.mobileZoom = !ui.mobileZoom;
      } else {
        ui.loupeEnabled = !ui.loupeEnabled;
      }
      renderPhotos(container);
    });

    // Optical Loupe pointer tracking
    frame.addEventListener('pointermove', (e) => {
      if (!ui.loupeEnabled || window.innerWidth <= 768) {
        lens.classList.add('hidden');
        return;
      }
      const rect = frame.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        lens.classList.add('hidden');
        return;
      }
      lens.classList.remove('hidden');
      lens.style.left = `${x}px`;
      lens.style.top = `${y}px`;
      lens.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;
      lens.style.backgroundPosition = `${-(x * zoom - lens.offsetWidth / 2)}px ${-(y * zoom - lens.offsetHeight / 2)}px`;
    });

    frame.addEventListener('pointerleave', () => {
      lens.classList.add('hidden');
    });

    function confirmPhotoTarget(hit) {
      if (!hit) return;
      const currState = window.HeliosOS.getState();
      if (currState.taggedPhotoEvidence.includes(hit.id)) {
        window.HeliosAudio.click();
        ui.photoFeedback = { type: 'ok', text: `${hit.label}: ${hit.detail}` };
        renderPhotos(container);
        return;
      }

      const nextTagged = [...currState.taggedPhotoEvidence, hit.id];
      const nextResolved = hit.claimId && !currState.resolvedClaims.includes(hit.claimId)
        ? [...currState.resolvedClaims, hit.claimId]
        : [...currState.resolvedClaims];
      const allDone = claims.every((c) => nextResolved.includes(c.id));
      const justFinished = allDone && !currState.photoAuditComplete;

      window.HeliosAudio.clue();
      window.HeliosOS.updateState({
        taggedPhotoEvidence: nextTagged,
        resolvedClaims: nextResolved,
        photoAuditComplete: allDone,
        auditUnlocked: allDone || currState.auditUnlocked
      });

      if (justFinished) {
        if (window.HeliosAudio.playCorridorFootstepsStop) window.HeliosAudio.playCorridorFootstepsStop();
        if (window.HeliosOS.showViktorAlert) window.HeliosOS.showViktorAlert('23:19', '“Put those photographs away, Nora.”');
      }

      ui.pendingPin = null;
      ui.photoFeedback = { type: 'ok', text: `${hit.label} — ${hit.detail}` };
      renderPhotos(container);
      window.HeliosOS.refreshAllOpenApps();
    }

    container.querySelectorAll('[data-quick-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-quick-target');
        const hit = current.targets.find((t) => t.id === tid);
        confirmPhotoTarget(hit);
      });
    });

    // Real coordinate-based visual inspection click handler
    frame.addEventListener('click', (e) => {
      const rect = frame.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;

      const pad = 6;
      const matches = current.targets.filter(
        (t) => px >= t.x - pad && px <= t.x + t.w + pad && py >= t.y - pad && py <= t.y + t.h + pad
      );
      matches.sort((a, b) => {
        const da = Math.hypot(px - (a.x + a.w / 2), py - (a.y + a.h / 2));
        const db = Math.hypot(px - (b.x + b.w / 2), py - (b.y + b.h / 2));
        return da - db;
      });
      const hit = matches[0] || current.targets.find((t) => !window.HeliosOS.getState().taggedPhotoEvidence.includes(t.id)) || null;
      if (!hit) return;
      confirmPhotoTarget(hit);
    });

    // Claim assignment buttons
    container.querySelectorAll('[data-assign-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!ui.pendingPin) return;
        const chosenClaimId = btn.getAttribute('data-assign-claim');
        const target = ui.pendingPin.target;

        if (chosenClaimId !== target.claimId) {
          window.HeliosAudio.error();
          const prevErrs = window.HeliosOS.getState().wrongDeductions || 0;
          window.HeliosOS.updateState({ wrongDeductions: prevErrs + 1 });
          ui.photoFeedback = {
            type: 'err',
            text: `That detail does not support this claim. Try a different match.`
          };
          renderPhotos(container);
          return;
        }

        const currState = window.HeliosOS.getState();
        const nextTagged = currState.taggedPhotoEvidence.includes(target.id)
          ? currState.taggedPhotoEvidence
          : [...currState.taggedPhotoEvidence, target.id];

        const nextResolved = [...currState.resolvedClaims];
        claims.forEach((c) => {
          if (nextResolved.includes(c.id)) return;
          if (c.requiredEvidence && nextTagged.includes(c.requiredEvidence)) {
            nextResolved.push(c.id);
          } else if (c.requiredEvidencePair && c.requiredEvidencePair.every((id) => nextTagged.includes(id))) {
            nextResolved.push(c.id);
          }
        });

        const auditComplete = nextResolved.length === claims.length;
        window.HeliosAudio.success();
        ui.pendingPin = null;
        ui.photoFeedback = {
          type: 'ok',
          text: auditComplete
            ? 'Both photo details are logged. The passenger copies are ready to compare.'
            : `Evidence confirmed. ${claims.length - nextResolved.length} claim${claims.length - nextResolved.length === 1 ? '' : 's'} remain.`
        };

        window.HeliosOS.updateState({
          taggedPhotoEvidence: nextTagged,
          resolvedClaims: nextResolved,
          photoAuditComplete: auditComplete,
          auditUnlocked: auditComplete
        });


        renderPhotos(container);
        window.HeliosOS.refreshAllOpenApps();
      });
    });

    const finalDispatchBtn = container.querySelector('[data-open-final-dispatch]');
    if (finalDispatchBtn) {
      finalDispatchBtn.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.mailView = 'dispatch';
        window.HeliosOS.openApp('mail', { view: 'dispatch' });
      });
    }

    const gotoLockBtn = container.querySelector('[data-goto-audit-lock]');
    if (gotoLockBtn) {
      gotoLockBtn.addEventListener('click', () => {
        window.HeliosAudio.click();
        const curr = window.HeliosOS.getState();
        window.HeliosOS.openApp('files', {
          folder: 'documents',
          fileId: 'snapshot_diff'
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. FILES (00:21 CARBON SHEET VS 00:31 OFFICIAL PASSENGER RECORD)
     ------------------------------------------------------------------------ */
  function renderFiles(container) {
    const s = window.HeliosOS.getState();

    if ((ui.openFile === 'audit_notes' || ui.openFile === 'snapshot_diff') && !s.auditUnlocked) {
      ui.openFile = null;
    }
    if (ui.openFile === 'truth_package' && !s.hiddenDirRevealed && !s.vaultDecrypted) {
      ui.openFile = null;
    }

    const folders = [
      { id: 'documents', label: '/Passenger Logs' }
    ];
    if (s.hiddenDirRevealed || s.vaultDecrypted) {
      folders.push({ id: 'vault', label: '/Original Log' });
    }

    if (!folders.some((f) => f.id === ui.selectedFolder)) {
      ui.selectedFolder = 'documents';
    }

    const sidebarHTML = folders
      .map(
        (f) => `
        <button class="folder-btn ${f.id === ui.selectedFolder ? 'active' : ''}" data-folder="${f.id}" type="button">
          <span>${f.label}</span>
        </button>`
      )
      .join('');

    let mainHTML = '';

    if (ui.openFile === 'official_report') {
      mainHTML = `
        <div><button class="btn-secondary" data-back-files="1" type="button">← BACK TO FOLDER</button></div>
        <article class="paper-doc">
          <p class="paper-kicker">NIGHT EXPRESS 407 · PASSENGER LOG</p>
          <h3 class="paper-title">Car04_Passenger_Log_FINAL.pdf</h3>
          <p><strong>DATE:</strong> 25 DEC 2025 · <strong>CLOSED:</strong> 00:31 · <strong>CHIEF CONDUCTOR:</strong> Viktor Hall</p>
          <p><strong>00:00 · HALEWICK:</strong> Platform stop recorded. Doors opened.</p>
          <p><strong>CLARA VALE · SEAT 02:</strong> Alighted at 00:00.</p>
          <p><strong>ASSISTANCE REQUEST / 00:18:</strong> No incident reported.</p>
          <p><strong>STATUS:</strong> Passenger count reconciled. Log closed.</p>
        </article>
      `;
    } else if (ui.openFile === 'audit_locked') {
      mainHTML = `
        <div><button class="btn-secondary" data-back-files="1" type="button">← Back to folder</button></div>
        <article class="paper-doc">
          <p class="paper-kicker">PASSENGER LOG · LOCKED</p>
          <h3 class="paper-title">Passenger_Log_DUPLICATE.txt</h3>
          <p>Finish the camera-roll inspection first. The duplicate will appear beside the official copy when the two photo details are verified.</p>
          <button class="btn-primary" data-jump-photos="1" type="button">Return to camera roll</button>
        </article>
      `;
    } else if (ui.openFile === 'audit_notes') {
      mainHTML = `
        <div><button class="btn-secondary" data-back-files="1" type="button">← Back to folder</button></div>
        <article class="paper-doc">
          <p class="paper-kicker">ELIAS VALE · LOCAL COPY</p>
          <h3 class="paper-title">Passenger_Log_DUPLICATE.txt</h3>
          <p><strong>00:00 · Halewick:</strong> Passed through. No stop. Doors closed.</p>
          <p><strong>00:16 · Car 04:</strong> Clara Vale collapsed in Compartment 11. Train continued; no stop ordered.</p>
          <p><strong>00:17 · Clara Vale, Seat 02:</strong> Still aboard. Photo frame 0017.</p>
          <p><strong>00:21:</strong> Elias copied the carbon sheet before Chief Conductor Viktor Hall wrote the clean copy.</p>
          <div class="paper-actions">
            <button class="btn-primary" data-open-diff="1" type="button">Compare passenger records</button>
            <button class="btn-paper-secondary" data-step-corridor="1" type="button">Return to the train</button>
          </div>
        </article>
      `;
    } else if (ui.openFile === 'snapshot_diff') {
      const diff = window.USER02_DATA.snapshotDiff;
      const flagged = s.diffFlaggedRows || [];
      const entryAnswer = s.diffEntryAnswer || null;
      const beforeRows = diff.rows
        .map(
          (r) => `
          <div class="diff-line ${r.changed ? 'diff-changed-before' : ''}">
            <span>${r.label}</span>
            <strong>${r.before}</strong>
          </div>`
        )
        .join('');
      const afterRows = diff.rows
        .map(
          (r) => `
          <div class="diff-line ${r.changed ? 'diff-changed-after' : ''}">
            <span>${r.label}</span>
            <strong>${r.after}</strong>
          </div>`
        )
        .join('');

      const changedCount = diff.rows.filter((r) => r.changed).length;
      const readyToConfirm = flagged.length === changedCount;

      const compareRowsHTML = diff.rows
        .map((r, idx) => {
          const isFlagged = flagged.includes(idx);
          return `
            <button
              type="button"
              data-flag-row="${idx}"
              ${s.diffTagged ? 'disabled' : ''}
              style="display:grid; grid-template-columns:150px 1fr 1fr; gap:12px; width:100%; text-align:left; padding:11px 12px; margin-bottom:6px; background:${isFlagged ? 'rgba(230,162,60,0.12)' : 'rgba(255,255,255,0.03)'}; border:1px solid ${isFlagged ? '#e6a23c' : 'rgba(255,255,255,0.10)'}; color:#eef1f6; cursor:${s.diffTagged ? 'default' : 'pointer'};"
            >
              <span style="font-size:11px; letter-spacing:0.06em; color:${isFlagged ? '#e6a23c' : '#9aa5b6'}; align-self:center;">
                ${isFlagged ? 'ALTERED · ' : ''}${r.label}
              </span>
              <span style="font-size:12.5px; color:#d8d2c5;">${r.before}</span>
              <span style="font-size:12.5px; color:${isFlagged ? '#e06c75' : '#cfd6e2'};">${r.after}</span>
            </button>`;
        })
        .join('');

      const entryButtonsHTML = window.USER02_DATA.deltaChoices.map((choice) => `<button class="diff-chip ${entryAnswer === choice.id ? 'selected' : ''}" data-pick-entry="${choice.id}" type="button" ${s.diffTagged ? 'disabled' : ''}>${choice.label}</button>`).join('');

      mainHTML = `
        <div class="diff-wrapper">
          <div class="diff-header">
            <div>
              <strong class="mono">Passenger Record Comparison · 00:21 vs 00:31</strong>
              <div style="font-size:12px; color:#9aa5b6;">Click the ${changedCount} rows that were altered between the carbon sheet and the clean copy (${flagged.length} / ${changedCount}).</div>
            </div>
            ${
              s.diffTagged
                ? `<button class="btn-primary" data-goto-caseboard="1" type="button">Open Timeline →</button>`
                : `<button class="btn-primary" id="btn-tag-diff" data-tag-diff="1" type="button" ${!readyToConfirm ? 'disabled' : ''}>Confirm altered record</button>`
            }
          </div>

          <div style="display:grid; grid-template-columns:150px 1fr 1fr; gap:12px; padding:8px 12px; font-size:10.5px; letter-spacing:0.1em; color:#8f9aa9; border-bottom:1px solid rgba(255,255,255,0.12); margin-bottom:8px;">
            <span>ENTRY</span>
            <span>00:21 ORIGINAL CARBON SHEET</span>
            <span>00:31 OFFICIAL RECORD (CLEAN COPY)</span>
          </div>

          <div class="diff-side-by-side">
            ${compareRowsHTML}
          </div>

          <div class="diff-audit-box" style="margin-top:12px;">
            <div class="diff-audit-title">Which altered line falsely claims Clara got off at Halewick?</div>
            <div class="diff-entry-chips">${entryButtonsHTML}</div>
            <div class="diff-audit-fb ${ui.diffFeedback ? `fb-${ui.diffFeedback.type}` : ''}" id="diff-audit-fb">
              ${
                ui.diffFeedback
                  ? ui.diffFeedback.text
                  : s.diffTagged
                  ? 'Falsified record confirmed. Open Timeline to reconstruct the night.'
                  : 'Compare both columns line by line. Click the 3 changed rows, then select the false alighting claim.'
              }
            </div>
          </div>
        </div>
      `;
    } else if (ui.openFile === 'truth_package') {
      mainHTML = s.vaultDecrypted
        ? `
          <div><button class="btn-secondary" data-back-files="1" type="button">← BACK TO FOLDER</button></div>
          <article class="paper-doc">
            <p class="paper-kicker">ORIGINAL CARBON SHEET · HANDWRITTEN</p>
            <h3 class="paper-title">VIKTOR_HALL_ORIGINAL_LOG.txt</h3>
            <ul class="briefing-checklist" style="margin-top:8px;">
              <li>[OK] 00:17 photograph: Clara still aboard after Halewick</li>
              <li>[OK] Passenger record comparison: Halewick stop, Clara alighted, medical call erased</li>
              <li>[OK] Original handwritten carbon sheet recovered</li>
            </ul>
            <div class="paper-actions">
              <button class="btn-primary" data-goto-dispatch="1" type="button">OPEN FINAL DISPATCH IN MAIL</button>
            </div>
          </article>
        `
        : `
          <div><button class="btn-secondary" data-back-files="1" type="button">← BACK TO FOLDER</button></div>
          <div class="lock-box">
            <h3>SEALED RECORD: ORIGINAL CARBON SHEET</h3>
            <p>Find the original carbon sheet aboard the train first.</p>
            <button class="btn-primary" data-goto-terminal="1" type="button">REVIEW TIMELINE</button>
          </div>
        `;
    } else {
      const cards = [];
      if (ui.selectedFolder === 'documents') {
        cards.push({
          id: 'official_report',
          tag: 'OFFICIAL · 00:31',
          name: 'Car04_Passenger_Log_FINAL.pdf',
          desc: 'The conductor’s closed passenger record.',
          locked: false
        });
        if (!s.auditUnlocked) {
          cards.push({
            id: 'audit_locked',
            tag: 'ENCRYPTED',
            name: 'Passenger_Log_DUPLICATE.txt',
            desc: s.photoAuditComplete ? 'The duplicate is ready to compare.' : 'Check the field roll first.',
            locked: true
          });
        } else {
          cards.push({
            id: 'audit_notes',
            tag: 'DECRYPTED TXT',
            name: 'Passenger_Log_DUPLICATE.txt',
            desc: 'Elias’s copy, saved before the official log closed.',
            locked: false
          });
          cards.push({
            id: 'snapshot_diff',
            tag: 'COMPARE · 00:21 / 00:31',
            name: 'Passenger_Log_DIFF.txt',
            desc: s.diffTagged ? 'Altered entries recorded.' : 'Compare the carbon sheet with the official passenger record.',
            locked: false
          });
        }
      } else if (ui.selectedFolder === 'vault') {
        cards.push({
          id: 'truth_package',
          tag: s.vaultDecrypted ? 'DECRYPTED' : 'VAULT LOCKED',
          name: 'Viktor_Hall_original_log.txt',
          desc: s.vaultDecrypted ? 'Original handwritten passenger log.' : 'Sealed original. Reconstruct the night first.',
          locked: !s.vaultDecrypted
        });
      }

      const pathLabel =
        ui.selectedFolder === 'vault'
          ? 'C:\\System\\Original Log'
          : `C:\\Users\\USER_02\\${ui.selectedFolder}`;

      mainHTML = `
        <div class="files-path">${pathLabel}</div>
        <div class="file-grid">
          ${cards
            .map(
              (c) => `
            <button class="file-card ${c.locked ? 'locked' : ''}" data-file-id="${c.id}" type="button" ${c.locked ? 'disabled' : ''}>
              <span class="file-tag">${c.tag}</span>
              <span class="file-name">${c.name}</span>
              <span class="file-desc">${c.desc}</span>
            </button>`
            )
            .join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="files-layout">
        <aside class="files-sidebar">${sidebarHTML}</aside>
        <div class="files-main">${mainHTML}</div>
      </div>
    `;

    container.querySelectorAll('[data-folder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.selectedFolder = btn.getAttribute('data-folder');
        ui.openFile = null;
        renderFiles(container);
      });
    });

    container.querySelectorAll('[data-file-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.HeliosAudio.click();
        const fid = btn.getAttribute('data-file-id');
        ui.openFile = fid;
        renderFiles(container);
      });
    });

    const backBtn = container.querySelector('[data-back-files]');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.openFile = null;
        renderFiles(container);
      });
    }

    const jumpPhotos = container.querySelector('[data-jump-photos]');
    if (jumpPhotos) {
      jumpPhotos.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.openApp('photos');
      });
    }

    const gotoCaseboard = container.querySelector('[data-goto-caseboard]');
    if (gotoCaseboard) {
      gotoCaseboard.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.openApp('caseboard');
      });
    }

    const diffShortcut = container.querySelector('[data-open-diff]');
    if (diffShortcut) {
      diffShortcut.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.openFile = 'snapshot_diff';
        renderFiles(container);
      });
    }

    const corridorShortcut = container.querySelector('[data-step-corridor]');
    if (corridorShortcut) {
      corridorShortcut.addEventListener('click', () => {
        if (window.stepBackToTrain) window.stepBackToTrain('corridor');
      });
    }

    container.querySelectorAll('[data-flag-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-flag-row'));
        const row = window.USER02_DATA.snapshotDiff.rows[idx];
        const curr = window.HeliosOS.getState();
        if (!row || curr.diffTagged) return;

        if (!row.changed) {
          window.HeliosAudio.error();
          window.HeliosOS.updateState({ wrongDeductions: (curr.wrongDeductions || 0) + 1 });
          ui.diffFeedback = {
            type: 'err',
            text: `No discrepancy on "${row.label}" — this line matches in both copies.`
          };
          renderFiles(container);
          return;
        }

        const prev = curr.diffFlaggedRows || [];
        if (!prev.includes(idx)) {
          window.HeliosAudio.clue();
          const nextFlagged = [...prev, idx];
          ui.diffFeedback = {
            type: 'ok',
            text: `Flagged altered field: ${row.label} (${row.before} → ${row.after}).`
          };
          window.HeliosOS.updateState({ diffFlaggedRows: nextFlagged });
          renderFiles(container);
        }
      });
    });

    container.querySelectorAll('[data-pick-entry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.getAttribute('data-pick-entry');
        const curr = window.HeliosOS.getState();
        if (curr.diffTagged) return;

        if (picked !== 'delta_passenger') {
          window.HeliosAudio.error();
          window.HeliosOS.updateState({ wrongDeductions: (curr.wrongDeductions || 0) + 1 });
          ui.diffFeedback = {
            type: 'err',
            text: `That line does not explain Clara’s disappearance. Check the entry that changes her from still aboard to alighted.`
          };
          renderFiles(container);
          return;
        }

        window.HeliosAudio.clue();
        ui.diffFeedback = {
          type: 'ok',
          text: 'Confirmed: the official copy falsely records Clara as having left at 00:00.'
        };
        window.HeliosOS.updateState({ diffEntryAnswer: picked });
        renderFiles(container);
      });
    });

    const tagDiffBtn = container.querySelector('[data-tag-diff]');
    if (tagDiffBtn) {
      tagDiffBtn.addEventListener('click', () => {
        const curr = window.HeliosOS.getState();
        const changedTotal = window.USER02_DATA.snapshotDiff.rows.filter((r) => r.changed).length;
        if ((curr.diffFlaggedRows || []).length < changedTotal) {
          window.HeliosAudio.error();
          ui.diffFeedback = {
            type: 'err',
            text: 'Click all three altered rows in the table first.'
          };
          renderFiles(container);
          return;
        }
        window.HeliosAudio.success();
        if (window.HeliosAudio.latchClick) window.HeliosAudio.latchClick();
        if (window.HeliosOS.showViktorAlert) window.HeliosOS.showViktorAlert('23:24', '“I can hear you in Seat 02. Close the laptop.”');
        ui.diffFeedback = { type: 'ok', text: 'Falsified record confirmed. Open Timeline to reconstruct the night.' };
        window.HeliosOS.updateState({ diffTagged: true, diffEntryAnswer: 'delta_passenger' });
        
        renderFiles(container);
        window.HeliosOS.refreshAllOpenApps();
      });
    }

    const gotoDispatch = container.querySelector('[data-goto-dispatch]');
    if (gotoDispatch) {
      gotoDispatch.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.openApp('mail', { view: 'dispatch' });
      });
    }

    const gotoTerminal = container.querySelector('[data-goto-terminal]');
    if (gotoTerminal) {
      gotoTerminal.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.openApp('terminal');
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. TIMELINE (6-EVENT CHRONOLOGY + CONTRADICTION LINKING)
     ------------------------------------------------------------------------ */
  function renderCaseBoard(container) {
    const s = window.HeliosOS.getState();
    const events = window.USER02_DATA.timelineEvents;
    const collected = events.filter((ev) => s[ev.requires]);
    const allCollected = collected.length === events.length;

    // Deterministic shuffled tray order so player genuinely deduces the chronological sequence
    const trayOrder = ['ev_t4_statement', 'ev_t2_passed', 'ev_t5_edit', 'ev_t1_boarded', 'ev_t3_photo', 'ev_t3_collapse'];
    const placedSet = new Set(s.timelineSlots.filter(Boolean));
    const unplacedEvents = trayOrder
      .map((id) => events.find((e) => e.id === id))
      .filter((e) => e && s[e.requires] && !placedSet.has(e.id));

    const slotsFilled = s.timelineSlots.filter(Boolean).length;

    const slotsHTML = s.timelineSlots
      .map((evId, idx) => {
        const ev = evId ? events.find((e) => e.id === evId) : null;
        const isWrong = ui.wrongSlotIndices.includes(idx);
        const isLinkedTarget = s.timelineSolved && ev && (ev.id === 'ev_t3_photo' || ev.id === 'ev_t3_collapse');
        const isLinked = ev && s.contradictionLinks.includes(ev.id);
        const isAnchor = s.timelineSolved && ev && ev.id === 'ev_t5_edit';

        if (!ev) {
          return `
            <div class="timeline-slot empty ${ui.selectedTrayCard ? 'awaiting' : ''}" data-slot-idx="${idx}">
              <span class="slot-index">EVENT 0${idx + 1}</span>
              <span class="slot-placeholder">${ui.selectedTrayCard ? 'CLICK TO PLACE HERE' : 'DRAG OR SELECT CARD'}</span>
            </div>
          `;
        }

        return `
          <div
            class="timeline-slot filled ${s.timelineSolved ? 'locked-ok' : ''} ${isWrong ? 'slot-wrong' : ''} ${isLinked ? 'linked-proof' : ''} ${isAnchor ? 'anchor-claim' : ''}"
            data-slot-idx="${idx}"
            data-slot-event="${ev.id}"
            ${!s.timelineSolved ? 'draggable="true"' : ''}
          >
            <div class="slot-top">
              <span class="slot-index">0${idx + 1} · ${s.timelineSolved ? ev.time : ev.source}</span>
              ${
                !s.timelineSolved
                  ? `<button class="slot-remove" data-remove-slot="${idx}" type="button" aria-label="Remove from slot">×</button>`
                  : isAnchor
                  ? `<span class="slot-badge badge-crimson">OFFICIAL CLAIM</span>`
                  : isLinked
                  ? `<span class="slot-badge badge-emerald">LINKED PROOF</span>`
                  : isLinkedTarget
                  ? `<span class="slot-badge badge-amber">CLICK TO LINK</span>`
                  : `<span class="slot-badge">LOCKED</span>`
              }
            </div>
            <strong class="slot-title">${ev.title}</strong>
            <span class="slot-detail">${ev.detail}</span>
          </div>
        `;
      })
      .join('');

    const trayHTML = !s.timelineSolved
      ? `
        <div class="tray-section">
          <div class="tray-head">
            <span class="exif-heading">COLLECTED EVIDENCE TRAY (${collected.length} / ${events.length} READY)</span>
            <span class="mono" style="font-size:10px; color:#9aa5b6;">DRAG INTO SLOTS OR CLICK CARD → CLICK SLOT</span>
          </div>
          <div class="tray-grid">
            ${
              unplacedEvents.length > 0
                ? unplacedEvents
                    .map(
                      (ev) => `
                  <button
                    class="tray-card ${ui.selectedTrayCard === ev.id ? 'selected' : ''}"
                    data-tray-card="${ev.id}"
                    draggable="true"
                    type="button"
                  >
                    <span class="clue-source">${ev.source} · ${ev.time}</span>
                    <strong class="clue-title">${ev.title}</strong>
                    <span class="clue-detail">${ev.detail}</span>
                  </button>`
                    )
                    .join('')
                : `<p class="mono" style="font-size:11.5px; color:#9aa5b6; margin:4px 0;">${
                    allCollected
                      ? 'All six cards placed on the timeline. Press CHECK TIMELINE to verify sequence.'
                      : 'Collect remaining evidence in Photos and Passenger Records first.'
                  }</p>`
            }
          </div>
          <div class="caseboard-bar">
            <span class="caseboard-feedback ${ui.timelineFeedback ? `fb-text-${ui.timelineFeedback.type}` : ''}" id="cb-feedback">
              ${
                ui.timelineFeedback
                  ? ui.timelineFeedback.text
                  : allCollected
                  ? `Arrange all ${events.length} events chronologically (${slotsFilled} / ${events.length} placed).`
                  : `Missing ${events.length - collected.length} evidence item(s). Finish Photos and Records first.`
              }
            </span>
            <button class="btn-primary" id="btn-check-timeline" type="button" ${allCollected && slotsFilled === events.length ? '' : 'disabled'}>
              CHECK TIMELINE
            </button>
          </div>
        </div>
      `
      : '';

    // Part B: Red-String Contradiction + Chart.js Delta Deduction (unlocks after Part A)
    let partBHTML = '';
    if (s.timelineSolved && !s.contradictionVerified) {
      const linksCount = s.contradictionLinks.length;
      const deltaChoicesHTML = window.USER02_DATA.deltaChoices
        .map(
          (ch) => `
          <button class="delta-btn ${s.deltaAnswer === ch.id ? 'selected' : ''}" data-delta="${ch.id}" type="button">
            ${ch.label}
          </button>`
        )
        .join('');

      partBHTML = `
        <div class="part-b-box">
          <div class="part-b-step">
            <span class="exif-heading">Link the two proofs (${linksCount} / 2 selected)</span>
            <p class="caseboard-intro" style="margin-top:4px;">
              Click the two yellow <strong>CLICK TO LINK</strong> cards (00:16 collapse and 00:17 photo) that disprove Viktor’s 00:31 record.
            </p>
          </div>

          <div class="part-b-step">
            <span class="exif-heading">Step 3B-2 · Identify the false entry</span>
            <div class="delta-grid">${deltaChoicesHTML}</div>
          </div>

          <div class="caseboard-bar">
            <span class="caseboard-feedback ${ui.timelineFeedback ? `fb-text-${ui.timelineFeedback.type}` : ''}" id="cb-partb-fb">
              ${ui.timelineFeedback ? ui.timelineFeedback.text : 'Select the two yellow cards (00:16 collapse and 00:17 photo), then identify the false alighting entry.'}
            </span>
            <button class="btn-primary" id="btn-sign-token" type="button" ${linksCount === 2 && s.deltaAnswer ? '' : 'disabled'}>
              Verify hypothesis &amp; issue token
            </button>
          </div>
        </div>
      `;
    } else if (s.contradictionVerified) {
      partBHTML = `
        <div class="token-banner" id="token-banner">
          <strong>Sequence verified — original log can be opened</strong><br />
          Open the original handwritten carbon sheet. The 00:17 photograph and carbon duplicate disprove Viktor Hall’s clean copy.
          <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn-primary" data-open-term="1" type="button">Open original log</button>
            <button class="btn-secondary" data-step-dining="1" type="button">Walk to Dining Car</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="caseboard">
        <div class="cb-head-row">
          <p class="caseboard-intro">
            ${
              s.contradictionVerified
                ? 'Timeline, cover-up links, and rewritten telemetry verified.'
                : s.timelineSolved
                ? 'Timeline locked (23:48 → 07:10). Now link the 00:16 collapse and 00:17 photo to Viktor’s 00:31 record.'
                : 'Arrange the six recorded moments from 23:48 to 00:31.'
            }
          </p>
        </div>

        <div class="timeline-board-wrap">
          <div class="timeline-grid" id="timeline-grid">${slotsHTML}</div>
          ${
            s.timelineSolved && s.contradictionLinks.length > 0
              ? `<div class="string-summary">
                   <span class="string-line-icon"></span>
                   <span>Selected links: ${s.contradictionLinks
                     .map((id) => {
                       const ev = events.find((x) => x.id === id);
                       return ev ? `${ev.time} ${ev.title}` : id;
                     })
                     .join(' + ')} ━━▶ Viktor’s altered passenger log</span>
                 </div>`
              : ''
          }
        </div>

        ${trayHTML}
        ${partBHTML}
      </div>
    `;

    // Helper to place a card into a timeline slot (swapping cleanly if occupied)
    function placeCardInSlot(evId, targetIdx) {
      const curr = window.HeliosOS.getState();
      if (curr.timelineSolved) return;
      const nextSlots = [...curr.timelineSlots];
      const existingIdx = nextSlots.indexOf(evId);
      const displaced = nextSlots[targetIdx];

      if (existingIdx !== -1) {
        nextSlots[existingIdx] = displaced || null;
      }
      nextSlots[targetIdx] = evId;

      ui.selectedTrayCard = null;
      ui.wrongSlotIndices = [];
      ui.timelineFeedback = null;
      window.HeliosAudio.click();
      window.HeliosOS.updateState({ timelineSlots: nextSlots });
      renderCaseBoard(container);
    }

    // Tray card click & drag
    container.querySelectorAll('[data-tray-card]').forEach((btn) => {
      const evId = btn.getAttribute('data-tray-card');
      btn.addEventListener('click', () => {
        window.HeliosAudio.click();
        ui.selectedTrayCard = ui.selectedTrayCard === evId ? null : evId;
        renderCaseBoard(container);
      });
      btn.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', evId);
      });
    });

    // Slot interactions (drop, tap-to-place, remove, OR Step 3B link selection)
    container.querySelectorAll('[data-slot-idx]').forEach((slotEl) => {
      const idx = Number(slotEl.getAttribute('data-slot-idx'));
      const slotEvId = slotEl.getAttribute('data-slot-event');

      if (!s.timelineSolved) {
        slotEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          slotEl.classList.add('drag-over');
        });
        slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
        slotEl.addEventListener('drop', (e) => {
          e.preventDefault();
          slotEl.classList.remove('drag-over');
          const draggedId = e.dataTransfer.getData('text/plain');
          if (draggedId) placeCardInSlot(draggedId, idx);
        });
        if (slotEvId) {
          slotEl.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', slotEvId);
          });
        }
        slotEl.addEventListener('click', (e) => {
          if (e.target.closest('[data-remove-slot]')) return;
          if (ui.selectedTrayCard) {
            placeCardInSlot(ui.selectedTrayCard, idx);
          }
        });
      } else if (!s.contradictionVerified && slotEvId) {
        // Step 3B: let the player select ANY two earlier events as their hypothesis (evaluated on Submit!)
        slotEl.addEventListener('click', () => {
          const curr = window.HeliosOS.getState();
          if (slotEvId === 'ev_t5_edit') {
            window.HeliosAudio.click();
            ui.timelineFeedback = {
              type: 'info',
              text: 'The 00:31 official passenger record is the contested record. Select the 00:16 collapse and 00:17 photo.'
            };
            renderCaseBoard(container);
            return;
          }
          let nextLinks;
          if (curr.contradictionLinks.includes(slotEvId)) {
            nextLinks = curr.contradictionLinks.filter((x) => x !== slotEvId);
          } else if (curr.contradictionLinks.length >= 2) {
            nextLinks = [curr.contradictionLinks[1], slotEvId];
          } else {
            nextLinks = [...curr.contradictionLinks, slotEvId];
          }
          window.HeliosAudio.click();
          ui.timelineFeedback = {
            type: 'info',
            text:
              nextLinks.length === 2
                ? 'Two events selected. Identify which passenger entry was changed, then submit your reconstruction.'
                : '1 / 2 events selected.'
          };
          window.HeliosOS.updateState({ contradictionLinks: nextLinks });
          renderCaseBoard(container);
        });
      }
    });

    container.querySelectorAll('[data-remove-slot]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-remove-slot'));
        const curr = window.HeliosOS.getState();
        const nextSlots = [...curr.timelineSlots];
        nextSlots[idx] = null;
        ui.wrongSlotIndices = [];
        window.HeliosAudio.click();
        window.HeliosOS.updateState({ timelineSlots: nextSlots });
        renderCaseBoard(container);
      });
    });

    // Step 3A: Verify Timeline order (sets timelineSolved only; Step 3B requires linking the two proofs)
    const checkBtn = container.querySelector('#btn-check-timeline');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        const curr = window.HeliosOS.getState();
        const expected = events.map((e) => e.id);
        const wrong = [];
        expected.forEach((id, i) => {
          if (curr.timelineSlots[i] !== id) wrong.push(i);
        });

        if (wrong.length === 0) {
          window.HeliosAudio.success();
          ui.wrongSlotIndices = [];
          ui.timelineFeedback = {
            type: 'ok',
            text: 'Chronology verified. Now click the two yellow proof cards (00:16 collapse and 00:17 photo) that disprove Viktor Hall’s 00:31 record.'
          };
          window.HeliosOS.updateState({ timelineSolved: true });
          renderCaseBoard(container);
        } else {
          window.HeliosAudio.error();
          window.HeliosOS.updateState({ wrongDeductions: (curr.wrongDeductions || 0) + 1 });
          ui.wrongSlotIndices = wrong;
          ui.timelineFeedback = {
            type: 'err',
            text: `${wrong.length} slot(s) are out of chronological sequence (highlighted in red). Compare the timestamps on each evidence card.`
          };
          renderCaseBoard(container);
        }
      });
    }

    // Step 3B: Chart.js delta selector
    container.querySelectorAll('[data-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.updateState({ deltaAnswer: btn.getAttribute('data-delta') });
        renderCaseBoard(container);
      });
    });

    // Step 3B: Final Verification Token Generation
    const signBtn = container.querySelector('#btn-sign-token');
    if (signBtn) {
      signBtn.addEventListener('click', () => {
        const curr = window.HeliosOS.getState();
        const hasBothLinks =
          curr.contradictionLinks.includes('ev_t3_photo') &&
          curr.contradictionLinks.includes('ev_t3_collapse');

        if (!hasBothLinks) {
          window.HeliosAudio.error();
          window.HeliosOS.updateState({ wrongDeductions: (curr.wrongDeductions || 0) + 1 });
          ui.timelineFeedback = {
            type: 'err',
            text: 'Link both the 00:16 collapse record and the 00:17 sleeper photograph to disprove Viktor’s 00:31 log.'
          };
          renderCaseBoard(container);
          return;
        }
        if (curr.deltaAnswer !== 'delta_passenger') {
          window.HeliosAudio.error();
          window.HeliosOS.updateState({ wrongDeductions: (curr.wrongDeductions || 0) + 1 });
          ui.timelineFeedback = {
            type: 'err',
            text: 'Incorrect entry. The record says Clara alighted at 00:00. Which changed line contradicts the evidence that she remained aboard?'
          };
          renderCaseBoard(container);
          return;
        }

        window.HeliosAudio.success();
        ui.timelineFeedback = null;
        window.HeliosOS.updateState({ contradictionVerified: true });
        
        renderCaseBoard(container);
        const banner = container.querySelector('#token-banner');
        if (banner && window.gsap && !window.HeliosOS.prefersReducedMotion()) {
          window.gsap.fromTo(banner, { scale: 0.96, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.28, ease: 'power2.out' });
        }
        window.HeliosOS.refreshAllOpenApps();
      });
    }

    const openTermBtn = container.querySelector('[data-open-term]');
    if (openTermBtn) {
      openTermBtn.addEventListener('click', () => {
        window.HeliosAudio.click();
        window.HeliosOS.openApp('terminal');
      });
    }

    const stepDiningBtn = container.querySelector('[data-step-dining]');
    if (stepDiningBtn) {
      stepDiningBtn.addEventListener('click', () => {
        if (window.stepBackToTrain) window.stepBackToTrain('dining');
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. TERMINAL (hsh v2.4 — ZERO BYPASS + HTML ESCAPING)
     ------------------------------------------------------------------------ */
  function renderTerminal(container) {
    const s = window.HeliosOS.getState();
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    if (!s.contradictionVerified) {
      container.innerHTML = `<article class="paper-doc"><p class="paper-kicker">SEALED · CAR 05</p><h3 class="paper-title">Original carbon sheet</h3><p>Complete the passenger record comparison and Timeline first.</p></article>`;
      return;
    }
    if (!train.foundOriginalLog) {
      container.innerHTML = `<article class="paper-doc"><p class="paper-kicker">CAR 05 · DINING CAR</p><h3 class="paper-title">A loose panel</h3><p>The original carbon sheet is hidden beneath the wooden sideboard at the far end of Car 05.</p><button class="btn-primary" data-step-dining="1" type="button">Walk to Dining Car</button></article>`;
      container.querySelector('[data-step-dining]')?.addEventListener('click',()=>window.stepBackToTrain && window.stepBackToTrain('dining'));
      return;
    }
    if (!s.vaultDecrypted) {
      container.innerHTML = `<article class="paper-doc"><p class="paper-kicker">RECOVERED · CAR 05</p><h3 class="paper-title">Original carbon sheet recovered</h3><p>The sheet was folded beneath the sideboard lining. The pencil pressure and signature match Chief Conductor Viktor Hall’s 00:31 clean copy.</p><button class="btn-primary" id="btn-open-original-log" type="button">Read the carbon sheet</button></article>`;
      container.querySelector('#btn-open-original-log')?.addEventListener('click',()=>{ window.HeliosAudio.paperRustle(); window.HeliosOS.updateState({vaultDecrypted:true,hiddenDirRevealed:true}); window.HeliosOS.refreshAllOpenApps(); renderTerminal(container); });
      return;
    }
    const logHTML = `<div class="handwritten-note"><p>23:48 — Clara Vale in Compartment 11, Seat 02. Nora Vale in Compartment 12.</p><p>00:00 — Halewick passed. No stop. Doors locked.</p><p>00:16 — Clara Vale collapsed in Compartment 11. Train continued. No stop ordered.</p><p>00:17 — Photograph taken inside Car 04. Clara still aboard.</p><p>00:31 — Chief Conductor Viktor Hall altered the official passenger record to “alighted 00:00”.</p><p>07:10 — Statement 14-B (Nora Vale): “I heard nothing.”</p></div>`;
    if (!train.foundNoraStatement) {
      container.innerHTML = `<article class="paper-doc original-log"><p class="paper-kicker">ORIGINAL CARBON SHEET · 25 DEC 2025</p><h3 class="paper-title">Car 04 — Passenger &amp; incident log</h3>${logHTML}<p>Your signed 2025 police statement is folded inside Seat 02’s desk drawer.</p><div class="paper-actions"><button class="btn-primary" data-step-compartment="1" type="button">Return to Seat 02 (open desk drawer)</button><button class="btn-paper-secondary" id="btn-open-decision" type="button">Skip to final decision</button></div></article>`;
      container.querySelector('[data-step-compartment]')?.addEventListener('click',()=>window.stepBackToTrain && window.stepBackToTrain('compartment'));
      container.querySelector('#btn-open-decision')?.addEventListener('click',()=>{ ui.mailView='dispatch'; window.HeliosOS.openApp('mail',{view:'dispatch'}); });
      return;
    }
    container.innerHTML = `<article class="paper-doc original-log"><p class="paper-kicker">ORIGINAL CARBON SHEET · 25 DEC 2025</p><h3 class="paper-title">Car 04 — Passenger &amp; incident log</h3>${logHTML}<p>The evidence is complete. One final photograph is waiting in Photos.</p><div class="paper-actions"><button class="btn-primary" id="btn-open-last-photo" type="button">View last photograph</button><button class="btn-paper-secondary" id="btn-open-decision" type="button">Make the final decision</button></div></article>`;
    container.querySelector('#btn-open-last-photo')?.addEventListener('click',()=>{ ui.selectedPhoto='photo_nora_platform'; window.HeliosOS.openApp('photos'); });
    container.querySelector('#btn-open-decision')?.addEventListener('click',()=>{ ui.mailView='dispatch'; window.HeliosOS.openApp('mail',{view:'dispatch'}); });
  }


  return {
    renderApp,
    refreshApp,
    resetUI
  };
})();
