// KESTREL REACH — the DOM half of the interface: the gauges across the
// top (fuel, hull, credits, cargo, clock), the survey chart down the
// right (every site, charted or not, with its distance), the discovery
// log under it, and the dock panel with the station's shop. The canvas
// draws the world; this file writes the numbers the player steers by.
import { UPGRADES, buyFuel, buyRepair, buyUpgrade, nearStation, sellCargo } from './economy.js';
import { surveyCount } from './scan.js';
import { visibleSites } from './system.js';

function fmtClock(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
}

function bar(el, value, max) {
  el.style.width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
}

export function createHud(document, callbacks) {
  const el = (id) => document.getElementById(id);
  const fuelBar = el('fuel-bar');
  const fuelText = el('fuel-text');
  const hullBar = el('hull-bar');
  const hullText = el('hull-text');
  const creditsEl = el('credits');
  const cargoEl = el('cargo');
  const clockEl = el('clock');
  const surveyEl = el('survey');
  const scoreEl = el('score');
  const chartEl = el('chart');
  const logEl = el('log');
  const dockEl = el('dock');
  const dockTitle = el('dock-title');
  const dockBody = el('dock-body');
  const scanButton = el('scan-btn');
  const dockButton = el('dock-btn');
  const muteButton = el('mute-btn');

  scanButton.addEventListener('click', () => callbacks.onScanButton());
  dockButton.addEventListener('click', () => callbacks.onDockButton());
  muteButton.addEventListener('click', () => callbacks.onMuteButton());

  let lastLogLength = 0;
  let dockOpen = false;
  let dockSignature = '';

  function renderChart(state) {
    const rows = visibleSites(state.system).map((site) => {
      const d = Math.round(Math.hypot(site.x - state.ship.x, site.y - state.ship.y));
      const mark = site.scanned ? '✓' : '○';
      const cls = site.scanned ? 'done' : (site.kind === 'station' ? 'station' : '');
      return `<div class="chart-row ${cls}"><span class="mark">${mark}</span><span class="name">${site.name}</span><span class="dist">${d} km</span></div>`;
    }).join('');
    chartEl.innerHTML = rows;
  }

  function renderLog(state) {
    if (state.log.length === lastLogLength) return;
    lastLogLength = state.log.length;
    logEl.innerHTML = state.log.slice(-8).reverse().map((entry) => {
      const mins = Math.floor(entry.time / 60);
      const secs = String(Math.floor(entry.time % 60)).padStart(2, '0');
      const value = entry.value > 0 ? `<span class="log-value">+${entry.value} cr</span>` : '';
      return `<div class="log-entry ${entry.kind}"><div class="log-head"><span class="log-time">${mins}:${secs}</span><span class="log-title">${entry.title}</span>${value}</div><div class="log-text">${entry.text}</div></div>`;
    }).join('');
  }

  function renderDock(state) {
    const atStation = nearStation(state.system, state.ship.x, state.ship.y);
    if (!atStation) {
      dockOpen = false;
      dockSignature = '';
      dockEl.classList.add('hidden');
      return;
    }
    dockEl.classList.remove('hidden');
    if (!dockOpen) {
      dockOpen = true;
      dockSignature = '';
      dockTitle.textContent = 'MERIDIAN STATION — DOCKED';
    }
    // Rebuild the shop only when its numbers change, so the buttons under
    // the mouse are never swapped out mid-click.
    const signature = [state.economy.credits, state.economy.cargo, Math.floor(state.ship.fuel), Math.floor(state.ship.hull), JSON.stringify(state.economy.upgrades)].join('|');
    if (signature === dockSignature) return;
    dockSignature = signature;
    const gained = state.economy.cargo > 0 ? state.economy.cargo : 0;
    const upgrades = UPGRADES.map((u) => {
      const owned = state.economy.upgrades[u.key] === 1;
      const afford = state.economy.credits >= u.cost;
      return `<button class="shop-btn" data-upgrade="${u.key}" ${owned || !afford ? 'disabled' : ''}>${owned ? '✓ ' : ''}${u.name} — ${u.cost} cr · ${u.text}</button>`;
    }).join('');
    dockBody.innerHTML = `
      <div class="shop-row"><span>Hold: ${state.economy.cargo} units ${gained > 0 ? `(sell for credits)` : '(empty)'}</span><button class="shop-btn" id="sell-btn" ${gained > 0 ? '' : 'disabled'}>Sell cargo</button></div>
      <div class="shop-row"><span>Fuel ${Math.floor(state.ship.fuel)} / ${state.economy.fuelMax}</span><button class="shop-btn" id="fuel-btn">Refuel — 1 cr/unit</button></div>
      <div class="shop-row"><span>Hull ${Math.floor(state.ship.hull)} / ${state.ship.hullMax}</span><button class="shop-btn" id="repair-btn">Repair — 2 cr/unit</button></div>
      <div class="shop-upgrades">${upgrades}</div>`;
    const sellBtn = document.getElementById('sell-btn');
    if (sellBtn) sellBtn.addEventListener('click', () => callbacks.onSell());
    const fuelBtn = document.getElementById('fuel-btn');
    if (fuelBtn) fuelBtn.addEventListener('click', () => callbacks.onBuyFuel());
    const repairBtn = document.getElementById('repair-btn');
    if (repairBtn) repairBtn.addEventListener('click', () => callbacks.onBuyRepair());
    for (const btn of dockBody.querySelectorAll('[data-upgrade]')) {
      btn.addEventListener('click', () => callbacks.onBuyUpgrade(btn.getAttribute('data-upgrade')));
    }
  }

  return {
    render(state) {
      bar(fuelBar, state.ship.fuel, state.economy.fuelMax);
      fuelText.textContent = `${Math.floor(state.ship.fuel)} / ${state.economy.fuelMax}`;
      fuelBar.classList.toggle('low', state.ship.fuel < 25);
      bar(hullBar, state.ship.hull, state.ship.hullMax);
      hullText.textContent = `${Math.floor(state.ship.hull)} / ${state.ship.hullMax}`;
      hullBar.classList.toggle('low', state.ship.hull < 30);
      creditsEl.textContent = `${Math.floor(state.economy.credits)} cr`;
      cargoEl.textContent = `${state.economy.cargo} / ${state.economy.cargoMax}`;
      clockEl.textContent = fmtClock(state.timeLeft);
      clockEl.classList.toggle('low', state.timeLeft < 60);
      const survey = surveyCount(state.system);
      surveyEl.textContent = `${survey.done} / ${survey.total}`;
      scoreEl.textContent = `${state.score}`;
      scanButton.disabled = state.screen !== 'play';
      dockButton.disabled = state.screen !== 'play' || !nearStation(state.system, state.ship.x, state.ship.y);
      muteButton.textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';
      renderChart(state);
      renderLog(state);
      renderDock(state);
    },
    resetLog() { lastLogLength = 0; logEl.innerHTML = ''; },
  };
}

export { buyFuel, buyRepair, buyUpgrade, sellCargo };
