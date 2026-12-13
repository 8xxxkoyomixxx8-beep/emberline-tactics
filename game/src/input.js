// Emberline Tactics — pointer and keyboard input. Clicks are turned
// into board tiles by main.js; keys queue one-shot actions (end turn,
// wait, skill, confirm) so a press between frames is never lost.
export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;
export const ACTION_WAIT = 4;
export const ACTION_SKILL = 8;

export function createInput(canvas, onTile) {
  let actions = 0;
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    actions |= ACTION_CONFIRM;
    onTile(x, y);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyE') actions |= ACTION_END_TURN;
    else if (event.code === 'KeyW') actions |= ACTION_WAIT;
    else if (event.code === 'KeyX') actions |= ACTION_SKILL;
    else return;
    event.preventDefault();
  });
  return {
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
