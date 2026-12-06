// AETHER DRIFT — render: everything the eye sees, drawn on one canvas.
// Own engine, no libraries: starfield, planets, ship, particles, HUD.

import { RESOURCES } from './config.js';

const W = 1280;
const H = 800;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

export function makeCamera() {
  return { x: 0, y: 0, zoom: 1 };
}

export function toScreen(cam, wx, wy) {
  return { x: (wx - cam.x) * cam.zoom + W / 2, y: (wy - cam.y) * cam.zoom + H / 2 };
}

export function drawBackground(ctx, world, cam, t) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);
  for (const nb of world.nebulae) {
    const s = toScreen(cam, nb.x, nb.y);
    const r = nb.r * cam.zoom;
    if (s.x < -r || s.x > W + r || s.y < -r || s.y > H + r) continue;
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
    g.addColorStop(0, nb.color + Math.round(nb.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  }
  for (const st of world.stars) {
    const s = toScreen(cam, st.x, st.y);
    if (s.x < 0 || s.x > W || s.y < 0 || s.y > H) continue;
    const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.arc(s.x, s.y, st.r * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, cam, t) {
  const s = toScreen(cam, p.x, p.y);
  const r = p.r * cam.zoom;
  if (s.x < -r - 80 || s.x > W + r + 80 || s.y < -r - 80 || s.y > H + r + 80) return;
  if (p.kind === 'station' || p.kind === 'derelict') {
    // Ring station / derelict: hub + spokes + docking ring.
    ctx.strokeStyle = p.kind === 'derelict' ? '#7d8aa0' : '#e8b64c';
    ctx.lineWidth = Math.max(2, 3 * cam.zoom);
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + t * 0.08;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * r * 0.45, s.y + Math.sin(a) * r * 0.45);
      ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd27f';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t * 0.15;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * r * 0.72, s.y + Math.sin(a) * r * 0.72, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.kind === 'derelict') {
      ctx.fillStyle = 'rgba(255,80,60,0.9)';
      ctx.beginPath();
      ctx.arc(s.x + r * 0.5, s.y - r * 0.4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const g = ctx.createRadialGradient(s.x - r * 0.35, s.y - r * 0.4, r * 0.1, s.x, s.y, r);
  g.addColorStop(0, shade(p.color, 1.35));
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, shade(p.color, 0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  if (p.kind === 'gas') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,235,200,0.35)' : 'rgba(120,70,30,0.3)';
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y + i * r * 0.28);
      ctx.quadraticCurveTo(s.x, s.y + i * r * 0.28 + r * 0.1, s.x + r, s.y + i * r * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (p.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      const px = s.x + Math.cos(a) * r * 0.62;
      const py = s.y + Math.sin(a) * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(px - 5, py + 8);
      ctx.lineTo(px, py - 12);
      ctx.lineTo(px + 5, py + 8);
      ctx.fill();
    }
  }
  if (p.kind === 'rocky' || p.kind === 'lava' || p.kind === 'desert') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 5; i++) {
      const a = (i * 1.7 + 0.5) % (Math.PI * 2);
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * r * 0.5, s.y + Math.sin(a) * r * 0.45, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.kind === 'lava') {
      ctx.strokeStyle = 'rgba(255,160,60,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - r * 0.6, s.y + r * 0.2);
      ctx.quadraticCurveTo(s.x, s.y - r * 0.1, s.x + r * 0.55, s.y + r * 0.35);
      ctx.stroke();
    }
  }
  if (p.ring) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(230,200,150,0.55)';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Name label for known worlds.
  if (p.known) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(220,232,255,0.9)';
    ctx.fillText(p.name, s.x, s.y - r - 10);
    if (p.surveyed) {
      ctx.fillStyle = '#7dff9e';
      ctx.fillText('✓ surveyed', s.x, s.y - r - 26);
    } else if (p.yield && Object.keys(p.yield).length > 0) {
      ctx.fillStyle = 'rgba(255,210,127,0.85)';
      ctx.fillText('unsurveyed', s.x, s.y - r - 26);
    }
  } else {
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(160,170,200,0.7)';
    ctx.fillText('???', s.x, s.y - r - 10);
  }
}

export function drawWorld(ctx, game, t) {
  const { world, cam } = game;
  drawBackground(ctx, world, cam, t);
  for (const p of world.planets) drawPlanet(ctx, p, cam, t);
  for (const a of world.asteroids) {
    const s = toScreen(cam, a.x, a.y);
    if (s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#8d8578';
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.4);
    ctx.lineTo(-a.r * 0.3, -a.r);
    ctx.lineTo(a.r * 0.8, -a.r * 0.5);
    ctx.lineTo(a.r, a.r * 0.4);
    ctx.lineTo(a.r * 0.2, a.r);
    ctx.lineTo(-a.r * 0.7, a.r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Nav target line.
  if (game.ship.autopilot) {
    const s = toScreen(cam, game.ship.autopilot.x, game.ship.autopilot.y);
    const sh = toScreen(cam, game.ship.x, game.ship.y);
    ctx.strokeStyle = 'rgba(127,231,255,0.5)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sh.x, sh.y);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fe7ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan ring.
  if (game.scan && game.scan.age < 1.4) {
    const s = toScreen(cam, game.ship.x, game.ship.y);
    const r = (game.scan.age / 1.4) * game.ship.scanRange * cam.zoom;
    ctx.strokeStyle = `rgba(127,231,255,${0.9 - game.scan.age * 0.55})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Particles.
  for (const pt of game.particles) {
    const s = toScreen(cam, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, pt.r * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, game);
}

function drawShip(ctx, game) {
  const { ship, cam } = game;
  const s = toScreen(cam, ship.x, ship.y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const f = 16 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + f);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(-3, 12);
    ctx.lineTo(0, 12 + f * 0.6);
    ctx.lineTo(3, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 7);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7fd9';
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Survey progress ring.
  if (game.survey && game.survey.active) {
    ctx.strokeStyle = '#7dff9e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.survey.progress);
    ctx.stroke();
  }
  // Interaction prompt.
  if (game.nearPrompt) {
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(game.nearPrompt, s.x, s.y - 34);
  }
}

export function drawHUD(ctx, game) {
  const { ship } = game;
  ctx.textAlign = 'left';
  // Top bar.
  ctx.fillStyle = 'rgba(4,10,24,0.72)';
  ctx.fillRect(0, 0, W, 46);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd27f';
  ctx.fillText('AETHER DRIFT', 14, 29);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(`Sol ${game.sol}  ·  ${game.mode === 'free' ? 'FREE FLIGHT' : 'SURVEY' + (game.contractIndex < 3 ? ` — ${game.contracts[game.contractIndex].name}` : ' — SECTOR MASTER')}`, 150, 29);
  // Fuel / hull bars.
  bar(ctx, 560, 14, 130, 10, ship.fuel / ship.fuelMax, '#ffb347', 'FUEL');
  bar(ctx, 700, 14, 130, 10, ship.hull / ship.hullMax, ship.hull < 35 ? '#ff5a4e' : '#7dff9e', 'HULL');
  ctx.fillStyle = '#ffd27f';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`◈ ${ship.credits} cr`, 850, 29);
  // Resources.
  let rx = 960;
  ctx.font = '12px system-ui, sans-serif';
  for (const [key, res] of Object.entries(RESOURCES)) {
    ctx.fillStyle = res.color;
    ctx.fillText(`${res.short} ${ship.cargo[key]}`, rx, 29);
    rx += 62;
  }
  // Discovery log (left).
  ctx.fillStyle = 'rgba(4,10,24,0.6)';
  ctx.fillRect(10, 56, 330, 118);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('DISCOVERY LOG', 20, 74);
  ctx.font = '12px system-ui, sans-serif';
  const entries = game.log.slice(-4);
  entries.forEach((line, i) => {
    ctx.fillStyle = 'rgba(220,232,255,0.92)';
    ctx.fillText('› ' + line, 20, 94 + i * 19, 310);
  });
  // Objectives (right).
  ctx.fillStyle = 'rgba(4,10,24,0.6)';
  ctx.fillRect(W - 320, 56, 310, 118);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd27f';
  ctx.fillText('CONTRACTS', W - 308, 74);
  ctx.font = '12px system-ui, sans-serif';
  game.contracts.forEach((c, i) => {
    const done = i < game.contractIndex;
    const cur = i === game.contractIndex;
    ctx.fillStyle = done ? '#7dff9e' : cur ? '#ffffff' : 'rgba(180,190,210,0.6)';
    const prog = done ? '✓ done' : cur ? c.progress(game) : '—';
    const reward = cur ? ` · ${c.reward} cr` : '';
    ctx.fillText(`${done ? '✓' : cur ? '►' : '·'} ${c.name} — ${prog}${reward}`, W - 308, 94 + i * 19, 290);
  });
  ctx.fillStyle = 'rgba(220,232,255,0.85)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Discoveries ${game.surveyedCount}  ·  Score ${game.score}`, W - 308, 162, 290);
  // Minimap (bottom right).
  const mw = 210;
  const mh = 146;
  const mx = W - mw - 12;
  const my = H - mh - 12;
  ctx.fillStyle = 'rgba(4,10,24,0.66)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(127,231,255,0.5)';
  ctx.strokeRect(mx, my, mw, mh);
  const sx = mw / 5200;
  const sy = mh / 3600;
  for (const p of game.world.planets) {
    if (!p.known) continue;
    ctx.fillStyle = p.surveyed ? '#7dff9e' : p.color;
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, my + p.y * sy, p.kind === 'station' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + game.ship.x * sx, my + game.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,232,255,0.85)';
  ctx.fillText('SECTOR MAP  [M]', mx + 6, my + 14);
  // Bottom hints.
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,232,255,0.8)';
  ctx.fillText('W/↑ thrust · A/D steer · S brake · E scan · F survey/dock · click a world to autopilot · M map · P pause', 12, H - 14);
  // Scan cooldown + survey hint.
  if (game.scanCooldown > 0) {
    ctx.fillStyle = 'rgba(127,231,255,0.8)';
    ctx.fillText(`scan recharging ${game.scanCooldown.toFixed(1)}s`, 12, H - 34);
  }
  if (game.fuelWarning) {
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = '#ff8a7a';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LOW FUEL — dock at a station or scoop a gas giant', W / 2, 70);
    ctx.textAlign = 'left';
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(label, x, y - 3);
}

export function drawMapMode(ctx, game) {
  ctx.fillStyle = 'rgba(2,4,12,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd27f';
  ctx.textAlign = 'center';
  ctx.fillText('THE VERGE — SECTOR MAP', W / 2, 44);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('Click a world to set an autopilot course. M to return to the cockpit.', W / 2, 68);
  const sx = 1120 / 5200;
  const sy = 640 / 3600;
  const ox = 80;
  const oy = 100;
  for (const p of game.world.planets) {
    const px = ox + p.x * sx;
    const py = oy + p.y * sy;
    ctx.fillStyle = p.known ? p.color : '#5a6a88';
    ctx.beginPath();
    ctx.arc(px, py, p.known ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = p.known ? '#e8eef7' : '#8a97b5';
    ctx.fillText(p.known ? p.name : '???', px, py - 14);
    if (p.surveyed) {
      ctx.fillStyle = '#7dff9e';
      ctx.fillText('✓', px + 12, py - 14);
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + game.ship.x * sx, oy + game.ship.y * sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
}
