// COLDCHAIN scenery, painted fresh for the post-open revision.
// One inhabited polar-night harbour: aurora over the ridge, a lit town on both
// shores, the clinic team waiting at the threshold, the frozen fleet, Sanna's
// Foxbat on the same final, and the plasma cradle glowing under your belly
// with its temperature written on it. Everything semantic is drawn where it
// lives — threat tags carry distance, state and counter in the world itself.

import { W, H, rr, txt, clamp, lerp, hash, fmtClock } from './data.js';
import { cradleForecast } from './model.js';

const HORIZON_Y = 322;
const VP_X = 640;                       // strip vanishing point, centre frame

function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function disc(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
}
function glowDot(c, x, y, r, core, halo) {
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, halo); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r * 3.2, 0, Math.PI * 2); c.fill();
  disc(c, x, y, r, core);
}
function strokePath(c, pts, style, width, dash = []) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = style; c.lineWidth = width;
  c.setLineDash(dash); c.stroke(); c.setLineDash([]);
}

// A labelled pill in the world, with a leader line down to what it names.
export function worldTag(c, cx, cy, title, sub, accent, anchorX, anchorY) {
  c.font = '800 15px system-ui, sans-serif';
  const w = Math.max(c.measureText(title).width,
    c.measureText(sub).width * 0.92) + 30;
  const x = cx - w / 2, y = cy - 24;
  if (anchorX !== undefined) {
    strokePath(c, [[cx, cy + 24], [anchorX, anchorY]],
      'rgba(190,230,255,0.55)', 1.4, [4, 4]);
    disc(c, anchorX, anchorY, 3, accent);
  }
  rr(c, x, y, w, 48, 10);
  c.fillStyle = 'rgba(6,16,29,0.88)'; c.fill();
  c.strokeStyle = accent; c.lineWidth = 1.6; c.stroke();
  txt(c, title, cx, cy - 3, 15, '#ffffff', 800, 'center');
  txt(c, sub, cx, cy + 16, 12.5, '#b9dcf2', 600, 'center');
}

// Where a course object sits on screen, relative to your own aircraft.
export function screenPos(s, along, lat, altFt) {
  const ahead = Math.max(0.05, along - s.plane.along);
  const shrink = 1 / (1 + ahead * 0.72);
  return {
    x: VP_X + (lat - s.plane.lat) * 700 * shrink,
    y: 430 - (altFt - 1080) * 0.11 / (1 + ahead * 0.45),
    scale: shrink,
    ahead,
  };
}

function paintSky(c, s) {
  const g = c.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  g.addColorStop(0, '#04101f');
  g.addColorStop(0.55, '#0a2742');
  g.addColorStop(1, '#17506b');
  c.fillStyle = g;
  c.fillRect(0, 0, W, HORIZON_Y + 40);
  // stars, fixed by hash so they never swim
  for (let i = 0; i < 150; i++) {
    const x = hash(i * 3 + 1) * W;
    const y = hash(i * 7 + 2) * 250;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(s.time * 0.8 + i));
    c.fillStyle = `rgba(220,240,255,${(0.25 + hash(i) * 0.6) * tw})`;
    c.fillRect(x, y, hash(i * 5) > 0.85 ? 2.4 : 1.4, 1.4);
  }
  // moon, high over the clinic side of town
  glowDot(c, 452, 62, 17, '#f4f8ff', 'rgba(200,225,255,0.35)');
  disc(c, 444, 56, 14, 'rgba(160,190,220,0.35)');
  // aurora: three breathing ribbons, green over violet
  const bands = [
    ['rgba(64,255,170,0.20)', 58, 46],
    ['rgba(80,220,255,0.14)', 96, 60],
    ['rgba(170,110,255,0.12)', 140, 74],
  ];
  bands.forEach(([colour, baseY, amp], bi) => {
    c.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = baseY + Math.sin(x * 0.006 + s.time * 0.35 + bi * 1.7) * amp * 0.42
        + Math.sin(x * 0.017 - s.time * 0.2) * 9;
      if (x === -40) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = baseY + amp + Math.sin(x * 0.006 + s.time * 0.35 + bi * 1.7) * amp * 0.42;
      c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = colour;
    c.fill();
  });
}

function paintRidge(c, s) {
  // two snow ridges; the whiteout front eats the left one as the clock dies
  const eat = clamp(1 - s.stormLeft / 330, 0, 1);
  const ridge = (baseY, peak, seed, fill) => {
    const pts = [[-20, HORIZON_Y + 6]];
    for (let x = -20; x <= W + 20; x += 64) {
      pts.push([x, baseY - hash(seed + x) * peak]);
    }
    pts.push([W + 20, HORIZON_Y + 6]);
    poly(c, pts, fill);
  };
  ridge(318, 118, 11, '#123650');
  ridge(326, 72, 47, '#1b4a66');
  // snow caps catching aurora light
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 80 + hash(i * 13) * 30;
    const y = 318 - hash(11 + Math.round(x / 64) * 64) * 118;
    poly(c, [[x - 22, y + 16], [x, y - 2], [x + 22, y + 16]],
      'rgba(210,240,255,0.5)');
  }
  if (eat > 0.08) {
    const wallX = 60 + eat * 300;
    const g = c.createLinearGradient(0, 0, wallX + 190, 0);
    g.addColorStop(0, 'rgba(226,240,250,0.92)');
    g.addColorStop(0.75, `rgba(205,228,244,${0.35 + eat * 0.4})`);
    g.addColorStop(1, 'rgba(205,228,244,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-20, 120);
    for (let y = 120; y <= HORIZON_Y + 30; y += 36) {
      c.lineTo(wallX + Math.sin(y * 0.05 + s.time * 1.4) * 26, y);
    }
    c.lineTo(-20, HORIZON_Y + 30);
    c.closePath();
    c.fill();
  }
}

// One house with a snow roof, lit windows and chimney smoke. The town is
// awake because the clinic is waiting — every window says so.
function house(c, x, y, w, h, seed, s) {
  const walls = ['#274b63', '#31597a', '#3d4a6b', '#5b4632', '#6b3a3a'][seed % 5];
  c.fillStyle = walls;
  c.fillRect(x, y - h, w, h);
  poly(c, [[x - 3, y - h], [x + w / 2, y - h - w * 0.34], [x + w + 3, y - h]],
    '#d9ecf7');
  const cols = Math.max(1, Math.floor(w / 15));
  const rows = Math.max(1, Math.floor(h / 17));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (hash(seed * 31 + i * 7 + j * 13) < 0.28) continue;
      const warm = hash(seed + i + j * 3) > 0.3;
      c.fillStyle = warm ? 'rgba(255,196,92,0.95)' : 'rgba(170,225,255,0.9)';
      c.fillRect(x + 5 + i * 15, y - h + 7 + j * 17, 7, 9);
    }
  }
  if (hash(seed * 17) > 0.45) {
    const cx = x + w * (0.25 + hash(seed) * 0.5);
    c.fillStyle = '#22303d';
    c.fillRect(cx - 3, y - h - w * 0.3, 6, 12);
    for (let p = 0; p < 3; p++) {
      const t = (s.time * 0.24 + p / 3 + hash(seed * 3)) % 1;
      disc(c, cx + t * 16, y - h - w * 0.3 - 6 - t * 26, 3 + t * 6,
        `rgba(200,220,235,${0.34 * (1 - t)})`);
    }
  }
}

function paintTown(c, s) {
  // far-shore settlement row along the horizon, both sides of the strip
  for (let i = 0; i < 30; i++) {
    const x = 6 + i * 43 + hash(i * 19) * 12;
    if (x > 520 && x < 760) continue;              // keep the final clear
    const w = 26 + hash(i * 23) * 22;
    const h = 20 + hash(i * 29) * 30;
    house(c, x, HORIZON_Y + 14 + hash(i * 7) * 8, w, h, i + 3, s);
  }
  // nearer shore streets: bigger houses stepping down toward the ice
  const street = (x0, dir, seed0) => {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x = x0 + dir * (i * 52 + hash(seed0 + i) * 14);
      const y = 392 + t * 118 + hash(seed0 + i * 3) * 10;
      house(c, x, y, 40 + t * 34, 34 + t * 30, seed0 + i * 2, s);
    }
  };
  street(352, -1, 101);
  street(856, 1, 211);
  // harbour string lights sagging between poles along both quays
  const strings = (x0, x1, y) => {
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = lerp(x0, x1, t);
      const yy = y + Math.sin(t * Math.PI * 4) * 7 + t * 26;
      const cols = ['#ffd27d', '#7dffb0', '#8fd8ff', '#ff9d8a'];
      glowDot(c, x, yy, 2.1, cols[i % 4], 'rgba(255,210,125,0.30)');
    }
  };
  strings(30, 470, 386);
  strings(810, 1252, 386);
  // street lamps marching to the threshold
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const lx = lerp(468, 556, t), rx = lerp(812, 724, t), y = lerp(398, 512, t);
    for (const x of [lx, rx]) {
      strokePath(c, [[x, y], [x, y - 26 - t * 16]], '#16283a', 3);
      glowDot(c, x, y - 29 - t * 16, 3.4, '#ffe2a8', 'rgba(255,200,100,0.4)');
    }
  }
}

function paintLighthouse(c, s) {
  const x = 382, baseY = 448;
  // sweeping beam first, so the tower stands in front of it
  const ang = Math.sin(s.time * 0.45) * 0.5 - 0.18;
  const bx = x + Math.cos(ang) * 330, by = baseY - 118 + Math.sin(ang) * 330;
  const g = c.createLinearGradient(x, baseY - 118, bx, by);
  g.addColorStop(0, 'rgba(255,240,190,0.34)');
  g.addColorStop(1, 'rgba(255,240,190,0)');
  poly(c, [[x, baseY - 118], [bx, by - 26], [bx, by + 26]], g);
  for (let i = 0; i < 5; i++) {
    const w = 30 - i * 3.4, y = baseY - i * 24;
    c.fillStyle = i % 2 ? '#e8f2f8' : '#c8452e';
    c.fillRect(x - w / 2, y - 24, w, 24);
  }
  c.fillStyle = '#1b2c3d';
  c.fillRect(x - 11, baseY - 138, 22, 18);
  glowDot(c, x, baseY - 129, 6, '#fff3c4', 'rgba(255,235,170,0.55)');
  poly(c, [[x - 15, baseY - 138], [x, baseY - 154], [x + 15, baseY - 138]],
    '#24384c');
  txt(c, 'AILA LIGHT', x, baseY + 16, 10.5, 'rgba(190,225,245,0.85)', 700, 'center');
}

function paintIceAndStrip(c, s) {
  // frozen sound: blue ice, pressure ridges, cracks radiating from the strip
  const g = c.createLinearGradient(0, HORIZON_Y, 0, H);
  g.addColorStop(0, '#2c5d7d');
  g.addColorStop(0.4, '#1d4562');
  g.addColorStop(1, '#122f47');
  c.fillStyle = g;
  c.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);
  for (let i = 0; i < 46; i++) {
    const x = hash(i * 37) * W, y = HORIZON_Y + 14 + hash(i * 41) * 330;
    const len = 26 + hash(i * 43) * 90;
    strokePath(c, [[x, y], [x + len, y + (hash(i) - 0.5) * 22]],
      `rgba(190,230,250,${0.10 + hash(i * 3) * 0.16})`, 1.4);
  }
  for (let i = 0; i < 12; i++) {                    // pressure-ridge rubble
    const x = 40 + hash(i * 53) * 1200, y = 430 + hash(i * 59) * 150;
    if (x > 430 && x < 850) continue;
    poly(c, [[x - 18, y], [x - 4, y - 12 - hash(i) * 10], [x + 12, y - 4],
      [x + 20, y]], 'rgba(205,235,250,0.5)');
  }
  // the ice strip itself, threshold wide in the foreground
  const nearY = 648, farY = HORIZON_Y + 16;
  const halfNear = 252, halfFar = 34;
  poly(c, [[VP_X - halfFar, farY], [VP_X + halfFar, farY],
    [VP_X + halfNear, nearY], [VP_X - halfNear, nearY]], '#7fa8bf');
  poly(c, [[VP_X - halfFar + 8, farY], [VP_X + halfFar - 8, farY],
    [VP_X + halfNear - 26, nearY], [VP_X - halfNear + 26, nearY]], '#93b9cc');
  // centreline dashes and threshold bars, shrinking with distance
  for (let i = 0; i < 9; i++) {
    const t = i / 9, t2 = t + 0.045;
    const y1 = lerp(nearY, farY, t * t), y2 = lerp(nearY, farY, t2 * t2);
    const wdt = lerp(9, 2, t);
    c.fillStyle = 'rgba(245,250,255,0.85)';
    c.fillRect(VP_X - wdt / 2, y2, wdt, Math.max(2, y1 - y2));
  }
  for (let i = -3; i <= 3; i++) {
    c.fillStyle = '#f4f9fc';
    c.fillRect(VP_X + i * 34 - 9, 512, 18, 34);
  }
  txt(c, '09', VP_X, 586, 34, 'rgba(244,249,252,0.9)', 800, 'center');
  // edge lights age with the whiteout clock: green, amber, then red
  const lamp = s.stormLeft > 260 ? '#51ff9a' : s.stormLeft > 110 ? '#ffb13d' : '#ff5040';
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const y = lerp(nearY - 8, farY + 4, t * t);
    const half = lerp(halfNear, halfFar, t * t) + 10;
    const r = lerp(5.5, 2, t);
    const blink = (Math.floor(s.time * 2) + i) % 2 === 0;
    glowDot(c, VP_X - half, y, r, lamp, 'rgba(255,190,90,0.35)');
    glowDot(c, VP_X + half, y, r, blink ? lamp : '#ffe9c4',
      'rgba(255,190,90,0.35)');
  }
  // windsock at the threshold, streaming hard in the katabatic flow
  const wx = 872, wy = 540;
  strokePath(c, [[wx, wy], [wx, wy - 58]], '#16283a', 4);
  const flap = Math.sin(s.time * 7) * 5;
  poly(c, [[wx, wy - 58], [wx + 52, wy - 50 + flap], [wx + 52, wy - 40 + flap],
    [wx, wy - 46]], '#ff7a3c');
  poly(c, [[wx + 17, wy - 55], [wx + 34, wy - 52 + flap * 0.7],
    [wx + 34, wy - 43 + flap * 0.7], [wx + 17, wy - 44]], '#f4f9fc');
}

function boat(c, x, y, sc, seed, s) {
  poly(c, [[x - 44 * sc, y], [x + 44 * sc, y], [x + 30 * sc, y + 17 * sc],
    [x - 30 * sc, y + 17 * sc]], seed % 2 ? '#5b3a2e' : '#2e4a5e');
  c.fillStyle = '#d9ecf7';
  c.fillRect(x - 44 * sc, y - 4 * sc, 88 * sc, 5 * sc);
  c.fillStyle = '#e8eef2';
  c.fillRect(x - 12 * sc, y - 24 * sc, 30 * sc, 20 * sc);
  c.fillStyle = 'rgba(255,196,92,0.95)';
  c.fillRect(x - 6 * sc, y - 19 * sc, 8 * sc, 8 * sc);
  c.fillRect(x + 6 * sc, y - 19 * sc, 8 * sc, 8 * sc);
  strokePath(c, [[x + 24 * sc, y], [x + 24 * sc, y - 62 * sc]], '#1c2c3a', 3 * sc);
  strokePath(c, [[x + 24 * sc, y - 58 * sc], [x - 36 * sc, y - 6 * sc],
    [x + 40 * sc, y - 6 * sc]], 'rgba(190,220,240,0.5)', 1.2);
  const blink = Math.sin(s.time * 2.4 + seed * 2) > 0.4;
  if (blink) glowDot(c, x + 24 * sc, y - 64 * sc, 3 * sc, '#ff5040',
    'rgba(255,80,64,0.4)');
}

function paintFleetAndClinic(c, s) {
  // fishing fleet frozen in on both sides of the final
  boat(c, 128, 528, 1.05, 3, s);
  boat(c, 262, 566, 1.3, 5, s);
  boat(c, 66, 596, 1.5, 8, s);
  boat(c, 1152, 528, 1.05, 4, s);
  boat(c, 1018, 570, 1.3, 6, s);
  boat(c, 1216, 600, 1.5, 9, s);
  boat(c, 452, 468, 0.7, 12, s);
  boat(c, 828, 468, 0.7, 14, s);
  // the clinic at the threshold, cross lit, team already outside
  const cx = 428, cy = 540;
  c.fillStyle = '#e9f1f6';
  c.fillRect(cx - 52, cy - 56, 104, 56);
  poly(c, [[cx - 58, cy - 56], [cx, cy - 82], [cx + 58, cy - 56]], '#b03a2e');
  disc(c, cx, cy - 38, 15, '#ffffff');
  c.fillStyle = '#d43a2a';
  c.fillRect(cx - 3.5, cy - 49, 7, 22);
  c.fillRect(cx - 11, cy - 41.5, 22, 7);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = 'rgba(255,205,110,0.95)';
    c.fillRect(cx - 44 + i * 26, cy - 20, 13, 14);
  }
  txt(c, 'AILA CLINIC', cx, cy + 16, 12, '#dff2ff', 800, 'center');
  // snowmobile with headlamp + waving crew beside the threshold bars
  const sx = 548, sy = 540;
  glowDot(c, sx + 34, sy - 12, 5, '#fff3c4', 'rgba(255,240,190,0.5)');
  poly(c, [[sx - 30, sy], [sx + 34, sy], [sx + 22, sy - 16], [sx - 14, sy - 16]],
    '#c8452e');
  c.fillStyle = '#16283a';
  c.fillRect(sx - 34, sy, 74, 7);
  for (let i = 0; i < 4; i++) {
    const px = 596 + i * 26, py = 544;
    const wave = Math.sin(s.time * 5 + i * 1.4) * 6;
    disc(c, px, py - 26, 6, '#f2c9a0');
    strokePath(c, [[px, py - 20], [px, py]], ['#ffd27d', '#7dffb0', '#8fd8ff',
      '#ff9d8a'][i], 7);
    strokePath(c, [[px, py - 17], [px + 11, py - 30 + wave]], '#f2c9a0', 3.4);
    strokePath(c, [[px, py - 17], [px - 10, py - 8]], '#f2c9a0', 3.4);
  }
  // ambulance sled + crates of mail waiting on the ice, right of threshold
  c.fillStyle = '#e9f1f6';
  c.fillRect(742, 512, 62, 30);
  c.fillStyle = '#d43a2a';
  c.fillRect(768, 518, 7, 18);
  c.fillRect(762.5, 523.5, 18, 7);
  c.fillStyle = '#8a6a42';
  c.fillRect(816, 524, 26, 20);
  c.fillRect(822, 506, 22, 18);
  txt(c, 'MAIL', 829, 538, 10, '#ffe9c4', 800, 'center');
}

// One twin on skis, seen from behind and slightly above. The hero gets the
// full treatment — frost, bent ski, glowing cradle — Sanna gets the same
// airframe in Foxbat orange at racing distance.
function paintTwin(c, x, y, sc, bank, palette, s, opts = {}) {
  c.save();
  c.translate(x, y);
  c.rotate(bank * 0.55);
  c.scale(sc, sc);
  const { body, stripe, dark } = palette;
  // tailplane and fin behind the fuselage
  poly(c, [[-132, -56], [132, -56], [108, -36], [-108, -36]], stripe);
  poly(c, [[-14, -50], [0, -110], [16, -50]], stripe);
  disc(c, 0, -104, 4, Math.sin(s.time * 6) > 0 ? '#ff5040' : '#7a2018');
  // main wing, gently swept, nav lights at the tips
  poly(c, [[-242, 12], [-56, -20], [56, -20], [242, 12], [226, 34], [-226, 34]],
    body);
  poly(c, [[-242, 12], [-56, -20], [56, -20], [242, 12], [238, 20], [-238, 20]],
    stripe);
  glowDot(c, -238, 20, 4.5, '#ff5040', 'rgba(255,80,64,0.45)');
  glowDot(c, 238, 20, 4.5, '#51ff9a', 'rgba(81,255,154,0.45)');
  // engine nacelles with spinning prop discs
  for (const side of [-1, 1]) {
    const nx = side * 130;
    const weak = opts.weakRight && side === 1;
    c.beginPath();
    c.ellipse(nx, 18, 30, 46, 0, 0, Math.PI * 2);
    c.fillStyle = body; c.fill();
    c.strokeStyle = dark; c.lineWidth = 2; c.stroke();
    const discR = weak ? 40 : 47;
    c.beginPath();
    c.ellipse(nx, -26, discR, 13, 0, 0, Math.PI * 2);
    c.fillStyle = weak ? 'rgba(255,177,61,0.20)' : 'rgba(220,240,255,0.16)';
    c.fill();
    c.strokeStyle = weak ? 'rgba(255,177,61,0.75)' : 'rgba(220,240,255,0.4)';
    c.lineWidth = 2; c.stroke();
    const spin = s.time * (weak ? 17 : 26) + side;
    for (let b = 0; b < 3; b++) {
      const a = spin + b * (Math.PI * 2 / 3);
      strokePath(c, [[nx, -26],
        [nx + Math.cos(a) * discR, -26 + Math.sin(a) * 12]],
        'rgba(30,44,58,0.65)', 4);
    }
    disc(c, nx, -26, 6, dark);
    // exhaust shimmer
    disc(c, nx + side * 20, 52, 7, 'rgba(200,225,245,0.20)');
  }
  // fuselage: rounded body, cheatline, cabin windows, clinic cross
  const fg = c.createLinearGradient(-58, 0, 58, 0);
  fg.addColorStop(0, dark);
  fg.addColorStop(0.35, body);
  fg.addColorStop(0.62, '#ffffff');
  fg.addColorStop(1, dark);
  c.beginPath();
  c.ellipse(0, 4, 58, 84, 0, 0, Math.PI * 2);
  c.fillStyle = fg; c.fill();
  c.strokeStyle = dark; c.lineWidth = 2.4; c.stroke();
  c.save();
  c.beginPath();
  c.ellipse(0, 4, 58, 84, 0, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = stripe;
  c.fillRect(-58, 28, 116, 13);
  // windshield, frost creeping from the corners when the damage says so
  c.beginPath();
  c.ellipse(0, -46, 36, 23, 0, 0, Math.PI * 2);
  c.fillStyle = '#9fd8f2'; c.fill();
  c.strokeStyle = dark; c.lineWidth = 2.4; c.stroke();
  if (opts.frost) {
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 7) * Math.PI * 2;
      const r = 12 + hash(i * 11) * 20;
      disc(c, Math.cos(a) * r, -46 + Math.sin(a) * r * 0.72,
        3 + hash(i * 13) * 7, 'rgba(245,252,255,0.75)');
    }
  }
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      rr(c, side * 38 - 6, -14 + i * 16, 12, 10, 4);
      c.fillStyle = 'rgba(255,214,140,0.95)'; c.fill();
    }
  }
  if (opts.hero) {
    disc(c, 0, 60, 14, '#ffffff');
    c.fillStyle = '#d43a2a';
    c.fillRect(-3, 50, 6, 20);
    c.fillRect(-10, 57, 20, 6);
    txt(c, opts.reg || '', 0, 86, 13, dark, 800, 'center');
  }
  c.restore();
  // plasma cradle slung under the belly, glowing with its own temperature:
  // teal in band, amber slipping, red when the chain is breaking
  if (opts.cradle) {
    const { tempC, integrity } = opts.cradle;
    const col = tempC >= 2 && tempC <= 6 ? '#2ee6c8'
      : integrity > 55 ? '#ffb13d' : '#ff5040';
    const pulse = 0.75 + 0.25 * Math.sin(s.time * 4);
    glowDot(c, 0, 96, 15, col, `${col}55`);
    rr(c, -32, 80, 64, 30, 9);
    c.fillStyle = '#17324a'; c.fill();
    c.strokeStyle = col; c.lineWidth = 2.4; c.stroke();
    // thermometer: band window with the mercury where the plasma sits
    rr(c, -22, 91, 44, 8, 4);
    c.fillStyle = 'rgba(120,170,200,0.4)'; c.fill();
    const bandX = -22 + ((2 + 8) / 16) * 44, bandW = (4 / 16) * 44;
    c.fillStyle = 'rgba(46,230,200,0.55)';
    c.fillRect(bandX, 91, bandW, 8);
    const markX = -22 + clamp((tempC + 8) / 16, 0, 1) * 44;
    c.fillStyle = col;
    c.fillRect(markX - 2, 88, 4, 14);
    txt(c, `${tempC.toFixed(1)}°C`, 0, 87, 12.5, '#ffffff', 800, 'center');
    void pulse;
  }
  // skis on struts; the left one bent when the damage table says so
  for (const side of [-1, 1]) {
    const bent = opts.bentSki && side === -1;
    const sx = side * 62, sy = 114;
    strokePath(c, [[side * 26, 62], [sx, sy - 8]], dark, 5);
    strokePath(c, [[side * 40, 30], [sx + side * 8, sy - 8]], dark, 4);
    c.save();
    c.translate(sx, sy);
    c.rotate(bent ? -0.16 : 0.02 * side);
    rr(c, -52, -5, 104, 10, 5);
    c.fillStyle = bent ? '#ffb13d' : '#dfeaf2'; c.fill();
    c.strokeStyle = dark; c.lineWidth = 1.8; c.stroke();
    poly(c, [[side * 52, -5], [side * 66, -14], [side * 52, 5]], '#dfeaf2');
    c.restore();
    if (bent) {
      strokePath(c, [[sx - 30, sy - 16], [sx - 52, sy - 34]],
        'rgba(255,177,61,0.9)', 2, [4, 3]);
    }
  }
  c.restore();
}

function paintGates(c, s) {
  if (s.mode !== 'fly') return;
  s.gates.forEach((gate, i) => {
    if (gate.done || gate.missed) return;
    const pos = screenPos(s, gate.along, gate.lat, gate.altFt);
    if (pos.ahead < 0.05) return;
    const r = clamp(150 * pos.scale, 26, 110);
    const isNext = i === s.nextGate;
    const col = isNext ? '#51ff9a' : 'rgba(140,200,240,0.7)';
    c.beginPath();
    c.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    c.strokeStyle = col; c.lineWidth = isNext ? 5 : 3;
    c.setLineDash(isNext ? [] : [8, 7]); c.stroke(); c.setLineDash([]);
    for (let b = 0; b < 8; b++) {
      const a = b * Math.PI / 4 + s.time * 0.7;
      glowDot(c, pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r, 3.4,
        col, 'rgba(81,255,154,0.35)');
    }
    txt(c, `GATE ${i + 1} · ${gate.altFt.toLocaleString('en-US')} FT`,
      pos.x, pos.y - r - 12, 13, '#dff6e8', 800, 'center');
    txt(c, `${pos.ahead.toFixed(1)} NM`, pos.x, pos.y + r + 20, 12,
      'rgba(200,235,255,0.9)', 700, 'center');
  });
}

function paintFog(c, s) {
  for (const cell of s.fogCells) {
    const pos = screenPos(s, cell.along, cell.lat, cell.altFt);
    const baseR = 130 * pos.scale + 40;
    for (let i = 0; i < 22; i++) {
      const ox = (hash(cell.seed + i * 3) - 0.5) * baseR * 2.6;
      const oy = (hash(cell.seed + i * 7) - 0.5) * baseR * 0.85
        + Math.sin(s.time * 0.6 + i) * 4;
      const r = baseR * (0.32 + hash(cell.seed + i * 11) * 0.4);
      const g = c.createRadialGradient(pos.x + ox, pos.y + oy, 0,
        pos.x + ox, pos.y + oy, r);
      g.addColorStop(0, 'rgba(214,233,246,0.25)');
      g.addColorStop(1, 'rgba(214,233,246,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(pos.x + ox, pos.y + oy, r, 0, Math.PI * 2); c.fill();
    }
  }
}

function paintRivalAndHero(c, s) {
  if (s.mode === 'end' || s.mode === 'shop') return;
  const flying = s.mode === 'fly';
  // Sanna first (she is ahead, so smaller), dashed race line to the threshold
  if (!s.rival.landed) {
    const rp = screenPos(s, s.rival.along, s.rival.lat, s.rival.altFt);
    rp.x += 38; rp.y -= 16;
    if (flying) {
      strokePath(c, [[rp.x, rp.y + 30], [VP_X + 26, 500]],
        'rgba(255,154,60,0.65)', 2, [7, 7]);
    }
    paintTwin(c, rp.x, rp.y, clamp(0.58 * rp.scale + 0.16, 0.22, 0.56),
      Math.sin(s.time * 0.9) * 0.14,
      { body: '#f2762e', stripe: '#ffd27d', dark: '#7a3a14' }, s, {});
    if (flying) {
      const gap = s.rival.along - s.plane.along;
      const gapTxt = gap >= 0
        ? `${gap.toFixed(1)} NM AHEAD` : `${Math.abs(gap).toFixed(1)} NM BEHIND`;
      worldTag(c, clamp(rp.x + 52, 668, 800), rp.y - 92,
        `SANNA IVERS — ${gapTxt}`,
        'Foxbat on final · first +400 cr', '#ff9a3c', rp.x, rp.y - 34);
    }
  }
  // you: large, centre frame, on final — never an opening state on the cover
  const heroX = VP_X + s.plane.lat * 90;
  const heroY = 418 - clamp((s.plane.altFt - 1100) * 0.012, -16, 26);
  const cf = cradleForecast(s);
  paintTwin(c, heroX, heroY, 1.0, s.plane.bank,
    { body: '#eaf3f9', stripe: '#1e7fa8', dark: '#274b63' }, s, {
      hero: true, reg: 'LN-AIL',
      weakRight: !!s.damage.propR, bentSki: !!s.damage.skiL,
      frost: !!s.damage.frost,
      cradle: { tempC: s.plasmaTempC, integrity: s.plasmaIntegrity },
    });
  if (!flying) return;
  // semantic labels pinned to the parts they describe, on dark pills so
  // they stay readable over fog, rival and ice alike
  const pill = (cx, cy, title, sub, colour) => {
    c.font = '800 13.5px system-ui, sans-serif';
    const w = Math.max(c.measureText(title).width,
      c.measureText(sub).width) + 22;
    rr(c, cx - w / 2, cy - 17, w, sub ? 38 : 24, 8);
    c.fillStyle = 'rgba(6,16,29,0.85)'; c.fill();
    c.strokeStyle = colour; c.lineWidth = 1.3; c.stroke();
    txt(c, title, cx, cy, 13.5, colour, 800, 'center');
    if (sub) txt(c, sub, cx, cy + 15, 11, '#ffe9c4', 700, 'center');
  };
  if (s.damage.propR) {
    pill(heroX + 186, heroY - 46, '71% PITCH', 'thrust −16%', '#ffb13d');
  }
  if (s.damage.skiL) {
    pill(heroX - 158, heroY + 88, 'BENT 9°', 'touch ≤92 kt', '#ffb13d');
  }
  if (s.damage.static) {
    pill(heroX - 196, heroY - 40, 'STATIC ICED', 'alt reads +140 ft', '#8fd8ff');
  }
  // cold-chain callout: the new system, readable at cover size, priced live
  const bx = heroX + 84, by = heroY + 14;
  strokePath(c, [[heroX + 36, heroY + 88], [bx + 10, by + 60]],
    'rgba(46,230,200,0.7)', 1.6, [4, 4]);
  rr(c, bx, by, 204, 82, 10);
  c.fillStyle = 'rgba(5,22,28,0.92)'; c.fill();
  c.strokeStyle = cf.inBand ? '#2ee6c8' : '#ffb13d'; c.lineWidth = 1.8; c.stroke();
  txt(c, 'PLASMA CRADLE', bx + 12, by + 20, 13.5, '#ffffff', 800);
  txt(c, `${cf.tempC.toFixed(1)}°C`, bx + 192, by + 21, 17,
    cf.inBand ? '#2ee6c8' : '#ffb13d', 800, 'right');
  txt(c, cf.inBand ? 'IN BAND 2–6°C' : 'OUT OF BAND 2–6°C', bx + 12, by + 36,
    11, cf.inBand ? '#2ee6c8' : '#ffb13d', 800);
  txt(c, `−${cf.decayPerMin.toFixed(1)}%/min`, bx + 192, by + 36, 11.5,
    '#c9ecf5', 700, 'right');
  rr(c, bx + 12, by + 44, 180, 10, 5);
  c.fillStyle = 'rgba(120,170,200,0.35)'; c.fill();
  rr(c, bx + 12, by + 44, 180 * clamp(cf.integrity / 100, 0, 1), 10, 5);
  c.fillStyle = cf.integrity > 80 ? '#2ee6c8'
    : cf.integrity > 55 ? '#ffb13d' : '#ff5040';
  c.fill();
  txt(c, `integrity ${cf.integrity.toFixed(0)}%→${cf.landIntegrity.toFixed(0)}%`,
    bx + 12, by + 70, 12, '#c9ecf5', 700);
  txt(c, `[1] heat ${cf.heatedIntegrity.toFixed(0)}%`, bx + 192, by + 70, 12,
    '#8fe8d8', 800, 'right');
}

function paintThreatTags(c, s) {
  if (s.mode !== 'fly') return;
  const cell = s.fogCells
    .filter(f => f.along > s.plane.along)
    .sort((a, b) => a.along - b.along)[0];
  if (cell) {
    const pos = screenPos(s, cell.along, cell.lat, cell.altFt);
    worldTag(c, 500, 196,
      `FOG BANK ${(cell.along - s.plane.along).toFixed(1)} NM · ON FINAL`,
      `counter: climb [C] over it · thread below ${(cell.altFt + 250).toLocaleString('en-US')} ft`,
      '#8fd8ff', pos.x, pos.y - 40);
  }
  const frontNm = Math.max(0.4, (s.stormLeft / 60) * 1.55);
  worldTag(c, 500, 252,
    `WHITEOUT ${frontNm.toFixed(1)} NM · CLOSING`,
    `shuts strip in ${fmtClock(s.stormLeft)} · land or divert [X]`,
    '#ffb13d', 300, 300);
}

function paintSnow(c, s) {
  const slant = s.windKt * 0.55;
  c.strokeStyle = 'rgba(230,245,255,0.4)';
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 90; i++) {
    const speed = 130 + hash(i * 3) * 170;
    const x = ((hash(i * 7) * W + s.time * slant * 3) % W + W) % W;
    const y = (hash(i * 11) * H + s.time * speed) % H;
    c.moveTo(x, y);
    c.lineTo(x - slant * 0.16, y + 9 + hash(i) * 8);
  }
  c.stroke();
}

export function drawScene(c, s) {
  paintSky(c, s);
  paintRidge(c, s);
  paintTown(c, s);
  paintIceAndStrip(c, s);
  paintFleetAndClinic(c, s);
  paintLighthouse(c, s);
  paintGates(c, s);
  paintFog(c, s);
  paintRivalAndHero(c, s);
  paintThreatTags(c, s);
  paintSnow(c, s);
}
