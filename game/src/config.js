// 月光菜圃 Moonlight Garden — crops, seasons and tuning numbers.
// Everything the rest of the game balances on lives here, in one place.
export const CANVAS_W = 960;
export const CANVAS_H = 640;

// Three crops on three different schedules: fast and cheap, middle, slow and rich.
export const CROPS = {
  radish: {
    key: 'radish', name: '月光萝卜', short: '萝卜',
    seedCost: 2, growDays: 1, sell: 6,
    leaf: '#8fd35f', fruit: '#ff8c42', sprout: '#b8e986', keyHint: '1',
  },
  tomato: {
    key: 'tomato', name: '星星番茄', short: '番茄',
    seedCost: 5, growDays: 2, sell: 15,
    leaf: '#4da34d', fruit: '#ff4757', sprout: '#9be15d', keyHint: '2',
  },
  pumpkin: {
    key: 'pumpkin', name: '金南瓜', short: '南瓜',
    seedCost: 10, growDays: 3, sell: 30,
    leaf: '#3f9142', fruit: '#ffa502', sprout: '#7ed957', keyHint: '3',
  },
};
export const CROP_ORDER = ['radish', 'tomato', 'pumpkin'];

// One season lasts ten days; each season pays double for one crop.
// Winter pays a flat market premium on everything instead.
export const SEASONS = [
  { name: '春天', bonus: 'radish', bonusText: '春季：萝卜双倍价', skyTop: '#1d2f5e', skyBottom: '#3c5a7a', grass: '#2e6b34' },
  { name: '夏天', bonus: 'tomato', bonusText: '夏季：番茄双倍价', skyTop: '#16224d', skyBottom: '#274b63', grass: '#2a7a2e' },
  { name: '秋天', bonus: 'pumpkin', bonusText: '秋季：南瓜双倍价', skyTop: '#241d4d', skyBottom: '#4a2f4d', grass: '#6b5a1e' },
  { name: '冬天', bonus: null, bonusText: '冬季：全部 +4 金币', skyTop: '#101a33', skyBottom: '#2c3a55', grass: '#3d5a4a' },
];
export const DAYS_PER_SEASON = 10;
export const WINTER_BONUS = 4;

export const WATER_PER_DAY = 6;
export const START_COINS = 20;
export const START_HEARTS = 5;
export const START_SEEDS = { radish: 3, tomato: 2, pumpkin: 1 };
export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const COMBO_WINDOW_MS = 6000;

// ---- layout (shared by render.js and input.js so clicks land where art is) ----
export const HUD_H = 62;
export const TOOLBAR_Y = 70;
export const TOOLBAR_H = 56;
export const GARDEN_X = 52;
export const GARDEN_Y = 142;
export const PLOT_W = 205;
export const PLOT_H = 118;
export const PLOT_GAP_X = 12;
export const PLOT_GAP_Y = 12;
export const BOTTOM_Y = 528;

export function plotRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Toolbar cards: three seed cards, the watering can, the end-day button.
export function toolbarCards() {
  const cards = [];
  let x = 56;
  for (const key of CROP_ORDER) {
    cards.push({ kind: 'seed', crop: key, x, y: TOOLBAR_Y, w: 160, h: TOOLBAR_H });
    x += 172;
  }
  cards.push({ kind: 'can', x, y: TOOLBAR_Y, w: 160, h: TOOLBAR_H });
  x += 172;
  cards.push({ kind: 'endday', x, y: TOOLBAR_Y, w: 160, h: TOOLBAR_H });
  return cards;
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function sellPrice(cropKey, day) {
  const crop = CROPS[cropKey];
  const season = seasonOf(day);
  let price = crop.sell;
  if (season.bonus === cropKey) price *= 2;
  if (season.bonus === null) price += WINTER_BONUS;
  return price;
}
