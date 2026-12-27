// The houses of a city: which kind each one is (worked out from its outline, unless the track data say so),
// which walls look at a street, what stands on which storey, shape of the roofs. Without graphics,
// they are painted in houseview.js.
import { PATH, PASSAGE } from './city.js';

export const HOUSES = {
	view: 16,          // m, a street this close makes a wall a front ...
	open: 24,          // ... and so does this much room without a house
	plot: [ 12, 18 ],  // m, long rows of old houses change their colour that often
	eaves: 10.2,       // m, walls of tall houses never end below, the advertising hangs there
	steep: 0.95,       // rise of the roofs per metre
	rise: 6,           // m, highest roof
	gable: [ 9, 7 ],   // m: shortest front with a gable, widest gable
};

// Looks of each kind. The rows of pictures belonging to them are in houseview.js
export const KINDS = {
	old: [ 'brick', 'wine', 'ochre', 'berry', 'cream', 'mint', 'stone' ],
	new: [ 'milk', 'vanilla', 'sky', 'clinker' ],
	office: [ 'glass', 'sand', 'clay' ],
	low: [ 'milk', 'vanilla', 'sky', 'clinker' ],
};

const span = ( a, b ) => Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), size = ( R ) => Math.abs( R.reduce( ( s, a, i ) => { const b = R[ ( i + 1 ) % R.length ]; return s + a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }, 0 ) / 2 );
const dice = ( x, z, n = 0 ) => { const s = Math.sin( Math.round( x * 10 ) * 12.9898 + Math.round( z * 10 ) * 78.233 + n * 37.719 ) * 43758.5453; return s - Math.floor( s ); };   // the same for a place every time

// Gives every house h: kind, look, eaves (height of the walls), roof, and every front f: view ('street', 'back' or 'party')
export function furnish( city, places = [] ) {

	if ( city.furnished ) return;
	city.furnished = true;
	for ( const h of city.houses ) {

		const R = h.rings[ 0 ], x = ( h.box[ 0 ] + h.box[ 1 ] ) / 2, z = ( h.box[ 2 ] + h.box[ 3 ] ) / 2, area = size( R ), tall = h.high - h.base;
		const around = R.reduce( ( s, a, i ) => s + span( a, R[ ( i + 1 ) % R.length ] ), 0 ), long = around / 4 + Math.sqrt( Math.max( 0, around * around / 16 - area ) ), slab = long * long / area;   // length to width
		h.dice = ( n ) => dice( x, z, n );
		const place = places.find( ( { area: [ x0, x1, z0, z1 ] } ) => x > x0 && x < x1 && z > z0 && z < z1 ), d = h.dice( 0 );
		h.kind = place ? place.kind : tall < 3.6 || area < 30 ? 'shed' : h.base ? 'office' : h.high < 9 ? 'low' : area > 700 || h.high > 27 ? 'office' : d < ( R.length > 4 ? 0.8 : slab < 2.4 ? 0.55 : 0.12 ) ? 'old' : 'new';
		if ( place && place.look ) h.look = place.look;
		else if ( KINDS[ h.kind ] ) h.look = KINDS[ h.kind ][ h.dice( 1 ) * ( KINDS[ h.kind ].length - ( h.kind === 'old' ? 1 : 0 ) ) | 0 ];   // stone only where it is asked for
		h.area = area; h.eaves = h.high; h.roof = null;

	}

	for ( const f of city.fronts ) f.view = facing( city, f );
	const signs = new Map();   // how high the advertising on a house reaches
	for ( const s of [ ...city.ads.boards, ...city.ads.neons ] ) { const h = city.house( s.x - Math.sin( s.yaw ) * 0.3, s.z - Math.cos( s.yaw ) * 0.3 ); if ( h ) signs.set( h, Math.max( signs.get( h ) || 0, s.y + s.h + 0.3 ) ); }
	const ways = new Map();
	for ( const f of city.fronts ) if ( f.view === 'street' ) { const s = ways.get( f.h ) || ways.set( f.h, new Map() ).get( f.h ); s.set( f.a, ( s.get( f.a ) || 0 ) + f.to - f.from ); }
	for ( const h of city.houses ) if ( ! h.base && h.rings.length === 1 && h.area > 45 && [ 'old', 'new', 'low' ].includes( h.kind ) ) {

		h.roof = pitched( h, ways.get( h ) );
		if ( h.roof ) h.eaves = Math.max( Math.min( h.high, h.high < HOUSES.eaves ? 2.5 : HOUSES.eaves ), h.high - h.roof.rise * 0.6, Math.min( h.high, signs.get( h ) || 0 ) );

	}

}

function facing( city, { h, a, b, from, to } ) {

	const l = span( a, b ), nx = - ( b[ 1 ] - a[ 1 ] ) / l, nz = ( b[ 0 ] - a[ 0 ] ) / l, at = ( u, d ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l + nx * d, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l + nz * d ];
	const mid = ( from + to ) / 2, wall = [ 0.2, 0.5, 0.8 ].filter( ( u ) => { const o = city.house( ...at( from + ( to - from ) * u, 0.5 ) ); return o && o !== h && o.high > h.high * 0.6; } ).length;
	if ( wall > 1 && ! h.base ) return 'party';
	for ( let d = 0.8; d < HOUSES.open; d += 0.8 ) {

		const p = at( mid, d );
		if ( city.house( ...p ) ) return 'back';
		if ( d < HOUSES.view && city.roads.at( ...p ).some( ( o ) => ! ( o.street.flags & ( PATH | PASSAGE ) ) ) && city.on( city.roads, ...p ) ) return 'street';

	}

	return 'street';

}

// Four corners get a ridge along the street, everything else a hipped roof with a flat top, if there is room:
// { rise, slope, ridge: [ two points ], edges it runs along } or { rise, slope, top: outline, depth }
function pitched( h, streets = new Map() ) {

	const R = h.rings[ 0 ], n = R.length, side = ( i ) => span( R[ i % n ], R[ ( i + 1 ) % n ] ), mid = ( i ) => { const a = R[ i % n ], b = R[ ( i + 1 ) % n ]; return [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ]; };
	if ( n === 4 ) {

		const worth = ( i ) => ( streets.get( R[ i ] ) || 0 ) * 2 + side( i ), along = worth( 0 ) + worth( 2 ) >= worth( 1 ) + worth( 3 ) ? 0 : 1;
		const half = Math.min( side( along + 1 ), side( along + 3 ) ) / 2, rise = Math.min( HOUSES.rise, half * HOUSES.steep );
		if ( half < 2 ) return null;
		return { rise, slope: rise / half, along: [ along, along + 2 ], ridge: [ mid( along + 3 ), mid( along + 1 ) ] };

	}

	const ins = R.map( ( a, i ) => { const b = R[ ( i + 1 ) % n ], l = span( a, b ) || 1; return [ ( b[ 1 ] - a[ 1 ] ) / l, - ( b[ 0 ] - a[ 0 ] ) / l ]; } );
	for ( const depth of [ 4, 3, 2, 1.2 ] ) {

		const top = R.map( ( p, i ) => { const u = ins[ ( i + n - 1 ) % n ], v = ins[ i ], k = 1 + u[ 0 ] * v[ 0 ] + u[ 1 ] * v[ 1 ]; return k < 0.25 ? null : [ p[ 0 ] + ( u[ 0 ] + v[ 0 ] ) / k * depth, p[ 1 ] + ( u[ 1 ] + v[ 1 ] ) / k * depth ]; } );
		if ( top.some( ( p ) => ! p ) ) return null;
		const fits = top.every( ( p, i ) => {

			const q = top[ ( i + 1 ) % n ], a = R[ i ], b = R[ ( i + 1 ) % n ];
			if ( ( q[ 0 ] - p[ 0 ] ) * ( b[ 0 ] - a[ 0 ] ) + ( q[ 1 ] - p[ 1 ] ) * ( b[ 1 ] - a[ 1 ] ) <= 0 ) return false;
			return R.every( ( c, k ) => { const e = R[ ( k + 1 ) % n ], l = span( c, e ) || 1, t = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - c[ 0 ] ) * ( e[ 0 ] - c[ 0 ] ) + ( p[ 1 ] - c[ 1 ] ) * ( e[ 1 ] - c[ 1 ] ) ) / l / l ) ); return Math.hypot( p[ 0 ] - c[ 0 ] - ( e[ 0 ] - c[ 0 ] ) * t, p[ 1 ] - c[ 1 ] - ( e[ 1 ] - c[ 1 ] ) * t ) > depth * 0.93; } );

		} );
		if ( fits ) return { rise: depth * HOUSES.steep, slope: HOUSES.steep, top, depth };

	}

	return null;

}

// Old rows change their look every few metres: [ { from, to, look } ] along the edge a-b
export function plots( h, a, b ) {

	const l = span( a, b ), [ least, most ] = HOUSES.plot;
	if ( h.kind !== 'old' || h.fixed || l < most * 1.5 ) return [ { from: 0, to: l, look: h.look } ];
	const n = Math.round( l / ( least + ( most - least ) * h.dice( 2 ) ) ), L = KINDS.old, first = L.indexOf( h.look );
	return Array.from( { length: n }, ( _, i ) => ( { from: l * i / n, to: l * ( i + 1 ) / n, look: L[ ( first + i * ( 1 + ( h.dice( 3 ) * 4 | 0 ) ) ) % ( L.length - 1 ) ] } ) );

}

// What stands on top of each other on a wall: [ [ name of the row, bottom, top ] ]
export function storeys( h, f, look ) {

	const { kind, base, eaves } = h, L = [], front = f.view === 'street', wide = f.to - f.from;
	// n rows of the same height from y0 to y1, name( i, n )
	const fill = ( y0, y1, step, name ) => { const n = Math.max( 1, Math.round( ( y1 - y0 ) / step ) ); for ( let i = 0; i < n; i ++ ) L.push( [ name( i, n ), y0 + ( y1 - y0 ) * i / n, y0 + ( y1 - y0 ) * ( i + 1 ) / n ] ); };
	const ground = ( height, name, step, more ) => { const y = eaves - base < height * 1.6 ? eaves : base + height; L.push( [ name, base, y ] ); if ( y < eaves ) fill( y, eaves, step, more ); };
	if ( f.view === 'party' && kind !== 'power' ) return [ [ { old: 'wall', depot: 'depot.wall', ihme: 'ihme.ribs' }[ kind ] || ( look === 'clinker' ? 'wall' : 'plaster' ), base, eaves ] ];
	switch ( kind ) {

		case 'old':
			if ( ! front ) fill( base, eaves, 3.6, () => 'back' );
			else ground( 4.2, look + '.ground', 3.6, ( i, n ) => look + ( i === 0 && n > 2 ? '.pediment' : i === n - 1 && n > 1 ? '.arch' : '.plain' ) );
			break;
		case 'new': ground( 3, look + '.ground', 2.9, () => look + ( front ? '.balcony' : '.plain' ) ); break;
		case 'low': ground( 3, look + '.ground', 2.9, () => look + '.plain' ); break;
		case 'office': ground( 4, look + '.ground', 3.4, () => look + '.floor' ); break;
		case 'depot': ground( 4.4, 'depot.ground', 5, ( i, n ) => i === n - 1 ? 'depot.top' : 'depot.floor' ); break;
		case 'power':
			if ( h.high > 80 ) L.push( [ 'power.tube', base, eaves ] );
			else if ( h.high > 65 ) fill( base, eaves, 9, () => 'power.grid' );
			else if ( h.high > 50 ) fill( base, eaves, 12, () => 'power.panel' );
			else ground( 5, 'power.gate', 6, () => 'power.hall' );
			break;
		case 'ihme': {

			if ( h.high > 60 ) { fill( base, eaves, 3.6, () => 'ihme.brown' ); break; }
			if ( h.high < 25 ) { base ? fill( base, eaves, 4, () => 'ihme.podium' ) : ground( 4.5, 'ihme.ground', 4.6, ( i ) => i % 2 ? 'ihme.dark' : 'ihme.podium' ); break; }
			if ( wide < 5 ) { L.push( [ 'ihme.ribs', base, eaves ] ); break; }
			const cap = Math.max( base, eaves - 6 ), d = dice( f.a[ 0 ], f.a[ 1 ] );
			if ( cap > base && wide < 15 && d < 0.6 ) fill( base, cap, 3, () => 'ihme.end' );
			else if ( cap > base ) fill( base, cap, 3, () => d < 0.35 ? 'ihme.red' : d < 0.7 ? 'ihme.orange' : 'ihme.balcony' );
			if ( cap < eaves ) fill( cap, eaves, 3, () => 'ihme.dark' );
			break;

		}

		default: L.push( [ h.area > 14 && eaves - base > 2 && front ? 'shed' : 'plaster', base, eaves ] );

	}

	return L;

}
