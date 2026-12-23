import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Seeded PRNG for deterministic procedural textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePixelTex(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  return tex;
}

function makeLinearTex(canvas, repeatX = 1, repeatY = 1, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Cute pixel-art grey/white dog with yellow saddle, red collar & blue eye.
 * Matches the hero character from the reference video.
 */
export function createDogSpriteTexture(frame = 0) {
  const grid = frame === 0 ? [
    '..........KK..KK..',
    '..........KGKKGK..',
    '..........KGGGGK..',
    '..........KGGWKK..',
    '..........KWWBWKK.',
    '..........KWWWWWK.',
    '..KKKKKKKKKRRRRK..',
    'WK..KYYYYYYYRYYK..',
    '.KK.KYYYYYYYYYYK..',
    '...KKGGGGGGGGGGK..',
    '...KWWWWWWWWWWWK..',
    '...KWWWWWWWWWWKK..',
    '...KGGKKKKKKGGK...',
    '...KK.K....K..K...',
    '..KK..K.....KKK...',
    '..KKKKK......KK...',
  ] : [
    '..........KK..KK..',
    '..........KGKKGK..',
    '..........KGGGGK..',
    '..........KGGWKK..',
    '..........KWWBWKK.',
    '..........KWWWWWK.',
    '..KKKKKKKKKRRRRK..',
    '.K..KYYYYYYYRYYK..',
    'WKK.KYYYYYYYYYYK..',
    '...KKGGGGGGGGGGK..',
    '...KWWWWWWWWWWWK..',
    '...KWWWWWWWWWWKK..',
    '...KGGKKKKKKGGK...',
    '...K..K....K..K...',
    '...KK.K....K..KK..',
    '...KKKK.....KKKK..',
  ];

  const palette = {
    '.': null,
    K: '#1f1d24',
    G: '#7d828d',
    W: '#e8ebf2',
    B: '#73d4ff',
    R: '#df3f35',
    Y: '#f8c62f',
  };

  const rows = grid.length;
  const cols = grid[0].length;
  const c = makeCanvas(cols, rows);
  const ctx = c.getContext('2d');
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = grid[y][x];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return makePixelTex(c);
}

/**
 * Pixel-art brown brick cliff side + overhanging grass rim (V4–V5).
 */
export function createPixelPlatformTexture() {
  const c = makeCanvas(32, 64);
  const ctx = c.getContext('2d');
  const rng = mulberry32(404);

  // Base mortar
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, 32, 64);

  // Bricks
  const bh = 6;
  for (let row = 1; row < Math.ceil(64 / bh); row++) {
    const y = row * bh;
    const offset = (row % 2) * 8;
    for (let x = -8; x < 32; x += 16) {
      const shade = rng();
      ctx.fillStyle = shade < 0.33 ? '#9a6840' : shade < 0.66 ? '#8b5c37' : '#a67449';
      ctx.fillRect(x + offset + 1, y + 1, 14, bh - 2);
      // Slight top highlight
      ctx.fillStyle = 'rgba(255,220,170,0.16)';
      ctx.fillRect(x + offset + 1, y + 1, 14, 1);
    }
  }

  // Dark dirt border right under grass
  ctx.fillStyle = '#4e331f';
  ctx.fillRect(0, 5, 32, 2);

  // Pixel grass cap
  ctx.fillStyle = '#43b84c';
  ctx.fillRect(0, 0, 32, 5);
  ctx.fillStyle = '#6fe069';
  ctx.fillRect(0, 0, 32, 2);

  // Hanging grass tufts
  const tuftHeights = [3, 6, 2, 5, 3, 7, 2, 4, 3, 6, 2, 5, 3, 6, 2, 4];
  for (let i = 0; i < tuftHeights.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3aa843' : '#2d8e36';
    ctx.fillRect(i * 2, 5, 2, tuftHeights[i]);
  }

  const tex = makePixelTex(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Pixel-art gold coin texture (V4–V5).
 */
export function createPixelCoinTexture() {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a86400';
  ctx.fillRect(1, 1, 14, 14);
  ctx.fillStyle = '#f2a400';
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = '#ffd740';
  ctx.fillRect(3, 3, 10, 10);
  ctx.fillStyle = '#fff09c';
  ctx.fillRect(4, 4, 4, 8);
  ctx.fillStyle = '#d48600';
  ctx.fillRect(6, 5, 4, 6);
  ctx.fillStyle = '#ffe97d';
  ctx.fillRect(7, 6, 2, 4);
  return makePixelTex(c);
}

/**
 * 2D Pixel-art world backdrop (V5): dithered sky, sun, clouds, snow mountains, hills & pines.
 */
export function createPixelWorldTexture() {
  const W = 256;
  const H = 160;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  // Banded dithered sky
  const bands = ['#48a0f0', '#58aef5', '#6cbcf8', '#83c9fb', '#9bd5fd', '#b3e2fe'];
  for (let y = 0; y < H; y++) {
    const t = Math.min(0.999, (y / (H * 0.72)));
    const idx = Math.floor(t * bands.length);
    ctx.fillStyle = bands[idx];
    ctx.fillRect(0, y, W, 1);
    if (idx < bands.length - 1 && (y % 4 === 0)) {
      ctx.fillStyle = bands[idx + 1];
      for (let x = ((y / 4) % 2) * 2; x < W; x += 4) {
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }

  // Pixel sun
  ctx.fillStyle = '#ffe88a';
  const sx = 198, sy = 26, sr = 12;
  for (let dy = -sr; dy <= sr; dy++) {
    for (let dx = -sr; dx <= sr; dx++) {
      if (dx * dx + dy * dy <= sr * sr) {
        ctx.fillRect(sx + dx, sy + dy, 1, 1);
      }
    }
  }

  // Pixel stepped clouds
  const drawCloud = (cx, cy, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, cy + s, s * 6, s);
    ctx.fillRect(cx + s, cy, s * 4, s);
    ctx.fillRect(cx + s * 2, cy - s, s * 2, s);
  };
  drawCloud(28, 32, 4);
  drawCloud(112, 44, 4);
  drawCloud(214, 46, 3);

  // Far snow-capped mountain silhouettes
  const peaks = [
    { x: 26, w: 68, h: 66 },
    { x: 96, w: 84, h: 78 },
    { x: 170, w: 62, h: 58 },
    { x: 228, w: 72, h: 72 },
  ];
  const baseY = 124;
  for (const p of peaks) {
    for (let dy = 0; dy < p.h; dy++) {
      const half = Math.floor((dy / p.h) * (p.w / 2));
      const y = baseY - p.h + dy;
      const isSnow = dy < p.h * 0.28 + Math.sin(dy * 0.5) * 2;
      ctx.fillStyle = isSnow ? '#f4f8ff' : '#6f92c8';
      ctx.fillRect(p.x - half, y, half * 2 + 1, 1);
      // Right shade
      ctx.fillStyle = isSnow ? '#d8e4f5' : '#5878ab';
      ctx.fillRect(p.x + 1, y, half, 1);
    }
  }

  // Rolling green hills
  for (let x = 0; x < W; x++) {
    const h1 = Math.floor(110 + Math.sin(x * 0.045) * 6 + Math.cos(x * 0.02) * 4);
    ctx.fillStyle = '#479b5b';
    ctx.fillRect(x, h1, 1, H - h1);
    const h2 = Math.floor(124 + Math.cos(x * 0.05 + 1.2) * 5);
    ctx.fillStyle = '#367d47';
    ctx.fillRect(x, h2, 1, H - h2);
  }

  // Pixel pine trees along hills
  const drawPine = (tx, ty, th) => {
    ctx.fillStyle = '#5c3b21';
    ctx.fillRect(tx - 1, ty, 3, 5);
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const yTop = ty - th + t * Math.floor(th / tiers);
      const yBot = yTop + Math.floor(th / tiers) + 3;
      const maxW = 3 + t * 2.5;
      for (let y = yTop; y <= yBot; y++) {
        const w = Math.round(((y - yTop) / Math.max(1, yBot - yTop)) * maxW);
        ctx.fillStyle = '#256936';
        ctx.fillRect(tx - w, y, w * 2 + 1, 1);
        ctx.fillStyle = '#318445';
        ctx.fillRect(tx - w, y, w, 1);
      }
    }
  };
  const pineXs = [10, 26, 44, 66, 86, 108, 128, 148, 168, 192, 212, 236];
  pineXs.forEach((px, i) => {
    const py = Math.floor(112 + Math.sin(px * 0.045) * 6 + Math.cos(px * 0.02) * 4);
    drawPine(px, py, 16 + (i % 3) * 5);
  });

  return makePixelTex(c);
}

/**
 * Stratified rocky cliff albedo + bump texture (V10+).
 */
export function createRockTextures() {
  const S = 512;
  const albedo = makeCanvas(S, S);
  const bump = makeCanvas(S, S);
  const actx = albedo.getContext('2d');
  const bctx = bump.getContext('2d');
  const rng = mulberry32(9911);

  actx.fillStyle = '#7c6550';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Horizontal sedimentary rock strata (softer warm limestone-sandstone palette)
  for (let y = 0; y < S; y++) {
    const strata =
      Math.sin(y * 0.08) * 0.4 +
      Math.sin(y * 0.21 + 1.3) * 0.24 +
      Math.sin(y * 0.55) * 0.12;
    const tone = Math.round(strata * 24);
    const r = Math.max(92, Math.min(205, 152 + tone));
    const g = Math.max(82, Math.min(185, 130 + Math.round(tone * 0.88)));
    const b = Math.max(68, Math.min(160, 106 + Math.round(tone * 0.74)));
    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(0, y, S, 1);

    const bv = Math.max(25, Math.min(235, 128 + Math.round(strata * 72)));
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, S, 1);
  }

  // Cracks, crevices, and mottled patches
  for (let i = 0; i < 420; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const w = 16 + rng() * 64;
    const h = 3 + rng() * 14;
    const dark = rng() < 0.52;
    actx.fillStyle = dark ? 'rgba(65,50,38,0.13)' : 'rgba(215,192,162,0.15)';
    actx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(40,40,40,0.22)' : 'rgba(220,220,220,0.18)';
    bctx.fillRect(x, y, w, h);
  }

  // Moss drips along the top edge
  for (let x = 0; x < S; x += 2) {
    const drop = 26 + Math.sin(x * 0.08) * 18 + Math.sin(x * 0.21) * 14 + rng() * 10;
    const grad = actx.createLinearGradient(0, 0, 0, drop);
    grad.addColorStop(0, 'rgba(78, 122, 46, 0.96)');
    grad.addColorStop(0.65, 'rgba(84, 118, 52, 0.72)');
    grad.addColorStop(1, 'rgba(84, 118, 52, 0)');
    actx.fillStyle = grad;
    actx.fillRect(x, 0, 3, drop);
  }

  return {
    map: makeLinearTex(albedo, 1.5, 1.5, true),
    bumpMap: makeLinearTex(bump, 1.5, 1.5, false),
  };
}

/**
 * Mossy grass top texture for organic cliffs (V10+).
 */
export function createGrassTopTexture() {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = mulberry32(2026);
  ctx.fillStyle = '#5c9338';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 2 + rng() * 8;
    const p = rng();
    ctx.fillStyle = p < 0.35
      ? 'rgba(116, 166, 58, 0.32)'
      : p < 0.7
      ? 'rgba(72, 118, 42, 0.32)'
      : 'rgba(150, 184, 82, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeLinearTex(c, 1.5, 1.5, true);
}

/**
 * Raised star emblem coin texture (V8+).
 */
export function createCoinFaceTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(S * 0.38, S * 0.32, 6, S / 2, S / 2, S / 2);
  grad.addColorStop(0, '#fff29c');
  grad.addColorStop(0.55, '#ffc928');
  grad.addColorStop(1, '#d18200');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#b46900';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  // Five-point star
  ctx.fillStyle = '#b86b00';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 30 : 12;
    const px = S / 2 + Math.cos(a) * r;
    const py = S / 2 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Chevron pattern texture for hot air balloons (V19+).
 */
export function createBalloonTexture(colorA, colorB = '#fffaf0') {
  const W = 256, H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = colorA;
  const bands = 6;
  const bandH = H / bands;
  const zigCount = 8;
  const zigW = W / zigCount;
  for (let b = -1; b <= bands; b += 2) {
    ctx.beginPath();
    const y0 = b * bandH;
    ctx.moveTo(0, y0);
    for (let z = 0; z <= zigCount; z++) {
      const px = z * zigW;
      const py = y0 + (z % 2 === 0 ? -18 : 18);
      ctx.lineTo(px, py);
    }
    for (let z = zigCount; z >= 0; z--) {
      const px = z * zigW;
      const py = y0 + bandH + (z % 2 === 0 ? -18 : 18);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft sakura petal cluster / drifting petal texture.
 */
export function createBlossomTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = mulberry32(777);
  ctx.clearRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 36;
    const x = S / 2 + Math.cos(a) * d;
    const y = S / 2 + Math.sin(a) * d;
    const rx = 10 + rng() * 12;
    const ry = 7 + rng() * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI);
    const p = rng();
    ctx.fillStyle = p < 0.35 ? '#fff2f6' : p < 0.72 ? '#ffc8d9' : '#f79dbb';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft sunset cloud puff texture (V15+).
 */
export function createSoftCloudTexture() {
  const W = 256, H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const puffs = [
    [60, 74, 48], [105, 58, 56], [156, 62, 50], [198, 78, 40], [128, 78, 52],
  ];
  for (const [x, y, r] of puffs) {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255, 240, 225, 0.92)');
    g.addColorStop(0.55, 'rgba(255, 212, 198, 0.55)');
    g.addColorStop(1, 'rgba(200, 165, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Vertical waterfall streak alpha texture (V18+).
 */
export function createWaterfallTexture() {
  const W = 128, H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rng = mulberry32(5512);
  ctx.clearRect(0, 0, W, H);

  // Soft white base
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(220,242,255,0)');
  g.addColorStop(0.18, 'rgba(235,248,255,0.72)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.82, 'rgba(235,248,255,0.72)');
  g.addColorStop(1, 'rgba(220,242,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 90; i++) {
    const x = 14 + rng() * (W - 28);
    const y = rng() * H;
    const h = 30 + rng() * 90;
    const w = 1 + rng() * 4;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.65)' : 'rgba(180,220,245,0.38)';
    ctx.fillRect(x, y, w, h);
    if (y + h > H) ctx.fillRect(x, y - H, w, h);
  }
  const tex = makeLinearTex(c, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Soft single sakura petal sprite texture (replaces square points!).
 */
export function createPetalSpriteTexture() {
  const S = 64;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.rotate(-0.4);
  const g = ctx.createRadialGradient(-4, -4, 3, 0, 0, 24);
  g.addColorStop(0, 'rgba(255,248,252,1)');
  g.addColorStop(0.55, 'rgba(255,204,222,0.92)');
  g.addColorStop(1, 'rgba(255,180,206,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial glow texture for the low golden finale sun & halo.
 */
export function createSunGlowTexture() {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0.0, 'rgba(255, 255, 244, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 245, 200, 0.92)');
  g.addColorStop(0.42, 'rgba(255, 212, 148, 0.45)');
  g.addColorStop(0.72, 'rgba(255, 178, 118, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 160, 100, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
