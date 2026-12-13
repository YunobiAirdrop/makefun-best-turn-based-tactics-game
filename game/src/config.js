// config.js — EMBERWATCH board geometry, the 11 unit classes, 3 maps.
// Every number the forecast panel shows comes from these tables.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_X = 16;
export const BOARD_Y = 92;
export const PANEL_X = 800;
export const PANEL_W = 464;

// Lantern-Keepers (player) and tide-wraiths (enemy). spd drives the
// initiative rail; minR/maxR is the weapon band in Manhattan tiles.
export const CLASSES = {
  warden: { name: 'Warden', side: 'hero', hp: 34, move: 4, atk: 9, def: 5, spd: 4,
    acc: 92, minR: 1, maxR: 1, color: '#e8b34b', dark: '#8a5a1d', weapon: 'Bulwark Mace',
    ability: 'Aegis Guard: adjacent allies take −3 damage', shape: 'shield' },
  lancer: { name: 'Lancer', side: 'hero', hp: 27, move: 6, atk: 11, def: 3, spd: 7,
    acc: 90, minR: 1, maxR: 1, color: '#e0643c', dark: '#7e2f16', weapon: 'Tide Lance',
    ability: 'Breaker Charge: +4 damage after moving 3+ tiles', shape: 'lance' },
  archer: { name: 'Archer', side: 'hero', hp: 21, move: 5, atk: 10, def: 2, spd: 8,
    acc: 88, minR: 2, maxR: 3, color: '#5fae5a', dark: '#2c5a2a', weapon: 'Gullwing Bow',
    ability: 'High Ground: hills grant +1 range, +15 hit', shape: 'bow' },
  pyre: { name: 'Pyre', side: 'hero', hp: 19, move: 4, atk: 12, def: 1, spd: 6,
    acc: 86, minR: 1, maxR: 2, color: '#b45fd6', dark: '#5d2a78', weapon: 'Ember Orb',
    ability: 'Cinder Burst: hits target tile + all 4 neighbours', shape: 'staff' },
  mender: { name: 'Mender', side: 'hero', hp: 22, move: 5, atk: 7, def: 2, spd: 6,
    acc: 90, minR: 1, maxR: 2, color: '#4fb8c9', dark: '#1f5f6e', weapon: 'Salt Bell',
    ability: 'Mend: heal an ally for 12 HP at range 1–2', shape: 'bell' },
  scout: { name: 'Scout', side: 'hero', hp: 23, move: 7, atk: 9, def: 2, spd: 10,
    acc: 94, minR: 1, maxR: 1, color: '#d8c95a', dark: '#7a6a1e', weapon: 'Twin Hooks',
    ability: 'Slip Away: may move again after attacking', shape: 'hood' },
  husk: { name: 'Husk', side: 'foe', hp: 20, move: 5, atk: 9, def: 2, spd: 5,
    acc: 84, minR: 1, maxR: 1, color: '#7d8aa0', dark: '#3c4658', weapon: 'Drowned Claws',
    ability: 'Shambles toward the nearest lantern', shape: 'husk' },
  spitter: { name: 'Spitter', side: 'foe', hp: 16, move: 4, atk: 10, def: 1, spd: 6,
    acc: 85, minR: 2, maxR: 2, color: '#6fae7e', dark: '#2f5a3c', weapon: 'Brine Spit',
    ability: 'Keeps exactly 2 tiles away and spits', shape: 'spitter' },
  brute: { name: 'Brute', side: 'foe', hp: 40, move: 4, atk: 13, def: 4, spd: 3,
    acc: 82, minR: 1, maxR: 1, color: '#a05a6e', dark: '#55283a', weapon: 'Anchor Fist',
    ability: 'Slow, huge, hits like a falling anchor', shape: 'brute' },
  shade: { name: 'Shade', side: 'foe', hp: 17, move: 7, atk: 10, def: 1, spd: 11,
    acc: 90, minR: 1, maxR: 1, color: '#5a6ee0', dark: '#232c66', weapon: 'Cold Knife',
    ability: 'Mist Veil: +25 evade everywhere', shape: 'shade' },
  captain: { name: 'Drowned Captain', side: 'foe', hp: 46, move: 5, atk: 14, def: 5, spd: 7,
    acc: 90, minR: 1, maxR: 2, color: '#c9405e', dark: '#5e1626', weapon: 'Harbour Hook',
    ability: 'Commands the tide; range 1–2, very hard to drop', shape: 'captain' },
};

export const HERO_NAMES = {
  warden: 'Bram', lancer: 'Sella', archer: 'Wren',
  pyre: 'Odile', mender: 'Tomas', scout: 'Pip',
};

// Terrain glyphs: . plain  F forest  H hill  W water  # ruin wall  S shrine
export const MAPS = [
  {
    name: 'Map 1 · Gullwick Causeway',
    sub: 'The tide took the road. Hold the shrine, rout 6 wraiths.',
    rows: [
      '....FF..W...',
      '.FF....WW..F',
      '....HH.W....',
      '..F.HH.....F',
      '....S....#.F',
      '..F.....WW..',
      '....FF..W...',
      '.H......W.F.',
      '....F...W...',
    ],
    heroes: [['warden', 1, 4], ['lancer', 1, 3], ['archer', 0, 4],
      ['pyre', 0, 5], ['mender', 1, 5], ['scout', 2, 4]],
    foes: [['husk', 9, 2], ['husk', 10, 5], ['spitter', 11, 3],
      ['shade', 9, 6], ['husk', 8, 4], ['brute', 11, 4]],
  },
  {
    name: 'Map 2 · The Flooded Chapel',
    sub: 'Pews under black water. 8 wraiths, one of them fast.',
    rows: [
      '.FF..##...F.',
      '....#..#....',
      '..F.#SS#..H.',
      '....#..#....',
      '.H...W....F.',
      '....WWWW....',
      '..F..WW..F..',
      '.FF......HH.',
      '....F..F....',
    ],
    heroes: [['warden', 1, 7], ['lancer', 2, 8], ['archer', 0, 7],
      ['pyre', 1, 8], ['mender', 0, 8], ['scout', 2, 7]],
    foes: [['husk', 5, 1], ['spitter', 6, 1], ['shade', 10, 2],
      ['husk', 9, 4], ['brute', 6, 3], ['spitter', 3, 3],
      ['shade', 10, 6], ['husk', 8, 7]],
  },
  {
    name: 'Map 3 · Harbour of Bells',
    sub: 'The Drowned Captain rings the last bell. Rout all 9.',
    rows: [
      'F...WW...F..',
      '..H.WW..H...',
      '....WW..#...',
      '.FF.WW.#.F..',
      '....S...#...',
      '..F.WW......',
      '.H..WW..FF..',
      '....WW....H.',
      'F...WW..F...',
    ],
    heroes: [['warden', 1, 4], ['lancer', 2, 3], ['archer', 0, 3],
      ['pyre', 0, 5], ['mender', 1, 5], ['scout', 2, 5]],
    foes: [['husk', 7, 2], ['spitter', 9, 1], ['shade', 9, 4],
      ['brute', 10, 5], ['husk', 7, 6], ['spitter', 11, 3],
      ['shade', 9, 7], ['husk', 10, 2], ['captain', 11, 4]],
  },
];

export const DIFFICULTIES = [
  { id: 'story', name: 'Story', foeHp: 0.8, foeAtk: -2, note: 'wraiths −20% HP, −2 ATK' },
  { id: 'standard', name: 'Standard', foeHp: 1, foeAtk: 0, note: 'the intended tide' },
  { id: 'brutal', name: 'Brutal', foeHp: 1.25, foeAtk: 2, note: 'wraiths +25% HP, +2 ATK' },
];
