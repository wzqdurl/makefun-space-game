// KESTREL REACH — the screenshot scenes behind ?shot=start|play|discovery|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (thrust toward the nearest
// uncharted site, scan when close, swing by the station when fuel runs
// low), so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { buyFuel, buyRepair, nearStation, sellCargo } from './economy.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { surveyCount } from './scan.js';
import { stepSystem, visibleSites } from './system.js';

const SAMPLE = STEP;
const START_SECONDS = 6;
const PLAY_SECONDS = 150;
const DISCOVERY_SECONDS = 200;
const END_LIMIT_SECONDS = 600;

/**
 * Steer the skiff: thrust toward `target` while far away, ease off close
 * in, and hold still while a scan fills. Rocks push back on the course —
 * a repulsion blended into the steering, so the ship slips around them
 * instead of stopping to dodge each one.
 */
function autopilot(game, target) {
  const { state } = game;
  const ship = state.ship;
  const input = { up: false, down: false, left: false, right: false, scan: false };
  if (target === null) return input;
  const dxRaw = target.x - ship.x;
  const dyRaw = target.y - ship.y;
  const dist = Math.hypot(dxRaw, dyRaw);
  const close = dist < target.radius + 40;
  if (close) {
    // Hold station: brake gently, then scan.
    if (Math.abs(ship.vx) > 12) input[ship.vx > 0 ? 'left' : 'right'] = true;
    if (Math.abs(ship.vy) > 12) input[ship.vy > 0 ? 'up' : 'down'] = true;
    input.scan = true;
    return input;
  }
  // The course: toward the target, pushed away from rocks nearby.
  let dx = dxRaw / (dist || 1);
  let dy = dyRaw / (dist || 1);
  for (const rock of state.system.asteroids) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const d = Math.hypot(rx, ry);
    if (d < 70 && d > 0.01) {
      const weight = (1 - d / 70) * 1.6;
      dx += (rx / d) * weight;
      dy += (ry / d) * weight;
    }
  }
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  // Brake when closing too fast; coast when fast and on course — thrust is fuel.
  const closing = (ship.vx * dx + ship.vy * dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (closing > 130) {
    if (ship.vx > 30) input.left = true;
    if (ship.vx < -30) input.right = true;
    if (ship.vy > 30) input.up = true;
    if (ship.vy < -30) input.down = true;
    return input;
  }
  if (speed > 120 && closing > 60) return input;
  if (dx > 0.25) input.right = true;
  else if (dx < -0.25) input.left = true;
  if (dy > 0.25) input.down = true;
  else if (dy < -0.25) input.up = true;
  return input;
}

/** The nearest site still uncharted, or the station when fuel runs low. */
function pickTarget(game) {
  const { state } = game;
  if (state.ship.fuel < 45) return state.system.station;
  let best = null;
  let bestDist = Infinity;
  for (const site of visibleSites(state.system)) {
    if (site.scanned || site.kind === 'station') continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDist) { best = site; bestDist = d; }
  }
  return best ?? state.system.station;
}

/** Run the world forward, steering with the autopilot, for up to `limit` seconds. */
function playForward(game, limitSeconds, stopWhen) {
  const { state } = game;
  const steps = Math.floor(limitSeconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    const target = pickTarget(game);
    const input = autopilot(game, target);
    game.step(SAMPLE, { up: input.up, down: input.down, left: input.left, right: input.right, scan: input.scan });
    // At the station, the autopilot uses the shop like a player would:
    // refuel, repair and sell, so a long survey can sustain itself.
    if (nearStation(state.system, state.ship.x, state.ship.y)) {
      if (state.economy.cargo > 0) sellCargo(state.economy, state.system);
      if (state.ship.fuel < state.economy.fuelMax - 1) buyFuel(state.economy, state.ship);
      if (state.ship.hull < state.ship.hullMax) buyRepair(state.economy, state.ship);
    }
    if (stopWhen && stopWhen(state)) break;
  }
}

export function stageShot(name, game) {
  const { state } = game;
  game.reset();
  state.screen = SCREEN_PLAY;
  if (name === 'start') {
    // The title floats over a living chart: drift the planets, never start the clock.
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) stepSystem(state.system, SAMPLE);
    state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    playForward(game, PLAY_SECONDS, (s) => surveyCount(s.system).done >= 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'discovery') {
    playForward(game, DISCOVERY_SECONDS, (s) => surveyCount(s.system).done >= 3);
    return { screen: SCREEN_PLAY };
  }
  // end: play until the survey completes or the limit runs out.
  playForward(game, END_LIMIT_SECONDS, (s) => s.screen === SCREEN_OVER);
  return { screen: state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
