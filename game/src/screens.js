// Hangar, briefing and debrief screens for LANTERN LINE.
// The hangar is the campaign hub: five aircraft, thirty-six sorties,
// refits and feats — all readable at a glance, all keyboard driven.

import { AIRCRAFT, CONTRACTS, FEATS, RANGES, REFITS, campaign } from './data.js';
import { clamp } from './model.js';
import { W, H, drawPlane } from './render.js';

function backdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1a33'); sky.addColorStop(0.6, '#1b3a5c'); sky.addColorStop(1, '#0d2a33');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 110; i++) {
    const x = (i * 197.3) % W, y = (i * 89.7) % 300;
    ctx.fillStyle = `rgba(230,238,255,${0.3 + 0.5 * Math.abs(Math.sin(t + i))})`;
    ctx.fillRect(x, y, i % 9 === 0 ? 2.2 : 1.3, i % 9 === 0 ? 2.2 : 1.3);
  }
  // Hangar silhouette with lit windows along the bottom.
  ctx.fillStyle = '#0a1c26';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.beginPath();
  ctx.moveTo(120, H - 46); ctx.quadraticCurveTo(360, H - 120, 600, H - 46);
  ctx.closePath(); ctx.fill();
  // String of lanterns across the apron.
  ctx.strokeStyle = 'rgba(255,226,170,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, 66);
  ctx.quadraticCurveTo(W / 2, 118, W, 58); ctx.stroke();
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = u * W, y = (1 - u) * (1 - u) * 66 + 2 * u * (1 - u) * 118 + u * u * 58;
    const glow = ctx.createRadialGradient(x, y + 9, 1, x, y + 9, 17);
    glow.addColorStop(0, 'rgba(255,196,110,0.95)'); glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + 9, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x, y + 9, 3.4, 0, 7); ctx.fill();
  }
}

export function drawHangar(ctx, save, cursor, t) {
  backdrop(ctx, t);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('LANTERN LINE', 44, 78);
  ctx.fillStyle = '#fff2cf'; ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('the night mail only lands where you light the valley', 46, 104);
  ctx.fillStyle = 'rgba(255,242,207,0.8)'; ctx.font = '700 13.5px system-ui, sans-serif';
  ctx.fillText('36 sorties · 5 aircraft · 3 mountain ranges · 9 people waiting up for letters', 46, 126);
  ctx.fillStyle = '#7fe8a8'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`✦ ${save.stamps} stamps   flown ${save.flown}   landed ${save.landed}   beacons lit ${save.beaconsLit}`, 46, 154);

  // Aircraft row: five cards, locked ones show their stamp price.
  AIRCRAFT.forEach((ship, i) => {
    const x = 44 + i * 240, y = 172, w = 224, h = 128;
    const unlocked = save.unlocked[i], chosen = save.aircraft === i, hot = cursor.zone === 'ship' && cursor.i === i;
    ctx.fillStyle = chosen ? 'rgba(255,180,84,0.20)' : 'rgba(8,20,30,0.72)';
    ctx.strokeStyle = hot ? '#ffd166' : chosen ? '#ffb454' : 'rgba(255,196,110,0.3)';
    ctx.lineWidth = hot ? 2.6 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 11); ctx.fill(); ctx.stroke();
    const fake = { plane: { bank: 0, pitch: 0, prop: t * 9, gear: true }, ship };
    drawPlane(ctx, fake, x + w / 2, y + 52, 0.52);
    ctx.textAlign = 'center';
    ctx.fillStyle = unlocked ? '#ffffff' : 'rgba(255,242,207,0.55)';
    ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillText(ship.name, x + w / 2, y + 94);
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,242,207,0.8)';
    ctx.fillText(unlocked ? `${ship.speed} kt · cargo ${ship.cargo} · hull ${ship.hull}`
      : `🔒 unlocks at ${ship.unlock} stamps`, x + w / 2, y + 112);
    if (chosen) {
      ctx.fillStyle = '#ffd166'; ctx.font = '800 11px system-ui, sans-serif';
      ctx.fillText('★ FLYING TONIGHT', x + w / 2, y + 18);
    }
    ctx.textAlign = 'left';
  });

  // Sortie board: the next contracts with stars earned.
  const table = campaign();
  const start = clamp(save.sortie - 2, 1, 31);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('CONTRACT BOARD', 44, 332);
  for (let k = 0; k < 6; k++) {
    const s = table[start - 1 + k];
    if (!s) break;
    const x = 44 + k * 202, y = 344, w = 190, h = 74;
    const hot = cursor.zone === 'sortie' && cursor.i === s.n;
    const best = save.best[s.n];
    ctx.fillStyle = s.n === save.sortie ? 'rgba(127,232,168,0.16)' : 'rgba(8,20,30,0.72)';
    ctx.strokeStyle = hot ? '#ffd166' : 'rgba(255,196,110,0.3)';
    ctx.lineWidth = hot ? 2.6 : 1.3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 12.5px system-ui, sans-serif';
    ctx.fillText(`#${s.n} ${CONTRACTS[s.contract].name}`, x + 11, y + 21);
    ctx.fillStyle = 'rgba(255,242,207,0.82)'; ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${RANGES[s.range].name.split(' ')[0]} · ${s.beacons}◆ ${s.drops}✉`, x + 11, y + 39);
    ctx.fillText(`${CONTRACTS[s.contract].from} → ${CONTRACTS[s.contract].to}`, x + 11, y + 55);
    ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(best ? '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) : `reward ✦${s.reward}`, x + 11, y + 70);
  }

  // Refits and feats strip.
  ctx.fillStyle = 'rgba(255,242,207,0.9)'; ctx.font = '700 12.5px system-ui, sans-serif';
  const refitText = REFITS.map((r) => `${save.refits[r.id] ? '✓' : '○'} ${r.name}`).join('    ');
  ctx.fillText(`Refits:  ${refitText}`, 44, 442);
  const featText = FEATS.map((f) => `${save.feats[f.id] ? '★' : '☆'} ${f.name}`).join('    ');
  ctx.fillText(`Feats:   ${featText}`, 44, 462);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('←→ choose · ENTER fly · R refits · A autopilot', W - 40, 78);
  ctx.textAlign = 'left';
}

export function drawBrief(ctx, g, t) {
  backdrop(ctx, t);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(g.sortie.title.toUpperCase(), 54, 96);
  ctx.fillStyle = '#fff2cf'; ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`${g.range.name} · ${g.range.weather} · wind ${Math.round(g.wind)} kt · par ${Math.floor(g.sortie.par / 60)}:${String(g.sortie.par % 60).padStart(2, '0')}`, 56, 126);
  const lines = [
    `${g.contract.from} hands you ${g.contract.cargo}.`,
    `${g.contract.to} is waiting up in the dark for it.`,
    '',
    `Thread ${g.sortie.beacons} beacon rings to light the valley (centre = bonus).`,
    `Drop ${g.sortie.drops} mail sack${g.sortie.drops > 1 ? 's' : ''} over the lit villages — SPACE, lead the target.`,
    'Then land on the home strip: gear down (G), sink gentle, stay centred.',
    '',
    `“${g.contract.note}”`,
  ];
  ctx.font = '600 16.5px system-ui, sans-serif'; ctx.fillStyle = '#eaf2ff';
  lines.forEach((line, i) => ctx.fillText(line, 56, 172 + i * 27));
  drawPlane(ctx, g, 950, 238, 1.25);
  ctx.fillStyle = 'rgba(8,20,30,0.72)';
  ctx.strokeStyle = 'rgba(255,196,110,0.35)';
  ctx.beginPath(); ctx.roundRect(54, 398, 760, 52, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff2cf'; ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.fillText('←→ roll · ↑↓ climb/dive · SHIFT/CTRL throttle · SPACE drop · G gear · P pause · M mute', 72, 430);
  ctx.fillStyle = '#7fe8a8'; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('ENTER — LIGHT THE VALLEY', 880, 430);
}

export function drawDebrief(ctx, g, save, t) {
  backdrop(ctx, t);
  const r = g.result;
  ctx.textAlign = 'left';
  ctx.fillStyle = r.landed ? '#7fe8a8' : '#ff9a7a';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(r.landed ? 'MAIL DELIVERED' : 'SORTIE LOST', 54, 98);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), 56, 140);
  ctx.fillStyle = '#fff2cf'; ctx.font = '600 16.5px system-ui, sans-serif';
  const mm = String(Math.floor(r.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(r.time % 60)).padStart(2, '0');
  const rows = [
    [`Contract`, `${g.contract.name} — ${g.contract.from} → ${g.contract.to}`],
    [`Legs completed`, `${r.legsDone} of ${r.total}`],
    [`Beacons centred`, `${r.centred}`],
    [`Best combo`, `×${r.combo}`],
    [`Time`, `${mm}:${ss} (par ${Math.floor(g.sortie.par / 60)}:${String(g.sortie.par % 60).padStart(2, '0')})`],
    [`Par bonus`, `+${r.parBonus}`],
    [`Touchdown`, g.landing ? `${g.landing.grade} · ${g.landing.sink} ft/min` : '—'],
    [`Score`, r.score.toLocaleString('en-US')],
    [`Stamps earned`, `✦ ${r.stamps}  (balance ${save.stamps})`],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = 'rgba(255,242,207,0.7)'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(k.toUpperCase(), 56, 186 + i * 29);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(v, 250, 186 + i * 29);
  });
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'italic 600 15.5px system-ui, sans-serif';
  ctx.fillText(`“${r.note}”`, 56, 186 + rows.length * 29 + 8);
  drawPlane(ctx, g, 962, 230, 1.2);
  ctx.fillStyle = '#7fe8a8'; ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText(r.landed ? 'ENTER — NEXT SORTIE' : 'ENTER — BACK TO HANGAR', 800, 430);
  ctx.fillStyle = 'rgba(255,242,207,0.85)'; ctx.font = '700 13.5px system-ui, sans-serif';
  ctx.fillText('H hangar · R refly this contract', 56, 462);
}
