import React from 'react';
import { BOTS } from './chessAI';

const el = React.createElement;

export default function Sidebar(props) {
  const {
    mode, setMode, botId, setBotId, timeControlId, setTimeControlId,
    timeControls, roomId, playerColor, opponentName, searchingQueue,
    queueCount, queueColor, setQueueColor,
    findRandomMatch, cancelQueue, createOnlineRoom, resetGame,
    gameOverReason, turn, premove, statusMsg, setStatusMsg,
    reviewData, setReviewData, reviewIndex, setReviewIndex,
    gameChat, chatInput, setChatInput, sendGameChat, myDisplayName,
    history, isGameEnded, finishGame, startGameReview, styles
  } = props;

  const currentBot = BOTS.find((b) => b.id === botId) || BOTS[2];
  const currentReview = reviewData ? reviewData[reviewIndex] : null;

  return el('div', { style: styles.sidebar },
    el('div', { style: styles.btnGroup },
      el('div', { style: mode === 'bot' ? styles.activeBtn : styles.btn, onClick: () => { setMode('bot'); resetGame(); setStatusMsg(''); } }, 'Play Bot'),
      el('div', { style: mode === 'local' ? styles.activeBtn : styles.btn, onClick: () => { setMode('local'); resetGame(); setStatusMsg(''); } }, 'Pass & Play'),
      el('div', { style: mode === 'online' ? styles.activeBtn : styles.btn, onClick: () => { setMode('online'); setStatusMsg(''); } }, 'Online')
    ),

    el('div', { style: styles.panel },
      el('div', { style: styles.label }, 'Time Control:'),
      el('select', {
        style: styles.select,
        value: timeControlId,
        disabled: searchingQueue,
        onChange: (e) => { setTimeControlId(e.target.value); resetGame(e.target.value); }
      }, timeControls.map((tc) => el('option', { key: tc.id, value: tc.id }, tc.label)))
    ),

    mode === 'bot' && el('div', { style: styles.panel },
      el('div', { style: styles.label }, 'Choose Bot:'),
      el('select', {
        style: styles.select,
        value: botId,
        onChange: (e) => { setBotId(e.target.value); resetGame(); }
      }, BOTS.map((b) => el('option', { key: b.id, value: b.id }, b.name + ' (' + b.elo + ' ELO)'))),
      el('div', { style: styles.botDesc }, currentBot.desc)
    ),

    mode === 'online' && el('div', { style: styles.panel },
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        el('span', { style: styles.label }, 'Queue Color:'),
        el('span', { style: styles.queueBadge }, queueCount + ' in queue')
      ),
      el('div', { style: styles.btnGroup },
        el('div', { style: queueColor === 'w' ? styles.activeBtn : styles.btn, onClick: () => !searchingQueue && setQueueColor('w') }, 'White'),
        el('div', { style: queueColor === 'random' ? styles.activeBtn : styles.btn, onClick: () => !searchingQueue && setQueueColor('random') }, 'Random'),
        el('div', { style: queueColor === 'b' ? styles.activeBtn : styles.btn, onClick: () => !searchingQueue && setQueueColor('b') }, 'Black')
      ),
      searchingQueue
        ? el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' } },
            el('div', { style: styles.subText }, 'Queuing (' + timeControlId + ' • ' + queueColor.toUpperCase() + ')...'),
            el('div', { style: styles.resignBtn, onClick: cancelQueue }, 'Leave Queue')
          )
        : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' } },
            el('div', { style: styles.activeBtn, onClick: findRandomMatch }, 'Queue Match'),
            el('div', { style: styles.secondaryBtn, onClick: createOnlineRoom }, 'Friend Invite Link'),
            roomId && el('div', { style: styles.label }, 'Room: ' + roomId + ' • vs ' + opponentName)
          )
    ),

    el('div', { style: styles.statusBox },
      el('div', { style: styles.turnText }, gameOverReason || ((turn === 'w' ? 'White' : 'Black') + ' to move')),
      premove && el('div', { style: styles.premoveTag }, 'Premove queued (click board to cancel)'),
      statusMsg && el('div', { style: styles.subText }, statusMsg)
    ),

    currentReview
      ? el('div', { style: styles.reviewBox },
          el('div', { style: styles.reviewHeader },
            el('strong', null, 'Move ' + currentReview.moveNum + ' (' + currentReview.side + '): ' + currentReview.san),
            el('span', { style: { color: currentReview.color, fontWeight: '800' } }, currentReview.label)
          ),
          el('div', { style: styles.label }, 'Eval: ' + currentReview.evalScore),
          el('div', { style: styles.reviewNav },
            el('div', { style: styles.smallBtn, onClick: () => setReviewIndex(Math.max(0, reviewIndex - 1)) }, 'Prev'),
            el('div', { style: styles.smallBtn, onClick: () => setReviewIndex(Math.min(reviewData.length - 1, reviewIndex + 1)) }, 'Next'),
            el('div', { style: styles.smallBtn, onClick: () => setReviewData(null) }, 'Exit')
          )
        )
      : el('div', { style: styles.historyBox },
          el('div', { style: styles.label }, 'Moves (' + history.length + ')'),
          el('div', { style: styles.movesList }, history.join(', ') || 'Drag or click a piece to start...')
        ),

    // Live Match Chat Box
    mode === 'online' && roomId && el('div', { style: styles.panel },
      el('div', { style: styles.label }, 'Match Chat:'),
      el('div', { style: styles.chatScroll },
        gameChat.length === 0
          ? el('div', { style: styles.label }, 'Say hello to ' + opponentName + '!')
          : gameChat.map((m) =>
              el('div', { key: m.id, style: { fontSize: '12px', marginBottom: '4px' } },
                el('strong', { style: { color: m.sender === myDisplayName ? '#81b64c' : '#5c9ce6' } }, m.sender + ': '),
                m.text
              )
            )
      ),
      el('div', { style: { display: 'flex', gap: '4px' } },
        el('input', {
          style: { ...styles.input, flex: 1, padding: '6px 8px' },
          placeholder: 'Type message...',
          value: chatInput,
          onChange: (e) => setChatInput(e.target.value),
          onKeyDown: (e) => e.key === 'Enter' && sendGameChat()
        }),
        el('div', { style: styles.smallBlue, onClick: sendGameChat }, 'Send')
      )
    ),

    el('div', { style: styles.actionRow },
      !isGameEnded && history.length > 0 && el('div', {
        style: styles.resignBtn,
        onClick: () => finishGame(mode === 'online' && playerColor === 'b' ? 'w' : 'b', 'You resigned.')
      }, 'Resign'),
      history.length > 0 && !reviewData && el('div', {
        style: styles.reviewBtn,
        onClick: startGameReview
      }, 'Free Review'),
      el('div', { style: styles.resetBtn, onClick: () => resetGame() }, 'New Game')
    )
  );
}
