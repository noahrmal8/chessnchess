import React from 'react';
import { BOTS } from './chessAI';

const el = React.createElement;

export default function Sidebar(props) {
  const {
    mode, setMode, botId, setBotId, timeControlId, setTimeControlId,
    timeControls, roomId, playerColor, createOnlineRoom, resetGame,
    gameOverReason, turn, premove, statusMsg, setStatusMsg,
    reviewData, setReviewData, reviewIndex, setReviewIndex,
    history, isGameEnded, finishGame, startGameReview, styles
  } = props;

  const currentBot = BOTS.find((b) => b.id === botId) || BOTS[2];
  const currentReview = reviewData ? reviewData[reviewIndex] : null;

  return el('div', { style: styles.sidebar },
    el('div', { style: styles.btnGroup },
      el('div', { style: mode === 'bot' ? styles.activeBtn : styles.btn, onClick: () => { setMode('bot'); resetGame(); setStatusMsg(''); } }, 'Play Bot'),
      el('div', { style: mode === 'local' ? styles.activeBtn : styles.btn, onClick: () => { setMode('local'); resetGame(); setStatusMsg(''); } }, 'Pass & Play'),
      el('div', { style: mode === 'online' ? styles.activeBtn : styles.btn, onClick: createOnlineRoom }, 'Online 1v1')
    ),

    el('div', { style: styles.panel },
      el('div', { style: styles.label }, 'Time Control:'),
      el('select', {
        style: styles.select,
        value: timeControlId,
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
      el('div', { style: styles.label }, 'Room: ' + roomId + ' (' + (playerColor === 'w' ? 'White' : 'Black') + ')'),
      el('div', {
        style: styles.secondaryBtn,
        onClick: () => {
          navigator.clipboard?.writeText(window.location.origin + '/?room=' + roomId);
          setStatusMsg('Invite link copied!');
        }
      }, 'Copy Invite Link')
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
