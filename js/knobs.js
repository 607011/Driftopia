// Knobs (tracks with knobs): pointed bumps for the wheels of one side. They are part of the ground; a car stands on
// them with its four wheels, not with the one point the ball touches (stand). Without graphics, drawn in world.js.
import { rise, leaning } from './decks.js';

export const KNOBS = {
	wide: 1.5,             // m from the middle to the foot
	high: 0.72,            // m
	tip: 1.35,             // how pointed: 1 is a cone, more has a softer foot
	yank: 6,               // rad/s² towards the side that is higher in front, at full speed
	slow: 0.02,            // share of the speed a front wheel loses
	full: 16,              // m/s from which it hits with full force
	from: 0.08,            // m a wheel has to climb before it counts as a hit
	roll: 1, pitch: 0.8,   // how hard the body is thrown about on its springs, rad/s
	rumble: [ 0.9, 0.7 ],
};
const CELL = 8;   // m, to find those close by
const wheels = [ 0, 0, 0, 0 ];

// def.knobs: [ leg, [ m along the leg, side (right is positive), size ], ... ]
export class Knobs {

	constructor( track, rows = [] ) {

		this.cells = new Map();
		this.list = rows.flatMap( ( [ leg, ...l ] ) => l.map( ( [ m, side, size = 1 ] ) => {

			const s = track.onLeg( { leg, at: 0 } ) + m, p = track.at( s );
			return { s, side, x: p.x - Math.cos( p.yaw ) * side, y: rise( p, side ), z: p.z + Math.sin( p.yaw ) * side, wide: KNOBS.wide * size, high: KNOBS.high * size };

		} ) ).sort( ( a, b ) => a.s - b.s );
		for ( const k of this.list ) for ( let c = Math.floor( k.s / CELL ) - 1; c < Math.floor( k.s / CELL ) + 2; c ++ ) this.cells.set( c, [ ...this.cells.get( c ) || [], k ] );

	}

	near( s ) { return this.cells.get( Math.floor( s / CELL ) ); }

	// How much higher the ground is here. s: roughly where along the course
	at( x, z, s ) {

		let h = 0;
		for ( const k of this.near( s ) || [] ) {

			const d = Math.hypot( x - k.x, z - k.z ) / k.wide;
			if ( d < 1 ) h = Math.max( h, k.high * ( 1 - d ) ** KNOBS.tip );

		}

		return h;

	}

	// The height below the wheels: front left, front right, rear left, rear right
	under( car, x, z, s ) {

		const sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw ), a = car.hull.reach + 0.15, b = car.hull.radius - 0.07;
		for ( let i = 0; i < 4; i ++ ) { const f = i < 2 ? a : - a, r = i % 2 ? b : - b; wheels[ i ] = this.at( x + sin * f - cos * r, z + cos * f + sin * r, s ); }
		return { a, b };

	}

	// g: the ground at x, z. Puts the car on the plane its wheels stand on
	stand( g, car, x, z ) {

		if ( ! this.near( g.s ) || ! g.road ) return g;
		const { a, b } = this.under( car, x, z, g.s ), [ fl, fr, rl, rr ] = wheels, y = g.y - this.at( x, z, g.s );
		if ( ! ( fl || fr || rl || rr ) ) return Object.assign( g, { y } );
		// Slope along the car and to its left, turned into the direction of the road
		const along = ( fl + fr - rl - rr ) / 4 / a, left = ( fl + rl - fr - rr ) / 4 / b, turn = car.yaw - g.roadYaw, sin = Math.sin( turn ), cos = Math.cos( turn );
		const { climb = g.slope * Math.cos( g.yaw - g.roadYaw ), bank = 0 } = g;
		return Object.assign( g, leaning( g.roadYaw, y + ( fl + fr + rl + rr ) / 4, climb + along * cos - left * sin, bank + along * sin + left * cos ) );

	}

	// The same for the axles of a trailer, half: to its wheels, ends: how far they are spread along it. g.tip: how it leans, up on its left
	carry( g, x, z, yaw, half = 0.6, ends = 0.45 ) {

		if ( ! this.near( g.s ) || ! g.road ) return g;
		const sin = Math.sin( yaw ), cos = Math.cos( yaw ), high = ( e ) => Math.max( ...[ - 1, 0, 1 ].map( ( n ) => this.at( x + cos * half * e + sin * ends * n, z - sin * half * e + cos * ends * n, g.s ) ) );
		const l = high( 1 ), r = high( - 1 );
		return Object.assign( g, { y: g.y - this.at( x, z, g.s ) + ( l + r ) / 2, tip: ( l - r ) / 2 / half } );

	}

	// After every step of the physics. car.struck: { side, front, force } of every axle that has just hit one, side is the higher one
	feel( car, dt ) {

		car.struck = null;
		const was = car.knocks, { s } = car.where;
		car.knocks = null;
		if ( ! car.grounded || car.falling || ! this.near( s ) ) return;
		this.under( car, car.x, car.z, s );
		const force = Math.min( 1, car.speed / KNOBS.full ), now = car.knocks = [ 0, 0 ];
		for ( let i = 0; i < 2; i ++ ) {

			const l = wheels[ i * 2 ], r = wheels[ i * 2 + 1 ], front = i ? - 1 : 1;
			if ( ! i ) car.yawRate -= ( r - l ) / KNOBS.high * KNOBS.yank * force * dt;
			if ( Math.max( l, r ) < KNOBS.from ) continue;
			now[ i ] = 1;
			if ( was?.[ i ] ) continue;
			( car.struck ??= [] ).push( { side: Math.sign( r - l ), front, force } );
			if ( ! i ) car.nudge( 0, 0, - car.vx * KNOBS.slow, - car.vz * KNOBS.slow );

		}

	}

}
