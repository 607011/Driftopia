// Track data and geometry. Deliberately without Three.js and without physics,
// so that an editor and a generator can use the same format later.
//
// corners: [x, z, radius, height]  corner points in driving direction, rounded with the
//          radius. The height (default 0) runs smoothly in between.
// open:    true = hill climb from A to B instead of a circuit. The first and last corner
//          are then the ends; add finish and splits (split times).
// rails:   open tracks only: corners with a guard rail on the outside. Otherwise a drop!
// mountain: shape of the mountain the road hugs. With follow, the mountain follows the
//          track (tilt: how steep the slopes beside the road are) and falls away into the valley between follow[ 0 ] and follow[ 1 ] metres from it.
// altitude: real altitude above sea level at the bottom and top, for display only.
// features: height profile on the straights. leg i is the straight BEFORE corner i,
//          at (0..1) the position of the middle, or of the edge for ramps. On tracks with
//          very many corners, { s } in metres instead of leg and at.
//          A hill with count and spacing becomes a row of humps, centred on at.
//          dip = hollow; it digs into the mountain together with the terrain.
//          angle on a hill: degrees its crest is turned to the course, so left and right wheels meet it one after the other (positive = the right side first).
// waves:   the same in short, for tracks with dozens of them: [ leg, [ m along the leg, height, length, angle ], ... ].
// drifts:  stretches of deep sand: { leg, at, length, sand }, sand as above.
// knobs:   bumps for the wheels of one side, see knobs.js: [ leg, [ m along the leg, side, size ], ... ].
// banks:   true = slopes of sand beside the road wherever it lies higher than the desert. Only without mountain.
// oval:    banked bends as on a speedway: { tilt: stretches that lean inwards, { from, to (corners), most (rise per m) }, lean: the same
//          everywhere else, apron: m along the inner edge that stay nearly flat, ease: [ m before a bend, m into it ] in which the bank rises,
//          stand: leg with the grandstand }. The inner edge keeps its height. Without mountain; look in speedway.js.
// arenas:  donut areas, very wide sections with guard rails (see style.js),
//          rock = radius of the rock in the middle, outer = outer radius of the donut,
//          ease = length of the transitions, icing = colour of the icing.
// bridge:  section you can drive under; its height comes from the corners. The rest
//          of the elevated road stands on an embankment. Only without mountain. Several as a list.
// heights: extra heights in the middle of a straight: { leg, at, y }.
// garage:  car park spiral with a run-up: elevated from one place to another ({ from, to }),
//          x, z, r = axis and radius of the spiral. Rails reach high up, for long jumps.
// sand:    loose surface, share of the vehicle's offroad drag (setup.js). The garage is paved.
// desert:  true = dunes, cacti and chocolate pyramids.
// returns: open desert (wild.js): rails can be jumped, these ramps lead back: { leg, at, side (1 = right), turn (degrees) }.
// branches: alternative routes from one place to another ({ from, to }), with their own corners,
//          width, sand and features, other = name of the main course on the sign, short = the shortcut (leg 0 and the last one are the shared stretches at the forks).
//          Their s starts at FAR * number, see buildTrack.
// landing (in branches): the first ramp ends above a flat square with a lake at its far end: length m long, left m wide to the left,
//          the road back starts turn m to the right, beside the ramp. Jump, turn round in the air, or drown and start again back m before the lip.
// loot:    coins and power-ups (loot.js): { branch or leg, at, kind, count, spacing, side, swing }.
// water:   rivers and lakes, only without mountain and where the road is at height 0: { path: [ [ x, z, width ], ... ] }.
//          Wherever the path crosses the road there is water: a river is shallow and slows cars down, with deep: true
//          it is a lake. drag: how much a river slows cars down, 1 = as usual. palms: how many stand around it, an oasis. A ramp or hill that ends within 3 m of it makes a jump. pier: side of the pier across the
//          lake ( 1 = right ), back: m before it where whoever fell in starts again. flat: see vale.
// vale:    { high, flat, ease }: the water lies in hollows. Land and road are at height 0 up to `flat` m from any water (a
//          water can have its own flat), from there they rise by `high` m within `ease` m. Only without mountain.
// mist:    true = fog banks over the rivers, see mist.js.
// laps:    laps in multiplayer, if not the usual number.
// places:  names for the display: [ leg, name ], valid from there to the next one.
// castle:  [ x, z ] of a castle ruin.
// forest:  true = broadleaf trees and lush green, together with nature.
// pretzel: [ x, z ] of a giant pretzel as a landmark.
// nature:  true = firs, rock and snow instead of the candy world.
// snow:    true = ski piste: slippery (SNOW in setup.js), candy winter, safety nets instead of rails.
// gates:   slalom gates worth points (style.js): { from, to, count, swing, width } spreads count gates between
//          two places ({ leg, at } or { s }), alternately swing metres right and left of the middle.
// lift:    [ x, z, x, z ] chairlift from the valley to the top, together with snow.
// rain:    'on' = rains unless switched off there, in multiplayer as well. Elsewhere it is a choice (weather.js).
// spice:   true = hot and savoury world instead of candy (spice.js).
// airfield: an abandoned airport all around, flat tarmac without guard rails: only painted strips, and a
//          fence far out. { fence: [ x0, x1, z0, z1 ], props: [ { kind, x, z, yaw } ] }, kinds in PROPS.
// stunt:   points against the clock instead of laps, see stunt.js: { time (s, without it there is no end, no medals and no highscores, just practice), home (the garage; without one the start of the course), bays (to park in),
//          kickers (ramps anywhere on the tarmac: x, z, yaw, width, length, height), rings (to drive donuts around), pitch (football, soccer.js) }
// limbo:   lorries parked across the road ({ leg, at, cargo }); drifting underneath earns points (style.js).
// decks:   roads that float above the course, most without rails (decks.js): { name, corners, width, features, rails: leg from
//          which it has some, bank: { most, from, to, ease } leans it to the right, secret: not on the map }. Corners as on an open track; it begins and ends in the air or on the road.
// pads:    sherbet strips that shove cars forwards (dash.js): { leg or deck + leg, at, count, spacing, side, swing, width, length, pace, hot, coins }.
// secret (in branches): no sign, not on the map, boxes hide the entrance; computer drivers stay away.
// railed:  open tracks only: stretches with guard rails on both sides: { leg, at, length }.
// meadow:  true = flat grass beside the road that can be driven on, but slows cars down. Only for open tracks at height 0.
// school:  the tutorial, see school.js: { lessons: [ { id, from, to, timed: where the clock of an S-bend starts } ], signs: [ { leg, at, head, text } ] }.
// widths:  sections with a different width, length = length including soft transitions.
// chicanes: count blocks alternating from left and right, gap = clear passage.
// Width that lets one car through at a time: two of the smallest do not fit side by side
import { seenFrom } from './stunt.js';
import { placeLoops } from './loops.js';
import { Wild, WILD } from './wild.js';
import { SOCCER } from './soccer.js';
import { withDecks, leaning } from './decks.js';
import { speedway } from './speedway.js';
import { Knobs } from './knobs.js';
import { placePads, cityPads } from './dash.js';
import { placeSchool } from './school.js';
import { City } from './city.js';
import { HANNOVER } from './hannover.js';
import { RAILS } from './hannover-rails.js';
import { LINES } from './timetable.js';

export const SQUEEZE = 2;

// Water: level of the surface, how deep the road runs through a river, where the bottom of a lake is, and
// the width of the pier along the edge that leads across a lake
export const WATER = { level: - 0.45, ford: 0.85, bottom: - 6, pier: 3.4 };

export const MEADOW = - 0.06;   // height of the grass beside the road

export const TRACKS = {
	zuckerschleife: {
		name: 'Sugar Loop',
		text: 'Fast circuit with a ramp and a hairpin',
		medals: [ 45, 49, 56 ],   // gold, silver, bronze in seconds
		width: 10,
		start: { leg: 0, at: 0.2 },
		traps: [ { leg: 0, at: 0.93 }, { leg: 8, at: 0.94 } ],   // speed cameras
		corners: [
			[ 95, 0, 28 ],     // fast right
			[ 95, 72, 15 ],    // medium right
			[ 40, 72, 12 ],    // tight right
			[ 40, 34, 11 ],    // tight left
			[ - 26, 34, 8 ],   // hairpin, part 1
			[ - 26, 50, 8 ],   // hairpin, part 2
			[ 6, 50, 10 ],
			[ 6, 108, 16 ],
			[ - 95, 96, 38 ],  // long bend
			[ - 95, 0, 30 ],
		],
		features: [
			{ type: 'ramp', leg: 0, at: 0.52, height: 2.1, length: 10 },
			{ type: 'hill', leg: 4, at: 0.45, height: 1.8, length: 22 },
			{ type: 'hill', leg: 8, at: 0.28, height: 1.5, length: 14 },
			{ type: 'hill', leg: 8, at: 0.7, height: 1.5, length: 14 },
		],
	},
	zuckerdose: {
		name: 'Sugar Bowl Speedway',
		text: 'Two long straights, four steep bends, nothing but left turns. Harder than it sounds',
		medals: [ 39.5, 42, 47 ],
		width: 18,
		laps: 6,
		start: { leg: 1, at: 0.04 },
		traps: [ { leg: 3, at: 0.62 } ],
		corners: [
			[ 0, 16, 300 ],                          // the kink in front of the grandstand
			[ 170, 0, 56 ], [ 170, - 114, 56 ],      // turns 1 and 2
			[ - 170, - 114, 56 ], [ - 170, 0, 56 ],  // turns 3 and 4
		],
		oval: { tilt: [ { from: 0, most: 0.26 }, { from: 1, to: 2, most: 0.62 }, { from: 3, to: 4, most: 0.62 } ], lean: 0.1, apron: 3.4, ease: [ 60, 28 ], stand: 1 },
		features: [],
		loot: [],
	},
	eisgipfel: {
		name: 'Ice Peak',
		text: 'Hill climb with sheer drops, dips and chicanes',
		medals: [ 148, 165, 195 ],
		rev: 7,   // increase when the track changes: old best times are then void
		open: true,
		width: 9.5,
		start: { leg: 1, at: 0.08 },
		splits: [ { leg: 9, at: 0.1 }, { leg: 17, at: 0.5 }, { leg: 26, at: 0.5 }, { leg: 31, at: 0.2 }, { leg: 41, at: 0.05 } ],
		finish: { leg: 44, at: 0.809 },
		traps: [ { leg: 11, at: 0.46 }, { leg: 27, at: 0.47 }, { leg: 39, at: 0.5 }, { leg: 42, at: 0.05 } ],   // speed cameras
		corners: [
			[ - 115, - 60, 0, 0 ],   // start in the lollipop forest
			[ 70, - 62, 16, 6 ],
			[ 70, - 24, 16, 11 ],
			[ 30, - 26, 17, 14 ],   // S-bend in the lollipop forest
			[ 13.75, - 4, 17, 17 ],
			[ - 17.5, - 4, 17, 20 ],
			[ - 33.75, - 26, 17, 23 ],
			[ - 86.25, - 22, 11, 30 ],   // hairpin
			[ - 86.25, 6, 11, 33 ],
			[ - 50, 10, 30, 38 ],
			[ - 10, 26, 30, 45 ],
			[ 83.75, 30, 10, 57 ],   // big dip, then a hairpin without a guard rail
			[ 83.75, 54, 10, 60.5 ],
			[ 43.75, 54, 18, 66 ],   // S-bend in the mint ice
			[ 27.5, 77, 18, 72 ],
			[ - 3.75, 77, 18, 77 ],
			[ - 20, 56, 18, 82 ],
			[ - 38, 57, 8, 85 ],   // bus stop chicane: quickly out and back in
			[ - 45, 66, 8, 86.5 ],
			[ - 60, 66, 8, 88 ],
			[ - 67, 59, 8, 89 ],
			[ - 86, 60, 10, 92 ],   // hairpin
			[ - 86, 84, 10, 95.5 ],
			[ - 50, 88, 25, 100 ],
			[ - 20, 104, 25, 107 ],
			[ 83.75, 108, 10, 147 ],   // steep wall, no guard rail at the top
			[ 83.75, 133, 10, 150 ],
			[ - 10, 130, 20, 157 ],   // second dip
			[ - 30, 151, 20, 162 ],
			[ - 83.75, 147, 11, 171 ],   // hairpin
			[ - 83.75, 173, 11, 175 ],
			[ - 43.75, 173, 17, 180 ],   // S-bend in the snow
			[ - 27.5, 194, 17, 185 ],
			[ 3.75, 194, 17, 190 ],
			[ 20, 173, 17, 195 ],
			[ 76.25, 173, 14, 205 ],
			[ 76.25, 217, 14, 212 ],
			[ 58, 217, 10, 212.5 ],    // donut area: level, hence two points of equal height
			[ 8, 217, 10, 212.5 ],
			[ - 62, 217, 16, 224 ],    // foresummit
			[ - 62, 252, 16, 226 ],
			[ 22, 258, 70, 205 ],      // long descent
			[ 165, 250, 15, 176 ],     // jump over the chicane, room to brake, then a tight switchback in the valley
			[ 165, 287, 15, 179 ],
			[ - 62, 287, 0, 242 ],     // final climb to the summit
		],
		rails: [ 1, 2, 7, 8, 17, 18, 19, 20, 21, 22, 29, 30, 42 ],
		features: [
			{ type: 'ramp', leg: 1, at: 0.529, height: 2.6, length: 12 },   // so close to the chicane that the Meringue S clears all three blocks on nitro
			{ type: 'dip', leg: 11, at: 0.4, height: 8, length: 60 },
			{ type: 'dip', leg: 27, at: 0.42, height: 9, length: 62 },
			{ type: 'hill', leg: 35, at: 0.5, height: 1.3, length: 16 },
			{ type: 'dip', leg: 39, at: 0.5, height: 6, length: 46 },
			{ type: 'hill', leg: 41, at: 0.45, height: 1.6, length: 20 },
			{ type: 'ramp', leg: 42, at: 0.22, height: 2.6, length: 12 },   // the same once more, down the long descent
		],
		chicanes: [
			{ leg: 1, at: 0.76, count: 3, spacing: 19, gap: 6 },
			{ leg: 25, at: 0.42, count: 3, spacing: 20, gap: 6.2 },
			{ leg: 42, at: 0.505, count: 3, spacing: 21, gap: 6.2 },   // on the descent, 40 m of room behind it
		],
		widths: [
			{ leg: 1, at: 0.76, width: 13, length: 78 },     // room for the chicane
			{ leg: 11, at: 0.42, width: 6.4, length: 64 },   // bottleneck in the dip
			{ leg: 12, at: 0.5, width: 13, length: 54 },     // wide hairpin
			{ leg: 25, at: 0.42, width: 13.5, length: 84 },
			{ leg: 27, at: 0.42, width: 13, length: 70 },    // jump table after the second dip
			{ leg: 33, at: 0.5, width: 6.6, length: 74 },    // narrow S in the snow
			{ leg: 42, at: 0.27, width: 15, length: 142 },   // from well before the ramp on, or whoever runs wide hits its flank
			{ leg: 44, at: 0.861, width: 14, length: 90 },    // finish plateau
		],
		arenas: [ { leg: 38, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 } ],
		mountain: { height: 244, z0: - 40, z1: 290, side: [ 92, 150 ], back: [ 308, 380 ] },
	},
	pikespeak: {
		name: 'Pikes Peak',
		text: 'The race to the clouds: real course, real firs, hardly any guard rails',
		nature: true,
		medals: [ 212, 238, 280 ],
		open: true,
		width: 9.5,
		altitude: [ 2857, 4301 ],
		start: { leg: 1, at: 0.4 },
		splits: [ { leg: 55, at: 0.5 }, { leg: 105, at: 0.5 }, { leg: 141, at: 0.1 }, { leg: 174, at: 0.5 } ],   // 2 and 3: Glen Cove, Devil's Playground
		finish: { leg: 208, at: 0.3 },
		traps: [ { leg: 60, at: 0.05 }, { leg: 94, at: 0.6 }, { leg: 126, at: 0.5 }, { leg: 158, at: 0.5 } ],   // speed cameras
		// From the GPX track of the real hill climb, see tools/gpx2track.mjs. Start and finish extended by hand.
		corners: [
			[ 38, 8, 0, 0 ], [ - 28.3, 2.9, 26.6, 0.8 ], [ - 37.2, 2.7, 24.7, 1 ], [ - 59.6, - 5.9, 50, 1.9 ], [ - 77.6, - 16.6, 13.1, 2.6 ], [ - 81, - 21.5, 18.3, 2.7 ],
			[ - 82.7, - 27.3, 23.3, 2.8 ], [ - 83.6, - 45.2, 28.7, 3 ], [ - 81.4, - 53.9, 48.4, 3.1 ], [ - 71.4, - 75.7, 45.2, 3 ], [ - 69.4, - 87.5, 20.2, 3 ], [ - 71.5, - 96.2, 30.6, 3.1 ],
			[ - 79, - 109.2, 46.2, 3.3 ], [ - 87.3, - 117.7, 33.4, 3.5 ], [ - 98, - 123, 21.2, 3.8 ], [ - 106.9, - 123.6, 40.2, 4 ], [ - 133.6, - 119.5, 17, 4.7 ], [ - 139.5, - 120.5, 12.1, 4.9 ],
			[ - 144.2, - 124.1, 12.6, 5 ], [ - 147, - 129.4, 16, 5.2 ], [ - 148.1, - 138.3, 23.8, 5.4 ], [ - 142, - 164.5, 29.8, 6.3 ], [ - 143.8, - 176.3, 50, 6.6 ], [ - 151.2, - 195.9, 50, 7.2 ],
			[ - 162.9, - 209.6, 50, 7.5 ], [ - 171, - 225.6, 39.5, 7.6 ], [ - 176.6, - 232.5, 19.7, 7.6 ], [ - 184.6, - 236.5, 43.5, 7.5 ], [ - 204.9, - 242, 50, 7.5 ], [ - 225.9, - 253.4, 42, 7.8 ],
			[ - 243.8, - 255, 25.9, 8.1 ], [ - 249.5, - 256.9, 11.9, 8.3 ], [ - 255.8, - 263.1, 16.2, 8.6 ], [ - 260.6, - 280.4, 36.3, 9.3 ], [ - 264.9, - 288.2, 14.4, 9.7 ], [ - 272.7, - 292.3, 18.5, 10.2 ],
			[ - 290.7, - 293, 15.4, 11.1 ], [ - 298.1, - 297.8, 11.3, 11.5 ], [ - 300.9, - 303, 24, 11.9 ], [ - 305.6, - 320.4, 22.6, 13 ], [ - 310.9, - 327.5, 14.3, 13.7 ], [ - 319.2, - 330.6, 22.9, 14.4 ],
			[ - 343.1, - 330.3, 21, 16.3 ], [ - 351.4, - 333.7, 28.9, 17 ], [ - 358.3, - 339.4, 34.9, 17.7 ], [ - 365.5, - 349, 50, 18.6 ], [ - 373.1, - 365.3, 50, 19.9 ], [ - 376.2, - 376.9, 50, 20.8 ],
			[ - 377.9, - 394.8, 26, 22.3 ], [ - 381.5, - 402.9, 13.6, 23.1 ], [ - 389.1, - 407.5, 24.9, 24 ], [ - 409.5, - 411.8, 12.7, 26.3 ], [ - 414.2, - 415.4, 18.3, 27 ], [ - 417.7, - 420.3, 15.2, 27.6 ],
			[ - 420.4, - 431.9, 39, 29 ], [ - 419.1, - 455.9, 50, 31.5 ], [ - 419.9, - 464.8, 25.4, 32.4 ], [ - 424.9, - 475.7, 29.5, 33.6 ], [ - 433.6, - 483.9, 43.5, 34.8 ], [ - 446.8, - 491, 50, 36.1 ],
			[ - 483, - 505.3, 50, 39.4 ], [ - 491.8, - 507.5, 31.7, 40.2 ], [ - 500.7, - 507.3, 22.1, 40.9 ], [ - 508.9, - 503.8, 28, 41.7 ], [ - 529.4, - 486.3, 50, 44.2 ], [ - 550.3, - 474.4, 50, 46.9 ],
			[ - 570, - 456.1, 17.2, 50.5 ], [ - 575.4, - 453.7, 13.5, 51.4 ], [ - 581.4, - 453.7, 13.3, 52.2 ], [ - 586.8, - 456.1, 17.7, 53.1 ], [ - 602.3, - 470.2, 50, 56 ], [ - 624.8, - 485.2, 49.3, 59.4 ],
			[ - 634.3, - 496.6, 17.7, 61.1 ], [ - 636.3, - 505.3, 14.2, 62.1 ], [ - 635.2, - 511.2, 16.4, 62.7 ], [ - 630.7, - 518.9, 46.4, 63.7 ], [ - 621, - 530.3, 27.8, 65.4 ], [ - 617.5, - 538.5, 13.8, 66.4 ],
			[ - 619.1, - 547.1, 8.4, 67.5 ], [ - 623.5, - 551.1, 10.5, 68.3 ], [ - 629.3, - 552.3, 12.8, 69.1 ], [ - 635.1, - 550.9, 18.5, 69.9 ], [ - 653, - 540.2, 12.4, 73 ], [ - 659, - 539.7, 13.8, 73.9 ],
			[ - 664.6, - 541.6, 15.2, 74.8 ], [ - 683.1, - 556.8, 50, 78.2 ], [ - 711.3, - 573.8, 50, 82.5 ], [ - 721.7, - 584.6, 50, 84.3 ], [ - 735.9, - 603.9, 29.9, 87.6 ], [ - 743, - 609.3, 15, 89 ],
			[ - 748.8, - 611, 17.7, 89.9 ], [ - 754.7, - 610.7, 21, 90.9 ], [ - 777.5, - 603.2, 50, 94.8 ], [ - 824.4, - 593.3, 50, 101.1 ], [ - 866.4, - 590.7, 49, 106 ], [ - 875.3, - 591.7, 18.3, 107.3 ],
			[ - 880.7, - 594.1, 18.1, 108.1 ], [ - 885.1, - 598.2, 19.3, 109.1 ], [ - 892.8, - 611, 36.2, 111.6 ], [ - 899, - 617.4, 23.4, 113.3 ], [ - 918, - 626.2, 50, 117.4 ], [ - 933, - 636.2, 28.1, 120.8 ],
			[ - 941.6, - 638.6, 22.7, 122.5 ], [ - 953.5, - 637.5, 50, 124.4 ], [ - 987.8, - 626.6, 50, 129 ], [ - 1008.6, - 623.4, 50, 131.2 ], [ - 1032.4, - 625, 50, 133.9 ], [ - 1060.2, - 636, 13.4, 138.1 ],
			[ - 1068.8, - 633.9, 13.1, 139.4 ], [ - 1074.6, - 627.2, 36.4, 140.8 ], [ - 1091.2, - 595.3, 32.3, 145.8 ], [ - 1093.1, - 586.6, 11.6, 146.8 ], [ - 1091.5, - 580.9, 12.5, 147.5 ], [ - 1087.6, - 576.4, 15.2, 148.2 ],
			[ - 1082.3, - 573.6, 15.9, 148.8 ], [ - 1052.6, - 569.8, 50, 152.2 ], [ - 1035.9, - 563.4, 32.4, 154.6 ], [ - 1028.6, - 558.2, 36.9, 156 ], [ - 1022.7, - 551.4, 14.4, 157.6 ], [ - 1020.9, - 545.8, 10.6, 158.7 ],
			[ - 1022, - 540, 9.9, 159.8 ], [ - 1026.1, - 535.7, 10.4, 161 ], [ - 1031.8, - 534, 15, 162.2 ], [ - 1052.7, - 535.9, 50, 166.1 ], [ - 1064.6, - 535.4, 50, 168.1 ], [ - 1103.2, - 529.5, 50, 174.1 ],
			[ - 1117.5, - 525.2, 34.1, 176.6 ], [ - 1125.2, - 520.5, 50, 178.2 ], [ - 1152.9, - 497.5, 40.7, 184.8 ], [ - 1158.4, - 490.4, 36.7, 186.4 ], [ - 1167.2, - 471.4, 19.4, 190.5 ], [ - 1171.1, - 466.9, 13.4, 191.8 ],
			[ - 1176.5, - 464.5, 11.2, 193.1 ], [ - 1182.4, - 464.9, 13.6, 194.5 ], [ - 1187.7, - 467.6, 19.2, 195.9 ], [ - 1209.1, - 488.6, 45.5, 203.4 ], [ - 1215.3, - 498.9, 50, 206.4 ], [ - 1226, - 526.8, 18.8, 213.3 ],
			[ - 1229.7, - 531.5, 18.2, 214.6 ], [ - 1234.6, - 534.9, 11.7, 215.8 ], [ - 1246.4, - 536.2, 35.3, 218.2 ], [ - 1296.3, - 525.8, 50, 225.3 ], [ - 1311.2, - 524.2, 50, 226.3 ], [ - 1329, - 526.5, 50, 227.1 ],
			[ - 1360.6, - 536, 50, 227.7 ], [ - 1372.6, - 537, 34, 227.8 ], [ - 1381.4, - 535.5, 33.2, 227.8 ], [ - 1392.3, - 530.5, 47, 227.8 ], [ - 1401.7, - 523.1, 44.5, 227.7 ], [ - 1407.5, - 516.2, 50, 227.6 ],
			[ - 1412.1, - 508.5, 48.3, 227.4 ], [ - 1416.3, - 497.3, 50, 227.2 ], [ - 1423.2, - 455.9, 21.4, 226.8 ], [ - 1428, - 448.4, 18.4, 226.9 ], [ - 1435.6, - 443.7, 21.3, 227.1 ], [ - 1444.4, - 442.3, 36.5, 227.5 ],
			[ - 1453.4, - 443, 49.8, 228 ], [ - 1497, - 454.2, 50, 231.4 ], [ - 1511.9, - 454.8, 25.9, 232.6 ], [ - 1520.5, - 452.2, 29.5, 233.3 ], [ - 1528, - 447.3, 29.5, 233.9 ], [ - 1543.5, - 429, 50, 235.2 ],
			[ - 1550.2, - 423.1, 20.2, 235.6 ], [ - 1561.5, - 419.6, 20.8, 236 ], [ - 1573.1, - 422.3, 39.4, 236.4 ], [ - 1601.6, - 438.7, 20.9, 237.1 ], [ - 1610.5, - 439.7, 19.5, 237.3 ], [ - 1619, - 436.9, 19.1, 237.5 ],
			[ - 1627.7, - 428.7, 39.7, 237.7 ], [ - 1635.2, - 415.8, 50, 237.9 ], [ - 1639.2, - 404.5, 43.6, 238 ], [ - 1640.2, - 392.6, 28.6, 238.1 ], [ - 1638.3, - 383.8, 31.2, 238.2 ], [ - 1632.6, - 373.2, 44, 238.2 ],
			[ - 1606.1, - 344.7, 50, 238.3 ], [ - 1598.1, - 332.1, 26.3, 238.6 ], [ - 1596.1, - 323.3, 33.9, 238.9 ], [ - 1596.2, - 314.4, 32.1, 239.4 ], [ - 1602.1, - 294.3, 21, 240.7 ], [ - 1607.8, - 287.4, 13.3, 241.5 ],
			[ - 1616.3, - 285.1, 12.1, 242.3 ], [ - 1624.5, - 288.6, 29, 243.2 ], [ - 1642.8, - 303.9, 16.9, 245.8 ], [ - 1651.6, - 305.7, 14.4, 246.8 ], [ - 1659.8, - 302.4, 16.6, 247.7 ], [ - 1669.3, - 290.9, 46.3, 249.3 ],
			[ - 1674.9, - 277.1, 17.8, 250.9 ], [ - 1674.1, - 268.2, 31.4, 251.8 ], [ - 1667.8, - 251.4, 18.6, 253.6 ], [ - 1668.6, - 242.6, 14.4, 254.4 ], [ - 1674.1, - 235.6, 18.8, 255.3 ], [ - 1682.2, - 231.6, 32.8, 256.2 ],
			[ - 1708.7, - 226.4, 50, 258.9 ], [ - 1739.6, - 215.1, 50, 262.4 ], [ - 1823.6, - 216.5, 50, 272.2 ], [ - 1835.3, - 214.4, 22.6, 273.7 ], [ - 1843, - 209.7, 21.5, 274.8 ], [ - 1848.2, - 202.5, 26.1, 275.9 ],
			[ - 1851.7, - 191, 50, 277.4 ], [ - 1858.8, - 146.6, 31.1, 284.1 ], [ - 1857.8, - 137.7, 10.6, 285.6 ], [ - 1851.1, - 132.1, 9.6, 287.2 ], [ - 1842.4, - 133.2, 10.2, 288.9 ], [ - 1823.9, - 156.6, 13, 293.9 ],
			[ - 1815.5, - 159, 8, 295.3 ], [ - 1810, - 156.6, 10.1, 296.2 ], [ - 1806.6, - 151.8, 8.8, 297 ], [ - 1806.8, - 136.9, 48, 298.9 ], [ - 1802, - 78, 0, 300 ],
		],
		rails: [ 16, 17, 18, 39, 51, 52, 53, 66, 67, 68, 71, 72, 76, 77, 78, 79, 80, 81, 107, 116, 117, 118, 119, 120, 121, 165, 166, 177, 178, 179, 182, 183, 184, 203, 204, 205 ],
		features: [
			{ type: 'ramp', leg: 60, at: 0.5, height: 1.5, length: 10 },
			{ type: 'hill', leg: 93, at: 0.5, height: 1.4, length: 18 },
			{ type: 'ramp', leg: 125, at: 0.45, height: 1.5, length: 10 },
			{ type: 'dip', leg: 141, at: 0.5, height: 5, length: 46 },
			{ type: 'ramp', leg: 152, at: 0.4, height: 1.6, length: 10 },
			{ type: 'hill', leg: 199, at: 0.5, height: 1.3, length: 18 },
		],
		chicanes: [ { leg: 194, at: 0.55, count: 3, spacing: 20, gap: 6.2 } ],
		widths: [
			{ leg: 141, at: 0.5, width: 6.8, length: 50 },   // bottleneck in the dip
			{ leg: 194, at: 0.55, width: 13.5, length: 84 },
			{ leg: 208, at: 0.6, width: 14, length: 60 },    // summit plateau
		],
		mountain: { height: 300, follow: [ 70, 190 ] },
	},
	zuckerbrezel: {
		name: 'Sugar Pretzel',
		text: 'A figure eight with a bridge: first under it, then over it',
		medals: [ 39.5, 43, 49 ],
		width: 11,
		start: { leg: 0, at: 0.17 },
		traps: [ { leg: 0, at: 0.88 } ],
		corners: [
			[ 66, 44, 20, 0 ],       // under the bridge, then up the right-hand loop
			[ 116, 40, 16, 1.6 ],
			[ 122, - 40, 18, 5.4 ],
			[ 66, - 44, 18, 7 ],     // at the top: bridge
			[ - 66, 44, 20, 7 ],
			[ - 122, 40, 16, 5.4 ],  // down the left-hand loop
			[ - 116, - 40, 16, 1.4 ],
			[ - 66, - 44, 18, 0 ],
		],
		features: [
			{ type: 'ramp', leg: 6, at: 0.5, height: 1.7, length: 10 },
			{ type: 'hill', leg: 2, at: 0.5, height: 1.2, length: 18 },
		],
		bridge: { leg: 4, at: 0.5, length: 46 },
		pretzel: [ 88, 0 ],
	},
	puderpiste: {
		name: 'Sugar Slopes',
		text: 'Downhill on a wide piste of powdered sugar. Every gate earns points, and rows of them earn more',
		medals: [ 73, 80, 90 ],
		open: true, snow: true,
		width: 26,
		start: { leg: 1, at: 0.16 },
		finish: { leg: 12, at: 0.3 },
		splits: [ { leg: 4, at: 0.5 }, { leg: 8, at: 0.4 } ],
		traps: [ { leg: 8, at: 0.86 } ],
		rails: [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ],
		lift: [ 70, 1420, - 45, 30 ],
		mountain: { height: 232, follow: [ 125, 235 ], tilt: 0.2 },
		corners: [
			[ 0, 0, 0, 228 ],
			[ 0, 150, 80, 208 ],
			[ 100, 260, 65, 187 ],
			[ 100, 390, 60, 164 ],
			[ - 20, 470, 55, 143 ],
			[ - 130, 560, 60, 121 ],
			[ - 130, 700, 70, 97 ],
			[ - 10, 790, 70, 76 ],
			[ 10, 960, 90, 46 ],      // the schuss
			[ - 90, 1080, 60, 27 ],
			[ - 60, 1220, 80, 12 ],
			[ 0, 1330, 120, 5 ],
			[ 0, 1560, 0, 3 ],        // run-out
		],
		features: [
			{ type: 'ramp', leg: 3, at: 0.5, height: 1.6, length: 11 },
			{ type: 'hill', leg: 6, at: 0.5, height: 1.4, length: 18, count: 2, spacing: 20 },
			{ type: 'ramp', leg: 8, at: 0.4, height: 2.2, length: 13 },
		],
		widths: [ { leg: 5, at: 0.5, width: 18, length: 90, ease: 25 }, { leg: 8, at: 0.6, width: 34, length: 130, ease: 30 } ],
		gates: [
			{ from: { leg: 1, at: 0.45 }, to: { leg: 3, at: 0.1 }, count: 6, swing: 5 },
			{ from: { leg: 4, at: 0.1 }, to: { leg: 6, at: 0.1 }, count: 7, swing: 4 },
			{ from: { leg: 7, at: 0.1 }, to: { leg: 8, at: 0.05 }, count: 4, swing: 6 },
			{ from: { leg: 9, at: 0.1 }, to: { leg: 11, at: 0.8 }, count: 8, swing: 5 },
		],
	},

	karamellduenen: {
		name: 'Caramel Dunes',
		text: 'Desert rally: humps and deep sand, up the car park spiral and off the ski jump',
		medals: [80, 87, 100],
		desert: true,
		rev: 1,
		sand: 0.12,
		// Deep sand on about half of the way (the user's wish), bends included. Not in the car park nor before the jump: that takes speed
		drifts: [{ leg: 0, at: 0.533, length: 80, sand: 0.3 }, { leg: 10, at: 1, length: 105, sand: 0.3 }, { leg: 12, at: 0.055, length: 110, sand: 0.3 }, { leg: 13, at: 0.094, length: 85, sand: 0.3 }, { leg: 15, at: 0.008, length: 130, sand: 0.3 }, { leg: 16, at: 0.03, length: 60, sand: 0.3 }],
		width: 11,
		start: { leg: 0, at: 0.2 },
		traps: [ { leg: 13, at: 0.9 } ],
		corners: [
			[ 115, 0, 15, 2 ],    // spiral, 8 m per level
			[ 115, 30, 15, 4 ],
			[ 85, 30, 15, 6 ],
			[ 85, 0, 15, 8 ],
			[ 115, 0, 15, 10 ],
			[ 115, 30, 15, 12 ],
			[ 85, 30, 15, 14 ],
			[ 85, 0, 15, 16 ],
			[ 115, 0, 15, 18 ],
			[ 115, 30, 15, 20.5 ],   // top deck, run-up and ski jump
			[ - 165, 30, 17 ],
			[ - 165, - 92, 17 ],
			[ - 36, - 110, 30 ],
			[ 72, - 92, 15 ],
			[ 72, - 45, 15 ],
			[ - 84, - 45, 15 ],
			[ - 84, 0, 15 ],
		],
		heights: [ { leg: 0, at: 0.93, y: 0 }, { leg: 10, at: 0.06, y: 20.7 }, { leg: 10, at: 0.27, y: 17.6 }, { leg: 10, at: 0.335, y: 17.5 }, { leg: 10, at: 0.55, y: 4 }, { leg: 10, at: 0.77, y: 0 } ],
		features: [
			{ type: 'ramp', leg: 10, at: 0.33, height: 4, length: 13 },   // the ski jump; just enough for the 3 s badge
			{ type: 'hill', leg: 0, at: 0.52, height: 1.4, length: 14, count: 4, spacing: 15 },
			{ type: 'hill', leg: 10, at: 0.885, height: 1.3, length: 14, count: 3, spacing: 15 },
			{ type: 'hill', leg: 11, at: 0.5, height: 0.8, length: 10, count: 7, spacing: 10 },      // washboard
			{ type: 'hill', leg: 12, at: 0.45, height: 1.5, length: 16, count: 3, spacing: 17 },
			{ type: 'hill', leg: 13, at: 0.42, height: 1.9, length: 19, count: 3, spacing: 21 },     // big ones, for nitro
			{ type: 'hill', leg: 15, at: 0.36, height: 1.3, length: 13, count: 5, spacing: 14 },
			{ type: 'hill', leg: 15, at: 0.93, height: 1.1, length: 12 },                            // right before the corner
		],
		widths: [ { leg: 10, at: 0.55, width: 17, length: 134, ease: 25 } ],
		garage: { from: { leg: 2, at: 0 }, to: { leg: 10, at: 0.33 }, x: 100, z: 15, r: 15 },
		returns: [
			{ leg: 0, at: 0.3, side: - 1 }, { leg: 0, at: 0.74, side: - 1 }, { leg: 0, at: 0.72, side: 1, turn: 26 },
			{ leg: 10, at: 0.62, side: - 1 }, { leg: 10, at: 0.82, side: 1 }, { leg: 11, at: 0.75, side: 1 }, { leg: 11, at: 0.75, side: - 1 },
			{ leg: 12, at: 0.72, side: 1 }, { leg: 12, at: 0.72, side: - 1 }, { leg: 13, at: 0.72, side: 1 }, { leg: 13, at: 0.72, side: - 1 },
			{ leg: 15, at: 0.68, side: 1 }, { leg: 15, at: 0.68, side: - 1 }, { leg: 16, at: 0.5, side: 1 },
		],
	},
	wackelwueste: {
		name: 'Thousand Wobbles',
		text: 'More than three minutes of waves, askew, crossed and right before the bends. Made for the Banana Baja, with a cool dip in the oasis',
		medals: [ 282, 308, 352 ],
		desert: true,
		laps: 1,
		sand: 0.05,
		banks: true,
		width: 11,
		start: { leg: 0, at: 0.2 },
		traps: [ { leg: 26, at: 0.86 }, { leg: 35, at: 0.97 } ],
		corners: [
			[ - 80, - 291, 22, 0 ], [ - 62, - 212, 16, 3 ], [ - 11, - 128, 18, 3 ], [ 66, - 193, 18, 1 ], [ 98, - 280, 18, 4 ], [ 171, - 227, 14, 2 ],
			[ 212, - 305, 16, 5 ], [ 291, - 291, 20, 1 ], [ 280, - 75, 20, 0 ], [ 182, - 102, 13, 5 ], [ 96, - 102, 14, 3 ], [ 43, - 64, 14, 1 ],
			[ 139, - 37, 15, 4 ], [ 280, - 11, 22, 2 ], [ 280, 118, 24, 0 ], [ 203, 64, 13, 5 ], [ 128, 43, 14, 2 ], [ 150, 128, 15, 1 ],
			[ 233, 198, 18, 3 ], [ 262, 294, 20, 1 ], [ 171, 248, 14, 4 ], [ 120, 310, 16, 1 ], [ 45, 280, 16, 4 ], [ 64, 187, 18, 0 ],
			[ 59, 75, 16, 3 ], [ - 32, 21, 22, 0 ], [ - 182, 64, 22, 0 ], [ - 139, 139, 15, 4 ], [ - 21, 118, 15, 2 ], [ - 11, 198, 18, 0 ],
			[ - 5, 300, 20, 3 ], [ - 83, 248, 14, 1 ], [ - 139, 310, 16, 5 ], [ - 212, 248, 15, 2 ], [ - 287, 305, 20, 0 ], [ - 273, 32, 16, 5 ],
			[ - 203, - 21, 15, 1 ], [ - 86, - 53, 16, 4 ], [ - 128, - 139, 14, 0 ], [ - 284, - 112, 22, 3 ], [ - 284, - 291, 24, 0 ],
		],
		features: [],
		waves: [
			[ 0, [ 68, 1.46, 12, 14 ], [ 81.75, 1.61, 14 ], [ 101.53, 1.44, 13 ], [ 118.51, 2.27, 20 ], [ 142.45, 1.7, 14, 11 ] ],
			[ 1, [ 11.07, 1.73, 14, 26 ], [ 29.84, 2.61, 21, - 18 ] ],
			[ 2, [ 10.71, 0.92, 13, 21 ], [ 11.71, 0.92, 13, - 18 ], [ 26.84, 1, 15, 21 ], [ 27.84, 1, 15, - 18 ], [ 49.83, 1.11, 16, 24 ], [ 50.83, 1.11, 16, - 21 ] ],
			[ 3, [ 14.2, 2.28, 20, 22 ], [ 31.78, 0.86, 9 ], [ 44.12, 0.98, 15, 29 ], [ 45.12, 0.98, 15, - 26 ], [ 61.69, 2.03, 18, - 10 ] ],
			[ 4, [ 13.4, 2.24, 19, 31 ], [ 29.88, 1.56, 14, - 15 ], [ 47.34, 2.05, 16, 28 ] ],
			[ 5, [ 13.5, 1.42, 19, 28 ], [ 14.5, 1.42, 19, - 25 ], [ 30.56, 1.05, 14, 15 ], [ 31.56, 1.05, 14, - 12 ] ],
			[ 6, [ 10.32, 1.5, 13, 13 ], [ 30.45, 1.98, 16, - 21 ] ],
			[ 7, [ 14.28, 2.58, 21, 28 ], [ 38.22, 1.53, 12, - 29 ] ],
			[ 8, [ 14.49, 1.34, 21, 25 ], [ 15.49, 1.34, 21, - 22 ], [ 31.36, 1.38, 12, - 15 ], [ 44.82, 0.98, 13, 15 ], [ 45.82, 0.98, 13, - 12 ], [ 58.86, 0.96, 9 ], [ 68, 0.93, 9 ], [ 78.97, 0.82, 12, 15 ], [ 79.97, 0.82, 12, - 12 ], [ 94.69, 1.61, 14, 24 ], [ 111.32, 2.37, 19, - 17 ], [ 129.1, 1.25, 16, 28 ], [ 130.1, 1.25, 16, - 25 ], [ 147.45, 1.28, 18, 15 ], [ 148.45, 1.28, 18, - 12 ] ],
			[ 9, [ 10.02, 1.42, 12, 14 ], [ 26.41, 1.66, 15 ], [ 45.86, 2.51, 21 ] ],
			[ 10, [ 11.04, 1.68, 14, 24 ], [ 26.48, 1.55, 15, - 29 ], [ 44.09, 2.02, 19, 15 ], [ 63.44, 2.4, 20, - 25 ] ],
			[ 11, [ 12.45, 1.96, 17 ] ],
			[ 12, [ 13.32, 1.46, 19, 20 ], [ 14.32, 1.46, 19, - 17 ], [ 34.75, 1.55, 20, 16 ], [ 35.75, 1.55, 20, - 13 ], [ 55.37, 0.98, 13, 30 ], [ 56.37, 0.98, 13, - 27 ] ],
			[ 13, [ 13.98, 2.12, 20, 28 ], [ 33.67, 1.58, 14, - 16 ], [ 51.73, 2.42, 21, 28 ], [ 70.02, 1.92, 15, - 16 ], [ 89.19, 2.18, 17, 25 ] ],
			[ 14, [ 8.43, 0.77, 9 ], [ 18.05, 0.87, 9 ], [ 27.8, 1, 9 ], [ 37.14, 0.97, 9 ], [ 46.32, 1, 9 ], [ 56.05, 0.76, 10 ] ],
			[ 15, [ 13.26, 2.28, 19, 25 ], [ 31.84, 1.52, 15 ] ],
			[ 16, [ 11.67, 1.66, 15, 27 ], [ 31.33, 2.14, 20, - 18 ] ],
			[ 17, [ 12.41, 1.99, 17 ], [ 36.96, 1.86, 16 ] ],
			[ 18, [ 14.12, 1.51, 20, 17 ], [ 15.12, 1.51, 20, - 14 ], [ 33.22, 1.16, 17, 27 ], [ 34.22, 1.16, 17, - 24 ], [ 52.89, 1.3, 20, 19 ], [ 53.89, 1.3, 20, - 16 ], [ 75.05, 0.98, 16, 29 ], [ 76.05, 0.98, 16, - 26 ] ],
			[ 19, [ 13.96, 2.09, 20, 19 ], [ 35.81, 2.05, 18, - 19 ] ],
			[ 20, [ 11.93, 1.85, 16 ] ],
			[ 21, [ 10.66, 1.03, 13, 22 ], [ 11.66, 1.03, 13, - 19 ], [ 31.84, 1.14, 16, 17 ], [ 32.84, 1.14, 16, - 14 ] ],
			[ 22, [ 10.17, 1.49, 12, 28 ], [ 29.85, 1.76, 14, - 19 ], [ 43.34, 1.47, 13, 18 ] ],
			[ 23, [ 12.62, 2.05, 17, 14 ], [ 37.61, 1.55, 13, - 30 ], [ 55.46, 2.26, 20 ], [ 71.71, 0.93, 9 ] ],
			[ 24, [ 13.66, 2.12, 19, 15 ], [ 31.24, 1.49, 14, - 29 ], [ 51.41, 1.57, 14, 25 ], [ 68.4, 1.54, 13, - 16 ], [ 89.54, 1.8, 16, 18 ] ],
			[ 25, [ 11.52, 0.98, 15, 27 ], [ 12.52, 0.98, 15, - 24 ], [ 29.18, 1.5, 20, 19 ], [ 30.18, 1.5, 20, - 16 ], [ 46.05, 0.85, 9 ], [ 60.93, 2.37, 20 ] ],
			[ 26, [ 39.5, 1.5, 16 ], [ 94, 1.6, 17, 18 ] ],
			[ 27, [ 10.13, 0.93, 12, 27 ], [ 11.13, 0.93, 12, - 24 ], [ 23.19, 0.95, 14, 16 ], [ 24.19, 0.95, 14, - 13 ] ],
			[ 28, [ 12.87, 1.99, 18, 20 ], [ 30.51, 1.92, 15, - 21 ], [ 48.88, 2.41, 21, 14 ], [ 67.02, 1.71, 13, - 29 ] ],
			[ 29, [ 11.44, 1.85, 15 ], [ 27.96, 2.15, 18, - 7 ], [ 46.77, 2.4, 19 ] ],
			[ 30, [ 12.4, 1.95, 17, 20 ], [ 32.28, 1.29, 12, - 17 ] ],
			[ 31, [ 12.78, 2.2, 18, 16 ] ],
			[ 32, [ 13.76, 1.28, 20, 20 ], [ 14.76, 1.28, 20, - 17 ], [ 38.51, 1.35, 21, 20 ], [ 39.51, 1.35, 21, - 17 ] ],
			[ 33, [ 13.58, 2.37, 19, 16 ], [ 34.15, 2.19, 18, - 23 ], [ 53.75, 2.13, 19, 25 ] ],
			[ 34, [ 11.6, 1.88, 15 ] ],
			[ 35, [ 10.59, 1.67, 13, 24 ], [ 30.05, 1.13, 18, 24 ], [ 31.05, 1.13, 18, - 21 ], [ 45.93, 0.87, 12, 22 ], [ 46.93, 0.87, 12, - 19 ], [ 69.71, 2.42, 20, - 23 ], [ 90.77, 2.1, 19 ], [ 111.67, 1.37, 19, 17 ], [ 112.67, 1.37, 19, - 14 ], [ 131.52, 1.9, 17 ], [ 154.72, 0.96, 12, 24 ], [ 155.72, 0.96, 12, - 21 ], [ 170.34, 1.88, 16 ], [ 187.48, 1.44, 12, - 26 ], [ 199.86, 0.88, 10 ], [ 211.76, 0.83, 13, 27 ], [ 212.76, 0.83, 13, - 24 ] ],
			[ 36, [ 11.32, 1, 15, 28 ], [ 12.32, 1, 15, - 25 ], [ 28.63, 0.9, 13, 17 ], [ 29.63, 0.9, 13, - 14 ], [ 48.17, 1.07, 16, 27 ], [ 49.17, 1.07, 16, - 24 ] ],
			[ 37, [ 8.43, 0.66, 9 ], [ 17.68, 0.83, 9 ], [ 27.31, 0.95, 10 ], [ 36.96, 0.99, 9 ], [ 45.86, 0.75, 8 ], [ 54.5, 0.84, 8 ], [ 63.92, 0.97, 10 ], [ 73.29, 0.88, 8 ], [ 82.15, 1, 9 ] ],
			[ 38, [ 14.05, 2.5, 20, 21 ], [ 40.51, 2.21, 18, - 21 ] ],
			[ 39, [ 13.62, 2.24, 19 ], [ 33.34, 2.29, 20 ], [ 58.78, 2.43, 20, 21 ], [ 80.39, 2.21, 17, - 15 ], [ 100.91, 2.53, 19, 17 ] ],
			[ 40, [ 12.99, 2.1, 18, 27 ], [ 34.29, 2.04, 20, - 17 ], [ 56.13, 2.54, 21, 32 ], [ 80.21, 1.79, 14, - 17 ], [ 101.55, 1.28, 12, 27 ] ],
		],
		knobs: [
			[ 0, [ 88.1, - 0.8 ], [ 105.3, - 3.6 ], [ 123.2, - 0.6 ], [ 149.9, - 1.3 ] ], [ 1, [ 55.8, 2 ] ], [ 2, [ 35.2, 0.5 ], [ 41.1, - 3.5 ] ], [ 3, [ 33, - 3.1 ], [ 38.7, - 0.5, 0.8 ], [ 37.7, - 3.6 ] ],
			[ 4, [ 22.7, - 2.1 ], [ 58.3, 1.6 ] ], [ 5, [ 24, 1.1 ] ], [ 6, [ 38.2, 3.6 ] ], [ 7, [ 28, 1.8 ] ],
			[ 8, [ 15.3, 3.7 ], [ 61.7, 3.3 ], [ 101.3, - 2.7 ], [ 159.1, - 0.7 ] ], [ 9, [ 32.2, 2.1 ], [ 52.2, 2.9 ], [ 56.1, 0.1, 0.8 ] ], [ 10, [ 34.4, - 3 ], [ 38.8, - 0.2, 0.8 ], [ 43.9, - 2.3 ], [ 49.6, 0.3, 0.8 ] ], [ 11, [ 17, - 2.2 ] ],
			[ 12, [ 14.2, 1.6 ], [ 19.8, - 1.4, 0.8 ], [ 64.8, - 2.8 ] ], [ 13, [ 34, 2.8 ], [ 38.2, - 0.2, 0.8 ], [ 80.9, - 3.1 ], [ 100.4, - 2.5 ], [ 103.9, 0.3, 0.8 ] ], [ 14, [ 29.2, - 2 ], [ 35, 0.3, 0.8 ], [ 49.5, 1 ] ], [ 15, [ 36.6, 0.8 ] ],
			[ 16, [ 44.4, - 2.5 ] ], [ 17, [ 38.7, 1 ], [ 43.8, - 1.5, 0.8 ] ], [ 18, [ 25.5, 3.1 ], [ 29.9, 0.3, 0.8 ], [ 63.5, 0.8 ] ], [ 19, [ 26.9, 3.4 ], [ 31.7, 1.1, 0.8 ] ],
			[ 20, [ 15.6, - 0.8 ], [ 20.7, 2.1, 0.8 ] ], [ 21, [ 21.7, - 2.1 ], [ 25.7, 0.8, 0.8 ] ], [ 22, [ 16.9, - 1.2 ], [ 20.3, 1.9, 0.8 ] ], [ 23, [ 30.6, 3.4 ], [ 59.9, 2.1 ], [ 63.6, - 0.1, 0.8 ] ],
			[ 24, [ 14, - 3.1 ], [ 76.1, 1.3 ] ], [ 25, [ 19.9, - 2.6 ], [ 24.6, 0.5, 0.8 ], [ 66.7, 2.5 ] ], [ 26, [ 9.9, - 2.3 ] ], [ 27, [ 42.6, - 2.6 ] ],
			[ 28, [ 22.4, - 0.6 ], [ 77, - 0.8 ], [ 80.3, 2, 0.8 ] ], [ 29, [ 16.6, - 2.1 ], [ 49.1, 2.1 ] ], [ 30, [ 51.3, - 1 ], [ 55.3, 2, 0.8 ] ], [ 31, [ 21.9, 3.7 ] ],
			[ 32, [ 50.8, - 3.2 ] ], [ 33, [ 25.4, - 3.1 ], [ 44.4, 3.2 ] ], [ 34, [ 14.4, 2.3 ], [ 18.9, - 0.5, 0.8 ] ], [ 35, [ 20.9, - 2.4 ], [ 25.1, 0.8, 0.8 ], [ 56.4, - 0.5 ], [ 95.2, - 1.1 ], [ 173.9, - 1.3 ], [ 201.3, 2.9 ], [ 205.7, 0.2, 0.8 ] ],
			[ 36, [ 38.4, - 0.9 ], [ 39.2, 2.2 ], [ 42.8, - 1, 0.8 ] ], [ 37, [ 30, 3.3 ], [ 84.4, 1.1 ] ], [ 38, [ 31.1, 2.2 ], [ 49.8, - 1 ] ], [ 39, [ 18, - 3.3 ], [ 43.1, 2.8 ], [ 46.9, 0.1, 0.8 ], [ 111.8, - 0.5 ], [ 115.8, 2.6, 0.8 ] ],
			[ 40, [ 23, 1.6 ], [ 26.3, - 1.4, 0.8 ], [ 67.1, 1.9 ], [ 87.6, - 3.1 ], [ 92, - 0.3, 0.8 ] ],
		],
		drifts: [ { leg: 3, at: 0.5, length: 56, sand: 0.3 }, { leg: 8, at: 0.5, length: 110, sand: 0.3 }, { leg: 13, at: 0.5, length: 93, sand: 0.3 }, { leg: 23, at: 0.5, length: 59, sand: 0.3 }, { leg: 28, at: 0.5, length: 70, sand: 0.3 }, { leg: 35, at: 0.5, length: 110, sand: 0.3 }, { leg: 37, at: 0.5, length: 74, sand: 0.3 }, { leg: 39, at: 0.5, length: 91, sand: 0.3 } ],
		water: [ { path: [ [ - 117, 8, 18 ], [ - 107, 43, 42 ], [ - 97, 78, 18 ] ], drag: 0.25, palms: 26 } ],
	},
	gruenehoelle: {
		name: 'Green Hell',
		text: 'The Nordschleife with forks: the long way round has coins and power-ups',
		nature: true,
		forest: true,
		laps: 1,
		medals: [ 220, 236, 262 ],
		width: 10,
		altitude: [ 340, 629 ],
		start: { leg: 227, at: 0.35 },
		traps: [ { leg: 228, at: 0.2 } ],
		corners: [
			[ 190.3, - 296.8, 8.7, 74.9 ],
			[ 195.8, - 294.3, 8.4, 75 ],   // Sabine-Schmitz-Kurve
			[ 204.3, - 296.4, 8.4, 75 ],   // Hatzenbogen
			[ 208.1, - 301, 13.2, 74.8 ],
			[ 211.8, - 315.5, 27.6, 73.5 ],
			[ 216.6, - 323, 27.5, 72.4 ],
			[ 225.8, - 330.7, 35.7, 70.5 ],
			[ 236.9, - 335.1, 13.1, 68.6 ],
			[ 242.9, - 334.8, 16, 67.7 ],
			[ 248.4, - 332.4, 18.8, 67.1 ],
			[ 266.5, - 316.8, 34.1, 65.2 ],   // Hatzenbach
			[ 277.6, - 312.4, 29.2, 64.7 ],
			[ 289.5, - 312.5, 36.9, 64.3 ],
			[ 309.4, - 319, 11.9, 64.3 ],
			[ 315.3, - 318.1, 9, 64.3 ],
			[ 321.7, - 311.9, 22.3, 64.3 ],
			[ 329, - 295.5, 60, 64.2 ],
			[ 339.6, - 281, 18.4, 64.2 ],
			[ 347.4, - 276.8, 21.6, 64 ],   // Hocheichen
			[ 362.3, - 275.3, 15, 63.5 ],
			[ 367.6, - 272.6, 12.9, 63 ],
			[ 371.3, - 267.9, 21.5, 62.6 ],
			[ 377, - 254, 18.6, 61.1 ],
			[ 380.9, - 249.5, 22.8, 60.5 ],
			[ 388.2, - 244.2, 60, 59.6 ],
			[ 417.1, - 228.3, 60, 57.8 ],   // Quiddelbacher Höhe
			[ 428.8, - 219, 60, 57.9 ],
			[ 446.3, - 198.4, 60, 59.9 ],
			[ 463.2, - 181.4, 37.9, 62.7 ],   // Flugplatz
			[ 468.7, - 170.9, 21.2, 63.6 ],
			[ 469.5, - 162, 27, 63.9 ],
			[ 467.4, - 153.2, 28.8, 64.1 ],
			[ 455.3, - 132.6, 60, 65.2 ],
			[ 450.3, - 118.5, 60, 66.2 ],
			[ 448, - 103.6, 60, 66.5 ],
			[ 448.1, - 88.6, 60, 65.5 ],
			[ 450.2, - 70.8, 60, 63.1 ],   // Schwedenkreuz
			[ 453.6, - 56.2, 60, 61 ],
			[ 471.2, - 18.1, 60, 58 ],
			[ 481.1, 13.4, 59.3, 56.5 ],
			[ 488.9, 26.1, 28.9, 55.3 ],
			[ 498.5, 33.1, 37.4, 54.3 ],
			[ 509.9, 37, 60, 53.2 ],   // Aremberg
			[ 530.5, 40.8, 35.7, 50.8 ],
			[ 538.7, 44.5, 13.8, 49.6 ],
			[ 543.3, 51.9, 8.3, 48.5 ],
			[ 542.7, 57.8, 10.6, 47.7 ],
			[ 539.2, 62.6, 13.8, 47 ],
			[ 534.1, 65.7, 17.8, 46.2 ],
			[ 501.9, 72.8, 60, 42.7 ],   // Fuchsröhre
			[ 485.6, 80.2, 60, 42.2 ],
			[ 466.7, 95.1, 60, 42 ],
			[ 445.2, 116, 60, 41.6 ],
			[ 424.4, 133.1, 47.4, 39.7 ],
			[ 417.2, 142.7, 46.1, 39.1 ],
			[ 411.4, 156.5, 44, 38.6 ],
			[ 409.7, 165.3, 58.9, 38.4 ],   // Adenauer Forst
			[ 408.4, 189.2, 58, 37.1 ],
			[ 402.3, 206.1, 60, 35.8 ],
			[ 398.3, 223.6, 23.6, 34.5 ],
			[ 395.6, 229, 18.2, 34.1 ],
			[ 389.3, 235.4, 47.1, 33.5 ],   // Metzgesfeld
			[ 369.7, 249.1, 60, 32.7 ],
			[ 333.8, 281, 60, 32.5 ],
			[ 325.3, 289.4, 50.1, 32.4 ],
			[ 320.1, 296.8, 34.7, 32.4 ],
			[ 316.9, 305.1, 29.9, 32.3 ],
			[ 316.1, 314.1, 30.9, 32.2 ],
			[ 318.4, 325.8, 27.9, 32.2 ],
			[ 322.7, 333.7, 16.4, 32 ],
			[ 327.2, 337.6, 17.6, 31.9 ],   // Kallenhard
			[ 332.7, 340, 16.9, 31.8 ],
			[ 353.6, 341.4, 60, 30.6 ],
			[ 365.2, 344.4, 23, 29.4 ],
			[ 372.4, 349.6, 13.3, 28.3 ],
			[ 375.3, 357.8, 8.4, 27.4 ],
			[ 373.4, 363.5, 11.7, 26.9 ],
			[ 369.2, 367.6, 14.8, 26.4 ],
			[ 349.9, 375.7, 45.8, 25 ],
			[ 340.4, 382.9, 21, 23.7 ],   // Spiegelkurve
			[ 335.9, 390.6, 28.6, 22.4 ],
			[ 331.2, 411.1, 56.7, 18.7 ],   // Dreifach-Rechts
			[ 327.9, 419.4, 29.1, 17.3 ],
			[ 322.4, 426.5, 17.2, 15.9 ],
			[ 317.4, 429.7, 14.9, 14.9 ],
			[ 308.6, 431.4, 17.5, 13.9 ],
			[ 297.2, 428, 26.6, 12.7 ],
			[ 289.9, 422.9, 60, 12 ],   // Wehrseifen
			[ 272.3, 406.5, 37.8, 10.1 ],
			[ 261.6, 401.4, 20.9, 9 ],
			[ 252.6, 401, 38.4, 8 ],
			[ 234.9, 404.2, 60, 5.6 ],   // Breidscheid
			[ 223, 404.9, 60, 3.8 ],
			[ 211.1, 403.5, 60, 2.3 ],
			[ 190.8, 398, 21.4, 0.5 ],
			[ 184.9, 398, 15, 0.2 ],
			[ 179.3, 400.2, 12.3, 0 ],
			[ 175.4, 404.6, 14.2, 0 ],   // Breidscheid
			[ 173.3, 410.2, 25.7, 0.1 ],
			[ 170.8, 431, 14.4, 1 ],   // Exmühle
			[ 167.9, 436.2, 18.9, 1.4 ],
			[ 163.6, 440.3, 19.6, 1.8 ],
			[ 155.5, 444.3, 45.6, 2.4 ],
			[ 146.9, 446.8, 60, 3 ],
			[ 105.4, 453.4, 60, 5.9 ],   // Lauda-Links
			[ 93.8, 456.4, 41.5, 6.7 ],
			[ 81, 464, 59.9, 7.2 ],
			[ 61.7, 482.8, 21.1, 7.4 ],
			[ 56.4, 485.7, 16.7, 7.6 ],   // Bergwerk
			[ 50.6, 486.6, 9.3, 7.9 ],
			[ 42.6, 483, 9.2, 8.6 ],
			[ 39.6, 477.9, 16, 9.2 ],
			[ 38.5, 472, 22.2, 9.8 ],
			[ 39.2, 463.1, 60, 10.9 ],
			[ 45.5, 430.7, 60, 13.7 ],   // Senkenlinks
			[ 46, 418.7, 60, 14.4 ],
			[ 44.6, 406.8, 44.4, 15.2 ],
			[ 39, 392.9, 43.6, 15.9 ],
			[ 29.4, 381.6, 45.6, 16.6 ],
			[ 19.6, 374.7, 60, 17.1 ],
			[ 8.9, 369.2, 60, 17.8 ],
			[ - 16.6, 360.6, 49.2, 19.7 ],
			[ - 28.6, 359.4, 60, 20.6 ],   // Kesselchen
			[ - 70.5, 360.3, 60, 25 ],
			[ - 91.4, 358.1, 60, 28 ],
			[ - 109, 354.3, 60, 31.2 ],
			[ - 120.2, 350, 51.5, 33.6 ],
			[ - 127.9, 345.3, 49.9, 35.4 ],
			[ - 148.3, 327.7, 60, 40.7 ],
			[ - 158.1, 320.8, 47, 42.9 ],   // Mutkurve
			[ - 169.3, 316.6, 27.1, 45.2 ],
			[ - 178.2, 316.1, 29, 46.5 ],
			[ - 186.9, 318.3, 32, 47.2 ],
			[ - 197.4, 324.1, 46.7, 47.5 ],
			[ - 223.5, 348.8, 60, 47.8 ],   // Klostertal
			[ - 233.1, 356, 42.6, 47.9 ],
			[ - 247.1, 361.4, 36.4, 48 ],
			[ - 258.9, 362.2, 11.4, 48.1 ],   // Steilstrecke
			[ - 264.3, 359.7, 10.6, 48.2 ],
			[ - 267.7, 354.9, 10.4, 48.5 ],
			[ - 268.3, 349.1, 13.1, 48.9 ],
			[ - 264.3, 337.8, 14, 50 ],
			[ - 266.4, 329.3, 8.1, 50.9 ],   // Karussell
			[ - 271.1, 325.8, 8.6, 51.7 ],
			[ - 279.8, 325.6, 24.2, 52.8 ],
			[ - 316.8, 338.2, 58.8, 60.6 ],
			[ - 324.8, 342.3, 48.1, 62.7 ],
			[ - 331.9, 347.7, 36.5, 64.9 ],
			[ - 337.6, 354.7, 29.1, 66.8 ],
			[ - 341, 363, 28.8, 68.6 ],
			[ - 341.8, 371.9, 54.2, 70.1 ],
			[ - 340.6, 389.9, 38.2, 71 ],
			[ - 343.4, 401.4, 14.3, 71.1 ],
			[ - 346.9, 406.3, 16.4, 71.2 ],
			[ - 351.8, 409.6, 15.3, 71.2 ],
			[ - 357.6, 411, 17.9, 71.2 ],
			[ - 363.5, 410.5, 19, 71.2 ],
			[ - 396.8, 397, 60, 70.6 ],   // Hedwigshöhe
			[ - 420.5, 378.7, 60, 68.7 ],   // Wippermann
			[ - 445.6, 368.7, 36.6, 66.6 ],
			[ - 452.9, 363.6, 25.1, 66 ],
			[ - 456.9, 359.1, 18.9, 65.6 ],   // Eschbach
			[ - 460.6, 351, 18.6, 64.9 ],
			[ - 460.4, 342.1, 20.9, 64.1 ],
			[ - 456.7, 334, 51.8, 63.1 ],
			[ - 446.7, 319.1, 19.8, 60.9 ],
			[ - 444.9, 313.4, 15.1, 60.2 ],
			[ - 445.3, 307.4, 11.9, 59.5 ],
			[ - 448.3, 302.4, 12.6, 58.8 ],
			[ - 453.2, 299, 14.3, 58.2 ],
			[ - 473.8, 295, 21.6, 56.2 ],   // Brünnchen
			[ - 479.1, 292.3, 18, 55.6 ],
			[ - 483.4, 288.1, 16.7, 55.1 ],
			[ - 487.3, 280.1, 34.8, 54.5 ],
			[ - 489.2, 271.3, 42.3, 54.2 ],
			[ - 489.2, 262.3, 18.7, 54.1 ],
			[ - 487.5, 256.6, 14.4, 54.2 ],
			[ - 483.7, 252, 10.2, 54.4 ],
			[ - 475.4, 249.1, 17.7, 54.7 ],
			[ - 466.5, 250.3, 37.9, 55.1 ],
			[ - 449.7, 256.6, 49.7, 55.6 ],   // Eiskurve
			[ - 440.9, 258.3, 15.4, 56 ],
			[ - 435, 257.2, 12.2, 56.2 ],
			[ - 427.9, 251.9, 23.3, 56.5 ],   // Pflanzgarten
			[ - 410.1, 224.1, 45.8, 56.1 ],
			[ - 406.4, 212.8, 30.9, 55.1 ],
			[ - 407, 200.8, 59.6, 54 ],
			[ - 414.8, 168.8, 24.5, 52.4 ],
			[ - 414.8, 162.8, 19.9, 52.5 ],
			[ - 413.2, 157.1, 15.3, 52.6 ],
			[ - 409.6, 152.3, 15.1, 52.8 ],
			[ - 404.5, 149.2, 13.9, 53 ],
			[ - 380.8, 145.8, 25.7, 53.7 ],
			[ - 375.2, 143.7, 22.9, 53.7 ],
			[ - 367.9, 138.5, 37.6, 53.5 ],   // Sprunghügel
			[ - 361.9, 131.8, 43.8, 53.2 ],
			[ - 357.4, 124.1, 44, 52.9 ],
			[ - 347.5, 95.8, 23.5, 51.3 ],   // Stefan-Bellof-S
			[ - 341.7, 89, 35.2, 50.9 ],
			[ - 334.4, 83.7, 60, 50.5 ],
			[ - 316.2, 73.2, 60, 50.1 ],
			[ - 290.1, 66.6, 60, 49.9 ],   // Schwalbenschwanz
			[ - 259.8, 53.7, 21.8, 50.8 ],
			[ - 250.9, 53.5, 14.2, 51.2 ],
			[ - 245.4, 55.7, 17.6, 51.5 ],
			[ - 240.8, 59.6, 25, 51.8 ],
			[ - 228.4, 76.4, 16.3, 52.5 ],
			[ - 220.3, 80.1, 10.9, 52.7 ],
			[ - 214.3, 79.5, 18.6, 52.9 ],
			[ - 208.8, 77.2, 35.3, 53 ],   // Mini-Karussell
			[ - 188.5, 64.4, 53.7, 53.9 ],
			[ - 181.8, 58.5, 16.1, 54.4 ],
			[ - 178.9, 50.2, 9.2, 54.7 ],
			[ - 180.4, 44.5, 14.4, 54.9 ],
			[ - 184, 39.7, 19.1, 55.1 ],
			[ - 191.3, 34.5, 26.8, 55.2 ],
			[ - 208.4, 29.2, 60, 55.3 ],   // Galgenkopf
			[ - 241.3, 26.8, 18.6, 56.2 ],
			[ - 246.9, 24.6, 19.3, 56.6 ],
			[ - 251.5, 20.8, 14.9, 57 ],
			[ - 258.9, 7.9, 50.1, 57.7 ],
			[ - 262.4, - 6.7, 31.2, 58 ],
			[ - 260.8, - 18.5, 22.6, 57.8 ],
			[ - 253.9, - 28.1, 20.5, 57.5 ],
			[ - 246.2, - 32.7, 41.9, 57.3 ],
			[ - 220.6, - 41.4, 60, 56.7 ],
			[ - 204.6, - 49.5, 60, 55.9 ],   // Döttinger Höhe
			[ - 99.2, - 112.9, 60, 54.4 ],
			[ 28, - 192.6, 60, 64.6 ],   // Antoniusbuche
			[ 67.1, - 214.8, 31.7, 66 ],
			[ 73.4, - 221.2, 52.7, 65.9 ],
			[ 87.3, - 240.7, 60, 65.9 ],   // Tiergarten
			[ 104.5, - 261.5, 60, 66 ],
			[ 113.8, - 283.6, 54.1, 67.3 ],   // Hohenrain
			[ 128.3, - 298.7, 29, 69.3 ],
			[ 131.5, - 303.7, 28.2, 69.8 ],
			[ 135.7, - 314.9, 10.7, 70.6 ],
			[ 140.3, - 318.7, 11.5, 71 ],
			[ 152, - 321, 31.6, 71.9 ],
			[ 170, - 331, 15, 73.2 ],   // T13
		],
		features: [],
		branches: [
			{
				name: 'Grand Prix loop', other: 'Hatzenbach', from: { s: 3400 }, to: { s: 205 }, width: 11,
				corners: [
					[ 60, - 302, 22, 69 ],
					[ 74, - 376, 16, 70 ],
					[ 140, - 420, 14, 69 ],
					[ 186, - 392, 14, 68 ],
					[ 214, - 440, 14, 67 ],
					[ 262, - 408, 14, 66 ],
					[ 276, - 450, 14, 64 ],
					[ 326, - 434, 15, 63 ],
					[ 334, - 380, 18, 63 ],
				],
			},
			{
				name: 'Forest trail', other: 'Fuchsröhre', from: { s: 745 }, to: { s: 1010 }, width: 9, sand: 0.15,
				corners: [
					[ 478, 150, 17, 42 ],
					[ 448, 192, 15, 39 ],
					[ 482, 234, 15, 41 ],
					[ 434, 262, 15, 37 ],
					[ 428, 304, 14, 35 ],
					[ 385, 292, 15, 33 ],
				],
				features: [
					{ type: 'hill', leg: 3, at: 0.5, height: 1, length: 12 },
					{ type: 'hill', leg: 5, at: 0.5, height: 1.1, length: 13 },
				],
			},
			{
				name: 'Steilstrecke', other: 'Karussell', short: true, from: { s: 1905 }, to: { s: 2160 }, width: 9,   // the historic steep climb, bypasses the Karussell
				corners: [
					[ - 248, 386, 30, 54 ],
					[ - 298, 409, 40, 64 ],
				],
			},
		],
		places: [ [ 1, 'Sabine-Schmitz-Kurve' ], [ 2, 'Hatzenbogen' ], [ 10, 'Hatzenbach' ], [ 18, 'Hocheichen' ], [ 25, 'Quiddelbacher Höhe' ], [ 28, 'Flugplatz' ], [ 36, 'Schwedenkreuz' ], [ 42, 'Aremberg' ], [ 49, 'Fuchsröhre' ], [ 56, 'Adenauer Forst' ], [ 61, 'Metzgesfeld' ], [ 70, 'Kallenhard' ], [ 79, 'Spiegelkurve' ], [ 81, 'Dreifach-Rechts' ], [ 87, 'Wehrseifen' ], [ 91, 'Breidscheid' ], [ 99, 'Exmühle' ], [ 104, 'Lauda-Links' ], [ 108, 'Bergwerk' ], [ 114, 'Senkenlinks' ], [ 122, 'Kesselchen' ], [ 129, 'Mutkurve' ], [ 134, 'Klostertal' ], [ 142, 'Karussell' ], [ 148, 'Hohe Acht' ], [ 157, 'Hedwigshöhe' ], [ 158, 'Wippermann' ], [ 161, 'Eschbach' ], [ 170, 'Brünnchen' ], [ 180, 'Eiskurve' ], [ 183, 'Pflanzgarten' ], [ 194, 'Sprunghügel' ], [ 197, 'Stefan-Bellof-S' ], [ 201, 'Schwalbenschwanz' ], [ 209, 'Mini-Karussell' ], [ 216, 'Galgenkopf' ], [ 226, 'Döttinger Höhe' ], [ 228, 'Antoniusbuche' ], [ 231, 'Tiergarten' ], [ 233, 'Hohenrain' ], [ 239, 'T13' ] ],
		castle: [ 150, - 212 ],
		loot: [
			{ branch: 0, at: 0.16, kind: 'coin', count: 6, swing: 1.6 },
			{ branch: 0, at: 0.27, kind: 'magnet' },
			{ branch: 0, at: 0.36, kind: 'coin', count: 7, swing: 2.4 },
			{ branch: 0, at: 0.52, kind: 'coin', count: 7, swing: 2.4 },
			{ branch: 0, at: 0.62, kind: 'nitro' },
			{ branch: 0, at: 0.73, kind: 'coin', count: 7, swing: 2.4 },
			{ branch: 0, at: 0.86, kind: 'rocket' },
			{ branch: 1, at: 0.17, kind: 'coin', count: 6, swing: 1.6 },
			{ branch: 1, at: 0.32, kind: 'coin', count: 6, swing: 1.6 },
			{ branch: 1, at: 0.45, kind: 'nitro' },
			{ branch: 1, at: 0.6, kind: 'coin', count: 6, swing: 1.6 },
			{ branch: 1, at: 0.76, kind: 'coin', count: 6, swing: 1.6 },
			{ branch: 1, at: 0.88, kind: 'rocket' },
			{ s: 2004, kind: 'coin', count: 6, side: 1 },      // the Karussell itself
			{ s: 2050, kind: 'coin', count: 7, swing: 2 },
			{ s: 2084, kind: 'rocket' },
			{ s: 2112, kind: 'coin', count: 6, swing: 1.6 },
		],
		mountain: { height: 75, follow: [ 130, 250 ], tilt: 0.28 },
	},
	gymkhana: {
		name: 'Gymkhana Diavola',
		text: 'No laps, just showing off: drifts, donuts, jumps and fancy parking all over an abandoned airport. Be back in the garage when the time is up. Psst, there is a secret',
		spice: true,
		rev: 3,
		stunt: {
			time: 150,
			home: { x: 168, z: 48, yaw: - Math.PI / 2 },
			bays: [
				{ x: - 30, z: - 32, yaw: 0 }, { x: - 27, z: - 32, yaw: 0 }, { x: - 24, z: - 32, yaw: 0 },   // terminal
				{ x: 22, z: 252, yaw: Math.PI }, { x: 25, z: 252, yaw: Math.PI }, { x: 104, z: 262, yaw: Math.PI / 2 },
				{ x: - 168, z: 96, yaw: Math.PI / 2 }, { x: - 168, z: 60, yaw: 0 }, { x: 172, z: 128, yaw: - Math.PI / 2 },
			],
			kickers: [ { x: - 20, z: 32, yaw: - Math.PI / 2, width: 7, length: 12, height: 2 }, { x: 30, z: 45, yaw: Math.PI / 2, width: 7, length: 12, height: 2 } ],   // on the runway, one each way
			pitch: { x: - 236, z: 312, length: 56, width: 36, yard: [ - 271, - 201, 272, 336 ], gate: { x: - 236, z: 272, width: 10 } },   // football behind the fence, the gate is part of it. See soccer.js
			rings: [ { x: 92, z: 101, inner: 5, outer: 17 } ],   // the tower; those around the axles of the lorries are added
		},
		airfield: { fence: [ - 262, 196, - 76, 272 ], props: [
			{ kind: 'plane', x: - 72, z: 104, yaw: 0.6 }, { kind: 'plane', x: - 4, z: 122, yaw: - 0.5 }, { kind: 'plane', x: - 196, z: 228, yaw: 2.2 },
			{ kind: 'tower', x: 92, z: 101, yaw: 0 }, { kind: 'terminal', x: - 10, z: - 46, yaw: 0 }, { kind: 'shed', x: 168, z: 96, yaw: - Math.PI / 2 }, { kind: 'garage', x: 168, z: 48, yaw: - Math.PI / 2 },
			{ kind: 'crates', x: 66, z: - 44, yaw: 0.2 }, { kind: 'crates', x: - 96, z: - 48, yaw: - 0.3 }, { kind: 'crates', x: 58, z: 250, yaw: 0.1 }, { kind: 'stairs', x: - 48, z: 84, yaw: 0.6 },
		] },
		medals: [ 300000, 140000, 50000 ],   // points
		width: 13,
		start: { leg: 0, at: 0.4 },
		traps: [ { leg: 0, at: 0.88 }, { leg: 4, at: 0.8 }, { leg: 7, at: 0.72 } ],
		corners: [
			[ 120, 0, 15 ],
			[ 120, 70, 15 ],
			[ 40, 70, 14 ],
			[ 40, 128, 15 ],
			[ 135, 138, 15 ],
			[ 130, 210, 18 ],
			[ - 25, 210, 20 ],
			[ - 130, 146, 18 ],
			[ - 130, 0, 16 ],
		],
		features: [ { type: 'ramp', leg: 0, at: 0.72, height: 1.5, length: 11 } ],   // over the pizza boxes
		arenas: [ { leg: 6, at: 0.5, width: 44, length: 74, rock: 3, outer: 18, icing: 'red' } ],
		limbo: [ { leg: 2, at: 0.55, cargo: 'chilli' }, { leg: 4, at: 0.34, cargo: 'steak' }, { leg: 5, at: 0.52, cargo: 'pizza' }, { leg: 0, at: 0.57, cargo: 'sauce' } ],
		gates: [ { from: { leg: 8, at: 0.22 }, to: { leg: 8, at: 0.8 }, count: 6, swing: 2.6, width: 6 } ],
		branches: [ {
			name: 'The Secret Salami', other: '', secret: true, from: { leg: 7, at: 0.24 }, to: { leg: 0, at: 0.31 }, width: 9,
			corners: [ [ - 176, 163, 30 ], [ - 206, 120, 28 ], [ - 206, 20, 28 ], [ - 166, - 30, 28 ] ],
		} ],
		loot: [
			{ branch: 0, at: 0.36, kind: 'coin', count: 10, spacing: 4, swing: 2 },
			{ branch: 0, at: 0.52, kind: 'magnet' },
			{ branch: 0, at: 0.62, kind: 'coin', count: 14, spacing: 3.5, swing: 2.4 },
			{ branch: 0, at: 0.8, kind: 'rocket' },
		],
	},
	brausewirbel: {
		name: 'Fizzy Twister',
		text: 'Test lab for sherbet strips: they shove, they pay in coins, and one of them leads up a spiral without rails. Rumour has it that nitro takes you even further',
		medals: [ 48, 53, 61 ],
		width: 12,
		start: { leg: 0, at: 0.696 },
		traps: [ { leg: 1, at: 0.8 } ],
		corners: [
			[ 215, 0, 20 ],
			[ 215, 130, 20 ],
			[ - 230, 130, 20 ],
			[ - 230, 0, 20 ],
		],
		widths: [
			{ leg: 0, at: 0.849, width: 26, length: 118, ease: 22 },    // room for the jump beside the road
			{ leg: 2, at: 0.407, width: 94, length: 176, ease: 34 },   // the squares below the spirals
			{ leg: 0, at: 0.2025, width: 98, length: 160, ease: 34 },
		],
		features: [ { type: 'ramp', leg: 3, at: 0.62, height: 1.6, length: 12 } ],
		decks: [
			{ name: 'Take-Off', secret: true, width: 5, corners: [ [ 92, - 9, 0 ], [ 124, - 9, 0 ] ], features: [ { type: 'ramp', leg: 1, at: 0.999, height: 3.6, length: 18 } ] },
			{ name: 'Cloud Nine', secret: true, width: 9, rails: 0, corners: [ [ 164, - 9, 0, 4.6 ], [ 255, - 9, 22, 6 ], [ 255, 130, 22, 6 ], [ 172, 130, 0, 5 ] ] },
			{ name: 'Sherbet Spiral', width: 7, rails: 11, corners: [
				[ 98, 137, 0, 0 ], [ 66, 157, 42, 0 ],
				[ 3, 157, 27, 4.4 ], [ 3, 103, 27, 6.4 ], [ 57, 103, 27, 8.4 ], [ 57, 157, 27, 10.4 ],     // 8 m per level
				[ 3, 157, 27, 12.4 ], [ 3, 103, 27, 14.4 ], [ 57, 103, 27, 16.4 ], [ 57, 157, 27, 18.4 ],
				[ 3, 157, 27, 19.6 ], [ 3, 0, 20, 6 ], [ 44, 0, 0, 4.6 ],
			] },
			{ name: 'Wall of Wobble', width: 9, bank: { most: 1.2, from: 62, to: 470, ease: 42 }, corners: [
				[ - 198, - 7, 0, 0 ], [ - 164, - 28, 42, 0 ],
				[ - 100, - 28, 28, 7.5 ], [ - 100, 28, 28, 10 ], [ - 156, 28, 28, 12.5 ], [ - 156, - 28, 28, 15 ],     // 10 m per level, leaning inwards
				[ - 100, - 28, 28, 17.5 ], [ - 100, 28, 28, 20.5 ], [ - 156, 28, 28, 24 ], [ - 156, - 28, 28, 27.5 ],
				[ - 82, - 28, 40, 25.5 ], [ - 50, 0, 40, 14 ], [ - 14, 0, 0, 5 ],
			] },
		],
		pads: [
			{ leg: 1, at: 0.4, count: 3, spacing: 16, swing: 2.4 },
			{ leg: 2, at: 0.099 },
			{ leg: 3, at: 0.32 },
			{ deck: 0, leg: 1, at: 0.24, width: 4.2, length: 9, hot: 41, coins: 3 },
			{ deck: 1, leg: 2, at: 0.3, count: 3, spacing: 26, swing: 1.4, coins: 3 },
			{ deck: 2, s: 56, width: 4, pace: 18 },                                                               // up the wedge
			{ deck: 2, s: 278, count: 13, spacing: 27, swing: 0.8, width: 2.8, length: 5, pace: 17, hot: 24 },    // round and round: nitro is too much of a good thing
			{ deck: 2, s: 500, count: 2, spacing: 44, pace: 30 },
			{ deck: 2, s: 604, coins: 3 },
			{ deck: 3, s: 58, width: 4.5, pace: 17, hot: 22 },
			{ deck: 3, s: 259, count: 9, spacing: 27, side: - 1.3, swing: 0.9, length: 7, pace: 25, hot: 32 },   // high up on the wall, where only speed keeps a car
		],
		loot: [
			{ deck: 1, at: 0.42, kind: 'rocket' },
			{ deck: 1, at: 0.7, kind: 'coin', count: 14, spacing: 4, swing: 2.4 },
			{ deck: 2, at: 0.745, kind: 'nitro' },                       // for those who made it to the top
			{ deck: 2, at: 0.86, kind: 'coin', count: 10, spacing: 4 },
			{ deck: 3, at: 0.8, kind: 'rocket' },
			{ deck: 3, at: 0.9, kind: 'coin', count: 14, spacing: 4, swing: 2 },
		],
	},
	fahrschule: {
		name: 'License to Drift',
		text: 'The tutorial: everything you need, one lesson at a time',
		open: true, meadow: true,
		medals: [ 1, 2, 3 ],   // none, but the lists want some
		width: 10,
		rails: [],
		start: { leg: 1, at: 0.12 },
		finish: { leg: 17, at: 0.8 },
		traps: [ { leg: 11, at: 0.93 } ],
		corners: [
			[ - 160, 0, 0, 0 ],
			[ 0, 0, 34, 0 ],        // wide bends to get used to it
			[ 0, 72, 30, 0 ],
			[ 90, 72, 30, 0 ],
			[ 90, 0, 16, 0 ],       // tight, to brake for
			[ 320, 0, 25, 0 ],      // the hill
			[ 320, 110, 25, 0 ],
			[ 230, 110, 22, 0 ],    // S-bend
			[ 205, 140, 22, 0 ],
			[ 60, 140, 17, 0 ],     // hairpin, to drift
			[ 60, 182, 17, 0 ],
			[ 330, 182, 25, 0 ],    // nitro
			[ 330, 250, 25, 0 ],
			[ 240, 250, 22, 0 ],    // the same S-bend again
			[ 215, 280, 22, 0 ],
			[ - 60, 280, 25, 0 ],   // the jump
			[ - 60, 350, 25, 0 ],
			[ 240, 350, 0, 0 ],     // power-ups
		],
		features: [
			{ type: 'hill', leg: 5, at: 0.55, height: 9, length: 150 },
			{ type: 'ramp', leg: 15, at: 0.5, height: 2.1, length: 10 },
		],
		widths: [ { leg: 10, at: 0.5, width: 14, length: 80, ease: 20 } ],
		railed: [ { leg: 5, at: 0.55, length: 170 }, { leg: 15, at: 0.62, length: 110 } ],
		pads: [ { leg: 15, at: 0.36, width: 5, length: 8, coins: 0 } ],
		loot: [
			{ leg: 15, at: 0.56, kind: 'coin', count: 4, spacing: 4, lift: 2.6 },
			{ leg: 17, at: 0.2, kind: 'nitro', side: - 3 },
			{ leg: 17, at: 0.2, kind: 'magnet' },
			{ leg: 17, at: 0.2, kind: 'rocket', side: 3 },
			{ leg: 17, at: 0.5, kind: 'coin', count: 8, spacing: 6, swing: 4 },
		],
		// head and text: one line each. {gas}, {brake} and so on become the button in use. tones: words in colour
		school: {
			lessons: [
				{ id: 'basics', from: { leg: 1, at: 0.12 }, to: { leg: 5, at: 0.02 } },
				{ id: 'hill', from: { leg: 5, at: 0.02 }, to: { leg: 6, at: 0.2 } },
				{ id: 'bend', from: { leg: 6, at: 0.2 }, timed: { leg: 7, at: 0.75 }, to: { leg: 9, at: 0.04 } },
				{ id: 'drift', from: { leg: 9, at: 0.45 }, to: { leg: 11, at: 0.04 } },
				{ id: 'nitro', from: { leg: 11, at: 0.05 }, to: { leg: 11, at: 0.98 } },
				{ id: 'bend2', from: { leg: 12, at: 0.05 }, timed: { leg: 13, at: 0.75 }, to: { leg: 15, at: 0.02 } },
				{ id: 'jump', from: { leg: 15, at: 0.14 }, to: { leg: 15, at: 0.95 } },
				{ id: 'power', from: { leg: 17, at: 0.02 }, to: { leg: 17, at: 0.7 } },
			],
			signs: [
				{ leg: 1, at: 0.24, head: 'GAS: {gas}', text: 'Hold it down!' },
				{ leg: 1, at: 0.72, head: 'STEER: {steer}', text: 'Lost? {reset} puts you back' },
				{ leg: 3, at: 0.5, head: 'BRAKE: {brake}', text: 'Tight bend ahead' },
				{ leg: 5, at: 0.1, head: 'UPHILL: SLOWER', text: 'Bring a run-up' },
				{ leg: 5, at: 0.39, speed: 'up', head: 'UP: {up}', text: 'km/h' },
				{ leg: 5, at: 0.55, head: 'DOWNHILL: FASTER', text: 'Brakes still exist' },
				{ leg: 5, at: 0.84, speed: 'down', head: 'DOWN: {down}', text: 'km/h, up it was {up}' },
				{ leg: 6, at: 0.6, head: 'GRASS IS SLOW', text: 'Keep it short' },
				{ leg: 7, at: 0.5, head: '3 WAYS THROUGH', tones: [ [ 'Safe', 'lime' ], [ 'Smooth', 'yellow' ], [ 'Brave', 'red' ] ] },
				{ leg: 9, at: 0.22, result: 'bend' },
				{ leg: 9, at: 0.62, head: 'DRIFT!', text: 'Full lock, stay on {gas}' },
				{ leg: 10, at: 0.5, head: 'KEEP SLIDING', text: 'Drifts fill the tank' },
				{ leg: 11, at: 0.2, head: 'NITRO: {nitro}', text: 'It burns to the last drop' },
				{ leg: 11, at: 0.72, head: 'SMILE!', text: 'Speed camera ahead' },
				{ leg: 12, at: 0.5, head: 'GRASS IS SLOW', text: 'Nitro does not care' },
				{ leg: 13, at: 0.5, head: 'FULL TANK: {nitro}', text: 'Light it on the red line' },
				{ leg: 15, at: 0.07, result: 'bend2' },
				{ leg: 15, at: 0.22, head: 'JUMP!', text: 'Pink strip, then flat out' },
				{ leg: 17, at: 0.07, head: 'TAKE ONE', text: 'Drive through it' },
				{ leg: 17, at: 0.32, head: 'SET IT OFF: {power}', text: 'The top one goes first' },
				{ leg: 17, at: 0.56, head: 'LICENSE OFFICE', text: 'Straight ahead' },
				{ leg: 17, at: 0.73, head: 'ONCE MORE?', text: 'Press {menu} to start over' },
			],
		},
	},
	salto: {
		name: 'Upside Down',
		text: 'A test track: nearly round, very short, with two loops, a small one and a huge one. Bring speed, or wings',
		width: 11,
		start: { leg: 1, at: 0.94 },
		corners: [
			[ 0, 0, 58 ],
			[ 0, 216, 58 ],
			[ -118, 216, 58 ],
			[ -118, 0, 58 ],
		],
		features: [],
		// Up on the left, down on the right. The blocks keep the other lane shut
		loops: [ { leg: 1, at: 0.45, high: 13 }, { leg: 3, at: 0.4, high: 27 } ],
		widths: [ { leg: 1, at: 0.48, width: 15, length: 62, ease: 20 }, { leg: 3, at: 0.5, width: 15, length: 74, ease: 20 } ],
		chicanes: [ { leg: 1, at: 0.44, count: 1, spacing: 1, gap: 7.4 }, { leg: 3, at: 0.39, count: 1, spacing: 1, gap: 7.4 } ],
	},
	korkenzieher: {
		name: 'Ceiling Fan',
		text: 'A test track: straight on or turn off, into a corkscrew on one side and along the ceiling on the other. Speed gets you up there, only wings keep you there',
		width: 11,
		start: { leg: 1, at: 0.97 },
		corners: [
			[ 0, 0, 58 ],
			[ 0, 560, 58 ],
			[ -118, 560, 58 ],
			[ -118, 0, 58 ],
		],
		features: [],
		// See Coil in loops.js. The square around them has room for the course and the way up beside it
		loops: [{ leg: 1, at: 0.44, angle: 0.68, side: 5, roof: 18, bend: 1.5 }, { leg: 3, at: 0.36, angle: 0.44, side: 5, roof: 22 }],
		widths: [{ leg: 1, at: 0.49, width: 42, length: 270, ease: 45 }, { leg: 3, at: 0.52, width: 42, length: 260, ease: 45 }],
	},
	kringelschule: {
		name: 'Donut School',
		text: 'Three rocks, small, medium, huge, and all the time in the world to drive donuts around them. No clock, no highscores, just practice',
		rev: 2,   // 1 was driven in laps
		stunt: {},   // no time: practice
		width: 10,
		start: { leg: 0, at: 0.14 },
		corners: [
			[ 124, 0, 13 ],
			[ 62, 108, 13 ],
			[ 0, 0, 13 ],
		],
		features: [],
		arenas: [
			{ leg: 0, at: 0.66, width: 25, length: 44, rock: 1.5, outer: 10, icing: 'lime' },
			{ leg: 1, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 },
			{ leg: 2, at: 0.5, width: 47, length: 74, rock: 5.5, outer: 21, ease: 18, icing: 'blue' },
		],
	},
	knallbonbon: {
		name: 'Jawbreaker Alley',
		text: 'Made for fighting: five squeezes with room for just one car, a chicane, and plenty of oil and missiles',
		medals: [ 66, 71, 80 ],
		width: 13,
		start: { leg: 1, at: 0.13 },
		traps: [ { leg: 1, at: 0.86 } ],
		corners: [
			[ - 130, - 70, 20, 0 ],
			[ 130, - 70, 24, 0 ],     // the long straight: two squeezes with a bay between them
			[ 130, 14, 18, 1.5 ],
			[ 66, 14, 14, 3 ],
			[ 66, - 26, 12, 2 ],
			[ 10, - 26, 12, 1 ],
			[ 10, 58, 16, 0 ],        // third squeeze on the way up
			[ 76, 58, 13, 1 ],
			[ 76, 104, 18, 2.5 ],
			[ - 74, 104, 20, 1 ],     // chicane on the back straight
			[ - 74, 14, 15, 0 ],      // fourth
			[ - 130, 14, 16, 0 ],
		],
		features: [
			{ type: 'ramp', leg: 9, at: 0.13, height: 1.4, length: 10 },
			{ type: 'hill', leg: 5, at: 0.5, height: 0.9, length: 14 },
		],
		widths: [
			{ leg: 1, at: 0.42, width: SQUEEZE, length: 62, ease: 24 },
			{ leg: 1, at: 0.68, width: SQUEEZE, length: 56, ease: 24 },
			{ leg: 6, at: 0.5, width: SQUEEZE, length: 50, ease: 20 },
			{ leg: 10, at: 0.5, width: SQUEEZE, length: 58, ease: 22 },
			{ leg: 0, at: 0.5, width: SQUEEZE, length: 46, ease: 20 },
		],
		chicanes: [
			{ leg: 9, at: 0.62, count: 3, spacing: 24, gap: 6.4 },
		],
		loot: [
			{ leg: 1, at: 0.24, kind: 'iskandy', side: - 3.2 },     // three abreast before the first squeeze
			{ leg: 1, at: 0.24, kind: 'nitro' },
			{ leg: 1, at: 0.24, kind: 'oil', side: 3.2 },
			{ leg: 1, at: 0.55, kind: 'oil', side: - 2.2 },         // in the bay
			{ leg: 1, at: 0.55, kind: 'rocket', side: 2.2 },
			{ leg: 2, at: 0.5, kind: 'iskandy', side: - 2.4 },
			{ leg: 2, at: 0.5, kind: 'oil', side: 2.4 },
			{ leg: 5, at: 0.5, kind: 'coin', count: 5, swing: 2 },
			{ leg: 6, at: 0.5, kind: 'oil' },                       // in the squeeze, for whoever gets there first
			{ leg: 7, at: 0.5, kind: 'nitro', side: - 2.4 },
			{ leg: 7, at: 0.5, kind: 'iskandy', side: 2.4 },
			{ leg: 9, at: 0.33, kind: 'oil', side: - 3 },
			{ leg: 9, at: 0.33, kind: 'iskandy' },
			{ leg: 9, at: 0.33, kind: 'rocket', side: 3 },
			{ leg: 10, at: 0.5, kind: 'coin', count: 5 },
			{ leg: 11, at: 0.5, kind: 'iskandy', side: 2.4 },
			{ leg: 11, at: 0.5, kind: 'oil', side: - 2.4 },
		],
	},
	brauseseen: {
		name: 'Soda Springs',
		text: 'Two lakes and two rivers of blue raspberry soda, with fog in the hollows. Fly across, wade through, or sneak along the pier. And straight on, a jump that wants you facing backwards',
		rev: 2,   // 1 was flat, without the hollows
		medals: [ 56, 61, 69 ],
		width: 13,
		vale: { high: 3, flat: 12, ease: 45 }, mist: true,
		start: { leg: 1, at: 0.08 },
		traps: [ { leg: 1, at: 0.525 } ],     // right on the edge of the big jump
		corners: [
			[ - 170, - 90, 26, 0 ],
			[ 170, - 90, 30, 0 ],     // the big lake
			[ 170, 50, 30, 0 ],       // river with a ramp
			[ 70, 50, 20, 0 ],
			[ 70, 130, 24, 0 ],
			[ - 90, 130, 30, 0 ],     // the small lake
			[ - 90, 10, 22, 0 ],      // river behind a hill
			[ - 170, 10, 24, 0 ],
		],
		water: [
			{ path: [ [ 14, - 45, 26 ], [ 14.5, - 78, 17 ], [ 14.5, - 104, 17 ], [ 24, - 128, 44 ], [ 8, - 150, 60 ] ], deep: true, back: 90, flat: 30 },
			{ path: [ [ - 14, 190, 46 ], [ - 14, 162, 34 ], [ - 14, 146, 12 ], [ - 14, 114, 12 ], [ - 8, 90, 26 ] ], deep: true, pier: - 1, back: 45, flat: 30 },
			{ path: [ [ 198, - 3, 14 ], [ 190, - 2, 8 ], [ 150, - 2, 8 ], [ 105, - 14, 11 ], [ 60, - 34, 13 ], [ 14, - 45, 22 ] ] },
			{ path: [ [ - 8, 90, 26 ], [ - 40, 66, 11 ], [ - 70, 56, 7 ], [ - 112, 56, 7 ], [ - 160, 66, 12 ], [ - 215, 52, 36 ] ] },
			{ path: [ [ - 8, 90, 22 ], [ 12, 40, 9 ], [ 2, 0, 9 ], [ 14, - 45, 20 ] ] },   // joins the lakes
			{ path: [ [ 324, - 118, 64 ], [ 328, - 76, 74 ], [ 324, - 36, 60 ] ], deep: true, flat: 95 },   // waits for whoever does not turn round
		],
		branches: [
			{
				name: 'Flip Side', other: 'Riverside', from: { leg: 1, at: 0.956 }, to: { leg: 3, at: 0.56 }, width: 13,
				corners: [
					[ 270, - 90, 14, 0 ],      // out over the ramp and, once turned round, back beside it
					[ 270, - 62, 14, 0 ],
					[ 207, - 62, 13, 0 ],
					[ 207, - 30, 13, 0 ],
					[ 244, - 14, 13, 0 ],
					[ 212, 16, 13, 0 ],
					[ 240, 50, 14, 0 ],
				],
				features: [ { type: 'ramp', leg: 2, at: 0.62, height: 4.2, length: 18 } ],
				landing: { length: 76, left: 12, turn: 28, back: 95 },
			},
		],
		features: [
			{ type: 'ramp', leg: 1, at: 0.5282, height: 2.3, length: 14 },
			{ type: 'ramp', leg: 2, at: 0.6625, height: 1.6, length: 11 },
			{ type: 'ramp', leg: 5, at: 0.5094, height: 2, length: 13 },
			{ type: 'hill', leg: 6, at: 0.51, height: 1.5, length: 15 },
		],
		loot: [
			{ leg: 1, at: 0.24, kind: 'nitro', side: - 2.5 },
			{ leg: 1, at: 0.24, kind: 'rocket', side: 2.5 },
			{ leg: 1, at: 0.5585, kind: 'coin', count: 5, spacing: 3.4, side: - 1.5, lift: 2 },   // in the air above the lake
			{ leg: 2, at: 0.16, kind: 'nitro' },
			{ leg: 3, at: 0.5, kind: 'coin', count: 6, swing: 2.4 },
			{ leg: 5, at: 0.12, kind: 'magnet', side: - 2.5 },
			{ leg: 5, at: 0.12, kind: 'oil', side: 2.5 },
			{ leg: 5, at: 0.566, kind: 'coin', count: 4, spacing: 3, side: 1.5, lift: 2 },
			{ leg: 6, at: 0.15, kind: 'iskandy' },
			{ leg: 0, at: 0.5, kind: 'coin', count: 6, swing: 2.4 },
			{ branch: 0, at: 0.1, kind: 'nitro' },
			{ branch: 0, at: 0.215, kind: 'coin', count: 4, spacing: 3, lift: 3.2 },   // in the air behind the ramp
			{ branch: 0, at: 0.53, kind: 'coin', count: 5, swing: 2 },
			{ branch: 0, at: 0.62, kind: 'coin', count: 5, swing: 2 },
			{ branch: 0, at: 0.7, kind: 'rocket' },
			{ branch: 0, at: 0.82, kind: 'coin', count: 6, swing: 2.4 },
		],
	},
	karamellgewitter: {
		name: 'Toffee Thunder',
		text: 'A storm in the desert: three bridges, hairpins, one enormous sweeper, and oncoming traffic just across the rail',
		medals: [ 153, 166, 190 ],
		laps: 2,
		desert: true,
		rain: 'on',
		width: 11,
		start: { leg: 1, at: 0.24 },
		traps: [ { leg: 1, at: 0.8 }, { leg: 16, at: 0.6 } ],
		corners: [
			[ - 152, 0, 13, 0 ],
			[ 150, 0, 8, 0 ],          // the two straights and the hairpin between them
			[ 150, 16, 8, 0 ],
			[ - 172, 16, 18, 0 ],
			[ - 172, 104, 42, 1 ],
			[ - 100, 104, 9, 2 ],      // zigzag up to the first bridge
			[ - 118, 58, 9, 4 ],
			[ - 60, 82, 12, 6.6 ],
			[ - 60, - 74, 16, 1.5 ],   // over both straights, turn round, and back over them
			[ - 20, - 74, 16, 1.5 ],
			[ - 20, 62, 11, 5 ],
			[ 16, 62, 14, 3 ],          // slalom of tight ones
			[ 22, 112, 9, 2 ],
			[ 52, 56, 7, 1 ],
			[ 78, 128, 14, 0 ],
			[ 236, 128, 92, 0 ],       // the big sweeper, right round the hairpin
			[ 236, - 76, 92, 0 ],
			[ 32, - 76, 14, 0 ],       // loop with the third bridge
			[ 32, - 128, 14, 1.5 ],
			[ 84, - 128, 14, 4 ],
			[ 84, - 36, 9, 6.6 ],
			[ 8, - 36, 12, 3 ],
			[ 8, - 118, 24, 0 ],
			[ - 50, - 108, 45, 0 ],     // long S-bends home
			[ - 100, - 142, 40, 0 ],
			[ - 152, - 108, 24, 0 ],
		],
		heights: [ { leg: 8, at: 0.25, y: 7.4 }, { leg: 8, at: 0.62, y: 7.4 }, { leg: 10, at: 0.42, y: 7.4 }, { leg: 10, at: 0.82, y: 7.4 }, { leg: 20, at: 0.4, y: 7.3 }, { leg: 20, at: 0.8, y: 7.3 } ],
		bridge: [ { leg: 8, at: 0.45, length: 46 }, { leg: 10, at: 0.631, length: 46 }, { leg: 20, at: 0.555, length: 30 } ],
		widths: [ { s: 1305, width: 14.5, length: 210, ease: 22 } ],   // the tightest two: room for trailers to swing
		features: [
			{ type: 'ramp', leg: 1, at: 0.56, height: 1.5, length: 11 },
			{ type: 'hill', leg: 3, at: 0.28, height: 1.2, length: 16, count: 3, spacing: 18 },
			{ type: 'ramp', leg: 15, at: 0.5, height: 1.5, length: 11 },   // off into the sweeper
			{ type: 'hill', leg: 25, at: 0.5, height: 1, length: 14 },
		],
		loot: [
			{ leg: 1, at: 0.36, kind: 'coin', count: 7, swing: 2.6 },
			{ leg: 3, at: 0.08, kind: 'nitro' },
			{ leg: 3, at: 0.6, kind: 'coin', count: 7, swing: 2.6 },
			{ leg: 9, at: 0.5, kind: 'magnet' },
			{ leg: 13, at: 0.5, kind: 'coin', count: 5, swing: 1 },
			{ leg: 16, at: 0.5, kind: 'rocket' },
			{ s: 1560, kind: 'coin', count: 8, spacing: 6, swing: 3 },   // in the sweeper
			{ s: 1722, kind: 'coin', count: 8, spacing: 6, swing: 3 },
			{ leg: 20, at: 0.555, kind: 'nitro' },     // on top of the third bridge
			{ leg: 24, at: 0.4, kind: 'coin', count: 5, swing: 1.6 },
		],
	},
	// Hannover, Calenberger Neustadt, at its real size. No laps, but police and red lights
	butterkeks: {
		name: 'Butter Biscuit City',
		rev: 2,
		text: 'A real piece of Hannover at its real size, baked from butter biscuits: narrow streets, passages through houses, two rivers. No laps, no finish: ten seconds of head start, then see how long you can outrun more and more police. Get out of sight, but mind your tyre marks! Time only counts from 50 km/h on. Every metre is a point, red lights are worth many more, shaking off the police most of all: the more of them have seen you, the better. Ram them from behind or the side, but do not let them ram you too hard: they forgive it only once, unless you stop by at the drive-thru workshop for five seconds. Fight back with oil and missiles, hidden in the backyards and behind the houses! Use the head start for donuts in the middle of the roundabout, look for more hidden in the backyards, but after ten the neighbours call the police! Donuts right in front of the police count double for every patrol car watching. Ramps take you across the rivers, and whoever falls in is out. Or switch them off and just drive',
		city: { data: HANNOVER, start: { x: 201, z: - 85.5, yaw: - 1.087 }, jumps: [
			{ x: 151.7, z: - 184, yaw: 0.26, height: 2.6, length: 11, pace: 20 },      // Leine
			{ x: - 144.5, z: - 167.35, yaw: 1.57, height: 2.6, length: 11, pace: 20 },
			{ x: - 277.4, z: 140.2, yaw: - 1.12, pace: 30 },       // Ihme
			{ x: - 374.3, z: - 66.25, yaw: - 0.98, height: 4.5, pace: 32 },
			{ x: - 431.1, z: - 64.75, yaw: 1.91, height: 4.5, pace: 32 },
		], yards: [   // behind the houses, out of sight from the streets
			{ x: - 1, z: - 81, outer: 12 }, { x: 218, z: - 40, outer: 9 }, { x: - 162, z: 101, outer: 11.5 }, { x: 15, z: 256, outer: 11 },
			{ x: 208, z: 56, outer: 13 }, { x: - 52, z: - 4, outer: 13 }, { x: - 361, z: - 209, outer: 13 }, { x: - 113, z: - 238, outer: 8.3 },
			{ x: 75, z: - 12, outer: 13, open: true },   // in the middle of the roundabout, for the head start
		], shops: [ { x: - 87.6, z: - 97.1, yaw: 2.751, gate: - 1 } ],   // drive-thru, between the main street and the river
		lots: [ { x: 87.3, z: 151.57, yaw: - 1.637, count: 7 } ],   // at the car park of the Friederikenstift
		treats: [ [ - 421, 180 ], [ - 408, 131 ], [ - 364, 140 ], [ - 370, 172 ], [ - 318, 225 ], [ - 443, 54 ], [ - 463, 168 ] ],   // in the passages and yards of the Ihme-Zentrum
		// Houses that are not left to chance (houses.js), by the area their middle lies in
		places: [
			{ kind: 'old', look: 'stone', area: [ - 260, - 226, - 214, - 184 ], dome: [ - 245.7, - 185.9 ], sign: 'SAFFRON BAR' },   // after Safrans Bar
			{ kind: 'depot', area: [ - 346, - 262, - 238, - 154 ] },
			{ kind: 'power', area: [ - 640, - 478, - 150, 12 ] },
			{ kind: 'ihme', area: [ - 432, - 376, 176, 220 ], sign: 'sugarcity', colors: [ '#ffd45a', '#4a3040' ] },
			{ kind: 'ihme', area: [ - 506, - 334, 12, 222 ] }, { kind: 'ihme', area: [ - 360, - 270, 220, 260 ] },
		],
		order: { x: - 401.17, z: - 7.4, yaw: - 0.866, shades: [ - 383.2, 22.6 ] },   // on the Spinnereistraße, half way along, between the tram tracks
		rails: RAILS, trams: LINES },
		medals: [ 1, 1, 1 ],
		width: 8,
		start: { leg: 0, at: 0.5 },
		features: [],
		corners: [ [ 100, - 38, 24 ], [ 100, 12, 24 ], [ 50, 12, 24 ], [ 50, - 38, 24 ] ],
	},
};

const STEP = 1;
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

// Each branch has its own range of s, far away from the main course: number * FAR + metres
// Edges on tracks with forks, drawn in world.js and felt in rumble.js: kerbs from this curvature,
// their width, and the painted line elsewhere, in m from the edge
// Candy tracks keep their pink and white edges, also with forks
export const sugared = ( def ) => ! def.nature && ! def.spice && ! def.snow;
export const EDGE = { bend: 1 / 45, kerb: 0.9, line: [ 0.35, 0.6 ] };

export const FAR = 1e5;

export function buildTrack( def ) {

	const main = buildCourse( def );
	if ( def.city ) return roaming( main, def );
	const track = def.branches?.length ? withBranches( main, def ) : def.decks ? withDecks( main, buildCourse ) : main;
	track.loops = placeLoops(track, def.loops);
	track.pads = placePads( track );
	if ( def.school ) track.school = placeSchool( track );
	track.knobs = new Knobs( track, def.knobs );
	if ( def.knobs ) { const { ground } = track; track.ground = ( ...a ) => { const g = ground( ...a ); if ( g.road ) g.y += track.knobs.at( a[ 0 ], a[ 1 ], g.s ); return g; }; }
	if ( def.stunt ) track.stunt = { bays: [], home: ( ( { x, z, yaw } ) => ( { x, z, yaw } ) )( track.at( track.startS ) ), ...def.stunt, rings: [ ...def.stunt.rings || [], ...track.limbo.map( axles ), ...track.arenas.map( ( a ) => ( { x: a.x, z: a.z, inner: a.rock, outer: a.outer, arena: true } ) ) ] };
	track.solids = def.airfield ? obstacles( track ) : track.wedges || [];
	track.cartons = track.branches.filter( ( B ) => B.def.secret ).flatMap( ( B ) => cartons( track, B ) );
	return track;

}

// A city: no course at all, one drives wherever there is room. The corners only give it a place in the lists
function roaming( main, def ) {

	const city = new City( def.city );
	return { ...main, city, loops: [], pads: cityPads( city ), solids: [], cartons: [], ground: ( x, z ) => city.ground( x, z ), terrain: () => [ 0 ], hasWall: () => false, looseAt: () => 0 };

}

// The wall of pizza boxes that hides the salami: { x, y, z, yaw, w, h, l }. Loose bodies, see car.js
function cartons( track, B ) {

	const gate = track.at( B.base + B.mouth[ 0 ] + 7 ), h = track.halfAt( gate.s ), W = 1.55, cols = Math.ceil( h * 2 / W ), out = [];
	for ( let c = 0; c < cols; c ++ ) for ( let r = 0; r < 6; r ++ ) { const [ x, z ] = offset( gate, ( c - ( cols - 1 ) / 2 ) * W + ( r % 2 ) * 0.2 ); out.push( { x, y: gate.y + 0.38 + r * 0.77, z, yaw: gate.yaw, w: W * 0.97, h: 0.76, l: W * 0.9 } ); }
	return out;

}

// The rear axles of a parked lorry: a ring to drive around them
const axles = ( l, n ) => { const yaw = l.yaw + ( n % 2 ? 1 : - 1 ) * Math.PI / 2, d = - l.h - 2.8; return { x: l.x + Math.sin( yaw ) * d, z: l.z + Math.cos( yaw ) * d, inner: 1.9, outer: 12 }; };

// Where the hollow salami begins and ends
export const salami = ( B ) => [ B.base + B.mouth[ 0 ] + 34, B.base + B.len - B.mouth[ 1 ] - 34 ];

// What stands around on an airfield: boxes that stop a car, [ x, z, width, length ] seen from the middle
export const PROPS = {
	plane: [ [ 0, 0, 3.4, 27 ] ],       // the wings are high enough to drive under
	tower: [ [ 0, 0, 7, 7 ] ],
	terminal: [ [ 0, 0, 84, 15 ] ],
	shed: [ [ 0, 0, 26, 24 ] ],
	garage: [ [ - 12.6, 0, 0.8, 24 ], [ 12.6, 0, 0.8, 24 ], [ 0, - 12, 26, 0.8 ], [ - 10.6, 12, 4.8, 0.5 ], [ 10.6, 12, 4.8, 0.5 ] ],   // open in front
	crates: [ [ 0, 0, 7.6, 7 ] ],
	stairs: [ [ 0, 0, 2.6, 6.4 ] ],
};

// Everything solid on an airfield, as upright boxes { x, z, yaw, w, l, h }: fence, props, lorries, hangar,
// salami, and the small things beside the road
function obstacles( track ) {

	const { def } = track, { fence: [ x0, x1, z0, z1 ], props } = def.airfield, out = [];
	const put = ( p, yaw, x, z, w, l, h = 14 ) => out.push( { x: p.x - Math.cos( yaw ) * x + Math.sin( yaw ) * z, z: p.z + Math.sin( yaw ) * x + Math.cos( yaw ) * z, yaw, w, l, h } );
	const mid = { x: ( x0 + x1 ) / 2, z: ( z0 + z1 ) / 2 }, W = x1 - x0, D = z1 - z0;
	const slab = ( ax, bx, az, bz ) => put( { x: ( ax + bx ) / 2, z: ( az + bz ) / 2 }, 0, 0, 0, bx - ax, bz - az, 40 ), { pitch } = def.stunt || {};
	for ( const e of [ - 1, 1 ] ) { put( mid, 0, e * ( W / 2 + 1 ), 0, 2, D + 4, 40 ); if ( e < 0 || ! pitch ) put( mid, 0, 0, e * ( D / 2 + 1 ), W + 4, 2, 40 ); }
	if ( pitch ) {

		// A gap for the gate, the fence around the pitch, and the goals: sides and net
		const { gate, yard: [ a, b, , d ], x, z, length } = pitch, [ wide, , deep ] = SOCCER.goal;
		slab( Math.min( x0 - 2, a ), gate.x - gate.width / 2, z1, z1 + 0.6 ); slab( gate.x + gate.width / 2, x1 + 2, z1, z1 + 0.6 );
		slab( a - 2, a, z1, d + 2 ); slab( b, b + 2, z1, d + 2 ); slab( a - 2, b + 2, d, d + 2 );
		for ( const e of [ - 1, 1 ] ) {

			const line = x + e * length / 2, back = line + e * deep;
			for ( const k of [ - 1, 1 ] ) slab( Math.min( line, back ), Math.max( line, back ), z + k * ( wide / 2 + 0.15 ) - 0.15, z + k * ( wide / 2 + 0.15 ) + 0.15 );
			slab( Math.min( back, back + e * 0.3 ), Math.max( back, back + e * 0.3 ), z - wide / 2 - 0.3, z + wide / 2 + 0.3 );

		}

	}

	for ( const p of props ) for ( const [ x, z, w, l ] of PROPS[ p.kind ] ) put( p, p.yaw, x, z, w, l );
	// Lorries: wheels at one end, tractor at the other, see spice.js
	track.limbo.forEach( ( l, n ) => { const yaw = l.yaw + ( n % 2 ? 1 : - 1 ) * Math.PI / 2; put( l, yaw, 0, - l.h - 2.8, 2.7, 2.6 ); put( l, yaw, 0, l.h + 5.4, 2.7, 7 ); } );
	for ( const A of track.arenas ) for ( const e of [ - 1, 1 ] ) put( A, track.at( A.s ).yaw, e * ( track.halfAt( A.s ) + 3.5 ), 0, 0.6, A.s1 - A.s0 - 4 );
	for ( const B of track.branches ) if ( B.def.secret ) {

		const [ from, to ] = salami( B ), n = Math.ceil( ( to - from ) / 5 );
		for ( let i = 0; i < n; i ++ ) { const p = track.at( from + ( i + 0.5 ) * ( to - from ) / n ); for ( const e of [ - 1, 1 ] ) put( p, p.yaw, e * 6.3, 0, 0.5, ( to - from ) / n + 0.8 ); }

	}

	// Ramps: open at the sides, so nobody pops up onto them from beside. Behind them pizza boxes
	for ( const f of track.features ) if ( f.type === 'ramp' ) for ( const e of [ - 1, 1 ] ) {

		for ( let i = 1; i < 6; i ++ ) { const s = f.s0 + ( i + 0.5 ) / 6 * ( f.s1 - f.s0 ), p = track.at( s ); put( p, p.yaw, e * ( track.halfAt( s ) + 0.25 ), 0, 0.3, ( f.s1 - f.s0 ) / 6, track.heightAt( s - ( f.s1 - f.s0 ) / 12 ) - 0.1 ); }
		const p = track.at( f.s1 + 9 ); put( p, p.yaw, e * ( track.halfAt( f.s1 ) + 2.2 ), 0, 2.2, 14.2 );

	}

	// Kickers: the same, with a wall at the high end
	for ( const k of def.stunt?.kickers || [] ) {

		for ( const e of [ - 1, 1 ] ) for ( let i = 1; i < 6; i ++ ) put( k, k.yaw, e * ( k.width / 2 + 0.55 ), ( i + 0.5 ) / 6 * k.length, 0.3, k.length / 6, i / 6 * k.height );
		put( k, k.yaw, 0, k.length - 0.35, k.width + 1, 0.5, k.height - 0.35 );

	}

	const post = ( s, side, w ) => { const p = track.at( s ); put( p, p.yaw, side, 0, w, w ); };
	if ( ! def.stunt ) for ( const e of [ - 1, 1 ] ) post( track.startS, e * ( track.halfAt( track.startS ) + ARCH ), 0.9 );
	for ( const t of track.traps ) post( t.s + 7.5, track.halfAt( t.s + 7.5 ) + 1.5, 0.9 );
	return out;

}

export const ARCH = 2.2;   // m from the edge to the posts of the start arch on an airfield

// Attaches the branches: every function of the track then also understands their s and samples.
function withBranches( main, def ) {

	const { length } = main, samples = main.samples, count = samples.length;
	const wrapS = ( s ) => ( ( s % length ) + length ) % length;
	const raw = { at: main.at, turnAt: main.turnAt, heightAt: main.heightAt, slopeAt: main.slopeAt, halfAt: main.halfAt, looseAt: main.looseAt, baseAt: main.baseAt };
	const branches = [], noses = [];

	// Nearest point in one section, i0 and i1 are the range of its samples. Null beyond its ends
	const near = ( x, z, i0, i1, around, reach = 14 ) => {

		let best = - 1, bd = Infinity;
		for ( let j = around - reach; j <= around + reach; j ++ ) {

			let i = j;
			if ( ! i0 ) i = ( j + count ) % count; else if ( i < i0 || i >= i1 ) continue;
			const p = samples[ i ], d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
			if ( d < bd ) { bd = d; best = i; }

		}

		if ( best < 0 ) return null;
		const p = samples[ best ], dx = x - p.x, dz = z - p.z;
		return { index: best, p, along: dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ), side: - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw ) };

	};

	const mainIndex = ( s ) => { s = wrapS( s ); let lo = 0, hi = count - 1; while ( lo < hi ) { const m = ( lo + hi ) >> 1; if ( samples[ m ].s < s ) lo = m + 1; else hi = m; } return lo; };

	def.branches.forEach( ( b, n ) => {

		const a = main.onLeg( b.from ), e = main.onLeg( b.to ), A = raw.at( a ), E = raw.at( e ), LEAD = b.lead || 24;
		const go = ( p, d ) => [ p.x + Math.sin( p.yaw ) * d, p.z + Math.cos( p.yaw ) * d ];
		const list = [ [ A.x, A.z, 0, A.b ], [ ...go( A, LEAD ), 0, raw.baseAt( a + LEAD )[ 0 ] ], ...b.corners, [ ...go( E, - LEAD ), 0, raw.baseAt( e - LEAD )[ 0 ] ], [ E.x, E.z, 0, E.b ] ];
		// The two corners at the forks get the largest radius that fits
		for ( const i of [ 1, list.length - 2 ] ) {

			const [ p, q, r ] = [ list[ i - 1 ], list[ i ], list[ i + 1 ] ], u = Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), v = Math.atan2( r[ 0 ] - q[ 0 ], r[ 1 ] - q[ 1 ] );
			const other = i === 1 ? r : p;
			q[ 2 ] = Math.min( 70, Math.min( LEAD - 1, Math.hypot( other[ 0 ] - q[ 0 ], other[ 1 ] - q[ 1 ] ) * 0.5 ) / Math.tan( Math.max( 0.01, Math.abs( wrap( v - u ) ) ) / 2 ) );

		}

		const sub = buildCourse( { ...b, land: main.vale, name: b.name, open: true, width: b.width || def.width, corners: list, features: b.features || [], start: { leg: 1, at: 0 }, finish: { leg: 1, at: 0 }, rails: [] } );
		const base = FAR * ( n + 1 ), len = sub.length, i0 = samples.length;
		const square = b.landing ? landingOf( sub, b.landing ) : null;
		const B = { n, def: b, name: b.name, a, b: e < a ? e + length : e, len, base, sub, sand: b.sand || 0, i0, i1: i0 + sub.samples.length, lift: new Float32Array( Math.ceil( len ) + 2 ), mouth: [ 0, 0 ], square };
		for ( const p of sub.samples ) samples.push( { ...p, s: p.s + base, sec: n + 1, u: p.s, ...square && p.s > square.from && p.s < square.to ? { gap: { [ - 1 ]: true, 1: true } } : {} } );

		// Where the two roads overlap, the branch takes over the height of the main course
		const apart = ( u, end ) => {   // distance from the main course, [ gap between the edges, s on the main course ]

			const p = sub.at( u ), g = near( p.x, p.z, 0, 0, mainIndex( end ? e - ( len - u ) : a + u ) ), s = wrapS( g.p.s + g.along );
			return [ Math.abs( g.side ) - sub.halfAt( u ) - raw.halfAt( s ), s ];

		};

		while ( B.mouth[ 0 ] < len / 2 && apart( B.mouth[ 0 ], 0 )[ 0 ] < 0.9 ) B.mouth[ 0 ] ++;
		while ( B.mouth[ 1 ] < len / 2 && apart( len - B.mouth[ 1 ], 1 )[ 0 ] < 0.9 ) B.mouth[ 1 ] ++;
		const L = B.lift, EASE = 26, soft = ( v ) => { v = Math.min( 1, Math.max( 0, v ) ); return v * v * ( 3 - 2 * v ); };
		const gapTo = ( u, end ) => raw.baseAt( apart( u, end )[ 1 ] )[ 0 ] - sub.baseAt( u )[ 0 ];
		const last = [ gapTo( B.mouth[ 0 ], 0 ), gapTo( len - B.mouth[ 1 ], 1 ) ];
		for ( let i = 0; i < L.length; i ++ ) {

			const u = Math.min( len, i ), v = len - u;
			if ( u <= B.mouth[ 0 ] ) L[ i ] = gapTo( u, 0 );
			else if ( v <= B.mouth[ 1 ] ) L[ i ] = gapTo( u, 1 );
			else L[ i ] = last[ 0 ] * ( 1 - soft( ( u - B.mouth[ 0 ] ) / EASE ) ) + last[ 1 ] * ( 1 - soft( ( v - B.mouth[ 1 ] ) / EASE ) );

		}

		for ( let t = 0; t < 12; t ++ ) { const c = L.slice(); for ( let i = 1; i < L.length - 1; i ++ ) L[ i ] = ( c[ i - 1 ] + 2 * c[ i ] + c[ i + 1 ] ) / 4; }
		branches.push( B );
		for ( let i = B.i0; i < B.i1; i ++ ) { const p = samples[ i ], d = lift( B, p.u )[ 0 ]; p.y += d; p.b += d; }

		// Open the rails where the other road begins, and put a crash cushion into the fork
		const inside = ( p, side, i, j, around ) => { const [ x, z ] = offset( p, side * ( p.h + 0.3 ) ), g = near( x, z, i, j, around ); return !! g && Math.abs( g.along ) < 1.2 && Math.abs( g.side ) < g.p.h + 0.25; };
		for ( const [ end, m ] of B.mouth.entries() ) {

			const from = mainIndex( end ? e - m - 6 : a );
			for ( let k = 0; k < m + 6; k ++ ) {

				const i = ( from + k ) % count, p = samples[ i ], twin = end ? B.i1 - 1 - ( m + 6 - k ) : B.i0 + k;
				p.gap ??= {};
				for ( const side of [ - 1, 1 ] ) if ( inside( p, side, B.i0, B.i1, twin ) ) p.gap[ side ] = true;
				const j = end ? B.i1 - 1 - k : B.i0 + k, q = samples[ j ];
				q.gap ??= k < 3 ? { [ - 1 ]: true, 1: true } : {};
				for ( const side of [ - 1, 1 ] ) if ( inside( q, side, 0, 0, mainIndex( end ? e - k : a + k ) ) ) q.gap[ side ] = true;

			}

			let r = m;   // where the cushion fits in between
			while ( r < len / 2 && apart( end ? len - r : r, end )[ 0 ] < 2.2 ) r ++;
			const u = end ? len - r : r, p = samples[ Math.min( B.i1 - 1, B.i0 + Math.round( u / len * ( B.i1 - B.i0 - 1 ) ) ) ], g = near( p.x, p.z, 0, 0, mainIndex( end ? e - r : a + r ) ), q = g.p, t = Math.sign( g.side ) || 1;
			const [ x0, z0 ] = offset( q, t * q.h ), l = Math.hypot( p.x - q.x, p.z - q.z ), x1 = p.x + ( q.x - p.x ) / l * p.h, z1 = p.z + ( q.z - p.z ) / l * p.h;
			const x = ( x0 + x1 ) / 2, z = ( z0 + z1 ) / 2, way = end ? - 1 : 1;
			// Walls along both roads. They start at the cushion itself, otherwise cars slip through behind it.
			const arms = [ [ 0, t ], [ 1, - t ] ].map( ( [ own, side ] ) => {

				const to = own ? - 0.4 : 0.4, home = own ? p.u : q.s;
				return [ [ x + ( q.x - p.x ) / l * to, z + ( q.z - p.z ) / l * to, ( p.y + q.y ) / 2 ], ...[ 3, 6, 9, 12, 15, 18 ].map( ( d ) => {

					const c = own ? samples[ Math.max( B.i0, Math.min( B.i1 - 1, B.i0 + Math.round( home + way * d ) ) ) ] : samples[ mainIndex( home + way * d ) ];
					return [ ...offset( c, side * ( c.h + 0.65 ) ), c.y ];

				} ) ];

			} );
			noses.push( { arms, x, z, y: ( p.y + q.y ) / 2, yaw: q.yaw, s: q.s, end, branch: n, side: t } );

		}

	} );

	// Correction of a branch's height: [ metres, slope ]
	function lift( B, u ) {

		const L = B.lift, i = Math.min( L.length - 2, Math.max( 0, Math.floor( u ) ) ), f = Math.min( 1, Math.max( 0, u - i ) ), d = ( k ) => ( L[ Math.min( L.length - 1, k + 1 ) ] - L[ Math.max( 0, k - 1 ) ] ) / 2;
		return [ L[ i ] + ( L[ i + 1 ] - L[ i ] ) * f, d( i ) + ( d( i + 1 ) - d( i ) ) * f ];

	}

	// Which section does s belong to? Beyond the ends of a branch the main course continues
	function find( s ) {

		const n = Math.round( s / FAR );
		if ( ! n ) return [ null, s ];
		const B = branches[ n - 1 ], u = s - B.base;
		return u < 0 ? [ null, B.a + u ] : u > B.len ? [ null, B.b + u - B.len ] : [ B, u ];

	}

	const pick = ( name, extra ) => ( s ) => { const [ B, u ] = find( s ); return B ? extra( B, u ) : raw[ name ]( u ); };
	const at = pick( 'at', ( B, u ) => { const p = B.sub.at( u ), d = lift( B, u )[ 0 ]; return { ...p, s: B.base + u, y: p.y + d, b: p.b + d }; } );
	const turnAt = pick( 'turnAt', ( B, u ) => B.sub.turnAt( u ) );
	const heightAt = pick( 'heightAt', ( B, u ) => B.sub.heightAt( u ) + lift( B, u )[ 0 ] );
	const slopeAt = pick( 'slopeAt', ( B, u ) => B.sub.slopeAt( u ) + lift( B, u )[ 1 ] );
	const baseAt = pick( 'baseAt', ( B, u ) => { const r = B.sub.baseAt( u ), d = lift( B, u ); return [ r[ 0 ] + d[ 0 ], r[ 1 ] + d[ 1 ] ]; } );
	const halfAt = pick( 'halfAt', ( B, u ) => B.sub.halfAt( u ) );
	const looseAt = pick( 'looseAt', ( B ) => B.sand );

	// Position on the main course, for laps and placing: real metres near the forks, stretched in between
	function progress( s ) {

		const [ B, u ] = find( s );
		if ( ! B ) return wrapS( u );
		const span = B.b - B.a, E = Math.min( 40, span / 3, B.len / 3 );
		return wrapS( u < E ? B.a + u : u > B.len - E ? B.b - B.len + u : B.a + E + ( u - E ) / ( B.len - 2 * E ) * ( span - 2 * E ) );

	}

	const places = ( def.places || [] ).map( ( [ leg, name ] ) => [ main.onLeg( { leg, at: 0 } ), name ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	function placeName( s ) {

		const [ B, u ] = find( s );
		return B ? B.name : ( places.findLast( ( p ) => p[ 0 ] <= wrapS( u ) ) || places.at( - 1 ) )?.[ 1 ];

	}

	// d metres further on. route[ n ] = true: takes branch n
	function ahead( s, d, route = [] ) {

		const [ B, u ] = find( s );
		if ( B ) return u + d <= B.len ? s + d : ahead( wrapS( B.b ), u + d - B.len, route );
		for ( const q of branches ) if ( route[ q.n ] ) {

			const past = wrapS( u - q.a );
			if ( past < q.mouth[ 0 ] ) return ahead( q.base + past, d, route );   // just past the fork
			if ( length - past <= d ) return ahead( q.base, d - ( length - past ), route );

		}

		return wrapS( u + d );

	}

	function locate( x, z, hint = - 1 ) {

		if ( hint < 0 ) { let bd = Infinity; samples.forEach( ( p, i ) => { const d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2; if ( d < bd ) { bd = d; hint = i; } } ); }
		const home = samples[ hint ], own = home.sec ? branches[ home.sec - 1 ] : null;
		const Q = own?.square, onto = Q && home.u > Q.from - 20 && home.u < Q.to + 20 && within( Q, x, z );
		// On the square any part of the road may be the nearest one, however far apart they are along it
		if ( onto ) {

			const g = near( x, z, Q.i0 + own.i0, Q.i1 + own.i0, Q.i0 + own.i0, Q.i1 - Q.i0 ), u = Math.min( Q.to, Math.max( Q.from + 0.05, g.p.u + g.along ) );
			return { index: g.index, s: own.base + u, side: g.side, half: own.sub.halfAt( u ), y: 0, yaw: g.p.yaw, slope: 0, gap: g.p.gap, road: ! onto.lake, lake: onto.lake, square: Q };

		}

		let best = own ? near( x, z, own.i0, own.i1, hint ) : near( x, z, 0, 0, hint );
		const out = ( g ) => Math.abs( g.side ) - g.p.h;
		if ( own ) {

			const end = home.u > own.len / 2 ? 1 : 0, rest = end ? own.len - home.u : home.u;
			if ( rest < own.mouth[ end ] + 12 ) {

				const g = near( x, z, 0, 0, mainIndex( end ? own.b - rest : own.a + rest ) ), u = best.p.u + best.along;
				if ( u < 0.6 || u > own.len - 0.6 || out( g ) < out( best ) - 0.3 ) best = g;

			}

		} else for ( const B of branches ) for ( const end of [ 0, 1 ] ) {

			const rest = end ? wrapS( B.b - home.s ) : wrapS( home.s - B.a );
			if ( rest > B.mouth[ end ] + 12 ) continue;
			const g = near( x, z, B.i0, B.i1, end ? B.i1 - 1 - Math.round( rest ) : B.i0 + Math.round( rest ) );
			if ( ! g ) continue;
			const u = g.p.u + g.along;
			if ( u > 1 && u < B.len - 1 && out( g ) < out( best ) - 0.3 ) best = g;

		}

		const p = best.p, B = p.sec ? branches[ p.sec - 1 ] : null;
		const s = B ? B.base + Math.min( B.len, Math.max( 0, p.u + best.along ) ) : wrapS( p.s + best.along );
		return { index: best.index, s, side: best.side, half: halfAt( s ), y: heightAt( s ), yaw: p.yaw, slope: slopeAt( s ), gap: p.gap, road: true };

	}

	const indexAt = ( s ) => { const [ B, u ] = find( s ); return B ? Math.min( B.i1 - 1, B.i0 + Math.round( u / B.len * ( B.i1 - B.i0 - 1 ) ) ) : mainIndex( u ); };
	const features = [ ...main.features, ...branches.flatMap( ( B ) => B.sub.features.map( ( f ) => ( { ...f, s0: f.s0 + B.base, s1: f.s1 + B.base } ) ) ) ];
	const sections = [ [ 0, count ], ...branches.map( ( B ) => [ B.i0, B.i1 ] ) ];
	// terrain and ground work on these samples too
	const land = main.landscape( { samples, count, locate, baseAt } );
	// edged: is the edge marked here? On an airfield that is paint, walls are only in the salami
	const edged = ( p, side ) => ! p.gap?.[ side ], tubes = def.airfield ? branches.filter( ( B ) => B.def.secret ).map( salami ) : null;
	const hasWall = tubes ? ( p ) => tubes.some( ( [ a, b ] ) => p.s > a && p.s < b ) : edged;
	// Whoever drowns before he has turned round tries the jump again
	const shore = ( s ) => { const [ B, u ] = find( s ), Q = B?.square; return Q && u > Q.lip - Q.back && u < Q.to ? B.base + Q.lip - Q.back : main.shore( s ); };
	return { ...main, ...land, shore, fences: branches.flatMap( ( B ) => B.square?.fences || [] ), samples, sections, branches, noses: def.airfield ? [] : noses, features, at, turnAt, heightAt, slopeAt, baseAt, halfAt, looseAt, progress, ahead, placeName, locate, indexAt, hasWall, edged };

}

// The square behind a jump where one has to turn round, in the course of a branch: lip, from and to are places along it
// (from the lip to the way out), fences the walls around it [ ax, az, bx, bz ]. The far side is open to the lake
function landingOf( sub, { length, left, turn, back } ) {

	const lip = sub.features.find( ( f ) => f.type === 'ramp' ).s1, p = sub.at( lip ), sin = Math.sin( p.yaw ), cos = Math.cos( p.yaw ), S = sub.samples;
	const Q = { x: p.x, z: p.z, yaw: p.yaw, sin, cos, lip, from: lip, length, back, left, right: turn + sub.half + 0.6, turn, half: sub.half };
	let to = lip + 30;
	while ( within( Q, sub.at( to ).x, sub.at( to ).z ) ) to += 0.25;
	Q.to = to; Q.i0 = S.findIndex( ( q ) => q.s > lip ); Q.i1 = S.findIndex( ( q ) => q.s > to );
	const at = ( u, v ) => [ p.x + sin * u - cos * v, p.z + cos * u + sin * v ], h = sub.half + 0.3;
	const wall = ( u0, v0, u1, v1 ) => [ ...at( u0, v0 ), ...at( u1, v1 ) ];
	Q.fences = [ wall( 0, - left - 0.3, length, - left - 0.3 ), wall( 0, Q.right, length, Q.right ), wall( - 0.3, - left - 0.6, - 0.3, - h ), wall( - 0.3, h, - 0.3, turn - h ) ];
	return Q;

}

// Is this place on the square or beyond, over the lake? Beside it the walls are in the way
function within( Q, x, z ) {

	const dx = x - Q.x, dz = z - Q.z, u = dx * Q.sin + dz * Q.cos, v = - dx * Q.cos + dz * Q.sin;
	return u < 0 || u < Q.length && ( v < - Q.left - 1 || v > Q.right + 1 ) ? null : { u, v, lake: u > Q.length };

}

// How far a place is inside these waters, in m; negative on land
function soaked( x, z, all ) {

	let most = - Infinity;
	for ( const { path } of all ) for ( let i = 1; i < path.length; i ++ ) {

		const [ ax, az, aw ] = path[ i - 1 ], [ bx, bz, bw ] = path[ i ], dx = bx - ax, dz = bz - az;
		const u = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( z - az ) * dz ) / ( dx * dx + dz * dz ) ) );
		most = Math.max( most, ( aw + ( bw - aw ) * u ) / 2 - Math.hypot( ax + dx * u - x, az + dz * u - z ) );

	}

	return most;

}

// Height of the land around the water: hollows, see vale
function hollows({ water, vale: { high, flat, ease } }) {

	return (x, z) => {

		let low = 1;
		for (const w of water) low = Math.min(low, (-soaked(x, z, [w]) - (w.flat ?? flat)) / ease);
		const u = Math.max(0, low);
		return high * u * u * (3 - 2 * u);

	};

}

function buildCourse( def ) {

	const n = def.corners.length;
	const half = def.width / 2, open = !! def.open;

	// 1. Round the corners
	const C = def.corners.map( ( [ x, z, r, h = 0 ], i ) => {

		if ( open && ( i === 0 || i === n - 1 ) ) {

			const [ ax, az ] = def.corners[ i ? i - 1 : 0 ], [ bx, bz ] = def.corners[ i || 1 ];
			const yaw = Math.atan2( bx - ax, bz - az );
			return { x, z, r: 0, h, inYaw: yaw, outYaw: yaw, turn: 0, cut: 0 };

		}

		const [ px, pz ] = def.corners[ ( i + n - 1 ) % n ];
		const [ qx, qz ] = def.corners[ ( i + 1 ) % n ];
		const inYaw = Math.atan2( x - px, z - pz ), outYaw = Math.atan2( qx - x, qz - z );
		const turn = wrap( outYaw - inYaw );
		return { x, z, r, h, inYaw, outYaw, turn, cut: r * Math.tan( Math.abs( turn ) / 2 ) };

	} );

	// 2. Chain straights and arcs together
	const pieces = [], legs = [], arcs = [], knots = [];
	let s = 0;

	C.forEach( ( c, i ) => {

		if ( open && i === 0 ) { legs.push( { s: 0, len: 0 } ); arcs.push( [ 0, 0 ] ); knots.push( [ 0, c.h ] ); return; }
		const p = C[ ( i + n - 1 ) % n ];
		const len = Math.hypot( c.x - p.x, c.z - p.z ) - p.cut - c.cut;
		if ( len < - 0.01 ) throw new Error( `Straight ${ i } is too short for the radii` );

		const sin = Math.sin( c.inYaw ), cos = Math.cos( c.inYaw );
		legs.push( { s, len } );
		pieces.push( { s, len, x: p.x + sin * p.cut, z: p.z + cos * p.cut, yaw: c.inYaw, k: 0 } );
		s += len;

		const arc = c.r * Math.abs( c.turn );
		arcs.push( [ s, s + arc ] );
		knots.push( [ s + arc / 2, c.h ] );
		if ( ! arc ) return;
		pieces.push( { s, len: arc, x: c.x - sin * c.cut, z: c.z - cos * c.cut, yaw: c.inYaw, k: Math.sign( c.turn ) / c.r } );
		s += arc;

	} );

	const length = s;
	const onLeg = ( { leg, at, s } ) => s ?? legs[ leg ].s + legs[ leg ].len * at;

	const waves = ( def.waves || [] ).flatMap( ( [ leg, ...list ] ) => list.map( ( [ m, height, long, angle = 0 ] ) => ( { type: 'hill', leg, at: m / legs[ leg ].len, height, length: long, angle } ) ) );
	const rows = [ ...def.features, ...waves ].flatMap( ( f ) => Array.from( { length: f.count || 1 }, ( _, i ) => ( { ...f, at: f.at + ( i - ( ( f.count || 1 ) - 1 ) / 2 ) * ( f.spacing || 0 ) / legs[ f.leg ].len } ) ) );
	const features = rows.map( ( f ) => {

		const c = onLeg( f );
		return f.type === 'ramp' ? { ...f, s0: c - f.length, s1: c } : { ...f, s0: c - f.length / 2, s1: c + f.length / 2, skew: Math.tan( ( f.angle || 0 ) * Math.PI / 180 ) };

	} );

	// Base height: monotone cubic curve through the corner heights, without overshoot
	for ( const h of def.heights || [] ) knots.push( [ onLeg( h ), h.y ] );
	// With hollows the road follows the land instead
	const vale = def.land || (def.vale ? hollows(def) : null);
	if (vale) {

		knots.length = 0;
		for (let i = 0, k = Math.ceil(length / 6); i < k + open; i ++) { const s = i * length / k, { x, z } = spot(s); knots.push([s, vale(x, z)]); }

	}
	knots.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	const rise = knots.some( ( k ) => k[ 1 ] !== 0 );
	if ( ! open ) { const [ a, b ] = [ knots[ 0 ], knots.at( - 1 ) ]; knots.unshift( [ b[ 0 ] - length, b[ 1 ] ] ); knots.push( [ a[ 0 ] + length, a[ 1 ] ] ); }
	const sec = knots.slice( 1 ).map( ( k, i ) => ( k[ 1 ] - knots[ i ][ 1 ] ) / ( k[ 0 ] - knots[ i ][ 0 ] ) );
	const tan = knots.map( ( _, i ) => {

		const a = sec[ i - 1 ] ?? sec[ i ], b = sec[ i ] ?? a;
		return a * b <= 0 ? 0 : 2 * a * b / ( a + b );

	} );

	const dips = features.filter( ( f ) => f.type === 'dip' ), bumps = features.filter( ( f ) => f.type !== 'dip' );

	// Rivers dip the road into the water: steeply on this side, with a gentle way out
	const fords = [];
	function ford( s ) {

		for ( const w of fords ) if ( s > w.s0 && s < w.s1 ) {

			const [ d, l, dir ] = s - w.s0 < 1.5 ? [ s - w.s0, 1.5, 1 ] : [ w.s1 - s, 4, - 1 ], u = Math.min( 1, d / l );
			return [ - WATER.ford * u * u * ( 3 - 2 * u ), - WATER.ford * 6 * u * ( 1 - u ) / l * dir ];

		}

		return [ 0, 0 ];

	}

	function base( s ) {   // [ height, slope ] including dips

		const r = grade( s );
		for ( const f of dips ) if ( s > f.s0 && s < f.s1 ) {

			const l = f.s1 - f.s0, a = ( s - f.s0 ) / l * Math.PI * 2;
			r[ 0 ] -= f.height * ( 1 - Math.cos( a ) ) / 2;
			r[ 1 ] -= f.height * Math.PI / l * Math.sin( a );

		}

		return r;

	}

	function grade( s ) {

		if ( ! rise ) return [ 0, 0 ];
		let i = 0;
		for ( let hi = knots.length - 2; i < hi; ) { const m = ( i + hi ) >> 1; if ( knots[ m + 1 ][ 0 ] < s ) i = m + 1; else hi = m; }
		const [ s0, h0 ] = knots[ i ], [ s1, h1 ] = knots[ i + 1 ], l = s1 - s0, u = Math.min( 1, Math.max( 0, ( s - s0 ) / l ) );
		const a = tan[ i ] * l, b = tan[ i + 1 ] * l, d = h0 - h1;
		return [
			h0 + a * u + ( - 3 * d - 2 * a - b ) * u * u + ( 2 * d + a + b ) * u ** 3,
			( a + 2 * ( - 3 * d - 2 * a - b ) * u + 3 * ( 2 * d + a + b ) * u * u ) / l,
		];

	}

	// A speedway leans towards the inside, which is on the same side all the way round. The middle is raised, the inner edge stays
	const bowl = def.oval && speedway( def.oval, arcs, length );

	function heightAt( s, b = base( s )[ 0 ] ) {

		let y = b + ( fords.length ? ford( s )[ 0 ] : 0 ) + ( bowl ? bowl.tilt( s )[ 0 ] * bowl.shape( halfAt( s ) )[ 0 ] : 0 );
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const u = ( s - f.s0 ) / ( f.s1 - f.s0 );
			y += f.height * ( f.type === 'ramp' ? u ** 1.6 : ( 1 - Math.cos( u * Math.PI * 2 ) ) / 2 );

		}

		return y;

	}

	function slopeAt( s ) {   // exact derivative, so that ramp edges stay clean

		let k = base( s )[ 1 ] + ( fords.length ? ford( s )[ 1 ] : 0 ) + ( bowl ? bowl.tilt( s )[ 1 ] * bowl.shape( halfAt( s ) )[ 0 ] : 0 );
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const l = f.s1 - f.s0, u = ( s - f.s0 ) / l;
			k += f.height / l * ( f.type === 'ramp' ? 1.6 * u ** 0.6 : Math.PI * Math.sin( u * Math.PI * 2 ) );

		}

		return k;

	}

	// Askew waves: beside the middle the road is higher or lower. [ height, climb along the road, bank as in decks.js ] at this
	// place, null where there are none. A wave reaches further along the road than its s0 and s1 say
	const askew = bumps.filter( ( f ) => f.skew );
	function surface( s, side ) {

		const d = Math.max( - halfAt( s ) - 1, Math.min( halfAt( s ) + 1, side ) );
		if ( bowl ) {

			const [ m, dm ] = bowl.tilt( s ), h = halfAt( s ), [ f, df ] = bowl.shape( h - bowl.in * d ), up = f - bowl.shape( h )[ 0 ];
			return [ heightAt( s ) + m * up, slopeAt( s ) + dm * up, bowl.in * m * df ];

		}
		let y = 0, climb = 0, bank = 0, any = false;
		for ( const f of askew ) {

			if ( s < f.s0 - 9 || s > f.s1 + 9 ) continue;
			any = true;
			const l = f.s1 - f.s0, u = ( s + d * f.skew - f.s0 ) / l, v = ( s - f.s0 ) / l, w = Math.PI * 2;
			if ( v > 0 && v < 1 ) { y -= f.height * ( 1 - Math.cos( v * w ) ) / 2; climb -= f.height / l * Math.PI * Math.sin( v * w ); }   // take out what heightAt has got in the middle
			if ( u > 0 && u < 1 ) { const k = f.height / l * Math.PI * Math.sin( u * w ); y += f.height * ( 1 - Math.cos( u * w ) ) / 2; climb += k; bank -= k * f.skew; }

		}

		return any ? [ heightAt( s ) + y, slopeAt( s ) + climb, bank ] : null;

	}

	// Straight or arc at position s, with s brought onto the course
	const onto = ( s ) => open ? Math.min( length, Math.max( 0, s ) ) : ( ( s % length ) + length ) % length;
	function piece( s ) {

		let i = 0;
		for ( let hi = pieces.length - 1; i < hi; ) { const m = ( i + hi + 1 ) >> 1; if ( pieces[ m ].s <= s ) i = m; else hi = m - 1; }
		return pieces[ i ];

	}

	// Only the curvature: the computer drivers look ahead at dozens of places per step
	const turnAt = ( s ) => piece( onto( s ) ).k;

	function at( s ) {

		s = onto( s );
		const q = place( s );
		if ( bowl || askew.some( ( f ) => s > f.s0 - 9 && s < f.s1 + 9 ) ) q.up = ( d ) => surface( s, d )[ 0 ];   // height at d metres beside the middle, see rise in decks.js
		return q;

	}

	function place( s ) {

		const { x, z, yaw, k } = spot(s), b = base( s )[ 0 ];
		return { s, b, x, y: heightAt( s, b ), z, yaw, k };

	}

	function spot(s) {   // without the height

		const p = piece( s ), d = s - p.s;
		if ( p.k === 0 ) return { x: p.x + Math.sin( p.yaw ) * d, z: p.z + Math.cos( p.yaw ) * d, yaw: p.yaw, k: 0 };
		const yaw = p.yaw + p.k * d;
		return { x: p.x + ( Math.cos( p.yaw ) - Math.cos( yaw ) ) / p.k, z: p.z + ( Math.sin( yaw ) - Math.sin( p.yaw ) ) / p.k, yaw, k: p.k };

	}

	// Half the road width at position s
	const widths = [ ...( def.widths || [] ), ...( def.arenas || [] ) ].map( ( w ) => ( { d: ( w.width - def.width ) / 2, c: onLeg( w ), l: w.length / 2, ease: w.ease || 14 } ) );
	function halfAt( s ) {

		let h = half;
		for ( const w of widths ) {

			const u = Math.min( 1, Math.max( 0, ( w.l - Math.abs( s - w.c ) ) / Math.min( w.ease, w.l ) ) );
			h += w.d * u * u * ( 3 - 2 * u );

		}

		return h;

	}

	// How far a place is inside the water, in m; negative on land
	const inWater = ( x, z, all = def.water || [] ) => soaked( x, z, all );

	// Where the road meets it, in driving order
	const water = [];
	for ( const w of def.water || [] ) {

		let from = null;
		for ( let s = 0; s < length; s += 0.25 ) {

			const p = at( s ), wet = inWater( p.x, p.z, [ w ] ) > 0;
			if ( wet && from === null ) from = s;
			if ( wet || from === null ) continue;
			const edge = features.find( ( f ) => f.type !== 'dip' && Math.abs( f.s1 - from ) < 3 ), s0 = edge ? edge.s1 + 0.02 : from;
			water.push( { s0, s1: s, deep: !! w.deep, drag: w.drag ?? 1, pier: w.pier || 1, back: s0 - ( w.back || 60 ), jump: edge } );
			from = null;

		}

	}

	water.sort( ( a, b ) => a.s0 - b.s0 );
	fords.push( ...water.filter( ( w ) => ! w.deep ) );
	const lakes = water.filter( ( w ) => w.deep );
	// Is there nothing but water here? The pier is on the edge of the road
	const lakeAt = ( s, side ) => lakes.find( ( w ) => s > w.s0 && s < w.s1 && side * w.pier < halfAt( s ) - WATER.pier );
	// Nobody starts on the ramp or on the pier, that would be pointless
	const shore = ( s ) => lakes.find( ( w ) => s > w.back && s < w.s1 + 1 )?.back ?? s;

	// 3. Sampling. Twice at ramp edges, to create a real edge.
	const stops = [];
	const count = Math.round( length / STEP );
	for ( let i = 0; i < count + open; i ++ ) stops.push( i * length / count );
	for ( const f of features ) if ( f.type === 'ramp' ) stops.push( f.s1 - 0.001, f.s1 + 0.02 );
	for ( const w of water ) stops.push( w.s0, w.s1, ...w.deep ? [] : [ w.s0 + 0.75, w.s0 + 1.5, w.s1 - 4, w.s1 - 2 ] );
	const drifts = ( def.drifts || [] ).map( ( d ) => { const c = onLeg( d ); return { s0: c - d.length / 2, s1: c + d.length / 2, sand: d.sand }; } ).sort( ( a, b ) => a.s0 - b.s0 );
	for ( const d of drifts ) stops.push( d.s0, d.s1 );   // so that the surfaces meet
	stops.sort( ( a, b ) => a - b );
	const samples = stops.map( ( s ) => Object.assign( at( s ), { h: halfAt( s ) } ) );

	// Nearest point on the centre line. hint = last index: only search nearby,
	// so that hairpins do not make you jump to the neighbouring lane.
	function locate( x, z, hint = - 1 ) {

		const N = samples.length;
		let best = 0, bd = Infinity;
		const from = hint < 0 ? 0 : hint - 12, to = hint < 0 ? N : hint + 13;
		for ( let j = from; j < to; j ++ ) {

			if ( open && ( j < 0 || j >= N ) ) continue;
			const i = ( j + N ) % N, p = samples[ i ];
			const d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
			if ( d < bd ) { bd = d; best = i; }

		}

		const p = samples[ best ];
		const dx = x - p.x, dz = z - p.z;
		const side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );   // right is positive
		// Far off the middle a bend is longer or shorter than its centre line, which matters on a wide, steep
		// piste. The narrow tracks do without it: it would change their driving feel and void the best times.
		const wide = def.snow ? Math.max( 0.5, 1 + p.k * side ) : 1;
		const along = ( dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ) ) / wide;
		const s = open ? Math.min( length, Math.max( 0, p.s + along ) ) : ( p.s + along + length ) % length;
		const own = bowl || askew.length ? surface( s, side ) : null;
		if ( own?.[ 2 ] ) return { bowl: !! bowl, index: best, s, side, half: halfAt( s ), ...leaning( p.yaw, ...own ), road: true };
		return { index: best, s, side, half: halfAt( s ), y: own ? own[ 0 ] : heightAt( s ), yaw: p.yaw, slope: own ? own[ 1 ] : slopeAt( s ) / wide, road: true };

	}

	// Sample at a position s, as a hint for locate: at bridges two lie on top of each other
	const indexAt = ( s ) => { const i = samples.findIndex( ( p ) => p.s >= s ); return i < 0 ? samples.length - 1 : i; };

	const landscape = ( { samples, count = samples.length, locate, baseAt } ) => {

	// 4. Terrain: at road height next to the road, the mountain shape further away. Between
	// two switchbacks this naturally creates a wall or a slope.
	const smooth = ( a, b, v ) => { const u = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return u * u * ( 3 - 2 * u ); };
	const GROUND = - 0.3, SHOULDER = 2.8, GROUP = 24;

	// Mountain along the track: rough course every 20 m, plus one box per section
	const follow = def.mountain?.follow, spine = [], boxes = [];
	if ( follow ) {

		for ( let i = 0; i < count; i += 20 ) {

			const l = samples.slice( Math.max( 0, i - 60 ), Math.min( count, i + 61 ) ), avg = ( k ) => l.reduce( ( a, p ) => a + p[ k ], 0 ) / l.length;
			const a = l[ 0 ], b = l.at( - 1 ), yaw = Math.atan2( b.x - a.x, b.z - a.z );
			// tilt: the slope is on the left at times, on the right at others
			spine.push( { x: avg( 'x' ), z: avg( 'z' ), b: avg( 'b' ), sin: Math.sin( yaw ), cos: Math.cos( yaw ), tilt: Math.sin( i / 170 ) } );

		}

		for ( let g = 0; g < samples.length; g += GROUP ) {

			const l = samples.slice( g, g + GROUP ), xs = l.map( ( p ) => p.x ), zs = l.map( ( p ) => p.z );
			boxes.push( [ Math.min( ...xs ), Math.max( ...xs ), Math.min( ...zs ), Math.max( ...zs ) ] );

		}

	}

	const apart = ( [ x0, x1, z0, z1 ], x, z ) => Math.hypot( Math.max( x0 - x, 0, x - x1 ), Math.max( z0 - z, 0, z - z1 ) );

	function ridge( x, z, bump ) {

		let w = 0, h = 0, t = 0, near = Infinity;
		for ( const p of spine ) {

			const dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz, k = 1 / ( d + 500 ) ** 2;
			w += k; h += p.b * k; near = Math.min( near, d );
			t += ( dz * p.sin - dx * p.cos ) * p.tilt * k;

		}

		h /= w;
		const slant = Math.max( - 40, Math.min( 40, t / w * 1.1 ) ) * ( def.mountain.tilt ?? 1 );
		return GROUND + Math.max( 0, h + ( slant + bump ) * Math.min( 1, h / 30 ) ) * ( 1 - smooth( ...follow, Math.sqrt( near ) + bump * 3 ) );

	}

	function mountain( x, z ) {

		const m = def.mountain;
		if ( ! m ) return GROUND;
		const bump = Math.sin( x * 0.09 + z * 0.05 ) * 2.2 + Math.sin( z * 0.13 - x * 0.04 ) * 1.8;
		if ( follow ) return ridge( x, z, bump );
		const f = Math.min( 1, Math.max( 0, ( z - m.z0 ) / ( m.z1 - m.z0 ) ) );
		const k = ( 1 - smooth( ...m.side, Math.abs( x ) + bump * 2 ) ) * ( 1 - smooth( ...m.back, z + bump * 2 ) );
		return GROUND + ( m.height * f + bump * Math.min( 1, f * 6 ) ) * k;

	}

	// Land with hollows, as a grid that is worked out when somebody asks for it: at road height next to a road, and level
	// at the end of the world
	let grid = null;
	function lie(x, z) {

		const CELL = 4, END = 130;
		if (!grid) {

			const xs = samples.map((p) => p.x), zs = samples.map((p) => p.z), x0 = Math.min(...xs) - END, z0 = Math.min(...zs) - END, nx = Math.ceil((Math.max(...xs) + END - x0) / CELL), nz = Math.ceil((Math.max(...zs) + END - z0) / CELL), high = def.vale.high;
			grid = { x0, z0, nx, nz, y: new Float32Array((nx + 1) * (nz + 1)) };
			for (let j = 0; j <= nz; j ++) for (let i = 0; i <= nx; i ++) {

				const X = x0 + i * CELL, Z = z0 + j * CELL, rim = Math.min(i, j, nx - i, nz - j) * CELL;
				let bd = Infinity, at = 0;
				const look = (from, to, step) => { for (let k = from; k < to; k += step) { const p = samples[k], d = (p.x - X) ** 2 + (p.z - Z) ** 2; if (d < bd) { bd = d; at = k; } } };
				look(0, samples.length, 8); look(Math.max(0, at - 8), Math.min(samples.length, at + 9), 1);
				const best = samples[at];
				const land = high + (vale(X, Z) - high) * smooth(0, 40, rim);
				grid.y[j * (nx + 1) + i] = best.b + (land - best.b) * smooth(6, 20, Math.sqrt(bd) - best.h);

			}

		}
		const { x0, z0, nx, nz, y } = grid, u = Math.min(nx - 0.001, Math.max(0, (x - x0) / CELL)), v = Math.min(nz - 0.001, Math.max(0, (z - z0) / CELL)), i = Math.floor(u), j = Math.floor(v), a = j * (nx + 1) + i, f = u - i, g = v - j;
		return (y[a] * (1 - f) + y[a + 1] * f) * (1 - g) + (y[a + nx + 1] * (1 - f) + y[a + nx + 2] * f) * g;

	}

	function terrain( x, z ) {   // [ height, distance to the road edge ]

		if ( ! def.mountain ) return [ vale ? GROUND + lie(x, z) : GROUND, 99 ];
		let w = 1 / 216, h = mountain( x, z ) * w, near = Infinity;
		for ( let g = 0; g < samples.length; g += GROUP ) {

			if ( follow && apart( boxes[ g / GROUP ], x, z ) > 70 ) continue;   // does not count any more this far away
			let bd = Infinity, best = null, at = 0;
			for ( let i = g, e = Math.min( g + GROUP, samples.length ); i < e; i ++ ) {

				const p = samples[ i ], d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
				if ( d < bd ) { bd = d; best = p; at = i; }

			}

			// Only count genuine nearest points, not the end of a section
			// whose neighbouring section is closer
			const q = samples[ at === g ? g - 1 : at + 1 ];
			if ( q && ( at === g || at === g + GROUP - 1 ) && ( q.x - x ) ** 2 + ( q.z - z ) ** 2 < bd ) continue;

			const dist = Math.sqrt( bd ), d = Math.max( 0.02, dist - best.h - SHOULDER ), k = 1 / d ** 3;
			const along = ( x - best.x ) * Math.sin( best.yaw ) + ( z - best.z ) * Math.cos( best.yaw );
			h += ( baseAt( best.s + Math.max( - 1, Math.min( 1, along ) ) )[ 0 ] - 0.06 ) * k;
			w += k;
			near = Math.min( near, dist - best.h );

		}

		return [ h / w, near ];

	}

	// Ground for the physics: road or terrain. yaw/slope = direction and
	// strength of the steepest ascent.
	function ground( x, z, hint, roving = 0 ) {   // roving, see Car: 1 = may jump the rail, 2 = out in the open desert

		if ( roving > 1 ) return wild.ground( x, z );
		const g = locate( x, z, hint );
		g.roadY = g.y; g.roadYaw ??= g.yaw;
		if ( roving && Math.abs( g.side ) > g.half && ! wild.closed( samples[ g.index ] ) ) return Object.assign( g, Math.abs( g.side ) <= g.half + WILD.wide ? { rim: true } : { road: false, y: WILD.floor, slope: 0 } );
		if ( g.square ) return g.lake ? Object.assign( g, { y: WATER.bottom } ) : g;
		if ( lakes.length && lakeAt( g.s, g.side ) ) return Object.assign( g, { road: false, lake: true, y: WATER.bottom, slope: 0 } );
		if ( Math.abs( g.side ) <= g.half + 0.4 ) return g;
		if ( def.airfield ) {

			// Tarmac all around, also beside a ramp; on it the kickers
			for ( const k of def.stunt?.kickers || [] ) { const [ u, v ] = seenFrom( k, x, z ); if ( Math.abs( u ) < k.width / 2 + 0.4 && v > 0 && v < k.length ) return Object.assign( g, { y: v / k.length * k.height, roadY: 0, yaw: k.yaw, slope: k.height / k.length, kicker: k } ); }
			return Object.assign( g, { y: 0, roadY: 0, slope: 0 } );

		}
		if ( def.meadow && ! hasWall( samples[ g.index ], Math.sign( g.side ) ) ) return Object.assign( g, { road: false, y: MEADOW, slope: 0 } );
		if ( ! def.mountain ) return g;
		const e = 0.3, y = terrain( x, z )[ 0 ];
		const gx = ( terrain( x + e, z )[ 0 ] - terrain( x - e, z )[ 0 ] ) / ( 2 * e ), gz = ( terrain( x, z + e )[ 0 ] - terrain( x, z - e )[ 0 ] ) / ( 2 * e );
		return Object.assign( g, { road: false, y, yaw: Math.atan2( gx, gz ), slope: Math.min( 4, Math.hypot( gx, gz ) ) } );

	}

	return { terrain, ground };

	};

	const baseAt = ( s ) => base( open ? Math.min( length, Math.max( 0, s ) ) : ( s % length + length ) % length );
	const { terrain, ground } = landscape( { samples, locate, baseAt } );

	const arenas = ( def.arenas || [] ).map( ( a ) => {

		const s = onLeg( a ), { x, y, z } = at( s );
		return { s, s0: s - a.length / 2, s1: s + a.length / 2, x, y, z, rock: a.rock || 0, outer: a.outer, icing: a.icing || 'pink' };

	} );

	const bridges = [ def.bridge || [] ].flat().map( ( b ) => { const c = onLeg( b ); return { s0: c - b.length / 2, s1: c + b.length / 2 }; } );

	const garage = def.garage ? { ...def.garage, s0: onLeg( def.garage.from ), s1: onLeg( def.garage.to ) } : null;
	if ( garage ) garage.paved = samples.find( ( p ) => p.s >= garage.s0 - 60 ).s;   // on a sample, so that the surfaces meet
	const looseAt = ( s ) => drifts.find( ( d ) => s >= d.s0 && s < d.s1 )?.sand ?? packed( s ), packed = ( s ) => def.sand && ! ( garage && s >= garage.paved && s < garage.s1 ) ? def.sand : 0;

	// Chicane blocks
	const blocks = [], zones = [];
	for ( const c of def.chicanes || [] ) {

		const mid = onLeg( c ), reach = ( c.count - 1 ) / 2 * c.spacing;
		zones.push( [ mid - reach - 9, mid + reach + 9 ] );
		for ( let i = 0; i < c.count; i ++ ) {

			const s = mid - reach + i * c.spacing, p = at( s ), h = halfAt( s ), side = i % 2 ? - 1 : 1, w = h * 2 - c.gap;
			const [ x, z ] = offset( p, side * ( h - w / 2 ) );
			blocks.push( { s, side, w, x, z, y: p.y, yaw: p.yaw, pass: - side * ( h - c.gap / 2 ) } );

		}

	}

	const traps = ( def.traps || [] ).map( ( t ) => { const s = onLeg( t ); return { s, h: halfAt( s ), ...at( s ) }; } );

	// Parked lorries to drift under, in driving order
	const limbo = ( def.limbo || [] ).map( ( l ) => { const s = onLeg( l ); return { ...l, ...at( s ), s, h: halfAt( s ) }; } ).sort( ( a, b ) => a.s - b.s );

	// Slalom gates, in driving order
	const gates = ( def.gates || [] ).flatMap( ( g ) => { const a = onLeg( g.from ), b = onLeg( g.to ); return Array.from( { length: g.count }, ( _, i ) => ( { s: a + ( b - a ) * i / ( g.count - 1 ), side: i % 2 ? - g.swing : g.swing, half: ( g.width || 8 ) / 2 } ) ); } )
		.sort( ( a, b ) => a.s - b.s ).map( ( g, i ) => { const p = at( g.s ), [ x, z ] = offset( p, g.side ); return { ...g, i, x, z, y: p.y, yaw: p.yaw }; } );

	// Guard rails: everywhere on circuits, on hill climbs only at the listed corners and at the finish
	const finishS = open ? onLeg( def.finish ) : null;
	const railed = ( def.railed || [] ).map( ( r ) => { const c = onLeg( r ); return [ c - r.length / 2, c + r.length / 2 ]; } );
	function hasWall( p, side ) {

		if ( ! open ) return true;
		if ( p.s > finishS - 4 || p.s < 6 || arenas.some( ( a ) => p.s > a.s0 - 3 && p.s < a.s1 + 3 ) || [ ...zones, ...railed ].some( ( z ) => p.s > z[ 0 ] && p.s < z[ 1 ] ) ) return true;
		return def.rails.some( ( i ) => side === ( C[ i ].turn > 0 ? 1 : - 1 ) && p.s > arcs[ i ][ 0 ] - 9 && p.s < arcs[ i ][ 1 ] + 7 );

	}

	const wild = def.returns ? new Wild( { def, samples, length, garage, half, onLeg, at, halfAt, heightAt } ) : null;
	return {
		wild, def, vale, open, fences: [], name: def.name, half, length, samples, sections: [ [ 0, samples.length ] ], branches: [], noses: [], onLeg, slopeAt, baseAt, landscape,
		placeName: () => '', progress: ( s ) => s, ahead: ( s, d ) => s + d, features, at, turnAt, heightAt, locate, indexAt, ground, terrain, hasWall, halfAt, blocks, gates, limbo, traps, arenas, bridges, garage, looseAt, water, lakes, lakeAt, inWater, shore, drifts, askew, bowl,
		startS: onLeg( def.start ), finishS, splits: ( def.splits || [] ).map( onLeg ),
	};

}

// Point beside the centre line, right is positive
export const offset = ( p, d ) => [ p.x - Math.cos( p.yaw ) * d, p.z + Math.sin( p.yaw ) * d ];
