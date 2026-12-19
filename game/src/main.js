// LANTERN LINE — entry point, input, screen flow and screenshot staging.
// The night mail only lands where you light the valley: thread beacon
// rings, drop mail sacks over lit villages, land on the home strip.
// 36 sorties · 5 aircraft · 3 mountain ranges.

import { AIRCRAFT, REFITS } from './data.js';
import { autopilot, loadSave, startSortie, step, storeSave } from './model.js';
import { W, H, drawScene } from './render.js';
import { drawBrief, drawDebrief, drawHangar } from './screens.js';
import { LanternAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const audio = new LanternAudio();

let save = loadSave();
let screen = 'hangar'; // hangar | brief | fly | debrief
let cursor = { zone: 'sortie', i: save.sortie };
let game = null;
let demo = false;
let paused = false;
let refitCursor = 0;
const keys = new Set();
let dropQueued = false;

function beginSortie(n, isDemo = false) {
  game = startSortie(save, n, seed);
  game.saveRefitTurbo = !!save.refits.turbo;
  game.saveRefitSkids = !!save.refits.skids;
  demo = isDemo;
  paused = false;
  screen = 'brief';
}

function launch() {
  screen = 'fly';
  audio.ensure();
  if (audio.ctx?.state === 'suspended') audio.ctx.resume();
}

function settle() {
  const r = game.result;
  if (!demo) {
    save.flown += 1;
    save.beaconsLit += game.legs.filter((l) => l.kind === 'beacon' && l.done).length;
    save.sacksDropped += game.legs.filter((l) => l.kind === 'drop' && l.done).length;
    if (r.landed) {
      save.landed += 1;
      save.stamps += r.stamps;
      const prev = save.best[game.sortie.n];
      if (!prev || r.score > prev.score) save.best[game.sortie.n] = { score: r.score, stars: r.stars };
      if (game.sortie.n >= save.sortie && save.sortie < 36) save.sortie = game.sortie.n + 1;
      if (game.centred >= 5) save.feats.perfect = true;
      if (game.range.id === 'sable') save.feats.storm = true;
      if (game.landing && game.landing.sink < 60) save.feats.grease = true;
      if (game.sortie.n === 36) save.feats.dawn = true;
    }
    if (save.beaconsLit > 0) save.feats.first = true;
    AIRCRAFT.forEach((ship, i) => { if (save.stamps >= ship.unlock) save.unlocked[i] = true; });
    if (save.unlocked.every(Boolean)) save.feats.fleet = true;
    storeSave(save);
  }
  screen = 'debrief';
  if (r.landed) audio.horn(); else audio.thump();
}

function readInput() {
  const roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
    - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  const pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
    - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  const throttle = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)
    - (keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
  const drop = dropQueued;
  dropQueued = false;
  return { roll, pitch, throttle, drop };
}

addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  audio.ensure();
  if (e.code === 'KeyM') { audio.muted = !audio.muted; return; }
  if (screen === 'hangar') {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      const d = e.code === 'ArrowRight' ? 1 : -1;
      if (cursor.zone === 'ship') cursor.i = (cursor.i + d + 5) % 5;
      else cursor.i = Math.max(1, Math.min(36, cursor.i + d));
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      cursor.zone = cursor.zone === 'ship' ? 'sortie' : 'ship';
      cursor.i = cursor.zone === 'ship' ? save.aircraft : save.sortie;
    } else if (e.code === 'Enter' || e.code === 'Space') {
      if (cursor.zone === 'ship') {
        if (save.unlocked[cursor.i]) { save.aircraft = cursor.i; storeSave(save); }
      } else beginSortie(cursor.i);
    } else if (e.code === 'KeyR') {
      // Buy the next unowned refit the stamps can afford, in order.
      const next = REFITS.find((r) => !save.refits[r.id] && save.stamps >= r.cost);
      if (next) { save.stamps -= next.cost; save.refits[next.id] = true; storeSave(save); audio.delivered(); }
    } else if (e.code === 'KeyA') {
      beginSortie(save.sortie, true);
      launch();
    }
  } else if (screen === 'brief') {
    if (e.code === 'Enter' || e.code === 'Space') launch();
    if (e.code === 'Escape') screen = 'hangar';
  } else if (screen === 'fly') {
    if (e.code === 'Space') dropQueued = true;
    if (e.code === 'KeyG') game.plane.gear = !game.plane.gear;
    if (e.code === 'KeyP') paused = !paused;
    if (e.code === 'Escape') { screen = 'hangar'; demo = false; }
  } else if (screen === 'debrief') {
    if (e.code === 'Enter') {
      if (game.result.landed && game.sortie.n < 36) { beginSortie(game.sortie.n + 1); }
      else { screen = 'hangar'; cursor = { zone: 'sortie', i: save.sortie }; }
    }
    if (e.code === 'KeyH') { screen = 'hangar'; cursor = { zone: 'sortie', i: save.sortie }; }
    if (e.code === 'KeyR') beginSortie(game.sortie.n);
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));

// Pointer: click the hangar cards and board, drag to steer in flight.
let pointer = null;
canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W;
  const y = (e.clientY - rect.top) / rect.height * H;
  pointer = { x, y };
  audio.ensure();
  if (screen === 'hangar') {
    AIRCRAFT.forEach((ship, i) => {
      if (x > 44 + i * 240 && x < 268 + i * 240 && y > 172 && y < 300 && save.unlocked[i]) {
        save.aircraft = i; storeSave(save);
      }
    });
    const start = Math.max(1, Math.min(31, save.sortie - 2));
    for (let k = 0; k < 6; k++) {
      if (x > 44 + k * 202 && x < 234 + k * 202 && y > 344 && y < 418) beginSortie(start + k);
    }
  } else if (screen === 'brief') launch();
  else if (screen === 'fly' && y > H - 90) dropQueued = true;
  else if (screen === 'debrief') { screen = 'hangar'; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointer || screen !== 'fly') return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = (e.clientX - rect.left) / rect.width * W;
  pointer.y = (e.clientY - rect.top) / rect.height * H;
});
addEventListener('pointerup', () => { pointer = null; });

function pointerInput() {
  if (!pointer) return null;
  return {
    roll: Math.max(-1, Math.min(1, (pointer.x - W / 2) / 320)),
    pitch: Math.max(-1, Math.min(1, (H * 0.55 - pointer.y) / 220)),
    throttle: 0, drop: false,
  };
}

let last = performance.now();
let elapsed = 0;
let prevLeg = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (screen === 'hangar') drawHangar(ctx, save, cursor, elapsed);
  else if (screen === 'brief') drawBrief(ctx, game, elapsed);
  else if (screen === 'debrief') drawDebrief(ctx, game, save, elapsed);
  else if (screen === 'fly') {
    if (!paused) {
      const input = demo ? autopilot(game) : (pointerInput() || readInput());
      if (game.legs[game.leg]?.kind === 'land') game.plane.gear = true;
      step(game, input, dt);
      if (game.leg !== prevLeg) {
        const done = game.legs[prevLeg];
        if (done?.kind === 'beacon' && done.done) audio.beacon(done.centred);
        if (done?.kind === 'drop' && done.done) audio.delivered();
        prevLeg = game.leg;
      }
      if (game.state === 'done') settle();
    }
    drawScene(ctx, game, elapsed);
    if (paused) {
      ctx.fillStyle = 'rgba(6,16,26,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd166'; ctx.font = '900 40px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
      ctx.textAlign = 'left';
    }
    if (demo) {
      ctx.fillStyle = 'rgba(8,20,30,0.75)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 150, 76, 300, 30, 8); ctx.fill();
      ctx.fillStyle = '#7fe8a8'; ctx.font = '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('AUTOPILOT DEMO — ESC to take over', W / 2, 96);
      ctx.textAlign = 'left';
    }
  }
  audio.update(game?.plane.throttle ?? 0, game?.plane.speed ?? 0, screen === 'fly' && !paused);
  requestAnimationFrame(frame);
}

// Screenshot staging (?shot=cover|storm|landing|hangar&seed=N): fly the
// autopilot at fixed dt to a busy mid-sortie frame, synchronously, so the
// captured image is a real render and identical on every run.
function stageShot(kind) {
  save = { ...save, stamps: 41, sortie: 19, aircraft: 3, flown: 18, landed: 17,
    beaconsLit: 96, sacksDropped: 21, unlocked: [true, true, true, true, true],
    refits: { tanks: true, glass: true }, feats: { first: true, perfect: true, storm: true },
    best: { 17: { score: 7240, stars: 3 }, 18: { score: 6810, stars: 2 }, 19: { score: 0, stars: 0 } } };
  if (kind === 'hangar') {
    cursor = { zone: 'sortie', i: 19 };
    drawHangar(ctx, save, cursor, 3.2);
    return;
  }
  const sortieN = kind === 'storm' ? 31 : kind === 'landing' ? 9 : 19;
  game = startSortie(save, sortieN, seed);
  game.saveRefitTurbo = true; game.saveRefitSkids = true;
  const dt = 1 / 30;
  const targetLeg = kind === 'landing' ? game.legs.length - 1 : 3;
  let guard = 0;
  while (game.state === 'fly' && guard++ < 30000) {
    const leg = game.legs[game.leg];
    if (game.leg > targetLeg) break;
    if (kind === 'landing' && leg?.kind === 'land' && leg.z - game.plane.z < 780) break;
    if (kind !== 'landing' && game.leg >= 2 && leg?.kind === 'beacon' && leg.z - game.plane.z < 980) break;
    step(game, autopilot(game), dt);
  }
  if (kind === 'landing') { game.plane.gear = true; game.plane.y = 0.13; game.plane.speed = 96; game.plane.throttle = 0.42; }
  screen = 'fly';
  drawScene(ctx, game, 12.5);
}

if (shot) {
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}
