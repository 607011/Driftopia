# Driftopia

3D arcade racer for the browser: Three.js for graphics, crashcat for physics, plain JavaScript for everything else. Development needs no build step. Before a push to `main`, a hook (`tools/hooks/pre-push`, switched on by `npm install`) builds and test-drives a clean copy of the commit on all tracks, about three minutes; it skips pushes that only change `*.md`. GitHub then drives only Donut School as a safety net, builds the game with `npm run build` and deploys `dist/` to GitHub Pages (`.github/workflows/pages.yml`). GitHub drops an idle SSH connection while the hook is still driving, so push with `GIT_SSH_COMMAND="ssh -o ServerAliveInterval=20"`.

## Commands

- `npm start`: local server at http://localhost:8000 (modules do not load via `file://`)
- `npm run build`: bundles and minifies all JavaScript with esbuild into `dist/` (`tools/build.mjs`, not committed). It takes the libraries from the import map in `index.html`. New files that are not JavaScript have to be copied there.
- `npm install && npm test`: a test driver drives every vehicle on every track, without a browser, one process per track (`tools/test.mjs` runs `tests/testfahrt.mjs`). Run after every change to tracks, physics or driving values. Individual tracks only: `npm test -- pikespeak eisgipfel`.
- `node tools/train.mjs [track ...] [--cars=a,b] [--tries=200]`: finds line and temper for the two top levels of the computer drivers (Pepper X, Capsaicin) per track and vehicle and writes `js/trained.js`. Starts from the current table, so running it again can only improve it. Drives as in a race, with style points and loot, because drifts and jumps fill the nitro tank. `scrub` (drifting into bends instead of braking) and `rescue` (nitro against understeer) are part of the table. Uses all cores but one, about 20 minutes for everything; only the tracks or cars that changed is much quicker. Run again after changes to tracks, physics or driving values, otherwise it may fall off; the test drive checks that.
- `node tools/osm2track.mjs [scale] [height in m] [curves]`: fetches the Nordschleife from OpenStreetMap with heights and turns it into the corner list of `gruenehoelle` (`6 75 2.4`; T13 smoothed by hand, heights levelled at the forks, otherwise there is a step between the two roads).
- `node tools/gpx2track.mjs file.gpx [scale] [height in m] [curves]`: turns a GPX track into a corner list for `js/track.js` (Pikes Peak: `5 300 1.6`, with start and finish then extended by hand).

## Structure

| File | Purpose |
|---|---|
| `js/track.js` | Track data (`TRACKS`) and geometry, without Three.js and without physics |
| `js/car.js` | Driving physics: a rolling ball, fixed step of 1/60 s |
| `js/setup.js` | Base values (`TUNING`), presets, garage sliders, visible suspension, wobbling load on the roof and the bendy aerial (`WOBBLE`, parts made with `loose` and `aerial` in `cars.js`) |
| `js/trailer.js` | Trailers of the trucks (`sattelzug`, and `gliederzug` with two links, drawbar and trailer, via `next`): dragged along by the kingpin, swings out, folds up, flies; values in `TRAILER`. It hangs on `Suspension` (`springs.trailer`) and does not act on the tractor's driving, only on bumping (`discs` in `race.js`) |
| `js/cars.js` | Vehicles: driving values, sound, medal factor, bodywork (rounded ones with `shell` over cross-sections, as in `familie` and `cabrio`), brake lights |
| `js/style.js` | Sugar points: drifts, jumps, speed rush, speed cameras, combo, penalties |
| `js/world.js` | Visible world: track, terrain, landscape, speed cameras, particles |
| `js/night.js` | Night drive (all tracks, by the night mode in the settings; `night: 'on'` has a switch of its own per track; one beam per car in multiplayer; unlit things far away need `userData.far` to be dimmed): moonlight, headlights, glowing parts; values in `NIGHT`, also via `game.NIGHT` in the console |
| `js/rain.js` | Rain (tracks with `rain: true`; in multiplayer only with `rain: 'on'`; goes with the night): sky, drops, wet road, spray; values in `RAIN`. Its effect on the car is `WET` in `setup.js`, switched on with `car.wet`; medal times are scaled by `wetPar` in `cars.js` |
| `js/water.js` | Rivers and lakes on screen (tracks with `water`): ground with the beds dug into it, one surface, piers, buoys, rubber ducks |
| `js/spice.js` | Everything hot and savoury on tracks with `spice: true`: parked lorries (values in `SPICE`, their bed rises for tall vehicles, `ducking` lowers the chase camera, `burrow` keeps it inside the salami), hangar with pizza, the secret tunnel behind its pizza boxes, flags, landscape. Points for drifting under lorries are `limbo` in `style.js` |
| `js/wild.js` | The open desert beyond the rails (tracks with `returns`): sand, ramps back onto the road, solid outsides; values in `WILD`. Without graphics |
| `js/airfield.js` | The abandoned airport around the Gymkhana (`airfield` in the track data): tarmac, runway, planes, buildings, fence. Display only; what stops a car is in `PROPS` and `obstacles` in `track.js`, keep the two in step |
| `js/settings.js` | Settings dialog on the start screen (`Settings`): switches and sliders for mouse, keyboard and gamepad; the rows are listed in `main.js` (`settings`): night (`night`), fight mode (`fight`), picture rows (`rows`, `PIXEL_ROWS`), volume (`volume` in percent, squared onto `SOUND.volume`) |
| `js/lightning.js` | Lightning over the bodywork instead of nitro flames (`stromer`, via `electrify` in `cars.js`), follows the cross-sections of `shell`; values in `BOLTS`. `arcs` in the sound makes the nitro crackle |
| `js/garage.js` | Turntable on the start screen |
| `js/sound.js` | All sounds, fully synthetic |
| `js/view.js` | The car on screen: pose, marks, chase camera; for single player and multiplayer |
| `js/photo.js` | Speed camera photo: taking and showing it; for single player and, one per pane, multiplayer |
| `js/album.js` | Photo gallery on the start screen: the latest 12 per vehicle, in `photos.<vehicle>` in the browser's storage |
| `js/loot.js` | Coins and power-ups: rules (values in `LOOT`), the stack in the car (`car.stack`, `usePower` sets off the top one, `craves` in `driver.js` decides for the computer; in single player it is emptied every lap so that times stay comparable) and models; for single player and multiplayer |
| `js/arms.js` | Oil and Iskandy missiles: rules and values (`ARMS`), without graphics. `usePower` only sets `car.fired`, `Arms.step` does the rest; hits pay via `Fight.pay` and make the shooter to blame for what follows. When the computer shoots is `shoots` in `race.js`. Without fight mode `Loot` turns weapons into nitro and rockets. `car.twirl` is the spin, no points meanwhile |
| `js/armsview.js` | Slicks, missiles, target rings and explosions on screen |
| `js/dash.js` | Sherbet strips (tracks with `pads`): fields that shove a car forwards, with coins on them; values in `DASH`, placing, effect (`dash`, called by `car.step`, sets `car.dash` and `car.dashed`) and look (`DashView`). Points are `shove` in `style.js` |
| `js/decks.js` | Decks (tracks with `decks`): roads that float above the course, most without rails. Without graphics; drawn by `buildDecks` in `world.js` |
| `js/gates.js` | Slalom gates on screen (`GateView`): bendy poles, flags, colours; rules and points are `slalom` in `style.js` |
| `js/stunt.js` | Gymkhana (tracks with `stunt`, single player only): the clock (`Shift`), parking (`Parking`), wearing off of repeated stunts (`Fade`), values in `STUNT` |
| `js/soccer.js` | Gate and football behind the airport: wings that swing or are torn off, ball, goals; one per car (`car.soccer`), points in `SOCCER.points`, drawn in `airfield.js` |
| `js/badges.js` | Badges: rules (`Badges`, without a page), announcement and display case (`BadgeCase`); single player only |
| `js/driver.js` | Computer driver, also used as the test driver; `racingLine` works out the best line once per track, with `cut` a shorter one across the verge. Without options it drives like it always has, the tests rely on that |
| `js/race.js` | Multiplayer race without graphics: grid, bumping, placing, skill of the computer drivers (`LEVELS`, the top two drive by the table in `js/trained.js`, `trained` is their share of it, the choice is stored in `level`) |
| `js/fight.js` | Fight mode (multiplayer, on by default): who rammed whom (`lead`), points for ramming, shoving off and over the edge, values in `FIGHT`. `Race` reports contacts from `bump`; how often the computer rams is `fight` in `LEVELS` |
| `js/versus.js` | Multiplayer: joining, split screen, display |
| `js/input.js` | Keyboard and gamepad, for racing and menus |
| `js/wheel.js` | Joy-Con in the plastic steering wheel, via WebHID: tilt, buttons, stick; poses as a gamepad with an extra `wheel` value, single player only. `tools/joycon.html` shows the raw behaviour |
| `js/rumble.js` | Gamepad rumble on kerbs and edge strips (`vibrationActuator`), values in `RUMBLE`; the zones have to match the road drawn in `world.js` |
| `js/pads.js` | Gamepad button names by make (Xbox, PlayStation, Nintendo); `data-key` puts a badge on a button, `data-name` fills in a name in text |
| `js/main.js` | Loop, camera, timing, ghost, garage, start screen, speed camera photo |
| `vendor/` | Libraries and font, unmodified. Do not load anything from third-party servers. |

## Track format

`corners: [x, z, radius, height]` are corner points that get rounded with the radius. Circuits close by themselves, `open: true` makes a hill climb. `leg i` is the straight before corner i, `at` (0 to 1) the position on it. This is how `features` (ramp, hill, dip), `widths`, `chicanes`, `splits`, `traps`, `bridge`, `arenas` (donut areas with rocks, inner and outer radius), `start` and `finish` are placed. The terrain hugs the road automatically. With `mountain.follow` the mountain follows a long track, otherwise it is a truncated cone around the centre (x = 0).

For the desert rally (`karamellduenen`): a `hill` with `count` and `spacing` is a row of humps, `heights` sets extra heights in the middle of a straight, `garage` is the car park spiral with run-up (its levels need at least 5.5 m between them), `sand` is the loose surface, `desert` the look. In the spiral a drift is credited every `STYLE.driftSpiral` seconds, otherwise one endless drift would be worth more than the rest of the lap.

Also there: `returns` opens the desert (`wild.js`). Rails are only as high as they look (`WILD.rail`), whoever clears one is `car.astray` and gets back only over one of the ramps listed there. Meanwhile `where.s` stays where the car left the road; coming back more than `WILD.cut` m further on is a shortcut and puts it back (`car.cut`). Only for people (`car.free`): computer drivers, tests and training keep the invisibly high rail, they would lose their way. The spiral itself cannot be left.

For the piste (`puderpiste`): `snow` is the look (`SNOW`, `buildWinter` and nets in `world.js`) and the grip (`SNOW` in `setup.js`), `gates` spreads slalom gates over a section, `lift` is the chairlift. Keep gates off ramps and humps. Only with `snow` does `locate` correct distance and slope for positions far off the centre line; the other tracks do without, otherwise their best times would be void.

For the stormy desert (`karamellgewitter`): `night: 'on'` and `rain: 'on'` make both the default there; switched off per track (`night.<track>`, `rain.<track>` in the storage). `car.wet` starts out from `rain: 'on'`, so tests, race and `tools/train.mjs` drive it in the wet, and its medal times are meant for the wet (no `wetPar`). `bridge` may be a list; several roads can pass below one bridge.

If the course of a track changes, increase `rev`: best times and ghosts are then void.

For the Gymkhana (`gymkhana`): `spice` is the look (`SPICY` in `world.js`, `buildSpice`), `limbo` parks lorries across the road. `airfield` makes everything around the road flat tarmac without guard rails: `hasWall` is only true inside the salami, `edged` says where the edge is painted, `track.solids` are the boxes that stop a car (fence, props, wheels of the lorries, hangar, garage, ramps, goals). Nothing that looks solid may stand in the way without being in `solids`. `secret` on a branch: no sign, not on the map. Off the road `car.where` is just the nearest road, however far away (at the football pitch it is the salami), so compare `where.side` with `where.half` before relying on it; `where.road` is true on all of the tarmac. Badges of other tracks (`allgates`, `coins`, `forks`) are tied to their track.

`stunt` turns a track into points against the clock: no laps, no ghost, no multiplayer, no training. `time` in s, `home` (the garage, runs begin and end there), `bays` (parking), `kickers` (free-standing ramps), `rings` (to drive donuts around; those of the lorry axles are added by `buildTrack`), `pitch` (football with its gate). `medals` are points, divided by the vehicle's `par`. A goal off the flank pays `SOCCER.flank` times as much, and `SOCCER.roll` metres from the last touch double it (`car.soccer.touch`). Gate and goal must stay worth a trip straight there compared with donuts, which make up to about 25,000 per ring in 13 s. The pizza boxes (`track.cartons`) are bodies in every car's physics world (`car.cartons`, layer `LOOSE`), pushed by a kinematic box in the shape of the car (`hull` in `cars.js`, passed to `Car`); the ball of the car itself never touches them. They are stacked up again by `car.begin()`.

For the fight track (`knallbonbon`): `widths` with `width: SQUEEZE` let one car through at a time (the ball may only move `half - 0.5` to each side) and get two giant jawbreakers as a sign. Leave wide bays between them, and no blocks right after a corner, computer drivers get stuck there. `r.idle` in `race.js` puts back whoever makes no headway for 5 s.

**Strips and decks** (`brausewirbel`): `pads` are placed like loot, on a leg or on a deck (`deck: n` with `leg` and `at`, or `s` in metres). They push along the nose of the car, up to `pace`, or to `hot` on nitro or with a rocket, whatever the vehicle. In the air the shove keeps its clock and downforce does not count, so all cars jump equally far: about 34 m from the ramp without nitro, 60 with. The gap to the secret deck lies in between, the test drive checks it for every car.

`decks` have corners of their own like an open track and need no fork, they may begin and end in the air. Their `s` starts at `FAR` times their number, so never calculate with `s` directly here either, see forks. `track.decks` instead of `track.branches`. Which road a car is on depends on its height: `track.level` picks the highest deck right below it, `car.level` passes that on as the hint for `ground`. Below 3.4 m (`DECK.solid`) a deck is a solid wedge (`track.wedges`), above it cars fit underneath. `rails` is the leg from which it has some. The levels of a spiral need about 8 m between them for the chase camera. A car that slips off lands on the main course, which has to be wide enough there; beyond its rails it has fallen off. Safe spots are only on the main course. Computer drivers never take a deck.

`bank: { most, from, to, ease }` on a deck leans it to the right (`most` is the rise per metre, negative leans left) between two places in metres, for a banked spiral like the Wall of Wobble. Take the height beside the middle from `rise( p, side )` in `decks.js`, never from `p.y`. On a banked road `where.yaw` and `where.slope` are those of the steepest ascent; the direction of the road is `where.roadYaw`, its climb `where.climb`. The ball sits a little higher on a steep slope (`car.lifted`). Levels of a banked spiral need about 10 m between them.

**Water** (`brauseseen`): `water` paths with a width at every point, values in `WATER` in `track.js`; `track.water` holds where they cross the road, `track.lakes` the deep ones. Only where the road is at height 0 and without `mountain`, and let the path cross the road at a right angle. Rivers are shallow (`car.wade`, `WADE` in `car.js`), lakes have no road except for the pier (`lakeAt`, `car.sunk`, back to `back` m before it). A ramp that ends at the shore snaps to it. `ferry` in `driver.js` settles between jump and pier by the speed; about 13 to 25 m without nitro is what cars can jump from a ramp of 2.2 m, the Ape 8. Coins with `lift` hang in the air.

**Forks** (`gruenehoelle`): `branches` are alternative roads with their own corners. `buildTrack` appends their samples to those of the main course; their `s` starts at `FAR` (100000) times their number. All track functions understand both, but never calculate with `s` directly: `track.progress( s )` is the position on the main course (laps, placing), `track.ahead( s, d, route )` the point d metres further on along the chosen way. At the forks both roads overlap, `locate` switches to the one the car is on, `gap` on a sample opens the rail, `noses` are the crash cushions. Put forks on straight stretches, otherwise cars slide into the wrong road.

## Pitfalls

- **Ground:** A single smooth plate is moved under the ball every step. Do not use a triangle mesh, the ball hops at every seam.
- **Guard rails:** Same principle, one smooth plate per side next to the car. Do not build them from separate pieces, or every seam will knock the car sideways.
- **Grip and speed:** `grip` is the angular damping of the ball. Drive is scaled along with it so that top speed stays the same. `friction` only has an effect from about 1 downwards.
- **`maxAngularVelocity`** must stay high, otherwise the car tops out at just over 200 km/h.
- **Multiplayer:** Every car has its own physics world and its own driving values (`car.tuning`). Cars only push each other via `Race.bump` and `car.nudge`. `TUNING` applies to single player only.
- **`track.locate`** with a `hint` only searches nearby, so that hairpins do not make you jump to the neighbouring lane, nor bridges to the other level. When moving the car, use `track.indexAt( s )` as the `hint`.
- **Storage keys** (`recordKey` in `main.js`): track, `rev`, vehicle, setup, `.night` for night drives, then `.rain` for rain, then `.coast` for realistic coasting. The buggy and the "Stock" setup deliberately have no suffix. Do not rename them, or players will lose their best times.
- **Building the world** takes seconds on tracks with a `mountain`, so `raiseWorld` in `world.js` is a generator that yields its progress (0 to 1), and `loader` in `main.js` runs it in slices behind a progress bar, also for multiplayer (`host.raise`). `scatter` is a generator too: always call it as `yield* scatter( … )`, without `yield*` nothing grows. `EFFORT` says how the time splits; adjust it if the plants of a landscape change, or the bar moves unevenly. `game.load( id )` in the console still builds in one go.
- **Order of the vehicles:** `VEHICLES` is the order on the start screen: made-up ones first, then those modelled on real cars by rising top speed as driven without nitro (`topSpeed` is only roughly that). Put a new one in its place.
- **German IDs:** Track, vehicle and preset IDs (`zuckerschleife`, `eiswagen`, `eigen` and so on) are part of the storage keys and therefore stay as they are. Only their display names are in English.
- **Badges:** ids are part of the storage (`badges`), never rename them. The rules see every physics step via `badges.step`, reasons for a badge that `style.js` does not know are measured there. Custom setups only earn badges with `any: true`. A new badge needs proof that it can be won: extend `runs` in the test drive.
- **`zuckerpiste.`** in front of all storage keys is the game's old working title. Leave it, or best times will be gone.
- **Sound** only starts after a click or key press; a gamepad does not count for browsers. That is what the title with "Click to start" is for (`gate` in `main.js`); while it is up, only the cake stand turns.
- **Rivals' sound** (multiplayer): the computer's cars have a `Sound` of their own with `far`, placed by `hear` in `sound.js` (volume, stereo, dullness, Doppler) relative to the human who hears it loudest. Loudness: `SOUND.rival`.
- **Trailer** (`sattelzug`, `gliederzug`): its group is a child of the tractor's `root`, but turned by `Trailer.pose` in world space. Ghosts do not record it, `showGhost` works it out from the tractor's course. Its wheels are marked `towed` and do not belong to `feet`.
- **Diesel** (`zitrusbus`, `sattelzug`, `gliederzug`; `familie` and `kirsche` purr quietly on purpose): the firing loop has a second channel with the blows of the knock, so both stay in step at any engine speed. They ring fixed resonances (`KNOCK` in `sound.js`); `knock` is the volume, `revs` how fast the engine revs up, `shift` the length of a gear change.
- **Supercharger** (`ram`): `blower` in the sound of a vehicle is the volume of its whine (`SCREW` in `sound.js`). It is geared to the crankshaft, so it follows engine speed and gear changes, and screams only under load. Silent below `from` (1500 rpm), so never heard at idle.
- **Two-stroke** (`pappe`): fires four times per loop cycle, uneven in strength; `stutter` in the sound is how much of a beat goes missing when there is no load.
- **Electric** (`formel`, `stromer`): `tune` in the sound is the pitch, `calm` makes it the insulated hum of a road car, without coil whine.
- **Kickdown** (`cabrio`): `kickdown` in the sound replaces the hiss of the nitro by a gear down and higher revs.
- **Jet engine** (`duese`): `thrust` in `setup.js` pushes the body directly, also in the air; `car.spool` is the engine speed (0 to 1) and drives sound (`turbine`), flame and `fans`.
- Display: 1 m/s equals 9 "km/h".

## Style

- In-game text in English, informal and playful.
- Riotously colourful candy world, coarse pixels, flat shading. Tracks with `desert: true` get the caramel desert (`DESERT`, `buildDesert`). Tracks with `spice: true` are savoury instead of sweet. Exception: tracks with `nature: true` (Pikes Peak) have natural colours (`NATURE`, with `forest: true` `FOREST` and `buildForest`) and landscape (`buildWilderness`) in `js/world.js`. Models, textures and sounds are created in code, no asset files.
- Code: tabs and spaces inside parentheses as in Three.js, comments in English and concise.

## Ideas for later

Random track generator, track editor, lollipop debt account for the photo album, antialiasing for high resolutions (the slider is in the settings; four panes get at least 440 rows, see `versus.js`).

A real city rebuilt as a track, with red lights: running one earns a lot of points (like the speed cameras, rules in `style.js`). Streets could come from OpenStreetMap, as `tools/osm2track.mjs` does for the Nordschleife. Open: which city.

Selectable time of day: the choice sets brightness and the position of the sun (and with it colour of the light, shadows and sky). Today there is only day or night (`night.js`, a switch in the settings for all tracks); how the two fit together is open.

A setting for how hard the car slows down when the throttle is released ("easy / medium / hard"). Easy (as ever, the default) and hard (realistic) exist as a prototype: button in the garage (`coasting` in `main.js`, `car.coast`, values in `COAST` in `car.js`), single player only, times under the suffix `.coast`. Still open: medium, multiplayer, a place in the menu, medal times. Computer drivers, tests and `js/trained.js` do without it.
