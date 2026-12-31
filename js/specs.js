// What the vehicles are made of, for the realistic physics (chassis.js). The round ones at the end are the real cars
// (figures collected in raw-data/cars.csv), the blocky ones what they are modelled on, the made-up ones a good guess.
// Without graphics.
//
// mass: kg, trailers included. front: share of the weight on the front wheels. idle, redline: rpm. nm: torque in Nm, from …
// to rpm, ps at rpm: the highest power. drag: m², drag coefficient times frontal area. split: share of the drive that goes
// to the front wheels. tyre: rolling radius in m. grip: tyre on dry tarmac at its best. rear: grip of the back wheels against
// that, wider tyres. bite: how much more the back tyres hold under power, drag tyres only. launch: launch control and a gearbox that never lets go. down: kg of downforce at so many km/h. auto: torque converter. stiff: share of the front axle in what
// resists rolling, more means understeer. solo: a single wheel in front. lock: how firmly the back wheels are tied together. rate, damping: springs, Hz and
// share of critical damping. tc: has traction control. esp: has a stability program, rad of sliding it lets pass, more in sports
// cars. Only modern vehicles have them, and only what the real one has: GT3 racers no esp, Formula 1 in 2004 traction control,
// Formula E nothing, it is banned there. abs: has anti-lock brakes, again like the real one: hardly any old car, and none of the formula cars, but the GT3 racers. base, track, height: wheels and centre of gravity of the model in m.
// top: km/h up to which the engine pulls, otherwise that of the driving values, which ends a little short of the real top speed
const curve = ( { idle, redline, nm, from, to, ps, at } ) => {

	const last = ps * 7022 / at;
	return [ [ idle, nm * 0.65 ], [ from, nm ], ...( to > from ? [ [ to, nm ] ] : [] ), ...( at > to ? [ [ at, last ] ] : [] ), [ redline, last * 0.88 ], [ redline * 1.03, 0 ] ];

};
// Full torque from a standstill, then full power
const motor = ( { redline, nm, ps } ) => {

	const base = ps * 7022 / nm;
	return [ [ 0, nm ], [ base, nm ], ...[ 1.25, 1.6, 2.1, 2.8, 3.8, 5 ].map( ( k ) => base * k ).filter( ( r ) => r < redline ).map( ( r ) => [ r, ps * 7022 / r ] ), [ redline, ps * 7022 / Math.max( base, redline ) ], [ redline * 1.03, 0 ] ];

};
const spec = ( s ) => {

	const q = { idle: 800, loss: 0.9, inertia: 0.15, split: 0, rear: 1, lock: 4, rate: 1.9, damping: 0.35, stiff: 0.56, height: 0.3, reverse: s.gears[ 0 ], ...s };
	q.torque = s.torque || ( s.electric ? motor : curve )( q );
	return q;

};

export const REAL = {
	// Beach buggy, engine in the back
	buggy: spec( { mass: 800, front: 0.43, redline: 6000, nm: 220, from: 2800, to: 4000, ps: 150, at: 5300, gears: [ 3.5, 2.06, 1.39, 1, 0.8 ], axle: 3.9, tyre: 0.33, drag: 1.05, grip: 1, rear: 0.88, stiff: 0.62, base: 1.24, track: 1.16 } ),
	// Dodge Charger R/T 440, 1969
	muscle: spec( { mass: 1750, front: 0.56, redline: 5600, nm: 650, from: 2800, to: 3600, ps: 380, at: 4800, auto: true, gears: [ 2.66, 1.91, 1.39, 1 ], axle: 3.23, tyre: 0.35, drag: 1, grip: 0.82, rear: 0.98, stiff: 0.58, base: 1.58, track: 1.22 } ),
	eiswagen: spec( { mass: 2300, front: 0.54, idle: 750, redline: 4600, nm: 320, from: 1700, to: 2600, ps: 140, at: 3800, gears: [ 4.2, 2.3, 1.45, 1, 0.78 ], axle: 3.9, tyre: 0.33, drag: 1.35, grip: 0.76, stiff: 0.6, base: 1.44, track: 1.2, height: 0.42 } ),
	// City bus, engine in the back
	zitrusbus: spec( { abs: true, tc: true, esp: 0.08, mass: 12000, front: 0.38, idle: 550, redline: 2400, nm: 1650, from: 1100, to: 1700, ps: 360, at: 2100, inertia: 2.5, auto: true, gears: [ 3.43, 2.01, 1.42, 1, 0.83, 0.59 ], axle: 5.2, tyre: 0.48, drag: 4.5, grip: 0.76, rear: 1.12, stiff: 0.6, base: 2.04, track: 1.24, height: 0.46 } ),
	sattelzug: spec( { abs: true, tc: true, esp: 0.08, mass: 18000, front: 0.42, idle: 550, redline: 2100, nm: 2500, from: 1000, to: 1400, ps: 530, at: 1800, inertia: 3, auto: true, gears: [ 11.3, 7.1, 4.5, 2.9, 1.9, 1.35, 1, 0.78 ], axle: 2.85, tyre: 0.5, drag: 5.4, grip: 0.76, rear: 1.12, stiff: 0.6, base: 1.22, track: 1.2, height: 0.42 } ),
	gliederzug: spec( { abs: true, tc: true, esp: 0.08, mass: 26000, front: 0.44, idle: 500, redline: 2000, nm: 3000, from: 1000, to: 1400, ps: 620, at: 1800, inertia: 3.5, auto: true, gears: [ 11.3, 7.1, 4.5, 2.9, 1.9, 1.35, 1, 0.78 ], axle: 2.9, tyre: 0.5, drag: 6, grip: 0.76, rear: 1.12, stiff: 0.6, base: 1.98, track: 1.2, height: 0.42 } ),
	// Formula E, third generation, driver included
	formel: spec( { mass: 860, front: 0.45, electric: true, redline: 21000, nm: 260, ps: 476, inertia: 0.02, gears: [ 1 ], axle: 10, tyre: 0.33, drag: 0.95, grip: 1.45, down: [ 450, 200 ], rate: 3.6, stiff: 0.6, base: 1.9, track: 1.24, height: 0.18 } ),
	// Formula 1 of 2004, driver included
	grandprix: spec( { tc: true, mass: 605, front: 0.45, idle: 4500, redline: 19000, nm: 370, from: 13000, to: 16000, ps: 930, at: 18300, inertia: 0.02, gears: [ 2.9, 2.2, 1.78, 1.48, 1.25, 1.08, 0.95 ], axle: 6.2, tyre: 0.33, drag: 0.6, grip: 1.75, rear: 1.02, down: [ 950, 200 ], rate: 4, stiff: 0.62, base: 2.1, track: 1.28, height: 0.16 } ),
	// Desert racer
	raid: spec( { mass: 2100, front: 0.5, redline: 6500, idle: 750, nm: 700, from: 3500, to: 4800, ps: 520, at: 6000, split: 0.4, gears: [ 3.6, 2.3, 1.6, 1.2, 0.95 ], axle: 4.1, tyre: 0.46, drag: 1.7, grip: 0.9, rear: 0.94, rate: 1.5, base: 1.78, track: 1.36, height: 0.42 } ),
	// Three wheels, with a much bigger engine than Piaggio ever dared
	ape: spec( { solo: true, mass: 420, front: 0.36, idle: 1100, redline: 6500, nm: 48, from: 3200, to: 4500, ps: 35, at: 5800, inertia: 0.03, gears: [ 4, 2.3, 1.5, 1 ], axle: 4.6, tyre: 0.23, drag: 0.8, grip: 0.8, rear: 0.96, base: 1.4, track: 1.04, height: 0.24 } ),
	// Chevrolet Caprice 9C1
	streife: spec( { abs: true, mass: 1800, front: 0.56, idle: 600, redline: 5200, nm: 410, from: 2000, to: 3000, ps: 210, at: 4300, auto: true, gears: [ 3.06, 1.63, 1, 0.7 ], axle: 3.42, tyre: 0.35, drag: 0.95, grip: 0.86, rear: 0.96, rate: 1.4, stiff: 0.58, base: 1.8, track: 1.2, height: 0.31 } ),
	// Audi Sport quattro S1
	gruppeb: spec( { mass: 1090, front: 0.56, idle: 1000, redline: 8000, nm: 480, from: 4500, to: 5800, ps: 476, at: 7500, split: 0.5, gears: [ 3.5, 2.36, 1.76, 1.35, 1.07 ], axle: 4, tyre: 0.32, drag: 1, grip: 1.1, rear: 0.98, down: [ 200, 200 ], stiff: 0.5, base: 1.44, track: 1.2 } ),
	// Chevrolet C10, lowered, with two turbos
	rauchlaster: spec( { mass: 1800, front: 0.55, idle: 750, redline: 6300, nm: 760, from: 2800, to: 4400, ps: 600, at: 5900, auto: true, gears: [ 2.97, 2.07, 1.43, 1, 0.71 ], axle: 3.4, tyre: 0.36, drag: 1.25, grip: 0.98, rear: 1.02, rate: 2, base: 1.84, track: 1.36, height: 0.3 } ),
	// The real one: Ram 1500 TRX. mass, front, axle and gears as published, the rest estimated (torque curve from 702 hp and 881 Nm)
	ram: spec( { abs: true, tc: true, esp: 0.12, ps: 712,
		mass: 2880, front: 0.57, idle: 650, redline: 6500, auto: true,
		torque: [ [ 600, 420 ], [ 1500, 640 ], [ 2500, 760 ], [ 3500, 830 ], [ 4800, 881 ], [ 5600, 850 ], [ 6200, 790 ], [ 6500, 740 ], [ 6700, 0 ] ],
		gears: [ 4.71, 3.14, 2.1, 1.67, 1.29, 1, 0.84, 0.67 ], reverse: 3.3, axle: 3.55, tyre: 0.43, inertia: 0.2, drag: 1.9, split: 0.35, base: 2, track: 1.12, height: 0.4, grip: 0.9, rate: 1.7,
	} ),
	// Ford Mustang with four driven wheels, after the Hoonicorn
	pfefferpony: spec( { mass: 1400, front: 0.54, idle: 1000, redline: 7500, nm: 1200, from: 3800, to: 5400, ps: 1000, at: 7000, split: 0.4, gears: [ 2.9, 1.95, 1.45, 1.15, 0.92 ], axle: 3.9, tyre: 0.34, drag: 1.05, grip: 1.02, stiff: 0.5, base: 1.6, track: 1.28 } ),
	// Small hatchback, its own engine only helps the turbine out (thrust in setup.js)
	duese: spec( { mass: 1150, front: 0.55, redline: 6000, nm: 130, from: 2500, to: 3600, ps: 75, at: 5000, split: 1, gears: [ 3.45, 1.95, 1.25, 0.9, 0.74 ], axle: 4.1, tyre: 0.29, drag: 0.7, grip: 0.95, base: 1.32, track: 1.08, height: 0.28 } ),
	// Trabant 601
	pappe: spec( { mass: 615, front: 0.56, idle: 900, redline: 4800, nm: 53.9, from: 2700, to: 3200, ps: 26, at: 4200, split: 1, inertia: 0.03, loss: 0.96, gears: [ 4.08, 2.32, 1.52, 1.103 ], axle: 3.83, tyre: 0.28, drag: 0.76, grip: 0.68, rate: 1.7, base: 1.24, track: 0.94, height: 0.28 } ),
	// Lada 1600
	marmelade: spec( { mass: 1035, front: 0.54, idle: 875, redline: 6000, nm: 116, from: 2600, to: 3400, ps: 75, at: 5400, gears: [ 3.242, 1.989, 1.289, 1 ], axle: 4.1, tyre: 0.29, drag: 0.83, grip: 0.76, rear: 0.94, rate: 1.6, base: 1.54, track: 1 } ),
	// Chevrolet Van G20
	van: spec( { mass: 2000, front: 0.5, idle: 600, redline: 4800, nm: 420, from: 2000, to: 2800, ps: 196, at: 4000, auto: true, gears: [ 3.06, 1.63, 1, 0.7 ], axle: 3.42, tyre: 0.36, drag: 1.94, grip: 0.76, rear: 0.92, rate: 1.4, stiff: 0.6, base: 1.72, track: 1.06, height: 0.38 } ),
	// Baja Bug, unlimited class: flat four behind the back axle, crew and spare wheel on board. All estimated, there is no data sheet
	kaefer: spec( { mass: 1250, front: 0.4, idle: 1000, redline: 7000, nm: 250, from: 3500, to: 5200, ps: 200, at: 6300, inertia: 0.1, gears: [ 3.2, 1.95, 1.35, 1 ], axle: 4.86, tyre: 0.43, drag: 1.15, grip: 0.88, claws: 2, rear: 0.88, rate: 1.35, damping: 0.4, stiff: 0.55, base: 1.58, track: 1.22, height: 0.4 } ),
	// Golf GTI of 1979. 110 hp at 6100, 140 Nm at 5000, 9.2 s and 185 km/h are the user's figures, gears and weight published, balance, drag and grip estimated. Stiff at the back, so the tail helps
	matcha: spec({ mass: 840, front: 0.62, idle: 950, redline: 6900, nm: 140, from: 4400, to: 5000, ps: 110, at: 6100, split: 1, inertia: 0.08, loss: 0.89, gears: [3.45, 2.12, 1.44, 1.13, 0.91], axle: 3.89, tyre: 0.28, drag: 0.76, grip: 0.85, rear: 0.96, rate: 1.9, stiff: 0.46, base: 1.68, track: 1, height: 0.28 }),
	// Mercedes-Benz 300 SE Cabriolet
	cabrio: spec( { mass: 1690, front: 0.54, idle: 700, redline: 6000, nm: 249, from: 3000, to: 4200, ps: 170, at: 5400, auto: true, gears: [ 3.98, 2.52, 1.58, 1 ], axle: 3.75, tyre: 0.33, drag: 0.9, grip: 0.8, rear: 0.94, rate: 1.4, base: 1.69, track: 1.04 } ),
	// Ford S-Max 2.0 TDCi
	familie: spec( { abs: true, tc: true, esp: 0.08, mass: 1736, front: 0.57, idle: 800, redline: 4800, nm: 320, from: 1750, to: 2240, ps: 136, at: 4000, split: 1, gears: [ 3.58, 1.95, 1.24, 0.87, 0.7, 0.58 ], axle: 4.06, tyre: 0.33, drag: 0.85, grip: 0.98, rate: 1.8, base: 1.6, track: 1.02, height: 0.32 } ),
	// Mazda CX-5 Skyactiv-D 184 AWD
	kirsche: spec( { abs: true, tc: true, esp: 0.08, mass: 1674, front: 0.58, idle: 800, redline: 5400, nm: 445, from: 1900, to: 2200, ps: 184, at: 4000, split: 0.6, loss: 0.8, gears: [ 3.49, 1.99, 1.45, 1, 0.71, 0.6 ], axle: 4.09, tyre: 0.35, drag: 0.81, grip: 1, rate: 1.8, base: 1.56, track: 1.04, height: 0.34 } ),
	// Roadster with a 5.7 litre V8, 300 hp, 227 km/h and 4.9 s by the user, all the rest estimated: a light car of the sixties, wide tyres, no aids at all
	kobra: spec( { mass: 1070, front: 0.46, idle: 750, redline: 5800, nm: 440, from: 2800, to: 3900, ps: 300, at: 5200, gears: [ 2.32, 1.69, 1.29, 1 ], axle: 2.9, tyre: 0.33, drag: 1.2, grip: 1, rear: 1.03, rate: 2, base: 1.49, track: 1.13, height: 0.25 } ),
	// Mazda RX-8 with 231 hp, tuned: half as much power and torque again, sticky tyres, a tighter differential. Gears as published
	rhabarber: spec( { abs: true, tc: true, esp: 0.15, mass: 1400, front: 0.51, idle: 1050, redline: 9000, nm: 317, from: 5000, to: 6500, ps: 347, at: 8200, inertia: 0.06, gears: [ 3.76, 2.269, 1.645, 1.187, 1, 0.843 ], axle: 4.444, tyre: 0.315, drag: 0.63, grip: 1.15, rear: 0.94, lock: 6, rate: 2.3, base: 1.65, track: 1.09, height: 0.24 } ),
	// Mercedes-AMG GT3
	nachtschicht: spec( { abs: true, tc: true, mass: 1285, front: 0.48, idle: 1000, redline: 7600, nm: 650, from: 4300, to: 5300, ps: 550, at: 7300, inertia: 0.1, gears: [ 2.61, 1.95, 1.56, 1.3, 1.12, 0.99 ], axle: 3.4, tyre: 0.35, drag: 1.09, grip: 1.5, down: [ 650, 200 ], rate: 3.2, base: 1.52, track: 1.13, height: 0.22 } ),
	// Porsche 911 GT3 R
	elfer: spec( { abs: true, tc: true, mass: 1250, front: 0.42, idle: 1200, redline: 9250, nm: 500, from: 5800, to: 7000, ps: 565, at: 8500, inertia: 0.08, gears: [ 2.75, 2, 1.58, 1.31, 1.13, 1 ], axle: 4.07, tyre: 0.35, drag: 1.07, grip: 1.5, rear: 0.9, down: [ 650, 200 ], rate: 3.2, stiff: 0.6, base: 1.46, track: 1.12, height: 0.22 } ),
	// Audi R8 V10 GT RWD, both final drives worked into the gears
	zehner: spec( { abs: true, tc: true, esp: 0.15, mass: 1570, front: 0.4, idle: 900, redline: 8700, nm: 565, from: 6000, to: 7000, ps: 620, at: 8000, inertia: 0.1, gears: [ 3.133, 2.083, 1.576, 1.244, 0.979, 0.785, 0.677 ], axle: 4.893, tyre: 0.34, drag: 0.84, grip: 1.25, rear: 0.95, down: [ 150, 250 ], rate: 2.5, stiff: 0.6, base: 1.66, track: 1.09, height: 0.24 } ),
	// Stock car as on ovals until 2021: 5.9 litre V8, four gears, a rear axle that hardly lets the wheels turn differently. Wheelbase, engine
	// and gearbox as published, all the rest estimated. No aids at all, not even anti-lock brakes
	stockcar: spec( { mass: 1580, front: 0.51, idle: 1100, redline: 9400, nm: 690, from: 6300, to: 7300, ps: 760, at: 8800, inertia: 0.08, gears: [ 2.9, 1.95, 1.37, 1 ], axle: 3.75, tyre: 0.36, drag: 1.1, grip: 1.36, rear: 1, down: [ 700, 290 ], lock: 9, rate: 3, stiff: 0.62, base: 1.79, track: 1.12, height: 0.22 } ),
	// Tesla Model S Plaid
	// Dodge Durango SRT Hellcat. Power, torque, mass, pace and tyres by the user, engine and gearbox those of the ram, final drive, split,
	// braking and grip as published, the rest estimated
	dumango: spec({ abs: true, tc: true, esp: 0.1, mass: 2529, front: 0.54, idle: 700, redline: 6300, nm: 875, from: 3900, to: 4800, ps: 720, at: 6100, auto: true, inertia: 0.18, split: 0.4, gears: [4.71, 3.14, 2.1, 1.67, 1.29, 1, 0.84, 0.67], reverse: 3.3, axle: 3.7, tyre: 0.375, drag: 1.2, grip: 1.05, launch: true, rate: 1.8, stiff: 0.55, base: 1.93, track: 1.11, height: 0.36 }),
	stromer: spec( { abs: true, tc: true, esp: 0.12, mass: 2183, front: 0.48, electric: true, redline: 20000, nm: 1424, ps: 1020, inertia: 0.06, split: 0.4, gears: [ 1 ], axle: 7.56, tyre: 0.35, drag: 0.49, grip: 1.25, rate: 2.2, base: 1.78, track: 1.04, height: 0.24 } ),
	// Ford GT of 2005, supercharged. Torque, power, mass and pace by the user. Nothing but anti-lock brakes, like the real one
	minze: spec( { abs: true, mass: 1600, front: 0.43, idle: 800, redline: 6750, nm: 774, from: 3800, to: 4500, ps: 550, at: 6500, inertia: 0.12, gears: [ 2.61, 1.71, 1.23, 0.94, 0.77, 0.63 ], axle: 3.36, tyre: 0.36, top: 345, drag: 0.72, grip: 1.2, rear: 1.04, rate: 2.4, stiff: 0.6, base: 1.61, track: 1.1, height: 0.22 } ),
	// Dodge Challenger Demon 170. Power by the user, torque, mass and drag as published, gears of its gearbox. bite: how much better the
	// soft back tyres hold when they push than when they steer, the only way to 100 in 1.7 s
	saeure: spec({ abs: true, tc: true, esp: 0.16, mass: 1941, front: 0.56, idle: 800, redline: 6500, nm: 1281, from: 3600, to: 4600, ps: 1076, at: 6500, auto: true, inertia: 0.16, gears: [4.71, 3.14, 2.1, 1.67, 1.29, 1, 0.84, 0.67], reverse: 3.3, axle: 3.09, tyre: 0.37, drag: 0.92, grip: 0.96, rear: 1.04, bite: 3, launch: true, rate: 1.9, stiff: 0.58, base: 1.87, track: 1.12, height: 0.34 }),
	// Corvette ZR1 of 2025. Power, torque, mass, pace, revs and tyres by the user, final drive that of the Z06, downforce as published,
	// gears, balance and grip estimated. bite, launch: see above, the only way to 100 in 2.3 s with two driven wheels
	traube: spec({ abs: true, tc: true, esp: 0.15, mass: 1665, front: 0.4, idle: 850, redline: 8000, nm: 1123, from: 3800, to: 6000, ps: 1080, at: 7000, inertia: 0.08, gears: [2.91, 1.76, 1.22, 0.88, 0.65, 0.51, 0.4, 0.33], axle: 5.56, tyre: 0.35, top: 392, drag: 0.93, grip: 1.25, rear: 1.02, bite: 1.6, launch: true, down: [544, 375], rate: 2.6, stiff: 0.6, base: 1.72, track: 1.13, height: 0.22 }),
};
