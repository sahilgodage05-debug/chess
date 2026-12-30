/**
 * 20 Tactical Mood Avatar Stickers, 13 Progressively Cooler Banners,
 * Optional Player Bio, and 50 Tiered Achievements (Easy -> Mythic).
 */
import { loadProgress, getPlayerLevelInfo, loadCardState, THEME_BUNDLES, TEMP_UNLOCK_ALL_FOR_TESTING } from './progression.js?v=52';

const EXTRAS_KEY = 'soldierChessProfileExtras_v1';
const ACH_KEY = 'soldierChessAchievements_v1';

// ==================== RARITY COLORS ====================
export const TIER_META = {
  easy:    { label: 'Easy',    color: '#4ade80', bg: 'rgba(74, 222, 128, 0.14)', border: 'rgba(74, 222, 128, 0.45)' },
  medium:  { label: 'Medium',  color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.45)' },
  hard:    { label: 'Hard',    color: '#c084fc', bg: 'rgba(192, 132, 252, 0.16)', border: 'rgba(192, 132, 252, 0.50)' },
  extreme: { label: 'Extreme', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.18)', border: 'rgba(251, 146, 60, 0.58)' },
  mythic:  { label: 'Mythic',  color: '#facc15', bg: 'rgba(250, 204, 21, 0.22)', border: 'rgba(250, 204, 21, 0.72)' }
};

// ==================== 20 MOOD AVATAR STICKERS (SVG DATA URIs) ====================
function makeStickerUri({ bg1, bg2, ring, glyph, badge, corner = '' }) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">` +
    `<defs>` +
    `<radialGradient id="g" cx="35%" cy="28%" r="78%">` +
    `<stop offset="0%" stop-color="${bg1}"/>` +
    `<stop offset="100%" stop-color="${bg2}"/>` +
    `</radialGradient>` +
    `<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>` +
    `<stop offset="55%" stop-color="#ffffff" stop-opacity="0.0"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect x="2" y="2" width="116" height="116" fill="url(#g)" stroke="${ring}" stroke-width="5"/>` +
    `<rect x="8" y="8" width="104" height="104" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>` +
    `<path d="M4,4 L116,4 L4,116 Z" fill="url(#gl)"/>` +
    `<circle cx="60" cy="60" r="38" fill="rgba(0,0,0,0.22)"/>` +
    `<text x="60" y="75" text-anchor="middle" font-size="56">${glyph}</text>` +
    (corner ? `<text x="98" y="27" text-anchor="middle" font-size="22">${corner}</text>` : '') +
    (badge ? `<rect x="14" y="92" width="92" height="19" fill="rgba(8,12,20,0.82)" stroke="${ring}" stroke-width="1.2"/>` +
             `<text x="60" y="105" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="700" fill="${ring}" letter-spacing="1">${badge}</text>` : '') +
    `</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const RAW_MOOD_AVATARS = [
  // 4 Starter Moods
  { id: 'mood_happy',    name: 'Happy',      mood: 'Starter', tier: 'easy',    starter: true, bg1: '#22c55e', bg2: '#14532d', ring: '#86efac', glyph: '😊', badge: 'HAPPY' },
  { id: 'mood_chill',    name: 'Chill',      mood: 'Starter', tier: 'easy',    starter: true, bg1: '#0ea5e9', bg2: '#0c4a6e', ring: '#7dd3fc', glyph: '😎', badge: 'CHILL' },
  { id: 'mood_salute',   name: 'Salute',     mood: 'Starter', tier: 'easy',    starter: true, bg1: '#65a30d', bg2: '#1f2937', ring: '#fde047', glyph: '🫡', badge: 'SALUTE' },
  { id: 'mood_thinking', name: 'Tactician',  mood: 'Starter', tier: 'easy',    starter: true, bg1: '#6366f1', bg2: '#1e1b4b', ring: '#a5b4fc', glyph: '🤔', badge: 'BRAINY' },

  // 4 Easy Unlockables
  { id: 'mood_laugh',    name: 'Laughing',   mood: 'Playful', tier: 'easy',    bg1: '#f59e0b', bg2: '#78350f', ring: '#fde68a', glyph: '😂', badge: 'LOL',      corner: '✨' },
  { id: 'mood_wink',     name: 'Cheeky',     mood: 'Playful', tier: 'easy',    bg1: '#ec4899', bg2: '#500724', ring: '#f9a8d4', glyph: '😉', badge: 'CHEEKY',   corner: '💫' },
  { id: 'mood_shocked',  name: 'Shocked',    mood: 'Hype',    tier: 'easy',    bg1: '#eab308', bg2: '#422006', ring: '#fef08a', glyph: '😱', badge: 'WHOA',     corner: '❗' },
  { id: 'mood_sad',      name: 'Fallen',     mood: 'Dramatic',tier: 'easy',    bg1: '#64748b', bg2: '#0f172a', ring: '#cbd5e1', glyph: '😢', badge: 'DOWN',     corner: '🌧️' },

  // 4 Medium Unlockables
  { id: 'mood_sleepy',   name: 'Night Ops',  mood: 'Calm',    tier: 'medium',  bg1: '#3b82f6', bg2: '#0f172a', ring: '#93c5fd', glyph: '😴', badge: 'NIGHT',    corner: '🌙' },
  { id: 'mood_love',     name: 'Starstruck', mood: 'Hype',    tier: 'medium',  bg1: '#f43f5e', bg2: '#4c0519', ring: '#fda4af', glyph: '🤩', badge: 'STAR',     corner: '⭐' },
  { id: 'mood_smirk',    name: 'Smirking',   mood: 'Confident',tier:'medium',  bg1: '#06b6d4', bg2: '#083344', ring: '#67e8f9', glyph: '😏', badge: 'SMOOTH',   corner: '⚡' },
  { id: 'mood_angry',    name: 'Battle Rage',mood: 'Fierce',  tier: 'medium',  bg1: '#dc2626', bg2: '#450a0a', ring: '#fca5a5', glyph: '😠', badge: 'RAGE',     corner: '💢' },

  // 4 Hard Unlockables
  { id: 'mood_nerd',     name: 'Grand Mind', mood: 'Genius',  tier: 'hard',    bg1: '#8b5cf6', bg2: '#2e1065', ring: '#ddd6fe', glyph: '🤓', badge: 'GENIUS',   corner: '♟️' },
  { id: 'mood_ninja',    name: 'Shadow Ops', mood: 'Stealth', tier: 'hard',    bg1: '#334155', bg2: '#020617', ring: '#38bdf8', glyph: '🥷', badge: 'SHADOW',   corner: '⚔️' },
  { id: 'mood_fire',     name: 'On Fire',    mood: 'Fierce',  tier: 'hard',    bg1: '#ea580c', bg2: '#431407', ring: '#fdba74', glyph: '🔥', badge: 'BLAZING',  corner: '💥' },
  { id: 'mood_robot',    name: 'Mecha Core', mood: 'Cyber',   tier: 'hard',    bg1: '#0891b2', bg2: '#0f172a', ring: '#22d3ee', glyph: '🤖', badge: 'MECHA',    corner: '⚙️' },

  // 2 Extreme Unlockables
  { id: 'mood_skull',    name: 'Reaper',     mood: 'Extreme', tier: 'extreme', bg1: '#7f1d1d', bg2: '#09090b', ring: '#fb923c', glyph: '💀', badge: 'REAPER',   corner: '🔥' },
  { id: 'mood_demon',    name: 'Warlord',    mood: 'Extreme', tier: 'extreme', bg1: '#9333ea', bg2: '#1f081e', ring: '#f97316', glyph: '😈', badge: 'WARLORD',  corner: '⚡' },

  // 2 Mythic Unlockables
  { id: 'mood_crown',    name: 'Sovereign',  mood: 'Mythic',  tier: 'mythic',  bg1: '#facc15', bg2: '#422006', ring: '#fef08a', glyph: '👑', badge: 'ROYAL',    corner: '💎' },
  { id: 'mood_legend',   name: 'Immortal',   mood: 'Mythic',  tier: 'mythic',  bg1: '#f59e0b', bg2: '#1e1b4b', ring: '#fde047', glyph: '⚡', badge: 'IMMORTAL', corner: '🏆' }
];

export const MOOD_AVATARS = RAW_MOOD_AVATARS.map((a) => ({
  ...a,
  dataUri: makeStickerUri(a)
}));

export function getMoodAvatarById(id) {
  return MOOD_AVATARS.find((a) => a.id === id) || null;
}

// ==================== 13 PROGRESSIVELY COOLER PROFILE BANNERS ====================
export const PROFILE_BANNERS = [
  { id: 'banner_olive',   name: 'Field Olive',      tier: 'easy',    starter: true, css: 'banner-olive' },
  { id: 'banner_slate',   name: 'Steel Dusk',       tier: 'easy',    css: 'banner-slate' },
  { id: 'banner_dawn',    name: 'Desert Dawn',      tier: 'easy',    css: 'banner-dawn' },
  { id: 'banner_radar',   name: 'Cyber Radar',      tier: 'medium',  css: 'banner-radar' },
  { id: 'banner_sunset',  name: 'Sunset Outpost',   tier: 'medium',  css: 'banner-sunset' },
  { id: 'banner_crimson', name: 'Crimson Charge',   tier: 'hard',    css: 'banner-crimson' },
  { id: 'banner_arctic',  name: 'Arctic Storm',     tier: 'hard',    css: 'banner-arctic' },
  { id: 'banner_gold',    name: 'Royal Gold',       tier: 'hard',    css: 'banner-gold' },
  { id: 'banner_inferno', name: 'Inferno Siege',    tier: 'extreme', css: 'banner-inferno' },
  { id: 'banner_neon',    name: 'Neon Void',        tier: 'extreme', css: 'banner-neon' },
  { id: 'banner_emerald', name: 'Emerald Phantom',  tier: 'extreme', css: 'banner-emerald' },
  { id: 'banner_dragon',  name: 'Solar Dragonfire', tier: 'mythic',  css: 'banner-dragon' },
  { id: 'banner_marshal', name: 'Supreme Marshal',  tier: 'mythic',  css: 'banner-marshal' }
];

export function getBannerById(id) {
  return PROFILE_BANNERS.find((b) => b.id === id) || PROFILE_BANNERS[0];
}

// ==================== 50 ACHIEVEMENTS (EASY -> MYTHIC) ====================
const getThemesOwnedCount = (c) => {
  const owned = c.prog.unlockedItems || [];
  return THEME_BUNDLES.filter((b) => owned.includes(b.boardId)).length;
};

const getUniqueCardsOwned = (c) => {
  const inv = c.cards.inventory || {};
  return Object.values(inv).filter((v) => v > 0).length;
};

const getTotalCardsOwned = (c) => {
  const inv = c.cards.inventory || {};
  return Object.values(inv).reduce((s, v) => s + (Number(v) || 0), 0);
};

export const ACHIEVEMENTS = [
  // ---------- EASY (10) ----------
  { id: 'e_first_blood',   tier: 'easy', title: 'First Blood',        icon: '⚔️', desc: 'Capture your first enemy piece.',         target: 1,    coins: 1000, avatar: 'mood_laugh',   banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'e_first_win',     tier: 'easy', title: 'Bootcamp Graduate',  icon: '🔰', desc: 'Win 5 AI campaign matches.',              target: 5,    coins: 1500, avatar: null,           banner: 'banner_dawn',    val: (c) => c.prog.aiWins || 0 },
  { id: 'e_write_bio',     tier: 'easy', title: 'Commander Motto',    icon: '✍️', desc: 'Save a personal bio on your profile.',    target: 1,    coins: 1000, avatar: 'mood_wink',    banner: null,             val: (c) => (c.extras.bio || '').trim().length > 0 ? 1 : 0 },
  { id: 'e_pick_avatar',   tier: 'easy', title: 'New Face',           icon: '🎭', desc: 'Equip a mood sticker as your avatar.',    target: 1,    coins: 1000, avatar: null,           banner: null,             val: (c) => c.extras.avatarMode === 'mood' ? 1 : 0 },
  { id: 'e_play_3',        tier: 'easy', title: 'Active Duty',        icon: '🪖', desc: 'Play 3 total matches in any mode.',       target: 3,    coins: 1500, avatar: 'mood_sad',     banner: null,             val: (c) => c.prog.totalMatches || 0 },
  { id: 'e_use_hint',      tier: 'easy', title: 'Tactical Intel',     icon: '💡', desc: 'Use the Hint button once.',               target: 1,    coins: 1000, avatar: 'mood_shocked', banner: null,             val: (c) => c.stats.hintsUsed || 0 },
  { id: 'e_first_castle',  tier: 'easy', title: 'Fortify the King',   icon: '🏰', desc: 'Castle your King in a match.',            target: 1,    coins: 1500, avatar: null,           banner: null,             val: (c) => c.stats.castles || 0 },
  { id: 'e_first_promo',   tier: 'easy', title: 'Field Promotion',    icon: '🎖️', desc: 'Promote a Pawn in battle.',               target: 1,    coins: 2000, avatar: null,           banner: null,             val: (c) => c.stats.promotions || 0 },
  { id: 'e_daily_1',       tier: 'easy', title: 'Roll Call',          icon: '📅', desc: 'Claim a Daily Login reward once.',        target: 1,    coins: 1000, avatar: null,           banner: null,             val: (c) => c.prog.loginDays || 0 },
  { id: 'e_cap_10',        tier: 'easy', title: 'Skirmisher',         icon: '💥', desc: 'Capture 15 enemy pieces total.',          target: 15,   coins: 2000, avatar: null,           banner: 'banner_slate',   val: (c) => c.prog.totalCaptures || 0 },

  // ---------- MEDIUM (12) ----------
  { id: 'm_ai_5',          tier: 'medium', title: 'Rookie Tactician', icon: '🤖', desc: 'Win 10 AI campaign matches.',             target: 10,   coins: 2500, avatar: null,           banner: null,             val: (c) => c.prog.aiWins || 0 },
  { id: 'm_ai_10',         tier: 'medium', title: 'Squad Leader',     icon: '⭐', desc: 'Win 15 AI campaign matches.',             target: 15,   coins: 3500, avatar: null,           banner: 'banner_radar',   val: (c) => c.prog.aiWins || 0 },
  { id: 'm_streak_3',      tier: 'medium', title: 'Hot Streak',       icon: '🔥', desc: 'Reach a 3-win AI streak.',                target: 3,    coins: 3000, avatar: 'mood_smirk',   banner: null,             val: (c) => c.prog.bestAiWinStreak || c.prog.aiWinStreak || 0 },
  { id: 'm_cap_25',        tier: 'medium', title: 'Frontline Hunter', icon: '🎯', desc: 'Capture 25 enemy pieces total.',          target: 25,   coins: 3000, avatar: 'mood_angry',   banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'm_cap_50',        tier: 'medium', title: 'Heavy Artillery',  icon: '🚀', desc: 'Capture 50 enemy pieces total.',          target: 50,   coins: 4000, avatar: null,           banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'm_online_1',      tier: 'medium', title: 'Challenger',       icon: '🌐', desc: 'Win 5 Online 1v1 matches.',               target: 5,    coins: 3500, avatar: null,           banner: 'banner_sunset',  val: (c) => c.prog.onlineWins || 0 },
  { id: 'm_squad_1',       tier: 'medium', title: 'Band of Brothers', icon: '🤝', desc: 'Win your first Adventure Squad match.',   target: 1,    coins: 3500, avatar: null,           banner: null,             val: (c) => c.prog.squadWins || 0 },
  { id: 'm_pvp_3',         tier: 'medium', title: 'Couch Rivals',     icon: '👥', desc: 'Finish 3 Local 2-Player matches.',        target: 3,    coins: 2500, avatar: null,           banner: null,             val: (c) => c.prog.pvpMatches || 0 },
  { id: 'm_daily_2',       tier: 'medium', title: 'Night Watch',      icon: '🌙', desc: 'Claim Daily Login on 2 days.',            target: 2,    coins: 2500, avatar: 'mood_sleepy',  banner: null,             val: (c) => c.prog.loginDays || 0 },
  { id: 'm_first_skin',    tier: 'medium', title: 'Fresh Gear',       icon: '🛒', desc: 'Unlock or equip any Store skin/board.',   target: 1,    coins: 3000, avatar: 'mood_love',    banner: null,             val: (c) => (c.prog.unlockedItems || []).length },
  { id: 'm_plvl_5',        tier: 'medium', title: 'Rising Officer',   icon: '📈', desc: 'Reach Player Level 5.',                   target: 5,    coins: 4000, avatar: null,           banner: null,             val: (c) => c.pLevel },
  { id: 'm_coins_250',     tier: 'medium', title: 'War Chest',        icon: '🪙', desc: 'Hold 25000 Coins at once.',                 target: 25000,  coins: 3000, avatar: null,           banner: null,             val: (c) => c.prog.coins || 0 },

  // ---------- HARD (12) ----------
  { id: 'h_ai_25',         tier: 'hard', title: 'Seasoned Strategist',icon: '🧠', desc: 'Win 30 AI campaign matches.',             target: 30,   coins: 6500, avatar: 'mood_nerd',    banner: null,             val: (c) => c.prog.aiWins || 0 },
  { id: 'h_streak_7',      tier: 'hard', title: 'Unstoppable',        icon: '⚡', desc: 'Reach a 10-win AI streak.',               target: 10,   coins: 8000, avatar: 'mood_fire',    banner: 'banner_crimson', val: (c) => c.prog.bestAiWinStreak || c.prog.aiWinStreak || 0 },
  { id: 'h_online_10',     tier: 'hard', title: 'Online Contender',   icon: '🌍', desc: 'Win 15 Online multiplayer matches.',      target: 15,   coins: 9000, avatar: 'mood_ninja',   banner: null,             val: (c) => c.prog.onlineWins || 0 },
  { id: 'h_squad_5',       tier: 'hard', title: 'Squad Captain',      icon: '🛡️', desc: 'Win 10 Adventure Squad matches.',         target: 10,   coins: 7500, avatar: null,           banner: 'banner_arctic',  val: (c) => c.prog.squadWins || 0 },
  { id: 'h_cap_100',       tier: 'hard', title: 'Centurion',          icon: '💯', desc: 'Capture 100 enemy pieces total.',         target: 100,  coins: 7500, avatar: null,           banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'h_plvl_20',       tier: 'hard', title: 'Veteran Commander',  icon: '🌟', desc: 'Reach Player Level 30.',                  target: 30,   coins: 10000,avatar: 'mood_robot',   banner: 'banner_gold',    val: (c) => c.pLevel },
  { id: 'h_stage_30',      tier: 'hard', title: 'Campaign Breaker',   icon: '🗺️', desc: 'Unlock AI Stage 30.',                     target: 30,   coins: 7000, avatar: null,           banner: null,             val: (c) => c.prog.unlockedLevel || 1 },
  { id: 'h_rp_300',        tier: 'hard', title: 'Ranked Climber',     icon: '🏅', desc: 'Reach 300 Online Rank RP.',               target: 300,  coins: 8000, avatar: null,           banner: null,             val: (c) => c.prog.rankPoints || 0 },
  { id: 'h_skins_6',       tier: 'hard', title: 'Armory Collector',   icon: '🎒', desc: 'Unlock 6 skins or boards.',               target: 6,    coins: 7000, avatar: null,           banner: null,             val: (c) => (c.prog.unlockedItems || []).length },
  { id: 'h_cards_6',       tier: 'hard', title: 'Deck Builder',       icon: '🃏', desc: 'Own 6 unique Power Cards.',               target: 6,    coins: 6500, avatar: null,           banner: null,             val: (c) => getUniqueCardsOwned(c) },
  { id: 'h_castle_10',     tier: 'hard', title: 'Master Defender',    icon: '🧱', desc: 'Castle your King 10 times.',              target: 10,   coins: 6000, avatar: null,           banner: null,             val: (c) => c.stats.castles || 0 },
  { id: 'h_promo_5',       tier: 'hard', title: 'Pawn Whisperer',     icon: '👸', desc: 'Promote 5 Pawns in battle.',              target: 5,    coins: 7000, avatar: null,           banner: null,             val: (c) => c.stats.promotions || 0 },

  // ---------- EXTREME (10) ----------
  { id: 'x_ai_75',         tier: 'extreme', title: 'Iron Tactician',  icon: '🗡️', desc: 'Win 100 AI campaign matches.',            target: 100,  coins: 16000,avatar: null,           banner: 'banner_inferno', val: (c) => c.prog.aiWins || 0 },
  { id: 'x_streak_15',     tier: 'extreme', title: 'Godlike Streak',  icon: '☄️', desc: 'Reach a 15-win AI streak.',               target: 15,   coins: 22000,avatar: null,           banner: null,             val: (c) => c.prog.bestAiWinStreak || c.prog.aiWinStreak || 0 },
  { id: 'x_cap_250',       tier: 'extreme', title: 'Reaper of Ranks', icon: '💀', desc: 'Capture 250 enemy pieces total.',         target: 250,  coins: 18000,avatar: 'mood_skull',   banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'x_matches_100',   tier: 'extreme', title: 'Warlord',         icon: '😈', desc: 'Play 100 total matches.',                 target: 100,  coins: 20000,avatar: 'mood_demon',   banner: null,             val: (c) => c.prog.totalMatches || 0 },
  { id: 'x_online_25',     tier: 'extreme', title: 'Arena Terror',    icon: '⚔️', desc: 'Win 35 Online multiplayer matches.',      target: 35,   coins: 22000,avatar: null,           banner: 'banner_neon',    val: (c) => c.prog.onlineWins || 0 },
  { id: 'x_squad_15',      tier: 'extreme', title: 'Elite Fireteam',  icon: '🦅', desc: 'Win 25 Adventure Squad matches.',         target: 25,   coins: 19000,avatar: null,           banner: 'banner_emerald', val: (c) => c.prog.squadWins || 0 },
  { id: 'x_plvl_50',       tier: 'extreme', title: 'High Command',    icon: '👑', desc: 'Reach Player Level 50.',                  target: 50,   coins: 25000,avatar: null,           banner: null,             val: (c) => c.pLevel },
  { id: 'x_stage_100',     tier: 'extreme', title: 'Century Clear',   icon: '🏛️', desc: 'Unlock AI Stage 100.',                    target: 100,  coins: 20000,avatar: null,           banner: null,             val: (c) => c.prog.unlockedLevel || 1 },
  { id: 'x_themes_3',      tier: 'extreme', title: 'Realm Collector', icon: '🌌', desc: 'Own 3 themed chessboard bundles.',        target: 3,    coins: 18000,avatar: null,           banner: null,             val: (c) => getThemesOwnedCount(c) },
  { id: 'x_daily_14',      tier: 'extreme', title: 'Dedicated Soldier',icon:'📆', desc: 'Claim Daily Login on 14 days.',           target: 14,   coins: 15000,avatar: null,           banner: null,             val: (c) => c.prog.loginDays || 0 },

  // ---------- MYTHIC / EXTREME+ (6) ----------
  { id: 'z_plvl_100',      tier: 'mythic', title: 'Sovereign',        icon: '👑', desc: 'Reach Player Level 100.',                 target: 100,  coins: 50000,avatar: 'mood_crown',   banner: 'banner_dragon',  val: (c) => c.pLevel },
  { id: 'z_stage_500',     tier: 'mythic', title: 'Immortal Marshal', icon: '⚡', desc: 'Unlock AI Stage 500.',                    target: 500,  coins: 75000,avatar: 'mood_legend',  banner: 'banner_marshal', val: (c) => c.prog.unlockedLevel || 1 },
  { id: 'z_cap_500',       tier: 'mythic', title: 'Annihilator',      icon: '💣', desc: 'Capture 500 enemy pieces total.',         target: 500,  coins: 45000,avatar: null,           banner: null,             val: (c) => c.prog.totalCaptures || 0 },
  { id: 'z_online_50',     tier: 'mythic', title: 'Global Grandmaster',icon:'🏆', desc: 'Win 60 Online multiplayer matches.',      target: 60,   coins: 60000,avatar: null,           banner: null,             val: (c) => c.prog.onlineWins || 0 },
  { id: 'z_themes_6',      tier: 'mythic', title: 'Master of Realms', icon: '💎', desc: 'Own 6 themed chessboard bundles.',        target: 6,    coins: 50000,avatar: null,           banner: null,             val: (c) => getThemesOwnedCount(c) },
  { id: 'z_cards_25',      tier: 'mythic', title: 'Card Overlord',    icon: '🔮', desc: 'Hold 25 total Power Cards in deck.',      target: 25,   coins: 40000,avatar: null,           banner: null,             val: (c) => getTotalCardsOwned(c) }
];

// ==================== STORAGE HELPERS ====================
export function loadProfileExtras() {
  try {
    const raw = JSON.parse(localStorage.getItem(EXTRAS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const mode = raw.avatarMode === 'mood' || raw.avatarMode === 'custom' ? raw.avatarMode : 'photo';
      return {
        bio: typeof raw.bio === 'string' ? raw.bio.slice(0, 100) : '',
        avatarMode: mode,
        selectedMoodId: typeof raw.selectedMoodId === 'string' ? raw.selectedMoodId : 'mood_salute',
        selectedBannerId: typeof raw.selectedBannerId === 'string' ? raw.selectedBannerId : 'banner_olive',
        customPhotoDataUrl: typeof raw.customPhotoDataUrl === 'string' && raw.customPhotoDataUrl.startsWith('data:image/') ? raw.customPhotoDataUrl : ''
      };
    }
  } catch (_) {}
  return {
    bio: '',
    avatarMode: 'photo',
    selectedMoodId: 'mood_salute',
    selectedBannerId: 'banner_olive',
    customPhotoDataUrl: ''
  };
}

export function saveProfileExtras(patch = {}) {
  const cur = loadProfileExtras();
  const next = {
    bio: typeof patch.bio === 'string' ? patch.bio.trim().slice(0, 100) : cur.bio,
    avatarMode: patch.avatarMode === 'mood' || patch.avatarMode === 'photo' || patch.avatarMode === 'custom' ? patch.avatarMode : cur.avatarMode,
    selectedMoodId: typeof patch.selectedMoodId === 'string' ? patch.selectedMoodId : cur.selectedMoodId,
    selectedBannerId: typeof patch.selectedBannerId === 'string' ? patch.selectedBannerId : cur.selectedBannerId,
    customPhotoDataUrl: typeof patch.customPhotoDataUrl === 'string' ? patch.customPhotoDataUrl.slice(0, 220000) : cur.customPhotoDataUrl
  };
  try {
    localStorage.setItem(EXTRAS_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}

export function getEffectiveAvatarUrl(user) {
  const extras = loadProfileExtras();
  if (extras.avatarMode === 'custom' && extras.customPhotoDataUrl) {
    return extras.customPhotoDataUrl;
  }
  if (extras.avatarMode === 'mood') {
    const mood = getMoodAvatarById(extras.selectedMoodId);
    if (mood) return mood.dataUri;
  }
  return (!user?.avatar || user.avatar === 'assets/general-king.jpg')
    ? 'assets/app-icon.png'
    : user.avatar;
}

function normalizeUnlockedBanners(claimedList, rawBanners) {
  const starterIds = PROFILE_BANNERS.filter((b) => b.starter).map((b) => b.id);
  const validClaimed = new Set(
    ACHIEVEMENTS.filter((a) => a.banner && claimedList.includes(a.id)).map((a) => a.banner)
  );
  const src = Array.isArray(rawBanners) ? rawBanners : starterIds;
  const kept = src.filter((id) => starterIds.includes(id) || validClaimed.has(id));
  for (const id of starterIds) {
    if (!kept.includes(id)) kept.push(id);
  }
  return kept;
}

export function loadAchievementState() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACH_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const claimed = Array.isArray(raw.claimed) ? raw.claimed : [];
      return {
        claimed,
        unlockedAvatars: Array.isArray(raw.unlockedAvatars)
          ? raw.unlockedAvatars
          : MOOD_AVATARS.filter((a) => a.starter).map((a) => a.id),
        unlockedBanners: normalizeUnlockedBanners(claimed, raw.unlockedBanners),
        stats: raw.stats && typeof raw.stats === 'object' ? raw.stats : {}
      };
    }
  } catch (_) {}
  return {
    claimed: [],
    unlockedAvatars: MOOD_AVATARS.filter((a) => a.starter).map((a) => a.id),
    unlockedBanners: PROFILE_BANNERS.filter((b) => b.starter).map((b) => b.id),
    stats: {}
  };
}

export function saveAchievementState(st) {
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(st));
  } catch (_) {}
  return st;
}

export function incrementAchievementStat(key, delta = 1) {
  if (!key) return;
  const st = loadAchievementState();
  st.stats[key] = (Number(st.stats[key]) || 0) + delta;
  saveAchievementState(st);
}

export function isAvatarUnlocked(avatarId) {
  if (TEMP_UNLOCK_ALL_FOR_TESTING) return true;
  const a = getMoodAvatarById(avatarId);
  if (a?.starter) return true;
  const st = loadAchievementState();
  return st.unlockedAvatars.includes(avatarId);
}

export function isBannerUnlocked(bannerId) {
  if (TEMP_UNLOCK_ALL_FOR_TESTING) return true;
  const b = getBannerById(bannerId);
  if (b?.starter) return true;
  const st = loadAchievementState();
  return st.unlockedBanners.includes(bannerId);
}

export function getAchievementUnlockSource(kind, itemId) {
  return ACHIEVEMENTS.find((a) => (kind === 'avatar' ? a.avatar === itemId : a.banner === itemId)) || null;
}

export function evaluateAchievements(prog = loadProgress()) {
  const st = loadAchievementState();
  const extras = loadProfileExtras();
  const cards = loadCardState();
  const pLevel = getPlayerLevelInfo(prog).level;
  const ctx = { prog, extras, cards, pLevel, stats: st.stats || {} };

  return ACHIEVEMENTS.map((def) => {
    const rawVal = Number(def.val(ctx)) || 0;
    const current = Math.min(def.target, Math.max(0, rawVal));
    const completed = current >= def.target;
    const claimed = st.claimed.includes(def.id);
    const pct = Math.max(completed ? 100 : 0, Math.min(100, Math.round((current / Math.max(1, def.target)) * 100)));
    return {
      ...def,
      current,
      pct,
      completed,
      claimed,
      ready: completed && !claimed,
      avatarDef: def.avatar ? getMoodAvatarById(def.avatar) : null,
      bannerDef: def.banner ? getBannerById(def.banner) : null
    };
  });
}

export function claimAchievement(achId, addCoinsFn) {
  const list = evaluateAchievements();
  const item = list.find((a) => a.id === achId);
  if (!item || !item.ready) return { ok: false };
  const st = loadAchievementState();
  if (!st.claimed.includes(achId)) st.claimed.push(achId);
  let unlockedAvatar = null;
  let unlockedBanner = null;
  if (item.avatar && !st.unlockedAvatars.includes(item.avatar)) {
    st.unlockedAvatars.push(item.avatar);
    unlockedAvatar = getMoodAvatarById(item.avatar);
  }
  if (item.banner && !st.unlockedBanners.includes(item.banner)) {
    st.unlockedBanners.push(item.banner);
    unlockedBanner = getBannerById(item.banner);
  }
  saveAchievementState(st);
  if (typeof addCoinsFn === 'function' && item.coins > 0) {
    addCoinsFn(item.coins);
  }
  return { ok: true, achievement: item, coins: item.coins, unlockedAvatar, unlockedBanner };
}

export function claimAllReadyAchievements(addCoinsFn) {
  const readyList = evaluateAchievements().filter((a) => a.ready);
  if (!readyList.length) return { count: 0, coins: 0, avatars: [], banners: [] };
  const st = loadAchievementState();
  let coins = 0;
  const avatars = [];
  const banners = [];
  for (const item of readyList) {
    if (!st.claimed.includes(item.id)) st.claimed.push(item.id);
    coins += item.coins || 0;
    if (item.avatar && !st.unlockedAvatars.includes(item.avatar)) {
      st.unlockedAvatars.push(item.avatar);
      const a = getMoodAvatarById(item.avatar);
      if (a) avatars.push(a);
    }
    if (item.banner && !st.unlockedBanners.includes(item.banner)) {
      st.unlockedBanners.push(item.banner);
      const b = getBannerById(item.banner);
      if (b) banners.push(b);
    }
  }
  saveAchievementState(st);
  if (typeof addCoinsFn === 'function' && coins > 0) {
    addCoinsFn(coins);
  }
  return { count: readyList.length, coins, avatars, banners };
}
