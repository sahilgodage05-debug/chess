/**
 * Daily Tactics Puzzle Pack (Hard Tactical Mate-in-1s on the 3D Battlefield!)
 * Rotates automatically every day (UTC), tracks solve streak, and rewards coins.
 * All 12 puzzles mathematically verified UNIQUE Mate-in-1s via chessEngine.js (30-53 legal moves each!).
 */

export const PUZZLE_STORAGE_KEY = 'soldierChessPuzzleState_v1';
export const PUZZLE_COIN_REWARD = 450;
export const PUZZLE_STREAK_BONUS = 200;

function parseFenBoard(fenPlacement) {
  const rows = fenPlacement.split('/');
  const map = {
    P: 'wP', N: 'wN', B: 'wB', R: 'wR', Q: 'wQ', K: 'wK',
    p: 'bP', n: 'bN', b: 'bB', r: 'bR', q: 'bQ', k: 'bK'
  };
  return rows.map((rowStr) => {
    const out = [];
    for (const ch of rowStr) {
      if (ch >= '1' && ch <= '8') {
        for (let k = 0; k < Number(ch); k++) out.push(null);
      } else {
        out.push(map[ch] || null);
      }
    }
    return out;
  });
}

function sqToRC(sq) {
  const col = sq.charCodeAt(0) - 97;
  const row = 8 - Number(sq[1]);
  return { r: row, c: col };
}

export const DAILY_PUZZLES = [
  {
    id: 'opera-morphy',
    title: 'Opera Game Finale',
    theme: 'Pinned Defender Mate',
    hint: 'Your Bishop shields d8 — drop the Rook onto the back rank!',
    fen: '1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/3R2K1',
    turn: 'w',
    solution: ['d1', 'd8']
  },
  {
    id: 'arabian-siege',
    title: 'Desert Guillotine',
    theme: 'Arabian Knight-Rook Mate',
    hint: 'Crowded board, one lethal corner blow with the Rook.',
    fen: 'r1bq2rk/pp3p1p/2p2N2/3p4/8/4P3/PPP2PPR/3R2K1',
    turn: 'w',
    solution: ['h2', 'h7']
  },
  {
    id: 'black-mate-q1',
    title: 'Shadow Counter',
    theme: 'Black to Move • Back Rank',
    hint: 'White left their back rank open — strike rank 1 with the Queen!',
    fen: '5rk1/5ppp/4p3/3p4/8/2b1q3/5PPP/4R1K1',
    turn: 'b',
    solution: ['e3', 'e1']
  },
  {
    id: 'smother-5',
    title: 'Iron Suffocation',
    theme: 'Smothered Knight Mate',
    hint: 'Black’s own pieces form a cage — jump the Knight in!',
    fen: 'r5rk/pp4pp/2p5/4N3/8/4Q3/PPP2PPP/3R2K1',
    turn: 'w',
    solution: ['e5', 'f7']
  },
  {
    id: 'damiano-ok',
    title: 'Damiano Breach',
    theme: 'Queen & Pawn Wedge',
    hint: 'Your advanced g6 Pawn seals the shelter — hit h7!',
    fen: 'r4r1k/pp3p1p/2p3P1/3p4/8/3B4/PPP2PPQ/4R1K1',
    turn: 'w',
    solution: ['h2', 'h7']
  },
  {
    id: 'blk-smoth-classic',
    title: 'Night Ambush',
    theme: 'Black to Move • Smothered',
    hint: 'White’s Rook & pawns box the King on h1 — Knight leaps in!',
    fen: 'r5k1/5ppp/4p3/3p4/4n3/8/6PP/6RK',
    turn: 'b',
    solution: ['e4', 'f2']
  },
  {
    id: 'lollis-exact',
    title: 'Lolli’s Hammer',
    theme: 'Pawn Wedge Mate',
    hint: 'Your f6 Pawn paralyzes Black’s escape squares — drive into g7!',
    fen: 'r1b2rk1/pp3p1p/2p2PpQ/3p4/8/2N5/PPP2PPP/4R1K1',
    turn: 'w',
    solution: ['h6', 'g7']
  },
  {
    id: 'mate-h7-b',
    title: 'Battery Assault',
    theme: 'Bishop + Knight + Queen',
    hint: 'Your Knight guards f7 while the Bishop backs up h7.',
    fen: 'r1bq1rk1/pp3ppp/2p5/3p2N1/8/3B3Q/PPP2PPP/R4RK1',
    turn: 'w',
    solution: ['h3', 'h7']
  },
  {
    id: 'blk-arab4',
    title: 'Crimson Guillotine',
    theme: 'Black to Move • Arabian',
    hint: 'Your Knight controls g1 and h2 — sweep the Rook across!',
    fen: 'r5k1/5ppp/4p3/3p4/8/5n2/6rP/5R1K',
    turn: 'b',
    solution: ['g2', 'h2']
  },
  {
    id: 'morphy-corner',
    title: 'Corner Verdict',
    theme: 'Crossfire Siege',
    hint: 'Your Knight cuts off h7 escapes while your Bishop pins the diagonal.',
    fen: 'r1bq1r1k/pp3p1p/2p2N2/3p4/8/3B3Q/PPP2PPP/R4RK1',
    turn: 'w',
    solution: ['h3', 'h7']
  },
  {
    id: 'blk-q-b2',
    title: 'Final Rank Strike',
    theme: 'Black to Move • Deflection',
    hint: 'Your Bishop watches e1 from afar — finish on the back rank!',
    fen: 'r5k1/5ppp/4p3/3p4/8/2b5/5PPP/3qR1K1',
    turn: 'b',
    solution: ['d1', 'e1']
  },
  {
    id: 'wbr-4',
    title: 'Citadel Breach',
    theme: 'Back Rank Sacrifice',
    hint: 'Black’s pawns seal the King — launch the Rook onto d8!',
    fen: '3r2k1/pp3ppp/2p5/8/2B5/1Q6/PPP2PPP/3RR1K1',
    turn: 'w',
    solution: ['d1', 'd8']
  }
];

export function getTodayKey() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function getDailyPuzzleIndex(offset = 0) {
  const dayNum = Math.floor(Date.now() / 86400000);
  const idx = ((dayNum + offset) % DAILY_PUZZLES.length + DAILY_PUZZLES.length) % DAILY_PUZZLES.length;
  return idx;
}

export function getPuzzleState(idx = getDailyPuzzleIndex()) {
  const p = DAILY_PUZZLES[((idx % DAILY_PUZZLES.length) + DAILY_PUZZLES.length) % DAILY_PUZZLES.length];
  const from = sqToRC(p.solution[0]);
  const to = sqToRC(p.solution[1]);
  return {
    puzzle: p,
    index: idx,
    solutionMove: { fromR: from.r, fromC: from.c, toR: to.r, toC: to.c },
    state: {
      board: parseFenBoard(p.fen),
      turn: p.turn,
      castling: { wK: false, wQ: false, bK: false, bQ: false },
      enPassant: null,
      halfMoveClock: 0,
      fullMove: 1,
      gameOver: false
    }
  };
}

export function loadPuzzleProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PUZZLE_STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        streak: Math.max(0, Number(raw.streak) || 0),
        solvedTotal: Math.max(0, Number(raw.solvedTotal) || 0),
        lastSolvedDate: String(raw.lastSolvedDate || ''),
        solvedIds: Array.isArray(raw.solvedIds) ? raw.solvedIds : []
      };
    }
  } catch (_) {}
  return { streak: 0, solvedTotal: 0, lastSolvedDate: '', solvedIds: [] };
}

export function recordPuzzleSolved(puzzleId) {
  const cur = loadPuzzleProgress();
  const today = getTodayKey();
  const alreadySolvedToday = cur.lastSolvedDate === today;
  const alreadySolvedId = cur.solvedIds.includes(puzzleId);
  const next = { ...cur, solvedIds: cur.solvedIds.slice() };
  let rewardCoins = 0;

  if (!alreadySolvedId) {
    next.solvedIds.push(puzzleId);
    next.solvedTotal += 1;
    rewardCoins = PUZZLE_COIN_REWARD;
  }
  if (!alreadySolvedToday) {
    const yesterday = new Date(Date.now() - 86400000);
    const yKey = `${yesterday.getUTCFullYear()}-${String(yesterday.getUTCMonth() + 1).padStart(2, '0')}-${String(yesterday.getUTCDate()).padStart(2, '0')}`;
    next.streak = cur.lastSolvedDate === yKey ? cur.streak + 1 : 1;
    next.lastSolvedDate = today;
    if (next.streak >= 2) rewardCoins += PUZZLE_STREAK_BONUS;
  }
  try { localStorage.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
  return { progress: next, rewardCoins, alreadySolvedId };
}
