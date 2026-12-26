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

export function getRankForLevel(level) {
  let rank = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (level >= tier.minLevel) rank = tier;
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

export function getRankProgress(scorePoints = 0, unlockedLevel = 1) {
  const effectiveLevel = Math.min(MAX_LEVELS, Math.max(unlockedLevel, 1 + Math.floor(scorePoints / 15)));
  const currentRank = getRankForLevel(effectiveLevel);
  const nextTier = RANK_TIERS.find((t) => t.minLevel > effectiveLevel) || null;
  if (!nextTier) {
    return { currentRank, nextRank: null, progressPct: 100, currentPts: scorePoints, nextPts: scorePoints };
  }
  const prevMin = currentRank.minLevel;
  const pct = Math.max(4, Math.min(100, Math.round(((effectiveLevel - prevMin) / Math.max(1, nextTier.minLevel - prevMin)) * 100)));
  const nextPts = (nextTier.minLevel - 1) * 15;
  return { currentRank, nextRank: nextTier, progressPct: pct, currentPts: scorePoints, nextPts };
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
        aiWins: raw.aiWins || 0,
        pvpMatches: raw.pvpMatches || 0,
        onlineWins: raw.onlineWins || 0,
        totalMatches: raw.totalMatches || (raw.wins || 0),
        unlockedItems: Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [],
        equippedItems: Array.isArray(raw.equippedItems) ? raw.equippedItems : []
      };
    }
  } catch (_) {}
  return {
    unlockedLevel: 1, currentLevel: 1, wins: 0, coins: 0,
    scorePoints: 0, aiWins: 0, pvpMatches: 0, onlineWins: 0, totalMatches: 0,
    unlockedItems: [], equippedItems: []
  };
}

export function saveProgress(prog) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
}

export function unlockNextLevel(wonLevel) {
  const prog = loadProgress();
  prog.wins += 1;
  if (wonLevel >= prog.unlockedLevel && wonLevel < MAX_LEVELS) {
    prog.unlockedLevel = wonLevel + 1;
  }
  prog.currentLevel = Math.min(MAX_LEVELS, wonLevel + 1);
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
  if (mode === 'ai' && won) prog.aiWins = (prog.aiWins || 0) + 1;
  else if (mode === 'pvp') prog.pvpMatches = (prog.pvpMatches || 0) + 1;
  else if (mode === 'online' && won) prog.onlineWins = (prog.onlineWins || 0) + 1;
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
    date: new Date().toISOString()
  });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 40)));
  return list;
}

// ==================== 7-DAY DAILY LOGIN & DAILY MISSIONS ====================
export const DAILY_REWARDS = [10, 15, 20, 25, 30, 40, 50];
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

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function getDailyLoginStatus() {
  const today = getLocalDateKey();
  const yesterday = getYesterdayKey();
  let state = { claimedCount: 0, lastClaimDate: null };
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_LOGIN_KEY) || 'null');
    if (raw && typeof raw.claimedCount === 'number') state = raw;
  } catch (_) {}

  const alreadyClaimedToday = state.lastClaimDate === today;
  if (alreadyClaimedToday) {
    const activeDay = Math.max(1, ((state.claimedCount - 1) % 7) + 1);
    return {
      canClaim: false,
      currentDay: activeDay,
      claimedCount: state.claimedCount % 7 || 7,
      todayReward: DAILY_REWARDS[activeDay - 1],
      rewards: DAILY_REWARDS
    };
  }

  let streakCount = 0;
  if (state.lastClaimDate === yesterday) {
    streakCount = state.claimedCount % 7;
  }
  const currentDay = streakCount + 1;
  return {
    canClaim: true,
    currentDay,
    claimedCount: streakCount,
    todayReward: DAILY_REWARDS[currentDay - 1],
    rewards: DAILY_REWARDS
  };
}

export function claimDailyLoginReward() {
  const status = getDailyLoginStatus();
  if (!status.canClaim) return { ok: false, status };
  const today = getLocalDateKey();
  const newCount = status.currentDay;
  localStorage.setItem(DAILY_LOGIN_KEY, JSON.stringify({
    claimedCount: newCount,
    lastClaimDate: today
  }));
  const prog = addCoins(status.todayReward);
  return { ok: true, amount: status.todayReward, claimedDay: status.currentDay, prog };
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
