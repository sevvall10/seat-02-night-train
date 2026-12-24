/* ==========================================================================
   USER_02 — Procedural PBR Texture & Rain Window Shader Library (Three.js)
   Creates high-detail Canvas diffuse + bump textures and animated rain glass
   so the vintage sleeper carriage looks tactile, dim, and lived-in rather
   than flat plastic geometry.
   ========================================================================== */

window.TrainMaterials3D = (() => {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureRepeat(tex, rx, ry, isColor = true) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (isColor && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Deterministic pseudo-random helper for repeatable rich grain
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* 1. Varnished Dark Walnut Wood Paneling (diffuse + bump) */
  function createWalnut(rx = 1, ry = 1) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#362115';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Fine vertical wood grain fibers
    for (let x = 0; x < 512; x += 2) {
      const n = Math.sin(x * 0.08) * 10 + (hash(x) - 0.5) * 14;
      const r = Math.max(24, Math.min(82, 56 + n));
      const g = Math.max(14, Math.min(54, 34 + n * 0.65));
      const bl = Math.max(9, Math.min(34, 21 + n * 0.4));
      ctx.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
      ctx.fillRect(x, 0, 2, 512);

      const bv = Math.max(90, Math.min(170, 128 + n * 1.4)) | 0;
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, 0, 2, 512);
    }

    // Subtle horizontal knots & panel molding seams
    ctx.strokeStyle = 'rgba(18, 10, 6, 0.55)';
    ctx.lineWidth = 3;
    [128, 256, 384].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 512);
      ctx.stroke();
      bctx.fillStyle = '#2a2a2a';
      bctx.fillRect(px - 2, 0, 4, 512);
    });

    // Darkened patina near edges
    ctx.fillStyle = 'rgba(12, 7, 4, 0.22)';
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillRect(0, 494, 512, 18);

    const map = configureRepeat(new THREE.CanvasTexture(c), rx, ry, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), rx, ry, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.06
    });
  }

  /* 2. Vintage Textured Beige-Ochre Carriage Wallpaper (matches Kyiv carriage) */
  function createWallpaper(rx = 2, ry = 1) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#7c6548';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Fibrous plaster/fabric swirls
    for (let i = 0; i < 2400; i++) {
      const x = hash(i * 3.1) * 512;
      const y = hash(i * 7.3) * 512;
      const len = 8 + hash(i * 1.9) * 26;
      const ang = hash(i * 5.7) * Math.PI * 2;
      const bright = hash(i * 11.3) > 0.5;
      ctx.strokeStyle = bright ? 'rgba(164, 138, 102, 0.16)' : 'rgba(66, 51, 34, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();

      bctx.strokeStyle = bright ? 'rgba(168,168,168,0.28)' : 'rgba(92,92,92,0.28)';
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      bctx.stroke();
    }

    const map = configureRepeat(new THREE.CanvasTexture(c), rx, ry, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), rx, ry, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.018,
      roughness: 0.86,
      metalness: 0.02
    });
  }

  /* 3. Patterned Dark Emerald Train Carpet with woven floral medallions & runner */
  function createCarpet(rx = 1, ry = 6, withRunner = true) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#143329';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#787878';
    bctx.fillRect(0, 0, 512, 512);

    // Woven wool noise
    for (let i = 0; i < 6000; i++) {
      const x = hash(i * 2.3) * 512;
      const y = hash(i * 4.7) * 512;
      ctx.fillStyle = hash(i * 9.1) > 0.5 ? 'rgba(28, 68, 54, 0.35)' : 'rgba(10, 26, 20, 0.35)';
      ctx.fillRect(x, y, 2, 2);
      bctx.fillStyle = hash(i * 9.1) > 0.5 ? '#949494' : '#646464';
      bctx.fillRect(x, y, 2, 2);
    }

    // Subtle muted vintage railway floral damask (no stark polka-dots)
    for (let gy = 64; gy < 512; gy += 128) {
      for (let gx = 64; gx < 512; gx += 128) {
        ctx.strokeStyle = 'rgba(130, 108, 76, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy - 26);
        ctx.lineTo(gx + 22, gy);
        ctx.lineTo(gx, gy + 26);
        ctx.lineTo(gx - 22, gy);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = 'rgba(72, 32, 28, 0.42)';
        ctx.beginPath();
        ctx.arc(gx, gy, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(148, 126, 92, 0.34)';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Worn muted linen runner strip down corridor center
    if (withRunner) {
      ctx.fillStyle = 'rgba(136, 130, 118, 0.42)';
      ctx.fillRect(204, 0, 104, 512);
      ctx.fillStyle = 'rgba(42, 56, 70, 0.48)';
      ctx.fillRect(216, 0, 6, 512);
      ctx.fillRect(290, 0, 6, 512);
    }

    const map = configureRepeat(new THREE.CanvasTexture(c), rx, ry, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), rx, ry, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.02,
      roughness: 0.94,
      metalness: 0.0
    });
  }

  /* 4. Tufted Espresso Leather (sleeper berth) */
  function createLeather() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#2d1a11';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4500; i++) {
      const x = hash(i * 1.7) * 512;
      const y = hash(i * 6.1) * 512;
      ctx.fillStyle = hash(i * 3.3) > 0.5 ? 'rgba(66, 40, 26, 0.25)' : 'rgba(20, 11, 7, 0.28)';
      ctx.fillRect(x, y, 3, 2);
      bctx.fillStyle = hash(i * 3.3) > 0.5 ? '#969696' : '#686868';
      bctx.fillRect(x, y, 3, 2);
    }

    // Vertical stitched upholstery seams
    [170, 342].forEach((sx) => {
      ctx.fillStyle = 'rgba(12, 6, 4, 0.65)';
      ctx.fillRect(sx - 2, 0, 4, 512);
      bctx.fillStyle = '#222222';
      bctx.fillRect(sx - 3, 0, 6, 512);
    });

    const map = configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), 1, 1, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.015,
      roughness: 0.52,
      metalness: 0.05
    });
  }

  /* 5. Deep Pleated Amber-Bronze Velvet Curtain (rich dark fabric folds) */
  function createCurtainVelvet() {
    const c = makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(256, 512);
    const bctx = b.getContext('2d');

    for (let x = 0; x < 256; x++) {
      const fold = Math.sin((x / 256) * Math.PI * 8) * 0.7 + Math.sin((x / 256) * Math.PI * 16) * 0.25;
      const r = Math.max(42, Math.min(132, 86 + fold * 34)) | 0;
      const g = Math.max(24, Math.min(86, 52 + fold * 22)) | 0;
      const bl = Math.max(8, Math.min(34, 18 + fold * 9)) | 0;
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x, 0, 1, 512);

      const bv = Math.max(40, Math.min(220, 128 + fold * 70)) | 0;
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, 0, 1, 512);
    }

    // Subtle vertical darkening at top/bottom hem
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(10, 6, 3, 0.45)');
    grad.addColorStop(0.2, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(10, 6, 3, 0.5)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const map = configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), 1, 1, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.024,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
  }

  /* 5b. Deep Billiard-Emerald Wool Baize Desk Felt */
  function createBaizeFelt() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e281e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const x = hash(i * 4.3) * 256;
      const y = hash(i * 9.7) * 256;
      ctx.fillStyle = hash(i * 2.1) > 0.5 ? 'rgba(26, 62, 46, 0.35)' : 'rgba(8, 22, 16, 0.38)';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(8, 18, 13, 0.7)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);
    const map = configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.96,
      metalness: 0.0
    });
  }

  /* 6. Wet Dark Stone Platform Flagstones */
  function createWetStone(rx = 2, ry = 8) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');
    const r = makeCanvas(512, 512);
    const rctx = r.getContext('2d');

    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#505050';
    bctx.fillRect(0, 0, 512, 512);
    // Roughness map: darker = glossier wet puddle, brighter = damp stone
    rctx.fillStyle = '#9a9a9a';
    rctx.fillRect(0, 0, 512, 512);

    const tile = 128;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const shade = 18 + hash(row * 13 + col * 7) * 16;
        ctx.fillStyle = `rgb(${shade | 0},${(shade + 3) | 0},${(shade + 7) | 0})`;
        ctx.fillRect(col * tile + 3, row * tile + 3, tile - 6, tile - 6);
        bctx.fillStyle = '#9c9c9c';
        bctx.fillRect(col * tile + 3, row * tile + 3, tile - 6, tile - 6);
      }
    }
    // Fine stone grain speckles
    for (let i = 0; i < 4500; i++) {
      const gx = hash(i * 3.7) * 512;
      const gy = hash(i * 8.1) * 512;
      ctx.fillStyle = hash(i * 5.3) > 0.5 ? 'rgba(52,60,72,0.18)' : 'rgba(8,10,13,0.28)';
      ctx.fillRect(gx, gy, 2, 2);
    }
    // Subtle broad damp sheen variation across flagstones (no circular polka-dot spots)
    for (let p = 0; p < 5; p++) {
      const px = hash(p * 17.3) * 512;
      const py = hash(p * 29.1) * 512;
      const rad = 110 + hash(p * 11.7) * 90;
      const grad = rctx.createRadialGradient(px, py, 10, px, py, rad);
      grad.addColorStop(0, 'rgba(38,38,38,0.55)');
      grad.addColorStop(0.6, 'rgba(72,72,72,0.35)');
      grad.addColorStop(1, 'rgba(154,154,154,0)');
      rctx.fillStyle = grad;
      rctx.fillRect(0, 0, 512, 512);
    }

    const map = configureRepeat(new THREE.CanvasTexture(c), rx, ry, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), rx, ry, false);
    const roughnessMap = configureRepeat(new THREE.CanvasTexture(r), rx, ry, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.024,
      roughnessMap,
      roughness: 0.55,
      metalness: 0.24
    });
  }

  /* 6b. Weathered Vintage Pullman Steel Cladding (rivets + vertical seams + painted sheen) */
  function createCarriageSteel(rx = 4, ry = 1) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const b = makeCanvas(512, 512);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#0c1814';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle rain-streaked vertical weathering
    for (let x = 0; x < 512; x += 2) {
      const n = (hash(x * 4.1) - 0.5) * 10;
      const g = Math.max(14, Math.min(34, 24 + n)) | 0;
      ctx.fillStyle = `rgba(${(g * 0.52) | 0},${g},${(g * 0.85) | 0},0.55)`;
      ctx.fillRect(x, 0, 2, 512);
    }
    // Vertical steel plate seams + rivet rows
    [128, 256, 384].forEach((sx) => {
      ctx.fillStyle = 'rgba(4, 9, 7, 0.72)';
      ctx.fillRect(sx - 2, 0, 3, 512);
      bctx.fillStyle = '#303030';
      bctx.fillRect(sx - 2, 0, 4, 512);
      for (let ryPos = 18; ryPos < 512; ryPos += 28) {
        ctx.fillStyle = 'rgba(32, 52, 44, 0.55)';
        ctx.beginPath(); ctx.arc(sx + 6, ryPos, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx - 6, ryPos, 2.2, 0, Math.PI * 2); ctx.fill();
        bctx.fillStyle = '#d4d4d4';
        bctx.beginPath(); bctx.arc(sx + 6, ryPos, 2.2, 0, Math.PI * 2); bctx.fill();
        bctx.beginPath(); bctx.arc(sx - 6, ryPos, 2.2, 0, Math.PI * 2); bctx.fill();
      }
    });

    const map = configureRepeat(new THREE.CanvasTexture(c), rx, ry, true);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), rx, ry, false);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.016,
      roughness: 0.42,
      metalness: 0.44
    });
  }

  /* 7. Vintage Brass Compartment Number Plate ("10", "11", "12") */
  function createBrassPlate(numText) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b6d3b';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#3b2b14';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 116, 116);
    ctx.fillStyle = '#1b140b';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(numText), 64, 68);

    const map = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) map.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.35,
      metalness: 0.72
    });
  }

  /* 8. Live 3D Laptop Lock Screen CanvasTexture */
  function createLaptopScreenMaterial(unlocked = false) {
    const c = makeCanvas(512, 320);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0e131a';
    ctx.fillRect(0, 0, 512, 320);

    // Top bar
    ctx.fillStyle = '#161d27';
    ctx.fillRect(0, 0, 512, 28);
    ctx.fillStyle = '#cfd5de';
    ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('HeliosOS 2.4', 14, 18);
    ctx.fillStyle = '#9aa4b2';
    ctx.fillText('23:18', 462, 18);

    if (!unlocked) {
      // Lock box
      ctx.strokeStyle = '#353e4b';
      ctx.lineWidth = 2;
      ctx.strokeRect(118, 72, 276, 162);
      ctx.fillStyle = '#131922';
      ctx.fillRect(118, 72, 276, 162);

      ctx.fillStyle = '#ece6d8';
      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('USER_02', 256, 116);

      ctx.fillStyle = '#97a1b0';
      ctx.font = '13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('Helios Transit Workstation · Locked', 256, 140);

      // Password box visual
      ctx.fillStyle = '#0b0f14';
      ctx.fillRect(154, 158, 204, 28);
      ctx.strokeStyle = '#4f5a6b';
      ctx.strokeRect(154, 158, 204, 28);
      ctx.fillStyle = '#6f7b8c';
      ctx.textAlign = 'left';
      ctx.fillText('Enter password...', 164, 177);

      // Local account lock status
      ctx.fillStyle = '#b95555';
      ctx.textAlign = 'center';
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('LOCAL ACCOUNT · USER_02', 256, 215);
    } else {
      // Logged-in desktop thumbnail
      ctx.fillStyle = '#1c2430';
      ctx.fillRect(96, 52, 316, 204);
      ctx.strokeStyle = '#485263';
      ctx.strokeRect(96, 52, 316, 204);
      ctx.fillStyle = '#ebe4d4';
      ctx.fillRect(97, 74, 314, 181);
      ctx.fillStyle = '#1e1c18';
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('Case File: USER_02', 114, 108);
      ctx.fillStyle = '#4c4942';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('Session active — Press E to inspect', 114, 134);
    }

    const map = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) map.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({
      map,
      emissive: new THREE.Color('#4a6278'),
      emissiveMap: map,
      emissiveIntensity: 0.72,
      roughness: 0.82,
      metalness: 0.02
    });
  }

  /* 9. Animated Rain-Streaked Night Train Window Shader */
  function createRainWindowMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSpeed;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 uv = vUv;
          // Deep wet coastal night sky + distant horizon
          vec3 col = mix(vec3(0.015, 0.022, 0.036), vec3(0.04, 0.055, 0.075), smoothstep(0.0, 1.0, uv.y));

          // Passing distant coastal rail lamp streaks & cold station signals outside the train
          float lampPhase = fract(uv.x * 0.42 + uTime * 0.18 * uSpeed);
          float lamp = exp(-pow((lampPhase - 0.5) * 16.0, 2.0)) * exp(-pow((uv.y - 0.50) * 4.5, 2.0));
          col += vec3(0.68, 0.42, 0.18) * lamp * 0.62;

          float sigPhase = fract(uv.x * 0.28 + uTime * 0.09 * uSpeed + 0.37);
          float sig = exp(-pow((sigPhase - 0.5) * 24.0, 2.0)) * exp(-pow((uv.y - 0.62) * 8.0, 2.0));
          col += vec3(0.22, 0.38, 0.58) * sig * 0.42;

          // Subtle warm carriage reflection near window edges
          float edgeRefl = smoothstep(0.35, 0.0, uv.x) + smoothstep(0.65, 1.0, uv.x);
          col += vec3(0.24, 0.15, 0.07) * edgeRefl * 0.18;

          // Animated diagonal raindrop trails sliding across glass
          vec2 st = uv * vec2(24.0, 7.0);
          st.x += uv.y * 2.2;
          st.y += uTime * 1.35;
          vec2 id = floor(st);
          vec2 gv = fract(st) - 0.5;
          float rnd = hash21(id);
          float dropX = (rnd - 0.5) * 0.55;
          float dropY = sin(uTime * 1.4 + rnd * 6.28) * 0.25;
          float d = length((gv - vec2(dropX, dropY)) * vec2(1.0, 2.6));
          float drop = smoothstep(0.14, 0.03, d) * step(0.42, rnd);

          // Thin wet trail behind droplet
          float trail = smoothstep(0.06, 0.01, abs(gv.x - dropX)) * smoothstep(dropY - 0.05, dropY + 0.45, gv.y) * step(0.42, rnd) * 0.35;

          col += vec3(0.42, 0.48, 0.54) * (drop * 0.55 + trail * 0.4);
          gl_FragColor = vec4(col, 0.94);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });
  }

  return {
    createWalnut,
    createWallpaper,
    createCarpet,
    createLeather,
    createCurtainVelvet,
    createBaizeFelt,
    createWetStone,
    createCarriageSteel,
    createBrassPlate,
    createLaptopScreenMaterial,
    createRainWindowMaterial
  };
})();
