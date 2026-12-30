// The speedway on screen: walls full of advertising, the grandstand with its crowd, a pylon with the top speeds, pits, a giant
// sugar bowl on the infield and an airship. Display only: what stops a car are the rails of the track, nothing here stands on the road.
import * as THREE from 'three';
import { offset } from './track.js';
import { rise } from './decks.js';
import { BRANDS, paintBrand } from './brands.js';
import { VEHICLES } from './cars.js';
import { STADIUM } from './speedway.js';

const BACK = 0.3;   // as in world.js: the walls stand a little behind the edge
const CAKE = [ '#ffe9b8', '#ff6fb0', '#fff6fb', '#8a4a1c', '#ffe9b8', '#ff6fb0', '#fff6fb', '#8a4a1c' ];

// The road: dark liquorice, a groove where everybody drives, the apron behind its yellow line. Left is the inside
export const roadPicture = ( grain, rnd, track ) => grain( 90, 64, ( px, speck ) => {

	const m = 90 / track.half / 2, a = Math.round( track.bowl.apron * m );
	px( '#4d4173', 0, 0, 90, 64 ); px( '#463a69', a + 14, 0, 38, 64 ); px( '#40355f', a + 20, 0, 24, 64 );
	for ( let i = 0; i < 90; i ++ ) speck( [ '#554981', '#3f3462', '#5c4f8a' ][ i % 3 ], a + 2 + rnd() * ( 84 - a ) | 0, rnd() * 62 | 0, 2, 2 );
	px( '#9486bd', 0, 0, a, 64 );
	for ( let i = 0; i < 26; i ++ ) speck( i % 2 ? '#8a7cb4' : '#a094c8', rnd() * ( a - 2 ) | 0, rnd() * 62 | 0, 2, 2 );
	for ( let y = 0; y < 64; y += 16 ) { px( '#ff3fa4', 0, y, 4, 8 ); px( '#fff6fb', 0, y + 8, 4, 8 ); }
	px( '#ffe135', a, 0, 1, 64 ); px( '#ffe135', a + 2, 0, 1, 64 );
	px( '#fff6fb', 87, 0, 2, 64 );

} );

export function buildSpeedway( track, scene, { add, mat, glow, pixels, grain, lettering, C, rnd, still } ) {

	const S = track.samples, n = S.length, inside = track.bowl.in, { wall, ad, stand, bowl, pylon, pits, ship } = STADIUM, { PI } = Math;
	const mesh = ( pos, col, uv, material ) => {

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
		if ( col ) g.setAttribute( 'color', new THREE.Float32BufferAttribute( col.flatMap( ( c ) => { const q = new THREE.Color( c ); return [ q.r, q.g, q.b ]; } ), 3 ) );
		if ( uv ) g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
		g.computeVertexNormals();
		return add( g, material );

	};
	const at = ( p, d, y ) => { const [ x, z ] = offset( p, d ); return [ x, y, z ]; }, half = ( p ) => p.h ?? track.halfAt( p.s );
	const quad = ( to, a, b, c, d ) => to.push( ...a, ...b, ...c, ...a, ...c, ...d );
	const box = ( w, h, l, x, y, z, m, yaw = 0 ) => { const o = add( new THREE.BoxGeometry( w, h, l ), m.isMaterial ? m : mat( { color: m } ) ); o.position.set( x, y, z ); o.rotation.y = yaw; return o; };

	// ---------- Walls: advertising towards the road, a white cap, outside a cake cut open ----------
	const COLS = 2, W = 256, H = 40, rows = Math.ceil( BRANDS.length / COLS );
	const cv = Object.assign( document.createElement( 'canvas' ), { width: W * COLS, height: H * rows } ), g = cv.getContext( '2d' );
	BRANDS.forEach( ( b, i ) => paintBrand( g, b, i % COLS * W, ( i / COLS | 0 ) * H, W, H ) );
	const print = new THREE.CanvasTexture( cv ); print.colorSpace = THREE.SRGBColorSpace; print.magFilter = THREE.NearestFilter; print.generateMipmaps = false; print.minFilter = THREE.LinearFilter;
	const poster = glow( 0.45, { map: print, side: THREE.DoubleSide } ), many = Math.round( track.length / ad );
	for ( const side of [ - 1, 1 ] ) {

		const pos = [], uv = [], body = [], tone = [];
		for ( let i = 0; i < n; i ++ ) {

			const p = S[ i ], q = S[ ( i + 1 ) % n ], end = i + 1 < n ? q.s : track.length, k = Math.floor( p.s / track.length * many + 1e-6 ), brand = ( k * 5 + ( side > 0 ? 0 : 3 ) ) % BRANDS.length;
			const d = side * ( half( p ) + BACK ), low = ( r ) => rise( r, side * half( r ) ) - 0.05, u = ( s ) => { const v = Math.min( 1, s / track.length * many - k ); return ( brand % COLS + ( side > 0 ? 1 - v : v ) * 0.996 + 0.002 ) / COLS; };
			const v0 = 1 - ( ( brand / COLS | 0 ) + 0.98 ) / rows, v1 = 1 - ( ( brand / COLS | 0 ) + 0.02 ) / rows, a = u( p.s ), b = u( end );
			quad( pos, at( p, d, low( p ) ), at( q, d, low( q ) ), at( q, d, low( q ) + wall ), at( p, d, low( p ) + wall ) );
			uv.push( a, v0, b, v0, b, v1, a, v0, b, v1, a, v1 );
			const cap = [ d - side * 0.04, d + side * 0.4 ], top = ( r ) => low( r ) + wall, paint = ( c ) => { for ( let j = 0; j < 6; j ++ ) tone.push( c ); };
			quad( body, at( p, cap[ 0 ], top( p ) ), at( q, cap[ 0 ], top( q ) ), at( q, cap[ 1 ], top( q ) + 0.06 ), at( p, cap[ 1 ], top( p ) + 0.06 ) ); paint( Math.floor( p.s / 2 ) % 2 ? C.pink : C.white );
			// The flank, in layers of the same height, leaning outwards
			const foot = ( r, y ) => at( r, cap[ 1 ] + side * ( top( r ) - y ) * ( side === inside ? 0 : 0.55 ), y ), layer = 1.3;
			for ( let y = - 0.4, j = 0; y < Math.max( top( p ), top( q ) ); y += layer, j ++ ) {

				const lo = ( r ) => Math.min( y, top( r ) + 0.06 ), hi = ( r ) => Math.min( y + layer, top( r ) + 0.06 );
				quad( body, foot( p, lo( p ) ), foot( q, lo( q ) ), foot( q, hi( q ) ), foot( p, hi( p ) ) ); paint( CAKE[ j % CAKE.length ] );

			}

		}
		const m = mesh( pos, null, uv, poster ); m.castShadow = false;
		mesh( body, tone, null, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

	}

	// ---------- Grandstand ----------
	const mid = track.startS, L = track.length, along = ( d ) => track.at( ( mid + d + L ) % L ), out = - inside, near = ( p ) => out * ( half( p ) + stand.near );
	const tiers = [], tint = [], seats = Array.from( { length: Math.ceil( stand.long * 2 / 9 ) }, () => [] ), STEP = 2;
	const row = ( i ) => [ i * stand.deep, stand.low + i * stand.step ], [ deep, high ] = row( stand.rows );
	for ( let d = - stand.long; d < stand.long; d += STEP ) {

		const p = along( d ), q = along( d + STEP ), paint = ( c ) => { for ( let j = 0; j < 6; j ++ ) tint.push( c ); }, cell = ( ...o ) => quad( tiers, ...o );
		const w = ( r, e, y ) => at( r, near( r ) + out * e, y ), aisle = Math.round( d / STEP ) % 8 === 0;
		cell( w( p, 0, - 0.4 ), w( q, 0, - 0.4 ), w( q, 0, stand.low + 0.5 ), w( p, 0, stand.low + 0.5 ) ); paint( Math.floor( d / 4 ) % 2 ? C.pink : C.white );
		for ( let i = 0; i < stand.rows; i ++ ) {

			const [ e, y ] = row( i ), [ e2, y2 ] = row( i + 1 );
			cell( w( p, e, y ), w( q, e, y ), w( q, e2, y ), w( p, e2, y ) ); paint( aisle ? C.yellow : i % 2 ? '#c9b8f5' : '#b9a5ef' );
			cell( w( p, e2, y ), w( q, e2, y ), w( q, e2, y2 ), w( p, e2, y2 ) ); paint( aisle ? C.yellow : '#8f78d8' );

		}
		cell( w( p, deep, high + 2.4 ), w( q, deep, high + 2.4 ), w( q, deep, - 0.4 ), w( p, deep, - 0.4 ) ); paint( Math.floor( d / 8 ) % 2 ? '#a08be6' : '#8f78d8' );

	}
	for ( const e of [ - 1, 1 ] ) for ( let i = 0; i < stand.rows; i ++ ) {   // its ends

		const p = along( e * stand.long ), [ a, y ] = row( i ), [ b ] = row( i + 1 ), w = ( d, h ) => at( p, near( p ) + out * d, h );
		quad( tiers, w( a, - 0.4 ), w( b, - 0.4 ), w( b, y ), w( a, y ) ); for ( let j = 0; j < 6; j ++ ) tint.push( i % 2 ? C.pink : C.white );

	}
	mesh( tiers, tint, null, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

	// The crowd: gummy bears, of course. One mesh per block, so that they can do the wave and whoever is out of sight costs nothing
	for ( let d = - stand.long + 1; d < stand.long - 1; d += stand.seat ) for ( let i = 0; i < stand.rows; i ++ ) {

		if ( rnd() < 0.12 || Math.abs( ( ( d + stand.long ) % 16 ) - 1 ) < 1.2 ) continue;   // empty seats, aisles
		const p = along( d + rnd() * 0.3 ), [ e, y ] = row( i ), [ x, z ] = offset( p, near( p ) + out * ( e + 0.62 ) );
		seats[ Math.min( seats.length - 1, Math.floor( ( d + stand.long ) / 9 ) ) ].push( [ x, y, z, p.yaw + out * PI / 2 + ( rnd() - 0.5 ) * 0.7, 0.85 + rnd() * 0.3 ] );

	}
	const bear = ( () => {

		const parts = [ [ 0.5, 0.62, 0.36, 0, 0.31, 0 ], [ 0.44, 0.38, 0.36, 0, 0.8, 0.02 ], [ 0.13, 0.13, 0.12, 0.17, 1.03, 0 ], [ 0.13, 0.13, 0.12, - 0.17, 1.03, 0 ], [ 0.15, 0.42, 0.16, 0.32, 0.62, 0.06 ], [ 0.15, 0.42, 0.16, - 0.32, 0.62, 0.06 ] ].map( ( [ w, h, l, x, y, z ] ) => new THREE.BoxGeometry( w, h, l ).toNonIndexed().translate( x, y, z ).attributes.position.array );
		const all = new Float32Array( parts.reduce( ( s, a ) => s + a.length, 0 ) ); let k = 0;
		for ( const a of parts ) { all.set( a, k ); k += a.length; }
		const o = new THREE.BufferGeometry(); o.setAttribute( 'position', new THREE.BufferAttribute( all, 3 ) ); o.computeVertexNormals(); return o;

	} )(), fur = mat( {} ), gums = [ C.red, C.yellow, C.lime, C.orange, '#ffffff', '#33c46a', C.pink, C.blue ].map( ( c ) => new THREE.Color( c ) ), o = new THREE.Object3D();
	const blocks = seats.filter( ( l ) => l.length ).map( ( list, i ) => {

		const m = new THREE.InstancedMesh( bear, fur, list.length );
		list.forEach( ( [ x, y, z, yaw, s ], j ) => { o.position.set( x, y, z ); o.rotation.set( 0, yaw, 0 ); o.scale.setScalar( s ); o.updateMatrix(); m.setMatrixAt( j, o.matrix ); m.setColorAt( j, gums[ rnd() * gums.length | 0 ] ); } );
		m.computeBoundingSphere(); scene.add( m );
		return { m, d: i * 9 };

	} );

	// Roof on columns, a row of flags on top, the name of the place on its edge
	const roof = [], shade = [];
	for ( let d = - stand.long; d < stand.long; d += 4 ) {

		const p = along( d ), q = along( d + 4 ), w = ( r, e, y ) => at( r, near( r ) + out * e, y ), top = high + 6.4;
		for ( const [ a, b, y0, y1 ] of [ [ 3, deep + 1, top, top - 1.4 ], [ 3, deep + 1, top + 0.4, top - 1 ] ] ) { quad( roof, w( p, a, y0 ), w( q, a, y0 ), w( q, b, y1 ), w( p, b, y1 ) ); for ( let j = 0; j < 6; j ++ ) shade.push( Math.floor( d / 4 ) % 2 ? C.pink : C.white ); }

	}
	mesh( roof, shade, null, mat( { vertexColors: true, side: THREE.DoubleSide } ) );
	const post = new THREE.CylinderGeometry( 0.28, 0.28, 1, 7 ), many2 = [];
	for ( let d = - stand.long + 2; d <= stand.long - 2; d += 14 ) { const p = along( d ), [ x, z ] = offset( p, near( p ) + out * deep ), top = high + 5.2; many2.push( [ x, z, top ] ); const [ fx, fz ] = offset( p, near( p ) + out * 3.2 ); const f = box( 1.9, 1.1, 0.06, fx, high + 8.6, fz, [ C.yellow, C.blue, C.lime, C.red ][ many2.length % 4 ], p.yaw + 0.35 ); f.castShadow = false; box( 0.1, 2.9, 0.1, fx - Math.sin( p.yaw + PI / 2 + 0.35 ) * 0.95, high + 7.7, fz - Math.cos( p.yaw + PI / 2 + 0.35 ) * 0.95, C.white ).castShadow = false; }
	const columns = new THREE.InstancedMesh( post, mat( { color: C.white } ), many2.length );
	many2.forEach( ( [ x, z, top ], i ) => { o.position.set( x, top / 2, z ); o.rotation.set( 0, 0, 0 ); o.scale.set( 1, top + 0.8, 1 ); o.updateMatrix(); columns.setMatrixAt( i, o.matrix ); } );
	columns.castShadow = true; columns.frustumCulled = false; scene.add( columns );
	{

		const p = along( 0 ), [ x, z ] = offset( p, near( p ) + out * 2.8 ), m = glow( 0.7, { map: lettering( 256, 24, ( px, c ) => { px( C.night, 0, 0, 256, 24 ); for ( let i = 0; i < 256; i += 8 ) for ( const y of [ 0, 22 ] ) px( i % 16 ? C.yellow : C.pink, i, y, 8, 2 ); c.font = '700 17px "Pixelify Sans", monospace'; c.fillStyle = C.yellow; c.fillText( 'SUGAR BOWL SPEEDWAY', 128, 13 ); } ) } );
		const sign = add( new THREE.PlaneGeometry( 30, 2.8 ), m ); sign.position.set( x, high + 6.6, z ); sign.rotation.y = p.yaw + out * PI / 2; sign.castShadow = false;

	}

	// A fence above the wall in front of it: wire on poles that lean over the road
	const net = [], thread = [], poles = [];
	for ( let d = - stand.long - 8; d < stand.long + 8; d += 2 ) {

		const p = along( d ), q = along( d + 2 ), base = ( r ) => rise( r, out * half( r ) ) + wall, w = ( r, e, y ) => at( r, out * ( half( r ) + BACK + e ), base( r ) + y ), a = d / 2;
		for ( const [ e0, y0, e1, y1 ] of [ [ 0.35, 0, 0.35, 2.2 ], [ 0.35, 2.2, - 0.35, 3.1 ] ] ) { quad( net, w( p, e0, y0 ), w( q, e0, y0 ), w( q, e1, y1 ), w( p, e1, y1 ) ); thread.push( a, y0, a + 1, y0, a + 1, y1, a, y0, a + 1, y1, a, y1 ); }
		if ( Math.round( d / 2 ) % 3 === 0 ) poles.push( w( p, 0.38, 1.1 ) );

	}
	const wire = pixels( 16, 16, ( px ) => { px( '#ffffff', 0, 0, 16, 1 ); px( '#ffffff', 0, 0, 1, 16 ); px( '#ffffff', 0, 8, 16, 1 ); px( '#ffffff', 8, 0, 1, 16 ); } );
	mesh( net, null, thread, mat( { map: wire, side: THREE.DoubleSide, alphaTest: 0.4 } ) ).castShadow = false;
	const masts = new THREE.InstancedMesh( new THREE.BoxGeometry( 0.12, 2.3, 0.12 ), mat( { color: C.pink } ), poles.length );
	poles.forEach( ( v, i ) => { o.position.set( ...v ); o.scale.setScalar( 1 ); o.updateMatrix(); masts.setMatrixAt( i, o.matrix ); } ); masts.frustumCulled = false; scene.add( masts );

	// ---------- Infield: pit lane, garages, pylon, sugar bowl ----------
	const flat = ( w, l, x, z, color, y = - 0.27 ) => { const m = add( new THREE.PlaneGeometry( w, l ).rotateX( - PI / 2 ), color.isMaterial ? color : mat( { color } ), false ); m.position.set( x, y, z ); return m; };
	flat( 190, 9, 15, - 15.2 + 0, '#5d5286' ); flat( 190, 0.35, 15, - 10.9, C.white, - 0.25 ); flat( 190, 0.35, 15, - 19.5, C.yellow, - 0.25 );
	const place = pits.z, from = pits.x - ( pits.n - 1 ) / 2 * pits.wide;
	for ( let i = 0; i < pits.n; i ++ ) {

		const x = from + i * pits.wide, c = [ C.pink, C.yellow, C.lime, C.blue, C.orange, C.red ][ i % 6 ];
		flat( pits.wide - 0.6, 3.6, x, - 17.4, c, - 0.24 ); flat( pits.wide - 1.2, 3, x, - 17.4, '#6d6199', - 0.23 );
		box( pits.wide - 0.1, 4, 6.5, x, 1.7, place, i % 2 ? '#fff6fb' : '#ffe3f2' ); box( pits.wide - 1.8, 2.8, 0.2, x, 1.1, place + 3.25, '#35205e' );
		box( pits.wide - 1.8, 0.5, 0.3, x, 2.5, place + 3.3, c ); box( pits.wide - 0.1, 0.5, 7.6, x, 3.95, place + 0.5, c );
		for ( const e of [ - 1, 1 ] ) { const t = add( new THREE.CylinderGeometry( 0.42, 0.42, 1.2, 10 ), mat( { color: '#1c1a26' } ) ); t.position.set( x + e * 2.7, 0.3, place + 4 ); const r = add( new THREE.CylinderGeometry( 0.43, 0.43, 0.16, 10 ), mat( { color: C.yellow } ), false ); r.position.set( x + e * 2.7, 0.3, place + 4 ); }

	}
	// The pylon: who has been how fast, painted again whenever that changes
	const board = Object.assign( document.createElement( 'canvas' ), { width: 96, height: 192 } ), pen = board.getContext( '2d' ), face = new THREE.CanvasTexture( board );
	face.colorSpace = THREE.SRGBColorSpace; face.magFilter = THREE.NearestFilter; face.minFilter = THREE.LinearFilter; face.generateMipmaps = false;
	const [ px0, pz0 ] = pylon, lit = glow( 0.9, { map: face } );
	box( 6.4, 12.4, 1.3, px0, 12.2, pz0, C.pink );
	for ( const e of [ 1, - 1 ] ) { const m = add( new THREE.PlaneGeometry( 6, 12 ), lit, false ); m.position.set( px0, 12.2, pz0 + e * 0.67 ); m.rotation.y = e > 0 ? 0 : PI; }
	for ( const e of [ - 1, 1 ] ) box( 0.7, 7, 0.7, px0 + e * 2, 2.9, pz0, C.white );
	{ const ball = add( new THREE.IcosahedronGeometry( 1.5, 1 ), glow( 0.8, { color: C.yellow } ) ); ball.position.set( px0, 19.5, pz0 ); }
	const best = new Map(); let shown = '';
	const write = () => {

		const list = [ ...best ].sort( ( a, b ) => b[ 1 ].top - a[ 1 ].top ).slice( 0, 6 ), text = list.map( ( [ , e ] ) => e.name + Math.round( e.top ) ).join();
		if ( text === shown ) return;
		shown = text;
		pen.fillStyle = '#140a2c'; pen.fillRect( 0, 0, 96, 192 ); pen.fillStyle = C.pink; pen.fillRect( 0, 0, 96, 25 );
		pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '700 16px "Pixelify Sans", monospace'; pen.fillStyle = '#ffffff'; pen.fillText( 'TOP SPEED', 48, 13 );
		for ( let i = 0; i < 6; i ++ ) {

			const y = 38 + i * 27, e = list[ i ]?.[ 1 ];
			pen.fillStyle = i % 2 ? '#1f1240' : '#281850'; pen.fillRect( 0, y - 13, 96, 27 );
			pen.font = '700 20px "Pixelify Sans", monospace'; pen.textAlign = 'left'; pen.fillStyle = C.yellow; pen.fillText( i + 1, 5, y );
			if ( ! e ) continue;
			pen.textAlign = 'right'; pen.fillStyle = '#ffffff'; pen.fillText( Math.round( e.top ), 92, y - 3 );
			pen.font = '700 8px "Pixelify Sans", monospace'; pen.textAlign = 'left'; pen.fillStyle = '#a8f03a'; pen.fillText( e.name.toUpperCase().slice( 0, 17 ), 20, y + 9, 72 );

		}
		face.needsUpdate = true;

	};
	write(); shown = '-'; write();

	// The sugar bowl the place is named after, with a spoon and cubes
	{

		const [ x, z, s ] = bowl, g = new THREE.Group(), put = ( geo, color, a = 0, b = 0, c = 0 ) => { const m = new THREE.Mesh( geo, color.isMaterial ? color : mat( { color, side: THREE.DoubleSide } ) ); m.position.set( a, b, c ); m.castShadow = m.receiveShadow = true; g.add( m ); return m; };
		const lathe = ( list, k = 20 ) => new THREE.LatheGeometry( list.map( ( [ r, y ] ) => new THREE.Vector2( r, y ) ), k );
		put( lathe( [ [ 0, 0 ], [ 3.2, 0 ], [ 3, 0.7 ], [ 2.2, 1 ], [ 4.2, 2.2 ], [ 5.6, 4 ], [ 6, 6 ], [ 5.7, 7.4 ], [ 5.9, 7.8 ], [ 5.4, 7.8 ], [ 5.2, 7 ] ] ), '#fff6fb' );
		for ( const [ r, y, c ] of [ [ 5.95, 5.2, C.pink ], [ 6.02, 6, C.blue ], [ 4.6, 2.55, C.yellow ] ] ) put( new THREE.TorusGeometry( r, 0.16, 5, 24 ).rotateX( PI / 2 ), c, 0, y, 0 );
		for ( let i = 0; i < 10; i ++ ) { const a = i / 10 * PI * 2; put( new THREE.IcosahedronGeometry( 0.62, 1 ), [ C.pink, C.orange ][ i % 2 ], Math.cos( a ) * 5.15, 3.9, Math.sin( a ) * 5.15 ); }
		for ( const e of [ - 1, 1 ] ) put( new THREE.TorusGeometry( 1.7, 0.42, 7, 14, PI ).rotateZ( - e * PI / 2 ), '#fff6fb', e * 5.7, 5.2, 0 );
		put( new THREE.SphereGeometry( 5.2, 16, 6, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.42, 1 ), '#ffffff', 0, 7, 0 );
		for ( let i = 0; i < 26; i ++ ) { const a = rnd() * 7, r = Math.sqrt( rnd() ) * 3.9, m = put( new THREE.BoxGeometry( 1.25, 1.25, 1.25 ), i % 4 ? '#ffffff' : '#f3e6ff', Math.cos( a ) * r, 9.3 - r * 0.42 + rnd() * 0.7, Math.sin( a ) * r ); m.rotation.set( rnd() * 3, rnd() * 3, 0 ); }
		const spoon = new THREE.Group(); g.add( spoon ); spoon.position.set( 2.2, 8.6, 1 ); spoon.rotation.set( 0.25, 0.4, - 0.75 );
		const steel = mat( { color: '#cfd6e6' } ), stem = new THREE.Mesh( new THREE.BoxGeometry( 0.5, 9, 0.22 ), steel ), end = new THREE.Mesh( new THREE.IcosahedronGeometry( 1, 1 ).scale( 0.9, 1.3, 0.3 ), steel ); stem.position.y = 3.6; end.position.y = 8.4; stem.castShadow = end.castShadow = true; spoon.add( stem, end );
		for ( let i = 0; i < 7; i ++ ) { const a = i * 0.9 + 0.4, r = 8.6 + rnd() * 4, m = put( new THREE.BoxGeometry( 1.4, 1.4, 1.4 ), '#ffffff', Math.cos( a ) * r, 0.5, Math.sin( a ) * r ); m.rotation.y = rnd() * 3; }
		g.position.set( x, - 0.3, z ); g.scale.setScalar( s ); scene.add( g );

	}

	// Floodlights around the outside. What only shows once they are on: a glare around the lamps and the light in the air, see daylight.js
	const beams = new THREE.Group(); beams.name = 'floodlight'; beams.visible = false; scene.add( beams );
	const soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: '#fff8dc' };
	const glare = new THREE.SpriteMaterial( { ...soft, opacity: 0.85, map: pixels( 32, 32, ( px ) => { for ( let x = 0; x < 32; x ++ ) for ( let y = 0; y < 32; y ++ ) { const v = Math.round( Math.max( 0, 1 - Math.hypot( x - 15.5, y - 15.5 ) / 16 ) ** 2 * 200 ); px( `rgb(${ v },${ v },${ v })`, x, y, 1, 1 ); } } ) } );
	const air0 = new THREE.MeshBasicMaterial( { ...soft, opacity: 0.16, side: THREE.DoubleSide, map: pixels( 1, 32, ( px ) => { for ( let y = 0; y < 32; y ++ ) { const v = Math.round( ( 1 - y / 32 ) ** 1.6 * 255 ); px( `rgb(${ v },${ v },${ v })`, 0, y, 1, 1 ); } } ) } );
	for ( let i = 0; i < 10; i ++ ) {

		const s = ( mid + stand.long + 30 + i * ( L - stand.long * 2 - 60 ) / 9 ) % L, p = track.at( s ), [ x, z ] = offset( p, out * ( half( p ) + 11 ) ), yaw = p.yaw + out * PI / 2;
		box( 0.6, 22, 0.6, x, 10.6, z, C.white ); const rack = box( 6, 3, 0.5, x, 22.5, z, C.night, yaw ); rack.rotation.set( 0.4, yaw, 0, 'YXZ' );
		const lampsAt = add( new THREE.PlaneGeometry( 5.6, 2.6 ), glow( 1.6, { map: pixels( 28, 13, ( px ) => { px( C.night, 0, 0, 28, 13 ); for ( let a = 0; a < 6; a ++ ) for ( let b = 0; b < 3; b ++ ) px( '#fffbe0', 1 + a * 4.6 | 0, 1 + b * 4, 3, 3 ); } ) } ), false );
		lampsAt.position.set( x + Math.sin( yaw ) * 0.35, 22.4, z + Math.cos( yaw ) * 0.35 ); lampsAt.rotation.copy( rack.rotation );
		const halo = new THREE.Sprite( glare ); halo.position.set( x + Math.sin( yaw ) * 1.2, 22.4, z + Math.cos( yaw ) * 1.2 ); halo.scale.set( 17, 13, 1 );
		const shaft = new THREE.Mesh( new THREE.CylinderGeometry( 1.6, 9, 24, 12, 1, true ).translate( 0, - 12, 0 ).scale( 1.6, 1, 1 ), air0 ); shaft.position.copy( lampsAt.position ); shaft.rotation.set( - 0.62, yaw, 0, 'YXZ' );
		beams.add( halo, shaft );

	}

	// ---------- The airship ----------
	const air = new THREE.Group(), hull = new THREE.Mesh( new THREE.SphereGeometry( 4, 16, 10 ).scale( 1, 1, 2.9 ), mat( { color: C.yellow } ) ); air.add( hull );
	const stripe = new THREE.Mesh( new THREE.SphereGeometry( 4.04, 16, 2, 0, PI * 2, PI * 0.42, PI * 0.16 ).scale( 1, 1, 2.9 ), mat( { color: C.pink } ) ); air.add( stripe );
	const banner = glow( 0.6, { map: lettering( 160, 32, ( px, c ) => paintBrand( c, BRANDS[ 12 ], 0, 0, 160, 32, true ) ) } );
	for ( const e of [ - 1, 1 ] ) {

		const m = new THREE.Mesh( new THREE.PlaneGeometry( 13, 2.6 ), banner ); m.position.set( e * 4.12, 0.3, 0 ); m.rotation.y = e * PI / 2; air.add( m );
		const fin = new THREE.Mesh( new THREE.BoxGeometry( 3.4, 0.25, 2.6 ), mat( { color: C.pink } ) ); fin.position.set( e * 3, 0, - 9.6 ); air.add( fin );
		const tail = new THREE.Mesh( new THREE.BoxGeometry( 0.25, 3.4, 2.6 ), mat( { color: C.pink } ) ); tail.position.set( 0, e * 3, - 9.6 ); air.add( tail );

	}
	const cabin = new THREE.Mesh( new THREE.BoxGeometry( 1.6, 1.2, 4 ), mat( { color: C.white } ) ); cabin.position.set( 0, - 4.4, 1 ); air.add( cabin );
	scene.add( air );
	const float = ( t ) => { const a = - t / ship.lap * PI * 2 + 2, [ rx, rz ] = ship.round; air.position.set( Math.cos( a ) * rx, ship.high + Math.sin( t * 0.4 ) * 0.8, - 50 + Math.sin( a ) * rz ); air.rotation.y = Math.atan2( Math.sin( a ) * rx, - Math.cos( a ) * rz ); };
	float( 0 );

	// The wave runs with the cars, from one end of the stand to the other
	const [ pace, wide, tall ] = STADIUM.wave, turn = ( stand.long * 2 + wide * 2 ) / pace + STADIUM.rest;
	return ( clock, cars ) => {

		for ( const e of cars ) {

			const now = e.car.speed * 9, name = VEHICLES[ e.vehicle ]?.name || '', old = best.get( name );
			if ( ! old ) best.set( name, { top: now, name } ); else if ( now > old.top ) old.top = now;

		}
		write();
		if ( still ) return;
		float( clock );
		const crest = clock % turn * pace - wide;
		for ( const { m, d } of blocks ) { const u = ( d + 4.5 - crest ) / wide; m.position.y = Math.abs( u ) < 1 ? tall * Math.cos( u * PI / 2 ) ** 2 : 0; }

	};

}
