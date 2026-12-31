/**
 * Modular Chess Engine & Minimax Alpha-Beta AI
 */
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

const PST = {
  P: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],
  N: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  B: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  R: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],
  Q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,  0,  5,  5,  5,  5,  0, -5],
    [0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  K: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20]
  ]
};

export function oppColor(c) { return c === 'w' ? 'b' : 'w'; }
function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

export function createInitialState() {
  return {
    board: [
      ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
      ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
      ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
    ],
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMove: 1,
    gameOver: false
  };
}

export function cloneState(s) {
  return {
    board: s.board.map(r => r.slice()),
    turn: s.turn,
    castling: { ...s.castling },
    enPassant: s.enPassant ? { ...s.enPassant } : null,
    halfMoveClock: s.halfMoveClock,
    fullMove: s.fullMove,
    gameOver: s.gameOver
  };
}

export function findKing(board, color) {
  const target = color + 'K';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === target) return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(board, r, c, byColor) {
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir, pc = c + dc;
    if (inBounds(pr, pc) && board[pr][pc] === byColor + 'P') return true;
  }
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] === byColor + 'N') return true;
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = r + dr, kc = c + dc;
      if (inBounds(kr, kc) && board[kr][kc] === byColor + 'K') return true;
    }
  }
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) { if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true; break; }
      nr += dr; nc += dc;
    }
  }
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) { if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true; break; }
      nr += dr; nc += dc;
    }
  }
  return false;
}

export function isInCheck(board, color) {
  const king = findKing(board, color);
  return king ? isSquareAttacked(board, king.r, king.c, oppColor(color)) : false;
}

function generatePseudoMoves(s, color) {
  const moves = [];
  const b = s.board;
  const enemy = oppColor(color);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = b[r][c];
      if (!piece || piece[0] !== color) continue;
      const type = piece[1];

      if (type === 'P') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;
        if (inBounds(r + dir, c) && !b[r + dir][c]) {
          if (r + dir === promoRow) {
            moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, promo: 'Q' });
          } else {
            moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c });
            if (r === startRow && !b[r + dir * 2][c]) {
              moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c, doublePawn: true });
            }
          }
        }
        for (const dc of [-1, 1]) {
          const nr = r + dir, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          if (b[nr][nc] && b[nr][nc][0] === enemy) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, promo: nr === promoRow ? 'Q' : null });
          } else if (s.enPassant && s.enPassant.r === nr && s.enPassant.c === nc) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, enPassant: true });
          }
        }
      } else if (type === 'N') {
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc][0] === enemy)) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
          }
        }
      } else if (type === 'B' || type === 'R' || type === 'Q') {
        const dirs = [];
        if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (inBounds(nr, nc)) {
            if (!b[nr][nc]) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            else { if (b[nr][nc][0] === enemy) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc }); break; }
            nr += dr; nc += dc;
          }
        }
      } else if (type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr, nc = c + dc;
            if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc][0] === enemy)) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
          }
        }
        const homeRow = color === 'w' ? 7 : 0;
        if (r === homeRow && c === 4 && !isInCheck(b, color)) {
          const kRight = color === 'w' ? s.castling.wK : s.castling.bK;
          const qRight = color === 'w' ? s.castling.wQ : s.castling.bQ;
          if (kRight && !b[homeRow][5] && !b[homeRow][6] && b[homeRow][7] === color + 'R' &&
              !isSquareAttacked(b, homeRow, 5, enemy) && !isSquareAttacked(b, homeRow, 6, enemy)) {
            moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 6, castle: 'K' });
          }
          if (qRight && !b[homeRow][3] && !b[homeRow][2] && !b[homeRow][1] && b[homeRow][0] === color + 'R' &&
              !isSquareAttacked(b, homeRow, 3, enemy) && !isSquareAttacked(b, homeRow, 2, enemy)) {
            moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 2, castle: 'Q' });
          }
        }
      }
    }
  }
  return moves;
}

export function applyMove(s, move) {
  const next = cloneState(s);
  const b = next.board;
  const piece = b[move.fromR][move.fromC];
  const color = piece[0];
  const type = piece[1];
  let captured = b[move.toR][move.toC];
  let capCoords = captured ? { r: move.toR, c: move.toC } : null;

  b[move.fromR][move.fromC] = null;
  if (move.enPassant) {
    const capRow = color === 'w' ? move.toR + 1 : move.toR - 1;
    captured = b[capRow][move.toC];
    capCoords = { r: capRow, c: move.toC };
    b[capRow][move.toC] = null;
  }
  b[move.toR][move.toC] = move.promo ? color + move.promo : piece;

  let rookMove = null;
  if (move.castle === 'K') {
    b[move.toR][5] = b[move.toR][7]; b[move.toR][7] = null;
    rookMove = { fromR: move.toR, fromC: 7, toR: move.toR, toC: 5 };
  } else if (move.castle === 'Q') {
    b[move.toR][3] = b[move.toR][0]; b[move.toR][0] = null;
    rookMove = { fromR: move.toR, fromC: 0, toR: move.toR, toC: 3 };
  }

  if (type === 'K') {
    if (color === 'w') { next.castling.wK = false; next.castling.wQ = false; }
    else { next.castling.bK = false; next.castling.bQ = false; }
  }
  if (type === 'R') {
    if (move.fromR === 7 && move.fromC === 0) next.castling.wQ = false;
    if (move.fromR === 7 && move.fromC === 7) next.castling.wK = false;
    if (move.fromR === 0 && move.fromC === 0) next.castling.bQ = false;
    if (move.fromR === 0 && move.fromC === 7) next.castling.bK = false;
  }
  if (captured === 'wR') {
    if (move.toR === 7 && move.toC === 0) next.castling.wQ = false;
    if (move.toR === 7 && move.toC === 7) next.castling.wK = false;
  }
  if (captured === 'bR') {
    if (move.toR === 0 && move.toC === 0) next.castling.bQ = false;
    if (move.toR === 0 && move.toC === 7) next.castling.bK = false;
  }

  next.enPassant = move.doublePawn ? { r: (move.fromR + move.toR) / 2, c: move.fromC } : null;
  next.halfMoveClock = (captured || type === 'P') ? 0 : next.halfMoveClock + 1;
  if (color === 'b') next.fullMove++;
  next.turn = oppColor(color);

  return { next, captured, capCoords, movedPiece: piece, rookMove };
}

export function getLegalMoves(s, color = s.turn) {
  const pseudo = generatePseudoMoves(s, color);
  const legal = [];
  for (const m of pseudo) {
    const { next } = applyMove(s, m);
    if (!isInCheck(next.board, color)) legal.push(m);
  }
  return legal;
}

export function isInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c][1] !== 'K') pieces.push(board[r][c]);
    }
  }
  return pieces.length === 0 || (pieces.length === 1 && (pieces[0][1] === 'N' || pieces[0][1] === 'B'));
}

const DEFAULT_AI_WEIGHTS = {
  aggression: 1.15,
  queenSafety: 1.30,
  kingSafety: 1.30
};

function boardHashKey(s) {
  let k = s.turn + (s.castling.wK ? 'K' : '') + (s.castling.wQ ? 'Q' : '') + (s.castling.bK ? 'k' : '') + (s.castling.bQ ? 'q' : '');
  if (s.enPassant) k += `${s.enPassant.r}${s.enPassant.c}`;
  k += '|';
  for (let r = 0; r < 8; r++) {
    const row = s.board[r];
    for (let c = 0; c < 8; c++) {
      k += row[c] || '..';
    }
  }
  return k;
}

function getLowestAttackerValue(board, r, c, byColor) {
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir, pc = c + dc;
    if (inBounds(pr, pc) && board[pr][pc] === byColor + 'P') return 100;
  }
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] === byColor + 'N') return 320;
  }
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) { if (p[0] === byColor && p[1] === 'B') return 330; break; }
      nr += dr; nc += dc;
    }
  }
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) { if (p[0] === byColor && p[1] === 'R') return 500; break; }
      nr += dr; nc += dc;
    }
  }
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) { if (p[0] === byColor && p[1] === 'Q') return 900; break; }
      nr += dr; nc += dc;
    }
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = r + dr, kc = c + dc;
      if (inBounds(kr, kc) && board[kr][kc] === byColor + 'K') return 20000;
    }
  }
  return 0;
}

function countKingZoneAttackers(board, kingPos, byColor) {
  if (!kingPos) return 0;
  let count = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = kingPos.r + dr, nc = kingPos.c + dc;
      if (!inBounds(nr, nc)) continue;
      if (isSquareAttacked(board, nr, nc, byColor)) count++;
    }
  }
  return count;
}

function isPassedPawn(board, r, c, color) {
  const enemyP = oppColor(color) + 'P';
  const dir = color === 'w' ? -1 : 1;
  for (let nr = r + dir; nr >= 0 && nr < 8; nr += dir) {
    for (let dc = -1; dc <= 1; dc++) {
      const nc = c + dc;
      if (nc >= 0 && nc < 8 && board[nr][nc] === enemyP) return false;
    }
  }
  return true;
}

function evaluateBoard(s, aiColor = 'b', weights = DEFAULT_AI_WEIGHTS) {
  const b = s.board;
  let score = 0; // positive = White advantage, negative = Black advantage
  let wBishops = 0, bBishops = 0;
  let wQueenPos = null, bQueenPos = null;
  let wKingPos = null, bKingPos = null;
  const wPawnCols = new Int8Array(8);
  const bPawnCols = new Int8Array(8);
  const wRooks = [];
  const bRooks = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p) continue;
      const color = p[0], type = p[1];
      if (type === 'B') { if (color === 'w') wBishops++; else bBishops++; }
      else if (type === 'Q') { if (color === 'w') wQueenPos = { r, c }; else bQueenPos = { r, c }; }
      else if (type === 'K') { if (color === 'w') wKingPos = { r, c }; else bKingPos = { r, c }; }
      else if (type === 'P') { if (color === 'w') wPawnCols[c]++; else bPawnCols[c]++; }
      else if (type === 'R') { if (color === 'w') wRooks.push({ r, c }); else bRooks.push({ r, c }); }

      const pstRow = color === 'w' ? r : 7 - r;
      let val = PIECE_VALUES[type] + PST[type][pstRow][c];

      // Passed pawn advancement bonus
      if (type === 'P' && isPassedPawn(b, r, c, color)) {
        const adv = color === 'w' ? (6 - r) : (r - 1);
        if (adv > 0) val += adv * adv * 8 + 14;
      }

      score += color === 'w' ? val : -val;
    }
  }

  // Bishop pair bonus
  if (wBishops >= 2) score += 38;
  if (bBishops >= 2) score -= 38;

  // Rooks on open/semi-open files
  for (const rk of wRooks) {
    if (wPawnCols[rk.c] === 0) score += bPawnCols[rk.c] === 0 ? 26 : 12;
  }
  for (const rk of bRooks) {
    if (bPawnCols[rk.c] === 0) score -= wPawnCols[rk.c] === 0 ? 26 : 12;
  }

  // Helper weights relative to which side the AI plays
  const aiIsWhite = aiColor === 'w';
  const defScaleW = aiIsWhite ? weights.kingSafety : weights.aggression;
  const defScaleB = aiIsWhite ? weights.aggression : weights.kingSafety;
  const qScaleW = aiIsWhite ? weights.queenSafety : weights.aggression;
  const qScaleB = aiIsWhite ? weights.aggression : weights.queenSafety;

  // KING SAFETY & KING HUNTING (pawn shield + exposed center + quadratic attacker danger)
  const bothQueensOn = Boolean(wQueenPos && bQueenPos);
  const evalKingSafety = (kp, color) => {
    if (!kp) return 0;
    let ks = 0;
    const myP = color + 'P';
    const enemy = oppColor(color);
    const shieldDir = color === 'w' ? -1 : 1;
    // Pawn shield when tucked behind back-rank castled zone
    if (kp.c <= 2 || kp.c >= 5) {
      for (let dc = -1; dc <= 1; dc++) {
        const sc = kp.c + dc;
        if (sc < 0 || sc > 7) continue;
        const sr1 = kp.r + shieldDir;
        const sr2 = kp.r + shieldDir * 2;
        if (inBounds(sr1, sc) && b[sr1][sc] === myP) ks += 24;
        else if (inBounds(sr2, sc) && b[sr2][sc] === myP) ks += 12;
        else if (bothQueensOn) ks -= 30;
      }
    } else if (bothQueensOn && s.fullMove >= 6) {
      // Exposed uncastled King in the center while Queens are still attacking!
      ks -= 58;
    }
    const atkCount = countKingZoneAttackers(b, kp, enemy);
    if (atkCount > 0) {
      ks -= atkCount * atkCount * 18;
    }
    if (isSquareAttacked(b, kp.r, kp.c, enemy)) {
      ks -= 55;
    }
    return ks;
  };
  score += evalKingSafety(wKingPos, 'w') * defScaleW;
  score -= evalKingSafety(bKingPos, 'b') * defScaleB;

  // QUEEN PROTECTION & QUEEN HUNTING
  const evalQueenThreat = (qp, color) => {
    if (!qp) return 0;
    const enemy = oppColor(color);
    const lowAtk = getLowestAttackerValue(b, qp.r, qp.c, enemy);
    if (lowAtk === 0) return 0;
    const defended = isSquareAttacked(b, qp.r, qp.c, color);
    if (!defended) return -320;
    if (lowAtk < 900) return -Math.round((900 - lowAtk) * 0.48); // attacked by Pawn/Knight/Bishop/Rook!
    return -55;
  };
  score += evalQueenThreat(wQueenPos, 'w') * qScaleW;
  score -= evalQueenThreat(bQueenPos, 'b') * qScaleB;

  // Protect undefended minor pieces & rooks for the side to move / AI
  const sideToMove = s.turn;
  const evalHangingMinor = (color) => {
    const enemy = oppColor(color);
    let pen = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p || p[0] !== color || p[1] === 'K' || p[1] === 'Q' || p[1] === 'P') continue;
        const lowAtk = getLowestAttackerValue(b, r, c, enemy);
        if (lowAtk > 0) {
          const val = PIECE_VALUES[p[1]];
          const defended = isSquareAttacked(b, r, c, color);
          if (!defended) {
            pen += color === sideToMove ? Math.round(val * 0.16) : Math.round(val * 0.36);
          } else if (lowAtk < val) {
            pen += Math.round((val - lowAtk) * 0.28);
          }
        }
      }
    }
    return pen;
  };
  score -= evalHangingMinor('w');
  score += evalHangingMinor('b');

  return score;
}

function orderMoves(s, moves) {
  const enemy = oppColor(s.turn);
  const enemyQ = enemy + 'Q';
  const enemyKPos = findKing(s.board, enemy);
  return moves.sort((a, b) => {
    const scoreMove = (m) => {
      const cap = s.board[m.toR][m.toC];
      const att = s.board[m.fromR][m.fromC];
      let sc = 0;
      if (cap) {
        sc += PIECE_VALUES[cap[1]] * 12 - (att ? PIECE_VALUES[att[1]] : 0);
        if (cap === enemyQ) sc += 3200; // Prioritize capturing enemy Queen!
      }
      if (m.promo) sc += 9200;
      if (m.castle) sc += 360;
      // Check-likeness / King proximity pressure boost for faster alpha-beta pruning
      if (enemyKPos && att && att[1] !== 'K') {
        const dist = Math.abs(m.toR - enemyKPos.r) + Math.abs(m.toC - enemyKPos.c);
        if (dist <= 2) sc += 140;
      }
      // Small safety nudge: don't blindly push own King out unless castling
      if (att && att[1] === 'K' && !m.castle) sc -= 90;
      return sc;
    };
    return scoreMove(b) - scoreMove(a);
  });
}

function quiesce(s, alpha, beta, maxWhite, qDepth, deadline, aiColor, weights) {
  const standPat = evaluateBoard(s, aiColor, weights);
  if (qDepth <= 0 || performance.now() > deadline) return standPat;
  if (maxWhite) {
    if (standPat >= beta) return standPat;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return standPat;
    if (standPat < beta) beta = standPat;
  }
  const tactical = getLegalMoves(s, s.turn).filter((m) => s.board[m.toR][m.toC] || m.promo);
  if (tactical.length === 0) return standPat;
  orderMoves(s, tactical);
  let best = standPat;
  if (maxWhite) {
    for (const m of tactical) {
      const { next } = applyMove(s, m);
      const sc = quiesce(next, alpha, beta, false, qDepth - 1, deadline, aiColor, weights);
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    for (const m of tactical) {
      const { next } = applyMove(s, m);
      const sc = quiesce(next, alpha, beta, true, qDepth - 1, deadline, aiColor, weights);
      if (sc < best) best = sc;
      if (sc < beta) beta = sc;
      if (beta <= alpha) break;
    }
    return best;
  }
}

const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

function minimax(s, depth, alpha, beta, maxWhite, deadline, aiColor, weights, qDepth, tt) {
  if (performance.now() > deadline) return evaluateBoard(s, aiColor, weights);
  const alphaOrig = alpha;
  const betaOrig = beta;
  const hash = tt ? `${depth}|${boardHashKey(s)}` : null;
  if (hash && tt.has(hash)) {
    const entry = tt.get(hash);
    if (entry.flag === TT_EXACT) return entry.score;
    if (entry.flag === TT_LOWER) alpha = Math.max(alpha, entry.score);
    else if (entry.flag === TT_UPPER) beta = Math.min(beta, entry.score);
    if (alpha >= beta) return entry.score;
  }

  if (depth === 0) return quiesce(s, alpha, beta, maxWhite, qDepth, deadline, aiColor, weights);
  const moves = getLegalMoves(s, s.turn);
  if (moves.length === 0) {
    if (isInCheck(s.board, s.turn)) return maxWhite ? -99999 - depth : 99999 + depth;
    return 0;
  }
  orderMoves(s, moves);

  let best;
  if (maxWhite) {
    best = -Infinity;
    for (const m of moves) {
      const { next } = applyMove(s, m);
      best = Math.max(best, minimax(next, depth - 1, alpha, beta, false, deadline, aiColor, weights, qDepth, tt));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
  } else {
    best = Infinity;
    for (const m of moves) {
      const { next } = applyMove(s, m);
      best = Math.min(best, minimax(next, depth - 1, alpha, beta, true, deadline, aiColor, weights, qDepth, tt));
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
  }
  if (hash && tt.size < 60000) {
    let flag = TT_EXACT;
    if (best <= alphaOrig) flag = TT_UPPER;
    else if (best >= betaOrig) flag = TT_LOWER;
    tt.set(hash, { score: best, flag });
  }
  return best;
}

export function chooseAIMove(s, levelConfig = {}) {
  const aiColor = s.turn;
  const enemy = oppColor(aiColor);
  const isMaxWhite = aiColor === 'w';
  const moves = orderMoves(s, getLegalMoves(s, aiColor));
  if (moves.length === 0) return null;

  const weights = {
    aggression: Number(levelConfig.aggression) || DEFAULT_AI_WEIGHTS.aggression,
    queenSafety: Number(levelConfig.queenSafety) || DEFAULT_AI_WEIGHTS.queenSafety,
    kingSafety: Number(levelConfig.kingSafety) || DEFAULT_AI_WEIGHTS.kingSafety
  };

  // ALWAYS spot & play immediate Mate-in-1!
  for (const m of moves) {
    const { next } = applyMove(s, m);
    if (isInCheck(next.board, enemy) && getLegalMoves(next, enemy).length === 0) {
      return m;
    }
  }

  // Only allow random blunder if explicitly passed by caller (levelConfig defaults to 0!)
  const allowBlunder = (levelConfig.blunderChance || 0) > 0 && Math.random() < levelConfig.blunderChance;
  if (allowBlunder) {
    return moves[Math.floor(Math.random() * Math.min(moves.length, 3))];
  }

  const targetDepth = Math.max(1, levelConfig.aiDepth || 3);
  const qDepth = levelConfig.qDepth !== undefined ? Math.max(0, levelConfig.qDepth) : (targetDepth >= 4 ? 3 : 2);
  const budgetMs = Number(levelConfig.thinkBudgetMs) || (targetDepth >= 5 ? 1100 : (targetDepth >= 4 ? 680 : 380));
  const deadline = performance.now() + budgetMs;
  const tt = new Map();

  // Iterative deepening (1 → targetDepth) with fail-soft TT & strict improvement (never ties fail-lows!)
  let globalBestMove = moves[0];
  for (let d = 1; d <= targetDepth; d++) {
    let alpha = -Infinity;
    let beta = Infinity;
    let bestScore = isMaxWhite ? -Infinity : Infinity;
    let iterBestMove = null;
    let completed = true;
    for (const m of moves) {
      if (d > 1 && performance.now() > deadline) { completed = false; break; }
      const { next } = applyMove(s, m);
      const givesCheck = isInCheck(next.board, enemy);
      let sc = minimax(next, d - 1, alpha, beta, !isMaxWhite, deadline, aiColor, weights, qDepth, tt);
      if (givesCheck && Math.abs(sc) < 50000) sc += isMaxWhite ? 18 : -18;
      if (isMaxWhite) {
        if (sc > bestScore) { bestScore = sc; iterBestMove = m; }
        alpha = Math.max(alpha, bestScore);
      } else {
        if (sc < bestScore) { bestScore = sc; iterBestMove = m; }
        beta = Math.min(beta, bestScore);
      }
    }
    if (completed && iterBestMove) {
      globalBestMove = iterBestMove;
      // Move PV best move to front for dramatically faster alpha-beta pruning on next depth
      const idx = moves.indexOf(iterBestMove);
      if (idx > 0) {
        moves.splice(idx, 1);
        moves.unshift(iterBestMove);
      }
      // Forced mate already found — play it immediately!
      if ((isMaxWhite && bestScore > 90000) || (!isMaxWhite && bestScore < -90000)) break;
    } else if (d === 1 && iterBestMove) {
      globalBestMove = iterBestMove;
      break;
    } else {
      break;
    }
  }
  return globalBestMove;
}

function moveToSimpleNotation(board, m) {
  const files = 'abcdefgh';
  const piece = board[m.fromR][m.fromC];
  const pChar = piece && piece[1] !== 'P' ? piece[1] : '';
  const cap = board[m.toR][m.toC] || m.enPassant ? 'x' : '';
  const toSq = `${files[m.toC]}${8 - m.toR}`;
  const fromSq = `${files[m.fromC]}${8 - m.fromR}`;
  const promo = m.promo ? `=${m.promo}` : '';
  return `${pChar}${fromSq}${cap || '→'}${toSq}${promo}`;
}

export function analyzeGameMoves(savedMoves) {
  let state = createInitialState();
  const boards = [state.board.map((r) => r.slice())];
  const analyzedMoves = [];
  const summary = { total: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, accuracyPct: 100 };

  if (!Array.isArray(savedMoves) || savedMoves.length === 0) {
    return { boards, analyzedMoves, summary };
  }

  for (let i = 0; i < savedMoves.length; i++) {
    const sm = savedMoves[i];
    const turn = state.turn;
    const legal = getLegalMoves(state, turn);
    const matched = legal.find(
      (m) => m.fromR === sm.fromR && m.fromC === sm.fromC && m.toR === sm.toR && m.toC === sm.toC && (!sm.promo || m.promo === sm.promo)
    );
    if (!matched) break;

    const bestMove = chooseAIMove(state, { aiDepth: 2, blunderChance: 0 }) || matched;
    const bestNotation = moveToSimpleNotation(state.board, bestMove);
    const playedNotation = sm.label || moveToSimpleNotation(state.board, matched);

    const { next: nextBest } = applyMove(state, bestMove);
    const { next: nextPlayed } = applyMove(state, matched);

    const isSame =
      matched.fromR === bestMove.fromR &&
      matched.fromC === bestMove.fromC &&
      matched.toR === bestMove.toR &&
      matched.toC === bestMove.toC &&
      (matched.promo || null) === (bestMove.promo || null);

    let cpLoss = 0;
    if (!isSame) {
      const dl = performance.now() + 30;
      const bestEval = minimax(nextBest, 1, -Infinity, Infinity, turn !== 'w', dl, turn, DEFAULT_AI_WEIGHTS, 1, null);
      const playedEval = minimax(nextPlayed, 1, -Infinity, Infinity, turn !== 'w', dl, turn, DEFAULT_AI_WEIGHTS, 1, null);
      cpLoss = Math.max(0, turn === 'w' ? bestEval - playedEval : playedEval - bestEval);
    }

    let tag = 'Best';
    let icon = '✅';
    if (cpLoss <= 30) { tag = 'Best'; icon = '✅'; summary.best++; }
    else if (cpLoss <= 110) { tag = 'Good'; icon = '👍'; summary.good++; }
    else if (cpLoss <= 220) { tag = 'Inaccuracy'; icon = '⚠️'; summary.inaccuracy++; }
    else if (cpLoss <= 420) { tag = 'Mistake'; icon = '❌'; summary.mistake++; }
    else { tag = 'Blunder'; icon = '💥'; summary.blunder++; }

    summary.total++;
    state = nextPlayed;
    boards.push(state.board.map((r) => r.slice()));
    analyzedMoves.push({
      idx: i + 1,
      turn,
      notation: playedNotation,
      bestNotation,
      fromR: matched.fromR,
      fromC: matched.fromC,
      toR: matched.toR,
      toC: matched.toC,
      bestFromR: bestMove.fromR,
      bestFromC: bestMove.fromC,
      bestToR: bestMove.toR,
      bestToC: bestMove.toC,
      tag,
      icon,
      cpLoss
    });
  }

  if (summary.total > 0) {
    const weighted = (summary.best * 100 + summary.good * 85 + summary.inaccuracy * 60 + summary.mistake * 30 + summary.blunder * 5) / summary.total;
    summary.accuracyPct = Math.round(weighted);
  }
  return { boards, analyzedMoves, summary };
}

export function squareName(r, c) { return FILES[c] + (8 - r); }
