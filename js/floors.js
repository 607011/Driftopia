// Roads above the street in a city: bridges one can drive across and below (flyovers), and car parks with several
// levels. Without graphics, drawn in landview.js. Surface 0 is the street, all others are numbered from 1.
import { shape, within } from './city.js';

export const FLOORS = {
	step: 0.9,        // m a car may be below a surface and still count as on it
	slack: 1.4,       // m beyond its edge a surface goes on for wheels and trailers
	wall: 1,          // m, height of the parapets
	thick: 0.5,       // m, thickness of bridges and floors
	under: 4.2,       // m a bridge has to be high to be open below
	level: 3.2,       // m from one level of a car park to the next
	ramp: [ 4.4, 24 ],   // m, width and length of the ramps in a car park
};

const ease = ( u ) => { const v = Math.max( 0, Math.min( 1, u ) ); return v * v * ( 3 - 2 * v ); };

// A road on a bridge along P, m from the start: up from rise[ 0 ] to rise[ 1 ], down from fall[ 0 ] to fall[ 1 ].
// open: from where on there is room below, if it is high enough
class Flyover {

	constructor( { P, half, high, rise, fall, open = 0 } ) {

		Object.assign( this, { kind: 'bridge', P, half, high, rise, fall, open } );
		this.at = [ 0 ]; for ( let i = 1; i < P.length; i ++ ) this.at.push( this.at[ i - 1 ] + Math.hypot( P[ i ][ 0 ] - P[ i - 1 ][ 0 ], P[ i ][ 1 ] - P[ i - 1 ][ 1 ] ) );
		this.long = this.at.at( - 1 );
		const xs = P.map( ( p ) => p[ 0 ] ), zs = P.map( ( p ) => p[ 1 ] ), r = half + FLOORS.slack;
		this.box = [ Math.min( ...xs ) - r, Math.max( ...xs ) + r, Math.min( ...zs ) - r, Math.max( ...zs ) + r ];

	}

	up( s ) { const { rise: [ a, b ], fall: [ c, d ] } = this; return this.high * ease( ( s - a ) / ( b - a ) ) * ( 1 - ease( ( s - c ) / ( d - c ) ) ); }

	// Closest place on it: { s, off (m to the side), yaw }
	near( x, z ) {

		let best = null, least = Infinity;
		for ( let i = 1; i < this.P.length; i ++ ) {

			const [ a, b ] = this.P[ i - 1 ], [ c, d ] = this.P[ i ], dx = c - a, dz = d - b, l = Math.hypot( dx, dz ), t = ( ( x - a ) * dx + ( z - b ) * dz ) / l, u = Math.max( 0, Math.min( l, t ) ), off = Math.hypot( x - a - dx / l * u, z - b - dz / l * u );
			if ( off < least ) { least = off; best = { s: this.at[ i - 1 ] + u, off, yaw: Math.atan2( dx, dz ) }; }

		}

		return best;

	}

	// { y, slope, yaw }, null beside it
	ground( x, z, spare = 0 ) {

		const n = this.near( x, z );
		if ( n.off > this.half + spare ) return null;
		return { y: this.up( n.s ), slope: ( this.up( n.s + 0.5 ) - this.up( n.s - 0.5 ) ), yaw: n.yaw };

	}

	// Place s m along it, t m to the left
	place( s, t = 0 ) {

		let i = 1; while ( i < this.P.length - 1 && this.at[ i ] < s ) i ++;
		const [ a, b ] = this.P[ i - 1 ], [ c, d ] = this.P[ i ], l = this.at[ i ] - this.at[ i - 1 ], u = ( s - this.at[ i - 1 ] ) / l;
		return [ a + ( c - a ) * u + ( d - b ) / l * t, b + ( d - b ) * u - ( c - a ) / l * t ];

	}

	hollow( s ) { return s > this.open && this.up( s ) > FLOORS.under; }

	build( put ) {

		const n = Math.ceil( this.long / 5 ), at = ( i ) => i / n * this.long, h = this.half;
		for ( let i = 0; i < n; i ++ ) {

			const a = at( i ), b = at( i + 1 ), y = Math.min( this.up( a ), this.up( b ) ), top = Math.max( this.up( a ), this.up( b ) );
			if ( top < 0.12 ) continue;
			for ( const e of [ - 1, 1 ] ) put( this.place( a, e * ( h + 0.15 ) ), this.place( b, e * ( h + 0.15 ) ), 0.3, this.hollow( ( a + b ) / 2 ) ? y - FLOORS.thick : 0, top + FLOORS.wall, 'deck', 0 );
			// The abutments, where the room below ends
			if ( i && this.hollow( ( a + b ) / 2 ) !== this.hollow( a - ( b - a ) / 2 ) ) put( this.place( a, - h ), this.place( a, h ), 0.4, 0, this.up( a ) - FLOORS.thick, 'deck', 0 );

		}

	}

}

// A floor of a car park, with holes where ramps come up
class Slab {

	constructor( park, y, holes ) { Object.assign( this, { kind: 'slab', park, y, holes, plate: shape( park.outline ) } ); this.box = this.plate.box.map( ( v, i ) => v + ( i % 2 ? 1 : - 1 ) * FLOORS.slack ); }

	ground( x, z, spare = 0 ) {

		const [ u, v ] = this.park.local( x, z ), hole = this.holes.some( ( [ u0, u1, v0, v1 ] ) => u > u0 + spare && u < u1 - spare && v > v0 + spare && v < v1 - spare );
		if ( hole || ! ( within( this.plate, x, z ) || spare && [ [ spare, 0 ], [ - spare, 0 ], [ 0, spare ], [ 0, - spare ] ].some( ( [ a, b ] ) => within( this.plate, x + a, z + b ) ) ) ) return null;
		return { y: this.y, slope: 0, yaw: 0 };

	}

	build() {}

}

// Straight up from u0 to u1 between v0 and v1, in the coordinates of its car park
class Ramp {

	constructor( park, from, [ u0, u1, v0, v1 ] ) {

		Object.assign( this, { kind: 'ramp', park, from, u0, u1, v0, v1, yaw: park.yaw + ( u1 > u0 ? 0 : Math.PI ) } );
		const P = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ].map( ( p ) => park.world( ...p ) );
		this.box = shape( P ).box.map( ( v, i ) => v + ( i % 2 ? 1 : - 1 ) * FLOORS.slack );

	}

	ground( x, z, spare = 0 ) {

		const [ u, v ] = this.park.local( x, z ), t = ( u - this.u0 ) / ( this.u1 - this.u0 ), over = spare / Math.abs( this.u1 - this.u0 );
		if ( v < this.v0 - spare || v > this.v1 + spare || t < - over || t > 1 + over ) return null;
		return { y: this.from + FLOORS.level * Math.max( 0, Math.min( 1, t ) ), slope: t > 0 && t < 1 ? FLOORS.level / Math.abs( this.u1 - this.u0 ) : 0, yaw: this.yaw };

	}

	build( put ) {

		// Its flanks, up to a parapet, and the wall below its upper end
		const n = 6, at = ( i, v ) => this.park.world( this.u0 + ( this.u1 - this.u0 ) * i / n, v );
		for ( const v of [ this.v0, this.v1 ] ) for ( let i = 0; i < n; i ++ ) put( at( i, v ), at( i + 1, v ), 0.2, this.from, this.from + FLOORS.level * ( i + 1 ) / n + ( i ? FLOORS.wall * 0.7 : 0 ), 'deck', 0 );
		put( at( n, this.v0 ), at( n, this.v1 ), 0.2, this.from, this.from + FLOORS.level - FLOORS.thick, 'deck', 0 );
		// Around the hole in the floor above, open where the ramp arrives
		const y = this.from + FLOORS.level;
		for ( const [ a, b ] of [ [ at( 0, this.v0 ), at( n, this.v0 ) ], [ at( 0, this.v1 ), at( n, this.v1 ) ], [ at( 0, this.v0 ), at( 0, this.v1 ) ] ] ) put( a, b, 0.2, y - FLOORS.thick, y + FLOORS.wall, 'deck', 0 );

	}

}

// corner: [ x, z ], yaw: along u, v goes to the left of it. outline: points [ u, v ]. gap: [ point it starts from, m from, to ], the entrance at the bottom.
// plates: the outline in rectangles [ u0, u1, v0, v1 ], stalls: rows of painted bays, both only to be seen
// ramps: [ u0, u1, v0, v1 ], one per level, going up from u0 to u1. posts: [ u, v ]. ways: lines of [ u, v ] through every level, for the police
class Park {

	constructor( { corner, yaw, outline, gap, ramps, posts, ways, name, plates, stalls } ) {

		Object.assign( this, { corner, yaw, gap, posts, ways, name, plates, stalls, sin: Math.sin( yaw ), cos: Math.cos( yaw ), levels: ramps.length + 1 } );
		this.outline = outline.map( ( p ) => this.world( ...p ) );
		this.surfaces = ramps.flatMap( ( r, i ) => [ new Ramp( this, i * FLOORS.level, r ), new Slab( this, ( i + 1 ) * FLOORS.level, [ [ Math.min( r[ 0 ], r[ 1 ] ), Math.max( r[ 0 ], r[ 1 ] ), r[ 2 ], r[ 3 ] ] ] ) ] );
		this.plate = shape( this.outline );

	}

	world( u, v ) { return [ this.corner[ 0 ] + this.sin * u + this.cos * v, this.corner[ 1 ] + this.cos * u - this.sin * v ]; }
	local( x, z ) { const a = x - this.corner[ 0 ], b = z - this.corner[ 1 ]; return [ a * this.sin + b * this.cos, a * this.cos - b * this.sin ]; }

	build( put ) {

		const [ edge, from, to ] = this.gap;
		for ( let n = 0; n < this.levels; n ++ ) this.outline.forEach( ( a, i ) => {

			const b = this.outline[ ( i + 1 ) % this.outline.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), at = ( s ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * s / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * s / l ], y = n * FLOORS.level;
			for ( const [ s, e ] of n || i !== edge ? [ [ 0, l ] ] : [ [ 0, from ], [ to, l ] ] ) put( at( s ), at( e ), 0.3, y ? y - FLOORS.thick : 0, y + FLOORS.wall, 'deck', 0 );

		} );
		for ( const p of this.posts ) { const [ x, z ] = this.world( ...p ); put( [ x, z - 0.25 ], [ x, z + 0.25 ], 0.5, 0, ( this.levels - 1 ) * FLOORS.level, 'pole', 0 ); }

	}

	// Lines a car can take: [ [ x, z, y ], … ]
	lanes() {

		const out = [];
		for ( let n = 0; n < this.levels; n ++ ) for ( const w of this.ways ) out.push( w.map( ( p ) => [ ...this.world( ...p ), n * FLOORS.level ] ) );
		this.surfaces.forEach( ( r ) => {

			if ( r.kind !== 'ramp' ) return;
			const v = ( r.v0 + r.v1 ) / 2, d = Math.sign( r.u1 - r.u0 ) * 5, top = r.from + FLOORS.level;
			out.push( [ [ ...this.world( r.u0 - d, v ), r.from ], [ ...this.world( r.u0, v ), r.from ], [ ...this.world( r.u1, v ), top ], [ ...this.world( r.u1 + d, v ), top ] ] );

		} );
		return out;

	}

}

export class Floors {

	constructor( city, { flyovers = [], parks = [] } ) {

		this.city = city;
		this.flyovers = flyovers.map( ( f ) => new Flyover( f ) ); this.parks = parks.map( ( p ) => new Park( p ) );
		this.list = [ ...this.flyovers, ...this.parks.flatMap( ( p ) => p.surfaces ) ];
		// The streets on the map that run across a bridge are not on the ground
		for ( const s of city.streets ) s.over = this.flyovers.find( ( f ) => s.P.every( ( p ) => f.near( ...p ).off < 1.5 ) && s.P.some( ( p ) => f.up( f.near( ...p ).s ) > 0.3 ) ) || null;

	}

	// All surfaces at a place: [ number, { y, slope, yaw } ]
	at( x, z, spare = 0 ) {

		const out = [];
		this.list.forEach( ( f, i ) => { const b = f.box; if ( x < b[ 0 ] || x > b[ 1 ] || z < b[ 2 ] || z > b[ 3 ] ) return; const g = f.ground( x, z, spare ); if ( g ) out.push( [ i + 1, g ] ); } );
		return out;

	}

	// Number of the surface right below the height y, 0 for the street
	level( x, z, y ) { let best = 0, high = - 1; for ( const [ i, g ] of this.at( x, z ) ) if ( g.y < y + FLOORS.step && g.y > high ) { high = g.y; best = i; } return best; }

	// The surface a car on number hint has at a place close to it, null for the street
	ground( x, z, hint ) {

		const all = this.at( x, z );
		const mine = all.find( ( [ i ] ) => i === hint );
		if ( mine ) return mine;
		const old = hint ? this.list[ hint - 1 ]?.ground( x, z, FLOORS.slack ) : null, high = old ? old.y : hint ? null : 0;
		let best = null, least = 1.2;
		for ( const q of all ) { const d = Math.abs( q[ 1 ].y - ( high ?? q[ 1 ].y ) ); if ( d < least ) { least = d; best = q; } }
		return best || ( old && old.y > 0.3 ? [ hint, old ] : null );

	}

	// Lowest ceiling above a car at height y
	ceiling( x, z, y = 0 ) { return this.at( x, z ).reduce( ( low, [ , g ] ) => g.y > y + 1.5 ? Math.min( low, g.y - FLOORS.thick ) : low, Infinity ); }

	// Is there a floor between two heights at a place?
	split( a, b ) { const lo = Math.min( a.y, b.y ), hi = Math.max( a.y, b.y ); return hi - lo > 1.8 && [ a, b ].some( ( p ) => this.at( p.x, p.z ).some( ( [ , g ] ) => g.y > lo + 1 && g.y < hi + 0.2 ) ); }

	build( put ) { for ( const f of this.flyovers ) f.build( put ); for ( const p of this.parks ) { p.build( put ); for ( const s of p.surfaces ) s.build( put ); } }

}
