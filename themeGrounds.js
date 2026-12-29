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
  'board-tactical': { repeat: 11, roughness: 0.90, metalness: 0.08, fogTint: '#4b5563' },
  'board-space':    { repeat: 9,  roughness: 0.96, metalness: 0.04, fogTint: '#060c1c' },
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
    // Cracked urban asphalt + subtle concrete grid + worn road dashes
    ctx.fillStyle = '#3c424c';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const v = 42 + Math.floor(rnd() * 38);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      const sz = 1 + rnd() * 2.5;
      ctx.fillRect(rnd() * S, rnd() * S, sz, sz);
    }
    // Expansion seams
    ctx.strokeStyle = 'rgba(20, 24, 30, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, S, S);
    ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke();
    // Faded lane dashes
    ctx.fillStyle = 'rgba(234, 179, 8, 0.42)';
    for (let y = 24; y < S; y += 84) ctx.fillRect(S / 2 - 4, y, 8, 36);
    // Oil stains & cracks
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(15, 20, 26, ${0.14 + rnd() * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * S, rnd() * S, 18 + rnd() * 36, 12 + rnd() * 24, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.65)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) {
      let x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (rnd() - 0.5) * 44; y += (rnd() - 0.5) * 44; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (themeId === 'board-space') {
    // Lunar regolith with impact craters & glowing subtle hex tech seams
    ctx.fillStyle = '#333d52';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 3600; i++) {
      const v = 38 + Math.floor(rnd() * 44);
      ctx.fillStyle = `rgb(${v},${v + 7},${v + 20})`;
      const r = 1 + rnd() * 2.4;
      ctx.fillRect(rnd() * S, rnd() * S, r, r);
    }
    // Shaded craters with bright rim
    for (let i = 0; i < 20; i++) {
      const cx = rnd() * S, cy = rnd() * S, cr = 10 + rnd() * 34;
      const g = ctx.createRadialGradient(cx - cr * 0.18, cy - cr * 0.18, cr * 0.15, cx, cy, cr);
      g.addColorStop(0, 'rgba(18, 24, 38, 0.72)');
      g.addColorStop(0.75, 'rgba(34, 43, 62, 0.45)');
      g.addColorStop(0.9, 'rgba(148, 163, 184, 0.34)');
      g.addColorStop(1, 'rgba(51, 61, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    // Subtle orbital cyan grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= S; g += 128) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(S, g); ctx.stroke();
    }
    // Scatter pebbles
    for (let i = 0; i < 90; i++) {
      const rx = rnd() * S, ry = rnd() * S, rr = 1.5 + rnd() * 3.5;
      ctx.fillStyle = rnd() > 0.5 ? '#64748b' : '#1e293b';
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

// ==================== LIGHTWEIGHT THEME 3D GROUND DRESSING ====================
export function buildThemeGroundDressing(themeId, { groundY = -0.82, isLowGfx = false } = {}) {
  const grp = new THREE.Group();
  grp.userData.themeDressingId = themeId;
  if (!THEME_GROUND_META[themeId]) return grp;

  const rnd = mulberry32(themeId.length * 997 + 42);
  const density = isLowGfx ? 0.5 : 1.0;
  const countOf = (n) => Math.max(3, Math.round(n * density));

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
    // Urban concrete apron + yellow hazard perimeter + streetlights & jersey barriers
    addRing(5.8, 7.6, '#525864', null, 1, 4, 0.02);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.08, 12.2),
      new THREE.MeshStandardMaterial({ color: '#4c5360', roughness: 0.88 })
    );
    pad.position.y = groundY + 0.03;
    grp.add(pad);
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    for (let i = -2; i <= 2; i++) {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.16), stripeMat);
      s1.position.set(i * 2.1, groundY + 0.08, 6.9); grp.add(s1);
      const s2 = s1.clone(); s2.position.z = -6.9; grp.add(s2);
    }
    const barGeo = new THREE.BoxGeometry(1.5, 0.52, 0.34);
    const barMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.9 });
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 3.1, 6);
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.6, roughness: 0.4 });
    [[-6.9, 5.2], [6.9, 5.2], [-6.9, -5.2], [6.9, -5.2]].forEach(([x, z]) => {
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(x, groundY + 0.26, z);
      bar.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(bar);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x * 1.12, groundY + 1.55, z * 1.15);
      grp.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lampMat);
      lamp.position.set(x * 1.12, groundY + 3.15, z * 1.15);
      grp.add(lamp);
    });
    const bushGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const bushMat = new THREE.MeshStandardMaterial({ color: '#3b5c34', roughness: 0.92, flatShading: true });
    for (let i = 0; i < countOf(12); i++) {
      const ang = (i / countOf(12)) * Math.PI * 2 + 0.25;
      const r = 8.4 + rnd() * 5.2;
      const b = new THREE.Mesh(bushGeo, bushMat);
      b.scale.set(1 + rnd() * 0.6, 0.65 + rnd() * 0.35, 1 + rnd() * 0.6);
      b.position.set(Math.cos(ang) * r, groundY + 0.22, Math.sin(ang) * r);
      grp.add(b);
    }
  } else if (themeId === 'board-space') {
    // Glowing cyan launch-pad rings + scattered moon boulders + crater rims + solar beacons
    addRing(6.5, 6.82, '#38bdf8', true, 0.85, 64, 0.03);
    addRing(9.6, 9.78, '#22d3ee', true, 0.42, 64, 0.025);
    addRing(6.85, 9.55, '#1e293b', null, 0.55, 64, 0.015);
    const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.95, flatShading: true });
    const darkRockMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.96, flatShading: true });
    for (let i = 0; i < countOf(26); i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 7.4 + rnd() * 14.0;
      const sc = 0.35 + rnd() * 1.15;
      const rk = new THREE.Mesh(rockGeo, i % 2 === 0 ? rockMat : darkRockMat);
      rk.scale.set(sc * (0.9 + rnd() * 0.5), sc * (0.45 + rnd() * 0.35), sc * (0.9 + rnd() * 0.4));
      rk.position.set(Math.cos(ang) * r, groundY + sc * 0.16, Math.sin(ang) * r);
      rk.rotation.set(rnd(), rnd() * Math.PI, rnd());
      grp.add(rk);
    }
    // Raised crater rings
    const cMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.94, flatShading: true });
    for (let i = 0; i < countOf(7); i++) {
      const ang = (i / countOf(7)) * Math.PI * 2 + 0.4;
      const r = 12.2 + rnd() * 8.5;
      const cr = 1.1 + rnd() * 1.3;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.22, 6, 16), cMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1, 1, 0.55);
      rim.position.set(Math.cos(ang) * r, groundY + 0.06, Math.sin(ang) * r);
      grp.add(rim);
    }
    // Glowing cyan ground beacon bollards
    const bGeo = new THREE.CylinderGeometry(0.1, 0.16, 0.72, 6);
    const bMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.3 });
    const gMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const bx = Math.cos(ang) * 6.95, bz = Math.sin(ang) * 6.95;
      const post = new THREE.Mesh(bGeo, bMat);
      post.position.set(bx, groundY + 0.36, bz);
      grp.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), gMat);
      bulb.position.set(bx, groundY + 0.76, bz);
      grp.add(bulb);
    }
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
