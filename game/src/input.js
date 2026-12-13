// input.js — mouse and keyboard, translated into board tiles and commands.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, VIEW_H, VIEW_W } from './config.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (event.clientY - rect.top) * (VIEW_H / rect.height);
  const tx = Math.floor((x - BOARD_X) / TILE);
  const ty = Math.floor((y - BOARD_Y) / TILE);
  const inside = tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS;
  return { px: x, py: y, tx: inside ? tx : -1, ty: inside ? ty : -1 };
}

export function pointInButton(px, py, button) {
  return px >= button.x && px <= button.x + button.w &&
    py >= button.y && py <= button.y + button.h;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    handlers.onHover(tileFromEvent(canvas, event));
  });
  canvas.addEventListener('click', (event) => {
    handlers.onClick(tileFromEvent(canvas, event));
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if ([' ', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      event.preventDefault();
    }
    handlers.onKey(key);
  });
}
