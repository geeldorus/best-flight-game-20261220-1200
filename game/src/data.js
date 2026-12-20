// COLDCHAIN campaign data and tiny canvas helpers.
// Port Aila is ice-locked for the polar night. You fly the cold-chain twin that
// carries blood plasma and insulin over the frozen sound to the harbour clinic,
// nine runs against a katabatic whiteout that keeps trying to close the ice strip.

export const W = 1280, H = 720;

export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export function panel(c, x, y, w, h, fill = 'rgba(7,17,30,0.82)', edge = 'rgba(140,220,255,0.35)') {
  rr(c, x, y, w, h, 12); c.fillStyle = fill; c.fill();
  c.strokeStyle = edge; c.lineWidth = 1.4; c.stroke();
}
export function txt(c, s, x, y, size = 14, color = '#eaf6ff', weight = 700, align = 'left') {
  c.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  c.fillText(s, x, y);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// deterministic scatter so the town, boats and ice cracks never flicker between frames
export function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export const fmtClock = sec => {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};
export const fmtNum = n => Math.round(n).toLocaleString('en-US');

export const RIVAL = { name: 'SANNA IVERS', ship: 'the orange Foxbat', pilot: 'Sanna Ivers' };
export const RADIO = { name: 'MARA LINDQVIST', post: 'PORT AILA TOWER' };

// Nine runs, three stages each (two beacon gates, then the ice). Wind, fog and
// the whiteout clock all tighten; later runs arrive with damage already aboard.
export const SORTIES = [
  { name: 'First Ice',        dest: 'AILA ICE STRIP', wind: 9,  fog: 0.15, storm: 330, pay: 900,  gates: [[-0.18, 2600], [0.22, 2100]], damage: [] },
  { name: 'Clinic Lights',    dest: 'AILA ICE STRIP', wind: 12, fog: 0.25, storm: 315, pay: 1050, gates: [[0.26, 2800], [-0.24, 2200]], damage: [] },
  { name: 'Frozen Fleet',     dest: 'AILA ICE STRIP', wind: 15, fog: 0.35, storm: 300, pay: 1200, gates: [[-0.30, 3000], [0.18, 2300]], damage: ['frost'] },
  { name: 'The Long Sound',   dest: 'AILA ICE STRIP', wind: 18, fog: 0.45, storm: 290, pay: 1400, gates: [[0.32, 3200], [-0.20, 2400]], damage: ['static'] },
  { name: 'Katabatic Teeth',  dest: 'AILA ICE STRIP', wind: 21, fog: 0.55, storm: 275, pay: 1600, gates: [[-0.34, 3400], [0.28, 2500]], damage: ['propR'] },
  { name: 'Aurora Freight',   dest: 'AILA ICE STRIP', wind: 23, fog: 0.62, storm: 262, pay: 1800, gates: [[0.30, 3300], [-0.30, 2350]], damage: ['frost', 'skiL'] },
  { name: 'Blood and Mail',   dest: 'AILA ICE STRIP', wind: 25, fog: 0.70, storm: 250, pay: 2050, gates: [[-0.28, 3500], [0.34, 2450]], damage: ['propR', 'static'] },
  { name: 'The Harbour Holds',dest: 'AILA ICE STRIP', wind: 27, fog: 0.78, storm: 240, pay: 2300, gates: [[0.36, 3600], [-0.26, 2300]], damage: ['skiL', 'frost'] },
  { name: 'Last Cold Chain',  dest: 'AILA ICE STRIP', wind: 29, fog: 0.86, storm: 232, pay: 2700, gates: [[-0.24, 3400], [0.30, 2200]], damage: ['propR', 'static', 'skiL'] },
];

// Damage is never a bare percentage: every bent part states what it does to you.
export const DAMAGE = {
  propR:  { title: 'RIGHT PROP GOVERNOR — 71% PITCH', effect: 'thrust −16%, yaws LEFT at full power', repair: 620 },
  static: { title: 'STATIC PORT — ICED SHUT',         effect: 'altimeter reads +140 ft high',        repair: 340 },
  skiL:   { title: 'LEFT SKI STRUT — BENT 9°',        effect: 'touch above 92 kt and it folds',      repair: 780 },
  frost:  { title: 'WINDSHIELD — FROST CREEPING',     effect: 'gates vanish beyond 2.2 NM',          repair: 260 },
  pump:   { title: 'FUEL PUMP — CAVITATING',          effect: 'burn +22% above 75% throttle',        repair: 540 },
  trim:   { title: 'TRIM TAB — FROZEN AT +4°',        effect: 'nose hunts ±180 fpm in gusts',        repair: 300 },
};

export const AIRCRAFT = [
  { id: 'ptarmigan', name: 'PT-2 PTARMIGAN', role: 'the clinic twin',      stall: 74, cruise: 128, tank: 640, unlock: 0 },
  { id: 'murre',     name: 'MU-5 MURRE',     role: 'fast mail hauler',     stall: 82, cruise: 146, tank: 580, unlock: 3 },
  { id: 'eider',     name: 'EI-9 EIDER',     role: 'heavy plasma lifter',  stall: 70, cruise: 122, tank: 820, unlock: 5 },
  { id: 'skua',      name: 'SK-7 SKUA',      role: 'whiteout runner',      stall: 78, cruise: 158, tank: 700, unlock: 7 },
];

// Twenty refits, each one a named answer to a named polar problem.
export const REFITS = [
  ['Static-port heater', 420, 'altimeter never lies again'],
  ['Prop de-ice boots', 560, 'governor holds 100% pitch'],
  ['Ski strut brace', 610, 'touchdown limit 92 → 108 kt'],
  ['Heated windshield', 480, 'gates visible to 4 NM'],
  ['Glycol spray bar', 700, '+2 heater packs per run'],
  ['Aurora gyro', 650, 'bank holds through gusts'],
  ['Plasma cradle', 520, 'plasma pays +25%'],
  ['Mail rack, quick-release', 380, 'jettison saves 40 kg more'],
  ['Long-range tanks', 740, '+160 kg fuel'],
  ['Feathering props', 690, 'climb costs 30% less fuel'],
  ['Ice-strip floodlights', 450, 'threshold visible in fog'],
  ['Cabin heater duct', 400, 'plasma spoils half as fast'],
  ['Crosswind rudder kit', 580, 'crab authority +30%'],
  ['Storm-scope radar', 820, 'fog cells tagged 1 NM sooner'],
  ['Ski wax, arctic grade', 300, 'rollout 20% shorter'],
  ['Twin fuel pumps', 630, 'no cavitation, ever'],
  ['Trim servo, heated', 470, 'nose stops hunting'],
  ['Rival transponder tap', 540, "Sanna's gap reads to 0.1 NM"],
  ['Reserve battery', 360, 'instruments survive a flameout'],
  ['Clinic courier paint', 250, 'the town waves; +5% pay'],
];

export const FEATS = [
  'First Ice', 'Gate Threader', 'Plasma On Time', 'Crab Walker', 'Frost Dodger',
  'One Prop Wonder', 'Static Liar', 'Ski Kiss', 'Bingo Brain', 'Full Cradle',
  'Whiteout Surfer', 'Harbour Regular', 'Aurora Runner', 'Mail Overboard',
  'Diverted, Alive', 'Sanna Beaten', 'Frozen Fleet Friend', 'Katabatic Rider',
  'Greased The Ice', 'Heater Economist', 'Night Nurse', 'Sound Crosser',
  'Mara Approves', 'Last Cold Chain',
];

export const RADIO_LINES = {
  start: '“Plasma aboard, clinic lights on. Wind is honest tonight — mostly.”',
  gate: '“Gate one logged. Sanna is already turning for gate two, show-off.”',
  fog: '“Fog bank over the fleet, thick as wool. Climb or thread it, your call.”',
  final: '“Strip lights amber and falling. Last cold chain tonight — bring her home.”',
  divert: '“Mainland gravel it is. Alive beats heroic, every single night.”',
  landed: '“Wheels — skis — down. Clinic team is running. Kettle is on.”',
  rival: '“Sanna just called final. If she touches first, the bonus is hers.”',
};

export const TOTALS = { sorties: 9, stages: 27, aircraft: 4, refits: 20, feats: 24 };
