// The trams of a city on screen: a few plain blocks in few colours, like the simpler cars. Also their overhead
// wire, the tunnels in which they leave the world, and the boards at the stops. How they drive is in trams.js.
import * as THREE from 'three';
import { TRAMS } from './trams.js';
import { clock } from './timetable.js';

const GREEN = '#7fe62f', DEEP = '#4fae22', SILVER = '#d5d9ea', DARK = '#241640', GLASS = '#3a2a7e';
const LOOKS = [ { cab: GREEN, body: GREEN, band: '#fff6fb' }, { cab: SILVER, body: GREEN, band: DARK } ];   // the old ones and the new ones

// Collects boxes into one geometry with colours. nose: how much narrower and shorter the front end is at the top
function pile() {

	const pos = [], col = [], tone = new THREE.Color();
	const quad = ( ...p ) => { for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) { pos.push( ...p[ i ] ); col.push( tone.r, tone.g, tone.b ); } };
	return {
		// Middle in x, bottom, back end in z. front: half the width at the front, lean: m the top of the front leans back
		block( c, w, h, l, x, y, z, front = w / 2, lean = 0 ) {

			tone.set( c );
			const b = w / 2, A = [ x - b, y, z ], B = [ x + b, y, z ], C = [ x + front, y, z + l ], D = [ x - front, y, z + l ], up = ( [ a, , d ], k = 0 ) => [ a, y + h, d - k ];
			quad( A, D, up( D, lean ), up( A ) ); quad( C, B, up( B ), up( C, lean ) ); quad( D, C, up( C, lean ), up( D, lean ) ); quad( B, A, up( A ), up( B ) ); quad( up( A ), up( D, lean ), up( C, lean ), up( B ) ); quad( B, C, D, A );

		},
		done() {

			const g = new THREE.BufferGeometry();
			g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) ); g.computeVertexNormals();
			return g;

		},
	};

}

// The parts of a section with a cab, nose towards + z, and of the one in the middle
function shapes( { cab, body, band } ) {

	const [ long, short ] = TRAMS.parts, W = TRAMS.wide, H = TRAMS.high, front = pile(), glass = pile(), mid = pile(), pane = pile(), b = - long / 2, m = - short / 2, nose = 1.5;
	const flank = ( p, q, z, l, doors ) => {

		p.block( DARK, W - 0.5, 0.5, l, 0, 0.1, z );                             // bogies and everything else down there
		p.block( band, W + 0.1, 0.5, l - 0.5, 0, 1.05, z + 0.25 );
		p.block( SILVER, W - 0.6, 0.16, l - 1, 0, H, z + 0.5 );                    // stuff on the roof
		q.block( GLASS, W + 0.12, 0.95, l - 1, 0, 1.8, z + 0.5 );
		for ( const d of doors ) { p.block( DEEP, W + 0.2, 2.15, 1.5, 0, 0.62, d ); q.block( GLASS, W + 0.3, 1.35, 0.5, 0, 1.3, d + 0.17 ); q.block( GLASS, W + 0.3, 1.35, 0.5, 0, 1.3, d + 0.83 ); }

	};
	front.block( body, W, H - 0.5, long - nose - 0.8, 0, 0.5, b );
	front.block( cab, W, H - 0.5, 0.8, 0, 0.5, b + long - nose - 0.8 );
	front.block( cab, W, H - 0.5, nose, 0, 0.5, b + long - nose, W * 0.38, 0.35 );
	flank( front, glass, b, long - nose - 0.4, [ b + 1.4, b + long - nose - 2.6 ] );
	front.block( DARK, 0.7, 0.3, 0.5, 0, 0.45, b + long - 0.1 );                 // coupling
	// Windscreen: the front once more, a little larger, only its upper half
	glass.block( GLASS, W * 0.8, 1.15, nose, 0, 1.55, b + long - nose + 0.03, W * 0.34, 0.14 );
	mid.block( body, W, H - 0.5, short, 0, 0.5, m );
	flank( mid, pane, m, short, [ - 0.75 ] );
	for ( const e of [ - 1, 1 ] ) mid.block( DARK, W - 0.4, H - 0.7, TRAMS.gap + 0.3, 0, 0.6, e * ( short + TRAMS.gap ) / 2 - ( TRAMS.gap + 0.3 ) / 2 );   // bellows
	mid.block( DARK, 1.5, 0.08, 0.12, 0, 5.3, 0 ); for ( const x of [ - 0.45, 0.45 ] ) { mid.block( DARK, 0.08, 1.9, 0.1, x, H + 0.1, - 0.05, 0.04, 0 ); }   // pantograph
	return { front: front.done(), glass: glass.done(), mid: mid.done(), pane: pane.done() };

}

// tools: see buildCity. Returns update(), to be called for every picture
export function buildTrams( trams, scene, { add, mat, pixels, C } ) {

	const MOST = 24, o = new THREE.Object3D(), sets = [];
	// Windows are dark by day and lit at night, see night.js
	const dot = ( c ) => pixels( 1, 1, ( px ) => px( c, 0, 0 ) ), window = mat( { map: dot( GLASS ) } ); window.userData.glow = 1.3; window.userData.lit = dot( '#ffc668' );
	const paint = mat( { vertexColors: true } ), lots = ( geo, material, n, shadow = false ) => { const m = new THREE.InstancedMesh( geo, material, n ); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; scene.add( m ); return m; };
	for ( const look of LOOKS ) { const g = shapes( look ); for ( const k of [ 'glass', 'pane' ] ) { g[ k ].deleteAttribute( 'color' ); g[ k ].setAttribute( 'uv', new THREE.Float32BufferAttribute( new Float32Array( g[ k ].attributes.position.count * 2 ).fill( 0.5 ), 2 ) ); } sets.push( { front: lots( g.front, paint, MOST * 2, true ), glass: lots( g.glass, window, MOST * 2 ), mid: lots( g.mid, paint, MOST, true ), pane: lots( g.pane, window, MOST ) } ); }

	// Lamps, white in front and red behind, and the line above the windscreen
	const nose = TRAMS.parts[ 0 ] / 2, bulbs = ( color ) => { const p = pile(); for ( const x of [ - 0.62, 0.62 ] ) p.block( color, 0.34, 0.26, 0.1, x, 0.95, nose - 0.07 ); const m = mat( { color } ); m.userData.glow = 1.6; const g = p.done(); g.deleteAttribute( 'color' ); return lots( g, m, MOST ); };
	const white = bulbs( '#fffbd0' ), red = bulbs( '#ff3048' ), signs = new Map();
	const sign = ( { line, to } ) => {

		const k = `${ line } ${ to }`;
		if ( ! signs.has( k ) ) {

			const m = mat( { map: pixels( 128, 32, ( px, g ) => { px( '#140a26', 0, 0, 128, 32 ); g.fillStyle = '#ffb52e'; g.font = '700 22px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText( line ? `${ line } ${ to }` : to, 64, 17, 120 ); } ) } );
			m.userData.glow = 1.6;
			signs.set( k, lots( new THREE.PlaneGeometry( 1.8, 0.45 ).rotateX( - 0.12 ).translate( 0, 2.98, nose - 0.24 ), m, MOST ) );

		}

		return signs.get( k );

	};
	trams.routes.forEach( sign );

	// ---------- Overhead wire ----------
	const wire = [], high = 5.36, done = new Set(), hung = [];
	for ( const r of trams.routes ) for ( let i = 1; i < r.P.length; i ++ ) if ( done.size < done.add( `${ r.P[ i - 1 ] } ${ r.P[ i ] }` ).size ) wire.push( r.P[ i - 1 ][ 0 ], high, r.P[ i - 1 ][ 1 ], r.P[ i ][ 0 ], high, r.P[ i ][ 1 ] );
	// Every now and then it hangs between two houses
	for ( const r of trams.routes ) for ( let s = r.s0 + 20; s < r.s1; s += 32 ) {

		const [ x, z ] = trams.on( r, s );
		if ( hung.some( ( [ a, b ] ) => Math.hypot( a - x, b - z ) < 16 ) ) continue;
		const [ a, b ] = trams.on( r, s + 1 ), nx = b - z, nz = x - a, ends = [ 1, - 1 ].map( ( e ) => { for ( let d = 2; d < 18; d += 0.5 ) if ( trams.city.house( x + nx * d * e, z + nz * d * e )?.high > 7 ) return [ x + nx * d * e, z + nz * d * e ]; return null; } );
		if ( ends[ 0 ] && ends[ 1 ] ) hung.push( [ x, z ] );
		if ( ends[ 0 ] && ends[ 1 ] ) for ( const [ c, d ] of ends ) wire.push( x, high + 0.1, z, c, high + 1.2, d );

	}

	const lines = new THREE.LineSegments( new THREE.BufferGeometry().setAttribute( 'position', new THREE.Float32BufferAttribute( wire, 3 ) ), new THREE.LineBasicMaterial( { color: '#5a4680' } ) );
	lines.material.userData.far = true;
	lines.frustumCulled = false; scene.add( lines );

	// ---------- Tunnels at the edge of the world, one for all tracks that end there ----------
	const mouths = [];
	for ( const r of trams.routes ) for ( const [ s, e ] of [ [ r.s0, 1 ], [ r.s1, - 1 ] ] ) {

		const [ x, z ] = trams.on( r, s ), [ a, b ] = trams.on( r, s + e * 12 ), m = mouths.find( ( m ) => Math.hypot( m.x - x, m.z - z ) < 12 );
		if ( m ) { if ( ! m.all.some( ( p ) => Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) < 1 ) ) m.all.push( [ x, z ] ); } else mouths.push( { x, z, yaw: Math.atan2( a - x, b - z ), all: [ [ x, z ] ] } );

	}

	for ( const { yaw, all } of mouths ) {

		const x = all.reduce( ( s, p ) => s + p[ 0 ], 0 ) / all.length, z = all.reduce( ( s, p ) => s + p[ 1 ], 0 ) / all.length, wide = 5 + 2 * Math.max( ...all.map( ( p ) => Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) ) ), p = pile();
		for ( const e of [ - 1, 1 ] ) p.block( '#b5713c', 1.2, 6.4, 13, e * ( wide / 2 + 0.6 ), 0, - 0.5 );
		p.block( '#b5713c', wide + 2.4, 1, 13, 0, 5.8, - 0.5 ); p.block( C.white, wide + 3, 0.5, 13.6, 0, 6.8, - 0.8 );
		for ( let i = 0, n = Math.round( wide ); i <= n; i ++ ) p.block( i % 2 ? C.pink : C.yellow, 0.7, 0.7, 0.3, - wide / 2 + i * wide / n, 5.95, 12.4 );
		p.block( '#0c0618', wide, 5.8, 0.3, 0, 0, 11 );
		const m = add( p.done(), paint ); m.position.set( x, 0, z ); m.rotation.y = yaw;

	}

	// ---------- Boards at the stops: a post, and on both sides what comes next ----------
	const WIDE = 224, TALL = 64, boards = trams.boards.map( ( { i, x, z, yaw } ) => {

		const p = pile();
		for ( let k = 0; k < 5; k ++ ) p.block( k % 2 ? C.white : C.pink, 0.2, 0.6, 0.2, 0, k * 0.6, - 0.1 );
		p.block( DARK, 4.6, 1.5, 0.3, 0, 3, - 0.15 );
		const post = add( p.done(), paint ), map = pixels( WIDE, TALL, () => {} ), m = mat( { map } ), faces = [ 0, 1 ].map( ( k ) => new THREE.Mesh( new THREE.PlaneGeometry( 4.4, 4.4 * TALL / WIDE ).rotateY( k * Math.PI ).translate( 0, 3.75, k ? - 0.17 : 0.17 ), m ) );
		m.userData.glow = 1.6;
		post.position.set( x, 0, z ); post.rotation.y = yaw; post.add( ...faces );
		return { i, g: map.image.getContext( '2d' ), map, text: '' };

	} );
	const show = ( b ) => {

		const rows = trams.coming( b.i ).map( ( { line, to, due, wait } ) => [ `${ line }`, to, wait < 30e3 ? 'now' : wait < 59.5 * 60e3 ? `${ Math.round( wait / 60e3 ) } min` : clock( due ) ] ), text = rows.join();
		if ( text === b.text ) return;
		b.text = text;
		const { g } = b;
		g.fillStyle = '#140a26'; g.fillRect( 0, 0, WIDE, TALL ); g.fillStyle = '#ffb52e'; g.font = '700 19px "Pixelify Sans", monospace'; g.textBaseline = 'middle';
		rows.forEach( ( [ line, to, when ], k ) => { const y = 12 + k * 20.5; g.textAlign = 'left'; g.fillText( line, 5, y ); g.fillText( to, 30, y, 126 ); g.textAlign = 'right'; g.fillText( when, WIDE - 5, y ); } );
		b.map.needsUpdate = true;

	};
	let turn = 0;

	return () => {

		// One board per picture is plenty
		if ( boards.length && trams.live ) show( boards[ turn = ( turn + 1 ) % boards.length ] );
		const all = [ white, red, ...signs.values(), ...sets.flatMap( ( s ) => Object.values( s ) ) ];
		for ( const m of all ) m.count = 0;
		const put = ( m, b, turn = 0 ) => { o.position.set( b.x, 0, b.z ); o.rotation.set( 0, b.yaw + turn, 0 ); o.updateMatrix(); m.setMatrixAt( m.count ++, o.matrix ); };
		for ( const L of [ trams.trams, trams.parked ] ) for ( const t of L ) {

			const s = sets[ t.kind ], [ a, b, c ] = t.parts, dark = L === trams.parked;
			if ( ! a.out ) { put( s.front, a ); put( s.glass, a ); if ( ! dark ) { put( white, a ); put( sign( t.route ), a ); } }
			if ( ! b.out ) { put( s.mid, b ); put( s.pane, b ); }
			if ( ! c.out ) { put( s.front, c, Math.PI ); put( s.glass, c, Math.PI ); if ( ! dark ) put( red, c, Math.PI ); }

		}

		for ( const m of all ) m.instanceMatrix.needsUpdate = true;

	};

}
