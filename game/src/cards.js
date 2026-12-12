// cards.js — the 44-card pool of The Drowned Atlas, plus 12 relics.
//
// Three archetypes braid through the pool:
//   PRESSURE — cheap cards pump the Pressure gauge; VENT cards spend it all
//              for damage that scales with every point banked.
//   BRINE    — corrosive salt that ticks every enemy turn and Weakens jaws.
//   LANTERN  — Block, Lumen (strength) and light that grows as you defend.
// Effect fields are read by combat.js: dmg, hits, block, draw, energy,
// pressure, vent (dmg per Pressure), vuln, weak, brine, heal, lumen,
// aoe, exhaust, power (a persistent id), gold.

const C = (id, name, cost, type, rarity, arch, icon, text, fx, up) =>
  ({ id, name, cost, type, rarity, arch, icon, text, fx, up });

export const CARDS = [
  // ---- starters ----
  C('jab', 'Harpoon Jab', 1, 'attack', 'starter', 'lantern', 'harpoon',
    'Deal 7 damage.', { dmg: 7 },
    { text: 'Deal 10 damage.', fx: { dmg: 10 } }),
  C('bulkhead', 'Bulkhead', 1, 'skill', 'starter', 'lantern', 'shield',
    'Gain 6 Block.', { block: 6 },
    { text: 'Gain 9 Block.', fx: { block: 9 } }),
  C('flare', 'Lantern Flare', 1, 'attack', 'starter', 'pressure', 'lantern',
    'Deal 5 damage. Gain 2 Pressure.', { dmg: 5, pressure: 2 },
    { text: 'Deal 7 damage. Gain 3 Pressure.', fx: { dmg: 7, pressure: 3 } }),

  // ---- PRESSURE commons ----
  C('pump', 'Hand Pump', 0, 'skill', 'common', 'pressure', 'gauge',
    'Gain 3 Pressure.', { pressure: 3 },
    { text: 'Gain 4 Pressure. Draw 1.', fx: { pressure: 4, draw: 1 } }),
  C('rivet', 'Rivet Gun', 1, 'attack', 'common', 'pressure', 'rivet',
    'Deal 4 damage twice. Gain 1 Pressure.', { dmg: 4, hits: 2, pressure: 1 },
    { text: 'Deal 5 damage twice. Gain 1 Pressure.', fx: { dmg: 5, hits: 2, pressure: 1 } }),
  C('squeeze', 'Depth Squeeze', 1, 'attack', 'common', 'pressure', 'wave',
    'Deal 7 damage. Gain 2 Pressure.', { dmg: 7, pressure: 2 },
    { text: 'Deal 10 damage. Gain 2 Pressure.', fx: { dmg: 10, pressure: 2 } }),
  C('venting', 'Vent Steam', 1, 'attack', 'common', 'pressure', 'steam',
    'VENT: deal 3 damage per Pressure.', { vent: 3 },
    { text: 'VENT: deal 4 damage per Pressure.', fx: { vent: 4 } }),
  C('ballast', 'Drop Ballast', 1, 'skill', 'common', 'pressure', 'anchor',
    'Gain 7 Block. Gain 2 Pressure.', { block: 7, pressure: 2 },
    { text: 'Gain 10 Block. Gain 2 Pressure.', fx: { block: 10, pressure: 2 } }),
  C('hiss', 'Valve Hiss', 0, 'skill', 'common', 'pressure', 'steam',
    'Gain 2 Pressure. Draw 1. Exhaust.', { pressure: 2, draw: 1, exhaust: true },
    { text: 'Gain 3 Pressure. Draw 1. Exhaust.', fx: { pressure: 3, draw: 1, exhaust: true } }),

  // ---- BRINE commons ----
  C('saltlash', 'Salt Lash', 1, 'attack', 'common', 'brine', 'salt',
    'Deal 5 damage. Apply 3 Brine.', { dmg: 5, brine: 3 },
    { text: 'Deal 7 damage. Apply 4 Brine.', fx: { dmg: 7, brine: 4 } }),
  C('brinejar', 'Brine Jar', 1, 'skill', 'common', 'brine', 'jar',
    'Apply 5 Brine to ALL enemies.', { brine: 5, aoe: true },
    { text: 'Apply 7 Brine to ALL enemies.', fx: { brine: 7, aoe: true } }),
  C('inkcloud', 'Ink Cloud', 1, 'skill', 'common', 'brine', 'ink',
    'Apply 2 Weak to ALL enemies. Draw 1.', { weak: 2, aoe: true, draw: 1 },
    { text: 'Apply 3 Weak to ALL enemies. Draw 1.', fx: { weak: 3, aoe: true, draw: 1 } }),
  C('rustbite', 'Rust Bite', 1, 'attack', 'common', 'brine', 'fang',
    'Deal 8 damage. Apply 1 Vulnerable.', { dmg: 8, vuln: 1 },
    { text: 'Deal 11 damage. Apply 1 Vulnerable.', fx: { dmg: 11, vuln: 1 } }),
  C('siphon', 'Siphon Hose', 1, 'attack', 'common', 'brine', 'hose',
    'Deal 6 damage. Heal 3 HP.', { dmg: 6, heal: 3 },
    { text: 'Deal 9 damage. Heal 4 HP.', fx: { dmg: 9, heal: 4 } }),

  // ---- LANTERN commons ----
  C('trimwick', 'Trim the Wick', 1, 'skill', 'common', 'lantern', 'lantern',
    'Gain 1 Lumen. Gain 4 Block.', { lumen: 1, block: 4 },
    { text: 'Gain 2 Lumen. Gain 4 Block.', fx: { lumen: 2, block: 4 } }),
  C('glassdome', 'Glass Dome', 1, 'skill', 'common', 'lantern', 'dome',
    'Gain 9 Block.', { block: 9 },
    { text: 'Gain 13 Block.', fx: { block: 13 } }),
  C('sweep', 'Lantern Sweep', 1, 'attack', 'common', 'lantern', 'beam',
    'Deal 5 damage to ALL enemies.', { dmg: 5, aoe: true },
    { text: 'Deal 8 damage to ALL enemies.', fx: { dmg: 8, aoe: true } }),
  C('chart', 'Chart the Reef', 0, 'skill', 'common', 'lantern', 'map',
    'Draw 2 cards. Exhaust.', { draw: 2, exhaust: true },
    { text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: true } }),
  C('deepbreath', 'Deep Breath', 0, 'skill', 'common', 'lantern', 'bubble',
    'Gain 1 Energy. Exhaust.', { energy: 1, exhaust: true },
    { text: 'Gain 1 Energy. Draw 1. Exhaust.', fx: { energy: 1, draw: 1, exhaust: true } }),

  // ---- PRESSURE uncommons ----
  C('boiler', 'Boiler Heart', 2, 'power', 'uncommon', 'pressure', 'boiler',
    'POWER: gain 2 Pressure each turn.', { power: 'boiler' },
    { text: 'POWER: gain 3 Pressure each turn.', fx: { power: 'boiler+', } }),
  C('rupture', 'Hull Rupture', 2, 'attack', 'uncommon', 'pressure', 'crack',
    'VENT: deal 3 damage per Pressure to ALL.', { vent: 3, aoe: true },
    { text: 'VENT: deal 4 damage per Pressure to ALL.', fx: { vent: 4, aoe: true } }),
  C('overcharge', 'Overcharge', 1, 'skill', 'uncommon', 'pressure', 'bolt',
    'Double your Pressure. Exhaust.', { doublePressure: true, exhaust: true },
    { text: 'Double your Pressure. Draw 1. Exhaust.', fx: { doublePressure: true, draw: 1, exhaust: true } }),
  C('piston', 'Piston Fist', 2, 'attack', 'uncommon', 'pressure', 'fist',
    'Deal 14 damage. Gain 3 Pressure.', { dmg: 14, pressure: 3 },
    { text: 'Deal 19 damage. Gain 3 Pressure.', fx: { dmg: 19, pressure: 3 } }),
  C('relief', 'Relief Valve', 1, 'skill', 'uncommon', 'pressure', 'valve',
    'Gain Block equal to 2× your Pressure.', { blockPerPressure: 2 },
    { text: 'Gain Block equal to 3× your Pressure.', fx: { blockPerPressure: 3 } }),

  // ---- BRINE uncommons ----
  C('corrode', 'Corrode', 1, 'skill', 'uncommon', 'brine', 'salt',
    'Double the target\'s Brine.', { doubleBrine: true },
    { text: 'Double Brine. Apply 3 more.', fx: { doubleBrine: true, brine: 3 } }),
  C('saltstorm', 'Salt Storm', 2, 'attack', 'uncommon', 'brine', 'storm',
    'Deal 9 damage to ALL. Apply 4 Brine to ALL.', { dmg: 9, brine: 4, aoe: true },
    { text: 'Deal 12 damage to ALL. Apply 5 Brine to ALL.', fx: { dmg: 12, brine: 5, aoe: true } }),
  C('leech', 'Lantern Leech', 1, 'attack', 'uncommon', 'brine', 'leech',
    'Deal 4 damage. Heal HP equal to its Brine.', { dmg: 4, healPerBrine: 1 },
    { text: 'Deal 6 damage. Heal HP equal to its Brine.', fx: { dmg: 6, healPerBrine: 1 } }),
  C('barnacle', 'Barnacle Skin', 1, 'power', 'uncommon', 'brine', 'shell',
    'POWER: gain 4 Block each turn.', { power: 'barnacle' },
    { text: 'POWER: gain 6 Block each turn.', fx: { power: 'barnacle+' } }),
  C('undertow', 'Undertow', 1, 'attack', 'uncommon', 'brine', 'wave',
    'Deal 10 damage. Apply 2 Weak.', { dmg: 10, weak: 2 },
    { text: 'Deal 14 damage. Apply 2 Weak.', fx: { dmg: 14, weak: 2 } }),

  // ---- LANTERN uncommons ----
  C('lighthouse', 'Pocket Lighthouse', 2, 'power', 'uncommon', 'lantern', 'tower',
    'POWER: attacks deal +2 damage.', { power: 'lighthouse' },
    { text: 'POWER: attacks deal +3 damage.', fx: { power: 'lighthouse+' } }),
  C('mirror', 'Mirror Shard', 1, 'skill', 'uncommon', 'lantern', 'mirror',
    'Gain 6 Block. Draw 2 cards.', { block: 6, draw: 2 },
    { text: 'Gain 9 Block. Draw 2 cards.', fx: { block: 9, draw: 2 } }),
  C('signal', 'Signal Flare', 1, 'skill', 'uncommon', 'lantern', 'flare',
    'Apply 2 Vulnerable to ALL enemies.', { vuln: 2, aoe: true },
    { text: 'Apply 3 Vulnerable to ALL enemies.', fx: { vuln: 3, aoe: true } }),
  C('keelhaul', 'Keelhaul', 2, 'attack', 'uncommon', 'lantern', 'anchor',
    'Deal 16 damage.', { dmg: 16 },
    { text: 'Deal 22 damage.', fx: { dmg: 22 } }),
  C('tidal', 'Tidal Rhythm', 1, 'power', 'uncommon', 'lantern', 'tide',
    'POWER: draw 1 extra card each turn.', { power: 'tidal' },
    { cost: 0, text: 'POWER: draw 1 extra card each turn.', fx: { power: 'tidal' } }),

  // ---- rares ----
  C('abyssalvent', 'Abyssal Vent', 2, 'attack', 'rare', 'pressure', 'vent',
    'VENT: deal 6 damage per Pressure.', { vent: 6 },
    { text: 'VENT: deal 8 damage per Pressure.', fx: { vent: 8 } }),
  C('krakenink', 'Kraken Ink', 2, 'skill', 'rare', 'brine', 'ink',
    'Apply 10 Brine and 2 Weak to ALL.', { brine: 10, weak: 2, aoe: true },
    { text: 'Apply 14 Brine and 3 Weak to ALL.', fx: { brine: 14, weak: 3, aoe: true } }),
  C('firstlight', 'First Light', 2, 'skill', 'rare', 'lantern', 'sun',
    'Gain 2 Lumen. Draw 2. Gain 1 Energy.', { lumen: 2, draw: 2, energy: 1 },
    { text: 'Gain 3 Lumen. Draw 2. Gain 1 Energy.', fx: { lumen: 3, draw: 2, energy: 1 } }),
  C('drownedbell', 'Drowned Bell', 3, 'attack', 'rare', 'lantern', 'bell',
    'Deal 12 damage to ALL enemies twice.', { dmg: 12, hits: 2, aoe: true },
    { text: 'Deal 16 damage to ALL enemies twice.', fx: { dmg: 16, hits: 2, aoe: true } }),
  C('pressureking', 'Heart of Pressure', 2, 'power', 'rare', 'pressure', 'heart',
    'POWER: VENT cards deal +2 per Pressure.', { power: 'ventking' },
    { cost: 1, text: 'POWER: VENT cards deal +2 per Pressure.', fx: { power: 'ventking' } }),
  C('saltcrown', 'Salt Crown', 2, 'power', 'rare', 'brine', 'crown',
    'POWER: Brine ticks deal +2 damage.', { power: 'saltcrown' },
    { cost: 1, text: 'POWER: Brine ticks deal +2 damage.', fx: { power: 'saltcrown' } }),
  C('atlaspage', 'Atlas Page', 1, 'skill', 'rare', 'lantern', 'map',
    'Draw 3 cards. Gain 1 Energy. Exhaust.', { draw: 3, energy: 1, exhaust: true },
    { text: 'Draw 4 cards. Gain 1 Energy. Exhaust.', fx: { draw: 4, energy: 1, exhaust: true } }),
  C('leviathancall', 'Call the Deep', 3, 'attack', 'rare', 'pressure', 'whale',
    'Deal 26 damage. Gain 5 Pressure.', { dmg: 26, pressure: 5 },
    { text: 'Deal 34 damage. Gain 5 Pressure.', fx: { dmg: 34, pressure: 5 } }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter');

// A card instance in a deck: { id, up } — up means upgraded at a rest site.
export function cardView(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up) return base;
  return { ...base, cost: base.up.cost ?? base.cost, text: base.up.text, fx: base.up.fx, name: base.name + '+' };
}
export const needsTarget = (view) =>
  !view.fx.aoe && (view.fx.dmg || view.fx.vent || view.fx.brine || view.fx.weak ||
    view.fx.vuln || view.fx.doubleBrine || view.fx.healPerBrine);

export const RELICS = [
  { id: 'brass', name: 'Brass Lantern', icon: 'lantern', text: 'Start each fight with 2 Pressure.' },
  { id: 'pearl', name: 'Diver\'s Pearl', icon: 'pearl', text: 'Heal 4 HP after every fight.' },
  { id: 'compass', name: 'True Compass', icon: 'compass', text: 'Draw 1 extra card on turn 1.' },
  { id: 'anchor', name: 'Pocket Anchor', icon: 'anchor', text: 'Start each fight with 8 Block.' },
  { id: 'valve', name: 'Spare Valve', icon: 'valve', text: 'Pressure cap is 14 instead of 10.' },
  { id: 'saltpouch', name: 'Salt Pouch', icon: 'salt', text: 'Enemies start fights with 3 Brine.' },
  { id: 'lens', name: 'Fresnel Lens', icon: 'lens', text: 'Your first attack each fight deals +6.' },
  { id: 'coin', name: 'Sunken Doubloon', icon: 'coin', text: 'Gain 25% more gold.' },
  { id: 'suit', name: 'Canvas Suit', icon: 'suit', text: '+12 Max HP. Heal 12 now.' },
  { id: 'hook', name: 'Grappling Hook', icon: 'hook', text: 'Card rewards offer 4 cards.' },
  { id: 'bottle', name: 'Message Bottle', icon: 'bottle', text: 'Rest sites also upgrade a card free.' },
  { id: 'heart', name: 'Tide Heart', icon: 'heart', text: 'Gain 1 Energy on turn 1 of each fight.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const ARCH_LABEL = { pressure: 'PRESSURE', brine: 'BRINE', lantern: 'LANTERN' };
export const ARCH_COLOR = { pressure: '#ff9a3c', brine: '#5fe08a', lantern: '#ffd95e' };
export const TYPE_COLOR = { attack: '#e5484d', skill: '#2ea8a0', power: '#9a6bff' };
