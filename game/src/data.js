// LANTERN LINE — the night mail only lands where you light the valley.
// World data: three mountain ranges, five mail aircraft, nine named people
// who wait for letters, and thirty-six sorties built from twelve contracts.
// Everything here is original: names, places, and the lantern-post itself.

export const RANGES = [
  {
    id: 'kestrel', name: 'Kestrel Range', sky: ['#0a1a33', '#1b3a5c', '#3d6a8a'],
    far: '#16324e', mid: '#1e4258', near: '#26506a', floor: '#1d4a4a',
    river: '#7fd4e8', accent: '#ffb454', weather: 'clear', wind: 6,
    villages: ['Alder Ford', 'Bracken Hollow', 'Cinder Mill', 'Dove Chapel'],
  },
  {
    id: 'vesper', name: 'Vesper Alps', sky: ['#150f2e', '#33245c', '#6a4a8a'],
    far: '#2a1e4e', mid: '#3a2a66', near: '#4a3878', floor: '#2e3a5c',
    river: '#b8a8f0', accent: '#ffd166', weather: 'snow', wind: 11,
    villages: ['Ember Pass', 'Frostgate', 'Gloam Market', 'Hallow Creek'],
  },
  {
    id: 'sable', name: 'Sable Coast', sky: ['#07182b', '#0f3350', '#1f6a7a'],
    far: '#0e2c44', mid: '#14405c', near: '#1a5470', floor: '#14505a',
    river: '#5fe8d4', accent: '#ff8a5c', weather: 'rain', wind: 16,
    villages: ['Iris Quay', 'Juniper Light', 'Kelpie Strand', 'Lantern Bay'],
  },
];

// Five aircraft. Each trades speed, climb, cargo and lantern reach; later
// airframes unlock with stamps earned on completed sorties.
export const AIRCRAFT = [
  { id: 'moth', name: 'Mothwing Mk.I', role: 'Trainer mailplane', speed: 118, climb: 9, cargo: 3, lantern: 1.0, hull: 100, unlock: 0, color: '#e8b04b', trim: '#8a4a2a' },
  { id: 'kestrel', name: 'Kestrel Dart', role: 'Fast valley runner', speed: 142, climb: 12, cargo: 3, lantern: 1.1, hull: 90, unlock: 6, color: '#4bb8e8', trim: '#1a4a6a' },
  { id: 'ox', name: 'Oxcart Hauler', role: 'Heavy sack carrier', speed: 104, climb: 7, cargo: 6, lantern: 1.25, hull: 140, unlock: 14, color: '#7ac74f', trim: '#2a5a1a' },
  { id: 'vesper', name: 'Vesper Owl', role: 'Night instrument ship', speed: 128, climb: 11, cargo: 4, lantern: 1.6, hull: 105, unlock: 24, color: '#b48ae8', trim: '#3a1a6a' },
  { id: 'comet', name: 'Comet Post', role: 'Record-breaking express', speed: 168, climb: 15, cargo: 4, lantern: 1.4, hull: 95, unlock: 36, color: '#f0644b', trim: '#6a1a0a' },
];

// The people who wait up for the lantern. Each contract names its sender,
// its recipient, and why tonight's letter cannot wait until morning.
export const PEOPLE = [
  { name: 'Maren Voss', job: 'lighthouse keeper', village: 'Juniper Light' },
  { name: 'Tomas Alder', job: 'millwright', village: 'Cinder Mill' },
  { name: 'Priya Nair', job: 'night-school teacher', village: 'Bracken Hollow' },
  { name: 'Old Fenwick', job: 'ferryman', village: 'Alder Ford' },
  { name: 'Sister Anselm', job: 'chapel bell-ringer', village: 'Dove Chapel' },
  { name: 'Yuki Harada', job: 'avalanche watcher', village: 'Frostgate' },
  { name: 'Beatriz Lima', job: 'market factor', village: 'Gloam Market' },
  { name: 'Captain Rook', job: 'retired sky-captain', village: 'Lantern Bay' },
  { name: 'Ines Duarte', job: 'cartographer', village: 'Ember Pass' },
];

// Twelve contracts; each flies in all three ranges at rising difficulty,
// giving the 36-sortie campaign. A contract is a chain of legs: light
// beacons (rings), drop mail sacks over villages, then land the strip.
export const CONTRACTS = [
  { name: 'First Light', from: 'Priya Nair', to: 'Old Fenwick', cargo: 'a ferry licence, signed at last', beacons: 3, drops: 1, par: 42, note: 'Light the valley, drop the sack, bring her home.' },
  { name: 'The Millwright\u2019s Promise', from: 'Tomas Alder', to: 'Maren Voss', cargo: 'a brass gear and a wedding date', beacons: 4, drops: 1, par: 46, note: 'The mill turns again if this lands tonight.' },
  { name: 'Bell Weather', from: 'Sister Anselm', to: 'Beatriz Lima', cargo: 'the chapel bell-rope order', beacons: 4, drops: 2, par: 50, note: 'Sunday service depends on your lantern.' },
  { name: 'Avalanche Post', from: 'Yuki Harada', to: 'Ines Duarte', cargo: 'snow-load charts for the pass', beacons: 5, drops: 1, par: 53, note: 'Read the wind before the mountain reads you.' },
  { name: 'Market Eve', from: 'Beatriz Lima', to: 'Priya Nair', cargo: 'price lists for the dawn market', beacons: 5, drops: 2, par: 56, note: 'Two villages, one sack each, no second pass.' },
  { name: 'The Keeper\u2019s Lamp', from: 'Maren Voss', to: 'Captain Rook', cargo: 'a spare lens, wrapped in oilcloth', beacons: 6, drops: 1, par: 58, note: 'Fragile: hard landings break more than pride.' },
  { name: 'Charts of Ember Pass', from: 'Ines Duarte', to: 'Yuki Harada', cargo: 'the only true map of the pass', beacons: 6, drops: 2, par: 61, note: 'Fly the line she drew, not the one you wish for.' },
  { name: 'Rook\u2019s Last Route', from: 'Captain Rook', to: 'Tomas Alder', cargo: 'forty years of route notes', beacons: 7, drops: 2, par: 65, note: 'The old captain is watching from Lantern Bay.' },
  { name: 'Storm Letters', from: 'Old Fenwick', to: 'Sister Anselm', cargo: 'letters written during the flood', beacons: 7, drops: 3, par: 69, note: 'Three sacks. The storm is not an excuse.' },
  { name: 'The Longest Night', from: 'Priya Nair', to: 'Yuki Harada', cargo: 'exam results for the night school', beacons: 8, drops: 2, par: 74, note: 'Every beacon lit is a student who passed.' },
  { name: 'Lantern Festival', from: 'Beatriz Lima', to: 'Maren Voss', cargo: 'festival permits and firework fuses', beacons: 8, drops: 3, par: 78, note: 'Light the whole valley or the festival stays dark.' },
  { name: 'Dawn Delivery', from: 'Captain Rook', to: 'Ines Duarte', cargo: 'the charter of the Lantern Line itself', beacons: 9, drops: 3, par: 83, note: 'The last sortie. Land it before first light.' },
];

// Refits bought with stamps between sorties: each changes how you fly.
export const REFITS = [
  { id: 'tanks', name: 'Long Tanks', cost: 4, desc: '+35% fuel on every sortie' },
  { id: 'glass', name: 'Storm Glass', cost: 6, desc: 'Beacons glow through weather' },
  { id: 'skids', name: 'Snow Skids', cost: 6, desc: 'Softer landings, wider strip' },
  { id: 'turbo', name: 'Turbocharger', cost: 10, desc: '+12% cruise speed' },
  { id: 'rack', name: 'Sack Rack', cost: 8, desc: '+2 mail sacks of cargo' },
  { id: 'armor', name: 'Canvas & Dope', cost: 8, desc: '+40 hull, gust-proof rigging' },
];

export const FEATS = [
  { id: 'first', name: 'First Lantern', desc: 'Light your first beacon' },
  { id: 'perfect', name: 'Thread the Needle', desc: 'Centre five beacons in one sortie' },
  { id: 'storm', name: 'Storm Postman', desc: 'Finish a Sable Coast sortie in rain' },
  { id: 'grease', name: 'Greased It', desc: 'Land with a touchdown under 60 ft/min' },
  { id: 'fleet', name: 'Full Hangar', desc: 'Unlock all five aircraft' },
  { id: 'dawn', name: 'Before First Light', desc: 'Complete Dawn Delivery' },
];

// Deterministic RNG so a seed always builds the same valley: autopilot
// checks and screenshots rely on it, and so does fair scoring.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Build the 36-sortie campaign table: contract × range, difficulty rising
// with both indices. Sortie numbers are stable across saves.
export function campaign() {
  const out = [];
  let n = 0;
  for (let r = 0; r < RANGES.length; r++) {
    for (let c = 0; c < CONTRACTS.length; c++) {
      n += 1;
      const ct = CONTRACTS[c];
      out.push({
        n, range: r, contract: c,
        title: `Sortie ${n} — ${ct.name}`,
        beacons: ct.beacons + r, drops: ct.drops + (r === 2 ? 1 : 0),
        par: ct.par + r * 7, wind: RANGES[r].wind + c * 0.6,
        reward: 2 + Math.floor(c / 3) + r,
      });
    }
  }
  return out;
}

// Lay out one sortie's legs along the valley: beacon rings to thread,
// village drop zones, and the home strip at the end. Positions are in
// valley metres: x across (-1..1), y altitude band, z distance ahead.
export function layout(sortie, seed) {
  const rand = rng(seed * 7919 + sortie.n * 104729);
  const legs = [];
  let z = 900;
  const total = sortie.beacons + sortie.drops;
  const dropAt = new Set();
  while (dropAt.size < sortie.drops) dropAt.add(1 + Math.floor(rand() * total));
  for (let i = 0; i < total; i++) {
    z += 650 + rand() * 450;
    if (dropAt.has(i)) {
      legs.push({ kind: 'drop', x: (rand() * 2 - 1) * 0.55, y: 0.32 + rand() * 0.2, z,
        village: RANGES[sortie.range].villages[i % 4], done: false });
    } else {
      legs.push({ kind: 'beacon', x: (rand() * 2 - 1) * 0.62, y: 0.3 + rand() * 0.5, z,
        r: 0.16 - Math.min(0.05, sortie.n * 0.001), done: false, centred: false });
    }
  }
  legs.push({ kind: 'land', x: 0, y: 0.06, z: z + 1400, village: 'Home Strip', done: false });
  return legs;
}
