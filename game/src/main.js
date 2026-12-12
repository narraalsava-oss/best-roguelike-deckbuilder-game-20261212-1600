// main.js — boot, screen flow, and the room-to-room journey of a run.
// Combat rules live in combat.js, painting in render.js/art.js, clicks in
// input.js. Screenshot staging (?shot=battle|map|reward|boss) builds a rich
// deterministic mid-run state so the cover shots show the real game.

import { newRun, reachableNodes, rollCardRewards, rollRelic, gainGold, hasRelic, EVENTS } from './run.js';
import { startBattle } from './combat.js';
import { attachInput } from './input.js';
import { setAudioEnabled, sfx } from './audio.js';
import { RELIC_BY_ID } from './cards.js';
import {
  drawTitle, drawMap, drawBattle, drawReward, drawShop, drawRest,
  drawEvent, drawUpgrade, drawEnd,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || (shot ? 20261212 : (Math.random() * 1e9) | 0);

let G = newRun(seed);
G.mouse = { x: 0, y: 0 };

function fitCanvas() {
  if (shot) {
    canvas.style.width = '1280px'; canvas.style.height = '720px';
    const wrap = document.getElementById('wrap');
    wrap.style.alignItems = 'flex-start'; wrap.style.justifyContent = 'flex-start';
    return;
  }
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${720 * scale}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

// ------------------------------------------------------------------ flow
const flow = {
  reachable: () => reachableNodes(G),
  startRun() {
    const keepSeed = shot ? seed : (Math.random() * 1e9) | 0;
    G = newRun(G.screen === 'title' ? seed : keepSeed);
    G.mouse = { x: 0, y: 0 };
    G.screen = 'map';
    attachInputOnce();
  },
  enterNode(node, index) {
    G.at = { floor: node.floor, index };
    G.message = '';
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      startBattle(G, node.type);
      G.screen = 'battle';
    } else if (node.type === 'shop') {
      G.shop = {
        cards: rollCardRewards(G, 5).map((card) => ({
          card, sold: false,
          price: { common: 45, uncommon: 75, rare: 130 }[
            { jab: 'common' }[card.id] || rarityOf(card.id)] + G.rng.int(0, 15),
        })),
        relic: rollRelic(G), relicPrice: 150, relicSold: false,
        removePrice: 75, removed: false,
      };
      G.screen = 'shop';
    } else if (node.type === 'rest') {
      G.screen = 'rest';
    } else if (node.type === 'event') {
      G.event = G.rng.pick(EVENTS);
      G.screen = 'event';
    }
  },
  afterCombatAction() {
    const B = G.battle;
    if (!B || !B.over) return;
    if (!B.won) { G.screen = 'over'; return; }
    completeRoom();
    if (B.nodeType === 'boss') { G.screen = 'win'; sfx.win(); return; }
    const gold = gainGold(G, B.nodeType === 'elite' ? G.rng.int(35, 55) : G.rng.int(14, 28));
    const relic = B.nodeType === 'elite' ? rollRelic(G) : null;
    if (relic) { G.relics.push(relic); applyRelicPickup(relic); }
    G.reward = {
      title: B.nodeType === 'elite' ? 'ELITE FELLED!' : 'VICTORY!',
      sub: `+${gold} gold salvaged from the room.`,
      cards: rollCardRewards(G, hasRelic(G, 'hook') ? 4 : 3),
      relic,
    };
    G.hoverCard = -1;
    setTimeout(() => { if (G.screen === 'battle') G.screen = 'reward'; }, shot ? 0 : 650);
  },
  takeReward(i) {
    G.deck.push(G.reward.cards[i]);
    sfx.card();
    G.screen = 'map';
  },
  skipReward() { gainGold(G, 12); sfx.coin(); G.screen = 'map'; },
  buyCard(i) {
    const item = G.shop.cards[i];
    if (item.sold || G.gold < item.price) { G.message = 'Not enough gold.'; return; }
    G.gold -= item.price; item.sold = true;
    G.deck.push(item.card); sfx.coin();
    G.message = 'Added to your deck.';
  },
  buyRelic() {
    if (!G.shop.relic || G.shop.relicSold) return;
    if (G.gold < G.shop.relicPrice) { G.message = 'Not enough gold for the relic.'; return; }
    G.gold -= G.shop.relicPrice; G.shop.relicSold = true;
    G.relics.push(G.shop.relic); applyRelicPickup(G.shop.relic);
    sfx.power(); G.message = `${RELIC_BY_ID[G.shop.relic].name} claimed!`;
  },
  openRemoval() {
    if (G.shop.removed) { G.message = 'One removal per visit.'; return; }
    if (G.gold < G.shop.removePrice) { G.message = 'Not enough gold for removal.'; return; }
    flow.openUpgrade('remove', 'shop');
  },
  openUpgrade(mode, from) {
    G.upgradeMode = mode; G.upgradeFrom = from; G.screen = 'upgrade';
  },
  pickUpgrade(i) {
    if (G.upgradeMode === 'remove') {
      G.deck.splice(i, 1);
      G.gold -= G.shop.removePrice; G.shop.removed = true;
      G.screen = 'shop'; G.message = 'The eel is pleased.';
    } else {
      if (G.deck[i].up) { G.message = 'Already upgraded.'; return; }
      G.deck[i].up = true; sfx.power();
      if (G.upgradeFrom === 'rest') { completeRoom(); G.screen = 'map'; }
      else G.screen = G.upgradeFrom;
    }
  },
  cancelUpgrade() { G.screen = G.upgradeFrom || 'map'; },
  leaveRoom() { completeRoom(); G.screen = 'map'; },
  restHeal() {
    const heal = Math.round(G.maxHp * 0.3);
    G.hp = Math.min(G.maxHp, G.hp + heal);
    sfx.heal();
    if (hasRelic(G, 'bottle')) {
      const pool = G.deck.filter((c) => !c.up);
      if (pool.length) G.rng.pick(pool).up = true;
    }
    completeRoom(); G.screen = 'map';
  },
  chooseEvent(i) {
    const choice = G.event.choices[i];
    if (!choice.can(G)) return;
    G.message = choice.apply(G, rollRelic);
    if (G.hp <= 0) { G.hp = 0; G.screen = 'over'; return; }
    completeRoom();
    setTimeout(() => { if (G.screen === 'event') G.screen = 'map'; }, 1100);
  },
};

function rarityOf(id) {
  return { abyssalvent: 'rare', krakenink: 'rare', firstlight: 'rare', drownedbell: 'rare',
    pressureking: 'rare', saltcrown: 'rare', atlaspage: 'rare', leviathancall: 'rare',
    boiler: 'uncommon', rupture: 'uncommon', overcharge: 'uncommon', piston: 'uncommon',
    relief: 'uncommon', corrode: 'uncommon', saltstorm: 'uncommon', leech: 'uncommon',
    barnacle: 'uncommon', undertow: 'uncommon', lighthouse: 'uncommon', mirror: 'uncommon',
    signal: 'uncommon', keelhaul: 'uncommon', tidal: 'uncommon' }[id] || 'common';
}
function applyRelicPickup(id) {
  if (id === 'suit') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
}
function completeRoom() {
  if (!G.at) return;
  const node = G.map[G.at.floor][G.at.index];
  node.done = true;
  G.floor = G.at.floor;
}

// Input binds to a proxy so flow always sees the current run object.
let inputBound = false;
function attachInputOnce() {
  if (inputBound) return;
  inputBound = true;
  const proxy = new Proxy({}, {
    get: (_, k) => G[k],
    set: (_, k, v) => { G[k] = v; return true; },
  });
  attachInput(canvas, proxy, flow);
}
attachInputOnce();

// ------------------------------------------------------------------ shots
// Deterministic rich states for the four dossier screenshots.
function stageShot(name) {
  setAudioEnabled(false);
  G.frozen = true;
  G.time = 3.7;
  // a believable mid-run diver
  G.hp = 54; G.gold = 168;
  G.deck = ['jab', 'jab', 'bulkhead', 'bulkhead', 'flare', 'pump', 'venting', 'saltlash',
    'glassdome', 'trimwick', 'rupture', 'inkcloud', 'piston', 'mirror', 'boiler', 'sweep']
    .map((id) => ({ id, up: id === 'venting' || id === 'flare' }));
  G.relics = ['brass', 'pearl', 'compass', 'valve'];
  G.stats.kills = 9;
  if (name === 'title') { G.screen = 'title'; return; }
  if (name === 'map') {
    G.floor = 5; G.at = { floor: 5, index: 1 };
    for (let f = 0; f <= 5; f++) G.map[f].forEach((n, i) => { if (i === 1 || f < 3) n.done = i === 1; });
    G.map[5][1].done = true;
    G.screen = 'map';
  } else if (name === 'reward') {
    G.floor = 6; G.at = { floor: 6, index: 1 };
    G.reward = {
      title: 'ELITE FELLED!', sub: '+47 gold salvaged from the room.',
      cards: [{ id: 'abyssalvent', up: false }, { id: 'saltstorm', up: false }, { id: 'firstlight', up: false }],
      relic: 'lens',
    };
    G.relics.push('lens');
    G.screen = 'reward';
  } else if (name === 'boss') {
    G.floor = 13; G.at = { floor: 13, index: 1 };
    G.hp = 61; G.relics = ['brass', 'pearl', 'compass', 'valve', 'lens', 'heart'];
    startBattle(G, 'boss');
    const B = G.battle;
    B.turn = 4; B.pressure = 9; B.energy = 3; B.block = 11; B.lumen = 2;
    B.powers = { boiler: 2, barnacle: 4 };
    B.enemies[0].hp = 126; B.enemies[0].brine = 6; B.enemies[0].vuln = 2;
    B.enemies[0].intent = { kind: 'attack', n: 9, hits: 2 };
    B.hand = [{ id: 'pump', up: false }, { id: 'abyssalvent', up: true },
      { id: 'glassdome', up: false }, { id: 'saltlash', up: false }, { id: 'rupture', up: false }];
    B.log = 'The Bane circles the bell tower. Your gauge is screaming.';
    G.screen = 'battle';
  } else { // battle (cover)
    G.floor = 6; G.at = { floor: 7, index: 1 };
    startBattle(G, 'battle');
    const B = G.battle;
    // stage a three-foe mid-fight: intents up, brine ticking, pressure banked
    G.screen = 'battle';
    stageCoverBattle();
  }
}

async function stageCoverBattle() {
  const { spawnEnemy } = await import('./enemies.js');
  const B = G.battle;
  B.enemies = ['angler', 'squid', 'jelly'].map((id) => spawnEnemy(G.rng, id, 7));
  B.enemies[0].hp = 29; B.enemies[0].intent = { kind: 'charge', n: 0, hits: 1 }; B.enemies[0].charging = true;
  B.enemies[1].hp = 24; B.enemies[1].brine = 5; B.enemies[1].vuln = 1;
  B.enemies[1].intent = { kind: 'attack', n: 8, hits: 1 };
  B.enemies[2].hp = 19; B.enemies[2].block = 9;
  B.enemies[2].intent = { kind: 'debuff', n: 2, what: 'weak', hits: 1 };
  B.turn = 3; B.pressure = 7; B.energy = 3; B.block = 8; B.lumen = 1;
  B.powers = { boiler: 2 };
  B.hand = [{ id: 'venting', up: true }, { id: 'pump', up: false },
    { id: 'saltlash', up: false }, { id: 'glassdome', up: false }, { id: 'flare', up: true }];
  B.drawPile = G.deck.slice(0, 9); B.discard = G.deck.slice(9, 13);
  B.log = 'The angler is charging. Vent now, or brace?';
  G.floaters = [
    { who: B.enemies[1], text: '-5 brine', color: '#5fe08a', size: 21, t: 0.35, xOff: 0 },
    { who: 'hero', text: '+8 Block', color: '#8ad8ff', size: 21, t: 0.55, xOff: 10 },
  ];
}
if (shot) stageShot(shot);

// ------------------------------------------------------------------ loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.frozen) {
    G.time += dt;
    G.shake = Math.max(0, G.shake - dt * 42);
    if (G.heroFlash) G.heroFlash = Math.max(0, G.heroFlash - dt * 2.4);
    for (const f of G.floaters) f.t += dt;
    G.floaters = G.floaters.filter((f) => f.t < 1.3);
    for (const p of G.particles) p.t += dt;
    G.particles = G.particles.filter((p) => p.t < p.life);
    if (G.battle) for (const e of G.battle.enemies) {
      e.flash = Math.max(0, e.flash - dt * 2.6);
      e.shake = Math.max(0, e.shake - dt * 26);
    }
    if (Math.random() < dt * 0.35 && G.screen === 'battle') sfx.bubble();
  }
  ctx.clearRect(0, 0, 1280, 720);
  switch (G.screen) {
    case 'title': drawTitle(G, ctx); break;
    case 'map': drawMap(G, ctx); break;
    case 'battle': drawBattle(G, ctx); break;
    case 'reward': drawReward(G, ctx); break;
    case 'shop': drawShop(G, ctx); break;
    case 'rest': drawRest(G, ctx); break;
    case 'event': drawEvent(G, ctx); break;
    case 'upgrade': drawUpgrade(G, ctx); break;
    case 'win': drawEnd(G, ctx, true); break;
    case 'over': drawEnd(G, ctx, false); break;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
