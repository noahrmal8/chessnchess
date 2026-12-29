import React, { useState, useEffect, useRef } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { createClient } from '@supabase/supabase-js';
import { BOTS, getBestBotMove, calculateNewElo, analyzeGameHistory } from './chessAI';
import { BOARD_THEMES, PIECE_STYLES, getCustomPieces } from './themes';
import Sidebar from './Sidebar';

// PASTE YOUR SUPABASE URL AND ANON KEY BELOW:
const SUPABASE_URL = 'https://jclrfvpayjtpgoklurhh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_u0LA_iIOtzJy1UayaHc2og_FoOYnSWj';
const supabase = !SUPABASE_KEY.startsWith('PASTE_') ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const TIME_CONTROLS = [
  { id: '1+0', label: '1 min (Bullet)', base: 60, inc: 0 },
  { id: '3+2', label: '3 | 2 (Blitz)', base: 180, inc: 2 },
  { id: '5+0', label: '5 min (Blitz)', base: 300, inc: 0 },
  { id: '10+0', label: '10 min (Rapid)', base: 600, inc: 0 },
  { id: 'unlimited', label: 'Unlimited', base: 0, inc: 0 },
];

const el = React.createElement;

function getSafeInitialElo() {
  const saved = Number(localStorage.getItem('chessnchess_elo'));
  if (!Number.isFinite(saved) || saved < 100 || saved > 3500) {
    localStorage.setItem('chessnchess_elo', '1200');
    return 1200;
  }
  return Math.round(saved);
}

export default function App() {
  const [game, setGame] = useState(() => new Chess());
  const [mode, setMode] = useState('bot');
  const [botId, setBotId] = useState('club');
  const [roomId, setRoomId] = useState('');
  const [playerColor, setPlayerColor] = useState('w');
  const [opponentName, setOpponentName] = useState('Opponent');
  const [searchingQueue, setSearchingQueue] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [queueColor, setQueueColor] = useState('random');
  const [statusMsg, setStatusMsg] = useState('');

  // Accounts, Friends & Notifications Inbox
  const [user, setUser] = useState(() => localStorage.getItem('chessnchess_user') || '');
  const [authInputUser, setAuthInputUser] = useState('');
  const [authInputPass, setAuthInputPass] = useState('');
  const [activeDrawer, setActiveDrawer] = useState('none'); // 'none' | 'account' | 'inbox' | 'settings'
  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [friendInput, setFriendInput] = useState('');

  // ELO & Game State
  const [elo, setElo] = useState(getSafeInitialElo);
  const [eloChange, setEloChange] = useState(null);
  const [gameOverReason, setGameOverReason] = useState('');

  // Timers
  const [timeControlId, setTimeControlId] = useState('10+0');
  const [whiteTime, setWhiteTime] = useState(600);
  const [blackTime, setBlackTime] = useState(600);
  const [clockRunning, setClockRunning] = useState(false);

  // Premoves & Settings
  const [premove, setPremove] = useState(null);
  const [selectedSq, setSelectedSq] = useState(null);
  const [boardTheme, setBoardTheme] = useState('green');
  const [pieceStyle, setPieceStyle] = useState('neo');
  const [showHints, setShowHints] = useState(true);
  const [flipped, setFlipped] = useState(false);

  const [reviewData, setReviewData] = useState(null);
  const [reviewIndex, setReviewIndex] = useState(0);

  const gameRef = useRef(game);
  gameRef.current = game;
  const isGameEnded = game.isGameOver() || Boolean(gameOverReason);
  const myDisplayName = user || 'Guest';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const tcParam = params.get('tc');
    if (tcParam && TIME_CONTROLS.some((t) => t.id === tcParam)) {
      const tc = TIME_CONTROLS.find((t) => t.id === tcParam);
      setTimeControlId(tc.id);
      setWhiteTime(tc.base);
      setBlackTime(tc.base);
    }
    if (roomParam && supabase) joinOnlineRoom(roomParam, 'b');
    if (user && supabase) loadAccountData(user);
  }, []);

  // Live Queue Counter Poll
  useEffect(() => {
    if (!supabase) return;
    const fetchQueueCount = async () => {
      const { count } = await supabase.from('games').select('*', { count: 'exact', head: true }).eq('status', 'waiting');
      setQueueCount(count || 0);
    };
    fetchQueueCount();
    const timer = setInterval(fetchQueueCount, 4000);
    return () => clearInterval(timer);
  }, []);

  // Live Friend Request Notifications Listener
  useEffect(() => {
    if (!user || !supabase) return;
    const channel = supabase
      .channel('friends-' + user)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => {
        loadAccountData(user);
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [user]);

  async function loadAccountData(username) {
    if (!supabase) return;
    const { data: prof } = await supabase.from('profiles').select('*').eq('username', username).single();
    if (prof && prof.elo) {
      setElo(prof.elo);
      localStorage.setItem('chessnchess_elo', String(prof.elo));
    }

    const { data: allRows } = await supabase
      .from('friends')
      .select('*')
      .or('user_name.eq.' + username + ',friend_name.eq.' + username);

    if (allRows) {
      const acceptedList = [];
      const incoming = [];
      const outgoing = [];
      allRows.forEach((r) => {
        if (r.status === 'accepted') {
          acceptedList.push(r.user_name === username ? r.friend_name : r.user_name);
        } else if (r.friend_name === username && r.status === 'pending') {
          incoming.push(r);
        } else if (r.user_name === username && r.status === 'pending') {
          outgoing.push(r);
        }
      });
      setFriends(acceptedList);
      setIncomingRequests(incoming);
      setOutgoingRequests(outgoing);
    }
  }

  async function handleAuth(isSignUp) {
    if (!supabase) return alert('Add your Supabase key first!');
    const cleanUser = authInputUser.trim();
    if (!cleanUser || !authInputPass) return alert('Enter a username and password.');

    if (isSignUp) {
      const { error } = await supabase.from('profiles').insert([{ username: cleanUser, password: authInputPass, elo }]);
      if (error) return alert('Username already taken!');
    } else {
      const { data } = await supabase.from('profiles').select('*').eq('username', cleanUser).eq('password', authInputPass).single();
      if (!data) return alert('Invalid username or password.');
      setElo(data.elo);
      localStorage.setItem('chessnchess_elo', String(data.elo));
    }

    setUser(cleanUser);
    localStorage.setItem('chessnchess_user', cleanUser);
    await loadAccountData(cleanUser);
    setActiveDrawer('none');
    setStatusMsg('Logged in as ' + cleanUser);
  }

  function logout() {
    setUser('');
    setFriends([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    localStorage.removeItem('chessnchess_user');
    setActiveDrawer('none');
  }

  async function sendFriendRequest() {
    if (!user || !supabase) return alert('Sign in first to send friend requests!');
    const target = friendInput.trim();
    if (!target || target === user) return;
    if (friends.includes(target)) return alert('Already friends with ' + target + '!');

    const { data: exists } = await supabase.from('profiles').select('username').eq('username', target).single();
    if (!exists) return alert('Player "' + target + '" does not exist!');

    await supabase.from('friends').insert([{ user_name: user, friend_name: target, status: 'pending' }]);
    setFriendInput('');
    loadAccountData(user);
    setStatusMsg('Friend request sent to ' + target + '!');
  }

  async function respondToRequest(reqId, accept) {
    if (!supabase) return;
    if (accept) {
      await supabase.from('friends').update({ status: 'accepted' }).eq('id', reqId);
    } else {
      await supabase.from('friends').delete().eq('id', reqId);
    }
    loadAccountData(user);
  }

  // Online Realtime Sync
  useEffect(() => {
    if (mode !== 'online' || !roomId || !supabase) return;
    const channel = supabase
      .channel('room-' + roomId)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: 'id=eq.' + roomId }, (p) => {
        if (p.new.status === 'active' && searchingQueue) {
          setSearchingQueue(false);
          const opp = playerColor === 'w' ? p.new.black_name : p.new.white_name;
          setOpponentName(opp || 'Opponent');
          setStatusMsg('Matched vs ' + (opp || 'Opponent') + ' (' + (playerColor === 'w' ? 'White' : 'Black') + ')!');
        }

        const synced = new Chess();
        synced.load(p.new.fen);
        setGame(synced);

        if (synced.fen() === new Chess().fen()) {
          const tc = TIME_CONTROLS.find((t) => t.id === timeControlId) || TIME_CONTROLS[3];
          setGameOverReason('');
          setEloChange(null);
          setWhiteTime(tc.base);
          setBlackTime(tc.base);
          setClockRunning(false);
          return;
        }

        setClockRunning(true);
        const tc = TIME_CONTROLS.find((t) => t.id === timeControlId);
        if (tc && tc.inc > 0) {
          if (synced.turn() === 'b') setWhiteTime((t) => t + tc.inc);
          else setBlackTime((t) => t + tc.inc);
        }

        if (synced.isGameOver()) handleNaturalGameOver(synced);
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [mode, roomId, timeControlId, searchingQueue, playerColor]);

  // Countdown Clocks
  useEffect(() => {
    if (timeControlId === 'unlimited' || isGameEnded || !clockRunning) return;
    const interval = setInterval(() => {
      if (gameRef.current.turn() === 'w') {
        setWhiteTime((t) => {
          if (t <= 1) { finishGame('b', 'White ran out of time! Black wins.'); return 0; }
          return t - 1;
        });
      } else {
        setBlackTime((t) => {if (t <= 1) { finishGame('w', 'Black ran out of time! White wins.'); return 0; }
return t - 1;
});
}
}, 1000);
return () => clearInterval(interval);
}, [timeControlId, isGameEnded, clockRunning]);
useEffect(() => {
if (!premove || isGameEnded) return;
const myTurn = mode === 'bot' ? 'w' : mode === 'online' ? playerColor : null;
if (myTurn && game.turn() === myTurn) {
const queued = premove;
setPremove(null);
attemptMove(queued.from, queued.to);
}
}, [game, premove, mode, playerColor, isGameEnded]);
useEffect(() => {
if (mode === 'bot' && game.turn() === 'b' && !isGameEnded) {
const timer = setTimeout(() => {
const copy = new Chess();
if (game.pgn()) copy.loadPgn(game.pgn());
else copy.load(game.fen());
const move = getBestBotMove(copy, botId);
if (move) {
copy.move(move);
const tc = TIME_CONTROLS.find((t) => t.id === timeControlId);
if (tc && tc.inc > 0) setBlackTime((t) => t + tc.inc);
setGame(copy);
if (copy.isGameOver()) handleNaturalGameOver(copy);
}
}, 300);
return () => clearTimeout(timer);
}
}, [game, mode, botId, isGameEnded, timeControlId]);
function handleNaturalGameOver(currentChess) {
if (currentChess.isCheckmate()) {
const winner = currentChess.turn() === 'w' ? 'b' : 'w';
const mySide = mode === 'bot' ? 'w' : playerColor;
const text = mode === 'local'
? 'Checkmate! ' + (winner === 'w' ? 'White' : 'Black') + ' wins.'
: winner === mySide ? 'Checkmate! You won!' : 'Checkmate! You lost.';
finishGame(winner, text);
} else {
finishGame('draw', 'Game ended in a draw.');
}
}
async function finishGame(winner, reasonText) {
if (gameOverReason) return;
setGameOverReason(reasonText);
setClockRunning(false);
setPremove(null);
if (mode === 'local') return;
const mySide = mode === 'bot' ? 'w' : playerColor;
const score = winner === 'draw' ? 0.5 : winner === mySide ? 1 : 0;
const botObj = BOTS.find((b) => b.id === botId) || BOTS[2];
const oppElo = mode === 'bot' ? Number(botObj.elo) : 1200;
const currentSafeElo = getSafeInitialElo();
const rawUpdated = calculateNewElo(currentSafeElo, oppElo, score);
const clampedElo = Math.max(100, Math.min(3500, Number.isFinite(rawUpdated) ? rawUpdated : currentSafeElo));
setEloChange(clampedElo - currentSafeElo);
setElo(clampedElo);
localStorage.setItem('chessnchess_elo', String(clampedElo));
if (user && supabase) {
await supabase.from('profiles').update({ elo: clampedElo }).eq('username', user);
}
}
async function findRandomMatch() {
if (!supabase) return alert('Add your Supabase key first!');
setSearchingQueue(true);
setStatusMsg('Entering queue...');
const { data: waitingRooms } = await supabase
.from('games')
.select('*')
.eq('status', 'waiting')
.eq('tc', timeControlId);
// Find a compatible room based on color preferences
const compatible = (waitingRooms || []).find((r) => {
const hostPref = r.preferred_color || 'random';
if (queueColor === 'w' && hostPref === 'w') return false;
if (queueColor === 'b' && hostPref === 'b') return false;
return true;
});
if (compatible) {
const hostPref = compatible.preferred_color || 'random';
let myAssignedColor = 'b';
if (queueColor === 'w') myAssignedColor = 'w';
else if (queueColor === 'b') myAssignedColor = 'b';
else if (hostPref === 'w') myAssignedColor = 'b';
else if (hostPref === 'b') myAssignedColor = 'w';
else myAssignedColor = Math.random() < 0.5 ? 'w' : 'b';
const hostName = compatible.white_name || compatible.black_name || 'Opponent';
const updatePayload = {
status: 'active',
white_name: myAssignedColor === 'w' ? myDisplayName : hostName,
black_name: myAssignedColor === 'b' ? myDisplayName : hostName,
};
await supabase.from('games').update(updatePayload).eq('id', compatible.id);
setRoomId(compatible.id);
setPlayerColor(myAssignedColor);
setOpponentName(hostName);
setSearchingQueue(false);
resetGame();
setStatusMsg('Matched vs ' + hostName + '! You are ' + (myAssignedColor === 'w' ? 'White' : 'Black') + '.');
} else {
const newId = 'Q-' + Math.random().toString(36).substring(2, 7).toUpperCase();
const fresh = new Chess();
const chosenSide = queueColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : queueColor;
await supabase.from('games').insert([{
id: newId,
fen: fresh.fen(),
turn: 'w',
status: 'waiting',
preferred_color: chosenSide,
white_name: chosenSide === 'w' ? myDisplayName : '',
black_name: chosenSide === 'b' ? myDisplayName : '',
tc: timeControlId
}]);
setRoomId(newId);
setPlayerColor(chosenSide);
resetGame();
}
}
async function cancelQueue() {
setSearchingQueue(false);
setStatusMsg('');
if (roomId && supabase) {
await supabase.from('games').delete().eq('id', roomId);
setRoomId('');
}
}
async function attemptMove(sourceSquare, targetSquare) {
if (isGameEnded) return false;
try {
const copy = new Chess();
if (game.pgn()) copy.loadPgn(game.pgn());
else copy.load(game.fen());
const movingSide = copy.turn();
const move = copy.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
if (!move) return false;
setClockRunning(true);
const tc = TIME_CONTROLS.find((t) => t.id === timeControlId);
if (tc && tc.inc > 0) {
if (movingSide === 'w') setWhiteTime((t) => t + tc.inc);
else setBlackTime((t) => t + tc.inc);
}
setGame(copy);
setSelectedSq(null);
if (copy.isGameOver()) handleNaturalGameOver(copy);
if (mode === 'online' && roomId && supabase) {
await supabase.from('games').update({ fen: copy.fen(), turn: copy.turn() }).eq('id', roomId);
}
return true;
} catch { return false; }
}
function onDrop({ sourceSquare, targetSquare }) {
if (!targetSquare || sourceSquare === targetSquare || isGameEnded || reviewData) return false;
const myTurn = mode === 'bot' ? 'w' : mode === 'online' ? playerColor : game.turn();
if (mode !== 'local' && game.turn() !== myTurn) {
setPremove({ from: sourceSquare, to: targetSquare });
return false;
}
setPremove(null);
attemptMove(sourceSquare, targetSquare);
return true;
}
function onSquareClick({ square }) {
if (isGameEnded || reviewData) return;
if (premove) { setPremove(null); return; }
const myTurn = mode === 'bot' ? 'w' : mode === 'online' ? playerColor : game.turn();
if (mode !== 'local' && game.turn() !== myTurn) return;
if (selectedSq) {
const moved = attemptMove(selectedSq, square);
if (moved) return;
}
const piece = game.get(square);
if (piece && piece.color === game.turn()) setSelectedSq(square);
else setSelectedSq(null);
}
function resetGame(newTcId = timeControlId) {
const fresh = new Chess();
const tc = TIME_CONTROLS.find((t) => t.id === newTcId) || TIME_CONTROLS[3];
setGame(fresh);
setGameOverReason('');
setEloChange(null);
setPremove(null);
setSelectedSq(null);
setReviewData(null);
setWhiteTime(tc.base);
setBlackTime(tc.base);
setClockRunning(false);
if (mode === 'online' && roomId && supabase && !searchingQueue) {
supabase.from('games').update({ fen: fresh.fen(), turn: 'w' }).eq('id', roomId);
}
}
async function createOnlineRoom() {
if (!supabase) return alert('Add your Supabase key first!');
const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
const fresh = new Chess();
await supabase.from('games').insert([{ id: newId, fen: fresh.fen(), turn: 'w', status: 'active', white_name: myDisplayName, tc: timeControlId }]);
setRoomId(newId);
setPlayerColor('w');
setOpponentName('Friend');
setMode('online');
resetGame();
const shareUrl = window.location.origin + '/?room=' + newId + '&tc=' + encodeURIComponent(timeControlId);
navigator.clipboard?.writeText(shareUrl);
setStatusMsg('Invite link copied! Share with your friend.');
}
async function joinOnlineRoom(idToJoin, assignedColor = 'b') {
if (!supabase) return;
const cleanId = idToJoin.trim().toUpperCase();
const { data } = await supabase.from('games').select('*').eq('id', cleanId).single();
if (!data) return alert('Room not found!');
await supabase.from('games').update({ black_name: myDisplayName }).eq('id', cleanId);
setRoomId(cleanId);
setPlayerColor(assignedColor);
setOpponentName(data.white_name || 'Friend');
setMode('online');
setGame(new Chess(data.fen));
if (data.fen !== new Chess().fen()) setClockRunning(true);
setStatusMsg('Joined room vs ' + (data.white_name || 'Friend'));
}
function startGameReview() {
if (game.history().length === 0) return;
const report = analyzeGameHistory(game.pgn());
setReviewData(report);
setReviewIndex(report.length - 1);
}
function formatClock(secs) {
if (timeControlId === 'unlimited') return '∞';
const m = Math.floor(secs / 60);
const s = secs % 60;
return m + ':' + (s < 10 ? '0' : '') + s;
}
const customSquares = {};
if (premove) {
customSquares[premove.from] = { backgroundColor: 'rgba(224, 82, 82, 0.55)' };
customSquares[premove.to] = { backgroundColor: 'rgba(224, 82, 82, 0.55)' };
}
if (showHints && selectedSq && !reviewData) {
customSquares[selectedSq] = { backgroundColor: 'rgba(255, 255, 0, 0.35)' };
game.moves({ square: selectedSq, verbose: true }).forEach((m) => {
customSquares[m.to] = { background: 'radial-gradient(circle, rgba(0,0,0,.25) 25%, transparent 25%)' };
});
}
const theme = BOARD_THEMES[boardTheme];
const orientation = flipped ? 'black' : mode === 'online' && playerColor === 'b' ? 'black' : 'white';
const activeFen = reviewData && reviewData[reviewIndex] ? reviewData[reviewIndex].fen : game.fen();
const currentBot = BOTS.find((b) => b.id === botId) || BOTS[2];
const customPieces = getCustomPieces(pieceStyle);
const oppLabel = mode === 'bot' ? currentBot.name + ' (' + currentBot.elo + ')' : opponentName;
const topName = orientation === 'white' ? oppLabel : myDisplayName + ' (' + elo + ')';
const bottomName = orientation === 'white' ? myDisplayName + ' (' + elo + ')' : oppLabel;
const unreadCount = incomingRequests.length;
return el('div', { style: styles.page },
el('div', { style: styles.header },
el('div', { style: styles.logo }, 'ChessNChess ', el('span', { style: styles.badge }, '100% Free • Open Queue')),
el('div', { style: styles.headerRight },
el('div', { style: styles.eloPill }, 'Rating: ', el('strong', null, elo),
eloChange !== null && el('span', { style: { color: eloChange >= 0 ? '#81b64c' : '#e05252', marginLeft: '6px' } }, '(' + (eloChange >= 0 ? '+' + eloChange : eloChange) + ')')
),
el('div', {
style: activeDrawer === 'inbox' ? styles.activeBtn : styles.iconBtn,
onClick: () => setActiveDrawer(activeDrawer === 'inbox' ? 'none' : 'inbox')
}, 'Inbox' + (unreadCount > 0 ? ' (' + unreadCount + ')' : '')),
el('div', {
style: activeDrawer === 'account' ? styles.activeBtn : styles.iconBtn,
onClick: () => setActiveDrawer(activeDrawer === 'account' ? 'none' : 'account')
}, user ? user : 'Sign In'),
el('div', {
style: activeDrawer === 'settings' ? styles.activeBtn : styles.iconBtn,
onClick: () => setActiveDrawer(activeDrawer === 'settings' ? 'none' : 'settings')
}, 'Settings')
)
),
// Notifications & Friend Requests Inbox Tab
activeDrawer === 'inbox' && el('div', { style: styles.settingsBar },
!user
? el('div', { style: styles.label }, 'Sign in to receive friend requests and notifications!')
: el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '650px' } },
el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
el('strong', null, 'Notifications & Friend Requests:'),
el('input', { style: styles.input, placeholder: 'Send request to username...', value: friendInput, onChange: (e) => setFriendInput(e.target.value) }),
el('div', { style: styles.activeBtn, onClick: sendFriendRequest }, 'Send Request')
),
incomingRequests.length === 0
? el('div', { style: styles.label }, 'No new friend requests. Sent pending: ' + (outgoingRequests.map((r) => r.friend_name).join(', ') || 'None'))
: incomingRequests.map((req) =>
el('div', { key: req.id, style: styles.notifRow },
el('span', null, 'Friend request from ', el('strong', null, req.user_name)),
el('div', { style: { display: 'flex', gap: '6px' } },
el('div', { style: styles.activeBtn, onClick: () => respondToRequest(req.id, true) }, 'Accept'),
el('div', { style: styles.resignBtn, onClick: () => respondToRequest(req.id, false) }, 'Decline')
)
)
),
el('div', { style: styles.label }, 'Friends List (' + friends.length + '): ' + (friends.join(', ') || 'No friends added yet'))
)
),
// Account Drawer
activeDrawer === 'account' && el('div', { style: styles.settingsBar },
!user
? el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' } },
el('input', { style: styles.input, placeholder: 'Username', value: authInputUser, onChange: (e) => setAuthInputUser(e.target.value) }),
el('input', { style: styles.input, type: 'password', placeholder: 'Password', value: authInputPass, onChange: (e) => setAuthInputPass(e.target.value) }),
el('div', { style: styles.activeBtn, onClick: () => handleAuth(false) }, 'Log In'),
el('div', { style: styles.secondaryBtn, onClick: () => handleAuth(true) }, 'Create Account')
)
: el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' } },
el('span', null, 'Signed in as ', el('strong', null, user), ' • ELO: ', el('strong', null, elo)),
el('div', { style: styles.secondaryBtn, onClick: createOnlineRoom }, 'Copy Friend Challenge Link'),
el('div', { style: styles.resignBtn, onClick: logout }, 'Log Out')
)
),
// Board & Piece Settings Drawer
activeDrawer === 'settings' && el('div', { style: styles.settingsBar },
el('div', { style: styles.settingItem }, el('span', null, 'Board:'),
el('select', { style: styles.select, value: boardTheme, onChange: (e) => setBoardTheme(e.target.value) },
Object.entries(BOARD_THEMES).map(([k, v]) => el('option', { key: k, value: k }, v.name))
)
),
el('div', { style: styles.settingItem }, el('span', null, 'Pieces:'),
el('select', { style: styles.select, value: pieceStyle, onChange: (e) => setPieceStyle(e.target.value) },
Object.entries(PIECE_STYLES).map(([k, label]) => el('option', { key: k, value: k }, label))
)
),
el('label', { style: styles.settingItem },
el('input', { type: 'checkbox', checked: showHints, onChange: (e) => setShowHints(e.target.checked) }), ' Move Hints'
),
el('div', { style: styles.smallBtn, onClick: () => setFlipped(!flipped) }, 'Flip Board')
),
el('div', { style: styles.main },
el('div', { style: styles.boardColumn },
el('div', { style: styles.playerBar }, el('span', null, topName), el('span', { style: styles.clock }, formatClock(orientation === 'white' ? blackTime : whiteTime))),
el('div', { className: 'board-wrap', style: styles.boardCard },
el(Chessboard, {
options: {
position: activeFen, onPieceDrop: onDrop, onSquareClick: onSquareClick,
boardOrientation: orientation, darkSquareStyle: { backgroundColor: theme.dark },
lightSquareStyle: { backgroundColor: theme.light }, squareStyles: customSquares,
pieces: customPieces
}
})
),
el('div', { style: styles.playerBar }, el('span', null, bottomName), el('span', { style: styles.clock }, formatClock(orientation === 'white' ? whiteTime : blackTime)))
),
el(Sidebar, {
mode, setMode, botId, setBotId, timeControlId, setTimeControlId, timeControls: TIME_CONTROLS,
roomId, playerColor, opponentName, searchingQueue, queueCount, queueColor, setQueueColor,
findRandomMatch, cancelQueue, createOnlineRoom, resetGame, gameOverReason, turn: game.turn(),
premove, statusMsg, setStatusMsg, reviewData, setReviewData, reviewIndex, setReviewIndex,
history: game.history(), isGameEnded, finishGame, startGameReview, styles
})
)
);
}
const styles = {
page: { minHeight: '100vh', backgroundColor: '#161512', color: '#f1f1f1' },
header: { padding: '14px 28px', backgroundColor: '#211f1c', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' },
logo: { fontSize: '21px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' },
badge: { fontSize: '11px', backgroundColor: '#629924', color: '#fff', padding: '3px 9px', borderRadius: '20px', fontWeight: '600' },
queueBadge: { fontSize: '11px', backgroundColor: '#2d6da3', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontWeight: '700' },
headerRight: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
eloPill: { backgroundColor: '#2c2a27', padding: '7px 14px', borderRadius: '20px', fontSize: '14px', border: '1px solid #3e3b37' },
iconBtn: { backgroundColor: '#363431', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', userSelect: 'none' },
settingsBar: { backgroundColor: '#262421', padding: '14px 28px', borderBottom: '1px solid #333', display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'center' },
notifRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e1c1a', padding: '8px 12px', borderRadius: '8px', fontSize: '13px' },
settingItem: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' },
input: { padding: '7px 10px', borderRadius: '6px', backgroundColor: '#363431', color: '#fff', border: '1px solid #555', fontSize: '13px' },
main: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '28px', padding: '24px 16px', maxWidth: '1040px', margin: '0 auto' },
boardColumn: { display: 'flex', flexDirection: 'column', gap: '8px', width: '480px', maxWidth: '94vw' },
playerBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#262421', padding: '8px 14px', borderRadius: '6px', fontSize: '14px', fontWeight: '600' },
clock: { backgroundColor: '#161512', padding: '4px 10px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '16px', fontWeight: '700' },
boardCard: { width: '100%', borderRadius: '6px', overflow: 'hidden', boxShadow: '0 10px 28px rgba(0,0,0,0.5)' },
sidebar: { width: '330px', maxWidth: '94vw', backgroundColor: '#262421', padding: '20px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '14px' },
btnGroup: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' },
btn: { padding: '10px 6px', backgroundColor: '#363431', color: '#ddd', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
activeBtn: { padding: '10px 12px', backgroundColor: '#629924', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
panel: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '6px' },
label: { fontSize: '12px', color: '#aaa' },
botDesc: { fontSize: '12px', color: '#81b64c', fontStyle: 'italic' },
select: { padding: '8px', borderRadius: '6px', backgroundColor: '#363431', color: '#fff', border: '1px solid #444' },
secondaryBtn: { padding: '8px 12px', backgroundColor: '#3692e7', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', textAlign: 'center', fontSize: '13px', userSelect: 'none' },
statusBox: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', textAlign: 'center' },
turnText: { fontSize: '16px', fontWeight: '700' },
premoveTag: { fontSize: '12px', color: '#e05252', marginTop: '4px', fontWeight: '600' },
subText: { fontSize: '12px', color: '#81b64c', marginTop: '4px' },
historyBox: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', flex: 1, minHeight: '75px' },
movesList: { fontSize: '13px', color: '#ccc', marginTop: '6px', lineHeight: '1.5', maxHeight: '100px', overflowY: 'auto' },
reviewBox: { backgroundColor: '#1e1c1a', padding: '12px', borderRadius: '8px', border: '1px solid #3692e7', display: 'flex', flexDirection: 'column', gap: '8px' },
reviewHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '13px' },
reviewNav: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' },
smallBtn: { padding: '6px 10px', backgroundColor: '#363431', borderRadius: '6px', cursor: 'pointer', textAlign: 'center', fontSize: '12px', fontWeight: '600', userSelect: 'none' },
actionRow: { display: 'flex', gap: '8px' },
resignBtn: { flex: 1, padding: '10px 12px', backgroundColor: '#8c3232', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
reviewBtn: { flex: 1, padding: '11px', backgroundColor: '#2d6da3', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
resetBtn: { flex: 1, padding: '11px', backgroundColor: '#363431', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', textAlign: 'center', userSelect: 'none' },
};