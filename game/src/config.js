// Starfall Survey: tuning, colours, systems and button geometry.
// One job: every number the game balances on lives here, so render,
// state and shots all read the same values.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const MAP_LEFT = 0;
export const MAP_TOP = 46;
export const MAP_RIGHT = 820;
export const MAP_BOTTOM = 556;
export const HUD_LEFT = 820;
export const HUD_RIGHT = 1280;
export const LOG_TOP = 556;

export const COLORS = {
  space: '#070b1a',
  spaceDeep: '#04060f',
  star: '#ffffff',
  nebulaA: '#1b2a6b',
  nebulaB: '#5b2a6b',
  nebulaC: '#0f5b4d',
  panel: '#0d152e',
  panelEdge: '#2a3f7d',
  panelLight: '#16224a',
  text: '#eaf0ff',
  textDim: '#9fb0d8',
  textBright: '#ffffff',
  accent: '#ffd166',
  accent2: '#4dd8ff',
  good: '#5be584',
  warn: '#ffb020',
  bad: '#ff5a5a',
  fuel: '#ffb020',
  hull: '#5be584',
  data: '#4dd8ff',
  salvage: '#ffd166',
  ship: '#eaf0ff',
  shipFlame: '#ff9a3c',
  route: '#4dd8ff',
  beacon: '#ffe27a',
};

export const TUNING = {
  seed: 20261204,
  startFuel: 100,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  thrust: 240,
  drag: 0.92,
  maxSpeed: 260,
  warpDivisor: 26,
  warpMinCost: 6,
  scanCooldown: 0.9,
  stormInterval: 48,
  stormFuelDrain: 5,
  asteroidHullDamage: 8,
  siteArriveRadius: 46,
  missionStartMinutes: 0,
  scanFuelCost: 0,
  upgradeFuelCost: 30,
  upgradeShieldCost: 30,
  upgradeScannerCost: 25,
  upgradeFuelBonus: 25,
  upgradeShieldBonus: 20,
  winScoreBonus: 500,
};

export const SYSTEMS = [
  { id: 'vela', name: 'VELA REACH', color: '#4dd8ff', labelX: 120, labelY: 90 },
  { id: 'nyx', name: 'NYX HOLLOW', color: '#c792ff', labelX: 430, labelY: 90 },
  { id: 'aurum', name: 'AURUM VERGE', color: '#ffd166', labelX: 640, labelY: 90 },
];

// Button rectangles in canvas coordinates, shared by render and input.
export const BUTTONS = {
  scan: { x: 848, y: 398, w: 404, h: 46 },
  upgradeFuel: { x: 848, y: 452, w: 130, h: 38 },
  upgradeShield: { x: 986, y: 452, w: 130, h: 38 },
  upgradeScanner: { x: 1124, y: 452, w: 128, h: 38 },
  pauseHint: { x: 848, y: 498, w: 404, h: 30 },
};

export const FINDING_TYPES = [
  'Helium-3 Cache',
  'Ancient Relic',
  'Bio-Luminescent Flora',
  'Derelict Freighter',
  'Crystal Formation',
  'Signal Fragment',
  'Void Spore Bloom',
  'Star Chart Fragment',
];

// Every finding the log can show, with the resource it pays out.
export const FINDING_REWARDS = {
  'Helium-3 Cache': { salvage: 18, data: 2, credits: 6 },
  'Ancient Relic': { salvage: 4, data: 14, credits: 22 },
  'Bio-Luminescent Flora': { salvage: 6, data: 12, credits: 8 },
  'Derelict Freighter': { salvage: 24, data: 4, credits: 14 },
  'Crystal Formation': { salvage: 20, data: 6, credits: 10 },
  'Signal Fragment': { salvage: 2, data: 16, credits: 10 },
  'Void Spore Bloom': { salvage: 8, data: 8, credits: 0 },
  'Star Chart Fragment': { salvage: 0, data: 18, credits: 16 },
};
