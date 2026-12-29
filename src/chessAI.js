import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

export const BOTS = [
  { id: 'martin', name: 'Pawn Bot', elo: 400, maxDepth: 0, randomness: 0.75, desc: 'Makes occasional blunders while learning' },
  { id: 'casual', name: 'Woodpusher', elo: 800, maxDepth: 1, randomness: 0.35, desc: 'Develops pieces and grabs free material' },
  { id: 'club', name: 'Club Player', elo: 1150, maxDepth: 1, randomness: 0.08, desc: 'Controls the center and defends pieces' },
  { id: 'tactical', name: 'Tactician', elo: 1450, maxDepth: 2, randomness: 0.0, desc: 'Finds forks, pins, and punishes mistakes' },
  { id: 'master', name: 'Iron Knight', elo: 1750, maxDepth: 2, randomness: 0.0, desc: 'Strong positional play and sharp tactics' },
  { id: 'boss', name: 'Grandmaster Bot', elo: 2000, maxDepth: 3, randomness: 0.0, desc: 'Deep calculation and relentless pressure' },
];

export function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -99999 : 99999;
  if (game.isDraw()) return 0;

  let total = 0;
  const board = game.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;

      const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
      const centerBonus = Math.round((7 - centerDist) * 4);

      let val = (PIECE_VALUES[sq.type] || 0) + centerBonus;
      if (sq.type === 'p') {
        val += sq.color === 'w' ? (6 - r) * 8 : (r - 1) * 8;
      }
      total += sq.color === 'w' ? val : -val;
    }
  }
  return total;
}

function minimax(game, depth, alpha, beta, isMaximizing, deadline) {
  if (depth === 0 || game.isGameOver() || Date.now() > deadline) {
    return evaluateBoard(game);
  }

  const moves = game.moves();
  if (isMaximizing) {
    let maxEval = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const ev = minimax(game, depth - 1, alpha, beta, false, deadline);
      game.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha || Date.now() > deadline) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const ev = minimax(game, depth - 1, alpha, beta, true, deadline);
      game.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha || Date.now() > deadline) break;
    }
    return minEval;
  }
}

export function getBestBotMove(game, botId) {
  try {
    const moves = game.moves();
    if (!moves || moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    const bot = BOTS.find((b) => b.id === botId) || BOTS[2];
    if (bot.maxDepth === 0 || Math.random() < bot.randomness) {
      return moves[Math.floor(Math.random() * moves.length)];
    }

    // Use a clean FEN-only board instance so undo/move is 10x faster
    const fastBoard = new Chess(game.fen());
    const ordered = [...moves]
      .sort(() => Math.random() - 0.5)
      .sort((a, b) => (b.includes('x') || b.includes('+') ? 1 : 0) - (a.includes('x') || a.includes('+') ? 1 : 0));

    let bestMove = ordered[0];
    const deadline = Date.now() + 280; // Hard 280ms cap so UI never freezes

    for (let d = 1; d <= bot.maxDepth; d++) {
      if (Date.now() > deadline) break;
      let currentBestMove = bestMove;
      let bestValue = Infinity;

      for (let i = 0; i < ordered.length; i++) {
        if (Date.now() > deadline) break;
        const move = ordered[i];
        fastBoard.move(move);
        const val = minimax(fastBoard, d - 1, -Infinity, Infinity, true, deadline);
        fastBoard.undo();

        if (val < bestValue) {
          bestValue = val;
          currentBestMove = move;
        }
      }
      bestMove = currentBestMove;
    }

    return bestMove;
  } catch {
    const fallback = game.moves();
    return fallback.length > 0 ? fallback[0] : null;
  }
}

export function calculateNewElo(playerElo, opponentElo, score) {
  const k = 32;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(playerElo + k * (score - expected));
}

export function analyzeGameHistory(pgn) {
  const replay = new Chess();
  const temp = new Chess();
  temp.loadPgn(pgn);
  const history = temp.history({ verbose: true });

  const report = [];
  let prevEval = evaluateBoard(replay);

  history.forEach((move, idx) => {
    replay.move(move);
    const currEval = evaluateBoard(replay);
    const isWhite = move.color === 'w';
    const swing = isWhite ? currEval - prevEval : prevEval - currEval;

    let label = 'Good';
    let color = '#81b64c';
    if (swing <= -250) { label = 'Blunder ??'; color = '#e05252'; }
    else if (swing <= -110) { label = 'Mistake ?'; color = '#e6912c'; }
    else if (swing <= -50) { label = 'Inaccuracy ?!'; color = '#f0c15c'; }
    else if (swing >= 120) { label = 'Great Move !'; color = '#5c9ce6'; }

    report.push({
      moveNum: Math.floor(idx / 2) + 1,
      side: isWhite ? 'White' : 'Black',
      san: move.san,
      fen: replay.fen(),
      label,
      color,
      evalScore: (currEval / 100).toFixed(1),
    });
    prevEval = currEval;
  });

  return report;
}
