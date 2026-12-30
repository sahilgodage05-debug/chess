import { TEMP_UNLOCK_ALL_FOR_TESTING } from './progression.js?v=53';

// ==================== LOBBY STAGE CUSTOMIZATION (BOARDS, 360 SKIES, DECOR & FX) ====================
// Reuses existing Store board-* IDs from progression.js so purchased themes customize
// the 3D lobby immediately and automatically showcase the Squad Team Leader's lobby.

const LOBBY_STAGE_KEY = 'soldierChessLobbyStage_v1';

export const LOBBY_BOARD_THEMES = {
  default: {
    id: 'default',
    name: 'Warzone Base',
    icon: '🪖',
    light: '#e7dac0',
    dark: '#4a5a42',
    lightUseCamo: false,
    darkUseCamo: true,
    slab: '#2b251e',
    ground: '#9c866e',
    fog: '#1e222b',
    fogDensity: 0.015,
    hemiSky: '#fff3e0',
    hemiGround: '#1e293b',
    keyLight: '#fff5e4',
    rimLight: '#38bdf8',
    goldLight: '#f59e0b',
    particleColor: '#fde68a',
    defaultSky: 'sunset',
    defaultDecor: 'trees',
    defaultRing: 'classic'
  },
  'board-tactical': {
    id: 'board-tactical',
    name: 'Iron Strike Spec-Ops',
    icon: '⚔️',
    light: '#cbd5e1',
    dark: '#334155',
    slab: '#1e293b',
    ground: '#3a3f47',
    fog: '#4c5460',
    fogDensity: 0.013,
    hemiSky: '#dbeafe',
    hemiGround: '#1e293b',
    keyLight: '#f8fafc',
    rimLight: '#38bdf8',
    goldLight: '#f59e0b',
    particleColor: '#93c5fd',
    defaultSky: 'sunset',
    defaultDecor: 'flags',
    defaultRing: 'cyan'
  },
  'board-space': {
    id: 'board-space',
    name: 'Starforge Orbital',
    icon: '🚀',
    light: '#cbd5e1',
    dark: '#1e293b',
    slab: '#0f172a',
    ground: '#334155',
    fog: '#090e1a',
    fogDensity: 0.014,
    hemiSky: '#93c5fd',
    hemiGround: '#0f172a',
    keyLight: '#e0f2fe',
    rimLight: '#22d3ee',
    goldLight: '#818cf8',
    particleColor: '#bae6fd',
    defaultSky: 'midnight',
    defaultDecor: 'beacons',
    defaultRing: 'cyan'
  },
  'board-pirate': {
    id: 'board-pirate',
    name: 'Blacktide Raiders',
    icon: '🏴‍☠️',
    light: '#ebd4a7',
    dark: '#5c3c24',
    slab: '#3b2618',
    ground: '#8f724d',
    fog: '#2c221b',
    fogDensity: 0.016,
    hemiSky: '#fde68a',
    hemiGround: '#1e3a5f',
    keyLight: '#ffd996',
    rimLight: '#38bdf8',
    goldLight: '#f59e0b',
    particleColor: '#fcd34d',
    defaultSky: 'sunset',
    defaultDecor: 'braziers',
    defaultRing: 'classic'
  },
  'board-cube': {
    id: 'board-cube',
    name: 'Prism Voxel Realm',
    icon: '🧊',
    light: '#d9f99d',
    dark: '#4d7c0f',
    slab: '#5c4033',
    ground: '#65a30d',
    fog: '#1e3a3a',
    fogDensity: 0.013,
    hemiSky: '#e0f2fe',
    hemiGround: '#365314',
    keyLight: '#fef9c3',
    rimLight: '#22d3ee',
    goldLight: '#facc15',
    particleColor: '#d9f99d',
    defaultSky: 'default',
    defaultDecor: 'trees',
    defaultRing: 'classic'
  },
  'board-blocky': {
    id: 'board-blocky',
    name: 'Brickforge Kingdom',
    icon: '🧱',
    light: '#e2e8f0',
    dark: '#64748b',
    slab: '#3f3f46',
    ground: '#52525b',
    fog: '#27272a',
    fogDensity: 0.015,
    hemiSky: '#f1f5f9',
    hemiGround: '#27272a',
    keyLight: '#ffedd5',
    rimLight: '#f97316',
    goldLight: '#facc15',
    particleColor: '#fed7aa',
    defaultSky: 'sunset',
    defaultDecor: 'flags',
    defaultRing: 'ember'
  },
  'board-zombie': {
    id: 'board-zombie',
    name: 'Deadzone Outbreak',
    icon: '🧟',
    light: '#9ca38c',
    dark: '#313d2e',
    slab: '#1f241c',
    ground: '#3d3f31',
    fog: '#121a14',
    fogDensity: 0.019,
    hemiSky: '#a3e635',
    hemiGround: '#1a2e05',
    keyLight: '#d9f99d',
    rimLight: '#4ade80',
    goldLight: '#ea580c',
    particleColor: '#bef264',
    defaultSky: 'midnight',
    defaultDecor: 'braziers',
    defaultRing: 'ember'
  },
  'board-adv': {
    id: 'board-adv',
    name: 'Ironkeep Legends',
    icon: '🏹',
    light: '#d6c7b2',
    dark: '#4f463d',
    slab: '#292524',
    ground: '#44403c',
    fog: '#1a1615',
    fogDensity: 0.017,
    hemiSky: '#fed7aa',
    hemiGround: '#292524',
    keyLight: '#ffedd5',
    rimLight: '#fb923c',
    goldLight: '#eab308',
    particleColor: '#fdba74',
    defaultSky: 'ember',
    defaultDecor: 'braziers',
    defaultRing: 'ember'
  },
  'board-rpg': {
    id: 'board-rpg',
    name: 'Aetherguard Heroes',
    icon: '🧙',
    light: '#ede9fe',
    dark: '#4c51bf',
    slab: '#312e81',
    ground: '#3f6212',
    fog: '#1e1b4b',
    fogDensity: 0.015,
    hemiSky: '#ddd6fe',
    hemiGround: '#1e1b4b',
    keyLight: '#fef3c7',
    rimLight: '#c084fc',
    goldLight: '#fbbf24',
    particleColor: '#e9d5ff',
    defaultSky: 'ember',
    defaultDecor: 'crystals',
    defaultRing: 'arcane'
  },
  'board-wiz': {
    id: 'board-wiz',
    name: 'Bloodmoon Arcane',
    icon: '🔮',
    light: '#c4b5fd',
    dark: '#2e1065',
    slab: '#181126',
    ground: '#271e38',
    fog: '#120a24',
    fogDensity: 0.018,
    hemiSky: '#a78bfa',
    hemiGround: '#0f0720',
    keyLight: '#f5d0fe',
    rimLight: '#a855f7',
    goldLight: '#38bdf8',
    particleColor: '#c084fc',
    defaultSky: 'ember',
    defaultDecor: 'crystals',
    defaultRing: 'arcane'
  }
};

export const BOARD_THEME_ORDER = [
  'default',
  'board-tactical',
  'board-space',
  'board-pirate',
  'board-cube',
  'board-blocky',
  'board-zombie',
  'board-adv',
  'board-rpg',
  'board-wiz'
];

export const LOBBY_SKY_OPTIONS = [
  { id: 'auto', name: 'Match Board Theme', icon: '✨', url: null, cost: 0, freeLevel: 1, preview: '' },
  { id: 'default', name: 'Daylight Blue', icon: '☀️', url: './assets/pbr/sunset_sky.jpg', cost: 0, freeLevel: 1, preview: './assets/pbr/sunset_sky.jpg' },
  { id: 'sunset', name: 'Golden Sunset Warzone', icon: '🌅', url: './assets/pbr/sky_sunset_warzone.jpg', cost: 0, freeLevel: 1, preview: './assets/pbr/sky_sunset_warzone.jpg' },
  { id: 'midnight', name: 'Midnight Tactical Ops', icon: '🌙', url: './assets/pbr/sky_midnight_ops.jpg', cost: 15000, freeLevel: 5, preview: './assets/pbr/sky_midnight_ops.jpg' },
  { id: 'ember', name: 'Ember Twilight Realms', icon: '🔥', url: './assets/pbr/sky_ember_twilight.jpg', cost: 25000, freeLevel: 10, preview: './assets/pbr/sky_ember_twilight.jpg' }
];

export const LOBBY_DECOR_OPTIONS = [
  { id: 'auto', name: 'Match Board Theme', icon: '✨', cost: 0, freeLevel: 1 },
  { id: 'trees', name: 'Warzone Pines', icon: '🌲', cost: 0, freeLevel: 1 },
  { id: 'flags', name: 'Command Banners', icon: '🚩', cost: 0, freeLevel: 1 },
  { id: 'braziers', name: 'War Braziers', icon: '🔥', cost: 10000, freeLevel: 3 },
  { id: 'beacons', name: 'Holo Beacons', icon: '📡', cost: 15000, freeLevel: 5 },
  { id: 'crystals', name: 'Arcane Pylons', icon: '💎', cost: 22000, freeLevel: 10 }
];

export const LOBBY_RING_OPTIONS = [
  { id: 'auto', name: 'Match Board Theme', icon: '✨', color: null, cost: 0, freeLevel: 1 },
  { id: 'classic', name: 'Gold Command Ring', icon: '🟡', color: '#eab308', cost: 0, freeLevel: 1 },
  { id: 'cyan', name: 'Tactical Holo Ring', icon: '🔵', color: '#22d3ee', cost: 0, freeLevel: 1 },
  { id: 'ember', name: 'Infernal Ember Ring', icon: '🟠', color: '#f97316', cost: 8000, freeLevel: 5 },
  { id: 'arcane', name: 'Royal Arcane Ring', icon: '🟣', color: '#c084fc', cost: 12000, freeLevel: 10 }
];

export function getEquippedBoardId(equippedItems = []) {
  const eq = Array.isArray(equippedItems) ? equippedItems : [];
  for (let i = eq.length - 1; i >= 0; i--) {
    const id = eq[i];
    if (typeof id === 'string' && id.startsWith('board-') && LOBBY_BOARD_THEMES[id]) {
      return id;
    }
  }
  return 'default';
}

export function getLobbyBoardTheme(themeId) {
  return LOBBY_BOARD_THEMES[themeId] || LOBBY_BOARD_THEMES.default;
}

export function getLobbySkyOption(skyId) {
  return LOBBY_SKY_OPTIONS.find((s) => s.id === skyId) || LOBBY_SKY_OPTIONS[0];
}

export function getLobbyRingOption(ringId) {
  return LOBBY_RING_OPTIONS.find((r) => r.id === ringId) || LOBBY_RING_OPTIONS[0];
}

export function loadLobbyStagePrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOBBY_STAGE_KEY) || '{}');
    return {
      syncWithBoard: raw.syncWithBoard !== false,
      boardThemeId: typeof raw.boardThemeId === 'string' ? raw.boardThemeId : 'default',
      skyId: typeof raw.skyId === 'string' ? raw.skyId : 'auto',
      decorId: typeof raw.decorId === 'string' ? raw.decorId : 'auto',
      ringId: typeof raw.ringId === 'string' ? raw.ringId : 'auto',
      particles: raw.particles !== false,
      ownedExtras: Array.isArray(raw.ownedExtras) ? raw.ownedExtras : []
    };
  } catch (_) {
    return {
      syncWithBoard: true,
      boardThemeId: 'default',
      skyId: 'auto',
      decorId: 'auto',
      ringId: 'auto',
      particles: true,
      ownedExtras: []
    };
  }
}

export function saveLobbyStagePrefs(patch = {}) {
  const cur = loadLobbyStagePrefs();
  const next = {
    ...cur,
    ...patch,
    ownedExtras: Array.isArray(patch.ownedExtras) ? [...new Set(patch.ownedExtras)] : cur.ownedExtras
  };
  try {
    localStorage.setItem(LOBBY_STAGE_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}

export function isLobbyExtraUnlocked(opt, prefs, playerLevel = 1) {
  if (TEMP_UNLOCK_ALL_FOR_TESTING) return true;
  if (!opt || opt.id === 'auto' || opt.cost === 0) return true;
  if (playerLevel >= (opt.freeLevel || 999)) return true;
  return (prefs?.ownedExtras || []).includes(`${opt.id}`);
}
