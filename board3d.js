import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createCamoTexture,
  createSandTexture,
  createPBRDetailMap,
  loadPolyHavenTexture
} from './textures3d.js?v=20';
import {
  preloadModels,
  disposePieceInstance,
  createGeneralKing,
  createGeneralQueen,
  createSniperBishop,
  createGrenadeKnight,
  createRocketRook,
  createSoldierPawn
} from './pieces3d.js?v=30';
import {
  createInitialState,
  cloneState,
  getLegalMoves,
  applyMove,
  isInCheck,
  isInsufficientMaterial,
  chooseAIMove
} from './chessEngine.js?v=20';
import {
  getLevelConfig,
  getRankForLevel,
  loadProgress,
  unlockNextLevel,
  addCoins,
  spendCoins,
  recordMatchStats,
  recordMatchHistory
} from './progression.js?v=24';
import { warzoneAudio } from './audioEngine.js?v=25';

const TILE_SIZE = 1.05;
const BOARD_SPAN = TILE_SIZE * 8;
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// DOM Elements
const container = document.getElementById('sceneContainer');
const statusEl = document.getElementById('hoverCoord');
const rankChipEl = document.getElementById('rankChip');
const coinCountEl = document.getElementById('coinCount');
const greetingEl = document.getElementById('commanderGreeting');
const authLinkEl = document.getElementById('authLink');

const topViewBtn = document.getElementById('topViewBtn');
const pauseBtn = document.getElementById('pauseBtn');
const whiteTimeText = document.getElementById('whiteTimeText');
const blackTimeText = document.getElementById('blackTimeText');
const whiteTimerPill = document.getElementById('whiteTimerPill');
const blackTimerPill = document.getElementById('blackTimerPill');
const settingsBtn = document.getElementById('settingsBtn');
const restartBtn = document.getElementById('restartBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const pickWhiteBtn = document.getElementById('pickWhiteBtn');
const pickBlackBtn = document.getElementById('pickBlackBtn');
const musicVolSlider = document.getElementById('musicVolSlider');
const musicVolVal = document.getElementById('musicVolVal');
const sfxVolSlider = document.getElementById('sfxVolSlider');
const sfxVolVal = document.getElementById('sfxVolVal');
const modalPauseBtn = document.getElementById('modalPauseBtn');
const modeToggleBtn = document.getElementById('modeToggleBtn');
const levelsBtn = document.getElementById('levelsBtn');
const undoBtn = document.getElementById('undoBtn');
const hintBtn = document.getElementById('hintBtn');
const hudActionsDrawer = document.getElementById('hudActionsDrawer');
const hudMenuToggleBtn = document.getElementById('hudMenuToggleBtn');
const mobileUndoBtn = document.getElementById('mobileUndoBtn');
const mobileHintBtn = document.getElementById('mobileHintBtn');
const killBannerEl = document.getElementById('killBanner');
const firstBloodStickerEl = document.getElementById('firstBloodSticker');
const eventStickerImgEl = document.getElementById('eventStickerImg');
const movesToggleBtn = document.getElementById('movesToggleBtn');
const moveDrawer = document.getElementById('moveDrawer');
const closeMovesBtn = document.getElementById('closeMovesBtn');
const moveDrawerList = document.getElementById('moveDrawerList');
const moveCountBadge = document.getElementById('moveCountBadge');
const whiteCapIcons = document.getElementById('whiteCapIcons');
const blackCapIcons = document.getElementById('blackCapIcons');
const whiteMatDiff = document.getElementById('whiteMatDiff');
const blackMatDiff = document.getElementById('blackMatDiff');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const loadingBarFill = document.getElementById('loadingBarFill');
const promoModal = document.getElementById('promoModal');
const promoGrid = document.getElementById('promoGrid');

const levelsModal = document.getElementById('levelsModal');
const closeLevelsBtn = document.getElementById('closeLevelsBtn');
const campaignSummaryEl = document.getElementById('campaignSummary');
const tierTabsEl = document.getElementById('tierTabs');
const levelsGridEl = document.getElementById('levelsGrid');

const resultModal = document.getElementById('resultModal');
const resultIconEl = document.getElementById('resultIcon');
const resultTitleEl = document.getElementById('resultTitle');
const resultDescEl = document.getElementById('resultDesc');
const rankUnlockBox = document.getElementById('rankUnlockBox');
const newRankBadgeEl = document.getElementById('newRankBadge');
const newRankTextEl = document.getElementById('newRankText');
const coinRewardBox = document.getElementById('coinRewardBox');
const coinRewardText = document.getElementById('coinRewardText');
const retryLevelBtn = document.getElementById('retryLevelBtn');
const nextLevelBtn = document.getElementById('nextLevelBtn');

// ==================== WEB AUDIO SOUND EFFECTS ====================
let musicEnabled = true;
let sfxEnabled = true;

function playSound(kind) {
  warzoneAudio.play(kind);
}

// Start tactical war drums + desert wind ambience on user gesture (retry safely until unlocked)
const AUDIO_UNLOCK_EVENTS = ['pointerup', 'click', 'keydown'];
function handleAudioUnlockGesture() {
  if (musicEnabled) {
    warzoneAudio.startAmbienceAndMusic();
  } else {
    warzoneAudio.init();
  }
  if (warzoneAudio.unlockIfNeeded()) {
    for (const evt of AUDIO_UNLOCK_EVENTS) {
      window.removeEventListener(evt, handleAudioUnlockGesture, true);
    }
  }
}
for (const evt of AUDIO_UNLOCK_EVENTS) {
  window.addEventListener(evt, handleAudioUnlockGesture, { capture: true, passive: true });
}

// ==================== THREE.JS SCENE & BATTLEFIELD ====================
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#6e553f', 0.011);

// Real Poly Haven Sunset Equirectangular Skybox + Environment Reflections
const polySkyTex = loadPolyHavenTexture('./assets/pbr/sunset_sky.jpg', true);
polySkyTex.mapping = THREE.EquirectangularReflectionMapping;
scene.background = polySkyTex;
scene.environment = polySkyTex;

const width = container.clientWidth || window.innerWidth;
const height = container.clientHeight || window.innerHeight;
const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

function getViewportLayoutMode(w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight) {
  const aspect = w / Math.max(1, h);
  if (h <= 520 && w > h) return 'mobile-landscape';
  if (w <= 820 && aspect < 1) return 'tablet-portrait';
  return 'desktop';
}

function getBoardCameraPreset(side = 'w', w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight) {
  const mode = getViewportLayoutMode(w, h);
  const aspect = w / Math.max(1, h);
  const dirZ = side === 'w' ? 1 : -1;

  if (mode === 'mobile-landscape') {
    return {
      mode,
      fov: 40,
      pos: new THREE.Vector3(0, 7.6, dirZ * 8.3),
      topPos: new THREE.Vector3(0, 10.6, dirZ * 1.5),
      target: new THREE.Vector3(0, 0.55, 0),
      minDistance: 4.0,
      maxDistance: 22
    };
  }

  if (mode === 'tablet-portrait') {
    const fitScale = Math.max(1, 0.92 / Math.max(0.45, aspect));
    return {
      mode,
      fov: 46,
      pos: new THREE.Vector3(0, 8.6 * fitScale, dirZ * 10.2 * fitScale),
      topPos: new THREE.Vector3(0, 12.8 * fitScale, dirZ * 1.8),
      target: new THREE.Vector3(0, 0.35, 0),
      minDistance: 4.8,
      maxDistance: 28
    };
  }

  // Exact desktop camera defaults
  return {
    mode,
    fov: 45,
    pos: new THREE.Vector3(0, 8.6, dirZ * 10.2),
    topPos: new THREE.Vector3(0, 12.8, 1.8),
    target: new THREE.Vector3(0, 0.2, 0),
    minDistance: 4.2,
    maxDistance: 24
  };
}

let currentCamPreset = getBoardCameraPreset('w', width, height);
let defaultCamTarget = currentCamPreset.target.clone();
const camera = new THREE.PerspectiveCamera(currentCamPreset.fov, width / height, 0.1, 160);
camera.position.copy(currentCamPreset.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(width, height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, (isCoarsePointer || currentCamPreset.mode !== 'desktop') ? 1.5 : 1.85));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.domElement.style.display = 'block';
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.06;
controls.minDistance = currentCamPreset.minDistance;
controls.maxDistance = currentCamPreset.maxDistance;
controls.zoomSpeed = 1.15;
controls.target.copy(defaultCamTarget);
controls.addEventListener('start', () => {
  desiredCamPos = null;
});

// Lighting
const hemiLight = new THREE.HemisphereLight('#d6cbb8', '#33291e', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffe4b5', 2.6);
sunLight.position.set(10, 14, 6);
sunLight.castShadow = true;
const gameShadowSize = (isCoarsePointer || currentCamPreset.mode !== 'desktop') ? 512 : 1024;
sunLight.shadow.mapSize.set(gameShadowSize, gameShadowSize);
sunLight.shadow.radius = 1.3;
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 35;
const d = 7.5;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fireLightLeft = new THREE.PointLight('#ff6b1a', 3.5, 16);
fireLightLeft.position.set(-7, 2.2, -5.5);
scene.add(fireLightLeft);

const fireLightRight = new THREE.PointLight('#ff8822', 2.8, 15);
fireLightRight.position.set(6.5, 1.8, -6.5);
scene.add(fireLightRight);

// Slab & Tiles
const slabGroup = new THREE.Group();
scene.add(slabGroup);

const texAnisotropy = (isCoarsePointer || currentCamPreset.mode !== 'desktop') ? 2 : 4;
const soilDiff = loadPolyHavenTexture('./assets/pbr/soil_diff.jpg', true, 2, 2);
const soilNor = loadPolyHavenTexture('./assets/pbr/soil_nor.jpg', false, 2, 2);
const concreteDiff = loadPolyHavenTexture('./assets/pbr/concrete_diff.jpg', true, 1, 1);
const concreteNor = loadPolyHavenTexture('./assets/pbr/concrete_nor.jpg', false, 1, 1);
const pbrDetailMap = createPBRDetailMap();
[soilDiff, soilNor, concreteDiff, concreteNor, pbrDetailMap].forEach((tx) => {
  if (tx) tx.anisotropy = texAnisotropy;
});

const slabMat = new THREE.MeshStandardMaterial({
  map: soilDiff,
  normalMap: soilNor,
  normalScale: new THREE.Vector2(1.2, 1.2),
  roughness: 0.9,
  metalness: 0.05
});
const slabWidth = BOARD_SPAN + 1.5;
const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(slabWidth, 0.72, slabWidth), slabMat);
slabMesh.position.y = -0.38;
slabMesh.receiveShadow = true;
slabMesh.castShadow = true;
slabGroup.add(slabMesh);

const rimMesh = new THREE.Mesh(
  new THREE.BoxGeometry(BOARD_SPAN + 0.22, 0.14, BOARD_SPAN + 0.22),
  new THREE.MeshStandardMaterial({ color: '#3b3329', roughness: 0.9 })
);
rimMesh.position.y = -0.04;
rimMesh.receiveShadow = true;
slabGroup.add(rimMesh);

const camoVariations = [createCamoTexture(1), createCamoTexture(2), createCamoTexture(3)];
const lightTileMat = new THREE.MeshStandardMaterial({
  map: concreteDiff,
  color: '#eadfc4',
  normalMap: concreteNor,
  normalScale: new THREE.Vector2(0.85, 0.85),
  roughnessMap: pbrDetailMap,
  roughness: 0.82,
  metalness: 0.05
});
const darkTileMats = camoVariations.map((tex) => new THREE.MeshStandardMaterial({
  map: tex,
  color: '#ffffff',
  normalMap: soilNor,
  normalScale: new THREE.Vector2(0.85, 0.85),
  roughnessMap: pbrDetailMap,
  roughness: 0.72,
  metalness: 0.14
}));

const tileMeshes = [];
const tileGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.03, 0.12, TILE_SIZE - 0.03);

for (let r = 0; r < 8; r++) {
  for (let c = 0; c < 8; c++) {
    const isLight = (r + c) % 2 === 0;
    const mat = isLight
      ? lightTileMat
      : darkTileMats[(r * 3 + c) % darkTileMats.length];

    const tile = new THREE.Mesh(tileGeo, mat);
    tile.position.set((c - 3.5) * TILE_SIZE, 0.02, (r - 3.5) * TILE_SIZE);
    tile.receiveShadow = true;
    tile.castShadow = true;
    tile.userData = { row: r, col: c, coord: FILES[c] + (8 - r) };
    slabGroup.add(tile);
    tileMeshes.push(tile);
    tileGrid[r][c] = tile;
  }
}

// Legal Move Ring Markers
const legalMarkersGroup = new THREE.Group();
slabGroup.add(legalMarkersGroup);

// Selected Square Highlight Ring
const selectedRing = new THREE.Mesh(
  new THREE.RingGeometry(0.32, 0.46, 28),
  new THREE.MeshBasicMaterial({
    color: '#facc15',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  })
);
selectedRing.rotation.x = -Math.PI / 2;
selectedRing.position.y = 0.096;
selectedRing.visible = false;
slabGroup.add(selectedRing);

// Red Check Warning Ring under the checked King
const checkRingMat = new THREE.MeshBasicMaterial({
  color: '#ff1e1e',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.92,
  depthWrite: false
});
const checkRing = new THREE.Mesh(
  new THREE.RingGeometry(0.30, 0.46, 32),
  checkRingMat
);
checkRing.rotation.x = -Math.PI / 2;
checkRing.position.y = 0.097;
checkRing.visible = false;
slabGroup.add(checkRing);

// Golden King Aura (Armory Reward)
const goldKingRing = new THREE.Mesh(
  new THREE.RingGeometry(0.34, 0.44, 32),
  new THREE.MeshBasicMaterial({
    color: '#fde047',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  })
);
goldKingRing.rotation.x = -Math.PI / 2;
goldKingRing.position.y = 0.093;
goldKingRing.visible = false;
slabGroup.add(goldKingRing);

// Hint Move Highlight Rings
const hintRingMat = new THREE.MeshBasicMaterial({
  color: '#38bdf8',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.95,
  depthWrite: false
});
const hintRingFrom = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.43, 28), hintRingMat);
hintRingFrom.rotation.x = -Math.PI / 2;
hintRingFrom.position.y = 0.098;
hintRingFrom.visible = false;
slabGroup.add(hintRingFrom);

const hintRingTo = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.43, 28), hintRingMat);
hintRingTo.rotation.x = -Math.PI / 2;
hintRingTo.position.y = 0.098;
hintRingTo.visible = false;
slabGroup.add(hintRingTo);

function clearHintRings() {
  hintRingFrom.visible = false;
  hintRingTo.visible = false;
}

function updateCheckIndicator(playCheckSound = false) {
  const inCheck = isInCheck(gameState.board, gameState.turn);
  if (!inCheck) {
    checkRing.visible = false;
    return;
  }
  const kingCode = gameState.turn + 'K';
  let found = false;
  for (let r = 0; r < 8 && !found; r++) {
    for (let c = 0; c < 8; c++) {
      if (gameState.board[r][c] === kingCode) {
        checkRing.position.set((c - 3.5) * TILE_SIZE, 0.097, (r - 3.5) * TILE_SIZE);
        checkRing.visible = true;
        found = true;
        break;
      }
    }
  }
  if (found && playCheckSound) {
    playSound('check');
    showEventSticker('assets/sticker-check.png', 1800);
  }
}

function clearLegalMarkers() {
  while (legalMarkersGroup.children.length > 0) {
    const marker = legalMarkersGroup.children[0];
    legalMarkersGroup.remove(marker);
    marker.geometry?.dispose();
    marker.material?.dispose();
  }
  selectedRing.visible = false;
}

function showLegalMarkers(moves, board, selSq = null) {
  clearLegalMarkers();
  if (selSq) {
    selectedRing.position.set((selSq.c - 3.5) * TILE_SIZE, 0.096, (selSq.r - 3.5) * TILE_SIZE);
    selectedRing.visible = true;
  }
  for (const m of moves) {
    const isCap = Boolean(board[m.toR][m.toC]) || m.enPassant;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(isCap ? 0.34 : 0.14, isCap ? 0.44 : 0.24, 24),
      new THREE.MeshBasicMaterial({
        color: isCap ? '#ef4444' : '#22c55e',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set((m.toC - 3.5) * TILE_SIZE, 0.095, (m.toR - 3.5) * TILE_SIZE);
    legalMarkersGroup.add(ring);
  }
}

// Battlefield Props (Sandbags, Barrels, Rubble, Tower, Barbed Wire)
const sandbagMat = new THREE.MeshStandardMaterial({ color: '#9c8964', roughness: 0.95 });
const concreteMat = new THREE.MeshStandardMaterial({ color: '#7a7a74', roughness: 0.9 });
const barrelMat = new THREE.MeshStandardMaterial({ color: '#465434', roughness: 0.55, metalness: 0.3 });
const metalMat = new THREE.MeshStandardMaterial({ color: '#3b3f44', roughness: 0.5, metalness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.9 });

function addSandbagStack(x, z, rotY, rows = 3) {
  const g = new THREE.Group();
  const bagGeo = new THREE.CapsuleGeometry(0.14, 0.34, 4, 8);
  for (let row = 0; row < rows; row++) {
    const count = 3 - (row % 2);
    for (let i = 0; i < count; i++) {
      const bag = new THREE.Mesh(bagGeo, sandbagMat);
      bag.rotation.z = Math.PI / 2;
      bag.scale.set(0.75, 1, 1.1);
      bag.position.set((i - (count - 1) / 2) * 0.44, 0.08 + row * 0.14, 0);
      bag.castShadow = true;
      bag.receiveShadow = true;
      g.add(bag);
    }
  }
  g.position.set(x, 0.02, z);
  g.rotation.y = rotY;
  slabGroup.add(g);
}

const edge = BOARD_SPAN / 2 + 0.42;
addSandbagStack(-edge + 0.55, -edge, 0, 3);
addSandbagStack(-edge, -edge + 0.65, Math.PI / 2, 3);
addSandbagStack(edge - 0.55, -edge, 0, 3);
addSandbagStack(edge, -edge + 0.65, Math.PI / 2, 2);
addSandbagStack(-edge + 0.55, edge, 0, 2);
addSandbagStack(edge - 0.55, edge, 0, 2);

[[-edge + 0.1, edge - 1.15], [-edge + 0.1, edge - 1.52], [-edge + 0.44, edge - 1.33]].forEach(([bx, bz]) => {
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 14), barrelMat);
  barrel.position.set(bx, 0.22, bz);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  slabGroup.add(barrel);
});

const tower = new THREE.Group();
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.35, 6), metalMat);
mast.position.y = 0.68;
mast.castShadow = true;
tower.add(mast);
const dish = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI), metalMat);
dish.position.set(0, 1.35, 0.05);
dish.rotation.x = -0.5;
tower.add(dish);
tower.position.set(edge - 0.1, 0, -edge + 0.1);
slabGroup.add(tower);

// Valley Ground & 360° Mountains (Pahad)
const groundSoilDiff = loadPolyHavenTexture('./assets/pbr/soil_diff.jpg', true, 16, 16);
const groundSoilNor = loadPolyHavenTexture('./assets/pbr/soil_nor.jpg', false, 16, 16);
const groundMesh = new THREE.Mesh(
  new THREE.CircleGeometry(65, 48),
  new THREE.MeshStandardMaterial({
    map: groundSoilDiff,
    normalMap: groundSoilNor,
    color: '#9c866e',
    roughness: 0.94
  })
);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -0.82;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

const mountainMats = [
  new THREE.MeshStandardMaterial({ color: '#473e34', normalMap: soilNor, roughness: 0.95, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#5c5042', normalMap: soilNor, roughness: 0.92, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#4b523b', normalMap: soilNor, roughness: 0.94, flatShading: true })
];
const snowMat = new THREE.MeshStandardMaterial({
  color: '#f1f5f9',
  roughness: 0.62,
  metalness: 0.05,
  flatShading: true
});

function addMountainRing(count, minR, maxR, minH, maxH, minW, maxW) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const radius = minR + Math.random() * (maxR - minR);
    const height = minH + Math.random() * (maxH - minH);
    const width = minW + Math.random() * (maxW - minW);
    const sides = 14 + (i % 5);

    const mGeo = new THREE.ConeGeometry(width, height, sides, 4);
    const mPos = mGeo.attributes.position;
    for (let v = 0; v < mPos.count; v++) {
      const vx = mPos.getX(v);
      const vy = mPos.getY(v);
      const vz = mPos.getZ(v);
      if (vy < height * 0.45) {
        const a = Math.atan2(vz, vx);
        const ridge = 1 + Math.sin(a * 3 + i) * 0.12 + Math.cos(a * 5 - i) * 0.07;
        mPos.setX(v, vx * ridge);
        mPos.setZ(v, vz * ridge);
      }
    }
    mGeo.computeVertexNormals();

    const mMesh = new THREE.Mesh(mGeo, mountainMats[i % mountainMats.length]);
    mMesh.position.set(Math.cos(angle) * radius, -0.82 + height / 2 - 0.3, Math.sin(angle) * radius);
    mMesh.rotation.y = Math.random() * Math.PI;
    mMesh.castShadow = false;
    mMesh.receiveShadow = false;

    if (height >= 4.6) {
      const snowRatio = 0.42 + Math.random() * 0.08;
      const snowH = height * snowRatio;
      const snowGeo = new THREE.ConeGeometry(width * snowRatio + 0.06, snowH, sides, 4);
      const sPos = snowGeo.attributes.position;
      for (let v = 0; v < sPos.count; v++) {
        const vx = sPos.getX(v);
        const vy = sPos.getY(v);
        const vz = sPos.getZ(v);
        const a = Math.atan2(vz, vx);
        if (vy < snowH * 0.45) {
          const ridge = 1 + Math.sin(a * 3 + i) * 0.13 + Math.cos(a * 5 - i) * 0.07;
          sPos.setX(v, vx * ridge);
          sPos.setZ(v, vz * ridge);
        }
        if (vy < -snowH * 0.2) {
          const wave = Math.sin(a * 3 + i * 1.7) * (snowH * 0.22) + Math.cos(a * 5 - i) * (snowH * 0.12);
          sPos.setY(v, vy + wave);
        }
      }
      snowGeo.computeVertexNormals();

      const snowCap = new THREE.Mesh(snowGeo, snowMat);
      snowCap.position.y = height * (0.5 - snowRatio * 0.5) + 0.03;
      snowCap.castShadow = false;
      snowCap.receiveShadow = false;
      mMesh.add(snowCap);
    }

    scene.add(mMesh);
  }
}
addMountainRing(26, 13.5, 19, 3.2, 6.2, 2.8, 4.8);
addMountainRing(32, 21, 32, 7.0, 14.5, 4.8, 8.5);

// 2 Opposite Chowkis (Player +Z & Opponent -Z)
function buildChowki(x, z, rotY, flagColor) {
  const chowki = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 2.6), slabMat);
  base.position.y = -0.64;
  base.receiveShadow = true;
  base.castShadow = true;
  chowki.add(base);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#786b56', roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#455038', roughness: 0.85 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.14), wallMat);
  backWall.position.set(0, 0.12, -0.65);
  chowki.add(backWall);

  [-0.68, 0.68].forEach((wx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.3), wallMat);
    sideWall.position.set(wx, 0.12, 0);
    chowki.add(sideWall);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.72), roofMat);
  roof.position.set(0, 0.74, 0);
  roof.rotation.x = 0.12;
  chowki.add(roof);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), metalMat);
  pole.position.set(0.75, 1.35, -0.55);
  chowki.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.25, 0.02),
    new THREE.MeshStandardMaterial({ color: flagColor, roughness: 0.7 })
  );
  flag.position.set(0.98, 1.85, -0.55);
  chowki.add(flag);

  const lantern = new THREE.PointLight('#ffb347', 1.8, 5);
  lantern.position.set(0, 0.45, 0.1);
  chowki.add(lantern);

  chowki.position.set(x, 0, z);
  chowki.rotation.y = rotY;
  scene.add(chowki);
  return flag;
}
const playerChowkiFlag = buildChowki(0, 7.3, Math.PI, '#eab308');
buildChowki(0, -7.3, 0, '#111827');

// Green Grass Patches (batched into 2 InstancedMesh objects for 2 draw calls)
const grassMatDark = new THREE.MeshStandardMaterial({ color: '#3b6e28', roughness: 0.9 });
const grassMatBright = new THREE.MeshStandardMaterial({ color: '#568c32', roughness: 0.88 });
const grassBladeGeo = new THREE.ConeGeometry(0.055, 0.34, 4);

const darkGrassMatrices = [];
const brightGrassMatrices = [];
const grassDummy = new THREE.Object3D();

for (let i = 0; i < 85; i++) {
  const angle = (i / 85) * Math.PI * 2 + Math.random() * 0.15;
  const dist = 5.4 + Math.random() * 7.0;
  const gx = Math.cos(angle) * dist;
  const gz = Math.sin(angle) * dist;
  if (Math.abs(gx) < 1.8 && Math.abs(Math.abs(gz) - 7.3) < 1.8) continue;
  for (let b = 0; b < 6; b++) {
    grassDummy.position.set(
      gx + (Math.random() - 0.5) * 0.4,
      -0.82 + 0.14,
      gz + (Math.random() - 0.5) * 0.4
    );
    grassDummy.rotation.set((Math.random() - 0.5) * 0.35, 0, (Math.random() - 0.5) * 0.35);
    grassDummy.scale.set(1, 1, 1);
    grassDummy.updateMatrix();
    if (b % 2 === 0) darkGrassMatrices.push(grassDummy.matrix.clone());
    else brightGrassMatrices.push(grassDummy.matrix.clone());
  }
}

if (darkGrassMatrices.length > 0) {
  const darkInst = new THREE.InstancedMesh(grassBladeGeo, grassMatDark, darkGrassMatrices.length);
  darkGrassMatrices.forEach((m, idx) => darkInst.setMatrixAt(idx, m));
  darkInst.instanceMatrix.needsUpdate = true;
  scene.add(darkInst);
}
if (brightGrassMatrices.length > 0) {
  const brightInst = new THREE.InstancedMesh(grassBladeGeo, grassMatBright, brightGrassMatrices.length);
  brightGrassMatrices.forEach((m, idx) => brightInst.setMatrixAt(idx, m));
  brightInst.instanceMatrix.needsUpdate = true;
  scene.add(brightInst);
}

// Embers
const emberCount = 110;
const emberGeo = new THREE.BufferGeometry();
const emberPos = new Float32Array(emberCount * 3);
for (let i = 0; i < emberCount; i++) {
  emberPos[i * 3] = (Math.random() - 0.5) * 18;
  emberPos[i * 3 + 1] = Math.random() * 7;
  emberPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
}
emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
const embers = new THREE.Points(
  emberGeo,
  new THREE.PointsMaterial({ color: '#ff9436', size: 0.08, transparent: true, opacity: 0.78 })
);
scene.add(embers);

// ==================== PIECE MANAGEMENT, MUZZLE SPARKS & ANIMATIONS ====================
function squareToWorld(row, col) {
  return new THREE.Vector3((col - 3.5) * TILE_SIZE, 0.08, (row - 3.5) * TILE_SIZE);
}

function buildPieceMesh(code) {
  const team = code[0];
  const type = code[1];
  switch (type) {
    case 'K': return createGeneralKing(team);
    case 'Q': return createGeneralQueen(team);
    case 'B': return createSniperBishop(team);
    case 'N': return createGrenadeKnight(team);
    case 'R': return createRocketRook(team);
    case 'P': return createSoldierPawn(team);
    default: return null;
  }
}

let pieceGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
let allPiecesGroup = new THREE.Group();
slabGroup.add(allPiecesGroup);

const activeWalkAnims = [];
const activeCombatAnims = [];
const activeDeathAnims = [];
const activeDebris = [];
const activeBloodPools = [];
const activeFlashes = [];
const activeSparks = [];
let cameraShake = 0;

// Shared radial muzzle-flash texture + single dynamic flash light
function createFlashTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 235, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 205, 75, 0.95)');
  grad.addColorStop(0.55, 'rgba(255, 95, 12, 0.45)');
  grad.addColorStop(1.0, 'rgba(255, 40, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

const MUZZLE_FLASH_TEX = createFlashTexture();
const gunFlashLight = new THREE.PointLight('#ffaa33', 0, 6);
scene.add(gunFlashLight);
let gunFlashTimer = 0;
let gunFlashDuration = 0.09;
let gunFlashPeak = 5.5;

function disposeObject(obj) {
  if (!obj) return;
  obj.parent?.remove(obj);
  obj.traverse?.((child) => {
    if (child.isMesh || child.isPoints || child.isLine) {
      if (!child.userData?.sharedGeometry) {
        child.geometry?.dispose();
      }
      if (!child.userData?.sharedMaterial) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m?.dispose());
        } else {
          child.material?.dispose();
        }
      }
    }
  });
}

function clearActiveAnims() {
  activeWalkAnims.length = 0;
  for (const a of activeCombatAnims) {
    disposeObject(a.proj);
    disposeObject(a.explosion);
    disposeObject(a.tracer);
    disposeObject(a.barrelFlash);
    disposeObject(a.laserBeam);
  }
  activeCombatAnims.length = 0;
  for (const d of activeDeathAnims) {
    disposePieceInstance(d.mesh);
  }
  activeDeathAnims.length = 0;

  for (const db of activeDebris) disposeObject(db.mesh);
  activeDebris.length = 0;

  for (const bp of activeBloodPools) disposeObject(bp.mesh);
  activeBloodPools.length = 0;

  for (const f of activeFlashes) {
    scene.remove(f.sprite);
    f.sprite.material.dispose();
  }
  activeFlashes.length = 0;

  for (const s of activeSparks) {
    scene.remove(s.points);
    s.points.geometry.dispose();
    s.points.material.dispose();
  }
  activeSparks.length = 0;

  gunFlashLight.intensity = 0;
  gunFlashTimer = 0;
  cameraShake = 0;
}

function getMuzzleWorldPos(attacker, fallbackPos) {
  attacker.updateMatrixWorld(true);
  const muzzle = attacker.userData.muzzleNode || attacker.getObjectByName('MuzzlePoint');
  if (muzzle) {
    attacker.userData.muzzleNode = muzzle;
    const wp = new THREE.Vector3();
    muzzle.getWorldPosition(wp);
    return wp;
  }
  return fallbackPos.clone();
}

function spawnMuzzleSpark(origin, targetPoint, isSniper = false) {
  // 1. Bright radial muzzle flash sprite right at the barrel tip
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: MUZZLE_FLASH_TEX,
      color: isSniper ? '#bae6fd' : '#ffd27d',
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 1
    })
  );
  sprite.position.copy(origin);
  sprite.scale.setScalar(isSniper ? 0.5 + Math.random() * 0.16 : 0.36 + Math.random() * 0.14);
  sprite.material.rotation = Math.random() * Math.PI * 2;
  scene.add(sprite);
  activeFlashes.push({ sprite, life: 0.09, maxLife: 0.09 });

  // 2. Shared dynamic light illuminating nearby tiles & soldiers
  gunFlashLight.position.copy(origin);
  gunFlashLight.color.set(isSniper ? '#7dd3fc' : '#ffaa33');
  gunFlashPeak = isSniper ? 7.5 : 5.5;
  gunFlashDuration = 0.09;
  gunFlashTimer = gunFlashDuration;
  gunFlashLight.intensity = gunFlashPeak;

  // 3. Directional flying spark burst
  const forward = new THREE.Vector3().subVectors(targetPoint, origin).normalize();
  const count = isSniper ? 20 : 14;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;
    velocities.push(
      forward.clone()
        .multiplyScalar((isSniper ? 4.2 : 3.0) + Math.random() * 3.5)
        .add(new THREE.Vector3(
          (Math.random() - 0.5) * 0.9,
          (Math.random() - 0.35) * 0.7,
          (Math.random() - 0.5) * 0.9
        ))
    );
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: isSniper ? '#bae6fd' : '#ffdf7e',
    size: 0.075,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 1
  });
  const points = new THREE.Points(sparkGeo, sparkMat);
  scene.add(points);
  activeSparks.push({ points, velocities, life: 0.19, maxLife: 0.19 });
}

const SHARED_DEBRIS_GEO_SMALL = new THREE.DodecahedronGeometry(0.05, 0);
const SHARED_DEBRIS_GEO_BIG = new THREE.DodecahedronGeometry(0.08, 0);
const SHARED_DEBRIS_MAT_SMOKE = new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.8 });
const SHARED_DEBRIS_MAT_FIRE = new THREE.MeshStandardMaterial({ color: '#ff7b00', roughness: 0.8 });

const SHARED_BLOOD_DROP_GEO = new THREE.SphereGeometry(1, 6, 6);
const SHARED_BLOOD_MAT_DARK = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.25, metalness: 0.1 });
const SHARED_BLOOD_MAT_BRIGHT = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.25, metalness: 0.1 });
const SHARED_BLOOD_POOL_GEO = new THREE.CircleGeometry(0.32, 18);

function spawnSmokeAndDebris(pos, count = 12, isBig = false) {
  const geo = isBig ? SHARED_DEBRIS_GEO_BIG : SHARED_DEBRIS_GEO_SMALL;
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(geo, i % 2 === 0 ? SHARED_DEBRIS_MAT_SMOKE : SHARED_DEBRIS_MAT_FIRE);
    p.userData.sharedGeometry = true;
    p.userData.sharedMaterial = true;
    p.position.set(pos.x, pos.y + 0.3, pos.z);
    slabGroup.add(p);
    activeDebris.push({
      mesh: p,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * (isBig ? 4.5 : 2.6),
        1.5 + Math.random() * (isBig ? 3.5 : 2.0),
        (Math.random() - 0.5) * (isBig ? 4.5 : 2.6)
      ),
      life: 0.65
    });
  }
}

function spawnBloodSplatter(pos) {
  // 1. Crimson blood droplet burst from chest height (shared geometry/materials)
  for (let i = 0; i < 16; i++) {
    const size = 0.024 + Math.random() * 0.026;
    const drop = new THREE.Mesh(
      SHARED_BLOOD_DROP_GEO,
      i % 3 === 0 ? SHARED_BLOOD_MAT_DARK : SHARED_BLOOD_MAT_BRIGHT
    );
    drop.scale.setScalar(size);
    drop.userData.sharedGeometry = true;
    drop.userData.sharedMaterial = true;
    drop.position.set(pos.x, pos.y + 0.62, pos.z);
    slabGroup.add(drop);
    activeDebris.push({
      mesh: drop,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 3.0,
        0.8 + Math.random() * 2.2,
        (Math.random() - 0.5) * 3.0
      ),
      life: 0.42 + Math.random() * 0.18
    });
  }

  // 2. Expanding & fading crimson blood pool on the tile (shared geometry, per-pool opacity material)
  const poolMat = new THREE.MeshBasicMaterial({
    color: '#7f1d1d',
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  const pool = new THREE.Mesh(SHARED_BLOOD_POOL_GEO, poolMat);
  pool.userData.sharedGeometry = true;
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(pos.x, 0.088, pos.z);
  pool.scale.setScalar(0.15);
  slabGroup.add(pool);
  activeBloodPools.push({ mesh: pool, elapsed: 0, maxLife: 1.5 });
}

function triggerDeathFall(targetMesh) {
  if (!targetMesh || targetMesh.userData.isDying) return;
  targetMesh.userData.isDying = true;
  targetMesh.userData.isWalking = false;

  spawnBloodSplatter(targetMesh.position);

  const { idleAction, walkAction, shootAction, deathAction } = targetMesh.userData;
  if (idleAction) idleAction.fadeOut(0.1);
  if (walkAction) walkAction.fadeOut(0.1);
  if (shootAction) shootAction.fadeOut(0.1);

  let hasClip = false;
  let removeAt = 0.85;
  if (deathAction) {
    hasClip = true;
    deathAction.setLoop(THREE.LoopOnce, 1);
    deathAction.clampWhenFinished = true;
    deathAction.reset().fadeIn(0.1).play();
    const dur = deathAction.getClip ? deathAction.getClip().duration : 1.0;
    removeAt = Math.max(0.9, dur * 0.85);
  }

  activeDeathAnims.push({
    mesh: targetMesh,
    elapsed: 0,
    removeAt,
    hasClip,
    fallDir: (Math.random() > 0.5 ? 1 : -1) * 0.2
  });
}

function queueWalk(pieceMesh, targetPos, onDone) {
  const startPos = pieceMesh.position.clone();
  const dist = startPos.distanceTo(targetPos);

  // Scale duration to distance (~0.16 s per tile, clamped cleanly between 0.26 s and 0.85 s)
  const tiles = Math.max(1, dist / TILE_SIZE);
  const duration = Math.min(0.85, Math.max(0.26, 0.14 + tiles * 0.14));

  // Match Walk clip playback speed to actual travel speed so feet don't skate
  const walkAction = pieceMesh.userData.walkAction;
  const idleAction = pieceMesh.userData.idleAction;
  const shootAction = pieceMesh.userData.shootAction;

  pieceMesh.userData.isWalking = true;
  if (shootAction) shootAction.fadeOut(0.12);

  if (walkAction) {
    // 1.15x–1.65x brisk tactical stride, looping smoothly across long diagonals/ranks
    walkAction.setLoop(THREE.LoopRepeat, Infinity);
    walkAction.timeScale = Math.min(1.65, Math.max(1.15, 1.05 + tiles * 0.12));
    if (idleAction) idleAction.fadeOut(0.12);
    walkAction.reset().fadeIn(0.12).play();
  } else {
    if (idleAction && shootAction) idleAction.reset().fadeIn(0.12).play();
    playSound('step');
  }

  activeWalkAnims.push({
    mesh: pieceMesh,
    startPos,
    targetPos: targetPos.clone(),
    elapsed: 0,
    duration,
    tiles,
    lastStepIdx: 0,
    lastWalkPhase: 0,
    onDone
  });
}

let killStreakCount = 0;
let killBannerTimer = null;
let firstBloodTimer = null;

function showEventSticker(src = 'assets/sticker-first-blood.png', durationMs = 2000) {
  if (!firstBloodStickerEl || !eventStickerImgEl) return;
  eventStickerImgEl.src = src;
  firstBloodStickerEl.classList.remove('hidden');
  clearTimeout(firstBloodTimer);
  firstBloodTimer = setTimeout(() => {
    firstBloodStickerEl.classList.add('hidden');
  }, durationMs);
}

function showKillBanner(text) {
  if (!killBannerEl) return;
  killBannerEl.textContent = text;
  killBannerEl.classList.remove('hidden');
  clearTimeout(killBannerTimer);
  killBannerTimer = setTimeout(() => {
    killBannerEl.classList.add('hidden');
  }, 1900);
}

function runCombatElimination(pieceCode, attackerMesh, victimMesh, targetPos, onComplete) {
  const type = pieceCode[1];
  if (pieceCode[0] === playerSide) {
    killStreakCount++;
    if (killStreakCount === 1) {
      showEventSticker('assets/sticker-first-blood.png', 2100);
    } else {
      const label =
        type === 'B' ? '🎯 SNIPER ELIMINATION!' :
        type === 'N' ? '💥 GRENADE BLAST!' :
        type === 'R' ? '🚀 ROCKET STRIKE!' :
        `🔥 ${killStreakCount}X KILL STREAK!`;
      showKillBanner(label);
    }
  }

  if (type === 'N') {
    // Knight Grenade Throw + Explosion + Hop
    const projGrenade = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#3f5a2e', roughness: 0.45 })
    );
    projGrenade.visible = false;
    slabGroup.add(projGrenade);

    const explosion = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#ff7b00', transparent: true, opacity: 0.95 })
    );
    explosion.position.set(targetPos.x, targetPos.y + 0.35, targetPos.z);
    explosion.visible = false;
    slabGroup.add(explosion);

    activeCombatAnims.push({
      kind: 'grenade',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      proj: projGrenade,
      explosion,
      elapsed: 0,
      exploded: false,
      shootStarted: false,
      onComplete
    });
  } else if (type === 'R') {
    // Rook Missile Launch + Big Explosion + March
    const missile = new THREE.Group();
    const mBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: '#3f5a2e', metalness: 0.6 })
    );
    mBody.rotation.x = Math.PI / 2;
    missile.add(mBody);
    const mFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.25, 8),
      new THREE.MeshBasicMaterial({ color: '#ff9900', transparent: true, opacity: 0.95 })
    );
    mFlame.rotation.x = -Math.PI / 2;
    mFlame.position.z = -0.28;
    missile.add(mFlame);
    missile.visible = false;
    slabGroup.add(missile);

    const explosion = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#ff5500', transparent: true, opacity: 0.95 })
    );
    explosion.position.set(targetPos.x, targetPos.y + 0.4, targetPos.z);
    explosion.visible = false;
    slabGroup.add(explosion);

    activeCombatAnims.push({
      kind: 'missile',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      proj: missile,
      explosion,
      elapsed: 0,
      launched: false,
      exploded: false,
      shootStarted: false,
      onComplete
    });
  } else {
    // King / Queen / Pawn / Sniper Bishop: Weapon-specific firing effects
    const isSniper = type === 'B';
    const isBurst = type === 'Q';
    const equipped = progress.equippedItems || [];
    const hasAkTracer = equipped.includes('ak-tracer');
    const hasCyanSniper = equipped.includes('sniper-cyan');
    const tracerGeo = new THREE.CylinderGeometry(
      isSniper ? 0.022 : (hasAkTracer ? 0.024 : 0.014),
      isSniper ? 0.022 : (hasAkTracer ? 0.024 : 0.014),
      isSniper ? 0.95 : 0.42,
      6
    );
    tracerGeo.rotateX(Math.PI / 2); // Align lengthwise along +Z for lookAt()
    const tracer = new THREE.Mesh(
      tracerGeo,
      new THREE.MeshBasicMaterial({ color: isSniper ? '#38bdf8' : (hasAkTracer ? '#ff4d00' : '#ffd166') })
    );
    tracer.visible = false;
    scene.add(tracer);

    let laserBeam = null;
    if (isSniper) {
      const laserGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
      laserGeo.rotateX(Math.PI / 2);
      laserBeam = new THREE.Mesh(
        laserGeo,
        new THREE.MeshBasicMaterial({ color: hasCyanSniper ? '#38bdf8' : '#ff1e1e', transparent: true, opacity: 0.88 })
      );
      laserBeam.visible = false;
      scene.add(laserBeam);
    }

    activeCombatAnims.push({
      kind: isSniper ? 'sniper' : isBurst ? 'burst' : 'pistol',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      tracer,
      barrelFlash: null,
      laserBeam,
      laserPlayed: false,
      shootStarted: false,
      lastMuzzle: null,
      burstCount: 0,
      elapsed: 0,
      fired: false,
      onComplete
    });
  }
}

// ==================== GAMEPLAY & 500-LEVEL PROGRESSION ====================
let gameState = createInitialState();
const urlParams = new URLSearchParams(window.location.search);
let gameMode = urlParams.get('mode') === 'pvp' ? 'pvp' : 'ai'; // 'ai' (500-Level Campaign) | 'pvp' (2 Players)
if (modeToggleBtn) {
  modeToggleBtn.textContent = gameMode === 'ai' ? '🤖 vs AI' : '👥 2 Players';
}
let playerSide = 'w'; // 'w' or 'b'
let isPaused = false;
let whiteSeconds = 0;
let blackSeconds = 0;
let desiredCamPos = null;
let progress = loadProgress();

function aimCameraAtSide(side) {
  const preset = getBoardCameraPreset(side);
  desiredCamPos = preset.pos.clone();
  defaultCamTarget.copy(preset.target);
}

function formatTime(totalSec) {
  const s = Math.floor(totalSec);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function updateTimersUI() {
  if (whiteTimeText) whiteTimeText.textContent = formatTime(whiteSeconds);
  if (blackTimeText) blackTimeText.textContent = formatTime(blackSeconds);
  if (whiteTimerPill) whiteTimerPill.classList.toggle('active', !gameState.gameOver && gameState.turn === 'w');
  if (blackTimerPill) blackTimerPill.classList.toggle('active', !gameState.gameOver && gameState.turn === 'b');
}
let currentLevelCfg = getLevelConfig(progress.currentLevel);
let selectedSq = null;
let legalMovesForSelected = [];
let isAnimating = false;
let aiThinking = false;
let moveHistory = [];
let capturedByWhite = [];
let capturedByBlack = [];

const CAP_ICONS = { P: '🪖', N: '💣', B: '🎯', R: '🚀', Q: '⭐', K: '👑' };
const MAT_VALS = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

function renderCapturedAndLog() {
  whiteCapIcons.textContent = capturedByWhite.length
    ? capturedByWhite.map(c => CAP_ICONS[c[1]] || c[1]).join('')
    : '—';
  blackCapIcons.textContent = capturedByBlack.length
    ? capturedByBlack.map(c => CAP_ICONS[c[1]] || c[1]).join('')
    : '—';

  const wScore = capturedByWhite.reduce((s, c) => s + (MAT_VALS[c[1]] || 0), 0);
  const bScore = capturedByBlack.reduce((s, c) => s + (MAT_VALS[c[1]] || 0), 0);
  const diff = wScore - bScore;
  whiteMatDiff.textContent = diff > 0 ? `+${diff}` : '';
  blackMatDiff.textContent = diff < 0 ? `+${-diff}` : '';

  moveCountBadge.textContent = String(moveHistory.length);
  if (moveHistory.length === 0) {
    moveDrawerList.innerHTML = '<div class="empty-moves">No moves yet.</div>';
    return;
  }
  let html = '';
  for (let i = 0; i < moveHistory.length; i += 2) {
    const num = Math.floor(i / 2) + 1;
    const wMove = moveHistory[i] ? moveHistory[i].label : '';
    const bMove = moveHistory[i + 1] ? moveHistory[i + 1].label : '';
    html += `<div class="move-entry-row"><span class="move-entry-num">${num}.</span><span>${wMove}</span><span>${bMove}</span></div>`;
  }
  moveDrawerList.innerHTML = html;
  moveDrawerList.scrollTop = moveDrawerList.scrollHeight;
}

let cachedPlayerKingCoord = null;
let activePromoHandler = null;

function refreshPlayerKingCoord() {
  const kingCode = playerSide + 'K';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (gameState.board[r][c] === kingCode) {
        cachedPlayerKingCoord = { r, c };
        return;
      }
    }
  }
  cachedPlayerKingCoord = null;
}

function syncBoardMeshesFromState() {
  while (allPiecesGroup.children.length > 0) {
    disposePieceInstance(allPiecesGroup.children[0]);
  }
  pieceGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const code = gameState.board[r][c];
      if (!code) continue;
      const mesh = buildPieceMesh(code);
      const pos = squareToWorld(r, c);
      mesh.position.copy(pos);
      mesh.rotation.y = code[0] === 'w' ? Math.PI : 0;
      mesh.userData.team = code[0];
      mesh.userData.baseScaleY = mesh.scale.y || 1;
      allPiecesGroup.add(mesh);
      pieceGrid[r][c] = mesh;
    }
  }
  refreshPlayerKingCoord();
}

function updateHUD() {
  const rank = getRankForLevel(progress.unlockedLevel);
  rankChipEl.textContent = `${rank.badge} ${rank.title}`;
  if (coinCountEl) coinCountEl.textContent = String(progress.coins ?? 0);
  let userLabel = '';
  try {
    const u = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
    if (u && u.name) {
      userLabel = `${u.name} • `;
      authLinkEl.textContent = 'Account';
    }
  } catch (_) {}

  if (gameMode === 'ai') {
    greetingEl.textContent = `${userLabel}${currentLevelCfg.title}`;
  } else {
    greetingEl.textContent = `${userLabel}2 Players (Pass & Play)`;
  }

  if (gameState.gameOver) return;
  if (isPaused) {
    statusEl.textContent = '⏸️ Game Paused — Click Resume to continue';
    return;
  }
  if (aiThinking) {
    statusEl.textContent = `Level ${currentLevelCfg.level} AI is thinking...`;
    return;
  }
  const sideLabel = gameState.turn === 'w' ? 'White' : 'Black';
  const who = gameMode === 'ai'
    ? (gameState.turn === playerSide ? `Your Turn (${sideLabel})` : `AI Turn (${sideLabel})`)
    : `${gameState.turn === 'w' ? 'Player 1' : 'Player 2'} (${sideLabel})`;
  const chk = isInCheck(gameState.board, gameState.turn) ? ' — CHECK!' : '';
  statusEl.textContent = `${who}${chk}`;
  const equipped = progress.equippedItems || [];
  if (playerChowkiFlag) {
    playerChowkiFlag.material.color.set(equipped.includes('chowki-flag') ? '#dc2626' : '#eab308');
  }
  const nightOps = equipped.includes('night-ops');
  renderer.toneMappingExposure = nightOps ? 0.82 : 1.15;
  if (scene.fog) scene.fog.color.set(nightOps ? '#090e1a' : '#261d17');
  updateTimersUI();
}

function triggerAIIfNeeded() {
  if (isPaused || gameState.gameOver || gameMode !== 'ai' || gameState.turn === playerSide) return;
  aiThinking = true;
  updateHUD();
  setTimeout(() => {
    aiThinking = false;
    if (isPaused || gameState.gameOver || gameState.turn === playerSide) return;
    const aiMove = chooseAIMove(gameState, currentLevelCfg);
    if (aiMove) executeMove(aiMove);
  }, 280);
}

function startLevel(levelNum) {
  progress.currentLevel = levelNum;
  currentLevelCfg = getLevelConfig(levelNum);
  gameState = createInitialState();
  selectedSq = null;
  legalMovesForSelected = [];
  isAnimating = false;
  aiThinking = false;
  isPaused = false;
  killStreakCount = 0;
  whiteSeconds = 0;
  blackSeconds = 0;
  const equipped = progress.equippedItems || [];
  if (playerChowkiFlag) {
    playerChowkiFlag.material.color.set(equipped.includes('chowki-flag') ? '#dc2626' : '#eab308');
  }
  const nightOps = equipped.includes('night-ops');
  renderer.toneMappingExposure = nightOps ? 0.82 : 1.15;
  if (scene.fog) scene.fog.color.set(nightOps ? '#090e1a' : '#261d17');
  updateTimersUI();
  warzoneAudio.setPaused(false);
  pauseBtn.textContent = '⏸️ Pause';
  modalPauseBtn.textContent = '⏸️ Pause Game';
  moveHistory = [];
  capturedByWhite = [];
  capturedByBlack = [];
  clearLegalMarkers();
  clearActiveAnims();
  syncBoardMeshesFromState();
  updateCheckIndicator(false);
  renderCapturedAndLog();
  resultModal.classList.add('hidden');
  promoModal.classList.add('hidden');
  if (activePromoHandler) {
    promoGrid.removeEventListener('click', activePromoHandler);
    activePromoHandler = null;
  }
  const startPreset = getBoardCameraPreset(playerSide);
  camera.fov = startPreset.fov;
  camera.updateProjectionMatrix();
  camera.position.copy(startPreset.pos);
  defaultCamTarget.copy(startPreset.target);
  controls.minDistance = startPreset.minDistance;
  controls.maxDistance = startPreset.maxDistance;
  controls.target.copy(defaultCamTarget);
  controls.update();
  updateHUD();
  triggerAIIfNeeded();
}

function checkGameEnd() {
  const moves = getLegalMoves(gameState, gameState.turn);
  const inCheck = isInCheck(gameState.board, gameState.turn);

  if (moves.length === 0) {
    gameState.gameOver = true;
    if (inCheck) {
      const whiteWon = gameState.turn === 'b';
      if (gameMode === 'ai' && whiteWon === (playerSide === 'w')) {
        const oldRank = getRankForLevel(progress.unlockedLevel);
        progress = unlockNextLevel(currentLevelCfg.level);
        progress = addCoins(10);
        progress = recordMatchStats('ai', true, 20);
        recordMatchHistory({
          mode: 'ai',
          result: 'win',
          detail: `Cleared Level ${currentLevelCfg.level}`,
          coinsEarned: 10
        });
        const newRank = getRankForLevel(progress.unlockedLevel);
        playSound('win');

        resultIconEl.innerHTML = '<img class="result-sticker-img" src="assets/sticker-victory.png" alt="Victory" />';
        resultTitleEl.textContent = `Level ${currentLevelCfg.level} Cleared!`;
        resultDescEl.textContent = currentLevelCfg.level < 500
          ? `Checkmate! Level ${currentLevelCfg.level + 1} is now unlocked!`
          : 'You conquered all 500 Levels! Supreme Field Marshal!';

        if (newRank.title !== oldRank.title) {
          rankUnlockBox.classList.remove('hidden');
          newRankBadgeEl.textContent = newRank.badge;
          newRankTextEl.textContent = `Promoted to ${newRank.title}!`;
        } else {
          rankUnlockBox.classList.add('hidden');
        }
        if (coinRewardBox && coinRewardText) {
          coinRewardBox.classList.remove('hidden');
          coinRewardText.textContent = '+10 Military Score Coins Earned!';
        }
        nextLevelBtn.style.display = currentLevelCfg.level < 500 ? 'inline-block' : 'none';
        resultModal.classList.remove('hidden');
      } else {
        const winner = whiteWon ? 'White' : 'Black';
        const isVictory = gameMode === 'pvp' || whiteWon === (playerSide === 'w');
        resultIconEl.innerHTML = isVictory
          ? '<img class="result-sticker-img" src="assets/sticker-victory.png" alt="Victory" />'
          : '<img class="result-sticker-img" src="assets/sticker-defeat.png" alt="Defeat" />';
        resultTitleEl.textContent = whiteWon ? 'Victory!' : 'Mission Failed';
        resultDescEl.textContent = `Checkmate! ${winner} wins.`;
        rankUnlockBox.classList.add('hidden');
        if (gameMode === 'pvp') {
          progress = addCoins(1);
          progress = recordMatchStats('pvp', true, 5);
          recordMatchHistory({
            mode: 'pvp',
            result: 'win',
            detail: `${winner} won 2-Player match`,
            coinsEarned: 1
          });
          if (coinRewardBox && coinRewardText) {
            coinRewardBox.classList.remove('hidden');
            coinRewardText.textContent = '+1 Military Score Coin Earned!';
          }
        } else if (coinRewardBox) {
          coinRewardBox.classList.add('hidden');
        }
        nextLevelBtn.style.display = 'none';
        resultModal.classList.remove('hidden');
      }
      statusEl.textContent = `Checkmate! ${gameState.turn === 'b' ? 'White' : 'Black'} wins!`;
    } else {
      gameState.gameOver = true;
      resultIconEl.innerHTML = '<img class="result-sticker-img" src="assets/sticker-draw.png" alt="Match Draw" />';
      resultTitleEl.textContent = 'Stalemate';
      resultDescEl.textContent = 'Draw — No legal moves remaining.';
      rankUnlockBox.classList.add('hidden');
      if (coinRewardBox) coinRewardBox.classList.add('hidden');
      nextLevelBtn.style.display = 'none';
      resultModal.classList.remove('hidden');
    }
    updateHUD();
    return true;
  }

  if (gameState.halfMoveClock >= 100 || isInsufficientMaterial(gameState.board)) {
    gameState.gameOver = true;
    resultIconEl.innerHTML = '<img class="result-sticker-img" src="assets/sticker-draw.png" alt="Match Draw" />';
    resultTitleEl.textContent = 'Draw';
    resultDescEl.textContent = 'Insufficient material or 50-move draw.';
    rankUnlockBox.classList.add('hidden');
    nextLevelBtn.style.display = 'none';
    resultModal.classList.remove('hidden');
    return true;
  }
  return false;
}

function executeMove(move) {
  const pieceCode = gameState.board[move.fromR][move.fromC];
  const snapshot = cloneState(gameState);
  const capWBefore = capturedByWhite.slice();
  const capBBefore = capturedByBlack.slice();
  const { next, captured, capCoords, rookMove } = applyMove(gameState, move);

  const fromStr = FILES[move.fromC] + (8 - move.fromR);
  const toStr = FILES[move.toC] + (8 - move.toR);
  const pTag = pieceCode[1] === 'P' ? '' : pieceCode[1];
  const label = move.castle === 'K' ? 'O-O' : move.castle === 'Q' ? 'O-O-O' : `${pTag}${fromStr}${captured ? 'x' : '→'}${toStr}`;

  if (captured) {
    if (pieceCode[0] === 'w') capturedByWhite.push(captured);
    else capturedByBlack.push(captured);
  }
  moveHistory.push({ label, snapshot, capWBefore, capBBefore });
  renderCapturedAndLog();

  const attackerMesh = pieceGrid[move.fromR][move.fromC];
  const victimMesh = capCoords ? pieceGrid[capCoords.r][capCoords.c] : null;
  const targetPos = squareToWorld(move.toR, move.toC);

  pieceGrid[move.fromR][move.fromC] = null;
  if (capCoords) pieceGrid[capCoords.r][capCoords.c] = null;

  // Handle promotion mesh swap
  let finalMesh = attackerMesh;
  if (move.promo) {
    finalMesh = buildPieceMesh(pieceCode[0] + move.promo);
    finalMesh.position.copy(attackerMesh.position);
    finalMesh.rotation.y = attackerMesh.rotation.y;
    finalMesh.userData.team = pieceCode[0];
    finalMesh.userData.baseScaleY = finalMesh.scale.y || 1;
    disposePieceInstance(attackerMesh);
    allPiecesGroup.add(finalMesh);
  }
  pieceGrid[move.toR][move.toC] = finalMesh;

  // Handle castling rook hop
  if (rookMove) {
    const rookMesh = pieceGrid[rookMove.fromR][rookMove.fromC];
    pieceGrid[rookMove.fromR][rookMove.fromC] = null;
    pieceGrid[rookMove.toR][rookMove.toC] = rookMesh;
    if (rookMesh) queueWalk(rookMesh, squareToWorld(rookMove.toR, rookMove.toC));
    showEventSticker('assets/sticker-castling.png', 2000);
  } else if (move.enPassant) {
    showEventSticker('assets/sticker-en-passant.png', 2000);
  }

  gameState = next;
  refreshPlayerKingCoord();
  selectedSq = null;
  legalMovesForSelected = [];
  clearLegalMarkers();
  clearHintRings();
  isAnimating = true;

  const finishTurn = () => {
    isAnimating = false;
    updateCheckIndicator(true);
    updateHUD();
    if (!checkGameEnd()) {
      if (gameMode === 'pvp') {
        aimCameraAtSide(gameState.turn);
      } else {
        triggerAIIfNeeded();
      }
    }
  };

  if (captured && victimMesh) {
    runCombatElimination(pieceCode, finalMesh, victimMesh, targetPos, finishTurn);
  } else {
    queueWalk(finalMesh, targetPos, finishTurn);
  }
}

// ==================== RAYCASTING (CLICK / TAP PIECE OR SQUARE) ====================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const activePointers = new Map();
let primaryPointerId = null;
let multiTouchGesture = false;

function setHudMenuOpen(open) {
  if (!hudActionsDrawer || !hudMenuToggleBtn) return;
  hudActionsDrawer.classList.toggle('open', open);
  hudMenuToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

if (hudMenuToggleBtn && hudActionsDrawer) {
  hudMenuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setHudMenuOpen(!hudActionsDrawer.classList.contains('open'));
  });
  hudActionsDrawer.addEventListener('click', (e) => {
    if (e.target.closest('button, a')) {
      setHudMenuOpen(false);
    }
  });
}
if (mobileUndoBtn && undoBtn) {
  mobileUndoBtn.addEventListener('click', () => undoBtn.click());
}
if (mobileHintBtn && hintBtn) {
  mobileHintBtn.addEventListener('click', () => hintBtn.click());
}

window.addEventListener('pointerdown', () => {
  if (Math.min(window.innerWidth, window.innerHeight) <= 560 && screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}, { once: true });

document.addEventListener('pointerdown', (e) => {
  if (!hudActionsDrawer || !hudActionsDrawer.classList.contains('open')) return;
  if (hudActionsDrawer.contains(e.target) || (hudMenuToggleBtn && hudMenuToggleBtn.contains(e.target))) return;
  setHudMenuOpen(false);
});

function resolveTappedSquare(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  // 1. Raycast live 3D soldier meshes first so tapping head/torso/weapon selects that soldier's square
  const pieceHits = raycaster.intersectObjects(allPiecesGroup.children, true);
  for (const hit of pieceHits) {
    let root = hit.object;
    while (root && root.parent !== allPiecesGroup) {
      root = root.parent;
    }
    if (!root || root.userData.isDying) continue;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (pieceGrid[r][c] === root) {
          return { row: r, col: c };
        }
      }
    }
  }

  // 2. Fallback to board tile intersection for empty squares
  const tileHits = raycaster.intersectObjects(tileMeshes, false);
  if (tileHits.length === 0) return null;
  const { row, col } = tileHits[0].object.userData;
  return { row, col };
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  setHudMenuOpen(false);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 1 && !multiTouchGesture) {
    primaryPointerId = e.pointerId;
  } else {
    multiTouchGesture = true;
    primaryPointerId = null;
  }
});

renderer.domElement.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  if (e.pointerId === primaryPointerId) primaryPointerId = null;
  if (activePointers.size === 0) multiTouchGesture = false;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const start = activePointers.get(e.pointerId);
  activePointers.delete(e.pointerId);
  const wasMulti = multiTouchGesture || activePointers.size > 0;
  if (activePointers.size === 0) multiTouchGesture = false;

  if (wasMulti || e.pointerId !== primaryPointerId || !start) return;
  primaryPointerId = null;

  const tapThreshold = (e.pointerType === 'touch' || isCoarsePointer) ? 14 : 8;
  if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > tapThreshold) return;
  if (isPaused || gameState.gameOver || isAnimating || aiThinking) return;
  if (gameMode === 'ai' && gameState.turn !== playerSide) return;

  const tapped = resolveTappedSquare(e.clientX, e.clientY);
  if (!tapped) return;
  const { row, col } = tapped;

  if (selectedSq) {
    const match = legalMovesForSelected.find(m => m.toR === row && m.toC === col);
    if (match) {
      if (match.promo) {
        if (activePromoHandler) {
          promoGrid.removeEventListener('click', activePromoHandler);
        }
        promoModal.classList.remove('hidden');
        activePromoHandler = (ev) => {
          const btn = ev.target.closest('button[data-promo]');
          if (!btn) return;
          promoModal.classList.add('hidden');
          promoGrid.removeEventListener('click', activePromoHandler);
          activePromoHandler = null;
          executeMove({ ...match, promo: btn.dataset.promo });
        };
        promoGrid.addEventListener('click', activePromoHandler);
        return;
      }
      executeMove(match);
      return;
    }
  }

  const clickedCode = gameState.board[row][col];
  if (clickedCode && clickedCode[0] === gameState.turn) {
    selectedSq = { r: row, c: col };
    legalMovesForSelected = getLegalMoves(gameState, gameState.turn).filter(
      m => m.fromR === row && m.fromC === col
    );
    showLegalMarkers(legalMovesForSelected, gameState.board, selectedSq);
    statusEl.textContent = `Selected ${FILES[col].toUpperCase()}${8 - row} — Choose target square`;
  } else {
    selectedSq = null;
    legalMovesForSelected = [];
    clearLegalMarkers();
    updateHUD();
  }
});

// ==================== 500-LEVEL MODAL UI ====================
let activeTierStart = 1;

function renderLevelsModal() {
  const rank = getRankForLevel(progress.unlockedLevel);
  campaignSummaryEl.textContent = `Unlocked: ${progress.unlockedLevel} / 500 • Rank: ${rank.badge} ${rank.title} • Coins: ${progress.coins ?? 0}`;

  tierTabsEl.innerHTML = '';
  for (let s = 1; s <= 500; s += 50) {
    const e = Math.min(500, s + 49);
    const tab = document.createElement('button');
    tab.className = `tier-tab ${activeTierStart === s ? 'active' : ''}`;
    tab.textContent = `${s}–${e}`;
    tab.addEventListener('click', () => {
      activeTierStart = s;
      renderLevelsModal();
    });
    tierTabsEl.appendChild(tab);
  }

  levelsGridEl.innerHTML = '';
  const end = Math.min(500, activeTierStart + 49);
  for (let lvl = activeTierStart; lvl <= end; lvl++) {
    const unlocked = lvl <= progress.unlockedLevel;
    const rnk = getRankForLevel(lvl);
    const btn = document.createElement('button');
    btn.className = `level-tile ${unlocked ? '' : 'locked'} ${lvl === currentLevelCfg.level ? 'current' : ''}`;
    btn.disabled = !unlocked;
    btn.innerHTML = `<span class="lvl-num">${unlocked ? '' : '🔒 '}L${lvl}</span><span class="lvl-rank">${rnk.badge} ${rnk.title}</span>`;
    if (unlocked) {
      btn.addEventListener('click', () => {
        gameMode = 'ai';
        modeToggleBtn.textContent = '🤖 vs AI';
        levelsModal.classList.add('hidden');
        startLevel(lvl);
      });
    }
    levelsGridEl.appendChild(btn);
  }
}

// HUD Button Events
levelsBtn.addEventListener('click', () => {
  activeTierStart = Math.floor((currentLevelCfg.level - 1) / 50) * 50 + 1;
  renderLevelsModal();
  levelsModal.classList.remove('hidden');
});
closeLevelsBtn.addEventListener('click', () => levelsModal.classList.add('hidden'));

modeToggleBtn.addEventListener('click', () => {
  if (isAnimating || aiThinking) return;
  gameMode = gameMode === 'ai' ? 'pvp' : 'ai';
  modeToggleBtn.textContent = gameMode === 'ai' ? '🤖 vs AI' : '👥 2 Players';
  selectedSq = null;
  legalMovesForSelected = [];
  clearLegalMarkers();
  updateHUD();
  if (gameMode === 'pvp') {
    aimCameraAtSide(gameState.turn);
  } else {
    aimCameraAtSide(playerSide);
    triggerAIIfNeeded();
  }
});

restartBtn.addEventListener('click', () => startLevel(currentLevelCfg.level));

undoBtn.addEventListener('click', () => {
  if (isPaused || isAnimating || aiThinking || moveHistory.length === 0) return;
  let steps = 1;
  if (gameMode === 'ai' && gameState.turn === playerSide && moveHistory.length >= 2) {
    steps = 2;
  }
  const idx = moveHistory.length - steps;
  if (idx < 0) return;
  const entry = moveHistory[idx];
  gameState = cloneState(entry.snapshot);
  capturedByWhite = entry.capWBefore.slice();
  capturedByBlack = entry.capBBefore.slice();
  moveHistory = moveHistory.slice(0, idx);
  selectedSq = null;
  legalMovesForSelected = [];
  clearLegalMarkers();
  clearActiveAnims();
  syncBoardMeshesFromState();
  updateCheckIndicator(false);
  renderCapturedAndLog();
  resultModal.classList.add('hidden');
  promoModal.classList.add('hidden');
  if (activePromoHandler) {
    promoGrid.removeEventListener('click', activePromoHandler);
    activePromoHandler = null;
  }
  if (gameMode === 'pvp') {
    aimCameraAtSide(gameState.turn);
  }
  updateHUD();
});

if (hintBtn) {
  hintBtn.addEventListener('click', () => {
    if (isPaused || isAnimating || aiThinking || gameState.gameOver) return;
    if (gameMode === 'ai' && gameState.turn !== playerSide) return;
    const res = spendCoins(5);
    if (!res.ok) {
      statusEl.textContent = '⚠️ Need 5 Coins for Hint! Win matches to earn Coins.';
      return;
    }
    progress = res.prog;
    updateHUD();
    const best = chooseAIMove(gameState, { aiDepth: 2, blunderChance: 0 });
    if (best) {
      hintRingFrom.position.set((best.fromC - 3.5) * TILE_SIZE, 0.098, (best.fromR - 3.5) * TILE_SIZE);
      hintRingTo.position.set((best.toC - 3.5) * TILE_SIZE, 0.098, (best.toR - 3.5) * TILE_SIZE);
      hintRingFrom.visible = true;
      hintRingTo.visible = true;
      statusEl.textContent = '💡 Hint active (Blue Rings) — -5 Coins';
    }
  });
}

movesToggleBtn.addEventListener('click', () => {
  if (!isPaused) {
    isPaused = true;
    warzoneAudio.setPaused(true);
    pauseBtn.textContent = '▶️ Resume';
    modalPauseBtn.textContent = '▶️ Resume Game';
    updateHUD();
  }
  moveDrawer.classList.remove('hidden');
});

closeMovesBtn.addEventListener('click', () => {
  moveDrawer.classList.add('hidden');
  if (isPaused) {
    isPaused = false;
    warzoneAudio.setPaused(false);
    pauseBtn.textContent = '⏸️ Pause';
    modalPauseBtn.textContent = '⏸️ Pause Game';
    updateHUD();
    triggerAIIfNeeded();
  }
});

function togglePause() {
  isPaused = !isPaused;
  warzoneAudio.setPaused(isPaused);
  pauseBtn.textContent = isPaused ? '▶️ Resume' : '⏸️ Pause';
  modalPauseBtn.textContent = isPaused ? '▶️ Resume Game' : '⏸️ Pause Game';
  updateHUD();
  if (!isPaused) triggerAIIfNeeded();
}

pauseBtn.addEventListener('click', togglePause);
modalPauseBtn.addEventListener('click', togglePause);

settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
saveSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

pickWhiteBtn.addEventListener('click', () => {
  if (playerSide === 'w') return;
  playerSide = 'w';
  pickWhiteBtn.classList.add('accent-btn');
  pickBlackBtn.classList.remove('accent-btn');
  settingsModal.classList.add('hidden');
  startLevel(currentLevelCfg.level);
});

pickBlackBtn.addEventListener('click', () => {
  if (playerSide === 'b') return;
  playerSide = 'b';
  pickBlackBtn.classList.add('accent-btn');
  pickWhiteBtn.classList.remove('accent-btn');
  settingsModal.classList.add('hidden');
  startLevel(currentLevelCfg.level);
});

musicVolSlider.addEventListener('input', () => {
  const pct = parseInt(musicVolSlider.value, 10);
  musicVolVal.textContent = `${pct}%`;
  warzoneAudio.setMusicVolume(pct / 100);
});

sfxVolSlider.addEventListener('input', () => {
  const pct = parseInt(sfxVolSlider.value, 10);
  sfxVolVal.textContent = `${pct}%`;
  warzoneAudio.setSfxVolume(pct / 100);
});
retryLevelBtn.addEventListener('click', () => startLevel(currentLevelCfg.level));
nextLevelBtn.addEventListener('click', () => startLevel(Math.min(500, currentLevelCfg.level + 1)));

topViewBtn.addEventListener('click', () => {
  const activeSide = gameMode === 'pvp' ? gameState.turn : playerSide;
  const preset = getBoardCameraPreset(activeSide);
  desiredCamPos = null;
  camera.position.copy(preset.topPos);
  defaultCamTarget.set(0, 0, 0);
  controls.target.copy(defaultCamTarget);
  controls.update();
});

let lastLayoutMode = currentCamPreset.mode;
let lastLayoutAspect = width / Math.max(1, height);
function handleViewportResize() {
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  const aspect = w / Math.max(1, h);
  const activeSide = gameMode === 'pvp' ? gameState.turn : playerSide;
  const preset = getBoardCameraPreset(activeSide, w, h);

  camera.fov = preset.fov;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;

  const modeChanged = preset.mode !== lastLayoutMode;
  const portraitAspectChanged = preset.mode === 'tablet-portrait' && Math.abs(aspect - lastLayoutAspect) > 0.08;
  if (modeChanged || portraitAspectChanged) {
    lastLayoutMode = preset.mode;
    lastLayoutAspect = aspect;
    if (modeChanged) setHudMenuOpen(false);
    desiredCamPos = null;
    camera.position.copy(preset.pos);
    defaultCamTarget.copy(preset.target);
    controls.target.copy(defaultCamTarget);
    controls.update();
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, (isCoarsePointer || preset.mode !== 'desktop') ? 1.5 : 1.85));
  renderer.setSize(w, h);
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));

// ==================== MAIN ANIMATION LOOP ====================
const clock = new THREE.Clock();
let renderFrame = 0;
let lastShownWhiteSec = -1;
let lastShownBlackSec = -1;

let isPageHidden = document.hidden;
let isContextLost = false;
let gameRafId = null;
let wasShaking = false;

function animate() {
  gameRafId = requestAnimationFrame(animate);
  if (isPageHidden || isContextLost) return;
  renderFrame++;
  const rawDt = clock.getDelta();
  const dt = isPaused ? 0 : Math.min(0.05, rawDt);
  const t = clock.elapsedTime;

  if (!isPaused && !gameState.gameOver && dt > 0) {
    if (gameState.turn === 'w') whiteSeconds += dt;
    else blackSeconds += dt;
    const wSec = Math.floor(whiteSeconds);
    const bSec = Math.floor(blackSeconds);
    if (wSec !== lastShownWhiteSec || bSec !== lastShownBlackSec) {
      lastShownWhiteSec = wSec;
      lastShownBlackSec = bSec;
      updateTimersUI();
    }
  }

  if (desiredCamPos) {
    camera.position.lerp(desiredCamPos, 0.08);
    controls.target.lerp(defaultCamTarget, 0.12);
    if (camera.position.distanceTo(desiredCamPos) < 0.08) {
      camera.position.copy(desiredCamPos);
      controls.target.copy(defaultCamTarget);
      desiredCamPos = null;
    }
  }

  fireLightLeft.intensity = 3.2 + Math.sin(t * 9) * 0.6;
  fireLightRight.intensity = 2.6 + Math.cos(t * 8) * 0.5;

  if (!isPaused) {
    const posAttr = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      let y = posAttr.getY(i) + 0.015;
      if (y > 7) y = 0;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  // Idle breathing, skeletal mixer (60fps for active pieces, staggered 20fps for idle) & head scan
  const activeCombatSet = new Set();
  for (let i = 0; i < activeCombatAnims.length; i++) {
    const a = activeCombatAnims[i];
    if (a.attacker) activeCombatSet.add(a.attacker);
    if (a.victim) activeCombatSet.add(a.victim);
  }

  allPiecesGroup.children.forEach((piece, idx) => {
    if (piece.userData.mixer) {
      const isBusy = piece.userData.isWalking || piece.userData.isDying || activeCombatSet.has(piece);
      if (isBusy) {
        const acc = piece.userData.idleDtAccum || 0;
        piece.userData.idleDtAccum = 0;
        piece.userData.mixer.update(dt + acc);
      } else {
        piece.userData.idleDtAccum = (piece.userData.idleDtAccum || 0) + dt;
        if ((renderFrame + idx) % 3 === 0) {
          piece.userData.mixer.update(piece.userData.idleDtAccum);
          piece.userData.idleDtAccum = 0;
        }
      }
    } else if (!piece.userData.rig && !piece.userData.isDying) {
      const baseY = piece.userData.baseScaleY || 1;
      piece.scale.y = baseY * (1 + Math.sin(t * 2.4 + idx * 0.7) * 0.012);
    }
    if (piece.userData.isDying) return;
    if (piece.userData.rig) {
      piece.userData.rig.position.y = 0.08 + Math.sin(t * 2.2 + idx) * 0.008;
    }
    if (piece.userData.head) {
      piece.userData.head.rotation.y = Math.sin(t * 0.8 + idx) * 0.1;
    }
  });

  // Walking / Marching Animation (distance-scaled stride + clip-synced footsteps)
  for (let i = activeWalkAnims.length - 1; i >= 0; i--) {
    const w = activeWalkAnims[i];
    w.elapsed += dt;
    const p = Math.min(1, w.elapsed / w.duration);

    const totalSteps = Math.max(2, Math.round(w.tiles * 2));
    const walkAction = w.mesh.userData.walkAction;
    if (walkAction) {
      // Sync footstep SFX directly to the Walk clip's 2 boot-strike phases (0.15 & 0.65)
      const clipDur = walkAction.getClip ? walkAction.getClip().duration || 1.0 : 1.0;
      const phase = (walkAction.time % clipDur) / clipDur;
      const prev = w.lastWalkPhase ?? 0;
      const wrapped = phase < prev;
      const hit1 = (!wrapped && prev < 0.15 && phase >= 0.15) || (wrapped && (prev < 0.15 || phase >= 0.15));
      const hit2 = (!wrapped && prev < 0.65 && phase >= 0.65) || (wrapped && (prev < 0.65 || phase >= 0.65));
      if ((hit1 || hit2) && p < 0.96) {
        playSound('step');
      }
      w.lastWalkPhase = phase;
    } else {
      const stepIdx = Math.floor(p * totalSteps);
      if (stepIdx > w.lastStepIdx && p < 0.96) {
        w.lastStepIdx = stepIdx;
        playSound('step');
      }
    }

    const dx = w.targetPos.x - w.startPos.x;
    const dz = w.targetPos.z - w.startPos.z;
    if (Math.hypot(dx, dz) > 0.01) {
      w.mesh.rotation.y = Math.atan2(dx, dz);
    }

    // Ease slightly in and out so long runs don't stop abruptly
    const eased = p < 0.5
      ? 2 * p * p
      : 1 - Math.pow(-2 * p + 2, 2) / 2;

    w.mesh.position.lerpVectors(w.startPos, w.targetPos, eased);

    const swing = Math.sin(p * Math.PI * totalSteps);
    if (w.mesh.userData.leftLeg) w.mesh.userData.leftLeg.rotation.x = swing * 0.55;
    if (w.mesh.userData.rightLeg) w.mesh.userData.rightLeg.rotation.x = -swing * 0.55;
    if (w.mesh.userData.leftArm) w.mesh.userData.leftArm.rotation.x = -swing * 0.35;
    if (w.mesh.userData.rightArm) w.mesh.userData.rightArm.rotation.x = swing * 0.35;

    // Gentle bounce for embedded Walk clips, stronger hop for static fallback pieces
    w.mesh.position.y = w.startPos.y + Math.abs(swing) * (w.mesh.userData.walkAction ? 0.025 : 0.14);
    if (!w.mesh.userData.walkAction) {
      w.mesh.rotation.x = Math.sin(p * Math.PI) * 0.14;
      w.mesh.rotation.z = swing * 0.09;
    }

    if (p >= 1) {
      w.mesh.position.copy(w.targetPos);
      w.mesh.rotation.set(0, w.mesh.userData.team === 'w' ? Math.PI : 0, 0);
      w.mesh.userData.isWalking = false;
      if (w.mesh.userData.walkAction && w.mesh.userData.idleAction) {
        w.mesh.userData.walkAction.timeScale = 1.0;
        w.mesh.userData.walkAction.fadeOut(0.18);
        w.mesh.userData.idleAction.reset().fadeIn(0.18).play();
      }
      if (w.mesh.userData.leftLeg) w.mesh.userData.leftLeg.rotation.x = 0;
      if (w.mesh.userData.rightLeg) w.mesh.userData.rightLeg.rotation.x = 0;
      if (w.mesh.userData.leftArm) w.mesh.userData.leftArm.rotation.x = 0;
      if (w.mesh.userData.rightArm) w.mesh.userData.rightArm.rotation.x = 0;
      if (w.onDone) w.onDone();
      activeWalkAnims.splice(i, 1);
    }
  }
  // Combat Elimination Animations
  for (let i = activeCombatAnims.length - 1; i >= 0; i--) {
    const a = activeCombatAnims[i];
    a.elapsed += dt;
    const e = a.elapsed;
    const dx = a.targetPos.x - a.startPos.x;
    const dz = a.targetPos.z - a.startPos.z;
    a.attacker.rotation.y = Math.atan2(dx, dz);

    if (a.kind === 'pistol' || a.kind === 'sniper' || a.kind === 'burst') {
      const dirVec = new THREE.Vector3().subVectors(a.targetPos, a.startPos).normalize();
      const fallbackMuzzle = new THREE.Vector3(
        a.startPos.x + dirVec.x * 0.42,
        a.startPos.y + 0.78,
        a.startPos.z + dirVec.z * 0.42
      );
      const hitPoint = new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.62, a.targetPos.z);

      const aimEnd = a.kind === 'sniper' ? 0.4 : 0.25;
      const shootClip = a.attacker.userData.shootAction;
      const rawClipDur = shootClip && shootClip.getClip ? shootClip.getClip().duration : 0.48;
      const shotHold = shootClip ? Math.min(0.9, Math.max(0.46, rawClipDur)) : 0.34;

      // Start embedded Shoot animation slightly before aimEnd so recoil hits right on shot frame
      if (!a.shootStarted && shootClip && e >= Math.max(0, aimEnd - 0.04)) {
        a.shootStarted = true;
        if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.06);
        shootClip.setLoop(THREE.LoopOnce, 1);
        shootClip.clampWhenFinished = false;
        shootClip.reset().fadeIn(0.05).play();
      }

      if (e < aimEnd) {
        const aimP = e / aimEnd;
        if (!shootClip) {
          a.attacker.rotation.x = aimP * 0.08;
          if (a.attacker.userData.rightArm) {
            a.attacker.userData.rightArm.rotation.x = (-Math.PI / 2) * aimP;
          }
        }
        // Sniper Red Laser Sight locking onto target before shot
        if (a.kind === 'sniper' && a.laserBeam) {
          if (!a.laserPlayed) {
            a.laserPlayed = true;
            playSound('laser');
          }
          const muzzleOrigin = getMuzzleWorldPos(a.attacker, fallbackMuzzle);
          a.laserBeam.visible = true;
          const dist = muzzleOrigin.distanceTo(hitPoint);
          a.laserBeam.scale.set(1, 1, dist);
          a.laserBeam.position.lerpVectors(muzzleOrigin, hitPoint, 0.5);
          a.laserBeam.lookAt(hitPoint);
        }
      } else if (a.kind === 'burst' && e < aimEnd + 0.85) {
        // Queen AK-47: Full-auto spray of 10 rapid bullets with barrel-tip sparks!
        const muzzleOrigin = getMuzzleWorldPos(a.attacker, fallbackMuzzle);
        const burstIdx = Math.floor((e - aimEnd) / 0.085);
        if (burstIdx >= a.burstCount && a.burstCount < 10) {
          a.burstCount++;
          playSound('ak47');
          spawnMuzzleSpark(muzzleOrigin, hitPoint, false);
          cameraShake = 0.065;
          spawnSmokeAndDebris(a.targetPos, 3, false);
          if (a.burstCount === 8) triggerDeathFall(a.victim);
        }
        const subP = ((e - aimEnd) % 0.085) / 0.085;
        a.tracer.visible = true;
        const spreadHit = new THREE.Vector3(
          hitPoint.x + (Math.random() - 0.5) * 0.18,
          hitPoint.y + (Math.random() - 0.5) * 0.15,
          hitPoint.z + (Math.random() - 0.5) * 0.18
        );
        a.tracer.position.lerpVectors(muzzleOrigin, spreadHit, subP);
        a.tracer.lookAt(spreadHit);
        if (!shootClip) {
          a.attacker.rotation.x = -Math.sin(subP * Math.PI) * 0.18;
        }
      } else if (a.kind !== 'burst' && e < aimEnd + shotHold) {
        if (a.laserBeam) a.laserBeam.visible = false;
        if (!a.fired) {
          a.fired = true;
          a.lastMuzzle = getMuzzleWorldPos(a.attacker, fallbackMuzzle);
          playSound(a.kind);
          spawnMuzzleSpark(a.lastMuzzle, hitPoint, a.kind === 'sniper');
          cameraShake = a.kind === 'sniper' ? 0.11 : 0.06;
          if (a.attacker.userData.muzzleFlash) a.attacker.userData.muzzleFlash.visible = true;
          spawnSmokeAndDebris(a.targetPos, a.kind === 'sniper' ? 12 : 8, false);
          triggerDeathFall(a.victim);
        }
        const muzzleOrigin = a.lastMuzzle || fallbackMuzzle;
        const tp = (e - aimEnd) / shotHold;
        if (tp >= 0.25 && a.attacker.userData.muzzleFlash) {
          a.attacker.userData.muzzleFlash.visible = false;
        }
        const travelP = tp * 1.8;
        if (travelP < 1) {
          a.tracer.visible = true;
          a.tracer.position.lerpVectors(muzzleOrigin, hitPoint, travelP);
          a.tracer.lookAt(hitPoint);
        } else {
          a.tracer.visible = false;
        }
        if (!shootClip) {
          a.attacker.rotation.x = -Math.sin(Math.min(1, tp * 1.4) * Math.PI) * (a.kind === 'sniper' ? 0.26 : 0.2);
          if (a.attacker.userData.rightArm) {
            a.attacker.userData.rightArm.rotation.x = -Math.PI / 2 + Math.sin(Math.min(1, tp * 1.4) * Math.PI) * 0.22;
          }
        }
      } else {
        a.attacker.rotation.x = 0;
        if (a.attacker.userData.muzzleFlash) a.attacker.userData.muzzleFlash.visible = false;
        if (a.attacker.userData.rightArm) a.attacker.userData.rightArm.rotation.x = 0;
        disposeObject(a.laserBeam);
        disposeObject(a.tracer);
        disposeObject(a.barrelFlash);
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'grenade') {
      const shootClip = a.attacker.userData.shootAction;
      if (!a.shootStarted && shootClip) {
        a.shootStarted = true;
        if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.08);
        shootClip.setLoop(THREE.LoopOnce, 1);
        shootClip.clampWhenFinished = false;
        shootClip.reset().fadeIn(0.06).play();
      }
      if (e < 0.3) {
        const wp = e / 0.3;
        if (!shootClip) a.attacker.rotation.x = -0.22 * wp;
        if (a.attacker.userData.throwArm) a.attacker.userData.throwArm.rotation.x = 1.1 * wp;
      } else if (e < 0.78) {
        const p = (e - 0.3) / 0.48;
        if (!shootClip) a.attacker.rotation.x = -0.22 + Math.min(1, p * 2.5) * 0.42;
        if (a.attacker.userData.throwArm) a.attacker.userData.throwArm.rotation.x = 1.1 - 2.3 * Math.min(1, p * 2.5);
        if (a.attacker.userData.handGrenade) a.attacker.userData.handGrenade.visible = false;
        a.proj.visible = true;
        a.proj.position.lerpVectors(
          new THREE.Vector3(a.startPos.x, a.startPos.y + 0.9, a.startPos.z),
          new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.2, a.targetPos.z),
          p
        );
        a.proj.position.y += Math.sin(p * Math.PI) * 1.4;
      } else if (e < 1.1) {
        const p = (e - 0.78) / 0.32;
        a.attacker.rotation.x = 0;
        a.proj.visible = false;
        if (!a.exploded) {
          a.exploded = true;
          playSound('boom');
          cameraShake = 0.16;
          spawnSmokeAndDebris(a.targetPos, 16, true);
          triggerDeathFall(a.victim);
        }
        a.explosion.visible = true;
        a.explosion.scale.setScalar(1 + p * 4);
        a.explosion.material.opacity = 1 - p;
        if (a.attacker.userData.throwArm) a.attacker.userData.throwArm.rotation.x = 0;
      } else if (e < 1.55) {
        const p = (e - 1.1) / 0.45;
        a.explosion.visible = false;
        a.attacker.position.lerpVectors(a.startPos, a.targetPos, p);
        a.attacker.position.y = a.startPos.y + Math.sin(p * Math.PI) * 0.75;
      } else {
        a.attacker.position.copy(a.targetPos);
        a.attacker.rotation.y = a.attacker.userData.team === 'w' ? Math.PI : 0;
        if (a.attacker.userData.handGrenade) a.attacker.userData.handGrenade.visible = true;
        if (shootClip && a.attacker.userData.idleAction) {
          shootClip.fadeOut(0.15);
          a.attacker.userData.idleAction.reset().fadeIn(0.15).play();
        }
        disposeObject(a.proj);
        disposeObject(a.explosion);
        if (a.onComplete) a.onComplete();
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'missile') {
      const shootClip = a.attacker.userData.shootAction;
      if (e < 0.22) {
        if (!shootClip) a.attacker.rotation.x = -0.08 * (e / 0.22);
      } else if (e < 0.65) {
        if (!a.launched) {
          a.launched = true;
          playSound('launcher');
          if (shootClip) {
            if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.06);
            shootClip.setLoop(THREE.LoopOnce, 1);
            shootClip.clampWhenFinished = false;
            shootClip.reset().fadeIn(0.05).play();
          }
        }
        const p = (e - 0.22) / 0.43;
        if (!shootClip) a.attacker.rotation.x = -Math.sin(Math.min(1, p * 2) * Math.PI) * 0.22;
        a.proj.visible = true;
        const sPos = new THREE.Vector3(a.startPos.x, a.startPos.y + 0.94, a.startPos.z);
        const ePos = new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.4, a.targetPos.z);
        a.proj.position.lerpVectors(sPos, ePos, p);
        a.proj.lookAt(ePos);
      } else if (e < 1.05) {
        const p = (e - 0.65) / 0.4;
        a.proj.visible = false;
        if (!a.exploded) {
          a.exploded = true;
          playSound('boom');
          cameraShake = 0.22;
          spawnSmokeAndDebris(a.targetPos, 20, true);
          triggerDeathFall(a.victim);
        }
        a.explosion.visible = true;
        a.explosion.scale.setScalar(1 + p * 4.8);
        a.explosion.material.opacity = 1 - p;
      } else {
        disposeObject(a.proj);
        disposeObject(a.explosion);
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    }
  }

  // Victim Death Fall Animation (uses embedded Death clip if present, else procedural fall)
  for (let i = activeDeathAnims.length - 1; i >= 0; i--) {
    const d = activeDeathAnims[i];
    d.elapsed += dt;
    if (!d.hasClip) {
      const p = Math.min(1, d.elapsed / 0.55);
      d.mesh.rotation.x = -p * (Math.PI / 2);
      d.mesh.rotation.z = p * d.fallDir;
      d.mesh.position.y = 0.08 - p * 0.04;
    }
    if (d.elapsed > d.removeAt) {
      disposePieceInstance(d.mesh);
      activeDeathAnims.splice(i, 1);
    }
  }

  // Flying Debris
  for (let i = activeDebris.length - 1; i >= 0; i--) {
    const db = activeDebris[i];
    db.life -= dt;
    db.vel.y -= 9.8 * dt;
    db.mesh.position.addScaledVector(db.vel, dt);
    if (db.life <= 0) {
      disposeObject(db.mesh);
      activeDebris.splice(i, 1);
    }
  }

  // Blood Pools (expand quickly, then fade out cleanly)
  for (let i = activeBloodPools.length - 1; i >= 0; i--) {
    const bp = activeBloodPools[i];
    bp.elapsed += dt;
    const expandP = Math.min(1, bp.elapsed / 0.25);
    bp.mesh.scale.setScalar(0.15 + expandP * 0.85);
    if (bp.elapsed > 0.5) {
      const fadeP = (bp.elapsed - 0.5) / (bp.maxLife - 0.5);
      bp.mesh.material.opacity = Math.max(0, 0.85 * (1 - fadeP));
    }
    if (bp.elapsed >= bp.maxLife) {
      disposeObject(bp.mesh);
      activeBloodPools.splice(i, 1);
    }
  }

  // Muzzle Flash Sprites
  for (let i = activeFlashes.length - 1; i >= 0; i--) {
    const f = activeFlashes[i];
    f.life -= dt;
    f.sprite.material.opacity = Math.max(0, f.life / f.maxLife);
    if (f.life <= 0) {
      scene.remove(f.sprite);
      f.sprite.material.dispose();
      activeFlashes.splice(i, 1);
    }
  }

  // Flying Gun-Tip Sparks
  for (let i = activeSparks.length - 1; i >= 0; i--) {
    const s = activeSparks[i];
    s.life -= dt;
    const attr = s.points.geometry.attributes.position;
    for (let p = 0; p < s.velocities.length; p++) {
      const v = s.velocities[p];
      v.y -= 6.5 * dt;
      attr.array[p * 3] += v.x * dt;
      attr.array[p * 3 + 1] += v.y * dt;
      attr.array[p * 3 + 2] += v.z * dt;
    }
    attr.needsUpdate = true;
    s.points.material.opacity = Math.max(0, s.life / s.maxLife);
    if (s.life <= 0) {
      scene.remove(s.points);
      s.points.geometry.dispose();
      s.points.material.dispose();
      activeSparks.splice(i, 1);
    }
  }

  // Shared Muzzle Flash Light Decay
  if (gunFlashTimer > 0) {
    gunFlashTimer -= dt;
    gunFlashLight.intensity = gunFlashPeak * Math.max(0, gunFlashTimer / gunFlashDuration);
    if (gunFlashTimer <= 0) gunFlashLight.intensity = 0;
  }

  // Pulse red Check ring & Golden King Aura (using cached king square)
  const hasGoldKing = (progress.equippedItems || []).includes('gold-king');
  if (hasGoldKing && cachedPlayerKingCoord) {
    goldKingRing.position.set(
      (cachedPlayerKingCoord.c - 3.5) * TILE_SIZE,
      0.093,
      (cachedPlayerKingCoord.r - 3.5) * TILE_SIZE
    );
    goldKingRing.rotation.z = t * 0.8;
    goldKingRing.visible = true;
  } else {
    goldKingRing.visible = false;
  }

  if (checkRing.visible) {
    const pulse = Math.sin(t * 7.5);
    checkRing.scale.setScalar(1 + pulse * 0.09);
    checkRingMat.opacity = 0.68 + 0.28 * (0.5 + 0.5 * pulse);
  }

  if (cameraShake > 0.002) {
    wasShaking = true;
    controls.target.set(
      defaultCamTarget.x + (Math.random() - 0.5) * cameraShake,
      defaultCamTarget.y + (Math.random() - 0.5) * cameraShake,
      defaultCamTarget.z + (Math.random() - 0.5) * cameraShake
    );
    cameraShake *= 0.86;
  } else if (wasShaking) {
    wasShaking = false;
    cameraShake = 0;
    controls.target.copy(defaultCamTarget);
  }

  controls.update();
  renderer.render(scene, camera);
}

// WebGL context loss / restoration & Android app-switch / bfcache lifecycle
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  isContextLost = true;
});

renderer.domElement.addEventListener('webglcontextrestored', () => {
  isContextLost = false;
  clock.getDelta();
});

document.addEventListener('visibilitychange', () => {
  isPageHidden = document.hidden;
  warzoneAudio.setAppBackgrounded(isPageHidden);
  if (!isPageHidden) {
    clock.getDelta();
    handleViewportResize();
  }
});

window.addEventListener('pagehide', (e) => {
  isPageHidden = true;
  warzoneAudio.setAppBackgrounded(true);
  if (!e.persisted) {
    if (gameRafId) cancelAnimationFrame(gameRafId);
    clearActiveAnims();
    while (allPiecesGroup.children.length > 0) {
      disposePieceInstance(allPiecesGroup.children[0]);
    }
    warzoneAudio.destroy();
    renderer.dispose();
  }
});

window.addEventListener('pageshow', () => {
  isPageHidden = document.hidden;
  if (!isPageHidden) {
    warzoneAudio.setAppBackgrounded(false);
    clock.getDelta();
    handleViewportResize();
  }
});

// Preload real .glb models with progress bar, then boot Level 1 (or saved level)
preloadModels((loaded, total) => {
  const pct = Math.round((loaded / total) * 100);
  if (loadingText) loadingText.textContent = `Loading 3D Soldiers (${loaded} / ${total})`;
  if (loadingBarFill) loadingBarFill.style.width = `${pct}%`;
}).then(() => {
  startLevel(progress.currentLevel);
  animate();
  if (loadingOverlay) {
    loadingOverlay.classList.add('fade-out');
    setTimeout(() => loadingOverlay.remove(), 400);
  }
});
