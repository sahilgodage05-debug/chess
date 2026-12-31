import { rollRandomCard, getCardDef, MAX_CARD_LOADOUT } from './cards.js?v=3';

/**
 * 2000-Level Tactical Campaign & Military Rank System
 */
export const MAX_LEVELS = 2000;
// TEMPORARY TEST SWITCH: Set to false to immediately restore all normal locks & progression!
export const TEMP_UNLOCK_ALL_FOR_TESTING = false;
// Temporarily unlocked single item IDs — EMPTY to enforce strict Player-Level-based Store & purchases!
export const TEMP_UNLOCK_ITEMS = new Set([]);
export function isTempUnlockedItem(itemId) {
  return TEMP_UNLOCK_ALL_FOR_TESTING || TEMP_UNLOCK_ITEMS.has(itemId);
}
const STORAGE_KEY = 'soldierChessCampaign_v1';

const RANK_TIERS = [
  { minLevel: 1,    title: 'Recruit',           badge: '🔰' },
  { minLevel: 21,   title: 'Private',           badge: '🪖' },
  { minLevel: 61,   title: 'Corporal',          badge: '🎖️' },
  { minLevel: 121,  title: 'Sergeant',          badge: '⚔️' },
  { minLevel: 221,  title: 'Staff Sergeant',    badge: '🛡️' },
  { minLevel: 351,  title: 'Lieutenant',        badge: '⭐' },
  { minLevel: 501,  title: 'Captain',           badge: '⭐⭐' },
  { minLevel: 701,  title: 'Major',             badge: '🌟' },
  { minLevel: 951,  title: 'Colonel',           badge: '🦅' },
  { minLevel: 1251, title: 'Brigadier',         badge: '👑' },
  { minLevel: 1601, title: 'General',           badge: '🏆' },
  { minLevel: 2000, title: 'Field Marshal',     badge: '💎' }
];

const OP_THEMES = [
  'Desert Outpost', 'Ridge Ambush', 'Iron Crossing', 'Canyon Watch',
  'Shadow Bunker', 'Steel Perimeter', 'Thunder Valley', 'Redline Assault',
  'Vanguard Strike', 'Command Citadel'
];

const RANK_GROUPS_48 = [
  { name: 'Recruit',         badge: '🔰' },
  { name: 'Private',         badge: '🪖' },
  { name: 'Corporal',        badge: '🎖️' },
  { name: 'Sergeant',        badge: '⚔️' },
  { name: 'Staff Sergeant',  badge: '🛡️' },
  { name: 'Master Sergeant', badge: '🥈' },
  { name: 'Lieutenant',      badge: '⭐' },
  { name: 'Captain',         badge: '⭐⭐' },
  { name: 'Major',           badge: '🌟' },
  { name: 'Lt. Colonel',     badge: '🦅' },
  { name: 'Colonel',         badge: '🦅' },
  { name: 'Brigadier',       badge: '👑' },
  { name: 'Major General',   badge: '🏆' },
  { name: 'General',         badge: '🏆' },
  { name: 'Field Marshal',   badge: '💎' },
  { name: 'Warzone Heroic',  badge: '⚡' }
];

const ROMAN_SUBS = ['I', 'II', 'III'];
export const ONLINE_RANK_TIERS = (() => {
  const list = [];
  let rp = 0;
  let idx = 0;
  for (const grp of RANK_GROUPS_48) {
    for (const sub of ROMAN_SUBS) {
      list.push({ minRP: rp, title: `${grp.name} ${sub}`, badge: grp.badge });
      rp += 50 + Math.floor(idx / 5) * 25;
      idx++;
    }
  }
  list.push({ minRP: rp, title: 'Grandmaster', badge: '🔥' });
  rp += 350;
  list.push({ minRP: rp, title: 'Supreme Grandmaster', badge: '👑🔥' });
  return list;
})();

export function getRankForLevel(level) {
  let rank = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (level >= tier.minLevel) rank = tier;
  }
  return rank;
}

export function getRankForPoints(rankPoints = 0) {
  let rank = ONLINE_RANK_TIERS[0];
  for (const tier of ONLINE_RANK_TIERS) {
    if (rankPoints >= tier.minRP) rank = tier;
  }
  return rank;
}

export function getLevelConfig(level) {
  const lvl = Math.max(1, Math.min(MAX_LEVELS, level));
  const rank = getRankForLevel(lvl);
  const opName = OP_THEMES[(lvl - 1) % OP_THEMES.length];

  // Competitive difficulty scaling across 2000 levels (real tactical play from Lv.1!)
  let aiDepth = 2;
  let blunderChance = 0.22;
  if (lvl >= 5)    { aiDepth = 2; blunderChance = 0.10; }
  if (lvl >= 15)   { aiDepth = 2; blunderChance = 0.04; }
  if (lvl >= 30)   { aiDepth = 2; blunderChance = 0.00; }
  if (lvl >= 60)   { aiDepth = 3; blunderChance = 0.04; }
  if (lvl >= 200)  { aiDepth = 3; blunderChance = 0.00; }
  if (lvl >= 1000) { aiDepth = 4; blunderChance = 0.00; }

  return {
    level: lvl,
    title: `Level ${lvl}: ${opName}`,
    rankTitle: rank.title,
    rankBadge: rank.badge,
    aiDepth,
    blunderChance
  };
}

export function getRankProgress(rankPoints = 0) {
  const rp = Math.max(0, rankPoints);
  const currentRank = getRankForPoints(rp);
  const nextTier = ONLINE_RANK_TIERS.find((t) => t.minRP > rp) || null;
  if (!nextTier) {
    return { currentRank, nextRank: null, progressPct: 100, currentPts: rp, nextPts: rp };
  }
  const prevMin = currentRank.minRP;
  const pct = Math.max(4, Math.min(100, Math.round(((rp - prevMin) / Math.max(1, nextTier.minRP - prevMin)) * 100)));
  return { currentRank, nextRank: nextTier, progressPct: pct, currentPts: rp, nextPts: nextTier.minRP };
}

export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw.unlockedLevel === 'number') {
      const needsCoinScale = !raw.coinsScaledV100;
      const migratedCoins = needsCoinScale ? Math.round((raw.coins || 0) * 100) : (raw.coins || 0);
      const loaded = {
        unlockedLevel: Math.max(1, Math.min(MAX_LEVELS, raw.unlockedLevel)),
        currentLevel: Math.max(1, Math.min(MAX_LEVELS, raw.currentLevel || 1)),
        wins: raw.wins || 0,
        coins: migratedCoins,
        coinsScaledV100: true,
        scorePoints: raw.scorePoints || 0,
        rankPoints: Math.max(0, raw.rankPoints || 0),
        aiWins: raw.aiWins || 0,
        pvpMatches: raw.pvpMatches || 0,
        onlineWins: raw.onlineWins || 0,
        onlineLosses: raw.onlineLosses || 0,
        squadWins: raw.squadWins || 0,
        totalCaptures: raw.totalCaptures || 0,
        aiWinStreak: raw.aiWinStreak || 0,
        bestAiWinStreak: raw.bestAiWinStreak || 0,
        loginDays: raw.loginDays || 0,
        claimedCardQuests: Array.isArray(raw.claimedCardQuests) ? raw.claimedCardQuests : [],
        cardQuestClaims: raw.cardQuestClaims && typeof raw.cardQuestClaims === 'object' ? raw.cardQuestClaims : {},
        totalMatches: raw.totalMatches || (raw.wins || 0),
        unlockedItems: Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [],
        equippedItems: Array.isArray(raw.equippedItems) ? raw.equippedItems : [],
        claimedLevelMilestones: Array.isArray(raw.claimedLevelMilestones) ? raw.claimedLevelMilestones : [],
        playerXP: typeof raw.playerXP === 'number' ? Math.max(0, raw.playerXP) : estimateLegacyXP(raw),
        lastNotifiedPlayerLevel: typeof raw.lastNotifiedPlayerLevel === 'number' ? raw.lastNotifiedPlayerLevel : 0
      };
      if (needsCoinScale) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      }
      return loaded;
    }
  } catch (_) {}
  return {
    unlockedLevel: 1, currentLevel: 1, wins: 0, coins: 0, coinsScaledV100: true,
    scorePoints: 0, rankPoints: 0, aiWins: 0, pvpMatches: 0,
    onlineWins: 0, onlineLosses: 0, squadWins: 0, totalCaptures: 0,
    aiWinStreak: 0, bestAiWinStreak: 0, loginDays: 0, claimedCardQuests: [], cardQuestClaims: {},
    totalMatches: 0,
    unlockedItems: [], equippedItems: [], claimedLevelMilestones: [],
    playerXP: 0, lastNotifiedPlayerLevel: 1
  };
}

function estimateLegacyXP(raw = {}) {
  return (
    (raw.aiWins || 0) * 60 +
    (raw.onlineWins || 0) * 100 +
    (raw.squadWins || 0) * 120 +
    (raw.pvpMatches || 0) * 40 +
    (raw.totalCaptures || 0) * 4 +
    Math.max(0, (raw.unlockedLevel || 1) - 1) * 40
  );
}

// ==================== UNIVERSAL PLAYER XP & LEVEL SYSTEM ====================
export function getXpForNextPlayerLevel(level) {
  const lvl = Math.max(1, Math.floor(Number(level) || 1));
  return Math.min(600, 100 + (lvl - 1) * 20);
}

export function getPlayerLevelInfo(progOrXp = loadProgress()) {
  const totalXP = typeof progOrXp === 'number'
    ? Math.max(0, Math.floor(progOrXp))
    : Math.max(0, Math.floor(progOrXp?.playerXP || 0));
  let level = 1;
  let remaining = totalXP;
  let xpForNext = getXpForNextPlayerLevel(level);
  while (remaining >= xpForNext && level < 500) {
    remaining -= xpForNext;
    level++;
    xpForNext = getXpForNextPlayerLevel(level);
  }
  const progressPct = level >= 500
    ? 100
    : Math.max(4, Math.min(100, Math.round((remaining / Math.max(1, xpForNext)) * 100)));
  return {
    level,
    totalXP,
    xpIntoLevel: remaining,
    xpForNext,
    progressPct
  };
}

export function awardPlayerXP(amount, checkMilestones = true) {
  const gain = Math.max(0, Math.floor(Number(amount) || 0));
  const prog = loadProgress();
  const oldInfo = getPlayerLevelInfo(prog);
  const prevNotified = prog.lastNotifiedPlayerLevel || oldInfo.level;
  prog.playerXP = (prog.playerXP || 0) + gain;
  const newInfo = getPlayerLevelInfo(prog);
  if (checkMilestones) {
    prog.lastNotifiedPlayerLevel = newInfo.level;
  }
  syncLevelKingUnlocks(prog);
  saveProgress(prog);

  let milestone = { claimed: false, level: newInfo.level, coins: 0, bonusCard: null, unlockedBundles: [], unlockedKings: [], prog };
  if (checkMilestones && newInfo.level > prevNotified) {
    milestone = claimCrossedPlayerMilestones(prevNotified, newInfo.level);
  }

  return {
    xpGained: gain,
    oldLevel: oldInfo.level,
    newLevel: newInfo.level,
    leveledUp: newInfo.level > oldInfo.level,
    info: newInfo,
    milestone,
    prog: milestone.claimed ? milestone.prog : prog
  };
}

export function updateOnlineRank(won) {
  const prog = loadProgress();
  const oldRank = getRankForPoints(prog.rankPoints || 0);
  const delta = won ? 25 : -15;
  prog.rankPoints = Math.max(0, (prog.rankPoints || 0) + delta);
  prog.totalMatches = (prog.totalMatches || 0) + 1;
  if (won) prog.onlineWins = (prog.onlineWins || 0) + 1;
  else prog.onlineLosses = (prog.onlineLosses || 0) + 1;
  saveProgress(prog);
  const newRank = getRankForPoints(prog.rankPoints);
  return { prog, delta, oldRank, newRank };
}

export function saveProgress(prog) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
}

export const KING_LEVEL_UNLOCKS = [
  { id: 'skin-king-royal', level: 10,  name: 'Aegis Sovereign (King)',    icon: '👑' },
  { id: 'space-king',      level: 15,  name: 'Hyperion Mech (King)',      icon: '🤖' },
  { id: 'pirate-king',     level: 25,  name: 'Captain Barbarossa (King)', icon: '🏴‍☠️' },
  { id: 'cube-king',       level: 35,  name: 'Obsidian Troll (King)',     icon: '👹' },
  { id: 'blocky-king',     level: 45,  name: 'Valor Knight (King)',       icon: '⚔️' },
  { id: 'zombie-king',     level: 60,  name: 'Warden Matt (King)',        icon: '🔫' },
  { id: 'adv-king',        level: 80,  name: 'Ironfang Warlord (King)',   icon: '🪓' },
  { id: 'rpg-king',        level: 100, name: 'Archon Sage (King)',        icon: '🧙' },
  { id: 'wiz-king',        level: 125, name: 'Bloodmoon Archmage (King)', icon: '🔮' }
];

// ==================== PROFESSIONAL GRIND-BALANCED COIN ECONOMY & PLAYER-LEVEL-GATED BUNDLES ====================
export const HINT_COST_OFFLINE = 150;
export const HINT_COST_ONLINE = 2500;
export const UNDO_COST_OFFLINE = 100;
export const CARD_CRATE_COST = 3500;

export const THEME_BUNDLES = [
  { id: 'tactical', icon: '⚔️',  name: 'Iron Strike Spec-Ops',  unlockLevel: 1,   boardId: 'board-tactical', boardCost: 30000,  pieceCost: 4500,  freeKingId: 'skin-king-royal', freeKingLevel: 10 },
  { id: 'space',    icon: '🚀',  name: 'Starforge Orbital',     unlockLevel: 5,   boardId: 'board-space',    boardCost: 42000,  pieceCost: 6000,  freeKingId: 'space-king',      freeKingLevel: 15 },
  { id: 'pirate',   icon: '🏴‍☠️', name: 'Blacktide Raiders',     unlockLevel: 10,  boardId: 'board-pirate',   boardCost: 55000,  pieceCost: 8000,  freeKingId: 'pirate-king',     freeKingLevel: 25 },
  { id: 'cube',     icon: '🧊',  name: 'Prism Voxel Realm',     unlockLevel: 20,  boardId: 'board-cube',     boardCost: 72000,  pieceCost: 10500, freeKingId: 'cube-king',       freeKingLevel: 35 },
  { id: 'blocky',   icon: '🧱',  name: 'Brickforge Kingdom',    unlockLevel: 30,  boardId: 'board-blocky',   boardCost: 92000,  pieceCost: 13500, freeKingId: 'blocky-king',     freeKingLevel: 45 },
  { id: 'zombie',   icon: '🧟',  name: 'Deadzone Outbreak',     unlockLevel: 45,  boardId: 'board-zombie',   boardCost: 115000, pieceCost: 17000, freeKingId: 'zombie-king',     freeKingLevel: 60 },
  { id: 'adv',      icon: '🏹',  name: 'Ironkeep Legends',      unlockLevel: 60,  boardId: 'board-adv',      boardCost: 145000, pieceCost: 21000, freeKingId: 'adv-king',        freeKingLevel: 80 },
  { id: 'rpg',      icon: '🧙',  name: 'Aetherguard Heroes',    unlockLevel: 80,  boardId: 'board-rpg',      boardCost: 180000, pieceCost: 26000, freeKingId: 'rpg-king',        freeKingLevel: 100 },
  { id: 'wiz',      icon: '🔮',  name: 'Bloodmoon Arcane',      unlockLevel: 100, boardId: 'board-wiz',      boardCost: 220000, pieceCost: 32000, freeKingId: 'wiz-king',        freeKingLevel: 125 }
];

export const BUNDLE_DISCOUNT_RATE = 0.10; // 10% off when buying remaining bundle items together

export function getThemeBundle(bundleId) {
  return THEME_BUNDLES.find((b) => b.id === bundleId) || THEME_BUNDLES[0];
}

export function getBundleItemCost(item) {
  if (!item) return 0;
  if (item.unlockLevel) return 0;
  const bundle = getThemeBundle(item.category || 'tactical');
  if (!bundle) return item.cost || 0;
  if (item.id === bundle.boardId) return bundle.boardCost;
  return bundle.pieceCost;
}

export function isBundleUnlocked(bundleId, prog = loadProgress(), allItems = []) {
  if (TEMP_UNLOCK_ALL_FOR_TESTING) return true;
  const bundle = getThemeBundle(bundleId);
  if (!bundle) return true;
  const pLevel = getPlayerLevelInfo(prog).level;
  if (pLevel >= bundle.unlockLevel) return true;
  // Backward compatibility: never hide a theme if the player already owns any item from it
  const owned = Array.isArray(prog.unlockedItems) ? prog.unlockedItems : [];
  if (isTempUnlockedItem(bundle.boardId) || owned.includes(bundle.boardId) || owned.includes(bundle.freeKingId)) return true;
  if (allItems.some((it) => (it.category || 'tactical') === bundle.id && owned.includes(it.id))) return true;
  return false;
}

export function getNextLockedBundle(prog = loadProgress(), allItems = []) {
  const lvl = getPlayerLevelInfo(prog).level;
  const next = THEME_BUNDLES.find((b) => !isBundleUnlocked(b.id, prog, allItems)) || null;
  if (!next) return null;
  const prevUnlock = [...THEME_BUNDLES]
    .filter((b) => b.unlockLevel < next.unlockLevel)
    .reduce((max, b) => Math.max(max, b.unlockLevel), 0);
  const span = Math.max(1, next.unlockLevel - prevUnlock);
  const progressPct = Math.max(4, Math.min(100, Math.round(((lvl - prevUnlock) / span) * 100)));
  return {
    bundle: next,
    levelsRemaining: Math.max(0, next.unlockLevel - lvl),
    progressPct
  };
}

export function getAiLevelCoinReward(level) {
  const lvl = Math.max(1, Number(level) || 1);
  if (lvl <= 10)   return 500;
  if (lvl <= 30)   return 650;
  if (lvl <= 60)   return 850;
  if (lvl <= 120)  return 1050;
  if (lvl <= 250)  return 1300;
  if (lvl <= 500)  return 1600;
  if (lvl <= 1000) return 1900;
  return 2200;
}

export function getLevelMilestoneReward(milestoneLevel) {
  const lvl = Math.max(10, Math.floor(Number(milestoneLevel) || 10));
  const baseCoins = Math.min(25000, 2500 + Math.floor(lvl / 10) * 750);
  const centuryBonus = lvl % 100 === 0 ? 15000 : (lvl % 50 === 0 ? 7500 : 0);
  const totalCoins = baseCoins + centuryBonus;
  const grantsCard = lvl % 50 === 0;
  return { level: lvl, baseCoins, centuryBonus, totalCoins, grantsCard };
}

export function claimCrossedPlayerMilestones(oldLevel, newLevel) {
  const prog = loadProgress();
  if (!Array.isArray(prog.claimedLevelMilestones)) prog.claimedLevelMilestones = [];
  let totalCoins = 0;
  let totalCenturyBonus = 0;
  let topMilestoneLevel = 0;
  let bonusCard = null;

  for (let lvl = Math.floor(oldLevel / 10) * 10 + 10; lvl <= newLevel; lvl += 10) {
    if (lvl < 10 || prog.claimedLevelMilestones.includes(lvl)) continue;
    const reward = getLevelMilestoneReward(lvl);
    prog.claimedLevelMilestones.push(lvl);
    totalCoins += reward.totalCoins;
    totalCenturyBonus += reward.centuryBonus;
    topMilestoneLevel = lvl;
    if (reward.grantsCard) bonusCard = reward;
  }

  // Also detect any non-multiple-of-10 bundle/king unlocks crossed (e.g. Lv. 5 Space, Lv. 15 Mech Finn)
  const unlockedBundles = THEME_BUNDLES.filter((b) => b.unlockLevel > oldLevel && b.unlockLevel <= newLevel);
  const unlockedKings = KING_LEVEL_UNLOCKS.filter((k) => k.level > oldLevel && k.level <= newLevel);

  if (topMilestoneLevel === 0 && unlockedBundles.length === 0 && unlockedKings.length === 0) {
    return { claimed: false, level: newLevel, coins: 0, centuryBonus: 0, bonusCard: null, unlockedBundles: [], unlockedKings: [], prog };
  }

  prog.coins = Math.max(0, (prog.coins || 0) + totalCoins);
  syncLevelKingUnlocks(prog);
  saveProgress(prog);

  const grantedCard = bonusCard ? grantRandomCard(`player-level-${bonusCard.level}-milestone`) : null;
  return {
    claimed: true,
    level: topMilestoneLevel || newLevel,
    isTenMilestone: topMilestoneLevel > 0,
    coins: totalCoins,
    centuryBonus: totalCenturyBonus,
    bonusCard: grantedCard,
    unlockedBundles,
    unlockedKings,
    prog
  };
}

export function claimLevelMilestoneReward(wonLevel) {
  // Kept for compatibility; delegates to player-level check
  const pLevel = getPlayerLevelInfo(loadProgress()).level;
  if (pLevel >= 10 && pLevel % 10 === 0) {
    return claimCrossedPlayerMilestones(pLevel - 1, pLevel);
  }
  return { claimed: false, level: wonLevel, coins: 0, bonusCard: null, unlockedBundles: [], unlockedKings: [], prog: loadProgress() };
}

export function buyBundlePack(itemIds, discountedCost, autoEquip = true) {
  const prog = loadProgress();
  const missing = itemIds.filter((id) => !prog.unlockedItems.includes(id));
  if (missing.length === 0) return { ok: true, added: [], prog };
  if ((prog.coins || 0) < discountedCost) return { ok: false, added: [], prog };
  prog.coins -= discountedCost;
  for (const id of missing) {
    prog.unlockedItems.push(id);
    if (autoEquip && !prog.equippedItems.includes(id)) {
      prog.equippedItems.push(id);
    }
  }
  saveProgress(prog);
  return { ok: true, added: missing, prog };
}

export function syncLevelKingUnlocks(prog) {
  let changed = false;
  const lvl = getPlayerLevelInfo(prog).level;
  if (!Array.isArray(prog.unlockedItems)) prog.unlockedItems = [];
  for (const k of KING_LEVEL_UNLOCKS) {
    if (lvl >= k.level && !prog.unlockedItems.includes(k.id)) {
      prog.unlockedItems.push(k.id);
      changed = true;
    }
  }
  if (changed) saveProgress(prog);
  return prog;
}

export function unlockNextLevel(wonLevel) {
  const prog = loadProgress();
  prog.wins += 1;
  if (wonLevel >= prog.unlockedLevel && wonLevel < MAX_LEVELS) {
    prog.unlockedLevel = wonLevel + 1;
  }
  prog.currentLevel = Math.min(MAX_LEVELS, wonLevel + 1);
  syncLevelKingUnlocks(prog);
  saveProgress(prog);
  return prog;
}

export function addCoins(amount) {
  const prog = loadProgress();
  prog.coins = Math.max(0, (prog.coins || 0) + amount);
  saveProgress(prog);
  return prog;
}

export function spendCoins(amount) {
  const prog = loadProgress();
  if ((prog.coins || 0) < amount) return { ok: false, prog };
  prog.coins -= amount;
  saveProgress(prog);
  return { ok: true, prog };
}

export function recordMatchStats(mode, won = true, pointsEarned = 0) {
  const prog = loadProgress();
  prog.totalMatches = (prog.totalMatches || 0) + 1;
  prog.scorePoints = (prog.scorePoints || 0) + pointsEarned;
  if (mode === 'ai' && won) {
    prog.aiWins = (prog.aiWins || 0) + 1;
    prog.aiWinStreak = (prog.aiWinStreak || 0) + 1;
    prog.bestAiWinStreak = Math.max(prog.bestAiWinStreak || 0, prog.aiWinStreak);
  } else if (mode === 'ai' && !won) {
    prog.aiWinStreak = 0;
  } else if (mode === 'pvp') {
    prog.pvpMatches = (prog.pvpMatches || 0) + 1;
  } else if (mode === 'online' && won) {
    prog.onlineWins = (prog.onlineWins || 0) + 1;
  } else if (mode === 'squad' && won) {
    prog.squadWins = (prog.squadWins || 0) + 1;
  }
  saveProgress(prog);
  return prog;
}

export function recordAiLoss() {
  const prog = loadProgress();
  prog.totalMatches = (prog.totalMatches || 0) + 1;
  prog.aiWinStreak = 0;
  saveProgress(prog);
  return prog;
}

export function recordSquadWin() {
  const prog = loadProgress();
  prog.squadWins = (prog.squadWins || 0) + 1;
  saveProgress(prog);
  return prog;
}

export function recordCaptureStat(count = 1) {
  const prog = loadProgress();
  prog.totalCaptures = (prog.totalCaptures || 0) + count;
  saveProgress(prog);
  return prog;
}

export function buyStoreItem(itemId, cost, autoEquip = true) {
  const prog = loadProgress();
  if (prog.unlockedItems.includes(itemId)) {
    return { ok: true, prog };
  }
  if ((prog.coins || 0) < cost) {
    return { ok: false, prog };
  }
  prog.coins -= cost;
  prog.unlockedItems.push(itemId);
  if (autoEquip && !prog.equippedItems.includes(itemId)) {
    prog.equippedItems.push(itemId);
  }
  saveProgress(prog);
  return { ok: true, prog };
}

export function toggleEquipItem(itemId) {
  const prog = loadProgress();
  if (!isTempUnlockedItem(itemId) && !prog.unlockedItems.includes(itemId)) return prog;
  if (prog.equippedItems.includes(itemId)) {
    prog.equippedItems = prog.equippedItems.filter((id) => id !== itemId);
  } else {
    prog.equippedItems.push(itemId);
  }
  saveProgress(prog);
  return prog;
}

const HISTORY_KEY = 'soldierChessHistory_v1';

export function loadMatchHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

export function recordMatchHistory(entry) {
  const list = loadMatchHistory();
  list.unshift({
    id: Date.now(),
    mode: entry.mode || 'ai',
    result: entry.result || 'win',
    detail: entry.detail || '',
    coinsEarned: entry.coinsEarned || 0,
    moves: Array.isArray(entry.moves) ? entry.moves : [],
    date: new Date().toISOString()
  });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25)));
  return list;
}

// ==================== DAILY LOGIN BONUS (NO STREAK) & RANDOMIZED DAILY MISSIONS ====================
export const DAILY_LOGIN_BONUS = 400;
const DAILY_LOGIN_KEY = 'soldierChessDaily_v1';
const DAILY_MISSIONS_KEY = 'soldierChessMissions_v1';

// Rich 15-mission pool across 3 balanced categories (1 random mission per category EVERY day!)
export const DAILY_MISSION_POOL = [
  // Victory / Mode group
  { id: 'win_ai_1',  group: 'win',    event: 'win_ai',        title: 'Win 1 AI Match',            target: 1,  reward: 600,  icon: '🏆' },
  { id: 'win_ai_2',  group: 'win',    event: 'win_ai',        title: 'Win 2 AI Matches',          target: 2,  reward: 1000, icon: '🥇' },
  { id: 'win_ai_3',  group: 'win',    event: 'win_ai',        title: 'Win 3 AI Matches',          target: 3,  reward: 1400, icon: '👑' },
  { id: 'play_2',    group: 'win',    event: 'play_match',    title: 'Play 2 Matches (Any Mode)', target: 2,  reward: 650,  icon: '⚔️' },
  { id: 'play_3',    group: 'win',    event: 'play_match',    title: 'Play 3 Matches (Any Mode)', target: 3,  reward: 950,  icon: '🎮' },
  { id: 'win_pvp_1', group: 'win',    event: 'play_pvp',      title: 'Finish 1 Local 2P Match',   target: 1,  reward: 600,  icon: '👥' },
  // Combat / Aggression group
  { id: 'cap_5',     group: 'combat', event: 'capture',       title: 'Capture 5 Pieces',          target: 5,  reward: 500,  icon: '💥' },
  { id: 'cap_10',    group: 'combat', event: 'capture',       title: 'Capture 10 Pieces',         target: 10, reward: 800,  icon: '🔥' },
  { id: 'cap_15',    group: 'combat', event: 'capture',       title: 'Capture 15 Pieces',         target: 15, reward: 1100, icon: '💣' },
  { id: 'cap_q_1',   group: 'combat', event: 'capture_queen', title: 'Capture an Enemy Queen',    target: 1,  reward: 950,  icon: '♛' },
  { id: 'check_3',   group: 'combat', event: 'check',         title: 'Deliver 3 Checks',          target: 3,  reward: 750,  icon: '⚡' },
  // Tactical / Skill group
  { id: 'use_hint_1', group: 'skill', event: 'use_hint',      title: 'Use Hint 1 Time',           target: 1,  reward: 300,  icon: '💡' },
  { id: 'use_hint_2', group: 'skill', event: 'use_hint',      title: 'Use Hint 2 Times',          target: 2,  reward: 500,  icon: '🔎' },
  { id: 'castle_1',   group: 'skill', event: 'castle',        title: 'Castle Your King',          target: 1,  reward: 700,  icon: '🏰' },
  { id: 'promo_1',    group: 'skill', event: 'promote',       title: 'Promote a Pawn',            target: 1,  reward: 900,  icon: '🎖️' }
];

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDateSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function seededNext(stateObj) {
  stateObj.s = (stateObj.s + 0x6D2B79F5) >>> 0;
  let t = Math.imul(stateObj.s ^ (stateObj.s >>> 15), 1 | stateObj.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getDailyMissionDefsForDate(dateKey = getLocalDateKey()) {
  const rng = { s: hashDateSeed(`sc_daily_${dateKey}`) };
  const groups = ['win', 'combat', 'skill'];
  const picked = [];
  for (const g of groups) {
    const candidates = DAILY_MISSION_POOL.filter((m) => m.group === g);
    if (!candidates.length) continue;
    const idx = Math.floor(seededNext(rng) * candidates.length);
    picked.push(candidates[idx]);
  }
  return picked;
}

// Keep export compatible for any code referencing today's active mission definitions
export const DAILY_MISSION_DEFS = getDailyMissionDefsForDate();

export function getDailyLoginStatus() {
  const today = getLocalDateKey();
  let state = { lastClaimDate: null };
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_LOGIN_KEY) || 'null');
    if (raw && typeof raw.lastClaimDate === 'string') state = raw;
  } catch (_) {}

  const canClaim = state.lastClaimDate !== today;
  return {
    canClaim,
    todayReward: DAILY_LOGIN_BONUS
  };
}

export function claimDailyLoginReward() {
  const status = getDailyLoginStatus();
  if (!status.canClaim) return { ok: false, status };
  const today = getLocalDateKey();
  localStorage.setItem(DAILY_LOGIN_KEY, JSON.stringify({ lastClaimDate: today }));
  const prog = addCoins(DAILY_LOGIN_BONUS);
  prog.loginDays = (prog.loginDays || 0) + 1;
  saveProgress(prog);
  const bonusCard = null;
  return { ok: true, amount: DAILY_LOGIN_BONUS, bonusCard, loginDays: prog.loginDays, prog };
}

function loadMissionsRaw() {
  const today = getLocalDateKey();
  const activeDefs = getDailyMissionDefsForDate(today);
  const activeIds = activeDefs.map((m) => m.id);
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_MISSIONS_KEY) || 'null');
    if (
      raw &&
      raw.date === today &&
      raw.progress &&
      Array.isArray(raw.claimed) &&
      Array.isArray(raw.missionIds) &&
      raw.missionIds.length === activeIds.length &&
      raw.missionIds.every((id, i) => id === activeIds[i])
    ) {
      return { raw, activeDefs };
    }
  } catch (_) {}
  const freshProgress = {};
  for (const id of activeIds) freshProgress[id] = 0;
  const fresh = {
    date: today,
    missionIds: activeIds,
    progress: freshProgress,
    claimed: []
  };
  localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(fresh));
  return { raw: fresh, activeDefs };
}

export function loadDailyMissions() {
  const { raw, activeDefs } = loadMissionsRaw();
  return activeDefs.map((def) => {
    const current = Math.min(def.target, raw.progress[def.id] || 0);
    const completed = current >= def.target;
    const claimed = raw.claimed.includes(def.id);
    return { ...def, current, completed, claimed };
  });
}

export function incrementMissionProgress(eventOrId, amount = 1) {
  const key = eventOrId === 'capture_5' ? 'capture' : eventOrId;
  const { raw, activeDefs } = loadMissionsRaw();
  let changed = false;
  for (const def of activeDefs) {
    if (def.id === eventOrId || def.id === key || def.event === key) {
      const prev = raw.progress[def.id] || 0;
      const next = Math.min(def.target, prev + amount);
      if (next !== prev) {
        raw.progress[def.id] = next;
        changed = true;
      }
    }
  }
  if (changed) {
    localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(raw));
  }
}

export function claimDailyMission(missionId) {
  const { raw, activeDefs } = loadMissionsRaw();
  const def = activeDefs.find((m) => m.id === missionId);
  if (!def) return { ok: false };
  const current = raw.progress[missionId] || 0;
  if (current < def.target || raw.claimed.includes(missionId)) {
    return { ok: false };
  }
  raw.claimed.push(missionId);
  localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(raw));
  const prog = addCoins(def.reward);
  return { ok: true, reward: def.reward, prog };
}

// ==================== TACTICAL CARDS INVENTORY & 5-WIN MILESTONE CRATES ====================
const CARDS_KEY = 'soldierChessCards_v1';

export function loadCardState() {
  try {
    const raw = JSON.parse(localStorage.getItem(CARDS_KEY) || 'null');
    if (raw && raw.inventory && typeof raw.inventory === 'object') {
      const loadout = Array.isArray(raw.loadout)
        ? raw.loadout.filter((id) => getCardDef(id) && (TEMP_UNLOCK_ALL_FOR_TESTING || (raw.inventory[id] || 0) > 0)).slice(0, MAX_CARD_LOADOUT)
        : [];
      return {
        inventory: raw.inventory,
        loadout,
        milestoneWins: Number(raw.milestoneWins) || 0,
        lastCrateCard: raw.lastCrateCard || null
      };
    }
  } catch (_) {}
  const starter = {
    inventory: { turbo_pawn: 1 },
    loadout: ['turbo_pawn'],
    milestoneWins: 0,
    lastCrateCard: null
  };
  localStorage.setItem(CARDS_KEY, JSON.stringify(starter));
  return starter;
}

export function saveCardState(state) {
  localStorage.setItem(CARDS_KEY, JSON.stringify(state));
  return state;
}

export function toggleCardLoadout(cardId) {
  const def = getCardDef(cardId);
  if (!def) return loadCardState();
  const state = loadCardState();
  if (!TEMP_UNLOCK_ALL_FOR_TESTING && (state.inventory[cardId] || 0) <= 0) return state;
  if (state.loadout.includes(cardId)) {
    state.loadout = state.loadout.filter((id) => id !== cardId);
  } else {
    if (state.loadout.length >= MAX_CARD_LOADOUT) {
      state.loadout.shift();
    }
    state.loadout.push(cardId);
  }
  return saveCardState(state);
}

export function grantRandomCard(source = 'crate') {
  const state = loadCardState();
  const card = rollRandomCard();
  state.inventory[card.id] = (state.inventory[card.id] || 0) + 1;
  state.lastCrateCard = { id: card.id, source, ts: Date.now() };
  if (state.loadout.length < MAX_CARD_LOADOUT && !state.loadout.includes(card.id)) {
    state.loadout.push(card.id);
  }
  saveCardState(state);
  return card;
}

export function consumeCard(cardId, count = 1) {
  const state = loadCardState();
  const qty = Math.max(1, Math.floor(Number(count) || 1));
  if ((state.inventory[cardId] || 0) < qty) return { ok: false, state };
  state.inventory[cardId] = Math.max(0, state.inventory[cardId] - qty);
  if (state.inventory[cardId] === 0) {
    state.loadout = state.loadout.filter((id) => id !== cardId);
  }
  saveCardState(state);
  return { ok: true, state };
}

export function addCardToInventory(cardId, count = 1) {
  const def = getCardDef(cardId);
  if (!def) return { ok: false, state: loadCardState() };
  const state = loadCardState();
  state.inventory[cardId] = (state.inventory[cardId] || 0) + Math.max(1, Number(count) || 1);
  if (state.loadout.length < MAX_CARD_LOADOUT && !state.loadout.includes(cardId)) {
    state.loadout.push(cardId);
  }
  saveCardState(state);
  return { ok: true, card: def, state };
}

export const CARD_CRATE_WIN_INTERVAL = 15;

export function recordMilestoneWinForCrate() {
  // Power Cards are earned strictly via repeatable card criteria (unlimited claims)
  return { crateEarned: false, card: null, winsToNext: 0 };
}

// ==================== REPEATABLE CARD-EARNING CRITERIA (UNLIMITED CLAIMS) ====================
export const CARD_QUEST_DEFS = [
  { id: 'turbo_pawn',    label: 'Every 2 AI Wins',         target: 2,  getVal: (p) => p.aiWins || 0 },
  { id: 'time_drain',    label: 'Every 15 Enemy Captures', target: 15, getVal: (p) => p.totalCaptures || 0 },
  { id: 'decoy_pawn',    label: 'Every 2 Online Wins',     target: 2,  getVal: (p) => p.onlineWins || 0 },
  { id: 'freeze_piece',  label: 'Every 2 Adventure Wins',  target: 2,  getVal: (p) => p.squadWins || 0 },
  { id: 'cleanse_rally', label: 'Every 3 AI Wins',         target: 3,  getVal: (p) => p.aiWins || 0 },
  { id: 'radar_scan',    label: 'Every 25 Enemy Captures', target: 25, getVal: (p) => p.totalCaptures || 0 },
  { id: 'shield_piece',  label: 'Every 3 Total Matches',   target: 3,  getVal: (p) => p.totalMatches || 0 },
  { id: 'fog_half',      label: 'Every 4 Online Wins',     target: 4,  getVal: (p) => p.onlineWins || 0 },
  { id: 'ghost_piece',   label: 'Every 3 Adventure Wins',  target: 3,  getVal: (p) => p.squadWins || 0 },
  { id: 'swap_allies',   label: 'Every 6 Total Matches',   target: 6,  getVal: (p) => p.totalMatches || 0 }
];

export function getCardQuestsStatus() {
  const prog = loadProgress();
  const legacyClaimed = Array.isArray(prog.claimedCardQuests) ? prog.claimedCardQuests : [];
  const claims = prog.cardQuestClaims && typeof prog.cardQuestClaims === 'object' ? prog.cardQuestClaims : {};
  return CARD_QUEST_DEFS.map((q) => {
    const def = getCardDef(q.id);
    const totalVal = Math.max(0, Number(q.getVal(prog)) || 0);
    const earnedTotal = Math.floor(totalVal / q.target);
    const claimedCount = Math.max(
      Number(claims[q.id]) || 0,
      legacyClaimed.includes(q.id) ? 1 : 0
    );
    const readyCount = Math.max(0, earnedTotal - claimedCount);
    const current = readyCount > 0 ? q.target : (totalVal % q.target);
    return {
      ...q,
      def,
      totalVal,
      earnedTotal,
      claimedCount,
      readyCount,
      current,
      completed: readyCount > 0,
      claimed: false,
      ready: readyCount > 0
    };
  });
}

export function claimCardQuest(cardId) {
  const quests = getCardQuestsStatus();
  const q = quests.find((x) => x.id === cardId);
  if (!q || q.readyCount <= 0) return { ok: false };
  const prog = loadProgress();
  if (!prog.cardQuestClaims || typeof prog.cardQuestClaims !== 'object') prog.cardQuestClaims = {};
  prog.cardQuestClaims[cardId] = q.claimedCount + q.readyCount;
  saveProgress(prog);
  const cardRes = addCardToInventory(cardId, q.readyCount);
  return { ok: true, count: q.readyCount, card: cardRes.card, quest: q, prog };
}
