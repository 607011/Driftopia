# Driftopia

3D arcade racer for the browser: Three.js for graphics, crashcat for physics, plain JavaScript for everything else. Development needs no build step. Before a push to `main`, a hook (`tools/hooks/pre-push`, switched on by `npm install`) builds and test-drives a clean copy of the commit on all tracks, about three minutes; it skips pushes that only change `*.md`. GitHub then drives only Donut School as a safety net, builds the game with `npm run build` and deploys `dist/` to GitHub Pages (`.github/workflows/pages.yml`).

## Commands

- `npm start`: local server at http://localhost:8000 (modules do not load via `file://`)
- `npm run build`: bundles and minifies all JavaScript with esbuild into `dist/` (`tools/build.mjs`, not committed). It takes the libraries from the import map in `index.html`. New files that are not JavaScript have to be copied there.
- `npm install && npm test`: a test driver drives every vehicle on every track, without a browser, one process per track (`tools/test.mjs` runs `tests/testfahrt.mjs`). Run after every change to tracks, physics or driving values. Individual tracks only: `npm test -- pikespeak eisgipfel`.
- `node tools/train.mjs [track ...] [--cars=a,b]`: finds line and temper for the two top levels of the computer drivers (Pepper X, Capsaicin) per track and vehicle and writes `js/trained.js`, about two minutes. Run again after changes to tracks, physics or driving values, otherwise it may fall off; the test drive checks that.
- `node tools/osm2track.mjs [scale] [height in m] [curves]`: fetches the Nordschleife from OpenStreetMap with heights and turns it into the corner list of `gruenehoelle` (`6 75 2.4`; T13 smoothed by hand, heights levelled at the forks, otherwise there is a step between the two roads).
- `node tools/gpx2track.mjs file.gpx [scale] [height in m] [curves]`: turns a GPX track into a corner list for `js/track.js` (Pikes Peak: `5 300 1.6`, with start and finish then extended by hand).

## Structure

| File | Purpose |
|---|---|
| `js/track.js` | Track data (`TRACKS`) and geometry, without Three.js and without physics |
| `js/car.js` | Driving physics: a rolling ball, fixed step of 1/60 s |
| `js/setup.js` | Base values (`TUNING`), presets, garage sliders, visible suspension, wobbling load on the roof and the bendy aerial (`WOBBLE`, parts made with `loose` and `aerial` in `cars.js`) |
| `js/trailer.js` | Trailers of the trucks (`sattelzug`, and `gliederzug` with two links, drawbar and trailer, via `next`): dragged along by the kingpin, swings out, folds up, flies; values in `TRAILER`. It hangs on `Suspension` (`springs.trailer`) and does not act on the tractor's driving, only on bumping (`discs` in `race.js`) |
| `js/cars.js` | Vehicles: driving values, sound, medal factor, bodywork, brake lights |
| `js/style.js` | Sugar points: drifts, jumps, speed rush, speed cameras, combo, penalties |
| `js/world.js` | Visible world: track, terrain, landscape, speed cameras, particles |
| `js/night.js` | Night drive (prototype, single player, tracks with `night: true`): moonlight, headlights, glowing parts; values in `NIGHT`, also via `game.NIGHT` in the console |
| `js/rain.js` | Rain (prototype, single player, tracks with `rain: true`, goes with the night): sky, drops, wet road, spray; values in `RAIN`. Its effect on the car is `WET` in `setup.js`, switched on with `car.wet`; medal times are scaled by `wetPar` in `cars.js` |
| `js/spice.js` | Everything hot and savoury on tracks with `spice: true`: parked lorries (values in `SPICE`, their bed rises for tall vehicles, `ducking` lowers the chase camera, `burrow` keeps it inside the salami), hangar with pizza, the secret tunnel behind its pizza boxes, flags, landscape. Points for drifting under lorries are `limbo` in `style.js` |
| `js/garage.js` | Turntable on the start screen |
| `js/sound.js` | All sounds, fully synthetic |
| `js/view.js` | The car on screen: pose, marks, chase camera; for single player and multiplayer |
| `js/photo.js` | Speed camera photo: taking and showing it; for single player and, one per pane, multiplayer |
| `js/album.js` | Photo gallery on the start screen: the latest 12 per vehicle, in `photos.<vehicle>` in the browser's storage |
| `js/loot.js` | Coins and power-ups: rules (values in `LOOT`), the stack in the car (`car.stack`, `usePower` sets off the top one, `craves` in `driver.js` decides for the computer; in single player it is emptied every lap so that times stay comparable) and models; for single player and multiplayer |
| `js/gates.js` | Slalom gates on screen (`GateView`): bendy poles, flags, colours; rules and points are `slalom` in `style.js` |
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

For the piste (`puderpiste`): `snow` is the look (`SNOW`, `buildWinter` and nets in `world.js`) and the grip (`SNOW` in `setup.js`), `gates` spreads slalom gates over a section, `lift` is the chairlift. Keep gates off ramps and humps. Only with `snow` does `locate` correct distance and slope for positions far off the centre line; the other tracks do without, otherwise their best times would be void.

If the course of a track changes, increase `rev`: best times and ghosts are then void.

For the Gymkhana (`gymkhana`): `spice` is the look (`SPICY` in `world.js`, `buildSpice`), `limbo` parks lorries across the road; they are display only, the rails run between their wheels. `secret` on a branch: no sign, not on the map, computer drivers stay away. Badges of other tracks (`allgates`, `coins`, `forks`) are tied to their track.

**Forks** (`gruenehoelle`): `branches` are alternative roads with their own corners. `buildTrack` appends their samples to those of the main course; their `s` starts at `FAR` (100000) times their number. All track functions understand both, but never calculate with `s` directly: `track.progress( s )` is the position on the main course (laps, placing), `track.ahead( s, d, route )` the point d metres further on along the chosen way. At the forks both roads overlap, `locate` switches to the one the car is on, `gap` on a sample opens the rail, `noses` are the crash cushions. Put forks on straight stretches, otherwise cars slide into the wrong road.

## Pitfalls

- **Ground:** A single smooth plate is moved under the ball every step. Do not use a triangle mesh, the ball hops at every seam.
- **Guard rails:** Same principle, one smooth plate per side next to the car. Do not build them from separate pieces, or every seam will knock the car sideways.
- **Grip and speed:** `grip` is the angular damping of the ball. Drive is scaled along with it so that top speed stays the same. `friction` only has an effect from about 1 downwards.
- **`maxAngularVelocity`** must stay high, otherwise the car tops out at just over 200 km/h.
- **Multiplayer:** Every car has its own physics world and its own driving values (`car.tuning`). Cars only push each other via `Race.bump` and `car.nudge`. `TUNING` applies to single player only.
- **`track.locate`** with a `hint` only searches nearby, so that hairpins do not make you jump to the neighbouring lane, nor bridges to the other level. When moving the car, use `track.indexAt( s )` as the `hint`.
- **Storage keys** (`recordKey` in `main.js`): track, `rev`, vehicle, setup, `.night` for night drives, then `.rain` for rain. The buggy and the "Stock" setup deliberately have no suffix. Do not rename them, or players will lose their best times.
- **German IDs:** Track, vehicle and preset IDs (`zuckerschleife`, `eiswagen`, `eigen` and so on) are part of the storage keys and therefore stay as they are. Only their display names are in English.
- **Badges:** ids are part of the storage (`badges`), never rename them. The rules see every physics step via `badges.step`, reasons for a badge that `style.js` does not know are measured there. Custom setups only earn badges with `any: true`. A new badge needs proof that it can be won: extend `runs` in the test drive.
- **`zuckerpiste.`** in front of all storage keys is the game's old working title. Leave it, or best times will be gone.
- **Sound** only starts after a click or key press; a gamepad does not count for browsers. That is what the title with "Click to start" is for (`gate` in `main.js`); while it is up, only the cake stand turns.
- **Rivals' sound** (multiplayer): the computer's cars have a `Sound` of their own with `far`, placed by `hear` in `sound.js` (volume, stereo, dullness, Doppler) relative to the human who hears it loudest. Loudness: `SOUND.rival`.
- **Trailer** (`sattelzug`, `gliederzug`): its group is a child of the tractor's `root`, but turned by `Trailer.pose` in world space. Ghosts do not record it, `showGhost` works it out from the tractor's course. Its wheels are marked `towed` and do not belong to `feet`.
- **Diesel** (`zitrusbus`, `sattelzug`, `gliederzug`): the firing loop has a second channel with the blows of the knock, so both stay in step at any engine speed. They ring fixed resonances (`KNOCK` in `sound.js`); `knock` is the volume, `revs` how fast the engine revs up, `shift` the length of a gear change.
- **Jet engine** (`duese`): `thrust` in `setup.js` pushes the body directly, also in the air; `car.spool` is the engine speed (0 to 1) and drives sound (`turbine`), flame and `fans`.
- Display: 1 m/s equals 9 "km/h".

## Style

- In-game text in English, informal and playful.
- Riotously colourful candy world, coarse pixels, flat shading. Tracks with `desert: true` get the caramel desert (`DESERT`, `buildDesert`). Tracks with `spice: true` are savoury instead of sweet. Exception: tracks with `nature: true` (Pikes Peak) have natural colours (`NATURE`, with `forest: true` `FOREST` and `buildForest`) and landscape (`buildWilderness`) in `js/world.js`. Models, textures and sounds are created in code, no asset files.
- Code: tabs and spaces inside parentheses as in Three.js, comments in English and concise.

## Ideas for later

Random track generator, track editor, lollipop debt account for the photo album.
