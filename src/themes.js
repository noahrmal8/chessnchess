import React from 'react';

const el = React.createElement;

export const BOARD_THEMES = {
  green: { name: 'Tournament Green', dark: '#739552', light: '#ebecd0' },
  wood: { name: 'Classic Walnut', dark: '#b58863', light: '#f0d9b5' },
  mahogany: { name: 'Red Mahogany', dark: '#8c3b2b', light: '#e8cfa6' },
  blue: { name: 'Ocean Ice', dark: '#4b7399', light: '#eae9d2' },
  navy: { name: 'Deep Navy', dark: '#2c425e', light: '#cbd5e1' },
  emerald: { name: 'Emerald Marble', dark: '#2e6f56', light: '#d8e8df' },
  mint: { name: 'Mint Frost', dark: '#529471', light: '#e6f4ea' },
  purple: { name: 'Midnight Royal', dark: '#7d4a8d', light: '#e8dff5' },
  lavender: { name: 'Soft Lavender', dark: '#7b68ee', light: '#f3f0ff' },
  coral: { name: 'Sunset Coral', dark: '#c85a53', light: '#f6e8e5' },
  crimson: { name: 'Crimson Arena', dark: '#9e2a2b', light: '#f4e4c1' },
  gold: { name: 'Imperial Gold', dark: '#b08d57', light: '#faf0ca' },
  sand: { name: 'Desert Sand', dark: '#a68966', light: '#ede0c8' },
  obsidian: { name: 'Obsidian Gray', dark: '#4f545c', light: '#99aab5' },
  charcoal: { name: 'Stealth Charcoal', dark: '#36393f', light: '#72767d' },
  bubblegum: { name: 'Rose Quartz', dark: '#b56576', light: '#f8edeb' },
};

export const PIECE_THEMES = {
  neo: { name: 'Standard Neo', shape: 'neo', wFill: '#fff', wStroke: '#111', bFill: '#222', bStroke: '#000' },
  staunton: { name: 'Classic Staunton', shape: 'staunton', wFill: '#fdf5e6', wStroke: '#3b2f2f', bFill: '#2b1d1d', bStroke: '#d4af37' },
  gothic: { name: 'Sharp Gothic Spires', shape: 'gothic', wFill: '#e2e8f0', wStroke: '#1e293b', bFill: '#1e1b4b', bStroke: '#94a3b8' },
  bauhaus: { name: 'Bauhaus Geometric', shape: 'bauhaus', wFill: '#f8f9fa', wStroke: '#111111', bFill: '#212529', bStroke: '#e63946' },
  pixel: { name: 'Retro 8-Bit Arcade', shape: 'pixel', wFill: '#ffe66d', wStroke: '#2b2d42', bFill: '#ef233c', bStroke: '#1a1a2e' },
  shields: { name: 'Heraldic Shields', shape: 'shields', wFill: '#ffffff', wStroke: '#1d3557', bFill: '#1d3557', bStroke: '#a8dadc' },
  tokens: { name: 'Modern Glass Coins', shape: 'tokens', wFill: '#f1faee', wStroke: '#2a9d8f', bFill: '#264653', bStroke: '#e9c46a' },
  cyber: { name: 'Cyberpunk Neon', shape: 'gothic', wFill: '#4cc9f0', wStroke: '#03045e', bFill: '#3a0ca3', bStroke: '#f72585' },
};

const ALL_CODES = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];
const GLYPHS = { wP: '♙', wN: '♘', wB: '♗', wR: '♖', wQ: '♕', wK: '♔', bP: '♟', bN: '♞', bB: '♝', bR: '♜', bQ: '♛', bK: '♚' };

function renderVectorSvg(code, themeObj) {
  const isWhite = code[0] === 'w';
  const type = code[1];
  const fill = isWhite ? themeObj.wFill : themeObj.bFill;
  const stroke = isWhite ? themeObj.wStroke : themeObj.bStroke;
  const accent = isWhite ? themeObj.wStroke : (themeObj.bStroke === '#000000' ? '#ffffff' : themeObj.bStroke);
  const common = { fill, stroke, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const shapes = [];

  // 1. SHARP GOTHIC SPIRES (Angular blades & spikes)
  if (themeObj.shape === 'gothic') {
    if (type === 'P') {
      shapes.push(
        el('polygon', { key: 'h', points: '22.5,7 28,15 22.5,21 17,15', ...common }),
        el('polygon', { key: 'b', points: '17,22 28,22 33,38 12,38', ...common })
      );
    } else if (type === 'R') {
      shapes.push(
        el('polygon', { key: 't', points: '11,8 15,8 15,13 20,13 20,8 25,8 25,13 30,13 30,8 34,8 32,19 13,19', ...common }),
        el('polygon', { key: 'b', points: '14,19 31,19 34,38 11,38', ...common })
      );
    } else if (type === 'N') {
      shapes.push(
        el('polygon', { key: 'b', points: '13,38 16,16 25,7 34,15 27,22 33,38', ...common }),
        el('circle', { key: 'e', cx: 23, cy: 14, r: 1.8, fill: accent })
      );
    } else if (type === 'B') {
      shapes.push(
        el('polygon', { key: 'b', points: '22.5,5 31,20 27,38 18,38 14,20', ...common }),
        el('line', { key: 's', x1: 22.5, y1: 13, x2: 22.5, y2: 26, stroke: accent, strokeWidth: 2.4 })
      );
    } else if (type === 'Q') {
      shapes.push(
        el('polygon', { key: 'b', points: '8,13 15,24 18,9 22.5,23 27,9 30,24 37,13 32,38 13,38', ...common })
      );
    } else if (type === 'K') {
      shapes.push(
        el('polygon', { key: 'cr', points: '22.5,3 25,9 22.5,14 20,9', ...common }),
        el('polygon', { key: 'b', points: '11,16 22.5,22 34,16 31,38 14,38', ...common })
      );
    }
  }

  // 2. BAUHAUS GEOMETRIC (Pure circles, triangles & squares)
  else if (themeObj.shape === 'bauhaus') {
    if (type === 'P') {
      shapes.push(
        el('circle', { key: 'h', cx: 22.5, cy: 14, r: 6, ...common }),
        el('rect', { key: 'b', x: 14, y: 23, width: 17, height: 15, ...common })
      );
    } else if (type === 'R') {
      shapes.push(
        el('rect', { key: 'b', x: 11, y: 10, width: 23, height: 28, ...common }),
        el('line', { key: 'l', x1: 11, y1: 18, x2: 34, y2: 18, stroke: accent, strokeWidth: 2.5 })
      );
    } else if (type === 'N') {
      shapes.push(
        el('polygon', { key: 'b', points: '12,38 12,12 33,12 33,24 22,24 22,38', ...common })
      );
    } else if (type === 'B') {
      shapes.push(
        el('polygon', { key: 'b', points: '22.5,8 35,38 10,38', ...common }),
        el('circle', { key: 'c', cx: 22.5, cy: 26, r: 3.5, fill: accent })
      );
    } else if (type === 'Q') {
      shapes.push(
        el('circle', { key: 'c', cx: 22.5, cy: 22.5, r: 14, ...common }),
        el('circle', { key: 'i', cx: 22.5, cy: 22.5, r: 5, fill: accent })
      );
    } else if (type === 'K') {
      shapes.push(
        el('rect', { key: 'b', x: 12, y: 12, width: 21, height: 26, ...common }),
        el('path', { key: 'x', d: 'M17 18 L28 30 M28 18 L17 30', stroke: accent, strokeWidth: 3 })
      );
    }
  }

  // 3. RETRO 8-BIT PIXEL ARCADE
  else if (themeObj.shape === 'pixel') {
    const px = { fill, stroke, strokeWidth: 1.8 };
    if (type === 'P') {
      shapes.push(
        el('rect', { key: '1', x: 17, y: 10, width: 11, height: 10, ...px }),
        el('rect', { key: '2', x: 14, y: 20, width: 17, height: 10, ...px }),
        el('rect', { key: '3', x: 10, y: 30, width: 25, height: 8, ...px })
      );
    } else if (type === 'R') {
      shapes.push(
        el('rect', { key: '1', x: 10, y: 9, width: 6, height: 6, ...px }),
        el('rect', { key: '2', x: 19.5, y: 9, width: 6, height: 6, ...px }),
        el('rect', { key: '3', x: 29, y: 9, width: 6, height: 6, ...px }),
        el('rect', { key: '4', x: 13, y: 15, width: 19, height: 16, ...px }),
        el('rect', { key: '5', x: 9, y: 31, width: 27, height: 7, ...px })
      );
    } else if (type === 'N') {
      shapes.push(
        el('rect', { key: '1', x: 15, y: 9, width: 16, height: 9, ...px }),
        el('rect', { key: '2', x: 12, y: 18, width: 21, height: 7, ...px }),
        el('rect', { key: '3', x: 14, y: 25, width: 13, height: 7, ...px }),
        el('rect', { key: '4', x: 10, y: 32, width: 25, height: 6, ...px })
      );
    } else if (type === 'B') {
      shapes.push(
        el('rect', { key: '1', x: 19, y: 7, width: 7, height: 6, ...px }),
        el('rect', { key: '2', x: 14, y: 13, width: 17, height: 18, ...px }),
        el('rect', { key: '3', x: 10, y: 31, width: 25, height: 7, ...px })
      );
    } else if (type === 'Q') {
      shapes.push(
        el('rect', { key: '1', x: 9, y: 10, width: 5, height: 8, ...px }),
        el('rect', { key: '2', x: 20, y: 8, width: 5, height: 10, ...px }),
        el('rect', { key: '3', x: 31, y: 10, width: 5, height: 8, ...px }),
        el('rect', { key: '4', x: 12, y: 18, width: 21, height: 14, ...px }),
        el('rect', { key: '5', x: 9, y: 32, width: 27, height: 6, ...px })
      );
    } else if (type === 'K') {
      shapes.push(
        el('rect', { key: '1', x: 20, y: 5, width: 5, height: 10, ...px }),
        el('rect', { key: '2', x: 16, y: 8, width: 13, height: 4, ...px }),
        el('rect', { key: '3', x: 12, y: 15, width: 21, height: 17, ...px }),
        el('rect', { key: '4', x: 9, y: 32, width: 27, height: 6, ...px })
      );
    }
  }

  // 4. HERALDIC SHIELDS
  else if (themeObj.shape === 'shields') {
    shapes.push(
      el('path', { key: 'sh', d: 'M10 8 L35 8 L35 23 C35 32, 22.5 39, 22.5 39 C22.5 39, 10 32, 10 23 Z', ...common }),
      el('text', {
        key: 'tx', x: 22.5, y: 27, textAnchor: 'middle', fill: accent,
        fontSize: '18', fontWeight: '900', fontFamily: 'serif', stroke: 'none'
      }, type)
    );
  }

  // 5. MODERN GLASS COINS
  else if (themeObj.shape === 'tokens') {
    shapes.push(
      el('circle', { key: 'o', cx: 22.5, cy: 22.5, r: 17, ...common, strokeWidth: 3 }),
      el('circle', { key: 'i', cx: 22.5, cy: 22.5, r: 13, fill: 'none', stroke: accent, strokeWidth: 1.2 }),
      el('text', {
        key: 'tx', x: 22.5, y: 29, textAnchor: 'middle', fill: accent,
        fontSize: '20', fontWeight: 'bold', stroke: 'none'
      }, GLYPHS[code])
    );
  }

  // 6. CLASSIC STAUNTON (Traditional rounded silhouette)
  else {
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
        el('path', { key: 'b', d: 'M14 35 C14 25, 13 15, 22 10 L26 7 L27 12 C32 14, 35 20, 33 25 C31 28, 26 26, 24 25 C24 29, 29 31, 31 35 Z', ...common }),el('circle', { key: 'e', cx: 21, cy: 15, r: 1.5, fill: accent }),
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
}
return el('svg', {
viewBox: '0 0 45 45',
style: { width: '92%', height: '92%', display: 'block', margin: '4%', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }
}, shapes);
}
export function getCustomPieces(styleId) {
if (styleId === 'neo') return undefined;
const themeObj = PIECE_THEMES[styleId] || PIECE_THEMES.staunton;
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
const themeObj = PIECE_THEMES[styleId] || PIECE_THEMES.staunton;
return el('div', { style: { display: 'flex', gap: '2px', height: '30px' } },
['wK', 'wQ', 'bN', 'bR'].map((c) => el('div', { key: c, style: { width: '30px', height: '30px' } }, renderVectorSvg(c, themeObj)))
);
}