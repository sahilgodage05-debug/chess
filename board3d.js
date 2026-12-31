import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  createCamoTexture,
  createSandTexture,
  createEarthSlabTexture,
  createPBRDetailMap,
  loadPolyHavenTexture
} from './textures3d.js?v=20';
import {
  loadGraphicsQuality,
  saveGraphicsQuality,
  getGraphicsConfig,
  applyGraphicsDomFlag,
  loadAudioSettings,
  saveAudioSettings
} from './graphicsSettings.js?v=5';
import {
  preloadModels,
  createGeneralKing,
  createGeneralQueen,
  createSniperBishop,
  createGrenadeKnight,
  createRocketRook,
  createSoldierPawn,
  getCachedLuteMesh,
  disposePieceInstance
} from './pieces3d.js?v=77';
import {
  createInitialState,
  cloneState,
  getLegalMoves,
  applyMove,
  isInCheck,
  isInsufficientMaterial,
  chooseAIMove
} from './chessEngine.js?v=24';
import {
  pushOnlineMove,
  listenOnlineMoves,
  fetchMatchData,
  claimTurnLock,
  pushMatchChat,
  listenMatchChat,
  pushCardPlay,
  listenCardPlays
} from './firebaseClient.js?v=15';
import { CARD_DEFS, MAX_CARD_LOADOUT, getCardDef } from './cards.js?v=3';
import { THEME_GROUND_META, getThemeGroundTexture, buildThemeGroundDressing, buildThemedArenaFrame, THEME_FX_META, buildAmbientArenaParticles, applyUiTheme } from './themeGrounds.js?v=9';
import {
  MAX_LEVELS,
  getLevelConfig,
  getRankForPoints,
  loadProgress,
  unlockNextLevel,
  updateOnlineRank,
  addCoins,
  spendCoins,
  recordMatchStats,
  recordMatchHistory,
  incrementMissionProgress,
  loadCardState,
  consumeCard,
  recordMilestoneWinForCrate,
  recordAiLoss,
  recordSquadWin,
  recordCaptureStat,
  getAiLevelCoinReward,
  getAiWinStreakBonus,
  awardPlayerXP,
  getPlayerLevelInfo,
  formatCoinsCompact,
  HINT_COST_OFFLINE,
  HINT_COST_ONLINE,
  UNDO_COST_OFFLINE,
  ONLINE_WIN_COINS,
  ONLINE_LOSS_COINS,
  SQUAD_WIN_COINS,
  SQUAD_LOSS_COINS,
  PVP_MATCH_COINS,
  AI_EFFORT_LOSS_COINS
} from './progression.js?v=59';
import { incrementAchievementStat } from './achievements.js?v=14';
import {
  getDailyPuzzleIndex,
  getPuzzleState,
  recordPuzzleSolved,
  loadPuzzleProgress,
  DAILY_PUZZLES
} from './dailyPuzzles.js?v=3';
import { warzoneAudio } from './audioEngine.js?v=28';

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
const exitMatchBtn = document.getElementById('exitMatchBtn');

const milestoneModal = document.getElementById('milestoneModal');
const milestoneTitleEl = document.getElementById('milestoneTitle');
const milestoneSubEl = document.getElementById('milestoneSub');
const milestoneCoinTextEl = document.getElementById('milestoneCoinText');
const milestoneThemeBox = document.getElementById('milestoneThemeBox');
const milestoneThemeIconEl = document.getElementById('milestoneThemeIcon');
const milestoneThemeTitleEl = document.getElementById('milestoneThemeTitle');
const milestoneKingBox = document.getElementById('milestoneKingBox');
const milestoneKingIconEl = document.getElementById('milestoneKingIcon');
const milestoneKingTitleEl = document.getElementById('milestoneKingTitle');
const milestoneCardBox = document.getElementById('milestoneCardBox');
const milestoneCardIconEl = document.getElementById('milestoneCardIcon');
const milestoneCardTitleEl = document.getElementById('milestoneCardTitle');
const milestoneStoreBtn = document.getElementById('milestoneStoreBtn');
const milestoneContinueBtn = document.getElementById('milestoneContinueBtn');
let lastUnlockedStoreCat = '';

// ==================== WEB AUDIO SOUND EFFECTS ====================
const initialAudio = loadAudioSettings();
let musicEnabled = initialAudio.musicEnabled;
let sfxEnabled = initialAudio.sfxEnabled;
warzoneAudio.setMusicEnabled(musicEnabled);
warzoneAudio.setSfxEnabled(sfxEnabled);
warzoneAudio.setMusicVolume(initialAudio.musicVolume);
warzoneAudio.setSfxVolume(initialAudio.sfxVolume);
if (musicVolSlider && musicVolVal) {
  const mp = musicEnabled ? Math.round(initialAudio.musicVolume * 100) : 0;
  musicVolSlider.value = String(mp);
  musicVolVal.textContent = `${mp}%`;
}
if (sfxVolSlider && sfxVolVal) {
  const sp = sfxEnabled ? Math.round(initialAudio.sfxVolume * 100) : 0;
  sfxVolSlider.value = String(sp);
  sfxVolVal.textContent = `${sp}%`;
}

function playSound(kind) {
  if (!sfxEnabled) return;
  warzoneAudio.play(kind);
}

// Unlock audio reliably on user gesture (safe to retry until AudioContext is running)
function unlockMatchAudio() {
  warzoneAudio.init();
  if (musicEnabled) warzoneAudio.startAmbienceAndMusic();
}
window.addEventListener('pointerdown', unlockMatchAudio, { passive: true });
window.addEventListener('keydown', unlockMatchAudio, { passive: true });

// ==================== THREE.JS SCENE & BATTLEFIELD ====================
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#6e553f', 0.011);

// Real Poly Haven Sunset Equirectangular Skybox + PMREM Environment Reflections
const polySkyTex = loadPolyHavenTexture('./assets/pbr/sunset_sky.jpg', true);
polySkyTex.mapping = THREE.EquirectangularReflectionMapping;
scene.background = polySkyTex;

const width = container.clientWidth || window.innerWidth;
const height = container.clientHeight || window.innerHeight;

const currentGfxQuality = loadGraphicsQuality();
const gfxCfg = getGraphicsConfig(currentGfxQuality);
applyGraphicsDomFlag(currentGfxQuality);
const isMobilePerf = gfxCfg.isMobile;
const getTargetPixelRatio = () => getGraphicsConfig().pixelRatio;

const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 95);
const DEFAULT_CAM_POS = isMobilePerf ? new THREE.Vector3(0, 8.0, 7.2) : new THREE.Vector3(0, 9.2, 8.2);
function getAspectFittedCamPos(side = 'w') {
  const aspect = Math.max(0.55, (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight));
  // Pull back smoothly on narrow/square windows so all 8 columns (a–h) & ranks (1–8) stay unclipped!
  const pull = aspect < 1.35 ? Math.min(1.58, 1.35 / aspect) : 1.0;
  return new THREE.Vector3(0, DEFAULT_CAM_POS.y * pull, (side === 'w' ? DEFAULT_CAM_POS.z : -DEFAULT_CAM_POS.z) * pull);
}
camera.position.copy(getAspectFittedCamPos('w'));

const renderer = new THREE.WebGLRenderer({
  antialias: gfxCfg.antialias,
  stencil: false,
  powerPreference: 'default'
});
renderer.setSize(width, height);
renderer.setPixelRatio(gfxCfg.pixelRatio);
renderer.setClearColor('#162133', 1);
scene.background = new THREE.Color('#162133');
renderer.shadowMap.enabled = gfxCfg.shadows;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.domElement.style.display = 'block';
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
container.appendChild(renderer.domElement);

// Low-RAM WebGL context recovery & offline resilience banners for mobile Android WebViews
(() => {
  let ctxOv = null;
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (ctxOv) return;
    ctxOv = document.createElement('div');
    ctxOv.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(7,11,18,0.94);color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-family:system-ui,sans-serif;text-align:center;padding:24px;';
    ctxOv.innerHTML = '<div style="font-size:2rem;">⚠️</div><strong style="font-size:1.05rem;">3D Graphics Paused (Low Memory)</strong><p style="font-size:0.85rem;color:#94a3b8;max-width:320px;margin:0;">Tap below to reload the match. Try Low Graphics in Settings on older phones.</p><button id="matchWebglReloadBtn" style="padding:10px 22px;border-radius:10px;border:0;background:#eab308;color:#0f172a;font-weight:800;cursor:pointer;">Reload Match</button>';
    document.body.appendChild(ctxOv);
    document.getElementById('matchWebglReloadBtn')?.addEventListener('click', () => window.location.reload());
  }, false);
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    if (ctxOv) { ctxOv.remove(); ctxOv = null; }
  }, false);

  let netPill = null;
  const syncNet = () => {
    const offline = navigator.onLine === false;
    if (offline && !netPill) {
      netPill = document.createElement('div');
      netPill.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9990;background:rgba(120,53,15,0.92);border:1px solid #f59e0b;color:#fef3c7;padding:5px 14px;border-radius:999px;font:700 12px system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.4);';
      netPill.textContent = '📡 Offline Mode — AI & Puzzles still playable!';
      document.body.appendChild(netPill);
    } else if (!offline && netPill) {
      netPill.remove();
      netPill = null;
    }
  };
  window.addEventListener('online', syncNet);
  window.addEventListener('offline', syncNet);
  syncNet();
})();

function requestShadowUpdate() {
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
}

let lastInteractionAt = performance.now();
function markSceneActive() {
  lastInteractionAt = performance.now();
}

// Pre-filtered PMREM Sky Environment for crisp metallic/visor PBR reflections (Ultra quality on desktop)
if (gfxCfg.pmrem && !gfxCfg.isMobile) {
  const pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
  new THREE.TextureLoader().load('./assets/pbr/sunset_sky.jpg', (skyTex) => {
    skyTex.mapping = THREE.EquirectangularReflectionMapping;
    skyTex.colorSpace = THREE.SRGBColorSpace;
    setTimeout(() => {
      try {
        scene.environment = pmremGen.fromEquirectangular(skyTex).texture;
        scene.environmentIntensity = 0.85;
        markSceneActive();
      } catch (_) {}
      pmremGen.dispose();
    }, 120);
  });
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = false;
controls.enableRotate = false;
controls.enableZoom = false;
controls.enablePan = false;
controls.target.set(0, 0.2, 0);
controls.update();

// Lighting
const hemiLight = new THREE.HemisphereLight('#d6cbb8', '#33291e', gfxCfg.extraLights ? 0.9 : 1.18);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffe4b5', 2.6);
sunLight.position.set(10, 14, 6);
sunLight.castShadow = gfxCfg.shadows;
sunLight.shadow.mapSize.set(gfxCfg.shadowMapSize, gfxCfg.shadowMapSize);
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
const fireLightRight = new THREE.PointLight('#ff8822', 2.8, 15);
fireLightRight.position.set(6.5, 1.8, -6.5);
if (gfxCfg.extraLights) {
  scene.add(fireLightLeft);
  scene.add(fireLightRight);
}

// Slab & Tiles
const slabGroup = new THREE.Group();
scene.add(slabGroup);

const soilDiff = loadPolyHavenTexture('./assets/pbr/soil_diff.jpg', true, 2, 2);
const soilNor = gfxCfg.pbrMaps ? loadPolyHavenTexture('./assets/pbr/soil_nor.jpg', false, 2, 2) : null;
const concreteDiff = loadPolyHavenTexture('./assets/pbr/concrete_diff.jpg', true, 1, 1);
const concreteNor = gfxCfg.pbrMaps ? loadPolyHavenTexture('./assets/pbr/concrete_nor.jpg', false, 1, 1) : null;
const pbrDetailMap = gfxCfg.pbrMaps ? createPBRDetailMap() : null;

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
slabMesh.receiveShadow = gfxCfg.shadows;
slabMesh.castShadow = gfxCfg.shadows;
slabGroup.add(slabMesh);

const rimMesh = new THREE.Mesh(
  new THREE.BoxGeometry(BOARD_SPAN + 0.22, 0.14, BOARD_SPAN + 0.22),
  new THREE.MeshStandardMaterial({ color: '#3b3329', roughness: 0.9 })
);
rimMesh.position.y = -0.04;
rimMesh.receiveShadow = gfxCfg.shadows;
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
    const tile = new THREE.Mesh(
      tileGeo,
      isLight ? lightTileMat : darkTileMats[(r * 3 + c) % darkTileMats.length]
    );
    tile.position.set((c - 3.5) * TILE_SIZE, 0.02, (r - 3.5) * TILE_SIZE);
    tile.receiveShadow = gfxCfg.shadows;
    tile.castShadow = false;
    tile.userData = { row: r, col: c, coord: FILES[c] + (8 - r) };
    slabGroup.add(tile);
    tileMeshes.push(tile);
    tileGrid[r][c] = tile;
  }
}

// Legal Move Ring Markers
const legalMarkersGroup = new THREE.Group();
slabGroup.add(legalMarkersGroup);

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
    if (gameMode === 'pvp' || gameState.turn !== playerSide) {
      incrementMissionProgress('check', 1);
    }
  }
}

const LEGAL_MOVE_GEO = new THREE.RingGeometry(0.16, 0.28, 28);
const LEGAL_DOT_GEO = new THREE.CircleGeometry(0.11, 20);
const LEGAL_CAP_GEO = new THREE.RingGeometry(0.36, 0.49, 28);
const SELECTED_RING_GEO = new THREE.RingGeometry(0.38, 0.49, 28);
const LEGAL_MOVE_MAT = new THREE.MeshBasicMaterial({
  color: '#22c55e',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.92
});
const LEGAL_DOT_MAT = new THREE.MeshBasicMaterial({
  color: '#86efac',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.92
});
const LEGAL_CAP_MAT = new THREE.MeshBasicMaterial({
  color: '#ef4444',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.95
});
const SELECTED_RING_MAT = new THREE.MeshBasicMaterial({
  color: '#facc15',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.95
});

function clearLegalMarkers() {
  while (legalMarkersGroup.children.length > 0) {
    legalMarkersGroup.remove(legalMarkersGroup.children[0]);
  }
}

const ENEMY_SEL_MAT = new THREE.MeshBasicMaterial({
  color: '#ef4444',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.96
});
const ENEMY_MOVE_MAT = new THREE.MeshBasicMaterial({
  color: '#fb923c',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.78
});
const ENEMY_DOT_MAT = new THREE.MeshBasicMaterial({
  color: '#fdba74',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.85
});
const ENEMY_CAP_MAT = new THREE.MeshBasicMaterial({
  color: '#f43f5e',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.95
});

function showLegalMarkers(moves, board) {
  clearLegalMarkers();
  // Highlight the selected piece with a bright golden ring
  if (selectedSq) {
    const selRing = new THREE.Mesh(SELECTED_RING_GEO, SELECTED_RING_MAT);
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.set((selectedSq.c - 3.5) * TILE_SIZE, 0.098, (selectedSq.r - 3.5) * TILE_SIZE);
    legalMarkersGroup.add(selRing);
  }
  for (const m of moves) {
    const isCap = Boolean(board[m.toR][m.toC]) || m.enPassant;
    const tx = (m.toC - 3.5) * TILE_SIZE;
    const tz = (m.toR - 3.5) * TILE_SIZE;
    const ring = new THREE.Mesh(isCap ? LEGAL_CAP_GEO : LEGAL_MOVE_GEO, isCap ? LEGAL_CAP_MAT : LEGAL_MOVE_MAT);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(tx, 0.095, tz);
    legalMarkersGroup.add(ring);
    if (!isCap) {
      const dot = new THREE.Mesh(LEGAL_DOT_GEO, LEGAL_DOT_MAT);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(tx, 0.096, tz);
      legalMarkersGroup.add(dot);
    }
  }
  markSceneActive();
}

function showEnemyPreviewMarkers(moves, board, enemySq) {
  clearLegalMarkers();
  if (enemySq) {
    const selRing = new THREE.Mesh(SELECTED_RING_GEO, ENEMY_SEL_MAT);
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.set((enemySq.c - 3.5) * TILE_SIZE, 0.098, (enemySq.r - 3.5) * TILE_SIZE);
    legalMarkersGroup.add(selRing);
  }
  for (const m of moves) {
    const isCap = Boolean(board[m.toR][m.toC]) || m.enPassant;
    const tx = (m.toC - 3.5) * TILE_SIZE;
    const tz = (m.toR - 3.5) * TILE_SIZE;
    const ring = new THREE.Mesh(isCap ? LEGAL_CAP_GEO : LEGAL_MOVE_GEO, isCap ? ENEMY_CAP_MAT : ENEMY_MOVE_MAT);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(tx, 0.095, tz);
    legalMarkersGroup.add(ring);
    if (!isCap) {
      const dot = new THREE.Mesh(LEGAL_DOT_GEO, ENEMY_DOT_MAT);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(tx, 0.096, tz);
      legalMarkersGroup.add(dot);
    }
  }
  markSceneActive();
}

// Battlefield Props (Sandbags, Barrels, Rubble, Tower, Barbed Wire)
const sandbagMat = new THREE.MeshStandardMaterial({ color: '#9c8964', roughness: 0.95 });
const concreteMat = new THREE.MeshStandardMaterial({ color: '#7a7a74', roughness: 0.9 });
const barrelMat = new THREE.MeshStandardMaterial({ color: '#465434', roughness: 0.55, metalness: 0.3 });
const metalMat = new THREE.MeshStandardMaterial({ color: '#3b3f44', roughness: 0.5, metalness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.9 });

const defaultCornerPropsGroup = new THREE.Group();
slabGroup.add(defaultCornerPropsGroup);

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
  defaultCornerPropsGroup.add(g);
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
  defaultCornerPropsGroup.add(barrel);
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
defaultCornerPropsGroup.add(tower);

// Valley Ground & 360° Mountains (Pahad)
const groundSoilDiff = loadPolyHavenTexture('./assets/pbr/soil_diff.jpg', true, 16, 16);
const groundSoilNor = gfxCfg.pbrMaps ? loadPolyHavenTexture('./assets/pbr/soil_nor.jpg', false, 16, 16) : null;
const groundMesh = new THREE.Mesh(
  new THREE.CircleGeometry(65, gfxCfg.pbrMaps ? 48 : 28),
  new THREE.MeshStandardMaterial({
    map: groundSoilDiff,
    normalMap: groundSoilNor,
    color: '#9c866e',
    roughness: 0.94
  })
);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -0.82;
groundMesh.receiveShadow = gfxCfg.shadows;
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
  const actualCount = Math.max(10, Math.round(count * gfxCfg.mountainScale));
  const hSegs = gfxCfg.mountainHSegs;
  for (let i = 0; i < actualCount; i++) {
    const angle = (i / actualCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const radius = minR + Math.random() * (maxR - minR);
    const height = minH + Math.random() * (maxH - minH);
    const width = minW + Math.random() * (maxW - minW);
    const sides = gfxCfg.mountainSidesBase + (i % 3);

    const mGeo = new THREE.ConeGeometry(width, height, sides, hSegs);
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
    // Far outside sunLight's [-7.5, 7.5] shadow frustum: skip shadow pass draw calls
    mMesh.castShadow = false;
    mMesh.receiveShadow = false;

    if (height >= 4.6) {
      const snowRatio = 0.42 + Math.random() * 0.08;
      const snowH = height * snowRatio;
      const snowGeo = new THREE.ConeGeometry(width * snowRatio + 0.06, snowH, sides, hSegs);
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
const urlParams = new URLSearchParams(window.location.search);
const _earlyMode = urlParams.get('mode') === 'puzzle'
  ? 'puzzle'
  : (urlParams.get('mode') === 'squad'
    ? 'squad'
    : (urlParams.get('mode') === 'online' ? 'online' : (urlParams.get('mode') === 'pvp' ? 'pvp' : 'ai')));
const _earlyMatchId = urlParams.get('matchId') || urlParams.get('match') || null;
const onlineMatchMeta = ((_earlyMode === 'online' || _earlyMode === 'squad') && _earlyMatchId)
  ? await fetchMatchData(_earlyMatchId)
  : null;
const boardEquippedForTheme = onlineMatchMeta
  ? (onlineMatchMeta.boardTheme ? [onlineMatchMeta.boardTheme] : [])
  : (loadProgress().equippedItems || []);

const isPirateBoardMode = urlParams.get('previewPirate') === '1' ||
  boardEquippedForTheme.includes('board-pirate');
const isZombieBoardMode = !isPirateBoardMode && (
  urlParams.get('previewZombie') === '1' ||
  boardEquippedForTheme.includes('board-zombie')
);
const isSpaceBoardMode = !isPirateBoardMode && !isZombieBoardMode && (
  urlParams.get('previewSpace') === '1' ||
  boardEquippedForTheme.includes('board-space')
);
const isRpgBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && (
  urlParams.get('previewRpg') === '1' ||
  boardEquippedForTheme.includes('board-rpg')
);
const isCubeBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && (
  urlParams.get('previewCube') === '1' ||
  boardEquippedForTheme.includes('board-cube')
);
const isAdvBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && !isCubeBoardMode && (
  urlParams.get('previewAdv') === '1' ||
  boardEquippedForTheme.includes('board-adv')
);
const isBlockyBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && !isCubeBoardMode && !isAdvBoardMode && (
  urlParams.get('previewBlocky') === '1' ||
  boardEquippedForTheme.includes('board-blocky')
);
const isWizBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && !isCubeBoardMode && !isAdvBoardMode && !isBlockyBoardMode && (
  urlParams.get('previewWiz') === '1' ||
  boardEquippedForTheme.includes('board-wiz')
);
const isTacticalBoardMode = !isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && !isCubeBoardMode && !isAdvBoardMode && !isBlockyBoardMode && !isWizBoardMode && (
  urlParams.get('previewSkins') === '1' ||
  boardEquippedForTheme.includes('board-tactical')
);

const isAnyThemedBoardMode = isPirateBoardMode || isZombieBoardMode || isSpaceBoardMode ||
  isRpgBoardMode || isCubeBoardMode || isAdvBoardMode || isBlockyBoardMode || isWizBoardMode || isTacticalBoardMode;

if (isAnyThemedBoardMode) {
  // All 9 themed worlds provide their own full 360° horizon (zero overlapping default snow mountains!)
} else {
  // Classic default Warzone mountain valley
  addMountainRing(26, 13.5, 19, 3.2, 6.2, 2.8, 4.8);
  addMountainRing(32, 21, 32, 7.0, 14.5, 4.8, 8.5);
}

// 4 Natural Leafy Trees on Ground Corners
function addFourBattleTrees() {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3624', roughness: 0.95, flatShading: true });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#2f5224', roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#3d662d', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#4b7834', roughness: 0.86, flatShading: true })
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.07, 0.15, 1.3, 6);
  trunkGeo.translate(0, 0.65, 0);
  const branchGeo = new THREE.CylinderGeometry(0.035, 0.07, 0.65, 5);
  branchGeo.translate(0, 0.32, 0);
  const puffGeo = new THREE.IcosahedronGeometry(0.52, 1);
  const pPos = puffGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const n = 0.88 + Math.sin(i * 1.7) * 0.14;
    pPos.setXYZ(i, pPos.getX(i) * n, pPos.getY(i) * (n * 0.86), pPos.getZ(i) * n);
  }
  puffGeo.computeVertexNormals();

  const corners = [
    { x: -7.8, z: -7.8, s: 1.15, ry: 0.4 },
    { x:  7.8, z: -7.8, s: 1.05, ry: 1.9 },
    { x: -7.8, z:  7.8, s: 1.1,  ry: 3.1 },
    { x:  7.8, z:  7.8, s: 1.2,  ry: 4.7 }
  ];
  const puffOffsets = [
    { x: 0.0,   y: 1.65, z: 0.0,   s: 1.15 },
    { x: 0.38,  y: 1.42, z: 0.2,   s: 0.88 },
    { x: -0.35, y: 1.46, z: 0.18,  s: 0.85 },
    { x: 0.14,  y: 1.38, z: -0.36, s: 0.9  },
    { x: -0.2,  y: 1.74, z: -0.16, s: 0.82 }
  ];

  corners.forEach((c, idx) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    tree.add(trunk);

    for (let b = 0; b < 2; b++) {
      const br = new THREE.Mesh(branchGeo, trunkMat);
      br.position.y = 0.92;
      br.rotation.set(0.55, b === 0 ? 0.8 : -2.1, 0);
      tree.add(br);
    }

    puffOffsets.forEach((off, pIdx) => {
      const puff = new THREE.Mesh(puffGeo, leafMats[(idx + pIdx) % leafMats.length]);
      puff.position.set(off.x, off.y, off.z);
      puff.scale.set(off.s, off.s * 0.88, off.s);
      puff.rotation.y = pIdx * 1.1;
      tree.add(puff);
    });

    tree.position.set(c.x, -0.82, c.z);
    tree.rotation.y = c.ry;
    tree.scale.setScalar(c.s);
    scene.add(tree);
  });
}
if (!isPirateBoardMode && !isZombieBoardMode && !isSpaceBoardMode && !isRpgBoardMode && !isCubeBoardMode && !isAdvBoardMode && !isBlockyBoardMode && !isWizBoardMode && !isTacticalBoardMode) {
  addFourBattleTrees();
}

// Shared single GLTFLoader for all theme prop packs (avoids 10 duplicate loader instances)
const sharedPropLoader = new GLTFLoader();
const propGltfCache = new Map();
function placeCachedGLBProps(loader, props, opts = {}) {
  const { groundAlign = false, forceOpaque = true } = opts;
  const loadOnce = (file) => {
    if (!propGltfCache.has(file)) {
      propGltfCache.set(file, new Promise((resolve, reject) => {
        loader.load(file, (gltf) => resolve({ gltf, used: false }), undefined, reject);
      }));
    }
    return propGltfCache.get(file);
  };
  props.forEach((cfg) => {
    loadOnce(cfg.file).then((entry) => {
      // Use gltf.scene directly on first placement, and SkeletonUtils.clone on repeats
      // so SkinnedMesh rigs (e.g. tank1.glb / tank2.glb) never detach from their parent transform.
      const obj = entry.used ? SkeletonUtils.clone(entry.gltf.scene) : entry.gltf.scene;
      entry.used = true;
      obj.scale.setScalar(cfg.s);
      obj.position.set(cfg.x, cfg.y ?? -0.82, cfg.z);
      obj.rotation.y = cfg.ry;
      const isNearShadow = Math.hypot(cfg.x, cfg.z) <= 13.5;
      obj.traverse((c) => {
        if (!c.isMesh) return;
        c.castShadow = gfxCfg.shadows && isNearShadow;
        c.receiveShadow = gfxCfg.shadows && isNearShadow;
        if (forceOpaque) {
          const mats = Array.isArray(c.material) ? c.material : [c.material];
          mats.forEach((m) => {
            if (m && (m.transparent || m.alphaTest !== 0 || m.opacity !== 1)) {
              m.transparent = false;
              m.opacity = 1;
              m.alphaTest = 0;
              m.needsUpdate = true;
            }
          });
        }
      });
      if (groundAlign) {
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (isFinite(box.min.y)) obj.position.y += ((cfg.y ?? -0.82) - box.min.y);
      }
      scene.add(obj);
      requestShadowUpdate();
      markSceneActive();
    }).catch(() => {});
  });
}

// Flanking Warzone Tanks (or Pirate Cove Ships, Palms, Rocks, Docks, Cannons & Gold Chests)
function addBattlefieldTanks() {
  const tankLoader = sharedPropLoader;
  const placements = [
    { file: './models/tank1.glb', x: -7.2, y: -0.82, z:  2.2, ry:  0.55, s: 0.19 },
    { file: './models/tank2.glb', x:  7.2, y: -0.82, z: -2.2, ry: -2.60, s: 0.19 }
  ];
  placeCachedGLBProps(tankLoader, placements, { forceOpaque: false });
}

function addPirateBattlefieldProps() {
  // Sunlit Tropical Harbor + Fleet + Double Docks
  scene.background = new THREE.Color('#6fb4cc');
  scene.fog = new THREE.FogExp2('#6aaec7', 0.009);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#0b6b8f');
  groundMesh.material.roughness = 0.24;
  groundMesh.material.metalness = 0.16;
  groundMesh.material.needsUpdate = true;

  const islandMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(8.9, 9.8, 0.34, 40),
    new THREE.MeshStandardMaterial({ color: '#dcc08e', roughness: 0.92 })
  );
  islandMesh.position.y = -0.68;
  islandMesh.receiveShadow = true;
  scene.add(islandMesh);

  const pirateLoader = sharedPropLoader;
  const props = [
    { file: './models/pirate/ship_large.glb', x: -10.8, y: -0.78, z: -2.2, ry:  0.42, s: 0.44 },
    { file: './models/pirate/ship_large.glb', x:  12.4, y: -0.78, z: -9.8, ry: -2.15, s: 0.36 },
    { file: './models/pirate/ship_small.glb', x:  10.2, y: -0.78, z:  2.4, ry: -2.55, s: 0.56 },
    { file: './models/pirate/ship_small.glb', x: -11.4, y: -0.78, z: -9.6, ry:  0.85, s: 0.48 },
    { file: './models/pirate/dock.glb',       x:  0.0,  y: -0.52, z:  6.5, ry:  0.0,  s: 0.88 },
    { file: './models/pirate/dock.glb',       x:  0.0,  y: -0.52, z: -6.5, ry:  Math.PI, s: 0.88 },
    { file: './models/pirate/palm1.glb',      x: -6.3,  y: -0.52, z: -6.0, ry:  0.5,  s: 1.00 },
    { file: './models/pirate/palm2.glb',      x:  6.3,  y: -0.52, z: -6.0, ry:  1.7,  s: 1.00 },
    { file: './models/pirate/palm2.glb',      x: -6.3,  y: -0.52, z:  6.0, ry:  2.8,  s: 0.96 },
    { file: './models/pirate/palm1.glb',      x:  6.3,  y: -0.52, z:  6.0, ry:  4.1,  s: 0.96 },
    { file: './models/pirate/palm1.glb',      x: -7.6,  y: -0.52, z: -1.6, ry:  1.2,  s: 0.88 },
    { file: './models/pirate/palm2.glb',      x:  7.6,  y: -0.52, z:  1.8, ry:  3.2,  s: 0.88 },
    { file: './models/pirate/rock1.glb',      x: -6.5,  y: -0.55, z:  1.8, ry:  0.4,  s: 1.15 },
    { file: './models/pirate/rock2.glb',      x:  6.5,  y: -0.55, z: -2.0, ry:  2.1,  s: 1.15 },
    { file: './models/pirate/cannon.glb',     x: -5.4,  y: -0.52, z:  3.6, ry:  1.57, s: 0.85 },
    { file: './models/pirate/cannon.glb',     x:  5.4,  y: -0.52, z: -3.6, ry: -1.57, s: 0.85 },
    { file: './models/pirate/chest.glb',      x: -5.4,  y: -0.52, z: -3.4, ry:  0.6,  s: 0.86 },
    { file: './models/pirate/chest.glb',      x:  5.4,  y: -0.52, z:  3.4, ry: -2.4,  s: 0.82 },
    { file: './models/pirate/barrel.glb',     x:  5.9,  y: -0.52, z:  4.4, ry:  0.3,  s: 0.86 },
    { file: './models/pirate/barrel.glb',     x: -5.9,  y: -0.52, z: -4.4, ry:  1.1,  s: 0.86 }
  ];
  placeCachedGLBProps(pirateLoader, props);
}

function addZombieBattlefieldProps() {
  // Overcast Apocalyptic Quarantine Highway (readable mature daylight, instanced road dashes!)
  scene.background = new THREE.Color('#47453b');
  scene.fog = new THREE.FogExp2('#3e3d34', 0.013);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#302d26');
  groundMesh.material.roughness = 0.94;
  groundMesh.material.needsUpdate = true;

  const roadMat = new THREE.MeshStandardMaterial({ color: '#222529', roughness: 0.90 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#525b66', roughness: 0.92 });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#d4a63a', transparent: true, opacity: 0.72 });
  const roadSegments = [
    { x:  0,   z:  7.8, w: 50, d: 3.4, horiz: true  },
    { x:  0,   z: -7.8, w: 50, d: 3.4, horiz: true  },
    { x: -7.8, z:  0,   w: 3.4, d: 50, horiz: false },
    { x:  7.8, z:  0,   w: 3.4, d: 50, horiz: false }
  ];
  const dashMatrices = [];
  const _dm = new THREE.Object3D();
  roadSegments.forEach((seg) => {
    const road = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.06, seg.d), roadMat);
    road.position.set(seg.x, -0.80, seg.z);
    road.receiveShadow = gfxCfg.shadows;
    scene.add(road);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.35, 0.04, seg.d + 0.35), curbMat);
    curb.position.set(seg.x, -0.815, seg.z);
    scene.add(curb);
    for (let offset = -18; offset <= 18; offset += 2.6) {
      _dm.position.set(seg.horiz ? offset : seg.x, -0.765, seg.horiz ? seg.z : offset);
      _dm.rotation.set(0, seg.horiz ? 0 : Math.PI / 2, 0);
      _dm.scale.set(1, 1, 1);
      _dm.updateMatrix();
      dashMatrices.push(_dm.matrix.clone());
    }
  });
  const dashInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.02, 0.14), dashMat, dashMatrices.length);
  dashMatrices.forEach((m, i) => dashInst.setMatrixAt(i, m));
  dashInst.instanceMatrix.needsUpdate = true;
  scene.add(dashInst);

  const zLoader = sharedPropLoader;
  const props = [
    { file: './models/zombie/pickup.glb',      x: -7.8,  y: -0.78, z:  2.2,  ry:  0.48, s: 0.78 },
    { file: './models/zombie/pickup.glb',      x:  10.8, y: -0.78, z: -7.8,  ry:  0.18, s: 0.76 },
    { file: './models/zombie/truck.glb',       x:  8.0,  y: -0.78, z: -2.2,  ry: -2.65, s: 0.72 },
    { file: './models/zombie/truck.glb',       x: -11.8, y: -0.78, z: -11.4, ry:  0.55, s: 0.76 },
    { file: './models/zombie/container.glb',   x: -11.8, y: -0.82, z: -5.4,  ry:  0.00, s: 0.80 },
    { file: './models/zombie/container.glb',   x:  12.2, y: -0.82, z: -11.6, ry:  0.12, s: 0.80 },
    { file: './models/zombie/container.glb',   x: -11.8, y: -0.82, z:  11.8, ry:  1.57, s: 0.78 },
    { file: './models/zombie/watertower.glb',  x:  12.8, y: -0.82, z:  5.8,  ry: -0.4,  s: 0.76 },
    { file: './models/zombie/watertower.glb',  x: -13.4, y: -0.82, z: -12.8, ry:  0.8,  s: 0.72 },
    { file: './models/zombie/barrier.glb',     x: -5.5,  y: -0.82, z:  3.6,  ry:  1.57, s: 0.85 },
    { file: './models/zombie/barrier.glb',     x:  5.5,  y: -0.82, z: -3.6,  ry: -1.57, s: 0.85 },
    { file: './models/zombie/barrier.glb',     x:  0.0,  y: -0.82, z: -10.8, ry:  0.00, s: 0.90 },
    { file: './models/zombie/streetlight.glb', x: -10.6, y: -0.82, z:  6.0,  ry:  0.75, s: 0.82 },
    { file: './models/zombie/streetlight.glb', x:  10.6, y: -0.82, z: -6.0,  ry: -2.35, s: 0.82 },
    { file: './models/zombie/streetlight.glb', x: -10.6, y: -0.82, z: -10.4, ry:  0.45, s: 0.82 },
    { file: './models/zombie/barrel.glb',      x: -5.4,  y: -0.82, z: -2.6,  ry:  0.2,  s: 0.88 },
    { file: './models/zombie/barrel.glb',      x:  5.4,  y: -0.82, z:  2.6,  ry:  1.1,  s: 0.88 },
    { file: './models/zombie/barrel.glb',      x: -10.6, y: -0.82, z:  1.2,  ry:  2.1,  s: 0.90 }
  ];
  placeCachedGLBProps(zLoader, props);
}

function addSpaceBattlefieldProps() {
  camera.far = 150;
  camera.updateProjectionMatrix();
  scene.background = new THREE.Color('#030612');
  scene.fog = new THREE.FogExp2('#050a18', 0.011);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#202634');
  groundMesh.material.roughness = 0.94;
  groundMesh.material.needsUpdate = true;

  // Dual-tone crisp starfield (cool blue-white + faint warm stars)
  const starCount = gfxCfg.quality === 'low' ? 280 : 520;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    const r = 46 + Math.random() * 26;
    starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 3.5;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    const tint = Math.random();
    if (tint < 0.25) { starCols[i * 3] = 0.72; starCols[i * 3 + 1] = 0.86; starCols[i * 3 + 2] = 1.0; }
    else if (tint > 0.85) { starCols[i * 3] = 1.0; starCols[i * 3 + 1] = 0.88; starCols[i * 3 + 2] = 0.72; }
    else { starCols[i * 3] = 0.92; starCols[i * 3 + 1] = 0.95; starCols[i * 3 + 2] = 0.99; }
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.24, vertexColors: true, transparent: true, opacity: 0.9 })));

  // Ringed horizon halo around the primary planet for cinematic sci-fi silhouette
  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 6.2, 48),
    new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  planetRing.position.set(-18, 9.2, -23);
  planetRing.rotation.set(Math.PI * 0.38, 0.28, -0.22);
  scene.add(planetRing);

  const sLoader = sharedPropLoader;
  // Multi-zone Lunar Colony reusing tiny existing GLBs (<1.1 MB total cached!)
  const props = [
    // West Landing Zone: transport ship + patrol rovers
    { file: './models/space/ship_frog.glb', x: -9.2, y:  0.12, z: -2.5, ry:  0.52, s: 0.76 },
    { file: './models/space/rover.glb',     x: -8.6, y: -0.82, z:  4.2, ry:  0.82, s: 0.76 },
    { file: './models/space/rover.glb',     x:  8.2, y: -0.82, z: -4.2, ry: -2.35, s: 0.72 },
    // East Interceptor Pad
    { file: './models/space/ship_bee.glb',  x:  9.4, y:  0.35, z:  2.5, ry: -2.55, s: 0.78 },
    // North Colony Bio-Dome Cluster (linked visually by corridor tubes in themeGrounds.js)
    { file: './models/space/dome.glb',      x:  4.2, y: -0.82, z: -9.6, ry: -0.35, s: 0.56 },
    { file: './models/space/dome.glb',      x:  8.4, y: -0.82, z: -8.6, ry:  0.40, s: 0.44 },
    { file: './models/space/dome.glb',      x: 11.4, y: -0.82, z: -5.6, ry: -1.10, s: 0.38 },
    // Solar Array Farm (2 neat rows of 3 panels — 28 KB cached once!)
    { file: './models/space/solar.glb',     x: -5.6, y: -0.82, z: -8.6, ry:  0.35, s: 0.88 },
    { file: './models/space/solar.glb',     x: -3.2, y: -0.82, z: -9.2, ry:  0.35, s: 0.88 },
    { file: './models/space/solar.glb',     x: -0.8, y: -0.82, z: -9.8, ry:  0.35, s: 0.88 },
    { file: './models/space/solar.glb',     x: -5.6, y: -0.82, z: -11.4, ry: 0.35, s: 0.88 },
    { file: './models/space/solar.glb',     x: -3.2, y: -0.82, z: -12.0, ry: 0.35, s: 0.88 },
    { file: './models/space/solar.glb',     x:  6.8, y: -0.82, z:  8.6, ry: -2.65, s: 0.86 },
    // Dramatic Horizon Planets
    { file: './models/space/planet1.glb',   x: -18,  y:  9.2,  z: -23,  ry:  0.30, s: 2.0  },
    { file: './models/space/planet2.glb',   x:  21,  y: 11.0,  z: -25,  ry:  1.10, s: 1.75 },
    // Geological rock clusters (13 KB cached once!)
    { file: './models/space/rock.glb',      x: -12.4, y: -0.82, z:  1.8, ry:  0.20, s: 0.95 },
    { file: './models/space/rock.glb',      x:  12.6, y: -0.82, z: -1.6, ry:  1.80, s: 1.05 },
    { file: './models/space/rock.glb',      x:  -9.6, y: -0.82, z:  9.6, ry:  2.40, s: 0.88 },
    { file: './models/space/rock.glb',      x:   9.8, y: -0.82, z:  9.8, ry:  0.90, s: 0.92 }
  ];
  placeCachedGLBProps(sLoader, props, { groundAlign: false });
}

function addRpgBattlefieldProps() {
  scene.background = new THREE.Color('#7ca382');
  scene.fog = new THREE.FogExp2('#6d9470', 0.011);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#3f7036');
  groundMesh.material.roughness = 0.90;
  groundMesh.material.needsUpdate = true;

  const rLoader = sharedPropLoader;
  const props = [
    { file: './models/rpg/barracks.glb', x: -12.6, y: -0.82, z: -3.2, ry:  0.45, s: 4.40 },
    { file: './models/rpg/barracks.glb', x:  13.2, y: -0.82, z: -12.2, ry: -0.60, s: 4.20 },
    { file: './models/rpg/archery.glb',  x:  12.6, y: -0.82, z:  3.2, ry: -2.60, s: 4.40 },
    { file: './models/rpg/temple.glb',   x: -12.4, y: -0.82, z:  7.8, ry:  0.90, s: 4.20 },
    { file: './models/rpg/mine.glb',     x:  12.4, y: -0.82, z: -6.8, ry: -2.10, s: 4.40 },
    { file: './models/rpg/tower.glb',    x:  -8.6, y: -0.82, z: -8.6, ry:  0.60, s: 4.80 },
    { file: './models/rpg/tower.glb',    x:   8.6, y: -0.82, z: -8.6, ry: -0.60, s: 4.80 },
    { file: './models/rpg/tower.glb',    x:  -8.6, y: -0.82, z:  8.6, ry:  2.50, s: 4.80 },
    { file: './models/rpg/tower.glb',    x:   8.6, y: -0.82, z:  8.6, ry: -2.50, s: 4.80 },
    { file: './models/rpg/gold.glb',     x:   8.2, y: -0.82, z: -3.0, ry:  0.40, s: 3.20 },
    { file: './models/rpg/gold.glb',     x: -13.6, y: -0.82, z: -12.4, ry: 0.90, s: 3.40 },
    { file: './models/rpg/pines.glb',    x:  -9.6, y: -0.82, z:  11.8, ry:  0.20, s: 5.40 },
    { file: './models/rpg/pines.glb',    x:  -4.6, y: -0.82, z: -14.8, ry:  1.10, s: 5.60 },
    { file: './models/rpg/pines.glb',    x: -16.8, y: -0.82, z:  -4.6, ry:  0.70, s: 5.80 },
    { file: './models/rpg/trees.glb',    x:   9.6, y: -0.82, z: -11.6, ry:  1.40, s: 5.40 },
    { file: './models/rpg/trees.glb',    x:   4.6, y: -0.82, z: -14.8, ry:  2.20, s: 5.60 },
    { file: './models/rpg/trees.glb',    x:  16.8, y: -0.82, z:   5.2, ry: -1.10, s: 5.80 },
    { file: './models/rpg/barrel.glb',   x:  -7.4, y: -0.82, z:  2.6, ry:  0.30, s: 2.80 },
    { file: './models/rpg/barrel.glb',   x:   7.4, y: -0.82, z:  2.6, ry:  1.40, s: 2.80 }
  ];
  placeCachedGLBProps(rLoader, props);
}

function addCubeBattlefieldProps() {
  scene.background = new THREE.Color('#86b5c4');
  scene.fog = new THREE.FogExp2('#7ba8b8', 0.011);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#559e42');
  groundMesh.material.roughness = 0.88;
  groundMesh.material.needsUpdate = true;

  const cLoader = sharedPropLoader;
  const props = [
    { file: './models/cube/tree1.glb',    x:  -9.6, y: -0.82, z: -3.0,  ry:  0.40, s: 1.55 },
    { file: './models/cube/tree2.glb',    x:   9.6, y: -0.82, z:  3.0,  ry: -1.80, s: 1.55 },
    { file: './models/cube/tree1.glb',    x:  -9.0, y: -0.82, z:  8.0,  ry:  1.10, s: 1.65 },
    { file: './models/cube/tree2.glb',    x:   9.0, y: -0.82, z: -8.0,  ry: -0.60, s: 1.65 },
    { file: './models/cube/tree1.glb',    x: -13.8, y: -0.82, z: -11.4, ry:  0.25, s: 1.95 },
    { file: './models/cube/tree2.glb',    x:  13.8, y: -0.82, z: -11.4, ry: -0.35, s: 1.95 },
    { file: './models/cube/tree1.glb',    x:  -5.4, y: -0.82, z: -13.8, ry:  1.45, s: 1.85 },
    { file: './models/cube/tree2.glb',    x:   5.4, y: -0.82, z: -13.8, ry: -1.25, s: 1.85 },
    { file: './models/cube/deadtree.glb', x:  -7.4, y: -0.82, z: -7.8,  ry:  0.30, s: 1.45 },
    { file: './models/cube/deadtree.glb', x:  14.2, y: -0.82, z:  6.4,  ry:  2.10, s: 1.65 },
    { file: './models/cube/crystal.glb',  x:   7.4, y: -0.82, z:  7.2,  ry:  0.50, s: 1.40 },
    { file: './models/cube/crystal.glb',  x:  -6.8, y: -0.82, z:  2.4,  ry: -0.80, s: 1.30 },
    { file: './models/cube/crystal.glb',  x:   0.0, y: -0.82, z: -11.8, ry:  0.40, s: 1.70 },
    { file: './models/cube/rock1.glb',    x:   6.8, y: -0.82, z: -2.4,  ry:  0.90, s: 1.45 },
    { file: './models/cube/rock2.glb',    x: -11.4, y: -0.82, z:  1.4,  ry:  0.20, s: 1.55 },
    { file: './models/cube/rock1.glb',    x:  11.8, y: -0.82, z: -2.0,  ry:  1.30, s: 1.60 },
    { file: './models/cube/cart.glb',     x:   7.0, y: -0.82, z:  2.6,  ry: -0.60, s: 1.25 },
    { file: './models/cube/cart.glb',     x:  -8.4, y: -0.82, z: -10.8, ry:  0.55, s: 1.20 },
    { file: './models/cube/chest.glb',    x:  -6.4, y: -0.82, z: -2.2,  ry:  0.50, s: 1.18 },
    { file: './models/cube/sheep.glb',    x:   6.6, y: -0.82, z: -5.6,  ry: -2.10, s: 1.08 },
    { file: './models/cube/sheep.glb',    x:   8.2, y: -0.82, z: -6.4,  ry: -1.60, s: 0.98 }
  ];
  placeCachedGLBProps(cLoader, props);
}

function addAdvBattlefieldProps() {
  scene.background = new THREE.Color('#6b5f55');
  scene.fog = new THREE.FogExp2('#5c524a', 0.012);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#3d3a42');
  groundMesh.material.roughness = 0.88;
  groundMesh.material.needsUpdate = true;

  const aLoader = sharedPropLoader;
  const props = [
    { file: './models/adv/arch.glb',         x:   0.0, y: -0.82, z: -11.6, ry:  0.00, s: 1.50 },
    { file: './models/adv/arch_door.glb',    x: -11.4, y: -0.82, z:   0.0, ry:  1.57, s: 1.38 },
    { file: './models/adv/arch_door.glb',    x:  11.4, y: -0.82, z:   0.0, ry: -1.57, s: 1.38 },
    { file: './models/adv/statue_horse.glb', x:  -9.6, y: -0.82, z:  -8.6, ry:  0.65, s: 1.10 },
    { file: './models/adv/statue_horse.glb', x:   9.6, y: -0.82, z:  -8.6, ry: -0.65, s: 1.10 },
    { file: './models/adv/statue_horse.glb', x:  -9.6, y: -0.82, z:   8.6, ry:  2.45, s: 1.05 },
    { file: './models/adv/statue_horse.glb', x:   9.6, y: -0.82, z:   8.6, ry: -2.45, s: 1.05 },
    { file: './models/adv/column.glb',       x:  -5.6, y: -0.82, z: -11.2, ry:  0.00, s: 1.25 },
    { file: './models/adv/column.glb',       x:   5.6, y: -0.82, z: -11.2, ry:  0.00, s: 1.25 },
    { file: './models/adv/column.glb',       x:  -8.2, y: -0.82, z:   8.4, ry:  0.00, s: 1.20 },
    { file: './models/adv/column.glb',       x:   8.2, y: -0.82, z:  -8.4, ry:  0.00, s: 1.20 },
    { file: './models/adv/banner.glb',       x:  10.8, y: -0.82, z:  -3.6, ry: -1.57, s: 1.22 },
    { file: './models/adv/banner.glb',       x:  10.8, y: -0.82, z:   3.6, ry: -1.57, s: 1.22 },
    { file: './models/adv/banner.glb',       x: -10.8, y: -0.82, z:  -3.6, ry:  1.57, s: 1.22 },
    { file: './models/adv/wall.glb',         x: -11.0, y: -0.82, z:   5.6, ry:  1.57, s: 1.55 },
    { file: './models/adv/wall.glb',         x:  11.0, y: -0.82, z:   5.6, ry: -1.57, s: 1.55 },
    { file: './models/adv/chest_gold.glb',   x:  -7.4, y: -0.82, z:  -2.6, ry:  0.60, s: 1.22 },
    { file: './models/adv/coin_pile.glb',    x:  -7.6, y: -0.82, z:  -4.2, ry:  0.30, s: 1.15 },
    { file: './models/adv/pedestal.glb',     x:   7.6, y: -0.82, z:  -2.6, ry:  0.40, s: 1.12 },
    { file: './models/adv/woodfire.glb',     x:  -7.2, y: -0.82, z:   2.6, ry:  0.00, s: 1.32 },
    { file: './models/adv/woodfire.glb',     x:   7.2, y: -0.82, z:   2.6, ry:  0.00, s: 1.32 },
    { file: './models/adv/torch.glb',        x:  -4.4, y: -0.82, z: -10.2, ry:  0.00, s: 1.25 },
    { file: './models/adv/torch.glb',        x:   4.4, y: -0.82, z: -10.2, ry:  0.00, s: 1.25 },
    { file: './models/adv/table_big.glb',    x:  10.4, y: -0.82, z:   0.0, ry:  0.00, s: 1.10 },
    { file: './models/adv/barrel.glb',       x:  -8.6, y: -0.82, z:   4.6, ry:  0.30, s: 1.15 },
    { file: './models/adv/crate.glb',        x:   8.6, y: -0.82, z:  -4.8, ry:  0.50, s: 1.10 }
  ];
  placeCachedGLBProps(aLoader, props, { groundAlign: true });
}

function addBlockyBattlefieldProps() {
  scene.background = new THREE.Color('#86a6be');
  scene.fog = new THREE.FogExp2('#7998b0', 0.011);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#5a8f49');
  groundMesh.material.roughness = 0.88;
  groundMesh.material.needsUpdate = true;

  const bLoader = sharedPropLoader;
  const props = [
    { file: './models/blocky/pointy_tower.glb', x:  -9.8, y: -0.82, z:  -8.6, ry:  0.40, s: 1.45 },
    { file: './models/blocky/pointy_tower.glb', x:   9.8, y: -0.82, z:   8.6, ry: -2.60, s: 1.45 },
    { file: './models/blocky/large_tower.glb',  x:  -9.8, y: -0.82, z:   8.6, ry:  0.80, s: 1.45 },
    { file: './models/blocky/square_tower.glb', x:   9.8, y: -0.82, z:  -8.6, ry: -1.20, s: 1.45 },
    { file: './models/blocky/watch_tower.glb',  x: -11.2, y: -0.82, z:   0.0, ry:  1.57, s: 1.45 },
    { file: './models/blocky/wall_gate.glb',    x:   0.0, y: -0.82, z: -11.6, ry:  0.00, s: 2.20 },
    { file: './models/blocky/wall_bricks.glb',  x:  11.0, y: -0.82, z:  -3.2, ry:  1.57, s: 2.10 },
    { file: './models/blocky/wall_bricks.glb',  x:  11.0, y: -0.82, z:   3.2, ry:  1.57, s: 2.10 },
    { file: './models/blocky/bridge.glb',       x:   0.0, y: -0.82, z:  10.8, ry:  0.00, s: 2.00 },
    { file: './models/blocky/well.glb',          x:  -7.4, y: -0.82, z:  -2.6, ry:  0.50, s: 2.20 },
    { file: './models/blocky/dummy.glb',         x:   7.4, y: -0.82, z:  -2.6, ry: -0.60, s: 1.60 },
    { file: './models/blocky/dummy.glb',         x:  -7.4, y: -0.82, z:   5.2, ry:  0.40, s: 1.60 },
    { file: './models/blocky/target.glb',        x:   7.6, y: -0.82, z:   2.6, ry: -1.20, s: 1.80 },
    { file: './models/blocky/target.glb',        x:   7.6, y: -0.82, z:  -5.2, ry: -0.90, s: 1.80 },
    { file: './models/blocky/banner.glb',        x:  -7.2, y: -0.82, z:   2.6, ry:  1.57, s: 2.20 },
    { file: './models/blocky/banner.glb',        x:   7.2, y: -0.82, z:   0.0, ry: -1.57, s: 2.20 },
    { file: './models/blocky/simple_tower.glb',  x:  -6.4, y: -0.82, z: -10.8, ry:  0.20, s: 1.40 },
    { file: './models/blocky/small_tower.glb',   x:   6.4, y: -0.82, z: -10.8, ry: -0.20, s: 1.40 },
    { file: './models/blocky/tall_wall.glb',     x: -11.0, y: -0.82, z:  -4.2, ry:  1.57, s: 2.10 },
    { file: './models/blocky/wall_entrance.glb', x: -11.0, y: -0.82, z:   4.2, ry:  1.57, s: 2.10 },
    { file: './models/blocky/tunnel.glb',        x:  -5.8, y: -0.82, z:  10.8, ry:  0.00, s: 1.80 },
    { file: './models/blocky/door.glb',          x:   5.8, y: -0.82, z:  10.8, ry:  0.00, s: 1.80 }
  ];
  placeCachedGLBProps(bLoader, props, { groundAlign: true });
}

function addWizBattlefieldProps() {
  scene.background = new THREE.Color('#201836');
  scene.fog = new THREE.FogExp2('#231a3a', 0.013);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#2c2738');
  groundMesh.material.roughness = 0.88;
  groundMesh.material.needsUpdate = true;

  const wLoader = sharedPropLoader;
  const props = [
    { file: './models/wizard/clock_tower.glb', x:  -9.8, y: -0.82, z:  -9.4, ry:  0.40, s: 0.50 },
    { file: './models/wizard/clock_tower.glb', x:   9.8, y: -0.82, z:  -9.4, ry: -0.40, s: 0.50 },
    { file: './models/wizard/clock_tower.glb', x:  10.8, y: -0.82, z:   9.8, ry: -2.60, s: 0.44 },
    { file: './models/wizard/house1.glb',      x: -11.6, y: -0.82, z:  -2.2, ry:  1.57, s: 0.52 },
    { file: './models/wizard/house2.glb',      x:  11.6, y: -0.82, z:   2.2, ry: -1.57, s: 0.52 },
    { file: './models/wizard/house2.glb',      x: -12.8, y: -0.82, z:  -9.8, ry:  0.65, s: 0.48 },
    { file: './models/wizard/house1.glb',      x:  12.8, y: -0.82, z:  -9.8, ry: -0.65, s: 0.48 },
    { file: './models/wizard/gate.glb',        x:   0.0, y: -0.82, z: -11.0, ry:  0.00, s: 1.28 },
    { file: './models/wizard/fence.glb',       x:  -5.4, y: -0.82, z: -11.0, ry:  0.00, s: 0.92 },
    { file: './models/wizard/fence.glb',       x:   5.4, y: -0.82, z: -11.0, ry:  0.00, s: 0.92 },
    { file: './models/wizard/fence.glb',       x:  -9.4, y: -0.82, z:  11.0, ry:  0.00, s: 0.90 },
    { file: './models/wizard/fence.glb',       x:   9.4, y: -0.82, z:  11.0, ry:  0.00, s: 0.90 },
    { file: './models/wizard/tree.glb',        x:  -9.4, y: -0.82, z:   8.4, ry:  0.60, s: 0.68 },
    { file: './models/wizard/tree.glb',        x:   9.4, y: -0.82, z:   5.8, ry: -0.80, s: 0.68 },
    { file: './models/wizard/tree.glb',        x:  -6.4, y: -0.82, z: -14.2, ry:  1.40, s: 0.78 },
    { file: './models/wizard/tree.glb',        x:   6.4, y: -0.82, z: -14.2, ry: -1.20, s: 0.78 },
    { file: './models/wizard/cross_light.glb', x:  -6.8, y: -0.82, z:   2.6, ry:  1.57, s: 0.44 },
    { file: './models/wizard/cross_light.glb', x:   6.8, y: -0.82, z:  -2.6, ry: -1.57, s: 0.44 },
    { file: './models/wizard/cross_light.glb', x:  -6.8, y: -0.82, z:  -5.4, ry:  1.20, s: 0.44 },
    { file: './models/wizard/grave.glb',       x:  -7.2, y: -0.82, z:  -3.2, ry:  0.30, s: 0.46 },
    { file: './models/wizard/grave.glb',       x:  -8.4, y: -0.82, z:  -4.2, ry:  0.15, s: 0.42 },
    { file: './models/wizard/coffin.glb',      x:   7.0, y: -0.82, z:   3.2, ry: -0.50, s: 0.85 },
    { file: './models/wizard/rock.glb',        x:  -6.4, y: -0.82, z:   6.4, ry:  0.40, s: 1.40 },
    { file: './models/wizard/rock.glb',        x:   6.4, y: -0.82, z:  -6.4, ry: -1.10, s: 1.40 }
  ];
  placeCachedGLBProps(wLoader, props, { groundAlign: true });
}

function addTacticalBattlefieldProps() {
  // Bright overcast daylight city sky + soft aerial perspective haze (zero dark black silhouettes!)
  scene.background = new THREE.Color('#869cb3');
  scene.fog = new THREE.FogExp2('#8096ac', 0.0115);
  groundMesh.material.map = null;
  groundMesh.material.normalMap = null;
  groundMesh.material.color.set('#48505c');
  groundMesh.material.roughness = 0.90;
  groundMesh.material.needsUpdate = true;

  // Swap board slab from muddy brown soil to sleek architectural concrete plaza base
  slabMat.map = concreteDiff || null;
  slabMat.normalMap = concreteNor || null;
  slabMat.color.set('#7a8492');
  slabMat.roughness = 0.86;
  slabMat.metalness = 0.06;
  slabMat.needsUpdate = true;
  rimMesh.material.color.set('#313844');

  // Hide muddy default sandbags on the modern urban plaza? Keep clean corner concrete rim
  const tLoader = sharedPropLoader;
  const tacFiles = [
    './models/tactical/b1_large.glb',
    './models/tactical/b2_large.glb',
    './models/tactical/b3_big.glb',
    './models/tactical/b1_small.glb',
    './models/tactical/b2_small.glb',
    './models/tactical/b3_small.glb',
    './models/tactical/b4.glb',
    './models/tactical/house1.glb',
    './models/tactical/house2.glb'
  ];

  // Ring 1 — strictly inside the 4 sidewalk city blocks (ZERO overlap on x=0 or z=0 roads, |x|>=7.2 & |z|>=7.2!)
  const props = [
    // NW Quadrant (back-left)
    { file: tacFiles[0], x:  -7.8, y: -0.82, z: -12.6, ry:  0.00, s: 0.78 },
    { file: tacFiles[7], x: -13.4, y: -0.82, z: -12.6, ry:  0.00, s: 0.88 },
    { file: tacFiles[1], x: -12.8, y: -0.82, z:  -7.6, ry:  1.57, s: 0.78 },
    // NE Quadrant (back-right)
    { file: tacFiles[2], x:   7.8, y: -0.82, z: -12.6, ry:  0.00, s: 0.78 },
    { file: tacFiles[8], x:  13.4, y: -0.82, z: -12.6, ry:  0.00, s: 0.88 },
    { file: tacFiles[3], x:  12.8, y: -0.82, z:  -7.6, ry: -1.57, s: 0.78 },
    // SW Quadrant (front-left)
    { file: tacFiles[6], x: -12.8, y: -0.82, z:   7.6, ry:  1.57, s: 0.78 },
    { file: tacFiles[8], x: -11.4, y: -0.82, z:  13.0, ry:  Math.PI, s: 0.84 },
    // SE Quadrant (front-right)
    { file: tacFiles[4], x:  12.8, y: -0.82, z:   7.6, ry: -1.57, s: 0.78 },
    { file: tacFiles[7], x:  11.4, y: -0.82, z:  13.0, ry:  Math.PI, s: 0.84 }
  ];

  // Ring 2 — mid-city blocks strictly cleared outside both road corridors (|x|>=7.8 && |z|>=7.8!)
  const ring2Count = gfxCfg.quality === 'low' ? 16 : 24;
  for (let i = 0; i < ring2Count; i++) {
    const ang = (i / ring2Count) * Math.PI * 2 + 0.14;
    const tx = Math.cos(ang) * 22.0;
    const tz = Math.sin(ang) * 22.0;
    if (Math.abs(tx) < 7.8 || Math.abs(tz) < 7.8) continue;
    const f = tacFiles[(i * 5 + 2) % tacFiles.length];
    const isTall = f.includes('large') || f.includes('big');
    props.push({
      file: f,
      x: tx,
      y: -0.82,
      z: tz,
      ry: Math.atan2(-tx, -tz),
      s: isTall ? 0.92 : 0.88
    });
  }

  // Ring 3 — outer city skyline strictly cleared outside both roads (desktop/balanced+ only)
  if (gfxCfg.quality !== 'low') {
    const ring3Count = 16;
    for (let i = 0; i < ring3Count; i++) {
      const ang = (i / ring3Count) * Math.PI * 2 + 0.07;
      const r = 31.0 + ((i % 3) * 3.0);
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      if (Math.abs(tx) < 8.4 || Math.abs(tz) < 8.4) continue;
      const f = tacFiles[(i * 3 + 1) % tacFiles.length];
      props.push({
        file: f,
        x: tx,
        y: -0.82,
        z: tz,
        ry: Math.atan2(-tx, -tz),
        s: f.includes('large') || f.includes('big') ? 1.08 : 0.98
      });
    }
  }

  placeCachedGLBProps(tLoader, props, { groundAlign: true });
}

const activeBoardThemeId = isPirateBoardMode ? 'board-pirate'
  : isZombieBoardMode ? 'board-zombie'
  : isSpaceBoardMode ? 'board-space'
  : isRpgBoardMode ? 'board-rpg'
  : isCubeBoardMode ? 'board-cube'
  : isAdvBoardMode ? 'board-adv'
  : isBlockyBoardMode ? 'board-blocky'
  : isWizBoardMode ? 'board-wiz'
  : isTacticalBoardMode ? 'board-tactical'
  : 'default';

if (isPirateBoardMode) addPirateBattlefieldProps();
else if (isZombieBoardMode) addZombieBattlefieldProps();
else if (isSpaceBoardMode) addSpaceBattlefieldProps();
else if (isRpgBoardMode) addRpgBattlefieldProps();
else if (isCubeBoardMode) addCubeBattlefieldProps();
else if (isAdvBoardMode) addAdvBattlefieldProps();
else if (isBlockyBoardMode) addBlockyBattlefieldProps();
else if (isWizBoardMode) addWizBattlefieldProps();
else if (isTacticalBoardMode) addTacticalBattlefieldProps();
else addBattlefieldTanks();

// Apply unique procedural 512x512 ground texture & 3D perimeter dressing AFTER theme prop setup
// so none of the add*BattlefieldProps() calls overwrite groundMesh.material.map back to null!
let arenaAnimatedNodes = [];
let ambientParticles = null;
const activeThemeFx = THEME_FX_META[activeBoardThemeId] || THEME_FX_META['default'];
warzoneAudio.setArenaTheme(activeBoardThemeId);
if (activeBoardThemeId !== 'default' && THEME_GROUND_META[activeBoardThemeId]) {
  // Replace default military sandbags/barrels/radar dish with bespoke themed arena!
  defaultCornerPropsGroup.visible = false;
  const arena = buildThemedArenaFrame(activeBoardThemeId, {
    boardSpan: BOARD_SPAN,
    slabMat,
    rimMat: rimMesh.material,
    lightTileMat,
    darkTileMats,
    isLowGfx: gfxCfg.quality === 'low'
  });
  slabGroup.add(arena.group);
  arenaAnimatedNodes = arena.animatedNodes || [];

  const gMeta = THEME_GROUND_META[activeBoardThemeId];
  const gTex = getThemeGroundTexture(activeBoardThemeId);
  if (gTex) {
    groundMesh.material.map = gTex;
    groundMesh.material.normalMap = null;
    groundMesh.material.color.set('#ffffff');
    groundMesh.material.roughness = gMeta.roughness;
    groundMesh.material.metalness = gMeta.metalness;
    groundMesh.material.needsUpdate = true;
  }
  const dressing = buildThemeGroundDressing(activeBoardThemeId, {
    groundY: -0.82,
    isLowGfx: gfxCfg.quality === 'low'
  });
  scene.add(dressing);
}

// Single-draw-call ambient arena particles (0 overhead on Low graphics!)
ambientParticles = buildAmbientArenaParticles(activeBoardThemeId, {
  quality: currentGfxQuality,
  groundY: -0.82
});
if (ambientParticles?.points) scene.add(ambientParticles.points);

// Last-move glow pads (always shows where the previous move started & landed!)
const lastMovePadGeo = new THREE.PlaneGeometry(TILE_SIZE - 0.08, TILE_SIZE - 0.08);
const lastMoveFromMat = new THREE.MeshBasicMaterial({
  color: activeThemeFx.lastMoveColor,
  transparent: true,
  opacity: 0.22,
  depthWrite: false
});
const lastMoveToMat = new THREE.MeshBasicMaterial({
  color: activeThemeFx.lastMoveColor,
  transparent: true,
  opacity: 0.34,
  depthWrite: false
});
const lastMoveFromPad = new THREE.Mesh(lastMovePadGeo, lastMoveFromMat);
lastMoveFromPad.rotation.x = -Math.PI / 2;
lastMoveFromPad.position.y = 0.086;
lastMoveFromPad.visible = false;
slabGroup.add(lastMoveFromPad);

const lastMoveToPad = new THREE.Mesh(lastMovePadGeo, lastMoveToMat);
lastMoveToPad.rotation.x = -Math.PI / 2;
lastMoveToPad.position.y = 0.087;
lastMoveToPad.visible = false;
slabGroup.add(lastMoveToPad);

function setLastMovePads(fr, fc, tr, tc) {
  lastMoveFromPad.position.set((fc - 3.5) * TILE_SIZE, 0.086, (fr - 3.5) * TILE_SIZE);
  lastMoveToPad.position.set((tc - 3.5) * TILE_SIZE, 0.087, (tr - 3.5) * TILE_SIZE);
  lastMoveFromPad.visible = true;
  lastMoveToPad.visible = true;
}
function clearLastMovePads() {
  lastMoveFromPad.visible = false;
  lastMoveToPad.visible = false;
}

// Desktop hover highlight ring & subtle piece landing pulse ring (reused, zero allocs)
const hoverTileMat = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.32,
  depthWrite: false
});
const hoverTileRing = new THREE.Mesh(new THREE.RingGeometry(0.40, 0.48, 28), hoverTileMat);
hoverTileRing.rotation.x = -Math.PI / 2;
hoverTileRing.position.y = 0.091;
hoverTileRing.visible = false;
slabGroup.add(hoverTileRing);

const landingPulseMat = new THREE.MeshBasicMaterial({
  color: activeThemeFx.lastMoveColor,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0,
  depthWrite: false
});
const landingPulseRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.38, 28), landingPulseMat);
landingPulseRing.rotation.x = -Math.PI / 2;
landingPulseRing.position.y = 0.094;

// ==================== FLOATING PIECE-JOB HOLOGRAM BADGE (DESKTOP HOVER & MOBILE TAP TOGGLE) ====================
const PIECE_ROLE_META = {
  K: { label: 'KING',   glyph: '♚', fallbackH: 1.48 },
  Q: { label: 'QUEEN',  glyph: '♛', fallbackH: 1.40 },
  R: { label: 'ROOK',   glyph: '♜', fallbackH: 1.32 },
  B: { label: 'BISHOP', glyph: '♝', fallbackH: 1.28 },
  N: { label: 'KNIGHT', glyph: '♞', fallbackH: 1.26 },
  P: { label: 'PAWN',   glyph: '♟', fallbackH: 1.12 }
};
const JOB_BADGE_BASE_SCALE = 0.98;
const jobBadgeTexCache = new Map();
function getJobBadgeTexture(code) {
  if (jobBadgeTexCache.has(code)) return jobBadgeTexCache.get(code);
  const team = code[0] === 'b' ? 'b' : 'w';
  const role = code[1] || 'P';
  const meta = PIECE_ROLE_META[role] || PIECE_ROLE_META.P;
  const accent = team === 'w' ? '#fde047' : '#fb7185';
  const glyphFill = team === 'w' ? '#fef9c3' : '#ffe4e6';
  const fillBg = team === 'w' ? 'rgba(9, 14, 24, 0.96)' : 'rgba(24, 10, 16, 0.96)';
  const outlineDark = '#020617';

  // High-DPI 512x512 backing canvas (2x oversampled over 256x256 logical space)
  // so icons & labels stay razor-sharp on laptops AND high-DPR phones.
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.save();
  ctx.scale(2, 2);

  // Subtle dark contact halo (keeps bright arenas from washing out the badge without blurring text)
  const rg = ctx.createRadialGradient(128, 114, 48, 128, 114, 118);
  rg.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
  rg.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp rounded badge body (fallback to rect on very old Android WebViews)
  const bx = 34, by = 24, bw = 188, bh = 176, br = 30;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, br);
  else ctx.rect(bx, by, bw, bh);
  ctx.fillStyle = fillBg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Inner dark hairline for extra edge sharpness against bright skies/lights
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(bx + 5, by + 5, bw - 10, bh - 10, br - 5);
  else ctx.rect(bx + 5, by + 5, bw - 10, bh - 10);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  // Solid downward pointer triangle anchored cleanly to the badge
  ctx.beginPath();
  ctx.moveTo(106, by + bh - 3);
  ctx.lineTo(150, by + bh - 3);
  ctx.lineTo(128, by + bh + 30);
  ctx.closePath();
  ctx.fillStyle = fillBg;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // Cleanly mask the top seam of the triangle inside the pill
  ctx.fillStyle = fillBg;
  ctx.fillRect(108, by + bh - 6, 40, 8);

  // Bold FILLED chess silhouette (avoids thin hollow Unicode outlines that blur on mobile)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 104px "Segoe UI Symbol", "Noto Sans Symbols 2", "Apple Symbols", serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = outlineDark;
  ctx.strokeText(meta.glyph, 128, 95);
  ctx.fillStyle = glyphFill;
  ctx.fillText(meta.glyph, 128, 95);

  // High-contrast crisp uppercase role label (no blur shadow!)
  ctx.font = '900 32px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = outlineDark;
  ctx.strokeText(meta.label, 128, 168);
  ctx.fillStyle = accent;
  ctx.fillText(meta.label, 128, 168);

  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  // Disable mipmap downsampling so thin edges and letters stay sharp at every zoom/angle
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function') {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.needsUpdate = true;
  jobBadgeTexCache.set(code, tex);
  return tex;
}

const jobBadgeMat = new THREE.SpriteMaterial({
  transparent: true,
  opacity: 0,
  depthTest: false,
  depthWrite: false
});
const jobBadgeSprite = new THREE.Sprite(jobBadgeMat);
jobBadgeSprite.visible = false;
jobBadgeSprite.renderOrder = 999;
jobBadgeSprite.scale.set(JOB_BADGE_BASE_SCALE, JOB_BADGE_BASE_SCALE, 1);
scene.add(jobBadgeSprite);

const jobBadgeState = {
  hoverCoord: null,   // { r, c } on desktop mouse hover
  pinnedCoord: null,  // { r, c } on mobile tap / desktop click (toggle off on repeat tap)
  activeCode: null,
  activeCoord: null,
  anchorX: 0,
  anchorY: 1.4,
  anchorZ: 0,
  progress: 0,        // 0 = hidden, 1 = fully shown
  target: 0,          // 0 or 1
  age: 0,
  lastHoverProbeMs: 0
};
const _jobBadgeTmpBox = new THREE.Box3();

function measurePieceHeadY(row, col, code) {
  const role = code?.[1] || 'P';
  const fallback = (PIECE_ROLE_META[role]?.fallbackH || 1.28) + 0.42;
  const mesh = pieceGrid[row]?.[col];
  if (!mesh || !mesh.visible) return fallback;
  _jobBadgeTmpBox.setFromObject(mesh);
  if (!isFinite(_jobBadgeTmpBox.max.y)) return fallback;
  return Math.max(1.05, Math.min(2.65, _jobBadgeTmpBox.max.y + 0.44));
}

function refreshJobBadgeTarget() {
  const chosen = jobBadgeState.hoverCoord || jobBadgeState.pinnedCoord;
  if (!chosen) {
    jobBadgeState.target = 0;
    jobBadgeState.activeCoord = null;
    return;
  }
  const code = gameState.board[chosen.r]?.[chosen.c];
  if (!code) {
    if (jobBadgeState.hoverCoord && jobBadgeState.hoverCoord.r === chosen.r && jobBadgeState.hoverCoord.c === chosen.c) {
      jobBadgeState.hoverCoord = null;
    }
    if (jobBadgeState.pinnedCoord && jobBadgeState.pinnedCoord.r === chosen.r && jobBadgeState.pinnedCoord.c === chosen.c) {
      jobBadgeState.pinnedCoord = null;
    }
    jobBadgeState.target = 0;
    jobBadgeState.activeCoord = null;
    return;
  }
  const changedPiece =
    !jobBadgeState.activeCoord ||
    jobBadgeState.activeCoord.r !== chosen.r ||
    jobBadgeState.activeCoord.c !== chosen.c ||
    jobBadgeState.activeCode !== code;

  jobBadgeState.activeCoord = { r: chosen.r, c: chosen.c };
  jobBadgeState.activeCode = code;
  jobBadgeState.anchorX = (chosen.c - 3.5) * TILE_SIZE;
  jobBadgeState.anchorZ = (chosen.r - 3.5) * TILE_SIZE;
  jobBadgeState.anchorY = measurePieceHeadY(chosen.r, chosen.c, code);
  jobBadgeMat.map = getJobBadgeTexture(code);
  jobBadgeMat.needsUpdate = true;

  if (changedPiece) {
    // Re-trigger snappy pop-in bounce when switching to a new piece
    jobBadgeState.progress = Math.min(jobBadgeState.progress, 0.18);
    jobBadgeState.age = 0;
  }
  jobBadgeState.target = 1;
  jobBadgeSprite.visible = true;
}

function setHoverPieceBadge(row, col) {
  if (row == null || col == null) {
    if (!jobBadgeState.hoverCoord) return;
    jobBadgeState.hoverCoord = null;
    refreshJobBadgeTarget();
    return;
  }
  if (jobBadgeState.hoverCoord && jobBadgeState.hoverCoord.r === row && jobBadgeState.hoverCoord.c === col) return;
  jobBadgeState.hoverCoord = { r: row, c: col };
  refreshJobBadgeTarget();
}

function togglePinnedPieceBadge(row, col) {
  if (jobBadgeState.pinnedCoord && jobBadgeState.pinnedCoord.r === row && jobBadgeState.pinnedCoord.c === col) {
    // Clicking/tapping the SAME piece again hides the badge cleanly!
    jobBadgeState.pinnedCoord = null;
    jobBadgeState.hoverCoord = null;
    refreshJobBadgeTarget();
    return false;
  }
  jobBadgeState.pinnedCoord = { r: row, c: col };
  refreshJobBadgeTarget();
  return true;
}

function clearPieceJobBadge(clearHover = true) {
  jobBadgeState.pinnedCoord = null;
  if (clearHover) jobBadgeState.hoverCoord = null;
  refreshJobBadgeTarget();
}

function updateJobBadgeAnimation(dt, elapsed) {
  if (!jobBadgeSprite.visible && jobBadgeState.target === 0) return;
  const speed = jobBadgeState.target === 1 ? 6.2 : 7.0;
  if (jobBadgeState.target === 1) {
    jobBadgeState.progress = Math.min(1, jobBadgeState.progress + dt * speed);
    jobBadgeState.age += dt;
  } else {
    jobBadgeState.progress = Math.max(0, jobBadgeState.progress - dt * speed);
  }
  const p = jobBadgeState.progress;
  if (p <= 0.001 && jobBadgeState.target === 0) {
    jobBadgeSprite.visible = false;
    jobBadgeMat.opacity = 0;
    return;
  }
  // Spring overshoot on pop-in, smooth gentle shrink on exit
  let scale;
  let yLift;
  if (jobBadgeState.target === 1) {
    const easeOutBack = p < 1 ? (1 + 2.1 * Math.pow(p - 1, 3) + 1.1 * Math.pow(p - 1, 2)) : 1;
    const breathe = 1 + Math.sin(elapsed * 3.4) * 0.022;
    scale = JOB_BADGE_BASE_SCALE * Math.max(0.2, easeOutBack) * breathe;
    yLift = (1 - p) * -0.14 + Math.sin(elapsed * 3.0) * 0.045;
  } else {
    scale = JOB_BADGE_BASE_SCALE * (0.58 + 0.42 * p);
    yLift = (1 - p) * 0.08;
  }
  jobBadgeSprite.scale.set(scale, scale, 1);
  jobBadgeSprite.position.set(jobBadgeState.anchorX, jobBadgeState.anchorY + yLift, jobBadgeState.anchorZ);
  jobBadgeMat.opacity = Math.min(1, p * 1.18);
}
landingPulseRing.visible = false;
slabGroup.add(landingPulseRing);
let landingPulseLife = 0;

function spawnLandingPulse(r, c) {
  if (gfxCfg.quality === 'low') return;
  landingPulseRing.position.set((c - 3.5) * TILE_SIZE, 0.094, (r - 3.5) * TILE_SIZE);
  landingPulseRing.scale.setScalar(0.75);
  landingPulseRing.visible = true;
  landingPulseLife = 0.38;
  markSceneActive();
}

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

  if (gfxCfg.extraLights) {
    const lantern = new THREE.PointLight('#ffb347', 1.8, 5);
    lantern.position.set(0, 0.45, 0.1);
    chowki.add(lantern);
  }

  chowki.position.set(x, 0, z);
  chowki.rotation.y = rotY;
  scene.add(chowki);
  return flag;
}
let playerChowkiFlag = null;
if (activeBoardThemeId === 'default') {
  playerChowkiFlag = buildChowki(0, 7.3, Math.PI, '#eab308');
  buildChowki(0, -7.3, 0, '#111827');
}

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

let lastAppliedThemeKey = '';
function applyBattlefieldTheme() {
  // Sync entire In-Match UI colors to the active arena theme (stronger player's theme in Online/Squad!)
  applyUiTheme(activeBoardThemeId);
  const equipped = progress.equippedItems || [];
  const hasFlag = equipped.includes('chowki-flag');
  const nightOps = equipped.includes('night-ops') || urlParams.get('night') === '1';
  const themeKey = `${hasFlag ? 1 : 0}_${nightOps ? 1 : 0}`;
  if (themeKey === lastAppliedThemeKey) return;
  lastAppliedThemeKey = themeKey;

  if (playerChowkiFlag) {
    playerChowkiFlag.material.color.set(hasFlag ? '#dc2626' : '#eab308');
  }
  const THEME_LIGHTING = {
    'board-space':    { exp: 1.06, sun: '#dceaff', sunI: 2.15, hemi: '#64748b', hemiI: 0.88, fog: '#050a18' },
    'board-tactical': { exp: 1.12, sun: '#fff7ea', sunI: 2.45, hemi: '#d8e8f8', hemiI: 1.32, fog: '#8096ac' },
    'board-pirate':   { exp: 1.14, sun: '#fff1d0', sunI: 2.50, hemi: '#bae6fd', hemiI: 1.28, fog: '#6aaec7' },
    'board-cube':     { exp: 1.14, sun: '#fff8e1', sunI: 2.45, hemi: '#cfe8f5', hemiI: 1.30, fog: '#7ba8b8' },
    'board-blocky':   { exp: 1.14, sun: '#fff7e8', sunI: 2.42, hemi: '#d4e6f5', hemiI: 1.28, fog: '#7998b0' },
    'board-zombie':   { exp: 1.06, sun: '#eadcb8', sunI: 2.15, hemi: '#8c9178', hemiI: 1.05, fog: '#3e3d34' },
    'board-adv':      { exp: 1.10, sun: '#ffdcb0', sunI: 2.38, hemi: '#b8a690', hemiI: 1.12, fog: '#5c524a' },
    'board-rpg':      { exp: 1.14, sun: '#fff4d6', sunI: 2.48, hemi: '#d0e8c8', hemiI: 1.28, fog: '#6d9470' },
    'board-wiz':      { exp: 1.08, sun: '#d9c4ff', sunI: 2.05, hemi: '#7e6aa8', hemiI: 1.02, fog: '#231a3a' }
  };
  const tl = (!nightOps && THEME_LIGHTING[activeBoardThemeId]) || null;
  if (tl) {
    renderer.toneMappingExposure = tl.exp;
    sunLight.color.set(tl.sun);
    sunLight.intensity = tl.sunI;
    hemiLight.color.set(tl.hemi);
    hemiLight.intensity = gfxCfg.extraLights ? tl.hemiI : (tl.hemiI + 0.16);
    if (scene.fog) scene.fog.color.set(tl.fog);
  } else {
    renderer.toneMappingExposure = nightOps ? 0.65 : 1.15;
    sunLight.color.set(nightOps ? '#93c5fd' : '#ffe4b5');
    sunLight.intensity = nightOps ? 1.05 : 2.6;
    hemiLight.color.set(nightOps ? '#475569' : '#d6cbb8');
    hemiLight.intensity = nightOps ? 0.55 : (gfxCfg.extraLights ? 0.9 : 1.18);
    if (scene.fog) {
      const themeFog = THEME_GROUND_META[activeBoardThemeId]?.fogTint;
      scene.fog.color.set(nightOps ? '#070d1a' : (themeFog || '#261d17'));
    }
  }
  markSceneActive();
}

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
if (gfxCfg.extraLights) scene.add(gunFlashLight);
let gunFlashTimer = 0;
let gunFlashDuration = 0.09;
let gunFlashPeak = 5.5;

function disposeObject(obj) {
  if (!obj) return;
  obj.parent?.remove(obj);
  obj.traverse?.((child) => {
    if (child.isMesh || child.isPoints || child.isLine) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m?.dispose());
      } else {
        child.material?.dispose();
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
  for (const d of activeDeathAnims) disposePieceInstance(d.mesh);
  activeDeathAnims.length = 0;

  for (const db of activeDebris) {
    db.mesh.parent?.remove(db.mesh);
  }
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

const SHARED_DEBRIS_GEO_SM = new THREE.DodecahedronGeometry(0.05, 0);
const SHARED_DEBRIS_GEO_LG = new THREE.DodecahedronGeometry(0.08, 0);
const SHARED_DEBRIS_MAT_SMOKE = new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.8 });
const SHARED_DEBRIS_MAT_FIRE = new THREE.MeshStandardMaterial({ color: '#ff7b00', roughness: 0.8 });
const SHARED_BLOOD_GEO = new THREE.SphereGeometry(0.036, 5, 5);
const SHARED_BLOOD_MAT_DARK = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.25, metalness: 0.1 });
const SHARED_BLOOD_MAT_BRIGHT = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.25, metalness: 0.1 });

function spawnMuzzleSpark(origin, targetPoint, isSniper = false) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: MUZZLE_FLASH_TEX,
      color: isSniper ? '#bae6fd' : (activeThemeFx.flashColor || '#ffd27d'),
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

  if (gfxCfg.extraLights) {
    gunFlashLight.position.copy(origin);
    gunFlashLight.color.set(isSniper ? '#7dd3fc' : (activeThemeFx.burstColor || '#ffaa33'));
    gunFlashPeak = isSniper ? 7.5 : 5.5;
    gunFlashDuration = 0.09;
    gunFlashTimer = gunFlashDuration;
    gunFlashLight.intensity = gunFlashPeak;
  }

  const forward = new THREE.Vector3().subVectors(targetPoint, origin).normalize();
  const baseSparks = isSniper ? 20 : 14;
  const count = Math.max(4, Math.round(baseSparks * gfxCfg.particleScale));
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
    color: isSniper ? '#bae6fd' : (activeThemeFx.flashColor || '#ffdf7e'),
    size: 0.075,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 1
  });
  const points = new THREE.Points(sparkGeo, sparkMat);
  scene.add(points);
  activeSparks.push({ points, velocities, life: 0.19, maxLife: 0.19 });
  markSceneActive();
}

function spawnSmokeAndDebris(pos, count = 12, isBig = false) {
  const actualCount = Math.max(2, Math.round(count * gfxCfg.particleScale));
  const geo = isBig ? SHARED_DEBRIS_GEO_LG : SHARED_DEBRIS_GEO_SM;
  for (let i = 0; i < actualCount; i++) {
    const p = new THREE.Mesh(
      geo,
      i % 2 === 0 ? SHARED_DEBRIS_MAT_SMOKE : SHARED_DEBRIS_MAT_FIRE
    );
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
  markSceneActive();
}

function spawnBloodSplatter(pos) {
  const actualCount = Math.max(3, Math.round(14 * gfxCfg.particleScale));
  for (let i = 0; i < actualCount; i++) {
    const drop = new THREE.Mesh(
      SHARED_BLOOD_GEO,
      i % 3 === 0 ? SHARED_BLOOD_MAT_DARK : SHARED_BLOOD_MAT_BRIGHT
    );
    drop.scale.setScalar(0.68 + Math.random() * 0.72);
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
  markSceneActive();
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

  const tiles = Math.max(1, dist / TILE_SIZE);
  const duration = Math.min(1.45, Math.max(0.34, 0.16 + tiles * 0.20));

  const walkAction = pieceMesh.userData.walkAction;
  const idleAction = pieceMesh.userData.idleAction;
  const shootAction = pieceMesh.userData.shootAction;

  pieceMesh.userData.isWalking = true;
  if (shootAction) shootAction.fadeOut(0.12);

  if (walkAction) {
    walkAction.setLoop(THREE.LoopRepeat, Infinity);
    const clipDur = walkAction.getClip ? (walkAction.getClip().duration || 1.0) : 1.0;
    walkAction.timeScale = Math.min(3.8, Math.max(1.5, (tiles * 1.15 * clipDur) / duration));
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

let killBannerExitTimer = null;
let firstBloodExitTimer = null;

function renderResultStickerHtml(kind, src, alt) {
  return `<div class="result-fx-wrap fx-${kind}"><span class="result-fx-halo" aria-hidden="true"></span><span class="result-fx-ring" aria-hidden="true"></span><img class="result-sticker-img" src="${src}" alt="${alt}" /></div>`;
}

function openResultModal(kind = 'victory') {
  if (!resultModal) return;
  if (isOnlineMatch) {
    if (retryLevelBtn) retryLevelBtn.style.display = 'none';
    if (nextLevelBtn) nextLevelBtn.style.display = 'none';
    if (exitMatchBtn) {
      exitMatchBtn.style.display = 'inline-block';
      exitMatchBtn.classList.add('accent-btn');
      exitMatchBtn.textContent = '🏠 Exit to Lobby';
    }
  } else {
    if (retryLevelBtn) retryLevelBtn.style.display = 'inline-block';
    if (exitMatchBtn) {
      exitMatchBtn.style.display = 'inline-block';
      exitMatchBtn.classList.remove('accent-btn');
      exitMatchBtn.textContent = '🏠 Lobby';
    }
  }
  resultModal.classList.remove('hidden', 'res-victory', 'res-defeat', 'res-draw');
  void resultModal.offsetWidth;
  const cls = kind === 'defeat' ? 'res-defeat' : (kind === 'draw' ? 'res-draw' : 'res-victory');
  resultModal.classList.add(cls);
  if (kind === 'defeat') playSound('lose');
  else if (kind === 'draw') playSound('popup');
}

function showEventSticker(src = 'assets/sticker-first-blood.png', durationMs = 2800) {
  if (!firstBloodStickerEl || !eventStickerImgEl) return;
  const fxClass = src.includes('check')
    ? 'fx-check'
    : (src.includes('castling') || src.includes('en-passant') ? 'fx-special' : 'fx-first-blood');
  eventStickerImgEl.src = src;
  firstBloodStickerEl.classList.remove('hidden', 'is-active', 'is-exit', 'fx-first-blood', 'fx-check', 'fx-special');
  void firstBloodStickerEl.offsetWidth;
  firstBloodStickerEl.classList.add(fxClass, 'is-active');
  clearTimeout(firstBloodTimer);
  clearTimeout(firstBloodExitTimer);
  const exitDelay = Math.max(900, durationMs - 650);
  firstBloodExitTimer = setTimeout(() => {
    firstBloodStickerEl.classList.remove('is-active');
    firstBloodStickerEl.classList.add('is-exit');
  }, exitDelay);
  firstBloodTimer = setTimeout(() => {
    firstBloodStickerEl.classList.add('hidden');
    firstBloodStickerEl.classList.remove('is-exit', 'is-active');
  }, durationMs);
}

function showKillBanner(text) {
  if (!killBannerEl) return;
  killBannerEl.textContent = text;
  killBannerEl.classList.remove('hidden', 'is-exit');
  void killBannerEl.offsetWidth;
  clearTimeout(killBannerTimer);
  clearTimeout(killBannerExitTimer);
  killBannerExitTimer = setTimeout(() => {
    killBannerEl.classList.add('is-exit');
  }, 2150);
  killBannerTimer = setTimeout(() => {
    killBannerEl.classList.add('hidden');
    killBannerEl.classList.remove('is-exit');
  }, 2800);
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

  const attackStyle = attackerMesh.userData.attackStyle;
  if (attackStyle === 'melee-hook' || attackStyle === 'melee-sword' || attackStyle === 'melee-bite' || attackStyle === 'melee-boxing') {
    const dirToTarget = new THREE.Vector3().subVectors(targetPos, attackerMesh.position);
    const dist = dirToTarget.length();
    const closePos = dist > 0.72
      ? targetPos.clone().addScaledVector(dirToTarget.normalize(), -0.68)
      : attackerMesh.position.clone();
    activeCombatAnims.push({
      kind: attackStyle === 'melee-boxing' ? 'melee-boxing' : 'pirate-melee',
      attackStyle,
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      closePos,
      targetPos: targetPos.clone(),
      baseRotY: attackerMesh.rotation.y,
      elapsed: 0,
      walkStarted: false,
      shootStarted: false,
      hits: 0,
      struck: false,
      onComplete
    });
  } else if (attackStyle === 'bow-arrow') {
    const arrowGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.6 })
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.042, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.75, roughness: 0.25 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.29;
    arrowGroup.add(shaft, tip);
    arrowGroup.visible = false;
    slabGroup.add(arrowGroup);

    activeCombatAnims.push({
      kind: 'bow-arrow',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      proj: arrowGroup,
      elapsed: 0,
      shootStarted: false,
      struck: false,
      onComplete
    });
  } else if (attackStyle === 'magic-fire') {
    const fireColors = {
      P: { orb: '#22c55e', core: '#bbf7d0', blast: '#16a34a' }, // Green clothes -> Green fire
      N: { orb: '#9333ea', core: '#f3e8ff', blast: '#7e22ce' }, // Purple clothes -> Purple fire
      B: { orb: '#06b6d4', core: '#cffafe', blast: '#22d3ee' }, // Teal clothes -> Teal fire
      R: { orb: '#fde047', core: '#ffffff', blast: '#facc15' }, // White/Gold clothes -> Gold-White fire
      Q: { orb: '#ef4444', core: '#fed7aa', blast: '#ff4500' }, // Red clothes -> Red fire
      K: { orb: '#3b82f6', core: '#dbeafe', blast: '#60a5fa' }  // Blue clothes -> Blue fire
    };
    const fp = fireColors[type] || fireColors.N;

    const fireOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      new THREE.MeshBasicMaterial({ color: fp.orb })
    );
    const fireCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 12, 12),
      new THREE.MeshBasicMaterial({ color: fp.core })
    );
    fireOrb.add(fireCore);
    fireOrb.visible = false;
    slabGroup.add(fireOrb);

    const explosion = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 16),
      new THREE.MeshBasicMaterial({ color: fp.blast, transparent: true, opacity: 0.95 })
    );
    explosion.position.set(targetPos.x, targetPos.y + 0.35, targetPos.z);
    explosion.visible = false;
    slabGroup.add(explosion);

    activeCombatAnims.push({
      kind: 'magic-fire',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      proj: fireOrb,
      explosion,
      elapsed: 0,
      castSparked: false,
      exploded: false,
      onComplete
    });
  } else if (attackStyle === 'throw-lute') {
    const luteProj = getCachedLuteMesh() || new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.08, 0.42),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.4 })
    );
    luteProj.visible = false;
    slabGroup.add(luteProj);

    const explosion = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.95 })
    );
    explosion.position.set(targetPos.x, targetPos.y + 0.35, targetPos.z);
    explosion.visible = false;
    slabGroup.add(explosion);

    activeCombatAnims.push({
      kind: 'throw-lute',
      attacker: attackerMesh,
      victim: victimMesh,
      startPos: attackerMesh.position.clone(),
      targetPos: targetPos.clone(),
      proj: luteProj,
      explosion,
      elapsed: 0,
      exploded: false,
      shootStarted: false,
      onComplete
    });
  } else if (type === 'N' && attackStyle !== 'gun-smg') {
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
    const isSniper = type === 'B';
    const isBurst = type === 'Q' || attackStyle === 'gun-smg';
    const equipped = progress.equippedItems || [];
    const hasAkTracer = equipped.includes('ak-tracer');
    const hasCyanSniper = equipped.includes('sniper-cyan');
    const tracerGeo = new THREE.CylinderGeometry(
      isSniper ? 0.022 : (hasAkTracer ? 0.024 : 0.014),
      isSniper ? 0.022 : (hasAkTracer ? 0.024 : 0.014),
      isSniper ? 0.95 : 0.42,
      6
    );
    tracerGeo.rotateX(Math.PI / 2);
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

// ==================== GAMEPLAY & 2000-LEVEL PROGRESSION ====================
let gameState = createInitialState();
let gameMode = _earlyMode;
const isOnlineMatch = gameMode === 'online' || gameMode === 'squad';
const isPuzzleMode = gameMode === 'puzzle';
let activePuzzleIdx = urlParams.get('puzzleIdx') !== null
  ? (parseInt(urlParams.get('puzzleIdx'), 10) || 0)
  : getDailyPuzzleIndex();
let activePuzzleBundle = isPuzzleMode ? getPuzzleState(activePuzzleIdx) : null;
let localUserEmail = '';
let localUserName = 'Commander';
try {
  const _u = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
  if (_u) {
    localUserEmail = String(_u.email || '').trim().toLowerCase();
    localUserName = String(_u.name || 'Commander');
  }
} catch (_) {}
const HUD_SVGS = {
  ai: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="2"/><circle cx="9.5" cy="13.5" r="1.2"/><circle cx="14.5" cy="13.5" r="1.2"/><line x1="12" y1="4" x2="12" y2="8"/></svg>',
  pvp: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  squad: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4z"/><path d="m9 12 2 2 4-4"/></svg>',
  online: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>',
  hint: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>',
  pause: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
  play: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  top: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
  cam3d: '<svg class="tac-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>'
};
function setHudBtn(el, iconKey, label) {
  if (!el) return;
  el.innerHTML = `${HUD_SVGS[iconKey] || ''}<span>${label}</span>`;
}
if (modeToggleBtn) {
  if (gameMode === 'squad') setHudBtn(modeToggleBtn, 'squad', '2v2 Squad');
  else if (gameMode === 'online') setHudBtn(modeToggleBtn, 'online', 'Online');
  else if (gameMode === 'puzzle') {
    setHudBtn(modeToggleBtn, 'hint', 'Puzzle');
    modeToggleBtn.disabled = true;
  }
  else if (gameMode === 'ai') setHudBtn(modeToggleBtn, 'ai', 'vs AI');
  else setHudBtn(modeToggleBtn, 'pvp', '2 Players');
}
if (isPuzzleMode) {
  if (undoBtn) undoBtn.classList.add('hidden');
  if (pauseBtn) pauseBtn.classList.add('hidden');
}
if (isOnlineMatch) {
  if (undoBtn) undoBtn.classList.add('hidden');
  if (hintBtn) hintBtn.classList.add('hidden');
  if (restartBtn) restartBtn.classList.add('hidden');
  if (pauseBtn) pauseBtn.classList.add('hidden');
  if (modeToggleBtn) modeToggleBtn.disabled = true;
}
let matchHintsUsed = 0;
let matchUndosUsed = 0;
function updateHintUndoLabels() {
  if (hintBtn && !isOnlineMatch) {
    const hCost = matchHintsUsed === 0 ? 0 : HINT_COST_OFFLINE;
    setHudBtn(hintBtn, 'hint', hCost > 0 ? `Hint (${hCost}🪙)` : 'Hint (Free)');
    hintBtn.title = hCost > 0
      ? `Best Move Hint (${hCost} Coins)`
      : `Best Move Hint (1st Hint Free, then ${HINT_COST_OFFLINE} Coins)`;
  }
  if (undoBtn && !isOnlineMatch) {
    const uCost = matchUndosUsed === 0 ? 0 : UNDO_COST_OFFLINE;
    setHudBtn(undoBtn, 'undo', uCost > 0 ? `Undo (${uCost}🪙)` : 'Undo (Free)');
    undoBtn.title = uCost > 0
      ? `Undo Move (${uCost} Coins)`
      : `Undo Move (1st Undo Free, then ${UNDO_COST_OFFLINE} Coins)`;
  }
}
if (hintBtn) {
  const analyzeResultBtn = document.getElementById('analyzeResultBtn');
  if (analyzeResultBtn) {
    analyzeResultBtn.addEventListener('click', () => {
      window.location.href = 'lobby.html?analyzeLatest=1';
    });
  }
}
updateHintUndoLabels();
const onlineMatchId = _earlyMatchId;
let playerSide = (isOnlineMatch && urlParams.get('side') === 'b') ? 'b' : 'w';
let lastOnlineMoveIdx = 0;

// ==================== ADVENTURE 2v2 POWER CARDS STATE ====================
const cardEffectsGroup = new THREE.Group();
scene.add(cardEffectsGroup);
const activeCardEffects = {
  fog: null,         // { byTeam, expiresAt }
  ghosts: [],        // { r, c, byTeam, expiresAt }
  shields: [],       // { r, c, byTeam, expiresAt }
  freezes: [],       // { r, c, byTeam, expiresAt }
  decoys: [],        // { r, c, byTeam, expiresAt, mesh }
  rallySq: null      // { r, c, expiresAt }
};
let activeCardCastId = null;
let swapFirstSq = null;
const isTestCardsMode = urlParams.get('testCards') === '1';
let cardViewPerspective = playerSide;
function buildMatchCardHand() {
  const equipped = (loadCardState().loadout || []).filter((id) => Boolean(getCardDef(id))).slice(0, MAX_CARD_LOADOUT);
  if (isTestCardsMode) {
    const hand = [...equipped];
    const defaults = ['fog_half', 'freeze_piece', 'shield_piece', ...CARD_DEFS.map((c) => c.id)];
    for (const id of defaults) {
      if (hand.length >= MAX_CARD_LOADOUT) break;
      if (getCardDef(id) && !hand.includes(id)) hand.push(id);
    }
    return hand.slice(0, MAX_CARD_LOADOUT);
  }
  return gameMode === 'squad' ? equipped : [];
}
let myMatchCards = buildMatchCardHand();
const cardRecoilMap = new Map(); // cardId -> { until: tsMs, totalMs: ms }
const exhaustedMatchCards = new Set(); // cards whose inventory dropped to 0
let cardRecoilTimer = null;
let teamCardUsedTurnIdx = -1;
let hoveredOrFocusedCardId = null;

function getCardRecoilState(cid) {
  const rec = cardRecoilMap.get(cid);
  if (!rec) return { remainingSec: 0, pct: 0, active: false };
  const remMs = rec.until - Date.now();
  if (remMs <= 0) {
    cardRecoilMap.delete(cid);
    return { remainingSec: 0, pct: 0, active: false };
  }
  return {
    remainingSec: Math.ceil(remMs / 1000),
    pct: Math.min(100, Math.max(0, (remMs / rec.totalMs) * 100)),
    active: true
  };
}

function updateRecoilDOMTicks() {
  let anyActive = false;
  const tray = document.getElementById('cardTray');
  if (tray) {
    tray.querySelectorAll('[data-cast-card]').forEach((btn) => {
      const cid = btn.getAttribute('data-cast-card');
      const st = getCardRecoilState(cid);
      const ov = btn.querySelector('.pcm-recoil-ov');
      if (st.active) {
        anyActive = true;
        btn.classList.add('is-recoiling');
        btn.disabled = true;
        if (ov) {
          ov.style.setProperty('--recoil-pct', `${st.pct}%`);
          const lbl = ov.querySelector('.pcm-recoil-sec');
          if (lbl) lbl.textContent = `${st.remainingSec}s`;
          ov.classList.remove('hidden');
        }
      } else if (btn.classList.contains('is-recoiling')) {
        btn.classList.remove('is-recoiling');
        if (!exhaustedMatchCards.has(cid)) {
          btn.disabled = false;
          btn.classList.add('just-ready');
          setTimeout(() => btn.classList.remove('just-ready'), 700);
        }
        if (ov) ov.classList.add('hidden');
      }
    });
  }
  if (!anyActive && cardRecoilTimer) {
    clearInterval(cardRecoilTimer);
    cardRecoilTimer = null;
  }
}

function startCardRecoil(cid, seconds) {
  const sec = Math.max(1, Number(seconds) || 18);
  cardRecoilMap.set(cid, { until: Date.now() + sec * 1000, totalMs: sec * 1000 });
  if (!cardRecoilTimer) {
    cardRecoilTimer = setInterval(updateRecoilDOMTicks, 250);
  }
}

function clearCardVisualsOnly() {
  while (cardEffectsGroup.children.length > 0) {
    cardEffectsGroup.remove(cardEffectsGroup.children[0]);
  }
}

function setMeshOpacityRecursive(obj, opacity) {
  if (!obj) return;
  const needTrans = opacity < 0.99;
  obj.traverse((c) => {
    if (!c.isMesh || !c.material) return;
    if (needTrans) {
      if (!c.userData._ghostMatCloned) {
        c.userData._origMat = c.material;
        c.material = c.material.clone();
        c.userData._ghostMatCloned = true;
      }
      if (c.material.opacity !== opacity || !c.material.transparent) {
        c.material.transparent = true;
        c.material.opacity = opacity;
      }
    } else if (c.userData._ghostMatCloned && c.userData._origMat) {
      c.material.dispose();
      c.material = c.userData._origMat;
      c.userData._origMat = null;
      c.userData._ghostMatCloned = false;
    } else if (c.material.opacity !== 1 || c.material.transparent) {
      c.material.opacity = 1;
      c.material.transparent = false;
    }
  });
}

function refreshCardVisuals() {
  if (gameMode !== 'squad' && !isTestCardsMode) return;
  clearCardVisualsOnly();
  const curIdx = moveHistory.length;
  if (activeCardEffects.fog && activeCardEffects.fog.expiresAt <= curIdx) activeCardEffects.fog = null;
  activeCardEffects.ghosts = activeCardEffects.ghosts.filter((g) => g.expiresAt > curIdx);
  activeCardEffects.shields = activeCardEffects.shields.filter((s) => s.expiresAt > curIdx);
  activeCardEffects.freezes = activeCardEffects.freezes.filter((f) => f.expiresAt > curIdx);
  activeCardEffects.decoys = activeCardEffects.decoys.filter((d) => d.expiresAt > curIdx);
  if (activeCardEffects.rallySq && activeCardEffects.rallySq.expiresAt <= curIdx) activeCardEffects.rallySq = null;

  // Reset piece visibility/opacity first
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const m = pieceGrid[r][c];
      if (!m) continue;
      m.visible = true;
      setMeshOpacityRecursive(m, 1);
    }
  }

  // Half-Board Fog cloud plane
  if (activeCardEffects.fog) {
    const fTeam = activeCardEffects.fog.byTeam;
    const isEnemyFog = fTeam !== cardViewPerspective;
    const fogGeo = new THREE.BoxGeometry(BOARD_SPAN + 0.25, 1.35, BOARD_SPAN / 2 + 0.15);
    const fogMat = new THREE.MeshBasicMaterial({
      color: isEnemyFog ? '#0f172a' : '#334155',
      transparent: true,
      opacity: isEnemyFog ? 0.97 : 0.36,
      depthWrite: isEnemyFog
    });
    const fogMesh = new THREE.Mesh(fogGeo, fogMat);
    fogMesh.position.set(0, 0.72, fTeam === 'w' ? BOARD_SPAN / 4 : -BOARD_SPAN / 4);
    cardEffectsGroup.add(fogMesh);
  }

  // Ghost pieces (invisible to enemy, translucent to ally)
  for (const g of activeCardEffects.ghosts) {
    const m = pieceGrid[g.r]?.[g.c];
    if (!m) continue;
    if (g.byTeam !== cardViewPerspective) {
      m.visible = false;
    } else {
      setMeshOpacityRecursive(m, 0.34);
    }
  }

  // Shield rings (golden forcefield)
  for (const s of activeCardEffects.shields) {
    const pos = squareToWorld(s.r, s.c);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.055, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pos.x, 0.42, pos.z);
    cardEffectsGroup.add(ring);
  }

  // Freeze rings (icy blue)
  for (const f of activeCardEffects.freezes) {
    const pos = squareToWorld(f.r, f.c);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.46, 16),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.11, pos.z);
    cardEffectsGroup.add(ring);
  }

  // Decoy Pawns (illusion on empty square)
  for (const d of activeCardEffects.decoys) {
    const pos = squareToWorld(d.r, d.c);
    const fake = buildPieceMesh(`${d.byTeam}P`);
    if (fake) {
      fake.position.copy(pos);
      fake.rotation.y = d.byTeam === 'w' ? Math.PI : 0;
      if (d.byTeam === cardViewPerspective) setMeshOpacityRecursive(fake, 0.55);
      cardEffectsGroup.add(fake);
    }
  }

  // Rally highlight (enemy last move)
  if (activeCardEffects.rallySq) {
    const pos = squareToWorld(activeCardEffects.rallySq.r, activeCardEffects.rallySq.c);
    const rMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(pos.x, 0.12, pos.z);
    cardEffectsGroup.add(rMesh);
  }

  // Highlight valid target squares when a targeted Power Card is selected
  if (activeCardCastId) {
    const cDef = getCardDef(activeCardCastId);
    if (cDef && cDef.target !== 'none') {
      const ringGeo = new THREE.RingGeometry(0.3, 0.44, 18);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const code = gameState.board[r][c];
          const ok =
            (cDef.target === 'friendly' && code && code[0] === playerSide) ||
            (cDef.target === 'enemy_non_king' && code && code[0] !== playerSide && code[1] !== 'K') ||
            (cDef.target === 'empty_half' && !code && (playerSide === 'w' ? r >= 4 : r <= 3)) ||
            (cDef.target === 'friendly_pair' && code && code[0] === playerSide && code[1] !== 'K') ||
            (cDef.target === 'friendly_pawn' && code === `${playerSide}P`);
          if (ok) {
            const p = squareToWorld(r, c);
            const tRing = new THREE.Mesh(ringGeo, ringMat);
            tRing.rotation.x = -Math.PI / 2;
            tRing.position.set(p.x, 0.125, p.z);
            cardEffectsGroup.add(tRing);
          }
        }
      }
    }
  }
  markSceneActive();
}

function shiftCardCoordsOnMove(move) {
  for (const arr of [activeCardEffects.ghosts, activeCardEffects.shields, activeCardEffects.freezes]) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const it = arr[i];
      if (it.r === move.toR && it.c === move.toC && (it.r !== move.fromR || it.c !== move.fromC)) {
        arr.splice(i, 1); // captured piece loses effect
      } else if (it.r === move.fromR && it.c === move.fromC) {
        it.r = move.toR;
        it.c = move.toC;
      }
    }
  }
  // Stepping on a decoy reveals & removes it
  activeCardEffects.decoys = activeCardEffects.decoys.filter((d) => !(d.r === move.toR && d.c === move.toC));
}

function applyCardEventLocal(ev) {
  if (gameMode !== 'squad' && !isTestCardsMode) return;
  if (!ev || !ev.cardId) return;
  const def = getCardDef(ev.cardId);
  if (!def) return;
  const curIdx = moveHistory.length;
  const dur = (def.durationTurns || 0) * 2;
  const byTeam = ev.byTeam === 'b' ? 'b' : 'w';
  if (byTeam === playerSide) teamCardUsedTurnIdx = curIdx;

  if (ev.cardId === 'fog_half') {
    activeCardEffects.fog = { byTeam, expiresAt: curIdx + dur };
  } else if (ev.cardId === 'ghost_piece' && ev.target) {
    activeCardEffects.ghosts.push({ r: ev.target.r, c: ev.target.c, byTeam, expiresAt: curIdx + dur });
  } else if (ev.cardId === 'shield_piece' && ev.target) {
    activeCardEffects.shields.push({ r: ev.target.r, c: ev.target.c, byTeam, expiresAt: curIdx + dur });
  } else if (ev.cardId === 'freeze_piece' && ev.target) {
    activeCardEffects.freezes.push({ r: ev.target.r, c: ev.target.c, byTeam, expiresAt: curIdx + dur });
  } else if (ev.cardId === 'radar_scan') {
    if (activeCardEffects.fog && activeCardEffects.fog.byTeam !== byTeam) activeCardEffects.fog = null;
    activeCardEffects.ghosts = activeCardEffects.ghosts.filter((g) => g.byTeam === byTeam);
  } else if (ev.cardId === 'time_drain') {
    if (byTeam === 'w') blackSeconds += 15;
    else whiteSeconds += 15;
    updateTimersUI();
  } else if (ev.cardId === 'decoy_pawn' && ev.target) {
    activeCardEffects.decoys.push({ r: ev.target.r, c: ev.target.c, byTeam, expiresAt: curIdx + dur });
  } else if (ev.cardId === 'cleanse_rally') {
    activeCardEffects.freezes = activeCardEffects.freezes.filter((f) => f.byTeam !== byTeam);
    const last = moveHistory[moveHistory.length - 1];
    if (last?.move) {
      activeCardEffects.rallySq = { r: last.move.toR, c: last.move.toC, expiresAt: curIdx + 2 };
    }
  } else if (ev.cardId === 'swap_allies' && ev.target && ev.target2) {
    const { r: r1, c: c1 } = ev.target;
    const { r: r2, c: c2 } = ev.target2;
    const p1 = gameState.board[r1][c1];
    const p2 = gameState.board[r2][c2];
    if (p1 && p2) {
      gameState.board[r1][c1] = p2;
      gameState.board[r2][c2] = p1;
      const m1 = pieceGrid[r1][c1];
      const m2 = pieceGrid[r2][c2];
      pieceGrid[r1][c1] = m2;
      pieceGrid[r2][c2] = m1;
      if (m1) m1.position.copy(squareToWorld(r2, c2));
      if (m2) m2.position.copy(squareToWorld(r1, c1));
    }
  } else if (ev.cardId === 'turbo_pawn' && ev.target && ev.target2) {
    const { r: fr, c: fc } = ev.target;
    const { r: tr, c: tc } = ev.target2;
    const code = gameState.board[fr][fc];
    if (code && !gameState.board[tr][tc]) {
      gameState.board[tr][tc] = code;
      gameState.board[fr][fc] = null;
      const m = pieceGrid[fr][fc];
      pieceGrid[tr][tc] = m;
      pieceGrid[fr][fc] = null;
      if (m) m.position.copy(squareToWorld(tr, tc));
      shiftCardCoordsOnMove({ fromR: fr, fromC: fc, toR: tr, toC: tc });
    }
  }

  refreshCardVisuals();
  showKillBanner(`${def.icon} ${byTeam === 'w' ? 'White' : 'Black'}: ${def.name}!`);
  if (statusEl) statusEl.textContent = `${def.icon} ${def.name} activated!`;
  markSceneActive();
}

const CARD_SHORT_META = {
  fog_half:      { tag: 'FOG',    cost: '2T' },
  ghost_piece:   { tag: 'GHOST',  cost: '2T' },
  shield_piece:  { tag: 'SHIELD', cost: '1T' },
  freeze_piece:  { tag: 'FREEZE', cost: '1T' },
  radar_scan:    { tag: 'SCAN',   cost: 'INST' },
  swap_allies:   { tag: 'SWAP',   cost: 'INST' },
  turbo_pawn:    { tag: 'BOOST',  cost: 'INST' },
  time_drain:    { tag: '-15S',   cost: 'INST' },
  decoy_pawn:    { tag: 'DECOY',  cost: '2T' },
  cleanse_rally: { tag: 'RALLY',  cost: 'INST' }
};

function getRarityStars(rarity) {
  if (rarity === 'epic') return '★★★';
  if (rarity === 'rare') return '★★';
  return '★';
}

function renderCardTray() {
  const tray = document.getElementById('cardTray');
  if (!tray) return;
  if (gameMode !== 'squad' && !isTestCardsMode) {
    tray.classList.add('hidden');
    document.body.classList.remove('has-card-tray');
    return;
  }
  tray.classList.remove('hidden');
  document.body.classList.add('has-card-tray');
  if (!myMatchCards.length) {
    tray.innerHTML = '<div class="card-tray-util"><span class="card-util-btn" style="opacity:0.65;">No Cards Loaded</span></div>';
    return;
  }
  const n = myMatchCards.length;
  const isCompactStack = n > 3;
  tray.classList.toggle('is-poker-3', !isCompactStack);
  tray.classList.toggle('is-stack-many', isCompactStack);

  const mid = (n - 1) / 2;
  const html = myMatchCards.map((cid, idx) => {
    const def = getCardDef(cid);
    if (!def) return '';
    const rec = getCardRecoilState(cid);
    const empty = !isTestCardsMode && exhaustedMatchCards.has(cid);
    const active = activeCardCastId === cid;
    const tag = def.tag || (CARD_SHORT_META[cid]?.tag) || 'CARD';
    const cost = def.durationTurns ? `${def.durationTurns}T` : 'INST';
    const recoilSec = def.recoilSec || 20;
    const stars = getRarityStars(def.rarity);
    // Poker-hand fan angle & vertical lift
    const spread = idx - mid;
    const maxAngle = isCompactStack ? 2.4 : 11;
    const angle = (spread * maxAngle).toFixed(1);
    const liftY = Math.round(Math.abs(spread) * (isCompactStack ? 2.2 : 8));
    const shortInfo = def.desc.length > 68 ? def.desc.slice(0, 66) + '…' : def.desc;
    const miniTag = shortInfo.length > 34 ? shortInfo.slice(0, 32) + '…' : shortInfo;
    return `<button type="button" class="poke-card-mini rarity-${def.rarity} ${active ? 'active' : ''} ${rec.active ? 'is-recoiling' : ''}" data-cast-card="${cid}" style="--fan-deg:${angle}deg;--fan-y:${liftY}px;--z:${idx + 1};" ${(rec.active || empty) ? 'disabled' : ''}>
      <span class="pcm-top"><span class="pcm-name">${def.name}</span><span class="pcm-cost">${cost}</span></span>
      <span class="pcm-art" aria-hidden="true">${def.icon}<span class="pcm-recoil-chip">⏱${recoilSec}s</span></span>
      <span class="pcm-mini-desc">${miniTag}</span>
      <span class="pcm-foot"><span class="pcm-tag">${tag}</span><span class="pcm-stars">${stars}</span></span>
      <span class="pcm-recoil-ov ${rec.active ? '' : 'hidden'}" style="--recoil-pct:${rec.pct}%;"><span class="pcm-recoil-sec">${rec.remainingSec}s</span></span>
      ${empty ? '<span class="pcm-used-stamp">EMPTY</span>' : ''}
      <span class="pcm-info-pop"><strong>${def.icon} ${def.name}</strong><span>${shortInfo}</span><em>⏱ ${recoilSec}s Recoil • ${def.rarity.toUpperCase()}</em></span>
    </button>`;
  }).join('');

  const testControls = isTestCardsMode
    ? `<div class="card-tray-util">
         <button type="button" class="card-util-btn ${cardViewPerspective !== playerSide ? 'active' : ''}" id="toggleCardViewBtn">${cardViewPerspective === playerSide ? '👁️ Enemy' : '👁️ Ally'}</button>
         <button type="button" class="card-util-btn" id="clearCardFxBtn">♻️ Clear</button>
       </div>`
    : '';
  const cancelBtn = activeCardCastId
    ? `<div class="card-tray-util"><button type="button" class="card-util-btn cancel" id="cancelCardCastBtn">✕ Cancel</button></div>`
    : '';
  tray.innerHTML = `<div class="poker-hand-row">${html}</div>${testControls}${cancelBtn}`;

  document.getElementById('toggleCardViewBtn')?.addEventListener('click', () => {
    cardViewPerspective = cardViewPerspective === 'w' ? 'b' : 'w';
    refreshCardVisuals();
    renderCardTray();
    statusEl.textContent = cardViewPerspective === playerSide
      ? '👁️ Ally View (your Fog/Ghost are transparent)'
      : '👁️ Enemy View (Fog hides board & Ghost is invisible!)';
  });
  document.getElementById('clearCardFxBtn')?.addEventListener('click', () => {
    activeCardEffects.fog = null;
    activeCardEffects.ghosts = [];
    activeCardEffects.shields = [];
    activeCardEffects.freezes = [];
    activeCardEffects.decoys = [];
    activeCardEffects.rallySq = null;
    activeCardCastId = null;
    swapFirstSq = null;
    cardRecoilMap.clear();
    updateRecoilDOMTicks();
    refreshCardVisuals();
    renderCardTray();
  });

  tray.querySelectorAll('[data-cast-card]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const cid = btn.getAttribute('data-cast-card');
      const def = getCardDef(cid);
      if (!def) return;
      const rec = getCardRecoilState(cid);
      if (rec.active) {
        statusEl.textContent = `⏱ ${def.name} recoiling (${rec.remainingSec}s left)!`;
        return;
      }
      if (!isTestCardsMode && exhaustedMatchCards.has(cid)) {
        statusEl.textContent = `No more ${def.name} copies left!`;
        return;
      }
      if (gameState.turn !== playerSide) {
        statusEl.textContent = 'Cards can only be played on your team turn!';
        return;
      }
      if (!isTestCardsMode && teamCardUsedTurnIdx === moveHistory.length) {
        statusEl.textContent = 'Only 1 card per team turn!';
        return;
      }
      if (def.target === 'none') {
        await fireCardPlay(cid, null, null);
      } else {
        activeCardCastId = cid;
        swapFirstSq = null;
        refreshCardVisuals();
        renderCardTray();
        const targetLabel =
          def.target === 'friendly' ? 'Tap any of YOUR pieces (blue rings)!' :
          def.target === 'enemy_non_king' ? 'Tap any ENEMY piece (not King)!' :
          def.target === 'empty_half' ? 'Tap an EMPTY square on YOUR half!' :
          def.target === 'friendly_pair' ? 'Tap 1st of YOUR pieces to swap!' :
          'Tap one of YOUR Pawns (blue rings)!';
        statusEl.textContent = `${def.icon} ${def.name}: ${targetLabel}`;
        showKillBanner(`${def.icon} ${targetLabel}`);
        markSceneActive();
      }
    });
  });
  document.getElementById('cancelCardCastBtn')?.addEventListener('click', () => {
    activeCardCastId = null;
    swapFirstSq = null;
    refreshCardVisuals();
    renderCardTray();
    updateHUD();
    markSceneActive();
  });
}

async function fireCardPlay(cardId, target, target2) {
  if (gameMode !== 'squad' && !isTestCardsMode) return;
  const def = getCardDef(cardId);
  if (!isTestCardsMode) {
    consumeCard(cardId);
    const invLeft = (loadCardState().inventory || {})[cardId] || 0;
    if (invLeft <= 0) exhaustedMatchCards.add(cardId);
    teamCardUsedTurnIdx = moveHistory.length;
  }
  startCardRecoil(cardId, def?.recoilSec || 20);
  activeCardCastId = null;
  swapFirstSq = null;
  const ev = { cardId, byTeam: playerSide, byEmail: localUserEmail, target: target || null, target2: target2 || null };
  applyCardEventLocal(ev);
  if (onlineMatchId) {
    pushCardPlay(onlineMatchId, ev).catch(() => {});
  }
  renderCardTray();
}

// ==================== LIVE IN-MATCH CHAT (EMOJIS, TACTICAL STICKERS & CORNER POP-UP) ====================
const MATCH_EMOJIS = ['🔥', '😎', '😂', '😱', '🫡', '👏', '💪', '👑', '⚔️', '🎯', '😢', '🤝'];
const MATCH_STICKERS = [
  { id: 'gg', label: 'GG!', bg1: '#f59e0b', bg2: '#78350f', ring: '#fef08a', glyph: '🏆' },
  { id: 'boom', label: 'BOOM!', bg1: '#ef4444', bg2: '#450a0a', ring: '#fca5a5', glyph: '💥' },
  { id: 'salute', label: 'RESPECT', bg1: '#65a30d', bg2: '#1f2937', ring: '#fde047', glyph: '🫡' },
  { id: 'freeze', label: 'ICE COLD', bg1: '#06b6d4', bg2: '#0c4a6e', ring: '#bae6fd', glyph: '🧊' },
  { id: 'crown', label: 'ROYAL', bg1: '#eab308', bg2: '#422006', ring: '#fef08a', glyph: '👑' },
  { id: 'laugh', label: 'HAHA!', bg1: '#f97316', bg2: '#431407', ring: '#fdba74', glyph: '😂' },
  { id: 'shock', label: 'WHOA!', bg1: '#a855f7', bg2: '#2e1065', ring: '#e9d5ff', glyph: '⚡' },
  { id: 'shield', label: 'BLOCKED', bg1: '#3b82f6', bg2: '#172554', ring: '#93c5fd', glyph: '🛡️' }
];
const STICKER_BY_ID = Object.fromEntries(MATCH_STICKERS.map((s) => [s.id, s]));

function makeStickerSvg(stk) {
  return `<svg viewBox="0 0 96 96" aria-hidden="true">
    <defs>
      <radialGradient id="sg_${stk.id}" cx="35%" cy="28%" r="78%">
        <stop offset="0%" stop-color="${stk.bg1}"/>
        <stop offset="100%" stop-color="${stk.bg2}"/>
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="88" height="88" rx="22" fill="url(#sg_${stk.id})" stroke="${stk.ring}" stroke-width="4.5"/>
    <circle cx="48" cy="41" r="24" fill="rgba(0,0,0,0.22)"/>
    <text x="48" y="54" text-anchor="middle" font-size="38">${stk.glyph}</text>
    <rect x="12" y="69" width="72" height="17" rx="8" fill="rgba(8,12,20,0.88)" stroke="${stk.ring}" stroke-width="1.4"/>
    <text x="48" y="81" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="900" fill="${stk.ring}" letter-spacing="0.8">${stk.label}</text>
  </svg>`;
}

function isPureEmojiMsg(txt) {
  const s = String(txt || '').trim();
  return s.length > 0 && s.length <= 6 && !/[A-Za-z0-9]/.test(s);
}

let _crpTimer = null;
let _crpLeaveTimer = null;
function showCornerReactionPop({ sender = 'COMMANDER', label = '', text = '', isTeam = false, sticker = null, emoji = '' }) {
  const pop = document.getElementById('chatReactionPop');
  const media = document.getElementById('crpMedia');
  const senderEl = document.getElementById('crpSender');
  const labelEl = document.getElementById('crpLabel');
  if (!pop || !media) return;
  clearTimeout(_crpTimer);
  clearTimeout(_crpLeaveTimer);
  pop.classList.remove('hidden', 'is-leaving', 'is-text-msg', 'is-team-msg');
  playSound('chat');
  if (sticker) {
    media.innerHTML = makeStickerSvg(sticker);
    if (labelEl) labelEl.textContent = sticker.label;
  } else if (emoji) {
    media.textContent = emoji;
    if (labelEl) labelEl.textContent = label || 'REACTION';
  } else {
    pop.classList.add('is-text-msg');
    if (isTeam) pop.classList.add('is-team-msg');
    media.textContent = '💬';
    if (labelEl) labelEl.textContent = String(text || label || '').slice(0, 120);
  }
  if (senderEl) senderEl.textContent = String(sender || 'COMMANDER').toUpperCase();
  void pop.offsetWidth;
  const stayMs = text ? 3400 : 2800;
  _crpTimer = setTimeout(() => {
    pop.classList.add('is-leaving');
    _crpLeaveTimer = setTimeout(() => pop.classList.add('hidden'), 340);
  }, stayMs);
}

let activeChatChannel = gameMode === 'squad' ? 'team' : 'all';
let chatUnreadCount = 0;

function initMatchChatUI() {
  const toggleBtn = document.getElementById('chatToggleBtn');
  const drawer = document.getElementById('chatDrawer');
  const tabsEl = document.getElementById('chatChannelTabs');
  const unreadEl = document.getElementById('chatUnreadBadge');
  const listEl = document.getElementById('chatMessages');
  const inputEl = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const emojiGrid = document.getElementById('chatEmojiGrid');
  const stickerGrid = document.getElementById('chatStickerGrid');
  const quickRow = document.getElementById('chatQuickRow');
  if (!toggleBtn || !drawer) return;

  const canUseOnlineChat = Boolean(isOnlineMatch && onlineMatchId);
  if (!canUseOnlineChat && !isTestCardsMode) {
    toggleBtn.classList.add('hidden');
    return;
  }
  toggleBtn.classList.remove('hidden');
  if (gameMode === 'squad' && tabsEl) tabsEl.classList.remove('hidden');

  // Play Store UGC Safety: client-side profanity filter, Mute Opponent, and Report Message hook
  const BAD_WORDS = ['fuck','shit','bitch','asshole','bastard','idiot','nigger','faggot','slut','whore','cunt','dick','pussy','retard'];
  const sanitizeChatText = (raw) => {
    let out = String(raw || '');
    for (const w of BAD_WORDS) {
      const re = new RegExp(`\\b${w}\\b`, 'gi');
      out = out.replace(re, '***');
    }
    return out;
  };
  let chatMuted = false;
  const muteBtn = document.getElementById('muteChatBtn');
  muteBtn?.addEventListener('click', () => {
    chatMuted = !chatMuted;
    muteBtn.textContent = chatMuted ? '🔇' : '🔊';
    muteBtn.title = chatMuted ? 'Unmute opponent messages' : 'Mute opponent messages';
    statusEl.textContent = chatMuted ? '🔇 Opponent chat muted' : '🔊 Opponent chat unmuted';
  });

  if (emojiGrid) {
    emojiGrid.innerHTML = MATCH_EMOJIS.map((em) => `<button type="button" class="chat-emoji-btn" data-emoji="${em}">${em}</button>`).join('');
  }
  if (stickerGrid) {
    stickerGrid.innerHTML = MATCH_STICKERS.map((s) => `<button type="button" class="chat-sticker-btn" data-sticker="${s.id}">${makeStickerSvg(s)}<span>${s.label}</span></button>`).join('');
  }

  document.querySelectorAll('#chatPickerTabs [data-cpick]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-cpick');
      document.querySelectorAll('#chatPickerTabs [data-cpick]').forEach((t) => t.classList.toggle('active', t === tab));
      quickRow?.classList.toggle('hidden', mode !== 'quick');
      emojiGrid?.classList.toggle('hidden', mode !== 'emoji');
      stickerGrid?.classList.toggle('hidden', mode !== 'sticker');
    });
  });

  toggleBtn.addEventListener('click', () => {
    drawer.classList.toggle('hidden');
    if (!drawer.classList.contains('hidden')) {
      chatUnreadCount = 0;
      if (unreadEl) { unreadEl.classList.add('hidden'); unreadEl.textContent = '0'; }
    }
  });
  document.getElementById('closeChatBtn')?.addEventListener('click', () => drawer.classList.add('hidden'));
  document.getElementById('closeChatReactionBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('chatReactionPop')?.classList.add('hidden');
  });
  document.getElementById('chatReactionPop')?.addEventListener('click', () => {
    drawer.classList.remove('hidden');
    chatUnreadCount = 0;
    if (unreadEl) { unreadEl.classList.add('hidden'); unreadEl.textContent = '0'; }
    document.getElementById('chatReactionPop')?.classList.add('hidden');
  });

  tabsEl?.querySelectorAll('[data-chat-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeChatChannel = btn.getAttribute('data-chat-ch');
      tabsEl.querySelectorAll('[data-chat-ch]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const renderIncomingChatMsg = (msg) => {
    if (msg.channel === 'team' && msg.team !== playerSide) return; // keep Team chat secret!
    const isMine = (msg.senderEmail || '').toLowerCase() === localUserEmail && localUserEmail !== '';
    if (!isMine && chatMuted) return;
    const tag = msg.channel === 'team' ? '[TEAM]' : `[${msg.team === 'w' ? 'W' : 'B'}]`;
    const rawText = sanitizeChatText(String(msg.text || ''));
    const stkMatch = rawText.match(/^\[STICKER:([a-z0-9_]+)\]$/i);
    const stk = stkMatch ? STICKER_BY_ID[stkMatch[1].toLowerCase()] : null;

    const row = document.createElement('div');
    if (stk) {
      row.className = `chat-msg is-sticker ${msg.channel === 'team' ? 'team' : ''} ${isMine ? 'mine' : ''}`;
      const svgWrap = document.createElement('div');
      svgWrap.className = 'chat-msg-stk-svg';
      svgWrap.innerHTML = makeStickerSvg(stk);
      const txt = document.createElement('span');
      txt.textContent = `${tag} ${isMine ? 'You' : msg.senderName}: ${stk.label}`;
      row.appendChild(svgWrap);
      row.appendChild(txt);
      showCornerReactionPop({ sender: `${isMine ? 'YOU' : msg.senderName} ${tag}`, sticker: stk });
    } else {
      row.className = `chat-msg ${msg.channel === 'team' ? 'team' : ''} ${isMine ? 'mine' : ''}`;
      row.textContent = `${tag} ${isMine ? 'You' : msg.senderName}: ${rawText}`;
      if (isPureEmojiMsg(rawText)) {
        showCornerReactionPop({ sender: `${isMine ? 'YOU' : msg.senderName} ${tag}`, emoji: rawText, label: 'EMOTE' });
      } else if (rawText) {
        // Pop up normal & quick chat messages in the corner (always for incoming when chat is closed, and on send for preview)
        showCornerReactionPop({
          sender: `${isMine ? 'YOU' : msg.senderName} ${tag}`,
          text: rawText,
          isTeam: msg.channel === 'team'
        });
      }
    }
    if (!isMine && !stk) {
      const repBtn = document.createElement('button');
      repBtn.type = 'button';
      repBtn.className = 'chat-report-btn';
      repBtn.textContent = '🚩';
      repBtn.title = 'Report message';
      repBtn.style.cssText = 'margin-left:6px;background:transparent;border:0;cursor:pointer;font-size:0.75rem;opacity:0.7;';
      repBtn.addEventListener('click', () => {
        try {
          const log = JSON.parse(localStorage.getItem('soldierChessChatReports_v1') || '[]');
          log.push({ sender: msg.senderName || 'Player', text: rawText.slice(0, 120), at: Date.now() });
          localStorage.setItem('soldierChessChatReports_v1', JSON.stringify(log.slice(-50)));
        } catch (_) {}
        repBtn.textContent = '✓';
        repBtn.disabled = true;
        statusEl.textContent = '🚩 Message reported for moderation review.';
      });
      row.appendChild(repBtn);
    }
    listEl?.appendChild(row);
    if (listEl) listEl.scrollTop = listEl.scrollHeight;
    if (drawer.classList.contains('hidden') && !isMine) {
      chatUnreadCount++;
      if (unreadEl) { unreadEl.textContent = String(chatUnreadCount); unreadEl.classList.remove('hidden'); }
    }
  };

  const sendChatText = (text) => {
    const clean = sanitizeChatText((text || '').trim());
    if (!clean) return;
    const payload = {
      text: clean,
      senderName: localUserName,
      senderEmail: localUserEmail,
      team: playerSide,
      channel: gameMode === 'squad' ? activeChatChannel : 'all'
    };
    if (canUseOnlineChat) {
      pushMatchChat(onlineMatchId, payload).catch(() => {});
    } else {
      renderIncomingChatMsg(payload);
    }
  };

  sendBtn?.addEventListener('click', () => {
    sendChatText(inputEl?.value || '');
    if (inputEl) inputEl.value = '';
  });
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendChatText(inputEl.value);
      inputEl.value = '';
    }
  });
  quickRow?.querySelectorAll('[data-qmsg]').forEach((btn) => {
    btn.addEventListener('click', () => sendChatText(btn.getAttribute('data-qmsg')));
  });
  emojiGrid?.querySelectorAll('[data-emoji]').forEach((btn) => {
    btn.addEventListener('click', () => sendChatText(btn.getAttribute('data-emoji')));
  });
  stickerGrid?.querySelectorAll('[data-sticker]').forEach((btn) => {
    btn.addEventListener('click', () => sendChatText(`[STICKER:${btn.getAttribute('data-sticker')}]`));
  });

  if (canUseOnlineChat) {
    listenMatchChat(onlineMatchId, renderIncomingChatMsg);
  }
}
let isPaused = false;
let whiteSeconds = 0;
let blackSeconds = 0;
let desiredCamPos = null;
let isTopView = false;
let progress = loadProgress();

function aimCameraAtSide(side) {
  if (isTopView) return;
  desiredCamPos = getAspectFittedCamPos(side);
  markSceneActive();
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
let previewEnemySq = null;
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
  requestShadowUpdate();
  markSceneActive();
}

function updateHUD() {
  const rank = getRankForPoints(progress.rankPoints || 0);
  rankChipEl.textContent = `${rank.badge} ${rank.title} (${progress.rankPoints || 0} RP)`;
  if (coinCountEl) {
    const c = progress.coins ?? 0;
    coinCountEl.textContent = formatCoinsCompact(c);
    coinCountEl.title = `${c.toLocaleString('en-IN')} Military Coins`;
  }

const advTeamSize = Number(onlineMatchMeta?.teamSize || urlParams.get('size') || 2);
  greetingEl.textContent = gameMode === 'squad'
    ? `${advTeamSize}v${advTeamSize} Adventure (${playerSide === 'w' ? 'White' : 'Black'})`
    : (gameMode === 'online'
        ? `Online (${playerSide === 'w' ? 'White' : 'Black'})`
        : (gameMode === 'ai' ? `Level ${currentLevelCfg.level}` : '2 Players'));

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
  applyBattlefieldTheme();
  updateTimersUI();
  updateHintUndoLabels();
}

function triggerAIIfNeeded() {
  if (isPaused || gameState.gameOver || gameMode !== 'ai' || gameState.turn === playerSide) return;
  aiThinking = true;
  updateHUD();
  setTimeout(() => {
    aiThinking = false;
    if (isPaused || gameState.gameOver || gameState.turn === playerSide) return;
    let aiMove = chooseAIMove(gameState, currentLevelCfg);
    if (isTestCardsMode && aiMove) {
      const isBadMove = (m) =>
        activeCardEffects.freezes.some((f) => f.r === m.fromR && f.c === m.fromC && f.byTeam === playerSide) ||
        activeCardEffects.shields.some((s) => s.r === m.toR && s.c === m.toC && s.byTeam === playerSide && gameState.board[m.toR][m.toC]);
      if (isBadMove(aiMove)) {
        const alt = getLegalMoves(gameState, gameState.turn).find((m) => !isBadMove(m));
        if (alt) aiMove = alt;
      }
    }
    if (aiMove) executeMove(aiMove);
  }, 80);
}

function startLevel(levelNum) {
  progress.currentLevel = levelNum;
  currentLevelCfg = getLevelConfig(levelNum);
  if (isPuzzleMode) {
    activePuzzleBundle = getPuzzleState(activePuzzleIdx);
    gameState = cloneState(activePuzzleBundle.state);
    playerSide = activePuzzleBundle.puzzle.turn;
    const pInfo = loadPuzzleProgress();
    if (statusEl) statusEl.textContent = `🧩 ${activePuzzleBundle.puzzle.title} — Mate in 1! (🔥 ${pInfo.streak} streak)`;
  } else {
    gameState = createInitialState();
  }
  selectedSq = null;
  previewEnemySq = null;
  legalMovesForSelected = [];
  clearPieceJobBadge(true);
  isAnimating = false;
  aiThinking = false;
  isPaused = false;
  killStreakCount = 0;
  whiteSeconds = 0;
  blackSeconds = 0;
  matchHintsUsed = 0;
  matchUndosUsed = 0;
  applyBattlefieldTheme();
  updateTimersUI();
  warzoneAudio.setPaused(false);
  setHudBtn(pauseBtn, 'pause', 'Pause');
  modalPauseBtn.textContent = '⏸️ Pause Game';
  moveHistory = [];
  capturedByWhite = [];
  capturedByBlack = [];
  clearLegalMarkers();
  clearHintRings();
  clearLastMovePads();
  if (typeof stopMoveReplay === 'function') stopMoveReplay(false);
  desiredCamPos = null;
  clearActiveAnims();
  // Clean up any active card recoil timers / effects between matches
  cardRecoilMap.clear();
  exhaustedMatchCards.clear();
  teamCardUsedTurnIdx = -1;
  activeCardCastId = null;
  swapFirstSq = null;
  activeCardEffects.fog = null;
  activeCardEffects.ghosts = [];
  activeCardEffects.shields = [];
  activeCardEffects.freezes = [];
  activeCardEffects.decoys = [];
  activeCardEffects.rallySq = null;
  updateRecoilDOMTicks();
  renderCardTray();
  syncBoardMeshesFromState();
  updateCheckIndicator(false);
  renderCapturedAndLog();
  resultModal.classList.add('hidden');
  camera.position.copy(getAspectFittedCamPos(playerSide));
  controls.target.set(0, 0.2, 0);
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
        if (isTestCardsMode) {
          playSound('win');
          resultIconEl.innerHTML = renderResultStickerHtml('victory', 'assets/sticker-victory.png', 'Practice Complete');
          resultTitleEl.textContent = 'Practice Win!';
          resultDescEl.textContent = 'Card Test Sandbox complete — no Coins, XP, or Stage rewards earned.';
          rankUnlockBox.classList.add('hidden');
          if (coinRewardBox) coinRewardBox.classList.add('hidden');
          nextLevelBtn.style.display = 'none';
          openResultModal('victory');
          updateHUD();
          return true;
        }
        const wonLvl = currentLevelCfg.level;
        const baseWinCoins = getAiLevelCoinReward(wonLvl);
        progress = unlockNextLevel(wonLvl);
        progress = recordMatchStats('ai', true, 20);
        const streakBonus = getAiWinStreakBonus(progress.aiWinStreak || 0);
        const winCoins = baseWinCoins + streakBonus;
        progress = addCoins(winCoins);
        const xpRes = awardPlayerXP(60, true);
        progress = xpRes.prog;
        const milestone = xpRes.milestone;
        incrementMissionProgress('win_ai', 1);
        incrementMissionProgress('play_match', 1);
        recordMatchHistory({
          mode: 'ai',
          result: 'win',
          detail: `Cleared AI Stage ${wonLvl} (+${xpRes.xpGained} XP${xpRes.leveledUp ? ` → Lv.${xpRes.newLevel}` : ''})`,
          coinsEarned: winCoins + (milestone.claimed ? milestone.coins : 0),
          moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
        });
        playSound('win');

        resultIconEl.innerHTML = renderResultStickerHtml('victory', 'assets/sticker-victory.png', 'Victory');
        resultTitleEl.textContent = `AI Stage ${wonLvl} Cleared!`;
        resultDescEl.textContent = xpRes.leveledUp
          ? `LEVEL UP! Player Lv.${xpRes.newLevel} • +${xpRes.xpGained} XP`
          : `Checkmate! +${xpRes.xpGained} XP (Player Lv.${xpRes.newLevel})`;

        rankUnlockBox.classList.add('hidden');
        const crateRes = recordMilestoneWinForCrate();
        if (coinRewardBox && coinRewardText) {
          coinRewardBox.classList.remove('hidden');
          const sExtra = streakBonus > 0 ? ` (🔥 +${streakBonus} ${progress.aiWinStreak}-Win Streak!)` : '';
          const mExtra = milestone.claimed && milestone.coins > 0 ? ` + 🏆 ${milestone.coins.toLocaleString('en-IN')} Milestone` : '';
          coinRewardText.textContent = `+${winCoins.toLocaleString('en-IN')} Coins${sExtra}${mExtra} • Check Cards to claim earned cards!`;
        }
        nextLevelBtn.style.display = wonLvl < MAX_LEVELS ? 'inline-block' : 'none';
        openResultModal('victory');

        if (milestone.claimed && milestoneModal) {
          showMilestonePopup(milestone);
        }
      } else if (isPuzzleMode && activePuzzleBundle) {
        const res = recordPuzzleSolved(activePuzzleBundle.puzzle.id);
        if (res.rewardCoins > 0) progress = addCoins(res.rewardCoins);
        playSound('win');
        resultIconEl.innerHTML = renderResultStickerHtml('victory', 'assets/sticker-victory.png', 'Puzzle Solved');
        resultTitleEl.textContent = `🧩 ${activePuzzleBundle.puzzle.title} Solved!`;
        resultDescEl.textContent = `Checkmate in 1! Streak: 🔥 ${res.progress.streak} • Total solved: ${res.progress.solvedTotal}`;
        rankUnlockBox.classList.add('hidden');
        if (coinRewardBox && coinRewardText) {
          if (res.rewardCoins > 0) {
            coinRewardBox.classList.remove('hidden');
            coinRewardText.textContent = `+${res.rewardCoins} Puzzle Coins Earned!`;
          } else {
            coinRewardBox.classList.remove('hidden');
            coinRewardText.textContent = `Already claimed today — try the next puzzle!`;
          }
        }
        nextLevelBtn.textContent = 'Next Puzzle →';
        nextLevelBtn.style.display = 'inline-block';
        openResultModal('victory');
      } else {
        const winner = whiteWon ? 'White' : 'Black';
        const isVictory = gameMode === 'pvp' || whiteWon === (playerSide === 'w');
        resultIconEl.innerHTML = isVictory
          ? renderResultStickerHtml('victory', 'assets/sticker-victory.png', 'Victory')
          : renderResultStickerHtml('defeat', 'assets/sticker-defeat.png', 'Defeat');
        resultTitleEl.textContent = isVictory ? 'Victory!' : 'Mission Failed';
        resultDescEl.textContent = `Checkmate! ${winner} wins.`;
        rankUnlockBox.classList.add('hidden');
        if (isOnlineMatch) {
          const rRes = updateOnlineRank(isVictory);
          progress = rRes.prog;
          const winCoins = gameMode === 'squad' ? SQUAD_WIN_COINS : ONLINE_WIN_COINS;
          const lossCoins = gameMode === 'squad' ? SQUAD_LOSS_COINS : ONLINE_LOSS_COINS;
          const earnedCoins = isVictory ? winCoins : lossCoins;
          const xpRes = awardPlayerXP(isVictory ? (gameMode === 'squad' ? 120 : 100) : (gameMode === 'squad' ? 40 : 35), true);
          progress = xpRes.prog;
          if (isVictory) {
            progress = addCoins(winCoins);
            if (gameMode === 'squad') recordSquadWin();
            const crateRes = recordMilestoneWinForCrate();
            if (rRes.newRank.title !== rRes.oldRank.title) {
              rankUnlockBox.classList.remove('hidden');
              newRankBadgeEl.textContent = rRes.newRank.badge;
              newRankTextEl.textContent = `Rank Up: ${rRes.newRank.title} (+25 RP)!`;
            }
            if (coinRewardBox && coinRewardText) {
              coinRewardBox.classList.remove('hidden');
              const mExtra = xpRes.milestone.claimed && xpRes.milestone.coins > 0 ? ` + 🏆 ${xpRes.milestone.coins}` : '';
              coinRewardText.textContent = `+${winCoins} Coins${mExtra} & +${xpRes.xpGained} XP • Check Cards to claim!`;
            }
          } else {
            progress = addCoins(lossCoins);
            resultDescEl.textContent = `Checkmate! ${winner} wins. (${rRes.delta} RP • +${xpRes.xpGained} XP)`;
            if (coinRewardBox && coinRewardText) {
              coinRewardBox.classList.remove('hidden');
              const mExtra = xpRes.milestone.claimed && xpRes.milestone.coins > 0 ? ` + 🏆 ${xpRes.milestone.coins}` : '';
              coinRewardText.textContent = `+${lossCoins} Effort Bonus Coins${mExtra} & +${xpRes.xpGained} XP!`;
            }
          }
          if (xpRes.milestone.claimed && milestoneModal) {
            showMilestonePopup(xpRes.milestone);
          }
          recordMatchHistory({
            mode: gameMode,
            result: isVictory ? 'win' : 'loss',
            detail: `${gameMode === 'squad' ? '2v2 Squad' : 'Online'} ${isVictory ? 'Win (+25 RP)' : 'Loss (-15 RP)'}`,
            coinsEarned: earnedCoins,
            moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
          });
          incrementMissionProgress('play_match', 1);
        } else if (gameMode === 'pvp') {
          progress = addCoins(PVP_MATCH_COINS);
          const xpRes = awardPlayerXP(40, true);
          progress = xpRes.prog;
          progress = recordMatchStats('pvp', true, 5);
          incrementMissionProgress('play_pvp', 1);
          incrementMissionProgress('play_match', 1);
          recordMatchHistory({
            mode: 'pvp',
            result: 'win',
            detail: `${winner} won 2-Player match (+${xpRes.xpGained} XP)`,
            coinsEarned: PVP_MATCH_COINS,
            moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
          });
          if (coinRewardBox && coinRewardText) {
            coinRewardBox.classList.remove('hidden');
            coinRewardText.textContent = `+${PVP_MATCH_COINS} Coins & +${xpRes.xpGained} XP (Lv.${xpRes.newLevel})!`;
          }
          if (xpRes.milestone.claimed && milestoneModal) {
            showMilestonePopup(xpRes.milestone);
          }
        } else {
          let aiLossCoins = 0;
          if (gameMode === 'ai' && !isTestCardsMode) {
            recordAiLoss();
            if (moveHistory.length >= 10) {
              aiLossCoins = AI_EFFORT_LOSS_COINS;
              progress = addCoins(aiLossCoins);
            }
            const xpRes = awardPlayerXP(20, true);
            progress = xpRes.prog;
            resultDescEl.textContent = `Checkmate! ${winner} wins. (+${xpRes.xpGained} XP • Lv.${xpRes.newLevel})`;
            if (xpRes.milestone.claimed && milestoneModal) {
              showMilestonePopup(xpRes.milestone);
            }
          } else if (gameMode === 'ai' && isTestCardsMode) {
            resultDescEl.textContent = `Checkmate! ${winner} wins. (Card Test Sandbox — no rewards/losses recorded.)`;
          }
          if (!isTestCardsMode) {
            incrementMissionProgress('play_match', 1);
            recordMatchHistory({
              mode: 'ai',
              result: 'loss',
              detail: `Defeat on Level ${currentLevelCfg.level}`,
              coinsEarned: aiLossCoins,
              moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
            });
          }
          if (coinRewardBox && coinRewardText) {
            if (aiLossCoins > 0) {
              coinRewardBox.classList.remove('hidden');
              coinRewardText.textContent = `+${aiLossCoins} Effort Bonus Coins (Played ${moveHistory.length} moves)!`;
            } else {
              coinRewardBox.classList.add('hidden');
            }
          }
        }
        nextLevelBtn.style.display = 'none';
        openResultModal(isVictory ? 'victory' : 'defeat');
      }
      statusEl.textContent = `Checkmate! ${gameState.turn === 'b' ? 'White' : 'Black'} wins!`;
      // Cinematic camera pull-in toward the fallen King on checkmate!
      const matedCode = gameState.turn + 'K';
      for (let kr = 0; kr < 8; kr++) {
        for (let kc = 0; kc < 8; kc++) {
          if (gameState.board[kr][kc] === matedCode) {
            const kp = squareToWorld(kr, kc);
            const zSign = playerSide === 'w' ? 1 : -1;
            desiredCamPos = new THREE.Vector3(
              kp.x * 0.45,
              isMobilePerf ? 5.6 : 6.4,
              kp.z * 0.45 + zSign * (isMobilePerf ? 5.1 : 5.6)
            );
            break;
          }
        }
      }
    } else if (isTestCardsMode) {
      gameState.gameOver = true;
      resultIconEl.innerHTML = renderResultStickerHtml('draw', 'assets/sticker-draw.png', 'Match Draw');
      resultTitleEl.textContent = 'Stalemate';
      resultDescEl.textContent = 'Card Test Sandbox draw — no rewards recorded.';
      rankUnlockBox.classList.add('hidden');
      if (coinRewardBox) coinRewardBox.classList.add('hidden');
      nextLevelBtn.style.display = 'none';
      openResultModal('draw');
      updateHUD();
      return true;
    } else {
      gameState.gameOver = true;
      const drawXp = awardPlayerXP(30, true);
      progress = drawXp.prog;
      recordMatchHistory({
        mode: gameMode,
        result: 'draw',
        detail: `Stalemate (+${drawXp.xpGained} XP)`,
        coinsEarned: 0,
        moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
      });
      resultIconEl.innerHTML = renderResultStickerHtml('draw', 'assets/sticker-draw.png', 'Match Draw');
      resultTitleEl.textContent = 'Stalemate';
      resultDescEl.textContent = `Draw — No legal moves remaining. (+${drawXp.xpGained} XP • Lv.${drawXp.newLevel})`;
      rankUnlockBox.classList.add('hidden');
      if (coinRewardBox) coinRewardBox.classList.add('hidden');
      nextLevelBtn.style.display = 'none';
      openResultModal('draw');
      if (drawXp.milestone.claimed && milestoneModal) showMilestonePopup(drawXp.milestone);
    }
    updateHUD();
    return true;
  }

  if (gameState.halfMoveClock >= 100 || isInsufficientMaterial(gameState.board)) {
    gameState.gameOver = true;
    if (isTestCardsMode) {
      resultIconEl.innerHTML = renderResultStickerHtml('draw', 'assets/sticker-draw.png', 'Match Draw');
      resultTitleEl.textContent = 'Draw';
      resultDescEl.textContent = 'Card Test Sandbox draw — no rewards recorded.';
      rankUnlockBox.classList.add('hidden');
      if (coinRewardBox) coinRewardBox.classList.add('hidden');
      nextLevelBtn.style.display = 'none';
      openResultModal('draw');
      updateHUD();
      return true;
    }
    const drawXp = awardPlayerXP(30, true);
    progress = drawXp.prog;
    recordMatchHistory({
      mode: gameMode,
      result: 'draw',
      detail: `Draw (+${drawXp.xpGained} XP)`,
      coinsEarned: 0,
      moves: moveHistory.map((h) => ({ ...h.move, label: h.label }))
    });
    resultIconEl.innerHTML = renderResultStickerHtml('draw', 'assets/sticker-draw.png', 'Match Draw');
    resultTitleEl.textContent = 'Draw';
    resultDescEl.textContent = `Insufficient material or 50-move draw. (+${drawXp.xpGained} XP • Lv.${drawXp.newLevel})`;
    rankUnlockBox.classList.add('hidden');
    if (coinRewardBox) coinRewardBox.classList.add('hidden');
    nextLevelBtn.style.display = 'none';
    openResultModal('draw');
    if (drawXp.milestone.claimed && milestoneModal) showMilestonePopup(drawXp.milestone);
    return true;
  }
  return false;
}

function executeMove(move, isRemote = false) {
  clearPieceJobBadge(true);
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
  moveHistory.push({
    label,
    snapshot,
    capWBefore,
    capBBefore,
    move: { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC, promo: move.promo || null }
  });
  if (isOnlineMatch && onlineMatchId && !isRemote) {
    lastOnlineMoveIdx = moveHistory.length;
    pushOnlineMove(onlineMatchId, {
      fromR: move.fromR,
      fromC: move.fromC,
      toR: move.toR,
      toC: move.toC,
      promo: move.promo || null,
      by: playerSide,
      byEmail: localUserEmail,
      idx: lastOnlineMoveIdx
    }).catch((err) => console.warn('pushOnlineMove failed:', err));
  }
  shiftCardCoordsOnMove(move);
  renderCapturedAndLog();
  if (gameMode === 'squad' || isTestCardsMode) setTimeout(refreshCardVisuals, 10);

  const attackerMesh = pieceGrid[move.fromR][move.fromC];
  const victimMesh = capCoords ? pieceGrid[capCoords.r][capCoords.c] : null;
  const targetPos = squareToWorld(move.toR, move.toC);

  pieceGrid[move.fromR][move.fromC] = null;
  if (capCoords) pieceGrid[capCoords.r][capCoords.c] = null;

  let finalMesh = attackerMesh;
  if (move.promo) {
    incrementAchievementStat('promotions', 1);
    if (gameMode === 'pvp' || pieceCode[0] === playerSide) {
      incrementMissionProgress('promote', 1);
    }
    const prevPos = attackerMesh.position.clone();
    const prevRotY = attackerMesh.rotation.y;
    disposePieceInstance(attackerMesh);
    finalMesh = buildPieceMesh(pieceCode[0] + move.promo);
    finalMesh.position.copy(prevPos);
    finalMesh.rotation.y = prevRotY;
    finalMesh.userData.team = pieceCode[0];
    finalMesh.userData.baseScaleY = finalMesh.scale.y || 1;
    allPiecesGroup.add(finalMesh);
  }
  pieceGrid[move.toR][move.toC] = finalMesh;

  if (rookMove) {
    incrementAchievementStat('castles', 1);
    if (gameMode === 'pvp' || pieceCode[0] === playerSide) {
      incrementMissionProgress('castle', 1);
    }
    const rookMesh = pieceGrid[rookMove.fromR][rookMove.fromC];
    pieceGrid[rookMove.fromR][rookMove.fromC] = null;
    pieceGrid[rookMove.toR][rookMove.toC] = rookMesh;
    if (rookMesh) queueWalk(rookMesh, squareToWorld(rookMove.toR, rookMove.toC));
    showEventSticker('assets/sticker-castling.png', 2000);
  } else if (move.enPassant) {
    showEventSticker('assets/sticker-en-passant.png', 2000);
  }

  gameState = next;
  selectedSq = null;
  legalMovesForSelected = [];
  clearLegalMarkers();
  clearHintRings();
  setLastMovePads(move.fromR, move.fromC, move.toR, move.toC);
  isAnimating = true;

  const finishTurn = () => {
    isAnimating = false;
    spawnLandingPulse(move.toR, move.toC);
    updateCheckIndicator(true);
    updateHUD();
    if (isPuzzleMode && activePuzzleBundle) {
      const legalNext = getLegalMoves(gameState, gameState.turn);
      const isMate = isInCheck(gameState.board, gameState.turn) && legalNext.length === 0;
      if (isMate) {
        checkGameEnd();
      } else {
        // Wrong move in puzzle — bounce cleanly back so player can retry!
        statusEl.textContent = '❌ Not checkmate — try another move!';
        playSound('check');
        isAnimating = true;
        setTimeout(() => {
          isAnimating = false;
          gameState = cloneState(activePuzzleBundle.state);
          moveHistory = [];
          clearLastMovePads();
          syncBoardMeshesFromState();
          updateCheckIndicator(false);
          updateHUD();
          statusEl.textContent = `🧩 ${activePuzzleBundle.puzzle.title} — Try again! (Tap Hint if stuck)`;
        }, 750);
      }
      return;
    }
    if (!checkGameEnd()) {
      if (gameMode === 'pvp') {
        aimCameraAtSide(gameState.turn);
      } else {
        triggerAIIfNeeded();
      }
    }
  };

  if (captured && victimMesh) {
    if (gameMode === 'pvp' || pieceCode[0] === playerSide) {
      incrementMissionProgress('capture', 1);
      if (captured[1] === 'Q') incrementMissionProgress('capture_queen', 1);
      recordCaptureStat(1);
      awardPlayerXP(4, false);
    }
    runCombatElimination(pieceCode, finalMesh, victimMesh, targetPos, finishTurn);
  } else {
    queueWalk(finalMesh, targetPos, finishTurn);
  }
}

// ==================== RAYCASTING (CLICK / TAP PIECE OR SQUARE) ====================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
let dragStartSq = null;
let dragMovesCache = [];

window.addEventListener('pointerdown', () => {
  if (window.innerWidth <= 950 && screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}, { once: true });

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
  dragStartSq = null;
  dragMovesCache = [];
  markSceneActive();
  if (isPaused || gameState.gameOver || isAnimating || aiThinking || activeCardCastId) return;
  const isOwnTurn = !((gameMode === 'ai' || isOnlineMatch) && gameState.turn !== playerSide);
  if (!isOwnTurn) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const picked = pickBoardSquareFromRay();
  if (picked) {
    const code = gameState.board[picked.row]?.[picked.col];
    const isFrozen = activeCardEffects.freezes.some((f) => f.r === picked.row && f.c === picked.col && f.byTeam !== gameState.turn);
    if (code && code[0] === gameState.turn && !isFrozen) {
      dragStartSq = { r: picked.row, c: picked.col };
      dragMovesCache = getLegalMoves(gameState, gameState.turn).filter((m) => m.fromR === picked.row && m.fromC === picked.col);
    }
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' && !dragStartSq) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const tileHits = raycaster.intersectObjects(tileMeshes, false);
  if (tileHits.length > 0) {
    const ud = tileHits[0].object.userData;
    hoverTileRing.position.set((ud.col - 3.5) * TILE_SIZE, 0.091, (ud.row - 3.5) * TILE_SIZE);
    const isDragTarget = dragStartSq && dragMovesCache.some((m) => m.toR === ud.row && m.toC === ud.col);
    hoverTileMat.color.set(isDragTarget ? '#22c55e' : '#f8fafc');
    hoverTileMat.opacity = isDragTarget ? 0.85 : 0.28;
    hoverTileRing.visible = true;
    if (dragStartSq && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
      selectedSq = dragStartSq;
      legalMovesForSelected = dragMovesCache;
      showLegalMarkers(legalMovesForSelected, gameState.board);
    }
  } else {
    hoverTileRing.visible = false;
  }
  // Desktop hover: show floating chess-job hologram above whichever piece the cursor is over!
  if (e.pointerType !== 'touch' && !dragStartSq && !isAnimating && !isPaused) {
    const nowMs = performance.now();
    if (nowMs - jobBadgeState.lastHoverProbeMs >= 45) {
      jobBadgeState.lastHoverProbeMs = nowMs;
      const hovered = pickBoardSquareFromRay();
      if (hovered && gameState.board[hovered.row]?.[hovered.col]) {
        const hGhost = activeCardEffects.ghosts.some(
          (g) => g.r === hovered.row && g.c === hovered.col && g.byTeam !== cardViewPerspective
        );
        setHoverPieceBadge(hGhost ? null : hovered.row, hGhost ? null : hovered.col);
      } else {
        setHoverPieceBadge(null, null);
      }
    }
  }
}, { passive: true });
renderer.domElement.addEventListener('pointerleave', () => {
  hoverTileRing.visible = false;
  setHoverPieceBadge(null, null);
});
renderer.domElement.addEventListener('wheel', markSceneActive, { passive: true });

function findGridCoordsForPieceRoot(rootObj) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (pieceGrid[r][c] === rootObj) return { row: r, col: c };
    }
  }
  return null;
}

function pickBoardSquareFromRay() {
  // 1) First raycast against full 3D piece bodies (head, torso, weapon, shield, legs — not just the bottom tile!)
  const pieceHits = raycaster.intersectObjects(allPiecesGroup.children, true);
  let fallbackPieceCoord = null;
  const seenRoots = new Set();
  for (let i = 0; i < pieceHits.length; i++) {
    let cur = pieceHits[i].object;
    while (cur && cur.parent && cur.parent !== allPiecesGroup) {
      cur = cur.parent;
    }
    if (!cur || cur.parent !== allPiecesGroup || seenRoots.has(cur)) continue;
    seenRoots.add(cur);
    if (!cur.visible) continue;
    const coords = findGridCoordsForPieceRoot(cur);
    if (!coords) continue;
    const { row, col } = coords;
    const code = gameState.board[row]?.[col];
    if (!code) continue;
    // Skip hidden enemy Ghost pieces so ray passes through them fairly
    const isHiddenGhost = activeCardEffects.ghosts.some(
      (g) => g.r === row && g.c === col && g.byTeam !== cardViewPerspective
    );
    if (isHiddenGhost) continue;
    // Priority: if a friendly piece is already selected & this piece is a legal capture target, grab it immediately!
    if (selectedSq && legalMovesForSelected.some((m) => m.toR === row && m.toC === col)) {
      return coords;
    }
    // Priority: clicking any part of your own piece selects it immediately
    if (code[0] === gameState.turn) {
      return coords;
    }
    if (!fallbackPieceCoord) fallbackPieceCoord = coords;
  }
  if (fallbackPieceCoord) return fallbackPieceCoord;

  // 2) Fallback: raycast against flat chessboard tiles for empty destination squares
  const tileHits = raycaster.intersectObjects(tileMeshes, false);
  if (tileHits.length === 0) return null;
  return tileHits[0].object.userData;
}

renderer.domElement.addEventListener('pointerup', async (e) => {
  const tapTol = e.pointerType === 'touch' ? 14 : 9;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  // Drag-and-drop move execution when releasing on a legal square!
  if (dist > tapTol) {
    const startSq = dragStartSq;
    const moves = dragMovesCache;
    dragStartSq = null;
    dragMovesCache = [];
    if (!startSq || isPaused || gameState.gameOver || isAnimating || aiThinking) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const tileHits = raycaster.intersectObjects(tileMeshes, false);
    if (tileHits.length > 0) {
      const { row: tr, col: tc } = tileHits[0].object.userData;
      const match = moves.find((m) => m.toR === tr && m.toC === tc);
      if (match) {
        if (match.promo) {
          executeMove({ ...match, promo: 'Q' });
        } else {
          executeMove(match);
        }
        return;
      }
    }
    return;
  }
  dragStartSq = null;
  dragMovesCache = [];
  if (isPaused || gameState.gameOver || isAnimating || aiThinking) return;
  const isOwnTurn = !((gameMode === 'ai' || isOnlineMatch) && gameState.turn !== playerSide);

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const picked = pickBoardSquareFromRay();
  if (!picked) return;
  const { row, col } = picked;

  // Read-only enemy piece move preview works even while waiting for opponent's turn!
  if (!isOwnTurn) {
    const codePeek = gameState.board[row][col];
    const isHiddenGhost = activeCardEffects.ghosts.some(
      (g) => g.r === row && g.c === col && g.byTeam !== cardViewPerspective
    );
    if (codePeek && codePeek[0] !== playerSide && !isHiddenGhost) {
      const stillOn = togglePinnedPieceBadge(row, col);
      if (!stillOn) {
        previewEnemySq = null;
        clearLegalMarkers();
        updateHUD();
        return;
      }
      previewEnemySq = { r: row, c: col };
      const enemyMoves = getLegalMoves({ ...gameState, turn: codePeek[0] }, codePeek[0]).filter(
        (m) => m.fromR === row && m.fromC === col
      );
      showEnemyPreviewMarkers(enemyMoves, gameState.board, previewEnemySq);
      statusEl.textContent = `👁️ Enemy ${FILES[col].toUpperCase()}${8 - row} moves (view only)`;
    } else if (codePeek && codePeek[0] === playerSide) {
      // Allow inspecting your own pieces while waiting for opponent's turn!
      togglePinnedPieceBadge(row, col);
    } else if (previewEnemySq || jobBadgeState.pinnedCoord) {
      previewEnemySq = null;
      clearPieceJobBadge(true);
      clearLegalMarkers();
      updateHUD();
    }
    return;
  }

  // Handle Power Card targeting in Adventure 2v2 mode
  if (activeCardCastId && (gameMode === 'squad' || isTestCardsMode)) {
    const def = getCardDef(activeCardCastId);
    const code = gameState.board[row][col];
    if (def?.target === 'friendly' && code && code[0] === playerSide) {
      await fireCardPlay(activeCardCastId, { r: row, c: col }, null);
      return;
    }
    if (def?.target === 'enemy_non_king' && code && code[0] !== playerSide && code[1] !== 'K') {
      await fireCardPlay(activeCardCastId, { r: row, c: col }, null);
      return;
    }
    if (def?.target === 'empty_half' && !code) {
      const inOwnHalf = playerSide === 'w' ? row >= 4 : row <= 3;
      if (inOwnHalf) {
        await fireCardPlay(activeCardCastId, { r: row, c: col }, null);
        return;
      }
      statusEl.textContent = 'Pick an empty square on YOUR half!';
      return;
    }
    if (def?.target === 'friendly_pair' && code && code[0] === playerSide && code[1] !== 'K') {
      if (!swapFirstSq) {
        swapFirstSq = { r: row, c: col };
        statusEl.textContent = '🔄 Swap: Now tap 2nd friendly piece (not King)!';
        return;
      }
      if (swapFirstSq.r !== row || swapFirstSq.c !== col) {
        await fireCardPlay(activeCardCastId, swapFirstSq, { r: row, c: col });
        return;
      }
    }
    if (def?.target === 'friendly_pawn' && code === `${playerSide}P`) {
      const dir = playerSide === 'w' ? -1 : 1;
      const r1 = row + dir;
      const r2 = row + dir * 2;
      const destR = (r2 >= 0 && r2 < 8 && !gameState.board[r1]?.[col] && !gameState.board[r2]?.[col])
        ? r2
        : ((r1 >= 0 && r1 < 8 && !gameState.board[r1]?.[col]) ? r1 : -1);
      if (destR >= 0) {
        await fireCardPlay(activeCardCastId, { r: row, c: col }, { r: destR, c: col });
        return;
      }
      statusEl.textContent = 'That Pawn is blocked!';
      return;
    }
    statusEl.textContent = `${def?.icon || '🃏'} Invalid square! Tap a blue-ringed square (or ✕ to cancel).`;
    return;
  }

  if (selectedSq) {
    const match = legalMovesForSelected.find(m => m.toR === row && m.toC === col);
    if (match) {
      // Block capture if target square has an active Iron Shield card!
      const isShielded = activeCardEffects.shields.some((s) => s.r === row && s.c === col && s.byTeam !== gameState.turn);
      if (isShielded && gameState.board[row][col]) {
        statusEl.textContent = '🛡️ That piece is protected by Iron Shield!';
        return;
      }
      const runWithSquadLock = async (mv) => {
        if (gameMode === 'squad' && onlineMatchId) {
          const gotLock = await claimTurnLock(onlineMatchId, moveHistory.length + 1, localUserEmail);
          if (!gotLock) {
            statusEl.textContent = '🤝 Teammate already played this turn!';
            return;
          }
        }
        executeMove(mv);
      };
      if (match.promo) {
        promoModal.classList.remove('hidden');
        const onPick = (ev) => {
          const btn = ev.target.closest('button[data-promo]');
          if (!btn) return;
          promoModal.classList.add('hidden');
          promoGrid.removeEventListener('click', onPick);
          runWithSquadLock({ ...match, promo: btn.dataset.promo });
        };
        promoGrid.addEventListener('click', onPick);
        return;
      }
      await runWithSquadLock(match);
      return;
    }
  }

  const clickedCode = gameState.board[row][col];
  if (clickedCode && clickedCode[0] === gameState.turn) {
    const isFrozen = activeCardEffects.freezes.some((f) => f.r === row && f.c === col && f.byTeam !== gameState.turn);
    if (isFrozen) {
      togglePinnedPieceBadge(row, col);
      statusEl.textContent = '🧊 This piece is Frozen for 1 turn!';
      return;
    }
    // Tapping the already-selected friendly piece again hides its floating job badge (and clears selection)!
    if (selectedSq && selectedSq.r === row && selectedSq.c === col) {
      clearPieceJobBadge(true);
      previewEnemySq = null;
      selectedSq = null;
      legalMovesForSelected = [];
      clearLegalMarkers();
      updateHUD();
      return;
    }
    previewEnemySq = null;
    selectedSq = { r: row, c: col };
    togglePinnedPieceBadge(row, col);
    legalMovesForSelected = getLegalMoves(gameState, gameState.turn).filter(
      m => m.fromR === row && m.fromC === col
    );
    showLegalMarkers(legalMovesForSelected, gameState.board);
    statusEl.textContent = `Selected ${FILES[col].toUpperCase()}${8 - row} — Choose target square`;
  } else if (clickedCode && clickedCode[0] !== gameState.turn) {
    // Read-only threat preview: show where this enemy piece can move/capture, never let player move it!
    const isHiddenGhost = activeCardEffects.ghosts.some(
      (g) => g.r === row && g.c === col && g.byTeam !== cardViewPerspective
    );
    if (isHiddenGhost) {
      clearPieceJobBadge(true);
      previewEnemySq = null;
      selectedSq = null;
      legalMovesForSelected = [];
      clearLegalMarkers();
      updateHUD();
      return;
    }
    selectedSq = null;
    legalMovesForSelected = [];
    const stillOn = togglePinnedPieceBadge(row, col);
    if (!stillOn) {
      previewEnemySq = null;
      clearLegalMarkers();
      updateHUD();
      return;
    }
    previewEnemySq = { r: row, c: col };
    const enemyMoves = getLegalMoves({ ...gameState, turn: clickedCode[0] }, clickedCode[0]).filter(
      (m) => m.fromR === row && m.fromC === col
    );
    showEnemyPreviewMarkers(enemyMoves, gameState.board, previewEnemySq);
    statusEl.textContent = `👁️ Enemy ${FILES[col].toUpperCase()}${8 - row} moves (view only)`;
  } else {
    clearPieceJobBadge(true);
    previewEnemySq = null;
    selectedSq = null;
    legalMovesForSelected = [];
    clearLegalMarkers();
    updateHUD();
  }
});

// ==================== 2000-LEVEL MODAL UI ====================
let activeTierStart = 1;

function renderLevelsModal() {
  const rank = getRankForPoints(progress.rankPoints || 0);
  campaignSummaryEl.textContent = `Unlocked: ${progress.unlockedLevel} / ${MAX_LEVELS} • Rank: ${rank.badge} ${rank.title} • Coins: ${progress.coins ?? 0}`;

  tierTabsEl.innerHTML = '';
  for (let s = 1; s <= MAX_LEVELS; s += 50) {
    const e = Math.min(MAX_LEVELS, s + 49);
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
  const end = Math.min(MAX_LEVELS, activeTierStart + 49);
  for (let lvl = activeTierStart; lvl <= end; lvl++) {
    const unlocked = lvl <= progress.unlockedLevel;
    const rnk = getRankForPoints(lvl * 10);
    const btn = document.createElement('button');
    btn.className = `level-tile ${unlocked ? '' : 'locked'} ${lvl === currentLevelCfg.level ? 'current' : ''}`;
    btn.disabled = !unlocked;
    btn.innerHTML = `<span class="lvl-num">${unlocked ? '' : '🔒 '}L${lvl}</span><span class="lvl-rank">${rnk.badge} ${rnk.title}</span>`;
    if (unlocked) {
      btn.addEventListener('click', () => {
        gameMode = 'ai';
        setHudBtn(modeToggleBtn, 'ai', 'vs AI');
        levelsModal.classList.add('hidden');
        startLevel(lvl);
      });
    }
    levelsGridEl.appendChild(btn);
  }
}

// HUD Button Events
if (levelsBtn) {
  levelsBtn.addEventListener('click', () => {
    activeTierStart = Math.floor((currentLevelCfg.level - 1) / 50) * 50 + 1;
    renderLevelsModal();
    levelsModal.classList.remove('hidden');
  });
}
if (closeLevelsBtn) closeLevelsBtn.addEventListener('click', () => levelsModal.classList.add('hidden'));

modeToggleBtn.addEventListener('click', () => {
  if (isOnlineMatch || isAnimating || aiThinking) return;
  gameMode = gameMode === 'ai' ? 'pvp' : 'ai';
  setHudBtn(modeToggleBtn, gameMode === 'ai' ? 'ai' : 'pvp', gameMode === 'ai' ? 'vs AI' : '2 Players');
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

restartBtn.addEventListener('click', () => {
  if (isOnlineMatch) return;
  startLevel(currentLevelCfg.level);
});

undoBtn.addEventListener('click', () => {
  if (isOnlineMatch || isPaused || isAnimating || aiThinking || moveHistory.length === 0) return;
  let steps = 1;
  if (gameMode === 'ai' && gameState.turn === playerSide && moveHistory.length >= 2) {
    steps = 2;
  }
  const idx = moveHistory.length - steps;
  if (idx < 0) return;
  const undoCost = matchUndosUsed === 0 ? 0 : UNDO_COST_OFFLINE;
  if (undoCost > 0) {
    const res = spendCoins(undoCost);
    if (!res.ok) {
      statusEl.textContent = `⚠️ Need ${undoCost} Coins for extra Undo!`;
      return;
    }
    progress = res.prog;
  }
  matchUndosUsed += 1;
  const entry = moveHistory[idx];
  gameState = cloneState(entry.snapshot);
  capturedByWhite = entry.capWBefore.slice();
  capturedByBlack = entry.capBBefore.slice();
  moveHistory = moveHistory.slice(0, idx);
  selectedSq = null;
  legalMovesForSelected = [];
  clearLegalMarkers();
  clearHintRings();
  clearLastMovePads();
  if (typeof stopMoveReplay === 'function') stopMoveReplay(false);
  desiredCamPos = null;
  clearActiveAnims();
  // Clean up any active card recoil timers / effects between matches
  cardRecoilMap.clear();
  exhaustedMatchCards.clear();
  teamCardUsedTurnIdx = -1;
  activeCardCastId = null;
  swapFirstSq = null;
  activeCardEffects.fog = null;
  activeCardEffects.ghosts = [];
  activeCardEffects.shields = [];
  activeCardEffects.freezes = [];
  activeCardEffects.decoys = [];
  activeCardEffects.rallySq = null;
  updateRecoilDOMTicks();
  renderCardTray();
  syncBoardMeshesFromState();
  updateCheckIndicator(false);
  renderCapturedAndLog();
  resultModal.classList.add('hidden');
  if (gameMode === 'pvp') {
    aimCameraAtSide(gameState.turn);
  }
  updateHUD();
  if (undoCost > 0) {
    statusEl.textContent = `↩️ Move undone (-${undoCost} Coins)`;
  }
});

if (hintBtn) {
  hintBtn.addEventListener('click', () => {
    if (isOnlineMatch || isPaused || isAnimating || aiThinking || gameState.gameOver) return;
    if (isPuzzleMode && activePuzzleBundle) {
      const s = activePuzzleBundle.solutionMove;
      hintRingFrom.position.set((s.fromC - 3.5) * TILE_SIZE, 0.098, (s.fromR - 3.5) * TILE_SIZE);
      hintRingTo.position.set((s.toC - 3.5) * TILE_SIZE, 0.098, (s.toR - 3.5) * TILE_SIZE);
      hintRingFrom.visible = true;
      hintRingTo.visible = true;
      statusEl.textContent = `💡 ${activePuzzleBundle.puzzle.hint}`;
      return;
    }
    if (gameMode === 'ai' && gameState.turn !== playerSide) return;
    const hintCost = matchHintsUsed === 0 ? 0 : HINT_COST_OFFLINE;
    if (hintCost > 0) {
      const res = spendCoins(hintCost);
      if (!res.ok) {
        statusEl.textContent = `⚠️ Need ${hintCost} Coins for Hint!`;
        return;
      }
      progress = res.prog;
    }
    matchHintsUsed += 1;
    incrementMissionProgress('use_hint', 1);
    incrementAchievementStat('hintsUsed', 1);
    updateHUD();
    const best = chooseAIMove(gameState, { aiDepth: 2, blunderChance: 0 });
    if (best) {
      hintRingFrom.position.set((best.fromC - 3.5) * TILE_SIZE, 0.098, (best.fromR - 3.5) * TILE_SIZE);
      hintRingTo.position.set((best.toC - 3.5) * TILE_SIZE, 0.098, (best.toR - 3.5) * TILE_SIZE);
      hintRingFrom.visible = true;
      hintRingTo.visible = true;
      statusEl.textContent = hintCost > 0
        ? `💡 Hint active (Blue Rings) — -${hintCost} Coins`
        : '💡 Hint active (Blue Rings) — 1st Free!';
    }
  });
}

let replayTimer = null;
let replaySnapshotState = null;
const replayMovesBtn = document.getElementById('replayMovesBtn');

function stopMoveReplay(restore = true) {
  if (replayTimer) {
    clearInterval(replayTimer);
    replayTimer = null;
  }
  if (replayMovesBtn) {
    replayMovesBtn.classList.remove('playing');
    replayMovesBtn.textContent = '▶ Replay';
  }
  if (restore && replaySnapshotState) {
    gameState = replaySnapshotState;
    replaySnapshotState = null;
    syncBoardMeshesFromState();
    const last = moveHistory[moveHistory.length - 1]?.move;
    if (last) setLastMovePads(last.fromR, last.fromC, last.toR, last.toC);
    else clearLastMovePads();
    updateHUD();
  } else {
    replaySnapshotState = null;
  }
}

replayMovesBtn?.addEventListener('click', () => {
  if (replayTimer) {
    stopMoveReplay(true);
    return;
  }
  if (moveHistory.length === 0) {
    statusEl.textContent = 'No moves to replay yet!';
    return;
  }
  replaySnapshotState = cloneState(gameState);
  moveDrawer.classList.add('hidden');
  replayMovesBtn.classList.add('playing');
  replayMovesBtn.textContent = '⏹ Stop';
  let st = createInitialState();
  let stepIdx = 0;
  gameState = st;
  clearLastMovePads();
  syncBoardMeshesFromState();
  statusEl.textContent = `▶ Replay 0 / ${moveHistory.length}`;
  replayTimer = setInterval(() => {
    if (stepIdx >= moveHistory.length) {
      stopMoveReplay(true);
      statusEl.textContent = '✅ Replay complete';
      return;
    }
    const m = moveHistory[stepIdx].move;
    const res = applyMove(st, m);
    st = res.next;
    gameState = st;
    syncBoardMeshesFromState();
    setLastMovePads(m.fromR, m.fromC, m.toR, m.toC);
    playSound('step');
    stepIdx++;
    statusEl.textContent = `▶ Replay ${stepIdx} / ${moveHistory.length}`;
  }, 680);
});

// First-time quick onboarding tip pill (shown once, saved in localStorage)
const onboardingTipEl = document.getElementById('onboardingTip');
const dismissTipBtn = document.getElementById('dismissTipBtn');
const TIP_SEEN_KEY = 'soldierChessOnboardingTip_v1';
if (onboardingTipEl && dismissTipBtn) {
  let seen = false;
  try { seen = localStorage.getItem(TIP_SEEN_KEY) === '1'; } catch (_) {}
  if (!seen) {
    onboardingTipEl.classList.remove('hidden');
    dismissTipBtn.addEventListener('click', () => {
      onboardingTipEl.classList.add('hidden');
      try { localStorage.setItem(TIP_SEEN_KEY, '1'); } catch (_) {}
    });
  }
}

movesToggleBtn.addEventListener('click', () => {
  if (replayTimer) stopMoveReplay(true);
  if (!isPaused) {
    isPaused = true;
    warzoneAudio.setPaused(true);
    setHudBtn(pauseBtn, 'play', 'Resume');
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
    setHudBtn(pauseBtn, 'pause', 'Pause');
    modalPauseBtn.textContent = '⏸️ Pause Game';
    updateHUD();
    triggerAIIfNeeded();
  }
});

function togglePause() {
  isPaused = !isPaused;
  warzoneAudio.setPaused(isPaused);
  setHudBtn(pauseBtn, isPaused ? 'play' : 'pause', isPaused ? 'Resume' : 'Pause');
  modalPauseBtn.textContent = isPaused ? '▶️ Resume Game' : '⏸️ Pause Game';
  updateHUD();
  if (!isPaused) triggerAIIfNeeded();
}

pauseBtn.addEventListener('click', () => { if (!isOnlineMatch) togglePause(); });
modalPauseBtn.addEventListener('click', () => { if (!isOnlineMatch) togglePause(); });

// In-match Graphics Quality quick toggle (synced with Lobby)
const matchGfxRow = document.getElementById('matchGfxRow');
function syncMatchGfxButtons() {
  const q = loadGraphicsQuality();
  matchGfxRow?.querySelectorAll('[data-match-gfx]').forEach((btn) => {
    btn.classList.toggle('accent-btn', btn.getAttribute('data-match-gfx') === q);
  });
}
syncMatchGfxButtons();
matchGfxRow?.querySelectorAll('[data-match-gfx]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const q = saveGraphicsQuality(btn.getAttribute('data-match-gfx'));
    const nextCfg = getGraphicsConfig(q);
    renderer.setPixelRatio(nextCfg.pixelRatio);
    renderer.shadowMap.enabled = nextCfg.shadows;
    sunLight.castShadow = nextCfg.shadows;
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    syncMatchGfxButtons();
    statusEl.textContent = `⚙️ Graphics: ${nextCfg.label} (full AA/maps apply on reload)`;
  });
});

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
  musicEnabled = pct > 0;
  warzoneAudio.setMusicEnabled(musicEnabled);
  warzoneAudio.setMusicVolume(pct / 100);
  saveAudioSettings({ musicEnabled, musicVolume: pct / 100 });
});

sfxVolSlider.addEventListener('input', () => {
  const pct = parseInt(sfxVolSlider.value, 10);
  sfxVolVal.textContent = `${pct}%`;
  sfxEnabled = pct > 0;
  warzoneAudio.setSfxEnabled(sfxEnabled);
  warzoneAudio.setSfxVolume(pct / 100);
  saveAudioSettings({ sfxEnabled, sfxVolume: pct / 100 });
});
retryLevelBtn.addEventListener('click', () => startLevel(currentLevelCfg.level));
nextLevelBtn.addEventListener('click', () => {
  if (isPuzzleMode) {
    activePuzzleIdx = (activePuzzleIdx + 1) % DAILY_PUZZLES.length;
    startLevel(currentLevelCfg.level);
  } else {
    startLevel(Math.min(MAX_LEVELS, currentLevelCfg.level + 1));
  }
});

// Wire safe online resign confirmation dialog
const resignBtnEl = document.getElementById('resignOnlineBtn');
if (resignBtnEl && isOnlineMatch) {
  resignBtnEl.classList.remove('hidden');
  resignBtnEl.addEventListener('click', () => {
    if (gameState.gameOver) return;
    if (!window.confirm('Resign this match? This counts as a loss (-15 RP).')) return;
    gameState.gameOver = true;
    const rRes = updateOnlineRank(false);
    progress = rRes.prog;
    resultIconEl.innerHTML = renderResultStickerHtml('defeat', 'assets/sticker-defeat.png', 'Resigned');
    resultTitleEl.textContent = 'Match Resigned';
    resultDescEl.textContent = `You resigned this match (${rRes.delta} RP).`;
    rankUnlockBox.classList.add('hidden');
    if (coinRewardBox) coinRewardBox.classList.add('hidden');
    nextLevelBtn.style.display = 'none';
    openResultModal('defeat');
  });
}
exitMatchBtn?.addEventListener('click', () => {
  window.location.href = 'lobby.html';
});

function showMilestonePopup(milestone) {
  if (!milestoneModal || !milestone) return;
  if (milestoneTitleEl) {
    milestoneTitleEl.textContent = milestone.isTenMilestone
      ? `PLAYER LV.${milestone.level} MILESTONE!`
      : `PLAYER LV.${milestone.level} UNLOCK!`;
  }
  if (milestoneSubEl) {
    milestoneSubEl.textContent = milestone.centuryBonus > 0
      ? `Bonus +${milestone.centuryBonus} included for reaching Player Level ${milestone.level}!`
      : (milestone.isTenMilestone
          ? `You reached Player Level ${milestone.level} — milestone rewards claimed!`
          : `New Store content unlocked at Player Level ${milestone.level}!`);
  }
  const coinBox = document.getElementById('milestoneCoinBox');
  if (coinBox) coinBox.classList.toggle('hidden', !milestone.coins);
  if (milestoneCoinTextEl && milestone.coins > 0) {
    milestoneCoinTextEl.textContent = `+${milestone.coins} Milestone Bonus Coins!`;
  }

  const firstBundle = Array.isArray(milestone.unlockedBundles) ? milestone.unlockedBundles[0] : null;
  if (milestoneThemeBox && firstBundle) {
    lastUnlockedStoreCat = firstBundle.id;
    if (milestoneThemeIconEl) milestoneThemeIconEl.textContent = firstBundle.icon;
    if (milestoneThemeTitleEl) milestoneThemeTitleEl.textContent = `${firstBundle.name} Unlocked!`;
    milestoneThemeBox.classList.remove('hidden');
  } else if (milestoneThemeBox) {
    lastUnlockedStoreCat = 'tactical';
    milestoneThemeBox.classList.add('hidden');
  }

  const firstKing = Array.isArray(milestone.unlockedKings) ? milestone.unlockedKings[0] : null;
  if (milestoneKingBox && firstKing) {
    if (milestoneKingIconEl) milestoneKingIconEl.textContent = firstKing.icon || '👑';
    if (milestoneKingTitleEl) milestoneKingTitleEl.textContent = `${firstKing.name} Unlocked!`;
    milestoneKingBox.classList.remove('hidden');
  } else if (milestoneKingBox) {
    milestoneKingBox.classList.add('hidden');
  }

  if (milestoneCardBox && milestone.bonusCard) {
    if (milestoneCardIconEl) milestoneCardIconEl.textContent = milestone.bonusCard.icon || '🃏';
    if (milestoneCardTitleEl) milestoneCardTitleEl.textContent = `Bonus Card: ${milestone.bonusCard.name}`;
    milestoneCardBox.classList.remove('hidden');
  } else if (milestoneCardBox) {
    milestoneCardBox.classList.add('hidden');
  }

  if (milestoneStoreBtn) {
    milestoneStoreBtn.textContent = firstBundle ? `🛒 Open ${firstBundle.icon} Store` : '🛒 Visit Store';
  }
  milestoneModal.classList.remove('hidden');
  playSound('reward');
}

milestoneContinueBtn?.addEventListener('click', () => {
  milestoneModal?.classList.add('hidden');
});
document.getElementById('closeMilestoneBtn')?.addEventListener('click', () => {
  milestoneModal?.classList.add('hidden');
});
document.getElementById('closeResultModalBtn')?.addEventListener('click', () => {
  resultModal?.classList.add('hidden');
});
milestoneStoreBtn?.addEventListener('click', () => {
  const cat = lastUnlockedStoreCat || 'tactical';
  window.location.href = `lobby.html?openShop=${encodeURIComponent(cat)}`;
});

topViewBtn.addEventListener('click', () => {
  isTopView = !isTopView;
  desiredCamPos = null;
  cameraShake = 0;
  markSceneActive();
  if (isTopView) {
    camera.position.set(0, 12.8, 0.01);
    controls.target.set(0, 0, 0);
    controls.update();
    setHudBtn(topViewBtn, 'cam3d', '3D View');
    topViewBtn.classList.add('accent-btn');
  } else {
    setHudBtn(topViewBtn, 'top', 'Top');
    topViewBtn.classList.remove('accent-btn');
    controls.target.set(0, 0.2, 0);
    aimCameraAtSide(gameMode === 'pvp' ? gameState.turn : playerSide);
  }
});

// Collapsible In-Match Right Sidebar Drawer (remembers user preference!)
const hudActionsEl = document.getElementById('hudActionsRail');
const hudSidebarToggleBtn = document.getElementById('hudSidebarToggleBtn');
const HUD_COLLAPSED_KEY = 'soldierChessHudCollapsed_v1';
function applyHudSidebarCollapsed(collapsed) {
  if (!hudActionsEl || !hudSidebarToggleBtn) return;
  hudActionsEl.classList.toggle('sidebar-collapsed', collapsed);
  hudSidebarToggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  hudSidebarToggleBtn.textContent = collapsed ? '☰' : '»';
  hudSidebarToggleBtn.title = collapsed ? 'Show Controls Sidebar' : 'Hide Controls Sidebar';
}
if (hudActionsEl && hudSidebarToggleBtn) {
  let startCollapsed = window.innerWidth < 760 || window.innerWidth < window.innerHeight;
  try {
    const saved = localStorage.getItem(HUD_COLLAPSED_KEY);
    if (saved === '1') startCollapsed = true;
    else if (saved === '0') startCollapsed = false;
  } catch (_) {}
  applyHudSidebarCollapsed(startCollapsed);
  hudSidebarToggleBtn.addEventListener('click', () => {
    const next = !hudActionsEl.classList.contains('sidebar-collapsed');
    applyHudSidebarCollapsed(next);
    try { localStorage.setItem(HUD_COLLAPSED_KEY, next ? '1' : '0'); } catch (_) {}
  });
}

// Collapsible sliding top-left scoreboard (keeps board view wide open on mobile & PC!)
const hudLeftColEl = document.getElementById('hudLeftCol');
const hudScoreToggleBtn = document.getElementById('hudScoreToggleBtn');
const SCORE_COLLAPSED_KEY = 'soldierChessScoreCollapsed_v1';
function applyScoreboardCollapsed(collapsed) {
  if (!hudLeftColEl || !hudScoreToggleBtn) return;
  hudLeftColEl.classList.toggle('score-collapsed', collapsed);
  hudScoreToggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  hudScoreToggleBtn.textContent = collapsed ? '▾' : '▴';
  hudScoreToggleBtn.title = collapsed ? 'Show Rank, Coins & Captured Pieces' : 'Hide Scoreboard Details';
}
if (hudLeftColEl && hudScoreToggleBtn) {
  let scoreStartCollapsed = window.innerWidth < 900 || window.innerHeight < 520;
  try {
    const savedScore = localStorage.getItem(SCORE_COLLAPSED_KEY);
    if (savedScore === '1') scoreStartCollapsed = true;
    else if (savedScore === '0') scoreStartCollapsed = false;
  } catch (_) {}
  applyScoreboardCollapsed(scoreStartCollapsed);
  hudScoreToggleBtn.addEventListener('click', () => {
    const next = !hudLeftColEl.classList.contains('score-collapsed');
    applyScoreboardCollapsed(next);
    try { localStorage.setItem(SCORE_COLLAPSED_KEY, next ? '1' : '0'); } catch (_) {}
  });
}

function handleViewportResize() {
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.setSize(w, h);
  if (!isTopView && !desiredCamPos) {
    camera.position.copy(getAspectFittedCamPos(gameMode === 'pvp' ? gameState.turn : playerSide));
    controls.update();
  }
  markSceneActive();
}
window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));

document.addEventListener('visibilitychange', () => {
  warzoneAudio.setBackgrounded(document.hidden);
  if (!document.hidden) {
    clock.getDelta(); // reset delta so timers/anims don't jump after returning
    markSceneActive();
  }
});

// ==================== MAIN ANIMATION LOOP ====================
const clock = new THREE.Clock();
let renderFrame = 0;
let lastShownWhiteSec = -1;
let lastShownBlackSec = -1;
let idleAccumDt = 0;
let cameraShakingPrev = false;
const activeCombatSet = new Set();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  if (document.hidden) return;
  renderFrame++;
  const rawDt = Math.min(0.05, clock.getDelta());
  const dt = isPaused ? 0 : rawDt;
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

  const hasDynamicActivity =
    activeWalkAnims.length > 0 ||
    activeCombatAnims.length > 0 ||
    activeDeathAnims.length > 0 ||
    activeDebris.length > 0 ||
    activeBloodPools.length > 0 ||
    activeFlashes.length > 0 ||
    activeSparks.length > 0 ||
    jobBadgeSprite.visible ||
    gunFlashTimer > 0 ||
    cameraShake > 0.002 ||
    desiredCamPos !== null ||
    (performance.now() - lastInteractionAt) < 1200;

  // Update floating piece-job hologram badge smoothly (0 cost when hidden!)
  if (jobBadgeSprite.visible || jobBadgeState.target === 1) {
    updateJobBadgeAnimation(rawDt, t);
  }

  // Adaptive idle frame pacing driven by selected Graphics Quality preset
  if (gfxCfg.idleThrottleMs > 0 && !hasDynamicActivity) {
    idleAccumDt += rawDt;
    if (idleAccumDt < gfxCfg.idleThrottleMs / 1000) return;
    idleAccumDt = 0;
  } else {
    idleAccumDt = 0;
  }

  if (desiredCamPos) {
    camera.position.lerp(desiredCamPos, 0.08);
    if (camera.position.distanceTo(desiredCamPos) < 0.08) {
      camera.position.copy(desiredCamPos);
      desiredCamPos = null;
    }
  }

  if (gfxCfg.extraLights && (hasDynamicActivity || renderFrame % 4 === 0)) {
    fireLightLeft.intensity = 3.2 + Math.sin(t * 9) * 0.6;
    fireLightRight.intensity = 2.6 + Math.cos(t * 8) * 0.5;
  }

  if (arenaAnimatedNodes.length > 0 && gfxCfg.quality !== 'low' && (hasDynamicActivity || renderFrame % 2 === 0)) {
    for (let i = 0; i < arenaAnimatedNodes.length; i++) {
      const n = arenaAnimatedNodes[i];
      if (n.type === 'float') {
        n.obj.position.y = n.baseY + Math.sin(t * 2.1 + n.phase) * 0.08;
        n.obj.rotation.y += dt * 0.9;
      } else if (n.type === 'flicker') {
        const s = 0.92 + Math.sin(t * 10 + n.phase) * 0.14;
        n.obj.scale.set(s, 0.9 + Math.cos(t * 12 + n.phase) * 0.16, s);
      } else if (n.type === 'pulse') {
        const p = 0.88 + Math.sin(t * 3.2 + n.phase) * 0.14;
        n.obj.scale.set(p, 1, p);
      }
    }
  }

  activeCombatSet.clear();
  for (let i = 0; i < activeCombatAnims.length; i++) {
    const a = activeCombatAnims[i];
    if (a.attacker) activeCombatSet.add(a.attacker);
    if (a.victim) activeCombatSet.add(a.victim);
  }

  const pieceChildren = allPiecesGroup.children;
  for (let idx = 0; idx < pieceChildren.length; idx++) {
    const piece = pieceChildren[idx];
    if (piece.userData.mixer) {
      const isBusy = piece.userData.isWalking || piece.userData.isDying || (activeCombatSet.size > 0 && activeCombatSet.has(piece));
      if (isBusy) {
        const acc = piece.userData.idleDtAccum || 0;
        piece.userData.idleDtAccum = 0;
        piece.userData.mixer.update(dt + acc);
      } else if (gfxCfg.freezeIdleMixers) {
        if (!piece.userData.idleInited) {
          piece.userData.idleInited = true;
          piece.userData.mixer.update(0.016);
        }
      } else {
        piece.userData.idleDtAccum = (piece.userData.idleDtAccum || 0) + dt;
        if ((renderFrame + idx) % gfxCfg.mixerThrottleMod === 0) {
          piece.userData.mixer.update(piece.userData.idleDtAccum);
          piece.userData.idleDtAccum = 0;
        }
      }
    } else if (!piece.userData.rig && !piece.userData.isDying && gfxCfg.quality !== 'low') {
      const baseY = piece.userData.baseScaleY || 1;
      piece.scale.y = baseY * (1 + Math.sin(t * 2.4 + idx * 0.7) * 0.012);
    }
    if (piece.userData.isDying) continue;
    // Intentional smooth hover bob ONLY for floating/flying/swimming characters; legged pieces stay firmly grounded!
    if (piece.userData.isFloater && piece.userData.modelRoot) {
      const baseM = piece.userData.modelBaseY ?? 0.16;
      piece.userData.modelRoot.position.y = baseM + Math.sin(t * 2.2 + idx * 0.9) * 0.055;
    }
    if (piece.userData.rig) {
      piece.userData.rig.position.y = 0.08;
    }
    if (piece.userData.head) {
      piece.userData.head.rotation.y = Math.sin(t * 0.8 + idx) * 0.1;
    }
  }

  // Walking / Marching Animation (distance-scaled stride + clip-synced footsteps)
  for (let i = activeWalkAnims.length - 1; i >= 0; i--) {
    const w = activeWalkAnims[i];
    w.elapsed += dt;
    const p = Math.min(1, w.elapsed / w.duration);

    const totalSteps = Math.max(2, Math.round(w.tiles * 2));
    const walkAction = w.mesh.userData.walkAction;
    if (walkAction) {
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

    const eased = p < 0.5
      ? 2 * p * p
      : 1 - Math.pow(-2 * p + 2, 2) / 2;

    w.mesh.position.lerpVectors(w.startPos, w.targetPos, eased);

    const swing = Math.sin(p * Math.PI * totalSteps);
    if (w.mesh.userData.isFloater) {
      // Smooth hovering glide for flying / levitating / swimming characters
      w.mesh.position.y = w.startPos.y + Math.sin(p * Math.PI) * 0.14;
      w.mesh.rotation.x = Math.sin(p * Math.PI) * 0.16;
      w.mesh.rotation.z = Math.sin(p * Math.PI * 2) * 0.06;
    } else if (!walkAction) {
      // Grounded stride for static legged pieces (no floating bounce!)
      if (w.mesh.userData.leftLeg) w.mesh.userData.leftLeg.rotation.x = swing * 0.55;
      if (w.mesh.userData.rightLeg) w.mesh.userData.rightLeg.rotation.x = -swing * 0.55;
      if (w.mesh.userData.leftArm) w.mesh.userData.leftArm.rotation.x = -swing * 0.35;
      if (w.mesh.userData.rightArm) w.mesh.userData.rightArm.rotation.x = swing * 0.35;
      w.mesh.position.y = w.startPos.y + Math.abs(swing) * 0.032;
      w.mesh.rotation.x = 0.04;
      w.mesh.rotation.z = swing * 0.045;
    } else {
      // Firmly planted real walk animation — zero float!
      w.mesh.position.y = w.startPos.y;
    }

    if (p >= 1) {
      w.mesh.position.copy(w.targetPos);
      w.mesh.rotation.set(0, w.mesh.userData.team === 'w' ? Math.PI : 0, 0);
      w.mesh.userData.isWalking = false;
      if (walkAction && w.mesh.userData.idleAction) {
        walkAction.timeScale = 1.0;
        walkAction.fadeOut(0.18);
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
      const dirVec = _vA.subVectors(a.targetPos, a.startPos).normalize();
      const fallbackMuzzle = _vB.set(
        a.startPos.x + dirVec.x * 0.42,
        a.startPos.y + 0.78,
        a.startPos.z + dirVec.z * 0.42
      );
      const hitPoint = _vC.set(a.targetPos.x, a.targetPos.y + 0.62, a.targetPos.z);

      const aimEnd = a.kind === 'sniper' ? 0.4 : 0.25;
      const shootClip = a.attacker.userData.shootAction;
      const rawClipDur = shootClip && shootClip.getClip ? shootClip.getClip().duration : 0.48;
      const shotHold = shootClip ? Math.min(0.9, Math.max(0.46, rawClipDur)) : 0.34;

      if (!a.shootStarted && shootClip && e >= Math.max(0, aimEnd - 0.04)) {
        a.shootStarted = true;
        if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.06);
        shootClip.setLoop(THREE.LoopOnce, 1);
        shootClip.clampWhenFinished = true;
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
        const spreadHit = _vD.set(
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
    } else if (a.kind === 'melee-boxing') {
      const walkClip = a.attacker.userData.walkAction;
      const idleClip = a.attacker.userData.idleAction;
      if (e < 0.38) {
        if (!a.walkStarted && walkClip) {
          a.walkStarted = true;
          if (idleClip) idleClip.fadeOut(0.08);
          walkClip.setLoop(THREE.LoopRepeat, Infinity);
          walkClip.reset().fadeIn(0.08).play();
        }
        a.attacker.position.lerpVectors(a.startPos, a.closePos, e / 0.38);
      } else if (e < 1.02) {
        if (walkClip && !a.shootStarted) {
          a.shootStarted = true;
          walkClip.fadeOut(0.08);
          if (idleClip) idleClip.reset().fadeIn(0.08).play();
        }
        const bp = (e - 0.38) / 0.64;
        const punchWave = Math.sin(bp * Math.PI * 6);
        a.attacker.rotation.x = Math.max(0, punchWave) * 0.28;
        a.attacker.rotation.y = a.baseRotY + punchWave * 0.36;
        const hitTimes = [0.48, 0.68, 0.88];
        if (a.hits < hitTimes.length && e >= hitTimes[a.hits]) {
          a.hits++;
          playSound('pistol');
          cameraShake = Math.max(cameraShake, 0.12);
          spawnMuzzleSpark(new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.55, a.targetPos.z), a.targetPos, false);
          if (a.hits === 3 && !a.struck) {
            a.struck = true;
            spawnSmokeAndDebris(a.targetPos, 10, false);
            triggerDeathFall(a.victim);
          }
        }
      } else {
        a.attacker.rotation.x = 0;
        a.attacker.rotation.y = a.baseRotY;
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'pirate-melee') {
      const walkClip = a.attacker.userData.walkAction;
      const shootClip = a.attacker.userData.shootAction;
      const idleClip = a.attacker.userData.idleAction;
      if (e < 0.42) {
        if (!a.walkStarted && walkClip) {
          a.walkStarted = true;
          if (idleClip) idleClip.fadeOut(0.08);
          walkClip.setLoop(THREE.LoopRepeat, Infinity);
          walkClip.reset().fadeIn(0.08).play();
        }
        const p = e / 0.42;
        a.attacker.position.lerpVectors(a.startPos, a.closePos, p);
      } else if (e < 1.05) {
        if (!a.shootStarted) {
          a.shootStarted = true;
          if (walkClip) walkClip.fadeOut(0.08);
          if (shootClip) {
            shootClip.setLoop(THREE.LoopOnce, 1);
            shootClip.clampWhenFinished = true;
            shootClip.reset().fadeIn(0.06).play();
          }
        }
        if (e >= 0.65 && !a.struck) {
          a.struck = true;
          playSound(a.attackStyle === 'melee-bite' ? 'boom' : 'pistol');
          spawnSmokeAndDebris(a.targetPos, 10, false);
          triggerDeathFall(a.victim);
        }
      } else {
        if (shootClip && idleClip) {
          shootClip.fadeOut(0.15);
          idleClip.reset().fadeIn(0.15).play();
        }
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'bow-arrow') {
      const shootClip = a.attacker.userData.shootAction;
      if (e < 0.20) {
        if (!a.shootStarted && shootClip) {
          a.shootStarted = true;
          if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.08);
          shootClip.setLoop(THREE.LoopOnce, 1);
          shootClip.clampWhenFinished = true;
          shootClip.reset().fadeIn(0.06).play();
        }
        a.attacker.rotation.x = -0.14 * (e / 0.20);
      } else if (e < 0.54) {
        const p = (e - 0.20) / 0.34;
        a.attacker.rotation.x = 0.08 * (1 - p);
        a.proj.visible = true;
        const fromPos = new THREE.Vector3(a.startPos.x, a.startPos.y + 0.78, a.startPos.z);
        const toPos = new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.55, a.targetPos.z);
        a.proj.position.lerpVectors(fromPos, toPos, p);
        a.proj.position.y += Math.sin(p * Math.PI) * 0.24;
        a.proj.lookAt(toPos);
      } else if (e < 0.80) {
        a.attacker.rotation.x = 0;
        a.proj.visible = false;
        if (!a.struck) {
          a.struck = true;
          playSound('pistol');
          spawnMuzzleSpark(new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.55, a.targetPos.z), a.targetPos, false);
          spawnSmokeAndDebris(a.targetPos, 8, false);
          triggerDeathFall(a.victim);
        }
      } else {
        if (shootClip && a.attacker.userData.idleAction) {
          shootClip.fadeOut(0.15);
          a.attacker.userData.idleAction.reset().fadeIn(0.15).play();
        }
        disposeObject(a.proj);
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'magic-fire') {
      if (e < 0.18) {
        a.attacker.rotation.x = -0.18 * (e / 0.18);
      } else if (e < 0.58) {
        const p = (e - 0.18) / 0.40;
        if (!a.castSparked) {
          a.castSparked = true;
          const castOrigin = new THREE.Vector3(a.startPos.x, a.startPos.y + 0.72, a.startPos.z);
          spawnMuzzleSpark(castOrigin, a.targetPos, false);
          playSound('launcher');
        }
        a.attacker.rotation.x = 0.12 * (1 - p);
        a.proj.visible = true;
        a.proj.position.lerpVectors(
          new THREE.Vector3(a.startPos.x, a.startPos.y + 0.72, a.startPos.z),
          new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.35, a.targetPos.z),
          p
        );
        a.proj.position.y += Math.sin(p * Math.PI) * 0.32;
        a.proj.scale.setScalar(1.0 + Math.sin(p * 18) * 0.15);
      } else if (e < 0.90) {
        const p = (e - 0.58) / 0.32;
        a.attacker.rotation.x = 0;
        a.proj.visible = false;
        if (!a.exploded) {
          a.exploded = true;
          playSound('boom');
          cameraShake = Math.max(cameraShake, 0.16);
          spawnSmokeAndDebris(a.targetPos, 18, true);
          triggerDeathFall(a.victim);
        }
        a.explosion.visible = true;
        a.explosion.scale.setScalar(1 + p * 3.8);
        a.explosion.material.opacity = 1 - p;
      } else {
        a.explosion.visible = false;
        disposeObject(a.proj);
        disposeObject(a.explosion);
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'throw-lute') {
      const shootClip = a.attacker.userData.shootAction;
      if (!a.shootStarted && shootClip) {
        a.shootStarted = true;
        if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.08);
        shootClip.setLoop(THREE.LoopOnce, 1);
        shootClip.clampWhenFinished = true;
        shootClip.reset().fadeIn(0.06).play();
      }
      if (e < 0.25) {
        if (!shootClip) a.attacker.rotation.x = -0.2 * (e / 0.25);
      } else if (e < 0.78) {
        const p = (e - 0.25) / 0.53;
        a.proj.visible = true;
        a.proj.position.lerpVectors(
          new THREE.Vector3(a.startPos.x, a.startPos.y + 0.9, a.startPos.z),
          new THREE.Vector3(a.targetPos.x, a.targetPos.y + 0.3, a.targetPos.z),
          p
        );
        a.proj.position.y += Math.sin(p * Math.PI) * 1.1;
        a.proj.rotation.x += 0.38;
        a.proj.rotation.y += 0.24;
      } else if (e < 1.05) {
        const p = (e - 0.78) / 0.27;
        a.proj.visible = false;
        if (!a.exploded) {
          a.exploded = true;
          playSound('boom');
          spawnSmokeAndDebris(a.targetPos, 14, true);
          triggerDeathFall(a.victim);
        }
        a.explosion.visible = true;
        a.explosion.scale.setScalar(1 + p * 3.5);
        a.explosion.material.opacity = 1 - p;
      } else {
        a.explosion.visible = false;
        if (shootClip && a.attacker.userData.idleAction) {
          shootClip.fadeOut(0.15);
          a.attacker.userData.idleAction.reset().fadeIn(0.15).play();
        }
        disposeObject(a.proj);
        disposeObject(a.explosion);
        queueWalk(a.attacker, a.targetPos, a.onComplete);
        activeCombatAnims.splice(i, 1);
      }
    } else if (a.kind === 'grenade') {
      const shootClip = a.attacker.userData.shootAction;
      if (!a.shootStarted && shootClip) {
        a.shootStarted = true;
        if (a.attacker.userData.idleAction) a.attacker.userData.idleAction.fadeOut(0.08);
        shootClip.setLoop(THREE.LoopOnce, 1);
        shootClip.clampWhenFinished = true;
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
      } else {
        a.explosion.visible = false;
        if (a.attacker.userData.handGrenade) a.attacker.userData.handGrenade.visible = true;
        disposeObject(a.proj);
        disposeObject(a.explosion);
        // Smoothly crossfade out of Throw and walk into the target square like every other unit
        queueWalk(a.attacker, a.targetPos, a.onComplete);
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
            shootClip.clampWhenFinished = true;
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

  // Victim Death Fall Animation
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
      requestShadowUpdate();
    }
  }

  // Flying Debris
  for (let i = activeDebris.length - 1; i >= 0; i--) {
    const db = activeDebris[i];
    db.life -= dt;
    db.vel.y -= 9.8 * dt;
    db.mesh.position.addScaledVector(db.vel, dt);
    if (db.life <= 0) {
      db.mesh.parent?.remove(db.mesh);
      activeDebris.splice(i, 1);
    }
  }

  // Blood Pools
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

  // Pulse red Check ring & Golden King Aura
  const hasGoldKing = (progress.equippedItems || []).includes('gold-king');
  if (hasGoldKing) {
    let foundKing = false;
    for (let r = 0; r < 8 && !foundKing; r++) {
      for (let c = 0; c < 8; c++) {
        if (gameState.board[r][c] === playerSide + 'K') {
          goldKingRing.position.set((c - 3.5) * TILE_SIZE, 0.093, (r - 3.5) * TILE_SIZE);
          goldKingRing.rotation.z = t * 0.8;
          goldKingRing.visible = true;
          foundKing = true;
          break;
        }
      }
    }
    if (!foundKing) goldKingRing.visible = false;
  } else {
    goldKingRing.visible = false;
  }

  if (checkRing.visible) {
    const pulse = Math.sin(t * 7.5);
    checkRing.scale.setScalar(1 + pulse * 0.09);
    checkRingMat.opacity = 0.68 + 0.28 * (0.5 + 0.5 * pulse);
  }

  // Camera Shake on explosions/shots
  const baseTargetY = isTopView ? 0 : 0.2;
  if (cameraShake > 0.002) {
    cameraShakingPrev = true;
    controls.target.set(
      (Math.random() - 0.5) * cameraShake,
      baseTargetY + (Math.random() - 0.5) * cameraShake,
      (Math.random() - 0.5) * cameraShake
    );
    cameraShake *= 0.86;
  } else if (cameraShakingPrev) {
    cameraShakingPrev = false;
    controls.target.set(0, baseTargetY, 0);
    cameraShake = 0;
  }

  if (activeWalkAnims.length > 0 || activeCombatAnims.length > 0 || activeDeathAnims.length > 0) {
    requestShadowUpdate();
  }

  if (ambientParticles && (hasDynamicActivity || renderFrame % 2 === 0)) {
    ambientParticles.update(dt || rawDt, t);
  }
  if (landingPulseLife > 0) {
    landingPulseLife = Math.max(0, landingPulseLife - (dt || rawDt));
    const p = 1 - landingPulseLife / 0.38;
    landingPulseRing.scale.setScalar(0.75 + p * 0.72);
    landingPulseMat.opacity = (1 - p) * 0.85;
    if (landingPulseLife <= 0) landingPulseRing.visible = false;
  }

  if (desiredCamPos || cameraShake > 0.002 || cameraShakingPrev) {
    controls.update();
  }
  renderer.render(scene, camera);
}

// Preload real .glb models (plus equipped skins or ?preview* flags)
const previewSkinsList = urlParams.get('previewWiz') === '1'
  ? ['board-wiz', 'wiz-pawn', 'wiz-knight', 'wiz-bishop', 'wiz-rook', 'wiz-queen', 'wiz-king']
  : urlParams.get('previewBlocky') === '1'
    ? ['board-blocky', 'blocky-pawn', 'blocky-knight', 'blocky-bishop', 'blocky-rook', 'blocky-queen', 'blocky-king']
  : urlParams.get('previewCube') === '1'
    ? ['board-cube', 'cube-pawn', 'cube-knight', 'cube-bishop', 'cube-rook', 'cube-queen', 'cube-king']
  : urlParams.get('previewAdv') === '1'
    ? ['board-adv', 'adv-pawn', 'adv-knight', 'adv-bishop', 'adv-rook', 'adv-queen', 'adv-king']
  : urlParams.get('previewRpg') === '1'
    ? ['board-rpg', 'rpg-pawn', 'rpg-knight', 'rpg-bishop', 'rpg-rook', 'rpg-queen', 'rpg-king']
  : urlParams.get('previewSpace') === '1'
    ? ['board-space', 'space-pawn', 'space-knight', 'space-bishop', 'space-rook', 'space-queen', 'space-king']
    : urlParams.get('previewZombie') === '1'
      ? ['board-zombie', 'zombie-pawn', 'zombie-knight', 'zombie-bishop', 'zombie-rook', 'zombie-queen', 'zombie-king']
      : urlParams.get('previewPirate') === '1'
        ? ['board-pirate', 'pirate-king', 'pirate-queen', 'pirate-rook', 'pirate-bishop', 'pirate-knight', 'pirate-pawn']
        : urlParams.get('previewSkins') === '1'
          ? ['board-tactical', 'skin-king-royal', 'skin-queen-suit', 'skin-rook-swat', 'skin-bishop-space', 'skin-knight-horse', 'skin-pawn-adventurer']
          : [];
const onlineTeamSkins = (isOnlineMatch && onlineMatchMeta)
  ? {
      w: Array.isArray(onlineMatchMeta.whiteMeta?.equippedItems) ? onlineMatchMeta.whiteMeta.equippedItems : [],
      b: Array.isArray(onlineMatchMeta.blackMeta?.equippedItems) ? onlineMatchMeta.blackMeta.equippedItems : []
    }
  : null;
// Warm up GPU context immediately with a lit non-black frame while 3D units stream in
try {
  requestShadowUpdate();
  renderer.render(scene, camera);
} catch (_) {}
const preloadEquipped = onlineTeamSkins
  ? [...new Set([...onlineTeamSkins.w, ...onlineTeamSkins.b, ...boardEquippedForTheme, ...previewSkinsList])]
  : [...new Set([...(progress.equippedItems || []), ...previewSkinsList])];
preloadModels((loaded, total) => {
  const pct = Math.round((loaded / total) * 100);
  if (loadingText) loadingText.textContent = `Loading 3D Soldiers (${loaded} / ${total})`;
  if (loadingBarFill) loadingBarFill.style.width = `${pct}%`;
}, preloadEquipped, onlineTeamSkins).then(() => {
  startLevel(progress.currentLevel);
  if (isOnlineMatch && playerSide === 'b') {
    const camY = isMobilePerf ? 6.5 : 8.6;
    const camZ = isMobilePerf ? 7.8 : 10.2;
    camera.position.set(0, camY, -camZ);
    controls.update();
  }
  requestShadowUpdate();
  markSceneActive();
  initMatchChatUI();
  renderCardTray();
  if (isOnlineMatch && onlineMatchId) {
    listenOnlineMoves(onlineMatchId, (rm) => {
      if (!rm || !rm.idx || rm.idx <= lastOnlineMoveIdx) return;
      // Ignore our own move; accept opponent AND teammate moves in 2v2!
      if (gameMode === 'squad') {
        if ((rm.byEmail || '').toLowerCase() === localUserEmail && localUserEmail !== '') return;
      } else if (rm.by === playerSide) {
        return;
      }
      lastOnlineMoveIdx = rm.idx;
      executeMove({
        fromR: rm.fromR,
        fromC: rm.fromC,
        toR: rm.toR,
        toC: rm.toC,
        promo: rm.promo || null
      }, true);
    });
    if (gameMode === 'squad') {
      listenCardPlays(onlineMatchId, (ev) => {
        if ((ev.byEmail || '').toLowerCase() === localUserEmail && localUserEmail !== '') return;
        applyCardEventLocal(ev);
      });
    }
  }
  animate();
  if (loadingOverlay) {
    loadingOverlay.classList.add('fade-out');
    setTimeout(() => loadingOverlay.remove(), 400);
  }
});
