// Orgone mode: free energy for the electric Formula Fizz, a secret (the user's idea): once round the d-pad (up, right, down,
// left) within a second at 200 km/h or more, and the tank never runs dry again until the run starts over. Nothing counts
// from then on, except for a secret badge. Without graphics.

export const ORGONE = {
	vehicle: 'formel', why: 'free energy',
	code: [ 'up', 'right', 'down', 'left' ],
	within: 1,        // s from the first press to the last
	least: 200,       // km/h
	colors: [ '#2340ff', '#8fb4ff' ],   // flames, outside and inside
	glow: '#7fb2ff', beat: 1.3,         // the haze around the car, times per s it swells
};

// Waits for one turn round the d-pad. press returns true once it is complete
export class Whirl {

	constructor() { this.last = []; }

	press( key, now ) {

		const { code, within } = ORGONE;
		this.last.push( { key, now } );
		if ( this.last.length > code.length ) this.last.shift();
		if ( this.last.length < code.length || this.last.some( ( q, i ) => q.key !== code[ i ] ) || now - this.last[ 0 ].now > within ) return false;
		this.last.length = 0;
		return true;

	}

}

// Is this the right car, and fast enough?
export const charged = ( vehicle, car ) => vehicle === ORGONE.vehicle && ! car.orgone && ! car.falling && car.speed * 9 >= ORGONE.least;
