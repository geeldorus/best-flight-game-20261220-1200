# COLDCHAIN — Plasma Run to Port Aila

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/geeldorus/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/geeldorus/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

An entry for the [make.fun](https://make.fun/bounty/best-flight-game-20261220-1200)
best-flight-game bounty: a complete browser flight game with no build step and no network.

Port Aila is ice-locked for the polar night, and its clinic needs blood plasma that
only arrives by air. You fly the cold-chain twin over the frozen sound — aurora
overhead, the whole town lit below, fishing fleet frozen into the harbour — while
Sanna Ivers in the orange Foxbat races you for the strip bonus and a katabatic
whiteout keeps trying to close the ice runway. Nine sorties, twenty-seven stages,
four aircraft, twenty refits and twenty-four feats. Mara Lindqvist talks you down
from Port Aila Tower; the whiteout does not negotiate.

## How it plays

- **Sorties:** thread two beacon gates, then land the plasma on the ice strip
  before the whiteout clock runs out. Wind, fog and the clock tighten every run,
  and later runs arrive with damage already aboard.
- **Damage with consequences:** a right prop governor at 71% pitch costs 16%
  thrust and yaws you left, an iced static port makes the altimeter read +140 ft
  high, a bent left ski strut folds if you touch above 92 kt, windshield frost
  hides distant gates.
- **Forecast table, four ways out:** press on [V] (commit — divert closes,
  +300 cr if you make it), divert to mainland gravel [X], climb over the fog
  [C], or jettison the mail sacks [J] — each row priced exactly from live state:
  fuel on landing, plasma pay, storm margin, repair bill, climb cost in kg,
  weight and stall-speed change. Every row is a real key, and the flight model
  charges what the table promised.
- **The rival in the scene:** Sanna Ivers flies the same final in the orange
  Foxbat, tagged with her gap and intent, dashed race line to the threshold.
  Touch first for +400 cr; let her land first and the bonus is hers.
- **Threats labelled properly:** the fog bank on final and the whiteout front
  carry in-world tags — distance, state and counter. Runway edge lights age
  green → amber → red as the clock dies; the PLAN line chains action →
  consequence → objective with live numbers. Heater packs are scarce, with two
  exact uses: warm the plasma cradle [1] or thaw the static port [2].
- **Between sorties:** spend credits on 20 refits (static-port heater, ski
  strut brace, plasma cradle, storm-scope radar…), unlock four aircraft, and
  chase 24 feats.

## Controls

| Input | Action |
|---|---|
| ← → / A D | roll (bank turns you) |
| ↑ ↓ | pitch |
| W / S | throttle |
| Mouse hold + move | steer |
| F | flaps |
| 1 / 2 | spend a heater pack (plasma cradle / static port) |
| V | press on — commit, divert closes, +300 cr on landing |
| X | divert to mainland gravel (repair bill, plasma half pay) |
| C | climb over the fog bank (extra fuel, speed bleeds 22 kt) |
| J | jettison mail sacks (−160 kg, mail pay lost, stall −9 kt) |
| P / H / M / R | pause / help / mute / restart sortie |
| A–T, 1–4, Enter | in the hangar: buy refits, pick aircraft, next sortie |

## Run it

Serve `game/` with any static server and open `index.html`.
Screenshot states: `?shot=cover`, `?shot=title`, `?shot=play`, `?shot=end`
(the cover is sortie 9's final approach, never an opening state).

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/src/data.js` — campaign: sorties, aircraft, refits, feats, damage table
- `game/src/model.js` — flight model, forecast pricing, campaign logic
- `game/src/scene.js` — the frozen harbour: aurora, lit town, ice strip, fog
  wall, frozen fleet, rival Foxbat, in-world threat tags
- `game/src/hud.js` — goals, damage consequences, forecast table, instruments
- `game/src/main.js` — input, render loop, synthesised engine and radio sound
- `game/src/shots.js` — deterministic screenshot states
- `main.ts` — make.fun hand-in program

MIT licensed. Original names, art and sound; no external assets.
