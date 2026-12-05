// KESTREL REACH — the game itself: one state, four screens, a fixed-step
// loop. Title, play, paused, over. The ship flies, the clock runs, scans
// fill the log, the station sells fuel and upgrades, and the survey ends
// in a win when every primary site is charted — or in a loss when the
// hull gives out, the fuel runs dry, or the clock hits zero.
import { BEST_KEY, MISSION_SECONDS, SHIP, STEP, SURVEY_TARGET_COUNT } from './config.js';
import { createRandom } from './random.js';
import { buildSystem, stepSystem, visibleSites } from './system.js';
import { createShip, hitAsteroid, stepShip } from './ship.js';
import { createScanState, nearestAsteroid, nearestSite, stepScan, surveyCount } from './scan.js';
import { burnMultiplier, buyFuel, buyRepair, buyUpgrade, createEconomy, nearStation, scanSpeed, sellCargo } from './economy.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_CONFIRM, ACTION_DOCK, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createSound } from './sound.js';
import { createHud } from './hud.js';

export function createGame(document, canvas, seed) {
  const rng = createRandom(seed);
  const system = buildSystem(rng);
  const renderer = createRenderer(canvas);
  const sound = createSound();
  const state = {
    system,
    ship: createShip(),
    scanState: createScanState(),
    economy: createEconomy(),
    log: [],
    particles: [],
    navTarget: null,
    screen: SCREEN_TITLE,
    time: 0,
    timeLeft: MISSION_SECONDS,
    score: 0,
    best: 0,
    result: null,
    resultText: '',
    survey: { done: 0, total: SURVEY_TARGET_COUNT },
    muted: false,
    docked: false,
  };
  try {
    state.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch { state.best = 0; }

  const hud = createHud(document, {
    onScanButton() { input.held.scan = !input.held.scan; },
    onDockButton() { tryDock(); },
    onMuteButton() { toggleMute(); },
    onSell() { const gained = sellCargo(state.economy, system); if (gained > 0) { sound.bought(); state.log.push({ time: state.time, title: `Sold cargo — +${gained} cr`, text: 'The station pays on the spot, no questions asked.', value: gained, kind: 'common' }); } },
    onBuyFuel() { const n = buyFuel(state.economy, state.ship); if (n > 0) sound.bought(); else sound.denied(); },
    onBuyRepair() { const n = buyRepair(state.economy, state.ship); if (n > 0) sound.bought(); else sound.denied(); },
    onBuyUpgrade(key) { if (buyUpgrade(state.economy, state.ship, key)) { sound.bought(); state.log.push({ time: state.time, title: 'Upgrade fitted', text: 'Meridian’s crew bolts it on while you wait.', value: 0, kind: 'common' }); } else sound.denied(); },
  });

  function toggleMute() {
    state.muted = sound.toggleMute();
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        size: 2 + Math.random() * 3,
        color,
        age: 0,
        life: 0.5 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
      });
    }
  }

  function tryDock() {
    if (state.screen !== SCREEN_PLAY) return;
    if (nearStation(system, state.ship.x, state.ship.y)) {
      sound.docked();
      state.ship.vx = 0;
      state.ship.vy = 0;
    }
  }

  function endGame(won, text) {
    state.screen = SCREEN_OVER;
    state.result = won ? 'win' : 'lose';
    state.resultText = text;
    state.score = state.log.reduce((sum, e) => sum + (e.value || 0), 0);
    if (state.score > state.best) {
      state.best = state.score;
      try { window.localStorage.setItem(BEST_KEY, String(state.best)); } catch { /* storage off */ }
    }
  }

  function step(dt, heldOverride) {
    state.time += dt;
    state.economy.clock = state.time;
    if (state.screen !== SCREEN_PLAY) return;
    state.timeLeft = Math.max(0, MISSION_SECONDS - state.time);
    stepSystem(system, dt);
    stepShip(state.ship, heldOverride ?? input.held, dt, burnMultiplier(state.economy));
    const events = stepScan(state.scanState, system, state.ship, state.economy, (heldOverride ?? input.held).scan, scanSpeed(state.economy), dt, state.log);
    for (const event of events) {
      if (event.type === 'discovered') {
        sound.discovered();
        burst(event.site.x, event.site.y, '#7fe8a8', 22);
        state.survey = surveyCount(system);
      } else if (event.type === 'revealed') {
        sound.revealed();
        burst(event.site.x, event.site.y, '#ffd27f', 18);
      } else if (event.type === 'mined') {
        sound.mined();
      }
    }
    // Rocks bite: check every asteroid the ship overlaps.
    for (const rock of system.asteroids) {
      const d = Math.hypot(rock.x - state.ship.x, rock.y - state.ship.y);
      if (d < rock.radius + SHIP.radius - 2) {
        if (hitAsteroid(state.ship, rock)) sound.alarm();
        break;
      }
    }
    // The star burns: flying too close costs hull.
    const starD = Math.hypot(system.star.x - state.ship.x, system.star.y - state.ship.y);
    if (starD < system.star.radius + SHIP.radius + 6 && state.ship.collisionTimer <= 0) {
      state.ship.collisionTimer = SHIP.collisionCooldown;
      state.ship.hull = Math.max(0, state.ship.hull - 8);
      sound.alarm();
    }
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    state.score = state.log.reduce((sum, e) => sum + (e.value || 0), 0);
    // Low hull warning, once a second.
    if (state.ship.hull > 0 && state.ship.hull < 25 && Math.floor(state.time * 1) !== Math.floor((state.time - dt) * 1)) sound.alarm();
    sound.thrust(state.ship.thrusting && state.ship.fuel > 0);
    state.survey = surveyCount(system);
    if (state.survey.done >= state.survey.total) {
      const bonus = Math.floor(state.timeLeft) * 1;
      state.log.push({ time: state.time, title: 'Survey complete', text: `Every primary site charted with ${Math.floor(state.timeLeft)}s to spare. Time bonus +${bonus} cr.`, value: bonus, kind: 'rare' });
      state.economy.credits += bonus;
      endGame(true, 'The Reach is charted. Every world, every wreck — yours.');
    } else if (state.ship.hull <= 0) {
      endGame(false, 'The skiff broke apart in the belt. The Reach keeps its wrecks.');
    } else if (state.ship.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 5) {
      endGame(false, 'Out of fuel, adrift between worlds. No one sails out to fetch you.');
    } else if (state.timeLeft <= 0) {
      endGame(false, 'The mission window closed with the survey unfinished.');
    }
  }

  function reset() {
    const fresh = buildSystem(createRandom(seed));
    state.system.star = fresh.star;
    state.system.planets = fresh.planets;
    state.system.station = fresh.station;
    state.system.derelict = fresh.derelict;
    state.system.hidden = fresh.hidden;
    state.system.sites = fresh.sites;
    state.system.asteroids = fresh.asteroids;
    state.system.stars = fresh.stars;
    state.ship = createShip();
    state.scanState = createScanState();
    state.economy = createEconomy();
    state.log = [];
    state.particles = [];
    state.navTarget = null;
    state.time = 0;
    state.timeLeft = MISSION_SECONDS;
    state.score = 0;
    state.result = null;
    state.resultText = '';
    state.survey = { done: 0, total: SURVEY_TARGET_COUNT };
    hud.resetLog();
  }

  function clickChart(x, y) {
    if (state.screen === SCREEN_TITLE) { state.screen = SCREEN_PLAY; sound.unlock(); return; }
    if (state.screen === SCREEN_OVER) return;
    // Clicking a site sets it as the nav target; clicking empty space clears it.
    let best = null;
    let bestDist = 40;
    for (const site of visibleSites(system)) {
      const d = Math.hypot(site.x - x, site.y - y);
      if (d < bestDist) { best = site; bestDist = d; }
    }
    state.navTarget = best;
  }

  const input = createInput(canvas, (x, y) => clickChart(x, y));

  function handlePressed() {
    const pressed = input.takePressed();
    if (pressed.has(ACTION_MUTE)) toggleMute();
    if (pressed.has(ACTION_PAUSE) && (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSED)) {
      state.screen = state.screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      sound.thrust(false);
    }
    if (pressed.has(ACTION_DOCK)) tryDock();
    if (pressed.has(ACTION_CONFIRM)) {
      if (state.screen === SCREEN_TITLE) { state.screen = SCREEN_PLAY; sound.unlock(); }
      else if (state.screen === SCREEN_OVER) { reset(); state.screen = SCREEN_PLAY; }
    }
  }

  let last = performance.now();
  let accumulator = 0;
  const MAX_FRAME = 0.25;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    handlePressed();
    if (state.screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        step(STEP);
        accumulator -= STEP;
        if (state.screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
    } else if (state.screen === SCREEN_TITLE) {
      // The title drifts: planets keep their orbits behind the panel.
      stepSystem(system, elapsed);
    }
    renderer.draw(state, state.screen, now / 1000);
    hud.render(state);
    requestAnimationFrame(frame);
  }

  return {
    state,
    start() { requestAnimationFrame(frame); },
    /** Paint the current state once: the loop uses it every frame, and the
     * screenshot scenes use it to stage a frame without running the loop. */
    draw() {
      renderer.draw(state, state.screen, performance.now() / 1000);
      hud.render(state);
    },
    /** Advance the world without rendering: used by the screenshot scenes. */
    step,
    reset,
    /** The autopilot's view of the world, for shots.js. */
    helpers: { nearestSite, nearestAsteroid },
  };
}
