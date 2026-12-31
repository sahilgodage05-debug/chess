// ==================== FREE FIRE-STYLE 3D CHARACTER STORE PREVIEW ====================
// Lazily initializes a single WebGL preview canvas inside #shopModal, loads the selected
// character's real GLB model (mirroring pieces3d.js SKIN_MAP verbatim), and supports
// 360° drag-to-rotate + real Idle / Attack / Walk animation playback with full cleanup.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getGraphicsConfig } from './graphicsSettings.js?v=5';
import { getLobbyBoardTheme } from './lobbyThemes.js?v=8';

export const SHOP_CHAR_MODELS = {
  // Iron Strike Spec-Ops (Tactical)
  'skin-king-royal':      { path: './models/skins/king_royal.glb',      role: 'KING',   accent: '#38bdf8' },
  'skin-queen-suit':      { path: './models/skins/queen_suit.glb',      role: 'QUEEN',  accent: '#38bdf8' },
  'skin-rook-swat':       { path: './models/skins/rook_swat.glb',       role: 'ROOK',   accent: '#38bdf8' },
  'skin-bishop-space':    { path: './models/skins/bishop_space.glb',    role: 'BISHOP', accent: '#38bdf8' },
  'skin-knight-horse':    { path: './models/skins/knight_horse.glb',    role: 'KNIGHT', accent: '#38bdf8' },
  'skin-pawn-adventurer': { path: './models/skins/pawn_adventurer.glb', role: 'PAWN',   accent: '#38bdf8' },

  // Blacktide Raiders (Pirate)
  'pirate-king':          { path: './models/skins/pirate_king.glb',     role: 'KING',   accent: '#f59e0b' },
  'pirate-queen':         { path: './models/skins/pirate_queen.glb',    role: 'QUEEN',  accent: '#f59e0b' },
  'pirate-rook':          { path: './models/skins/pirate_rook.glb?v=2', role: 'ROOK',   accent: '#f59e0b' },
  'pirate-bishop':        { path: './models/skins/pirate_bishop.glb',   role: 'BISHOP', accent: '#f59e0b' },
  'pirate-knight':        { path: './models/skins/pirate_knight.glb',   role: 'KNIGHT', accent: '#f59e0b' },
  'pirate-pawn':          { path: './models/skins/pirate_pawn.glb',     role: 'PAWN',   accent: '#f59e0b' },

  // Deadzone Outbreak (Zombie)
  'zombie-king':          { path: './models/skins/zombie_king.glb',     role: 'KING',   accent: '#4ade80' },
  'zombie-queen':         { path: './models/skins/zombie_queen.glb',    role: 'QUEEN',  accent: '#4ade80' },
  'zombie-rook':          { path: './models/skins/zombie_rook.glb',     role: 'ROOK',   accent: '#4ade80' },
  'zombie-bishop':        { path: './models/skins/zombie_bishop.glb',   role: 'BISHOP', accent: '#4ade80' },
  'zombie-knight':        { path: './models/skins/zombie_knight.glb',   role: 'KNIGHT', accent: '#4ade80' },
  'zombie-pawn':          { path: './models/skins/zombie_pawn.glb',     role: 'PAWN',   accent: '#4ade80' },

  // Starforge Orbital (Space)
  'space-king':           { path: './models/skins/space_king.glb',      role: 'KING',   accent: '#22d3ee' },
  'space-queen':          { path: './models/skins/space_rook.glb',      role: 'QUEEN',  accent: '#22d3ee' },
  'space-rook':           { path: './models/skins/space_queen.glb',     role: 'ROOK',   accent: '#22d3ee' },
  'space-bishop':         { path: './models/skins/space_bishop.glb',    role: 'BISHOP', accent: '#22d3ee' },
  'space-knight':         { path: './models/skins/space_knight.glb',    role: 'KNIGHT', accent: '#22d3ee' },
  'space-pawn':           { path: './models/skins/space_pawn.glb',      role: 'PAWN',   accent: '#22d3ee' },

  // Aetherguard Heroes (RPG)
  'rpg-king':             { path: './models/skins/rpg_king.glb',        role: 'KING',   accent: '#c084fc' },
  'rpg-queen':            { path: './models/skins/rpg_queen.glb',       role: 'QUEEN',  accent: '#c084fc' },
  'rpg-rook':             { path: './models/skins/rpg_rook.glb',        role: 'ROOK',   accent: '#c084fc' },
  'rpg-bishop':           { path: './models/skins/rpg_bishop.glb',      role: 'BISHOP', accent: '#c084fc' },
  'rpg-knight':           { path: './models/skins/rpg_knight.glb',      role: 'KNIGHT', accent: '#c084fc' },
  'rpg-pawn':             { path: './models/skins/rpg_pawn.glb',        role: 'PAWN',   accent: '#c084fc' },

  // Ironkeep Legends (Adventurers)
  'adv-king':             { path: './models/skins/adv_king.glb',        role: 'KING',   accent: '#fb923c' },
  'adv-queen':            { path: './models/skins/adv_queen.glb',       role: 'QUEEN',  accent: '#fb923c' },
  'adv-rook':             { path: './models/skins/adv_rook.glb',        role: 'ROOK',   accent: '#fb923c' },
  'adv-bishop':           { path: './models/skins/adv_bishop.glb',      role: 'BISHOP', accent: '#fb923c' },
  'adv-knight':           { path: './models/skins/adv_knight.glb',      role: 'KNIGHT', accent: '#fb923c' },
  'adv-pawn':             { path: './models/skins/adv_pawn.glb',        role: 'PAWN',   accent: '#fb923c' },

  // Prism Voxel Realm (Cube)
  'cube-king':            { path: './models/skins/cube_king.glb',       role: 'KING',   accent: '#a3e635' },
  'cube-queen':           { path: './models/skins/cube_queen.glb',      role: 'QUEEN',  accent: '#a3e635' },
  'cube-rook':            { path: './models/skins/cube_rook.glb',       role: 'ROOK',   accent: '#a3e635' },
  'cube-bishop':          { path: './models/skins/cube_bishop.glb',     role: 'BISHOP', accent: '#a3e635' },
  'cube-knight':          { path: './models/skins/cube_knight.glb',     role: 'KNIGHT', accent: '#a3e635' },
  'cube-pawn':            { path: './models/skins/cube_pawn.glb',       role: 'PAWN',   accent: '#a3e635' },

  // Brickforge Kingdom (Blocky — exact pieces3d.js mapping)
  'blocky-king':          { path: './models/skins/blocky_rook.glb',     role: 'KING',   accent: '#f97316' },
  'blocky-queen':         { path: './models/skins/blocky_queen.glb',    role: 'QUEEN',  accent: '#f97316' },
  'blocky-rook':          { path: './models/skins/blocky_king.glb',     role: 'ROOK',   accent: '#f97316' },
  'blocky-bishop':        { path: './models/skins/blocky_bishop.glb',   role: 'BISHOP', accent: '#f97316' },
  'blocky-knight':        { path: './models/skins/blocky_knight.glb',   role: 'KNIGHT', accent: '#f97316' },
  'blocky-pawn':          { path: './models/skins/blocky_pawn.glb',     role: 'PAWN',   accent: '#f97316' },

  // Bloodmoon Arcane (Wizards — exact pieces3d.js mapping)
  'wiz-king':             { path: './models/skins/wiz_queen.glb',       role: 'KING',   accent: '#a855f7' },
  'wiz-queen':            { path: './models/skins/wiz_knight.glb',      role: 'QUEEN',  accent: '#a855f7' },
  'wiz-rook':             { path: './models/skins/wiz_rook.glb',        role: 'ROOK',   accent: '#a855f7' },
  'wiz-bishop':           { path: './models/skins/wiz_bishop.glb',      role: 'BISHOP', accent: '#a855f7' },
  'wiz-knight':           { path: './models/skins/wiz_king.glb',        role: 'KNIGHT', accent: '#a855f7' },
  'wiz-pawn':             { path: './models/skins/wiz_pawn.glb',        role: 'PAWN',   accent: '#a855f7' }
};

function findClip(clips, keywords, exclude = []) {
  if (!Array.isArray(clips) || !clips.length) return null;
  const lower = clips.map((c) => (c.name || '').toLowerCase());
  for (const kw of keywords) {
    const exact = lower.indexOf(kw);
    if (exact !== -1) return clips[exact];
  }
  for (const kw of keywords) {
    const partial = lower.findIndex((n) => n.includes(kw) && !exclude.some((ex) => n.includes(ex)));
    if (partial !== -1) return clips[partial];
  }
  return null;
}

function disposeObject3D(root) {
  if (!root) return;
  const geos = new Set();
  const mats = new Set();
  root.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => mats.add(m));
        else mats.add(o.material);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

export class StorePreview3D {
  constructor(containerEl, loadingEl) {
    this.container = containerEl;
    this.loadingEl = loadingEl;
    this.initialized = false;
    this.running = false;
    this.rafId = 0;
    this.autoSpin = true;
    this.activeItemId = null;
    this.loadToken = 0;
    this.loader = new GLTFLoader();
    this.currentRoot = null;
    this.mixer = null;
    this.actions = { idle: null, walk: null, attack: null };
    this.currentAnim = 'idle';
    this.procAttackTimer = 0;
    this.basePos = new THREE.Vector3(0, 0, 0);
    this.baseScale = 1;
    this.ringPulseTimer = 0;
    this.clock = new THREE.Clock();
  }

  ensureInit() {
    if (this.initialized || !this.container) return;
    this.initialized = true;
    const gfx = getGraphicsConfig();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#0c1220', 0.08);

    const w = this.container.clientWidth || 380;
    const h = this.container.clientHeight || 340;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
    this.camera.position.set(0, 1.55, 4.15);

    this.renderer = new THREE.WebGLRenderer({
      antialias: gfx.quality !== 'low',
      alpha: true,
      powerPreference: 'default'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(gfx.pixelRatio || 1, 1.35));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 6.8;
    this.controls.minPolarAngle = 0.45;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.target.set(0, 0.92, 0);
    this.controls.addEventListener('start', () => {
      this._dragging = true;
    });
    this.controls.addEventListener('end', () => {
      this._dragging = false;
    });

    // Studio Lighting (key + warm fill + dramatic theme-colored rim)
    this.hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 1.25);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight('#fff7e6', 2.2);
    this.keyLight.position.set(2.5, 4.2, 4.0);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight('#38bdf8', 4.5, 10);
    this.rimLight.position.set(-2.4, 2.2, -2.2);
    this.scene.add(this.rimLight);

    this.goldLight = new THREE.PointLight('#f59e0b', 3.2, 9);
    this.goldLight.position.set(2.4, 1.8, -1.8);
    this.scene.add(this.goldLight);

    // Circular Podium Stage + Glowing Ring + Attack Pulse Ring
    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);

    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.32, 0.18, 44),
      new THREE.MeshStandardMaterial({ color: '#141c2b', metalness: 0.55, roughness: 0.35 })
    );
    baseMesh.position.y = -0.09;
    this.stageGroup.add(baseMesh);

    const topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.06, 0.04, 44),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.4, roughness: 0.5 })
    );
    topPlate.position.y = 0.01;
    this.stageGroup.add(topPlate);

    this.podiumRingMat = new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide });
    this.podiumRing = new THREE.Mesh(new THREE.RingGeometry(1.04, 1.13, 48), this.podiumRingMat);
    this.podiumRing.rotation.x = -Math.PI / 2;
    this.podiumRing.position.y = 0.036;
    this.stageGroup.add(this.podiumRing);

    this.pulseRingMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    this.pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.09, 48), this.pulseRingMat);
    this.pulseRing.rotation.x = -Math.PI / 2;
    this.pulseRing.position.y = 0.042;
    this.stageGroup.add(this.pulseRing);
  }

  resize() {
    if (!this.initialized || !this.container) return;
    const w = this.container.clientWidth || 380;
    const h = this.container.clientHeight || 340;
    if (w < 10 || h < 10) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  start() {
    this.ensureInit();
    this.resize();
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    this._accumMs = 0;
    const tick = () => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, this.clock.getDelta());
      const active = this._dragging || this.autoSpin || this.procAttackTimer > 0 || this.ringPulseTimer > 0;
      if (!active) {
        this._accumMs += rawDt * 1000;
        if (this._accumMs < 33) return;
      }
      const dt = active ? rawDt : Math.min(0.05, this._accumMs / 1000);
      this._accumMs = 0;
      const t = this.clock.elapsedTime;

      if (this.mixer) {
        this.mixer.update(dt);
      } else if (this.currentRoot && this.currentAnim === 'idle' && this.procAttackTimer <= 0) {
        this.currentRoot.scale.y = this.baseScale * (1 + Math.sin(t * 2.4) * 0.014);
      }

      // Procedural attack lunge/recoil when triggering Attack on static or short-clip meshes
      if (this.currentRoot && this.procAttackTimer > 0) {
        this.procAttackTimer = Math.max(0, this.procAttackTimer - dt);
        const p = 1 - this.procAttackTimer / 0.55;
        const lunge = Math.sin(p * Math.PI) * 0.42;
        const tilt = Math.sin(p * Math.PI) * 0.18;
        this.currentRoot.position.z = this.basePos.z + lunge;
        this.currentRoot.rotation.x = tilt;
        if (this.procAttackTimer === 0) {
          this.currentRoot.position.z = this.basePos.z;
          this.currentRoot.rotation.x = 0;
        }
      }

      // Turntable spin for 360° inspection
      if (this.autoSpin && !this._dragging && this.currentRoot) {
        this.currentRoot.rotation.y += dt * 0.65;
      }

      // Attack pulse ring wave
      if (this.ringPulseTimer > 0) {
        this.ringPulseTimer = Math.max(0, this.ringPulseTimer - dt);
        const prog = 1 - this.ringPulseTimer / 0.6;
        this.pulseRing.scale.setScalar(1 + prog * 1.15);
        this.pulseRingMat.opacity = (1 - prog) * 0.85;
      } else {
        this.pulseRingMat.opacity = 0;
      }

      this.podiumRing.scale.setScalar(1 + Math.sin(t * 2.8) * 0.018);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  setAccent(hex) {
    if (!this.initialized || !hex) return;
    this.podiumRingMat.color.set(hex);
    this.pulseRingMat.color.set(hex);
    this.rimLight.color.set(hex);
  }

  setAutoSpin(on) {
    this.autoSpin = Boolean(on);
  }

  clearCurrent() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.actions = { idle: null, walk: null, attack: null };
    if (this.currentRoot) {
      this.scene.remove(this.currentRoot);
      disposeObject3D(this.currentRoot);
      this.currentRoot = null;
    }
    this.procAttackTimer = 0;
  }

  setLoading(show, text = 'Loading 3D Model...') {
    if (!this.loadingEl) return;
    this.loadingEl.textContent = text;
    this.loadingEl.classList.toggle('hidden', !show);
  }

  showBoardPreview(boardId, accent = '#facc15') {
    this.ensureInit();
    this.activeItemId = boardId;
    this.loadToken++;
    this.clearCurrent();
    this.setLoading(false);
    this.setAccent(accent);

    const th = getLobbyBoardTheme(boardId);
    const grp = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.14, 1.75),
      new THREE.MeshStandardMaterial({ color: th.slab, roughness: 0.78 })
    );
    slab.position.y = 0.25;
    grp.add(slab);

    const lightMat = new THREE.MeshStandardMaterial({ color: th.light, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: th.dark, roughness: 0.65 });
    const sqGeo = new THREE.BoxGeometry(0.19, 0.04, 0.19);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = new THREE.Mesh(sqGeo, (r + c) % 2 === 0 ? lightMat : darkMat);
        sq.position.set((c - 3.5) * 0.2, 0.34, (r - 3.5) * 0.2);
        grp.add(sq);
      }
    }
    // 4 miniature corner beacons matching theme rim light
    const bMat = new THREE.MeshStandardMaterial({ color: th.rimLight, emissive: th.rimLight, emissiveIntensity: 0.7 });
    const bGeo = new THREE.OctahedronGeometry(0.08, 0);
    [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]].forEach(([x, z]) => {
      const m = new THREE.Mesh(bGeo, bMat);
      m.position.set(x, 0.56, z);
      grp.add(m);
    });
    // Softly scale & center board preview nicely above podium top plate
    const bScale = 0.88;
    grp.scale.setScalar(bScale);
    grp.rotation.x = 0.18;
    this.basePos.set(0, 0.42, 0);
    grp.position.copy(this.basePos);
    this.baseScale = 1;
    this.scene.add(grp);
    this.currentRoot = grp;
    this.camera.position.set(0, 1.9, 3.6);
    this.controls.target.set(0, 0.7, 0);
    this.controls.update();
    return { hasIdle: false, hasAttack: false, hasWalk: false };
  }

  showCoinPreview() {
    this.ensureInit();
    this.activeItemId = 'coin-pack';
    this.loadToken++;
    this.clearCurrent();
    this.setLoading(false);
    this.setAccent('#facc15');

    const grp = new THREE.Group();
    const coinMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.22, emissive: '#713f12', emissiveIntensity: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#fef08a', metalness: 0.9, roughness: 0.15 });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.14, 32), coinMat);
    coin.rotation.x = Math.PI / 2;
    grp.add(coin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 12, 32), rimMat);
    grp.add(ring);
    this.basePos.set(0, 1.05, 0);
    grp.position.copy(this.basePos);
    this.baseScale = 1;
    this.scene.add(grp);
    this.currentRoot = grp;
    this.camera.position.set(0, 1.25, 3.5);
    this.controls.target.set(0, 0.95, 0);
    this.controls.update();
    return { hasIdle: false, hasAttack: false, hasWalk: false };
  }

  loadCharacter(skinId, onReady) {
    this.ensureInit();
    const cfg = SHOP_CHAR_MODELS[skinId];
    if (!cfg) {
      this.clearCurrent();
      this.setLoading(false);
      onReady?.({ hasIdle: false, hasAttack: false, hasWalk: false });
      return;
    }
    this.activeItemId = skinId;
    this.setAccent(cfg.accent || '#facc15');
    const token = ++this.loadToken;
    this.clearCurrent();
    this.setLoading(true, 'Loading 3D Model...');

    this.loader.load(
      cfg.path,
      (gltf) => {
        if (token !== this.loadToken) {
          disposeObject3D(gltf.scene);
          return;
        }
        const model = gltf.scene;
        const pivot = new THREE.Group();
        pivot.add(model);

        const clips = gltf.animations || [];
        let hasIdle = false, hasWalk = false, hasAttack = false;
        let idleClip = null;
        if (clips.length > 0) {
          this.mixer = new THREE.AnimationMixer(model);
          idleClip = findClip(clips, ['idle', 'stand', 'breath'], ['death', 'walk', 'run', 'shoot', 'attack']);
          if (!idleClip && skinId === 'cube-king') {
            const tracks = [];
            model.traverse((o) => {
              if (!o.isBone) return;
              const savedQ = o.quaternion.clone();
              if (o.name === 'ArmL' || o.name === 'Arm.L') o.rotateZ(-1.38);
              else if (o.name === 'ArmR' || o.name === 'Arm.R') o.rotateZ(1.38);
              const p = o.position, q = o.quaternion, s = o.scale;
              tracks.push(
                new THREE.VectorKeyframeTrack(`${o.name}.position`, [0, 1], [p.x, p.y, p.z, p.x, p.y, p.z]),
                new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, [0, 1], [q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]),
                new THREE.VectorKeyframeTrack(`${o.name}.scale`, [0, 1], [s.x, s.y, s.z, s.x, s.y, s.z])
              );
              o.quaternion.copy(savedQ);
            });
            if (tracks.length > 0) idleClip = new THREE.AnimationClip('Idle', 1.0, tracks);
          }
          const walkClip = findClip(clips, ['walk', 'run', 'move', 'jog'], ['death', 'idle', 'shoot', 'attack']);
          const atkClip = findClip(clips, ['shoot', 'attack', 'slash', 'swing', 'punch', 'strike', 'bite', 'cast', 'fire', 'kick', 'stab', 'throw', 'hit'], ['death', 'idle', 'walk', 'run']);

          if (idleClip) {
            this.actions.idle = this.mixer.clipAction(idleClip);
            this.actions.idle.play();
            this.mixer.update(0.016);
            hasIdle = true;
          }
          if (walkClip) {
            this.actions.walk = this.mixer.clipAction(walkClip);
            hasWalk = true;
          }
          if (atkClip) {
            this.actions.attack = this.mixer.clipAction(atkClip);
            this.actions.attack.setLoop(THREE.LoopOnce, 1);
            this.actions.attack.clampWhenFinished = false;
            hasAttack = true;
          }

          this.mixer.addEventListener('finished', (e) => {
            if (e.action === this.actions.attack && this.running) {
              this.playAnim('idle');
            }
          });
        }

        // Measure REAL posed bounding box (after Idle frame 0) so feet & center match the podium
        model.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(model);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);

        // Fit BOTH height AND horizontal footprint cleanly inside the podium top plate (radius <= 0.86)
        const MAX_HEIGHT = 1.74;
        const MAX_SPAN = 1.56;
        const scaleY = rawSize.y > 0.01 ? MAX_HEIGHT / rawSize.y : 1;
        const horizMax = Math.max(rawSize.x, rawSize.z);
        const horizDiag = Math.hypot(rawSize.x, rawSize.z);
        // Use conservative bound so wide props/capes/weapons never leave the circle when spinning 360°
        const scaleXZ = horizDiag > 0.01 ? Math.min(MAX_SPAN / Math.max(horizMax, 0.01), 1.88 / horizDiag) : 1;
        const scale = Math.min(scaleY, scaleXZ);
        model.scale.setScalar(scale);
        this.baseScale = 1;

        model.updateMatrixWorld(true);
        const fitBox = new THREE.Box3().setFromObject(model);
        const fitCenter = new THREE.Vector3();
        const fitSize = new THREE.Vector3();
        fitBox.getCenter(fitCenter);
        fitBox.getSize(fitSize);

        // Center model inside turntable pivot so rotating pivot.rotation.y spins DEAD-CENTER on the base!
        model.position.set(-fitCenter.x, 0.032 - fitBox.min.y, -fitCenter.z);
        this.basePos.set(0, 0, 0);
        pivot.position.set(0, 0, 0);

        this.scene.add(pivot);
        this.currentRoot = pivot;

        if (this.mixer && idleClip) {
          this.currentAnim = 'idle';
        } else {
          this.currentAnim = 'idle';
        }

        // Pull camera slightly back for wide or short horizontal models so nothing clips the frame
        const camY = Math.max(1.25, fitSize.y * 0.82 + 0.25);
        const camZ = Math.max(3.6, Math.min(5.2, Math.max(fitSize.y * 2.15, Math.max(fitSize.x, fitSize.z) * 2.55)));
        this.camera.position.set(0, camY, camZ);
        this.controls.target.set(0, Math.max(0.45, fitSize.y * 0.5), 0);
        this.controls.update();
        this.setLoading(false);
        onReady?.({ hasIdle, hasAttack, hasWalk, role: cfg.role });
      },
      undefined,
      () => {
        if (token !== this.loadToken) return;
        this.setLoading(true, 'Model unavailable');
        onReady?.({ hasIdle: false, hasAttack: false, hasWalk: false });
      }
    );
  }

  playAnim(kind = 'idle') {
    this.currentAnim = kind;
    if (kind === 'attack') {
      this.ringPulseTimer = 0.6;
      if (this.actions.attack && this.mixer) {
        if (this.actions.idle) this.actions.idle.fadeOut(0.14);
        if (this.actions.walk) this.actions.walk.fadeOut(0.14);
        this.actions.attack.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.1).play();
      } else {
        this.procAttackTimer = 0.55;
      }
      return;
    }
    if (!this.mixer) return;
    const target = kind === 'walk' ? (this.actions.walk || this.actions.idle) : this.actions.idle;
    if (!target) return;
    Object.values(this.actions).forEach((act) => {
      if (act && act !== target) act.fadeOut(0.2);
    });
    target.reset().fadeIn(0.2).play();
  }
}
