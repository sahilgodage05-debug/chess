(function () {
  'use strict';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  // Piece-square tables (from White's perspective; mirrored for Black)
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

  // DOM Elements
  const boardEl = document.getElementById('chessBoard');
  const statusTextEl = document.getElementById('statusText');
  const moveListEl = document.getElementById('moveList');
  const moveCountEl = document.getElementById('moveCount');
  const topPlayerNameEl = document.getElementById('topPlayerName');
  const bottomPlayerNameEl = document.getElementById('bottomPlayerName');
  const topCapturedEl = document.getElementById('topCaptured');
  const bottomCapturedEl = document.getElementById('bottomCaptured');
  const topDiffEl = document.getElementById('topDiff');
  const bottomDiffEl = document.getElementById('bottomDiff');
  const topTurnPillEl = document.getElementById('topTurnPill');
  const bottomTurnPillEl = document.getElementById('bottomTurnPill');
  const topAvatarEl = document.getElementById('topAvatar');
  const bottomAvatarEl = document.getElementById('bottomAvatar');

  const modeAiBtn = document.getElementById('modeAiBtn');
  const modePvpBtn = document.getElementById('modePvpBtn');
  const difficultyWrap = document.getElementById('difficultyWrap');
  const difficultySelect = document.getElementById('difficultySelect');
  const newGameBtn = document.getElementById('newGameBtn');
  const flipBoardBtn = document.getElementById('flipBoardBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const undoBtn = document.getElementById('undoBtn');
  const resignBtn = document.getElementById('resignBtn');

  const promoModal = document.getElementById('promoModal');
  const promoOptionsEl = document.getElementById('promoOptions');
  const gameOverModal = document.getElementById('gameOverModal');
  const gameOverIconEl = document.getElementById('gameOverIcon');
  const gameOverTitleEl = document.getElementById('gameOverTitle');
  const gameOverDescEl = document.getElementById('gameOverDesc');
  const playAgainBtn = document.getElementById('playAgainBtn');

  // Audio Synthesizer
  let audioCtx = null;
  let soundEnabled = true;

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'move') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'capture') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === 'check') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.18);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'gameover') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.12);
        osc.frequency.setValueAtTime(554, now + 0.24);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.46);
      }
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  // Game State
  let state = null;
  let selectedSq = null;
  let legalMovesForSelected = [];
  let flipped = false;
  let gameMode = 'ai'; // 'ai' or 'pvp'
  let aiThinking = false;
  let pendingPromo = null;

  function createInitialState() {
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
      enPassant: null, // { r, c } or null
      halfMoveClock: 0,
      fullMove: 1,
      history: [],
      capturedByWhite: [],
      capturedByBlack: [],
      lastMove: null,
      gameOver: false,
      resultText: ''
    };
  }

  function cloneState(s) {
    return {
      board: s.board.map(row => row.slice()),
      turn: s.turn,
      castling: { ...s.castling },
      enPassant: s.enPassant ? { ...s.enPassant } : null,
      halfMoveClock: s.halfMoveClock,
      fullMove: s.fullMove,
      history: s.history.slice(),
      capturedByWhite: s.capturedByWhite.slice(),
      capturedByBlack: s.capturedByBlack.slice(),
      lastMove: s.lastMove ? { ...s.lastMove } : null,
      gameOver: s.gameOver,
      resultText: s.resultText
    };
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function oppColor(c) {
    return c === 'w' ? 'b' : 'w';
  }

  function findKing(board, color) {
    const target = color + 'K';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  function isSquareAttacked(board, r, c, byColor) {
    // Pawn attacks
    const pawnDir = byColor === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) {
      const pr = r + pawnDir;
      const pc = c + dc;
      if (inBounds(pr, pc) && board[pr][pc] === byColor + 'P') return true;
    }

    // Knight attacks
    const knightJumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of knightJumps) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] === byColor + 'N') return true;
    }

    // King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = r + dr, kc = c + dc;
        if (inBounds(kr, kc) && board[kr][kc] === byColor + 'K') return true;
      }
    }

    // Rook / Queen orthogonal rays
    const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of ortho) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // Bishop / Queen diagonal rays
    const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diag) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  function isInCheck(board, color) {
    const king = findKing(board, color);
    if (!king) return false;
    return isSquareAttacked(board, king.r, king.c, oppColor(color));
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

          // Forward 1
          if (inBounds(r + dir, c) && !b[r + dir][c]) {
            if (r + dir === promoRow) {
              for (const pr of ['Q', 'R', 'B', 'N']) {
                moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, promo: pr });
              }
            } else {
              moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c });
              // Forward 2
              if (r === startRow && !b[r + dir * 2][c]) {
                moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c, doublePawn: true });
              }
            }
          }

          // Captures & En Passant
          for (const dc of [-1, 1]) {
            const nr = r + dir, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            if (b[nr][nc] && b[nr][nc][0] === enemy) {
              if (nr === promoRow) {
                for (const pr of ['Q', 'R', 'B', 'N']) {
                  moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, promo: pr });
                }
              } else {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
              }
            } else if (s.enPassant && s.enPassant.r === nr && s.enPassant.c === nc) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, enPassant: true });
            }
          }
        } else if (type === 'N') {
          const jumps = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
          ];
          for (const [dr, dc] of jumps) {
            const nr = r + dr, nc = c + dc;
            if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc][0] === enemy)) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
          }
        } else if (type === 'B' || type === 'R' || type === 'Q') {
          const dirs = [];
          if (type === 'B' || type === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
          if (type === 'R' || type === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
          for (const [dr, dc] of dirs) {
            let nr = r + dr, nc = c + dc;
            while (inBounds(nr, nc)) {
              if (!b[nr][nc]) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
              } else {
                if (b[nr][nc][0] === enemy) {
                  moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
                }
                break;
              }
              nr += dr;
              nc += dc;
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

          // Castling
          const homeRow = color === 'w' ? 7 : 0;
          if (r === homeRow && c === 4 && !isInCheck(b, color)) {
            const kRight = color === 'w' ? s.castling.wK : s.castling.bK;
            const qRight = color === 'w' ? s.castling.wQ : s.castling.bQ;

            if (
              kRight &&
              !b[homeRow][5] &&
              !b[homeRow][6] &&
              b[homeRow][7] === color + 'R' &&
              !isSquareAttacked(b, homeRow, 5, enemy) &&
              !isSquareAttacked(b, homeRow, 6, enemy)
            ) {
              moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 6, castle: 'K' });
            }

            if (
              qRight &&
              !b[homeRow][3] &&
              !b[homeRow][2] &&
              !b[homeRow][1] &&
              b[homeRow][0] === color + 'R' &&
              !isSquareAttacked(b, homeRow, 3, enemy) &&
              !isSquareAttacked(b, homeRow, 2, enemy)
            ) {
              moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 2, castle: 'Q' });
            }
          }
        }
      }
    }

    return moves;
  }

  function applyMoveRaw(s, move) {
    const next = cloneState(s);
    const b = next.board;
    const piece = b[move.fromR][move.fromC];
    const color = piece[0];
    const type = piece[1];
    let captured = b[move.toR][move.toC];

    b[move.fromR][move.fromC] = null;

    if (move.enPassant) {
      const capRow = color === 'w' ? move.toR + 1 : move.toR - 1;
      captured = b[capRow][move.toC];
      b[capRow][move.toC] = null;
    }

    b[move.toR][move.toC] = move.promo ? color + move.promo : piece;

    if (move.castle === 'K') {
      b[move.toR][5] = b[move.toR][7];
      b[move.toR][7] = null;
    } else if (move.castle === 'Q') {
      b[move.toR][3] = b[move.toR][0];
      b[move.toR][0] = null;
    }

    // Update castling rights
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

    // En Passant target
    if (move.doublePawn) {
      next.enPassant = { r: (move.fromR + move.toR) / 2, c: move.fromC };
    } else {
      next.enPassant = null;
    }

    // Captured tracking
    if (captured) {
      if (color === 'w') next.capturedByWhite.push(captured);
      else next.capturedByBlack.push(captured);
      next.halfMoveClock = 0;
    } else if (type === 'P') {
      next.halfMoveClock = 0;
    } else {
      next.halfMoveClock++;
    }

    if (color === 'b') next.fullMove++;
    next.turn = oppColor(color);
    next.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };

    return { next, captured, movedPiece: piece };
  }

  function getLegalMoves(s, color = s.turn) {
    const pseudo = generatePseudoMoves(s, color);
    const legal = [];
    for (const m of pseudo) {
      const { next } = applyMoveRaw(s, m);
      if (!isInCheck(next.board, color)) {
        legal.push(m);
      }
    }
    return legal;
  }

  function toAlgebraic(sBefore, move, sAfter, captured, allLegalBefore) {
    if (move.castle === 'K') return 'O-O';
    if (move.castle === 'Q') return 'O-O-O';

    const piece = sBefore.board[move.fromR][move.fromC];
    const type = piece[1];
    const dest = FILES[move.toC] + (8 - move.toR);
    let str = '';

    if (type === 'P') {
      if (captured) str += FILES[move.fromC] + 'x';
      str += dest;
      if (move.promo) str += '=' + move.promo;
    } else {
      str += type;
      // Disambiguation
      const sameType = allLegalBefore.filter(
        m =>
          m.toR === move.toR &&
          m.toC === move.toC &&
          (m.fromR !== move.fromR || m.fromC !== move.fromC) &&
          sBefore.board[m.fromR][m.fromC] === piece
      );
      if (sameType.length > 0) {
        const sameFile = sameType.some(m => m.fromC === move.fromC);
        const sameRank = sameType.some(m => m.fromR === move.fromR);
        if (!sameFile) str += FILES[move.fromC];
        else if (!sameRank) str += (8 - move.fromR);
        else str += FILES[move.fromC] + (8 - move.fromR);
      }
      if (captured) str += 'x';
      str += dest;
    }

    const opp = oppColor(piece[0]);
    if (isInCheck(sAfter.board, opp)) {
      const oppMoves = getLegalMoves(sAfter, opp);
      str += oppMoves.length === 0 ? '#' : '+';
    }
    return str;
  }

  function isInsufficientMaterial(board) {
    const pieces = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][1] !== 'K') pieces.push(board[r][c]);
      }
    }
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0][1] === 'N' || pieces[0][1] === 'B')) return true;
    return false;
  }

  function commitMove(move) {
    const allLegal = getLegalMoves(state, state.turn);
    const { next, captured } = applyMoveRaw(state, move);
    const san = toAlgebraic(state, move, next, captured, allLegal);

    next.history = state.history.concat([
      {
        san,
        snapshot: cloneState(state)
      }
    ]);

    state = next;
    selectedSq = null;
    legalMovesForSelected = [];

    // Check game over conditions
    const nextMoves = getLegalMoves(state, state.turn);
    const inCheck = isInCheck(state.board, state.turn);

    if (nextMoves.length === 0) {
      state.gameOver = true;
      if (inCheck) {
        const winner = state.turn === 'w' ? 'Black' : 'White';
        state.resultText = `Checkmate! ${winner} wins the battle!`;
        showGameOver('🏆', 'Checkmate!', `${winner} wins the battle!`);
      } else {
        state.resultText = 'Stalemate! Battle ended in a draw.';
        showGameOver('🤝', 'Stalemate', 'No legal moves left — Draw.');
      }
      playTone('gameover');
    } else if (state.halfMoveClock >= 100 || isInsufficientMaterial(state.board)) {
      state.gameOver = true;
      state.resultText = 'Draw by insufficient material or 50-move rule.';
      showGameOver('🤝', 'Draw', state.resultText);
      playTone('gameover');
    } else {
      if (inCheck) playTone('check');
      else if (captured) playTone('capture');
      else playTone('move');
    }

    renderAll();

    if (!state.gameOver && gameMode === 'ai' && state.turn === 'b') {
      triggerAIMove();
    }
  }

  // ==================== AI ENGINE (Minimax + Alpha-Beta) ====================
  function evaluateBoard(s) {
    let score = 0;
    const b = s.board;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const color = p[0];
        const type = p[1];
        const pstRow = color === 'w' ? r : 7 - r;
        const val = PIECE_VALUES[type] + PST[type][pstRow][c];
        score += color === 'w' ? val : -val;
      }
    }
    return score;
  }

  function orderMoves(s, moves) {
    return moves.sort((a, b) => {
      const capA = s.board[a.toR][a.toC];
      const capB = s.board[b.toR][b.toC];
      const scoreA = (capA ? PIECE_VALUES[capA[1]] : 0) + (a.promo ? 800 : 0);
      const scoreB = (capB ? PIECE_VALUES[capB[1]] : 0) + (b.promo ? 800 : 0);
      return scoreB - scoreA;
    });
  }

  function minimax(s, depth, alpha, beta, maximizingWhite) {
    const moves = getLegalMoves(s, s.turn);
    if (moves.length === 0) {
      if (isInCheck(s.board, s.turn)) {
        return maximizingWhite ? -99999 - depth : 99999 + depth;
      }
      return 0;
    }
    if (depth === 0) {
      return evaluateBoard(s);
    }

    orderMoves(s, moves);

    if (maximizingWhite) {
      let maxEval = -Infinity;
      for (const m of moves) {
        const { next } = applyMoveRaw(s, m);
        const ev = minimax(next, depth - 1, alpha, beta, false);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const m of moves) {
        const { next } = applyMoveRaw(s, m);
        const ev = minimax(next, depth - 1, alpha, beta, true);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  function chooseAIMove(s, depth) {
    const moves = orderMoves(s, getLegalMoves(s, 'b'));
    if (moves.length === 0) return null;

    let bestScore = Infinity;
    let bestMoves = [];

    for (const m of moves) {
      const { next } = applyMoveRaw(s, m);
      const score = minimax(next, depth - 1, -Infinity, Infinity, true);
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [m];
      } else if (score === bestScore) {
        bestMoves.push(m);
      }
    }

    // Easy mode adds a small chance of picking among top moves
    if (depth === 1 && moves.length > 2 && Math.random() < 0.3) {
      return moves[Math.floor(Math.random() * Math.min(3, moves.length))];
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function triggerAIMove() {
    aiThinking = true;
    updateStatusUI();
    const depth = parseInt(difficultySelect.value, 10) || 2;
    setTimeout(() => {
      if (state.gameOver || state.turn !== 'b') {
        aiThinking = false;
        return;
      }
      const move = chooseAIMove(state, depth);
      aiThinking = false;
      if (move) commitMove(move);
    }, 240);
  }

  // ==================== UI & INTERACTION ====================
  function onSquareClick(r, c) {
    if (state.gameOver || aiThinking || pendingPromo) return;
    if (gameMode === 'ai' && state.turn === 'b') return;

    const clickedPiece = state.board[r][c];

    // If a piece is already selected, check if clicked square is a legal target
    if (selectedSq) {
      const matching = legalMovesForSelected.filter(m => m.toR === r && m.toC === c);
      if (matching.length > 0) {
        if (matching.length > 1 && matching[0].promo) {
          openPromoModal(matching);
          return;
        }
        commitMove(matching[0]);
        return;
      }
    }

    // Select own piece
    if (clickedPiece && clickedPiece[0] === state.turn) {
      if (selectedSq && selectedSq.r === r && selectedSq.c === c) {
        selectedSq = null;
        legalMovesForSelected = [];
      } else {
        selectedSq = { r, c };
        legalMovesForSelected = getLegalMoves(state, state.turn).filter(
          m => m.fromR === r && m.fromC === c
        );
      }
      renderBoard();
    } else {
      selectedSq = null;
      legalMovesForSelected = [];
      renderBoard();
    }
  }

  function openPromoModal(promoMoves) {
    pendingPromo = promoMoves;
    promoOptionsEl.innerHTML = '';
    const color = state.turn;
    for (const m of promoMoves) {
      const btn = document.createElement('button');
      btn.className = 'promo-btn';
      btn.title = m.promo;
      btn.innerHTML = window.SOLDIER_PIECES.getPieceSVG(color + m.promo);
      btn.addEventListener('click', () => {
        promoModal.classList.add('hidden');
        pendingPromo = null;
        commitMove(m);
      });
      promoOptionsEl.appendChild(btn);
    }
    promoModal.classList.remove('hidden');
  }

  function showGameOver(icon, title, desc) {
    gameOverIconEl.textContent = icon;
    gameOverTitleEl.textContent = title;
    gameOverDescEl.textContent = desc;
    gameOverModal.classList.remove('hidden');
  }

  function renderBoard() {
    boardEl.innerHTML = '';
    const whiteKing = isInCheck(state.board, 'w') ? findKing(state.board, 'w') : null;
    const blackKing = isInCheck(state.board, 'b') ? findKing(state.board, 'b') : null;

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;

        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;

        if (
          state.lastMove &&
          ((state.lastMove.fromR === r && state.lastMove.fromC === c) ||
            (state.lastMove.toR === r && state.lastMove.toC === c))
        ) {
          sq.classList.add('last-move');
        }

        if (selectedSq && selectedSq.r === r && selectedSq.c === c) {
          sq.classList.add('selected');
        }

        if (
          (whiteKing && whiteKing.r === r && whiteKing.c === c) ||
          (blackKing && blackKing.r === r && blackKing.c === c)
        ) {
          sq.classList.add('in-check');
        }

        // Coordinates on edge squares
        if (vc === 0) {
          const rankSpan = document.createElement('span');
          rankSpan.className = 'coord-rank';
          rankSpan.textContent = 8 - r;
          sq.appendChild(rankSpan);
        }
        if (vr === 7) {
          const fileSpan = document.createElement('span');
          fileSpan.className = 'coord-file';
          fileSpan.textContent = FILES[c];
          sq.appendChild(fileSpan);
        }

        const piece = state.board[r][c];
        if (piece) {
          const pWrap = document.createElement('div');
          pWrap.className = 'piece-wrap';
          pWrap.innerHTML = window.SOLDIER_PIECES.getPieceSVG(piece);
          sq.appendChild(pWrap);
        }

        const isLegalTarget = legalMovesForSelected.some(m => m.toR === r && m.toC === c);
        if (isLegalTarget) {
          const isCapture = Boolean(piece) || legalMovesForSelected.some(m => m.toR === r && m.toC === c && m.enPassant);
          const marker = document.createElement('div');
          marker.className = isCapture ? 'legal-capture' : 'legal-dot';
          sq.appendChild(marker);
        }

        sq.addEventListener('click', () => onSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
  }

  function renderCapturedAndPlayers() {
    const topIsBlack = !flipped;
    const topColor = topIsBlack ? 'b' : 'w';
    const bottomColor = topIsBlack ? 'w' : 'b';

    if (gameMode === 'ai') {
      topPlayerNameEl.textContent = topColor === 'b' ? 'Commander AI (Black)' : 'You (White)';
      bottomPlayerNameEl.textContent = bottomColor === 'w' ? 'You (White)' : 'Commander AI (Black)';
    } else {
      topPlayerNameEl.textContent = topColor === 'b' ? 'Player 2 (Black)' : 'Player 1 (White)';
      bottomPlayerNameEl.textContent = bottomColor === 'w' ? 'Player 1 (White)' : 'Player 2 (Black)';
    }

    topAvatarEl.className = `player-avatar ${topColor === 'b' ? 'black-avatar' : 'white-avatar'}`;
    topAvatarEl.textContent = topColor === 'b' ? '🎖️' : '🪖';
    bottomAvatarEl.className = `player-avatar ${bottomColor === 'w' ? 'white-avatar' : 'black-avatar'}`;
    bottomAvatarEl.textContent = bottomColor === 'w' ? '🪖' : '🎖️';

    const topCaps = topColor === 'w' ? state.capturedByWhite : state.capturedByBlack;
    const bottomCaps = bottomColor === 'w' ? state.capturedByWhite : state.capturedByBlack;

    topCapturedEl.innerHTML = topCaps
      .map(p => `<span class="captured-mini">${window.SOLDIER_PIECES.getPieceSVG(p)}</span>`)
      .join('');
    bottomCapturedEl.innerHTML = bottomCaps
      .map(p => `<span class="captured-mini">${window.SOLDIER_PIECES.getPieceSVG(p)}</span>`)
      .join('');

    // Material score
    let wMat = 0, bMat = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (!p || p[1] === 'K') continue;
        if (p[0] === 'w') wMat += PIECE_VALUES[p[1]] / 100;
        else bMat += PIECE_VALUES[p[1]] / 100;
      }
    }
    const diff = Math.round(wMat - bMat);
    const topVal = topColor === 'w' ? diff : -diff;
    const bottomVal = bottomColor === 'w' ? diff : -diff;
    topDiffEl.textContent = topVal > 0 ? `+${topVal}` : '';
    bottomDiffEl.textContent = bottomVal > 0 ? `+${bottomVal}` : '';

    // Turn pills
    const topActive = !state.gameOver && state.turn === topColor;
    const bottomActive = !state.gameOver && state.turn === bottomColor;
    topTurnPillEl.className = `turn-pill ${topActive ? 'active' : ''}`;
    bottomTurnPillEl.className = `turn-pill ${bottomActive ? 'active' : ''}`;
    topTurnPillEl.textContent = state.gameOver ? 'Ended' : topActive ? (aiThinking ? 'Thinking...' : 'Turn') : 'Waiting';
    bottomTurnPillEl.textContent = state.gameOver ? 'Ended' : bottomActive ? 'Your Turn' : 'Waiting';
  }

  function updateStatusUI() {
    if (state.gameOver) {
      statusTextEl.textContent = state.resultText;
      return;
    }
    if (aiThinking) {
      statusTextEl.textContent = 'Commander AI is planning a move...';
      return;
    }
    const who = state.turn === 'w' ? 'White' : 'Black';
    const checkMsg = isInCheck(state.board, state.turn) ? ' — CHECK!' : '';
    statusTextEl.textContent = `${who} to move${checkMsg}`;
  }

  function renderHistory() {
    const hist = state.history;
    moveCountEl.textContent = `${hist.length} ${hist.length === 1 ? 'move' : 'moves'}`;
    if (hist.length === 0) {
      moveListEl.innerHTML = '<div class="empty-log">No moves yet. Tap a Soldier or Knight to begin.</div>';
      return;
    }

    let html = '';
    for (let i = 0; i < hist.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const wSan = hist[i] ? hist[i].san : '';
      const bSan = hist[i + 1] ? hist[i + 1].san : '';
      html += `<div class="move-row"><span class="move-num">${moveNum}.</span><span>${wSan}</span><span>${bSan}</span></div>`;
    }
    moveListEl.innerHTML = html;
    moveListEl.scrollTop = moveListEl.scrollHeight;
  }

  function renderAll() {
    renderBoard();
    renderCapturedAndPlayers();
    updateStatusUI();
    renderHistory();
  }

  function startNewGame() {
    aiThinking = false;
    pendingPromo = null;
    selectedSq = null;
    legalMovesForSelected = [];
    promoModal.classList.add('hidden');
    gameOverModal.classList.add('hidden');
    state = createInitialState();
    renderAll();
  }

  // Event Listeners
  modeAiBtn.addEventListener('click', () => {
    if (gameMode === 'ai') return;
    gameMode = 'ai';
    modeAiBtn.classList.add('active');
    modePvpBtn.classList.remove('active');
    difficultyWrap.style.display = 'flex';
    startNewGame();
  });

  modePvpBtn.addEventListener('click', () => {
    if (gameMode === 'pvp') return;
    gameMode = 'pvp';
    modePvpBtn.classList.add('active');
    modeAiBtn.classList.remove('active');
    difficultyWrap.style.display = 'none';
    startNewGame();
  });

  newGameBtn.addEventListener('click', startNewGame);
  playAgainBtn.addEventListener('click', startNewGame);

  flipBoardBtn.addEventListener('click', () => {
    flipped = !flipped;
    renderAll();
  });

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? '🔊' : '🔇';
  });

  undoBtn.addEventListener('click', () => {
    if (aiThinking || state.history.length === 0) return;
    let stepsBack = 1;
    if (gameMode === 'ai' && state.turn === 'w' && state.history.length >= 2) {
      stepsBack = 2;
    }
    const targetIdx = state.history.length - stepsBack;
    if (targetIdx < 0) return;
    state = cloneState(state.history[targetIdx].snapshot);
    selectedSq = null;
    legalMovesForSelected = [];
    gameOverModal.classList.add('hidden');
    renderAll();
  });

  resignBtn.addEventListener('click', () => {
    if (state.gameOver || aiThinking) return;
    const loser = state.turn === 'w' ? 'White' : 'Black';
    const winner = state.turn === 'w' ? 'Black' : 'White';
    state.gameOver = true;
    state.resultText = `${loser} resigned. ${winner} wins!`;
    showGameOver('🏳️', 'Resigned', `${winner} wins the battle!`);
    playTone('gameover');
    renderAll();
  });

  // Boot
  startNewGame();
})();
