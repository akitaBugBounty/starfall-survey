// Starfall Survey: game state and rules. One job: fuel, hull,
// salvage, data, credits, scanning, warping, upgrades, hazards and
// the win/lose conditions. No drawing and no DOM in this file.

import { TUNING, FINDING_TYPES, FINDING_REWARDS } from './config.js';
import { rngForSite } from './rng.js';
import { findSite, warpCost, routeCrossesAsteroids } from './world.js';

export function createGameState(world) {
  const start = findSite(world, 'outpost');
  start.charted = true;
  const state = {
    seed: TUNING.seed,
    ship: { x: start.x + 52, y: start.y + 30, vx: 0, vy: 0, angle: -0.6, thrusting: false },
    currentSiteId: 'outpost',
    fuel: TUNING.startFuel,
    maxFuel: TUNING.maxFuel,
    hull: TUNING.startHull,
    maxHull: TUNING.maxHull,
    salvage: 40,
    data: 12,
    credits: 25,
    scannerLevel: 1,
    missionMinutes: 0,
    score: 0,
    log: [],
    scanResult: null,
    scanCooldown: 0,
    paused: false,
    muted: false,
    over: false,
    outcome: null,
    stormActive: false,
    stormActiveTime: 0,
    stormTimer: TUNING.stormInterval,
    warpFlash: 0,
    scanFlash: 0,
    message: 'Welcome, Surveyor. Chart all 9 sites and find the Ancient Beacon.',
    chartedCount: 1,
    beaconFound: false,
    elapsed: 0,
  };
  addLog(state, 'T+00:00', 'Departed Halcyon Outpost. Survey begins.');
  addLog(state, 'T+00:00', 'Fuel 100. Hull 100. Scanner online.');
  state.score = computeScore(state);
  return state;
}

export function formatClock(minutes) {
  const m = Math.floor(minutes);
  const h = Math.floor(m / 60);
  return `T+${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function addLog(state, stamp, text) {
  state.log.push({ stamp, text });
  if (state.log.length > 7) state.log.shift();
}

export function currentSite(state, world) {
  return findSite(world, state.currentSiteId);
}

export function chartedSites(state, world) {
  return world.sites.filter((s) => s.charted).length;
}

export function computeScore(state) {
  return (
    state.salvage * 10 +
    state.data * 15 +
    state.credits * 4 +
    state.chartedCount * 100 +
    (state.beaconFound ? TUNING.winScoreBonus : 0) -
    Math.floor(state.missionMinutes / 2)
  );
}

export function scanSite(state, world) {
  if (state.over || state.paused) return null;
  if (state.scanCooldown > 0) return null;
  const site = currentSite(state, world);
  if (!site) return null;
  site.scanned += 1;
  const rng = rngForSite(state.seed, site.id, site.scanned);
  const type = FINDING_TYPES[Math.floor(rng.next() * FINDING_TYPES.length)];
  const base = FINDING_REWARDS[type] || { salvage: 8, data: 8, credits: 6 };
  const mult = state.scannerLevel;
  const reward = {
    salvage: base.salvage + (mult - 1) * 4,
    data: base.data + (mult - 1) * 4,
    credits: base.credits,
  };
  const hazard = type === 'Void Spore Bloom';
  state.salvage += reward.salvage;
  state.data += reward.data;
  state.credits += reward.credits;
  if (hazard) state.hull = Math.max(0, state.hull - 6);
  const isBeacon = site.id === 'beacon';
  if (isBeacon) {
    state.beaconFound = true;
  }
  state.scanResult = {
    siteName: site.name,
    type,
    reward,
    hazard,
    beacon: isBeacon,
    scanNumber: site.scanned,
  };
  site.findings.push(type);
  state.scanCooldown = TUNING.scanCooldown;
  state.scanFlash = 1;
  state.missionMinutes += 3;
  const stamp = formatClock(state.missionMinutes);
  if (isBeacon) {
    addLog(state, stamp, `ANCIENT BEACON FOUND at ${site.name}! The chart is complete.`);
  } else {
    addLog(state, stamp, `Scan ${site.scanned} at ${site.name}: ${type} (+${reward.salvage} salvage, +${reward.data} data).`);
  }
  if (hazard) {
    addLog(state, stamp, 'Warning: Void spores scored the hull (-6).');
  }
  state.score = computeScore(state);
  checkEnd(state, world);
  return state.scanResult;
}

export function warpToSite(state, world, targetId) {
  if (state.over || state.paused) return false;
  const from = currentSite(state, world);
  const target = findSite(world, targetId);
  if (!from || !target || target.id === from.id) return false;
  const cost = warpCost(from, target, TUNING.warpDivisor, TUNING.warpMinCost);
  if (state.fuel < cost) {
    state.message = `Not enough fuel to warp to ${target.name} (needs ${cost}).`;
    addLog(state, formatClock(state.missionMinutes), `Warp refused: need ${cost} fuel for ${target.name}.`);
    return false;
  }
  const crossed = routeCrossesAsteroids(from, target, world);
  state.fuel -= cost;
  state.missionMinutes += 6;
  state.ship.x = target.x + 44;
  state.ship.y = target.y + 26;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.currentSiteId = target.id;
  if (!target.charted) {
    target.charted = true;
    state.chartedCount = chartedSites(state, world);
  }
  state.warpFlash = 1;
  state.scanResult = null;
  const stamp = formatClock(state.missionMinutes);
  addLog(state, stamp, `Warped to ${target.name} (-${cost} fuel). Site ${state.chartedCount}/9 charted.`);
  if (crossed) {
    state.hull = Math.max(0, state.hull - TUNING.asteroidHullDamage);
    addLog(state, stamp, `Asteroid field crossing! Hull -${TUNING.asteroidHullDamage}.`);
    state.message = 'Asteroid field! Hull damaged on the crossing.';
  } else {
    state.message = `Arrived at ${target.name}. Press SPACE to scan.`;
  }
  state.score = computeScore(state);
  checkEnd(state, world);
  return true;
}

export function arriveAtSite(state, world, site) {
  if (state.over || state.paused) return;
  if (site.id === state.currentSiteId) return;
  state.currentSiteId = site.id;
  if (!site.charted) {
    site.charted = true;
    state.chartedCount = chartedSites(state, world);
    addLog(state, formatClock(state.missionMinutes), `Flew to ${site.name}. Site ${state.chartedCount}/9 charted.`);
  }
  state.scanResult = null;
  state.message = `At ${site.name}. Press SPACE to scan.`;
  state.score = computeScore(state);
  checkEnd(state, world);
}

export function buyUpgrade(state, world, kind) {
  if (state.over || state.paused) return false;
  if (state.currentSiteId !== 'outpost') {
    state.message = 'Upgrades are sold only at Halcyon Outpost.';
    return false;
  }
  if (kind === 'fuel') {
    if (state.salvage < TUNING.upgradeFuelCost) return false;
    state.salvage -= TUNING.upgradeFuelCost;
    state.maxFuel += TUNING.upgradeFuelBonus;
    state.fuel = Math.min(state.maxFuel, state.fuel + TUNING.upgradeFuelBonus);
    addLog(state, formatClock(state.missionMinutes), `Fuel tank upgraded: max fuel ${state.maxFuel}.`);
  } else if (kind === 'shield') {
    if (state.salvage < TUNING.upgradeShieldCost) return false;
    state.salvage -= TUNING.upgradeShieldCost;
    state.maxHull += TUNING.upgradeShieldBonus;
    state.hull = Math.min(state.maxHull, state.hull + TUNING.upgradeShieldBonus);
    addLog(state, formatClock(state.missionMinutes), `Shield plating fitted: max hull ${state.maxHull}.`);
  } else if (kind === 'scanner') {
    if (state.data < TUNING.upgradeScannerCost) return false;
    state.data -= TUNING.upgradeScannerCost;
    state.scannerLevel += 1;
    addLog(state, formatClock(state.missionMinutes), `Scanner upgraded to level ${state.scannerLevel}.`);
  } else {
    return false;
  }
  state.score = computeScore(state);
  return true;
}

export function tickHazards(state, world, dt) {
  if (state.over || state.paused) return;
  state.elapsed += dt;
  state.stormTimer -= dt;
  if (state.stormTimer <= 0) {
    state.stormActive = true;
    state.stormActiveTime = 6;
    state.stormTimer = TUNING.stormInterval;
    state.fuel = Math.max(0, state.fuel - TUNING.stormFuelDrain);
    addLog(state, formatClock(state.missionMinutes), `SOLAR STORM! Fuel drain -${TUNING.stormFuelDrain}. Seek shelter.`);
    state.message = 'SOLAR STORM — fuel draining!';
    checkEnd(state, world);
  } else if (state.stormActive) {
    state.stormActiveTime -= dt;
    if (state.stormActiveTime <= 0) state.stormActive = false;
  }
  if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
  if (state.warpFlash > 0) state.warpFlash = Math.max(0, state.warpFlash - dt * 2);
  if (state.scanFlash > 0) state.scanFlash = Math.max(0, state.scanFlash - dt * 2);
  // Slow mission clock while flying.
  state.missionMinutes += dt / 12;
}

export function checkEnd(state, world) {
  if (state.over) return;
  const allCharted = chartedSites(state, world) >= 9;
  if (state.beaconFound && allCharted) {
    state.over = true;
    state.outcome = 'win';
    state.score = computeScore(state);
    addLog(state, formatClock(state.missionMinutes), 'SURVEY COMPLETE. The Ancient Beacon sings. You win!');
    return;
  }
  if (state.hull <= 0) {
    state.over = true;
    state.outcome = 'lose-hull';
    addLog(state, formatClock(state.missionMinutes), 'Hull failure. The survey ends here.');
    return;
  }
  if (state.fuel <= 0) {
    state.over = true;
    state.outcome = 'lose-fuel';
    addLog(state, formatClock(state.missionMinutes), 'Fuel exhausted. Stranded among the stars.');
  }
}

export function resetGameState(state, world) {
  const fresh = createGameState(world);
  // Reset the world's charted flags that createGameState set on the outpost.
  for (const site of world.sites) {
    site.charted = site.id === 'outpost';
    site.scanned = 0;
    site.findings = [];
  }
  Object.assign(state, fresh);
  state.chartedCount = 1;
}
