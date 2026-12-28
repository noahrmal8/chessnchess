import { useState, useEffect } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { createClient } from '@supabase/supabase-js';
import { BOT_RATINGS, getBestBotMove, calculateNewElo } from './chessAI';

const SUPABASE_URL = 'https://jclrfvpayjtpgoklurhh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_u0LA_iIOtzJy1UayaHc2og_FoOYnSWj';
const supabase = SUPABASE_URL.startsWith('http') ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

export default function App() {
  const [game, setGame] = useState(new Chess());
  const [mode, setMode] = useState('bot');
  const [botLevel, setBotLevel] = useState('medium');
  const [roomId, setRoomId] = useState('');
  const [playerColor, setPlayerColor] = useState('w');
  const [statusMsg, setStatusMsg] = useState('');
  const [elo, setElo] = useState(() => Number(localStorage.getItem('chessnchess_elo')) || 1200);
  const [eloChange, setEloChange] = useState(null);
  const [gameRated, setGameRated] = useState(false);

  useEffect(() => {
    const roomParam = new URLSearchParams(window.location.search).get('room');
    if (roomParam && supabase) joinOnlineRoom(roomParam, 'b');
  }, []);

  useEffect(() => {
    if (mode !== 'online' || !roomId || !supabase) return;
    const channel = supabase
      .channel(`room-${roomId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${roomId}` }, (p) => {
        setGame(new Chess(p.new.fen));
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [mode, roomId]);

  useEffect(() => {
    if (mode === 'bot' && game.turn() === 'b' && !game.isGameOver()) {
      const timer = setTimeout(() => {
        const copy = new Chess(game.fen());
        const move = getBestBotMove(copy, botLevel);
        if (move) {
          copy.move(move);
          setGame(copy);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [game, mode, botLevel]);

  useEffect(() => {
    if (!game.isGameOver() || gameRated || mode === 'local') return;
    let score = 0.5;
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'b' : 'w';
      score = winner === (mode === 'bot' ? 'w' : playerColor) ? 1 : 0;
    }
    const updatedElo = calculateNewElo(elo, mode === 'bot' ? BOT_RATINGS[botLevel] : 1200, score);
    setEloChange(updatedElo - elo);
    setElo(updatedElo);
    setGameRated(true);
    localStorage.setItem('chessnchess_elo', updatedElo);
  }, [game, gameRated, mode, botLevel, playerColor, elo]);

  async function createOnlineRoom() {
    if (!supabase) return alert('Add your Supabase URL and Key in App.jsx first!');
    const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const fresh = new Chess();
    await supabase.from('games').insert([{ id: newId, fen: fresh.fen(), turn: 'w' }]);
    setRoomId(newId);
    setPlayerColor('w');
    setMode('online');
    setGame(fresh);
    setGameRated(false);
    setEloChange(null);
    navigator.clipboard?.writeText(`${window.location.origin}/?room=${newId}`);
    setStatusMsg(`Room ${newId} created! Invite link copied.`);
  }

  async function joinOnlineRoom(idToJoin, assignedColor = 'b') {
    if (!supabase) return alert('Add your Supabase URL and Key in App.jsx first!');
    const cleanId = idToJoin.trim().toUpperCase();
    const { data } = await supabase.from('games').select('*').eq('id', cleanId).single();
    if (!data) return alert('Room not found!');
    setRoomId(cleanId);
    setPlayerColor(assignedColor);
    setMode('online');
    setGame(new Chess(data.fen));
    setGameRated(false);
    setEloChange(null);
    setStatusMsg(`Joined Room ${cleanId} as ${assignedColor === 'w' ? 'White' : 'Black'}`);
  }

  async function onDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare) return false;
    if (mode === 'bot' && game.turn() !== 'w') return false;
    if (mode === 'online' && game.turn() !== playerColor) return false;
    try {
      const copy = new Chess(game.fen());
      if (!copy.move({ from: sourceSquare, to: targetSquare, promotion: 'q' })) return false;
      setGame(copy);
      if (mode === 'online' && roomId && supabase) {
        await supabase.from('games').update({ fen: copy.fen(), turn: copy.turn() }).eq('id', roomId);
      }
      return true;
    } catch {
      return false;
    }
  }

  function resetGame() {
    const fresh = new Chess();
    setGame(fresh);
    setGameRated(false);
    setEloChange(null);
    if (mode === 'online' && roomId && supabase) {
      supabase.from('games').update({ fen: fresh.fen(), turn: 'w' }).eq('id', roomId);
    }
  }

  const copyLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/?room=${roomId}`);
    setStatusMsg('Invite link copied!');
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.logo}>
          ChessNChess <span style={styles.badge}>100% Free • No Paywalls</span>
        </div>
        <div style={styles.eloPill}>
          Rating: <strong>{elo}</strong>
          {eloChange !== null && (
            <span style={{ color: eloChange >= 0 ? '#81b64c' : '#e05252', marginLeft: '6px' }}>
              ({eloChange >= 0 ? `+${eloChange}` : eloChange})
            </span>
          )}
        </div>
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
            <div style={mode === 'bot' ? styles.activeBtn : styles.btn} onClick={() => { setMode('bot'); resetGame(); setStatusMsg(''); }}>
              Play Bot
            </div>
            <div style={mode === 'local' ? styles.activeBtn : styles.btn} onClick={() => { setMode('local'); resetGame(); setStatusMsg(''); }}>
              Pass &amp; Play
            </div>
            <div style={mode === 'online' ? styles.activeBtn : styles.btn} onClick={createOnlineRoom}>
              Online 1v1
            </div>
          </div>

          {mode === 'bot' && (
            <div style={styles.panel}>
              <label style={styles.label}>Bot Opponent:</label>
              <select style={styles.select} value={botLevel} onChange={(e) => { setBotLevel(e.target.value); resetGame(); }}>
                <option value="easy">Casual Bot (800 ELO)</option>
                <option value="medium">Club Bot (1200 ELO)</option>
                <option value="hard">Tactical Bot (1600 ELO)</option>
              </select>
            </div>
          )}

          {mode === 'online' && (
            <div style={styles.panel}>
              <div style={styles.label}>Room Code: <strong>{roomId}</strong> ({playerColor === 'w' ? 'White' : 'Black'})</div>
              <div style={styles.secondaryBtn} onClick={copyLink}>Copy Invite Link</div>
            </div>
          )}

          <div style={styles.statusBox}>
            <div style={styles.turnText}>
              {game.isCheckmate() ? 'Checkmate!' : game.isDraw() ? 'Draw!' : `${game.turn() === 'w' ? 'White' : 'Black'} to move`}
            </div>
            {statusMsg && <div style={styles.subText}>{statusMsg}</div>}
          </div>

          <div style={styles.historyBox}>
            <div style={styles.label}>Move History</div>
            <div style={styles.movesList}>{game.history().join(', ') || 'Make your first move...'}</div>
          </div>

          <div style={styles.resetBtn} onClick={resetGame}>New Game</div>
        </aside>
      </main>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', backgroundColor: '#161512', color: '#f1f1f1', fontFamily: 'system-ui, sans-serif', margin: 0 },
  header: { padding: '16px 32px', backgroundColor: '#211f1c', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' },
  logo: { fontSize: '22px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '12px' },
  badge: { fontSize: '12px', backgroundColor: '#629924', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontWeight: '600' },
  eloPill: { backgroundColor: '#2c2a27', padding: '8px 16px', borderRadius: '20px', fontSize: '15px', border: '1px solid #3e3b37' },
  main: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '32px', padding: '32px 16px', maxWidth: '1000px', margin: '0 auto' },
  boardCard: { width: '480px', maxWidth: '92vw', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 12px 30px rgba(0,0,0,0.5)' },
  sidebar: { width: '320px', maxWidth: '92vw', backgroundColor: '#262421', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 8px 24px rgba(0,0,0,0.3)' },
  sectionTitle: { margin: 0, fontSize: '16px', color: '#bababa', textTransform: 'uppercase', letterSpacing: '0.5px' },
  btnGroup: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' },
  btn: { padding: '10px 6px', backgroundColor: '#363431', color: '#ddd', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
  activeBtn: { padding: '10px 6px', backgroundColor: '#629924', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
  panel: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '13px', color: '#aaa' },select: { padding: '8px', borderRadius: '6px', backgroundColor: '#363431', color: '#fff', border: '1px solid #444' },
secondaryBtn: { padding: '8px', backgroundColor: '#3692e7', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', textAlign: 'center', userSelect: 'none' },
statusBox: { backgroundColor: '#1e1c1a', padding: '14px', borderRadius: '8px', textAlign: 'center' },
turnText: { fontSize: '18px', fontWeight: '700' },
subText: { fontSize: '12px', color: '#81b64c', marginTop: '6px' },
historyBox: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', flex: 1, minHeight: '80px' },
movesList: { fontSize: '13px', color: '#ccc', marginTop: '6px', lineHeight: '1.5', maxHeight: '110px', overflowY: 'auto' },
resetBtn: { padding: '12px', backgroundColor: '#363431', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '15px', textAlign: 'center', userSelect: 'none' },
};
