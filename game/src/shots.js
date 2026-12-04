// STARLIGHT SURVEY — shots.js
// Screenshot presets, driven by the URL query `?shot=title|play|scan|win`.
// These only pre-seed the game state so a screenshot shows a rich scene; they
// never change the rules, and normal play (no query) is unaffected.

export function shotParam() {
  try {
    return new URLSearchParams(window.location.search).get('shot');
  } catch (e) {
    return null;
  }
}

function survey(game, planetId) {
  const p = game.world.planets.find((q) => q.id === planetId);
  if (!p || p.surveyed) return;
  p.surveyed = true;
  game.resources[p.resource] += p.amount;
  game.credits += p.credits;
  game.surveyedCount++;
}

export function applyShot(game, shot) {
  if (shot === 'play') {
    game.mode = 'play';
    survey(game, 'aurelia');
    survey(game, 'daphne');
    game.resources.ice += 20;
    game.credits += 60;
    game.time = 214;
    game.ship.x = 3300; game.ship.y = 2780;
    game.ship.vx = 0; game.ship.vy = -15;
    game.ship.angle = -Math.PI / 2;
    game.target = { x: 3300, y: 2380, label: 'CALDERA' };
    game.log('Survey complete: AURELIA — +42 Titanium, +220 CR', 'good');
    game.log('Survey complete: DAPHNE — +48 Water Ice, +210 CR', 'good');
    game.log('Fuel canister collected — +30 FUEL', 'info');
    game.log('Course set: CALDERA, volcanic world', '');
    game.log('Asteroid field ahead — keep clear of the rocks', '');
  } else if (shot === 'scan') {
    game.mode = 'play';
    survey(game, 'aurelia');
    survey(game, 'erebus');
    game.time = 318;
    const boreas = game.world.planets.find((q) => q.id === 'boreas');
    game.ship.x = boreas.x - boreas.radius - 66;
    game.ship.y = boreas.y + 30;
    game.ship.angle = 0.1;
    game.scan = { planet: boreas, progress: 0.62 };
    game.freezeScan = true; // hold the scan ring still for the screenshot
    game.log('Survey complete: AURELIA — +42 Titanium, +220 CR', 'good');
    game.log('Survey complete: EREBUS — +26 Exotic Matter, +420 CR', 'good');
    game.log('Approaching BOREAS — ice world in scan range', '');
    game.log('Scanning BOREAS… hold position', 'info');
  } else if (shot === 'win') {
    game.mode = 'play';
    for (const p of game.world.planets) survey(game, p.id);
    game.resources.ice += 40;
    game.resources.he3 += 12;
    game.credits += 150;
    game.time = 642;
    game.ship.x = 2100; game.ship.y = 1500;
    game.ship.fuel = 100;
    game.log('Survey complete: FERN — +46 Titanium, +240 CR', 'good');
    game.log('All 6 planets surveyed — return to SOL GATE', 'info');
    game.log('Docked at SOL GATE — mission complete!', 'good');
    game.finishMission();
  }
}
