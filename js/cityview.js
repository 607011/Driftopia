// The city on screen (tracks with city): ground with the streets, houses, rivers, bridges, trees.
// Where all of that is and what stops a car is in city.js.
import * as THREE from 'three';
import { CITY, BRIDGE, PATH, PASSAGE, ONEWAY } from './city.js';

const PX = 4;        // pixels per metre of the painted ground
const TILE = 110;    // m, houses are drawn in blocks of this size
const STOREY = 3;
const DOUGH = [ '#f2b866', '#e8a14e', '#f6cb84', '#dd8f45', '#ffb38a', '#f7a3c4', '#ffe0a0', '#a8dcc8', '#b98cf0', '#8fc8f5' ], ICING = [ '#fff6fb', '#ff8fd0', '#fff6fb', '#7a4630', '#fff0bd', '#fff6fb' ];

// tools: add, mat, pixels, rnd and the palette C of world.js. Yields the progress, returns { roads, update( clock ) }
export function* buildCity( city, scene, { add, mat, pixels, rnd, C, land } ) {

	const [ x0, x1, z0, z1 ] = city.area.map( ( v, i ) => v + ( i % 2 ? 1 : - 1 ) * city.rest ), W = x1 - x0, D = z1 - z0, mx = ( x0 + x1 ) / 2, mz = ( z0 + z1 ) / 2;

	// ---------- Ground: one big picture, the rivers are holes in it ----------
	const canvas = document.createElement( 'canvas' );
	canvas.width = W * PX; canvas.height = D * PX;
	const g = canvas.getContext( '2d' );
	g.imageSmoothingEnabled = false;
	g.setTransform( PX, 0, 0, PX, - x0 * PX, - z0 * PX );
	g.lineJoin = 'round';
	const stuff = ( base, spots, n, w = 2, h = 1 ) => {

		const t = pixels( 64, 64, ( px ) => { px( base, 0, 0, 64, 64 ); for ( let i = 0; i < n; i ++ ) px( spots[ i % spots.length ], rnd() * ( 64 - w ) | 0, rnd() * ( 64 - h ) | 0, w, h ); } ), p = g.createPattern( t.image, 'repeat' );
		p.setTransform( new DOMMatrix().scale( 1 / PX ) );
		return p;

	};
	const road = stuff( C.road, [ C.roadDark, C.roadLight ], 130, 2, 2 ), paving = stuff( '#ffd79a', [ '#f7c67e', '#ffe6b8', '#eeb468' ], 150 ), lawn = stuff( C.ground, [ C.groundDark, '#7ff7c4', C.yellow, C.pink ], 60 );
	const plaza = stuff( '#ffc3dc', [ '#ffb0d0', '#ffd9ea' ], 120, 3, 1 ), lot = stuff( C.roadLight, [ C.road, '#9a70ff' ], 90 ), path = stuff( '#fff0cf', [ '#ffe3ae', '#ffffff' ], 90 );

	const trace = ( P, close ) => { g.moveTo( ...P[ 0 ] ); for ( let i = 1; i < P.length; i ++ ) g.lineTo( ...P[ i ] ); if ( close ) g.closePath(); };
	const fill = ( L, style ) => { g.fillStyle = style; for ( const s of L ) { g.beginPath(); for ( const R of s.rings ) trace( R, true ); g.fill( 'evenodd' ); } };
	const line = ( P, width, style, dash = [] ) => { g.beginPath(); trace( P ); g.lineWidth = width; g.strokeStyle = style; g.setLineDash( dash ); g.stroke(); g.setLineDash( [] ); };
	const beside = ( P, d ) => P.map( ( p, i ) => { const a = P[ Math.max( 0, i - 1 ) ], b = P[ Math.min( P.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ p[ 0 ] - ( b[ 1 ] - a[ 1 ] ) / l * d, p[ 1 ] + ( b[ 0 ] - a[ 0 ] ) / l * d ]; } );
	const ways = city.streets.filter( ( s ) => ! ( s.flags & PATH ) ), paths = city.streets.filter( ( s ) => s.flags & PATH );
	const paint = () => {

		g.fillStyle = paving; g.fillRect( x0, z0, W, D );
		fill( city.green, lawn ); fill( city.parking, lot ); fill( city.squares, plaza );
		g.lineCap = 'butt';
		for ( const s of paths ) line( s.P, s.width, path );
		g.lineCap = 'round';
		for ( const s of ways ) if ( s.kind !== 'pedestrian' ) line( s.P, s.width + 0.5, C.white );   // kerb, outside of the real width
		for ( const s of ways ) line( s.P, s.width, s.kind === 'pedestrian' ? plaza : road );
		g.lineCap = 'butt';
		// Dividing lines between the lanes, where there is more than one
		for ( const s of ways ) if ( s.lanes > 1 && s.width >= 5 ) for ( let i = 1; i < s.lanes; i ++ ) line( beside( s.P, ( i / s.lanes - 0.5 ) * s.width ), 0.25, s.flags & ONEWAY ? C.white : C.yellow, [ 3, 4.5 ] );
		// Donuts in the backyards: dough, icing, sprinkles
		for ( const { x, z, outer, rock } of city.yards ) {

			const hole = rock + 1.2, mid = ( outer + hole ) / 2, ring = ( r, width, style ) => { g.beginPath(); g.arc( x, z, r, 0, Math.PI * 2 ); g.lineWidth = width; g.strokeStyle = style; g.stroke(); };
			ring( mid, outer - hole, '#d98f4e' ); ring( mid, outer - hole - 1.4, C.pink );
			for ( let i = 0, n = Math.round( outer * 7 ); i < n; i ++ ) {

				const a = i * 2.4, r = hole + 1.2 + ( outer - hole - 2.4 ) * ( i * 0.618 % 1 ), px = x + Math.sin( a ) * r, pz = z + Math.cos( a ) * r, b = i * 1.7;
				line( [ [ px, pz ], [ px + Math.sin( b ) * 0.8, pz + Math.cos( b ) * 0.8 ] ], 0.3, [ C.white, C.yellow, C.blue, C.lime ][ i % 4 ] );

			}

		}

		// The floor of the workshops, with arrows leading in
		for ( const { x, z, yaw } of city.shops ) {

			g.save(); g.translate( x, z ); g.rotate( - yaw );
			const { long, half } = CITY.hall;
			for ( let i = 0; i < long; i ++ ) for ( let k = 0; k < 6; k ++ ) { g.fillStyle = ( i + k ) % 2 ? C.white : C.pink; g.fillRect( - half + k * half / 3, - long / 2 + i, half / 3, 1 ); }
			g.restore();

		}

		// Stop lines at the traffic lights
		for ( const l of city.lights.lines ) { const c = Math.cos( l.yaw ), s = Math.sin( l.yaw ), a = l.oneway ? - l.half : 0.1; line( [ [ l.x - c * a, l.z + s * a ], [ l.x - c * l.half, l.z + s * l.half ] ], 0.6, C.white ); }
		for ( const P of city.tram ) for ( const e of [ - 0.72, 0.72 ] ) line( beside( P, e ), 0.25, '#c9bdf0' );

	};
	const decks = ways.concat( paths ).filter( ( s ) => s.flags & BRIDGE );
	paint();
	yield 0.12;
	g.globalCompositeOperation = 'destination-out'; fill( city.water, '#000' ); g.globalCompositeOperation = 'source-over';
	g.save(); g.beginPath();
	for ( const s of city.spans ) trace( s.rings[ 0 ], true );
	g.clip(); paint(); g.restore();
	for ( const s of decks ) for ( let i = 1; i < s.P.length; i ++ ) {   // bridges without an outline of their own

		const a = s.P[ i - 1 ], b = s.P[ i ];
		if ( city.spans.some( ( q ) => q.box[ 0 ] < Math.min( a[ 0 ], b[ 0 ] ) + 9 && q.box[ 1 ] > Math.max( a[ 0 ], b[ 0 ] ) - 9 && q.box[ 2 ] < Math.min( a[ 1 ], b[ 1 ] ) + 9 && q.box[ 3 ] > Math.max( a[ 1 ], b[ 1 ] ) - 9 ) ) continue;
		line( [ a, b ], s.width, s.flags & PATH ? path : road );

	}

	yield 0.25;
	const map = new THREE.CanvasTexture( canvas );
	// Coarse pixels in the distance as well. No anisotropy, it would blur them
	map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.colorSpace = THREE.SRGBColorSpace;
	const ground = mat( { map, flatShading: false, alphaTest: 0.5 } );
	add( new THREE.PlaneGeometry( W, D ).rotateX( - Math.PI / 2 ).translate( mx, 0, mz ), ground, false );
	const FAR = 500;
	for ( const [ a, b, c, d ] of [ [ x0 - FAR, x1 + FAR, z0 - FAR, z0 ], [ x0 - FAR, x1 + FAR, z1, z1 + FAR ], [ x0 - FAR, x0, z0, z1 ], [ x1, x1 + FAR, z0, z1 ] ] ) {

		const q = new THREE.PlaneGeometry( b - a, d - c ).rotateX( - Math.PI / 2 ).translate( ( a + b ) / 2, - 0.02, ( c + d ) / 2 ), p = q.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) q.attributes.uv.setXY( i, p.getX( i ) / 900, - p.getZ( i ) / 900 );
		add( q, land, false );

	}

	// ---------- Rivers: blue raspberry soda between walls of cake ----------
	const soda = pixels( 48, 48, ( px ) => {

		px( '#1fb6ff', 0, 0, 48, 48 );
		for ( let i = 0; i < 34; i ++ ) px( [ '#3cc6ff', '#12a2f0', '#5fd6ff' ][ i % 3 ], rnd() * 42 | 0, rnd() * 47 | 0, 3 + rnd() * 5 | 0, 1 );
		for ( let i = 0; i < 9; i ++ ) px( '#e6faff', rnd() * 46 | 0, rnd() * 47 | 0, 1 + ( i % 3 ), 1 );

	} );
	soda.repeat.set( W / 12, D / 12 );
	add( new THREE.PlaneGeometry( W, D ).rotateX( - Math.PI / 2 ).translate( mx, CITY.river, mz ), mat( { map: soda, flatShading: false, emissive: '#1f8fe0', emissiveIntensity: 0.2 } ), false );

	const block = () => ( { pos: [], uv: [], col: [] } ), tone = new THREE.Color();
	// Upright rectangle from a to b, seen with its right-hand side behind it
	const quad = ( o, a, b, y0, y1, color, u0 = 0.01, u1 = 0.01, v0 = 0.01, v1 = 0.01 ) => {

		o.pos.push( a[ 0 ], y0, a[ 1 ], b[ 0 ], y0, b[ 1 ], b[ 0 ], y1, b[ 1 ], a[ 0 ], y0, a[ 1 ], b[ 0 ], y1, b[ 1 ], a[ 0 ], y1, a[ 1 ] );
		o.uv.push( u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1 );
		tone.set( color ); for ( let i = 0; i < 6; i ++ ) o.col.push( tone.r, tone.g, tone.b );

	};
	const finish = ( o, material, shadow = true ) => {

		if ( ! o.pos.length ) return;
		const q = new THREE.BufferGeometry();
		q.setAttribute( 'position', new THREE.Float32BufferAttribute( o.pos, 3 ) ); q.setAttribute( 'uv', new THREE.Float32BufferAttribute( o.uv, 2 ) ); q.setAttribute( 'color', new THREE.Float32BufferAttribute( o.col, 3 ) );
		q.computeVertexNormals();
		add( q, material, shadow );

	};
	const plain = mat( { vertexColors: true } ), banks = block();
	for ( const [ a, b ] of city.quays ) { quad( banks, b, a, - 0.45, 0, C.white ); quad( banks, b, a, CITY.bed, - 0.45, '#d9935a' ); }
	finish( banks, plain, false );

	// ---------- Houses: biscuit walls with windows, icing on top ----------
	const N = 4, S = 16;   // storeys and windows per picture, pixels of each
	const windows = ( back, pane ) => pixels( N * S, N * S, ( px ) => {

		px( back, 0, 0, N * S, N * S );
		for ( let i = 0; i < N; i ++ ) for ( let k = 0; k < N; k ++ ) pane( px, i * S, k * S, ( i * 7 + k * 5 ) % 11 );

	} );
	const facade = windows( '#ffffff', ( px, x, y, n ) => { px( '#efe2d6', x, y + 15, 16, 1 ); px( '#fffaf4', x + 4, y + 3, 8, 10 ); px( n % 3 ? '#5a78c8' : '#7ea4e8', x + 5, y + 4, 6, 8 ); px( '#fffaf4', x + 7, y + 4, 1, 8 ); px( '#c9b8ff', x + 5, y + 4, 2, 2 ); px( '#e8d2c0', x + 3, y + 13, 10, 1 ); } );
	const lit = windows( '#000000', ( px, x, y, n ) => { if ( n % 5 < 2 ) { px( [ '#ffd27a', '#ffb35c', '#ffe7a8' ][ n % 3 ], x + 5, y + 4, 6, 8 ); px( '#000000', x + 7, y + 4, 1, 8 ); } } );
	const wall = mat( { map: facade, vertexColors: true } ); wall.userData.glow = 1.1; wall.userData.lit = lit;   // see night.js
	const blocks = new Map(), of = ( h ) => { const n = Math.floor( h.box[ 0 ] / TILE ) + ',' + Math.floor( h.box[ 2 ] / TILE ); if ( ! blocks.has( n ) ) blocks.set( n, block() ); return blocks.get( n ); };
	const dress = ( h ) => h.look ??= { dough: DOUGH[ Math.abs( Math.round( h.box[ 0 ] * 7 + h.box[ 2 ] * 13 ) ) % DOUGH.length ], icing: ICING[ Math.abs( Math.round( h.box[ 1 ] * 5 + h.box[ 3 ] * 3 ) ) % ICING.length ] };
	const at = ( a, b, u ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u ];
	let n = 0;
	for ( const { h, a, b, from, to, open } of city.fronts ) {

		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), o = of( h ), { dough, icing } = dress( h ), bottom = open ? Math.min( CITY.arch, h.high - 0.4 ) : h.base, p = at( a, b, from / l ), q = at( a, b, to / l );
		const tall = h.high - h.base, rows = Math.max( 1, Math.round( tall / STOREY ) ), cols = l < 1.8 || tall < 2 ? 0 : Math.max( 1, Math.round( l / STOREY ) ), v = ( y ) => cols ? ( y - h.base ) / tall * rows / N : 0.01;
		quad( o, p, q, bottom, h.high, dough, cols ? from / l * cols / N : 0.01, cols ? to / l * cols / N : 0.01, v( bottom ), v( h.high ) );
		const ox = - ( b[ 1 ] - a[ 1 ] ) / l * 0.14, oz = ( b[ 0 ] - a[ 0 ] ) / l * 0.14;   // a rim of icing
		if ( tall > 1 ) quad( o, [ p[ 0 ] + ox, p[ 1 ] + oz ], [ q[ 0 ] + ox, q[ 1 ] + oz ], h.high - 0.55, h.high + 0.05, icing );
		if ( ++ n % 600 === 0 ) yield 0.25 + 0.3 * n / city.fronts.length;

	}

	n = 0;
	const flat = ( o, h, y, color, up ) => {

		const v = h.rings.map( ( R ) => R.map( ( p ) => new THREE.Vector2( ...p ) ) ), all = v.flat();
		tone.set( color );
		for ( const t of THREE.ShapeUtils.triangulateShape( v[ 0 ], v.slice( 1 ) ) ) {

			const [ a, b, c ] = t.map( ( i ) => all[ i ] ), turn = ( b.x - a.x ) * ( c.y - a.y ) - ( b.y - a.y ) * ( c.x - a.x ) < 0;
			for ( const p of turn === up ? [ a, b, c ] : [ a, c, b ] ) { o.pos.push( p.x, y, p.y ); o.uv.push( 0.01, 0.01 ); o.col.push( tone.r, tone.g, tone.b ); }

		}

	};
	for ( const h of city.houses ) {

		flat( of( h ), h, h.high, dress( h ).icing, true );
		if ( h.base > 0 ) flat( of( h ), h, h.base, '#b98a62', false );
		if ( ++ n % 60 === 0 ) yield 0.55 + 0.2 * n / city.houses.length;

	}

	// Passages: walls and ceiling
	const tubes = block();
	for ( const [ a, b ] of city.sides ) quad( tubes, a, b, 0, CITY.arch, '#c98a55' );
	for ( const s of city.streets ) if ( s.flags & PASSAGE ) for ( let i = 1; i < s.P.length; i ++ ) {

		const a = s.P[ i - 1 ], b = s.P[ i ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), hx = ( b[ 1 ] - a[ 1 ] ) / l * s.width / 2, hz = - ( b[ 0 ] - a[ 0 ] ) / l * s.width / 2, y = CITY.arch - 0.01;
		tone.set( '#8f5a3a' );
		if ( l ) for ( const [ u, v ] of city.stretches( a, b, ( x, z ) => city.house( x, z ), 0.25 ) ) {

			const p = at( a, b, Math.max( 0, u / l ) ), q = at( a, b, Math.min( 1, v / l ) );
			for ( const [ c, e ] of [ [ p, 1 ], [ q, 1 ], [ q, - 1 ], [ p, 1 ], [ q, - 1 ], [ p, - 1 ] ] ) { tubes.pos.push( c[ 0 ] + hx * e, y, c[ 1 ] + hz * e ); tubes.uv.push( 0, 0 ); tubes.col.push( tone.r, tone.g, tone.b ); }

		}

	}

	finish( tubes, mat( { vertexColors: true, side: THREE.DoubleSide } ), false );
	yield 0.78;
	n = 0;
	for ( const o of blocks.values() ) { finish( o, wall ); yield 0.78 + 0.14 * ++ n / blocks.size; }

	// ---------- Railings, trees, the edge ----------
	const o = new THREE.Object3D(), many = ( geo, material, list, set ) => {

		if ( ! list.length ) return;
		const m = new THREE.InstancedMesh( geo, material, list.length );
		list.forEach( ( v, i ) => { o.position.set( 0, 0, 0 ); o.rotation.set( 0, 0, 0 ); o.scale.set( 1, 1, 1 ); const c = set( v ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); if ( c ) m.setColorAt( i, tone.set( c ) ); } );
		m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
		scene.add( m );

	};
	const bar = ( [ a, b ], y, w, h ) => { o.position.set( ( a[ 0 ] + b[ 0 ] ) / 2, y, ( a[ 1 ] + b[ 1 ] ) / 2 ); o.rotation.y = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); o.scale.set( w, h, Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) + 0.1 ); };
	const cube = new THREE.BoxGeometry( 1, 1, 1 );
	many( cube, mat( {} ), city.rails.flatMap( ( r ) => [ [ r, CITY.rail - 0.06, 0.16, 0.14, C.pink ], [ r, 0.55, 0.08, 0.08, C.white ], [ r, - 0.42, 0.3, 0.84, '#e8a55a' ] ] ), ( [ r, y, w, h, c ] ) => { bar( r, y, w, h ); return c; } );
	many( cube, mat( { color: C.white } ), city.rails.flatMap( ( [ a, b ] ) => { const k = Math.max( 1, Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 2 ) ); return Array.from( { length: k + 1 }, ( _, i ) => at( a, b, i / k ) ); } ), ( [ x, z ] ) => { o.position.set( x, CITY.rail / 2, z ); o.scale.set( 0.12, CITY.rail, 0.12 ); } );
	const stem = new THREE.CylinderGeometry( 0.16, 0.2, 3.4, 6 ).translate( 0, 1.7, 0 ), crown = new THREE.IcosahedronGeometry( 1, 1 );
	many( stem, mat( { color: '#8a5a3c' } ), city.trees, ( [ x, z ] ) => { o.position.set( x, 0, z ); } );
	many( crown, mat( {} ), city.trees.flatMap( ( [ x, z ], i ) => { const c = [ '#ff9ad5', '#8ff0cc', '#c9a0ff', '#ffe88a', '#ff7cc8' ][ i % 5 ], r = 1.7 + rnd() * 0.8; return [ [ x, 4.3, z, r, c ], [ x + 0.7, 5.4, z + 0.4, r * 0.7, c ] ]; } ), ( [ x, y, z, r, c ] ) => { o.position.set( x, y, z ); o.scale.setScalar( r ); return c; } );
	const planks = city.edge.flatMap( ( [ a, b ] ) => { const k = Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 2 ); return Array.from( { length: k }, ( _, i ) => [ [ at( a, b, i / k ), at( a, b, ( i + 1 ) / k ) ], i ] ); } );
	many( cube, mat( {} ), planks, ( [ r, i ] ) => { bar( r, 0.75, 0.3, 1.5 ); return i % 2 ? C.pink : C.white; } );

	// ---------- Traffic lights: a candy cane post, a box, three sweets that glow in turns ----------
	const { lines } = city.lights, face = ( l, y, out ) => { o.position.set( l.pole[ 0 ] - Math.sin( l.yaw ) * out, y, l.pole[ 1 ] - Math.cos( l.yaw ) * out ); o.rotation.y = l.yaw; };
	many( cube, mat( {} ), lines.flatMap( ( l ) => [ 0, 1, 2, 3, 4 ].map( ( i ) => [ l, i ] ) ), ( [ l, i ] ) => { face( l, 0.3 + i * 0.6, 0 ); o.scale.set( 0.2, 0.6, 0.2 ); return i % 2 ? C.white : C.pink; } );
	many( cube, mat( { color: C.night } ), lines, ( l ) => { face( l, 3.75, 0 ); o.scale.set( 0.75, 2, 0.5 ); } );
	const lamps = new THREE.InstancedMesh( new THREE.SphereGeometry( 0.27, 8, 6 ), new THREE.MeshBasicMaterial(), lines.length * 3 ), shown = [];
	lines.forEach( ( l, i ) => { for ( let k = 0; k < 3; k ++ ) { face( l, 4.38 - k * 0.63, 0.28 ); o.scale.set( 1, 1, 0.5 ); o.updateMatrix(); lamps.setMatrixAt( i * 3 + k, o.matrix ); lamps.setColorAt( i * 3 + k, tone.set( C.night ) ); } } );
	lamps.frustumCulled = false; scene.add( lamps );
	const LIT = [ [ 'red', '#ff2f4e', '#4a1030' ], [ 'amber', '#ffc21f', '#4a3518' ], [ 'green', '#4dff6a', '#10452c' ] ];
	const blink = () => lines.forEach( ( l, i ) => { const now = city.lights.state( l ); if ( shown[ i ] === now ) return; shown[ i ] = now; LIT.forEach( ( [ id, on, off ], k ) => lamps.setColorAt( i * 3 + k, tone.set( id === now ? on : off ) ) ); lamps.instanceColor.needsUpdate = true; } );
	blink();

	// ---------- Backyards: a stack of donuts to drive around ----------
	const pile = city.yards.flatMap( ( y ) => [ 0, 1, 2 ].map( ( i ) => [ y, i ] ) ), lay = ( [ y, i ], up ) => { o.position.set( y.x + ( i % 2 ) * 0.12, 0.36 + i * 0.68 + up, y.z ); o.scale.setScalar( 1 - i * 0.08 ); };
	many( new THREE.TorusGeometry( CITY.stack - 0.36, 0.36, 7, 16 ).rotateX( Math.PI / 2 ), mat( { color: '#d98f4e' } ), pile, ( p ) => { lay( p, 0 ); } );
	many( new THREE.TorusGeometry( CITY.stack - 0.36, 0.34, 7, 16 ).rotateX( Math.PI / 2 ), mat( {} ), pile, ( p ) => { lay( p, 0.09 ); return [ C.pink, '#6d3f3a', C.white ][ p[ 1 ] ]; } );

	// ---------- Workshops: a hall like a sugar cube box, open at both ends ----------
	for ( const { x, z, yaw } of city.shops ) {

		const { long, half, wall, high } = CITY.hall, hall = new THREE.Group(), W = half + wall;
		const part = ( w, h, l, px, py, pz, m ) => { const q = new THREE.Mesh( new THREE.BoxGeometry( w, h, l ), m ); q.position.set( px, py, pz ); q.castShadow = q.receiveShadow = true; hall.add( q ); return q; };
		const sugar = mat( { color: '#7fe8d2' } ), pink = mat( { color: C.pink } ), white = mat( { color: C.white } ), iron = mat( { color: '#8f86b8' } );
		for ( const e of [ - 1, 1 ] ) {

			part( wall, high, long, e * ( half + wall / 2 ), high / 2, 0, sugar );
			part( 0.06, 0.5, long, e * ( W + 0.03 ), 1.1, 0, pink );
			// Shelves with tyres and tools, flat enough not to be in the way
			for ( const s of [ - 4, 0, 4 ] ) { part( 0.1, 0.12, 2.6, e * ( half - 0.05 ), 1.9, s, white ); for ( const i of [ - 0.8, 0, 0.8 ] ) part( 0.1, 0.55, i ? 0.55 : 0.2, e * ( half - 0.05 ), 2.25, s + i, i ? iron : pink ); }

		}

		part( W * 2, high - CITY.arch, long, 0, ( high + CITY.arch ) / 2, 0, sugar );
		part( W * 2 + 0.6, 0.25, long + 0.6, 0, high + 0.12, 0, white );
		const board = new THREE.MeshBasicMaterial( { map: pixels( 256, 40, ( px, c ) => { px( C.night, 0, 0, 256, 40 ); px( C.pink, 0, 0, 256, 4 ); px( C.pink, 0, 36, 256, 4 ); c.fillStyle = C.yellow; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 25px "Pixelify Sans", monospace'; c.fillText( 'DRIVE-THRU REPAIRS', 128, 21, 244 ); } ) } );
		const lamp = new THREE.MeshBasicMaterial( { color: '#fff3c4' } );
		for ( const e of [ - 1, 1 ] ) {

			const sign = new THREE.Mesh( new THREE.PlaneGeometry( W * 2, W * 2 * 40 / 256 ), board );
			sign.position.set( 0, high + 0.2, e * ( long / 2 + 0.34 ) ); sign.rotation.y = e > 0 ? 0 : Math.PI; hall.add( sign );
			part( 0.25, 0.08, long * 0.8, e * 1.4, CITY.arch - 0.05, 0, lamp ).castShadow = false;

		}

		// A big spanner on the roof, to be seen from afar
		const spanner = new THREE.Group();
		for ( const [ w, h, px, py ] of [ [ 0.5, 3, 0, 0 ], [ 1.7, 0.6, 0, 1.6 ], [ 0.55, 1, - 0.58, 2.2 ], [ 0.55, 1, 0.58, 2.2 ] ] ) { const q = new THREE.Mesh( new THREE.BoxGeometry( w, h, 0.4 ), mat( { color: C.yellow } ) ); q.position.set( px, py, 0 ); q.castShadow = true; spanner.add( q ); }
		spanner.position.set( 0, high + 2.1, 0 ); spanner.rotation.z = - 0.5; hall.add( spanner );
		hall.position.set( x, 0, z ); hall.rotation.y = yaw; scene.add( hall );

	}

	// ---------- Ramps over the rivers: a biscuit with striped flanks ----------
	for ( const j of city.jumps ) {

		const N = 10, pos = [], col = [], idx = [], at = ( u, t, y ) => { const s = ( u - 1 ) * j.length; pos.push( j.x + Math.sin( j.yaw ) * s + Math.cos( j.yaw ) * t, y, j.z + Math.cos( j.yaw ) * s - Math.sin( j.yaw ) * t ); };
		const quad = ( color, ...P ) => { const n = pos.length / 3; for ( const p of P ) { at( ...p ); tone.set( color ); col.push( tone.r, tone.g, tone.b ); } idx.push( n, n + 1, n + 2, n, n + 2, n + 3 ); }, high = ( u ) => j.height * u ** 1.5 + 0.02, h = j.half;
		for ( let i = 0; i < N; i ++ ) {

			const a = i / N, b = ( i + 1 ) / N, stripe = i % 2 ? C.pink : C.white;
			quad( i % 2 ? '#ffb347' : '#ffc36e', [ a, - h, high( a ) ], [ b, - h, high( b ) ], [ b, h, high( b ) ], [ a, h, high( a ) ] );
			for ( const e of [ - h, h ] ) quad( stripe, [ a, e, 0 ], [ b, e, 0 ], [ b, e, high( b ) ], [ a, e, high( a ) ] );

		}

		quad( C.yellow, [ 1, - h, - 0.4 ], [ 1, h, - 0.4 ], [ 1, h, high( 1 ) ], [ 1, - h, high( 1 ) ] );
		const geo = new THREE.BufferGeometry();
		geo.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); geo.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) ); geo.setIndex( idx ); geo.computeVertexNormals();
		add( geo, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

	}

	yield 0.97;

	return { roads: [ ground ], blink, update: ( t ) => { soda.offset.y = Math.floor( t * 0.06 * 48 ) / 48 % 1; } };

}
