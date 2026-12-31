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

// ==================== BESPOKE THEMED CHESSBOARDS & ARENA FRAMES ====================
export const THEME_ARENA_META = {
  'board-tactical': {
    name: 'Iron Strike Plaza',
    lightBase: '#cfd8e3', lightAccent: '#b4c2d1',
    darkBase: '#3f4c5d',  darkAccent: '#2f3a48',
    lightRough: 0.78, darkRough: 0.68, metalness: 0.14,
    slabColor: '#5c6675', slabRough: 0.80, slabMetal: 0.12,
    rimColor: '#252e3a', trimColor: '#38bdf8', trimEmissive: 0.45,
    coordColor: '#e2e8f0', coordBg: 'rgba(20, 28, 38, 0.72)',
    tilePattern: 'tactical', ornament: 'bollard', accentColor: '#38bdf8'
  },
  'board-space': {
    name: 'Starforge Orbital Deck',
    lightBase: '#d4e2f0', lightAccent: '#aec4dc',
    darkBase: '#1f3354',  darkAccent: '#13223b',
    lightRough: 0.45, darkRough: 0.36, metalness: 0.42,
    slabColor: '#1e293b', slabRough: 0.38, slabMetal: 0.55,
    rimColor: '#0f172a', trimColor: '#38bdf8', trimEmissive: 0.95,
    coordColor: '#7dd3fc', coordBg: 'rgba(8, 15, 32, 0.78)',
    tilePattern: 'space', ornament: 'pylon', accentColor: '#22d3ee'
  },
  'board-pirate': {
    name: 'Buccaneer Galleon Deck',
    lightBase: '#dec293', lightAccent: '#c4a26d',
    darkBase: '#6d4123',  darkAccent: '#4f2c15',
    lightRough: 0.82, darkRough: 0.78, metalness: 0.06,
    slabColor: '#57351e', slabRough: 0.88, slabMetal: 0.05,
    rimColor: '#b58d3d', trimColor: '#f59e0b', trimEmissive: 0.30,
    coordColor: '#fef3c7', coordBg: 'rgba(54, 30, 14, 0.76)',
    tilePattern: 'planks', ornament: 'lantern', accentColor: '#fbbf24'
  },
  'board-zombie': {
    name: 'Quarantine Outbreak Pad',
    lightBase: '#bdb9a6', lightAccent: '#9e9985',
    darkBase: '#3b3e36',  darkAccent: '#2b2d27',
    lightRough: 0.92, darkRough: 0.88, metalness: 0.06,
    slabColor: '#40423b', slabRough: 0.92, slabMetal: 0.06,
    rimColor: '#ca8a04', trimColor: '#eab308', trimEmissive: 0.25,
    coordColor: '#fef08a', coordBg: 'rgba(28, 30, 24, 0.82)',
    tilePattern: 'hazard', ornament: 'beacon', accentColor: '#f59e0b'
  },
  'board-cube': {
    name: 'Voxel Realm Tabletop',
    lightBase: '#e0d9b6', lightAccent: '#c7be95',
    darkBase: '#42733c',  darkAccent: '#30572c',
    lightRough: 0.86, darkRough: 0.84, metalness: 0.02,
    slabColor: '#7a5436', slabRough: 0.90, slabMetal: 0.02,
    rimColor: '#5c3c24', trimColor: '#84cc16', trimEmissive: 0.20,
    coordColor: '#fef9c3', coordBg: 'rgba(52, 34, 20, 0.76)',
    tilePattern: 'voxel', ornament: 'torch', accentColor: '#fb923c'
  },
  'board-blocky': {
    name: 'Kingdom Bastion Courtyard',
    lightBase: '#e3d6ba', lightAccent: '#cbbca0',
    darkBase: '#4e5f70',  darkAccent: '#3a4856',
    lightRough: 0.84, darkRough: 0.80, metalness: 0.06,
    slabColor: '#6b7280', slabRough: 0.88, slabMetal: 0.05,
    rimColor: '#374151', trimColor: '#e5e7eb', trimEmissive: 0.12,
    coordColor: '#f8fafc', coordBg: 'rgba(31, 41, 55, 0.76)',
    tilePattern: 'castle', ornament: 'merlon', accentColor: '#ef4444'
  },
  'board-adv': {
    name: 'Dungeon Relic Sanctum',
    lightBase: '#ded0b6', lightAccent: '#c4b08c',
    darkBase: '#3d343d',  darkAccent: '#2b242b',
    lightRough: 0.56, darkRough: 0.52, metalness: 0.18,
    slabColor: '#453b35', slabRough: 0.72, slabMetal: 0.18,
    rimColor: '#b4832c', trimColor: '#f59e0b', trimEmissive: 0.42,
    coordColor: '#fde68a', coordBg: 'rgba(36, 26, 24, 0.80)',
    tilePattern: 'relic', ornament: 'brazier', accentColor: '#f97316'
  },
  'board-rpg': {
    name: 'Emerald Citadel Court',
    lightBase: '#d8d2b4', lightAccent: '#bfb793',
    darkBase: '#36543d',  darkAccent: '#253c2a',
    lightRough: 0.82, darkRough: 0.78, metalness: 0.06,
    slabColor: '#544634', slabRough: 0.88, slabMetal: 0.06,
    rimColor: '#8c6d3f', trimColor: '#4ade80', trimEmissive: 0.25,
    coordColor: '#ecfccb', coordBg: 'rgba(26, 44, 28, 0.78)',
    tilePattern: 'moss', ornament: 'rpgLantern', accentColor: '#4ade80'
  },
  'board-wiz': {
    name: 'Arcane Spire Altar',
    lightBase: '#cdc3e3', lightAccent: '#aea0cc',
    darkBase: '#2a2045',  darkAccent: '#1b1330',
    lightRough: 0.44, darkRough: 0.34, metalness: 0.32,
    slabColor: '#1f1833', slabRough: 0.46, slabMetal: 0.32,
    rimColor: '#6d28d9', trimColor: '#c084fc', trimEmissive: 0.88,
    coordColor: '#e9d5ff', coordBg: 'rgba(22, 12, 40, 0.82)',
    tilePattern: 'arcane', ornament: 'crystal', accentColor: '#d946ef'
  }
};

function makeTileCanvasTex(pattern, isLight, baseHex, accentHex) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32((isLight ? 101 : 211) + pattern.length * 37 + pattern.charCodeAt(0) * 13);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'tactical') {
    // Subtle concrete/slate grain + crisp bevel border
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
      ctx.fillRect(rng() * size, rng() * size, 3 + rng() * 5, 3 + rng() * 5);
    }
    if (!isLight) {
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 10;
      for (let x = -size; x < size * 2; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + size, size); ctx.stroke();
      }
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, size - 10, size - 10);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);
  } else if (pattern === 'space') {
    // Chamfered hull panel seams + corner rivets + subtle cyan micro-dots
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, isLight ? 'rgba(255,255,255,0.18)' : 'rgba(56,189,248,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.10)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, size - 16, size - 16);
    ctx.strokeStyle = isLight ? 'rgba(100,116,139,0.28)' : 'rgba(56,189,248,0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, size - 48, size - 48);
    ctx.fillStyle = isLight ? '#64748b' : '#38bdf8';
    [[32, 32], [size - 32, 32], [32, size - 32], [size - 32, size - 32]].forEach(([rx, ry]) => {
      ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
    });
    if (!isLight) {
      ctx.fillStyle = 'rgba(56,189,248,0.12)';
      for (let gx = 48; gx < size - 40; gx += 32) {
        for (let gy = 48; gy < size - 40; gy += 32) {
          ctx.fillRect(gx - 2, gy - 2, 4, 4);
        }
      }
    }
  } else if (pattern === 'planks') {
    // Ship deck planks with wood grain & iron nails
    const rows = 4;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (r % 2 === 0) ? baseHex : accentHex;
      ctx.globalAlpha = r % 2 === 0 ? 1 : 0.48;
      ctx.fillRect(0, r * rh, size, rh);
      ctx.globalAlpha = 1;
      for (let s = 0; s < 14; s++) {
        ctx.strokeStyle = isLight ? 'rgba(120,76,36,0.12)' : 'rgba(255,220,175,0.08)';
        ctx.lineWidth = 2;
        const yy = r * rh + 4 + rng() * (rh - 8);
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(size, yy + (rng() - 0.5) * 4); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(28,16,8,0.55)';
      ctx.fillRect(0, r * rh, size, 4);
      // Iron nail dots
      ctx.fillStyle = 'rgba(30,24,20,0.65)';
      [[18, r * rh + 14], [18, (r + 1) * rh - 14], [size - 18, r * rh + 14], [size - 18, (r + 1) * rh - 14]].forEach(([nx, ny]) => {
        ctx.beginPath(); ctx.arc(nx, ny, 3.2, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.strokeStyle = 'rgba(40,22,10,0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);
  } else if (pattern === 'hazard') {
    // Cracked concrete / weathered quarantine asphalt
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,240,0.06)' : 'rgba(15,15,12,0.09)';
      ctx.fillRect(rng() * size, rng() * size, 2 + rng() * 6, 2 + rng() * 6);
    }
    ctx.strokeStyle = isLight ? 'rgba(55,55,48,0.28)' : 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      let x = rng() * size, y = rng() * size;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rng() - 0.5) * 60; y += (rng() - 0.5) * 60; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, size - 10, size - 10);
    if (!isLight) {
      ctx.strokeStyle = 'rgba(234,179,8,0.20)';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, size - 40, size - 40);
    }
  } else if (pattern === 'voxel') {
    // Crisp 8x8 pixel-art voxel surface
    const step = size / 8;
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        const edge = gx === 0 || gy === 0 || gx === 7 || gy === 7;
        ctx.fillStyle = edge ? accentHex : (rng() > 0.55 ? accentHex : baseHex);
        ctx.globalAlpha = edge ? 0.85 : (0.18 + rng() * 0.25);
        ctx.fillRect(gx * step, gy * step, step, step);
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, size - 16, size - 16);
  } else if (pattern === 'castle' || pattern === 'moss') {
    // Hand-carved courtyard flagstone blocks
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
      ctx.fillRect(rng() * size, rng() * size, 4 + rng() * 7, 4 + rng() * 7);
    }
    if (pattern === 'moss' && !isLight) {
      ctx.fillStyle = 'rgba(74,222,128,0.18)';
      for (let m = 0; m < 14; m++) {
        ctx.beginPath(); ctx.arc(20 + rng() * (size - 40), 20 + rng() * (size - 40), 4 + rng() * 10, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, size - 48, size - 48);
  } else if (pattern === 'relic') {
    // Marble veins + gilded bronze inlay frame
    ctx.strokeStyle = isLight ? 'rgba(140,120,90,0.18)' : 'rgba(217,180,108,0.14)';
    ctx.lineWidth = 3;
    for (let v = 0; v < 4; v++) {
      ctx.beginPath(); ctx.moveTo(0, rng() * size);
      ctx.bezierCurveTo(size * 0.35, rng() * size, size * 0.65, rng() * size, size, rng() * size);
      ctx.stroke();
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    ctx.strokeStyle = 'rgba(245,158,11,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, size - 40, size - 40);
    ctx.fillStyle = 'rgba(245,158,11,0.45)';
    [[20, 20], [size - 20, 20], [20, size - 20], [size - 20, size - 20]].forEach(([cx, cy]) => {
      ctx.fillRect(cx - 5, cy - 5, 10, 10);
    });
  } else if (pattern === 'arcane') {
    // Moonstone / obsidian rune tile with glowing geometric diamond
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size * 0.7);
    g.addColorStop(0, isLight ? 'rgba(255,255,255,0.20)' : 'rgba(168,85,247,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, size - 10, size - 10);
    ctx.strokeStyle = isLight ? 'rgba(109,40,217,0.26)' : 'rgba(192,132,252,0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, size - 44, size - 44);
    if (!isLight) {
      ctx.beginPath();
      ctx.moveTo(size / 2, 46); ctx.lineTo(size - 46, size / 2);
      ctx.lineTo(size / 2, size - 46); ctx.lineTo(46, size / 2);
      ctx.closePath(); ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

function makeCoordStripTex(labels, textColor, bgColor, reverse = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const list = reverse ? [...labels].reverse() : labels;
  const step = c.width / list.length;
  for (let i = 0; i < list.length; i++) {
    ctx.fillText(list[i], step * (i + 0.5), c.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildThemedArenaFrame(themeId, {
  boardSpan = 8.4,
  slabMat,
  rimMat,
  lightTileMat,
  darkTileMats,
  isLowGfx = false
} = {}) {
  const meta = THEME_ARENA_META[themeId];
  if (!meta) return { group: new THREE.Group(), animatedNodes: [] };

  const grp = new THREE.Group();
  grp.userData.isArenaFrame = true;
  const animatedNodes = [];

  // 1. Swap 64 tile materials using just 2 shared procedural CanvasTextures (~300 KB total!)
  const lightTex = makeTileCanvasTex(meta.tilePattern, true, meta.lightBase, meta.lightAccent);
  const darkTex = makeTileCanvasTex(meta.tilePattern, false, meta.darkBase, meta.darkAccent);
  if (lightTileMat) {
    lightTileMat.map = lightTex;
    lightTileMat.normalMap = null;
    lightTileMat.roughnessMap = null;
    lightTileMat.color.set('#ffffff');
    lightTileMat.roughness = meta.lightRough;
    lightTileMat.metalness = meta.metalness * 0.6;
    lightTileMat.needsUpdate = true;
  }
  if (Array.isArray(darkTileMats)) {
    darkTileMats.forEach((m) => {
      m.map = darkTex;
      m.normalMap = null;
      m.roughnessMap = null;
      m.color.set('#ffffff');
      m.roughness = meta.darkRough;
      m.metalness = meta.metalness;
      m.needsUpdate = true;
    });
  }

  // 2. Swap slab plinth & bevel rim materials
  if (slabMat) {
    slabMat.map = null;
    slabMat.normalMap = null;
    slabMat.color.set(meta.slabColor);
    slabMat.roughness = meta.slabRough;
    slabMat.metalness = meta.slabMetal;
    slabMat.needsUpdate = true;
  }
  if (rimMat) {
    rimMat.color.set(meta.rimColor);
    rimMat.roughness = meta.slabRough * 0.85;
    rimMat.metalness = Math.min(0.85, meta.slabMetal + 0.15);
    rimMat.needsUpdate = true;
  }

  // 3. Sleek glowing/metallic accent trim border around the 8x8 playing grid
  const trimMat = new THREE.MeshStandardMaterial({
    color: meta.trimColor,
    emissive: meta.trimColor,
    emissiveIntensity: meta.trimEmissive,
    roughness: 0.35,
    metalness: 0.5
  });
  const half = boardSpan / 2 + 0.14;
  const trimThick = 0.08;
  const trimLen = boardSpan + 0.36;
  const horizGeo = new THREE.BoxGeometry(trimLen, 0.055, trimThick);
  const vertGeo = new THREE.BoxGeometry(trimThick, 0.055, trimLen);
  [[0, -half, horizGeo], [0, half, horizGeo], [-half, 0, vertGeo], [half, 0, vertGeo]].forEach(([x, z, geo]) => {
    const bar = new THREE.Mesh(geo, trimMat);
    bar.position.set(x, 0.052, z);
    bar.castShadow = false;
    bar.receiveShadow = false;
    grp.add(bar);
  });

  // 4. Crisp algebraic coordinate strips (a-h / 1-8) along the outer slab apron
  if (!isLowGfx) {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    const filesTex = makeCoordStripTex(files, meta.coordColor, meta.coordBg, false);
    const filesRevTex = makeCoordStripTex(files, meta.coordColor, meta.coordBg, true);
    const ranksTex = makeCoordStripTex(ranks, meta.coordColor, meta.coordBg, false);
    const ranksRevTex = makeCoordStripTex(ranks, meta.coordColor, meta.coordBg, true);
    const stripOff = boardSpan / 2 + 0.44;
    const stripW = boardSpan;
    const stripH = 0.34;
    const stripDefs = [
      { tex: filesTex,    x: 0, z:  stripOff, rz: 0 },
      { tex: filesRevTex, x: 0, z: -stripOff, rz: Math.PI },
      { tex: ranksTex,    x: -stripOff, z: 0, rz: Math.PI / 2 },
      { tex: ranksRevTex, x:  stripOff, z: 0, rz: -Math.PI / 2 }
    ];
    const stripGeo = new THREE.PlaneGeometry(stripW, stripH);
    stripDefs.forEach((sd) => {
      const mat = new THREE.MeshBasicMaterial({ map: sd.tex, transparent: true, opacity: 0.92, depthWrite: false });
      const plane = new THREE.Mesh(stripGeo, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.rotation.z = sd.rz;
      plane.position.set(sd.x, -0.008, sd.z);
      grp.add(plane);
    });
  }

  // 5. Four theme-authentic corner ornaments replacing default military sandbags/barrels/radar!
  const cornerDist = boardSpan / 2 + 0.48;
  const corners = [
    [-cornerDist, -cornerDist],
    [ cornerDist, -cornerDist],
    [-cornerDist,  cornerDist],
    [ cornerDist,  cornerDist]
  ];
  const baseMat = new THREE.MeshStandardMaterial({ color: meta.rimColor, roughness: 0.55, metalness: 0.35 });
  const glowMat = new THREE.MeshBasicMaterial({ color: meta.accentColor });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.7 });

  corners.forEach(([cx, cz], idx) => {
    const post = new THREE.Group();
    post.position.set(cx, 0, cz);

    if (meta.ornament === 'crystal') {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.26, 6), baseMat);
      plinth.position.y = 0.13;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({
        color: '#c084fc', emissive: meta.accentColor, emissiveIntensity: 0.95, roughness: 0.2, metalness: 0.2
      }));
      gem.position.y = 0.72;
      gem.scale.set(0.85, 1.35, 0.85);
      post.add(plinth, gem);
      animatedNodes.push({ obj: gem, type: 'float', baseY: 0.72, phase: idx * 1.4 });
    } else if (meta.ornament === 'pylon') {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.22, 6), darkMetal);
      plinth.position.y = 0.11;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), baseMat);
      shaft.position.y = 0.46;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12), glowMat);
      core.position.y = 0.68;
      post.add(plinth, shaft, core);
      animatedNodes.push({ obj: core, type: 'pulse', baseY: 0.68, phase: idx * 1.1 });
    } else if (meta.ornament === 'lantern' || meta.ornament === 'rpgLantern') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.72, 8), baseMat);
      pole.position.y = 0.36;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 6), darkMetal);
      cap.position.y = 0.84;
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), glowMat);
      bulb.position.y = 0.68;
      post.add(pole, bulb, cap);
    } else if (meta.ornament === 'brazier') {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.26, 8), baseMat);
      bowl.position.y = 0.13;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 6), glowMat);
      flame.position.y = 0.38;
      post.add(bowl, flame);
      animatedNodes.push({ obj: flame, type: 'flicker', baseY: 0.38, phase: idx * 1.7 });
    } else if (meta.ornament === 'torch') {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.26), baseMat);
      pillar.position.y = 0.28;
      const ember = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), glowMat);
      ember.position.y = 0.66;
      post.add(pillar, ember);
      animatedNodes.push({ obj: ember, type: 'flicker', baseY: 0.66, phase: idx * 1.3 });
    } else if (meta.ornament === 'merlon') {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), baseMat);
      block.position.y = 0.21;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), darkMetal);
      top.position.y = 0.46;
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), new THREE.MeshStandardMaterial({ color: meta.accentColor, roughness: 0.5 }));
      finial.position.y = 0.66;
      post.add(block, top, finial);
    } else if (meta.ornament === 'beacon') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.44, 8), darkMetal);
      body.position.y = 0.22;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 8), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.6 }));
      stripe.position.y = 0.26;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glowMat);
      cap.position.y = 0.48;
      post.add(body, stripe, cap);
      animatedNodes.push({ obj: cap, type: 'pulse', baseY: 0.48, phase: idx * 1.5 });
    } else {
      // Tactical steel bollard
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.44, 10), darkMetal);
      body.position.y = 0.22;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), glowMat);
      band.position.y = 0.36;
      post.add(body, band);
    }

    grp.add(post);
  });

  return { group: grp, animatedNodes };
}

// ==================== THEME FX PALETTES & SINGLE-DRAW-CALL AMBIENT PARTICLES ====================
export const THEME_FX_META = {
  'default':        { particleColor: '#fde68a', burstColor: '#ffaa33', flashColor: '#ffd27d', lastMoveColor: '#fbbf24', mode: 'rise',  speed: 0.42 },
  'board-tactical': { particleColor: '#cbd5e1', burstColor: '#38bdf8', flashColor: '#bae6fd', lastMoveColor: '#38bdf8', mode: 'drift', speed: 0.34 },
  'board-space':    { particleColor: '#7dd3fc', burstColor: '#22d3ee', flashColor: '#67e8f9', lastMoveColor: '#22d3ee', mode: 'float', speed: 0.28 },
  'board-pirate':   { particleColor: '#fef3c7', burstColor: '#fbbf24', flashColor: '#fde68a', lastMoveColor: '#fbbf24', mode: 'drift', speed: 0.36 },
  'board-zombie':   { particleColor: '#d4d4a8', burstColor: '#f59e0b', flashColor: '#fcd34d', lastMoveColor: '#eab308', mode: 'fall',  speed: 0.30 },
  'board-cube':     { particleColor: '#bef264', burstColor: '#84cc16', flashColor: '#d9f99d', lastMoveColor: '#84cc16', mode: 'float', speed: 0.32 },
  'board-blocky':   { particleColor: '#fef08a', burstColor: '#f87171', flashColor: '#fecaca', lastMoveColor: '#facc15', mode: 'drift', speed: 0.30 },
  'board-adv':      { particleColor: '#fb923c', burstColor: '#f97316', flashColor: '#fdba74', lastMoveColor: '#f59e0b', mode: 'rise',  speed: 0.56 },
  'board-rpg':      { particleColor: '#86efac', burstColor: '#4ade80', flashColor: '#bbf7d0', lastMoveColor: '#4ade80', mode: 'float', speed: 0.34 },
  'board-wiz':      { particleColor: '#d8b4fe', burstColor: '#c084fc', flashColor: '#f0abfc', lastMoveColor: '#c084fc', mode: 'rise',  speed: 0.46 }
};

function makeSoftDotTex() {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

export function buildAmbientArenaParticles(themeId, { quality = 'medium', groundY = -0.6 } = {}) {
  if (quality === 'low') return null;
  const fx = THEME_FX_META[themeId] || THEME_FX_META['default'];
  const count = quality === 'high' ? 84 : 44;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const rng = mulberry32(themeId.length * 193 + 77);
  const spread = 12.5;
  const minY = groundY + 0.3;
  const maxY = 5.4;

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * spread * 2;
    positions[i * 3 + 1] = minY + rng() * (maxY - minY);
    positions[i * 3 + 2] = (rng() - 0.5) * spread * 2;
    seeds[i] = rng() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: fx.particleColor,
    map: makeSoftDotTex(),
    size: quality === 'high' ? 0.22 : 0.19,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, mat);
  points.userData.isAmbientParticles = true;

  const update = (dt, t) => {
    const arr = geo.attributes.position.array;
    const spd = fx.speed * dt;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const sd = seeds[i];
      if (fx.mode === 'rise') {
        arr[ix + 1] += spd * (0.8 + (i % 3) * 0.25);
        arr[ix] += Math.sin(t * 0.9 + sd) * 0.18 * dt;
        if (arr[ix + 1] > maxY) arr[ix + 1] = minY;
      } else if (fx.mode === 'fall') {
        arr[ix + 1] -= spd * (0.65 + (i % 3) * 0.2);
        arr[ix] += Math.cos(t * 0.7 + sd) * 0.25 * dt;
        if (arr[ix + 1] < minY) arr[ix + 1] = maxY;
      } else if (fx.mode === 'drift') {
        arr[ix] += spd * 0.9;
        arr[ix + 1] += Math.sin(t * 0.8 + sd) * 0.12 * dt;
        if (arr[ix] > spread) arr[ix] = -spread;
      } else {
        arr[ix + 1] += Math.sin(t * 1.1 + sd) * 0.18 * dt;
        arr[ix] += Math.cos(t * 0.6 + sd) * 0.12 * dt;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };

  return { points, update, fx };
}

// ==================== DYNAMIC THEME-MATCHED UI PALETTES (LOBBY + IN-MATCH) ====================
export const THEME_UI_PALETTES = {
  default:          { accent: '#eab308', accentSoft: 'rgba(234,179,8,0.18)',  border: 'rgba(250,204,21,0.42)', surface: 'rgba(10,15,24,0.88)', surface2: 'rgba(20,29,44,0.86)',  glow: 'rgba(250,204,21,0.28)', text: '#fef08a', btnText: '#0f172a' },
  'board-tactical': { accent: '#38bdf8', accentSoft: 'rgba(56,189,248,0.18)', border: 'rgba(56,189,248,0.46)', surface: 'rgba(11,18,28,0.90)', surface2: 'rgba(19,32,48,0.88)',  glow: 'rgba(56,189,248,0.28)', text: '#bae6fd', btnText: '#07131e' },
  'board-space':    { accent: '#22d3ee', accentSoft: 'rgba(34,211,238,0.20)', border: 'rgba(34,211,238,0.52)', surface: 'rgba(6,12,30,0.90)',  surface2: 'rgba(12,24,52,0.88)',  glow: 'rgba(34,211,238,0.34)', text: '#a5f3fc', btnText: '#04121c' },
  'board-pirate':   { accent: '#f59e0b', accentSoft: 'rgba(245,158,11,0.20)', border: 'rgba(251,191,36,0.50)', surface: 'rgba(8,26,34,0.90)',  surface2: 'rgba(14,40,52,0.88)',  glow: 'rgba(245,158,11,0.30)', text: '#fde68a', btnText: '#1a1204' },
  'board-cube':     { accent: '#84cc16', accentSoft: 'rgba(132,204,22,0.20)', border: 'rgba(163,230,53,0.48)', surface: 'rgba(14,24,15,0.90)', surface2: 'rgba(24,40,25,0.88)',  glow: 'rgba(132,204,22,0.30)', text: '#d9f99d', btnText: '#0e1907' },
  'board-blocky':   { accent: '#f97316', accentSoft: 'rgba(249,115,22,0.20)', border: 'rgba(251,146,60,0.48)', surface: 'rgba(22,19,28,0.90)', surface2: 'rgba(38,31,46,0.88)',  glow: 'rgba(249,115,22,0.30)', text: '#fed7aa', btnText: '#1b0d04' },
  'board-zombie':   { accent: '#a3e635', accentSoft: 'rgba(163,230,53,0.18)', border: 'rgba(163,230,53,0.44)', surface: 'rgba(20,21,15,0.92)', surface2: 'rgba(33,35,24,0.90)',  glow: 'rgba(163,230,53,0.28)', text: '#ecfccb', btnText: '#111805' },
  'board-adv':      { accent: '#fb923c', accentSoft: 'rgba(251,146,60,0.20)', border: 'rgba(251,146,60,0.48)', surface: 'rgba(26,18,14,0.90)', surface2: 'rgba(42,29,22,0.88)',  glow: 'rgba(251,146,60,0.30)', text: '#ffedd5', btnText: '#1c0d04' },
  'board-rpg':      { accent: '#4ade80', accentSoft: 'rgba(74,222,128,0.20)', border: 'rgba(74,222,128,0.48)', surface: 'rgba(10,25,18,0.90)', surface2: 'rgba(17,40,29,0.88)',  glow: 'rgba(74,222,128,0.30)', text: '#bbf7d0', btnText: '#061a0e' },
  'board-wiz':      { accent: '#c084fc', accentSoft: 'rgba(192,132,252,0.22)',border: 'rgba(192,132,252,0.52)',surface: 'rgba(18,10,36,0.92)', surface2: 'rgba(32,18,60,0.90)',  glow: 'rgba(192,132,252,0.34)',text: '#f3e8ff', btnText: '#140529' }
};

export function applyUiTheme(themeId = 'default') {
  if (typeof document === 'undefined' || !document.documentElement) return THEME_UI_PALETTES.default;
  const key = THEME_UI_PALETTES[themeId] ? themeId : 'default';
  const p = THEME_UI_PALETTES[key];
  const root = document.documentElement;
  root.setAttribute('data-ui-theme', key);
  root.style.setProperty('--ui-accent', p.accent);
  root.style.setProperty('--ui-accent-soft', p.accentSoft);
  root.style.setProperty('--ui-border', p.border);
  root.style.setProperty('--ui-surface', p.surface);
  root.style.setProperty('--ui-surface-2', p.surface2);
  root.style.setProperty('--ui-glow', p.glow);
  root.style.setProperty('--ui-text', p.text);
  root.style.setProperty('--ui-btn-text', p.btnText);
  return p;
}
