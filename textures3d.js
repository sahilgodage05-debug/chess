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
