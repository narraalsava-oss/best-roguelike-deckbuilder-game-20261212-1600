// art.js — all painting is code: layered abyss, the lantern diver, and the
// fourteen creatures of the drowned city. Filled shapes, gradients, rim
// light and glow — no image assets anywhere in the game.

import { sceneryRng } from './random.js';

export const W = 1280, H = 720;
const TAU = Math.PI * 2;

function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function glow(ctx, x, y, r, color, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function rim(ctx, pts, color = 'rgba(140,240,255,0.8)', width = 3) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

// ---------------------------------------------------------------- background
export function drawBackground(ctx, t, seed, mood = 'battle') {
  const rng = sceneryRng(seed * 7919 + (mood === 'boss' ? 13 : 0));
  const bg = grad(ctx, 0, 0, 0, H, mood === 'boss'
    ? [[0, '#2a1844'], [0.45, '#1a3550'], [0.8, '#10283e'], [1, '#081a29']]
    : [[0, '#155a82'], [0.4, '#0f4066'], [0.78, '#0a2c47'], [1, '#061e33']]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // god rays slanting from the far-off surface
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 200 + Math.sin(t * 0.12 + i * 1.7) * 26;
    const g = grad(ctx, x, 0, x + 190, H, [[0, 'rgba(120,220,255,0.16)'], [1, 'rgba(120,220,255,0)']]);
    poly(ctx, [[x, 0], [x + 66, 0], [x + 300, H], [x + 130, H]], g);
  }
  ctx.restore();

  // far ruins: domes, broken columns, a leaning tower, a colossal statue
  ctx.fillStyle = 'rgba(30,92,128,0.8)';
  for (let i = 0; i < 9; i++) {
    const x = rng.next() * W, h = 130 + rng.next() * 210, w = 34 + rng.next() * 60;
    ctx.fillRect(x, 520 - h, w, h);
    if (rng.chance(0.5)) { ctx.beginPath(); ctx.arc(x + w / 2, 520 - h, w * 0.62, Math.PI, 0); ctx.fill(); }
    else poly(ctx, [[x - 6, 520 - h], [x + w / 2, 520 - h - 42], [x + w + 6, 520 - h]], 'rgba(30,92,128,0.8)');
  }
  // statue silhouette, arm raised, far right
  ctx.save(); ctx.translate(1128, 512); ctx.fillStyle = 'rgba(24,76,108,0.92)';
  poly(ctx, [[-26, 0], [-16, -150], [14, -150], [26, 0]], ctx.fillStyle);
  ell(ctx, 0, -172, 24, 30, ctx.fillStyle);
  poly(ctx, [[10, -140], [72, -216], [84, -206], [24, -122]], ctx.fillStyle);
  ctx.restore();
  // lit windows in the ruins — somebody still lives down here
  for (let i = 0; i < 42; i++) {
    const x = rng.next() * W, y = 210 + rng.next() * 290;
    ctx.fillStyle = `rgba(255,${190 + (rng.next() * 50) | 0},110,${0.25 + rng.next() * 0.55})`;
    ctx.fillRect(x, y, 4, 6);
  }

  // mid-ground rock shelf the fight stands on
  poly(ctx, [[0, 512], [180, 492], [430, 506], [720, 490], [1010, 504], [1280, 488],
    [1280, 720], [0, 720]],
    grad(ctx, 0, 480, 0, 720, [[0, '#1d6a8c'], [0.25, '#124a68'], [1, '#072236']]));
  ctx.strokeStyle = 'rgba(140,230,255,0.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  [[0, 512], [180, 492], [430, 506], [720, 490], [1010, 504], [1280, 488]]
    .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  // caustic light dapples on the stone
  ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * W, y = 520 + rng.next() * 130, r = 18 + rng.next() * 46;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  // scattered shells, coins, broken pottery
  for (let i = 0; i < 30; i++) {
    const x = rng.next() * W, y = 522 + rng.next() * 150;
    ell(ctx, x, y, 4 + rng.next() * 7, 2.5 + rng.next() * 3,
      rng.chance(0.4) ? 'rgba(255,217,94,0.75)' : 'rgba(190,225,235,0.5)');
  }

  // plankton + rising bubbles
  for (let i = 0; i < 90; i++) {
    const x = (rng.next() * W + Math.sin(t * 0.4 + i) * 9 + W) % W;
    const y = (rng.next() * H - t * (4 + (i % 5))) % H;
    ctx.fillStyle = `rgba(190,240,255,${0.12 + (i % 4) * 0.09})`;
    ctx.beginPath(); ctx.arc(x, (y + H) % H, 1 + (i % 3) * 0.7, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 22; i++) {
    const bx = (i * 173 + 60) % W;
    const by = H - ((t * (26 + (i % 4) * 9) + i * 97) % (H + 40));
    ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 5, by, 2.5 + (i % 4) * 1.6, 0, TAU); ctx.stroke();
  }

  // foreground kelp silhouettes framing the stage
  for (const side of [0, 1]) {
    for (let i = 0; i < 6; i++) {
      const baseX = side ? W - 14 - i * 17 : 14 + i * 17;
      const hgt = 190 + ((i * 67) % 170);
      ctx.strokeStyle = 'rgba(4,26,34,0.92)';
      ctx.lineWidth = 9 - i * 0.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(baseX, H);
      ctx.quadraticCurveTo(baseX + Math.sin(t * 0.7 + i * 1.3) * 26, H - hgt * 0.55,
        baseX + Math.sin(t * 0.7 + i * 1.3 + 0.8) * 44, H - hgt);
      ctx.stroke();
    }
  }
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(1,8,16,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- the diver
export function drawHero(ctx, x, y, s, t, opts = {}) {
  const bob = Math.sin(t * 1.6) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ell(ctx, 0, 6 - bob, 74, 13, 'rgba(0,0,0,0.42)');

  // harpoon slung on the back
  ctx.save(); ctx.rotate(-0.62);
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(-4, -238, 8, 190);
  poly(ctx, [[-11, -238], [0, -272], [11, -238]], '#cfe6ee');
  ctx.restore();
  // twin air tanks
  for (const dx of [-46, -26]) {
    const g = grad(ctx, dx - 13, 0, dx + 13, 0,
      [[0, '#6e5326'], [0.45, '#d9a84e'], [1, '#7a5c28']]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(dx - 13, -168, 26, 104, 13); ctx.fill();
    ctx.fillStyle = '#3d2c12'; ctx.fillRect(dx - 13, -128, 26, 7); ctx.fillRect(dx - 13, -92, 26, 7);
  }
  // legs — heavy canvas suit, lead boots planted wide
  const suit = grad(ctx, -40, -120, 46, 0, [[0, '#27586b'], [0.55, '#35748c'], [1, '#1d4256']]);
  poly(ctx, [[-30, -104], [-6, -104], [-14, -34], [-40, -6], [-58, -6], [-44, -40]], suit);
  poly(ctx, [[8, -104], [34, -100], [48, -42], [66, -8], [44, -4], [24, -36]], suit);
  poly(ctx, [[-62, -10], [-34, -10], [-32, 2], [-64, 2]], '#4a3418');
  poly(ctx, [[40, -10], [72, -10], [74, 2], [42, 2]], '#4a3418');
  // torso with brass breastplate + pressure gauge
  poly(ctx, [[-40, -196], [38, -196], [46, -96], [-34, -92]],
    grad(ctx, -40, -200, 46, -90, [[0, '#3d829c'], [0.5, '#2c647e'], [1, '#1d4256']]));
  ell(ctx, 2, -158, 34, 40, grad(ctx, -30, -198, 36, -118,
    [[0, '#e8bc62'], [0.55, '#b98a3a'], [1, '#7a5c28']]));
  ell(ctx, 2, -158, 27, 33, 'rgba(70,48,16,0.55)');
  ell(ctx, 2, -166, 15, 15, '#f4ecd8');
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(2, -166, 15, 0, TAU); ctx.stroke();
  const needle = -2.2 + (opts.pressureFrac ?? 0.3) * 3.4;
  ctx.strokeStyle = '#c22f2f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -166);
  ctx.lineTo(2 + Math.cos(needle) * 12, -166 + Math.sin(needle) * 12); ctx.stroke();
  ell(ctx, 2, -166, 3, 3, '#333');
  ctx.fillStyle = '#5a3d16'; ctx.fillRect(-36, -104, 78, 13); // belt
  ell(ctx, 4, -97, 9, 7, '#e8bc62');

  // left arm holding the rolled chart
  poly(ctx, [[-38, -188], [-16, -182], [-52, -116], [-74, -122]], suit);
  ell(ctx, -64, -118, 13, 13, '#c98f4e');
  ctx.save(); ctx.translate(-70, -108); ctx.rotate(0.5);
  ctx.fillStyle = '#efe3c2'; ctx.beginPath(); ctx.roundRect(-9, -34, 18, 68, 8); ctx.fill();
  ctx.strokeStyle = '#b09a68'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-9, i * 13); ctx.lineTo(9, i * 13); ctx.stroke(); }
  ctx.restore();

  // right arm raised, lantern blazing
  poly(ctx, [[34, -190], [56, -182], [86, -140], [68, -126]], suit);
  ell(ctx, 80, -132, 13, 13, '#c98f4e');
  drawLantern(ctx, 96, -118 + Math.sin(t * 2.1) * 2.5, 1.15, t);

  // brass helmet: dome, porthole, rivets, valves, hose
  ctx.strokeStyle = '#2c4a3a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -196);
  ctx.quadraticCurveTo(-78, -232, -44, -150); ctx.stroke();
  const helm = grad(ctx, -52, -292, 54, -196,
    [[0, '#f0cd76'], [0.45, '#c79a44'], [0.8, '#8a6428'], [1, '#6e5326']]);
  ell(ctx, 0, -240, 54, 56, helm);
  ctx.fillStyle = '#8a6428'; ctx.fillRect(-56, -206, 112, 16);
  ell(ctx, 6, -242, 35, 37, '#0b2233');
  const glass = grad(ctx, -24, -276, 40, -208,
    [[0, 'rgba(160,230,255,0.85)'], [0.4, 'rgba(70,140,180,0.55)'], [1, 'rgba(10,34,52,0.9)']]);
  ell(ctx, 6, -242, 35, 37, glass);
  // the cartographer's face in the glass
  ell(ctx, 8, -238, 17, 21, 'rgba(240,196,150,0.92)');
  ell(ctx, 2, -244, 3.2, 4, '#20303c'); ell(ctx, 15, -244, 3.2, 4, '#20303c');
  ctx.strokeStyle = 'rgba(90,50,30,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(8, -226, 7, 0.25, Math.PI - 0.25); ctx.stroke();
  poly(ctx, [[-12, -258], [28, -258], [24, -270], [-8, -270]], 'rgba(58,38,22,0.95)'); // hair
  ctx.strokeStyle = '#e8bc62'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(6, -242, 38, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ell(ctx, 6 + Math.cos(a) * 38, -242 + Math.sin(a) * 40, 3.4, 3.4, '#6e5326');
  }
  ell(ctx, -50, -238, 11, 15, '#a87c34'); ell(ctx, 56, -238, 10, 14, '#a87c34'); // side valves
  drawLantern(ctx, 0, -306, 0.62, t); // helmet lamp
  rim(ctx, [[38, -282], [52, -240], [46, -200], [44, -120]], 'rgba(150,240,255,0.75)', 3.5);
  if (opts.flash > 0) {
    ctx.save(); ctx.globalAlpha = opts.flash * 0.45;
    ell(ctx, 0, -150, 84, 152, '#ff5a5a'); ctx.restore();
  }
  ctx.restore();
}

export function drawLantern(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glow(ctx, 0, 0, 64, 'rgba(255,196,84,0.9)', 0.5 + Math.sin(t * 7) * 0.07);
  ctx.strokeStyle = '#5a3d16'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -22, 10, Math.PI, 0); ctx.stroke();
  poly(ctx, [[-15, -14], [15, -14], [19, 20], [-19, 20]], '#3d2c12');
  const flame = grad(ctx, 0, -12, 0, 18, [[0, '#fff3c4'], [0.5, '#ffc454'], [1, '#ff8a2a']]);
  ell(ctx, 0, 3, 11, 15, flame);
  ell(ctx, 0, 6, 5, 8, '#fffbe8');
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 3;
  ctx.strokeRect(-16, -14, 32, 34);
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 20); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- creatures
const PALETTES = {
  eel: ['#2e8f6e', '#175c44', '#8affd1'], crab: ['#c2503c', '#7e2c1e', '#ffb35e'],
  jelly: ['#b48aff', '#6a4bb8', '#ffd1f2'], urchin: ['#3a3f66', '#1e2138', '#ff8ac2'],
  hermit: ['#a87c4e', '#6e4e28', '#ffd95e'], squid: ['#7a4b9e', '#452a63', '#5fe0ff'],
  angler: ['#4a7a9e', '#24445e', '#ffe28a'], turtle: ['#3f7a4a', '#22492c', '#c9e88a'],
  siren: ['#3a9e9e', '#1d5c63', '#b8fff2'], shark: ['#7fa3bc', '#42627c', '#ffffff'],
  manta: ['#4a5a9e', '#28325e', '#9ad8ff'], guardian: ['#93a89b', '#55665c', '#ffd95e'],
  kraken: ['#8e3a5e', '#54203a', '#ff9ad1'], leviathan: ['#3d7a9e', '#1d425e', '#7fe7ff'],
};

export function drawEnemy(ctx, e, x, y, s, t) {
  const [main, dark, accent] = PALETTES[e.kind] || PALETTES.eel;
  const bob = Math.sin(t * 1.4 + e.bobSeed) * 5;
  const shakeX = e.shake > 0 ? (Math.random() - 0.5) * e.shake * 2 : 0;
  ctx.save(); ctx.translate(x + shakeX, y + bob); ctx.scale(s, s);
  ell(ctx, 0, 8 - bob, 78, 13, 'rgba(0,0,0,0.42)');
  glow(ctx, 0, -110, 150, accent, 0.20);
  const body = grad(ctx, -70, -190, 70, 0, [[0, main], [1, dark]]);
  const eye = (ex, ey, r = 6) => {
    glow(ctx, ex, ey, r * 3.4, accent, 0.65);
    ell(ctx, ex, ey, r, r, accent); ell(ctx, ex - r * 0.25, ey, r * 0.42, r * 0.62, '#08131f');
  };
  const teeth = (x0, y0, n, w, hgt, flip = 1) => {
    ctx.fillStyle = '#f2f6ee';
    for (let i = 0; i < n; i++) poly(ctx, [[x0 + i * w, y0], [x0 + i * w + w * 0.5, y0 + hgt * flip], [x0 + i * w + w, y0]], '#f2f6ee');
  };

  if (e.kind === 'eel') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const px = -78 + i * 24, py = -58 - Math.sin(t * 3 + i * 0.9 + e.bobSeed) * 17 - i * 7;
      ell(ctx, px, py, 25 - i * 1.2, 21 - i, i % 2 ? dark : body);
      ell(ctx, px, py - 13, 12, 6, accent);
    }
    ell(ctx, 84, -118, 30, 24, body);
    poly(ctx, [[104, -104], [128, -92], [102, -84]], dark);
    teeth(100, -96, 4, 7, 9); eye(88, -128, 6.5);
    poly(ctx, [[58, -140], [82, -168], [88, -138]], accent);
  } else if (e.kind === 'crab') {
    for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(dir * 46, -52 + i * 8);
      ctx.quadraticCurveTo(dir * 96, -66 + i * 16, dir * 104, -6 + i * 4); ctx.stroke();
    }
    ell(ctx, 0, -84, 76, 52, body);
    ell(ctx, 0, -104, 58, 34, main);
    for (let i = -2; i <= 2; i++) poly(ctx, [[i * 24 - 9, -128], [i * 24, -152], [i * 24 + 9, -128]], dark);
    for (const dir of [-1, 1]) { // great claws, one holds a vault key
      ell(ctx, dir * 92, -122, 34, 27, body, dir * 0.5);
      poly(ctx, [[dir * 108, -140], [dir * 140, -158], [dir * 118, -122]], main);
      poly(ctx, [[dir * 112, -106], [dir * 142, -104], [dir * 116, -92]], dark);
    }
    ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(118, -158, 10, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(126, -150); ctx.lineTo(140, -132); ctx.stroke();
    eye(-20, -118, 7); eye(20, -118, 7);
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -78, 22, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (e.kind === 'jelly') {
    for (let i = 0; i < 7; i++) {
      const tx = -54 + i * 18;
      ctx.strokeStyle = i % 2 ? accent : main; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(tx, -108);
      ctx.quadraticCurveTo(tx + Math.sin(t * 2.4 + i) * 20, -58, tx + Math.sin(t * 2.4 + i + 1) * 26, -8);
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    const dome = grad(ctx, 0, -210, 0, -100, [[0, '#e3ccff'], [0.55, main], [1, dark]]);
    ctx.beginPath(); ctx.arc(0, -108, 72, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = dome; ctx.fill();
    ell(ctx, 0, -108, 72, 14, dark);
    // a tiny chapel window glowing inside the bell
    glow(ctx, 0, -150, 44, 'rgba(255,210,110,0.95)', 0.8);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.roundRect(-11, -172, 22, 40, 11); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -172); ctx.lineTo(0, -132); ctx.moveTo(-11, -152); ctx.lineTo(11, -152); ctx.stroke();
    eye(-34, -128, 6); eye(34, -128, 6);
  } else if (e.kind === 'urchin') {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + Math.sin(t * 1.2 + i) * 0.04;
      const r0 = 44, r1 = 86 + (i % 3) * 14;
      ctx.strokeStyle = i % 4 ? dark : accent; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, -92 + Math.sin(a) * r0 * 0.92);
      ctx.lineTo(Math.cos(a) * r1, -92 + Math.sin(a) * r1 * 0.92); ctx.stroke();
    }
    ell(ctx, 0, -92, 52, 48, body);
    ell(ctx, -14, -112, 20, 15, main);
    eye(-16, -98, 7); eye(18, -98, 7);
    teeth(-16, -72, 5, 8, 8);
  } else if (e.kind === 'hermit') {
    ell(ctx, 8, -96, 74, 66, body); // spiral shell-house
    ctx.strokeStyle = dark; ctx.lineWidth = 7;
    for (const r of [54, 38, 22]) { ctx.beginPath(); ctx.arc(16, -104, r, 0.4, TAU - 0.6); ctx.stroke(); }
    drawLantern(ctx, 74, -168, 0.8, t);
    drawLantern(ctx, -62, -146, 0.62, t + 2);
    ell(ctx, -52, -66, 34, 30, '#c98f6e'); // crab tenant
    eye(-66, -80, 6); eye(-42, -84, 6);
    for (const dir of [-1, 1]) {
      ell(ctx, -52 + dir * 40, -44, 20, 15, main, dir * 0.4);
      ctx.strokeStyle = dark; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-52 + dir * 22, -40); ctx.lineTo(-52 + dir * 52, -4); ctx.stroke();
    }
  } else if (e.kind === 'squid') {
    for (let i = 0; i < 6; i++) {
      const tx = -48 + i * 19;
      ctx.strokeStyle = i % 2 ? dark : main; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, -92);
      ctx.quadraticCurveTo(tx + Math.sin(t * 2.8 + i * 1.2) * 30, -44, tx + Math.sin(t * 2.8 + i) * 40, -4);
      ctx.stroke();
      ell(ctx, tx + Math.sin(t * 2.8 + i) * 40, -4, 6, 6, accent);
    }
    poly(ctx, [[-58, -96], [-30, -196], [0, -222], [30, -196], [58, -96], [30, -78], [-30, -78]], body);
    poly(ctx, [[-30, -196], [-84, -168], [-56, -120]], main);
    poly(ctx, [[30, -196], [84, -168], [56, -120]], main);
    eye(-24, -128, 9); eye(24, -128, 9);
    // quill + ink blot it was writing with
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(58, -60); ctx.lineTo(88, -104); ctx.stroke();
    ell(ctx, 60, -56, 9, 7, '#101828');
  } else if (e.kind === 'angler') {
    ell(ctx, 0, -92, 88, 62, body);
    poly(ctx, [[-78, -92], [-128, -140], [-118, -52]], dark); // tail
    poly(ctx, [[-20, -146], [26, -182], [44, -140]], main);    // dorsal
    ell(ctx, 34, -70, 52, 34, dark);                            // jaw
    teeth(-6, -88, 7, 11, 16); teeth(2, -52, 6, 11, -13);
    eye(38, -122, 8);
    ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -150);
    ctx.quadraticCurveTo(52, -216, 96, -196); ctx.stroke();
    glow(ctx, 100, -192, 52, 'rgba(255,226,138,0.95)', 0.85);
    ell(ctx, 100, -192, 13, 13, '#fff3c4');
    drawLantern(ctx, 100, -186, 0.55, t); // it stole a lantern for a lure
    for (let i = 0; i < 5; i++) ell(ctx, -52 + i * 22, -118 + (i % 2) * 16, 4, 4, accent);
  } else if (e.kind === 'turtle') {
    for (const dir of [-1, 1]) {
      ell(ctx, dir * 78, -34, 30, 15, dark, dir * 0.5);
      ell(ctx, dir * 62, -96, 24, 13, main, dir * -0.4);
    }
    ell(ctx, 0, -92, 92, 62, body); // a roof for a shell
    poly(ctx, [[-92, -108], [0, -172], [92, -108], [70, -92], [-70, -92]], '#7a4a3a');
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = 'rgba(40,20,14,0.6)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(i * 24, -108 - (3 - Math.abs(i)) * 13); ctx.lineTo(i * 24, -96); ctx.stroke();
    }
    ell(ctx, 96, -88, 30, 24, '#5c9464');
    eye(106, -96, 6.5);
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(104, -78, 12, 0.2, 1.8); ctx.stroke();
    drawLantern(ctx, -34, -176, 0.7, t);
  } else if (e.kind === 'siren') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = i % 2 ? dark : main; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(-8 + i * 4, -96);
      ctx.quadraticCurveTo(-52 + Math.sin(t * 2 + i) * 22, -52, -88 + i * 9, -10 + i * 3);
      ctx.stroke();
    }
    poly(ctx, [[-84, -14], [-118, -44], [-104, 2], [-122, 18]], accent); // tail fin
    poly(ctx, [[-26, -196], [26, -196], [18, -92], [-18, -92]],
      grad(ctx, -26, -196, 26, -92, [[0, '#f0c8a8'], [1, '#c98f6e']]));
    poly(ctx, [[-26, -150], [26, -150], [20, -104], [-20, -104]], main); // scale top
    for (const dir of [-1, 1]) {
      poly(ctx, [[dir * 24, -188], [dir * 66, -150], [dir * 78, -104], [dir * 58, -100], [dir * 34, -140]], '#e8b48e');
    }
    ell(ctx, 0, -222, 27, 31, '#f0c8a8');
    for (let i = 0; i < 6; i++) { // kelp hair streaming up
      ctx.strokeStyle = i % 2 ? '#1d7a63' : '#2ea87e'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-22 + i * 9, -240);
      ctx.quadraticCurveTo(-34 + i * 13 + Math.sin(t * 2.2 + i) * 14, -292, -18 + i * 10, -322);
      ctx.stroke();
    }
    eye(-10, -226, 4.5); eye(11, -226, 4.5);
    ell(ctx, 0, -208, 6, 8, '#8e3a4a'); // singing mouth
    glow(ctx, 0, -208, 30, 'rgba(184,255,242,0.8)', 0.5);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(184,255,242,${0.55 - i * 0.15})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -208, 24 + i * 17 + Math.sin(t * 3) * 3, -0.7, 0.7); ctx.stroke();
    }
  } else if (e.kind === 'shark') {
    poly(ctx, [[-118, -104], [-72, -148], [38, -152], [116, -104], [60, -58], [-58, -56]], body);
    poly(ctx, [[-112, -104], [-158, -152], [-146, -100], [-160, -58]], dark);
    poly(ctx, [[-16, -148], [14, -196], [34, -146]], main);
    poly(ctx, [[6, -62], [38, -14], [58, -58]], dark);
    ell(ctx, 52, -92, 58, 34, '#dfe9ee');
    teeth(48, -84, 6, 11, 15); teeth(54, -62, 5, 11, -12);
    eye(72, -118, 7);
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(30 - i * 12, -104, 20, -0.9, 0.9); ctx.stroke();
    }
    // a coin purse on a chain — it collects debts
    ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-30, -140); ctx.quadraticCurveTo(-6, -104, 16, -138); ctx.stroke();
    ell(ctx, -8, -112, 13, 15, '#c2503c'); ell(ctx, -8, -124, 7, 5, '#ffd95e');
  } else if (e.kind === 'manta') {
    const flap = Math.sin(t * 2.2 + e.bobSeed) * 22;
    poly(ctx, [[-150, -96 - flap], [-46, -142], [46, -142], [150, -96 - flap],
      [64, -66], [0, -52], [-64, -66]], body);
    ell(ctx, 0, -104, 46, 34, main);
    ell(ctx, 0, -88, 30, 18, '#cfe2f2');
    eye(-20, -116, 6.5); eye(20, -116, 6.5);
    ctx.strokeStyle = dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -58);
    ctx.quadraticCurveTo(30, -26, 84, -18 + Math.sin(t * 3) * 8); ctx.stroke();
    for (let i = 0; i < 9; i++) ell(ctx, -90 + i * 22, -104 - Math.abs(i - 4) * -4 + (i % 2) * 10, 4.5, 4.5, accent);
    poly(ctx, [[-16, -140], [0, -172], [16, -140]], accent); // kite crest
  } else if (e.kind === 'guardian') {
    poly(ctx, [[-44, -8], [-38, -96], [-14, -96], [-12, -8]], dark);
    poly(ctx, [[14, -96], [40, -96], [48, -8], [18, -8]], dark);
    poly(ctx, [[-56, -210], [56, -210], [46, -92], [-46, -92]], body);
    // cathedral window chest, glowing
    glow(ctx, 0, -158, 56, 'rgba(255,210,110,0.9)', 0.75);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.roundRect(-17, -196, 34, 76, 17); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -196); ctx.lineTo(0, -120);
    ctx.moveTo(-17, -158); ctx.lineTo(17, -158); ctx.stroke();
    for (const dir of [-1, 1]) {
      poly(ctx, [[dir * 52, -204], [dir * 84, -196], [dir * 96, -110], [dir * 66, -104]], body);
      ell(ctx, dir * 84, -100, 19, 19, dark);
      poly(ctx, [[dir * 56, -210], [dir * 84, -246], [dir * 96, -204]], dark); // pauldrons
    }
    // a bell for a head
    poly(ctx, [[-30, -216], [-22, -272], [22, -272], [30, -216], [38, -204], [-38, -204]],
      grad(ctx, -34, -272, 34, -204, [[0, '#e8bc62'], [1, '#8a6428']]));
    ell(ctx, 0, -200, 9, 9, '#5a3d16');
    eye(-13, -240, 6); eye(13, -240, 6);
    for (let i = 0; i < 12; i++) ell(ctx, -50 + i * 9, -100 - (i % 3) * 8, 4, 6, '#2e7a4a'); // moss
  } else if (e.kind === 'kraken') {
    for (let i = 0; i < 6; i++) {
      const tx = -78 + i * 31;
      ctx.strokeStyle = i % 2 ? dark : main; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, -96);
      ctx.quadraticCurveTo(tx + Math.sin(t * 2 + i * 1.4) * 44, -48,
        tx + Math.sin(t * 2 + i) * 58, -6 - (i % 2) * 16);
      ctx.stroke();
      for (let j = 0; j < 3; j++) ell(ctx, tx + Math.sin(t * 2 + i) * (18 + j * 16), -70 + j * 24, 5, 5, '#ffd1e8');
    }
    ell(ctx, 0, -152, 78, 72, body);
    poly(ctx, [[-40, -208], [0, -258], [40, -208]], main); // bell-tower crest
    drawLantern(ctx, 0, -262, 0.8, t);
    eye(-30, -160, 10); eye(30, -160, 10);
    teeth(-30, -118, 6, 11, 13);
    ell(ctx, 0, -196, 30, 16, accent);
  } else { // leviathan — the boss: a whale-sized chart-eater with a city on its back
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { // trailing tentacles
      ctx.strokeStyle = dark; ctx.lineWidth = 15 - i * 2;
      ctx.beginPath(); ctx.moveTo(-96 + i * 22, -84);
      ctx.quadraticCurveTo(-150 + Math.sin(t * 1.8 + i) * 30, -40, -128 + i * 26, -4);
      ctx.stroke();
    }
    poly(ctx, [[-128, -120], [-196, -196], [-178, -112], [-198, -44]], dark); // tail fluke
    ell(ctx, 0, -128, 150, 86, body);
    ell(ctx, 18, -92, 96, 40, '#8fb8cc'); // pale belly
    ctx.strokeStyle = 'rgba(30,60,80,0.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.ellipse(34, -96, 96 - i * 16, 44 - i * 6, 0, 0.25, Math.PI - 0.25); ctx.stroke();
    }
    // the drowned city riding its back: towers + lit windows
    ctx.fillStyle = '#2c5a78';
    for (const [tx, th, tw] of [[-96, 74, 30], [-58, 112, 36], [-12, 88, 30], [26, 128, 38], [72, 70, 28]]) {
      ctx.fillRect(tx, -196 - th + 44, tw, th);
      poly(ctx, [[tx - 4, -152 - th], [tx + tw / 2, -182 - th], [tx + tw + 4, -152 - th]], '#7a4a3a');
      for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 2; wx++) {
        ctx.fillStyle = 'rgba(255,210,110,0.95)';
        ctx.fillRect(tx + 6 + wx * (tw - 14), -196 - th + 56 + wy * 20, 5, 7);
        ctx.fillStyle = '#2c5a78';
      }
    }
    drawLantern(ctx, 45, -316, 0.9, t);
    // vast jaw, hinged open around the teeth
    poly(ctx, [[46, -140], [148, -116], [150, -88], [52, -96]], main);
    poly(ctx, [[52, -84], [146, -76], [132, -48], [48, -58]], dark);
    teeth(62, -100, 7, 12, 18); teeth(70, -66, 6, 12, -14);
    eye(84, -160, 10);
    ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(62, -182); ctx.lineTo(104, -172); ctx.stroke(); // heavy brow
    poly(ctx, [[-6, -196], [34, -252], [52, -192]], main); // dorsal fin
    poly(ctx, [[-30, -66], [16, -8], [44, -62]], dark);    // pectoral fin
    for (let i = 0; i < 8; i++) ell(ctx, -110 + i * 26, -168 + (i % 2) * 18, 5, 5, accent);
  }

  rim(ctx, [[52, -190], [76, -120], [66, -50]], 'rgba(150,240,255,0.5)', 3);
  if (e.flash > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(0.55, e.flash * 0.55);
    ell(ctx, 0, -110, 96, 112, '#ffffff'); ctx.restore();
  }
  if (e.dead) { ctx.save(); ctx.globalAlpha = 0.35; ell(ctx, 0, -90, 90, 96, '#04121f'); ctx.restore(); }
  ctx.restore();
}

// ---------------------------------------------------------------- card icons
export function drawIcon(ctx, name, x, y, r, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = r * 0.16;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = (pts, fill = true) => poly(ctx, pts.map(([a, b]) => [a * r, b * r]), fill ? color : null);
  switch (name) {
    case 'harpoon': case 'rivet': case 'hook':
      ctx.beginPath(); ctx.moveTo(-0.7 * r, 0.8 * r); ctx.lineTo(0.45 * r, -0.45 * r); ctx.stroke();
      P([[0.3, -0.95], [0.95, -0.95], [0.6, -0.25]]); break;
    case 'shield': case 'dome': case 'shell':
      ctx.beginPath();
      ctx.moveTo(0, -0.9 * r); ctx.quadraticCurveTo(0.85 * r, -0.6 * r, 0.8 * r, 0.1 * r);
      ctx.quadraticCurveTo(0.75 * r, 0.7 * r, 0, 0.95 * r);
      ctx.quadraticCurveTo(-0.75 * r, 0.7 * r, -0.8 * r, 0.1 * r);
      ctx.quadraticCurveTo(-0.85 * r, -0.6 * r, 0, -0.9 * r); ctx.fill(); break;
    case 'lantern': case 'flare': case 'tower': case 'sun': case 'lens':
      glow(ctx, 0, 0, r * 1.5, color, 0.5);
      ell(ctx, 0, 0, r * 0.42, r * 0.58, '#fff3c4');
      ctx.strokeRect(-r * 0.55, -r * 0.72, r * 1.1, r * 1.44);
      ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.72); ctx.lineTo(0, -r * 1.05);
      ctx.lineTo(r * 0.55, -r * 0.72); ctx.stroke(); break;
    case 'gauge': case 'valve': case 'boiler': case 'vent': case 'steam':
      ctx.beginPath(); ctx.arc(0, 0.15 * r, r * 0.78, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0.15 * r); ctx.lineTo(r * 0.55, -r * 0.4); ctx.stroke();
      ell(ctx, 0, 0.15 * r, r * 0.14, r * 0.14, color);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (1 + i / 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.6, 0.15 * r + Math.sin(a) * r * 0.6);
        ctx.lineTo(Math.cos(a) * r * 0.78, 0.15 * r + Math.sin(a) * r * 0.78); ctx.stroke();
      } break;
    case 'wave': case 'tide': case 'storm': case 'hose':
      for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const px = -0.9 * r + (i / 20) * 1.8 * r;
          const py = row * 0.45 * r + Math.sin(i / 20 * Math.PI * 2 + row) * 0.16 * r;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
      } break;
    case 'anchor':
      ctx.beginPath(); ctx.arc(0, -0.62 * r, r * 0.24, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -0.38 * r); ctx.lineTo(0, 0.8 * r);
      ctx.moveTo(-0.55 * r, -0.1 * r); ctx.lineTo(0.55 * r, -0.1 * r); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0.05 * r, r * 0.78, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      P([[-0.95, 0.28], [-0.62, 0.62], [-0.4, 0.18]]); P([[0.95, 0.28], [0.62, 0.62], [0.4, 0.18]]); break;
    case 'salt': case 'jar': case 'ink': case 'leech': case 'bottle':
      P([[-0.45, -0.75], [0.45, -0.75], [0.62, 0.8], [-0.62, 0.8]]);
      ell(ctx, 0, -0.05 * r, r * 0.3, r * 0.42, 'rgba(255,255,255,0.75)'); break;
    case 'fang': case 'crack': case 'bolt':
      P([[0.15, -0.95], [-0.5, 0.15], [-0.02, 0.15], [-0.2, 0.95], [0.55, -0.18], [0.05, -0.18]]); break;
    case 'map': case 'compass':
      ctx.strokeRect(-r * 0.85, -r * 0.62, r * 1.7, r * 1.24);
      ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.35);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.4, r * 0.45, -r * 0.1); ctx.stroke();
      ell(ctx, r * 0.55, -r * 0.28, r * 0.13, r * 0.13, '#ff5a5a');
      ctx.beginPath(); ctx.moveTo(r * 0.42, -r * 0.42); ctx.lineTo(r * 0.68, -r * 0.14);
      ctx.moveTo(r * 0.68, -r * 0.42); ctx.lineTo(r * 0.42, -r * 0.14); ctx.stroke(); break;
    case 'bubble': case 'pearl': case 'coin':
      ell(ctx, 0, 0, r * 0.72, r * 0.72, color);
      ell(ctx, -r * 0.26, -r * 0.3, r * 0.2, r * 0.14, 'rgba(255,255,255,0.9)', -0.6); break;
    case 'beam': case 'mirror':
      P([[0, -0.9], [0.28, -0.28], [0.9, -0.28], [0.42, 0.12], [0.58, 0.85],
        [0, 0.45], [-0.58, 0.85], [-0.42, 0.12], [-0.9, -0.28], [-0.28, -0.28]]); break;
    case 'fist': case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 0.85 * r);
      ctx.bezierCurveTo(-1.05 * r, 0.1 * r, -0.62 * r, -0.85 * r, 0, -0.32 * r);
      ctx.bezierCurveTo(0.62 * r, -0.85 * r, 1.05 * r, 0.1 * r, 0, 0.85 * r);
      ctx.fill(); break;
    case 'bell': case 'crown':
      P([[-0.7, 0.55], [-0.45, -0.55], [0, -0.15], [0.45, -0.55], [0.7, 0.55]]);
      ctx.fillRect(-r * 0.78, r * 0.55, r * 1.56, r * 0.2); break;
    case 'whale':
      ell(ctx, 0, 0, r * 0.92, r * 0.52, color);
      P([[-0.8, -0.1], [-1.15, -0.62], [-1.05, 0.25]]);
      ell(ctx, r * 0.55, -r * 0.12, r * 0.1, r * 0.1, '#08131f'); break;
    case 'suit':
      P([[-0.4, -0.85], [0.4, -0.85], [0.85, -0.2], [0.5, 0.05], [0.45, 0.9],
        [0.12, 0.9], [0, 0.25], [-0.12, 0.9], [-0.45, 0.9], [-0.5, 0.05], [-0.85, -0.2]]); break;
    default:
      P([[0, -0.9], [0.7, 0], [0, 0.9], [-0.7, 0]]);
  }
  ctx.restore();
}
