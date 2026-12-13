// Emberline Tactics — the rules engine: movement ranges, combat,
// counterattacks, skills, the enemy phase and win/lose. No drawing and
// no browser in here except the seeded random stream it is handed, so
// the same seed always fights the same battle and Node can simulate it.
import { COLS, ROWS, TERRAIN, MAP_ROWS, PHASE_PLAYER, PHASE_ENEMY, MAX_ROUNDS, CRIT_CHANCE, EMBER_BONUS } from './config.js';
import { CLASSES, buildArmies } from './units.js';

const CHAR_TERRAIN = { '.': 'plain', F: 'forest', H: 'hill', E: 'ember', '~': 'water', '#': 'wall' };
export const key = (col, row) => `${col},${row}`;
export const inBounds = (col, row) => col >= 0 && row >= 0 && col < COLS && row < ROWS;
export const dist = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

export function terrainAt(col, row) {
  if (!inBounds(col, row)) return TERRAIN.wall;
  return TERRAIN[CHAR_TERRAIN[MAP_ROWS[row][col]] ?? 'plain'];
}

export function createWorld(random) {
  const { players, enemies } = buildArmies();
  const state = {
    units: [...players, ...enemies],
    phase: PHASE_PLAYER,
    round: 1,
    over: false,
    winner: null,
    log: ['The Emberline company crosses at dawn. Break the Ash host!'],
    kills: 0,
    lastCombat: null,
  };

  const unitAt = (col, row) => state.units.find((u) => u.alive && u.col === col && u.row === row) ?? null;
  const alive = (side) => state.units.filter((u) => u.alive && u.side === side);

  function logLine(line) {
    state.log.push(line);
    if (state.log.length > 7) state.log.shift();
  }

  // Dijkstra over terrain costs from the unit's tile; enemy-occupied
  // tiles block, allied tiles may be passed but not stopped on.
  function moveRange(unit) {
    const costs = new Map([[key(unit.col, unit.row), 0]]);
    const frontier = [{ col: unit.col, row: unit.row, cost: 0 }];
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const cur = frontier.shift();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = cur.col + dc, r = cur.row + dr;
        if (!inBounds(c, r)) continue;
        const t = terrainAt(c, r);
        if (!t.passable) continue;
        const occ = unitAt(c, r);
        if (occ && occ.side !== unit.side) continue;
        const next = cur.cost + t.moveCost;
        if (next > unit.move) continue;
        const k = key(c, r);
        if (costs.has(k) && costs.get(k) <= next) continue;
        costs.set(k, next);
        frontier.push({ col: c, row: r, cost: next });
      }
    }
    const stops = new Map();
    for (const [k, cost] of costs) {
      const [c, r] = k.split(',').map(Number);
      const occ = unitAt(c, r);
      if (!occ || occ === unit) stops.set(k, cost);
    }
    return stops;
  }

  // Every tile the unit could strike from where it stands now.
  function attackTiles(unit) {
    const tiles = new Set();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const d = Math.abs(c - unit.col) + Math.abs(r - unit.row);
      if (d >= unit.minRange && d <= unit.maxRange) tiles.add(key(c, r));
    }
    return tiles;
  }

  function forecast(attacker, defender) {
    const atkTerrain = terrainAt(attacker.col, attacker.row);
    const defTerrain = terrainAt(defender.col, defender.row);
    let might = attacker.might + (atkTerrain.id === 'ember' ? EMBER_BONUS : 0);
    const damage = Math.max(0, might - defTerrain.def);
    const hit = Math.max(35, 100 - defTerrain.avoid);
    const counterDist = Math.abs(attacker.col - defender.col) + Math.abs(attacker.row - defender.row);
    const canCounter = counterDist >= defender.minRange && counterDist <= defender.maxRange;
    const counterDamage = canCounter ? Math.max(0, defender.might - terrainAt(attacker.col, attacker.row).def) : 0;
    return { damage, hit, counterDamage, canCounter };
  }

  // One strike: hit roll, crit roll, damage, death. Returns true if it landed.
  function strike(attacker, defender, label) {
    const f = forecast(attacker, defender);
    const roll = Math.floor(random() * 100);
    if (roll >= f.hit) {
      logLine(`${label}: ${attacker.name} misses ${defender.name} (${f.hit}% hit).`);
      state.lastCombat = { attacker: attacker.name, defender: defender.name, damage: 0, missed: true };
      return false;
    }
    const crit = Math.floor(random() * 100) < CRIT_CHANCE;
    const dmg = crit ? f.damage * 2 : f.damage;
    defender.hp -= dmg;
    logLine(`${label}: ${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}`);
    state.lastCombat = { attacker: attacker.name, defender: defender.name, damage: dmg, crit };
    if (defender.hp <= 0) {
      defender.hp = 0;
      defender.alive = false;
      if (defender.side === 'enemy') state.kills += 1;
      logLine(`${defender.name} falls!`);
    }
    return true;
  }

  function checkEnd() {
    if (state.over) return;
    if (alive('enemy').length === 0) { state.over = true; state.winner = 'player'; logLine('Victory! The Ash host is broken.'); }
    else if (alive('player').length === 0) { state.over = true; state.winner = 'enemy'; logLine('Defeat. The Emberline is scattered.'); }
    else if (state.round > MAX_ROUNDS) { state.over = true; state.winner = 'enemy'; logLine('Defeat. Dawn of the next day finds the crossing lost.'); }
  }

  // A full attack action: the strike, then a counterattack if the
  // defender survives and the attacker is inside its range band.
  function attack(attacker, defender) {
    if (attacker.acted || state.over) return false;
    const d = dist(attacker, defender);
    if (d < attacker.minRange || d > attacker.maxRange) return false;
    strike(attacker, defender, attacker.side === 'player' ? 'Player' : 'Enemy');
    if (defender.alive) {
      const f = forecast(attacker, defender);
      if (f.canCounter) strike(defender, attacker, 'Counter');
    }
    attacker.acted = true;
    checkEnd();
    return true;
  }

  // Skills, once per battle each: Cleave also wounds a second adjacent
  // foe, Volley strikes at +1 range, Ember Nova burns every adjacent
  // foe, Sprint grants +2 move for this activation instead of attacking.
  function useSkill(unit, target) {
    if (unit.acted || unit.skillUsed || state.over) return false;
    const skill = CLASSES[unit.classId].skill;
    if (skill === 'Sprint') {
      unit.move += 2; unit.skillUsed = true;
      logLine(`${unit.name} sprints — move is now ${unit.move} this turn. (Recompute range by reselecting.)`);
      return true; // not acted: the unit may still move and strike
    }
    if (!target) return false;
    const d = dist(unit, target);
    if (skill === 'Volley') {
      if (d < unit.minRange || d > unit.maxRange + 1) return false;
      unit.skillUsed = true;
      strike(unit, target, 'Volley');
      unit.acted = true;
    } else if (skill === 'Cleave') {
      if (d !== 1) return false;
      unit.skillUsed = true;
      strike(unit, target, 'Cleave');
      const other = alive(target.side).find((u) => u !== target && dist(unit, u) === 1);
      if (other) strike(unit, other, 'Cleave');
      unit.acted = true;
    } else if (skill === 'Ember Nova') {
      if (d < 1 || d > unit.maxRange) return false;
      unit.skillUsed = true;
      // The nova bursts on the target and burns every foe beside the caster.
      const burned = new Set(alive(target.side).filter((u) => dist(unit, u) <= 1));
      burned.add(target);
      for (const foe of burned) if (foe.alive) strike(unit, foe, 'Nova');
      unit.acted = true;
    }
    checkEnd();
    return true;
  }

  function moveUnit(unit, col, row) {
    if (unit.acted || state.over) return false;
    const range = moveRange(unit);
    if (!range.has(key(col, row))) return false;
    unit.movedTo = { col: unit.col, row: unit.row };
    unit.col = col; unit.row = row;
    return true;
  }

  function waitUnit(unit) { if (!unit.acted) { unit.acted = true; } }

  function beginPhase(side) {
    state.phase = side;
    for (const u of state.units) if (u.side === side) { u.acted = false; u.movedTo = null; }
    if (side === PHASE_PLAYER) logLine(`— Round ${state.round}: your move. —`);
  }

  function endPlayerPhase() {
    if (state.over) return;
    beginPhase(PHASE_ENEMY);
    runEnemyPhase();
    if (state.over) return;
    state.round += 1;
    beginPhase(PHASE_PLAYER);
    checkEnd();
  }

  // Enemy AI: each foe walks its range toward the weakest reachable
  // player, then strikes the weakest target inside its range band.
  function runEnemyPhase() {
    for (const foe of alive('enemy')) {
      if (state.over) return;
      if (!foe.alive) continue;
      const targets = alive('player');
      if (!targets.length) return;
      // Best destination: minimise distance to the nearest player, then prefer a tile it can strike from.
      const range = moveRange(foe);
      let best = { col: foe.col, row: foe.row, score: Infinity };
      for (const k of range.keys()) {
        const [c, r] = k.split(',').map(Number);
        const probe = { col: c, row: r };
        const nearest = Math.min(...targets.map((t) => Math.abs(t.col - c) + Math.abs(t.row - r)));
        const canHit = targets.some((t) => { const d = Math.abs(t.col - c) + Math.abs(t.row - r); return d >= foe.minRange && d <= foe.maxRange; });
        const score = nearest * 10 - (canHit ? 5 : 0) + (terrainAt(c, r).id === 'forest' ? -1 : 0);
        if (score < best.score) best = { col: c, row: r, score };
      }
      foe.col = best.col; foe.row = best.row;
      const inRange = alive('player').filter((t) => { const d = dist(foe, t); return d >= foe.minRange && d <= foe.maxRange; });
      if (inRange.length) {
        inRange.sort((a, b) => a.hp - b.hp);
        attack(foe, inRange[0]);
      } else {
        foe.acted = true;
      }
    }
  }

  return { state, unitAt, alive, moveRange, attackTiles, forecast, attack, useSkill, moveUnit, waitUnit, endPlayerPhase, terrainAt };
}
