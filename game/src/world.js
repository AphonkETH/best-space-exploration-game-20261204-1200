// AETHER DRIFT — the world: builds the Verge sector from the fixed seed.
// Planets, stations, asteroid belts and the starfield are deterministic;
// only the ship and the particles are free.

import { WORLD, PLANETS, ASTEROID_BELTS } from './config.js';
import { mulberry32, range } from './random.js';

export function buildWorld() {
  const rng = mulberry32(WORLD.seed);
  const stars = [];
  for (let i = 0; i < 760; i++) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      tint: rng() < 0.12 ? '#ffd9a0' : rng() < 0.24 ? '#a8c8ff' : '#ffffff',
    });
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 420, 900),
      color: ['#1b2f5e', '#3a1b5e', '#0e3d3a', '#4a1f33'][i % 4],
      a: range(rng, 0.16, 0.3),
    });
  }
  const planets = PLANETS.map((p) => ({
    ...p,
    surveyed: false,
    known: !p.hidden,
    angle: rng() * Math.PI * 2,
    spin: range(rng, 0.02, 0.12) * (rng() < 0.5 ? -1 : 1),
  }));
  const asteroids = [];
  for (const belt of ASTEROID_BELTS) {
    for (let i = 0; i < belt.count; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng());
      asteroids.push({
        x: belt.cx + Math.cos(a) * d * belt.rx,
        y: belt.cy + Math.sin(a) * d * belt.ry,
        r: range(rng, 7, 20),
        rot: rng() * Math.PI * 2,
        rotV: range(rng, -0.4, 0.4),
        vx: range(rng, -6, 6),
        vy: range(rng, -6, 6),
      });
    }
  }
  return { stars, nebulae, planets, asteroids };
}

export function planetById(world, id) {
  return world.planets.find((p) => p.id === id);
}

export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ? { planet: best, dist: bestD } : null;
}
