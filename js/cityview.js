// The city on screen (tracks with city): ground with the streets, houses, rivers, bridges, trees.
// Where all of that is and what stops a car is in city.js.
import * as THREE from 'three';
import { LAMPS } from './lamps.js';
import { buildHouses } from './houseview.js';
import { buildAds, buildOrder } from './adsview.js';
import { buildTrams } from './tramview.js';
import { STUNT } from './stunt.js';
import { landGround, buildLand } from './landview.js';
import { LAND } from './land.js';
import { WRONG } from './oneway.js';
import { CITY, BRIDGE, PATH, PASSAGE, ONEWAY } from './city.js';

const PX = 4;        // pixels per metre of the painted ground

// tools: add, mat, pixels, rnd and the palette C of world.js. Yields the progress, returns { roads, update( clock ) }
export function* buildCity( city, scene, { add, mat, pixels, rnd, C, land } ) {

	const [ x0, x1, z0, z1 ] = city.area.map( ( v, i ) => v + ( i % 2 ? 1 : - 1 ) * city.rest ), W = x1 - x0, D = z1 - z0, mx = ( x0 + x1 ) / 2, mz = ( z0 + z1 ) / 2;

	// ---------- Ground: one big picture, the rivers are holes in it ----------
	const { land: country } = city, canvas = document.createElement( 'canvas' );
	canvas.width = country ? 8 : W * PX; canvas.height = country ? 8 : D * PX;   // too large for one picture, see landview.js
	let g = canvas.getContext( '2d' );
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
	const all = { ways: city.streets.filter( ( s ) => ! ( s.flags & PATH ) && ! s.over ), paths: city.streets.filter( ( s ) => s.flags & PATH ) };
	let { ways, paths } = all;
	const field = country && stuff( '#d9f08c', [ '#c8e66e', '#e8f8a8', '#fff08a' ], 130, 4, 1 ), wood = country && stuff( '#6fdcb0', [ '#5fcaa0', '#8ff0cc', '#58bd94' ], 120, 2, 2 ), dirt = country && stuff( '#d9a066', [ '#c98a55', '#e8b87e' ], 120, 2, 1 );
	const paint = () => {

		g.fillStyle = country ? field : paving; g.fillRect( x0, z0, W, D );
		if ( country ) { fill( country.towns, paving ); fill( country.woods, wood ); for ( const q of country.ditches ) line( q.P, q.w + 0.4, C.blue ); }
		fill( city.green, lawn ); fill( city.parking, lot ); fill( city.squares, plaza );
		g.lineCap = 'butt';
		for ( const s of paths ) line( s.P, s.width, path );
		g.lineCap = 'round';
		if ( country ) for ( const s of ways ) if ( LAND.loose.has( s.kind ) ) line( s.P, s.width, dirt );
		for ( const s of ways ) if ( s.kind !== 'pedestrian' && ! LAND.loose.has( s.kind ) ) line( s.P, s.width + 0.5, C.white );   // kerb, outside of the real width
		for ( const s of ways ) if ( ! LAND.loose.has( s.kind ) ) line( s.P, s.width, s.kind === 'pedestrian' ? plaza : road );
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

		// Parking bays, open towards the front
		const [ bw, bl ] = STUNT.bay;
		for ( const { x, z, yaw } of city.bays ) {

			g.save(); g.translate( x, z ); g.rotate( - yaw );
			g.fillStyle = lot; g.fillRect( - CITY.lot.pitch / 2, - CITY.lot.back, CITY.lot.pitch, bl / 2 + CITY.lot.back );
			g.fillStyle = C.white; for ( const e of [ - 1, 1 ] ) g.fillRect( e * CITY.lot.pitch / 2 - 0.13, - bl / 2, 0.26, bl );
			g.fillRect( - bw / 2, - bl / 2 - 0.1, bw, 0.25 );
			g.font = '700 2px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText( 'P', 0, 0.3 );
			g.restore();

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
		for ( const P of country?.railway || [] ) { line( P, 3.6, '#a89cc4' ); line( P, 2.5, '#7a4a36', [ 0.5, 0.9 ] ); for ( const e of [ - 0.72, 0.72 ] ) line( beside( P, e ), 0.25, '#4b3c80' ); }
		for ( const { P } of city.trams?.ways || [] ) for ( const e of [ - 0.72, 0.72 ] ) line( beside( P, e ), 0.28, '#5b4a96' );

	};
	let decks = ways.concat( paths ).filter( ( s ) => s.flags & BRIDGE );
	// grow: m the rivers are painted wider
	const wash = ( grow = 0 ) => {

	g.globalCompositeOperation = 'destination-out'; fill( city.water, '#000' ); if ( grow ) for ( const w of city.water ) line( [ ...w.rings[ 0 ], w.rings[ 0 ][ 0 ] ], grow, '#000' ); g.globalCompositeOperation = 'source-over';
	if ( grow ) return;
	g.save(); g.beginPath();
	for ( const s of city.spans ) trace( s.rings[ 0 ], true );
	g.clip(); paint(); g.restore();
	for ( const s of decks ) for ( let i = 1; i < s.P.length; i ++ ) {   // bridges without an outline of their own

		const a = s.P[ i - 1 ], b = s.P[ i ];
		if ( city.spans.some( ( q ) => q.box[ 0 ] < Math.min( a[ 0 ], b[ 0 ] ) + 9 && q.box[ 1 ] > Math.max( a[ 0 ], b[ 0 ] ) - 9 && q.box[ 2 ] < Math.min( a[ 1 ], b[ 1 ] ) + 9 && q.box[ 3 ] > Math.max( a[ 1 ], b[ 1 ] ) - 9 ) ) continue;
		if ( ! country || [ 0, 0.25, 0.5, 0.75, 1 ].some( ( u ) => city.wet( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u ) ) ) line( [ a, b ], s.width, s.flags & PATH ? path : LAND.loose.has( s.kind ) ? dirt : road );

	}

	};
	let floor = null;
	if ( country ) {

		// Only what is in the part to be painted
		const boxed = new Map( city.streets.map( ( s ) => { const xs = s.P.map( ( p ) => p[ 0 ] ), zs = s.P.map( ( p ) => p[ 1 ] ), r = s.width; return [ s, [ Math.min( ...xs ) - r, Math.max( ...xs ) + r, Math.min( ...zs ) - r, Math.max( ...zs ) + r ] ]; } ) ), bridges = decks;
		const draw = ( to, b, k, [ ox, oz ], grow ) => {

			const here = ( s ) => { const q = boxed.get( s ); return q[ 0 ] < b[ 1 ] && q[ 1 ] > b[ 0 ] && q[ 2 ] < b[ 3 ] && q[ 3 ] > b[ 2 ]; };
			ways = all.ways.filter( here ); paths = all.paths.filter( here ); decks = bridges.filter( here );
			g = to; g.imageSmoothingEnabled = false; g.lineJoin = 'round'; g.setTransform( k, 0, 0, k, - ox * k, - oz * k );
			g.save(); g.beginPath(); g.rect( b[ 0 ], b[ 2 ], b[ 1 ] - b[ 0 ], b[ 3 ] - b[ 2 ] ); g.clip(); paint(); wash( grow ); g.restore();

		};
		const steps = landGround( city, [ x0, x1, z0, z1 ], { add, mat, draw } );
		let r; while ( ! ( r = steps.next() ).done ) yield 0.25 * r.value;
		floor = r.value;

	} else { paint(); yield 0.12; wash(); }

	yield 0.25;
	const map = new THREE.CanvasTexture( canvas );
	// Coarse pixels in the distance as well. No anisotropy, it would blur them
	map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.colorSpace = THREE.SRGBColorSpace;
	const ground = mat( { map, flatShading: false, alphaTest: 0.5 } );
	if ( ! country ) add( new THREE.PlaneGeometry( W, D ).rotateX( - Math.PI / 2 ).translate( mx, 0, mz ), ground, false );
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

	// ---------- Houses ----------
	for ( const u of buildHouses( city, scene, { add, mat, pixels } ) ) yield 0.25 + 0.65 * u;
	const at = ( a, b, u ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u ];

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
	yield 0.92;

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
	const planks = city.edge.flatMap( ( [ a, b ] ) => { const k = Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / ( country ? 5 : 2 ) ); return Array.from( { length: k }, ( _, i ) => [ [ at( a, b, i / k ), at( a, b, ( i + 1 ) / k ) ], i ] ); } );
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

	// ---------- Street lamps: candy canes with a glowing sweet on the hook ----------
	const cane = new THREE.CatmullRomCurve3( [ [ 0, 0 ], [ 1.5, 0 ], [ 3, 0 ], [ LAMPS.high - 0.7, 0 ], [ LAMPS.high - 0.2, 0.22 ], [ LAMPS.high, LAMPS.arm / 2 ], [ LAMPS.high - 0.2, LAMPS.arm - 0.22 ], [ LAMPS.high - 0.6, LAMPS.arm ] ].map( ( [ y, z ] ) => new THREE.Vector3( 0, y, z ) ) );
	const stick = new THREE.TubeGeometry( cane, 26, 0.12, 6 ).toNonIndexed(), rings = stick.attributes.uv, tint = [];
	for ( let i = 0; i < rings.count; i += 3 ) { tone.set( Math.floor( ( rings.getX( i ) + rings.getX( i + 1 ) + rings.getX( i + 2 ) ) / 3 * 13 ) % 2 ? C.white : C.pink ); for ( let k = 0; k < 3; k ++ ) tint.push( tone.r, tone.g, tone.b ); }
	stick.setAttribute( 'color', new THREE.Float32BufferAttribute( tint, 3 ) ); stick.computeVertexNormals();
	let moving = [];
	const { list } = city.lamps, sweet = new THREE.MeshBasicMaterial( { color: '#fff0b8' } ), off = new THREE.Color( '#4a3a50' ), on = new THREE.Color( '#ffffff' );
	// In a large area only those around the car exist, slot: which one of the models it has
	const stock = country ? 500 : list.length;
	const canes = new THREE.InstancedMesh( stick, mat( { vertexColors: true } ), stock ), sweets = new THREE.InstancedMesh( new THREE.IcosahedronGeometry( 0.36, 1 ).translate( 0, LAMPS.high - 0.85, LAMPS.arm ), sweet, stock );
	const slots = new Map(), plant = ( p ) => {

		const i = country ? slots.get( p ) : p.i;
		if ( i === undefined ) return;
		o.position.set( p.x, 0, p.z ); o.scale.setScalar( p.gone ? 0 : 1 ); o.rotation.set( 0, p.yaw, 0 );
		if ( p.body ) { o.position.fromArray( p.body.position ); o.quaternion.fromArray( p.body.quaternion ); }
		o.updateMatrix(); canes.setMatrixAt( i, o.matrix ); sweets.setMatrixAt( i, o.matrix ); sweets.setColorAt( i, p.down ? off : on );

	};
	const dirty = () => { for ( const m of [ canes.instanceMatrix, sweets.instanceMatrix, sweets.instanceColor ] ) if ( m ) m.needsUpdate = true; };
	const gather = ( x, z ) => { slots.clear(); for ( const p of city.lamps.near.around( x - 240, x + 240, z - 240, z + 240 ) ) if ( slots.size < stock ) { slots.set( p, slots.size ); plant( p ); } canes.count = sweets.count = slots.size; dirty(); };
	if ( country ) { sweets.setColorAt( 0, on ); gather( city.start.x, city.start.z ); } else list.forEach( plant );
	canes.castShadow = canes.receiveShadow = true;
	for ( const m of [ canes, sweets ] ) { m.frustumCulled = false; scene.add( m ); }
	const posts = { sweet, height: LAMPS.high - 0.85, move( L ) { L.forEach( plant ); dirty(); } };

	// ---------- No entry: signs where a one-way street ends ----------
	const { signs } = city.oneway, dyed = ( g, color ) => { const q = g.index ? g.toNonIndexed() : g; tone.set( color ); q.setAttribute( 'color', new THREE.Float32BufferAttribute( Array.from( { length: q.attributes.position.count }, () => [ tone.r, tone.g, tone.b ] ).flat(), 3 ) ); return q; };
	const round = ( r, z, d ) => new THREE.CylinderGeometry( r, r, d, 14 ).rotateX( Math.PI / 2 ).translate( 0, WRONG.high, z );
	const join = ( L ) => { const g = new THREE.BufferGeometry(); for ( const k of [ 'position', 'normal', 'color' ] ) g.setAttribute( k, new THREE.Float32BufferAttribute( L.flatMap( ( q ) => [ ...q.attributes[ k ].array ] ), 3 ) ); return g; };
	const plate = join( [
		dyed( new THREE.CylinderGeometry( 0.06, 0.06, WRONG.high, 5 ).translate( 0, WRONG.high / 2, - 0.05 ), '#a89cc4' ),
		dyed( round( 0.62, 0, 0.05 ), C.white ), dyed( round( 0.55, 0.04, 0.05 ), '#e8142c' ), dyed( new THREE.BoxGeometry( 0.84, 0.2, 0.05 ).translate( 0, WRONG.high, 0.07 ), C.white )
	] );
	const boards = new THREE.InstancedMesh( plate, mat( { vertexColors: true, emissive: '#331118' } ), Math.max( 1, signs.length ) ), tip = new THREE.Vector3();
	boards.count = signs.length; boards.frustumCulled = false; boards.castShadow = true; scene.add( boards );
	const stands = () => {

		if ( ! city.oneway.moved ) return;
		city.oneway.moved = false;
		signs.forEach( ( q, i ) => {

			o.position.set( q.x, q.down * 0.08, q.z ); o.scale.setScalar( 1 ); o.rotation.set( 0, q.yaw, 0 );
			if ( q.down ) o.rotateOnWorldAxis( tip.set( Math.cos( q.fall ), 0, - Math.sin( q.fall ) ), q.down ** 2 * 1.52 );
			o.updateMatrix(); boards.setMatrixAt( i, o.matrix );

		} );
		boards.instanceMatrix.needsUpdate = true;

	};

	// ---------- Backyards: a stack of donuts to drive around ----------
	const pile = city.yards.flatMap( ( y ) => [ 0, 1, 2 ].map( ( i ) => [ y, i ] ) ), lay = ( [ y, i ], up ) => { o.position.set( y.x + ( i % 2 ) * 0.12, 0.36 + i * 0.68 + up, y.z ); o.scale.setScalar( 1 - i * 0.08 ); };
	many( new THREE.TorusGeometry( CITY.stack - 0.36, 0.36, 7, 16 ).rotateX( Math.PI / 2 ), mat( { color: '#d98f4e' } ), pile, ( p ) => { lay( p, 0 ); } );
	many( new THREE.TorusGeometry( CITY.stack - 0.36, 0.34, 7, 16 ).rotateX( Math.PI / 2 ), mat( {} ), pile, ( p ) => { lay( p, 0.09 ); return [ C.pink, '#6d3f3a', C.white ][ p[ 1 ] ]; } );

	// ---------- Workshops: a hall like a sugar cube box, open at both ends ----------
	const shutters = [];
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
		// The gate rolls down from the ceiling
		for ( const g of city.gates ) if ( g.shop.x === x && g.shop.z === z ) {

			const slats = pixels( 32, 36, ( px ) => { for ( let i = 0; i < 9; i ++ ) { px( i % 2 ? C.pink : C.white, 0, i * 4, 32, 4 ); px( C.night, 0, i * 4 + 3, 32, 1 ); } } );
			const m = new THREE.Mesh( new THREE.BoxGeometry( half * 2, CITY.arch, g.w ), mat( { map: slats } ) );
			m.position.set( 0, CITY.arch * 1.5, g.u ); m.castShadow = m.receiveShadow = true; m.visible = false; hall.add( m );
			shutters.push( { g, m, down: 0 } );

		}

		hall.position.set( x, 0, z ); hall.rotation.y = yaw; scene.add( hall );

	}

	// ---------- Parking bays: the sign on the wall that nobody obeys, and the soot of those who did not ----------
	const smut = pixels( 24, 20, ( px, c ) => { c.clearRect( 0, 0, 24, 20 ); for ( let i = 0; i < 260; i ++ ) { const a = i * 2.4, r = ( i / 260 ) ** 0.8; px( `rgba( 24, 16, 30, ${ 0.95 - r * 0.7 } )`, 12 + Math.cos( a ) * r * 11 | 0, 11 + Math.sin( a ) * r * 8 | 0, 1, 1 ); } } ), stains = [];
	for ( const { x, z, yaw } of city.lots ) {

		const text = pixels( 256, 72, ( px, c ) => {

			px( C.white, 0, 0, 256, 72 ); px( '#e0263c', 0, 0, 256, 5 ); px( '#e0263c', 0, 67, 256, 5 ); px( '#e0263c', 0, 0, 5, 72 ); px( '#e0263c', 251, 0, 5, 72 );
			c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e0263c'; c.font = '700 27px "Pixelify Sans", monospace'; c.fillText( 'NO REVERSE PARKING', 128, 25, 236 );
			c.fillStyle = C.night; c.font = '600 18px "Pixelify Sans", monospace'; c.fillText( 'Exhaust fumes stain our wall!', 128, 51, 236 );

		} ), sign = new THREE.Mesh( new THREE.PlaneGeometry( 7.5, 7.5 * 72 / 256 ), new THREE.MeshLambertMaterial( { map: text, emissive: '#ffffff', emissiveMap: text, emissiveIntensity: 0.25 } ) );
		sign.position.set( x + Math.sin( yaw ) * 0.08, 3.6, z + Math.cos( yaw ) * 0.08 ); sign.rotation.y = yaw; scene.add( sign );

	}

	for ( const bay of city.bays ) {

		const d = CITY.lot.back - 0.06, m = new THREE.Mesh( new THREE.PlaneGeometry( 1.9, 1.6 ), new THREE.MeshLambertMaterial( { map: smut, transparent: true, depthWrite: false } ) );
		m.position.set( bay.x - Math.sin( bay.yaw ) * d, 0.85, bay.z - Math.cos( bay.yaw ) * d ); m.rotation.y = bay.yaw; m.visible = false; scene.add( m ); stains.push( { bay, m } );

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
	const blinkers = buildAds( city.ads, { add, mat } ), order = city.order && buildOrder( city.order, { scene, mat } ), trams = city.trams && buildTrams( city.trams, scene, { add, mat, pixels, C } );

	// Everything that goes along with the car in a large area
	const stand = country && buildLand( city, scene, { add, mat, pixels, C } ), here = { x: Infinity, z: 0 };
	const move = ( x, z ) => { if ( ! country ) return; floor.move( x, z ); stand( x, z ); if ( Math.hypot( x - here.x, z - here.z ) > 50 ) { here.x = x; here.z = z; gather( x, z ); } };
	move( city.start.x, city.start.z );

	return { roads: floor ? floor.roads : [ ground ], move, lamps: posts, blink, roll( dt ) { for ( const { bay, m } of stains ) { m.visible = bay.soot > 0; m.material.opacity = Math.min( 1, 0.45 + bay.soot * 0.2 ); } for ( const s of shutters ) { s.down = Math.max( 0, Math.min( 1, s.down + ( s.g.shut ? dt / 0.28 : - dt / 0.6 ) ) ); s.m.visible = s.down > 0; s.m.scale.y = Math.max( 0.01, s.down ); s.m.position.y = CITY.arch * ( 1 - s.down / 2 ); } }, fall() { trams?.(); const now = city.lamps.flying; if ( now.length || moving.length ) posts.move( [ ...now, ...moving ] ); moving = now; }, read: ( t, truth ) => order?.( t, truth ), update: ( t ) => { blinkers( t ); soda.offset.y = Math.floor( t * 0.06 * 48 ) / 48 % 1; } };
	return { roads: [ ground ], lamps: posts, blink, roll( dt ) { for ( const { bay, m } of stains ) { m.visible = bay.soot > 0; m.material.opacity = Math.min( 1, 0.45 + bay.soot * 0.2 ); } for ( const s of shutters ) { s.down = Math.max( 0, Math.min( 1, s.down + ( s.g.shut ? dt / 0.28 : - dt / 0.6 ) ) ); s.m.visible = s.down > 0; s.m.scale.y = Math.max( 0.01, s.down ); s.m.position.y = CITY.arch * ( 1 - s.down / 2 ); } }, fall() { trams?.(); stands(); const now = city.lamps.flying; if ( now.length || moving.length ) posts.move( [ ...now, ...moving ] ); moving = now; }, read: ( t, truth ) => order?.( t, truth ), update: ( t ) => { blinkers( t ); soda.offset.y = Math.floor( t * 0.06 * 48 ) / 48 % 1; } };

}
