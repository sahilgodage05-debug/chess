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
  'board-tactical': { repeat: 12, roughness: 0.90, metalness: 0.05, fogTint: '#8096ac', fogDensity: 0.011 },
  'board-space':    { repeat: 10, roughness: 0.95, metalness: 0.06, fogTint: '#050a18', fogDensity: 0.011 },
  'board-pirate':   { repeat: 12, roughness: 0.28, metalness: 0.16, fogTint: '#6aaec7', fogDensity: 0.009 },
  'board-cube':     { repeat: 10, roughness: 0.88, metalness: 0.02, fogTint: '#7ba8b8', fogDensity: 0.011 },
  'board-blocky':   { repeat: 13, roughness: 0.52, metalness: 0.08, fogTint: '#7998b0', fogDensity: 0.011 },
  'board-zombie':   { repeat: 10, roughness: 0.94, metalness: 0.04, fogTint: '#3e3d34', fogDensity: 0.013 },
  'board-adv':      { repeat: 11, roughness: 0.88, metalness: 0.06, fogTint: '#5c524a', fogDensity: 0.012 },
  'board-rpg':      { repeat: 10, roughness: 0.90, metalness: 0.02, fogTint: '#6d9470', fogDensity: 0.011 },
  'board-wiz':      { repeat: 10, roughness: 0.84, metalness: 0.10, fogTint: '#231a3a', fogDensity: 0.013 }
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
    // Crisp daylight urban asphalt & concrete sidewalk grid (bright, realistic, never pitch-black)
    ctx.fillStyle = '#48505c';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 6000; i++) {
      const v = 60 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      const sz = 1 + rnd() * 2.2;
      ctx.fillRect(rnd() * S, rnd() * S, sz, sz);
    }
    // Clean concrete sidewalk borders along each city block tile
    ctx.fillStyle = 'rgba(130, 140, 152, 0.36)';
    ctx.fillRect(0, 0, S, 36); ctx.fillRect(0, S - 36, S, 36);
    ctx.fillRect(0, 0, 36, S); ctx.fillRect(S - 36, 0, 36, S);
    ctx.strokeStyle = 'rgba(40, 48, 58, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, S, S);
    ctx.strokeRect(36, 36, S - 72, S - 72);
    // Subtle road center dashes (weathered ochre)
    ctx.fillStyle = 'rgba(218, 186, 98, 0.42)';
    for (let y = 52; y < S - 52; y += 84) ctx.fillRect(S / 2 - 3, y, 6, 36);
    // Clean crosswalk bars on avenue edges
    ctx.fillStyle = 'rgba(220, 226, 234, 0.28)';
    for (let x = 58; x < S - 58; x += 34) {
      ctx.fillRect(x, 42, 16, 24);
      ctx.fillRect(x, S - 66, 16, 24);
    }
    // Subtle damp road variation & hairline cracks
    for (let i = 0; i < 8; i++) {
      const ox = rnd() * S, oy = rnd() * S, rx = 20 + rnd() * 38, ry = 14 + rnd() * 26;
      const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, rx);
      g.addColorStop(0, `rgba(28, 34, 44, ${0.14 + rnd() * 0.12})`);
      g.addColorStop(1, 'rgba(28, 34, 44, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(ox, oy, rx, ry, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(28, 34, 42, 0.45)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 10; i++) {
      let x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (rnd() - 0.5) * 44; y += (rnd() - 0.5) * 44; ctx.lineTo(x, y); }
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
    // Clean, realistic daylight city plaza: concrete apron, curb, tactical barriers,
    // side-avenue streetlamps (clear sightline!), tidy planter hedges — NO black monolith boxes!
    const concreteDark = new THREE.MeshStandardMaterial({ color: '#5b6472', roughness: 0.88, metalness: 0.04 });
    const concreteLight = new THREE.MeshStandardMaterial({ color: '#86909e', roughness: 0.86 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#333d4b', metalness: 0.55, roughness: 0.46 });
    const ochreMat = new THREE.MeshBasicMaterial({ color: '#d4b254', transparent: true, opacity: 0.82 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#788290', roughness: 0.90 });

    // Raised concrete plaza apron + outer sidewalk ring
    const apron = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.10, 11.8), concreteDark);
    apron.position.y = groundY + 0.05;
    grp.add(apron);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.055, 13.6), concreteLight);
    curb.position.y = groundY + 0.027;
    grp.add(curb);

    // Extended city block sidewalk pads beneath the Ring 1 & Ring 2 avenues
    const roadCrossMat = new THREE.MeshStandardMaterial({ color: '#3e4652', roughness: 0.92 });
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 92), roadCrossMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(0, groundY + 0.012, 0);
    grp.add(roadNS);
    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(92, 5.6), roadCrossMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.set(0, groundY + 0.014, 0);
    grp.add(roadEW);
    // Clean sidewalk corners flanking the 4-avenue intersection
    [[-13, -13], [13, -13], [-13, 13], [13, 13]].forEach(([sx, sz]) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.04, 15.5), sidewalkMat);
      pad.position.set(sx, groundY + 0.02, sz);
      grp.add(pad);
    });

    // Clean avenue center dashes leading into the city horizon (instanced)
    const dashPlacements = [];
    for (let i = -3; i <= 3; i++) {
      const p = i * 1.65;
      dashPlacements.push({ x: p, y: groundY + 0.06, z: 6.42 });
      dashPlacements.push({ x: p, y: groundY + 0.06, z: -6.42 });
      dashPlacements.push({ x: 6.42, y: groundY + 0.06, z: p, ry: Math.PI / 2 });
      dashPlacements.push({ x: -6.42, y: groundY + 0.06, z: p, ry: Math.PI / 2 });
    }
    for (let d = 9.5; d <= 36; d += 3.2) {
      dashPlacements.push({ x: 0, y: groundY + 0.02, z: -d, ry: Math.PI / 2 });
      dashPlacements.push({ x: 0, y: groundY + 0.02, z: d, ry: Math.PI / 2 });
      dashPlacements.push({ x: -d, y: groundY + 0.02, z: 0 });
      dashPlacements.push({ x: d, y: groundY + 0.02, z: 0 });
    }
    addInstanced(new THREE.BoxGeometry(1.1, 0.01, 0.12), ochreMat, dashPlacements);

    // 12 Low tidy perimeter concrete barriers (kept out of direct center camera sightline)
    const barrierPlacements = [
      { x: -4.4, y: groundY + 0.22, z:  6.95, ry: 0.0 }, { x:  4.4, y: groundY + 0.22, z:  6.95, ry: 0.0 },
      { x: -4.4, y: groundY + 0.22, z: -6.95, ry: 0.0 }, { x:  4.4, y: groundY + 0.22, z: -6.95, ry: 0.0 },
      { x: -6.95, y: groundY + 0.22, z: -4.3, ry: Math.PI / 2 }, { x: -6.95, y: groundY + 0.22, z: -2.4, ry: Math.PI / 2 },
      { x: -6.95, y: groundY + 0.22, z:  2.4, ry: Math.PI / 2 }, { x: -6.95, y: groundY + 0.22, z:  4.3, ry: Math.PI / 2 },
      { x:  6.95, y: groundY + 0.22, z: -4.3, ry: Math.PI / 2 }, { x:  6.95, y: groundY + 0.22, z: -2.4, ry: Math.PI / 2 },
      { x:  6.95, y: groundY + 0.22, z:  2.4, ry: Math.PI / 2 }, { x:  6.95, y: groundY + 0.22, z:  4.3, ry: Math.PI / 2 }
    ];
    addInstanced(new THREE.BoxGeometry(1.48, 0.44, 0.28), concreteLight, barrierPlacements);
    addInstanced(new THREE.BoxGeometry(1.52, 0.12, 0.42), concreteDark, barrierPlacements.map((p) => ({ ...p, y: groundY + 0.06 })));

    // 12 Steel corner bollards framing the plaza entrance
    const bollardPts = [
      [-6.1, 6.1], [-5.2, 6.1], [5.2, 6.1], [6.1, 6.1],
      [-6.1, -6.1], [-5.2, -6.1], [5.2, -6.1], [6.1, -6.1],
      [-6.1, -5.2], [-6.1, 5.2], [6.1, -5.2], [6.1, 5.2]
    ].map(([x, z]) => ({ x, y: groundY + 0.30, z }));
    addInstanced(new THREE.CylinderGeometry(0.075, 0.085, 0.56, 8), steelMat, bollardPts);
    addInstanced(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), ochreMat, bollardPts.map((p) => ({ ...p, y: groundY + 0.50 })));

    // 8 Side-avenue & rear-plaza L-arm streetlamps (ZERO poles blocking the +Z front camera!)
    const lampCoords = [
      [-8.4, -7.8,  Math.PI * 0.25], [ 8.4, -7.8, -Math.PI * 0.25],
      [-8.8, -2.6,  Math.PI * 0.5],  [ 8.8, -2.6, -Math.PI * 0.5],
      [-8.8,  2.6,  Math.PI * 0.5],  [ 8.8,  2.6, -Math.PI * 0.5],
      [-8.2, -16.5, Math.PI * 0.5],  [ 8.2, -16.5, -Math.PI * 0.5]
    ];
    addInstanced(new THREE.CylinderGeometry(0.05, 0.08, 3.1, 6), steelMat,
      lampCoords.map(([x, z]) => ({ x, y: groundY + 1.55, z })));
    addInstanced(new THREE.BoxGeometry(0.10, 0.07, 0.85), steelMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.38, y: groundY + 3.06, z: z + Math.cos(ry) * 0.38, ry })));
    addInstanced(new THREE.BoxGeometry(0.22, 0.07, 0.38), steelMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.74, y: groundY + 3.04, z: z + Math.cos(ry) * 0.74, ry })));
    addInstanced(new THREE.BoxGeometry(0.16, 0.03, 0.28), lampGlowMat,
      lampCoords.map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 0.74, y: groundY + 2.99, z: z + Math.cos(ry) * 0.74, ry })));

    // Crisp city park trees & manicured hedges lining avenues (instanced trunks + faceted foliage!)
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.94 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#466a3d', roughness: 0.88, flatShading: true });
    const hedgePts = [];
    const treePts = [];
    const treeCoords = [
      [-8.2, -5.2], [8.2, -5.2], [-8.2, 5.2], [8.2, 5.2],
      [-5.6, -9.2], [5.6, -9.2], [-16.2, -4.8], [16.2, -4.8],
      [-16.2, 4.8], [16.2, 4.8], [-4.8, -16.2], [4.8, -16.2],
      [-4.8, 16.2], [4.8, 16.2], [-18.5, -14.5], [18.5, -14.5]
    ];
    treeCoords.slice(0, countOf(16)).forEach(([tx, tz]) => {
      treePts.push({ x: tx, y: groundY + 0.85, z: tz, s: 0.9 + rnd() * 0.35 });
      hedgePts.push({ x: tx + (rnd() - 0.5) * 0.4, y: groundY + 0.22, z: tz + (rnd() - 0.5) * 0.4, sx: 1.0, sy: 0.48, sz: 1.0 });
    });
    addInstanced(new THREE.CylinderGeometry(0.10, 0.16, 1.5, 6), trunkMat, treePts);
    addInstanced(new THREE.DodecahedronGeometry(0.82, 0), leafMat,
      treePts.map((p) => ({ x: p.x, y: groundY + 1.95 * p.s, z: p.z, ry: rnd() * Math.PI, sx: p.s * 0.95, sy: p.s * 1.1, sz: p.s * 0.95 })));
    addInstanced(new THREE.BoxGeometry(1.1, 0.46, 1.1), concreteLight,
      treePts.map((p) => ({ x: p.x, y: groundY + 0.20, z: p.z })));
    addInstanced(new THREE.DodecahedronGeometry(0.44, 0), leafMat, hedgePts);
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
    // Sunlit tropical harbor: sandy island shore, layered seafoam surf & instanced coral/reef/sea-stacks
    addRing(5.8, 9.2, '#d9be82', null, 1, 48, 0.028);
    addRing(9.4, 10.15, '#e0f2fe', true, 0.72, 56, 0.036);
    addRing(10.75, 11.45, '#bae6fd', true, 0.34, 56, 0.024);
    addRing(13.2, 13.55, '#e0f2fe', true, 0.22, 64, 0.020);
    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const reefMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, flatShading: true });
    const coralMat = new THREE.MeshStandardMaterial({ color: '#e07a5f', roughness: 0.85, flatShading: true });
    const bushMat = new THREE.MeshStandardMaterial({ color: '#3b6f34', roughness: 0.88, flatShading: true });
    const stackPts = [];
    const coralPts = [];
    const shrubPts = [];
    for (let i = 0; i < countOf(18); i++) {
      const ang = (i / countOf(18)) * Math.PI * 2 + rnd() * 0.22;
      const r = i < 10 ? (11.5 + rnd() * 6.5) : (20 + rnd() * 12);
      const sc = i < 10 ? (0.85 + rnd() * 1.1) : (2.2 + rnd() * 2.8);
      stackPts.push({ x: Math.cos(ang) * r, y: groundY + sc * 0.32, z: Math.sin(ang) * r, ry: rnd() * Math.PI, sx: sc, sy: sc * (0.75 + rnd() * 0.45), sz: sc });
    }
    for (let i = 0; i < countOf(14); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 2.2;
      const sc = 0.45 + rnd() * 0.55;
      coralPts.push({ x: Math.cos(ang) * r, y: groundY + sc * 0.14, z: Math.sin(ang) * r, ry: rnd() * Math.PI, sx: sc, sy: sc * 0.65, sz: sc });
    }
    for (let i = 0; i < countOf(12); i++) {
      const ang = (i / countOf(12)) * Math.PI * 2 + 0.3;
      const r = 7.1 + rnd() * 1.0;
      shrubPts.push({ x: Math.cos(ang) * r, y: groundY + 0.34, z: Math.sin(ang) * r, ry: rnd() * Math.PI, s: 0.85 + rnd() * 0.4 });
    }
    addInstanced(rockGeo, reefMat, stackPts);
    addInstanced(new THREE.DodecahedronGeometry(0.4, 0), coralMat, coralPts);
    addInstanced(new THREE.ConeGeometry(0.48, 0.72, 6), bushMat, shrubPts);
  } else if (themeId === 'board-cube') {
    // Stepped voxel cliffs/ridges + voxel pond + instanced foliage blocks across the valley
    const grassA = new THREE.MeshStandardMaterial({ color: '#4f9c42', roughness: 0.86 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#7b7c82', roughness: 0.92 });
    const dirtMat = new THREE.MeshStandardMaterial({ color: '#7d5a3b', roughness: 0.94 });
    const ridgePts = [];
    const earthPts = [];
    for (let i = 0; i < countOf(32); i++) {
      const ang = (i / countOf(32)) * Math.PI * 2 + rnd() * 0.15;
      const r = i < 16 ? (8.2 + rnd() * 6.5) : (16.5 + rnd() * 11.5);
      const h = i < 16 ? (0.55 + Math.floor(rnd() * 3) * 0.45) : (1.5 + Math.floor(rnd() * 4) * 0.75);
      const w = i < 16 ? (1.0 + rnd() * 0.9) : (2.2 + rnd() * 2.0);
      const tx = Math.round(Math.cos(ang) * r);
      const tz = Math.round(Math.sin(ang) * r);
      ridgePts.push({ x: tx, y: groundY + h, z: tz, sx: w, sy: 0.35, sz: w });
      earthPts.push({ x: tx, y: groundY + h / 2, z: tz, sx: w * 0.98, sy: h, sz: w * 0.98 });
    }
    addInstanced(new THREE.BoxGeometry(1, 1, 1), grassA, ridgePts);
    addInstanced(new THREE.BoxGeometry(1, 1, 1), earthPts.length % 2 === 0 ? dirtMat : stoneMat, earthPts);
    const pond = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.06, 2.5),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.18, metalness: 0.18 })
    );
    pond.position.set(-9.4, groundY + 0.03, 1.4);
    grp.add(pond);
  } else if (themeId === 'board-blocky') {
    // Clean courtyard brick apron, manicured hedges, instanced stone battlement ring & colorful planters
    const frameMat = new THREE.MeshStandardMaterial({ color: '#b5afa6', roughness: 0.62 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2b5e36', roughness: 0.72 });
    const stoneTrim = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.78 });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 13.2), frameMat);
    pad.position.y = groundY + 0.06;
    grp.add(pad);
    const hGeo = new THREE.BoxGeometry(2.0, 0.68, 0.72);
    addInstanced(hGeo, hedgeMat, [
      { x: -6.9, y: groundY + 0.36, z: -3.5, ry: Math.PI / 2 },
      { x: -6.9, y: groundY + 0.36, z:  3.5, ry: Math.PI / 2 },
      { x:  6.9, y: groundY + 0.36, z: -3.5, ry: Math.PI / 2 },
      { x:  6.9, y: groundY + 0.36, z:  3.5, ry: Math.PI / 2 }
    ]);
    const flowerPts = [];
    for (let i = 0; i < countOf(24); i++) {
      const ang = (i / countOf(24)) * Math.PI * 2 + 0.1;
      const r = 13.8 + rnd() * 6.5;
      flowerPts.push({ x: Math.cos(ang) * r, y: groundY + 0.18, z: Math.sin(ang) * r, s: 0.8 + rnd() * 0.5 });
    }
    addInstanced(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 8), stoneTrim, flowerPts);
    addInstanced(new THREE.DodecahedronGeometry(0.32, 0), hedgeMat, flowerPts.map((p) => ({ ...p, y: groundY + 0.44 })));
  } else if (themeId === 'board-zombie') {
    // Quarantine perimeter: instanced muted toxic puddles, traffic cones & weathered concrete rubble (1 draw call each!)
    const oozeMat = new THREE.MeshBasicMaterial({ color: '#7ea82a', transparent: true, opacity: 0.56, side: THREE.DoubleSide });
    addInstanced(new THREE.CircleGeometry(1.0, 16), oozeMat, [
      { x: -8.2, y: groundY + 0.032, z:  2.2, rx: -Math.PI / 2, sx: 1.4, sy: 1.2, sz: 1 },
      { x:  8.4, y: groundY + 0.032, z: -3.1, rx: -Math.PI / 2, sx: 1.7, sy: 1.3, sz: 1 },
      { x: -6.4, y: groundY + 0.032, z: -7.4, rx: -Math.PI / 2, sx: 1.2, sy: 1.0, sz: 1 },
      { x:  6.0, y: groundY + 0.032, z:  7.8, rx: -Math.PI / 2, sx: 1.35, sy: 1.15, sz: 1 }
    ]);
    const coneMat = new THREE.MeshStandardMaterial({ color: '#d96b27', roughness: 0.68 });
    const rubbleMat = new THREE.MeshStandardMaterial({ color: '#504c46', roughness: 0.96, flatShading: true });
    const conePts = [];
    const rubblePts = [];
    for (let i = 0; i < countOf(28); i++) {
      const ang = (i / countOf(28)) * Math.PI * 2 + rnd() * 0.22;
      const r = i < 12 ? (7.4 + rnd() * 3.8) : (12.5 + rnd() * 9.5);
      if (i % 3 === 0 && r < 11) {
        conePts.push({ x: Math.cos(ang) * r, y: groundY + 0.24, z: Math.sin(ang) * r, rz: (rnd() - 0.5) * 0.55 });
      } else {
        const sc = 0.45 + rnd() * 0.95;
        rubblePts.push({ x: Math.cos(ang) * r, y: groundY + sc * 0.16, z: Math.sin(ang) * r, ry: rnd() * Math.PI, sx: sc * 1.15, sy: sc * 0.52, sz: sc });
      }
    }
    addInstanced(new THREE.ConeGeometry(0.18, 0.48, 8), coneMat, conePts);
    addInstanced(new THREE.DodecahedronGeometry(0.55, 0), rubbleMat, rubblePts);
  } else if (themeId === 'board-adv') {
    // Ancient stone courtyard plaza, instanced mossy runestones, perimeter wall pillars & amber braziers
    addRing(5.8, 8.2, '#6f6960', null, 1, 8, 0.02);
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#5e5952', roughness: 0.90, flatShading: true });
    const flameMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    const runePts = [];
    for (let i = 0; i < countOf(14); i++) {
      const ang = (i / countOf(14)) * Math.PI * 2;
      const r = 10.6 + rnd() * 8.5;
      runePts.push({ x: Math.cos(ang) * r, y: groundY + 0.78, z: Math.sin(ang) * r, ry: ang + Math.PI / 2, rx: (rnd() - 0.5) * 0.1 });
    }
    addInstanced(new THREE.BoxGeometry(0.58, 1.65, 0.30), stoneMat, runePts);
    const brazierPts = [[-6.8, -6.8], [6.8, -6.8], [-6.8, 6.8], [6.8, 6.8]].map(([x, z]) => ({ x, y: groundY + 0.46, z }));
    addInstanced(new THREE.CylinderGeometry(0.32, 0.44, 0.92, 6), stoneMat, brazierPts);
    addInstanced(new THREE.ConeGeometry(0.24, 0.58, 6), flameMat, brazierPts.map((p) => ({ ...p, y: groundY + 1.18 })));
  } else if (themeId === 'board-rpg') {
    // Sunlit fantasy courtyard path, mana spring pond, instanced mossy boulders & meadow grove tufts
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 24),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.22, roughness: 0.2 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-8.8, groundY + 0.03, 3.4);
    grp.add(pond);
    addRing(5.8, 7.6, '#b0a082', null, 0.8, 48, 0.018);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, flatShading: true });
    const shrubMat = new THREE.MeshStandardMaterial({ color: '#3a6e34', roughness: 0.88, flatShading: true });
    const rockPts = [];
    const shrubPts = [];
    for (let i = 0; i < countOf(24); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 8.4 + rnd() * 11.5;
      const sc = 0.5 + rnd() * 0.85;
      if (i % 2 === 0) rockPts.push({ x: Math.cos(ang) * r, y: groundY + sc * 0.18, z: Math.sin(ang) * r, ry: rnd() * Math.PI, sx: sc, sy: sc * 0.65, sz: sc });
      else shrubPts.push({ x: Math.cos(ang) * r, y: groundY + 0.30, z: Math.sin(ang) * r, ry: rnd() * Math.PI, sx: sc * 1.1, sy: sc * 0.72, sz: sc * 1.1 });
    }
    addInstanced(new THREE.DodecahedronGeometry(0.55, 0), rockMat, rockPts);
    addInstanced(new THREE.DodecahedronGeometry(0.45, 0), shrubMat, shrubPts);
  } else if (themeId === 'board-wiz') {
    // Moonlit gothic arcane courtyard: refined violet ritual circles & instanced obsidian spires
    addRing(6.1, 6.32, '#a855f7', true, 0.78, 64, 0.032);
    addRing(7.45, 7.60, '#9333ea', true, 0.48, 64, 0.028);
    const obsMat = new THREE.MeshStandardMaterial({ color: '#26203a', roughness: 0.5, metalness: 0.38, flatShading: true });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
    const spirePts = [];
    for (let i = 0; i < countOf(18); i++) {
      const ang = (i / countOf(18)) * Math.PI * 2 + rnd() * 0.16;
      const r = 10.5 + rnd() * 10.5;
      const sc = 0.75 + rnd() * 1.25;
      spirePts.push({ x: Math.cos(ang) * r, y: groundY + sc * 1.15, z: Math.sin(ang) * r, rx: (rnd() - 0.5) * 0.18, ry: rnd() * Math.PI, rz: (rnd() - 0.5) * 0.18, sx: sc * 0.78, sy: sc, sz: sc * 0.78 });
    }
    addInstanced(new THREE.ConeGeometry(0.55, 2.5, 5), obsMat, spirePts);
    addInstanced(new THREE.OctahedronGeometry(0.24, 0), glowMat, [
      { x: -6.8, y: groundY + 1.45, z: -6.8 }, { x: 6.8, y: groundY + 1.45, z: -6.8 },
      { x: -6.8, y: groundY + 1.45, z:  6.8 }, { x: 6.8, y: groundY + 1.45, z:  6.8 }
    ]);
  }

  return grp;
}
