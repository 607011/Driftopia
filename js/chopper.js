// The police helicopter of a hunt: after a few minutes it flies straight to the hunted car and never leaves it
// again. It tells the patrol cars where the car is whenever that turns into another street, but only while it can
// see it: under a roof or behind a house its radio stays silent. It neither arrests nor counts as having seen the
// car when that shakes off the police. Without graphics, those are in chopperview.js.
import { STEP } from './car.js';

export const CHOPPER = {
	from: 480,        // s on the clock of the police until it comes
	easy: 120,        // the same in an easy chase
	again: [ 180, 60 ], // s after it was shot down until the next one comes, and in an easy chase
	away: 420,        // m, from so far ahead of the car
	fast: 70,         // m/s at most, faster than any car
	nimble: 1.6,      // how quickly it follows, per second
	round: [ 26, 0.22 ],   // m, circle it flies over the car, rad per second
	high: [ 34, 10 ], // m above the street, m at least above the roofs below
	sight: 160,       // m in which it can make out the car
	look: 6,          // steps between two looks, the walls in between take time
};

export class Chopper {

	// smoke: the fog in the streets, see smoke.js
	constructor( city, smoke = null ) { this.city = city; this.smoke = smoke; this.reset(); }

	// told: the street the patrol cars know about. sees: is the car in view?
	// down: s since a missile hit it. due: when the next one comes
	reset() { Object.assign( this, { here: false, down: 0, due: null, vy: 0, x: 0, z: 0, y: CHOPPER.high[ 0 ], vx: 0, vz: 0, ax: 0, az: 0, yaw: 0, turn: 0, ticks: 0, sees: false, told: null } ); }

	come( car ) {

		const sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
		Object.assign( this, { here: true, down: 0, sees: false, told: null, goal: undefined, y: CHOPPER.high[ 0 ], x: car.x + sin * CHOPPER.away, z: car.z + cos * CHOPPER.away, vx: - sin * CHOPPER.fast, vz: - cos * CHOPPER.fast, yaw: car.yaw + Math.PI, turn: car.yaw } );

	}

	// Can it see the car? Not through a ceiling and not through the houses in between
	spots( car ) {

		return ! car.falling && ! car.sunk && Math.hypot( car.x - this.x, car.z - this.z ) < CHOPPER.sight && this.city.overlooks( this.x, this.z, this.y, car.x, car.z, car.y ) && ! this.smoke?.hides( this, car, this.y, car.y );

	}

	// Shot down (arms.js): it goes round and round and falls out of the sky. fall returns whether that was it
	hit() { Object.assign( this, { down: STEP, sees: false, told: null, vy: 3 } ); }
	fall() {

		this.down += STEP; this.vy -= 8 * STEP;
		this.vx *= 1 - 0.5 * STEP; this.vz *= 1 - 0.5 * STEP; this.ax = this.az = 0;
		this.x += this.vx * STEP; this.y += this.vy * STEP; this.z += this.vz * STEP;
		this.yaw += Math.min( 7, this.down * 5 ) * STEP;
		if ( this.y > this.city.roof( this.x, this.z ) + 0.8 ) return false;
		this.here = false; this.down = 0;
		return true;

	}

	// One step. Returns the name of the street if there is something to report
	step( car ) {

		const [ r, pace ] = CHOPPER.round, [ high, over ] = CHOPPER.high, { city } = this;
		this.ticks ++;
		this.turn += pace * STEP;
		let vx = car.vx + ( car.x + Math.sin( this.turn ) * r - this.x ) * 0.9, vz = car.vz + ( car.z + Math.cos( this.turn ) * r - this.z ) * 0.9;
		const v = Math.hypot( vx, vz ), k = Math.min( 1, CHOPPER.fast / ( v || 1 ) );
		this.ax = ( vx * k - this.vx ) * CHOPPER.nimble; this.az = ( vz * k - this.vz ) * CHOPPER.nimble;
		this.vx += this.ax * STEP; this.vz += this.az * STEP;
		this.x += this.vx * STEP; this.z += this.vz * STEP;
		// Over the roofs, also over those it is about to reach
		if ( this.ticks % CHOPPER.look === 0 ) this.goal = Math.max( high, ...[ 0, 0.7, 1.4, 2.1 ].map( ( t ) => city.roof( this.x + this.vx * t, this.z + this.vz * t ) + over ) );
		this.y += ( ( this.goal ?? high ) - this.y ) * Math.min( 1, 2 * STEP );
		// Nose to the car, or ahead when in a hurry
		const fast = Math.hypot( this.vx, this.vz ) > 22, to = fast ? Math.atan2( this.vx, this.vz ) : Math.atan2( car.x - this.x, car.z - this.z ), off = Math.atan2( Math.sin( to - this.yaw ), Math.cos( to - this.yaw ) );
		this.yaw += off * Math.min( 1, 2 * STEP );

		if ( this.ticks % CHOPPER.look ) return null;
		this.sees = this.spots( car );
		if ( ! this.sees ) return null;
		// On a crossing the car is on both streets, so it counts as turned off only once it has left the old one
		const names = city.named( car.x, car.z );
		if ( ! names.length || names.includes( this.told ) ) return null;
		return this.told = names[ 0 ];

	}

}
