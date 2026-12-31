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

function evaluateBoard(s) {
  let score = 0;
  let wBishops = 0;
  let bBishops = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = s.board[r][c];
      if (!p) continue;
      const color = p[0], type = p[1];
      if (type === 'B') { if (color === 'w') wBishops++; else bBishops++; }
      const pstRow = color === 'w' ? r : 7 - r;
      const val = PIECE_VALUES[type] + PST[type][pstRow][c];
      score += color === 'w' ? val : -val;
    }
  }
  if (wBishops >= 2) score += 35;
  if (bBishops >= 2) score -= 35;
  return score;
}

function orderMoves(s, moves) {
  return moves.sort((a, b) => {
    const capA = s.board[a.toR][a.toC], capB = s.board[b.toR][b.toC];
    const attA = s.board[a.fromR][a.fromC], attB = s.board[b.fromR][b.fromC];
    const scoreA = (capA ? PIECE_VALUES[capA[1]] * 10 - (attA ? PIECE_VALUES[attA[1]] : 0) : 0) + (a.promo ? 8500 : 0) + (a.castle ? 220 : 0);
    const scoreB = (capB ? PIECE_VALUES[capB[1]] * 10 - (attB ? PIECE_VALUES[attB[1]] : 0) : 0) + (b.promo ? 8500 : 0) + (b.castle ? 220 : 0);
    return scoreB - scoreA;
  });
}

// Lightweight quiescence search (max 2 plies of captures/promotions) to eliminate horizon blunders!
function quiesce(s, alpha, beta, maxWhite, qDepth, deadline) {
  const standPat = evaluateBoard(s);
  if (qDepth === 0 || performance.now() > deadline) return standPat;
  if (maxWhite) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }
  const tactical = getLegalMoves(s, s.turn).filter((m) => s.board[m.toR][m.toC] || m.promo);
  if (tactical.length === 0) return standPat;
  orderMoves(s, tactical);
  if (maxWhite) {
    for (const m of tactical) {
      const { next } = applyMove(s, m);
      const sc = quiesce(next, alpha, beta, false, qDepth - 1, deadline);
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return alpha;
  } else {
    for (const m of tactical) {
      const { next } = applyMove(s, m);
      const sc = quiesce(next, alpha, beta, true, qDepth - 1, deadline);
      if (sc < beta) beta = sc;
      if (beta <= alpha) break;
    }
    return beta;
  }
}

function minimax(s, depth, alpha, beta, maxWhite, deadline) {
  if (performance.now() > deadline) return evaluateBoard(s);
  if (depth === 0) return quiesce(s, alpha, beta, maxWhite, 2, deadline);
  const moves = getLegalMoves(s, s.turn);
  if (moves.length === 0) {
    if (isInCheck(s.board, s.turn)) return maxWhite ? -99999 - depth : 99999 + depth;
    return 0;
  }
  orderMoves(s, moves);

  if (maxWhite) {
    let best = -Infinity;
    for (const m of moves) {
      const { next } = applyMove(s, m);
      best = Math.max(best, minimax(next, depth - 1, alpha, beta, false, deadline));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const { next } = applyMove(s, m);
      best = Math.min(best, minimax(next, depth - 1, alpha, beta, true, deadline));
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseAIMove(s, levelConfig) {
  const aiColor = s.turn;
  const oppColor = aiColor === 'w' ? 'b' : 'w';
  const isMaxWhite = aiColor === 'w';
  const moves = orderMoves(s, getLegalMoves(s, aiColor));
  if (moves.length === 0) return null;

  // Instant tactical scan: ALWAYS spot & play immediate Mate-in-1 (unless very low-level blunder roll triggers!)
  const allowBlunder = levelConfig.blunderChance > 0 && Math.random() < levelConfig.blunderChance;
  if (!allowBlunder) {
    for (const m of moves) {
      const { next } = applyMove(s, m);
      if (isInCheck(next.board, oppColor) && getLegalMoves(next, oppColor).length === 0) {
        return m;
      }
    }
  } else {
    return moves[Math.floor(Math.random() * Math.min(moves.length, 3))];
  }

  const targetDepth = Math.max(1, levelConfig.aiDepth || 2);
  const budgetMs = targetDepth >= 4 ? 340 : (targetDepth >= 3 ? 240 : 140);
  const deadline = performance.now() + budgetMs;

  // Iterative deepening (1 → targetDepth) guarantees every move is genuinely evaluated even on slow phones!
  let globalBestMoves = [moves[0]];
  for (let d = 1; d <= targetDepth; d++) {
    let alpha = -Infinity;
    let beta = Infinity;
    let bestScore = isMaxWhite ? -Infinity : Infinity;
    let iterBestMoves = [];
    let completed = true;
    for (const m of moves) {
      if (d > 1 && performance.now() > deadline) { completed = false; break; }
      const { next } = applyMove(s, m);
      const sc = minimax(next, d - 1, alpha, beta, !isMaxWhite, deadline);
      if (isMaxWhite) {
        if (sc > bestScore) { bestScore = sc; iterBestMoves = [m]; }
        else if (sc === bestScore) iterBestMoves.push(m);
        alpha = Math.max(alpha, bestScore);
      } else {
        if (sc < bestScore) { bestScore = sc; iterBestMoves = [m]; }
        else if (sc === bestScore) iterBestMoves.push(m);
        beta = Math.min(beta, bestScore);
      }
    }
    if (completed && iterBestMoves.length > 0) {
      globalBestMoves = iterBestMoves;
    } else if (d === 1 && iterBestMoves.length > 0) {
      globalBestMoves = iterBestMoves;
      break;
    } else {
      break;
    }
  }
  return globalBestMoves[Math.floor(Math.random() * globalBestMoves.length)];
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
      const bestEval = minimax(nextBest, 1, -Infinity, Infinity, turn !== 'w', dl);
      const playedEval = minimax(nextPlayed, 1, -Infinity, Infinity, turn !== 'w', dl);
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
