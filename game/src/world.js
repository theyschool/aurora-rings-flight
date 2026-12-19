// Aurora Rings — Sky Courier: shared world constants, palettes and the
// pseudo-3D projection every renderer draws through.
//
// World units are metres. The course runs north along +z through a river
// valley: x is lateral offset from the valley centre line, y is height above
// the valley floor. The camera chases behind and above the plane, so a world
// point projects by simple perspective division by its distance ahead.

export const VALLEY_HALF = 450;      // half width of the flat valley floor
export const CEILING = 540;          // soft altitude ceiling
export const RING_RADIUS = 44;       // metres, generous enough to thread
export const RUNWAY_X = 130;       // home strip sits east of the river
export const RUNWAY_HALF = 30;
export const RUNWAY_LENGTH = 1050;

// Deterministic hash noise: same valley every flight, no stored map.
export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Height of the terrain at a point: flat floor, then ridges climbing away
// on both sides with a wobbling crest line.
export function terrainHeight(x, z) {
  const ax = Math.abs(x);
  if (ax <= VALLEY_HALF) return 0;
  const climb = (ax - VALLEY_HALF) * 0.85;
  const crest = 60 * Math.sin(z * 0.0016 + (x > 0 ? 2.1 : 0.4))
    + 38 * Math.sin(z * 0.0043 + (x > 0 ? 5.0 : 1.2));
  return climb + Math.max(0, crest) * Math.min(1, (ax - VALLEY_HALF) / 260);
}

// The river meanders down the valley floor.
export function riverX(z) {
  return 150 * Math.sin(z * 0.00105) + 55 * Math.sin(z * 0.0027 + 1.3);
}

// Two palettes: the dawn the courier flies in, and the dusk she lands in.
export const PALETTES = {
  dawn: {
    skyTop: '#232c5e', skyMid: '#5d5fa8', skyLow: '#e8907c', horizon: '#ffd9a0',
    sun: '#fff3c4', sunGlow: 'rgba(255,190,110,0.55)',
    ridgeFar: '#6d6aa8', ridgeNear: '#3f4a78', snow: '#f4f0ff',
    fog: 'rgba(255,205,160,',
    fields: ['#7fae56', '#97bd5e', '#c9b968', '#6b9e52', '#a8c46a', '#8fae4e'],
    river: '#7fd4e8', riverBank: '#cbb98a',
    aurora: ['rgba(90,255,190,', 'rgba(120,200,255,', 'rgba(200,140,255,'],
  },
  dusk: {
    skyTop: '#191a3d', skyMid: '#4a3a72', skyLow: '#c65f6e', horizon: '#ffb37c',
    sun: '#ffd9a8', sunGlow: 'rgba(255,150,90,0.5)',
    ridgeFar: '#55487e', ridgeNear: '#2e2c52', snow: '#e8ddff',
    fog: 'rgba(255,170,130,',
    fields: ['#5d8a4c', '#71985a', '#a8945a', '#4f7d48', '#7fa05e', '#678a4a'],
    river: '#6fb8d8', riverBank: '#b3a078',
    aurora: ['rgba(90,255,190,', 'rgba(120,200,255,', 'rgba(200,140,255,'],
  },
};

// Build the view for one frame from the plane's state.
export function makeView(w, h, plane, t, paletteName) {
  return {
    w, h, t,
    cx: w / 2,
    cy: h * 0.46,
    focal: h * 1.05,
    camX: plane.x * 0.82,
    camY: plane.y + 16,
    camZ: plane.z - 46,
    pitchPx: -plane.pitch * h * 0.16,
    roll: plane.roll,
    palette: PALETTES[paletteName] || PALETTES.dawn,
  };
}

// Project a world point; null when behind the camera.
export function project(view, x, y, z) {
  const dz = z - view.camZ;
  if (dz < 3) return null;
  const s = view.focal / dz;
  return {
    x: view.cx + (x - view.camX) * s,
    y: view.cy - (y - view.camY) * s + view.pitchPx,
    s, dz,
  };
}

// Blend a hex colour toward the fog colour by distance ahead.
export function fogged(view, hex, dz) {
  const f = Math.min(0.78, Math.max(0, (dz - 500) / 5200));
  if (f <= 0) return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const fog = view.palette.horizon;
  const m = parseInt(fog.slice(1), 16);
  const fr = (m >> 16) & 255, fg = (m >> 8) & 255, fb = m & 255;
  const mix = (a, c) => Math.round(a + (c - a) * f);
  return `rgb(${mix(r, fr)},${mix(g, fg)},${mix(b, fb)})`;
}
