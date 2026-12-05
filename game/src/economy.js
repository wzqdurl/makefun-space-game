// KESTREL REACH — the economy: credits, cargo and the station's shop.
// Ore sells by the unit; ice (from Vela and Brine) sells for more. Fuel,
// repairs and four upgrades are bought at Meridian Station, and only there
// — so every run out into the dark is a decision about what to carry back.
import { ECONOMY, SHIP } from './config.js';

export function createEconomy() {
  return {
    credits: ECONOMY.startCredits,
    cargo: 0,
    cargoMax: 60,
    clock: 0,
    upgrades: { tank: 0, scanner: 0, hull: 0, engine: 0 },
    fuelMax: SHIP.fuelMax,
  };
}

export function nearStation(system, x, y) {
  const s = system.station;
  return Math.hypot(s.x - x, s.y - y) < s.radius + 56;
}

export function sellCargo(economy, system) {
  // Cargo is ore by the unit; ice worlds pay a premium, so a hold of ice
  // is worth more than a hold of rock. The mix is tracked by where the
  // cargo came from: ore from rocks, ice from Vela and Brine scans.
  const ice = economy.iceCargo || 0;
  const ore = economy.cargo - ice;
  const gained = ore * ECONOMY.oreSellPrice + ice * ECONOMY.iceSellPrice;
  economy.credits += gained;
  economy.cargo = 0;
  economy.iceCargo = 0;
  return gained;
}

export function buyFuel(economy, ship) {
  const missing = Math.floor(economy.fuelMax - ship.fuel);
  const afford = Math.floor(economy.credits / ECONOMY.fuelPricePerUnit);
  const amount = Math.min(missing, afford);
  if (amount <= 0) return 0;
  ship.fuel += amount;
  economy.credits -= amount * ECONOMY.fuelPricePerUnit;
  return amount;
}

export function buyRepair(economy, ship) {
  const missing = Math.floor(ship.hullMax - ship.hull);
  const afford = Math.floor(economy.credits / ECONOMY.repairPricePerUnit);
  const amount = Math.min(missing, afford);
  if (amount <= 0) return 0;
  ship.hull += amount;
  economy.credits -= amount * ECONOMY.repairPricePerUnit;
  return amount;
}

export const UPGRADES = [
  { key: 'tank', name: 'Extended tanks', cost: ECONOMY.upgradeFuelTank,
    text: '+40 max fuel', apply(economy) { economy.fuelMax += 40; } },
  { key: 'scanner', name: 'Wide-band scanner', cost: ECONOMY.upgradeScanner,
    text: 'scans 40% faster', apply() {} },
  { key: 'hull', name: 'Ablative plating', cost: ECONOMY.upgradeHull,
    text: '+30 max hull, patched now', apply(economy, ship) { ship.hullMax += 30; ship.hull = Math.min(ship.hullMax, ship.hull + 30); } },
  { key: 'engine', name: 'Efficient burn', cost: ECONOMY.upgradeEngine,
    text: 'thrust burns 30% less fuel', apply() {} },
];

export function buyUpgrade(economy, ship, key) {
  const def = UPGRADES.find((u) => u.key === key);
  if (!def || economy.upgrades[key] >= 1 || economy.credits < def.cost) return false;
  economy.credits -= def.cost;
  economy.upgrades[key] = 1;
  def.apply(economy, ship);
  return true;
}

/** Scanner speed multiplier from upgrades. */
export function scanSpeed(economy) {
  return economy.upgrades.scanner ? 1.4 : 1;
}

/** Fuel burn multiplier from upgrades. */
export function burnMultiplier(economy) {
  return economy.upgrades.engine ? 0.7 : 1;
}
