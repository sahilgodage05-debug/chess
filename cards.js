/**
 * Tactical Power Cards for Adventure Mode
 * Players can equip up to 3 cards per match; each card has a recoil cooldown after use.
 */
export const MAX_CARD_LOADOUT = 3; // Strict 3-card poker hand (including Test Cards mode)

export const CARD_DEFS = [
  {
    id: 'fog_half',
    name: 'Half-Board Fog',
    icon: '🌫️',
    tag: 'FOG',
    rarity: 'epic',
    weight: 10,
    target: 'none',
    durationTurns: 2,
    recoilSec: 32,
    desc: 'Hides your half of the board from the enemy under thick smoke for 2 opponent turns.'
  },
  {
    id: 'ghost_piece',
    name: 'Ghost Piece',
    icon: '👻',
    tag: 'GHOST',
    rarity: 'epic',
    weight: 10,
    target: 'friendly',
    durationTurns: 2,
    recoilSec: 30,
    desc: 'Turns 1 friendly piece invisible to enemies for 2 opponent turns (ally team sees it faint).'
  },
  {
    id: 'shield_piece',
    name: 'Iron Shield',
    icon: '🛡️',
    tag: 'SHIELD',
    rarity: 'rare',
    weight: 16,
    target: 'friendly',
    durationTurns: 1,
    recoilSec: 22,
    desc: 'Protects 1 friendly piece for 1 opponent turn — enemies cannot capture it.'
  },
  {
    id: 'freeze_piece',
    name: 'Freeze Piece',
    icon: '🧊',
    tag: 'FREEZE',
    rarity: 'rare',
    weight: 16,
    target: 'enemy_non_king',
    durationTurns: 1,
    recoilSec: 24,
    desc: 'Freezes 1 enemy piece (not King) in place for 1 opponent turn.'
  },
  {
    id: 'radar_scan',
    name: 'Radar Scan',
    icon: '🔭',
    tag: 'SCAN',
    rarity: 'rare',
    weight: 16,
    target: 'none',
    durationTurns: 0,
    recoilSec: 20,
    desc: 'Counter card: clears enemy Fog and reveals all hidden Ghost pieces immediately.'
  },
  {
    id: 'swap_allies',
    name: 'Tactical Swap',
    icon: '🔄',
    tag: 'SWAP',
    rarity: 'epic',
    weight: 9,
    target: 'friendly_pair',
    durationTurns: 0,
    recoilSec: 28,
    desc: 'Swap positions of 2 friendly non-King pieces (if it does not leave your King in check).'
  },
  {
    id: 'turbo_pawn',
    name: 'Turbo Pawn',
    icon: '⚡',
    tag: 'BOOST',
    rarity: 'common',
    weight: 22,
    target: 'friendly_pawn',
    durationTurns: 0,
    recoilSec: 15,
    desc: 'Advance any friendly Pawn up to 2 clear squares forward immediately.'
  },
  {
    id: 'time_drain',
    name: 'Time Drain',
    icon: '⏰',
    tag: '-15S',
    rarity: 'common',
    weight: 24,
    target: 'none',
    durationTurns: 0,
    recoilSec: 16,
    desc: 'Adds +15 seconds penalty to the enemy team clock instantly.'
  },
  {
    id: 'decoy_pawn',
    name: 'Decoy Pawn',
    icon: '💣',
    tag: 'DECOY',
    rarity: 'rare',
    weight: 15,
    target: 'empty_half',
    durationTurns: 2,
    recoilSec: 22,
    desc: 'Spawns a fake illusion Pawn on an empty square on your half for 2 turns.'
  },
  {
    id: 'cleanse_rally',
    name: 'Cleanse & Rally',
    icon: '👑',
    tag: 'RALLY',
    rarity: 'rare',
    weight: 16,
    target: 'none',
    durationTurns: 0,
    recoilSec: 20,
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
