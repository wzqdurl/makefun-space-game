// KESTREL REACH — scanning and the discovery log. Hold near a site and the
// scan ring fills; when it closes, the site is charted, its discovery is
// written into the log, and the find pays credits. Scanning the derelict
// reveals the Vault; scanning Vela reveals Comet Halden — a find that
// changes where you fly next. Mining is the same hold-to-fill shape, but
// on a rock, and it fills the hold with ore instead.
import { DISCOVERY_VALUES, MINE, SCAN, SHIP } from './config.js';
import { visibleSites } from './system.js';

export function createScanState() {
  return { target: null, progress: 0, mining: null, mineProgress: 0 };
}

export function nearestSite(system, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const site of visibleSites(system)) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) { best = site; bestDist = d; }
  }
  return best;
}

export function nearestAsteroid(system, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const rock of system.asteroids) {
    if (rock.ore <= 0) continue;
    const d = Math.hypot(rock.x - x, rock.y - y) - rock.radius;
    if (d < bestDist) { best = rock; bestDist = d; }
  }
  return best;
}

/**
 * Advance scanning/mining for one step. `wantScan` is the scan key or the
 * scan button. Returns events: {type:'discovered', site} or
 * {type:'mined', amount} or {type:'revealed', site}.
 */
export function stepScan(state, system, ship, economy, wantScan, scanSpeed, dt, log) {
  const events = [];
  const site = nearestSite(system, ship.x, ship.y, SHIP.scanRange);
  const rock = site === null ? nearestAsteroid(system, ship.x, ship.y, SHIP.mineRange) : null;
  if (wantScan && site !== null && !site.scanned) {
    if (state.target !== site) { state.target = site; state.progress = 0; }
    state.progress += dt / (SCAN.baseSeconds / scanSpeed);
    ship.fuel = Math.max(0, ship.fuel - SCAN.fuelPerSecond * dt);
    if (state.progress >= 1) {
      state.progress = 0;
      state.target = null;
      site.scanned = true;
      economy.credits += site.discovery.value;
      if (site.resource === 'ice' && economy.cargo < economy.cargoMax) {
        // Ice worlds pay twice: the find, and a hold of ice to sell.
        const load = Math.min(6, economy.cargoMax - economy.cargo);
        economy.cargo += load;
        economy.iceCargo = (economy.iceCargo || 0) + load;
      }
      log.push({ time: economy.clock, title: site.discovery.title, text: site.discovery.text, value: site.discovery.value, kind: site.discovery.kind });
      events.push({ type: 'discovered', site });
      if (site.id === 'derelict') {
        const vault = system.hidden.find((h) => h.id === 'vault');
        vault.revealed = true;
        events.push({ type: 'revealed', site: vault });
        log.push({ time: economy.clock, title: 'New site charted: The Vault', text: 'The derelict log gives coordinates. Something is hidden in the belt.', value: 0, kind: 'common' });
      }
      if (site.id === 'vela') {
        const comet = system.hidden.find((h) => h.id === 'comet');
        comet.revealed = true;
        events.push({ type: 'revealed', site: comet });
        log.push({ time: economy.clock, title: 'New site charted: Comet Halden', text: 'Vela’s ice matches an old comet trail. It is out there, beyond Pell.', value: 0, kind: 'common' });
      }
    }
  } else {
    state.target = null;
    state.progress = 0;
  }
  if (wantScan && site === null && rock !== null && economy.cargo < economy.cargoMax) {
    if (state.mining !== rock) { state.mining = rock; state.mineProgress = 0; }
    state.mineProgress += dt * MINE.orePerSecond;
    if (state.mineProgress >= 1) {
      const take = Math.min(1, rock.ore, economy.cargoMax - economy.cargo);
      state.mineProgress = 0;
      rock.ore -= take;
      economy.cargo += take;
      events.push({ type: 'mined', amount: take });
    }
  } else {
    state.mining = null;
    state.mineProgress = 0;
  }
  return events;
}

/** How much of the survey is done: scanned primary sites over the target. */
export function surveyCount(system) {
  const primary = system.sites.filter((s) => s.kind !== 'station');
  const done = primary.filter((s) => s.scanned).length;
  return { done, total: primary.length };
}

export { DISCOVERY_VALUES };
