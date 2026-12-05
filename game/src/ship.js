// KESTREL REACH — the survey skiff: thrust, drift, fuel, hull. The ship
// accelerates toward the keys held and keeps its momentum when they lift,
// so flying it feels like flying, not like sliding a cursor. Fuel burns
// only while thrusting (and a trickle while the ship lives); hitting a rock
// costs hull and bounces the ship off it.
import { MAP, SHIP } from './config.js';

export function createShip() {
  return {
    x: SHIP.startX, y: SHIP.startY, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax, hullMax: SHIP.hullMax, thrusting: false,
    collisionTimer: 0, thrustAngle: 0,
  };
}

/** Steer with the held keys: dx/dy in -1..1. `burn` scales the fuel cost (upgrades). Returns true while thrusting. */
export function stepShip(ship, input, dt, burn = 1) {
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  ship.thrusting = dx !== 0 || dy !== 0;
  if (ship.thrusting && ship.fuel > 0) {
    const len = Math.hypot(dx, dy) || 1;
    const ax = (dx / len) * SHIP.thrust;
    const ay = (dy / len) * SHIP.thrust;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.thrustAngle = Math.atan2(dy, dx);
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnPerSecond * burn * dt);
  }
  ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnIdle * dt);
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has an edge: bounce softly off the chart's border.
  if (ship.x < MAP.x + SHIP.radius) { ship.x = MAP.x + SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > MAP.x + MAP.width - SHIP.radius) { ship.x = MAP.x + MAP.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < MAP.y + SHIP.radius) { ship.y = MAP.y + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > MAP.y + MAP.height - SHIP.radius) { ship.y = MAP.y + MAP.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
  // The nose follows the velocity once the ship is moving.
  if (speed > 24) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, SHIP.turnRate * dt);
  }
  if (ship.collisionTimer > 0) ship.collisionTimer -= dt;
  return ship.thrusting;
}

/** A rock hit: lose hull, bounce away, and take a short grace period. */
export function hitAsteroid(ship, rock) {
  if (ship.collisionTimer > 0) return false;
  ship.collisionTimer = SHIP.collisionCooldown;
  ship.hull = Math.max(0, ship.hull - SHIP.asteroidDamage);
  const dx = ship.x - rock.x;
  const dy = ship.y - rock.y;
  const len = Math.hypot(dx, dy) || 1;
  ship.vx = (dx / len) * 190;
  ship.vy = (dy / len) * 190;
  return true;
}
