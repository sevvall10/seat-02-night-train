/* ==========================================================================
   USER_02 — HeliosOS Window Manager, Persistent State & Stage Flow Tracker
   ========================================================================== */

window.HeliosOS = (() => {
  const STORAGE_KEY = 'seat02_state_v2';
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function defaultState() {
    return {
      started: false,
      startedAt: Date.now(),
      soundEnabled: true,
      readEmails: [],
      // Stage 1: Clara's camera roll
      taggedPhotoEvidence: [],   // Clara frames and final Nora platform image
      resolvedClaims: [],        // three Seat 02 photo claims
      photoAuditComplete: false,
      auditUnlocked: false,
      // Stage 2: passenger log comparison
      diffFlaggedRows: [],
      diffEntryAnswer: null,
      diffTagged: false,
      wrongDeductions: 0,
      // Stage 3: event sequence and original handwritten log
      timelineSlots: [null, null, null, null, null, null],
      timelineSolved: false,
      contradictionLinks: [],    // ['ev_t3_photo', 'ev_t3_collapse']
      deltaAnswer: null,
      contradictionVerified: false,
      // Finale: original log and three decisions
      hiddenDirRevealed: false,
      vaultDecrypted: false,
      unlockedEndings: [],
      terminalHistory: [
        { type: 'sys', text: 'NIGHTLINE LOCAL SESSION — USER_02' },
        { type: 'sys', text: 'Recovered passenger evidence. Offline.' }
      ]
    };
  }

  let state = loadState();
  let zCounter = 40;
  const openWindows = new Map();
  let activeAppId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function hasSavedSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.started);
    } catch (_) {
      return false;
    }
  }

  function resetState(options = {}) {
    const keepSound = state.soundEnabled;
    window.HeliosAudio.stopSignal();
    if (window.HeliosApps && window.HeliosApps.resetUI) {
      window.HeliosApps.resetUI();
    }

    state = defaultState();
    state.soundEnabled = keepSound;
    state.started = true;
    state.startedAt = Date.now();
    saveState();

    openWindows.forEach((win) => win.remove());
    openWindows.clear();
    activeAppId = null;

    const endingOverlay = document.getElementById('ending-overlay');
    if (endingOverlay) endingOverlay.classList.add('hidden');

    syncHUD();
    renderDock();

    if (!options.silent) {
      openApp('mail');
    }
  }

  function getState() {
    return state;
  }

  function updateState(patch) {
    state = { ...state, ...patch };
    saveState();
    syncHUD();
  }

  function getClueCount() {
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    let count = 0;
    if (train.foundPhoto0017 || state.photoAuditComplete) count++;
    if (state.diffTagged) count++;
    if (state.contradictionVerified) count++;
    if (train.foundOriginalLog || state.vaultDecrypted) count++;
    if (train.foundNoraStatement) count++;
    return count;
  }

  function getActiveStage() {
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    if (!state.photoAuditComplete) return { tag: 'Camera Roll', text: 'Inspect the 00:17 photograph against the midnight Halewick entry.', app: 'photos' };
    if (!state.diffTagged) return { tag: 'Passenger Records', text: 'Compare the carbon sheet with the official passenger record (clean copy).', app: 'files' };
    if (!state.contradictionVerified) return { tag: 'Timeline', text: 'Reconstruct the night and link what makes the Halewick record impossible.', app: 'caseboard' };
    if (!train.foundOriginalLog) return { tag: 'Dining Car', text: 'Search Car 05 for the original carbon sheet.', app: 'mail' };
    if (!state.vaultDecrypted) return { tag: 'Original Log', text: 'Review the original carbon sheet.', app: 'terminal' };
    if (!train.foundNoraStatement) return { tag: 'Seat 02', text: 'Check the desk drawer in Compartment 11.', app: 'terminal' };
    if (!state.taggedPhotoEvidence.includes('ev_nora_back')) return { tag: 'Camera Roll', text: 'One more photograph is unlocked in Photos.', app: 'photos' };
    return { tag: 'Final Decision', text: 'Decide what happens to the evidence.', app: 'mail' };
  }

  function getCurrentHint() {
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    if (!state.photoAuditComplete) return { title: 'Camera roll', body: 'The official log says Clara left at midnight. The 00:17 frame puts someone inside the sleeper carriage after that time.' };
    if (!state.diffTagged) return { title: 'Passenger logs', body: 'Place Elias’s handwritten duplicate beside the copy closed by Viktor. Three entries do not agree.' };
    if (!state.timelineSolved) return { title: 'Timeline', body: 'Arrange the six events in order: boarding, Halewick, collapse, the 00:17 frame, Viktor’s edit, and Nora’s morning statement.' };
    if (!state.contradictionVerified) return { title: 'What disproves the log?', body: 'Link the 00:16 collapse record and the 00:17 sleeper photograph to Viktor’s 00:31 alteration.' };
    if (!train.foundOriginalLog) return { title: 'Dining-car sideboard', body: 'Look for a loose lining on the wooden sideboard in Car 05. The original page is hidden beneath it.' };
    if (!state.vaultDecrypted) return { title: 'Original log', body: 'The recovered handwritten page is now available in Original Log.' };
    if (!train.foundNoraStatement) return { title: 'Nora’s statement', body: 'Return to Seat 02 and open the desk drawer.' };
    if (!state.taggedPhotoEvidence.includes('ev_nora_back')) return { title: 'Last photograph', body: 'Open the final frame in Photos.' };
    return { title: 'Final decision', body: 'The evidence is complete. Choose where the original log goes.' };
  }

  function showViktorAlert(timeStr, text) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    stack.innerHTML = '';
    const el = document.createElement('div');
    el.style.cssText = 'background:#0c0f14; border:1px solid #8c3d3d; border-left:3px solid #d93829; padding:12px 16px; color:#eef1f6; max-width:380px; font-size:13px;';
    el.innerHTML = `<div style="font-size:10px; letter-spacing:0.12em; color:#a1acbd; margin-bottom:4px;">VIKTOR HALL · ${timeStr}</div><div>${text}</div>`;
    stack.appendChild(el);
    window.setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 5200);
  }

  function toast() {
    // Seat 02 uses environmental and in-app feedback; generic "clue found" popups stay disabled.
  }

  function syncHUD() {
    const clues = getClueCount();
    const label = document.getElementById('progress-label');
    const dot = document.getElementById('progress-dot');
    const stage = getActiveStage();
    // Show the current stage, not a zero-based completion count that can look broken
    // while all photo claims are confirmed but the protected archive is still locked.
    if (label) label.textContent = `Clues: ${clues} / 5`;
    if (dot) dot.classList.toggle('complete', clues === 5);

    // Sync active objective bar
    const objTag = document.getElementById('objective-tag');
    const objText = document.getElementById('objective-text');
    const objBtn = document.getElementById('btn-objective-go');
    if (objTag) objTag.textContent = stage.tag;
    if (objText) objText.textContent = stage.text;
    if (objBtn) objBtn.setAttribute('data-jump-app', stage.app);

    // Mail unread badge
    const unreadCount = window.USER02_DATA.emails.filter(
      (m) => m.unreadDefault && !state.readEmails.includes(m.id)
    ).length;
    const mailBadge = document.getElementById('badge-mail');
    if (mailBadge) {
      if (state.vaultDecrypted) {
        mailBadge.textContent = '!';
        mailBadge.classList.remove('hidden');
      } else if (unreadCount > 0) {
        mailBadge.textContent = String(unreadCount);
        mailBadge.classList.remove('hidden');
      } else {
        mailBadge.classList.add('hidden');
      }
    }

    // Photos badge until photo forensic audit is complete
    const photosBadge = document.getElementById('badge-photos');
    if (photosBadge) {
      const rem = Math.max(0, window.USER02_DATA.photoClaims.length - state.resolvedClaims.length);
      if (rem > 0) {
        photosBadge.textContent = String(rem);
        photosBadge.classList.remove('hidden');
      } else {
        photosBadge.classList.add('hidden');
      }
    }

    // Records badge appears when the passenger copies are ready to compare
    const filesBadge = document.getElementById('badge-files');
    if (filesBadge) {
      const needsFiles = state.photoAuditComplete && !state.diffTagged;
      filesBadge.classList.toggle('hidden', !needsFiles);
    }

    // Timeline badge appears after the passenger-log comparison
    const cbBadge = document.getElementById('badge-caseboard');
    if (cbBadge) {
      cbBadge.classList.toggle('hidden', !(state.photoAuditComplete && state.diffTagged && !state.contradictionVerified));
    }

    // Reveal investigative apps progressively so the laptop does not spoil evidence before discovery
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    const appVisibility = {
      mail: true,
      photos: true,
      files: true,
      caseboard: state.photoAuditComplete && state.diffTagged,
      terminal: Boolean(state.contradictionVerified || train.foundOriginalLog || state.hiddenDirRevealed || state.vaultDecrypted),
      briefing: false
    };
    Object.entries(appVisibility).forEach(([appId, visible]) => {
      document.querySelectorAll(`.desktop-icon[data-app="${appId}"]`).forEach((button) => {
        button.classList.toggle('hidden', !visible);
      });
    });

    // Desktop telemetry widget (kept in the DOM for state compatibility, hidden in the quiet desktop layout).
    const vaultEl = document.getElementById('widget-vault-state');
    if (vaultEl) {
      vaultEl.textContent = state.vaultDecrypted ? 'Recovered' : state.hiddenDirRevealed ? 'Unsealed' : 'Sealed';
      vaultEl.className = `widget-val ${state.vaultDecrypted ? 'text-emerald' : 'text-amber'}`;
    }

    const endingsEl = document.getElementById('widget-endings-count');
    if (endingsEl) {
      endingsEl.textContent = `${state.unlockedEndings.length} / 3`;
    }

    const soundLabel = document.getElementById('sound-label');
    const soundBtn = document.getElementById('btn-sound');
    if (soundLabel) soundLabel.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Off';
    if (soundBtn) soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  }

  function renderDock() {
    const dock = document.getElementById('dock-items');
    if (!dock) return;
    const train = window.TrainWorld && window.TrainWorld.getTrainState ? window.TrainWorld.getTrainState() : {};
    // Always show clean 1-click investigation tabs in the bottom bar so the player never has to close windows
    const availableApps = ['mail', 'photos', 'files'];
    if (state.photoAuditComplete && state.diffTagged) availableApps.push('caseboard');
    if (state.contradictionVerified || train.foundOriginalLog || state.hiddenDirRevealed || state.vaultDecrypted) availableApps.push('terminal');
    dock.innerHTML = availableApps
      .map((id) => {
        const meta = window.USER02_DATA.apps[id];
        if (!meta) return '';
        const isOpen = openWindows.has(id);
        const isActive = activeAppId === id && isOpen && !openWindows.get(id).classList.contains('minimized');
        return `
          <button class="dock-btn ${isOpen ? 'open' : ''} ${isActive ? 'active' : ''}" data-dock-app="${id}" type="button">
            <span class="dock-indicator" aria-hidden="true"></span>
            <span>${meta.dockLabel}</span>
          </button>
        `;
      })
      .join('');

    dock.querySelectorAll('[data-dock-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-dock-app');
        window.HeliosAudio.click();
        if (openWindows.has(id)) {
          const win = openWindows.get(id);
          win.classList.remove('minimized');
          focusWindow(id);
        } else {
          openApp(id);
        }
      });
    });
  }

  function focusWindow(appId) {
    openWindows.forEach((win, id) => {
      win.classList.toggle('active', id === appId);
    });
    const target = openWindows.get(appId);
    if (target) {
      zCounter += 1;
      target.style.zIndex = String(zCounter);
      activeAppId = appId;
    }
    renderDock();
  }

  function minimizeWindow(appId) {
    const win = openWindows.get(appId);
    if (!win) return;
    win.classList.add('minimized');
    win.classList.remove('active');
    if (activeAppId === appId) activeAppId = null;
    renderDock();
  }

  function closeWindow(appId) {
    const win = openWindows.get(appId);
    if (!win) return;
    if (appId === 'audio') {
      window.HeliosAudio.stopSignal();
    }
    openWindows.delete(appId);
    if (activeAppId === appId) activeAppId = null;
    renderDock();
    if (openWindows.size === 0) {
      const desktop = document.getElementById('desktop');
      const shell = document.getElementById('os-shell');
      if (desktop) desktop.classList.remove('app-open');
      if (shell) shell.classList.remove('app-focused');
    }

    if (window.gsap && !prefersReducedMotion()) {
      window.gsap.to(win, {
        opacity: 0,
        scale: 0.96,
        y: 8,
        duration: 0.16,
        ease: 'power1.in',
        onComplete: () => win.remove()
      });
    } else {
      win.remove();
    }
  }

  function makeDraggable(win, handle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handle.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 768) return;
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = win.offsetLeft;
      origTop = win.offsetTop;
      handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const desktop = document.getElementById('desktop');
      const maxX = Math.max(8, desktop.clientWidth - win.offsetWidth - 8);
      const maxY = Math.max(8, desktop.clientHeight - win.offsetHeight - 8);
      const nextX = Math.min(maxX, Math.max(8, origLeft + (e.clientX - startX)));
      const nextY = Math.min(maxY, Math.max(8, origTop + (e.clientY - startY)));
      win.style.left = `${nextX}px`;
      win.style.top = `${nextY}px`;
    });

    handle.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
    });
  }

  function openApp(appId, options = {}) {
    const meta = window.USER02_DATA.apps[appId];
    if (!meta) return;

    const layer = document.getElementById('window-layer');
    const desktop = document.getElementById('desktop');
    const shell = document.getElementById('os-shell');

    // HeliosOS behaves like a single investigative workstation, not a pile of
    // overlapping desktop windows. Close the previous app before showing the next.
    for (const [otherId, otherWin] of [...openWindows.entries()]) {
      if (otherId === appId) continue;
      if (otherId === 'audio') window.HeliosAudio.stopSignal();
      openWindows.delete(otherId);
      otherWin.remove();
    }
    if (desktop) desktop.classList.add('app-open');
    if (shell) shell.classList.add('app-focused');

    if (openWindows.has(appId)) {
      const existing = openWindows.get(appId);
      existing.classList.remove('minimized');
      focusWindow(appId);
      if (window.HeliosApps && window.HeliosApps.refreshApp) {
        window.HeliosApps.refreshApp(appId, existing.querySelector('.window-body'), options);
      }
      return;
    }

    window.HeliosAudio.openWindow();
    const win = document.createElement('section');
    win.className = 'os-window workspace-window';
    win.dataset.app = appId;
    win.setAttribute('role', 'region');
    win.setAttribute('aria-label', meta.title);

    // One app fills the laptop workspace: no floating windows or overlap.
    const width = Math.max(320, desktop.clientWidth - 32);
    const height = Math.max(300, desktop.clientHeight - 28);
    win.style.width = `${width}px`;
    win.style.height = `${height}px`;
    win.style.left = '16px';
    win.style.top = '14px';

    win.innerHTML = `
      <header class="window-header">
        <div class="window-title-group">
          <span class="window-led" aria-hidden="true"></span>
          <span class="window-title">${meta.title}</span>
        </div>
        <div class="window-controls">
          <button class="window-ctrl window-ctrl-min" type="button" aria-label="Minimize window">–</button>
          <button class="window-ctrl window-ctrl-close" type="button" aria-label="Close window">×</button>
        </div>
      </header>
      <div class="window-body"></div>
    `;

    win.addEventListener('pointerdown', () => focusWindow(appId));
    win.querySelector('.window-ctrl-min').addEventListener('click', (e) => {
      e.stopPropagation();
      window.HeliosAudio.click();
      minimizeWindow(appId);
    });
    win.querySelector('.window-ctrl-close').addEventListener('click', (e) => {
      e.stopPropagation();
      window.HeliosAudio.click();
      closeWindow(appId);
    });

    // Full-workspace app windows stay fixed; there is no draggable floating UI.
    layer.appendChild(win);
    openWindows.set(appId, win);

    if (window.HeliosApps && window.HeliosApps.renderApp) {
      window.HeliosApps.renderApp(appId, win.querySelector('.window-body'), options);
    }

    focusWindow(appId);
  }

  function refreshAllOpenApps() {
    openWindows.forEach((win, appId) => {
      if (window.HeliosApps && window.HeliosApps.refreshApp) {
        window.HeliosApps.refreshApp(appId, win.querySelector('.window-body'));
      }
    });
  }

  function isWindowMinimized(appId) {
    const win = openWindows.get(appId);
    return !win || win.classList.contains('minimized');
  }

  function showEnding(choiceKey) {
    const ending = window.USER02_DATA.endings[choiceKey];
    if (!ending) return;
    window.HeliosAudio.stopSignal();
    window.HeliosAudio.success();
    if (!state.unlockedEndings.includes(choiceKey)) updateState({ unlockedEndings: [...state.unlockedEndings, choiceKey] });
    const dossierRows = [
      { label: 'Clara aboard after midnight', ok: state.photoAuditComplete },
      { label: 'Passenger log alteration identified', ok: state.diffTagged },
      { label: 'Events reconstructed', ok: state.contradictionVerified },
      { label: 'Original handwritten log opened', ok: state.vaultDecrypted },
      { label: 'Nora’s last platform image recovered', ok: state.taggedPhotoEvidence.includes('ev_nora_back') }
    ];
    const dossierHTML = `<div class="ending-dossier"><div class="ending-dossier-title">Evidence record</div><ul class="ending-dossier-list">${dossierRows.map((r)=>`<li class="${r.ok?'dossier-ok':'dossier-miss'}"><span>${r.ok?'Verified':'Missing'}</span> ${r.label}</li>`).join('')}</ul></div>`;
    const visualHTML = ending.visualType === 'photo' && ending.visualSrc
      ? `<figure class="ending-visual" style="margin:12px 0 14px; border:1px solid rgba(255,255,255,0.14); background:#090c10;">
           <img src="${ending.visualSrc}" alt="${ending.title}" style="display:block; width:100%; max-height:190px; object-fit:cover; filter:${choiceKey === 'journalist' ? 'grayscale(0.75) contrast(1.18)' : 'contrast(1.08) saturate(0.74)'};" />
           <figcaption style="padding:7px 10px; font-size:11px; color:#a1acbd; border-top:1px solid rgba(255,255,255,0.08);">${ending.visualCaption}</figcaption>
         </figure>`
      : `<div class="ending-visual ending-visual-delete" style="margin:12px 0 14px; padding:16px 14px; border:1px solid rgba(224,79,95,0.38); background:#090b0f;">
           <div style="font-size:10px; letter-spacing:0.12em; color:#8f9aa9; margin-bottom:6px;">${ending.visualCaption}</div>
           <div style="font-size:16px; color:#eef1f6; font-weight:600;">${ending.finalLine}</div>
         </div>`;
    const finalQuoteHTML = ending.visualType === 'photo' && ending.finalLine
      ? `<p style="margin:10px 0 12px; padding-left:12px; border-left:2px solid #e6a23c; color:#f2eadc; font-style:italic;">${ending.finalLine}</p>`
      : '';
    const overlay = document.getElementById('ending-overlay');
    document.getElementById('ending-code').textContent = ending.code;
    document.getElementById('ending-tag').textContent = ending.tag;
    document.getElementById('ending-title').textContent = ending.title;
    document.getElementById('ending-headline').textContent = ending.headline;
    document.getElementById('ending-story').innerHTML = visualHTML + ending.paragraphs.map((p)=>`<p>${p}</p>`).join('') + finalQuoteHTML + dossierHTML;
    const elapsedSec = Math.max(1, Math.floor((Date.now() - state.startedAt) / 1000));
    document.getElementById('stat-time').textContent = `${String(Math.floor(elapsedSec/60)).padStart(2,'0')}:${String(elapsedSec%60).padStart(2,'0')}`;
    document.getElementById('stat-clues').textContent = `${getClueCount()} / 5`;
    document.getElementById('stat-endings').textContent = `${state.unlockedEndings.length} / 3`;
    overlay.classList.remove('hidden');
  }

  return {
    getState,
    updateState,
    hasSavedSession,
    resetState,
    getClueCount,
    getActiveStage,
    getCurrentHint,
    toast,
    showViktorAlert,
    syncHUD,
    renderDock,
    openApp,
    focusWindow,
    closeWindow,
    refreshAllOpenApps,
    isWindowMinimized,
    showEnding,
    prefersReducedMotion
  };
})();
