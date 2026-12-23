# PETAL & PISTON — A Midnight Garden Grand Prix

An original top-down arcade kart racer set in an after-rain midnight garden diorama. Six
open-wheel tin-toy karts race three laps around a fully visible looping circuit wrapped around a
glowing Victorian glasshouse, a koi pond and a risky soil-bed shortcut. Pure Canvas 2D and
synthesized WebAudio, no libraries, no network, no image or audio files.

## Play

- **Offline:** open `game/index.html` directly (`file://`) or run `node serve.ts` and visit
  `http://localhost:8080`. The scripts are ordered classic scripts (not ES modules) so the game
  also runs from `file://` in stock Chrome without a local server.
- **Controls:** `W`/`↑` throttle · `S`/`↓` brake/reverse · `A`/`D` or `←`/`→` steer ·
  hold `SPACE` while steering to drift (release to fire a charged mini-turbo) · `E`/`F` use item ·
  `C` toggle full-circuit / chase camera · `ENTER` start / restart · `P`/`ESC` pause ·
  `R` reset kart to track · `M` mute.
- **Rocket start:** hold throttle during the last half-second of the countdown (as the "1" fades)
  to launch with a boost. Pressing too early gives no rocket.
- **Touch:** on touch devices (or `?touch=1`) large on-screen buttons appear for left/right,
  throttle, brake, drift, item and pause; hidden on desktop.

## Race flow

`title → countdown (3-2-1-GO) → race → paused ↔ race → FINISH → results → Enter restarts`.
Three laps, six karts (player starts 6th on a staggered grid). The default camera shows the full
circuit, checker line, pod rows and HUD in one 1280x720 frame scaled to the window; `C` snaps to a
smooth-following ~1.6× chase camera clamped to the world edges with the HUD kept full-frame, and
shows a small "CHASE CAM · C" reminder while zoomed. Lap 2 shows a "LAP 2/3"
banner and lap 3 a "FINAL LAP" banner; FINISH splashes before the results table. Positions are
tracked with ordered sector checkpoints (25/50/75%) so a spin across the line cannot fake a lap.
The pause menu shows controls; `R` snaps the player back to the centreline if stuck, and an
anti-stuck/wrong-way detector rescues karts automatically.

## Depth and mechanics

- **Drift and mini-turbo:** three charge tiers (blue 0.62 s, amber 1.45 s, vermilion 2.35 s) give
  progressively stronger, longer boosts. Sliding shifts the travel direction behind the nose for
  a real drift line; gripping costs less speed but the 77 px top-left hairpin needs braking or a
  drift. While drifting, a bottom-centre HUD pill reads `DRIFT CHARGE` with a three-segment bar
  wired to the real charge/tier and switches to `MINI-TURBO READY` from tier 1; the in-world
  under-kart gauge is a high-contrast 68×18 three-tier bar. Sparks and skid marks scale with tier.
- **Surfaces:** cream track = 1.0× top speed; grass/curb = 0.5× with heavy bleed-off; hedge walls
  contain karts at ±48 px lateral; kart-to-kart collisions separate, scrub speed and nudge noses.
- **Soil-bed shortcut:** a tilled soil bed cuts diagonally across the infield from the right side
  to the bottom straight. Only the narrow central raked furrow (1.06×) is fast; loose clods on the
  shoulders drop to 0.55×, far slower per distance than the track, so clipping it badly loses
  time. Clean furrow runs beat the normal corner arc; the AI (especially Bramble) gambles on it.
  The infield sign reads just `SOIL BED` (no red `SHORTCUT` label), and while the player is on the
  bed a persistent `SOIL CUT` HUD pill appears while the kart kicks up pale soil clods and dust.
- **AI rivals:** Marigold (#3 amber, aggressive overtaker), Foxglove (#11 rose, sweep specialist),
  Thistle (#5 lilac, drift technician), Cinder (#18 slate/brass, late-braking item hunter) and
  Bramble (#24 green, shortcut gambler). All follow the spline with inside-biased racing lines,
  traffic avoidance, corner speed planning, tiered drifts, item tactics and a bounded ±5–6%
  rubber band around the player. They finish all 3 laps; winners vary by seed.

## Items

Three pod spots (top straight, bottom straight, left side) each hold three glowing pods across the
ribbon; a taken pod regrows after 5 s. Pickups trigger a brief roulette weighted toward
back-markers, then grant one of:

- **Firefly** — instant 1.8 s boost (1.42×) with flames, streaks and a whoosh.
- **Hornet** — homing dart that targets the kart ahead (leader targets second), spinning it out
  once (1.15 s spin, speed drop) with post-hit grace; the spun kart flashes an amber/orange shock
  ring, orbiting stars and spin smoke. A Dewdrop shield blocks it completely.
- **Dewdrop** — 6 s orbiting shield with a timer arc; absorbs a Hornet and pops with a chime.

AI karts pick up pods, roulette and use all three items with timing by personality.

## Look and feel

Deep indigo/teal night lawns, clipped emerald hedges, old mossy stone wall, cream limestone track
with vermilion-and-cream painted curbs and gravel grain, a glowing Victorian glasshouse with iron
frame and cupola, a koi pond with animated koi/lily pads, coral/lilac/cream flower beds, warm
amber lanterns with flicker pools, wet sheen, fireflies and a vignette. Six
distinctly liveried karts show wheels with brass hubs, chassis, bright nose, driver helmet with
visor, spoiler, headlights, exhaust and racing number disc. HUD is a hand-lettered race-poster
style: cream paper tickets, brass borders, vermilion accents, Georgia/DejaVu serif display and a
clean sans for labels, all key text ≥ 20 px virtual. Audio is fully synthesized (engine note with
speed, drift hiss, countdown beeps, pickup chime, roulette ticks, boost whoosh, impact thud, lap
bell, shield shimmer, victory fanfare), armed on first gesture and guarded against headless
environments.

## File map (game/src, loaded in this order by index.html)

| File | Job |
|------|-----|
| `random.js` | Seeded mulberry32 RNG, clamp/wrap/approach, time formatting |
| `config.js` | Field/step/laps, palette, kart+drift+item+soil tuning, drivers, grid rows, HUD boxes |
| `track.js` | Closed Catmull-Rom circuit (512 samples), start line, grid slots, pod spots, shortcut axis, progress/containment |
| `karts.js` | Kart entity, arcade physics, drift charge/mini-turbo, boosts, spin-out, kart collisions |
| `items.js` | Pod respawn/pickup, roulette, Firefly/Hornet/Dewdrop, homing darts and shield blocks |
| `ai.js` | Rival drivers and test autopilot: line following, speed planning, drifts, avoidance, items, rubber band |
| `effects.js` | Particles, skid trails, bursts, rings, ambient fireflies, screen shake |
| `audio.js` | WebAudio engine/hiss loops and synthesized one-shots/fanfare |
| `input.js` | Keyboard + touch input, latched one-shot actions (including `C` camera toggle) |
| `scenery.js` | Static diorama painter (lawn, track, curbs, checker, grid, hedges, glasshouse, pond, soil bed, flowers, lanterns) and `paintRaceRecap` four-panel poster |
| `render.js` | Dynamic layer: camera transform (full/chase), scenery blit, koi, pods, trails, hornets, kart sprites, flames, shields, drift meters, particles/fireflies, vignette |
| `hud.js` | HUD tickets/standings/item slot, event subline, banners, countdown mechanics strapline, drift/shortcut mechanic pills, emblem/icons, title, pause, FINISH, results |
| `race.js` | Race rules + fixed-step simulation, countdown/rocket start, laps, standings, fast-forward to results |
| `shots.js` | Deterministic screenshot staging (`?shot=`, camera chosen by `&cam=chase`), `captureRecapFrames` for the recap cover, and autopilot helpers |
| `main.js` | Boot, state machine, fixed-step loop, screenshot/test query flags, `window.__petal` debug API |

## Screenshot states (`?shot=name`, deterministic real simulation)

The four shipped screenshots are `1-recap.jpg` (cover), `2-grid.jpg`, `3-pickup.jpg` and `4-finish.jpg`.

- `recap` — four-panel race-recap cover: real frames of the start grid, drift + Hornet race,
  Firefly boost on the soil shortcut, and the 1ST results, labelled in a race-poster frame with
  the finish goal (`3 LAPS · 6 KARTS · FINISH 1ST OF 6`), item strip and control hint.
- `grid` — countdown on the start grid with all six karts, checker line, pods, full HUD,
  LAP 1/3, POS 6/6, standings, ITEM slot, the "MIDNIGHT GARDEN GRAND PRIX" event subline, the
  mechanics strip "DRIFT TURBO · HOMING HORNET · DEWDROP SHIELD · SOIL CUT", the neutral
  `SOIL BED` sign, and a big "3" over the right garden.
- `pickup` — chase view: the player's kart rolls through a pod (spark burst) and the HUD slot
  settles on "ITEM — DEWDROP / dew shield" with an "ITEM GET: DEWDROP" toast; LAP 2/3, POS 4/6,
  standings and rival karts in distinct colours behind.
- `finish` — the player crosses the finish line first on lap 3/3: "FINISH / You crossed the line
  — 1ST! / Tallying the rest of the field…" splash over the finish line with LAP 3/3, POS 1/6,
  the winning kart at the checker and the chasers right behind.
- `race` — optional (not shipped; the drift frame is cell 2 of the recap): mid-pack lap 2/3 (POS 6/6) in chase view: the player is drifting with tier-1 sparks,
  smoke, skid marks, the enlarged charge gauge and the "MINI-TURBO READY" HUD pill while a Hornet
  fired by the player spins a rival out beside the kart with an amber/orange shock ring and
  orbiting stars, "HORNET AWAY!" shown clear of both karts.
- `item` — optional (not shipped; the boost frame is cell 3 of the recap): Firefly boost burning on the soil-bed shortcut furrow in chase view: larger kart,
  flames, streaks, embers, pale soil clod/dust spray, "FIREFLY BOOST!" toast clear of the player,
  the persistent "SOIL CUT" pill at bottom-centre, and the HUD slot showing "FIREFLY — boost
  active!" beside the neutral `SOIL BED` sign.
- `win` — optional (not shipped; the finish is cell 4 of the recap): real results screen from a
  full simulated race the autopilot player wins: huge "1ST", winner/ticket, total time, best lap,
  full 6-kart standings with the player row reading "You" (no duplicated "(you)"), fastest-lap
  highlight and warm garden scene behind.

`shots.json` lists the four shipped queries (`screenshots/1-recap.jpg` … `4-finish.jpg`); add `&cam=chase`
to a shot query to stage the same state with the chase camera snapped to the player (`cam=full` or
omitted stays full-circuit). Test hooks:
`?test=autopilot` lets the shared AI brain drive the player through the same physics (add
`&speed=N` to fast-forward), and `window.__petal.snapshot()` exposes read-only live state including
`camera: { mode, zoom }`.
