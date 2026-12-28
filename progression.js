import { rollRandomCard, getCardDef, MAX_CARD_LOADOUT } from './cards.js?v=1';

/**
 * 2000-Level Tactical Campaign & Military Rank System
 */
export const MAX_LEVELS = 2000;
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

  // Smooth difficulty scaling across 2000 levels
  let aiDepth = 1;
  let blunderChance = 0.35;
  if (lvl >= 10) { blunderChance = 0.2; }
  if (lvl >= 30) { blunderChance = 0.08; }
  if (lvl >= 60) { aiDepth = 2; blunderChance = 0.15; }
  if (lvl >= 200) { aiDepth = 2; blunderChance = 0.04; }
  if (lvl >= 500) { aiDepth = 2; blunderChance = 0; }
  if (lvl >= 900) { aiDepth = 3; blunderChance = 0.05; }
  if (lvl >= 1400) { aiDepth = 3; blunderChance = 0; }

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
      return {
        unlockedLevel: Math.max(1, Math.min(MAX_LEVELS, raw.unlockedLevel)),
        currentLevel: Math.max(1, Math.min(MAX_LEVELS, raw.currentLevel || 1)),
        wins: raw.wins || 0,
        coins: raw.coins || 0,
        scorePoints: raw.scorePoints || 0,
        rankPoints: Math.max(0, raw.rankPoints || 0),
        aiWins: raw.aiWins || 0,
        pvpMatches: raw.pvpMatches || 0,
        onlineWins: raw.onlineWins || 0,
        onlineLosses: raw.onlineLosses || 0,
        totalMatches: raw.totalMatches || (raw.wins || 0),
        unlockedItems: Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [],
        equippedItems: Array.isArray(raw.equippedItems) ? raw.equippedItems : []
      };
    }
  } catch (_) {}
  return {
    unlockedLevel: 1, currentLevel: 1, wins: 0, coins: 0,
    scorePoints: 0, rankPoints: 0, aiWins: 0, pvpMatches: 0,
    onlineWins: 0, onlineLosses: 0, totalMatches: 0,
    unlockedItems: [], equippedItems: []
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
  { id: 'skin-king-royal', level: 20 },
  { id: 'space-king',      level: 40 },
  { id: 'pirate-king',     level: 60 },
  { id: 'cube-king',       level: 100 },
  { id: 'blocky-king',     level: 130 },
  { id: 'zombie-king',     level: 200 },
  { id: 'adv-king',        level: 250 },
  { id: 'rpg-king',        level: 350 },
  { id: 'wiz-king',        level: 600 }
];

export function syncLevelKingUnlocks(prog) {
  let changed = false;
  const lvl = prog.unlockedLevel || 1;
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

export function buyStoreItem(itemId, cost) {
  const prog = loadProgress();
  if (prog.unlockedItems.includes(itemId)) {
    return { ok: true, prog };
  }
  if ((prog.coins || 0) < cost) {
    return { ok: false, prog };
  }
  prog.coins -= cost;
  prog.unlockedItems.push(itemId);
  if (!prog.equippedItems.includes(itemId)) {
    prog.equippedItems.push(itemId);
  }
  saveProgress(prog);
  return { ok: true, prog };
}

export function toggleEquipItem(itemId) {
  const prog = loadProgress();
  if (!prog.unlockedItems.includes(itemId)) return prog;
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

// ==================== DAILY LOGIN BONUS (NO STREAK) & DAILY MISSIONS ====================
export const DAILY_LOGIN_BONUS = 5;
const DAILY_LOGIN_KEY = 'soldierChessDaily_v1';
const DAILY_MISSIONS_KEY = 'soldierChessMissions_v1';

export const DAILY_MISSION_DEFS = [
  { id: 'win_ai', title: 'Win 1 AI Match', target: 1, reward: 15, icon: '🏆' },
  { id: 'capture_5', title: 'Capture 5 Pieces', target: 5, reward: 10, icon: '💥' },
  { id: 'use_hint', title: 'Use Hint 1 Time', target: 1, reward: 5, icon: '💡' }
];

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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
  const bonusCard = grantRandomCard('daily');
  return { ok: true, amount: DAILY_LOGIN_BONUS, bonusCard, loginDays: prog.loginDays, prog };
}

function loadMissionsRaw() {
  const today = getLocalDateKey();
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_MISSIONS_KEY) || 'null');
    if (raw && raw.date === today && raw.progress && Array.isArray(raw.claimed)) {
      return raw;
    }
  } catch (_) {}
  const fresh = {
    date: today,
    progress: { win_ai: 0, capture_5: 0, use_hint: 0 },
    claimed: []
  };
  localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(fresh));
  return fresh;
}

export function loadDailyMissions() {
  const raw = loadMissionsRaw();
  return DAILY_MISSION_DEFS.map((def) => {
    const current = Math.min(def.target, raw.progress[def.id] || 0);
    const completed = current >= def.target;
    const claimed = raw.claimed.includes(def.id);
    return { ...def, current, completed, claimed };
  });
}

export function incrementMissionProgress(missionId, amount = 1) {
  const def = DAILY_MISSION_DEFS.find((m) => m.id === missionId);
  if (!def) return;
  const raw = loadMissionsRaw();
  raw.progress[missionId] = Math.min(def.target, (raw.progress[missionId] || 0) + amount);
  localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(raw));
}

export function claimDailyMission(missionId) {
  const def = DAILY_MISSION_DEFS.find((m) => m.id === missionId);
  if (!def) return { ok: false };
  const raw = loadMissionsRaw();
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
        ? raw.loadout.filter((id) => getCardDef(id) && (raw.inventory[id] || 0) > 0).slice(0, MAX_CARD_LOADOUT)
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
    inventory: { fog_half: 1, ghost_piece: 1, shield_piece: 1, time_drain: 1 },
    loadout: ['fog_half', 'ghost_piece'],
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
  if ((state.inventory[cardId] || 0) <= 0) return state;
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

export function consumeCard(cardId) {
  const state = loadCardState();
  if ((state.inventory[cardId] || 0) <= 0) return { ok: false, state };
  state.inventory[cardId] = Math.max(0, state.inventory[cardId] - 1);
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

export function recordMilestoneWinForCrate() {
  const state = loadCardState();
  state.milestoneWins = (state.milestoneWins || 0) + 1;
  if (state.milestoneWins % 5 === 0) {
    saveCardState(state);
    const card = grantRandomCard('5-win-milestone');
    return { crateEarned: true, card, winsToNext: 5 };
  }
  saveCardState(state);
  return { crateEarned: false, card: null, winsToNext: 5 - (state.milestoneWins % 5) };
}

// ==================== FREE FIRE-STYLE CARD QUESTS (SPECIFIC UNLOCK CRITERIA) ====================
export const CARD_QUEST_DEFS = [
  { id: 'turbo_pawn',    label: 'Win 1 AI Match',                    target: 1,  getVal: (p) => p.aiWins || 0 },
  { id: 'time_drain',    label: 'Daily Login 2 Days',                target: 2,  getVal: (p) => p.loginDays || 0 },
  { id: 'decoy_pawn',    label: 'Win 3 Online Matches',              target: 3,  getVal: (p) => p.onlineWins || 0 },
  { id: 'freeze_piece',  label: 'Win 3 Adventure (1v1/2v2/3v3)',     target: 3,  getVal: (p) => p.squadWins || 0 },
  { id: 'cleanse_rally', label: 'Win 5 AI Matches',                  target: 5,  getVal: (p) => p.aiWins || 0 },
  { id: 'radar_scan',    label: 'Capture 20 Enemy Pieces',           target: 20, getVal: (p) => p.totalCaptures || 0 },
  { id: 'fog_half',      label: 'Win 5 Online Matches',              target: 5,  getVal: (p) => p.onlineWins || 0 },
  { id: 'ghost_piece',   label: 'Daily Login 5 Days',                target: 5,  getVal: (p) => p.loginDays || 0 },
  { id: 'shield_piece',  label: 'Win 5 Consecutive AI Matches',      target: 5,  getVal: (p) => p.bestAiWinStreak || p.aiWinStreak || 0 },
  { id: 'swap_allies',   label: 'Play 10 Total Matches',             target: 10, getVal: (p) => p.totalMatches || 0 }
];

export function getCardQuestsStatus() {
  const prog = loadProgress();
  const claimed = Array.isArray(prog.claimedCardQuests) ? prog.claimedCardQuests : [];
  return CARD_QUEST_DEFS.map((q) => {
    const def = getCardDef(q.id);
    const current = Math.min(q.target, Number(q.getVal(prog)) || 0);
    const completed = current >= q.target;
    const isClaimed = claimed.includes(q.id);
    return { ...q, def, current, completed, claimed: isClaimed, ready: completed && !isClaimed };
  });
}

export function claimCardQuest(cardId) {
  const quests = getCardQuestsStatus();
  const q = quests.find((x) => x.id === cardId);
  if (!q || !q.ready) return { ok: false };
  const prog = loadProgress();
  if (!Array.isArray(prog.claimedCardQuests)) prog.claimedCardQuests = [];
  prog.claimedCardQuests.push(cardId);
  saveProgress(prog);
  const cardRes = addCardToInventory(cardId, 1);
  return { ok: true, card: cardRes.card, quest: q, prog };
}
