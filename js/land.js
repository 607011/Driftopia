// Open country around a town (cities whose data have built, woods, brooks …, see tools/osm2city.mjs): fields, woods
// with their trees, tracks, streams, railway, power lines, closed roads. Without graphics, drawn in landview.js.
import { BRIDGE, PATH, Grid, away, shape, unpack, within } from './city.js';

export const LAND = {
	field: 0.35,      // share of the usual drag on fields and meadows and in the woods
	track: 0.1,       // the same on dirt tracks and footpaths
	tree: 10,         // m from one tree to the next, roughly
	clear: 1.7,       // m without trees beside every way
	deep: 4,          // m, streams at least this wide are rivers, all others are just painted ditches
	mast: [ 4.6, 27 ],   // m, foot and height of a power mast
	bar: [ 0.5, 1.2 ],   // m, thickness and height of what closes a road
	side: 8,          // m it reaches beyond the road on either side
	loose: new Set( [ 'track', 'path', 'footway', 'cycleway', 'steps', 'bridleway' ] ),
};

const seeded = ( n ) => () => ( n = ( n * 16807 ) % 2147483647 ) / 2147483647;

// A line with a width as an outline, the water on the right going along it
function strip( P, half ) {

	const side = ( e ) => P.map( ( p, i ) => { const a = P[ Math.max( 0, i - 1 ) ], b = P[ Math.min( P.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ p[ 0 ] - ( b[ 1 ] - a[ 1 ] ) / l * half * e, p[ 1 ] + ( b[ 0 ] - a[ 0 ] ) / l * half * e ]; } );
	return [ ...side( - 1 ), ...side( 1 ).reverse() ];

}

export class Land {

	// closed: roads that end at a barrier, { at: [ x, z ], side, wide }, warnings: signs, { at, yaw, text }
	constructor( city, data, { closed = [], warnings = [] } ) {

		this.city = city; this.warnings = warnings;
		this.built = new Grid();
		const outlines = ( L ) => L.map( ( P ) => shape( unpack( P ) ) );
		this.towns = outlines( data.built ); this.woods = outlines( data.woods );
		for ( const b of this.towns ) this.built.add( b, b.box );
		this.railway = data.railway.map( unpack ); this.power = data.power.map( unpack );
		this.ditches = [];
		for ( const [ width, P ] of data.brooks ) { const w = width / 10, L = unpack( P ); if ( w < LAND.deep ) this.ditches.push( { w, P: L } ); else city.water.push( shape( strip( L, w / 2 ) ) ); }
		// The map does not mark every bridge, and here even fords are bridges
		for ( const s of city.streets ) if ( ! ( s.flags & BRIDGE ) && this.crosses( s.P ) ) s.flags |= BRIDGE;
		this.barriers = closed.map( ( c ) => this.barrier( c ) );

	}

	crosses( P ) {

		for ( let i = 1; i < P.length; i ++ ) {

			const [ a, b ] = P[ i - 1 ], [ c, d ] = P[ i ], n = Math.ceil( Math.hypot( c - a, d - b ) / 2 ) || 1;
			const near = this.city.water.filter( ( { box: q } ) => q[ 0 ] < Math.max( a, c ) && q[ 1 ] > Math.min( a, c ) && q[ 2 ] < Math.max( b, d ) && q[ 3 ] > Math.min( b, d ) );
			if ( near.length ) for ( let k = 0; k <= n; k ++ ) if ( near.some( ( w ) => within( w, a + ( c - a ) * k / n, b + ( d - b ) * k / n ) ) ) return true;

		}

		return false;

	}

	inTown( x, z ) { return this.built.at( x, z ).some( ( b ) => within( b, x, z ) ); }

	// Across the closest proper road: { x, z, yaw (along the road), half }
	barrier( { at: [ x, z ], side = LAND.side, wide = 0 } ) {

		let best = null, least = Infinity;
		for ( const s of this.city.streets ) if ( ! ( s.flags & PATH ) && ! LAND.loose.has( s.kind ) ) for ( let i = 1; i < s.P.length; i ++ ) {

			const a = s.P[ i - 1 ], b = s.P[ i ], d = away( x, z, a, b );
			if ( d >= least ) continue;
			const dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], u = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( z - a[ 1 ] ) * dz ) / ( dx * dx + dz * dz || 1 ) ) );
			least = d; best = { x: a[ 0 ] + dx * u, z: a[ 1 ] + dz * u, yaw: Math.atan2( dx, dz ), half: s.width / 2 + side, name: s.name };

		}

		return wide ? { ...best, x, z, half: wide / 2 } : best;

	}

	// How much a place slows down, roads: the grid of the city
	drag( x, z ) {

		let drag = this.inTown( x, z ) ? 0 : LAND.field;
		if ( drag || this.city.lawns.at( x, z ).some( ( g ) => within( g, x, z ) ) ) {

			drag = LAND.field;
			for ( const o of this.city.roads.at( x, z ) ) if ( away( x, z, o.a, o.b ) < o.half ) drag = Math.min( drag, LAND.loose.has( o.street.kind ) ? LAND.track : 0 );

		}

		return drag;

	}

	// Trees of the woods, on a crooked grid: [ x, z ]. Not on ways, in houses or in the water
	plant() {

		const { city } = this, [ x0, x1, z0, z1 ] = city.area, out = [], step = LAND.tree, taken = new Set();
		for ( const w of this.woods ) {

			const [ a, b, c, d ] = w.box, random = seeded( 1 + Math.abs( Math.round( a * 7 + c * 13 ) ) );
			for ( let i = Math.ceil( Math.max( a, x0 + 3 ) / step ); i * step < Math.min( b, x1 - 3 ); i ++ ) for ( let k = Math.ceil( Math.max( c, z0 + 3 ) / step ); k * step < Math.min( d, z1 - 3 ); k ++ ) {

				const x = ( i + ( random() - 0.5 ) * 0.7 ) * step, z = ( k + ( random() - 0.5 ) * 0.7 ) * step, key = i * 8192 + k;
				if ( taken.has( key ) || ! within( w, x, z ) || city.house( x, z ) || city.wet( x, z ) || city.yard( x, z, 4 ) ) continue;
				if ( city.roads.around( x - 8, x + 8, z - 8, z + 8 ).size && [ ...city.roads.around( x - 8, x + 8, z - 8, z + 8 ) ].some( ( o ) => away( x, z, o.a, o.b ) < o.half + LAND.clear ) ) continue;
				if ( this.railway.some( ( P ) => P.some( ( p, n ) => n && away( x, z, P[ n - 1 ], p ) < 4 ) ) ) continue;
				taken.add( key ); out.push( [ x, z ] );

			}

		}

		return out;

	}

	// Everything of it that stops a car, put as in City.build
	build( put ) {

		const [ x0, x1, z0, z1 ] = this.city.area;
		this.trees = this.plant(); this.wood = new Grid();
		for ( const p of this.trees ) { put( [ p[ 0 ], p[ 1 ] - 0.2 ], [ p[ 0 ], p[ 1 ] + 0.2 ], 0.4, 0, 4, 'tree', 0 ); this.wood.add( p, [ p[ 0 ], p[ 0 ], p[ 1 ], p[ 1 ] ] ); }
		this.masts = [];
		for ( const P of this.power ) P.forEach( ( [ x, z ], i ) => {

			if ( x < x0 || x > x1 || z < z0 || z > z1 || this.masts.some( ( m ) => Math.hypot( m.x - x, m.z - z ) < 2 ) ) return;
			const a = P[ Math.max( 0, i - 1 ) ], b = P[ Math.min( P.length - 1, i + 1 ) ], yaw = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), r = LAND.mast[ 0 ] / 2, s = Math.sin( yaw ) * r, c = Math.cos( yaw ) * r;
			this.masts.push( { x, z, yaw } );
			put( [ x - s, z - c ], [ x + s, z + c ], r * 2, 0, LAND.mast[ 1 ], 'pole', 0 );

		} );
		for ( const { x, z, yaw, half } of this.barriers ) { const c = Math.cos( yaw ) * half, s = Math.sin( yaw ) * half; put( [ x - c, z + s ], [ x + c, z - s ], LAND.bar[ 0 ], 0, 40, 'bar', 0 ); }

	}

}
