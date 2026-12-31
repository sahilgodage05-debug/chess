/**
 * Shared Graphics Quality Presets for Lobby & 3D Match
 * Stored in localStorage under 'soldierChessGraphicsQuality_v1'.
 * Valid values: 'low' | 'medium' | 'high'
 */
export const GFX_STORAGE_KEY = 'soldierChessGraphicsQuality_v1';

export const GFX_PRESET_INFO = [
  {
    id: 'low',
    icon: '⚡',
    label: 'Smooth',
    tag: 'Low',
    desc: 'Max FPS & cool phone • No shadows or blur'
  },
  {
    id: 'medium',
    icon: '⚖️',
    label: 'Balanced',
    tag: 'Medium',
    desc: 'Sharp visuals & smooth frame pacing'
  },
  {
    id: 'high',
    icon: '🔥',
    label: 'Ultra',
    tag: 'High',
    desc: 'Full shadows, PBR maps, lights & effects'
  }
];

export function detectIsMobile() {
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    Math.min(window.innerWidth, window.innerHeight) <= 520
  );
}

export function detectIsLowEndMobile() {
  if (!detectIsMobile()) return false;
  return (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 4;
}

export function getDefaultGraphicsQuality() {
  if (detectIsLowEndMobile()) return 'low';
  // Default both desktop/laptop and mobile to Balanced ('medium') so fans stay quiet & cool;
  // players can switch to Ultra ('high') anytime in Settings.
  return 'medium';
}

export function normalizeGraphicsQuality(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'low' || v === 'medium' || v === 'high') return v;
  return null;
}

export function loadGraphicsQuality() {
  try {
    const saved = normalizeGraphicsQuality(localStorage.getItem(GFX_STORAGE_KEY));
    if (saved) return saved;
  } catch (_) {}
  return getDefaultGraphicsQuality();
}

export function saveGraphicsQuality(quality) {
  const q = normalizeGraphicsQuality(quality) || getDefaultGraphicsQuality();
  try {
    localStorage.setItem(GFX_STORAGE_KEY, q);
  } catch (_) {}
  applyGraphicsDomFlag(q);
  return q;
}

export function applyGraphicsDomFlag(quality = loadGraphicsQuality()) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-gfx', quality);
  }
}

export function getGraphicsConfig(quality = loadGraphicsQuality()) {
  const q = normalizeGraphicsQuality(quality) || getDefaultGraphicsQuality();
  const isMobile = detectIsMobile();
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;

  if (q === 'low') {
    return {
      quality: 'low',
      label: 'Smooth (Low)',
      isMobile,
      pixelRatio: Math.min(dpr, isMobile ? 0.85 : 1.0),
      antialias: false,
      shadows: false,
      shadowMapSize: 512,
      pbrMaps: false,
      pmrem: false,
      extraLights: false,
      particleScale: 0.3,
      anisotropy: 1,
      mountainScale: 0.45,
      mountainHSegs: 1,
      mountainSidesBase: 6,
      idleThrottleMs: 65, // ~15 FPS idle (ice-cool phones & laptops)
      freezeIdleMixers: true,
      mixerThrottleMod: 8,
      uiBlur: false
    };
  }

  if (q === 'high') {
    return {
      quality: 'high',
      label: 'Ultra (High)',
      isMobile,
      pixelRatio: Math.min(dpr, isMobile ? 1.25 : 1.4),
      antialias: true,
      shadows: true,
      shadowMapSize: isMobile ? 512 : 1024,
      pbrMaps: true,
      pmrem: !isMobile,
      extraLights: true,
      particleScale: 0.85,
      anisotropy: isMobile ? 2 : 4,
      mountainScale: 1.0,
      mountainHSegs: 3,
      mountainSidesBase: 12,
      idleThrottleMs: 33, // ~30 FPS idle; instant 60+ FPS during interaction & combat
      freezeIdleMixers: false,
      mixerThrottleMod: 3,
      uiBlur: false
    };
  }

  // 'medium' (Balanced) — crisp visuals with low GPU/fan heat on laptops & phones
  return {
    quality: 'medium',
    label: 'Balanced (Medium)',
    isMobile,
    pixelRatio: Math.min(dpr, isMobile ? 1.05 : 1.2),
    antialias: !isMobile,
    shadows: !isMobile,
    shadowMapSize: 512,
    pbrMaps: !isMobile,
    pmrem: false,
    extraLights: !isMobile,
    particleScale: 0.55,
    anisotropy: isMobile ? 1 : 2,
    mountainScale: isMobile ? 0.6 : 0.8,
    mountainHSegs: isMobile ? 2 : 3,
    mountainSidesBase: isMobile ? 8 : 10,
    idleThrottleMs: 42, // ~24 FPS idle; instant 60+ FPS during interaction & combat
    freezeIdleMixers: false,
    mixerThrottleMod: isMobile ? 6 : 4,
    uiBlur: false
  };
}

// ==================== SHARED AUDIO (MUSIC & SFX) SETTINGS ====================
export const AUDIO_STORAGE_KEY = 'soldierChessAudioSettings_v1';
const AUDIO_VOL_MIGRATED_KEY = 'soldierChessAudioVolV2';

const DEFAULT_AUDIO_SETTINGS = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 1.0
};

function clampUnit(n, fallback) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

export function loadAudioSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUDIO_STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      let musicVol = clampUnit(raw.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume);
      // One-time bump from the old near-silent 4% default so players actually hear music
      if (!localStorage.getItem(AUDIO_VOL_MIGRATED_KEY)) {
        if (musicVol > 0 && musicVol <= 0.06) musicVol = DEFAULT_AUDIO_SETTINGS.musicVolume;
        try { localStorage.setItem(AUDIO_VOL_MIGRATED_KEY, '1'); } catch (_) {}
      }
      return {
        musicEnabled: raw.musicEnabled !== false,
        sfxEnabled: raw.sfxEnabled !== false,
        musicVolume: musicVol,
        sfxVolume: clampUnit(raw.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume)
      };
    }
  } catch (_) {}
  return { ...DEFAULT_AUDIO_SETTINGS };
}

export function saveAudioSettings(patch = {}) {
  const cur = loadAudioSettings();
  const next = {
    musicEnabled: typeof patch.musicEnabled === 'boolean' ? patch.musicEnabled : cur.musicEnabled,
    sfxEnabled: typeof patch.sfxEnabled === 'boolean' ? patch.sfxEnabled : cur.sfxEnabled,
    musicVolume: patch.musicVolume !== undefined ? clampUnit(patch.musicVolume, cur.musicVolume) : cur.musicVolume,
    sfxVolume: patch.sfxVolume !== undefined ? clampUnit(patch.sfxVolume, cur.sfxVolume) : cur.sfxVolume
  };
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}
