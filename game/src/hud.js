// hud.js — everything around the board: title bar, Initiative Rail,
// unit card, Forecast Before Fire panel, battle log, and full screens.

import { BOARD_X, BOARD_Y, COLS, MAPS, PANEL_W, PANEL_X, TILE, VIEW_H, VIEW_W } from './config.js';
import { classOf, hpFraction, initiativeOrder, livingUnits } from './units.js';
import { drawUnitFigure } from './render.js';
import { isMuted } from './audio.js';

export const BUTTONS = {
  endActivation: { x: PANEL_X + 16, y: 640, w: 200, h: 44, label: 'End Activation ⏎' },
  waitUnit: { x: PANEL_X + 228, y: 640, w: 104, h: 44, label: 'Wait (W)' },
  help: { x: PANEL_X + 344, y: 640, w: 104, h: 44, label: 'Help (H)' },
  startBattle: { x: 440, y: 596, w: 400, h: 58, label: 'Light the Lanterns — Battle!' },
};

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(16,26,34,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 22);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineHeight;
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = '#0d1820';
  ctx.fillRect(0, 0, VIEW_W, 80);
  ctx.strokeStyle = 'rgba(255,214,120,0.5)';
  ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(VIEW_W, 80); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('EMBERWATCH', 18, 42);
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(state.map.name + ' — ' + state.map.sub, 18, 66);
  const heroes = livingUnits(state.units, 'hero').length;
  const foes = livingUnits(state.units, 'foe').length;
  ctx.textAlign = 'right';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillStyle = '#8fd0ff';
  ctx.fillText('Keepers ' + heroes + '/6', VIEW_W - 18, 34);
  ctx.fillStyle = '#ff9a8a';
  ctx.fillText('Wraiths ' + foes + ' left', VIEW_W - 18, 58);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('Round ' + state.round + ' · ' + state.difficulty.name +
    (isMuted() ? ' · muted (M)' : ''), VIEW_W - 250, 34);
  const turnText = state.phase === 'hero'
    ? '▶ ' + (state.activeUnit ? state.activeUnit.name : '') + ' to act'
    : state.phase === 'foe' ? '☠ Wraiths are moving…' : '';
  ctx.fillStyle = state.phase === 'hero' ? '#a8ffb0' : '#ff9a8a';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText(turnText, VIEW_W - 250, 58);
}

// The Initiative Rail: who acts next, in order, with HP — plan around it.
export function drawTurnOrderRail(ctx, state, time) {
  panelBox(ctx, PANEL_X, BOARD_Y, PANEL_W, 118, '⚔ TURN ORDER — fastest acts first');
  const order = initiativeOrder(state.units);
  const upcoming = order.filter((u) => !u.acted);
  const spent = order.filter((u) => u.acted);
  const shown = [...upcoming, ...spent].slice(0, 9);
  shown.forEach((unit, i) => {
    const x = PANEL_X + 14 + i * 49;
    const y = BOARD_Y + 34;
    const isActive = state.activeUnit === unit;
    ctx.fillStyle = isActive ? 'rgba(255,217,77,0.28)'
      : unit.side === 'hero' ? 'rgba(60,120,190,0.30)' : 'rgba(190,60,60,0.30)';
    ctx.beginPath(); ctx.roundRect(x, y, 45, 66, 7); ctx.fill();
    ctx.strokeStyle = isActive ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = isActive ? 3 : 1;
    ctx.stroke();
    if (unit.acted) ctx.globalAlpha = 0.45;
    drawUnitFigure(ctx, unit, x + 22, y + 30, 0.52, time);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x + 4, y + 50, 37, 6);
    ctx.fillStyle = hpFraction(unit) > 0.35 ? '#5ad66a' : '#ff5a4d';
    ctx.fillRect(x + 5, y + 51, 35 * hpFraction(unit), 4);
    ctx.fillStyle = '#f4f0e0';
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit.shortName.slice(0, 7), x + 22, y + 64 - 0);
    if (isActive) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(x + 16, y - 9); ctx.lineTo(x + 29, y - 9); ctx.lineTo(x + 22, y - 2);
      ctx.closePath(); ctx.fill();
    }
  });
}

export function drawUnitCard(ctx, state) {
  const unit = state.hoverUnit || state.selected || state.activeUnit;
  const y = BOARD_Y + 126;
  panelBox(ctx, PANEL_X, y, PANEL_W, 128, null);
  if (!unit) {
    ctx.fillStyle = '#cfe3d8';
    ctx.font = '16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Hover a unit to inspect it.', PANEL_X + 16, y + 40);
    return;
  }
  const cls = classOf(unit);
  drawUnitFigure(ctx, unit, PANEL_X + 46, y + 58, 1.05, performance.now());
  ctx.textAlign = 'left';
  ctx.fillStyle = unit.side === 'hero' ? '#8fd0ff' : '#ff9a8a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(unit.name, PANEL_X + 92, y + 32);
  ctx.fillStyle = '#f4f0e0';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('HP ' + unit.hp + '/' + unit.maxHp + '   ATK ' + unit.atk +
    '   DEF ' + unit.def + '   SPD ' + unit.spd, PANEL_X + 92, y + 56);
  ctx.fillText('Move ' + unit.move + '   Range ' + unit.minR + '–' + unit.maxR +
    '   ' + cls.weapon, PANEL_X + 92, y + 78);
  ctx.fillStyle = '#ffd678';
  ctx.font = '14px Georgia, serif';
  wrapText(ctx, cls.ability, PANEL_X + 92, y + 100, PANEL_W - 108, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(PANEL_X + 16, y + 104, 64, 9);
  ctx.fillStyle = hpFraction(unit) > 0.35 ? '#5ad66a' : '#ff5a4d';
  ctx.fillRect(PANEL_X + 17, y + 105, 62 * hpFraction(unit), 7);
}

// Forecast Before Fire: the exact odds before you commit, counter included.
export function drawForecastPanel(ctx, state) {
  const y = BOARD_Y + 262;
  panelBox(ctx, PANEL_X, y, PANEL_W, 150, '◎ FORECAST — before you commit');
  ctx.textAlign = 'left';
  const f = state.forecast;
  if (!f) {
    ctx.fillStyle = '#cfe3d8';
    ctx.font = '15px Georgia, serif';
    const lines = state.phase === 'hero' && state.activeUnit
      ? ['Blue tiles: ' + state.activeUnit.shortName + ' can move there (cost shown).',
        'Red tiles: strike range after moving. Bright red: strike now.',
        'Hover a wraith in range to see hit %, damage and counter.']
      : ['The wraiths act in turn order. Watch the rail,',
        'hold the forest and hills, keep Bram beside friends.'];
    lines.forEach((line, i) => ctx.fillText(line, PANEL_X + 16, y + 52 + i * 24));
    if (state.tileInfo) {
      ctx.fillStyle = '#ffd678';
      ctx.font = 'bold 14px Verdana, sans-serif';
      ctx.fillText(state.tileInfo, PANEL_X + 16, y + 132);
    }
    return;
  }
  const { attacker, defender } = f;
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.fillStyle = '#8fd0ff';
  ctx.fillText(attacker.shortName + ' → ' + defender.shortName, PANEL_X + 16, y + 50);
  ctx.fillStyle = f.heal ? '#7dffb0' : '#ffe9a8';
  ctx.font = 'bold 26px Verdana, sans-serif';
  if (f.heal) {
    ctx.fillText('Mend +' + f.heal + ' HP', PANEL_X + 16, y + 86);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#cfe3d8';
    ctx.fillText('Click to heal. No counter — bells do not bite.', PANEL_X + 16, y + 116);
    return;
  }
  ctx.fillText(f.hit + '% hit · ' + f.damage + ' dmg', PANEL_X + 16, y + 86);
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText('crit ' + f.crit + '% (' + Math.round(f.damage * 1.5) + ' dmg)', PANEL_X + 300, y + 86);
  const notes = [];
  if (f.charge) notes.push('charge +' + f.charge);
  if (f.hillBonus) notes.push('hill +' + f.hillBonus + ' hit');
  if (f.cover) notes.push('cover −' + f.cover + ' hit');
  if (f.veil) notes.push('mist veil −25 hit');
  if (f.guard) notes.push('Bram guard −3 dmg');
  if (f.aoe) notes.push('Cinder Burst splashes 4 neighbours');
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText(notes.length ? notes.join(' · ') : 'clean shot, no modifiers',
    PANEL_X + 16, y + 110);
  ctx.font = 'bold 16px Verdana, sans-serif';
  if (f.damage >= defender.hp) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillText('☠ A hit fells ' + defender.shortName + ' — no counter!', PANEL_X + 16, y + 136);
  } else if (f.counter) {
    ctx.fillStyle = '#ff9a8a';
    ctx.fillText('Counter: ' + f.counter.hit + '% for ' + f.counter.damage +
      ' dmg back', PANEL_X + 16, y + 136);
  } else {
    ctx.fillStyle = '#7dffb0';
    ctx.fillText('No counter — out of ' + defender.shortName + '’s range', PANEL_X + 16, y + 136);
  }
}

export function drawBattleLog(ctx, state) {
  const y = BOARD_Y + 420;
  panelBox(ctx, PANEL_X, y, PANEL_W, 118, '✎ BATTLE LOG');
  ctx.textAlign = 'left';
  ctx.font = '14px Verdana, sans-serif';
  const lines = state.log.slice(-5);
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.color || '#d8e6da';
    ctx.fillText(entry.text, PANEL_X + 16, y + 46 + i * 17);
  });
}

export function drawButtons(ctx, state) {
  for (const [id, b] of Object.entries(BUTTONS)) {
    if (id === 'startBattle') continue;
    const enabled = id === 'help' ||
      (state.phase === 'hero' && state.activeUnit && !state.busy);
    ctx.fillStyle = enabled ? '#274b3a' : '#26303a';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = enabled ? '#ffd678' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = enabled ? '#ffe9a8' : '#8a97a3';
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 28);
  }
  ctx.fillStyle = 'rgba(207,227,216,0.85)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click blue tile to move · click wraith to strike · Tab next keeper · R restart · M mute',
    BOARD_X, VIEW_H - 12);
}

export function drawTitleScreen(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0d2436');
  grad.addColorStop(0.6, '#14332e');
  grad.addColorStop(1, '#0a1a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Lanterns along a drowned causeway.
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 140;
    const y = 150 + Math.sin(i * 1.4) * 26;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 70);
    glow.addColorStop(0, 'rgba(255,200,100,0.55)');
    glow.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 70, y - 70, 140, 140);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(x - 2, y + 8, 4, 90);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('EMBERWATCH', VIEW_W / 2, 108);
  ctx.fillStyle = '#e8f2e4';
  ctx.font = '21px Georgia, serif';
  ctx.fillText('6 Lantern-Keepers · 3 drowned maps · 11 unit classes · one tide that will not wait',
    VIEW_W / 2, 148);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#bcd8c8';
  ctx.fillText('Hold the shrines. Read the turn order. Every forest, hill and flooded causeway changes the shot.',
    VIEW_W / 2, 178);

  // The six keepers, named, with their numbers.
  const keepers = ['warden', 'lancer', 'archer', 'pyre', 'mender', 'scout'];
  keepers.forEach((cls, i) => {
    const x = 130 + i * 172;
    const fake = { classId: cls, side: 'hero', id: i + 3, facing: 1 };
    panelBox(ctx, x - 78, 214, 156, 196, null);
    drawUnitFigure(ctx, fake, x, 282, 1.25, time);
    const c = { warden: 'Bram · Warden', lancer: 'Sella · Lancer', archer: 'Wren · Archer',
      pyre: 'Odile · Pyre', mender: 'Tomas · Mender', scout: 'Pip · Scout' }[cls];
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(c, x, 348);
    ctx.fillStyle = '#cfe3d8';
    ctx.font = '13px Verdana, sans-serif';
    const stats = { warden: 'HP34 ATK9 DEF5', lancer: 'HP27 ATK11 SPD7',
      archer: 'HP21 RNG2–3', pyre: 'HP19 AoE burst', mender: 'HP22 heal 12',
      scout: 'HP23 MOVE7 SPD10' }[cls];
    ctx.fillText(stats, x, 372);
    const skill = { warden: 'guards allies −3', lancer: 'charge +4 dmg',
      archer: 'hill +1 range', pyre: 'splashes 4 tiles', mender: 'mends at 1–2',
      scout: 'moves after striking' }[cls];
    ctx.fillText(skill, x, 392);
  });

  MAPS.forEach((map, i) => {
    const x = 250 + i * 390;
    ctx.fillStyle = state.mapIndex === i ? '#ffd678' : '#9fb8aa';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText((state.mapIndex === i ? '▶ ' : '') + map.name, x, 452);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = '#bcd8c8';
    ctx.fillText(map.sub, x, 476);
  });
  ctx.fillStyle = '#e8f2e4';
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText('Difficulty:  ' + state.difficulty.name + '  (' + state.difficulty.note +
    ')   —  press 1/2/3 · map: ←/→ · seed ' + state.seed, VIEW_W / 2, 522);
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#bcd8c8';
  ctx.fillText('Mouse: move + strike with forecast · Space: end activation · H: help · M: mute',
    VIEW_W / 2, 552);
  const b = BUTTONS.startBattle;
  ctx.fillStyle = '#8a5a1d';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff3c9';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(b.label, VIEW_W / 2, b.y + 38);
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,12,16,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, 240, 60, 800, 600, null);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('How the Emberwatch fights', 280, 112);
  const lines = [
    'TURN ORDER — units act fastest-first (SPD). The rail shows who is',
    'next; heroes win ties. Plan kills before a wraith’s turn arrives.',
    '',
    'YOUR ACTIVATION — move on blue tiles (cost shown; pines/hills cost 2),',
    'then strike a wraith in the red band, or strike first and move after.',
    'Hover any wraith for the forecast: hit %, damage, crit, counter.',
    'Space/Enter ends the activation; W waits; Tab cycles keepers.',
    '',
    'TERRAIN TRUTH — Drowned Pines +20 evade · Bell Hill +10 evade and',
    'ranged units gain +1 range, +15 hit · Black Water and ruins block',
    'everyone · Lantern Shrine heals its holder 6 HP each round.',
    '',
    'SIX LANTERNS — Bram guards adjacent allies (−3 dmg) · Sella charges',
    '+4 after moving 3+ · Wren shoots 2–3 (4 from a hill) · Odile’s',
    'Cinder Burst splashes 4 neighbours · Tomas mends 12 HP at range 1–2',
    '· Pip moves again after striking. Combine them: guard the archer,',
    'charge what the burst softened, mend the lancer, slip the scout out.',
    '',
    'WRAITHS — Husks shamble, Spitters keep 2 tiles, Shades hide in mist',
    '(+25 evade), Brutes hit for 13+, the Drowned Captain ranges 1–2.',
    'Rout every wraith on all 3 maps. Lose all 6 keepers and the tide wins.',
    '',
    'Keys: 1/2/3 difficulty (title) · ←/→ map (title) · R restart map ·',
    'M mute · H close help. Same seed = same battle, every roll logged.',
  ];
  ctx.font = '17px Verdana, sans-serif';
  ctx.fillStyle = '#e8f2e4';
  lines.forEach((line, i) => ctx.fillText(line, 280, 152 + i * 24));
}

export function drawEndScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(6,12,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, 340, 150, 600, 400, null);
  ctx.textAlign = 'center';
  const won = state.phase === 'won';
  ctx.fillStyle = won ? '#ffd678' : '#ff9a8a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? (state.mapIndex >= 2 ? 'THE TIDE RECEDES' : 'MAP HELD!') : 'THE LANTERNS GO OUT',
    VIEW_W / 2, 240);
  ctx.fillStyle = '#e8f2e4';
  ctx.font = '20px Georgia, serif';
  const heroes = livingUnits(state.units, 'hero');
  const lines = won
    ? [state.map.name + ' cleared in ' + state.round + ' rounds.',
      heroes.length + ' of 6 keepers still standing · ' +
        state.stats.kills + ' wraiths felled · ' + state.stats.healed + ' HP mended.',
      state.mapIndex >= 2
        ? 'All 3 maps held. The harbour bells ring for the living again.'
        : 'The next causeway is already flooding…']
    : ['The wraiths hold ' + state.map.name + ' after ' + state.round + ' rounds.',
      state.stats.kills + ' wraiths felled before the last lantern fell.',
      'Try the hills, guard Wren with Bram, and read the rail.'];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 296 + i * 34));
  heroes.forEach((unit, i) => {
    drawUnitFigure(ctx, unit, 470 + i * 68, 440, 0.95, time);
  });
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 21px Verdana, sans-serif';
  ctx.fillText(won && state.mapIndex < 2 ? 'Press Enter — next map' : 'Press Enter — play again',
    VIEW_W / 2, 516);
}
