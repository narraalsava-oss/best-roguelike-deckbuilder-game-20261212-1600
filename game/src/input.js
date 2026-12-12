// input.js — mouse + keyboard. Clicks are resolved against the same layout
// rectangles render.js draws, so what you see is exactly what you can press.

import { BTN, inRect, handLayout, enemyPositions, rewardLayout, shopLayout, eventLayout, upgradeLayout } from './render.js';
import { nodePos } from './map.js';
import { cardView, needsTarget } from './cards.js';
import { canPlay, playCard, endTurn } from './combat.js';
import { sfx } from './audio.js';

// flow = callbacks supplied by main.js (screen transitions live there)
export function attachInput(canvas, G, flow) {
  const toGame = (ev) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (1280 / r.width),
      y: (ev.clientY - r.top) * (720 / r.height),
    };
  };

  canvas.addEventListener('mousemove', (ev) => {
    const { x, y } = toGame(ev);
    G.mouse = { x, y };
    updateHover(G, x, y);
  });
  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    G.selectedCard = -1;
  });
  canvas.addEventListener('click', (ev) => {
    const { x, y } = toGame(ev);
    handleClick(G, flow, x, y);
  });
  window.addEventListener('keydown', (ev) => {
    if (G.screen !== 'battle' || !G.battle || G.battle.over) {
      if ((ev.key === 'Enter' || ev.key === ' ') && G.screen === 'title') flow.startRun();
      return;
    }
    if (ev.key >= '1' && ev.key <= '9') {
      const i = Number(ev.key) - 1;
      if (i < G.battle.hand.length) tryPlay(G, flow, i);
    } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      ev.preventDefault();
      G.selectedCard = -1;
      endTurn(G);
      flow.afterCombatAction();
    } else if (ev.key === 'Escape') G.selectedCard = -1;
  });
}

function updateHover(G, x, y) {
  G.hoverCard = -1; G.hoverBtn = null; G.hoverNode = null; G.hoverRelic = null;
  if (y < 46 && x > 930) {
    const i = Math.round((x - 952) / 38);
    if (i >= 0 && i < G.relics.length && Math.abs(x - (952 + i * 38)) < 19) G.hoverRelic = i;
  }
  if (G.screen === 'battle' && G.battle) {
    handLayout(G).forEach((r, i) => { if (inRect(x, y, r)) G.hoverCard = i; });
    if (inRect(x, y, BTN.endTurn)) G.hoverBtn = 'endTurn';
  } else if (G.screen === 'title') {
    if (inRect(x, y, BTN.start)) G.hoverBtn = 'start';
  } else if (G.screen === 'map') {
    for (const row of G.map) for (const node of row) {
      const p = nodePos(node);
      if (Math.hypot(x - p.x, y - p.y) < 30) G.hoverNode = node;
    }
  } else if (G.screen === 'reward') {
    rewardLayout(G).forEach((r, i) => { if (inRect(x, y, r)) G.hoverCard = i; });
    if (inRect(x, y, BTN.skip)) G.hoverBtn = 'skip';
  } else if (G.screen === 'shop') {
    shopLayout(G).forEach((r, i) => { if (inRect(x, y, r)) G.hoverCard = i; });
    if (inRect(x, y, BTN.leave)) G.hoverBtn = 'leave';
  } else if (G.screen === 'rest') {
    if (inRect(x, y, BTN.restHeal)) G.hoverBtn = 'restHeal';
    if (inRect(x, y, BTN.restUpgrade)) G.hoverBtn = 'restUpgrade';
  } else if (G.screen === 'event') {
    eventLayout(G).forEach((r, i) => { if (inRect(x, y, r)) G.hoverBtn = `event${i}`; });
  } else if (G.screen === 'upgrade') {
    upgradeLayout(G).forEach((r, i) => { if (inRect(x, y, r)) G.hoverCard = i; });
    if (inRect(x, y, BTN.leave)) G.hoverBtn = 'leave';
  } else if (G.screen === 'over' || G.screen === 'win') {
    if (inRect(x, y, BTN.again)) G.hoverBtn = 'again';
  }
}

function tryPlay(G, flow, i) {
  const B = G.battle;
  if (!canPlay(G, i)) { G.message = 'Not enough energy.'; return; }
  const view = cardView(B.hand[i]);
  const alive = B.enemies.filter((e) => !e.dead);
  if (needsTarget(view) && alive.length > 1) {
    G.selectedCard = G.selectedCard === i ? -1 : i;
    sfx.click();
    return;
  }
  G.selectedCard = -1;
  playCard(G, i, 0);
  flow.afterCombatAction();
}

function handleClick(G, flow, x, y) {
  sfx.click();
  switch (G.screen) {
    case 'title':
      if (inRect(x, y, BTN.start)) flow.startRun();
      break;
    case 'map': {
      for (const { node, index } of flow.reachable()) {
        const p = nodePos(node);
        if (Math.hypot(x - p.x, y - p.y) < 34) { flow.enterNode(node, index); return; }
      }
      break;
    }
    case 'battle': {
      const B = G.battle;
      if (!B || B.over) break;
      if (inRect(x, y, BTN.endTurn)) {
        G.selectedCard = -1; endTurn(G); flow.afterCombatAction(); return;
      }
      if (G.selectedCard >= 0) {
        const positions = enemyPositions(G);
        const alive = B.enemies.filter((e) => !e.dead);
        for (let i = 0; i < B.enemies.length; i++) {
          const e = B.enemies[i];
          if (e.dead) continue;
          const p = positions[i];
          if (Math.abs(x - p.x) < 105 * p.s && y > 508 - 250 * p.s && y < 520) {
            const cardIndex = G.selectedCard;
            G.selectedCard = -1;
            playCard(G, cardIndex, alive.indexOf(e));
            flow.afterCombatAction();
            return;
          }
        }
      }
      const layout = handLayout(G);
      for (let i = layout.length - 1; i >= 0; i--) {
        if (inRect(x, y, layout[i])) { tryPlay(G, flow, i); return; }
      }
      G.selectedCard = -1;
      break;
    }
    case 'reward': {
      const layout = rewardLayout(G);
      for (let i = 0; i < layout.length; i++) {
        if (inRect(x, y, layout[i])) { flow.takeReward(i); return; }
      }
      if (inRect(x, y, BTN.skip)) flow.skipReward();
      break;
    }
    case 'shop': {
      const layout = shopLayout(G);
      for (let i = 0; i < layout.length; i++) {
        if (inRect(x, y, layout[i])) { flow.buyCard(i); return; }
      }
      if (x > 150 && x < 580 && y > 486 && y < 604) flow.buyRelic();
      else if (x > 620 && x < 1050 && y > 486 && y < 604) flow.openRemoval();
      else if (inRect(x, y, BTN.leave)) flow.leaveRoom();
      break;
    }
    case 'rest':
      if (inRect(x, y, BTN.restHeal)) flow.restHeal();
      else if (inRect(x, y, BTN.restUpgrade)) flow.openUpgrade('upgrade', 'rest');
      break;
    case 'event': {
      const layout = eventLayout(G);
      for (let i = 0; i < layout.length; i++) {
        if (inRect(x, y, layout[i])) { flow.chooseEvent(i); return; }
      }
      break;
    }
    case 'upgrade': {
      const layout = upgradeLayout(G);
      for (let i = 0; i < layout.length; i++) {
        if (inRect(x, y, layout[i])) { flow.pickUpgrade(i); return; }
      }
      if (inRect(x, y, BTN.leave)) flow.cancelUpgrade();
      break;
    }
    case 'over': case 'win':
      if (inRect(x, y, BTN.again)) flow.startRun();
      break;
  }
}
