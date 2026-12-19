// Aurora Rings — Sky Courier: sky, aurora, ridges, valley floor, river,
// forest, village and the home runway. Everything is projected polygons and
// gradients drawn fresh each frame; there are no image assets.

import { VALLEY_HALF, RUNWAY_X, RUNWAY_HALF, RUNWAY_LENGTH, hash, riverX, project, fogged } from './world.js';

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawSky(ctx, view) {
  const { w, h, palette: p, t } = view;
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.42, p.skyMid);
  grad.addColorStop(0.78, p.skyLow);
  grad.addColorStop(1, p.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars fading out toward the horizon.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 110; i++) {
    const sx = hash(i * 3 + 1) * w;
    const sy = hash(i * 3 + 2) * h * 0.34;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * (1 - sy / (h * 0.4)) * 0.85;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Aurora ribbons: three translucent sine curtains over the valley.
  for (let band = 0; band < 3; band++) {
    const baseY = h * (0.05 + band * 0.055);
    const amp = h * (0.045 + band * 0.012);
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 24) {
      const y = baseY + Math.sin(x * 0.004 + t * 0.35 + band * 1.7) * amp
        + Math.sin(x * 0.011 - t * 0.22 + band) * amp * 0.4;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = w + 20; x >= -20; x -= 24) {
      const y = baseY + h * 0.13 + Math.sin(x * 0.004 + t * 0.35 + band * 1.7) * amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, baseY - amp, 0, baseY + h * 0.16);
    g.addColorStop(0, p.aurora[band] + '0)');
    g.addColorStop(0.35, p.aurora[band] + '0.34)');
    g.addColorStop(1, p.aurora[band] + '0)');
    ctx.fillStyle = g;
    ctx.fill();
  }

  // Low sun ahead-left with a wide glow.
  const sunX = w * 0.30, sunY = h * 0.40 + view.pitchPx * 0.7;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.42);
  glow.addColorStop(0, p.sunGlow);
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h * 0.75);
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.038, 0, Math.PI * 2);
  ctx.fillStyle = p.sun;
  ctx.fill();
}

// Smooth value noise so ridge crests roll instead of stepping.
function ridgeNoise(z, seed) {
  const cell = 460;
  const i = Math.floor(z / cell);
  const f = (z - i * cell) / cell;
  const smooth = f * f * (3 - 2 * f);
  return hash(i + seed) + (hash(i + 1 + seed) - hash(i + seed)) * smooth;
}

// One ridge silhouette on a side of the valley, with snow on the high crests.
function drawRidge(ctx, view, side, inset, lift, colour, seed) {
  const crest = [];
  const base = [];
  for (let i = 0; i <= 26; i++) {
    const z = view.camZ + 60 + i * i * 14 + i * 90;
    const peak = lift + 190 * ridgeNoise(z, seed)
      + 55 * Math.sin(z * 0.0016 + seed);
    const top = project(view, side * (VALLEY_HALF + inset), peak, z);
    const foot = project(view, side * (VALLEY_HALF + inset - 130), -6, z);
    if (top && foot) { crest.push(top); base.push(foot); }
  }
  if (crest.length < 2) return;
  poly(ctx, [...crest, ...base.reverse()], colour);
  // Snow caps: short bright strokes hugging the highest crest points.
  ctx.strokeStyle = view.palette.snow;
  ctx.globalAlpha = 0.85;
  ctx.lineCap = 'round';
  for (let i = 1; i < crest.length - 1; i++) {
    if (crest[i].y < crest[i - 1].y - 6 && crest[i].y < crest[i + 1].y - 6) {
      ctx.lineWidth = Math.max(1.6, 620 / crest[i].dz);
      ctx.beginPath();
      ctx.moveTo(crest[i].x + (crest[i - 1].x - crest[i].x) * 0.42,
        crest[i].y + (crest[i - 1].y - crest[i].y) * 0.42 + ctx.lineWidth * 0.6);
      ctx.lineTo(crest[i].x, crest[i].y + ctx.lineWidth * 0.4);
      ctx.lineTo(crest[i].x + (crest[i + 1].x - crest[i].x) * 0.42,
        crest[i].y + (crest[i + 1].y - crest[i].y) * 0.42 + ctx.lineWidth * 0.6);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawRidges(ctx, view) {
  const p = view.palette;
  drawRidge(ctx, view, -1, 620, 430, fogged(view, p.ridgeFar, 2600), 11);
  drawRidge(ctx, view, 1, 640, 460, fogged(view, p.ridgeFar, 2600), 23);
  drawRidge(ctx, view, -1, 190, 210, fogged(view, p.ridgeNear, 900), 37);
  drawRidge(ctx, view, 1, 210, 235, fogged(view, p.ridgeNear, 900), 51);
}

// Patchwork valley floor: field cells in perspective rows, river on top.
export function drawValleyFloor(ctx, view) {
  const p = view.palette;
  const rows = [];
  let z = Math.floor(view.camZ / 60) * 60;
  for (let i = 0; i < 30; i++) { rows.push(z); z += 60 + i * i * 7; }
  const cols = [-VALLEY_HALF - 160, -VALLEY_HALF, -300, -150, 0, 150, 300, VALLEY_HALF, VALLEY_HALF + 160];
  for (let r = rows.length - 2; r >= 0; r--) {
    const z0 = rows[r], z1 = rows[r + 1];
    for (let c = 0; c < cols.length - 1; c++) {
      const a = project(view, cols[c], 0, z0);
      const b = project(view, cols[c + 1], 0, z0);
      const d = project(view, cols[c + 1], 0, z1);
      const e = project(view, cols[c], 0, z1);
      if (!a || !b || !d || !e) continue;
      const cell = Math.floor(z0 / 240) * 17 + c * 7;
      const base = (c === 0 || c === cols.length - 2)
        ? '#5d7d4a'
        : p.fields[Math.floor(hash(cell) * p.fields.length)];
      poly(ctx, [a, b, d, e], fogged(view, base, z0 - view.camZ));
    }
  }
  // River ribbon with sandy banks, catching the dawn light.
  for (const [halfW, colour] of [[26, p.riverBank], [17, p.river]]) {
    ctx.beginPath();
    let started = false;
    for (let i = rows.length - 1; i >= 0; i--) {
      const pt = project(view, riverX(rows[i]) - halfW, 0.4, rows[i]);
      if (!pt) continue;
      if (!started) { ctx.moveTo(pt.x, pt.y); started = true; } else ctx.lineTo(pt.x, pt.y);
    }
    for (let i = 0; i < rows.length; i++) {
      const pt = project(view, riverX(rows[i]) + halfW, 0.4, rows[i]);
      if (pt) ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.globalAlpha = halfW > 20 ? 0.9 : 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// Pine forest on the lower slopes and field edges.
export function drawForest(ctx, view) {
  const startBand = Math.floor(view.camZ / 90);
  const trees = [];
  for (let band = startBand; band < startBand + 26; band++) {
    for (let k = 0; k < 7; k++) {
      const seed = band * 31 + k * 7;
      const side = hash(seed) < 0.5 ? -1 : 1;
      const x = side * (330 + hash(seed + 1) * 260);
      const z = band * 90 + hash(seed + 2) * 80;
      const y = Math.max(0, (Math.abs(x) - VALLEY_HALF) * 0.8);
      trees.push({ x, y, z, hgt: 13 + hash(seed + 3) * 12 });
    }
  }
  trees.sort((a, b) => b.z - a.z);
  for (const tr of trees) {
    const base = project(view, tr.x, tr.y, tr.z);
    if (!base || base.dz > 3200) continue;
    const px = tr.hgt * base.s;
    if (px < 2) continue;
    ctx.fillStyle = fogged(view, '#2e5d3a', base.dz);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - px);
    ctx.lineTo(base.x - px * 0.32, base.y);
    ctx.lineTo(base.x + px * 0.32, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = fogged(view, '#3c7449', base.dz);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - px * 0.78);
    ctx.lineTo(base.x - px * 0.24, base.y - px * 0.3);
    ctx.lineTo(base.x + px * 0.24, base.y - px * 0.3);
    ctx.closePath();
    ctx.fill();
  }
}

// A small village with lit windows beside the river.
export function drawVillage(ctx, view) {
  const villageZ = 3400;
  for (let i = 0; i < 9; i++) {
    const x = riverX(villageZ) + 90 + (hash(i * 5 + 2) - 0.3) * 190;
    const z = villageZ + (hash(i * 5 + 3) - 0.5) * 420;
    const base = project(view, x, 0, z);
    if (!base || base.dz > 4200) continue;
    const wpx = 26 * base.s, hpx = 15 * base.s;
    if (wpx < 3) continue;
    ctx.fillStyle = fogged(view, i % 2 ? '#e8dcc4' : '#d9c8ae', base.dz);
    ctx.fillRect(base.x - wpx / 2, base.y - hpx, wpx, hpx);
    ctx.fillStyle = fogged(view, '#a8503c', base.dz);
    ctx.beginPath();
    ctx.moveTo(base.x - wpx * 0.62, base.y - hpx);
    ctx.lineTo(base.x, base.y - hpx * 1.55);
    ctx.lineTo(base.x + wpx * 0.62, base.y - hpx);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.95)';
    ctx.fillRect(base.x - wpx * 0.28, base.y - hpx * 0.62, Math.max(1.5, wpx * 0.16), Math.max(1.5, hpx * 0.3));
    ctx.fillRect(base.x + wpx * 0.12, base.y - hpx * 0.62, Math.max(1.5, wpx * 0.16), Math.max(1.5, hpx * 0.3));
  }
}

// Clouds drifting at ring height: soft ellipse clusters.
export function drawClouds(ctx, view) {
  const startBand = Math.floor(view.camZ / 900);
  for (let band = startBand + 6; band >= startBand; band--) {
    for (let k = 0; k < 2; k++) {
      const seed = band * 13 + k * 101;
      const x = (hash(seed) - 0.5) * 1900;
      const y = 360 + hash(seed + 1) * 150;
      const z = band * 900 + hash(seed + 2) * 750;
      const c = project(view, x, y, z);
      if (!c || c.dz > 6000 || c.dz < 420) continue;
      const r = 72 * c.s;
      if (r < 4) continue;
      ctx.fillStyle = 'rgba(255,238,232,0.62)';
      for (const [ox, oy, orr] of [[0, 0, 1], [-0.8, 0.16, 0.68], [0.85, 0.14, 0.72], [0.25, -0.3, 0.62]]) {
        ctx.beginPath();
        ctx.ellipse(c.x + ox * r, c.y + oy * r * 0.4, r * orr, r * orr * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,196,170,0.35)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + r * 0.16, r * 1.15, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The home runway: asphalt strip, threshold bars, centreline, edge lights
// and a four-light approach slope indicator.
export function drawRunway(ctx, view, runwayZ, t) {
  const z0 = runwayZ, z1 = runwayZ + RUNWAY_LENGTH;
  // Clamp the near edge to just ahead of the camera so the strip still
  // draws while rolling down it after touchdown.
  const zNear = Math.max(z0, view.camZ + 9);
  const corners = [
    project(view, RUNWAY_X - RUNWAY_HALF, 0.6, zNear), project(view, RUNWAY_X + RUNWAY_HALF, 0.6, zNear),
    project(view, RUNWAY_X + RUNWAY_HALF, 0.6, z1), project(view, RUNWAY_X - RUNWAY_HALF, 0.6, z1),
  ];
  if (corners.some((c) => !c)) return;
  poly(ctx, corners, '#3a3f4a');
  // Threshold piano keys.
  ctx.fillStyle = '#f2f2ea';
  for (let i = 0; i < 6; i++) {
    const x = RUNWAY_X - RUNWAY_HALF + 6 + i * 9.6;
    const a = project(view, x, 0.7, z0 + 14);
    const b = project(view, x + 4.4, 0.7, z0 + 14);
    const c = project(view, x + 4.4, 0.7, z0 + 74);
    const d = project(view, x, 0.7, z0 + 74);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f2f2ea');
  }
  // Centreline dashes.
  for (let z = z0 + 130; z < z1 - 60; z += 110) {
    const a = project(view, RUNWAY_X - 1.6, 0.7, z);
    const b = project(view, RUNWAY_X + 1.6, 0.7, z);
    const c = project(view, RUNWAY_X + 1.6, 0.7, z + 55);
    const d = project(view, RUNWAY_X - 1.6, 0.7, z + 55);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f6e9b8');
  }
  // Edge lights, gently pulsing.
  for (let z = z0; z <= z1; z += 105) {
    for (const side of [-1, 1]) {
      const pt = project(view, RUNWAY_X + side * (RUNWAY_HALF + 4), 1.4, z);
      if (!pt) continue;
      const r = Math.max(1.4, 2.6 * pt.s);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 2.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,220,130,0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe9a8';
      ctx.fill();
    }
  }
  // Control tower and hangar beside the strip: landmarks on final approach.
  const towerBase = project(view, RUNWAY_X + 92, 0, z0 + 320);
  const towerTop = project(view, RUNWAY_X + 92, 58, z0 + 320);
  if (towerBase && towerTop && towerBase.dz < 5200) {
    const tw = Math.max(3, 15 * towerBase.s);
    ctx.fillStyle = fogged(view, '#e8dcc4', towerBase.dz);
    ctx.fillRect(towerBase.x - tw / 2, towerTop.y, tw, towerBase.y - towerTop.y);
    ctx.fillStyle = fogged(view, '#2c4a63', towerBase.dz);
    ctx.fillRect(towerBase.x - tw * 0.85, towerTop.y - tw * 0.55, tw * 1.7, tw * 0.62);
    ctx.fillStyle = 'rgba(255,220,140,0.95)';
    ctx.fillRect(towerBase.x - tw * 0.7, towerTop.y - tw * 0.42, tw * 1.4, tw * 0.3);
    if (Math.floor(t * 1.4) % 2 === 0) {
      ctx.beginPath();
      ctx.arc(towerBase.x, towerTop.y - tw * 0.85, Math.max(1.6, tw * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = '#7dffb0';
      ctx.fill();
    }
  }
  const hangar = project(view, RUNWAY_X + 105, 0, z0 + 560);
  if (hangar && hangar.dz < 5200) {
    const hw = 64 * hangar.s, hh = 24 * hangar.s;
    if (hw > 4) {
      ctx.fillStyle = fogged(view, '#b8573f', hangar.dz);
      ctx.beginPath();
      ctx.moveTo(hangar.x - hw / 2, hangar.y);
      ctx.lineTo(hangar.x - hw / 2, hangar.y - hh * 0.55);
      ctx.quadraticCurveTo(hangar.x, hangar.y - hh * 1.25, hangar.x + hw / 2, hangar.y - hh * 0.55);
      ctx.lineTo(hangar.x + hw / 2, hangar.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Approach lights running toward the threshold.
  for (let i = 1; i <= 5; i++) {
    const pt = project(view, RUNWAY_X, 1.2, z0 - i * 62);
    if (!pt) continue;
    const r = Math.max(1.6, 3 * pt.s);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fillStyle = Math.floor(t * 2 + i) % 5 === 0 ? '#ffffff' : '#ffd27a';
    ctx.fill();
  }
}
