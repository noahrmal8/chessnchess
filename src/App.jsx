import { useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';

export default function App() {
  const [game, setGame] = useState(new Chess());

  function onDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare) return false;

    try {
      const gameCopy = new Chess(game.fen());
      const move = gameCopy.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: 'q',
      });

      if (move === null) return false;
      setGame(gameCopy);
      return true;
    } catch (error) {
      return false;
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '40px', fontFamily: 'sans-serif' }}>
      <h1>ChessNChess</h1>
      <div style={{ width: '450px', maxWidth: '90vw' }}>
        <Chessboard
          options={{
            position: game.fen(),
            onPieceDrop: onDrop,
          }}
        />
      </div>
      <p style={{ marginTop: '15px', fontWeight: 'bold' }}>
        {game.isCheckmate() ? 'Checkmate!' : game.isDraw() ? 'Draw!' : `Turn: ${game.turn() === 'w' ? 'White' : 'Black'}`}
      </p>
      <button 
        onClick={() => setGame(new Chess())}
        style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer', marginTop: '10px' }}
      >
        Reset Game
      </button>
    </div>
  );
}
