// main.js — EMBERWATCH orchestration: initiative activations, animated
// moves and strikes, enemy turns, campaign flow, autopilot and poses.

import { DIFFICULTIES, MAPS } from './config.js';
import { makeRng } from './rng.js';
import { onShrine, terrainAt, tileKey } from './terrain.js';
import { initiativeOrder, livingUnits, spawnArmies, unitAt } from './units.js';
import { forecastAttack, inWeaponBand, manhattan, reachableTiles,
  resolveStrike, threatTiles } from './combat.js';
import { chooseActivation } from './ai.js';
import { drawBoard, drawFloaters, drawOverlays, drawParticles,
  drawProjectiles, drawUnits, tileCenter } from './render.js';
import { BUTTONS, drawBattleLog, drawButtons, drawEndScreen,
  drawForecastPanel, drawHelpOverlay, drawTitleScreen, drawTopBar,
  drawTurnOrderRail, drawUnitCard } from './hud.js';
import { attachInput, pointInButton } from './input.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('emberwatch-board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const state = {
  screen: 'title', phase: 'title', mapIndex: 0, map: MAPS[0],
  difficulty: DIFFICULTIES[1], seed: params.get('seed') || 'ember-7',
  rng: makeRng(params.get('seed') || 'ember-7'),
  units: [], round: 1, queue: [], activeUnit: null, selected: null,
  hoverUnit: null, hoverTile: null, reach: null, threat: null,
  strikeNow: null, forecast: null, pathPreview: null, aoePreview: null,
  tileInfo: '', log: [], floaters: [], particles: [], projectiles: [],
  busy: false, help: false, speed: Number(params.get('speed') || 1),
  auto: params.get('auto') === '1',
  movedThisActivation: false, actionUsed: false, scoutBonusMove: false,
  stats: { kills: 0, healed: 0, strikes: 0, misses: 0 },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms / state.speed));
}

function logBattle(text, color) {
  state.log.push({ text, color });
  if (state.log.length > 40) state.log.shift();
}

function addFloater(x, y, text, color, size) {
  const [cx, cy] = tileCenter(x, y);
  state.floaters.push({ x: cx, y: cy - 52, text, color,
    size: size || 22, life: 1.6 });
}

function burstParticles(x, y, color, count) {
  const [cx, cy] = tileCenter(x, y);
  for (let i = 0; i < (count || 14); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    state.particles.push({ x: cx, y: cy - 8, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40, radius: 2 + Math.random() * 3.5,
      color, life: 0.7 + Math.random() * 0.5 });
  }
}

function startMap(mapIndex, keepStats) {
  state.mapIndex = mapIndex;
  state.map = MAPS[mapIndex];
  state.units = spawnArmies(state.map, state.difficulty);
  state.round = 1;
  state.screen = 'battle';
  state.log = [];
  state.floaters = []; state.particles = []; state.projectiles = [];
  if (!keepStats) state.stats = { kills: 0, healed: 0, strikes: 0, misses: 0 };
  logBattle(state.map.name + ' — rout ' +
    livingUnits(state.units, 'foe').length + ' wraiths.', '#ffd678');
  logBattle('Fastest acts first. Bram guards, Wren wants a hill.', '#cfe3d8');
  beginRound();
}

function beginRound() {
  for (const unit of state.units) {
    unit.acted = false;
    if (unit.hp > 0 && onShrine(state.map, unit.x, unit.y) && unit.hp < unit.maxHp) {
      const healed = Math.min(6, unit.maxHp - unit.hp);
      unit.hp += healed;
      addFloater(unit.x, unit.y, '+' + healed + ' shrine', '#7dffb0', 18);
      logBattle(unit.shortName + ' rests at the shrine +' + healed + ' HP.', '#7dffb0');
    }
  }
  state.queue = initiativeOrder(state.units);
  nextActivation();
}

function computeOverlays(unit) {
  state.reach = state.movedThisActivation && !state.scoutBonusMove
    ? new Map([[tileKey(unit.x, unit.y),
      { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] }]])
    : reachableTiles(state, unit);
  state.threat = state.actionUsed ? new Set() : threatTiles(state, unit, state.reach);
  state.strikeNow = new Set();
  if (!state.actionUsed) {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
      if (inWeaponBand(state, unit, unit.x, unit.y, x, y)) {
        state.strikeNow.add(tileKey(x, y));
      }
    }
  }
}

function clearOverlays() {
  state.reach = null; state.threat = null; state.strikeNow = null;
  state.forecast = null; state.pathPreview = null; state.aoePreview = null;
}

function nextActivation() {
  if (checkBattleEnd()) return;
  while (state.queue.length && state.queue[0].hp <= 0) state.queue.shift();
  if (!state.queue.length) {
    state.round++;
    logBattle('— Round ' + state.round + ' —', '#ffd678');
    beginRound();
    return;
  }
  const unit = state.queue.shift();
  state.activeUnit = unit;
  state.selected = unit;
  state.movedThisActivation = false;
  state.actionUsed = false;
  state.scoutBonusMove = false;
  unit.movedTiles = 0;
  clearOverlays();
  if (unit.side === 'hero') {
    state.phase = 'hero';
    computeOverlays(unit);
    sfx.turnBell();
    if (state.auto) runAutoActivation(unit);
  } else {
    state.phase = 'foe';
    sfx.foeTurn();
    runFoeActivation(unit);
  }
}

function endActivation() {
  if (!state.activeUnit) return;
  state.activeUnit.acted = true;
  state.activeUnit = null;
  clearOverlays();
  nextActivation();
}

function checkBattleEnd() {
  const heroes = livingUnits(state.units, 'hero').length;
  const foes = livingUnits(state.units, 'foe').length;
  if (foes === 0 && state.screen === 'battle') {
    state.phase = 'won';
    state.activeUnit = null;
    clearOverlays();
    sfx.victory();
    logBattle('All wraiths routed in ' + state.round + ' rounds!', '#ffd678');
    if (state.auto) {
      setTimeout(() => {
        if (state.mapIndex < MAPS.length - 1) startMap(state.mapIndex + 1, true);
        else window.__emberwatchDone = summary();
      }, 400 / state.speed);
    }
    return true;
  }
  if (heroes === 0 && state.screen === 'battle') {
    state.phase = 'lost';
    state.activeUnit = null;
    clearOverlays();
    sfx.defeat();
    if (state.auto) window.__emberwatchDone = summary();
    return true;
  }
  return false;
}

function summary() {
  return {
    phase: state.phase, mapIndex: state.mapIndex, round: state.round,
    heroesAlive: livingUnits(state.units, 'hero').length,
    foesAlive: livingUnits(state.units, 'foe').length,
    stats: { ...state.stats },
  };
}

async function animateMoveAlongPath(unit, path) {
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1];
    const [x1, y1] = path[i];
    unit.facing = x1 > x0 ? 1 : x1 < x0 ? -1 : unit.facing;
    sfx.step();
    const start = performance.now();
    const duration = 170 / state.speed;
    await new Promise((resolve) => {
      const stepFrame = (now) => {
        const t = Math.min(1, (now - start) / duration);
        unit.drawX = x0 + (x1 - x0) * t;
        unit.drawY = y0 + (y1 - y0) * t;
        if (t < 1) requestAnimationFrame(stepFrame);
        else resolve();
      };
      requestAnimationFrame(stepFrame);
    });
  }
  unit.x = path[path.length - 1][0];
  unit.y = path[path.length - 1][1];
  unit.drawX = unit.x;
  unit.drawY = unit.y;
  unit.movedTiles += path.length - 1;
}

async function animateProjectile(attacker, defender, color, radius) {
  const [x0, y0] = tileCenter(attacker.x, attacker.y);
  const [x1, y1] = tileCenter(defender.x, defender.y);
  const shot = { x0, y0: y0 - 18, x1, y1: y1 - 18, t: 0, color, radius };
  state.projectiles.push(shot);
  const start = performance.now();
  const duration = 340 / state.speed;
  await new Promise((resolve) => {
    const stepFrame = (now) => {
      shot.t = Math.min(1, (now - start) / duration);
      if (shot.t < 1) requestAnimationFrame(stepFrame);
      else resolve();
    };
    requestAnimationFrame(stepFrame);
  });
  state.projectiles = state.projectiles.filter((p) => p !== shot);
}

async function performStrike(attacker, defender, isCounter) {
  state.stats.strikes++;
  attacker.facing = defender.x >= attacker.x ? 1 : -1;
  const ranged = manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1;
  if (attacker.classId === 'pyre') sfx.emberCast();
  else if (ranged) sfx.bowShot();
  else sfx.meleeSwing();
  if (ranged || attacker.classId === 'pyre') {
    await animateProjectile(attacker, defender,
      attacker.classId === 'pyre' ? '#ff9a3c' : '#ffe9a8',
      attacker.classId === 'pyre' ? 8 : 4);
  } else {
    attacker.lunge = 1;
    attacker.lungeDir = [Math.sign(defender.x - attacker.x),
      Math.sign(defender.y - attacker.y)];
    await sleep(190);
    attacker.lunge = 0;
  }
  const event = resolveStrike(state, attacker, defender,
    attacker.x, attacker.y, attacker.movedTiles);
  const f = event.forecast;
  if (event.kind === 'miss') {
    state.stats.misses++;
    sfx.miss();
    addFloater(defender.x, defender.y, 'MISS', '#cfe3d8', 24);
    addFloater(defender.x, defender.y, event.reason, '#9fb8aa', 15);
    logBattle(attacker.shortName + ' misses ' + defender.shortName +
      ' (' + f.hit + '%, rolled ' + event.roll + ') — ' + event.reason + '.',
      '#9fb8aa');
  } else {
    defender.flash = 1;
    if (event.kind === 'crit') sfx.crit(); else sfx.hit();
    burstParticles(defender.x, defender.y,
      defender.side === 'hero' ? '#ff8a7a' : '#ffd678', event.kind === 'crit' ? 24 : 14);
    addFloater(defender.x, defender.y,
      (event.kind === 'crit' ? 'CRIT −' : '−') + event.damage,
      event.kind === 'crit' ? '#ffb84d' : '#ffffff', event.kind === 'crit' ? 30 : 24);
    logBattle(attacker.shortName + ' hits ' + defender.shortName + ' for ' +
      event.damage + (event.kind === 'crit' ? ' CRIT' : '') +
      ' (' + f.hit + '%, rolled ' + event.roll + ')' +
      (f.charge ? ' — charge +' + f.charge : '') + '.',
      attacker.side === 'hero' ? '#a8ffb0' : '#ff9a8a');
    if (event.killed) {
      sfx.death();
      burstParticles(defender.x, defender.y, '#b8c4ff', 30);
      addFloater(defender.x, defender.y, 'FELLED', '#ffd94d', 26);
      logBattle(defender.name + ' is felled!', '#ffd94d');
      if (defender.side === 'foe') state.stats.kills++;
    }
  }
  await sleep(430);

  // Cinder Burst splash: the four neighbours of the target tile burn too.
  if (attacker.classId === 'pyre' && !isCounter) {
    const splash = livingUnits(state.units).filter((u) =>
      u.side !== attacker.side && u !== defender &&
      manhattan(u.x, u.y, defender.x, defender.y) === 1);
    for (const victim of splash) {
      const dmg = Math.max(1, f.damage - 3 - victim.def + defender.def);
      victim.hp = Math.max(0, victim.hp - dmg);
      victim.flash = 1;
      burstParticles(victim.x, victim.y, '#ff9a3c', 12);
      addFloater(victim.x, victim.y, 'splash −' + dmg, '#ffb060', 19);
      logBattle('Cinder Burst splashes ' + victim.shortName + ' for ' + dmg + '.', '#ffb060');
      if (victim.hp <= 0) {
        logBattle(victim.name + ' burns away!', '#ffd94d');
        if (victim.side === 'foe') state.stats.kills++;
      }
    }
    if (splash.length) await sleep(380);
  }

  // Counterattack, if the defender still stands and can reach back.
  if (!isCounter && defender.hp > 0 && attacker.hp > 0 && f.counter) {
    logBattle(defender.shortName + ' counters!', '#ffb84d');
    await performStrike(defender, attacker, true);
  }
}

async function performHeal(mender, ally) {
  sfx.heal();
  const healed = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += healed;
  state.stats.healed += healed;
  burstParticles(ally.x, ally.y, '#7dffb0', 18);
  addFloater(ally.x, ally.y, '+' + healed + ' HP', '#7dffb0', 24);
  logBattle(mender.shortName + ' mends ' + ally.shortName + ' +' + healed + ' HP.', '#7dffb0');
  await sleep(450);
}

async function runAiActivation(unit) {
  if (state.posed) return; // screenshot poses hold their staged moment
  state.busy = true;
  await sleep(420);
  if (unit.hp <= 0) { state.busy = false; endActivation(); return; }
  const plan = chooseActivation(state, unit);
  if (plan.node && plan.node.path.length > 1) {
    await animateMoveAlongPath(unit, plan.node.path);
  }
  if (plan.action === 'attack' && plan.target && plan.target.hp > 0) {
    await performStrike(unit, plan.target, false);
  } else if (plan.action === 'heal' && plan.target) {
    await performHeal(unit, plan.target);
  } else {
    logBattle(unit.shortName + ' holds position.', '#9fb8aa');
    await sleep(240);
  }
  state.busy = false;
  if (!checkBattleEnd()) endActivation();
}

function runFoeActivation(unit) { runAiActivation(unit); }
function runAutoActivation(unit) { runAiActivation(unit); }

function updateHover(tile) {
  if (state.screen !== 'battle') return;
  state.hoverTile = tile.tx >= 0 ? { x: tile.tx, y: tile.ty } : null;
  state.hoverUnit = tile.tx >= 0 ? unitAt(state.units, tile.tx, tile.ty) : null;
  state.pathPreview = null;
  state.aoePreview = null;
  state.forecast = null;
  if (tile.tx >= 0) {
    const t = terrainAt(state.map, tile.tx, tile.ty);
    state.tileInfo = t.name + ' — ' + t.note;
  }
  const unit = state.activeUnit;
  if (!unit || unit.side !== 'hero' || state.busy || tile.tx < 0) return;
  const node = state.reach && state.reach.get(tileKey(tile.tx, tile.ty));
  if (node && node.path.length > 1) state.pathPreview = node.path;
  const target = state.hoverUnit;
  if (!target || state.actionUsed) return;
  if (target.side === 'foe' &&
      inWeaponBand(state, unit, unit.x, unit.y, target.x, target.y)) {
    const f = forecastAttack(state, unit, target, unit.x, unit.y, unit.movedTiles);
    state.forecast = { ...f, attacker: unit, defender: target,
      aoe: unit.classId === 'pyre' };
    if (unit.classId === 'pyre') {
      state.aoePreview = [[target.x, target.y], [target.x + 1, target.y],
        [target.x - 1, target.y], [target.x, target.y + 1], [target.x, target.y - 1]]
        .filter(([x, y]) => x >= 0 && y >= 0 && x < 12 && y < 9);
    }
  } else if (unit.classId === 'mender' && target.side === 'hero' &&
      target !== unit && target.hp < target.maxHp &&
      manhattan(unit.x, unit.y, target.x, target.y) >= 1 &&
      manhattan(unit.x, unit.y, target.x, target.y) <= 2) {
    state.forecast = { heal: Math.min(12, target.maxHp - target.hp),
      attacker: unit, defender: target };
  }
}

async function playerMoveTo(node) {
  const unit = state.activeUnit;
  state.busy = true;
  state.forecast = null;
  state.pathPreview = null;
  await animateMoveAlongPath(unit, node.path);
  if (state.scoutBonusMove) state.scoutBonusMove = false;
  else state.movedThisActivation = true;
  state.busy = false;
  computeOverlays(unit);
  maybeAutoEnd();
}

async function playerActOn(target) {
  const unit = state.activeUnit;
  state.busy = true;
  state.forecast = null;
  state.aoePreview = null;
  if (unit.classId === 'mender' && target.side === 'hero') {
    await performHeal(unit, target);
  } else {
    await performStrike(unit, target, false);
  }
  state.actionUsed = true;
  state.busy = false;
  if (checkBattleEnd()) return;
  if (unit.classId === 'scout' && target.side === 'foe') {
    state.scoutBonusMove = true;
    logBattle('Pip slips away — move again, then end activation.', '#ffe9a8');
    computeOverlays(unit);
    return;
  }
  computeOverlays(unit);
  maybeAutoEnd();
}

function maybeAutoEnd() {
  if (state.movedThisActivation && state.actionUsed && !state.scoutBonusMove) {
    setTimeout(() => { if (state.activeUnit) endActivation(); }, 350);
  }
}

function onClick(tile) {
  ensureAudio();
  if (state.help) { state.help = false; return; }
  if (state.screen === 'title') {
    if (pointInButton(tile.px, tile.py, BUTTONS.startBattle)) {
      sfx.turnBell();
      startMap(state.mapIndex);
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (pointInButton(tile.px, tile.py, BUTTONS.help)) { state.help = true; return; }
  const unit = state.activeUnit;
  if (!unit || unit.side !== 'hero' || state.busy) return;
  if (pointInButton(tile.px, tile.py, BUTTONS.endActivation) ||
      pointInButton(tile.px, tile.py, BUTTONS.waitUnit)) {
    endActivation();
    return;
  }
  if (tile.tx < 0) return;
  const target = unitAt(state.units, tile.tx, tile.ty);
  if (target && target !== unit && !state.actionUsed &&
      ((target.side === 'foe' &&
        inWeaponBand(state, unit, unit.x, unit.y, target.x, target.y)) ||
       (unit.classId === 'mender' && target.side === 'hero' &&
        target.hp < target.maxHp &&
        manhattan(unit.x, unit.y, target.x, target.y) >= 1 &&
        manhattan(unit.x, unit.y, target.x, target.y) <= 2))) {
    playerActOn(target);
    return;
  }
  if (target) { state.selected = target; sfx.select(); return; }
  const node = state.reach && state.reach.get(tileKey(tile.tx, tile.ty));
  if (node && node.path.length > 1) playerMoveTo(node);
}

function onKey(key) {
  ensureAudio();
  const lower = key.toLowerCase();
  if (lower === 'm') { toggleMute(); return; }
  if (lower === 'h') { state.help = !state.help; return; }
  if (state.help) return;
  if (state.screen === 'title') {
    if (key === '1' || key === '2' || key === '3') {
      state.difficulty = DIFFICULTIES[Number(key) - 1];
    } else if (key === 'ArrowLeft') {
      state.mapIndex = (state.mapIndex + MAPS.length - 1) % MAPS.length;
      state.map = MAPS[state.mapIndex];
    } else if (key === 'ArrowRight') {
      state.mapIndex = (state.mapIndex + 1) % MAPS.length;
      state.map = MAPS[state.mapIndex];
    } else if (key === 'Enter' || key === ' ') {
      startMap(state.mapIndex);
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'Enter' || key === ' ') {
      if (state.phase === 'won' && state.mapIndex < MAPS.length - 1) {
        startMap(state.mapIndex + 1, true);
      } else startMap(0);
    }
    return;
  }
  if (lower === 'r') { startMap(state.mapIndex); return; }
  const unit = state.activeUnit;
  if (!unit || unit.side !== 'hero' || state.busy) return;
  if (key === 'Enter' || key === ' ' || lower === 'w') endActivation();
  else if (key === 'Tab') {
    const heroes = livingUnits(state.units, 'hero');
    const idx = heroes.indexOf(state.selected);
    state.selected = heroes[(idx + 1) % heroes.length];
    sfx.select();
  }
}

// Posed states for screenshots: real game state, staged mid-battle so the
// cover shows grid, overlays, turn order, forecast and enemy force at once.
function placeUnit(classId, nth, x, y, hp) {
  const unit = state.units.filter((u) => u.classId === classId)[nth || 0];
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp) unit.hp = hp;
  return unit;
}

function stagePose(name) {
  state.posed = true;
  if (name === 'cover') {
    startMap(0);
    state.round = 3;
    placeUnit('warden', 0, 4, 4, 29);
    placeUnit('lancer', 0, 6, 3, 22);
    const wren = placeUnit('archer', 0, 5, 2, 21);
    placeUnit('pyre', 0, 3, 5, 16);
    placeUnit('mender', 0, 4, 5, 22);
    const pip = placeUnit('scout', 0, 6, 5, 18);
    const target = placeUnit('husk', 0, 9, 2, 14);
    placeUnit('husk', 1, 7, 4, 20);
    placeUnit('spitter', 0, 10, 3, 16);
    const shade = placeUnit('shade', 0, 9, 6, 12);
    placeUnit('husk', 2, 7, 6, 9);
    placeUnit('brute', 0, 10, 4, 34);
    shade.acted = true; pip.acted = true;
    state.activeUnit = wren;
    state.selected = wren;
    state.phase = 'hero';
    state.movedThisActivation = false;
    state.actionUsed = false;
    computeOverlays(wren);
    logBattle('Sella charges the Husk for 11 — charge +4!', '#a8ffb0');
    logBattle('Shade slips Pip (70%, rolled 81) — mist veil slipped it.', '#9fb8aa');
    logBattle('Wren takes the Bell Hill: range 4, +15 hit.', '#ffd678');
    updateHover({ tx: target.x, ty: target.y, px: 0, py: 0 });
  } else if (name === 'aoe') {
    startMap(1);
    state.round = 2;
    placeUnit('warden', 0, 3, 7, 31);
    placeUnit('lancer', 0, 3, 6, 24);
    placeUnit('archer', 0, 2, 7, 21);
    const odile = placeUnit('pyre', 0, 4, 6, 19);
    placeUnit('mender', 0, 2, 8, 20);
    placeUnit('scout', 0, 4, 8, 23);
    const target = placeUnit('husk', 0, 6, 6, 17);
    placeUnit('brute', 0, 7, 6, 38);
    placeUnit('spitter', 0, 5, 6, 13);
    placeUnit('shade', 0, 6, 7, 17);
    placeUnit('husk', 1, 9, 4, 20);
    placeUnit('spitter', 1, 8, 2, 16);
    placeUnit('shade', 1, 10, 3, 11);
    placeUnit('husk', 2, 9, 7, 20);
    state.activeUnit = odile;
    state.selected = odile;
    state.phase = 'hero';
    state.movedThisActivation = false;
    state.actionUsed = false;
    computeOverlays(odile);
    logBattle('Wraiths cluster in the flooded nave…', '#ffb84d');
    logBattle('Odile: “One ember, four neighbours.”', '#ffd678');
    updateHover({ tx: target.x, ty: target.y, px: 0, py: 0 });
  } else if (name === 'enemy') {
    startMap(2);
    state.round = 4;
    placeUnit('warden', 0, 6, 4, 24);
    placeUnit('lancer', 0, 6, 3, 19);
    placeUnit('archer', 0, 3, 2, 15);
    placeUnit('pyre', 0, 3, 5, 12);
    placeUnit('mender', 0, 5, 5, 22);
    placeUnit('scout', 0, 7, 5, 14);
    placeUnit('husk', 0, 8, 3, 8);
    placeUnit('spitter', 0, 9, 2, 16);
    placeUnit('shade', 0, 8, 5, 10);
    placeUnit('brute', 0, 9, 5, 29);
    placeUnit('husk', 1, 8, 6, 20);
    placeUnit('spitter', 1, 10, 3, 9);
    placeUnit('shade', 1, 9, 7, 17);
    placeUnit('husk', 2, 10, 6, 13);
    const captain = placeUnit('captain', 0, 8, 4, 39);
    state.activeUnit = captain;
    state.selected = captain;
    state.phase = 'foe';
    clearOverlays();
    logBattle('Wren misses the Shade (63%, rolled 77) — mist veil slipped it.', '#9fb8aa');
    logBattle('Sella charges the Husk for 12 CRIT — charge +4!', '#a8ffb0');
    logBattle('The Drowned Captain rings the harbour bell…', '#ff9a8a');
    addFloater(8, 3, 'CRIT −12', '#ffb84d', 28);
    addFloater(8, 5, 'MISS — mist veil', '#cfe3d8', 19);
    addFloater(6, 4, 'guard −3', '#8fd0ff', 18);
    const [x0, y0] = tileCenter(8, 4);
    const [x1, y1] = tileCenter(6, 4);
    state.projectiles.push({ x0, y0: y0 - 18, x1, y1: y1 - 18, t: 0.55,
      color: '#ff5a7a', radius: 6 });
    burstParticles(8, 3, '#ffd678', 16);
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt * 2.4);
  }

  ctx.fillStyle = '#0a1418';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state, now);
  } else {
    drawTopBar(ctx, state);
    drawBoard(ctx, state, now);
    drawOverlays(ctx, state, now);
    drawUnits(ctx, state, now);
    drawProjectiles(ctx, state);
    drawParticles(ctx, state);
    drawFloaters(ctx, state);
    drawTurnOrderRail(ctx, state, now);
    drawUnitCard(ctx, state);
    drawForecastPanel(ctx, state);
    drawBattleLog(ctx, state);
    drawButtons(ctx, state);
    if (state.phase === 'won' || state.phase === 'lost') {
      drawEndScreen(ctx, state, now);
    }
  }
  if (state.help) drawHelpOverlay(ctx);
  requestAnimationFrame(frame);
}

attachInput(canvas, { onHover: updateHover, onClick, onKey });
window.EMBERWATCH = { state, startMap, summary };
const pose = params.get('pose');
if (pose && pose !== 'title') stagePose(pose);
else if (state.auto) startMap(0);
requestAnimationFrame(frame);
