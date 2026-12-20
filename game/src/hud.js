// COLDCHAIN instruments and panels, rewritten for the post-open revision.
// The rule of this file: if a number is printed, the model charges it. The
// forecast rows come straight from model.forecast(), the cradle panel from
// model.cradleForecast() — temperature, integrity decay and the exact heater
// gain — and the PLAN line is arithmetic on live state, never decoration.

import {
  W, H, rr, panel, txt, clamp, fmtClock, fmtNum,
  SORTIES, DAMAGE, RADIO, TOTALS,
} from './data.js';
import { forecast, aircraft, cradleForecast } from './model.js';

const LEFT_X = 14, LEFT_W = 332;
const RIGHT_X = 934, RIGHT_W = 332;

export function drawHud(c, s) {
  paintTopBar(c, s);
  paintGoals(c, s);
  const belowDamage = paintDamage(c, s);
  paintCradle(c, s, belowDamage + 8);
  paintThreatAndForecast(c, s);
  paintRadioPlanGauges(c, s);
  if (s.messageT > 0 && s.message) {
    c.font = '800 15px system-ui, sans-serif';
    const w = Math.min(W - 80, c.measureText(s.message).width + 38);
    panel(c, W / 2 - w / 2, 498, w, 34, 'rgba(6,34,40,0.94)', '#2ee6c8');
    txt(c, s.message, W / 2, 520, 15, '#b8f5e6', 800, 'center');
  }
}

function paintTopBar(c, s) {
  const def = SORTIES[s.sortieIdx];
  const g = c.createLinearGradient(0, 0, 0, 66);
  g.addColorStop(0, 'rgba(3,12,24,0.95)');
  g.addColorStop(1, 'rgba(3,12,24,0.45)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 66);
  txt(c, `SORTIE ${s.sortieIdx + 1}/9 · ${def.name.toUpperCase()}`,
    18, 31, 24, '#ffffff', 800);
  txt(c, `${aircraft(s).name} · ${def.dest} · PLASMA ${s.plasmaDelivered}/9 DELIVERED`,
    18, 54, 12.5, '#9fd4ec', 700);
  const urgent = s.stormLeft < 90;
  txt(c, 'WHITEOUT CLOSES STRIP IN', W / 2, 20, 12.5,
    urgent ? '#ff9d8a' : '#ffd27d', 800, 'center');
  txt(c, fmtClock(s.stormLeft), W / 2, 57, 36,
    urgent ? '#ff5040' : '#ffb13d', 800, 'center');
  txt(c, `SCORE ${fmtNum(s.score)}`, W - 18, 31, 24, '#5dffc8', 800, 'right');
  txt(c, `${fmtNum(s.credits)} CR · FEATS ${s.featsEarned.length}/${TOTALS.feats} · REFITS ${s.refitsOwned.length}/${TOTALS.refits}`,
    W - 18, 54, 12.5, '#9fd4ec', 700, 'right');
}

function paintGoals(c, s) {
  const done = s.goals.filter(g => g.done).length;
  panel(c, LEFT_X, 74, LEFT_W, 108);
  txt(c, `GOALS ${done}/3`, LEFT_X + 16, 100, 17, '#ffffff', 800);
  txt(c, `STAGE ${s.stage + 1}/3`, LEFT_X + LEFT_W - 16, 100, 13,
    '#8fd8ff', 800, 'right');
  s.goals.forEach((goal, i) => {
    const y = 126 + i * 19;
    rr(c, LEFT_X + 16, y - 12, 15, 15, 4);
    c.fillStyle = goal.done ? '#2fbf71' : 'rgba(120,170,200,0.25)';
    c.fill();
    if (goal.done) txt(c, '✓', LEFT_X + 23.5, y, 12, '#ffffff', 800, 'center');
    txt(c, goal.label, LEFT_X + 40, y, 14,
      goal.done ? '#a8e6c3' : '#eaf6ff', 700);
    txt(c, `+${fmtNum(goal.pts)}`, LEFT_X + LEFT_W - 16, y, 13,
      '#ffd27d', 800, 'right');
  });
}

// Damage is a list of consequences, not a health bar. Returns the y below it.
function paintDamage(c, s) {
  const keys = Object.keys(s.damage);
  const h = keys.length ? 34 + keys.length * 36 : 62;
  const y0 = 190;
  panel(c, LEFT_X, y0, LEFT_W, h, 'rgba(34,16,10,0.86)', 'rgba(255,177,61,0.55)');
  txt(c, '⚠ DAMAGE — WHAT IT DOES TO YOU', LEFT_X + 16, y0 + 24, 14.5,
    '#ffb13d', 800);
  if (!keys.length) {
    txt(c, 'Airframe clean. The ice has not bitten yet.', LEFT_X + 16,
      y0 + 47, 13.5, '#c9ecf5', 600);
  }
  keys.forEach((key, i) => {
    const d = DAMAGE[key];
    const y = y0 + 48 + i * 36;
    txt(c, d.title, LEFT_X + 16, y, 14, '#ffffff', 800);
    txt(c, `→ ${d.effect}`, LEFT_X + 16, y + 17, 12.5, '#ffd9a0', 600);
    txt(c, `${d.repair} cr`, LEFT_X + LEFT_W - 16, y + 17, 12, '#ff9d8a', 700, 'right');
  });
  return y0 + h;
}

// The cold chain, priced: where the cradle sits, how fast integrity bleeds,
// what it will be worth on the ice, and exactly what one heater pack buys.
function paintCradle(c, s, y0) {
  const cf = cradleForecast(s);
  const h = 126;
  panel(c, LEFT_X, y0, LEFT_W, h, 'rgba(5,26,32,0.88)',
    cf.inBand ? 'rgba(46,230,200,0.6)' : 'rgba(255,177,61,0.65)');
  txt(c, '❄ PLASMA COLD CHAIN', LEFT_X + 16, y0 + 24, 15, '#2ee6c8', 800);
  txt(c, `${cf.tempC.toFixed(1)}°C`, LEFT_X + LEFT_W - 16, y0 + 27, 22,
    cf.inBand ? '#2ee6c8' : '#ffb13d', 800, 'right');
  txt(c, cf.inBand
    ? `in band 2–6°C · ambient ${cf.ambientC.toFixed(0)}°C outside`
    : `OUT OF BAND 2–6°C · ambient ${cf.ambientC.toFixed(0)}°C outside`,
  LEFT_X + 16, y0 + 44, 12.5, cf.inBand ? '#a8e6d8' : '#ffd9a0', 700);
  // integrity bar with the projected landing mark
  const barX = LEFT_X + 16, barW = LEFT_W - 32, barY = y0 + 54;
  rr(c, barX, barY, barW, 13, 6);
  c.fillStyle = 'rgba(120,170,200,0.3)'; c.fill();
  rr(c, barX, barY, barW * clamp(cf.integrity / 100, 0, 1), 13, 6);
  c.fillStyle = cf.integrity > 80 ? '#2ee6c8'
    : cf.integrity > 55 ? '#ffb13d' : '#ff5040';
  c.fill();
  const landX = barX + barW * clamp(cf.landIntegrity / 100, 0, 1);
  c.fillStyle = '#ffffff';
  c.fillRect(landX - 1.5, barY - 3, 3, 19);
  txt(c, `integrity ${cf.integrity.toFixed(0)}% · −${cf.decayPerMin.toFixed(1)}%/min`,
    barX, barY + 29, 12.5, '#eaf6ff', 700);
  txt(c, `▼ lands ${cf.landIntegrity.toFixed(0)}% = +${fmtNum(cf.landPay)} cr`,
    barX + barW, barY + 29, 12.5, '#ffd27d', 800, 'right');
  const gain = cf.heatedPay - cf.landPay;
  txt(c, `HEATER ×${s.heaters}  [1] cradle →4.0°C: lands ${cf.heatedIntegrity.toFixed(0)}% (+${fmtNum(gain)} cr)`,
    barX, y0 + h - 24, 12.5, s.heaters ? '#8fe8d8' : '#7d94a6', 700);
  txt(c, s.damage.static
    ? '[2] thaw static port · altimeter true again'
    : '[2] static port already clear — pack saved',
  barX, y0 + h - 7, 12.5, '#9fd4ec', 600);
}

function paintThreatAndForecast(c, s) {
  // nearest threat first: the fog bank on final, else the whiteout itself
  const cell = s.fogCells
    .filter(f => f.along > s.plane.along)
    .sort((a, b) => a.along - b.along)[0];
  panel(c, RIGHT_X, 74, RIGHT_W, 62, 'rgba(40,20,8,0.88)',
    'rgba(255,154,60,0.6)');
  txt(c, 'NEAREST THREAT', RIGHT_X + 16, 96, 12, '#ff9a3c', 800);
  if (cell) {
    txt(c, `FOG BANK ${(cell.along - s.plane.along).toFixed(1)} NM · ON FINAL`,
      RIGHT_X + 16, 118, 16.5, '#ffffff', 800);
    txt(c, `Counter: climb [C] over it, or thread below ${(cell.altFt + 250).toLocaleString('en-US')} ft`,
      RIGHT_X + 16, 134 - 2, 12, '#ffd9a0', 600);
  } else {
    txt(c, `WHITEOUT · STRIP SHUTS ${fmtClock(s.stormLeft)}`,
      RIGHT_X + 16, 118, 16.5, '#ffffff', 800);
    txt(c, 'Counter: land now, or divert [X] while it is open',
      RIGHT_X + 16, 132, 12, '#ffd9a0', 600);
  }
  // four ways out, every row a real key, priced by the model this frame
  const rows = forecast(s);
  const y0 = 144, rowH = 62;
  panel(c, RIGHT_X, y0, RIGHT_W, 30 + rows.length * rowH + 8);
  txt(c, 'FORECAST — 4 WAYS OUT, PRICED EXACTLY', RIGHT_X + 16, y0 + 21,
    13.5, '#ffffff', 800);
  rows.forEach((row, i) => {
    const y = y0 + 38 + i * rowH;
    if (i > 0) {
      c.fillStyle = 'rgba(140,220,255,0.16)';
      c.fillRect(RIGHT_X + 14, y - 14, RIGHT_W - 28, 1.4);
    }
    rr(c, RIGHT_X + 14, y - 13, 30, 20, 6);
    c.fillStyle = row.color; c.fill();
    txt(c, row.key, RIGHT_X + 29, y + 2, 14, '#0a1a2e', 800, 'center');
    txt(c, row.title, RIGHT_X + 52, y + 2, 14.5, row.color, 800);
    txt(c, row.lines[0], RIGHT_X + 16, y + 22, 12.5, '#eaf6ff', 700);
    txt(c, row.lines[1], RIGHT_X + 16, y + 39, 12, '#9fd4ec', 600);
  });
}

function gauge(c, cx, cy, label, value, sub, frac, colour) {
  c.beginPath();
  c.arc(cx, cy, 25, Math.PI * 0.75, Math.PI * 2.25);
  c.strokeStyle = 'rgba(120,170,200,0.3)'; c.lineWidth = 6; c.stroke();
  c.beginPath();
  c.arc(cx, cy, 25, Math.PI * 0.75,
    Math.PI * 0.75 + Math.PI * 1.5 * clamp(frac, 0, 1));
  c.strokeStyle = colour; c.lineWidth = 6; c.stroke();
  txt(c, value, cx, cy + 4, 16.5, '#ffffff', 800, 'center');
  if (sub) txt(c, sub, cx, cy + 17, 8, colour, 800, 'center');
  txt(c, label, cx, cy + 41, 10.5, '#9fd4ec', 800, 'center');
}

function paintRadioPlanGauges(c, s) {
  const p = s.plane;
  const cf = cradleForecast(s);
  // Mara on the radio, controls beside her
  panel(c, 14, 546, 636, 48);
  txt(c, `RADIO · ${RADIO.name} · ${RADIO.post}:`, 30, 566, 12, '#8fd8ff', 800);
  txt(c, s.radioText, 30, 586, 14.5, '#ffffff', 600);
  panel(c, 662, 546, 604, 48);
  txt(c, '←→ roll · ↑↓ pitch · W/S throttle · F flaps · 1/2 heater packs',
    678, 566, 13, '#c9ecf5', 700);
  txt(c, 'V press on · X divert · C climb · J jettison mail · P pause · H help',
    678, 586, 13, '#c9ecf5', 700);
  // PLAN: action → consequence → objective, all live numbers
  const distStrip = Math.max(0, s.courseLen - p.along);
  const touchKt = Math.round(p.speedKt - (s.flaps ? 14 : 6));
  panel(c, 14, 600, W - 28, 29, 'rgba(8,30,44,0.92)', 'rgba(93,255,200,0.5)');
  txt(c, 'PLAN', 30, 620, 15, '#5dffc8', 800);
  txt(c, `Hold ${Math.round(p.heading)}° → sink ${Math.abs(Math.round(p.vsiFpm))} fpm → ` +
    `touch ~${touchKt} kt on the ice → cradle lands ${cf.landIntegrity.toFixed(0)}% ` +
    `(+${fmtNum(cf.landPay)} cr) · strip shuts in ${fmtClock(s.stormLeft)} · ` +
    `${distStrip.toFixed(1)} NM to threshold`,
  82, 620, 15, '#ffffff', 700);
  // eight instruments; the altimeter lies when the static port is iced
  const indicatedAlt = p.altFt + (s.damage.static ? 140 : 0);
  const cy = 662;
  const gauges = [
    ['AIRSPEED KT', `${Math.round(p.speedKt)}`,
      s.damage.propR ? 'PROP 71%' : '', p.speedKt / 180, '#5dffc8'],
    ['ALTITUDE FT', fmtNum(indicatedAlt),
      s.damage.static ? 'READS +140' : '', indicatedAlt / 4200, '#8fd8ff'],
    ['HEADING', `${Math.round(p.heading)}°`, 'STRIP 318°',
      (p.heading - 270) / 90, '#c9a8ff'],
    ['VERT FPM', `${Math.round(p.vsiFpm)}`, '',
      0.5 + p.vsiFpm / 4000, '#ffd27d'],
    ['FUEL KG', `${Math.round(s.fuelKg)}`, s.fuelKg < 220 ? 'LOW' : '',
      s.fuelKg / 820, s.fuelKg < 220 ? '#ff5040' : '#7dffb0'],
    ['THROTTLE', `${Math.round(p.throttle * 100)}%`,
      s.damage.propR ? 'THRUST −16%' : '', p.throttle, '#ffb13d'],
    ['WIND KT', `${s.windKt}`, 'CROSS →', s.windKt / 36, '#8fd8ff'],
    ['WHITEOUT', fmtClock(s.stormLeft), 'TO CLOSE',
      s.stormLeft / 330, s.stormLeft < 110 ? '#ff5040' : '#ffb13d'],
  ];
  gauges.forEach(([label, value, sub, frac, colour], i) => {
    gauge(c, 92 + i * 156, cy, label, value, sub, frac, colour);
  });
  txt(c, `${TOTALS.sorties} SORTIES · ${TOTALS.stages} STAGES · ${TOTALS.aircraft} AIRCRAFT · ` +
    `${TOTALS.refits} REFITS · ${TOTALS.feats} FEATS · ONE WHITEOUT`,
  W / 2, 717, 12.5, '#ffb13d', 800, 'center');
}

function centredLines(c, lines, cx, y, size, colour, step = 22, weight = 600) {
  lines.forEach((line, i) => {
    txt(c, line, cx, y + i * step, size, colour, weight, 'center');
  });
  return y + lines.length * step;
}

export function drawTitle(c, s) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(3,10,22,0.42)');
  g.addColorStop(0.55, 'rgba(3,10,22,0.10)');
  g.addColorStop(1, 'rgba(3,10,22,0.55)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  txt(c, 'COLDCHAIN', W / 2, 128, 92, '#ffffff', 800, 'center');
  txt(c, 'PLASMA RUN TO PORT AILA', W / 2, 166, 27, '#2ee6c8', 800, 'center');
  txt(c, 'Nine polar-night runs. One ice strip. One whiteout that does not negotiate.',
    W / 2, 196, 16.5, '#dff2ff', 600, 'center');
  panel(c, W / 2 - 392, 486, 784, 148);
  centredLines(c, [
    'Thread two beacon gates, then land the plasma before the strip shuts.',
    'The cradle must stay 2–6 °C: integrity bleeds out of band, heater packs are scarce,',
    'and Sanna Ivers in the orange Foxbat wants the +400 cr first-touch bonus.',
    'Every forecast row is a real key — V press · X divert · C climb · J jettison —',
    'priced exactly from live state. Damage always states its consequence.',
  ], W / 2, 520, 15.5, '#eaf6ff', 24);
  const blink = Math.sin(s.time * 3.2) > -0.25;
  if (blink) {
    txt(c, 'PRESS ENTER — FIRST ICE', W / 2, 676, 24, '#ffd27d', 800, 'center');
  }
  txt(c, `${TOTALS.sorties} SORTIES · ${TOTALS.stages} STAGES · ${TOTALS.aircraft} AIRCRAFT · ` +
    `${TOTALS.refits} REFITS · ${TOTALS.feats} FEATS`,
  W / 2, 706, 13, '#9fd4ec', 800, 'center');
}

export function drawShop(c, s, refits, aircraftList) {
  c.fillStyle = 'rgba(3,10,22,0.62)';
  c.fillRect(0, 0, W, H);
  panel(c, 90, 56, W - 180, 560);
  txt(c, 'THE HANGAR — REFITS & AIRCRAFT', 126, 102, 27, '#ffffff', 800);
  txt(c, `${fmtNum(s.credits)} CR · SCORE ${fmtNum(s.score)} · PLASMA ${s.plasmaDelivered}/9`,
    W - 126, 102, 16, '#5dffc8', 800, 'right');
  txt(c, s.shopNote, 126, 130, 15, '#ffd27d', 600);
  refits.forEach(([name, cost, effect], i) => {
    const col = i < 10 ? 0 : 1;
    const x = 126 + col * 548;
    const y = 168 + (i % 10) * 33;
    const owned = s.refitsOwned.includes(i);
    rr(c, x, y - 16, 30, 22, 6);
    c.fillStyle = owned ? '#2fbf71' : 'rgba(120,170,200,0.3)';
    c.fill();
    txt(c, String.fromCharCode(65 + i), x + 15, y, 14,
      owned ? '#ffffff' : '#dff2ff', 800, 'center');
    txt(c, name, x + 40, y, 15, owned ? '#a8e6c3' : '#ffffff', 700);
    txt(c, owned ? 'FITTED' : `${cost} cr`, x + 300, y, 13.5,
      owned ? '#2fbf71' : '#ffd27d', 800, 'right');
    txt(c, effect, x + 40, y + 16, 11.5, '#9fd4ec', 600);
  });
  const ay = 522;
  txt(c, 'AIRCRAFT — press 1–4:', 126, ay, 15, '#8fd8ff', 800);
  aircraftList.forEach((ac, i) => {
    const x = 126 + i * 272;
    const locked = !s.unlockedAll && s.sortiesFlown < ac.unlock;
    const chosen = s.aircraftIdx === i;
    rr(c, x, ay + 12, 256, 58, 10);
    c.fillStyle = chosen ? 'rgba(46,230,200,0.18)' : 'rgba(120,170,200,0.12)';
    c.fill();
    c.strokeStyle = chosen ? '#2ee6c8' : 'rgba(140,220,255,0.35)';
    c.lineWidth = 1.6; c.stroke();
    txt(c, `${i + 1} · ${ac.name}`, x + 14, ay + 38, 15,
      locked ? '#7d94a6' : '#ffffff', 800);
    txt(c, locked ? `unlocks after sortie ${ac.unlock}` : ac.role,
      x + 14, ay + 58, 12, '#9fd4ec', 600);
  });
  txt(c, 'ENTER — next sortie', W / 2, 660, 20, '#ffd27d', 800, 'center');
}

export function drawEnd(c, s) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(3,10,22,0.38)');
  g.addColorStop(1, 'rgba(3,10,22,0.66)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  txt(c, s.won ? 'THE CHAIN HELD' : 'THE ICE DECIDES', W / 2, 118, 54,
    s.won ? '#5dffc8' : '#ffb13d', 800, 'center');
  txt(c, s.endTitle, W / 2, 156, 24, '#ffffff', 800, 'center');
  panel(c, W / 2 - 420, 186, 840, 252);
  // wrap the debrief by hand-measured words
  const words = s.endText.split(' ');
  const lines = [];
  let line = '';
  c.font = '600 17px system-ui, sans-serif';
  for (const word of words) {
    if (c.measureText(`${line} ${word}`).width > 760 && line) {
      lines.push(line); line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  centredLines(c, lines, W / 2, 228, 17, '#eaf6ff', 26);
  const stats = [
    [`SCORE ${fmtNum(s.score)}`, '#5dffc8'],
    [`PLASMA ${s.plasmaDelivered}/9 DELIVERED`, '#2ee6c8'],
    [`FEATS ${s.featsEarned.length}/${TOTALS.feats}`, '#ffd27d'],
    [`REFITS ${s.refitsOwned.length}/${TOTALS.refits}`, '#8fd8ff'],
    [`${fmtNum(s.credits)} CR IN THE TIN`, '#ffffff'],
  ];
  stats.forEach(([text, colour], i) => {
    txt(c, text, W / 2, 330 + i * 24, 16.5, colour, 800, 'center');
  });
  if (s.featsEarned.length) {
    txt(c, s.featsEarned.slice(-6).join(' · '), W / 2, 468, 13.5,
      '#c9a8ff', 700, 'center');
  }
  txt(c, 'Mara Lindqvist, Port Aila Tower: “Kettle is on. Same time tomorrow?”',
    W / 2, 528, 16, '#dff2ff', 600, 'center');
  if (Math.sin(s.time * 3.2) > -0.25) {
    txt(c, 'PRESS ENTER — FLY THE CHAIN AGAIN', W / 2, 584, 22,
      '#ffd27d', 800, 'center');
  }
  txt(c, `${TOTALS.sorties} SORTIES · ${TOTALS.stages} STAGES · ${TOTALS.aircraft} AIRCRAFT · ` +
    `${TOTALS.refits} REFITS · ${TOTALS.feats} FEATS · ONE WHITEOUT`,
  W / 2, 700, 13, '#9fd4ec', 800, 'center');
}

export function drawHelp(c) {
  c.fillStyle = 'rgba(3,10,22,0.72)';
  c.fillRect(0, 0, W, H);
  panel(c, W / 2 - 380, 92, 760, 520);
  txt(c, 'HOW TO FLY THE COLD CHAIN', W / 2, 140, 27, '#ffffff', 800, 'center');
  const rows = [
    ['← → / A D', 'roll — bank turns you'],
    ['↑ ↓', 'pitch — climb and sink'],
    ['W / S', 'throttle'],
    ['Mouse hold + move', 'steer'],
    ['F', 'flaps — slower, sinkier, shorter roll'],
    ['1', 'heater pack on the plasma cradle (→4.0 °C, integrity saved)'],
    ['2', 'heater pack on the static port (altimeter true again)'],
    ['V', 'press on — commit, divert closes, +300 cr on the ice'],
    ['X', 'divert to mainland gravel — repair bill, plasma half pay'],
    ['C', 'climb over the fog — fuel and cradle integrity priced first'],
    ['J', 'jettison mail sacks — lighter, stall down, mail pay lost'],
    ['P / H / M / R', 'pause / help / mute / restart sortie'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 184 + i * 33;
    txt(c, key, W / 2 - 330, y, 15, '#2ee6c8', 800);
    txt(c, what, W / 2 - 120, y, 15, '#eaf6ff', 600);
  });
  txt(c, 'Keep the cradle 2–6 °C. Land before the whiteout. Beat Sanna if you can.',
    W / 2, 592, 15.5, '#ffd27d', 700, 'center');
}
