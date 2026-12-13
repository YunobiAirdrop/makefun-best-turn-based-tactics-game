# EMBERWATCH — 6 Lantern-Keepers, 3 drowned maps, 11 unit classes

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/YunobiAirdrop/makefun-best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/YunobiAirdrop/makefun-best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Hold the shrines. Read the turn order. Every forest, hill and flooded
causeway changes the shot.

EMBERWATCH is an original turn-based tactics game for desktop Chrome:
6 named Lantern-Keepers against the tide-wraiths on 3 hand-built 12×9 maps
(Gullwick Causeway, The Flooded Chapel, Harbour of Bells), 23 wraiths in
total, ending with the Drowned Captain (46 HP, range 1–2).

## The systems

- **Initiative Rail** — units act fastest-first (SPD 3–11), heroes win
  ties. The rail shows the next 9 activations with portraits and HP, so
  you plan kills before a wraith's turn arrives.
- **Terrain Truth** — Drowned Pines: +20 evade, move cost 2. Bell Hill:
  +10 evade, ranged units +1 range and +15 hit, cost 2. Black Water and
  chapel ruins block everyone. Lantern Shrine heals its holder 6 HP
  every round.
- **Forecast Before Fire** — hover any target to see exact hit %,
  damage, crit chance (5% + 2 per SPD point of advantage, ×1.5 damage),
  every modifier named (charge, hill, cover, mist veil, guard), and the
  counterattack coming back. No hidden numbers; every roll is logged,
  and a miss tells you why ("pines swallowed it", "mist veil slipped it").
- **Six Lanterns, abilities that combine** — Bram the Warden guards
  adjacent allies (−3 damage taken); Sella the Lancer charges +4 damage
  after moving 3+ tiles; Wren the Archer shoots range 2–3 (4 from a
  hill); Odile the Pyre's Cinder Burst splashes all 4 neighbouring
  tiles; Tomas the Mender heals 12 HP at range 1–2; Pip the Scout moves
  again after striking. Guard the archer, charge what the burst
  softened, mend the lancer, slip the scout out.
- **Five wraith classes with a mind** — Husks shamble, Spitters keep
  exactly 2 tiles, Shades hide in mist (+25 evade, SPD 11), Brutes hit
  for 13+, the Captain ranges 1–2. The AI scores every reachable tile ×
  target by expected damage, kills, counter risk, cover and danger.
- **3 difficulties** — Story (wraiths −20% HP, −2 ATK), Standard,
  Brutal (+25% HP, +2 ATK). Seeded RNG: same seed, same battle.
- **Feel** — move-range blue overlay with tile costs, red threat band,
  bright-red strike-now tiles (terrain always visible underneath),
  dashed path preview, animated moves along the path, projectiles,
  lunges, hit flash, floating damage/miss reasons, particles, and
  WebAudio SFX for every action (bow, ember, bell, crit, death, victory).

## Controls

- Mouse: click a blue tile to move, click a wraith in range to strike,
  click a wounded ally as Tomas to mend. Move and strike in any order.
- Space/Enter: end activation · W: wait · Tab: inspect next keeper
- H: help · R: restart map · M: mute
- Title screen: 1/2/3 difficulty, ←/→ choose starting map, Enter to play.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server and open `index.html` in desktop Chrome, e.g.:

    npx serve game

Useful URL parameters: `?seed=ember-7` (battle seed), `?auto=1&speed=20`
(autopilot plays the campaign), `?pose=cover|aoe|enemy|title` (staged
screenshot states from real game state).

## Structure

- `game/src/config.js` — board geometry, 11 classes, 3 maps, difficulties
- `game/src/terrain.js` — Terrain Truth numbers
- `game/src/units.js` — spawning, Initiative Rail ordering
- `game/src/combat.js` — reach, weapon bands, forecast, strike resolution
- `game/src/ai.js` — wraith (and autopilot) decision scoring
- `game/src/render.js` — board, class silhouettes, overlays, effects
- `game/src/hud.js` — turn order rail, unit card, forecast, log, screens
- `game/src/input.js` — mouse/keyboard to tiles and commands
- `game/src/audio.js` — WebAudio synth SFX
- `game/src/rng.js` — seeded randomness
- `game/src/main.js` — activations, animation, campaign flow
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier

Entered in the make.fun bounty
[best-turn-based-tactics-game-20261213-1600](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
MIT licensed.
