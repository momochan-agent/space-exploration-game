// STARLIGHT SURVEY — render.js
// All canvas drawing: starfield, nebulae, planets, station, asteroids, canisters,
// the survey ship, scan effects and the minimap. The HUD text lives in the DOM.

import { WORLD_W, WORLD_H, STATION } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 800;

function drawBackground(ctx, cam, world, t) {
  // Deep space gradient.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#070d24');
  g.addColorStop(0.55, '#050914');
  g.addColorStop(1, '#03040c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebulae (far parallax).
  for (const n of world.nebulae) {
    const sx = n.x - cam.x * 0.25;
    const sy = n.y - cam.y * 0.25;
    if (sx < -n.r || sx > VIEW_W + n.r || sy < -n.r || sy > VIEW_H + n.r) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, `rgba(${n.color}, 0.16)`);
    rg.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }

  // Stars, three parallax layers with a gentle twinkle.
  for (const s of world.stars) {
    const par = 0.3 + s.layer * 0.25;
    const sx = s.x - cam.x * par;
    const sy = s.y - cam.y * par;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.6 + s.tw);
    ctx.globalAlpha = tw * (0.5 + s.layer * 0.25);
    ctx.fillStyle = s.warm ? '#ffe6c0' : '#dfeaff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, cam, t) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -p.radius - 160 || sx > VIEW_W + p.radius + 160 || sy < -p.radius - 160 || sy > VIEW_H + p.radius + 160) return;

  // Orbit ring.
  ctx.strokeStyle = 'rgba(140, 180, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 34, 0, Math.PI * 2);
  ctx.stroke();

  // Planet body: radial shading + surface bands.
  const g = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.4, p.radius * 0.1, sx, sy, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(0.75, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface bands.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = p.dark;
  for (let i = 0; i < 3; i++) {
    const by = sy - p.radius * 0.55 + i * p.radius * 0.55 + Math.sin(t * 0.3 + i) * 3;
    ctx.beginPath();
    ctx.ellipse(sx, by, p.radius * 1.05, p.radius * 0.16, 0.08 * (i - 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(sx - p.radius * 0.3, sy - p.radius * 0.62, p.radius * 0.34, p.radius * 0.1, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ring for the ice world, survey marker for surveyed planets.
  if (p.id === 'boreas') {
    ctx.strokeStyle = 'rgba(210, 235, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.45, p.radius * 0.32, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.surveyed) {
    ctx.strokeStyle = '#5ed68a';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#5ed68a';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', sx, sy - p.radius - 46);
  }

  // Name + kind label.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p.name, sx, sy + p.radius + 26);
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#9fc4e8';
  ctx.fillText(`${p.kind} · ${p.resourceName}`, sx, sy + p.radius + 43);
}

function drawStation(ctx, cam, t) {
  const sx = STATION.x - cam.x;
  const sy = STATION.y - cam.y;
  if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) return;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2);

  // Docking ring.
  ctx.strokeStyle = `rgba(255, 220, 130, ${0.35 + pulse * 0.3})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(sx, sy, STATION.radius + 52, t * 0.15, t * 0.15 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Station: central hub + rotating arms.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.25);
  ctx.fillStyle = '#c8d6ea';
  ctx.fillRect(-58, -7, 116, 14);
  ctx.fillStyle = '#8fa8cc';
  ctx.fillRect(-58, -7, 18, 14);
  ctx.fillRect(40, -7, 18, 14);
  ctx.restore();
  ctx.fillStyle = '#e8f0ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f7fe0';
  ctx.beginPath();
  ctx.arc(sx, sy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('SOL GATE', sx, sy + STATION.radius + 26);
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#9fc4e8';
  ctx.fillText('HOME BASE · REFUEL', sx, sy + STATION.radius + 43);
}

function drawAsteroid(ctx, a, cam) {
  const sx = a.x - cam.x;
  const sy = a.y - cam.y;
  if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#7a7468';
  ctx.strokeStyle = '#4c463c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * a.r * v.d;
    const py = Math.sin(v.a) * a.r * v.d;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9a927f';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCanister(ctx, c, cam, t) {
  if (c.taken) return;
  const sx = c.x - cam.x;
  const sy = c.y - cam.y + Math.sin(t * 2 + c.bob) * 4;
  if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) return;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3 + c.bob);
  ctx.strokeStyle = `rgba(255, 200, 90, ${0.4 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 20 + pulse * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#04101f';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('F', sx, sy + 4);
}

function drawShip(ctx, ship, cam, t, thrusting) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (thrusting) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-13 - fl, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 160, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-13, -3.5);
    ctx.lineTo(-13 - fl * 0.55, 0);
    ctx.lineTo(-13, 3.5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek dart.
  ctx.fillStyle = '#e8f0ff';
  ctx.strokeStyle = '#2f7fe0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit + stripe.
  ctx.fillStyle = '#37b6e8';
  ctx.beginPath();
  ctx.arc(7, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  ctx.fillRect(-8, -2, 8, 4);
  ctx.restore();

  // Shield flash after a hit.
  if (ship.invuln > 0 && Math.floor(t * 12) % 2 === 0) {
    ctx.strokeStyle = 'rgba(255, 120, 100, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTarget(ctx, game, cam) {
  const tgt = game.target;
  if (!tgt) return;
  const sx = tgt.x - cam.x;
  const sy = tgt.y - cam.y;
  // Course line from the ship.
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(game.ship.x - cam.x, game.ship.y - cam.y);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.setLineDash([]);
  // Target crosshair.
  ctx.strokeStyle = '#7ee7ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 20, sy); ctx.lineTo(sx - 8, sy);
  ctx.moveTo(sx + 8, sy); ctx.lineTo(sx + 20, sy);
  ctx.moveTo(sx, sy - 20); ctx.lineTo(sx, sy - 8);
  ctx.moveTo(sx, sy + 8); ctx.lineTo(sx, sy + 20);
  ctx.stroke();
  if (tgt.label) {
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ee7ff';
    ctx.fillText(tgt.label, sx, sy - 24);
  }
}

function drawScan(ctx, game, cam, t) {
  const scan = game.scan;
  if (!scan) return;
  const p = scan.planet;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const r = p.radius + 18 + Math.sin(t * 5) * 4;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.35)';
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`SCANNING ${p.name}… ${Math.floor(scan.progress * 100)}%`, sx, sy - p.radius - 62);
}

function drawMinimap(ctx, game) {
  const mw = 190, mh = 128, mx = VIEW_W - mw - 14, my = VIEW_H - mh - 46;
  ctx.fillStyle = 'rgba(4, 10, 26, 0.8)';
  ctx.strokeStyle = '#274a7d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fill();
  ctx.stroke();
  const kx = mw / WORLD_W;
  const ky = mh / WORLD_H;
  const dot = (x, y) => [mx + x * kx, my + y * ky];
  // Station.
  let [sx, sy] = dot(STATION.x, STATION.y);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(sx - 3, sy - 3, 6, 6);
  // Planets: green when surveyed, coloured otherwise.
  for (const p of game.world.planets) {
    const [px, py] = dot(p.x, p.y);
    ctx.fillStyle = p.surveyed ? '#5ed68a' : p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.surveyed ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.6)';
  ctx.strokeRect(mx + game.cam.x * kx, my + game.cam.y * ky, VIEW_W * kx, VIEW_H * ky);
  // Ship.
  [sx, sy] = dot(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7ee7ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 10px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc4e8';
  ctx.fillText('SECTOR MAP', mx + 8, my + 13);
}

function drawBounds(ctx, cam) {
  ctx.strokeStyle = 'rgba(120, 160, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0 - cam.x, 0 - cam.y, WORLD_W, WORLD_H);
}

export function draw(ctx, game) {
  const t = game.world.time;
  const cam = game.cam;
  drawBackground(ctx, cam, game.world, t);
  drawBounds(ctx, cam);
  drawStation(ctx, cam, t);
  for (const p of game.world.planets) drawPlanet(ctx, p, cam, t);
  for (const a of game.world.asteroids) drawAsteroid(ctx, a, cam);
  for (const c of game.world.canisters) drawCanister(ctx, c, cam, t);
  drawTarget(ctx, game, cam);
  drawScan(ctx, game, cam, t);
  const thrusting = game.thrustMag > 0.05;
  drawShip(ctx, game.ship, cam, t, thrusting);
  drawMinimap(ctx, game);

  // "Return home" arrow when every planet is surveyed.
  if (game.surveyedCount === game.world.planets.length && game.mode === 'play') {
    const dx = STATION.x - game.ship.x;
    const dy = STATION.y - game.ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 500) {
      const ang = Math.atan2(dy, dx);
      const ax = game.ship.x - cam.x + Math.cos(ang) * 74;
      const ay = game.ship.y - cam.y + Math.sin(ang) * 74;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('RETURN TO SOL GATE', game.ship.x - cam.x, game.ship.y - cam.y - 56);
    }
  }
}
