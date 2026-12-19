// Renderer for LANTERN LINE: a chase view over a lantern-lit valley.
// Layered mountain silhouettes, a perspective valley floor with river and
// village lights, beacon rings and the home strip ahead, the mailplane
// large in frame with lit instruments, and a full HUD: score, timer,
// active contract, live event ticker, gauges and a route minimap.

import { clamp, lerp } from './model.js';

export const W = 1280, H = 480;
const HORIZON = 196;

function ridge(ctx, seed, base, amp, color, offset, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 60);
  for (let x = 0; x <= W; x += 16) {
    const u = (x + offset) * 0.004 + seed * 17.3;
    const y = base - Math.pow(Math.abs(Math.sin(u) * 0.62 + Math.sin(u * 2.7 + 1.3) * 0.38), 0.62) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 60);
  ctx.closePath(); ctx.fill();
}

function stars(ctx, seed, t) {
  for (let i = 0; i < 130; i++) {
    const x = ((i * 197.3 + seed * 61) % W);
    const y = ((i * 89.7 + seed * 37) % (HORIZON - 24));
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + i * 1.7));
    ctx.fillStyle = `rgba(230,238,255,${(0.25 + tw * 0.6).toFixed(2)})`;
    const s = i % 9 === 0 ? 2.2 : 1.3;
    ctx.fillRect(x, y, s, s);
  }
}

function moon(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 74);
  glow.addColorStop(0, 'rgba(255,244,200,0.5)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 74, 0, 7); ctx.fill();
  ctx.fillStyle = '#fdf3cf'; ctx.beginPath(); ctx.arc(x, y, 25, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,0.55)';
  for (const [dx, dy, r] of [[-8, -5, 5], [7, 8, 4], [10, -10, 3], [-13, 9, 3]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill();
  }
}

// Project a valley point (x across, y altitude band, z ahead of plane)
// to screen space. Returns null behind the camera.
function project(g, x, y, z) {
  const dz = z - g.plane.z;
  if (dz < 12) return null;
  const scale = 620 / dz;
  const sx = W / 2 + (x - g.plane.x * 0.55) * 560 * scale;
  const sy = HORIZON + 34 + (g.plane.y - y) * 330 * scale + 90 * scale;
  return { x: sx, y: sy, scale, dz };
}

function valleyFloor(ctx, g) {
  const r = g.range;
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, r.floor); grad.addColorStop(1, '#0a2426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON + 18, W, H - HORIZON);
  // Perspective field strips rushing under the wings.
  const rows = 15;
  for (let i = 0; i < rows; i++) {
    const f = ((i / rows) + (g.plane.z * 0.00042) % (1 / rows)) ** 1.7;
    const y = HORIZON + 22 + f * (H - HORIZON - 22);
    ctx.strokeStyle = `rgba(120,220,190,${0.05 + f * 0.16})`;
    ctx.lineWidth = 1 + f * 2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let i = -7; i <= 7; i++) {
    ctx.strokeStyle = 'rgba(120,220,190,0.10)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 34 - g.plane.x * 90, HORIZON + 22);
    ctx.lineTo(W / 2 + i * 210 - g.plane.x * 330, H);
    ctx.stroke();
  }
  // The river: a bright ribbon that tells you where the valley bends.
  ctx.strokeStyle = r.river; ctx.globalAlpha = 0.75; ctx.lineCap = 'round';
  for (let s = 0; s < 26; s++) {
    const z0 = g.plane.z + s * 190, z1 = z0 + 190;
    const rx = (zz) => Math.sin(zz * 0.00045 + g.seed) * 0.42;
    const a = project(g, rx(z0), 0.015, z0), b = project(g, rx(z1), 0.015, z1);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, 9 * a.scale);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Village light clusters scattered on the floor.
  for (let i = 0; i < 46; i++) {
    const zz = g.plane.z + ((i * 733 + g.seed * 911) % 5200) + 120;
    const xx = Math.sin(i * 12.9898 + g.seed) * 0.95;
    const pt = project(g, xx, 0.02, zz);
    if (!pt || pt.y > H - 6) continue;
    const warm = i % 3 === 0;
    ctx.fillStyle = warm ? 'rgba(255,180,84,0.95)' : 'rgba(255,226,160,0.9)';
    const s = clamp(3.4 * pt.scale, 1, 4.5);
    ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s * 0.8);
    if (pt.scale > 0.16) {
      ctx.fillStyle = 'rgba(255,180,84,0.16)';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, s * 3.2, 0, 7); ctx.fill();
    }
  }
  // Pine silhouettes near the floor edges for speed sensation.
  ctx.fillStyle = 'rgba(6,26,24,0.9)';
  for (let i = 0; i < 30; i++) {
    const zz = g.plane.z + ((i * 521 + 260) % 3000) + 90;
    const side = i % 2 ? 1 : -1;
    const pt = project(g, side * (0.86 + (i % 5) * 0.05), 0.02, zz);
    if (!pt || pt.y > H) continue;
    const h = clamp(64 * pt.scale, 3, 74), w = h * 0.34;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - h); ctx.lineTo(pt.x - w / 2, pt.y); ctx.lineTo(pt.x + w / 2, pt.y);
    ctx.closePath(); ctx.fill();
  }
}

function beaconRing(ctx, g, leg, active, t) {
  const pt = project(g, leg.x, leg.y, leg.z);
  if (!pt) return;
  const r = Math.max(4, leg.r * 560 * pt.scale);
  if (pt.x < -r || pt.x > W + r || pt.y < -r || pt.y > H + r) return;
  const lit = leg.done;
  const pulse = active ? 1 + Math.sin(t * 5) * 0.05 : 1;
  // Lantern posts either side of the ring, flames lit when threaded.
  for (const side of [-1, 1]) {
    const px = pt.x + side * r * 1.02;
    ctx.strokeStyle = 'rgba(30,20,14,0.9)'; ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath(); ctx.moveTo(px, pt.y + r * 0.2); ctx.lineTo(px, pt.y + r * 1.7); ctx.stroke();
    const flame = lit ? '#ffd166' : active ? '#ffb454' : 'rgba(255,180,84,0.4)';
    const fg = ctx.createRadialGradient(px, pt.y + r * 0.14, 1, px, pt.y + r * 0.14, r * 0.42);
    fg.addColorStop(0, flame); fg.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(px, pt.y + r * 0.14, r * 0.42, 0, 7); ctx.fill();
  }
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.strokeStyle = lit ? '#ffd166' : active ? '#ffb454' : 'rgba(255,196,110,0.45)';
  ctx.beginPath(); ctx.arc(pt.x, pt.y, r * pulse, 0, 7); ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.strokeStyle = lit ? 'rgba(255,240,190,0.95)' : 'rgba(255,226,170,0.6)';
  ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 0.8 * pulse, 0, 7); ctx.stroke();
  // Centre pip: the needle you thread for the bonus.
  ctx.fillStyle = active ? '#fff2cf' : 'rgba(255,242,207,0.5)';
  ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(1.6, r * 0.05), 0, 7); ctx.fill();
  if (active && pt.dz > 500) {
    ctx.fillStyle = 'rgba(255,242,207,0.92)';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(pt.dz / 10)}0 m`, pt.x, pt.y - r - 8);
  }
}

function dropZone(ctx, g, leg, active, t) {
  const pt = project(g, leg.x, 0.02, leg.z);
  if (!pt) return;
  const r = Math.max(5, 0.3 * 560 * pt.scale);
  ctx.strokeStyle = leg.done ? '#7fe8a8' : active ? '#a8ffc8' : 'rgba(168,255,200,0.4)';
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r, r * 0.3, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * 0.55, r * 0.17, 0, 0, 7); ctx.stroke();
  // Village rooftops with lit windows under the target.
  const houses = 5;
  for (let i = 0; i < houses; i++) {
    const hx = pt.x + (i - 2) * r * 0.42, hw = r * 0.3, hh = r * (0.22 + (i % 3) * 0.07);
    ctx.fillStyle = '#12262e';
    ctx.fillRect(hx - hw / 2, pt.y - hh, hw, hh);
    ctx.fillStyle = '#1d3a44';
    ctx.beginPath(); ctx.moveTo(hx - hw * 0.62, pt.y - hh); ctx.lineTo(hx, pt.y - hh * 1.45);
    ctx.lineTo(hx + hw * 0.62, pt.y - hh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(hx - hw * 0.22, pt.y - hh * 0.62, Math.max(1.4, hw * 0.16), Math.max(1.4, hh * 0.2));
    ctx.fillRect(hx + hw * 0.08, pt.y - hh * 0.62, Math.max(1.4, hw * 0.16), Math.max(1.4, hh * 0.2));
  }
  if (active) {
    ctx.fillStyle = 'rgba(220,255,232,0.95)';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${leg.village} — SPACE to drop`, pt.x, pt.y - r * 0.62 - 10 + Math.sin(t * 4) * 2);
  }
}

function runway(ctx, g, leg, active) {
  const near = project(g, leg.x, 0.015, leg.z + 620);
  const far = project(g, leg.x, 0.015, leg.z - 700);
  if (!near || !far) return;
  const nw = 0.24 * 560 * near.scale, fw = 0.24 * 560 * far.scale;
  ctx.fillStyle = '#33505f';
  ctx.beginPath();
  ctx.moveTo(far.x - fw, far.y); ctx.lineTo(far.x + fw, far.y);
  ctx.lineTo(near.x + nw, near.y); ctx.lineTo(near.x - nw, near.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(240,246,255,0.75)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(far.x-fw,far.y); ctx.lineTo(near.x-nw,near.y); ctx.moveTo(far.x+fw,far.y); ctx.lineTo(near.x+nw,near.y); ctx.stroke();
  // Edge lanterns marching down the strip.
  for (let i = 0; i <= 8; i++) {
    const zz = leg.z - 700 + i * 165;
    for (const side of [-1, 1]) {
      const pt = project(g, leg.x + side * 0.26, 0.02, zz);
      if (!pt) continue;
      const s = clamp(5 * pt.scale, 1.4, 6);
      const fg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, s * 3);
      fg.addColorStop(0, '#ffd166'); fg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * 0.55, 0, 7); ctx.fill();
    }
  }
  // Threshold bars and centreline dashes.
  ctx.fillStyle = 'rgba(240,246,255,0.9)';
  for (let i = -2; i <= 2; i++) {
    const pt = project(g, leg.x + i * 0.07, 0.015, leg.z - 640);
    if (pt) ctx.fillRect(pt.x - 3 * pt.scale, pt.y - 1.5, 6 * pt.scale, 3);
  }
  for (let i = 0; i < 7; i++) {
    const pt = project(g, leg.x, 0.015, leg.z - 480 + i * 160);
    if (pt) ctx.fillRect(pt.x - 2.4 * pt.scale, pt.y - 1.2, 4.8 * pt.scale, 2.4);
  }
  if (active) {
    ctx.fillStyle = 'rgba(255,242,207,0.95)';
    ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HOME STRIP — gear down, sink gentle', far.x, far.y - 16);
  }
}

function weatherFx(ctx, g, t) {
  if (g.weather === 'rain') {
    ctx.strokeStyle = 'rgba(170,220,255,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 149.3 + t * 620) % (W + 60) - 30;
      const y = (i * 97.7 + t * 980) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  } else if (g.weather === 'snow') {
    ctx.fillStyle = 'rgba(240,246,255,0.8)';
    for (let i = 0; i < 110; i++) {
      const x = (i * 131.7 + Math.sin(t + i) * 22 + t * 46) % W;
      const y = (i * 83.3 + t * 74) % H;
      ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, 7); ctx.fill();
    }
  }
  // Low cloud wisps drifting past the wings.
  for (let i = 0; i < 7; i++) {
    const zz = g.plane.z + ((i * 911 + 500) % 3600) + 200;
    const pt = project(g, Math.sin(i * 7.3 + g.seed) * 0.8, 0.55 + (i % 3) * 0.14, zz);
    if (!pt) continue;
    const w = clamp(220 * pt.scale, 16, 190);
    ctx.fillStyle = 'rgba(200,216,238,0.08)';
    for (const [ox, oy, s] of [[0, 0, 1], [-0.5, 0.08, 0.7], [0.5, 0.06, 0.75]]) {
      ctx.beginPath(); ctx.ellipse(pt.x + ox * w, pt.y + oy * w, w * 0.5 * s, w * 0.14 * s, 0, 0, 7); ctx.fill();
    }
  }
}

// The mailplane, seen from behind and slightly above: biplane wings, lit
// cockpit, spinning prop blur, mail sacks, and the great stern lantern
// that gives the Line its name. Banks and pitches with the airframe.
export function drawPlane(ctx, g, cx, cy, s) {
  const p = g.plane, ship = g.ship;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.55);
  ctx.scale(s, s * (1 - Math.abs(p.pitch) * 0.1));
  // Lantern glow behind the tail.
  const glow = ctx.createRadialGradient(0, 26, 2, 0, 26, 120);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 26, 120, 0, 7); ctx.fill();
  // Lower wing, then upper wing with struts.
  const wing = (y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-w, y); ctx.quadraticCurveTo(-w * 0.4, y - h * 1.6, 0, y - h);
    ctx.quadraticCurveTo(w * 0.4, y - h * 1.6, w, y);
    ctx.quadraticCurveTo(w * 0.4, y + h * 1.2, 0, y + h * 0.7);
    ctx.quadraticCurveTo(-w * 0.4, y + h * 1.2, -w, y);
    ctx.closePath(); ctx.fill();
  };
  wing(16, 138, 14, ship.trim);
  ctx.strokeStyle = 'rgba(20,14,10,0.8)'; ctx.lineWidth = 2.4;
  for (const sx of [-96, -52, 52, 96]) {
    ctx.beginPath(); ctx.moveTo(sx, 12); ctx.lineTo(sx * 0.94, -26); ctx.stroke();
  }
  wing(-30, 152, 15, ship.color);
  // Wing roundels and lantern tips.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#fdf6e0';
    ctx.beginPath(); ctx.ellipse(side * 112, -30, 16, 7, side * 0.06, 0, 7); ctx.fill();
    ctx.fillStyle = ship.trim;
    ctx.beginPath(); ctx.ellipse(side * 112, -30, 8, 3.6, side * 0.06, 0, 7); ctx.fill();
    const tip = ctx.createRadialGradient(side * 150, -28, 1, side * 150, -28, 26);
    tip.addColorStop(0, side < 0 ? 'rgba(255,90,80,0.95)' : 'rgba(90,255,150,0.95)');
    tip.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = tip; ctx.beginPath(); ctx.arc(side * 150, -28, 26, 0, 7); ctx.fill();
  }
  // Fuselage tapering to the tail.
  const body = ctx.createLinearGradient(0, -34, 0, 44);
  body.addColorStop(0, ship.color); body.addColorStop(1, ship.trim);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-21, -26); ctx.quadraticCurveTo(-24, 8, -8, 34);
  ctx.lineTo(8, 34); ctx.quadraticCurveTo(24, 8, 21, -26);
  ctx.quadraticCurveTo(0, -38, -21, -26);
  ctx.closePath(); ctx.fill();
  // Tailplane and rudder with the Line's lantern mark.
  wing(36, 62, 7, ship.color);
  ctx.fillStyle = ship.trim;
  ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(3, 8); ctx.lineTo(5, 40); ctx.lineTo(-5, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 24, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(0, 24, 3, 0, 7); ctx.fill();
  // Cockpit with lit instruments and the pilot's silhouette.
  ctx.fillStyle = '#101c26';
  ctx.beginPath(); ctx.ellipse(0, -22, 12.5, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c1c12';
  ctx.beginPath(); ctx.arc(0, -24, 6.4, 0, 7); ctx.fill(); // helmet
  ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.2; // scarf streaming
  ctx.beginPath(); ctx.moveTo(4, -20);
  ctx.quadraticCurveTo(20, -14 + Math.sin(p.prop * 2.1) * 3, 34, -6 + Math.sin(p.prop * 2.1 + 1) * 4);
  ctx.stroke();
  ctx.fillStyle = '#8affc8';
  for (const [dx, dy] of [[-7, -17], [0, -15.5], [7, -17]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 1.7, 0, 7); ctx.fill();
  }
  // Mail sacks lashed behind the cockpit.
  for (const [dx, dy, r] of [[-11, -4, 8], [11, -4, 8], [0, 2, 9]]) {
    ctx.fillStyle = '#c8a86a';
    ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 0.82, dx * 0.02, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,30,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(dx - r * 0.7, dy - r * 0.4); ctx.lineTo(dx + r * 0.7, dy + r * 0.4); ctx.stroke();
  }
  // Prop blur ahead of the nose.
  ctx.strokeStyle = 'rgba(230,238,248,0.28)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, -40, 44, 7, Math.sin(p.prop) * 0.12, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,238,248,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -40, 52, 9, Math.cos(p.prop) * 0.1, 0, 7); ctx.stroke();
  // Landing gear when lowered for the strip.
  if (p.gear) {
    ctx.strokeStyle = '#14100c'; ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 12, 22); ctx.lineTo(side * 30, 46); ctx.stroke();
      ctx.fillStyle = '#0c0c0e';
      ctx.beginPath(); ctx.arc(side * 32, 50, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a94a0'; ctx.beginPath(); ctx.arc(side * 32, 50, 3.2, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,20,30,0.72)';
  ctx.strokeStyle = 'rgba(255,196,110,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
}

function gauge(ctx, x, y, r, frac, label, value, color) {
  ctx.fillStyle = 'rgba(10,24,36,0.9)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#ffe2aa' : 'rgba(255,226,170,0.45)';
    ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
    ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)); ctx.stroke();
  ctx.fillStyle = '#fff2cf'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,242,207,0.85)';
  ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r - 4);
  ctx.font = '800 13px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y + 15);
}

function hud(ctx, g) {
  const p = g.plane;
  // Top bar: score, combo, timer against par, sortie identity.
  panel(ctx, 14, 12, 430, 54);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(g.score.toLocaleString('en-US'), 28, 44);
  ctx.fillStyle = 'rgba(255,242,207,0.8)'; ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('SCORE', 28, 60);
  ctx.fillStyle = g.combo >= 3 ? '#7fe8a8' : '#fff2cf';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`×${g.combo}`, 168, 44);
  ctx.fillStyle = 'rgba(255,242,207,0.8)'; ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('COMBO', 168, 60);
  const mm = String(Math.floor(g.t / 60)).padStart(2, '0');
  const ss = String(Math.floor(g.t % 60)).padStart(2, '0');
  ctx.fillStyle = g.t > g.sortie.par ? '#ff9a7a' : '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`${mm}:${ss}`, 238, 44);
  ctx.fillStyle = 'rgba(255,242,207,0.8)'; ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText(`PAR ${Math.floor(g.sortie.par / 60)}:${String(g.sortie.par % 60).padStart(2, '0')}`, 238, 60);
  ctx.fillStyle = '#ffb454'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`SORTIE ${g.sortie.n}/36`, 330, 38);
  ctx.fillStyle = 'rgba(255,242,207,0.85)'; ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillText(g.range.name, 330, 56);

  // Contract card, top right: who, what, and the active leg.
  panel(ctx, W - 356, 12, 342, 96);
  const leg = g.legs[g.leg];
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(g.contract.name.toUpperCase(), W - 340, 36);
  ctx.fillStyle = '#fff2cf'; ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillText(`${g.contract.from} → ${g.contract.to}`, W - 340, 55);
  ctx.fillStyle = 'rgba(255,242,207,0.75)'; ctx.font = 'italic 600 11.5px system-ui, sans-serif';
  ctx.fillText(`“${g.contract.cargo}”`, W - 340, 72);
  ctx.fillStyle = '#7fe8a8'; ctx.font = '800 13px system-ui, sans-serif';
  const legText = !leg ? 'Sortie complete'
    : leg.kind === 'beacon' ? `◆ Light beacon ${g.leg + 1} of ${g.legs.length}`
    : leg.kind === 'drop' ? `✉ Drop mail over ${leg.village}`
    : '🛬 Land on the home strip';
  ctx.fillText(legText, W - 340, 94);
  // Leg pips.
  g.legs.forEach((l, i) => {
    ctx.fillStyle = l.done ? '#7fe8a8' : i === g.leg ? '#ffd166' : 'rgba(255,242,207,0.3)';
    ctx.beginPath(); ctx.arc(W - 24 - (g.legs.length - i) * 14, 32, 4.2, 0, 7); ctx.fill();
  });

  // Instruments, bottom left: altitude, speed, heading — always lit.
  panel(ctx, 14, H - 118, 252, 104);
  gauge(ctx, 58, H - 68, 34, p.y, 'ALT FT', String(Math.round(400 + p.y * 5200)), '#7fd4e8');
  gauge(ctx, 138, H - 68, 34, p.speed / 190, 'KNOTS', String(Math.round(p.speed)), '#ffd166');
  gauge(ctx, 218, H - 68, 34, p.heading / 360, 'HDG', `${String(Math.round(p.heading)).padStart(3, '0')}°`, '#a8ffc8');
  // Fuel and hull bars under the gauges' panel edge.
  const bar = (x, y, w, frac, color, label) => {
    ctx.fillStyle = 'rgba(255,242,207,0.75)'; ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText(label, x, y - 3);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 8, 4); ctx.fill();
    ctx.fillStyle = frac < 0.25 ? '#ff7a5c' : color;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), 8, 4); ctx.fill();
  };
  bar(282, H - 96, 118, g.fuel / g.fuelMax, '#ffb454', `FUEL ${Math.round(g.fuel / g.fuelMax * 100)}%`);
  bar(282, H - 66, 118, g.hull / 140, '#7fe8a8', `HULL ${Math.round(g.hull)}`);
  ctx.fillStyle = '#fff2cf'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`✉ sacks ${g.sacks}   wind ${Math.round(g.wind)} kt ${g.gust > 0.3 ? '→ gust!' : g.gust < -0.3 ? '← gust!' : ''}`, 282, H - 34);
  ctx.fillStyle = p.gear ? '#7fe8a8' : 'rgba(255,242,207,0.6)';
  ctx.fillText(p.gear ? 'GEAR DOWN' : 'gear up (G)', 282, H - 16);

  // Route minimap, bottom right: valley line, legs, plane.
  panel(ctx, W - 214, H - 118, 200, 104);
  ctx.fillStyle = 'rgba(255,242,207,0.85)'; ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText('LANTERN LINE ROUTE', W - 200, H - 100);
  const mx = W - 196, mw = 164, my = H - 88, mh = 58;
  ctx.strokeStyle = 'rgba(127,212,232,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const zz = g.legs[g.legs.length - 1].z * (i / 24);
    const x = mx + Math.sin(zz * 0.00045 + g.seed) * 0.42 * mw * 0.5 + mw / 2;
    const y = my + mh - (i / 24) * mh;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  const zMax = g.legs[g.legs.length - 1].z;
  g.legs.forEach((l, i) => {
    const x = mx + mw / 2 + l.x * mw * 0.42;
    const y = my + mh - (l.z / zMax) * mh;
    ctx.fillStyle = l.done ? '#7fe8a8' : i === g.leg ? '#ffd166' : 'rgba(255,242,207,0.55)';
    ctx.beginPath(); ctx.arc(x, y, i === g.leg ? 4.6 : 3.2, 0, 7); ctx.fill();
  });
  const py = my + mh - clamp(p.z / zMax, 0, 1) * mh;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx + mw / 2 + p.x * mw * 0.42, py - 6);
  ctx.lineTo(mx + mw / 2 + p.x * mw * 0.42 - 5, py + 5);
  ctx.lineTo(mx + mw / 2 + p.x * mw * 0.42 + 5, py + 5);
  ctx.closePath(); ctx.fill();

  // Live event ticker, bottom centre.
  const ev = g.events[g.events.length - 1];
  if (ev && g.t - ev.t < 6) {
    ctx.font = '700 14.5px system-ui, sans-serif';
    const w = ctx.measureText(ev.text).width + 36;
    panel(ctx, W / 2 - w / 2, H - 44, w, 30);
    ctx.fillStyle = '#fff2cf'; ctx.textAlign = 'center';
    ctx.fillText(ev.text, W / 2, H - 24);
    ctx.textAlign = 'left';
  }
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255,209,102,${(g.flash * 0.13).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export function drawScene(ctx, g, t) {
  const r = g.range;
  const shakeX = g.shake ? (Math.sin(t * 47) * g.shake * 5) : 0;
  const shakeY = g.shake ? (Math.cos(t * 53) * g.shake * 4) : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  sky.addColorStop(0, r.sky[0]); sky.addColorStop(0.62, r.sky[1]); sky.addColorStop(1, r.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(-8, -8, W + 16, H + 16);
  stars(ctx, g.seed, t);
  moon(ctx, W - 468, 64);
  const off = g.plane.z * 0.02 - g.plane.x * 60;
  ridge(ctx, 3, HORIZON - 58, 92, r.far, off * 0.25, g.range.id === 'vesper');
  ridge(ctx, 7, HORIZON - 26, 78, r.mid, off * 0.55, g.range.id === 'vesper');
  ridge(ctx, 11, HORIZON + 6, 62, r.near, off, false);
  valleyFloor(ctx, g);
  // Legs far-to-near so nearer rings draw over distant ones.
  const sorted = g.legs.map((l, i) => [l, i]).sort((a, b) => b[0].z - a[0].z);
  for (const [leg, i] of sorted) {
    if (leg.z - g.plane.z > 5600 || leg.z - g.plane.z < -500) continue;
    if (leg.kind === 'beacon') beaconRing(ctx, g, leg, i === g.leg, t);
    else if (leg.kind === 'drop') dropZone(ctx, g, leg, i === g.leg, t);
    else runway(ctx, g, leg, i === g.leg);
  }
  // Falling sacks with little parachutes.
  for (const d of g.drops) {
    const pt = project(g, d.x, d.y, d.z);
    if (!pt) continue;
    const s = clamp(26 * pt.scale, 3, 26);
    ctx.fillStyle = '#f0644b';
    ctx.beginPath(); ctx.arc(pt.x, pt.y - s * 0.5, s * 0.62, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,242,207,0.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pt.x - s * 0.6, pt.y - s * 0.5); ctx.lineTo(pt.x, pt.y + s * 0.3);
    ctx.moveTo(pt.x + s * 0.6, pt.y - s * 0.5); ctx.lineTo(pt.x, pt.y + s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#c8a86a';
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y + s * 0.55, s * 0.42, s * 0.36, 0, 0, 7); ctx.fill();
  }
  // Particles: exhaust smoke and beacon sparks.
  for (const pt of g.particles) {
    const pr = project(g, pt.x, pt.y, pt.z);
    if (!pr) continue;
    if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color || '#ffd166';
      ctx.globalAlpha = clamp(pt.life, 0, 1);
      ctx.beginPath(); ctx.arc(pr.x, pr.y, clamp(4 * pr.scale, 1, 4), 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = `rgba(200,210,220,${(pt.life * 0.16).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, clamp(16 * pr.scale, 2, 15), 0, 7); ctx.fill();
    }
  }
  weatherFx(ctx, g, t);
  // The plane herself, large and centred low: the cover's hero.
  const px = W / 2 + g.plane.x * 130;
  const py = 322 - g.plane.y * 56 + Math.sin(t * 2.2) * 2.5;
  drawPlane(ctx, g, px, py, 1.06);
  ctx.restore();
  hud(ctx, g);
}
