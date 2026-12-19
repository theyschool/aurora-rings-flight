// Aurora Rings — Sky Courier: the courier plane, drawn vector by vector in
// a rear three-quarter chase view — swept wings with ailerons, glass canopy,
// tail fin, blurred propeller, nav lights and wingtip contrails.

function shape(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Draw the plane centred at (cx, cy), banked by `roll` radians and pitched
// by `pitch` (-1 dive .. 1 climb). `scale` sizes her to the window; `t`
// drives the propeller blur and strobe.
export function drawAircraft(ctx, cx, cy, scale, roll, pitch, t, boost) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll * 0.82);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.10));
  const lift = -pitch * 14;
  ctx.translate(0, lift);

  const cream = '#f6ead2', creamShade = '#e2cfab', teal = '#177e89';
  const tealDark = '#0f5a63', orange = '#f0762e', ink = '#22303e';

  // Wingtip contrails when boosting or pulling hard.
  if (boost > 0.25) {
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * boost})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 208, 26);
      ctx.quadraticCurveTo(side * 196, 74, side * 168, 128);
      ctx.stroke();
    }
  }

  // Main wings, swept back, with teal tips and orange cheat stripes.
  for (const side of [-1, 1]) {
    shape(ctx, [
      [side * 18, -34], [side * 212, 8], [side * 216, 26], [side * 30, 34],
    ], cream);
    shape(ctx, [
      [side * 168, -2], [side * 212, 8], [side * 216, 26], [side * 172, 24],
    ], teal);
    shape(ctx, [
      [side * 44, -22], [side * 160, 0], [side * 162, 9], [side * 46, -6],
    ], orange);
    // Aileron hinge line.
    ctx.strokeStyle = 'rgba(34,48,62,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 96, 20);
    ctx.lineTo(side * 196, 22);
    ctx.stroke();
    // Registration on the right wing.
    if (side > 0) {
      ctx.save();
      ctx.translate(112, 4);
      ctx.rotate(0.10);
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.fillText('AR-27', 0, 0);
      ctx.restore();
    }
  }

  // Horizontal stabilisers at the tail.
  for (const side of [-1, 1]) {
    shape(ctx, [
      [side * 10, 74], [side * 84, 96], [side * 86, 108], [side * 14, 98],
    ], teal);
  }

  // Fuselage: a tapered body from tail (near, low) to nose (far, high).
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, creamShade);
  body.addColorStop(0.38, cream);
  body.addColorStop(0.62, '#fffaf0');
  body.addColorStop(1, creamShade);
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(24, -88, 34, -52, 33, -8);
  ctx.bezierCurveTo(32, 40, 24, 82, 13, 104);
  ctx.lineTo(-13, 104);
  ctx.bezierCurveTo(-24, 82, -32, 40, -33, -8);
  ctx.bezierCurveTo(-34, -52, -24, -88, 0, -96);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,62,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Orange spine stripe running to the tail.
  shape(ctx, [[-6, -60], [6, -60], [4, 100], [-4, 100]], orange);

  // Canopy glass with a dawn highlight.
  const glass = ctx.createLinearGradient(-20, -70, 20, -10);
  glass.addColorStop(0, '#bfe9f2');
  glass.addColorStop(0.45, '#3d7ea6');
  glass.addColorStop(1, '#1d4258');
  ellipse(ctx, 0, -38, 21, 34, 0, glass);
  ellipse(ctx, -8, -52, 7, 16, -0.35, 'rgba(255,255,255,0.75)');
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -38, 21, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-20, -30);
  ctx.quadraticCurveTo(0, -22, 20, -30);
  ctx.stroke();

  // Vertical tail fin with the aurora-ring emblem.
  shape(ctx, [[-3, 58], [4, 58], [7, 118], [-8, 118]], tealDark);
  shape(ctx, [[-3, 58], [4, 58], [5, 86], [-5, 86]], teal);
  ctx.beginPath();
  ctx.arc(0, 100, 9, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 100, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();

  // Engine cowling, spinner and blurred propeller disc at the nose.
  ellipse(ctx, 0, -88, 17, 15, 0, tealDark);
  const propAngle = t * 46;
  ctx.save();
  ctx.translate(0, -94);
  ctx.fillStyle = 'rgba(30,36,46,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(Math.sin(propAngle) * 0.16);
  ctx.fillStyle = 'rgba(30,36,46,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 60, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, 0, -94, 8, 8, 0, orange);

  // Exhaust stubs and a soft heat shimmer.
  ctx.fillStyle = ink;
  ctx.fillRect(-30, -66, 7, 12);
  ctx.fillRect(23, -66, 7, 12);

  // Navigation lights: red left, green right, white tail strobe.
  const strobe = (t % 1.1) < 0.07;
  for (const [x, colour] of [[-214, '#ff4d4d'], [214, '#3dff7a']]) {
    const g = ctx.createRadialGradient(x, 18, 1, x, 18, 20);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, 18, 20, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, x, 18, 4.5, 4.5, 0, colour);
  }
  if (strobe) ellipse(ctx, 0, 112, 6, 6, 0, '#ffffff');

  ctx.restore();
}

// Soft shadow on the ground beneath the plane; shrinks as she climbs.
export function drawPlaneShadow(ctx, view, plane, projectFn) {
  const pt = projectFn(view, plane.x + 14, 0.5, plane.z + 34);
  if (!pt) return;
  const r = Math.max(6, 1500 / (60 + plane.y));
  ctx.beginPath();
  ctx.ellipse(pt.x, pt.y, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(20,34,24,${Math.max(0.06, 0.34 - plane.y / 1400)})`;
  ctx.fill();
}
