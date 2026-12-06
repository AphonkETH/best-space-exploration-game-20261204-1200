// AETHER DRIFT — main: the game loop, the rules, the story beats.
// Survey the Verge, run the Guild's contracts, and bring the Kestrel home.

import { WORLD, SHIP, RESOURCES, PLANETS, CONTRACTS, UPGRADES, CREW } from './config.js';
import { buildWorld, nearestPlanet, planetById } from './world.js';
import { newShip, stepShip } from './ship.js';
import { newInput, bindInput } from './input.js';
import { makeCamera, drawWorld, drawHUD, drawMapMode, toScreen } from './render.js';
import { el, show, hide, toast, logLine, openShop, openDiscovery, showComplete } from './ui.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const game = {
  world: buildWorld(),
  ship: newShip(600, 700),
  input: newInput(),
  cam: makeCamera(),
  mode: 'title', // title | play | map | paused | complete
  contractIndex: 0,
  contracts: CONTRACTS,
  surveyed: new Set(),
  surveyedCount: 0,
  foundRelay: false,
  log: [],
  particles: [],
  scan: null,
  scanCooldown: 0,
  survey: null,
  nearPrompt: '',
  sol: 1,
  time: 0,
  score: 0,
  creditsEarned: 0,
  fuelWarning: false,
  mapZoom: 1,
};

function addScore(n) {
  game.score += n;
}

function spawnParticles(x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 2.5, color, life: 0.7, max: 0.7 });
  }
}

function doScan() {
  if (game.scanCooldown > 0) return;
  game.scanCooldown = SHIP.scanCooldown;
  game.scan = { age: 0 };
  sfx.scan();
  let found = 0;
  for (const p of game.world.planets) {
    if (!p.known && Math.hypot(p.x - game.ship.x, p.y - game.ship.y) < game.ship.scanRange + p.r) {
      p.known = true;
      found++;
      logLine(game, `Scan contact: ${p.name} — a ${p.kind} world, uncharted.`);
      if (p.id === 'relay') {
        game.foundRelay = true;
        toast(game, 'The Lost Relay answers! A signal from the dark — mark it and go.');
        logLine(game, 'The Lost Relay is broadcasting again. Puck is already celebrating.');
      }
    }
  }
  if (found === 0) logLine(game, 'Scan complete — nothing new inside range.');
  else addScore(found * 10);
}

function surveyPlanet(planet) {
  const gained = {};
  for (const [k, n] of Object.entries(planet.yield)) {
    game.ship.cargo[k] = (game.ship.cargo[k] || 0) + n;
    gained[k] = n;
  }
  planet.surveyed = true;
  game.surveyed.add(planet.id);
  game.surveyedCount++;
  addScore(50);
  sfx.discover();
  spawnParticles(planet.x, planet.y, 26, '#7dff9e', 90);
  logLine(game, `Surveyed ${planet.name}: ${Object.entries(gained).map(([k, n]) => `+${n} ${RESOURCES[k].short}`).join(', ') || 'no cargo'}.`);
  openDiscovery(game, planet, gained);
  checkContracts();
}

function checkContracts() {
  if (game.mode === 'free') return;
  while (game.contractIndex < game.contracts.length) {
    const c = game.contracts[game.contractIndex];
    if (!c.check(game)) break;
    game.ship.credits += c.reward;
    game.creditsEarned += c.reward;
    addScore(c.reward);
    logLine(game, `Contract complete: ${c.name} — +${c.reward} cr from ${c.giver}.`);
    toast(game, `Contract complete: ${c.name} (+${c.reward} cr)`);
    sfx.complete();
    game.contractIndex++;
    if (game.contractIndex >= game.contracts.length) {
      game.mode = 'complete';
      addScore(500);
      showComplete(game);
      return;
    }
  }
}

function dockAt(station) {
  openShop(game);
  game.mode = 'paused';
  sfx.click();
}

game.buyUpgrade = function (id) {
  const u = UPGRADES.find((x) => x.id === id);
  const ship = game.ship;
  if (!u || ship.upgrades.includes(id) || ship.credits < u.price) return;
  ship.credits -= u.price;
  ship.upgrades.push(id);
  u.apply(ship);
  sfx.coin();
  logLine(game, `Installed: ${u.name}.`);
  openShop(game);
};

function step(dt) {
  const ship = game.ship;
  game.time += dt;
  game.sol = 1 + Math.floor(game.time / 60);
  game.scanCooldown = Math.max(0, game.scanCooldown - dt);
  if (game.scan) {
    game.scan.age += dt;
    if (game.scan.age > 1.4) game.scan = null;
  }
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const a of game.world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotV * dt;
    if (a.x < 60 || a.x > 5140) a.vx *= -1;
    if (a.y < 60 || a.y > 3540) a.vy *= -1;
  }
  for (const p of game.world.planets) p.angle += p.spin * dt;

  stepShip(ship, game.input, dt);

  // Thrust particles.
  if (ship.thrusting) {
    const bx = ship.x - Math.cos(ship.angle) * 14;
    const by = ship.y - Math.sin(ship.angle) * 14;
    game.particles.push({ x: bx, y: by, vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30, vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30, r: 2, color: '#ffb347', life: 0.4, max: 0.4 });
  }
  // Scoop fuel near gas giants.
  const gas = game.world.planets.find((p) => p.kind === 'gas' && Math.hypot(p.x - ship.x, p.y - ship.y) < p.r + 160);
  if (gas && ship.fuel < ship.fuelMax) {
    ship.fuel = Math.min(ship.fuelMax, ship.fuel + SHIP.fuelScoop * dt);
    if (Math.random() < dt * 4) game.particles.push({ x: ship.x, y: ship.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, r: 2, color: '#7fe7ff', life: 0.5, max: 0.5 });
  }
  // Asteroid collisions.
  for (const a of game.world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + SHIP.radius) {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 140;
      ship.vy = ny * 140;
      ship.hull = Math.max(0, ship.hull - 12);
      ship.x = a.x + nx * (a.r + SHIP.radius + 2);
      ship.y = a.y + ny * (a.r + SHIP.radius + 2);
      spawnParticles(ship.x, ship.y, 14, '#ff8a7a', 120);
      sfx.thud();
      logLine(game, 'Hull strike on an asteroid — plating held, barely.');
      if (ship.hull <= 0) return gameOver();
      break;
    }
  }
  // Planet proximity: prompt + survey + dock.
  game.nearPrompt = '';
  const near = nearestPlanet(game.world, ship.x, ship.y, 130);
  if (near) {
    const p = near.planet;
    if (p.kind === 'station') {
      game.nearPrompt = 'Press F to dock at ' + p.name;
      if (game.input.interact) {
        game.input.interact = false;
        dockAt(p);
      }
    } else if (!p.surveyed && p.known) {
      game.nearPrompt = 'Hold F to survey ' + p.name;
      if (game.input.interact) {
        if (!game.survey) game.survey = { planet: p, progress: 0 };
        game.survey.progress += dt / SHIP.surveyTime;
        if (game.survey.progress >= 1) {
          game.survey = null;
          game.input.interact = false;
          surveyPlanet(p);
        }
      } else {
        game.survey = null;
      }
    }
  } else {
    game.survey = null;
  }
  if (game.input.scan) {
    game.input.scan = false;
    doScan();
  }
  if (game.input.map) {
    game.input.map = false;
    game.mode = 'map';
  }
  if (game.input.pause) {
    game.input.pause = false;
    game.mode = 'paused';
    show('pause');
  }
  // Mouse: click a world to autopilot there.
  if (game.input.click) {
    const c = game.input.click;
    game.input.click = null;
    const wx = game.cam.x + (c.x - 640) / game.cam.zoom;
    const wy = game.cam.y + (c.y - 400) / game.cam.zoom;
    const hit = nearestPlanet(game.world, wx, wy, 90);
    if (hit) {
      ship.autopilot = { x: hit.planet.x, y: hit.planet.y };
      logLine(game, `Autopilot set: ${hit.planet.name}.`);
      sfx.click();
    } else {
      ship.autopilot = { x: wx, y: wy };
    }
  }
  game.fuelWarning = ship.fuel < 18;
  // Camera follows the ship.
  game.cam.x += (ship.x - game.cam.x) * Math.min(1, dt * 4);
  game.cam.y += (ship.y - game.cam.y) * Math.min(1, dt * 4);
  game.cam.zoom = 1;
  // Contract 2 needs delivery at a station: check when near one.
  if (game.mode !== 'free' && game.contractIndex === 1 && near && near.planet.kind === 'station') {
    checkContracts();
  }
}

function gameOver() {
  game.mode = 'complete';
  el('complete-title').textContent = 'The Kestrel is lost';
  el('complete-score').textContent = `Score ${game.score} · ${game.surveyedCount} worlds surveyed — the Guild recovers what it can. Press R to fly again.`;
  show('complete');
}

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - (loop._last || t)) / 1000 || 0.016);
  loop._last = t;
  if (game.mode === 'play') step(dt);
  if (game.mode === 'map') {
    drawMapMode(ctx, game);
    if (game.input.map) {
      game.input.map = false;
      game.mode = 'play';
    }
    if (game.input.click) {
      const c = game.input.click;
      game.input.click = null;
      const wx = ((c.x - 80) / 1120) * 5200;
      const wy = ((c.y - 100) / 640) * 3600;
      const hit = nearestPlanet(game.world, wx, wy, 160);
      if (hit) {
        game.ship.autopilot = { x: hit.planet.x, y: hit.planet.y };
        logLine(game, `Autopilot set: ${hit.planet.name}.`);
      }
      game.mode = 'play';
    }
    return;
  }
  drawWorld(ctx, game, t / 1000);
  if (game.mode === 'play' || game.mode === 'paused' || game.mode === 'complete') drawHUD(ctx, game);
  if (game.mode === 'title') {
    ctx.fillStyle = 'rgba(2,4,12,0.45)';
    ctx.fillRect(0, 0, 1280, 800);
  }
  window.__gameErrors = window.__gameErrors || [];
}

function start(mode) {
  unlockAudio();
  hide('title');
  hide('pause');
  hide('complete');
  game.mode = mode;
  game.ship.x = 600;
  game.ship.y = 700;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.cam.x = 600;
  game.cam.y = 700;
  if (mode === 'play') {
    logLine(game, `${CREW.captain} of the ${CREW.ship}, reporting for the ${CREW.guild}. The Verge is open.`);
    logLine(game, 'Contract: First Light — survey any 3 worlds. Fly with W/A/D, scan with E.');
  } else {
    logLine(game, 'Free flight — no contracts, no clock. The whole Verge is yours.');
  }
  sfx.click();
}

// Screenshot staging: ?shot=1..4 puts the game straight into a composed scene.
function stageShot(n) {
  start('play');
  const ship = game.ship;
  if (n === 1) {
    ship.x = 2380; ship.y = 1700; ship.vx = 40; ship.vy = -20;
    ship.cargo = { he3: 24, ti: 18, xe: 9, ice: 12, relic: 0 };
    ship.credits = 180;
    ship.fuel = 82;
    game.surveyedCount = 2;
    game.score = 280;
    planetById(game.world, 'thalassa').surveyed = true;
    planetById(game.world, 'ember').surveyed = true;
    game.surveyed.add('thalassa');
    game.surveyed.add('ember');
    game.log = ['Surveyed Thalassa: +22 Ice, +8 He-3.', 'Surveyed Ember Reef: +18 Ti, +8 Xe.', 'Scan contact: Vessa — a crystal world, uncharted.'];
    game.cam.x = 2480; game.cam.y = 1820;
  } else if (n === 2) {
    ship.x = 2100; ship.y = 2250; ship.angle = 0.6; ship.vx = 200; ship.vy = 120;
    ship.thrusting = true;
    ship.fuel = 64;
    game.score = 120;
    game.scan = { age: 0.5 };
    game.log = ['Asteroid belt ahead — thread it carefully.', 'Scan contact: Nadir — a rocky world, uncharted.'];
    game.cam.x = 2150; game.cam.y = 2280;
  } else if (n === 3) {
    const v = planetById(game.world, 'vessa');
    ship.x = v.x - v.r - 90; ship.y = v.y + 40; ship.vx = 0; ship.vy = 0;
    ship.cargo = { he3: 24, ti: 28, xe: 30, ice: 12, relic: 0 };
    ship.credits = 430;
    game.surveyedCount = 3;
    game.score = 640;
    v.surveyed = true;
    game.surveyed.add('vessa');
    game.contractIndex = 1;
    game.log = ['Surveyed Vessa: +30 Xe, +10 Ti.', 'Contract complete: First Light — +250 cr from Guildmaster Ilya Voss.'];
    openDiscovery(game, v, { xe: 30, ti: 10 });
    game.cam.x = v.x - 60; game.cam.y = v.y;
  } else if (n === 4) {
    const m = planetById(game.world, 'meridian');
    ship.x = m.x + 150; ship.y = m.y + 60;
    ship.credits = 1240;
    ship.cargo = { he3: 10, ti: 12, xe: 6, ice: 8, relic: 1 };
    ship.fuel = 100;
    ship.upgrades = ['tank'];
    ship.fuelMax = 170;
    game.contractIndex = 2;
    game.surveyedCount = 5;
    game.score = 1450;
    game.log = ['Contract complete: The Long Haul — +600 cr.', 'Docked at Meridian Gate. The shop is open.'];
    game.cam.x = m.x + 40; game.cam.y = m.y;
    game.mode = 'paused';
    openShop(game);
  }
  window.__shotReady = true;
}

bindInput(game.input, canvas);
el('btn-survey').addEventListener('click', () => start('play'));
el('btn-free').addEventListener('click', () => start('free'));
el('btn-resume').addEventListener('click', () => { hide('pause'); game.mode = 'play'; });
el('btn-restart').addEventListener('click', () => location.reload());
el('btn-close-discover').addEventListener('click', () => hide('discover'));
el('btn-close-shop').addEventListener('click', () => { hide('shop'); game.mode = 'play'; });
el('btn-refuel').addEventListener('click', () => {
  const ship = game.ship;
  const need = Math.round(ship.fuelMax - ship.fuel);
  const cost = need;
  if (need > 0 && ship.credits >= cost) {
    ship.credits -= cost;
    ship.fuel = ship.fuelMax;
    sfx.coin();
    openShop(game);
  }
});
el('btn-repair').addEventListener('click', () => {
  const ship = game.ship;
  const need = Math.round(ship.hullMax - ship.hull);
  const cost = Math.round(need * 0.5);
  if (need > 0 && ship.credits >= cost) {
    ship.credits -= cost;
    ship.hull = ship.hullMax;
    sfx.coin();
    openShop(game);
  }
});
el('btn-sell').addEventListener('click', () => {
  const ship = game.ship;
  let total = 0;
  for (const [k, n] of Object.entries(ship.cargo)) {
    total += n * RESOURCES[k].price;
    ship.cargo[k] = 0;
  }
  if (total > 0) {
    ship.credits += total;
    game.creditsEarned += total;
    addScore(total);
    sfx.coin();
    logLine(game, `Sold cargo for ${total} cr at the station.`);
  }
  openShop(game);
});
el('btn-again').addEventListener('click', () => location.reload());
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && game.mode === 'complete') location.reload();
  if (e.code === 'KeyF' && game.mode === 'paused' && !el('shop').classList.contains('hidden')) return;
});
window.addEventListener('error', (e) => {
  window.__gameErrors = window.__gameErrors || [];
  window.__gameErrors.push(String(e.message || e.error));
});

const params = new URLSearchParams(location.search);
const shot = parseInt(params.get('shot') || '0', 10);
if (shot >= 1 && shot <= 4) {
  hide('title');
  stageShot(shot);
} else {
  show('title');
}
requestAnimationFrame(loop);
