// KESTREL REACH — tuning numbers for the survey game.
// One place for every number a designer would tweak: the clock, the fuel
// burn, the scan times, the prices at the station and the size of the Reach.
// Nothing here reads the network or the clock on the wall; the game is
// deterministic from the seed in random.js.
export const VIEW = { width: 896, height: 560 };
export const MAP = { x: 8, y: 8, width: 880, height: 544 };
export const STEP = 1 / 60;

// The mission: survey every primary site before the clock runs out.
export const MISSION_SECONDS = 480;
export const SURVEY_TARGET_COUNT = 6;

// The ship: thrust is an acceleration, drag is light so the ship keeps its
// drift, and turning follows the velocity so the silhouette reads.
export const SHIP = {
  radius: 11,
  thrust: 200,
  maxSpeed: 175,
  drag: 0.25,
  turnRate: 10,
  fuelMax: 100,
  fuelBurnPerSecond: 3.2,
  fuelBurnIdle: 0.05,
  hullMax: 100,
  asteroidDamage: 8,
  collisionCooldown: 1.2,
  scanRange: 96,
  mineRange: 74,
  startX: 448,
  startY: 430,
};

// Scanning: hold near a site and the ring fills; a scan costs a little fuel.
export const SCAN = {
  baseSeconds: 2.6,
  fuelPerSecond: 1.2,
  completeBonus: 40,
};

// Mining: hold near an asteroid and ore trickles into the hold.
export const MINE = {
  orePerSecond: 6,
  cargoMax: 60,
};

// The economy: credits buy fuel, repairs and upgrades at Meridian Station.
export const ECONOMY = {
  startCredits: 60,
  fuelPricePerUnit: 1,
  repairPricePerUnit: 2,
  oreSellPrice: 5,
  iceSellPrice: 9,
  upgradeFuelTank: 120,
  upgradeScanner: 140,
  upgradeHull: 110,
  upgradeEngine: 130,
};

// What a scan can find: each site hides one discovery, named and valued.
export const DISCOVERY_VALUES = {
  common: 40,
  rare: 90,
  relic: 160,
};

export const BEST_KEY = 'kestrel-reach-best';
