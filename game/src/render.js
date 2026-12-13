// render.js — the drowned coast board: painted terrain, class silhouettes
// drawn per shape, and overlays that tint tiles without hiding them.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { glyphAt } from './terrain.js';
import { classOf, hpFraction } from './units.js';
import { tileKey } from './terrain.js';

export function tileCenter(x, y) {
  return [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];
}

function seededJitter(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 974711) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

function drawTerrainTile(ctx, state, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const glyph = glyphAt(state.map, x, y);
  const checker = (x + y) % 2 === 0;
  const base = {
    '.': checker ? '#46685a' : '#3a5a4c',
    F: checker ? '#2c4a38' : '#27422f',
    H: checker ? '#6b6248' : '#60573f',
    W: '#102a3e', '#': '#4a4450', S: '#5a4a63',
  }[glyph];
  ctx.fillStyle = base;
  ctx.fillRect(px, py, TILE, TILE);

  if (glyph === '.') {
    ctx.fillStyle = 'rgba(255,240,200,0.10)';
    for (let i = 0; i < 3; i++) {
      const jx = px + 8 + seededJitter(x, y, i) * 48;
      const jy = py + 10 + seededJitter(y, x, i + 5) * 44;
      ctx.fillRect(jx, jy, 5, 2);
    }
  } else if (glyph === 'F') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + i * 18 + seededJitter(x, y, i) * 6;
      const ty = py + 46 - (i % 2) * 10;
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(tx - 2, ty - 8, 4, 10);
      ctx.fillStyle = i % 2 ? '#1e5c3a' : '#26734a';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 38); ctx.lineTo(tx - 13, ty - 6); ctx.lineTo(tx + 13, ty - 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(160,255,190,0.35)';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 38); ctx.lineTo(tx - 6, ty - 18); ctx.lineTo(tx + 2, ty - 18);
      ctx.closePath(); ctx.fill();
    }
  } else if (glyph === 'H') {
    ctx.fillStyle = '#7d7254';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a8c66';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52); ctx.lineTo(px + 32, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(px + 25, py + 26); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 39, py + 26);
    ctx.lineTo(px + 32, py + 30); ctx.closePath(); ctx.fill();
  } else if (glyph === 'W') {
    ctx.strokeStyle = 'rgba(120,200,235,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18;
      const off = Math.sin(time / 700 + x * 1.3 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(px + 8 + off, wy);
      ctx.quadraticCurveTo(px + 22 + off, wy - 5, px + 36 + off, wy);
      ctx.quadraticCurveTo(px + 48 + off, wy + 4, px + 57 + off, wy);
      ctx.stroke();
    }
  } else if (glyph === '#') {
    ctx.fillStyle = '#5d5666';
    ctx.fillRect(px + 6, py + 10, 52, 44);
    ctx.fillStyle = '#6e657a';
    ctx.fillRect(px + 6, py + 10, 52, 8);
    ctx.strokeStyle = 'rgba(20,16,28,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, py + 10, 52, 44);
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 28); ctx.lineTo(px + 58, py + 28);
    ctx.moveTo(px + 24, py + 10); ctx.lineTo(px + 24, py + 28);
    ctx.moveTo(px + 42, py + 28); ctx.lineTo(px + 42, py + 54);
    ctx.stroke();
    ctx.fillStyle = '#2e2a38';
    ctx.fillRect(px + 26, py + 34, 12, 20);
  } else if (glyph === 'S') {
    const glow = 0.55 + Math.sin(time / 450) * 0.2;
    const grad = ctx.createRadialGradient(px + 32, py + 32, 4, px + 32, py + 32, 34);
    grad.addColorStop(0, 'rgba(255,214,120,' + glow + ')');
    grad.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#3a2f45';
    ctx.fillRect(px + 28, py + 30, 8, 24);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(px + 32, py + 24, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 23, py + 15, 18, 18);
    ctx.fillStyle = '#fff3c9';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHRINE +6', px + 32, py + 62);
  }
  ctx.strokeStyle = 'rgba(10,18,16,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

export function drawBoard(ctx, state, time) {
  ctx.fillStyle = '#101c1a';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, state, x, y, time);
  }
}

// Blue = can move there, red hatch = can strike there after moving,
// bright red = can strike from here. Tiles stay visible underneath.
export function drawOverlays(ctx, state, time) {
  const pulse = 0.5 + Math.sin(time / 280) * 0.14;
  if (state.threat) {
    ctx.fillStyle = 'rgba(230,60,60,0.13)';
    for (const key of state.threat) {
      const [x, y] = key.split(',').map(Number);
      if (state.reach && state.reach.has(key)) continue;
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (state.reach) {
    for (const node of state.reach.values()) {
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(90,180,255,' + (0.16 + pulse * 0.07) + ')';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,205,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7);
      ctx.fillStyle = 'rgba(230,242,255,0.95)';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(node.cost), px + 6, py + 15);
    }
  }
  if (state.strikeNow) {
    ctx.strokeStyle = 'rgba(255,90,70,' + (0.65 + pulse * 0.3) + ')';
    ctx.lineWidth = 3;
    for (const key of state.strikeNow) {
      const [x, y] = key.split(',').map(Number);
      ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  if (state.hoverTile) {
    const { x, y } = state.hoverTile;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (state.pathPreview && state.pathPreview.length > 1) {
    ctx.strokeStyle = 'rgba(255,233,168,0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    state.pathPreview.forEach(([x, y], i) => {
      const [cx, cy] = tileCenter(x, y);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.aoePreview) {
    for (const [x, y] of state.aoePreview) {
      ctx.fillStyle = 'rgba(255,140,40,0.45)';
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ffb060'; ctx.lineWidth = 2.5;
      ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
}

// Each class reads by silhouette alone: kite shield, lance+plume, bow,
// orb staff, bell robe, hood+daggers; husk, spitter, brute, shade, captain.
export function drawUnitFigure(ctx, unit, cx, cy, scale, time) {
  const cls = classOf(unit);
  const s = scale || 1;
  const bob = Math.sin(time / 420 + unit.id * 1.7) * 1.6 * s;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(s * (unit.facing || 1), s);
  const body = cls.color, dark = cls.dark;
  const skin = unit.side === 'hero' ? '#f2c79b' : '#b8c4c9';

  const robe = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w, 22); ctx.lineTo(-w * 0.55, -h); ctx.lineTo(w * 0.55, -h);
    ctx.lineTo(w, 22); ctx.closePath(); ctx.fill();
  };
  const head = (r, color) => {
    ctx.fillStyle = color || skin;
    ctx.beginPath(); ctx.arc(0, -20, r, 0, Math.PI * 2); ctx.fill();
  };
  const eyes = (color) => {
    ctx.fillStyle = color || '#1c2430';
    ctx.beginPath(); ctx.arc(3, -21, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -21, 1.8, 0, Math.PI * 2); ctx.fill();
  };

  switch (cls.shape) {
    case 'shield': {
      robe(15, 8, dark); head(9); eyes();
      ctx.fillStyle = '#c9d4e2';
      ctx.beginPath();
      ctx.moveTo(8, -14); ctx.lineTo(24, -10); ctx.lineTo(22, 10);
      ctx.lineTo(14, 24); ctx.lineTo(7, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = body; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(15, 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6e4a1e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-20, -12); ctx.stroke();
      ctx.fillStyle = '#8a8f99';
      ctx.beginPath(); ctx.arc(-21, -15, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'lance': {
      robe(12, 10, body); head(8.5); eyes();
      ctx.fillStyle = '#f4e3c2';
      ctx.beginPath();
      ctx.moveTo(-3, -28); ctx.quadraticCurveTo(14, -40, 20, -30);
      ctx.quadraticCurveTo(8, -30, 2, -24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-16, 16); ctx.lineTo(26, -22); ctx.stroke();
      ctx.fillStyle = '#dfe7f2';
      ctx.beginPath();
      ctx.moveTo(26, -22); ctx.lineTo(36, -30); ctx.lineTo(30, -16);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'bow': {
      robe(12, 9, dark); head(8.5); eyes();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(0, -23, 10, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6e4a1e'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(14, -4, 19, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,220,0.9)'; ctx.lineWidth = 1.4;
      const bx = 14 + Math.cos(1.25) * 19, by = -4 + Math.sin(1.25) * 19;
      ctx.beginPath(); ctx.moveTo(bx, by - 2 * (by + 4)); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = '#d8c9a0'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(28, -4); ctx.stroke();
      break;
    }
    case 'staff': {
      robe(15, 6, dark); head(8.5); eyes();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-13, -24); ctx.lineTo(2, -44); ctx.lineTo(11, -24);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(16, 20); ctx.lineTo(20, -26); ctx.stroke();
      const glow = 0.7 + Math.sin(time / 300) * 0.3;
      ctx.fillStyle = 'rgba(255,150,60,' + glow + ')';
      ctx.beginPath(); ctx.arc(20, -31, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe2b0';
      ctx.beginPath(); ctx.arc(20, -31, 3.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bell': {
      robe(16, 4, body); head(8.5); eyes();
      ctx.strokeStyle = '#e8f4f6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-10, 18); ctx.lineTo(10, 18); ctx.stroke();
      ctx.strokeStyle = '#6e4a1e'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(14, 4); ctx.lineTo(20, -14); ctx.stroke();
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.moveTo(13, -14); ctx.lineTo(27, -14); ctx.lineTo(30, -2); ctx.lineTo(10, -2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(20, 1, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'hood': {
      robe(11, 11, dark); head(8); eyes();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-11, -14); ctx.quadraticCurveTo(0, -36, 12, -14);
      ctx.quadraticCurveTo(0, -20, -11, -14); ctx.fill();
      ctx.strokeStyle = '#dfe7f2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(24, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-22, 12); ctx.stroke();
      break;
    }
    case 'husk': {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 20, 0.25, 0, Math.PI * 2); ctx.fill();
      head(9, '#9fb2a8');
      ctx.fillStyle = '#0e2a26';
      ctx.beginPath(); ctx.arc(3, -20, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-5, -19, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = body; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(24, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-22, 16); ctx.stroke();
      ctx.strokeStyle = '#d8e6da'; ctx.lineWidth = 2;
      for (const [cx2, cy2] of [[24, 12], [-22, 16]]) {
        ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.lineTo(cx2 + 6, cy2 + 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.lineTo(cx2 + 2, cy2 + 8); ctx.stroke();
      }
      break;
    }
    case 'spitter': {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(0, 8, 16, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(2, -12, 12, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#123524';
      ctx.beginPath(); ctx.ellipse(11, -8, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8ffb0';
      ctx.beginPath(); ctx.arc(14, -8, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eaffea';
      ctx.beginPath(); ctx.arc(-2, -17, 2.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'brute': {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(0, 4, 21, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, 0, Math.PI * 2); ctx.fill();
      head(10, '#c9a8a0');
      ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, -27); ctx.quadraticCurveTo(-20, -36, -24, -26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -27); ctx.quadraticCurveTo(20, -36, 24, -26); ctx.stroke();
      ctx.fillStyle = '#2a0e16';
      ctx.beginPath(); ctx.arc(4, -21, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-4, -21, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a5f6a';
      ctx.beginPath(); ctx.arc(24, 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-24, 12, 9, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'shade': {
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-13, 24); ctx.quadraticCurveTo(-16, -18, 0, -26);
      ctx.quadraticCurveTo(16, -18, 13, 24);
      ctx.lineTo(7, 16); ctx.lineTo(1, 24); ctx.lineTo(-5, 16); ctx.lineTo(-10, 24);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath(); ctx.arc(4, -17, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-4, -17, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(26, -2); ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case 'captain': {
      ctx.fillStyle = '#3a1020';
      ctx.beginPath();
      ctx.moveTo(-16, 24); ctx.lineTo(-8, -14); ctx.lineTo(8, -14); ctx.lineTo(16, 24);
      ctx.closePath(); ctx.fill();
      robe(13, 8, dark); head(9, '#c9b8b0');
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.moveTo(-10, -26); ctx.lineTo(-10, -34); ctx.lineTo(-4, -28);
      ctx.lineTo(0, -36); ctx.lineTo(5, -28); ctx.lineTo(10, -34); ctx.lineTo(10, -26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff3040';
      ctx.beginPath(); ctx.arc(3, -20, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-4, -20, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9aa4b2'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(22, -16); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -20, 7, -0.4, 2.4); ctx.stroke();
      break;
    }
    default: robe(13, 8, body); head(9); eyes();
  }
  ctx.restore();
}

export function drawUnits(ctx, state, time) {
  const sorted = state.units.filter((u) => u.hp > 0)
    .slice().sort((a, b) => a.drawY - b.drawY);
  for (const unit of sorted) {
    let [cx, cy] = tileCenter(unit.drawX, unit.drawY);
    if (unit.lunge > 0) {
      cx += unit.lungeDir[0] * unit.lunge * 16;
      cy += unit.lungeDir[1] * unit.lunge * 16;
    }
    const active = state.activeUnit === unit;
    const selected = state.selected === unit;
    // Ground ring: gold = acting now, blue = hero, red = wraith, grey = spent.
    ctx.beginPath();
    ctx.ellipse(cx, cy + 24, 24, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.strokeStyle = active ? '#ffd94d'
      : unit.acted ? 'rgba(180,190,200,0.55)'
      : unit.side === 'hero' ? '#57b8ff' : '#ff5a4d';
    if (active) ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (selected && !active) {
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 28, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (unit.acted && !active) ctx.globalAlpha = 0.62;
    drawUnitFigure(ctx, unit, cx, cy - 4, 1, time);
    ctx.globalAlpha = 1;
    if (unit.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, unit.flash);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, cy - 4, 20, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Name plate + HP bar: readable at contact-sheet size.
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center';
    const label = unit.shortName;
    const w = Math.max(44, ctx.measureText(label).width + 12);
    ctx.fillStyle = unit.side === 'hero' ? 'rgba(14,42,66,0.88)' : 'rgba(66,16,20,0.88)';
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 58, w, 17, 5); ctx.fill();
    ctx.fillStyle = '#f4f0e0';
    ctx.fillText(label, cx, cy - 45);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(cx - 24, cy + 30, 48, 7);
    const frac = hpFraction(unit);
    ctx.fillStyle = frac > 0.5 ? '#5ad66a' : frac > 0.25 ? '#ffb84d' : '#ff5a4d';
    ctx.fillRect(cx - 23, cy + 31, 46 * frac, 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.fillText(unit.hp + '/' + unit.maxHp, cx, cy + 46);
    if (active) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 74 + Math.sin(time / 200) * 3);
      ctx.lineTo(cx + 8, cy - 74 + Math.sin(time / 200) * 3);
      ctx.lineTo(cx, cy - 62 + Math.sin(time / 200) * 3);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawProjectiles(ctx, state) {
  for (const p of state.projectiles) {
    const x = p.x0 + (p.x1 - p.x0) * p.t;
    const y = p.y0 + (p.y1 - p.y0) * p.t - Math.sin(p.t * Math.PI) * 26;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - (p.x1 - p.x0) * 0.08, y - (p.y1 - p.y0) * 0.08 + 6);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = 'bold ' + f.size + 'px Verdana, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,10,16,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export { tileKey };
