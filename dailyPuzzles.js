/**
 * Daily Tactics Puzzle Pack (Mate-in-1 on the 3D Battlefield!)
 * Rotates automatically every day (UTC), tracks solve streak, and rewards coins.
 */

export const PUZZLE_STORAGE_KEY = 'soldierChessPuzzleState_v1';
export const PUZZLE_COIN_REWARD = 400;
export const PUZZLE_STREAK_BONUS = 150;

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
    id: 'back-rank-rook',
    title: 'Back Rank Strike',
    theme: 'Back Rank Mate',
    hint: 'The enemy King is trapped behind its pawns. Strike row 8!',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1',
    turn: 'w',
    solution: ['e1', 'e8']
  },
  {
    id: 'queen-kiss',
    title: 'Royal Knockout',
    theme: 'Queen Support Mate',
    hint: 'Your King guards f7, g7 & h7 — strike rank 8 with the Queen!',
    fen: '6k1/8/6K1/8/8/8/3Q4/8',
    turn: 'w',
    solution: ['d2', 'd8']
  },
  {
    id: 'smothered-edge',
    title: 'Corner Ambush',
    theme: 'Smothered Mate',
    hint: 'The Black King is boxed in by its own Rook & pawns — jump the Knight!',
    fen: '6rk/6pp/7N/8/8/8/6PP/6K1',
    turn: 'w',
    solution: ['h6', 'f7']
  },
  {
    id: 'double-rook-ladder',
    title: 'Iron Ladder',
    theme: 'Rook Ladder Mate',
    hint: 'Your h7 Rook cuts off rank 7 — slide the other Rook to g8!',
    fen: 'k7/7R/8/6R1/8/8/8/6K1',
    turn: 'w',
    solution: ['g5', 'g8']
  },
  {
    id: 'scholars-finish',
    title: 'Opening Trap',
    theme: 'Scholar’s Mate',
    hint: 'Your Bishop defends f7. Send the Queen straight in!',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR',
    turn: 'w',
    solution: ['h5', 'f7']
  },
  {
    id: 'arabian-mate',
    title: 'Arabian Strike',
    theme: 'Knight & Rook Mate',
    hint: 'Your Knight guards f8 & h6 — bring the Rook to h7!',
    fen: '7k/8/5N2/8/8/8/7R/6K1',
    turn: 'w',
    solution: ['h2', 'h7']
  },
  {
    id: 'queen-corner',
    title: 'Corner Siege',
    theme: 'Queen & King Mate',
    hint: 'Support the Queen with your King to trap Black on h8.',
    fen: '7k/8/6K1/8/8/8/6Q1/8',
    turn: 'w',
    solution: ['g2', 'a8']
  },
  {
    id: 'rook-bishop-pin',
    title: 'Sniper Support',
    theme: 'Back Rank + Bishop',
    hint: 'Strike e8 with your Rook — Black’s pawns lock the King in!',
    fen: '6k1/5ppp/8/8/8/6B1/5PPP/4R1K1',
    turn: 'w',
    solution: ['e1', 'e8']
  },
  {
    id: 'queen-staircase',
    title: 'Citadel Breach',
    theme: 'Back Rank Queen Mate',
    hint: 'Slide the Queen straight to d8 while Black’s King is boxed in.',
    fen: '6k1/5ppp/8/8/8/8/3Q1PPP/6K1',
    turn: 'w',
    solution: ['d2', 'd8']
  },
  {
    id: 'knight-queen-fork-mate',
    title: 'Knight Crown',
    theme: 'King & Queen Mate',
    hint: 'Your King seals the escape — send the Queen to e8!',
    fen: '6k1/5P2/6K1/8/8/8/4Q3/8',
    turn: 'w',
    solution: ['e2', 'e8']
  },
  {
    id: 'bishop-queen-mate',
    title: 'Harbor Trap',
    theme: 'Back Rank Breach',
    hint: 'Black’s pawns trap the King on a8 — strike c8 with the Queen!',
    fen: 'k7/pp6/8/8/2Q5/2B5/8/6K1',
    turn: 'w',
    solution: ['c4', 'c8']
  },
  {
    id: 'two-bishops-box',
    title: 'Corridor Verdict',
    theme: 'Passed Pawn Mate',
    hint: 'Your King & d7 pawn guard the center — deliver mate on h8!',
    fen: '3k4/3P4/3K4/8/8/8/7Q/8',
    turn: 'w',
    solution: ['h2', 'h8']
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
