// The hot and savoury world of the Gymkhana: parked lorries to drift under, a hangar with a giant
// pizza, chillies, T-bone flags and the secret salami. Display only; the rules are in style.js.
import * as THREE from 'three';
import { FAR, offset } from './track.js';

export const SPICE = {
	deck: 1.95,      // m, height of a parked lorry's bed above the road. Fits everything without a load
	room: 0.35,      // m of air left above tall vehicles, for which the bed rises
	near: 45,        // m from which it rises for them
	tall: { ape: 1.6, duese: 1.7, eiswagen: 2.95, zitrusbus: 2.6, sattelzug: 2.45, gliederzug: 2.45 },   // vehicles that need it, m
	eye: 1.35,       // m, height of the camera while it follows underneath
	tube: 6.1, squash: 0.92, axis: 1.3,   // the hollow salami: inner radius in m, height to width, height of its middle above the road
	lens: 4.5,       // m around the middle within which the camera stays in there
};

const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );
const CHILLI = '#e0261b', DOUGH = '#e2a556', CRUST = '#c57d36', CHEESE = '#ffcf5a', TOMATO = '#cf3420', MEAT = '#a53a2a', BASIL = '#3f8f35', BONE = '#f6ecd2', STEEL = '#5b5f6b', DARK = '#241a1c';

// A bent, tapering pod, lying along y, about 1 long
export function chilliPod( r = 0.16, bend = 0.25 ) {

	const g = new THREE.CylinderGeometry( r, 0.01, 1, 7, 6 ), p = g.attributes.position;
	for ( let i = 0; i < p.count; i ++ ) { const u = 0.5 - p.getY( i ), k = 1 - 0.35 * u ** 2; p.setX( i, p.getX( i ) * k + bend * u * u ); p.setZ( i, p.getZ( i ) * k ); }
	g.computeVertexNormals();
	return g;

}

const steakShape = () => {

	const s = new THREE.Shape();
	s.moveTo( 0, 0.1 ); s.bezierCurveTo( 0.2, - 0.35, 1.5, - 0.5, 2.3, 0.1 ); s.bezierCurveTo( 3.1, 0.7, 2.7, 1.9, 1.7, 1.95 ); s.bezierCurveTo( 1, 2, 0.6, 2.3, 0, 2 );
	return s;

};

// Where the hollow salami begins and ends
export const salami = ( B ) => [ B.base + B.mouth[ 0 ] + 34, B.base + B.len - B.mouth[ 1 ] - 34 ];

// Keeps the chase camera inside the hollow salami, however long the vehicle and tight the bend. The mouths
// draw it in gently. back: how far behind the car it is
export function burrow( track, car, pos, back ) {

	const B = track.branches[ Math.round( car.where.s / FAR ) - 1 ];
	if ( ! B?.def.secret ) return;
	const guess = Math.min( B.base + B.len, Math.max( B.base, car.where.s - back ) ), g = track.locate( pos.x, pos.z, track.indexAt( guess ) ), [ from, to ] = salami( B );
	const k = Math.min( 1, Math.max( 0, Math.min( g.s - from, to - g.s ) / 10 + 1 ) );
	if ( ! k ) return;
	const up = pos.y - g.y - SPICE.axis, r = Math.hypot( g.side, up / SPICE.squash ), fit = 1 + ( Math.min( 1, SPICE.lens / r ) - 1 ) * k * k * ( 3 - 2 * k );
	const shift = g.side * ( fit - 1 );
	pos.x -= Math.cos( g.yaw ) * shift; pos.z += Math.sin( g.yaw ) * shift; pos.y += up * ( fit - 1 );

}

// Is the camera about to follow the car under a lorry? 0 to 1, for Chase in view.js
export function ducking( track, car, back ) {

	let k = 0;
	for ( const l of track.limbo || [] ) {

		const gap = Math.abs( car.where.s - back - l.s );
		if ( gap < 11 && Math.abs( car.y - l.y ) < 4 ) k = Math.max( k, Math.min( 1, ( 11 - gap ) / 6 ) );

	}

	return k * k * ( 3 - 2 * k );

}

export function buildSpice( track, scene, add, scatter, rnd, pixels, lettering ) {

	const box = ( w, h, d, x, y, z, color, parent ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, d ), typeof color === 'string' ? mat( { color } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };
	const put = ( geo, color, x, y, z, parent ) => { const m = new THREE.Mesh( geo, typeof color === 'string' ? mat( { color, side: THREE.DoubleSide } ) : color ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };
	const place = ( g, p, side = 0, turn = 0 ) => { const [ x, z ] = offset( p, side ); g.position.set( x, p.y, z ); g.rotation.y = p.yaw + turn; scene.add( g ); return g; };
	const movers = [];

	// ---------- Lorries ----------
	const pepperoni = pixels( 16, 16, ( px ) => { px( MEAT, 0, 0, 16, 16 ); for ( let i = 0; i < 16; i ++ ) px( i % 3 ? '#c65a45' : '#7e2419', rnd() * 15 | 0, rnd() * 15 | 0, 2, 1 ); } );
	const cargo = {

		chilli( on, L ) { for ( let i = 0; i < 9; i ++ ) { const m = put( chilliPod( 0.2, 0.3 ), i % 4 ? CHILLI : '#ff8a1f', ( i % 3 - 1 ) * 0.75, 0.55 + ( i / 3 | 0 ) * 0.45, ( rnd() - 0.5 ) * 0.6, on ); m.scale.setScalar( L * 0.42 ); m.scale.x = m.scale.z = 2.6; m.rotation.set( Math.PI / 2, 0, rnd() * 0.12 ); put( new THREE.ConeGeometry( 0.3, 0.7, 6 ).rotateX( - Math.PI / 2 ), BASIL, m.position.x, m.position.y, m.position.z + L * 0.22, on ); } },
		steak( on, L ) {

			for ( let i = 0; i < 3; i ++ ) {

				const g = new THREE.Group(), s = new THREE.Mesh( new THREE.ExtrudeGeometry( steakShape(), { depth: 0.4, bevelEnabled: false } ), mat( { color: i === 1 ? '#8c2f22' : '#a83a2a' } ) );
				g.add( s ); box( 0.24, 2.2, 0.5, 0.1, 1.05, 0.2, BONE, g ); box( 1.5, 0.22, 0.5, 0.8, 1.05, 0.2, BONE, g );
				s.castShadow = true; g.rotation.set( - Math.PI / 2, 0, Math.PI / 2 ); g.position.set( 1, 0.25 + i * 0.1, L * ( - 0.42 + i * 0.32 ) ); on.add( g );

			}

		},
		pizza( on ) { for ( let i = 0; i < 6; i ++ ) box( 2.3, 0.3, 2.3, ( rnd() - 0.5 ) * 0.2, 0.36 + i * 0.32, - 3.2, i % 2 ? '#d8b483' : '#c99f69', on ).rotation.y = rnd() * 0.3; for ( let i = 0; i < 5; i ++ ) box( 2.3, 0.3, 2.3, ( rnd() - 0.5 ) * 0.2, 0.36 + i * 0.32, 0, i % 2 ? '#c99f69' : '#d8b483', on ).rotation.y = rnd() * 0.3; const p = pizza( 1.9, 14 ); p.rotation.x = 1.25; p.position.set( 0, 1.7, 3 ); on.add( p ); },
		sauce( on, L ) { for ( let i = 0; i < 4; i ++ ) { const b = bottle( [ CHILLI, '#f2b01e', '#3f8f35', '#ff6a13' ][ i ] ); b.position.set( 0, 0.2, L * ( - 0.36 + i * 0.24 ) ); b.scale.setScalar( 0.8 ); on.add( b ); } },

	};

	function bottle( color ) {

		const g = new THREE.Group();
		put( new THREE.CylinderGeometry( 0.95, 0.95, 2.6, 10 ), color, 0, 1.3, 0, g ); put( new THREE.CylinderGeometry( 0.98, 0.98, 1, 10 ), BONE, 0, 1.25, 0, g );
		put( new THREE.CylinderGeometry( 0.3, 0.85, 0.7, 10 ), color, 0, 2.95, 0, g ); put( new THREE.CylinderGeometry( 0.34, 0.34, 0.6, 8 ), DARK, 0, 3.55, 0, g );
		return g;

	}

	function pizza( r, slices, flat ) {

		const g = new THREE.Group(), disc = ( a, y, c, h = 0.12 ) => { const m = put( new THREE.CylinderGeometry( a, a, h, 36 ), c, 0, y, 0, g ); m.castShadow = ! flat; return m; };
		disc( r, 0, CRUST ); disc( r * 0.93, 0.07, TOMATO ); disc( r * 0.88, 0.1, CHEESE );
		const salami = mat( { map: pepperoni } );
		for ( let i = 0; i < slices; i ++ ) { const a = i * 2.4, d = r * 0.82 * Math.sqrt( ( i + 0.6 ) / slices ), m = put( new THREE.CylinderGeometry( r * 0.11, r * 0.11, 0.1, 12 ), salami, Math.cos( a ) * d, 0.16, Math.sin( a ) * d, g ); m.rotation.y = i; m.castShadow = ! flat; }
		return g;

	}

	const beds = track.limbo.map( ( l, n ) => {

		const g = new THREE.Group(), bed = new THREE.Group(), L = l.h * 2 + 9, end = L / 2, paint = [ '#e0261b', '#f2b01e', '#2f7d3a', '#ff6a13' ][ n % 4 ];
		// Its length runs along z here, then the whole thing is turned across the road
		box( 2.7, 0.34, L, 0, 0.17, 0, DARK, bed ); box( 2.8, 0.14, L + 0.1, 0, 0.3, 0, paint, bed );
		for ( const x of [ - 1.4, 1.4 ] ) for ( let i = 0; i < 9; i ++ ) box( 0.04, 0.12, 0.5, x, 0.13, - end + 1.2 + i * ( L - 2.4 ) / 8, i % 2 ? '#ffffff' : '#ff5a1f', bed );   // reflectors
		cargo[ l.cargo ]( bed, L );
		g.add( bed );
		const legs = [];
		const wheel = ( x, z ) => put( new THREE.CylinderGeometry( 0.62, 0.62, 0.5, 12 ).rotateZ( Math.PI / 2 ), DARK, x, 0.6, z, g );
		for ( const x of [ - 1.05, 1.05 ] ) {

			for ( const z of [ - end + 1, - end + 2.4 ] ) wheel( x, z );
			for ( const z of [ - end + 1.7, end - 2.6 ] ) legs.push( put( new THREE.CylinderGeometry( 0.14, 0.14, 1, 7 ).translate( 0, 0.5, 0 ), '#c9ccd6', x, 0, z, g ) );   // hydraulics
			wheel( x, end + 0.4 ); wheel( x, end + 3 );

		}

		box( 2, 0.4, 5.2, 0, 0.85, end + 1.2, STEEL, g );         // tractor
		box( 2.7, 2.1, 2.2, 0, 2.1, end + 3, paint, g ); box( 2.74, 0.8, 1.5, 0, 2.6, end + 3.45, '#6d8fa0', g ); box( 2.7, 0.3, 0.3, 0, 0.75, end + 4.2, '#c9ccd6', g );
		for ( const x of [ - 1.2, 1.2 ] ) put( new THREE.CylinderGeometry( 0.12, 0.12, 2.6, 7 ), '#c9ccd6', x, 2.9, end + 1.7, g );
		// Sign on the bed: how low is it?
		const sign = pixels( 24, 8, ( px ) => { for ( let x = 0; x < 24; x ++ ) for ( let y = 0; y < 8; y ++ ) px( ( x + y >> 2 ) % 2 ? '#ffc21f' : DARK, x, y ); } );
		for ( const x of [ - 1.38, 1.38 ] ) box( 0.06, 0.34, l.h * 1.3, x, 0.0, 0, mat( { map: sign } ), bed );
		place( g, l, 0, n % 2 ? Math.PI / 2 : - Math.PI / 2 );
		return { l, bed, legs, y: 0 };

	} );

	movers.push( ( dt, cars ) => {

		for ( const b of beds ) {

			let need = SPICE.deck;
			for ( const { car, vehicle } of cars ) if ( SPICE.tall[ vehicle ] && Math.hypot( car.x - b.l.x, car.z - b.l.z ) < SPICE.near ) need = Math.max( need, SPICE.tall[ vehicle ] + SPICE.room );
			b.y = b.y ? b.y + ( need - b.y ) * Math.min( 1, dt * 5 ) : need;
			b.bed.position.y = b.y;
			for ( const q of b.legs ) q.scale.y = b.y;

		}

	} );

	// ---------- Hangar with the pizza ----------
	for ( const A of track.arenas ) {

		const p = track.at( A.s ), half = track.halfAt( A.s ) + 3.5, H = 15, len = A.s1 - A.s0 - 4, g = new THREE.Group();
		const tin = pixels( 32, 32, ( px ) => { px( '#8d9099', 0, 0, 32, 32 ); for ( let x = 0; x < 32; x += 4 ) px( '#74777f', x, 0, 2, 32 ); for ( let i = 0; i < 26; i ++ ) px( '#a5673f', rnd() * 30 | 0, rnd() * 30 | 0, 2, 3 ); } );
		tin.repeat.set( 1, 1 );
		const N = 18, pos = [], uv = [], idx = [];
		for ( let i = 0; i <= N; i ++ ) { const a = Math.PI * i / N, x = Math.cos( a ) * half, y = Math.sin( a ) ** 0.7 * H; for ( const [ e, v ] of [ [ - 1, 0 ], [ 1, 6 ] ] ) { pos.push( x, y, e * len / 2 ); uv.push( v, i * 0.7 ); } if ( i ) { const k = i * 2; idx.push( k - 2, k - 1, k, k, k - 1, k + 1 ); } }
		const vault = new THREE.BufferGeometry();
		vault.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); vault.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) ); vault.setIndex( idx ); vault.computeVertexNormals();
		const roof = new THREE.Mesh( vault, mat( { map: tin, side: THREE.DoubleSide, emissive: '#6b3a20', emissiveIntensity: 0.5 } ) );   // no shadow, or it would be dark inside
		g.add( roof );
		// Ribs, lamps and gables with the opening
		for ( let k = 0; k <= 6; k ++ ) for ( let i = 0; i < N; i ++ ) {

			const at = ( j ) => { const a = Math.PI * j / N; return [ Math.cos( a ) * ( half - 0.3 ), Math.sin( a ) ** 0.7 * ( H - 0.3 ) ]; }, [ x0, y0 ] = at( i ), [ x1, y1 ] = at( i + 1 );
			const m = box( 0.3, Math.hypot( x1 - x0, y1 - y0 ) + 0.1, 0.4, ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, ( k / 6 - 0.5 ) * len, k % 6 ? STEEL : CHILLI, g );
			m.rotation.z = Math.atan2( y1 - y0, x1 - x0 ) - Math.PI / 2; m.castShadow = false;

		}

		for ( let k = 0; k < 5; k ++ ) for ( const x of [ - 9, 9 ] ) { const m = box( 1.2, 0.2, 5, x, H * 0.86, ( k - 2 ) * len / 5.5, new THREE.MeshBasicMaterial( { color: '#fff0c0' } ), g ); m.castShadow = false; }
		const banner = lettering( 256, 40, ( px, c ) => { px( '#2f7d3a', 0, 0, 85, 40 ); px( BONE, 85, 0, 86, 40 ); px( CHILLI, 171, 0, 85, 40 ); px( DARK, 8, 8, 240, 24 ); c.fillStyle = '#ffc21f'; c.font = '700 22px "Pixelify Sans", monospace'; c.fillText( 'HANGAR DIAVOLA', 128, 21, 230 ); } );
		for ( const e of [ - 1, 1 ] ) { const m = new THREE.Mesh( new THREE.PlaneGeometry( 24, 3.8 ).rotateY( e < 0 ? Math.PI : 0 ), new THREE.MeshLambertMaterial( { map: banner, side: THREE.DoubleSide } ) ); m.position.set( 0, H + 0.4, e * ( len / 2 + 0.3 ) ); g.add( m ); }
		place( g, p );

		const floor = pizza( A.outer, 34, true );
		floor.scale.y = 0.35;
		floor.position.set( p.x, p.y + 0.02, p.z ); scene.add( floor );
		for ( let i = 0; i < 16; i ++ ) { const a = rnd() * 7, d = A.rock + 3 + rnd() * ( A.outer - A.rock - 6 ), m = put( new THREE.CircleGeometry( 0.8, 6 ).rotateX( - Math.PI / 2 ).scale( 1, 1, 0.5 ), BASIL, p.x + Math.cos( a ) * d, p.y + 0.1, p.z + Math.sin( a ) * d, scene ); m.rotation.y = a * 3; m.castShadow = false; }

	}

	// ---------- The secret: a wall of pizza boxes, behind it a hollow salami ----------
	for ( const B of track.branches ) if ( B.def.secret ) {

		const [ from, to ] = salami( B ), N = 14, S = track.samples.filter( ( q ) => q.s >= from && q.s <= to );
		const skin = pixels( 32, 32, ( px ) => { px( '#7c2a20', 0, 0, 32, 32 ); for ( let i = 0; i < 60; i ++ ) px( [ '#a88c84', '#5f1d16', '#c9b4aa' ][ i % 3 ], rnd() * 30 | 0, rnd() * 30 | 0, 3, 2 ); } );
		const inside = pixels( 32, 32, ( px ) => { px( MEAT, 0, 0, 32, 32 ); for ( let i = 0; i < 46; i ++ ) px( i % 3 ? '#f0c9b4' : '#8a2c20', rnd() * 29 | 0, rnd() * 29 | 0, 2 + i % 3, 2 ); } );
		const tube = ( r, tex, side, glow ) => {

			const pos = [], uv = [], idx = [];
			S.forEach( ( q, i ) => { for ( let k = 0; k <= N; k ++ ) { const a = k / N * Math.PI * 2, [ x, z ] = offset( q, Math.cos( a ) * r ); pos.push( x, q.y + SPICE.axis + Math.sin( a ) * r * SPICE.squash, z ); uv.push( k / N * 6, q.s / 6 ); if ( i && k ) { const j = i * ( N + 1 ) + k; idx.push( j - 1, j, j - N - 2, j, j - N - 1, j - N - 2 ); } } } );
			const g = new THREE.BufferGeometry();
			g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) ); g.setIndex( idx ); g.computeVertexNormals();
			const m = new THREE.Mesh( g, mat( { map: tex, side, ...( glow ? { emissive: '#ff7a3a', emissiveMap: tex, emissiveIntensity: 0.75 } : {} ) } ) );
			m.castShadow = false; scene.add( m );

		};

		tube( 6.4, skin, THREE.DoubleSide ); tube( SPICE.tube, inside, THREE.DoubleSide, true );
		for ( const q of [ S[ 0 ], S.at( - 1 ) ] ) place( new THREE.Group().add( new THREE.Mesh( new THREE.TorusGeometry( 6.3, 0.45, 7, 24 ).scale( 1, SPICE.squash, 1 ).translate( 0, SPICE.axis, 0 ), mat( { color: '#f0c9b4' } ) ) ), q );
		// String of lights inside
		for ( let s = from + 6; s < to - 4; s += 12 ) { const q = track.at( s ), m = put( new THREE.IcosahedronGeometry( 0.4, 1 ), new THREE.MeshBasicMaterial( { color: [ '#ffe27a', '#ff8a5a', '#a8f07a' ][ ( s / 12 | 0 ) % 3 ] } ), q.x, q.y + 6.3, q.z, scene ); m.castShadow = false; }

		// Boxes: fly when somebody drives through, and stack up again later
		const gate = track.at( B.base + B.mouth[ 0 ] + 7 ), h = track.halfAt( gate.s ), W = 1.55, cols = Math.ceil( h * 2 / W ), list = [];
		// A sign that gives nothing away and hides the salami
		const sign = new THREE.Group(), note = lettering( 256, 80, ( px, c ) => { px( BONE, 0, 0, 256, 80 ); px( CHILLI, 0, 0, 256, 6 ); px( CHILLI, 0, 74, 256, 6 ); c.fillStyle = DARK; c.font = '700 30px "Pixelify Sans", monospace'; c.fillText( 'NOTHING TO SEE HERE', 128, 28, 240 ); c.font = '600 17px "Pixelify Sans", monospace'; c.fillText( 'Just boxes. Please drive on', 128, 57, 230 ); } );
		box( h * 2 + 2.4, 4, 0.2, 0, 7, 0, '#8a5a34', sign );
		const face = new THREE.Mesh( new THREE.PlaneGeometry( h * 2 + 2.2, 3.8 ).rotateY( Math.PI ), new THREE.MeshLambertMaterial( { map: note } ) ); face.position.set( 0, 7, - 0.12 ); sign.add( face );
		for ( const x of [ - h - 1, h + 1 ] ) box( 0.3, 9, 0.3, x, 4.4, 0.2, '#6b4326', sign );
		place( sign, track.at( gate.s + 1.5 ) );
		const lid = pixels( 16, 16, ( px ) => { px( '#d8b483', 0, 0, 16, 16 ); px( '#c99f69', 0, 7, 16, 2 ); px( CHILLI, 5, 2, 6, 4 ); px( CHILLI, 4, 10, 8, 4 ); } );
		const m = new THREE.InstancedMesh( new THREE.BoxGeometry( W * 0.97, 0.76, W * 0.9 ), mat( { map: lid } ), cols * 6 ), o = new THREE.Object3D();
		m.castShadow = true; m.frustumCulled = false; scene.add( m );
		for ( let c = 0; c < cols; c ++ ) for ( let r = 0; r < 6; r ++ ) { const [ x, z ] = offset( gate, ( c - ( cols - 1 ) / 2 ) * W + ( r % 2 ) * 0.2 ); list.push( { home: [ x, gate.y + 0.38 + r * 0.78, z ], x, y: 0, z, vx: 0, vy: 0, vz: 0, a: 0, spin: 0, off: 0 } ); }
		const draw = () => { list.forEach( ( q, i ) => { const [ x, y, z ] = q.off ? [ q.x, q.y, q.z ] : q.home; o.position.set( x, y, z ); o.rotation.set( q.off ? q.a : 0, gate.yaw + ( q.off ? q.a * 0.7 : 0 ), 0 ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); } ); m.instanceMatrix.needsUpdate = true; };
		draw();
		movers.push( ( dt, cars ) => {

			let busy = false;
			for ( const { car } of cars ) if ( ! list[ 0 ].off && Math.abs( car.y - gate.y ) < 3 && Math.hypot( car.x - gate.x, car.z - gate.z ) < h + 1 && Math.abs( ( car.x - gate.x ) * Math.sin( gate.yaw ) + ( car.z - gate.z ) * Math.cos( gate.yaw ) ) < 1.8 )
				for ( const q of list ) Object.assign( q, { x: q.home[ 0 ], y: q.home[ 1 ], z: q.home[ 2 ], vx: car.vx * ( 0.6 + Math.random() * 0.7 ) + ( Math.random() - 0.5 ) * 9, vz: car.vz * ( 0.6 + Math.random() * 0.7 ) + ( Math.random() - 0.5 ) * 9, vy: 3 + Math.random() * 8, a: 0, spin: ( Math.random() - 0.5 ) * 14, off: 9 } );
			for ( const q of list ) if ( q.off ) {

				busy = true; q.off = Math.max( 0, q.off - dt );
				if ( q.y > gate.y + 0.3 || q.vy > 0 ) { q.vy -= 16 * dt; q.x += q.vx * dt; q.y = Math.max( gate.y + 0.3, q.y + q.vy * dt ); q.z += q.vz * dt; q.a += q.spin * dt; }

			}

			if ( busy ) draw();

		} );

	}

	// ---------- Pizza boxes to jump over ----------
	for ( const f of track.features ) if ( f.type === 'ramp' ) for ( const side of [ - 1, 1 ] ) for ( let i = 0; i < 5; i ++ ) for ( let k = 0; k < 4 - ( i % 2 ); k ++ ) { const g = new THREE.Group(); box( 2, 0.5, 2, 0, 0.25 + k * 0.52, 0, k % 2 ? '#d8b483' : '#c99f69', g ).rotation.y = rnd() * 0.3; place( g, track.at( f.s1 + 3 + i * 3 ), side * ( track.halfAt( f.s1 ) + 2.2 ) ); }

	// ---------- Flags: a T-bone steak, its mast is the bone ----------
	const cloth = new THREE.PlaneGeometry( 4, 3, 10, 1 ).translate( 2, 0, 0 ), rest = cloth.attributes.position.clone();
	const steak = pixels( 40, 30, ( px, g ) => {

		g.clearRect( 0, 0, 40, 30 );
		const blob = ( c, r ) => { g.fillStyle = c; g.beginPath(); g.ellipse( 23, 15, 16.5 - r, 14 - r, 0, 0, 7 ); g.fill(); g.fillRect( 0, 3 + r, 16, 24 - r * 2 ); };
		blob( BONE, 0 ); blob( '#b8392b', 2.2 );
		for ( let i = 0; i < 22; i ++ ) px( i % 2 ? '#d9705c' : '#96281d', 4 + rnd() * 28 | 0, 6 + rnd() * 17 | 0, 3, 1 );
		px( BONE, 0, 2, 4, 26 ); px( BONE, 0, 13, 24, 4 ); px( '#dccfae', 0, 16, 24, 1 );

	} );
	const flagMat = new THREE.MeshLambertMaterial( { map: steak, side: THREE.DoubleSide, alphaTest: 0.5 } );
	let last = - 99, n = 0;
	for ( const p of track.samples ) {

		if ( p.sec || p.s - last < 34 || p.gap || track.arenas.some( ( A ) => p.s > A.s0 - 14 && p.s < A.s1 + 14 ) || track.limbo.some( ( l ) => Math.abs( l.s - p.s ) < 9 ) || track.noses.some( ( q ) => Math.hypot( q.x - p.x, q.z - p.z ) < 18 ) || Math.abs( p.s - track.startS ) < 8 ) continue;
		last = p.s;
		const g = new THREE.Group(), side = n ++ % 2 ? 1 : - 1;
		put( new THREE.CylinderGeometry( 0.17, 0.2, 7, 7 ), BONE, 0, 3.3, 0, g );
		for ( const x of [ - 0.2, 0.2 ] ) for ( const y of [ 6.9, 0 ] ) put( new THREE.IcosahedronGeometry( 0.32, 1 ), BONE, x, y, 0, g );
		const f = new THREE.Mesh( cloth, flagMat ); f.position.set( 0.1, 5.1, 0 ); f.castShadow = true; g.add( f );
		place( g, p, side * ( p.h + 2.6 ), side > 0 ? Math.PI : 0 );

	}

	let clock = 0;
	movers.push( ( dt, cars, still ) => {

		if ( still ) return;
		clock += dt;
		const p = cloth.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) { const x = rest.getX( i ); p.setZ( i, Math.sin( clock * 5 - x * 1.9 ) * 0.13 * x ); }
		p.needsUpdate = true; cloth.computeVertexNormals();

	} );

	// ---------- Landscape ----------
	const tint = ( geo ) => ( { geo, material: mat( { side: THREE.DoubleSide } ), tint: true } ), fixed = ( geo, color ) => ( { geo, material: mat( { color, side: THREE.DoubleSide } ) } );
	const reds = [ CHILLI, '#ff5a1f', '#c21b14', '#f2b01e', '#4f9a34' ];
	// Slices of pizza as mountains on the horizon
	const tip = new THREE.Shape( [ [ - 8, 0 ], [ 8, 0 ], [ 0, 20 ] ].map( ( v ) => new THREE.Vector2( ...v ) ) ), wedge = new THREE.ExtrudeGeometry( tip, { depth: 2.4, bevelEnabled: false } ).translate( 0, 0, - 1.2 );
	const rounds = [ [ - 3, 3.6, 1.8 ], [ 2.8, 4.4, 1.9 ], [ - 0.9, 8.6, 1.8 ], [ 0.9, 13, 1.3 ] ].map( ( [ x, y, r ] ) => fixed( new THREE.CylinderGeometry( r, r, 2.9, 10 ).rotateX( Math.PI / 2 ).translate( x, y, 0 ), MEAT ) );
	scatter( 16, 9, 95, [ tint( wedge ), ...rounds, fixed( new THREE.CylinderGeometry( 1.7, 1.7, 17.5, 8 ).rotateZ( Math.PI / 2 ).translate( 0, 0.9, 0 ), CRUST ) ], [ '#ffb52e', '#ffa51f', '#ffc23f' ], [ 1.2, 2.4 ] );
	// Hot sauce, pepper mills and salt cellars
	scatter( 26, 1.6, 45, [ tint( new THREE.CylinderGeometry( 1.2, 1.2, 4, 10 ).translate( 0, 2, 0 ) ), fixed( new THREE.CylinderGeometry( 1.23, 1.23, 1.6, 10 ).translate( 0, 2, 0 ), BONE ), tint( new THREE.CylinderGeometry( 0.35, 1.1, 1.1, 10 ).translate( 0, 4.5, 0 ) ), fixed( new THREE.CylinderGeometry( 0.42, 0.42, 1, 8 ).translate( 0, 5.5, 0 ), DARK ) ], reds, [ 0.8, 2 ] );
	const mill = new THREE.LatheGeometry( [ [ 1.3, 0 ], [ 1.3, 0.6 ], [ 0.8, 1.4 ], [ 1, 2.6 ], [ 0.7, 4 ], [ 1.05, 4.7 ], [ 1.05, 5.3 ], [ 0.3, 5.9 ], [ 0.35, 6.4 ], [ 0, 6.6 ] ].map( ( v ) => new THREE.Vector2( ...v ) ), 9 );
	scatter( 24, 1.5, 40, [ tint( mill ) ], [ '#7a4526', '#5c3018', '#2b1a14', '#a8703a' ], [ 0.8, 1.9 ] );
	// Chillies growing out of the ground, bulbs of garlic, basil
	scatter( 120, 0.8, 28, [ tint( chilliPod( 0.2, 0.35 ).rotateX( Math.PI ).scale( 3.4, 5, 3.4 ).translate( 0, 2.3, 0 ) ), fixed( new THREE.ConeGeometry( 0.9, 0.7, 6 ).translate( 0, 0.2, 0 ), BASIL ) ], reds, [ 0.5, 1.3 ], 0.35 );
	const garlic = new THREE.LatheGeometry( [ [ 0.3, 0 ], [ 1.1, 0.3 ], [ 1.25, 0.9 ], [ 0.7, 1.6 ], [ 0.2, 2 ], [ 0.16, 2.9 ], [ 0, 2.9 ] ].map( ( v ) => new THREE.Vector2( ...v ) ), 7 );
	scatter( 60, 1.3, 25, [ tint( garlic ) ], [ '#fbf4e2', '#efe0cf', '#e9d3e0' ], [ 0.5, 1.2 ], 0.2 );
	scatter( 110, 0.8, 25, [ tint( new THREE.IcosahedronGeometry( 1, 0 ).scale( 1.1, 0.8, 1.1 ).translate( 0, 0.5, 0 ) ) ], [ BASIL, '#56a845', '#2f7d3a' ], [ 0.5, 1.3 ] );
	// Containers of the spice trade, stacked
	const ribs = pixels( 16, 16, ( px ) => { px( '#ffffff', 0, 0, 16, 16 ); for ( let x = 0; x < 16; x += 4 ) px( '#cfcfcf', x, 0, 2, 16 ); } );
	ribs.repeat.set( 4, 1 );
	scatter( 26, 4.2, 18, [ { geo: new THREE.BoxGeometry( 7.4, 3, 3 ).translate( 0, 1.5, 0 ), material: mat( { map: ribs } ), tint: true }, { geo: new THREE.BoxGeometry( 7.4, 3, 3 ).rotateY( 0.2 ).translate( 0.4, 4.55, 0.2 ), material: mat( { map: ribs, color: '#ffd9a0' } ), tint: true } ], [ CHILLI, '#f2b01e', '#2f7d3a', '#d9631e', '#6d4a8a' ], [ 0.9, 1.1 ] );

	// cars: [ { car, vehicle } ], still: no decorative movement
	return ( dt, cars, still ) => { for ( const f of movers ) f( dt, cars, still ); };

}
