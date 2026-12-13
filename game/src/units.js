// units.js — building units from class tables and ordering their turns.

import { CLASSES, HERO_NAMES } from './config.js';

let nextUnitId = 1;

export function makeUnit(classId, x, y, difficulty) {
  const base = CLASSES[classId];
  const foe = base.side === 'foe';
  const hp = Math.round(base.hp * (foe ? difficulty.foeHp : 1));
  return {
    id: nextUnitId++,
    classId,
    name: foe ? base.name : HERO_NAMES[classId] + ' the ' + base.name,
    shortName: foe ? base.name : HERO_NAMES[classId],
    side: base.side,
    x, y, drawX: x, drawY: y,
    hp, maxHp: hp,
    move: base.move,
    atk: base.atk + (foe ? difficulty.foeAtk : 0),
    def: base.def, spd: base.spd, acc: base.acc,
    minR: base.minR, maxR: base.maxR,
    acted: false, movedTiles: 0, flash: 0, lunge: 0, lungeDir: [0, 0],
    facing: foe ? -1 : 1,
  };
}

export function spawnArmies(map, difficulty) {
  const units = [];
  for (const [cls, x, y] of map.heroes) units.push(makeUnit(cls, x, y, difficulty));
  for (const [cls, x, y] of map.foes) units.push(makeUnit(cls, x, y, difficulty));
  return units;
}

export function livingUnits(units, side) {
  return units.filter((u) => u.hp > 0 && (!side || u.side === side));
}

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// The Initiative Rail: fastest first, heroes win ties, then by name so the
// order is stable and readable before anyone commits.
export function initiativeOrder(units) {
  return livingUnits(units).slice().sort((a, b) =>
    b.spd - a.spd ||
    (a.side === b.side ? 0 : a.side === 'hero' ? -1 : 1) ||
    a.name.localeCompare(b.name));
}

export function classOf(unit) {
  return CLASSES[unit.classId];
}

export function hpFraction(unit) {
  return Math.max(0, unit.hp) / unit.maxHp;
}
