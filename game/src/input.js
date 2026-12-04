// Starfall Survey: input. One job: read keyboard and mouse and hand
// the game loop clean actions — thrust axes, scan, warp clicks,
// upgrade clicks, pause, restart and mute. No rules, no drawing.

import { BUTTONS } from './config.js';
import { siteAt } from './world.js';

export function createInput() {
  return {
    keys: new Set(),
    clickedSiteId: null,
    clickedAction: null,
    justPressed: new Set(),
  };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function thrustAxes(input) {
  const k = input.keys;
  let ax = 0;
  let ay = 0;
  if (k.has('arrowleft') || k.has('a')) ax -= 1;
  if (k.has('arrowright') || k.has('d')) ax += 1;
  if (k.has('arrowup') || k.has('w')) ay -= 1;
  if (k.has('arrowdown') || k.has('s')) ay += 1;
  if (ax !== 0 && ay !== 0) {
    ax *= Math.SQRT1_2;
    ay *= Math.SQRT1_2;
  }
  return { ax, ay };
}

export function attachInput(canvas, input, world, getCanvasPoint) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(key);
    input.justPressed.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  // Clicks anywhere on the canvas count, including on the HUD panel.
  canvas.addEventListener('pointerdown', (event) => {
    const point = getCanvasPoint(event);
    const site = siteAt(world, point.x, point.y);
    if (site) {
      input.clickedSiteId = site.id;
      return;
    }
    if (pointInRect(point.x, point.y, BUTTONS.scan)) {
      input.clickedAction = 'scan';
      return;
    }
    if (pointInRect(point.x, point.y, BUTTONS.upgradeFuel)) {
      input.clickedAction = 'upgrade-fuel';
      return;
    }
    if (pointInRect(point.x, point.y, BUTTONS.upgradeShield)) {
      input.clickedAction = 'upgrade-shield';
      return;
    }
    if (pointInRect(point.x, point.y, BUTTONS.upgradeScanner)) {
      input.clickedAction = 'upgrade-scanner';
    }
  });
}

export function consumeClick(input) {
  const siteId = input.clickedSiteId;
  const action = input.clickedAction;
  input.clickedSiteId = null;
  input.clickedAction = null;
  return { siteId, action };
}

export function consumeKey(input, key) {
  if (input.justPressed.has(key)) {
    input.justPressed.delete(key);
    return true;
  }
  return false;
}

export function clearJustPressed(input) {
  input.justPressed.clear();
}
