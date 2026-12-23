# Driftopia

A riotously colourful 3D arcade racer with a pixel look, right in your browser. Drift, jump and fire up the nitro on a circuit through Candyland or on the hill climb up Ice Peak.

**[Play now](https://607011.github.io/Driftopia/)**

![The Ice Cream Truck on Ice Peak](docs/rennen.png)

## What's inside

- **Nine vehicles**, each with its own handling and sound, from the Licorice Muscle with its V8 to the fully electric Formula Fizz. The Ice Cream Truck plays music on nitro, the Citrus Bus honks its horn, and the Formula Fireball does without: its V10 is faster than all of them anyway. The Dune Praline shrugs off terrain and landings, the Group Bonbon is an eighties rally car with a turbo.
- **Five tracks:** Sugar Loop, Sugar Pretzel (a figure eight with a bridge), Ice Peak (a hill climb with switchbacks, dips, chicanes and sheer drops), Pikes Peak (the real "Race to the Clouds" based on a GPX track, scaled down to just over 3 km, with firs, rock and snow instead of sugar) and Donut School for practising donuts.
- **Sugar points** for long drifts (the more sideways, the better), jumps and top speed, with combos. Every reward tops up the nitro.
- **Donut areas** with a rock in the middle, from small to huge: the more donuts in a row, the more absurd the points. Tight donuts count up to triple, and so do donuts on nitro.
- **Speed cameras** with photographic evidence and fines payable in lollipops. The latest photos of every vehicle hang in its gallery on the start screen.
- **Medals, split times and a ghost** of your best time.
- **Night drive** on Ice Peak: faint moonlight, headlights, and nitro as high beam. With its own best times.
- **Multiplayer** for up to four on a split screen: press Start on a gamepad to join, even in the middle of a race. The computer drives the free seats.
- **Garage** for grip, downforce, suspension and more, with immediate effect.

![Choosing a vehicle](docs/garage.png)

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Steer | ← → or A D | left stick, d-pad |
| Throttle | ↑ or W | RT (analogue), A |
| Brake, reverse | ↓ or S | LT (analogue), X |
| Nitro | Space or N | B, RB |
| Back onto the track | R | Y |
| Restart | Enter | Start |
| Start screen | Esc | Back |
| Ghost, garage, sound | G, E, M | LB (ghost) |

The game labels its buttons to match your gamepad (Xbox, PlayStation or Nintendo) as soon as you press something on it. The table uses the Xbox names.

Best times, ghosts and settings are stored only in your browser.

## Running locally

```sh
git clone https://github.com/607011/Driftopia.git
cd Driftopia
npm start        # http://localhost:8000
```

There is no build step. `npm install && npm test` sends a test driver over every track with every vehicle.

## Technology

Three.js for graphics, crashcat for physics, plain JavaScript for everything else. Models, textures and sounds are created entirely in code. The driving physics builds on [Starter Kit Racing](https://github.com/mrdoob/Starter-Kit-Racing) by mrdoob and Kenney. Licenses: [THIRD_PARTY.md](THIRD_PARTY.md).

Created in conversation with Claude.
