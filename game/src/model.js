// Flight model and sortie rules for LANTERN LINE.
// Arcade-but-honest: energy trades between speed and altitude, wind pushes
// the airframe sideways, gusts arrive as events, fuel burns with throttle,
// and a landing is judged on sink rate, alignment and strip position.

import { AIRCRAFT, CONTRACTS, RANGES, campaign, layout, rng } from './data.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function newSave() {
  return {
    stamps: 0, sortie: 1, aircraft: 0, unlocked: [true, false, false, false, false],
    refits: {}, feats: {}, best: {}, flown: 0, landed: 0, beaconsLit: 0, sacksDropped: 0,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem('lantern-line-save');
    if (raw) return { ...newSave(), ...JSON.parse(raw) };
  } catch { /* private mode: fly without a save */ }
  return newSave();
}

export function storeSave(save) {
  try { localStorage.setItem('lantern-line-save', JSON.stringify(save)); } catch { /* ignore */ }
}

// One sortie in progress. `plane` is the airframe state the renderer reads;
// `legs` is the contract chain; `events` feeds the live ticker on the HUD.
export function startSortie(save, sortieN, seed) {
  const table = campaign();
  const sortie = table[clamp(sortieN, 1, 36) - 1];
  const ship = AIRCRAFT[save.aircraft];
  const legs = layout(sortie, seed);
  const fuelMax = 100 * (save.refits.tanks ? 1.35 : 1);
  return {
    sortie, ship, range: RANGES[sortie.range], contract: CONTRACTS[sortie.contract],
    legs, leg: 0, seed, t: 0, score: 0, combo: 0, bestCombo: 0, centred: 0,
    fuel: fuelMax, fuelMax, hull: ship.hull + (save.refits.armor ? 40 : 0),
    sacks: ship.cargo + (save.refits.rack ? 2 : 0),
    plane: {
      x: 0, y: 0.45, z: 0, vx: 0, vy: 0, heading: 352, speed: ship.speed * 0.82,
      throttle: 0.72, bank: 0, pitch: 0, gear: false, prop: 0,
    },
    wind: sortie.wind, gust: 0, gustT: 6, weather: RANGES[sortie.range].weather,
    events: [{ t: 0, text: `${CONTRACTS[sortie.contract].from} waves you off — ${CONTRACTS[sortie.contract].cargo}` }],
    particles: [], drops: [], state: 'fly', result: null, shake: 0, flash: 0,
    rand: rng(seed * 31 + sortieN),
  };
}

function say(g, text) {
  g.events.push({ t: g.t, text });
  if (g.events.length > 6) g.events.shift();
}

// Advance the simulation by dt seconds. `input` is {roll, pitch, throttle,
// drop, gear} with roll/pitch in -1..1. Returns nothing; read g.state.
export function step(g, input, dt) {
  if (g.state !== 'fly') return;
  const p = g.plane, ship = g.ship;
  g.t += dt;
  p.prop += dt * (14 + p.throttle * 30);

  // Throttle and energy: climbing bleeds speed, diving buys it back.
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0.15, 1);
  const cruise = ship.speed * (g.saveRefitTurbo ? 1.12 : 1);
  const targetSpeed = cruise * (0.55 + p.throttle * 0.62) - p.vy * 260;
  p.speed = lerp(p.speed, clamp(targetSpeed, 52, cruise * 1.28), dt * 0.7);
  const stall = p.speed < 68;

  // Gusts: scheduled events that shove the airframe and shake the frame.
  g.gustT -= dt;
  if (g.gustT <= 0) {
    g.gust = (g.rand() * 2 - 1) * (0.5 + g.wind / 22);
    g.gustT = 5 + g.rand() * 7;
    if (Math.abs(g.gust) > 0.55) say(g, g.gust > 0 ? 'Gust off the ridge — hold her steady!' : 'Downdraft in the valley — nose down, keep speed!');
    g.shake = Math.min(1, Math.abs(g.gust));
  }
  g.gust = lerp(g.gust, 0, dt * 0.45);
  g.shake = Math.max(0, g.shake - dt * 1.4);
  g.flash = Math.max(0, g.flash - dt * 2.2);

  // Roll moves you across the valley; pitch moves you between altitude
  // bands. Wind is a constant sideways tax you must crab against.
  p.bank = lerp(p.bank, input.roll * 0.85 + g.gust * 0.35, dt * 5);
  p.pitch = lerp(p.pitch, input.pitch * 0.6 - (stall ? 0.35 : 0), dt * 4);
  const authority = stall ? 0.35 : 1;
  p.vx = lerp(p.vx, (input.roll * 0.62 + g.gust * 0.3 + g.wind * 0.004) * authority, dt * 2.4);
  p.vy = lerp(p.vy, input.pitch * (ship.climb / 900) * authority - (stall ? 0.05 : 0), dt * 2.2);
  p.x = clamp(p.x + p.vx * dt, -1.05, 1.05);
  p.y = clamp(p.y + p.vy * dt, 0.02, 0.98);
  p.heading = (352 + p.x * 14 + p.vx * 30 + 360) % 360;
  p.z += p.speed * dt * 2.6;

  // Fuel and hull: the two clocks every mail pilot watches.
  g.fuel -= dt * (0.32 + p.throttle * 0.85) * (100 / g.fuelMax) * 2.1;
  if (p.y <= 0.025 && g.leg < g.legs.length - 1) {
    g.hull -= dt * 26; g.shake = 1;
    if (Math.floor(g.t * 2) !== Math.floor((g.t - dt) * 2)) say(g, 'Too low — the valley floor is not a runway!');
  }
  if (stall && Math.floor(g.t) !== Math.floor(g.t - dt)) say(g, 'Stall warning — lower the nose!');

  // Mail drop: a sack falls with forward speed; judge where it lands.
  if (input.drop && g.sacks > 0) {
    g.sacks -= 1;
    g.drops.push({ x: p.x, y: p.y, z: p.z, vy: 0, vz: p.speed * 2.2 });
    say(g, `Sack away — ${g.sacks} left in the rack`);
  }
  for (const d of g.drops) {
    d.vy -= dt * 0.55; d.y += d.vy * dt; d.z += d.vz * dt; d.vz = lerp(d.vz, 0, dt * 1.6);
    d.x += g.wind * 0.002 * dt;
  }
  g.drops = g.drops.filter((d) => d.y > -0.05);

  // Legs: beacon rings, village drops, and the home strip.
  const leg = g.legs[g.leg];
  if (leg) {
    if (leg.kind === 'beacon' && p.z >= leg.z) {
      const dx = p.x - leg.x, dy = p.y - leg.y;
      const dist = Math.hypot(dx, dy * 1.25);
      if (dist <= leg.r * ship.lantern) {
        leg.done = true;
        leg.centred = dist <= leg.r * 0.38;
        g.combo += 1; g.bestCombo = Math.max(g.bestCombo, g.combo);
        if (leg.centred) g.centred += 1;
        const pts = (leg.centred ? 900 : 550) + g.combo * 60;
        g.score += pts; g.flash = 1;
        say(g, leg.centred ? `Beacon centred! +${pts} — the valley lights up` : `Beacon lit +${pts} — combo ×${g.combo}`);
        burst(g, leg.x, leg.y, leg.z, '#ffb454');
        g.leg += 1;
      } else if (p.z > leg.z + 260) {
        leg.done = false; g.combo = 0; g.score = Math.max(0, g.score - 250);
        say(g, 'Beacon missed — that village stays dark tonight');
        g.leg += 1;
      }
    } else if (leg.kind === 'drop') {
      const hit = g.drops.find((d) => d.y <= 0.04 && Math.abs(d.z - leg.z) < 190 && Math.abs(d.x - leg.x) < 0.3);
      if (hit) {
        leg.done = true; g.combo += 1; g.bestCombo = Math.max(g.bestCombo, g.combo);
        const pts = 800 + g.combo * 60; g.score += pts; g.flash = 1;
        say(g, `Mail delivered to ${leg.village}! +${pts}`);
        burst(g, leg.x, 0.1, leg.z, '#7fe8a8');
        g.drops = g.drops.filter((d) => d !== hit);
        g.leg += 1;
      } else if (p.z > leg.z + 420) {
        g.combo = 0; say(g, `${leg.village} watches you pass — sack undelivered`);
        g.leg += 1;
      }
    } else if (leg.kind === 'land' && p.z >= leg.z - 60) {
      finishLanding(g);
    }
  }

  // Exhaust and lantern particles for the renderer.
  if (g.rand() < 0.75) {
    g.particles.push({ x: p.x + (g.rand() - 0.5) * 0.03, y: p.y - 0.015, z: p.z - 6,
      vx: -p.vx * 0.2, vy: -0.012, life: 1, kind: 'smoke' });
  }
  for (const pt of g.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt * 0.9; }
  g.particles = g.particles.filter((pt) => pt.life > 0).slice(-140);

  if (g.fuel <= 0) endSortie(g, false, 'Tanks dry over the valley — glide her in and walk the mail home.');
  if (g.hull <= 0) endSortie(g, false, 'The airframe gives up. The letters survive; the pride does not.');
}

function burst(g, x, y, z, color) {
  for (let i = 0; i < 26; i++) {
    const a = g.rand() * Math.PI * 2, s = 0.05 + g.rand() * 0.16;
    g.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, kind: 'spark', color });
  }
}

// Touchdown judged like a check-ride: sink, alignment, speed, position.
function finishLanding(g) {
  const p = g.plane;
  const sink = Math.max(0, -p.vy) * 9000; // ft/min, roughly
  const align = Math.abs(p.x);
  const speedOk = p.speed < 118;
  const wide = g.saveRefitSkids ? 0.34 : 0.24;
  let grade, pts, note;
  if (align > wide || sink > 420 || !speedOk) {
    grade = 'Rough arrival'; pts = 300;
    note = align > wide ? 'Off the strip edge — the fence will need mending.'
      : sink > 420 ? 'Dropped her in. The sacks felt that one.'
      : 'Came in hot and floated half the strip.';
    g.hull -= 18;
  } else if (sink < 60 && align < 0.08) {
    grade = 'Greased it'; pts = 1600; note = 'A landing the old captain would applaud.';
  } else if (sink < 160) {
    grade = 'Firm and fair'; pts = 1100; note = 'Down safe, lanterns still lit behind you.';
  } else {
    grade = 'Serviceable'; pts = 700; note = 'Not pretty. The mail does not care.';
  }
  g.score += pts;
  g.landing = { grade, pts, sink: Math.round(sink), note };
  say(g, `Touchdown: ${grade} (+${pts})`);
  endSortie(g, true, note);
}

function endSortie(g, landed, note) {
  if (g.state !== 'fly') return;
  const legsDone = g.legs.filter((l) => l.done).length;
  const parBonus = landed && g.t < g.sortie.par ? Math.round((g.sortie.par - g.t) * 12) : 0;
  g.score += parBonus;
  const total = g.legs.length;
  const stars = !landed ? 0 : legsDone >= total - 1 && g.score > 5200 ? 3
    : legsDone >= total - 2 ? 2 : 1;
  g.state = 'done';
  g.result = {
    landed, note, stars, score: g.score, legsDone, total, parBonus,
    stamps: landed ? g.sortie.reward + stars : 0,
    time: g.t, combo: g.bestCombo, centred: g.centred,
  };
}

// Autopilot: flies the contract chain itself. Used for the attract demo,
// the screenshot staging, and as proof every sortie can be completed.
export function autopilot(g) {
  const leg = g.legs[g.leg];
  const p = g.plane;
  if (!leg) return { roll: 0, pitch: 0, throttle: 0, drop: false };
  const tx = leg.kind === 'land' ? 0 : leg.x;
  const ty = leg.kind === 'land' ? clamp(0.05 + (leg.z - p.z) / 9000, 0.05, 0.4) : leg.y;
  const roll = clamp((tx - p.x) * 3.2 - p.vx * 1.4 - g.wind * 0.012, -1, 1);
  const pitch = clamp((ty - p.y) * 4.2 - p.vy * 6, -1, 1);
  const wantSpeed = leg.kind === 'land' && leg.z - p.z < 1600 ? 92 : g.ship.speed;
  const throttle = clamp((wantSpeed - p.speed) / 60, -1, 1);
  let drop = false;
  if (leg.kind === 'drop') {
    const lead = p.speed * 2.2 * Math.sqrt(Math.max(0.05, p.y) / 0.55) * 0.62;
    drop = g.sacks > 0 && p.z + lead >= leg.z && Math.abs(p.x - leg.x) < 0.34 && !g._droppedFor;
    if (drop) g._droppedFor = g.leg;
  }
  if (g._droppedFor !== undefined && g._droppedFor !== g.leg) g._droppedFor = undefined;
  return { roll, pitch, throttle, drop };
}

// Headless proof: fly a sortie with the autopilot at fixed dt and report.
// The build checks run this for seeds 1..10 across the campaign.
export function simulate(save, sortieN, seed, maxT = 420) {
  const g = startSortie(save, sortieN, seed);
  g.saveRefitTurbo = !!save.refits.turbo;
  g.saveRefitSkids = !!save.refits.skids;
  const dt = 1 / 30;
  while (g.state === 'fly' && g.t < maxT) step(g, autopilot(g), dt);
  return g;
}
