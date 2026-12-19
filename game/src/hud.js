// Aurora Rings — Sky Courier: lit instruments. Compass tape across the top,
// altitude and airspeed tapes at the sides, and a bottom panel with the
// artificial horizon, throttle, vertical speed, score, lives and the course
// minimap. Numbers are deliberately large so the HUD reads at a glance.

import { RUNWAY_X, project } from './world.js';
import { nextRing } from './rings.js';

const INK = '#eaf6ff';
const DIM = 'rgba(190,220,245,0.75)';
const PANEL = 'rgba(10,18,34,0.78)';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,240,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, colour = DIM, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function drawCompass(ctx, w, heading) {
  const cw = Math.min(520, w * 0.46);
  const x0 = w / 2 - cw / 2;
  panel(ctx, x0, 14, cw, 52, 12);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0 + 4, 18, cw - 8, 44, 10);
  ctx.clip();
  const pxPerDeg = cw / 110;
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round(heading / 5) * 5 + d) % 360 + 360) % 360;
    const x = w / 2 + (deg - heading + 540) % 360 * 0 + d * pxPerDeg
      - (heading - Math.round(heading / 5) * 5) * pxPerDeg;
    if (deg % 45 === 0) {
      label(ctx, COMPASS[deg / 45], x, 34, deg % 90 === 0 ? 21 : 15, deg === 0 ? GOLD : INK);
    } else if (deg % 30 === 0) {
      label(ctx, String(deg / 10).padStart(2, '0'), x, 36, 13, DIM);
    }
    ctx.fillStyle = DIM;
    ctx.fillRect(x - 1, 52, 2, deg % 15 === 0 ? 9 : 5);
  }
  ctx.restore();
  // Centre caret and digital heading.
  ctx.beginPath();
  ctx.moveTo(w / 2 - 9, 66);
  ctx.lineTo(w / 2 + 9, 66);
  ctx.lineTo(w / 2, 78);
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
  const hdg = String(Math.round(((heading % 360) + 360) % 360)).padStart(3, '0');
  panel(ctx, w / 2 - 52, 80, 104, 34, 9);
  label(ctx, `HDG ${hdg}°`, w / 2, 98, 19, INK);
}

// Vertical tape (altitude left, airspeed right) with a boxed current value.
function drawTape(ctx, x, y, h, value, step, title, unit, fmt) {
  panel(ctx, x, y, 92, h, 12);
  label(ctx, title, x + 46, y + 20, 15, GOLD);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 34, 84, h - 92, 8);
  ctx.clip();
  const pxPerUnit = (h - 110) / (step * 6);
  const base = Math.round(value / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    if (v < 0) continue;
    const ty = y + h / 2 - (v - value) * pxPerUnit;
    if (ty < y + 44 || ty > y + h - 62) continue;
    ctx.fillStyle = DIM;
    ctx.fillRect(x + 12, ty - 1, 14, 2);
    label(ctx, fmt(v), x + 58, ty, 15, INK);
  }
  ctx.restore();
  panel(ctx, x + 6, y + h - 52, 80, 40, 9);
  label(ctx, fmt(Math.round(value)), x + 46, y + h - 38, 21, '#ffffff');
  label(ctx, unit, x + 46, y + h - 20, 11, DIM);
}

function drawArtificialHorizon(ctx, cx, cy, r, roll, pitch) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const off = pitch * r * 0.9;
  ctx.fillStyle = '#3d7ea6';
  ctx.fillRect(-r * 1.6, -r * 1.6 + off, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-r * 1.6, off, r * 3.2, r * 1.6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 1.6, off - 1.5, r * 3.2, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  for (const d of [-0.45, -0.22, 0.22, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, off + d * r);
    ctx.lineTo(r * 0.34, off + d * r);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(140,200,240,0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy);
  ctx.lineTo(cx - r * 0.2, cy);
  ctx.lineTo(cx - r * 0.2, cy + r * 0.16);
  ctx.moveTo(cx + r * 0.62, cy);
  ctx.lineTo(cx + r * 0.2, cy);
  ctx.lineTo(cx + r * 0.2, cy + r * 0.16);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHearts(ctx, x, y, lives) {
  for (let i = 0; i < 3; i++) {
    const hx = x + i * 34;
    ctx.save();
    ctx.translate(hx, y);
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-15, -4, -8, -15, 0, -6);
    ctx.bezierCurveTo(8, -15, 15, -4, 0, 9);
    ctx.fillStyle = i < lives ? '#ff5d73' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.restore();
  }
}

// Course minimap: a valley strip with rings, runway and the plane marker.
function drawMinimap(ctx, x, y, w, state) {
  label(ctx, 'COURSE', x + w / 2, y - 4, 12, DIM);
  const top = y + 8, hgt = 62;
  ctx.beginPath();
  ctx.roundRect(x, top, w, hgt, 10);
  ctx.fillStyle = 'rgba(24,52,44,0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,240,0.4)';
  ctx.stroke();
  const endZ = state.runwayZ + 1150;
  const px = (wx) => x + w / 2 + (wx / 620) * (w / 2 - 8);
  const py = (wz) => top + hgt - 6 - (wz / endZ) * (hgt - 14);
  // River wiggle.
  ctx.strokeStyle = 'rgba(127,212,232,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = 0; z <= endZ; z += 300) {
    const rx = 150 * Math.sin(z * 0.00105) + 55 * Math.sin(z * 0.0027 + 1.3);
    if (z === 0) ctx.moveTo(px(rx), py(z)); else ctx.lineTo(px(rx), py(z));
  }
  ctx.stroke();
  // Runway.
  ctx.fillStyle = '#e8e8da';
  ctx.fillRect(px(RUNWAY_X) - 4.5, py(state.runwayZ + 1050), 9, py(state.runwayZ) - py(state.runwayZ + 1050));
  // Rings.
  const next = nextRing(state.rings);
  for (const ring of state.rings) {
    ctx.beginPath();
    ctx.arc(px(ring.x), py(ring.z), ring === next ? 6.5 : 5, 0, Math.PI * 2);
    ctx.fillStyle = ring.state === 'passed' ? '#4ade80' : GOLD;
    ctx.fill();
    if (ring === next) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  // Plane marker.
  const mx = px(state.plane.x), my = py(state.plane.z);
  ctx.beginPath();
  ctx.moveTo(mx, my - 8);
  ctx.lineTo(mx - 6, my + 6);
  ctx.lineTo(mx + 6, my + 6);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#22303e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawHud(ctx, view, state) {
  const { w, h } = view;
  const plane = state.plane;
  const altFt = Math.max(0, plane.y * 8);
  const speedKt = plane.speed * 2.2;

  drawCompass(ctx, w, state.heading);
  drawTape(ctx, 16, h * 0.24, h * 0.44, altFt, 200, 'ALTITUDE', 'FEET',
    (v) => v.toLocaleString('en-US'));
  drawTape(ctx, w - 108, h * 0.24, h * 0.44, speedKt, 20, 'AIRSPEED', 'KNOTS',
    (v) => String(Math.round(v)));

  // Score / rings / lives, top corners.
  panel(ctx, 16, 14, 196, 76, 12);
  label(ctx, 'SCORE', 42, 34, 13, DIM, 'left');
  label(ctx, state.score.toLocaleString('en-US'), 42, 62, 30, '#ffffff', 'left');
  panel(ctx, w - 212, 14, 196, 76, 12);
  label(ctx, `RINGS ${state.ringsDone}/10`, w - 186, 34, 15, GOLD, 'left');
  drawHearts(ctx, w - 168, 64, state.lives);
  const mm = String(Math.floor(state.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  label(ctx, `${mm}:${ss}`, w - 52, 64, 19, INK);

  // Bottom instrument panel.
  const pw = Math.min(980, w - 260);
  const px0 = w / 2 - pw / 2;
  const py0 = h - 128;
  panel(ctx, px0, py0, pw, 114, 16);
  drawArtificialHorizon(ctx, px0 + 78, py0 + 50, 42, plane.roll, plane.pitch);
  label(ctx, 'ATTITUDE', px0 + 78, py0 + 103, 10, DIM);

  // Throttle bar.
  const tx = px0 + 150, tw = 190;
  label(ctx, 'THROTTLE', tx + tw / 2, py0 + 22, 12, DIM);
  ctx.beginPath();
  ctx.roundRect(tx, py0 + 36, tw, 22, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const thrGrad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  thrGrad.addColorStop(0, '#2ec4d6');
  thrGrad.addColorStop(0.75, '#ffd166');
  thrGrad.addColorStop(1, '#f0762e');
  ctx.beginPath();
  ctx.roundRect(tx, py0 + 36, Math.max(10, tw * plane.throttle), 22, 8);
  ctx.fillStyle = thrGrad;
  ctx.fill();
  label(ctx, `${Math.round(plane.throttle * 100)}%`, tx + tw / 2, py0 + 48, 16, '#10203a');
  label(ctx, plane.boosting ? 'BOOST!' : 'SHIFT / CTRL', tx + tw / 2, py0 + 78, 12,
    plane.boosting ? GOLD : DIM);

  // Vertical speed.
  const vx = px0 + 392;
  label(ctx, 'VERT SPEED', vx + 55, py0 + 22, 12, DIM);
  const vsi = Math.round(plane.vy * 118);
  label(ctx, `${vsi >= 0 ? '+' : ''}${vsi}`, vx + 55, py0 + 50, 27,
    vsi < -900 ? '#ff8a8a' : '#ffffff');
  label(ctx, 'FT / MIN', vx + 55, py0 + 78, 11, DIM);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(vx + 8, py0 + 88, 94, 5);
  ctx.fillStyle = vsi >= 0 ? '#4ade80' : '#ff8a8a';
  const vw = Math.min(47, Math.abs(vsi) / 40);
  ctx.fillRect(vsi >= 0 ? vx + 55 : vx + 55 - vw, py0 + 88, vw, 5);

  drawMinimap(ctx, px0 + pw - 252, py0 + 16, 228, state);

  // Objective line above the panel (only while actually flying).
  const ring = nextRing(state.rings);
  if (state.mode !== 'playing' && state.mode !== 'paused') return;
  const objective = ring
    ? `Fly through ring ${ring.index + 1} of 10`
    : 'All rings clear — land on the runway!';
  panel(ctx, w / 2 - 230, py0 - 52, 460, 40, 12);
  label(ctx, objective, w / 2, py0 - 31, 20, ring ? INK : GOLD);

  // Next-ring pointer: arrow + distance, clamped to the screen.
  const target = ring || { x: RUNWAY_X, y: 26, z: state.runwayZ + 260 };
  const tp = project(view, target.x, target.y, target.z);
  if (tp && Math.abs(tp.x - w / 2) < 190 && tp.y > 130 && tp.y < py0 - 110) {
    // Target already centred in view: just its distance, under the ring.
    const dist = Math.max(0, Math.round(target.z - plane.z));
    const text = ring ? `RING ${ring.index + 1} · ${dist} m` : `RUNWAY · ${dist} m`;
    const ly = Math.min(py0 - 84, tp.y + 118);
    ctx.font = 'bold 16px system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 22;
    panel(ctx, tp.x - tw / 2, ly - 15, tw, 30, 15);
    label(ctx, text, tp.x, ly + 1, 16, GOLD);
  } else if (tp) {
    const dist = Math.max(0, Math.round(target.z - plane.z));
    const ax = Math.max(140, Math.min(w - 140, tp.x));
    const ay = Math.max(150, Math.min(py0 - 96, tp.y - 74));
    const ang = Math.atan2(tp.y - ay, tp.x - ax);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,40,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    label(ctx, ring ? `RING ${ring.index + 1} · ${dist} m` : `RUNWAY · ${dist} m`,
      ax, ay - 26, 16, GOLD);
  }

  // Centre reticle.
  ctx.strokeStyle = 'rgba(234,246,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.46, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 34, h * 0.46);
  ctx.lineTo(w / 2 - 22, h * 0.46);
  ctx.moveTo(w / 2 + 22, h * 0.46);
  ctx.lineTo(w / 2 + 34, h * 0.46);
  ctx.stroke();

  // Warnings.
  if (state.warning) {
    const blink = Math.sin(view.t * 7) > -0.25;
    if (blink) {
      panel(ctx, w / 2 - 150, h * 0.24, 300, 48, 12);
      label(ctx, state.warning, w / 2, h * 0.24 + 25, 25, '#ff8a8a');
    }
  }

  // Score popups rising from the middle of the screen.
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - pop.age / 1.6);
    label(ctx, pop.text, w / 2, h * 0.36 - pop.age * 56, 34, pop.colour);
  }
  ctx.globalAlpha = 1;

  // Message banner (ring missed, go around, checkpoint...).
  if (state.message && state.messageAge < 3.2) {
    ctx.globalAlpha = Math.min(1, (3.2 - state.messageAge) / 0.6);
    panel(ctx, w / 2 - 320, h * 0.155, 640, 46, 12);
    label(ctx, state.message, w / 2, h * 0.155 + 24, 21, GOLD);
    ctx.globalAlpha = 1;
  }
}
