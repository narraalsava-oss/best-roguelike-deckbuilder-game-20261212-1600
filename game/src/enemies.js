// enemies.js — 14 foes of the drowned city, each with a readable intent brain.
// An intent is { kind, n, hits } — kind: attack | block | buff | debuff |
// charge | summon. The brain is a weighted table; bosses run a scripted
// phase cycle so the player can plan around the big turns.

const E = (id, name, kind, hp, tier, scale, brain) =>
  ({ id, name, kind, hp, tier, scale, brain });

export const ENEMIES = [
  E('eel', 'Gutter Eel', 'eel', [26, 32], 'normal', 0.95, [
    [{ kind: 'attack', n: 7 }, 3], [{ kind: 'attack', n: 4, hits: 2 }, 2],
    [{ kind: 'debuff', n: 1, what: 'weak' }, 1]]),
  E('crab', 'Vault Crab', 'crab', [34, 42], 'normal', 1.0, [
    [{ kind: 'attack', n: 9 }, 3], [{ kind: 'block', n: 12 }, 2],
    [{ kind: 'buff', n: 2 }, 1]]),
  E('jelly', 'Chapel Jelly', 'jelly', [24, 30], 'normal', 1.0, [
    [{ kind: 'attack', n: 6 }, 2], [{ kind: 'debuff', n: 2, what: 'weak' }, 2],
    [{ kind: 'block', n: 9 }, 1]]),
  E('urchin', 'Spire Urchin', 'urchin', [28, 36], 'normal', 0.9, [
    [{ kind: 'attack', n: 5, hits: 3 }, 2], [{ kind: 'block', n: 14 }, 2],
    [{ kind: 'attack', n: 11 }, 2]]),
  E('hermit', 'Hermit of Bells', 'hermit', [38, 46], 'normal', 1.0, [
    [{ kind: 'attack', n: 10 }, 3], [{ kind: 'block', n: 10 }, 1],
    [{ kind: 'debuff', n: 1, what: 'vuln' }, 1]]),
  E('squid', 'Ink Scribe', 'squid', [30, 38], 'normal', 1.0, [
    [{ kind: 'attack', n: 8 }, 2], [{ kind: 'debuff', n: 1, what: 'vuln' }, 2],
    [{ kind: 'attack', n: 5, hits: 2 }, 2]]),
  E('angler', 'Lantern Angler', 'angler', [36, 44], 'normal', 1.05, [
    [{ kind: 'charge', n: 0 }, 1], [{ kind: 'attack', n: 13 }, 3],
    [{ kind: 'buff', n: 2 }, 1]]),
  E('turtle', 'Roof Turtle', 'turtle', [48, 58], 'normal', 1.1, [
    [{ kind: 'attack', n: 12 }, 2], [{ kind: 'block', n: 16 }, 2],
    [{ kind: 'buff', n: 3 }, 1]]),
  E('siren', 'Drowned Cantor', 'siren', [34, 42], 'normal', 1.0, [
    [{ kind: 'attack', n: 9 }, 2], [{ kind: 'debuff', n: 2, what: 'weak' }, 2],
    [{ kind: 'buff', n: 2 }, 1], [{ kind: 'block', n: 10 }, 1]]),
  E('shark', 'Market Shark', 'shark', [42, 52], 'normal', 1.1, [
    [{ kind: 'attack', n: 14 }, 3], [{ kind: 'attack', n: 7, hits: 2 }, 2],
    [{ kind: 'charge', n: 0 }, 1]]),
  E('manta', 'Kite Manta', 'manta', [38, 48], 'normal', 1.1, [
    [{ kind: 'attack', n: 6, hits: 2 }, 3], [{ kind: 'block', n: 12 }, 1],
    [{ kind: 'debuff', n: 1, what: 'vuln' }, 1]]),
  E('guardian', 'Cathedral Guardian', 'guardian', [95, 110], 'elite', 1.25, [
    [{ kind: 'attack', n: 16 }, 3], [{ kind: 'block', n: 20 }, 2],
    [{ kind: 'buff', n: 3 }, 1], [{ kind: 'attack', n: 8, hits: 2 }, 2]]),
  E('kraken', 'Bell-Tower Kraken', 'kraken', [105, 125], 'elite', 1.3, [
    [{ kind: 'attack', n: 7, hits: 3 }, 3], [{ kind: 'debuff', n: 2, what: 'weak' }, 1],
    [{ kind: 'attack', n: 19 }, 2], [{ kind: 'block', n: 16 }, 1]]),
  E('leviathan', 'THE CARTOGRAPHER\'S BANE', 'leviathan', [172, 172], 'boss', 1.65, [
    [{ kind: 'attack', n: 18 }, 3], [{ kind: 'summon', n: 0 }, 1],
    [{ kind: 'charge', n: 0 }, 1], [{ kind: 'attack', n: 9, hits: 2 }, 2],
    [{ kind: 'buff', n: 3 }, 1], [{ kind: 'debuff', n: 2, what: 'vuln' }, 1]]),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by depth: early floors are gentle, the deep is not.
export function pickEncounter(rng, floor, nodeType) {
  if (nodeType === 'boss') return ['leviathan'];
  if (nodeType === 'elite') return [rng.pick(['guardian', 'kraken'])];
  const early = [['eel'], ['crab'], ['jelly', 'jelly'], ['urchin'], ['eel', 'jelly']];
  const mid = [['squid', 'eel'], ['angler'], ['hermit'], ['siren', 'jelly'],
    ['turtle'], ['manta'], ['crab', 'urchin'], ['squid', 'squid']];
  const deep = [['shark'], ['angler', 'siren'], ['turtle', 'manta'],
    ['shark', 'eel'], ['siren', 'squid'], ['hermit', 'crab'], ['manta', 'manta']];
  const table = floor <= 3 ? early : floor <= 8 ? mid : deep;
  return rng.pick(table);
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMY_BY_ID[id];
  const hpScale = def.tier === 'boss' ? 1 : 0.92 + Math.max(0, floor - 4) * 0.035;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    id, name: def.name, kind: def.kind, tier: def.tier, scale: def.scale,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, brine: 0,
    intent: null, charging: false, phase: 0, flash: 0, shake: 0,
    bobSeed: rng.next() * Math.PI * 2,
  };
}

// Choose next intent. Charging foes unleash; the boss cycles phases and
// enrages under half health (bigger hits, more summons).
export function rollIntent(rng, e, aliveCount) {
  const def = ENEMY_BY_ID[e.id];
  if (e.charging) {
    e.charging = false;
    const base = e.tier === 'boss' ? 24 : e.id === 'shark' ? 20 : 17;
    e.intent = { kind: 'attack', n: base, hits: 1, unleash: true };
    return e.intent;
  }
  let brain = def.brain;
  if (e.tier === 'boss' && e.hp < e.maxHp / 2) {
    brain = brain.map(([it, w]) => [it, it.kind === 'attack' || it.kind === 'summon' ? w + 2 : w]);
  }
  let intent = { ...rng.weighted(brain) };
  if (intent.kind === 'attack') // tuned so a built deck, not luck, decides the deep floors
    intent.n = Math.max(3, Math.round(intent.n * (e.tier === 'boss' ? 0.85 : 0.88)));
  if (intent.kind === 'summon' && aliveCount >= 3) intent = { kind: 'attack', n: 16 };
  if (intent.kind === 'charge') e.charging = true;
  e.intent = { ...intent, hits: intent.hits || 1 };
  return e.intent;
}

export function intentDamage(e) {
  if (!e.intent || e.intent.kind !== 'attack') return 0;
  let n = e.intent.n + e.str;
  if (e.weak > 0) n = Math.floor(n * 0.75);
  return n;
}
