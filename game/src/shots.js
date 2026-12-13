// Emberline Tactics — the screenshot scenes behind ?shot=. Each scene
// plays the real rules with a simple competent autopilot (close with
// the nearest foe, strike the weakest in range, heal nothing, waste
// nothing), so every frame is a battle that really happened on seed 1.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Play one full player phase with the autopilot; returns nothing.
export function autopilotPhase(world) {
  const { state } = world;
  for (const unit of world.alive('player')) {
    if (state.over) return;
    if (!unit.alive || unit.acted) continue;
    // Move: the reachable tile that puts the weakest foe in range at
    // the lowest remaining HP cost — else the tile nearest a foe.
    const range = world.moveRange(unit);
    let best = null;
    for (const k of range.keys()) {
      const [c, r] = k.split(',').map(Number);
      const foes = world.alive('enemy');
      if (!foes.length) break;
      const nearest = Math.min(...foes.map((f) => Math.abs(f.col - c) + Math.abs(f.row - r)));
      const canHit = foes.some((f) => { const d = Math.abs(f.col - c) + Math.abs(f.row - r); return d >= unit.minRange && d <= unit.maxRange; });
      const score = (canHit ? 0 : 100) + nearest;
      if (!best || score < best.score) best = { col: c, row: r, score };
    }
    if (best && (best.col !== unit.col || best.row !== unit.row)) world.moveUnit(unit, best.col, best.row);
    const inRange = world.alive('enemy').filter((f) => { const d = Math.abs(f.col - unit.col) + Math.abs(f.row - unit.row); return d >= unit.minRange && d <= unit.maxRange; });
    if (inRange.length) {
      inRange.sort((a, b) => a.hp - b.hp);
      world.attack(unit, inRange[0]);
    } else {
      world.waitUnit(unit);
    }
  }
  if (!state.over) world.endPlayerPhase();
}

export function stageShot(name, world) {
  const { state } = world;
  if (name === 'start') {
    return { screen: SCREEN_TITLE, selected: null, hoverUnit: null };
  }
  if (name === 'play') {
    autopilotPhase(world); // round 1 fought for real
    const sel = world.alive('player').find((u) => !u.acted) ?? null;
    const foe = sel ? world.alive('enemy').sort((a, b) => (Math.abs(a.col - sel.col) + Math.abs(a.row - sel.row)) - (Math.abs(b.col - sel.col) + Math.abs(b.row - sel.row)))[0] : null;
    return { screen: SCREEN_PLAY, selected: sel, hoverUnit: foe };
  }
  if (name === 'deep') {
    autopilotPhase(world);
    autopilotPhase(world);
    autopilotPhase(world);
    const sel = world.alive('player').find((u) => !u.acted) ?? null;
    const foe = sel ? world.alive('enemy')[0] ?? null : null;
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, selected: sel, hoverUnit: foe };
  }
  if (name === 'end') {
    let guard = 0;
    while (!state.over && guard < 40) { autopilotPhase(world); guard += 1; }
    return { screen: SCREEN_OVER, selected: null, hoverUnit: null };
  }
  return { screen: SCREEN_TITLE, selected: null, hoverUnit: null };
}
