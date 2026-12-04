// The renderer: everything the player sees, painted on one canvas. The camera
// follows the ship across the star map; the HUD, the discovery log and the
// minimap are drawn in screen space, big and high-contrast so they still read
// when the screenshot is shrunk to a thumbnail.
import { COLORS, SCAN_RANGE_EXTRA, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function hashName(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawStars(ctx, stars, cam, parallax, time) {
  for (const layer of stars) {
    for (const star of layer) {
      const x = star.x * parallax - cam.x * parallax;
      const y = star.y * parallax - cam.y * parallax;
      if (x < -4 || x > ctx.canvas.width + 4 || y < -4 || y > ctx.canvas.height + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 2 + star.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, star.size, star.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, nebula, cam) {
  const x = nebula.x - cam.x;
  const y = nebula.y - cam.y;
  if (x < -nebula.radius || x > ctx.canvas.width + nebula.radius) return;
  if (y < -nebula.radius || y > ctx.canvas.height + nebula.radius) return;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius);
  grad.addColorStop(0, nebula.color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, nebula.radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawCraters(ctx, site, hash) {
  const count = 4 + (hash % 3);
  for (let i = 0; i < count; i += 1) {
    const a = ((hash >> (i * 5)) % 360) * (Math.PI / 180);
    const r = site.radius * (0.25 + ((hash >> (i * 3)) % 40) / 100);
    const cx = site.x + Math.cos(a) * r;
    const cy = site.y + Math.sin(a) * r;
    const cr = site.radius * (0.10 + ((hash >> (i * 2)) % 8) / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, TAU);
    ctx.fill();
  }
}

function drawPlanet(ctx, site, time) {
  const [base, dark, light] = site.colors;
  const x = site.x;
  const y = site.y;
  const r = site.radius;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.9);
  glow.addColorStop(0, base + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, TAU);
  ctx.fill();

  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, light);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();

  if (site.kind === 'Moon' || site.kind === 'Homeworld') drawCraters(ctx, site, hashName(site.id));
  if (site.kind === 'Ocean World') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y + i * r * 0.35, r * 0.9, r * 0.16, 0, 0, TAU);
      ctx.stroke();
    }
  }
  if (site.kind === 'Asteroid Field') {
    ctx.fillStyle = '#c9a13b';
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU + 0.4;
      const rr = r + 26 + (i % 3) * 14;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 7 + (i % 3) * 3, 0, TAU);
      ctx.fill();
    }
  }
  if (site.kind === 'Anomaly') {
    ctx.strokeStyle = 'rgba(231,198,255,0.85)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const rr = r * (0.45 + i * 0.22);
      const start = time * (0.6 + i * 0.2) + i * 2.1;
      ctx.beginPath();
      ctx.arc(x, y, rr, start, start + Math.PI * 1.3);
      ctx.stroke();
    }
  }

  // Ring for the depot and the derelict: they are stations, not planets.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, TAU);
  ctx.stroke();
}

function drawStation(ctx, site, time) {
  const x = site.x;
  const y = site.y;
  const r = site.radius;
  ctx.fillStyle = 'rgba(255,179,71,0.18)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = site.colors[1];
  ctx.fillRect(x - r * 0.9, y - 10, r * 1.8, 20);
  ctx.fillStyle = site.colors[0];
  ctx.fillRect(x - r * 0.45, y - r * 0.7, r * 0.9, r * 1.4);
  ctx.fillStyle = '#1a2b45';
  ctx.fillRect(x - r * 0.3, y - r * 0.45, r * 0.6, r * 0.9);
  const blink = Math.sin(time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5d5d' : '#7a1a1a';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.7, 5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.depot ? 'FUEL' : 'DERELICT', x, y + r * 0.95);
}

function drawSiteLabel(ctx, site) {
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.charted ? '#7dff9b' : '#ffffff';
  ctx.fillText(site.name, site.x, site.y - site.radius - 46);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe6ff';
  const tag = site.charted ? `CHARTED - ${site.kind}` : site.kind;
  ctx.fillText(tag, site.x, site.y - site.radius - 28);
  if (site.charted) {
    // A small check mark drawn with two strokes, next to the label.
    const cx = site.x + site.radius + 16;
    const cy = site.y - site.radius + 4;
    ctx.strokeStyle = '#7dff9b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx - 1, cy + 5);
    ctx.lineTo(cx + 7, cy - 6);
    ctx.stroke();
  }
}

function drawScanRing(ctx, site, ship, time) {
  const d = Math.hypot(ship.x - site.x, ship.y - site.y);
  const ringR = site.radius + SCAN_RANGE_EXTRA;
  if (site.charted || d > ringR + 160) return;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = d < ringR ? '#ffd23f' : 'rgba(255,210,63,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(site.x, site.y, ringR, 0, TAU);
  ctx.stroke();
  ctx.restore();
  if (site.scan > 0) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 16, -Math.PI / 2, -Math.PI / 2 + site.scan * TAU);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.round(site.scan * 100)}%`, site.x, site.y + site.radius + 34);
  } else if (d < ringR) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 5);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD SPACE TO SCAN', site.x, site.y + site.radius + 34);
    ctx.globalAlpha = 1;
  }
  if (site.scanFlash > 0) {
    ctx.globalAlpha = Math.min(1, site.scanFlash);
    ctx.strokeStyle = '#7dff9b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 22, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(time * 2 + pickup.phase) * 4;
  const y = pickup.y + bob;
  if (pickup.kind === 'helium') {
    ctx.fillStyle = 'rgba(56,225,198,0.25)';
    ctx.beginPath();
    ctx.arc(pickup.x, y, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#38e1c6';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('He-3', pickup.x, y + 5);
  } else {
    ctx.fillStyle = 'rgba(255,179,71,0.25)';
    ctx.beginPath();
    ctx.arc(pickup.x, y, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(pickup.x - 9, y - 12, 18, 24);
    ctx.fillStyle = '#7a3c00';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', pickup.x, y + 4);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 6;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(0.5, '#ff7b2f');
    grad.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - flick - 14, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f4f7ff';
  ctx.strokeStyle = '#0a1030';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38e1c6';
  ctx.beginPath();
  ctx.arc(6, 0, 5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-14, -4, 5, 8);
  ctx.restore();
}

function drawNavArrow(ctx, state, cam, width) {
  const target = state.sites.find((s) => !s.charted);
  if (!target || state.over) return;
  const ship = state.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 320) return;
  const angle = Math.atan2(dy, dx);
  const ax = ship.x - cam.x + Math.cos(angle) * 74;
  const ay = ship.y - cam.y + Math.sin(angle) * 74;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${target.name}  ${Math.round(dist)}m`, ax, ay - 18);
}

function drawHud(ctx, state, width) {
  const barH = 62;
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, width, barH);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, barH);
  ctx.lineTo(width, barH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let x = 18;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FUEL', x, 16);
  ctx.fillStyle = '#12304d';
  roundRect(ctx, x, 26, 170, 20, 5);
  ctx.fill();
  const fuelW = 170 * Math.max(0, state.fuel / 100);
  ctx.fillStyle = state.fuel <= 25 ? COLORS.danger : COLORS.accent2;
  if (fuelW > 0) {
    roundRect(ctx, x, 26, fuelW, 20, 5);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${Math.ceil(state.fuel)}`, x + 180, 36);
  x += 240;

  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('HELIUM-3', x, 16);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${state.helium}`, x, 40);
  x += 130;

  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('RELICS', x, 16);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${state.relics} / 3`, x, 40);
  x += 110;

  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SITES CHARTED', x, 16);
  ctx.fillStyle = state.chartedCount === state.sites.length ? COLORS.ok : COLORS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${state.chartedCount} / ${state.sites.length}`, x, 40);
  x += 130;

  const mm = String(Math.floor(Math.max(0, state.timeLeft) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.max(0, state.timeLeft) % 60)).padStart(2, '0');
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = state.timeLeft <= 60 ? COLORS.danger : COLORS.hudDim;
  ctx.fillText('TIME LEFT', x, 16);
  ctx.fillStyle = state.timeLeft <= 60 ? COLORS.danger : COLORS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${mm}:${ss}`, x, 40);
  x += 120;

  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', x, 16);
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${state.score}`, x, 40);
}

function drawLog(ctx, state, width, height) {
  const lines = state.log.slice(-6);
  const lineH = 20;
  const pad = 12;
  const w = 600;
  const h = pad * 2 + lines.length * lineH;
  const x = 14;
  const y = height - h - 14;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', x + pad, y + 8);
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillStyle = COLORS.hudText;
  lines.forEach((line, i) => {
    ctx.fillText(line.slice(0, 68), x + pad, y + 28 + i * lineH);
  });
}

function drawMinimap(ctx, state, width) {
  const mw = 210;
  const mh = 150;
  const x = width - mw - 14;
  const y = 76;
  panel(ctx, x, y, mw, mh);
  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, mw, mh);
  ctx.clip();
  for (const site of state.sites) {
    ctx.fillStyle = site.charted ? '#7dff9b' : site.colors[0];
    ctx.beginPath();
    ctx.arc(x + site.x * sx, y + site.y * sy, site.charted ? 4 : 5.5, 0, TAU);
    ctx.fill();
    if (!site.charted) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x + site.x * sx, y + site.y * sy, 8, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffd23f';
  ctx.save();
  ctx.translate(x + state.ship.x * sx, y + state.ship.y * sy);
  ctx.rotate(state.ship.angle);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4.5);
  ctx.lineTo(-5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const vw = (ctx.canvas.width / WORLD_WIDTH) * mw;
  const vh = (ctx.canvas.height / WORLD_HEIGHT) * mh;
  const vx = Math.max(x, Math.min(x + mw - vw, x + (state.ship.x - ctx.canvas.width / 2) * sx));
  const vy = Math.max(y, Math.min(y + mh - vh, y + (state.ship.y - ctx.canvas.height / 2) * sy));
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeRect(vx, vy, Math.min(vw, mw), Math.min(vh, mh));
  ctx.restore();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP - VEYRA REACH', x, y + mh + 16);
}

function drawHints(ctx, state, width, height, muted) {
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(207,230,255,0.85)';
  ctx.fillText('WASD thrust  |  SPACE scan  |  E sample  |  P pause  |  R restart  |  M sound ' + (muted ? 'OFF' : 'ON'), width - 16, height - 16);
}

function drawFlash(ctx, state, width) {
  if (state.messageTime <= 0 || !state.message) return;
  ctx.globalAlpha = Math.min(1, state.messageTime);
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 5;
  ctx.strokeText(state.message, width / 2, 108);
  ctx.fillText(state.message, width / 2, 108);
  ctx.globalAlpha = 1;
}

function drawScreenOverlay(ctx, width, height, title, lines, accent, big) {
  ctx.fillStyle = 'rgba(2, 6, 20, 0.86)';
  ctx.fillRect(0, 0, width, height);
  const pw = 640;
  const ph = 110 + lines.length * 30 + (big ? 60 : 0);
  const px = (width - pw) / 2;
  const py = (height - ph) / 2;
  panel(ctx, px, py, pw, ph);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(title, width / 2, py + 62);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, py + 104 + i * 30);
  });
  if (big) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(big, width / 2, py + 104 + lines.length * 30 + 52);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function cameraFor(state) {
    const w = canvas.width;
    const h = canvas.height;
    let x = state.ship.x - w / 2;
    let y = state.ship.y - h / 2;
    x = Math.max(-80, Math.min(WORLD_WIDTH - w + 80, x));
    y = Math.max(-80, Math.min(WORLD_HEIGHT - h + 80, y));
    if (WORLD_WIDTH < w) x = (WORLD_WIDTH - w) / 2;
    if (WORLD_HEIGHT < h) y = (WORLD_HEIGHT - h) / 2;
    return { x, y };
  }

  function draw(state, screen, best, time, muted, grade) {
    const width = canvas.width;
    const height = canvas.height;
    const cam = cameraFor(state);
    // On the title screen the overlay panel sits in the middle, so slide the
    // camera left and down and let the ship and Veyra Prime show beside it.
    if (screen === SCREEN_TITLE) { cam.x -= 420; cam.y -= 160; }
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, COLORS.spaceTop);
    bg.addColorStop(1, COLORS.spaceBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    for (const nebula of state.nebulae) drawNebula(ctx, nebula, cam);
    drawStars(ctx, state.stars, cam, 1, time);
    for (const pickup of state.pickups) {
      if (!pickup.taken) drawPickup(ctx, pickup, time);
    }
    for (const site of state.sites) {
      if (site.kind === 'Fuel Depot' || site.kind === 'Derelict Station') drawStation(ctx, site, time);
      else drawPlanet(ctx, site, time);
      drawScanRing(ctx, site, state.ship, time);
      drawSiteLabel(ctx, site);
    }
    drawShip(ctx, state.ship, time);
    ctx.restore();

    drawNavArrow(ctx, state, cam, width);
    drawHud(ctx, state, width);
    drawLog(ctx, state, width, height);
    drawMinimap(ctx, state, width);
    drawHints(ctx, state, width, height, muted);
    drawFlash(ctx, state, width);

    if (screen === SCREEN_TITLE) {
      drawScreenOverlay(ctx, width, height, 'STARFALL SURVEY', [
        'Chart all 7 sites of the Veyra Reach before the 4:30 clock runs out.',
        'Thrust with WASD or arrows. Hold SPACE (or the mouse) near a site to scan it.',
        'Press E near a charted site to take a sample. Helium-3 clouds and fuel',
        'canisters are free for the taking. Dock at Waystation K-9 to refill fuel.',
        'Out of fuel and adrift means STRANDED. The clock means everything.',
        '',
        'Press ENTER or click to launch the survey.',
      ], COLORS.accent, null);
    } else if (screen === SCREEN_PAUSED) {
      drawScreenOverlay(ctx, width, height, 'PAUSED', [
        'The survey waits. Press P or ENTER to keep flying.',
      ], COLORS.hudText, null);
    } else if (screen === SCREEN_OVER) {
      if (state.won) {
        drawScreenOverlay(ctx, width, height, 'SURVEY COMPLETE', [
          `All 7 sites charted.  Helium-3: ${state.helium}   Relics: ${state.relics} / 3`,
          `Fuel left: ${Math.ceil(state.fuel)}   Time left: ${Math.max(0, Math.round(state.timeLeft))}s`,
          `Final score: ${state.score}    Best: ${Math.max(best, state.score)}`,
          'Press R to survey the Reach again.',
        ], COLORS.ok, 'GRADE ' + grade);
      } else if (state.stranded) {
        drawScreenOverlay(ctx, width, height, 'STRANDED', [
          `Tanks dry, drifting dead in space. ${state.chartedCount} of 7 sites charted.`,
          `Helium-3: ${state.helium}   Relics: ${state.relics} / 3   Score: ${state.score}`,
          'Watch the fuel gauge. Dock at Waystation K-9 or grab a canister.',
          'Press R to launch again.',
        ], COLORS.danger, null);
      } else {
        drawScreenOverlay(ctx, width, height, 'TIME UP', [
          `The mission clock hit zero. ${state.chartedCount} of 7 sites charted.`,
          `Helium-3: ${state.helium}   Relics: ${state.relics} / 3   Score: ${state.score}`,
          'Plan a tighter route next time. The Reef and the Anomaly pay best.',
          'Press R to launch again.',
        ], COLORS.danger, null);
      }
    }
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
