// Knobs (tracks with knobs): pointed bumps so small that they catch a single wheel. The ball of the car never feels
// them, only the wheels do: one jumps up, the car leans and is yanked to that side. Without graphics, drawn in world.js.
import { rise } from './decks.js';

export const KNOBS = {
	wide: 0.5,             // m from the middle to the foot
	high: 0.24,            // m
	yank: 0.75,            // rad/s towards the side of the wheel, at full speed
	slow: 0.02,            // share of the speed a front wheel loses
	full: 16,              // m/s from which it hits with full force
	roll: 1.5, pitch: 0.8, // how hard the body is thrown about, rad/s
	rumble: [ 0.9, 0.7 ],
};

// def.knobs: [ leg, [ m along the leg, side (right is positive), size ], ... ]
export class Knobs {

	constructor( track, rows = [] ) {

		this.list = rows.flatMap( ( [ leg, ...l ] ) => l.map( ( [ m, side, size = 1 ] ) => {

			const s = track.onLeg( { leg, at: 0 } ) + m, p = track.at( s );
			return { s, side, x: p.x - Math.cos( p.yaw ) * side, y: rise( p, side ), z: p.z + Math.sin( p.yaw ) * side, wide: KNOBS.wide * size, high: KNOBS.high * size };

		} ) ).sort( ( a, b ) => a.s - b.s );

	}

	// How much higher the ground is here for a wheel. s: roughly where along the course
	at( x, z, s ) {

		for ( const k of this.list ) {

			if ( Math.abs( k.s - s ) > 5 ) continue;
			const d = Math.hypot( x - k.x, z - k.z ) / k.wide;
			if ( d < 1 ) return k.high * ( 1 - d ) * ( 1 + d * 0.6 );

		}

		return 0;

	}

	// After every step of the physics. car.struck: { side, front, force } of the wheels that have just hit one
	feel( car ) {

		car.struck = null;
		const was = car.knocks || [ 0, 0, 0, 0 ], now = car.knocks = [ 0, 0, 0, 0 ], { s } = car.where;
		if ( ! car.grounded || car.falling || ! this.list.some( ( k ) => Math.abs( k.s - s ) < 5 ) ) return;
		const sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw ), a = car.hull.reach + 0.15, b = car.hull.radius - 0.07, force = Math.min( 1, car.speed / KNOBS.full );
		for ( let i = 0; i < 4; i ++ ) {

			const front = i < 2 ? 1 : - 1, side = i % 2 ? 1 : - 1;
			now[ i ] = this.at( car.x + sin * a * front - cos * b * side, car.z + cos * a * front + sin * b * side, s );
			if ( ! now[ i ] || was[ i ] ) continue;
			( car.struck ??= [] ).push( { side, front, force } );
			if ( front < 0 ) continue;
			car.yawRate -= side * KNOBS.yank * force;
			car.nudge( 0, 0, - car.vx * KNOBS.slow, - car.vz * KNOBS.slow );

		}

	}

}
