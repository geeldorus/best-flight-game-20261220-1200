// COLDCHAIN entry point: input, the render loop, and synthesised sound.
// No build step, no network, no audio files — engines and radio squelch are
// oscillators, the aurora is arithmetic, and the ice is patient.

import { W, H, REFITS, AIRCRAFT, SORTIES } from './data.js';
import { newState, setupSortie, stepFlight, applyChoice, spendHeater } from './model.js';
import { drawScene } from './scene.js';
import { drawHud, drawTitle, drawShop, drawEnd, drawHelp } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const s = newState();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(s, shot);

const keys = new Set();
let mouse = null;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  handleKey(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', e => { mouse = pointerPos(e); ensureAudio(); });
canvas.addEventListener('pointermove', e => { if (mouse) mouse = pointerPos(e); });
addEventListener('pointerup', () => { mouse = null; });
function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}

function handleKey(k) {
  ensureAudio();
  if (k === 'h') { s.help = !s.help; return; }
  if (k === 'm') { s.muted = !s.muted; return; }
  if (s.mode === 'title' && k === 'enter') { setupSortie(s, 0); s.mode = 'fly'; chime(660); return; }
  if (s.mode === 'end' && k === 'enter') {
    Object.assign(s, newState()); s.mode = 'fly'; setupSortie(s, 0); return;
  }
  if (s.mode === 'shop') {
    if (k === 'enter') { setupSortie(s, s.sortieIdx + 1); s.mode = 'fly'; chime(660); return; }
    const refitIdx = k.charCodeAt(0) - 97;
    if (k.length === 1 && refitIdx >= 0 && refitIdx < REFITS.length) buyRefit(refitIdx);
    const acIdx = Number(k) - 1;
    if (acIdx >= 0 && acIdx < AIRCRAFT.length &&
        (s.unlockedAll || s.sortiesFlown >= AIRCRAFT[acIdx].unlock)) {
      s.aircraftIdx = acIdx; s.shopNote = `${AIRCRAFT[acIdx].name} fuelled and ski-waxed. ENTER to fly.`;
    }
    return;
  }
  if (s.mode !== 'fly') return;
  if (k === 'p') s.paused = !s.paused;
  if (k === 'r') { setupSortie(s, s.sortieIdx); s.paused = false; }
  if (k === 'f') { s.flaps = s.flaps ? 0 : 1; s.message = s.flaps ? 'FLAPS DOWN — slower, sinkier' : 'FLAPS UP'; s.messageT = 1.6; }
  if (k === 'v') applyChoice(s, 'press');
  if (k === 'x') applyChoice(s, 'divert');
  if (k === 'c') applyChoice(s, 'climb');
  if (k === 'j') applyChoice(s, 'jettison');
  if (k === '1') spendHeater(s, 1);
  if (k === '2') spendHeater(s, 2);
}

function buyRefit(i) {
  const [name, cost] = REFITS[i];
  if (s.refitsOwned.includes(i)) { s.shopNote = `${name} is already bolted on.`; return; }
  if (s.credits < cost) { s.shopNote = `${name} costs ${cost} cr — the clinic pays on delivery.`; return; }
  s.credits -= cost; s.refitsOwned.push(i);
  s.shopNote = `${name} fitted. ${REFITS[i][2]}.`;
  chime(880);
}

function readInput() {
  let roll = 0, pitch = 0, throttle = 0;
  if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
  if (keys.has('arrowright') || keys.has('d')) roll += 1;
  if (keys.has('arrowup')) pitch += 1;
  if (keys.has('arrowdown')) pitch -= 1;
  if (keys.has('w')) throttle += 1;
  if (keys.has('s')) throttle -= 1;
  if (mouse) {
    roll = Math.max(-1, Math.min(1, (mouse.x - W / 2) / 260));
    pitch = Math.max(-1, Math.min(1, (H * 0.55 - mouse.y) / 220));
  }
  return { roll, pitch, throttle };
}

// ---- sound: two detuned oscillators for the twin, squelch for Mara, chimes
let audio = null, engineOsc = null, engineGain = null;
function ensureAudio() {
  if (audio || shot) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audio.createOscillator(); engineOsc.type = 'sawtooth';
    const sub = audio.createOscillator(); sub.type = 'triangle';
    engineGain = audio.createGain(); engineGain.gain.value = 0;
    const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineOsc.connect(filter); sub.connect(filter); filter.connect(engineGain);
    engineGain.connect(audio.destination);
    engineOsc.start(); sub.start();
    engineOsc._sub = sub;
  } catch { audio = null; }
}
function chime(freq) {
  if (!audio || s.muted) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.12, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
  o.connect(g); g.connect(audio.destination);
  o.start(); o.stop(audio.currentTime + 0.55);
}
let lastRadio = s.radioText;
function updateAudio() {
  if (!audio || !engineOsc) return;
  const on = s.mode === 'fly' && !s.paused && !s.muted;
  engineGain.gain.value += ((on ? 0.035 + s.plane.throttle * 0.05 : 0) - engineGain.gain.value) * 0.1;
  const f = 52 + s.plane.throttle * 68 + (s.damage.propR ? Math.sin(s.time * 13) * 3 : 0);
  engineOsc.frequency.value = f;
  engineOsc._sub.frequency.value = f * 0.5;
  if (s.radioText !== lastRadio) { lastRadio = s.radioText; chime(1240); }
}

// ---- render loop; screenshot states render one exact frame and hold it
function draw() {
  drawScene(ctx, s);
  if (s.mode === 'fly') drawHud(ctx, s);
  if (s.mode === 'title') drawTitle(ctx, s);
  if (s.mode === 'shop') drawShop(ctx, s, REFITS, AIRCRAFT);
  if (s.mode === 'end') drawEnd(ctx, s);
  if (s.paused && s.mode === 'fly') {
    ctx.fillStyle = 'rgba(3,10,20,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.font = '800 40px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.fillText('PAUSED — THE ICE WAITS', W / 2, H / 2);
  }
  if (s.help) drawHelp(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (s.mode === 'fly' && !s.paused && !s.help) stepFlight(s, readInput(), dt);
    else s.time += dt * 0.4; // aurora and beacon bulbs keep breathing on menus
    updateAudio();
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void SORTIES;
