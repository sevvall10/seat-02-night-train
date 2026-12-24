/* ==========================================================================
   USER_02 — Night Train <-> HeliosOS Handoff, Global Controls & Event Wiring
   Always opens inside the Night Train Compartment (never directly on laptop).
   ========================================================================== */

(() => {
  const osShell = document.getElementById('os-shell');
  const btnBackToTrain = document.getElementById('btn-back-to-train');
  const btnHint = document.getElementById('btn-hint');
  const btnSound = document.getElementById('btn-sound');
  const btnReset = document.getElementById('btn-reset');
  const btnProgressPill = document.getElementById('btn-progress-pill');

  const hintModal = document.getElementById('hint-modal');
  const hintTitle = document.getElementById('hint-title');
  const hintBody = document.getElementById('hint-body');
  const btnCloseHint = document.getElementById('btn-close-hint');
  const btnHintOk = document.getElementById('btn-hint-ok');

  const endingOverlay = document.getElementById('ending-overlay');
  const sessionOpening = document.getElementById('session-opening');
  const btnOpenFieldRoll = document.getElementById('btn-open-field-roll');
  const btnTryAnother = document.getElementById('btn-try-another');
  const btnPlayAgain = document.getElementById('btn-play-again');

  function enterDesktop(isResume) {
    const s = window.HeliosOS.getState();
    startTensionClock();
    window.HeliosAudio.stopStationAmbience(false);
    window.HeliosAudio.setEnabled(s.soundEnabled);
    window.HeliosAudio.ensureContext();
    window.HeliosAudio.boot();

    osShell.classList.remove('hidden');
    osShell.setAttribute('aria-hidden', 'false');

    if (!isResume && !window.HeliosOS.hasSavedSession()) {
      window.HeliosOS.updateState({ started: true, startedAt: Date.now() });
    }

    window.HeliosOS.syncHUD();
    window.HeliosOS.renderDock();
    if (!isResume) {
      // Viktor’s first message appears before the evidence apps open.
      if (sessionOpening) sessionOpening.classList.remove('hidden');
    } else {
      window.HeliosOS.refreshAllOpenApps();
      const stage = window.HeliosOS.getActiveStage();
      if (stage && stage.app) window.HeliosOS.openApp(stage.app);
    }
  }


  function openFieldRoll() {
    if (sessionOpening) {
      sessionOpening.classList.add('session-opening-leave');
      window.setTimeout(() => {
        sessionOpening.classList.add('hidden');
        sessionOpening.classList.remove('session-opening-leave');
        window.HeliosOS.openApp('mail');
      }, 220);
    } else {
      window.HeliosOS.openApp('photos');
    }
  }

  if (btnOpenFieldRoll) {
    btnOpenFieldRoll.addEventListener('click', () => {
      window.HeliosAudio.click();
      openFieldRoll();
    });
  }

  function stepBackToTrain(sceneId) {
    window.HeliosAudio.click();
    window.HeliosAudio.stopSignal();
    const toastStack = document.getElementById('toast-stack');
    if (toastStack) toastStack.innerHTML = '';
    osShell.classList.add('hidden');
    osShell.setAttribute('aria-hidden', 'true');
    window.TrainWorld.show(sceneId || undefined);
  }

  window.stepBackToTrain = stepBackToTrain;

  // Always start inside the Night Train Compartment (never directly on laptop!)
  window.HeliosAudio.setEnabled(window.HeliosOS.getState().soundEnabled);
  window.TrainWorld.init({
    onUnlock: (isResume) => enterDesktop(isResume)
  });

  if (btnBackToTrain) {
    btnBackToTrain.addEventListener('click', () => stepBackToTrain('compartment'));
  }

  // Desktop icons launch apps
  document.querySelectorAll('.desktop-icon[data-app]').forEach((iconBtn) => {
    iconBtn.addEventListener('click', () => {
      window.HeliosOS.openApp(iconBtn.getAttribute('data-app'));
    });
  });

  btnProgressPill.addEventListener('click', () => {
    window.HeliosAudio.click();
    const stage = window.HeliosOS.getActiveStage();
    const s = window.HeliosOS.getState();
    if (stage.app === 'files') {
      window.HeliosOS.openApp('files', { folder: 'documents', fileId: s.photoAuditComplete && !s.diffTagged ? 'snapshot_diff' : undefined });
    } else if (stage.app === 'mail' && s.vaultDecrypted && s.taggedPhotoEvidence.includes('ev_nora_back')) {
      window.HeliosOS.openApp('mail', { view: 'dispatch' });
    } else { window.HeliosOS.openApp(stage.app); }
  });

  const btnObjectiveGo = document.getElementById('btn-objective-go');
  if (btnObjectiveGo) {
    btnObjectiveGo.addEventListener('click', () => {
      window.HeliosAudio.click();
      const targetApp = btnObjectiveGo.getAttribute('data-jump-app') || 'photos';
      const s = window.HeliosOS.getState();
      if (targetApp === 'mail' && s.vaultDecrypted && s.taggedPhotoEvidence.includes('ev_nora_back')) window.HeliosOS.openApp('mail', { view: 'dispatch' });
      else if (targetApp === 'files' && s.photoAuditComplete && !s.diffTagged) window.HeliosOS.openApp('files', { folder: 'documents', fileId: 'snapshot_diff' });
      else window.HeliosOS.openApp(targetApp);
    });
  }

  function openHint() {
    window.HeliosAudio.click();
    const hint = window.HeliosOS.getCurrentHint();
    hintTitle.textContent = hint.title;
    hintBody.textContent = hint.body;
    hintModal.classList.remove('hidden');
  }

  function closeHint() {
    window.HeliosAudio.click();
    hintModal.classList.add('hidden');
  }

  btnHint.addEventListener('click', openHint);
  btnCloseHint.addEventListener('click', closeHint);
  btnHintOk.addEventListener('click', closeHint);
  hintModal.addEventListener('click', (e) => {
    if (e.target === hintModal) closeHint();
  });

  btnSound.addEventListener('click', () => {
    const next = !window.HeliosOS.getState().soundEnabled;
    window.HeliosAudio.setEnabled(next);
    window.HeliosOS.updateState({ soundEnabled: next });
    window.TrainWorld.syncSoundButton();
    if (next) window.HeliosAudio.click();
  });

  btnReset.addEventListener('click', () => {
    window.HeliosAudio.click();
    if (window.confirm('Reset the entire Seat 02 investigation and return to the platform?')) {
      window.HeliosOS.resetState({ silent: true });
      window.TrainWorld.resetTrainState();
      resetTensionClock(false);
      stepBackToTrain('title');
    }
  });

  btnTryAnother.addEventListener('click', () => {
    window.HeliosAudio.click();
    endingOverlay.classList.add('hidden');
    window.HeliosOS.openApp('mail', { view: 'dispatch' });
  });

  btnPlayAgain.addEventListener('click', () => {
    window.HeliosAudio.click();
    window.HeliosOS.resetState({ silent: true });
    window.TrainWorld.resetTrainState();
    resetTensionClock(false);
    endingOverlay.classList.add('hidden');
    stepBackToTrain('title');
  });

  // Tension clock. Reaching zero changes the message, never ends or locks the run.
  const TENSION_STORAGE_KEY = 'seat02_tension_v1';
  const clockEl = document.getElementById('os-clock');
  const tensionEl = document.getElementById('wipe-status');
  function loadTensionClock() {
    try {
      const saved = JSON.parse(localStorage.getItem(TENSION_STORAGE_KEY) || 'null');
      if (saved && Number.isFinite(saved.simMinutes) && Number.isFinite(saved.secondsLeft)) {
        return {
          simMinutes: Math.max(0, Math.min(1439, saved.simMinutes)),
          secondsLeft: Math.max(0, Math.min(480, saved.secondsLeft)),
          started: Boolean(saved.started)
        };
      }
    } catch (_) {}
    return { simMinutes: 23 * 60 + 8, secondsLeft: 8 * 60, started: false };
  }
  let tension = loadTensionClock();
  let simMinutes = tension.simMinutes;
  let secondsLeft = tension.secondsLeft;
  let tensionStarted = tension.started;
  function saveTensionClock() {
    try {
      localStorage.setItem(TENSION_STORAGE_KEY, JSON.stringify({ simMinutes, secondsLeft, started: tensionStarted }));
    } catch (_) {}
  }
  function renderTensionClock() {
    if (clockEl) {
      const hh = String(Math.floor(simMinutes / 60)).padStart(2, '0');
      const mm = String(simMinutes % 60).padStart(2, '0');
      clockEl.textContent = `${hh}:${mm}`;
    }
    if (tensionEl) {
      const noraPhotoSeen = Boolean(
        window.HeliosOS && window.HeliosOS.getState().taggedPhotoEvidence.includes('ev_nora_back')
      );
      if (noraPhotoSeen) {
        tensionEl.textContent = 'Viktor is outside Seat 02';
      } else {
        tensionEl.textContent = secondsLeft > 0
          ? `Viktor’s next round · ${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
          : 'Viktor is nearby';
      }
    }
  }
  function resetTensionClock(start = false) {
    simMinutes = 23 * 60 + 8;
    secondsLeft = 8 * 60;
    tensionStarted = Boolean(start);
    saveTensionClock();
    renderTensionClock();
  }
  function startTensionClock() {
    if (tensionStarted) return;
    tensionStarted = true;
    saveTensionClock();
    renderTensionClock();
  }
  renderTensionClock();
  window.setInterval(() => {
    // The clock is dormant on the platform and during boarding. It starts only
    // when the laptop session opens, and zero changes the warning — never the run.
    if (!tensionStarted) return;
    if (secondsLeft > 0) {
      secondsLeft -= 1;
      if (secondsLeft > 0 && secondsLeft % 45 === 0) simMinutes = (simMinutes + 1) % (24 * 60);
      saveTensionClock();
    }
    renderTensionClock();
  }, 1000);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sessionOpening && !sessionOpening.classList.contains('hidden')) {
      openFieldRoll();
      return;
    }
    if (e.key === 'Escape' && !hintModal.classList.contains('hidden')) {
      closeHint();
    }
  });
})();
