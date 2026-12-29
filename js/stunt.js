// Gymkhana: points against the clock, single player only (tracks with stunt). Out of the garage, collect
// as many points as possible, and back in before the time is up. Rules without graphics: the clock
// (Shift), parking (Parking) and how quickly a feat wears off (Fade). Markings are drawn in airfield.js.

export const STUNT = {
	warn: 30,          // s left from which it is time to head home
	away: 25,          // m from the garage from which coming back ends the run early
	room: [ 11.5, 12 ],   // half width and half length of the garage in m
	bay: [ 2.8, 4.6 ],   // width and length of a parking bay in m
	fit: [ 0.9, 1.3 ],   // m the car may be off the middle, sideways and lengthwise
	askew: 22,         // degrees it may be askew
	still: 0.3,        // s at a standstill until it counts as parked
	backing: 3,        // m in reverse gear right before
	slide: [ 4, 35, 9 ],   // sideways: m/s and degrees it takes, and how many m before the standstill at most
	points: { side: 6000, back: 3000, nose: 400 },   // with a perfect fit, before the combo; half of it if only just in
	look: [ 2, 0.5 ],  // times the points for reversing in while looking back, and the share of the way it takes
	names: { side: 'Drift Parking', back: 'Reverse Parking', nose: 'Parked. How Sensible' },
};

const DEG = 180 / Math.PI, wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

// Seen from p: [ to the right, ahead ] in m
export const seenFrom = ( p, x, z ) => { const dx = x - p.x, dz = z - p.z, s = Math.sin( p.yaw ), c = Math.cos( p.yaw ); return [ dz * s - dx * c, dx * s + dz * c ]; };

export function atHome( track, car ) {

	const [ u, v ] = seenFrom( track.stunt.home, car.x, car.z );
	return Math.abs( u ) < STUNT.room[ 0 ] && Math.abs( v ) < STUNT.room[ 1 ];

}

// The same feat at the same place pays 1, 1/2, 1/3 … so that it is worth driving around
export class Fade {

	constructor() { this.count = new Map(); this.last = null; }

	next( key ) { const n = ( this.count.get( key ) || 0 ) + 1; this.count.set( key, n ); return 1 / n; }

	// The same, but any other place in between makes it worth the full points again
	again( key ) { if ( key !== this.last ) this.count.clear(); this.last = key; return this.next( key ); }

}

// The clock runs from leaving the garage, if there is one: without a time it goes on for ever.
// step returns 'go', 'warn', 'home', 'late' or ''
export class Shift {

	constructor( track ) { this.track = track; this.left = track.stunt.time ?? Infinity; this.running = this.done = this.away = false; }

	step( car, dt ) {

		if ( this.done ) return '';
		const home = atHome( this.track, car );
		if ( ! this.running ) { if ( home ) return ''; this.running = true; return 'go'; }
		if ( this.left === Infinity ) return '';
		const before = this.left, h = this.track.stunt.home;
		this.left = Math.max( 0, this.left - dt );
		if ( Math.hypot( car.x - h.x, car.z - h.z ) > STUNT.away ) this.away = true;
		if ( ! this.left || ( home && this.away && car.speed < 0.5 ) ) { this.done = true; return home ? 'home' : 'late'; }
		return before > STUNT.warn && this.left <= STUNT.warn ? 'warn' : '';

	}

}

export class Parking {

	constructor() { Object.assign( this, { tail: 0, seen: 0, swung: 0, still: 0, last: null } ); }

	// look: is the driver looking back? Returns { kind, fit (0 to 1), look, bay, i } once the car has come to a standstill in a bay
	step( car, dt, look = false ) {

		const { bays } = car.track.stunt || car.track.city, [ fast, deg, reach ] = STUNT.slide;
		const ahead = car.vx * Math.sin( car.yaw ) + car.vz * Math.cos( car.yaw );
		if ( ahead < - 0.3 ) { this.tail += car.speed * dt; if ( look ) this.seen += car.speed * dt; } else if ( ahead > 0.3 ) this.tail = this.seen = 0;
		this.swung = car.grounded && car.speed > fast && Math.abs( car.skid ) * DEG > deg ? reach : Math.max( 0, this.swung - car.speed * dt );
		if ( this.last && Math.hypot( car.x - this.last.x, car.z - this.last.z ) > STUNT.bay[ 1 ] ) this.last = null;

		if ( ! car.grounded || car.speed > 0.5 ) { this.still = 0; return null; }
		if ( this.last ) return null;
		for ( const [ i, bay ] of bays.entries() ) {

			const [ u, v ] = seenFrom( bay, car.x, car.z ), turn = wrap( car.yaw - bay.yaw ), askew = Math.min( Math.abs( turn ), Math.PI - Math.abs( turn ) ) * DEG;   // either way round
			if ( Math.abs( u ) > STUNT.fit[ 0 ] || Math.abs( v ) > STUNT.fit[ 1 ] || askew > STUNT.askew ) continue;
			if ( ( this.still += dt ) < STUNT.still ) return null;
			this.last = bay; this.still = 0;
			const off = Math.max( Math.abs( u ) / STUNT.fit[ 0 ], Math.abs( v ) / STUNT.fit[ 1 ], askew / STUNT.askew );
			const kind = this.swung ? 'side' : this.tail > STUNT.backing ? 'back' : 'nose';
			return { kind, fit: 1 - off, look: kind === 'back' && this.seen >= this.tail * STUNT.look[ 1 ], bay, i };

		}

		this.still = 0;
		return null;

	}

}
