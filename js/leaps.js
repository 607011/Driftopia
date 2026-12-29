// Jumps across the rivers of a city (jumps in the track data): points for landing dry on the other side, more for
// distance and speed, and for a patrol car that tries the same and falls in. Without graphics.
import { Fade } from './stunt.js';

export const LEAPS = {
	base: 3000, far: 80, speed: 60,   // points for a jump, for every m from the lip to the landing, and for every m/s at take-off
	nitro: 0.3,
	soggy: 10000,      // for a patrol car that goes for a swim
	after: 8,          // s after take-off at most
	near: 45,          // m from the lip at most
};

export class Leaps {

	constructor( city ) { this.city = city; this.reset(); }

	// ramp: the one the car is on, air: the jump under way, last: the one before, for those who follow
	reset() { this.ramp = this.air = this.last = null; this.wet = new Set(); this.fades = new Fade(); }

	// Once per physics step. cops: patrol cars on the road or in the river, crowd: how many of them are watching (hunt.js).
	// Returns { points, far, kmh, n, crowd } after a jump, { soggy, points } for a patrol car in the water. The same
	// ramp pays a half the second time and so on, until another one was jumped
	step( dt, car, crowd = 0, cops = [] ) {

		const { last } = this, over = car.event || car.falling || car.sunk || car.y < - 1;
		if ( last ) last.t += dt;
		for ( const c of cops ) if ( ! c.sunk ) this.wet.delete( c ); else if ( ! this.wet.has( c ) ) {

			this.wet.add( c );
			if ( last && ! over && last.t < LEAPS.after && Math.hypot( c.car.x - last.j.x, c.car.z - last.j.z ) < LEAPS.near ) return { soggy: true, points: LEAPS.soggy };

		}

		if ( over ) { this.ramp = this.air = null; return null; }
		const { air } = this;
		if ( ! car.grounded ) {

			if ( air ) air.crowd = Math.max( air.crowd, crowd );
			else if ( this.ramp && this.beyond( this.ramp, car ) > - 1 ) { this.air = { j: this.ramp, speed: car.speed, crowd }; this.last = { j: this.ramp, t: 0 }; }
			return null;

		}

		this.ramp = car.where.jump || null; this.air = null;
		if ( ! air ) return null;
		const { j } = air, far = this.beyond( j, car );
		if ( far < 3 || ! this.crossed( j, car ) ) return null;
		const i = this.city.jumps.indexOf( j ), share = this.fades.again( i );
		return { i, far, kmh: Math.round( air.speed * 9 ), n: Math.round( 1 / share ), crowd: air.crowd, points: ( LEAPS.base + LEAPS.far * far + LEAPS.speed * air.speed ) * share * 2 ** air.crowd };

	}

	// m past the lip, the way it throws
	beyond( j, { x, z } ) { return ( x - j.x ) * Math.sin( j.yaw ) + ( z - j.z ) * Math.cos( j.yaw ); }

	// Is there a river between the lip and the car?
	crossed( j, { x, z } ) { for ( let u = 0.05; u < 1; u += 0.05 ) if ( this.city.sinks( j.x + ( x - j.x ) * u, j.z + ( z - j.z ) * u ) ) return true; return false; }

}
