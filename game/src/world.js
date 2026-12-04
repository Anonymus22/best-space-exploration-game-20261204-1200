// The world: the ship, the star map, the sites, the pickups, the mission clock
// and the discovery log. No drawing here, no input here: step() takes the pilot's
// orders (thrust direction, scan held, sample pressed) and advances the rules.
import {
  FUEL_BURN_PER_SECOND,
  FUEL_PICKUP_COUNT,
  FUEL_PICKUP_VALUE,
  GRADE_A,
  GRADE_B,
  GRADE_S,
  HELIUM_PICKUP_COUNT,
  HELIUM_PICKUP_VALUE,
  MAX_FUEL,
  MISSION_SECONDS,
  SAMPLE_RANGE_EXTRA,
  SCAN_RANGE_EXTRA,
  SCAN_SECONDS,
  SCORE_PER_FUEL_LEFT,
  SCORE_PER_HELIUM,
  SCORE_PER_RELIC,
  SCORE_PER_SECOND_LEFT,
  SCORE_PER_SITE,
  SHIP_DRAG,
  SHIP_MAX_SPEED,
  SHIP_RADIUS,
  SHIP_START,
  SHIP_THRUST,
  SITES,
  START_FUEL,
  STEP,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_CHARTED = 1;
export const EVENT_PICKUP = 2;
export const EVENT_SAMPLED = 4;
export const EVENT_REFUEL = 8;
export const EVENT_LOW_FUEL = 16;
export const EVENT_WIN = 32;
export const EVENT_STRANDED = 64;
export const EVENT_TIME_UP = 128;
export const EVENT_OVER = EVENT_WIN | EVENT_STRANDED | EVENT_TIME_UP;

const TAU = Math.PI * 2;

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function makeStars(rng) {
  const layers = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const stars = [];
    const count = 130 - layer * 30;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng.range(0, WORLD_WIDTH),
        y: rng.range(0, WORLD_HEIGHT),
        size: rng.range(0.6, 1.6 + layer * 0.5),
        twinkle: rng.range(0, TAU),
      });
    }
    layers.push(stars);
  }
  return layers;
}

function makeNebulae(rng) {
  const colors = ['#173a6e', '#3d1a5e', '#0d4a3a', '#5e1a2e', '#1a2a5e'];
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng.range(200, WORLD_WIDTH - 200),
      y: rng.range(200, WORLD_HEIGHT - 200),
      radius: rng.range(320, 620),
      color: colors[i % colors.length],
    });
  }
  return nebulae;
}

function scatterPickups(rng, sites) {
  const pickups = [];
  const farFromSites = (x, y) => sites.every((s) => distance(x, y, s.x, s.y) > s.radius + 180);
  let guard = 0;
  while (pickups.filter((p) => p.kind === 'helium').length < HELIUM_PICKUP_COUNT && guard < 400) {
    guard += 1;
    const x = rng.range(160, WORLD_WIDTH - 160);
    const y = rng.range(160, WORLD_HEIGHT - 160);
    if (farFromSites(x, y)) pickups.push({ kind: 'helium', x, y, taken: false, phase: rng.range(0, TAU) });
  }
  guard = 0;
  while (pickups.filter((p) => p.kind === 'fuel').length < FUEL_PICKUP_COUNT && guard < 400) {
    guard += 1;
    const x = rng.range(160, WORLD_WIDTH - 160);
    const y = rng.range(160, WORLD_HEIGHT - 160);
    if (farFromSites(x, y)) pickups.push({ kind: 'fuel', x, y, taken: false, phase: rng.range(0, TAU) });
  }
  return pickups;
}

function buildState(rng) {
  return {
    ship: {
      x: SHIP_START.x,
      y: SHIP_START.y,
      vx: 0,
      vy: 0,
      angle: SHIP_START.angle,
      thrusting: false,
    },
    sites: SITES.map((s) => ({
      ...s,
      charted: false,
      sampled: false,
      scan: 0,
      scanFlash: 0,
    })),
    pickups: scatterPickups(rng, SITES),
    stars: makeStars(rng),
    nebulae: makeNebulae(rng),
    fuel: START_FUEL,
    helium: 0,
    relics: 0,
    score: 0,
    timeLeft: MISSION_SECONDS,
    elapsed: 0,
    chartedCount: 0,
    log: [],
    over: false,
    won: false,
    stranded: false,
    timeUp: false,
    lowFuelWarned: false,
    strandedGrace: 0,
    message: '',
    messageTime: 0,
  };
}

export function createWorld(rng) {
  const state = buildState(rng);

  function logLine(text) {
    const clock = Math.floor(state.elapsed);
    const mm = String(Math.floor(clock / 60)).padStart(2, '0');
    const ss = String(clock % 60).padStart(2, '0');
    state.log.push(`T+${mm}:${ss}  ${text}`);
    if (state.log.length > 40) state.log.shift();
  }

  function flash(message, seconds) {
    state.message = message;
    state.messageTime = seconds;
  }

  function chartSite(site) {
    site.charted = true;
    site.scan = 0;
    state.chartedCount += 1;
    state.helium += site.helium;
    state.relics += site.relic;
    state.score += SCORE_PER_SITE + site.helium * SCORE_PER_HELIUM + site.relic * SCORE_PER_RELIC;
    logLine(`Discovered: ${site.name} (${site.kind})`);
    logLine(`  ${site.blurb}`);
    if (site.helium > 0) logLine(`  +${site.helium} Helium-3  |  Score +${SCORE_PER_SITE + site.helium * SCORE_PER_HELIUM}`);
    if (site.relic > 0) logLine(`  +1 RELIC recovered  |  Score +${SCORE_PER_RELIC}`);
    if (site.depot) logLine('  Fuel depot online: dock close to refill.');
    flash(`DISCOVERED: ${site.name}`, 2.4);
  }

  function reset() {
    const fresh = buildState(rng);
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    state.log = [];
    logLine('Survey launched from Veyra Prime.');
    logLine('Chart all 7 sites before the clock runs out.');
    logLine('Fly with WASD. SPACE scans. E samples. K-9 refuels.');
  }

  reset();

  // One fixed step of the rules. `order` is { thrustX, thrustY, scan, sample }.
  // Returns a bitmask of EVENT_* flags for sounds and announcements.
  function step(dt, order) {
    if (state.over) return EVENT_NONE;
    let events = EVENT_NONE;
    const ship = state.ship;
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.messageTime > 0) state.messageTime -= dt;

    // Thrust: burns fuel, pushes the ship, points the nose at the burn.
    const thrusting = (order.thrustX !== 0 || order.thrustY !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      const len = Math.hypot(order.thrustX, order.thrustY) || 1;
      const ax = (order.thrustX / len) * SHIP_THRUST;
      const ay = (order.thrustY / len) * SHIP_THRUST;
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      ship.angle = Math.atan2(ay, ax);
      state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SECOND * dt);
      if (state.fuel <= 25 && !state.lowFuelWarned) {
        state.lowFuelWarned = true;
        logLine('WARNING: fuel low. Dock at Waystation K-9 or grab a canister.');
        events |= EVENT_LOW_FUEL;
      }
    }

    // Drag and the speed cap keep the drift readable.
    const drag = Math.max(0, 1 - SHIP_DRAG * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP_MAX_SPEED) {
      ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
      ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // The map has edges: bounce softly instead of flying off the chart.
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > WORLD_WIDTH - 40) { ship.x = WORLD_WIDTH - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > WORLD_HEIGHT - 40) { ship.y = WORLD_HEIGHT - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Sites: scan progress, sampling, and the free depot refill.
    for (const site of state.sites) {
      if (site.scanFlash > 0) site.scanFlash -= dt;
      const d = distance(ship.x, ship.y, site.x, site.y);
      if (site.depot && d < site.radius + 90 && state.fuel < MAX_FUEL) {
        const before = state.fuel;
        state.fuel = Math.min(MAX_FUEL, state.fuel + 55 * dt);
        if (before < MAX_FUEL && state.fuel >= MAX_FUEL) {
          logLine('Tanks full at Waystation K-9.');
          events |= EVENT_REFUEL;
        }
      }
      if (!site.charted) {
        if (order.scan && d < site.radius + SCAN_RANGE_EXTRA) {
          site.scan += dt / SCAN_SECONDS;
          if (site.scan >= 1) {
            site.scanFlash = 1.2;
            chartSite(site);
            events |= EVENT_CHARTED;
          }
        } else if (site.scan > 0) {
          site.scan = Math.max(0, site.scan - dt * 0.25);
        }
      } else if (order.sample && !site.sampled && d < site.radius + SAMPLE_RANGE_EXTRA) {
        site.sampled = true;
        state.helium += 10;
        state.score += 10 * SCORE_PER_HELIUM;
        logLine(`Sampled ${site.name}: +10 Helium-3.`);
        flash('SAMPLE COLLECTED: +10 He-3', 1.8);
        events |= EVENT_SAMPLED;
      }
    }

    // Pickups: fly through a cloud or a canister to collect it.
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      if (distance(ship.x, ship.y, pickup.x, pickup.y) < SHIP_RADIUS + 26) {
        pickup.taken = true;
        if (pickup.kind === 'helium') {
          state.helium += HELIUM_PICKUP_VALUE;
          state.score += HELIUM_PICKUP_VALUE * SCORE_PER_HELIUM;
          logLine(`Helium-3 cloud scooped: +${HELIUM_PICKUP_VALUE} He-3.`);
        } else {
          state.fuel = Math.min(MAX_FUEL, state.fuel + FUEL_PICKUP_VALUE);
          logLine(`Fuel canister recovered: +${FUEL_PICKUP_VALUE} fuel.`);
          flash('FUEL +30', 1.6);
        }
        events |= EVENT_PICKUP;
      }
    }

    // Win: every site charted. Time and fuel left turn into bonus score.
    if (state.chartedCount >= state.sites.length) {
      state.score += Math.round(state.fuel) * SCORE_PER_FUEL_LEFT + Math.round(state.timeLeft) * SCORE_PER_SECOND_LEFT;
      state.won = true;
      state.over = true;
      logLine(`SURVEY COMPLETE. Final score ${state.score}.`);
      return events | EVENT_WIN;
    }

    // Fail: out of fuel and barely drifting, far from help.
    if (state.fuel <= 0 && speed < 8) {
      state.strandedGrace += dt;
      if (state.strandedGrace > 1.5) {
        state.stranded = true;
        state.over = true;
        logLine('STRANDED: tanks dry, drifting dead in space.');
        return events | EVENT_STRANDED;
      }
    } else {
      state.strandedGrace = 0;
    }

    // Fail: the mission clock ran out.
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.timeUp = true;
      state.over = true;
      logLine(`TIME UP: ${state.chartedCount} of ${state.sites.length} sites charted.`);
      return events | EVENT_TIME_UP;
    }
    return events;
  }

  function grade() {
    if (state.score >= GRADE_S) return 'S';
    if (state.score >= GRADE_A) return 'A';
    if (state.score >= GRADE_B) return 'B';
    return 'C';
  }

  function nearestUncharted() {
    let best = null;
    let bestD = Infinity;
    for (const site of state.sites) {
      if (site.charted) continue;
      const d = distance(state.ship.x, state.ship.y, site.x, site.y);
      if (d < bestD) { bestD = d; best = site; }
    }
    return best;
  }

  return { state, step, reset, grade, nearestUncharted, STEP };
}
