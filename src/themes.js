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

export const PIECE_THEMES = {
  neo: { name: 'Standard Neo', wFill: '#ffffff', wStroke: '#1a1a1a', bFill: '#222222', bStroke: '#000000' },
  ivory: { name: 'Ivory & Ebony', wFill: '#fdf5e6', wStroke: '#3b2f2f', bFill: '#2b1d1d', bStroke: '#d4af37' },
  royal: { name: 'Royal Gold & Crimson', wFill: '#ffd166', wStroke: '#4a2c00', bFill: '#9b1b30', bStroke: '#ffd166' },
  cyber: { name: 'Neon Cyan & Violet', wFill: '#4cc9f0', wStroke: '#03045e', bFill: '#7209b7', bStroke: '#f72585' },
  jade: { name: 'Jade & Obsidian', wFill: '#80ed99', wStroke: '#1b4332', bFill: '#1f2421', bStroke: '#52b788' },
  sketch: { name: 'High-Contrast Outline', wFill: '#ffffff', wStroke: '#000000', bFill: '#4a4e69', bStroke: '#ffffff' },
};

const ALL_CODES = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];

function renderVectorSvg(code, themeObj) {
  const isWhite = code[0] === 'w';
  const type = code[1];
  const fill = isWhite ? themeObj.wFill : themeObj.bFill;
  const stroke = isWhite ? themeObj.wStroke : themeObj.bStroke;
  const accent = isWhite ? themeObj.wStroke : (themeObj.bStroke === '#000000' ? '#ffffff' : themeObj.bStroke);

  const common = { fill, stroke, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const shapes = [];

  if (type === 'P') {
    shapes.push(
      el('circle', { key: 'h', cx: 22.5, cy: 13, r: 5.5, ...common }),
      el('path', { key: 'b', d: 'M15 26 C15 21, 30 21, 30 26 L33 35 L12 35 Z', ...common }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  } else if (type === 'R') {
    shapes.push(
      el('path', { key: 't', d: 'M11 10 L15 10 L15 14 L20 14 L20 10 L25 10 L25 14 L30 14 L30 10 L34 10 L34 18 L11 18 Z', ...common }),
      el('path', { key: 'b', d: 'M14 18 L31 18 L33 35 L12 35 Z', ...common }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  } else if (type === 'N') {
    shapes.push(
      el('path', { key: 'b', d: 'M14 35 C14 25, 13 15, 22 10 L26 7 L27 12 C32 14, 35 20, 33 25 C31 28, 26 26, 24 25 C24 29, 29 31, 31 35 Z', ...common }),
      el('circle', { key: 'e', cx: 21, cy: 15, r: 1.5, fill: accent }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  } else if (type === 'B') {
    shapes.push(
      el('circle', { key: 'tip', cx: 22.5, cy: 8, r: 2.5, ...common }),
      el('path', { key: 'b', d: 'M22.5 11 C15 16, 14 25, 16 32 L29 32 C31 25, 30 16, 22.5 11 Z', ...common }),
      el('path', { key: 's', d: 'M22.5 17 L22.5 25 M19 21 L26 21', stroke: accent, strokeWidth: 2, strokeLinecap: 'round' }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  } else if (type === 'Q') {
    shapes.push(
      el('circle', { key: 'c1', cx: 9, cy: 14, r: 2.2, ...common }),
      el('circle', { key: 'c2', cx: 16, cy: 10, r: 2.2, ...common }),
      el('circle', { key: 'c3', cx: 22.5, cy: 8, r: 2.2, ...common }),
      el('circle', { key: 'c4', cx: 29, cy: 10, r: 2.2, ...common }),
      el('circle', { key: 'c5', cx: 36, cy: 14, r: 2.2, ...common }),
      el('path', { key: 'b', d: 'M10 16 L15 27 L17 13 L22.5 26 L28 13 L30 27 L35 16 L32 35 L13 35 Z', ...common }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  } else if (type === 'K') {
    shapes.push(
      el('path', { key: 'cr', d: 'M22.5 5 L22.5 12 M19 8.5 L26 8.5', stroke, strokeWidth: 2.8, strokeLinecap: 'round' }),
      el('path', { key: 'b', d: 'M12 18 C12 12, 22.5 12, 22.5 19 C22.5 12, 33 12, 33 18 L31 35 L14 35 Z', ...common }),
      el('rect', { key: 'f', x: 10, y: 35, width: 25, height: 5, rx: 2, ...common })
    );
  }

  return el('svg', {
    viewBox: '0 0 45 45',
    style: { width: '92%', height: '92%', display: 'block', margin: '4%', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }
  }, shapes);
}

export function getCustomPieces(styleId) {
  if (styleId === 'neo') return undefined;
  const themeObj = PIECE_THEMES[styleId] || PIECE_THEMES.ivory;
  const pieces = {};
  ALL_CODES.forEach((code) => {
    pieces[code] = () => renderVectorSvg(code, themeObj);
  });
  return pieces;
}

export function renderPiecePreview(styleId) {
  if (styleId === 'neo') {
    return el('div', { style: { display: 'flex', gap: '4px', fontSize: '22px', alignItems: 'center' } }, '♔ ♕ ♘ ♟');
  }
  const themeObj = PIECE_THEMES[styleId] || PIECE_THEMES.ivory;
  return el('div', { style: { display: 'flex', gap: '2px', height: '32px' } },
    ['wK', 'wQ', 'bN', 'bR'].map((c) => el('div', { key: c, style: { width: '32px', height: '32px' } }, renderVectorSvg(c, themeObj)))
  );
}
