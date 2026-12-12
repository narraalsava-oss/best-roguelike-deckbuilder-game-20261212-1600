// run.js — run state: the diver, the deck, gold, relics, and where the
// chart says we are. Screen flow lives in main.js; fighting in combat.js.

import { makeRng } from './random.js';
import { generateMap } from './map.js';
import { REWARD_POOL, RELICS } from './cards.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array(5).fill('jab'), ...Array(4).fill('bulkhead'), 'flare',
  ].map((id) => ({ id, up: false }));
  return {
    seed, rng,
    screen: 'title',           // title|map|battle|reward|shop|rest|event|upgrade|over|win
    hp: 84, maxHp: 84, gold: 99,
    deck, relics: ['brass'],
    map: generateMap(rng),
    floor: -1,                 // last completed floor (-1 = not yet dived)
    at: null,                  // {floor, index} of the room we stand in
    battle: null, reward: null, shop: null, event: null,
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 },
    message: '', messageT: 0,
    hoverCard: -1, selectedCard: -1, hoverNode: null, hoverBtn: null,
    floaters: [], particles: [], shake: 0, time: 0, frozen: false,
  };
}

export const hasRelic = (G, id) => G.relics.includes(id);
export const pressureCap = (G) => (hasRelic(G, 'valve') ? 14 : 10);

export function reachableNodes(G) {
  if (G.floor < 0) return G.map[0].map((node, index) => ({ node, index }));
  const here = G.map[G.floor][G.at.index];
  return here.next.map((index) => ({ node: G.map[G.floor + 1][index], index }));
}

// Card reward: rarity-weighted, no duplicates within one offer.
export function rollCardRewards(G, count) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = G.rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !out.includes(c.id));
    if (pool.length) out.push(G.rng.pick(pool).id);
  }
  return out.map((id) => ({ id, up: false }));
}

export function rollRelic(G) {
  const pool = RELICS.filter((r) => !G.relics.includes(r.id));
  return pool.length ? G.rng.pick(pool).id : null;
}

export function gainGold(G, n) {
  const total = Math.round(n * (hasRelic(G, 'coin') ? 1.25 : 1));
  G.gold += total; G.stats.goldEarned += total;
  return total;
}

export const EVENTS = [
  {
    id: 'shrine', title: 'The Sunken Shrine',
    body: 'A stone diver kneels before an altar of green copper coins. The inscription reads: "Leave an offering. Take a blessing."',
    choices: [
      { label: 'Offer 40 gold — heal 18 HP', can: (G) => G.gold >= 40,
        apply: (G) => { G.gold -= 40; G.hp = Math.min(G.maxHp, G.hp + 18); return 'Warm light. +18 HP.'; } },
      { label: 'Pry a coin loose — gain 60 gold, lose 6 HP', can: () => true,
        apply: (G) => { gainGold(G, 60); G.hp -= 6; return 'The statue sighs. +60 gold, −6 HP.'; } },
      { label: 'Swim on', can: () => true, apply: () => 'You chart the shrine and move on.' },
    ],
  },
  {
    id: 'wreck', title: 'The Brass Wreck',
    body: 'A courier submersible, hull split like a seed pod. Something glints in the flooded hold — and something else is nesting there.',
    choices: [
      { label: 'Search the hold — gain a relic, lose 8 HP', can: () => true,
        apply: (G, rollRelicFn) => { G.hp -= 8; const r = rollRelicFn(G); if (r) G.relics.push(r); return r ? 'A relic, and a bite to remember it by.' : 'Only silt. −8 HP.'; } },
      { label: 'Salvage the plating — gain 45 gold', can: () => true,
        apply: (G) => { gainGold(G, 45); return 'Good brass. +45 gold.'; } },
      { label: 'Leave it be', can: () => true, apply: () => 'Some charts stay blank.' },
    ],
  },
  {
    id: 'current', title: 'The Singing Current',
    body: 'A warm current hums through a broken aqueduct, carrying pages of a chart no living hand drew. Your lantern flame leans toward it.',
    choices: [
      { label: 'Ride it — upgrade a random card', can: (G) => G.deck.some((c) => !c.up),
        apply: (G) => { const pool = G.deck.filter((c) => !c.up); G.rng.pick(pool).up = true; return 'The current rewrites a page of your deck.'; } },
      { label: 'Rest in the warm water — heal 12 HP', can: () => true,
        apply: (G) => { G.hp = Math.min(G.maxHp, G.hp + 12); return 'Warmth to the bone. +12 HP.'; } },
      { label: 'Fight the current — gain 2 Pressure next fight', can: () => true,
        apply: (G) => { G.nextFightPressure = (G.nextFightPressure || 0) + 2; return 'You arrive at the next fight already humming.'; } },
    ],
  },
];
