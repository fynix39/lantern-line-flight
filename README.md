# LANTERN LINE: the night mail only lands where you light the valley — 36 sorties, 5 aircraft, 3 mountain ranges

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/fynix39/lantern-line-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/fynix39/lantern-line-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

You are the night mail pilot of the Lantern Line. Nine people in three
mountain ranges wait up for letters that cannot wait until morning — and
the mail only lands where you light the valley first.

**Thread beacon rings** to light each valley (centre the ring for the
bonus), **drop mail sacks** by parachute over lit villages, then **land**
on the lantern-lined home strip before your fuel — or the night — runs out.
Wind, gusts, rain and snow push the airframe around; every contract names
its sender, its recipient, and why tonight's letter matters.

## Scope

- **36 sorties**: 12 named contracts flown across the Kestrel Range, the
  Vesper Alps and the Sable Coast, at rising wind and difficulty
- **5 aircraft**: Mothwing Mk.I, Kestrel Dart, Oxcart Hauler, Vesper Owl,
  Comet Post — unlocked with stamps, each trading speed, climb, cargo and
  lantern reach
- **Systems**: energy flight model (stall, throttle, climb/dive trade),
  wind + gust events, fuel and hull, combo scoring, par times, star
  ratings, 6 purchasable refits, 6 feats, persistent save
- **People**: Maren Voss the lighthouse keeper, Yuki Harada the avalanche
  watcher, Captain Rook and six more who wave you off and wait up
- Procedural engine/wind audio, autopilot demo, deterministic seeds

## Play

Open `game/index.html` in a desktop browser — static files, no network.

- ←→ / A D roll · ↑↓ / W S climb & dive · SHIFT/CTRL throttle
- SPACE drop mail · G landing gear · P pause · M mute
- Hangar: ←→ choose aircraft/sortie · ENTER fly · R buy refit · A autopilot
- Pointer: click cards, drag to steer, click low to drop

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
kit's vendored `buildDossier`. Locally:
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
