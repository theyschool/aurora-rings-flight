// Aurora Rings — Sky Courier: the ring course strung down the valley,
// pass/miss detection, and the sparkle burst when a ring is threaded.

import { RING_RADIUS, hash, project } from './world.js';

// Ten rings: a gentle opener, a low river skim, a climb through cloud,
// a slalom between the ridges, and a final gate lined up with the runway.
// Offsets are fixed so every courier flies the same course.
const COURSE = [
  { dz: 650, x: 0, y: 150 },
  { dz: 1350, x: -170, y: 120 },
  { dz: 2050, x: 150, y: 95 },
  { dz: 2750, x: 40, y: 210 },
  { dz: 3450, x: -210, y: 290 },
  { dz: 4200, x: 190, y: 330 },
  { dz: 4950, x: -120, y: 180 },
  { dz: 5700, x: 230, y: 140 },
  { dz: 6450, x: -160, y: 230 },
  { dz: 7250, x: 0, y: 165 },
];

export function makeCourse() {
  return COURSE.map((r, i) => ({
    index: i,
    x: r.x, y: r.y, z: r.dz,
    state: 'waiting', // waiting | passed
    flash: 0,
  }));
}

// The ring the courier must thread next, or null when the course is clear.
export function nextRing(rings) {
  return rings.find((r) => r.state === 'waiting') || null;
}

// Check the plane crossing the next ring's plane this frame.
// Returns { kind: 'pass', centre } / { kind: 'miss' } / null.
export function checkRingCrossing(rings, prevZ, plane) {
  const ring = nextRing(rings);
  if (!ring) return null;
  if (prevZ < ring.z && plane.z >= ring.z) {
    const dx = plane.x - ring.x;
    const dy = plane.y - ring.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= RING_RADIUS) {
      ring.state = 'passed';
      ring.flash = 1;
      return { kind: 'pass', ring, centre: 1 - dist / RING_RADIUS };
    }
    return { kind: 'miss', ring };
  }
  return null;
}

// A missed ring re-forms further down the valley so the delivery can still
// be completed — at a score and time cost handled by the caller.
export function reformRing(ring, planeZ) {
  ring.z = planeZ + 950;
  ring.x = Math.max(-260, Math.min(260, ring.x));
  ring.flash = 1;
}

export function drawRings(ctx, view, rings, t) {
  const next = nextRing(rings);
  const ordered = [...rings].sort((a, b) => b.z - a.z);
  for (const ring of ordered) {
    const c = project(view, ring.x, ring.y, ring.z);
    if (!c || c.dz > 6500) continue;
    const r = RING_RADIUS * c.s;
    if (r < 3) continue;
    const isNext = ring === next;
    const passed = ring.state === 'passed';
    const pulse = isNext ? 1 + Math.sin(t * 4.2) * 0.035 : 1;
    const rr = r * pulse;

    // Halo glow.
    const glow = ctx.createRadialGradient(c.x, c.y, rr * 0.55, c.x, c.y, rr * 1.5);
    const halo = passed ? 'rgba(110,255,160,' : isNext ? 'rgba(255,190,70,' : 'rgba(90,220,230,';
    glow.addColorStop(0, halo + '0)');
    glow.addColorStop(0.72, halo + (isNext ? '0.30)' : '0.16)'));
    glow.addColorStop(1, halo + '0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Torus body: dark rim, bright face, inner highlight.
    const face = passed ? '#4ade80' : isNext ? '#ffb52e' : '#2ec4d6';
    const rim = passed ? '#166534' : isNext ? '#92600a' : '#0e5a66';
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(2, rr * 0.17);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = face;
    ctx.lineWidth = Math.max(1.5, rr * 0.115);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr * 0.94, Math.PI * 1.05, Math.PI * 1.75);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1, rr * 0.045);
    ctx.stroke();

    // Rotating tick marks around the next ring, like a docking guide.
    if (isNext && rr > 26) {
      ctx.strokeStyle = 'rgba(255,240,200,0.95)';
      ctx.lineWidth = Math.max(2, rr * 0.035);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * 0.7;
        ctx.beginPath();
        ctx.moveTo(c.x + Math.cos(a) * rr * 1.12, c.y + Math.sin(a) * rr * 1.12);
        ctx.lineTo(c.x + Math.cos(a) * rr * 1.24, c.y + Math.sin(a) * rr * 1.24);
        ctx.stroke();
      }
    }

    // Beacon lights on the rim.
    if (rr > 18) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (isNext ? t * 0.7 : 0);
        const bx = c.x + Math.cos(a) * rr;
        const by = c.y + Math.sin(a) * rr;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.6, rr * 0.035), 0, Math.PI * 2);
        ctx.fillStyle = '#fff7dd';
        ctx.fill();
      }
    }

    // Number pennant above the ring.
    if (rr > 22) {
      const label = passed ? '✓' : String(ring.index + 1);
      ctx.font = `bold ${Math.max(13, Math.min(30, rr * 0.34))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const ly = c.y - rr - Math.max(14, rr * 0.22);
      ctx.fillStyle = 'rgba(16,24,40,0.72)';
      const tw = ctx.measureText(label).width + 18;
      ctx.beginPath();
      ctx.roundRect(c.x - tw / 2, ly - 14, tw, 28, 14);
      ctx.fill();
      ctx.fillStyle = isNext ? '#ffd166' : '#dff6ff';
      ctx.fillText(label, c.x, ly + 1);
    }
  }
}

// Sparkle particles burst from a threaded ring (screen-space, short-lived).
export function makeBurst(x, y, colour) {
  const parts = [];
  for (let i = 0; i < 46; i++) {
    const a = hash(i * 3 + x) * Math.PI * 2;
    const sp = 60 + hash(i * 3 + 1 + y) * 260;
    parts.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: 0.9 + hash(i * 3 + 2) * 0.5,
      age: 0,
      size: 2 + hash(i * 7) * 3.5,
      colour,
    });
  }
  return parts;
}

export function stepParticles(parts, dt) {
  for (const p of parts) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.vx *= (1 - 1.6 * dt);
  }
  return parts.filter((p) => p.age < p.life);
}

export function drawParticles(ctx, parts) {
  for (const p of parts) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * fade + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
