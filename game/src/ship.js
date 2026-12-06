// AETHER DRIFT — the ship: thrust, drift, fuel, hull and cargo.
// Physics are simple Newtonian: thrust accelerates, nothing stops the ship
// except braking, so every route is a decision about fuel and time.

import { SHIP } from './config.js';

export function newShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    fuelMax: SHIP.fuelMax,
    hull: SHIP.hullMax,
    hullMax: SHIP.hullMax,
    credits: 0,
    cargo: { he3: 0, ti: 0, xe: 0, ice: 0, relic: 0 },
    thrustMul: 1,
    maxSpeedMul: 1,
    scanRange: SHIP.scanRange,
    upgrades: [],
    thrusting: false,
    autopilot: null, // {x, y} world target or null
  };
}

export function stepShip(ship, input, dt) {
  const thrust = SHIP.thrust * ship.thrustMul;
  const maxSpeed = SHIP.maxSpeed * ship.maxSpeedMul;
  ship.thrusting = false;

  if (ship.autopilot) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-SHIP.turnSpeed * dt, Math.min(SHIP.turnSpeed * dt, diff));
    if (dist > 60 && Math.abs(diff) < 0.6 && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * thrust * dt;
      ship.vy += Math.sin(ship.angle) * thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
    } else if (dist < 90) {
      ship.autopilot = null;
    }
  } else {
    if (input.left) ship.angle -= SHIP.turnSpeed * dt;
    if (input.right) ship.angle += SHIP.turnSpeed * dt;
    if (input.up && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * thrust * dt;
      ship.vy += Math.sin(ship.angle) * thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
    }
    if (input.down) {
      ship.vx *= Math.pow(SHIP.brake, dt * 60);
      ship.vy *= Math.pow(SHIP.brake, dt * 60);
    }
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Verge has edges: bounce softly off the sector wall.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 5160) { ship.x = 5160; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 3560) { ship.y = 3560; ship.vy = -Math.abs(ship.vy) * 0.5; }
}
