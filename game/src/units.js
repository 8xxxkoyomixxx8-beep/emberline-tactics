// Emberline Tactics — the two armies: class tables and starting rosters.
// Classes carry move, weapon range band and might; rosters place the
// units on the map. The engine in world.js owns what they do.
export const CLASSES = {
  knight: { id: 'knight', name: 'Knight', hp: 34, move: 4, minRange: 1, maxRange: 1, might: 10, skill: 'Cleave',    color: '#4fc3f7', mark: 'K' },
  archer: { id: 'archer', name: 'Archer', hp: 24, move: 4, minRange: 2, maxRange: 3, might: 8,  skill: 'Volley',    color: '#7ee787', mark: 'A' },
  mage:   { id: 'mage',   name: 'Mage',   hp: 22, move: 3, minRange: 1, maxRange: 2, might: 11, skill: 'Ember Nova', color: '#d2a8ff', mark: 'M' },
  scout:  { id: 'scout',  name: 'Scout',  hp: 26, move: 6, minRange: 1, maxRange: 1, might: 8,  skill: 'Sprint',    color: '#f2c94c', mark: 'S' },
  raider: { id: 'raider', name: 'Ash Raider', hp: 22, move: 4, minRange: 1, maxRange: 1, might: 7,  skill: 'Cleave', color: '#e5534b', mark: 'R' },
  hexer:  { id: 'hexer',  name: 'Ash Hexer',  hp: 16, move: 3, minRange: 1, maxRange: 2, might: 8,  skill: 'Ember Nova', color: '#ff7b72', mark: 'H' },
  bowman: { id: 'bowman', name: 'Ash Bowman', hp: 18, move: 4, minRange: 2, maxRange: 3, might: 6,  skill: 'Volley', color: '#ffa198', mark: 'B' },
  warden: { id: 'warden', name: 'Ash Warden', hp: 36, move: 3, minRange: 1, maxRange: 2, might: 10, skill: 'Ember Nova', color: '#ff3b30', mark: 'W' },
};

// [classId, name, col, row] — the Emberline company enters from the west.
export const PLAYER_ROSTER = [
  ['knight', 'Bram', 0, 3],
  ['archer', 'Lio', 0, 2],
  ['mage', 'Sera', 0, 5],
  ['scout', 'Wren', 1, 4],
];

// The Ash host holds the east bank; the Warden is the force to break.
export const ENEMY_ROSTER = [
  ['raider', 'Raider', 9, 2],
  ['raider', 'Raider', 9, 5],
  ['bowman', 'Bowman', 10, 3],
  ['hexer', 'Hexer', 10, 5],
  ['raider', 'Raider', 8, 4],
  ['warden', 'The Ash Warden', 10, 4],
];

let nextId = 1;
export function makeUnit(side, classId, name, col, row) {
  const cls = CLASSES[classId];
  return {
    id: nextId++, side, classId, name,
    col, row, hp: cls.hp, maxHp: cls.hp,
    move: cls.move, minRange: cls.minRange, maxRange: cls.maxRange, might: cls.might,
    acted: false, movedTo: null, skillUsed: false, alive: true,
  };
}

export function buildArmies() {
  nextId = 1;
  const players = PLAYER_ROSTER.map(([c, n, x, y]) => makeUnit('player', c, n, x, y));
  const enemies = ENEMY_ROSTER.map(([c, n, x, y]) => makeUnit('enemy', c, n, x, y));
  return { players, enemies };
}
