/**
 * 500-Level Tactical Campaign & Military Rank System
 */
const STORAGE_KEY = 'soldierChessCampaign_v1';

const RANK_TIERS = [
  { minLevel: 1,   title: 'Recruit',           badge: '🔰' },
  { minLevel: 11,  title: 'Private',           badge: '🪖' },
  { minLevel: 26,  title: 'Corporal',          badge: '🎖️' },
  { minLevel: 51,  title: 'Sergeant',          badge: '⚔️' },
  { minLevel: 101, title: 'Staff Sergeant',    badge: '🛡️' },
  { minLevel: 151, title: 'Lieutenant',        badge: '⭐' },
  { minLevel: 201, title: 'Captain',           badge: '⭐⭐' },
  { minLevel: 276, title: 'Major',             badge: '🌟' },
  { minLevel: 351, title: 'Colonel',           badge: '🦅' },
  { minLevel: 426, title: 'Brigadier',         badge: '👑' },
  { minLevel: 476, title: 'General',           badge: '🏆' },
  { minLevel: 500, title: 'Field Marshal',     badge: '💎' }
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
  const lvl = Math.max(1, Math.min(500, level));
  const rank = getRankForLevel(lvl);
  const opName = OP_THEMES[(lvl - 1) % OP_THEMES.length];

  // Smooth difficulty scaling across 500 levels
  let aiDepth = 1;
  let blunderChance = 0.35;
  if (lvl >= 5) { blunderChance = 0.2; }
  if (lvl >= 15) { blunderChance = 0.08; }
  if (lvl >= 30) { aiDepth = 2; blunderChance = 0.15; }
  if (lvl >= 80) { aiDepth = 2; blunderChance = 0.04; }
  if (lvl >= 150) { aiDepth = 2; blunderChance = 0; }
  if (lvl >= 250) { aiDepth = 3; blunderChance = 0.05; }
  if (lvl >= 350) { aiDepth = 3; blunderChance = 0; }

  return {
    level: lvl,
    title: `Level ${lvl}: ${opName}`,
    rankTitle: rank.title,
    rankBadge: rank.badge,
    aiDepth,
    blunderChance
  };
}

export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw.unlockedLevel === 'number') {
      return {
        unlockedLevel: Math.max(1, Math.min(500, raw.unlockedLevel)),
        currentLevel: Math.max(1, Math.min(500, raw.currentLevel || 1)),
        wins: raw.wins || 0,
        coins: raw.coins || 0,
        unlockedItems: Array.isArray(raw.unlockedItems) ? raw.unlockedItems : [],
        equippedItems: Array.isArray(raw.equippedItems) ? raw.equippedItems : []
      };
    }
  } catch (_) {}
  return { unlockedLevel: 1, currentLevel: 1, wins: 0, coins: 0, unlockedItems: [], equippedItems: [] };
}

export function saveProgress(prog) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
}

export function unlockNextLevel(wonLevel) {
  const prog = loadProgress();
  prog.wins += 1;
  if (wonLevel >= prog.unlockedLevel && wonLevel < 500) {
    prog.unlockedLevel = wonLevel + 1;
  }
  prog.currentLevel = Math.min(500, wonLevel + 1);
  saveProgress(prog);
  return prog;
}

export function addCoins(amount) {
  const prog = loadProgress();
  prog.coins = Math.max(0, (prog.coins || 0) + amount);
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
