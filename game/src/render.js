// 月光菜圃 — every pixel the player sees.
// A moonlit night garden: deep blue sky, a big moon, fireflies, warm soil
// beds. The HUD keeps the score on top, hearts in the corner, the season
// calendar on the right, and the seed + harvest inventories always visible.
import {
  CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, DAYS_PER_SEASON, HUD_H,
  TOOLBAR_Y, TOOLBAR_H, BOTTOM_Y, GARDEN_Y, PLOT_W, PLOT_H,
  plotRect, plotCenter, toolbarCards, seasonOf, dayInSeason, sellPrice,
} from './config.js';
import { growthStage, isMature } from './state.js';

const FONT = '"Noto Sans CJK SC", "Noto Serif CJK SC", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 7, 0, 2, 4, 1);
  ctx.bezierCurveTo(6.5, 0, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 9.5, 0, 12, 1);
  ctx.bezierCurveTo(16, 2, 16, 7, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5b7a' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawDroplet(ctx, x, y, s, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#59b7ff';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 0.1, x + s * 0.6, y + s * 0.7, x, y + s * 0.7);
  ctx.bezierCurveTo(x - s * 0.6, y + s * 0.7, x - s * 0.8, y - s * 0.1, x, y - s);
  ctx.fill();
  ctx.restore();
}

// The watering can the player carries: drawn at the mouse when selected.
export function drawWateringCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 40, s / 40);
  ctx.fillStyle = '#5aa9e6';
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 2;
  // body
  ctx.beginPath();
  ctx.ellipse(0, 4, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // spout
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(26, -12);
  ctx.lineTo(30, -8);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#7ec8f7';
  ctx.beginPath();
  ctx.arc(29, -11, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // handle
  ctx.beginPath();
  ctx.arc(-6, -4, 10, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

// One crop, drawn from its stage: sprout, young, nearly, mature.
function drawCrop(ctx, crop, stage, cx, baseY, s, time) {
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    // A sprout: a short stem with two little leaves opening upward.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.save();
    ctx.translate(-6, -10);
    ctx.rotate(-0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(6, -10);
    ctx.rotate(0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }
  const grow = stage === 1 ? 0.55 : stage === 2 ? 0.8 : 1;
  const sway = Math.sin(time / 900 + cx) * 2;
  ctx.translate(sway, 0);
  ctx.scale(grow, grow);
  if (crop.key === 'radish') {
    ctx.fillStyle = crop.leaf;
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -18, 5, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -4, stage === 3 ? 13 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96a1e';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (crop.key === 'tomato') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(-8, -14, 11, 0, Math.PI * 2);
    ctx.arc(8, -14, 11, 0, Math.PI * 2);
    ctx.arc(0, -22, 12, 0, Math.PI * 2);
    ctx.fill();
    const n = stage === 3 ? 3 : stage === 2 ? 2 : 1;
    ctx.fillStyle = crop.fruit;
    const spots = [[-9, -12], [9, -12], [0, -22]];
    for (let i = 0; i < n; i += 1) {
      ctx.beginPath();
      ctx.arc(spots[i][0], spots[i][1], 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // pumpkin: low wide vine with one big fruit
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.quadraticCurveTo(0, -14, 20, -4);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-12, -10, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -10, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -6, stage === 3 ? 15 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d67f02';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnail(ctx, pest) {
  ctx.save();
  ctx.translate(pest.x, pest.y + Math.sin(pest.wobble) * 1.5);
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.arc(0, -4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8d8b0';
  ctx.beginPath();
  ctx.ellipse(10, 4, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3f';
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(20, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, season, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, season.skyTop);
  g.addColorStop(1, season.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 46; i += 1) {
    const sx = (i * 173) % CANVAS_W;
    const sy = (i * 97) % 120;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 1200 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // (The moon is drawn in drawHUD, after the top bar, so it stays bright.)
  // Fireflies drifting over the grass.
  for (let i = 0; i < 10; i += 1) {
    const fx = 60 + ((i * 89 + Math.sin(time / 1600 + i * 2) * 26) % 840);
    const fy = 150 + ((i * 53 + Math.cos(time / 1300 + i) * 14) % 360);
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time / 500 + i * 3);
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Grass band the beds sit on.
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 132, CANVAS_W, 396);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 24; i += 1) {
    const gx = (i * 41) % CANVAS_W;
    ctx.fillRect(gx, 132 + ((i * 29) % 380), 26, 3);
  }
}

function drawGarden(ctx, state, time, hoverPlot) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const r = plotRect(i);
    const plot = state.plots[i];
    // Soil bed.
    ctx.fillStyle = plot && plot.moisture > 0 ? '#5a3d24' : '#6b4a2f';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = hoverPlot === i ? '#ffd54f' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = hoverPlot === i ? 3 : 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const fy = r.y + (r.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    if (plot !== null) {
      const stage = growthStage(plot);
      const c = plotCenter(i);
      drawCrop(ctx, CROPS[plot.crop], stage, c.x, r.y + r.h - 18, 1, time);
      if (isMature(plot)) {
        // Mature crops glow and bob: ready to harvest.
        const pulse = 1 + 0.06 * Math.sin(time / 300);
        ctx.save();
        ctx.translate(c.x, r.y + 16);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#ffd54f';
        ctx.font = `bold 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('可收获！', 0, 0);
        ctx.restore();
      }
      if (plot.wilted) {
        ctx.fillStyle = 'rgba(120,90,40,0.45)';
        rr(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.fill();
        ctx.fillStyle = '#ffe082';
        ctx.font = `bold 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('枯萎了，快浇水！', c.x, r.y + 16);
      }
      if (plot.moisture > 0) {
        drawDroplet(ctx, r.x + r.w - 16, r.y + 16, 7, 0.9);
        if (plot.moisture > 1) drawDroplet(ctx, r.x + r.w - 32, r.y + 16, 7, 0.55);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.font = `13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('空地', r.x + r.w / 2, r.y + r.h / 2 + 5);
    }
  }
  for (const pest of state.pests) drawSnail(ctx, pest);
}

function drawHUD(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(10,18,38,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, HUD_H - 2, CANVAS_W, 2);
  // Title, top-left.
  ctx.fillStyle = '#ffeebb';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('月光菜圃', 16, 26);
  // The big moon that gives the garden its name, in the gap between the
  // centred score and the season calendar.
  ctx.save();
  ctx.fillStyle = '#ffeebb';
  ctx.beginPath();
  ctx.arc(572, 30, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,205,140,0.55)';
  ctx.beginPath();
  ctx.arc(567, 25, 3.5, 0, Math.PI * 2);
  ctx.arc(578, 35, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Hearts in the corner, under the title.
  for (let i = 0; i < 5; i += 1) {
    drawHeart(ctx, 24 + i * 26, 44, 20, i < state.hearts);
  }
  // Score, dead center on top.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`分数 ${state.score}`, CANVAS_W / 2, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('SCORE', CANVAS_W / 2, 54);
  // Season + day + calendar, top-right. The bonus line sits left of the
  // calendar strip so the two never overlap.
  const season = seasonOf(state.day);
  ctx.fillStyle = '#ffeebb';
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${season.name} · 第 ${state.day} 天`, CANVAS_W - 16, 24);
  // Calendar strip: ten day cells, today lit up.
  const cell = 18;
  const gap = 3;
  const total = DAYS_PER_SEASON * (cell + gap) - gap;
  let cx = CANVAS_W - 16 - total;
  const cy = 46;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(season.bonusText, cx - 10, cy + 2);
  const today = dayInSeason(state.day);
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const isToday = d === today;
    ctx.fillStyle = isToday ? '#ffd54f' : 'rgba(255,255,255,0.16)';
    rr(ctx, cx, cy - 12, cell, cell, 4);
    ctx.fill();
    ctx.fillStyle = isToday ? '#3a2a00' : 'rgba(255,255,255,0.85)';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(d), cx + cell / 2, cy + 2);
    cx += cell + gap;
  }
}

function drawToolbar(ctx, state, hoverCard) {
  const cards = toolbarCards();
  for (const card of cards) {
    const isSelected = (card.kind === 'seed' && state.selected === card.crop)
      || (card.kind === 'can' && state.selected === 'can');
    ctx.fillStyle = isSelected ? '#3d5a80' : 'rgba(10,18,38,0.72)';
    rr(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#ffd54f' : hoverCard === card ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = isSelected ? 3 : 1.5;
    ctx.stroke();
    if (card.kind === 'seed') {
      const crop = CROPS[card.crop];
      drawCrop(ctx, crop, 3, card.x + 26, card.y + 36, 0.9, 0);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} [${crop.keyHint}]`, card.x + 46, card.y + 24);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `12px ${FONT}`;
      ctx.fillText(`种子 ${state.seeds[card.crop]} · 卖 ${sellPrice(card.crop, state.day)}`, card.x + 46, card.y + 43);
      // Days to mature, tucked under the crop icon.
      ctx.fillStyle = '#ffe082';
      ctx.font = `bold 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${crop.growDays}天熟`, card.x + 26, card.y + 52);
      // Buy badge: the "+" at the card's right edge buys one seed.
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(card.x + card.w - 16, card.y + 16, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2a00';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', card.x + card.w - 16, card.y + 21);
    } else if (card.kind === 'can') {
      drawWateringCan(ctx, card.x + 26, card.y + 30, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('水壶', card.x + 46, card.y + 24);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `12px ${FONT}`;
      ctx.fillText(`剩水 ${state.waterLeft}/${6} · [4/W]`, card.x + 46, card.y + 43);
    } else {
      ctx.fillStyle = '#ffeebb';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('☾', card.x + 18, card.y + 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('结束一天', card.x + 46, card.y + 24);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `12px ${FONT}`;
      ctx.fillText('作物生长 · [E]', card.x + 46, card.y + 43);
    }
  }
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,38,0.72)';
  ctx.fillRect(0, BOTTOM_Y, CANVAS_W, CANVAS_H - BOTTOM_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, BOTTOM_Y, CANVAS_W, 2);
  // Harvest inventory, bottom-left.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('收获篮：', 16, BOTTOM_Y + 26);
  let hx = 96;
  for (const key of CROP_ORDER) {
    const crop = CROPS[key];
    drawCrop(ctx, crop, 3, hx + 12, BOTTOM_Y + 42, 0.55, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`x ${state.harvest[key]}`, hx + 26, BOTTOM_Y + 26);
    hx += 92;
  }
  // Coins and combo, bottom-right.
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(CANVAS_W - 220, BOTTOM_Y + 21, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a00';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('金', CANVAS_W - 220, BOTTOM_Y + 25);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, CANVAS_W - 204, BOTTOM_Y + 27);
  if (state.combo >= 2) {
    ctx.fillStyle = '#ff9f43';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`连击 x${state.combo}！`, CANVAS_W - 140, BOTTOM_Y + 27);
  }
  // Message line.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, CANVAS_W / 2, BOTTOM_Y + 62);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('鼠标点地块种菜浇水 · 1/2/3 选种子 · 点种子卡 + 买种子 · 4 拿水壶 · E 结束一天 · R 重开 · 点蜗牛赶走它', CANVAS_W / 2, BOTTOM_Y + 86);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,28,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffeebb';
  ctx.font = `bold 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('月光菜圃', CANVAS_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('在月光下种菜、浇水、赶蜗牛，攒够金币过完四季', CANVAS_W / 2, 256);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('萝卜 1 天熟 · 番茄 2 天 · 南瓜 3 天 —— 每个季节有一种作物双倍价', CANVAS_W / 2, 292);
  ctx.fillText('作物两天没水会枯萎；蜗牛爬到地里会吃掉作物，扣 1 颗心', CANVAS_W / 2, 320);
  ctx.fillStyle = '#ffd54f';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('点击任意处开始', CANVAS_W / 2, 392);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('1/2/3 选种子 · 4 拿水壶 · E 结束一天 · R 重开', CANVAS_W / 2, 430);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ff8fa3';
  ctx.font = `bold 46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('菜圃枯萎了……', CANVAS_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`最终分数 ${state.score}`, CANVAS_W / 2, 280);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`坚持到了第 ${state.day} 天 · 收获 ${state.stats.harvested} 次 · 种下 ${state.stats.planted} 颗种子 · 赶走 ${state.stats.shooed} 只蜗牛`, CANVAS_W / 2, 322);
  ctx.fillStyle = '#ffd54f';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('按 R 或点击立即重开', CANVAS_W / 2, 392);
}

export function render(ctx, state, ui, time) {
  const season = seasonOf(state.day);
  drawSky(ctx, season, time);
  if (state.mode !== 'title') {
    drawGarden(ctx, state, time, ui.hoverPlot);
    drawHUD(ctx, state);
    drawToolbar(ctx, state, ui.hoverCard);
    drawBottomBar(ctx, state);
    // The watering can in hand follows the mouse.
    if (state.selected === 'can' && state.mode === 'play' && ui.mouseIn) {
      drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 6, 34);
      ctx.fillStyle = 'rgba(89,183,255,0.5)';
      ctx.beginPath();
      ctx.arc(ui.mouse.x + 18, ui.mouse.y + 8, 3, 0, Math.PI * 2);
      ctx.arc(ui.mouse.x + 24, ui.mouse.y + 14, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'over') drawGameOver(ctx, state);
}
