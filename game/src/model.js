// COLDCHAIN flight model and campaign logic.
// One along-track axis (nautical miles to the ice strip), one lateral offset,
// one altitude. Everything the forecast table promises, this file charges.

import { SORTIES, AIRCRAFT, DAMAGE, RADIO_LINES, clamp, fmtClock } from './data.js';

export const COURSE_NM = 7.2;          // gates at 2.4 and 4.8, threshold at 7.2
export const TIME_WARP = 11;           // a run plays in about two minutes
export const PLASMA_PAY = 1700;        // what a potent cradle is worth on the ice
export const MAIL_PAY = 480;           // the sacks you can throw away
export const RIVAL_BONUS = 400;

export function newState() {
  const s = {
    mode: 'title', paused: false, help: false, muted: false, time: 0,
    sortieIdx: 0, stage: 0, nextGate: 0, courseLen: COURSE_NM,
    score: 0, credits: 900, plasmaDelivered: 0, sortiesFlown: 0,
    featsEarned: [], refitsOwned: [], aircraftIdx: 0, unlockedAll: false,
    plane: { along: 0, lat: 0, altFt: 3000, speedKt: 126, heading: 318, bank: 0, pitch: 0, throttle: 0.66, vsiFpm: 0 },
    rival: { along: 0.7, lat: 0.34, altFt: 3300, landed: false },
    gates: [], goals: [], damage: {}, fogCells: [],
    fuelKg: 640, heaters: 2, flaps: 0, stormLeft: 330, windKt: 9,
    committed: false, diverted: false, jettisoned: false, climbed: false,
    plasmaWarm: true, mailAboard: true, rivalBonusLive: true,
    // cold chain: cradle temperature drifts toward the polar ambient and
    // integrity bleeds whenever the plasma sits outside its 2..6 °C band
    plasmaTempC: 4.6, plasmaIntegrity: 100, cradleHeatLeft: 0,
    radioText: RADIO_LINES.start, message: '', messageT: 0,
    won: false, endTitle: '', endText: '', shopNote: '',
  };
  setupSortie(s, 0);
  return s;
}

export function aircraft(s) { return AIRCRAFT[s.aircraftIdx]; }
export function hasRefit(s, i) { return s.refitsOwned.includes(i); }

export function setupSortie(s, idx) {
  const def = SORTIES[idx];
  s.sortieIdx = idx; s.stage = 0; s.nextGate = 0; s.courseLen = COURSE_NM;
  s.windKt = def.wind; s.stormLeft = def.storm;
  s.gates = def.gates.map((g, i) => ({
    along: 2.4 * (i + 1), lat: g[0], altFt: g[1], done: false, missed: false,
  }));
  s.goals = [
    { label: 'Gate 1 — fleet beacon', pts: 1580, done: false },
    { label: 'Gate 2 — clinic beacon', pts: 1820, done: false },
    { label: 'Final: land the plasma', pts: 2020, done: false },
  ];
  s.damage = {};
  for (const d of def.damage) s.damage[d] = true;
  if (hasRefit(s, 0)) delete s.damage.static;
  if (hasRefit(s, 1)) delete s.damage.propR;
  if (hasRefit(s, 3)) delete s.damage.frost;
  s.fogCells = [
    { along: 3.6, lat: -0.38, altFt: 2400, seed: 41 + idx },
    { along: 5.9, lat: 0.30, altFt: 1900, seed: 97 + idx },
  ];
  const ac = aircraft(s);
  s.fuelKg = ac.tank + (hasRefit(s, 8) ? 160 : 0);
  s.heaters = 2 + (hasRefit(s, 4) ? 2 : 0);
  s.flaps = 0; s.committed = false; s.diverted = false;
  s.jettisoned = false; s.climbed = false;
  s.plasmaWarm = true; s.mailAboard = true; s.rivalBonusLive = true;
  // later runs start with a colder, more tired cradle: the chain is already
  // slipping before you ever leave the ground on the last cold chain
  s.plasmaTempC = 4.6 - idx * 0.38;
  s.plasmaIntegrity = 100 - idx * 3.4;
  s.cradleHeatLeft = 0;
  Object.assign(s.plane, {
    along: 0, lat: 0, altFt: 3000, speedKt: ac.cruise,
    heading: 318, bank: 0, pitch: 0, throttle: 0.66, vsiFpm: 0,
  });
  Object.assign(s.rival, { along: 0.7, lat: 0.34, altFt: 3300, landed: false });
  s.radioText = RADIO_LINES.start;
}

export function earnFeat(s, name) {
  if (!s.featsEarned.includes(name)) {
    s.featsEarned.push(name);
    s.message = `FEAT — ${name}`; s.messageT = 3;
  }
}
export function say(s, text) { s.radioText = text; }

// ---- the forecast: four ways out, priced from live state, every row a real key
export function forecast(s) {
  const p = s.plane;
  const distStrip = Math.max(0.1, s.courseLen - p.along);
  const gs = Math.max(60, p.speedKt - s.windKt * 0.6);
  const etaMin = (distStrip / gs) * 60;
  const burnPerMin = 9 + p.throttle * 14 + (s.damage.pump && p.throttle > 0.75 ? 4 : 0);
  const fuelLand = s.fuelKg - burnPerMin * etaMin;
  const margin = s.stormLeft - etaMin * 60;
  const divertNm = Math.hypot(4.4 - p.along * 0.4, 2.6);
  const divertFuel = s.fuelKg - burnPerMin * ((divertNm / gs) * 60) - 38;
  const repair = Object.keys(s.damage).reduce((a, d) => a + (DAMAGE[d]?.repair || 0), 0);
  const climbKg = Math.round((hasRefit(s, 9) ? 74 : 106) + s.windKt * 1.2);
  const dropKg = 160 + (hasRefit(s, 7) ? 40 : 0);
  const stallNow = aircraft(s).stall + (s.jettisoned ? -9 : 0);
  return [
    { key: 'V', kind: 'press', color: '#7dffb0',
      title: `PRESS ON → AILA ICE ${distStrip.toFixed(1)} NM`,
      lines: [`land ~${Math.round(fuelLand)} kg · plasma +${fmtPay(s)} · margin ${fmtClock(margin)}`,
              `cradle →${cradleForecast(s).landIntegrity.toFixed(0)}% on ice` +
              (s.committed ? ' · committed' : ' · commit +300, no divert')] },
    { key: 'X', kind: 'divert', color: '#ffd27d',
      title: `DIVERT → MAINLAND GRAVEL ${divertNm.toFixed(1)} NM`,
      lines: [`repair ${repair} cr · plasma half pay · land ~${Math.round(divertFuel)} kg`,
              s.committed ? 'CLOSED — you committed on V' : 'safe field, alive beats heroic'] },
    { key: 'C', kind: 'climb', color: '#8fd8ff',
      title: 'CLIMB OVER FOG → 3,600 FT',
      lines: [`+${climbKg} kg fuel · 0.6 min · strip ${margin > 90 ? 'YES' : 'TIGHT'} · land ~${Math.round(fuelLand - climbKg)} kg`,
              `zoom climb −22 kt · cradle −${(cradleDecayPerMin(s) * 0.6).toFixed(1)}% integrity`] },
    { key: 'J', kind: 'jettison', color: '#ff9d8a',
      title: `JETTISON MAIL SACKS −${dropKg} KG`,
      lines: [`saves 14 kg · −${MAIL_PAY} cr mail · touch −8 kt, stall ${stallNow - 9}`,
              s.mailAboard ? 'lighter and slower to stall, plasma stays' : 'sacks already gone'] },
  ];
}
// ---- the cold chain itself: temperature, integrity, and what a heater buys
// Ambient over the sound falls with wind and altitude; the cradle chases it.
// Inside 2..6 °C integrity holds. Outside, it decays in proportion to how far
// out of band the plasma sits — cabin duct (refit 11) halves the bleed, the
// plasma cradle (refit 6) slows it by a third, a heater pack drives the
// cradle back toward 4.0 °C for 90 seconds of flight time.
export function cradleAmbientC(s) {
  return -16 - s.windKt * 0.42 - (s.plane.altFt / 1000) * 1.7;
}
export function cradleDecayPerMin(s, tempC = s.plasmaTempC) {
  const out = tempC < 2 ? 2 - tempC : tempC > 6 ? tempC - 6 : 0;
  let rate = out * 2.6;                       // integrity points per minute
  if (hasRefit(s, 11)) rate *= 0.5;
  if (hasRefit(s, 6)) rate *= 0.67;
  return rate;
}
function integrityAfter(s, minutes, heated) {
  // integrate the same drift stepFlight applies, in 6-second slices
  let temp = s.plasmaTempC, integ = s.plasmaIntegrity;
  let heat = heated ? 90 : s.cradleHeatLeft;
  const ambient = cradleAmbientC(s);
  for (let t = 0; t < minutes * 60; t += 6) {
    const dt = Math.min(6, minutes * 60 - t);
    if (heat > 0) { temp += (4.0 - temp) * Math.min(1, dt * 0.045); heat -= dt; }
    else temp += (ambient - temp) * Math.min(1, dt * 0.0013);
    integ = Math.max(5, integ - cradleDecayPerMin(s, temp) * (dt / 60));
  }
  return { tempC: temp, integrity: integ };
}
export function payForIntegrity(s, integrity) {
  let pay = PLASMA_PAY * (0.3 + 0.7 * (integrity / 100));
  if (hasRefit(s, 6)) pay *= 1.25;
  return Math.round(pay);
}
export function cradleForecast(s) {
  const distStrip = Math.max(0.1, s.courseLen - s.plane.along);
  const gs = Math.max(60, s.plane.speedKt - s.windKt * 0.6);
  const etaMin = (distStrip / gs) * 60;
  const cold = integrityAfter(s, etaMin, false);
  const warm = integrityAfter(s, etaMin, true);
  return {
    tempC: s.plasmaTempC, integrity: s.plasmaIntegrity,
    ambientC: cradleAmbientC(s), decayPerMin: cradleDecayPerMin(s),
    etaMin, landTempC: cold.tempC, landIntegrity: cold.integrity,
    heatedTempC: warm.tempC, heatedIntegrity: warm.integrity,
    landPay: payForIntegrity(s, cold.integrity),
    heatedPay: payForIntegrity(s, warm.integrity),
    inBand: s.plasmaTempC >= 2 && s.plasmaTempC <= 6,
  };
}
function fmtPay(s) {
  return cradleForecast(s).landPay.toLocaleString('en-US');
}
export function plasmaPay(s) { return payForIntegrity(s, s.plasmaIntegrity); }

// Applying a forecast row charges exactly what the row printed.
export function applyChoice(s, kind) {
  const rows = forecast(s);
  const row = rows.find(r => r.kind === kind);
  if (kind === 'press' && !s.committed) {
    s.committed = true;
    s.message = 'COMMITTED — divert closed, +300 cr on the ice'; s.messageT = 3;
    earnFeat(s, 'Bingo Brain');
  } else if (kind === 'divert') {
    if (s.committed) { s.message = 'DIVERT CLOSED — you committed'; s.messageT = 2.5; return; }
    const repair = Object.keys(s.damage).reduce((a, d) => a + (DAMAGE[d]?.repair || 0), 0);
    s.credits = Math.max(0, s.credits - repair);
    s.fuelKg = Math.max(30, s.fuelKg - 120);
    s.diverted = true;
    say(s, RADIO_LINES.divert);
    earnFeat(s, 'Diverted, Alive');
    finishSortie(s, false, 'DIVERTED TO THE GRAVEL',
      `Mara talks you down to the mainland strip. Repair bill ${repair} cr, plasma ` +
      `half pay, everybody alive. ${row.lines[0]} — the forecast told the truth.`);
  } else if (kind === 'climb' && !s.climbed) {
    const climbKg = Math.round((hasRefit(s, 9) ? 74 : 106) + s.windKt * 1.2);
    s.fuelKg = Math.max(0, s.fuelKg - climbKg);
    s.plane.altFt = Math.min(4200, s.plane.altFt + 1500);
    s.plane.speedKt = Math.max(aircraft(s).stall + 6, s.plane.speedKt - 22);
    s.climbed = true;
    s.fogCells = [];
    s.message = `OVER THE FOG — ${climbKg} kg gone, strip in sight`; s.messageT = 3;
    earnFeat(s, 'Whiteout Surfer');
  } else if (kind === 'jettison' && s.mailAboard) {
    s.mailAboard = false; s.jettisoned = true;
    s.fuelKg = Math.min(aircraft(s).tank, s.fuelKg + 14);
    s.message = 'MAIL AWAY — lighter, stall down 9 kt'; s.messageT = 3;
    earnFeat(s, 'Mail Overboard');
  }
}

// Heater packs: one scarce resource, two exact uses, rarely enough for both.
export function spendHeater(s, which) {
  if (s.heaters <= 0) { s.message = 'NO HEATER PACKS LEFT'; s.messageT = 2; return; }
  if (which === 1) {
    const before = cradleForecast(s);
    s.heaters--; s.cradleHeatLeft = 90; s.plasmaWarm = true;
    earnFeat(s, 'Heater Economist');
    s.message = `CRADLE HEATING — ${before.tempC.toFixed(1)}°C→4.0°C, integrity ` +
      `${before.landIntegrity.toFixed(0)}%→${before.heatedIntegrity.toFixed(0)}% on ice, ` +
      `+${(before.heatedPay - before.landPay).toLocaleString('en-US')} cr`;
    s.messageT = 3.5;
  } else if (which === 2 && s.damage.static) {
    s.heaters--; delete s.damage.static;
    s.message = 'STATIC PORT THAWED — altimeter true'; s.messageT = 3;
    earnFeat(s, 'Static Liar');
  } else if (which === 2) {
    s.message = 'STATIC PORT ALREADY CLEAR — pack saved'; s.messageT = 2;
  }
}

export function stepFlight(s, input, dt) {
  const p = s.plane, ac = aircraft(s);
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  s.stormLeft -= dt;
  // steering: bank turns you, pitch climbs or sinks, throttle is honest
  const gust = Math.sin(s.time * 1.7 + s.sortieIdx) * s.windKt * 0.004;
  const bankTarget = clamp(input.roll + gust, -1, 1) * 0.55;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * 3.2);
  p.pitch += (input.pitch * 0.16 - p.pitch) * Math.min(1, dt * 2.6);
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.45, 0.12, 1);
  const thrustCap = s.damage.propR ? 0.84 : 1;
  const targetSpeed = (ac.stall + 18) + p.throttle * thrustCap * (ac.cruise + 34 - ac.stall)
    - s.flaps * 14 - Math.max(0, p.pitch) * 120;
  p.speedKt += (targetSpeed - p.speedKt) * Math.min(1, dt * 0.55);
  const hunt = s.damage.trim ? Math.sin(s.time * 2.3) * 180 : 0;
  p.vsiFpm = p.pitch * 5200 - s.flaps * 160 + hunt;
  p.altFt = clamp(p.altFt + (p.vsiFpm / 60) * dt * 2.2, 420, 5200);
  p.lat = clamp(p.lat + p.bank * dt * 0.42 - s.windKt * 0.0006 * dt * 10, -1.25, 1.25);
  p.heading = 318 + p.bank * 46 + (s.damage.propR && p.throttle > 0.85 ? -4 : 0);
  p.along += (p.speedKt / 3600) * dt * TIME_WARP;
  const burn = (9 + p.throttle * 14 + (s.damage.pump && p.throttle > 0.75 ? 4 : 0)) / 60;
  s.fuelKg = Math.max(0, s.fuelKg - burn * dt * 3);
  if (s.fuelKg <= 0) { p.throttle = 0.12; s.message = 'TANKS DRY — glide her in'; s.messageT = 2; }
  // Sanna flies the same gates, a touch quicker when you dawdle
  if (!s.rival.landed) {
    s.rival.along += ((ac.cruise + 6) / 3600) * dt * TIME_WARP;
    s.rival.lat += Math.sin(s.time * 0.6) * dt * 0.05;
    s.rival.altFt += Math.sin(s.time * 0.9) * dt * 60;
    if (s.rival.along >= s.courseLen) {
      s.rival.landed = true;
      if (s.rivalBonusLive) { s.rivalBonusLive = false; say(s, RADIO_LINES.rival); }
    }
  }
  // gates
  const gate = s.gates[s.nextGate];
  if (gate && p.along >= gate.along) {
    const ok = Math.abs(p.lat - gate.lat) < 0.26 && Math.abs(p.altFt - gate.altFt) < 420;
    gate.done = ok; gate.missed = !ok;
    if (ok) {
      s.goals[s.nextGate].done = true;
      s.score += s.goals[s.nextGate].pts;
      earnFeat(s, s.nextGate === 0 ? 'Gate Threader' : 'Night Nurse');
      say(s, s.nextGate === 0 ? RADIO_LINES.gate : RADIO_LINES.fog);
    } else {
      s.message = `GATE ${s.nextGate + 1} MISSED — beacon logged it`; s.messageT = 3;
    }
    s.nextGate++; s.stage = Math.min(2, s.nextGate);
  }
  // the cold chain runs on flight time (TIME_WARP, same clock the forecast
  // prices): cradle drifts toward ambient or the heater drives it to 4.0 °C,
  // and integrity bleeds whenever the plasma sits out of band
  const cdt = dt * TIME_WARP;
  if (s.cradleHeatLeft > 0) {
    s.cradleHeatLeft = Math.max(0, s.cradleHeatLeft - cdt);
    s.plasmaTempC += (4.0 - s.plasmaTempC) * Math.min(1, cdt * 0.045);
  } else {
    s.plasmaTempC += (cradleAmbientC(s) - s.plasmaTempC) * Math.min(1, cdt * 0.0013);
  }
  s.plasmaIntegrity = Math.max(5,
    s.plasmaIntegrity - cradleDecayPerMin(s) * (cdt / 60));
  s.plasmaWarm = s.plasmaTempC >= 2 && s.plasmaTempC <= 6 && s.plasmaIntegrity > 50;
  if (p.along >= s.courseLen) land(s);
  else if (s.stormLeft <= 0) {
    finishSortie(s, false, 'THE WHITEOUT TOOK THE STRIP',
      'The katabatic front arrives like a wall of milk. Mara waves you off to the ' +
      'mainland gravel, plasma spoiling in the cradle. The forecast warned you: ' +
      'margin is a promise, not a suggestion.');
    earnFeat(s, 'Katabatic Rider');
  }
}

function land(s) {
  const p = s.plane;
  const skiLimit = hasRefit(s, 2) ? 108 : 92;
  const onCentre = Math.abs(p.lat) < 0.30;
  const lowEnough = p.altFt < 1500;
  const slowEnough = !(s.damage.skiL && p.speedKt > skiLimit) && p.speedKt < 138;
  if (onCentre && lowEnough && slowEnough) {
    const def = SORTIES[s.sortieIdx];
    let pay = def.pay + plasmaPay(s) + (s.mailAboard ? MAIL_PAY : 0);
    if (s.committed) pay += 300;
    if (s.rivalBonusLive && !s.rival.landed) { pay += RIVAL_BONUS; earnFeat(s, 'Sanna Beaten'); }
    if (hasRefit(s, 19)) pay = Math.round(pay * 1.05);
    s.credits += pay; s.score += s.goals[2].pts + pay;
    s.goals[2].done = true; s.plasmaDelivered++;
    if (s.damage.propR) earnFeat(s, 'One Prop Wonder');
    if (s.damage.skiL) earnFeat(s, 'Ski Kiss');
    if (p.speedKt < 96) earnFeat(s, 'Greased The Ice');
    if (s.plasmaIntegrity >= 90) earnFeat(s, 'Full Cradle');
    earnFeat(s, 'Plasma On Time');
    say(s, RADIO_LINES.landed);
    finishSortie(s, true, 'PLASMA ON THE ICE',
      `Skis hiss down the harbour strip at ${Math.round(p.speedKt)} kt, clinic team ` +
      `already running with the cradle at ${s.plasmaTempC.toFixed(1)}°C, ` +
      `${s.plasmaIntegrity.toFixed(0)}% integrity. Paid ${pay.toLocaleString('en-US')} cr` +
      `${s.committed ? ' including the 300 cr commitment bonus' : ''}. Mara: kettle's on.`);
  } else {
    const why = !onCentre ? 'you touched down among the frozen boats'
      : !lowEnough ? 'you sailed over the threshold too high and ran out of ice'
      : 'the bent ski strut folded exactly as advertised';
    earnFeat(s, 'Frozen Fleet Friend');
    finishSortie(s, false, 'A HARD ARRIVAL',
      `Mara winces over the radio: ${why}. The clinic team still gets the plasma, ` +
      'carried in by snowmobile, and the mechanics get a long night.');
  }
}

export function finishSortie(s, ok, title, text) {
  s.sortiesFlown = Math.max(s.sortiesFlown, s.sortieIdx + 1);
  s.endTitle = title; s.endText = text; s.won = ok;
  if (s.sortieIdx >= SORTIES.length - 1) {
    s.mode = 'end';
    earnFeat(s, 'Last Cold Chain');
    if (ok) earnFeat(s, 'Mara Approves');
  } else {
    s.mode = 'shop';
    s.shopNote = `Sortie ${s.sortieIdx + 1} of 9 done. Spend credits, then press ENTER for ` +
      `“${SORTIES[s.sortieIdx + 1].name}”.`;
  }
}
