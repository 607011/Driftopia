// Car tuning: sliders, presets and suspension.
import { KNOBS } from './knobs.js';
import { Trailer } from './trailer.js';

// Vehicles (cars.js) override the base values.
export const TUNING = {
	topSpeed: 180,      // km/h on the flat
	accel: 1.5,         // how quickly the engine responds to the throttle
	torque: 0,          // extra thrust in m/s² from a standstill, fades towards top speed (electric motor)
	thrust: 0,          // jet engine: thrust in m/s² once spooled up, needs no grip and works in the air, fades towards top speed
	brake: 8,           // how quickly drive fades when braking
	brakeForce: 6,      // braking force in m/s² with the pedal fully pressed
	steer: 2.7,         // steering rate
	steerResponse: 5,
	rack: 1,            // share of the steering left on ovals, where it only takes a little: finer on the stick
	grip: 4,            // higher = less sliding, top speed stays the same
	claws: 0,           // the grip on sand, grass, rubble and snow instead, for knobbly tyres; 0 = as on tarmac
	friction: 5,        // grip limit of the tyre; noticeable from about 1, below that it is ice
	downforce: 0,       // downforce in m/s² at 180 km/h, grows quadratically
	gravity: 1.5,       // lower = longer jumps
	airSteer: 0.45,     // steering effect in the air
	nitroSpeed: 1.32,   // factor applied to top speed
	nitroPush: 9,       // thrust in m/s²
	nitroTime: 2.4,     // seconds with a full tank; 0 = no nitro on board
	nitroRefill: 16,    // seconds until full, just like that
	nitroDrift: 5,      // seconds until full while sliding
	cap: 0,             // km/h nothing gets the car beyond, whatever pushes; 0 = no limit (shock.js)
	hillDrag: 1.3,      // extra braking effect of slopes
	offroad: 1.8,       // how much the terrain beside the road slows the car down
	fallTime: 1.6,      // seconds from falling off to being reset
	springRate: 2.6,    // spring stiffness as natural frequency in Hz
	springDamping: 0.35, // 0 = bounces forever, 1 = not at all
	travel: 1,          // factor applied to the suspension travel
};

// Wet road: factors applied to the driving values, see rain.js for the look
export const WET = { grip: 0.7, brakeForce: 0.6, steerResponse: 0.85 };

// Snow: the same for tracks with snow, and for any other when it snows
export const SNOW = { grip: 0.78, brakeForce: 0.75, steerResponse: 0.95 };

// Oil, or hit by a missile: for as long as the car spins (arms.js)
export const OILY = { grip: 0.3, brakeForce: 0.15, steerResponse: 0.3 };

const BASE = { ...TUNING };

export const PRESETS = {
	original: { name: 'Stock', set: {} },
	grip: { name: 'Grip', set: { grip: 7.5, friction: 2.5, downforce: 14, steer: 2.5, brakeForce: 9, springRate: 4.6, springDamping: 0.6 } },
	drift: { name: 'Drift', set: { grip: 2.9, steer: 3.1, accel: 1.8, springRate: 1.9, springDamping: 0.25 } },
	eis: { name: 'Ice', set: { grip: 2.6, friction: 1.4, downforce: 2, steer: 2.5, brakeForce: 2, hillDrag: 0.1, springRate: 2.2 } },
};

// Vehicle values, with the preset applied relative to the base value
export function setupValues( vehicleSet, preset ) {

	const v = { ...BASE, ...vehicleSet };
	for ( const [ k, x ] of Object.entries( PRESETS[ preset ].set ) ) v[ k ] = BASE[ k ] ? v[ k ] * x / BASE[ k ] : v[ k ] + x;
	for ( const [ k, , min, max ] of SLIDERS ) v[ k ] = Math.min( max, Math.max( min, v[ k ] ) );
	return v;

}

// Garage sliders: [ key, name, min, max, step, unit ]
export const SLIDERS = [
	[ 'topSpeed', 'Top speed', 100, 400, 5, ' km/h' ],
	[ 'accel', 'Acceleration', 0.6, 3, 0.1, '' ],
	[ 'brakeForce', 'Brake force', 0, 15, 0.5, '' ],
	[ 'steer', 'Steering', 1.5, 4.5, 0.1, '' ],
	[ 'grip', 'Grip', 2, 10, 0.1, '' ],
	[ 'friction', 'Friction', 0.6, 5, 0.05, '' ],
	[ 'downforce', 'Downforce', 0, 25, 1, '' ],
	[ 'gravity', 'Gravity', 0.6, 3, 0.1, '' ],
	[ 'nitroPush', 'Nitro thrust', 0, 25, 1, '' ],
	[ 'springRate', 'Spring rate', 1, 7, 0.1, ' Hz' ],
	[ 'springDamping', 'Damping', 0.05, 1.2, 0.05, '' ],
];

// Loose load on the roof (the ice cream truck's cone, at half the swing the citrus bus's lemon): a soft spring at the foot of the cone and
// a second one below each scoop, which lags behind the cone. Angles in rad, frequencies in Hz.
export const WOBBLE = {
	cone: { rate: 1.5, damping: 0.13, lean: 0.03, limit: 0.44 },    // lean: rad per m/s² when held steadily
	scoop: { rate: 2.3, damping: 0.12, lean: 0.006, limit: 0.26, lag: 0.5 },   // lag: how much it resists the cone's swing
	whip: { rate: 1.35, damping: 0.07, lean: 0.06, limit: 1.1 },   // the aerials of Dune Praline and Hellcandy Ram: total bend from foot to tip
	lash: { rate: 3.1, damping: 0.09, lean: 0, limit: 0.8, lag: 0.35 },   // its upper half trails behind
	squash: { rate: 2.6, damping: 0.16, lean: 0.006, limit: 0.24 }, // stretch and squash, as a share of the height
};

// Visible suspension: three damped springs for heave, pitch and roll,
// driven by the car's real accelerations. Purely visual.
const clamp = ( v, m ) => Math.min( m, Math.max( - m, v ) );

export class Suspension {

	constructor( trailer ) { this.tow( trailer ); this.reset(); }

	// Hitch up a trailer (see trailer.js) or none
	tow( spec ) { this.trailer = spec ? new Trailer( spec ) : null; }

	reset() { this.trailer?.reset(); Object.assign( this, { y: 0, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, along: 0, side: 0, up: 0, last: null } ); this.load = { cone: [ 0, 0 ], vc: [ 0, 0 ], scoop: [ 0, 0 ], vs: [ 0, 0 ], whip: [ 0, 0 ], vw: [ 0, 0 ], lash: [ 0, 0 ], vl: [ 0, 0 ], squash: 0, vq: 0 }; }

	step( car, dt ) {

		this.trailer?.step( car, dt );
		const sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw ), l = this.last;
		this.last = [ car.vx, car.vy, car.vz ];
		if ( ! l ) return;

		// Accelerations in the car's frame, smoothed
		const ax = ( car.vx - l[ 0 ] ) / dt, ay = ( car.vy - l[ 1 ] ) / dt, az = ( car.vz - l[ 2 ] ) / dt, k = 1 - Math.exp( - 14 * dt );
		this.along += ( clamp( ax * sin + az * cos, 30 ) - this.along ) * k;
		this.side += ( clamp( - ax * cos + az * sin, 30 ) - this.side ) * k;   // right is positive
		this.up += ( ( car.grounded ? clamp( ay, 25 ) : - 12 ) - this.up ) * k;
		if ( car.landed ) this.vy -= Math.min( 2.4, 1 + car.landed * 1.6 );

		// One wheel hits a knob: that corner goes up
		for ( const k of car.struck || [] ) { this.vr -= k.side * KNOBS.roll * k.force; this.vp -= k.front * KNOBS.pitch * k.force; }
		const T = car.tuning, w = Math.PI * 2 * T.springRate, d = 2 * T.springDamping * w;
		const spring = ( x, v, force, limit ) => {

			v += ( - w * w * x - d * v + force ) * dt;
			x += v * dt;
			if ( Math.abs( x ) > limit ) { x = clamp( x, limit ); v *= - 0.2; }   // end stop
			return [ x, v ];

		};

		[ this.y, this.vy ] = spring( this.y, this.vy, - this.up * 0.9, 0.17 * T.travel );
		[ this.pitch, this.vp ] = spring( this.pitch, this.vp, - this.along * 1.7, 0.16 * Math.sqrt( T.travel ) );
		[ this.roll, this.vr ] = spring( this.roll, this.vr, - this.side * 1.9, 0.2 * Math.sqrt( T.travel ) );
		// On four wheels the springs are real, see chassis.js
		if ( car.chassis ) { const { h, p, l } = car.chassis; this.y = h; this.pitch = p; this.roll = l; this.vy = this.vp = this.vr = 0; }
		this.wobble( car, dt );

	}

	// Only the load, along [ 0 ] and across [ 1 ]. Same signs as pitch and roll: it leans away from the acceleration
	wobble( car, dt ) {

		const o = this.load, { cone, scoop, whip, lash, squash } = WOBBLE;
		const swing = ( x, v, S, a, extra = 0 ) => {

			const w = Math.PI * 2 * S.rate, pull = - w * w * ( x + a * S.lean ) - 2 * S.damping * w * v + extra;
			v += pull * dt; x += v * dt;
			if ( Math.abs( x ) > S.limit ) { x = clamp( x, S.limit ); v *= - 0.3; }
			return [ x, v, pull ];

		};

		[ this.along, this.side ].forEach( ( a, i ) => {

			let pull;
			[ o.cone[ i ], o.vc[ i ], pull ] = swing( o.cone[ i ], o.vc[ i ], cone, a );
			[ o.scoop[ i ], o.vs[ i ] ] = swing( o.scoop[ i ], o.vs[ i ], scoop, a, - pull * scoop.lag );
			[ o.whip[ i ], o.vw[ i ], pull ] = swing( o.whip[ i ], o.vw[ i ], whip, a );
			[ o.lash[ i ], o.vl[ i ] ] = swing( o.lash[ i ], o.vl[ i ], lash, a, - pull * lash.lag );

		} );
		if ( car.landed ) o.vw[ 0 ] += Math.min( 5, 2 + car.landed * 2 );   // whips forwards on landing
		if ( car.landed ) o.vq -= Math.min( 4, 1.5 + car.landed * 2 );
		[ o.squash, o.vq ] = swing( o.squash, o.vq, squash, this.up );

	}

}
