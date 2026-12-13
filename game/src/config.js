// Emberline Tactics — shared constants: board, terrain, phases, tuning.
// One job: every number the other modules agree on lives here, so the
// engine, the renderer and the staged scenes can never drift apart.
export const COLS = 11;
export const ROWS = 8;
export const TILE = 64;
export const BOARD_X = 24;
export const BOARD_Y = 92;
export const PANEL_X = BOARD_X + COLS * TILE + 24;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Terrain rules. moveCost is paid by ground units entering the tile;
// def is damage soaked while standing there; avoid is the hit penalty
// an attacker suffers against a unit standing there.
export const TERRAIN = {
  plain:  { id: 'plain',  name: 'Plain',      moveCost: 1,  def: 0, avoid: 0,  passable: true,  color: '#3d4a35' },
  forest: { id: 'forest', name: 'Forest',     moveCost: 2,  def: 1, avoid: 15, passable: true,  color: '#274a2e' },
  hill:   { id: 'hill',   name: 'Hill',       moveCost: 2,  def: 1, avoid: 10, passable: true,  color: '#5a5138' },
  ember:  { id: 'ember',  name: 'Ember Vent', moveCost: 1,  def: 0, avoid: 0,  passable: true,  color: '#5c3220' },
  water:  { id: 'water',  name: 'River',      moveCost: 99, def: 0, avoid: 0,  passable: false, color: '#1d3a52' },
  wall:   { id: 'wall',   name: 'Ruins',      moveCost: 99, def: 0, avoid: 0,  passable: false, color: '#3a3a42' },
};

// The fixed battlefield: the Emberline crossing. One char per tile:
// . plain, F forest, H hill, E ember vent, ~ water, # ruins.
export const MAP_ROWS = [
  '..F....H...',
  '.F..~~...F.',
  '....~~..E..',
  '.H..~~.....',
  '.....~~.F..',
  '..E...~~...',
  '.F....H..#.',
  '....F......',
];

export const PHASE_PLAYER = 'player';
export const PHASE_ENEMY = 'enemy';
export const MAX_ROUNDS = 30;
export const CRIT_CHANCE = 12; // percent, rolled on the seeded stream
export const EMBER_BONUS = 3;  // attack bonus while standing on a vent
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
