// STARFALL SURVEY - configuration: every number that tunes the game lives here,
// so the world, the renderer and the screenshot autopilot all agree on one set of rules.
export const STEP = 1 / 60;
export const BEST_KEY = 'starfall-survey-best';
export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;

// The mission clock: a full survey run lasts four and a half minutes of play.
export const MISSION_SECONDS = 270;
export const START_FUEL = 100;
export const MAX_FUEL = 100;

// Ship handling: thrust is strong, drag is light, so the ship keeps drifting.
export const SHIP_THRUST = 300;
export const SHIP_MAX_SPEED = 320;
export const SHIP_DRAG = 0.22;
export const SHIP_RADIUS = 16;
export const FUEL_BURN_PER_SECOND = 2.2;

// Scanning: hold SPACE (or the mouse button) inside a site's scan ring.
export const SCAN_SECONDS = 1.4;
export const SCAN_RANGE_EXTRA = 150;
export const SAMPLE_RANGE_EXTRA = 70;

// Pickups scattered across the map.
export const HELIUM_PICKUP_VALUE = 25;
export const FUEL_PICKUP_VALUE = 30;
export const HELIUM_PICKUP_COUNT = 9;
export const FUEL_PICKUP_COUNT = 7;

// Score: charting a site is the big prize, relics next, helium after that.
export const SCORE_PER_SITE = 100;
export const SCORE_PER_HELIUM = 5;
export const SCORE_PER_RELIC = 150;
export const SCORE_PER_FUEL_LEFT = 2;
export const SCORE_PER_SECOND_LEFT = 3;

// Grades on the mission-complete screen.
export const GRADE_S = 2100;
export const GRADE_A = 1700;
export const GRADE_B = 1300;

// Every site worth reaching, in the order the chart list shows them. Positions are
// fixed so the same seed always draws the same map; the seeded RNG only scatters
// the stars, nebulae and pickups around them.
export const SITES = [
  {
    id: 'veyra',
    name: 'VEYRA PRIME',
    kind: 'Homeworld',
    x: 620, y: 520, radius: 64,
    colors: ['#2fd6a3', '#0d7a5c', '#8ff5cf'],
    blurb: 'Emerald oceans, calm skies. Home base of the survey.',
    helium: 20, relic: 0,
  },
  {
    id: 'waystation',
    name: 'WAYSTATION K-9',
    kind: 'Fuel Depot',
    x: 1820, y: 640, radius: 46,
    colors: ['#ffb347', '#b96a00', '#ffe1a8'],
    blurb: 'Orbital depot. Dock close to refill the tanks, free.',
    helium: 15, relic: 0, depot: true,
  },
  {
    id: 'embermoon',
    name: 'EMBERMOON',
    kind: 'Moon',
    x: 2960, y: 560, radius: 48,
    colors: ['#e8e4d8', '#8a8578', '#fff6dd'],
    blurb: 'A pale cratered moon, dusted with old impact glass.',
    helium: 30, relic: 0,
  },
  {
    id: 'reef',
    name: 'THE GILDED REEF',
    kind: 'Asteroid Field',
    x: 900, y: 1520, radius: 58,
    colors: ['#f2c14e', '#7a5a12', '#ffe9a3'],
    blurb: 'Gold-veined rocks drift here. A relic sleeps in the belt.',
    helium: 25, relic: 1,
  },
  {
    id: 'spire',
    name: 'HOLLOW SPIRE',
    kind: 'Derelict Station',
    x: 2440, y: 1640, radius: 52,
    colors: ['#9fb4d8', '#3d5878', '#dfe9ff'],
    blurb: 'A silent station, lights dead for a hundred years.',
    helium: 20, relic: 1,
  },
  {
    id: 'tideglass',
    name: 'TIDEGLASS',
    kind: 'Ocean World',
    x: 1480, y: 2240, radius: 70,
    colors: ['#38b6ff', '#0b4d8a', '#aee6ff'],
    blurb: 'One endless sea under a glassy sky. Rich in helium-3.',
    helium: 45, relic: 0,
  },
  {
    id: 'anomaly',
    name: 'THE PALE ANOMALY',
    kind: 'Anomaly',
    x: 3120, y: 2140, radius: 56,
    colors: ['#c77dff', '#5a189a', '#e7c6ff'],
    blurb: 'A violet wound in space that hums when you scan it.',
    helium: 40, relic: 1,
  },
];

// Where the ship starts: just off Veyra Prime, nose pointed at the open map.
export const SHIP_START = { x: 620, y: 660, angle: -Math.PI / 2 };

// Colours for the interface: bright panels on deep space, readable at thumbnail size.
export const COLORS = {
  spaceTop: '#04081f',
  spaceBottom: '#0a1030',
  hudPanel: 'rgba(4, 12, 32, 0.82)',
  hudBorder: 'rgba(120, 200, 255, 0.55)',
  hudText: '#eaf6ff',
  hudDim: '#9fc6e8',
  accent: '#ffd23f',
  accent2: '#38e1c6',
  danger: '#ff5d5d',
  ok: '#7dff9b',
};
