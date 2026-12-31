import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createCamoTexture } from './textures3d.js?v=20';
import { getGraphicsConfig } from './graphicsSettings.js?v=4';

const gltfLoader = new GLTFLoader();
const cachedModels = {};
const enemyMaterialCache = new Map();
const contactShadowGeoCache = new Map();
const teamRingGeoCache = new Map();
const teamRingMats = {
  w: new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  b: new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
};

const piecesGfxCfg = getGraphicsConfig();

export function disposePieceInstance(group) {
  if (!group) return;
  const mixer = group.userData?.mixer;
  if (mixer) {
    mixer.stopAllAction();
    const root = mixer.getRoot?.();
    if (root) mixer.uncacheRoot(root);
    group.userData.mixer = null;
  }
  group.userData.idleAction = null;
  group.userData.walkAction = null;
  group.userData.shootAction = null;
  group.userData.deathAction = null;
  group.parent?.remove(group);
}

const MODEL_PATHS = {
  K: './models/king.glb',
  Q: './models/queen.glb',
  B: './models/bishop.glb',
  N: './models/knight.glb',
  R: './models/rook.glb',
  P: './models/pawn.glb?v=2'
};

// Characters that unmistakably fly, swim, levitate, or hover on jetpacks/magic.
// Every other character (soldiers, skeletons, knights, kings, queens, dogs, mechs) stays FIRMLY GROUNDED!
const FLOATING_SKIN_IDS = new Set([
  'pirate-rook', // Jaws Leviathan (shark — glides/swims)
  'blocky-rook', // Star Hopper (jetpack astro)
  'wiz-bishop',  // Tempest Zephyr (air/wind mage)
  'wiz-knight',  // Void Umbra (shadow wraith)
  'wiz-king'     // Bloodmoon Archmage (levitating mage)
]);

const SKIN_MAP = {
  'skin-king-royal':     { type: 'K', path: './models/skins/king_royal.glb' },
  'skin-queen-suit':     { type: 'Q', path: './models/skins/queen_suit.glb' },
  'skin-rook-swat':      { type: 'R', path: './models/skins/rook_swat.glb' },
  'skin-bishop-space':   { type: 'B', path: './models/skins/bishop_space.glb' },
  'skin-knight-horse':   { type: 'N', path: './models/skins/knight_horse.glb', attackStyle: 'gun-smg' },
  'skin-pawn-adventurer':{ type: 'P', path: './models/skins/pawn_adventurer.glb' },
  'pirate-king':         { type: 'K', path: './models/skins/pirate_king.glb',   attackStyle: 'melee-hook',  scaleMult: 0.76 },
  'pirate-queen':        { type: 'Q', path: './models/skins/pirate_queen.glb',  attackStyle: 'melee-sword', scaleMult: 0.92 },
  'pirate-rook':         { type: 'R', path: './models/skins/pirate_rook.glb?v=2', attackStyle: 'melee-bite', scaleMult: 0.94 },
  'pirate-bishop':       { type: 'B', path: './models/skins/pirate_bishop.glb', attackStyle: 'melee-sword', scaleMult: 0.96 },
  'pirate-knight':       { type: 'N', path: './models/skins/pirate_knight.glb', attackStyle: 'throw-lute',  scaleMult: 0.96 },
  'pirate-pawn':         { type: 'P', path: './models/skins/pirate_pawn.glb',   attackStyle: 'melee-sword', scaleMult: 0.96 },
  'zombie-pawn':         { type: 'P', path: './models/skins/zombie_pawn.glb',   attackStyle: 'melee-bite',  scaleMult: 0.34, clampHoriz: true },
  'zombie-knight':       { type: 'N', path: './models/skins/zombie_knight.glb', attackStyle: 'melee-hook',  scaleMult: 0.90, clampHoriz: true },
  'zombie-bishop':       { type: 'B', path: './models/skins/zombie_bishop.glb', attackStyle: 'melee-sword', scaleMult: 0.62, clampHoriz: false },
  'zombie-rook':         { type: 'R', path: './models/skins/zombie_rook.glb',   attackStyle: 'melee-sword', scaleMult: 0.64, clampHoriz: false },
  'zombie-queen':        { type: 'Q', path: './models/skins/zombie_queen.glb',  attackStyle: 'melee-sword', scaleMult: 0.64, clampHoriz: false },
  'zombie-king':         { type: 'K', path: './models/skins/zombie_king.glb',   attackStyle: null,          scaleMult: 0.68, clampHoriz: false },
  'space-pawn':          { type: 'P', path: './models/skins/space_pawn.glb',    attackStyle: 'melee-bite',  scaleMult: 0.45, clampHoriz: true },
  'space-knight':        { type: 'N', path: './models/skins/space_knight.glb',  attackStyle: null,          scaleMult: 0.72, clampHoriz: false },
  'space-bishop':        { type: 'B', path: './models/skins/space_bishop.glb',  attackStyle: null,          scaleMult: 0.72, clampHoriz: false },
  'space-rook':          { type: 'R', path: './models/skins/space_queen.glb',   attackStyle: null,          scaleMult: 0.74, clampHoriz: false },
  'space-queen':         { type: 'Q', path: './models/skins/space_rook.glb',    attackStyle: 'melee-hook',  scaleMult: 0.62, clampHoriz: false },
  'space-king':          { type: 'K', path: './models/skins/space_king.glb',    attackStyle: null,          scaleMult: 0.64, clampHoriz: false },
  'rpg-pawn':            { type: 'P', path: './models/skins/rpg_pawn.glb',      attackStyle: 'melee-sword',  scaleMult: 0.88, clampHoriz: false },
  'rpg-knight':          { type: 'N', path: './models/skins/rpg_knight.glb',    attackStyle: 'bow-arrow',    scaleMult: 0.90, clampHoriz: false },
  'rpg-bishop':          { type: 'B', path: './models/skins/rpg_bishop.glb',    attackStyle: 'magic-fire',   scaleMult: 0.90, clampHoriz: false },
  'rpg-rook':            { type: 'R', path: './models/skins/rpg_rook.glb',      attackStyle: 'melee-sword',  scaleMult: 0.94, clampHoriz: false },
  'rpg-queen':           { type: 'Q', path: './models/skins/rpg_queen.glb',     attackStyle: 'melee-boxing', scaleMult: 0.92, clampHoriz: false },
  'rpg-king':            { type: 'K', path: './models/skins/rpg_king.glb',      attackStyle: 'magic-fire',   scaleMult: 0.96, clampHoriz: false },
  'adv-pawn':            { type: 'P', path: './models/skins/adv_pawn.glb',      attackStyle: 'bow-arrow',    scaleMult: 0.50, clampHoriz: false },
  'adv-knight':          { type: 'N', path: './models/skins/adv_knight.glb',    attackStyle: 'bow-arrow',    scaleMult: 0.65, clampHoriz: false },
  'adv-bishop':          { type: 'B', path: './models/skins/adv_bishop.glb',    attackStyle: 'magic-fire',   scaleMult: 0.85, clampHoriz: false },
  'adv-rook':            { type: 'R', path: './models/skins/adv_rook.glb',      attackStyle: 'melee-sword',  scaleMult: 0.88, clampHoriz: false },
  'adv-queen':           { type: 'Q', path: './models/skins/adv_queen.glb',     attackStyle: 'magic-fire',   scaleMult: 0.68, clampHoriz: false },
  'adv-king':            { type: 'K', path: './models/skins/adv_king.glb',      attackStyle: 'melee-sword',  scaleMult: 0.72, clampHoriz: false },
  'cube-pawn':           { type: 'P', path: './models/skins/cube_pawn.glb',     attackStyle: 'melee-sword',  scaleMult: 0.50, clampHoriz: false },
  'cube-knight':         { type: 'N', path: './models/skins/cube_knight.glb',   attackStyle: 'melee-sword',  scaleMult: 0.52, clampHoriz: false },
  'cube-bishop':         { type: 'B', path: './models/skins/cube_bishop.glb',   attackStyle: 'magic-fire',   scaleMult: 0.52, clampHoriz: false },
  'cube-rook':           { type: 'R', path: './models/skins/cube_rook.glb',     attackStyle: 'melee-sword',  scaleMult: 0.56, clampHoriz: false },
  'cube-queen':          { type: 'Q', path: './models/skins/cube_queen.glb',    attackStyle: 'melee-sword',  scaleMult: 0.54, clampHoriz: false },
  'cube-king':           { type: 'K', path: './models/skins/cube_king.glb',     attackStyle: 'melee-boxing', scaleMult: 0.64, clampHoriz: false },
  'blocky-pawn':         { type: 'P', path: './models/skins/blocky_pawn.glb',   attackStyle: 'melee-boxing', scaleMult: 0.44, clampHoriz: false },
  'blocky-knight':       { type: 'N', path: './models/skins/blocky_knight.glb', attackStyle: 'melee-sword',  scaleMult: 0.48, clampHoriz: false },
  'blocky-bishop':       { type: 'B', path: './models/skins/blocky_bishop.glb', attackStyle: 'magic-fire',   scaleMult: 0.72, clampHoriz: false },
  'blocky-rook':         { type: 'R', path: './models/skins/blocky_king.glb',   attackStyle: 'magic-fire',   scaleMult: 0.52, clampHoriz: false },
  'blocky-queen':        { type: 'Q', path: './models/skins/blocky_queen.glb',  attackStyle: 'magic-fire',   scaleMult: 0.50, clampHoriz: false },
  'blocky-king':         { type: 'K', path: './models/skins/blocky_rook.glb',   attackStyle: 'melee-sword',  scaleMult: 0.56, clampHoriz: false },
  'wiz-pawn':            { type: 'P', path: './models/skins/wiz_pawn.glb',      attackStyle: 'magic-fire',  scaleMult: 0.36, clampHoriz: false },
  'wiz-knight':          { type: 'N', path: './models/skins/wiz_king.glb',      attackStyle: 'magic-fire',  scaleMult: 0.39, clampHoriz: false },
  'wiz-bishop':          { type: 'B', path: './models/skins/wiz_bishop.glb',    attackStyle: 'magic-fire',  scaleMult: 0.41, clampHoriz: false },
  'wiz-rook':            { type: 'R', path: './models/skins/wiz_rook.glb',      attackStyle: 'magic-fire',  scaleMult: 0.42, clampHoriz: false },
  'wiz-queen':           { type: 'Q', path: './models/skins/wiz_knight.glb',    attackStyle: 'magic-fire',  scaleMult: 0.36, clampHoriz: false },
  'wiz-king':            { type: 'K', path: './models/skins/wiz_queen.glb',     attackStyle: 'magic-fire',  scaleMult: 0.46, clampHoriz: false }
};

export function getCachedLuteMesh() {
  const gltf = cachedModels['pirate_lute'];
  if (!gltf) return null;
  const clone = gltf.scene.clone(true);
  clone.scale.setScalar(0.7);
  return clone;
}

/**
 * Finds an animation clip by exact case-insensitive name first,
 * then by partial keyword match while skipping excluded clip types.
 */
function findClipByKeywords(clips, keywords, excludeKeywords = []) {
  const lowerNames = clips.map((c) => (c.name || '').toLowerCase());
  for (const kw of keywords) {
    const idx = lowerNames.indexOf(kw);
    if (idx !== -1) return clips[idx];
  }
  for (const kw of keywords) {
    const idx = lowerNames.findIndex(
      (n) => n.includes(kw) && !excludeKeywords.some((ex) => n.includes(ex))
    );
    if (idx !== -1) return clips[idx];
  }
  return null;
}

/**
 * Preloads all 6 custom .glb 3D character models in parallel
 */
function buildCubeKingArmsDownIdleClip(model, armAngle = 1.38) {
  const tracks = [];
  model.traverse((o) => {
    if (!o.isBone) return;
    const savedQ = o.quaternion.clone();
    if (o.name === 'ArmL' || o.name === 'Arm.L') o.rotateZ(-armAngle);
    else if (o.name === 'ArmR' || o.name === 'Arm.R') o.rotateZ(armAngle);
    const p = o.position;
    const q = o.quaternion;
    const s = o.scale;
    tracks.push(
      new THREE.VectorKeyframeTrack(`${o.name}.position`, [0, 1], [p.x, p.y, p.z, p.x, p.y, p.z]),
      new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, [0, 1], [q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]),
      new THREE.VectorKeyframeTrack(`${o.name}.scale`, [0, 1], [s.x, s.y, s.z, s.x, s.y, s.z])
    );
    o.quaternion.copy(savedQ);
  });
  return tracks.length > 0 ? new THREE.AnimationClip('Idle', 1.0, tracks) : null;
}

export async function preloadModels(onProgress, equippedItems = [], onlineTeamSkins = null) {
  const pathsToLoad = { ...MODEL_PATHS };
  const activeAttackStyles = {};
  const activeScaleMults = {};
  const activeClampHoriz = {};
  const activeSkinIds = {};
  const isOnlineTeams = Boolean(onlineTeamSkins && (Array.isArray(onlineTeamSkins.w) || Array.isArray(onlineTeamSkins.b)));
  cachedModels._onlineMode = isOnlineTeams;

  if (isOnlineTeams) {
    for (const t of ['w', 'b']) {
      const teamEq = Array.isArray(onlineTeamSkins[t]) ? onlineTeamSkins[t] : [];
      for (const [skinId, cfg] of Object.entries(SKIN_MAP)) {
        if (teamEq.includes(skinId)) {
          const key = `${t}_${cfg.type}`;
          pathsToLoad[`${key}_skin`] = cfg.path;
          activeSkinIds[key] = skinId;
          if (cfg.attackStyle) activeAttackStyles[key] = cfg.attackStyle;
          if (cfg.scaleMult) activeScaleMults[key] = cfg.scaleMult;
          if (cfg.clampHoriz) activeClampHoriz[key] = true;
        }
      }
      if (teamEq.includes('pirate-knight')) {
        pathsToLoad['pirate_lute'] = './models/pirate/lute.glb';
      }
    }
  } else {
    for (const [skinId, cfg] of Object.entries(SKIN_MAP)) {
      if (Array.isArray(equippedItems) && equippedItems.includes(skinId)) {
        pathsToLoad[`${cfg.type}_skin`] = cfg.path;
        activeSkinIds[cfg.type] = skinId;
        if (cfg.attackStyle) activeAttackStyles[cfg.type] = cfg.attackStyle;
        if (cfg.scaleMult) activeScaleMults[cfg.type] = cfg.scaleMult;
        if (cfg.clampHoriz) activeClampHoriz[cfg.type] = true;
      }
    }
    if (Array.isArray(equippedItems) && equippedItems.includes('pirate-knight')) {
      pathsToLoad['pirate_lute'] = './models/pirate/lute.glb';
    }
  }
  cachedModels._attackStyles = activeAttackStyles;
  cachedModels._scaleMults = activeScaleMults;
  cachedModels._clampHoriz = activeClampHoriz;
  cachedModels._skinIds = activeSkinIds;
  const loadEntries = Object.entries(pathsToLoad).filter(([k]) => !k.endsWith('_attackStyle'));
  const total = loadEntries.length;
  let loaded = 0;
  const entries = loadEntries.map(
    ([type, path]) =>
      new Promise((resolve) => {
        if (cachedModels[type]) {
          loaded++;
          if (onProgress) onProgress(loaded, total);
          return resolve();
        }
        gltfLoader.load(
          path,
          (gltf) => {
            cachedModels[type] = gltf;
            loaded++;
            if (onProgress) onProgress(loaded, total);
            resolve();
          },
          undefined,
          (err) => {
            console.warn(`Could not load ${path}, using procedural fallback:`, err);
            loaded++;
            if (onProgress) onProgress(loaded, total);
            resolve();
          }
        );
      })
  );
  await Promise.all(entries);
}

/**
 * Shared helper to instantiate, normalize, team-tint & animate any loaded .glb piece
 */
function createGLBPiece(type, team, targetHeight = 1.18) {
  const isPlayer = team === 'w';
  const isOnline = Boolean(cachedModels._onlineMode);
  const skinKey = isOnline ? `${team}_${type}` : type;
  const useSkinSlot = isOnline ? Boolean(cachedModels[`${skinKey}_skin`]) : Boolean(isPlayer && cachedModels[`${type}_skin`]);
  const hasCustomSkin = useSkinSlot;
  const gltf = (hasCustomSkin && cachedModels[`${skinKey}_skin`]) || cachedModels[type];
  if (!gltf) return null;

  const group = new THREE.Group();
  group.userData = {
    type,
    team,
    isCustomSkin: hasCustomSkin,
    attackStyle: (hasCustomSkin && cachedModels._attackStyles && cachedModels._attackStyles[skinKey]) || null
  };

  // Keep soft contact shadow only — no circular pedestal base, boots stand directly on the board
  const radius = type === 'P' ? 0.34 : 0.4;
  addContactShadow(group, radius);
  if (isOnline) {
    let ringGeo = teamRingGeoCache.get(radius);
    if (!ringGeo) {
      ringGeo = new THREE.RingGeometry(radius * 0.72, radius * 0.92, 24);
      teamRingGeoCache.set(radius, ringGeo);
    }
    const teamRing = new THREE.Mesh(ringGeo, isPlayer ? teamRingMats.w : teamRingMats.b);
    teamRing.rotation.x = -Math.PI / 2;
    teamRing.position.y = 0.012;
    group.add(teamRing);
  }

  const model = SkeletonUtils.clone(gltf.scene);
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const mult = (hasCustomSkin && cachedModels._scaleMults && cachedModels._scaleMults[skinKey]) || 1.0;
  const shouldClamp = Boolean(hasCustomSkin && cachedModels._clampHoriz && cachedModels._clampHoriz[skinKey]);
  const heightFit = rawSize.y > 0.001 ? targetHeight / rawSize.y : 1.0;
  const horizSpan = Math.max(rawSize.x, rawSize.z);
  const horizFit = (shouldClamp && horizSpan > 0.001) ? 0.86 / horizSpan : 10.0;
  const scaleFactor = Math.min(heightFit, horizFit) * mult;
  model.scale.setScalar(scaleFactor);

  const isFloater = Boolean(hasCustomSkin && FLOATING_SKIN_IDS.has(skinKey));
  group.userData.isFloater = isFloater;
  group.userData.hoverBaseY = isFloater ? 0.16 : 0;

  const clips = gltf.animations || [];
  let mixer = null;
  let idleAction = null;
  let walkAction = null;
  let shootAction = null;
  let deathAction = null;
  if (clips.length > 0) {
    mixer = new THREE.AnimationMixer(model);

    const skinId = (hasCustomSkin && cachedModels._skinIds && cachedModels._skinIds[skinKey]) || null;
    let idleClip = findClipByKeywords(clips, ['idle', 'stand', 'breath']);
    if (!idleClip && skinId === 'cube-king') {
      idleClip = buildCubeKingArmsDownIdleClip(model, 1.38);
    }
    const walkClip =
      findClipByKeywords(clips, ['walk', 'run', 'march', 'move'], ['shoot', 'fire', 'death', 'die']) ||
      (clips[1] && !/shoot|fire|attack|throw|death|die|dead/i.test(clips[1].name || '') ? clips[1] : null);
    const shootClip = findClipByKeywords(clips, ['shoot', 'fire', 'attack', 'launch', 'throw']);
    const deathClip = findClipByKeywords(clips, ['death', 'die', 'dead', 'fall']);

    idleAction = idleClip ? mixer.clipAction(idleClip) : null;
    walkAction = walkClip ? mixer.clipAction(walkClip) : null;
    shootAction = shootClip ? mixer.clipAction(shootClip) : null;
    deathAction = deathClip ? mixer.clipAction(deathClip) : null;

    if (idleAction) {
      idleAction.play();
      // Evaluate Idle frame 0 BEFORE measuring bounds so feet match actual standing pose!
      mixer.update(0.016);
    }
    if (shootAction) {
      shootAction.setLoop(THREE.LoopOnce, 1);
      shootAction.clampWhenFinished = true;
    }
    if (deathAction) {
      deathAction.setLoop(THREE.LoopOnce, 1);
      deathAction.clampWhenFinished = true;
    }

    group.userData.mixer = mixer;
    group.userData.idleAction = idleAction;
    group.userData.walkAction = walkAction;
    group.userData.shootAction = shootAction;
    group.userData.deathAction = deathAction;
  }

  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  // Center AND ground by body meshes (ignoring protruding weapons/capes) so feet plant dead-flush on the tile!
  const bodyBox = new THREE.Box3();
  model.traverse((c) => {
    if (c.isMesh && !/axe|guitar|knife|pistol|rifle|shotgun|smg|spear|bat|weapon|cutlass|sword|lute|staff|wand/i.test(c.name || '')) {
      bodyBox.expandByObject(c);
    }
  });
  const fitBox = bodyBox.isEmpty() ? scaledBox : bodyBox;
  const center = new THREE.Vector3();
  fitBox.getCenter(center);
  // Grounded pieces sink -0.008m snugly into the tile surface (zero daylight gap); floaters hover intentionally!
  const groundOffsetY = isFloater ? 0.16 : -0.008;
  model.position.set(-center.x, -fitBox.min.y + groundOffsetY, -center.z);
  group.userData.modelRoot = model;
  group.userData.modelBaseY = model.position.y;

  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = piecesGfxCfg.shadows;
      child.receiveShadow = false;
      if (child.material && child.material.map) {
        child.material.map.anisotropy = piecesGfxCfg.anisotropy;
      }
      if (!isPlayer && child.material && !(isOnline && hasCustomSkin)) {
        const isGlowing =
          child.material.emissive &&
          child.material.emissive.getHex() !== 0 &&
          (child.material.emissiveIntensity || 0) > 0.1;

        if (!isGlowing) {
          // Reuse cached enemy-tinted material per (sourceMaterial, targetHeight) to avoid
          // duplicate shader compiles and per-piece material clones on mobile GPUs.
          const matCacheKey = `${child.material.uuid}_${targetHeight}`;
          let sharedEnemyMat = enemyMaterialCache.get(matCacheKey);
          if (!sharedEnemyMat) {
            sharedEnemyMat = child.material.clone();
            sharedEnemyMat.onBeforeCompile = (shader) => {
              shader.uniforms.uTargetH = { value: targetHeight };
              shader.uniforms.uBaseY = { value: 0.08 };
              shader.vertexShader = 'varying float vWorldY;\n' + shader.vertexShader.replace(
                '#include <worldpos_vertex>',
                `#include <worldpos_vertex>
                vWorldY = (modelMatrix * vec4(transformed, 1.0)).y;`
              );
              shader.fragmentShader = 'uniform float uTargetH;\nuniform float uBaseY;\nvarying float vWorldY;\n' + shader.fragmentShader.replace(
                '#include <map_fragment>',
                `
                #include <map_fragment>
                float relY = (vWorldY - uBaseY) / max(0.5, uTargetH);
                // Black uniform from boots up to neck/collar; keep face, helmet & beret original
                if (relY < 0.835) {
                  float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
                  diffuseColor.rgb = vec3(0.02, 0.022, 0.026) + vec3(luma * 0.18);
                }
                `
              );
            };
            sharedEnemyMat.customProgramCacheKey = () => 'enemy-black-uniform-v8-' + targetHeight;
            enemyMaterialCache.set(matCacheKey, sharedEnemyMat);
          }
          child.material = sharedEnemyMat;
        }
      }
    }
  });
  group.add(model);

  // Store weapon barrel-tip marker if present inside the .glb (e.g. pawn.glb)
  const muzzleNode = model.getObjectByName('MuzzlePoint') || null;
  if (muzzleNode) {
    group.userData.muzzleNode = muzzleNode;
  }

  return group;
}

/**
 * Optional helper: load a custom .glb 3D model from Sketchfab / Poly Pizza / Meshy AI
 */
export function loadCustomGLB(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

// Shared radial contact shadow texture (grounds pieces onto the board)
const contactShadowTex = (() => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

const contactShadowMat = new THREE.MeshBasicMaterial({
  map: contactShadowTex,
  transparent: true,
  depthWrite: false
});

function addContactShadow(group, radius = 0.48) {
  let geo = contactShadowGeoCache.get(radius);
  if (!geo) {
    geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    contactShadowGeoCache.set(radius, geo);
  }
  const disc = new THREE.Mesh(geo, contactShadowMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.004;
  group.add(disc);
}

function buildWalkingLegs(rig, xSpread, uniformMat, bootMat) {
  const makeLeg = (xPos) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.42, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.3, 10), uniformMat);
    leg.position.y = -0.15;
    leg.castShadow = true;
    pivot.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.135, 0.195), bootMat);
    boot.position.set(0, -0.35, 0.02);
    boot.castShadow = true;
    pivot.add(boot);

    rig.add(pivot);
    return pivot;
  };
  return { rightLeg: makeLeg(-xSpread), leftLeg: makeLeg(xSpread) };
}

/**
 * Creates a 3D General King modeled after the user's reference image:
 * - Tilted military beret with crest
 * - Stern face with mustache
 * - Camo uniform with belt, pouches, medals & shoulder tabs
 * - Right arm aiming a pistol, left arm holding a tactical map
 *
 * team: 'w' (Player - Olive Forest Camo) | 'b' (Opponent - Dark Slate/Charcoal Camo + Crimson accents)
 */
export function createGeneralKing(team = 'w') {
  const glb = createGLBPiece('K', team, 1.32);
  if (glb) return glb;
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'K', team };

  // Materials
  const camoTex = createCamoTexture(isPlayer ? 7 : 19);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const beretMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4c5b34' : '#3a1f24',
    roughness: 0.75
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: '#d49b78',
    roughness: 0.72
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: '#2b2420',
    roughness: 0.85
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: '#1b1917',
    roughness: 0.55,
    metalness: 0.2
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });

  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: '#272b30',
    roughness: 0.35,
    metalness: 0.85
  });

  const mapMat = new THREE.MeshStandardMaterial({
    color: '#4d7c4f',
    roughness: 0.7
  });

  // 1. Chess Pedestal Base
  addContactShadow(group, 0.48);
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.44, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.04;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 24), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.08;
  group.add(baseAccent);

  // Character body root (for subtle idle animation)
  const rig = new THREE.Group();
  rig.position.y = 0.08;
  group.add(rig);

  // 2. Boots & Legs (pivoted for walking animation)
  const { rightLeg, leftLeg } = buildWalkingLegs(rig, 0.12, uniformMat, bootMat);

  // 3. Torso / Camo Jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.42, 12), uniformMat);
  torso.position.y = 0.62;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  rig.add(torso);

  // Tactical Belt & Ammo Pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 12), bootMat);
  belt.position.y = 0.46;
  belt.scale.set(1.15, 1, 0.8);
  rig.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.04), goldMat);
  buckle.position.set(0, 0.46, 0.16);
  rig.add(buckle);

  // Medals & Ribbon Bar on Left Chest
  const ribbonBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.02), goldMat);
  ribbonBar.position.set(0.09, 0.7, 0.15);
  rig.add(ribbonBar);

  [-0.02, 0.03].forEach((mx) => {
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 10), goldMat);
    medal.rotation.x = Math.PI / 2;
    medal.position.set(0.09 + mx, 0.64, 0.155);
    rig.add(medal);
  });

  // Shoulder Epaulettes
  [-0.22, 0.22].forEach((sx) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.09), goldMat);
    tab.position.set(sx, 0.82, 0);
    rig.add(tab);
  });

  // 4. Head, Mustache & Tilted Beret
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.98, 0);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  head.scale.set(0.95, 1.08, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Stern Brows & Eyes
  [-0.05, 0.05].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), hairMat);
    eye.position.set(ex, 0.02, 0.14);
    headGroup.add(eye);
  });

  // Thick Mustache
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.04), hairMat);
  mustache.position.set(0, -0.045, 0.145);
  headGroup.add(mustache);

  // Military Beret (tilted like reference image)
  const beret = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), beretMat);
  beret.scale.set(1.12, 0.55, 1.12);
  beret.position.set(-0.02, 0.12, 0);
  beret.rotation.z = 0.24;
  beret.castShadow = true;
  headGroup.add(beret);

  const beretBand = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.035, 16), bootMat);
  beretBand.position.set(0, 0.075, 0);
  headGroup.add(beretBand);

  const beretCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
  beretCrest.position.set(0.03, 0.13, 0.155);
  headGroup.add(beretCrest);

  // 5. Right Arm (Straight down at side by default; lifts up when shooting)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.24, 0.76, 0.0);
  rig.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), uniformMat);
  rUpper.position.set(-0.02, -0.16, 0);
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  rHand.position.set(-0.02, -0.34, 0);
  rightArm.add(rHand);

  // Pistol pointing down when arm is straight, forward when arm rotates -Math.PI/2 on X
  const pistolSlide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.2, 0.06), gunMetalMat);
  pistolSlide.position.set(-0.02, -0.42, 0.045);
  pistolSlide.castShadow = true;
  rightArm.add(pistolSlide);

  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.1), gunMetalMat);
  pistolGrip.position.set(-0.02, -0.35, -0.01);
  pistolGrip.rotation.x = 0.25;
  rightArm.add(pistolGrip);

  // Muzzle flash (hidden until shooting animation triggers)
  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.22, 6),
    new THREE.MeshBasicMaterial({ color: '#ffae2b', transparent: true, opacity: 0.95 })
  );
  muzzleFlash.rotation.x = Math.PI;
  muzzleFlash.position.set(-0.02, -0.6, 0.045);
  muzzleFlash.visible = false;
  rightArm.add(muzzleFlash);

  // 6. Left Arm (Straight down at side holding Tactical Map)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.24, 0.76, 0.0);
  rig.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), uniformMat);
  lUpper.position.set(0.02, -0.16, 0);
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  lHand.position.set(0.02, -0.34, 0);
  leftArm.add(lHand);

  const tacMap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.14), mapMat);
  tacMap.position.set(0.04, -0.35, 0.04);
  tacMap.castShadow = true;
  leftArm.add(tacMap);

  group.userData.rig = rig;
  group.userData.rightLeg = rightLeg;
  group.userData.leftLeg = leftLeg;
  group.userData.head = headGroup;
  group.userData.rightArm = rightArm;
  group.userData.leftArm = leftArm;
  group.userData.muzzleFlash = muzzleFlash;
  group.userData.shootTimer = 0;
  return group;
}

/**
 * Creates a 3D Rocket-Launcher Rook modeled after the user's reference image:
 * - Combat helmet with Night-Vision Goggles (NVG) mounted on top
 * - Heavy tactical vest, ammo belt & radio antenna
 * - Shoulder-mounted Missile/Rocket Launcher
 */
export function createRocketRook(team = 'w') {
  const glb = createGLBPiece('R', team, 1.2);
  if (glb) return glb;
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'R', team };

  const camoTex = createCamoTexture(isPlayer ? 21 : 37);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const helmetMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4e5d38' : '#2f353d',
    roughness: 0.72
  });

  const launcherMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4b5a36' : '#2c3138',
    roughness: 0.5,
    metalness: 0.45
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49b78', roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.55, metalness: 0.2 });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2227', roughness: 0.35, metalness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });

  // 1. Chess Pedestal Base
  addContactShadow(group, 0.48);
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.04;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 8, 24), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.08;
  group.add(baseAccent);

  const rig = new THREE.Group();
  rig.position.y = 0.08;
  group.add(rig);

  // 2. Boots & Legs (wide sturdy stance)
  const { rightLeg, leftLeg } = buildWalkingLegs(rig, 0.13, uniformMat, bootMat);

  // 3. Heavy Torso + Ammo Belt + Radio Antenna
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.42, 12), uniformMat);
  torso.position.y = 0.6;
  torso.scale.set(1.16, 1, 0.82);
  torso.castShadow = true;
  rig.add(torso);

  const ammoBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.075, 12), bootMat);
  ammoBelt.position.y = 0.45;
  ammoBelt.scale.set(1.16, 1, 0.84);
  rig.add(ammoBelt);

  // Radio pack + antenna on back
  const radioPack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.09), bootMat);
  radioPack.position.set(0.04, 0.64, -0.17);
  rig.add(radioPack);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.3, 6), gunMetalMat);
  antenna.position.set(0.09, 0.88, -0.18);
  rig.add(antenna);

  // 4. Head, Helmet & Night-Vision Goggles (NVG)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.y = 0.025;
  helmet.castShadow = true;
  headGroup.add(helmet);

  // Dual Night-Vision Goggles mounted on top of helmet
  [-0.042, 0.042].forEach((nx) => {
    const nvgTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 8), gunMetalMat);
    nvgTube.rotation.x = Math.PI / 2.4;
    nvgTube.position.set(nx, 0.14, 0.11);
    headGroup.add(nvgTube);
  });

  // 5. Shoulder-Mounted Rocket Launcher & Supporting Arms
  const launcherGroup = new THREE.Group();
  launcherGroup.position.set(-0.22, 0.86, 0.02);
  rig.add(launcherGroup);

  // Main Rocket Tube
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.78, 14), launcherMat);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 0, 0.08);
  tube.castShadow = true;
  launcherGroup.add(tube);

  // Flared Front & Rear Rings
  const frontFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.078, 0.1, 14), gunMetalMat);
  frontFlare.rotation.x = Math.PI / 2;
  frontFlare.position.set(0, 0, 0.46);
  launcherGroup.add(frontFlare);

  const rearFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.092, 0.09, 14), gunMetalMat);
  rearFlare.rotation.x = Math.PI / 2;
  rearFlare.position.set(0, 0, -0.32);
  launcherGroup.add(rearFlare);

  // Launcher Grip & Sight
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.055), gunMetalMat);
  grip.position.set(0, -0.1, 0.22);
  launcherGroup.add(grip);

  const chevron = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.08), goldMat);
  chevron.position.set(-0.076, 0, 0.34);
  launcherGroup.add(chevron);

  // Right arm holding launcher grip
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.24, 8), uniformMat);
  rArm.rotation.x = Math.PI / 3;
  rArm.position.set(-0.22, 0.7, 0.15);
  rArm.castShadow = true;
  rig.add(rArm);

  // Left arm reaching across to support launcher
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.34, 8), uniformMat);
  lArm.rotation.z = 0.75;
  lArm.rotation.x = Math.PI / 3;
  lArm.position.set(0.08, 0.74, 0.2);
  lArm.castShadow = true;
  rig.add(lArm);

  group.userData.rig = rig;
  group.userData.rightLeg = rightLeg;
  group.userData.leftLeg = leftLeg;
  group.userData.head = headGroup;
  group.userData.launcher = launcherGroup;
  return group;
}

/**
 * Creates a 3D Front-Line Soldier Pawn modeled after the user's reference image:
 * - Compact soldier scale (~0.84x) with combat helmet & NVG goggles
 * - Tactical vest, ammo pouches & back radio antenna
 * - Carries a tactical pistol with underbarrel light (straight at idle; aims & fires on elimination)
 */
export function createSoldierPawn(team = 'w') {
  const glb = createGLBPiece('P', team, 1.02);
  if (glb) return glb;
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'P', team };

  const camoTex = createCamoTexture(isPlayer ? 25 : 41);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const helmetMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4e5d38' : '#2f353d',
    roughness: 0.72
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49b78', roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.55, metalness: 0.2 });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2227', roughness: 0.35, metalness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });

  // 1. Chess Pedestal Base (slightly smaller for Pawn)
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.075, 22),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.038;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 8, 22), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.075;
  group.add(baseAccent);

  const rig = new THREE.Group();
  rig.position.y = 0.075;
  rig.scale.setScalar(0.84);
  group.add(rig);

  // 2. Boots & Legs
  const { rightLeg, leftLeg } = buildWalkingLegs(rig, 0.11, uniformMat, bootMat);

  // 3. Torso + Ammo Belt + Back Radio
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.38, 12), uniformMat);
  torso.position.y = 0.57;
  torso.scale.set(1.12, 1, 0.78);
  torso.castShadow = true;
  rig.add(torso);

  const ammoBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.065, 12), bootMat);
  ammoBelt.position.y = 0.43;
  ammoBelt.scale.set(1.12, 1, 0.8);
  rig.add(ammoBelt);

  const radioPack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.08), bootMat);
  radioPack.position.set(0.03, 0.61, -0.155);
  rig.add(radioPack);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.26, 6), gunMetalMat);
  antenna.position.set(0.07, 0.82, -0.165);
  rig.add(antenna);

  // 4. Head, Helmet & NVG Goggles
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.89, 0);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.y = 0.024;
  helmet.castShadow = true;
  headGroup.add(helmet);

  [-0.04, 0.04].forEach((nx) => {
    const nvgTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.085, 8), gunMetalMat);
    nvgTube.rotation.x = Math.PI / 2.4;
    nvgTube.position.set(nx, 0.135, 0.105);
    headGroup.add(nvgTube);
  });

  // 5. Right Arm Holding Tactical Pistol (straight at side in idle; aims & fires on elimination)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 0.71, 0);
  rig.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.31, 8), uniformMat);
  rUpper.position.set(-0.02, -0.15, 0);
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
  rHand.position.set(-0.02, -0.31, 0);
  rightArm.add(rHand);

  const pistolSlide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.2, 0.062), gunMetalMat);
  pistolSlide.position.set(-0.02, -0.4, 0.045);
  pistolSlide.castShadow = true;
  rightArm.add(pistolSlide);

  const pistolLight = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 8), gunMetalMat);
  pistolLight.position.set(-0.02, -0.44, 0.08);
  rightArm.add(pistolLight);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.22, 6),
    new THREE.MeshBasicMaterial({ color: '#ffae2b', transparent: true, opacity: 0.95 })
  );
  muzzleFlash.rotation.x = Math.PI;
  muzzleFlash.position.set(-0.02, -0.58, 0.045);
  muzzleFlash.visible = false;
  rightArm.add(muzzleFlash);

  // 6. Left Arm (straight at side)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 0.71, 0);
  rig.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.31, 8), uniformMat);
  lUpper.position.set(0.02, -0.15, 0);
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
  lHand.position.set(0.02, -0.31, 0);
  leftArm.add(lHand);

  group.userData.rig = rig;
  group.userData.rightLeg = rightLeg;
  group.userData.leftLeg = leftLeg;
  group.userData.head = headGroup;
  group.userData.rightArm = rightArm;
  group.userData.leftArm = leftArm;
  group.userData.muzzleFlash = muzzleFlash;
  group.userData.shootTimer = 0;
  return group;
}

/**
 * Creates a 3D Kneeling Sniper Bishop modeled after the user's reference image:
 * - Kneeling sniper stance with knee pads & combat boots
 * - Combat helmet with tactical goggles
 * - Holding a scoped Sniper Rifle with bipod in aiming pose
 */
export function createSniperBishop(team = 'w') {
  const glb = createGLBPiece('B', team, 1.16);
  if (glb) return glb;
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'B', team, keepAimingPose: true };

  const camoTex = createCamoTexture(isPlayer ? 13 : 29);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const helmetMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4e5d38' : '#2f353d',
    roughness: 0.72
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49b78', roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.55, metalness: 0.2 });
  const goggleMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#1e293b' : '#450a0a',
    roughness: 0.2,
    metalness: 0.6
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });
  const rifleStockMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4c5c36' : '#2d333b',
    roughness: 0.65
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: '#1f2328', roughness: 0.3, metalness: 0.88 });

  // 1. Chess Pedestal Base
  addContactShadow(group, 0.48);
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.04;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 8, 24), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.08;
  group.add(baseAccent);

  const rig = new THREE.Group();
  rig.position.y = 0.08;
  group.add(rig);

  // 2. Kneeling Legs + Knee Pads
  // Right leg kneeling down
  const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 10), uniformMat);
  rThigh.position.set(-0.11, 0.14, -0.02);
  rThigh.castShadow = true;
  rig.add(rThigh);

  const rKneePad = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bootMat);
  rKneePad.position.set(-0.11, 0.05, 0.04);
  rig.add(rKneePad);

  const rCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.24, 10), uniformMat);
  rCalf.rotation.x = Math.PI / 2;
  rCalf.position.set(-0.11, 0.05, -0.1);
  rig.add(rCalf);

  // Left leg bent forward
  const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 10), uniformMat);
  lThigh.rotation.x = Math.PI / 2.2;
  lThigh.position.set(0.11, 0.2, 0.08);
  lThigh.castShadow = true;
  rig.add(lThigh);

  const lCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.22, 10), uniformMat);
  lCalf.position.set(0.11, 0.12, 0.18);
  lCalf.castShadow = true;
  rig.add(lCalf);

  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.18), bootMat);
  lBoot.position.set(0.11, 0.05, 0.21);
  lBoot.castShadow = true;
  rig.add(lBoot);

  // 3. Torso (leaning slightly forward into sniper aim)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.36, 12), uniformMat);
  torso.position.set(0, 0.38, 0.02);
  torso.rotation.x = 0.14;
  torso.scale.set(1.1, 1, 0.78);
  torso.castShadow = true;
  rig.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 12), bootMat);
  belt.position.set(0, 0.24, 0.01);
  belt.scale.set(1.1, 1, 0.8);
  rig.add(belt);

  // 4. Head, Goggles & Combat Helmet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.67, 0.06);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Tactical Goggles
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.065, 0.07), goggleMat);
  goggles.position.set(0, 0.02, 0.11);
  headGroup.add(goggles);

  // Combat Helmet
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.y = 0.025;
  helmet.castShadow = true;
  headGroup.add(helmet);

  const helmetMount = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), bootMat);
  helmetMount.position.set(0, 0.08, 0.15);
  headGroup.add(helmetMount);

  // 5. Aiming Arms + Long Scoped Sniper Rifle
  const sniperGroup = new THREE.Group();
  sniperGroup.position.set(-0.04, 0.5, 0.08);
  rig.add(sniperGroup);

  // Right arm gripping stock
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.26, 8), uniformMat);
  rArm.rotation.x = Math.PI / 2;
  rArm.position.set(-0.14, -0.02, 0.06);
  rArm.castShadow = true;
  sniperGroup.add(rArm);

  // Left arm supporting barrel
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.28, 8), uniformMat);
  lArm.rotation.x = Math.PI / 2.2;
  lArm.rotation.z = 0.35;
  lArm.position.set(0.14, -0.04, 0.16);
  lArm.castShadow = true;
  sniperGroup.add(lArm);

  // Sniper Rifle Stock & Body
  const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.44), rifleStockMat);
  rifleBody.position.set(0, 0.02, 0.18);
  rifleBody.castShadow = true;
  sniperGroup.add(rifleBody);

  // Magazine
  const sniperMag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.07), gunMetalMat);
  sniperMag.position.set(0, -0.055, 0.22);
  sniperGroup.add(sniperMag);

  // Long Barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.48, 8), gunMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.04, 0.56);
  barrel.castShadow = true;
  sniperGroup.add(barrel);

  // Scope
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.26, 10), gunMetalMat);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.095, 0.2);
  sniperGroup.add(scopeTube);

  // Bipod legs
  [-0.05, 0.05].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), gunMetalMat);
    leg.position.set(bx, -0.05, 0.38);
    leg.rotation.z = bx > 0 ? -0.35 : 0.35;
    sniperGroup.add(leg);
  });

  // Muzzle Flash
  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.26, 6),
    new THREE.MeshBasicMaterial({ color: '#ffae2b', transparent: true, opacity: 0.95 })
  );
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.position.set(0, 0.04, 0.88);
  muzzleFlash.visible = false;
  sniperGroup.add(muzzleFlash);

  group.userData.rig = rig;
  group.userData.head = headGroup;
  group.userData.muzzleFlash = muzzleFlash;
  group.userData.shootTimer = 0;
  return group;
}

/**
 * Creates a 3D Grenadier Knight modeled after the user's reference image:
 * - Combat helmet with tactical goggles
 * - Camo uniform with chest grenade strap & slung rifle
 * - Right hand holding a hand grenade (idle at side; throws grenade during elimination)
 */
/**
 * Attaches visible tactical bomb/grenade racks onto the Knight's back (-Z) and stomach (+Z)
 */
function addKnightBackBombs(group, isPlayer) {
  const strapMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#3b4228' : '#1b1e24',
    roughness: 0.75,
    metalness: 0.15
  });
  const bombBodyMat = new THREE.MeshStandardMaterial({
    color: '#3f5a2e',
    roughness: 0.45,
    metalness: 0.28
  });
  const metalFuseMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    roughness: 0.3,
    metalness: 0.85
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.25,
    metalness: 0.9
  });
  const dangerBandMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.35,
    roughness: 0.4
  });

  const makeGrenade = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), bombBodyMat);
    body.scale.set(0.9, 1.25, 0.9);
    body.castShadow = true;
    g.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.016, 12), dangerBandMat);
    g.add(band);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.028, 10), metalFuseMat);
    fuse.position.y = 0.062;
    g.add(fuse);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), ringMat);
    ring.position.set(0.018, 0.068, 0);
    g.add(ring);
    return g;
  };

  // 1. Back grenade pack (-Z)
  const backPack = new THREE.Group();
  backPack.name = 'KnightBombPack';
  backPack.position.set(0, 0.71, -0.14);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.08), strapMat);
  plate.castShadow = true;
  backPack.add(plate);

  [
    { x: -0.075, y: 0.01, z: -0.055, rz: 0.14 },
    { x: 0.0,    y: 0.03, z: -0.065, rz: 0.0 },
    { x: 0.075,  y: 0.01, z: -0.055, rz: -0.14 }
  ].forEach((o) => {
    const g = makeGrenade();
    g.position.set(o.x, o.y, o.z);
    g.rotation.z = o.rz;
    backPack.add(g);
  });
  group.add(backPack);

  // 2. Stomach / waist grenade belt (+Z)
  const frontPack = new THREE.Group();
  frontPack.name = 'KnightFrontBombs';
  frontPack.position.set(0, 0.62, 0.135);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.045), strapMat);
  belt.castShadow = true;
  frontPack.add(belt);

  [
    { x: -0.075, y: 0.005, z: 0.04, rz: -0.12 },
    { x: 0.0,    y: 0.015, z: 0.048, rz: 0.0 },
    { x: 0.075,  y: 0.005, z: 0.04, rz: 0.12 }
  ].forEach((o) => {
    const g = makeGrenade();
    g.position.set(o.x, o.y, o.z);
    g.rotation.z = o.rz;
    frontPack.add(g);
  });
  group.add(frontPack);
}

export function createGrenadeKnight(team = 'w') {
  const glb = createGLBPiece('N', team, 1.16);
  if (glb) {
    if (!glb.userData.isCustomSkin) {
      addKnightBackBombs(glb, team === 'w');
    }
    return glb;
  }
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'N', team };

  const camoTex = createCamoTexture(isPlayer ? 17 : 31);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const helmetMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4e5d38' : '#2f353d',
    roughness: 0.72
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49b78', roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.55, metalness: 0.2 });
  const goggleMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#1e293b' : '#450a0a',
    roughness: 0.2,
    metalness: 0.6
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: '#1f2328', roughness: 0.35, metalness: 0.85 });
  const grenadeMat = new THREE.MeshStandardMaterial({ color: '#3f5a2e', roughness: 0.5, metalness: 0.25 });

  // 1. Chess Pedestal Base
  addContactShadow(group, 0.48);
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.04;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 8, 24), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.08;
  group.add(baseAccent);

  const rig = new THREE.Group();
  rig.position.y = 0.08;
  group.add(rig);

  // 2. Boots & Legs
  const { rightLeg, leftLeg } = buildWalkingLegs(rig, 0.11, uniformMat, bootMat);

  // 3. Torso + Chest Strap + Spare Grenade
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.4, 12), uniformMat);
  torso.position.y = 0.58;
  torso.scale.set(1.12, 1, 0.78);
  torso.castShadow = true;
  rig.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 12), bootMat);
  belt.position.y = 0.43;
  belt.scale.set(1.12, 1, 0.8);
  rig.add(belt);

  const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.26), bootMat);
  chestStrap.position.set(0, 0.58, 0.01);
  chestStrap.rotation.z = 0.48;
  rig.add(chestStrap);

  const spareGrenade = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), grenadeMat);
  spareGrenade.scale.set(0.85, 1.25, 0.85);
  spareGrenade.position.set(0.07, 0.58, 0.15);
  rig.add(spareGrenade);

  // Slung Rifle on Left Hip
  const slungRifle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.07), gunMetalMat);
  slungRifle.position.set(0.2, 0.42, -0.02);
  slungRifle.rotation.x = 0.45;
  slungRifle.rotation.z = -0.15;
  slungRifle.castShadow = true;
  rig.add(slungRifle);

  // 4. Head, Goggles & Combat Helmet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.068, 0.075), goggleMat);
  goggles.position.set(0, 0.02, 0.115);
  headGroup.add(goggles);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.y = 0.028;
  helmet.castShadow = true;
  headGroup.add(helmet);

  const helmetMount = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), bootMat);
  helmetMount.position.set(0, 0.085, 0.16);
  headGroup.add(helmetMount);

  // 5. Right Arm Holding Hand Grenade (straight at side in idle; winds up & throws on eliminate)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.23, 0.73, 0);
  rig.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.32, 8), uniformMat);
  rUpper.position.set(-0.02, -0.15, 0);
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  rHand.position.set(-0.02, -0.32, 0);
  rightArm.add(rHand);

  const handGrenade = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), grenadeMat);
  handGrenade.scale.set(0.85, 1.25, 0.85);
  handGrenade.position.set(-0.02, -0.37, 0.03);
  handGrenade.castShadow = true;
  rightArm.add(handGrenade);

  // 6. Left Arm (straight at side)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.23, 0.73, 0);
  rig.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.32, 8), uniformMat);
  lUpper.position.set(0.02, -0.15, 0);
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  lHand.position.set(0.02, -0.32, 0);
  leftArm.add(lHand);

  group.userData.rig = rig;
  group.userData.rightLeg = rightLeg;
  group.userData.leftLeg = leftLeg;
  group.userData.head = headGroup;
  group.userData.throwArm = rightArm;
  group.userData.handGrenade = handGrenade;
  return group;
}

/**
 * Creates a 3D Female Commander Queen modeled after the user's reference image:
 * - Tilted military beret with crest + hair bun at the back
 * - Camo uniform with medals, belt & shoulder tabs
 * - Carries an Assault Rifle (straight/lowered at idle; aims & fires during elimination)
 */
export function createGeneralQueen(team = 'w') {
  const glb = createGLBPiece('Q', team, 1.26);
  if (glb) return glb;
  const isPlayer = team === 'w';
  const group = new THREE.Group();
  group.userData = { type: 'Q', team };

  const camoTex = createCamoTexture(isPlayer ? 11 : 23);
  const uniformMat = new THREE.MeshStandardMaterial({
    map: camoTex,
    color: isPlayer ? '#ffffff' : '#555e66',
    roughness: 0.78,
    metalness: 0.08
  });

  const beretMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#4c5b34' : '#3a1f24',
    roughness: 0.75
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d8a07e', roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#332b26', roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.55, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? '#eab308' : '#e11d48',
    roughness: 0.3,
    metalness: 0.85
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.35, metalness: 0.85 });

  // 1. Chess Pedestal Base
  addContactShadow(group, 0.48);
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: isPlayer ? '#d6cba8' : '#23272e', roughness: 0.5, metalness: 0.3 })
  );
  baseRing.position.y = 0.04;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  group.add(baseRing);

  const baseAccent = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 8, 24), goldMat);
  baseAccent.rotation.x = Math.PI / 2;
  baseAccent.position.y = 0.08;
  group.add(baseAccent);

  const rig = new THREE.Group();
  rig.position.y = 0.08;
  group.add(rig);

  // 2. Boots & Legs
  const { rightLeg, leftLeg } = buildWalkingLegs(rig, 0.11, uniformMat, bootMat);

  // 3. Torso (slightly slimmer tactical commander silhouette)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.4, 12), uniformMat);
  torso.position.y = 0.6;
  torso.scale.set(1.08, 1, 0.75);
  torso.castShadow = true;
  rig.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.055, 12), bootMat);
  belt.position.y = 0.45;
  belt.scale.set(1.08, 1, 0.78);
  rig.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.04), goldMat);
  buckle.position.set(0, 0.45, 0.145);
  rig.add(buckle);

  // Medals & Ribbon Bar
  const ribbonBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.036, 0.02), goldMat);
  ribbonBar.position.set(0.08, 0.68, 0.135);
  rig.add(ribbonBar);

  [-0.02, 0.025].forEach((mx) => {
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.015, 10), goldMat);
    medal.rotation.x = Math.PI / 2;
    medal.position.set(0.08 + mx, 0.62, 0.14);
    rig.add(medal);
  });

  [-0.2, 0.2].forEach((sx) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.08), goldMat);
    tab.position.set(sx, 0.79, 0);
    rig.add(tab);
  });

  // 4. Head, Hair Bun & Tilted Beret
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Hair Bun at back of head
  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), hairMat);
  hairBun.position.set(0, 0.01, -0.145);
  hairBun.castShadow = true;
  headGroup.add(hairBun);

  [-0.045, 0.045].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), hairMat);
    eye.position.set(ex, 0.02, 0.132);
    headGroup.add(eye);
  });

  // Military Beret
  const beret = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), beretMat);
  beret.scale.set(1.12, 0.55, 1.12);
  beret.position.set(-0.02, 0.115, 0);
  beret.rotation.z = 0.24;
  beret.castShadow = true;
  headGroup.add(beret);

  const beretBand = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.032, 16), bootMat);
  beretBand.position.set(0, 0.07, 0);
  headGroup.add(beretBand);

  const beretCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), goldMat);
  beretCrest.position.set(0.03, 0.125, 0.145);
  headGroup.add(beretCrest);

  // 5. Right Arm + Assault Rifle (straight down at idle; lifts to aim when shooting)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 0.74, 0.0);
  rig.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.32, 8), uniformMat);
  rUpper.position.set(-0.02, -0.15, 0);
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
  rHand.position.set(-0.02, -0.32, 0);
  rightArm.add(rHand);

  // Assault Rifle (M4 style)
  const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.08), gunMetalMat);
  rifleBody.position.set(-0.02, -0.38, 0.05);
  rifleBody.castShadow = true;
  rightArm.add(rifleBody);

  const rifleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), gunMetalMat);
  rifleBarrel.position.set(-0.02, -0.58, 0.055);
  rightArm.add(rifleBarrel);

  const rifleMag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.06, 0.11), gunMetalMat);
  rifleMag.position.set(-0.02, -0.42, 0.12);
  rifleMag.rotation.x = 0.25;
  rightArm.add(rifleMag);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.26, 6),
    new THREE.MeshBasicMaterial({ color: '#ffae2b', transparent: true, opacity: 0.95 })
  );
  muzzleFlash.rotation.x = Math.PI;
  muzzleFlash.position.set(-0.02, -0.78, 0.055);
  muzzleFlash.visible = false;
  rightArm.add(muzzleFlash);

  // 6. Left Arm (straight down at side)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 0.74, 0.0);
  rig.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.32, 8), uniformMat);
  lUpper.position.set(0.02, -0.15, 0);
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
  lHand.position.set(0.02, -0.32, 0);
  leftArm.add(lHand);

  group.userData.rig = rig;
  group.userData.rightLeg = rightLeg;
  group.userData.leftLeg = leftLeg;
  group.userData.head = headGroup;
  group.userData.rightArm = rightArm;
  group.userData.leftArm = leftArm;
  group.userData.muzzleFlash = muzzleFlash;
  group.userData.shootTimer = 0;
  return group;
}
