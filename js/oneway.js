// One-way streets of a city, as signposted in the map: every metre driven against the traffic pays far more than
// an ordinary one, and signs say where that begins (both the user's ideas). Without graphics, drawn in cityview.js.
import { Grid, PATH, ONEWAY, away } from './city.js';

export const WRONG = {
	pay: 100,          // points per metre, instead of 1
	turn: 0.7,         // cosine of the angle between car and street, more across does not count
	rest: 1.5,         // s without a metre until the next stretch begins
	sharp: 0.7,        // cosine: whoever would have to turn more than this to get in needs no sign
	beside: [ 0.6, 0.2, - 0.4 ], deep: 9,   // m from the edge of the road to the post, the first one with room, m further in at most
	high: 2.3,         // m, the middle of the sign
	topple: 0.25,      // s until a sign lies on the ground
};

export class OneWay {

	constructor( city ) { Object.assign( this, { city, signs: [], near: new Grid() } ); this.place(); this.reset(); }

	// from: where the car was a step ago, far: m of the stretch under way. moved: signs have to be drawn again
	reset() { for ( const q of this.signs ) q.down = 0; this.moved = true; this.was = new Map(); this.fresh = 0; this.from = null; this.far = 0; this.idle = 0; }

	// How much of the way (dx, dz), which is l m long, goes against the only allowed direction at (x, z), from 0 to 1.
	// Where a street for both directions crosses, or another one-way street goes along, nobody is wrong
	against( x, z, dx, dz, l = Math.hypot( dx, dz ) ) {

		let most = 0;
		for ( const { a, b, half, street } of this.city.roads.at( x, z ) ) {

			if ( street.flags & PATH || away( x, z, a, b ) > half ) continue;
			if ( ! ( street.flags & ONEWAY ) ) return 0;
			const c = ( dx * ( b[ 0 ] - a[ 0 ] ) + dz * ( b[ 1 ] - a[ 1 ] ) ) / ( l * Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1 );
			if ( c > WRONG.turn ) return 0;
			most = Math.max( most, - c );

		}

		return most < WRONG.turn ? 0 : most;

	}

	// Once per physics step: m driven against the traffic, measured along the street. It goes by where the car moves, not
	// by where its nose points, so reversing counts as well
	step( dt, car ) {

		const { from } = this, lost = car.falling || car.event || car.sunk || car.y < - 1;
		this.from = lost ? null : { x: car.x, z: car.z };
		if ( ( this.idle += dt ) > WRONG.rest ) this.far = 0;
		if ( lost || ! from ) return 0;
		const dx = car.x - from.x, dz = car.z - from.z, l = Math.hypot( dx, dz );
		if ( l < 0.01 || l > 4 ) return 0;   // standing, or put somewhere else
		const m = l * this.against( car.x, car.z, dx, dz, l );
		if ( m ) { this.far += m; this.idle = 0; }
		return m;

	}

	// The signs "no entry": { x, z, yaw (where the face looks), down: s since it was run over, fall: which way it lies }.
	// They stand on both sides wherever a car could turn into a one-way street from the wrong end
	place() {

		const { city } = this, key = ( p ) => p.join(), at = new Map(), roads = city.streets.filter( ( s ) => ! ( s.flags & PATH ) && s.kind !== 'pedestrian' && s.kind !== 'track' );
		for ( const s of roads ) s.P.forEach( ( p, i ) => { const k = key( p ); if ( ! at.has( k ) ) at.set( k, [] ); at.get( k ).push( { s, i } ); } );
		const way = ( a, b ) => { const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l, l ]; };
		for ( const s of roads ) if ( s.flags & ONEWAY ) for ( let i = 1; i < s.P.length; i ++ ) {

			// Whoever arrives here on another street and need not turn round to get into this one
			const [ ux, uz ] = way( s.P[ i - 1 ], s.P[ i ] ), here = at.get( key( s.P[ i ] ) ).filter( ( o ) => o.s !== s && o.s.kind !== 'service' );
			const from = here.filter( ( { s: { P, flags }, i: k } ) => [ k > 0 && P[ k - 1 ], ! ( flags & ONEWAY ) && k < P.length - 1 && P[ k + 1 ] ].some( ( q ) => { if ( ! q ) return false; const [ x, z ] = way( q, P[ k ] ); return x * ux + z * uz < WRONG.sharp; } ) );
			if ( ! from.length ) continue;
			// Beyond the crossing street, or as far as it takes to find room for the post
			for ( const e of [ 1, - 1 ] ) for ( const beside of WRONG.beside ) {

				const before = this.signs.length;
				let d = Math.max( ...from.map( ( o ) => o.s.width / 2 ) ) + 0.8, most = d + WRONG.deep, k = i;
				for ( ; d < most; d += 0.8 ) {

					let left = d; k = i;
					while ( k > 1 && left > way( s.P[ k - 1 ], s.P[ k ] )[ 2 ] ) left -= way( s.P[ k - 1 ], s.P[ k -- ] )[ 2 ];
					const a = s.P[ k - 1 ], b = s.P[ k ], [ vx, vz, l ] = way( a, b );
					if ( left > l ) break;
					const off = ( s.width / 2 + beside ) * e, x = b[ 0 ] - vx * left + vz * off, z = b[ 1 ] - vz * left - vx * off;
					if ( ! this.fits( x, z, s ) ) continue;
					const sign = { i: this.signs.length, x, z, yaw: Math.atan2( vx, vz ), down: 0, fall: 0 };
					this.signs.push( sign ); this.near.add( sign, [ x, x, z, z ] );
					break;

				}

				if ( this.signs.length > before ) break;

			}

		}

	}

	// own: the street it belongs to, in narrow ones it may stand on the edge
	fits( x, z, own ) {

		const { city } = this, [ x0, x1, z0, z1 ] = city.area;
		if ( x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1 || city.wet( x, z ) || city.railed( x, z, 1.8 ) || city.yard( x, z, 0.5 ) || city.shop( x, z, - 1 ) || city.ceiling( x, z ) < 99 ) return false;
		if ( [ [ 0.45, 0.45 ], [ 0.45, - 0.45 ], [ - 0.45, 0.45 ], [ - 0.45, - 0.45 ] ].some( ( [ a, b ] ) => city.house( x + a, z + b ) ) ) return false;
		if ( city.roads.at( x, z ).some( ( o ) => o.street !== own && ! ( o.street.flags & PATH ) && away( x, z, o.a, o.b ) < o.half - ( o.street.name && o.street.name === own.name ? 0.5 : - 0.3 ) ) ) return false;
		return ! [ ...city.lamps.near.around( x - 1, x + 1, z - 1, z + 1 ), ...this.near.around( x - 2, x + 2, z - 2, z + 2 ) ].some( ( o ) => Math.hypot( o.x - x, o.z - z ) < 1 ) && ! city.lights.lines.some( ( l ) => Math.hypot( l.pole[ 0 ] - x, l.pole[ 1 ] - z ) < 1 );

	}

	// Any car knocks them over, they do not slow it down. Returns those just hit, by: index of the car
	knock( dt, cars ) {

		const hit = [];
		for ( const c of cars ) if ( c.speed > 1 && ! c.falling ) for ( const q of this.near.around( c.x - 3, c.x + 3, c.z - 3, c.z + 3 ) ) {

			if ( q.down ) continue;
			const dx = q.x - c.x, dz = q.z - c.z, s = Math.sin( c.yaw ), k = Math.cos( c.yaw );
			if ( Math.abs( dx * s + dz * k ) < c.hull.reach + c.hull.radius && Math.abs( dx * k - dz * s ) < c.hull.radius && Math.abs( c.y ) < 3 ) { q.down = 1e-6; q.fall = Math.atan2( c.x - ( this.was.get( c )?.x ?? c.x - s ), c.z - ( this.was.get( c )?.z ?? c.z - k ) ); this.fresh ++; q.by = cars.indexOf( c ); hit.push( q ); }

		}

		for ( const c of cars ) this.was.set( c, { x: c.x, z: c.z } );
		for ( const q of this.signs ) if ( q.down && q.down < 1 ) { q.down = Math.min( 1, q.down + dt / WRONG.topple ); this.moved = true; }
		return hit;

	}

}
