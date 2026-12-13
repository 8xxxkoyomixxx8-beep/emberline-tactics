// Emberline Tactics — drawing only: the grid and its terrain, range
// overlays, units with HP bars, the side panel (turn order, selected
// unit, forecast, log) and the title / victory / defeat screens.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, PANEL_X, VIEW_W, VIEW_H, FONT, PHASE_PLAYER } from './config.js';
import { CLASSES } from './units.js';
import { key } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function tileAtPixel(x, y) {
  const col = Math.floor((x - BOARD_X) / TILE);
  const row = Math.floor((y - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  function text(value, x, y, size, color, align = 'left', bold = false) {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function hpBar(u, x, y, w) {
    ctx.fillStyle = '#10131a'; ctx.fillRect(x, y, w, 6);
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = u.side === 'player' ? '#57c785' : '#e5534b';
    ctx.fillRect(x, y, Math.round(w * frac), 6);
  }

  function drawBoard(world, ui) {
    const { state } = world;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = world.terrainAt(c, r);
      const x = BOARD_X + c * TILE, y = BOARD_Y + r * TILE;
      ctx.fillStyle = t.color; ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
      if (t.id === 'forest') { ctx.fillStyle = '#3f7a48'; for (const [dx, dy] of [[18, 40], [32, 26], [46, 42]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 9, 0, Math.PI * 2); ctx.fill(); } }
      if (t.id === 'hill') { ctx.fillStyle = '#7a6c46'; ctx.beginPath(); ctx.moveTo(x + 14, y + 44); ctx.lineTo(x + 32, y + 20); ctx.lineTo(x + 50, y + 44); ctx.closePath(); ctx.fill(); }
      if (t.id === 'ember') { ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.arc(x + 32, y + 36, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + 32, y + 36, 5, 0, Math.PI * 2); ctx.fill(); }
      if (t.id === 'water') { ctx.strokeStyle = '#3d6a8f'; ctx.beginPath(); ctx.moveTo(x + 8, y + 24); ctx.lineTo(x + 56, y + 24); ctx.moveTo(x + 8, y + 42); ctx.lineTo(x + 56, y + 42); ctx.stroke(); }
      if (t.id === 'wall') { ctx.fillStyle = '#55555f'; ctx.fillRect(x + 10, y + 16, 44, 32); ctx.fillStyle = '#2c2c33'; ctx.fillRect(x + 22, y + 26, 8, 22); }
    }
    // Range overlays
    if (ui.moveTiles) for (const k of ui.moveTiles.keys()) {
      const [c, r] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(79,195,247,0.30)'; ctx.fillRect(BOARD_X + c * TILE + 2, BOARD_Y + r * TILE + 2, TILE - 4, TILE - 4);
    }
    if (ui.attackTiles) for (const k of ui.attackTiles) {
      const [c, r] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(229,83,75,0.28)'; ctx.fillRect(BOARD_X + c * TILE + 2, BOARD_Y + r * TILE + 2, TILE - 4, TILE - 4);
    }
    if (ui.hover) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 3; ctx.strokeRect(BOARD_X + ui.hover.col * TILE + 1, BOARD_Y + ui.hover.row * TILE + 1, TILE - 2, TILE - 2); ctx.lineWidth = 1; }
    // Units
    for (const u of state.units) {
      if (!u.alive) continue;
      const x = BOARD_X + u.col * TILE, y = BOARD_Y + u.row * TILE;
      const cls = CLASSES[u.classId];
      ctx.fillStyle = u.acted && u.side === state.phase ? '#6b7280' : cls.color;
      ctx.beginPath(); ctx.arc(x + 32, y + 28, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ui.selected === u ? '#ffffff' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = ui.selected === u ? 3 : 1; ctx.stroke(); ctx.lineWidth = 1;
      text(cls.mark, x + 32, y + 36, 22, '#10131a', 'center', true);
      hpBar(u, x + 8, y + 52, TILE - 16);
      text(`${u.hp}`, x + 32, y + 50, 11, '#eef1f5', 'center', true);
    }
  }

  function drawPanel(world, ui) {
    const { state } = world;
    ctx.fillStyle = '#1b1f2a'; ctx.fillRect(PANEL_X, BOARD_Y, VIEW_W - PANEL_X - 16, ROWS * TILE);
    ctx.strokeStyle = '#39415a'; ctx.strokeRect(PANEL_X + 0.5, BOARD_Y + 0.5, VIEW_W - PANEL_X - 17, ROWS * TILE - 1);
    let y = BOARD_Y + 34;
    text(state.phase === PHASE_PLAYER ? `Round ${state.round} — Your Phase` : `Round ${state.round} — Enemy Phase`, PANEL_X + 18, y, 22, '#f2c94c', 'left', true); y += 26;
    text(`Foes left: ${world.alive('enemy').length} · Fallen foes: ${state.kills}`, PANEL_X + 18, y, 15, '#c9d1e0'); y += 24;
    text('Turn order: your 4 units act in any order,', PANEL_X + 18, y, 14, '#8b93a3'); y += 18;
    text('then the Ash host answers. [End Turn: E]', PANEL_X + 18, y, 14, '#8b93a3'); y += 28;
    const u = ui.selected;
    if (u) {
      const cls = CLASSES[u.classId];
      text(`${u.name} — ${cls.name}`, PANEL_X + 18, y, 19, cls.color, 'left', true); y += 22;
      text(`HP ${u.hp}/${u.maxHp} · Move ${u.move} · Range ${u.minRange}-${u.maxRange} · Might ${u.might}`, PANEL_X + 18, y, 14, '#eef1f5'); y += 20;
      const t = world.terrainAt(u.col, u.row);
      text(`On ${t.name}${t.def ? ` (def +${t.def})` : ''}${t.avoid ? ` (avoid ${t.avoid})` : ''} · Skill: ${cls.skill}${u.skillUsed ? ' (used)' : ''} [X]`, PANEL_X + 18, y, 14, '#c9d1e0'); y += 20;
      if (ui.forecast && ui.hoverUnit && ui.hoverUnit.side !== u.side) {
        const f = ui.forecast;
        text(`Forecast vs ${ui.hoverUnit.name}: deal ${f.damage} (${f.hit}%)`, PANEL_X + 18, y, 14, '#ffd166'); y += 18;
        text(f.canCounter ? `Counter: take ${f.counterDamage}` : 'No counterattack', PANEL_X + 18, y, 14, '#ffd166'); y += 20;
      }
    } else {
      text('Click one of your units to select it.', PANEL_X + 18, y, 15, '#eef1f5'); y += 20;
      text('Blue tiles: where it can move. Then click', PANEL_X + 18, y, 14, '#8b93a3'); y += 18;
      text('a red tile foe to attack, or Wait [W].', PANEL_X + 18, y, 14, '#8b93a3'); y += 22;
    }
    y += 6;
    text('— Battle log —', PANEL_X + 18, y, 15, '#f2c94c', 'left', true); y += 20;
    for (const line of state.log.slice(-8)) {
      // Wrap long log lines at the panel edge.
      const words = line.split(' '); let cur = '';
      const lines = [];
      for (const w of words) { if ((cur + ' ' + w).trim().length > 42) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
      lines.push(cur.trim());
      for (const l of lines) { text(l, PANEL_X + 18, y, 13, '#c9d1e0'); y += 16; }
    }
  }

  function drawBanner(title, lines, prompt) {
    ctx.fillStyle = 'rgba(10,12,18,0.82)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(title, VIEW_W / 2, 250, 54, '#f2c94c', 'center', true);
    lines.forEach((l, i) => text(l, VIEW_W / 2, 320 + i * 30, 20, '#c9d1e0', 'center'));
    text(prompt, VIEW_W / 2, 340 + lines.length * 30, 22, '#7ee787', 'center', true);
  }

  function draw(world, ui, screen) {
    ctx.fillStyle = '#11141b'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text('EMBERLINE TACTICS', 24, 52, 32, '#eef1f5', 'left', true);
    text('A turn-based tactics battle at the river crossing — defeat the Ash Warden and his host.', 380, 50, 17, '#8b93a3');
    drawBoard(world, ui);
    drawPanel(world, ui);
    if (screen === SCREEN_TITLE) drawBanner('EMBERLINE TACTICS', ['Grid tactics: move on blue, strike on red, mind the forests and hills.', 'Each unit moves and attacks once a round; foes counterattack in range.', 'Break all 6 Ash foes — lose all 4 of yours and the crossing falls.'], 'Click or press Space to begin');
    else if (screen === SCREEN_OVER) {
      const won = world.state.winner === 'player';
      drawBanner(won ? 'VICTORY' : 'DEFEAT', [`Rounds fought: ${world.state.round}`, `Foes felled: ${world.state.kills} of 6`, won ? 'The crossing is yours. The ember road stays open.' : 'The Ash host holds the crossing this dawn.'], 'Click or press Space to play again');
    }
  }
  return { draw };
}
export { key };
