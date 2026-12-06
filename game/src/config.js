// AETHER DRIFT — config: the Verge sector, its worlds, contracts and story.
// All content is original: names, places and flavour written for this game.

export const WORLD = {
  width: 5200,
  height: 3600,
  seed: 20261204,
};

export const SHIP = {
  radius: 14,
  turnSpeed: 3.4, // radians per second
  thrust: 340, // acceleration px/s^2
  maxSpeed: 320,
  brake: 0.9, // velocity retained per second while braking
  fuelMax: 100,
  fuelBurn: 5.2, // per second of thrust
  fuelScoop: 5, // per second near a gas giant
  hullMax: 100,
  scanRange: 520,
  scanCooldown: 6,
  surveyTime: 3, // seconds holding F at a site
};

export const RESOURCES = {
  he3: { name: 'Helium-3', short: 'He-3', color: '#7fe7ff', price: 6 },
  ti: { name: 'Titanium', short: 'Ti', color: '#c9d4e0', price: 4 },
  xe: { name: 'Xenocrystal', short: 'Xe', color: '#c58cff', price: 12 },
  ice: { name: 'Water Ice', short: 'Ice', color: '#a8ecff', price: 3 },
  relic: { name: 'Relic', short: 'Relic', color: '#ffd27f', price: 40 },
};

// Planets and sites of the Verge. x/y in world units, r in px.
// `yield` is what a survey takes home; `hidden` sites only appear after a scan.
export const PLANETS = [
  { id: 'meridian', name: 'Meridian Gate', kind: 'station', x: 600, y: 600, r: 46, color: '#e8b64c', yield: {}, text: 'Guild station. Refuel, repair, trade and take on contracts here.' },
  { id: 'kestrel', name: 'Kestrel Anchorage', kind: 'station', x: 4600, y: 3000, r: 40, color: '#e8b64c', yield: {}, text: 'A rough anchorage at the far rim. Same services, fewer questions.' },
  { id: 'thalassa', name: 'Thalassa', kind: 'ocean', x: 1500, y: 1100, r: 92, color: '#2e7fd9', yield: { ice: 22, he3: 8 }, text: 'A blue world under thin ice. Sonar caught something large moving below.' },
  { id: 'pyre', name: 'Pyre', kind: 'lava', x: 3400, y: 900, r: 78, color: '#e0522e', yield: { ti: 26, xe: 6 }, text: 'Rivers of glass run between the calderas. The heat sings on the hull.' },
  { id: 'vessa', name: 'Vessa', kind: 'crystal', x: 2600, y: 1900, r: 104, color: '#a06ee8', yield: { xe: 30, ti: 10 }, text: 'Xenocrystal spires hum a single low note. The survey team never found its source.' },
  { id: 'haldane', name: 'Haldane', kind: 'gas', x: 4200, y: 1500, r: 150, color: '#d9a05e', yield: { he3: 34, ice: 6 }, ring: true, text: 'A ringed giant. Scoop Helium-3 from its upper clouds — mind the storms.' },
  { id: 'nadir', name: 'Nadir', kind: 'rocky', x: 1100, y: 2600, r: 66, color: '#8a7a68', yield: { ti: 24, relic: 1 }, text: 'A dead world with a live secret: pre-Guild ruins under the dust.' },
  { id: 'selene', name: 'Selene Minor', kind: 'ice', x: 3000, y: 2900, r: 58, color: '#bfe9ff', yield: { ice: 28, he3: 10 }, text: 'A moon of cracked ice. Something glints in the crevasses at dawn.' },
  { id: 'ember', name: 'Ember Reef', kind: 'desert', x: 2000, y: 600, r: 70, color: '#d97b3f', yield: { ti: 18, xe: 8 }, text: 'Dune seas of rust-red sand. Old beacons still blink on the ridge.' },
  { id: 'orison', name: 'Orison', kind: 'ocean', x: 4800, y: 2200, r: 84, color: '#3fae8c', yield: { ice: 20, he3: 12 }, text: 'Shallow green seas and a tide that never rests. Rich in volatiles.' },
  { id: 'cinder', name: 'Cinder', kind: 'rocky', x: 3800, y: 2600, r: 60, color: '#6e6e78', yield: { ti: 20, relic: 1 }, text: 'A cinder cone world. The Guild lost a probe here in 2089.' },
  { id: 'relay', name: 'The Lost Relay', kind: 'derelict', x: 2500, y: 900, r: 52, color: '#9aa7bd', yield: { relic: 3, xe: 12 }, hidden: true, text: 'A pre-Guild relay station, dark for forty years. Its log core is still warm.' },
];

export const ASTEROID_BELTS = [
  { cx: 2100, cy: 2300, rx: 620, ry: 260, count: 42 },
  { cx: 3900, cy: 1900, rx: 520, ry: 220, count: 34 },
];

export const UPGRADES = [
  { id: 'tank', name: 'Auxiliary Tanks', desc: 'Fuel capacity 100 → 170', price: 300, apply: (s) => { s.fuelMax = 170; s.fuel = 170; } },
  { id: 'engine', name: 'Engine Mk II', desc: 'Thrust +45%, top speed +25%', price: 450, apply: (s) => { s.thrustMul = 1.45; s.maxSpeedMul = 1.25; } },
  { id: 'scanner', name: 'Deep Scanner', desc: 'Scan range 520 → 950', price: 350, apply: (s) => { s.scanRange = 950; } },
  { id: 'hull', name: 'Ablative Plating', desc: 'Hull 100 → 170, repairs cheaper', price: 400, apply: (s) => { s.hullMax = 170; s.hull = 170; } },
];

export const CONTRACTS = [
  {
    id: 'c1', name: 'First Light', giver: 'Guildmaster Ilya Voss',
    brief: 'Survey any 3 worlds of the Verge. Bring back their stories.',
    reward: 250,
    check: (g) => g.surveyedCount >= 3,
    progress: (g) => `${Math.min(g.surveyedCount, 3)}/3 worlds surveyed`,
  },
  {
    id: 'c2', name: 'The Long Haul', giver: 'Guildmaster Ilya Voss',
    brief: 'The Guild needs 40 Xenocrystal and 60 Titanium in the hold. Deliver them at any station.',
    reward: 600,
    check: (g) => g.cargo.xe >= 40 && g.cargo.ti >= 60,
    progress: (g) => `${Math.min(g.cargo.xe, 40)}/40 Xe · ${Math.min(g.cargo.ti, 60)}/60 Ti`,
  },
  {
    id: 'c3', name: 'The Lost Relay', giver: 'Engineer Puck',
    brief: 'Scan deep space until the old relay answers, then survey it. Something out there is still broadcasting.',
    reward: 1200,
    check: (g) => g.surveyed.has('relay'),
    progress: (g) => (g.surveyed.has('relay') ? 'Relay surveyed' : (g.foundRelay ? 'Relay found — go survey it' : 'Scan deep space to find the relay')),
  },
];

export const CREW = {
  captain: 'Captain Rhea Solano',
  ship: 'Kestrel',
  guild: 'Meridian Survey Guild',
};
