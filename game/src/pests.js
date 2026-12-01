// 月光菜圃 — snails: the garden's slow, hungry threat.
// A snail picks a planted plot, crawls toward it in real time, and eats the
// crop if it arrives. Click it to shoo it away before it gets there.
import { plotCenter } from './config.js';
import { pestEats } from './state.js';

export function pestCountForDay(day) {
  return Math.min(3, 1 + Math.floor(day / 5));
}

export function pestSpeedForDay(day) {
  return Math.min(26, 10 + day * 0.6);
}

// Spawn the night's snails at dawn, each aimed at a random planted plot.
export function spawnPests(state) {
  const planted = [];
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i] !== null) planted.push(i);
  }
  if (planted.length === 0) return;
  const count = pestCountForDay(state.day);
  for (let n = 0; n < count; n += 1) {
    const plot = planted[Math.floor(Math.random() * planted.length)];
    const target = plotCenter(plot);
    // Snails crawl in from a random garden edge.
    const edge = Math.floor(Math.random() * 4);
    let x = target.x;
    let y = target.y;
    if (edge === 0) { x = target.x; y = 140; }
    if (edge === 1) { x = target.x; y = 520; }
    if (edge === 2) { x = 50; y = target.y; }
    if (edge === 3) { x = 910; y = target.y; }
    state.pests.push({
      x, y, plot,
      tx: target.x, ty: target.y,
      speed: pestSpeedForDay(state.day),
      wobble: Math.random() * Math.PI * 2,
    });
  }
}

// Move every snail a frame; one that arrives eats its crop.
export function updatePests(state, dtSeconds) {
  for (let i = state.pests.length - 1; i >= 0; i -= 1) {
    const pest = state.pests[i];
    const dx = pest.tx - pest.x;
    const dy = pest.ty - pest.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      state.pests.splice(i, 1);
      pestEats(state, pest);
      if (state.mode === 'over') return;
      continue;
    }
    const step = pest.speed * dtSeconds;
    pest.x += (dx / dist) * step;
    pest.y += (dy / dist) * step;
    pest.wobble += dtSeconds * 3;
    // A snail whose crop was harvested or withered loses interest and leaves.
    if (state.plots[pest.plot] === null) {
      state.pests.splice(i, 1);
    }
  }
}

// Click a snail to shoo it: +2 score, no heart lost.
export function shooPestAt(state, x, y) {
  for (let i = 0; i < state.pests.length; i += 1) {
    const pest = state.pests[i];
    if (Math.hypot(pest.x - x, pest.y - y) <= 30) {
      state.pests.splice(i, 1);
      state.score += 2;
      state.stats.shooed += 1;
      return 'shooed';
    }
  }
  return 'missed';
}
