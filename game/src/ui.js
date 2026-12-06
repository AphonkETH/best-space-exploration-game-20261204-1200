// AETHER DRIFT — UI: the DOM panels around the canvas (title, station shop,
// discovery report, toasts, pause, sector-master screen) and the HUD wiring.

import { RESOURCES, UPGRADES } from './config.js';

export function el(id) {
  return document.getElementById(id);
}

export function show(id) {
  el(id).classList.remove('hidden');
}

export function hide(id) {
  el(id).classList.add('hidden');
}

export function toast(game, text) {
  const t = el('toast');
  t.textContent = text;
  t.classList.remove('hidden');
  clearTimeout(game._toastTimer);
  game._toastTimer = setTimeout(() => t.classList.add('hidden'), 3600);
}

export function logLine(game, text) {
  game.log.push(text);
  if (game.log.length > 40) game.log.shift();
}

export function openShop(game) {
  const ship = game.ship;
  const body = el('shop-body');
  const rows = [];
  rows.push(`<p class="shop-line">Fuel ${Math.round(ship.fuel)}/${ship.fuelMax} — refuel ${Math.max(0, Math.round(ship.fuelMax - ship.fuel))} units for ${Math.max(0, Math.round(ship.fuelMax - ship.fuel))} cr</p>`);
  rows.push(`<p class="shop-line">Hull ${Math.round(ship.hull)}/${ship.hullMax} — repair ${Math.max(0, Math.round(ship.hullMax - ship.hull))} points for ${Math.max(0, Math.round((ship.hullMax - ship.hull) * 0.5))} cr</p>`);
  rows.push('<p class="shop-line">Sell cargo: ' + Object.entries(ship.cargo)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${RESOURCES[k].short} ${n} → ${n * RESOURCES[k].price} cr`)
    .join(' · ') + '</p>');
  rows.push('<h3>Upgrades</h3>');
  for (const u of UPGRADES) {
    const owned = ship.upgrades.includes(u.id);
    rows.push(`<button class="btn" data-upgrade="${u.id}" ${owned || ship.credits < u.price ? 'disabled' : ''}>${owned ? '✓ ' : ''}${u.name} — ${u.desc} · ${u.price} cr</button>`);
  }
  rows.push(`<p class="shop-line">Credits: ${ship.credits} cr</p>`);
  body.innerHTML = rows.join('');
  body.querySelectorAll('[data-upgrade]').forEach((b) => {
    b.addEventListener('click', () => game.buyUpgrade(b.dataset.upgrade));
  });
  show('shop');
}

export function openDiscovery(game, planet, gained) {
  const list = Object.entries(gained)
    .map(([k, n]) => `${RESOURCES[k].name} +${n}`)
    .join(' · ');
  el('discover-title').textContent = `Discovered: ${planet.name}`;
  el('discover-body').textContent = planet.text;
  el('discover-yield').textContent = list ? `Survey yield: ${list}` : 'Nothing to take — but the log keeps the story.';
  show('discover');
}

export function showComplete(game) {
  el('complete-score').textContent = `Score ${game.score} · ${game.surveyedCount} worlds surveyed · ${game.creditsEarned} credits earned`;
  show('complete');
}
