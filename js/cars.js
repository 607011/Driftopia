// The vehicles: driving values, sound, medal factor and bodywork.
// set overrides the base values from setup.js. par: factor applied to medal times.
// nitroTime: 0 in set means no nitro on board.
// hull: outline for bumping, two discs (reach in front of and behind the centre) and weight.
// trailer: dimensions of a trailer, see trailer.js. Its model is made with tow.
import * as THREE from 'three';
import { C } from './world.js';
import { Lightning } from './lightning.js';
import { BRANDS, paintBrand } from './brands.js';
import { Rider } from './riders.js';

export const VEHICLES = {
	buggy: {
		name: 'Candy Buggy', text: 'The all-rounder. Slides willingly, forgives a lot. And it has a secret mode, but you did not hear that from us: KVKUIRCMKJGFEQSB', par: 1, wetPar: 1.16,
		hull: { reach: 0.5, radius: 0.62, mass: 1 },
		stats: [ 0.6, 0.55, 0.45, 0.5 ], set: {},
		sound: { type: 'v8', idle: 600, redline: 3900, gears: [ 0.22, 0.4, 0.61, 0.83, 1.2 ], tone: 1, pops: 1.2, level: 1 },
	},
	muscle: {
		name: 'Licorice Muscle', text: 'Eight cylinders, little grip. A blast on the straights, a beast in the corners.', par: 1, wetPar: 1.16,
		hull: { reach: 0.65, radius: 0.63, mass: 1.15 },
		stats: [ 0.85, 0.7, 0.25, 0.55 ],
		set: { topSpeed: 225, accel: 1.7, grip: 3.2, steer: 2.75, brakeForce: 6.5, nitroPush: 10, springRate: 1.9, springDamping: 0.22 },
		sound: { type: 'v8', idle: 500, redline: 3300, gears: [ 0.3, 0.55, 0.85, 1.4 ], tone: 0.8, pops: 1.7, level: 0.98 },
	},
	eiswagen: {
		name: 'Ice Cream Truck', text: 'Heavy, soft and sluggish. But the nitro tank is huge, and it plays music.', par: 1.02, wetPar: 1.16,
		hull: { reach: 0.6, radius: 0.64, mass: 1.6 },
		stats: [ 0.45, 0.3, 0.5, 0.7 ],
		set: { topSpeed: 168, accel: 1.05, grip: 4.6, steer: 2.35, steerResponse: 4, brakeForce: 5, nitroTime: 6, nitroRefill: 24, nitroDrift: 8, nitroPush: 9, springRate: 1.35, springDamping: 0.16 },
		sound: { type: 'putt', idle: 620, redline: 3400, gears: [ 0.25, 0.5, 0.8, 1.2 ], tone: 1.3, pops: 0, level: 0.8, jingle: true },
	},
	zitrusbus: {
		name: 'Citrus Bus', text: 'A city bus. Steers on schedule, brakes on a hunch. But it has nitro all the way to the terminus.', par: 1.12, wetPar: 1.22,
		hull: { reach: 1.1, radius: 0.7, mass: 3 },
		stats: [ 0.35, 0.15, 0.4, 0.8 ],
		set: { topSpeed: 152, accel: 0.8, grip: 4.2, steer: 2.1, steerResponse: 3, brakeForce: 4, nitroTime: 11, nitroRefill: 38, nitroDrift: 13, nitroPush: 8, springRate: 1.1, springDamping: 0.14 },
		sound: { type: 'diesel', idle: 520, redline: 2100, gears: [ 0.16, 0.32, 0.52, 0.76, 1.1 ], tone: 0.55, pops: 0, level: 0.85, knock: 6.5, revs: 3.2, shift: 0.42, horn: true },
	},
	sattelzug: {
		name: 'Rocky Road Rig', text: 'Eighteen tons of chocolate on four axles. Even slower than the bus, but with twice the nitro. Mind the trailer, it has a mind of its own.', par: 1.18, wetPar: 1.24,
		hull: { reach: 0.42, radius: 0.68, mass: 5 }, trailer: { hitch: 0.55, length: 2.65, tail: 3.85, nose: 1, discs: [ 0.5, 1.6, 2.75 ] },
		stats: [ 0.3, 0.1, 0.4, 1 ],
		set: { topSpeed: 142, accel: 0.7, grip: 4.2, steer: 2, steerResponse: 2.8, brakeForce: 3.6, hillDrag: 1, nitroTime: 22, nitroRefill: 76, nitroDrift: 26, nitroPush: 7, springRate: 1.2, springDamping: 0.16 },
		sound: { type: 'diesel', idle: 440, redline: 1750, gears: [ 0.12, 0.23, 0.37, 0.54, 0.76, 1.05 ], tone: 0.46, pops: 0, level: 0.92, knock: 5, revs: 2.6, shift: 0.5, horn: 'air' },
	},
	gliederzug: {
		name: 'Dubai Choc Convoy', text: 'Two containers of Dubai chocolate, five axles, two joints, one long nose. Nobody has ever reversed it on purpose.', par: 1.22, wetPar: 1.26,
		hull: { reach: 0.9, radius: 0.68, mass: 7 },
		trailer: { hitch: 1.25, length: 1, tail: 4.95, nose: 1.85, fold: 1.3, next: { length: 2, fold: 1.3, discs: [ 0.2, 1.2, 2.1 ] } },
		stats: [ 0.26, 0.07, 0.38, 1 ],
		set: { topSpeed: 137, accel: 0.66, grip: 4.2, steer: 1.95, steerResponse: 2.7, brakeForce: 3.4, hillDrag: 0.95, nitroTime: 22, nitroRefill: 76, nitroDrift: 26, nitroPush: 7, springRate: 1.2, springDamping: 0.16 },
		sound: { type: 'diesel', idle: 400, redline: 1600, gears: [ 0.11, 0.21, 0.34, 0.5, 0.72, 1.05 ], tone: 0.42, pops: 0, level: 0.95, knock: 5.5, revs: 2.3, shift: 0.55, horn: 'air' },
	},
	formel: {
		name: 'Formula Fizz', text: 'Fully electric, nothing launches harder. Downforce glues it to the road at speed, but it gets moody when slow. Its secret: KVJEITBAO5UXI2DJNYQDC4ZAMF2CAMRQGA', par: 0.88, wetPar: 1.05, boost: 'Boost',
		hull: { reach: 0.85, radius: 0.66, mass: 0.85 },
		stats: [ 0.82, 1, 0.8, 0.4 ],
		set: { topSpeed: 245, accel: 3, torque: 45, grip: 7, friction: 1.5, downforce: 22, steer: 2.6, steerResponse: 7, brakeForce: 13, nitroTime: 1.7, nitroPush: 7, springRate: 6.5, springDamping: 0.9 },
		sound: { type: 'electric', level: 1 },
	},
	grandprix: {
		name: 'Formula Fireball', text: 'Ten screaming cylinders, hot as cinnamon. No nitro on board, and none needed.', par: 0.86, wetPar: 1.04,
		hull: { reach: 0.95, radius: 0.66, mass: 0.8 },
		stats: [ 1, 0.92, 0.95, 0 ],
		set: { topSpeed: 429, accel: 3, grip: 8.5, friction: 2.6, downforce: 32, steer: 2.7, steerResponse: 8, brakeForce: 15, nitroTime: 0, springRate: 7, springDamping: 1 },
		sound: { type: 'v10', idle: 3800, redline: 15500, gears: [ 0.5, 0.82, 1.14, 1.46, 1.8, 2.2 ], tone: 3.4, pops: 1, level: 0.62 },
	},
	raid: {
		name: 'Dune Praline', text: 'Built for the desert rally: soft as nougat, a V8 that shouts across the dunes, flies far, and hardly notices when the road ends.', par: 0.97, wetPar: 1.08,
		hull: { reach: 0.65, radius: 0.72, mass: 1.7 },
		stats: [ 0.6, 0.6, 0.55, 0.6 ],
		set: { topSpeed: 192, accel: 1.8, grip: 4.8, steer: 2.7, brakeForce: 7.5, gravity: 1.35, airSteer: 0.8, offroad: 0.3, hillDrag: 1, nitroTime: 3, nitroPush: 9, springRate: 1.25, springDamping: 0.24, travel: 1.7 },
		sound: { type: 'baja', idle: 900, redline: 7200, gears: [ 0.24, 0.44, 0.68, 0.94, 1.3 ], tone: 2.4, pops: 1.4, level: 1 },
	},
	// From here on modelled on real cars, by top speed (as driven, without nitro), slowest first
	ape: {
		name: 'Honey Ape', text: 'Three wheels, one jar of honey and all the time in the world. Goes where you point it: made for your first laps.', par: 1.28, wetPar: 1.36,
		hull: { reach: 0.4, radius: 0.54, mass: 0.55 },
		stats: [ 0.12, 0.25, 0.95, 0.4 ],
		set: { topSpeed: 112, accel: 1.25, grip: 8.5, steer: 2.5, steerResponse: 6, brakeForce: 8, offroad: 1, hillDrag: 0.8, nitroTime: 4, nitroRefill: 16, nitroPush: 5, springRate: 2.2, springDamping: 0.3 },
		sound: { type: 'kart', idle: 1100, redline: 5200, gears: [ 0.14, 0.27, 0.42, 0.7 ], tone: 2.1, pops: 0, level: 0.6, horn: 'beep' },
	},
	streife: {
		name: 'Donut Patrol', text: 'A big eighties patrol car, soft as a sofa. Siren and lights run on nitro. Officially it is only here for the donuts.', par: 0.96, wetPar: 1.14, boost: 'Siren',
		hull: { reach: 0.72, radius: 0.65, mass: 1.5 },
		stats: [ 0.74, 0.6, 0.38, 0.7 ],
		set: { topSpeed: 208, accel: 1.5, grip: 3.9, steer: 2.7, steerResponse: 4.5, brakeForce: 6.5, nitroTime: 4, nitroRefill: 17, nitroPush: 10, springRate: 1.5, springDamping: 0.18 },
		sound: { type: 'v8', idle: 520, redline: 3500, gears: [ 0.28, 0.52, 0.84, 1.3 ], tone: 0.88, pops: 0.6, level: 0.9, siren: true },
	},
	gruppeb: {
		name: 'Group Bonbon', text: 'Eighties rally legend: five cylinders, four driven wheels, one enormous turbo. Slides on command.', par: 0.93, wetPar: 1.06, boost: 'Turbo',
		hull: { reach: 0.55, radius: 0.64, mass: 1.05 },
		stats: [ 0.7, 0.8, 0.6, 0.55 ],
		set: { topSpeed: 208, accel: 2.4, grip: 5, steer: 3.1, steerResponse: 6.5, brakeForce: 8.5, offroad: 0.8, hillDrag: 0.8, nitroTime: 2, nitroPush: 12, nitroDrift: 3.5, springRate: 2.8, springDamping: 0.4 },
		sound: { type: 'five', idle: 900, redline: 7600, gears: [ 0.26, 0.46, 0.7, 0.96, 1.3 ], tone: 1.7, pops: 2.2, level: 0.8, turbo: true },
	},
	rauchlaster: {
		name: 'Smokehouse Pickup', text: 'A seventies pickup, slammed to the ground, with a lit smoker in the bed. Low and slow? Only the ribs.', par: 0.94, wetPar: 1.1, boost: 'Turbo',
		hull: { reach: 0.75, radius: 0.68, mass: 1.7 },
		stats: [ 0.76, 0.86, 0.36, 0.7 ],
		set: { topSpeed: 220, accel: 2.5, torque: 11, grip: 3.8, steer: 3.15, steerResponse: 6.5, brakeForce: 8, offroad: 1.2, nitroTime: 2.5, nitroPush: 12, nitroDrift: 3.2, springRate: 2.3, springDamping: 0.32 },
		sound: { type: 'v8', idle: 620, redline: 4300, gears: [ 0.28, 0.5, 0.78, 1.1, 1.45 ], tone: 0.85, pops: 2, level: 1, turbo: true },
	},
	ram: {
		name: 'Hellcandy Ram', text: 'A full-size pickup with 700 horses of supercharged V8. That scream is not the tyres, it is the blower. The bed is empty, nothing would stay in it anyway.', par: 0.94, wetPar: 1.12,
		hull: { reach: 0.85, radius: 0.7, mass: 2.1 },
		stats: [ 0.8, 0.9, 0.38, 0.62 ],
		set: { topSpeed: 222, accel: 2.3, torque: 15, grip: 4, steer: 2.85, steerResponse: 5.2, brakeForce: 8, offroad: 0.5, nitroTime: 3, nitroPush: 12, nitroDrift: 3.6, springRate: 1.7, springDamping: 0.25, travel: 0.4 },
		sound: { type: 'v8', idle: 650, redline: 6200, gears: [ 0.2, 0.34, 0.5, 0.68, 0.88, 1.1, 1.4 ], tone: 0.78, pops: 2.2, level: 0.95, shift: 0.12, blower: 1 },
	},
	pfefferpony: {
		name: 'Pepper Pony', text: 'A sixties pony car gone wild: two turbos through the bonnet, four driven wheels, no manners. Turns tyres into smoke.', par: 0.91, wetPar: 1.08, boost: 'Turbo',
		hull: { reach: 0.6, radius: 0.66, mass: 1.15 },
		stats: [ 0.8, 0.95, 0.4, 0.65 ],
		set: { topSpeed: 230, accel: 2.8, torque: 14, grip: 3.9, steer: 3.3, steerResponse: 7.5, brakeForce: 8.5, nitroTime: 2.2, nitroPush: 13, nitroDrift: 3, springRate: 2.7, springDamping: 0.4 },
		sound: { type: 'v8', idle: 850, redline: 5600, gears: [ 0.28, 0.5, 0.78, 1.12, 1.45 ], tone: 1.15, pops: 2.4, level: 1, turbo: true },
	},
	duese: {
		name: 'Pop Rocket', text: 'A sensible compact hatchback, except that somebody swapped the engine for a jet turbine. Takes a moment to spool up, then hold on. Pushes in mid-air, too.', par: 0.92, wetPar: 1.08, boost: 'Afterburner',
		hull: { reach: 0.52, radius: 0.62, mass: 0.95 },
		stats: [ 0.92, 0.5, 0.5, 0.75 ],
		set: { topSpeed: 250, accel: 0.7, thrust: 20, grip: 4.6, steer: 2.9, steerResponse: 6, brakeForce: 8, nitroTime: 2.8, nitroPush: 15, springRate: 3, springDamping: 0.4 },
		sound: { type: 'turbine', level: 2 },
	},
	pappe: {
		name: 'Trabonbon 601', text: 'Two cylinders, two strokes, 26 horses and a body of pressed wafer. The waiting list was thirteen years, the lap takes about as long. But hear it sing!', par: 1.43, wetPar: 1.29, boost: 'Extra oil',
		hull: { reach: 0.52, radius: 0.55, mass: 0.49 },
		stats: [ 0.16, 0.2, 0.45, 0.8 ],
		set: { topSpeed: 105, accel: 1.4, grip: 4.4, steer: 2.8, steerResponse: 5.5, brakeForce: 3.7, offroad: 0.9, hillDrag: 0.8, nitroTime: 5, nitroRefill: 15, nitroPush: 6, springRate: 3, springDamping: 0.42, travel: 0.45 },
		sound: { type: 'twostroke', idle: 900, redline: 4800, gears: [ 0.18, 0.32, 0.49, 0.67 ], tone: 2, pops: 0, level: 0.95, revs: 8, shift: 0.24, stutter: 0.7 },
	},
	marmelade: {
		name: 'Marmalada 1600', text: 'Burnt orange marmalade on wheels, chrome included. 75 horses, rear-wheel drive and a tail with a mind of its own. Built for roads that are not there.', par: 1.155, wetPar: 1.2, boost: 'Choke',
		hull: { reach: 0.68, radius: 0.6, mass: 0.83 },
		stats: [ 0.42, 0.25, 0.38, 0.7 ],
		set: { topSpeed: 153, accel: 1.11, grip: 4.1, steer: 2.9, steerResponse: 5, brakeForce: 6.4, offroad: 0.8, hillDrag: 0.8, nitroTime: 4.5, nitroRefill: 17, nitroDrift: 4.5, nitroPush: 8, springRate: 2.8, springDamping: 0.42, travel: 0.5 },
		sound: { type: 'carb', idle: 875, redline: 6000, gears: [ 0.27, 0.44, 0.68, 0.88 ], tone: 1.15, pops: 0.35, level: 0.72, revs: 7, shift: 0.2 },
	},
	van: {
		name: 'Huckleberry Van', text: 'A nineties American van in midnight blue, chrome wherever chrome would stick. The lazy V8 drinks like a sailor, the bench sleeps four, and the ladder leads to nothing but a very nice view.', par: 1.22, wetPar: 1.18, boost: 'Four-Barrel',
		hull: { reach: 0.78, radius: 0.66, mass: 1.6 },
		stats: [ 0.45, 0.3, 0.36, 0.72 ],
		set: { topSpeed: 155, accel: 1.4, grip: 4, steer: 2.6, steerResponse: 4.2, brakeForce: 7.2, nitroTime: 4.2, nitroRefill: 18, nitroDrift: 5.5, nitroPush: 9, springRate: 2.3, springDamping: 0.4, travel: 0.55 },
		sound: { type: 'v8', idle: 600, redline: 4800, gears: [ 0.35, 0.66, 1.08, 1.54 ], tone: 0.78, pops: 0.6, level: 0.72, revs: 6, shift: 0.24 },
	},
	kaefer: {
		name: 'Banana Baja', text: 'Once a well-behaved beetle, now all springs, tubes and lamps, with a tail that shows its engine to everybody. Two hundred horses hang out the back and bellow like a V8, the wheels go up and down by half a metre, and a road is just a suggestion. Peeled for the desert.', par: 1.06, wetPar: 1.12, boost: 'Potassium',
		hull: { reach: 0.6, radius: 0.7, mass: 1.05 },
		stats: [ 0.52, 0.56, 0.45, 0.56 ],
		set: { topSpeed: 169, accel: 2.6, grip: 4.4, claws: 9, steer: 2.95, steerResponse: 5.6, brakeForce: 7.4, airSteer: 0.8, offroad: 0.3, hillDrag: 0.9, nitroTime: 3.2, nitroDrift: 4.5, nitroPush: 9.5, springRate: 1.35, springDamping: 0.25, travel: 1.5 },
		sound: { type: 'baja', idle: 1000, redline: 7000, gears: [ 0.33, 0.55, 0.8, 1.08 ], tone: 2.4, pops: 1.5, level: 0.88, revs: 11, shift: 0.13 },
	},
	matcha: {
		name: 'Matcha GTea', text: 'The small box that taught family cars bad manners. A hundred and ten horses pull at the front wheels, there is a red line round its nose, and tartan where you sit. Olive green, and so matt that not even the sun gets a grip on it. Best served hot.', par: 1.04, wetPar: 1.14, boost: 'Caffeine',
		hull: { reach: 0.7, radius: 0.6, mass: 0.7 },
		stats: [0.6, 0.45, 0.48, 0.55],
		set: { topSpeed: 186, accel: 1.34, grip: 4.6, steer: 3, steerResponse: 6, brakeForce: 8, offroad: 0.9, nitroTime: 3.8, nitroRefill: 17, nitroDrift: 5, nitroPush: 9, springRate: 3, springDamping: 0.42, travel: 0.45 },
		sound: { type: 'carb', idle: 950, redline: 6800, gears: [0.3, 0.485, 0.715, 0.91, 1.13], tone: 1.45, pops: 1, level: 0.78, revs: 10, shift: 0.14 },
	},
	cabrio: {
		name: 'Vanilla Cabriolet', text: 'Sixties grandeur in vanilla white, chrome and caramel leather. A silky straight six and air suspension: it does not drive, it floats. The top stays down, even in the rain.', par: 1.045, wetPar: 1.15, boost: 'Kickdown',
		hull: { reach: 0.8, radius: 0.66, mass: 1.35 },
		stats: [ 0.66, 0.36, 0.38, 0.66 ],
		set: { topSpeed: 200, accel: 1.02, grip: 4.1, steer: 2.6, steerResponse: 4.2, brakeForce: 6.9, nitroTime: 4, nitroRefill: 18, nitroDrift: 5.8, nitroPush: 9, springRate: 2.2, springDamping: 0.4, travel: 0.55 },
		sound: { type: 'six', idle: 700, redline: 6000, gears: [ 0.28, 0.44, 0.7, 1.1 ], tone: 0.95, pops: 0, level: 0.8, shift: 0.28, revs: 6.5, kickdown: true },
	},
	familie: {
		name: "Blueberry S'Max", text: 'The family van, metallic blue, 136 horses that purr so softly you forget they drink diesel. Takes its time getting there, then runs a stubborn 196. Seven seats, isofix, and a tank of methanol that the dealer takes for screen wash.', par: 1.03, wetPar: 1.14, boost: 'Methanol',
		hull: { reach: 0.72, radius: 0.64, mass: 1.39 },
		stats: [ 0.66, 0.4, 0.5, 0.72 ],
		set: { topSpeed: 203, accel: 1.02, grip: 4.8, steer: 2.7, steerResponse: 4.6, brakeForce: 10.4, nitroTime: 5, nitroRefill: 20, nitroDrift: 6.5, nitroPush: 8.5, springRate: 3, springDamping: 0.45, travel: 0.5 },
		sound: { type: 'four', idle: 800, redline: 4800, gears: [ 0.23, 0.42, 0.66, 0.95, 1.18, 1.42 ], tone: 0.8, pops: 0, level: 0.48, revs: 5, shift: 0.18 },
	},
	kirsche: {
		name: 'Cherry Zoom-5', text: 'A compact SUV in a red so deep you could fall in. 184 diesel horses that sing like petrol ones, a touch keener than the family van, with a touch less methanol. Colleagues turn their heads.', par: 1.02, wetPar: 1.13, boost: 'Methanol',
		hull: { reach: 0.68, radius: 0.64, mass: 1.34 },
		stats: [ 0.72, 0.42, 0.47, 0.64 ],
		set: { topSpeed: 214, accel: 1.05, grip: 4.6, steer: 2.7, steerResponse: 4.6, brakeForce: 12.6, nitroTime: 4.2, nitroRefill: 20, nitroDrift: 6.5, nitroPush: 8.5, springRate: 3, springDamping: 0.45, travel: 0.5 },
		sound: { type: 'four', idle: 800, redline: 5400, gears: [ 0.29, 0.51, 0.7, 1.01, 1.42, 1.68 ], tone: 0.95, pops: 0, level: 0.55, revs: 6.5, shift: 0.14 },
	},
	kobra: {
		name: 'Jelly Cobra', text: 'A featherweight roadster of the sixties with 5.7 litres of V8 where the common sense should be. Side pipes at ankle height, a wooden wheel, no roof and no excuses. Bites whoever is greedy with the throttle.', par: 0.98, wetPar: 1.1, boost: 'Venom',
		hull: { reach: 0.6, radius: 0.64, mass: 0.9 },
		stats: [ 0.76, 0.7, 0.46, 0.66 ],
		set: { topSpeed: 222, accel: 2.25, grip: 4.4, steer: 2.95, steerResponse: 6.6, brakeForce: 9.9, nitroTime: 2.6, nitroPush: 11, nitroDrift: 6, springRate: 3, springDamping: 0.4 },
		sound: { type: 'cobra', idle: 950, redline: 5800, gears: [ 0.46, 0.63, 0.83, 1.07 ], tone: 1.05, pops: 2.1, level: 1, shift: 0.16, revs: 11 },
	},
	rhabarber: {
		name: 'Rotary Rhubarb', text: 'No pistons, just two triangles waltzing in a tin. Half as much power again as they left the factory with, and half as much silencer. Idles like a grumpy popcorn machine, sings to nine thousand, spits fire when you lift off.', par: 0.945, wetPar: 1.09, boost: 'Custard',
		hull: { reach: 0.7, radius: 0.63, mass: 1.12 },
		stats: [ 0.85, 0.66, 0.6, 0.72 ],
		set: { topSpeed: 264, accel: 1.57, grip: 4.7, friction: 2.6, steer: 2.95, steerResponse: 7.4, brakeForce: 14, nitroTime: 2.6, nitroPush: 10, nitroDrift: 8, springRate: 4.2, springDamping: 0.6 },
		sound: { type: 'rotary', idle: 1050, redline: 9000, gears: [ 0.355, 0.59, 0.81, 1.13, 1.335, 1.6 ], tone: 1.9, rasp: 11, pops: 1.7, level: 0.8, revs: 15, shift: 0.09, spit: true },
	},
	nachtschicht: {
		name: 'Grapeshift', text: 'Built to race for 24 hours without a nap: endless bonnet, thundering V8 up front, wing out the back. Heavier than the Sour Lime GT, pulls like a freight train, and it growls in its sleep.', par: 0.885, wetPar: 1.05,
		hull: { reach: 0.72, radius: 0.65, mass: 1.03 },
		stats: [ 0.92, 0.82, 0.82, 0.5 ],
		set: { topSpeed: 284, accel: 1.98, grip: 6, friction: 3, downforce: 14.9, steer: 2.75, steerResponse: 6.8, brakeForce: 12.1, offroad: 2.2, nitroTime: 2.3, nitroPush: 10.5, springRate: 4.6, springDamping: 0.65 },
		sound: { type: 'v8', idle: 1000, redline: 7600, gears: [ 0.63, 0.84, 1.06, 1.27, 1.47, 1.66 ], tone: 1.35, pops: 2.4, level: 0.85, shift: 0.06 },
	},
	elfer: {
		name: 'Sour Lime GT', text: 'A flat six behind the rear axle, a wing like a park bench, and so sour it makes your eyes water. Sticks like chewing gum, howls to nine thousand revs and keeps on pulling when others have run out of puff.', par: 0.885, wetPar: 1.05,
		hull: { reach: 0.6, radius: 0.64, mass: 1 },
		stats: [ 0.92, 0.81, 0.82, 0.45 ],
		set: { topSpeed: 285, accel: 1.87, grip: 6, friction: 3, downforce: 15.3, steer: 2.8, steerResponse: 7.5, brakeForce: 12.1, offroad: 2.4, nitroTime: 2, nitroPush: 10, springRate: 5, springDamping: 0.7 },
		sound: { type: 'flat6', idle: 1200, redline: 9250, gears: [ 0.61, 0.84, 1.07, 1.29, 1.5, 1.69 ], tone: 2.1, pops: 1.8, level: 0.75, shift: 0.06 },
	},
	dumango: {
		name: 'Dumango', text: 'Seven seats, two and a half tonnes and 720 supercharged horses on all four wheels. Looks like the school run, sounds like the end of the world. The kids are there before the bell has finished ringing, and still hold their mango juice.', par: 0.9, wetPar: 1.09, boost: 'Mango juice',
		hull: { reach: 0.92, radius: 0.68, mass: 2.02 },
		stats: [0.9, 0.8, 0.42, 0.6],
		set: { topSpeed: 299, accel: 2.1, grip: 4.7, friction: 2.7, downforce: 5, steer: 2.7, steerResponse: 5.2, brakeForce: 10, offroad: 1.2, nitroTime: 2.8, nitroPush: 10.5, springRate: 2.3, springDamping: 0.36, travel: 0.6 },
		sound: { type: 'v8', idle: 700, redline: 6300, gears: [0.34, 0.51, 0.76, 0.96, 1.24, 1.6, 1.91, 2.39], tone: 0.82, pops: 2.4, level: 0.95, revs: 10, shift: 0.1, blower: 1.2 },
	},
	zehner: {
		name: 'Tangerine Ten', text: 'Ten cylinders right behind your ears, 620 horses, no turbo, no filter. Orange enough to be seen from space, and at 8,000 revs you can hear it from there, too.', par: 0.88, wetPar: 1.05,
		hull: { reach: 0.72, radius: 0.65, mass: 1.26 },
		stats: [ 0.98, 0.78, 0.58, 0.45 ],
		set: { topSpeed: 316, accel: 1.74, grip: 5, friction: 2.9, downforce: 3, steer: 2.75, steerResponse: 7.2, brakeForce: 11.5, offroad: 2.3, nitroTime: 2, nitroPush: 10.5, springRate: 4.8, springDamping: 0.68 },
		sound: { type: 'odd10', idle: 900, redline: 8700, gears: [ 0.41, 0.62, 0.82, 1.03, 1.31, 1.64, 1.9 ], tone: 2.3, pops: 2.2, level: 0.62, revs: 13, shift: 0.07 },
	},
	stockcar: {
		name: 'Jawbreaker 77', text: 'Big, loud and square: eight cylinders, 760 horses, four gears and not a single working headlight. No electronics, no anti-lock brakes, no right turns if it can be helped. The stickers hold it together.', par: 0.88, wetPar: 1.07, boost: 'Sugar rush',
		hull: { reach: 0.88, radius: 0.66, mass: 1.27 },
		stats: [ 0.99, 0.79, 0.66, 0.45 ],
		set: { topSpeed: 316, accel: 1.74, grip: 5.4, friction: 2.8, downforce: 8, steer: 2.7, steerResponse: 6.4, rack: 0.6, brakeForce: 10.6, offroad: 2.4, nitroTime: 2.1, nitroPush: 10.5, springRate: 4.4, springDamping: 0.6 },
		sound: { type: 'baja', idle: 1100, redline: 9300, gears: [ 0.62, 0.93, 1.32, 1.86 ], tone: 2.6, pops: 2.4, level: 1, revs: 14, shift: 0.12 },
	},
	stromer: {
		name: 'Meringue S', text: 'Snow white, whisper quiet and 1,020 horses strong. From zero to a hundred before you have finished your sentence, if only the two tonnes of batteries did not want to go straight on in every corner.', par: 0.88, wetPar: 1.08, boost: 'Supercap',
		hull: { reach: 0.8, radius: 0.65, mass: 1.75 },
		stats: [ 0.98, 0.95, 0.58, 0.45 ],
		set: { topSpeed: 313, accel: 2.4, torque: 7.42, grip: 5, downforce: 4, steer: 2.6, steerResponse: 5, brakeForce: 9.1, nitroTime: 2, nitroPush: 9, nitroRefill: 14, springRate: 3.8, springDamping: 0.55, travel: 0.5 },
		sound: { type: 'electric', level: 0.55, tune: 0.62, calm: true, arcs: true },
	},
	minze: {
		name: 'Le Mints GT', text: 'Baby blue and orange, with the six of the car that won 24 hours. A supercharged V8 right behind the seats, and no electronics to catch you, only peppermint.', par: 0.88, wetPar: 1.055, boost: 'Menthol',
		hull: { reach: 0.74, radius: 0.65, mass: 1.28 },
		stats: [ 1, 0.76, 0.56, 0.48 ],
		set: { topSpeed: 325, accel: 1.54, grip: 4.9, friction: 2.9, downforce: 2.6, steer: 2.75, steerResponse: 7, brakeForce: 11.2, offroad: 2.3, nitroTime: 2.1, nitroPush: 10.5, springRate: 4.6, springDamping: 0.66 },
		sound: { type: 'gt40', idle: 1000, redline: 6750, gears: [ 0.58, 0.89, 1.23, 1.61, 1.97, 2.4 ], tone: 1.2, pops: 2.3, level: 0.9, revs: 11, shift: 0.13, blower: 0.22 },
	},
	saeure: {
		name: 'Sublime SRT', text: 'The colour is called Sublime, the letters stand for Sublime Rush Tech: 1,076 horses, a blower the size of a beer keg and back tyres made for the drag strip. Zero to sixty in 1.66 seconds, corners by appointment only.', par: 0.83, wetPar: 1.03, boost: 'Sour rush',
		hull: { reach: 0.88, radius: 0.67, mass: 1.55 },
		stats: [1, 1, 0.45, 0.45],
		set: { topSpeed: 355, accel: 2.4, torque: 16.5, grip: 5, friction: 2.9, downforce: 7, steer: 2.7, steerResponse: 5.8, brakeForce: 10.4, offroad: 4, nitroTime: 2, nitroPush: 12, springRate: 2.8, springDamping: 0.4, travel: 0.7 },
		sound: { type: 'v8', idle: 800, redline: 6500, gears: [0.34, 0.51, 0.76, 0.96, 1.24, 1.6, 1.91, 2.39], tone: 0.72, pops: 3, level: 1.05, revs: 12, shift: 0.08, blower: 1.5 },
	},
	traube: {
		name: 'Stinggrape', text: 'Pressed from the darkest grapes: 1,080 horses out of five and a half litres and two turbos, right behind your neck. Eight thousand revs, 375 km/h, and a wing that keeps the rear axle in the same country as the front one.', par: 0.815, wetPar: 1.04, boost: 'Grape rush',
		hull: { reach: 0.78, radius: 0.66, mass: 1.33 },
		stats: [1, 0.95, 0.65, 0.45],
		set: { topSpeed: 392, accel: 2.15, grip: 5.4, friction: 2.9, downforce: 7, steer: 2.75, steerResponse: 7.2, brakeForce: 11.9, offroad: 3, nitroTime: 2, nitroPush: 11.5, springRate: 4.6, springDamping: 0.66 },
		sound: { type: 'flat8', idle: 850, redline: 8000, gears: [0.37, 0.61, 0.88, 1.21, 1.64, 2.09, 2.67, 3.24], tone: 1.45, pops: 2.6, level: 0.7, revs: 14, shift: 0.05, turbo: true, spool: 1 },
	},
};

// Patrol cars nobody else can drive. They drive like `streife`, so the chase is as hard and records stay comparable;
// only looks and sound are their own
export const PATROL = {
	streife: VEHICLES.streife,
	verfolger: { sound: { type: 'v8', idle: 600, redline: 5800, gears: [ 0.46, 0.76, 1.18, 1.66, 2.0 ], tone: 1.12, pops: 1, level: 0.85, revs: 11, shift: 0.16, siren: true } },
};

const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );

// Also for the cabins in cockpit.js
export function kit() {

	const root = new THREE.Group(), body = new THREE.Group(), wheels = [], flames = [];
	root.add( body );
	const add = ( geo, color, x, y, z, parent = body, basic ) => {

		const m = new THREE.Mesh( geo, basic ? new THREE.MeshBasicMaterial( { color } ) : mat( { color } ) );
		m.position.set( x, y, z ); m.castShadow = true;
		parent.add( m );
		return m;

	};

	// Load on springs: a group that view.js tilts around its foot. Parts are placed relative to the foot. sway: share of the full swing
	const load = [], loose = ( x, y, z, parent = body, sway = 1 ) => { const g = new THREE.Group(); g.position.set( x, y, z ); g.userData.sway = sway; parent.add( g ); load.push( g ); return g; };

	// Bendy aerial: a chain of links, each standing on the one below; view.js bends it. sway: share of the full bend
	const whip = [], aerial = ( length, x, y, z, color, tip, sway = 1, links = 8 ) => {

		const foot = whip.length, h = length / links;
		for ( let i = 0; i < links; i ++ ) {

			const g = new THREE.Group(), r = 0.022 - 0.01 * i / links;
			g.position.set( i ? 0 : x, i ? h : y, i ? 0 : z );
			g.userData = { i, links, sway };
			( i ? whip[ foot + i - 1 ] : body ).add( g ); whip.push( g );
			add( new THREE.CylinderGeometry( r, r, h * 1.05, 4 ).translate( 0, h / 2, 0 ), color, 0, 0, 0, g );

		}

		ball( 0.045, 0, h, 0, tip, 1, whip.at( - 1 ) );

	};

	const box = ( w, h, l, x, y, z, color, parent, basic ) => add( new THREE.BoxGeometry( w, h, l ), color, x, y, z, parent, basic );
	// Brake light: dark red, bright when braking with a glow to the rear
	const lamps = [];
	const lamp = ( w, h, x, y, z, parent = body, round ) => {

		const block = ( w, h, l, x, y, z, color, parent, basic ) => add( round ? new THREE.CylinderGeometry( w / 2, w / 2, l, 16 ).rotateX( Math.PI / 2 ) : new THREE.BoxGeometry( w, h, l ), color, x, y, z, parent, basic );
		block( w + 0.07, h + 0.07, 0.04, x, y, z + 0.02, '#24123f', parent );   // dark housing
		const m = block( w, h, 0.05, x, y, z, '#7a0f30', parent, true );
		const core = block( w * 0.5, h * 0.45, 0.02, x, y, z - 0.03, '#ffe9b0', parent, true );
		core.visible = false;
		const glow = new THREE.Mesh( ( round ? new THREE.CircleGeometry( w / 2 + 0.13, 16 ) : new THREE.PlaneGeometry( w + 0.26, h + 0.26 ) ).rotateY( Math.PI ), new THREE.MeshBasicMaterial( { color: '#ff1236', transparent: true, opacity: 0.5, depthWrite: false } ) );
		glow.position.set( x, y, z - 0.024 ); glow.visible = false;
		parent.add( glow );
		lamps.push( { m, glow, core } );

	};

	// Lights of a siren: dark until switched on, then left and right in turns, each with a double flash
	const beacons = [], beacon = ( w, h, l, x, y, z, lit, dark, turn ) => { beacons.push( { m: box( w, h, l, x, y, z, dark, body, true ), lit, dark, turn } ); };
	const siren = ( on, time ) => { for ( const b of beacons ) { const u = ( time * 2.2 + b.turn ) % 1; b.m.material.color.set( on && ( u < 0.17 || ( u > 0.25 && u < 0.42 ) ) ? b.lit : b.dark ); } };

	const brake = ( on ) => { for ( const l of lamps ) { l.m.material.color.set( on ? '#ff1a2e' : '#7a0f30' ); l.glow.visible = l.core.visible = on; } };

	const ball = ( r, x, y, z, color, sy = 1, parent ) => { const m = add( new THREE.IcosahedronGeometry( r, 1 ), color, x, y, z, parent ); m.scale.y = sy; return m; };

	// Wheels: front/rear axle distance, half track width, radius, width
	const axle = ( z, x, r, w, color, hub, front, parent = root ) => {

		for ( const side of x ? [ - 1, 1 ] : [ 0 ] ) {   // x = 0: a single wheel in the middle

			const h = new THREE.Group(), t = add( new THREE.CylinderGeometry( r, r, w, 10 ).rotateZ( Math.PI / 2 ), color, 0, 0, 0, h );
			box( w + 0.03, r * 0.8, r * 0.8, 0, 0, 0, hub, t );
			h.position.set( x * side, r, z );
			parent.add( h );
			wheels.push( { hub: h, w: t, front, towed: parent !== root } );

		}

	};

	// Trailer: hangs at height h on the kingpin z, of the tractor or of the link in front. Measured from
	// the ground and from the kingpin; frame for the wheels, box for everything that leans
	const trailers = [], tow = ( z, h, front ) => {

		const group = new THREE.Group(), frame = new THREE.Group(), box = new THREE.Group();
		group.position.set( 0, h, z ); frame.position.y = - h;
		( front?.group || root ).add( group ); group.add( frame ); frame.add( box );
		const link = { group, frame, box, h };
		if ( front ) { front.next = link; group.position.y -= front.h; } else trailers.push( link );
		return link;

	};

	// x > 0: one on either side, otherwise a single one. lift: 0 to the rear, up to a quarter turn = straight up
	const jets = ( x, y, z, size = 1, outer = '#ff3fd0', inner = '#6ff0ff', lift = 0 ) => {

		for ( const side of x > 0 ? [ - 1, 1 ] : [ 1 ] ) {

			const f = new THREE.Group();
			for ( const [ rad, len, col ] of [ [ 0.17, 1.1, outer ], [ 0.1, 0.75, inner ] ] ) add( new THREE.ConeGeometry( rad * size, len * size, 6 ).rotateX( - Math.PI / 2 ).translate( 0, 0, - len * size / 2 ), col, 0, 0, 0, f, true ).castShadow = false;
			f.position.set( x * side, y, z ); f.rotation.x = lift;
			f.visible = false;
			body.add( f );
			flames.push( f );

		}

	};

	// Many small parts of one colour as a single mesh
	const bundle = ( parts, color, parent, basic ) => {

		const all = parts.map( ( g ) => ( g.index ? g.toNonIndexed() : g ).attributes.position.array ), p = new Float32Array( all.reduce( ( n, a ) => n + a.length, 0 ) );
		all.reduce( ( at, a ) => { p.set( a, at ); return at + a.length; }, 0 );
		for ( const g of parts ) g.dispose();
		return add( new THREE.BufferGeometry().setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) ), color, 0, 0, 0, parent, basic );

	};

	// Lightning all over the bodywork instead of flames. ribs: from shell
	let bolts = null; const electrify = ( ribs ) => { bolts = new Lightning( ribs, body ); };
	const zap = ( power, dt ) => bolts?.update( power, dt );

	// Fan of a jet engine, looking forwards. view.js turns it with the engine speed
	const fans = [], fan = ( r, x, y, z, blade, hub ) => {

		const g = new THREE.Group();
		g.position.set( x, y, z ); body.add( g ); fans.push( g );
		for ( let i = 0; i < 7; i ++ ) { const m = box( r * 0.34, r * 0.82, 0.02, 0, 0, 0, blade, g ), a = i / 7 * Math.PI * 2; m.position.set( - Math.sin( a ) * r * 0.55, Math.cos( a ) * r * 0.55, 0 ); m.rotation.set( 0, 0.5, a, 'ZYX' ); }
		add( new THREE.ConeGeometry( r * 0.28, r * 0.5, 8 ).rotateX( Math.PI / 2 ), hub, 0, 0, 0.05, g );

	};

	// A slab w wide with this outline, seen from the side: [ z, y ] all the way round
	const slab = ( w, outline, color, x = 0, parent = body ) => {

		const shape = new THREE.Shape( outline.map( ( [ z, y ] ) => new THREE.Vector2( z, y ) ) );
		return add( new THREE.ExtrudeGeometry( shape, { depth: w, bevelEnabled: false } ).rotateY( - Math.PI / 2 ).translate( w / 2, 0, 0 ), color, x, 0, 0, parent );

	};

	// Paint and chrome: with a highlight that wanders across the panels
	const gloss = ( m, specular = '#c4d6ff', shininess = 12 ) => { const { color } = m.material; m.material.dispose(); m.material = new THREE.MeshPhongMaterial( { color, specular, shininess, flatShading: true } ); return m; };

	// Working suspension, both sides alike, for the wheels of an axle at [ x, y, z ]. view.js moves the wheels and places these (settle).
	// parts: how: 'rod' | 'coil' | 'damper', from: on the body, to: where the other end is at rest, with: share of the way of the
	// wheel that end goes along, turns: it hangs on the steering. They belong to the body, but do not count as its lowest points
	const legs = [], axles = ( home, parts ) => { for ( const s of [ - 1, 1 ] ) legs.push( new Leg( s, home, parts, add, body, gloss ) ); };

	// Bodywork as a skin over cross-sections from nose to tail, both sides alike. A section: z, then half width and
	// height of seven points from the sill up to the middle of the roof. pick( i, j ): colour of the panel behind
	// section i above point j, or two for its upper and lower triangle. Returns the points [ x, y, z ] per section
	const shell = ( sections, pick, paint, specular, shininess ) => {

		const ribs = sections.map( ( [ z, ...p ] ) => Array.from( { length: 7 }, ( _, i ) => [ p[ i * 2 ], p[ i * 2 + 1 ], z ] ) ), skins = {};
		const tri = ( color, ...points ) => {

			for ( const s of [ - 1, 1 ] ) {

				const [ p, q, r ] = points.map( ( [ x, y, z ] ) => new THREE.Vector3( x * s, y, z ) ), out = p.clone().add( q ).add( r ).divideScalar( 3 ).sub( new THREE.Vector3( 0, 0.55, p.z * 0.8 ) );
				const front = q.clone().sub( p ).cross( r.clone().sub( p ) ).dot( out ) > 0;
				( skins[ color ] ??= [] ).push( ...( front ? [ p, q, r ] : [ p, r, q ] ) );

			}

		};
		for ( let i = 0; i < ribs.length - 1; i ++ ) for ( let j = 0; j < 6; j ++ ) {

			const p = ribs[ i ], q = ribs[ i + 1 ], [ one, two ] = [ pick( i, j ) ].flat();
			tri( one, p[ j ], p[ j + 1 ], q[ j + 1 ] ); tri( two || one, p[ j ], q[ j + 1 ], q[ j ] );

		}
		for ( const rib of [ ribs[ 0 ], ribs.at( - 1 ) ] ) for ( let j = 0; j < 6; j ++ ) tri( paint, rib[ j ], rib[ j + 1 ], [ 0, rib[ 0 ][ 1 ], rib[ 0 ][ 2 ] ] );
		for ( const color in skins ) {

			const m = gloss( add( new THREE.BufferGeometry().setFromPoints( skins[ color ] ), color, 0, 0, 0 ), color === paint ? specular : '#8fb0d8', shininess );
			m.material.side = THREE.DoubleSide;   // some look inwards, like the tub of a convertible

		}

		return ribs;

	};

	// A thin strip from one point to another, on both sides
	const strip = ( p, q, t, color, out = 0.004 ) => {

		for ( const s of [ - 1, 1 ] ) {

			const from = new THREE.Vector3( ( p[ 0 ] + out ) * s, p[ 1 ], p[ 2 ] ), to = new THREE.Vector3( ( q[ 0 ] + out ) * s, q[ 1 ], q[ 2 ] );
			const m = box( t, t, from.distanceTo( to ) + t * 0.6, 0, 0, 0, color );
			m.position.copy( from ).lerp( to, 0.5 ); m.lookAt( to );

		}

	};

	// A flat piece with this outline, seen from the front: [ x, y ]
	const plate = ( points, z, color, depth = 0.012 ) => add( new THREE.ExtrudeGeometry( new THREE.Shape( points.map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ) ), { depth, bevelEnabled: false } ), color, 0, 0, z );

	return { bundle, gloss, shell, strip, plate, legs, axles, root, body, wheels, slab, flames, fans, fan, load, loose, whip, aerial, box, ball, add, axle, jets, lamp, brake, beacon, siren, tow, trailers, electrify, zap, get bolts() { return bolts; } };

}

// Parts for bundle: a tube through these points, the same on both sides, a block, a coil spring
export const tube = ( r, ...points ) => points.slice( 1 ).map( ( q, i ) => {

	const a = new THREE.Vector3( ...points[ i ] ), b = new THREE.Vector3( ...q ), way = b.clone().sub( a ), l = way.length();
	return new THREE.CylinderGeometry( r, r, l + r * 0.5, 6 ).applyQuaternion( new THREE.Quaternion().setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), way.divideScalar( l ) ) ).translate( ...a.add( b ).multiplyScalar( 0.5 ) );

} );
export const twice = ( r, ...points ) => [ ...tube( r, ...points ), ...tube( r, ...points.map( ( [ x, y, z ] ) => [ - x, y, z ] ) ) ];
export const brick = ( w, h, l, x, y, z, ax = 0, ay = 0, az = 0 ) => new THREE.BoxGeometry( w, h, l ).applyMatrix4( new THREE.Matrix4().makeRotationFromEuler( new THREE.Euler( ax, ay, az ) ) ).translate( x, y, z );
const coil = ( r, thick, turns, p, q ) => {

	const a = new THREE.Vector3( ...p ), way = new THREE.Vector3( ...q ).sub( a ), l = way.length(), n = turns * 9;
	const path = new THREE.CatmullRomCurve3( Array.from( { length: n + 1 }, ( _, i ) => new THREE.Vector3( Math.cos( i / 9 * Math.PI * 2 ) * r, i / n * l, Math.sin( i / 9 * Math.PI * 2 ) * r ) ) );
	return new THREE.TubeGeometry( path, n, thick, 4 ).applyQuaternion( new THREE.Quaternion().setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), way.divideScalar( l ) ) ).translate( ...p );

};

// The arms, spring and shock absorber of one wheel, see axles in kit. at: where the middle of the wheel is, seen from the body
const REST = new THREE.Vector3( 0, 1, 0 ), one = new THREE.Vector3(), two = new THREE.Vector3(), way = new THREE.Vector3();
class Leg {

	constructor( side, [ x, y, z ], parts, add, body, gloss ) {

		Object.assign( this, { side, home: new THREE.Vector3( x * side, y, z ), at: new THREE.Vector3( x * side, y, z ), turn: 0, travel: 0, parts: [] } );
		for ( const { how = 'rod', from, to, r, color, share = 1, turns = false } of parts ) {

			const a = new THREE.Vector3( from[ 0 ] * side, from[ 1 ], from[ 2 ] ), b = new THREE.Vector3( to[ 0 ] * side, to[ 1 ], to[ 2 ] ), long = a.distanceTo( b );
			const stick = ( k, l, c ) => add( new THREE.CylinderGeometry( k, k, l, 8 ).translate( 0, l / 2, 0 ), c, 0, 0, 0, body );
			// A rod of length 1 gets stretched, a spring as well, a shock absorber consists of two parts that slide into each other
			const m = how === 'rod' ? [ stick( r, 1, color ) ] : how === 'coil' ? [ add( coil( r, r * 0.27, 7, [ 0, 0, 0 ], [ 0, long, 0 ] ), color, 0, 0, 0, body ) ] : [ stick( r, long * 0.55, color ), gloss( stick( r * 0.55, long * 0.6, '#dfe3ea' ), '#ffffff', 60 ) ];
			for ( const o of m ) o.userData.leg = true;
			this.parts.push( { how, a, b, long, share, turns, m } );

		}
		this.place( this.at, 0 );

	}

	place( at, turn ) {

		this.at.copy( at ); this.turn = turn;
		for ( const { how, a, b, long, share, turns, m } of this.parts ) {

			one.copy( b );
			if ( turns ) one.sub( this.home ).applyAxisAngle( REST, turn ).add( this.home );
			one.addScaledVector( two.subVectors( at, this.home ), share );
			const l = way.subVectors( one, a ).length();
			m[ 0 ].position.copy( a ); m[ 0 ].quaternion.setFromUnitVectors( REST, way.divideScalar( l ) );
			if ( how === 'damper' ) { m[ 1 ].position.copy( one ); m[ 1 ].quaternion.setFromUnitVectors( REST, way.negate() ); } else m[ 0 ].scale.y = how === 'coil' ? l / long : l;

		}

	}

}

// Colours of the Banana Baja, and the smiling covers of its lamps
export const BAJA = { b: '#ffd012', shine: '#fff6c0', d: '#15151b', tube: '#7d848e', pale: '#aab0b8', spring: '#ffc400', red: '#d8202a' };
const smile = ( r, x, y, z ) => [ ...[ - 1, 1 ].map( ( s ) => brick( r * 0.2, r * 0.42, 0.012, x + s * r * 0.32, y + r * 0.26, z ) ), new THREE.TorusGeometry( r * 0.52, r * 0.09, 4, 8, Math.PI * 0.8 ).rotateZ( Math.PI * 1.1 ).translate( x, y + r * 0.05, z ) ];

// Its nose, also to be seen from the driver's seat (cockpit.js)
export function bajaNose( { bundle, gloss, shell, slab, add, axles } ) {

	const { b, shine, d, tube: grey, pale, spring } = BAJA, { PI } = Math;
	// Sections as in familie, the bonnet of a beetle
	shell( [
		[ 0.95, 0.12, 0.6, 0.15, 0.63, 0.165, 0.665, 0.155, 0.69, 0.13, 0.705, 0.075, 0.72, 0, 0.725 ],
		[ 0.9, 0.2, 0.57, 0.24, 0.62, 0.25, 0.68, 0.23, 0.735, 0.19, 0.76, 0.11, 0.78, 0, 0.787 ],
		[ 0.78, 0.27, 0.53, 0.31, 0.61, 0.32, 0.7, 0.295, 0.775, 0.24, 0.815, 0.14, 0.843, 0, 0.852 ],
		[ 0.64, 0.31, 0.48, 0.35, 0.6, 0.36, 0.71, 0.33, 0.805, 0.27, 0.85, 0.155, 0.882, 0, 0.893 ],
		[ 0.5, 0.4, 0.36, 0.43, 0.5, 0.435, 0.7, 0.385, 0.825, 0.305, 0.873, 0.175, 0.908, 0, 0.92 ],
		[ 0.36, 0.45, 0.3, 0.47, 0.46, 0.465, 0.7, 0.435, 0.835, 0.37, 0.89, 0.25, 0.925, 0, 0.94 ],
	], () => b, b, shine, 24 );
	// Skid plate, towers for the shock absorbers, bumper, arms to the wheels
	bundle( [ brick( 0.52, 0.02, 0.42, 0, 0.48, 1.06, - 0.62 ) ], pale );
	for ( const s of [ - 1, 1 ] ) slab( 0.035, [ [ 1.17, 0.55 ], [ 1.09, 0.9 ], [ 1.05, 0.97 ], [ 1, 0.97 ], [ 0.98, 0.9 ], [ 1.05, 0.4 ], [ 1.12, 0.42 ] ], grey, s * 0.3 );
	bundle( [
		...twice( 0.02, [ 0.3, 0.57, 1.12 ], [ 0.33, 0.57, 1.24 ], [ 0, 0.57, 1.26 ] ), ...twice( 0.02, [ 0.3, 0.77, 1.1 ], [ 0.33, 0.77, 1.24 ], [ 0, 0.77, 1.26 ] ), ...twice( 0.015, [ 0.33, 0.57, 1.24 ], [ 0.33, 0.77, 1.24 ] ),
		...twice( 0.018, [ 0.3, 0.94, 1.02 ], [ 0.27, 0.93, 0.9 ], [ 0.3, 0.8, 0.62 ] ), ...twice( 0.016, [ 0.29, 0.95, 1.02 ], [ 0.12, 0.8, 1.02 ], [ 0, 0.74, 1.02 ] ),
		...twice( 0.022, [ 0.16, 0.42, 1.0 ], [ 0.3, 0.38, 0.5 ] ),
	], grey );
	// Two arms on either side, spring and shock absorber, track rod. All of it follows the wheel
	const low = [ 0.52, 0.29, 0.8 ], high = [ 0.52, 0.38, 0.8 ];
	axles( [ 0.61, 0.305, 0.8 ], [
		{ from: [ 0.22, 0.4, 0.98 ], to: low, r: 0.022, color: grey }, { from: [ 0.24, 0.42, 0.6 ], to: low, r: 0.022, color: grey },
		{ from: [ 0.24, 0.54, 0.94 ], to: high, r: 0.018, color: grey }, { from: [ 0.27, 0.56, 0.66 ], to: high, r: 0.018, color: grey },
		{ from: [ 0.18, 0.44, 0.7 ], to: [ 0.52, 0.33, 0.68 ], r: 0.012, color: pale, turns: true },
		{ how: 'coil', from: [ 0.35, 0.9, 0.98 ], to: [ 0.45, 0.4, 0.84 ], r: 0.045, color: spring, share: 0.8 },
		{ how: 'damper', from: [ 0.35, 0.93, 0.99 ], to: [ 0.45, 0.36, 0.84 ], r: 0.027, color: d, share: 0.8 },
	] );
	bundle( [ ...twice( 0.02, [ 0.36, 0.98, 1.0 ], [ 0.29, 0.99, 0.96 ], [ 0.27, 0.95, 0.86 ] ) ], d );
	gloss( bundle( twice( 0.03, [ 0.42, 0.62, 0.99 ], [ 0.36, 0.9, 1.05 ] ), '#c9ced6' ), '#ffffff', 40 );
	// Lamps: two with covers in the bumper, small ones beside them and on the towers
	for ( const s of [ - 1, 1 ] ) add( new THREE.CylinderGeometry( 0.075, 0.06, 0.09, 14 ).rotateX( PI / 2 ), b, s * 0.09, 0.675, 1.2 );
	bundle( [ - 1, 1 ].flatMap( ( s ) => smile( 0.075, s * 0.09, 0.675, 1.247 ) ), d );
	bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.09, 0.075, 0.04, s * 0.24, 0.68, 1.22 ), new THREE.CylinderGeometry( 0.045, 0.045, 0.04, 10 ).rotateX( PI / 2 ).translate( s * 0.3, 0.86, 1.13 ) ] ), d );
	bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.068, 0.054, 0.02, s * 0.24, 0.68, 1.236 ), new THREE.CylinderGeometry( 0.036, 0.036, 0.02, 10 ).rotateX( PI / 2 ).translate( s * 0.3, 0.86, 1.146 ) ] ), '#fffbe2', undefined, true );

}

// Colours of the Jelly Cobra
export const COBRA = { b: '#1546c4', sheen: '#9fc0ff', w: '#f6f7fb', d: '#101116', chrome: '#dfe4ec', grey: '#8b909b', wood: '#b4532a', jelly: '#58e04a' };

// Its skin with the two stripes and the scoop, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen.
// Sections as in rhabarber: point 4 is the crest of the wings
export function cobraSkin( { shell, add, gloss, slab, box }, front ) {

	const { b, sheen, w, d } = COBRA, tub = [ 0.46, 0.42, 0, 0.4 ], waist = [ 0.53, 0.18, 0.575, 0.3, 0.59, 0.46, 0.57, 0.6, 0.51, 0.655 ], hip = [ 0.53, 0.18, 0.62, 0.3, 0.637, 0.46, 0.61, 0.625, 0.52, 0.7 ];
	const all = [
		[ 1.21, 0.2, 0.28, 0.28, 0.33, 0.3, 0.42, 0.28, 0.495, 0.22, 0.535, 0.12, 0.553, 0, 0.56 ],
		[ 1.12, 0.36, 0.23, 0.46, 0.31, 0.475, 0.42, 0.455, 0.53, 0.38, 0.583, 0.24, 0.59, 0, 0.6 ],
		[ 0.99, 0.5, 0.19, 0.58, 0.3, 0.592, 0.44, 0.56, 0.57, 0.47, 0.632, 0.3, 0.62, 0, 0.635 ],
		[ 0.82, 0.54, 0.18, 0.625, 0.3, 0.638, 0.46, 0.6, 0.61, 0.49, 0.678, 0.32, 0.652, 0, 0.668 ],
		[ 0.6, 0.54, 0.18, 0.61, 0.3, 0.62, 0.46, 0.585, 0.605, 0.49, 0.675, 0.34, 0.675, 0, 0.7 ],
		[ 0.38, 0.53, 0.18, 0.575, 0.3, 0.588, 0.46, 0.565, 0.595, 0.5, 0.665, 0.37, 0.695, 0, 0.722 ],
		[ 0.15, ...waist, 0.44, 0.69, 0, 0.73 ],
		[ 0.145, ...waist, ...tub ], [ - 0.5, ...hip, ...tub ],
		[ - 0.505, ...hip, 0.4, 0.725, 0, 0.735 ],
		[ - 0.67, 0.54, 0.18, 0.65, 0.3, 0.668, 0.46, 0.632, 0.65, 0.53, 0.735, 0.36, 0.735, 0, 0.74 ],
		[ - 0.88, 0.52, 0.22, 0.625, 0.32, 0.645, 0.46, 0.61, 0.635, 0.51, 0.712, 0.34, 0.712, 0, 0.718 ],
		[ - 1.08, 0.46, 0.27, 0.56, 0.34, 0.578, 0.46, 0.55, 0.59, 0.46, 0.65, 0.3, 0.66, 0, 0.667 ],
		[ - 1.21, 0.38, 0.32, 0.46, 0.37, 0.475, 0.46, 0.45, 0.545, 0.38, 0.582, 0.24, 0.592, 0, 0.597 ],
	], sections = front ? all.slice( 0, 7 ) : all;
	const ribs = shell( sections, ( i, j ) => i > 5 && i < 9 && j > 3 ? d : b, b, sheen, 34 );
	// Two white stripes with a line of blue in between, lying on the skin
	const at = ( rib, x ) => { const [ p, q ] = [ rib[ 5 ], rib[ 6 ] ]; return [ x, q[ 1 ] + ( p[ 1 ] - q[ 1 ] ) * Math.min( 1, x / p[ 0 ] ) + 0.004, rib[ 2 ][ 2 ] ]; }, points = [];
	for ( let i = 0; i < ribs.length - 1; i ++ ) if ( i < 6 || i > 8 ) for ( const s of [ - 1, 1 ] ) {

		const [ p, q, r, t ] = [ at( ribs[ i ], 0.016 ), at( ribs[ i ], 0.118 ), at( ribs[ i + 1 ], 0.118 ), at( ribs[ i + 1 ], 0.016 ) ].map( ( [ x, y, z ] ) => new THREE.Vector3( x * s, y, z ) );
		points.push( ...( s > 0 ? [ p, q, r, p, r, t ] : [ p, r, q, p, t, r ] ) );

	}
	gloss( add( new THREE.BufferGeometry().setFromPoints( points ), w, 0, 0, 0 ), '#ffffff', 34 ).material.side = THREE.DoubleSide;
	// Scoop on the bonnet, open at the front
	gloss( slab( 0.25, [ [ 0.66, 0.69 ], [ 0.67, 0.742 ], [ 0.6, 0.755 ], [ 0.3, 0.75 ], [ 0.2, 0.722 ], [ 0.2, 0.69 ] ], w ), '#ffffff', 34 );
	box( 0.21, 0.036, 0.012, 0, 0.718, 0.667, d ); box( 0.018, 0.004, 0.4, 0, 0.7545, 0.45, b );
	return ribs;

}

// Colours of the Le Mints GT
export const MINT = { b: '#7cc9ea', sheen: '#ffffff', o: '#ff6a1c', w: '#fbfbf7', d: '#121318', line: '#1a1c24', mesh: '#3a3e48', silver: '#c3c9d3' };

// The six in its white circle, r wide, facing z. Everything on this car that has a front has one
const SIX = [ [ - 0.28, 0.38 ], [ - 0.16, 0.5 ], [ 0.16, 0.5 ], [ 0.28, 0.38 ], [ 0.28, 0.2 ], [ 0.1, 0.2 ], [ 0.1, 0.34 ], [ - 0.1, 0.34 ], [ - 0.1, 0.12 ], [ 0.16, 0.12 ], [ 0.28, 0 ], [ 0.28, - 0.38 ], [ 0.16, - 0.5 ], [ - 0.16, - 0.5 ], [ - 0.28, - 0.38 ] ];
function six( { add }, r, x, y, z ) {

	const g = add( new THREE.CircleGeometry( r + 0.006, 24 ), MINT.line, x, y, z ), at = ( [ a, c ] ) => new THREE.Vector2( a * r * 1.35, c * r * 1.35 ), shape = new THREE.Shape( SIX.map( at ) );
	shape.holes.push( new THREE.Path( [ [ - 0.1, - 0.04 ], [ 0.1, - 0.04 ], [ 0.1, - 0.34 ], [ - 0.1, - 0.34 ] ].map( at ) ) );
	add( new THREE.CircleGeometry( r, 24 ), MINT.w, 0, 0, 0.003, g ); add( new THREE.ShapeGeometry( shape ), MINT.d, 0, 0, 0.006, g );
	return g;

}

// Its skin with the orange stripe that spreads over the nose, from nose to tail or, for the driver's seat (cockpit.js), only up to
// the windscreen. Sections as in rhabarber: point 4 is the crest of the wings
export function mintSkin( k, front ) {

	const { shell, add, gloss, slab, box, strip } = k, { b, sheen, o, d, line, mesh } = MINT, glass = '#26303d', dark = '#171b23', lens = '#56606f';
	const all = [
		// A wedge: one straight line from the bonnet down to a low, sharp tip, the face runs back below it
		[ 1.45, 0.36, 0.285, 0.42, 0.305, 0.43, 0.335, 0.405, 0.36, 0.32, 0.375, 0.2, 0.38, 0, 0.383 ],
		[ 1.36, 0.5, 0.17, 0.555, 0.25, 0.56, 0.36, 0.535, 0.405, 0.43, 0.43, 0.28, 0.425, 0, 0.425 ],
		[ 1.0, 0.59, 0.14, 0.645, 0.3, 0.652, 0.45, 0.625, 0.57, 0.5, 0.605, 0.34, 0.572, 0, 0.575 ],
		[ 0.8, 0.6, 0.125, 0.652, 0.32, 0.66, 0.5, 0.632, 0.645, 0.52, 0.677, 0.36, 0.626, 0, 0.632 ],
		[ 0.56, 0.6, 0.125, 0.63, 0.32, 0.633, 0.52, 0.608, 0.66, 0.53, 0.695, 0.42, 0.68, 0, 0.7 ],
		[ 0.42, 0.6, 0.125, 0.617, 0.32, 0.618, 0.54, 0.6, 0.67, 0.545, 0.705, 0.465, 0.742, 0, 0.775 ],
		[ 0.04, 0.6, 0.125, 0.612, 0.32, 0.611, 0.555, 0.597, 0.68, 0.435, 0.87, 0.36, 0.905, 0, 0.925 ],
		[ - 0.1, 0.6, 0.125, 0.612, 0.32, 0.611, 0.56, 0.597, 0.69, 0.425, 0.885, 0.35, 0.918, 0, 0.938 ],
		[ - 0.42, 0.6, 0.125, 0.622, 0.33, 0.628, 0.58, 0.603, 0.718, 0.42, 0.862, 0.345, 0.892, 0, 0.91 ],
		[ - 0.8, 0.605, 0.125, 0.668, 0.34, 0.678, 0.58, 0.642, 0.75, 0.5, 0.79, 0.37, 0.785, 0, 0.793 ],
		[ - 1.1, 0.6, 0.16, 0.658, 0.37, 0.665, 0.57, 0.63, 0.73, 0.5, 0.758, 0.36, 0.745, 0, 0.75 ],
		// The tail ends in a point at the top, everything below runs forward again
		[ - 1.34, 0.565, 0.42, 0.61, 0.45, 0.622, 0.55, 0.598, 0.685, 0.49, 0.72, 0.35, 0.722, 0, 0.728 ],
		[ - 1.44, 0.51, 0.64, 0.555, 0.65, 0.572, 0.665, 0.558, 0.69, 0.475, 0.703, 0.34, 0.706, 0, 0.71 ],
	], sections = front ? all.slice( 0, 5 ) : all;
	const ribs = shell( sections, ( i, j ) => {

		if ( i < 2 && j < 2 ) return o;                                           // the nose is orange below the headlights
		if ( i < 2 && j === 3 ) return lens;
		if ( j === 3 && i > 4 && i < 8 ) return i > 6 ? b : glass;                // side windows
		if ( j === 5 && ( i === 4 || i === 5 ) || j === 4 && i === 4 ) return glass;   // windscreen
		if ( j === 5 && i === 8 ) return dark;                                    // rear window over the engine
		return b;

	}, b, sheen, 40 );
	// The stripe lies on the skin, with a dark line along both edges. Across the bonnet it is narrow, at the nose nearly as wide as the car
	const wide = [ 0.38, 0.35, 0.15, 0.13, 0.13 ], half = ( i ) => wide[ i ] ?? 0.13;
	const across = ( rib, w, up ) => {   // three points from the middle outwards

		const at = ( x ) => { for ( let j = 6; j > 3; j -- ) { const [ p, q ] = [ rib[ j ], rib[ j - 1 ] ]; if ( x <= q[ 0 ] ) return p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * ( x - p[ 0 ] ) / ( q[ 0 ] - p[ 0 ] ); } return rib[ 3 ][ 1 ]; }, z = rib[ 0 ][ 2 ];
		return [ 0, Math.min( w, rib[ 5 ][ 0 ] ), w ].map( ( x ) => [ x, at( x ) + up, z + ( z > 1.3 ? up : z < - 1.33 ? - up : 0 ) ] );

	};
	for ( const [ more, up, color ] of [ [ 0.009, 0.003, line ], [ 0, 0.006, o ] ] ) {

		const points = [], quad = ( p, q, r, t ) => { for ( const s of [ - 1, 1 ] ) { const [ e, f, g, h ] = [ p, q, r, t ].map( ( [ x, y, z ] ) => new THREE.Vector3( x * s, y, z ) ); points.push( ...( s > 0 ? [ e, f, g, e, g, h ] : [ e, g, f, e, h, g ] ) ); } };
		for ( let i = 0; i < ribs.length - 1; i ++ ) if ( i < 4 || i === 6 || i === 7 || i > 8 ) {

			const p = across( ribs[ i ], half( i ) + more, up ), q = across( ribs[ i + 1 ], half( i + 1 ) + more, up );
			quad( p[ 0 ], p[ 1 ], q[ 1 ], q[ 0 ] ); quad( p[ 1 ], p[ 2 ], q[ 2 ], q[ 1 ] );

		}
		const m = gloss( add( new THREE.BufferGeometry().setFromPoints( points ), color, 0, 0, 0 ), color === o ? '#ffe0b0' : '#444444', 40 ); m.material.side = THREE.DoubleSide;

	}
	// The bonnet: a raised spine between two hollows that let the hot air out, slits at its end
	gloss( slab( 0.25, [ [ 1.02, 0.565 ], [ 0.98, 0.598 ], [ 0.8, 0.65 ], [ 0.62, 0.702 ], [ 0.57, 0.7 ], [ 0.57, 0.565 ] ], o ), '#ffe0b0', 40 );
	for ( const s of [ - 1, 1 ] ) {

		slab( 0.012, [ [ 1.02, 0.565 ], [ 0.98, 0.6 ], [ 0.8, 0.652 ], [ 0.62, 0.7035 ], [ 0.57, 0.7015 ], [ 0.57, 0.565 ] ], line, s * 0.13 );
		const pit = add( new THREE.ShapeGeometry( new THREE.Shape( [ [ 0.14, 0.02 ], [ 0.31, 0.06 ], [ 0.27, 0.2 ], [ 0.14, 0.27 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x * s, y ) ) ) ).rotateX( - Math.PI / 2 ).scale( 1, 1, - 1 ), '#4f9fc4', 0, 0.666, 0.69 );
		pit.material.side = THREE.DoubleSide; pit.rotation.x = 0.264;
		box( 0.15, 0.012, 0.05, s * 0.3, 0.688, 0.585, d ).rotation.x = 0.15;

	}
	box( 0.13, 0.006, 0.05, 0, 0.7015, 0.61, d ).rotation.x = 0.2;
	const disc = six( k, 0.108, 0, 0.662, 0.785 ); disc.rotation.set( - Math.PI / 2 + 0.281, 0, 0 );
	return ribs;

}

// Colours of the Sublime SRT
export const ACID = { b: '#8fe000', sheen: '#fbffd0', d: '#16171b', matt: '#212227', mesh: '#3c3f47', silver: '#c9ced8', guard: '#ffd400', red: '#e01228' };

// Its skin with the black bonnet and the scoop, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen.
// Sections as in mintSkin: point 2 is the crease along the flank, point 3 the edge below the windows
export function acidSkin(k, front) {

	const { shell, box, slab, gloss, bundle } = k, { b, sheen, d, matt, mesh } = ACID, glass = '#20262e';
	const all = [
		// A face like a wall, the corners a little further back
		[1.56, 0.47, 0.17, 0.505, 0.22, 0.525, 0.36, 0.53, 0.515, 0.5, 0.55, 0.3, 0.578, 0, 0.585],
		[1.45, 0.57, 0.14, 0.605, 0.24, 0.617, 0.4, 0.607, 0.54, 0.56, 0.598, 0.36, 0.618, 0, 0.623],
		[1.05, 0.6, 0.13, 0.64, 0.28, 0.648, 0.51, 0.622, 0.62, 0.56, 0.655, 0.38, 0.662, 0, 0.668],
		[0.62, 0.6, 0.13, 0.625, 0.3, 0.63, 0.56, 0.602, 0.672, 0.545, 0.708, 0.42, 0.712, 0, 0.72],
		[0.25, 0.6, 0.13, 0.62, 0.3, 0.622, 0.565, 0.6, 0.682, 0.44, 0.882, 0.36, 0.918, 0, 0.938],
		[-0.12, 0.6, 0.13, 0.62, 0.3, 0.622, 0.565, 0.6, 0.69, 0.44, 0.902, 0.36, 0.938, 0, 0.955],
		[-0.52, 0.6, 0.13, 0.642, 0.32, 0.642, 0.58, 0.61, 0.728, 0.435, 0.886, 0.35, 0.922, 0, 0.938],
		// The hips: wider than the doors, and the window line climbs over them
		[-0.9, 0.6, 0.13, 0.668, 0.34, 0.672, 0.59, 0.636, 0.742, 0.52, 0.782, 0.4, 0.787, 0, 0.792],
		[-1.2, 0.6, 0.16, 0.655, 0.34, 0.66, 0.585, 0.622, 0.738, 0.52, 0.775, 0.4, 0.78, 0, 0.785],
		[-1.43, 0.58, 0.2, 0.622, 0.32, 0.628, 0.56, 0.602, 0.71, 0.51, 0.758, 0.38, 0.766, 0, 0.77],
		[-1.5, 0.53, 0.22, 0.57, 0.32, 0.58, 0.53, 0.565, 0.67, 0.48, 0.715, 0.35, 0.727, 0, 0.732],
	];
	const ribs = shell(front ? all.slice(0, 4) : all, (i, j) => {

		if (j === 3 && i === 3) return [b, glass];       // the pillar beside the windscreen, then the door window
		if (j === 3 && i === 4) return glass;
		if (i === 3 && j > 3) return glass;
		if (i === 6 && j === 5) return glass;
		return b;

	}, b, sheen, 46);
	// The bonnet: matt black, raised, open at the front. It breathes through the middle of it
	const top = [[1.27, 0.625], [1.27, 0.685], [1.21, 0.703], [1.05, 0.716], [0.75, 0.732], [0.63, 0.731], [0.63, 0.69]];
	slab(0.62, top, matt);
	for (const s of [-1, 1]) slab(0.06, top.map(([z, y], i) => [i < 3 ? z - 0.05 : z, i && i < 6 ? y - 0.022 : y]), matt, s * 0.34);
	box(0.54, 0.036, 0.012, 0, 0.66, 1.27, '#040406'); bundle([-1, 1].map((s) => brick(0.014, 0.036, 0.02, s * 0.1, 0.66, 1.272)), mesh);
	return ribs;

}

// Pulls both ends of a finished body into points, with everything on them. Per end: from and to say where along the car it begins and
// where it is all there, by height and by distance from the middle how far a place moves, as lists of kinks [m, m along the car].
// Never so far that the skin overtakes the wheel arch. Cuts every triangle at the kinks, so edges stay sharp and lamps lie flush. What has userData.stay is left alone
const SHARK = [
	// A brow above the slit with the lamps, everything below it draws back, and so do the corners
	{ from: 1.34, to: 1.5, height: [[0.17, -0.035], [0.385, 0.015], [0.53, 0.085], [0.585, 0.02], [0.63, -0.05]], aside: [[0, 0], [0.3, -0.025], [0.5, -0.1], [0.65, -0.115]] },
	// The tail is furthest back below the lights
	{ from: -1.26, to: -1.42, height: [[0.17, 0.08], [0.32, 0.03], [0.54, -0.075], [0.67, -0.02], [0.74, 0.04]], aside: [[0, 0], [0.34, 0.01], [0.55, 0.065], [0.66, 0.08]] },
];
// The Dumango: upright, only the corners go back
const HULK = [
	{ from: 1.37, to: 1.53, height: [[0.17, 0], [0.32, 0.02], [0.45, 0], [0.62, 0], [0.7, -0.035]], aside: [[0, 0], [0.3, -0.015], [0.46, -0.05], [0.57, -0.11]] },
	{ from: -1.44, to: -1.58, height: [[0.2, 0.02], [0.33, -0.015], [0.5, 0], [0.7, 0.01]], aside: [[0, 0], [0.35, 0.008], [0.52, 0.035], [0.62, 0.065]] },
];
// The Matcha GTea: a box, only a little bowed at both ends
const BOX = [
	{ from: 1.14, to: 1.299, height: [[0.25, 0], [0.7, 0]], aside: [[0, 0.012], [0.3, 0.004], [0.55, -0.03]] },
	{ from: -1.18, to: -1.288, height: [[0.25, 0.01], [0.6, 0]], aside: [[0, -0.01], [0.3, -0.004], [0.55, 0.025]] },
];
// The Stinggrape: a beak over the mouth, corners swept far back, a tail that is furthest back between lights and grilles
const RAY = [
	{ from: 1.1, to: 1.35, height: [[0.17, -0.03], [0.3, 0], [0.42, 0.06], [0.46, 0.03], [0.52, -0.02]], aside: [[0, 0], [0.27, -0.03], [0.5, -0.1], [0.62, -0.15]] },
	{ from: -1.2, to: -1.35, height: [[0.17, 0.05], [0.3, 0], [0.47, -0.05], [0.64, -0.015], [0.69, 0.02]], aside: [[0, 0], [0.3, 0.01], [0.62, 0.06]] },
];
// The Grapeshift: a round face, corners swept far back, a tail that droops
const OWL = [
	{ from: 1.12, to: 1.4, height: [[0.17, -0.02], [0.33, 0.02], [0.45, 0.02], [0.56, -0.03]], aside: [[0, 0], [0.3, -0.025], [0.48, -0.08], [0.64, -0.15]] },
	{ from: -1.16, to: -1.34, height: [[0.2, 0.05], [0.34, 0], [0.5, -0.045], [0.63, -0.02], [0.71, 0.05]], aside: [[0, 0], [0.26, 0.012], [0.45, 0.06], [0.62, 0.16]] },
];
// The Sour Lime GT: a snub nose with corners swept far back, a round tail
const FROG = [
	{ from: 1.03, to: 1.25, height: [[0.17, 0], [0.3, 0.025], [0.4, 0.005], [0.5, -0.04]], aside: [[0, 0], [0.28, -0.02], [0.46, -0.07], [0.62, -0.16]] },
	{ from: -1.05, to: -1.26, height: [[0.2, 0.04], [0.4, -0.01], [0.55, -0.02], [0.66, 0.02]], aside: [[0, 0], [0.28, 0.012], [0.46, 0.05], [0.62, 0.15]] },
];
// The Meringue S: a round nose, furthest forward above the lower intake, and a tail with a lip over the lights and a crease below the number plate
const WHISK = [
	{ from: 1.24, to: 1.45, height: [[0.18, 0.01], [0.235, 0], [0.345, 0.012], [0.41, 0.04], [0.47, 0.02], [0.55, -0.055]], aside: [[0, 0], [0.25, -0.015], [0.42, -0.06], [0.58, -0.135]] },
	{ from: -1.2, to: -1.46, height: [[0.24, 0.08], [0.345, -0.02], [0.43, -0.055], [0.47, -0.02], [0.6, 0.03], [0.71, 0.02], [0.78, -0.035]], aside: [[0, 0], [0.28, 0.008], [0.45, 0.05], [0.57, 0.14]] },
];
// How far such an end moves a point
const along = (list, v) => { const n = list.findIndex(([at]) => at > v); if (n < 1) return (n ? list.at(-1) : list[0])[1]; const [a, p] = list[n - 1], [c, q] = list[n]; return p + (q - p) * (v - a) / (c - a); };
const shifted = ({ from, to, height, aside }, [x, y, z]) => [x, y, z + Math.min(1, Math.max(0, (z - from) / (to - from))) * (along(height, y) + along(aside, Math.abs(x)))];
// Cuts a flat piece in two where far( point ) changes its sign: [the part below 0, the part above], either may be empty
function slice(piece, far) {

	const d = piece.map(far), low = [], high = [];
	let least = Infinity, most = -Infinity;
	for (const x of d) { if (x < least) least = x; if (x > most) most = x; }
	if (most < 1e-5) return [piece, []];
	if (least > -1e-5) return [[], piece];
	piece.forEach((v, i) => {

		const n = (i + 1) % piece.length;
		if (d[i] <= 0) low.push(v);
		if (d[i] >= 0) high.push(v);
		if (d[i] * d[n] < 0) { const m = v.map((c, j) => c + (piece[n][j] - c) * d[i] / (d[i] - d[n])); low.push(m); high.push(m); }

	});
	return [low, high];

}
const fan3 = (piece) => piece.slice(2).map((v, i) => [piece[0], piece[i + 1], v]);

// Cuts openings into the flat end of a skin at z. They are convex, [x, y] anticlockwise
function punch(m, z, openings) {

	const p = m.geometry.attributes.position, out = [];
	for (let i = 0; i < p.count; i += 3) {

		const tri = [0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]);
		let left = [tri];
		if (tri.every((v) => Math.abs(v[2] - z) < 1e-5)) for (const o of openings) left = left.flatMap((piece) => {

			const keep = [];
			o.forEach(([x, y], n) => {

				if (!piece.length) return;
				const [u, w] = o[(n + 1) % o.length], [outside, inside] = slice(piece, (v) => (u - x) * (v[1] - y) - (w - y) * (v[0] - x));
				if (outside.length) keep.push(outside);
				piece = inside;

			});
			return keep;

		});
		out.push(...left.flatMap(fan3).flat());

	}
	m.geometry.dispose(); m.geometry = new THREE.BufferGeometry().setFromPoints(out.map((v) => new THREE.Vector3(...v)));

}

// What lies behind such an opening: walls from one z to the other and a bottom
function tub({ add, plate }, o, from, to, color) {

	add(new THREE.BufferGeometry().setFromPoints(o.flatMap((p, i) => { const q = o[(i + 1) % o.length], [e, f, g, h] = [[p, from], [q, from], [q, to], [p, to]].map(([[x, y], z]) => new THREE.Vector3(x, y, z)); return [e, f, g, e, g, h]; })), color, 0, 0, 0).material.side = THREE.DoubleSide;
	plate(o, to - (to < from ? 0.012 : 0), color);

}
export const mirrored = (o) => o.map(([x, y]) => [-x, y]).reverse();

// The triangles of a skin with their normals. Kept, because every line of a drawing is cut out of the same skin
const FACETS = new WeakMap();
function facets(geo) {

	if (FACETS.has(geo)) return FACETS.get(geo);
	const p = geo.attributes.position, all = [];
	for (let i = 0; i < p.count; i += 3) {

		const tri = [0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]), [u, v, w] = tri.map((q) => new THREE.Vector3(...q));
		all.push({ tri, n: v.sub(u).cross(w.sub(u)).normalize() });

	}
	FACETS.set(geo, all);
	return all;

}

// Paint on a skin made by shell, on both sides: the part of it where all far( point ) are below 0, lifted by m
function decal({ add }, skin, color, lift, far) {

	const out = [], off = (f, [a, b, c]) => f(a) > -1e-5 && f(b) > -1e-5 && f(c) > -1e-5 && !(f(a) < 1e-5 && f(b) < 1e-5 && f(c) < 1e-5);   // as slice sees it, but without making anything
	for (const { tri, n: up } of facets(skin.geometry)) {

		if (far.some((f) => off(f, tri))) continue;   // nearly all of them
		let piece = tri;
		for (const f of far) if (piece.length) piece = slice(piece, f)[0];
		if (piece.length < 3) continue;
		const n = up.clone().multiplyScalar(lift);
		out.push(...fan3(piece).flat().map(([x, y, z]) => new THREE.Vector3(x, y, z).add(n)));

	}
	return add(new THREE.BufferGeometry().setFromPoints(out), color, 0, 0, 0);

}
// For decal: inside this convex outline, seen along the third axis. a, b: 0 is the distance from the middle, 1 the height, 2 along the car. signed: 0 tells left from right
const within = (points, a, b, signed = a > 0) => {

	const turn = Math.sign(points.reduce((sum, [x, y], i) => { const [u, w] = points[(i + 1) % points.length]; return sum + x * w - u * y; }, 0));
	return points.map(([x, y], i) => { const [u, w] = points[(i + 1) % points.length]; return (v) => -turn * ((u - x) * (v[b] - y) - (w - y) * ((signed ? v[a] : Math.abs(v[0])) - x)); });

};

function sharpen(body, ends) {

	const split = (tris, axis, at) => {

		const out = [], far = (v) => v[axis] - at;
		for (const tri of tris) {

			const a = far(tri[0]), b = far(tri[1]), c = far(tri[2]);
			if ((a < 1e-5 && b < 1e-5 && c < 1e-5) || (a > -1e-5 && b > -1e-5 && c > -1e-5)) out.push(tri);   // nothing to cut
			else for (const piece of slice(tri, far)) out.push(...fan3(piece));

		}
		return out;

	};
	const still = (m) => m !== body && (m.userData.stay || still(m.parent)), v = new THREE.Vector3();
	body.updateMatrixWorld(true);
	const out = body.matrixWorld.clone().invert(), meshes = [];
	body.traverse((m) => { if (m.isMesh && !still(m)) meshes.push(m); });
	for (const m of meshes) {

		const to = out.clone().multiply(m.matrixWorld), g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position;
		let tris = Array.from({ length: p.count / 3 }, (_, i) => [0, 1, 2].map((j) => v.fromBufferAttribute(p, i * 3 + j).applyMatrix4(to).toArray())), hit = false;
		for (const end of ends) {

			const { from, to: full, height, aside } = end;
			const way = Math.sign(full - from);
			if (!tris.some((tri) => tri.some(([, , z]) => (z - from) * way > 0))) continue;
			hit = true;
			for (const z of [from, full]) tris = split(tris, 2, z);
			const near = tris.filter((tri) => tri.some(([, , z]) => (z - from) * way > 1e-5)), rest = tris.filter((tri) => !tri.some(([, , z]) => (z - from) * way > 1e-5));
			let cut = near;
			for (const [y] of height) cut = split(cut, 1, y);
			for (const [x] of aside) for (const s of x ? [-1, 1] : [1]) cut = split(cut, 0, x * s);
			tris = rest.concat(cut.map((tri) => tri.map((v) => shifted(end, v))));

		}
		if (!hit) continue;
		const back = to.invert(), shape = new THREE.BufferGeometry().setFromPoints(tris.flat().map((q) => new THREE.Vector3(...q).applyMatrix4(back)));
		shape.computeVertexNormals(); m.geometry.dispose(); m.geometry = shape;

	}

}

// A gummy bear with horns, h high, seen from the side of the car
export function imp({ add }, h, x, y, z, yaw, color) {

	const g = new THREE.Shape([[-0.12, -0.5], [-0.3, -0.42], [-0.22, -0.2], [-0.42, -0.02], [-0.3, 0.06], [-0.24, 0.22], [-0.38, 0.5], [-0.12, 0.34], [0.12, 0.34], [0.38, 0.5], [0.24, 0.22], [0.3, 0.06], [0.42, -0.02], [0.22, -0.2], [0.3, -0.42], [0.12, -0.5]].map(([a, c]) => new THREE.Vector2(a * h, c * h)));
	const m = add(new THREE.ShapeGeometry(g), color, x, y, z); m.rotation.y = yaw;
	for (const s of [-1, 1]) add(new THREE.CircleGeometry(h * 0.055, 6), ACID.b, s * h * 0.1, h * 0.16, 0.003, m);
	return m;

}

// Colours of the Dumango
export const STEEL = { b: '#7c8083', sheen: '#e6eef8', d: '#131418', matt: '#1f2025', mesh: '#3b3d45', silver: '#c9ced8', red: '#e3142c', fruit: '#ffb020', cheek: '#ff5a2a', leaf: '#3fae3a' };

// Its skin, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen. Sections as in familie
export function dumangoSkin(k, front) {

	const { shell, slab, box, gloss, body, bundle } = k, { b, sheen, d, mesh } = STEEL, glass = '#262b35', dark = '#15181f';
	const all = [
		[1.58, 0.5, 0.19, 0.555, 0.24, 0.575, 0.42, 0.57, 0.61, 0.5, 0.67, 0.3, 0.698, 0, 0.703],
		[1.48, 0.575, 0.16, 0.62, 0.24, 0.63, 0.44, 0.615, 0.64, 0.54, 0.712, 0.34, 0.735, 0, 0.738],
		[1.05, 0.6, 0.16, 0.645, 0.3, 0.65, 0.53, 0.625, 0.725, 0.56, 0.785, 0.38, 0.8, 0, 0.798],
		[0.72, 0.6, 0.16, 0.628, 0.3, 0.632, 0.56, 0.61, 0.775, 0.57, 0.825, 0.46, 0.85, 0, 0.87],
		[0.54, 0.6, 0.16, 0.62, 0.3, 0.625, 0.57, 0.604, 0.797, 0.575, 0.838, 0.49, 0.93, 0, 0.965],
		[0.08, 0.6, 0.16, 0.62, 0.3, 0.622, 0.585, 0.602, 0.818, 0.505, 1.055, 0.43, 1.112, 0, 1.142],
		[-0.36, 0.6, 0.16, 0.62, 0.3, 0.622, 0.6, 0.602, 0.832, 0.49, 1.085, 0.42, 1.143, 0, 1.17],
		[-0.78, 0.6, 0.16, 0.634, 0.32, 0.634, 0.61, 0.606, 0.846, 0.488, 1.08, 0.41, 1.138, 0, 1.165],
		[-1.2, 0.6, 0.17, 0.645, 0.34, 0.642, 0.62, 0.606, 0.862, 0.49, 1.05, 0.4, 1.112, 0, 1.138],
		[-1.42, 0.595, 0.19, 0.635, 0.34, 0.632, 0.62, 0.598, 0.868, 0.492, 1.015, 0.4, 1.08, 0, 1.105],
		[-1.56, 0.575, 0.21, 0.615, 0.32, 0.62, 0.57, 0.592, 0.76, 0.51, 0.822, 0.4, 0.83, 0, 0.835],
		[-1.62, 0.555, 0.22, 0.595, 0.3, 0.605, 0.5, 0.59, 0.715, 0.51, 0.768, 0.38, 0.778, 0, 0.78],
	];
	const from = body.children.length;
	const ribs = shell(front ? all.slice(0, 4) : all, (i, j) => {

		if (j === 3 && i > 3 && i < 8) return i > 5 ? dark : glass;   // side windows, darker for the back seats
		if (j === 5 && (i === 3 || i === 4)) return glass;            // windscreen
		if (j > 3 && i === 9) return dark;                            // rear window
		return b;

	}, b, sheen, 46);
	const skin = body.children.slice(from).find((m) => m.material.color.getHexString() === new THREE.Color(b).getHexString());
	// The bonnet: a scoop in the middle, a vent on either side of it
	for (const [w, x, drop] of [[0.34, 0, 0], [0.06, 0.19, 0.016], [0.06, -0.19, 0.016]]) gloss(slab(w, [[1.2, 0.76], [1.19, 0.824 - drop], [1.1, 0.838 - drop], [0.84, 0.862 - drop], [0.74, 0.852], [0.8, 0.8]], b, x), sheen, 46);
	box(0.31, 0.03, 0.012, 0, 0.806, 1.194, '#050507'); bundle([-0.1, 0, 0.1].map((x) => brick(0.005, 0.03, 0.006, x, 0.806, 1.202)), mesh);
	decal(k, skin, d, 0.003, [...within([[0.27, 0.94], [0.44, 0.97], [0.42, 0.9], [0.29, 0.875]], 0, 2), (v) => 0.6 - v[1]]);
	return { ribs, skin };

}
// A mango with a red cheek and a leaf, h high, looking along z or turned by yaw. A sticker, so it is nearly flat
export function mango({ add }, h, x, y, z, yaw = 0) {

	const g = add(new THREE.SphereGeometry(h * 0.42, 14, 10), STEEL.fruit, x, y, z); g.scale.set(1.12, 0.86, 0.16); g.rotation.set(0, yaw, 0.35, 'YXZ');
	const cheek = add(new THREE.SphereGeometry(h * 0.3, 12, 8), STEEL.cheek, h * 0.13, h * 0.07, h * 0.16, g); cheek.scale.set(0.9, 0.95, 0.95);
	add(new THREE.SphereGeometry(h * 0.07, 8, 6), '#fff3c4', -h * 0.2, h * 0.17, h * 0.33, g);
	add(new THREE.CylinderGeometry(h * 0.03, h * 0.03, h * 0.16, 5), '#6b4a22', h * 0.02, h * 0.46, 0, g);
	const leaf = add(new THREE.SphereGeometry(h * 0.2, 8, 6), STEEL.leaf, h * 0.2, h * 0.52, 0, g); leaf.scale.set(1, 0.42, 0.6); leaf.rotation.z = 0.35;
	return g;

}

// Colours of the Matcha GTea: olive, and matt. long: the short car looked too squat at first, so all of it is that much longer than drawn (the user's wish), low: m it sits lower
export const TEA = { long: 1.12, low: 0.025, b: '#5f6637', sheen: '#23261a', d: '#17181a', matt: '#232427', silver: '#b9bec6', red: '#d8202a', leaf: '#8fd043', cup: '#f3efe2' };

// Its skin, from nose to tail or, for the driver's seat (booths.js), only up to the windscreen. Sections as in familie
export function teaSkin(k, front) {

	const { shell, body } = k, { b, sheen, matt } = TEA;
	const all = [
		[1.16, 0.5, 0.29, 0.535, 0.37, 0.545, 0.5, 0.535, 0.635, 0.505, 0.662, 0.3, 0.67, 0, 0.674],
		[1.08, 0.52, 0.26, 0.55, 0.37, 0.56, 0.53, 0.546, 0.657, 0.514, 0.685, 0.32, 0.694, 0, 0.698],
		[0.72, 0.53, 0.24, 0.56, 0.37, 0.569, 0.545, 0.55, 0.69, 0.517, 0.718, 0.36, 0.73, 0, 0.736],
		[0.42, 0.53, 0.24, 0.56, 0.37, 0.569, 0.552, 0.55, 0.71, 0.517, 0.742, 0.46, 0.76, 0, 0.778],
		[0.35, 0.53, 0.24, 0.56, 0.37, 0.569, 0.554, 0.55, 0.714, 0.515, 0.76, 0.462, 0.8, 0, 0.82],
		[0.01, 0.53, 0.24, 0.56, 0.37, 0.569, 0.558, 0.55, 0.722, 0.455, 0.985, 0.412, 1.022, 0, 1.042],
		[-0.4, 0.53, 0.24, 0.56, 0.37, 0.569, 0.562, 0.55, 0.728, 0.455, 0.998, 0.412, 1.036, 0, 1.058],
		[-0.8, 0.53, 0.24, 0.56, 0.37, 0.569, 0.566, 0.548, 0.73, 0.455, 0.975, 0.412, 1.014, 0, 1.036],
		[-1.07, 0.53, 0.25, 0.558, 0.37, 0.564, 0.566, 0.542, 0.668, 0.515, 0.692, 0.46, 0.698, 0, 0.702],
		[-1.13, 0.52, 0.27, 0.55, 0.37, 0.556, 0.56, 0.535, 0.645, 0.505, 0.664, 0.44, 0.67, 0, 0.674],
		[-1.15, 0.5, 0.29, 0.535, 0.38, 0.543, 0.55, 0.525, 0.622, 0.49, 0.64, 0.42, 0.645, 0, 0.648],
	].map(([z, ...rest]) => [z * TEA.long, ...rest]);
	const from = body.children.length;
	const ribs = shell(front ? all.slice(0, 4) : all, (i, j) => j === 5 && i === 4 ? '#262c30' : j === 5 && i === 7 ? matt : b, b, sheen, 5);
	const of = (color) => body.children.slice(from).find((m) => m.material.color.getHexString() === new THREE.Color(color).getHexString());
	return { ribs, skin: of(b), frame: of(matt) };

}

// A cup of tea with a leaf in it, h high, looking along z. yaw: PI for the driver
export function teacup({ add }, h, x, y, z, yaw = 0, parent) {

	const g = add(new THREE.CylinderGeometry(h * 0.5, h * 0.3, h * 0.6, 12), TEA.cup, x, y, z, parent); g.scale.z = 0.3; g.rotation.y = yaw;
	add(new THREE.TorusGeometry(h * 0.17, h * 0.055, 5, 10), TEA.cup, h * 0.5, h * 0.03, 0, g);
	const leaf = add(new THREE.SphereGeometry(h * 0.26, 8, 6), TEA.leaf, -h * 0.08, h * 0.45, 0, g); leaf.scale.set(0.5, 1.1, 0.7); leaf.rotation.z = -0.5;
	return g;

}

// Neon below a car, w wide and l long (between the outer edges of the body): tubes along both sills and their glow on the road, a picture laid over it (added to it, it would turn white on a violet road by day), drawn after the road but before the car, otherwise it covers the bottom of the tyres,
// not a light, which would cost far more. On the root, because it lies on the road whatever the body does; view.js puts it out in the air (`neon`)
let halo;
function underglow({ root, body }, color, w, l, y) {

	const N = 32;
	halo ??= (() => {

		const data = new Uint8Array(N * N * 4), far = (i) => Math.max(0, (Math.abs(i + 0.5 - N / 2) / (N / 2) - 0.42) / 0.58);   // even below the car, fading beyond its edges
		for (let i = 0; i < N * N; i++) data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - Math.hypot(far(i % N), far(Math.floor(i / N)))) ** 1.6)], i * 4);
		const t = new THREE.DataTexture(data, N, N);
		t.needsUpdate = true;
		return t;

	})();
	const glow = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.5, l + 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, map: halo, opacity: 0.85, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
	glow.name = 'neon'; glow.position.y = 0.03;
	root.add(glow);
	for (const s of [-1, 1]) {

		const tube = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, l * 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45) }));
		tube.position.set(s * (w / 2 - 0.05), y, 0);
		body.add(tube);

	}

}

// The sign of the horns, as in the picture from the user: a black hand with a white rim, as flat shapes, [color, layer, points], higher
// layers over lower ones. Points go from -0.29 to 0.29 across and from 0 to 1 up
export const HAND = (() => {

	const list = [], at = ([x, y]) => [(x - 389) / 406, (583 - y) / 406], shape = (color, layer, points) => list.push([color, layer, points.map(at)]);
	const round = (color, layer, [ax, ay], [bx, by], r) => { const a = Math.atan2(by - ay, bx - ax), end = (x, y, from) => Array.from({ length: 9 }, (_, i) => [x + Math.cos(from + i * Math.PI / 8) * r, y + Math.sin(from + i * Math.PI / 8) * r]); shape(color, layer, [...end(bx, by, a - Math.PI / 2), ...end(ax, ay, a + Math.PI / 2)]); };
	const palm = [[286, 420], [492, 405], [492, 515], [452, 570], [318, 570], [286, 517]], fingers = [[[287, 271], [312, 425], 26], [[482, 233], [468, 420], 28], [[356, 341], [360, 420], 24], [[412, 333], [412, 420], 24]], white = '#f7f6f0', black = '#0b0b0d';
	shape(white, 0, [[273, 412], [505, 395], [505, 522], [460, 583], [310, 583], [273, 522]]); for (const [a, b, r] of fingers) round(white, 0, a, b, r + 13);
	shape(black, 1, palm); for (const [a, b, r] of fingers) round(black, 1, a, b, r);
	// The thumb across, with a line all round
	round(white, 2, [371, 436], [462, 436], 33); shape(white, 2, [[440, 403], [492, 403], [492, 519], [434, 469]]);
	round(black, 3, [371, 436], [462, 436], 26); shape(black, 3, [[440, 410], [492, 410], [492, 509], [440, 462]]);
	return list;

})();

// It laid onto a skin. place: where a point of it goes, axes: those of the car it lies in, far: what else has to be true
function horns(k, skin, place, axes, far) {

	for (const [color, layer, points] of HAND) decal(k, skin, color, 0.0125 + layer * 0.002, [...within(points.map((p) => place(...p)), ...axes, true), far]);

}

// The big one on the bonnet, upright for whoever stands in front of it
export const teaHorns = (k, skin) => horns(k, skin, (u, v) => [u * 0.66, 1.205 - v * 0.66], [0, 2], (v) => 0.66 - v[1]);

// Letters on its grille and its tail: G and T, the rest is the leaf. h high, dir: -1 to be read from behind
function initials({ bundle, add, gloss }, h, x, y, z, dir, color) {

	const t = h * 0.2, w = h * 0.72, at = (u, v, a, c) => brick(a, c, 0.008, x + dir * u, y + v, z);
	bundle([at(-w * 1.1, h / 2 - t / 2, w, t), at(-w * 1.1, -h / 2 + t / 2, w, t), at(-w * 1.6 + t / 2, 0, t, h), at(-w * 0.6 - t / 2, -h * 0.22, t, h * 0.5), at(-w * 0.8, 0, w * 0.4, t), at(0.12 * w, h / 2 - t / 2, w * 1.05, t), at(0.12 * w, 0, t, h)], color);
	const leaf = add(new THREE.SphereGeometry(h * 0.5, 8, 6), TEA.leaf, x + dir * w * 1.25, y, z); leaf.scale.set(0.5, 1, 0.25); leaf.rotation.z = -dir * 0.6;

}

// Colours of the Stinggrape
export const VINE = { b: '#450f86', sheen: '#a884e6', d: '#121218', carbon: '#1e1f27', mesh: '#3c3f4a', silver: '#c6ccd8', red: '#ff2238', leaf: '#4fc03a' };

// Its skin, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen. Sections as in mintSkin: point 4 is
// the crest of the wings. Returns ribs and the painted part, for decal
export function vineSkin(k, front) {

	const { shell, gloss, body } = k, { b, sheen, d, carbon } = VINE, glass = '#23242f';
	const all = [
		[1.4, 0.5, 0.17, 0.56, 0.22, 0.58, 0.34, 0.57, 0.425, 0.45, 0.46, 0.25, 0.46, 0, 0.455],
		[1.3, 0.56, 0.15, 0.615, 0.24, 0.625, 0.38, 0.605, 0.49, 0.48, 0.525, 0.3, 0.505, 0, 0.5],
		[1.05, 0.6, 0.14, 0.64, 0.28, 0.648, 0.44, 0.622, 0.58, 0.51, 0.62, 0.34, 0.575, 0, 0.57],
		[0.8, 0.6, 0.13, 0.645, 0.3, 0.652, 0.48, 0.628, 0.645, 0.52, 0.68, 0.36, 0.625, 0, 0.622],
		[0.56, 0.6, 0.13, 0.625, 0.3, 0.628, 0.5, 0.602, 0.655, 0.53, 0.69, 0.44, 0.672, 0, 0.69],
		[0.42, 0.6, 0.13, 0.612, 0.3, 0.612, 0.52, 0.594, 0.662, 0.54, 0.705, 0.47, 0.738, 0, 0.765],
		[0.02, 0.6, 0.13, 0.606, 0.3, 0.606, 0.54, 0.59, 0.682, 0.44, 0.875, 0.35, 0.913, 0, 0.932],
		[-0.18, 0.6, 0.13, 0.612, 0.31, 0.612, 0.55, 0.594, 0.7, 0.43, 0.876, 0.345, 0.916, 0, 0.936],
		[-0.44, 0.6, 0.13, 0.628, 0.32, 0.632, 0.56, 0.606, 0.728, 0.455, 0.838, 0.345, 0.88, 0, 0.898],
		// The hips
		[-0.86, 0.6, 0.13, 0.668, 0.34, 0.678, 0.56, 0.645, 0.728, 0.53, 0.778, 0.33, 0.785, 0, 0.798],
		[-1.15, 0.6, 0.15, 0.662, 0.35, 0.67, 0.55, 0.638, 0.71, 0.52, 0.748, 0.32, 0.735, 0, 0.74],
		[-1.36, 0.585, 0.17, 0.63, 0.3, 0.645, 0.48, 0.628, 0.66, 0.51, 0.7, 0.32, 0.692, 0, 0.695],
		[-1.42, 0.56, 0.17, 0.6, 0.28, 0.625, 0.46, 0.612, 0.645, 0.49, 0.682, 0.32, 0.678, 0, 0.68],
	];
	const from = body.children.length;
	const ribs = shell(front ? all.slice(0, 5) : all, (i, j) => {

		if (j === 3 && (i === 5 || i === 6)) return glass;
		if (j === 3 && i === 7) return [glass, b];                                  // the window ends in a tip that points back
		if (j === 5 && (i === 4 || i === 5) || j === 4 && i === 4) return glass;   // windscreen
		if (j === 5 && i === 8) return glass;                                      // over the engine
		return b;

	}, b, sheen, 60);
	const skin = body.children.slice(from).find((m) => m.material.color.getHexString() === new THREE.Color(b).getHexString());
	// The air from the big mouth comes out of the bonnet again
	decal(k, skin, d, 0.003, [...within([[0, 1.1], [0.17, 1.08], [0.24, 0.8], [0, 0.76]], 0, 2), (v) => 0.5 - v[1]]);
	gloss(k.slab(0.3, [[0.98, 0.592], [0.985, 0.6], [0.92, 0.622], [0.9, 0.612]], carbon), '#9aa0b4', 30);
	return { ribs, skin };

}

// A bunch of grapes with a leaf, h high, facing the driver of whatever stands in front of it (z forwards) or turned by yaw
export function grapes({ add }, h, x, y, z, turn = [0, 0], one = '#8f4bff', leaf = VINE.leaf) {

	const g = add(new THREE.CircleGeometry(h * 0.62, 16), '#14141b', x, y, z); g.rotation.set(turn[0], turn[1], 0, 'YXZ');
	for (const [a, c] of [[-0.24, 0.12], [0, 0.14], [0.24, 0.12], [-0.12, -0.1], [0.12, -0.1], [0, -0.32]]) add(new THREE.SphereGeometry(h * 0.14, 8, 6), one, a * h, c * h, h * 0.02, g).scale.z = 0.5;
	const l = add(new THREE.CircleGeometry(h * 0.17, 5), leaf, h * 0.08, h * 0.36, h * 0.05, g); l.scale.x = 1.5;
	return g;

}

// Colours of the Grapeshift
export const NIGHT = { b: '#e052e8', sheen: '#ffd9ff', u: '#7b45f0', d: '#17161c', carbon: '#23242c', w: '#fff6fb', r: '#ff2f3e', y: '#e9ff3a', gray: '#8b90a0', silver: '#b4b9c4' };

// A drawing on any mesh: lines [[p, q], …] w wide, or filled convex shapes. at( v ) turns a point of the car into [p, q], where: only
// where all of these are below 0. Everything of one colour becomes one mesh
export const outline = (points, w) => points.slice(1).map(([x1, y1], i) => {

	const [x0, y0] = points[i], l = Math.hypot(x1 - x0, y1 - y0), a = (x1 - x0) / l * w / 2, c = (y1 - y0) / l * w / 2;
	return [[x0 - a - c, y0 - c + a], [x0 - a + c, y0 - c - a], [x1 + a + c, y1 + c - a], [x1 + a - c, y1 + c + a]];

});
export function sketch(k, mesh, color, lift, shapes, at, ...where) {

	const parts = shapes.map((points) => {

		const turn = Math.sign(points.reduce((sum, [x, y], i) => { const [u, w] = points[(i + 1) % points.length]; return sum + x * w - u * y; }, 0));
		const m = decal(k, mesh, color, lift, [...points.map(([x, y], i) => { const [u, w] = points[(i + 1) % points.length]; return (v) => { const [p, q] = at(v); return -turn * ((u - x) * (q - y) - (w - y) * (p - x)); }; }), ...where]);
		m.removeFromParent(); m.material.dispose();
		return m.geometry;

	});
	return k.bundle(parts, color);

}
// Letters and doodles in chalk, 1 high, lines from the bottom left
const CHALK = {
	S: [0.55, [[0.55, 0.85], [0.3, 1], [0, 0.8], [0.08, 0.56], [0.48, 0.44], [0.55, 0.2], [0.25, 0], [0, 0.15]]], U: [0.58, [[0, 1], [0, 0.2], [0.18, 0], [0.4, 0], [0.58, 0.2], [0.58, 1]]], R: [0.58, [[0, 0], [0, 1], [0.4, 1], [0.56, 0.76], [0.4, 0.5], [0, 0.5]], [[0.28, 0.5], [0.58, 0]]],
	L: [0.48, [[0, 1], [0, 0], [0.48, 0]]], I: [0, [[0, 0], [0, 1]]], M: [0.75, [[0, 0], [0, 1], [0.375, 0.35], [0.75, 1], [0.75, 0]]], E: [0.5, [[0.5, 0], [0, 0], [0, 1], [0.5, 1]], [[0, 0.5], [0.42, 0.5]]], 1: [0.3, [[0, 0.75], [0.3, 1], [0.3, 0]]],
	N: [0.6, [[0, 0], [0, 1], [0.6, 0], [0.6, 1]]], O: [0.6, [[0.15, 0], [0, 0.3], [0.05, 0.85], [0.4, 1], [0.6, 0.7], [0.5, 0.1], [0.15, 0]]], A: [0.65, [[0, 0], [0.32, 1], [0.65, 0]], [[0.13, 0.38], [0.52, 0.38]]],
	P: [0.55, [[0, 0], [0, 1], [0.55, 0.78], [0, 0.42]]], H: [0.55, [[0, 0], [0, 1]], [[0.55, 0], [0.55, 1]], [[0, 0.5], [0.55, 0.5]]], 2: [0.55, [[0, 0.8], [0.25, 1], [0.55, 0.75], [0, 0], [0.55, 0]]], 4: [0.6, [[0.45, 0], [0.45, 1], [0, 0.33], [0.62, 0.33]]], ' ': [0.25],
	heart: [1, [[0.5, 0], [0, 0.6], [0.22, 0.95], [0.5, 0.7], [0.78, 0.95], [1, 0.6], [0.5, 0]]], star: [1, [[0.2, 0], [0.5, 1], [0.8, 0], [0, 0.62], [1, 0.62], [0.2, 0]]], crown: [1.1, [[0, 0], [0, 0.8], [0.28, 0.4], [0.55, 1], [0.82, 0.4], [1.1, 0.8], [1.1, 0], [0, 0]]],
	moon: [0.8, [[0.7, 0.95], [0.25, 0.9], [0, 0.5], [0.25, 0.1], [0.7, 0.05], [0.42, 0.3], [0.42, 0.7], [0.7, 0.95]]], arrow: [1.4, [[0, 0.5], [1.4, 0.5], [1.05, 0.9]], [[1.4, 0.5], [1.05, 0.1]]], bolt: [0.6, [[0.4, 1], [0, 0.45], [0.6, 0.55], [0.2, 0]]],
};
// text: a word or a list of doodles. Around x, from y upwards, h high, slanted
export const chalk = (text, x, y, h, w, slant = 0.1) => {

	const all = [...text].map((q) => CHALK[q]), wide = all.reduce((n, [l]) => n + l + 0.28, -0.28);
	let from = -wide / 2;
	return all.flatMap(([l, ...lines]) => { const shift = from; from += l + 0.28; return lines.flatMap((line) => outline(line.map(([a, c]) => [x + (shift + a + (c - 0.5) * slant) * h, y + c * h]), w)); });

};

// Its skin, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen. Sections as in mintSkin: point 4 is
// the crest of the wings. Returns ribs, the painted part, the black cabin and the glass, for decal and sketch
export function nightSkin(k, front) {

	const { shell, body, box, gloss } = k, { b, sheen, d } = NIGHT, glass = '#28303f';
	const all = [
		[1.42, 0.5, 0.19, 0.555, 0.25, 0.575, 0.36, 0.56, 0.45, 0.46, 0.51, 0.27, 0.535, 0, 0.545],
		[1.32, 0.575, 0.15, 0.622, 0.25, 0.63, 0.4, 0.61, 0.52, 0.5, 0.578, 0.33, 0.583, 0, 0.587],
		[1.08, 0.61, 0.14, 0.655, 0.28, 0.662, 0.46, 0.635, 0.615, 0.53, 0.66, 0.37, 0.632, 0, 0.635],
		[0.82, 0.61, 0.13, 0.66, 0.3, 0.667, 0.5, 0.642, 0.67, 0.54, 0.708, 0.38, 0.675, 0, 0.675],
		[0.52, 0.605, 0.13, 0.632, 0.3, 0.635, 0.52, 0.608, 0.685, 0.53, 0.724, 0.4, 0.71, 0, 0.71],
		[0.32, 0.6, 0.13, 0.612, 0.3, 0.614, 0.54, 0.592, 0.695, 0.53, 0.735, 0.44, 0.732, 0, 0.745],
		[0.2, 0.6, 0.13, 0.608, 0.3, 0.61, 0.55, 0.59, 0.702, 0.53, 0.745, 0.44, 0.79, 0, 0.822],
		[-0.16, 0.6, 0.13, 0.608, 0.3, 0.61, 0.565, 0.594, 0.72, 0.445, 0.92, 0.35, 0.965, 0, 0.985],
		[-0.42, 0.6, 0.13, 0.625, 0.32, 0.626, 0.575, 0.602, 0.735, 0.43, 0.925, 0.34, 0.972, 0, 0.992],
		// The hips, and a roof that falls all the way to the tail
		[-0.72, 0.605, 0.13, 0.665, 0.34, 0.672, 0.585, 0.635, 0.757, 0.45, 0.872, 0.33, 0.925, 0, 0.945],
		[-1.0, 0.605, 0.14, 0.672, 0.36, 0.68, 0.58, 0.642, 0.755, 0.5, 0.808, 0.33, 0.842, 0, 0.857],
		[-1.22, 0.595, 0.18, 0.65, 0.34, 0.658, 0.55, 0.63, 0.71, 0.5, 0.757, 0.33, 0.762, 0, 0.77],
		[-1.36, 0.555, 0.23, 0.605, 0.33, 0.62, 0.5, 0.602, 0.645, 0.49, 0.69, 0.33, 0.702, 0, 0.707],
	];
	const from = body.children.length;
	const ribs = shell(front ? all.slice(0, 6) : all, (i, j) => {

		if (j === 5 && i > 4 && i < 7) return glass;               // windscreen
		if (j === 3 && i === 6) return [b, glass];                 // the pillar, then the door window
		if (j === 3 && i === 7) return glass;
		if (j === 5 && (i === 9 || i === 10)) return glass;         // rear window
		return j > 2 && i > 5 && i < 11 ? d : b;

	}, b, sheen, 50);
	const of = (c) => body.children.slice(from).find((m) => m.material.color.getHexString() === new THREE.Color(c).getHexString()), skin = of(b), above = (v) => 0.5 - v[1], top = (v) => [v[0], v[2]];
	const both = (points) => [points, mirrored(points)];
	// Claws have torn the bonnet open, right through to the black below: a rim, then the wound
	for (const [m, color, lift] of [[0.016, NIGHT.u, 0.002], [0, d, 0.004]]) sketch(k, skin, color, lift, [[-0.27, 0.72, 1.26, 0.03], [-0.03, 0.6, 1.3, 0.035], [0.2, 0.7, 1.24, 0.03]].flatMap(([x, back, fore, w]) => {

		const mid = (back + fore) / 2, a = w + m;
		return [[[x - 0.05, back - m], [x + a, mid - 0.06], [x - a, mid]], [[x + a - 0.02, mid - 0.1], [x + 0.07, fore + m], [x - a, mid + 0.03]]];

	}), top, above);
	// The big outlet for the hot air, a smaller one on each side at the windscreen, slots over the wheels
	sketch(k, skin, '#0a0a0e', 0.006, [[[-0.2, 0.7], [0.2, 0.7], [0.15, 0.96], [-0.15, 0.96]], ...both([[0.3, 0.41], [0.44, 0.41], [0.46, 0.54], [0.33, 0.56]]), ...[0, 1, 2, 3].flatMap((i) => both([[0.5, 0.76 + i * 0.06], [0.615, 0.74 + i * 0.06], [0.615, 0.765 + i * 0.06], [0.5, 0.79 + i * 0.06]]))], top, above);
	gloss(k.slab(0.36, [[0.66, 0.66], [0.665, 0.702], [0.72, 0.712], [0.75, 0.7], [0.72, 0.66]], b), sheen, 50);
	for (const x of [-0.07, 0.07]) box(0.012, 0.012, 0.24, x, 0.672, 0.83, NIGHT.carbon).rotation.x = 0.12;
	return { ribs, skin, cabin: of(d), glass: of(glass) };

}

// Colours of the Sour Lime GT
export const LIME = { b: '#dcf51e', sheen: '#9aa84a', g: '#2fd24a', deep: '#0fae3e', d: '#17161c', carbon: '#23242c', mesh: '#3a3c46', w: '#fbfff0', r: '#ff2f3e', v: '#8a3ff0', blue: '#3f7bff', silver: '#b4b9c4' };

// Its skin, from nose to tail or, for the driver's seat (cockpit.js), only up to the windscreen. Sections as in mintSkin: point 4 is
// the crest of the wings, well above the bonnet in front. Returns ribs, the painted part and the glass, for decal and sketch
export function limeSkin(k, front) {

	const { shell, body } = k, { b, sheen, d, g, deep } = LIME, glass = '#28303f';
	const all = [
		[1.25, 0.47, 0.19, 0.54, 0.24, 0.56, 0.33, 0.53, 0.4, 0.43, 0.435, 0.24, 0.43, 0, 0.432],
		[1.17, 0.54, 0.16, 0.605, 0.25, 0.62, 0.37, 0.59, 0.475, 0.475, 0.53, 0.28, 0.482, 0, 0.485],
		[1.02, 0.585, 0.14, 0.638, 0.27, 0.65, 0.43, 0.618, 0.562, 0.5, 0.622, 0.31, 0.54, 0, 0.537],
		[0.88, 0.6, 0.13, 0.65, 0.29, 0.66, 0.46, 0.63, 0.61, 0.51, 0.67, 0.34, 0.585, 0, 0.578],
		[0.7, 0.6, 0.13, 0.65, 0.3, 0.656, 0.48, 0.625, 0.628, 0.52, 0.692, 0.38, 0.638, 0, 0.628],
		[0.52, 0.6, 0.13, 0.625, 0.3, 0.628, 0.5, 0.602, 0.634, 0.53, 0.697, 0.44, 0.694, 0, 0.705],
		[0.4, 0.6, 0.13, 0.61, 0.3, 0.612, 0.52, 0.592, 0.638, 0.535, 0.7, 0.462, 0.757, 0, 0.785],
		[0.06, 0.6, 0.13, 0.605, 0.3, 0.607, 0.54, 0.588, 0.645, 0.447, 0.9, 0.345, 0.95, 0, 0.972],
		[-0.3, 0.6, 0.13, 0.612, 0.31, 0.615, 0.55, 0.594, 0.66, 0.437, 0.906, 0.335, 0.967, 0, 0.99],
		// The hips, and a roof that falls in one line down to the tail
		[-0.56, 0.605, 0.13, 0.648, 0.33, 0.655, 0.565, 0.622, 0.688, 0.455, 0.862, 0.33, 0.918, 0, 0.94],
		[-0.78, 0.605, 0.13, 0.676, 0.35, 0.688, 0.575, 0.652, 0.704, 0.495, 0.798, 0.335, 0.838, 0, 0.858],
		[-1.0, 0.605, 0.16, 0.674, 0.36, 0.685, 0.565, 0.648, 0.692, 0.54, 0.738, 0.34, 0.738, 0, 0.75],
		[-1.17, 0.59, 0.2, 0.648, 0.35, 0.658, 0.525, 0.632, 0.645, 0.54, 0.686, 0.34, 0.688, 0, 0.694],
		[-1.26, 0.55, 0.25, 0.605, 0.35, 0.62, 0.48, 0.605, 0.59, 0.52, 0.64, 0.34, 0.655, 0, 0.66],
	];
	const from = body.children.length;
	const ribs = shell(front ? all.slice(0, 6) : all, (i, j) => j === 5 && (i === 5 || i === 6 || i === 9 || i === 10) ? glass : b, b, sheen, 60);   // windscreen and rear window, the others are cut out
	const of = (c) => body.children.slice(from).find((m) => m.material.color.getHexString() === new THREE.Color(c).getHexString()), skin = of(b), above = (v) => 0.4 - v[1], top = (v) => [v[0], v[2]];
	const both = (points) => [points, mirrored(points)];
	// Green runs up the bonnet and turns into arrows
	for (const s of [-1, 1]) for (const [x, z, bend, w] of [[0.25, 0.9, 0.03, 0.06], [0.36, 0.76, 0.05, 0.04]]) arrows(k, skin, [[x - bend, x > 0.3 ? 0.95 : 1.3], [x - bend * 0.6, x > 0.3 ? 0.9 : 1.08], [x, z]], w, (v) => [s * v[0], v[2]], above);
	// Two nostrils, louvres over the wheels, the filler cap on one side only
	sketch(k, skin, '#0a0a0e', 0.006, [...both([[0.07, 0.94], [0.19, 0.915], [0.185, 0.875], [0.09, 0.895]]), ...[0, 1, 2, 3].flatMap((i) => both([[0.475, 0.62 + i * 0.062], [0.6, 0.6 + i * 0.062], [0.6, 0.635 + i * 0.062], [0.475, 0.655 + i * 0.062]]))], top, above);
	return { ribs, skin, glass: of(glass) };

}
// A green band that ends in an arrow, with a dark edge and a line inside, on any skin. points: along its middle, w wide
function arrows(k, mesh, points, w, at, ...where) {

	const [p, q] = points.slice(-2), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dy = (q[1] - p[1]) / l;
	const head = (m, far) => [[q[0] + dx * (far + m * 1.6), q[1] + dy * (far + m * 1.6)], [q[0] - dx * m - dy * (w + m * 2), q[1] - dy * m + dx * (w + m * 2)], [q[0] - dx * m + dy * (w + m * 2), q[1] - dy * m - dx * (w + m * 2)]];
	return [
		sketch(k, mesh, LIME.d, 0.003, [...outline(points, w + 0.014), head(0.008, w * 1.5)], at, ...where),
		sketch(k, mesh, LIME.g, 0.0045, [...outline(points, w), head(0, w * 1.5)], at, ...where),
		sketch(k, mesh, LIME.deep, 0.006, outline(points.slice(0, 2), w * 0.45), at, ...where),
	];

}

// Colours of the Jawbreaker 77
export const JAW = { b: '#ffc81a', sheen: '#fff4c0', r: '#ff4a26', blue: '#1c62e0', sky: '#5cc3f2', g: '#45b82c', pink: '#ff4fa8', plum: '#8a3fd0', w: '#fdfdf8', d: '#14151b', steel: '#b9bec9' };

// Two sevens side by side, 1 high, around the middle, leaning forwards
const SEVENS = [ - 0.38, 0.38 ].map( ( x ) => [ [ - 0.33, 0.5 ], [ 0.36, 0.5 ], [ 0.36, 0.3 ], [ 0.05, - 0.5 ], [ - 0.2, - 0.5 ], [ 0.1, 0.27 ], [ - 0.33, 0.27 ] ].map( ( [ a, c ] ) => [ x + a + c * 0.12, c ] ) );

// Any other number: figures made of seven bars, the uprights in pieces so that they follow the flank
const SEVEN = [ 'abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg' ];
const BAR = { a: [ - 0.31, 0.29, 0.31, 0.5 ], g: [ - 0.31, - 0.1, 0.31, 0.1 ], d: [ - 0.31, - 0.5, 0.31, - 0.29 ], f: [ - 0.31, 0, - 0.09, 0.5 ], b: [ 0.09, 0, 0.31, 0.5 ], e: [ - 0.31, - 0.5, - 0.09, 0 ], c: [ 0.09, - 0.5, 0.31, 0 ] };
function figure( no ) {

	const all = String( no ).split( '' );
	return all.flatMap( ( q, i ) => [ ...SEVEN[ q ] ].flatMap( ( bar ) => {

		const [ x0, y0, x1, y1 ] = BAR[ bar ], x = ( i - ( all.length - 1 ) / 2 ) * 0.78, n = y1 - y0 > 0.4 ? 3 : 1;
		return Array.from( { length: n }, ( _, j ) => { const lo = y0 + ( y1 - y0 ) * j / n, hi = y0 + ( y1 - y0 ) * ( j + 1 ) / n; return [ [ x + x0 + lo * 0.12, lo ], [ x + x1 + lo * 0.12, lo ], [ x + x1 + hi * 0.12, hi ], [ x + x0 + hi * 0.12, hi ] ]; } );

	} ) );

}

// Its skin with everything painted on it: big blobs of candy that run into each other, from nose to tail or, for the driver's
// seat (cockpit.js), only up to the windscreen. Sections as in rhabarber. Returns ribs, side: paints a shape on both flanks,
// top: the same on bonnet, roof and boot, disc: a round shape
export const LOW = 0.09;   // m its body sits lower than it is built, skirts and splitter all but touch the road (the user's wish, as on the photo)
export function jawSkin( k, front ) {

	const L = { ...JAW, bonnet: JAW.blue, blobs: [ JAW.pink, JAW.plum, JAW.g, JAW.sky ], n: JAW.w, edge: JAW.d, no: 77, style: 'blobs', ...k.livery }, plain = L.no === 77;
	const { shell, add, gloss } = k, { sheen, w, d } = JAW, { b, r, bonnet, n: ink, edge, style } = L, [ pink, plum, g, sky ] = L.blobs, glass = '#232a35', dark = '#15181f';
	const all = [
		[ 1.52, 0.44, 0.15, 0.49, 0.2, 0.5, 0.33, 0.47, 0.43, 0.39, 0.468, 0.26, 0.48, 0, 0.487 ],
		[ 1.42, 0.55, 0.13, 0.592, 0.2, 0.6, 0.38, 0.57, 0.49, 0.47, 0.528, 0.32, 0.54, 0, 0.548 ],
		[ 1.1, 0.6, 0.12, 0.632, 0.28, 0.638, 0.47, 0.603, 0.58, 0.5, 0.605, 0.36, 0.602, 0, 0.61 ],
		[ 0.85, 0.605, 0.12, 0.638, 0.3, 0.643, 0.5, 0.608, 0.62, 0.51, 0.645, 0.38, 0.641, 0, 0.652 ],
		[ 0.5, 0.605, 0.12, 0.63, 0.3, 0.633, 0.53, 0.6, 0.66, 0.535, 0.692, 0.45, 0.712, 0, 0.738 ],
		[ 0.04, 0.605, 0.12, 0.626, 0.3, 0.627, 0.55, 0.596, 0.69, 0.45, 0.93, 0.37, 0.968, 0, 0.99 ],
		[ - 0.3, 0.605, 0.12, 0.627, 0.3, 0.628, 0.56, 0.597, 0.7, 0.44, 0.95, 0.36, 0.99, 0, 1.012 ],
		[ - 0.62, 0.607, 0.12, 0.632, 0.3, 0.633, 0.57, 0.602, 0.715, 0.45, 0.925, 0.37, 0.965, 0, 0.988 ],
		[ - 1.04, 0.61, 0.12, 0.64, 0.32, 0.645, 0.57, 0.614, 0.73, 0.525, 0.772, 0.43, 0.797, 0, 0.812 ],
		[ - 1.4, 0.6, 0.15, 0.63, 0.33, 0.632, 0.57, 0.6, 0.733, 0.5, 0.768, 0.36, 0.778, 0, 0.785 ],
		[ - 1.5, 0.57, 0.22, 0.602, 0.36, 0.602, 0.55, 0.575, 0.7, 0.48, 0.74, 0.34, 0.75, 0, 0.757 ],
	], sections = front ? all.slice( 0, 5 ) : all, tail = - 1.5;
	const ribs = shell( sections, ( i, j ) => {

		if ( j === 3 && i > 3 && i < 7 ) return i === 5 ? dark : glass;                                   // side windows, the middle one is only a net
		if ( i === 4 && j > 3 ) return glass;                                                             // windscreen
		if ( i === 7 && j === 5 ) return glass;                                                           // rear window
		return j > 2 && i < 4 ? bonnet : b;

	}, b, sheen, 34 );

	// Where the skin is: how far out at this height, how high at this distance from the middle
	const between = ( z ) => { let i = 0; while ( i < all.length - 2 && all[ i + 1 ][ 0 ] > z ) i ++; const u = Math.min( 1, Math.max( 0, ( all[ i ][ 0 ] - z ) / ( all[ i ][ 0 ] - all[ i + 1 ][ 0 ] ) ) ); return all[ i ].map( ( v, n ) => v + ( all[ i + 1 ][ n ] - v ) * u ); };
	const flank = ( z, y ) => { const p = between( z ), h = Math.max( p[ 2 ] + 0.01, Math.min( p[ 8 ] - 0.004, y ) ); let j = 0; while ( j < 2 && p[ 4 + j * 2 ] < h ) j ++; const u = ( h - p[ 2 + j * 2 ] ) / ( p[ 4 + j * 2 ] - p[ 2 + j * 2 ] ); return [ p[ 1 + j * 2 ] + ( p[ 3 + j * 2 ] - p[ 1 + j * 2 ] ) * u, h ]; };
	const deck = ( z, x ) => { const p = between( z ), a = Math.min( Math.abs( x ), p[ 7 ] - 0.004 ); let j = 5; while ( j > 3 && p[ 1 + j * 2 ] < a ) j --; const u = ( a - p[ 3 + j * 2 ] ) / ( p[ 1 + j * 2 ] - p[ 3 + j * 2 ] ); return [ a * Math.sign( x ), p[ 4 + j * 2 ] + ( p[ 2 + j * 2 ] - p[ 4 + j * 2 ] ) * u ]; };
	const clamp = ( z ) => Math.max( tail + 0.01, Math.min( 1.5, z ) );
	const lay = ( pos, color ) => { const m = gloss( add( new THREE.BufferGeometry().setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ), color, 0, 0, 0 ), '#ffffff', 34 ); m.material.side = THREE.DoubleSide; m.castShadow = false; m.userData.flat = true; return m; };
	// Triangles as [ u, v ] around ( z, y ), u to the right for whoever looks at it, lifted by so much
	const side = ( tris, z, y, color, up = 0.004 ) => lay( [ 1, - 1 ].flatMap( ( s ) => tris.flatMap( ( [ u, v ] ) => { const q = clamp( z - s * u ), [ x, h ] = flank( q, y + v ); return [ s * ( x + up ), h, q ]; } ) ), color );
	// u to the right and v ahead, seen from behind and above
	const top = ( tris, x, z, color, up = 0.004 ) => lay( tris.flatMap( ( [ u, v ] ) => { const q = clamp( z + v ), [ a, h ] = deck( q, x - u ); return [ a, h + up, q ]; } ), color );
	const coarse = ( n ) => k.livery ? Math.ceil( n * 0.6 ) : n;   // there are twelve of them then
	const disc = ( rad, squash = 1, fine = 6, round = 30 ) => { const rings = coarse( fine ), n = coarse( round ), at = ( i, j ) => [ Math.cos( j / n * Math.PI * 2 ) * rad * i / rings, Math.sin( j / n * Math.PI * 2 ) * rad * squash * i / rings ], t = []; for ( let i = 0; i < rings; i ++ ) for ( let j = 0; j < n; j ++ ) t.push( at( i, j ), at( i + 1, j ), at( i + 1, j + 1 ), at( i, j ), at( i + 1, j + 1 ), at( i, j + 1 ) ); return t; };
	const flat = ( list, size ) => { const q = new THREE.ShapeGeometry( new THREE.Shape( list.map( ( [ u, v ] ) => new THREE.Vector2( u * size, v * size ) ) ) ).toNonIndexed().attributes.position; return Array.from( { length: q.count }, ( _, i ) => [ q.getX( i ), q.getY( i ) ] ); };
	const shapes = plain ? SEVENS : figure( L.no );
	const number = ( put, size, ...at ) => { put( shapes.flatMap( ( l ) => [ [ 1, 1 ], [ - 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ] ].flatMap( ( [ du, dv ] ) => flat( l, size ).map( ( [ u, v ] ) => [ u + du * size * 0.055, v + dv * size * 0.055 ] ) ) ), ...at, edge, 0.013 ); put( shapes.flatMap( ( l ) => flat( l, size ) ), ...at, ink, 0.0165 ); };
	const shift = ( t, u, v ) => t.map( ( [ a, c ] ) => [ a + u, c + v ] ), strip = ( u0, u1, low, high, n = 30 ) => { const at = ( i, j ) => { const u = u0 + ( u1 - u0 ) * i / n; return [ u, low( u ) + ( high( u ) - low( u ) ) * j / 3 ]; }, t = []; for ( let i = 0; i < n; i ++ ) for ( let j = 0; j < 3; j ++ ) t.push( at( i, j ), at( i + 1, j ), at( i + 1, j + 1 ), at( i, j ), at( i + 1, j + 1 ), at( i, j + 1 ) ); return t; };

	// Blobs from nose to tail, each over the one before
	side( disc( 0.52, 0.9, 16, 60 ), 1.35, 0.4, r, 0.003 );
	if ( front ) ;
	else if ( style === 'dots' ) {

		// Dots all over, larger towards the tail
		const many = [ [ 0.56, 0.5, 0.05 ], [ 0.44, 0.34, 0.06 ], [ 0.42, 0.56, 0.04 ], [ - 0.42, 0.56, 0.07 ], [ - 0.46, 0.3, 0.06 ], [ - 0.62, 0.46, 0.085 ], [ - 1.3, 0.56, 0.12 ], [ - 1.33, 0.3, 0.09 ], [ - 0.62, 0.66, 0.05 ], [ - 1.1, 0.68, 0.05 ] ];
		many.forEach( ( [ z, y, rad ], i ) => side( disc( rad, 1, 3, 18 ), z, y, L.blobs[ i % 4 ], 0.004 ) );
		side( disc( 0.33 ), - 0.08, 0.4, sky, 0.007 ); side( disc( 0.3 ), - 0.08, 0.4, b, 0.009 ); number( side, 0.33, - 0.08, 0.4 );

	} else if ( style === 'band' ) {

		// One broad band that climbs to the tail, a thin one above it
		side( strip( - 1.0, 1.5, () => - 0.3, ( u ) => - 0.13 + ( u + 1 ) * 0.1 ), 0, 0.42, pink, 0.004 ); side( strip( - 1.0, 1.5, ( u ) => - 0.11 + ( u + 1 ) * 0.1, ( u ) => - 0.075 + ( u + 1 ) * 0.1 ), 0, 0.42, plum, 0.0045 );
		number( side, 0.33, - 0.08, 0.41 );

	} else if ( style === 'wave' ) {

		// Waves that rise from the sill
		const wave = ( h, a, f, o ) => strip( - 0.95, 1.5, () => - 0.32, ( u ) => h + a * Math.sin( u * f + o ) + u * 0.08 );
		side( wave( 0.02, 0.09, 5.2, 0.4 ), 0, 0.42, plum, 0.004 ); side( wave( - 0.07, 0.09, 5.2, 0 ), 0, 0.42, pink, 0.0055 );
		number( side, 0.33, - 0.08, 0.43 );

	} else {

		side( disc( 0.4 ), - 1.32, 0.45, pink, 0.003 ); side( disc( 0.3 ), - 0.66, 0.62, plum, 0.0045 );
		side( disc( 0.34 ), 0.46, 0.42, g, 0.006 ); side( disc( 0.37 ), - 0.13, 0.4, sky, 0.009 ); if ( plain ) { side( disc( 0.075 ), 0.32, 0.53, '#8fe06a', 0.0075 ); side( disc( 0.05 ), - 0.36, 0.55, '#c9ecff', 0.0105 ); }
		number( side, 0.33, - 0.12, 0.4 );

	}
	if ( plain ) side( disc( 0.07, 0.8 ), 1.14, 0.47, '#ff9a70', 0.0045 );
	top( disc( 0.42, 1, 12, 48 ), 0.36, 1.38, r, 0.004 ); top( disc( 0.42, 1, 12, 48 ), - 0.36, 1.38, r, 0.004 ); top( disc( 0.27 ), 0, 0.86, w, 0.0065 ); top( disc( 0.235 ), 0, 0.86, pink, 0.009 ); if ( plain ) top( disc( 0.06 ), 0.09, 0.96, '#ffb0d8', 0.012 );
	if ( ! front ) { top( disc( 0.27, 1.05 ), 0, - 0.3, sky, 0.006 ); top( disc( 0.25 ), 0.24, - 1.3, g, 0.004 ); top( disc( 0.2 ), - 0.28, - 1.2, r, 0.006 ); number( ( t, ...o ) => top( t, ...o ), 0.3, 0, - 0.3 ); }
	// Headlights that run on round the corner, only printed
	const patch = ( u0, u1, v0, v1, n = 8 ) => { const at = ( i, j ) => { const a = u0 + ( u1 - u0 ) * i / n; return [ a, v0 + ( v1 - v0 ) * ( j / 2 ) - ( a - u0 ) * 0 ]; }, t = []; for ( let i = 0; i < n; i ++ ) for ( let j = 0; j < 2; j ++ ) t.push( at( i, j ), at( i + 1, j ), at( i + 1, j + 1 ), at( i, j ), at( i + 1, j + 1 ), at( i, j + 1 ) ); return t; };
	if ( ! front ) { side( patch( 0, 0.17, - 0.035, 0.035 ), 1.5, 0.405, d, 0.006 ); side( patch( 0, 0.15, - 0.024, 0.024 ), 1.5, 0.405, '#eef7ff', 0.0085 ); }
	return { ribs, side, top, disc, L };

}

let decals = null;

// One mesh out of many, for paint and stickers: everything keeps its colour or its piece of the picture
function fuse( body, list ) {

	if ( ! list.length ) return;
	const pos = [], nor = [], col = [], uvs = [], map = list[ 0 ].material.map, m = list[ 0 ].material.clone();
	for ( const o of list ) {

		o.updateMatrix();
		const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), c = o.material.color;
		if ( ! g.attributes.normal ) g.computeVertexNormals();
		g.applyMatrix4( o.matrix );
		pos.push( ...g.attributes.position.array ); nor.push( ...g.attributes.normal.array );
		for ( let i = 0; i < g.attributes.position.count; i ++ ) col.push( c.r, c.g, c.b );
		if ( map ) uvs.push( ...g.attributes.uv.array );
		g.dispose(); o.geometry.dispose(); o.material.dispose(); o.removeFromParent();

	}

	const geo = new THREE.BufferGeometry(), put = ( name, a, n ) => geo.setAttribute( name, new THREE.Float32BufferAttribute( a, n ) );
	put( 'position', pos, 3 ); put( 'normal', nor, 3 );
	if ( map ) put( 'uv', uvs, 2 ); else { put( 'color', col, 3 ); m.vertexColors = true; m.color.set( '#ffffff' ); }
	const mesh = new THREE.Mesh( geo, m );
	body.add( mesh );
	return mesh;

}

// The name of a sponsor on a flat piece of plastic. Without a page (tests) only the piece
function sponsor( add, i, w, h, x, y, z, ax, ay, parent ) {

	const m = add( new THREE.PlaneGeometry( w, h ), BRANDS[ i ][ 2 ], x, y, z, parent );
	m.rotation.set( ax, ay, 0, 'YXZ' ); m.castShadow = false;
	if ( typeof document === 'undefined' ) return m;
	// All of them on one picture for all cars, so that they can be drawn in one go
	if ( ! decals ) {

		const cv = Object.assign( document.createElement( 'canvas' ), { width: 192, height: 32 * BRANDS.length } ), g = cv.getContext( '2d' );
		BRANDS.forEach( ( q, j ) => paintBrand( g, q, 0, j * 32, 192, 32, true ) );
		decals = new THREE.CanvasTexture( cv ); decals.colorSpace = THREE.SRGBColorSpace; decals.magFilter = THREE.NearestFilter;

	}
	m.material.color.set( '#ffffff' ); m.material.map = decals; m.userData.decal = true;
	const uv = m.geometry.attributes.uv, n = BRANDS.length;
	for ( let j = 0; j < uv.count; j ++ ) uv.setY( j, 1 - ( i + 1 - uv.getY( j ) ) / n );
	return m;

}

// Colours of the Vanilla Cabriolet: cream, caramel leather, chrome, and walnut inside
export const VANILLA = { c: '#f6f1e2', d: '#17161b', chrome: '#dfe3ea', tan: '#b9713c', seam: '#955528', light: '#fff6d8', white: '#fbfaf5', wood: '#5b2a18' };

// Its badge: a lollipop in a chrome ring
export function lolly({ add }, y, z, r, parent) {

	add(new THREE.TorusGeometry(r, r * 0.22, 4, 14), VANILLA.chrome, 0, y, z, parent); add(new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.01, 10).rotateX(Math.PI / 2), '#ff5fae', 0, y, z, parent);

}

// The Meringue S up to the windscreen, also seen from inside (booths.js)
export const MERINGUE = {
	b: '#f7f9fd', sheen: '#cfe0ff',
	front: [
		[1.45, 0.46, 0.2, 0.52, 0.3, 0.525, 0.42, 0.485, 0.505, 0.4, 0.53, 0.26, 0.545, 0, 0.55],
		[1.31, 0.54, 0.19, 0.58, 0.32, 0.58, 0.47, 0.535, 0.59, 0.45, 0.62, 0.32, 0.632, 0, 0.642],
		[1.0, 0.585, 0.18, 0.615, 0.33, 0.615, 0.53, 0.57, 0.67, 0.5, 0.705, 0.38, 0.71, 0, 0.72],
		[0.72, 0.58, 0.18, 0.605, 0.33, 0.605, 0.55, 0.565, 0.7, 0.53, 0.73, 0.44, 0.75, 0, 0.77],
	],
};

// Its skin over cross-sections, see shell, and the famous upright radiator with a lollipop on top. front: for the driver's seat (booths.js), only up to the scuttle.
// Between the scuttle and the hood cover the inner half drops down as the tub
export function vanillaSkin(k, front) {

	const { shell, strip, gloss, plate, box } = k, { c, tan, chrome } = VANILLA, side = [0.56, 0.25, 0.61, 0.42, 0.61, 0.58, 0.58, 0.715, 0.53, 0.745], tub = [0.5, 0.46, 0, 0.44];
	const all = [
		[1.33, 0.5, 0.3, 0.56, 0.42, 0.56, 0.56, 0.53, 0.665, 0.47, 0.69, 0.3, 0.685, 0, 0.71],
		[1.1, 0.55, 0.26, 0.6, 0.42, 0.6, 0.575, 0.57, 0.69, 0.5, 0.725, 0.32, 0.72, 0, 0.75],
		[0.5, 0.56, 0.25, 0.61, 0.42, 0.61, 0.58, 0.58, 0.71, 0.51, 0.745, 0.34, 0.745, 0, 0.775],
		[0.34, ...side, 0.42, 0.755, 0, 0.785],
		[0.335, ...side, ...tub], [-0.62, ...side, ...tub],
		[-0.625, ...side, 0.42, 0.755, 0, 0.775],
		[-1.1, 0.56, 0.26, 0.605, 0.42, 0.605, 0.58, 0.57, 0.7, 0.52, 0.73, 0.4, 0.73, 0, 0.745],
		[-1.42, 0.54, 0.29, 0.585, 0.42, 0.585, 0.57, 0.55, 0.68, 0.5, 0.705, 0.38, 0.7, 0, 0.71],
		[-1.5, 0.5, 0.33, 0.55, 0.42, 0.55, 0.56, 0.51, 0.65, 0.46, 0.668, 0.35, 0.665, 0, 0.67],
	];
	const ribs = shell(front ? all.slice(0, 4) : all, (i, j) => i > 2 && i < 6 && j > 3 ? tan : c, c, '#ffffff', 30);
	for (let i = 0; i < ribs.length - 1; i++) if (i !== 3 && i !== 5) strip(ribs[i][2], ribs[i + 1][2], 0.014, chrome);   // the long chrome line
	const shape = (e) => [[-0.14 + e, 0.33 + e], [-0.165 + e, 0.66 - e], [-0.11 + e, 0.735 - e * 1.6], [0.11 - e, 0.735 - e * 1.6], [0.165 - e, 0.66 - e], [0.14 - e, 0.33 + e]];
	gloss(plate(shape(0), 1.32, chrome, 0.07), '#ffffff', 40); plate(shape(0.028), 1.385, '#747a86', 0.012);
	box(0.01, 0.07, 0.01, 0, 0.76, 1.33, chrome); lolly(k, 0.815, 1.33, 0.03);

}

const BODIES = {

	buggy( { box, axle, jets, lamp } ) {

		box( 1.05, 0.34, 2, 0, 0.45, 0, C.red );
		box( 0.9, 0.16, 0.7, 0, 0.68, 0.6, C.red );
		box( 0.28, 0.02, 2.02, 0, 0.625, 0, C.white );
		box( 0.28, 0.02, 0.72, 0, 0.77, 0.6, C.white );
		box( 0.86, 0.36, 0.85, 0, 0.8, - 0.12, '#2a1a6e' );
		box( 0.8, 0.1, 0.72, 0, 1.02, - 0.14, C.white );
		for ( const z of [ 1, - 1 ] ) box( 1.12, 0.12, 0.2, 0, 0.36, z, C.yellow );
		for ( const x of [ - 0.36, 0.36 ] ) {

			box( 0.22, 0.14, 0.04, x, 0.52, 1.01, '#fffbd0' );
			lamp( 0.26, 0.13, x, 0.52, - 1.02 );
			box( 0.08, 0.32, 0.1, x, 0.76, - 0.86, C.white );

		}

		box( 1.2, 0.08, 0.36, 0, 0.95, - 0.9, C.yellow );
		axle( 0.62, 0.58, 0.3, 0.26, '#2b1650', C.yellow, true );
		axle( - 0.62, 0.58, 0.3, 0.26, '#2b1650', C.yellow );
		jets( 0.26, 0.36, - 1.08 );

	},

	muscle( { box, axle, jets, lamp } ) {

		const black = '#2b1d3a', dark = '#1a1026';
		box( 1.16, 0.3, 2.5, 0, 0.46, 0, black );
		box( 1.1, 0.16, 1.05, 0, 0.68, 0.7, black );
		box( 1.1, 0.14, 0.6, 0, 0.67, - 0.92, black );
		box( 0.94, 0.3, 0.8, 0, 0.83, - 0.2, '#7fe3ff' );
		box( 0.88, 0.1, 0.72, 0, 1.02, - 0.24, black );
		for ( const x of [ - 0.17, 0.17 ] ) {

			box( 0.18, 0.02, 1.07, x, 0.77, 0.7, C.pink );
			box( 0.18, 0.02, 0.73, x, 1.08, - 0.24, C.pink );
			box( 0.18, 0.02, 0.62, x, 0.75, - 0.92, C.pink );

		}

		box( 0.36, 0.22, 0.4, 0, 0.87, 0.72, C.white );        // supercharger
		box( 0.3, 0.12, 0.05, 0, 0.9, 0.94, dark );
		box( 1.2, 0.13, 0.14, 0, 0.36, 1.27, C.white );
		box( 1.2, 0.13, 0.14, 0, 0.36, - 1.27, C.white );
		for ( const x of [ - 0.42, 0.42 ] ) { box( 0.2, 0.14, 0.04, x, 0.54, 1.26, C.yellow ); lamp( 0.34, 0.12, x, 0.54, - 1.27 ); }
		for ( const x of [ - 0.6, 0.6 ] ) box( 0.12, 0.1, 0.9, x, 0.3, 0, C.white );   // side pipes
		box( 1.1, 0.07, 0.24, 0, 0.86, - 1.14, C.pink );
		axle( 0.8, 0.6, 0.3, 0.26, dark, C.white, true );
		axle( - 0.78, 0.62, 0.36, 0.4, dark, C.white );
		jets( 0.32, 0.34, - 1.34, 1.15 );

	},

	eiswagen( { box, ball, add, axle, jets, lamp, loose } ) {

		box( 1.2, 0.5, 2.3, 0, 0.56, 0, '#8ff0cc' );
		box( 1.16, 0.72, 1.5, 0, 1.16, - 0.36, C.white );
		box( 1.1, 0.5, 0.55, 0, 1.0, 0.66, '#7fe3ff' );
		box( 1.16, 0.08, 0.7, 0, 1.28, 0.6, C.white );
		box( 1.24, 0.1, 2.34, 0, 0.8, 0, C.pink );
		for ( let i = 0; i < 6; i ++ ) for ( const x of [ - 0.68, 0.68 ] ) box( 0.3, 0.06, 0.2, x, 1.36, - 0.86 + i * 0.2, i % 2 ? C.white : C.pink );
		for ( const x of [ - 0.59, 0.59 ] ) box( 0.03, 0.36, 1.1, x, 1.12, - 0.36, '#5a2a86' );
		for ( const z of [ 1.18, - 1.18 ] ) box( 1.24, 0.14, 0.12, 0, 0.38, z, C.yellow );
		for ( const x of [ - 0.4, 0.4 ] ) { box( 0.2, 0.16, 0.04, x, 0.62, 1.16, '#fffbd0' ); lamp( 0.22, 0.17, x, 0.62, - 1.18 ); }
		const cone = loose( 0, 1.5, - 0.4 ), first = loose( 0, 0.5, 0, cone ), second = loose( 0, 0.42, 0, first );   // each stands on the one below
		add( new THREE.CylinderGeometry( 0.3, 0.12, 0.6, 9 ), '#ffb35c', 0, 0.3, 0, cone );
		ball( 0.36, 0, 0.2, 0, C.pink, 1, first );
		ball( 0.26, 0, 0.14, 0, C.white, 1, second );
		ball( 0.1, 0, 0.42, 0, C.red, 1, second );
		axle( 0.72, 0.6, 0.3, 0.24, '#2b1650', C.white, true );
		axle( - 0.72, 0.6, 0.3, 0.24, '#2b1650', C.white );
		jets( 0.34, 0.42, - 1.24, 1.2 );

	},

	zitrusbus( { box, ball, add, axle, jets, lamp, loose } ) {

		const lemon = '#ffe11f', peel = '#f5b800', glass = '#7fe3ff', leaf = '#54c21c';
		box( 1.36, 0.62, 3.5, 0, 0.66, 0, lemon );
		box( 1.32, 0.62, 3.4, 0, 1.24, 0, glass );
		box( 1.36, 0.3, 3.5, 0, 1.66, 0, lemon );
		box( 1.2, 0.08, 3.2, 0, 1.84, 0, C.white );
		box( 1.39, 0.09, 3.52, 0, 0.93, 0, C.lime );
		for ( const x of [ - 0.67, 0.67 ] ) for ( const z of [ - 1.7, - 1.08, - 0.46, 0.16, 0.78, 1.7 ] ) box( 0.05, 0.62, 0.1, x, 1.24, z, lemon );
		box( 0.06, 1.05, 0.52, - 0.67, 0.98, 1.3, '#5a2a86' );   // door on the right
		for ( const z of [ 1.17, 1.43 ] ) box( 0.07, 0.86, 0.2, - 0.675, 1.02, z, glass );
		box( 0.9, 0.2, 0.05, 0, 1.68, 1.76, '#24123f' );         // destination display
		for ( let i = 0; i < 5; i ++ ) box( 0.1, 0.09, 0.03, - 0.3 + i * 0.15, 1.68, 1.79, C.orange, undefined, true );
		for ( const z of [ 1.77, - 1.77 ] ) box( 1.4, 0.16, 0.12, 0, 0.4, z, C.white );
		for ( const x of [ - 0.48, 0.48 ] ) { box( 0.24, 0.18, 0.05, x, 0.64, 1.76, '#fffbd0' ); lamp( 0.2, 0.26, x, 0.68, - 1.77 ); }
		for ( const x of [ - 0.8, 0.8 ] ) box( 0.12, 0.3, 0.06, x, 1.36, 1.72, '#24123f' );   // mirrors

		// Citrus slices on the flanks
		const slice = ( x, y, z, r, pulp ) => {

			const side = Math.sign( x ), disc = ( rad, color, out ) => add( new THREE.CylinderGeometry( rad, rad, 0.03, 12 ).rotateZ( Math.PI / 2 ), color, x + side * out, y, z );
			disc( r, peel, 0 ); disc( r * 0.86, C.white, 0.012 ); disc( r * 0.74, pulp, 0.024 );
			for ( let i = 0; i < 3; i ++ ) box( 0.02, r * 1.5, 0.025, x + side * 0.034, y, z, C.white ).rotation.x = i * Math.PI / 3;

		};

		for ( const x of [ - 0.69, 0.69 ] ) { slice( x, 0.68, 0.36, 0.23, C.orange ); slice( x, 0.68, - 0.3, 0.23, C.lime ); }

		// Lemon with a leaf on the roof, rocks a little
		const fruit = loose( 0, 1.85, - 0.5, undefined, 0.5 );
		add( new THREE.IcosahedronGeometry( 0.42, 1 ).scale( 0.85, 0.85, 1.25 ), lemon, 0, 0.35, 0, fruit );
		for ( const z of [ 0.54, - 0.54 ] ) ball( 0.12, 0, 0.35, z, peel, 1, fruit );
		box( 0.34, 0.04, 0.2, 0.2, 0.49, - 0.6, leaf, fruit ).rotation.z = 0.5;

		axle( 1.02, 0.62, 0.34, 0.26, '#2b1650', C.orange, true );
		axle( - 1.02, 0.62, 0.34, 0.3, '#2b1650', C.orange );
		jets( 0.4, 0.44, - 1.84, 1.5, C.orange, '#fff27a' );

	},

	sattelzug( { box, ball, add, axle, jets, lamp, tow } ) {

		const berry = '#e8337f', dark = '#2a1420', choc = '#5b2a16', milk = '#7a3d20', glass = '#7fe3ff', chrome = '#d9d4ea', w = C.white, gold = C.yellow;
		// Tractor: a cab above the front axle, behind it only the frame
		box( 0.62, 0.16, 1.9, 0, 0.42, - 0.05, dark );
		box( 1.26, 0.62, 0.78, 0, 0.74, 0.58, berry );
		box( 1.2, 0.52, 0.7, 0, 1.3, 0.57, glass );
		box( 1.26, 0.2, 0.78, 0, 1.62, 0.56, berry );
		for ( const x of [ - 0.58, 0.58 ] ) for ( const z of [ 0.24, 0.9 ] ) box( 0.1, 0.54, 0.1, x, 1.3, z, berry );
		box( 1.26, 0.56, 0.1, 0, 1.3, 0.23, berry );
		box( 1.06, 0.2, 0.44, 0, 1.8, 0.44, w ).rotation.x = - 0.25;   // wind deflector
		box( 1.29, 0.08, 0.8, 0, 1.02, 0.58, w );
		box( 0.8, 0.3, 0.05, 0, 0.72, 0.98, dark );              // grille
		for ( let i = 0; i < 3; i ++ ) box( 0.7, 0.035, 0.03, 0, 0.63 + i * 0.09, 1.01, chrome );
		box( 1.32, 0.2, 0.14, 0, 0.4, 0.98, chrome );            // bumper
		for ( let i = 0; i < 4; i ++ ) box( 0.14, 0.09, 0.05, - 0.36 + i * 0.24, 1.74, 0.97, '#fffbd0', undefined, true );
		for ( const s of [ - 1, 1 ] ) {

			box( 0.2, 0.16, 0.04, s * 0.5, 0.62, 0.98, '#fffbd0' );
			box( 0.1, 0.34, 0.06, s * 0.74, 1.3, 0.92, dark );    // mirrors
			box( 0.3, 0.05, 0.62, s * 0.56, 0.66, - 0.6, berry );  // mudguards
			add( new THREE.CylinderGeometry( 0.15, 0.15, 0.4, 9 ).rotateX( Math.PI / 2 ), chrome, s * 0.5, 0.36, 0.05 );   // tanks full of nitro
			add( new THREE.CylinderGeometry( 0.065, 0.065, 1.7, 8 ), chrome, s * 0.7, 1.3, 0.24 );   // chimneys
			lamp( 0.16, 0.1, s * 0.3, 0.5, - 1.02 );

		}

		add( new THREE.CylinderGeometry( 0.3, 0.3, 0.06, 10 ), chrome, 0, 0.52, - 0.55 );   // fifth wheel
		axle( 0.62, 0.6, 0.31, 0.26, dark, chrome, true );
		axle( - 0.6, 0.58, 0.31, 0.34, dark, chrome );
		jets( 0.7, 2.14, 0.24, 1.15, C.orange, '#fff27a', 1.15 );

		// Trailer: a bar of chocolate with icing, marshmallows and cherries on top
		const t = tow( - 0.55, 0.56 ), on = t.box;
		box( 0.6, 0.12, 3.3, 0, 0.56, - 1.6, dark, on );
		box( 1.3, 1.16, 3.5, 0, 1.2, - 1.5, choc, on );
		for ( const x of [ - 0.66, 0.66 ] ) for ( let i = 0; i < 5; i ++ ) for ( const y of [ 0.94, 1.44 ] ) box( 0.07, 0.4, 0.56, x, y, - 0.12 - i * 0.69, milk, on );
		for ( const x of [ - 0.31, 0.31 ] ) { box( 0.56, 1, 0.05, x, 1.2, - 3.26, milk, on ); box( 0.04, 0.8, 0.04, x * 0.3, 1.2, - 3.3, chrome, on ); }   // doors
		box( 1.38, 0.12, 3.58, 0, 1.82, - 1.5, C.pink, on );
		for ( const x of [ - 0.67, 0.67 ] ) for ( let i = 0; i < 9; i ++ ) box( 0.07, 0.12 + ( i * 5 % 4 ) * 0.07, 0.24, x, 1.76 - ( i * 5 % 4 ) * 0.035, 0.05 - i * 0.39, C.pink, on );   // drips
		for ( let i = 0; i < 6; i ++ ) {

			const x = i % 2 ? 0.3 : - 0.28, z = - 0.1 - i * 0.56;
			box( 0.34, 0.24, 0.34, x, 1.98, z, i % 3 ? w : '#ffd0e6', on ).rotation.set( 0.12 * ( i % 3 - 1 ), i * 0.7, 0 );
			ball( 0.13, - x, 1.97, z - 0.1, i % 2 ? C.red : gold, 1, on );

		}

		box( 1.3, 0.1, 0.1, 0, 0.42, - 3.2, chrome, t.frame );
		for ( const x of [ - 0.46, 0.46 ] ) { lamp( 0.26, 0.14, x, 0.56, - 3.28, on ); box( 0.34, 0.26, 0.03, x, 0.26, - 3.12, dark, t.frame ); }
		for ( const x of [ - 0.4, 0.4 ] ) box( 0.09, 0.42, 0.09, x, 0.34, - 0.95, dark, t.frame );   // landing legs
		for ( const z of [ - 2.3, - 3 ] ) axle( z, 0.58, 0.31, 0.32, dark, C.pink, false, t.frame );

	},

	gliederzug( { box, add, axle, jets, lamp, tow } ) {

		const green = '#a6cf3a', dark = '#2a1420', choc = '#6b3318', milk = '#874524', gold = '#ffc93c', glass = '#7fe3ff', chrome = '#d9d4ea', kadayif = '#e8b45a';

		// Container in Dubai chocolate: ribs like a shipping container, splashes of pistachio and gold on
		// top, at the rear a bite shows the filling. From z0 back to z1
		const container = ( z0, z1, parent, bitten ) => {

			const l = z0 - z1, mid = ( z0 + z1 ) / 2, n = Math.round( l / 0.25 );
			box( 1.24, 1.1, l, 0, 1.17, mid, choc, parent );
			for ( const x of [ - 0.63, 0.63 ] ) {

				for ( let i = 0; i < n; i ++ ) box( 0.06, 0.9, l / n * 0.55, x, 1.17, z0 - ( i + 0.5 ) * l / n, milk, parent );
				for ( const y of [ 0.65, 1.69 ] ) box( 0.09, 0.09, l + 0.04, x, y, mid, gold, parent );
				for ( const z of [ z0, z1 ] ) box( 0.1, 1.1, 0.1, x, 1.17, z, gold, parent );

			}

			for ( let i = 0; i < n; i ++ ) {

				const z = z0 - ( i + 0.5 ) * l / n;
				box( 1.1, 0.05, 0.08, 0, 1.75, z, i % 2 ? green : gold, parent ).rotation.y = i % 3 ? 0.5 : - 0.4;   // drizzle
				if ( i % 2 ) box( 0.16, 0.12, 0.16, ( i * 5 % 7 ) / 7 * 0.9 - 0.4, 1.8, z, green, parent ).rotation.y = i;   // chopped pistachio

			}

			if ( ! bitten ) return;
			box( 1.02, 0.86, 0.05, 0, 1.17, z1 - 0.01, green, parent );
			for ( let i = 0; i < 9; i ++ ) box( 0.3, 0.035, 0.03, ( i * 4 % 9 ) / 9 * 0.7 - 0.31, 0.84 + i * 0.083, z1 - 0.05, kadayif, parent ).rotation.z = ( i * 7 % 5 - 2 ) * 0.4;   // crispy threads

		};

		// Truck: long bonnet over the front axle, behind it the cab and the small container
		box( 0.62, 0.14, 2.9, 0, 0.42, 0.23, dark );
		box( 1.26, 0.6, 0.66, 0, 0.74, 0.66, green );
		box( 1.2, 0.5, 0.58, 0, 1.28, 0.65, glass );
		box( 1.26, 0.18, 0.66, 0, 1.6, 0.64, green );
		for ( const x of [ - 0.58, 0.58 ] ) for ( const z of [ 0.4, 0.92 ] ) box( 0.1, 0.52, 0.1, x, 1.28, z, green );
		box( 1.26, 0.54, 0.08, 0, 1.28, 0.37, green );
		box( 1.29, 0.08, 0.68, 0, 1.01, 0.66, gold );
		// Bonnet, upright grille, bumper, and a pistachio for a mascot
		box( 0.8, 0.5, 0.76, 0, 0.72, 1.32, green );
		box( 0.66, 0.1, 0.78, 0, 1, 1.3, green ).rotation.x = 0.05;
		box( 0.08, 0.03, 0.78, 0, 1.06, 1.3, gold ).rotation.x = 0.05;
		box( 0.76, 0.6, 0.06, 0, 0.73, 1.72, chrome );
		box( 0.64, 0.48, 0.05, 0, 0.73, 1.74, dark );
		for ( let i = 0; i < 5; i ++ ) box( 0.04, 0.46, 0.03, ( i - 2 ) * 0.13, 0.73, 1.77, gold );
		add( new THREE.SphereGeometry( 0.07, 6, 5 ).scale( 0.8, 0.9, 1.5 ), dark, 0, 1.1, 1.64 );
		box( 1.34, 0.2, 0.14, 0, 0.36, 1.78, chrome );
		for ( const [ r, h, y ] of [ [ 0.2, 0.16, 1.77 ], [ 0.14, 0.2, 1.95 ], [ 0.085, 0.24, 2.17 ], [ 0.03, 0.34, 2.44 ] ] ) add( new THREE.CylinderGeometry( r * 0.8, r, h, 6 ), gold, 0, y, 0.62 );   // the tallest tower in the world
		for ( const s of [ - 1, 1 ] ) {

			// Sweeping wings with the lamps on them, vents in the bonnet, tank and step below the door
			box( 0.32, 0.08, 0.62, s * 0.56, 0.78, 1.26, green );
			box( 0.32, 0.08, 0.28, s * 0.56, 0.68, 1.62, green ).rotation.x = 0.8;
			box( 0.32, 0.08, 0.34, s * 0.56, 0.66, 0.89, green ).rotation.x = - 0.8;
			add( new THREE.CylinderGeometry( 0.12, 0.12, 0.14, 8 ).rotateX( Math.PI / 2 ), chrome, s * 0.55, 0.9, 1.52 );
			add( new THREE.CylinderGeometry( 0.095, 0.095, 0.04, 8 ).rotateX( Math.PI / 2 ), '#fffbd0', s * 0.55, 0.9, 1.6 );
			for ( let i = 0; i < 3; i ++ ) box( 0.02, 0.16, 0.05, s * 0.405, 0.9, 1.1 + i * 0.12, dark );
			add( new THREE.CylinderGeometry( 0.15, 0.15, 0.56, 8 ).rotateX( Math.PI / 2 ), chrome, s * 0.5, 0.33, 0.46 );
			box( 0.1, 0.34, 0.06, s * 0.74, 1.28, 0.94, dark );   // mirrors
			box( 0.12, 0.09, 0.05, s * 0.4, 1.72, 0.96, '#fffbd0', undefined, true );
			add( new THREE.CylinderGeometry( 0.06, 0.06, 1.7, 8 ), gold, s * 0.7, 1.3, 0.3 );   // chimneys
			lamp( 0.18, 0.1, s * 0.42, 0.5, - 1.24 );

		}

		container( 0.24, - 1.2, undefined, false );
		axle( 1.26, 0.56, 0.31, 0.26, dark, gold, true );
		axle( - 0.72, 0.6, 0.31, 0.34, dark, gold );
		jets( 0.7, 2.14, 0.3, 1.15, '#7be02a', '#fff27a', 1.15 );

		// Drawbar and turntable with the first axle
		const dolly = tow( - 1.25, 0.4 );
		for ( const s of [ - 1, 1 ] ) box( 0.07, 0.07, 0.95, s * 0.16, 0.4, - 0.48, chrome, dolly.frame ).rotation.y = - s * 0.32;
		box( 0.7, 0.1, 0.6, 0, 0.42, - 1, dark, dolly.frame );
		add( new THREE.CylinderGeometry( 0.42, 0.42, 0.07, 12 ), gold, 0, 0.5, - 1, dolly.frame );
		axle( - 1, 0.58, 0.29, 0.3, dark, gold, false, dolly.frame );

		// On it the trailer with the long container and two more axles
		const t = tow( - 1, 0.56, dolly );
		box( 0.6, 0.1, 3, 0, 0.57, - 1.15, dark, t.box );
		container( 0.4, - 2.66, t.box, true );
		box( 1.3, 0.1, 0.1, 0, 0.4, - 2.62, chrome, t.frame );
		for ( const x of [ - 0.46, 0.46 ] ) { lamp( 0.26, 0.13, x, 0.55, - 2.72, t.box ); box( 0.34, 0.24, 0.03, x, 0.25, - 2.6, dark, t.frame ); }
		for ( const z of [ - 1.67, - 2.33 ] ) axle( z, 0.58, 0.29, 0.32, dark, gold, false, t.frame );

	},

	formel( { box, add, axle, jets, lamp } ) {

		const w = C.white, cy = '#19d3ff';
		box( 0.52, 0.2, 1.5, 0, 0.32, - 0.1, w );
		box( 0.34, 0.16, 0.9, 0, 0.3, 0.95, w );
		box( 0.24, 0.1, 0.4, 0, 0.26, 1.5, C.pink );
		box( 1.3, 0.05, 0.3, 0, 0.16, 1.6, cy );                // front wing
		for ( const x of [ - 0.64, 0.64 ] ) box( 0.05, 0.18, 0.36, x, 0.22, 1.58, C.pink );
		for ( const x of [ - 0.42, 0.42 ] ) { box( 0.34, 0.24, 0.95, x, 0.3, - 0.3, cy ); box( 0.36, 0.04, 0.8, x, 0.44, - 0.3, C.pink, undefined, true ); }
		box( 0.26, 0.34, 0.7, 0, 0.56, - 0.62, w );              // airbox
		box( 0.05, 0.26, 0.6, 0, 0.72, - 0.85, C.pink );
		// The driver's helmet in the colours of the car: white, a pink stripe over the top, cyan around the chin, a dark visor
		const helmet = (r, color, ...part) => add(new THREE.SphereGeometry(r, 12, part.length ? 2 : 8, ...part), color, 0, 0.56, -0.02);
		helmet(0.175, w);
		helmet(0.182, cy, 0, Math.PI * 2, 1.9, 0.6);
		helmet(0.194, '#2a1a6e', Math.PI / 2 - 1.05, 2.1, 1.22, 0.55);
		add(new THREE.CylinderGeometry(0.187, 0.187, 0.06, 16).rotateZ(Math.PI / 2), C.pink, 0, 0.56, -0.02);
		box( 0.42, 0.05, 0.05, 0, 0.7, 0.16, '#2a1a6e' );        // halo
		for ( const x of [ - 0.2, 0.2 ] ) box( 0.05, 0.05, 0.42, x, 0.7, - 0.04, '#2a1a6e' );
		box( 1.12, 0.05, 0.3, 0, 0.92, - 1.32, C.pink );         // rear wing
		box( 1.12, 0.05, 0.2, 0, 0.8, - 1.24, cy );
		for ( const x of [ - 0.56, 0.56 ] ) box( 0.04, 0.44, 0.4, x, 0.76, - 1.3, w );
		box( 0.14, 0.3, 0.1, 0, 0.6, - 1.2, w );
		lamp( 0.26, 0.13, 0, 0.5, - 1.3 );
		for ( const x of [ - 0.56, 0.56 ] ) lamp( 0.06, 0.34, x, 0.76, - 1.52 );   // strips on the rear wing
		axle( 0.98, 0.62, 0.31, 0.3, '#24123f', cy, true );
		axle( - 0.92, 0.62, 0.34, 0.4, '#24123f', cy );
		jets( 0.12, 0.32, - 1.3, 0.95, '#19d3ff', '#ffffff' );

	},

	grandprix( { box, ball, add, axle, lamp } ) {

		const red = '#e8112d', hot = '#ff7a1a', dark = '#1c1430', w = C.white;
		box( 1.1, 0.05, 2.1, 0, 0.14, - 0.15, dark );             // floor
		box( 0.56, 0.24, 1.5, 0, 0.36, - 0.2, red );
		for ( const [ width, h, l, y, z ] of [ [ 0.44, 0.2, 0.5, 0.36, 0.78 ], [ 0.34, 0.16, 0.5, 0.33, 1.24 ], [ 0.24, 0.12, 0.42, 0.29, 1.66 ] ] ) box( width, h, l, 0, y, z, red );
		box( 0.12, 0.02, 1.35, 0, 0.47, 1.05, w ).rotation.x = 0.09;
		// Front wing in three storeys
		box( 1.44, 0.04, 0.26, 0, 0.14, 1.84, w );
		for ( const x of [ - 0.46, 0.46 ] ) { box( 0.5, 0.04, 0.16, x, 0.2, 1.72, red ); box( 0.46, 0.04, 0.12, x, 0.26, 1.62, hot ); }
		for ( const x of [ - 0.72, 0.72 ] ) box( 0.04, 0.2, 0.42, x, 0.2, 1.76, red );
		// Side pods, tapering towards the rear
		for ( const s of [ - 1, 1 ] ) {

			box( 0.32, 0.28, 0.62, s * 0.42, 0.34, 0.02, red );
			box( 0.24, 0.22, 0.5, s * 0.37, 0.31, - 0.52, red );
			box( 0.24, 0.18, 0.03, s * 0.43, 0.36, 0.34, dark );     // air intakes
			box( 0.02, 0.1, 0.56, s * 0.59, 0.38, 0.02, w );
			box( 0.12, 0.05, 0.05, s * 0.42, 0.66, 0.36, red );      // mirrors
			box( 0.05, 0.05, 0.5, s * 0.2, 0.74, 0.02, dark );       // halo
			box( 0.04, 0.5, 0.42, s * 0.54, 0.78, - 1.42, red );     // end plates of the rear wing
			add( new THREE.CylinderGeometry( 0.055, 0.07, 0.34, 8 ).rotateX( Math.PI / 2 ), '#c9c4d8', s * 0.13, 0.5, - 1.12 );

		}

		box( 0.44, 0.05, 0.05, 0, 0.74, 0.27, dark );
		box( 0.05, 0.28, 0.05, 0, 0.61, 0.29, dark );
		box( 0.34, 0.04, 0.5, 0, 0.485, 0.02, dark );             // cockpit
		ball( 0.17, 0, 0.6, 0, hot );                             // driver: a cinnamon ball
		box( 0.27, 0.07, 0.06, 0, 0.62, 0.15, dark );
		box( 0.26, 0.4, 0.34, 0, 0.66, - 0.38, red );             // airbox and engine cover
		box( 0.18, 0.14, 0.03, 0, 0.77, - 0.2, dark );
		box( 0.2, 0.26, 0.6, 0, 0.58, - 0.82, red );
		box( 0.04, 0.3, 0.75, 0, 0.8, - 0.78, w );                // shark fin
		box( 1.06, 0.05, 0.26, 0, 1, - 1.44, w );
		box( 1.06, 0.05, 0.16, 0, 0.88, - 1.34, red );
		box( 0.1, 0.5, 0.1, 0, 0.64, - 1.34, dark );
		lamp( 0.18, 0.16, 0, 0.36, - 1.3 );
		for ( const x of [ - 0.54, 0.54 ] ) lamp( 0.05, 0.36, x, 0.78, - 1.65 );
		axle( 1.12, 0.64, 0.32, 0.32, dark, C.yellow, true );
		axle( - 0.98, 0.64, 0.35, 0.44, dark, C.yellow );

	},

	raid( { box, ball, add, axle, jets, lamp, aerial } ) {

		const choc = '#5b2a16', dark = '#2a1420', cream = '#ffedd0', gold = '#ffab2e', glass = '#7fe3ff';
		box( 0.86, 0.14, 2, 0, 0.52, 0, dark );
		box( 1.02, 0.32, 1.1, 0, 0.74, - 0.02, choc );
		box( 0.94, 0.2, 0.86, 0, 0.84, 0.76, choc ).rotation.x = 0.1;
		for ( const x of [ - 0.2, 0.2 ] ) box( 0.12, 0.03, 0.84, x, 0.95, 0.77, cream ).rotation.x = 0.1;
		box( 0.96, 0.24, 0.12, 0, 0.74, 1.18, dark );             // grille
		for ( const y of [ 0.7, 0.78 ] ) box( 0.5, 0.03, 0.03, 0, y, 1.25, gold );
		box( 0.8, 0.04, 0.44, 0, 0.55, 1.08, '#c9c4d8' ).rotation.x = - 0.45;   // skid plate
		box( 0.9, 0.36, 0.78, 0, 1.07, - 0.02, glass );
		box( 0.94, 0.08, 0.66, 0, 1.28, - 0.08, choc );
		box( 0.94, 0.36, 0.08, 0, 1.07, - 0.4, choc );
		box( 0.3, 0.1, 0.34, 0, 1.36, - 0.12, dark );             // roof scoop
		for ( let i = 0; i < 4; i ++ ) box( 0.14, 0.1, 0.05, - 0.3 + i * 0.2, 1.36, 0.22, '#fffbd0', undefined, true );
		box( 0.72, 0.26, 0.66, 0, 1.08, - 0.72, choc ).rotation.x = - 0.2;
		for ( let i = 0; i < 3; i ++ ) box( 0.74, 0.03, 0.07, 0, 1.24 - i * 0.045, - 0.56 - i * 0.19, cream ).rotation.x = - 0.2;   // icing
		box( 0.96, 0.24, 0.5, 0, 0.8, - 0.98, choc );
		for ( const s of [ - 1, 1 ] ) {

			box( 0.32, 0.08, 0.9, s * 0.64, 1.02, 0.88, gold ).rotation.x = 0.08;      // wings high above the wheels
			box( 0.32, 0.08, 1, s * 0.64, 1.06, - 0.94, gold ).rotation.x = - 0.1;
			box( 0.04, 0.2, 0.6, s * 0.53, 0.8, 0.22, cream );
			box( 0.05, 0.1, 0.36, s * 0.54, 0.8, 0.22, C.pink );
			box( 0.2, 0.12, 0.05, s * 0.36, 0.86, 1.23, '#fffbd0' );
			add( new THREE.CylinderGeometry( 0.29, 0.29, 0.18, 10 ).rotateZ( Math.PI / 2 ), dark, s * 0.52, 0.92, - 0.42 );   // spare wheels
			box( 0.2, 0.2, 0.2, s * 0.52, 0.92, - 0.42, gold );
			lamp( 0.2, 0.14, s * 0.36, 0.84, - 1.25 );

		}

		aerial( 1.2, 0.3, 1.3, - 0.36, dark, gold );
		ball( 0.12, 0, 1.36, - 0.72, cream );                     // the hazelnut on top
		axle( 0.9, 0.68, 0.42, 0.34, dark, gold, true );
		axle( - 0.88, 0.68, 0.42, 0.34, dark, gold );
		jets( 0.2, 0.58, - 1.24, 1.05, gold, '#fff27a' );

	},

	gruppeb( { box, add, axle, jets, lamp } ) {

		const w = C.white, dark = '#1f1633', y = C.yellow, o = '#ff7a1a', p = C.pink;
		box( 1.08, 0.3, 2.2, 0, 0.44, 0, w );
		box( 1.02, 0.1, 0.72, 0, 0.62, 0.72, w );
		box( 1.02, 0.12, 0.42, 0, 0.63, - 0.88, w );
		box( 0.92, 0.28, 0.98, 0, 0.8, - 0.2, '#7fe3ff' );
		box( 0.86, 0.08, 0.8, 0, 0.97, - 0.24, w );
		box( 0.95, 0.28, 0.2, 0, 0.8, - 0.6, w );
		// Stripes over bonnet and roof, on the left in three candy colours
		for ( const [ i, c ] of [ y, o, p ].entries() ) {

			box( 0.13, 0.02, 0.73, 0.14 + i * 0.13, 0.68, 0.72, c );
			box( 0.13, 0.02, 0.81, 0.14 + i * 0.13, 1.02, - 0.24, c );
			for ( const x of [ - 0.55, 0.55 ] ) box( 0.02, 0.06, 0.8, x, 0.56 - i * 0.07, 0, c );

		}

		for ( let i = 0; i < 3; i ++ ) box( 0.34, 0.02, 0.05, - 0.24, 0.68, 0.58 + i * 0.12, dark );   // cooling slots
		box( 0.94, 0.16, 0.04, 0, 0.52, 1.11, dark );
		for ( const x of [ - 0.36, 0.36 ] ) box( 0.2, 0.13, 0.04, x, 0.52, 1.13, '#fffbd0' );
		for ( const x of [ - 0.33, - 0.11, 0.11, 0.33 ] ) add( new THREE.CylinderGeometry( 0.1, 0.1, 0.1, 10 ).rotateX( Math.PI / 2 ), y, x, 0.68, 1.12 );   // battery of spotlights
		box( 1.3, 0.2, 0.2, 0, 0.29, 1.16, w );                  // front apron
		box( 1.34, 0.05, 0.34, 0, 0.18, 1.2, dark );
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.72, - 0.72 ] ) box( 0.24, 0.12, 0.72, s * 0.61, 0.68, z, w );   // box flares
			box( 0.12, 0.1, 0.72, s * 0.58, 0.25, 0, dark );
			box( 0.06, 0.46, 0.44, s * 0.55, 0.88, - 1.18, w );
			box( 0.02, 0.2, 0.3, s * 0.59, 0.94, - 1.18, p );
			lamp( 0.28, 0.13, s * 0.34, 0.52, - 1.12 );

		}

		box( 1.16, 0.06, 0.42, 0, 1.12, - 1.2, y );              // the big rear wing
		box( 1.06, 0.05, 0.2, 0, 0.8, - 1.18, dark );
		box( 1.12, 0.14, 0.12, 0, 0.32, - 1.12, dark );
		axle( 0.72, 0.6, 0.31, 0.28, dark, w, true );
		axle( - 0.72, 0.6, 0.31, 0.28, dark, w );
		jets( 0.3, 0.32, - 1.2, 1.1, '#ff7a1a', '#fff27a' );

	},

	// Sixties fastback in cracked black pepper, wide as a barn door
	pfefferpony( { box, add, axle, jets, lamp } ) {

		const b = '#2b2b30', d = '#141417', w = '#f3efe4', r = '#e0261b', chrome = '#c9c9d2';
		box( 1.12, 0.3, 2.5, 0, 0.44, 0, b );
		box( 1.06, 0.14, 1.06, 0, 0.64, 0.7, b );                // long bonnet
		box( 1.06, 0.13, 0.5, 0, 0.64, - 1, b );
		box( 0.92, 0.27, 0.86, 0, 0.8, - 0.28, '#6d8fa0' );
		box( 0.86, 0.08, 0.66, 0, 0.96, - 0.26, b );
		box( 0.84, 0.06, 0.62, 0, 0.83, - 0.82, b ).rotation.x = - 0.32;   // fastback
		// Cracked pepper: splinters of white across the flanks and the bonnet
		for ( const [ x, z, a ] of [ [ - 0.34, 0.45, 0.5 ], [ 0.36, 0.95, - 0.6 ], [ 0.3, 0.35, 0.9 ], [ - 0.36, 1, - 0.4 ] ] ) box( 0.07, 0.02, 0.44, x, 0.72, z, w ).rotation.y = a;
		for ( const s of [ - 1, 1 ] ) {

			for ( const [ z, a ] of [ [ 0.3, 0.6 ], [ 0.02, - 0.5 ], [ - 0.25, 0.7 ] ] ) box( 0.02, 0.07, 0.36, s * 0.57, 0.48, z, w ).rotation.x = a;
			box( 0.27, 0.2, 0.78, s * 0.64, 0.58, 0.8, b );      // bolted-on flares
			box( 0.31, 0.24, 0.84, s * 0.66, 0.58, - 0.8, b );
			for ( const z of [ 0.8, - 0.8 ] ) for ( const o of [ - 0.3, 0, 0.3 ] ) box( 0.03, 0.03, 0.05, s * 0.8, 0.63, z + o, chrome );
			box( 0.1, 0.09, 0.74, s * 0.6, 0.22, 0, r );         // sills
			add( new THREE.CylinderGeometry( 0.14, 0.14, 0.12, 9 ).rotateZ( Math.PI / 2 ), chrome, s * 0.27, 0.86, 0.94 );   // turbos
			add( new THREE.CylinderGeometry( 0.1, 0.13, 0.12, 9 ).rotateX( Math.PI / 2 ), r, s * 0.27, 0.86, 1.05 );
			box( 0.16, 0.16, 0.05, s * 0.42, 0.52, 1.26, '#fffbd0' );
			for ( const x of [ 0.26, 0.36, 0.46 ] ) lamp( 0.06, 0.16, s * x, 0.52, - 1.27 );   // three in a row
			box( 0.05, 0.3, 0.1, s * 0.4, 0.86, - 1.2, d );

		}

		for ( let i = 0; i < 4; i ++ ) for ( const x of [ - 0.09, 0.09 ] ) add( new THREE.CylinderGeometry( 0.055, 0.04, 0.2, 7 ), chrome, x, 0.82, 0.46 + i * 0.13 );   // eight trumpets
		box( 0.62, 0.14, 0.05, 0, 0.5, 1.26, d );
		box( 1.34, 0.05, 0.34, 0, 0.17, 1.28, r );               // splitter
		box( 1.36, 0.05, 0.38, 0, 1.03, - 1.24, d );             // wing
		for ( const s of [ - 1, 1 ] ) box( 0.04, 0.18, 0.4, s * 0.68, 1.05, - 1.24, r );
		axle( 0.8, 0.64, 0.31, 0.32, d, r, true );
		axle( - 0.8, 0.64, 0.33, 0.4, d, r );
		jets( 0.3, 0.28, - 1.32, 1.2, '#ff5a1f', '#ffe27a' );

	},
	// Seventies pickup on its belly, with a smoker full of ribs where others carry hay
	rauchlaster( { box, add, ball, axle, jets, lamp } ) {

		const c = '#b8391c', cream = '#f4e3bd', d = '#1c1512', steel = '#4a4a50', chrome = '#cfcfd6', meat = '#8c3b22';
		box( 1.22, 0.36, 2.9, 0, 0.5, 0, c );
		box( 1.24, 0.12, 2.92, 0, 0.5, 0, cream );
		box( 1.16, 0.12, 0.86, 0, 0.74, 0.98, c );
		box( 0.3, 0.03, 0.84, 0, 0.81, 0.98, cream );
		box( 1.06, 0.36, 0.76, 0, 0.86, 0.2, '#6d8fa0' );
		box( 1.1, 0.1, 0.78, 0, 1.08, 0.2, c );
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ - 0.14, 0.54 ] ) box( 0.08, 0.36, 0.08, s * 0.51, 0.86, z, c );
			box( 0.12, 0.3, 1.24, s * 0.55, 0.82, - 0.82, c );   // sides of the bed
			box( 0.28, 0.2, 0.86, s * 0.69, 0.6, 0.92, c );      // flares
			box( 0.32, 0.22, 0.9, s * 0.71, 0.6, - 0.92, c );
			box( 0.2, 0.2, 0.05, s * 0.44, 0.58, 1.46, '#fffbd0' );
			lamp( 0.12, 0.26, s * 0.52, 0.6, - 1.47 );
			box( 0.05, 0.42, 0.1, s * 0.46, 1.14, - 1.36, d );
			box( 0.12, 0.09, 0.8, s * 0.64, 0.24, 0, chrome );

		}

		box( 0.98, 0.1, 1.2, 0, 0.7, - 0.82, d );
		box( 1.1, 0.26, 0.08, 0, 0.82, - 1.42, c );
		box( 0.66, 0.2, 0.05, 0, 0.58, 1.47, d );
		for ( let i = 0; i < 3; i ++ ) box( 0.64, 0.025, 0.03, 0, 0.52 + i * 0.06, 1.5, chrome );
		box( 1.32, 0.13, 0.14, 0, 0.34, 1.46, chrome );
		box( 1.44, 0.05, 0.34, 0, 0.18, 1.42, d );
		for ( let i = 0; i < 4; i ++ ) add( new THREE.CylinderGeometry( 0.08, 0.08, 0.08, 9 ).rotateX( Math.PI / 2 ), '#ffc21f', - 0.36 + i * 0.24, 1.2, 0.5 );
		add( new THREE.BoxGeometry( 0.4, 0.2, 0.4 ), steel, 0, 0.88, 1.02 );   // supercharger
		// The smoker: barrel, chimney, glowing firebox, ribs on the lid
		add( new THREE.CylinderGeometry( 0.29, 0.29, 0.84, 10 ).rotateX( Math.PI / 2 ), steel, 0, 1.02, - 0.8 );
		add( new THREE.CylinderGeometry( 0.07, 0.07, 0.5, 7 ), d, 0.18, 1.42, - 0.5 ).name = 'chimney';   // smokes, see soot.js
		box( 0.34, 0.16, 0.03, 0, 1, - 1.23, '#ff7a1f', undefined, true );
		for ( let i = 0; i < 4; i ++ ) { box( 0.36, 0.05, 0.1, 0, 1.32, - 0.66 - i * 0.14, meat ); for ( const x of [ - 0.21, 0.21 ] ) ball( 0.035, x, 1.33, - 0.66 - i * 0.14, cream ); }
		box( 1.3, 0.05, 0.32, 0, 1.37, - 1.38, d );              // wing
		axle( 0.92, 0.68, 0.32, 0.32, d, cream, true );
		axle( - 0.92, 0.68, 0.34, 0.4, d, cream );
		jets( 0.42, 0.3, - 1.5, 1.2, '#ff5a1f', '#ffe27a' );

	},
	// The little three-wheeler, whose name is Italian for bee
	ape( { box, ball, add, axle, jets, lamp, loose } ) {

		const y = '#ffc52e', dy = '#e8a417', d = '#2b1c12', w = '#fff6e0', glass = '#8fdcf0';
		// Cab: narrow, taller than wide, with a snout over the single wheel
		box( 0.94, 0.42, 0.66, 0, 0.5, 0.42, y );
		box( 0.86, 0.46, 0.58, 0, 0.92, 0.4, y );
		box( 0.7, 0.3, 0.04, 0, 0.96, 0.7, glass );
		for ( const s of [ - 1, 1 ] ) box( 0.04, 0.28, 0.34, s * 0.44, 0.96, 0.42, glass );
		box( 0.9, 0.08, 0.64, 0, 1.18, 0.4, w );
		box( 0.4, 0.3, 0.3, 0, 0.46, 0.84, y );
		box( 0.42, 0.06, 0.46, 0, 0.38, 0.86, dy );            // mudguard
		box( 0.24, 0.05, 0.04, 0, 0.56, 1, d );
		for ( const s of [ - 1, 1 ] ) {

			ball( 0.09, s * 0.33, 0.62, 0.76, '#fffbd0' );
			box( 0.05, 0.1, 0.14, s * 0.55, 0.92, 0.66, d );       // mirrors
			box( 0.02, 0.2, 0.02, s * 0.16, 1.3, 0.6, d ); ball( 0.045, s * 0.16, 1.42, 0.6, d );   // feelers

		}

		// Bed with bee stripes
		box( 1.06, 0.1, 1.16, 0, 0.42, - 0.5, dy );
		for ( let i = 0; i < 4; i ++ ) for ( const s of [ - 1, 1 ] ) box( 0.06, 0.26, 0.29, s * 0.52, 0.58, - 0.065 - i * 0.29, i % 2 ? y : d );
		box( 1.1, 0.26, 0.06, 0, 0.58, - 1.08, y );
		for ( const s of [ - 1, 1 ] ) lamp( 0.12, 0.12, s * 0.42, 0.58, - 1.12 );
		// The jar of honey wobbles along, dipper and all
		const jar = loose( 0, 0.47, - 0.52, undefined, 0.6 );
		add( new THREE.CylinderGeometry( 0.33, 0.33, 0.56, 9 ), '#f79a16', 0, 0.28, 0, jar );
		add( new THREE.CylinderGeometry( 0.34, 0.34, 0.24, 9 ), w, 0, 0.26, 0, jar );
		add( new THREE.CylinderGeometry( 0.27, 0.33, 0.08, 9 ), '#ffb52e', 0, 0.6, 0, jar );
		add( new THREE.CylinderGeometry( 0.29, 0.29, 0.1, 9 ), '#d23a2e', 0, 0.68, 0, jar );
		add( new THREE.CylinderGeometry( 0.03, 0.03, 0.4, 5 ), '#a86b34', 0.08, 0.88, 0, jar );
		ball( 0.09, 0.08, 1.08, 0, '#c98846', 1.3, jar );
		axle( 0.84, 0, 0.21, 0.14, d, w, true );
		axle( - 0.56, 0.52, 0.21, 0.16, d, w );
		jets( 0.2, 0.32, - 1.14, 0.7, '#ffb52e', '#fff6c0' );

	},
	// Black and white, chrome and corners: the patrol car of every eighties chase
	streife( { box, ball, add, axle, jets, lamp, beacon } ) {

		const b = '#1d1b26', w = '#f7f5ef', d = '#0f0e14', chrome = '#c9ccd4', glass = '#5f7f92';
		box( 1.24, 0.34, 2.86, 0, 0.5, 0, b );
		box( 1.2, 0.08, 1.02, 0, 0.7, 0.9, b );                 // long flat bonnet
		box( 1.2, 0.08, 0.62, 0, 0.7, - 1.1, b );
		box( 1.27, 0.36, 1.16, 0, 0.5, - 0.18, w );            // doors
		box( 1.06, 0.3, 1.18, 0, 0.85, - 0.2, glass );
		box( 1, 0.07, 0.94, 0, 1.03, - 0.24, w );
		for ( const s of [ - 1, 1 ] ) {

			for ( const [ z, a ] of [ [ 0.36, - 0.45 ], [ - 0.2, 0 ], [ - 0.78, 0.4 ] ] ) box( 0.05, 0.32, 0.07, s * 0.52, 0.87, z, w ).rotation.x = a;   // pillars
			box( 0.02, 0.03, 2.8, s * 0.635, 0.52, 0, chrome );
			box( 0.02, 0.34, 0.02, s * 0.64, 0.51, - 0.2, '#b9b7b0' );
			for ( const z of [ 0.24, - 0.34 ] ) box( 0.03, 0.03, 0.12, s * 0.65, 0.61, z - 0.12, d );   // handles
			add( new THREE.CylinderGeometry( 0.12, 0.12, 0.02, 10 ).rotateZ( Math.PI / 2 ), '#e39a4e', s * 0.645, 0.53, 0.1 );   // badge: a donut, what else
			add( new THREE.CylinderGeometry( 0.095, 0.095, 0.03, 10 ).rotateZ( Math.PI / 2 ), '#ff6fb5', s * 0.645, 0.53, 0.1 );
			add( new THREE.CylinderGeometry( 0.035, 0.035, 0.04, 8 ).rotateZ( Math.PI / 2 ), w, s * 0.645, 0.53, 0.1 );
			for ( const x of [ 0.36, 0.5 ] ) box( 0.12, 0.13, 0.04, s * x, 0.56, 1.44, '#fffbd0' );   // twin square headlights
			box( 0.05, 0.13, 0.08, s * 0.6, 0.56, 1.42, '#ff9a1f' );
			lamp( 0.34, 0.13, s * 0.4, 0.56, - 1.45 );
			box( 0.07, 0.4, 0.1, s * 0.2, 0.48, 1.6, d );       // push bar
			ball( 0.08, s * 0.62, 0.86, 0.46, chrome );           // spotlights

		}

		box( 0.56, 0.14, 0.04, 0, 0.56, 1.44, d );
		for ( let i = 0; i < 6; i ++ ) box( 0.015, 0.13, 0.02, - 0.22 + i * 0.088, 0.56, 1.465, chrome );
		box( 1.28, 0.13, 0.14, 0, 0.37, 1.47, chrome );
		box( 1.28, 0.13, 0.14, 0, 0.37, - 1.47, chrome );
		box( 0.46, 0.05, 0.08, 0, 0.6, 1.6, d );
		// Light bar: blue on the car's right, red on its left, loudspeaker in the middle
		box( 1.1, 0.04, 0.22, 0, 1.09, - 0.12, d );
		box( 0.22, 0.13, 0.22, 0, 1.17, - 0.12, chrome );
		for ( const [ x, lit, dark, turn ] of [ [ - 0.44, '#5fb4ff', '#1b3f9c', 0 ], [ - 0.23, '#a8dcff', '#1b3f9c', 0.5 ], [ 0.23, '#ff9a8a', '#8c1420', 0 ], [ 0.44, '#ff3a2e', '#8c1420', 0.5 ] ] ) beacon( 0.2, 0.14, 0.23, x, 1.17, - 0.12, lit, dark, turn );
		axle( 0.92, 0.6, 0.29, 0.22, d, chrome, true );
		axle( - 0.88, 0.6, 0.29, 0.24, d, chrome );
		jets( 0.36, 0.28, - 1.56, 1, '#3f8cff', '#ff5a5a' );

	},
	// The patrol car for the detailed ones: a big modern four-door, black with white flanks, driven by nobody but the police
	verfolger( { box, ball, add, axle, lamp, beacon, wheels, shell, strip, plate } ) {

		const b = '#15151b', w = '#f7f7f4', d = '#0c0c10', glass = '#33414f', chrome = '#d5d9e0', grey = '#3a3d46', red = '#d3142c';
		// Sections as in familie. The flanks are flat where the lettering goes
		const sections = [
			[ 1.4, 0.48, 0.22, 0.55, 0.32, 0.56, 0.46, 0.52, 0.6, 0.42, 0.635, 0.3, 0.65, 0, 0.655 ],
			[ 1.24, 0.56, 0.18, 0.61, 0.32, 0.615, 0.5, 0.575, 0.655, 0.47, 0.695, 0.34, 0.705, 0, 0.71 ],
			[ 0.9, 0.585, 0.17, 0.62, 0.32, 0.62, 0.62, 0.585, 0.715, 0.49, 0.75, 0.36, 0.755, 0, 0.765 ],
			[ 0.56, 0.58, 0.17, 0.615, 0.32, 0.615, 0.66, 0.585, 0.745, 0.53, 0.775, 0.44, 0.785, 0, 0.8 ],
			[ 0.42, 0.58, 0.17, 0.615, 0.3, 0.615, 0.68, 0.583, 0.75, 0.54, 0.785, 0.46, 0.83, 0, 0.86 ],
			[ 0.3, 0.58, 0.17, 0.615, 0.3, 0.615, 0.68, 0.583, 0.752, 0.52, 0.835, 0.44, 0.89, 0, 0.92 ],
			[ 0.04, 0.58, 0.17, 0.615, 0.3, 0.615, 0.68, 0.583, 0.755, 0.455, 0.985, 0.38, 1.03, 0, 1.055 ],
			[ - 0.3, 0.58, 0.17, 0.615, 0.3, 0.615, 0.68, 0.585, 0.76, 0.45, 0.995, 0.375, 1.045, 0, 1.07 ],
			[ - 0.62, 0.585, 0.17, 0.615, 0.3, 0.615, 0.685, 0.588, 0.768, 0.45, 0.955, 0.375, 1.005, 0, 1.03 ],
			[ - 0.98, 0.585, 0.18, 0.615, 0.32, 0.615, 0.685, 0.588, 0.782, 0.475, 0.84, 0.385, 0.86, 0, 0.875 ],
			[ - 1.2, 0.57, 0.21, 0.612, 0.33, 0.612, 0.67, 0.58, 0.782, 0.48, 0.81, 0.38, 0.815, 0, 0.82 ],
			[ - 1.4, 0.52, 0.26, 0.585, 0.35, 0.585, 0.6, 0.545, 0.755, 0.47, 0.785, 0.36, 0.79, 0, 0.795 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 4 && i < 9 ) return glass;                                   // side windows
			if ( j === 5 && ( ( i > 2 && i < 6 ) || i === 8 ) ) return glass;                // windscreen, rear window
			if ( j === 1 && i > 3 ) return i === 4 ? [ b, w ] : w;                           // the white flanks
			return b;

		}, b, '#9fb4d8', 30 );
		for ( let i = 5; i < 9; i ++ ) strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.014, d );
		strip( ribs[ 7 ][ 3 ], ribs[ 7 ][ 4 ], 0.045, b, - 0.004 );             // B-pillar
		for ( const z of [ 0.4, - 0.3 ] ) strip( [ 0.614, 0.3, z ], [ 0.614, 0.68, z ], 0.006, '#8d8d92' );
		strip( [ 0.6, 0.19, 0.55 ], [ 0.6, 0.19, - 0.55 ], 0.03, d );

		// Lettering of tiny flat tiles, three by five to a letter, readable from both sides. z: its middle
		const FONT = { P: [ 7, 5, 7, 4, 4 ], U: [ 5, 5, 5, 5, 7 ], R: [ 7, 5, 6, 5, 5 ], S: [ 7, 4, 7, 1, 7 ], I: [ 7, 2, 2, 2, 7 ], T: [ 7, 2, 2, 2, 2 ], 9: [ 7, 5, 7, 1, 7 ], 1: [ 2, 6, 2, 2, 7 ] };
		const write = ( text, z, y, size ) => { for ( const s of [ - 1, 1 ] ) [ ...text ].forEach( ( ch, n ) => FONT[ ch ].forEach( ( row, r ) => {

			for ( let k = 0; k < 3; k ++ ) if ( row & 4 >> k ) add( new THREE.PlaneGeometry( size * 1.04, size * 1.04 ).rotateY( s * Math.PI / 2 ), d, s * 0.6195, y - r * size, z - s * ( n * 4 + k - text.length * 2 + 1 ) * size );

		} ) ); };
		write( 'PURSUIT', - 0.68, 0.665, 0.021 );
		write( '911', - 0.38, 0.48, 0.026 );

		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.88, - 0.87 ] ) add( new THREE.CylinderGeometry( 0.305, 0.305, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.598, 0.27, z );
			// The badge on the door: still a donut
			for ( const [ r, h, c ] of [ [ 0.11, 0.012, '#e39a4e' ], [ 0.088, 0.02, '#ff6fb5' ], [ 0.034, 0.028, w ] ] ) add( new THREE.CylinderGeometry( r, r, h, 10 ).rotateZ( Math.PI / 2 ), c, s * 0.616, 0.49, 0.08 );
			for ( const z of [ - 0.2, - 0.6 ] ) box( 0.02, 0.022, 0.12, s * 0.612, 0.715, z, d );
			box( 0.1, 0.025, 0.05, s * 0.61, 0.785, 0.38, d );
			box( 0.13, 0.085, 0.1, s * 0.68, 0.82, 0.37, b );
			ball( 0.06, s * 0.565, 0.93, 0.36, b ); box( 0.07, 0.07, 0.02, s * 0.565, 0.93, 0.42, chrome );   // spotlights
			// Narrow angry headlights, orange marker behind them
			box( 0.21, 0.09, 0.03, s * 0.445, 0.545, 1.4, grey ).rotation.z = s * 0.1;
			for ( const x of [ 0.4, 0.49 ] ) box( 0.075, 0.05, 0.03, s * x, 0.54 + ( x - 0.4 ) * 0.1, 1.41, '#fffbd0' ).rotation.z = s * 0.1;
			box( 0.01, 0.08, 0.05, s * 0.62, 0.49, 1.19, '#ff8a1f' );
			box( 0.13, 0.05, 0.03, s * 0.46, 0.36, 1.395, grey );
			// Push bar: two tall curved uprights
			box( 0.05, 0.3, 0.1, s * 0.24, 0.42, 1.51, d ); box( 0.05, 0.14, 0.09, s * 0.24, 0.62, 1.475, d ).rotation.x = - 0.4; box( 0.05, 0.1, 0.09, s * 0.24, 0.24, 1.48, d ).rotation.x = 0.4;
			// Exhausts
			add( new THREE.CylinderGeometry( 0.05, 0.05, 0.1, 10 ).rotateX( Math.PI / 2 ), chrome, s * 0.36, 0.25, - 1.39 );
			add( new THREE.CylinderGeometry( 0.036, 0.036, 0.106, 10 ).rotateX( Math.PI / 2 ), '#050507', s * 0.36, 0.25, - 1.39 );

		}

		// Grille with a cross, bumper, push bar across
		plate( [ [ - 0.3, 0.6 ], [ 0.3, 0.6 ], [ 0.33, 0.55 ], [ 0.27, 0.48 ], [ - 0.27, 0.48 ], [ - 0.33, 0.55 ] ], 1.402, d );
		for ( const y of [ 0.515, 0.565 ] ) box( 0.56, 0.01, 0.012, 0, y, 1.417, grey );
		box( 0.6, 0.02, 0.014, 0, 0.54, 1.419, b ); box( 0.03, 0.11, 0.014, 0, 0.54, 1.419, b );
		plate( [ [ - 0.36, 0.4 ], [ 0.36, 0.4 ], [ 0.31, 0.27 ], [ - 0.31, 0.27 ] ], 1.402, d );
		for ( const y of [ 0.3, 0.335, 0.37 ] ) box( 0.6, 0.008, 0.012, 0, y, 1.417, grey );
		for ( const y of [ 0.45, 0.645 ] ) box( 0.5, 0.045, 0.05, 0, y, y > 0.5 ? 1.475 : 1.52, d );
		box( 0.98, 0.03, 0.14, 0, 0.2, 1.33, d );
		// The tail: one ring of light from side to side, white bumper, plate
		plate( [ [ - 0.555, 0.595 ], [ 0.555, 0.595 ], [ 0.565, 0.34 ], [ - 0.565, 0.34 ] ], - 1.414, w );
		plate( [ [ - 0.54, 0.75 ], [ 0.54, 0.75 ], [ 0.555, 0.6 ], [ - 0.555, 0.6 ] ], - 1.414, d );
		lamp( 0.98, 0.022, 0, 0.732, - 1.42 );
		for ( const s of [ - 1, 1 ] ) { lamp( 0.17, 0.05, s * 0.43, 0.655, - 1.42 ); box( 0.17, 0.016, 0.02, s * 0.27, 0.652, - 1.43, red ).rotation.z = - s * 0.3; }
		box( 0.38, 0.016, 0.02, 0, 0.678, - 1.43, red );
		box( 0.26, 0.11, 0.012, 0, 0.49, - 1.422, '#e9edf2' ); box( 0.26, 0.026, 0.014, 0, 0.532, - 1.423, '#2b52a8' );
		for ( const x of [ - 0.08, - 0.04, 0, 0.04, 0.08 ] ) box( 0.024, 0.04, 0.014, x, 0.478, - 1.424, '#2b52a8' );
		box( 0.5, 0.09, 0.06, 0, 0.25, - 1.38, d );
		// Slim light bar, blue on the car's right, red on its left, and two more flashers behind the rear window
		box( 0.94, 0.03, 0.16, 0, 1.085, - 0.14, d ); box( 0.1, 0.055, 0.17, 0, 1.125, - 0.14, chrome );
		for ( const [ x, lit, dark, turn ] of [ [ - 0.38, '#3f8cff', '#23407f', 0 ], [ - 0.16, '#a8dcff', '#4a5f8c', 0.5 ], [ 0.16, '#ff9a8a', '#8c4a50', 0 ], [ 0.38, '#ff3a2e', '#8c1420', 0.5 ] ] ) beacon( 0.21, 0.055, 0.17, x, 1.125, - 0.14, lit, dark, turn );
		for ( const [ x, lit, dark, turn ] of [ [ - 0.2, '#3f8cff', '#152343', 0.25 ], [ 0.2, '#ff3a2e', '#43141a', 0.75 ] ] ) beacon( 0.13, 0.03, 0.03, x, 0.9, - 0.98, lit, dark, turn );
		box( 0.98, 0.07, 2.3, 0, 0.23, 0, d );
		axle( 0.88, 0.52, 0.27, 0.2, d, d, true );
		axle( - 0.87, 0.52, 0.27, 0.2, d, d );
		// Black steel wheels with a chrome cap
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.set( 1, 0.3, 0.3 );
			add( new THREE.CylinderGeometry( 0.19, 0.19, 0.206, 14 ).rotateZ( Math.PI / 2 ), '#25262d', 0, 0, 0, tyre );
			for ( let i = 0; i < 5; i ++ ) { const a = i / 5 * Math.PI * 2; box( 0.216, 0.08, 0.05, 0, Math.cos( a ) * 0.125, Math.sin( a ) * 0.125, '#545864', tyre ).rotation.x = a; }
			add( new THREE.CylinderGeometry( 0.055, 0.055, 0.236, 8 ).rotateZ( Math.PI / 2 ), chrome, 0, 0, 0, tyre );

		}

	},
	// The compact everybody's neighbour had, round lamps, red line round the grille and all. And then the back end
	duese( { box, ball, add, axle, jets, lamp, fan } ) {

		const c = '#2476e8', dc = '#1a5bbd', d = '#15151d', glass = '#8fdcf0', steel = '#b4b9c4', hot = '#6e5a52', r = '#ff2f3e';
		const tube = ( r0, r1, l, color, x, y, z ) => add( new THREE.CylinderGeometry( r0, r1, l, 12 ).rotateX( Math.PI / 2 ), color, x, y, z );
		box( 1.12, 0.34, 2.1, 0, 0.5, 0, c );
		box( 1.06, 0.12, 0.66, 0, 0.72, 0.7, c ).rotation.x = 0.08;   // short sloping bonnet
		box( 0.98, 0.34, 1.3, 0, 0.84, - 0.3, glass );
		box( 0.94, 0.07, 1.16, 0, 1.04, - 0.36, c );
		for ( const s of [ - 1, 1 ] ) {

			box( 0.05, 0.36, 0.07, s * 0.48, 0.85, 0.32, c ).rotation.x = - 0.42;
			box( 0.05, 0.34, 0.06, s * 0.48, 0.85, - 0.24, d );
			box( 0.06, 0.36, 0.34, s * 0.48, 0.85, - 0.78, c );   // the famous thick rear pillar
			box( 0.03, 0.07, 2.06, s * 0.565, 0.47, 0, d );
			box( 0.02, 0.02, 2.06, s * 0.58, 0.49, 0, r );
			for ( const z of [ 0.64, - 0.66 ] ) box( 0.08, 0.12, 0.66, s * 0.56, 0.56, z, d );   // flared arches
			tube( 0.1, 0.1, 0.05, '#fffbd0', s * 0.4, 0.56, 1.06 );
			tube( 0.06, 0.06, 0.05, '#fffbd0', s * 0.23, 0.56, 1.06 );
			box( 0.07, 0.1, 0.12, s * 0.58, 0.82, 0.3, d );
			lamp( 0.2, 0.14, s * 0.43, 0.6, - 1.06 );

		}

		box( 1.02, 0.22, 0.04, 0, 0.56, 1.04, d );
		for ( const y of [ 0.45, 0.67 ] ) box( 1.04, 0.02, 0.05, 0, y, 1.05, r );
		for ( const s of [ - 1, 1 ] ) box( 0.02, 0.22, 0.05, s * 0.52, 0.56, 1.05, r );
		box( 1.16, 0.15, 0.16, 0, 0.35, 1.06, d ); box( 1.16, 0.15, 0.16, 0, 0.35, - 1.06, d );
		box( 0.96, 0.05, 0.2, 0, 1.06, - 0.98, d );
		// The engine: lies along the roof, fan in front, nozzle far out over the tailgate
		for ( const z of [ - 0.2, - 0.75 ] ) box( 0.2, 0.14, 0.14, 0, 1.12, z, d );
		tube( 0.25, 0.27, 1.15, steel, 0, 1.38, - 0.5 );
		add( new THREE.TorusGeometry( 0.25, 0.05, 6, 14 ), r, 0, 1.38, 0.09 );
		tube( 0.22, 0.22, 0.02, d, 0, 1.38, 0.085 );
		fan( 0.22, 0, 1.38, 0.11, '#e8ecf2', C.yellow );
		for ( const z of [ - 0.2, - 0.7 ] ) tube( 0.285, 0.285, 0.05, dc, 0, 1.38, z );
		tube( 0.26, 0.19, 0.42, hot, 0, 1.38, - 1.27 );
		add( new THREE.CylinderGeometry( 0.15, 0.15, 0.02, 10 ).rotateX( Math.PI / 2 ), '#ff9a3f', 0, 1.38, - 1.485, undefined, true );
		axle( 0.66, 0.54, 0.26, 0.22, d, steel, true );
		axle( - 0.66, 0.54, 0.26, 0.24, d, steel );
		jets( 0, 1.38, - 1.48, 1.5, '#ff7a1f', '#8fd8ff' );

	},
	// Endurance racer: frog eyes on tall front wings, roof falling away to wide hips, swan-neck wing
	elfer(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, gloss, strip, bundle } = k, { b, sheen, g, deep, d, carbon, mesh, w, r, v: violet, blue, silver } = LIME, { PI } = Math;
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 60), weave = (m) => gloss(m, '#9aa0b4', 30), stay = (m) => { m.userData.stay = true; return m; };
		const { ribs, skin, glass } = limeSkin(k), side = (v) => [v[2], v[1]], flank = (v) => 0.5 - Math.abs(v[0]), top = (v) => [v[0], v[2]], back = (v) => [-v[0], v[2]], face = (v) => [v[0], v[1]];
		const lit = (m, color) => { m.material.dispose(); m.material = new THREE.MeshBasicMaterial({ color }); return m; };

		// Real openings: three in the nose, a long slot for the lights at the back
		const grille = [[-0.24, 0.215], [0.24, 0.215], [0.26, 0.335], [-0.26, 0.335]], duct = [[0.29, 0.22], [0.41, 0.235], [0.43, 0.3], [0.36, 0.335], [0.3, 0.335]];
		const lights = [[-0.575, 0.52], [0.575, 0.52], [0.58, 0.555], [0.5, 0.592], [-0.5, 0.592], [-0.58, 0.555]];
		punch(skin, 1.25, [grille, duct, mirrored(duct)]); punch(skin, -1.26, [lights]);
		sketch(k, skin, carbon, 0.004, [[[-0.5, 0.18], [0.5, 0.18], [0.53, 0.3], [0.42, 0.375], [-0.42, 0.375], [-0.53, 0.3]]], face, (v) => 1.215 - v[2]);
		tub(k, grille, 1.254, 1.19, '#0a0a0e'); for (const o of [duct, mirrored(duct)]) tub(k, o, 1.254, 1.19, '#0a0a0e');
		tub(k, lights, -1.26, -1.21, d);
		// Mesh, and a word in points of light behind it
		bundle([...Array.from({ length: 11 }, (_, i) => brick(0.005, 0.115, 0.006, (i - 5) * 0.044, 0.275, 1.225)), ...[0.245, 0.275, 0.305].map((y) => brick(0.48, 0.005, 0.006, 0, y, 1.225))], mesh);
		lit(bundle(chalk('SOUR', 0, 0.24, 0.07, 0.013, 0).map((p) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.004, bevelEnabled: false }).translate(0, 0, 1.232)), w), '#eaffb0');

		// Side windows: the door's, and a black one behind it that ends in a point
		const pane = (color, lift, ...o) => shiny(sketch(k, skin, color, lift, o, side, (v) => 0.64 - v[1], flank2));
		function flank2(v) { return 0.38 - Math.abs(v[0]); }
		pane(d, 0.003, [[0.375, 0.655], [0.09, 0.868], [-0.1, 0.888], [-0.37, 0.878], [-0.41, 0.668], [-0.2, 0.655]], [[-0.36, 0.67], [-0.34, 0.88], [-0.54, 0.84], [-0.7, 0.78], [-0.8, 0.728], [-0.76, 0.704], [-0.56, 0.69]]);
		pane('#3a4456', 0.0055, [[0.325, 0.672], [0.075, 0.85], [-0.1, 0.868], [-0.325, 0.86], [-0.35, 0.684], [-0.2, 0.672]]);
		bundle([0, 1].flatMap((i) => [-1, 1].map((s) => new THREE.TorusGeometry(0.02, 0.005, 4, 12).rotateY(PI / 2).applyMatrix4(new THREE.Matrix4().makeRotationZ(s * 0.72)).translate(s * (0.535 - i * 0.04), 0.765 + i * 0.05, -0.45))), mesh);

		// Green bands with arrows, all of them blown to the rear: nose, below the windows, along the sill and over the hip, behind the wheel
		const lows = (v) => v[1] - 0.69, only = [flank, lows];
		arrows(k, skin, [[1.3, 0.27], [1.14, 0.3], [1.075, 0.37]], 0.07, side, (v) => 0.45 - Math.abs(v[0]));
		arrows(k, skin, [[0.6, 0.655], [0.4, 0.61], [-0.12, 0.605]], 0.05, side, ...only);
		arrows(k, skin, [[0.4, 0.14], [-0.16, 0.16], [-0.32, 0.24], [-0.42, 0.36]], 0.075, side, ...only);
		arrows(k, skin, [[-1.04, 0.33], [-1.1, 0.375], [-1.17, 0.4]], 0.075, side, (v) => 0.45 - Math.abs(v[0]));
		arrows(k, skin, [[0.43, -0.6], [0.455, -0.8], [0.475, -1.0]], 0.05, (v) => [Math.abs(v[0]), v[2]], (v) => 0.67 - v[1]);

		// Start number, a word and the arrow of the door handle, readable from both sides
		for (const s of [-1, 1]) {

			const here = (v) => 0.4 - s * v[0], on = (z) => (v) => [-s * (v[2] - z), v[1]], board = on(0.24), word = on(-0.13), lean = s * 0.03;
			sketch(k, skin, r, 0.009, [[[-0.135 - lean, 0.285], [0.135 - lean, 0.285], [0.135 + lean, 0.57], [-0.135 + lean, 0.57]]], board, here);
			sketch(k, skin, w, 0.0105, [[[-0.122 - lean, 0.3], [0.122 - lean, 0.3], [0.122 + lean, 0.49], [-0.122 + lean, 0.49]]], board, here);
			sketch(k, skin, w, 0.0105, chalk('LIME', 0, 0.508, 0.045, 0.011, 0), board, here);
			sketch(k, skin, d, 0.012, chalk('11', 0, 0.325, 0.14, 0.036, 0), board, here);
			sketch(k, skin, d, 0.009, chalk('SOUR', 0, 0.35, 0.115, 0.03, 0.2), word, here);
			sketch(k, skin, d, 0.009, chalk('SOUR', 0, 0.63, 0.05, 0.012, 0.2), on(-0.93), here);
			// The intake in the hip
			sketch(k, skin, '#0a0a0e', 0.008, [[[-0.4, 0.545], [-0.53, 0.54], [-0.525, 0.48], [-0.43, 0.3], [-0.36, 0.3]]], side, here);
			sketch(k, skin, mesh, 0.0095, [0, 1, 2, 3, 4].map((i) => [[-0.375 - i * 0.008, 0.325 + i * 0.045], [-0.43 - i * 0.021, 0.325 + i * 0.045], [-0.43 - i * 0.021, 0.333 + i * 0.045], [-0.375 - i * 0.008, 0.333 + i * 0.045]]), side, here);
			// Behind the front wheel the air comes out through a comb
			sketch(k, skin, '#0a0a0e', 0.008, [[[0.5, 0.555], [0.43, 0.545], [0.4, 0.4], [0.4, 0.2], [0.47, 0.2], [0.5, 0.4]]], side, here);
			sketch(k, skin, b, 0.0095, [0, 1, 2, 3].map((i) => [[0.5, 0.42 + i * 0.03], [0.425, 0.41 + i * 0.03], [0.425, 0.418 + i * 0.03], [0.5, 0.43 + i * 0.03]]), side, here);
			// And behind the back one
			sketch(k, skin, '#0a0a0e', 0.008, [[[-1.2, 0.36], [-1.27, 0.34], [-1.27, 0.24], [-1.16, 0.2], [-1.15, 0.28]]], side, here);

		}

		// Round eyes: pots that sit in the wings, black with four points of light
		for (const s of [-1, 1]) {

			const eye = stay(new THREE.Group()); eye.position.set(s * 0.472, 0.542, 1.088); eye.lookAt(s * 0.7, 1.15, 1.98); body.add(eye);
			const disc = (r0, r1, l, z, color) => add(new THREE.CylinderGeometry(r0, r1, l, 22).rotateX(PI / 2), color, 0, 0, z, eye);
			paint(disc(0.122, 0.15, 0.16, -0.08, b)); disc(0.116, 0.116, 0.006, 0.001, deep); disc(0.109, 0.109, 0.008, 0.002, d);
			bundle([brick(0.19, 0.007, 0.004, 0, 0, 0.007), brick(0.007, 0.19, 0.004, 0, 0, 0.007)], mesh, eye);
			lit(bundle([-1, 1].flatMap((a) => [-1, 1].map((c) => brick(0.05, 0.042, 0.006, a * 0.04, c * 0.036, 0.009))), w, eye), '#f6ff5a');

		}

		// A slice of lime on the bonnet, and one on the roof
		const slice = (m, x, z, rad, at, ...where) => {

			const ring = (q, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * PI * 2) * q, z + Math.sin(i / n * PI * 2) * q]);
			sketch(k, m, deep, 0.007, [ring(rad)], at, ...where); sketch(k, m, w, 0.0085, [ring(rad * 0.88)], at, ...where);
			sketch(k, m, '#a8ea3a', 0.01, Array.from({ length: 8 }, (_, i) => [0.1, 0.26, 0.5, 0.685].map((t, j) => { const a = (i + t) / 8 * PI * 2, q = rad * (j === 0 || j === 3 ? 0.76 : 0.79); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }).concat([[x + Math.cos((i + 0.39) / 8 * PI * 2) * rad * 0.16, z + Math.sin((i + 0.39) / 8 * PI * 2) * rad * 0.16]])), at, ...where);

		};
		slice(skin, 0, 0.72, 0.13, top, (v) => 0.4 - v[1]);
		sketch(k, skin, d, 0.008, chalk('SOUR', 0, -1.1, 0.1, 0.026, 0), (v) => [v[0], -v[2]], (v) => 0.4 - v[1]);
		slice(skin, 0, -0.2, 0.2, top, (v) => 0.9 - v[1]);
		sketch(k, skin, d, 0.004, chalk('11', 0, -0.52, 0.11, 0.028, 0), back, (v) => 0.85 - v[1]);

		// Windscreen: black strip with a sponsor, wiper upright, the number glowing behind the glass
		sketch(k, glass, d, 0.003, [[[-0.5, 0.05], [0.5, 0.05], [0.5, 0.16], [-0.5, 0.16]]], top, (v) => -v[2]);
		sponsor(add, 10, 0.4, 0.075, 0, 0.955, 0.115, -PI / 2 + 0.503, 0);
		lit(sketch(k, glass, blue, 0.006, chalk('11', 0.25, 0.83, 0.05, 0.01, 0), face, (v) => -v[2]), '#5b8cff');
		box(0.014, 0.012, 0.3, 0.03, 0.865, 0.285, d).rotation.set(0.51, 0.18, 0);

		// Gaps of doors and bonnet, sills, handles
		sketch(k, skin, d, 0.0035, [...outline([[0.4, 0.64], [0.41, 0.24], [0.36, 0.2], [-0.2, 0.2], [-0.33, 0.29], [-0.35, 0.64]], 0.007)], side, flank, lows);
		sketch(k, skin, d, 0.0035, [...outline([[0.31, 1.17], [0.36, 0.84], [0.43, 0.54]], 0.007), ...outline([[-0.31, 1.17], [-0.36, 0.84], [-0.43, 0.54]], 0.007)], top, (v) => 0.42 - v[1]);
		strip([0.605, 0.125, 0.44], [0.605, 0.125, -0.42], 0.05, carbon); strip([0.63, 0.105, 0.42], [0.63, 0.105, -0.4], 0.018, b, 0);
		// Slats of the engine cover, a slot below the ducktail
		sketch(k, skin, '#0a0a0e', 0.004, [0, 1, 2].map((i) => [[-0.27, -1.035 - i * 0.045], [0.27, -1.035 - i * 0.045], [0.27, -1.062 - i * 0.045], [-0.27, -1.062 - i * 0.045]]), top, (v) => 0.6 - v[1]);
		paint(slab(1.02, [[-1.13, 0.69], [-1.21, 0.71], [-1.32, 0.735], [-1.325, 0.722], [-1.25, 0.65], [-1.18, 0.655]], b));

		for (const s of [-1, 1]) {

			for (const [z, x, rad] of [[0.75, 0.645, 0.297], [-0.74, 0.665, 0.31]]) {

				add(new THREE.CylinderGeometry(rad, rad, 0.06, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * x, 0.27, z);
				paint(add(new THREE.TorusGeometry(rad + 0.012, 0.022, 5, 18, PI).rotateY(PI / 2), b, s * (x + 0.012), 0.27, z));

			}
			// Two fins per corner, violet mirrors on black feet
			for (const [h, l] of [[0.32, 0.15], [0.22, 0.19]]) weave(box(0.12, 0.012, l, s * 0.645, h, 1.06, carbon)).rotation.set(0.25, 0, s * 0.2);
			box(0.12, 0.018, 0.03, s * 0.6, 0.7, 0.3, d); const mirror = shiny(add(new THREE.SphereGeometry(0.064, 10, 7), violet, s * 0.69, 0.735, 0.3)); mirror.scale.set(1.15, 0.72, 0.85); box(0.11, 0.055, 0.012, s * 0.69, 0.735, 0.252, '#9fc4e8');
			// Tail lights in their slot
			lamp(0.24, 0.026, s * 0.4, 0.555, -1.225); body.children.at(-1).scale.set(0.6, 0.45, 1);
			// Swan necks: they come up from the tail and hold the wing from above, with a hole in them
			for (const o of [[[-0.98, 0.72], [-1.03, 0.99], [-1.075, 1.04], [-1.105, 1.015], [-1.07, 0.96], [-1.03, 0.7]], [[-1.1, 0.68], [-1.13, 0.93], [-1.16, 1.0], [-1.19, 0.99], [-1.17, 0.92], [-1.14, 0.67]], [[-1.06, 1.045], [-1.09, 1.065], [-1.3, 1.06], [-1.32, 1.03], [-1.1, 1.0]]]) weave(stay(slab(0.02, o, d, s * 0.27)));
			const plate = paint(stay(slab(0.018, [[-1.15, 0.885], [-1.14, 1.01], [-1.44, 1.055], [-1.47, 0.86], [-1.2, 0.84]], b, s * 0.68)));
			for (const m of arrows(k, plate, [[-1.13, 0.94], [-1.32, 0.95]], 0.06, side, (v) => 0.005 - s * v[0])) stay(m).position.x = s * 0.68;

		}

		// Splitter with a bright edge, a red hook
		const lip = [[0, 1.33], [0.3, 1.315], [0.52, 1.24], [0.64, 1.12], [0.68, 0.98], [0.62, 0.94], [0, 1.05]], flat = (points, at, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape([...points, ...points.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }).rotateX(PI / 2), color, 0, at + h, 0);
		weave(stay(flat(lip, 0.115, 0.024, carbon))); stay(flat(lip.map(([x, z], i) => i < 5 ? [x * 1.012, z + 0.008] : [x, z]), 0.12, 0.01, b));
		shiny(box(0.09, 0.012, 0.03, -0.3, 0.395, 1.262, r));

		// The tail: one red line from side to side, plate, two pipes in the middle, the diffuser with its fins
		lit(box(0.9, 0.009, 0.012, 0, 0.58, -1.25, r), '#ff2f3e');
		box(0.3, 0.07, 0.01, 0, 0.455, -1.264, w); bundle(chalk('LIME', 0, 0.436, 0.042, 0.01, 0).map((p) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(-x, y))), { depth: 0.004, bevelEnabled: false }).translate(0, 0, -1.274)), d);
		weave(slab(1.08, [[-1.03, 0.13], [-1.2, 0.2], [-1.268, 0.3], [-1.268, 0.385], [-1.1, 0.36]], carbon));
		for (const x of [-0.07, 0.07]) { shiny(add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14).rotateX(PI / 2), silver, x, 0.35, -1.26)); add(new THREE.CircleGeometry(0.04, 14).rotateY(PI), '#050507', x, 0.35, -1.3111); }
		stay(slab(0.92, [[-1.08, 0.205], [-1.26, 0.2], [-1.26, 0.215], [-1.08, 0.225]], carbon));
		for (const x of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) weave(stay(slab(0.016, [[-1.05, 0.11], [-1.25, 0.11], [-1.265, 0.21], [-1.1, 0.22]], carbon, x)));

		// The park bench: black below, painted above
		const blade = paint(stay(slab(1.35, [[-1.14, 0.965], [-1.16, 0.985], [-1.29, 1], [-1.43, 1.035], [-1.44, 1.02], [-1.29, 0.97]], b)));
		stay(sketch(k, blade, d, 0.004, chalk('SOUR', 0, -1.4, 0.19, 0.036, 0.2), back, (v) => 0.985 - v[1]));
		for (const s of [-1, 1]) arrows(k, blade, [[s * 0.66, -1.29], [s * 0.42, -1.29]], 0.09, top, (v) => 0.985 - v[1]).forEach(stay);
		// Aerials and the hatch on the roof
		bundle([new THREE.CylinderGeometry(0.004, 0.007, 0.3, 5).translate(0.12, 1.12, -0.36), brick(0.03, 0.02, 0.05, 0.12, 0.985, -0.36), new THREE.CylinderGeometry(0.003, 0.004, 0.2, 4).rotateX(-0.12).translate(-0.12, 1.06, 0.04)], d);
		box(1.02, 0.07, 2.2, 0, 0.165, 0, d);

		axle(0.75, 0.577, 0.265, 0.21, d, d, true);
		axle(-0.74, 0.582, 0.275, 0.24, d, d);
		// Black wheels with ten thin spokes, blue lettering with yellow marks on the tyres, one nut in the middle
		for (const { hub, w: tyre, front } of wheels) {

			const h = tyre.geometry.parameters.height, m = front ? 1 : 1.04, out = Math.sign(hub.position.x), spokes = [];
			tyre.children[0].scale.set(1.02, 0.25, 0.25);
			shiny(add(new THREE.CylinderGeometry(0.2 * m, 0.2 * m, h + 0.004, 20).rotateZ(PI / 2), '#2b2d36', 0, 0, 0, tyre));
			bundle([0.4, 0.4 + PI].flatMap((a) => [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45].map((e) => brick(h + 0.01, 0.03, 0.045, 0, Math.cos(a + e) * 0.232 * m, Math.sin(a + e) * 0.232 * m, a + e))), blue, tyre);
			bundle([0.4, 0.4 + PI].flatMap((a) => [-0.62, 0.62].map((e) => brick(h + 0.01, 0.03, 0.03, 0, Math.cos(a + e) * 0.232 * m, Math.sin(a + e) * 0.232 * m, a + e))), '#ffe135', tyre);
			for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; spokes.push(brick(h + 0.022, 0.17 * m, 0.016, 0, Math.cos(a) * 0.108 * m, Math.sin(a) * 0.108 * m, a + (i % 2 ? 0.1 : -0.1))); }
			shiny(bundle(spokes, '#0c0c10', tyre)); shiny(box(0.012, 0.12, 0.05, out * (h / 2 + 0.002), 0.03, front ? -0.115 : 0.12, r, hub));
			shiny(add(new THREE.CylinderGeometry(0.03, 0.03, h + 0.034, 8).rotateZ(PI / 2), silver, 0, 0, 0, tyre));

		}
		sharpen(body, FROG);
		fuse(body, body.children.filter((m) => m.isMesh && m.material.isMeshLambertMaterial && !m.material.map && m.material.side === THREE.FrontSide));
		jets(0.07, 0.35, -1.31, 0.9, '#a8f03a', '#fff27a');

	},
	// Mid-engined coupe in screaming orange: cab far forward, black blades behind the doors, wide mesh front and rear
	zehner( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate, slab } ) {

		const o = '#ff5a00', d = '#121318', glass = '#26303d', dark = '#171b23', light = '#eaf6ff', red = '#e0142c', grey = '#5b606b', mesh = '#3a3e48';
		// Sections as in familie
		const sections = [
			[ 1.35, 0.42, 0.2, 0.5, 0.29, 0.51, 0.4, 0.47, 0.5, 0.38, 0.545, 0.25, 0.56, 0, 0.565 ],
			[ 1.2, 0.56, 0.17, 0.615, 0.3, 0.62, 0.46, 0.575, 0.575, 0.47, 0.615, 0.33, 0.615, 0, 0.62 ],
			[ 0.92, 0.6, 0.16, 0.64, 0.32, 0.64, 0.52, 0.605, 0.675, 0.52, 0.7, 0.37, 0.68, 0, 0.685 ],
			[ 0.64, 0.585, 0.16, 0.615, 0.32, 0.61, 0.54, 0.585, 0.69, 0.545, 0.715, 0.46, 0.72, 0, 0.735 ],
			[ 0.48, 0.58, 0.16, 0.605, 0.32, 0.6, 0.55, 0.58, 0.695, 0.555, 0.725, 0.48, 0.795, 0, 0.825 ],
			[ 0.1, 0.58, 0.16, 0.6, 0.32, 0.595, 0.55, 0.58, 0.7, 0.455, 0.915, 0.38, 0.965, 0, 0.99 ],
			[ - 0.18, 0.58, 0.16, 0.605, 0.32, 0.6, 0.625, 0.585, 0.715, 0.445, 0.93, 0.37, 0.98, 0, 1.005 ],
			[ - 0.46, 0.585, 0.16, 0.625, 0.33, 0.635, 0.655, 0.6, 0.745, 0.44, 0.895, 0.365, 0.95, 0, 0.975 ],
			[ - 0.8, 0.605, 0.16, 0.655, 0.34, 0.665, 0.56, 0.625, 0.775, 0.47, 0.82, 0.38, 0.855, 0, 0.875 ],
			[ - 1.14, 0.6, 0.2, 0.65, 0.36, 0.655, 0.57, 0.605, 0.755, 0.5, 0.775, 0.39, 0.775, 0, 0.78 ],
			[ - 1.32, 0.56, 0.27, 0.615, 0.37, 0.615, 0.56, 0.575, 0.725, 0.5, 0.74, 0.38, 0.745, 0, 0.75 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 3 && i < 7 ) return i > 5 ? dark : glass;                    // side windows
			if ( j === 5 && ( i === 3 || i === 4 ) ) return glass;                           // windscreen
			if ( j === 5 && ( i === 6 || i === 7 ) ) return dark;                            // rear window over the engine
			if ( j === 1 && i === 6 ) return d;                                              // the blade, below the shoulder
			if ( j === 0 && i > 2 && i < 8 ) return d;                                       // sills
			return o;

		}, o, '#ffd9b0', 26 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 4; i < 7; i ++ ) strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.016, d );
		strip( ribs[ 6 ][ 3 ], ribs[ 6 ][ 4 ], 0.035, d, - 0.006 );                                     // B-pillar
		strip( ribs[ 6 ][ 2 ], ribs[ 7 ][ 2 ], 0.014, d ); strip( ribs[ 6 ][ 1 ], ribs[ 6 ][ 2 ], 0.012, '#a83a00' );
		strip( mix( 4, 1, 0.1 ), ribs[ 6 ][ 1 ], 0.012, '#c94600' );                                    // crease in the door
		strip( [ 0.6, 0.35, 0.44 ], [ 0.6, 0.67, 0.44 ], 0.007, '#a83a00' );                            // gap at the front of the door
		strip( [ 0.62, 0.16, 0.56 ], [ 0.64, 0.16, - 0.5 ], 0.03, d );                                  // skirts
		for ( let i = 0; i < 4; i ++ ) box( 0.56, 0.014, 0.03, 0, 0.95 - i * 0.031, - 0.55 - i * 0.085, mesh ).rotation.x = - 0.3;   // louvres over the engine

		for ( const s of [ - 1, 1 ] ) {

			for ( const [ z, x, c ] of [ [ 0.86, 0.615, o ], [ - 0.8, 0.64, o ] ] ) {

				add( new THREE.CylinderGeometry( 0.3, 0.3, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * x, 0.265, z );
				gloss( add( new THREE.TorusGeometry( 0.31, 0.02, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), c, s * ( x + 0.017 ), 0.265, z ), '#ffd9b0', 26 );

			}

			box( 0.02, 0.022, 0.12, s * 0.598, 0.655, - 0.09, d );                                         // handle, right in front of the blade
			box( 0.1, 0.025, 0.05, s * 0.61, 0.735, 0.4, d );
			gloss( box( 0.14, 0.085, 0.1, s * 0.69, 0.775, 0.385, d ) );
			// Flat wedge of a headlight, its band of light along the lower edge and up the outer end
			const eye = add( new THREE.ExtrudeGeometry( new THREE.Shape( [ [ - 0.15, - 0.012 ], [ 0.13, 0.035 ], [ 0.13, 0.095 ], [ - 0.09, 0.05 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x * s, y ) ) ), { depth: 0.03, bevelEnabled: false } ), dark, s * 0.465, 0.485, 1.305 );
			eye.rotation.y = s * 0.6; eye.material.side = THREE.DoubleSide;
			for ( const [ x, y, w, h, a ] of [ [ - 0.01, 0.013, 0.27, 0.014, 0.166 ], [ 0.12, 0.065, 0.014, 0.06, 0 ] ] ) box( w, h, 0.012, x * s, y, 0.036, light, eye, true ).rotation.z = a * s;
			for ( const x of [ - 0.03, 0.05 ] ) ball( 0.02, x * s, 0.047 + x * 0.1, 0.03, '#ffffff', 1, eye );
			// Corner intakes with mesh, dive planes
			const side = box( 0.2, 0.13, 0.03, s * 0.53, 0.335, 1.3, d ); side.rotation.y = s * 0.72;
			for ( const y of [ 0.3, 0.335, 0.37 ] ) box( 0.17, 0.008, 0.035, s * 0.533, y, 1.303, mesh ).rotation.y = s * 0.72;
			for ( const y of [ 0.27, 0.39 ] ) { const m = box( 0.05, 0.014, 0.17, s * 0.64, y, 1.17, d ); m.rotation.set( - 0.35, s * 0.2, 0 ); }
			// Rear lights with a dark lower half, black corners, big oval tailpipes
			box( 0.25, 0.085, 0.03, s * 0.455, 0.655, - 1.315, dark ).rotation.y = s * 0.2;
			lamp( 0.23, 0.045, s * 0.455, 0.672, - 1.335 );
			box( 0.05, 0.27, 0.2, s * 0.625, 0.36, - 1.24, d );
			const pipe = add( new THREE.CylinderGeometry( 0.085, 0.085, 0.1, 12 ).rotateX( Math.PI / 2 ), grey, s * 0.43, 0.33, - 1.34 ); pipe.scale.x = 1.35;
			const hole = add( new THREE.CylinderGeometry( 0.066, 0.066, 0.106, 12 ).rotateX( Math.PI / 2 ), '#050507', s * 0.43, 0.33, - 1.34 ); hole.scale.x = 1.4;
			// Fixed wing on two bent struts
			slab( 0.03, [ [ - 1.02, 0.76 ], [ - 1.13, 0.905 ], [ - 1.26, 0.915 ], [ - 1.24, 0.88 ], [ - 1.16, 0.87 ], [ - 1.1, 0.76 ] ], d, s * 0.3 );
			slab( 0.025, [ [ - 1.1, 0.895 ], [ - 1.12, 0.95 ], [ - 1.36, 0.98 ], [ - 1.38, 0.9 ] ], d, s * 0.665 );

		}

		// The face: wide six-cornered grille, three slots above it, splitter
		plate( [ [ - 0.3, 0.475 ], [ 0.3, 0.475 ], [ 0.385, 0.4 ], [ 0.31, 0.235 ], [ - 0.31, 0.235 ], [ - 0.385, 0.4 ] ], 1.352, d );
		for ( let i = 0; i < 5; i ++ ) box( 0.6 + ( i === 3 ? 0.08 : 0 ), 0.008, 0.012, 0, 0.27 + i * 0.043, 1.366, mesh );
		for ( let i = - 4; i < 5; i ++ ) box( 0.008, 0.2, 0.012, i * 0.075, 0.355, 1.364, mesh );
		for ( const x of [ - 0.17, 0, 0.17 ] ) box( 0.14, 0.014, 0.02, x, 0.505, 1.352, d );
		box( 1.06, 0.022, 0.2, 0, 0.19, 1.29, d );
		// Badge: a slice of orange
		add( new THREE.CylinderGeometry( 0.042, 0.042, 0.012, 10 ).rotateX( 1.25 ), '#fff2d8', 0, 0.588, 1.29 );
		add( new THREE.CylinderGeometry( 0.032, 0.032, 0.02, 10 ).rotateX( 1.25 ), '#ffb01f', 0, 0.588, 1.29 );
		// The tail: mesh right across below the lights, diffuser with fins
		box( 1.08, 0.12, 0.03, 0, 0.555, - 1.318, d );
		for ( const y of [ 0.52, 0.555, 0.59 ] ) box( 1.02, 0.008, 0.012, 0, y, - 1.338, mesh );
		for ( let i = - 7; i < 8; i ++ ) box( 0.008, 0.1, 0.012, i * 0.07, 0.555, - 1.336, mesh );
		box( 1.16, 0.17, 0.08, 0, 0.315, - 1.29, d );
		for ( const x of [ - 0.24, - 0.08, 0.08, 0.24 ] ) box( 0.016, 0.13, 0.12, x, 0.28, - 1.34, mesh );
		lamp( 0.16, 0.014, 0, 0.42, - 1.335 );
		for ( const [ y, z ] of [ [ 0.345, 1.376 ], [ 0.555, - 1.35 ] ] ) { box( 0.32, 0.07, 0.012, 0, y, z, '#ffffff' ); box( 0.03, 0.07, 0.014, Math.sign( z ) * 0.145, y, z, '#2b62d9' ); for ( const x of [ - 0.09, - 0.045, 0.015, 0.06, 0.105 ] ) box( 0.028, 0.038, 0.016, x * Math.sign( z ), y, z, d ); }
		box( 1.34, 0.028, 0.23, 0, 0.93, - 1.24, d ).rotation.x = 0.1;
		box( 1.04, 0.08, 2.3, 0, 0.23, 0, d );
		axle( 0.86, 0.54, 0.255, 0.21, d, grey, true );
		axle( - 0.8, 0.55, 0.265, 0.25, d, grey );
		// Black wheels with ten spokes, red calipers behind them
		for ( const { w: tyre } of wheels ) {

			const h = tyre.geometry.parameters.height;
			tyre.children[ 0 ].scale.set( 1.03, 0.3, 0.3 );
			add( new THREE.CylinderGeometry( 0.205, 0.205, h + 0.004, 14 ).rotateZ( Math.PI / 2 ), '#5b5e68', 0, 0, 0, tyre );
			for ( let i = 0; i < 10; i ++ ) { const a = i / 10 * Math.PI * 2; box( h + 0.02, 0.17, 0.028, 0, Math.cos( a ) * 0.115, Math.sin( a ) * 0.115, '#101115', tyre ).rotation.x = a; }
			add( new THREE.CylinderGeometry( 0.212, 0.212, h + 0.002, 14 ).rotateZ( Math.PI / 2 ), red, 0, 0, 0, tyre );

		}
		jets( 0.43, 0.33, - 1.4, 0.8, '#ff8a1f', '#7fd4ff' );

	},
	// American van of the nineties, without the high roof many of them got
	van( { shell, strip, plate, gloss, box, ball, add, axle, jets, lamp, wheels } ) {

		const b = '#1d3478', glass = '#25304a', chrome = '#dfe5ee', grey = '#a9b0bd', d = '#14161f';
		const sections = [
			[ 1.42, 0.55, 0.24, 0.6, 0.34, 0.6, 0.6, 0.575, 0.74, 0.53, 0.765, 0.4, 0.78, 0, 0.785 ],
			[ 1.3, 0.6, 0.2, 0.635, 0.34, 0.635, 0.62, 0.605, 0.765, 0.56, 0.795, 0.44, 0.81, 0, 0.82 ],
			[ 0.98, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.62, 0.82, 0.575, 0.85, 0.48, 0.865, 0, 0.88 ],
			[ 0.86, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.625, 0.84, 0.59, 0.87, 0.53, 0.885, 0, 0.9 ],
			[ 0.46, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.625, 0.84, 0.565, 1.29, 0.5, 1.36, 0, 1.385 ],
			[ 0.3, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.625, 0.84, 0.563, 1.3, 0.49, 1.385, 0, 1.42 ],
			[ 0.02, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.625, 0.84, 0.563, 1.3, 0.49, 1.39, 0, 1.43 ],
			[ - 0.62, 0.605, 0.19, 0.64, 0.34, 0.64, 0.62, 0.625, 0.84, 0.563, 1.3, 0.49, 1.39, 0, 1.43 ],
			[ - 1.24, 0.605, 0.2, 0.64, 0.34, 0.64, 0.62, 0.622, 0.84, 0.56, 1.295, 0.49, 1.38, 0, 1.42 ],
			[ - 1.42, 0.58, 0.24, 0.61, 0.34, 0.61, 0.62, 0.595, 0.84, 0.54, 1.27, 0.47, 1.35, 0, 1.385 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 5 && i === 3 ) return glass;                      // windscreen
			if ( j === 3 && i === 3 ) return [ b, glass ];               // the corner of the door window
			if ( j === 3 && ( i === 4 || i === 5 ) ) return glass;       // door window
			return b;

		}, b, '#a9bcf0', 34 );
		strip( ribs[ 3 ][ 5 ], ribs[ 4 ][ 5 ], 0.02, d );
		strip( ribs[ 4 ][ 3 ], [ 0.578, 1.18, 0.46 ], 0.016, d );        // vent window
		for ( const z of [ 0.02, - 0.62 ] ) strip( [ 0.64, 0.24, z ], [ 0.64, 0.62, z ], 0.006, '#101d49' );
		strip( [ 0.64, 0.24, 0.72 ], [ 0.64, 0.62, 0.72 ], 0.006, '#101d49' );
		for ( const [ y, x ] of [ [ 0.62, 0.64 ], [ 0.4, 0.64 ] ] ) strip( [ x, y, 1.28 ], [ x, y, - 1.24 ], 0.012, grey );   // pinstripes
		for ( let i = 4; i < 9; i ++ ) strip( ribs[ i ][ 5 ], ribs[ i + 1 ][ 5 ], 0.014, grey );                              // drip rail

		// Windows set into the flank: a long one at the back, two more in the side doors on the right
		const pane = ( s, l, z ) => { box( 0.02, 0.36, l + 0.04, s * 0.594, 1.075, z, d ).rotation.z = s * 0.134; gloss( box( 0.03, 0.31, l, s * 0.594, 1.075, z, glass ), '#8fb0d8' ).rotation.z = s * 0.134; };
		for ( const s of [ - 1, 1 ] ) {

			pane( s, 0.5, - 0.96 );
			if ( s < 0 ) for ( const z of [ - 0.15, - 0.46 ] ) pane( s, 0.24, z );
			for ( const z of [ 0.88, - 0.84 ] ) {

				add( new THREE.CylinderGeometry( 0.335, 0.335, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), b, s * 0.63, 0.28, z );
				add( new THREE.CylinderGeometry( 0.3, 0.3, 0.056, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.632, 0.27, z );

			}

			gloss( box( 0.15, 0.05, 1.04, s * 0.66, 0.2, 0.02, b ) ); box( 0.1, 0.012, 0.9, s * 0.68, 0.23, 0.02, d );   // running board
			box( 0.02, 0.022, 0.12, s * 0.645, 0.74, 0.1, chrome );
			// Mirrors: chrome, and as big as a toaster
			box( 0.12, 0.02, 0.02, s * 0.67, 0.92, 0.55, d ); gloss( box( 0.12, 0.17, 0.09, s * 0.755, 0.97, 0.55, chrome ), '#ffffff', 30 );
			box( 0.012, 0.07, 0.13, s * 0.642, 0.55, 1.2, '#ff8a1f' );
			// Two square headlights over one long yellowish one
			for ( const x of [ 0.4, 0.51 ] ) box( 0.095, 0.075, 0.03, s * x, 0.66, 1.45, '#fffbe6' );
			box( 0.205, 0.075, 0.03, s * 0.455, 0.53, 1.45, '#f1dfa0' );
			// Wipers
			box( 0.3, 0.012, 0.014, s * 0.2 - 0.06, 0.925, 0.86, d ).rotation.z = - 0.1;
			lamp( 0.11, 0.2, s * 0.525, 0.6, - 1.435 ); box( 0.11, 0.05, 0.02, s * 0.525, 0.525, - 1.465, '#f3ede4' );
			box( 0.012, 0.045, 0.08, s * 0.637, 0.6, - 1.2, '#c3202c' );
			for ( const [ x, w ] of [ [ s * 0.27, 0.4 ] ] ) { box( w + 0.05, 0.35, 0.02, x, 1.08, - 1.42, d ); gloss( box( w, 0.3, 0.03, x, 1.08, - 1.422, glass ), '#8fb0d8' ); }

		}

		// Grille: a silver frame around everything, two rows of black slots, a donut where others have their badge
		box( 1.17, 0.31, 0.03, 0, 0.595, 1.425, grey ); box( 0.66, 0.1, 0.02, 0, 0.662, 1.436, d ); box( 0.66, 0.1, 0.02, 0, 0.528, 1.436, d );
		for ( const y of [ 0.51, 0.545, 0.645, 0.68 ] ) box( 0.66, 0.008, 0.012, 0, y, 1.447, '#6d7482' );
		for ( let x = - 0.27; x < 0.3; x += 0.09 ) for ( const y of [ 0.528, 0.662 ] ) box( 0.008, 0.1, 0.012, x, y, 1.447, '#6d7482' );
		const donut = ( r, x, y, z ) => { for ( const [ k, l, c ] of [ [ 1, 0.02, '#e39a4e' ], [ 0.8, 0.03, '#ff6fb5' ], [ 0.32, 0.036, d ] ] ) add( new THREE.CylinderGeometry( r * k, r * k, l, 12 ).rotateX( Math.PI / 2 ), c, x, y, z ); };
		donut( 0.055, 0, 0.595, 1.45 );
		// Bumpers, with rubber horns in front, and the lip below
		for ( const [ z, e ] of [ [ 1.47, 1 ], [ - 1.47, - 1 ] ] ) {

			gloss( box( 1.2, 0.13, 0.1, 0, 0.36, z, chrome ), '#ffffff', 30 );
			for ( const s of [ - 1, 1 ] ) gloss( box( 0.08, 0.13, 0.22, s * 0.605, 0.36, z - e * 0.09, chrome ), '#ffffff', 30 );
			box( 0.3, 0.09, 0.014, 0, 0.36, z + e * 0.055, '#e9edf2' );

		}
		for ( const s of [ - 1, 1 ] ) box( 0.05, 0.16, 0.04, s * 0.24, 0.36, 1.53, d );
		box( 1.14, 0.06, 0.08, 0, 0.24, 1.42, b ); box( 1.14, 0.012, 0.084, 0, 0.212, 1.42, grey );

		// Spare wheel on the left door in its cover, ladder on the right one. It leads up to a perfectly ordinary roof
		add( new THREE.CylinderGeometry( 0.27, 0.27, 0.13, 16 ).rotateX( Math.PI / 2 ), d, 0.25, 0.68, - 1.55 );
		gloss( add( new THREE.CylinderGeometry( 0.285, 0.285, 0.05, 16 ).rotateX( Math.PI / 2 ), chrome, 0.25, 0.68, - 1.55 ), '#ffffff', 30 );
		add( new THREE.CylinderGeometry( 0.25, 0.25, 0.02, 16 ).rotateX( Math.PI / 2 ), '#1c1f2b', 0.25, 0.68, - 1.62 );
		donut( 0.1, 0.25, 0.68, - 1.625 );
		for ( const x of [ - 0.36, - 0.12 ] ) { box( 0.025, 0.93, 0.025, x, 0.94, - 1.5, chrome ); for ( const y of [ 0.49, 1.39 ] ) box( 0.025, 0.025, 0.1, x, y, - 1.46, chrome ); }
		for ( const y of [ 0.55, 0.77, 0.99, 1.21 ] ) box( 0.24, 0.022, 0.022, - 0.24, y, - 1.5, chrome );
		box( 0.008, 0.95, 0.01, 0, 0.85, - 1.425, '#101d49' );

		add( new THREE.CylinderGeometry( 0.04, 0.04, 0.12, 8 ).rotateX( Math.PI / 2 ), grey, - 0.42, 0.24, - 1.42 );
		jets( 0.42, 0.24, - 1.46, 0.8, '#ff9a3f', '#ffe9b0' );
		box( 1.02, 0.07, 2.5, 0, 0.22, 0, d );
		axle( 0.88, 0.53, 0.27, 0.21, d, d, true );
		axle( - 0.84, 0.53, 0.27, 0.21, d, d );
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.set( 1, 0.3, 0.3 );
			add( new THREE.CylinderGeometry( 0.16, 0.16, 0.216, 14 ).rotateZ( Math.PI / 2 ), grey, 0, 0, 0, tyre );
			for ( let i = 0; i < 5; i ++ ) { const a = i / 5 * Math.PI * 2; box( 0.222, 0.05, 0.05, 0, Math.cos( a ) * 0.1, Math.sin( a ) * 0.1, '#4a4038', tyre ).rotation.x = a; }
			add( new THREE.CylinderGeometry( 0.045, 0.045, 0.24, 8 ).rotateZ( Math.PI / 2 ), chrome, 0, 0, 0, tyre );

		}

	},
	// 24-hour racer: cab right at the back, bonnet as long as the night, lit up in purple
	// A beetle cut open at both ends for the desert, after photos from the user: long-legged, tubes all around, the engine in the open
	kaefer( k ) {

		const { box, add, axle, jets, lamp, wheels, gloss, shell, strip, bundle, slab, aerial, axles } = k, { b, shine, d, tube: grey, pale, spring, red } = BAJA, { PI } = Math, w = '#fffdf2', dark = '#22252e', net = '#0c0c11';
		const paint = ( m ) => gloss( m, shine, 24 );
		bajaNose( k );
		// The cab
		const ribs = shell( [
			[ 0.36, 0.45, 0.3, 0.47, 0.46, 0.465, 0.7, 0.435, 0.835, 0.37, 0.89, 0.25, 0.925, 0, 0.94 ],
			[ 0.15, 0.455, 0.29, 0.478, 0.46, 0.472, 0.7, 0.44, 0.845, 0.375, 1.17, 0.3, 1.225, 0, 1.25 ],
			[ 0.1, 0.455, 0.29, 0.478, 0.46, 0.472, 0.7, 0.44, 0.845, 0.38, 1.185, 0.305, 1.243, 0, 1.268 ],
			[ - 0.14, 0.455, 0.29, 0.478, 0.46, 0.472, 0.7, 0.44, 0.85, 0.385, 1.2, 0.31, 1.262, 0, 1.288 ],
			[ - 0.38, 0.45, 0.3, 0.475, 0.46, 0.47, 0.7, 0.438, 0.85, 0.38, 1.19, 0.3, 1.248, 0, 1.272 ],
		], ( i, j ) => j === 3 || ( j === 5 && ! i ) ? dark : j > 3 && i > 1 ? pale : b, b, shine, 24 );
		strip( ribs[ 0 ][ 5 ], ribs[ 1 ][ 5 ], 0.035, b ); strip( ribs[ 0 ][ 3 ], ribs[ 1 ][ 4 ], 0.03, grey );
		box( 0.52, 0.03, 0.03, 0, 0.945, 0.355, b );
		box( 0.8, 0.5, 0.02, 0, 0.62, - 0.39, d );
		// Nets in the windows, one across the screen, and the cage around them
		const mesh = [];
		for ( const s of [ - 1, 1 ] ) {

			for ( let i = 0; i < 9; i ++ ) mesh.push( brick( 0.007, 0.35, 0.007, s * 0.413, 1.02, 0.16 - i * 0.062, 0, 0, s * 0.18 ) );
			for ( let i = 0; i < 6; i ++ ) mesh.push( brick( 0.007, 0.007, 0.55, s * ( 0.441 - i * 0.011 ), 0.88 + i * 0.058, - 0.1 ) );
			for ( let i = 0; i < 4; i ++ ) mesh.push( brick( 0.005, 0.27, 0.005, s * ( 0.13 + i * 0.05 ), 1.09, 0.262, - 0.6 ) );

		}
		bundle( mesh, net );
		bundle( [ 0, 1, 2 ].flatMap( ( i ) => [ brick( 0.17, 0.004, 0.005, 0.21, 1.02 + i * 0.05, 0.312 - i * 0.034 ), brick( 0.17, 0.004, 0.005, - 0.21, 1.02 + i * 0.05, 0.312 - i * 0.034 ) ] ), net );
		bundle( [
			...twice( 0.02, [ 0.455, 0.85, 0.2 ], [ 0.392, 1.21, 0.1 ], [ 0.398, 1.225, - 0.14 ], [ 0.392, 1.215, - 0.38 ], [ 0.38, 0.93, - 0.78 ], [ 0.37, 0.86, - 1.08 ] ), ...twice( 0.02, [ 0.392, 1.215, - 0.38 ], [ 0.46, 0.85, - 0.4 ] ), ...twice( 0.018, [ 0.46, 0.85, - 0.4 ], [ 0.385, 1.06, - 0.59 ] ), ...twice( 0.018, [ 0.392, 1.215, - 0.38 ], [ 0.12, 0.95, - 0.62 ] ),
			...tube( 0.02, [ 0.392, 1.215, - 0.38 ], [ - 0.392, 1.215, - 0.38 ] ),
			// Hoop around the engine
			...twice( 0.022, [ 0.36, 0.8, - 0.95 ], [ 0.4, 0.62, - 1.2 ], [ 0.36, 0.58, - 1.3 ], [ 0, 0.58, - 1.33 ] ), ...twice( 0.022, [ 0.4, 0.62, - 1.2 ], [ 0.42, 0.55, - 0.98 ], [ 0.34, 0.42, - 0.7 ] ),
			...twice( 0.02, [ 0.36, 0.58, - 1.3 ], [ 0.3, 0.33, - 1.18 ], [ 0, 0.31, - 1.2 ] ), ...twice( 0.018, [ 0.17, 0.58, - 1.325 ], [ 0.17, 0.32, - 1.19 ] ), ...twice( 0.02, [ 0.3, 0.33, - 1.18 ], [ 0.3, 0.33, - 0.5 ] ),
			// Hoop around the lamps on the roof
			...twice( 0.013, [ 0.35, 1.25, 0.1 ], [ 0.39, 1.31, 0.12 ], [ 0.39, 1.45, 0.1 ], [ 0.34, 1.49, 0.09 ], [ 0, 1.495, 0.09 ] ), ...twice( 0.013, [ 0.39, 1.31, 0.12 ], [ 0, 1.31, 0.13 ] ),
		], grey );
		// Four lamps with a smile
		for ( const x of [ - 0.285, - 0.095, 0.095, 0.285 ] ) {

			add( new THREE.CylinderGeometry( 0.084, 0.05, 0.13, 14 ).rotateX( PI / 2 ), d, x, 1.4, 0.09 );
			add( new THREE.CylinderGeometry( 0.082, 0.086, 0.03, 14 ).rotateX( PI / 2 ), b, x, 1.4, 0.165 );

		}
		bundle( [ - 0.285, - 0.095, 0.095, 0.285 ].flatMap( ( x ) => smile( 0.082, x, 1.4, 0.183 ) ), d );
		// Tail: flat box with the plates, brake lights in the spoiler of the cab
		for ( const s of [ - 1, 1 ] ) paint( slab( 0.03, [ [ - 0.42, 0.78 ], [ - 0.42, 0.87 ], [ - 0.72, 0.9 ], [ - 0.98, 0.98 ], [ - 1.12, 0.95 ], [ - 1.15, 0.8 ], [ - 1.1, 0.78 ] ], b, s * 0.385 ) );
		paint( box( 0.78, 0.17, 0.03, 0, 0.87, - 1.14, b ) ); box( 0.76, 0.02, 0.7, 0, 0.79, - 0.78, dark );
		paint( box( 0.62, 0.09, 0.05, 0, 1.24, - 0.4, b ) );
		lamp( 0.12, 0.045, 0, 1.24, - 0.43 ); for ( const s of [ - 1, 1 ] ) { lamp( 0.12, 0.045, s * 0.2, 1.24, - 0.43 ); lamp( 0.07, 0.07, s * 0.33, 0.87, - 1.16 ); }
		// Rear wings: a rounded flare behind the door
		for ( const s of [ - 1, 1 ] ) {

			const arch = paint( add( new THREE.CylinderGeometry( 0.44, 0.44, 0.2, 9, 1, true, 0, PI * 0.62 ).rotateZ( PI / 2 ).rotateX( - 0.4 ), b, s * 0.53, 0.42, - 0.78 ) ); arch.material.side = THREE.DoubleSide;
			paint( slab( 0.03, [ [ - 0.36, 0.3 ], [ - 0.36, 0.86 ], [ - 0.72, 0.88 ], [ - 0.66, 0.84 ], [ - 0.52, 0.76 ], [ - 0.43, 0.64 ], [ - 0.38, 0.5 ] ], b, s * 0.455 ) );

		}
		// Spare wheel lying down, with red sand ladders strapped onto it
		add( new THREE.CylinderGeometry( 0.28, 0.28, 0.17, 16 ), d, 0, 0.92, - 0.78 );
		bundle( Array.from( { length: 18 }, ( _, i ) => brick( 0.05, 0.06, 0.03, Math.sin( i / 9 * PI ) * 0.28, 0.92 + ( i % 2 ? 0.045 : - 0.045 ), - 0.78 + Math.cos( i / 9 * PI ) * 0.28, 0, i / 9 * PI ) ), '#26262e' );
		bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.09, 0.02, 0.6, s * 0.12, 1.02, - 0.77 ), ...Array.from( { length: 7 }, ( _, i ) => brick( 0.11, 0.03, 0.025, s * 0.12, 1.025, - 0.52 - i * 0.083 ) ) ] ), red );
		box( 0.5, 0.012, 0.05, 0, 1.045, - 0.77, d );
		const bottle = add( new THREE.CylinderGeometry( 0.045, 0.045, 0.24, 10 ), red, 0.3, 1.13, - 0.56 ); bottle.rotation.x = 0.95;
		// The engine: a flat four with nothing to hide, cooling fan, two pipes that end in the middle
		box( 0.36, 0.24, 0.34, 0, 0.45, - 0.98, '#8b9098' ); box( 0.6, 0.14, 0.24, 0, 0.42, - 0.98, '#5d626b' );
		bundle( [ - 1, 1 ].flatMap( ( s ) => Array.from( { length: 5 }, ( _, i ) => brick( 0.012, 0.17, 0.27, s * ( 0.2 + i * 0.025 ), 0.42, - 0.98 ) ) ), pale );
		paint( add( new THREE.CylinderGeometry( 0.13, 0.13, 0.1, 14 ).rotateX( PI / 2 ), b, 0, 0.65, - 1.0 ) ); add( new THREE.CylinderGeometry( 0.05, 0.05, 0.12, 8 ).rotateX( PI / 2 ), d, 0, 0.65, - 1.03 );
		bundle( [ ...twice( 0.028, [ 0.27, 0.36, - 0.98 ], [ 0.26, 0.38, - 1.13 ], [ 0.12, 0.47, - 1.18 ], [ 0.1, 0.52, - 1.26 ] ), ...twice( 0.022, [ 0.3, 0.36, - 0.88 ], [ 0.3, 0.44, - 1.12 ], [ 0.13, 0.5, - 1.16 ] ) ], '#a98d72' );
		// Rear arms on their pivots, half shafts, springs, shock absorbers
		axles( [ 0.61, 0.305, - 0.78 ], [
			{ from: [ 0.3, 0.33, - 0.45 ], to: [ 0.52, 0.3, - 0.78 ], r: 0.026, color: grey }, { from: [ 0.24, 0.38, - 0.78 ], to: [ 0.52, 0.3, - 0.78 ], r: 0.026, color: grey },
			{ from: [ 0.16, 0.4, - 0.86 ], to: [ 0.52, 0.32, - 0.8 ], r: 0.018, color: d },
			{ how: 'coil', from: [ 0.36, 0.92, - 0.56 ], to: [ 0.46, 0.37, - 0.68 ], r: 0.045, color: spring, share: 0.8 },
			{ how: 'damper', from: [ 0.35, 0.95, - 0.55 ], to: [ 0.46, 0.33, - 0.68 ], r: 0.027, color: d, share: 0.8 },
		] );
		gloss( bundle( twice( 0.028, [ 0.45, 0.52, - 0.58 ], [ 0.37, 0.98, - 0.46 ] ), '#c9ced6' ), '#ffffff', 40 );
		// Start number and what the sponsors paid for, all of them made up
		const bar = ( s, z, y, high, long, out = 0.482 ) => brick( 0.008, high, long, s * out, y, z );
		const four2 = ( s, z, y, h, out ) => { const t = h * 0.17, W = h * 0.42, at = ( u, v, high, long ) => bar( s, z - s * u, y + v, high, long, out ); return [ at( - 0.34 * h - W / 2 + t / 2, h * 0.24, h * 0.52, t ), at( - 0.34 * h, 0, t, W ), at( - 0.34 * h + W / 2 - t / 2, 0, h, t ), at( 0.34 * h, h / 2 - t / 2, t, W ), at( 0.34 * h + W / 2 - t / 2, h * 0.24, h * 0.4, t ), at( 0.34 * h, 0, t, W ), at( 0.34 * h - W / 2 + t / 2, - h * 0.24, h * 0.4, t ), at( 0.34 * h, - h / 2 + t / 2, t, W ) ]; };
		const both = ( f ) => [ - 1, 1 ].flatMap( f );
		bundle( both( ( s ) => [ bar( s, - 0.06, 0.62, 0.17, 0.21, 0.477 ), bar( s, 0.22, 0.7, 0.05, 0.09, 0.476 ), bar( s, - 0.27, 0.6, 0.05, 0.1, 0.477 ), bar( s, 0.0, 0.43, 0.012, 0.32, 0.483 ) ] ), w );
		bundle( both( ( s ) => [ ...four2( s, - 0.06, 0.62, 0.12, 0.482 ), bar( s, - 0.27, 0.68, 0.045, 0.1, 0.476 ), bar( s, 0.22, 0.53, 0.05, 0.1, 0.479 ), bar( s, - 0.98, 0.88, 0.13, 0.17, 0.4 ) ] ), d );
		bundle( both( ( s ) => four2( s, - 0.98, 0.88, 0.09, 0.405 ) ), w );
		bundle( both( ( s ) => [ bar( s, 0.0, 0.43, 0.055, 0.5, 0.478 ), bar( s, - 0.27, 0.53, 0.05, 0.1, 0.479 ), bar( s, 0.3, 0.76, 0.03, 0.06, 0.462 ), bar( s, - 0.78, 0.86, 0.04, 0.12, 0.402 ) ] ), red );
		bundle( both( ( s ) => [ bar( s, 0.22, 0.61, 0.07, 0.07, 0.478 ), bar( s, 0.12, 0.77, 0.03, 0.12, 0.462 ), bar( s, - 0.64, 0.86, 0.035, 0.07, 0.402 ) ] ), '#2456d6' );
		bundle( both( ( s ) => [ bar( s, 0.14, 0.5, 0.045, 0.05, 0.481 ), bar( s, - 0.1, 0.77, 0.035, 0.14, 0.462 ) ] ), C.pink );
		bundle( both( ( s ) => Array.from( { length: 8 }, ( _, i ) => bar( s, 0.16 - i * 0.05, 0.37 + ( i % 2 ) * 0.02, 0.02, 0.05, 0.47 ) ) ), d );
		box( 0.28, 0.1, 0.012, 0, 0.88, - 1.158, w ); box( 0.2, 0.03, 0.014, 0, 0.9, - 1.16, red ); box( 0.16, 0.018, 0.014, 0, 0.865, - 1.16, d );
		box( 0.8, 0.05, 1.1, 0, 0.32, 0, dark );
		aerial( 1.3, - 0.16, 1.26, - 0.36, d, red );
		axle( 0.8, 0.61, 0.305, 0.23, d, pale, true );
		axle( - 0.78, 0.61, 0.305, 0.25, d, pale );
		// Coarse blocks, silver rims with a yellow ring full of bolts
		for ( const { w: tyre } of wheels ) {

			const wide = tyre.geometry.parameters.height;
			tyre.geometry.dispose(); tyre.geometry = new THREE.CylinderGeometry( 0.291, 0.291, wide, 18 ).rotateZ( PI / 2 );
			tyre.children[ 0 ].visible = false;
			bundle( Array.from( { length: 40 }, ( _, i ) => { const a = i / 40 * PI * 2; return brick( wide * 0.4, 0.024, 0.036, ( i % 2 ? 1 : - 1 ) * wide * 0.27, Math.cos( a ) * 0.294, Math.sin( a ) * 0.294, a ); } ), '#2a2a32', tyre );
			add( new THREE.CylinderGeometry( 0.18, 0.18, wide + 0.012, 18 ).rotateZ( PI / 2 ), b, 0, 0, 0, tyre );
			add( new THREE.CylinderGeometry( 0.145, 0.145, wide + 0.02, 18 ).rotateZ( PI / 2 ), '#c5cad2', 0, 0, 0, tyre );
			bundle( [ ...Array.from( { length: 6 }, ( _, i ) => { const a = i / 6 * PI * 2; return brick( wide + 0.026, 0.045, 0.045, 0, Math.cos( a ) * 0.098, Math.sin( a ) * 0.098, a ); } ), ...Array.from( { length: 14 }, ( _, i ) => { const a = i / 14 * PI * 2; return brick( wide + 0.02, 0.012, 0.012, 0, Math.cos( a ) * 0.163, Math.sin( a ) * 0.163, a ); } ) ], '#3a3d46', tyre );
			add( new THREE.CylinderGeometry( 0.042, 0.05, wide + 0.07, 8 ).rotateZ( PI / 2 ), b, 0, 0, 0, tyre );

		}
		jets( 0.1, 0.53, - 1.29, 0.95, '#ffb21a', '#fff7a0' );

	},
	cabrio( k ) {

		const { box, add, ball, axle, jets, lamp, slab, wheels, flames, gloss, strip } = k, { c, d, chrome, tan, seam, light, white } = VANILLA;
		const shiny = ( m ) => gloss( m, '#ffffff', 40 );
		const bar = ( r, l, x, y, z ) => add( new THREE.CapsuleGeometry( r, l - r, 2, 8 ).rotateZ( Math.PI / 2 ), chrome, x, y, z );   // bumpers
		vanillaSkin(k);
		strip( [ 0.575, 0.25, 0.6 ], [ 0.575, 0.25, - 0.48 ], 0.04, chrome );
		strip( [ 0.53, 0.75, 0.28 ], [ 0.53, 0.75, - 0.5 ], 0.016, chrome );
		for ( const z of [ 0.32, - 0.3 ] ) strip( [ 0.607, 0.28, z ], [ 0.607, 0.57, z ], 0.007, '#8b867a' );                          // door
		// Windscreen: bent back at the sides, chrome frame, vent windows behind it
		const low = [ 0.34, 0.765, 0.42 ], foot = [ 0.51, 0.75, 0.29 ], top = [ 0.29, 1.07, 0.15 ], corner = [ 0.42, 1.05, 0.05 ], flip = ( [ x, y, z ] ) => [ - x, y, z ];
		const pane = [ low, top, flip( top ), low, flip( top ), flip( low ) ];
		for ( const f of [ ( p ) => p, flip ] ) pane.push( ...[ low, foot, corner, low, corner, top ].map( f ) );
		const screen = gloss( add( new THREE.BufferGeometry().setFromPoints( pane.map( ( p ) => new THREE.Vector3( ...p ) ) ), '#9cc3d8', 0, 0, 0 ), '#ffffff', 30 );
		Object.assign( screen.material, { transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false } ); screen.castShadow = false;
		for ( const [ p, q, t ] of [ [ foot, corner, 0.035 ], [ corner, top, 0.028 ], [ top, [ 0, 1.075, 0.16 ], 0.028 ], [ low, foot, 0.02 ], [ low, [ 0, 0.785, 0.43 ], 0.02 ], [ [ 0.52, 0.75, 0.25 ], [ 0.435, 1, 0.03 ], 0.014 ], [ [ 0.435, 1, 0.03 ], [ 0.52, 0.75, 0.06 ], 0.018 ] ] ) strip( p, q, t, chrome, 0 );
		// Caramel leather: seats with pleats, rear bench, door panels are the tub itself
		for ( const s of [ - 1, 1 ] ) {

			box( 0.42, 0.1, 0.36, s * 0.24, 0.52, 0.02, tan );
			box( 0.42, 0.34, 0.09, s * 0.24, 0.67, - 0.19, tan ).rotation.x = - 0.2;
			for ( let i = 0; i < 4; i ++ ) box( 0.012, 0.3, 0.1, s * 0.24 - 0.13 + i * 0.087, 0.67, - 0.185, seam ).rotation.x = - 0.2;
			box(0.34, 0.022, 0.075, s * 0.2, 1.082, 0.066, tan).rotation.x = 0.35;                                              // sun visors, folded up
			strip( [ 0.2, 0.8, 0.44 ], [ 0.02, 0.79, 0.47 ], 0.008, d, 0 );
			box( 0.12, 0.09, 0.34, s * 0.5, 0.775, - 0.52, tan ).rotation.x = 0.12;                                             // hood cover, running forward along the sides
			ball( 0.045, s * 0.6, 0.8, 0.2, chrome );
			box( 0.03, 0.02, 0.13, s * 0.625, 0.605, - 0.2, chrome );
			for ( const z of [ 0.9, - 0.79 ] ) {

				add( new THREE.CylinderGeometry( 0.285, 0.285, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.59, 0.26, z );
				shiny( add( new THREE.TorusGeometry( 0.295, 0.016, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), chrome, s * 0.612, 0.26, z ) );

			}

			// Upright oval headlights in chrome rims, bumper horns, trapezoid tail lights
			const rim = shiny( add( new THREE.CylinderGeometry( 0.115, 0.115, 0.05, 12 ).rotateX( Math.PI / 2 ), chrome, s * 0.425, 0.53, 1.335 ) ); rim.scale.y = 1.42;
			const lens = gloss( add( new THREE.SphereGeometry( 0.098, 10, 6 ), light, s * 0.425, 0.53, 1.35 ), '#ffffff', 40 ); lens.scale.set( 1, 1.45, 0.4 );
			for ( const y of [ 0.47, 0.53, 0.59 ] ) box( 0.15, 0.006, 0.01, s * 0.425, y, 1.387, '#d8cda6' );
			for ( const [ z, l ] of [ [ 1.36, 0.36 ], [ - 1.54, 0.34 ] ] ) shiny( bar( 0.034, l, s * 0.42, 0.375, z ) );
			for ( const z of [ 1.27, - 1.42 ] ) shiny( bar( 0.05, 0.26, s * 0.6, 0.3, z ) ).rotation.y = Math.PI / 2 - s * Math.sign( z ) * 0.1;
			shiny( box( 0.33, 0.15, 0.03, s * 0.38, 0.535, - 1.5, chrome ) );
			lamp( 0.24, 0.075, s * 0.38, 0.535, - 1.545 );

		}

		box( 0.94, 0.28, 0.1, 0, 0.62, - 0.55, tan ).rotation.x = - 0.2;
		box( 0.94, 0.09, 0.26, 0, 0.5, - 0.42, tan );
		for ( let i = 0; i < 9; i ++ ) box( 0.012, 0.25, 0.1, - 0.4 + i * 0.1, 0.62, - 0.545, seam ).rotation.x = - 0.2;
		slab( 1.08, [ [ - 0.54, 0.75 ], [ - 0.62, 0.86 ], [ - 0.74, 0.885 ], [ - 0.9, 0.75 ] ], tan );
		for ( let i = 0; i < 5; i ++ ) ball( 0.014, - 0.44 + i * 0.22, 0.775, - 0.885, chrome );
		box( 1, 0.09, 0.05, 0, 0.72, 0.31, c ); box( 0.3, 0.05, 0.03, 0.24, 0.74, 0.275, d );                                      // dashboard
		const helm = add( new THREE.TorusGeometry( 0.115, 0.011, 4, 14 ), white, 0.24, 0.76, 0.17 ); helm.rotation.x = 0.45;
		for ( const a of [ 0, Math.PI / 2 ] ) { const m = box( 0.21, 0.012, 0.012, 0, 0, 0, white, helm ); m.rotation.z = a + 0.4; }
		k.rider = new Rider(k, [0.24, 0.575, -0.115], helm, 0.115);
		// Her provisions on the seat beside her: a coconut chocolate bar, opened, and a slice of coconut (the user's idea, no real brand)
		const snack = add(new THREE.BoxGeometry(0.19, 0.024, 0.13), '#1f2fc4', -0.27, 0.6, 0.02); snack.rotation.set(0.12, 0.35, 0);
		box(0.035, 0.027, 0.132, 0.045, 0, 0, '#ffd21f', snack); box(0.015, 0.012, 0.15, 0.092, 0, 0, '#9fc2ff', snack);
		k.bundle([0, 1, 2, 3].map((i) => new THREE.CylinderGeometry(0.02, 0.032, 0.024, 4).rotateY(Math.PI / 4).translate(-0.12 - (i >> 1) * 0.048, 0, (i % 2 - 0.5) * 0.05)), '#3b1c14', snack);
		const nut = add(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12, 1, false, 0, Math.PI), '#4a2a1a', -0.13, 0.592, 0.1); nut.rotation.set(0, 0.7, 0.1);
		add(new THREE.CylinderGeometry(0.064, 0.064, 0.041, 12, 1, false, 0, Math.PI), '#fffdf4', 0, 0, 0, nut);
		box( 0.13, 0.045, 0.02, 0, 0.98, 0.12, chrome );
		for ( let i = 0; i < 6; i ++ ) box( 0.25, 0.008, 0.01, 0, 0.39 + i * 0.05, 1.4, chrome );
		box( 0.012, 0.3, 0.012, 0, 0.51, 1.4, chrome );
		lolly(k, 0.63, -1.52, 0.032);
		for ( const z of [ 1.385, - 1.565 ] ) shiny( bar( 0.052, 1.22, 0, 0.3, z ) );
		box( 0.36, 0.085, 0.02, 0, 0.31, 1.442, d );
		box( 0.38, 0.1, 0.02, 0, 0.505, - 1.52, chrome ); box( 0.35, 0.08, 0.02, 0, 0.505, - 1.528, d );
		box( 0.92, 0.018, 0.02, 0, 0.605, - 1.518, chrome );
		box( 1.02, 0.08, 2.5, 0, 0.27, - 0.05, d );
		for ( const x of [ - 0.2, - 0.27 ] ) add( new THREE.CylinderGeometry( 0.026, 0.026, 0.16, 8 ).rotateX( Math.PI / 2 ), '#6d7078', x, 0.25, - 1.51 );
		axle( 0.9, 0.52, 0.25, 0.19, d, c, true );
		axle( - 0.79, 0.52, 0.25, 0.19, d, c );
		// Whitewalls, chrome ring, hubcap in the colour of the car
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.setScalar( 0.4 );
			for ( const [ r, w, color ] of [ [ 0.205, 0.194, white ], [ 0.165, 0.2, chrome ], [ 0.12, 0.205, d ], [ 0.092, 0.222, c ], [ 0.03, 0.23, chrome ] ] ) add( new THREE.CylinderGeometry( r, r, w, 14 ).rotateZ( Math.PI / 2 ), color, 0, 0, 0, tyre );

		}
		jets( 0, 0.25, - 1.6, 0.9, '#ff9a3f', '#fff0c0' );
		flames[ 0 ].position.x = - 0.235;

	},
	ram( { box, add, axle, jets, lamp, slab, wheels, aerial, gloss } ) {

		const c = '#3b3f47', d = '#101116', glass = '#46525f', chrome = '#8f949e', amber = '#ffa21f', red = '#d8202a';
		// Metallic anthracite
		const paint = ( m ) => gloss( m, '#c3cad6', 10 );
		paint( slab( 1.3, [ [ 1.52, 0.42 ], [ 1.56, 0.86 ], [ 1.46, 0.95 ], [ 0.6, 0.98 ], [ - 0.5, 0.98 ], [ - 0.5, 0.38 ], [ 1.3, 0.38 ] ], c ) );   // nose and doors
		paint( slab( 1.3, [ [ - 0.5, 0.66 ], [ - 1.58, 0.66 ], [ - 1.58, 0.42 ], [ - 0.5, 0.38 ] ], c ) );
		slab( 1.14, [ [ 0.72, 0.96 ], [ 0.36, 1.4 ], [ - 0.4, 1.4 ], [ - 0.48, 0.96 ] ], glass );
		paint( slab( 1.12, [ [ 0.4, 1.37 ], [ 0.26, 1.45 ], [ - 0.34, 1.45 ], [ - 0.45, 1.38 ] ], c ) );
		paint( slab( 0.62, [ [ 1.42, 0.94 ], [ 1.3, 1.03 ], [ 0.76, 1.05 ], [ 0.7, 0.97 ] ], c ) );   // power dome
		box( 0.46, 0.055, 0.04, 0, 0.99, 1.37, d );                                      // its scoop, with three marker lights
		for ( const x of [ - 0.15, 0, 0.15 ] ) box( 0.05, 0.025, 0.03, x, 0.99, 1.39, amber, undefined, true );
		// The bed, empty: ribbed floor between two walls and the tailgate
		box( 1.1, 0.02, 1.02, 0, 0.67, - 1.02, d );
		for ( let i = 0; i < 5; i ++ ) box( 0.07, 0.025, 1, - 0.4 + i * 0.2, 0.685, - 1.02, '#2a2c33' );
		paint( box( 1.3, 0.32, 0.07, 0, 0.82, - 1.55, c ) );
		for ( const s of [ - 1, 1 ] ) {

			paint( box( 0.1, 0.32, 1.06, s * 0.6, 0.82, - 1.02, c ) );
			box( 0.11, 0.025, 1.08, s * 0.6, 0.985, - 1.03, d );                         // bed rail
			paint( slab( 0.16, [ [ - 0.52, 0.67 ], [ - 0.6, 0.88 ], [ - 0.74, 0.97 ], [ - 1.26, 0.97 ], [ - 1.4, 0.88 ], [ - 1.48, 0.67 ] ], c, s * 0.49 ) );   // wheel housings, as high as the springs dive (travel)
			paint( slab( 0.05, [ [ 0.78, 0.97 ], [ 0.68, 0.97 ], [ 0.3, 1.41 ], [ 0.42, 1.41 ] ], c, s * 0.555 ) );
			for ( const [ z, l ] of [ [ 0.1, 0.07 ], [ - 0.42, 0.12 ] ] ) paint( box( 0.05, 0.42, l, s * 0.555, 1.18, z, c ) );
			paint( box( 0.16, 0.15, 0.1, s * 0.74, 1.08, 0.58, c ) );                    // towing mirrors
			for ( const z of [ 0.16, - 0.36 ] ) box( 0.03, 0.035, 0.14, s * 0.665, 0.86, z, d );
			for ( const z of [ 1.0, - 1.0 ] ) add( new THREE.CylinderGeometry( 0.42, 0.42, 0.07, 12, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.635, 0.38, z );   // arches
			box( 0.14, 0.05, 1.05, s * 0.7, 0.33, 0, d );                                // running board
			box( 0.3, 0.1, 0.06, s * 0.48, 0.8, 1.545, '#fffbd0' );
			box( 0.05, 0.16, 0.08, s * 0.63, 0.77, 1.52, amber );
			lamp( 0.12, 0.26, s * 0.55, 0.8, - 1.6 );
			box( 0.05, 0.07, 0.1, s * 0.32, 0.36, 1.62, red );                           // tow hooks
			// Flames licking back over the rear arch, three layers, hottest inside
			for ( const [ k, color ] of [ [ 0, '#e0261c' ], [ 1, '#ff7a1a' ], [ 2, '#ffd23a' ] ] ) {

				const g = 1 - k * 0.2, tip = ( z, y ) => [ - 0.5 + ( z + 0.5 ) * g - k * 0.02, 0.8 + ( y - 0.8 ) * g ];
				slab( 0.012, [ tip( - 0.3, 0.68 ), tip( - 0.36, 0.84 ), tip( - 0.62, 0.95 ), tip( - 0.98, 0.965 ), tip( - 0.8, 0.915 ), tip( - 1.3, 0.96 ), tip( - 1.0, 0.875 ), tip( - 1.52, 0.9 ), tip( - 1.08, 0.83 ), tip( - 0.8, 0.8 ), tip( - 0.62, 0.7 ), tip( - 0.5, 0.56 ) ], color, s * ( 0.654 + k * 0.007 ) );

			}

		}

		// Grille: black, a broad bar across, horns on it
		box( 0.8, 0.34, 0.05, 0, 0.72, 1.555, d );
		box( 0.8, 0.07, 0.05, 0, 0.75, 1.58, chrome );
		for ( const s of [ - 1, 1 ] ) for ( const z of [ 1.61, - 1.6 ] ) add( new THREE.TorusGeometry( 0.075, 0.026, 4, 8, 3.9 ), '#d9dde6', s * 0.125, z > 0 ? 0.74 : 0.83, z ).rotation.set( 0, 0, s > 0 ? - 2 : 1.24 );
		for ( const z of [ 1.61, - 1.6 ] ) add( new THREE.CylinderGeometry( 0.075, 0.035, 0.19, 6 ), '#d9dde6', 0, z > 0 ? 0.73 : 0.82, z );   // the head between them
		box( 1.34, 0.16, 0.16, 0, 0.45, 1.56, d );
		box( 1.32, 0.13, 0.14, 0, 0.44, - 1.62, d );
		axle( 1, 0.62, 0.36, 0.28, d, chrome, true );
		axle( - 1, 0.62, 0.36, 0.3, d, chrome );
		for ( const { w: tyre } of wheels ) for ( let i = 0; i < 3; i ++ ) box( 0.33, 0.46, 0.1, 0, 0, 0, chrome, tyre ).rotation.x = i / 3 * Math.PI;
		// Two long aerials behind the cab, not quite in step
		for ( const s of [ - 1, 1 ] ) { box( 0.08, 0.07, 0.08, s * 0.58, 1.02, - 0.6, d ); aerial( 1.7, s * 0.58, 1.04, - 0.6, d, red, s < 0 ? 0.8 : 1 ); }
		jets( 0.42, 0.36, - 1.66, 1.25, '#ff5a1f', '#ffe27a' );

	},
	familie( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate } ) {

		const b = '#2146d6', d = '#14151d', glass = '#33475f', dark = '#1d2736', chrome = '#d5dae4', light = '#eef5ff', red = '#b3122e', w = '#f7f5ef';
		// The body as a skin over cross-sections from nose to tail, [ z, then half width and height each from the sill
		// up to the middle of the roof ]: sill, crease, shoulder, foot of the windows, their top, edge of the roof, middle
		const sections = [
			[ 1.37, 0.34, 0.25, 0.4, 0.36, 0.41, 0.5, 0.37, 0.595, 0.34, 0.62, 0.28, 0.64, 0, 0.655 ],
			[ 1.25, 0.52, 0.22, 0.55, 0.36, 0.55, 0.54, 0.505, 0.66, 0.46, 0.695, 0.36, 0.72, 0, 0.74 ],
			[ 1.0, 0.57, 0.2, 0.6, 0.36, 0.6, 0.58, 0.56, 0.72, 0.52, 0.755, 0.42, 0.785, 0, 0.805 ],
			[ 0.76, 0.57, 0.2, 0.6, 0.36, 0.605, 0.62, 0.575, 0.775, 0.55, 0.805, 0.48, 0.835, 0, 0.86 ],
			[ 0.6, 0.57, 0.2, 0.6, 0.36, 0.605, 0.635, 0.572, 0.795, 0.558, 0.825, 0.49, 0.91, 0, 0.945 ],
			[ 0.1, 0.57, 0.2, 0.6, 0.36, 0.605, 0.65, 0.572, 0.815, 0.478, 1.085, 0.43, 1.145, 0, 1.185 ],
			[ - 0.28, 0.57, 0.2, 0.6, 0.36, 0.605, 0.66, 0.57, 0.835, 0.465, 1.13, 0.42, 1.19, 0, 1.23 ],
			[ - 0.74, 0.57, 0.2, 0.6, 0.36, 0.605, 0.67, 0.565, 0.86, 0.46, 1.115, 0.41, 1.175, 0, 1.215 ],
			[ - 1.0, 0.57, 0.2, 0.6, 0.37, 0.6, 0.68, 0.535, 0.955, 0.48, 1.06, 0.4, 1.15, 0, 1.185 ],
			[ - 1.17, 0.565, 0.21, 0.595, 0.38, 0.59, 0.68, 0.53, 0.86, 0.47, 0.99, 0.385, 1.12, 0, 1.155 ],
			[ - 1.3, 0.55, 0.23, 0.58, 0.38, 0.57, 0.64, 0.51, 0.79, 0.47, 0.82, 0.4, 0.835, 0, 0.845 ],
			[ - 1.38, 0.49, 0.27, 0.52, 0.38, 0.51, 0.62, 0.46, 0.735, 0.42, 0.75, 0.36, 0.755, 0, 0.76 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 3 && i < 8 ) return i > 5 ? dark : glass;                    // side windows
			if ( j === 5 && ( i === 3 || i === 4 ) ) return glass;                           // windscreen
			if ( j === 5 && i === 9 ) return dark;                                           // rear window
			if ( j === 2 && i < 2 ) return [ light, i ? b : dark ];                          // headlights: a bright brow over a dark lens, drawn back to a point
			if ( j === 2 && i > 8 ) return [ i > 9 ? red : b, red ];                         // rear lights, round the corner
			return b;

		}, b );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 4; i < 8; i ++ ) for ( const j of [ 3, 4 ] ) strip( ribs[ i ][ j ], ribs[ i + 1 ][ j ], 0.018, chrome );   // chrome all round the windows
		strip( ribs[ 8 ][ 3 ], ribs[ 8 ][ 4 ], 0.018, chrome );
		for ( const [ i, t, wide ] of [ [ 4, 0.42, 0.025 ], [ 5, 0.6, 0.05 ], [ 6, 0.85, 0.045 ] ] ) strip( mix( i, 3, t ), mix( i, 4, t ), wide, d, - 0.006 );   // pillars
		strip( [ 0.6, 0.27, 0.48 ], [ 0.6, 0.27, - 0.42 ], 0.02, chrome );
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.84, - 0.76 ] ) {

				add( new THREE.CylinderGeometry( 0.295, 0.295, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.585, 0.265, z );
				gloss( add( new THREE.TorusGeometry( 0.305, 0.018, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), b, s * 0.6, 0.265, z ) );

			}

			box( 0.02, 0.07, 0.09, s * 0.603, 0.64, 0.46, d ); box( 0.025, 0.012, 0.08, s * 0.605, 0.65, 0.46, chrome );   // vent
			for ( const z of [ 0.02, - 0.52 ] ) gloss( box( 0.03, 0.03, 0.12, s * 0.605, 0.7, z, b ) );                     // handles
			box( 0.1, 0.03, 0.05, s * 0.61, 0.835, 0.47, d );
			gloss( box( 0.12, 0.09, 0.09, s * 0.68, 0.88, 0.46, b ) ); box( 0.1, 0.02, 0.02, s * 0.69, 0.865, 0.51, light );   // mirrors with indicators
			// Fog lights in their dark corners, turned with the bumper
			const fog = box( 0.17, 0.09, 0.02, s * 0.468, 0.345, 1.312, d ); fog.rotation.y = s * 0.68;
			add( new THREE.CylinderGeometry( 0.032, 0.032, 0.03, 8 ).rotateX( Math.PI / 2 ).rotateY( s * 0.68 ), light, s * 0.47, 0.345, 1.318 );
			for ( const [ x, z ] of [ [ 0.455, 1.32 ], [ 0.51, 1.275 ] ] ) ball( 0.024, s * x, 0.56, z, '#ffffff' );         // twin lenses
			lamp( 0.2, 0.085, s * 0.35, 0.69, - 1.385 );
			box( 0.16, 0.03, 0.02, s * 0.38, 0.41, - 1.385, red );                                                         // reflectors
			add( new THREE.CylinderGeometry( 0.035, 0.035, 0.08, 8 ).rotateX( Math.PI / 2 ), chrome, s * 0.33, 0.255, - 1.37 );

		}

		// The face: wide grille with chrome slats, number plate, lower intake
		const mouth = ( k ) => [ [ - 0.36 - k, 0.55 ], [ - 0.29 - k, 0.605 + k ], [ 0.29 + k, 0.605 + k ], [ 0.36 + k, 0.55 ], [ 0.27 + k, 0.45 - k ], [ - 0.27 - k, 0.45 - k ] ];
		plate( mouth( 0.014 ), 1.368, chrome ); plate( mouth( 0 ), 1.374, d );
		for ( const [ y, l ] of [ [ 0.58, 0.61 ], [ 0.548, 0.68 ], [ 0.516, 0.63 ], [ 0.484, 0.57 ] ] ) box( l, 0.01, 0.01, 0, y, 1.388, chrome );
		plate( [ [ - 0.3, 0.375 ], [ 0.3, 0.375 ], [ 0.24, 0.285 ], [ - 0.24, 0.285 ] ], 1.368, d );
		for ( const y of [ 0.315, 0.345 ] ) box( 0.48, 0.008, 0.01, 0, y, 1.382, '#8f949e' );
		for ( const [ y, z ] of [ [ 0.425, 1.392 ], [ 0.56, - 1.392 ] ] ) { box( 0.34, 0.075, 0.012, 0, y, z, w ); box( 0.03, 0.075, 0.014, Math.sign( z ) * 0.155, y, z, '#2b62d9' ); for ( const x of [ - 0.09, - 0.04, 0.02, 0.07 ] ) box( 0.03, 0.04, 0.016, x * Math.sign( z ), y, z, d ); }
		for ( const [ y, z ] of [ [ 0.665, 1.36 ], [ 0.8, - 1.35 ] ] ) { add( new THREE.CylinderGeometry( 0.045, 0.045, 0.02, 10 ).rotateX( Math.PI / 2 ), chrome, 0, y, z ); ball( 0.033, 0, y, z + Math.sign( z ) * 0.008, '#4a3fa8' ); }   // badge: a blueberry
		// The tail: chrome strip between the lights, spoiler with the third brake light, dark apron
		box( 0.5, 0.035, 0.02, 0, 0.7, - 1.385, chrome );
		gloss( box( 0.74, 0.03, 0.15, 0, 1.13, - 1.18, b ) ).rotation.x = - 0.2;
		lamp( 0.16, 0.012, 0, 1.105, - 1.255 );
		plate( [ [ - 0.4, 0.27 ], [ - 0.33, 0.36 ], [ 0.33, 0.36 ], [ 0.4, 0.27 ] ], - 1.394, d );
		const wiper = box( 0.24, 0.014, 0.014, 0.07, 0.875, - 1.3, d ); wiper.rotation.z = 0.12;
		box( 1, 0.08, 2.3, 0, 0.25, 0, d );
		axle( 0.84, 0.51, 0.25, 0.2, d, chrome, true );
		axle( - 0.76, 0.51, 0.25, 0.2, d, chrome );
		// Alloys with five double spokes
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.set( 1.02, 0.4, 0.4 );
			add( new THREE.CylinderGeometry( 0.19, 0.19, 0.206, 14 ).rotateZ( Math.PI / 2 ), '#3b404b', 0, 0, 0, tyre );
			for ( let i = 0; i < 5; i ++ ) for ( const side of [ - 0.13, 0.13 ] ) { const a = i / 5 * Math.PI * 2 + side, m = box( 0.225, 0.17, 0.032, 0, Math.cos( a ) * 0.11, Math.sin( a ) * 0.11, chrome, tyre ); m.rotation.x = a; }

		}
		jets( 0.33, 0.255, - 1.42, 0.9, '#2f7bff', '#d6f3ff' );

	},
	kirsche( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate } ) {

		const b = '#a3061f', shine = '#f03a4a', d = '#15161b', clad = '#26272d', glass = '#2f3b4c', dark = '#181d27', chrome = '#d9dee8', light = '#eef6ff', red = '#e0182f';
		// A tall two-box body with a long bonnet. Sections as in familie
		const sections = [
			[ 1.32, 0.34, 0.29, 0.44, 0.33, 0.46, 0.55, 0.42, 0.645, 0.36, 0.685, 0.28, 0.705, 0, 0.715 ],
			[ 1.19, 0.53, 0.26, 0.575, 0.33, 0.58, 0.6, 0.535, 0.7, 0.47, 0.75, 0.37, 0.77, 0, 0.785 ],
			[ 0.92, 0.585, 0.25, 0.61, 0.33, 0.615, 0.64, 0.575, 0.775, 0.52, 0.81, 0.42, 0.825, 0, 0.84 ],
			[ 0.6, 0.585, 0.25, 0.605, 0.33, 0.605, 0.655, 0.57, 0.815, 0.545, 0.84, 0.48, 0.86, 0, 0.885 ],
			[ 0.44, 0.585, 0.25, 0.605, 0.33, 0.605, 0.66, 0.57, 0.83, 0.55, 0.86, 0.485, 0.935, 0, 0.97 ],
			[ 0.0, 0.585, 0.25, 0.605, 0.33, 0.605, 0.675, 0.57, 0.85, 0.48, 1.1, 0.42, 1.16, 0, 1.195 ],
			[ - 0.34, 0.585, 0.25, 0.605, 0.33, 0.605, 0.69, 0.57, 0.865, 0.47, 1.135, 0.41, 1.2, 0, 1.235 ],
			[ - 0.74, 0.585, 0.25, 0.61, 0.33, 0.61, 0.705, 0.57, 0.89, 0.465, 1.115, 0.4, 1.18, 0, 1.215 ],
			[ - 0.98, 0.585, 0.26, 0.61, 0.33, 0.605, 0.71, 0.555, 0.935, 0.47, 1.06, 0.39, 1.145, 0, 1.175 ],
			[ - 1.19, 0.565, 0.27, 0.595, 0.33, 0.59, 0.7, 0.535, 0.87, 0.465, 0.93, 0.39, 0.965, 0, 0.98 ],
			[ - 1.28, 0.54, 0.29, 0.575, 0.33, 0.57, 0.69, 0.515, 0.83, 0.46, 0.86, 0.39, 0.875, 0, 0.88 ],
			[ - 1.34, 0.48, 0.31, 0.52, 0.33, 0.515, 0.67, 0.47, 0.785, 0.42, 0.805, 0.35, 0.815, 0, 0.82 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 0 ) return clad;                                                      // unpainted plastic all round the bottom
			if ( j === 3 && i > 3 && i < 8 ) return i > 5 ? dark : glass;                    // side windows
			if ( j === 5 && ( i === 3 || i === 4 ) ) return glass;                           // windscreen
			if ( j > 3 && i === 8 ) return j > 4 ? glass : d;                                // rear window between black cheeks
			if ( j === 2 && i === 0 ) return dark;                                           // narrow eyes
			if ( j === 2 && i === 10 ) return [ red, dark ];                                 // rear lights, round the corner
			return b;

		}, b, shine, 22 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 4; i < 8; i ++ ) { strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.018, chrome ); strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.016, d ); }
		for ( const [ i, t, wide ] of [ [ 5, 0.5, 0.05 ], [ 7, 0.05, 0.04 ] ] ) strip( mix( i, 3, t ), mix( i, 4, t ), wide, d, - 0.006 );
		strip( ribs[ 8 ][ 3 ], ribs[ 8 ][ 4 ], 0.036, chrome, - 0.006 );                       // the chrome hook at the last pillar
		// Eyes with a band of light, underlined by the chrome wing that comes out of the grille
		strip( mix( 0, 3, 0.05 ), mix( 0, 3, 0.95 ), 0.016, light, 0.006 );
		strip( ribs[ 0 ][ 2 ], mix( 0, 2, 0.9 ), 0.02, chrome, 0.006 );
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.82, - 0.74 ] ) {

				add( new THREE.CylinderGeometry( 0.315, 0.315, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.59, 0.28, z );
				add( new THREE.TorusGeometry( 0.325, 0.034, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), clad, s * 0.6, 0.28, z );   // black arches

			}

			for ( const z of [ 0.06, - 0.46 ] ) gloss( box( 0.03, 0.03, 0.13, s * 0.607, 0.735, z, b ), shine );
			box( 0.11, 0.05, 0.06, s * 0.62, 0.865, 0.38, d );
			gloss( box( 0.13, 0.1, 0.1, s * 0.675, 0.92, 0.37, b ), shine );
			ball( 0.03, s * 0.515, 0.615, 1.252, '#ffffff' );
			const slit = box( 0.17, 0.035, 0.02, s * 0.508, 0.395, 1.262, d ); slit.rotation.y = s * 0.8; ball( 0.016, s * 0.55, 0.395, 1.23, light );
			// Rear lights: round on the outside, running to a point towards the middle, a chrome line on top
			lamp( 0.1, 0.075, s * 0.415, 0.735, - 1.345 );
			plate( [ [ s * 0.37, 0.69 ], [ s * 0.37, 0.78 ], [ s * 0.19, 0.78 ] ], - 1.352, dark );
			plate( [ [ s * 0.37, 0.712 ], [ s * 0.37, 0.765 ], [ s * 0.25, 0.765 ] ], - 1.364, red );
			box( 0.26, 0.012, 0.02, s * 0.345, 0.782, - 1.352, chrome );
			add( new THREE.TorusGeometry( 0.034, 0.009, 4, 10 ), '#ff8f98', s * 0.415, 0.735, - 1.378 );
			box( 0.12, 0.03, 0.02, s * 0.41, 0.36, - 1.345, red );

		}

		add( new THREE.CylinderGeometry( 0.042, 0.042, 0.09, 10 ).rotateX( Math.PI / 2 ), chrome, - 0.36, 0.3, - 1.35 );   // a single exhaust, on the right
		add( new THREE.CylinderGeometry( 0.03, 0.03, 0.094, 10 ).rotateX( Math.PI / 2 ), d, - 0.36, 0.3, - 1.352 );

		// The face: a big shield of a grille, held by a chrome wing
		const bowl = ( out, low ) => Array.from( { length: 11 }, ( _, i ) => { const u = i / 5 - 1; return [ u * out, low + 0.15 * Math.abs( u ) ** 2.4 ]; } );
		plate( [ ...bowl( 0.45, 0.405 ), ...bowl( 0.385, 0.435 ).reverse() ], 1.326, chrome, 0.022 );
		plate( [ ...bowl( 0.39, 0.43 ), [ 0.35, 0.655 ], [ 0, 0.672 ], [ - 0.35, 0.655 ] ], 1.322, d );
		for ( let y = 0; y < 5; y ++ ) for ( let x = - 6; x <= 6; x ++ ) { const px = ( x + ( y % 2 ) / 2 ) * 0.05, py = 0.475 + y * 0.037; if ( Math.abs( px ) < 0.33 && py > 0.45 + 0.15 * ( Math.abs( px ) / 0.39 ) ** 2.4 ) box( 0.02, 0.008, 0.01, px, py, 1.336, '#4a4f5b' ); }   // mesh
		plate( [ [ - 0.33, 0.39 ], [ 0.33, 0.39 ], [ 0.27, 0.3 ], [ - 0.27, 0.3 ] ], 1.322, d );
		for ( const [ y, z ] of [ [ 0.35, 1.35 ], [ 0.6, - 1.352 ] ] ) { box( 0.32, 0.07, 0.012, 0, y, z, '#ffffff' ); box( 0.03, 0.07, 0.014, Math.sign( z ) * 0.145, y, z, '#2b62d9' ); for ( const x of [ - 0.09, - 0.045, 0.015, 0.06, 0.105 ] ) box( 0.028, 0.038, 0.016, x * Math.sign( z ), y, z, d ); }
		// Badge front and rear: two cherries on one stalk
		for ( const [ y, z ] of [ [ 0.575, 1.35 ], [ 0.745, - 1.352 ] ] ) { add( new THREE.CylinderGeometry( 0.055, 0.055, 0.014, 12 ).rotateX( Math.PI / 2 ), chrome, 0, y, z ); for ( const x of [ - 0.02, 0.02 ] ) ball( 0.02, x, y - 0.012, z + Math.sign( z ) * 0.012, red ); box( 0.008, 0.035, 0.01, 0, y + 0.018, z + Math.sign( z ) * 0.012, '#3f8a2f' ); }
		// The tail: roof spoiler with the third brake light, black apron
		gloss( box( 0.78, 0.03, 0.17, 0, 1.15, - 1.075, b ), shine ).rotation.x = - 0.16;
		lamp( 0.16, 0.012, 0, 1.115, - 1.158 );
		plate( [ [ - 0.47, 0.29 ], [ - 0.45, 0.335 ], [ 0.45, 0.335 ], [ 0.47, 0.29 ] ], - 1.35, d );
		const wiper = box( 0.24, 0.014, 0.014, 0.07, 1.0, - 1.185, d ); wiper.rotation.z = 0.12;
		box( 0.02, 0.05, 0.1, 0, 1.225, - 0.82, b );
		box( 1.02, 0.08, 2.2, 0, 0.29, 0, d );
		axle( 0.82, 0.515, 0.27, 0.2, d, '#8d939f', true );
		axle( - 0.74, 0.515, 0.27, 0.2, d, '#8d939f' );
		// Alloys with ten narrow spokes
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.set( 1.02, 0.36, 0.36 );
			add( new THREE.CylinderGeometry( 0.205, 0.205, 0.206, 14 ).rotateZ( Math.PI / 2 ), '#2b2e36', 0, 0, 0, tyre );
			for ( let i = 0; i < 5; i ++ ) for ( const side of [ - 0.3, 0.3 ] ) { const a = i / 5 * Math.PI * 2 + side, m = box( 0.222, 0.185, 0.03, 0, Math.cos( a ) * 0.115, Math.sin( a ) * 0.115, '#c4c9d3', tyre ); m.rotation.x = a - side * 0.6; }

		}
		jets( - 0.36, 0.3, - 1.4, 0.9, '#2f7bff', '#d6f3ff' );

	},
	// Straight lines, four round eyes and all the chrome the plan allowed for
	marmelade( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate, aerial } ) {

		const b = '#a5331a', shine = '#ff8a55', d = '#17151a', glass = '#33404a', dark = '#20262e', chrome = '#dfe3ea', light = '#fff8dc', amber = '#ff9416', w = '#ffffff';
		// Sections as in familie
		const sections = [
			[ 1.24, 0.5, 0.32, 0.53, 0.42, 0.535, 0.56, 0.52, 0.67, 0.48, 0.7, 0.3, 0.705, 0, 0.71 ],
			[ 1.18, 0.52, 0.28, 0.55, 0.4, 0.555, 0.58, 0.54, 0.695, 0.5, 0.725, 0.32, 0.73, 0, 0.735 ],
			[ 0.8, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.705, 0.51, 0.735, 0.34, 0.74, 0, 0.75 ],
			[ 0.5, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.71, 0.515, 0.74, 0.46, 0.75, 0, 0.765 ],
			[ 0.42, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.71, 0.515, 0.75, 0.46, 0.8, 0, 0.815 ],
			[ 0.16, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.715, 0.46, 1.03, 0.415, 1.07, 0, 1.095 ],
			[ - 0.2, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.715, 0.46, 1.045, 0.41, 1.085, 0, 1.11 ],
			[ - 0.52, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.715, 0.46, 1.03, 0.41, 1.075, 0, 1.1 ],
			[ - 0.76, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.715, 0.5, 0.765, 0.43, 0.785, 0, 0.8 ],
			[ - 0.84, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.715, 0.51, 0.735, 0.4, 0.74, 0, 0.745 ],
			[ - 1.2, 0.52, 0.28, 0.55, 0.4, 0.555, 0.58, 0.54, 0.7, 0.5, 0.72, 0.4, 0.725, 0, 0.73 ],
			[ - 1.24, 0.5, 0.32, 0.53, 0.42, 0.535, 0.56, 0.52, 0.67, 0.48, 0.69, 0.38, 0.695, 0, 0.7 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 3 && i < 7 ) return i > 5 ? dark : glass;                    // side windows
			if ( j === 5 && i === 4 ) return glass;                                          // windscreen
			if ( j === 5 && i === 7 ) return dark;                                           // rear window
			return b;

		}, b, shine, 20 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 4; i < 7; i ++ ) for ( const j of [ 3, 4 ] ) strip( ribs[ i ][ j ], ribs[ i + 1 ][ j ], 0.016, chrome );
		strip( ribs[ 4 ][ 5 ], ribs[ 5 ][ 5 ], 0.018, chrome );
		for ( const [ i, t, color, wide ] of [ [ 4, 0.62, d, 0.018 ], [ 5, 0.95, b, 0.05 ], [ 6, 0.62, d, 0.018 ], [ 6, 1, chrome, 0.016 ] ] ) strip( mix( i, 3, t ), mix( i, 4, t ), wide, color, - 0.002 );
		strip( [ 0.56, 0.6, 1.0 ], [ 0.56, 0.6, - 1.17 ], 0.018, d, 0.008 ); strip( [ 0.56, 0.609, 1.0 ], [ 0.56, 0.609, - 1.17 ], 0.008, chrome, 0.014 );   // trim along the flanks
		strip( [ 0.545, 0.275, 0.48 ], [ 0.545, 0.275, - 0.44 ], 0.022, chrome );
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.78, - 0.76 ] ) {

				add( new THREE.CylinderGeometry( 0.285, 0.285, 0.04, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.55, 0.255, z );
				add( new THREE.TorusGeometry( 0.29, 0.012, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), chrome, s * 0.565, 0.255, z );

			}

			for ( const z of [ - 0.06, - 0.42 ] ) box( 0.03, 0.03, 0.11, s * 0.565, 0.665, z, chrome );   // handles
			for ( const z of [ 0.4, - 0.13, - 0.5 ] ) box( 0.008, 0.36, 0.012, s * 0.564, 0.5, z, '#7e2811' );   // door gaps
			box( 0.02, 0.035, 0.09, s * 0.562, 0.555, 1.06, amber );                                       // side markers
			box( 0.02, 0.1, 0.09, s * 0.525, 0.79, - 0.64, d );                                            // vent in the rear pillar
			box( 0.08, 0.02, 0.02, s * 0.56, 0.77, 0.36, chrome ); box( 0.11, 0.075, 0.05, s * 0.62, 0.815, 0.36, chrome );
			for ( const x of [ 0.265, 0.415 ] ) {   // four eyes

				add( new THREE.CylinderGeometry( 0.066, 0.066, 0.04, 12 ).rotateX( Math.PI / 2 ), chrome, s * x, 0.585, 1.262 );
				add( new THREE.CylinderGeometry( 0.055, 0.055, 0.045, 12 ).rotateX( Math.PI / 2 ), light, s * x, 0.585, 1.266 );

			}

			box( 0.1, 0.05, 0.03, s * 0.44, 0.455, 1.25, amber ); box( 0.05, 0.05, 0.032, s * 0.365, 0.455, 1.25, w );
			lamp( 0.2, 0.09, s * 0.37, 0.59, - 1.255 ); box( 0.07, 0.09, 0.02, s * 0.45, 0.59, - 1.284, amber );
			for ( const z of [ 1.31, - 1.31 ] ) { box( 0.055, 0.12, 0.06, s * 0.26, 0.375, z, d ); box( 0.1, 0.085, 0.14, s * 0.54, 0.375, z * 0.955, d ); }   // rubber on the bumpers
			box( 0.2, 0.012, 0.03, s * 0.2, 0.75, 0.62, d );                                               // vents in the bonnet
			const wiper = box( 0.26, 0.012, 0.012, s * 0.02 + 0.15, 0.835, 0.415, d ); wiper.rotation.z = - 0.14; wiper.position.x = s * 0.2;

		}

		// The face: black panel in a chrome frame, fine slats, a badge
		box( 1, 0.19, 0.02, 0, 0.585, 1.243, chrome ); box( 0.97, 0.162, 0.02, 0, 0.585, 1.249, d );
		for ( let i = 0; i < 6; i ++ ) box( 0.36, 0.008, 0.01, 0, 0.525 + i * 0.024, 1.264, '#aeb4be' );
		box( 0.014, 0.16, 0.014, 0, 0.585, 1.268, chrome ); box( 0.05, 0.07, 0.02, 0, 0.6, 1.272, '#d2222d' ); ball( 0.016, 0, 0.6, 1.284, '#ffb52e' );   // badge: a pot of marmalade, in Moscow red
		for ( const s of [ - 1, 1 ] ) box( 0.24, 0.02, 0.012, s * 0.15, 0.462, 1.246, d );
		box( 0.02, 0.012, 0.6, 0, 0.752, 0.88, '#8f2d12' );
		for ( const z of [ 1.285, - 1.285 ] ) box( 1.06, 0.06, 0.05, 0, 0.375, z, chrome );
		for ( const [ y, z ] of [ [ 0.375, 1.325 ], [ 0.49, - 1.26 ] ] ) { box( 0.34, 0.075, 0.012, 0, y, z, w ); box( 0.03, 0.075, 0.014, Math.sign( z ) * 0.155, y, z, '#2b62d9' ); for ( const x of [ - 0.1, - 0.055, 0.005, 0.05, 0.095 ] ) box( 0.028, 0.042, 0.016, x * Math.sign( z ), y, z, d ); }
		box( 0.42, 0.012, 0.02, 0, 0.66, - 1.252, chrome );
		box( 0.96, 0.08, 2.2, 0, 0.26, 0, d );
		aerial( 0.95, - 0.47, 0.72, - 0.9, d, chrome, 0.7 );
		axle( 0.78, 0.5, 0.25, 0.17, d, chrome, true );
		axle( - 0.76, 0.5, 0.25, 0.17, d, chrome );
		// White steel rims with chrome caps
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].visible = false;
			add( new THREE.CylinderGeometry( 0.17, 0.17, 0.176, 14 ).rotateZ( Math.PI / 2 ), '#f6f5f0', 0, 0, 0, tyre );
			add( new THREE.CylinderGeometry( 0.115, 0.115, 0.19, 12 ).rotateZ( Math.PI / 2 ), '#55585f', 0, 0, 0, tyre );
			add( new THREE.CylinderGeometry( 0.08, 0.1, 0.2, 6 ).rotateZ( Math.PI / 2 ), chrome, 0, 0, 0, tyre );

		}
		add( new THREE.CylinderGeometry( 0.028, 0.028, 0.1, 8 ).rotateX( Math.PI / 2 ), '#8d929c', - 0.33, 0.25, - 1.26 );
		jets( - 0.33, 0.25, - 1.32, 0.85, '#ff7a1f', '#ffe08a' );

	},
	// The wafer box: round eyes, tailfins and a smile
	pappe( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate } ) {

		const b = '#e2d6b2', shine = '#ffffff', shade = '#bdb08a', d = '#1b1a1c', glass = '#46565c', dark = '#2c363b', chrome = '#cfd4da', light = '#fff9e2', amber = '#f2691c';
		const sections = [
			[ 1.0, 0.46, 0.3, 0.5, 0.38, 0.505, 0.52, 0.485, 0.655, 0.44, 0.675, 0.32, 0.66, 0, 0.665 ],
			[ 0.92, 0.48, 0.25, 0.52, 0.36, 0.525, 0.53, 0.505, 0.675, 0.46, 0.695, 0.34, 0.69, 0, 0.705 ],
			[ 0.62, 0.49, 0.22, 0.525, 0.35, 0.53, 0.55, 0.51, 0.695, 0.465, 0.715, 0.36, 0.72, 0, 0.75 ],
			[ 0.42, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.705, 0.475, 0.73, 0.42, 0.74, 0, 0.775 ],
			[ 0.36, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.71, 0.475, 0.74, 0.42, 0.775, 0, 0.815 ],
			[ 0.14, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.715, 0.435, 1.03, 0.385, 1.07, 0, 1.105 ],
			[ - 0.2, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.715, 0.435, 1.05, 0.38, 1.095, 0, 1.13 ],
			[ - 0.58, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.715, 0.435, 1.03, 0.38, 1.08, 0, 1.11 ],
			[ - 0.78, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.715, 0.47, 0.76, 0.4, 0.785, 0, 0.8 ],
			[ - 0.83, 0.49, 0.22, 0.525, 0.35, 0.53, 0.56, 0.51, 0.72, 0.475, 0.735, 0.38, 0.72, 0, 0.73 ],
			[ - 1.02, 0.48, 0.27, 0.515, 0.37, 0.52, 0.55, 0.505, 0.72, 0.475, 0.735, 0.38, 0.685, 0, 0.695 ],
			[ - 1.05, 0.46, 0.3, 0.5, 0.38, 0.505, 0.54, 0.495, 0.7, 0.465, 0.715, 0.37, 0.665, 0, 0.675 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 3 && i < 7 ) return i > 5 ? dark : glass;
			if ( j === 5 && i === 4 ) return glass;
			if ( j === 5 && i === 7 ) return dark;
			return b;

		}, b, shine, 26 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 1; i < 10; i ++ ) strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.014, chrome );   // one long line from lamp to fin
		for ( const j of [ 4, 5 ] ) strip( ribs[ 4 ][ j ], ribs[ 5 ][ j ], j > 4 ? 0.016 : 0.04, j > 4 ? d : b );
		for ( const [ i, t, wide ] of [ [ 5, 0.85, 0.06 ], [ 6, 1, 0.05 ] ] ) strip( mix( i, 3, t ), mix( i, 4, t ), wide, b, - 0.006 );
		for ( let i = 5; i < 7; i ++ ) strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.02, shade );        // gutter
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.62, - 0.62 ] ) {

				add( new THREE.CylinderGeometry( 0.26, 0.26, 0.04, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.515, 0.245, z );
				gloss( add( new THREE.TorusGeometry( 0.27, 0.022, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), b, s * 0.525, 0.245, z ), shine );

			}

			// Lamps like eyes on stalks, in pots of their own
			gloss( add( new THREE.CylinderGeometry( 0.115, 0.1, 0.16, 14 ).rotateX( Math.PI / 2 ), b, s * 0.415, 0.6, 0.99 ), shine );
			add( new THREE.CylinderGeometry( 0.092, 0.092, 0.02, 14 ).rotateX( Math.PI / 2 ), chrome, s * 0.415, 0.6, 1.072 );
			ball( 0.082, s * 0.415, 0.6, 1.05, light );
			box( 0.11, 0.055, 0.04, s * 0.42, 0.435, 1.0, amber );
			box( 0.03, 0.025, 0.1, s * 0.535, 0.655, - 0.05, d );                                         // one door each, one handle each
			for ( const z of [ 0.36, - 0.16 ] ) box( 0.008, 0.38, 0.012, s * 0.53, 0.5, z, shade );
			box( 0.07, 0.02, 0.02, s * 0.52, 0.765, 0.3, d ); box( 0.1, 0.075, 0.04, s * 0.575, 0.795, 0.3, d );
			lamp( 0.075, 0.13, s * 0.415, 0.57, - 1.06 ); box( 0.075, 0.045, 0.02, s * 0.415, 0.66, - 1.075, amber );
			for ( const z of [ 1.05, - 1.09 ] ) box( 0.09, 0.09, 0.12, s * 0.485, 0.345, z * 0.985, d );   // rubber corners
			const wiper = box( 0.24, 0.012, 0.012, s * 0.18, 0.835, 0.352, d ); wiper.rotation.z = - 0.16;

		}

		// The smile: a silver grille of little slots in its own frame
		plate( [ [ - 0.29, 0.61 ], [ 0.29, 0.61 ], [ 0.26, 0.44 ], [ - 0.26, 0.44 ] ], 1.0, shade );
		plate( [ [ - 0.27, 0.592 ], [ 0.27, 0.592 ], [ 0.242, 0.458 ], [ - 0.242, 0.458 ] ], 1.01, '#4a4d52' );
		for ( let i = 0; i < 6; i ++ ) box( 0.52 - ( 5 - i ) * 0.008, 0.012, 0.012, 0, 0.467 + i * 0.0235, 1.026, '#e4e7ea' );
		for ( let i = - 6; i <= 6; i ++ ) box( 0.008, 0.128, 0.012, i * 0.037, 0.525, 1.024, '#c6cacf' );
		add( new THREE.CylinderGeometry( 0.034, 0.034, 0.012, 12 ).rotateX( Math.PI / 2 - 0.3 ), chrome, 0, 0.69, 0.965 ); ball( 0.018, 0, 0.693, 0.975, '#ff5fa2' );   // badge: a bonbon
		gloss( box( 0.9, 0.075, 0.07, 0, 0.35, 1.04, b ), shine ); gloss( box( 0.9, 0.075, 0.07, 0, 0.35, - 1.08, b ), shine );
		box( 0.8, 0.05, 0.05, 0, 0.295, 1.02, d );
		for ( const [ y, z ] of [ [ 0.36, 1.082 ], [ 0.53, - 1.066 ] ] ) { box( 0.3, 0.07, 0.012, 0, y, z, '#ffffff' ); for ( const x of [ - 0.105, - 0.065, - 0.01, 0.03, 0.07, 0.11 ] ) box( 0.026, 0.042, 0.016, x * Math.sign( z ), y, z, d ); }
		box( 0.88, 0.08, 1.9, 0, 0.24, 0, d );
		axle( 0.62, 0.47, 0.235, 0.15, d, chrome, true );
		axle( - 0.62, 0.47, 0.235, 0.15, d, chrome );
		// Plain silver steel wheels, black hub
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].visible = false;
			add( new THREE.CylinderGeometry( 0.155, 0.155, 0.156, 14 ).rotateZ( Math.PI / 2 ), '#c3c8ce', 0, 0, 0, tyre );
			for ( let i = 0; i < 8; i ++ ) { const a = i / 8 * Math.PI * 2; box( 0.162, 0.03, 0.03, 0, Math.cos( a ) * 0.115, Math.sin( a ) * 0.115, '#5a5e65', tyre ).rotation.x = a; }
			add( new THREE.CylinderGeometry( 0.045, 0.05, 0.19, 8 ).rotateZ( Math.PI / 2 ), d, 0, 0, 0, tyre );

		}
		add( new THREE.CylinderGeometry( 0.024, 0.024, 0.1, 8 ).rotateX( Math.PI / 2 ), '#7d7f85', - 0.28, 0.23, - 1.08 );
		jets( - 0.28, 0.23, - 1.12, 0.8, '#8fa6d8', '#f1f5ff' );   // blue haze, of course

	},
	// Nose and tail after photos from the user. Both are built upright and bent at the end (WHISK)
	stromer(k) {

		const { box, add, body, ball, axle, electrify, lamp, wheels, gloss, shell, strip, plate, slab, bundle } = k;
		const b = '#f7f9fd', d = '#101218', glass = '#2c3a4d', dark = '#161c27', light = '#eaf6ff', red = '#d3142c', grey = '#4a4e58';
		// A long, low fastback. Sections as in familie
		const sections = [
			...MERINGUE.front,
			[ 0.54, 0.58, 0.18, 0.605, 0.33, 0.605, 0.555, 0.565, 0.715, 0.545, 0.745, 0.47, 0.84, 0, 0.87 ],
			[ 0.1, 0.58, 0.18, 0.605, 0.33, 0.605, 0.565, 0.565, 0.735, 0.455, 0.965, 0.38, 1.02, 0, 1.05 ],
			[ - 0.18, 0.58, 0.18, 0.605, 0.33, 0.605, 0.575, 0.565, 0.75, 0.445, 0.995, 0.37, 1.055, 0, 1.085 ],
			[ - 0.52, 0.58, 0.18, 0.605, 0.33, 0.61, 0.59, 0.57, 0.765, 0.44, 0.985, 0.37, 1.04, 0, 1.07 ],
			[ - 0.9, 0.585, 0.18, 0.615, 0.34, 0.62, 0.6, 0.575, 0.795, 0.465, 0.89, 0.38, 0.955, 0, 0.985 ],
			[ - 1.24, 0.56, 0.21, 0.605, 0.36, 0.605, 0.61, 0.55, 0.79, 0.475, 0.825, 0.38, 0.84, 0, 0.85 ],
			[-1.38, 0.55, 0.22, 0.585, 0.36, 0.585, 0.59, 0.53, 0.755, 0.465, 0.795, 0.38, 0.812, 0, 0.82],
			[-1.46, 0.5, 0.235, 0.55, 0.35, 0.55, 0.56, 0.5, 0.715, 0.44, 0.765, 0.36, 0.785, 0, 0.795],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && i > 3 && i < 8 ) return i > 5 ? dark : glass;                    // side windows
			if ( j === 5 && ( i === 3 || i === 4 ) ) return glass;                           // windscreen
			if ( j === 5 && i > 4 && i < 9 ) return i > 6 ? glass : dark;                    // glass roof, running on into the tailgate
			return b;

		}, b, '#cfe0ff', 26 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 4; i < 8; i ++ ) for ( const j of [ 3, 4 ] ) strip( ribs[ i ][ j ], ribs[ i + 1 ][ j ], 0.016, d );   // black trim round the windows
		strip( mix( 5, 3, 0.85 ), mix( 5, 4, 0.85 ), 0.05, d, - 0.006 ); strip( mix( 7, 3, 0.35 ), mix( 7, 4, 0.35 ), 0.03, d, - 0.006 );

		// Real openings: the wide mouth and the corners in front, number plate and diffuser behind
		const skin = body.children.find((m) => m.material.color.getHexString() === new THREE.Color(b).getHexString()), shiny = (m) => gloss(m, '#ffffff', 50);
		const on = (color, lift, ...far) => { const m = decal(k, skin, color, 0, far.flat()); m.scale.set(1 + lift * 1.3, 1 + lift * 0.4, 1 + lift * 0.7); return m; };   // blown up a little instead of lifted, so it has no gaps at the edges
		const mouth = [[-0.27, 0.232], [0.27, 0.232], [0.345, 0.335], [-0.345, 0.335]], corner = [[0.36, 0.235], [0.462, 0.245], [0.495, 0.35], [0.405, 0.345]], sign = [[-0.2, 0.5], [0.2, 0.5], [0.215, 0.61], [-0.215, 0.61]], under = [[-0.43, 0.2355], [0.43, 0.2355], [0.46, 0.345], [-0.46, 0.345]];
		punch(skin, 1.45, [mouth, corner, mirrored(corner)]); punch(skin, -1.46, [sign, under]);
		for (const o of [mouth, corner, mirrored(corner)]) tub(k, o, 1.45, 1.38, d);
		tub(k, sign, -1.46, -1.438, '#dfe4ee'); tub(k, under, -1.46, -1.36, d);
		// Headlights: from a tip beside the badge up onto the wings, a bright band all along the edge and two lenses
		const front = (v) => 1.235 - v[2], back = (v) => v[2] + 1.2;
		const eye = (color, lift, points) => gloss(on(color, lift, within(points, 0, 1), front), '#3a4252', 50);
		eye(d, 0.003, [[0.26, 0.5], [0.42, 0.452], [0.53, 0.47], [0.575, 0.53], [0.562, 0.605], [0.44, 0.575]]);
		eye(light, 0.005, [[0.275, 0.5], [0.42, 0.46], [0.526, 0.477], [0.567, 0.532], [0.555, 0.595], [0.44, 0.566]]);
		eye(dark, 0.007, [[0.315, 0.5], [0.42, 0.472], [0.518, 0.488], [0.552, 0.535], [0.543, 0.573], [0.445, 0.552]]);
		for (const [x, y, r] of [[0.418, 0.505, 0.024], [0.498, 0.528, 0.026]]) for (const [size, color, lift] of [[r, '#8d97a8', 0.009], [r * 0.66, '#fffbd0', 0.011]]) eye(color, lift, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * size, y + Math.sin(i * Math.PI / 4) * size]));
		// Tail lights: dark glass that runs round the corner into a tip, red bars in it
		const tip = [(v) => v[1] - 0.715 + (v[2] + 1.44) * 0.35, (v) => 0.572 + (v[2] + 1.46) * 0.22 - v[1]], tail = (color, lift, points) => shiny(on(color, lift, within(points, 0, 1), back, tip));
		tail('#1a0d14', 0.003, [[0.235, 0.6], [0.3, 0.572], [0.66, 0.572], [0.66, 0.72], [0.25, 0.685]]);
		tail(red, 0.006, [[0.262, 0.655], [0.66, 0.672], [0.66, 0.7], [0.264, 0.674]]); tail(red, 0.006, [[0.29, 0.586], [0.66, 0.584], [0.66, 0.608], [0.275, 0.604]]); tail('#e9edf5', 0.006, [[0.27, 0.622], [0.43, 0.624], [0.43, 0.642], [0.266, 0.64]]);
		strip( [ 0.59, 0.19, 0.62 ], [ 0.59, 0.19, - 0.55 ], 0.035, d );                      // black sills
		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.92, - 0.86 ] ) {

				add( new THREE.CylinderGeometry( 0.3, 0.3, 0.05, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * 0.595, 0.265, z );
				gloss( add( new THREE.TorusGeometry( 0.31, 0.018, 4, 12, Math.PI ).rotateY( Math.PI / 2 ), b, s * 0.61, 0.265, z ), '#cfe0ff', 26 );

			}

			for ( const z of [ 0.0, - 0.5 ] ) box( 0.02, 0.022, 0.13, s * 0.608, 0.625, z, d );   // flush handles
			box( 0.02, 0.03, 0.11, s * 0.612, 0.545, 0.57, d );                                  // the camera behind the front wheel
			box( 0.1, 0.025, 0.05, s * 0.6, 0.755, 0.47, d );
			gloss( box( 0.13, 0.085, 0.1, s * 0.675, 0.795, 0.455, b ) );
			// Corner intakes: a slim light on top, a slat across
			box(0.1, 0.014, 0.02, s * 0.445, 0.339, 1.452, light, undefined, true); box(0.11, 0.008, 0.02, s * 0.43, 0.29, 1.43, grey);
			lamp(0.15, 0.03, s * 0.36, 0.69, -1.452); const frame = body.children.at(-4); body.children.at(-1).scale.set(0.5, 0.45, 1); frame.material.color.set(d); frame.scale.set(0.72, 0.42, 1);
			box(0.13, 0.016, 0.012, s * 0.36, 0.372, -1.463, red);   // reflectors

		}

		// The face: only a thin black line that dips in the middle, number plate, slats in the mouth, a lip that turns up at its ends
		plate([[-0.25, 0.522], [-0.2, 0.504], [-0.05, 0.5], [0, 0.462], [0.05, 0.5], [0.2, 0.504], [0.25, 0.522]], 1.445, d);
		bundle([0.255, 0.28, 0.305].map((y) => brick(0.64 - (0.335 - y) * 1.3, 0.006, 0.01, 0, y, 1.425)).concat([-0.2, -0.1, 0, 0.1, 0.2].map((x) => brick(0.006, 0.09, 0.008, x, 0.283, 1.42))), '#4d525c');
		for (const s of [-1, 1]) { const edge = shiny(box(0.03, 0.125, 0.014, s * 0.314, 0.283, 1.455, d)); edge.rotation.z = -s * 0.63; }
		const lip = [[0, 1.475], [0.28, 1.462], [0.42, 1.41], [0.52, 1.315], [0.575, 1.22], [0.52, 1.2], [0, 1.3]], stay = (m) => { m.userData.stay = true; return m; };
		stay(shiny(add(new THREE.ExtrudeGeometry(new THREE.Shape([...lip, ...lip.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, z))), { depth: 0.02, bevelEnabled: false }).rotateX(Math.PI / 2), d, 0, 0.205, 0)));
		for (const [y, z] of [[0.415, 1.455], [0.553, -1.446]]) { const t = Math.sign(z); box(0.336, 0.082, 0.008, 0, y, z - t * 0.002, d); box(0.32, 0.066, 0.01, 0, y, z, '#ffffff'); box(0.03, 0.066, 0.012, t * 0.145, y, z, '#2b62d9'); for (const x of [-0.09, -0.045, 0.015, 0.06, 0.105]) box(0.028, 0.038, 0.014, x * t, y, z, d); }
		ball(0.028, 0, 0.572, 1.42, '#ffd7ec', 0.7);                                            // badge: a dab of meringue
		// The tail: black bar above the number plate, the lid's gap, a spoiler like a duck's tail, fins in the diffuser
		shiny(box(0.44, 0.026, 0.016, 0, 0.628, -1.462, d)); bundle([brick(1.02, 0.006, 0.01, 0, 0.462, -1.457)], '#aab2c2');
		shiny(slab(0.84, [[-1.35, 0.815], [-1.42, 0.824], [-1.5, 0.846], [-1.51, 0.836], [-1.47, 0.79], [-1.4, 0.79]], d));
		for (const s of [-1, 1]) { const end = new THREE.Group(); end.position.set(s * 0.415, 0.8, 0); end.rotation.z = -s * 0.42; body.add(end); shiny(slab(0.1, [[-1.36, 0.005], [-1.42, 0.02], [-1.49, 0.042], [-1.5, 0.032], [-1.46, -0.01], [-1.4, -0.02]], d, s * 0.05, end)); }
		for (const x of [-0.27, -0.09, 0.09, 0.27]) slab(0.014, [[-1.37, 0.24], [-1.45, 0.236], [-1.462, 0.33], [-1.37, 0.34]], grey, x);
		for (const s of [-1, 1]) { const side = shiny(box(0.03, 0.13, 0.016, s * 0.455, 0.293, -1.464, d)); side.rotation.z = -s * 0.3; }
		shiny(box(0.94, 0.02, 0.016, 0, 0.35, -1.464, d));
		lamp(0.2, 0.012, 0, 0.765, -1.45); const top = body.children.at(-4); body.children.at(-1).scale.set(0.5, 0.35, 1); top.material.color.set(d); top.scale.set(0.8, 0.3, 1);
		box( 1.02, 0.08, 2.4, 0, 0.24, 0, d );
		axle( 0.92, 0.52, 0.255, 0.2, d, grey, true );
		axle( - 0.86, 0.52, 0.255, 0.2, d, grey );
		// Dark turbine wheels, seven swept blades
		for ( const { w: tyre } of wheels ) {

			tyre.children[ 0 ].scale.set( 1.03, 0.3, 0.3 );
			add( new THREE.CylinderGeometry( 0.205, 0.205, 0.206, 14 ).rotateZ( Math.PI / 2 ), '#23262d', 0, 0, 0, tyre );
			for ( let i = 0; i < 7; i ++ ) { const a = i / 7 * Math.PI * 2, m = box( 0.22, 0.17, 0.04, 0, Math.cos( a ) * 0.115, Math.sin( a ) * 0.115, '#6a707c', tyre ); m.rotation.x = a + 0.38; }

		}
		sharpen(body, WHISK);
		electrify(ribs.map((rib) => rib.map((v) => WHISK.reduce((p, end) => shifted(end, p), v))));   // no exhaust, no flames

	},
	// Coupe with a rotary engine: wings that stand up over the front wheels, a triangle of a rotor in the bonnet
	// After photos from the user: a stock car as it races on ovals. A flat, broad saloon with nothing real about it: the headlights are
	// stickers, the windows are nets, the doors do not open. All names on it are made up
	stockcar( k ) {

		const { box, add, body, ball, axle, jets, lamp, wheels, flames, gloss, strip, slab, bundle } = k, { sheen, w, d, steel } = JAW, { PI } = Math;
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), paint = ( m ) => gloss( m, sheen, 34 ), round = ( rad, l, x, y, z, color ) => add( new THREE.CylinderGeometry( rad, rad, l, 14 ).rotateX( PI / 2 ), color, x, y, z );
		const { ribs, side, disc, L } = jawSkin( k ), { b, r, brand } = L, plain = L.no === 77, mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, n ) => v + ( ribs[ i + 1 ][ j ][ n ] - v ) * t );
		// Window frames, gaps of the doors that are not there, seams
		for ( let i = 4; i < 7; i ++ ) for ( const j of [ 3, 4 ] ) strip( ribs[ i ][ j ], ribs[ i + 1 ][ j ], 0.014, d );
		strip( ribs[ 5 ][ 3 ], ribs[ 5 ][ 4 ], 0.03, b, 0 ); strip( ribs[ 6 ][ 3 ], ribs[ 6 ][ 4 ], 0.036, b, 0 ); strip( ribs[ 7 ][ 3 ], ribs[ 7 ][ 4 ], 0.014, d );
		for ( let i = 0; i < 4; i ++ ) strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.006, d, 0 );
		for ( const [ x, z0, z1 ] of [ [ 0.41, - 1.05, - 1.38 ] ] ) strip( [ x, 0.795, z0 ], [ x, 0.777, z1 ], 0.006, d, 0 );
		// The net in the driver's window, clear panes in front of it and behind
		const [ p, q ] = [ mix( 5, 3, 0.12 ), mix( 5, 4, 0.12 ) ], [ e, f ] = [ mix( 5, 3, 0.86 ), mix( 5, 4, 0.86 ) ], lerp = ( a, c, t ) => a.map( ( v, n ) => v + ( c[ n ] - v ) * t );
		for ( let i = 0; i < 5; i ++ ) strip( lerp( p, q, i / 4 ), lerp( e, f, i / 4 ), 0.016, '#2b2d36', 0.001 );
		for ( let i = 0; i < 6; i ++ ) strip( lerp( p, e, i / 5 ), lerp( q, f, i / 5 ), 0.013, '#2b2d36', 0.002 );
		// Braces across the windscreen and the rear window, the edge of the roof
		for ( const x of [ 0.12 ] ) { strip( [ x, 0.738, 0.492 ], [ x * 0.92, 0.99, 0.045 ], 0.012, steel, 0 ); strip( [ x, 0.99, - 0.62 ], [ x, 0.812, - 1.03 ], 0.012, steel, 0 ); }

		for ( const s of [ - 1, 1 ] ) {

			for ( const z of [ 0.93, - 0.86 ] ) {

				// Open down to the road, the wheel disappears in it
				add(new THREE.CylinderGeometry(0.272, 0.272, 0.06, 16, 1, false, 0, PI).rotateZ(PI / 2), d, s * 0.634, 0.305, z); box(0.06, 0.175, 0.544, s * 0.634, 0.2175, z, d);
				add(new THREE.TorusGeometry(0.277, 0.012, 4, 16, PI).rotateY(PI / 2), plain ? z > 0 ? '#d93a1a' : '#e8b010' : z > 0 ? r : b, s * 0.66, 0.305, z);

			}
			// Skirt with rivets, jacking post, the pipes that come out in front of the back wheel
			box( 0.02, 0.09, 1.16, s * 0.642, 0.16, 0.03, b ); bundle( Array.from( { length: 12 }, ( _, i ) => brick( 0.008, 0.014, 0.014, s * 0.654, 0.18, 0.56 - i * 0.096 ) ), steel );
			box( 0.03, 0.05, 0.05, s * 0.646, 0.245, - 0.02, r );
			for ( const z of [ - 0.4, - 0.5 ] ) shiny( add( new THREE.CylinderGeometry( 0.034, 0.034, 0.06, 10 ).rotateZ( PI / 2 ).scale( 1, 0.8, 1.2 ), '#70747f', s * 0.652, 0.13, z ) );
			// Stickers instead of headlights
			for ( const [ list, color, z ] of [ [ [ [ 0.27, 0.445 ], [ 0.395, 0.43 ], [ 0.432, 0.36 ], [ 0.3, 0.372 ] ], d, 1.5225 ], [ [ [ 0.285, 0.434 ], [ 0.39, 0.42 ], [ 0.416, 0.371 ], [ 0.31, 0.383 ] ], '#eef7ff', 1.525 ], [ [ [ 0.33, 0.424 ], [ 0.365, 0.419 ], [ 0.375, 0.381 ], [ 0.34, 0.385 ] ], '#8fc4ea', 1.527 ] ] ) {

				const m = shiny( add( new THREE.ShapeGeometry( new THREE.Shape( ( s > 0 ? list : [ ...list ].reverse() ).map( ( [ x, y ] ) => new THREE.Vector2( s * x, y ) ) ) ), color, 0, 0, z ) ); m.castShadow = false;

			}
			// Mirror, a flap on the roof, rear lights, also only a picture, apart from the brakes
			paint( box( 0.07, 0.055, 0.08, s * 0.64, 0.735, 0.36, r ) ); box( 0.055, 0.04, 0.006, s * 0.64, 0.735, 0.317, '#9fc4e8' );
			box( 0.012, 0.012, 0.26, s * 0.33, 1.0, - 0.3, d );
			lamp( 0.2, 0.075, s * 0.4, 0.6, - 1.53 ); box( 0.1, 0.04, 0.02, s * 0.25, 0.6, - 1.515, w );
			// Sponsors: a cluster on the wing, one on the pillar, one behind the door, above the back wheel
			const flankAt = ( i, l, h, y, z, x = 0.654 ) => sponsor( add, i, l, h, s * x, y, z, 0, s * PI / 2 );
			for ( const [ i, z, y ] of [ [ 0, 0.63, 0.6 ], [ 1, 0.63, 0.555 ], [ 5, 0.63, 0.51 ], [ 10, 0.505, 0.6 ], [ 9, 0.505, 0.555 ] ] ) flankAt( i, 0.115, 0.038, y, z, y > 0.58 ? 0.64 : 0.65 );
			flankAt( 4, 0.2, 0.06, 0.24, 0.44, 0.65 ); flankAt( 13, 0.26, 0.07, 0.24, - 0.36, 0.652 ); flankAt( brand ?? 12, 0.3, 0.075, 0.64, - 1.0, 0.655 );

		}
		// The mascot on the quarter panel: a sour plum that sticks its tongue out, winking. One eye open, one shut
		if ( plain ) {

			const z = - 0.68, y = 0.63, arc = ( rad, wide, a, c ) => { const t = [], n = 10; for ( let i = 0; i < n; i ++ ) { const at = ( j, k ) => [ Math.cos( a + ( c - a ) * j / n ) * ( rad + k * wide ), Math.sin( a + ( c - a ) * j / n ) * ( rad + k * wide ) ]; t.push( at( i, 0 ), at( i, 1 ), at( i + 1, 1 ), at( i, 0 ), at( i + 1, 1 ), at( i + 1, 0 ) ); } return t; }, shift = ( t, u, v ) => t.map( ( [ a, c ] ) => [ a + u, c + v ] );
			side( shift( disc( 0.055, 1.25, 3, 16 ), - 0.075, 0.005 ), z, y, w, 0.0125 ); side( shift( disc( 0.027, 1.2, 2, 12 ), - 0.066, - 0.004 ), z, y, d, 0.0145 );
			side( shift( arc( 0.045, 0.014, 0.3, PI - 0.3 ), 0.07, - 0.02 ), z, y, d, 0.0125 );
			side( shift( arc( 0.12, 0.018, PI + 0.35, PI * 2 - 0.35 ), 0, - 0.0 ), z, y, d, 0.0125 ); side( shift( disc( 0.045, 1.3, 3, 16 ), 0.035, - 0.15 ), z, y, '#ff5a7a', 0.0145 );

		}
		side( disc( 0.055, 1, 3, 18 ), - 0.99, 0.69, d, 0.013 ); side( disc( 0.042, 1, 3, 18 ), - 0.99, 0.69, '#39d03a', 0.0155 );   // where the fuel goes in

		// The face: a grille of tape, a wide mouth, the splitter
		const lip = ( y0, y1, half0, half1, color, z = 1.522 ) => { const m = add( new THREE.ShapeGeometry( new THREE.Shape( [ [ - half0, y0 ], [ half0, y0 ], [ half1, y1 ], [ - half1, y1 ] ].map( ( v ) => new THREE.Vector2( ...v ) ) ) ), color, 0, 0, z ); m.castShadow = false; return m; };
		lip( 0.165, 0.3, 0.4, 0.36, d ); bundle( [ 0, 1, 2 ].map( ( i ) => brick( 0.72 - i * 0.02, 0.006, 0.01, 0, 0.2 + i * 0.035, 1.526 ) ), '#3c3f4a' ); lip( 0.385, 0.43, 0.24, 0.22, d );
		sponsor( add, brand ?? 11, 0.42, 0.062, 0, 0.342, 1.527, 0, 0 );
		slab( 1.2, [ [ 1.57, 0.135 ], [ 1.57, 0.158 ], [ 1.36, 0.168 ], [ 1.3, 0.12 ] ], d ); for ( const s of [ - 1, 1 ] ) box( 0.03, 0.09, 0.2, s * 0.585, 0.185, 1.43, d );
		// Pins of the bonnet, the tail with its bumper and letters
		for ( const s of [ - 1, 1 ] ) for ( const [ x, z ] of [ [ 0.4, 1.36 ], [ 0.17, 1.4 ] ] ) shiny( ball( 0.013, s * x, z > 1.38 ? 0.56 : 0.556, z, steel ) );
		sponsor( add, plain ? 8 : brand, 0.56, 0.1, 0, 0.44, - 1.512, 0, PI ); box( 1.1, 0.11, 0.03, 0, 0.25, - 1.5, d ); box( 0.42, 0.05, 0.012, 0, 0.655, - 1.51, d );
		// The spoiler: upright, clear, on black brackets, standing over the end of the boot
		const clear = slab( 1.16, [ [ - 1.46, 0.765 ], [ - 1.47, 0.765 ], [ - 1.56, 0.955 ], [ - 1.55, 0.955 ] ], '#dff3ff' ); Object.assign( clear.material, { transparent: true, opacity: 0.42, depthWrite: false } ); clear.castShadow = false;
		bundle( [ - 0.56, - 0.28, 0, 0.28, 0.56 ].map( ( x ) => brick( 0.016, 0.2, 0.035, x, 0.86, - 1.487, - 0.44 ) ), d ); box( 1.18, 0.018, 0.02, 0, 0.957, - 1.556, d ); box( 1.12, 0.03, 0.05, 0, 0.76, - 1.46, d );
		// What one sees of the inside: the cage and the head rest, the aerial
		k.aerial( 0.26, 0.1, 1.0, - 0.5, d, JAW.pink, 0.8, 5 );
		box( 1.04, 0.07, 2.5, 0, 0.2, 0, d );

		axle(0.93, 0.562, 0.24, 0.2, d, d, true);
		axle(-0.86, 0.562, 0.24, 0.2, d, d);
		// Black steel wheels with round holes, five yellow nuts, yellow letters on the tyres
		for ( const { w: tyre } of wheels ) {

			const h = tyre.geometry.parameters.height, holes = [], nuts = [];
			tyre.children[ 0 ].scale.set( 1, 0.25, 0.25 );
			shiny( add( new THREE.CylinderGeometry( 0.175, 0.175, h + 0.006, 20 ).rotateZ( PI / 2 ), '#23252d', 0, 0, 0, tyre ) ); shiny( add( new THREE.TorusGeometry( 0.172, 0.009, 4, 20 ).rotateY( PI / 2 ).scale( ( h + 0.02 ) / 0.018, 1, 1 ), '#3b3e49', 0, 0, 0, tyre ) );
			for ( let i = 0; i < 10; i ++ ) { const a = i / 10 * PI * 2; holes.push( new THREE.CylinderGeometry( 0.024, 0.024, h + 0.012, 8 ).rotateZ( PI / 2 ).translate( 0, Math.cos( a ) * 0.122, Math.sin( a ) * 0.122 ) ); }
			for ( let i = 0; i < 5; i ++ ) { const a = i / 5 * PI * 2; nuts.push( brick( h + 0.03, 0.026, 0.026, 0, Math.cos( a ) * 0.055, Math.sin( a ) * 0.055, a ) ); }
			bundle( holes, '#07080a', tyre ); shiny( bundle( nuts, '#ffd21f', tyre ) ); shiny( add( new THREE.CylinderGeometry( 0.027, 0.027, h + 0.03, 10 ).rotateZ( PI / 2 ), steel, 0, 0, 0, tyre ) );
			bundle( [ - 0.62, - 0.4, - 0.18, 0.04, 0.26, 0.48 ].flatMap( ( a ) => [ a, a + PI ] ).map( ( a ) => brick( h + 0.004, 0.03, 0.034, 0, Math.cos(a) * 0.202, Math.sin(a) * 0.202, a)), '#ffd21f', tyre);

		}
		// The big name on the bonnet belongs to the sponsor of the car
		if ( ! plain ) sponsor( add, brand, 0.44, 0.13, 0, 0.664, 0.86, - PI / 2 + 0.17, PI );
		for ( const q of [ 'flat', 'decal' ] ) { const m = fuse( body, body.children.filter( ( o ) => o.userData[ q ] ) ); if ( m ) m.castShadow = false; }
		jets( 0.72, 0.13, - 0.48, 0.62, '#ff5a1c', '#ffe26a' );
		flames.forEach( ( f, i ) => { f.rotation.y = i ? - 0.6 : 0.6; } );
		for (const o of body.children) o.position.y -= LOW;

	},

	// After photos from the user of a muscle car of 2023: a brick with hips, four eyes in a black slit, a bonnet that is all scoop
	saeure(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, gloss, strip, plate, bundle } = k, { b, sheen, d, matt, mesh, silver, guard, red } = ACID, { PI } = Math;
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 46);
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 16).rotateX(PI / 2), color, x, y, z, parent, basic);
		// A flat piece with this outline from above, [x, z], its underside at y
		const flat = (points, y, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }).rotateX(PI / 2), color, 0, y + h, 0);
		const stay = (m) => { m.userData.stay = true; return m; };   // see sharpen
		const ribs = acidSkin(k), mix = (p, q, t) => p.map((v, n) => v + (q[n] - v) * t);

		// Face and tail have real openings, with a black tub behind each, so grille and lamps lie deep in them
		const both = (points) => [...points, ...points.map(([x, y]) => [-x, y]).reverse()], vent = [[0.375, 0.188], [0.465, 0.188], [0.465, 0.262], [0.375, 0.262]];
		const slit = both([[0.47, 0.395], [0.49, 0.411], [0.49, 0.5], [0.465, 0.516]]), mouth = both([[0.27, 0.185], [0.33, 0.27]]), band = both([[0.51, 0.55], [0.535, 0.6], [0.51, 0.665]]);
		const skin = body.children.find((m) => m.material?.color.getHexString() === new THREE.Color(b).getHexString());
		const face = [slit, mouth, vent, vent.map(([x, y]) => [-x, y]).reverse()];
		punch(skin, 1.56, face); punch(skin, -1.5, [band]);
		for (const o of face) tub(k, o, 1.56, o === slit ? 1.5 : 1.52, d);
		tub(k, band, -1.5, -1.43, d);

		// The small window behind the door runs out into a point
		const [low, high, end] = [ribs[5][3], ribs[5][4], mix(ribs[5][3], ribs[6][3], 0.96)], back = mix(high, ribs[6][4], 0.42), lay = ([x, y, z]) => [x + 0.004, y + 0.001, z];
		const pane = [low, high, back, low, back, end].map(lay);
		gloss(add(new THREE.BufferGeometry().setFromPoints([1, -1].flatMap((s) => pane.map(([x, y, z]) => new THREE.Vector3(x * s, y, z)))), '#20262e', 0, 0, 0), '#8fb0d8', 40).material.side = THREE.DoubleSide;
		for (const [p, q] of [[ribs[3][3], ribs[4][3]], [ribs[4][3], low], [low, end], [end, back], [back, high], [high, ribs[4][4]], [ribs[4][4], ribs[3][3]]]) strip(p, q, 0.014, d);
		strip(mix(ribs[4][3], low, 0.97), mix(ribs[4][4], high, 0.97), 0.022, d);
		// Gaps of the doors, black sills
		const gap = '#4f8a00';
		strip([0.628, 0.18, 0.56], [0.63, 0.55, 0.56], 0.007, gap); strip([0.63, 0.55, 0.56], [0.607, 0.668, 0.52], 0.007, gap);
		strip([0.622, 0.18, -0.3], [0.63, 0.57, -0.24], 0.007, gap); strip([0.63, 0.57, -0.24], [0.608, 0.695, -0.2], 0.007, gap);
		strip([0.6, 0.15, 0.74], [0.6, 0.15, -0.5], 0.06, d);
		strip([0.632, 0.55, 0.75], [0.628, 0.565, -0.1], 0.006, '#c4ff4a');   // the crease catches the light

		for (const s of [-1, 1]) {

			for (const [z, x, r] of [[1.05, 0.632, 0.29], [-0.82, 0.652, 0.312]]) {

				add(new THREE.CylinderGeometry(r, r, 0.05, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * x, 0.265, z);
				paint(add(new THREE.TorusGeometry(r + 0.014, z < 0 ? 0.034 : 0.02, 5, 18, PI).rotateY(PI / 2), b, s * (x + (z < 0 ? 0.012 : 0.008)), 0.265, z));

			}
			// Two eyes each, a ring of light around them. The inner ones only look like lamps, they let the engine breathe
			for (const [x, on] of [[0.425, true], [0.305, false]]) { shiny(round(0.056, 0.02, s * x, 0.455, 1.51, '#2c2f37')); round(0.034, 0.024, s * x, 0.455, 1.512, on ? '#dfeaff' : '#08080a', body, on); add(new THREE.TorusGeometry(0.046, 0.008, 5, 18), '#ffffff', s * x, 0.455, 1.521, body, true); }
			box(0.02, 0.024, 0.1, s * 0.608, 0.36, 1.43, '#ff7a1a'); box(0.02, 0.024, 0.1, s * 0.622, 0.4, -1.36, red);
			imp(k, 0.085, s * 0.648, 0.5, 0.66, s * PI / 2, d);
			// Mirrors, door handles
			box(0.08, 0.02, 0.035, s * 0.62, 0.7, 0.37, d); const mirror = paint(add(new THREE.SphereGeometry(0.06, 10, 7), b, s * 0.7, 0.735, 0.37)); mirror.scale.set(1.2, 0.72, 0.8); box(0.105, 0.052, 0.012, s * 0.7, 0.735, 0.326, '#9fc4e8');
			paint(box(0.02, 0.022, 0.09, s * 0.624, 0.61, -0.13, b));
			// Yellow guards along the edge of the splitter and round its corners. Everybody forgets to take them off, so they stay
			stay(gloss(flat([[0.29, 1.612], [0.43, 1.606], [0.545, 1.562], [0.612, 1.475], [0.625, 1.4], [0.6, 1.4], [0.585, 1.465], [0.525, 1.54], [0.42, 1.578], [0.29, 1.584]].map(([x, z]) => [x * s, z]), 0.108, 0.034, guard), '#fff6c0', 40));
			// Tail lights: two in a red frame each, side by side
			for (const x of [0.4, 0.23]) { shiny(box(0.165, 0.078, 0.02, s * x, 0.606, -1.436, red)); lamp(0.12, 0.034, s * x, 0.606, -1.44); body.children.at(-1).scale.set(0.5, 0.42, 1); }   // the glow stays inside the opening
			box(0.13, 0.018, 0.02, s * 0.36, 0.335, -1.512, red);
			// Square pipes
			shiny(box(0.17, 0.062, 0.14, s * 0.37, 0.205, -1.47, '#8a8f9b')); box(0.145, 0.042, 0.144, s * 0.37, 0.205, -1.472, '#050507');

		}

		// The face: mesh in slit and mouth, splitter
		bundle([...[0, 1, 2, 3].map((i) => brick(0.44, 0.004, 0.006, 0, 0.42 + i * 0.024, 1.505)), ...Array.from({ length: 13 }, (_, i) => brick(0.004, 0.095, 0.006, (i - 6) * 0.036, 0.456, 1.505))], mesh);
		bundle([...[0, 1, 2].map((i) => brick(0.56, 0.004, 0.006, 0, 0.205 + i * 0.022, 1.525)), ...Array.from({ length: 13 }, (_, i) => brick(0.004, 0.07, 0.006, (i - 6) * 0.043, 0.228, 1.525))], mesh);
		const drop = add(new THREE.SphereGeometry(0.02, 8, 6), b, 0.17, 0.452, 1.514); drop.scale.set(1, 1.1, 0.4); const tip = add(new THREE.ConeGeometry(0.017, 0.03, 8), b, 0.17, 0.476, 1.514); tip.scale.z = 0.4;
		stay(flat([[-0.29, 1.6], [0.29, 1.6], [0.42, 1.594], [0.535, 1.552], [0.6, 1.47], [0.612, 1.3], [-0.612, 1.3], [-0.6, 1.47], [-0.535, 1.552], [-0.42, 1.594]], 0.112, 0.024, d));
		slab(0.98, [[1.565, 0.13], [1.57, 0.17], [1.45, 0.17], [1.45, 0.13]], d);
		// Roof: a glass panel, a fin for the radio
		shiny(box(0.36, 0.014, 0.25, 0, 0.945, 0.05, '#14171c')).rotation.x = 0.046;
		const fin = paint(slab(0.02, [[-0.36, 0.935], [-0.48, 0.99], [-0.5, 0.93]], b)); fin.scale.x = 1.2;
		// Fuel cap, only on the left
		const cap = add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14).rotateZ(PI / 2), d, 0.655, 0.665, -0.88); cap.rotation.z = 0.2; shiny(add(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 12).rotateZ(PI / 2), silver, 0, 0, 0, cap));
		// Spoiler: black, bent down at its ends
		stay(slab(0.98, [[-1.24, 0.77], [-1.26, 0.79], [-1.42, 0.82], [-1.53, 0.818], [-1.51, 0.79], [-1.45, 0.74]], matt)).position.z = 0.05;
		for (const s of [-1, 1]) { const e = stay(new THREE.Group()); e.position.set(s * 0.485, 0.8, 0.05); e.rotation.z = -s * 0.45; body.add(e); slab(0.13, [[-1.25, -0.04], [-1.27, -0.012], [-1.42, 0.02], [-1.53, 0.018], [-1.51, -0.01], [-1.44, -0.06]], matt, s * 0.06, e); }
		// The tail: number plate, skirt with a diffuser
		imp(k, 0.07, 0, 0.607, -1.434, PI, silver);
		box(0.3, 0.075, 0.01, 0, 0.42, -1.503, '#ffffff'); bundle([-0.1, -0.055, 0.01, 0.055, 0.1].map((x) => brick(0.026, 0.045, 0.006, x, 0.42, -1.509)), d);
		slab(1.1, [[-1.43, 0.17], [-1.515, 0.22], [-1.515, 0.318], [-1.4, 0.318]], d); bundle([-0.2, -0.07, 0.07, 0.2].map((x) => brick(0.012, 0.06, 0.1, x, 0.19, -1.47)), mesh);
		for (const x of [-0.24, 0.1]) { const m = box(0.34, 0.01, 0.012, x + 0.08, 0.742, 0.585, d); m.rotation.set(0, 0.1, 0.02); }   // wipers
		box(1.04, 0.07, 2.7, 0, 0.17, 0, d);

		axle(1.05, 0.57, 0.264, 0.19, d, d, true);
		axle(-0.82, 0.572, 0.284, 0.27, d, d);
		// Dark wheels: five double spokes, in front of large discs with green calipers
		for (const { w: tyre, front } of wheels) {

			const h = tyre.geometry.parameters.height, m = front ? 0.94 : 0.92, parts = [];
			tyre.children[0].scale.set(1.02, 0.25, 0.25);
			add(new THREE.CylinderGeometry(0.19, 0.19, h + 0.004, 18).rotateZ(PI / 2), '#4a4d57', 0, 0, 0, tyre);
			shiny(add(new THREE.TorusGeometry(0.19 * m, 0.012, 4, 20).rotateY(PI / 2).scale((h + 0.02) / 0.024, 1, 1), '#2c2e35', 0, 0, 0, tyre));
			for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const a = i / 5 * PI * 2 + e * 0.14; parts.push(brick(h + 0.02, 0.15, 0.024, 0, Math.cos(a) * 0.1, Math.sin(a) * 0.1, a + e * 0.12)); }
			shiny(bundle(parts, '#202127', tyre)); shiny(add(new THREE.CylinderGeometry(0.035, 0.035, h + 0.03, 10).rotateZ(PI / 2), b, 0, 0, 0, tyre));

		}
		sharpen(body, SHARK);
		jets(0.37, 0.205, -1.48, 0.8, '#7dff1a', '#fbffd0');

	},

	// After photos from the user: a family car for seven with the engine of a muscle car, in the grey of a warship
	dumango(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, gloss, strip, plate, bundle } = k, { b, sheen, d, matt, mesh, silver, red } = STEEL, { PI } = Math;
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 46), stay = (m) => { m.userData.stay = true; return m; };
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 16).rotateX(PI / 2), color, x, y, z, parent, basic);
		const flat = (points, y, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }).rotateX(PI / 2), color, 0, y + h, 0);
		const { ribs, skin } = dumangoSkin(k), mix = (p, q, t) => p.map((v, n) => v + (q[n] - v) * t), on = (color, lift, ...far) => decal(k, skin, color, lift, far.flat()), flank = (v) => 0.5 - Math.abs(v[0]);

		// Real openings: grille, eyes, mouth and corners in front, the band of light round the tail
		const grille = [[-0.27, 0.475], [0.27, 0.475], [0.365, 0.525], [0.37, 0.64], [-0.37, 0.64], [-0.365, 0.525]], eye = [[0.392, 0.53], [0.55, 0.52], [0.558, 0.612], [0.4, 0.64]], mouth = [[-0.35, 0.225], [0.35, 0.225], [0.415, 0.3], [0.375, 0.37], [-0.375, 0.37], [-0.415, 0.3]], corner = [[0.49, 0.28], [0.545, 0.3], [0.555, 0.42], [0.44, 0.42], [0.44, 0.395]];
		const bar = [[-0.235, 0.655], [0.235, 0.655], [0.235, 0.7], [-0.235, 0.7]], rear = [[0.235, 0.655], [0.33, 0.56], [0.575, 0.565], [0.575, 0.7], [0.235, 0.7]];
		const face = [grille, eye, mirrored(eye), mouth, corner, mirrored(corner)], tail = [bar, rear, mirrored(rear)];
		punch(skin, 1.58, face); punch(skin, -1.62, tail);
		for (const o of face) tub(k, o, 1.58, o === grille || o === mouth ? 1.52 : 1.545, d);
		for (const o of tail) tub(k, o, -1.62, -1.595, d);
		// Eyes and tail lights run on round the corners
		gloss(on('#23262e', 0.003, within([[1.6, 0.52], [1.6, 0.614], [1.5, 0.622], [1.44, 0.6], [1.5, 0.525]], 2, 1), flank), '#ffffff', 60);
		on('#0c0d11', 0.003, within([[-1.63, 0.555], [-1.63, 0.71], [-1.49, 0.71], [-1.52, 0.555]], 2, 1), flank);
		shiny(on(red, 0.006, within([[-1.63, 0.57], [-1.63, 0.632], [-1.525, 0.632], [-1.532, 0.57]], 2, 1), flank)); shiny(on(red, 0.006, within([[-1.63, 0.685], [-1.63, 0.702], [-1.5, 0.702], [-1.505, 0.685]], 2, 1), flank));

		// Windows: black frames and pillars, a broad one in body colour before the last window
		for (let i = 4; i < 8; i++) { strip(ribs[i][3], ribs[i + 1][3], 0.016, d); strip(ribs[i][4], ribs[i + 1][4], 0.014, d); }
		// The last one ends in a tip
		const tip = mix(ribs[8][3], ribs[9][3], 0.9), top = mix(ribs[8][4], ribs[9][4], 0.25);
		on('#15181f', 0.002, within([ribs[8][3], tip, top, ribs[8][4]].map(([, y, z]) => [z, y]), 2, 1), (v) => 0.45 - Math.abs(v[0]));
		for (const [p, q] of [[ribs[8][3], tip], [tip, top], [top, ribs[8][4]]]) strip(p, q, 0.014, d);
		strip(mix(ribs[5][3], ribs[6][3], 0.38), mix(ribs[5][4], ribs[6][4], 0.3), 0.055, d);
		const [low, high] = [mix(ribs[6][3], ribs[7][3], 0.86), mix(ribs[6][4], ribs[7][4], 0.52)]; strip(low, high, 0.07, b, 0.006); for (const o of [-0.036, 0.036]) strip([low[0], low[1], low[2] + o], [high[0], high[1], high[2] + o], 0.01, d, 0.007);
		// Doors, their handles, the crease low on them
		const gap = '#3c3f43', line = (...p) => p.slice(1).forEach((q, i) => strip(p[i], q, 0.007, gap));
		line([0.622, 0.22, 0.6], [0.627, 0.56, 0.62], [0.606, 0.79, 0.56]); line([0.62, 0.2, -0.06], [0.622, 0.59, -0.08], [0.603, 0.82, -0.09]); line([0.64, 0.5, -0.62], [0.633, 0.61, -0.72], [0.606, 0.84, -0.72]);
		strip([0.627, 0.34, 0.55], [0.628, 0.35, -0.5], 0.012, '#b4babf'); strip([0.616, 0.19, 0.62], [0.616, 0.19, -0.52], 0.06, b, 0.02);

		const light = (w, h, x, y, z, a, c) => { lamp(w, h, x, y, z); body.children.at(-1).scale.set(a, c, 1); const frame = body.children.at(-4); frame.material.color.set(d); frame.scale.y = (h + 0.012) / (h + 0.07); };

		for (const s of [-1, 1]) {

			for (const [z, x] of [[1.02, 0.628], [-0.91, 0.624]]) {

				add(new THREE.CylinderGeometry(0.314, 0.314, 0.05, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * x, 0.285, z);
				paint(add(new THREE.TorusGeometry(0.328, 0.024, 5, 18, PI).rotateY(PI / 2), b, s * (x + 0.012), 0.285, z));

			}
			// Two eyes behind each glass, a brow of light round them
			for (const [x, r, color] of [[0.51, 0.03, '#cfdcf2'], [0.437, 0.032, '#f7f3e2']]) { shiny(round(r + 0.01, 0.012, s * x, 0.578, 1.552, '#3a3e48')); round(r, 0.016, s * x, 0.578, 1.553, color, body, true); }
			bundle([brick(0.15, 0.009, 0.008, s * 0.473, 0.532, 1.564, 0, 0, -s * 0.06), brick(0.009, 0.075, 0.008, s * 0.549, 0.565, 1.564)], '#ffffff', undefined, true);
			bundle([0, 1, 2, 3].map((i) => brick(0.06 + i * 0.016, 0.006, 0.006, s * (0.52 - i * 0.008), 0.31 + i * 0.027, 1.555)), mesh);
			box(0.012, 0.075, 0.03, s * 0.632, 0.44, 1.41, '#ff5a1a').rotation.x = 0.3;   // side marker
			// Black mirrors, handles in body colour, roof rails
			box(0.09, 0.024, 0.045, s * 0.625, 0.845, 0.46, d); const mirror = shiny(box(0.12, 0.1, 0.09, s * 0.705, 0.885, 0.46, d)); mirror.rotation.y = s * 0.12; box(0.1, 0.078, 0.008, s * 0.705, 0.885, 0.412, '#9fc4e8');
			for (const z of [0.1, -0.56]) paint(box(0.026, 0.026, 0.12, s * 0.626, 0.715, z, b));
			bundle(tube(0.012, ...[[0.12, 1.112], [0.04, 1.145], [-0.36, 1.172], [-0.85, 1.166], [-1.16, 1.14], [-1.22, 1.11]].map(([z, y]) => [s * 0.43, y, z])), d);
			// Tail lights: red bars below, white above, a red line all round
			for (const x of [0.5, 0.395]) light(0.085, 0.02, s * x, 0.592, -1.597, 0.45, 0.4);
			shiny(bundle([...[0, 1].map((i) => brick(0.19 - i * 0.02, 0.022, 0.012, s * (0.462 + i * 0.01), 0.584 + i * 0.03, -1.612)), brick(0.1, 0.012, 0.012, s * 0.293, 0.612, -1.614, 0, 0, s * -0.78), brick(0.24, 0.012, 0.012, s * 0.45, 0.568, -1.614)], red));
			box(0.2, 0.03, 0.01, s * 0.45, 0.655, -1.61, '#e6eaf2');
			// Pipes, wide and round
			shiny(round(0.055, 0.1, s * 0.41, 0.235, -1.62, silver)); round(0.045, 0.104, s * 0.41, 0.235, -1.622, '#050507');

		}
		shiny(bundle([brick(1.14, 0.013, 0.012, 0, 0.691, -1.614), brick(0.47, 0.011, 0.012, 0, 0.662, -1.614)], red));

		// The face: honeycombs in grille and mouth, a dip in the lower edge, the fruit, a lip below it all
		const comb = (w, y0, y1, z, inside) => { const parts = []; for (let r = 0, y = y0; y <= y1; r++, y += 0.024) for (let x = -w; x <= w; x += 0.056) { const px = x + (r % 2) * 0.028; if (inside(px, y)) parts.push(brick(0.03, 0.005, 0.006, px, y, z), brick(0.02, 0.005, 0.006, px + 0.024, y + 0.012, z, 0, 0, r % 2 ? 0.9 : 0.9), brick(0.02, 0.005, 0.006, px - 0.024, y + 0.012, z, 0, 0, -0.9)); } bundle(parts, '#4a4d57'); };
		comb(0.34, 0.49, 0.625, 1.53, (x, y) => Math.abs(x) < 0.27 + Math.min(0.06, (y - 0.475) * 1.6)); comb(0.36, 0.235, 0.3, 1.53, (x) => Math.abs(x) < 0.34);
		paint(plate([[-0.22, 0.47], [0.22, 0.47], [0.16, 0.505], [-0.16, 0.505]], 1.572, b)); plate([[-0.4, 0.315], [0.4, 0.315], [0.37, 0.372], [-0.37, 0.372]], 1.555, matt); box(0.11, 0.055, 0.02, 0, 0.268, 1.54, matt);
		mango(k, 0.075, 0.2, 0.57, 1.548);
		const lip = [[0, 1.612], [0.3, 1.6], [0.47, 1.545], [0.58, 1.44], [0.635, 1.33], [0.6, 1.3], [0, 1.4]];
		paint(stay(flat([...lip, ...lip.slice(1, -1).reverse().map(([x, z]) => [-x, z])], 0.158, 0.028, b)));
		for (const s of [-1, 1]) { const e = paint(stay(slab(0.016, [[1.34, 0.16], [1.47, 0.16], [1.44, 0.215], [1.35, 0.225]], b, s * 0.6))); e.rotation.y = 0; }

		// The tail: spoiler over the window, wiper, number plate, handle, black step, skirt between the pipes
		paint(slab(0.86, [[-1.32, 1.1], [-1.36, 1.125], [-1.54, 1.104], [-1.545, 1.09], [-1.4, 1.075]], b)); slab(0.84, [[-1.36, 1.08], [-1.535, 1.09], [-1.52, 1.072], [-1.42, 1.055]], d);
		for (const s of [-1, 1]) slab(0.03, [[-1.34, 1.07], [-1.38, 1.1], [-1.535, 1.092], [-1.47, 1.0], [-1.42, 1.0]], d, s * 0.435);
		light(0.22, 0.012, 0, 1.092, -1.535, 0.6, 0.3);
		const wiper = box(0.014, 0.17, 0.012, 0.03, 0.945, -1.502, d); wiper.rotation.set(0.47, 0, -0.1);
		box(0.24, 0.09, 0.01, 0, 0.585, -1.622, '#ffffff'); bundle([-0.085, -0.045, 0.01, 0.048, 0.086].map((x) => brick(0.024, 0.048, 0.006, x, 0.585, -1.629)), d); shiny(box(0.13, 0.04, 0.014, 0, 0.475, -1.622, '#6a6e72'));
		box(0.84, 0.018, 0.05, 0, 0.415, -1.618, matt); mango(k, 0.115, -0.41, 0.475, -1.628, PI);   // a sticker, the user's wish
		slab(1.08, [[-1.5, 0.17], [-1.63, 0.19], [-1.645, 0.3], [-1.5, 0.31]], matt); paint(slab(1.12, [[-1.52, 0.31], [-1.652, 0.302], [-1.655, 0.322], [-1.52, 0.33]], b)); box(0.42, 0.075, 0.03, 0, 0.235, -1.645, d);
		paint(slab(0.02, [[-1.16, 1.13], [-1.27, 1.2], [-1.29, 1.12]], b)).scale.x = 1.2;
		on(gap, 0.002, within([[-1.06, 0.68], [-1.06, 0.79], [-1.18, 0.79], [-1.18, 0.68]], 2, 1), (v) => 0.5 - v[0]); paint(on(b, 0.004, within([[-1.067, 0.687], [-1.067, 0.783], [-1.173, 0.783], [-1.173, 0.687]], 2, 1), (v) => 0.5 - v[0]));   // fuel cap, only on the left
		for (const x of [-0.26, 0.1]) { const m = box(0.36, 0.01, 0.012, x + 0.08, 0.872, 0.712, d); m.rotation.set(0, 0.08, 0.01); }   // wipers
		box(1.06, 0.09, 2.8, 0, 0.2, 0, d);

		axle(1.02, 0.555, 0.285, 0.2, d, d, true);
		axle(-0.91, 0.555, 0.285, 0.2, d, d);
		// Black wheels: five spokes that fork, in front of big discs
		for (const { w: tyre } of wheels) {

			const h = tyre.geometry.parameters.height, parts = [];
			tyre.children[0].scale.set(1.02, 0.25, 0.25);
			add(new THREE.CylinderGeometry(0.2, 0.2, h + 0.004, 18).rotateZ(PI / 2), '#565a64', 0, 0, 0, tyre);
			shiny(add(new THREE.TorusGeometry(0.196, 0.013, 4, 22).rotateY(PI / 2).scale((h + 0.02) / 0.026, 1, 1), '#1b1c21', 0, 0, 0, tyre));
			for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const a = i / 5 * PI * 2; parts.push(brick(h + 0.02, 0.1, 0.022, 0, Math.cos(a + e * 0.06) * 0.06, Math.sin(a + e * 0.06) * 0.06, a), brick(h + 0.022, 0.115, 0.02, 0, Math.cos(a + e * 0.17) * 0.145, Math.sin(a + e * 0.17) * 0.145, a + e * 0.42)); }
			shiny(bundle(parts, '#1b1c21', tyre)); shiny(add(new THREE.CylinderGeometry(0.034, 0.034, h + 0.03, 10).rotateZ(PI / 2), '#2b2d34', 0, 0, 0, tyre)); add(new THREE.CylinderGeometry(0.014, 0.014, h + 0.034, 8).rotateZ(PI / 2), silver, 0, 0, 0, tyre);

		}
		sharpen(body, HULK);
		jets(0.41, 0.235, -1.66, 0.85, '#ff9a1a', '#fff0a0');

	},

	// After photos from the user of the first hot hatchback, of 1979, in matt olive: round eyes in a grille with a red line, black arches, stripes above the sill
	matcha(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, gloss, strip, plate, bundle } = k, { b, d, matt, silver, red, long, low } = TEA, { PI } = Math, nose = 1.16 * (long - 1), front = 0.72 * long, rear = -0.78 * long, wheel = 0.222;
		const push = (dz, build) => { const n = body.children.length; build(); for (const m of body.children.slice(n)) m.position.z += dz; };   // nose and tail are built where they were before the car got longer
		const shiny = (m) => gloss(m, '#ffffff', 50), dull = (m) => gloss(m, '#33343a', 8), amber = '#ff9416';
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 18).rotateX(PI / 2), color, x, y, z, parent, basic);
		const { ribs, skin, frame } = teaSkin(k), on = (color, lift, ...far) => decal(k, skin, color, lift, far.flat()), flank = (v) => 0.42 - Math.abs(v[0]);

		const bumper = (z, way) => {

			dull(box(1.1, 0.066, 0.055, 0, 0.392, z, matt)); box(1.06, 0.01, 0.058, 0, 0.392, z + way * 0.002, '#3a3b40');
			for (const s of [-1, 1]) dull(box(0.045, 0.078, 0.19, s * 0.568, 0.392, z - way * 0.066, matt));

		};
		const number = (y, z) => { const s = Math.sign(z); box(0.32, 0.075, 0.012, 0, y, z, '#f7f5ef'); box(0.026, 0.075, 0.014, s * 0.147, y, z, '#2b62d9'); for (const x of [-0.1, -0.06, 0.005, 0.045, 0.085]) box(0.026, 0.044, 0.016, x * s, y, z, d); };

		// Side windows with black frames, the pillar between them and the broad one behind in olive
		const at = ([z, y]) => [0.55 - Math.max(0, y - 0.725) * 0.365, y, z * long], glass = (shape, color) => { const points = shape.map(([z, y]) => [z * long, y]); shiny(on(color, 0.003, within(points, 2, 1), flank)); shape.forEach((p, i) => strip(at(shape[i]), at(shape[(i + 1) % shape.length]), 0.016, d)); };
		glass([[0.27, 0.735], [-0.005, 0.95], [-0.29, 0.965], [-0.29, 0.735]], '#2c3337'); glass([[-0.35, 0.738], [-0.35, 0.967], [-0.65, 0.955], [-0.775, 0.8], [-0.765, 0.74]], '#1c2124');
		strip(at([0.13, 0.74]), at([0.1, 0.865]), 0.012, d);
		strip(ribs[4][5], ribs[5][5], 0.018, d); for (const i of [5, 6]) strip(ribs[i][4], ribs[i + 1][4], 0.012, '#4a5029');   // round the windscreen, gutters
		// Hatch: the glass in its black frame
		shiny(decal(k, frame, '#3a474f', 0.004, within([[0, 0.748], [0.375, 0.748], [0.335, 0.975], [0, 0.975]], 0, 1)));
		// Trim all along, stripes above the sill, doors
		strip([0.563, 0.577, 1.17], [0.566, 0.592, -1.18], 0.014, d);
		for (const [y, x, t] of [[0.352, 0.556, 0.036], [0.314, 0.547, 0.009], [0.262, 0.535, 0.009]]) strip([x, y, 0.51], [x, y, -0.57], t, d, 0.003 - t / 2 + 0.004);
		const gap = '#3b4021', line = (...p) => { const q = p.map(([x, y, z]) => [x, y, z * long]); q.slice(1).forEach((o, i) => strip(q[i], o, 0.007, gap, 0.001)); };
		line([0.533, 0.25, 0.33], [0.56, 0.37, 0.33], [0.569, 0.555, 0.33], [0.55, 0.72, 0.31]); line([0.533, 0.25, -0.32], [0.56, 0.37, -0.32], [0.569, 0.56, -0.32], [0.55, 0.725, -0.32]);
		for (const s of [-1, 1]) {

			for (const z of [front, rear]) {

				add(new THREE.CylinderGeometry(0.256, 0.256, 0.05, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * 0.55, wheel + low, z);
				dull(add(new THREE.TorusGeometry(0.264, 0.025, 5, 18, PI).rotateY(PI / 2), matt, s * 0.566, wheel + low, z));   // black arches

			}
			dull(box(0.018, 0.026, 0.11, s * 0.566, 0.665, -0.27, d));   // handles
			dull(box(0.07, 0.02, 0.03, s * 0.56, 0.76, 0.29, d)); dull(box(0.115, 0.085, 0.05, s * 0.635, 0.795, 0.29, d)); box(0.098, 0.068, 0.006, s * 0.635, 0.795, 0.262, '#9fc4e8');
			const wiper = box(0.28, 0.011, 0.012, s * 0.18 + 0.05, 0.832, 0.386, d); wiper.rotation.set(-0.3, 0, -0.08);

		}
		horns(k, skin, (u, v) => [-u * 0.165, 0.388 + v * 0.165], [2, 1], flank); teaHorns(k, skin);   // small on the doors, between trim and stripes, big on the bonnet (the user's wishes)
		underglow(k, '#8dff3a', 1.1, 2.6, 0.215);   // not allowed on German roads, the user's wish for exactly that reason

		push(nose, () => {

			// Round eyes in the grille, two fog lamps hanging below the bumper
			for (const s of [-1, 1]) {

				shiny(round(0.083, 0.03, s * 0.405, 0.55, 1.166, d)); shiny(round(0.075, 0.034, s * 0.405, 0.55, 1.17, '#c9ced6')); round(0.068, 0.036, s * 0.405, 0.55, 1.172, '#fff8dc', body, true); bundle([-2, -1, 0, 1, 2].map((i) => brick(0.004, 0.11 - Math.abs(i) * 0.016, 0.004, s * 0.405 + i * 0.022, 0.55, 1.191)), '#d9cfa8');
				dull(box(0.15, 0.078, 0.05, s * 0.33, 0.295, 1.185, d)); box(0.128, 0.058, 0.012, s * 0.33, 0.295, 1.212, '#fff3c4', body, true); box(0.02, 0.03, 0.02, s * 0.33, 0.345, 1.185, silver);
				box(0.11, 0.032, 0.012, s * 0.43, 0.392, 1.232, amber);

			}
			// Grille with slats and a red line round it, a cup in the middle, G, T and a leaf
			const band = (g, z, color) => plate([[-0.505 - g, 0.472 - g], [0.505 + g, 0.472 - g], [0.505 + g, 0.628 + g], [-0.505 - g, 0.628 + g]], z, color, 0.01);
			band(0.011, 1.153, red); band(0, 1.156, d); bundle(Array.from({ length: 9 }, (_, i) => brick(0.64, 0.005, 0.006, 0, 0.485 + i * 0.0165, 1.169)), '#3d3e43');
			round(0.036, 0.008, 0, 0.55, 1.172, matt); teacup(k, 0.05, -0.003, 0.545, 1.18); initials(k, 0.046, 0.21, 0.55, 1.174, 1, silver);
			bumper(1.2, 1); dull(slab(0.94, [[1.0, 0.25], [1.15, 0.26], [1.21, 0.165], [1.185, 0.155], [1.0, 0.2]], matt)); number(0.3, 1.205);

		});
		push(-nose, () => {

			// Tail lights: amber outside, red, white inside
			for (const s of [-1, 1]) { lamp(0.095, 0.085, s * 0.4, 0.515, -1.158); body.children.at(-4).material.color.set(d); body.children.at(-1).scale.set(0.6, 0.42, 1); box(0.07, 0.085, 0.03, s * 0.488, 0.515, -1.158, amber); box(0.05, 0.085, 0.03, s * 0.322, 0.515, -1.158, '#eef0f2'); }
			// Trim, lock, letters, wiper on the glass, a single fog lamp and a thin pipe
			bumper(-1.19, -1); number(0.51, -1.163);
			box(1.0, 0.012, 0.014, 0, 0.6, -1.157, d); shiny(round(0.014, 0.02, 0, 0.625, -1.153, silver)); initials(k, 0.034, -0.36, 0.63, -1.156, -1, silver);
			dull(box(0.1, 0.055, 0.04, 0.24, 0.3, -1.17, d)); shiny(box(0.09, 0.045, 0.012, 0.24, 0.3, -1.194, '#c01828'));
			shiny(round(0.024, 0.14, 0.32, 0.235, -1.15, '#9ba0a8')); round(0.018, 0.142, 0.32, 0.235, -1.152, '#08080a');

		});
		const wiper = box(0.012, 0.21, 0.012, 0.1, 0.83, -1.113, d); wiper.rotation.set(0.72, 0, 0.35);
		// The bonnet: two faint edges, a row of slots before the windscreen
		for (const s of [-1, 1]) box(0.008, 0.008, 0.74, s * 0.34, 0.717, 0.851, '#535a2f').rotation.x = 0.085;
		bundle(Array.from({ length: 16 }, (_, i) => brick(0.014, 0.004, 0.022, (i - 7.5) * 0.026, 0.777, 0.498, 0.14)), d);
		box(0.96, 0.08, 2.3, 0, 0.255, 0, d);
		sharpen(body, BOX);
		jets(0.32, 0.235, -1.39, 0.8, '#7fd63a', '#f4ffc0');
		for (const m of body.children) m.position.y -= low;

		axle(front, 0.5, wheel, 0.165, d, d, true);
		axle(rear, 0.5, wheel, 0.165, d, d);
		// Silver steel rims: a deep ring, eight slots, a black cap
		for (const { w: tyre } of wheels) {

			tyre.children[0].visible = false;
			const h = tyre.geometry.parameters.height, disc = (r, l, color, r1 = r) => add(new THREE.CylinderGeometry(r, r1, l, 18).rotateZ(PI / 2), color, 0, 0, 0, tyre);
			shiny(disc(0.15, h + 0.006, silver)); disc(0.135, h + 0.01, '#8b9098'); shiny(disc(0.114, h + 0.022, silver));
			bundle(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2; return brick(h + 0.026, 0.032, 0.03, 0, Math.cos(a) * 0.094, Math.sin(a) * 0.094, a); }), '#2a2b30', tyre);
			disc(0.062, h + 0.026, '#9da2aa'); disc(0.034, h + 0.05, d);

		}

	},

	// After photos from the user of an American with its engine in the middle, in deep violet with two red stripes over each hip
	traube(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, gloss, strip, plate, bundle } = k, { b, sheen, d, carbon, mesh, silver, red } = VINE, { PI } = Math;
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 60), weave = (m) => gloss(m, '#9aa0b4', 30), stay = (m) => { m.userData.stay = true; return m; };
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 14).rotateX(PI / 2), color, x, y, z, parent, basic);
		const flat = (points, y, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }).rotateX(PI / 2), color, 0, y + h, 0);
		const { ribs, skin } = vineSkin(k), on = (color, lift, ...far) => decal(k, skin, color, lift, far.flat());

		// Real openings: mouth and two grilles in front, lamps, grilles and the place for the plate at the back
		const grille = [[0.305, 0.195], [0.53, 0.195], [0.545, 0.385], [0.29, 0.345]], mouth = [[-0.235, 0.185], [0.235, 0.185], [0.255, 0.365], [-0.255, 0.365]];
		const lights = [[0.29, 0.5], [0.585, 0.53], [0.575, 0.625], [0.315, 0.61]], vents = [[0.33, 0.32], [0.59, 0.345], [0.59, 0.43], [0.3, 0.41]], frame = [[-0.17, 0.34], [0.17, 0.34], [0.225, 0.52], [-0.225, 0.52]];
		punch(skin, 1.4, [mouth, grille, mirrored(grille)]); punch(skin, -1.42, [frame, lights, mirrored(lights), vents, mirrored(vents)]);
		for (const o of [mouth, grille, mirrored(grille)]) tub(k, o, 1.4, 1.35, d);
		for (const o of [lights, mirrored(lights)]) tub(k, o, -1.42, -1.355, d);
		for (const o of [vents, mirrored(vents)]) tub(k, o, -1.42, -1.38, d);
		tub(k, frame, -1.42, -1.395, '#2a0a66');

		// Two red stripes over each hip, up from the wheel and across to the engine
		const lean = (v) => v[2] + 0.88 * (v[1] - 0.53);
		for (const [from, to] of [[-1.0, -0.9], [-1.13, -1.03]]) gloss(on(red, 0.004, (v) => from - lean(v), (v) => lean(v) - to, (v) => 0.33 - Math.abs(v[0]), (v) => 0.55 - v[1], (v) => v[2] + 0.7), '#ffd0d0', 40);
		// The intake behind the door and the blade in front of it
		const flank = (v) => 0.55 - Math.abs(v[0]);
		on('#050508', 0.003, within([[-0.08, 0.565], [-0.44, 0.47], [-0.31, 0.21], [-0.17, 0.3]], 2, 1), flank);
		for (const blade of [[[0.06, 0.605], [-0.4, 0.525], [-0.42, 0.468]], [[-0.36, 0.532], [-0.64, 0.55], [-0.66, 0.54], [-0.42, 0.462]], [[-0.4, 0.49], [-0.44, 0.47], [-0.29, 0.2], [-0.26, 0.2]]]) weave(on(carbon, 0.014, within(blade, 2, 1), flank));
		on(red, 0.003, within([[-0.47, 0.38], [-0.485, 0.355], [-0.585, 0.355], [-0.57, 0.38]], 2, 1), flank);
		// Headlights under dark glass, drawn out to a point near the badge, a line of light along their outer edge
		gloss(on('#3b3f4d', 0.003, within([[0.24, 1.378], [0.47, 1.3], [0.59, 1.16], [0.6, 0.97], [0.53, 0.94], [0.43, 1.12]], 0, 2), (v) => 0.42 - v[1]), '#ffffff', 60);
		on('#f6f9ff', 0.006, within([[0.245, 1.38], [0.475, 1.302], [0.595, 1.162], [0.56, 1.15], [0.45, 1.27]], 0, 2), (v) => 0.42 - v[1]).material = new THREE.MeshBasicMaterial({ color: '#f6f9ff' });
		// Slats beside the rear window, flush with the skin (the user's wish)
		for (let i = 0; i < 4; i++) { const z = -0.5 - i * 0.075, w = i * 0.014; on(d, 0.002, within([[0.36, z], [0.44 + w, z - 0.03], [0.446 + w, z - 0.074], [0.36, z - 0.044]], 0, 2), (v) => 0.7 - v[1]); }
		weave(on(carbon, 0.004, within([[0, -0.02], [0.33, -0.02], [0.325, -0.4], [0, -0.4]], 0, 2), (v) => 0.85 - v[1]));   // roof panel

		// Frames of the side windows, gaps of the doors, sills
		const tip = ribs[8][4], gap = '#1d0650';
		for (const [p, q] of [[ribs[5][3], ribs[6][3]], [ribs[6][3], ribs[7][3]], [ribs[7][3], tip], [tip, ribs[7][4]], [ribs[7][4], ribs[6][4]], [ribs[6][4], ribs[5][4]]]) strip(p, q, 0.014, d);
		strip(ribs[7][3], ribs[7][4], 0.024, d);
		strip([0.612, 0.2, 0.52], [0.622, 0.5, 0.5], 0.007, gap); strip([0.622, 0.5, 0.5], [0.6, 0.655, 0.45], 0.007, gap); strip([0.606, 0.69, -0.15], [0.612, 0.58, -0.1], 0.007, gap);
		strip([0.605, 0.15, 0.55], [0.605, 0.15, -0.52], 0.05, carbon); strip([0.628, 0.135, 0.5], [0.632, 0.15, -0.48], 0.016, carbon, 0.01);

		for (const s of [-1, 1]) {

			for (const [z, x, r] of [[0.86, 0.632, 0.288], [-0.86, 0.654, 0.304]]) {

				add(new THREE.CylinderGeometry(r, r, 0.05, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * x, 0.265, z);
				paint(add(new THREE.TorusGeometry(r + 0.012, 0.02, 5, 18, PI).rotateY(PI / 2), b, s * (x + 0.01), 0.265, z));

			}
			// Eyes behind the glass, mesh and a blade in the grilles
			const eye = shiny(add(new THREE.SphereGeometry(0.03, 10, 6), '#eaf2ff', s * 0.52, 0.552, 1.15)); eye.scale.y = 0.6;
			bundle([...[0, 1, 2, 3, 4].map((i) => brick(0.22, 0.005, 0.006, s * 0.42, 0.215 + i * 0.03, 1.366)), ...[0, 1, 2, 3, 4, 5].map((i) => brick(0.005, 0.16, 0.006, s * (0.33 + i * 0.036), 0.275, 1.366))], mesh);
			paint(box(0.25, 0.012, 0.03, s * 0.42, 0.33, 1.385, b)).rotation.z = s * 0.14; shiny(box(0.05, 0.018, 0.02, s * 0.275, 0.357, 1.408, silver));
			// Mirrors on black feet
			box(0.09, 0.02, 0.04, s * 0.61, 0.705, 0.36, d); const mirror = paint(add(new THREE.SphereGeometry(0.06, 10, 7), b, s * 0.7, 0.74, 0.36)); mirror.scale.set(1.25, 0.66, 0.85); box(0.11, 0.05, 0.012, s * 0.7, 0.74, 0.315, '#9fc4e8');
			// Tail lights: two red arrows each, pointing to the middle, white above them
			for (const x of [0.505, 0.375]) {

				lamp(0.07, 0.022, s * x, 0.562, -1.372); body.children.at(-1).scale.set(0.36, 0.3, 1);
				shiny(bundle([brick(0.105, 0.016, 0.014, s * (x + 0.003), 0.538 + (x - 0.375) * 0.1, -1.384, 0, 0, s * 0.1), brick(0.06, 0.016, 0.014, s * (x - 0.052), 0.567, -1.384, 0, 0, s * -0.95)], red));
				box(0.075, 0.014, 0.01, s * (x + 0.005), 0.594, -1.375, '#e9edf6').rotation.z = s * 0.06;

			}
			bundle([0, 1, 2].map((i) => brick(0.25, 0.006, 0.006, s * 0.45, 0.35 + i * 0.024, -1.392, 0, 0, s * 0.06)), mesh);
			// Fins below, the ends of the black skirt
			weave(slab(0.016, [[-1.26, 0.12], [-1.43, 0.13], [-1.45, 0.25], [-1.3, 0.25]], carbon, s * 0.3)); weave(slab(0.02, [[-1.2, 0.13], [-1.4, 0.16], [-1.42, 0.27], [-1.24, 0.24]], carbon, s * 0.585));

		}

		// The face: a black panel in the mouth, between two ducts, splitter in three steps, badge
		weave(plate([[-0.15, 0.23], [0.15, 0.23], [0.2, 0.35], [-0.2, 0.35]], 1.368, carbon)); bundle([0, 1, 2].map((i) => brick(0.42, 0.005, 0.006, 0, 0.196 + i * 0.012, 1.368)), mesh);
		const lip = [[0, 1.462], [0.2, 1.45], [0.29, 1.4], [0.5, 1.345], [0.6, 1.25], [0.655, 1.1], [0.6, 1.08], [0, 1.2]];
		weave(stay(flat([...lip, ...lip.slice(1, -1).reverse().map(([x, z]) => [-x, z])], 0.112, 0.022, carbon)));
		for (const s of [-1, 1]) weave(stay(slab(0.014, [[1.08, 0.115], [1.24, 0.115], [1.2, 0.175], [1.09, 0.2]], carbon, s * 0.635)));
		grapes(k, 0.062, 0, 0.498, 1.36, [-0.95, 0]);

		// The tail: black skirt, four pipes in a frame of six corners, plate, third brake light, the split in the rear window
		weave(slab(1.17, [[-1.3, 0.13], [-1.41, 0.15], [-1.435, 0.2], [-1.435, 0.285], [-1.34, 0.3]], carbon));
		const six = (w, h) => [[-w, 0.212], [-w * 0.8, 0.212 - h], [w * 0.8, 0.212 - h], [w, 0.212], [w * 0.8, 0.212 + h], [-w * 0.8, 0.212 + h]];
		shiny(plate(six(0.235, 0.062), -1.45, silver)); plate(six(0.222, 0.053), -1.453, d);
		for (const x of [-0.132, -0.044, 0.044, 0.132]) { shiny(round(0.04, 0.03, x, 0.212, -1.455, silver)); round(0.033, 0.034, x, 0.212, -1.456, '#050507'); }
		box(0.27, 0.07, 0.01, 0, 0.425, -1.402, '#ffffff'); bundle([-0.09, -0.05, 0.01, 0.05, 0.09].map((x) => brick(0.024, 0.042, 0.006, x, 0.425, -1.408)), d);
		shiny(box(0.3, 0.012, 0.014, 0, 0.645, -1.422, '#8a1020')); grapes(k, 0.05, 0, 0.592, -1.4235, [0, PI]);
		weave(slab(0.05, [[-0.38, 0.905], [-0.62, 0.872], [-0.88, 0.815], [-0.86, 0.79], [-0.4, 0.88]], carbon));

		// The wing, on three feet
		const blade = [[-1.17, 0.815], [-1.19, 0.832], [-1.36, 0.852], [-1.42, 0.848], [-1.38, 0.832]];
		weave(stay(slab(0.86, blade, carbon)));
		for (const s of [-1, 1]) {

			const e = stay(new THREE.Group()); e.position.set(s * 0.425, 0.8, 0); e.rotation.z = s * 0.1; body.add(e);
			weave(slab(0.23, blade.map(([z, y]) => [z, y - 0.8]), carbon, s * 0.112, e));
			weave(stay(slab(0.018, [[-1.13, 0.83], [-1.18, 0.875], [-1.45, 0.905], [-1.47, 0.89], [-1.44, 0.8], [-1.3, 0.795]], carbon, s * 0.655)));
			box(0.004, 0.014, 0.12, s * 0.666, 0.86, -1.33, red).userData.stay = true;

		}
		for (const x of [-0.4, 0, 0.4]) weave(stay(slab(0.018, [[-1.1, 0.71], [-1.2, 0.83], [-1.32, 0.84], [-1.27, 0.69]], carbon, x)));
		for (const x of [-0.24, 0.1]) { const m = box(0.34, 0.01, 0.012, x + 0.08, 0.71, 0.545, d); m.rotation.set(0, 0.1, 0.02); }   // wipers
		box(1.04, 0.07, 2.5, 0, 0.165, 0, d);

		axle(0.86, 0.565, 0.26, 0.2, d, d, true);
		axle(-0.86, 0.568, 0.274, 0.25, d, d);
		// Black wheels with five polished forks and a silver rim, red calipers that stay where they are
		for (const { hub, w: tyre, front } of wheels) {

			const h = tyre.geometry.parameters.height, m = front ? 1 : 1.06, parts = [], out = Math.sign(hub.position.x);
			tyre.children[0].scale.set(1.02, 0.25, 0.25);
			add(new THREE.CylinderGeometry(0.2 * m, 0.2 * m, h + 0.004, 18).rotateZ(PI / 2), '#2b2d36', 0, 0, 0, tyre);
			shiny(add(new THREE.TorusGeometry(0.2 * m, 0.008, 4, 22).rotateY(PI / 2).scale((h + 0.02) / 0.016, 1, 1), silver, 0, 0, 0, tyre));
			shiny(box(0.012, 0.13, 0.055, out * (h / 2 + 0.002), 0.03, front ? -0.115 : 0.12, red, hub)).rotation.x = front ? -0.25 : 0.25;
			for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const a = i / 5 * PI * 2 + e * 0.13; parts.push(brick(h + 0.026, 0.17 * m, 0.022, 0, Math.cos(a) * 0.112 * m, Math.sin(a) * 0.112 * m, a + e * 0.16)); }
			shiny(bundle(parts, silver, tyre)); shiny(add(new THREE.CylinderGeometry(0.036, 0.036, h + 0.032, 10).rotateZ(PI / 2), d, 0, 0, 0, tyre)); add(new THREE.CylinderGeometry(0.016, 0.016, h + 0.036, 8).rotateZ(PI / 2), red, 0, 0, 0, tyre);

		}
		sharpen(body, RAY);
		jets(0.09, 0.212, -1.5, 0.75, '#b14bff', '#ffe0ff');

	},

	// After photos from the user: a supercar that is its own ancestor from Le Mans. Baby blue and orange, low, broad, engine in the middle.
	// No real names on it, the badge is a peppermint
	minze( k ) {

		const { box, add, slab, body, ball, axle, jets, lamp, wheels, gloss, strip, plate, bundle } = k, { b, sheen, o, w, d, line, mesh, silver } = MINT, { PI } = Math, light = '#f4faff', amber = '#ff9a2a', red = '#e0142c';
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), paint = ( m ) => gloss( m, sheen, 40 );
		const round = ( r, l, x, y, z, color, parent, basic ) => add( new THREE.CylinderGeometry( r, r, l, 16 ).rotateX( PI / 2 ), color, x, y, z, parent, basic );
		const ribs = mintSkin( k ), mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, n ) => v + ( ribs[ i + 1 ][ j ][ n ] - v ) * t );
		// Frames of the windows, gaps of the doors, skirts, the line above the orange nose
		for ( let i = 5; i < 7; i ++ ) strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.014, d );
		for ( let i = 5; i < 7; i ++ ) strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.014, d );
		// The side window ends in a pillar that leans back: a triangle of glass more, laid on the skin
		const sill = ribs[ 7 ][ 3 ], peak = mix( 7, 4, 0.4 ), pane = [ sill, ribs[ 7 ][ 4 ], peak ].map( ( [ x, y, z ] ) => [ x + 0.003, y + 0.001, z ] );
		gloss( add( new THREE.BufferGeometry().setFromPoints( [ 1, - 1 ].flatMap( ( s ) => pane.map( ( [ x, y, z ] ) => new THREE.Vector3( x * s, y, z ) ) ) ), '#26303d', 0, 0, 0 ), '#8fb0d8', 40 ).material.side = THREE.DoubleSide;
		strip( sill, peak, 0.024, d, - 0.002 ); strip( ribs[ 7 ][ 4 ], peak, 0.014, d ); strip( mix( 5, 3, 0.45 ), mix( 5, 4, 0.45 ), 0.012, d, 0 );
		strip( mix( 8, 5, 0 ), mix( 8, 5, 1 ), 0.03, d, 0 ); strip( mix( 8, 5, 0 ), [ 0, 0.912, - 0.42 ], 0.02, d, 0 );
		for ( let i = 0; i < 2; i ++ ) { strip( ribs[ i ][ 2 ], ribs[ i + 1 ][ 2 ], 0.009, line ); strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.012, d, 0 ); strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.012, d, 0 ); }
		strip( ribs[ 2 ][ 3 ], ribs[ 2 ][ 4 ], 0.012, d, 0 );
		strip( [ 0.617, 0.24, 0.44 ], [ 0.602, 0.665, 0.44 ], 0.007, '#4a90b2' ); strip( [ 0.617, 0.24, - 0.27 ], [ 0.604, 0.7, - 0.27 ], 0.007, '#4a90b2' ); strip( [ 0.617, 0.24, 0.44 ], [ 0.614, 0.24, 0.27 ], 0.007, '#4a90b2' ); strip( [ 0.612, 0.24, - 0.09 ], [ 0.618, 0.24, - 0.27 ], 0.007, '#4a90b2' );

		// Everything on the tail leans with it: placed as if it stood upright at z = - 1.365
		const lean = new THREE.Group(), tail = new THREE.Group(); lean.position.set( 0, 0.575, - 1.41 ); lean.rotation.x = - 0.427; tail.position.set( 0, - 0.575, 1.365 ); lean.add( tail ); body.add( lean );
		const under = ( from, to, color ) => { const [ p, q ] = [ ribs[ from ][ 0 ], ribs[ to ][ 0 ] ], at = ( [ x, y, z ], s ) => new THREE.Vector3( x * s, y, z ); add( new THREE.BufferGeometry().setFromPoints( [ at( p, 1 ), at( q, 1 ), at( q, - 1 ), at( p, 1 ), at( q, - 1 ), at( p, - 1 ) ] ), color, 0, 0, 0 ).material.side = THREE.DoubleSide; };
		under( 9, 10, d ); under( 10, 11, d ); under( 11, 12, b );

		for ( const s of [ - 1, 1 ] ) {

			// The six on the door
			six( k, 0.235, s * 0.621, 0.395, 0.09 ).rotation.y = s * PI / 2;
			for ( const [ z, x, r ] of [ [ 0.8, 0.642, 0.295 ], [ - 0.81, 0.66, 0.31 ] ] ) {

				add( new THREE.CylinderGeometry( r, r, 0.05, 16, 1, false, 0, PI ).rotateZ( PI / 2 ), d, s * x, 0.262, z );
				paint( add( new THREE.TorusGeometry( r + 0.01, 0.018, 4, 16, PI ).rotateY( PI / 2 ), b, s * ( x + 0.018 ), 0.262, z ) );

			}
			// Headlights: two eyes each under their slanted cover, a line of light along the inner edge
			for ( const [ x, y, z, r ] of [ [ 0.535, 0.499, 1.185, 0.036 ], [ 0.55, 0.553, 1.075, 0.03 ] ] ) { const eye = shiny( add( new THREE.SphereGeometry( r, 10, 6 ), light, s * x, y, z ) ); eye.scale.y = 0.6; }
			box( 0.012, 0.01, 0.17, s * 0.492, 0.54, 1.14, '#ffffff', undefined, true ).rotation.x = 0.45;
			box( 0.012, 0.026, 0.09, s * 0.648, 0.39, 1.08, amber );
			// Corner lights behind dark glass
			const pod = box( 0.13, 0.075, 0.03, s * 0.496, 0.318, 1.4, '#30343e' ); pod.rotation.y = s * 0.6; shiny( round( 0.034, 0.012, 0, 0, 0.018, silver, pod ) ); round( 0.024, 0.014, 0, 0, 0.02, light, pod );
			// Intake behind the door in its own pod, a slit at the shoulder, a scoop behind the window
			paint( box( 0.05, 0.21, 0.2, s * 0.622, 0.5, - 0.4, b ) ); box( 0.03, 0.17, 0.05, s * 0.638, 0.5, - 0.303, d ); box( 0.012, 0.16, 0.06, s * 0.645, 0.5, - 0.34, mesh );
			const gill = box( 0.03, 0.05, 0.15, s * 0.525, 0.795, - 0.5, d ); gill.rotation.set( 0.18, s * - 0.1, s * 0.7 );
			box( 0.012, 0.02, 0.09, s * 0.615, 0.625, - 0.2, silver );
			// Mirrors on the doors
			box( 0.09, 0.02, 0.04, s * 0.6, 0.72, 0.3, d ); const mirror = paint( add( new THREE.SphereGeometry( 0.06, 10, 7 ), b, s * 0.69, 0.75, 0.3 ) ); mirror.scale.set( 1.25, 0.72, 0.85 ); const pane = box( 0.11, 0.055, 0.012, s * 0.69, 0.75, 0.258, '#9fc4e8' ); pane.rotation.y = 0;
			// Round rear lights with a white heart, a slot beside each
			round( 0.088, 0.03, s * 0.455, 0.575, - 1.368, d, tail ); lamp( 0.14, 0.14, s * 0.455, 0.575, - 1.384, tail, true ); shiny( add( new THREE.TorusGeometry( 0.066, 0.02, 5, 18 ), '#d8142c', s * 0.455, 0.575, - 1.408, tail ) ); shiny( round( 0.02, 0.012, s * 0.455, 0.575, - 1.412, '#ffe3e3', tail ) );
			box( 0.05, 0.13, 0.03, s * 0.33, 0.575, - 1.362, d, tail );
			// Fins of the diffuser, reflectors
			for ( const x of [ 0.27, 0.36, 0.45 ] ) box( 0.014, 0.07, 0.24, s * x, 0.265, - 1.24, d ).rotation.x = 0.825;
			box( 0.07, 0.025, 0.02, s * 0.42, 0.43, - 1.41, s > 0 ? '#c8102a' : w, tail ); box( 0.012, 0.03, 0.07, s * 0.655, 0.46, - 1.2, red );

		}

		// The face: a wide mouth with ribs, splitter, badge
		const lip = ribs[ 0 ].map( ( [ x, y ] ) => [ x, y ] ); gloss( plate( [ ...lip, ...lip.slice( 0, 6 ).reverse().map( ( [ x, y ] ) => [ - x, y ] ) ], 1.44, o ), '#ffe0b0', 40 );
		gloss( slab( 0.74, [ [ 1.45, 0.33 ], [ 1.45, 0.285 ], [ 1.36, 0.17 ], [ 1.1, 0.17 ], [ 1.1, 0.33 ] ], o ), '#ffe0b0', 40 ); gloss( slab( 1.04, [ [ 1.37, 0.24 ], [ 1.36, 0.17 ], [ 1.1, 0.17 ], [ 1.1, 0.24 ] ], o ), '#ffe0b0', 40 );
		slab( 0.6, [ [ 1.45, 0.275 ], [ 1.382, 0.188 ], [ 1.3, 0.2 ], [ 1.3, 0.275 ] ], d );
		bundle( [ ...[ 0, 1, 2 ].map( ( i ) => brick( 0.57, 0.008, 0.012, 0, 0.208 + i * 0.024, 1.398 + i * 0.0188 ) ), ...[ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.012, 0.11, 0.012, i * 0.105, 0.232, 1.417, 0.66 ) ) ], mesh );
		gloss( box( 0.7, 0.024, 0.05, 0, 0.18, 1.358, o ), '#ffe0b0', 40 );
		const mint = ( y, z, a ) => {

			const g = round( 0.036, 0.012, 0, y, z, w ); g.rotation.x = - a;
			bundle( [ 0, 1, 2, 3, 4 ].map( ( i ) => brick( 0.011, 0.026, 0.006, Math.sin( i * 1.257 ) * 0.019, Math.cos( i * 1.257 ) * 0.019, 0, 0, 0, - i * 1.257 - 0.5 ) ), '#e8313f', g ).position.z = z > 0 ? 0.007 : - 0.007;

		};
		mint( 0.458, 1.3, 1.18 );

		// The deck: slats in the stripe, the engine breathing beside it, a six on the right, a lip at the end
		for ( const s of [ - 1, 1 ] ) { bundle( Array.from( { length: 9 }, ( _, i ) => brick( 0.085, 0.008, 0.013, s * 0.063, 0.8 - i * 0.0035, - 0.84 - i * 0.026, 0.14 ) ), '#a63c08' ); box( 0.05, 0.012, 0.22, s * 0.19, 0.79, - 0.93, d ).rotation.x = - 0.12; }
		const deck = six( k, 0.115, - 0.385, 0.783, - 0.99 ); deck.rotation.set( - PI / 2 - 0.1, 0.02, PI );
		// The spoiler: the end of the deck flicks up
		const flick = ( up ) => [ [ - 1.27, 0.7 ], [ - 1.27, 0.732 + up ], [ - 1.37, 0.742 + up ], [ - 1.47 - up, 0.782 + up ], [ - 1.485 - up, 0.776 ], [ - 1.44 - up, 0.69 ] ];
		paint( slab( 0.98, flick( 0 ), b ) ); slab( 0.278, flick( 0.002 ), line ); gloss( slab( 0.26, flick( 0.004 ), o ), '#ffe0b0', 40 );
		// The tail: stripe, mesh, plate, bumper with the stripe again, two fat pipes in the middle
		box( 0.5, 0.15, 0.03, 0, 0.575, - 1.362, d, tail );
		bundle( [ ...[ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.48, 0.006, 0.01, 0, 0.575 + i * 0.027, - 1.381 ) ), ...Array.from( { length: 11 }, ( _, i ) => brick( 0.006, 0.14, 0.01, ( i - 5 ) * 0.045, 0.575, - 1.38 ) ) ], mesh, tail );
		paint( box( 1.14, 0.07, 0.06, 0, 0.435, - 1.37, b, tail ) ); gloss( box( 0.24, 0.074, 0.064, 0, 0.435, - 1.371, o, tail ), '#ffe0b0', 40 );
		const frame = round( 0.08, 0.1, 0, 0.345, - 1.3, d ); frame.scale.x = 1.75;
		for ( const s of [ - 1, 1 ] ) { shiny( round( 0.057, 0.12, s * 0.064, 0.345, - 1.32, '#6b6f7a' ) ); round( 0.045, 0.124, s * 0.064, 0.345, - 1.32, '#050507' ); }
		for ( const [ y, z, on ] of [ [ 0.236, 1.44, body ], [ 0.575, - 1.392, tail ] ] ) { box( 0.27, 0.062, 0.012, 0, y, z, '#ffffff', on ); box( 0.028, 0.062, 0.014, Math.sign( z ) * 0.121, y, z, '#2b62d9', on ); bundle( [ - 0.075, - 0.035, 0.02, 0.06, 0.1 ].map( ( x ) => brick( 0.026, 0.036, 0.016, - x * Math.sign( z ) + 0.01, y, z ) ), d, on ); }
		for ( const x of [ - 0.3, 0.02 ] ) { const m = box( 0.32, 0.01, 0.012, x + 0.1, 0.728, 0.54, d ); m.rotation.set( 0, 0.12, 0.03 ); }   // wipers
		box( 1.04, 0.07, 2.4, 0, 0.225, 0, d );

		axle( 0.8, 0.578, 0.258, 0.2, d, d, true );
		axle( - 0.81, 0.575, 0.272, 0.25, d, d );
		// Black wheels: five spokes, each split like a Y, a silver nut, dark discs with red calipers behind
		for ( const { w: tyre } of wheels ) {

			const h = tyre.geometry.parameters.height, parts = [];
			tyre.children[ 0 ].scale.set( 1.02, 0.25, 0.25 );
			add( new THREE.CylinderGeometry( 0.2, 0.2, h + 0.004, 18 ).rotateZ( PI / 2 ), '#50545f', 0, 0, 0, tyre );
			shiny( add( new THREE.TorusGeometry( 0.196, 0.011, 4, 20 ).rotateY( PI / 2 ).scale( ( h + 0.02 ) / 0.022, 1, 1 ), '#2a2c34', 0, 0, 0, tyre ) );
			for ( let i = 0; i < 5; i ++ ) {

				const a = i / 5 * PI * 2;
				parts.push( brick( h + 0.02, 0.09, 0.034, 0, Math.cos( a ) * 0.06, Math.sin( a ) * 0.06, a ) );
				for ( const e of [ - 1, 1 ] ) parts.push( brick( h + 0.018, 0.12, 0.02, 0, Math.cos( a + e * 0.15 ) * 0.143, Math.sin( a + e * 0.15 ) * 0.143, a + e * 0.32 ) );

			}
			shiny( bundle( parts, '#15161b', tyre ) ); shiny( add( new THREE.CylinderGeometry( 0.024, 0.024, h + 0.034, 6 ).rotateZ( PI / 2 ), silver, 0, 0, 0, tyre ) );

		}
		jets( 0.064, 0.345, - 1.4, 0.66, '#3fc8ff', '#ffffff' );

	},

	// After photos from the user: a roadster of the sixties with too much engine. Wings like muscles, stripes, side pipes, one hoop, no roof
	kobra( k ) {

		const { box, add, ball, axle, jets, lamp, wheels, flames, gloss, strip, plate, bundle } = k, { b, sheen, w, d, chrome, grey, wood, jelly } = COBRA, { PI } = Math, amber = '#ff8a2a', visor = '#d9874a';
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), paint = ( m ) => gloss( m, sheen, 34 );
		const round = ( r, l, x, y, z, color, parent, basic ) => add( new THREE.CylinderGeometry( r, r, l, 14 ).rotateX( PI / 2 ), color, x, y, z, parent, basic );
		cobraSkin( k );

		// The mouth, a second one below it, and the brackets where others have bumpers
		const oval = ( rx, ry, y, z, color, l = 0.03 ) => { const m = round( 1, l, 0, y, z, color ); m.scale.set( rx, ry, 1 ); return m; };
		paint( oval( 0.235, 0.105, 0.43, 1.2, b, 0.06 ) ); oval( 0.205, 0.08, 0.43, 1.222, d ); oval( 0.2, 0.03, 0.295, 1.2, d );
		bundle( [ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.33 - Math.abs( i ) * 0.045, 0.005, 0.006, 0, 0.43 + i * 0.026, 1.238 ) ), '#3a3d47' );
		for ( const s of [ - 1, 1 ] ) {

			box( 0.028, 0.17, 0.028, s * 0.155, 0.38, 1.262, d ); box( 0.028, 0.028, 0.06, s * 0.155, 0.31, 1.24, d );
			shiny( bundle( [ ...tube( 0.011, [ s * 0.155, 0.4, 1.262 ], [ s * 0.25, 0.4, 1.19 ] ), ...tube( 0.011, [ s * 0.155, 0.365, 1.262 ], [ s * 0.25, 0.365, 1.19 ] ) ], chrome ) );
			box( 0.028, 0.15, 0.025, s * 0.25, 0.42, - 1.235, d );
			// Round headlights in chrome, orange indicators below
			const eye = shiny( round( 0.094, 0.1, s * 0.43, 0.505, 1.095, chrome ) ), lens = gloss( add( new THREE.SphereGeometry( 0.081, 12, 6 ), '#f4f8ff', s * 0.434, 0.507, 1.137 ), '#ffffff', 50 );
			eye.rotation.y = s * 0.12; lens.scale.z = 0.42;
			round( 0.036, 0.04, s * 0.39, 0.345, 1.15, d ); add( new THREE.ConeGeometry( 0.029, 0.05, 8 ).rotateX( PI / 2 ), amber, s * 0.39, 0.345, 1.18 );
			// Wheel arches, flared
			for ( const [ z, x, r ] of [ [ 0.82, 0.62, 0.29 ], [ - 0.67, 0.65, 0.295 ] ] ) {

				add( new THREE.CylinderGeometry( r, r, 0.05, 16, 1, false, 0, PI ).rotateZ( PI / 2 ), d, s * x, 0.262, z );
				paint( add( new THREE.TorusGeometry( r + 0.014, 0.027, 5, 16, PI ).rotateY( PI / 2 ), b, s * ( x + 0.012 ), 0.262, z ) );

			}
			// Gills behind the front wheel, with the little badge above
			box( 0.012, 0.09, 0.15, s * 0.594, 0.45, 0.44, d ); shiny( bundle( [ 0, 1, 2, 3, 4 ].map( ( i ) => brick( 0.03, 0.098, 0.017, s * 0.596, 0.45, 0.383 + i * 0.029, 0.16 ) ), chrome ) );
			box( 0.01, 0.022, 0.075, s * 0.591, 0.528, 0.44, chrome ); box( 0.012, 0.012, 0.03, s * 0.592, 0.528, 0.42, '#e0263a' );
			// Four pipes out of the flank, one fat one along the sill
			shiny( bundle( [ 0, 1, 2, 3 ].flatMap( ( i ) => tube( 0.021, [ s * 0.56, 0.335, 0.52 - i * 0.032 ], [ s * 0.635, 0.315, 0.485 - i * 0.034 ], [ s * 0.652, 0.24 + ( i % 2 ) * 0.03, 0.36 - i * 0.03 ], [ s * 0.652, 0.225 + ( i % 2 ) * 0.018, 0.22 ] ) ), chrome ) );
			shiny( bundle( [ ...tube( 0.036, [ s * 0.652, 0.232, 0.24 ], [ s * 0.652, 0.232, 0.13 ] ), ...tube( 0.047, [ s * 0.654, 0.232, 0.13 ], [ s * 0.654, 0.232, - 0.24 ] ), ...tube( 0.034, [ s * 0.654, 0.232, - 0.24 ], [ s * 0.662, 0.232, - 0.32 ], [ s * 0.71, 0.225, - 0.385 ] ) ], chrome ) );
			const tip = round( 0.027, 0.02, s * 0.717, 0.224, - 0.394, '#08080a' ); tip.rotation.y = - s * 0.62;
			// Upright tail lights
			shiny( box( 0.075, 0.125, 0.03, s * 0.405, 0.5, - 1.19, chrome ) ); lamp( 0.042, 0.09, s * 0.405, 0.5, - 1.212 );
			// Seats: black leather with pleats
			box( 0.34, 0.1, 0.34, s * 0.235, 0.46, - 0.22, d ); box( 0.34, 0.33, 0.09, s * 0.235, 0.6, - 0.42, '#1b1c23' ).rotation.x = - 0.22;
			bundle( [ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.01, 0.29, 0.02, s * 0.235 + i * 0.055, 0.61, - 0.368, - 0.22 ) ), '#30323c' );
			// Little glass wings beside the windscreen, visors on its top edge
			const wing = add( new THREE.CircleGeometry( 0.09, 6 ).rotateY( PI / 2 ), '#cfe6f2', s * 0.485, 0.8, 0.03 ); wing.rotation.y = - s * 0.3; Object.assign( wing.material, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false } ); wing.castShadow = false;
			const shade = box( 0.2, 0.07, 0.008, s * 0.21, 0.915, 0.0, visor ); shade.rotation.x = - 0.5; Object.assign( shade.material, { transparent: true, opacity: 0.8 } );
			strip( [ 0.592, 0.24, 0.12 ], [ 0.572, 0.61, 0.11 ], 0.007, '#0c2a80' ); strip( [ 0.6, 0.24, 0.06 ], [ 0.605, 0.24, - 0.25 ], 0.007, '#0c2a80' );

		}

		// Windscreen: nearly flat, in a chrome frame
		const low = [ 0.465, 0.69, 0.13 ], top = [ 0.405, 0.96, 0.0 ], mid = [ 0, 0.735, 0.19 ], peak = [ 0, 0.985, 0.03 ], flip = ( [ x, y, z ] ) => [ - x, y, z ];
		const pane = gloss( add( new THREE.BufferGeometry().setFromPoints( [ low, top, peak, low, peak, mid, flip( low ), peak, flip( top ), flip( low ), mid, peak ].map( ( p ) => new THREE.Vector3( ...p ) ) ), '#a9d2e6', 0, 0, 0 ), '#ffffff', 30 );
		Object.assign( pane.material, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false } ); pane.castShadow = false;
		shiny( bundle( [ ...twice( 0.015, low, top, peak ), ...twice( 0.012, low, mid ) ], chrome ) );
		// The hoop behind the driver, with its stay
		shiny( bundle( [ new THREE.TorusGeometry( 0.115, 0.018, 6, 12, PI ).translate( 0.235, 0.88, - 0.53 ), ...tube( 0.018, [ 0.35, 0.88, - 0.53 ], [ 0.35, 0.68, - 0.52 ] ), ...tube( 0.018, [ 0.12, 0.88, - 0.53 ], [ 0.12, 0.68, - 0.52 ] ), ...tube( 0.015, [ 0.235, 0.985, - 0.54 ], [ 0.17, 0.73, - 0.8 ] ) ], '#b9bfca' ) );
		// Dashboard and the wooden wheel
		box( 0.92, 0.12, 0.04, 0, 0.65, 0.11, d ); bundle( [ [ 0.26, 0.03 ], [ 0.17, 0.03 ], [ 0.02, 0.02 ], [ - 0.05, 0.02 ] ].map( ( [ x, r ] ) => new THREE.CylinderGeometry( r, r, 0.01, 10 ).rotateX( PI / 2 ).translate( x, 0.67, 0.086 ) ), chrome );
		const helm = add( new THREE.TorusGeometry( 0.112, 0.01, 5, 18 ), wood, 0.225, 0.7, 0.0 ); helm.rotation.x = 0.42;
		bundle( [ 0.35, PI - 0.35, - PI / 2 ].map( ( a ) => brick( 0.1, 0.018, 0.006, Math.cos( a ) * 0.055, Math.sin( a ) * 0.055, 0, 0, 0, a ) ), chrome, helm );
		box( 0.09, 0.035, 0.014, 0, 0.8, 0.13, d ); shiny( ball( 0.038, 0.5, 0.745, 0.26, chrome ) ); box( 0.01, 0.05, 0.01, 0.5, 0.7, 0.26, d );

		// Emblem: a jelly snake, coiled up, ready to strike. On the nose and on the boot
		for ( const [ y, z, a ] of [ [ 0.548, 1.226, 0.9 ], [ 0.592, - 1.222, - 0.9 ] ] ) {

			const g = round( 0.034, 0.012, 0, y, z, chrome ); g.rotation.x = - a;
			bundle( [ new THREE.TorusGeometry( 0.015, 0.0055, 4, 8, 4.6 ).translate( 0, - 0.006, 0 ), brick( 0.012, 0.016, 0.012, 0.004, 0.02, 0 ) ], jelly, g ).position.z = z > 0 ? 0.008 : - 0.008;

		}
		shiny( round( 0.04, 0.03, - 0.43, 0.742, - 0.84, chrome ) ).rotation.x = PI / 2 - 0.1;   // fuel cap
		shiny( box( 0.2, 0.11, 0.012, 0, 0.47, - 1.216, chrome ) ); box( 0.18, 0.09, 0.014, 0, 0.47, - 1.22, w ); box( 0.18, 0.02, 0.016, 0, 0.503, - 1.221, '#2b62d9' );
		bundle( [ - 0.055, - 0.03, - 0.005, 0.03, 0.055 ].map( ( x ) => brick( 0.015, 0.032, 0.016, x, 0.464, - 1.222 ) ), d );
		box( 0.98, 0.08, 1.9, 0, 0.22, 0, d );

		axle( 0.82, 0.562, 0.262, 0.2, d, d, true );
		axle( - 0.67, 0.568, 0.268, 0.24, d, d );
		// Deep chrome rims, dark spokes, a nut with three wings, white marks where others write their name
		for ( const { w: tyre } of wheels ) {

			const h = tyre.geometry.parameters.height, turn = [];
			tyre.children[ 0 ].scale.set( 1.0, 0.25, 0.25 );
			shiny( add( new THREE.CylinderGeometry( 0.172, 0.172, h + 0.008, 16 ).rotateZ( PI / 2 ), chrome, 0, 0, 0, tyre ) ); add( new THREE.CylinderGeometry( 0.142, 0.142, h + 0.012, 16 ).rotateZ( PI / 2 ), '#23252c', 0, 0, 0, tyre );
			for ( let i = 0; i < 10; i ++ ) { const a = i / 10 * PI * 2; turn.push( brick( h + 0.02, 0.1, 0.02, 0, Math.cos( a ) * 0.085, Math.sin( a ) * 0.085, a ) ); }
			bundle( turn, grey, tyre );
			shiny( bundle( [ 0, 1, 2 ].map( ( i ) => { const a = i / 3 * PI * 2; return brick( h + 0.045, 0.08, 0.026, 0, Math.cos( a ) * 0.035, Math.sin( a ) * 0.035, a ); } ), chrome, tyre ) );
			bundle( [ - 0.5, - 0.25, 0, 0.25, 0.5, PI - 0.5, PI - 0.25, PI, PI + 0.25, PI + 0.5 ].map( ( a ) => brick( h + 0.004, 0.034, 0.026, 0, Math.cos( a ) * 0.217, Math.sin( a ) * 0.217, a ) ), w, tyre );

		}
		jets( 0.72, 0.224, - 0.4, 0.62, '#2dff0a', '#e6ff5c' );   // venom
		flames.forEach( ( f, i ) => { f.rotation.y = i ? - 0.5 : 0.5; } );

	},

	rhabarber( { box, add, ball, axle, jets, lamp, wheels, gloss, shell, strip, plate } ) {

		const r = '#c60815', deep = '#7c0610', d = '#131419', glass = '#1f2732', dark = '#181c24', grey = '#8d929c', mesh = '#3a3e48', light = '#eef8ff', amber = '#ff9a2a', sheen = '#ff7a4a';
		// Sections as in familie. In front, point 4 is the crest of the wing and the bonnet lies lower in between
		const sections = [
			[ 1.36, 0.3, 0.2, 0.38, 0.27, 0.39, 0.36, 0.36, 0.44, 0.31, 0.475, 0.2, 0.495, 0, 0.505 ],
			[ 1.24, 0.48, 0.17, 0.53, 0.28, 0.535, 0.4, 0.5, 0.505, 0.43, 0.545, 0.28, 0.555, 0, 0.575 ],
			[ 1.05, 0.57, 0.16, 0.605, 0.3, 0.605, 0.46, 0.58, 0.635, 0.5, 0.672, 0.36, 0.612, 0, 0.64 ],
			[ 0.82, 0.58, 0.16, 0.625, 0.32, 0.625, 0.52, 0.597, 0.71, 0.515, 0.752, 0.375, 0.668, 0, 0.7 ],
			[ 0.6, 0.57, 0.16, 0.605, 0.32, 0.605, 0.55, 0.582, 0.705, 0.525, 0.745, 0.41, 0.71, 0, 0.745 ],
			[ 0.43, 0.565, 0.16, 0.595, 0.32, 0.595, 0.56, 0.572, 0.7, 0.54, 0.735, 0.46, 0.775, 0, 0.805 ],
			[ - 0.02, 0.565, 0.16, 0.595, 0.32, 0.597, 0.58, 0.572, 0.72, 0.455, 0.955, 0.385, 1, 0, 1.03 ],
			[ - 0.31, 0.57, 0.16, 0.6, 0.33, 0.605, 0.6, 0.58, 0.735, 0.45, 0.975, 0.375, 1.02, 0, 1.05 ],
			[ - 0.6, 0.585, 0.16, 0.63, 0.34, 0.635, 0.63, 0.6, 0.76, 0.46, 0.92, 0.37, 0.985, 0, 1.015 ],
			[ - 0.86, 0.595, 0.17, 0.65, 0.35, 0.655, 0.62, 0.615, 0.755, 0.52, 0.82, 0.4, 0.895, 0, 0.93 ],
			[ - 1.08, 0.58, 0.2, 0.635, 0.36, 0.64, 0.6, 0.6, 0.735, 0.54, 0.78, 0.42, 0.8, 0, 0.815 ],
			[ - 1.29, 0.54, 0.25, 0.595, 0.37, 0.6, 0.57, 0.565, 0.7, 0.505, 0.765, 0.4, 0.785, 0, 0.795 ],
			[ - 1.35, 0.5, 0.27, 0.55, 0.37, 0.55, 0.55, 0.52, 0.665, 0.46, 0.715, 0.37, 0.735, 0, 0.74 ],
		];
		const ribs = shell( sections, ( i, j ) => {

			if ( j === 3 && ( i === 5 || i === 6 || i === 7 ) ) return i > 6 ? dark : glass;   // side windows
			if ( j === 5 && i === 5 ) return glass;                                          // windscreen
			if ( j === 5 && ( i === 8 || i === 9 ) ) return dark;                            // rear window, round the corners
			if ( j === 4 && ( i === 8 || i === 9 ) ) return i > 8 ? [ r, dark ] : dark;
			return r;

		}, r, sheen, 30 );
		const mix = ( i, j, t ) => ribs[ i ][ j ].map( ( v, k ) => v + ( ribs[ i + 1 ][ j ][ k ] - v ) * t );
		for ( let i = 5; i < 8; i ++ ) { strip( ribs[ i ][ 3 ], ribs[ i + 1 ][ 3 ], 0.014, d ); strip( ribs[ i ][ 4 ], ribs[ i + 1 ][ 4 ], 0.012, d ); }
		strip( mix( 6, 3, 0.95 ), mix( 6, 4, 0.8 ), 0.05, d, - 0.008 );                                 // the pillar that is a door
		strip( mix( 5, 3, 0.3 ), mix( 5, 4, 0.3 ), 0.018, d, - 0.004 );
		for ( const [ p, q ] of [ [ ribs[ 7 ][ 1 ], ribs[ 7 ][ 3 ] ], [ [ 0.598, 0.2, 0.4 ], [ 0.592, 0.64, 0.43 ] ], [ [ 0.625, 0.3, - 0.46 ], [ 0.615, 0.72, - 0.56 ] ] ] ) strip( p, q, 0.007, deep );   // doors, the back ones open the other way
		for ( let i = 0; i < 4; i ++ ) strip( ribs[ i + 1 ][ 5 ], ribs[ i + 2 ][ 5 ], 0.008, deep );     // the bonnet between the wings
		strip( [ 0.565, 0.17, 0.52 ], [ 0.58, 0.17, - 0.5 ], 0.028, deep );
		// The rotor in the bonnet: a triangle with bulging sides, pointing ahead
		const bulge = gloss( add( new THREE.CylinderGeometry( 0.12, 0.25, 0.035, 3, 1 ), r, 0, 0.722, 0.74 ), sheen, 30 ); bulge.scale.z = 1.35; bulge.rotation.x = 0.21;

		for ( const s of [ - 1, 1 ] ) {

			for ( const [ z, x ] of [ [ 0.83, 0.605 ], [ - 0.82, 0.632 ] ] ) {

				add( new THREE.CylinderGeometry( 0.29, 0.29, 0.05, 16, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), d, s * x, 0.265, z );
				gloss( add( new THREE.TorusGeometry( 0.305, 0.024, 4, 14, Math.PI ).rotateY( Math.PI / 2 ), r, s * ( x + 0.014 ), 0.265, z ), sheen, 30 );

			}

			const gill = box( 0.02, 0.24, 0.045, s * 0.606, 0.43, 0.49, d ); gill.rotation.x = - 0.25;    // slit behind the front wheel
			box( 0.012, 0.03, 0.1, s * 0.6, 0.41, 1.12, '#ffd9b8' ).rotation.y = s * 0.12;                 // side marker
			gloss( box( 0.02, 0.026, 0.12, s * 0.602, 0.6, - 0.13, r ), sheen, 30 );                       // handle
			box( 0.1, 0.025, 0.05, s * 0.6, 0.755, 0.33, d );
			gloss( box( 0.14, 0.085, 0.1, s * 0.685, 0.8, 0.315, r ), sheen, 30 );
			// Headlights: long drops that climb up the wings
			const eye = add( new THREE.ExtrudeGeometry( new THREE.Shape( [ [ - 0.14, - 0.035 ], [ 0.03, - 0.045 ], [ 0.13, 0.01 ], [ 0.15, 0.1 ], [ 0.06, 0.085 ], [ - 0.09, 0.03 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x * s, y ) ) ), { depth: 0.035, bevelEnabled: false } ), '#4d5866', s * 0.45, 0.46, 1.245 );
			eye.rotation.set( - 0.35, s * 0.62, 0, 'YXZ' ); eye.scale.set( 1.1, 1.2, 1 ); eye.material.side = THREE.DoubleSide; gloss( eye, '#ffffff', 40 );
			for ( const [ x, y, k, c ] of [ [ 0.02, 0.015, 0.036, '#ffffff' ], [ 0.1, 0.05, 0.026, light ], [ - 0.07, - 0.005, 0.018, amber ] ] ) { const m = add( new THREE.IcosahedronGeometry( k, 1 ), c, x * s, y, 0.034, eye, true ); m.scale.z = 0.5; }
			// Openings with fog lamps below
			const side = plate( [ [ 0.06, 0.03 ], [ - 0.11, 0.025 ], [ - 0.13, - 0.03 ], [ 0.05, - 0.045 ] ].map( ( [ x, y ] ) => [ x * - s, y ] ), 0, d, 0.025 ); side.material.side = THREE.DoubleSide;
			side.position.set( s * 0.41, 0.285, 1.302 ); side.rotation.y = s * 0.62;
			ball( 0.026, s * 0.45, 0.285, 1.305, light );
			// Round rear lights in clear housings that reach round the corner
			const back = plate( [ [ - 0.12, - 0.06 ], [ - 0.09, 0.05 ], [ 0.04, 0.085 ], [ 0.13, 0.065 ], [ 0.13, - 0.04 ], [ 0.03, - 0.075 ] ].map( ( [ x, y ] ) => [ x * s, y ] ), 0, '#6b717c', 0.03 );
			back.position.set( s * 0.455, 0.62, - 1.365 ); back.rotation.y = - s * 0.3; back.material.side = THREE.DoubleSide; gloss( back, '#ffffff', 40 );
			add( new THREE.CylinderGeometry( 0.078, 0.078, 0.05, 14 ).rotateX( Math.PI / 2 ), grey, s * 0.425, 0.622, - 1.35 );
			add( new THREE.CylinderGeometry( 0.067, 0.067, 0.056, 14 ).rotateX( Math.PI / 2 ), '#e01226', s * 0.425, 0.622, - 1.352 );
			lamp( 0.04, 0.04, s * 0.425, 0.622, - 1.378 );
			ball( 0.022, s * 0.535, 0.625, - 1.325, light );
			// One fat pipe on either side, that is what is left of the exhaust
			add( new THREE.CylinderGeometry( 0.052, 0.052, 0.14, 12 ).rotateX( Math.PI / 2 ), grey, s * 0.41, 0.245, - 1.335 );
			add( new THREE.CylinderGeometry( 0.042, 0.042, 0.146, 12 ).rotateX( Math.PI / 2 ), '#050507', s * 0.41, 0.245, - 1.335 );

		}

		// The face: a wide smile with mesh, lip below
		plate( [ [ - 0.29, 0.375 ], [ 0.29, 0.375 ], [ 0.25, 0.27 ], [ 0.16, 0.225 ], [ - 0.16, 0.225 ], [ - 0.25, 0.27 ] ], 1.362, d );
		for ( let i = 0; i < 4; i ++ ) box( [ 0.36, 0.48, 0.52, 0.55 ][ i ], 0.007, 0.012, 0, 0.25 + i * 0.033, 1.376, mesh );
		for ( let i = - 5; i < 6; i ++ ) box( 0.007, Math.abs( i ) > 3 ? 0.09 : 0.13, 0.012, i * 0.048, 0.305 + ( Math.abs( i ) > 3 ? 0.02 : 0 ), 1.375, mesh );
		const lip = plate( [ [ - 0.56, 1.14 ], [ - 0.34, 1.4 ], [ 0.34, 1.4 ], [ 0.56, 1.14 ] ], 0, d, 0.02 ); lip.rotation.x = Math.PI / 2; lip.position.y = 0.185;
		// Badge at both ends: a rotor of chrome
		for ( const [ y, z, a ] of [ [ 0.478, 1.35, 0.95 ], [ 0.6, - 1.36, - 1.45 ] ] ) {

			add( new THREE.CylinderGeometry( 0.046, 0.046, 0.012, 14 ).rotateX( a ), d, 0, y, z );
			gloss( add( new THREE.CylinderGeometry( 0.042, 0.042, 0.022, 3 ).rotateX( a ), '#e4e8f0', 0, y, z ), '#ffffff', 40 );

		}

		// The tail: lip spoiler, plate, black diffuser with the triangular fog light
		gloss( box( 0.94, 0.035, 0.1, 0, 0.785, - 1.31, r ), sheen, 30 ).rotation.x = 0.12;
		lamp( 0.12, 0.014, 0, 0.712, - 1.375 );
		plate( [ [ - 0.54, 0.3 ], [ 0.54, 0.3 ], [ 0.4, 0.19 ], [ - 0.4, 0.19 ] ], - 1.385, d, 0.08 );
		plate( [ [ - 0.062, 0.27 ], [ 0.062, 0.27 ], [ 0, 0.195 ] ], - 1.4, '#ff1a2e' );
		box( 0.36, 0.085, 0.012, 0, 0.455, - 1.362, d ); box( 0.33, 0.066, 0.014, 0, 0.455, - 1.366, '#ffffff' );
		box( 0.03, 0.066, 0.016, 0.15, 0.455, - 1.367, '#2b62d9' );
		for ( const x of [ - 0.09, - 0.045, 0.015, 0.06, 0.105 ] ) box( 0.028, 0.038, 0.018, - x, 0.455, - 1.367, d );
		box( 1.04, 0.08, 2.3, 0, 0.23, 0, d );
		axle( 0.83, 0.535, 0.262, 0.2, d, d, true );
		axle( - 0.82, 0.55, 0.262, 0.22, d, d );
		// Black wheels with five broad spokes, red calipers behind them
		for ( const { w: tyre } of wheels ) {

			const h = tyre.geometry.parameters.height;
			tyre.children[ 0 ].scale.set( 1.04, 0.3, 0.3 );
			add( new THREE.CylinderGeometry( 0.205, 0.205, h + 0.004, 15 ).rotateZ( Math.PI / 2 ), '#565a64', 0, 0, 0, tyre );
			add( new THREE.TorusGeometry( 0.2, 0.012, 4, 15 ).rotateY( Math.PI / 2 ), '#23252d', h / 2, 0, 0, tyre ); add( new THREE.TorusGeometry( 0.2, 0.012, 4, 15 ).rotateY( Math.PI / 2 ), '#23252d', - h / 2, 0, 0, tyre );
			for ( let i = 0; i < 5; i ++ ) { const a = i / 5 * Math.PI * 2; box( h + 0.024, 0.17, 0.062, 0, Math.cos( a ) * 0.115, Math.sin( a ) * 0.115, '#15161b', tyre ).rotation.x = a; }

		}
		jets( 0.41, 0.245, - 1.4, 0.85, '#ff7a1f', '#ffe27a' );

	},
	nachtschicht(k) {

		const { box, add, slab, body, axle, jets, lamp, wheels, flames, gloss, strip, bundle } = k, { b, sheen, u, d, carbon, w, r, y, gray, silver } = NIGHT, { PI } = Math;
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 50), weave = (m) => gloss(m, '#9aa0b4', 30), stay = (m) => { m.userData.stay = true; return m; };
		const { ribs, skin, cabin, glass } = nightSkin(k), side = (v) => [v[2], v[1]], flank = (v) => 0.5 - Math.abs(v[0]), top = (v) => [v[0], v[2]], back = (v) => [-v[0], v[2]];

		// Real openings: the grille and the lower lamps in front, everything black between the lights at the back
		const grille = [[-0.3, 0.215], [0.3, 0.215], [0.385, 0.27], [0.375, 0.37], [0.27, 0.45], [-0.27, 0.45], [-0.375, 0.37], [-0.385, 0.27]], low = [[0.44, 0.235], [0.535, 0.25], [0.55, 0.36], [0.455, 0.335]];
		const lights = [[0.24, 0.595], [0.5, 0.545], [0.6, 0.55], [0.59, 0.6], [0.5, 0.628], [0.27, 0.634]];
		punch(skin, 1.42, [grille, low, mirrored(low)]); punch(skin, -1.36, [lights, mirrored(lights)]);
		tub(k, grille, 1.42, 1.35, d); for (const o of [low, mirrored(low)]) tub(k, o, 1.42, 1.37, d);
		for (const o of [lights, mirrored(lights)]) tub(k, o, -1.36, -1.3, d);

		// Pink turns into violet along the doors, step by step, and into black towards the tail, in shreds
		const mix = (t) => '#' + new THREE.Color(b).lerp(new THREE.Color(u), t).getHexString(), below = (v) => v[1] - 0.69;
		[0.25, 0.5, 0.75, 1].forEach((t, i) => { const z = 0.62 - i * 0.11; paint(sketch(k, skin, mix(t), 0.002 + i * 0.0006, [[[z + 0.06, 0.1], [z - 0.06, 0.8], [-1.5, 0.8], [-1.5, 0.1]]], side, below)); });
		sketch(k, skin, d, 0.006, [
			[[-0.42, 0.7], [-0.36, 0.42], [-1.5, 0.42], [-1.5, 0.7]],
			[[0.06, 0.685], [-0.4, 0.69], [-0.4, 0.6]], [[-0.08, 0.6], [-0.4, 0.64], [-0.4, 0.53]], [[0.0, 0.5], [-0.4, 0.57], [-0.4, 0.46]], [[-0.14, 0.42], [-0.38, 0.5], [-0.4, 0.4]],
		], side, below);
		sketch(k, skin, d, 0.006, [[[-0.7, 0.36], [0.7, 0.36], [0.7, 0.73], [-0.7, 0.73]]], (v) => [v[0], v[1]], (v) => v[2] + 1.3);
		// The flank dips behind the front wheel, where the air comes out, and a gray line runs on from there
		sketch(k, skin, '#0a0a0e', 0.008, [[[0.5, 0.63], [0.52, 0.26], [0.4, 0.24], [0.35, 0.34], [0.39, 0.56]]], side, flank);
		sketch(k, skin, gray, 0.009, outline([[0.37, 0.3], [0.26, 0.245], [-0.34, 0.27], [-0.44, 0.36]], 0.03), side, flank);
		// Graffiti on the door, start number, stickers
		const NO = 0.13;
		for (const s of [-1, 1]) {

			const here = (v) => 0.4 - s * v[0], read = (v) => [-s * (v[2] - NO), v[1]], door = (v) => [-s * (v[2] + 0.13), v[1]];
			sketch(k, skin, y, 0.011, [[[-0.115, 0.32], [0.115, 0.32], [0.115, 0.6], [-0.115, 0.6]]], read, here); sketch(k, skin, w, 0.0125, [[[-0.103, 0.375], [0.103, 0.375], [0.103, 0.545], [-0.103, 0.545]]], read, here);
			sketch(k, skin, '#35d64a', 0.0125, [[[-0.103, 0.332], [0.103, 0.332], [0.103, 0.375], [-0.103, 0.375]]], read, here); sketch(k, skin, d, 0.014, chalk('24', 0, 0.4, 0.12, 0.024, 0), read, here);
			sketch(k, skin, w, 0.012, chalk('NO', 0, 0.475, 0.095, 0.016, 0.2), door, here); sketch(k, skin, w, 0.012, chalk('NAP', 0.02, 0.345, 0.095, 0.016, 0.2), door, here);

		}
		// One lap as a red line, over the hip and the roof
		const lap = [[0.02, 0.7], [-0.2, 0.69], [-0.26, 0.665], [-0.3, 0.72], [-0.42, 0.7], [-0.5, 0.75], [-0.62, 0.735], [-0.66, 0.8], [-0.74, 0.79], [-0.82, 0.85]];
		for (const m of [skin, cabin]) sketch(k, m, r, 0.012, outline(lap, 0.017), side, (v) => 0.3 - Math.abs(v[0]));
		// Pink again along the window line and over the lights
		sketch(k, skin, b, 0.009, [[[-1.02, 0.6], [-1.5, 0.52], [-1.5, 0.64], [-1.3, 0.7]]], side, flank);
		// Chalk all over the roof, to be read from behind
		sketch(k, cabin, w, 0.004, [
			...chalk('24H', 0, -0.37, 0.18, 0.022), ...chalk(['arrow'], -0.33, -0.27, 0.07, 0.01), ...chalk(['heart'], -0.32, -0.38, 0.08, 0.011), ...chalk(['crown'], 0.32, -0.27, 0.07, 0.01), ...chalk(['moon'], 0.32, -0.38, 0.08, 0.011),
			...chalk('NO NAP', 0, -0.54, 0.12, 0.016, 0.2), ...chalk(['star'], -0.35, -0.54, 0.09, 0.011), ...chalk(['bolt'], 0.35, -0.55, 0.11, 0.011),
		], back, (v) => 0.9 - v[1]);
		sketch(k, cabin, w, 0.004, [...chalk('NO', -0.43, -0.92, 0.09, 0.011), ...chalk(['star'], -0.41, -1.04, 0.07, 0.01), ...chalk(['heart'], 0.43, -0.92, 0.08, 0.011), ...chalk('24', 0.42, -1.05, 0.08, 0.01)], back);
		sketch(k, cabin, w, 0.004, [[[-0.33, -0.63], [0.33, -0.63], [0.33, -0.7], [-0.33, -0.7]]], top);
		// Windscreen: black strip, the hours as blue lights behind the glass
		sketch(k, glass, d, 0.003, [[[-0.5, -0.06], [0.5, -0.06], [0.5, -0.2], [-0.5, -0.2]]], top, (v) => -v[2] - 0.17);
		sponsor(add, 3, 0.4, 0.06, 0, 0.968, -0.09, -PI / 2 + 0.42, 0);
		sketch(k, glass, '#3f7bff', 0.006, chalk('24H', -0.24, 0.855, 0.045, 0.009, 0), (v) => [v[0], v[1]], (v) => -v[2]).material = new THREE.MeshBasicMaterial({ color: '#5b8cff' });

		// Headlights along the corners: black, a yellow line all the way round, fire inside
		const eye = [[0.35, 1.39], [0.5, 1.345], [0.61, 1.21], [0.64, 1.04], [0.55, 1.05], [0.42, 1.22]], up = (v) => 0.4 - v[1], wide = (v) => [Math.abs(v[0]), v[2]];
		shiny(sketch(k, skin, d, 0.004, [eye], wide, up)); const lit = (m) => { m.material = new THREE.MeshBasicMaterial({ color: '#eaff3c' }); return m; };
		lit(sketch(k, skin, y, 0.007, [...outline([[0.375, 1.373], [0.5, 1.325], [0.595, 1.2], [0.618, 1.065]], 0.026), ...outline([[0.43, 1.236], [0.55, 1.075]], 0.014), [[0.47, 1.27], [0.52, 1.265], [0.565, 1.18], [0.52, 1.17]]], wide, up));

		// Gaps of doors and bonnet, frames of the windows, sills
		for (const [p, q] of [[ribs[6][3], ribs[7][3]], [ribs[7][3], ribs[8][3]], [ribs[6][3], ribs[7][4]]]) strip(p, q, 0.012, d);
		strip(ribs[8][3], ribs[8][4], 0.03, d); strip([0.62, 0.3, -0.36], [0.6, 0.72, -0.4], 0.006, d);
		strip([0.61, 0.15, 0.5], [0.61, 0.15, -0.46], 0.06, carbon); strip([0.65, 0.125, 0.48], [0.65, 0.125, -0.44], 0.02, gray, 0);
		for (const s of [-1, 1]) {

			for (const [z, x, rad, color] of [[0.84, 0.645, 0.297, b], [-0.78, 0.655, 0.31, gray]]) {

				add(new THREE.CylinderGeometry(rad, rad, 0.06, 18, 1, false, 0, PI).rotateZ(PI / 2), d, s * x, 0.27, z);
				paint(add(new THREE.TorusGeometry(rad + 0.012, 0.022, 5, 18, PI).rotateY(PI / 2), color, s * (x + 0.012), 0.27, z));

			}
			// Vents in the panel behind the door, slots in the sill
			bundle([0, 1].map((i) => new THREE.CylinderGeometry(0.026, 0.026, 0.02, 12).rotateZ(PI / 2).applyMatrix4(new THREE.Matrix4().makeRotationZ(s * 0.75)).translate(s * 0.545, 0.812, -0.53 - i * 0.065)), gray);
			bundle([0, 1, 2, 3, 4].map((i) => brick(0.02, 0.06, 0.028, s * 0.628, 0.225, 0.18 - i * 0.06, 0.5)), '#0a0a0e');
			// More yellow behind the lower openings, fins at the corners
			lit(bundle([0, 1].flatMap((i) => [0, 1].map((j) => new THREE.SphereGeometry(0.021, 8, 6).translate(s * (0.475 + j * 0.045), 0.272 + i * 0.046, 1.385))), y));
			for (const [h, l] of [[0.3, 0.15], [0.21, 0.19]]) weave(box(0.13, 0.012, l, s * 0.655, h, 1.2, carbon)).rotation.set(0.25, 0, s * 0.2);
			// Mirrors on black feet
			box(0.12, 0.018, 0.03, s * 0.6, 0.755, 0.12, d); const mirror = paint(add(new THREE.SphereGeometry(0.062, 10, 7), b, s * 0.7, 0.79, 0.12)); mirror.scale.set(1.2, 0.72, 0.8); box(0.11, 0.055, 0.012, s * 0.7, 0.79, 0.075, '#9fc4e8');
			// Tail lights: long and drawn out to a point, in their openings
			lamp(0.25, 0.022, s * 0.44, 0.588, -1.318); body.children.at(-1).scale.set(0.6, 0.45, 1);
			for (const m of body.children.slice(-4)) m.rotation.z = -s * 0.1;
			bundle([brick(0.28, 0.01, 0.012, s * 0.44, 0.612, -1.338, 0, 0, -s * 0.05)], r);
			// Behind the wheels the air comes out: a tall slit in the corner, a round pipe in the sill in front of them
			sketch(k, skin, '#0a0a0e', 0.011, [[[-1.17, 0.5], [-1.27, 0.46], [-1.3, 0.27], [-1.2, 0.22], [-1.14, 0.34]]], side, (v) => 0.4 - s * v[0]);
			shiny(add(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 12).rotateZ(PI / 2), silver, s * 0.635, 0.21, -0.3)); add(new THREE.CylinderGeometry(0.029, 0.029, 0.054, 12).rotateZ(PI / 2), '#050507', s * 0.635, 0.21, -0.3);
			// Swan necks: they hold the wing from above
			weave(stay(slab(0.022, [[-0.98, 0.8], [-1.07, 0.93], [-1.12, 1.05], [-1.19, 1.09], [-1.33, 1.07], [-1.33, 1.03], [-1.22, 1.05], [-1.17, 1.01], [-1.14, 0.92], [-1.1, 0.76]], d, s * 0.27)));
			paint(stay(slab(0.02, [[-1.13, 0.89], [-1.12, 1.04], [-1.46, 1.08], [-1.48, 0.91]], u, s * 0.7)));

		}

		// The grille: upright bars, a crescent moon in a ring, a red hook. Splitter with a bright edge
		bundle(Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * 0.055, h = 0.235 - Math.max(0, Math.abs(x) - 0.25) * 0.9; return brick(0.014, h, 0.03, x, 0.332, 1.405); }), '#565b68');
		shiny(add(new THREE.TorusGeometry(0.066, 0.009, 6, 20), silver, 0, 0.335, 1.43)); add(new THREE.CircleGeometry(0.062, 18), d, 0, 0.335, 1.428);
		const moon = new THREE.Shape(); moon.absarc(0, 0, 0.044, PI * 0.35, PI * 1.65, false); moon.absarc(0.026, 0, 0.0395, PI * 1.55, PI * 0.45, true); shiny(add(new THREE.ShapeGeometry(moon), y, -0.004, 0.335, 1.434));
		shiny(add(new THREE.TorusGeometry(0.018, 0.006, 5, 12), r, 0.27, 0.4, 1.43));
		const lip = [[0, 1.5], [0.25, 1.485], [0.5, 1.41], [0.64, 1.28], [0.69, 1.1], [0.62, 1.06], [0, 1.2]], flat = (points, at, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape([...points, ...points.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }).rotateX(PI / 2), color, 0, at + h, 0);
		weave(stay(flat(lip, 0.115, 0.024, carbon))); stay(flat(lip.map(([x, z], i) => i < 5 ? [x * 1.012, z + 0.008] : [x, z]), 0.12, 0.01, gray));

		// The tail: a violet line, plate, the diffuser with its fins
		bundle([brick(1.14, 0.022, 0.014, 0, 0.445, -1.366)], u); box(0.3, 0.075, 0.01, 0, 0.51, -1.366, w); bundle([-0.09, -0.05, 0, 0.05, 0.09].map((x) => brick(0.024, 0.045, 0.006, x, 0.51, -1.374)), d);
		weave(slab(1.1, [[-1.1, 0.13], [-1.3, 0.24], [-1.365, 0.33], [-1.365, 0.4], [-1.2, 0.36]], carbon)); bundle([brick(0.92, 0.055, 0.012, 0, 0.392, -1.372)], gray);
		for (const x of [-0.5, 0.5]) weave(stay(slab(0.022, [[-1.08, 0.12], [-1.27, 0.12], [-1.3, 0.35], [-1.2, 0.35]], d, x)));
		weave(stay(slab(0.88, [[-1.2, 0.34], [-1.365, 0.335], [-1.37, 0.352], [-1.2, 0.362]], d)));
		for (const x of [-0.42, -0.25, -0.085, 0.085, 0.25, 0.42]) weave(stay(slab(0.016, [[-1.12, 0.12], [-1.36, 0.12], [-1.37, 0.34], [-1.2, 0.34]], carbon, x)));

		// The wing, wide as the car, painted like a banner
		const blade = paint(stay(slab(1.4, [[-1.15, 0.995], [-1.17, 1.015], [-1.3, 1.028], [-1.45, 1.06], [-1.46, 1.048], [-1.3, 1]], u)));
		stay(sketch(k, blade, w, 0.004, [...[0, 1, 2, 3, 4].map((i) => [[-0.62 + i * 0.07, -1.41], [-0.58 + i * 0.07, -1.41], [-0.54 + i * 0.07, -1.22], [-0.58 + i * 0.07, -1.22]]), ...chalk('NO NAP', 0.24, -1.4, 0.17, 0.028, 0.2)], back, (v) => 1.01 - v[1]));
		for (const x of [-0.2, 0.12]) box(0.36, 0.01, 0.014, x + 0.06, 0.755, 0.31, d).rotation.set(0, 0.12, 0.03);   // wipers
		box(1.04, 0.07, 2.4, 0, 0.165, 0, d);

		axle(0.84, 0.57, 0.265, 0.21, d, d, true);
		axle(-0.78, 0.565, 0.275, 0.24, d, d);
		// Black wheels with ten thin spokes, a pale blue ring and yellow marks on the tyres, one nut in the middle
		for (const { hub, w: tyre, front } of wheels) {

			const h = tyre.geometry.parameters.height, m = front ? 1 : 1.04, out = Math.sign(hub.position.x), spokes = [];
			tyre.children[0].scale.set(1.02, 0.25, 0.25);
			shiny(add(new THREE.CylinderGeometry(0.2 * m, 0.2 * m, h + 0.004, 20).rotateZ(PI / 2), '#2b2d36', 0, 0, 0, tyre));
			add(new THREE.TorusGeometry(0.232 * m, 0.013, 4, 24).rotateY(PI / 2).scale((h + 0.008) / 0.022, 1, 1), '#e8efff', 0, 0, 0, tyre);
			bundle([0.4, 0.4 + PI].flatMap((a) => [-0.3, -0.1, 0.1, 0.3].map((e) => brick(h + 0.012, 0.026, 0.05, 0, Math.cos(a + e) * 0.232 * m, Math.sin(a + e) * 0.232 * m, a + e))), '#4b8dff', tyre);
			bundle([1.9, 1.9 + PI].map((a) => brick(h + 0.012, 0.026, 0.06, 0, Math.cos(a) * 0.232 * m, Math.sin(a) * 0.232 * m, a)), y, tyre);
			for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; spokes.push(brick(h + 0.022, 0.17 * m, 0.016, 0, Math.cos(a) * 0.108 * m, Math.sin(a) * 0.108 * m, a + (i % 2 ? 0.1 : -0.1))); }
			shiny(bundle(spokes, '#0c0c10', tyre)); shiny(box(0.012, 0.12, 0.05, out * (h / 2 + 0.002), 0.03, front ? -0.115 : 0.12, r, hub));
			shiny(add(new THREE.CylinderGeometry(0.03, 0.03, h + 0.034, 8).rotateZ(PI / 2), silver, 0, 0, 0, tyre));

		}
		sharpen(body, OWL);
		fuse(body, body.children.filter((m) => m.isMesh && m.material.isMeshLambertMaterial && !m.material.map && m.material.side === THREE.FrontSide));
		jets(0.67, 0.21, -0.32, 0.7, '#c06bff', '#6ff0ff');
		flames.forEach((f, i) => { f.rotation.y = i ? -0.6 : 0.6; });

	},
};

// livery: colours and number for the stock car, see cup.js
export function buildCar( id, livery = null ) {

	const k = Object.assign( kit(), { livery } );
	BODIES[ id ]( k );
	const rear = k.wheels[ 2 ].hub.position, neon = k.root.getObjectByName('neon');
	if (neon) k.root.traverse((o) => { o.renderOrder = o === neon ? 1 : 2; });   // see underglow
	// Lowest points, so that view.js can keep the car above the road: where the wheels touch
	// down, and per half metre of the body the lowest spot, on both sides
	const feet = k.wheels.filter( ( w ) => ! w.towed ).map( ( w ) => new THREE.Vector3( w.hub.position.x, 0, w.hub.position.z ) ), low = {}, v = new THREE.Vector3();
	for ( const o of k.body.children ) if ( o.isMesh && o.castShadow && ! o.userData.leg ) {

		const p = o.geometry.attributes.position;
		o.updateMatrix();
		for ( let i = 0; i < p.count; i ++ ) {

			v.fromBufferAttribute( p, i ).applyMatrix4( o.matrix );
			const q = low[ Math.round( v.z * 2 ) ] ??= { x: 0, y: 9, z: v.z };
			if ( v.y < q.y - 0.01 || ( v.y < q.y + 0.01 && Math.abs( v.z ) > Math.abs( q.z ) ) ) Object.assign( q, { x: Math.abs( v.x ), y: v.y, z: v.z } );

		}

	}

	const soles = Object.values( low ).flatMap( ( q ) => [ - 1, 1 ].map( ( s ) => new THREE.Vector3( q.x * s, q.y, q.z ) ) );
	const { nose, tail } = VEHICLES[ id ]?.trailer || { nose: 0, tail: 0 };   // middle: how far forward to centre the whole length
	return { trailer: k.trailers[ 0 ], middle: ( tail - nose ) / 2, span: tail + nose, climb: 0.5 * Math.max( 1, nose / 1.3 ),   // climb: how far view.js may lift it out of the road, more for a long nose
		 root: k.root, body: k.body, neon, legs: k.legs, feet, soles, wheels: k.wheels, flames: k.flames, fans: k.fans, load: k.load, whip: k.whip, rider: k.rider, brake: k.brake, siren: k.siren, zap: k.zap, electric: !! k.bolts, id, tx: rear.x < 0 ? - rear.x : rear.x, tz: - rear.z };

}

// Join the rigid parts of a car, for those that are there by the dozen: every part is drawn on its own otherwise.
// Lamps, sirens and flames stay separate, they change their colour
export function packCar( c ) {

	const join = ( parts, into, paint ) => {   // paint: keep this one colour, for the headlights at night

		if ( ! parts.length ) return;
		const pos = [], nor = [], col = [];
		for ( const o of parts ) {

			o.updateMatrix();
			const g = ( o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone() );
			if ( ! g.attributes.normal ) g.computeVertexNormals();
			if ( o !== into ) g.applyMatrix4( o.matrix );
			const { position: p, normal: n } = g.attributes, { r, g: green, b } = o.material.color;
			for ( let i = 0; i < p.count * 3; i ++ ) { pos.push( p.array[ i ] ); nor.push( n.array[ i ] ); }
			for ( let i = 0; i < p.count; i ++ ) if ( ! paint ) col.push( r, green, b );
			g.dispose();

		}

		const geo = new THREE.BufferGeometry(), m = parts[ 0 ].material.clone();
		geo.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); geo.setAttribute( 'normal', new THREE.Float32BufferAttribute( nor, 3 ) );
		if ( ! paint ) { geo.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) ); m.color.set( '#ffffff' ); m.vertexColors = true; }
		for ( const o of parts ) { o.geometry.dispose(); o.material.dispose(); if ( o !== into ) o.removeFromParent(); }
		if ( into.isMesh ) { into.geometry = geo; into.material = m; return; }
		const mesh = new THREE.Mesh( geo, m );
		mesh.castShadow = true;
		into.add( mesh );

	};
	const lit = ( o ) => o.material.color.getHexString() === 'fffbd0';
	const solid = c.body.children.filter( ( o ) => o.isMesh && o.castShadow && o.visible && ! o.children.length && ! o.material.transparent ), rigid = solid.filter( ( o ) => o.material.isMeshLambertMaterial );
	join( solid.filter( ( o ) => o.material.isMeshPhongMaterial ), c.body );   // the skin of the round ones, see shell
	join( rigid.filter( ( o ) => ! lit( o ) ), c.body );
	join( rigid.filter( lit ), c.body, true );
	for ( const { w } of c.wheels ) join( [ w, ...w.children ], w );
	return c;

}

// The car in pieces, for explosions: { at: middle, half: half the size, pos, col: corners around that middle and
// their colours }. Long and wide boxes and the skin of the round ones are cut up, small parts stay on the closest large one
export function carBits( id ) {

	const c = buildCar( id ), bits = [], small = [], size = new THREE.Vector3(), mid = new THREE.Vector3();
	c.siren?.( false );
	c.root.updateMatrixWorld( true );
	const seen = ( o ) => ! o || ( o.visible && seen( o.parent ) ), wheel = ( o ) => o && ( c.wheels.find( ( { w } ) => w === o ) || wheel( o.parent ) );
	const put = ( bit, geo, color ) => {

		const g = geo.index ? geo.toNonIndexed() : geo, { array } = g.attributes.position;
		for ( let i = 0; i < array.length; i ++ ) { bit.pos.push( array[ i ] ); bit.col.push( [ color.r, color.g, color.b ][ i % 3 ] ); }

	};
	const wheels = new Map(), skin = new Map();
	c.root.traverse( ( o ) => {

		if ( ! o.isMesh || ! o.castShadow || ! seen( o ) || o.material.transparent || c.flames?.includes( o ) ) return;
		const on = wheel( o ), geo = o.geometry.clone().applyMatrix4( o.matrixWorld ), { color } = o.material;
		geo.computeBoundingBox(); geo.boundingBox.getSize( size ); geo.boundingBox.getCenter( mid );
		if ( on ) { if ( ! wheels.has( on ) ) { wheels.set( on, { pos: [], col: [] } ); bits.push( wheels.get( on ) ); } put( wheels.get( on ), geo, color ); return; }
		if ( Math.max( size.x, size.y, size.z ) < 0.9 ) { small.push( [ geo, color, mid.clone() ] ); return; }
		if ( o.material.isMeshPhongMaterial ) {   // skin: every triangle goes to the piece its middle is in, whatever its colour

			const p = ( geo.index ? geo.toNonIndexed() : geo ).attributes.position.array;
			for ( let i = 0; i < p.length; i += 9 ) {

				const [ x, y, z ] = [ 0, 1, 2 ].map( ( k ) => ( p[ i + k ] + p[ i + 3 + k ] + p[ i + 6 + k ] ) / 3 ), key = y > 0.76 && Math.abs( z ) < 0.95 ? `roof ${ z > - 0.1 }` : `${ x > 0 } ${ Math.min( 1, Math.max( - 2, Math.floor( z / 0.6 ) ) ) }`;
				if ( ! skin.has( key ) ) { skin.set( key, { pos: [], col: [] } ); bits.push( skin.get( key ) ); }
				put( skin.get( key ), new THREE.BufferGeometry().setAttribute( 'position', new THREE.BufferAttribute( p.slice( i, i + 9 ), 3 ) ), color );

			}
			return;

		}
		const nx = size.x > 1 && size.y > 0.25 ? 2 : 1, nz = size.z > 1.5 && size.y > 0.25 ? 3 : 1;
		if ( nx * nz === 1 ) { const bit = { pos: [], col: [] }; put( bit, geo, color ); bits.push( bit ); return; }
		for ( let i = 0; i < nx; i ++ ) for ( let k = 0; k < nz; k ++ ) {

			const bit = { pos: [], col: [] };
			put( bit, new THREE.BoxGeometry( size.x / nx, size.y, size.z / nz ).translate( mid.x + ( i + 0.5 - nx / 2 ) * size.x / nx, mid.y, mid.z + ( k + 0.5 - nz / 2 ) * size.z / nz ), color );
			bits.push( bit );

		}

	} );
	const limits = ( b ) => { const box = new THREE.Box3().setFromArray( b.pos ); b.at = box.getCenter( new THREE.Vector3() ).toArray(); b.half = box.getSize( new THREE.Vector3() ).toArray().map( ( v ) => v / 2 ); };
	bits.forEach( limits );
	const loose = bits.filter( ( b ) => ! [ ...wheels.values() ].includes( b ) );
	const off = ( b, p ) => Math.hypot( ...p.toArray().map( ( v, i ) => Math.max( 0, Math.abs( v - b.at[ i ] ) - b.half[ i ] ) ) );
	for ( const [ geo, color, p ] of small ) put( loose.reduce( ( a, b ) => off( b, p ) < off( a, p ) ? b : a ), geo, color );
	bits.forEach( limits );
	for ( const b of bits ) b.pos = b.pos.map( ( v, i ) => v - b.at[ i % 3 ] );
	disposeCar( c );
	return bits;

}

// Translucent car for the best time
export function buildGhost( id ) {

	const g = buildCar( id );
	g.neon?.removeFromParent();
	const m = new THREE.MeshLambertMaterial( { color: '#b8f2ff', emissive: '#1f8cff', emissiveIntensity: 0.6, flatShading: true, transparent: true, opacity: 0.45 } );
	g.root.traverse( ( o ) => { if ( o.isMesh ) { o.material.dispose(); o.material = m; o.castShadow = false; } } );
	g.material = m;
	return g;

}

// How a model looks when it has just been built: returns what puts it back to that after a drive (wheels, springs, glowing lamps)
export function freshen(c) {

	const parts = [], paints = new Map();
	c.root.traverse((o) => {

		parts.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]);
		if (o.material && !paints.has(o.material)) paints.set(o.material, [o.material.color?.clone(), o.material.emissive?.clone(), o.material.emissiveIntensity, o.material.opacity]);

	});
	return () => {

		for (const [o, position, quaternion, scale, visible] of parts) { o.position.copy(position); o.quaternion.copy(quaternion); o.scale.copy(scale); o.visible = visible; }
		for (const [m, [color, emissive, glow, opacity]] of paints) { if (color) m.color.copy(color); if (emissive) { m.emissive.copy(emissive); m.emissiveIntensity = glow; } m.opacity = opacity; }

	};

}

export function disposeCar( c ) {

	c.root.removeFromParent();
	c.root.traverse( ( o ) => { o.geometry?.dispose(); o.material?.dispose(); } );

}
