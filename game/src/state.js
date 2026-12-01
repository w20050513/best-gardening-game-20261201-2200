// 月光菜圃 — game state and every rule that changes it.
// No drawing here, no input here: pure transitions the loop and the
// screenshot driver both call, so a state is always reached the same way.
import {
  CROPS, CROP_ORDER, COMBO_WINDOW_MS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS,
  START_COINS, START_HEARTS, START_SEEDS, WATER_PER_DAY,
  seasonOf, sellPrice,
} from './config.js';

export const PLOT_COUNT = GRID_COLS * GRID_ROWS;

export function createGame() {
  return {
    mode: 'title', // 'title' | 'play' | 'over'
    day: 1,
    coins: START_COINS,
    score: 0,
    hearts: START_HEARTS,
    waterLeft: WATER_PER_DAY,
    seeds: { ...START_SEEDS },
    harvest: { radish: 0, tomato: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => null),
    pests: [],
    selected: 'radish',
    combo: 0,
    lastHarvestAt: 0,
    message: '欢迎来到月光菜圃！选一种子，点一块空地种下它。',
    messageAt: 0,
    now: 0,
    stats: { planted: 0, harvested: 0, shooed: 0, daysPlayed: 0 },
    muted: false,
  };
}

export function say(state, text) {
  state.message = text;
  state.messageAt = state.now;
}

export function isMature(plot) {
  return plot !== null && plot.progress >= CROPS[plot.crop].growDays;
}

// Growth stage 0..3 for drawing: 0 sprout, 1 young, 2 nearly, 3 mature.
export function growthStage(plot) {
  if (plot === null) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.growDays) return 3;
  if (plot.progress <= 0) return 0;
  return 1 + Math.floor((plot.progress / crop.growDays) * 2);
}

export function plantAt(state, index) {
  const cropKey = state.selected;
  if (state.mode !== 'play') return 'not-playing';
  if (state.plots[index] !== null) return 'occupied';
  if (state.seeds[cropKey] <= 0) return 'no-seed';
  state.seeds[cropKey] -= 1;
  state.plots[index] = { crop: cropKey, progress: 0, moisture: 0, dryDays: 0, wilted: false };
  state.stats.planted += 1;
  say(state, `种下了一颗${CROPS[cropKey].name}种子，记得浇水！`);
  return 'planted';
}

export function waterAt(state, index) {
  if (state.mode !== 'play') return 'not-playing';
  const plot = state.plots[index];
  if (plot === null) return 'empty';
  if (state.waterLeft <= 0) return 'no-water';
  if (plot.moisture >= 2) return 'wet';
  state.waterLeft -= 1;
  plot.moisture = 2;
  if (plot.wilted) {
    plot.wilted = false;
    plot.dryDays = 0;
    say(state, '枯萎的作物被水救回来了！');
  } else {
    say(state, `给${CROPS[plot.crop].name}浇了水，土壤湿润了。`);
  }
  return 'watered';
}

export function harvestAt(state, index) {
  if (state.mode !== 'play') return 'not-playing';
  const plot = state.plots[index];
  if (plot === null) return 'empty';
  if (!isMature(plot)) return 'not-ready';
  const price = sellPrice(plot.crop, state.day);
  // Combo: harvests chained inside the window pay a growing bonus.
  const chained = state.now - state.lastHarvestAt <= COMBO_WINDOW_MS && state.combo > 0;
  state.combo = chained ? state.combo + 1 : 1;
  state.lastHarvestAt = state.now;
  const bonus = (state.combo - 1) * 2;
  const earned = price + bonus;
  state.coins += earned;
  state.score += earned;
  state.harvest[plot.crop] += 1;
  state.stats.harvested += 1;
  state.plots[index] = null;
  say(state, bonus > 0
    ? `收获${CROPS[plot.crop].name}！连击 x${state.combo}，+${earned} 金币。`
    : `收获${CROPS[plot.crop].name}！+${earned} 金币。`);
  return 'harvested';
}

export function buySeed(state, cropKey) {
  if (state.mode !== 'play') return 'not-playing';
  const cost = CROPS[cropKey].seedCost;
  if (state.coins < cost) return 'no-coins';
  state.coins -= cost;
  state.seeds[cropKey] += 1;
  say(state, `买了一颗${CROPS[cropKey].name}种子（-${cost} 金币）。`);
  return 'bought';
}

export function selectTool(state, tool) {
  state.selected = tool;
}

// One day passes: watered crops grow, dry crops wilt, water refills.
export function endDay(state) {
  if (state.mode !== 'play') return 'not-playing';
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot === null) continue;
    if (plot.moisture > 0) {
      plot.progress += 1;
      plot.moisture -= 1;
      plot.dryDays = 0;
      plot.wilted = false;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) plot.wilted = true;
      // Four dry days in a row and the crop withers away entirely.
      if (plot.dryDays >= 4) {
        say(state, `一块${CROPS[plot.crop].name}枯死了——连续四天没喝到水。`);
        state.plots[i] = null;
      }
    }
  }
  state.day += 1;
  state.stats.daysPlayed += 1;
  state.waterLeft = WATER_PER_DAY;
  state.combo = 0;
  const season = seasonOf(state.day);
  if ((state.day - 1) % DAYS_PER_SEASON === 0) {
    say(state, `进入${season.name}了！${season.bonusText}。`);
  } else {
    say(state, `第 ${state.day} 天，水壶已装满，蜗牛们又出动了……`);
  }
  return 'day-ended';
}

// A pest that reaches its plot eats the crop and costs one heart.
export function pestEats(state, pest) {
  const plot = state.plots[pest.plot];
  if (plot !== null) {
    say(state, `蜗牛吃掉了你的${CROPS[plot.crop].name}！菜圃受伤了（-1 ❤）。`);
    state.plots[pest.plot] = null;
  }
  state.hearts -= 1;
  if (state.hearts <= 0) {
    state.hearts = 0;
    state.mode = 'over';
  }
  return state.mode;
}

export function restartGame(state) {
  const fresh = createGame();
  fresh.mode = 'play';
  fresh.muted = state.muted;
  return fresh;
}

export { CROP_ORDER };
