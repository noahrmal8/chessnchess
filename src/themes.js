import React from 'react';

const el = React.createElement;

export const BOARD_THEMES = {
  green: { name: 'Tournament Green', dark: '#739552', light: '#ebecd0' },
  wood: { name: 'Classic Walnut', dark: '#b58863', light: '#f0d9b5' },
  blue: { name: 'Ocean Ice', dark: '#4b7399', light: '#eae9d2' },
  emerald: { name: 'Emerald Marble', dark: '#2e6f56', light: '#d8e8df' },
  purple: { name: 'Midnight Royal', dark: '#7d4a8d', light: '#e8dff5' },
  coral: { name: 'Sunset Coral', dark: '#c85a53', light: '#f6e8e5' },
  obsidian: { name: 'Obsidian Gray', dark: '#4f545c', light: '#99aab5' },
  sand: { name: 'Desert Sand', dark: '#a68966', light: '#ede0c8' },
};

export const PIECE_STYLES = {
  neo: 'Standard Neo',
  classic: 'Classic Lettered',
  geometric: 'Minimalist Shapes',
  royal: 'Royal Gold & Ruby',
};

const LABELS = { wP: '♙', wN: '♘', wB: '♗', wR: '♖', wQ: '♕', wK: '♔', bP: '♟', bN: '♞', bB: '♝', bR: '♜', bQ: '♛', bK: '♚' };
const LETTERS = { P: 'P', N: 'N', B: 'B', R: 'R', Q: 'Q', K: 'K' };

export function getCustomPieces(styleId) {
  if (styleId === 'neo') return undefined; // Uses default Neo SVG set

  const pieces = {};
  Object.keys(LABELS).forEach((code) => {
    const isWhite = code[0] === 'w';
    const type = code[1];

    pieces[code] = () => {
      if (styleId === 'classic') {
        return el('div', {
          style: {
            width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '38px', fontFamily: 'Georgia, serif', fontWeight: 'bold',
            color: isWhite ? '#ffffff' : '#181818',
            textShadow: isWhite ? '0 2px 4px rgba(0,0,0,0.85)' : '0 1px 2px rgba(255,255,255,0.4)',
            userSelect: 'none'
          }
        }, LABELS[code]);
      }

      if (styleId === 'geometric') {
        const radius = type === 'P' ? '50%' : type === 'R' ? '4px' : type === 'K' ? '14px' : '28%';
        return el('div', {
          style: {
            width: '74%', height: '74%', margin: '13%', borderRadius: radius,
            backgroundColor: isWhite ? '#f8f9fa' : '#212529',
            border: isWhite ? '3px solid #212529' : '3px solid #adb5bd',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: isWhite ? '#212529' : '#f8f9fa', fontWeight: '900', fontSize: '18px',
            boxShadow: '0 3px 6px rgba(0,0,0,0.4)', userSelect: 'none'
          }
        }, LETTERS[type]);
      }

      // Royal Gold & Ruby
      return el('div', {
        style: {
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '38px',
          color: isWhite ? '#ffd166' : '#ef476f',
          textShadow: '0 2px 5px rgba(0,0,0,0.9)',
          userSelect: 'none'
        }
      }, LABELS[code]);
    };
  });
  return pieces;
}
