// ==================== THEME-SPECIFIC PROCEDURAL GROUND TEXTURES & 3D DRESSING ====================
// Shared by board3d.js (Battle) and lobby.js (3D Command Lobby).
// Zero external asset downloads; cached 512x512 CanvasTextures + lightweight low-poly props.

import * as THREE from 'three';

const textureCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const THEME_GROUND_META = {
  'board-tactical': { repeat: 12, roughness: 0.92, metalness: 0.08, fogTint: '#2b3440', fogDensity: 0.015 },
  'board-space':    { repeat: 10, roughness: 0.95, metalness: 0.06, fogTint: '#050a18', fogDensity: 0.011 },
  'board-pirate':   { repeat: 12, roughness: 0.34, metalness: 0.18, fogTint: '#0e7490' },
  'board-cube':     { repeat: 10, roughness: 0.88, metalness: 0.02, fogTint: '#3f7b3a' },
  'board-blocky':   { repeat: 13, roughness: 0.42, metalness: 0.12, fogTint: '#2f6d3a' },
  'board-zombie':   { repeat: 10, roughness: 0.95, metalness: 0.04, fogTint: '#3d3a2c' },
  'board-adv':      { repeat: 11, roughness: 0.88, metalness: 0.06, fogTint: '#3d382f' },
  'board-rpg':      { repeat: 10, roughness: 0.90, metalness: 0.02, fogTint: '#355c31' },
  'board-wiz':      { repeat: 10, roughness: 0.82, metalness: 0.10, fogTint: '#1a112d' }
};

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { canvas: c, ctx: c.getContext('2d') };
}

function finalizeTex(canvas, repeat) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function getThemeGroundTexture(themeId) {
  const meta = THEME_GROUND_META[themeId];
  if (!meta) return null;
  if (textureCache.has(themeId)) return textureCache.get(themeId);

  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const rnd = mulberry32(themeId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17));

  if (themeId === 'board-tactical') {
    // Mature weathered urban asphalt: fine aggregate, tar cracks, crosswalk bars, drains & grime
    ctx.fillStyle = '#2d333c';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 6500; i++) {
      const v = 34 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      const sz = 1 + rnd() * 2.2;
      ctx.fillRect(rnd() * S, rnd() * S, sz, sz);
    }
    // Concrete sidewalk border panels along tile seams
    ctx.fillStyle = 'rgba(72, 79, 90, 0.24)';
    ctx.fillRect(0, 0, S, 26); ctx.fillRect(0, S - 26, S, 26);
    ctx.strokeStyle = 'rgba(15, 19, 25, 0.62)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, S, S);
    ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke();
    // Subtle worn asphalt lane dashes (desaturated military ochre, never bright cartoon yellow)
    ctx.fillStyle = 'rgba(186, 154, 78, 0.34)';
    for (let y = 26; y < S; y += 84) ctx.fillRect(S / 2 - 3, y, 6, 34);
    // Faint crosswalk stripes near edge
    ctx.fillStyle = 'rgba(180, 186, 196, 0.16)';
    for (let x = 44; x < S - 44; x += 36) ctx.fillRect(x, 34, 18, 22);
    // Oil stains & damp road wear patches
    for (let i = 0; i < 12; i++) {
      const ox = rnd() * S, oy = rnd() * S, rx = 18 + rnd() * 42, ry = 12 + rnd() * 28;
      const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, rx);
      g.addColorStop(0, `rgba(12, 16, 22, ${0.22 + rnd() * 0.18})`);
      g.addColorStop(1, 'rgba(12, 16, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(ox, oy, rx, ry, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Storm drain grate
    ctx.fillStyle = '#181c23';
    ctx.fillRect(36, S / 2 - 14, 24, 28);
    ctx.strokeStyle = 'rgba(100, 110, 125, 0.45)';
    ctx.lineWidth = 2;
    for (let gy = S / 2 - 10; gy <= S / 2 + 10; gy += 5) {
      ctx.beginPath(); ctx.moveTo(39, gy); ctx.lineTo(57, gy); ctx.stroke();
    }
    // Tar-sealed hairline cracks
    ctx.strokeStyle = 'rgba(12, 15, 20, 0.72)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      let x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 46; y += (rnd() - 0.5) * 46; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (themeId === 'board-space') {
    // Deep lunar basalt regolith with multi-scale craters, ejecta streaks & subtle industrial deck lines
    ctx.fillStyle = '#202634';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5600; i++) {
      const v = 24 + Math.floor(rnd() * 44);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 15})`;
      const r = 1 + rnd() * 2.2;
      ctx.fillRect(rnd() * S, rnd() * S, r, r);
    }
    // Subtle lighter mare/dust drifts
    for (let i = 0; i < 14; i++) {
      const dx = rnd() * S, dy = rnd() * S, dr = 30 + rnd() * 70;
      const dg = ctx.createRadialGradient(dx, dy, 4, dx, dy, dr);
      dg.addColorStop(0, 'rgba(72, 84, 108, 0.22)');
      dg.addColorStop(1, 'rgba(32, 38, 52, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
    }
    // Layered shaded impact craters with crisp lit rim
    for (let i = 0; i < 28; i++) {
      const cx = rnd() * S, cy = rnd() * S, cr = 7 + rnd() * 36;
      const g = ctx.createRadialGradient(cx - cr * 0.22, cy - cr * 0.22, cr * 0.12, cx, cy, cr);
      g.addColorStop(0, 'rgba(10, 14, 24, 0.78)');
      g.addColorStop(0.72, 'rgba(22, 28, 42, 0.48)');
      g.addColorStop(0.89, 'rgba(128, 142, 168, 0.36)');
      g.addColorStop(1, 'rgba(32, 38, 52, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    // Subtle rover tread tracks across regolith
    ctx.strokeStyle = 'rgba(12, 16, 26, 0.38)';
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(S, 240); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 198); ctx.lineTo(S, 258); ctx.stroke();
    ctx.setLineDash([]);
    // Micro-boulders & regolith gravel
    for (let i = 0; i < 140; i++) {
      const rx = rnd() * S, ry = rnd() * S, rr = 1.0 + rnd() * 3.0;
      ctx.fillStyle = rnd() > 0.45 ? '#556278' : '#141925';
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (themeId === 'board-pirate') {
    // Rich turquoise tropical ocean with layered wave crests & sunlight glints
    const bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#0c6c8e');
    bg.addColorStop(0.5, '#0e87a8');
    bg.addColorStop(1, '#08597a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);
    // Caustic bright bands
    for (let i = 0; i < 48; i++) {
      const y = rnd() * S;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.34)' : 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 2 + rnd() * 5;
      ctx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const wy = y + Math.sin((x / S) * Math.PI * 4 + i * 0.9) * (6 + rnd() * 2);
        if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    // Deep wave troughs
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(7, 52, 74, 0.22)';
      ctx.beginPath();
      ctx.ellipse(rnd() * S, rnd() * S, 24 + rnd() * 44, 6 + rnd() * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sparkle glints
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2);
    }
  } else if (themeId === 'board-cube') {
    // Crisp voxel pixel-art grass meadow
    const cell = 32;
    const greens = ['#4e9e42', '#58ad4a', '#468f3c', '#61b850', '#3f8536'];
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        ctx.fillStyle = greens[Math.floor(rnd() * greens.length)];
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, cell, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y + cell - 4, cell, 4);
        if (rnd() > 0.78) {
          // Tiny voxel flower/pebble
          ctx.fillStyle = rnd() > 0.5 ? '#fde047' : (rnd() > 0.5 ? '#f8fafc' : '#fb7185');
          ctx.fillRect(x + 10 + Math.floor(rnd() * 10), y + 10 + Math.floor(rnd() * 10), 6, 6);
        }
      }
    }
  } else if (themeId === 'board-blocky') {
    // Classic studded plastic brick baseplate
    ctx.fillStyle = '#3b8c4a';
    ctx.fillRect(0, 0, S, S);
    const step = 64;
    for (let y = 0; y < S; y += step) {
      for (let x = 0; x < S; x += step) {
        // Tile seam
        ctx.strokeStyle = 'rgba(18, 56, 26, 0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);
        // Stud shadow
        const cx = x + step / 2, cy = y + step / 2, r = 16;
        ctx.fillStyle = 'rgba(12, 40, 18, 0.45)';
        ctx.beginPath(); ctx.arc(cx + 3, cy + 4, r, 0, Math.PI * 2); ctx.fill();
        // Stud top
        const g = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, r);
        g.addColorStop(0, '#6ed17c');
        g.addColorStop(0.7, '#44a055');
        g.addColorStop(1, '#2f7a3e');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (themeId === 'board-zombie') {
    // Cracked scorched wasteland earth with toxic green puddles & tire ruts
    ctx.fillStyle = '#474033';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 3800; i++) {
      const r = 52 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${r},${r - 5},${r - 14})`;
      ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
    // Scorched cracks
    ctx.strokeStyle = 'rgba(20, 18, 14, 0.72)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 24; i++) {
      let x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 56; y += (rnd() - 0.5) * 56; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // Dead patches & muted hazard flecks
    for (let i = 0; i < 6; i++) {
      const px = rnd() * S, py = rnd() * S, pr = 14 + rnd() * 24;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, 'rgba(132, 204, 22, 0.42)');
      g.addColorStop(0.6, 'rgba(77, 124, 15, 0.2)');
      g.addColorStop(1, 'rgba(71, 64, 51, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
    // Tire tracks
    ctx.strokeStyle = 'rgba(24, 20, 16, 0.36)';
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(140, 0); ctx.lineTo(140, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(186, 0); ctx.lineTo(186, S); ctx.stroke();
    ctx.setLineDash([]);
  } else if (themeId === 'board-adv') {
    // Mossy castle cobblestone flagstones
    ctx.fillStyle = '#3b352c';
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4 + (r % 2);
      const cw = S / cols;
      const offset = (r % 2) * (cw * 0.45);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        const tone = 82 + Math.floor(rnd() * 34);
        ctx.fillStyle = `rgb(${tone + 6},${tone},${tone - 10})`;
        ctx.fillRect(bx, by, cw - 6, rh - 6);
        ctx.fillStyle = 'rgba(255,248,220,0.09)';
        ctx.fillRect(bx, by, cw - 6, 5);
        if (rnd() > 0.65) {
          ctx.fillStyle = 'rgba(74, 118, 56, 0.42)';
          ctx.beginPath(); ctx.arc(bx + rnd() * (cw - 12), by + rnd() * (rh - 12), 5 + rnd() * 10, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  } else if (themeId === 'board-rpg') {
    // Lush sunlit fantasy meadow with clover & wildflowers
    ctx.fillStyle = '#3f7d3a';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(104, 178, 72, 0.34)' : 'rgba(38, 92, 42, 0.36)';
      ctx.beginPath(); ctx.arc(rnd() * S, rnd() * S, 10 + rnd() * 26, 0, Math.PI * 2); ctx.fill();
    }
    // Grass blade strokes
    for (let i = 0; i < 900; i++) {
      const gx = rnd() * S, gy = rnd() * S;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(134, 239, 172, 0.25)' : 'rgba(21, 70, 32, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (rnd() - 0.5) * 6, gy - 6 - rnd() * 6); ctx.stroke();
    }
    // Wildflowers
    const flowerCols = ['#fde047', '#f472b6', '#e0f2fe', '#c084fc'];
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = flowerCols[Math.floor(rnd() * flowerCols.length)];
      ctx.beginPath(); ctx.arc(rnd() * S, rnd() * S, 2.5 + rnd() * 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (themeId === 'board-wiz') {
    // Dark moonlit gothic cobblestone with violet arcane seams & moss
    ctx.fillStyle = '#1b142c';
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = S / cols;
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        const v = 40 + Math.floor(rnd() * 24);
        ctx.fillStyle = `rgb(${v + 12},${v + 2},${v + 28})`;
        ctx.fillRect(bx, by, cw - 6, rh - 6);
        if (rnd() > 0.72) {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.26)';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx + 1, by + 1, cw - 8, rh - 8);
        }
      }
    }
    // Subtle arcane glow dust
    for (let i = 0; i < 40; i++) {
      const px = rnd() * S, py = rnd() * S;
      ctx.fillStyle = `rgba(192, 132, 252, ${0.08 + rnd() * 0.14})`;
      ctx.beginPath(); ctx.arc(px, py, 3 + rnd() * 8, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = finalizeTex(canvas, meta.repeat);
  textureCache.set(themeId, tex);
  return tex;
}

export function disposeThemeGroundDressing(grp) {
  if (!grp) return;
  const geos = new Set();
  const mats = new Set();
  grp.traverse((c) => {
    if (c.geometry) geos.add(c.geometry);
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach((m) => mats.add(m));
      else mats.add(c.material);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  grp.parent?.remove(grp);
}

// ==================== LIGHTWEIGHT THEME 3D GROUND DRESSING ====================
export function buildThemeGroundDressing(themeId, { groundY = -0.82, isLowGfx = false } = {}) {
  const grp = new THREE.Group();
  grp.userData.themeDressingId = themeId;
  if (!THEME_GROUND_META[themeId]) return grp;

  const rnd = mulberry32(themeId.length * 997 + 42);
  const density = isLowGfx ? 0.55 : 1.0;
  const countOf = (n) => Math.max(4, Math.round(n * density));
  const _dummy = new THREE.Object3D();

  const addInstanced = (geo, mat, placements) => {
    if (!placements.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, placements.length);
    placements.forEach((p, idx) => {
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
      _dummy.scale.set(p.sx ?? p.s ?? 1, p.sy ?? p.s ?? 1, p.sz ?? p.s ?? 1);
      _dummy.updateMatrix();
      im.setMatrixAt(idx, _dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    grp.add(im);
    return im;
  };

  const addRing = (innerR, outerR, color, emissive = null, opacity = 1, segs = 48, yOff = 0.025) => {
    const mat = emissive
      ? new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.85, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, segs), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = groundY + yOff;
    grp.add(mesh);
    return mesh;
  };

  if (themeId === 'board-tactical') {
    // Mature Urban Forward Operating Base: beveled concrete plaza, tactical barriers,
    // L-arm sodium streetlamps, sandbag rubble grounding & misty horizon skyline (all InstancedMesh!)
    const concreteDark = new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.92, metalness: 0.05 });
    const concreteLight = new THREE.MeshStandardMaterial({ color: '#58606c', roughness: 0.90 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1f2630', metalness: 0.68, roughness: 0.42 });
    const ochreMat = new THREE.MeshBasicMaterial({ color: '#b5923e', transparent: true, opacity: 0.72 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#f5d487' });

    // Raised concrete apron + outer sidewalk curb framing the board
    const apron = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.09, 11.6), concreteDark);
    apron.position.y = groundY + 0.045;
    grp.add(apron);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.05, 12.8), concreteLight);
    curb.position.y = groundY + 0.025;
    grp.add(curb);

    // Subtle weathered tactical dashed edge markers (instanced, muted military ochre)
    const dashPlacements = [];
    for (let i = -3; i <= 3; i++) {
      const p = i * 1.65;
      dashPlacements.push({ x: p, y: groundY + 0.094, z: 6.18 });
      dashPlacements.push({ x: p, y: groundY + 0.094, z: -6.18 });
      dashPlacements.push({ x: 6.18, y: groundY + 0.094, z: p, ry: Math.PI / 2 });
      dashPlacements.push({ x: -6.18, y: groundY + 0.094, z: p, ry: Math.PI / 2 });
    }
    addInstanced(new THREE.BoxGeometry(0.85, 0.012, 0.11), ochreMat, dashPlacements);

    // 16 Fortified concrete Jersey barriers around the 4 checkpoints
    const barrierPlacements = [
      // South & North flanking the avenue
      { x: -4.2, y: groundY + 0.24, z:  6.95, ry: 0.04 }, { x: -2.4, y: groundY + 0.24, z:  6.98, ry: -0.03 },
      { x:  2.4, y: groundY + 0.24, z:  6.98, ry: 0.02 }, { x:  4.2, y: groundY + 0.24, z:  6.95, ry: -0.05 },
      { x: -4.2, y: groundY + 0.24, z: -6.95, ry: -0.03 }, { x: -2.4, y: groundY + 0.24, z: -6.98, ry: 0.04 },
      { x:  2.4, y: groundY + 0.24, z: -6.98, ry: -0.02 }, { x:  4.2, y: groundY + 0.24, z: -6.95, ry: 0.03 },
      // West & East flanks
      { x: -6.95, y: groundY + 0.24, z: -4.1, ry: Math.PI / 2 + 0.05 }, { x: -6.98, y: groundY + 0.24, z: -2.2, ry: Math.PI / 2 },
      { x: -6.98, y: groundY + 0.24, z:  2.2, ry: Math.PI / 2 - 0.03 }, { x: -6.95, y: groundY + 0.24, z:  4.1, ry: Math.PI / 2 },
      { x:  6.95, y: groundY + 0.24, z: -4.1, ry: Math.PI / 2 }, { x:  6.98, y: groundY + 0.24, z: -2.2, ry: Math.PI / 2 + 0.04 },
      { x:  6.98, y: groundY + 0.24, z:  2.2, ry: Math.PI / 2 }, { x:  6.95, y: groundY + 0.24, z:  4.1, ry: Math.PI / 2 - 0.04 }
    ];
    addInstanced(new THREE.BoxGeometry(1.52, 0.48, 0.30), concreteLight, barrierPlacements);
    addInstanced(new THREE.BoxGeometry(1.56, 0.14, 0.46), concreteDark, barrierPlacements.map((p) => ({ ...p, y: groundY + 0.07 })));

    // 12 Steel corner bollards
    const bollardPts = [
      [-6.1, 6.1], [-5.2, 6.1], [5.2, 6.1], [6.1, 6.1],
      [-6.1, -6.1], [-5.2, -6.1], [5.2, -6.1], [6.1, -6.1],
      [-6.1, -5.2], [-6.1, 5.2], [6.1, -5.2], [6.1, 5.2]
    ].map(([x, z]) => ({ x, y: groundY + 0.34, z }));
    addInstanced(new THREE.CylinderGeometry(0.08, 0.09, 0.62, 8), steelMat, bollardPts);
    addInstanced(new THREE.CylinderGeometry(0.084, 0.084, 0.08, 8), ochreMat, bollardPts.map((p) => ({ ...p, y: groundY + 0.56 })));

    // 8 Industrial L-arm streetlamps (dark pole + angled overhang + recessed fixture housing + sodium lens)
    const lampCoords = [
      [-7.7, -7.7,  Math.PI * 0.25], [ 7.7, -7.7, -Math.PI * 0.25],
      [-7.7,  7.7,  Math.PI * 0.75], [ 7.7,  7.7, -Math.PI * 0.75],
      [-8.2,  0.0,  Math.PI * 0.5],  [ 8.2,  0.0, -Math.PI * 0.5],
      [ 0.0, -8.2,  0.0],            [ 0.0,  8.2,  Math.PI]
    ];
    addInstanced(new THREE.CylinderGeometry(0.055, 0.085, 3.3, 6), steelMat,
      lampCoords.map(([x, z]) => ({ x, y: groundY + 1.65, z })));
    addInstanced(new THREE.BoxGeometry(0.11, 0.08, 0.92), steelMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.42, y: groundY + 3.26, z: z + Math.cos(ry) * 0.42, ry })));
    addInstanced(new THREE.BoxGeometry(0.24, 0.07, 0.42), steelMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.80, y: groundY + 3.24, z: z + Math.cos(ry) * 0.80, ry })));
    addInstanced(new THREE.BoxGeometry(0.18, 0.03, 0.30), lampGlowMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.80, y: groundY + 3.19, z: z + Math.cos(ry) * 0.80, ry })));

    // Instanced concrete rubble & debris slabs grounding buildings & barriers (eliminates floating clean-box look)
    const rubblePts = [];
    for (let i = 0; i < countOf(36); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 7.5;
      const sc = 0.25 + rnd() * 0.55;
      rubblePts.push({
        x: Math.cos(ang) * r,
        y: groundY + sc * 0.14,
        z: Math.sin(ang) * r,
        rx: rnd() * 0.5, ry: rnd() * Math.PI, rz: rnd() * 0.5,
        sx: sc * (0.9 + rnd() * 0.7), sy: sc * (0.35 + rnd() * 0.4), sz: sc * (0.8 + rnd() * 0.6)
      });
    }
    addInstanced(new THREE.DodecahedronGeometry(0.5, 0), concreteLight, rubblePts);

    // Instanced desaturated olive urban foliage clusters
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#334631', roughness: 0.94, flatShading: true });
    const bushPts = [];
    for (let i = 0; i < countOf(16); i++) {
      const ang = (i / countOf(16)) * Math.PI * 2 + 0.18;
      const r = 8.4 + rnd() * 5.2;
      bushPts.push({
        x: Math.cos(ang) * r, y: groundY + 0.24, z: Math.sin(ang) * r,
        ry: rnd() * Math.PI,
        sx: 0.75 + rnd() * 0.55, sy: 0.5 + rnd() * 0.35, sz: 0.75 + rnd() * 0.55
      });
    }
    addInstanced(new THREE.DodecahedronGeometry(0.52, 0), foliageMat, bushPts);

    // Distant silhouette skyline towers faded into atmospheric fog (huge depth, 1 draw call!)
    const skyTowerMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.9, metalness: 0.2 });
    const winStripMat = new THREE.MeshBasicMaterial({ color: '#8ba4bf', transparent: true, opacity: 0.24 });
    const towerPts = [];
    const winPts = [];
    for (let i = 0; i < countOf(18); i++) {
      const ang = (i / countOf(18)) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
      const r = 24 + rnd() * 14;
      const w = 3.2 + rnd() * 3.8;
      const h = 9 + rnd() * 16;
      const d = 3.0 + rnd() * 3.5;
      const tx = Math.cos(ang) * r, tz = Math.sin(ang) * r;
      towerPts.push({ x: tx, y: groundY + h / 2 - 0.2, z: tz, ry: ang, sx: w, sy: h, sz: d });
      winPts.push({ x: Math.cos(ang) * (r - d * 0.52), y: groundY + h * 0.65, z: Math.sin(ang) * (r - d * 0.52), ry: ang, sx: w * 0.62, sy: 0.22, sz: 0.08 });
      winPts.push({ x: Math.cos(ang) * (r - d * 0.52), y: groundY + h * 0.42, z: Math.sin(ang) * (r - d * 0.52), ry: ang, sx: w * 0.45, sy: 0.18, sz: 0.08 });
    }
    addInstanced(new THREE.BoxGeometry(1, 1, 1), skyTowerMat, towerPts);
    addInstanced(new THREE.BoxGeometry(1, 1, 1), winStripMat, winPts);
  } else if (themeId === 'board-space') {
    // Mature Deep-Space Lunar Colony: brushed-titanium octagonal launch apron, pressurized
    // corridor tubes, sculpted comms pylons, clustered basalt crags & distant crater ridge!
    const hullDark = new THREE.MeshStandardMaterial({ color: '#1b2434', metalness: 0.72, roughness: 0.38 });
    const hullLight = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.55, roughness: 0.46 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78 });
    const amberMat = new THREE.MeshBasicMaterial({ color: '#d99b3d', transparent: true, opacity: 0.72 });

    // Raised octagonal titanium launch apron around board
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(6.85, 7.25, 0.09, 8), hullDark);
    apron.position.y = groundY + 0.045;
    apron.rotation.y = Math.PI / 8;
    grp.add(apron);
    addRing(6.55, 6.72, '#38bdf8', true, 0.62, 8, 0.094).rotation.z = Math.PI / 8;

    // West & East ship landing pads (subtle industrial decks, zero cartoonish neon)
    const padCoords = [[-9.2, -2.5, 2.75], [9.4, 2.5, 2.55]];
    padCoords.forEach(([px, pz, pr]) => {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr + 0.35, 0.08, 8), hullDark);
      deck.position.set(px, groundY + 0.04, pz);
      grp.add(deck);
      const trim = new THREE.Mesh(new THREE.RingGeometry(pr - 0.18, pr - 0.06, 8), amberMat);
      trim.rotation.x = -Math.PI / 2;
      trim.position.set(px, groundY + 0.086, pz);
      grp.add(trim);
    });

    // Pressurized steel colony corridor tubes visually connecting the North Bio-Domes
    const tubeGeo = new THREE.CylinderGeometry(0.32, 0.32, 4.4, 10);
    const t1 = new THREE.Mesh(tubeGeo, hullLight);
    t1.rotation.z = Math.PI / 2;
    t1.position.set(6.2, groundY + 0.42, -9.0);
    grp.add(t1);
    const t2 = new THREE.Mesh(tubeGeo, hullLight);
    t2.rotation.z = Math.PI / 2;
    t2.rotation.y = 0.38;
    t2.position.set(9.8, groundY + 0.42, -7.2);
    grp.add(t2);

    // 2 Compact industrial comms radar towers on opposite corners
    [[-10.8, -8.8, 0.6], [10.8, -8.8, -0.6]].forEach(([cx, cz, ry]) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 3.8, 6), hullLight);
      mast.position.set(cx, groundY + 1.9, cz);
      grp.add(mast);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.42, 10, 1, true), hullDark);
      dish.position.set(cx, groundY + 3.85, cz);
      dish.rotation.set(Math.PI * 0.65, ry, 0);
      grp.add(dish);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), cyanMat);
      tip.position.set(cx, groundY + 4.18, cz);
      grp.add(tip);
    });

    // 8 Sculpted orbital perimeter beacon pylons (instanced gunmetal base + dark housing + cyan strip)
    const beaconPts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      beaconPts.push({ x: Math.cos(ang) * 7.05, y: groundY, z: Math.sin(ang) * 7.05, ry: -ang });
    }
    addInstanced(new THREE.BoxGeometry(0.32, 0.16, 0.32), hullDark, beaconPts.map((p) => ({ ...p, y: groundY + 0.08 })));
    addInstanced(new THREE.BoxGeometry(0.16, 0.62, 0.16), hullLight, beaconPts.map((p) => ({ ...p, y: groundY + 0.44 })));
    addInstanced(new THREE.BoxGeometry(0.19, 0.10, 0.19), cyanMat, beaconPts.map((p) => ({ ...p, y: groundY + 0.72 })));

    // 38 Instanced lunar basalt boulders & crags in natural geological clusters (1 draw call!)
    const rockMat = new THREE.MeshStandardMaterial({ color: '#475266', roughness: 0.96, flatShading: true });
    const rockPts = [];
    for (let i = 0; i < countOf(38); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = i < 20 ? (8.2 + rnd() * 7.5) : (16.5 + rnd() * 14.0);
      const sc = i < 20 ? (0.28 + rnd() * 0.75) : (1.1 + rnd() * 2.4);
      rockPts.push({
        x: Math.cos(ang) * r,
        y: groundY + sc * 0.18,
        z: Math.sin(ang) * r,
        rx: rnd() * 0.6, ry: rnd() * Math.PI, rz: rnd() * 0.6,
        sx: sc * (0.9 + rnd() * 0.6), sy: sc * (0.42 + rnd() * 0.48), sz: sc * (0.85 + rnd() * 0.5)
      });
    }
    addInstanced(new THREE.DodecahedronGeometry(0.55, 0), rockMat, rockPts);

    // 8 Raised lunar crater rims in midground
    const craterPts = [];
    for (let i = 0; i < countOf(8); i++) {
      const ang = (i / countOf(8)) * Math.PI * 2 + 0.35;
      const r = 13.0 + rnd() * 11.5;
      const sc = 1.0 + rnd() * 1.4;
      craterPts.push({ x: Math.cos(ang) * r, y: groundY + 0.04, z: Math.sin(ang) * r, rx: Math.PI / 2, sx: sc, sy: sc, sz: 0.42 });
    }
    addInstanced(new THREE.TorusGeometry(1.15, 0.22, 6, 16), rockMat, craterPts);
  } else if (themeId === 'board-pirate') {
    // Sandy cove island shore + crisp seafoam surf rings hugging the 9.6-radius island cylinder
    addRing(5.8, 9.1, '#d6b87c', null, 1, 48, 0.028);
    addRing(9.35, 10.05, '#e0f2fe', true, 0.72, 56, 0.036);
    addRing(10.65, 11.25, '#bae6fd', true, 0.36, 56, 0.025);
    const coralGeo = new THREE.DodecahedronGeometry(0.42, 0);
    const coralMats = [
      new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.8, flatShading: true })
    ];
    for (let i = 0; i < countOf(18); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 5.8;
      const m = new THREE.Mesh(coralGeo, coralMats[i % coralMats.length]);
      const sc = 0.55 + rnd() * 0.85;
      m.scale.set(sc, sc * 0.65, sc);
      m.position.set(Math.cos(ang) * r, groundY + sc * 0.14, Math.sin(ang) * r);
      m.rotation.y = rnd() * Math.PI;
      grp.add(m);
    }
    const bushGeo = new THREE.ConeGeometry(0.45, 0.75, 6);
    const bushMat = new THREE.MeshStandardMaterial({ color: '#3f7c34', roughness: 0.88, flatShading: true });
    for (let i = 0; i < countOf(10); i++) {
      const ang = (i / countOf(10)) * Math.PI * 2 + 0.3;
      const r = 7.2 + rnd() * 1.1;
      const f = new THREE.Mesh(bushGeo, bushMat);
      f.position.set(Math.cos(ang) * r, groundY + 0.38, Math.sin(ang) * r);
      grp.add(f);
    }
  } else if (themeId === 'board-cube') {
    // Stepped voxel stone/grass blocks + blocky flower patches + voxel pond
    const cubeGeo = new THREE.BoxGeometry(1.1, 0.65, 1.1);
    const mats = [
      new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.9 })
    ];
    for (let i = 0; i < countOf(26); i++) {
      const ang = (i / countOf(26)) * Math.PI * 2 + rnd() * 0.2;
      const r = 7.6 + rnd() * 7.8;
      const b = new THREE.Mesh(cubeGeo, mats[i % mats.length]);
      const h = 0.5 + Math.floor(rnd() * 3) * 0.45;
      b.scale.set(0.8 + rnd() * 0.8, h, 0.8 + rnd() * 0.8);
      b.position.set(Math.round(Math.cos(ang) * r), groundY + (0.65 * h) / 2, Math.round(Math.sin(ang) * r));
      grp.add(b);
    }
    const pond = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.08, 2.2),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.2, metalness: 0.2 })
    );
    pond.position.set(-9.2, groundY + 0.04, 1.4);
    grp.add(pond);
  } else if (themeId === 'board-blocky') {
    // Framed colorful brick walkway + hedge rows + glowing brick bollards
    const frameMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.45 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55 });
    const flowerCols = ['#ef4444', '#facc15', '#3b82f6', '#ec4899'];
    const pad = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.14, 12.8), frameMat);
    pad.position.y = groundY + 0.06;
    grp.add(pad);
    const hGeo = new THREE.BoxGeometry(1.9, 0.65, 0.72);
    [[-6.8, -3.5], [-6.8, 3.5], [6.8, -3.5], [6.8, 3.5]].forEach(([x, z]) => {
      const h = new THREE.Mesh(hGeo, hedgeMat);
      h.position.set(x, groundY + 0.34, z);
      h.rotation.y = Math.PI / 2;
      grp.add(h);
    });
    const studGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10);
    const flowerMats = flowerCols.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
    for (let i = 0; i < countOf(24); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 6.5;
      const fl = new THREE.Mesh(studGeo, flowerMats[i % flowerMats.length]);
      fl.position.set(Math.cos(ang) * r, groundY + 0.12, Math.sin(ang) * r);
      grp.add(fl);
    }
  } else if (themeId === 'board-zombie') {
    // Toxic glowing radioactive ooze puddles + tilted cones + rubble piles
    const oozeMat = new THREE.MeshBasicMaterial({ color: '#84cc16', transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    [[-7.8, 2.2, 1.4], [8.1, -3.1, 1.7], [-6.2, -7.4, 1.15], [5.8, 7.6, 1.3]].forEach(([x, z, r]) => {
      const p = new THREE.Mesh(new THREE.CircleGeometry(r, 18), oozeMat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, groundY + 0.03, z);
      grp.add(p);
    });
    const coneGeo = new THREE.ConeGeometry(0.22, 0.56, 8);
    const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.65 });
    const rubbleGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const rubbleMat = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.96, flatShading: true });
    for (let i = 0; i < countOf(18); i++) {
      const ang = (i / countOf(18)) * Math.PI * 2 + rnd() * 0.25;
      const r = 7.2 + rnd() * 8.5;
      if (i % 3 === 0) {
        const cn = new THREE.Mesh(coneGeo, coneMat);
        cn.position.set(Math.cos(ang) * r, groundY + 0.22, Math.sin(ang) * r);
        cn.rotation.z = (rnd() - 0.5) * 0.75;
        grp.add(cn);
      } else {
        const rb = new THREE.Mesh(rubbleGeo, rubbleMat);
        const sc = 0.5 + rnd() * 0.9;
        rb.scale.set(sc * 1.1, sc * 0.55, sc);
        rb.position.set(Math.cos(ang) * r, groundY + sc * 0.14, Math.sin(ang) * r);
        grp.add(rb);
      }
    }
  } else if (themeId === 'board-adv') {
    // Mossy courtyard stone ring + runestones + amber braziers
    addRing(5.8, 7.6, '#78716c', null, 1, 8, 0.02);
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#6b655d', roughness: 0.9, flatShading: true });
    const runeGeo = new THREE.BoxGeometry(0.55, 1.55, 0.28);
    const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
    for (let i = 0; i < countOf(10); i++) {
      const ang = (i / countOf(10)) * Math.PI * 2;
      const r = 8.4 + rnd() * 4.5;
      const st = new THREE.Mesh(runeGeo, stoneMat);
      st.position.set(Math.cos(ang) * r, groundY + 0.72, Math.sin(ang) * r);
      st.rotation.set((rnd() - 0.5) * 0.12, ang + Math.PI / 2, (rnd() - 0.5) * 0.1);
      grp.add(st);
    }
    [[-6.6, -6.6], [6.6, -6.6], [-6.6, 6.6], [6.6, 6.6]].forEach(([x, z]) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.9, 6), stoneMat);
      ped.position.set(x, groundY + 0.45, z); grp.add(ped);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 6), flameMat);
      fire.position.set(x, groundY + 1.15, z); grp.add(fire);
    });
  } else if (themeId === 'board-rpg') {
    // Lush flower clusters + mana pond + glowing fairy mushrooms + mossy boulders
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 24),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.28, roughness: 0.18 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-8.6, groundY + 0.03, 3.2);
    grp.add(pond);
    addRing(5.8, 7.2, '#b8a98a', null, 0.75, 48, 0.018);
    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, flatShading: true });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.85 });
    const capMats = [
      new THREE.MeshStandardMaterial({ color: '#c084fc', emissive: '#7e22ce', emissiveIntensity: 0.35 }),
      new THREE.MeshStandardMaterial({ color: '#f472b6', emissive: '#be185d', emissiveIntensity: 0.3 })
    ];
    for (let i = 0; i < countOf(20); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 7.5;
      const px = Math.cos(ang) * r, pz = Math.sin(ang) * r;
      if (i % 2 === 0) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.38, 6), stemMat);
        stem.position.set(px, groundY + 0.19, pz); grp.add(stem);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 7), capMats[i % capMats.length]);
        cap.position.set(px, groundY + 0.44, pz); grp.add(cap);
      } else {
        const rk = new THREE.Mesh(rockGeo, rockMat);
        const sc = 0.5 + rnd() * 0.75;
        rk.scale.set(sc, sc * 0.65, sc);
        rk.position.set(px, groundY + sc * 0.18, pz);
        grp.add(rk);
      }
    }
  } else if (themeId === 'board-wiz') {
    // Glowing violet arcane ritual circle + jagged obsidian spires + purple lanterns
    addRing(6.15, 6.42, '#c084fc', true, 0.88, 64, 0.032);
    addRing(7.45, 7.62, '#a855f7', true, 0.62, 64, 0.028);
    addRing(8.8, 8.95, '#e879f9', true, 0.38, 64, 0.024);
    const spireGeo = new THREE.ConeGeometry(0.55, 2.5, 5);
    const obsMat = new THREE.MeshStandardMaterial({ color: '#1e1b2e', roughness: 0.45, metalness: 0.4, flatShading: true });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#d8b4fe' });
    for (let i = 0; i < countOf(14); i++) {
      const ang = (i / countOf(14)) * Math.PI * 2 + rnd() * 0.18;
      const r = 9.2 + rnd() * 7.0;
      const sp = new THREE.Mesh(spireGeo, obsMat);
      const sc = 0.7 + rnd() * 1.15;
      sp.scale.set(sc * 0.8, sc, sc * 0.8);
      sp.position.set(Math.cos(ang) * r, groundY + sc * 1.1, Math.sin(ang) * r);
      sp.rotation.set((rnd() - 0.5) * 0.2, rnd() * Math.PI, (rnd() - 0.5) * 0.2);
      grp.add(sp);
    }
    [[-6.8, -6.8], [6.8, -6.8], [-6.8, 6.8], [6.8, 6.8]].forEach(([x, z]) => {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat);
      orb.position.set(x, groundY + 1.45, z); grp.add(orb);
    });
  }

  return grp;
}
