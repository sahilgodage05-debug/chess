import * as THREE from 'three';

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function addNoise(ctx, size, intensity = 18) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * intensity;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Olive / Forest Camouflage texture for dark squares
 */
export function createCamoTexture(seed = 1) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);

  ctx.fillStyle = '#4e5d3a';
  ctx.fillRect(0, 0, size, size);

  const colors = ['#354227', '#6c7749', '#2b331f', '#7e7652'];
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 24 + rand() * 48;
    const ry = 18 + rand() * 38;
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  addNoise(ctx, size, 22);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Desert Sand / Weathered Stone texture for light squares
 */
export function createSandTexture(seed = 1) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);

  ctx.fillStyle = '#d9caa7';
  ctx.fillRect(0, 0, size, size);

  let s = seed * 7919 + 104729;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Subtle sand drifts
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(189, 168, 126, 0.35)' : 'rgba(235, 225, 198, 0.35)';
    ctx.beginPath();
    ctx.ellipse(
      rand() * size,
      rand() * size,
      30 + rand() * 55,
      12 + rand() * 25,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  addNoise(ctx, size, 20);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Mud / Concrete Slab texture for the board base and rim
 */
export function createEarthSlabTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);

  ctx.fillStyle = '#5c4d3c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(62, 50, 38, 0.45)' : 'rgba(115, 98, 76, 0.35)';
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 10 + Math.random() * 28, 0, Math.PI * 2);
    ctx.fill();
  }

  addNoise(ctx, size, 30);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * PBR Roughness + Bump Map for realistic concrete/soil micro-detail
 */
export function createPBRDetailMap(seed = 1) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, size, size);
  addNoise(ctx, size, 55);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Real Poly Haven PBR Texture Loader + Skybox helper
 */
const texLoader = new THREE.TextureLoader();

export function loadPolyHavenTexture(path, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = texLoader.load(path);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/**
 * Sunset Desert Warzone Sky Dome Texture (HDRI-style atmosphere)
 */
export function createSunsetSkyTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Sky gradient: deep smoky dusk top -> warm sunset orange horizon -> dusty ground haze
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#131924');
  grad.addColorStop(0.35, '#2c2938');
  grad.addColorStop(0.58, '#8a4b2d');
  grad.addColorStop(0.72, '#d97b38');
  grad.addColorStop(0.84, '#6b4d37');
  grad.addColorStop(1.0, '#2a2119');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sun glow near horizon
  const sunGrad = ctx.createRadialGradient(w * 0.72, h * 0.65, 10, w * 0.72, h * 0.65, 220);
  sunGrad.addColorStop(0, 'rgba(255, 235, 180, 0.95)');
  sunGrad.addColorStop(0.25, 'rgba(255, 155, 65, 0.55)');
  sunGrad.addColorStop(1, 'rgba(255, 100, 30, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Smoky warzone clouds
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 22, 26, 0.28)' : 'rgba(65, 48, 38, 0.22)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * w,
      h * 0.25 + Math.random() * (h * 0.45),
      60 + Math.random() * 140,
      16 + Math.random() * 35,
      (Math.random() - 0.5) * 0.2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _themeTileCache = new Map();

function finalizeCanvasTex(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function drawBorderAndRivets(ctx, size, stroke, dotColor, inset = 12, dotR = 3) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
  ctx.fillStyle = dotColor;
  [[inset + 8, inset + 8], [size - inset - 8, inset + 8], [inset + 8, size - inset - 8], [size - inset - 8, size - inset - 8]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, dotR, 0, Math.PI * 2);
    ctx.fill();
  });
}

function buildThemeTileCanvas(themeId, isLight) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);

  if (themeId === 'board-tactical') {
    ctx.fillStyle = isLight ? '#b8c4d0' : '#2c3542';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isLight ? 'rgba(51,65,85,0.28)' : 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2);
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size);
    ctx.stroke();
    if (!isLight) {
      ctx.fillStyle = 'rgba(250,204,21,0.16)';
      for (let i = -size; i < size * 2; i += 28) {
        ctx.beginPath();
        ctx.moveTo(i, 0); ctx.lineTo(i + 12, 0); ctx.lineTo(i - 6, 18); ctx.lineTo(i - 18, 18);
        ctx.closePath(); ctx.fill();
      }
    }
    drawBorderAndRivets(ctx, size, isLight ? 'rgba(30,41,59,0.45)' : 'rgba(56,189,248,0.42)', isLight ? '#475569' : '#38bdf8', 10, 3.5);
    addNoise(ctx, size, 16);
    return canvas;
  }

  if (themeId === 'board-space') {
    ctx.fillStyle = isLight ? '#cfd9e6' : '#13203b';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isLight ? 'rgba(14,165,233,0.32)' : 'rgba(34,211,238,0.48)';
    ctx.lineWidth = isLight ? 2.5 : 3;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.beginPath();
    ctx.moveTo(size / 2, 18); ctx.lineTo(size / 2, size - 18);
    ctx.moveTo(18, size / 2); ctx.lineTo(size - 18, size / 2);
    ctx.stroke();
    ctx.fillStyle = isLight ? '#0284c7' : '#22d3ee';
    ctx.fillRect(size / 2 - 14, size / 2 - 14, 28, 28);
    ctx.fillStyle = isLight ? '#e0f2fe' : '#0b1426';
    ctx.fillRect(size / 2 - 8, size / 2 - 8, 16, 16);
    drawBorderAndRivets(ctx, size, isLight ? 'rgba(51,65,85,0.4)' : 'rgba(56,189,248,0.55)', isLight ? '#0284c7' : '#67e8f9', 8, 3);
    addNoise(ctx, size, 10);
    return canvas;
  }

  if (themeId === 'board-pirate') {
    ctx.fillStyle = isLight ? '#c8a165' : '#4a2f1d';
    ctx.fillRect(0, 0, size, size);
    const plankCount = 4;
    const ph = size / plankCount;
    for (let i = 0; i < plankCount; i++) {
      ctx.fillStyle = i % 2 === 0
        ? (isLight ? 'rgba(255,232,185,0.16)' : 'rgba(120,76,42,0.22)')
        : (isLight ? 'rgba(120,78,34,0.18)' : 'rgba(28,16,10,0.3)');
      ctx.fillRect(0, i * ph, size, ph);
      ctx.strokeStyle = isLight ? 'rgba(66,42,20,0.55)' : 'rgba(18,10,6,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, i * ph); ctx.lineTo(size, i * ph);
      ctx.stroke();
      ctx.strokeStyle = isLight ? 'rgba(92,58,28,0.15)' : 'rgba(217,155,78,0.12)';
      ctx.lineWidth = 1.5;
      for (let g = 12; g < ph - 8; g += 16) {
        ctx.beginPath();
        ctx.moveTo(0, i * ph + g);
        ctx.quadraticCurveTo(size * 0.5, i * ph + g + ((i + g) % 2 === 0 ? 4 : -4), size, i * ph + g);
        ctx.stroke();
      }
      ctx.fillStyle = isLight ? '#78350f' : '#d97706';
      [18, size - 18].forEach((nx) => {
        ctx.beginPath(); ctx.arc(nx, i * ph + ph * 0.35, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(nx, i * ph + ph * 0.65, 3, 0, Math.PI * 2); ctx.fill();
      });
    }
    addNoise(ctx, size, 18);
    return canvas;
  }

  if (themeId === 'board-cube') {
    const cells = 8;
    const cs = size / cells;
    const palette = isLight
      ? ['#e4d9b5', '#d9cb9e', '#ece4c8', '#cebe8c']
      : ['#3e7c36', '#2f612a', '#4d8e42', '#356b2e'];
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        ctx.fillStyle = palette[(x * 3 + y * 5 + (x ^ y)) % palette.length];
        ctx.fillRect(x * cs, y * cs, cs, cs);
      }
    }
    ctx.strokeStyle = isLight ? 'rgba(120,96,52,0.28)' : 'rgba(20,45,20,0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    return canvas;
  }

  if (themeId === 'board-blocky') {
    ctx.fillStyle = isLight ? '#8c7a62' : '#1e242c';
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const cols = 2;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 4;
        const by = r * rh + 4;
        ctx.fillStyle = isLight ? (r % 2 === 0 ? '#d8c3a5' : '#ccb494') : (r % 2 === 0 ? '#475569' : '#3a4656');
        ctx.fillRect(bx, by, cw - 8, rh - 8);
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(bx, by, cw - 8, 5);
      }
    }
    addNoise(ctx, size, 16);
    return canvas;
  }

  if (themeId === 'board-zombie') {
    ctx.fillStyle = isLight ? '#a8a293' : '#262b26';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = isLight ? 'rgba(87,83,78,0.22)' : 'rgba(74,222,128,0.14)';
      ctx.beginPath();
      ctx.arc(((i * 73) % size), ((i * 109) % size), 22 + (i % 3) * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = isLight ? 'rgba(41,37,36,0.55)' : 'rgba(134,239,172,0.34)';
    ctx.lineWidth = isLight ? 2.5 : 2;
    ctx.beginPath();
    ctx.moveTo(20, 40); ctx.lineTo(95, 88); ctx.lineTo(132, 165); ctx.lineTo(220, 208);
    ctx.moveTo(95, 88); ctx.lineTo(160, 56);
    ctx.moveTo(132, 165); ctx.lineTo(74, 212);
    ctx.stroke();
    addNoise(ctx, size, 26);
    return canvas;
  }

  if (themeId === 'board-adv') {
    ctx.fillStyle = isLight ? '#c7baa2' : '#32313a';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isLight ? 'rgba(92,72,48,0.45)' : 'rgba(251,146,60,0.38)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    ctx.beginPath();
    ctx.moveTo(size / 2, 42); ctx.lineTo(size - 42, size / 2); ctx.lineTo(size / 2, size - 42); ctx.lineTo(42, size / 2);
    ctx.closePath();
    ctx.strokeStyle = isLight ? 'rgba(120,82,42,0.28)' : 'rgba(251,191,36,0.22)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawBorderAndRivets(ctx, size, isLight ? 'rgba(68,52,36,0.5)' : 'rgba(15,23,42,0.7)', isLight ? '#78350f' : '#fb923c', 14, 4);
    addNoise(ctx, size, 22);
    return canvas;
  }

  if (themeId === 'board-rpg') {
    ctx.fillStyle = isLight ? '#ebe4d1' : '#244a3a';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isLight ? 'rgba(180,152,96,0.22)' : 'rgba(167,243,208,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 60); ctx.bezierCurveTo(90, 120, 160, 20, size, 140);
    ctx.moveTo(40, size); ctx.bezierCurveTo(110, 170, 170, 220, size, 190);
    ctx.stroke();
    drawBorderAndRivets(ctx, size, isLight ? 'rgba(217,164,54,0.62)' : 'rgba(192,132,252,0.48)', isLight ? '#d9a436' : '#c084fc', 12, 3.5);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 42, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? 'rgba(217,164,54,0.28)' : 'rgba(250,204,21,0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
    addNoise(ctx, size, 12);
    return canvas;
  }

  if (themeId === 'board-wiz') {
    ctx.fillStyle = isLight ? '#b8b2c8' : '#241838';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isLight ? 'rgba(76,29,149,0.4)' : 'rgba(232,121,249,0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 38, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? 'rgba(220,38,38,0.28)' : 'rgba(250,204,21,0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();
    [[size / 2, 22, size / 2, 58], [size / 2, size - 22, size / 2, size - 58], [22, size / 2, 58, size / 2], [size - 22, size / 2, size - 58, size / 2]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    addNoise(ctx, size, 14);
    return canvas;
  }

  return null;
}

/**
 * Returns cached { light, dark } CanvasTextures tailored to each of the 9 board themes.
 * Returns null for 'default' (Warzone Base keeps classic sand + army camo).
 */
export function createThemeTilePair(themeId) {
  if (!themeId || themeId === 'default') return null;
  if (_themeTileCache.has(themeId)) return _themeTileCache.get(themeId);
  const lc = buildThemeTileCanvas(themeId, true);
  const dc = buildThemeTileCanvas(themeId, false);
  if (!lc || !dc) return null;
  const pair = {
    light: finalizeCanvasTex(lc),
    dark: finalizeCanvasTex(dc)
  };
  _themeTileCache.set(themeId, pair);
  return pair;
}
