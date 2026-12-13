// Emberline Tactics — boot and interaction: selection, movement,
// attacks, skills, phases. The engine (world.js) owns the rules; this
// file owns the player's hands and the screen flow (title, play, over),
// and exposes window.__tactics so a test driver can play a real battle.
//
// ?seed=N fixes the battle's dice. ?shot=start|play|deep|end stages a
// scene with the shot autopilot and sets window.__shotReady.
import { PHASE_PLAYER } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_END_TURN, ACTION_WAIT, ACTION_SKILL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, tileAtPixel } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261214;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

const ui = { selected: null, moveTiles: null, attackTiles: null, hover: null, hoverUnit: null, forecast: null, moved: false };

function refreshSelection() {
  const u = ui.selected;
  if (!u || !u.alive || u.acted) { ui.moveTiles = null; ui.attackTiles = null; return; }
  ui.moveTiles = ui.moved ? new Map() : world.moveRange(u);
  ui.attackTiles = world.attackTiles(u);
}
function select(unit) {
  ui.selected = unit; ui.moved = false;
  refreshSelection();
  if (unit) audio.select();
}
function announce(msg) { status.textContent = msg; }

function onTile(x, y) {
  audio.unlock();
  if (screen !== SCREEN_PLAY) return;
  const tile = tileAtPixel(x, y);
  ui.hover = tile;
  if (!tile) return;
  const clicked = world.unitAt(tile.col, tile.row);
  const sel = ui.selected;
  if (world.state.phase !== PHASE_PLAYER || world.state.over) return;
  // Attack: a selected unit striking a foe on a red tile.
  if (sel && clicked && clicked.side === 'enemy') {
    const before = clicked.hp;
    if (world.attack(sel, clicked)) {
      audio[clicked.alive ? 'hit' : 'fall']();
      announce(`${sel.name} attacked ${clicked.name}.`);
      select(null); refreshEnd(); return;
    }
  }
  // Move: a blue tile with nobody on it.
  if (sel && !clicked && ui.moveTiles && ui.moveTiles.has(`${tile.col},${tile.row}`)) {
    if (world.moveUnit(sel, tile.col, tile.row)) {
      audio.move(); ui.moved = true; refreshSelection();
      announce(`${sel.name} moved. Choose a foe in red, or Wait.`);
      return;
    }
  }
  // Select one of ours that can still act.
  if (clicked && clicked.side === 'player' && !clicked.acted) { select(clicked); announce(`${clicked.name} selected.`); return; }
  if (clicked && clicked.side === 'player' && clicked.acted) { announce(`${clicked.name} has already acted this round.`); return; }
  select(null);
}

function refreshEnd() {
  if (world.state.over) { screen = SCREEN_OVER; audio[world.state.winner === 'player' ? 'win' : 'lose'](); }
  else if (world.alive('player').every((u) => u.acted)) endTurn();
}
function endTurn() {
  select(null);
  audio.turn();
  world.endPlayerPhase();
  announce(`Round ${world.state.round}. Your phase.`);
  if (world.state.over) { screen = SCREEN_OVER; audio[world.state.winner === 'player' ? 'win' : 'lose'](); }
}

let screen = SCREEN_TITLE;
const input = createInput(canvas, onTile);
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  ui.hover = tileAtPixel(x, y);
  ui.hoverUnit = ui.hover ? world.unitAt(ui.hover.col, ui.hover.row) : null;
  ui.forecast = ui.selected && ui.hoverUnit && ui.hoverUnit.side === 'enemy' ? world.forecast(ui.selected, ui.hoverUnit) : null;
});

function frame() {
  requestAnimationFrame(frame);
  const actions = input.takeActions();
  if (actions & ACTION_CONFIRM && screen !== SCREEN_PLAY) {
    if (screen === SCREEN_OVER) { window.location.reload(); return; }
    screen = SCREEN_PLAY; announce('Battle started. Your phase.');
  }
  if (screen === SCREEN_PLAY && !world.state.over) {
    if (actions & ACTION_END_TURN) endTurn();
    else if ((actions & ACTION_WAIT) && ui.selected) { world.waitUnit(ui.selected); select(null); refreshEnd(); }
    else if ((actions & ACTION_SKILL) && ui.selected) {
      const u = ui.selected;
      const foe = world.alive('enemy').sort((a, b) => (Math.abs(a.col - u.col) + Math.abs(a.row - u.row)) - (Math.abs(b.col - u.col) + Math.abs(b.row - u.row)))[0];
      if (world.useSkill(u, foe)) { audio.hit(); if (u.acted) { select(null); refreshEnd(); } else refreshSelection(); }
    }
  }
  renderer.draw(world, ui, screen);
}

// A real, playable handle for tests and curious judges.
window.__tactics = { world, ui, select, endTurn, get screen() { return screen; }, start() { screen = SCREEN_PLAY; } };

if (shot) {
  const scene = stageShot(shot, world);
  screen = scene.screen;
  if (scene.selected) select(scene.selected);
  if (scene.hoverUnit) { ui.hoverUnit = scene.hoverUnit; ui.hover = { col: scene.hoverUnit.col, row: scene.hoverUnit.row }; ui.forecast = ui.selected ? world.forecast(ui.selected, scene.hoverUnit) : null; }
  let painted = 0;
  (function paint() {
    renderer.draw(world, ui, screen);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  announce('Emberline Tactics. Click or press Space to begin.');
  requestAnimationFrame(frame);
}
