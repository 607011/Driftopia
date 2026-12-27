// The houses on screen: one picture with a row for every kind of storey, all houses in blocks of one material.
// What goes where is worked out in houses.js.
import * as THREE from 'three';
import { CITY } from './city.js';
import { HOUSES, furnish, plots, storeys } from './houses.js';

const S = 24, BAYS = 8;   // pixels of a storey and of a bay (one window wide), bays per row
const TILE = 110;         // m, houses are drawn in blocks of this size
const BAY = 2.9;          // m, a bay is about as wide as that
// wall, darker, trim, frame of the windows, ground floor, its trim, roofs that go with it
const OLD = {
	brick: [ '#d2563c', '#b3412c', '#b3412c', '#fff3e4', '#d2563c', '#fff3e4' ],
	wine: [ '#a93444', '#8b2536', '#e4e6ac', '#fff8e0', '#f4f0e2', '#b7cf8e' ],
	ochre: [ '#f3b04e', '#dd9336', '#fff6e6', '#ffffff', '#e8c489', '#fff6e6' ],
	berry: [ '#dd5a92', '#c4427a', '#ffffff', '#ffffff', '#a9cbea', '#ffffff' ],
	cream: [ '#ffe08a', '#f2c765', '#ffffff', '#ffffff', '#c9cbe0', '#ffffff' ],
	mint: [ '#9ddcc0', '#7cc4a6', '#fffbe8', '#ffffff', '#f7a86a', '#fffbe8' ],
	stone: [ '#dcd8ea', '#c0bbd6', '#fbf9ff', '#2f4a4a', '#cbc7de', '#fbf9ff' ],
};
const NEW = { milk: [ '#fbf7f2', '#dfe3ee', '#b5665a' ], vanilla: [ '#fde9b4', '#ecd394', '#9a7a6a' ], sky: [ '#c3dcf2', '#a4c4e2', '#7a86a8' ], clinker: [ '#c9573f', '#ad4431', '#8a3326' ] };
const OFFICE = { glass: [ '#e8eef8', '#6fb4e8', '#4f8fd0' ], sand: [ '#ead2a4', '#6f8fb8', '#54719c' ], clay: [ '#c8694a', '#7fa8c8', '#5c86ac' ] };
const ROOFS = { red: [ '#e0593f', '#c4452f', '#ee7558' ], rust: [ '#c94f42', '#ab3d33', '#dc6a56' ], slate: [ '#5d5876', '#4b4663', '#716c8c' ] };
const GLASS = [ '#4a5f9c', '#5a78c8', '#3f4f86', '#6f93dc' ], WARM = [ '#ffd27a', '#ffb35c', '#ffe7a8' ], ORANGE = '#f29a2e', RED = '#c8283f';

// Every row paints its bays: p( color, x, y, w, h ) and lit( x, y, w, h ), the same place glowing at night. i is the bay
function rows() {

	const L = {}, dots = ( p, i, c, d, n = 5 ) => { for ( let k = 0; k < n; k ++ ) p( k % 2 ? c : d, ( i * 7 + k * 11 ) % 21, ( i * 5 + k * 7 ) % 22, 3, 1 ); };
	// Pane with frame, bars and a reflection. on: how many of five are lit
	const pane = ( p, lit, i, frame, x, y, w, h, on = 2 ) => {

		p( frame, x - 1, y - 1, w + 2, h + 2 ); p( GLASS[ i * 3 % 4 ], x, y, w, h ); p( '#a9bdf0', x, y, Math.max( 1, w >> 2 ), 2 );
		if ( w > 4 ) p( frame, x + ( w >> 1 ), y, 1, h );
		if ( h > 7 ) p( frame, x, y + ( h / 3 | 0 ), w, 1 );
		if ( ( i * 7 + y ) % 5 < on ) lit( WARM[ i % 3 ], x, y, w, h );

	};

	for ( const [ id, [ wall, dark, trim, frame, floor, edge ] ] of Object.entries( OLD ) ) {

		const back = ( p, i ) => { p( wall, 0, 0, S, S ); if ( id !== 'stone' ) dots( p, i, dark, wall, 6 ); else for ( const y of [ 5, 11, 17 ] ) p( dark, 0, y, S, 1 ); p( trim, 0, 22, S, 2 ); p( dark, 0, 21, S, 1 ); if ( id === 'berry' ) p( trim, 0, 0, 2, S ); };
		const sill = ( p ) => { p( trim, 5, 19, 14, 2 ); p( dark, 6, 21, 12, 1 ); };
		L[ id + '.plain' ] = ( p, lit, i ) => { back( p, i ); p( trim, 6, 4, 12, 15 ); p( trim, 5, 3, 14, 2 ); p( dark, 6, 5, 12, 1 ); pane( p, lit, i, frame, 8, 7, 8, 12 ); sill( p ); };
		L[ id + '.pediment' ] = ( p, lit, i ) => { back( p, i ); p( trim, 6, 5, 12, 14 ); for ( let k = 0; k < 4; k ++ ) p( trim, 5 + k * 2, 4 - k, 14 - k * 4, 1 ); p( dark, 10, 3, 4, 1 ); p( dark, 5, 5, 14, 1 ); pane( p, lit, i + 1, frame, 8, 7, 8, 12 ); sill( p ); };
		L[ id + '.arch' ] = ( p, lit, i ) => { back( p, i ); p( trim, 6, 6, 12, 13 ); p( trim, 7, 4, 10, 2 ); p( trim, 9, 3, 6, 1 ); pane( p, lit, i + 2, frame, 8, 8, 8, 11 ); p( frame, 9, 6, 6, 2 ); p( GLASS[ i % 4 ], 10, 6, 4, 2 ); sill( p ); p( trim, 0, 0, S, 1 ); for ( let k = 1; k < S; k += 4 ) p( dark, k, 1, 2, 1 ); };
		L[ id + '.ground' ] = ( p, lit, i ) => {

			p( floor, 0, 0, S, S ); p( edge, 0, 0, S, 2 ); p( '#8d6a72', 0, 21, S, 3 );
			if ( id === 'stone' ) { for ( const y of [ 7, 13, 18 ] ) p( dark, 0, y, S, 1 ); p( edge, 4, 6, 16, 15 ); p( edge, 6, 4, 12, 2 ); p( edge, 8, 3, 8, 1 ); pane( p, lit, i, frame, 6, 8, 12, 12, 4 ); p( GLASS[ 2 ], 8, 6, 8, 2 ); return; }
			if ( i % 4 === 2 ) { p( edge, 6, 5, 12, 19 ); p( [ '#7a4a3a', '#3f7a6a', '#5a4a8a' ][ i % 3 ], 8, 8, 8, 16 ); p( '#ffe7a8', 9, 9, 6, 3 ); lit( WARM[ 0 ], 9, 9, 6, 3 ); p( C_BRASS, 14, 16, 1, 2 ); return; }
			if ( i % 4 === 3 ) { p( edge, 5, 6, 14, 13 ); pane( p, lit, i, frame, 7, 8, 10, 10 ); return; }
			pane( p, lit, i, edge, 1, 8, 22, 12, 4 );   // shop with an awning
			const c = [ '#ff5fa8', '#3fc1b0', '#ff8a3d', '#7a5cf0' ][ ( i * 3 + id.length ) % 4 ];
			for ( let k = 0; k < 6; k ++ ) p( k % 2 ? '#fffaf4' : c, k * 4, 4, 4, 4 + k % 2 );

		};
		// A gable two bays wide and one storey high, cut to a triangle later
		L[ id + '.gable' ] = ( p, lit, i ) => {

			p( wall, 0, 0, S, S ); const e = i % 2;
			for ( let y = 0; y < S; y ++ ) p( trim, e ? y - 2 : S - y, y, 3, 1 );
			if ( id === 'ochre' || id === 'wine' || id === 'cream' ) { p( trim, e ? 0 : S - 4, 10, 4, 8 ); p( trim, e ? 0 : S - 3, 9, 3, 10 ); p( '#5a78c8', e ? 0 : S - 2, 12, 2, 4 ); } else { const x = e ? 2 : S - 6; p( trim, x - 1, 11, 6, 9 ); p( frame, x, 12, 4, 7 ); p( GLASS[ 1 ], x + 1, 13, 2, 6 ); lit( WARM[ 1 ], x + 1, 13, 2, 6 ); }
			p( trim, 0, 22, S, 2 );

		};

	}

	const brick = ( p, i ) => { p( '#c95f45', 0, 0, S, S ); dots( p, i, '#b14c36', '#d9775a', 9 ); };
	L.wall = ( p, lit, i ) => brick( p, i );
	L.back = ( p, lit, i ) => { brick( p, i ); if ( i === 3 ) { pane( p, lit, i, '#fff3e4', 10, 9, 3, 5, 1 ); return; } p( '#a5452f', 6, 5, 11, 2 ); pane( p, lit, i, '#fff3e4', 7, 7, 9, 11 ); p( '#e8c9b0', 6, 19, 11, 1 ); };
	L.plaster = ( p, lit, i ) => { p( '#f3e6d4', 0, 0, S, S ); dots( p, i, '#e6d5c0', '#fbf1e2', 4 ); };
	L.shed = ( p, lit, i ) => { p( '#f3e6d4', 0, 0, S, S ); p( '#cdb8a4', 0, 22, S, 2 ); if ( i % 2 ) return; const c = [ '#7fc8b8', '#c7b2ee', '#f2a0b8', '#9fb8e0' ][ i >> 1 ]; p( c, 1, 5, 22, 19 ); for ( let y = 8; y < S; y += 4 ) p( '#ffffff', 1, y, 22, 1 ); };

	for ( const [ id, [ wall, dark, base ] ] of Object.entries( NEW ) ) {

		const back = ( p, i ) => { p( wall, 0, 0, S, S ); if ( id === 'clinker' ) dots( p, i, dark, wall, 7 ); }, two = ( p, lit, i ) => { p( dark, 1, 18, 21, 1 ); pane( p, lit, i, '#ffffff', 2, 7, 8, 10 ); pane( p, lit, i + 1, '#ffffff', 13, 7, 8, 10 ); };
		L[ id + '.plain' ] = ( p, lit, i ) => { back( p, i ); i % 4 === 3 ? pane( p, lit, i, '#ffffff', 10, 8, 4, 7 ) : two( p, lit, i ); };
		L[ id + '.balcony' ] = ( p, lit, i ) => {

			back( p, i );
			if ( i % 4 !== 2 ) return i === 7 ? ( p( dark, 0, 0, S, S ), pane( p, lit, i, '#ffffff', 5, 8, 4, 8 ), pane( p, lit, i, '#ffffff', 15, 8, 4, 8 ) ) : two( p, lit, i );
			p( dark, 0, 0, S, S ); p( '#8a86a8', 1, 1, 22, 13 ); pane( p, lit, i, '#ffffff', 3, 4, 7, 11, 3 ); pane( p, lit, i, '#ffffff', 14, 4, 6, 8, 3 );
			const c = { milk: '#6fd0cc', vanilla: '#ff9a7a', sky: '#ffd45a', clinker: '#fff3e4' }[ id ]; p( c, 0, 14, S, 8 ); p( '#ffffff', 0, 13, S, 1 ); p( '#6a6688', 0, 22, S, 2 ); if ( i === 2 ) for ( let k = 1; k < 22; k += 5 ) { p( '#4fae62', k, 11, 3, 2 ); p( '#ff5f9e', k + 1, 10, 1, 1 ); }

		};
		L[ id + '.ground' ] = ( p, lit, i ) => {

			back( p, i ); p( base, 0, 20, S, 4 );
			if ( i % 4 !== 1 ) return two( p, lit, i );
			p( '#6a6688', 3, 4, 18, 2 ); p( '#ffffff', 6, 7, 12, 17 ); p( '#7f8fc0', 7, 8, 6, 16 ); p( '#ffe7a8', 14, 8, 3, 16 ); lit( WARM[ 2 ], 14, 8, 3, 16 );

		};

	}

	for ( const [ id, [ wall, glass, deep ] ] of Object.entries( OFFICE ) ) {

		const band = ( p, lit, i, y, h, on ) => { p( glass, 0, y, S, h ); for ( let k = 0; k < 3; k ++ ) { p( ( i + k ) % 3 ? deep : '#a9d4f5', k * 8 + 1, y + 1, 6, h - 2 ); if ( ( i * 5 + k * 3 ) % 7 < on ) lit( WARM[ ( i + k ) % 3 ], k * 8 + 1, y + 1, 6, h - 2 ); p( '#ffffff', k * 8, y, 1, h ); } };
		L[ id + '.floor' ] = ( p, lit, i ) => { p( wall, 0, 0, S, S ); if ( id === 'clay' ) dots( p, i, '#b45838', wall, 5 ); band( p, lit, i, 6, 13, 2 ); p( '#00000022', 0, 19, S, 1 ); };
		L[ id + '.ground' ] = ( p, lit, i ) => { p( wall, 0, 0, S, S ); band( p, lit, i, 5, 17, 4 ); if ( i % 4 === 1 ) { p( '#ffffff', 4, 8, 16, 16 ); p( deep, 6, 10, 5, 14 ); p( deep, 13, 10, 5, 14 ); } p( '#8f8aa8', 0, 22, S, 2 ); };

	}

	// Tram depot: plain dark brick, pale blue frames
	const depot = ( p, i ) => { p( '#b04a38', 0, 0, S, S ); dots( p, i, '#963a2c', '#c05a44', 9 ); }, blue = '#8fc4f2';
	L[ 'depot.wall' ] = ( p, lit, i ) => depot( p, i );
	L[ 'depot.top' ] = ( p, lit, i ) => { depot( p, i ); for ( const x of [ 2, 10, 18 ] ) pane( p, lit, i + x, blue, x, 4, 4, 11, 1 ); p( '#963a2c', 0, 0, S, 1 ); };
	L[ 'depot.floor' ] = ( p, lit, i ) => { depot( p, i ); if ( i % 4 === 3 ) { p( '#963a2c', 8, 0, 3, S ); return; } pane( p, lit, i, blue, 2, 5, 9, 11, 3 ); pane( p, lit, i, blue, 13, 5, 9, 11, 3 ); };
	L[ 'depot.ground' ] = ( p, lit, i ) => { depot( p, i ); p( '#7f3024', 0, 22, S, 2 ); if ( i === 2 || i === 3 ) { p( '#8f8aa8', 1, 3, 22, 21 ); p( '#3f9a72', 3, 5, 18, 19 ); for ( let y = 8; y < S; y += 4 ) p( '#57b88c', 3, y, 18, 1 ); } else for ( const x of [ 5, 15 ] ) pane( p, lit, i + x, blue, x, 8, 4, 5, 1 ); };

	// Ihme-Zentrum: pale concrete, bands of windows in red and orange, slate on top, a podium with yellow panels
	const slab = ( p ) => { p( '#e4e2ee', 0, 0, S, S ); p( '#c6c3d6', 0, 23, S, 1 ); p( '#c6c3d6', 0, 0, 1, S ); };
	const strip = ( tone, panel ) => ( p, lit, i ) => { slab( p ); p( tone, 1, 6, 22, 11 ); pane( p, lit, i, tone, 2, 7, 9, 9 ); i % 3 === 1 ? p( panel, 13, 7, 9, 9 ) : pane( p, lit, i + 3, tone, 13, 7, 9, 9 ); };
	L[ 'ihme.red' ] = strip( RED, '#a81c34' ); L[ 'ihme.orange' ] = strip( ORANGE, '#ffd08a' );
	L[ 'ihme.balcony' ] = ( p, lit, i ) => { slab( p ); p( '#4d4866', 1, 1, 22, 12 ); pane( p, lit, i, i % 2 ? ORANGE : RED, 4, 3, 7, 9, 3 ); p( i % 4 === 3 ? '#f09aae' : '#fbfaff', 0, 13, S, 8 ); p( '#aeaac4', 0, 21, S, 1 ); p( '#e4e2ee', 0, 0, 2, S ); };
	L[ 'ihme.dark' ] = ( p, lit, i ) => { p( '#4a4660', 0, 0, S, S ); for ( let y = 2; y < S; y += 4 ) for ( let k = 0; k < 4; k ++ ) p( '#5a5673', k * 6 + ( y & 4 ? 0 : 3 ), y, 4, 1 ); if ( i % 3 !== 2 ) { pane( p, lit, i, ORANGE, 4, 7, 6, 9 ); pane( p, lit, i + 1, ORANGE, 14, 7, 6, 9 ); } };
	// Closed ends, one red stripe from top to bottom: the whole row belongs to one wall
	L[ 'ihme.end' ] = ( p, lit, i ) => { slab( p ); p( '#d2cfde', 12, 0, 1, S ); if ( i === 3 ) { p( RED, 2, 0, 20, S ); p( '#8f1a2e', 2, 22, 20, 2 ); p( '#e8edff', 5, 3, 14, 4 ); lit( WARM[ 0 ], 5, 3, 14, 4 ); } };
	L[ 'ihme.ribs' ] = ( p ) => { p( '#a9c8ee', 0, 0, S, S ); for ( let x = 0; x < S; x += 4 ) p( '#8fb2de', x, 0, 1, S ); };
	L[ 'ihme.podium' ] = ( p, lit, i ) => { slab( p ); for ( let k = 0; k < 4; k ++ ) { const c = [ '#ffc83a', '#b98a2a', '#f5a92a', '#8a6a34' ][ ( i * 3 + k ) % 4 ]; p( c, k * 6, 6, 5, 12 ); if ( ( i + k ) % 4 === 0 ) lit( WARM[ 1 ], k * 6, 6, 5, 12 ); } };
	L[ 'ihme.ground' ] = ( p, lit, i ) => { p( '#6a6580', 0, 0, S, S ); p( '#e4e2ee', 0, 0, S, 3 ); p( '#dad7e6', 0, 0, 4, S ); if ( i % 2 ) { pane( p, lit, i, '#c8283f', 6, 7, 16, 14, 3 ); return; } const c = [ '#42b8f0', '#ff5fa8', '#7ce0a0', '#ffc83a' ][ i >> 1 ]; p( c, 7, 10, 5, 9 ); p( '#ffffff', 9, 12, 7, 5 ); p( c, 14, 9, 6, 9 ); p( '#2f2a48', 7, 19, 13, 1 ); };
	L[ 'ihme.brown' ] = ( p, lit, i ) => { p( '#e2d3bd', 0, 0, S, S ); p( '#6a4b40', 0, 9, S, 13 ); for ( const x of [ 1, 9, 17 ] ) { p( ( i + x ) % 3 ? '#c98a4a' : '#8f6248', x, 10, 6, 10 ); if ( ( i * 3 + x ) % 5 < 2 ) lit( WARM[ x % 3 ], x, 10, 6, 10 ); } p( '#c6b49c', 0, 22, S, 2 ); };

	// Power station: grey panels, brown fields, slim tubes
	L[ 'power.grid' ] = ( p, lit, i ) => { for ( let y = 0; y < 4; y ++ ) for ( let x = 0; x < 4; x ++ ) { p( '#8d92a8', x * 6, y * 6, 6, 6 ); p( [ '#b9bfd2', '#c8cde0', '#aeb4ca' ][ ( x * 2 + y * 3 + i ) % 3 ], x * 6 + 1, y * 6 + 1, 5, 5 ); } };
	L[ 'power.panel' ] = ( p ) => { p( '#d9793e', 0, 0, S, S ); for ( let x = 0; x < S; x += 8 ) p( '#c8692f', x, 0, 1, S ); p( '#c8692f', 0, 23, S, 1 ); };
	L[ 'power.hall' ] = ( p ) => { p( '#e08a4a', 0, 0, S, S ); p( '#4f9a72', 0, 8, S, 5 ); p( '#c8733a', 0, 23, S, 1 ); };
	L[ 'power.gate' ] = ( p, lit, i ) => { p( '#e08a4a', 0, 0, S, S ); p( '#9a5a34', 0, 21, S, 3 ); if ( i === 1 ) { p( '#8f92a8', 2, 5, 20, 19 ); for ( let y = 8; y < S; y += 3 ) p( '#a9adc4', 2, y, 20, 1 ); } else if ( i > 4 ) pane( p, lit, i, '#fff3e4', 4, 8, 16, 5, 3 ); };
	L[ 'power.tube' ] = ( p ) => { p( '#e3e5f0', 0, 0, S, S ); p( RED, 0, 1, S, 2 ); p( '#ffffff', 0, 3, S, 1 ); for ( let y = 7; y < S; y += 4 ) p( '#c8ccde', 0, y, S, 1 ); };

	for ( const [ id, [ tile, dark, light ] ] of Object.entries( ROOFS ) ) for ( const [ name, sky ] of [ [ '', false ], [ '.sky', true ] ] ) L[ 'roof.' + id + name ] = ( p, lit, i ) => {

		p( tile, 0, 0, S, S );
		for ( let y = 0; y < S; y += 3 ) { p( dark, 0, y + 2, S, 1 ); for ( let x = ( y & 1 ) * 2; x < S; x += 4 ) p( dark, x, y, 1, 2 ); p( light, ( i * 5 + y * 7 ) % 20, y, 3, 2 ); }
		if ( sky && i % 3 === 1 ) { p( '#fffaf4', 7, 10, 9, 8 ); p( '#7fa8e8', 8, 11, 7, 6 ); if ( i === 1 ) lit( WARM[ 0 ], 8, 11, 7, 6 ); }

	};
	L.dormer = ( p, lit, i ) => { p( '#5d5876', 0, 0, S, S ); p( '#fffaf4', 4, 5, 16, 18 ); pane( p, lit, i, '#fffaf4', 6, 7, 12, 15, 3 ); };
	L.white = ( p ) => p( '#ffffff', 0, 0, S, S );
	return L;

}

const C_BRASS = '#ffd45a';

// Builds all houses into blocks and yields the progress, 0 to 1. tools as in buildCity
export function* buildHouses( city, scene, { add, mat, pixels } ) {

	furnish( city, city.places );
	yield 0.05;
	const L = rows(), names = Object.keys( L ), N = names.length, row = new Map( names.map( ( n, i ) => [ n, i ] ) );
	const paint = ( dark ) => pixels( S * BAYS, S * N, ( px ) => {

		if ( dark ) px( '#000000', 0, 0, S * BAYS, S * N );
		names.forEach( ( n, r ) => { for ( let i = 0; i < BAYS; i ++ ) {

			const put = ( c, x, y, w = 1, h = 1 ) => { const x0 = Math.max( 0, x ), y0 = Math.max( 0, y ), x1 = Math.min( S, x + w ), y1 = Math.min( S, y + h ); if ( x1 > x0 && y1 > y0 ) px( c, i * S + x0, r * S + y0, x1 - x0, y1 - y0 ); };
			dark ? L[ n ]( () => {}, put, i ) : L[ n ]( put, () => {}, i );

		} } );

	} );
	const wall = mat( { map: paint( false ), vertexColors: true } ); wall.userData.glow = 1.1; wall.userData.lit = paint( true );   // see night.js

	const blocks = new Map(), tone = new THREE.Color(), of = ( h ) => { const n = Math.floor( h.box[ 0 ] / TILE ) + ',' + Math.floor( h.box[ 2 ] / TILE ); if ( ! blocks.has( n ) ) blocks.set( n, { pos: [], uv: [], col: [] } ); return blocks.get( n ); };
	// v of a row: 0 at its bottom, 1 at its top, a hair inside so that the next row does not shine through
	const V = ( name, v ) => 1 - ( row.get( name ) + 1 - Math.min( 0.995, Math.max( 0.005, v ) ) ) / N, U = ( bays ) => bays / BAYS;
	// Flat face through the points P [ x, y, z ], visible from the direction out. uv: [ bays, 0 to 1 ] per point
	const face = ( o, name, color, out, P, uv = P.map( () => [ 0.5, 0.5 ] ) ) => {

		tone.set( color );
		for ( let i = 2; i < P.length; i ++ ) {

			const T = [ 0, i - 1, i ], [ a, b, c ] = T.map( ( k ) => P[ k ] ), u = b.map( ( q, k ) => q - a[ k ] ), v = c.map( ( q, k ) => q - a[ k ] );
			if ( ( u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ] ) * out[ 0 ] + ( u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ] ) * out[ 1 ] + ( u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ) * out[ 2 ] < 0 ) T.reverse();
			for ( const k of T ) { o.pos.push( ...P[ k ] ); o.uv.push( U( uv[ k ][ 0 ] ), V( name, uv[ k ][ 1 ] ) ); o.col.push( tone.r, tone.g, tone.b ); }

		}

	};
	const sheet = ( o, h, y, color, up, ring = null ) => {

		const v = ( ring ? [ ring ] : h.rings ).map( ( R ) => R.map( ( p ) => new THREE.Vector2( ...p ) ) ), all = v.flat();
		for ( const t of THREE.ShapeUtils.triangulateShape( v[ 0 ], v.slice( 1 ) ) ) face( o, 'white', color, [ 0, up ? 1 : - 1, 0 ], t.map( ( i ) => [ all[ i ].x, y, all[ i ].y ] ) );

	};
	const roofOf = ( h ) => h.kind === 'old' ? [ 'red', 'red', 'rust', 'slate' ][ h.dice( 5 ) * 4 | 0 ] : [ 'slate', 'red', 'rust', 'slate' ][ h.dice( 5 ) * 4 | 0 ];
	const rim = ( h ) => h.kind === 'old' ? '#fff6ea' : h.kind === 'power' ? '#8d92a8' : h.kind === 'ihme' ? '#3f3b54' : '#d8d3e4', lid = ( h ) => h.kind === 'depot' ? '#b9bfd2' : h.kind === 'ihme' ? h.high < 25 ? '#a9ad8c' : '#7a768e' : h.kind === 'power' ? '#aeb4ca' : [ '#b9b2c8', '#a8a0ba', '#c9c2b8' ][ h.dice( 6 ) * 3 | 0 ];

	// ---------- Walls ----------
	let n = 0;
	for ( const f of city.fronts ) {

		const { h, a, b, from, to, open } = f, o = of( h ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = - ( b[ 1 ] - a[ 1 ] ) / l, nz = ( b[ 0 ] - a[ 0 ] ) / l;
		const at = ( u, out = 0 ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l + nx * out, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l + nz * out ], bottom = open ? Math.min( CITY.arch, h.eaves - 0.4 ) : h.base, shade = 0.94 + h.dice( 4 ) * 0.06, tint = tone.setRGB( shade, shade, shade ).getHex();
		for ( const plot of plots( h, a, b ) ) {

			const s = Math.max( from, plot.from ), e = Math.min( to, plot.to ), wide = plot.to - plot.from;
			if ( e - s < 0.02 ) continue;
			const p = at( s ), q = at( e ), bays = wide < 1.7 ? 0 : Math.max( 1, Math.round( wide / BAY ) ), first = h.dice( Math.round( plot.from ) + 7 ) * BAYS | 0;
			for ( const [ name, y0, y1 ] of storeys( h, f, plot.look ) ) {

				const y = Math.max( y0, bottom );
				if ( y >= y1 ) continue;
				const bay = ( d ) => name === 'ihme.end' ? d / l * BAYS : bays ? first + ( d - plot.from ) / wide * bays : 0.02 + 0.06 * ( d - plot.from ) / wide, u0 = bay( s ), u1 = bay( e ), v = ( y - y0 ) / ( y1 - y0 );
				face( o, name, tint, [ nx, 0, nz ], [ [ p[ 0 ], y, p[ 1 ] ], [ q[ 0 ], y, q[ 1 ] ], [ q[ 0 ], y1, q[ 1 ] ], [ p[ 0 ], y1, p[ 1 ] ] ], [ [ u0, v ], [ u1, v ], [ u1, 1 ], [ u0, 1 ] ] );

			}

			if ( f.view === 'party' || h.eaves - h.base < 1 ) continue;
			const c = at( s, 0.14 ), d = at( e, 0.14 ), y = h.eaves;
			face( o, 'white', rim( h ), [ nx, 0, nz ], [ [ c[ 0 ], y - 0.4, c[ 1 ] ], [ d[ 0 ], y - 0.4, d[ 1 ] ], [ d[ 0 ], y + 0.05, d[ 1 ] ], [ c[ 0 ], y + 0.05, c[ 1 ] ] ] );
			if ( ! open && h.roof && h.kind === 'old' && f.view === 'street' && ! ( h.roof.along && ! h.roof.along.some( ( i ) => h.rings[ 0 ][ i ] === a ) ) ) attic( o, h, at, [ nx, nz ], s, e, plot.look, tint );

		}

		if ( ++ n % 500 === 0 ) yield 0.05 + 0.5 * n / city.fronts.length;

	}

	// Gable over the middle of a front, dormers beside it. Both grow out of the roof behind the wall
	function attic( o, h, at, [ nx, nz ], s, e, look, tint ) {

		const { slope, rise } = h.roof, [ least, most ] = HOUSES.gable, y = h.eaves, wide = Math.min( ( e - s ) * 0.48, most ), mid = ( s + e ) / 2, roof = 'roof.' + roofOf( h ), P = ( u, up, back = 0 ) => { const p = at( u, - back ); return [ p[ 0 ], y + up, p[ 1 ] ]; };
		if ( e - s < least || rise < 2.6 ) return;
		const top = Math.min( rise * 0.97, wide * 0.62 + 1.9 ), low = Math.min( 1.9, top * 0.45 ), u0 = mid - wide / 2, u1 = mid + wide / 2, d = top / slope, k = low / slope, bays = Math.max( 1, Math.round( wide / 2 ) ), tx = - nz, tz = nx;
		face( o, look + '.arch', tint, [ nx, 0, nz ], [ P( u0, 0 ), P( u1, 0 ), P( u1, low ), P( u0, low ) ], [ [ 0, 0.05 ], [ bays, 0.05 ], [ bays, 0.95 ], [ 0, 0.95 ] ] );
		face( o, look + '.gable', tint, [ nx, 0, nz ], [ P( u0, low ), P( u1, low ), P( mid, top ) ], [ [ 0, 0 ], [ 2, 0 ], [ 1, 1 ] ] );
		// at() runs along a-b, its direction is ( nz, - nx )
		for ( const [ u, w ] of [ [ u0, - 1 ], [ u1, 1 ] ] ) {

			face( o, 'wall', tint, [ - tx * w, 0, - tz * w ], [ P( u, 0 ), P( u, low ), P( u, low, k ) ] );
			const over = u + w * 0.25, drop = low - 0.25 * ( top - low ) / ( wide / 2 );
			face( o, roof, '#ffffff', [ - tx * w, 1, - tz * w ], [ P( over, drop, - 0.25 ), P( mid, top, - 0.25 ), P( mid, top, d ), P( over, drop, k ) ], [ [ 0, 0 ], [ 0, 1 ], [ d / 3, 1 ], [ k / 3, 0 ] ] );

		}

		for ( const u of [ ( s + u0 ) / 2, ( e + u1 ) / 2 ] ) if ( u0 - s > 2.2 && h.dice( u ) < 0.85 ) {

			const back = 0.7, y0 = back * slope, y1 = y0 + 1.7, deep = y1 / slope, r = 0.75;
			if ( y1 > rise ) continue;
			face( o, 'dormer', '#ffffff', [ nx, 0, nz ], [ P( u - r, y0, back ), P( u + r, y0, back ), P( u + r, y1, back ), P( u - r, y1, back ) ], [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ] );
			for ( const w of [ - 1, 1 ] ) face( o, 'white', '#6a6484', [ - tx * w, 0, - tz * w ], [ P( u + w * r, y0, back ), P( u + w * r, y1, back ), P( u + w * r, y1, deep ) ] );
			for ( const w of [ - 1, 1 ] ) face( o, 'white', '#5d5876', [ - tx * w, 1, - tz * w ], [ P( u + w * ( r + 0.15 ), y1 - 0.05, back - 0.15 ), P( u, y1 + 0.5, back - 0.15 ), P( u, y1 + 0.5, Math.min( rise, y1 + 0.5 ) / slope ), P( u + w * ( r + 0.15 ), y1 - 0.05, deep ) ] );
			face( o, 'white', '#fffaf4', [ nx, 0, nz ], [ P( u - r, y1, back ), P( u + r, y1, back ), P( u, y1 + 0.5, back ) ] );

		}

	}

	// ---------- Roofs ----------
	n = 0;
	for ( const h of city.houses ) {

		const o = of( h ), R = h.rings[ 0 ], y = h.eaves, r = h.roof;
		if ( h.base > 0 ) sheet( o, h, h.base, '#b8b0c4', false );
		if ( ! r ) sheet( o, h, h.high, lid( h ), true );
		else {

			const tiles = 'roof.' + roofOf( h ) + ( h.kind === 'new' || h.dice( 8 ) < 0.4 ? '.sky' : '' ), top = y + r.rise;
			const slope = ( a, b, c, d ) => { const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), w = Math.max( 1, Math.round( l / 4 ) ), ux = ( b[ 0 ] - a[ 0 ] ) / l, uz = ( b[ 1 ] - a[ 1 ] ) / l, along = ( p ) => ( ( p[ 0 ] - a[ 0 ] ) * ux + ( p[ 1 ] - a[ 1 ] ) * uz ) / l * w; face( o, tiles, '#ffffff', [ - uz, 0.5, ux ], [ [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], [ c[ 0 ], top, c[ 1 ] ], [ d[ 0 ], top, d[ 1 ] ] ], [ [ 0, 0 ], [ w, 0 ], [ along( c ), 1 ], [ along( d ), 1 ] ] ); };
			const stacks = [];
			if ( r.ridge ) {

				const [ i, k ] = r.along, [ p, q ] = r.ridge, gable = h.kind === 'old' || h.look === 'clinker' ? 'wall' : 'plaster';
				slope( R[ i ], R[ i + 1 ], q, p ); slope( R[ k ], R[ ( k + 1 ) % 4 ], p, q );
				for ( const [ a, b, m ] of [ [ R[ i + 1 ], R[ k ], q ], [ R[ ( k + 1 ) % 4 ], R[ i ], p ] ] ) { const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 3; face( o, gable, '#ffffff', [ - ( b[ 1 ] - a[ 1 ] ), 0, b[ 0 ] - a[ 0 ] ], [ [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], [ m[ 0 ], top, m[ 1 ] ] ], [ [ 0, 0 ], [ l, 0 ], [ l / 2, 1 ] ] ); }
				for ( const t of [ 0.22, 0.78 ] ) stacks.push( [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ] );

			} else {

				R.forEach( ( a, i ) => { const k = ( i + 1 ) % R.length; slope( a, R[ k ], r.top[ k ], r.top[ i ] ); } );
				sheet( o, h, top, { red: '#c4503c', rust: '#ab4438', slate: '#544f6c' }[ roofOf( h ) ], true, r.top );
				for ( const i of [ 0, R.length >> 1 ] ) stacks.push( r.top[ i ] );

			}

			if ( h.kind !== 'low' || h.dice( 9 ) < 0.5 ) for ( const [ x, z ] of stacks ) box( o, x, z, 0.45, top - 0.9, top + 1.1, h.kind === 'new' ? '#e8dfd8' : '#b8513c' );

		}

		if ( ++ n % 80 === 0 ) yield 0.55 + 0.25 * n / city.houses.length;

	}

	function box( o, x, z, r, y0, y1, color ) {

		const K = [ [ - r, - r ], [ r, - r ], [ r, r ], [ - r, r ] ].map( ( [ a, b ] ) => [ x + a, z + b ] );
		K.forEach( ( a, i ) => { const b = K[ ( i + 1 ) % 4 ]; face( o, 'white', color, [ ( a[ 0 ] + b[ 0 ] ) / 2 - x, 0, ( a[ 1 ] + b[ 1 ] ) / 2 - z ], [ [ a[ 0 ], y0, a[ 1 ] ], [ b[ 0 ], y0, b[ 1 ] ], [ b[ 0 ], y1, b[ 1 ] ], [ a[ 0 ], y1, a[ 1 ] ] ] ); } );
		face( o, 'white', '#4a4258', [ 0, 1, 0 ], K.map( ( [ a, b ] ) => [ a, y1, b ] ) );

	}

	landmarks( city, scene, { mat, pixels } );
	n = 0;
	for ( const o of blocks.values() ) {

		const q = new THREE.BufferGeometry();
		q.setAttribute( 'position', new THREE.Float32BufferAttribute( o.pos, 3 ) ); q.setAttribute( 'uv', new THREE.Float32BufferAttribute( o.uv, 2 ) ); q.setAttribute( 'color', new THREE.Float32BufferAttribute( o.col, 3 ) );
		q.computeVertexNormals();
		add( q, wall );
		yield 0.8 + 0.2 * ++ n / blocks.size;

	}

}

// Corner tower with an onion dome (places with dome: [ x, z ], the closest corner cut off) and names high up on the walls (sign)
function landmarks( city, scene, { mat, pixels } ) {

	const board = ( text, color, back, f, y, w ) => {

		const { a, b } = f, l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = - ( b[ 1 ] - a[ 1 ] ) / l, nz = ( b[ 0 ] - a[ 0 ] ) / l;
		const map = pixels( 128, 20, ( px, g ) => { px( back, 0, 0, 128, 20 ); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 19px "Pixelify Sans", monospace'; g.fillText( text, 64, 11, 120 ); } );
		const m = mat( { map } ); m.userData.glow = 0.9;
		const s = new THREE.Mesh( new THREE.PlaneGeometry( w, w * 20 / 128 ), m );
		s.position.set( ( a[ 0 ] + b[ 0 ] ) / 2 + nx * 0.2, y, ( a[ 1 ] + b[ 1 ] ) / 2 + nz * 0.2 ); s.rotation.y = Math.atan2( nx, nz );
		scene.add( s );

	};
	const middle = ( { a, b }, [ x, z ] ) => Math.hypot( ( a[ 0 ] + b[ 0 ] ) / 2 - x, ( a[ 1 ] + b[ 1 ] ) / 2 - z );
	for ( const { dome, sign, colors = [ '#2f2a48', '#fffaf4' ] } of city.places || [] ) if ( dome ) {

		const f = city.fronts.filter( ( q ) => ! q.open ).sort( ( p, q ) => middle( p, dome ) - middle( q, dome ) )[ 0 ], { a, b, h } = f, l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = - ( b[ 1 ] - a[ 1 ] ) / l, nz = ( b[ 0 ] - a[ 0 ] ) / l;
		const pale = '#dcd8ea', white = '#fbf9ff', slate = '#5d6078', red = '#b8404a', r = l * 0.6, tower = new THREE.Group();
		// [ radius from, to, height from, to, color ]
		for ( const [ r0, r1, y0, y1, color ] of [ [ r, r, - 0.6, 2.4, pale ], [ r * 1.1, r * 1.1, 2.4, 2.8, white ], [ r * 1.05, r * 1.1, 2.8, 4, slate ], [ r * 1.1, r * 0.92, 4, 5.4, slate ], [ r * 0.92, r * 0.4, 5.4, 6.8, slate ], [ r * 0.36, r * 0.36, 6.8, 8.6, red ], [ r * 0.5, r * 0.5, 8.6, 8.9, red ], [ r * 0.42, 0.04, 8.9, 13, slate ] ] ) {

			const q = new THREE.Mesh( new THREE.CylinderGeometry( r1, r0, y1 - y0, 8 ).toNonIndexed(), mat( { color } ) );
			q.geometry.computeVertexNormals(); q.position.y = ( y0 + y1 ) / 2; q.castShadow = true; tower.add( q );

		}

		const glass = mat( { color: '#4a5f9c' } );
		for ( let i = 0; i < 8; i ++ ) for ( const [ d, y, w, t ] of [ [ r * 0.93, 1.2, 0.7, 1.3 ], [ r * 0.345, 7.7, 0.45, 1 ] ] ) { const q = new THREE.Mesh( new THREE.PlaneGeometry( w, t ), glass ), v = ( i + 0.5 ) * Math.PI / 4; q.position.set( Math.sin( v ) * d, y, Math.cos( v ) * d ); q.rotation.y = v; tower.add( q ); }
		tower.position.set( ( a[ 0 ] + b[ 0 ] ) / 2 - nx * r * 0.85, h.eaves, ( a[ 1 ] + b[ 1 ] ) / 2 - nz * r * 0.85 ); tower.rotation.y = Math.atan2( nx, nz ) + Math.PI / 8;
		scene.add( tower );
		if ( sign ) board( sign, ...colors, f, 3.8, l * 1.1 );

	} else if ( sign ) {

		// On top of the tallest house of the place, on every wide side
		const inside = ( { box: k }, [ x0, x1, z0, z1 ] ) => ( k[ 0 ] + k[ 1 ] ) / 2 > x0 && ( k[ 0 ] + k[ 1 ] ) / 2 < x1 && ( k[ 2 ] + k[ 3 ] ) / 2 > z0 && ( k[ 2 ] + k[ 3 ] ) / 2 < z1, area = city.places.find( ( p ) => p.sign === sign ).area;
		const h = city.houses.filter( ( q ) => inside( q, area ) && ! q.base ).sort( ( p, q ) => q.high - p.high )[ 0 ];
		if ( h ) for ( const f of city.fronts ) if ( f.h === h && ! f.open && f.to - f.from > 13 ) board( sign, ...colors, f, h.high - 2.6, Math.min( 26, f.to - f.from - 1 ) );

	}

}
