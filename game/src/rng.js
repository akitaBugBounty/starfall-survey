// Starfall Survey: a small seeded random number generator.
// One job: deterministic randomness so the same seed always deals
// the same starfield, the same scan results and the same storms.

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
  };
}

export function rngForSite(seed, siteId, scanCount) {
  return makeRng(hashSeed(`${seed}:${siteId}:${scanCount}`));
}

// A fresh deterministic stream for one-off cosmetic rolls (starfield,
// nebula placement) that must not disturb the gameplay streams.
export function cosmeticRng(seed, label) {
  return makeRng(hashSeed(`cosmetic:${seed}:${label}`));
}
