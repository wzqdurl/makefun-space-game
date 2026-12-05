// KESTREL REACH — the star system itself: one star, five worlds, a station,
// a derelict and a belt of rock, laid out by hand so the chart reads at a
// glance, with the asteroids scattered from the seed. Planets drift along
// their orbits; the station and the sites hold still. Every site carries
// the discovery a scan of it reveals.
import { MAP } from './config.js';

const CENTRE = { x: MAP.x + MAP.width / 2, y: MAP.y + MAP.height / 2 };

function planet(id, name, kind, orbit, radius, color, accent, angle, speed, resource, discovery) {
  return {
    id, kind: 'planet', name, type: kind, orbit, radius, color, accent,
    angle, angularSpeed: speed, resource, discovery, scanned: false,
    x: CENTRE.x + Math.cos(angle) * orbit,
    y: CENTRE.y + Math.sin(angle) * orbit,
  };
}

export function buildSystem(rng) {
  const star = { x: CENTRE.x, y: CENTRE.y, radius: 26, name: 'Kestrel' };
  const planets = [
    planet('vela', 'Vela', 'ice world', 80, 14, '#bfe3ff', '#7fb8e8', 0.6, 0.045, 'ice',
      { title: 'Frozen seas of Vela', value: 90, kind: 'rare',
        text: 'Radar sees liquid water under the ice — a warm ocean, sealed and waiting.' }),
    planet('tessell', 'Tessell', 'desert world', 122, 17, '#e8b478', '#c98a4b', 2.4, 0.03, 'ore',
      { title: 'Glass dunes of Tessell', value: 40, kind: 'common',
        text: 'Wind-polished dunes hide veins of copper ore, easy to lift once mapped.' }),
    planet('brine', 'Brine', 'ocean world', 162, 18, '#5fb8d8', '#2f7ea8', 4.1, 0.022, 'ice',
      { title: 'Brine, the salt sea', value: 40, kind: 'common',
        text: 'A world-wide ocean, saltier than any sea — and rich in the minerals ships need.' }),
    planet('ivo', 'Ivo', 'volcanic world', 202, 15, '#e8704b', '#a83c22', 5.3, 0.016, 'ore',
      { title: 'Ivo, the furnace', value: 90, kind: 'rare',
        text: 'Lava tubes run for kilometres — shelter, heat and rare metals in one place.' }),
    planet('pell', 'Pell', 'gas giant', 242, 26, '#c9a8e8', '#8a68b8', 1.2, 0.01, 'gas',
      { title: 'Pell, the pale giant', value: 40, kind: 'common',
        text: 'Its upper clouds are thick with helium-3. Scoop slow, and mind the storms.' }),
  ];
  const station = {
    id: 'meridian', kind: 'station', name: 'Meridian Station', x: CENTRE.x + 110, y: CENTRE.y - 175,
    radius: 18, color: '#ffd27f', accent: '#c98a2b', scanned: false,
    discovery: { title: 'Meridian Station, resupply', value: 40, kind: 'common',
      text: 'The only friendly dock in the Reach. Fuel, repairs and upgrades — bring credits.' },
  };
  const derelict = {
    id: 'derelict', kind: 'derelict', name: 'Derelict K-7', x: CENTRE.x - 245, y: CENTRE.y + 115,
    radius: 16, color: '#9fb8a8', accent: '#5f7f6f', scanned: false,
    discovery: { title: 'The derelict K-7', value: 160, kind: 'relic',
      text: 'A survey ship, dead a century. Its log names a vault hidden in the belt — charted now.' },
  };
  // Hidden sites: the chart gains them only when a discovery reveals them.
  const hidden = [
    { id: 'vault', kind: 'anomaly', name: 'The Vault', x: CENTRE.x - 140, y: CENTRE.y - 205,
      radius: 14, color: '#ffd27f', accent: '#e8a83c', scanned: false, revealed: false,
      discovery: { title: 'The Vault, opened', value: 160, kind: 'relic',
        text: 'A cache of pre-collapse survey gear, intact. The Reach keeps its secrets well.' } },
    { id: 'comet', kind: 'anomaly', name: 'Comet Halden', x: CENTRE.x + 235, y: CENTRE.y + 185,
      radius: 13, color: '#a8e8d8', accent: '#4fa88f', scanned: false, revealed: false,
      discovery: { title: 'Comet Halden', value: 90, kind: 'rare',
        text: 'Ancient ice, older than the Reach itself — and clean enough to drink, or sell.' } },
  ];
  const sites = [...planets, station, derelict];
  // The belt: a ring of drifting rock between Brine and Ivo, some of it ore.
  const asteroids = [];
  for (let i = 0; i < 20; i += 1) {
    const angle = rng.next() * Math.PI * 2;
    const orbit = rng.range(178, 192);
    asteroids.push({
      x: CENTRE.x + Math.cos(angle) * orbit,
      y: CENTRE.y + Math.sin(angle) * orbit,
      radius: rng.range(4, 8),
      ore: rng.int(8, 22),
      angle,
      orbit,
      drift: rng.range(0.004, 0.012) * (rng.next() < 0.5 ? -1 : 1),
      seed: rng.next() * Math.PI * 2,
    });
  }
  // Background stars: fixed points of light behind everything.
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: MAP.x + rng.next() * MAP.width,
      y: MAP.y + rng.next() * MAP.height,
      size: rng.next() < 0.85 ? 1 : 2,
      twinkle: rng.next() * Math.PI * 2,
    });
  }
  return { star, planets, station, derelict, hidden, sites, asteroids, stars, centre: CENTRE };
}

/** Every site the chart can show right now: the hidden ones join once revealed. */
export function visibleSites(system) {
  return [...system.sites, ...system.hidden.filter((site) => site.revealed)];
}

/** Move the planets along their orbits and drift the belt. */
export function stepSystem(system, dt) {
  for (const planet of system.planets) {
    planet.angle += planet.angularSpeed * dt;
    planet.x = system.centre.x + Math.cos(planet.angle) * planet.orbit;
    planet.y = system.centre.y + Math.sin(planet.angle) * planet.orbit;
  }
  for (const rock of system.asteroids) {
    rock.angle += rock.drift * dt;
    rock.x = system.centre.x + Math.cos(rock.angle) * rock.orbit;
    rock.y = system.centre.y + Math.sin(rock.angle) * rock.orbit;
  }
}
