// STARLIGHT SURVEY — main.js
// Game state, loop, input, scanning, resources, win/lose. Rendering lives in
// render.js, the sector in world.js, sounds in audio.js.

import { createWorld, nearestPlanet, nearStation, STATION, WORLD_W, WORLD_H } from './world.js';
import { draw } from './render.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';
import { shotParam, applyShot } from './shots.js';

const VIEW_W = 1280;
const VIEW_H = 800;
const SCAN_TIME = 2.2;      // seconds to scan a planet
const SCAN_RANGE = 95;      // extra reach beyond a planet's radius
const THRUST = 420;         // px/s^2
const MAX_SPEED = 330;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const game = {
  mode: 'title', // title | play | pause | win | over
  world: createWorld(),
  ship: { x: STATION.x, y: STATION.y + 150, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100, invuln: 0 },
  cam: { x: 0, y: 0 },
  keys: {},
  target: null,
  scan: null,
  scanHeld: false,
  resources: { ti: 0, ice: 0, he3: 0, exo: 0 },
  credits: 0,
  surveyedCount: 0,
  time: 0,
  thrustMag: 0,
  docked: false,
  fuelWarned: false,
  logVersion: 0,

  log(msg, cls = '') {
    const mm = String(Math.floor(this.time / 60)).padStart(2, '0');
    const ss = String(Math.floor(this.time % 60)).padStart(2, '0');
    const li = document.createElement('li');
    if (cls) li.className = cls;
    const t = document.createElement('span');
    t.className = 't';
    t.textContent = `${mm}:${ss}`;
    li.appendChild(t);
    li.appendChild(document.createTextNode(msg));
    const list = $('log');
    list.prepend(li);
    while (list.children.length > 7) list.removeChild(list.lastChild);
    this.logVersion++;
  },
};

function fmtTime(s) {
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(Math.floor(s % 60)).padStart(2, '0');
  return `${mm}:${ss}`;
}

function score() {
  const r = game.resources;
  return game.credits + r.ti * 2 + r.ice * 2 + r.he3 * 4 + r.exo * 8;
}

function updateHud() {
  const s = game.ship;
  $('hud-fuel').textContent = Math.floor(s.fuel);
  $('hud-ti').textContent = game.resources.ti;
  $('hud-ice').textContent = game.resources.ice;
  $('hud-he3').textContent = game.resources.he3;
  $('hud-exo').textContent = game.resources.exo;
  $('hud-cr').textContent = game.credits;
  $('hud-survey').textContent = `${game.surveyedCount}/${game.world.planets.length}`;
  $('hud-time').textContent = fmtTime(game.time);
  $('bar-fuel').style.width = `${Math.max(0, s.fuel)}%`;
  $('bar-hull').style.width = `${Math.max(0, s.hull)}%`;
  $('bar-fuel').classList.toggle('low', s.fuel < 25);
  $('bar-hull').classList.toggle('low', s.hull < 30);
  $('hud-fuel').parentElement.classList.toggle('warn', s.fuel < 25);

  const near = nearestPlanet(game.world, s.x, s.y, Infinity);
  const inRange = near && !near.surveyed && Math.hypot(near.x - s.x, near.y - s.y) < near.radius + SCAN_RANGE;
  const btn = $('scan-btn');
  btn.disabled = !(game.mode === 'play' && inRange && s.fuel >= 5);
  btn.classList.toggle('scanning', !!game.scan);
  btn.textContent = game.scan ? `SCANNING ${Math.floor(game.scan.progress * 100)}%` : 'SCAN [E]';

  const ti = $('target-info');
  if (game.scan) {
    ti.innerHTML = `Scanning <b>${game.scan.planet.name}</b> — hold position… ${Math.floor(game.scan.progress * 100)}%`;
  } else if (inRange) {
    ti.innerHTML = `In range of <b>${near.name}</b> (${near.kind}) — press <b>E</b> or SCAN to survey it for <b>${near.amount} ${near.resourceName}</b> · <b>${near.credits} CR</b>`;
  } else if (game.target) {
    ti.innerHTML = `Course set: <b>${game.target.label || 'waypoint'}</b> — autopilot engaged`;
  } else if (game.surveyedCount === game.world.planets.length) {
    ti.innerHTML = `All planets surveyed — return to <b>SOL GATE</b> to complete the mission`;
  } else {
    ti.textContent = 'NO TARGET — click a planet or open space to set course';
  }
}

function showOverlay({ kicker, title, text, stats, button, smallTitle }) {
  $('overlay').classList.remove('hidden');
  document.querySelector('.ov-kicker').textContent = kicker;
  const t = $('ov-title');
  t.innerHTML = title;
  t.classList.toggle('small', !!smallTitle);
  $('ov-text').innerHTML = text;
  const st = $('ov-stats');
  if (stats) {
    st.innerHTML = stats.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
    st.classList.remove('hidden');
  } else {
    st.classList.add('hidden');
  }
  $('ov-btn').textContent = button;
}

function hideOverlay() { $('overlay').classList.add('hidden'); }

function showHud(show) {
  for (const id of ['hud', 'bars', 'log-panel', 'controls', 'hint']) {
    $(id).classList.toggle('hidden', !show);
  }
}

function resetGame() {
  game.world = createWorld();
  game.ship = { x: STATION.x, y: STATION.y + 150, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100, invuln: 0 };
  game.cam = { x: 0, y: 0 };
  game.target = null;
  game.scan = null;
  game.scanHeld = false;
  game.resources = { ti: 0, ice: 0, he3: 0, exo: 0 };
  game.credits = 0;
  game.surveyedCount = 0;
  game.time = 0;
  game.thrustMag = 0;
  game.docked = false;
  game.fuelWarned = false;
  $('log').innerHTML = '';
}

function startGame() {
  ensureAudio();
  resetGame();
  game.mode = 'play';
  hideOverlay();
  showHud(true);
  game.log('Mission start — survey all 6 planets, then return to SOL GATE', 'info');
  game.log('AURELIA, BOREAS, CALDERA, DAPHNE, EREBUS, FERN await', '');
  sfx.click();
}

game.finishMission = function () {
  game.mode = 'win';
  game.target = null;
  game.scan = null;
  sfx.win();
  showOverlay({
    kicker: 'MISSION COMPLETE',
    title: 'SECTOR<br>SURVEYED',
    text: 'All six planets of the Helios sector are charted and their resources logged. The <b>SV Astra</b> is home safe at <b>Sol Gate</b>. The sector is yours, Surveyor.',
    stats: [
      ['Mission time', fmtTime(game.time)],
      ['Credits earned', `${game.credits} CR`],
      ['Titanium', `${game.resources.ti} t`],
      ['Water Ice', `${game.resources.ice} t`],
      ['Helium-3', `${game.resources.he3} t`],
      ['Exotic Matter', `${game.resources.exo} t`],
      ['Planets surveyed', `${game.surveyedCount} / 6`],
      ['Final score', `${score()}`],
    ],
    button: 'FLY AGAIN',
    smallTitle: true,
  });
};

function failMission() {
  game.mode = 'over';
  game.target = null;
  game.scan = null;
  sfx.fail();
  showOverlay({
    kicker: 'MISSION FAILED',
    title: 'HULL<br>BREACH',
    text: 'The <b>SV Astra</b> broke apart in the asteroid belt. The survey data was recovered from the black box — but the sector still waits for a surveyor.',
    stats: [
      ['Mission time', fmtTime(game.time)],
      ['Planets surveyed', `${game.surveyedCount} / 6`],
      ['Credits earned', `${game.credits} CR`],
      ['Final score', `${score()}`],
    ],
    button: 'TRY AGAIN',
    smallTitle: true,
  });
}

function completeScan(p) {
  p.surveyed = true;
  game.resources[p.resource] += p.amount;
  game.credits += p.credits;
  game.surveyedCount++;
  game.scan = null;
  sfx.scanDone();
  game.log(`Survey complete: ${p.name} — +${p.amount} ${p.resourceName}, +${p.credits} CR`, 'good');
  game.log(`${p.name}: ${p.blurb}`, '');
  if (game.surveyedCount === game.world.planets.length) {
    game.log('All 6 planets surveyed — return to SOL GATE!', 'info');
  }
}

function update(dt) {
  const s = game.ship;
  const w = game.world;
  w.time += dt;
  game.time += dt;
  if (s.invuln > 0) s.invuln -= dt;

  // --- Manual thrust (WASD / arrows), world-aligned. ---
  let ax = 0, ay = 0;
  const k = game.keys;
  if (k['arrowup'] || k['w']) ay -= 1;
  if (k['arrowdown'] || k['s']) ay += 1;
  if (k['arrowleft'] || k['a']) ax -= 1;
  if (k['arrowright'] || k['d']) ax += 1;
  const manual = ax !== 0 || ay !== 0;
  if (manual) game.target = null;

  // --- Autopilot: steer toward the clicked target. ---
  let auto = 0;
  if (!manual && game.target && s.fuel > 0) {
    const dx = game.target.x - s.x;
    const dy = game.target.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 42) {
      game.target = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - s.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
      if (Math.abs(diff) < 0.7) auto = 0.65;
    }
  }

  // --- Apply thrust. ---
  let tx = 0, ty = 0;
  if (manual && s.fuel > 0) {
    const len = Math.hypot(ax, ay);
    tx = (ax / len) * THRUST;
    ty = (ay / len) * THRUST;
    s.angle = Math.atan2(ty, tx);
    game.thrustMag = 1;
  } else if (auto > 0) {
    tx = Math.cos(s.angle) * THRUST * auto;
    ty = Math.sin(s.angle) * THRUST * auto;
    game.thrustMag = auto;
  } else {
    game.thrustMag = 0;
  }
  if (game.thrustMag > 0) {
    s.vx += tx * dt;
    s.vy += ty * dt;
    s.fuel = Math.max(0, s.fuel - (manual ? 6 : 3.5) * dt);
    if (Math.random() < dt * 6) sfx.thrust();
  }
  // Brake.
  if (k[' ']) { s.vx *= Math.pow(0.02, dt); s.vy *= Math.pow(0.02, dt); }
  // Drag + speed cap.
  s.vx *= Math.pow(0.4, dt);
  s.vy *= Math.pow(0.4, dt);
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > MAX_SPEED) { s.vx = (s.vx / sp) * MAX_SPEED; s.vy = (s.vy / sp) * MAX_SPEED; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // World bounds: soft bounce.
  if (s.x < 30) { s.x = 30; s.vx = Math.abs(s.vx) * 0.5; }
  if (s.x > WORLD_W - 30) { s.x = WORLD_W - 30; s.vx = -Math.abs(s.vx) * 0.5; }
  if (s.y < 30) { s.y = 30; s.vy = Math.abs(s.vy) * 0.5; }
  if (s.y > WORLD_H - 30) { s.y = WORLD_H - 30; s.vy = -Math.abs(s.vy) * 0.5; }

  // --- Fuel warnings. ---
  if (s.fuel <= 0 && !game.fuelWarned) {
    game.fuelWarned = true;
    game.log('FUEL EMPTY — dock at SOL GATE or collect a canister', 'bad');
  }
  if (s.fuel > 5) game.fuelWarned = false;

  // --- Docking: refuel + slow hull repair at SOL GATE. ---
  const dockedNow = nearStation(s.x, s.y);
  if (dockedNow && !game.docked) {
    game.log('Docked at SOL GATE — refuelling…', 'info');
    sfx.dock();
  }
  game.docked = dockedNow;
  if (dockedNow) {
    s.fuel = Math.min(100, s.fuel + 30 * dt);
    s.hull = Math.min(100, s.hull + 5 * dt);
  }

  // --- Asteroids drift, wrap, and hit. ---
  for (const a of w.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < -60) a.x += WORLD_W + 120;
    if (a.x > WORLD_W + 60) a.x -= WORLD_W + 120;
    if (a.y < -60) a.y += WORLD_H + 120;
    if (a.y > WORLD_H + 60) a.y -= WORLD_H + 120;
    const d = Math.hypot(a.x - s.x, a.y - s.y);
    if (d < a.r + 15 && s.invuln <= 0) {
      s.hull -= 12;
      s.invuln = 1.2;
      const push = 260;
      s.vx += ((s.x - a.x) / d) * push;
      s.vy += ((s.y - a.y) / d) * push;
      sfx.hit();
      game.log(`Asteroid impact! Hull ${Math.max(0, Math.floor(s.hull))}%`, 'bad');
      if (s.hull <= 0) { failMission(); return; }
    }
  }

  // --- Fuel canisters: collect, then respawn after a while. ---
  for (const c of w.canisters) {
    if (!c.taken && Math.hypot(c.x - s.x, c.y - s.y) < 34) {
      c.taken = true;
      c.respawnIn = 45;
      s.fuel = Math.min(100, s.fuel + 30);
      sfx.pickup();
      game.log('Fuel canister collected — +30 FUEL', 'info');
    }
    if (c.taken) {
      c.respawnIn -= dt;
      if (c.respawnIn <= 0) { c.taken = false; }
    }
  }

  // --- Scanning (frozen for the ?shot=scan screenshot scene). ---
  const near = nearestPlanet(w, s.x, s.y, Infinity);
  if (game.freezeScan) { /* keep the preset scan ring as-is */ }
  else {
  const inRange = near && !near.surveyed && Math.hypot(near.x - s.x, near.y - s.y) < near.radius + SCAN_RANGE;
  const wantScan = game.scanHeld || k['e'];
  if (game.mode === 'play' && inRange && wantScan && s.fuel >= 5) {
    if (!game.scan) {
      game.scan = { planet: near, progress: 0 };
      s.fuel = Math.max(0, s.fuel - 5);
      sfx.scanTick();
    }
    game.scan.progress += dt / SCAN_TIME;
    if (Math.random() < dt * 2) sfx.scanTick();
    if (game.scan.progress >= 1) completeScan(near);
  } else if (game.scan && !inRange) {
    game.log(`Scan of ${game.scan.planet.name} interrupted — moved out of range`, 'bad');
    game.scan = null;
  } else if (game.scan && !wantScan) {
    game.scan = null; // released the key: scan pauses, progress lost
  }
  }

  // --- Win: all surveyed and back home. ---
  if (game.surveyedCount === w.planets.length && nearStation(s.x, s.y)) {
    game.finishMission();
    return;
  }

  // --- Camera follows the ship. ---
  game.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, s.x - VIEW_W / 2));
  game.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, s.y - VIEW_H / 2));
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.mode === 'play') update(dt);
  else game.world.time += dt; // background still drifts behind overlays
  updateHud(); // HUD also refreshes on win/game-over screens
  // Keep the camera centred on the ship even on the title screen.
  if (game.mode !== 'play') {
    game.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, game.ship.x - VIEW_W / 2));
    game.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, game.ship.y - VIEW_H / 2));
  }
  draw(ctx, game);
  requestAnimationFrame(loop);
}

// --- Input: keyboard. ---
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (e.repeat) return;
  game.keys[key] = true;
  ensureAudio();
  if (key === 'enter' && (game.mode === 'title' || game.mode === 'win' || game.mode === 'over')) startGame();
  if (key === 'p' && game.mode === 'play') {
    game.mode = 'pause';
    showOverlay({
      kicker: 'PAUSED',
      title: 'TAKE A<br>BREATHER',
      text: 'The <b>SV Astra</b> holds position. The sector will wait — the asteroids, mostly.',
      button: 'RESUME',
      smallTitle: true,
    });
  } else if (key === 'p' && game.mode === 'pause') {
    game.mode = 'play';
    hideOverlay();
  }
  if (key === 'm') {
    const muted = toggleMute();
    game.log(muted ? 'Sound off' : 'Sound on', '');
  }
  if (key === 'r' && (game.mode === 'win' || game.mode === 'over')) startGame();
});
window.addEventListener('keyup', (e) => { game.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { game.keys = {}; game.scanHeld = false; });

// --- Input: mouse — click sets an autopilot course. ---
canvas.addEventListener('click', (e) => {
  ensureAudio();
  if (game.mode !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const wx = (e.clientX - rect.left) * (VIEW_W / rect.width) + game.cam.x;
  const wy = (e.clientY - rect.top) * (VIEW_H / rect.height) + game.cam.y;
  const p = nearestPlanet(game.world, wx, wy, 60);
  if (p) {
    game.target = { x: p.x, y: p.y, label: p.name };
    game.log(`Course set: ${p.name}, ${p.kind.toLowerCase()}`, '');
  } else if (Math.hypot(STATION.x - wx, STATION.y - wy) < STATION.radius + 60) {
    game.target = { x: STATION.x, y: STATION.y, label: 'SOL GATE' };
    game.log('Course set: SOL GATE station', '');
  } else {
    game.target = { x: wx, y: wy, label: null };
  }
  sfx.click();
});

// --- Scan button (mouse users): hold to scan. ---
const scanBtn = $('scan-btn');
scanBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ensureAudio(); game.scanHeld = true; });
scanBtn.addEventListener('pointerup', () => { game.scanHeld = false; });
scanBtn.addEventListener('pointerleave', () => { game.scanHeld = false; });

// --- Overlay button. ---
$('ov-btn').addEventListener('click', () => {
  if (game.mode === 'pause') { game.mode = 'play'; hideOverlay(); sfx.click(); }
  else startGame();
});

// Debug handle (read-only inspection; the game never reads it back).
window.__starlight = game;

// --- Boot. ---
showOverlay({
  kicker: 'DEEP SPACE SURVEY MISSION',
  title: 'STARLIGHT<br>SURVEY',
  text: 'Pilot the survey vessel <b>SV Astra</b> across the Helios sector. Scan all <b>6 planets</b>, harvest their resources, dodge the asteroid belt &mdash; then return to <b>Sol Gate station</b> to complete the mission.',
  button: 'LAUNCH MISSION',
});
const shot = shotParam();
if (shot) {
  showHud(true);
  applyShot(game, shot);
  if (game.mode === 'play') hideOverlay();
}
requestAnimationFrame(loop);
