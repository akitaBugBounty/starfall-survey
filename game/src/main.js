// Starfall Survey: boot and game loop. One job: wire state, world,
// input, sound and rendering together, step the ship with thrust
// and drift, and keep deterministic screenshot frames frozen.

import { CANVAS_WIDTH, CANVAS_HEIGHT, MAP_TOP, MAP_RIGHT, MAP_BOTTOM, TUNING } from './config.js';
import { buildWorld, siteAt } from './world.js';
import {
  createGameState, scanSite, warpToSite, arriveAtSite, buyUpgrade,
  tickHazards, resetGameState, checkEnd,
} from './state.js';
import { drawGame } from './render.js';
import { createSoundBank } from './audio.js';
import { createInput, attachInput, thrustAxes, consumeClick, consumeKey, clearJustPressed } from './input.js';
import { shotNumberFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const world = buildWorld(TUNING.seed);
const state = createGameState(world);
const sounds = createSoundBank();
const input = createInput();

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

attachInput(canvas, input, world, canvasPoint);

const shot = shotNumberFromUrl(window.location.href);
if (shot > 0) {
  applyShot(state, world, shot);
}

let last = performance.now();
let time = 0;

function stepShip(dt) {
  const { ax, ay } = thrustAxes(input);
  const ship = state.ship;
  ship.thrusting = ax !== 0 || ay !== 0;
  if (ship.thrusting) {
    ship.vx += ax * TUNING.thrust * dt;
    ship.vy += ay * TUNING.thrust * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > TUNING.maxSpeed) {
      ship.vx = (ship.vx / speed) * TUNING.maxSpeed;
      ship.vy = (ship.vy / speed) * TUNING.maxSpeed;
    }
    if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  ship.vx *= Math.pow(TUNING.drag, dt * 60);
  ship.vy *= Math.pow(TUNING.drag, dt * 60);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Keep the ship inside the star map.
  if (ship.x < 16) { ship.x = 16; ship.vx = 0; }
  if (ship.x > MAP_RIGHT - 16) { ship.x = MAP_RIGHT - 16; ship.vx = 0; }
  if (ship.y < MAP_TOP + 16) { ship.y = MAP_TOP + 16; ship.vy = 0; }
  if (ship.y > MAP_BOTTOM - 16) { ship.y = MAP_BOTTOM - 16; ship.vy = 0; }
  const near = siteAt(world, ship.x, ship.y);
  if (near) arriveAtSite(state, world, near);
}

function handleActions() {
  if (consumeKey(input, 'p')) {
    if (!state.over) {
      state.paused = !state.paused;
      sounds.click();
    }
  }
  if (consumeKey(input, 'r')) {
    resetGameState(state, world);
    sounds.click();
  }
  if (consumeKey(input, 'm')) {
    state.muted = sounds.toggleMute();
  }
  if (consumeKey(input, ' ') || consumeKey(input, 'spacebar')) {
    doScan();
  }
  const { siteId, action } = consumeClick(input);
  if (siteId) {
    const wasOver = state.over;
    const ok = warpToSite(state, world, siteId);
    if (ok) sounds.warp();
    else if (!wasOver) sounds.click();
  }
  if (action === 'scan') doScan();
  if (action === 'upgrade-fuel' && buyUpgrade(state, world, 'fuel')) sounds.discovery();
  if (action === 'upgrade-shield' && buyUpgrade(state, world, 'shield')) sounds.discovery();
  if (action === 'upgrade-scanner' && buyUpgrade(state, world, 'scanner')) sounds.discovery();
}

function doScan() {
  if (state.over || state.paused) return;
  const before = state.scanResult;
  const result = scanSite(state, world);
  if (!result) return;
  if (result.beacon) {
    sounds.win();
  } else if (result.hazard) {
    sounds.hazard();
  } else if (result !== before) {
    sounds.scan();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (shot === 0) {
    handleActions();
    if (!state.paused && !state.over) {
      stepShip(dt);
      tickHazards(state, world, dt);
      checkEnd(state, world);
    }
    clearJustPressed(input);
  }
  drawGame(ctx, state, world, time);
  if (statusEl) {
    statusEl.textContent = state.over
      ? `Game over: ${state.outcome}. Press R to restart.`
      : `Charted ${state.chartedCount}/9 · Fuel ${Math.ceil(state.fuel)} · Hull ${Math.ceil(state.hull)} · Score ${Math.max(0, state.score)}`;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
