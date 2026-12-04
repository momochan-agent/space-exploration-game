// STARLIGHT SURVEY — world.js
// The Helios sector: one home station, six survey planets, an asteroid belt and
// drifting fuel canisters. Generation is seeded so every run plays the same map.

export const WORLD_W = 4200;
export const WORLD_H = 3000;

export const PLANETS = [
  { id: 'aurelia', name: 'AURELIA', kind: 'Desert world', color: '#e8a34c', dark: '#8a5a1e', radius: 64,
    x: 640, y: 620, resource: 'ti', resourceName: 'Titanium', amount: 42, credits: 220,
    blurb: 'Titanium-rich dunes under a thin amber sky.' },
  { id: 'boreas', name: 'BOREAS', kind: 'Ice world', color: '#bfe9ff', dark: '#5d8fb0', radius: 58,
    x: 3560, y: 560, resource: 'ice', resourceName: 'Water Ice', amount: 55, credits: 200,
    blurb: 'Frozen oceans hide deep ice cores.' },
  { id: 'caldera', name: 'CALDERA', kind: 'Volcanic world', color: '#ff6a3c', dark: '#7d2410', radius: 70,
    x: 3300, y: 2380, resource: 'he3', resourceName: 'Helium-3', amount: 38, credits: 320,
    blurb: 'Lava flows vent rare Helium-3.' },
  { id: 'daphne', name: 'DAPHNE', kind: 'Ocean world', color: '#3fa9e0', dark: '#14507e', radius: 62,
    x: 900, y: 2360, resource: 'ice', resourceName: 'Water Ice', amount: 48, credits: 210,
    blurb: 'A single endless ocean, rich in brines.' },
  { id: 'erebus', name: 'EREBUS', kind: 'Dark world', color: '#b78cff', dark: '#4a2a86', radius: 56,
    x: 2100, y: 420, resource: 'exo', resourceName: 'Exotic Matter', amount: 26, credits: 420,
    blurb: 'Strange readings — exotic matter in the crust.' },
  { id: 'fern', name: 'FERN', kind: 'Jungle world', color: '#5ed68a', dark: '#1e6b3a', radius: 66,
    x: 2050, y: 2620, resource: 'ti', resourceName: 'Titanium', amount: 46, credits: 240,
    blurb: 'Dense canopy over metal-rich highlands.' },
];

export const STATION = { name: 'SOL GATE', x: 2100, y: 1500, radius: 46 };

// Deterministic random: the same sector every launch, so screenshots are stable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld() {
  const rand = mulberry32(20261204);
  const planets = PLANETS.map((p) => ({ ...p, surveyed: false, scanProgress: 0 }));

  // Stars for the parallax background, in three depth layers.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 150; i++) {
      stars.push({
        x: rand() * WORLD_W, y: rand() * WORLD_H,
        r: 0.6 + rand() * (layer === 0 ? 0.7 : layer === 1 ? 1.1 : 1.6),
        tw: rand() * Math.PI * 2, layer,
        warm: rand() < 0.18,
      });
    }
  }

  // Nebula blobs: soft coloured clouds drifting behind everything.
  const nebulae = [];
  const nebColors = ['58, 90, 200', '140, 70, 190', '30, 140, 160', '200, 90, 90'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * WORLD_W, y: rand() * WORLD_H,
      r: 320 + rand() * 420, color: nebColors[i % nebColors.length],
    });
  }

  // Asteroid belt: a diagonal band of drifting rocks between the inner planets.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const t = rand();
    const x = 900 + t * 2400 + (rand() - 0.5) * 260;
    const y = 900 + t * 1200 + (rand() - 0.5) * 420;
    const a = rand() * Math.PI * 2;
    const sp = 12 + rand() * 26;
    asteroids.push({
      x, y, r: 14 + rand() * 22,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      rot: rand() * Math.PI * 2, vr: (rand() - 0.5) * 0.8,
      verts: Array.from({ length: 9 }, (_, k) => {
        const ang = (k / 9) * Math.PI * 2;
        return { a: ang, d: 0.72 + rand() * 0.5 };
      }),
    });
  }

  // Fuel canisters drifting in open space.
  const canisters = [];
  const spots = [[1450, 1050], [2750, 1050], [1500, 1950], [2700, 1980], [2100, 900]];
  for (const [x, y] of spots) {
    canisters.push({ x: x + (rand() - 0.5) * 80, y: y + (rand() - 0.5) * 80, taken: false, bob: rand() * Math.PI * 2 });
  }

  return { planets, stars, nebulae, asteroids, canisters, time: 0 };
}

export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function nearStation(x, y) {
  return Math.hypot(STATION.x - x, STATION.y - y) < STATION.radius + 110;
}
