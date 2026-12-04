// Starfall Survey: deterministic screenshot states. One job: force
// a fixed, fully rendered game state for ?shot=1..4 using the same
// state, world and render code the live game uses — never a mockup.

import { addLog, formatClock } from './state.js';
import { findSite } from './world.js';

function setShip(state, x, y, angle) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = angle;
  state.ship.thrusting = false;
}

function setResources(state, fuel, hull, salvage, data, credits) {
  state.fuel = fuel;
  state.hull = hull;
  state.salvage = salvage;
  state.data = data;
  state.credits = credits;
}

function chartSites(world, ids) {
  for (const id of ids) {
    const site = findSite(world, id);
    if (site) site.charted = true;
  }
}

function resetLog(state) {
  state.log = [];
}

export function shotNumberFromUrl(url) {
  const n = Number(new URL(url).searchParams.get('shot'));
  if (n >= 1 && n <= 4) return n;
  return 0;
}

export function applyShot(state, world, shot) {
  // Freeze the live simulation: the render loop keeps drawing, but
  // no timer, hazard or drift may move the frozen frame.
  state.paused = true;
  state.shotMode = true;
  state.stormActive = false;
  state.warpFlash = 0;
  state.scanFlash = 0;
  state.scanCooldown = 0;

  if (shot === 1) {
    // Cover: full map, ship mid-map, labelled planets, full HUD, 3 log lines.
    state.over = false;
    state.outcome = null;
    state.currentSiteId = 'kestrel';
    state.missionMinutes = 24;
    state.scannerLevel = 1;
    state.beaconFound = false;
    setResources(state, 82, 94, 120, 45, 68);
    state.chartedCount = 4;
    chartSites(world, ['outpost', 'kestrel', 'ember', 'anchorage']);
    findSite(world, 'kestrel').scanned = 1;
    findSite(world, 'ember').scanned = 1;
    setShip(state, 410, 300, -0.6);
    state.ship.thrusting = true;
    state.message = 'Kestrel Reef charted. Warp to Nyx Anchorage to push further out.';
    state.scanResult = null;
    resetLog(state);
    addLog(state, 'T+00:18', 'Scan at Kestrel Reef: Helium-3 Cache (+18 salvage, +2 data).');
    addLog(state, 'T+00:21', 'Scan at Ember Drift: Crystal Formation (+20 salvage, +6 data).');
    addLog(state, 'T+00:24', 'Warped to Kestrel Reef (-9 fuel). Site 4/9 charted.');
    state.score = 120 * 10 + 45 * 15 + 68 * 4 + 4 * 100 - 12;
  }

  if (shot === 2) {
    // Scanning: Glassmere with the scan panel open on an anomaly.
    state.over = false;
    state.outcome = null;
    state.currentSiteId = 'glassmere';
    state.missionMinutes = 51;
    state.scannerLevel = 2;
    state.beaconFound = false;
    setResources(state, 64, 88, 164, 73, 92);
    state.chartedCount = 6;
    chartSites(world, ['outpost', 'kestrel', 'ember', 'anchorage', 'glassmere', 'vault']);
    findSite(world, 'glassmere').scanned = 2;
    setShip(state, 604, 356, 0.4);
    state.message = 'Glassmere answers every signal twice. Scan again for the echo.';
    state.scanResult = {
      siteName: 'GLASSMERE',
      type: 'Ancient Relic',
      reward: { salvage: 4, data: 18, credits: 22 },
      hazard: false,
      beacon: false,
      scanNumber: 2,
    };
    resetLog(state);
    addLog(state, 'T+00:39', 'Scan at Nyx Anchorage: Signal Fragment (+2 salvage, +16 data).');
    addLog(state, 'T+00:45', 'Warped to Glassmere (-11 fuel). Site 6/9 charted.');
    addLog(state, 'T+00:51', 'Scan 2 at Glassmere: Ancient Relic (+4 salvage, +18 data).');
    addLog(state, 'T+00:51', 'The relic hums. Something old is listening.');
    state.score = 164 * 10 + 73 * 15 + 92 * 4 + 6 * 100 - 25;
  }

  if (shot === 3) {
    // Hazard: inside the asteroid field, storm on, hull and fuel down.
    state.over = false;
    state.outcome = null;
    state.currentSiteId = 'gate';
    state.missionMinutes = 78;
    state.scannerLevel = 2;
    state.beaconFound = false;
    state.stormActive = true;
    setResources(state, 23, 41, 196, 88, 104);
    state.chartedCount = 7;
    chartSites(world, ['outpost', 'kestrel', 'ember', 'anchorage', 'glassmere', 'vault', 'gate']);
    setShip(state, 612, 240, 1.9);
    state.ship.thrusting = true;
    state.message = 'SOLAR STORM — fuel draining! Asteroids ahead. Hold course to Aurum Gate.';
    state.scanResult = null;
    resetLog(state);
    addLog(state, 'T+01:09', 'Asteroid field crossing! Hull -8.');
    addLog(state, 'T+01:15', 'SOLAR STORM! Fuel drain -5. Seek shelter.');
    addLog(state, 'T+01:18', 'Warning: hull 41, fuel 23. Gate in sight — warp if you can.');
    state.score = 196 * 10 + 88 * 15 + 104 * 4 + 7 * 100 - 39;
  }

  if (shot === 4) {
    // Discovery: Ancient Beacon found, all 9 charted, win screen + full log.
    state.currentSiteId = 'beacon';
    state.missionMinutes = 118;
    state.scannerLevel = 3;
    state.beaconFound = true;
    state.over = true;
    state.outcome = 'win';
    setResources(state, 38, 72, 268, 141, 156);
    state.chartedCount = 9;
    chartSites(world, ['outpost', 'kestrel', 'ember', 'anchorage', 'glassmere', 'vault', 'gate', 'coral', 'beacon']);
    findSite(world, 'beacon').scanned = 1;
    setShip(state, 684, 496, -2.2);
    state.message = 'The Ancient Beacon sings. Survey complete.';
    state.scanResult = {
      siteName: 'ANCIENT BEACON',
      type: 'Star Chart Fragment',
      reward: { salvage: 0, data: 22, credits: 16 },
      hazard: false,
      beacon: true,
      scanNumber: 1,
    };
    resetLog(state);
    addLog(state, 'T+01:42', 'Scan at Coral Expanse: Bio-Luminescent Flora (+6 salvage, +12 data).');
    addLog(state, 'T+01:50', 'Warped to Ancient Beacon (-8 fuel). Site 9/9 charted.');
    addLog(state, 'T+01:58', 'ANCIENT BEACON FOUND at Ancient Beacon! The chart is complete.');
    addLog(state, 'T+01:58', 'SURVEY COMPLETE. The Ancient Beacon sings. You win!');
    state.score = 268 * 10 + 141 * 15 + 156 * 4 + 9 * 100 + 500 - 59;
  }

  state.elapsed = 0;
  // The frozen frame must still read as the live game: keep the
  // scan panel visible for shot 2 and the storm banner for shot 3
  // by leaving exactly the flags the live loop would leave.
  if (shot === 2) state.scanFlash = 0;
  if (shot === 3) state.stormActiveTime = 6;
}
