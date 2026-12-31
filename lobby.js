import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  loadGraphicsQuality,
  saveGraphicsQuality,
  getDefaultGraphicsQuality,
  getGraphicsConfig,
  applyGraphicsDomFlag,
  loadAudioSettings,
  saveAudioSettings
} from './graphicsSettings.js?v=5';
import { warzoneAudio } from './audioEngine.js?v=29';
import {
  createCamoTexture,
  createSandTexture,
  loadPolyHavenTexture
} from './textures3d.js?v=20';
import {
  MAX_LEVELS,
  loadProgress,
  saveProgress,
  syncLevelKingUnlocks,
  addCoins,
  spendCoins,
  getRankForPoints,
  getRankProgress,
  loadMatchHistory,
  buyStoreItem,
  toggleEquipItem,
  getDailyLoginStatus,
  claimDailyLoginReward,
  loadDailyMissions,
  claimDailyMission,
  loadCardState,
  toggleCardLoadout,
  consumeCard,
  addCardToInventory,
  grantRandomCard,
  CARD_CRATE_COST,
  getCardQuestsStatus,
  claimCardQuest,
  THEME_BUNDLES,
  BUNDLE_DISCOUNT_RATE,
  getThemeBundle,
  getBundleItemCost,
  isBundleUnlocked,
  getNextLockedBundle,
  getAiLevelCoinReward,
  buyBundlePack,
  recordVerifiedPurchase,
  getPlayerLevelInfo,
  KING_LEVEL_UNLOCKS,
  formatCoinsCompact,
  ONLINE_WIN_COINS,
  SQUAD_WIN_COINS,
  PVP_MATCH_COINS,
  DAILY_LOGIN_STREAK_REWARDS,
  TEMP_UNLOCK_ALL_FOR_TESTING,
  TEMP_UNLOCK_ITEMS,
  isTempUnlockedItem
} from './progression.js?v=59';
import {
  TIER_META,
  MOOD_AVATARS,
  PROFILE_BANNERS,
  ACHIEVEMENTS,
  getBannerById,
  loadProfileExtras,
  saveProfileExtras,
  getEffectiveAvatarUrl,
  isAvatarUnlocked,
  isBannerUnlocked,
  getAchievementUnlockSource,
  evaluateAchievements,
  claimAchievement,
  claimAllReadyAchievements
} from './achievements.js?v=14';
import {
  LOBBY_BOARD_THEMES,
  BOARD_THEME_ORDER,
  LOBBY_SKY_OPTIONS,
  LOBBY_DECOR_OPTIONS,
  LOBBY_RING_OPTIONS,
  getEquippedBoardId,
  getLobbyBoardTheme,
  getLobbySkyOption,
  getLobbyRingOption,
  loadLobbyStagePrefs,
  saveLobbyStagePrefs,
  isLobbyExtraUnlocked
} from './lobbyThemes.js?v=8';
import { StorePreview3D, SHOP_CHAR_MODELS } from './storePreview3d.js?v=10';
import { CARD_DEFS, MAX_CARD_LOADOUT, getCardDef } from './cards.js?v=3';
import { THEME_GROUND_META, getThemeGroundTexture, buildThemeGroundDressing, buildThemedArenaFrame, buildAmbientArenaParticles, applyUiTheme } from './themeGrounds.js?v=9';
import { analyzeGameMoves } from './chessEngine.js?v=24';
import {
  syncPlayerToCloud,
  fetchPlayerByEmail,
  sendCloudInvite,
  listenForInvites,
  acceptCloudInvite,
  declineCloudInvite,
  listenMatchReady,
  joinMatchmakingQueue,
  sendSquadInvite,
  listenSquadInvites,
  acceptSquadInvite,
  declineSquadInvite,
  listenSquad,
  leaveSquad,
  transferSquadLeader,
  sendTeamInvite,
  listenTeamInvites,
  acceptTeamInvite,
  declineTeamInvite,
  joinSquadMatchmakingQueue,
  sendCloudGift,
  listenCloudGifts,
  claimCloudGift,
  getDmRoomId,
  pushLobbyChat,
  listenLobbyChat,
  validateUsername,
  isUsernameAvailable,
  claimUniqueUsername,
  resolvePlayerByIdentifier,
  deletePlayerFromCloud,
  CHAT_TTL_MS
} from './firebaseClient.js?v=15';

function getMyMatchMeta() {
  const u = getUser();
  const p = loadProgress();
  const r = getRankForPoints(p.rankPoints || 0);
  return {
    name: u.name || 'Commander',
    email: (u.email || '').trim().toLowerCase(),
    rank: `${r.badge} ${r.title}`,
    rankPoints: p.rankPoints || 0,
    level: p.unlockedLevel || 1,
    equippedItems: Array.isArray(p.equippedItems) ? p.equippedItems : []
  };
}

// ==================== 1. FULLSCREEN 3D KING STAGE ====================
const stageEl = document.getElementById('lobby3d');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#151a24', 0.016);

const isMobileLandscape = () => window.innerHeight <= 520 && window.innerWidth > window.innerHeight;
const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

function getLobbyCameraPreset() {
  if (isMobileLandscape()) {
    return {
      fov: 38,
      pos: new THREE.Vector3(0, 1.46, 3.85),
      target: new THREE.Vector3(0, 0.88, 0),
      minDistance: 2.2,
      maxDistance: 6.4
    };
  }
  return {
    fov: 42,
    pos: new THREE.Vector3(0, 1.62, 4.45),
    target: new THREE.Vector3(0, 0.94, 0),
    minDistance: 2.6,
    maxDistance: 7.2
  };
}

const initCamPreset = getLobbyCameraPreset();
const camera = new THREE.PerspectiveCamera(initCamPreset.fov, window.innerWidth / window.innerHeight, 0.1, 75);
camera.position.copy(initCamPreset.pos);

const isMobileDevice = isCoarsePointer || isMobileLandscape();
let currentGfxQuality = loadGraphicsQuality();
let gfxCfg = getGraphicsConfig(currentGfxQuality);
applyGraphicsDomFlag(currentGfxQuality);

const renderer = new THREE.WebGLRenderer({ antialias: gfxCfg.antialias, powerPreference: 'default' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(gfxCfg.pixelRatio);
renderer.setClearColor('#162133', 1);
scene.background = new THREE.Color('#162133');
renderer.shadowMap.enabled = gfxCfg.shadows;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
stageEl.appendChild(renderer.domElement);

// Low-RAM WebGL context recovery & offline resilience banners for mobile Android WebViews
function mountRuntimeHealthGuards(canvasEl) {
  let ctxOverlay = null;
  canvasEl?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (ctxOverlay) return;
    ctxOverlay = document.createElement('div');
    ctxOverlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(7,11,18,0.94);color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-family:system-ui,sans-serif;text-align:center;padding:24px;';
    ctxOverlay.innerHTML = '<div style="font-size:2rem;">⚠️</div><strong style="font-size:1.05rem;">3D Graphics Paused (Low Memory)</strong><p style="font-size:0.85rem;color:#94a3b8;max-width:320px;margin:0;">Tap below to reload smoothly. Switching to Low Graphics in Settings keeps older phones fast.</p><button id="webglReloadBtn" style="padding:10px 22px;border-radius:10px;border:0;background:#eab308;color:#0f172a;font-weight:800;cursor:pointer;">Reload Lobby</button>';
    document.body.appendChild(ctxOverlay);
    document.getElementById('webglReloadBtn')?.addEventListener('click', () => window.location.reload());
  }, false);
  canvasEl?.addEventListener('webglcontextrestored', () => {
    if (ctxOverlay) { ctxOverlay.remove(); ctxOverlay = null; }
  }, false);

  let netPill = null;
  const syncNetBanner = () => {
    const offline = navigator.onLine === false;
    if (offline && !netPill) {
      netPill = document.createElement('div');
      netPill.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9990;background:rgba(120,53,15,0.92);border:1px solid #f59e0b;color:#fef3c7;padding:5px 14px;border-radius:999px;font:700 12px system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.4);';
      netPill.textContent = '📡 Offline Mode — AI & Daily Puzzles still playable!';
      document.body.appendChild(netPill);
    } else if (!offline && netPill) {
      netPill.remove();
      netPill = null;
    }
  };
  window.addEventListener('online', syncNetBanner);
  window.addEventListener('offline', syncNetBanner);
  syncNetBanner();
}
mountRuntimeHealthGuards(renderer.domElement);

function requestLobbyShadowUpdate() {
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
}
let lastLobbyInteractAt = performance.now();
const markLobbyActive = () => { lastLobbyInteractAt = performance.now(); };

const skyTexLoader = new THREE.TextureLoader();
const lobbySkyCache = new Map();
const lobbyPmrem = gfxCfg.pmrem ? new THREE.PMREMGenerator(renderer) : null;
if (lobbyPmrem) lobbyPmrem.compileEquirectangularShader();
let currentSkyUrl = '';

function setLobbySkyTexture(url) {
  if (!url || url === currentSkyUrl) return;
  currentSkyUrl = url;
  const cached = lobbySkyCache.get(url);
  if (cached) {
    scene.background = cached.tex;
    if (cached.env && lobbyPmrem) {
      scene.environment = cached.env;
      scene.environmentIntensity = 0.9;
    }
    return;
  }
  skyTexLoader.load(url, (tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    lobbySkyCache.set(url, { tex, env: null });
    if (currentSkyUrl === url) {
      scene.background = tex;
      markLobbyActive();
    }
    // Defer expensive PMREM equirectangular conversion off the critical paint frame
    if (lobbyPmrem && !gfxCfg.isMobile) {
      setTimeout(() => {
        try {
          const env = lobbyPmrem.fromEquirectangular(tex).texture;
          lobbySkyCache.set(url, { tex, env });
          if (currentSkyUrl === url) {
            scene.environment = env;
            scene.environmentIntensity = 0.9;
            markLobbyActive();
          }
        } catch (_) {}
      }, 120);
    }
  });
}
setLobbySkyTexture('./assets/pbr/sky_sunset_warzone.jpg');

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = false;
controls.enableRotate = false;
controls.enableZoom = false;
controls.enablePan = false;
controls.target.copy(initCamPreset.target);
controls.update();

// Stable front-side lobby: dragging horizontally rotates ONLY the King smoothly on its own axis!
const kingPivot = new THREE.Group();
scene.add(kingPivot);
let kingRotY = 0;
let kingTargetRotY = 0;
let kingDragging = false;
let kingDragLastX = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (typeof isBlockingModalOpen === 'function' && isBlockingModalOpen()) return;
  kingDragging = true;
  kingDragLastX = e.clientX;
  markLobbyActive();
}, { passive: true });
window.addEventListener('pointermove', (e) => {
  if (!kingDragging) return;
  const dx = e.clientX - kingDragLastX;
  kingDragLastX = e.clientX;
  kingTargetRotY += dx * 0.011;
  markLobbyActive();
}, { passive: true });
const endKingDrag = () => { kingDragging = false; };
window.addEventListener('pointerup', endKingDrag, { passive: true });
window.addEventListener('pointercancel', endKingDrag, { passive: true });

// Warzone Stage Lighting (adapts live to selected Graphics Quality preset)
const lobbyHemiLight = new THREE.HemisphereLight('#fff3e0', '#1e293b', gfxCfg.extraLights ? 1.25 : 1.55);
scene.add(lobbyHemiLight);
const keyLight = new THREE.DirectionalLight('#fff5e4', gfxCfg.extraLights ? 1.85 : 2.1);
keyLight.position.set(2.2, 4.2, 4.8);
keyLight.castShadow = gfxCfg.shadows;
keyLight.shadow.mapSize.set(gfxCfg.shadowMapSize, gfxCfg.shadowMapSize);
keyLight.shadow.bias = -0.0015;
keyLight.shadow.normalBias = 0.04;
scene.add(keyLight);

const lobbyExtraLightsGroup = new THREE.Group();
const faceFillLight = new THREE.PointLight('#fff2dc', 2.4, 7);
faceFillLight.position.set(-0.6, 1.75, 2.4);
lobbyExtraLightsGroup.add(faceFillLight);

const rimLight = new THREE.PointLight('#38bdf8', 3.5, 10);
rimLight.position.set(-2.5, 2.5, -2.5);
lobbyExtraLightsGroup.add(rimLight);

const goldLight = new THREE.PointLight('#f59e0b', 3.0, 10);
goldLight.position.set(2.5, 2.2, -2.0);
lobbyExtraLightsGroup.add(goldLight);

lobbyExtraLightsGroup.visible = gfxCfg.extraLights;
scene.add(lobbyExtraLightsGroup);

function applyLobbyGraphicsQuality(quality) {
  currentGfxQuality = saveGraphicsQuality(quality);
  gfxCfg = getGraphicsConfig(currentGfxQuality);
  renderer.setPixelRatio(gfxCfg.pixelRatio);
  renderer.shadowMap.enabled = gfxCfg.shadows;
  keyLight.castShadow = gfxCfg.shadows;
  lobbyHemiLight.intensity = gfxCfg.extraLights ? 1.25 : 1.55;
  keyLight.intensity = gfxCfg.extraLights ? 1.85 : 2.1;
  lobbyExtraLightsGroup.visible = gfxCfg.extraLights;
  if (typeof updateLobbyParticlesVisibility === 'function') updateLobbyParticlesVisibility();
  if (typeof updateHeroPedestalFxVisibility === 'function') updateHeroPedestalFxVisibility();
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
}

// Tactical Warzone Chessboard, Chowkis & 360° Mountains in Background
const soilDiff = loadPolyHavenTexture('./assets/pbr/soil_diff.jpg', true, 14, 14);
const soilNor = loadPolyHavenTexture('./assets/pbr/soil_nor.jpg', false, 14, 14);
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(65, 48),
  new THREE.MeshStandardMaterial({ map: soilDiff, normalMap: soilNor, color: '#9c866e', roughness: 0.94 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.65;
ground.receiveShadow = true;
scene.add(ground);

const boardGroup = new THREE.Group();
scene.add(boardGroup);

const TILE_SIZE = 1.05;
const BOARD_SPAN = TILE_SIZE * 8;
const slabMat = new THREE.MeshStandardMaterial({ color: '#2b251e', roughness: 0.9 });
const slabMesh = new THREE.Mesh(
  new THREE.BoxGeometry(BOARD_SPAN + 1.1, 0.56, BOARD_SPAN + 1.1),
  slabMat
);
slabMesh.position.y = -0.28;
slabMesh.receiveShadow = true;
boardGroup.add(slabMesh);

const defaultDarkTileMap = createCamoTexture(11);
const defaultLightTileMap = createSandTexture(19);
const darkTileMat = new THREE.MeshStandardMaterial({ map: defaultDarkTileMap, roughness: 0.85 });
const lightTileMat = new THREE.MeshStandardMaterial({ map: defaultLightTileMap, roughness: 0.85 });
const tileGeo = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.08, TILE_SIZE * 0.98);

for (let r = 0; r < 8; r++) {
  for (let c = 0; c < 8; c++) {
    const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? lightTileMat : darkTileMat);
    tile.position.set((c - 3.5) * TILE_SIZE, 0.02, (r - 3.5) * TILE_SIZE);
    tile.receiveShadow = true;
    boardGroup.add(tile);
  }
}

// Sandbags, Barrels & Radio Tower on Board Corners
const sandbagMat = new THREE.MeshStandardMaterial({ color: '#9c8964', roughness: 0.95 });
const barrelMat = new THREE.MeshStandardMaterial({ color: '#465434', roughness: 0.55, metalness: 0.3 });
const metalMat = new THREE.MeshStandardMaterial({ color: '#3b3f44', roughness: 0.5, metalness: 0.7 });

// Warzone-only backdrop groups (hidden when a themed board's real 3D world props are equipped)
const warzoneBoardPropsGroup = new THREE.Group();
boardGroup.add(warzoneBoardPropsGroup);
const warzoneEnvGroup = new THREE.Group();
scene.add(warzoneEnvGroup);
const lobbyThemePropsRoot = new THREE.Group();
scene.add(lobbyThemePropsRoot);
const lobbyThemePropsCache = new Map();
const lobbyPropGltfCache = new Map();
let activeLobbyThemePropsId = 'default';

// Exact 3D battlefield world props matched to board3d.js (shifted +0.17 Y to sit flush on Lobby ground y=-0.65)
const LOBBY_THEME_WORLD_PROPS = {
  'board-tactical': {
    groundAlign: true,
    props: [
      // Ring 1 — strictly inside the 4 sidewalk quadrants (ZERO buildings on x=0 or z=0 roads!)
      { file: './models/tactical/b1_large.glb', x:  -7.8, y: -0.65, z: -12.6, ry:  0.00, s: 0.82 },
      { file: './models/tactical/house1.glb',   x: -13.4, y: -0.65, z: -12.6, ry:  0.00, s: 0.92 },
      { file: './models/tactical/b2_large.glb', x: -12.8, y: -0.65, z:  -7.6, ry:  1.57, s: 0.82 },
      { file: './models/tactical/b3_big.glb',   x:   7.8, y: -0.65, z: -12.6, ry:  0.00, s: 0.82 },
      { file: './models/tactical/house2.glb',   x:  13.4, y: -0.65, z: -12.6, ry:  0.00, s: 0.92 },
      { file: './models/tactical/b1_small.glb', x:  12.8, y: -0.65, z:  -7.6, ry: -1.57, s: 0.82 },
      { file: './models/tactical/b4.glb',       x: -12.8, y: -0.65, z:   7.6, ry:  1.57, s: 0.80 },
      { file: './models/tactical/b2_small.glb', x:  12.8, y: -0.65, z:   7.6, ry: -1.57, s: 0.80 },
      // Ring 2 — dramatic mid-city skyline framing behind the King
      { file: './models/tactical/b1_large.glb', x: -14.8, y: -0.65, z: -20.8, ry:  0.22, s: 0.98 },
      { file: './models/tactical/b2_large.glb', x:  -8.8, y: -0.65, z: -21.8, ry:  0.00, s: 0.98 },
      { file: './models/tactical/b3_big.glb',   x:   8.8, y: -0.65, z: -21.8, ry:  0.00, s: 0.98 },
      { file: './models/tactical/b1_small.glb', x:  14.8, y: -0.65, z: -20.8, ry: -0.22, s: 0.98 },
      { file: './models/tactical/b3_small.glb', x:  -3.6, y: -0.65, z: -25.6, ry:  0.00, s: 1.02 },
      { file: './models/tactical/b4.glb',       x:   3.6, y: -0.65, z: -25.6, ry:  0.00, s: 1.02 },
      { file: './models/tactical/b2_small.glb', x: -21.6, y: -0.65, z: -11.4, ry:  1.57, s: 0.95 },
      { file: './models/tactical/b4.glb',       x:  21.6, y: -0.65, z: -11.4, ry: -1.57, s: 0.95 },
      { file: './models/tactical/house1.glb',   x: -21.2, y: -0.65, z:  10.8, ry:  1.57, s: 0.95 },
      { file: './models/tactical/house2.glb',   x:  21.2, y: -0.65, z:  10.8, ry: -1.57, s: 0.95 }
    ]
  },
  'board-pirate': {
    island: true,
    props: [
      { file: './models/pirate/ship_large.glb', x: -9.8,  y: -0.61, z:  -3.2, ry:  0.48, s: 0.48 },
      { file: './models/pirate/ship_large.glb', x: 10.6,  y: -0.61, z: -12.6, ry: -0.58, s: 0.46 },
      { file: './models/pirate/ship_small.glb', x:  9.4,  y: -0.61, z:   2.0, ry: -2.55, s: 0.58 },
      { file: './models/pirate/ship_small.glb', x: -11.2, y: -0.61, z: -13.0, ry:  0.90, s: 0.54 },
      { file: './models/pirate/dock.glb',       x: -3.2,  y: -0.35, z:  -9.8, ry:  0.15, s: 0.95 },
      { file: './models/pirate/palm1.glb',      x: -6.2,  y: -0.35, z:  -6.2, ry:  0.5,  s: 1.05 },
      { file: './models/pirate/palm2.glb',      x:  6.2,  y: -0.35, z:  -6.2, ry:  1.7,  s: 1.05 },
      { file: './models/pirate/palm2.glb',      x: -8.6,  y: -0.35, z:  -9.2, ry:  2.2,  s: 1.15 },
      { file: './models/pirate/palm1.glb',      x:  8.6,  y: -0.35, z:  -9.2, ry:  3.6,  s: 1.15 },
      { file: './models/pirate/palm2.glb',      x: -6.4,  y: -0.35, z:   5.8, ry:  2.8,  s: 0.95 },
      { file: './models/pirate/palm1.glb',      x:  6.4,  y: -0.35, z:   5.8, ry:  4.1,  s: 0.95 },
      { file: './models/pirate/rock1.glb',      x: -13.4, y: -0.58, z:  -6.8, ry:  0.4,  s: 1.35 },
      { file: './models/pirate/rock2.glb',      x:  13.4, y: -0.58, z:  -6.8, ry:  1.8,  s: 1.35 },
      { file: './models/pirate/cannon.glb',     x: -5.4,  y: -0.35, z:  -2.2, ry:  1.25, s: 0.90 },
      { file: './models/pirate/cannon.glb',     x:  5.4,  y: -0.35, z:  -2.2, ry: -1.25, s: 0.90 },
      { file: './models/pirate/chest.glb',      x: -5.2,  y: -0.35, z:  -4.6, ry:  0.6,  s: 0.92 },
      { file: './models/pirate/barrel.glb',     x:  5.2,  y: -0.35, z:  -4.6, ry:  0.9,  s: 0.92 }
    ]
  },
  'board-space': {
    props: [
      { file: './models/space/ship_frog.glb', x:  -9.2, y:  0.35, z:  -3.0, ry:  0.52, s: 0.80 },
      { file: './models/space/ship_bee.glb',  x:   9.4, y:  0.58, z:  -1.2, ry: -2.45, s: 0.82 },
      { file: './models/space/rover.glb',     x:  -7.8, y: -0.65, z:   3.6, ry:  0.82, s: 0.78 },
      { file: './models/space/rover.glb',     x:   7.8, y: -0.65, z:  -4.4, ry: -2.35, s: 0.76 },
      { file: './models/space/dome.glb',      x:  -5.6, y: -0.65, z: -11.2, ry:  0.35, s: 0.60 },
      { file: './models/space/dome.glb',      x:   5.2, y: -0.65, z: -10.4, ry: -0.35, s: 0.62 },
      { file: './models/space/dome.glb',      x:   9.6, y: -0.65, z:  -8.8, ry:  0.40, s: 0.48 },
      { file: './models/space/dome.glb',      x: -10.4, y: -0.65, z:  -8.8, ry: -0.80, s: 0.46 },
      { file: './models/space/solar.glb',     x:  -3.6, y: -0.65, z: -13.6, ry:  0.22, s: 0.92 },
      { file: './models/space/solar.glb',     x:   0.0, y: -0.65, z: -14.2, ry:  0.22, s: 0.92 },
      { file: './models/space/solar.glb',     x:   3.6, y: -0.65, z: -13.6, ry:  0.22, s: 0.92 },
      { file: './models/space/rock.glb',      x: -13.2, y: -0.65, z:   1.4, ry:  0.4,  s: 1.10 },
      { file: './models/space/rock.glb',      x:  13.2, y: -0.65, z:   1.4, ry:  1.9,  s: 1.10 },
      { file: './models/space/planet1.glb',   x: -17.0, y:  9.2,  z: -22.5, ry:  0.30, s: 2.15 },
      { file: './models/space/planet2.glb',   x:  19.5, y: 10.8,  z: -24.5, ry:  1.10, s: 1.85 }
    ]
  },
  'board-zombie': {
    props: [
      { file: './models/zombie/container.glb',   x:  -5.6, y: -0.65, z:  -9.6, ry:  0.42, s: 0.88 },
      { file: './models/zombie/container.glb',   x:   5.6, y: -0.65, z:  -9.6, ry: -0.42, s: 0.88 },
      { file: './models/zombie/container.glb',   x:   0.0, y: -0.65, z: -13.8, ry:  0.00, s: 0.90 },
      { file: './models/zombie/pickup.glb',      x:  -4.8, y: -0.61, z:  -5.4, ry:  0.65, s: 0.86 },
      { file: './models/zombie/truck.glb',       x:   5.2, y: -0.61, z:  -5.8, ry: -2.45, s: 0.82 },
      { file: './models/zombie/watertower.glb',  x:  -8.2, y: -0.65, z: -12.6, ry:  0.4,  s: 0.92 },
      { file: './models/zombie/watertower.glb',  x:   8.2, y: -0.65, z: -12.6, ry: -0.4,  s: 0.92 },
      { file: './models/zombie/barrier.glb',     x:  -3.6, y: -0.65, z:  -6.6, ry:  0.22, s: 1.00 },
      { file: './models/zombie/barrier.glb',     x:   3.6, y: -0.65, z:  -6.6, ry: -0.22, s: 1.00 },
      { file: './models/zombie/barrier.glb',     x:  -2.2, y: -0.65, z:  -9.2, ry:  0.08, s: 0.96 },
      { file: './models/zombie/barrier.glb',     x:   2.2, y: -0.65, z:  -9.2, ry: -0.08, s: 0.96 },
      { file: './models/zombie/streetlight.glb', x:  -5.2, y: -0.65, z:  -3.2, ry:  0.75, s: 0.92 },
      { file: './models/zombie/streetlight.glb', x:   5.2, y: -0.65, z:  -3.2, ry: -2.35, s: 0.92 },
      { file: './models/zombie/streetlight.glb', x:  -8.4, y: -0.65, z:  -7.8, ry:  0.55, s: 0.92 },
      { file: './models/zombie/streetlight.glb', x:   8.4, y: -0.65, z:  -7.8, ry: -2.15, s: 0.92 },
      { file: './models/zombie/barrel.glb',      x:  -3.2, y: -0.65, z:  -4.8, ry:  0.2,  s: 0.98 },
      { file: './models/zombie/barrel.glb',      x:   3.2, y: -0.65, z:  -4.8, ry:  1.1,  s: 0.98 },
      { file: './models/zombie/barrel.glb',      x:  -4.0, y: -0.65, z:  -5.2, ry:  0.8,  s: 0.94 },
      { file: './models/zombie/barrel.glb',      x:   4.0, y: -0.65, z:  -5.2, ry:  2.0,  s: 0.94 }
    ]
  },
  'board-cube': {
    props: [
      { file: './models/cube/tree1.glb',    x:  -8.4, y: -0.65, z:  -5.8, ry:  0.40, s: 1.65 },
      { file: './models/cube/tree2.glb',    x:   8.4, y: -0.65, z:  -5.8, ry: -1.80, s: 1.65 },
      { file: './models/cube/tree1.glb',    x: -11.8, y: -0.65, z: -11.6, ry:  0.25, s: 2.00 },
      { file: './models/cube/tree2.glb',    x:  11.8, y: -0.65, z: -11.6, ry: -0.35, s: 2.00 },
      { file: './models/cube/tree1.glb',    x:  -5.8, y: -0.65, z: -13.6, ry:  1.45, s: 1.85 },
      { file: './models/cube/tree2.glb',    x:   5.8, y: -0.65, z: -13.6, ry: -1.25, s: 1.85 },
      { file: './models/cube/deadtree.glb', x: -13.4, y: -0.65, z:  -2.2, ry:  0.30, s: 1.55 },
      // Moved crystal cleanly off x=0 so no purple crystal pokes behind Obsidian Troll's head!
      { file: './models/cube/crystal.glb',  x:  -4.6, y: -0.65, z: -10.8, ry:  0.40, s: 1.65 },
      { file: './models/cube/crystal.glb',  x:   4.6, y: -0.65, z: -10.8, ry: -0.40, s: 1.65 },
      { file: './models/cube/crystal.glb',  x:  -6.8, y: -0.65, z:  -3.6, ry: -0.80, s: 1.40 },
      { file: './models/cube/crystal.glb',  x:   6.8, y: -0.65, z:  -3.6, ry:  0.50, s: 1.40 },
      { file: './models/cube/rock1.glb',    x:  -9.6, y: -0.65, z:   2.2, ry:  0.90, s: 1.55 },
      { file: './models/cube/rock2.glb',    x:   9.6, y: -0.65, z:   2.2, ry:  0.20, s: 1.55 },
      { file: './models/cube/cart.glb',     x:   6.8, y: -0.65, z:  -8.4, ry: -0.60, s: 1.32 },
      { file: './models/cube/chest.glb',    x:  -5.6, y: -0.65, z:  -7.2, ry:  0.50, s: 1.25 },
      { file: './models/cube/sheep.glb',    x:   5.2, y: -0.65, z:  -6.8, ry: -2.10, s: 1.15 }
    ]
  },
  'board-blocky': {
    groundAlign: true,
    props: [
      { file: './models/blocky/wall_gate.glb',     x:   0.0, y: -0.65, z: -14.2, ry:  0.00, s: 2.35 },
      { file: './models/blocky/pointy_tower.glb',  x:  -5.8, y: -0.65, z: -12.4, ry:  0.35, s: 1.65 },
      { file: './models/blocky/pointy_tower.glb',  x:   5.8, y: -0.65, z: -12.4, ry: -0.35, s: 1.65 },
      { file: './models/blocky/large_tower.glb',   x:  -9.4, y: -0.65, z:  -9.2, ry:  0.65, s: 1.65 },
      { file: './models/blocky/square_tower.glb',  x:   9.4, y: -0.65, z:  -9.2, ry: -0.65, s: 1.65 },
      { file: './models/blocky/simple_tower.glb',  x:  -4.2, y: -0.65, z:  -9.6, ry:  0.20, s: 1.48 },
      { file: './models/blocky/small_tower.glb',   x:   4.2, y: -0.65, z:  -9.6, ry: -0.20, s: 1.48 },
      { file: './models/blocky/tall_wall.glb',     x:  -7.8, y: -0.65, z: -11.4, ry:  0.75, s: 2.05 },
      { file: './models/blocky/wall_bricks.glb',   x:   7.8, y: -0.65, z: -11.4, ry: -0.75, s: 2.05 },
      { file: './models/blocky/watch_tower.glb',   x: -11.8, y: -0.65, z:  -5.6, ry:  0.80, s: 1.65 },
      { file: './models/blocky/watch_tower.glb',   x:  11.8, y: -0.65, z:  -5.6, ry: -0.80, s: 1.65 },
      { file: './models/blocky/banner.glb',        x:  -3.6, y: -0.65, z:  -5.8, ry:  0.80, s: 2.35 },
      { file: './models/blocky/banner.glb',        x:   3.6, y: -0.65, z:  -5.8, ry: -0.80, s: 2.35 },
      { file: './models/blocky/well.glb',          x:  -5.4, y: -0.65, z:  -6.4, ry:  0.50, s: 2.25 },
      { file: './models/blocky/target.glb',        x:   5.4, y: -0.65, z:  -6.4, ry: -0.80, s: 1.95 },
      { file: './models/blocky/dummy.glb',         x:  -6.6, y: -0.65, z:  -4.8, ry:  0.65, s: 1.75 },
      { file: './models/blocky/dummy.glb',         x:   6.6, y: -0.65, z:  -4.8, ry: -0.65, s: 1.75 }
    ]
  },
  'board-adv': {
    groundAlign: true,
    props: [
      { file: './models/adv/arch.glb',         x:   0.0, y: -0.65, z: -12.2, ry:  0.00, s: 1.65 },
      { file: './models/adv/arch_door.glb',    x: -11.4, y: -0.65, z:  -2.2, ry:  1.57, s: 1.48 },
      { file: './models/adv/arch_door.glb',    x:  11.4, y: -0.65, z:  -2.2, ry: -1.57, s: 1.48 },
      { file: './models/adv/statue_horse.glb', x:  -8.4, y: -0.65, z:  -8.4, ry:  0.65, s: 1.18 },
      { file: './models/adv/statue_horse.glb', x:   8.4, y: -0.65, z:  -8.4, ry: -0.65, s: 1.18 },
      { file: './models/adv/column.glb',       x:  -5.4, y: -0.65, z: -11.2, ry:  0.00, s: 1.32 },
      { file: './models/adv/column.glb',       x:   5.4, y: -0.65, z: -11.2, ry:  0.00, s: 1.32 },
      { file: './models/adv/column.glb',       x:  -9.6, y: -0.65, z: -12.8, ry:  0.00, s: 1.35 },
      { file: './models/adv/column.glb',       x:   9.6, y: -0.65, z: -12.8, ry:  0.00, s: 1.35 },
      { file: './models/adv/banner.glb',       x:  -6.6, y: -0.65, z:  -4.2, ry:  1.25, s: 1.28 },
      { file: './models/adv/banner.glb',       x:   6.6, y: -0.65, z:  -4.2, ry: -1.25, s: 1.28 },
      { file: './models/adv/woodfire.glb',     x:  -5.2, y: -0.65, z:  -6.6, ry:  0.00, s: 1.38 },
      { file: './models/adv/woodfire.glb',     x:   5.2, y: -0.65, z:  -6.6, ry:  0.00, s: 1.38 },
      { file: './models/adv/chest_gold.glb',   x:  -7.2, y: -0.65, z:  -6.2, ry:  0.60, s: 1.26 },
      { file: './models/adv/coin_pile.glb',    x:   7.2, y: -0.65, z:  -6.2, ry: -0.40, s: 1.22 },
      { file: './models/adv/torch.glb',        x:  -3.6, y: -0.65, z: -10.8, ry:  0.00, s: 1.32 },
      { file: './models/adv/torch.glb',        x:   3.6, y: -0.65, z: -10.8, ry:  0.00, s: 1.32 }
    ]
  },
  'board-rpg': {
    props: [
      // Pushed temple cleanly back & separated pine/tree groves to far left/right (ZERO overlapping trees!)
      { file: './models/rpg/temple.glb',   x:   0.0, y: -0.65, z: -16.8, ry:  0.00, s: 3.65 },
      { file: './models/rpg/tower.glb',    x:  -6.4, y: -0.65, z: -12.6, ry:  0.35, s: 4.90 },
      { file: './models/rpg/tower.glb',    x:   6.4, y: -0.65, z: -12.6, ry: -0.35, s: 4.90 },
      { file: './models/rpg/barracks.glb', x:  -9.6, y: -0.65, z:  -7.4, ry:  0.52, s: 4.20 },
      { file: './models/rpg/archery.glb',  x:   9.6, y: -0.65, z:  -7.4, ry: -0.52, s: 4.20 },
      { file: './models/rpg/mine.glb',     x: -14.8, y: -0.65, z: -12.8, ry:  0.80, s: 4.20 },
      { file: './models/rpg/barracks.glb', x:  14.8, y: -0.65, z: -12.8, ry: -0.80, s: 4.20 },
      { file: './models/rpg/pines.glb',    x: -13.6, y: -0.65, z:  -8.2, ry:  0.30, s: 5.00 },
      { file: './models/rpg/trees.glb',    x:  13.6, y: -0.65, z:  -8.2, ry:  1.40, s: 5.00 },
      { file: './models/rpg/pines.glb',    x: -12.2, y: -0.65, z: -16.8, ry:  0.90, s: 5.40 },
      { file: './models/rpg/trees.glb',    x:  12.2, y: -0.65, z: -16.8, ry: -1.10, s: 5.40 },
      { file: './models/rpg/gold.glb',     x:  -5.4, y: -0.65, z:  -5.8, ry:  0.40, s: 3.10 },
      { file: './models/rpg/gold.glb',     x:   5.4, y: -0.65, z:  -5.8, ry: -0.40, s: 3.10 },
      { file: './models/rpg/barrel.glb',   x:  -4.4, y: -0.65, z:  -5.0, ry:  0.20, s: 2.80 },
      { file: './models/rpg/barrel.glb',   x:   4.4, y: -0.65, z:  -5.0, ry:  1.10, s: 2.80 }
    ]
  },
  'board-wiz': {
    groundAlign: true,
    props: [
      { file: './models/wizard/gate.glb',        x:   0.0, y: -0.65, z: -11.8, ry:  0.00, s: 1.42 },
      { file: './models/wizard/clock_tower.glb', x:  -9.2, y: -0.65, z: -10.2, ry:  0.40, s: 0.56 },
      { file: './models/wizard/clock_tower.glb', x:   9.2, y: -0.65, z: -10.2, ry: -0.40, s: 0.56 },
      { file: './models/wizard/clock_tower.glb', x:   0.0, y: -0.65, z: -18.0, ry:  0.00, s: 0.58 },
      { file: './models/wizard/house1.glb',      x: -11.8, y: -0.65, z:  -2.4, ry:  1.57, s: 0.55 },
      { file: './models/wizard/house2.glb',      x:  11.8, y: -0.65, z:  -2.4, ry: -1.57, s: 0.55 },
      { file: './models/wizard/house2.glb',      x: -13.4, y: -0.65, z: -12.8, ry:  0.70, s: 0.52 },
      { file: './models/wizard/house1.glb',      x:  13.4, y: -0.65, z: -12.8, ry: -0.70, s: 0.52 },
      { file: './models/wizard/fence.glb',       x:  -5.2, y: -0.65, z: -11.6, ry:  0.00, s: 0.96 },
      { file: './models/wizard/fence.glb',       x:   5.2, y: -0.65, z: -11.6, ry:  0.00, s: 0.96 },
      { file: './models/wizard/tree.glb',        x:  -7.8, y: -0.65, z: -14.2, ry:  0.60, s: 0.78 },
      { file: './models/wizard/tree.glb',        x:   7.8, y: -0.65, z: -14.2, ry: -0.80, s: 0.78 },
      { file: './models/wizard/cross_light.glb', x:  -5.8, y: -0.65, z:  -4.6, ry:  1.25, s: 0.48 },
      { file: './models/wizard/cross_light.glb', x:   5.8, y: -0.65, z:  -4.6, ry: -1.25, s: 0.48 },
      { file: './models/wizard/rock.glb',        x:  -7.6, y: -0.65, z:  -2.2, ry:  0.40, s: 1.45 },
      { file: './models/wizard/rock.glb',        x:   7.6, y: -0.65, z:  -2.2, ry: -0.90, s: 1.45 }
    ]
  }
};

function ensureLobbyThemeWorldProps(themeId) {
  const isDefault = !themeId || themeId === 'default' || !LOBBY_THEME_WORLD_PROPS[themeId];
  warzoneBoardPropsGroup.visible = isDefault;
  warzoneEnvGroup.visible = isDefault;

  lobbyThemePropsCache.forEach((grp, id) => {
    grp.visible = !isDefault && id === themeId;
  });
  activeLobbyThemePropsId = isDefault ? 'default' : themeId;
  if (isDefault || lobbyThemePropsCache.has(themeId)) return;

  const spec = LOBBY_THEME_WORLD_PROPS[themeId];
  const group = new THREE.Group();
  lobbyThemePropsRoot.add(group);
  lobbyThemePropsCache.set(themeId, group);

  if (spec.island) {
    const islandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.6, 0.34, 36),
      new THREE.MeshStandardMaterial({ color: '#dcc08e', roughness: 0.92 })
    );
    islandMesh.position.y = -0.51;
    islandMesh.receiveShadow = true;
    group.add(islandMesh);
  }

  const maxProps = gfxCfg.quality === 'low'
    ? Math.min(5, spec.props.length)
    : (isMobileDevice ? Math.min(8, spec.props.length) : spec.props.length);
  spec.props.slice(0, maxProps).forEach((cfg) => {
    if (!lobbyPropGltfCache.has(cfg.file)) {
      lobbyPropGltfCache.set(cfg.file, new Promise((resolve, reject) => {
        gltfLoader.load(cfg.file, (gltf) => resolve(gltf), undefined, reject);
      }));
    }
    lobbyPropGltfCache.get(cfg.file).then((gltf) => {
      const obj = gltf.scene.clone(true);
      obj.scale.setScalar(cfg.s);
      obj.position.set(cfg.x, cfg.y ?? -0.65, cfg.z);
      obj.rotation.y = cfg.ry;
      const isNearShadow = Math.hypot(cfg.x, cfg.z) <= 14;
      obj.traverse((c) => {
        if (!c.isMesh) return;
        c.castShadow = !isMobileDevice && isNearShadow;
        c.receiveShadow = !isMobileDevice && isNearShadow;
      });
      if (spec.groundAlign) {
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (isFinite(box.min.y)) obj.position.y += ((cfg.y ?? -0.65) - box.min.y);
      }
      group.add(obj);
      requestLobbyShadowUpdate();
    }).catch(() => {});
  });
}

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
      g.add(bag);
    }
  }
  g.position.set(x, 0.02, z);
  g.rotation.y = rotY;
  warzoneBoardPropsGroup.add(g);
}

const edge = BOARD_SPAN / 2 + 0.35;
addSandbagStack(-edge + 0.6, -edge, 0, 3);
addSandbagStack(edge - 0.6, -edge, 0, 3);
addSandbagStack(-edge + 0.6, edge, 0, 2);
addSandbagStack(edge - 0.6, edge, 0, 2);

[[-edge + 0.15, edge - 1.1], [-edge + 0.15, edge - 1.5]].forEach(([bx, bz]) => {
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 12), barrelMat);
  barrel.position.set(bx, 0.22, bz);
  warzoneBoardPropsGroup.add(barrel);
});

const tower = new THREE.Group();
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.45, 6), metalMat);
mast.position.y = 0.72;
tower.add(mast);
const dish = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI), metalMat);
dish.position.set(0, 1.45, 0.05);
dish.rotation.x = -0.5;
tower.add(dish);
tower.position.set(edge - 0.15, 0, -edge + 0.15);
warzoneBoardPropsGroup.add(tower);

// 2 Opposing Chowkis (Outposts)
function buildChowki(x, z, rotY, flagColor) {
  const chowki = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 2.6), slabMat);
  base.position.y = -0.48;
  chowki.add(base);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#786b56', roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#455038', roughness: 0.85 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.14), wallMat);
  backWall.position.set(0, 0.22, -0.65);
  chowki.add(backWall);

  [-0.68, 0.68].forEach((wx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.3), wallMat);
    sideWall.position.set(wx, 0.22, 0);
    chowki.add(sideWall);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.72), roofMat);
  roof.position.set(0, 0.84, 0);
  roof.rotation.x = 0.12;
  chowki.add(roof);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), metalMat);
  pole.position.set(0.75, 1.45, -0.55);
  chowki.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.25, 0.02),
    new THREE.MeshStandardMaterial({ color: flagColor, roughness: 0.7 })
  );
  flag.position.set(0.98, 1.95, -0.55);
  chowki.add(flag);

  if (!isMobileDevice) {
    const lantern = new THREE.PointLight('#ffb347', 2.0, 6);
    lantern.position.set(0, 0.55, 0.1);
    chowki.add(lantern);
  }

  chowki.position.set(x, 0, z);
  chowki.rotation.y = rotY;
  warzoneEnvGroup.add(chowki);
}
buildChowki(0, 7.2, Math.PI, '#eab308');
buildChowki(0, -7.2, 0, '#111827');

// 360° Rocky Snow-Capped Mountains (Pahad) with wavy uneven snow
const mountainMats = [
  new THREE.MeshStandardMaterial({ color: '#473e34', normalMap: soilNor, roughness: 0.95, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#5c5042', normalMap: soilNor, roughness: 0.92, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#4b523b', normalMap: soilNor, roughness: 0.94, flatShading: true })
];
const snowMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.62, flatShading: true });

function displaceMountainGeo(geo, width, height, isSnow = false) {
  const pos = geo.attributes.position;
  const seed = Math.random() * 10;
  for (let idx = 0; idx < pos.count; idx++) {
    let x = pos.getX(idx);
    let y = pos.getY(idx);
    let z = pos.getZ(idx);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    // Keep top peak centered
    if (r < 0.02) continue;

    if (isSnow) {
      // Wavy uneven snowline (deep gullies + ridges, especially on lower edge)
      const hNorm = (y + height / 2) / height; // 0 = bottom edge, 1 = peak
      const edgeWeight = Math.max(0.15, 1 - hNorm * 0.85);
      const wave =
        Math.sin(angle * 3 + seed) * 0.32 +
        Math.cos(angle * 5 - seed * 1.4) * 0.22 +
        (Math.random() - 0.5) * 0.18;
      y += wave * height * 0.42 * edgeWeight;
      const radialPush = 1 + (Math.sin(angle * 4 + seed) * 0.09 + (Math.random() - 0.5) * 0.08) * edgeWeight;
      x *= radialPush;
      z *= radialPush;
    } else {
      const crag = 1 + (Math.sin(angle * 4 + seed) * 0.08 + (Math.random() - 0.5) * 0.09);
      x *= crag;
      z *= crag;
    }
    pos.setXYZ(idx, x, y, z);
  }
  geo.computeVertexNormals();
}

function addLobbyMountains(count, minR, maxR, minH, maxH, minW, maxW) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const radius = minR + Math.random() * (maxR - minR);
    const height = minH + Math.random() * (maxH - minH);
    const width = minW + Math.random() * (maxW - minW);
    const mGeo = new THREE.ConeGeometry(width, height, 16, 4);
    displaceMountainGeo(mGeo, width, height, false);
    const mMesh = new THREE.Mesh(mGeo, mountainMats[i % mountainMats.length]);
    mMesh.position.set(Math.cos(angle) * radius, -0.65 + height / 2 - 0.25, Math.sin(angle) * radius);
    mMesh.rotation.y = Math.random() * Math.PI;

    if (height >= 4.4) {
      const sW = width * 0.47;
      const sH = height * 0.46;
      const snowGeo = new THREE.ConeGeometry(sW, sH, 16, 4);
      displaceMountainGeo(snowGeo, sW, sH, true);
      const snowCap = new THREE.Mesh(snowGeo, snowMat);
      snowCap.position.y = height * 0.27 + 0.03;
      mMesh.add(snowCap);
    }

    warzoneEnvGroup.add(mMesh);
  }
}
addLobbyMountains(22, 13.5, 18.5, 3.2, 6.2, 2.8, 4.8);
addLobbyMountains(26, 20.5, 30.0, 6.8, 13.5, 4.8, 8.2);

// Dynamic 4-Corner Decor Group (swaps cleanly with Board Theme or player's Decor pick)
const lobbyDecorGroup = new THREE.Group();
scene.add(lobbyDecorGroup);
const lobbyDecorAnimated = [];
let activeDecorKey = '';

const DECOR_CORNERS = [
  { x: -7.8, z: -7.8, s: 1.15, ry: 0.4 },
  { x:  7.8, z: -7.8, s: 1.05, ry: 1.9 },
  { x: -7.8, z:  7.8, s: 1.1,  ry: 3.1 },
  { x:  7.8, z:  7.8, s: 1.2,  ry: 4.7 }
];

function clearLobbyDecor() {
  lobbyDecorAnimated.length = 0;
  const geos = new Set();
  const mats = new Set();
  lobbyDecorGroup.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => mats.add(m));
        else mats.add(o.material);
      }
    }
  });
  while (lobbyDecorGroup.children.length > 0) {
    lobbyDecorGroup.remove(lobbyDecorGroup.children[0]);
  }
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

function buildLobbyDecor(decorId, accentHex = '#f59e0b') {
  const key = `${decorId}|${accentHex}`;
  if (key === activeDecorKey) return;
  activeDecorKey = key;
  clearLobbyDecor();

  if (decorId === 'trees') {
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
    const puffOffsets = [
      { x: 0.0,   y: 1.65, z: 0.0,   s: 1.15 },
      { x: 0.38,  y: 1.42, z: 0.2,   s: 0.88 },
      { x: -0.35, y: 1.46, z: 0.18,  s: 0.85 },
      { x: 0.14,  y: 1.38, z: -0.36, s: 0.9  },
      { x: -0.2,  y: 1.74, z: -0.16, s: 0.82 }
    ];
    DECOR_CORNERS.forEach((c, idx) => {
      const tree = new THREE.Group();
      tree.add(new THREE.Mesh(trunkGeo, trunkMat));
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
      tree.position.set(c.x, -0.66, c.z);
      tree.rotation.y = c.ry;
      tree.scale.setScalar(c.s);
      lobbyDecorGroup.add(tree);
    });
    return;
  }

  if (decorId === 'flags') {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.35 });
    const baseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
    const clothMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.25, roughness: 0.6, side: THREE.DoubleSide });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 });
    const baseGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.28, 6);
    const poleGeo = new THREE.CylinderGeometry(0.045, 0.055, 3.3, 8);
    const finGeo = new THREE.OctahedronGeometry(0.14, 0);
    const bannerGeo = new THREE.PlaneGeometry(0.75, 1.75);
    DECOR_CORNERS.forEach((c, idx) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.14;
      g.add(base);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 1.65;
      g.add(pole);
      const fin = new THREE.Mesh(finGeo, goldMat);
      fin.position.y = 3.38;
      g.add(fin);
      const banner = new THREE.Mesh(bannerGeo, clothMat);
      banner.position.set(0.42, 2.35, 0);
      g.add(banner);
      lobbyDecorAnimated.push({ obj: banner, kind: 'flag', phase: idx * 1.4 });
      g.position.set(c.x, -0.66, c.z);
      g.rotation.y = Math.atan2(-c.x, -c.z) + Math.PI / 2;
      g.scale.setScalar(c.s);
      lobbyDecorGroup.add(g);
    });
    return;
  }

  if (decorId === 'braziers') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 0.92, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1c1917', metalness: 0.75, roughness: 0.4 });
    const flameMat = new THREE.MeshBasicMaterial({ color: '#ff8a1f' });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.48, 1.45, 6);
    const bowlGeo = new THREE.CylinderGeometry(0.55, 0.28, 0.32, 8);
    const flameGeo = new THREE.ConeGeometry(0.32, 0.9, 6);
    const coreGeo = new THREE.ConeGeometry(0.18, 0.56, 5);
    DECOR_CORNERS.forEach((c, idx) => {
      const g = new THREE.Group();
      const pillar = new THREE.Mesh(pillarGeo, stoneMat);
      pillar.position.y = 0.72;
      g.add(pillar);
      const bowl = new THREE.Mesh(bowlGeo, ironMat);
      bowl.position.y = 1.56;
      g.add(bowl);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = 2.02;
      g.add(flame);
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.92;
      g.add(core);
      lobbyDecorAnimated.push({ obj: flame, kind: 'flame', phase: idx * 1.7, baseY: 2.02 });
      g.position.set(c.x, -0.66, c.z);
      g.scale.setScalar(c.s * 1.05);
      lobbyDecorGroup.add(g);
    });
    return;
  }

  if (decorId === 'beacons') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.3 });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
    const beamMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    const baseGeo = new THREE.CylinderGeometry(0.35, 0.55, 0.6, 8);
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.18, 2.3, 8);
    const orbGeo = new THREE.SphereGeometry(0.24, 12, 10);
    const beamGeo = new THREE.ConeGeometry(0.95, 5.2, 12, 1, true);
    DECOR_CORNERS.forEach((c, idx) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(baseGeo, bodyMat);
      base.position.y = 0.3;
      g.add(base);
      const mast = new THREE.Mesh(mastGeo, bodyMat);
      mast.position.y = 1.45;
      g.add(mast);
      const orb = new THREE.Mesh(orbGeo, glowMat);
      orb.position.y = 2.75;
      g.add(orb);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 5.2;
      beam.rotation.x = Math.PI;
      g.add(beam);
      lobbyDecorAnimated.push({ obj: orb, kind: 'pulse', phase: idx * 1.3 });
      g.position.set(c.x, -0.66, c.z);
      g.scale.setScalar(c.s);
      lobbyDecorGroup.add(g);
    });
    return;
  }

  // Arcane Pylons ('crystals')
  const rockMat = new THREE.MeshStandardMaterial({ color: '#2a223a', roughness: 0.85, flatShading: true });
  const crysMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.3 });
  const baseGeo = new THREE.CylinderGeometry(0.45, 0.65, 0.65, 6);
  const crysGeo = new THREE.OctahedronGeometry(0.48, 0);
  const miniGeo = new THREE.OctahedronGeometry(0.2, 0);
  DECOR_CORNERS.forEach((c, idx) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(baseGeo, rockMat);
    base.position.y = 0.32;
    g.add(base);
    const crystal = new THREE.Mesh(crysGeo, crysMat);
    crystal.position.y = 2.0;
    crystal.scale.set(0.75, 1.9, 0.75);
    g.add(crystal);
    const mini = new THREE.Mesh(miniGeo, crysMat);
    mini.position.set(0.58, 1.65, 0);
    g.add(mini);
    lobbyDecorAnimated.push({ obj: crystal, kind: 'float', phase: idx * 1.6, baseY: 2.0 });
    lobbyDecorAnimated.push({ obj: mini, kind: 'float', phase: idx * 1.6 + 2.1, baseY: 1.65 });
    g.position.set(c.x, -0.66, c.z);
    g.scale.setScalar(c.s);
    lobbyDecorGroup.add(g);
  });
}

// Lightweight Ambient Particles (hidden automatically on Low graphics quality)
const PARTICLE_COUNT = 75;
const particleGeo = new THREE.BufferGeometry();
const particlePos = new Float32Array(PARTICLE_COUNT * 3);
for (let i = 0; i < PARTICLE_COUNT; i++) {
  particlePos[i * 3] = (Math.random() - 0.5) * 18;
  particlePos[i * 3 + 1] = Math.random() * 6.5 - 0.2;
  particlePos[i * 3 + 2] = (Math.random() - 0.5) * 18;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
const particleMat = new THREE.PointsMaterial({
  color: '#fde68a',
  size: 0.085,
  transparent: true,
  opacity: 0.65,
  depthWrite: false
});
const lobbyParticles = new THREE.Points(particleGeo, particleMat);
scene.add(lobbyParticles);

let lobbyParticlesWanted = true;
let activeStageTab = 'boards';
const leaderProfileCache = new Map();
function updateLobbyParticlesVisibility() {
  lobbyParticles.visible = Boolean(lobbyParticlesWanted && gfxCfg.quality !== 'low');
}
updateLobbyParticlesVisibility();

buildLobbyDecor('trees', '#f59e0b');

// Flanking Warzone Tanks around Lobby Chessboard
function addLobbyTanks() {
  const tankLoader = new GLTFLoader();
  const placements = [
    { file: './models/tank1.glb', x: -7.2, z:  2.2, ry:  0.55, s: 0.19 },
    { file: './models/tank2.glb', x:  7.2, z: -2.2, ry: -2.60, s: 0.19 }
  ];
  placements.forEach((cfg) => {
    tankLoader.load(cfg.file, (gltf) => {
      const tank = gltf.scene;
      tank.scale.setScalar(cfg.s);
      tank.position.set(cfg.x, -0.65, cfg.z);
      tank.rotation.y = cfg.ry;
      tank.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = !isMobileDevice;
          c.receiveShadow = !isMobileDevice;
        }
      });
      warzoneEnvGroup.add(tank);
      requestLobbyShadowUpdate();
    });
  });
}
addLobbyTanks();

const BOARD_TILE_TOP_Y = 0.06;
const KING_PEDESTAL_HEIGHT = 0.075;
const KING_PEDESTAL_TOP_Y = BOARD_TILE_TOP_Y + KING_PEDESTAL_HEIGHT;

const DEFAULT_LOBBY_KING = {
  id: 'default',
  name: 'Field Commander',
  url: './models/king.glb',
  accent: '#facc15',
  floats: false,
  height: 1.64,
  maxSpan: 1.05
};

const LOBBY_KING_SKINS = {
  'skin-king-royal': { id: 'skin-king-royal', name: 'Aegis Sovereign',    url: './models/skins/king_royal.glb',  accent: '#38bdf8', floats: false, height: 1.66, maxSpan: 1.08 },
  'pirate-king':     { id: 'pirate-king',     name: 'Captain Barbarossa', url: './models/skins/pirate_king.glb', accent: '#f59e0b', floats: false, height: 1.82, maxSpan: 1.22 },
  'zombie-king':     { id: 'zombie-king',     name: 'Warden Matt',        url: './models/skins/zombie_king.glb', accent: '#4ade80', floats: false, height: 1.65, maxSpan: 1.08 },
  'space-king':      { id: 'space-king',      name: 'Hyperion Mech',      url: './models/skins/space_king.glb',  accent: '#22d3ee', floats: false, height: 1.86, maxSpan: 1.44 },
  'rpg-king':        { id: 'rpg-king',        name: 'Archon Sage',        url: './models/skins/rpg_king.glb',    accent: '#c084fc', floats: false, height: 1.64, maxSpan: 1.10 },
  'adv-king':        { id: 'adv-king',        name: 'Ironfang Warlord',   url: './models/skins/adv_king.glb',    accent: '#fb923c', floats: false, height: 1.66, maxSpan: 1.12 },
  'cube-king':       { id: 'cube-king',       name: 'Obsidian Troll',     url: './models/skins/cube_king.glb',   accent: '#84cc16', floats: false, height: 1.56, maxSpan: 1.58 },
  'blocky-king':     { id: 'blocky-king',     name: 'Valor Knight',       url: './models/skins/blocky_rook.glb', accent: '#f97316', floats: false, height: 1.64, maxSpan: 1.12 },
  'wiz-king':        { id: 'wiz-king',        name: 'Bloodmoon Archmage', url: './models/skins/wiz_queen.glb',   accent: '#a855f7', floats: true,  height: 1.62, maxSpan: 1.12 }
};

const THEME_DEFAULT_KING_ID = {
  'default': 'default',
  'board-tactical': 'skin-king-royal',
  'board-space': 'space-king',
  'board-pirate': 'pirate-king',
  'board-cube': 'cube-king',
  'board-blocky': 'blocky-king',
  'board-zombie': 'zombie-king',
  'board-adv': 'adv-king',
  'board-rpg': 'rpg-king',
  'board-wiz': 'wiz-king'
};

function resolvePreviewKingInfo() {
  const qs = new URLSearchParams(window.location.search);
  const pk = qs.get('previewKing');
  if (pk) return pk === 'default' ? DEFAULT_LOBBY_KING : (LOBBY_KING_SKINS[pk] || null);
  const pl = qs.get('previewLobby');
  if (pl && THEME_DEFAULT_KING_ID[pl]) {
    const dk = THEME_DEFAULT_KING_ID[pl];
    return dk === 'default' ? DEFAULT_LOBBY_KING : (LOBBY_KING_SKINS[dk] || null);
  }
  return null;
}

function getEquippedKingInfo(equipped = []) {
  const eq = Array.isArray(equipped) ? equipped : [];
  // Scan newest-equipped first so the most recently equipped themed King always shows!
  for (let i = eq.length - 1; i >= 0; i--) {
    const info = LOBBY_KING_SKINS[eq[i]];
    if (info) return info;
  }
  return DEFAULT_LOBBY_KING;
}

function getKingModelUrl(equipped = []) {
  return getEquippedKingInfo(equipped).url;
}

// Cached radial glow + vertical spotlight cone textures (zero extra WebGL lights!)
function createPedestalHaloTexture() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 24, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.58, 'rgba(255,255,255,0.32)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.08)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}
function createPedestalBeamTexture() {
  const cv = document.createElement('canvas');
  cv.width = 32;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0.0, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.09)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

const pedestalHaloTex = createPedestalHaloTexture();
const pedestalBeamTex = createPedestalBeamTexture();
const pedestalBaseMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.72, roughness: 0.34 });
const pedestalTopMat = new THREE.MeshStandardMaterial({ color: '#1b2435', metalness: 0.58, roughness: 0.28 });
const pedestalTrimGeo = new THREE.CylinderGeometry(0.82, 0.90, 0.045, 48);
const pedestalPlateGeo = new THREE.CylinderGeometry(0.69, 0.76, 0.030, 48);
const pedestalRingGeo = new THREE.RingGeometry(0.71, 0.80, 48);
const pedestalInnerRingGeo = new THREE.RingGeometry(0.58, 0.62, 48);
const pedestalHaloGeo = new THREE.CircleGeometry(1.18, 48);
const pedestalBeamGeo = new THREE.CylinderGeometry(0.56, 0.79, 2.35, 28, 1, true);

function createHeroPedestal(accentColor = '#eab308', scale = 1) {
  const group = new THREE.Group();
  group.position.set(0, BOARD_TILE_TOP_Y, 0);
  group.scale.setScalar(scale);

  const base = new THREE.Mesh(pedestalTrimGeo, pedestalBaseMat);
  base.position.y = 0.0225;
  base.receiveShadow = true;
  group.add(base);

  const plate = new THREE.Mesh(pedestalPlateGeo, pedestalTopMat);
  plate.position.y = 0.045 + 0.015;
  plate.receiveShadow = true;
  group.add(plate);

  const ring = new THREE.Mesh(
    pedestalRingGeo,
    new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.048;
  group.add(ring);

  const accentRing = new THREE.Mesh(
    pedestalInnerRingGeo,
    new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  accentRing.rotation.x = -Math.PI / 2;
  accentRing.position.y = KING_PEDESTAL_HEIGHT + 0.002;
  group.add(accentRing);

  const halo = new THREE.Mesh(
    pedestalHaloGeo,
    new THREE.MeshBasicMaterial({
      map: pedestalHaloTex,
      color: accentColor,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.006;
  group.add(halo);

  const beam = new THREE.Mesh(
    pedestalBeamGeo,
    new THREE.MeshBasicMaterial({
      map: pedestalBeamTex,
      color: accentColor,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  beam.position.y = KING_PEDESTAL_HEIGHT + 1.175;
  beam.visible = gfxCfg.quality !== 'low';
  group.add(beam);

  scene.add(group);
  return { group, ring, accentRing, halo, beam };
}

function setPedestalAccent(ped, colorHex) {
  if (!ped || !colorHex) return;
  ped.accentRing.material.color.set(colorHex);
  ped.halo.material.color.set(colorHex);
  ped.beam.material.color.set(colorHex);
}

const heroPedestal = createHeroPedestal('#eab308', 1.0);
const podiumRing = heroPedestal.ring;

// Load battlefield King model (or most recently equipped themed King) with Idle animation
let kingMixer = null;
let kingRoot = null;
let kingBaseScaleY = 1;
let kingBaseY = KING_PEDESTAL_TOP_Y;
let kingFloats = false;
let loadedKingUrl = null;
let kingLoadToken = 0;
let activeKingInfo = DEFAULT_LOBBY_KING;
const gltfLoader = new GLTFLoader();

function updateHeroPedestalFxVisibility() {
  const showBeam = gfxCfg.quality !== 'low';
  heroPedestal.beam.visible = showBeam;
  heroPedestal.halo.visible = true;
  if (typeof partnerSlots !== 'undefined' && Array.isArray(partnerSlots)) {
    partnerSlots.forEach((s) => {
      if (s.pedestal) s.pedestal.beam.visible = showBeam && s.pedestal.group.visible;
    });
  }
}

function fitAndGroundLobbyKing(gltf, kingInfo, posX) {
  const model = gltf.scene;
  const weaponRe = /axe|guitar|knife|pistol|rifle|shotgun|smg|spear|bat|weapon|cutlass|sword|lute|staff|wand/i;

  // NEVER loop Attack / Death / HitReci / Jump / Run in the Lobby!
  // Only play a genuine calm Idle clip; if none exists (e.g. cube_king), hold upright neutral pose (Walk frame 0 or rest pose)!
  let mixer = null;
  const clips = gltf.animations || [];
  if (clips.length > 0) {
    const idle = clips.find((c) => /(^|\|)idle(\.\d+)?$/i.test(c.name || '')) ||
                 clips.find((c) => /idle|stand|breath/i.test(c.name || ''));
    if (idle) {
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(idle).play();
      mixer.update(0.016);
    } else if (kingInfo?.id === 'cube-king') {
      // Lower Obsidian Troll's T-pose arms straight down cleanly at his sides (matches cube_king_shop.png!)
      model.traverse((o) => {
        if (!o.isBone) return;
        if (o.name === 'ArmL' || o.name === 'Arm.L') o.rotateZ(-1.38);
        else if (o.name === 'ArmR' || o.name === 'Arm.R') o.rotateZ(1.38);
      });
    } else {
      const calm = clips.find((c) => /(^|\|)walk(\.\d+)?$/i.test(c.name || ''));
      if (calm) {
        const poseMixer = new THREE.AnimationMixer(model);
        const a = poseMixer.clipAction(calm);
        a.play();
        poseMixer.update(0.0);
      }
    }
  }

  model.scale.setScalar(1);
  model.updateMatrixWorld(true);
  // Measure body-only bounds FIRST (so tall swords/staves/axes never shrink the King down!)
  const rawBodyBox = new THREE.Box3();
  model.traverse((c) => {
    if (c.isMesh && !weaponRe.test(c.name || '')) rawBodyBox.expandByObject(c);
  });
  const rawFullBox = new THREE.Box3().setFromObject(model);
  const measureBox = rawBodyBox.isEmpty() ? rawFullBox : rawBodyBox;
  const rawSize = new THREE.Vector3();
  measureBox.getSize(rawSize);

  const targetH = kingInfo?.height || 1.64;
  const maxSpan = kingInfo?.maxSpan || 1.12;
  let scale = rawSize.y > 0.01 ? targetH / rawSize.y : 1;
  // Clamp horizontal footprint so bulky Kings (Mech, Troll) fit majestically on the pedestal!
  const scaledHoriz = Math.max(rawSize.x, rawSize.z) * scale;
  if (scaledHoriz > maxSpan && scaledHoriz > 0.01) {
    scale *= maxSpan / scaledHoriz;
  }
  model.scale.setScalar(scale);

  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  // Measure body-only bounds (ignoring protruding swords/axes/staves/weapons) so feet sit dead-flush on pedestal
  const bodyBox = new THREE.Box3();
  model.traverse((c) => {
    if (c.isMesh && !weaponRe.test(c.name || '')) {
      bodyBox.expandByObject(c);
    }
  });
  const fitBox = bodyBox.isEmpty() ? scaledBox : bodyBox;
  const center = new THREE.Vector3();
  fitBox.getCenter(center);

  const floats = Boolean(kingInfo?.floats);
  const baseY = (floats ? (KING_PEDESTAL_TOP_Y + 0.16) : (KING_PEDESTAL_TOP_Y - 0.006)) - fitBox.min.y;
  model.position.set(-center.x + posX, baseY, -center.z);

  const disableSelfShadow = isMobileDevice || kingInfo?.id === 'cube-king';
  model.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = !disableSelfShadow;
      c.receiveShadow = !disableSelfShadow;
      c.frustumCulled = false;
      if (c.material) {
        c.material.envMapIntensity = isMobileDevice ? 0.28 : 0.82;
        if (c.material.map) {
          c.material.map.anisotropy = isMobileDevice ? 2 : 8;
        }
      }
    }
  });

  return { model, mixer, scale, baseY, floats };
}

const lobbyLoadStart = Date.now();
function hideLobbyLoadingOverlay() {
  const ov = document.getElementById('lobbyLoadingOverlay');
  if (!ov || ov.dataset.hiding) return;
  ov.dataset.hiding = '1';
  const bar = document.getElementById('lobbyLoadingBar');
  const txt = document.getElementById('lobbyLoadingText');
  if (bar) bar.style.width = '100%';
  if (txt) txt.textContent = 'Command Lobby Ready!';
  const elapsed = Date.now() - lobbyLoadStart;
  const delay = Math.max(0, 320 - elapsed);
  setTimeout(() => {
    ov.style.opacity = '0';
    if (typeof tryLockLandscape === 'function') tryLockLandscape();
    setTimeout(() => ov.remove(), 420);
  }, delay);
}
setTimeout(() => {
  const bar = document.getElementById('lobbyLoadingBar');
  if (bar && bar.style.width !== '100%') bar.style.width = '78%';
}, 250);
// Safety unlock so slow networks still show the lit 3D stage + board instead of a stuck screen
setTimeout(hideLobbyLoadingOverlay, 4500);

let selectedSquadSize = Math.max(1, Math.min(3, Number(localStorage.getItem('soldierChessSquadSize') || 2)));
let kingBasePosX = 0;
let currentSquad = null;
let squadUnsub = null;
let squadQueueCancel = null;

function createPartnerSlot(color = '#38bdf8') {
  const pedestal = createHeroPedestal(color, 0.92);
  pedestal.group.position.set(0.88, BOARD_TILE_TOP_Y, 0);
  pedestal.group.visible = false;
  return { root: null, mixer: null, baseScaleY: 1, baseY: KING_PEDESTAL_TOP_Y, floats: false, url: null, loadToken: 0, posX: 0.88, ring: pedestal.ring, pedestal };
}
const partnerSlots = [createPartnerSlot('#38bdf8'), createPartnerSlot('#c084fc')];

function loadLobbyKingModel(forceFallback = false) {
  const prog = dedupeEquippedBySlot(syncLevelKingUnlocks(loadProgress()));
  const previewKingInfo = resolvePreviewKingInfo();
  const kingInfo = forceFallback
    ? DEFAULT_LOBBY_KING
    : (previewKingInfo || getEquippedKingInfo(prog.equippedItems || []));
  const targetUrl = kingInfo.url;
  activeKingInfo = kingInfo;

  // Always sync pedestal accent glow with the equipped King's theme immediately
  setPedestalAccent(heroPedestal, kingInfo.accent);

  if (loadedKingUrl === targetUrl && kingRoot) {
    kingPivot.position.x = kingBasePosX;
    hideLobbyLoadingOverlay();
    return;
  }
  loadedKingUrl = targetUrl;
  const myToken = ++kingLoadToken;

  gltfLoader.load(
    targetUrl,
    (gltf) => {
      if (myToken !== kingLoadToken) return; // Stale async load — ignore!
      // Always wipe ALL previous children from kingPivot so zero stale/overlapping models can ever linger!
      if (kingMixer) {
        kingMixer.stopAllAction();
        if (kingRoot) kingMixer.uncacheRoot(kingRoot);
        kingMixer = null;
      }
      while (kingPivot.children.length > 0) {
        kingPivot.remove(kingPivot.children[0]);
      }
      kingRoot = null;
      // Center at local X=0 inside kingPivot so the King spins dead-center with zero wobble!
      const fitted = fitAndGroundLobbyKing(gltf, kingInfo, 0);
      kingPivot.position.set(kingBasePosX, 0, 0);
      kingRotY = 0;
      kingTargetRotY = 0;
      kingPivot.rotation.y = 0;
      kingPivot.add(fitted.model);
      kingRoot = fitted.model;
      kingMixer = fitted.mixer;
      kingBaseScaleY = fitted.scale;
      kingBaseY = fitted.baseY;
      kingFloats = fitted.floats;
      requestLobbyShadowUpdate();
      // Safety guard: ensure no stray non-King mesh can ever block or box-in the hero at (0, y, 0)!
      const purgeStrayOriginBlockers = () => {
        const tmpBox = new THREE.Box3();
        const tmpCenter = new THREE.Vector3();
        const tmpSize = new THREE.Vector3();
        const found = [];
        const isInsideAllowed = (o) => {
          let p = o;
          while (p) {
            if (p === kingPivot || p === heroPedestal.group || p === ground || p === lobbyParticles) return true;
            if (lobbyThemePropsRoot.userData._ambientPts && p === lobbyThemePropsRoot.userData._ambientPts.points) return true;
            if (lobbyThemePropsRoot.userData._heroStage?.stageGrp && p === lobbyThemePropsRoot.userData._heroStage.stageGrp) return true;
            if (partnerSlots.some((s) => s.pedestal?.group === p || s.root === p)) return true;
            p = p.parent;
          }
          return false;
        };
        scene.traverse((o) => {
          if (!o.isMesh || !o.visible || isInsideAllowed(o)) return;
          tmpBox.setFromObject(o);
          if (!isFinite(tmpBox.min.y)) return;
          tmpBox.getCenter(tmpCenter);
          tmpBox.getSize(tmpSize);
          // Skip flat floor/board tiles (low height)
          if (tmpSize.y < 0.22) return;
          if (Math.abs(tmpCenter.x) < 0.75 && Math.abs(tmpCenter.z) < 0.75 && tmpBox.max.y > 0.25 && tmpBox.min.y < 1.8) {
            found.push({ name: o.name || '(unnamed)', cx: +tmpCenter.x.toFixed(2), cy: +tmpCenter.y.toFixed(2), cz: +tmpCenter.z.toFixed(2), sy: +tmpSize.y.toFixed(2) });
            o.visible = false;
          }
        });
        if (found.length > 0) console.warn('[LOBBY_ORIGIN_FIX] Hid stray mesh(es) blocking hero:', found);
        window.__lobbyHeroDebug = {
          kingId: kingInfo.id,
          kingUrl: targetUrl,
          kingPivotChildren: kingPivot.children.length,
          hidStray: found
        };
      };
      purgeStrayOriginBlockers();
      setTimeout(purgeStrayOriginBlockers, 1200);
      setTimeout(purgeStrayOriginBlockers, 3000);
      hideLobbyLoadingOverlay();
    },
    undefined,
    () => {
      if (myToken !== kingLoadToken) return;
      if (!forceFallback && targetUrl !== DEFAULT_LOBBY_KING.url) {
        loadedKingUrl = null;
        loadLobbyKingModel(true);
        return;
      }
      hideLobbyLoadingOverlay();
    }
  );
}
loadLobbyKingModel();

function loadSlotKingModel(slot, partnerMeta, posX, plateEl) {
  if (!partnerMeta) {
    slot.loadToken++;
    if (slot.root) {
      if (slot.mixer) {
        slot.mixer.stopAllAction();
        slot.mixer.uncacheRoot(slot.root);
        slot.mixer = null;
      }
      scene.remove(slot.root);
      slot.root = null;
      slot.url = null;
    }
    slot.pedestal.group.visible = false;
    slot.pedestal.beam.visible = false;
    if (plateEl) plateEl.classList.add('hidden');
    return;
  }
  const prevX = slot.posX;
  slot.posX = posX;
  slot.pedestal.group.visible = true;
  slot.pedestal.group.position.x = posX;
  slot.pedestal.beam.visible = gfxCfg.quality !== 'low';
  if (slot.root && prevX !== posX) {
    slot.root.position.x += (posX - prevX);
  }
  if (plateEl) {
    plateEl.textContent = `🤝 ${partnerMeta.name || 'Partner'} • ${(partnerMeta.rank || 'Recruit').replace(/^\S+\s*/, '')}`;
    plateEl.classList.remove('hidden');
  }
  const kingInfo = getEquippedKingInfo(partnerMeta.equippedItems || []);
  const targetUrl = kingInfo.url;
  setPedestalAccent(slot.pedestal, kingInfo.accent);
  if (slot.url === targetUrl && slot.root) return;
  slot.url = targetUrl;
  const myToken = ++slot.loadToken;

  gltfLoader.load(
    targetUrl,
    (gltf) => {
      if (myToken !== slot.loadToken) return;
      if (slot.root) {
        if (slot.mixer) {
          slot.mixer.stopAllAction();
          slot.mixer.uncacheRoot(slot.root);
          slot.mixer = null;
        }
        scene.remove(slot.root);
        slot.root = null;
      }
      const fitted = fitAndGroundLobbyKing(gltf, kingInfo, slot.posX);
      scene.add(fitted.model);
      slot.root = fitted.model;
      slot.mixer = fitted.mixer;
      slot.baseScaleY = fitted.scale;
      slot.baseY = fitted.baseY;
      slot.floats = fitted.floats;
      requestLobbyShadowUpdate();
    },
    undefined,
    () => {
      if (myToken !== slot.loadToken || targetUrl === DEFAULT_LOBBY_KING.url) return;
      slot.url = DEFAULT_LOBBY_KING.url;
      gltfLoader.load(DEFAULT_LOBBY_KING.url, (gltf) => {
        if (myToken !== slot.loadToken) return;
        const fitted = fitAndGroundLobbyKing(gltf, DEFAULT_LOBBY_KING, slot.posX);
        scene.add(fitted.model);
        slot.root = fitted.model;
        slot.mixer = fitted.mixer;
        slot.baseScaleY = fitted.scale;
        slot.baseY = fitted.baseY;
        slot.floats = fitted.floats;
      });
    }
  );
}

function updateLobbySquadKings(partnerMetas = []) {
  const list = (Array.isArray(partnerMetas) ? partnerMetas : []).filter(Boolean).slice(0, 2);
  const plate1 = document.getElementById('partnerNamePlate');
  const plate2 = document.getElementById('partner2NamePlate');

  const prevX = kingBasePosX;
  if (list.length === 0) {
    kingBasePosX = 0;
    loadSlotKingModel(partnerSlots[0], null, 0.88, plate1);
    loadSlotKingModel(partnerSlots[1], null, 1.42, plate2);
  } else if (list.length === 1) {
    kingBasePosX = -0.88;
    loadSlotKingModel(partnerSlots[0], list[0], 0.88, plate1);
    loadSlotKingModel(partnerSlots[1], null, 1.42, plate2);
  } else {
    // 3v3 Trio formation: Partner 1 left, You center, Partner 2 right
    kingBasePosX = 0;
    loadSlotKingModel(partnerSlots[0], list[0], -1.42, plate1);
    loadSlotKingModel(partnerSlots[1], list[1], 1.42, plate2);
  }
  heroPedestal.group.position.x = kingBasePosX;
  kingPivot.position.x = kingBasePosX;
  // Slightly widen camera when 3 Kings stand together so none clip on mobile landscape
  if (list.length >= 2 && camera.position.z < 5.2) {
    camera.position.z = 5.4;
  }
}

const BLOCKING_MODAL_IDS = [
  'cardsModal',
  'dailyLoginModal',
  'missionsModal',
  'shopModal',
  'profileModal',
  'analysisModal',
  'inspectProfileModal',
  'lobbyStageModal',
  'invitationsModal',
  'addFriendModal',
  'giftModal',
  'searchPlayerModal',
  'lobbySettingsModal',
  'modeModal',
  'rewardUnlockModal',
  'matchmakingModal',
  'usernameSetupModal'
];
let lobbyModalCheckTs = 0;
let lobbyModalOpenCache = false;
function isBlockingModalOpen() {
  const now = performance.now();
  if (now - lobbyModalCheckTs < 120) return lobbyModalOpenCache;
  lobbyModalCheckTs = now;
  lobbyModalOpenCache = BLOCKING_MODAL_IDS.some((id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
  return lobbyModalOpenCache;
}
function invalidateModalPauseCache() {
  lobbyModalCheckTs = 0;
}

let lobbyIdleAccumDt = 0;
const clock = new THREE.Clock();
function animate3D() {
  requestAnimationFrame(animate3D);
  if (document.hidden || isBlockingModalOpen()) return;
  const rawDt = Math.min(0.05, clock.getDelta());
  const isInteracting = (performance.now() - lastLobbyInteractAt) < 1200;
  let dt = rawDt;
  if (gfxCfg.idleThrottleMs > 0 && !isInteracting) {
    lobbyIdleAccumDt += rawDt * 1000;
    if (lobbyIdleAccumDt < gfxCfg.idleThrottleMs) return;
    dt = Math.min(0.05, lobbyIdleAccumDt / 1000);
    lobbyIdleAccumDt = 0;
  } else {
    lobbyIdleAccumDt = 0;
  }
  const t = clock.elapsedTime;
  if (kingMixer) {
    if (!gfxCfg.freezeIdleMixers) kingMixer.update(dt);
  } else if (kingRoot && gfxCfg.quality !== 'low') {
    kingRoot.scale.y = kingBaseScaleY * (1 + Math.sin(t * 2.2) * 0.012);
  }
  if (kingRoot && kingFloats) {
    kingRoot.position.y = kingBaseY + Math.sin(t * 2.1) * 0.07;
  }
  // Smooth damped drag-to-spin on ONLY the King (background stays rock-steady from front!)
  if (Math.abs(kingTargetRotY - kingRotY) > 0.0005) {
    kingRotY += (kingTargetRotY - kingRotY) * Math.min(1, dt * 12);
    kingPivot.rotation.y = kingRotY;
  }
  partnerSlots.forEach((slot, i) => {
    if (slot.mixer) {
      if (!gfxCfg.freezeIdleMixers) slot.mixer.update(dt);
    } else if (slot.root && gfxCfg.quality !== 'low') {
      slot.root.scale.y = slot.baseScaleY * (1 + Math.sin(t * 2.2 + (i + 1) * 1.1) * 0.012);
    }
    if (slot.root && slot.floats) {
      slot.root.position.y = slot.baseY + Math.sin(t * 2.1 + (i + 1) * 1.3) * 0.07;
    }
    if (slot.pedestal.group.visible) {
      slot.ring.scale.setScalar(1 + Math.sin(t * 3.0 + (i + 1) * 0.9) * 0.02);
    }
  });
  podiumRing.scale.setScalar(1 + Math.sin(t * 3.0) * 0.02);
  if (gfxCfg.quality !== 'low') {
    heroPedestal.halo.material.opacity = 0.44 + Math.sin(t * 2.2) * 0.1;
  }
  if (lobbyThemePropsRoot.userData._ambientPts && gfxCfg.quality !== 'low') {
    lobbyThemePropsRoot.userData._ambientPts.update(dt, t);
  }
  if (lobbyDecorAnimated.length > 0 && gfxCfg.quality !== 'low') {
    for (let i = 0; i < lobbyDecorAnimated.length; i++) {
      const a = lobbyDecorAnimated[i];
      if (a.kind === 'float') {
        a.obj.position.y = a.baseY + Math.sin(t * 1.9 + a.phase) * 0.14;
        a.obj.rotation.y = t * 0.8 + a.phase;
      } else if (a.kind === 'flame') {
        const sc = 0.88 + Math.sin(t * 9.5 + a.phase) * 0.14;
        a.obj.scale.set(1, sc, 1);
        a.obj.position.y = a.baseY + (sc - 1) * 0.35;
      } else if (a.kind === 'flag') {
        a.obj.rotation.y = Math.sin(t * 2.4 + a.phase) * 0.14;
      } else if (a.kind === 'pulse') {
        a.obj.scale.setScalar(0.92 + Math.sin(t * 3.2 + a.phase) * 0.14);
      }
    }
  }
  if (lobbyParticles.visible) {
    const arr = particleGeo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i * 3 + 1] += dt * 0.32;
      if (arr[i * 3 + 1] > 6.4) arr[i * 3 + 1] = -0.2;
    }
    particleGeo.attributes.position.needsUpdate = true;
  }
  renderer.render(scene, camera);
}
// Instant non-black clear (0.1ms) instead of blocking shader compile before GLBs start loading
try {
  renderer.clear(true, true, true);
} catch (_) {}
animate3D();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    clock.getDelta();
    markLobbyActive();
  }
});

let lastMobileLandscape = isMobileLandscape();
function handleLobbyViewportChange() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const nowMobile = isMobileLandscape();
  const preset = getLobbyCameraPreset();
  camera.fov = preset.fov;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;
  if (nowMobile !== lastMobileLandscape) {
    lastMobileLandscape = nowMobile;
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    if (!nowMobile && typeof setFriendsDrawerOpen === 'function') {
      setFriendsDrawerOpen(false);
    }
  }
  gfxCfg = getGraphicsConfig(currentGfxQuality);
  renderer.setPixelRatio(gfxCfg.pixelRatio);
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleLobbyViewportChange);
window.addEventListener('orientationchange', () => setTimeout(handleLobbyViewportChange, 120));

// ==================== 2. FREE-FIRE LOBBY HUD & MODALS ====================
const DEFAULT_FRIENDS = [];

const SHOP_ITEMS = [
  // Iron Strike Spec-Ops (Tactical)
  { id: 'board-tactical',       role: 'BOARD',  name: 'Iron Strike Arena',    img: 'assets/shop/tactical_board.png',  title: 'Iron Strike Arena (Board)',      desc: 'City skyline, fortified streets & urban warzone battlefield.', cost: 30000 },
  { id: 'skin-pawn-adventurer', role: 'PAWN',   name: 'Trailblazer Recon',    img: 'assets/shop/pawn_adventurer.png', title: 'Trailblazer Recon (Pawn)',       desc: 'Tactical Pawn • Pistol • Idle, Walk, Shoot & Death anims.', cost: 4500 },
  { id: 'skin-king-royal',      role: 'KING',   name: 'Aegis Sovereign',      img: 'assets/shop/king_royal.png',      title: 'Aegis Sovereign (King)',         desc: 'Armored King • Pistol • Free at Player Lv.4!', cost: 0, unlockLevel: 4 },
  { id: 'skin-queen-suit',      role: 'QUEEN',  name: 'Viper Suit',           img: 'assets/shop/queen_suit.png',      title: 'Viper Suit (Queen)',             desc: 'Spec-Ops Queen • Rifle • Full tactical combat animations.', cost: 4500 },
  { id: 'skin-rook-swat',       role: 'ROOK',   name: 'Bulwark SWAT',         img: 'assets/shop/rook_swat.png',       title: 'Bulwark SWAT (Rook)',            desc: 'Heavy Rook • Rocket Launcher • Armored breach unit.', cost: 4500 },
  { id: 'skin-bishop-space',    role: 'BISHOP', name: 'Optic Nova',           img: 'assets/shop/bishop_space.png',    title: 'Optic Nova (Bishop)',            desc: 'Long-range Bishop • Sniper Rifle • Precision eliminations.', cost: 4500 },
  { id: 'skin-knight-horse',    role: 'KNIGHT', name: 'Stallion Ghost',       img: 'assets/shop/knight_horse.png',    title: 'Stallion Ghost (Knight)',        desc: 'Strike Knight • SMG • Rapid flank & burst fire.', cost: 4500 },

  // Blacktide Raiders (Pirate)
  { id: 'board-pirate',      category: 'pirate', role: 'BOARD',  name: 'Blacktide Cove',     img: 'assets/shop/pirate_board.png',  title: 'Blacktide Cove (Board)',        desc: 'Galleon ships, palm shores, cannons & sunken gold chests.', cost: 55000 },
  { id: 'pirate-king',       category: 'pirate', role: 'KING',   name: 'Captain Barbarossa', img: 'assets/shop/pirate_king.png',   title: 'Captain Barbarossa (King)',     desc: 'Corsair King • Hook Strike • Free at Player Lv.13!', cost: 0, unlockLevel: 13 },
  { id: 'pirate-queen',      category: 'pirate', role: 'QUEEN',  name: 'Corsair Anne',       img: 'assets/shop/pirate_queen.png',  title: 'Corsair Anne (Queen)',          desc: 'Raider Queen • Cutlass sword slash combo.', cost: 8000 },
  { id: 'pirate-rook',       category: 'pirate', role: 'ROOK',   name: 'Jaws Leviathan',     img: 'assets/shop/pirate_rook.png',   title: 'Jaws Leviathan (Rook)',         desc: 'Heavy Rook • Brutal shark bite & devour.', cost: 8000 },
  { id: 'pirate-bishop',     category: 'pirate', role: 'BISHOP', name: 'Grim Bones',         img: 'assets/shop/pirate_bishop.png', title: 'Grim Bones (Bishop)',           desc: 'Cursed Bishop • Undead pirate blade lunge.', cost: 8000 },
  { id: 'pirate-knight',     category: 'pirate', role: 'KNIGHT', name: 'Chord Henry',        img: 'assets/shop/pirate_knight.png', title: 'Chord Henry (Knight)',          desc: 'Brawler Knight • Hurls spinning war lute.', cost: 8000 },
  { id: 'pirate-pawn',       category: 'pirate', role: 'PAWN',   name: 'Hollow Deckhand',    img: 'assets/shop/pirate_pawn.png',   title: 'Hollow Deckhand (Pawn)',        desc: 'Skeleton Pawn • Relentless cutlass rush.', cost: 8000 },

  // Deadzone Outbreak (Zombie)
  { id: 'board-zombie',      category: 'zombie', role: 'BOARD',  name: 'Deadzone Highway',   img: 'assets/shop/zombie_board.png',  title: 'Deadzone Highway (Board)',      desc: 'Wrecked trucks, cargo containers, water tower & barricades.', cost: 115000 },
  { id: 'zombie-pawn',       category: 'zombie', role: 'PAWN',   name: 'Scrap Pug',          img: 'assets/shop/zombie_pawn.png',   title: 'Scrap Pug (Pawn)',              desc: 'Survivor Pawn • Fast jaw/collar lunge.', cost: 17000 },
  { id: 'zombie-knight',     category: 'zombie', role: 'KNIGHT', name: 'Fang Shepherd',      img: 'assets/shop/zombie_knight.png', title: 'Fang Shepherd (Knight)',        desc: 'Hound Knight • Vaulting L-jump + spear slam.', cost: 17000 },
  { id: 'zombie-bishop',     category: 'zombie', role: 'BISHOP', name: 'Reaper Sam',         img: 'assets/shop/zombie_bishop.png', title: 'Reaper Sam (Bishop)',           desc: 'Scout Bishop • Diagonal dash + blade slash.', cost: 17000 },
  { id: 'zombie-rook',       category: 'zombie', role: 'ROOK',   name: 'Ripper Shaun',       img: 'assets/shop/zombie_rook.png',   title: 'Ripper Shaun (Rook)',           desc: 'Brute Rook • Saw-bat overhead cleave.', cost: 17000 },
  { id: 'zombie-queen',      category: 'zombie', role: 'QUEEN',  name: 'Riff Lis',           img: 'assets/shop/zombie_queen.png',  title: 'Riff Lis (Queen)',              desc: 'Rocker Queen • Spin-up guitar shockwave slam.', cost: 17000 },
  { id: 'zombie-king',       category: 'zombie', role: 'KING',   name: 'Warden Matt',        img: 'assets/shop/zombie_king.png',   title: 'Warden Matt (King)',            desc: 'Outbreak King • Heavy sidearm • Free at Player Lv.48!', cost: 0, unlockLevel: 48 },

  // Starforge Orbital (Space)
  { id: 'board-space',       category: 'space',  role: 'BOARD',  name: 'Starforge Outpost',  img: 'assets/shop/space_board.png',   title: 'Starforge Outpost (Board)',     desc: 'Starships, lunar rover, bio-dome & ringed planet skyline.', cost: 42000 },
  { id: 'space-pawn',        category: 'space',  role: 'PAWN',   name: 'Spark Drone',        img: 'assets/shop/space_pawn.png',    title: 'Spark Drone (Pawn)',            desc: 'Orbital Pawn • Arc-nip low rush & shock-tap.', cost: 6000 },
  { id: 'space-knight',      category: 'space',  role: 'KNIGHT', name: 'Orbit Finn',         img: 'assets/shop/space_knight.png',  title: 'Orbit Finn (Knight)',           desc: 'Astro Knight • Thruster leap + pulse shockwave.', cost: 6000 },
  { id: 'space-bishop',      category: 'space',  role: 'BISHOP', name: 'Valkyrie Rae',       img: 'assets/shop/space_bishop.png',  title: 'Valkyrie Rae (Bishop)',         desc: 'Recon Bishop • Rail-lance precision beam.', cost: 6000 },
  { id: 'space-rook',        category: 'space',  role: 'ROOK',   name: 'Astra Barbara',      img: 'assets/shop/space_queen.png',   title: 'Astra Barbara (Rook)',          desc: 'Command Rook • Nova burst energy volley.', cost: 6000 },
  { id: 'space-queen',       category: 'space',  role: 'QUEEN',  name: 'Titan Flamingo',     img: 'assets/shop/space_rook.png',    title: 'Titan Flamingo (Queen)',        desc: 'Mech Queen • Armored charge & ground pound.', cost: 6000 },
  { id: 'space-king',        category: 'space',  role: 'KING',   name: 'Hyperion Mech',      img: 'assets/shop/space_king.png',    title: 'Hyperion Mech (King)',          desc: 'Orbital King • Titan chassis • Free at Player Lv.8!', cost: 0, unlockLevel: 8 },

  // Aetherguard Heroes (RPG)
  { id: 'board-rpg',         category: 'rpg',    role: 'BOARD',  name: 'Aetherguard Keep',   img: 'assets/shop/rpg_board.png',     title: 'Aetherguard Keep (Board)',      desc: 'Castle barracks, archery range, temple & golden mine.', cost: 180000 },
  { id: 'rpg-pawn',          category: 'rpg',    role: 'PAWN',   name: 'Shadow Rogue',       img: 'assets/shop/rpg_pawn.png',      title: 'Shadow Rogue (Pawn)',           desc: 'Stealth Pawn • Swift lunge & twin dagger stab.', cost: 26000 },
  { id: 'rpg-knight',        category: 'rpg',    role: 'KNIGHT', name: 'Hawk Ranger',        img: 'assets/shop/rpg_knight.png',    title: 'Hawk Ranger (Knight)',          desc: 'Marksman Knight • Vaulting leap + bow snipe.', cost: 26000 },
  { id: 'rpg-bishop',        category: 'rpg',    role: 'BISHOP', name: 'Sunburst Cleric',    img: 'assets/shop/rpg_bishop.png',    title: 'Sunburst Cleric (Bishop)',      desc: 'Mystic Bishop • Radiant staff shockwave.', cost: 26000 },
  { id: 'rpg-rook',          category: 'rpg',    role: 'ROOK',   name: 'Greatsword Titan',   img: 'assets/shop/rpg_rook.png',      title: 'Greatsword Titan (Rook)',       desc: 'Vanguard Rook • Heavy overhead cleave.', cost: 26000 },
  { id: 'rpg-queen',         category: 'rpg',    role: 'QUEEN',  name: 'Tempest Monk',       img: 'assets/shop/rpg_queen.png',     title: 'Tempest Monk (Queen)',          desc: 'Striker Queen • Spinning martial flurry.', cost: 26000 },
  { id: 'rpg-king',          category: 'rpg',    role: 'KING',   name: 'Archon Sage',        img: 'assets/shop/rpg_king.png',      title: 'Archon Sage (King)',            desc: 'Arcane King • Free at Player Lv.83!', cost: 0, unlockLevel: 83 },

  // Ironkeep Legends (Adventurers)
  { id: 'board-adv',         category: 'adv',    role: 'BOARD',  name: 'Ironkeep Citadel',   img: 'assets/shop/adv_board.png',     title: 'Ironkeep Citadel (Board)',      desc: 'Stone arches, horse statues, campfires & loot chests.', cost: 145000 },
  { id: 'adv-pawn',          category: 'adv',    role: 'PAWN',   name: 'Longbow Scout',      img: 'assets/shop/adv_pawn.png',      title: 'Longbow Scout (Pawn)',          desc: 'Archer Pawn • Quick-draw wooden bow shot.', cost: 21000 },
  { id: 'adv-knight',        category: 'adv',    role: 'KNIGHT', name: 'Bolt Stalker',       img: 'assets/shop/adv_knight.png',    title: 'Bolt Stalker (Knight)',         desc: 'Crossbow Knight • Agile L-jump + bolt snap.', cost: 21000 },
  { id: 'adv-bishop',        category: 'adv',    role: 'BISHOP', name: 'Sylvan Warden',      img: 'assets/shop/adv_bishop.png',    title: 'Sylvan Warden (Bishop)',        desc: 'Druid Bishop • Nature staff shockwave.', cost: 21000 },
  { id: 'adv-rook',          category: 'adv',    role: 'ROOK',   name: 'Bastion Paladin',    img: 'assets/shop/adv_rook.png',      title: 'Bastion Paladin (Rook)',        desc: 'Shield Rook • Steel sword & tower bash.', cost: 21000 },
  { id: 'adv-queen',         category: 'adv',    role: 'QUEEN',  name: 'Hex Enchantress',    img: 'assets/shop/adv_queen.png',     title: 'Hex Enchantress (Queen)',       desc: 'Spell Queen • Wand & grimoire arcane barrage.', cost: 21000 },
  { id: 'adv-king',          category: 'adv',    role: 'KING',   name: 'Ironfang Warlord',   img: 'assets/shop/adv_king.png',      title: 'Ironfang Warlord (King)',       desc: 'Citadel King • Battle axe • Free at Player Lv.63!', cost: 0, unlockLevel: 63 },

  // Prism Voxel Realm (Cube)
  { id: 'board-cube',        category: 'cube',   role: 'BOARD',  name: 'Prism Voxel Valley', img: 'assets/shop/cube_board.png',    title: 'Prism Voxel Valley (Board)',    desc: 'Voxel groves, giant crystals, minecart & golden chest.', cost: 72000 },
  { id: 'cube-pawn',         category: 'cube',   role: 'PAWN',   name: 'Crypt Miner',        img: 'assets/shop/cube_pawn.png',     title: 'Crypt Miner (Pawn)',            desc: 'Voxel Pawn • Diamond shovel quick rush.', cost: 10500 },
  { id: 'cube-knight',       category: 'cube',   role: 'KNIGHT', name: 'Ember Imp',          img: 'assets/shop/cube_knight.png',   title: 'Ember Imp (Knight)',            desc: 'Demon Knight • Gold pickaxe leap slam.', cost: 10500 },
  { id: 'cube-bishop',       category: 'cube',   role: 'BISHOP', name: 'Prism Weaver',       img: 'assets/shop/cube_bishop.png',   title: 'Prism Weaver (Bishop)',         desc: 'Crystal Bishop • Arcane prism diagonal blast.', cost: 10500 },
  { id: 'cube-rook',         category: 'cube',   role: 'ROOK',   name: 'Frost Yeti',         img: 'assets/shop/cube_rook.png',     title: 'Frost Yeti (Rook)',             desc: 'Glacier Rook • Diamond axe frost cleave.', cost: 10500 },
  { id: 'cube-queen',        category: 'cube',   role: 'QUEEN',  name: 'Voxel Blade',        img: 'assets/shop/cube_queen.png',    title: 'Voxel Blade (Queen)',           desc: 'Hero Queen • Diamond sword & key flurry.', cost: 10500 },
  { id: 'cube-king',         category: 'cube',   role: 'KING',   name: 'Obsidian Troll',     img: 'assets/shop/cube_king.png',     title: 'Obsidian Troll (King)',         desc: 'Voxel King • Giant smash • Free at Player Lv.23!', cost: 0, unlockLevel: 23 },

  // Brickforge Kingdom (Blocky)
  { id: 'board-blocky',      category: 'blocky', role: 'BOARD',  name: 'Brickforge Fort',    img: 'assets/shop/blocky_board.png',  title: 'Brickforge Fort (Board)',       desc: 'Brick towers, gatehouse, bridge, well & practice targets.', cost: 92000 },
  { id: 'blocky-pawn',       category: 'blocky', role: 'PAWN',   name: 'Block Vanguard',     img: 'assets/shop/blocky_pawn.png',   title: 'Block Vanguard (Pawn)',         desc: 'Brick Pawn • Quick dash + knockback punch.', cost: 13500 },
  { id: 'blocky-knight',     category: 'blocky', role: 'KNIGHT', name: 'Pegleg Blade',       img: 'assets/shop/blocky_knight.png', title: 'Pegleg Blade (Knight)',         desc: 'Pirate Knight • L-jump + cutlass slash.', cost: 13500 },
  { id: 'blocky-bishop',     category: 'blocky', role: 'BISHOP', name: 'Glyph Sage',         img: 'assets/shop/blocky_bishop.png', title: 'Glyph Sage (Bishop)',           desc: 'Mage Bishop • Diagonal dash + wand bolt.', cost: 13500 },
  { id: 'blocky-rook',       category: 'blocky', role: 'ROOK',   name: 'Star Hopper',        img: 'assets/shop/blocky_king.png',   title: 'Star Hopper (Rook)',            desc: 'Astro Rook • Jetpack slam + shockwave.', cost: 13500 },
  { id: 'blocky-queen',      category: 'blocky', role: 'QUEEN',  name: 'Crown Aurora',       img: 'assets/shop/blocky_queen.png',  title: 'Crown Aurora (Queen)',          desc: 'Royal Queen • Spin cast + sparkle volley.', cost: 13500 },
  { id: 'blocky-king',       category: 'blocky', role: 'KING',   name: 'Valor Knight',       img: 'assets/shop/blocky_rook.png',   title: 'Valor Knight (King)',           desc: 'Citadel King • Armored sword • Free at Player Lv.33!', cost: 0, unlockLevel: 33 },

  // Bloodmoon Arcane (Wizards)
  { id: 'board-wiz',         category: 'wiz',    role: 'BOARD',  name: 'Bloodmoon Citadel',  img: 'assets/shop/wiz_board.png',     title: 'Bloodmoon Citadel (Board)',     desc: 'Gothic manors, clock towers, cemetery & glowing lanterns.', cost: 220000 },
  { id: 'wiz-pawn',          category: 'wiz',    role: 'PAWN',   name: 'Thornbound Druid',   img: 'assets/shop/wiz_pawn.png',      title: 'Thornbound Druid (Pawn)',       desc: 'Nature Pawn • Swift vine root-snap strike.', cost: 32000 },
  { id: 'wiz-knight',        category: 'wiz',    role: 'KNIGHT', name: 'Void Umbra',         img: 'assets/shop/wiz_king.png',      title: 'Void Umbra (Knight)',           desc: 'Shadow Knight • L-jump + void shockwave.', cost: 32000 },
  { id: 'wiz-bishop',        category: 'wiz',    role: 'BISHOP', name: 'Tempest Zephyr',     img: 'assets/shop/wiz_bishop.png',    title: 'Tempest Zephyr (Bishop)',       desc: 'Air Bishop • Diagonal wind-gale beam.', cost: 32000 },
  { id: 'wiz-rook',          category: 'wiz',    role: 'ROOK',   name: 'Solaris Sentinel',   img: 'assets/shop/wiz_rook.png',      title: 'Solaris Sentinel (Rook)',       desc: 'Light Rook • Solar pillar charge & slam.', cost: 32000 },
  { id: 'wiz-queen',         category: 'wiz',    role: 'QUEEN',  name: 'Pyromancer Ignis',   img: 'assets/shop/wiz_knight.png',    title: 'Pyromancer Ignis (Queen)',      desc: 'Fire Queen • Spin cast + fireball volley.', cost: 32000 },
  { id: 'wiz-king',          category: 'wiz',    role: 'KING',   name: 'Bloodmoon Archmage', img: 'assets/shop/wiz_queen.png',     title: 'Bloodmoon Archmage (King)',     desc: 'Supreme King • Arcane storm • Free at Player Lv.103!', cost: 0, unlockLevel: 103 }
];

let selectedShopItemId = 'skin-pawn-adventurer';
const storePreview = new StorePreview3D(
  document.getElementById('shopPreviewStage'),
  document.getElementById('shopPreviewLoading')
);
const ROLE_ICONS = {
  KING: '👑', QUEEN: '♛', ROOK: '♜', BISHOP: '♝', KNIGHT: '♞', PAWN: '♟', BOARD: '🗺️', COINS: '🪙'
};

let activeShopCategory = 'tactical';

let selectedMode = 'ai';

const lobbyAvatarImg = document.getElementById('lobbyAvatarImg');
const lobbyPlayerName = document.getElementById('lobbyPlayerName');
const lobbyLvlTag = document.getElementById('lobbyLvlTag');
const lobbyRankSub = document.getElementById('lobbyRankSub');
const lobbyCoinCount = document.getElementById('lobbyCoinCount');
const kingNamePlate = document.getElementById('kingNamePlate');
const recruitTicker = document.getElementById('recruitTicker');

const modePillIcon = document.getElementById('modePillIcon');
const modePillTitle = document.getElementById('modePillTitle');
const modePillSub = document.getElementById('modePillSub');
const deployPlayBtn = document.getElementById('deployPlayBtn');

const modeModal = document.getElementById('modeModal');
const onlineBox = document.getElementById('onlineBox');
const onlineStatusMsg = document.getElementById('onlineStatusMsg');

const profileModal = document.getElementById('profileModal');
const shopModal = document.getElementById('shopModal');
const addFriendModal = document.getElementById('addFriendModal');
const invitationsModal = document.getElementById('invitationsModal');

const DEFAULT_INVITES = {
  incoming: [],
  sent: []
};
let activeReqTab = 'friends';
const liveMatchInvites = []; // { key, kind: 'online'|'squad'|'team', data }

function isFriendInviteItem(item) {
  if (!item) return false;
  if (item.kind === 'friend') return true;
  if (item.kind === 'match') return false;
  return /friend|add/i.test(String(item.type || ''));
}

function upsertLiveMatchInvite(kind, data) {
  if (!data || !data.id) return;
  const key = `${kind}:${data.id}`;
  const idx = liveMatchInvites.findIndex((x) => x.key === key);
  const entry = { key, kind, data };
  if (idx >= 0) liveMatchInvites[idx] = entry;
  else liveMatchInvites.unshift(entry);
  updateInviteBadge();
  if (invitationsModal && !invitationsModal.classList.contains('hidden')) {
    renderInvitationsModal();
  }
}

function removeLiveMatchInvite(kind, id) {
  const key = `${kind}:${id}`;
  const idx = liveMatchInvites.findIndex((x) => x.key === key);
  if (idx >= 0) liveMatchInvites.splice(idx, 1);
  updateInviteBadge();
  if (invitationsModal && !invitationsModal.classList.contains('hidden')) {
    renderInvitationsModal();
  }
}

function setReqTab(tab) {
  activeReqTab = tab === 'matches' ? 'matches' : 'friends';
  document.querySelectorAll('#reqSectionTabs [data-req-tab]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-req-tab') === activeReqTab);
  });
  document.getElementById('reqTabFriends')?.classList.toggle('hidden', activeReqTab !== 'friends');
  document.getElementById('reqTabMatches')?.classList.toggle('hidden', activeReqTab !== 'matches');
}

function loadInvites() {
  try {
    const raw = JSON.parse(localStorage.getItem('soldierChessInvites_v1') || 'null');
    if (raw && Array.isArray(raw.incoming) && Array.isArray(raw.sent)) return raw;
  } catch (_) {}
  return JSON.parse(JSON.stringify(DEFAULT_INVITES));
}

function saveInvites(inv) {
  localStorage.setItem('soldierChessInvites_v1', JSON.stringify(inv));
}

function updateInviteBadge() {
  const inv = loadInvites();
  const totalIncoming = inv.incoming.length + liveMatchInvites.length;
  const lbl = document.getElementById('inviteRailLabel');
  if (lbl) lbl.textContent = totalIncoming ? `Req (${totalIncoming})` : 'Requests';
}

function renderInvitationsModal() {
  const inv = loadInvites();
  const inFriendItems = inv.incoming.filter(isFriendInviteItem);
  const inMatchLocalItems = inv.incoming.filter((it) => !isFriendInviteItem(it));
  const sentFriendItems = inv.sent.filter(isFriendInviteItem);
  const sentMatchItems = inv.sent.filter((it) => !isFriendInviteItem(it));

  const friendBtn = document.getElementById('reqTabBtnFriends');
  const matchBtn = document.getElementById('reqTabBtnMatches');
  const matchInCount = liveMatchInvites.length + inMatchLocalItems.length;
  if (friendBtn) friendBtn.textContent = `🤝 Friend Requests (${inFriendItems.length})`;
  if (matchBtn) matchBtn.textContent = `⚔️ Match Invitations (${matchInCount})`;
  setReqTab(activeReqTab);

  const inFriendEl = document.getElementById('incomingFriendReqList');
  const sentFriendEl = document.getElementById('sentFriendReqList');
  const inMatchEl = document.getElementById('incomingMatchInvList');
  const sentMatchEl = document.getElementById('sentMatchInvList');

  if (inFriendEl) {
    inFriendEl.innerHTML = inFriendItems.length
      ? inFriendItems.map((item) => `
          <div class="history-item" style="align-items:center; gap:8px;">
            <div>
              <strong>${item.name}</strong> (${item.email})<br/>
              <small style="color:#94a3b8;">${item.type || 'Friend Request'}</small>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="lobby-btn" data-accept-local="${item.id}">Accept</button>
              <button class="close-btn" data-decline-local="${item.id}">✕</button>
            </div>
          </div>
        `).join('')
      : '<div class="history-item"><span>No incoming friend requests.</span></div>';
  }

  if (sentFriendEl) {
    sentFriendEl.innerHTML = sentFriendItems.length
      ? sentFriendItems.map((item) => `
          <div class="history-item">
            <span>🤝 ${item.email}</span>
            <strong style="color:#fde047;">Pending</strong>
          </div>
        `).join('')
      : '<div class="history-item"><span>No sent friend requests.</span></div>';
  }

  if (inMatchEl) {
    const liveHtml = liveMatchInvites.map((entry) => {
      const d = entry.data || {};
      const label = entry.kind === 'online'
        ? 'Online 1v1 Match'
        : entry.kind === 'squad'
          ? `${Number(d.teamSize) || 2}v${Number(d.teamSize) || 2} Squad Join`
          : `${Number(d.teamSize) || 2}v${Number(d.teamSize) || 2} Adventure Challenge`;
      const who = entry.kind === 'team' ? (d.fromSquadName || d.fromName || 'Squad') : (d.fromName || 'Player');
      return `
        <div class="history-item" style="align-items:center; gap:8px;">
          <div>
            <strong>${who}</strong><br/>
            <small style="color:#93c5fd;">⚔️ ${label}</small>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="lobby-btn" data-accept-live="${entry.key}">Accept</button>
            <button class="close-btn" data-decline-live="${entry.key}">✕</button>
          </div>
        </div>
      `;
    }).join('');
    const localHtml = inMatchLocalItems.map((item) => `
      <div class="history-item" style="align-items:center; gap:8px;">
        <div>
          <strong>${item.name}</strong> (${item.email})<br/>
          <small style="color:#94a3b8;">${item.type || 'Match Invitation'}</small>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="lobby-btn" data-accept-local="${item.id}">Accept</button>
          <button class="close-btn" data-decline-local="${item.id}">✕</button>
        </div>
      </div>
    `).join('');
    inMatchEl.innerHTML = (liveHtml + localHtml) || '<div class="history-item"><span>No incoming match invitations.</span></div>';
  }

  if (sentMatchEl) {
    sentMatchEl.innerHTML = sentMatchItems.length
      ? sentMatchItems.map((item) => `
          <div class="history-item">
            <span>⚔️ ${item.email} <small style="color:#94a3b8;">(${item.type || 'Match Invite'})</small></span>
            <strong style="color:#fde047;">Pending</strong>
          </div>
        `).join('')
      : '<div class="history-item"><span>No sent match invitations yet.</span></div>';
  }

  invitationsModal?.querySelectorAll('[data-accept-local]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-accept-local'));
      const data = loadInvites();
      const target = data.incoming.find((x) => x.id === id);
      data.incoming = data.incoming.filter((x) => x.id !== id);
      saveInvites(data);
      if (target && target.email) {
        const friends = loadFriends();
        const emailLower = String(target.email).trim().toLowerCase();
        const existing = friends.find((f) => String(f.email || '').trim().toLowerCase() === emailLower);
        if (existing) {
          existing.mutual = true;
        } else {
          friends.unshift({
            name: target.name || target.username || emailLower.split('@')[0],
            username: target.username || '',
            email: emailLower,
            rank: target.rank || '🔰 Recruit',
            online: Boolean(target.online),
            mutual: true
          });
        }
        localStorage.setItem('soldierChessFriends_v1', JSON.stringify(friends));
        if (typeof renderFriends === 'function') renderFriends();
      }
      updateInviteBadge();
      renderInvitationsModal();
      recruitTicker.textContent = `✅ Accepted request from ${target ? target.name : 'Player'}!`;
    });
  });

  invitationsModal?.querySelectorAll('[data-decline-local]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-decline-local'));
      const data = loadInvites();
      data.incoming = data.incoming.filter((x) => x.id !== id);
      saveInvites(data);
      updateInviteBadge();
      renderInvitationsModal();
    });
  });

  invitationsModal?.querySelectorAll('[data-accept-live]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-accept-live');
      const entry = liveMatchInvites.find((x) => x.key === key);
      if (!entry) return;
      const curU = getUser();
      const d = entry.data;
      removeLiveMatchInvite(entry.kind, d.id);
      invitationsModal.classList.add('hidden');
      if (entry.kind === 'online') {
        await acceptCloudInvite(curU.email, d, getMyMatchMeta());
        window.location.href = `game.html?mode=online&matchId=${encodeURIComponent(d.matchId)}&side=b`;
      } else if (entry.kind === 'squad') {
        const sz = Number(d.teamSize) || 2;
        const sqId = await acceptSquadInvite(getMyMatchMeta(), d);
        if (sqId) {
          selectedMode = 'squad';
          selectedSquadSize = sz;
          localStorage.setItem('soldierChessSquadSize', String(sz));
          bindSquadListener(sqId);
          recruitTicker.textContent = `🤝 Joined ${d.fromName}'s ${sz}v${sz} Squad Lobby!`;
        }
      } else if (entry.kind === 'team') {
        const sz = Number(d.teamSize) || 2;
        const mySq = (sz > 1 && currentSquad?.id && !String(currentSquad.id).startsWith('sq_solo_'))
          ? currentSquad
          : { id: `sq_solo_${Date.now()}`, teamSize: sz, leader: getMyMatchMeta(), members: [getMyMatchMeta()] };
        await acceptTeamInvite(curU.email, mySq, d);
        window.location.href = `game.html?mode=squad&matchId=${encodeURIComponent(d.matchId)}&side=b&size=${sz}`;
      }
    });
  });

  invitationsModal?.querySelectorAll('[data-decline-live]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-decline-live');
      const entry = liveMatchInvites.find((x) => x.key === key);
      if (!entry) return;
      const curU = getUser();
      const d = entry.data;
      removeLiveMatchInvite(entry.kind, d.id);
      if (entry.kind === 'online') await declineCloudInvite(curU.email, d.id);
      else if (entry.kind === 'squad') await declineSquadInvite(curU.email, d.id);
      else if (entry.kind === 'team') await declineTeamInvite(curU.email, d.id);
    });
  });
}

document.querySelectorAll('#reqSectionTabs [data-req-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setReqTab(btn.getAttribute('data-req-tab')));
});

function recordSentInvite(email, kind = 'match', typeLabel = 'Match Invite') {
  const data = loadInvites();
  if (!data.sent.some((s) => s.email === email && (s.kind || 'match') === kind)) {
    data.sent.unshift({ email, kind, type: typeLabel, at: new Date().toISOString() });
    saveInvites(data);
  }
}

function getUser() {
  try {
    const u = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
    if (u && u.name) return u;
  } catch (_) {}
  return { name: 'Commander', email: 'guest@soldierchess.local', avatar: 'assets/app-icon.png' };
}

function saveUser(u) {
  localStorage.setItem('soldierChessUser', JSON.stringify(u));
}

function loadFriends() {
  try {
    const raw = JSON.parse(localStorage.getItem('soldierChessFriends_v1') || 'null');
    if (Array.isArray(raw) && raw.length) return raw;
  } catch (_) {}
  return DEFAULT_FRIENDS;
}

let _globalToastTimer = null;
function hideGlobalToast() {
  clearTimeout(_globalToastTimer);
  document.getElementById('globalActionToast')?.classList.add('hidden');
}
function showGlobalToast(msg, isWarn = false, ms = 2500) {
  const el = document.getElementById('globalActionToast');
  if (!el || !msg) return;
  let txtEl = el.querySelector('.gat-text');
  if (!txtEl) {
    el.innerHTML = '<span class="gat-text"></span><button type="button" class="popup-corner-close gat-close-btn" id="closeGlobalToastBtn" aria-label="Close notification">✕</button>';
    txtEl = el.querySelector('.gat-text');
    el.querySelector('#closeGlobalToastBtn')?.addEventListener('click', hideGlobalToast);
  }
  txtEl.textContent = msg;
  el.classList.toggle('is-warn', Boolean(isWarn));
  el.classList.remove('hidden');
  if (/coin|\+\d+/i.test(msg) && !isWarn) warzoneAudio.play('coin');
  else warzoneAudio.play('popup');
  clearTimeout(_globalToastTimer);
  _globalToastTimer = setTimeout(hideGlobalToast, ms);
}

let _rewardEquipCallback = null;
function closeRewardUnlockModal() {
  document.getElementById('rewardUnlockModal')?.classList.add('hidden');
  _rewardEquipCallback = null;
}
function showRewardUnlockPopup({ typeLabel = 'UNLOCKED', title = 'New Reward!', sub = 'Ready to equip anytime.', img = '', icon = '🎁', equipLabel = '⚡ Equip', onEquip = null }) {
  const modal = document.getElementById('rewardUnlockModal');
  if (!modal) return;
  const mediaEl = document.getElementById('rewardUnlockMedia');
  const typeEl = document.getElementById('rewardUnlockType');
  const titleEl = document.getElementById('rewardUnlockTitle');
  const subEl = document.getElementById('rewardUnlockSub');
  const equipBtn = document.getElementById('rewardUnlockEquipBtn');
  if (mediaEl) {
    mediaEl.innerHTML = img
      ? `<img src="${img}" alt="${title}" />`
      : `<span>${icon}</span>`;
  }
  if (typeEl) typeEl.textContent = typeLabel;
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;
  _rewardEquipCallback = typeof onEquip === 'function' ? onEquip : null;
  if (equipBtn) {
    equipBtn.textContent = equipLabel;
    equipBtn.classList.toggle('hidden', !_rewardEquipCallback);
  }
  const card = modal.querySelector('.reward-unlock-card');
  if (card) {
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
  }
  modal.classList.remove('hidden');
  warzoneAudio.play('reward');
}
document.getElementById('rewardUnlockOkBtn')?.addEventListener('click', closeRewardUnlockModal);
document.getElementById('closeRewardUnlockBtn')?.addEventListener('click', closeRewardUnlockModal);
document.getElementById('closeMatchmakingBtn')?.addEventListener('click', () => {
  document.getElementById('cancelMatchSearchBtn')?.click();
});
document.getElementById('closeGlobalToastBtn')?.addEventListener('click', hideGlobalToast);
document.getElementById('rewardUnlockEquipBtn')?.addEventListener('click', () => {
  const fn = _rewardEquipCallback;
  closeRewardUnlockModal();
  if (fn) fn();
});

let _cloudSyncTimer = null;
let _lastCloudSyncPayload = null;
function scheduleCloudSync(payload) {
  _lastCloudSyncPayload = payload;
  if (_cloudSyncTimer) return;
  _cloudSyncTimer = setTimeout(() => {
    _cloudSyncTimer = null;
    if (_lastCloudSyncPayload) {
      syncPlayerToCloud(_lastCloudSyncPayload);
      _lastCloudSyncPayload = null;
    }
  }, 1400);
}

let _lastRenderedStageSig = '';
function renderHUD() {
  const user = getUser();
  const prog = loadProgress();
  const rp = getRankProgress(prog.rankPoints || 0);
  const rank = rp.currentRank;
  const pLvl = getPlayerLevelInfo(prog);

  const avatarUrl = getEffectiveAvatarUrl(user);
  lobbyAvatarImg.src = avatarUrl;
  const tagSuffix = user.username ? ` (@${user.username})` : '';
  lobbyPlayerName.textContent = `${user.name}${tagSuffix}`;
  lobbyLvlTag.textContent = `Lv.${pLvl.level}`;
  const achReadyCount = evaluateAchievements(prog).filter((a) => a.ready).length;
  const lobbyAchBadge = document.getElementById('lobbyAchBadge');
  if (lobbyAchBadge) {
    lobbyAchBadge.textContent = String(achReadyCount);
    lobbyAchBadge.classList.toggle('hidden', achReadyCount === 0);
  }
  lobbyRankSub.textContent = `${rank.badge} ${rank.title} (${prog.rankPoints || 0} RP) • AI Stage ${prog.unlockedLevel || 1}`;
  const lc = prog.coins ?? 0;
  lobbyCoinCount.textContent = formatCoinsCompact(lc);
  lobbyCoinCount.title = `${lc.toLocaleString('en-IN')} Military Coins`;

  const xpFill = document.getElementById('lobbyXpFill');
  const xpText = document.getElementById('lobbyXpText');
  if (xpFill) xpFill.style.width = `${pLvl.progressPct}%`;
  if (xpText) xpText.textContent = `${pLvl.xpIntoLevel}/${pLvl.xpForNext} XP`;

  const equipped = prog.equippedItems || [];
  const activeKing = resolvePreviewKingInfo() || getEquippedKingInfo(equipped);
  kingNamePlate.textContent = activeKing.id !== 'default'
    ? `👑 ${user.username ? '@' + user.username : user.name} • Lv.${pLvl.level} • ${activeKing.name}`
    : `👑 ${user.username ? '@' + user.username : user.name} • Lv.${pLvl.level}`;
  const profileBtn = document.getElementById('openProfileBtn');
  if (profileBtn) {
    profileBtn.style.boxShadow = equipped.includes('badge-elite')
      ? '0 0 18px rgba(234, 179, 8, 0.75)'
      : 'none';
  }

  // Only refresh 3D King & Stage when equipped items actually change (saves huge lag on coin claims!)
  const stageSig = equipped.join('|');
  if (stageSig !== _lastRenderedStageSig) {
    _lastRenderedStageSig = stageSig;
    if (typeof loadLobbyKingModel === 'function') loadLobbyKingModel();
    if (typeof refreshLobbyStage === 'function') refreshLobbyStage();
  }
  updateModePill();
  if (user.email && user.email !== 'guest@soldierchess.local') {
    const wins = (prog.aiWins || 0) + (prog.onlineWins || 0) || prog.wins || 0;
    scheduleCloudSync({
      name: user.name,
      email: user.email,
      username: user.username || '',
      avatar: avatarUrl,
      rank: `${rank.badge} ${rank.title}`,
      level: pLvl.level,
      xp: pLvl.totalXP,
      coins: prog.coins ?? 0,
      wins,
      matches: prog.totalMatches || wins,
      equippedItems: equipped
    });
  }
}

const MODE_PILL_SVGS = {
  ai: '<svg class="tac-ico tac-ico-lg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="2"/><circle cx="9.5" cy="13.5" r="1.2"/><circle cx="14.5" cy="13.5" r="1.2"/><line x1="12" y1="4" x2="12" y2="8"/><circle cx="12" cy="3" r="1"/></svg>',
  pvp: '<svg class="tac-ico tac-ico-lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  squad: '<svg class="tac-ico tac-ico-lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4z"/><path d="m9 12 2 2 4-4"/></svg>',
  online: '<svg class="tac-ico tac-ico-lg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>'
};

function updateModePill() {
  const prog = loadProgress();
  if (selectedMode === 'ai') {
    modePillIcon.innerHTML = MODE_PILL_SVGS.ai;
    modePillTitle.textContent = 'VS AI CAMPAIGN';
    modePillSub.textContent = `Level ${prog.currentLevel} • +${getAiLevelCoinReward(prog.currentLevel)} Coins/Win`;
  } else if (selectedMode === 'pvp') {
    modePillIcon.innerHTML = MODE_PILL_SVGS.pvp;
    modePillTitle.textContent = '2 PLAYERS (LOCAL)';
    modePillSub.textContent = `Pass & Play • +${PVP_MATCH_COINS} Coins/Match`;
  } else if (selectedMode === 'squad') {
    modePillIcon.innerHTML = MODE_PILL_SVGS.squad;
    modePillTitle.textContent = `ADVENTURE ${selectedSquadSize}v${selectedSquadSize}`;
    const mems = getLocalSquadMembers(currentSquad);
    modePillSub.textContent = selectedSquadSize === 1
      ? `Solo Adventure • +${SQUAD_WIN_COINS.toLocaleString('en-IN')} Coins/Win`
      : (mems.length > 1 ? `Team: ${mems.length}/${selectedSquadSize} Kings Ready` : `Invite ${selectedSquadSize - 1} Teammate(s) • +${SQUAD_WIN_COINS.toLocaleString('en-IN')}`);
  } else {
    modePillIcon.innerHTML = MODE_PILL_SVGS.online;
    modePillTitle.textContent = 'ONLINE MATCH';
    modePillSub.textContent = `Random / Friend • +${ONLINE_WIN_COINS.toLocaleString('en-IN')} Coins/Win`;
  }
}

function renderFriends() {
  const friends = loadFriends();
  const listEl = document.getElementById('friendsList');
  const onlineCount = String(friends.filter((f) => f.online).length);
  document.getElementById('friendsOnlineCount').textContent = onlineCount;
  const toggleCountEl = document.getElementById('friendsToggleCount');
  if (toggleCountEl) toggleCountEl.textContent = onlineCount;

  listEl.innerHTML = friends.length
    ? friends.map((f, idx) => `
    <div class="f-item">
      <div class="f-left" data-inspect-idx="${idx}" title="Tap to inspect profile">
        <span class="f-dot ${f.online ? 'on' : ''}"></span>
        <div>
          <div class="f-name">${f.name}</div>
          <div class="f-rank">${f.rank}</div>
        </div>
      </div>
      <button class="f-inv-btn" data-email="${f.email}" title="Challenge">+</button>
    </div>
  `).join('')
    : '<div class="f-item"><span class="f-rank" style="color:#94a3b8;">No friends yet. Tap + Add!</span></div>';

  listEl.querySelectorAll('[data-inspect-idx]').forEach((el) => {
    el.addEventListener('click', () => {
      const f = friends[Number(el.getAttribute('data-inspect-idx'))];
      if (f) openInspectProfile(f);
    });
  });

  listEl.querySelectorAll('.f-inv-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const email = btn.getAttribute('data-email');
      recordSentInvite(email);
      recruitTicker.textContent = `✉️ Invite sent to ${email}!`;
      document.getElementById('quickEmailInput').value = email;
    });
  });
}

let activeProfileTab = 'overview';
let activeAchFilter = 'all';

function setProfileTab(tab) {
  activeProfileTab = tab;
  document.querySelectorAll('#profileTabs .prof-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-prof-tab') === tab);
  });
  document.getElementById('profTabOverview')?.classList.toggle('hidden', tab !== 'overview');
  document.getElementById('profTabAvatars')?.classList.toggle('hidden', tab !== 'avatars');
  document.getElementById('profTabBanners')?.classList.toggle('hidden', tab !== 'banners');
  document.getElementById('profTabAchievements')?.classList.toggle('hidden', tab !== 'achievements');
}

function applyBannerClass(el, bannerId) {
  if (!el) return;
  const safeId = isBannerUnlocked(bannerId) ? bannerId : 'banner_olive';
  PROFILE_BANNERS.forEach((b) => el.classList.remove(b.css));
  el.classList.add(getBannerById(safeId).css);
}

function renderMoodAvatarsPicker() {
  const grid = document.getElementById('moodAvatarGrid');
  if (!grid) return;
  const extras = loadProfileExtras();
  const unlockedCount = MOOD_AVATARS.filter((a) => isAvatarUnlocked(a.id)).length;
  const cntEl = document.getElementById('avatarUnlockedCount');
  if (cntEl) cntEl.textContent = `${unlockedCount} / ${MOOD_AVATARS.length} Mood Stickers Unlocked`;

  const photoBtn = document.getElementById('useOwnPhotoBtn');
  if (photoBtn) {
    photoBtn.textContent = extras.avatarMode === 'photo' ? '✅ Using My Photo' : '📷 Use My Photo';
  }
  const galleryBtn = document.getElementById('uploadGalleryPhotoBtn');
  if (galleryBtn) {
    galleryBtn.textContent = extras.avatarMode === 'custom' && extras.customPhotoDataUrl
      ? '✅ Gallery Photo (Change)'
      : '📁 Upload from Gallery';
  }

  grid.innerHTML = MOOD_AVATARS.map((a) => {
    const unlocked = isAvatarUnlocked(a.id);
    const active = extras.avatarMode === 'mood' && extras.selectedMoodId === a.id;
    const srcAch = !unlocked ? getAchievementUnlockSource('avatar', a.id) : null;
    const tm = TIER_META[a.tier] || TIER_META.easy;
    return `
      <button type="button" class="mood-card ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-mood-id="${a.id}" ${unlocked ? '' : 'disabled'}>
        <img src="${a.dataUri}" alt="${a.name}" />
        <strong>${active ? '✅ ' : (unlocked ? '' : '🔒 ')}${a.name}</strong>
        <small style="color:${unlocked ? tm.color : '#94a3b8'};">${unlocked ? tm.label : (srcAch ? srcAch.title : 'Locked')}</small>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('[data-mood-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-mood-id');
      if (!isAvatarUnlocked(id)) return;
      saveProfileExtras({ avatarMode: 'mood', selectedMoodId: id });
      renderHUD();
      openProfile();
      recruitTicker.textContent = '🎭 Mood avatar updated!';
    });
  });
}

function renderBannersPicker() {
  const grid = document.getElementById('bannerPickerGrid');
  if (!grid) return;
  const extras = loadProfileExtras();
  const activeBannerId = isBannerUnlocked(extras.selectedBannerId) ? extras.selectedBannerId : 'banner_olive';
  const achMap = new Map(evaluateAchievements().map((a) => [a.banner, a]).filter(([k]) => Boolean(k)));
  const unlockedCount = PROFILE_BANNERS.filter((b) => isBannerUnlocked(b.id)).length;
  const cntEl = document.getElementById('bannerUnlockedCount');
  if (cntEl) cntEl.textContent = `${unlockedCount} / ${PROFILE_BANNERS.length} Banners Unlocked`;

  grid.innerHTML = PROFILE_BANNERS.map((b) => {
    const unlocked = isBannerUnlocked(b.id);
    const active = activeBannerId === b.id;
    const srcAch = !unlocked ? (achMap.get(b.id) || getAchievementUnlockSource('banner', b.id)) : null;
    const tm = TIER_META[b.tier] || TIER_META.easy;
    const statusText = unlocked
      ? (active ? 'Equipped' : 'Tap to equip')
      : (srcAch
        ? (srcAch.ready
          ? `Ready! Claim "${srcAch.title}" in Achievements`
          : `${srcAch.desc} (${srcAch.current}/${srcAch.target})`)
        : 'Achievement required');
    const progHtml = !unlocked && srcAch
      ? `<div class="banner-pick-progress"><i style="width:${srcAch.pct}%;background:${tm.color};"></i></div>`
      : '';
    return `
      <button type="button" class="banner-pick-card ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-banner-id="${b.id}" ${unlocked ? '' : 'disabled'}>
        <div class="banner-swatch ${b.css}"></div>
        <div class="banner-pick-meta">
          <strong>${active ? '✅ ' : (unlocked ? '' : '🔒 ')}${b.name}</strong>
          <span style="color:${tm.color};border-color:${tm.border};background:${tm.bg};">${tm.label}</span>
        </div>
        ${progHtml}
        <small>${statusText}</small>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('[data-banner-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-banner-id');
      if (!isBannerUnlocked(id)) return;
      saveProfileExtras({ selectedBannerId: id });
      renderHUD();
      openProfile();
      recruitTicker.textContent = `🚩 Equipped banner: ${getBannerById(id).name}!`;
    });
  });
}

function renderAchievementsTab() {
  const prog = loadProgress();
  const all = evaluateAchievements(prog);
  const completedCount = all.filter((a) => a.completed).length;
  const readyList = all.filter((a) => a.ready);

  const compEl = document.getElementById('achCompletedText');
  if (compEl) compEl.textContent = `${completedCount} / ${all.length} Completed`;
  const rdyEl = document.getElementById('achReadyText');
  if (rdyEl) rdyEl.textContent = readyList.length ? `${readyList.length} reward(s) ready to claim!` : 'Keep playing to unlock rewards & rare banners!';
  const claimAllBtn = document.getElementById('claimAllAchBtn');
  if (claimAllBtn) {
    claimAllBtn.classList.toggle('hidden', readyList.length === 0);
    claimAllBtn.textContent = `🎁 Claim All (${readyList.length})`;
  }
  const tabBadge = document.getElementById('profAchTabBadge');
  if (tabBadge) {
    tabBadge.textContent = String(readyList.length);
    tabBadge.classList.toggle('hidden', readyList.length === 0);
  }

  document.querySelectorAll('#achFilterRow .ach-filter').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-ach-filter') === activeAchFilter);
  });

  const shown = all.filter((a) => {
    if (activeAchFilter === 'all') return true;
    if (activeAchFilter === 'ready') return a.ready;
    return a.tier === activeAchFilter;
  });

  const listEl = document.getElementById('achList');
  if (!listEl) return;
  if (!shown.length) {
    listEl.innerHTML = '<div class="ach-row"><span class="ach-desc" style="margin:0;">No achievements in this filter yet.</span></div>';
    return;
  }

  listEl.innerHTML = shown.map((a) => {
    const tm = TIER_META[a.tier] || TIER_META.easy;
    const rewardBits = [`+${a.coins} 🪙`];
    if (a.avatarDef) rewardBits.push(`${a.avatarDef.glyph} Avatar`);
    if (a.bannerDef) rewardBits.push(`🚩 ${a.bannerDef.name}`);
    const actionHtml = a.claimed
      ? '<span style="font-size:0.7rem;color:#86efac;">✅ Claimed</span>'
      : (a.ready
          ? `<button type="button" class="lobby-btn" data-claim-ach="${a.id}" style="min-height:32px;padding:4px 10px;font-size:11px;">Claim</button>`
          : `<span style="font-size:0.7rem;color:#94a3b8;">${a.current}/${a.target}</span>`);
    return `
      <div class="ach-row ${a.ready ? 'ready' : ''} ${a.claimed ? 'claimed' : ''}">
        <div class="ach-ico">${a.icon}</div>
        <div class="ach-body">
          <div class="ach-title-line">
            <strong>${a.title}</strong>
            <span class="ach-tier-pill" style="color:${tm.color};border-color:${tm.border};background:${tm.bg};">${tm.label}</span>
          </div>
          <div class="ach-desc">${a.desc}</div>
          <div class="ach-bar"><div class="ach-fill" style="width:${a.pct}%;"></div></div>
          <div class="ach-meta">
            <span>${a.current} / ${a.target} (${a.pct}%)</span>
            <span class="ach-rewards">${rewardBits.join(' • ')}</span>
          </div>
        </div>
        <div class="ach-action">${actionHtml}</div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('[data-claim-ach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-claim-ach');
      const res = claimAchievement(id, addCoins);
      if (res.ok) {
        const extrasMsg = [
          res.unlockedAvatar ? `${res.unlockedAvatar.glyph} ${res.unlockedAvatar.name} Avatar` : '',
          res.unlockedBanner ? `🚩 ${res.unlockedBanner.name} Banner` : ''
        ].filter(Boolean).join(' + ');
        const msg = `🏆 ${res.achievement.title}: +${res.coins} Coins${extrasMsg ? ' + ' + extrasMsg : ''}!`;
        openProfile();
        recruitTicker.textContent = msg;
        try { renderHUD(); } catch (_) {}
        if (res.unlockedAvatar || res.unlockedBanner) {
          const av = res.unlockedAvatar;
          const bn = res.unlockedBanner;
          const title = av && bn ? `${av.name} + ${bn.name}` : (av ? av.name : bn.name);
          const typeLabel = av && bn ? 'AVATAR + BANNER' : (av ? 'AVATAR STICKER' : 'PROFILE BANNER');
          showRewardUnlockPopup({
            typeLabel,
            title,
            sub: `+${res.coins} Coins claimed! Equip now or anytime in Profile.`,
            icon: av ? (av.glyph || '🎭') : '🚩',
            equipLabel: '⚡ Equip Now',
            onEquip: () => {
              const patch = {};
              if (av) { patch.avatarMode = 'mood'; patch.selectedMoodId = av.id; }
              if (bn) { patch.selectedBannerId = bn.id; }
              saveProfileExtras(patch);
              openProfile();
              showGlobalToast(`✅ Equipped ${title}!`);
              try { renderHUD(); } catch (_) {}
            }
          });
        } else {
          showGlobalToast(msg);
        }
      }
    });
  });
}

function openProfile() {
  const user = getUser();
  const prog = loadProgress();
  const rank = getRankForPoints(prog.rankPoints || 0);
  const friends = loadFriends();
  const extras = loadProfileExtras();

  const avatarUrl = getEffectiveAvatarUrl(user);
  document.getElementById('modalAvatarPreview').src = avatarUrl;
  applyBannerClass(document.getElementById('profileBannerHead'), extras.selectedBannerId);
  document.getElementById('modalPlayerName').textContent = user.name;
  document.getElementById('modalPlayerEmail').textContent = user.username ? `@${user.username} • ID Verified` : (user.email || 'Set Username');
  const pLvl = getPlayerLevelInfo(prog);
  document.getElementById('modalRankStats').textContent = `Player Lv.${pLvl.level} • ${rank.badge} ${rank.title} (${prog.rankPoints || 0} RP) • AI Stage ${prog.unlockedLevel}/${MAX_LEVELS} • Coins: ${prog.coins ?? 0}`;

  const bioLine = document.getElementById('modalPlayerBio');
  if (bioLine) {
    bioLine.textContent = extras.bio ? `"${extras.bio}"` : '';
    bioLine.classList.toggle('hidden', !extras.bio);
  }
  const bioInput = document.getElementById('profileBioInput');
  if (bioInput) bioInput.value = extras.bio || '';

  const total = prog.totalMatches || prog.wins || 0;
  const totalWins = (prog.aiWins || 0) + (prog.onlineWins || 0) || prog.wins || 0;
  const winRate = total > 0 ? Math.min(100, Math.round((totalWins / total) * 100)) : 0;
  const statsGrid = document.getElementById('careerStatsGrid');
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="stat-box"><strong>${prog.rankPoints || 0}</strong><span>Rank RP</span></div>
      <div class="stat-box"><strong>${prog.onlineWins || 0}</strong><span>Online Wins</span></div>
      <div class="stat-box"><strong>${prog.squadWins || 0}</strong><span>Adv Wins</span></div>
      <div class="stat-box"><strong>${prog.aiWins || prog.wins || 0}</strong><span>AI Wins</span></div>
      <div class="stat-box"><strong>${prog.pvpMatches || 0}</strong><span>2P Matches</span></div>
      <div class="stat-box"><strong>${prog.totalCaptures || 0}</strong><span>Captures</span></div>
      <div class="stat-box"><strong>${total}</strong><span>Total Matches</span></div>
      <div class="stat-box"><strong>${winRate}%</strong><span>Win Rate</span></div>
    `;
  }

  const statusEl = document.getElementById('modalAccountStatus');
  if (statusEl) {
    const isGuest = !user.email || user.email === 'guest@soldierchess.local';
    statusEl.textContent = isGuest
      ? `🟡 GUEST • ${rank.title.toUpperCase()}`
      : `🟢 ACTIVE • ${rank.title.toUpperCase()}`;
  }

  dedupeEquippedBySlot(prog);
  const unlocked = prog.unlockedItems || [];
  const equipped = prog.equippedItems || [];
  const countBadge = document.getElementById('collectionCountBadge');
  if (countBadge) {
    countBadge.textContent = `${unlocked.length} / ${SHOP_ITEMS.length} Unlocked`;
  }

  const LOADOUT_SLOTS = [
    { key: 'board',  label: '🗺️ Chessboard', defaultName: 'Default Warzone', match: (id) => id.startsWith('board-') },
    { key: 'king',   label: '👑 King',       defaultName: 'Default Commander', match: (id) => id.endsWith('-king') || id === 'skin-king-royal' },
    { key: 'queen',  label: '👸 Queen',      defaultName: 'Default Queen',    match: (id) => id.endsWith('-queen') || id === 'skin-queen-suit' },
    { key: 'rook',   label: '🏰 Rook',       defaultName: 'Default Rook',     match: (id) => id.endsWith('-rook') || id === 'skin-rook-swat' },
    { key: 'bishop', label: '🎯 Bishop',     defaultName: 'Default Bishop',   match: (id) => id.endsWith('-bishop') || id === 'skin-bishop-space' },
    { key: 'knight', label: '🐴 Knight',     defaultName: 'Default Knight',   match: (id) => id.endsWith('-knight') || id === 'skin-knight-horse' },
    { key: 'pawn',   label: '⚔️ Pawn',       defaultName: 'Default Soldier',  match: (id) => id.endsWith('-pawn') || id === 'skin-pawn-adventurer' }
  ];

  const loadoutGrid = document.getElementById('profileLoadoutGrid');
  if (loadoutGrid) {
    loadoutGrid.innerHTML = LOADOUT_SLOTS.map((slot) => {
      const ownedInSlot = SHOP_ITEMS.filter((it) => slot.match(it.id) && unlocked.includes(it.id));
      const activeItem = ownedInSlot.find((it) => equipped.includes(it.id)) || null;
      const activeTitle = activeItem ? activeItem.title : slot.defaultName;
      const thumbHtml = activeItem && activeItem.img
        ? `<img src="${activeItem.img}" alt="${activeTitle}" style="width:36px;height:36px;border-radius:8px;object-fit:cover;border:1px solid rgba(250,204,21,0.45);flex-shrink:0;" />`
        : `<div style="width:36px;height:36px;border-radius:8px;background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;">${slot.label.split(' ')[0]}</div>`;

      const optionsHtml = [
        `<button type="button" data-slot="${slot.key}" data-choose="" style="font-size:11px;padding:4px 8px;border-radius:6px;cursor:pointer;border:1px solid ${!activeItem ? '#22c55e' : 'rgba(255,255,255,0.16)'};background:${!activeItem ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.05)'};color:${!activeItem ? '#86efac' : '#cbd5e1'};font-weight:600;">Default</button>`,
        ...ownedInSlot.map((it) => {
          const isAct = activeItem && activeItem.id === it.id;
          return `<button type="button" data-slot="${slot.key}" data-choose="${it.id}" style="font-size:11px;padding:4px 8px;border-radius:6px;cursor:pointer;border:1px solid ${isAct ? '#facc15' : 'rgba(255,255,255,0.16)'};background:${isAct ? 'rgba(250,204,21,0.22)' : 'rgba(255,255,255,0.05)'};color:${isAct ? '#fef08a' : '#e2e8f0'};font-weight:600;">${it.title}</button>`;
        })
      ].join('');

      return `
        <div style="background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:10px;">
          <div style="display:flex;align-items:center;gap:9px;margin-bottom:8px;">
            ${thumbHtml}
            <div style="min-width:0;">
              <div style="font-size:11px;color:#94a3b8;font-weight:700;">${slot.label}</div>
              <div style="font-size:12px;color:#f8fafc;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${activeTitle}</div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            ${optionsHtml}
          </div>
          ${ownedInSlot.length === 0 ? '<div style="font-size:10px;color:#64748b;margin-top:5px;">Buy more skins in Store</div>' : ''}
        </div>
      `;
    }).join('');

    loadoutGrid.querySelectorAll('[data-choose]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotKey = btn.getAttribute('data-slot');
        const chosenId = btn.getAttribute('data-choose');
        const slotDef = LOADOUT_SLOTS.find((s) => s.key === slotKey);
        if (!slotDef) return;
        const curProg = loadProgress();
        curProg.equippedItems = (curProg.equippedItems || []).filter((id) => !slotDef.match(id));
        if (chosenId && (curProg.unlockedItems || []).includes(chosenId)) {
          curProg.equippedItems.push(chosenId);
        }
        saveProgress(curProg);
        renderHUD();
        openProfile();
      });
    });
  }

  const hist = loadMatchHistory();
  const histEl = document.getElementById('historyList');
  histEl.innerHTML = hist.length
    ? hist.map((h, idx) => {
        const hasMoves = Array.isArray(h.moves) && h.moves.length > 0;
        const btnHtml = hasMoves
          ? `<button type="button" class="lobby-btn" data-analyze-idx="${idx}" style="padding:4px 9px;font-size:11px;margin-left:8px;">📊 Analyze &amp; Replay (${h.moves.length})</button>`
          : '<span style="font-size:10px;color:#64748b;margin-left:8px;">No replay</span>';
        return `
          <div class="history-item">
            <span>${(h.mode || 'ai').toUpperCase()} • ${h.detail || h.result}</span>
            <div style="display:flex;align-items:center;">
              <strong>+${h.coinsEarned || 0} Coins</strong>
              ${btnHtml}
            </div>
          </div>
        `;
      }).join('')
    : '<div class="history-item"><span>No matches yet. Tap START to play!</span></div>';

  histEl.querySelectorAll('[data-analyze-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = hist[Number(btn.getAttribute('data-analyze-idx'))];
      if (entry) openMatchAnalysis(entry);
    });
  });

  setProfileTab(activeProfileTab);
  renderMoodAvatarsPicker();
  renderBannersPicker();
  renderAchievementsTab();

  profileModal.classList.remove('hidden');
}

document.querySelectorAll('#profileTabs .prof-tab').forEach((btn) => {
  btn.addEventListener('click', () => setProfileTab(btn.getAttribute('data-prof-tab') || 'overview'));
});

document.querySelectorAll('#achFilterRow .ach-filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAchFilter = btn.getAttribute('data-ach-filter') || 'all';
    renderAchievementsTab();
  });
});

document.getElementById('claimAllAchBtn')?.addEventListener('click', () => {
  const res = claimAllReadyAchievements(addCoins);
  if (res.count > 0) {
    const msg = `🎁 Claimed ${res.count} achievement(s): +${res.coins} Coins${res.avatars.length ? ` + ${res.avatars.length} Avatar(s)` : ''}${res.banners.length ? ` + ${res.banners.length} Banner(s)` : ''}!`;
    openProfile();
    recruitTicker.textContent = msg;
    try { renderHUD(); } catch (_) {}
    const lastAv = res.avatars.length ? res.avatars[res.avatars.length - 1] : null;
    const lastBn = res.banners.length ? res.banners[res.banners.length - 1] : null;
    if (lastAv || lastBn) {
      showRewardUnlockPopup({
        typeLabel: `${res.count} ACHIEVEMENTS`,
        title: `${res.avatars.length + res.banners.length} New Cosmetic(s)!`,
        sub: `+${res.coins} Coins + ${res.avatars.length} Avatar(s) & ${res.banners.length} Banner(s). Equip latest now or anytime in Profile.`,
        icon: lastAv ? (lastAv.glyph || '🎁') : '🚩',
        equipLabel: '⚡ Equip Latest',
        onEquip: () => {
          const patch = {};
          if (lastAv) { patch.avatarMode = 'mood'; patch.selectedMoodId = lastAv.id; }
          if (lastBn) { patch.selectedBannerId = lastBn.id; }
          saveProfileExtras(patch);
          openProfile();
          showGlobalToast('✅ Equipped latest rewards!');
          try { renderHUD(); } catch (_) {}
        }
      });
    } else {
      showGlobalToast(msg);
    }
  }
});

document.getElementById('useOwnPhotoBtn')?.addEventListener('click', () => {
  saveProfileExtras({ avatarMode: 'photo' });
  renderHUD();
  openProfile();
  recruitTicker.textContent = '📷 Switched back to your profile photo!';
});

const galleryAvatarInput = document.getElementById('galleryAvatarInput');
document.getElementById('uploadGalleryPhotoBtn')?.addEventListener('click', () => {
  galleryAvatarInput?.click();
});
galleryAvatarInput?.addEventListener('change', (ev) => {
  const file = ev.target.files && ev.target.files[0];
  galleryAvatarInput.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    recruitTicker.textContent = '⚠️ Please choose an image file (JPG/PNG/WebP).';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        saveProfileExtras({ avatarMode: 'custom', customPhotoDataUrl: dataUrl });
        renderHUD();
        openProfile();
        recruitTicker.textContent = '🖼️ Gallery photo uploaded & set as your avatar!';
      } catch (_) {
        recruitTicker.textContent = '⚠️ Could not process that photo. Try another image.';
      }
    };
    img.onerror = () => {
      recruitTicker.textContent = '⚠️ Could not load that image. Try another photo.';
    };
    img.src = String(reader.result || '');
  };
  reader.onerror = () => {
    recruitTicker.textContent = '⚠️ Could not read file from gallery.';
  };
  reader.readAsDataURL(file);
});

document.getElementById('saveBioBtn')?.addEventListener('click', () => {
  const inp = document.getElementById('profileBioInput');
  const msg = document.getElementById('bioSaveMsg');
  const next = saveProfileExtras({ bio: inp?.value || '' });
  if (msg) msg.textContent = next.bio ? '✅ Bio saved!' : 'Bio cleared.';
  renderHUD();
  openProfile();
});

const PIECE_UNICODE = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};
let replayTimerId = null;

function stopReplayAutoPlay() {
  if (replayTimerId) {
    clearInterval(replayTimerId);
    replayTimerId = null;
  }
  const playBtn = document.getElementById('replayPlayBtn');
  if (playBtn) playBtn.textContent = '▶️ Play';
}

function openMatchAnalysis(entry) {
  const modal = document.getElementById('analysisModal');
  if (!modal) return;
  stopReplayAutoPlay();

  const { boards, analyzedMoves, summary } = analyzeGameMoves(entry.moves || []);
  document.getElementById('analysisTitle').textContent = `📊 ${entry.detail || 'Match Analysis'} (${summary.total} Moves)`;

  const acc = Math.max(0, Math.min(100, Number(summary.accuracyPct) || 0));
  const accColor = acc >= 80 ? '#22c55e' : (acc >= 60 ? '#facc15' : (acc >= 40 ? '#fb923c' : '#ef4444'));
  const accRating = acc >= 90 ? 'Elite Tactical' : (acc >= 75 ? 'Sharp Play' : (acc >= 55 ? 'Solid Game' : (acc >= 35 ? 'Needs Focus' : 'Rough Battle')));
  const ringCirc = 2 * Math.PI * 24;
  const ringOffset = ringCirc * (1 - acc / 100);

  const cats = [
    { key: 'Best',       icon: '✅', count: summary.best,       cls: 'cat-best' },
    { key: 'Good',       icon: '👍', count: summary.good,       cls: 'cat-good' },
    { key: 'Inaccuracy', icon: '⚠️', count: summary.inaccuracy, cls: 'cat-inacc' },
    { key: 'Mistake',    icon: '❌', count: summary.mistake,    cls: 'cat-mistake' },
    { key: 'Blunder',    icon: '💥', count: summary.blunder,    cls: 'cat-blunder' }
  ];

  const catIndexes = {};
  cats.forEach((c) => {
    catIndexes[c.key] = analyzedMoves.filter((m) => m.tag === c.key).map((m) => m.idx);
  });

  const summaryBar = document.getElementById('analysisSummaryBar');
  const filterHint = document.getElementById('analysisFilterHint');
  summaryBar.innerHTML = `
    <div class="analysis-acc-card">
      <svg class="analysis-acc-ring" viewBox="0 0 60 60" aria-hidden="true">
        <circle class="acc-track" cx="30" cy="30" r="24" />
        <circle class="acc-fill" cx="30" cy="30" r="24" style="stroke:${accColor};stroke-dasharray:${ringCirc.toFixed(2)};stroke-dashoffset:${ringOffset.toFixed(2)};" />
      </svg>
      <div class="analysis-acc-meta">
        <strong style="color:${accColor};">${acc}%</strong>
        <span>${accRating}</span>
      </div>
    </div>
    <div class="analysis-cat-grid">
      ${cats.map((c) => `
        <button type="button" class="analysis-cat-pill ${c.cls}" data-cat-jump="${c.key}" ${c.count === 0 ? 'disabled' : ''} title="${c.count ? `Tap to jump to ${c.key} move (${c.count})` : `No ${c.key} moves`}">
          <span class="cat-top">${c.icon} ${c.key}</span>
          <strong class="cat-count">${c.count}</strong>
          <small class="cat-cycle" data-cat-cycle="${c.key}"></small>
        </button>
      `).join('')}
    </div>
  `;

  let stepIdx = 0;
  let activeCatKey = null;
  let activeCatPos = -1;
  const boardEl = document.getElementById('replayBoardGrid');
  const captionEl = document.getElementById('replayMoveCaption');
  const movesEl = document.getElementById('analysisMovesList');
  const stepCounterEl = document.getElementById('analysisStepCounter');
  const progressFillEl = document.getElementById('analysisProgressFill');
  const FILES_ARR = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  function syncCatPills() {
    summaryBar.querySelectorAll('[data-cat-jump]').forEach((btn) => {
      const k = btn.getAttribute('data-cat-jump');
      const isActive = k === activeCatKey;
      btn.classList.toggle('is-active', isActive);
      const cycEl = btn.querySelector(`[data-cat-cycle="${k}"]`);
      if (cycEl) {
        const list = catIndexes[k] || [];
        cycEl.textContent = isActive && list.length ? `${activeCatPos + 1}/${list.length} ▸` : (list.length ? 'Tap ▸' : '');
      }
    });
    if (filterHint) {
      if (activeCatKey && (catIndexes[activeCatKey] || []).length) {
        const list = catIndexes[activeCatKey];
        const nextHint = list.length > 1 ? ' — tap again for next' : '';
        filterHint.textContent = `Showing ${activeCatKey} ${activeCatPos + 1} of ${list.length} (Move #${stepIdx})${nextHint}`;
        filterHint.classList.remove('hidden');
      } else {
        filterHint.classList.add('hidden');
      }
    }
  }

  function renderStep(idx, autoScroll = true) {
    stepIdx = Math.max(0, Math.min(boards.length - 1, idx));
    const b = boards[stepIdx];
    const mv = stepIdx > 0 ? analyzedMoves[stepIdx - 1] : null;
    const totalSteps = Math.max(1, boards.length - 1);

    if (stepCounterEl) stepCounterEl.textContent = `${stepIdx} / ${boards.length - 1}`;
    if (progressFillEl) progressFillEl.style.width = `${(stepIdx / totalSteps) * 100}%`;

    let cells = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        let bg = isLight ? '#d8d2c3' : '#4b5d44';
        let boxShadow = 'none';
        let outline = 'none';
        if (mv && ((mv.fromR === r && mv.fromC === c) || (mv.toR === r && mv.toC === c))) {
          bg = (mv.tag === 'Blunder' || mv.tag === 'Mistake')
            ? '#b91c1c'
            : (mv.tag === 'Inaccuracy' ? '#b45309' : (mv.tag === 'Good' ? '#0369a1' : '#ca8a04'));
          boxShadow = 'inset 0 0 0 1px rgba(255,255,255,0.45)';
        }
        if (mv && (mv.tag === 'Blunder' || mv.tag === 'Mistake' || mv.tag === 'Inaccuracy') &&
            ((mv.bestFromR === r && mv.bestFromC === c) || (mv.bestToR === r && mv.bestToC === c))) {
          outline = '2.5px dashed #4ade80';
        }
        const p = b[r][c];
        const sym = p ? (PIECE_UNICODE[p] || '') : '';
        const color = p && p[0] === 'w' ? '#ffffff' : '#111827';
        const shadow = p && p[0] === 'w' ? '0 1px 3px rgba(0,0,0,0.95)' : '0 1px 1px rgba(255,255,255,0.45)';
        const rLbl = c === 0 ? `<span class="sq-coord-r">${8 - r}</span>` : '';
        const fLbl = r === 7 ? `<span class="sq-coord-f">${FILES_ARR[c]}</span>` : '';
        cells += `<div class="analysis-sq" style="background:${bg};box-shadow:${boxShadow};outline:${outline};outline-offset:-3px;color:${color};text-shadow:${shadow};">${rLbl}${fLbl}${sym}</div>`;
      }
    }
    boardEl.innerHTML = cells;

    if (!mv) {
      captionEl.innerHTML = 'Start Position • Tap <strong>Play</strong> or any <strong>stat pill</strong> above to jump straight there!';
    } else {
      const side = mv.turn === 'w' ? 'White' : 'Black';
      const tagCol = mv.tag === 'Best' ? '#4ade80' : (mv.tag === 'Good' ? '#38bdf8' : (mv.tag === 'Inaccuracy' ? '#fbbf24' : (mv.tag === 'Mistake' ? '#fb923c' : '#f87171')));
      const bestHint = mv.tag !== 'Best' ? `<div class="cap-best-tip">✨ Better move: <strong>${mv.bestNotation}</strong></div>` : '';
      captionEl.innerHTML = `<div>Move <strong>#${mv.idx}</strong> (${side}): <strong>${mv.notation}</strong> • <span style="color:${tagCol};font-weight:800;">${mv.icon} ${mv.tag}</span></div>${bestHint}`;
    }

    movesEl.querySelectorAll('[data-step-idx]').forEach((row) => {
      const active = Number(row.getAttribute('data-step-idx')) === stepIdx;
      row.classList.toggle('is-active', active);
      if (active && autoScroll) {
        row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    syncCatPills();
  }

  summaryBar.querySelectorAll('[data-cat-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-cat-jump');
      const list = catIndexes[key] || [];
      if (!list.length) return;
      stopReplayAutoPlay();
      if (activeCatKey === key) {
        activeCatPos = (activeCatPos + 1) % list.length;
      } else {
        activeCatKey = key;
        activeCatPos = 0;
      }
      renderStep(list[activeCatPos], true);
    });
  });

  const tagAccentMap = {
    Best: '#22c55e',
    Good: '#38bdf8',
    Inaccuracy: '#f59e0b',
    Mistake: '#f97316',
    Blunder: '#ef4444'
  };

  movesEl.innerHTML = analyzedMoves.length
    ? analyzedMoves.map((mv) => {
        const tagColor = tagAccentMap[mv.tag] || '#94a3b8';
        const bestTip = mv.tag !== 'Best' ? `<div class="mv-best-tip">Try: <strong>${mv.bestNotation}</strong></div>` : '';
        return `
          <button type="button" class="analysis-move-row" data-step-idx="${mv.idx}" style="--mv-accent:${tagColor};">
            <div class="mv-top-line">
              <span class="mv-label"><em>#${mv.idx}</em> ${mv.turn === 'w' ? '⬜' : '⬛'} <strong>${mv.notation}</strong></span>
              <span class="mv-badge" style="color:${tagColor};border-color:${tagColor}55;background:${tagColor}1a;">${mv.icon} ${mv.tag}</span>
            </div>
            ${bestTip}
          </button>
        `;
      }).join('')
    : '<div style="color:#94a3b8;font-size:12px;padding:10px;">No moves recorded for this match.</div>';

  movesEl.querySelectorAll('[data-step-idx]').forEach((row) => {
    row.addEventListener('click', () => {
      stopReplayAutoPlay();
      activeCatKey = null;
      activeCatPos = -1;
      renderStep(Number(row.getAttribute('data-step-idx')), false);
    });
  });

  document.getElementById('replayStartBtn').onclick = () => { stopReplayAutoPlay(); activeCatKey = null; renderStep(0); };
  document.getElementById('replayPrevBtn').onclick = () => { stopReplayAutoPlay(); activeCatKey = null; renderStep(stepIdx - 1); };
  document.getElementById('replayNextBtn').onclick = () => { stopReplayAutoPlay(); activeCatKey = null; renderStep(stepIdx + 1); };
  document.getElementById('replayEndBtn').onclick = () => { stopReplayAutoPlay(); activeCatKey = null; renderStep(boards.length - 1); };
  document.getElementById('replayPlayBtn').onclick = () => {
    if (replayTimerId) {
      stopReplayAutoPlay();
      return;
    }
    activeCatKey = null;
    if (stepIdx >= boards.length - 1) renderStep(0);
    document.getElementById('replayPlayBtn').textContent = '⏸ Pause';
    replayTimerId = setInterval(() => {
      if (stepIdx >= boards.length - 1) {
        stopReplayAutoPlay();
        return;
      }
      renderStep(stepIdx + 1);
    }, 800);
  };

  window._analysisKeyHandler = (e) => {
    if (modal.classList.contains('hidden')) return;
    if (e.key === 'ArrowRight') { stopReplayAutoPlay(); activeCatKey = null; renderStep(stepIdx + 1); }
    else if (e.key === 'ArrowLeft') { stopReplayAutoPlay(); activeCatKey = null; renderStep(stepIdx - 1); }
  };
  document.removeEventListener('keydown', window._analysisKeyRef || (() => {}));
  window._analysisKeyRef = window._analysisKeyHandler;
  document.addEventListener('keydown', window._analysisKeyRef);

  renderStep(0, false);
  modal.classList.remove('hidden');
  warzoneAudio.play('popup');
}

document.getElementById('closeAnalysisBtn')?.addEventListener('click', () => {
  stopReplayAutoPlay();
  document.getElementById('analysisModal')?.classList.add('hidden');
});

// Google Play Store India-aligned SKU tiers (₹19–₹999) — preserves F2P grind prestige!
const COIN_PACKS = [
  { sku: 'coins_starter', coins: 6000,   inr: 19,  badge: 'Starter' },
  { sku: 'coins_value',   coins: 18000,  inr: 49,  badge: 'Value' },
  { sku: 'coins_popular', coins: 42000,  inr: 99,  badge: '🔥 Popular' },
  { sku: 'coins_super',   coins: 120000, inr: 249, badge: '⚡ Super Deal' },
  { sku: 'coins_best',    coins: 280000, inr: 499, badge: '💎 Best Value' },
  { sku: 'coins_mega',    coins: 650000, inr: 999, badge: '👑 Mega Pack' }
];

function getSkinSlotMatcher(id) {
  if (!id) return null;
  if (id.startsWith('board-')) return (x) => x.startsWith('board-');
  if (id.endsWith('-king') || id === 'skin-king-royal') return (x) => x.endsWith('-king') || x === 'skin-king-royal';
  if (id.endsWith('-queen') || id === 'skin-queen-suit') return (x) => x.endsWith('-queen') || x === 'skin-queen-suit';
  if (id.endsWith('-rook') || id === 'skin-rook-swat') return (x) => x.endsWith('-rook') || x === 'skin-rook-swat';
  if (id.endsWith('-bishop') || id === 'skin-bishop-space') return (x) => x.endsWith('-bishop') || x === 'skin-bishop-space';
  if (id.endsWith('-knight') || id === 'skin-knight-horse') return (x) => x.endsWith('-knight') || x === 'skin-knight-horse';
  if (id.endsWith('-pawn') || id === 'skin-pawn-adventurer') return (x) => x.endsWith('-pawn') || x === 'skin-pawn-adventurer';
  return null;
}

function dedupeEquippedBySlot(prog) {
  const arr = Array.isArray(prog.equippedItems) ? prog.equippedItems : [];
  const kept = [];
  for (let i = arr.length - 1; i >= 0; i--) {
    const id = arr[i];
    const matcher = getSkinSlotMatcher(id);
    if (!matcher || !kept.some((k) => matcher(k))) {
      kept.push(id);
    }
  }
  kept.reverse();
  if (kept.length !== arr.length) {
    prog.equippedItems = kept;
    saveProgress(prog);
  }
  return prog;
}

function openShop() {
  const prog = dedupeEquippedBySlot(syncLevelKingUnlocks(loadProgress()));
  const coins = prog.coins ?? 0;
  dedupeEquippedBySlot(prog);
  const unlocked = prog.unlockedItems || [];
  const equipped = prog.equippedItems || [];

  // Show ALL bundle tabs, keeping locked themes visibly gated by Player Level
  const pLevel = getPlayerLevelInfo(prog).level;
  document.querySelectorAll('.shop-tab').forEach((tab) => {
    const cat = tab.dataset.shopCat || 'tactical';
    if (!tab.dataset.origLabel) tab.dataset.origLabel = tab.textContent.trim();
    const isUnlockedTab = cat === 'coins' || isBundleUnlocked(cat, prog, SHOP_ITEMS);
    tab.classList.remove('hidden');
    tab.classList.toggle('locked-bundle', !isUnlockedTab);
    if (!isUnlockedTab) {
      const b = getThemeBundle(cat);
      const reqLvl = b ? b.unlockLevel : 1;
      const left = Math.max(0, reqLvl - pLevel);
      const lockMsg = `Will be unlocked after Player Level ${reqLvl}`;
      tab.textContent = `🔒 ${tab.dataset.origLabel} (Lv.${reqLvl})`;
      tab.title = `${lockMsg} (${left} lvl left)`;
      tab.dataset.lockMsg = `${lockMsg} (${left} lvl left)`;
      tab.setAttribute('aria-disabled', 'true');
    } else {
      tab.textContent = tab.dataset.origLabel;
      tab.removeAttribute('title');
      tab.removeAttribute('data-lock-msg');
      tab.removeAttribute('aria-disabled');
    }
  });
  if (activeShopCategory !== 'coins' && !isBundleUnlocked(activeShopCategory, prog, SHOP_ITEMS)) {
    activeShopCategory = 'tactical';
  }

  document.getElementById('shopCoinBalance').textContent = coins.toLocaleString('en-IN');
  document.querySelectorAll('.shop-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.shopCat === activeShopCategory);
  });

  // Next locked theme teaser banner (shows progress toward next unlock WITHOUT exposing locked bundle items)
  const teaserEl = document.getElementById('shopUnlockTeaser');
  const nextInfo = getNextLockedBundle(prog, SHOP_ITEMS);
  if (teaserEl) {
    if (nextInfo) {
      const nb = nextInfo.bundle;
      teaserEl.innerHTML = `
        <span>🔒 Next Store Theme: <strong>${nb.icon} ${nb.name}</strong> unlocks at <strong>Player Lv.${nb.unlockLevel}</strong> (${nextInfo.levelsRemaining} lvl left)</span>
        <div class="teaser-progress"><div class="teaser-fill" style="width:${nextInfo.progressPct}%;"></div></div>
      `;
      teaserEl.classList.remove('hidden');
    } else {
      teaserEl.classList.add('hidden');
    }
  }

  const bundleBannerEl = document.getElementById('shopBundleBanner');
  const grid = document.getElementById('shopGrid');
  const animBarEl = document.getElementById('shopAnimBar');
  const roleEl = document.getElementById('shopStageRole');
  const nameEl = document.getElementById('shopStageName');
  const packEl = document.getElementById('shopStagePack');
  const descEl = document.getElementById('shopStageDesc');
  const actionsEl = document.getElementById('shopStageActions');

  function syncAnimButtons(avail = { hasIdle: true, hasAttack: true, hasWalk: false }, active = 'idle') {
    document.querySelectorAll('[data-shop-anim]').forEach((b) => {
      const k = b.getAttribute('data-shop-anim');
      b.classList.toggle('active', k === active);
      if (k === 'idle' || k === 'attack') b.disabled = false;
      else if (k === 'walk') b.disabled = !avail.hasWalk;
    });
  }

  function ensureExclusiveSlot(id) {
    const slotMatch = getSkinSlotMatcher(id);
    if (!slotMatch) return;
    const p = loadProgress();
    p.equippedItems = (p.equippedItems || []).filter((x) => x === id || !slotMatch(x));
    saveProgress(p);
  }

  let shopToastTimer = null;
  function showShopConfirmToast(msg) {
    const tEl = document.getElementById('shopConfirmToast');
    if (!tEl) return;
    tEl.textContent = msg;
    tEl.classList.remove('hidden');
    clearTimeout(shopToastTimer);
    shopToastTimer = setTimeout(() => tEl.classList.add('hidden'), 2400);
  }

  function safeRenderHUD() {
    try {
      renderHUD();
    } catch (err) {
      console.warn('renderHUD warning after store action:', err);
    }
  }

  function renderSelectedCoinPack(pack) {
    if (!pack) return;
    if (roleEl) roleEl.textContent = '🪙 COINS';
    if (nameEl) nameEl.textContent = `+${pack.coins.toLocaleString('en-IN')} Military Coins`;
    if (packEl) packEl.textContent = `${pack.badge} • Instant Top-Up`;
    if (descEl) descEl.textContent = 'Spend Military Coins on characters, boards, 360° lobby skies & decor.';
    if (animBarEl) animBarEl.classList.add('hidden');
    storePreview.showCoinPreview();
    if (actionsEl) {
      actionsEl.innerHTML = `<button type="button" class="ff-start-btn" id="stageBuyCoinsBtn">💳 Buy for ₹${pack.inr}</button>`;
      document.getElementById('stageBuyCoinsBtn')?.addEventListener('click', async () => {
        let purchaseToken = '';
        if (typeof window.purchasePlayBillingSku === 'function') {
          const billingRes = await window.purchasePlayBillingSku(pack.sku);
          const ok = typeof billingRes === 'object' ? Boolean(billingRes?.ok) : Boolean(billingRes);
          if (!ok) return;
          purchaseToken = typeof billingRes === 'object' ? (billingRes.purchaseToken || billingRes.token || '') : '';
        } else {
          showShopConfirmToast('🔒 Coin packs available soon in the Android app!');
          if (recruitTicker) {
            recruitTicker.textContent = `ℹ️ ₹${pack.inr} coin pack coming soon in Android App — earn free coins from Matches, Puzzles & Daily Rewards!`;
          }
          return;
        }
        const ledger = recordVerifiedPurchase(pack.sku, purchaseToken, pack.coins);
        if (ledger.duplicate) {
          showShopConfirmToast('ℹ️ Receipt already credited.');
          return;
        }
        const updatedProg = ledger.prog;
        const balEl = document.getElementById('shopCoinBalance');
        if (balEl) balEl.textContent = (updatedProg?.coins ?? loadProgress().coins ?? 0).toLocaleString('en-IN');
        safeRenderHUD();
        showShopConfirmToast(`✅ +${pack.coins.toLocaleString('en-IN')} Coins Added!`);
        recruitTicker.textContent = `🪙 Added +${pack.coins.toLocaleString('en-IN')} Coins (₹${pack.inr} pack)!`;
      });
    }
    grid.querySelectorAll('[data-select-coin]').forEach((el) => {
      el.classList.toggle('is-selected', el.getAttribute('data-select-coin') === pack.sku);
    });
  }

  if (activeShopCategory === 'coins') {
    if (bundleBannerEl) bundleBannerEl.classList.add('hidden');
    const selectedPack = COIN_PACKS.find((p) => p.sku === selectedShopItemId) || COIN_PACKS[2] || COIN_PACKS[0];
    selectedShopItemId = selectedPack.sku;
    grid.innerHTML = COIN_PACKS.map((pack) => `
      <button type="button" class="shop-ff-item ${pack.sku === selectedPack.sku ? 'is-selected' : ''}" data-select-coin="${pack.sku}">
        <div class="shop-ff-media"><span class="shop-emoji-badge" style="font-size:2rem;">🪙</span><span class="shop-ff-role-tag">COINS</span></div>
        <div class="shop-ff-name">+${pack.coins.toLocaleString('en-IN')}</div>
        <div class="shop-ff-price">₹${pack.inr} • ${pack.badge}</div>
      </button>
    `).join('');
    grid.querySelectorAll('[data-select-coin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedShopItemId = btn.getAttribute('data-select-coin');
        renderSelectedCoinPack(COIN_PACKS.find((p) => p.sku === selectedShopItemId));
      });
    });
    shopModal.classList.remove('hidden');
    invalidateModalPauseCache();
    storePreview.start();
    renderSelectedCoinPack(selectedPack);
    return;
  }

  const filteredItems = SHOP_ITEMS.filter((item) => (item.category || 'tactical') === activeShopCategory);
  const activeBundle = getThemeBundle(activeShopCategory);

  function refreshBundleBanner() {
    if (!bundleBannerEl) return;
    const curProg = loadProgress();
    const curCoins = curProg.coins ?? 0;
    const curUnlocked = curProg.unlockedItems || [];
    const remainingPaidItems = filteredItems.filter((item) => !item.unlockLevel && !isTempUnlockedItem(item.id) && !curUnlocked.includes(item.id));
    const rawRemainingCost = remainingPaidItems.reduce((sum, it) => sum + getBundleItemCost(it), 0);
    const discountedBundleCost = Math.max(0, Math.round(rawRemainingCost * (1 - BUNDLE_DISCOUNT_RATE)));

    if (!TEMP_UNLOCK_ALL_FOR_TESTING && remainingPaidItems.length >= 2) {
      const canBuyBundle = curCoins >= discountedBundleCost;
      bundleBannerEl.innerHTML = `
        <div class="bundle-info">
          <strong>🎁 ${activeBundle.icon} ${activeBundle.name} Bundle <span class="bundle-save-tag">SAVE ${Math.round(BUNDLE_DISCOUNT_RATE * 100)}%</span></strong>
          <small>${remainingPaidItems.length} items left • ${discountedBundleCost.toLocaleString('en-IN')} Coins (was ${rawRemainingCost.toLocaleString('en-IN')})</small>
        </div>
        <button type="button" class="lobby-btn bundle-buy-btn" id="buyBundleDealBtn" ${canBuyBundle ? '' : 'disabled style="opacity:0.55;"'}>
          ${canBuyBundle ? `🪙 Buy Bundle (${discountedBundleCost.toLocaleString('en-IN')})` : `🔒 Need ${discountedBundleCost.toLocaleString('en-IN')} 🪙`}
        </button>
      `;
      bundleBannerEl.classList.remove('hidden');
      document.getElementById('buyBundleDealBtn')?.addEventListener('click', () => {
        const freshProg = loadProgress();
        const freshUnlocked = freshProg.unlockedItems || [];
        const freshMissing = filteredItems.filter((it) => !it.unlockLevel && !freshUnlocked.includes(it.id));
        const freshRaw = freshMissing.reduce((sum, it) => sum + getBundleItemCost(it), 0);
        const freshCost = Math.max(0, Math.round(freshRaw * (1 - BUNDLE_DISCOUNT_RATE)));
        const res = buyBundlePack(freshMissing.map((it) => it.id), freshCost, false);
        if (!res.ok) {
          showShopConfirmToast(`⚠️ Need ${freshCost} Coins for bundle.`);
          return;
        }
        refreshShopCardStates();
        refreshBundleBanner();
        const curSel = filteredItems.find((it) => it.id === selectedShopItemId) || filteredItems[0];
        if (curSel) renderSelectedStage(curSel, false);
        safeRenderHUD();
        recruitTicker.textContent = `🎁 Purchased the ${activeBundle.name} Bundle (${Math.round(BUNDLE_DISCOUNT_RATE * 100)}% saved)!`;
        showRewardUnlockPopup({
          typeLabel: 'BUNDLE UNLOCKED',
          title: activeBundle.name,
          sub: `${res.added.length} item(s) added to your Armory! Equip all now or individually anytime in Store.`,
          icon: activeBundle.icon || '🎁',
          equipLabel: '⚡ Equip All',
          onEquip: () => {
            const p = loadProgress();
            res.added.forEach((id) => {
              const slotMatch = getSkinSlotMatcher(id);
              if (slotMatch) p.equippedItems = (p.equippedItems || []).filter((x) => !slotMatch(x));
              if (!p.equippedItems.includes(id)) p.equippedItems.push(id);
            });
            saveProgress(p);
            refreshShopCardStates();
            if (curSel) renderSelectedStage(curSel, false);
            showGlobalToast(`✅ Equipped ${activeBundle.name} Bundle!`);
            safeRenderHUD();
          }
        });
      });
    } else {
      bundleBannerEl.classList.add('hidden');
    }
  }
  refreshBundleBanner();

  let selectedItem = filteredItems.find((it) => it.id === selectedShopItemId);
  if (!selectedItem) {
    selectedItem = filteredItems.find((it) => SHOP_CHAR_MODELS[it.id]) || filteredItems[0];
    if (selectedItem) selectedShopItemId = selectedItem.id;
  }

  function renderSelectedStage(item, forceReloadModel = true) {
    if (!item) return;
    const curProg = loadProgress();
    const curCoins = curProg.coins ?? 0;
    const curUnlocked = curProg.unlockedItems || [];
    const curEquipped = curProg.equippedItems || [];
    const itemCost = getBundleItemCost(item);
    const isOwned = isTempUnlockedItem(item.id) || curUnlocked.includes(item.id);
    const isEquipped = curEquipped.includes(item.id);
    const role = item.role || (item.id.startsWith('board-') ? 'BOARD' : 'UNIT');
    const roleIcon = ROLE_ICONS[role] || '🎖️';

    if (roleEl) roleEl.textContent = `${roleIcon} ${role}`;
    if (nameEl) nameEl.textContent = item.name || item.title;
    if (packEl) packEl.textContent = `${activeBundle.icon} ${activeBundle.name}`;
    if (descEl) descEl.textContent = item.desc || '';

    const isBoard = item.id.startsWith('board-');
    if (animBarEl) animBarEl.classList.toggle('hidden', isBoard);

    if (forceReloadModel) {
      if (isBoard) {
        storePreview.showBoardPreview(item.id, '#facc15');
      } else {
        syncAnimButtons({ hasIdle: true, hasAttack: true, hasWalk: false }, 'idle');
        storePreview.loadCharacter(item.id, (avail) => {
          syncAnimButtons(avail, 'idle');
        });
      }
    }

    if (actionsEl) {
      let primaryBtn = '';
      if (isEquipped) {
        primaryBtn = `<button type="button" class="lobby-btn" id="stagePrimaryBtn" style="background:rgba(34,197,94,0.22);border-color:#22c55e;color:#86efac;">✅ Equipped (Tap for Default)</button>`;
      } else if (isOwned) {
        primaryBtn = `<button type="button" class="ff-start-btn" id="stagePrimaryBtn">⚔️ Equip ${role}</button>`;
      } else if (item.unlockLevel) {
        const kDef = KING_LEVEL_UNLOCKS.find((k) => k.id === item.id);
        const reqLvl = kDef ? kDef.level : item.unlockLevel;
        primaryBtn = `<button type="button" class="lobby-btn" disabled style="opacity:0.7;">🔒 Free at Player Lv.${reqLvl}</button>`;
      } else if (curCoins >= itemCost) {
        primaryBtn = itemCost === 0
          ? `<button type="button" class="ff-start-btn" id="stagePrimaryBtn">🎁 Claim Free</button>`
          : `<button type="button" class="ff-start-btn" id="stagePrimaryBtn">🪙 Buy (${itemCost})</button>`;
      } else {
        primaryBtn = `<button type="button" class="lobby-btn" disabled style="opacity:0.6;">🔒 Need ${itemCost} 🪙</button>`;
      }
      actionsEl.innerHTML = primaryBtn;

      document.getElementById('stagePrimaryBtn')?.addEventListener('click', () => {
        // Re-read fresh progress every click so state is NEVER stale
        const liveProg = loadProgress();
        const liveOwned = isTempUnlockedItem(item.id) || (liveProg.unlockedItems || []).includes(item.id);
        const liveCost = getBundleItemCost(item);
        let toastMsg = '';

        if (liveOwned) {
          toggleEquipItem(item.id);
          const nowEq = (loadProgress().equippedItems || []).includes(item.id);
          if (nowEq) ensureExclusiveSlot(item.id);
          if (item.id.startsWith('board-')) {
            saveLobbyStagePrefs({ syncWithBoard: true, boardThemeId: nowEq ? item.id : 'default' });
          }
          toastMsg = nowEq ? `✅ Equipped ${item.name || item.title}!` : `Switched ${role} to Default`;
        } else if (!item.unlockLevel) {
          const res = buyStoreItem(item.id, liveCost, false);
          if (!res.ok) {
            showShopConfirmToast(`⚠️ Need ${liveCost} Coins.`);
            refreshShopCardStates();
            refreshBundleBanner();
            renderSelectedStage(item, false);
            return;
          }
          recruitTicker.textContent = `🛒 Purchased ${item.name || item.title} (${role})! Tap Equip anytime in Store.`;
          refreshShopCardStates();
          refreshBundleBanner();
          renderSelectedStage(item, false);
          safeRenderHUD();
          showRewardUnlockPopup({
            typeLabel: `${roleIcon} ${role}`,
            title: item.name || item.title,
            sub: `Purchased for ${liveCost} Coins! Tap Equip now or anytime from the Store.`,
            img: item.img || '',
            icon: roleIcon,
            equipLabel: '⚡ Equip',
            onEquip: () => {
              const cur = loadProgress();
              if (!(cur.equippedItems || []).includes(item.id)) {
                toggleEquipItem(item.id);
              }
              ensureExclusiveSlot(item.id);
              if (item.id.startsWith('board-')) {
                saveLobbyStagePrefs({ syncWithBoard: true, boardThemeId: item.id });
              }
              refreshShopCardStates();
              renderSelectedStage(item, false);
              showGlobalToast(`✅ Equipped ${item.name || item.title}!`);
              safeRenderHUD();
              refreshLobbyStage();
            }
          });
          return;
        }

        // Update ALL Store UI immediately BEFORE running any background Lobby/Cloud sync
        refreshShopCardStates();
        refreshBundleBanner();
        renderSelectedStage(item, false);
        if (toastMsg) showShopConfirmToast(toastMsg);
        safeRenderHUD();
        if (item.id.startsWith('board-')) refreshLobbyStage();
      });
    }

    grid.querySelectorAll('[data-select-item]').forEach((el) => {
      el.classList.toggle('is-selected', el.getAttribute('data-select-item') === item.id);
    });
  }

  function refreshShopCardStates() {
    const curProg = loadProgress();
    const curUnlocked = curProg.unlockedItems || [];
    const curEquipped = curProg.equippedItems || [];
    document.getElementById('shopCoinBalance').textContent = (curProg.coins ?? 0).toLocaleString('en-IN');
    grid.querySelectorAll('[data-select-item]').forEach((cardEl) => {
      const id = cardEl.getAttribute('data-select-item');
      const it = filteredItems.find((x) => x.id === id);
      if (!it) return;
      const cost = getBundleItemCost(it);
      const owned = isTempUnlockedItem(id) || curUnlocked.includes(id);
      const eq = curEquipped.includes(id);
      cardEl.classList.toggle('is-equipped', eq);
      const dot = cardEl.querySelector('.shop-ff-state-dot');
      if (dot) dot.textContent = eq ? '✅' : (owned ? '📦' : (it.unlockLevel ? '🔒' : ''));
      const priceEl = cardEl.querySelector('.shop-ff-price');
      if (priceEl) {
        priceEl.classList.toggle('is-owned', owned);
        priceEl.classList.toggle('is-locked', !owned && Boolean(it.unlockLevel));
        if (eq) priceEl.textContent = 'Equipped';
        else if (owned) priceEl.textContent = 'Owned';
        else if (it.unlockLevel) priceEl.textContent = `Lv.${it.unlockLevel} Free`;
        else priceEl.textContent = `🪙 ${cost}`;
      }
    });
  }

  grid.innerHTML = filteredItems.map((item) => {
    const itemCost = getBundleItemCost(item);
    const isOwned = isTempUnlockedItem(item.id) || unlocked.includes(item.id);
    const isEquipped = equipped.includes(item.id);
    const isSel = selectedItem && item.id === selectedItem.id;
    const role = item.role || (item.id.startsWith('board-') ? 'BOARD' : 'UNIT');
    const stateDot = isEquipped ? '✅' : (isOwned ? '📦' : (item.unlockLevel ? '🔒' : ''));
    const priceCls = isOwned ? 'is-owned' : (item.unlockLevel ? 'is-locked' : '');
    const priceTxt = isEquipped ? 'Equipped' : (isOwned ? 'Owned' : (item.unlockLevel ? `Lv.${item.unlockLevel} Free` : `🪙 ${itemCost}`));
    const mediaHtml = item.img
      ? `<img src="${item.img}" alt="${item.name || item.title}" loading="lazy" />`
      : `<span class="shop-emoji-badge">${item.icon || '🎖️'}</span>`;
    return `
      <button type="button" class="shop-ff-item ${isSel ? 'is-selected' : ''} ${isEquipped ? 'is-equipped' : ''}" data-select-item="${item.id}">
        <div class="shop-ff-media">
          ${mediaHtml}
          <span class="shop-ff-role-tag">${role}</span>
          <span class="shop-ff-state-dot">${stateDot}</span>
        </div>
        <div class="shop-ff-name">${item.name || item.title}</div>
        <div class="shop-ff-price ${priceCls}">${priceTxt}</div>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('[data-select-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-select-item');
      if (selectedShopItemId === id) return;
      selectedShopItemId = id;
      const item = filteredItems.find((x) => x.id === id);
      renderSelectedStage(item, true);
    });
  });

  shopModal.classList.remove('hidden');
  invalidateModalPauseCache();
  storePreview.start();
  renderSelectedStage(selectedItem, true);
}

// Store Animation Controls (Idle / Attack / Walk / 360° Auto-Spin)
document.querySelectorAll('[data-shop-anim]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.getAttribute('data-shop-anim') || 'idle';
    storePreview.playAnim(kind);
    document.querySelectorAll('[data-shop-anim]').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    if (kind === 'attack') {
      setTimeout(() => {
        if (storePreview.currentAnim === 'idle') {
          document.querySelectorAll('[data-shop-anim]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-shop-anim') === 'idle');
          });
        }
      }, 900);
    }
  });
});

document.getElementById('shopSpinToggleBtn')?.addEventListener('click', (e) => {
  const next = !storePreview.autoSpin;
  storePreview.setAutoSpin(next);
  e.currentTarget.classList.toggle('active', next);
});

window.addEventListener('resize', () => {
  if (shopModal && !shopModal.classList.contains('hidden')) {
    storePreview.resize();
  }
});

document.getElementById('resetDefaultSkinsBtn')?.addEventListener('click', () => {
  const p = loadProgress();
  p.equippedItems = (p.equippedItems || []).filter((id) => !getSkinSlotMatcher(id));
  saveProgress(p);
  renderHUD();
  openShop();
  recruitTicker.textContent = '🪖 Switched back to Default Army & Warzone Board! Owned skins stay unlocked.';
});

document.getElementById('openProfileBtn').addEventListener('click', openProfile);
document.getElementById('closeProfileBtn').addEventListener('click', () => {
  profileModal.classList.add('hidden');
  invalidateModalPauseCache();
});

document.getElementById('openShopBtn').addEventListener('click', openShop);
document.getElementById('railShopBtn').addEventListener('click', openShop);
document.getElementById('closeShopBtn').addEventListener('click', () => {
  storePreview.stop();
  shopModal.classList.add('hidden');
  invalidateModalPauseCache();
});
function showLockedBundleNotice(cat, pulse = false) {
  const prog = loadProgress();
  const pLevel = getPlayerLevelInfo(prog).level;
  const b = getThemeBundle(cat);
  if (!b) return;
  const left = Math.max(0, b.unlockLevel - pLevel);
  const pct = Math.max(4, Math.min(100, Math.round((pLevel / Math.max(1, b.unlockLevel)) * 100)));
  const msg = `🔒 ${b.icon} ${b.name} will be unlocked after Player Level ${b.unlockLevel} (You are Lv.${pLevel} • ${left} lvl left)`;
  const teaserEl = document.getElementById('shopUnlockTeaser');
  if (teaserEl) {
    teaserEl.innerHTML = `
      <span>${msg.replace(`Player Level ${b.unlockLevel}`, `<strong>Player Level ${b.unlockLevel}</strong>`)}</span>
      <div class="teaser-progress"><div class="teaser-fill" style="width:${pct}%;"></div></div>
    `;
    teaserEl.classList.remove('hidden');
    if (pulse) {
      teaserEl.classList.remove('lock-flash');
      void teaserEl.offsetWidth;
      teaserEl.classList.add('lock-flash');
    }
  }
  if (pulse && recruitTicker) recruitTicker.textContent = msg;
}

function restoreShopUnlockTeaser() {
  const teaserEl = document.getElementById('shopUnlockTeaser');
  if (!teaserEl) return;
  const nextInfo = getNextLockedBundle(loadProgress(), SHOP_ITEMS);
  if (nextInfo) {
    const nb = nextInfo.bundle;
    teaserEl.innerHTML = `
      <span>🔒 Next Store Theme: <strong>${nb.icon} ${nb.name}</strong> unlocks at <strong>Player Lv.${nb.unlockLevel}</strong> (${nextInfo.levelsRemaining} lvl left)</span>
      <div class="teaser-progress"><div class="teaser-fill" style="width:${nextInfo.progressPct}%;"></div></div>
    `;
    teaserEl.classList.remove('hidden', 'lock-flash');
  } else {
    teaserEl.classList.add('hidden');
  }
}

document.querySelectorAll('.shop-tab').forEach((tab) => {
  tab.addEventListener('mouseenter', () => {
    const cat = tab.dataset.shopCat || 'tactical';
    if (cat !== 'coins' && tab.classList.contains('locked-bundle')) {
      showLockedBundleNotice(cat, false);
    }
  });
  tab.addEventListener('mouseleave', () => {
    if (tab.classList.contains('locked-bundle') && !tab.dataset.tappedLock) {
      restoreShopUnlockTeaser();
    }
  });
  tab.addEventListener('click', () => {
    const cat = tab.dataset.shopCat || 'tactical';
    if (cat !== 'coins' && !isBundleUnlocked(cat, loadProgress(), SHOP_ITEMS)) {
      document.querySelectorAll('.shop-tab').forEach((t) => delete t.dataset.tappedLock);
      tab.dataset.tappedLock = '1';
      showLockedBundleNotice(cat, true);
      return;
    }
    document.querySelectorAll('.shop-tab').forEach((t) => delete t.dataset.tappedLock);
    activeShopCategory = cat;
    selectedShopItemId = '';
    openShop();
  });
});

let launchFromStart = false;

document.getElementById('openModeModalBtn').addEventListener('click', () => {
  launchFromStart = false;
  modeModal.classList.remove('hidden');
});
document.getElementById('closeModeModalBtn').addEventListener('click', () => {
  launchFromStart = false;
  modeModal.classList.add('hidden');
});

document.getElementById('railInviteBtn').addEventListener('click', () => {
  launchFromStart = true;
  selectedMode = 'online';
  updateModePill();
  onlineBox.classList.remove('hidden');
  modeModal.classList.remove('hidden');
});

document.querySelectorAll('.mode-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedMode = btn.dataset.mode;
    document.querySelectorAll('.mode-opt').forEach((b) => b.classList.toggle('active', b === btn));
    onlineBox.classList.toggle('hidden', selectedMode !== 'online');
    const squadBoxEl = document.getElementById('squadBox');
    if (squadBoxEl) squadBoxEl.classList.toggle('hidden', selectedMode !== 'squad');
    updateModePill();
    if (selectedMode !== 'online' && selectedMode !== 'squad') {
      modeModal.classList.add('hidden');
      if (launchFromStart) {
        launchFromStart = false;
        window.location.href = `game.html?mode=${selectedMode}`;
      }
    }
  });
});

document.getElementById('railInvitationsBtn').addEventListener('click', () => {
  renderInvitationsModal();
  invitationsModal.classList.remove('hidden');
});
document.getElementById('closeInvitationsBtn').addEventListener('click', () => invitationsModal.classList.add('hidden'));

async function runPlayerSearch(rawQuery, statusEl = recruitTicker) {
  const query = (rawQuery || '').trim();
  const qLower = query.toLowerCase();
  if (!qLower || qLower.length < 2) {
    statusEl.textContent = '⚠️ Enter an email or commander name to search.';
    return false;
  }

  const me = getUser();
  const cleanNoAt = qLower.replace(/^@+/, '');
  if ((me.username || '').toLowerCase() === cleanNoAt || (me.email || '').toLowerCase() === qLower || (me.name || '').toLowerCase() === qLower) {
    const p = loadProgress();
    const myRank = getRankForPoints(p.rankPoints || 0);
    openInspectProfile({
      name: me.name,
      email: me.email,
      avatar: me.avatar,
      rank: `${myRank.badge} ${myRank.title}`,
      online: true,
      level: p.unlockedLevel || 1,
      wins: (p.aiWins || 0) + (p.onlineWins || 0) || p.wins || 0,
      matches: p.totalMatches || p.wins || 0,
      coins: p.coins ?? 0,
      xp: p.rankPoints || 0,
      equippedItems: p.equippedItems || []
    });
    return true;
  }

  statusEl.textContent = `🔍 Searching for ${query}...`;
  const cloudPlayer = await resolvePlayerByIdentifier(query);
  if (cloudPlayer) {
    openInspectProfile(cloudPlayer);
    return true;
  }

  const friends = loadFriends();
  const found = friends.find(
    (f) =>
      (f.username || '').toLowerCase() === cleanNoAt ||
      (f.email || '').toLowerCase() === qLower ||
      (f.name || '').toLowerCase().includes(qLower)
  );
  if (found) {
    openInspectProfile(found);
    return true;
  }

  statusEl.textContent = `🔍 No player found for "${query}". Enter an exact 8-char @Username!`;
  return false;
}

const searchPlayerModal = document.getElementById('searchPlayerModal');
const searchModalInput = document.getElementById('searchModalInput');
const searchModalMsg = document.getElementById('searchModalMsg');

function openSearchPlayerModal() {
  if (!searchPlayerModal) return;
  if (searchModalMsg) searchModalMsg.textContent = '';
  if (searchModalInput) searchModalInput.value = document.getElementById('quickEmailInput')?.value || '';
  searchPlayerModal.classList.remove('hidden');
}

document.getElementById('closeSearchModalBtn')?.addEventListener('click', () => {
  searchPlayerModal?.classList.add('hidden');
});

document.getElementById('searchModalGoBtn')?.addEventListener('click', async () => {
  const ok = await runPlayerSearch(searchModalInput?.value || '', searchModalMsg || recruitTicker);
  if (ok) searchPlayerModal?.classList.add('hidden');
});

document.getElementById('oskKeyboard')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button.osk-key');
  if (!btn || !searchModalInput) return;
  const key = btn.getAttribute('data-key');
  const action = btn.getAttribute('data-action');
  if (key) {
    searchModalInput.value += key;
  } else if (action === 'backspace') {
    searchModalInput.value = searchModalInput.value.slice(0, -1);
  } else if (action === 'clear') {
    searchModalInput.value = '';
    if (searchModalMsg) searchModalMsg.textContent = '';
  } else if (action === 'space') {
    searchModalInput.value += ' ';
  } else if (action === 'gmail') {
    if (!searchModalInput.value.includes('@')) searchModalInput.value += '@gmail.com';
  } else if (action === 'search') {
    const ok = await runPlayerSearch(searchModalInput.value, searchModalMsg || recruitTicker);
    if (ok) searchPlayerModal?.classList.add('hidden');
  }
});

window.addEventListener('keydown', async (e) => {
  if (!searchPlayerModal || searchPlayerModal.classList.contains('hidden')) return;
  if (e.key === 'Escape') {
    searchPlayerModal.classList.add('hidden');
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    searchModalInput.value = searchModalInput.value.slice(0, -1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const ok = await runPlayerSearch(searchModalInput.value, searchModalMsg || recruitTicker);
    if (ok) searchPlayerModal.classList.add('hidden');
  } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    searchModalInput.value += e.key;
  }
});

document.getElementById('quickInviteBtn').addEventListener('click', async () => {
  const inputVal = document.getElementById('quickEmailInput')?.value.trim() || '';
  if (isCoarsePointer || window.innerHeight <= 520 || !inputVal) {
    openSearchPlayerModal();
    return;
  }
  await runPlayerSearch(inputVal, recruitTicker);
});

let searchTimerId = null;
let searchSecs = 0;
let cancelQueueFn = null;

async function startMatchmakingUI() {
  const me = getUser();
  if (!me?.email || String(me.email).toLowerCase().includes('guest')) {
    showGlobalToast('⚠️ Please sign in with Google/Email to play Online matches!', true);
    return;
  }
  const modal = document.getElementById('matchmakingModal');
  const timerEl = document.getElementById('matchSearchTimer');
  searchSecs = 0;
  timerEl.textContent = '00:00';
  modal.classList.remove('hidden');
  clearInterval(searchTimerId);
  searchTimerId = setInterval(() => {
    searchSecs++;
    const m = String(Math.floor(searchSecs / 60)).padStart(2, '0');
    const s = String(searchSecs % 60).padStart(2, '0');
    timerEl.textContent = `${m}:${s}`;
  }, 1000);

  if (cancelQueueFn) cancelQueueFn();
  cancelQueueFn = await joinMatchmakingQueue(getUser(), getMyMatchMeta(), ({ matchId, side }) => {
    clearInterval(searchTimerId);
    modal.classList.add('hidden');
    window.location.href = `game.html?mode=online&matchId=${encodeURIComponent(matchId)}&side=${side || 'w'}`;
  });
}

document.getElementById('cancelMatchSearchBtn').addEventListener('click', () => {
  clearInterval(searchTimerId);
  if (cancelQueueFn) {
    cancelQueueFn();
    cancelQueueFn = null;
  }
  if (squadQueueCancel) {
    squadQueueCancel();
    squadQueueCancel = null;
  }
  document.getElementById('matchmakingModal').classList.add('hidden');
});

document.getElementById('randomMatchBtn').addEventListener('click', () => {
  modeModal.classList.add('hidden');
  startMatchmakingUI();
});

function showInviteToastIfAny() {
  const inv = loadInvites();
  const toast = document.getElementById('inviteToast');
  if (!inv.incoming.length || !toast) return;
  const first = inv.incoming[0];
  document.getElementById('inviteToastText').textContent = `✉️ ${first.name} invited you! (${first.type})`;
  toast.classList.remove('hidden');

  document.getElementById('toastAcceptBtn').onclick = () => {
    const data = loadInvites();
    data.incoming = data.incoming.filter((x) => x.id !== first.id);
    saveInvites(data);
    updateInviteBadge();
    toast.classList.add('hidden');
    recruitTicker.textContent = `✅ Accepted invite from ${first.name}! (Part 4 online sync ready)`;
  };
  document.getElementById('toastDeclineBtn').onclick = () => {
    toast.classList.add('hidden');
  };
}

document.getElementById('modalSendInviteBtn').addEventListener('click', async () => {
  const idInput = document.getElementById('modalEmailInput').value.trim();
  if (!idInput) {
    onlineStatusMsg.textContent = '⚠️ Please enter friend @Username (8 chars).';
    onlineStatusMsg.classList.remove('hidden');
    return;
  }
  onlineStatusMsg.textContent = `🔍 Looking up ${idInput}...`;
  onlineStatusMsg.classList.remove('hidden');
  const target = await resolvePlayerByIdentifier(idInput);
  if (!target || !target.email) {
    onlineStatusMsg.textContent = `⚠️ No player found for "${idInput}".`;
    return;
  }
  const email = target.email;
  const displayTag = target.username ? `@${target.username}` : target.name || idInput;
  recordSentInvite(displayTag, 'match', 'Online 1v1');
  onlineStatusMsg.textContent = `✉️ Invite sent to ${displayTag}! Waiting for them to accept...`;
  const res = await sendCloudInvite(getUser(), email, getMyMatchMeta());
  if (res && res.matchId) {
    listenMatchReady(res.matchId, () => {
      window.location.href = `game.html?mode=online&matchId=${encodeURIComponent(res.matchId)}&side=w`;
    });
  }
});

document.getElementById('toggleAddFriendBtn').addEventListener('click', () => addFriendModal.classList.remove('hidden'));
document.getElementById('closeAddFriendBtn').addEventListener('click', () => addFriendModal.classList.add('hidden'));
document.getElementById('addFriendBtn').addEventListener('click', async () => {
  const raw = document.getElementById('addFriendEmail').value.trim();
  if (!raw) return;
  const target = await resolvePlayerByIdentifier(raw);
  if (!target || !target.email) {
    recruitTicker.textContent = `⚠️ Player "${raw}" not found. Check 8-char @Username!`;
    return;
  }
  const friends = loadFriends();
  friends.unshift({
    name: target.name || target.username || raw,
    username: target.username || '',
    email: target.email,
    rank: target.rank || '🔰 Recruit',
    online: Boolean(target.online)
  });
  localStorage.setItem('soldierChessFriends_v1', JSON.stringify(friends));
  document.getElementById('addFriendEmail').value = '';
  addFriendModal.classList.add('hidden');
  renderFriends();
  recruitTicker.textContent = `✅ Added ${target.username ? '@' + target.username : target.name} to Friends!`;
});

deployPlayBtn.addEventListener('click', () => {
  // Launch the already-selected mode directly without re-opening the Mode Selection popup!
  modeModal.classList.add('hidden');
  if (selectedMode === 'ai' || selectedMode === 'pvp') {
    window.location.href = `game.html?mode=${selectedMode}`;
    return;
  }
  if (selectedMode === 'online') {
    startMatchmakingUI();
    return;
  }
  if (selectedMode === 'squad') {
    document.getElementById('findSquadMatchBtn')?.click();
    return;
  }
  window.location.href = 'game.html?mode=ai';
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('soldierChessUser');
  window.location.href = 'index.html';
});

function tryLockLandscape() {
  if (window.innerWidth <= 950 && screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}
window.addEventListener('pointerdown', tryLockLandscape);

function updateDailyBadges() {
  const daily = getDailyLoginStatus();
  const missions = loadDailyMissions();
  const quests = getCardQuestsStatus();
  const cardState = loadCardState();
  const totalOwnedCards = Object.values(cardState.inventory || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const totalReadyCards = quests.reduce((s, q) => s + (q.readyCount || 0), 0);
  const hasMissionClaim = missions.some((m) => m.completed && !m.claimed);
  const hasQuestClaim = totalReadyCards > 0;
  const dailyBtn = document.getElementById('railDailyBtn');
  const missionBtn = document.getElementById('railMissionsBtn');
  const cardsBtn = document.getElementById('railCardsBtn');
  const cardsLbl = document.getElementById('cardsRailLabel');
  if (dailyBtn) dailyBtn.classList.toggle('has-alert', daily.canClaim || hasQuestClaim || hasMissionClaim);
  if (missionBtn) missionBtn.classList.toggle('has-alert', hasMissionClaim);
  if (cardsBtn) cardsBtn.classList.toggle('has-alert', hasQuestClaim);
  if (cardsLbl) {
    cardsLbl.textContent = totalReadyCards > 0
      ? `Cards (+${totalReadyCards})`
      : (totalOwnedCards > 0 ? `Cards (${totalOwnedCards})` : 'Cards');
  }
}

function openInspectProfile(friend) {
  const modal = document.getElementById('inspectProfileModal');
  if (!modal) return;
  const lvl = friend.level || 1;
  const wins = friend.wins || 0;
  const matches = friend.matches || wins;
  const winRate = matches > 0 ? Math.min(100, Math.round((wins / matches) * 100)) : 0;
  const coins = friend.coins ?? 0;
  const xp = friend.xp ?? 0;

  document.getElementById('inspectAvatar').src = (!friend.avatar || friend.avatar === 'assets/general-king.jpg') ? 'assets/app-icon.png' : friend.avatar;
  applyBannerClass(document.getElementById('inspectBannerHead'), friend.bannerId || 'banner_olive');
  const inspectBioEl = document.getElementById('inspectBio');
  if (inspectBioEl) {
    inspectBioEl.textContent = friend.bio ? `"${friend.bio}"` : '';
    inspectBioEl.classList.toggle('hidden', !friend.bio);
  }
  document.getElementById('inspectName').textContent = `${friend.name} ${friend.online ? '🟢' : '⚫'}`;
  document.getElementById('inspectEmail').textContent = friend.username ? `@${friend.username}` : 'ID Hidden (No username set)';
  document.getElementById('inspectRankStats').textContent = `Rank: ${friend.rank} • Level ${lvl} / ${MAX_LEVELS} • Coins: ${coins}`;

  document.getElementById('inspectStatsGrid').innerHTML = `
    <div class="stat-box"><strong>${matches}</strong><span>Matches</span></div>
    <div class="stat-box"><strong>${wins}</strong><span>Wins</span></div>
    <div class="stat-box"><strong>${winRate}%</strong><span>Win Rate</span></div>
    <div class="stat-box"><strong>${lvl}</strong><span>Level</span></div>
    <div class="stat-box"><strong>${coins}</strong><span>Coins</span></div>
    <div class="stat-box"><strong>${xp}</strong><span>Score XP</span></div>
  `;

  const eq = Array.isArray(friend.equippedItems) ? friend.equippedItems : [];
  const loadoutEl = document.getElementById('inspectLoadout');
  if (eq.length) {
    loadoutEl.innerHTML = eq.map((id) => {
      const item = SHOP_ITEMS.find((s) => s.id === id);
      return `<span class="loadout-chip">${item ? item.title : id}</span>`;
    }).join('');
  } else {
    loadoutEl.innerHTML = '<span style="color:#94a3b8;font-size:0.78rem;">Default Tactical Gear</span>';
  }

  document.getElementById('inspectChallengeBtn').onclick = async () => {
    recordSentInvite(friend.email, 'match', 'Online 1v1');
    modal.classList.add('hidden');
    recruitTicker.textContent = `✉️ Live challenge sent to ${friend.name} (${friend.email})!`;
    const res = await sendCloudInvite(getUser(), friend.email, getMyMatchMeta());
    if (res && res.matchId) {
      listenMatchReady(res.matchId, () => {
        window.location.href = `game.html?mode=online&matchId=${encodeURIComponent(res.matchId)}&side=w`;
      });
    }
  };

  const inspGiftBtn = document.getElementById('inspectGiftBtn');
  if (inspGiftBtn) {
    inspGiftBtn.onclick = () => {
      modal.classList.add('hidden');
      openGiftModal(friend.username ? `@${friend.username}` : (friend.email || ''));
    };
  }
  const inspChatBtn = document.getElementById('inspectChatBtn');
  if (inspChatBtn) {
    inspChatBtn.onclick = () => {
      modal.classList.add('hidden');
      openLobbyChat('dm', friend.email || (friend.username ? `@${friend.username}` : ''), friend);
    };
  }

  modal.classList.remove('hidden');
  warzoneAudio.play('popup');
}

document.getElementById('closeInspectBtn').addEventListener('click', () => {
  document.getElementById('inspectProfileModal').classList.add('hidden');
});

let activeRewardsTab = 'daily';

function renderRewardsStatsRow() {
  const row = document.getElementById('rewardsStatsRow');
  if (!row) return;
  const p = loadProgress();
  row.innerHTML = `
    <div class="rewards-stat-chip"><strong>${p.loginDays || 0}</strong>Login Days</div>
    <div class="rewards-stat-chip"><strong>${p.bestAiWinStreak || p.aiWinStreak || 0}</strong>AI Streak</div>
    <div class="rewards-stat-chip"><strong>${p.onlineWins || 0}</strong>Online Wins</div>
    <div class="rewards-stat-chip"><strong>${p.squadWins || 0}</strong>Adv Wins</div>
    <div class="rewards-stat-chip"><strong>${p.totalCaptures || 0}</strong>Captures</div>
  `;
}

function renderCardQuestsList() {
  const list = document.getElementById('cardQuestsList');
  if (!list) return;
  const quests = getCardQuestsStatus();
  list.innerHTML = quests.map((q) => {
    const pct = Math.min(100, Math.round((q.current / q.target) * 100));
    const btnHtml = q.readyCount > 0
      ? `<button class="lobby-btn" data-claim-quest="${q.id}" style="background:rgba(34,197,94,0.24);border-color:#22c55e;color:#86efac;font-size:11px;padding:5px 9px;">🎁 Claim +${q.readyCount}</button>`
      : `<button class="lobby-btn" disabled style="opacity:0.6;font-size:11px;padding:5px 8px;">${q.current}/${q.target}</button>`;
    return `
      <div class="cq-row rarity-${q.def?.rarity || 'common'}">
        <div class="cq-info">
          <div class="cq-title">${q.def?.icon || '🃏'} ${q.def?.name || q.id} <span style="font-size:10px;color:#94a3b8;text-transform:uppercase;">(${q.def?.rarity || 'common'} • Repeatable)</span></div>
          <div class="cq-label">Earn: ${q.label} • Claimed ×${q.claimedCount}</div>
          <div class="cq-bar"><div class="cq-fill" style="width:${pct}%"></div></div>
          <div class="cq-meta">${q.current} / ${q.target}${q.readyCount > 0 ? ` • ${q.readyCount} ready!` : ''}</div>
        </div>
        ${btnHtml}
      </div>
    `;
  }).join('');

  if (!list.dataset.boundQuestClick) {
    list.dataset.boundQuestClick = '1';
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-claim-quest]');
      if (!btn || btn.disabled) return;
      btn.disabled = true;
      const cid = btn.getAttribute('data-claim-quest');
      const res = claimCardQuest(cid);
      if (res.ok) {
        const msg = `🃏 Claimed +${res.count} ${res.card.icon} ${res.card.name} Card${res.count > 1 ? 's' : ''}!`;
        renderCardQuestsList();
        renderCardsModal();
        updateDailyBadges();
        recruitTicker.textContent = msg;
        showRewardUnlockPopup({
          typeLabel: 'POWER CARD',
          title: `${res.card.name} ×${res.count}`,
          sub: `${res.card.desc || 'Adventure Power Card'} • Equip for Adventure now or anytime in Cards.`,
          icon: res.card.icon || '🃏',
          equipLabel: '⚡ Equip',
          onEquip: () => {
            const st = loadCardState();
            if (!(st.loadout || []).includes(res.card.id)) toggleCardLoadout(res.card.id);
            renderCardsModal();
            showGlobalToast(`✅ Equipped ${res.card.name}!`);
          }
        });
      } else {
        renderCardQuestsList();
      }
    });
  }
}

function renderRewardsMissionsInto(elId) {
  const list = document.getElementById(elId);
  if (!list) return;
  const missions = loadDailyMissions();
  list.innerHTML = missions.map((m) => {
    const pct = Math.round((m.current / m.target) * 100);
    let actionHtml = '';
    if (m.claimed) {
      actionHtml = `<button class="lobby-btn" disabled style="opacity:0.55;">✅ Claimed</button>`;
    } else if (m.completed) {
      actionHtml = `<button class="lobby-btn" data-claim-mission="${m.id}" style="background:rgba(34,197,94,0.24);border-color:#22c55e;color:#86efac;">Claim +${m.reward} 🪙</button>`;
    } else {
      actionHtml = `<button class="lobby-btn" disabled style="opacity:0.65;">+${m.reward} 🪙</button>`;
    }
    return `
      <div class="mission-card">
        <div class="mission-info">
          <div class="mission-title">${m.icon} ${m.title}</div>
          <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
          <div class="mission-meta">Progress: ${m.current} / ${m.target}</div>
        </div>
        ${actionHtml}
      </div>
    `;
  }).join('');
  list.querySelectorAll('[data-claim-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      btn.disabled = true;
      const id = btn.getAttribute('data-claim-mission');
      const res = claimDailyMission(id);
      if (res.ok) {
        const msg = `🎯 Mission complete! +${res.reward} Military Coins added!`;
        // Refresh modal UI FIRST for instant confirmation
        renderMissionsModal();
        renderRewardsMissionsInto('rewardsMissionsList');
        updateDailyBadges();
        showGlobalToast(msg);
        recruitTicker.textContent = msg;
        try { renderHUD(); } catch (_) {}
      } else {
        renderRewardsMissionsInto(elId);
      }
    });
  });
}

function switchRewardsTab(tab) {
  activeRewardsTab = (typeof tab === 'string' && (tab === 'daily' || tab === 'quests' || tab === 'missions')) ? tab : 'daily';
  document.querySelectorAll('#rewardsTabs [data-rw-tab]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-rw-tab') === activeRewardsTab);
  });
  document.getElementById('rewardsTabDaily')?.classList.toggle('hidden', activeRewardsTab !== 'daily');
  document.getElementById('rewardsTabQuests')?.classList.toggle('hidden', activeRewardsTab !== 'quests');
  document.getElementById('rewardsTabMissions')?.classList.toggle('hidden', activeRewardsTab !== 'missions');
  if (activeRewardsTab === 'daily') renderRewardsStatsRow();
  else if (activeRewardsTab === 'quests') renderCardQuestsList();
  else renderRewardsMissionsInto('rewardsMissionsList');
}

document.querySelectorAll('#rewardsTabs [data-rw-tab]').forEach((btn) => {
  btn.addEventListener('click', () => switchRewardsTab(btn.getAttribute('data-rw-tab')));
});

function renderDailyLoginModal() {
  const status = getDailyLoginStatus();
  const sub = document.getElementById('dailyStreakSub');
  const claimBtn = document.getElementById('claimDailyBtn');
  if (!claimBtn) return;

  const rewards = Array.isArray(status.rewards) ? status.rewards : DAILY_LOGIN_STREAK_REWARDS;
  let strip = document.getElementById('dailyStreakStrip');
  if (!strip && sub && sub.parentElement) {
    strip = document.createElement('div');
    strip.id = 'dailyStreakStrip';
    strip.style.cssText = 'display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0 6px;';
    sub.parentElement.appendChild(strip);
  }
  if (strip) {
    strip.innerHTML = rewards.map((amt, i) => {
      const day = i + 1;
      const claimed = status.canClaim ? day < status.streakDay : day <= status.streakDay;
      const isToday = status.canClaim && day === status.streakDay;
      const isBig = day === rewards.length;
      const bg = isToday
        ? 'linear-gradient(180deg,rgba(250,204,21,0.32),rgba(180,83,9,0.28))'
        : claimed
          ? 'rgba(34,197,94,0.18)'
          : 'rgba(15,23,42,0.58)';
      const border = isToday ? '#facc15' : claimed ? '#22c55e' : 'rgba(148,163,184,0.25)';
      return `<div style="background:${bg};border:1.5px solid ${border};border-radius:10px;padding:6px 3px;text-align:center;line-height:1.18;">
        <div style="font-size:0.65rem;font-weight:700;color:${isToday ? '#fde047' : '#94a3b8'};">D${day}</div>
        <div style="font-size:0.78rem;margin:2px 0;">${claimed ? '✅' : (isBig ? '🎁' : '🪙')}</div>
        <div style="font-size:0.68rem;font-weight:800;color:#f8fafc;">${formatCoinsCompact(amt)}</div>
        ${isBig ? '<div style="font-size:0.56rem;color:#fde047;font-weight:700;">+CARD</div>' : ''}
      </div>`;
    }).join('');
  }

  if (sub) {
    sub.textContent = status.canClaim
      ? `Day ${status.streakDay}/7 Streak • Claim +${status.todayReward.toLocaleString('en-IN')} Coins${status.grantsCardToday ? ' + FREE Power Card!' : ' today!'}`
      : `Day ${status.streakDay}/7 claimed! Come back tomorrow to keep your streak alive.`;
  }

  claimBtn.disabled = !status.canClaim;
  claimBtn.textContent = status.canClaim
    ? `🎁 Claim Day ${status.streakDay}: +${status.todayReward.toLocaleString('en-IN')} Coins${status.grantsCardToday ? ' + Card' : ''}`
    : '✅ Claimed Today';
}

function openDailyLoginModal(tab = 'daily') {
  renderDailyLoginModal();
  switchRewardsTab(typeof tab === 'string' ? tab : 'daily');
  document.getElementById('dailyLoginModal').classList.remove('hidden');
  invalidateModalPauseCache();
}

function renderMissionsModal() {
  const missions = loadDailyMissions();
  const list = document.getElementById('missionsList');
  if (!list) return;

  list.innerHTML = missions.map((m) => {
    const pct = Math.round((m.current / m.target) * 100);
    let actionHtml = '';
    if (m.claimed) {
      actionHtml = `<button class="lobby-btn" disabled style="opacity:0.55;">✅ Claimed</button>`;
    } else if (m.completed) {
      actionHtml = `<button class="lobby-btn" data-claim-mission="${m.id}" style="background:rgba(34,197,94,0.24);border-color:#22c55e;color:#86efac;">Claim +${m.reward} 🪙</button>`;
    } else {
      actionHtml = `<button class="lobby-btn" disabled style="opacity:0.65;">+${m.reward} 🪙</button>`;
    }
    return `
      <div class="mission-card">
        <div class="mission-info">
          <div class="mission-title">${m.icon} ${m.title}</div>
          <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
          <div class="mission-meta">Progress: ${m.current} / ${m.target}</div>
        </div>
        ${actionHtml}
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-claim-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      btn.disabled = true;
      const id = btn.getAttribute('data-claim-mission');
      const res = claimDailyMission(id);
      if (res.ok) {
        const msg = `🎯 Mission complete! +${res.reward} Military Coins added!`;
        renderMissionsModal();
        renderRewardsMissionsInto('rewardsMissionsList');
        updateDailyBadges();
        showGlobalToast(msg);
        recruitTicker.textContent = msg;
        try { renderHUD(); } catch (_) {}
      } else {
        renderMissionsModal();
      }
    });
  });
}

function openMissionsModal() {
  renderMissionsModal();
  document.getElementById('missionsModal').classList.remove('hidden');
  invalidateModalPauseCache();
}

document.getElementById('railDailyBtn').addEventListener('click', () => openDailyLoginModal('daily'));
document.getElementById('closeDailyBtn').addEventListener('click', () => {
  document.getElementById('dailyLoginModal').classList.add('hidden');
  invalidateModalPauseCache();
});
document.getElementById('claimDailyBtn').addEventListener('click', () => {
  const claimBtn = document.getElementById('claimDailyBtn');
  if (claimBtn) claimBtn.disabled = true;
  const res = claimDailyLoginReward();
  if (res.ok) {
    const cardNote = res.bonusCard ? ` + ${res.bonusCard.icon} ${res.bonusCard.name} Card!` : '';
    const msg = `🎁 Daily Reward Claimed: +${res.amount} Coins${cardNote}`;
    // Update modal UI FIRST for instant confirmation
    renderDailyLoginModal();
    renderRewardsStatsRow();
    updateDailyBadges();
    showGlobalToast(msg);
    recruitTicker.textContent = msg;
    try { renderHUD(); } catch (_) {}
  } else {
    renderDailyLoginModal();
  }
});

// ==================== POWER CARDS MODAL (ADVENTURE EQUIP + REPEATABLE EARNING) ====================
const cardsModal = document.getElementById('cardsModal');
function renderCardsModal() {
  const state = loadCardState();
  const inv = state.inventory || {};
  const loadout = state.loadout || [];
  const quests = getCardQuestsStatus();
  const questById = Object.fromEntries(quests.map((q) => [q.id, q]));
  const totalOwned = CARD_DEFS.reduce((s, c) => s + (TEMP_UNLOCK_ALL_FOR_TESTING ? Math.max(inv[c.id] || 0, 10) : (inv[c.id] || 0)), 0);
  const totalReady = quests.reduce((s, q) => s + (q.readyCount || 0), 0);

  const loadEl = document.getElementById('cardsLoadoutStatus');
  const mileEl = document.getElementById('cardsMilestoneStatus');
  const deckEl = document.getElementById('cardsLoadoutDeck');
  const gridEl = document.getElementById('cardsGrid');
  if (loadEl) loadEl.textContent = `🃏 Owned: ${totalOwned} • Poker Hand: ${loadout.length} / ${MAX_CARD_LOADOUT} Equipped`;
  if (deckEl) {
    const slots = [];
    for (let i = 0; i < MAX_CARD_LOADOUT; i++) {
      const cid = loadout[i];
      const def = cid ? CARD_DEFS.find((x) => x.id === cid) : null;
      const spread = i - (MAX_CARD_LOADOUT - 1) / 2;
      const deg = (spread * 10).toFixed(1);
      const lift = Math.round(Math.abs(spread) * 6);
      if (def) {
        const stars = def.rarity === 'epic' ? '★★★' : (def.rarity === 'rare' ? '★★' : '★');
        slots.push(`
          <div class="ld-card rarity-${def.rarity}" style="--ld-deg:${deg}deg;--ld-y:${lift}px;" title="${def.name}: ${def.desc}">
            <span class="ld-top"><span>${def.tag || 'CARD'}</span><span>⏱${def.recoilSec || 20}s</span></span>
            <span class="ld-ico">${def.icon}</span>
            <span class="ld-name">${def.name}</span>
            <span class="ld-stars">${stars}</span>
          </div>
        `);
      } else {
        slots.push(`
          <div class="ld-card ld-empty" style="--ld-deg:${deg}deg;--ld-y:${lift}px;">
            <span class="ld-ico" style="opacity:0.4;">＋</span>
            <span class="ld-name">Slot ${i + 1}</span>
          </div>
        `);
      }
    }
    deckEl.innerHTML = `<div class="ld-label">Your Equipped 3-Card Hand</div><div class="ld-fan">${slots.join('')}</div>`;
  }
  if (mileEl) {
    mileEl.textContent = TEMP_UNLOCK_ALL_FOR_TESTING
      ? '🧪 TEST MODE: All 10 cards unlocked (×10)!'
      : (totalReady > 0
        ? `🎁 ${totalReady} Card${totalReady > 1 ? 's' : ''} Ready to Claim!`
        : '♻️ Repeatable Criteria — No Daily Limit!');
  }
  if (!gridEl) return;

  gridEl.innerHTML = CARD_DEFS.map((c) => {
    const count = TEMP_UNLOCK_ALL_FOR_TESTING ? Math.max(inv[c.id] || 0, 10) : (inv[c.id] || 0);
    const isEq = loadout.includes(c.id);
    const q = questById[c.id];
    const pct = q ? Math.min(100, Math.round((q.current / q.target) * 100)) : 0;
    const reqHtml = q ? `
      <div class="tcard-quest">
        <div class="tcard-quest-txt">♻️ ${q.label} <strong>(${q.current}/${q.target})</strong></div>
        <div class="tcard-quest-bar"><i style="width:${pct}%;"></i></div>
      </div>
    ` : '';
    const claimBtn = q && q.readyCount > 0
      ? `<button type="button" class="lobby-btn tcard-claim-btn" data-card-claim="${c.id}">🎁 Claim +${q.readyCount}</button>`
      : '';
    const equipTxt = count <= 0 ? '🔒 Need Card' : (isEq ? '✅ Equipped' : '⚔️ Equip');
    const stars = c.rarity === 'epic' ? '★★★' : (c.rarity === 'rare' ? '★★' : '★');
    const durBadge = c.durationTurns ? `${c.durationTurns}T` : 'INST';
    const recoilSec = c.recoilSec || 20;
    return `
      <div class="tcard-item poke-tcg-card rarity-${c.rarity} ${isEq ? 'equipped' : ''}" data-card-id="${c.id}">
        ${isEq ? '<span class="tcg-eq-ribbon">EQUIPPED</span>' : ''}
        <div class="tcg-top-bar">
          <span class="tcg-title">${c.name}</span>
          <span class="tcg-count">×${count}</span>
        </div>
        <div class="tcg-art-box">
          <span class="tcg-recoil-pill">⏱ ${recoilSec}s</span>
          <span class="tcg-dur-pill">${durBadge}</span>
          <span class="tcg-art-glyph" aria-hidden="true">${c.icon}</span>
          <span class="tcg-rarity-pill">${(c.tag || c.rarity).toUpperCase()} • ${stars}</span>
        </div>
        <div class="tcg-desc">${c.desc}</div>
        ${reqHtml}
        <div class="tcard-actions">
          ${claimBtn}
          <button type="button" class="lobby-btn tcg-equip-btn" data-card-toggle="${c.id}" ${count <= 0 ? 'disabled' : ''}>${equipTxt}</button>
        </div>
      </div>
    `;
  }).join('');

  if (!gridEl.dataset.boundCardsActions) {
    gridEl.dataset.boundCardsActions = '1';
    gridEl.addEventListener('click', (e) => {
      const claimEl = e.target.closest('[data-card-claim]');
      if (claimEl) {
        if (claimEl.disabled) return;
        claimEl.disabled = true;
        const res = claimCardQuest(claimEl.getAttribute('data-card-claim'));
        if (res.ok) {
          const msg = `🃏 Claimed +${res.count} ${res.card.icon} ${res.card.name} Card${res.count > 1 ? 's' : ''}!`;
          renderCardsModal();
          renderCardQuestsList();
          recruitTicker.textContent = msg;
          showRewardUnlockPopup({
            typeLabel: 'POWER CARD',
            title: `${res.card.name} ×${res.count}`,
            sub: `${res.card.desc || 'Adventure Power Card'} • Equip for Adventure now or anytime in Cards.`,
            icon: res.card.icon || '🃏',
            equipLabel: '⚡ Equip',
            onEquip: () => {
              const st = loadCardState();
              if (!(st.loadout || []).includes(res.card.id)) toggleCardLoadout(res.card.id);
              renderCardsModal();
              showGlobalToast(`✅ Equipped ${res.card.name}!`);
            }
          });
        } else {
          renderCardsModal();
        }
        return;
      }
      const toggleEl = e.target.closest('[data-card-toggle]');
      if (!toggleEl || toggleEl.disabled) return;
      const cid = toggleEl.getAttribute('data-card-toggle');
      const prevLen = (loadCardState().loadout || []).length;
      const nextState = toggleCardLoadout(cid);
      const nowEq = nextState.loadout.includes(cid);
      const def = getCardDef(cid);
      renderCardsModal();
      updateDailyBadges();
      if (def) {
        showGlobalToast(
          nowEq
            ? (prevLen >= MAX_CARD_LOADOUT
                ? `🔄 Swapped into Hand: ${def.icon} ${def.name} (${nextState.loadout.length}/${MAX_CARD_LOADOUT})`
                : `✅ Equipped ${def.icon} ${def.name} (${nextState.loadout.length}/${MAX_CARD_LOADOUT})`)
            : `Removed ${def.icon} ${def.name} (${nextState.loadout.length}/${MAX_CARD_LOADOUT})`
        );
      }
    });
  }
  updateDailyBadges();
}

document.getElementById('buyCardCrateBtn')?.addEventListener('click', () => {
  const res = spendCoins(CARD_CRATE_COST);
  if (!res.ok) {
    showGlobalToast(`⚠️ Need ${CARD_CRATE_COST.toLocaleString()} Coins to open a Power Card Crate!`, true, 3000);
    return;
  }
  const card = grantRandomCard('store-crate');
  renderCardsModal();
  renderHUD();
  updateDailyBadges();
  recruitTicker.textContent = `🎁 Opened Supply Crate (-${CARD_CRATE_COST.toLocaleString()} Coins) → ${card.icon} ${card.name}!`;
  showRewardUnlockPopup({
    typeLabel: 'SUPPLY CRATE',
    title: `${card.name}`,
    sub: `-${CARD_CRATE_COST.toLocaleString()} Coins • ${card.desc || 'Adventure Power Card'} • Ready to equip!`,
    icon: card.icon || '🃏',
    equipLabel: '⚡ Equip',
    onEquip: () => {
      const st = loadCardState();
      if (!(st.loadout || []).includes(card.id)) toggleCardLoadout(card.id);
      renderCardsModal();
      showGlobalToast(`✅ Equipped ${card.name}!`);
    }
  });
});

function openCardsModal() {
  renderCardsModal();
  const crateBtn = document.getElementById('buyCardCrateBtn');
  if (crateBtn) crateBtn.textContent = `🎁 Supply Crate (${CARD_CRATE_COST.toLocaleString()} 🪙)`;
  cardsModal?.classList.remove('hidden');
  invalidateModalPauseCache();
}

document.getElementById('railCardsBtn')?.addEventListener('click', openCardsModal);
document.getElementById('openCardsFromSquadBtn')?.addEventListener('click', () => {
  modeModal.classList.add('hidden');
  openCardsModal();
});
document.getElementById('closeCardsBtn')?.addEventListener('click', () => {
  cardsModal?.classList.add('hidden');
  invalidateModalPauseCache();
});

// ==================== FLEXIBLE SQUAD MANAGEMENT (1v1 / 2v2 / 3v3, MAX 3 KINGS) ====================
function getLocalSquadMembers(sq) {
  if (!sq) return [];
  if (Array.isArray(sq.members) && sq.members.length) return sq.members.filter(Boolean);
  return [sq.leader, sq.partner].filter(Boolean);
}

function updateSquadUI() {
  document.querySelectorAll('#squadSizeRow .squad-size-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.getAttribute('data-sq-size')) === selectedSquadSize);
  });
  const partnerRow = document.getElementById('partnerInviteRow');
  const findBtn = document.getElementById('findSquadMatchBtn');
  const statusEl = document.getElementById('squadPartnerStatus');
  const leaveBtn = document.getElementById('leaveSquadBtn');
  const mems = getLocalSquadMembers(currentSquad);
  const myEmail = (getUser().email || '').toLowerCase();
  const others = mems.filter((m) => (m.email || '').toLowerCase() !== myEmail);
  const needPartners = Math.max(0, selectedSquadSize - 1);
  const leadEmail = (currentSquad?.leader?.email || myEmail).toLowerCase();
  const amLeader = !currentSquad?.id || leadEmail === myEmail;

  if (findBtn) {
    findBtn.textContent = amLeader
      ? `🎲 Find Random ${selectedSquadSize}v${selectedSquadSize} Match`
      : '⏳ Waiting for Team Lead...';
    findBtn.disabled = !amLeader;
  }
  const sendTeamBtn = document.getElementById('sendTeamInviteBtn');
  if (sendTeamBtn) sendTeamBtn.disabled = !amLeader;
  if (partnerRow) {
    partnerRow.classList.toggle('hidden', !amLeader || selectedSquadSize === 1 || others.length >= needPartners);
  }
  if (leaveBtn) leaveBtn.classList.toggle('hidden', !currentSquad?.id);

  // Render Squad Members list with Team Lead badge & Shift Lead button
  const listEl = document.getElementById('squadMembersList');
  if (listEl) {
    if (mems.length <= 1) {
      listEl.innerHTML = '';
    } else {
      listEl.innerHTML = mems.map((m) => {
        const mEmail = (m.email || '').toLowerCase();
        const isLead = mEmail === leadEmail;
        const isMe = mEmail === myEmail;
        const tag = m.username ? `@${m.username}` : (m.name || 'Player');
        const rightHtml = isLead
          ? '<span class="sq-lead-badge">👑 Team Lead</span>'
          : (amLeader && !isMe
              ? `<button type="button" class="lobby-btn" data-shift-lead="${m.email}" style="padding:3px 7px;font-size:10px;">👑 Shift Lead</button>`
              : '<span style="font-size:10px;color:#94a3b8;">Member</span>');
        return `<div class="sq-member-row ${isLead ? 'is-lead' : ''}"><span>${isMe ? 'You • ' : ''}${tag}</span>${rightHtml}</div>`;
      }).join('');
      listEl.querySelectorAll('[data-shift-lead]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const targetEmail = btn.getAttribute('data-shift-lead');
          if (!currentSquad?.id || !targetEmail) return;
          const res = await transferSquadLeader(currentSquad.id, getUser().email, targetEmail);
          if (res.ok) {
            recruitTicker.textContent = `👑 Team Lead shifted to ${res.leader.username ? '@' + res.leader.username : res.leader.name}!`;
          } else {
            recruitTicker.textContent = `⚠️ ${res.error || 'Could not shift Team Lead.'}`;
          }
        });
      });
    }
  }

  if (statusEl) {
    if (selectedSquadSize === 1) {
      statusEl.textContent = '1 vs 1 Adventure — Solo match with Power Cards, Chat & Timer!';
    } else if (others.length > 0) {
      const names = others.map((o) => o.username ? '@' + o.username : o.name).join(' & ');
      const roleNote = amLeader ? 'You are Team Lead' : `Team Lead: ${currentSquad?.leader?.username ? '@' + currentSquad.leader.username : (currentSquad?.leader?.name || 'Partner')}`;
      statusEl.textContent = others.length >= needPartners
        ? `✅ ${selectedSquadSize}v${selectedSquadSize} Ready (${mems.length}/${selectedSquadSize}) • ${roleNote}`
        : `🤝 Team (${mems.length}/${selectedSquadSize}): ${names} • ${roleNote}`;
    } else {
      statusEl.textContent = `${selectedSquadSize} vs ${selectedSquadSize} — Invite ${needPartners} teammate${needPartners > 1 ? 's' : ''} (all Kings appear once joined!)`;
    }
  }
  // Only show partner Kings/nameplates when real teammates have joined in Adventure mode!
  updateLobbySquadKings(others.length > 0 ? others : []);
  refreshLobbyStage();
  updateModePill();
}

document.querySelectorAll('#squadSizeRow .squad-size-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedSquadSize = Math.max(1, Math.min(3, Number(btn.getAttribute('data-sq-size')) || 2));
    localStorage.setItem('soldierChessSquadSize', String(selectedSquadSize));
    updateSquadUI();
  });
});

function bindSquadListener(squadId) {
  if (squadUnsub) squadUnsub();
  if (!squadId) return;
  localStorage.setItem('soldierChessSquadId', squadId);
  squadUnsub = listenSquad(squadId, (sq) => {
    currentSquad = sq;
    if (!sq) {
      localStorage.removeItem('soldierChessSquadId');
      updateSquadUI();
      return;
    }
    if (sq.teamSize && sq.teamSize >= 2 && sq.teamSize <= 3) {
      selectedSquadSize = Number(sq.teamSize);
      localStorage.setItem('soldierChessSquadSize', String(selectedSquadSize));
    }
    updateSquadUI();

    if (sq.activeMatchId && sq.activeSide) {
      const mId = sq.activeMatchId;
      const side = sq.activeSide;
      const sz = Number(sq.activeTeamSize || sq.teamSize || selectedSquadSize);
      localStorage.removeItem('soldierChessSquadId');
      window.location.href = `game.html?mode=squad&matchId=${encodeURIComponent(mId)}&side=${side}&size=${sz}`;
    }
  });
}

document.getElementById('sendSquadInviteBtn')?.addEventListener('click', async () => {
  if (selectedSquadSize < 2) return;
  const emailEl = document.getElementById('squadPartnerEmailInput');
  const raw = emailEl?.value.trim();
  const msgEl = document.getElementById('squadStatusMsg');
  if (!raw) {
    if (msgEl) { msgEl.textContent = '⚠️ Enter your teammate @Username (8 chars).'; msgEl.classList.remove('hidden'); }
    return;
  }
  const target = await resolvePlayerByIdentifier(raw);
  if (!target || !target.email) {
    if (msgEl) { msgEl.textContent = `⚠️ Player "${raw}" not found! Check 8-char @Username.`; msgEl.classList.remove('hidden'); }
    return;
  }
  const email = target.email;
  const displayTag = target.username ? `@${target.username}` : (target.name || raw);
  const existingId = currentSquad?.id && !String(currentSquad.id).startsWith('sq_solo_') ? currentSquad.id : null;
  const res = await sendSquadInvite(getMyMatchMeta(), email, selectedSquadSize, existingId);
  if (res?.full) {
    if (msgEl) { msgEl.textContent = `Team is already full (${selectedSquadSize}/${selectedSquadSize})!`; msgEl.classList.remove('hidden'); }
    return;
  }
  if (res?.squadId) {
    if (emailEl) emailEl.value = '';
    bindSquadListener(res.squadId);
    if (msgEl) {
      msgEl.textContent = `✉️ ${selectedSquadSize}v${selectedSquadSize} Squad invite sent to ${displayTag}! Their King will join once accepted.`;
      msgEl.classList.remove('hidden');
    }
    recruitTicker.textContent = `🤝 Squad invite sent to ${displayTag}!`;
  }
});

document.getElementById('leaveSquadBtn')?.addEventListener('click', async () => {
  if (currentSquad?.id) {
    await leaveSquad(currentSquad.id, getUser().email);
    currentSquad = null;
    localStorage.removeItem('soldierChessSquadId');
    updateSquadUI();
  }
});

document.getElementById('findSquadMatchBtn')?.addEventListener('click', async () => {
  const mySq = (selectedSquadSize > 1 && currentSquad?.id && !String(currentSquad.id).startsWith('sq_solo_'))
    ? currentSquad
    : { id: `sq_solo_${Date.now()}`, teamSize: selectedSquadSize, leader: getMyMatchMeta(), members: [getMyMatchMeta()] };
  modeModal.classList.add('hidden');
  const modal = document.getElementById('matchmakingModal');
  const timerEl = document.getElementById('matchSearchTimer');
  searchSecs = 0;
  timerEl.textContent = '00:00';
  modal.classList.remove('hidden');
  clearInterval(searchTimerId);
  searchTimerId = setInterval(() => {
    searchSecs++;
    timerEl.textContent = `${String(Math.floor(searchSecs / 60)).padStart(2, '0')}:${String(searchSecs % 60).padStart(2, '0')}`;
  }, 1000);
  if (squadQueueCancel) squadQueueCancel();
  squadQueueCancel = await joinSquadMatchmakingQueue(mySq, selectedSquadSize, ({ matchId, side }) => {
    clearInterval(searchTimerId);
    modal.classList.add('hidden');
    window.location.href = `game.html?mode=squad&matchId=${encodeURIComponent(matchId)}&side=${side || 'w'}&size=${selectedSquadSize}`;
  });
});

document.getElementById('sendTeamInviteBtn')?.addEventListener('click', async () => {
  const rawEnemy = document.getElementById('teamEnemyEmailInput')?.value.trim();
  const msgEl = document.getElementById('squadStatusMsg');
  if (!rawEnemy) {
    if (msgEl) { msgEl.textContent = '⚠️ Enter enemy leader @Username (8 chars).'; msgEl.classList.remove('hidden'); }
    return;
  }
  const target = await resolvePlayerByIdentifier(rawEnemy);
  if (!target || !target.email) {
    if (msgEl) { msgEl.textContent = `⚠️ Player "${rawEnemy}" not found!`; msgEl.classList.remove('hidden'); }
    return;
  }
  const enemyEmail = target.email;
  const enemyTag = target.username ? `@${target.username}` : (target.name || rawEnemy);
  const mySq = (selectedSquadSize > 1 && currentSquad?.id && !String(currentSquad.id).startsWith('sq_solo_'))
    ? currentSquad
    : { id: `sq_solo_${Date.now()}`, teamSize: selectedSquadSize, leader: getMyMatchMeta(), members: [getMyMatchMeta()] };
  const res = await sendTeamInvite(mySq, enemyEmail, selectedSquadSize);
  if (res?.matchId) {
    if (msgEl) {
      msgEl.textContent = `⚔️ ${selectedSquadSize}v${selectedSquadSize} Adventure Challenge sent to ${enemyTag}!`;
      msgEl.classList.remove('hidden');
    }
    listenMatchReady(res.matchId, () => {
      window.location.href = `game.html?mode=squad&matchId=${encodeURIComponent(res.matchId)}&side=w&size=${selectedSquadSize}`;
    });
  }
});
updateSquadUI();

document.getElementById('railMissionsBtn').addEventListener('click', openMissionsModal);
document.getElementById('closeMissionsBtn').addEventListener('click', () => {
  document.getElementById('missionsModal').classList.add('hidden');
});

// Mobile landscape collapsible Friends drawer & keyboard-open HUD guard
const friendsDrawer = document.getElementById('friendsDrawer');
const toggleFriendsDrawerBtn = document.getElementById('toggleFriendsDrawerBtn');
const closeFriendsDrawerBtn = document.getElementById('closeFriendsDrawerBtn');

function setFriendsDrawerOpen(open) {
  if (!friendsDrawer || !toggleFriendsDrawerBtn) return;
  friendsDrawer.classList.toggle('open', open);
  toggleFriendsDrawerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

if (toggleFriendsDrawerBtn && friendsDrawer) {
  toggleFriendsDrawerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setFriendsDrawerOpen(!friendsDrawer.classList.contains('open'));
  });
}
if (closeFriendsDrawerBtn) {
  closeFriendsDrawerBtn.addEventListener('click', () => setFriendsDrawerOpen(false));
}
document.addEventListener('pointerdown', (e) => {
  if (!friendsDrawer || !friendsDrawer.classList.contains('open')) return;
  if (friendsDrawer.contains(e.target) || (toggleFriendsDrawerBtn && toggleFriendsDrawerBtn.contains(e.target))) return;
  setFriendsDrawerOpen(false);
});

const quickEmailInputEl = document.getElementById('quickEmailInput');
if (quickEmailInputEl) {
  quickEmailInputEl.addEventListener('focus', () => {
    if (window.innerHeight <= 520 || isCoarsePointer) {
      document.body.classList.add('lobby-keyboard-open');
    }
  });
  quickEmailInputEl.addEventListener('blur', () => {
    setTimeout(() => {
      if (document.activeElement !== quickEmailInputEl) {
        document.body.classList.remove('lobby-keyboard-open');
      }
    }, 120);
  });
  quickEmailInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('quickInviteBtn')?.click();
      quickEmailInputEl.blur();
    }
  });
}
renderHUD();
renderFriends();
updateInviteBadge();
updateDailyBadges();
if (TEMP_UNLOCK_ALL_FOR_TESTING && recruitTicker) {
  recruitTicker.textContent = '🧪 TEST MODE ON: All themes, skins, kings, banners, avatars, stage FX & cards temporarily unlocked!';
}
setTimeout(showInviteToastIfAny, 900);
const curUser = getUser();
if (curUser.email && curUser.email !== 'guest@soldierchess.local') {
  listenForInvites(curUser.email, (inv) => {
    upsertLiveMatchInvite('online', inv);
    const toast = document.getElementById('inviteToast');
    if (!toast) return;
    document.getElementById('inviteToastText').textContent = `✉️ ${inv.fromName} challenged you to an Online Match!`;
    toast.classList.remove('hidden');
    document.getElementById('toastAcceptBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('online', inv.id);
      await acceptCloudInvite(curUser.email, inv, getMyMatchMeta());
      window.location.href = `game.html?mode=online&matchId=${encodeURIComponent(inv.matchId)}&side=b`;
    };
    document.getElementById('toastDeclineBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('online', inv.id);
      await declineCloudInvite(curUser.email, inv.id);
    };
  });

  // Live Squad Invites (joins leader's lobby as 2nd or 3rd King!)
  listenSquadInvites(curUser.email, (inv) => {
    upsertLiveMatchInvite('squad', inv);
    const toast = document.getElementById('inviteToast');
    if (!toast) return;
    const sz = Number(inv.teamSize) || 2;
    document.getElementById('inviteToastText').textContent = `🤝 ${inv.fromName} invited you to their ${sz}v${sz} Adventure Squad!`;
    toast.classList.remove('hidden');
    document.getElementById('toastAcceptBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('squad', inv.id);
      const sqId = await acceptSquadInvite(getMyMatchMeta(), inv);
      if (sqId) {
        selectedMode = 'squad';
        selectedSquadSize = sz;
        localStorage.setItem('soldierChessSquadSize', String(sz));
        bindSquadListener(sqId);
        recruitTicker.textContent = `🤝 Joined ${inv.fromName}'s ${sz}v${sz} Squad Lobby!`;
      }
    };
    document.getElementById('toastDeclineBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('squad', inv.id);
      await declineSquadInvite(curUser.email, inv.id);
    };
  });

  // Live 1v1 / 2v2 / 3v3 Adventure Challenge Invites
  listenTeamInvites(curUser.email, (inv) => {
    upsertLiveMatchInvite('team', inv);
    const toast = document.getElementById('inviteToast');
    if (!toast) return;
    const sz = Number(inv.teamSize) || 2;
    document.getElementById('inviteToastText').textContent = `⚔️ "${inv.fromSquadName}" challenged you to ${sz}v${sz} Adventure!`;
    toast.classList.remove('hidden');
    document.getElementById('toastAcceptBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('team', inv.id);
      const mySq = (sz > 1 && currentSquad?.id && !String(currentSquad.id).startsWith('sq_solo_'))
        ? currentSquad
        : { id: `sq_solo_${Date.now()}`, teamSize: sz, leader: getMyMatchMeta(), members: [getMyMatchMeta()] };
      await acceptTeamInvite(curUser.email, mySq, inv);
      window.location.href = `game.html?mode=squad&matchId=${encodeURIComponent(inv.matchId)}&side=b&size=${sz}`;
    };
    document.getElementById('toastDeclineBtn').onclick = async () => {
      toast.classList.add('hidden');
      removeLiveMatchInvite('team', inv.id);
      await declineTeamInvite(curUser.email, inv.id);
    };
  });

  const savedSqId = localStorage.getItem('soldierChessSquadId');
  if (savedSqId) bindSquadListener(savedSqId);

  // Live Incoming Coins / Card Gifts
  listenCloudGifts(curUser.email, (gift) => {
    const toast = document.getElementById('inviteToast');
    if (!toast) return;
    let label = '';
    if (gift.type === 'coins') {
      label = `🎁 ${gift.fromName} sent you +${gift.amount} Coins!`;
    } else {
      const def = getCardDef(gift.cardId);
      const qty = Math.max(1, Math.floor(Number(gift.count) || 1));
      label = `🎁 ${gift.fromName} sent you +${qty} ${def ? def.icon + ' ' + def.name : 'Power Card'}${qty > 1 ? 's' : ''}!`;
    }
    document.getElementById('inviteToastText').textContent = label;
    const acceptBtn = document.getElementById('toastAcceptBtn');
    const prevTxt = acceptBtn.textContent;
    acceptBtn.textContent = 'Claim';
    toast.classList.remove('hidden');
    acceptBtn.onclick = async () => {
      toast.classList.add('hidden');
      acceptBtn.textContent = prevTxt;
      const claimed = await claimCloudGift(curUser.email, gift.id);
      if (!claimed) return;
      if (claimed.type === 'coins') {
        addCoins(claimed.amount || 0);
        renderHUD();
        recruitTicker.textContent = `🪙 Claimed +${claimed.amount} Coins from ${claimed.fromName}!`;
      } else if (claimed.type === 'card' && claimed.cardId) {
        const qty = Math.max(1, Math.floor(Number(claimed.count) || 1));
        const res = addCardToInventory(claimed.cardId, qty);
        if (res.ok) {
          renderCardsModal();
          updateDailyBadges();
          recruitTicker.textContent = `🃏 Claimed +${qty} ${res.card.icon} ${res.card.name} Card${qty > 1 ? 's' : ''} from ${claimed.fromName}!`;
        }
      }
    };
    document.getElementById('toastDeclineBtn').onclick = () => {
      toast.classList.add('hidden');
      acceptBtn.textContent = prevTxt;
    };
  });
}

// ==================== SEND COINS & POWER CARDS GIFT MODAL ====================
let giftMode = 'coins';
const giftModal = document.getElementById('giftModal');

function syncGiftCardQtyLimits() {
  const sel = document.getElementById('giftCardSelect');
  const qtyEl = document.getElementById('giftCardQtyInput');
  const maxEl = document.getElementById('giftCardOwnedMax');
  const inv = loadCardState().inventory || {};
  const cardId = sel?.value || '';
  const owned = cardId ? Math.max(0, Number(inv[cardId]) || 0) : 0;
  if (maxEl) maxEl.textContent = String(owned);
  if (qtyEl) {
    qtyEl.min = owned > 0 ? '1' : '0';
    qtyEl.max = String(Math.max(1, owned));
    const cur = Math.floor(Number(qtyEl.value) || 1);
    qtyEl.value = owned > 0 ? String(Math.max(1, Math.min(owned, cur))) : '0';
    qtyEl.disabled = owned <= 0;
  }
}

function refreshGiftModal() {
  const prog = loadProgress();
  const cEl = document.getElementById('giftMyCoins');
  if (cEl) cEl.textContent = String(prog.coins ?? 0);
  const sel = document.getElementById('giftCardSelect');
  if (sel) {
    const prevVal = sel.value;
    const inv = loadCardState().inventory || {};
    const owned = CARD_DEFS.filter((c) => (inv[c.id] || 0) > 0);
    sel.innerHTML = owned.length
      ? owned.map((c) => `<option value="${c.id}">${c.icon} ${c.name} (Owned: ×${inv[c.id]})</option>`).join('')
      : '<option value="">No cards owned to send</option>';
    if (prevVal && owned.some((c) => c.id === prevVal)) sel.value = prevVal;
  }
  syncGiftCardQtyLimits();
  document.getElementById('giftTabCoins')?.classList.toggle('active', giftMode === 'coins');
  document.getElementById('giftTabCard')?.classList.toggle('active', giftMode === 'card');
  document.getElementById('giftCoinsPanel')?.classList.toggle('hidden', giftMode !== 'coins');
  document.getElementById('giftCardPanel')?.classList.toggle('hidden', giftMode !== 'card');
}

function openGiftModal(prefillEmail = '') {
  const toEl = document.getElementById('giftToEmailInput');
  const msgEl = document.getElementById('giftStatusMsg');
  if (toEl && prefillEmail) toEl.value = prefillEmail;
  if (msgEl) msgEl.classList.add('hidden');
  refreshGiftModal();
  giftModal?.classList.remove('hidden');
}

document.getElementById('openGiftBtn')?.addEventListener('click', () => openGiftModal());
document.getElementById('closeGiftBtn')?.addEventListener('click', () => giftModal?.classList.add('hidden'));
document.getElementById('giftTabCoins')?.addEventListener('click', () => { giftMode = 'coins'; refreshGiftModal(); });
document.getElementById('giftTabCard')?.addEventListener('click', () => { giftMode = 'card'; refreshGiftModal(); });
document.querySelectorAll('[data-gift-amt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const amtEl = document.getElementById('giftCoinAmountInput');
    if (amtEl) amtEl.value = btn.getAttribute('data-gift-amt');
  });
});
document.getElementById('giftCardSelect')?.addEventListener('change', syncGiftCardQtyLimits);
document.querySelectorAll('[data-gift-card-qty]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sel = document.getElementById('giftCardSelect');
    const qtyEl = document.getElementById('giftCardQtyInput');
    const inv = loadCardState().inventory || {};
    const owned = sel?.value ? Math.max(0, Number(inv[sel.value]) || 0) : 0;
    if (!qtyEl || owned <= 0) return;
    const val = btn.getAttribute('data-gift-card-qty');
    const next = val === 'all' ? owned : Math.min(owned, Math.max(1, Number(val) || 1));
    qtyEl.value = String(next);
  });
});
document.getElementById('giftCardQtyDec')?.addEventListener('click', () => {
  const qtyEl = document.getElementById('giftCardQtyInput');
  if (!qtyEl || qtyEl.disabled) return;
  qtyEl.value = String(Math.max(1, (Math.floor(Number(qtyEl.value) || 1) - 1)));
});
document.getElementById('giftCardQtyInc')?.addEventListener('click', () => {
  const sel = document.getElementById('giftCardSelect');
  const qtyEl = document.getElementById('giftCardQtyInput');
  const inv = loadCardState().inventory || {};
  const owned = sel?.value ? Math.max(0, Number(inv[sel.value]) || 0) : 0;
  if (!qtyEl || owned <= 0) return;
  qtyEl.value = String(Math.min(owned, (Math.floor(Number(qtyEl.value) || 1) + 1)));
});

document.getElementById('sendGiftConfirmBtn')?.addEventListener('click', async () => {
  const rawTo = document.getElementById('giftToEmailInput')?.value.trim();
  const msgEl = document.getElementById('giftStatusMsg');
  const me = getUser();
  const showMsg = (txt) => {
    if (msgEl) { msgEl.textContent = txt; msgEl.classList.remove('hidden'); }
  };
  if (!rawTo) return showMsg('⚠️ Enter friend @Username (8 chars).');
  const target = await resolvePlayerByIdentifier(rawTo);
  if (!target || !target.email) return showMsg(`⚠️ Player "${rawTo}" not found! Check 8-char @Username.`);
  const toEmail = target.email.toLowerCase();
  const toTag = target.username ? `@${target.username}` : (target.name || rawTo);
  if (toEmail === (me.email || '').toLowerCase()) return showMsg('⚠️ Cannot send gift to your own account.');

  if (giftMode === 'coins') {
    const amount = Math.floor(Number(document.getElementById('giftCoinAmountInput')?.value) || 0);
    if (amount < 1) return showMsg('⚠️ Enter at least 1 coin.');
    const curCoins = loadProgress().coins ?? 0;
    if (curCoins < amount) return showMsg(`⚠️ Not enough coins! You have ${curCoins}.`);
    const sent = await sendCloudGift(me, toEmail, { type: 'coins', amount });
    if (!sent) return showMsg('⚠️ Could not send gift right now. Check connection.');
    spendCoins(amount);
    renderHUD();
    refreshGiftModal();
    showMsg(`✅ Sent +${amount} Coins to ${toTag}!`);
    recruitTicker.textContent = `🎁 Gifted +${amount} Coins to ${toTag}!`;
  } else {
    const cardId = document.getElementById('giftCardSelect')?.value;
    if (!cardId) return showMsg('⚠️ You have no Power Cards to send.');
    const def = getCardDef(cardId);
    const inv = loadCardState().inventory || {};
    const ownedCount = Math.max(0, Number(inv[cardId]) || 0);
    if (ownedCount <= 0) return showMsg('⚠️ Card not in inventory.');
    const qty = Math.floor(Number(document.getElementById('giftCardQtyInput')?.value) || 0);
    if (qty < 1) return showMsg('⚠️ Enter at least 1 card to send.');
    if (qty > ownedCount) return showMsg(`⚠️ You only own ×${ownedCount} of this card.`);
    const sent = await sendCloudGift(me, toEmail, { type: 'card', cardId, count: qty });
    if (!sent) return showMsg('⚠️ Could not send card right now. Check connection.');
    consumeCard(cardId, qty);
    refreshGiftModal();
    renderCardsModal();
    updateDailyBadges();
    const label = `${qty}× ${def ? def.icon + ' ' + def.name : cardId}`;
    showMsg(`✅ Sent ${label} to ${toTag}!`);
    recruitTicker.textContent = `🃏 Gifted ${label} to ${toTag}!`;
  }
});

// ==================== LIVE LOBBY CHAT (GLOBAL / SQUAD / MUTUAL FRIEND DM) ====================
let lobbyChatTab = 'global';
let lobbyChatDmTarget = '';
let lobbyChatDmPeer = null; // { name, email, username, rank, online, avatar }
let lobbyChatUnsub = null;
let lobbyChatUnread = 0;
let lobbyChatLastSender = '';
let lobbyChatLastBucket = 0;
const chatPeerCache = new Map(); // emailLower -> { ts, data }

function escChatText(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function getChatInitials(name) {
  const parts = String(name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(parts[0] || 'C').slice(0, 2).toUpperCase();
}

function formatChatTime(ts) {
  const d = ts ? new Date(ts) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getActiveLobbyRoomId() {
  if (lobbyChatTab === 'squad') {
    return currentSquad?.id ? `squad_${currentSquad.id}` : null;
  }
  if (lobbyChatTab === 'dm') {
    const myEmail = (getUser().email || '').toLowerCase();
    const target = String(lobbyChatDmTarget || '').trim().toLowerCase();
    return (myEmail && target.includes('@') && !target.startsWith('@')) ? `dm_${getDmRoomId(myEmail, target)}` : null;
  }
  return 'global';
}

function getMutualDmFriends() {
  const myEmail = (getUser().email || '').trim().toLowerCase();
  const byEmail = new Map();
  const inv = loadInvites();
  const sentEmails = new Set((inv.sent || []).map((s) => String(s.email || '').trim().toLowerCase()).filter(Boolean));
  const addEntry = (raw, sourceTag = 'mutual') => {
    if (!raw || !raw.email) return;
    const email = String(raw.email).trim().toLowerCase();
    if (!email || email === myEmail || !email.includes('@')) return;
    const cached = chatPeerCache.get(email)?.data || null;
    const prev = byEmail.get(email);
    const isMutual = Boolean(raw.mutual || sentEmails.has(email) || sourceTag === 'mutual' || prev?.isMutual);
    byEmail.set(email, {
      email,
      name: cached?.name || raw.name || prev?.name || email.split('@')[0],
      username: cached?.username || raw.username || prev?.username || '',
      rank: cached?.rank || raw.rank || prev?.rank || '🔰 Recruit',
      avatar: cached?.avatar || raw.avatar || prev?.avatar || '',
      online: Boolean(cached?.online ?? raw.online ?? prev?.online),
      isMutual,
      inSquad: Boolean(sourceTag === 'squad' || prev?.inSquad)
    });
  };
  loadFriends().forEach((f) => addEntry(f, 'mutual'));
  if (currentSquad?.id) {
    getLocalSquadMembers(currentSquad).forEach((m) => addEntry(m, 'squad'));
  }
  return Array.from(byEmail.values()).sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    if (a.inSquad !== b.inSquad) return a.inSquad ? -1 : 1;
    return String(a.name).localeCompare(String(b.name));
  });
}

function enrichChatFriendsFromCloud(list) {
  const now = Date.now();
  list.slice(0, 12).forEach((f) => {
    const cached = chatPeerCache.get(f.email);
    if (cached && now - cached.ts < 60000) return;
    chatPeerCache.set(f.email, { ts: now, data: cached?.data || null });
    fetchPlayerByEmail(f.email).then((prof) => {
      if (!prof) return;
      chatPeerCache.set(f.email, { ts: Date.now(), data: prof });
      if (lobbyChatTab === 'dm' && !lobbyChatDmTarget) {
        const filterVal = document.getElementById('lobbyChatDmEmail')?.value || '';
        renderDmFriendsPicker(filterVal);
      } else if (lobbyChatTab === 'dm' && lobbyChatDmTarget === f.email) {
        lobbyChatDmPeer = { ...f, ...prof, email: f.email };
        updateLobbyChatChrome();
      }
    }).catch(() => {});
  });
}

function selectDmFriend(friend) {
  if (!friend || !friend.email) return;
  lobbyChatTab = 'dm';
  lobbyChatDmTarget = String(friend.email).trim().toLowerCase();
  lobbyChatDmPeer = {
    email: lobbyChatDmTarget,
    name: friend.name || friend.username || lobbyChatDmTarget.split('@')[0],
    username: friend.username || '',
    rank: friend.rank || '🔰 Recruit',
    online: Boolean(friend.online),
    avatar: friend.avatar || ''
  };
  subscribeLobbyChatRoom();
  document.getElementById('lobbyChatInput')?.focus();
}

function renderDmFriendsPicker(filterText = '') {
  const listEl = document.getElementById('lobbyChatDmFriendsList');
  const countEl = document.getElementById('lobbyChatDmCount');
  if (!listEl) return;
  const all = getMutualDmFriends();
  const q = String(filterText || '').trim().toLowerCase().replace(/^@+/, '');
  const filtered = q
    ? all.filter((f) =>
        String(f.name || '').toLowerCase().includes(q) ||
        String(f.username || '').toLowerCase().includes(q) ||
        String(f.email || '').toLowerCase().includes(q))
    : all;
  if (countEl) countEl.textContent = String(all.length);

  if (!filtered.length) {
    listEl.innerHTML = all.length === 0
      ? `<div class="lchat-dm-empty">
           <div>No mutual friends yet.<br/>Add a friend or type an 8-char <strong>@Username</strong> above to start chatting!</div>
           <button type="button" class="lchat-dm-empty-btn" id="lchatAddFriendQuickBtn">+ Add Friend</button>
         </div>`
      : `<div class="lchat-dm-empty"><div>No friend matches "${escChatText(filterText)}".<br/>Tap <strong>Open</strong> above to message by @Username.</div></div>`;
    document.getElementById('lchatAddFriendQuickBtn')?.addEventListener('click', () => {
      addFriendModal?.classList.remove('hidden');
    });
    return;
  }

  listEl.innerHTML = filtered.map((f) => {
    const isAct = f.email === lobbyChatDmTarget;
    const tag = f.inSquad
      ? '<span class="lchat-mutual-tag is-squad">Squad</span>'
      : '<span class="lchat-mutual-tag">Mutual</span>';
    const avInner = f.avatar && f.avatar !== 'assets/app-icon.png'
      ? `<img src="${escChatText(f.avatar)}" alt="${escChatText(f.name)}" />`
      : escChatText(getChatInitials(f.name));
    const sub = f.username ? `@${f.username} • ${f.rank}` : f.rank;
    return `
      <button type="button" class="lchat-friend-row ${isAct ? 'is-active' : ''}" data-dm-email="${escChatText(f.email)}">
        <div class="lchat-fr-av-wrap">
          <div class="lchat-fr-av">${avInner}</div>
          <span class="lchat-fr-dot ${f.online ? 'on' : ''}"></span>
        </div>
        <div class="lchat-fr-meta">
          <div class="lchat-fr-name-line">
            <strong>${escChatText(f.name)}</strong>
            ${tag}
          </div>
          <div class="lchat-fr-sub">${escChatText(sub)}</div>
        </div>
        <span class="lchat-fr-go">Chat</span>
      </button>
    `;
  }).join('');

  listEl.querySelectorAll('[data-dm-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const em = btn.getAttribute('data-dm-email');
      const hit = all.find((x) => x.email === em);
      if (hit) selectDmFriend(hit);
    });
  });

  if (!q) enrichChatFriendsFromCloud(all);
}

function updateLobbyChatChrome() {
  const titleEl = document.getElementById('lobbyChatHeadTitle');
  const subEl = document.getElementById('lobbyChatHeadSub');
  const dmPicker = document.getElementById('lobbyChatDmPicker');
  const dmHeader = document.getElementById('lobbyChatDmHeader');
  const msgEl = document.getElementById('lobbyChatMessages');
  const quickEl = document.getElementById('lobbyChatQuickRow');
  const compEl = document.getElementById('lobbyChatComposer');
  const sendBtn = document.getElementById('lobbyChatSendBtn');
  const inpEl = document.getElementById('lobbyChatInput');

  const isDm = lobbyChatTab === 'dm';
  const hasDmPeer = isDm && Boolean(lobbyChatDmTarget && lobbyChatDmTarget.includes('@') && !lobbyChatDmTarget.startsWith('@'));
  const showPicker = isDm && !hasDmPeer;

  if (dmPicker) dmPicker.classList.toggle('hidden', !showPicker);
  if (dmHeader) dmHeader.classList.toggle('hidden', !hasDmPeer);
  if (msgEl) msgEl.classList.toggle('hidden', showPicker);
  if (quickEl) quickEl.classList.toggle('hidden', showPicker);
  if (compEl) compEl.classList.toggle('hidden', showPicker);

  if (titleEl && subEl) {
    if (lobbyChatTab === 'global') {
      titleEl.textContent = 'Comms Channel';
      subEl.textContent = 'Global • Auto-clears 6h';
    } else if (lobbyChatTab === 'squad') {
      titleEl.textContent = 'Squad Comms';
      subEl.textContent = currentSquad?.id ? `${getLocalSquadMembers(currentSquad).length} Ready • 6h` : 'No Squad • 6h';
    } else {
      titleEl.textContent = 'Direct Messages';
      subEl.textContent = hasDmPeer ? 'Private 1-on-1' : 'Mutual Friends';
    }
  }

  if (hasDmPeer) {
    const peer = lobbyChatDmPeer || getMutualDmFriends().find((f) => f.email === lobbyChatDmTarget) || {
      name: lobbyChatDmTarget.split('@')[0],
      email: lobbyChatDmTarget,
      rank: 'Commander',
      online: false
    };
    const pAv = document.getElementById('lobbyChatPeerAvatar');
    const pDot = document.getElementById('lobbyChatPeerDot');
    const pName = document.getElementById('lobbyChatPeerName');
    const pSub = document.getElementById('lobbyChatPeerSub');
    if (pAv) {
      pAv.innerHTML = peer.avatar && peer.avatar !== 'assets/app-icon.png'
        ? `<img src="${escChatText(peer.avatar)}" alt="${escChatText(peer.name)}" />`
        : escChatText(getChatInitials(peer.name));
    }
    if (pDot) pDot.classList.toggle('on', Boolean(peer.online));
    if (pName) pName.textContent = peer.name || 'Commander';
    if (pSub) pSub.textContent = peer.username ? `@${peer.username} • ${peer.rank || 'Commander'}` : (peer.rank || 'Private Chat');
    if (inpEl) inpEl.placeholder = `Message ${peer.name || 'friend'}...`;
  } else if (inpEl) {
    inpEl.placeholder = lobbyChatTab === 'squad' ? 'Message squad...' : 'Message global lobby...';
  }

  const roomId = getActiveLobbyRoomId();
  if (sendBtn) sendBtn.disabled = !roomId || !(inpEl?.value || '').trim();
}

function subscribeLobbyChatRoom() {
  if (lobbyChatUnsub) {
    lobbyChatUnsub();
    lobbyChatUnsub = null;
  }
  lobbyChatLastSender = '';
  lobbyChatLastBucket = 0;

  document.querySelectorAll('#lobbyChatTabs .lchat-tab').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-lch') === lobbyChatTab);
  });

  updateLobbyChatChrome();

  const msgEl = document.getElementById('lobbyChatMessages');
  if (msgEl) msgEl.innerHTML = '';

  if (lobbyChatTab === 'dm' && !getActiveLobbyRoomId()) {
    renderDmFriendsPicker(document.getElementById('lobbyChatDmEmail')?.value || '');
    return;
  }

  const roomId = getActiveLobbyRoomId();
  if (!roomId) {
    if (msgEl) {
      msgEl.innerHTML = `<div class="lchat-system-msg">Join or invite a Squad teammate first to unlock Squad Comms!</div>`;
    }
    return;
  }

  const myEmail = (getUser().email || '').toLowerCase();
  const drawer = document.getElementById('lobbyChatDrawer');
  const unreadEl = document.getElementById('lobbyChatUnread');
  let count = 0;
  lobbyChatUnsub = listenLobbyChat(roomId, (m) => {
    if (!msgEl) return;
    count++;
    const senderKey = (m.senderEmail || m.senderName || '').toLowerCase();
    const isMine = (m.senderEmail || '').toLowerCase() === myEmail && myEmail !== '';
    const bucket = Math.floor((Number(m.ts) || Date.now()) / 120000);
    const isGrouped = senderKey === lobbyChatLastSender && bucket === lobbyChatLastBucket;
    lobbyChatLastSender = senderKey;
    lobbyChatLastBucket = bucket;

    const row = document.createElement('div');
    row.className = `lchat-bubble-row ${isMine ? 'mine' : ''} ${isGrouped ? 'is-grouped' : ''}`;
    row.dataset.ts = String(Number(m.ts) || Date.now());

    const av = document.createElement('div');
    av.className = 'lchat-b-av';
    av.textContent = getChatInitials(m.senderName || 'C');

    const col = document.createElement('div');
    col.className = 'lchat-bubble-col';

    const timeStr = formatChatTime(m.ts);
    if (!isGrouped) {
      const meta = document.createElement('div');
      meta.className = 'lchat-b-meta';
      const strong = document.createElement('strong');
      strong.textContent = isMine ? 'You' : (m.senderName || 'Commander');
      meta.appendChild(strong);
      if (timeStr) {
        const tm = document.createElement('span');
        tm.textContent = timeStr;
        meta.appendChild(tm);
      }
      col.appendChild(meta);
    }

    const bubble = document.createElement('div');
    bubble.className = 'lchat-bubble';
    bubble.textContent = m.text || '';
    if (isGrouped && timeStr) {
      const tIn = document.createElement('span');
      tIn.className = 'lchat-b-time-inline';
      tIn.textContent = timeStr;
      bubble.appendChild(tIn);
    }
    col.appendChild(bubble);

    row.appendChild(av);
    row.appendChild(col);
    msgEl.appendChild(row);
    while (msgEl.children.length > 50) msgEl.removeChild(msgEl.firstChild);
    msgEl.scrollTop = msgEl.scrollHeight;
    if (count > 0 && drawer?.classList.contains('hidden') && !isMine) {
      lobbyChatUnread++;
      if (unreadEl) { unreadEl.textContent = String(lobbyChatUnread); unreadEl.classList.remove('hidden'); }
    }
  });
}

// Sweep any expired (>6h) global/squad chat bubbles out of the DOM if left open
setInterval(() => {
  if (lobbyChatTab !== 'global' && lobbyChatTab !== 'squad') return;
  const msgEl = document.getElementById('lobbyChatMessages');
  if (!msgEl) return;
  const cutoff = Date.now() - CHAT_TTL_MS;
  msgEl.querySelectorAll('.lchat-bubble-row[data-ts]').forEach((row) => {
    const ts = Number(row.dataset.ts || 0);
    if (ts > 0 && ts <= cutoff) row.remove();
  });
}, 60000);

async function openLobbyChat(tab = null, dmEmail = '', peerMeta = null) {
  const drawer = document.getElementById('lobbyChatDrawer');
  const unreadEl = document.getElementById('lobbyChatUnread');
  if (tab) lobbyChatTab = tab;
  if (dmEmail) {
    const raw = String(dmEmail).trim();
    if (raw.startsWith('@') || !raw.includes('@')) {
      const resolved = await resolvePlayerByIdentifier(raw);
      if (resolved && resolved.email) {
        lobbyChatDmTarget = resolved.email.toLowerCase();
        lobbyChatDmPeer = { ...peerMeta, ...resolved, email: lobbyChatDmTarget };
      } else {
        lobbyChatDmTarget = '';
        lobbyChatDmPeer = null;
      }
    } else {
      lobbyChatDmTarget = raw.toLowerCase();
      lobbyChatDmPeer = peerMeta ? { ...peerMeta, email: lobbyChatDmTarget } : (getMutualDmFriends().find((f) => f.email === lobbyChatDmTarget) || null);
    }
  }
  if (drawer) drawer.classList.remove('hidden');
  lobbyChatUnread = 0;
  if (unreadEl) { unreadEl.classList.add('hidden'); unreadEl.textContent = '0'; }
  subscribeLobbyChatRoom();
}

document.getElementById('lobbyChatToggleBtn')?.addEventListener('click', () => {
  const drawer = document.getElementById('lobbyChatDrawer');
  if (drawer?.classList.contains('hidden')) openLobbyChat();
  else drawer?.classList.add('hidden');
});
document.getElementById('closeLobbyChatBtn')?.addEventListener('click', () => {
  document.getElementById('lobbyChatDrawer')?.classList.add('hidden');
});
document.querySelectorAll('#lobbyChatTabs .lchat-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    lobbyChatTab = btn.getAttribute('data-lch');
    subscribeLobbyChatRoom();
  });
});
document.getElementById('lobbyChatDmBackBtn')?.addEventListener('click', () => {
  lobbyChatDmTarget = '';
  lobbyChatDmPeer = null;
  subscribeLobbyChatRoom();
});
document.getElementById('lobbyChatDmEmail')?.addEventListener('input', (e) => {
  if (lobbyChatTab === 'dm' && !lobbyChatDmTarget) {
    renderDmFriendsPicker(e.target.value || '');
  }
});
document.getElementById('lobbyChatDmGoBtn')?.addEventListener('click', async () => {
  const raw = (document.getElementById('lobbyChatDmEmail')?.value || '').trim();
  if (!raw) return;
  const hitLocal = getMutualDmFriends().find((f) =>
    f.email === raw.toLowerCase() ||
    (f.username && f.username.toLowerCase() === raw.replace(/^@+/, '').toLowerCase()) ||
    String(f.name || '').toLowerCase() === raw.toLowerCase()
  );
  if (hitLocal) {
    selectDmFriend(hitLocal);
    return;
  }
  const target = await resolvePlayerByIdentifier(raw);
  if (!target || !target.email) {
    const listEl = document.getElementById('lobbyChatDmFriendsList');
    if (listEl) listEl.innerHTML = `<div class="lchat-dm-empty">⚠️ Player "${escChatText(raw)}" not found. Check their 8-char @Username.</div>`;
    return;
  }
  selectDmFriend(target);
});

const sendLobbyChatMsg = (text) => {
  const clean = (text || '').trim();
  const roomId = getActiveLobbyRoomId();
  if (!clean || !roomId) return;
  const me = getUser();
  pushLobbyChat(roomId, {
    text: clean,
    senderName: me.name || 'Commander',
    senderEmail: me.email || ''
  }).catch(() => {});
};
const chatInpEl = document.getElementById('lobbyChatInput');
const chatCounterEl = document.getElementById('lobbyChatCharCount');
const syncChatComposer = () => {
  const len = (chatInpEl?.value || '').length;
  if (chatCounterEl) chatCounterEl.textContent = `${len}/120`;
  const sendBtn = document.getElementById('lobbyChatSendBtn');
  if (sendBtn) sendBtn.disabled = !getActiveLobbyRoomId() || !len;
};
chatInpEl?.addEventListener('input', syncChatComposer);
document.getElementById('lobbyChatSendBtn')?.addEventListener('click', () => {
  sendLobbyChatMsg(chatInpEl?.value || '');
  if (chatInpEl) chatInpEl.value = '';
  syncChatComposer();
});
chatInpEl?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sendLobbyChatMsg(e.target.value);
    e.target.value = '';
    syncChatComposer();
  }
});
document.getElementById('lobbyChatQuickRow')?.querySelectorAll('[data-lq]').forEach((btn) => {
  btn.addEventListener('click', () => sendLobbyChatMsg(btn.getAttribute('data-lq')));
});
if (curUser.email && curUser.email !== 'guest@soldierchess.local') {
  subscribeLobbyChatRoom();
}

// ==================== UNIQUE 8-CHAR USERNAME SETUP FLOW ====================
const usernameSetupModal = document.getElementById('usernameSetupModal');
const usernameClaimInput = document.getElementById('usernameClaimInput');
const usernameAvailMsg = document.getElementById('usernameAvailMsg');
const claimUsernameBtn = document.getElementById('claimUsernameBtn');
let usernameCheckTimer = null;

if (usernameClaimInput && usernameAvailMsg) {
  usernameClaimInput.addEventListener('input', () => {
    const val = usernameClaimInput.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
    if (usernameClaimInput.value !== val) usernameClaimInput.value = val;
    clearTimeout(usernameCheckTimer);
    const v = validateUsername(val);
    if (!v.ok) {
      usernameAvailMsg.style.color = '#fbbf24';
      usernameAvailMsg.textContent = `${val.length}/8 • ${v.error}`;
      return;
    }
    usernameAvailMsg.style.color = '#94a3b8';
    usernameAvailMsg.textContent = 'Checking availability...';
    usernameCheckTimer = setTimeout(async () => {
      const check = await isUsernameAvailable(val);
      if (check.ok && check.available) {
        usernameAvailMsg.style.color = '#4ade80';
        usernameAvailMsg.textContent = `🟢 @${val} is available!`;
      } else {
        usernameAvailMsg.style.color = '#f87171';
        usernameAvailMsg.textContent = `🔴 ${check.error || 'Already taken!'}`;
      }
    }, 300);
  });
}

claimUsernameBtn?.addEventListener('click', async () => {
  const val = (usernameClaimInput?.value || '').trim();
  const me = getUser();
  const v = validateUsername(val);
  if (!v.ok) {
    if (usernameAvailMsg) {
      usernameAvailMsg.style.color = '#f87171';
      usernameAvailMsg.textContent = v.error;
    }
    return;
  }
  claimUsernameBtn.disabled = true;
  claimUsernameBtn.textContent = 'Claiming...';
  const res = await claimUniqueUsername(me, val);
  claimUsernameBtn.disabled = false;
  claimUsernameBtn.textContent = '✅ Claim Username';
  if (!res.ok) {
    if (usernameAvailMsg) {
      usernameAvailMsg.style.color = '#f87171';
      usernameAvailMsg.textContent = `🔴 ${res.error}`;
    }
    return;
  }
  me.username = res.username;
  localStorage.setItem('soldierChessUser', JSON.stringify(me));
  usernameSetupModal?.classList.add('hidden');
  renderHUD();
  recruitTicker.textContent = `🆔 Username @${res.username} claimed! Share it with friends to play & gift.`;
});

if (curUser.email && curUser.email !== 'guest@soldierchess.local' && !curUser.username && usernameSetupModal) {
  usernameSetupModal.classList.remove('hidden');
}
try {
  const loginMsg = localStorage.getItem('soldierChessLoginToast');
  if (loginMsg) {
    localStorage.removeItem('soldierChessLoginToast');
    recruitTicker.textContent = `🎁 ${loginMsg}`;
  }
} catch (_) {}
if (window.location.search.indexOf('analyzeLatest=1') !== -1) {
  const hist = loadMatchHistory();
  if (hist.length && Array.isArray(hist[0].moves) && hist[0].moves.length > 0) {
    setTimeout(() => openMatchAnalysis(hist[0]), 600);
  }
} else if (window.location.search.indexOf('openShop=') !== -1) {
  const params = new URLSearchParams(window.location.search);
  const reqCat = params.get('openShop');
  if (reqCat && THEME_BUNDLES.some((b) => b.id === reqCat)) {
    activeShopCategory = reqCat;
  }
  setTimeout(openShop, 400);
} else if (getDailyLoginStatus().canClaim) {
  setTimeout(openDailyLoginModal, 1450);
}

// ==================== ROTATING ANNOUNCEMENT BAR (CHESS TIPS, STORE DEALS & PURCHASES) ====================
(() => {
  const ticker = document.getElementById('recruitTicker');
  if (!ticker) return;
  let lastActionText = '';
  let pausedUntil = 0;
  let idx = Math.floor(Math.random() * 8);

  const buildAnnouncements = () => {
    const prog = loadProgress();
    const pLvl = getPlayerLevelInfo(prog).level;
    const nextLocked = getNextLockedBundle(prog, SHOP_ITEMS);
    const list = [
      '♟️ Chess Tip: Control the center (e4, d4, e5, d5) early!',
      '🏰 Chess Tip: Castle early to shelter your King & free your Rook.',
      '♞ Chess Tip: Develop Knights & Bishops before pushing your Queen.',
      '🎯 Chess Tip: Tap any enemy piece in match to preview its threats!',
      '🧩 Daily Tactics Puzzle: Solve Mate-in-1 for +450 Coins (+200 streak)!',
      '🎁 Store Deal: Theme Bundles save 12% on remaining pieces & boards!',
      '🔥 7-Day Login Streak: Claim daily coins & get a FREE Power Card on Day 7!',
      '👑 Drag the 3D King to spin 360° • Match UI shifts with your active theme!',
      '⚡ Win 3+, 5+, or 10+ AI matches in a row for bonus Streak Coins!'
    ];
    if (nextLocked?.bundle) {
      list.unshift(`🛒 Next Unlock: ${nextLocked.bundle.icon} ${nextLocked.bundle.name} at Lv.${nextLocked.bundle.unlockLevel} (You: Lv.${pLvl})!`);
    }
    const ownedCount = Array.isArray(prog.unlockedItems) ? prog.unlockedItems.length : 0;
    if (ownedCount > 0) {
      list.push(`✨ Armory: You own ${ownedCount} cosmetic item${ownedCount === 1 ? '' : 's'} — equip themes in Stage!`);
    }
    return list;
  };

  // Detect action updates written elsewhere (purchases, claims, invites) and pause rotation for 10s
  const obs = new MutationObserver(() => {
    const cur = ticker.textContent || '';
    if (cur && cur !== lastActionText && !ticker.dataset.autoTick) {
      lastActionText = cur;
      pausedUntil = Date.now() + 10000;
    }
  });
  obs.observe(ticker, { childList: true, characterData: true, subtree: true });

  const cycle = () => {
    if (document.hidden || Date.now() < pausedUntil) return;
    const msgs = buildAnnouncements();
    const msg = msgs[idx % msgs.length];
    idx++;
    ticker.style.opacity = '0';
    setTimeout(() => {
      ticker.dataset.autoTick = '1';
      ticker.textContent = msg;
      lastActionText = msg;
      delete ticker.dataset.autoTick;
      ticker.style.opacity = '1';
    }, 240);
  };
  setTimeout(cycle, 2200);
  setInterval(cycle, 7500);
})();

// ==================== LOBBY SETTINGS (GRAPHICS QUALITY + SOUND & MUSIC) ====================
const openLobbySettingsBtn = document.getElementById('openLobbySettingsBtn');
const lobbySettingsModal = document.getElementById('lobbySettingsModal');
const closeLobbySettingsBtn = document.getElementById('closeLobbySettingsBtn');
const saveLobbySettingsBtn = document.getElementById('saveLobbySettingsBtn');
const resetGfxAutoBtn = document.getElementById('resetGfxAutoBtn');
const gfxQualityGrid = document.getElementById('gfxQualityGrid');
const gfxAutoHint = document.getElementById('gfxAutoHint');
const gfxStatusNote = document.getElementById('gfxStatusNote');
const lobbyMusicToggleBtn = document.getElementById('lobbyMusicToggleBtn');
const lobbyMusicVolSlider = document.getElementById('lobbyMusicVolSlider');
const lobbyMusicVolVal = document.getElementById('lobbyMusicVolVal');
const lobbySfxToggleBtn = document.getElementById('lobbySfxToggleBtn');
const lobbySfxVolSlider = document.getElementById('lobbySfxVolSlider');
const lobbySfxVolVal = document.getElementById('lobbySfxVolVal');

let audioSettings = loadAudioSettings();
function syncLobbyAudioEngine() {
  warzoneAudio.setMusicEnabled(audioSettings.musicEnabled);
  warzoneAudio.setSfxEnabled(audioSettings.sfxEnabled);
  warzoneAudio.setMusicVolume(audioSettings.musicVolume);
  warzoneAudio.setSfxVolume(audioSettings.sfxVolume);
}
syncLobbyAudioEngine();
function unlockLobbyAudio() {
  // Skip combat weapon MP3 preloads in the Lobby so the 3D King & arena load much faster!
  warzoneAudio.init({ preloadCombatSfx: false });
  if (audioSettings.musicEnabled) warzoneAudio.startAmbienceAndMusic({ preloadCombatSfx: false });
}
window.addEventListener('pointerdown', unlockLobbyAudio, { passive: true });
window.addEventListener('keydown', unlockLobbyAudio, { passive: true });
document.addEventListener('visibilitychange', () => {
  warzoneAudio.setBackgrounded(document.hidden);
});

function renderAudioSettingsUI() {
  const mPct = audioSettings.musicEnabled ? Math.round(audioSettings.musicVolume * 100) : 0;
  const sPct = audioSettings.sfxEnabled ? Math.round(audioSettings.sfxVolume * 100) : 0;
  if (lobbyMusicVolSlider) lobbyMusicVolSlider.value = String(mPct);
  if (lobbyMusicVolVal) lobbyMusicVolVal.textContent = audioSettings.musicEnabled ? `${mPct}%` : 'Muted';
  if (lobbyMusicToggleBtn) {
    lobbyMusicToggleBtn.textContent = audioSettings.musicEnabled ? '🎵' : '🔇';
    lobbyMusicToggleBtn.classList.toggle('muted', !audioSettings.musicEnabled);
  }
  if (lobbySfxVolSlider) lobbySfxVolSlider.value = String(sPct);
  if (lobbySfxVolVal) lobbySfxVolVal.textContent = audioSettings.sfxEnabled ? `${sPct}%` : 'Muted';
  if (lobbySfxToggleBtn) {
    lobbySfxToggleBtn.textContent = audioSettings.sfxEnabled ? '🔫' : '🔇';
    lobbySfxToggleBtn.classList.toggle('muted', !audioSettings.sfxEnabled);
  }
}

function renderGfxSettingsUI() {
  const rec = getDefaultGraphicsQuality();
  const recName = rec === 'low' ? 'Smooth (Low)' : (rec === 'high' ? 'Ultra (High)' : 'Balanced (Medium)');
  if (gfxAutoHint) gfxAutoHint.textContent = `Recommended for your device: ${recName}`;
  gfxQualityGrid?.querySelectorAll('[data-gfx-opt]').forEach((btn) => {
    const isSel = btn.getAttribute('data-gfx-opt') === currentGfxQuality;
    btn.classList.toggle('active', isSel);
    btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
  });
}

function openLobbySettingsModal() {
  audioSettings = loadAudioSettings();
  renderGfxSettingsUI();
  renderAudioSettingsUI();
  if (gfxStatusNote) {
    gfxStatusNote.textContent = `Graphics: ${gfxCfg.label} • Full AA/texture changes apply when entering a match.`;
  }
  lobbySettingsModal?.classList.remove('hidden');
}

openLobbySettingsBtn?.addEventListener('click', openLobbySettingsModal);
closeLobbySettingsBtn?.addEventListener('click', () => lobbySettingsModal?.classList.add('hidden'));
saveLobbySettingsBtn?.addEventListener('click', () => lobbySettingsModal?.classList.add('hidden'));
document.getElementById('deleteAccountBtn')?.addEventListener('click', async () => {
  if (!window.confirm('Delete your account profile from the cloud and clear all local game data (coins, levels, unlocked skins, puzzles, and session) on this device? This cannot be undone.')) return;
  const delBtn = document.getElementById('deleteAccountBtn');
  if (delBtn) { delBtn.disabled = true; delBtn.textContent = 'Deleting...'; }
  try {
    const u = getUser();
    if (u?.email && !String(u.email).includes('guest')) {
      await Promise.race([
        deletePlayerFromCloud(u.email, u.username || ''),
        new Promise((r) => setTimeout(r, 3500))
      ]);
    }
  } catch (_) {}
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('soldierChess')) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch (_) {}
  window.location.href = 'index.html';
});

gfxQualityGrid?.querySelectorAll('[data-gfx-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const opt = btn.getAttribute('data-gfx-opt');
    applyLobbyGraphicsQuality(opt);
    renderGfxSettingsUI();
    if (gfxStatusNote) {
      gfxStatusNote.textContent = `✅ Saved: ${gfxCfg.label} • Applied to Lobby now & next match!`;
    }
    if (recruitTicker) {
      recruitTicker.textContent = `⚙️ Graphics Quality set to ${gfxCfg.label}!`;
    }
  });
});

lobbyMusicVolSlider?.addEventListener('input', () => {
  const pct = parseInt(lobbyMusicVolSlider.value, 10) || 0;
  audioSettings = saveAudioSettings({ musicVolume: pct / 100, musicEnabled: pct > 0 });
  syncLobbyAudioEngine();
  if (audioSettings.musicEnabled) warzoneAudio.startAmbienceAndMusic({ preloadCombatSfx: false });
  renderAudioSettingsUI();
  if (gfxStatusNote) gfxStatusNote.textContent = `🎵 Music set to ${pct}% (synced with matches).`;
});

lobbyMusicToggleBtn?.addEventListener('click', () => {
  const nextEnabled = !audioSettings.musicEnabled;
  const vol = nextEnabled && audioSettings.musicVolume <= 0 ? 0.35 : audioSettings.musicVolume;
  audioSettings = saveAudioSettings({ musicEnabled: nextEnabled, musicVolume: vol });
  syncLobbyAudioEngine();
  if (nextEnabled) warzoneAudio.startAmbienceAndMusic({ preloadCombatSfx: false });
  renderAudioSettingsUI();
  if (gfxStatusNote) gfxStatusNote.textContent = nextEnabled ? `🎵 Music ON (${Math.round(vol * 100)}%)` : '🔇 Music Muted';
});

lobbySfxVolSlider?.addEventListener('input', () => {
  const pct = parseInt(lobbySfxVolSlider.value, 10) || 0;
  audioSettings = saveAudioSettings({ sfxVolume: pct / 100, sfxEnabled: pct > 0 });
  syncLobbyAudioEngine();
  warzoneAudio.play('click');
  renderAudioSettingsUI();
  if (gfxStatusNote) gfxStatusNote.textContent = `🔊 Weapon & SFX set to ${pct}% (synced with matches).`;
});

lobbySfxToggleBtn?.addEventListener('click', () => {
  const nextEnabled = !audioSettings.sfxEnabled;
  const vol = nextEnabled && audioSettings.sfxVolume <= 0 ? 1.0 : audioSettings.sfxVolume;
  audioSettings = saveAudioSettings({ sfxEnabled: nextEnabled, sfxVolume: vol });
  syncLobbyAudioEngine();
  if (nextEnabled) warzoneAudio.play('click');
  renderAudioSettingsUI();
  if (gfxStatusNote) gfxStatusNote.textContent = nextEnabled ? `🔊 Weapon & SFX ON (${Math.round(vol * 100)}%)` : '🔇 Weapon & SFX Muted';
});

resetGfxAutoBtn?.addEventListener('click', () => {
  const rec = getDefaultGraphicsQuality();
  applyLobbyGraphicsQuality(rec);
  renderGfxSettingsUI();
  if (gfxStatusNote) {
    gfxStatusNote.textContent = `↺ Auto-selected: ${gfxCfg.label} for this device.`;
  }
});

// ==================== LOBBY STAGE CUSTOMIZER & SQUAD LEADER SHOWCASE ====================
function applyLobbyStage({ boardThemeId, skyId, decorId, ringId, particles, isLeaderOverride = false, leaderName = '' }) {
  const theme = getLobbyBoardTheme(boardThemeId);
  const hasRealWorldProps = Boolean(LOBBY_THEME_WORLD_PROPS[theme.id]);

  // Swap board tiles & themed ground textures cleanly (default restores original camo + sand + soil PBR)
  if (theme.id === 'default') {
    lightTileMat.map = defaultLightTileMap;
    lightTileMat.color.set('#ffffff');
    darkTileMat.map = defaultDarkTileMap;
    darkTileMat.color.set('#ffffff');
    ground.material.map = soilDiff;
    ground.material.normalMap = soilNor;
    ground.material.color.set(theme.ground);
    ground.material.roughness = 0.94;
    ground.material.metalness = 0.0;
  } else {
    lightTileMat.map = null;
    lightTileMat.color.set(theme.light);
    darkTileMat.map = null;
    darkTileMat.color.set(theme.dark);
    const gMeta = THEME_GROUND_META[theme.id];
    const gTex = gMeta ? getThemeGroundTexture(theme.id) : null;
    if (gTex && gMeta) {
      ground.material.map = gTex;
      ground.material.normalMap = null;
      ground.material.color.set('#ffffff');
      ground.material.roughness = gMeta.roughness;
      ground.material.metalness = gMeta.metalness;
    } else {
      ground.material.map = null;
      ground.material.normalMap = null;
      ground.material.color.set(theme.ground);
    }
  }
  lightTileMat.needsUpdate = true;
  darkTileMat.needsUpdate = true;
  ground.material.needsUpdate = true;

  // Swap themed perimeter 3D ground dressing (craters, ocean shore, ooze, runes, hedges, etc.)
  if (!lobbyThemePropsRoot.userData._groundDressingCache) {
    lobbyThemePropsRoot.userData._groundDressingCache = new Map();
  }
  const gdCache = lobbyThemePropsRoot.userData._groundDressingCache;
  if (lobbyThemePropsRoot.userData._activeGroundDressing) {
    lobbyThemePropsRoot.userData._activeGroundDressing.visible = false;
    lobbyThemePropsRoot.userData._activeGroundDressing = null;
  }
  if (theme.id !== 'default' && THEME_GROUND_META[theme.id]) {
    let gdGrp = gdCache.get(theme.id);
    if (!gdGrp) {
      gdGrp = buildThemeGroundDressing(theme.id, {
        groundY: -0.65,
        isLowGfx: gfxCfg.quality === 'low'
      });
      gdCache.set(theme.id, gdGrp);
      scene.add(gdGrp);
    }
    gdGrp.visible = true;
    lobbyThemePropsRoot.userData._activeGroundDressing = gdGrp;
  }

  // ==================== THEMED CHESSBOARD FLOOR FOR ALL 10 LOBBIES ====================
  // Show the matching themed chessboard floor directly beneath the King in EVERY lobby (including Space/Hyperion Mech).
  const useSpaceHeroStage = false;
  boardGroup.visible = true;
  if (useSpaceHeroStage) {
    if (!lobbyThemePropsRoot.userData._heroStage) {
      const stageGrp = new THREE.Group();
      const sc = document.createElement('canvas');
      sc.width = sc.height = 512;
      const sctx = sc.getContext('2d');
      const sg = sctx.createRadialGradient(256, 256, 18, 256, 256, 256);
      sg.addColorStop(0.0, 'rgba(255,255,255,0.28)');
      sg.addColorStop(0.45, 'rgba(180,192,210,0.16)');
      sg.addColorStop(0.75, 'rgba(60,72,92,0.18)');
      sg.addColorStop(1.0, 'rgba(15,23,42,0.45)');
      sctx.fillStyle = '#334155';
      sctx.fillRect(0, 0, 512, 512);
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 512, 512);
      sctx.strokeStyle = 'rgba(255,255,255,0.18)';
      sctx.lineWidth = 3;
      [92, 152, 206, 240].forEach((rr) => {
        sctx.beginPath(); sctx.arc(256, 256, rr, 0, Math.PI * 2); sctx.stroke();
      });
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        sctx.strokeStyle = 'rgba(255,255,255,0.08)';
        sctx.lineWidth = 2;
        sctx.beginPath();
        sctx.moveTo(256 + Math.cos(ang) * 92, 256 + Math.sin(ang) * 92);
        sctx.lineTo(256 + Math.cos(ang) * 240, 256 + Math.sin(ang) * 240);
        sctx.stroke();
      }
      const stageTex = new THREE.CanvasTexture(sc);
      if ('colorSpace' in stageTex) stageTex.colorSpace = THREE.SRGBColorSpace;
      const outerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.72, metalness: 0.35 });
      const innerMat = new THREE.MeshStandardMaterial({ map: stageTex, color: '#cbd5e1', roughness: 0.56, metalness: 0.30 });
      const trimMat = new THREE.MeshStandardMaterial({ color: '#eab308', emissive: '#eab308', emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.6 });
      const pillarMat = new THREE.MeshStandardMaterial({ color: '#273244', roughness: 0.62, metalness: 0.42 });
      const capMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
      const outerStep = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 0.24, 48), outerMat);
      outerStep.position.y = -0.30;
      outerStep.receiveShadow = true;
      stageGrp.add(outerStep);
      const midStep = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.55, 0.22, 48), outerMat);
      midStep.position.y = -0.10;
      midStep.receiveShadow = true;
      stageGrp.add(midStep);
      const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.08, 48), innerMat);
      topPlate.position.y = BOARD_TILE_TOP_Y - 0.04;
      topPlate.receiveShadow = true;
      stageGrp.add(topPlate);
      const outerGlowRing = new THREE.Mesh(new THREE.RingGeometry(2.58, 2.72, 64), trimMat);
      outerGlowRing.rotation.x = -Math.PI / 2;
      outerGlowRing.position.y = BOARD_TILE_TOP_Y + 0.003;
      stageGrp.add(outerGlowRing);
      const lowerGlowRing = new THREE.Mesh(new THREE.RingGeometry(3.32, 3.42, 64), trimMat);
      lowerGlowRing.rotation.x = -Math.PI / 2;
      lowerGlowRing.position.y = 0.014;
      stageGrp.add(lowerGlowRing);
      [
        [-3.15, -2.35, 1.55],
        [ 3.15, -2.35, 1.55],
        [-4.65, -0.55, 1.05],
        [ 4.65, -0.55, 1.05]
      ].forEach(([px, pz, ph]) => {
        const col = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 6), outerMat);
        base.position.y = 0.11;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.30, ph, 0.30), pillarMat);
        shaft.position.y = 0.22 + ph / 2;
        shaft.rotation.y = Math.PI / 4;
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), capMat);
        cap.position.y = 0.22 + ph + 0.20;
        col.add(base, shaft, cap);
        col.position.set(px, -0.18, pz);
        col.lookAt(0, 0, 0);
        stageGrp.add(col);
      });
      scene.add(stageGrp);
      lobbyThemePropsRoot.userData._heroStage = { stageGrp, outerMat, innerMat, trimMat, pillarMat, capMat };
    }
    const hs = lobbyThemePropsRoot.userData._heroStage;
    const aMeta = THEME_ARENA_META[theme.id];
    hs.outerMat.color.set(aMeta ? aMeta.slabColor : '#2c261f');
    hs.outerMat.roughness = aMeta ? aMeta.slabRough : 0.78;
    hs.outerMat.metalness = aMeta ? aMeta.slabMetal : 0.25;
    hs.innerMat.color.set(aMeta ? aMeta.lightBase : '#cbd5e1');
    hs.pillarMat.color.set(aMeta ? aMeta.rimColor : '#3b3329');
    const accentHex = aMeta ? aMeta.accentColor : '#22d3ee';
    hs.trimMat.color.set(accentHex);
    hs.trimMat.emissive.set(accentHex);
    hs.trimMat.emissiveIntensity = aMeta ? Math.max(0.38, aMeta.trimEmissive) : 0.45;
    hs.capMat.color.set(accentHex);
    hs.stageGrp.visible = true;
  } else if (lobbyThemePropsRoot.userData._heroStage?.stageGrp) {
    lobbyThemePropsRoot.userData._heroStage.stageGrp.visible = false;
  }
  if (!lobbyThemePropsRoot.userData._arenaFrameCache) {
    lobbyThemePropsRoot.userData._arenaFrameCache = new Map();
  }
  const afCache = lobbyThemePropsRoot.userData._arenaFrameCache;
  if (lobbyThemePropsRoot.userData._activeArenaFrame) {
    lobbyThemePropsRoot.userData._activeArenaFrame.visible = false;
    lobbyThemePropsRoot.userData._activeArenaFrame = null;
  }
  if (theme.id !== 'default') {
    let afEntry = afCache.get(theme.id);
    if (!afEntry) {
      const af = buildThemedArenaFrame(theme.id, {
        boardSpan: BOARD_SPAN,
        slabMat,
        rimMat: null,
        lightTileMat,
        darkTileMats: [darkTileMat],
        isLowGfx: gfxCfg.quality === 'low'
      });
      afEntry = {
        group: af.group,
        lightMap: lightTileMat.map,
        darkMap: darkTileMat.map,
        lightRough: lightTileMat.roughness,
        darkRough: darkTileMat.roughness,
        lightMetal: lightTileMat.metalness,
        darkMetal: darkTileMat.metalness
      };
      afCache.set(theme.id, afEntry);
      boardGroup.add(afEntry.group);
    } else {
      lightTileMat.map = afEntry.lightMap;
      lightTileMat.color.set('#ffffff');
      lightTileMat.roughness = afEntry.lightRough;
      lightTileMat.metalness = afEntry.lightMetal;
      lightTileMat.needsUpdate = true;
      darkTileMat.map = afEntry.darkMap;
      darkTileMat.color.set('#ffffff');
      darkTileMat.roughness = afEntry.darkRough;
      darkTileMat.metalness = afEntry.darkMetal;
      darkTileMat.needsUpdate = true;
    }
    afEntry.group.visible = true;
    lobbyThemePropsRoot.userData._activeArenaFrame = afEntry.group;
  }

  // Single-draw-call ambient particles in Lobby (0 overhead on Low graphics!)
  if (lobbyThemePropsRoot.userData._ambientPts) {
    scene.remove(lobbyThemePropsRoot.userData._ambientPts.points);
    lobbyThemePropsRoot.userData._ambientPts.points.geometry?.dispose();
    lobbyThemePropsRoot.userData._ambientPts.points.material?.dispose();
    lobbyThemePropsRoot.userData._ambientPts = null;
  }
  if (particles !== false && gfxCfg.quality !== 'low') {
    const amb = buildAmbientArenaParticles(theme.id, { quality: gfxCfg.quality, groundY: -0.65 });
    if (amb) {
      scene.add(amb.points);
      lobbyThemePropsRoot.userData._ambientPts = amb;
    }
  }

  // Swap real 3D battlefield world props around the Lobby chessboard!
  ensureLobbyThemeWorldProps(theme.id);
  // Sync entire Lobby UI colors, borders & glows to the active theme palette!
  applyUiTheme(theme.id);

  // Slab, fog & lighting
  slabMat.color.set(theme.slab);
  scene.fog.color.set(theme.fog);
  scene.fog.density = theme.fogDensity;
  lobbyHemiLight.color.set(theme.hemiSky);
  lobbyHemiLight.groundColor.set(theme.hemiGround);
  keyLight.color.set(theme.keyLight);
  rimLight.color.set(theme.rimLight);
  goldLight.color.set(theme.goldLight);

  // 360 Skybox (auto matches board theme)
  const resolvedSkyId = (!skyId || skyId === 'auto') ? (theme.defaultSky || 'default') : skyId;
  const skyOpt = getLobbySkyOption(resolvedSkyId);
  if (skyOpt && skyOpt.url) setLobbySkyTexture(skyOpt.url);

  // 4-Corner Decor Props (hide generic auto props when real 3D theme world buildings/ships are shown)
  const isManualDecor = decorId && decorId !== 'auto';
  if (hasRealWorldProps && !isManualDecor) {
    lobbyDecorGroup.visible = false;
  } else {
    lobbyDecorGroup.visible = true;
    const resolvedDecorId = isManualDecor ? decorId : (theme.defaultDecor || 'trees');
    buildLobbyDecor(resolvedDecorId, theme.rimLight || '#f59e0b');
  }

  // Podium Ring FX (sync outer ring with chosen Lobby Ring or equipped King theme!)
  const resolvedRingId = (!ringId || ringId === 'auto') ? (theme.defaultRing || 'classic') : ringId;
  const ringOpt = getLobbyRingOption(resolvedRingId);
  const eq = loadProgress().equippedItems || [];
  const kingInfo = getEquippedKingInfo(eq);
  if (ringOpt && ringOpt.color) {
    podiumRing.material.color.set(ringOpt.color);
    if (ringId && ringId !== 'auto') {
      setPedestalAccent(heroPedestal, ringOpt.color);
    } else {
      setPedestalAccent(heroPedestal, kingInfo.accent || ringOpt.color);
    }
  } else {
    const fallbackColor = eq.includes('gold-king') ? '#fde047' : (kingInfo.accent || '#eab308');
    podiumRing.material.color.set(fallbackColor);
    setPedestalAccent(heroPedestal, fallbackColor);
  }

  // Ambient Particles (automatically gated by Low graphics mode)
  particleMat.color.set(theme.particleColor || '#fde68a');
  lobbyParticlesWanted = particles !== false;
  updateLobbyParticlesVisibility();

  // Team Leader lobby badge
  const stageBadge = document.getElementById('lobbyStageBadge');
  if (stageBadge) {
    if (isLeaderOverride && leaderName) {
      stageBadge.textContent = `👑 ${leaderName}'s Lobby: ${theme.icon} ${theme.name}`;
      stageBadge.classList.remove('hidden');
    } else {
      stageBadge.classList.add('hidden');
    }
  }
  requestLobbyShadowUpdate();
}

function maybeRefreshLeaderCloudProfile(leaderEmail) {
  if (!leaderEmail) return;
  const key = leaderEmail.toLowerCase();
  const cached = leaderProfileCache.get(key);
  if (cached && (Date.now() - cached.ts) < 60000) return;
  leaderProfileCache.set(key, { ts: Date.now(), equippedItems: cached?.equippedItems || null });
  fetchPlayerByEmail(leaderEmail).then((prof) => {
    if (!prof) return;
    leaderProfileCache.set(key, {
      ts: Date.now(),
      equippedItems: Array.isArray(prof.equippedItems) ? prof.equippedItems : []
    });
    const curLead = (currentSquad?.leader?.email || '').toLowerCase();
    if (curLead === key) refreshLobbyStage();
  }).catch(() => {});
}

function refreshLobbyStage() {
  const prog = loadProgress();
  const pLvl = getPlayerLevelInfo(prog).level;
  const prefs = loadLobbyStagePrefs();

  // 1) Optional read-only URL preview (?previewLobby=board-pirate etc.) — never saves or unlocks anything!
  const previewLobbyParam = new URLSearchParams(window.location.search).get('previewLobby');
  if (previewLobbyParam && (previewLobbyParam === 'default' || LOBBY_BOARD_THEMES[previewLobbyParam])) {
    const pTheme = getLobbyBoardTheme(previewLobbyParam);
    applyLobbyStage({
      boardThemeId: pTheme.id,
      skyId: pTheme.defaultSky || 'auto',
      decorId: pTheme.defaultDecor || 'auto',
      ringId: pTheme.defaultRing || 'auto',
      particles: prefs.particles,
      isLeaderOverride: false
    });
    return;
  }

  // 2) Active Squad where ANOTHER player is Team Lead -> show Leader's lobby background!
  const myEmail = (getUser().email || '').toLowerCase();
  const lead = currentSquad?.id ? currentSquad.leader : null;
  const leadEmail = (lead?.email || '').toLowerCase();
  if (lead && leadEmail && leadEmail !== myEmail) {
    maybeRefreshLeaderCloudProfile(leadEmail);
    const cached = leaderProfileCache.get(leadEmail);
    const leadEquipped = (cached && Array.isArray(cached.equippedItems) && cached.equippedItems.length)
      ? cached.equippedItems
      : (Array.isArray(lead.equippedItems) ? lead.equippedItems : []);
    const leadBoardId = getEquippedBoardId(leadEquipped);
    const leadTheme = getLobbyBoardTheme(leadBoardId);
    const leadName = lead.username ? `@${lead.username}` : (lead.name || 'Team Lead');
    applyLobbyStage({
      boardThemeId: leadTheme.id,
      skyId: leadTheme.defaultSky,
      decorId: leadTheme.defaultDecor,
      ringId: leadTheme.defaultRing,
      particles: prefs.particles,
      isLeaderOverride: true,
      leaderName: leadName
    });
    return;
  }

  // 3) Solo or Team Lead -> apply player's own Lobby Stage customization
  const boardThemeId = prefs.syncWithBoard
    ? getEquippedBoardId(prog.equippedItems || [])
    : (LOBBY_BOARD_THEMES[prefs.boardThemeId] ? prefs.boardThemeId : 'default');
  const skyOpt = getLobbySkyOption(prefs.skyId);
  const safeSky = isLobbyExtraUnlocked(skyOpt, prefs, pLvl) ? skyOpt.id : 'auto';
  const decorOpt = LOBBY_DECOR_OPTIONS.find((d) => d.id === prefs.decorId) || LOBBY_DECOR_OPTIONS[0];
  const safeDecor = isLobbyExtraUnlocked(decorOpt, prefs, pLvl) ? decorOpt.id : 'auto';
  const ringOpt = getLobbyRingOption(prefs.ringId);
  const safeRing = isLobbyExtraUnlocked(ringOpt, prefs, pLvl) ? ringOpt.id : 'auto';

  applyLobbyStage({
    boardThemeId,
    skyId: safeSky,
    decorId: safeDecor,
    ringId: safeRing,
    particles: prefs.particles,
    isLeaderOverride: false
  });
}

function renderLobbyStageModal() {
  const modal = document.getElementById('lobbyStageModal');
  const content = document.getElementById('stageTabContent');
  const syncChk = document.getElementById('stageSyncWithBoardChk');
  const partChk = document.getElementById('stageParticlesChk');
  const leadNote = document.getElementById('stageLeaderNote');
  if (!modal || !content) return;

  const prog = loadProgress();
  const ownedBoards = TEMP_UNLOCK_ALL_FOR_TESTING
    ? new Set(Object.keys(LOBBY_BOARD_THEMES))
    : new Set(['default', ...TEMP_UNLOCK_ITEMS, ...(prog.unlockedItems || []).filter((id) => id.startsWith('board-'))]);
  const pLvl = getPlayerLevelInfo(prog).level;
  const coins = prog.coins ?? 0;
  const prefs = loadLobbyStagePrefs();

  if (syncChk) syncChk.checked = prefs.syncWithBoard;
  if (partChk) partChk.checked = prefs.particles;
  if (leadNote) {
    const inSq = Boolean(currentSquad?.id && getLocalSquadMembers(currentSquad).length > 1);
    leadNote.classList.toggle('hidden', !inSq);
  }

  document.querySelectorAll('.stage-tab').forEach((t) => {
    t.classList.toggle('active', t.getAttribute('data-stage-tab') === activeStageTab);
  });

  const activeBoardId = prefs.syncWithBoard
    ? getEquippedBoardId(prog.equippedItems || [])
    : (prefs.boardThemeId || 'default');

  if (activeStageTab === 'boards') {
    content.innerHTML = BOARD_THEME_ORDER.map((id) => {
      const th = getLobbyBoardTheme(id);
      const isOwned = ownedBoards.has(id);
      const isActive = activeBoardId === id;
      const bgStyle = `background:linear-gradient(135deg, ${th.light} 0%, ${th.light} 48%, ${th.dark} 52%, ${th.dark} 100%);`;
      let btn = '';
      if (isActive) {
        btn = '<button type="button" class="lobby-btn" disabled style="border-color:#22c55e;color:#86efac;">✅ Active</button>';
      } else if (isOwned) {
        btn = `<button type="button" class="lobby-btn" data-stage-board="${id}">Use in Lobby</button>`;
      } else {
        btn = `<button type="button" class="lobby-btn" data-stage-buyboard="${id}" style="border-color:#38bdf8;color:#bae6fd;">🛒 Get in Store</button>`;
      }
      return `
        <div class="stage-card ${isActive ? 'active' : ''}">
          <div class="stage-card-swatch" style="${bgStyle}">${th.icon}</div>
          <div class="stage-card-title">${th.name}</div>
          <div class="stage-card-sub">${isOwned ? 'Unlocked' : 'Buy from Store'}</div>
          ${btn}
        </div>
      `;
    }).join('');
    content.querySelectorAll('[data-stage-board]').forEach((b) => {
      b.addEventListener('click', () => {
        saveLobbyStagePrefs({ syncWithBoard: false, boardThemeId: b.getAttribute('data-stage-board') });
        refreshLobbyStage();
        renderLobbyStageModal();
      });
    });
    content.querySelectorAll('[data-stage-buyboard]').forEach((b) => {
      b.addEventListener('click', () => {
        const bid = b.getAttribute('data-stage-buyboard');
        const cat = bid.replace('board-', '');
        modal.classList.add('hidden');
        activeShopCategory = cat || 'tactical';
        openShop();
      });
    });
  } else if (activeStageTab === 'sky') {
    content.innerHTML = LOBBY_SKY_OPTIONS.map((sk) => {
      const unlocked = isLobbyExtraUnlocked(sk, prefs, pLvl);
      const isActive = prefs.skyId === sk.id;
      const swatchStyle = sk.preview
        ? `background-image:url('${sk.preview}');`
        : 'background:linear-gradient(135deg,#0f172a,#334155);';
      let btn = '';
      if (isActive) {
        btn = '<button type="button" class="lobby-btn" disabled style="border-color:#22c55e;color:#86efac;">✅ Active</button>';
      } else if (unlocked) {
        btn = `<button type="button" class="lobby-btn" data-stage-sky="${sk.id}">Equip 360° Sky</button>`;
      } else {
        btn = `<button type="button" class="lobby-btn" data-stage-unlock="${sk.id}" data-stage-cost="${sk.cost}" ${coins >= sk.cost ? '' : 'disabled style="opacity:0.55;"'}>${coins >= sk.cost ? `🪙 Unlock (${sk.cost})` : `🔒 Lv.${sk.freeLevel} / ${sk.cost}🪙`}</button>`;
      }
      return `
        <div class="stage-card ${isActive ? 'active' : ''}">
          <div class="stage-card-swatch" style="${swatchStyle}">${sk.preview ? '' : sk.icon}</div>
          <div class="stage-card-title">${sk.icon} ${sk.name}</div>
          <div class="stage-card-sub">${unlocked ? 'Unlocked' : `Free at Lv.${sk.freeLevel}`}</div>
          ${btn}
        </div>
      `;
    }).join('');
    content.querySelectorAll('[data-stage-sky]').forEach((b) => {
      b.addEventListener('click', () => {
        saveLobbyStagePrefs({ skyId: b.getAttribute('data-stage-sky') });
        refreshLobbyStage();
        renderLobbyStageModal();
      });
    });
  } else if (activeStageTab === 'decor') {
    content.innerHTML = LOBBY_DECOR_OPTIONS.map((d) => {
      const unlocked = isLobbyExtraUnlocked(d, prefs, pLvl);
      const isActive = prefs.decorId === d.id;
      let btn = '';
      if (isActive) {
        btn = '<button type="button" class="lobby-btn" disabled style="border-color:#22c55e;color:#86efac;">✅ Active</button>';
      } else if (unlocked) {
        btn = `<button type="button" class="lobby-btn" data-stage-decor="${d.id}">Equip Decor</button>`;
      } else {
        btn = `<button type="button" class="lobby-btn" data-stage-unlock="${d.id}" data-stage-cost="${d.cost}" ${coins >= d.cost ? '' : 'disabled style="opacity:0.55;"'}>${coins >= d.cost ? `🪙 Unlock (${d.cost})` : `🔒 Lv.${d.freeLevel} / ${d.cost}🪙`}</button>`;
      }
      return `
        <div class="stage-card ${isActive ? 'active' : ''}">
          <div class="stage-card-swatch" style="background:linear-gradient(135deg,#1e293b,#0f172a);">${d.icon}</div>
          <div class="stage-card-title">${d.name}</div>
          <div class="stage-card-sub">${unlocked ? '4-Corner Props' : `Free at Lv.${d.freeLevel}`}</div>
          ${btn}
        </div>
      `;
    }).join('');
    content.querySelectorAll('[data-stage-decor]').forEach((b) => {
      b.addEventListener('click', () => {
        saveLobbyStagePrefs({ decorId: b.getAttribute('data-stage-decor') });
        refreshLobbyStage();
        renderLobbyStageModal();
      });
    });
  } else {
    content.innerHTML = LOBBY_RING_OPTIONS.map((r) => {
      const unlocked = isLobbyExtraUnlocked(r, prefs, pLvl);
      const isActive = prefs.ringId === r.id;
      const ringCol = r.color || '#eab308';
      let btn = '';
      if (isActive) {
        btn = '<button type="button" class="lobby-btn" disabled style="border-color:#22c55e;color:#86efac;">✅ Active</button>';
      } else if (unlocked) {
        btn = `<button type="button" class="lobby-btn" data-stage-ring="${r.id}">Equip Ring</button>`;
      } else {
        btn = `<button type="button" class="lobby-btn" data-stage-unlock="${r.id}" data-stage-cost="${r.cost}" ${coins >= r.cost ? '' : 'disabled style="opacity:0.55;"'}>${coins >= r.cost ? `🪙 Unlock (${r.cost})` : `🔒 Lv.${r.freeLevel} / ${r.cost}🪙`}</button>`;
      }
      return `
        <div class="stage-card ${isActive ? 'active' : ''}">
          <div class="stage-card-swatch" style="background:radial-gradient(circle, ${ringCol}33 0%, #0f172a 72%);box-shadow:inset 0 0 18px ${ringCol}55;">${r.icon}</div>
          <div class="stage-card-title">${r.name}</div>
          <div class="stage-card-sub">${unlocked ? 'Podium FX' : `Free at Lv.${r.freeLevel}`}</div>
          ${btn}
        </div>
      `;
    }).join('');
    content.querySelectorAll('[data-stage-ring]').forEach((b) => {
      b.addEventListener('click', () => {
        saveLobbyStagePrefs({ ringId: b.getAttribute('data-stage-ring') });
        refreshLobbyStage();
        renderLobbyStageModal();
      });
    });
  }

  content.querySelectorAll('[data-stage-unlock]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-stage-unlock');
      const cost = Number(b.getAttribute('data-stage-cost')) || 0;
      const res = spendCoins(cost);
      if (!res.ok) return;
      const cur = loadLobbyStagePrefs();
      const nextPatch = { ownedExtras: [...cur.ownedExtras, id] };
      saveLobbyStagePrefs(nextPatch);
      const tabAtBuy = activeStageTab;
      const meta = tabAtBuy === 'sky'
        ? LOBBY_SKY_OPTIONS.find((x) => x.id === id)
        : tabAtBuy === 'decor'
          ? LOBBY_DECOR_OPTIONS.find((x) => x.id === id)
          : LOBBY_RING_OPTIONS.find((x) => x.id === id);
      renderLobbyStageModal();
      try { renderHUD(); } catch (_) {}
      const typeLabel = tabAtBuy === 'sky' ? '360° SKY' : (tabAtBuy === 'decor' ? 'DECOR PROPS' : 'RING FX');
      showRewardUnlockPopup({
        typeLabel,
        title: meta ? meta.name : id,
        sub: `Unlocked! Equip now or anytime under Stage → ${typeLabel}.`,
        img: meta?.preview || '',
        icon: meta?.icon || '🏠',
        equipLabel: '⚡ Equip',
        onEquip: () => {
          const p = {};
          if (tabAtBuy === 'sky') p.skyId = id;
          else if (tabAtBuy === 'decor') p.decorId = id;
          else if (tabAtBuy === 'ring') p.ringId = id;
          saveLobbyStagePrefs(p);
          refreshLobbyStage();
          renderLobbyStageModal();
          showGlobalToast(`✅ Equipped ${meta ? meta.name : id}!`);
        }
      });
    });
  });

  modal.classList.remove('hidden');
  warzoneAudio.play('popup');
}

document.getElementById('railStageBtn')?.addEventListener('click', () => {
  renderLobbyStageModal();
});
document.getElementById('closeLobbyStageBtn')?.addEventListener('click', () => {
  document.getElementById('lobbyStageModal')?.classList.add('hidden');
});
document.querySelectorAll('.stage-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeStageTab = tab.getAttribute('data-stage-tab') || 'boards';
    renderLobbyStageModal();
  });
});
document.getElementById('stageSyncWithBoardChk')?.addEventListener('change', (e) => {
  saveLobbyStagePrefs({ syncWithBoard: Boolean(e.target.checked) });
  refreshLobbyStage();
  renderLobbyStageModal();
});
document.getElementById('stageParticlesChk')?.addEventListener('change', (e) => {
  saveLobbyStagePrefs({ particles: Boolean(e.target.checked) });
  refreshLobbyStage();
});

refreshLobbyStage();
