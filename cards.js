/**
 * Tactical Power Cards for Adventure 2v2 (Squad Mode)
 * Players can equip up to 2 cards per match; max 1 card per team turn.
 */
export const MAX_CARD_LOADOUT = 2;

export const CARD_DEFS = [
  {
    id: 'fog_half',
    name: 'Half-Board Fog',
    icon: '🌫️',
    rarity: 'epic',
    weight: 10,
    target: 'none',
    durationTurns: 2,
    desc: 'Hides your half of the board from the enemy under thick smoke for 2 opponent turns.'
  },
  {
    id: 'ghost_piece',
    name: 'Ghost Piece',
    icon: '👻',
    rarity: 'epic',
    weight: 10,
    target: 'friendly',
    durationTurns: 2,
    desc: 'Turns 1 friendly piece invisible to enemies for 2 opponent turns (ally team sees it faint).'
  },
  {
    id: 'shield_piece',
    name: 'Iron Shield',
    icon: '🛡️',
    rarity: 'rare',
    weight: 16,
    target: 'friendly',
    durationTurns: 1,
    desc: 'Protects 1 friendly piece for 1 opponent turn — enemies cannot capture it.'
  },
  {
    id: 'freeze_piece',
    name: 'Freeze Piece',
    icon: '🧊',
    rarity: 'rare',
    weight: 16,
    target: 'enemy_non_king',
    durationTurns: 1,
    desc: 'Freezes 1 enemy piece (not King) in place for 1 opponent turn.'
  },
  {
    id: 'radar_scan',
    name: 'Radar Scan',
    icon: '🔭',
    rarity: 'rare',
    weight: 16,
    target: 'none',
    durationTurns: 0,
    desc: 'Counter card: clears enemy Fog and reveals all hidden Ghost pieces immediately.'
  },
  {
    id: 'swap_allies',
    name: 'Tactical Swap',
    icon: '🔄',
    rarity: 'epic',
    weight: 9,
    target: 'friendly_pair',
    durationTurns: 0,
    desc: 'Swap positions of 2 friendly non-King pieces (if it does not leave your King in check).'
  },
  {
    id: 'turbo_pawn',
    name: 'Turbo Pawn',
    icon: '⚡',
    rarity: 'common',
    weight: 22,
    target: 'friendly_pawn',
    durationTurns: 0,
    desc: 'Advance any friendly Pawn up to 2 clear squares forward immediately.'
  },
  {
    id: 'time_drain',
    name: 'Time Drain',
    icon: '⏰',
    rarity: 'common',
    weight: 24,
    target: 'none',
    durationTurns: 0,
    desc: 'Adds +15 seconds penalty to the enemy team clock instantly.'
  },
  {
    id: 'decoy_pawn',
    name: 'Decoy Pawn',
    icon: '💣',
    rarity: 'rare',
    weight: 15,
    target: 'empty_half',
    durationTurns: 2,
    desc: 'Spawns a fake illusion Pawn on an empty square on your half for 2 turns.'
  },
  {
    id: 'cleanse_rally',
    name: 'Cleanse & Rally',
    icon: '👑',
    rarity: 'rare',
    weight: 16,
    target: 'none',
    durationTurns: 0,
    desc: 'Unfreezes all friendly pieces and highlights the enemy last move square.'
  }
];

export const CARD_BY_ID = Object.fromEntries(CARD_DEFS.map((c) => [c.id, c]));

export function getCardDef(cardId) {
  return CARD_BY_ID[cardId] || null;
}

export function rollRandomCard() {
  const totalWeight = CARD_DEFS.reduce((s, c) => s + (c.weight || 10), 0);
  let r = Math.random() * totalWeight;
  for (const c of CARD_DEFS) {
    r -= (c.weight || 10);
    if (r <= 0) return c;
  }
  return CARD_DEFS[0];
}
