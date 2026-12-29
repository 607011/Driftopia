// The abandoned airport around the Gymkhana: tarmac, a runway, stranded planes, buildings and the fence.
// Display only; what stops a car is in PROPS and obstacles in track.js, keep the two in step.
import * as THREE from 'three';
import { offset } from './track.js';
import { STUNT } from './stunt.js';
import { SOCCER } from './soccer.js';

const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );
const BONE = '#f6ecd2', CHILLI = '#e0261b', STEEL = '#8d9099', DARK = '#241a1c', RUST = '#a5673f', GLASS = '#33465a', BASIL = '#3f8f35';
export const APRON = - 0.06;   // m, the roads lie just above it

// Returns the updater for gate and ball: ( cars ). flag( g ) hangs the club's flag on a mast g
export function buildAirfield( track, scene, rnd, pixels, grain, lettering, flag ) {

	const { fence: [ x0, x1, z0, z1 ], props } = track.def.airfield, W = x1 - x0, D = z1 - z0, mx = ( x0 + x1 ) / 2, mz = ( z0 + z1 ) / 2;
	const box = ( w, h, d, x, y, z, color, parent ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, d ), typeof color === 'string' ? mat( { color } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };
	const put = ( geo, color, x, y, z, parent ) => { const m = new THREE.Mesh( geo, typeof color === 'string' ? mat( { color, side: THREE.DoubleSide } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };

	// ---------- Tarmac in slabs, with weeds in the joints ----------
	const slabs = grain( 64, 64, ( px, speck ) => {

		px( '#6a6068', 0, 0, 64, 64 );
		for ( let i = 0; i < 110; i ++ ) speck( [ '#62585f', '#726871', '#5c535a' ][ i % 3 ], rnd() * 61 | 0, rnd() * 62 | 0, 3, 2 );
		for ( const e of [ 0, 32 ] ) { px( '#4f464e', e, 0, 1, 64 ); px( '#4f464e', 0, e, 64, 1 ); }
		for ( let i = 0; i < 9; i ++ ) speck( [ BASIL, '#6d8a3a' ][ i % 2 ], i % 2 ? 32 : rnd() * 62 | 0, i % 2 ? rnd() * 62 | 0 : 32, 1 + i % 2, 1 );
		let x = 8; for ( let y = 38; y < 60; y ++ ) { px( '#4a4249', x, y ); if ( rnd() < 0.5 ) x += rnd() < 0.5 ? - 1 : 1; }   // a crack
		speck( '#554b53', 42, 12, 11, 7 ); speck( '#4d444c', 44, 14, 6, 4 );   // oil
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
	const pitch = track.stunt?.pitch, sides = [ [ x0, z0, x1, z0 ], [ x1, z0, x1, z1 ], [ x0, z1, x0, z0 ] ];
	if ( pitch ) { const { gate, yard: [ a, b, , d ] } = pitch; sides.push( [ x1, z1, gate.x + gate.width / 2, z1 ], [ gate.x - gate.width / 2, z1, Math.min( a, x0 ), z1 ], [ b, z1, b, d ], [ b, d, a, d ], [ a, d, a, z1 ] ); }
	else sides.push( [ x1, z1, x0, z1 ] );
	for ( const [ ax, az, bx, bz ] of sides ) {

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

		// The shed that runs begin and end in: open in front, lit, with a workshop inside
		garage( g ) {

			const N = 12, half = new THREE.CylinderGeometry( 13, 13, 24, N, 1, true, 0, Math.PI ).rotateZ( Math.PI / 2 ).rotateY( Math.PI / 2 ).scale( 1, 0.75, 1 ), roof = tin.clone(), glow = ( color ) => new THREE.MeshBasicMaterial( { color } );
			roof.repeat.set( 5, 4 );
			put( half, mat( { map: roof, side: THREE.DoubleSide } ), 0, 0, 0, g );
			put( new THREE.CircleGeometry( 12.9, N, 0, Math.PI ).scale( 1, 0.75, 1 ), '#74777f', 0, 0, - 11.8, g );
			// Front with a wide gate
			const front = new THREE.Shape(), door = new THREE.Path( [ [ - 8.2, 0 ], [ - 8.2, 6.6 ], [ 8.2, 6.6 ], [ 8.2, 0 ] ].map( ( v ) => new THREE.Vector2( ...v ) ) );
			for ( let i = 0; i <= N; i ++ ) { const a = i / N * Math.PI, x = Math.cos( a ) * 12.9, y = Math.sin( a ) * 9.7 - 0.01; front[ i ? 'lineTo' : 'moveTo' ]( x, y ); }
			front.holes.push( door );
			put( new THREE.ShapeGeometry( front ), CHILLI, 0, 0, 11.9, g );
			for ( const e of [ - 1, 1 ] ) box( 0.5, 6.7, 0.5, e * 8.3, 3.35, 12, '#ffc21f', g );
			box( 17.1, 0.5, 0.5, 0, 6.8, 12, '#ffc21f', g );
			const name = lettering( 256, 40, ( px, c ) => { px( DARK, 0, 0, 256, 40 ); c.fillStyle = '#ffc21f'; c.font = '700 29px "Pixelify Sans", monospace'; c.fillText( 'GARAGE DIAVOLA', 128, 21, 246 ); } );
			const sign = new THREE.Mesh( new THREE.PlaneGeometry( 13, 2 ), new THREE.MeshBasicMaterial( { map: name } ) ); sign.position.set( 0, 8.1, 12.05 ); g.add( sign );
			// Floor in chequers, lamps, and what a garage needs
			const tiles = pixels( 16, 16, ( px ) => { for ( let x = 0; x < 2; x ++ ) for ( let z = 0; z < 2; z ++ ) px( ( x + z ) % 2 ? BONE : '#b5402f', x * 8, z * 8, 8, 8 ); } );
			tiles.repeat.set( 6, 6 );
			const floor = new THREE.Mesh( new THREE.PlaneGeometry( 25, 23.6 ).rotateX( - Math.PI / 2 ), mat( { map: tiles, emissive: '#ffffff', emissiveMap: tiles, emissiveIntensity: 0.35, flatShading: false } ) ); floor.position.set( 0, 0.05, 0 ); floor.receiveShadow = true; g.add( floor );
			for ( const z of [ - 7, 0, 7 ] ) for ( const e of [ - 1, 1 ] ) { const m = put( new THREE.BoxGeometry( 0.4, 0.15, 4 ), glow( '#fff1c4' ), e * 5, 7.6, z, g ); m.castShadow = false; }
			for ( const e of [ - 1, 1 ] ) {

				box( 1.3, 1.6, 5, e * 11, 0.85, - 6, e < 0 ? CHILLI : '#f2b01e', g ); box( 1.4, 0.12, 5.2, e * 11, 1.7, - 6, STEEL, g );
				for ( let i = 0; i < 4; i ++ ) put( new THREE.TorusGeometry( 0.5, 0.22, 6, 12 ).rotateX( Math.PI / 2 ), DARK, e * 10.7, 0.3 + i * 0.42, 4, g );

			}

			put( new THREE.CylinderGeometry( 0.5, 0.5, 1.4, 9 ), BASIL, 10.6, 0.75, 6.4, g );

		},

		crates( g ) { for ( const [ x, y, z, c, t ] of [ [ 0, 1.5, - 1.8, CHILLI, 0 ], [ 0, 1.5, 1.8, '#f2b01e', 0 ], [ 0.2, 4.5, - 1.2, '#2f7d3a', 0.06 ] ] ) box( 7.4, 2.9, 3, x, y, z, mat( { map: tin, color: c, emissive: c, emissiveIntensity: 0.25 } ), g ).rotation.y = t; },

		stairs( g ) { box( 2.2, 0.7, 6, 0, 0.7, 0, '#f2b01e', g ); for ( let i = 0; i < 9; i ++ ) box( 1.8, 0.16, 0.5, 0, 1.1 + i * 0.32, - 2.4 + i * 0.52, BONE, g ); for ( const e of [ - 1, 1 ] ) { box( 0.1, 0.1, 5.4, e * 0.95, 3.2, - 0.3, STEEL, g ).rotation.x = - 0.55; for ( const z of [ - 2, 2 ] ) put( new THREE.CylinderGeometry( 0.4, 0.4, 0.3, 9 ).rotateZ( Math.PI / 2 ), DARK, e * 1.1, 0.4, z, g ); } },

	};
	for ( const p of props ) { const g = new THREE.Group(); make[ p.kind ]( g ); g.position.set( p.x, APRON, p.z ); g.rotation.y = p.yaw; scene.add( g ); }

	// ---------- Gymkhana: bays to park in, and faint rings where a donut fits ----------
	const { stunt } = track;
	if ( ! stunt ) return () => {};
	const [ bw, bl ] = STUNT.bay, bay = lettering( 40, 64, ( px, c ) => {

		c.clearRect( 0, 0, 40, 64 );
		for ( const [ x, y, w, h ] of [ [ 0, 0, 3, 64 ], [ 37, 0, 3, 64 ], [ 0, 61, 40, 3 ] ] ) px( '#ffc21f', x, y, w, h );
		c.fillStyle = '#ffc21f'; c.font = '700 34px "Pixelify Sans", monospace'; c.fillText( 'P', 20, 33 );

	} ), decal = ( map, opacity = 1 ) => new THREE.MeshLambertMaterial( { map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2 } );
	for ( const b of stunt.bays ) flat( bw, bl, b.x, 0.02, b.z, decal( bay ), b.yaw + Math.PI );
	const chalk = new THREE.MeshBasicMaterial( { color: '#d9d0c0', transparent: true, opacity: 0.32, depthWrite: false } );
	for ( const r of stunt.rings ) if ( ! r.arena ) for ( let i = 0, n = 18, at = r.inner + ( r.outer - r.inner ) * 0.45; i < n; i ++ ) {

		const m = new THREE.Mesh( new THREE.RingGeometry( at, at + 0.45, 5, 1, i / n * Math.PI * 2, Math.PI / n ).rotateX( - Math.PI / 2 ), chalk );
		m.position.set( r.x, 0.045, r.z ); scene.add( m );

	}

	if ( ! pitch ) return () => {};

	// ---------- Football pitch behind the gate ----------
	const [ a, b, c, d ] = pitch.yard, { gate } = pitch, [ wide, tall, deep ] = SOCCER.goal, L = pitch.length, B = pitch.width;
	const lawn = grain( 32, 32, ( px, speck ) => { px( '#5a9a3c', 0, 0, 32, 32 ); px( '#4f8b34', 0, 0, 16, 32 ); for ( let i = 0; i < 70; i ++ ) speck( [ '#65a846', '#457d2d', '#7a8a3a' ][ i % 3 ], rnd() * 31 | 0, rnd() * 31 | 0, 1, 2 ); } );
	lawn.repeat.set( ( b - a ) / 9, ( d - c ) / 9 );
	flat( b - a, d - c, ( a + b ) / 2, APRON + 0.03, ( c + d ) / 2, mat( { map: lawn, flatShading: false } ) );
	const white = mat( { color: '#f6f3ea', flatShading: false } ), stripe = ( w, l, x, z ) => flat( w, l, pitch.x + x, 0.0, pitch.z + z, white );
	for ( const e of [ - 1, 1 ] ) {

		stripe( L, 0.35, 0, e * B / 2 ); stripe( 0.35, B, e * L / 2, 0 );
		stripe( 0.3, wide + 9, e * ( L / 2 - 9 ), 0 ); for ( const k of [ - 1, 1 ] ) stripe( 9, 0.3, e * ( L / 2 - 4.5 ), k * ( wide / 2 + 4.5 ) );
		stripe( 0.7, 0.7, e * ( L / 2 - 6.5 ), 0 );

	}

	stripe( 0.3, B, 0, 0 ); stripe( 0.9, 0.9, 0, 0 );
	const ring = new THREE.Mesh( new THREE.RingGeometry( 5.6, 5.9, 28 ).rotateX( - Math.PI / 2 ), white ); ring.position.set( pitch.x, 0.005, pitch.z ); scene.add( ring );
	// Goals with nets
	for ( const e of [ - 1, 1 ] ) {

		const g = new THREE.Group(), string = ( w, h, x, y, z, turn, lay = false ) => { const t = mesh.clone(); t.repeat.set( w / 0.7, h / 0.7 ); const m = new THREE.Mesh( new THREE.PlaneGeometry( w, h ), mat( { map: t, side: THREE.DoubleSide, alphaTest: 0.5, color: '#ffffff' } ) ); m.position.set( x, y, z ); m.rotation.set( lay ? Math.PI / 2 : 0, lay ? 0 : turn, 0 ); g.add( m ); };
		for ( const k of [ - 1, 1 ] ) { put( new THREE.CylinderGeometry( 0.16, 0.16, tall, 8 ), '#ffffff', 0, tall / 2, k * ( wide / 2 + 0.15 ), g ); string( deep, tall, e * deep / 2, tall / 2, k * ( wide / 2 + 0.15 ), 0 ); }
		put( new THREE.CylinderGeometry( 0.16, 0.16, wide + 0.6, 8 ).rotateX( Math.PI / 2 ), '#ffffff', 0, tall, 0, g );
		string( wide, tall, e * deep, tall / 2, 0, Math.PI / 2 ); string( deep, wide, e * deep / 2, tall, 0, 0, true );
		g.position.set( pitch.x + e * L / 2, 0, pitch.z ); scene.add( g );

	}

	// Posts and sign of the gate, its two wings, the ball
	const portal = new THREE.Group();
	for ( const e of [ - 1, 1 ] ) box( 0.5, 5.4, 0.5, e * ( gate.width / 2 + 0.3 ), 2.7, 0.3, CHILLI, portal );
	const club = lettering( 256, 48, ( px, q ) => { px( BONE, 0, 0, 256, 48 ); px( BASIL, 0, 0, 256, 5 ); px( CHILLI, 0, 43, 256, 5 ); q.fillStyle = DARK; q.font = '700 25px "Pixelify Sans", monospace'; q.fillText( 'FC DIAVOLA', 128, 18, 240 ); q.font = '600 14px "Pixelify Sans", monospace'; q.fillText( 'Members only. Please knock', 128, 36, 230 ); } );
	box( gate.width + 1.1, 2.1, 0.25, 0, 5.4, 0.3, DARK, portal );
	for ( const e of [ - 1, 1 ] ) { const m = new THREE.Mesh( new THREE.PlaneGeometry( gate.width + 0.8, 1.9 ).rotateY( e < 0 ? Math.PI : 0 ), new THREE.MeshLambertMaterial( { map: club } ) ); m.position.set( 0, 5.4, 0.3 + e * 0.14 ); portal.add( m ); }
	portal.position.set( gate.x, APRON, gate.z ); scene.add( portal );

	const [ high ] = SOCCER.wing, half = gate.width / 2, wings = [ - 1, 1 ].map( ( side ) => {

		const g = new THREE.Group(), t = mesh.clone(); t.repeat.set( half / 1.1, high / 1.1 );
		const net = new THREE.Mesh( new THREE.PlaneGeometry( half, high ), mat( { map: t, side: THREE.DoubleSide, alphaTest: 0.5 } ) ); g.add( net );
		for ( const e of [ - 1, 1 ] ) { box( half - 0.1, 0.16, 0.16, 0, e * ( high / 2 - 0.08 ), 0, '#f2b01e', g ); box( 0.16, high, 0.16, e * ( half / 2 - 0.08 ), 0, 0, '#f2b01e', g ); }
		box( Math.hypot( half, high ) - 0.4, 0.12, 0.12, 0, 0, 0, '#f2b01e', g ).rotation.z = side * Math.atan2( high, half );
		if ( side > 0 ) { box( 0.7, 0.8, 0.3, - half / 2, 0, 0, STEEL, g ); }   // the padlock
		scene.add( g ); return g;

	} );
	const leather = new THREE.IcosahedronGeometry( SOCCER.ball, 4 ), at = leather.attributes.position, tones = [], v = new THREE.Vector3(), corners = [];
	{ const q = new THREE.IcosahedronGeometry( 1, 0 ).attributes.position; for ( let i = 0; i < q.count; i ++ ) corners.push( new THREE.Vector3().fromBufferAttribute( q, i ) ); }
	for ( let i = 0; i < at.count; i += 3 ) { v.set( 0, 0, 0 ); for ( let k = 0; k < 3; k ++ ) v.add( new THREE.Vector3().fromBufferAttribute( at, i + k ) ); v.normalize(); const dark = corners.some( ( q ) => q.dot( v ) > 0.93 ); for ( let k = 0; k < 3; k ++ ) tones.push( ...( dark ? [ 0.03, 0.03, 0.04 ] : [ 1, 1, 1 ] ) ); }
	leather.setAttribute( 'color', new THREE.Float32BufferAttribute( tones, 3 ) );
	const ball = new THREE.Mesh( leather, mat( { vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.08 } ) ); ball.castShadow = true; ball.position.set( pitch.x, SOCCER.ball, pitch.z ); scene.add( ball );

	return ( cars ) => {

		const S = cars[ 0 ]?.car.soccer;
		if ( ! S ) return;
		ball.position.fromArray( S.body.position ); ball.quaternion.fromArray( S.body.quaternion );
		S.wings.forEach( ( w, i ) => {

			const g = wings[ i ];
			if ( w.body ) { g.position.fromArray( w.body.position ); g.quaternion.fromArray( w.body.quaternion ); return; }
			g.position.set( w.x - w.side * Math.cos( w.a ) * half / 2, high / 2, w.z + Math.sin( w.a ) * half / 2 ); g.rotation.set( 0, S.yaw( w ), 0 );

		} );

	};

}
