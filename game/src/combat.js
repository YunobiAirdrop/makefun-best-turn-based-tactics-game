// combat.js — movement reach, weapon bands, Forecast Before Fire, and
// resolving a strike so the log can say exactly why it hit or missed.

import { COLS, ROWS } from './config.js';
import { evadeOn, isPassable, moveCostInto, onHill, tileKey } from './terrain.js';
import { unitAt } from './units.js';
import { rollPercent } from './rng.js';

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// Dijkstra over terrain costs; occupied tiles block, allies may be passed
// through but not stopped on. Returns Map key -> {x,y,cost,path}.
export function reachableTiles(state, unit) {
  const start = { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] };
  const best = new Map([[tileKey(unit.x, unit.y), start]]);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (!isPassable(state.map, nx, ny)) continue;
      const occupant = unitAt(state.units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + moveCostInto(state.map, nx, ny);
      if (cost > unit.move) continue;
      const key = tileKey(nx, ny);
      if (best.has(key) && best.get(key).cost <= cost) continue;
      const node = { x: nx, y: ny, cost, path: [...cur.path, [nx, ny]] };
      best.set(key, node);
      queue.push(node);
    }
  }
  for (const [key, node] of best) {
    const occupant = unitAt(state.units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(key);
  }
  return best;
}

export function effectiveMaxRange(state, unit, fromX, fromY) {
  const ranged = unit.maxR >= 2;
  return unit.maxR + (ranged && onHill(state.map, fromX, fromY) ? 1 : 0);
}

export function inWeaponBand(state, unit, fromX, fromY, tx, ty) {
  const d = manhattan(fromX, fromY, tx, ty);
  return d >= unit.minR && d <= effectiveMaxRange(state, unit, fromX, fromY);
}

// Every tile the unit could strike after moving (red overlay), and the
// tiles it can strike from where it stands (brighter red).
export function threatTiles(state, unit, reach) {
  const threat = new Set();
  for (const node of reach.values()) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (inWeaponBand(state, unit, node.x, node.y, x, y)) threat.add(tileKey(x, y));
    }
  }
  return threat;
}

export function guardReduction(state, defender) {
  if (defender.classId === 'warden') return 0;
  const guarded = state.units.some((u) => u.hp > 0 && u.classId === 'warden' &&
    u.side === defender.side && manhattan(u.x, u.y, defender.x, defender.y) === 1);
  return guarded ? 3 : 0;
}

// The forecast the player reads before confirming: hit %, damage, crit
// chance, and what the counter will do back. No hidden numbers.
export function forecastAttack(state, attacker, defender, fromX, fromY, movedTiles) {
  const hillBonus = attacker.maxR >= 2 && onHill(state.map, fromX, fromY) ? 15 : 0;
  const cover = evadeOn(state.map, defender.x, defender.y);
  const veil = defender.classId === 'shade' ? 25 : 0;
  const hit = Math.max(35, Math.min(98, attacker.acc + hillBonus - cover - veil));
  const charge = attacker.classId === 'lancer' && movedTiles >= 3 ? 4 : 0;
  const guard = guardReduction(state, defender);
  const damage = Math.max(1, attacker.atk + charge - defender.def - guard);
  const crit = Math.max(0, Math.min(30, 5 + (attacker.spd - defender.spd) * 2));
  let counter = null;
  if (inWeaponBand(state, defender, defender.x, defender.y, fromX, fromY)) {
    const cHill = defender.maxR >= 2 && onHill(state.map, defender.x, defender.y) ? 15 : 0;
    const cCover = evadeOn(state.map, fromX, fromY);
    const cVeil = attacker.classId === 'shade' ? 25 : 0;
    counter = {
      hit: Math.max(35, Math.min(98, defender.acc + cHill - cCover - cVeil)),
      damage: Math.max(1, defender.atk - attacker.def -
        (attacker.classId === 'warden' ? 0 : guardReduction(state, attacker))),
    };
  }
  return { hit, damage, crit, counter, charge, guard, cover, veil, hillBonus };
}

export function missReason(forecast, roll) {
  if (forecast.cover >= 20) return 'pines swallowed it';
  if (forecast.veil) return 'mist veil slipped it';
  if (forecast.cover > 0) return 'high ground spoiled the aim';
  return roll > 92 ? 'a gust off the harbour' : 'it went wide';
}

// One strike. Returns an event the renderer/log turn into feedback.
export function resolveStrike(state, attacker, defender, fromX, fromY, movedTiles) {
  const f = forecastAttack(state, attacker, defender, fromX, fromY, movedTiles);
  const roll = rollPercent(state.rng);
  if (roll > f.hit) {
    return { kind: 'miss', attacker, defender, forecast: f, roll,
      reason: missReason(f, roll) };
  }
  const critRoll = rollPercent(state.rng);
  const crit = critRoll <= f.crit;
  const damage = crit ? Math.round(f.damage * 1.5) : f.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  return { kind: crit ? 'crit' : 'hit', attacker, defender, forecast: f,
    roll, damage, killed: defender.hp <= 0 };
}
