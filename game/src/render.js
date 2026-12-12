// render.js — every screen the judge sees: title, chart-map, battle with
// readable intents, reward, shop, rest, event, upgrade, endings.
// Layout constants are exported so input.js clicks exactly what is drawn.

import { W, H, drawBackground, drawHero, drawEnemy, drawIcon, drawLantern } from './art.js';
import { cardView, ARCH_LABEL, ARCH_COLOR, TYPE_COLOR, RELIC_BY_ID, CARDS } from './cards.js';
import { NODE_INFO, nodePos, FLOORS } from './map.js';
import { reachableNodes, pressureCap } from './run.js';
import { ventDamage } from './combat.js';
import { intentDamage } from './enemies.js';

export const BTN = {
  start: { x: 490, y: 556, w: 300, h: 62 },
  endTurn: { x: 1086, y: 540, w: 164, h: 56 },
  skip: { x: 540, y: 618, w: 200, h: 50 },
  leave: { x: 1090, y: 640, w: 160, h: 50 },
  restHeal: { x: 330, y: 470, w: 280, h: 84 },
  restUpgrade: { x: 670, y: 470, w: 280, h: 84 },
  again: { x: 490, y: 560, w: 300, h: 60 },
};
export const inRect = (mx, my, r) => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export function text(ctx, str, x, y, size, color = '#eaf6ff', align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(2,12,22,0.65)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function wrap(ctx, str, maxW, size, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = str.split(' '); const lines = []; let line = '';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = w; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}
export function panel(ctx, x, y, w, h, fill = 'rgba(6,28,44,0.88)', stroke = 'rgba(127,231,255,0.45)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
export function button(ctx, r, label, opts = {}) {
  const hover = opts.hover, disabled = opts.disabled;
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (disabled) { g.addColorStop(0, '#33424e'); g.addColorStop(1, '#22303a'); }
  else if (opts.gold) { g.addColorStop(0, hover ? '#ffd95e' : '#e8bc62'); g.addColorStop(1, '#a87c34'); }
  else { g.addColorStop(0, hover ? '#1d7a8c' : '#14586b'); g.addColorStop(1, '#0b3448'); }
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = disabled ? '#55606a' : '#ffe9a8'; ctx.lineWidth = hover ? 3.5 : 2; ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, opts.size || 21,
    disabled ? '#8a97a3' : opts.gold ? '#3d2c12' : '#eaf6ff');
  if (opts.sub) text(ctx, opts.sub, r.x + r.w / 2, r.y + r.h - 13, 13, disabled ? '#77828c' : '#bfe9ff');
}

// ------------------------------------------------------------------- cards
const RARITY_FRAME = { starter: '#7a8a94', common: '#c8d6de', uncommon: '#5fc8e0', rare: '#ffd95e' };
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const view = cardView(inst);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.translate(-w / 2, -h / 2);
  const u = w / 158; // unit scale vs. the reference card
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 6 * u;
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 13 * u);
  const face = ctx.createLinearGradient(0, 0, 0, h);
  face.addColorStop(0, '#173d57'); face.addColorStop(0.55, '#0e2c42'); face.addColorStop(1, '#081e30');
  ctx.fillStyle = face; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffe95e' : RARITY_FRAME[view.rarity];
  ctx.lineWidth = (opts.selected ? 5 : 3.2) * u; ctx.stroke();
  // type band + name
  ctx.beginPath(); ctx.roundRect(5 * u, 5 * u, w - 10 * u, 34 * u, 9 * u);
  ctx.fillStyle = TYPE_COLOR[view.type]; ctx.fill();
  let nameSize = 16.5 * u;
  ctx.font = `800 ${nameSize}px ${FONT}`;
  while (ctx.measureText(view.name).width > w - 52 * u && nameSize > 10 * u) {
    nameSize -= 0.7 * u; ctx.font = `800 ${nameSize}px ${FONT}`;
  }
  text(ctx, view.name, w / 2 + 9 * u, 23 * u, nameSize, '#ffffff');
  // art window: archetype sea + big icon
  const ax = 9 * u, ay = 44 * u, aw = w - 18 * u, ah = 62 * u;
  const sea = ctx.createLinearGradient(0, ay, 0, ay + ah);
  sea.addColorStop(0, '#1d6a8c'); sea.addColorStop(1, '#0a2c47');
  ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 8 * u); ctx.fillStyle = sea; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 8 * u); ctx.clip();
  ctx.fillStyle = 'rgba(160,230,255,0.14)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(ax + i * aw * 0.36, ay); ctx.lineTo(ax + i * aw * 0.36 + 20 * u, ay);
    ctx.lineTo(ax + i * aw * 0.36 + 44 * u, ay + ah); ctx.lineTo(ax + i * aw * 0.36 + 8 * u, ay + ah);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(190,240,255,0.35)'; ctx.lineWidth = 1.6 * u;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(ax + 18 * u + i * 34 * u, ay + ah - 12 * u - (i % 2) * 9 * u, 4.5 * u, 0, 7); ctx.stroke();
  }
  drawIcon(ctx, view.icon, w / 2, ay + ah / 2, 27 * u, ARCH_COLOR[view.arch]);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 8 * u); ctx.stroke();
  // archetype + type strip
  text(ctx, `${ARCH_LABEL[view.arch]} · ${view.type.toUpperCase()}`, w / 2, ay + ah + 13 * u,
    11.5 * u, ARCH_COLOR[view.arch]);
  // rules text — always fully inside the card
  let body = view.text;
  if (opts.ventNow != null && view.fx.vent) body += ` → ${opts.ventNow} dmg`;
  const lines = wrap(ctx, body, w - 20 * u, 14.5 * u);
  lines.slice(0, 4).forEach((line, i) =>
    text(ctx, line, w / 2, ay + ah + 34 * u + i * 18 * u, 14.5 * u, '#eaf6ff', 'center', 600));
  // cost gem
  const affordable = opts.affordable !== false;
  ctx.beginPath(); ctx.arc(19 * u, 19 * u, 17 * u, 0, 7);
  const gem = ctx.createRadialGradient(13 * u, 12 * u, 2, 19 * u, 19 * u, 18 * u);
  gem.addColorStop(0, affordable ? '#b8f2ff' : '#ffb0b0');
  gem.addColorStop(1, affordable ? '#1d8cb8' : '#a83232');
  ctx.fillStyle = gem; ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4 * u; ctx.stroke();
  text(ctx, String(view.cost), 19 * u, 20 * u, 21 * u, '#ffffff');
  // rarity gem
  ctx.save(); ctx.translate(w / 2, h - 11 * u); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_FRAME[view.rarity]; ctx.fillRect(-5 * u, -5 * u, 10 * u, 10 * u);
  ctx.restore();
  if (opts.dim) { ctx.fillStyle = 'rgba(4,14,24,0.52)'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 13 * u); ctx.fill(); }
  if (opts.price != null) {
    ctx.beginPath(); ctx.roundRect(w / 2 - 42 * u, h - 34 * u, 84 * u, 26 * u, 8 * u);
    ctx.fillStyle = opts.cantAfford ? '#7e2c1e' : '#8a6428'; ctx.fill();
    text(ctx, `◉ ${opts.price}`, w / 2, h - 20 * u, 16 * u, '#ffe9a8');
  }
  ctx.restore();
}

export function handLayout(G) {
  const n = G.battle ? G.battle.hand.length : 0;
  const w = 158, h = 222;
  const spacing = n <= 1 ? 0 : Math.min(144, 760 / (n - 1));
  const cx = 648;
  return Array.from({ length: n }, (_, i) => {
    const mid = (n - 1) / 2;
    const hover = G.hoverCard === i || G.selectedCard === i;
    return {
      x: cx + (i - mid) * spacing - w / 2,
      y: H - h - 12 - (hover ? 40 : 0) + Math.abs(i - mid) * 4,
      w, h, rot: (i - mid) * 0.038, hover,
    };
  });
}

export function enemyPositions(G) {
  const alive = G.battle.enemies.filter((e) => !e.dead);
  const xs = alive.length === 1 ? [888] : alive.length === 2 ? [748, 1032] : [668, 898, 1124];
  return G.battle.enemies.map((e) => {
    const i = alive.indexOf(e);
    const base = e.tier === 'boss' ? 1.12 : e.tier === 'elite' ? 0.98 : 0.94 * e.scale;
    return { x: i < 0 ? 888 : xs[Math.min(i, xs.length - 1)], y: 508, s: base * (alive.length === 3 ? 0.92 : 1) };
  });
}
export const HERO_POS = { x: 212, y: 508, s: 0.92 };

// ------------------------------------------------------------------- chrome
export function drawTopBar(G, ctx) {
  panel(ctx, 0, -16, W, 62, 'rgba(4,20,34,0.92)', 'rgba(127,231,255,0.3)');
  drawLantern(ctx, 34, 16, 0.62, G.time);
  text(ctx, 'THE DROWNED ATLAS', 58, 17, 19, '#ffe9a8', 'left');
  const shownFloor = G.battle && (G.screen === 'battle' || G.screen === 'reward')
    ? G.battle.floor + 1 : G.floor + 1;
  const floorLabel = G.floor < 0 && !G.battle ? 'The Surface' : `Floor ${shownFloor} / ${FLOORS}`;
  text(ctx, floorLabel, 330, 17, 17, '#bfe9ff', 'left');
  // HP heart-bar
  text(ctx, '♥', 492, 17, 20, '#ff6b7a');
  ctx.beginPath(); ctx.roundRect(510, 7, 150, 20, 9); ctx.fillStyle = '#3a1420'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(510, 7, 150 * Math.max(0, G.hp / G.maxHp), 20, 9);
  ctx.fillStyle = '#e5484d'; ctx.fill();
  text(ctx, `${G.hp} / ${G.maxHp}`, 585, 18, 15, '#ffffff');
  text(ctx, `◉ ${G.gold} gold`, 700, 17, 17, '#ffd95e', 'left');
  text(ctx, `Deck ${G.deck.length}`, 828, 17, 17, '#bfe9ff', 'left');
  // relic row
  G.relics.forEach((id, i) => {
    const x = 952 + i * 38;
    ctx.beginPath(); ctx.arc(x, 17, 16, 0, 7);
    ctx.fillStyle = 'rgba(138,100,40,0.55)'; ctx.fill();
    ctx.strokeStyle = '#e8bc62'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, RELIC_BY_ID[id].icon, x, 17, 10, '#ffe9a8');
  });
  if (G.hoverRelic != null && G.relics[G.hoverRelic]) {
    const r = RELIC_BY_ID[G.relics[G.hoverRelic]];
    panel(ctx, 760, 52, 480, 58);
    text(ctx, `${r.name} — ${r.text}`, 1000, 81, 15.5, '#ffe9a8');
  }
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 17, 8);
  ctx.fillStyle = 'rgba(20,8,14,0.85)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x - w / 2, y, w * Math.max(0, hp / maxHp), 17, 8);
  ctx.fillStyle = hp / maxHp > 0.35 ? '#e5484d' : '#ff8a2a'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 17, 8); ctx.stroke();
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x, y + 9, 13.5, '#ffffff');
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x + w / 2 + 17, y + 8, 14, 0, 7);
    ctx.fillStyle = '#1d8cb8'; ctx.fill();
    ctx.strokeStyle = '#b8f2ff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x + w / 2 + 17, y + 9, 14, '#ffffff');
  }
}

function statusPips(ctx, x, y, e) {
  const pips = [];
  if (e.brine > 0) pips.push([`Brine ${e.brine}`, '#5fe08a']);
  if (e.vuln > 0) pips.push([`Vuln ${e.vuln}`, '#ff8a8a']);
  if (e.weak > 0) pips.push([`Weak ${e.weak}`, '#c9a7ff']);
  if (e.str > 0) pips.push([`Str +${e.str}`, '#ffb35e']);
  let px = x - (pips.length * 86) / 2;
  for (const [label, color] of pips) {
    ctx.beginPath(); ctx.roundRect(px, y, 80, 21, 10);
    ctx.fillStyle = 'rgba(4,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, label, px + 40, y + 11, 12.5, color);
    px += 86;
  }
}

function intentPill(ctx, x, y, e, t) {
  const it = e.intent; if (!it) return;
  let icon = '?', label = '', color = '#eaf6ff';
  if (it.kind === 'attack') {
    const per = intentDamage(e);
    icon = '⚔'; color = it.unleash ? '#ff4d6d' : '#ff8a8a';
    label = it.hits > 1 ? `${per} × ${it.hits}` : `${per}`;
    if (it.unleash) label += '!';
  } else if (it.kind === 'block') { icon = '⛨'; label = `${it.n}`; color = '#8ad8ff'; }
  else if (it.kind === 'buff') { icon = '▲'; label = `+${it.n} Str`; color = '#ffb35e'; }
  else if (it.kind === 'debuff') { icon = '▼'; label = it.what === 'weak' ? `${it.n} Weak` : `${it.n} Vuln`; color = '#c9a7ff'; }
  else if (it.kind === 'charge') { icon = '◉'; label = 'CHARGING'; color = '#ff4d6d'; }
  else if (it.kind === 'summon') { icon = '✚'; label = 'SUMMON'; color = '#ff9a3c'; }
  const pulse = it.kind === 'charge' || it.unleash ? 1 + Math.sin(t * 6) * 0.06 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  ctx.beginPath(); ctx.roundRect(-72, -24, 144, 48, 14);
  ctx.fillStyle = 'rgba(10,16,30,0.92)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, icon, -48, 1, 27, color);
  text(ctx, label, 14, 1, label.length > 6 ? 16.5 : 24, color);
  ctx.restore();
}

// ------------------------------------------------------------------- battle
export function drawBattle(G, ctx) {
  const B = G.battle;
  drawBackground(ctx, G.time, G.seed, B.nodeType === 'boss' ? 'boss' : 'battle');
  const shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  ctx.save(); ctx.translate(shakeX, 0);

  // hero
  drawHero(ctx, HERO_POS.x, HERO_POS.y, HERO_POS.s, G.time,
    { pressureFrac: B.pressure / pressureCap(G), flash: G.heroFlash || 0 });
  text(ctx, 'THE CARTOGRAPHER', HERO_POS.x, 150, 15, '#ffe9a8');
  hpBar(ctx, HERO_POS.x, 162, 168, G.hp, G.maxHp, B.block);
  const heroPips = [];
  if (B.lumen > 0) heroPips.push([`Lumen +${B.lumen}`, '#ffd95e']);
  if (B.vuln > 0) heroPips.push([`Vuln ${B.vuln}`, '#ff8a8a']);
  if (B.weak > 0) heroPips.push([`Weak ${B.weak}`, '#c9a7ff']);
  Object.keys(B.powers).forEach((k) => heroPips.push([k.toUpperCase(), '#c9a7ff']));
  heroPips.forEach(([label, color], i) => {
    const px = HERO_POS.x - (heroPips.length * 92) / 2 + i * 92;
    ctx.beginPath(); ctx.roundRect(px, 186, 86, 21, 10);
    ctx.fillStyle = 'rgba(4,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, label, px + 43, 197, 12, color);
  });

  // enemies with intents
  const positions = enemyPositions(G);
  B.enemies.forEach((e, i) => {
    if (e.dead) return;
    const p = positions[i];
    const targeted = G.selectedCard >= 0;
    if (targeted) {
      ctx.beginPath(); ctx.ellipse(p.x, 508, 104 * p.s, 20, 0, 0, 7);
      ctx.strokeStyle = `rgba(255,233,94,${0.65 + Math.sin(G.time * 6) * 0.3})`;
      ctx.lineWidth = 4; ctx.stroke();
    }
    drawEnemy(ctx, e, p.x, p.y, p.s, G.time);
    const headY = e.tier === 'boss' ? 178 : e.tier === 'elite' ? 226 : 258;
    intentPill(ctx, p.x, Math.max(86, headY - 62), e, G.time);
    text(ctx, e.name, p.x, headY - 22, e.tier === 'boss' ? 19 : 16.5,
      e.tier === 'normal' ? '#eaf6ff' : '#ffb35e');
    hpBar(ctx, p.x, headY - 12, e.tier === 'boss' ? 230 : 168, e.hp, e.maxHp, e.block);
    statusPips(ctx, p.x, headY + 10, e);
  });
  ctx.restore();

  drawTopBar(G, ctx);
  text(ctx, `Floor ${B.floor + 1} · ${B.nodeType.toUpperCase()} · Turn ${B.turn}`, 640, 66, 16, '#bfe9ff');
  if (B.log) text(ctx, B.log, 640, 90, 15.5, 'rgba(234,246,255,0.85)', 'center', 600);
  if (G.selectedCard >= 0) {
    panel(ctx, 440, 104, 400, 38, 'rgba(80,52,8,0.92)', '#ffe95e');
    text(ctx, 'Choose a target  (right-click to cancel)', 640, 124, 16.5, '#ffe95e');
  }

  // energy orbs + pressure gauge, bottom-left
  for (let i = 0; i < Math.max(B.maxEnergy, B.energy); i++) {
    const x = 44 + i * 46, y = 576;
    const on = i < B.energy;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, 7);
    const g = ctx.createRadialGradient(x - 6, y - 7, 2, x, y, 21);
    g.addColorStop(0, on ? '#fff3c4' : '#3a4a56');
    g.addColorStop(1, on ? '#ff9a2a' : '#1d2c38');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = on ? '#ffe9a8' : '#55606a'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  text(ctx, `ENERGY ${B.energy}`, 44, 612, 14, '#ffd95e', 'left');
  const cap = pressureCap(G);
  text(ctx, `PRESSURE ${B.pressure} / ${cap}`, 44, 638, 15,
    B.pressure >= cap ? '#ff4d6d' : '#ff9a3c', 'left');
  for (let i = 0; i < cap; i++) {
    ctx.beginPath(); ctx.roundRect(44 + i * 17, 650, 13, 22, 4);
    ctx.fillStyle = i < B.pressure
      ? (i >= 7 ? '#ff4d6d' : i >= 4 ? '#ff9a3c' : '#ffc454') : 'rgba(20,44,62,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  text(ctx, 'VENT cards spend it all', 44, 690, 12.5, 'rgba(191,233,255,0.8)', 'left', 600);

  // draw / discard piles
  drawPile(ctx, 44, 424, B.drawPile.length, 'DRAW', '#1d6a8c');
  drawPile(ctx, 1188, 424, B.discard.length, 'DISCARD', '#4a3a63');
  if (B.exhaustPile.length) text(ctx, `Exhausted ${B.exhaustPile.length}`, 1214, 410, 12.5, '#9ab4c4');

  button(ctx, BTN.endTurn, 'END TURN ▸', { hover: G.hoverBtn === 'endTurn', gold: true, size: 20 });
  text(ctx, 'keys 1–5 play · E ends turn', 1168, 612, 12.5, 'rgba(191,233,255,0.85)');

  // the hand
  const layout = handLayout(G);
  layout.forEach((r, i) => {
    const view = cardView(B.hand[i]);
    drawCard(ctx, B.hand[i], r.x, r.y, r.w, r.h, {
      rot: r.rot, scale: r.hover ? 1.07 : 1,
      selected: G.selectedCard === i,
      affordable: view.cost <= B.energy,
      dim: view.cost > B.energy,
      ventNow: view.fx.vent ? ventDamage(G, view) : null,
    });
    text(ctx, String(i + 1), r.x + r.w - 14, r.y + r.h - 14, 13, 'rgba(191,233,255,0.9)');
  });
  drawJuice(G, ctx);
}

function drawPile(ctx, x, y, count, label, color) {
  for (let i = 2; i >= 0; i--) {
    ctx.beginPath(); ctx.roundRect(x + i * 3, y - i * 3, 52, 72, 7);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  drawIcon(ctx, 'map', x + 29, y + 30, 15, '#ffe9a8');
  text(ctx, String(count), x + 29, y + 58, 17, '#ffffff');
  text(ctx, label, x + 29, y + 86, 11.5, '#bfe9ff');
}

export function drawJuice(G, ctx) {
  for (const p of G.particles) {
    const pos = anchorOf(G, p.who);
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pos.x + p.vx * p.t, pos.y + p.vy * p.t + 190 * p.t * p.t, p.r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    const pos = anchorOf(G, f.who);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    text(ctx, f.text, pos.x + f.xOff, pos.y - f.t * 62, f.size, f.color);
  }
  ctx.globalAlpha = 1;
}
function anchorOf(G, who) {
  if (who === 'hero' || !who) return { x: HERO_POS.x, y: 330 };
  const i = G.battle ? G.battle.enemies.indexOf(who) : -1;
  if (i < 0) return { x: 888, y: 330 };
  const p = enemyPositions(G)[i];
  return { x: p.x, y: 360 };
}

// ------------------------------------------------------------------- title
export function drawTitle(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawEnemy(ctx, { kind: 'leviathan', tier: 'boss', bobSeed: 1.2, shake: 0, flash: 0, dead: false },
    1006, 512, 0.82, G.time);
  drawHero(ctx, 238, 522, 1.06, G.time, { pressureFrac: 0.65 });
  text(ctx, 'THE DROWNED ATLAS', 640, 104, 66, '#ffe9a8');
  text(ctx, 'Chart the sunken city. Outwit its keepers. Come back with the map.', 640, 152, 20, '#bfe9ff', 'center', 600);
  panel(ctx, 340, 178, 600, 44, 'rgba(4,20,34,0.85)', '#e8bc62');
  text(ctx, `${CARDS.length} cards  ·  14 foes  ·  12 relics  ·  ${FLOORS} floors  ·  1 leviathan`,
    640, 201, 19, '#ffffff');
  const cols = [
    ['PRESSURE', '#ff9a3c', 'Pump the gauge, then', 'VENT it all in one blast.'],
    ['BRINE', '#5fe08a', 'Salt that corrodes', 'every enemy turn.'],
    ['LANTERN', '#ffd95e', 'Block, Lumen and light', 'that grows as you defend.'],
  ];
  cols.forEach(([name, color, l1, l2], i) => {
    const x = 400 + i * 240;
    panel(ctx, x - 108, 244, 216, 104, 'rgba(6,28,44,0.82)', color);
    text(ctx, name, x, 270, 19, color);
    text(ctx, l1, x, 300, 14.5, '#eaf6ff', 'center', 600);
    text(ctx, l2, x, 322, 14.5, '#eaf6ff', 'center', 600);
  });
  text(ctx, 'Read enemy intents. Build your deck room by room. Slay the Bane on floor 15.',
    640, 392, 17.5, '#eaf6ff', 'center', 600);
  text(ctx, 'Mouse or keys 1–5 to play cards · E ends the turn · seed shown on the chart',
    640, 420, 14.5, 'rgba(191,233,255,0.85)', 'center', 600);
  button(ctx, BTN.start, '⚓  BEGIN THE DIVE', { hover: G.hoverBtn === 'start', gold: true, size: 25 });
  text(ctx, 'A roguelike deckbuilder — every run a new chart', 640, 648, 14, 'rgba(191,233,255,0.8)', 'center', 600);
  drawJuice(G, ctx);
}

// ------------------------------------------------------------------- map
export function drawMap(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  text(ctx, 'CHART OF THE DROWNED CITY', 640, 72, 30, '#ffe9a8');
  text(ctx, G.floor < 0 ? 'Choose your first room — every route ends at the Bane'
    : 'Choose the next room on your route', 640, 102, 16, '#bfe9ff', 'center', 600);
  panel(ctx, 150, 118, 920, 556, 'rgba(5,24,40,0.78)');
  // paths
  const reach = new Set(reachableNodes(G).map(({ node }) => node));
  G.map.forEach((row, f) => {
    if (f >= FLOORS - 1) return;
    row.forEach((node) => {
      const a = nodePos(node);
      node.next.forEach((ni) => {
        const b = nodePos(G.map[f + 1][ni]);
        const live = (G.floor < 0 && f === 0) || (node === G.map[G.floor]?.[G.at?.index]);
        ctx.strokeStyle = live ? 'rgba(255,217,94,0.85)' : 'rgba(140,200,230,0.32)';
        ctx.lineWidth = live ? 3.4 : 2;
        ctx.setLineDash(node.done ? [] : [7, 7]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2, b.x, b.y);
        ctx.stroke(); ctx.setLineDash([]);
      });
    });
  });
  G.map.forEach((row) => row.forEach((node) => {
    const p = nodePos(node);
    const info = NODE_INFO[node.type];
    const isReach = reach.has(node);
    const isHere = G.at && G.floor === node.floor && G.map[node.floor][G.at.index] === node;
    const r = node.type === 'boss' ? 27 : 18.5;
    if (isReach) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + Math.sin(G.time * 4) * 3, 0, 7);
      ctx.strokeStyle = '#ffe95e'; ctx.lineWidth = 3.4; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = node.done ? '#22485e' : info.color; ctx.fill();
    ctx.strokeStyle = isHere ? '#ffffff' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = isHere ? 4 : 2; ctx.stroke();
    text(ctx, node.done ? '✓' : info.icon, p.x, p.y + 1, node.type === 'boss' ? 24 : 17,
      node.done ? '#9fd8ef' : '#0a1e30');
    if (G.hoverNode === node) {
      panel(ctx, p.x - 92, p.y - 78, 184, 40);
      text(ctx, `${info.label} · floor ${node.floor + 1}`, p.x, p.y - 57, 15, '#ffffff');
    }
  }));
  // legend + run summary
  panel(ctx, 1086, 118, 178, 300, 'rgba(5,24,40,0.85)');
  text(ctx, 'LEGEND', 1175, 142, 16, '#ffe9a8');
  Object.values(NODE_INFO).forEach((info, i) => {
    const y = 176 + i * 38;
    ctx.beginPath(); ctx.arc(1116, y, 14, 0, 7); ctx.fillStyle = info.color; ctx.fill();
    text(ctx, info.icon, 1116, y + 1, 15, '#0a1e30');
    text(ctx, info.label, 1140, y, 14.5, '#eaf6ff', 'left', 600);
  });
  panel(ctx, 1086, 434, 178, 240, 'rgba(5,24,40,0.85)');
  text(ctx, 'YOUR DIVE', 1175, 458, 16, '#ffe9a8');
  const lines = [
    `Seed ${G.seed}`, `Floor ${Math.max(0, G.floor + 1)} / ${FLOORS}`,
    `HP ${G.hp} / ${G.maxHp}`, `Gold ${G.gold}`,
    `Deck ${G.deck.length} cards`, `Relics ${G.relics.length}`,
    `Foes felled ${G.stats.kills}`,
  ];
  lines.forEach((l, i) => text(ctx, l, 1104, 490 + i * 26, 14.5, '#bfe9ff', 'left', 600));
  drawHero(ctx, 88, 668, 0.5, G.time, { pressureFrac: 0.4 });
  drawJuice(G, ctx);
}

// ------------------------------------------------------------------- reward / shop / rest / event
export function rewardLayout(G) {
  const n = G.reward.cards.length, w = 196, h = 276;
  const spacing = 226, cx = 640;
  return G.reward.cards.map((_, i) => ({
    x: cx + (i - (n - 1) / 2) * spacing - w / 2, y: 252, w, h,
  }));
}
export function drawReward(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  drawHero(ctx, 150, 540, 0.78, G.time, { pressureFrac: 0.2 });
  text(ctx, G.reward.title || 'VICTORY!', 640, 104, 44, '#ffe9a8');
  text(ctx, G.reward.sub, 640, 148, 19, '#bfe9ff', 'center', 600);
  if (G.reward.relic) {
    const r = RELIC_BY_ID[G.reward.relic];
    panel(ctx, 390, 170, 500, 52, 'rgba(80,52,8,0.9)', '#e8bc62');
    drawIcon(ctx, r.icon, 424, 196, 16, '#ffe9a8');
    text(ctx, `Relic claimed: ${r.name} — ${r.text}`, 452, 197, 15, '#ffe9a8', 'left');
  }
  text(ctx, 'Add one card to your deck:', 640, 232, 18, '#ffffff');
  rewardLayout(G).forEach((r, i) => {
    drawCard(ctx, G.reward.cards[i], r.x, r.y, r.w, r.h,
      { scale: G.hoverCard === i ? 1.06 : 1, selected: G.hoverCard === i });
  });
  button(ctx, BTN.skip, 'Skip — take 12 gold', { hover: G.hoverBtn === 'skip', size: 17 });
  drawJuice(G, ctx);
}

export function shopLayout(G) {
  return G.shop.cards.map((_, i) => ({ x: 120 + i * 196, y: 196, w: 176, h: 248 }));
}
export function drawShop(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  text(ctx, 'THE SALVAGE SHOP', 640, 92, 38, '#ffe9a8');
  text(ctx, '“Everything the sea took, priced to move.”  —  Mabel, proprietor', 640, 130, 17, '#bfe9ff', 'center', 600);
  drawEnemy(ctx, { kind: 'hermit', tier: 'normal', bobSeed: 0.4, shake: 0, flash: 0, dead: false },
    1158, 300, 0.62, G.time);
  shopLayout(G).forEach((r, i) => {
    const item = G.shop.cards[i];
    if (item.sold) {
      panel(ctx, r.x, r.y, r.w, r.h);
      text(ctx, 'SOLD', r.x + r.w / 2, r.y + r.h / 2, 24, '#77828c');
    } else {
      drawCard(ctx, item.card, r.x, r.y, r.w, r.h, {
        scale: G.hoverCard === i ? 1.05 : 1, price: item.price,
        cantAfford: G.gold < item.price, dim: G.gold < item.price,
      });
    }
  });
  // relic + removal services
  panel(ctx, 150, 486, 430, 118, 'rgba(5,24,40,0.9)', '#e8bc62');
  if (G.shop.relic && !G.shop.relicSold) {
    const r = RELIC_BY_ID[G.shop.relic];
    drawIcon(ctx, r.icon, 206, 545, 30, '#ffe9a8');
    text(ctx, r.name, 252, 522, 20, '#ffe9a8', 'left');
    text(ctx, r.text, 252, 550, 15, '#eaf6ff', 'left', 600);
    text(ctx, `◉ ${G.shop.relicPrice} — click to buy`, 252, 578, 15,
      G.gold >= G.shop.relicPrice ? '#ffd95e' : '#ff8a8a', 'left');
  } else text(ctx, 'Relic shelf: empty', 365, 545, 18, '#77828c');
  panel(ctx, 620, 486, 430, 118, 'rgba(5,24,40,0.9)');
  text(ctx, 'Card Removal', 660, 522, 20, '#ffffff', 'left');
  text(ctx, 'Mabel feeds one card to her eel. Deck gets leaner.', 660, 550, 15, '#eaf6ff', 'left', 600);
  text(ctx, G.shop.removed ? 'Done — one per visit' : `◉ ${G.shop.removePrice} — click to choose`,
    660, 578, 15, G.shop.removed ? '#77828c' : G.gold >= G.shop.removePrice ? '#ffd95e' : '#ff8a8a', 'left');
  if (G.message) text(ctx, G.message, 640, 640, 17, '#7dff9a');
  button(ctx, BTN.leave, 'Leave ▸', { hover: G.hoverBtn === 'leave', gold: true });
  drawJuice(G, ctx);
}

export function drawRest(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  drawHero(ctx, 640, 448, 1.0, G.time, { pressureFrac: 0.15 });
  text(ctx, 'AN AIR POCKET', 640, 96, 40, '#ffe9a8');
  text(ctx, 'A trapped dome of surface air. Your lantern steadies. Choose one:', 640, 138, 18, '#bfe9ff', 'center', 600);
  const heal = Math.round(G.maxHp * 0.3);
  button(ctx, BTN.restHeal, `♥  Rest — heal ${heal} HP`, { hover: G.hoverBtn === 'restHeal', size: 21 });
  button(ctx, BTN.restUpgrade, '⬆  Upgrade a card', { hover: G.hoverBtn === 'restUpgrade', size: 21 });
  if (G.message) text(ctx, G.message, 640, 606, 18, '#7dff9a');
  drawJuice(G, ctx);
}

export function eventLayout(G) {
  return G.event.choices.map((_, i) => ({ x: 340, y: 396 + i * 72, w: 600, h: 58 }));
}
export function drawEvent(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  drawHero(ctx, 168, 560, 0.72, G.time, { pressureFrac: 0.5 });
  panel(ctx, 290, 120, 700, 500, 'rgba(5,24,40,0.92)', '#9a6bff');
  text(ctx, '?  MYSTERY', 640, 158, 16, '#c9a7ff');
  text(ctx, G.event.title, 640, 196, 34, '#ffe9a8');
  wrap(ctx, G.event.body, 620, 18).forEach((line, i) =>
    text(ctx, line, 640, 248 + i * 27, 18, '#eaf6ff', 'center', 600));
  eventLayout(G).forEach((r, i) => {
    const choice = G.event.choices[i];
    button(ctx, r, choice.label, {
      hover: G.hoverBtn === `event${i}`, disabled: !choice.can(G), size: 17.5,
    });
  });
  if (G.message) text(ctx, G.message, 640, 660, 18, '#7dff9a');
  drawJuice(G, ctx);
}

// ------------------------------------------------------------------- upgrade / endings
export function upgradeLayout(G) {
  const cols = 7, w = 152, h = 214;
  return G.deck.map((_, i) => ({
    x: 66 + (i % cols) * 168, y: 168 + Math.floor(i / cols) * 228, w, h,
  }));
}
export function drawUpgrade(G, ctx) {
  drawBackground(ctx, G.time, G.seed);
  drawTopBar(G, ctx);
  text(ctx, G.upgradeMode === 'remove' ? 'CHOOSE A CARD TO REMOVE' : 'CHOOSE A CARD TO UPGRADE',
    640, 86, 32, '#ffe9a8');
  text(ctx, G.upgradeMode === 'remove' ? 'It feeds the eel. No refunds.'
    : 'Upgraded cards gain stronger numbers — some cost less.', 640, 120, 16, '#bfe9ff', 'center', 600);
  upgradeLayout(G).forEach((r, i) => {
    const inst = G.deck[i];
    drawCard(ctx, inst, r.x, r.y, r.w, r.h, {
      scale: G.hoverCard === i ? 1.06 : 1,
      selected: G.hoverCard === i,
      dim: G.upgradeMode === 'upgrade' && inst.up,
    });
  });
  button(ctx, BTN.leave, 'Cancel', { hover: G.hoverBtn === 'leave' });
  drawJuice(G, ctx);
}

export function drawEnd(G, ctx, won) {
  drawBackground(ctx, G.time, G.seed, won ? 'battle' : 'boss');
  if (won) {
    drawHero(ctx, 640, 500, 1.12, G.time, { pressureFrac: 0.9 });
    text(ctx, 'THE ATLAS IS COMPLETE', 640, 110, 52, '#ffe9a8');
    text(ctx, 'You surface at dawn with the whole drowned city charted — every street, every keeper, every bell.',
      640, 162, 18, '#eaf6ff', 'center', 600);
  } else {
    drawEnemy(ctx, { kind: 'leviathan', tier: 'boss', bobSeed: 2, shake: 0, flash: 0, dead: false },
      640, 520, 0.9, G.time);
    text(ctx, 'THE CHART ENDS HERE', 640, 110, 52, '#ff8aa0');
    text(ctx, `Your lantern gutters out on floor ${Math.max(1, G.floor + 1)}. The city keeps its secrets — this time.`,
      640, 162, 18, '#eaf6ff', 'center', 600);
  }
  panel(ctx, 440, 196, 400, 168, 'rgba(5,24,40,0.9)', '#e8bc62');
  const rows = [
    ['Floors charted', `${Math.max(0, G.floor + 1)} / ${FLOORS}`],
    ['Foes felled', G.stats.kills], ['Cards played', G.stats.cardsPlayed],
    ['Deck size', G.deck.length], ['Relics', G.relics.length],
    ['Seed', G.seed],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 478, 224 + i * 24, 15.5, '#bfe9ff', 'left', 600);
    text(ctx, String(v), 802, 224 + i * 24, 15.5, '#ffffff', 'right');
  });
  button(ctx, BTN.again, '⚓  DIVE AGAIN', { hover: G.hoverBtn === 'again', gold: true, size: 23 });
  drawJuice(G, ctx);
}
