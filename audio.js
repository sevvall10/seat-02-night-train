/* ==========================================================================
   USER_02 — Atmospheric Procedural Web Audio Engine
   Rain, rail rumble, wheel clack-clack, floor-synced footsteps, door creaks,
   locked-door mechanical rattle, distant metallic clank, and UI feedback.
   ========================================================================== */

window.HeliosAudio = (() => {
  let ctx = null;
  let enabled = true;

  // Ambient night rain + distant rail hum + moving train wheel clack
  let ambienceRunning = false;
  let ambienceMode = 'platform'; // 'platform' or 'train'
  let rainSource = null;
  let rainFilter = null;
  let rainGain = null;
  let railOsc = null;
  let railGain = null;
  let wheelTimer = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    if (!enabled) {
      if (ambienceRunning) stopStationAmbience(true);
    }
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(freq, duration = 0.08, type = 'sine', volume = 0.08, delay = 0) {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }


  // Quiet environmental cues used only during the opening sequence.
  // They are intentionally low-volume and short: no arcade-style stingers.
  function distantHorn() {
    if (!enabled) return;
    playTone(110, 1.05, 'sine', 0.026, 0);
    playTone(146.8, 0.82, 'sine', 0.018, 0.34);
  }

  function distantKnock() {
    if (!enabled) return;
    playTone(78, 0.11, 'triangle', 0.024, 0);
    playTone(59, 0.15, 'triangle', 0.018, 0.22);
  }

  function click() { playTone(760, 0.035, 'triangle', 0.045); }
  function key() { playTone(520 + Math.random() * 120, 0.025, 'square', 0.02); }
  function openWindow() {
    playTone(390, 0.07, 'sine', 0.05);
    playTone(580, 0.09, 'sine', 0.05, 0.04);
  }
  function boot() {
    playTone(261.6, 0.16, 'sine', 0.06, 0);
    playTone(329.6, 0.18, 'sine', 0.06, 0.1);
    playTone(523.2, 0.28, 'sine', 0.06, 0.2);
  }
  function error() {
    playTone(185, 0.12, 'sawtooth', 0.06, 0);
    playTone(145, 0.16, 'sawtooth', 0.06, 0.09);
  }
  function success() {
    playTone(523.2, 0.11, 'triangle', 0.07, 0);
    playTone(659.2, 0.12, 'triangle', 0.07, 0.08);
    playTone(783.9, 0.22, 'triangle', 0.07, 0.16);
  }
  function clue() {
    playTone(440, 0.1, 'sine', 0.06, 0);
    playTone(660, 0.18, 'sine', 0.06, 0.08);
  }

  function paperRustle() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const len = Math.floor(c.sampleRate * 0.14);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2100;
    filter.Q.value = 1.2;
    const g = c.createGain();
    g.gain.value = 0.08;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  function latchClick() {
    playTone(210, 0.045, 'triangle', 0.08, 0);
    playTone(980, 0.03, 'square', 0.03, 0.04);
  }

  function playFootstep(surface = 'carpet') {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const isStone = surface === 'stone';
    const len = Math.floor(c.sampleRate * (isStone ? 0.065 : 0.08));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (len * (isStone ? 0.22 : 0.34)));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = isStone ? 'bandpass' : 'lowpass';
    filter.frequency.value = isStone ? (1150 + Math.random() * 260) : (260 + Math.random() * 70);
    if (isStone) filter.Q.value = 1.4;
    const g = c.createGain();
    g.gain.value = isStone ? 0.055 : 0.068;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  function playDoorCreak() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.38);
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 4.5;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.038, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  function playLockedDoorRattle() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    // Short dry mechanical bolt + handle rattle (door locked while train is moving)
    [0, 0.09, 0.19].forEach((offset, idx) => {
      const at = c.currentTime + offset;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 1 ? 155 : 230, at);
      osc.frequency.exponentialRampToValueAtTime(85, at + 0.055);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.075, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(at);
      osc.stop(at + 0.07);
    });
  }

  function playDistantMetalClank() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const at = c.currentTime;
    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(142, at);
    osc.frequency.exponentialRampToValueAtTime(92, at + 0.42);
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 6.0;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.032, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.46);
    osc.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    osc.start(at);
    osc.stop(at + 0.48);
  }

  function playCorridorFootstepsStop() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    // Six slow, measured footsteps approaching in the corridor, stopping dead outside Compartment 11.
    const steps = [0.0, 0.62, 1.26, 1.88, 2.52, 3.16];
    steps.forEach((delay, idx) => {
      const vol = 0.035 + idx * 0.014;
      const len = Math.floor(c.sampleRate * 0.09);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 210 + idx * 18;
      const g = c.createGain();
      const at = c.currentTime + delay;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085);
      src.connect(lp);
      lp.connect(g);
      g.connect(c.destination);
      src.start(at);
      src.stop(at + 0.095);
    });
  }

  function playWheelClack() {
    if (!enabled || !ambienceRunning || ambienceMode !== 'train') return;
    const c = ensureContext();
    if (!c) return;
    // Rhythmic rail-joint double thump (da-dum ... da-dum)
    [0, 0.16, 0.56, 0.72].forEach((offset, i) => {
      const len = Math.floor(c.sampleRate * 0.07);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < len; j++) {
        data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (len * 0.22));
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 170;
      const g = c.createGain();
      const at = c.currentTime + offset;
      const peak = (i % 2 === 0) ? 0.028 : 0.021;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.068);
      src.connect(lp);
      lp.connect(g);
      g.connect(c.destination);
      src.start(at);
      src.stop(at + 0.075);
    });
  }

  function setAmbienceMode(nextMode) {
    ambienceMode = nextMode === 'train' ? 'train' : 'platform';
    if (!ctx || !ambienceRunning) return;
    const now = ctx.currentTime;
    if (rainFilter) rainFilter.frequency.setTargetAtTime(ambienceMode === 'train' ? 480 : 950, now, 0.35);
    if (rainGain) rainGain.gain.setTargetAtTime(ambienceMode === 'train' ? 0.024 : 0.045, now, 0.35);
    if (railGain) railGain.gain.setTargetAtTime(ambienceMode === 'train' ? 0.028 : 0.015, now, 0.35);
  }

  function startStationAmbience(modeName) {
    if (modeName) ambienceMode = modeName === 'train' ? 'train' : 'platform';
    if (!enabled) return;
    if (ambienceRunning) {
      setAmbienceMode(ambienceMode);
      return;
    }
    const c = ensureContext();
    if (!c) return;
    ambienceRunning = true;

    const bufferSize = c.sampleRate * 3;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.4;
    }

    rainSource = c.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    rainFilter = c.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = ambienceMode === 'train' ? 480 : 950;

    rainGain = c.createGain();
    rainGain.gain.setValueAtTime(0.0001, c.currentTime);
    rainGain.gain.exponentialRampToValueAtTime(ambienceMode === 'train' ? 0.024 : 0.045, c.currentTime + 0.8);

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(c.destination);
    rainSource.start();

    railOsc = c.createOscillator();
    railOsc.type = 'sine';
    railOsc.frequency.value = 58;
    railGain = c.createGain();
    railGain.gain.setValueAtTime(0.0001, c.currentTime);
    railGain.gain.exponentialRampToValueAtTime(ambienceMode === 'train' ? 0.028 : 0.015, c.currentTime + 1.0);
    railOsc.connect(railGain);
    railGain.connect(c.destination);
    railOsc.start();

    if (wheelTimer) clearInterval(wheelTimer);
    wheelTimer = setInterval(playWheelClack, 2350);
  }

  function stopStationAmbience(immediate = false) {
    if (wheelTimer) {
      clearInterval(wheelTimer);
      wheelTimer = null;
    }
    if (!ambienceRunning) return;
    ambienceRunning = false;

    const rSrc = rainSource;
    const oSrc = railOsc;
    const rGain = rainGain;
    const oGain = railGain;

    rainSource = null;
    rainFilter = null;
    rainGain = null;
    railOsc = null;
    railGain = null;

    if (!ctx || immediate) {
      [rSrc, oSrc].forEach((n) => {
        if (n) { try { n.stop(); } catch (_) {} }
      });
      return;
    }

    const now = ctx.currentTime;
    try {
      if (rGain) rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      if (oGain) oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        [rSrc, oSrc].forEach((n) => {
          if (n) { try { n.stop(); } catch (_) {} }
        });
      }, 500);
    } catch (_) {}
  }

  function stopSignal() {}

  return {
    ensureContext,
    setEnabled,
    isEnabled,
    click,
    distantHorn,
    distantKnock,
    key,
    openWindow,
    boot,
    error,
    success,
    clue,
    paperRustle,
    latchClick,
    playFootstep,
    playDoorCreak,
    playLockedDoorRattle,
    playDistantMetalClank,
    playCorridorFootstepsStop,
    setAmbienceMode,
    startStationAmbience,
    stopStationAmbience,
    stopSignal
  };
})();
