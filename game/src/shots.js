// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a real game looks like and the same
// seed always gives the same frame. The autopilot aims at the nearest uncharted
// site, brakes as it closes in, scans when it is inside the ring, and diverts
// to the Waystation depot when fuel runs low.
import { SCAN_RANGE_EXTRA, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 40;
const END_LIMIT_SECONDS = 480;
const SAMPLE = STEP;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** The autopilot's order for this step: thrust toward the target, scan in range. */
export function autopilotOrder(state) {
  const ship = state.ship;
  let target = null;
  let targetKind = 'site';
  if (state.fuel < 32) {
    const depot = state.sites.find((s) => s.depot);
    if (depot) {
      target = depot;
      targetKind = 'depot';
    }
  }
  if (!target) {
    let best = null;
    let bestD = Infinity;
    for (const site of state.sites) {
      if (site.charted) continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < bestD) { bestD = d; best = site; }
    }
    target = best;
  }
  if (!target) return { thrustX: 0, thrustY: 0, scan: false, sample: false };

  // A pickup sitting almost on the flight path is worth a small detour.
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const dShip = Math.hypot(pickup.x - ship.x, pickup.y - ship.y);
    const dTarget = Math.hypot(pickup.x - target.x, pickup.y - target.y);
    const dShipTarget = Math.hypot(target.x - ship.x, target.y - ship.y);
    if (dShip < 260 && dShipTarget > 200 && dShip + dTarget < dShipTarget + 120) {
      target = pickup;
      targetKind = 'pickup';
      break;
    }
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const stopAt = targetKind === 'site' ? target.radius + SCAN_RANGE_EXTRA - 40 : 60;
  const speed = Math.hypot(ship.vx, ship.vy);
  const wantSpeed = clamp((dist - stopAt) * 0.9, 0, 300);
  let thrustX = 0;
  let thrustY = 0;
  if (dist > stopAt + 12) {
    const desiredVx = (dx / dist) * wantSpeed;
    const desiredVy = (dy / dist) * wantSpeed;
    const ax = desiredVx - ship.vx;
    const ay = desiredVy - ship.vy;
    const len = Math.hypot(ax, ay);
    if (len > 30) {
      thrustX = ax / len;
      thrustY = ay / len;
    }
  } else if (speed > 40) {
    thrustX = -ship.vx / speed;
    thrustY = -ship.vy / speed;
  }
  const inScanRange = targetKind === 'site' && dist < target.radius + SCAN_RANGE_EXTRA;
  const sample = targetKind === 'site' && target.charted && dist < target.radius + 60;
  return { thrustX, thrustY, scan: inScanRange, sample };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { thrustX: 0, thrustY: 0, scan: false, sample: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    events = world.step(STEP, autopilotOrder(world.state));
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  const won = (events & EVENT_WIN) !== 0 || world.state.won;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score, won };
}
