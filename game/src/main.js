// 月光菜圃 — entry point: wires the canvas, the loop and the input together.
// The game is a single <canvas>; all state lives in state.js, all drawing
// in render.js, all rules in state.js + pests.js. This file only runs them.
import { CANVAS_W, CANVAS_H, COMBO_WINDOW_MS } from './config.js';
import { createGame } from './state.js';
import { updatePests } from './pests.js';
import { render } from './render.js';
import { handleClick, handleKey, handleHover } from './input.js';
import { playOver } from './audio.js';

const canvas = document.getElementById('garden');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const game = {
  state: createGame(),
  ui: { mouse: { x: 0, y: 0 }, mouseIn: false, hoverPlot: -1, hoverCard: null },
};

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  handleHover(game, p.x, p.y);
});
canvas.addEventListener('pointerleave', () => {
  game.ui.mouseIn = false;
  game.ui.hoverPlot = -1;
  game.ui.hoverCard = null;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  handleClick(game, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  handleKey(game, event.key);
});

let lastMode = game.state.mode;
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const state = game.state;
  state.now = now;
  if (state.mode === 'play') {
    updatePests(state, dt);
    // Combo quietly expires when the window passes.
    if (state.combo > 0 && now - state.lastHarvestAt > COMBO_WINDOW_MS) state.combo = 0;
    if (state.mode === 'over' && lastMode !== 'over') playOver();
  }
  lastMode = state.mode;
  render(ctx, state, game.ui, now);
  requestAnimationFrame(frame);
}

// Exposed for play-testing and screenshots: the live state and its actions.
// Everything the driver does through here is the game's own code running.
window.MOON_GARDEN = game;

requestAnimationFrame(frame);
