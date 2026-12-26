// The abandoned airport around the Gymkhana: tarmac, a runway, stranded planes, buildings and the fence.
// Display only; what stops a car is in PROPS and obstacles in track.js, keep the two in step.
import * as THREE from 'three';
import { offset } from './track.js';

const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );
const BONE = '#f6ecd2', CHILLI = '#e0261b', STEEL = '#8d9099', DARK = '#241a1c', RUST = '#a5673f', GLASS = '#33465a', BASIL = '#3f8f35';
export const APRON = - 0.06;   // m, the roads lie just above it

// flag( g ) hangs the club's flag on a mast g
export function buildAirfield( track, scene, rnd, pixels, lettering, flag ) {

	const { fence: [ x0, x1, z0, z1 ], props } = track.def.airfield, W = x1 - x0, D = z1 - z0, mx = ( x0 + x1 ) / 2, mz = ( z0 + z1 ) / 2;
	const box = ( w, h, d, x, y, z, color, parent ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, d ), typeof color === 'string' ? mat( { color } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };
	const put = ( geo, color, x, y, z, parent ) => { const m = new THREE.Mesh( geo, typeof color === 'string' ? mat( { color, side: THREE.DoubleSide } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };

	// ---------- Tarmac in slabs, with weeds in the joints ----------
	const slabs = pixels( 64, 64, ( px ) => {

		px( '#6a6068', 0, 0, 64, 64 );
		for ( let i = 0; i < 110; i ++ ) px( [ '#62585f', '#726871', '#5c535a' ][ i % 3 ], rnd() * 61 | 0, rnd() * 62 | 0, 3, 2 );
		for ( const e of [ 0, 32 ] ) { px( '#4f464e', e, 0, 1, 64 ); px( '#4f464e', 0, e, 64, 1 ); }
		for ( let i = 0; i < 9; i ++ ) px( [ BASIL, '#6d8a3a' ][ i % 2 ], i % 2 ? 32 : rnd() * 62 | 0, i % 2 ? rnd() * 62 | 0 : 32, 1 + i % 2, 1 );
		let x = 8; for ( let y = 38; y < 60; y ++ ) { px( '#4a4249', x, y ); if ( rnd() < 0.5 ) x += rnd() < 0.5 ? - 1 : 1; }   // a crack
		px( '#554b53', 42, 12, 11, 7 ); px( '#4d444c', 44, 14, 6, 4 );   // oil
	} );
	slabs.repeat.set( W / 22, D / 22 );
	const flat = ( w, d, x, y, z, material, turn = 0 ) => { const m = new THREE.Mesh( new THREE.PlaneGeometry( w, d ).rotateX( - Math.PI / 2 ).rotateY( turn ), material ); m.position.set( x, y, z ); m.receiveShadow = true; scene.add( m ); return m; };
	flat( W, D, mx, APRON, mz, mat( { map: slabs, flatShading: false } ) );

	// Runway from fence to fence, the roads run across it
	const paint = mat( { color: '#d9d0c0', flatShading: false } ), RZ = 38, RW = 30, y = APRON + 0.025;
	flat( W - 14, RW, mx, APRON + 0.012, RZ, mat( { color: '#544b54', flatShading: false } ) );
	for ( const e of [ - 1, 1 ] ) flat( W - 20, 0.6, mx, y, RZ + e * ( RW / 2 - 1.2 ), paint );
	for ( let x = x0 + 62; x < x1 - 56; x += 18 ) flat( 9, 0.6, x + 4.5, y, RZ, paint );
	for ( const e of [ - 1, 1 ] ) {

		const end = e < 0 ? x0 : x1;
		for ( let i = 0; i < 8; i ++ ) flat( 15, 1.7, end - e * 21, y, RZ + ( i - 3.5 ) * 3.2, paint );   // threshold
		const digits = lettering( 64, 40, ( px, g ) => { g.fillStyle = '#d9d0c0'; g.font = '700 40px "Pixelify Sans", monospace'; g.fillText( e < 0 ? '09' : '27', 32, 21 ); } );
		flat( 14, 9, end - e * 40, y, RZ, new THREE.MeshLambertMaterial( { map: digits, transparent: true, depthWrite: false } ), e < 0 ? - Math.PI / 2 : Math.PI / 2 );

	}

	// ---------- Beside the road: blue lights in the tarmac, flush, so nobody minds driving over them ----------
	const lights = [];
	track.samples.forEach( ( p, i ) => { if ( i % 9 === 0 ) for ( const side of [ - 1, 1 ] ) if ( track.edged( p, side ) && ! track.hasWall( p, side ) ) lights.push( [ ...offset( p, side * ( p.h + 0.7 ) ) ] ); } );
	const o = new THREE.Object3D(), dots = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.13, 0.2, 0.1, 6 ), new THREE.MeshBasicMaterial( { color: '#58b4ff' } ), lights.length );
	lights.forEach( ( [ x, z ], i ) => { o.position.set( x, 0, z ); o.updateMatrix(); dots.setMatrixAt( i, o.matrix ); } );
	dots.frustumCulled = false; scene.add( dots );

	// ---------- Fence: wire mesh, posts leaning outwards at the top with barbed wire ----------
	const mesh = pixels( 8, 8, ( px, g ) => { g.clearRect( 0, 0, 8, 8 ); for ( let i = 0; i < 8; i ++ ) { px( '#a9adb5', i, i ); px( '#a9adb5', 7 - i, i ); } } );
	const TALL = 3.4, posts = [];
	for ( const [ ax, az, bx, bz ] of [ [ x0, z0, x1, z0 ], [ x1, z0, x1, z1 ], [ x1, z1, x0, z1 ], [ x0, z1, x0, z0 ] ] ) {

		const l = Math.hypot( bx - ax, bz - az ), yaw = Math.atan2( bx - ax, bz - az ), g = new THREE.Group(), tex = mesh.clone();
		tex.repeat.set( l / 1.3, TALL / 1.3 );
		const net = new THREE.Mesh( new THREE.PlaneGeometry( l, TALL ).rotateY( Math.PI / 2 ), mat( { map: tex, side: THREE.DoubleSide, alphaTest: 0.5 } ) );
		net.position.y = TALL / 2; g.add( net );
		for ( const h of [ 0.05, TALL ] ) box( 0.1, 0.1, l, 0, h, 0, STEEL, g );
		for ( const k of [ 1, 2, 3 ] ) box( 0.05, 0.05, l, k * 0.17, TALL + k * 0.24, 0, '#c9ccd6', g ).castShadow = false;
		g.position.set( ( ax + bx ) / 2, APRON, ( az + bz ) / 2 ); g.rotation.y = yaw; scene.add( g );
		const n = Math.round( l / 6 );
		for ( let i = 0; i < n; i ++ ) posts.push( [ ax + ( bx - ax ) * i / n, az + ( bz - az ) * i / n, yaw, i ] );

	}

	const parts = [ new THREE.CylinderGeometry( 0.09, 0.09, TALL, 5 ).translate( 0, TALL / 2, 0 ), new THREE.CylinderGeometry( 0.06, 0.06, 0.95, 5 ).rotateZ( - 0.6 ).translate( 0.27, TALL + 0.38, 0 ) ];
	for ( const geo of parts ) { const m = new THREE.InstancedMesh( geo, mat( { color: STEEL } ), posts.length ); posts.forEach( ( [ x, z, yaw ], i ) => { o.position.set( x, APRON, z ); o.rotation.set( 0, yaw, 0 ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); } ); m.castShadow = true; m.frustumCulled = false; scene.add( m ); }
	for ( const [ x, z, yaw, i ] of posts ) if ( i % 7 === 3 ) { const g = new THREE.Group(); flag( g ); g.position.set( x, 0, z ); g.rotation.y = yaw - Math.PI / 2; scene.add( g ); }
	const board = lettering( 256, 64, ( px, c ) => { px( BONE, 0, 0, 256, 64 ); px( CHILLI, 0, 0, 256, 6 ); px( CHILLI, 0, 58, 256, 6 ); c.fillStyle = DARK; c.font = '700 26px "Pixelify Sans", monospace'; c.fillText( 'AIRPORT CLOSED', 128, 22, 240 ); c.font = '600 16px "Pixelify Sans", monospace'; c.fillText( 'Too spicy for take-off', 128, 45, 230 ); } );
	for ( const [ x, z, turn ] of [ [ 40, z0 + 0.15, 0 ], [ x1 - 0.15, 120, - Math.PI / 2 ], [ - 60, z1 - 0.15, Math.PI ], [ x0 + 0.15, 90, Math.PI / 2 ] ] ) { const m = new THREE.Mesh( new THREE.PlaneGeometry( 9, 2.25 ), new THREE.MeshLambertMaterial( { map: board } ) ); m.position.set( x, 1.9, z ); m.rotation.y = turn; scene.add( m ); }

	// ---------- What was left behind ----------
	const windows = ( color, glass, n = 8 ) => { const t = pixels( 32, 16, ( px ) => { px( color, 0, 0, 32, 16 ); for ( let x = 1; x < 32; x += 32 / n ) px( rnd() < 0.2 ? DARK : glass, x, 5, 32 / n - 2, 6 ); for ( let i = 0; i < 12; i ++ ) px( RUST, rnd() * 31 | 0, rnd() * 15 | 0, 1, 2 ); } ); return t; };
	const tin = pixels( 32, 32, ( px ) => { px( '#8d9099', 0, 0, 32, 32 ); for ( let x = 0; x < 32; x += 4 ) px( '#74777f', x, 0, 2, 32 ); for ( let i = 0; i < 26; i ++ ) px( RUST, rnd() * 30 | 0, rnd() * 30 | 0, 2, 3 ); } );
	let planes = 0;
	const make = {

		// Airliner with sagging tyres; the third one has lost an engine
		plane( g ) {

			const n = planes ++, color = [ CHILLI, '#f2b01e', '#2f7d3a' ][ n % 3 ], hull = lettering( 256, 32, ( px, c ) => { px( BONE, 0, 0, 256, 32 ); px( color, 0, 20, 256, 6 ); for ( let x = 8; x < 250; x += 9 ) px( GLASS, x, 11, 5, 5 ); for ( let i = 0; i < 40; i ++ ) px( RUST, rnd() * 254 | 0, rnd() * 31 | 0, 2, 1 ); c.fillStyle = color; c.font = '700 11px "Pixelify Sans", monospace'; c.fillText( [ 'AIR DIAVOLA', 'PIZZA JET', 'BASIL AIRWAYS' ][ n % 3 ], 128, 5, 120 ); } );
			const skin = mat( { map: hull } );
			put( new THREE.CylinderGeometry( 1.75, 1.75, 21, 12, 1, true ).rotateX( Math.PI / 2 ).rotateZ( Math.PI / 2 ), mat( { color: BONE, side: THREE.DoubleSide } ), 0, 3, 1, g );
			for ( const e of [ - 1, 1 ] ) { const m = new THREE.Mesh( new THREE.PlaneGeometry( 21, 2.4 ).rotateY( e * Math.PI / 2 ), skin ); m.position.set( e * 1.78, 3.3, 1 ); g.add( m ); }
			put( new THREE.SphereGeometry( 1.75, 12, 8 ).scale( 1, 1, 1.35 ), BONE, 0, 3, 11.5, g ); box( 2.1, 0.7, 1, 0, 3.9, 12.6, GLASS, g ).rotation.x = - 0.5;
			put( new THREE.CylinderGeometry( 0.4, 1.75, 5, 12 ).rotateX( - Math.PI / 2 ).translate( 0, 0.5, 0 ), BONE, 0, 3, - 11.9, g );
			for ( const e of [ - 1, 1 ] ) {

				const wing = box( 13, 0.3, 4, e * 7.4, 3.1, - 0.6, STEEL, g ); wing.rotation.set( 0, e * 0.35, e * 0.09 );
				box( 4.6, 0.2, 1.9, e * 2.6, 4, - 13, STEEL, g ).rotation.y = e * 0.3;
				if ( n !== 2 || e > 0 ) { put( new THREE.CylinderGeometry( 0.85, 0.7, 3, 10 ).rotateX( Math.PI / 2 ), color, e * 5.6, 2.75, 1.4, g ); put( new THREE.CylinderGeometry( 0.65, 0.65, 0.1, 10 ).rotateX( Math.PI / 2 ), DARK, e * 5.6, 2.75, 2.92, g ); }
				put( new THREE.CylinderGeometry( 0.55, 0.55, 0.5, 10 ).rotateZ( Math.PI / 2 ), DARK, e * 1.3, 0.45, - 1, g ); box( 0.2, 1.6, 0.2, e * 1.3, 1.2, - 1, STEEL, g );

			}

			put( new THREE.CylinderGeometry( 0.45, 0.45, 0.6, 10 ).rotateZ( Math.PI / 2 ), DARK, 0, 0.4, 9, g ); box( 0.2, 1.4, 0.2, 0, 1, 9, STEEL, g );
			const fin = new THREE.Shape( [ [ 0, 0 ], [ 4.6, 0 ], [ 1.4, 5 ], [ - 0.6, 5 ] ].map( ( v ) => new THREE.Vector2( ...v ) ) );
			put( new THREE.ExtrudeGeometry( fin, { depth: 0.3, bevelEnabled: false } ).rotateY( - Math.PI / 2 ), color, 0.15, 4, - 14, g );

		},

		tower( g ) {

			box( 5, 15, 5, 0, 7.5, 0, mat( { map: windows( '#cdbfa8', GLASS, 4 ) } ), g ); box( 6.6, 0.6, 6.6, 0, 15.2, 0, CHILLI, g );
			put( new THREE.CylinderGeometry( 4.6, 3.5, 3, 8 ), GLASS, 0, 17, 0, g ); put( new THREE.CylinderGeometry( 5, 5, 0.6, 8 ), CHILLI, 0, 18.8, 0, g );
			for ( let i = 0; i < 8; i ++ ) { const a = ( i + 0.5 ) / 8 * Math.PI * 2; box( 0.2, 3.1, 0.2, Math.sin( a ) * 3.95, 17, Math.cos( a ) * 3.95, BONE, g ); }
			box( 0.15, 5, 0.15, 0, 21.5, 0, STEEL, g ); const m = put( new THREE.IcosahedronGeometry( 0.4, 1 ), new THREE.MeshBasicMaterial( { color: '#ff3a2a' } ), 0, 24.2, 0, g ); m.castShadow = false;

		},

		terminal( g ) {

			const front = windows( '#d8c7a8', GLASS, 8 ); front.repeat.set( 9, 1 );
			box( 84, 7, 15, 0, 3.5, 0, mat( { map: front } ), g ); box( 86, 0.7, 17, 0, 7.3, 0, CHILLI, g ); box( 24, 3.4, 11, 0, 9.3, 0, '#cdbfa8', g );
			const name = lettering( 256, 40, ( px, c ) => { px( DARK, 0, 0, 256, 40 ); c.fillStyle = '#ffc21f'; c.font = '700 27px "Pixelify Sans", monospace'; c.fillText( 'AEROPORTO DIAVOLA', 128, 21, 246 ); } );
			for ( const e of [ - 1, 1 ] ) { const m = new THREE.Mesh( new THREE.PlaneGeometry( 22, 3 ).rotateY( e < 0 ? Math.PI : 0 ), new THREE.MeshLambertMaterial( { map: name } ) ); m.position.set( 0, 9.3, e * 5.6 ); g.add( m ); }

		},

		shed( g ) {

			const N = 12, geo = new THREE.CylinderGeometry( 13, 13, 24, N, 1, true, 0, Math.PI ).rotateZ( Math.PI / 2 ).rotateY( Math.PI / 2 ), roof = tin.clone();
			roof.repeat.set( 5, 4 );
			put( geo.scale( 1, 0.75, 1 ), mat( { map: roof, side: THREE.DoubleSide } ), 0, 0, 0, g );
			for ( const e of [ - 1, 1 ] ) put( new THREE.CircleGeometry( 12.9, N, 0, Math.PI ).scale( 1, 0.75, 1 ), '#74777f', 0, 0, e * 11.8, g );
			for ( const e of [ - 1, 1 ] ) box( 7.6, 6.4, 0.3, e * 3.9, 3.2, 12, mat( { map: tin, color: '#e8b08a' } ), g );

		},

		crates( g ) { for ( const [ x, y, z, c, t ] of [ [ 0, 1.5, - 1.8, CHILLI, 0 ], [ 0, 1.5, 1.8, '#f2b01e', 0 ], [ 0.2, 4.5, - 1.2, '#2f7d3a', 0.06 ] ] ) box( 7.4, 2.9, 3, x, y, z, mat( { map: tin, color: c, emissive: c, emissiveIntensity: 0.25 } ), g ).rotation.y = t; },

		stairs( g ) { box( 2.2, 0.7, 6, 0, 0.7, 0, '#f2b01e', g ); for ( let i = 0; i < 9; i ++ ) box( 1.8, 0.16, 0.5, 0, 1.1 + i * 0.32, - 2.4 + i * 0.52, BONE, g ); for ( const e of [ - 1, 1 ] ) { box( 0.1, 0.1, 5.4, e * 0.95, 3.2, - 0.3, STEEL, g ).rotation.x = - 0.55; for ( const z of [ - 2, 2 ] ) put( new THREE.CylinderGeometry( 0.4, 0.4, 0.3, 9 ).rotateZ( Math.PI / 2 ), DARK, e * 1.1, 0.4, z, g ); } },

	};
	for ( const p of props ) { const g = new THREE.Group(); make[ p.kind ]( g ); g.position.set( p.x, APRON, p.z ); g.rotation.y = p.yaw; scene.add( g ); }

}
