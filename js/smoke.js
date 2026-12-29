// Fog candles against the police (cities, single player; the user's idea): lying about in the streets, picked up and set
// off from the stack like oil. For a few seconds fog pours out of the tail, stays where it is and slowly clears.
// Every cloud takes away a little of the view, so the trail is opaque along its length and thin across it when laid at
// speed, and a wall when the car hardly moves. Without graphics, drawn in smokeview.js.
import { PATH, PASSAGE, away } from './city.js';
import { VEHICLES } from './cars.js';

export const SMOKE = {
	burn: 5,           // s a candle burns
	every: 0.12,       // s between two clouds
	gap: 4,            // m between them at most
	size: [ 1.8, 7.5 ], // radius of a cloud, at first and once it has spread
	grow: 3,           // s that takes
	stay: 30,          // s until it is gone
	fade: 9,           // s of these during which it clears
	dense: 0.27,       // how much of the view one takes through its middle, 1 is all of it
	haze: 0.25,        // the same all around a car, from which on it drives through fog (badges)
	near: 5,           // m, so close anybody sees anything
	grope: 9,          // m/s a patrol car dares inside
	field: 125,        // m, one candle in every square of this size: nobody should have to look for them
	back: 60,          // s until one lies there again
	most: 400,         // clouds at once
};

const spots = new WeakMap();

export class Smoke {

	constructor() { this.reset(); }

	// puffs: { x, y, z, t (age), n }, left: s to burn
	reset() { this.puffs = []; this.left = 0; this.wait = 0; this.last = null; this.n = 0; }

	light() { this.left += SMOKE.burn; }

	// Once per physics step. behind: m from the middle of the car to where it comes out
	step( dt, car, behind = 1.6 ) {

		for ( const p of this.puffs ) p.t += dt;
		while ( this.puffs.length && this.puffs[ 0 ].t > SMOKE.stay ) this.puffs.shift();
		if ( this.left <= 0 || car.falling || car.sunk ) { this.last = null; return; }
		this.left -= dt; this.wait -= dt;
		const x = car.x - Math.sin( car.yaw ) * behind, z = car.z - Math.cos( car.yaw ) * behind, { last } = this;
		if ( last && this.wait > 0 && Math.hypot( x - last.x, z - last.z ) < SMOKE.gap ) return;
		this.wait = SMOKE.every;
		this.puffs.push( this.last = { x, y: car.y + 0.6, z, t: 0, n: this.n ++ } );
		if ( this.puffs.length > SMOKE.most ) this.puffs.shift();

	}

	radius( { t } ) { const [ a, b ] = SMOKE.size, u = Math.min( 1, t / SMOKE.grow ); return a + ( b - a ) * u * ( 2 - u ); }

	// How thick one still is, from 0 to 1
	strength( { t } ) { return Math.max( 0, Math.min( 1, ( SMOKE.stay - t ) / SMOKE.fade ) ); }

	// How much of the view between two places is gone, 1 or more is all of it
	between( ax, ay, az, bx, by, bz ) {

		const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz;
		if ( ! this.puffs.length || l < SMOKE.near ** 2 ) return 0;
		let sum = 0;
		for ( const p of this.puffs ) {

			const u = Math.max( 0, Math.min( 1, ( ( p.x - ax ) * dx + ( p.y - ay ) * dy + ( p.z - az ) * dz ) / l ) ), r = this.radius( p );
			const d = ( p.x - ax - dx * u ) ** 2 + ( p.y - ay - dy * u ) ** 2 + ( p.z - az - dz * u ) ** 2;
			if ( d < r * r ) sum += SMOKE.dense * this.strength( p ) * ( 1 - d / ( r * r ) );

		}

		return sum;

	}

	// Can a car or anything else at a not make out what is at b?
	hides( a, b, ay = 1, by = 1 ) { return this.between( a.x, ay, a.z, b.x, by, b.z ) >= 1; }

	// How much fog there is in a place. From 0.6 on it is impossible to see where one is going
	at( x, z ) {

		let sum = 0;
		for ( const p of this.puffs ) { const d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2, r = this.radius( p ); if ( d < r * r ) sum += SMOKE.dense * this.strength( p ) * ( 1 - d / ( r * r ) ); }
		return sum;

	}

	thick( x, z ) { return this.at( x, z ) >= 0.6; }

}

// m from the middle of a vehicle to its tail
export const tail = ( vehicle ) => 1 + ( VEHICLES[ vehicle ].trailer?.tail || VEHICLES[ vehicle ].hull.reach );

// Items for Loot: candles all over the city, on no map (both the user's wish), one per square, in the street that is closest to its middle
export function candles( city, net ) {

	if ( ! spots.has( net ) ) spots.set( net, spread( city, net ) );
	return spots.get( net ).map( ( [ x, z ] ) => ( { kind: 'smoke', s: 0, x, y: 0.95, z, gone: 0, back: SMOKE.back } ) );

}

function spread( city, net ) {

	const [ x0, x1, z0, z1 ] = city.area, best = new Map(), nx = Math.round( ( x1 - x0 ) / SMOKE.field ), nz = Math.round( ( z1 - z0 ) / SMOKE.field ), w = ( x1 - x0 ) / nx, h = ( z1 - z0 ) / nz;
	for ( const s of city.streets ) if ( ! ( s.flags & ( PATH | PASSAGE ) ) && s.kind !== 'pedestrian' ) for ( let i = 1; i < s.P.length; i ++ ) {

		const [ a, b ] = [ s.P[ i - 1 ], s.P[ i ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		for ( let u = 0; u < l; u += 6 ) {

			const x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l, z = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l, k = Math.floor( ( x - x0 ) / w ), j = Math.floor( ( z - z0 ) / h );
			if ( x < x0 + 15 || x > x1 - 15 || z < z0 + 15 || z > z1 - 15 || Math.hypot( x - city.start.x, z - city.start.z ) < 40 ) continue;
			const key = k * 1000 + j, d = Math.hypot( x - x0 - ( k + 0.5 ) * w, z - z0 - ( j + 0.5 ) * h );
			if ( best.get( key )?.d <= d || ! roomy( city, net, x, z ) ) continue;
			best.set( key, { d, at: [ x, z ] } );

		}

	}

	return [ ...best.values() ].map( ( q ) => q.at );

}

// Firm ground under the open sky within reach of the police, off the tracks, the bridges and the ramps
function roomy( city, net, x, z ) {

	if ( city.house( x, z ) || city.ceiling( x, z ) < 99 || city.railed( x, z, 2 ) || city.yard( x, z, 3 ) || city.jump( x, z ) || city.wet( x, z ) || city.shop( x, z, - 6 ) ) return false;
	if ( [ ...city.around( x, z, 3 ) ].some( ( o ) => o.to > 0 && away( x, z, o.a, o.b ) < 1.5 ) ) return false;
	return net.around( x, z, 40 ).some( ( n ) => n.part === net.main && net.clear( n.x, n.z, x, z, 1 ) );

}
