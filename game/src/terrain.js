// terrain.js — Terrain Truth: every tile changes the plan, in numbers.

import { COLS, ROWS } from './config.js';

export const TERRAIN = {
  '.': { name: 'Causeway Stone', cost: 1, evade: 0, passable: true,
    note: 'open ground' },
  F: { name: 'Drowned Pines', cost: 2, evade: 20, passable: true,
    note: '+20 evade, costs 2 to enter' },
  H: { name: 'Bell Hill', cost: 2, evade: 10, passable: true,
    note: '+10 evade; ranged +1 range, +15 hit; costs 2' },
  W: { name: 'Black Water', cost: 99, evade: 0, passable: false,
    note: 'impassable — wraiths will not cross either' },
  '#': { name: 'Chapel Ruin', cost: 99, evade: 0, passable: false,
    note: 'impassable ruin wall' },
  S: { name: 'Lantern Shrine', cost: 1, evade: 10, passable: true,
    note: 'heals the unit standing here for 6 HP each round' },
};

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

export function terrainAt(map, x, y) {
  if (!inBounds(x, y)) return TERRAIN['#'];
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}

export function glyphAt(map, x, y) {
  return inBounds(x, y) ? map.rows[y][x] : '#';
}

export function isPassable(map, x, y) {
  return terrainAt(map, x, y).passable;
}

export function moveCostInto(map, x, y) {
  return terrainAt(map, x, y).cost;
}

export function evadeOn(map, x, y) {
  return terrainAt(map, x, y).evade;
}

export function onHill(map, x, y) {
  return glyphAt(map, x, y) === 'H';
}

export function onShrine(map, x, y) {
  return glyphAt(map, x, y) === 'S';
}

export function tileKey(x, y) {
  return x + ',' + y;
}
