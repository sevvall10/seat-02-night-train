/* ==========================================================================
   SEAT 02 — First-Person Night Train Mystery
   Flow:
     1. Title screen: Live 3D rainy platform & waiting dark-green sleeper carriage
     2. Short 3rd-person boarding cinematic (back-facing protagonist stepping into Car 04)
     3. Seamless handoff to 1st-person exploration inside Car 04 Corridor (WASD + Mouse + E)
     4. Animated sliding door into Compartment 11 (starts slightly ajar spilling warm light)
     5. Physical 3D belongings (torn dated ticket, coat, handwritten note, open laptop)
     6. Optional laptop hardware inspection, then date-based login
     7. Press E on the display -> USER_02 login (241225) -> existing HeliosOS investigation
   ========================================================================== */

window.TrainWorld = (() => {
  const TRAIN_STORAGE_KEY = 'seat02_train_state_v2';
  const LAPTOP_PASSWORD = '241225'; // Clara's torn ticket date: 24 Dec 2025 (DDMMYY)

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let onUnlockLaptop = null;
  let trainState = loadTrainState();

  // Mode: title, player-controlled platform, train exploration, laptop inspection, or hidden
  let mode = 'title';
  let animFrameId = null;
  let clock = null;
  let elapsed = 0;

  // Three.js core
  let renderer, scene, camera;
  let rainShaderMats = [];
  let rainDropMesh = null;
  let dustMotesMesh = null;
  let teaSteamMesh = null;
  let compTeaSteamMesh = null;
  let flickerLight = null;
  let compLight = null;
  let laptopScreenMesh = null;
  let laptopLight = null;
  let laptopRecorderLed = null;
  let platformLamp = null;
  let outerDoorGroup = null;
  let outerDoorHandleMesh = null;
  let outerDoorTarget = -Math.PI;
  let outerDoorClosingSoundPending = false;
  let outerDoorRattleUntil = 0;
  let laptopLidPivot = null;
  let boardedAt = 0;
  let distantMetalPlayed = false;
  let platformColliders = [];
  let trainColliders = [];
  let nextRareFlickerAt = 16;
  let corridorFlickerUntil = 0;
  let compFlickerUntil = 0;

  // Dynamic animated 3D props & CC0 rigged protagonist
  let protagonist = null;
  let characterMixer = null;
  let idleAction = null;
  let walkAction = null;
  let activeAnimName = 'idle';
  let lastWalkPhase = 0;
  let characterYaw = Math.PI / 2;
  let camCurrentDist = 1.25;
  let pendingScare = null;
  let door11Group = null;
  let door11Open = false;
  let door11Slide = 0.26; // starts slightly ajar spilling warm light onto corridor carpet
  let door11Target = 0.26;
  let door12Group = null;
  let viktorShadowGroup = null;
  let viktorShadowDismissed = false;
  let diningDoorGroup = null;
  let diningDoorLeaf = null;
  let diningDoorOpen = false;
  let diningDoorTarget = 0;
  let diningDoorCollider = null;
  let drawer11Group = null;
  let drawer11Slide = 0;
  let drawer11Target = 0;

  // Player state
  const EYE_HEIGHT = 1.62;
  const PLAYER_RADIUS = 0.24;
  const MOVE_SPEED = 2.25;
  const BASE_WALK_SPEED = 2.15;
  const player = {
    x: 0.0,
    z: -0.35,
    yaw: 0.0,      // 0 = looking straight down -Z corridor
    pitch: -0.04,
    bobPhase: 0,
    hasMoved: false
  };

  // Input state
  const keys = { w: false, a: false, s: false, d: false, left: false, right: false };
  let isPointerLocked = false;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  // Raycast interaction
  const raycaster = new THREE.Raycaster();
  const centerNDC = new THREE.Vector2(0, 0);
  const interactables = []; // { mesh, id, getLabel, distance, onInteract }
  let currentTarget = null;

  // Static & dynamic AABB colliders: { minX, maxX, minZ, maxZ, id? }
  const colliders = [];
  let door11Collider = null;
  let entryDoorCollider = null;

  // DOM refs
  const els = {};

  function defaultTrainState() {
    return {
      currentScene: 'title',
      enteredTrain: false,
      visitedCompartment: false,
      foundTicket: false,
      ticketChecked: false,
      foundCoat: false,
      foundNote: false,
      foundCorridorLog: false,
      foundCorridorSlip: false,
      foundPhoto0017: false,
      foundDiningCoaster: false,
      foundDiningPin: false,
      foundOriginalLog: false,
      foundNoraStatement: false,
      inspectedRecorder: false,
      inspectedAssetTag: false,
      inspectedTrackpad: false,
      laptopUnlocked: false,
      scare1Done: false,
      scare2Done: false,
      scare3Done: false
    };
  }

  function loadTrainState() {
    try {
      const raw = localStorage.getItem(TRAIN_STORAGE_KEY);
      if (!raw) return defaultTrainState();
      return { ...defaultTrainState(), ...JSON.parse(raw) };
    } catch (_) {
      return defaultTrainState();
    }
  }

  function saveTrainState() {
    try {
      localStorage.setItem(TRAIN_STORAGE_KEY, JSON.stringify(trainState));
    } catch (_) {}
  }

  function getTrainState() {
    return { ...trainState };
  }

  // Shared progression check used by real gameplay, laptop lid animation, and debug checks:
  // requires Elias's corridor note AND a Seat 02 clue (coat pocket or Seat 02 pocket note).
  function canAccessLaptop() {
    return Boolean(
      trainState.laptopUnlocked ||
      (trainState.foundCorridorSlip && (trainState.foundCoat || trainState.foundNote))
    );
  }

  function cacheElements() {
    els.stage = document.getElementById('train-stage');
    els.canvasWrap = document.getElementById('train-canvas-wrap');
    els.cinemaLayer = document.getElementById('train-cinema-layer');
    els.cinemaImg = document.getElementById('train-cinema-img');
    els.fade = document.getElementById('train-fade');
    els.titleLayer = document.getElementById('train-title-layer');
    els.btnBegin = document.getElementById('btn-begin');
    els.btnTitleContinue = document.getElementById('btn-title-continue');
    els.btnTitleSound = document.getElementById('btn-title-sound');
    els.boardingSub = document.getElementById('train-boarding-sub');
    els.boardingText = document.getElementById('boarding-caption-text');
    els.topbar = document.getElementById('train-topbar');
    els.sceneTitle = document.getElementById('train-scene-title');
    els.sceneTime = document.getElementById('train-time');
    els.btnSound = document.getElementById('btn-train-sound');
    els.btnResume = document.getElementById('btn-train-resume');
    els.reticle = document.getElementById('fp-reticle');
    els.dot = document.getElementById('fp-dot');
    els.prompt = document.getElementById('fp-prompt');
    els.controlsHint = document.getElementById('fp-controls-hint');
    els.scrim = document.getElementById('train-inspect-scrim');
    els.inspectTitle = document.getElementById('inspect-title');
    els.inspectBody = document.getElementById('inspect-body');
    els.btnCloseInspect = document.getElementById('btn-inspect-close');
  }

  function syncSoundButton() {
    const enabled = window.HeliosOS.getState().soundEnabled;
    const text = enabled ? 'Sound: On' : 'Sound: Off';
    [els.btnSound, els.btnTitleSound].forEach((b) => {
      if (b) {
        b.textContent = text;
        b.setAttribute('aria-pressed', String(enabled));
      }
    });
  }

  function syncResumeButton() {
    const canResumeLaptop = trainState.laptopUnlocked || window.HeliosOS.hasSavedSession();
    if (els.btnResume) els.btnResume.classList.toggle('hidden', !canResumeLaptop);
    if (els.btnTitleContinue) {
      els.btnTitleContinue.classList.toggle('hidden', !(trainState.enteredTrain || canResumeLaptop));
    }
    if (laptopScreenMesh && window.TrainMaterials3D) {
      laptopScreenMesh.material = window.TrainMaterials3D.createLaptopScreenMaterial(trainState.laptopUnlocked);
    }
  }

  function addBoxCollider(minX, maxX, minZ, maxZ, tag) {
    const c = { minX, maxX, minZ, maxZ, active: true, tag: tag || '' };
    colliders.push(c);
    return c;
  }

  function registerInteractable(mesh, opts) {
    mesh.userData.interactId = opts.id;
    interactables.push({
      mesh,
      id: opts.id,
      getLabel: opts.getLabel,
      distance: typeof opts.distance === 'function' ? opts.distance : () => (opts.distance || 2.35),
      onInteract: opts.onInteract
    });
  }

  /* ========================================================================
     BUILD 3D NIGHT EXPRESS WORLD (PLATFORM + CORRIDOR + COMPARTMENT 11)
     ======================================================================== */
  function buildWorld() {
    const M = window.TrainMaterials3D;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1017');
    scene.fog = new THREE.FogExp2('#0c1118', 0.036);

    camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.08, 60);
    camera.rotation.order = 'YXZ';

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.24;
    }
    if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }

    els.canvasWrap.innerHTML = '';
    els.canvasWrap.appendChild(renderer.domElement);

    // Cool rainy night sky ambient + warm ground bounce (keeps night atmosphere without crushing to black)
    const hemi = new THREE.HemisphereLight('#6b829c', '#221e1a', 0.42);
    scene.add(hemi);

    // Reusable tactile PBR materials
    const matWalnut = M.createWalnut(1, 1);
    const matWalnutWide = M.createWalnut(3, 1);
    const matWallpaper = M.createWallpaper(2, 1);
    const matWallpaperLong = M.createWallpaper(6, 1);
    const matCarpetCorridor = M.createCarpet(1, 7, true);
    const matCarpetComp = M.createCarpet(1.5, 2, false);
    const matLeather = M.createLeather();
    const matCurtain = M.createCurtainVelvet();
    const matWetStone = M.createWetStone(3, 9);
    const matBrass = new THREE.MeshStandardMaterial({ color: '#8f723e', roughness: 0.36, metalness: 0.76 });
    const matDarkMetal = new THREE.MeshStandardMaterial({ color: '#181b21', roughness: 0.52, metalness: 0.65 });
    const matCarriageGreen = M.createCarriageSteel ? M.createCarriageSteel(4, 1) : new THREE.MeshStandardMaterial({ color: '#0c1814', roughness: 0.48, metalness: 0.38 });
    const matCreamCeil = new THREE.MeshStandardMaterial({ color: '#9c8f7a', roughness: 0.88, metalness: 0.02 });
    const matBaize = M.createBaizeFelt();
    const matCoat = new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.94, metalness: 0.02 });
    const matPaper = new THREE.MeshStandardMaterial({ color: '#d9d0bc', roughness: 0.9, metalness: 0.0 });
    const matDomeGlass = new THREE.MeshStandardMaterial({
      color: '#e6d6b0',
      emissive: '#855c24',
      emissiveIntensity: 0.55,
      roughness: 0.38,
      transparent: true,
      opacity: 0.88
    });
    const matDoorGlass = new THREE.MeshStandardMaterial({
      color: '#17130e',
      emissive: '#30200d',
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78
    });

    function addMesh(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = false, recv = true) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = cast;
      m.receiveShadow = recv;
      scene.add(m);
      return m;
    }

    /* ----------------------------------------------------------------------
       A. RAINY RAILWAY PLATFORM EXTERIOR (Title & Playable Platform)
       ---------------------------------------------------------------------- */
    // Wet stone platform deck (x: -6.28 to -0.88, z: -12.0 to +4.2)
    addMesh(new THREE.BoxGeometry(5.4, 0.2, 16.2), matWetStone, -3.58, -0.1, -3.9, 0, 0, 0, false, true);
    // Steel canopy pillars along platform edge (exact colliders added below)
    const platformPillarZs = [2.5, -1.5, -5.5, -9.5];
    platformPillarZs.forEach((pz) => {
      addMesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), matDarkMetal, -5.2, 2.0, pz, 0, 0, 0, true, true);
      addMesh(new THREE.BoxGeometry(4.8, 0.14, 0.16), matDarkMetal, -3.1, 3.7, pz, 0, 0, 0, false, false);
    });
    // Platform overhead canopy roof
    addMesh(new THREE.BoxGeometry(5.8, 0.12, 16.4), matDarkMetal, -3.4, 3.82, -3.9, 0, 0, 0, false, false);
    // Realistic station canopy sodium lamps (broad soft pools, no fake geometric cones)
    [2.2, -1.8, -6.2, -10.4].forEach((lz, idx) => {
      const lamp = new THREE.PointLight('#b4cbe0', 1.55, 11.5, 1.55);
      lamp.position.set(-3.1, 3.35, lz);
      if (idx === 0) {
        lamp.castShadow = true;
        lamp.shadow.mapSize.width = 512;
        lamp.shadow.mapSize.height = 512;
      }
      scene.add(lamp);
      if (lz === -1.8) platformLamp = lamp;
      addMesh(new THREE.BoxGeometry(0.18, 0.06, 0.62), new THREE.MeshBasicMaterial({ color: '#dce8f2' }), -3.1, 3.56, lz);
    });
    // Soft fill light near the ticket bench & departure board so platform details are clearly legible
    const benchFill = new THREE.PointLight('#c8d4df', 0.85, 6.2, 1.7);
    benchFill.position.set(-2.35, 2.25, 2.35);
    scene.add(benchFill);
    // Dark iron station back railing along west platform edge + textured concrete retaining wall
    addMesh(new THREE.BoxGeometry(0.14, 2.6, 16.2), new THREE.MeshStandardMaterial({ color: '#1b1f25', roughness: 0.92 }), -6.32, 1.25, -3.9);
    addMesh(new THREE.BoxGeometry(0.06, 0.06, 16.0), matDarkMetal, -6.20, 1.05, -3.9);
    addMesh(new THREE.BoxGeometry(0.06, 0.05, 16.0), matDarkMetal, -6.20, 0.55, -3.9);
    for (let rz = 3.8; rz >= -11.6; rz -= 1.55) {
      addMesh(new THREE.BoxGeometry(0.06, 1.12, 0.06), matDarkMetal, -6.20, 0.56, rz);
    }
    // Warm amber light pouring out of Car 04 open doorway onto wet platform stone
    const doorSpillLight = new THREE.PointLight('#f0a858', 1.9, 6.5, 1.6);
    doorSpillLight.position.set(-1.35, 1.65, 0.52);
    scene.add(doorSpillLight);
    // Warm interior glow behind Car 04 exterior windows so the waiting train feels alive
    [-1.6, -4.3, -7.0].forEach((wz) => {
      const winGlow = new THREE.PointLight('#e69c4c', 0.72, 3.4, 1.8);
      winGlow.position.set(-1.15, 1.48, wz);
      scene.add(winGlow);
    });
    // Brass gold trim belt along dark-green vintage carriage exterior (split cleanly around open doorway)
    addMesh(new THREE.BoxGeometry(0.10, 0.035, 12.6), matBrass, -0.92, 0.94, -6.35);
    addMesh(new THREE.BoxGeometry(0.10, 0.035, 3.12), matBrass, -0.92, 0.94, 2.64);
    addMesh(new THREE.BoxGeometry(0.10, 0.03, 12.6), matBrass, -0.92, 2.04, -6.35);
    addMesh(new THREE.BoxGeometry(0.10, 0.03, 3.12), matBrass, -0.92, 2.04, 2.64);

    // Dark-green vintage carriage exterior cladding (visible from platform on Title & Platform)
    // Open doorway spans z: -0.05 to +1.08 (width 1.13m)
    addMesh(new THREE.BoxGeometry(0.08, 2.75, 3.12), matCarriageGreen, -0.9, 1.35, 2.64);
    addMesh(new THREE.BoxGeometry(0.08, 0.48, 1.18), matCarriageGreen, -0.9, 2.46, 0.52);
    // North exterior carriage skin with cutouts via segmented wall strips around 4 corridor windows
    addMesh(new THREE.BoxGeometry(0.08, 0.95, 13.4), matCarriageGreen, -0.9, 0.46, -6.75);
    addMesh(new THREE.BoxGeometry(0.08, 0.65, 13.4), matCarriageGreen, -0.9, 2.34, -6.75);
    // Exterior pillars between corridor windows
    [-0.25, -2.95, -5.65, -8.35, -11.45].forEach((cz) => {
      addMesh(new THREE.BoxGeometry(0.09, 1.25, cz === -11.45 ? 2.4 : 1.15), matCarriageGreen, -0.9, 1.48, cz);
    });
    // Curved dark carriage roof exterior
    addMesh(new THREE.BoxGeometry(4.4, 0.28, 16.5), matCarriageGreen, 1.2, 2.72, -4.6);
    // Metal boarding steps beneath Car 04 open door
    addMesh(new THREE.BoxGeometry(0.28, 0.05, 1.05), matDarkMetal, -1.04, 0.02, 0.52);
    // Open outer wooden carriage door swung flush back against south exterior wall
    outerDoorGroup = new THREE.Group();
    outerDoorGroup.position.set(-0.92, 0.0, 1.08);
    outerDoorGroup.rotation.y = -Math.PI;
    const outerLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.18, 0.96), matWalnut);
    outerLeaf.position.set(-0.06, 1.09, -0.48);
    outerDoorGroup.add(outerLeaf);
    const outerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.62), matDoorGlass);
    outerGlass.position.set(-0.06, 1.48, -0.48);
    outerDoorGroup.add(outerGlass);
    const outerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 10), matBrass);
    outerRail.rotation.x = Math.PI / 2;
    outerRail.position.set(0.0, 1.05, -0.48);
    outerDoorGroup.add(outerRail);
    outerDoorHandleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.16), matBrass);
    outerDoorHandleMesh.position.set(0.045, 1.02, -0.18);
    outerDoorGroup.add(outerDoorHandleMesh);
    scene.add(outerDoorGroup);
    // Once inside the moving train, trying the exterior door gives a mechanical lock rattle
    // and physical handle shake — no floating message or popup.
    const onTryExteriorDoor = () => {
      if (mode !== 'explore') return;
      outerDoorRattleUntil = elapsed + 0.30;
      if (window.HeliosAudio.playLockedDoorRattle) window.HeliosAudio.playLockedDoorRattle();
      else window.HeliosAudio.latchClick();
    };
    registerInteractable(outerLeaf, {
      id: 'exterior_door_locked',
      getLabel: () => '[E] Try exterior door',
      distance: 2.2,
      onInteract: onTryExteriorDoor
    });
    registerInteractable(outerDoorHandleMesh, {
      id: 'exterior_door_handle',
      getLabel: () => '[E] Try exterior door',
      distance: 2.2,
      onInteract: onTryExteriorDoor
    });
    // Boarding is triggered only when the player walks through the open doorway.
    // There is deliberately no E-to-skip interaction on the platform.

    // Platform details are physical objects, not floating tutorial hotspots.
    const clockFaceCanvas = document.createElement('canvas');
    clockFaceCanvas.width = 256; clockFaceCanvas.height = 256;
    const clockCtx = clockFaceCanvas.getContext('2d');
    clockCtx.fillStyle = '#d9d2c3'; clockCtx.fillRect(0, 0, 256, 256);
    clockCtx.strokeStyle = '#342d25'; clockCtx.lineWidth = 8; clockCtx.beginPath(); clockCtx.arc(128,128,112,0,Math.PI*2); clockCtx.stroke();
    clockCtx.fillStyle = '#292a29'; clockCtx.font = 'bold 34px Georgia'; clockCtx.textAlign = 'center';
    clockCtx.fillText('23:08', 128, 143);
    const clockTex = new THREE.CanvasTexture(clockFaceCanvas);
    const stationClock = addMesh(new THREE.PlaneGeometry(0.72,0.72), new THREE.MeshBasicMaterial({map:clockTex}), -5.72, 2.36, 2.72, 0, Math.PI/2);
    addMesh(new THREE.BoxGeometry(0.82,0.82,0.12), matDarkMetal, -5.72, 2.36, 2.79);
    registerInteractable(stationClock, {
      id: 'platform_clock', getLabel: () => '[E] Check station clock', distance: 2.8,
      onInteract: () => openInspection('Platform clock', '<p>The minute hand has stopped at <strong>23:08</strong>. Rain ticks against the glass. The service board says the last train is already boarding.</p>')
    });

    const brokenLamp = addMesh(new THREE.BoxGeometry(0.18,0.05,0.46), matDarkMetal, -4.35, 3.55, 2.76);
    const brokenLampLight = new THREE.PointLight('#b6c5d1', 0.22, 3.4, 2.0);
    brokenLampLight.position.set(-4.35,3.32,2.76); scene.add(brokenLampLight);
    registerInteractable(brokenLamp, {
      id: 'broken_platform_lamp', getLabel: () => '[E] Inspect broken platform lamp', distance: 2.6,
      onInteract: () => openInspection('Broken platform lamp', '<p>The glass tube is split at one end. It gives one weak pulse, then goes dark. A wet footprint stops directly below it.</p>')
    });

    const paPlateCanvas = document.createElement('canvas');
    paPlateCanvas.width = 512; paPlateCanvas.height = 192;
    const paCtx = paPlateCanvas.getContext('2d');
    paCtx.fillStyle = '#202723'; paCtx.fillRect(0,0,512,192); paCtx.strokeStyle='#93866c'; paCtx.lineWidth=5; paCtx.strokeRect(4,4,504,184);
    paCtx.fillStyle='#e0d7c3'; paCtx.font='bold 32px Arial'; paCtx.fillText('NIGHT EXPRESS 407',24,66);
    paCtx.font='26px Arial'; paCtx.fillText('PLATFORM 4 · CAR 04',24,118);
    paCtx.fillStyle='#b6b09f'; paCtx.font='19px Arial'; paCtx.fillText('EAST QUAY · BOARDING',24,158);
    const paTex = new THREE.CanvasTexture(paPlateCanvas);
    const paSign = addMesh(new THREE.PlaneGeometry(1.24,0.48), new THREE.MeshBasicMaterial({map:paTex}), -2.72,2.28,2.78,0,Math.PI/2);
    addMesh(new THREE.BoxGeometry(1.34,0.58,0.1),matDarkMetal,-2.72,2.28,2.84);
    registerInteractable(paSign,{
      id:'platform_announcement',getLabel:()=> '[E] Read departure board',distance:2.8,
      onInteract:()=>{ window.HeliosAudio.distantHorn && window.HeliosAudio.distantHorn(); openInspection('Departure announcement','<p><strong>Night Express 407</strong><br>Platform 4 · Car 04<br>East Quay<br><br>Final boarding call.</p>'); }
    });

    const ticketBench = addMesh(new THREE.BoxGeometry(0.72,0.10,0.42),matWalnut,-1.72,0.52,2.66,0,0,0,true,true);
    addMesh(new THREE.BoxGeometry(0.06,0.48,0.34),matDarkMetal,-2.00,0.24,2.66,0,0,0,true,true);
    addMesh(new THREE.BoxGeometry(0.06,0.48,0.34),matDarkMetal,-1.44,0.24,2.66,0,0,0,true,true);
    const noraTicket = addMesh(new THREE.BoxGeometry(0.28,0.025,0.14),matPaper,-1.73,0.585,2.62,0,0.08,0,true,true);
    const onCheckPlatformTicket = () => {
      trainState.ticketChecked = true;
      trainState.foundTicket = true;
      saveTrainState();
      window.HeliosAudio.paperRustle();
      openInspection('Last-minute ticket', '<div class="paper-ticket"><div class="ticket-title">NIGHT EXPRESS 407</div><div class="ticket-row"><span>Passenger</span><strong>Nora Vale</strong></div><div class="ticket-row"><span>Date</span><strong>24 DEC 2026</strong></div><div class="ticket-row"><span>Departure</span><strong>23:08 · Platform 4</strong></div><div class="ticket-row"><span>Seat</span><strong>Car 04 · Seat 02</strong></div></div><p class="inspect-clue-note">Ink is still damp. Issued minutes ago.</p>');
    };
    registerInteractable(noraTicket, {
      id: 'platform_ticket',
      getLabel: () => '[E] Check the ticket',
      distance: 2.5,
      onInteract: onCheckPlatformTicket
    });
    registerInteractable(ticketBench, {
      id: 'platform_ticket_bench',
      getLabel: () => '[E] Check the ticket',
      distance: 2.5,
      onInteract: onCheckPlatformTicket
    });

    // Finer, wind-slanted night rain streaks outside on platform
    const rainCount = 640;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = -1.1 - Math.random() * 5.2;
      const ry = Math.random() * 4.2;
      const rz = 4.2 - Math.random() * 16.0;
      const idx = i * 6;
      rainPos[idx] = rx;
      rainPos[idx + 1] = ry;
      rainPos[idx + 2] = rz;
      rainPos[idx + 3] = rx + 0.055;
      rainPos[idx + 4] = ry - 0.26;
      rainPos[idx + 5] = rz - 0.04;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: '#7d93a8', transparent: true, opacity: 0.22 });
    rainDropMesh = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainDropMesh);

    // Subtle floating dust motes drifting in the dim carriage light pools
    const dustCount = 160;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const inDining = i >= 100;
      const inComp = i >= 55 && i < 100;
      dustPos[i * 3] = inComp ? (1.0 + Math.random() * 2.0) : (inDining ? (-1.8 + Math.random() * 3.6) : (-0.65 + Math.random() * 1.3));
      dustPos[i * 3 + 1] = 0.4 + Math.random() * 1.9;
      dustPos[i * 3 + 2] = inComp ? (-4.2 - Math.random() * 2.8) : (inDining ? (-13.2 - Math.random() * 10.2) : (0.8 - Math.random() * 13.0));
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#d9b584',
      size: 0.018,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    dustMotesMesh = new THREE.Points(dustGeo, dustMat);
    scene.add(dustMotesMesh);

    /* ----------------------------------------------------------------------
       B. CC0 RIGGED PROTAGONIST — NORA VALE (Quaternius Ultimate Animated Pack)
          Dark long wool coat, muted colors, small crossbody bag, Idle + Walk clips.
       ---------------------------------------------------------------------- */
    protagonist = new THREE.Group();
    protagonist.position.set(-5.45, 0, 1.02);
    protagonist.rotation.y = Math.PI / 2;
    protagonist.visible = false;
    scene.add(protagonist);

    // Small muted leather crossbody bag tucked at Nora's hip
    const bagGroup = new THREE.Group();
    const bagLeatherMat = new THREE.MeshStandardMaterial({ color: '#271e17', roughness: 0.78, metalness: 0.05 });
    const bagBrassMat = new THREE.MeshStandardMaterial({ color: '#7a6238', roughness: 0.45, metalness: 0.7 });
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.065), bagLeatherMat);
    bagBody.position.set(0.17, 0.72, -0.05);
    bagBody.rotation.set(0.04, -0.15, 0.06);
    bagBody.castShadow = true;
    const bagFlap = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.06, 0.07), bagLeatherMat);
    bagFlap.position.set(0.17, 0.77, -0.055);
    bagFlap.rotation.set(0.04, -0.15, 0.06);
    const bagBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.014), bagBrassMat);
    bagBuckle.position.set(0.17, 0.74, -0.092);
    const bagStrap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.56, 0.014), bagLeatherMat);
    bagStrap.position.set(0.03, 0.99, -0.09);
    bagStrap.rotation.z = -0.36;
    bagGroup.add(bagBody, bagFlap, bagBuckle, bagStrap);
    protagonist.add(bagGroup);

    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      const onGltfLoaded = (gltf) => {
        const model = gltf.scene;
        // Normalize model height to 1.54m so silhouette fits vintage narrow train proportions
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetHeight = 1.54;
        const scale = size.y > 0.01 ? targetHeight / size.y : 0.48;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(model);
        model.position.y = -scaledBox.min.y;

        // Smooth shading + deep noir wool coat & dark silhouette tones
        model.traverse((obj) => {
          if (!obj.isMesh) return;
          if (obj.geometry && obj.geometry.computeVertexNormals) {
            obj.geometry.computeVertexNormals();
          }
          obj.castShadow = true;
          obj.receiveShadow = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            const nm = (m.name || '').toLowerCase();
            m.flatShading = false;
            m.metalness = 0.03;
            m.roughness = 0.92;
            if (nm.includes('main')) {
              m.color.set('#101318'); // Deep charcoal wool long coat (noir silhouette)
              m.roughness = 0.96;
            } else if (nm.includes('black')) {
              m.color.set('#0a0c0f'); // Dark trousers & boots
            } else if (nm.includes('brown')) {
              m.color.set('#1c1510'); // Muted dark leather trim
              m.roughness = 0.84;
            } else if (nm.includes('hair')) {
              m.color.set('#0b0908'); // Smooth obsidian hair silhouette (eliminates low-poly facet glare)
              m.roughness = 0.98;
              m.metalness = 0.0;
            } else if (nm.includes('skin') || nm.includes('face')) {
              m.color.set('#75645a'); // Muted night-lit skin tone
              m.roughness = 0.94;
            }
            m.needsUpdate = true;
          });
        });

        protagonist.add(model);

        // Set up real skeletal AnimationMixer with Idle and Walk clips
        characterMixer = new THREE.AnimationMixer(model);
        const clips = gltf.animations || [];
        const findClip = (name) => clips.find((c) => c.name.toLowerCase() === name.toLowerCase())
          || clips.find((c) => c.name.toLowerCase().includes(name.toLowerCase()));
        const idleClip = findClip('Idle');
        const walkClip = findClip('Walk');
        if (idleClip) {
          idleAction = characterMixer.clipAction(idleClip);
          idleAction.play();
        }
        if (walkClip) {
          walkAction = characterMixer.clipAction(walkClip);
          walkAction.setEffectiveWeight(0);
          walkAction.play();
        }
        activeAnimName = 'idle';
      };

      const onGltfError = (err) => {
        console.warn('Could not load Nora model:', err);
      };

      if (window.NORA_GLB_BASE64) {
        try {
          const bin = atob(window.NORA_GLB_BASE64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          loader.parse(bytes.buffer, '', onGltfLoaded, onGltfError);
        } catch (err) {
          onGltfError(err);
        }
      } else {
        loader.load('models/nora.glb', onGltfLoaded, undefined, onGltfError);
      }
    }

    /* ----------------------------------------------------------------------
       C. CAR 04 CORRIDOR (x: -0.82 to +0.82, z: +1.4 to -12.6)
       ---------------------------------------------------------------------- */
    // Patterned emerald carpet floor + ribbed ceiling
    addMesh(new THREE.PlaneGeometry(1.72, 14.2), matCarpetCorridor, 0, 0, -5.6, -Math.PI / 2, 0, 0, false, true);
    addMesh(new THREE.PlaneGeometry(1.72, 14.2), matCreamCeil, 0, 2.52, -5.6, Math.PI / 2, 0, 0, false, false);
    // Walnut ceiling cross ribs & overhead perforated vent pipe
    for (let rz = 0.5; rz >= -12.2; rz -= 1.8) {
      addMesh(new THREE.BoxGeometry(1.66, 0.05, 0.08), matWalnut, 0, 2.5, rz);
    }
    const ventPipe = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 13.8, 12), matDarkMetal, -0.66, 2.36, -5.6, Math.PI / 2);
    ventPipe.castShadow = false;

    // 4 Warm practical tungsten dome lights in corridor (clear walnut & carpet detail + moody depth)
    [-0.6, -3.9, -7.2, -10.5].forEach((lz, i) => {
      addMesh(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 16), matBrass, 0, 2.49, lz);
      addMesh(new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matDomeGlass, 0, 2.46, lz, Math.PI);
      const pl = new THREE.PointLight('#f0a85a', i === 1 ? 1.25 : 0.95, 6.2, 1.7);
      pl.position.set(0, 2.28, lz);
      scene.add(pl);
      if (i === 1) flickerLight = pl;
    });

    // South vestibule back wall (z = +1.4)
    addMesh(new THREE.BoxGeometry(1.72, 2.55, 0.1), matWalnut, 0, 1.27, 1.42);
    // North bulkhead and a real hinged vestibule door to Car 05 (clear 1.04m doorway: x = -0.52 to +0.52).
    addMesh(new THREE.BoxGeometry(0.36, 2.55, 0.1), matWalnut, -0.70, 1.27, -12.62);
    addMesh(new THREE.BoxGeometry(0.36, 2.55, 0.1), matWalnut, 0.70, 1.27, -12.62);
    addMesh(new THREE.BoxGeometry(1.72, 0.34, 0.1), matWalnut, 0, 2.38, -12.62);
    addMesh(new THREE.BoxGeometry(1.10, 0.06, 0.12), matBrass, 0, 2.2, -12.55);
    diningDoorGroup = new THREE.Group();
    diningDoorGroup.position.set(-0.52, 0, -12.58);
    const doorLeafMat = new THREE.MeshStandardMaterial({ color: '#35251b', roughness: 0.48, metalness: 0.12 });
    diningDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.12, 0.06), doorLeafMat);
    diningDoorLeaf.position.set(0.52, 1.06, 0);
    const diningDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.018), matDoorGlass);
    diningDoorGlass.position.set(0.52, 1.48, 0.041);
    const diningDoorRail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.035), matBrass);
    diningDoorRail.position.set(0.52, 1.48, 0.055);
    const diningHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 10), matBrass);
    diningHandle.rotation.z = Math.PI / 2;
    diningHandle.position.set(0.84, 1.03, 0.06);
    diningDoorGroup.add(diningDoorLeaf, diningDoorGlass, diningDoorRail, diningHandle);
    scene.add(diningDoorGroup);
    // Subtle unseen presence: a dark human silhouette visible briefly behind the frosted vestibule glass
    viktorShadowGroup = new THREE.Group();
    const shadowMat = new THREE.MeshBasicMaterial({ color: '#05070a', transparent: true, opacity: 0.78 });
    const shTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.16), shadowMat);
    shTorso.position.y = 1.24;
    const shHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), shadowMat);
    shHead.position.y = 1.74;
    viktorShadowGroup.add(shTorso, shHead);
    viktorShadowGroup.position.set(0.06, 0, -13.12);
    viktorShadowGroup.visible = false;
    scene.add(viktorShadowGroup);
    registerInteractable(diningDoorLeaf, {
      id: 'corridor_to_dining',
      getLabel: () => diningDoorOpen ? '[E] Close vestibule door' : '[E] Open Dining Car door',
      distance: 2.6,
      onInteract: () => {
        diningDoorOpen = !diningDoorOpen;
        diningDoorTarget = diningDoorOpen ? Math.PI * 0.52 : 0;
        if (diningDoorCollider) diningDoorCollider.active = !diningDoorOpen;
        window.HeliosAudio.latchClick();
        if (window.HeliosAudio.playDoorCreak) window.HeliosAudio.playDoorCreak();
      }
    });

    /* ----------------------------------------------------------------------
       F. CAR 05 DINING CAR — WIDE CENTRAL AISLE & SIDE WINDOW BOOTHS
       ---------------------------------------------------------------------- */
    const diningFloorMat = M.createCarpet(2, 4, true);
    addMesh(new THREE.PlaneGeometry(4.55, 11.3), diningFloorMat, 0, 0.0, -18.35, -Math.PI / 2, 0, 0, false, true);
    addMesh(new THREE.PlaneGeometry(4.55, 11.3), matCreamCeil, 0, 2.52, -18.35, Math.PI / 2, 0, 0, false, false);
    // Walnut dado and upper wall panels along both sides.
    addMesh(new THREE.BoxGeometry(0.12, 0.92, 11.3), matWalnutWide, -2.28, 0.46, -18.35);
    addMesh(new THREE.BoxGeometry(0.12, 0.92, 11.3), matWalnutWide, 2.28, 0.46, -18.35);
    addMesh(new THREE.BoxGeometry(0.12, 1.45, 11.3), matWallpaperLong, -2.28, 1.63, -18.35);
    addMesh(new THREE.BoxGeometry(0.12, 1.45, 11.3), matWallpaperLong, 2.28, 1.63, -18.35);
    // Solid far north bulkhead & south flanking bulkheads (clear 1.04m vestibule opening)
    addMesh(new THREE.BoxGeometry(4.56, 2.55, 0.12), matWalnut, 0, 1.27, -24.0);
    addMesh(new THREE.BoxGeometry(1.78, 2.55, 0.12), matWalnut, -1.41, 1.27, -12.68);
    addMesh(new THREE.BoxGeometry(1.78, 2.55, 0.12), matWalnut, 1.41, 1.27, -12.68);
    const diningWindows = [-15.4, -18.35, -21.3];
    diningWindows.forEach((wz) => {
      [-1, 1].forEach((side) => {
        const wm = M.createRainWindowMaterial();
        rainShaderMats.push(wm);
        addMesh(new THREE.PlaneGeometry(1.72, 1.12), wm, side * 2.205, 1.58, wz, 0, side * Math.PI / 2);
        addMesh(new THREE.BoxGeometry(0.16, 0.07, 1.86), matWalnut, side * 2.18, 2.18, wz);
        addMesh(new THREE.BoxGeometry(0.18, 0.05, 1.86), matWalnut, side * 2.18, 0.98, wz);
      });
    });
    // Three dim brass ceiling lamps.
    [-15.0, -18.35, -21.7].forEach((lz) => {
      addMesh(new THREE.CylinderGeometry(0.19, 0.22, 0.07, 18), matBrass, 0, 2.49, lz);
      addMesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matDomeGlass, 0, 2.46, lz, Math.PI);
      const light = new THREE.PointLight('#ebb570', 0.96, 7.2, 1.65);
      light.position.set(0, 2.25, lz);
      scene.add(light);
    });
    // Side window booths (tables + benches flush to walls, leaving a 1.64m central aisle x: -0.82..+0.82)
    const tableM = new THREE.MeshStandardMaterial({ color: '#4b3021', roughness: 0.53, metalness: 0.06 });
    const linenM = new THREE.MeshStandardMaterial({ color: '#cfc8ba', roughness: 0.96 });
    const boothSpecs = [
      { side: -1, z: -15.4, num: '1' },
      { side: 1, z: -15.4, num: '2' },
      { side: -1, z: -18.35, num: '3' },
      { side: 1, z: -18.35, num: '4' },
      { side: -1, z: -21.3, num: '5' }
    ];
    boothSpecs.forEach((b) => {
      const tx = b.side * 1.50;
      // Table + linen + pedestal
      addMesh(new THREE.BoxGeometry(1.12, 0.07, 0.78), tableM, tx, 0.78, b.z, 0, 0, 0, true, true);
      addMesh(new THREE.BoxGeometry(1.08, 0.016, 0.74), linenM, tx, 0.822, b.z, 0, 0, 0, false, true);
      addMesh(new THREE.CylinderGeometry(0.065, 0.1, 0.74, 12), matDarkMetal, tx, 0.37, b.z);
      // North & south facing leather booth seats
      [-0.64, 0.64].forEach((dz) => {
        addMesh(new THREE.BoxGeometry(1.22, 0.36, 0.44), matLeather, b.side * 1.56, 0.24, b.z + dz, 0, 0, 0, true, true);
        addMesh(new THREE.BoxGeometry(1.22, 0.64, 0.12), matLeather, b.side * 1.56, 0.68, b.z + dz + (dz > 0 ? 0.18 : -0.18), 0, 0, 0, true, true);
      });
      const numberPlate = addMesh(new THREE.BoxGeometry(0.035, 0.035, 0.14), matBrass, b.side * 1.02, 0.85, b.z);
      numberPlate.userData.tableNo = b.num;
    });

    // A cup of tea left warm at Right Booth (z = -18.35): reachable from the central aisle.
    const teaCupMat = new THREE.MeshStandardMaterial({ color: '#d8d3c8', roughness: 0.42 });
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.12, 18), teaCupMat);
    tea.position.set(1.18, 0.89, -18.35); tea.castShadow = true; scene.add(tea);
    const teaSurface = new THREE.Mesh(new THREE.CircleGeometry(0.069, 18), new THREE.MeshStandardMaterial({ color: '#5b3b24', roughness: 0.2 }));
    teaSurface.rotation.x = -Math.PI / 2; teaSurface.position.set(1.18, 0.954, -18.35); scene.add(teaSurface);
    // Faint rising steam wisps above the warm cup
    const steamPos = new Float32Array(18 * 3);
    for (let i = 0; i < 18; i++) {
      steamPos[i * 3] = 1.18 + (Math.random() - 0.5) * 0.06;
      steamPos[i * 3 + 1] = 0.97 + Math.random() * 0.34;
      steamPos[i * 3 + 2] = -18.35 + (Math.random() - 0.5) * 0.06;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    teaSteamMesh = new THREE.Points(steamGeo, new THREE.PointsMaterial({
      color: '#d8d2c6', size: 0.032, transparent: true, opacity: 0.22, depthWrite: false
    }));
    scene.add(teaSteamMesh);
    registerInteractable(tea, {
      id: 'warm_tea',
      getLabel: () => '[E] Touch the cup',
      distance: 2.35,
      onInteract: () => openInspection('Warm cup', '<p>Porcelain is still warm. A shallow ring of tea remains. No one is in the car.</p>')
    });

    // Handwritten coaster tucked on the rear left table (Table 3 clue, z = -21.3).
    const coasterMat = new THREE.MeshStandardMaterial({ color: '#e6dcc6', roughness: 0.95 });
    const coaster = addMesh(new THREE.BoxGeometry(0.24, 0.012, 0.19), coasterMat, -1.10, 0.84, -21.30, 0, 0.14, 0, true, true);
    registerInteractable(coaster, {
      id: 'dining_coaster',
      getLabel: () => '[E] Lift the coaster',
      distance: 2.45,
      onInteract: () => {
        trainState.foundDiningCoaster = true;
        saveTrainState();
        window.HeliosAudio.paperRustle();
        if (window.HeliosOS && window.HeliosOS.refreshAllOpenApps) window.HeliosOS.refreshAllOpenApps();
        openInspection('Handwritten coaster', '<div class="paper-note"><div class="handwritten-note">Clara never got off at Halewick. She collapsed in Compartment 11 and Viktor kept the train moving. You were in the next compartment and told police you heard nothing.<br /><br />— E.</div></div><p class="inspect-clue-note">Same hand as the note in Seat 02.</p>');
      }
    });
    // Wooden sideboard on rear right wall (x: 1.24..2.18, z: -22.92..-21.58)
    addMesh(new THREE.BoxGeometry(0.84, 0.84, 1.26), matWalnut, 1.72, 0.42, -22.25, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(0.92, 0.06, 1.32), matWalnutWide, 1.72, 0.87, -22.25, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(0.68, 0.025, 1.0), matDarkMetal, 1.72, 0.91, -22.25);
    const serviceTag = addMesh(new THREE.BoxGeometry(0.025, 0.22, 0.34), M.createBrassPlate('04'), 1.28, 0.72, -21.88, 0, -0.02);
    registerInteractable(serviceTag, {
      id: 'dining_pin',
      getLabel: () => '[E] Inspect the brass service tag',
      distance: 2.45,
      onInteract: () => {
        trainState.foundDiningPin = true;
        saveTrainState();
        window.HeliosAudio.latchClick();
        if (window.HeliosOS && window.HeliosOS.refreshAllOpenApps) window.HeliosOS.refreshAllOpenApps();
        openInspection('Service slip · sideboard', '<div class="paper-receipt"><div class="ticket-title">OFF-TRAIN REMOVAL</div><div class="ticket-row"><span>Passenger</span><strong>Elias Vale</strong></div><div class="ticket-row"><span>Date</span><strong>24 DEC 2026</strong></div><div class="ticket-row"><span>Station</span><strong>Northgate · last stop</strong></div><div class="ticket-row"><span>Time</span><strong>22:46</strong></div><div class="ticket-row"><span>Authorised by</span><strong>Viktor Hall (V. Hall) · Chief Conductor</strong></div></div><p class="inspect-clue-note">Filed under staff movements, not the official passenger record.</p>');
      }
    });

    // Brass catch for the original handwritten log beneath the sideboard lining.
    const falseBottomCatch = addMesh(new THREE.BoxGeometry(0.055, 0.045, 0.10), matBrass, 1.32, 0.92, -22.38, 0, 0, 0, true, true);
    registerInteractable(falseBottomCatch, {
      id: 'sideboard_false_bottom',
      getLabel: () => trainState.foundOriginalLog ? '[E] Check the empty false bottom' : '[E] Lift the loose sideboard lining',
      distance: 2.45,
      onInteract: () => {
        if (!trainState.foundOriginalLog) {
          trainState.foundOriginalLog = true;
          saveTrainState();
          window.HeliosAudio.paperRustle();
          if (!trainState.scare3Done) pendingScare = 3;
          if (window.HeliosOS) {
            window.HeliosOS.updateState({ hiddenDirRevealed: true });
            window.HeliosOS.syncHUD();
            window.HeliosOS.refreshAllOpenApps();
          }
          openInspection('Original carbon sheet · sideboard', '<p>The false bottom lifts. Inside is a folded carbon sheet in waxed paper.</p><div class="paper-note"><div class="handwritten-note">00:00 — Halewick passed. No stop (doors locked).<br>00:16 — Clara Vale collapsed in Compartment 11 (Seat 02).<br>00:18 — Assistance requested. Train did not stop.<br>00:31 — Chief Conductor Viktor Hall (V. Hall) altered the official passenger record.</div></div><p class="inspect-clue-note">Original carbon sheet.</p>');
        } else {
          openInspection('False bottom', '<p>Empty.</p>');
        }
      }
    });

    // Left Corridor Wall (x = -0.82) — Lower walnut wainscot, upper wallpaper, 4 framed rain windows
    addMesh(new THREE.BoxGeometry(0.08, 0.94, 12.9), matWalnutWide, -0.82, 0.47, -6.2);
    addMesh(new THREE.BoxGeometry(0.08, 0.52, 12.9), matWallpaperLong, -0.82, 2.28, -6.2);
    // Pillars between left windows
    [-0.2, -2.95, -5.65, -8.35, -11.4].forEach((pz) => {
      addMesh(new THREE.BoxGeometry(0.1, 1.15, pz === -11.4 ? 2.4 : 1.12), matWallpaper, -0.82, 1.48, pz);
    });
    // Continuous brass handrail along left corridor windows
    addMesh(new THREE.CylinderGeometry(0.014, 0.014, 12.2, 10), matBrass, -0.71, 1.12, -6.1, Math.PI / 2);

    // Helper to build softly draped pleated velvet curtains (rounded cloth folds + brass tie-back)
    function addDrapedCurtain(cx, cy, cz, height, rotY) {
      const grp = new THREE.Group();
      grp.position.set(cx, cy, cz);
      grp.rotation.y = rotY;
      [-0.1, -0.04, 0.03, 0.1].forEach((ox, k) => {
        const fold = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.052, height, 10),
          matCurtain
        );
        fold.position.set(ox, 0, (k % 2 === 0 ? 0.012 : -0.01));
        fold.scale.set(1, 1, 0.62);
        grp.add(fold);
      });
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.065), matBrass);
      tie.position.set(0, -height * 0.16, 0.01);
      grp.add(tie);
      scene.add(grp);
      return grp;
    }

    // 4 Left Corridor Windows with animated rain shader, walnut ledges & draped velvet curtains
    [-1.6, -4.3, -7.0, -9.7].forEach((wz, idx) => {
      const rainMatWin = M.createRainWindowMaterial();
      rainShaderMats.push(rainMatWin);
      addMesh(new THREE.PlaneGeometry(1.58, 1.12), rainMatWin, -0.84, 1.48, wz, 0, Math.PI / 2);
      // Walnut cornice & windowsill ledge
      addMesh(new THREE.BoxGeometry(0.16, 0.08, 1.72), matWalnut, -0.76, 2.08, wz);
      addMesh(new THREE.BoxGeometry(0.18, 0.05, 1.72), matWalnut, -0.75, 0.93, wz);
      // Softly draped velvet curtains on left & right sides
      addDrapedCurtain(-0.74, 1.48, wz + 0.68, 1.14, Math.PI / 2);
      addDrapedCurtain(-0.74, 1.48, wz - 0.68, 1.14, Math.PI / 2);

      // Window 1 sill: Conductor's Car 04 Night Roster
      if (idx === 0) {
        const logSheet = addMesh(new THREE.BoxGeometry(0.15, 0.008, 0.22), matPaper, -0.73, 0.96, wz + 0.12, 0, 0.14);
        registerInteractable(logSheet, {
          id: 'corridor_log',
          getLabel: () => '[E] Inspect Car 04 Night Roster on sill',
          distance: 2.2,
          onInteract: () => {
            trainState.foundCorridorLog = true;
            saveTrainState();
            window.HeliosAudio.paperRustle();
            openInspection(
              'Car 04 seat list (first window ledge)',
              `
                <p>A clipped conductor sheet rests on the narrow wooden ledge beside the amber curtain.</p>
                <div class="paper-receipt">
                  <div class="ticket-title">CAR 04 · PASSENGER LIST</div>
                  <div class="ticket-row"><span>2025 · 23:48</span><strong>Clara Vale · Compartment 11 · Seat 02</strong></div>
                  <div class="ticket-row"><span>2025 · 23:51</span><strong>Nora Vale · Compartment 12</strong></div>
                  <div class="ticket-row"><span>2025 · Staff</span><strong>Viktor Hall (V. Hall) · Chief Conductor</strong></div>
                </div>
                <p class="inspect-clue-note">The paper is folded twice over the line for 00:18. Someone has rubbed out a name.</p>
              `
            );
          }
        });
      }

      // Window 2 curtain: Elias's folded note about the altered passenger log
      if (idx === 1) {
        const slipMesh = addMesh(new THREE.BoxGeometry(0.015, 0.18, 0.13), matPaper, -0.71, 1.38, wz - 0.56, 0, 0.08);
        registerInteractable(slipMesh, {
          id: 'corridor_slip',
          getLabel: () => '[E] Inspect folded paper behind second curtain',
          distance: 2.2,
          onInteract: () => {
            trainState.foundCorridorSlip = true;
            saveTrainState();
            window.HeliosAudio.paperRustle();
            if (window.HeliosOS && window.HeliosOS.refreshAllOpenApps) {
              window.HeliosOS.refreshAllOpenApps();
            }
            openInspection(
              'Folded note (behind second corridor curtain)',
              `
                <div class="paper-note">
                  <div class="handwritten-note">
                    Don't trust the clean copy.<br /><br />
                    The train never stopped at Halewick. But the official record says Clara got off there.<br /><br />
                    The original carbon sheet should still be on this train.<br /><br />
                    — Elias
                  </div>
                </div>
              `
            );
          }
        });
      }
    });

    // Right Corridor Bulkhead (x = +0.82) — Segmented around Compartment 11 doorway (z: -5.05 to -6.15)
    addMesh(new THREE.BoxGeometry(0.1, 2.54, 6.45), matWallpaper, 0.82, 1.27, -1.82); // z: +1.4 to -5.05
    addMesh(new THREE.BoxGeometry(0.1, 2.54, 6.45), matWallpaper, 0.82, 1.27, -9.37); // z: -6.15 to -12.6
    addMesh(new THREE.BoxGeometry(0.1, 0.42, 1.12), matWalnut, 0.82, 2.33, -5.6);     // header above door 11
    // Walnut baseboards & doorframe molding along right bulkhead
    addMesh(new THREE.BoxGeometry(0.12, 0.85, 6.45), matWalnutWide, 0.81, 0.42, -1.82);
    addMesh(new THREE.BoxGeometry(0.12, 0.85, 6.45), matWalnutWide, 0.81, 0.42, -9.37);

    // Closed Compartment 10 (z = -2.2) and Compartment 12 (z = -9.0) doors with brass plates
    [
      { num: '10', z: -2.2, msg: 'Compartment 10 is latched from inside. Only rain answers.' },
      { num: '12', z: -9.0, msg: 'Compartment 12 — your berth from a year ago. Latched shut.' }
    ].forEach((d) => {
      const grp = new THREE.Group();
      grp.position.set(0.78, 0, d.z);
      const closedDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.12, 1.02), matWalnut);
      closedDoor.position.set(0, 1.06, 0);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.82, 0.56), matDoorGlass);
      glass.position.set(0, 1.48, 0);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.58), matWalnut);
      mullion.position.set(0, 1.48, 0);
      grp.add(closedDoor, glass, mullion);
      scene.add(grp);
      if (d.num === '12') door12Group = grp;
      addMesh(new THREE.BoxGeometry(0.02, 0.14, 0.14), M.createBrassPlate(d.num), 0.75, 1.56, d.z + 0.64);
      registerInteractable(closedDoor, {
        id: `door_${d.num}`,
        getLabel: () => (d.num === '12' && trainState.foundOriginalLog ? '[E] Compartment 12 (ajar)' : `[E] Compartment ${d.num} door`),
        distance: 2.15,
        onInteract: () => {
          window.HeliosAudio.latchClick();
          const text = d.num === '12' && trainState.foundOriginalLog
            ? 'The latch has been turned. The door stands an inch open. No one is inside.'
            : d.msg;
          openInspection(`Compartment ${d.num}`, `<p>${text}</p>`);
        }
      });
    });

    // Brass "11" plate right beside Compartment 11 doorframe
    addMesh(new THREE.BoxGeometry(0.02, 0.15, 0.15), M.createBrassPlate('11'), 0.75, 1.56, -4.92);
    // Doorframe posts around Compartment 11
    addMesh(new THREE.BoxGeometry(0.14, 2.16, 0.08), matWalnut, 0.82, 1.08, -5.05);
    addMesh(new THREE.BoxGeometry(0.14, 2.16, 0.08), matWalnut, 0.82, 1.08, -6.15);

    // REAL ANIMATED SLIDING DOOR FOR COMPARTMENT 11!
    door11Group = new THREE.Group();
    door11Group.position.set(0.86, 0, -5.6 - door11Slide);
    const door11Leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, 1.08), matWalnut);
    door11Leaf.position.set(0, 1.06, 0);
    door11Leaf.castShadow = true;
    door11Leaf.receiveShadow = true;
    const door11Glass = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.6), matDoorGlass);
    door11Glass.position.set(0, 1.48, 0);
    const door11Mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.62), matWalnut);
    door11Mullion.position.set(0, 1.48, 0);
    const door11HandleOut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.03), matBrass);
    door11HandleOut.position.set(-0.04, 1.02, 0.42);
    const door11HandleIn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.03), matBrass);
    door11HandleIn.position.set(0.04, 1.02, 0.42);
    door11Group.add(door11Leaf, door11Glass, door11Mullion, door11HandleOut, door11HandleIn);
    scene.add(door11Group);

    registerInteractable(door11Leaf, {
      id: 'door_11',
      getLabel: () => (door11Open ? '[E] Slide Compartment 11 door shut' : '[E] Slide open Compartment 11'),
      distance: 2.35,
      onInteract: () => {
        door11Open = !door11Open;
        door11Target = door11Open ? 1.04 : 0.16;
        if (door11Collider) door11Collider.active = !door11Open;
        window.HeliosAudio.latchClick();
      }
    });

    /* ----------------------------------------------------------------------
       D. COMPARTMENT 11 WALKABLE INTERIOR (x: +0.82 to +3.18, z: -4.05 to -7.15)
       ---------------------------------------------------------------------- */
    addMesh(new THREE.PlaneGeometry(2.42, 3.16), matCarpetComp, 2.0, 0.0, -5.6, -Math.PI / 2, 0, 0, false, true);
    addMesh(new THREE.PlaneGeometry(2.42, 3.16), matCreamCeil, 2.0, 2.52, -5.6, Math.PI / 2);

    // South wall (z = -4.05) & North wall (z = -7.15)
    addMesh(new THREE.BoxGeometry(2.42, 2.54, 0.1), matWallpaper, 2.0, 1.27, -4.02);
    addMesh(new THREE.BoxGeometry(2.42, 2.54, 0.1), matWallpaper, 2.0, 1.27, -7.18);
    // East exterior wall (x = +3.18) with recessed rain window
    addMesh(new THREE.BoxGeometry(0.1, 0.88, 3.2), matWalnut, 3.18, 0.44, -5.6);
    addMesh(new THREE.BoxGeometry(0.1, 0.56, 3.2), matWallpaper, 3.18, 2.26, -5.6);
    addMesh(new THREE.BoxGeometry(0.1, 1.12, 0.92), matWallpaper, 3.18, 1.44, -4.5);
    addMesh(new THREE.BoxGeometry(0.1, 1.12, 0.92), matWallpaper, 3.18, 1.44, -6.7);

    // Compartment 11 East Rain Window + Pleated Amber Velvet Curtains
    const compWinMat = M.createRainWindowMaterial();
    rainShaderMats.push(compWinMat);
    addMesh(new THREE.PlaneGeometry(1.38, 1.12), compWinMat, 3.16, 1.44, -5.6, 0, -Math.PI / 2);
    addMesh(new THREE.BoxGeometry(0.14, 0.08, 1.54), matWalnut, 3.12, 2.02, -5.6);
    // Parted softly draped velvet curtains in Compartment 11
    addDrapedCurtain(3.08, 1.44, -4.98, 1.2, -Math.PI / 2);
    const rightCurtainGrp = addDrapedCurtain(3.08, 1.44, -6.22, 1.2, -Math.PI / 2);
    const rightCurtain = rightCurtainGrp.children[0];

    // Physical Seat 02 leather seat pocket on the north berth with Elias's folded handwritten note inside.
    const seatPocket = addMesh(new THREE.BoxGeometry(0.46, 0.24, 0.035), matLeather, 1.92, 0.64, -6.99, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(0.48, 0.025, 0.045), matWalnut, 1.92, 0.76, -6.98);
    addMesh(new THREE.BoxGeometry(0.16, 0.06, 0.015), M.createBrassPlate('02'), 1.92, 0.96, -7.02);
    const noteMesh = addMesh(new THREE.BoxGeometry(0.18, 0.14, 0.012), matPaper, 1.92, 0.78, -6.97, 0.06, 0.04, -0.05);
    const onReadEliasNote = () => {
      trainState.foundNote = true;
      saveTrainState();
      window.HeliosAudio.paperRustle();
      if (!trainState.scare2Done) pendingScare = 2;
      openInspection(
        'Seat 02 · Folded note',
        `
          <div class="paper-note">
            <div class="handwritten-note">
              Nobody books Seat 02 anymore.<br />
              Not since Clara disappeared.<br /><br />
              Someone put you here tonight.<br />
              Don't hand the laptop to Viktor.<br /><br />
              Find the original passenger log.<br />
              It will tell you what happened after midnight.<br /><br />
              And Nora — your statement is still there.<br /><br />
              — Elias
            </div>
          </div>
        `
      );
    };
    registerInteractable(noteMesh, {
      id: 'window_note',
      getLabel: () => '[E] Take folded note from Seat 02 pocket',
      distance: 2.5,
      onInteract: onReadEliasNote
    });
    registerInteractable(seatPocket, {
      id: 'seat02_pocket',
      getLabel: () => '[E] Check Seat 02 pocket',
      distance: 2.5,
      onInteract: onReadEliasNote
    });

    // Warm cup of tea left on Compartment 11 desk corner (abandoned but recently occupied)
    const compTeaCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.044, 0.075, 16),
      new THREE.MeshStandardMaterial({ color: '#d6d0c4', roughness: 0.42 })
    );
    compTeaCup.position.set(2.54, 0.815, -5.90);
    compTeaCup.castShadow = true;
    scene.add(compTeaCup);
    const compTeaLiquid = new THREE.Mesh(
      new THREE.CircleGeometry(0.042, 16),
      new THREE.MeshStandardMaterial({ color: '#4d311c', roughness: 0.2 })
    );
    compTeaLiquid.rotation.x = -Math.PI / 2;
    compTeaLiquid.position.set(2.54, 0.854, -5.90);
    scene.add(compTeaLiquid);
    const compSteamPos = new Float32Array(12 * 3);
    for (let i = 0; i < 12; i++) {
      compSteamPos[i * 3] = 2.54 + (Math.random() - 0.5) * 0.04;
      compSteamPos[i * 3 + 1] = 0.87 + Math.random() * 0.24;
      compSteamPos[i * 3 + 2] = -5.90 + (Math.random() - 0.5) * 0.04;
    }
    const compSteamGeo = new THREE.BufferGeometry();
    compSteamGeo.setAttribute('position', new THREE.BufferAttribute(compSteamPos, 3));
    compTeaSteamMesh = new THREE.Points(compSteamGeo, new THREE.PointsMaterial({
      color: '#d8d2c6', size: 0.024, transparent: true, opacity: 0.2, depthWrite: false
    }));
    scene.add(compTeaSteamMesh);
    registerInteractable(compTeaCup, {
      id: 'comp_warm_tea',
      getLabel: () => '[E] Touch the cup',
      distance: 2.3,
      onInteract: () => {
        window.HeliosAudio.click();
        openInspection('Tea cup · Seat 02', '<p>Still slightly warm.</p>');
      }
    });

    // Physical printed 00:17 photograph tucked beside the laptop on Seat 02's desk
    const photoPrintMesh = addMesh(new THREE.BoxGeometry(0.15, 0.006, 0.11), matPaper, 2.52, 0.786, -5.24, 0, 0.22, 0, true, true);
    registerInteractable(photoPrintMesh, {
      id: 'comp_photo_0017',
      getLabel: () => '[E] Inspect photograph (00:17)',
      distance: 2.35,
      onInteract: () => {
        trainState.foundPhoto0017 = true;
        saveTrainState();
        window.HeliosAudio.paperRustle();
        if (window.HeliosOS && window.HeliosOS.syncHUD) window.HeliosOS.syncHUD();
        openInspection(
          'Printed photograph · 00:17',
          `
            <div style="margin-bottom:10px; border:1px solid #353a42; background:#0b0e12; overflow:hidden;">
              <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Train_window_person_reading_(Unsplash).jpg" alt="Passenger inside sleeper carriage at 00:17" style="display:block; width:100%; max-height:240px; object-fit:cover; filter:contrast(1.08) saturate(0.72);" />
            </div>
            <div class="paper-receipt">
              <div class="ticket-title">STAMPED ON BACK · 25 DEC 2025 · 00:17</div>
              <div class="ticket-row"><span>Location</span><strong>Night Express 407 · Car 04</strong></div>
              <div class="ticket-row"><span>Note</span><strong>Clara Vale still aboard — 17 minutes after Halewick</strong></div>
            </div>
            <p class="inspect-clue-note">The official passenger record claims she got off at Halewick at midnight, where the train never stopped.</p>
          `
        );
      }
    });

    // Dim warm Compartment 11 practical ceiling light (spills out through ajar door)
    compLight = new THREE.PointLight('#e69d52', 1.15, 5.2, 1.9);
    compLight.position.set(1.92, 2.12, -5.6);
    compLight.castShadow = true;
    compLight.shadow.mapSize.width = 512;
    compLight.shadow.mapSize.height = 512;
    scene.add(compLight);
    // Subtle warm spill at Compartment 11 threshold + floor light wedge onto corridor carpet
    const spillLight = new THREE.PointLight('#e09446', 0.52, 2.8, 1.9);
    spillLight.position.set(0.66, 1.05, -5.58);
    scene.add(spillLight);
    addMesh(new THREE.PlaneGeometry(1.15, 0.72), new THREE.MeshBasicMaterial({
      color: '#d88c3c', transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.AdditiveBlending
    }), 0.22, 0.012, -5.45, -Math.PI / 2, 0, 0, false, false);
    addMesh(new THREE.CylinderGeometry(0.15, 0.18, 0.05, 16), matBrass, 1.95, 2.49, -5.6);
    addMesh(new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matDomeGlass, 1.95, 2.46, -5.6, Math.PI);

    // Practical vintage brass banker's desk lamp beside the laptop on Compartment 11 desk
    addMesh(new THREE.CylinderGeometry(0.055, 0.068, 0.02, 14), matBrass, 2.88, 0.79, -5.92);
    addMesh(new THREE.CylinderGeometry(0.01, 0.012, 0.26, 10), matBrass, 2.88, 0.92, -5.92);
    const bankerShadeMat = new THREE.MeshStandardMaterial({
      color: '#1b4730', emissive: '#1e5232', emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.2
    });
    addMesh(new THREE.CylinderGeometry(0.045, 0.085, 0.09, 12), bankerShadeMat, 2.84, 1.05, -5.89, 0.2, 0, 0.35);
    const deskLampLight = new THREE.PointLight('#f0a854', 0.65, 2.1, 2.0);
    deskLampLight.position.set(2.74, 1.0, -5.82);
    scene.add(deskLampLight);

    // Tufted Brown Leather Sleeper Berth (south wall, x: 1.05 to 2.95, z: -4.1 to -4.9)
    addMesh(new THREE.BoxGeometry(1.92, 0.42, 0.78), matLeather, 2.02, 0.24, -4.46, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(1.92, 0.68, 0.14), matLeather, 2.02, 0.76, -4.14, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(1.96, 0.07, 0.16), matWalnut, 2.02, 1.13, -4.14);

    // 3D Folded Dark Charcoal Wool Overcoat draped on the leather berth!
    const coatGroup = new THREE.Group();
    coatGroup.position.set(1.75, 0.47, -4.52);
    const coatBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.46), matCoat);
    coatBody.rotation.y = 0.18;
    const coatFold = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.34), matCoat);
    coatFold.position.set(0.08, 0.06, -0.04);
    coatFold.rotation.y = -0.12;
    const coatSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), matCoat);
    coatSleeve.position.set(-0.24, -0.1, 0.22);
    coatSleeve.rotation.x = 0.22;
    coatGroup.add(coatBody, coatFold, coatSleeve);
    scene.add(coatGroup);

    const onInspectCoat = () => {
      trainState.foundCoat = true;
      saveTrainState();
      window.HeliosAudio.paperRustle();
      if (!trainState.scare1Done) pendingScare = 1;
      openInspection(
        'Coat pocket',
        `
          <p>Damp charcoal wool. Inside the inner pocket is a torn ticket dated one year ago.</p>
          <div class="paper-receipt">
            <div class="ticket-title">TORN NIGHT EXPRESS TICKET</div>
            <div class="ticket-row"><span>Passenger</span><strong>Clara Vale</strong></div>
            <div class="ticket-row"><span>Date</span><strong>24 DEC 2025</strong></div>
            <div class="ticket-row"><span>Service / Seat</span><strong>407 · Car 04 · Compartment 11 · Seat 02</strong></div>
          </div>
          <p class="inspect-clue-note">Punched date: 24.12.25.</p>
        `
      );
    };
    [coatBody, coatFold, coatSleeve].forEach((m, ci) => {
      registerInteractable(m, {
        id: ci === 0 ? 'coat_pocket' : `coat_pocket_${ci}`,
        getLabel: () => '[E] Search wool coat pocket',
        distance: 2.5,
        onInteract: onInspectCoat
      });
    });

    // Overhead Wire Luggage Rack with snapped leather strap
    const rackFrame = addMesh(new THREE.BoxGeometry(1.75, 0.04, 0.42), matDarkMetal, 2.02, 2.02, -4.28);
    addMesh(new THREE.BoxGeometry(0.04, 0.28, 0.03), matLeather, 1.48, 1.88, -4.46, 0, 0, 0.15);
    registerInteractable(rackFrame, {
      id: 'luggage_rack',
      getLabel: () => '[E] Inspect overhead luggage rack',
      distance: 2.4,
      onInteract: () => {
        window.HeliosAudio.click();
        openInspection(
          'Overhead luggage rack',
          `<p>The wire luggage rack is empty except for a snapped leather strap. Whoever had Compartment 11 stepped out without taking their coat or workstation.</p>`
        );
      }
    });

    // Green-Felt Walnut Window Desk (x = +2.74, z = -5.6, y = 0.74)
    addMesh(new THREE.BoxGeometry(0.76, 0.06, 0.96), matWalnut, 2.75, 0.74, -5.6, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(0.64, 0.015, 0.84), matBaize, 2.74, 0.775, -5.6, 0, 0, 0, false, true);
    addMesh(new THREE.BoxGeometry(0.68, 0.16, 0.88), matWalnut, 2.77, 0.63, -5.6);
    addMesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), matWalnut, 2.45, 0.28, -5.22);
    addMesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), matWalnut, 2.45, 0.28, -5.98);

    // Animated pull-out desk drawer + peeking cream sleeper ticket!
    drawer11Group = new THREE.Group();
    drawer11Group.position.set(2.42, 0.64, -5.6);
    const drawerFace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.62), matWalnut);
    const drawerKeyhole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.025), matBrass);
    drawerKeyhole.position.set(-0.01, 0, 0);
    const ticketStub = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.008, 0.11), matPaper);
    ticketStub.position.set(-0.05, 0.055, 0.04);
    ticketStub.rotation.y = 0.24;
    drawer11Group.add(drawerFace, drawerKeyhole, ticketStub);
    scene.add(drawer11Group);

    const inspectDrawer = () => {
      const osVaultOpen = Boolean(window.HeliosOS && window.HeliosOS.getState().vaultDecrypted);
      if (!trainState.foundOriginalLog && !osVaultOpen) {
        drawer11Target = 0.05;
        window.HeliosAudio.latchClick();
        openInspection('Desk drawer', '<p>The drawer catches on something pressed flat beneath the wooden lining. You have no reason to force it yet.</p>');
        return;
      }
      drawer11Target = 0.22;
      window.HeliosAudio.paperRustle();
      const alreadyTaken = trainState.foundNoraStatement;
      openInspection(
        'Statement 14-B · desk drawer',
        `
          <p>A folded carbon copy pressed flat beneath the drawer lining.</p>
          <div class="paper-note"><div class="handwritten-note">STATEMENT 14-B<br>Witness: Nora Vale<br>Date: 25 DEC 2025<br><br>“I heard nothing.”<br><br>Signed: N. Vale</div></div>
          <p class="inspect-clue-note">Your signature. Dated the morning after Clara vanished.</p>
          ${
            alreadyTaken
              ? ''
              : '<div style="margin-top:12px;"><button class="flat-btn flat-btn-solid" id="btn-take-statement" type="button">Keep Statement 14-B</button></div>'
          }
        `
      );
      const takeBtn = document.getElementById('btn-take-statement');
      if (takeBtn) {
        takeBtn.addEventListener('click', () => {
          trainState.foundNoraStatement = true;
          saveTrainState();
          window.HeliosAudio.clue();
          if (window.HeliosOS) {
            window.HeliosOS.syncHUD();
            window.HeliosOS.refreshAllOpenApps();
          }
          closeInspection();
        });
      }
    };
    registerInteractable(drawerFace, {
      id: 'desk_drawer',
      getLabel: () => '[E] Open desk drawer',
      distance: 2.3,
      onInteract: inspectDrawer
    });
    registerInteractable(ticketStub, {
      id: 'desk_ticket',
      getLabel: () => '[E] Inspect old ticket stub',
      distance: 2.3,
      onInteract: () => {
        window.HeliosAudio.paperRustle();
        openInspection('Old ticket stub', '<p>A faded East Quay platform stub wedged in the desk seam. Nothing is written on the back.</p>');
      }
    });

    // PHYSICAL 3D OPEN CORPORATE LAPTOP ON THE GREEN-FELT DESK!
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(2.74, 0.785, -5.56);
    laptopGroup.rotation.y = -Math.PI / 2 + 0.16; // facing naturally toward compartment center

    const chassisMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.36, metalness: 0.62 });
    const keysMat = new THREE.MeshStandardMaterial({ color: '#0f1217', roughness: 0.72, metalness: 0.15 });

    const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.24), chassisMat);
    laptopBase.castShadow = true;
    const keyDeck = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.005, 0.12), keysMat);
    keyDeck.position.set(0, 0.01, -0.025);
    const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.004, 0.065), keysMat);
    trackpad.position.set(0, 0.01, 0.072);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.01, -0.115);
    lidPivot.rotation.x = -0.26; // naturally open ~105 degrees when unlocked/accessible
    laptopLidPivot = lidPivot;
    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.23, 0.012), chassisMat);
    lidBack.position.set(0, 0.115, 0);
    lidBack.castShadow = true;

    laptopScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.335, 0.205),
      M.createLaptopScreenMaterial(trainState.laptopUnlocked)
    );
    laptopScreenMesh.position.set(0, 0.115, 0.008);
    lidPivot.add(lidBack, laptopScreenMesh);

    laptopGroup.add(laptopBase, keyDeck, trackpad, lidPivot);

    // Small, tactile hardware details: individual keycaps, hinges and a taped webcam.
    // These are intentionally restrained; the close inspection camera makes them readable.
    const keycapMat = new THREE.MeshStandardMaterial({ color: '#252a31', roughness: 0.78, metalness: 0.08 });
    const keyHighlightMat = new THREE.MeshStandardMaterial({ color: '#3a4048', roughness: 0.7, metalness: 0.06 });
    for (let row = 0; row < 4; row++) {
      const cols = row === 3 ? 7 : 11;
      for (let col = 0; col < cols; col++) {
        const x = (col - (cols - 1) / 2) * 0.026;
        const z = -0.068 + row * 0.022;
        const key = new THREE.Mesh(
          new THREE.BoxGeometry(row === 3 && col === 3 ? 0.052 : 0.019, 0.004, 0.014),
          (row === 0 && col === 0) || (row === 3 && col === 3) ? keyHighlightMat : keycapMat
        );
        key.position.set(x, 0.014, z);
        key.castShadow = true;
        laptopGroup.add(key);
      }
    }

    // Two visible hinge barrels and a tiny webcam strip covered with black tape.
    [-0.135, 0.135].forEach((x) => {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.045, 10), matDarkMetal);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(x, 0.018, -0.111);
      laptopGroup.add(hinge);
    });
    const webcamTape = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.009, 0.003),
      new THREE.MeshStandardMaterial({ color: '#111315', roughness: 0.9 })
    );
    webcamTape.position.set(0, 0.222, 0.012);
    lidPivot.add(webcamTape);
    const webcamDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.004, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#5b6671' })
    );
    webcamDot.position.set(0.04, 0.222, 0.012);
    lidPivot.add(webcamDot);

    // A real printed inventory strip on the palm rest, not a floating UI label.
    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 512;
    tagCanvas.height = 128;
    const tagCtx = tagCanvas.getContext('2d');
    tagCtx.fillStyle = '#d6d0c1';
    tagCtx.fillRect(0, 0, tagCanvas.width, tagCanvas.height);
    tagCtx.strokeStyle = '#8b8374';
    tagCtx.lineWidth = 5;
    tagCtx.strokeRect(5, 5, 502, 118);
    tagCtx.fillStyle = '#24272b';
    tagCtx.font = '600 31px system-ui, sans-serif';
    tagCtx.fillText('NIGHTLINE TRANSIT  /  LOCAL', 20, 48);
    tagCtx.font = '28px ui-monospace, monospace';
    tagCtx.fillText('USER_02     CAR 04', 20, 91);
    const tagTexture = new THREE.CanvasTexture(tagCanvas);
    if (THREE.sRGBEncoding) tagTexture.encoding = THREE.sRGBEncoding;
    const inventoryTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.104, 0.026),
      new THREE.MeshBasicMaterial({ map: tagTexture, side: THREE.DoubleSide })
    );
    inventoryTag.rotation.x = -Math.PI / 2;
    inventoryTag.position.set(-0.119, 0.017, 0.078);
    laptopGroup.add(inventoryTag);

    scene.add(laptopGroup);

    // Real soft screen glow on green desk felt.
    laptopLight = new THREE.PointLight('#7ea6cc', 0.48, 1.75, 2.0);
    laptopLight.position.set(2.55, 0.96, -5.54);
    scene.add(laptopLight);

    const onInteractLaptop = () => {
      if (!canAccessLaptop()) {
        window.HeliosAudio.latchClick();
        openInspection('Laptop · USER_02', '<p>The screen stays dark. Check Elias’s corridor note and Seat 02 first.</p>');
        return;
      }
      beginLaptopZoom();
    };
    registerInteractable(laptopScreenMesh, {
      id: 'desk_laptop',
      getLabel: () => trainState.laptopUnlocked
        ? '[E] Open laptop'
        : canAccessLaptop()
        ? '[E] Open laptop (USER_02)'
        : '[E] Check laptop',
      distance: 2.45,
      onInteract: onInteractLaptop
    });
    registerInteractable(laptopBase, {
      id: 'desk_laptop_base',
      getLabel: () => trainState.laptopUnlocked
        ? '[E] Open laptop'
        : canAccessLaptop()
        ? '[E] Open laptop (USER_02)'
        : '[E] Check laptop',
      distance: 2.45,
      onInteract: onInteractLaptop
    });
    registerInteractable(inventoryTag, {
      id: 'laptop_asset_tag',
      getLabel: () => '[E] Read inventory label',
      distance: 1.35,
      onInteract: () => {
        trainState.inspectedAssetTag = true;
        saveTrainState();
        window.HeliosAudio.paperRustle();
        openInspection(
          'Asset label',
          '<div class="paper-receipt"><div class="ticket-title">NIGHTLINE TRANSIT · LOCAL WORKSTATION</div><div class="ticket-row"><span>Account</span><strong>USER_02</strong></div><div class="ticket-row"><span>Assigned</span><strong>Car 04 · Seat 02</strong></div></div><p class="inspect-clue-note">Elias left the machine logged to USER_02.</p>'
        );
      }
    });
    registerInteractable(trackpad, {
      id: 'laptop_trackpad',
      getLabel: () => '[E] Examine trackpad',
      distance: 1.35,
      onInteract: () => {
        trainState.inspectedTrackpad = true;
        saveTrainState();
        openInspection(
          'Trackpad surface',
          '<p>A narrow clean arc cuts through the dust beside the trackpad. The rest of the palm rest has a fine film of compartment dust.</p><p class="inspect-clue-note">The laptop was used recently, after it had been left on this desk. There are no readable fingerprints to identify the user.</p>'
        );
      }
    });

    // North bench/bolster inside Compartment 11 (z = -6.78)
    addMesh(new THREE.BoxGeometry(1.85, 0.42, 0.72), matLeather, 2.0, 0.24, -6.76, 0, 0, 0, true, true);
    addMesh(new THREE.BoxGeometry(1.85, 0.65, 0.12), matLeather, 2.0, 0.74, -7.08);
    // Brass coat hooks on wall beside window
    [1.45, 1.72].forEach((hy) => {
      addMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8), matBrass, 3.1, hy, -4.62, 0, 0, Math.PI / 2);
    });

    /* ----------------------------------------------------------------------
       E. SOLID WALKABLE COLLISION MAP (EXACT INVISIBLE BOX COLLIDERS)
       ---------------------------------------------------------------------- */
    colliders.length = 0;
    platformColliders = [];
    trainColliders = [];

    const addPlatformCollider = (minX, maxX, minZ, maxZ, tag) => {
      const c = addBoxCollider(minX, maxX, minZ, maxZ, tag);
      c.active = false;
      platformColliders.push(c);
      return c;
    };
    const addTrainCollider = (minX, maxX, minZ, maxZ, tag) => {
      const c = addBoxCollider(minX, maxX, minZ, maxZ, tag);
      c.active = true;
      trainColliders.push(c);
      return c;
    };

    // --- PLATFORM COLLIDERS (matching visible stone edge, pillars, bench & carriage skin) ---
    addPlatformCollider(-6.50, -6.12, -12.2, 4.4, 'platform_west_edge');
    addPlatformCollider(-6.50, -0.78, 4.00, 4.40, 'platform_south_edge');
    addPlatformCollider(-6.50, -0.78, -12.2, -11.8, 'platform_north_edge');
    // Carriage exterior wall aligned to visual open doorway (z: -0.05 to +1.08, width 1.13m)
    addPlatformCollider(-1.04, -0.78, -12.2, -0.05, 'carriage_skin_north');
    addPlatformCollider(-1.04, -0.78, 1.08, 4.40, 'carriage_skin_south');
    // Canopy pillars along x = -5.2
    [2.5, -1.5, -5.5, -9.5].forEach((pz, i) => {
      addPlatformCollider(-5.31, -5.09, pz - 0.11, pz + 0.11, `platform_pillar_${i + 1}`);
    });
    // Ticket bench at (-1.72, 2.66), size 0.72 x 0.42
    addPlatformCollider(-2.08, -1.36, 2.45, 2.87, 'platform_ticket_bench');

    // --- TRAIN INTERIOR COLLIDERS (Car 04 Corridor + Compartment 11 + Car 05 Dining Car) ---
    // Corridor west wall (full solid once inside train) & south bulkhead (full solid)
    addTrainCollider(-1.40, -0.78, -12.74, 1.55, 'corridor_left_wall');
    addTrainCollider(-1.40, 1.00, 1.34, 1.75, 'corridor_south_wall');

    // North vestibule bulkhead flanking widened 1.04m doorway (x: -0.52 to +0.52)
    // Also seals the Dining Car's south flanking walls cleanly.
    addTrainCollider(-2.40, -0.52, -12.74, -12.50, 'corridor_north_left');
    addTrainCollider(0.52, 2.40, -12.74, -12.50, 'corridor_north_right');
    diningDoorCollider = addTrainCollider(-0.52, 0.52, -12.70, -12.52, 'dining_door');
    diningDoorCollider.active = !diningDoorOpen;

    // Right corridor bulkhead split around Compartment 11 doorway (z: -5.06 to -6.14, width 1.08m)
    addTrainCollider(0.77, 0.90, -5.06, 1.55, 'bulkhead_south');
    addTrainCollider(0.77, 0.90, -12.74, -6.14, 'bulkhead_north');
    door11Collider = addTrainCollider(0.74, 0.94, -6.14, -5.06, 'door_11');
    door11Collider.active = !door11Open;

    // Compartment 11 walls & furniture (matching visible berths & desk)
    addTrainCollider(3.12, 3.55, -7.40, -3.80, 'comp_east');
    addTrainCollider(0.78, 3.40, -4.08, -3.80, 'comp_south_wall');
    addTrainCollider(0.78, 3.40, -7.40, -7.12, 'comp_north_wall');
    addTrainCollider(1.04, 3.12, -4.86, -4.06, 'comp_south_berth');
    addTrainCollider(1.04, 3.12, -7.14, -6.38, 'comp_north_berth');
    addTrainCollider(2.36, 3.14, -6.10, -5.10, 'comp_desk');

    // Dining Car outer walls
    addTrainCollider(-2.55, -2.22, -24.15, -12.65, 'dining_left_wall');
    addTrainCollider(2.22, 2.55, -24.15, -12.65, 'dining_right_wall');
    addTrainCollider(-2.55, 2.55, -24.30, -23.94, 'dining_far_wall');

    // Dining Car side booths (leaving a wide 1.64m central aisle x: -0.82..+0.82)
    [
      { side: -1, z: -15.4, id: 'dining_booth_left_1' },
      { side: 1, z: -15.4, id: 'dining_booth_right_1' },
      { side: -1, z: -18.35, id: 'dining_booth_left_2' },
      { side: 1, z: -18.35, id: 'dining_booth_right_2' },
      { side: -1, z: -21.3, id: 'dining_booth_left_3' }
    ].forEach((b) => {
      if (b.side < 0) addTrainCollider(-2.22, -0.88, b.z - 0.90, b.z + 0.90, b.id);
      else addTrainCollider(0.88, 2.22, b.z - 0.90, b.z + 0.90, b.id);
    });
    // Dining Car sideboard on rear right
    addTrainCollider(1.24, 2.22, -22.92, -21.58, 'dining_sideboard');
  }

  function setAreaColliders(isPlatform) {
    platformColliders.forEach((c) => { c.active = isPlatform; });
    trainColliders.forEach((c) => {
      if (c === door11Collider) c.active = !isPlatform && !door11Open;
      else if (c === diningDoorCollider) c.active = !isPlatform && !diningDoorOpen;
      else c.active = !isPlatform;
    });
  }

  /* ========================================================================
     COLLISION SOLVER (Multi-pass Circle vs AABB with smooth wall sliding)
     ======================================================================== */
  function resolveSinglePass(rx, rz) {
    for (let iter = 0; iter < 4; iter++) {
      let pushed = false;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (!c.active) continue;
        const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          pushed = true;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = PLAYER_RADIUS - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            // Center is inside the box: eject along minimum penetration axis
            const penLeft = Math.abs(rx - c.minX);
            const penRight = Math.abs(c.maxX - rx);
            const penNorth = Math.abs(rz - c.minZ);
            const penSouth = Math.abs(c.maxZ - rz);
            const minPen = Math.min(penLeft, penRight, penNorth, penSouth);
            if (minPen === penLeft) rx = c.minX - PLAYER_RADIUS;
            else if (minPen === penRight) rx = c.maxX + PLAYER_RADIUS;
            else if (minPen === penNorth) rz = c.minZ - PLAYER_RADIUS;
            else rz = c.maxZ + PLAYER_RADIUS;
          }
        }
      }
      if (!pushed) break;
    }
    return { x: rx, z: rz };
  }

  function resolveMovement(nx, nz, fromX = player.x, fromZ = player.z) {
    const totalDx = nx - fromX;
    const totalDz = nz - fromZ;
    const totalDist = Math.hypot(totalDx, totalDz);
    const steps = Math.max(1, Math.ceil(totalDist / 0.1));
    let rx = fromX;
    let rz = fromZ;
    for (let s = 1; s <= steps; s++) {
      rx += totalDx / steps;
      rz += totalDz / steps;
      const res = resolveSinglePass(rx, rz);
      rx = res.x;
      rz = res.z;
    }
    return { x: rx, z: rz };
  }

  /* ========================================================================
     CAMERA WALL-CLIPPING CLAMP (2D Slab Raycast vs Active Box Colliders)
     ======================================================================== */
  function raySegmentBoxT(ax, az, bx, bz, minX, maxX, minZ, maxZ) {
    const dx = bx - ax;
    const dz = bz - az;
    let tmin = 0.0;
    let tmax = 1.0;

    if (Math.abs(dx) < 1e-7) {
      if (ax < minX || ax > maxX) return 1.0;
    } else {
      let t1 = (minX - ax) / dx;
      let t2 = (maxX - ax) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    if (Math.abs(dz) < 1e-7) {
      if (az < minZ || az > maxZ) return 1.0;
    } else {
      let t1 = (minZ - az) / dz;
      let t2 = (maxZ - az) / dz;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    return tmin >= 0 && tmin <= 1 ? tmin : 1.0;
  }

  function computeSafeCameraPosition(ax, ay, az, desX, desY, desZ) {
    const CAM_MARGIN = 0.16;
    let bestT = 1.0;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.active) continue;
      // Ignore low furniture colliders that sit below camera height (desks, berths, benches, booths)
      if (
        c.tag.includes('bench') ||
        c.tag.includes('berth') ||
        c.tag.includes('desk') ||
        c.tag.includes('booth') ||
        c.tag.includes('sideboard')
      ) continue;
      const t = raySegmentBoxT(
        ax, az, desX, desZ,
        c.minX - CAM_MARGIN, c.maxX + CAM_MARGIN,
        c.minZ - CAM_MARGIN, c.maxZ + CAM_MARGIN
      );
      if (t < bestT) bestT = t;
    }
    const safeT = Math.max(0.28, bestT);
    const sx = ax + (desX - ax) * safeT;
    const sy = Math.max(0.55, Math.min(2.30, ay + (desY - ay) * safeT));
    const sz = az + (desZ - az) * safeT;
    return { x: sx, y: sy, z: sz, t: safeT };
  }

  function lerpAngle(current, target, alpha) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, alpha);
  }

  function triggerScriptedScare(scareNum) {
    if (scareNum === 1 && !trainState.scare1Done) {
      trainState.scare1Done = true;
      saveTrainState();
      if (window.HeliosAudio.playCorridorFootstepsStop) window.HeliosAudio.playCorridorFootstepsStop();
      corridorFlickerUntil = elapsed + 0.45;
      if (els.controlsHint) {
        els.controlsHint.classList.remove('faded');
        els.controlsHint.textContent = 'Footsteps stop outside the door.';
      }
    } else if (scareNum === 2 && !trainState.scare2Done) {
      trainState.scare2Done = true;
      saveTrainState();
      if (window.HeliosAudio.playDoorCreak) window.HeliosAudio.playDoorCreak();
      if (door11Open) door11Target = 0.86;
      else door11Target = 0.34;
      compFlickerUntil = elapsed + 0.32;
      if (els.controlsHint) {
        els.controlsHint.classList.remove('faded');
        els.controlsHint.textContent = 'The door shifts on its rail.';
      }
    } else if (scareNum === 3 && !trainState.scare3Done) {
      trainState.scare3Done = true;
      saveTrainState();
      if (window.HeliosAudio.playDoorCreak) window.HeliosAudio.playDoorCreak();
      if (window.HeliosAudio.latchClick) window.HeliosAudio.latchClick();
      if (els.controlsHint) {
        els.controlsHint.classList.remove('faded');
        els.controlsHint.textContent = 'A latch clicks behind you.';
      }
    }
  }

  /* ========================================================================
     MODES & CINEMATIC TRANSITIONS
     ======================================================================== */
  function setMode(nextMode) {
    mode = nextMode;
    const isTitle = mode === 'title';
    const isBoarding = mode === 'boarding';
    const isPlatform = mode === 'platform';
    const isLaptopInspect = mode === 'laptop_inspect';
    const isInteractive = mode === 'explore' || isLaptopInspect || isPlatform;

    if (els.stage) els.stage.classList.toggle('is-title', isTitle);
    if (els.titleLayer) els.titleLayer.classList.toggle('hidden', !isTitle);
    if (els.boardingSub) {
      els.boardingSub.classList.toggle('hidden', !(isBoarding || isPlatform));
      els.boardingSub.classList.toggle('platform-whisper', isPlatform);
    }
    if (els.topbar) els.topbar.classList.toggle('hidden', !isInteractive);
    if (els.reticle) els.reticle.classList.toggle('hidden', !isInteractive);
    if (els.controlsHint) {
      els.controlsHint.classList.toggle('hidden', !isInteractive);
      els.controlsHint.textContent = isLaptopInspect
        ? 'Mouse look · E inspect · Esc back'
        : isPlatform
          ? 'WASD walk · Mouse look · Walk through the open carriage door'
          : 'WASD move · Mouse look · E interact · Esc release cursor';
    }
    if (isPlatform && els.sceneTitle) els.sceneTitle.textContent = 'Central Rail Hub · Platform 4';
    if (isLaptopInspect && els.sceneTitle) els.sceneTitle.textContent = 'Compartment 11 · Workstation';

    // All scenes render as live Three.js geometry; no still-image layer covers the world.
    if (els.cinemaLayer) els.cinemaLayer.classList.add('hidden');

    if (!isInteractive && document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) {}
    }

    if (protagonist) protagonist.visible = isTitle || isPlatform || mode === 'explore';
    syncResumeButton();
    syncSoundButton();
  }

  function startBoardingCinematic() {
    window.HeliosAudio.ensureContext();
    window.HeliosAudio.startStationAmbience('platform');
    if (window.HeliosAudio.distantHorn) window.HeliosAudio.distantHorn();
    window.HeliosAudio.click();

    // Fresh run from title screen starts cleanly at Clues: 0 / 5
    trainState = defaultTrainState();
    trainState.currentScene = 'platform';
    trainState.enteredTrain = false;
    saveTrainState();
    if (window.HeliosOS && window.HeliosOS.resetState) {
      window.HeliosOS.resetState({ silent: true });
    }
    setAreaColliders(true);
    outerDoorTarget = -Math.PI;
    if (outerDoorGroup) outerDoorGroup.rotation.y = -Math.PI;
    player.x = -5.62;
    player.z = 1.05;
    player.yaw = -Math.PI / 2;
    characterYaw = Math.PI / 2;
    player.pitch = -0.04;
    player.hasMoved = false;
    keys.w = keys.a = keys.s = keys.d = false;
    if (els.boardingText) els.boardingText.textContent = 'Platform 4. Car 04 is lit.';
    setMode('platform');
    updateLocationLabel();
  }

  function boardTrain() {
    if (mode !== 'platform') return;
    if (!trainState.ticketChecked) {
      if (els.controlsHint) els.controlsHint.textContent = 'Check the ticket on the bench first.';
      return;
    }
    window.HeliosAudio.latchClick();
    if (window.HeliosAudio.playDoorCreak) window.HeliosAudio.playDoorCreak();
    outerDoorTarget = 0;
    setMode('transition');
    const enter = () => {
      finishBoarding();
    };
    if (els.fade && window.gsap && !prefersReducedMotion()) {
      window.gsap.killTweensOf(els.fade);
      window.gsap.to(els.fade, { opacity: 1, duration: 0.22, ease: 'power1.in', onComplete: () => {
        enter();
        window.gsap.to(els.fade, { opacity: 0, duration: 0.48, delay: 0.08, ease: 'power1.out' });
      }});
    } else {
      if (els.fade) els.fade.style.opacity = '0';
      enter();
    }
  }

  function finishBoarding() {
    trainState.enteredTrain = true;
    trainState.currentScene = 'corridor';
    saveTrainState();
    setAreaColliders(false);
    window.HeliosAudio.startStationAmbience('train');

    // Start the exterior door visibly open behind Nora, then animate it swinging shut mechanically.
    if (outerDoorGroup) outerDoorGroup.rotation.y = -1.28;
    outerDoorTarget = 0;
    outerDoorClosingSoundPending = true;
    if (window.HeliosAudio.playDoorCreak) window.HeliosAudio.playDoorCreak();

    player.x = -0.06;
    player.z = 0.65;
    player.yaw = 0.0;
    characterYaw = Math.PI;
    player.pitch = -0.05;
    boardedAt = elapsed;
    distantMetalPlayed = false;
    setMode('explore');
    updateLocationLabel();
  }

  function beginLaptopZoom() {
    if (mode !== 'explore') return;
    window.HeliosAudio.ensureContext();
    window.HeliosAudio.latchClick();

    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) {}
    }

    setMode('laptop_zoom');
    // Smooth 3D camera dolly straight toward the physical laptop screen on the green desk!
    const targetPos = { x: 2.34, y: 1.0, z: -5.49 };
    const lookPoint = new THREE.Vector3(2.74, 0.9, -5.56);

    if (trainState.laptopUnlocked) {
      hide();
      if (onUnlockLaptop) onUnlockLaptop(true);
      return;
    }

    setMode('laptop_inspect');
    if (window.gsap && !prefersReducedMotion()) {
      window.gsap.to(camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 0.32,
        ease: 'power1.out',
        onUpdate: () => camera.lookAt(lookPoint)
      });
    } else {
      camera.position.set(targetPos.x, targetPos.y, targetPos.z);
      camera.lookAt(lookPoint);
    }
    openLaptopPrompt();
  }

  function openInspection(title, htmlContent) {
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) {}
    }
    els.inspectTitle.textContent = title;
    els.inspectBody.innerHTML = htmlContent;
    els.scrim.classList.remove('hidden');
  }

  function closeInspection() {
    if (els.scrim) els.scrim.classList.add('hidden');
    if (els.inspectBody) els.inspectBody.innerHTML = '';
    if (mode === 'laptop_zoom' || mode === 'laptop_inspect') {
      setMode('explore');
      updateRaycastTarget();
    }
    if (pendingScare) {
      const scareToRun = pendingScare;
      pendingScare = null;
    outerDoorRattleUntil = 0;
    distantMetalPlayed = false;
    viktorShadowDismissed = false;
    if (viktorShadowGroup) {
      viktorShadowGroup.position.set(0.06, 0, -13.12);
      viktorShadowGroup.visible = false;
    }
    if (door12Group) door12Group.position.z = -9.0;
      window.setTimeout(() => {
        if (mode === 'explore') triggerScriptedScare(scareToRun);
      }, 650);
    }
  }

  function openLaptopPrompt() {
    openInspection(
      'Laptop display — USER_02',
      `
        <p>The display wakes to a local account. A muted train announcement leaks through the speakers; the login field is waiting.</p>
        <div class="laptop-login-box">
          <div class="device-status-row"><span>Power adapter</span><strong>Disconnected</strong></div>
          <label for="train-laptop-pw">Password</label>
          <form id="train-laptop-form" class="laptop-login-form" autocomplete="off">
            <input id="train-laptop-pw" class="laptop-pw-input" type="text" placeholder="Enter password" />
            <button class="flat-btn flat-btn-solid" type="submit">Unlock</button>
          </form>
          <div id="train-laptop-err" class="laptop-pw-error" role="status" aria-live="polite"></div>
        </div>
        <p class="inspect-clue-note">Elias’s note: use the date on Clara’s torn ticket, not tonight’s ticket. Six digits, day then month then year.</p>
      `
    );

    const form = document.getElementById('train-laptop-form');
    const input = document.getElementById('train-laptop-pw');
    const errEl = document.getElementById('train-laptop-err');
    if (input) input.focus();

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const entered = (input.value || '').trim().toUpperCase().replace(/[\s-]/g, '');
        if (entered === LAPTOP_PASSWORD) {
          trainState.laptopUnlocked = true;
          saveTrainState();
          syncResumeButton();
          window.HeliosAudio.boot();
          closeInspection();
          hide();
          if (onUnlockLaptop) onUnlockLaptop(false);
        } else {
          window.HeliosAudio.error();
          errEl.textContent = 'The date does not match. Check the torn ticket in the coat pocket.';
        }
      });
    }
  }

  function updateLocationLabel() {
    if (!els.sceneTitle) return;
    if (mode === 'platform') {
      els.sceneTitle.textContent = 'Central Rail Hub · Platform 4';
      if (els.sceneTime) els.sceneTime.textContent = '23:08';
      trainState.currentScene = 'platform';
      saveTrainState();
      return;
    }
    if (player.z < -12.95) {
      els.sceneTitle.textContent = 'Dining Car · Car 05';
      if (els.sceneTime) els.sceneTime.textContent = '23:26';
      if (trainState.currentScene !== 'dining') {
        trainState.currentScene = 'dining';
        saveTrainState();
      }
    } else if (player.x > 0.92) {
      els.sceneTitle.textContent = 'Compartment 11 · Car 04';
      if (els.sceneTime) els.sceneTime.textContent = '23:18';
      if (!trainState.visitedCompartment) {
        trainState.visitedCompartment = true;
        trainState.currentScene = 'compartment';
        saveTrainState();
      }
    } else {
      els.sceneTitle.textContent = 'Car 04 · Corridor';
      if (els.sceneTime) els.sceneTime.textContent = '23:14';
      if (trainState.currentScene !== 'corridor') {
        trainState.currentScene = 'corridor';
        saveTrainState();
      }
    }
  }

  /* ========================================================================
     MAIN ANIMATION LOOP
     ======================================================================== */
  function animate() {
    animFrameId = requestAnimationFrame(animate);
    if (!renderer || !scene || !camera || mode === 'hidden') return;

    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    // 1. Rain shaders & falling 3D platform rain
    for (let i = 0; i < rainShaderMats.length; i++) {
      rainShaderMats[i].uniforms.uTime.value = elapsed;
    }
    if (rainDropMesh) {
      const arr = rainDropMesh.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dt * 7.8;
        arr[i + 4] -= dt * 7.8;
        if (arr[i + 4] < -0.45) {
          const ny = 3.8 + Math.random() * 0.6;
          arr[i + 1] = ny;
          arr[i + 4] = ny - 0.34;
        }
      }
      rainDropMesh.geometry.attributes.position.needsUpdate = true;
    }
    // Gentle drifting dust motes & rising tea steam wisps
    if (dustMotesMesh && !prefersReducedMotion()) {
      const dp = dustMotesMesh.geometry.attributes.position.array;
      for (let i = 0; i < dp.length; i += 3) {
        dp[i + 1] += Math.sin(elapsed * 0.6 + i) * dt * 0.012;
        dp[i] += Math.cos(elapsed * 0.4 + i) * dt * 0.008;
      }
      dustMotesMesh.geometry.attributes.position.needsUpdate = true;
    }
    if (teaSteamMesh && !prefersReducedMotion()) {
      const sp = teaSteamMesh.geometry.attributes.position.array;
      for (let i = 0; i < sp.length; i += 3) {
        sp[i + 1] += dt * 0.09;
        sp[i] += Math.sin(elapsed * 1.4 + i) * dt * 0.015;
        if (sp[i + 1] > 1.32) {
          sp[i] = 1.18 + (Math.random() - 0.5) * 0.05;
          sp[i + 1] = 0.97;
          sp[i + 2] = -18.35 + (Math.random() - 0.5) * 0.05;
        }
      }
      teaSteamMesh.geometry.attributes.position.needsUpdate = true;
    }
    if (compTeaSteamMesh && !prefersReducedMotion()) {
      const cp = compTeaSteamMesh.geometry.attributes.position.array;
      for (let i = 0; i < cp.length; i += 3) {
        cp[i + 1] += dt * 0.075;
        cp[i] += Math.sin(elapsed * 1.3 + i) * dt * 0.01;
        if (cp[i + 1] > 1.12) {
          cp[i] = 2.54 + (Math.random() - 0.5) * 0.035;
          cp[i + 1] = 0.87;
          cp[i + 2] = -5.90 + (Math.random() - 0.5) * 0.035;
        }
      }
      compTeaSteamMesh.geometry.attributes.position.needsUpdate = true;
    }
    if (mode === 'explore' && trainState.enteredTrain && !distantMetalPlayed && elapsed - boardedAt > 3.2) {
      distantMetalPlayed = true;
      if (window.HeliosAudio.playDistantMetalClank) window.HeliosAudio.playDistantMetalClank();
    }

    const noraPhotoSeen = Boolean(
      window.HeliosOS && window.HeliosOS.getState().taggedPhotoEvidence.includes('ev_nora_back')
    );
    // 2. Rare practical light flicker + noticeably colder, tighter atmosphere after NORA_2308.jpg
    if (!prefersReducedMotion() && elapsed >= nextRareFlickerAt) {
      corridorFlickerUntil = elapsed + 0.14;
      nextRareFlickerAt = elapsed + 20 + Math.random() * 12;
    }
    if (flickerLight) {
      const baseCorr = noraPhotoSeen ? 0.68 : 1.25;
      flickerLight.intensity = (!prefersReducedMotion() && elapsed < corridorFlickerUntil) ? 0.28 : baseCorr;
    }
    if (compLight) {
      const baseComp = noraPhotoSeen ? 0.78 : 1.15;
      compLight.intensity = (!prefersReducedMotion() && elapsed < compFlickerUntil) ? 0.32 : baseComp;
    }

    // Subtle environmental shifts implying Viktor's movement through the train
    if (door12Group) {
      const target12Z = trainState.foundOriginalLog ? -9.28 : -9.0;
      door12Group.position.z += (target12Z - door12Group.position.z) * Math.min(1, dt * 3.0);
    }
    if (viktorShadowGroup) {
      const shouldShow = mode === 'explore' && trainState.foundCorridorSlip && !diningDoorOpen && !viktorShadowDismissed;
      viktorShadowGroup.visible = shouldShow;
      if (shouldShow) {
        if (player.z < -8.2) {
          viktorShadowGroup.position.x += dt * 1.45;
          if (viktorShadowGroup.position.x > 1.35) {
            viktorShadowDismissed = true;
            viktorShadowGroup.visible = false;
          }
        } else if (!prefersReducedMotion()) {
          viktorShadowGroup.position.x = 0.06 + Math.sin(elapsed * 0.9) * 0.04;
        }
      }
    }

    // 3. Smooth sliding door, gentle moving-train door drift, exterior lock rattle & desk drawer
    if (door11Group) {
      door11Slide += (door11Target - door11Slide) * Math.min(1, dt * 6.5);
      const gentleDrift = (!door11Open && !prefersReducedMotion()) ? Math.sin(elapsed * 1.15) * 0.032 : 0;
      door11Group.position.z = -5.6 - door11Slide + gentleDrift;
    }
    if (drawer11Group) {
      drawer11Slide += (drawer11Target - drawer11Slide) * Math.min(1, dt * 7.5);
      drawer11Group.position.x = 2.42 - drawer11Slide;
    }
    if (diningDoorGroup) {
      diningDoorGroup.rotation.y += (diningDoorTarget - diningDoorGroup.rotation.y) * Math.min(1, dt * 5.2);
    }
    if (outerDoorGroup) {
      const rattling = !prefersReducedMotion() && elapsed < outerDoorRattleUntil;
      const rattleRot = rattling ? Math.sin(elapsed * 58) * 0.025 : 0;
      const stepRate = prefersReducedMotion() ? 1 : Math.min(1, dt * 3.4);
      outerDoorGroup.rotation.y += (outerDoorTarget - outerDoorGroup.rotation.y) * stepRate;
      if (outerDoorClosingSoundPending && Math.abs(outerDoorGroup.rotation.y - outerDoorTarget) < 0.04) {
        outerDoorGroup.rotation.y = outerDoorTarget;
        outerDoorClosingSoundPending = false;
        if (window.HeliosAudio.latchClick) window.HeliosAudio.latchClick();
      }
      if (rattling) outerDoorGroup.rotation.y = outerDoorTarget + rattleRot;
      if (outerDoorHandleMesh) {
        outerDoorHandleMesh.rotation.x = rattling ? Math.sin(elapsed * 64) * 0.24 : 0;
      }
    }
    // Keep laptop lid closed & dark until both corridor note + Seat 02 clue are found
    const laptopReady = canAccessLaptop();
    if (laptopLidPivot) {
      const targetLid = laptopReady ? -0.26 : -1.52;
      laptopLidPivot.rotation.x += (targetLid - laptopLidPivot.rotation.x) * Math.min(1, dt * 4.5);
    }
    if (laptopLight) {
      laptopLight.intensity = laptopReady ? 0.48 : 0.0;
    }
    if (laptopRecorderLed && laptopRecorderLed.material) {
      laptopRecorderLed.material.color.set('#8f493d');
    }

    // 4. Mode-specific camera & character behavior
    if (mode === 'title') {
      if (protagonist) {
        protagonist.visible = true;
        protagonist.position.set(-4.65, 0, 1.15);
        protagonist.rotation.y = Math.PI * 0.42;
      }
      if (characterMixer && !prefersReducedMotion()) {
        characterMixer.update(dt);
      }
      camera.position.set(-5.85, 1.88, 2.35);
      camera.lookAt(-0.95, 1.12, 0.52);
    } else if (mode === 'platform' || mode === 'explore' || mode === 'laptop_inspect') {
      const inspectOpen = els.scrim && !els.scrim.classList.contains('hidden');

      if (!inspectOpen && (mode === 'explore' || mode === 'platform')) {
        // Keyboard turning fallback (ArrowLeft / ArrowRight)
        if (keys.left) player.yaw += 1.85 * dt;
        if (keys.right) player.yaw -= 1.85 * dt;

        // WASD relative to camera yaw
        const fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
        const strafe = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);

        const prevX = player.x;
        const prevZ = player.z;
        let moveDirX = 0;
        let moveDirZ = 0;

        if (fwd !== 0 || strafe !== 0) {
          const len = Math.hypot(fwd, strafe);
          const nf = fwd / len;
          const ns = strafe / len;
          const sinY = Math.sin(player.yaw);
          const cosY = Math.cos(player.yaw);
          const vx = (-sinY * nf + cosY * ns) * MOVE_SPEED * dt;
          const vz = (-cosY * nf - sinY * ns) * MOVE_SPEED * dt;
          moveDirX = vx;
          moveDirZ = vz;
          const next = resolveMovement(player.x + vx, player.z + vz, prevX, prevZ);
          player.x = next.x;
          player.z = next.z;

          if (!player.hasMoved) {
            player.hasMoved = true;
            if (els.controlsHint) els.controlsHint.classList.add('faded');
          }
          updateLocationLabel();

          // Boarding trigger when Nora walks through the open Car 04 doorway (z: -0.02..1.05)
          if (mode === 'platform' && player.x > -0.96 && player.z > -0.02 && player.z < 1.05) {
            if (trainState.ticketChecked) {
              boardTrain();
            } else {
              player.x = Math.min(player.x, -1.08);
              if (els.controlsHint) {
                els.controlsHint.classList.remove('faded');
                els.controlsHint.textContent = 'Check the ticket on the bench first.';
              }
            }
          }
        }

        // Actual ground speed after collision resolution (prevents foot sliding!)
        const movedDist = Math.hypot(player.x - prevX, player.z - prevZ);
        const actualSpeed = dt > 0.0001 ? movedDist / dt : 0;
        const isActuallyMoving = actualSpeed > 0.14;

        // Smooth character turning toward movement direction (always seen from behind)
        const targetCharYaw = isActuallyMoving
          ? Math.atan2(player.x - prevX, player.z - prevZ)
          : (player.yaw + Math.PI);
        characterYaw = lerpAngle(characterYaw, targetCharYaw, Math.min(1, dt * 10));

        // Skeletal Idle/Walk animation + floor-synced footsteps
        if (characterMixer) {
          if (isActuallyMoving && !prefersReducedMotion()) {
            if (activeAnimName !== 'walk' && walkAction) {
              if (idleAction) idleAction.fadeOut(0.18);
              walkAction.reset().setEffectiveWeight(1).fadeIn(0.18).play();
              activeAnimName = 'walk';
            }
            if (walkAction) {
              walkAction.timeScale = Math.max(0.45, Math.min(1.45, actualSpeed / BASE_WALK_SPEED));
              const dur = walkAction.getClip().duration || 1.0;
              const phase = ((walkAction.time % dur) + dur) % dur / dur;
              if ((lastWalkPhase < 0.18 && phase >= 0.18) || (lastWalkPhase < 0.68 && phase >= 0.68)) {
                if (window.HeliosAudio.playFootstep) {
                  window.HeliosAudio.playFootstep(mode === 'platform' ? 'stone' : 'carpet');
                }
              }
              lastWalkPhase = phase;
            }
          } else if (activeAnimName !== 'idle' && idleAction) {
            if (walkAction) walkAction.fadeOut(0.2);
            idleAction.reset().setEffectiveWeight(1).fadeIn(0.2).play();
            activeAnimName = 'idle';
          }
          characterMixer.update(prefersReducedMotion() ? 0 : dt);
        }

        // Platform: wide cinematic 3rd-person silhouette of Nora in the rain.
        // Inside the narrow train: immersive First-Person view (no character head blocking the corridor).
        const isPlat = mode === 'platform';
        const forwardX = -Math.sin(player.yaw);
        const forwardZ = -Math.cos(player.yaw);
        const rightX = Math.cos(player.yaw);
        const rightZ = -Math.sin(player.yaw);

        if (isPlat) {
          if (protagonist) {
            protagonist.visible = true;
            protagonist.position.set(player.x, 0, player.z);
            protagonist.rotation.y = characterYaw;
          }
          const desiredDist = 2.95;
          const shoulderOffset = 0.45;
          const anchorY = 1.46;
          const desiredCamY = 1.92;
          const desX = player.x - forwardX * desiredDist + rightX * shoulderOffset;
          const desZ = player.z - forwardZ * desiredDist + rightZ * shoulderOffset;
          const safe = computeSafeCameraPosition(player.x, anchorY, player.z, desX, desiredCamY, desZ);

          const targetDist = Math.hypot(safe.x - player.x, safe.z - player.z);
          if (targetDist < camCurrentDist) camCurrentDist = targetDist;
          else camCurrentDist += (targetDist - camCurrentDist) * Math.min(1, dt * 8);

          const safeLen = Math.max(0.001, targetDist);
          const camX = player.x + ((safe.x - player.x) / safeLen) * camCurrentDist;
          const camZ = player.z + ((safe.z - player.z) / safeLen) * camCurrentDist;

          camera.position.set(camX, safe.y, camZ);
          camera.lookAt(
            player.x + forwardX * 3.0 + rightX * 0.16,
            1.15 + player.pitch * 1.4,
            player.z + forwardZ * 3.0 + rightZ * 0.16
          );
        } else {
          if (protagonist) protagonist.visible = false;
          camCurrentDist = 0;
          const walkBob = (isActuallyMoving && !prefersReducedMotion()) ? Math.sin(elapsed * 9.2) * 0.016 : 0;
          const swayY = !prefersReducedMotion() ? (Math.sin(elapsed * 1.15) * 0.006 + Math.sin(elapsed * 5.2) * 0.0015) : 0;
          const swayX = !prefersReducedMotion() ? Math.sin(elapsed * 0.72) * 0.006 : 0;
          camera.position.set(player.x + swayX, 1.56 + walkBob + swayY, player.z);
          camera.rotation.set(player.pitch, player.yaw, !prefersReducedMotion() ? Math.sin(elapsed * 0.72) * 0.003 : 0);
        }

        // Center-screen raycast against interactive 3D objects.
        updateRaycastTarget();
      } else if (!inspectOpen && mode === 'laptop_inspect') {
        if (protagonist) protagonist.visible = false;
        updateRaycastTarget();
      }
    }

    renderer.render(scene, camera);
  }

  const _tmpWorldPos = new THREE.Vector3();

  function updateRaycastTarget() {
    raycaster.setFromCamera(centerNDC, camera);
    const meshes = interactables.map((i) => i.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    const extraCamDist = (mode === 'platform' || mode === 'explore') ? camCurrentDist : 0;
    let found = null;

    if (hits.length > 0) {
      const hit = hits[0];
      const item = interactables.find((i) => i.mesh === hit.object);
      const isExteriorOnlyInside = item && (item.id === 'exterior_door_locked' || item.id === 'exterior_door_handle');
      const baseDist = item ? (typeof item.distance === 'function' ? item.distance() : item.distance) : 0;
      if (item && !(mode === 'platform' && isExteriorOnlyInside) && hit.distance <= baseDist + extraCamDist) {
        found = item;
      }
    }

    // 3rd-person proximity + facing assist: walking up near an interactable in front of Nora
    // automatically highlights it so you never have to pixel-snipe tiny papers or latches.
    if (!found && (mode === 'platform' || mode === 'explore')) {
      const fwdX = -Math.sin(player.yaw);
      const fwdZ = -Math.cos(player.yaw);
      let bestScore = Infinity;

      for (let i = 0; i < interactables.length; i++) {
        const item = interactables[i];
        // Ignore platform-only items when inside the train, and train items when on the platform
        const isPlatformItem = item.id.startsWith('platform_') || item.id === 'broken_platform_lamp';
        if (mode === 'platform' && !isPlatformItem) continue;
        if (mode === 'explore' && isPlatformItem) continue;

        item.mesh.getWorldPosition(_tmpWorldPos);
        const dx = _tmpWorldPos.x - player.x;
        const dz = _tmpWorldPos.z - player.z;
        const dist2D = Math.hypot(dx, dz);
        const maxDist = Math.min(2.25, typeof item.distance === 'function' ? item.distance() : item.distance);
        if (dist2D > maxDist) continue;

        const invLen = dist2D > 0.001 ? 1 / dist2D : 0;
        const dot = dist2D > 0.001 ? (dx * invLen * fwdX + dz * invLen * fwdZ) : 1;
        if (dot < 0.25 && dist2D > 0.85) continue;

        let score = dist2D - dot * 0.55;
        const needsDrawerNow = trainState.foundOriginalLog && !trainState.foundNoraStatement;
        // Prioritize the laptop normally, or the desk drawer right after recovering the Dining Car carbon sheet
        if ((item.id === 'desk_laptop' || item.id === 'desk_laptop_base') && !needsDrawerNow && player.pitch > -0.38) {
          score -= 0.55;
        }
        if (item.id === 'desk_drawer' && (needsDrawerNow || player.pitch <= -0.38)) {
          score -= 0.75;
        }
        if (score < bestScore) {
          bestScore = score;
          found = item;
        }
      }
    }

    currentTarget = found;
    if (els.dot) els.dot.classList.toggle('active', Boolean(found));
    if (els.prompt) {
      if (found) {
        els.prompt.textContent = found.getLabel();
        els.prompt.classList.remove('hidden');
      } else {
        els.prompt.classList.add('hidden');
      }
    }
  }

  /* ========================================================================
     PUBLIC NAVIGATION & STATE CONTROL (COMPATIBLE WITH HELIOS OS)
     ======================================================================== */
  function placeInArea(sceneId) {
    if (sceneId === 'title') {
      setMode('title');
      return;
    }
    if (sceneId === 'platform') {
      setAreaColliders(true);
      player.x = -5.62;
      player.z = 1.05;
      player.yaw = -Math.PI / 2;
      characterYaw = Math.PI / 2;
      player.pitch = -0.04;
      setMode('platform');
      updateLocationLabel();
      return;
    }
    if (sceneId === 'compartment') {
      setAreaColliders(false);
      // Ensure Compartment 11 door is open and place player facing the desk & laptop
      door11Open = true;
      door11Target = 1.04;
      door11Slide = 1.04;
      if (door11Collider) door11Collider.active = false;
      player.x = 1.62;
      player.z = -5.56;
      player.yaw = -Math.PI / 2;
      characterYaw = Math.PI / 2;
      player.pitch = -0.14;
      setMode('explore');
      updateLocationLabel();
      return;
    }
    if (sceneId === 'corridor') {
      setAreaColliders(false);
      player.x = 0.0;
      player.z = -3.6;
      player.yaw = 0.0;
      characterYaw = Math.PI;
      player.pitch = -0.05;
      setMode('explore');
      updateLocationLabel();
      return;
    }
    if (sceneId === 'dining') {
      setAreaColliders(false);
      diningDoorOpen = true;
      diningDoorTarget = Math.PI * 0.52;
      if (diningDoorCollider) diningDoorCollider.active = false;
      if (diningDoorGroup) diningDoorGroup.rotation.y = diningDoorTarget;
      player.x = 0.0;
      player.z = -14.15;
      player.yaw = 0.0;
      characterYaw = Math.PI;
      player.pitch = -0.04;
      setMode('explore');
      updateLocationLabel();
      return;
    }
    setAreaColliders(false);
    setMode('explore');
    updateLocationLabel();
  }

  function show(sceneId) {
    if (!els.stage) return;
    closeInspection();
    els.stage.classList.remove('hidden');
    els.stage.setAttribute('aria-hidden', 'false');
    if (sceneId) {
      placeInArea(sceneId);
    } else if (trainState.currentScene === 'dining') {
      placeInArea('dining');
    } else if (trainState.visitedCompartment) {
      placeInArea('compartment');
    } else if (trainState.enteredTrain) {
      placeInArea('corridor');
    } else {
      placeInArea('title');
    }
    if (clock) clock.getDelta();
  }

  function hide() {
    if (!els.stage) return;
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) {}
    }
    mode = 'hidden';
    els.stage.classList.add('hidden');
    els.stage.setAttribute('aria-hidden', 'true');
  }

  function resetTrainState() {
    trainState = defaultTrainState();
    saveTrainState();
    door11Open = false;
    door11Target = 0.26;
    door11Slide = 0.26;
    setAreaColliders(false);
    if (door11Collider) door11Collider.active = true;
    outerDoorTarget = -Math.PI;
    if (outerDoorGroup) outerDoorGroup.rotation.y = -Math.PI;
    diningDoorOpen = false;
    diningDoorTarget = 0;
    if (diningDoorCollider) diningDoorCollider.active = true;
    if (diningDoorGroup) diningDoorGroup.rotation.y = 0;
    pendingScare = null;
    outerDoorRattleUntil = 0;
    distantMetalPlayed = false;
    viktorShadowDismissed = false;
    if (viktorShadowGroup) {
      viktorShadowGroup.position.set(0.06, 0, -13.12);
      viktorShadowGroup.visible = false;
    }
    if (door12Group) door12Group.position.z = -9.0;
    drawer11Target = 0;
    drawer11Slide = 0;
    player.x = 0.0;
    player.z = -0.4;
    player.yaw = 0.0;
    player.pitch = -0.04;
    player.hasMoved = false;
    if (els.controlsHint) els.controlsHint.classList.remove('faded');
    syncResumeButton();
    setMode('title');
  }

  function toggleSound() {
    window.HeliosAudio.ensureContext();
    const next = !window.HeliosOS.getState().soundEnabled;
    window.HeliosOS.updateState({ soundEnabled: next });
    window.HeliosAudio.setEnabled(next);
    if (next) window.HeliosAudio.startStationAmbience();
    syncSoundButton();
  }

  function bindEvents() {
    window.addEventListener('resize', () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    if (els.btnBegin) {
      els.btnBegin.addEventListener('click', startBoardingCinematic);
    }

    if (els.btnTitleContinue) {
      els.btnTitleContinue.addEventListener('click', () => {
        window.HeliosAudio.ensureContext();
        window.HeliosAudio.startStationAmbience();
        window.HeliosAudio.click();
        if (trainState.currentScene === 'dining') placeInArea('dining');
        else placeInArea(trainState.visitedCompartment ? 'compartment' : 'corridor');
      });
    }

    if (els.btnSound) els.btnSound.addEventListener('click', toggleSound);
    if (els.btnTitleSound) els.btnTitleSound.addEventListener('click', toggleSound);

    if (els.btnResume) {
      els.btnResume.addEventListener('click', () => {
        window.HeliosAudio.ensureContext();
        window.HeliosAudio.click();
        hide();
        if (onUnlockLaptop) onUnlockLaptop(true);
      });
    }

    if (els.btnCloseInspect) els.btnCloseInspect.addEventListener('click', closeInspection);
    if (els.scrim) {
      els.scrim.addEventListener('click', (e) => {
        if (e.target === els.scrim) closeInspection();
      });
    }

    // Pointer Lock + Drag-to-Look fallback on 3D canvas
    const dom = renderer.domElement;
    dom.addEventListener('mousedown', (e) => {
      if (mode !== 'explore' && mode !== 'platform' && mode !== 'laptop_inspect') return;
      if (els.scrim && !els.scrim.classList.contains('hidden')) return;

      // If already pointer-locked and aiming at an object, left click interacts!
      if (isPointerLocked && currentTarget) {
        currentTarget.onInteract();
        return;
      }

      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (!isPointerLocked && dom.requestPointerLock) {
        try { dom.requestPointerLock(); } catch (_) {}
      }
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    document.addEventListener('pointerlockchange', () => {
      isPointerLocked = document.pointerLockElement === dom;
    });

    window.addEventListener('mousemove', (e) => {
      if (mode !== 'explore' && mode !== 'platform' && mode !== 'laptop_inspect') return;
      if (els.scrim && !els.scrim.classList.contains('hidden')) return;
      const dx = isPointerLocked ? e.movementX : (isDragging ? e.clientX - lastMouseX : 0);
      const dy = isPointerLocked ? e.movementY : (isDragging ? e.clientY - lastMouseY : 0);
      if (!isPointerLocked && isDragging) {
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
      if (mode === 'laptop_inspect') {
        camera.rotation.y -= dx * (isPointerLocked ? 0.0022 : 0.004);
        camera.rotation.x = Math.max(-0.58, Math.min(0.58, camera.rotation.x - dy * (isPointerLocked ? 0.002 : 0.0035)));
      } else {
        player.yaw -= dx * (isPointerLocked ? 0.0022 : 0.004);
        player.pitch = Math.max(-0.82, Math.min(0.72, player.pitch - dy * (isPointerLocked ? 0.002 : 0.0035)));
      }
    });

    // Keyboard movement & interaction
    document.addEventListener('keydown', (e) => {
      if (!els.stage || els.stage.classList.contains('hidden')) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape' && els.scrim && !els.scrim.classList.contains('hidden')) {
        closeInspection();
        return;
      }
      if (e.key === 'Escape' && mode === 'laptop_inspect') {
        setMode('explore');
        camera.position.set(player.x, EYE_HEIGHT, player.z);
        camera.rotation.set(player.pitch, player.yaw, 0);
        updateRaycastTarget();
        return;
      }

      if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startBoardingCinematic();
        return;
      }

      if (mode === 'boarding' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        finishBoarding();
        return;
      }

      if (mode !== 'explore' && mode !== 'platform' && mode !== 'laptop_inspect') return;
      if (els.scrim && !els.scrim.classList.contains('hidden')) return;

      const k = e.key.toLowerCase();
      if (mode === 'explore' || mode === 'platform') {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') { keys.w = true; e.preventDefault(); }
        if (e.code === 'KeyS' || e.code === 'ArrowDown') { keys.s = true; e.preventDefault(); }
        if (e.code === 'KeyA') { keys.a = true; e.preventDefault(); }
        if (e.code === 'KeyD') { keys.d = true; e.preventDefault(); }
        if (e.code === 'ArrowLeft' || e.code === 'KeyQ') { keys.left = true; e.preventDefault(); }
        if (e.code === 'ArrowRight') { keys.right = true; e.preventDefault(); }
      }

      if ((e.code === 'KeyE' || k === 'e') && currentTarget) {
        e.preventDefault();
        currentTarget.onInteract();
      }
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.s = false;
      if (e.code === 'KeyA') keys.a = false;
      if (e.code === 'KeyD') keys.d = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyQ') keys.left = false;
      if (e.code === 'ArrowRight') keys.right = false;
    });
    const clearMovementKeys = () => {
      keys.w = keys.a = keys.s = keys.d = false;
      keys.left = keys.right = false;
    };
    window.addEventListener('blur', clearMovementKeys);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearMovementKeys();
    });
  }

  function init(opts) {
    onUnlockLaptop = typeof opts === 'function' ? opts : (opts && opts.onUnlock) || null;
    cacheElements();
    clock = new THREE.Clock();
    buildWorld();
    bindEvents();
    setMode('title');
    animate();
  }

  return {
    init,
    show,
    hide,
    goToScene: (sceneId) => placeInArea(sceneId),
    resetTrainState,
    getTrainState,
    syncSoundButton,
    startPrologue: () => {
      resetTrainState();
      show('title');
    },
    // Clean helpers for automated playthrough & collision verification
    _debug: {
      getMode: () => mode,
      getPlayerPose: () => ({ ...player, door11Open, diningDoorOpen, characterYaw }),
      getOuterDoorAngle: () => (outerDoorGroup ? outerDoorGroup.rotation.y : 0),
      isLaptopReady: () => canAccessLaptop(),
      getCameraPos: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }),
      getColliders: () => colliders.map((c) => ({ ...c })),
      getModelState: () => ({
        loaded: Boolean(characterMixer),
        hasIdle: Boolean(idleAction),
        hasWalk: Boolean(walkAction),
        activeAnim: activeAnimName
      }),
      setPlayerPose: (x, z, yaw, pitch) => {
        player.x = x;
        player.z = z;
        player.yaw = yaw;
        characterYaw = yaw + Math.PI;
        player.pitch = pitch;
        updateLocationLabel();
        updateRaycastTarget();
      },
      getTargetId: () => (currentTarget ? currentTarget.id : null),
      interactCurrent: () => {
        updateRaycastTarget();
        if (currentTarget) {
          currentTarget.onInteract();
          return currentTarget.id;
        }
        return null;
      },
      tryWalkTo: (x, z, fromX, fromZ) => resolveMovement(x, z, fromX !== undefined ? fromX : player.x, fromZ !== undefined ? fromZ : player.z),
      triggerScare: (n) => triggerScriptedScare(n),
      finishBoarding
    }
  };
})();

window.HeliosIntro = window.TrainWorld;
