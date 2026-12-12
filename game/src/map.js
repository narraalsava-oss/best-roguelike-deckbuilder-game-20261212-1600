// map.js — the branching chart of the drowned city: 15 floors of rooms.
// Each floor holds 3–4 nodes; edges only reach nearby columns on the next
// floor, so every run is a real route-planning choice (elites vs. safety).

export const FLOORS = 15;
export const NODE_INFO = {
  battle: { label: 'Battle', icon: '⚔', color: '#e5484d' },
  elite: { label: 'Elite', icon: '♛', color: '#ff9a3c' },
  event: { label: 'Mystery', icon: '?', color: '#9a6bff' },
  shop: { label: 'Salvage Shop', icon: '◉', color: '#ffd95e' },
  rest: { label: 'Air Pocket', icon: '♥', color: '#5fe08a' },
  boss: { label: 'THE BANE', icon: '☠', color: '#ff4d6d' },
};

export function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    if (floor === FLOORS - 1) {
      rows.push([{ floor, col: 1.5, type: 'boss', next: [], done: false }]);
      continue;
    }
    const count = floor === 0 ? 3 : rng.int(3, 4);
    const cols = count === 3 ? [0.5, 1.5, 2.5] : [0, 1, 2, 3];
    const row = cols.map((col) => ({ floor, col, type: rollType(rng, floor), next: [], done: false }));
    rows.push(row);
  }
  // Guarantee the run's skeleton: an early shop/rest choice and a breather
  // right before the boss, whatever the dice said.
  forceType(rows[4], 'shop', rng);
  forceType(rows[6], 'rest', rng);
  forceType(rows[10], 'shop', rng);
  rows[FLOORS - 2].forEach((n) => { n.type = 'rest'; });

  for (let floor = 0; floor < FLOORS - 1; floor++) {
    for (const node of rows[floor]) {
      const targets = rows[floor + 1]
        .map((t, i) => ({ t, i, d: Math.abs(t.col - node.col) }))
        .filter((x) => x.d <= 1.05)
        .sort((a, b) => a.d - b.d);
      const picks = targets.slice(0, rng.chance(0.55) ? 2 : 1);
      if (picks.length === 0 && targets.length) picks.push(targets[0]);
      node.next = picks.map((x) => x.i);
    }
    // No orphan rooms: every node above must be reachable from below.
    rows[floor + 1].forEach((target, ti) => {
      if (!rows[floor].some((n) => n.next.includes(ti))) {
        const nearest = rows[floor].reduce((best, n) =>
          Math.abs(n.col - target.col) < Math.abs(best.col - target.col) ? n : best);
        nearest.next.push(ti);
      }
    });
  }
  return rows;
}

function rollType(rng, floor) {
  if (floor === 0) return 'battle';
  return rng.weighted([
    ['battle', floor < 4 ? 62 : 46],
    ['elite', floor < 4 ? 0 : 14],
    ['event', 16],
    ['shop', 8],
    ['rest', 12],
  ]);
}
function forceType(row, type, rng) {
  if (row && !row.some((n) => n.type === type)) rng.pick(row).type = type;
}

// Screen position of a node inside the map panel (shared by render + input).
export function nodePos(node) {
  const x0 = 210, x1 = 1010, yTop = 156, yBottom = 646;
  return {
    x: x0 + (node.col / 3) * (x1 - x0),
    y: yBottom - (node.floor / (FLOORS - 1)) * (yBottom - yTop),
  };
}
