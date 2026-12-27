// Bridges of a city that are meant for walkers and cyclists only: driving across pays, more so at speed, and double for
// every patrol car that watches. Which ones there are comes from the map. Without graphics.
import { PATH, BRIDGE, away } from './city.js';
import { Fade } from './stunt.js';

export const FOOT = {
	base: 2000, speed: 120,   // points for a crossing, and for every m/s on top (average pace)
	nitro: 0.15,
	least: 8,          // m of water, anything less is no bridge worth mentioning
	apart: 6,          // m from the edge of a road bridge, closer than that it is only its pavement
};

export class Footbridges {

	// list: { a, b (where the water begins and ends), x, z (middle), yaw, long, half }
	constructor( city ) {

		this.city = city; this.list = [];
		const roads = city.streets.filter( ( s ) => s.flags & BRIDGE && ! ( s.flags & PATH ) );
		for ( const s of city.streets ) if ( ( s.flags & ( PATH | BRIDGE ) ) === ( PATH | BRIDGE ) ) {

			const a = s.P[ 0 ], b = s.P.at( - 1 ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), at = ( u ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l ];
			// A little beyond its ends as well, some are drawn too short
			let from = Infinity, to = 0;
			for ( let u = - 4; l > 1 && u <= l + 4; u += 0.25 ) if ( city.wet( ...at( u ) ) ) { from = Math.min( from, u ); to = u; }
			if ( ! ( to - from >= FOOT.least ) ) continue;
			const p = at( from ), q = at( to ), [ x, z ] = at( ( from + to ) / 2 );
			if ( roads.some( ( r ) => r.P.some( ( c, i ) => i && away( x, z, r.P[ i - 1 ], c ) < ( r.width + s.width ) / 2 + FOOT.apart ) ) ) continue;
			this.list.push( { a: p, b: q, x, z, yaw: Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), long: to - from, half: s.width / 2 } );

		}

		this.reset();

	}

	// on: the crossing under way, { f, end: 1 or - 1 where it began, t, crowd }
	reset() { this.on = null; this.fades = new Fade(); }

	// Once per physics step. crowd: patrol cars watching, see hunt.js. Returns the crossing that was just completed. The same
	// bridge pays a half the second time, a third the third time and so on, until another
	// one was crossed
	step( dt, car, crowd = 0 ) {

		const { on } = this, f = on?.f || this.list.find( ( f ) => Math.hypot( car.x - f.x, car.z - f.z ) < f.long / 2 + 1 );
		if ( ! f ) return null;
		const sin = Math.sin( f.yaw ), cos = Math.cos( f.yaw ), dx = car.x - f.x, dz = car.z - f.z, s = dx * sin + dz * cos, off = Math.abs( dx * cos - dz * sin ) > f.half + 1.5 || car.falling || car.event || car.y < - 1 || car.y > 3;
		if ( off ) { this.on = null; return null; }
		if ( ! on ) { if ( Math.abs( s ) < f.long / 2 ) this.on = { f, end: Math.abs( s ) > f.long / 2 - 3 ? Math.sign( s ) : 0, t: 0, crowd }; return null; }   // end 0: did not come from the bank
		on.t += dt; on.crowd = Math.max( on.crowd, crowd );
		if ( Math.abs( s ) < f.long / 2 ) return null;
		this.on = null;
		if ( ! on.end || Math.sign( s ) === on.end ) return null;
		const i = this.list.indexOf( f ), share = this.fades.again( i ), pace = f.long / on.t;
		return { i, n: Math.round( 1 / share ), crowd: on.crowd, kmh: Math.round( pace * 9 ), points: ( FOOT.base + FOOT.speed * pace ) * share * 2 ** on.crowd };

	}

}
