// ai.js — the wraith mind (and the autopilot's): score every reachable
// tile × target by expected damage, kills, healing and danger, then act.

import { forecastAttack, inWeaponBand, manhattan, reachableTiles } from './combat.js';
import { evadeOn } from './terrain.js';
import { livingUnits } from './units.js';

function dangerAt(state, unit, x, y) {
  let danger = 0;
  for (const foe of livingUnits(state.units)) {
    if (foe.side === unit.side) continue;
    const reach = foe.move + foe.maxR;
    if (manhattan(foe.x, foe.y, x, y) <= reach) danger += foe.atk * 0.35;
  }
  return danger;
}

export function chooseActivation(state, unit) {
  const reach = reachableTiles(state, unit);
  const enemies = livingUnits(state.units).filter((u) => u.side !== unit.side);
  const allies = livingUnits(state.units).filter((u) => u.side === unit.side);
  let best = null;

  for (const node of reach.values()) {
    const moved = node.path.length - 1;
    const cover = evadeOn(state.map, node.x, node.y) * 0.12;
    const danger = dangerAt(state, unit, node.x, node.y);
    const caution = unit.hp <= unit.maxHp * 0.35 ? 1.6 : 0.7;

    // Mender: healing a wounded ally outranks a weak bell-tap.
    if (unit.classId === 'mender') {
      for (const ally of allies) {
        if (ally === unit || ally.hp >= ally.maxHp) continue;
        const d = manhattan(node.x, node.y, ally.x, ally.y);
        if (d < 1 || d > 2) continue;
        const healed = Math.min(12, ally.maxHp - ally.hp);
        const score = healed * 2.2 - danger * caution + cover;
        if (!best || score > best.score) {
          best = { score, node, action: 'heal', target: ally };
        }
      }
    }

    for (const foe of enemies) {
      if (!inWeaponBand(state, unit, node.x, node.y, foe.x, foe.y)) continue;
      const f = forecastAttack(state, unit, foe, node.x, node.y, moved);
      let expected = (f.hit / 100) * f.damage;
      if (unit.classId === 'pyre') {
        // Cinder Burst splashes the four neighbours too.
        for (const other of enemies) {
          if (other !== foe && manhattan(other.x, other.y, foe.x, foe.y) === 1) {
            expected += (f.hit / 100) * Math.max(1, f.damage - 3) * 0.8;
          }
        }
      }
      const killBonus = f.damage >= foe.hp ? 26 : 0;
      const focusBonus = (1 - foe.hp / foe.maxHp) * 6;
      const counterRisk = f.counter ? (f.counter.hit / 100) * f.counter.damage * 0.55 : 0;
      const score = expected * 2 + killBonus + focusBonus - counterRisk
        - danger * caution + cover;
      if (!best || score > best.score) {
        best = { score, node, action: 'attack', target: foe };
      }
    }
  }
  if (best && best.score > -4) return best;

  // No shot worth taking: advance toward the nearest enemy (or the shrine
  // if badly hurt), preferring cover on the way.
  const hurt = unit.hp <= unit.maxHp * 0.3;
  let goal = null;
  if (hurt) {
    for (let y = 0; y < state.map.rows.length; y++) {
      const x = state.map.rows[y].indexOf('S');
      if (x >= 0) goal = { x, y };
    }
  }
  if (!goal && enemies.length) {
    goal = enemies.slice().sort((a, b) =>
      manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0];
  }
  let bestNode = null, bestScore = -Infinity;
  for (const node of reach.values()) {
    const dist = goal ? manhattan(node.x, node.y, goal.x, goal.y) : 0;
    const score = -dist * 3 + evadeOn(state.map, node.x, node.y) * 0.15
      - dangerAt(state, unit, node.x, node.y) * (hurt ? 1.2 : 0.3);
    if (score > bestScore) { bestScore = score; bestNode = node; }
  }
  return { score: bestScore, node: bestNode, action: 'wait', target: null };
}
