// KESTREL REACH — everything the player sees on the chart: the star and
// its glow, the orbits, each world with its own colours and a dark side,
// the station, the derelict, the belt, the skiff with its engine flame,
// the scan ring, the nav line and the little bursts a discovery makes.
// All art is drawn, never loaded: there are no image files in this game.
import { MAP, SHIP, VIEW } from './config.js';
import { visibleSites } from './system.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ring(ctx, x, y, r, stroke, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function planetGradient(ctx, site) {
  const g = ctx.createRadialGradient(
    site.x - site.radius * 0.4, site.y - site.radius * 0.4, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  g.addColorStop(0, site.color);
  g.addColorStop(0.75, site.accent);
  g.addColorStop(1, '#0a0e18');
  return g;
}

function drawAsteroid(ctx, rock, time) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.seed + time * 0.05);
  ctx.beginPath();
  const points = 7;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const r = rock.radius * (0.75 + 0.25 * Math.sin(rock.seed * 7 + i * 2.3));
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = rock.ore > 0 ? '#8a7a5f' : '#5a5560';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  const speed = Math.hypot(ship.vx, ship.vy);
  // A short motion streak, so the drift reads even in a still frame.
  if (speed > 40) {
    for (let i = 1; i <= 3; i += 1) {
      ctx.globalAlpha = 0.28 - i * 0.07;
      circle(ctx, ship.x - (ship.vx / speed) * i * 12, ship.y - (ship.vy / speed) * i * 12, 3.5 - i * 0.7, '#7fd4ff');
    }
    ctx.globalAlpha = 1;
  }
  // A soft glow, so the skiff never hides against a planet.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 26);
  glow.addColorStop(0, 'rgba(127,212,255,0.20)');
  glow.addColorStop(1, 'rgba(127,212,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ship.x - 26, ship.y - 26, 52, 52);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting && ship.fuel > 0) {
    const flicker = 20 + Math.sin(time * 40) * 5 + Math.random() * 4;
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fillStyle = '#ffb347';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(23, 0);
  ctx.lineTo(-14, 11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, -11);
  ctx.closePath();
  ctx.fillStyle = ship.collisionTimer > 0 && Math.floor(time * 12) % 2 === 0 ? '#ff6b5e' : '#f2f5ff';
  ctx.fill();
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#7fd4ff';
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawBackground(system, time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#05070f');
    g.addColorStop(0.55, '#0a1024');
    g.addColorStop(1, '#070a16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Two soft nebulae, drawn not loaded.
    for (const [nx, ny, nr, color] of [
      [180, 140, 220, 'rgba(90,60,160,0.10)'],
      [780, 470, 240, 'rgba(40,110,140,0.10)'],
      [620, 90, 170, 'rgba(160,70,90,0.07)'],
    ]) {
      const neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      neb.addColorStop(0, color);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    for (const star of system.stars) {
      const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.3 + star.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe8ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(system, time) {
    const s = system.star;
    const pulse = 1 + Math.sin(time * 0.8) * 0.03;
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius * 3.2 * pulse);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(0.4, 'rgba(255,170,60,0.16)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(s.x - s.radius * 3.2, s.y - s.radius * 3.2, s.radius * 6.4, s.radius * 6.4);
    circle(ctx, s.x, s.y, s.radius * pulse, '#ffd678');
    circle(ctx, s.x, s.y, s.radius * 0.7 * pulse, '#fff3c4');
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KESTREL', s.x, s.y + s.radius + 16);
  }

  function drawSite(ctx, site, time, isTarget, centre) {
    if (site.kind === 'planet') {
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, site.orbit, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(140,170,220,0.13)';
      ctx.lineWidth = 1;
      ctx.stroke();
      circle(ctx, site.x, site.y, site.radius, planetGradient(ctx, site));
      if (site.id === 'pell') {
        ctx.save();
        ctx.translate(site.x, site.y);
        ctx.rotate(-0.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.32, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(220,200,255,0.55)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
      // Night side: a soft dark cap on the far side from the star.
      ctx.save();
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
      ctx.clip();
      const shade = ctx.createLinearGradient(site.x - site.radius, site.y, site.x + site.radius, site.y);
      shade.addColorStop(0, 'rgba(4,6,12,0)');
      shade.addColorStop(1, 'rgba(4,6,12,0.55)');
      ctx.fillStyle = shade;
      ctx.fillRect(site.x - site.radius, site.y - site.radius, site.radius * 2, site.radius * 2);
      ctx.restore();
    } else if (site.kind === 'station') {
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(time * 0.25);
      ctx.strokeStyle = '#ffd27f';
      ctx.lineWidth = 2;
      ctx.strokeRect(-14, -5, 28, 10);
      ctx.beginPath();
      ctx.moveTo(-14, 0); ctx.lineTo(-20, -8); ctx.moveTo(-14, 0); ctx.lineTo(-20, 8);
      ctx.moveTo(14, 0); ctx.lineTo(20, -8); ctx.moveTo(14, 0); ctx.lineTo(20, 8);
      ctx.stroke();
      ctx.restore();
      circle(ctx, site.x, site.y, 4, '#ffe9b8');
    } else if (site.kind === 'derelict') {
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(0.5);
      ctx.strokeStyle = '#9fb8a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(-6, -6); ctx.lineTo(2, 6); ctx.moveTo(6, -5); ctx.lineTo(-2, 7);
      ctx.stroke();
      ctx.restore();
    } else {
      // Anomaly: a pulsing diamond that asks to be scanned.
      const pulse = 1 + Math.sin(time * 3) * 0.18;
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = site.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-8 * pulse, -8 * pulse, 16 * pulse, 16 * pulse);
      ctx.restore();
      circle(ctx, site.x, site.y, 3, site.color);
    }
    // Scanned: a small charted tick. Unscanned: a faint halo.
    if (site.scanned) {
      ctx.fillStyle = '#7fe8a8';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓', site.x, site.y - site.radius - 8);
    } else if (site.kind !== 'station') {
      ring(ctx, site.x, site.y, site.radius + 7 + Math.sin(time * 2) * 2, 'rgba(127,212,255,0.35)', 1);
    }
    ctx.fillStyle = 'rgba(230,238,255,0.92)';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    // The station's name sits above it, so it never collides with a
    // passing world's label.
    const labelY = site.kind === 'station'
      ? site.y - site.radius - 8
      : Math.min(site.y + site.radius + 16, MAP.y + MAP.height - 4);
    ctx.fillText(site.name.toUpperCase(), site.x, labelY);
    if (isTarget) {
      ring(ctx, site.x, site.y, site.radius + 12, '#ffd27f', 2);
    }
  }

  function draw(state, screen, time) {
    const { system, ship, scanState, navTarget, particles } = state;
    drawBackground(system, time);
    // Chart frame.
    ctx.strokeStyle = 'rgba(127,212,255,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(MAP.x - 0.5, MAP.y - 0.5, MAP.width + 1, MAP.height + 1);
    drawStar(system, time);
    for (const site of visibleSites(system)) {
      drawSite(ctx, site, time, navTarget !== null && navTarget.id === site.id, system.centre);
    }
    for (const rock of system.asteroids) drawAsteroid(ctx, rock, time);
    // Nav line: a dashed thread from the skiff to its target.
    if (navTarget !== null) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,210,127,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(navTarget.x, navTarget.y);
      ctx.stroke();
      ctx.restore();
      const d = Math.hypot(navTarget.x - ship.x, navTarget.y - ship.y);
      ctx.fillStyle = 'rgba(255,210,127,0.95)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(d)} km`, (ship.x + navTarget.x) / 2 + 8, (ship.y + navTarget.y) / 2 - 6);
    }
    // Scan ring: a closing arc around the site being scanned.
    if (scanState.target !== null) {
      const t = scanState.target;
      ring(ctx, t.x, t.y, t.radius + 16, 'rgba(127,232,168,0.35)', 3);
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius + 16, -Math.PI / 2, -Math.PI / 2 + scanState.progress * Math.PI * 2);
      ctx.strokeStyle = '#7fe8a8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#7fe8a8';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${Math.floor(scanState.progress * 100)}%`, t.x, t.y - t.radius - 22);
    }
    if (scanState.mining !== null) {
      const rock = scanState.mining;
      ring(ctx, rock.x, rock.y, rock.radius + 10, 'rgba(255,210,127,0.4)', 2);
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.radius + 10, -Math.PI / 2, -Math.PI / 2 + scanState.mineProgress * Math.PI * 2);
      ctx.strokeStyle = '#ffd27f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawShip(ctx, ship, time);
    // Discovery bursts.
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      circle(ctx, p.x, p.y, p.size * (1 + p.age * 2), p.color);
    }
    ctx.globalAlpha = 1;
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state);
  }

  function dim() {
    ctx.fillStyle = 'rgba(4,6,14,0.6)';
    ctx.fillRect(MAP.x, MAP.y, MAP.width, MAP.height);
  }

  function drawTitle(state) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27f';
    ctx.font = 'bold 44px ui-monospace, monospace';
    ctx.fillText('KESTREL REACH', MAP.x + MAP.width / 2, MAP.y + 190);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText('A survey of the far belt — chart every world before the clock runs out.', MAP.x + MAP.width / 2, MAP.y + 226);
    ctx.fillStyle = '#9fb8d8';
    ctx.font = '14px ui-monospace, monospace';
    ctx.fillText('WASD / arrows — thrust      SPACE — scan / mine      E — dock at Meridian Station', MAP.x + MAP.width / 2, MAP.y + 268);
    ctx.fillText('Click a world to set it as your nav target. Fuel burns when you thrust — spend it like it matters.', MAP.x + MAP.width / 2, MAP.y + 292);
    ctx.fillStyle = '#7fd4ff';
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', MAP.x + MAP.width / 2, MAP.y + 350);
    if (state.best > 0) {
      ctx.fillStyle = '#7fe8a8';
      ctx.font = '14px ui-monospace, monospace';
      ctx.fillText(`Best survey: ${state.best} points`, MAP.x + MAP.width / 2, MAP.y + 386);
    }
  }

  function drawPaused() {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dfe8ff';
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillText('PAUSED', MAP.x + MAP.width / 2, MAP.y + MAP.height / 2 - 10);
    ctx.fillStyle = '#9fb8d8';
    ctx.font = '15px ui-monospace, monospace';
    ctx.fillText('Press P to keep flying.', MAP.x + MAP.width / 2, MAP.y + MAP.height / 2 + 24);
  }

  function drawOver(state) {
    dim();
    ctx.textAlign = 'center';
    const won = state.result === 'win';
    ctx.fillStyle = won ? '#7fe8a8' : '#ff8a7a';
    ctx.font = 'bold 40px ui-monospace, monospace';
    ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION FAILED', MAP.x + MAP.width / 2, MAP.y + 170);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText(state.resultText, MAP.x + MAP.width / 2, MAP.y + 208);
    ctx.fillStyle = '#ffd27f';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillText(`Score ${state.score}  ·  Survey ${state.survey.done}/${state.survey.total}  ·  Credits ${Math.floor(state.economy.credits)}`, MAP.x + MAP.width / 2, MAP.y + 252);
    if (state.best > 0) {
      ctx.fillStyle = '#7fe8a8';
      ctx.font = '14px ui-monospace, monospace';
      ctx.fillText(`Best survey: ${state.best} points`, MAP.x + MAP.width / 2, MAP.y + 284);
    }
    ctx.fillStyle = '#7fd4ff';
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText('PRESS ENTER TO FLY AGAIN', MAP.x + MAP.width / 2, MAP.y + 330);
  }

  return { draw, SHIP };
}
