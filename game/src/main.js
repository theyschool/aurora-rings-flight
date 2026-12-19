// Aurora Rings — Sky Courier: game state, flight model, input and screens.
//
// You are the dawn courier. Thread all ten glowing rings strung down the
// river valley, then land on the home runway. Three lives; a missed ring
// re-forms further ahead at a score cost, and terrain, stalls and hot
// arrivals cost a life. Keyboard and mouse, no network, no assets.

import { CEILING, RUNWAY_X, RUNWAY_HALF, RUNWAY_LENGTH, terrainHeight, makeView, project } from './world.js';
import { drawSky, drawRidges, drawValleyFloor, drawForest, drawVillage, drawClouds, drawRunway } from './terrain.js';
import { drawAircraft, drawPlaneShadow } from './aircraft.js';
import { makeCourse, nextRing, checkRingCrossing, reformRing, drawRings, makeBurst, stepParticles, drawParticles } from './rings.js';
import { drawHud } from './hud.js';
import { initAudio, setEngine, chime, missBuzz, crashThud, fanfare, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let W = 1280, H = 800;
function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const START_RUNWAY_Z = 8200;

function freshPlane() {
  return {
    x: 0, y: 165, z: 0,
    vx: 0, vy: 0, speed: 68,
    roll: 0, pitch: 0, throttle: 0.62,
    boosting: false, invuln: 0,
  };
}

const state = {
  mode: 'title', // title | playing | paused | win | loss
  plane: freshPlane(),
  rings: makeCourse(),
  ringsDone: 0,
  runwayZ: START_RUNWAY_Z,
  score: 0,
  lives: 3,
  time: 0,
  heading: 0,
  warning: '',
  message: '',
  messageAge: 99,
  popups: [],
  particles: [],
  palette: 'dawn',
  frozen: false,
  demoT: 0,
  shake: 0,
  finalBonus: 0,
};

function announce(text) {
  statusEl.textContent = text;
}

function say(message) {
  state.message = message;
  state.messageAge = 0;
}

function popup(text, colour = '#ffd166') {
  state.popups.push({ text, colour, age: 0 });
}

function resetFlight() {
  state.plane = freshPlane();
  state.rings = makeCourse();
  state.ringsDone = 0;
  state.runwayZ = START_RUNWAY_Z;
  state.score = 0;
  state.lives = 3;
  state.time = 0;
  state.heading = 0;
  state.warning = '';
  state.message = '';
  state.messageAge = 99;
  state.popups = [];
  state.particles = [];
  state.palette = 'dawn';
  state.finalBonus = 0;
}

function startGame() {
  initAudio();
  resetFlight();
  state.mode = 'playing';
  say('Thread ring 1 — good flying, courier!');
  announce('Flight started. Fly through ring 1 of 10.');
}

// ---- input ---------------------------------------------------------------

const keys = new Set();
const mouse = { x: 0, y: 0, active: false, seen: 0 };

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  initAudio();
  if (k === 'enter' && state.mode !== 'playing' && state.mode !== 'paused') startGame();
  else if (k === 'p' || k === 'escape') {
    if (state.mode === 'playing') { state.mode = 'paused'; announce('Paused.'); }
    else if (state.mode === 'paused') { state.mode = 'playing'; announce('Resumed.'); }
  } else if (k === 'r' && (state.mode === 'playing' || state.mode === 'paused')) startGame();
  else if (k === 'm') say(toggleMute() ? 'Sound off' : 'Sound on');
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / W) * 2 - 1;
  mouse.y = (e.clientY / H) * 2 - 1;
  mouse.active = true;
  mouse.seen = performance.now();
});
canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (state.mode === 'title' || state.mode === 'win' || state.mode === 'loss') startGame();
  else if (state.mode === 'paused') state.mode = 'playing';
});

function readControls() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  let rollIn = (right ? 1 : 0) - (left ? 1 : 0);
  let pitchIn = (up ? 1 : 0) - (down ? 1 : 0);
  // Mouse steer blends in when the pointer has moved recently.
  if (mouse.active && performance.now() - mouse.seen < 4000 && !left && !right) {
    rollIn = Math.max(-1, Math.min(1, mouse.x * 1.5));
  }
  if (mouse.active && performance.now() - mouse.seen < 4000 && !up && !down) {
    pitchIn = Math.max(-1, Math.min(1, -mouse.y * 1.4));
  }
  return {
    rollIn,
    pitchIn,
    throttleUp: keys.has('shift') || keys.has('+') || keys.has('='),
    throttleDown: keys.has('control') || keys.has('-') || keys.has('_'),
    boost: keys.has(' '),
  };
}

// ---- flight model --------------------------------------------------------

function crash(reason) {
  state.lives -= 1;
  state.shake = 1;
  crashThud();
  if (state.lives <= 0) {
    state.mode = 'loss';
    announce('Out of lives. The delivery did not make it.');
    return;
  }
  const p = state.plane;
  const ring = nextRing(state.rings);
  p.z = Math.max(0, (ring ? ring.z : state.runwayZ) - 850);
  p.x = ring ? ring.x * 0.5 : RUNWAY_X;
  p.y = 210;
  p.vx = 0; p.vy = 0;
  p.speed = 68;
  p.roll = 0; p.pitch = 0;
  p.throttle = 0.62;
  p.invuln = 2.5;
  say(`${reason} ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left — back in the air!`);
  announce(`${reason} Respawned with ${state.lives} lives.`);
}

function winFlight() {
  const timeBonus = Math.max(0, Math.round(3600 - state.time * 12));
  const lifeBonus = state.lives * 750;
  state.finalBonus = timeBonus + lifeBonus;
  state.score += state.finalBonus;
  state.mode = 'win';
  state.palette = 'dusk';
  fanfare();
  announce(`Landed safely. Final score ${state.score}.`);
}

function stepFlight(dt) {
  const p = state.plane;
  const c = readControls();
  state.time += dt;
  p.invuln = Math.max(0, p.invuln - dt);

  if (c.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (c.throttleDown) p.throttle = Math.max(0.08, p.throttle - dt * 0.55);
  p.boosting = c.boost && p.throttle > 0.2;

  // Attitude eases toward the pilot's input; bank turns the plane.
  p.roll += (c.rollIn * 0.78 - p.roll) * Math.min(1, dt * 4.2);
  p.pitch += (c.pitchIn * 0.62 - p.pitch) * Math.min(1, dt * 3.6);

  const targetSpeed = 34 + p.throttle * 62 + (p.boosting ? 26 : 0) - p.pitch * 17;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.75);
  p.speed = Math.max(24, Math.min(128, p.speed));

  const stalled = p.speed < 40;
  const liftVy = p.pitch * p.speed * 0.42;
  p.vy += ((stalled ? -26 : liftVy) - p.vy) * Math.min(1, dt * 2.6);
  p.vx += (Math.sin(p.roll) * p.speed * 0.92 - p.vx) * Math.min(1, dt * 2.2);
  state.heading = (Math.atan2(p.vx, p.speed) * 180 / Math.PI + 360) % 360;

  const prevZ = p.z;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.speed * dt;
  p.x = Math.max(-720, Math.min(720, p.x));
  if (p.y > CEILING) { p.y = CEILING; p.vy = Math.min(p.vy, 0); }

  // Ring threading.
  const crossed = checkRingCrossing(state.rings, prevZ, p);
  if (crossed && crossed.kind === 'pass') {
    state.ringsDone += 1;
    const gained = 500 + Math.round(crossed.centre * 300);
    state.score += gained;
    popup(`+${gained}${crossed.centre > 0.72 ? '  CENTRED!' : ''}`);
    chime(crossed.centre);
    const view = makeView(W, H, p, state.time, state.palette);
    const at = project(view, crossed.ring.x, crossed.ring.y, crossed.ring.z + 30);
    if (at) state.particles.push(...makeBurst(at.x, at.y, '#ffd166'));
    if (state.ringsDone >= 10) say('All rings clear — line up and land on the runway!');
    else say(`Ring ${crossed.ring.index + 1} threaded! ${10 - state.ringsDone} to go.`);
    announce(`Ring ${crossed.ring.index + 1} of 10 threaded.`);
  } else if (crossed && crossed.kind === 'miss') {
    state.score = Math.max(0, state.score - 250);
    popup('MISSED  −250', '#ff8a8a');
    missBuzz();
    reformRing(crossed.ring, p.z);
    if (crossed.ring.z > state.runwayZ - 800) state.runwayZ = crossed.ring.z + 1150;
    say(`Missed ring ${crossed.ring.index + 1} — it re-forms ahead. −250`);
    announce(`Missed ring ${crossed.ring.index + 1}. It re-forms ahead.`);
  }

  // Warnings.
  const groundHere = terrainHeight(p.x, p.z);
  state.warning = '';
  if (stalled) state.warning = '⚠ STALL — nose down, add power';
  else if (p.y - groundHere < 34 && p.vy < -9) state.warning = '⚠ PULL UP';
  else if (!nextRing(state.rings) && p.z > state.runwayZ - 900 && p.speed > 96) {
    state.warning = '⚠ TOO FAST TO LAND';
  }

  // Touchdown / terrain.
  const overRunway = Math.abs(p.x - RUNWAY_X) <= RUNWAY_HALF + 8
    && p.z >= state.runwayZ && p.z <= state.runwayZ + RUNWAY_LENGTH;
  if (p.y <= groundHere + 5 && p.invuln <= 0) {
    if (overRunway && !nextRing(state.rings)) {
      if (p.vy > -15 && p.speed < 98) { p.y = 5; winFlight(); return; }
      crash(p.speed >= 98 ? 'Arrived too hot and ran off the end!' : 'Slammed it in too hard!');
      return;
    }
    if (overRunway && nextRing(state.rings)) {
      crash('Touched down with rings still to fly!');
      return;
    }
    crash(groundHere > 12 ? 'Clipped the ridge!' : 'Flew into the valley floor!');
    return;
  }
  // Overshot the runway still airborne: go around, the strip re-forms ahead.
  if (!nextRing(state.rings) && p.z > state.runwayZ + RUNWAY_LENGTH + 500) {
    state.runwayZ = p.z + 1600;
    say('Overshot — go around! The runway re-forms ahead.');
  }
  setEngine(p.throttle, p.speed, true);
}

// Title-screen autopilot: a gentle demo flight over the live scene.
function stepDemo(dt) {
  state.demoT += dt;
  const p = state.plane;
  const t = state.demoT;
  p.z = 900 + (t * 58) % 5200;
  p.x = Math.sin(t * 0.32) * 190;
  p.y = 185 + Math.sin(t * 0.45) * 55;
  p.roll = Math.cos(t * 0.32) * 0.42;
  p.pitch = Math.cos(t * 0.45) * 0.22;
  p.speed = 74;
  p.throttle = 0.68;
  p.vy = Math.cos(t * 0.45) * 12;
  state.heading = (Math.cos(t * 0.32) * 16 + 360) % 360;
}

// ---- screens -------------------------------------------------------------

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(8,12,28,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function bigText(text, x, y, size, colour, align = 'center') {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,14,30,0.55)';
  ctx.fillText(text, x + 3, y + 4);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function bodyText(text, x, y, size, colour = '#eaf6ff') {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function drawTitle(t) {
  dim(ctx, 0.18);
  const cx = W / 2;
  bigText('AURORA RINGS', cx, H * 0.185, Math.min(84, W * 0.075), '#ffd166');
  bigText('— SKY COURIER —', cx, H * 0.185 + 62, Math.min(34, W * 0.03), '#aee9ff');
  bodyText('Thread all 10 rings down the dawn valley, then land on the runway.', cx, H * 0.185 + 112, 21);
  // Controls card low on the screen, clear of the aircraft.
  const cardW = Math.min(760, W - 320);
  ctx.beginPath();
  ctx.roundRect(cx - cardW / 2, H * 0.685, cardW, 104, 16);
  ctx.fillStyle = 'rgba(10,18,34,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,240,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const lines = [
    '← → ↑ ↓  or  WASD  pitch & roll      Mouse  steer',
    'SHIFT / CTRL  throttle      SPACE  boost      P  pause',
  ];
  lines.forEach((line, i) => bodyText(line, cx, H * 0.685 + 24 + i * 30, 20, '#dff2ff'));
  const pulse = 0.72 + Math.sin(t * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  bigText('Press ENTER or click to take off', cx, H * 0.685 + 82, 26, '#ffffff');
  ctx.globalAlpha = 1;
}

function drawEndScreen(win) {
  dim(ctx, 0.34);
  const cx = W / 2;
  if (win) {
    bigText('DELIVERY COMPLETE!', cx, H * 0.24, Math.min(64, W * 0.058), '#7dffb0');
    bodyText('All 10 rings threaded and a safe landing under the aurora.', cx, H * 0.24 + 62, 22);
  } else {
    bigText('OUT OF LIVES', cx, H * 0.24, Math.min(64, W * 0.058), '#ff8a8a');
    bodyText(`The courier got through ${state.ringsDone} of 10 rings this time.`, cx, H * 0.24 + 62, 22);
  }
  const mm = String(Math.floor(state.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  const rows = [
    ['Rings threaded', `${state.ringsDone} / 10`],
    ['Flight time', `${mm}:${ss}`],
    ['Lives remaining', String(Math.max(0, state.lives))],
  ];
  if (win) rows.push(['Landing bonus', `+${state.finalBonus.toLocaleString('en-US')}`]);
  rows.forEach(([k, v], i) => {
    bodyText(k, cx - 170, H * 0.42 + i * 40, 21, '#bcd9f2');
    ctx.textAlign = 'left';
    bodyText(v, cx + 60, H * 0.42 + i * 40, 23, '#ffffff');
    ctx.textAlign = 'center';
  });
  bigText(`SCORE  ${state.score.toLocaleString('en-US')}`, cx, H * 0.42 + rows.length * 40 + 44, 40, '#ffd166');
  bodyText('Press ENTER or click to fly again', cx, H * 0.42 + rows.length * 40 + 104, 22);
}

function drawPaused() {
  dim(ctx, 0.42);
  bigText('PAUSED', W / 2, H * 0.38, 58, '#ffffff');
  bodyText('P or click to resume · R to restart', W / 2, H * 0.38 + 58, 21);
}

// ---- render --------------------------------------------------------------

function render(t) {
  const p = state.plane;
  const view = makeView(W, H, p, t, state.palette);
  drawSky(ctx, view);

  ctx.save();
  // The world rolls around the view centre as the plane banks.
  ctx.translate(W / 2, H * 0.46);
  ctx.rotate(-p.roll * 0.34);
  ctx.translate(-W / 2, -H * 0.46);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 22 * state.shake, (Math.random() - 0.5) * 16 * state.shake);
  }
  drawRidges(ctx, view);
  drawValleyFloor(ctx, view);
  drawRunway(ctx, view, state.runwayZ, t);
  drawVillage(ctx, view);
  drawForest(ctx, view);
  drawPlaneShadow(ctx, view, p, project);
  drawRings(ctx, view, state.rings, t);
  drawClouds(ctx, view);
  ctx.restore();

  // The aircraft herself, large in frame.
  const planeScale = Math.min(W, H) / 760;
  const blinkOff = p.invuln > 0 && Math.floor(t * 9) % 2 === 0;
  if (!blinkOff) {
    drawAircraft(
      ctx,
      W / 2 + p.roll * W * 0.045,
      H * 0.60 - p.pitch * H * 0.05,
      planeScale, p.roll, p.pitch, t,
      p.boosting ? 1 : Math.abs(p.roll) * 0.5,
    );
  }

  drawParticles(ctx, state.particles);
  drawHud(ctx, view, state);

  if (state.mode === 'title') drawTitle(t);
  else if (state.mode === 'paused') drawPaused();
  else if (state.mode === 'win') drawEndScreen(true);
  else if (state.mode === 'loss') drawEndScreen(false);
}

// ---- deterministic demo states for screenshots (#shot1 .. #shot4) --------

function setupShot(n) {
  resetFlight();
  state.frozen = true;
  const p = state.plane;
  if (n === 1) {
    // Cover: final approach — last gold ring ahead, runway beyond it.
    state.mode = 'playing';
    state.rings.forEach((r, i) => { if (i < 9) r.state = 'passed'; });
    state.ringsDone = 9;
    state.score = 6850;
    state.time = 96;
    p.x = -40; p.y = 122; p.z = 7000;
    p.speed = 76; p.throttle = 0.66; p.roll = 0.20; p.pitch = 0.05; p.vy = 4;
    state.heading = 354;
    say('Final ring ahead — then bring her home!');
    state.messageAge = 0.4;
  } else if (n === 2) {
    state.mode = 'title';
    p.x = -40; p.y = 175; p.z = 1520;
    p.speed = 74; p.throttle = 0.68; p.roll = 0.18; p.pitch = 0.08; p.vy = 6;
    state.heading = 356;
    state.score = 0;
  } else if (n === 3) {
    // Just threaded ring 5: burst, popup, next ring ahead.
    state.mode = 'playing';
    state.rings.forEach((r, i) => { if (i < 5) r.state = 'passed'; });
    state.ringsDone = 5;
    state.score = 3980;
    state.time = 58;
    p.x = -248; p.y = 266; p.z = 3360;
    p.speed = 84; p.throttle = 0.78; p.roll = -0.22; p.pitch = 0.18; p.vy = 14;
    p.boosting = true;
    state.heading = 338;
    popup('+780  CENTRED!');
    state.popups[0].age = 0.25;
    state.particles = makeBurst(W / 2, H * 0.42, '#ffd166');
    state.particles.forEach((pt) => { pt.age = 0.22; pt.x += pt.vx * 0.22; pt.y += pt.vy * 0.22; });
    say('Ring 5 threaded! 5 to go.');
    state.messageAge = 0.5;
  } else if (n === 4) {
    // Dusk landing: on the runway, delivery complete.
    state.mode = 'win';
    state.palette = 'dusk';
    state.rings.forEach((r) => { r.state = 'passed'; });
    state.ringsDone = 10;
    state.score = 10450;
    state.finalBonus = 2550;
    state.lives = 3;
    state.time = 131;
    p.x = RUNWAY_X + 2; p.y = 9; p.z = state.runwayZ + 330;
    p.speed = 41; p.throttle = 0.14; p.roll = 0.02; p.pitch = 0.10; p.vy = -2;
    state.heading = 2;
  }
}

const shotMatch = window.location.hash.match(/shot([1-4])/);
if (shotMatch) setupShot(Number(shotMatch[1]));

// ---- main loop -----------------------------------------------------------

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = state.frozen ? 7.3 : now / 1000;

  if (!state.frozen) {
    if (state.mode === 'playing') stepFlight(dt);
    else if (state.mode === 'title') stepDemo(dt);
    else setEngine(0, 0, false);
    state.messageAge += dt;
    state.shake = Math.max(0, state.shake - dt * 1.8);
    for (const pop of state.popups) pop.age += dt;
    state.popups = state.popups.filter((pop) => pop.age < 1.7);
    state.particles = stepParticles(state.particles, dt);
  }
  render(t);
}
requestAnimationFrame(frame);
announce('Aurora Rings, Sky Courier. Press Enter to take off.');
