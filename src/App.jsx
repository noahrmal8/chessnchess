import { useState, useEffect } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { createClient } from '@supabase/supabase-js';

// PASTE YOUR SUPABASE KEYS HERE:
const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_KEY = 'YOUR_SUPABASE_ANON_KEY';
const supabase = SUPABASE_URL.startsWith('http') ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

function evaluateBoard(game) {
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

function getBestBotMove(game, difficulty) {
  const moves = game.moves();
  if (moves.length === 0) return null;
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  let bestMove = moves[0];
  let bestValue = Infinity; // Bot plays Black (minimizing score)

  for (const move of moves) {
    game.move(move);
    const value = evaluateBoard(game) + (difficulty === 'medium' ? (Math.random() * 150 - 75) : 0);
    game.undo();
    if (value < bestValue) {
      bestValue = value;
      bestMove = move;
    }
  }
  return bestMove;
}

export default function App() {
  const [game, setGame] = useState(new Chess());
  const [mode, setMode] = useState('bot'); // 'local' | 'bot' | 'online'
  const [botLevel, setBotLevel] = useState('medium');
  const [roomId, setRoomId] = useState('');
  const [playerColor, setPlayerColor] = useState('w');
  const [statusMsg, setStatusMsg] = useState('');

  // Check URL for ?room=XXXX invite link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && supabase) {
      joinOnlineRoom(roomParam, 'b');
    }
  }, []);

  // Subscribe to live online moves
  useEffect(() => {
    if (mode !== 'online' || !roomId || !supabase) return;

    const channel = supabase
      .channel(`room-${roomId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${roomId}` }, (payload) => {
        setGame(new Chess(payload.new.fen));
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [mode, roomId]);

  // Bot response turn
  useEffect(() => {
    if (mode === 'bot' && game.turn() === 'b' && !game.isGameOver()) {
      const timer = setTimeout(() => {
        const gameCopy = new Chess(game.fen());
        const botMove = getBestBotMove(gameCopy, botLevel);
        if (botMove) {
          gameCopy.move(botMove);
          setGame(gameCopy);
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [game, mode, botLevel]);

  async function createOnlineRoom() {
    if (!supabase) return alert('Add your Supabase URL & Key in App.jsx first!');
    const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const freshGame = new Chess();
    await supabase.from('games').insert([{ id: newId, fen: freshGame.fen(), turn: 'w' }]);
    setRoomId(newId);
    setPlayerColor('w');
    setMode('online');
    setGame(freshGame);
    const shareUrl = `${window.location.origin}/?room=${newId}`;
    navigator.clipboard?.writeText(shareUrl);
    setStatusMsg(`Room ${newId} created! Invite link copied to clipboard.`);
  }

  async function joinOnlineRoom(idToJoin, assignedColor = 'b') {
    if (!supabase) return alert('Add your Supabase URL & Key in App.jsx first!');
    const cleanId = idToJoin.trim().toUpperCase();
    const { data } = await supabase.from('games').select('*').eq('id', cleanId).single();
    if (!data) return alert('Room not found!');
    setRoomId(cleanId);
    setPlayerColor(assignedColor);
    setMode('online');
    setGame(new Chess(data.fen));
    setStatusMsg(`Joined Room ${cleanId} as ${assignedColor === 'w' ? 'White' : 'Black'}`);
  }

  async function onDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare) return false;
    if (mode === 'bot' && game.turn() !== 'w') return false;
    if (mode === 'online' && game.turn() !== playerColor) return false;

    try {
      const gameCopy = new Chess(game.fen());
      const move = gameCopy.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
      if (move === null) return false;

      setGame(gameCopy);

      if (mode === 'online' && roomId && supabase) {
        await supabase.from('games').update({ fen: gameCopy.fen(), turn: gameCopy.turn() }).eq('id', roomId);
      }
      return true;
    } catch {
      return false;
    }
  }

  function resetGame() {
    const fresh = new Chess();
    setGame(fresh);
    if (mode === 'online' && roomId && supabase) {
      supabase.from('games').update({ fen: fresh.fen(), turn: 'w' }).eq('id', roomId);
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.logo}>♟️ ChessNChess <span style={styles.badge}>100% Free • No Paywalls</span></div>
      </header>

      <main style={styles.main}>
        <div style={styles.boardCard}>
          <Chessboard
            options={{
              position: game.fen(),
              onPieceDrop: onDrop,
              boardOrientation: mode === 'online' && playerColor === 'b' ? 'black' : 'white',
              darkSquareStyle: { backgroundColor: '#739552' },
              lightSquareStyle: { backgroundColor: '#ebecd0' },
            }}
          />
        </div>

        <aside style={styles.sidebar}>
          <h2 style={styles.sectionTitle}>Game Mode</h2>
          <div style={styles.btnGroup}>
            <button style={mode === 'bot' ? styles.activeBtn : styles.btn} onClick={() => { setMode('bot'); resetGame(); setStatusMsg(''); }}>
              🤖 Play Bot
            </button>
            <button style={mode === 'local' ? styles.activeBtn : styles.btn} onClick={() => { setMode('local'); resetGame(); setStatusMsg(''); }}>
              👥 Pass & Play
            </button>
            <button style={mode === 'online' ? styles.activeBtn : styles.btn} onClick={createOnlineRoom}>
              🌐 Online 1v1
            </button>
          </div>

          {mode === 'bot' && (
            <div style={styles.panel}>
              <label style={styles.label}>Bot Difficulty:</label>
              <select style={styles.select} value={botLevel} onChange={(e) => setBotLevel(e.target.value)}>
                <option value="easy">Casual Bot (Random)</option>
                <option value="medium">Club Bot (Tactical)</option>
                <option value="hard">Greedy Bot (Material Hunter)</option>
              </select>
            </div>
          )}

          {mode === 'online' && (
            <div style={styles.panel}>
              <div style={styles.label}>Room Code: <strong>{roomId}</strong> (You are {playerColor === 'w' ? 'White' : 'Black'})</div>
              <button style={styles.secondaryBtn} onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/?room=${roomId}`); setStatusMsg('Invite link copied!'); }}>
                📋 Copy Invite Link
              </button>
            </div>
          )}

          <div style={styles.statusBox}>
            <div style={styles.turnText}>
              {game.isCheckmate() ? '🏆 Checkmate!' : game.isDraw() ? '🤝 Draw!' : `${game.turn() === 'w' ? '⚪ White' : '⚫ Black'} to move`}
            </div>
            {statusMsg && <div style={styles.subText}>{statusMsg}</div>}
          </div>

          <div style={styles.historyBox}>
            <div style={styles.label}>Move History</div>
            <div style={styles.movesList}>{game.history().join(', ') || 'Make your first move...'}</div>
          </div>

          <button style={styles.resetBtn} onClick={resetGame}>↻ New Game</button>
        </aside>
      </main>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', backgroundColor: '#161512', color: '#f1f1f1', fontFamily: 'system-ui, sans-serif', margin: 0 },
  header: { padding: '16px 32px', backgroundColor: '#211f1c', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center' },
  logo: { fontSize: '22px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '12px' },
  badge: { fontSize: '12px', backgroundColor: '#629924', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontWeight: '600' },
  main: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '32px', padding: '32px 16px', maxWidth: '1000px', margin: '0 auto' },
  boardCard: { width: '480px', maxWidth: '92vw', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 12px 30px rgba(0,0,0,0.5)' },
  sidebar: { width: '320px', maxWidth: '92vw', backgroundColor: '#262421', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 8px 24px rgba(0,0,0,0.3)' },
  sectionTitle: { margin: 0, fontSize: '16px', color: '#bababa', textTransform: 'uppercase', letterSpacing: '0.5px' },
  btnGroup: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' },
  btn: { padding: '10px 6px', backgroundColor: '#363431', color: '#ddd', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' },
  activeBtn: { padding: '10px 6px', backgroundColor: '#629924', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  panel: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '13px', color: '#aaa' },
  select: { padding: '8px', borderRadius: '6px', backgroundColor: '#363431', color: '#fff', border: '1px solid #444' },
  secondaryBtn: { padding: '8px', backgroundColor: '#3692e7', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' },statusBox: { backgroundColor: '#1e1c1a', padding: '14px', borderRadius: '8px', textAlign: 'center' },
turnText: { fontSize: '18px', fontWeight: '700' },
subText: { fontSize: '12px', color: '#81b64c', marginTop: '6px' },
historyBox: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', flex: 1, minHeight: '80px' },
movesList: { fontSize: '13px', color: '#ccc', marginTop: '6px', lineHeight: '1.5', maxHeight: '110px', overflowY: 'auto' },
resetBtn: { padding: '12px', backgroundColor: '#363431', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '15px' },
};
