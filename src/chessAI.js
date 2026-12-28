const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
export const BOT_RATINGS = { easy: 800, medium: 1200, hard: 1600 };

function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -99999 : 99999;
  if (game.isDraw()) return 0;

  let total = 0;
  game.board().forEach((row) => {
    row.forEach((sq) => {
      if (sq) {
        const val = PIECE_VALUES[sq.type] || 0;
        total += sq.color === 'w' ? val : -val;
      }
    });
  });
  return total;
}

function minimax(game, depth, alpha, beta, isMaximizing) {
  if (depth === 0 || game.isGameOver()) return evaluateBoard(game);

  const moves = game.moves();
  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      game.move(move);
      const evaluation = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      game.move(move);
      const evaluation = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getBestBotMove(game, difficulty) {
  const moves = game.moves();
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    const captures = moves.filter((m) => m.includes('x'));
    if (captures.length > 0 && Math.random() < 0.4) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const shuffled = [...moves].sort(() => Math.random() - 0.5);
  const searchDepth = difficulty === 'hard' ? 2 : 1;

  let bestMove = shuffled[0];
  let bestValue = Infinity;

  for (const move of shuffled) {
    game.move(move);
    const boardValue = minimax(game, searchDepth, -Infinity, Infinity, true);
    game.undo();
    if (boardValue < bestValue) {
      bestValue = boardValue;
      bestMove = move;
    }
  }
  return bestMove;
}

export function calculateNewElo(playerElo, opponentElo, score) {
  const kFactor = 32;
  const expectedScore = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(playerElo + kFactor * (score - expectedScore));
}
