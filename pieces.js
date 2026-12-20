/**
 * Custom Tactical SVGs for Soldier Chess.
 * Pawns are designed as armored Soldiers with combat helmets, visors, and rifles.
 */
window.SOLDIER_PIECES = (function () {
  function getPalette(color) {
    if (color === 'w') {
      return {
        fill: '#f8fafc',
        fillShade: '#cbd5e1',
        stroke: '#1e293b',
        accent: '#eab308',
        detail: '#334155',
        visor: '#38bdf8'
      };
    }
    return {
      fill: '#27303f',
      fillShade: '#111827',
      stroke: '#f8fafc',
      accent: '#f59e0b',
      detail: '#94a3b8',
      visor: '#ef4444'
    };
  }

  function svgWrap(inner) {
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  // PAWN = SOLDIER (Helmet, Visor, Tactical Armor, Rifle)
  function soldierPawn(color) {
    const p = getPalette(color);
    return svgWrap(`
      <!-- Base Pedestal -->
      <rect x="16" y="53" width="32" height="5" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <!-- Torso / Tactical Vest -->
      <path d="M20 53 L22 36 C22 33 25 31 32 31 C39 31 42 33 42 36 L44 53 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Chest Armor Plates & Belt -->
      <path d="M25 36 L32 41 L39 36" fill="none" stroke="${p.detail}" stroke-width="2" stroke-linecap="round"/>
      <rect x="21" y="45" width="22" height="3.5" rx="1.2" fill="${p.accent}" stroke="${p.stroke}" stroke-width="1.4"/>
      <!-- Rifle slung across / held upright on right -->
      <path d="M45 19 L45 48" stroke="${p.stroke}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M45 19 L45 48" stroke="${p.detail}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M42 23 L48 23" stroke="${p.stroke}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M43 45 L49 51" stroke="${p.stroke}" stroke-width="3.2" stroke-linecap="round"/>
      <!-- Soldier Head & Face -->
      <circle cx="31" cy="23" r="8" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <!-- Tactical Visor / Goggles -->
      <rect x="24" y="20" width="14" height="4.5" rx="2" fill="${p.visor}" stroke="${p.stroke}" stroke-width="1.6"/>
      <!-- Combat Helmet -->
      <path d="M20 21 C20 12 25 8 31 8 C37 8 42 12 42 21 L44 22 L18 22 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Helmet Chevron / Rank Star -->
      <path d="M28.5 14.5 L31 12 L33.5 14.5" fill="none" stroke="${p.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Shield Arm on Left -->
      <path d="M16 36 L22 36 L22 48 C18 47 16 43 16 36 Z" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2" stroke-linejoin="round"/>
    `);
  }

  // ROOK = FORTRESS WATCHTOWER
  function rook(color) {
    const p = getPalette(color);
    return svgWrap(`
      <rect x="14" y="52" width="36" height="6" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <path d="M18 52 L21 24 L43 24 L46 52 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M16 12 H22 V17 H28 V12 H36 V17 H42 V12 H48 V24 H16 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="28" y="32" width="8" height="14" rx="4" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="1.8"/>
      <line x1="20" y1="28" x2="44" y2="28" stroke="${p.accent}" stroke-width="2.2"/>
    `);
  }

  // KNIGHT = ARMORED CAVALRY
  function knight(color) {
    const p = getPalette(color);
    return svgWrap(`
      <rect x="15" y="52" width="34" height="6" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <path d="M20 52 C20 40 25 35 28 31 C24 31 19 32 16 29 C14 27 16 21 22 17 L24 10 L30 14 C38 14 45 21 45 33 C45 41 42 47 44 52 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="25" cy="21" r="2" fill="${p.accent}"/>
      <path d="M35 20 C39 24 40 31 39 39" fill="none" stroke="${p.accent}" stroke-width="2.4" stroke-linecap="round"/>
    `);
  }

  // BISHOP = TACTICAL COMMANDER / MITRE
  function bishop(color) {
    const p = getPalette(color);
    return svgWrap(`
      <rect x="15" y="52" width="34" height="6" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <path d="M20 52 L24 36 C20 30 22 20 32 14 C42 20 44 30 40 36 L44 52 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="32" cy="10" r="3.5" fill="${p.accent}" stroke="${p.stroke}" stroke-width="2"/>
      <path d="M28 24 L36 32 M36 24 L28 32" stroke="${p.accent}" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="23" y1="42" x2="41" y2="42" stroke="${p.detail}" stroke-width="2"/>
    `);
  }

  // QUEEN = SUPREME COMMANDER
  function queen(color) {
    const p = getPalette(color);
    return svgWrap(`
      <rect x="14" y="52" width="36" height="6" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <path d="M18 52 L14 22 L24 31 L32 16 L40 31 L50 22 L46 52 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="14" cy="19" r="3" fill="${p.accent}" stroke="${p.stroke}" stroke-width="1.6"/>
      <circle cx="32" cy="13" r="3.5" fill="${p.accent}" stroke="${p.stroke}" stroke-width="1.6"/>
      <circle cx="50" cy="19" r="3" fill="${p.accent}" stroke="${p.stroke}" stroke-width="1.6"/>
      <rect x="20" y="42" width="24" height="4" rx="1.5" fill="${p.accent}" stroke="${p.stroke}" stroke-width="1.5"/>
    `);
  }

  // KING = GENERAL
  function king(color) {
    const p = getPalette(color);
    return svgWrap(`
      <rect x="14" y="52" width="36" height="6" rx="2.5" fill="${p.fillShade}" stroke="${p.stroke}" stroke-width="2.2"/>
      <path d="M32 8 V18 M27 13 H37" stroke="${p.accent}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M18 52 L16 30 C16 24 22 20 27 22 L32 25 L37 22 C42 20 48 24 48 30 L46 52 Z" fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M23 36 L32 31 L41 36 L38 45 H26 Z" fill="${p.fillShade}" stroke="${p.accent}" stroke-width="1.8" stroke-linejoin="round"/>
    `);
  }

  function getPieceSVG(code) {
    if (!code) return '';
    const color = code[0];
    const type = code[1];
    switch (type) {
      case 'P': return soldierPawn(color);
      case 'R': return rook(color);
      case 'N': return knight(color);
      case 'B': return bishop(color);
      case 'Q': return queen(color);
      case 'K': return king(color);
      default: return '';
    }
  }

  return { getPieceSVG };
})();
