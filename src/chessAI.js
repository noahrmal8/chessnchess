import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

export const BOTS = [
  { id: 'martin', name: 'Pawn Bot', elo: 400, depth: 0, randomness: 0.7, desc: 'Makes occasional blunders while learning' },
  { id: 'casual', name: 'Woodpusher', elo: 800, depth: 1, randomness: 0.35, desc: 'Develops pieces and grabs free material' },
  { id: 'club', name: 'Club Player', elo: 1150, depth: 1, randomness: 0.1, desc: 'Controls the center and defends pieces' },
  { id: 'tactical', name: 'Tactician', elo: 1450, depth: 2, randomness: 0.0, desc: 'Finds forks, pins, and punishes mistakes' },
  { id: 'master', name: 'Iron Knight', elo: 1750, depth: 2, randomness: 0.0, desc: 'Strong positional play and deep calculation' },
  { id: 'boss', name: 'Grandmaster Bot', elo: 2000, depth: 3, randomness: 0.0, desc: 'Sharp opening theory and relentless tactics' },
];

// Positional bonuses (encourages center control, knight/bishop development, and pawn advancement)
const CENTER_BONUS = [,
 ,
 ,
 ,
 ,
 ,
 ,
 ,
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
      let val = (PIECE_VALUES[sq.type] || 0) + CENTER_BONUS[r][c];
      if (sq.type === 'p') {
        val += sq.color === 'w' ? (6 - r) * 8 : (r - 1) * 8;
      }
      total += sq.color === 'w' ? val : -val;
    }
  }
  return total;
}

function minimax(game, depth, alpha, beta, isMaximizing) {
  if (depth === 0 || game.isGameOver()) return evaluateBoard(game);

  // Move ordering: check captures first so pruning is much faster and smarter
  const moves = game.moves().sort((a, b) => (b.includes('x') ? 1 : 0) - (a.includes('x') ? 1 : 0));

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getBestBotMove(game, botId) {
  const moves = game.moves();
  if (moves.length === 0) return null;

  const bot = BOTS.find((b) => b.id === botId) || BOTS[2];
  if (Math.random() < bot.randomness) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const ordered = [...moves]
    .sort(() => Math.random() - 0.5)
    .sort((a, b) => (b.includes('x') || b.includes('+') ? 1 : 0) - (a.includes('x') || a.includes('+') ? 1 : 0));

  let bestMove = ordered[0];
  let bestValue = Infinity;

  for (const move of ordered) {
    game.move(move);
    const val = minimax(game, bot.depth, -Infinity, Infinity, true);
    game.undo();
    if (val < bestValue) {
      bestValue = val;
      bestMove = move;
    }
  }
  return bestMove;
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
