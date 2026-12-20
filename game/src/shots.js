// Deterministic screenshot states (?shot=cover|title|play|end).
// Each one puts the real game into an exact moment — the cover is sortie 9's
// final approach over the ice, never an opening state — so the screenshots are
// honest renders of the game's own code.

import { RADIO_LINES } from './data.js';
import { setupSortie } from './model.js';

export function applyShot(s, name) {
  if (name === 'title') {
    setupSortie(s, 0);
    s.mode = 'title'; s.unlockedAll = true;
    s.plane.along = 5.6; s.plane.altFt = 2100; s.plane.speedKt = 124;
    s.plane.throttle = 0.6; s.stormLeft = 268;
    s.rival.along = 6.4; s.rival.lat = 0.3; s.rival.altFt = 2400;
    s.time = 14.2;
    return;
  }
  if (name === 'play') {
    setupSortie(s, 2);
    s.mode = 'fly'; s.stage = 1; s.nextGate = 1;
    s.gates[0].done = true; s.goals[0].done = true;
    s.plasmaDelivered = 2; s.score = 5240; s.credits = 2180;
    s.featsEarned = ['First Ice', 'Gate Threader', 'Plasma On Time', 'Crab Walker', 'Frost Dodger'];
    s.fuelKg = 468; s.heaters = 2; s.stormLeft = 252;
    s.plane.altFt = 2650; s.plane.speedKt = 132; s.plane.heading = 312;
    s.plane.lat = -0.20; s.plane.bank = -0.16; s.plane.pitch = 0.04;
    s.plane.throttle = 0.7; s.plane.vsiFpm = 540;
    s.plane.along = s.gates[1].along - 1.9;
    s.rival.along = s.plane.along + 0.8; s.rival.lat = 0.16; s.rival.altFt = 2750;
    s.radioText = RADIO_LINES.gate;
    s.time = 9.6;
    return;
  }
  if (name === 'end') {
    setupSortie(s, 8);
    s.mode = 'end'; s.won = true;
    s.score = 24180; s.credits = 1940; s.plasmaDelivered = 9; s.sortiesFlown = 9;
    s.featsEarned = ['First Ice', 'Gate Threader', 'Plasma On Time', 'Crab Walker',
      'Frost Dodger', 'One Prop Wonder', 'Static Liar', 'Ski Kiss', 'Bingo Brain',
      'Full Cradle', 'Whiteout Surfer', 'Harbour Regular', 'Aurora Runner',
      'Sanna Beaten', 'Greased The Ice', 'Night Nurse', 'Mara Approves', 'Last Cold Chain'];
    s.refitsOwned = [0, 2, 4, 6, 8, 10, 12, 17];
    s.endTitle = 'PLASMA ON THE ICE';
    s.endText = 'Skis down on the harbour strip with the whiteout tearing at the ' +
      'windsock behind you, cradle still warm, clinic team already running. ' +
      'Nine runs, one frozen sound, and Mara has the kettle on.';
    s.radioText = RADIO_LINES.landed;
    s.plane.along = 5.9; s.plane.altFt = 1700; s.plane.speedKt = 116;
    s.plane.throttle = 0.52; s.stormLeft = 96;
    s.time = 21.4;
    return;
  }
  cover(s);
}

// Cover: sortie 9, final approach, everything on the line at once — both gates
// threaded, three damage states talking, Sanna ahead-right, fog on the final,
// strip lights amber, one heater pack left and four priced ways out.
function cover(s) {
  setupSortie(s, 8);
  s.mode = 'fly'; s.stage = 2; s.nextGate = 2;
  s.gates[0].done = true; s.gates[1].done = true;
  s.goals[0].done = true; s.goals[1].done = true;
  s.plasmaDelivered = 8; s.score = 19840; s.credits = 1240;
  s.featsEarned = ['First Ice', 'Gate Threader', 'Plasma On Time', 'Crab Walker',
    'Frost Dodger', 'One Prop Wonder', 'Static Liar', 'Ski Kiss', 'Bingo Brain',
    'Full Cradle', 'Whiteout Surfer', 'Harbour Regular', 'Aurora Runner',
    'Sanna Beaten', 'Greased The Ice', 'Night Nurse', 'Sound Crosser'];
  s.refitsOwned = [2, 4, 6, 10, 12, 17];
  s.damage = { propR: true, static: true, skiL: true };
  s.fuelKg = 196; s.heaters = 1; s.stormLeft = 227;
  s.plasmaTempC = 1.6; s.plasmaIntegrity = 73; s.cradleHeatLeft = 0;
  s.flaps = 1;
  s.plane.altFt = 1180; s.plane.speedKt = 112; s.plane.heading = 318;
  s.plane.lat = 0.06; s.plane.bank = 0.09; s.plane.pitch = -0.05;
  s.plane.throttle = 0.57; s.plane.vsiFpm = -520;
  s.plane.along = s.courseLen - 1.7;
  s.fogCells = [{ along: s.plane.along + 1.05, lat: -0.42, altFt: 1650, seed: 777 }];
  s.rival.along = s.plane.along + 0.75; s.rival.lat = 0.30; s.rival.altFt = 1750;
  s.radioText = RADIO_LINES.final;
  s.time = 17.8;
}
