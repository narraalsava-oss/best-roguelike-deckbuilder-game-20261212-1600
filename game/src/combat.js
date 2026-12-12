// combat.js — the fight engine: energy, hand, Pressure, intents, statuses.
// Pure state transitions on G.battle; render.js only draws, input.js only
// asks. Every number the player sees (intent damage, vent totals) is
// computed here so the UI can never lie.

import { cardView } from './cards.js';
import { spawnEnemy, rollIntent, intentDamage, pickEncounter } from './enemies.js';
import { hasRelic, pressureCap } from './run.js';
import { clamp } from './random.js';
import { sfx } from './audio.js';

export function startBattle(G, nodeType) {
  const floor = G.floor + 1;
  const ids = pickEncounter(G.rng, floor, nodeType);
  const B = {
    nodeType, floor, turn: 0,
    enemies: ids.map((id) => spawnEnemy(G.rng, id, floor)),
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: 0, pressure: 0,
    lumen: 0, vuln: 0, weak: 0, powers: {}, firstAttackUsed: false,
    over: false, won: false, log: '',
  };
  if (hasRelic(G, 'brass')) B.pressure += 2;
  if (G.nextFightPressure) { B.pressure += G.nextFightPressure; G.nextFightPressure = 0; }
  if (hasRelic(G, 'anchor')) B.block += 8;
  if (hasRelic(G, 'saltpouch')) B.enemies.forEach((e) => { e.brine += 3; });
  G.battle = B;
  for (const e of B.enemies) rollIntent(G.rng, e, B.enemies.length);
  startPlayerTurn(G, true);
  return B;
}

export function startPlayerTurn(G, first = false) {
  const B = G.battle;
  B.turn++; G.stats.turns++;
  B.block = first ? B.block : 0;
  B.energy = B.maxEnergy + (first && hasRelic(G, 'heart') ? 1 : 0);
  if (B.powers.boiler) addPressure(G, B.powers.boiler);
  if (B.powers.barnacle) B.block += B.powers.barnacle;
  let draw = 5 + (B.powers.tidal ? 1 : 0) + (first && hasRelic(G, 'compass') ? 1 : 0);
  drawCards(G, draw);
  if (G.vulnTurns > 0) G.vulnTurns--;
  B.log = first ? 'The water goes very quiet…' : `Turn ${B.turn} — your move, cartographer.`;
}

export function drawCards(G, n) {
  const B = G.battle;
  for (let i = 0; i < n; i++) {
    if (B.hand.length >= 10) return;
    if (B.drawPile.length === 0) {
      if (B.discard.length === 0) return;
      B.drawPile = G.rng.shuffle(B.discard);
      B.discard = [];
    }
    B.hand.push(B.drawPile.pop());
  }
}

export function addPressure(G, n) {
  const B = G.battle;
  B.pressure = clamp(B.pressure + n, 0, pressureCap(G));
}

// What a vent card would deal right now (shown live on the card).
export function ventDamage(G, view) {
  const B = G.battle;
  if (!view.fx.vent) return 0;
  return (view.fx.vent + (B.powers.ventking || 0)) * B.pressure;
}

function damageEnemy(G, e, raw, fx) {
  const B = G.battle;
  let dmg = Math.max(0, raw + B.lumen - (B.lumenPenalty || 0)) + (B.powers.lighthouse || 0);
  if (fx && fx.isFirstAttack && hasRelic(G, 'lens')) dmg += 6;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  e.flash = 1; e.shake = Math.min(10, 3 + dealt * 0.25);
  floater(G, e, dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt >= 18 ? '#ffd95e' : '#ffffff', dealt >= 18 ? 34 : 25);
  if (e.hp <= 0 && !e.dead) { e.dead = true; G.stats.kills++; burst(G, e, '#7fe7ff'); }
  return dealt;
}

function damagePlayer(G, raw, source) {
  const B = G.battle;
  let dmg = raw;
  if (B.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(B.block, dmg);
  B.block -= blocked;
  const dealt = dmg - blocked;
  G.hp -= dealt;
  G.shake = Math.min(12, 3 + dealt * 0.4);
  floater(G, 'hero', dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt > 0 ? '#ff8a8a' : '#bfe9ff', 27);
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (source && B.powers.inkveil) source.weak += 1;
  return dealt;
}

export function canPlay(G, handIndex) {
  const B = G.battle;
  if (!B || B.over || handIndex < 0 || handIndex >= B.hand.length) return false;
  return cardView(B.hand[handIndex]).cost <= B.energy;
}

// Play hand[handIndex] at enemies[targetIndex] (ignored for AoE/self cards).
export function playCard(G, handIndex, targetIndex = 0) {
  const B = G.battle;
  if (!canPlay(G, handIndex)) return false;
  const inst = B.hand[handIndex];
  const view = cardView(inst);
  const fx = view.fx;
  B.energy -= view.cost;
  B.hand.splice(handIndex, 1);
  G.stats.cardsPlayed++;
  const alive = B.enemies.filter((e) => !e.dead);
  const targets = fx.aoe ? alive : [alive[clamp(targetIndex, 0, alive.length - 1)]].filter(Boolean);
  const isAttack = view.type === 'attack';
  const firstAttack = isAttack && !B.firstAttackUsed;
  if (isAttack) B.firstAttackUsed = true;

  if (fx.pressure) addPressure(G, fx.pressure);
  if (fx.doublePressure) addPressure(G, B.pressure);
  if (fx.block) { B.block += fx.block; sfx.block(); floater(G, 'hero', `+${fx.block} Block`, '#8ad8ff', 21); }
  if (fx.blockPerPressure) {
    const b = fx.blockPerPressure * B.pressure;
    B.block += b; sfx.block(); floater(G, 'hero', `+${b} Block`, '#8ad8ff', 21);
  }
  if (fx.lumen) { B.lumen += fx.lumen; floater(G, 'hero', `+${fx.lumen} Lumen`, '#ffd95e', 21); }
  if (fx.energy) B.energy += fx.energy;
  if (fx.heal) { G.hp = Math.min(G.maxHp, G.hp + fx.heal); sfx.heal(); floater(G, 'hero', `+${fx.heal} HP`, '#7dff9a', 21); }
  if (fx.power) { applyPower(G, fx.power); sfx.power(); }

  let dealtTotal = 0;
  for (const e of targets) {
    if (fx.doubleBrine) e.brine *= 2;
    if (fx.brine) { e.brine += fx.brine; floater(G, e, `+${fx.brine} Brine`, '#5fe08a', 20); }
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.weak) e.weak += fx.weak;
    if (fx.healPerBrine && e.brine > 0) {
      const h = Math.min(e.brine, G.maxHp - G.hp);
      G.hp += h; sfx.heal(); floater(G, 'hero', `+${h} HP`, '#7dff9a', 21);
    }
    if (fx.dmg) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits && !e.dead; h++) {
        dealtTotal += damageEnemy(G, e, fx.dmg, { isFirstAttack: firstAttack && h === 0 });
      }
    }
    if (fx.vent) {
      const raw = ventDamage(G, view);
      dealtTotal += damageEnemy(G, e, raw - B.lumen - (B.powers.lighthouse || 0), {});
    }
  }
  if (fx.vent) { B.pressure = 0; sfx.vent(); G.shake = Math.max(G.shake, 7); }
  else if (dealtTotal >= 16) sfx.bigHit();
  else if (dealtTotal > 0) sfx.hit();
  else if (fx.brine || fx.weak) sfx.brine();
  else sfx.card();

  if (fx.draw) drawCards(G, fx.draw);
  if (view.type === 'power' || fx.exhaust) B.exhaustPile.push(inst);
  else B.discard.push(inst);
  B.log = `${view.name}${dealtTotal ? ` — ${dealtTotal} damage` : ''}.`;
  checkBattleEnd(G);
  return true;
}

function applyPower(G, id) {
  const B = G.battle;
  const table = {
    boiler: ['boiler', 2], 'boiler+': ['boiler', 3],
    barnacle: ['barnacle', 4], 'barnacle+': ['barnacle', 6],
    lighthouse: ['lighthouse', 2], 'lighthouse+': ['lighthouse', 3],
    tidal: ['tidal', 1], ventking: ['ventking', 2], saltcrown: ['saltcrown', 2],
  };
  const [key, val] = table[id] || [id, 1];
  B.powers[key] = Math.max(B.powers[key] || 0, val);
  floater(G, 'hero', 'POWER!', '#c9a7ff', 23);
}

export function endTurn(G) {
  const B = G.battle;
  if (!B || B.over) return;
  B.discard.push(...B.hand);
  B.hand = [];
  sfx.turn();

  // Enemies act on the intents the player has been staring at.
  for (const e of [...B.enemies]) { // snapshot: summons join next turn, not this one
    if (e.dead || G.hp <= 0 || !e.intent) continue;
    const it = e.intent;
    if (it.kind === 'attack') {
      const per = intentDamage(e);
      for (let h = 0; h < (it.hits || 1) && G.hp > 0; h++) damagePlayer(G, per, e);
      if (it.unleash) G.shake = 13;
    } else if (it.kind === 'block') {
      e.block += it.n; floater(G, e, `+${it.n} Block`, '#8ad8ff', 20);
    } else if (it.kind === 'buff') {
      e.str += it.n; floater(G, e, `+${it.n} Strength`, '#ffb35e', 20);
    } else if (it.kind === 'debuff') {
      if (it.what === 'weak') { B.weak += it.n; floater(G, 'hero', `+${it.n} Weak`, '#c9a7ff', 20); }
      else { B.vuln += it.n; floater(G, 'hero', `+${it.n} Vulnerable`, '#ff8a8a', 20); }
    } else if (it.kind === 'summon') {
      const baby = spawnEnemy(G.rng, 'eel', B.floor);
      baby.brine = 0;
      B.enemies.push(baby);
      floater(G, baby, 'SUMMONED!', '#ff9a3c', 22);
    } else if (it.kind === 'charge') {
      floater(G, e, 'CHARGING…', '#ff4d6d', 23);
    }
    // Brine corrodes at the end of the enemy's own turn.
    if (!e.dead && e.brine > 0) {
      const tick = e.brine + (B.powers.saltcrown || 0);
      e.hp -= tick; e.flash = 0.7;
      floater(G, e, `-${tick} brine`, '#5fe08a', 21);
      e.brine = Math.max(0, e.brine - 1);
      if (e.hp <= 0) { e.dead = true; G.stats.kills++; burst(G, e, '#5fe08a'); }
    }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    e.block = 0;
  }
  if (B.vuln > 0) B.vuln--;
  if (B.weak > 0) B.weak--;
  // Weak on the player saps attack damage via lumen-style penalty next turn.
  B.lumenPenalty = B.weak > 0 ? 2 : 0;

  if (checkBattleEnd(G)) return;
  const alive = B.enemies.filter((e) => !e.dead);
  for (const e of alive) rollIntent(G.rng, e, alive.length);
  startPlayerTurn(G);
}

function checkBattleEnd(G) {
  const B = G.battle;
  if (G.hp <= 0) { G.hp = 0; B.over = true; B.won = false; sfx.lose(); return true; }
  if (B.enemies.every((e) => e.dead)) {
    B.over = true; B.won = true;
    if (hasRelic(G, 'pearl')) G.hp = Math.min(G.maxHp, G.hp + 4);
    sfx.win();
    return true;
  }
  return false;
}

// ---- juice: floating numbers + particle bursts (positions resolved by render) ----
export function floater(G, who, text, color, size) {
  G.floaters.push({ who, text, color, size, t: 0, xOff: (G.floaters.length % 5 - 2) * 14 });
  if (G.floaters.length > 24) G.floaters.shift();
}
export function burst(G, who, color) {
  for (let i = 0; i < 26; i++) {
    G.particles.push({
      who, color, t: 0, life: 0.7 + Math.random() * 0.6,
      vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.7) * 240,
      r: 2 + Math.random() * 4,
    });
  }
}
