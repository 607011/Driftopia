// Sugar shock: a secret mode of the Candy Buggy, absurdly fast (the user's idea and figures: 450 km/h at most, 0 to 100 in
// 1.99 s, in the seconds of the data sheets, see figures.js). Switched on and off by the classic code of the eighties while driving.
// Nothing counts meanwhile. Without graphics.
import { TUNING } from './setup.js';
import { REAL } from './specs.js';

export const SHOCK = {
	vehicle: 'buggy', why: 'sugar shock',
	code: [ 'up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a' ],
	patience: 2,      // s from one press to the next
	// cap: km/h, whatever pushes: nitro, rockets, strips or a hill
	set: { topSpeed: 460, accel: 1.337, torque: 4, cap: 450, grip: 7, friction: 3.5, downforce: 20, steer: 2.7, steerResponse: 7, brakeForce: 22, nitroSpeed: 1, nitroPush: 14 },
	// Realistic physics: four driven wheels, or it would only spin them
	real: { ...REAL.buggy, split: 0.5, grip: 1.605, rear: 1.02, drag: 0.6, down: [ 700, 200 ], inertia: 0.06, rate: 3, nm: 1500, ps: 2400, gears: [ 2.6, 1.8, 1.3, 1, 0.8 ], axle: 2, top: 460, torque: [ [ 800, 1300 ], [ 2000, 2100 ], [ 5300, 2100 ], [ 6000, 1900 ], [ 6180, 0 ] ] },
	// What the patrol cars go by instead (hunt.js): the car as it usually is, or they would be just as mad
	meek: { topSpeed: TUNING.topSpeed, accel: TUNING.accel, power: Math.max( ...REAL.buggy.torque.map( ( [ rpm, nm ] ) => rpm * nm ) ) / 7022 / REAL.buggy.mass },
	gears: 2.4,       // the sound: so much longer than usual
};

// Waits for the code. press returns true once it is complete
export class Code {

	constructor( code = SHOCK.code ) { this.code = code; this.keys = []; this.last = 0; }

	press( key, now ) {

		if ( now - this.last > SHOCK.patience ) this.keys.length = 0;
		this.last = now;
		this.keys.push( key );
		if ( this.keys.length > this.code.length ) this.keys.shift();
		if ( this.keys.length < this.code.length || this.keys.some( ( k, i ) => k !== this.code[ i ] ) ) return false;
		this.keys.length = 0;
		return true;

	}

}
