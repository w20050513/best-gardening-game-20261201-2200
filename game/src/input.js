// 月光菜圃 — mouse and keyboard input, and nothing else.
// Clicks are hit-tested in this order: title / game-over overlays,
// toolbar cards, snails, then garden plots. Keys mirror the same actions.
import { plotRect, toolbarCards, CROPS, sellPrice } from './config.js';
import {
  plantAt, waterAt, harvestAt, buySeed, selectTool, endDay,
  restartGame, say,
} from './state.js';
import { shooPestAt, spawnPests } from './pests.js';
import {
  playPlant, playWater, playHarvest, playShoo, playHurt,
  playDay, playCoin, setMuted,
} from './audio.js';

function pointIn(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function plotAt(state, x, y) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (pointIn(x, y, plotRect(i))) return i;
  }
  return -1;
}

function cardAt(x, y) {
  for (const card of toolbarCards()) {
    if (pointIn(x, y, card)) return card;
  }
  return null;
}

function soundFor(result) {
  if (result === 'planted') playPlant();
  else if (result === 'watered') playWater();
  else if (result === 'harvested') playHarvest();
  else if (result === 'shooed') playShoo();
  else if (result === 'bought') playCoin();
}

// One click on a garden plot: the selected tool decides what happens.
function clickPlot(game, index) {
  const state = game.state;
  if (state.selected === 'can') {
    const r = waterAt(state, index);
    soundFor(r);
    if (r === 'no-water') say(state, '水壶空了！按 E 结束这一天，明早会装满。');
    if (r === 'empty') say(state, '空地上不用浇水，先种点什么吧。');
    if (r === 'wet') say(state, '这块地已经够湿了。');
    return;
  }
  const plot = state.plots[index];
  if (plot !== null) {
    const r = harvestAt(state, index);
    soundFor(r);
    if (r === 'not-ready') say(state, '还没成熟，再等它长长。');
    return;
  }
  const r = plantAt(state, index);
  soundFor(r);
  if (r === 'no-seed') say(state, '这种种子用完了，点一下它的卡片买一颗。');
}

export function handleClick(game, x, y) {
  let state = game.state;
  if (state.mode === 'title') {
    state.mode = 'play';
    say(state, '选一种子，点一块空地种下它。');
    return;
  }
  if (state.mode === 'over') {
    game.state = restartGame(state);
    return;
  }
  const card = cardAt(x, y);
  if (card !== null) {
    if (card.kind === 'seed') {
      // The "+" badge at the card's right edge buys a seed; the rest selects.
      if (x > card.x + card.w - 36) {
        const r = buySeed(state, card.crop);
        soundFor(r);
        if (r === 'no-coins') say(state, '金币不够，先收获一些作物吧。');
      } else {
        selectTool(state, card.crop);
        const crop = CROPS[card.crop];
        say(state, `${crop.name}：${crop.growDays} 天成熟，卖 ${sellPrice(card.crop, state.day)} 金币。点一块空地种下它。`);
      }
      return;
    }
    if (card.kind === 'can') {
      selectTool(state, 'can');
      return;
    }
    if (card.kind === 'endday') {
      const before = state.hearts;
      endDay(state);
      spawnPests(state);
      playDay();
      if (state.hearts < before) playHurt();
      return;
    }
  }
  if (shooPestAt(state, x, y) === 'shooed') {
    playShoo();
    say(state, '赶走了蜗牛！+2 分。');
    return;
  }
  const index = plotAt(state, x, y);
  if (index >= 0) clickPlot(game, index);
}

export function handleKey(game, key) {
  let state = game.state;
  const k = key.toLowerCase();
  if (k === 'r') {
    if (state.mode !== 'title') game.state = restartGame(state);
    return;
  }
  if (state.mode === 'title') {
    state.mode = 'play';
    return;
  }
  if (state.mode === 'over') {
    if (k === 'enter' || k === ' ') game.state = restartGame(state);
    return;
  }
  if (k === '1' || k === '2' || k === '3') {
    const cropKey = k === '1' ? 'radish' : k === '2' ? 'tomato' : 'pumpkin';
    selectTool(state, cropKey);
    const crop = CROPS[cropKey];
    say(state, `${crop.name}：${crop.growDays} 天成熟，卖 ${sellPrice(cropKey, state.day)} 金币。点一块空地种下它。`);
  } else if (k === '4' || k === 'w') selectTool(state, 'can');
  else if (k === 'e') {
    const before = state.hearts;
    endDay(state);
    spawnPests(state);
    playDay();
    if (state.hearts < before) playHurt();
  } else if (k === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
  }
}

// Hover state for the cursor can and card highlights.
export function handleHover(game, x, y) {
  const ui = game.ui;
  ui.mouse = { x, y };
  ui.mouseIn = true;
  ui.hoverPlot = plotAt(game.state, x, y);
  ui.hoverCard = cardAt(x, y);
}
