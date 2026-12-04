// Starfall Survey: the world — three star systems, nine named sites,
// the asteroid field and the solar storm zone. One job: build the
// fixed map from the seed. Names and places are original to this game.

import { SYSTEMS } from './config.js';

export const SITE_DEFS = [
  {
    id: 'outpost',
    name: 'HALCYON OUTPOST',
    system: 'vela',
    kind: 'outpost',
    x: 118, y: 208,
    radius: 26,
    color: '#7dffb0',
    blurb: 'Home base. Upgrades sold here.',
  },
  {
    id: 'kestrel',
    name: 'KESTREL REEF',
    system: 'vela',
    kind: 'planet',
    x: 248, y: 330,
    radius: 30,
    color: '#4dd8ff',
    blurb: 'A reef of frozen spray around a blue giant.',
  },
  {
    id: 'ember',
    name: 'EMBER DRIFT',
    system: 'vela',
    kind: 'planet',
    x: 168, y: 452,
    radius: 24,
    color: '#ff8a5c',
    blurb: 'Drifting ember fields, warm to the scanner.',
  },
  {
    id: 'anchorage',
    name: 'NYX ANCHORAGE',
    system: 'nyx',
    kind: 'station',
    x: 452, y: 168,
    radius: 22,
    color: '#c792ff',
    blurb: 'A silent anchorage in the dark.',
  },
  {
    id: 'glassmere',
    name: 'GLASSMERE',
    system: 'nyx',
    kind: 'planet',
    x: 560, y: 330,
    radius: 32,
    color: '#9fe8ff',
    blurb: 'A glassy world that returns every signal twice.',
  },
  {
    id: 'vault',
    name: 'HOLLOW VAULT',
    system: 'nyx',
    kind: 'ruin',
    x: 468, y: 462,
    radius: 24,
    color: '#b08cff',
    blurb: 'A vault hollowed out of a dead moon.',
  },
  {
    id: 'gate',
    name: 'AURUM GATE',
    system: 'aurum',
    kind: 'station',
    x: 700, y: 190,
    radius: 22,
    color: '#ffd166',
    blurb: 'The toll gate of the Aurum Verge.',
  },
  {
    id: 'coral',
    name: 'CORAL EXPANSE',
    system: 'aurum',
    kind: 'planet',
    x: 748, y: 384,
    radius: 30,
    color: '#ff7d9c',
    blurb: 'Coral growths the size of mountain ranges.',
  },
  {
    id: 'beacon',
    name: 'ANCIENT BEACON',
    system: 'aurum',
    kind: 'beacon',
    x: 640, y: 470,
    radius: 26,
    color: '#ffe27a',
    blurb: 'The signal every chart in the sector points to.',
  },
];

export function buildWorld(seed) {
  const sites = SITE_DEFS.map((def) => ({
    ...def,
    charted: false,
    scanned: 0,
    findings: [],
  }));
  const systems = SYSTEMS.map((sys) => ({
    ...sys,
    sites: sites.filter((s) => s.system === sys.id),
  }));
  // Asteroid belt: a vertical band between Nyx Hollow and Aurum Verge.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    asteroids.push({
      x: 596 + col * 14 + ((row * 37) % 11),
      y: 96 + row * 88 + ((col * 53) % 29),
      r: 5 + ((i * 7) % 9),
      spin: (i % 5) * 0.4,
    });
  }
  void seed;
  return { sites, systems, asteroids, stormZone: { x: 330, y: 120, w: 200, h: 110 } };
}

export function findSite(world, siteId) {
  return world.sites.find((s) => s.id === siteId) || null;
}

export function siteAt(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y);
    if (d <= site.radius + 14 && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

export function warpCost(fromSite, toSite, divisor, minCost) {
  const d = Math.hypot(toSite.x - fromSite.x, toSite.y - fromSite.y);
  return Math.max(minCost, Math.ceil(d / divisor));
}

export function routeCrossesAsteroids(fromSite, toSite, world) {
  // A route crosses the belt when it passes the belt's x band.
  const lo = Math.min(fromSite.x, toSite.x);
  const hi = Math.max(fromSite.x, toSite.x);
  return lo < 620 && hi > 590;
}

// Distance in map pixels between two sites, used for the warp readout.
export function routeDistance(fromSite, toSite) {
  return Math.hypot(toSite.x - fromSite.x, toSite.y - fromSite.y);
}
