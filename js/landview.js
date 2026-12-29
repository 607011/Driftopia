// The country around a town on screen (city.land and city.floors): ground in tiles that follow the car, trees of the
// woods, power lines, closed roads, bridges and car parks. What it is and where is in land.js and floors.js.
import * as THREE from 'three';
import { LAND } from './land.js';
import { FLOORS } from './floors.js';

const VIEW = {
	tile: 128, px: 4, around: 3,   // m, pixels per metre, tiles in every direction
	coarse: 0.5,                   // pixels per metre of the ground far away
	trees: [ 2600, 250 ],          // as many at most, within so many m
	far: 330,                      // m, beyond that the haze has swallowed everything
};

// The painted ground: one coarse picture of everything, and sharp tiles around the car. draw( g, box, scale ) paints a part
export function* landGround( city, box, { add, mat, draw } ) {

	const [ x0, x1, z0, z1 ] = box, W = x1 - x0, D = z1 - z0;
	const sheet = ( w, d, k ) => { const c = document.createElement( 'canvas' ); c.width = Math.round( w * k ); c.height = Math.round( d * k ); const map = new THREE.CanvasTexture( c ); map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext( '2d' ), map }; };
	const big = sheet( W, D, VIEW.coarse ), N = 6;
	for ( let i = 0; i < N; i ++ ) { draw( big.g, [ x0 + W * i / N, x0 + W * ( i + 1 ) / N, z0, z1 ], VIEW.coarse, [ x0, z0 ], 4 ); yield i / N; }
	const roads = [ add( new THREE.PlaneGeometry( W, D ).rotateX( - Math.PI / 2 ).translate( ( x0 + x1 ) / 2, - 0.1, ( z0 + z1 ) / 2 ), mat( { map: big.map, flatShading: false, alphaTest: 0.5 } ), false ) ];
	const T = VIEW.tile, R = VIEW.around, tiles = [];
	for ( let i = 0; i < ( 2 * R + 1 ) ** 2; i ++ ) {

		const s = sheet( T, T, VIEW.px ), m = add( new THREE.PlaneGeometry( T, T ).rotateX( - Math.PI / 2 ), mat( { map: s.map, flatShading: false, alphaTest: 0.5 } ), false );
		m.visible = false; m.userData.roams = true; tiles.push( { ...s, m, key: '' } ); roads.push( m );

	}

	const paint = ( t, i, k ) => { t.key = i + ',' + k; t.g.setTransform( 1, 0, 0, 1, 0, 0 ); t.g.clearRect( 0, 0, t.c.width, t.c.height ); draw( t.g, [ i * T, ( i + 1 ) * T, k * T, ( k + 1 ) * T ], VIEW.px, [ i * T, k * T ], 0 ); t.map.needsUpdate = true; t.m.position.set( ( i + 0.5 ) * T, 0, ( k + 0.5 ) * T ); t.m.visible = true; };
	// One per frame, the closest first. After a jump to another place those right around the car at once
	const move = ( x, z ) => {

		const ci = Math.floor( x / T ), ck = Math.floor( z / T ), want = [], have = new Map( tiles.map( ( t ) => [ t.key, t ] ) ), used = new Set();
		for ( let i = ci - R; i <= ci + R; i ++ ) for ( let k = ck - R; k <= ck + R; k ++ ) { const t = have.get( i + ',' + k ); if ( t ) used.add( t ); else if ( i * T < x1 && ( i + 1 ) * T > x0 && k * T < z1 && ( k + 1 ) * T > z0 ) want.push( [ Math.hypot( ( i + 0.5 ) * T - x, ( k + 0.5 ) * T - z ), i, k ] ); }
		if ( ! want.length ) return;
		const free = tiles.filter( ( t ) => ! used.has( t ) ); want.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		let n = 0; for ( const [ d, i, k ] of want ) { if ( ! free.length || n && d > T * 1.3 ) break; paint( free.pop(), i, k ); n ++; }

	};
	return { roads, move };

}

// Everything that stands on it. Returns move( x, z ): trees around the car, and what is too far away to be seen disappears
export function buildLand( city, scene, { add, mat, pixels, C } ) {

	const { land, floors } = city, tone = new THREE.Color(), o3 = new THREE.Object3D();
	const block = () => ( { pos: [], col: [] } );
	const quad = ( o, color, a, b, c, d ) => { o.pos.push( ...a, ...b, ...c, ...a, ...c, ...d ); tone.set( color ); for ( let i = 0; i < 6; i ++ ) o.col.push( tone.r, tone.g, tone.b ); };
	// Upright box around ( x, z ), l along yaw
	const box = ( o, color, x, y0, z, w, h, l, yaw = 0, roof = color ) => {

		const s = Math.sin( yaw ), c = Math.cos( yaw ), P = [ [ - w / 2, - l / 2 ], [ w / 2, - l / 2 ], [ w / 2, l / 2 ], [ - w / 2, l / 2 ] ].map( ( [ t, u ] ) => [ x + c * t + s * u, z - s * t + c * u ] ), p = ( i, y ) => [ P[ i % 4 ][ 0 ], y, P[ i % 4 ][ 1 ] ];
		for ( let i = 0; i < 4; i ++ ) quad( o, color, p( i, y0 ), p( i, y0 + h ), p( i + 1, y0 + h ), p( i + 1, y0 ) );
		quad( o, roof, p( 0, y0 + h ), p( 3, y0 + h ), p( 2, y0 + h ), p( 1, y0 + h ) );
		quad( o, color, p( 0, y0 ), p( 1, y0 ), p( 2, y0 ), p( 3, y0 ) );

	};
	const beam = ( o, color, a, b, w, y0, h ) => box( o, color, ( a[ 0 ] + b[ 0 ] ) / 2, y0, ( a[ 1 ] + b[ 1 ] ) / 2, w, h, Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) );
	const finish = ( o ) => { const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( o.pos, 3 ) ); g.setAttribute( 'color', new THREE.Float32BufferAttribute( o.col, 3 ) ); g.computeVertexNormals(); return add( g, mat( { vertexColors: true, side: THREE.DoubleSide } ) ); };
	const board = ( lines, x, y, z, yaw, w, back = C.yellow, ink = C.night ) => {

		const map = pixels( 192, 72, ( px, c ) => { px( ink, 0, 0, 192, 72 ); px( back, 4, 4, 184, 64 ); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach( ( t, i ) => { c.font = `700 ${ i ? 17 : 30 }px "Pixelify Sans", monospace`; c.fillText( t, 96, lines.length > 1 ? i ? 53 : 26 : 37, 176 ); } ); } );
		const m = new THREE.Mesh( new THREE.PlaneGeometry( w, w * 72 / 192 ), new THREE.MeshLambertMaterial( { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3, side: THREE.DoubleSide } ) );
		m.position.set( x, y, z ); m.rotation.y = yaw; scene.add( m );

	};

	// ---------- Bridges ----------
	for ( const f of floors?.flyovers || [] ) {

		const o = block(), n = Math.ceil( f.long / 3 ), h = f.half, at = ( s, t, y ) => { const p = f.place( s, t ); return [ p[ 0 ], y, p[ 1 ] ]; };
		for ( let i = 0; i < n; i ++ ) {

			const a = i / n * f.long, b = ( i + 1 ) / n * f.long, y = f.up( a ) + 0.03, v = f.up( b ) + 0.03;
			const lane = ( color, t0, t1, up = 0 ) => quad( o, color, at( a, t0, y + up ), at( b, t0, v + up ), at( b, t1, v + up ), at( a, t1, y + up ) );
			lane( i % 2 ? C.road : C.roadLight, - 3.4, 3.4 ); lane( '#fff0cf', - h, - 3.4 ); lane( '#fff0cf', 3.4, h ); lane( C.white, - 3.5, - 3.25, 0.015 ); lane( C.white, 3.25, 3.5, 0.015 );
			if ( i % 3 ) lane( C.yellow, - 0.12, 0.12, 0.015 );
			if ( Math.max( y, v ) < 0.15 ) continue;
			const open = f.hollow( ( a + b ) / 2 ), foot = open ? [ y - FLOORS.thick, v - FLOORS.thick ] : [ 0, 0 ];
			if ( open ) quad( o, '#c98a55', at( a, - h, foot[ 0 ] ), at( b, - h, foot[ 1 ] ), at( b, h, foot[ 1 ] ), at( a, h, foot[ 0 ] ) );
			for ( const e of [ - 1, 1 ] ) for ( const t of [ h, h + 0.3 ] ) quad( o, i % 2 ? C.pink : C.white, at( a, e * t, y + FLOORS.wall ), at( b, e * t, v + FLOORS.wall ), at( b, e * t, v - 0.1 ), at( a, e * t, y - 0.1 ) );
			for ( const e of [ - 1, 1 ] ) { quad( o, '#e8a55a', at( a, e * ( h + 0.3 ), y - 0.1 ), at( b, e * ( h + 0.3 ), v - 0.1 ), at( b, e * ( h + 0.3 ), foot[ 1 ] ), at( a, e * ( h + 0.3 ), foot[ 0 ] ) ); quad( o, C.white, at( a, e * h, y + FLOORS.wall ), at( b, e * h, v + FLOORS.wall ), at( b, e * ( h + 0.3 ), v + FLOORS.wall ), at( a, e * ( h + 0.3 ), y + FLOORS.wall ) ); }
			if ( open !== f.hollow( a - ( b - a ) / 2 ) ) quad( o, '#d9935a', at( a, - h, 0 ), at( a, h, 0 ), at( a, h, y - FLOORS.thick ), at( a, - h, y - FLOORS.thick ) );

		}

		finish( o );

	}

	// ---------- Car parks ----------
	for ( const p of floors?.parks || [] ) {

		const o = block(), P = p.outline, top = p.levels - 1;
		for ( let n = 0; n <= top; n ++ ) {

			const y = n * FLOORS.level, slab = p.surfaces.find( ( s ) => s.kind === 'slab' && s.y === y ), H = slab?.holes[ 0 ];
			for ( const [ u0, u1, v0, v1 ] of p.plates ) for ( const [ a, b, c, d ] of cut( [ u0, u1, v0, v1 ], H ) ) {

				const q = ( u, v, up ) => { const w = p.world( u, v ); return [ w[ 0 ], up, w[ 1 ] ]; };
				quad( o, n === top ? '#cfc6e6' : '#b7a9d8', q( a, c, y + 0.03 ), q( b, c, y + 0.03 ), q( b, d, y + 0.03 ), q( a, d, y + 0.03 ) );
				if ( n ) quad( o, '#8f86b8', q( a, c, y - 0.3 ), q( b, c, y - 0.3 ), q( b, d, y - 0.3 ), q( a, d, y - 0.3 ) );

			}

			// Bays along the outer walls
			const line = ( u0, v0, u1, v1 ) => { const a = p.world( u0, v0 ), b = p.world( u1, v1 ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), sx = ( b[ 1 ] - a[ 1 ] ) / l * 0.07, sz = - ( b[ 0 ] - a[ 0 ] ) / l * 0.07, h = y + 0.05; quad( o, C.white, [ a[ 0 ] - sx, h, a[ 1 ] - sz ], [ b[ 0 ] - sx, h, b[ 1 ] - sz ], [ b[ 0 ] + sx, h, b[ 1 ] + sz ], [ a[ 0 ] + sx, h, a[ 1 ] + sz ] ); };
			for ( const [ u0, u1, v0, v1 ] of p.stalls ) for ( let u = u0; u < u1; u += 2.7 ) if ( ! p.surfaces.some( ( s ) => s.kind === 'ramp' && s.v0 < v1 && s.v1 > v0 && u > Math.min( s.u0, s.u1 ) - 1 && u < Math.max( s.u0, s.u1 ) + 1 ) ) line( u, v0, u, v1 );
			P.forEach( ( a, i ) => {

				const b = P[ ( i + 1 ) % P.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), at = ( s ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * s / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * s / l ], [ edge, from, to ] = p.gap;
				for ( const [ s, e ] of n || i !== edge ? [ [ 0, l ] ] : [ [ 0, from ], [ to, l ] ] ) beam( o, [ '#7fe8d2', C.pink, C.yellow ][ n % 3 ], at( s ), at( e ), 0.34, y ? y - 0.3 : 0, FLOORS.wall + ( y ? 0.3 : 0 ) );
				if ( n < top ) for ( let s = 0; s < l; s += 8 ) if ( ! ( i === edge && s > from - 0.3 && s < to + 0.3 ) ) box( o, C.white, ...at( s ).flatMap( ( v, k ) => k ? [ v ] : [ v, y ] ), 0.4, FLOORS.level, 0.4, p.yaw );

			} );

		}

		for ( const q of p.posts ) { const [ x, z ] = p.world( ...q ); box( o, C.white, x, 0, z, 0.5, top * FLOORS.level, 0.5, p.yaw ); }
		for ( const r of p.surfaces ) if ( r.kind === 'ramp' ) for ( let i = 0; i < 12; i ++ ) {

			const u = ( k ) => r.u0 + ( r.u1 - r.u0 ) * k / 12, y = ( k ) => r.from + FLOORS.level * k / 12, q = ( k, v, up ) => { const w = p.world( u( k ), v ); return [ w[ 0 ], up, w[ 1 ] ]; };
			quad( o, i % 2 ? '#ffb347' : '#ffc36e', q( i, r.v0, y( i ) + 0.03 ), q( i + 1, r.v0, y( i + 1 ) + 0.03 ), q( i + 1, r.v1, y( i + 1 ) + 0.03 ), q( i, r.v1, y( i ) + 0.03 ) );
			for ( const v of [ r.v0, r.v1 ] ) quad( o, i % 2 ? C.white : C.pink, q( i, v, r.from ), q( i + 1, v, r.from ), q( i + 1, v, y( i + 1 ) + 0.7 ), q( i, v, y( i ) + 0.7 ) );

		}

		// Around the holes
		for ( const s of p.surfaces ) if ( s.kind === 'slab' ) for ( const [ u0, u1, v0, v1 ] of s.holes ) { const r = p.surfaces[ p.surfaces.indexOf( s ) - 1 ]; for ( const [ a, b ] of [ [ [ u0, v0 ], [ u1, v0 ] ], [ [ u0, v1 ], [ u1, v1 ] ], [ [ r.u0, v0 ], [ r.u0, v1 ] ] ] ) beam( o, C.white, p.world( ...a ), p.world( ...b ), 0.22, s.y - 0.3, FLOORS.wall + 0.3 ); }
		finish( o );
		const [ x, z ] = p.world( 38.7, 25 ); board( [ 'P', p.name ], x, FLOORS.level + 1.9, z, p.yaw + Math.PI, 5, '#2468e8', C.white );

	}

	// ---------- Closed roads and the signs that warn of them ----------
	const bars = block();
	for ( const { x, z, yaw, half } of land.barriers ) {

		const s = Math.sin( yaw ), c = Math.cos( yaw ), n = Math.max( 4, Math.round( half * 2 / 1.2 ) ), at = ( t ) => [ x + c * t, z - s * t ];
		for ( const y of [ 0.25, 0.8 ] ) for ( let i = 0; i < n; i ++ ) beam( bars, i % 2 ? '#e0263c' : C.white, at( - half + i / n * 2 * half ), at( - half + ( i + 1 ) / n * 2 * half ), 0.3, y, 0.4 );
		for ( let i = 0; i <= n; i += 3 ) { const p = at( - half + i / n * 2 * half ); box( bars, '#8f86b8', p[ 0 ], 0, p[ 1 ], 0.2, 1.3, 0.5, yaw ); box( bars, '#ffc21f', p[ 0 ], 1.3, p[ 1 ], 0.35, 0.35, 0.35, yaw ); }
		for ( const e of [ 0, Math.PI ] ) board( [ 'ROAD CLOSED' ], x + Math.sin( yaw + e ) * 0.3, 2.1, z + Math.cos( yaw + e ) * 0.3, yaw + e, 3.2, C.white, '#e0263c' );

	}

	for ( const { at: [ x, z ], yaw, text } of land.warnings ) {

		// Beside the road, for those who drive along yaw
		const b = land.barrier( { at: [ x, z ], side: 1.6 } ), px = b.x - Math.cos( yaw ) * b.half, pz = b.z + Math.sin( yaw ) * b.half;
		for ( const e of [ - 1.3, 1.3 ] ) box( bars, '#8f86b8', px + Math.cos( yaw ) * e, 0, pz - Math.sin( yaw ) * e, 0.16, 3.4, 0.16, yaw );
		board( text, px - Math.sin( yaw ) * 0.12, 2.7, pz - Math.cos( yaw ) * 0.12, yaw + Math.PI, 3.8 );

	}

	finish( bars );

	// ---------- Power lines: lattice masts with three pairs of arms, sagging wires ----------
	const steel = block(), wires = [], [ foot, high ] = LAND.mast, arms = [ [ 0.62, 5.5 ], [ 0.76, 7 ], [ 0.9, 4.5 ] ];
	for ( const { x, z, yaw } of land.masts ) {

		const s = Math.sin( yaw ), c = Math.cos( yaw ), strut = ( a, b, w, color ) => {   // [ across, height, along ]

			const P = [ a, b ].map( ( [ t, y, u ] ) => [ x + c * t + s * u, y, z - s * t + c * u ] );
			for ( const [ dx, dy, dz ] of [ [ w * c, 0, - w * s ], [ w * s, 0, w * c ], [ 0, w, 0 ] ] ) quad( steel, color, [ P[ 0 ][ 0 ] - dx, P[ 0 ][ 1 ] - dy, P[ 0 ][ 2 ] - dz ], [ P[ 1 ][ 0 ] - dx, P[ 1 ][ 1 ] - dy, P[ 1 ][ 2 ] - dz ], [ P[ 1 ][ 0 ] + dx, P[ 1 ][ 1 ] + dy, P[ 1 ][ 2 ] + dz ], [ P[ 0 ][ 0 ] + dx, P[ 0 ][ 1 ] + dy, P[ 0 ][ 2 ] + dz ] );

		}, wide = ( u ) => foot / 2 * ( 1 - u ) + 0.35 * u, N = 6;
		for ( let i = 0; i < N; i ++ ) for ( let k = 0; k < 4; k ++ ) {

			const K = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], [ a, b ] = [ K[ k ], K[ ( k + 1 ) % 4 ] ], u = i / N, v = ( i + 1 ) / N, p = ( q, t ) => [ q[ 0 ] * wide( t ), t * high, q[ 1 ] * wide( t ) ], color = i % 2 ? '#ffffff' : '#b9b2d8';
			strut( p( a, u ), p( a, v ), 0.13, color ); strut( p( a, u ), p( b, v ), 0.07, color ); strut( p( b, u ), p( a, v ), 0.07, color );

		}

		for ( const [ u, w ] of arms ) { strut( [ - w, u * high, 0 ], [ w, u * high, 0 ], 0.16, C.pink ); for ( const e of [ - 1, 1 ] ) { strut( [ e * w, u * high, 0 ], [ 0, u * high + 1.5, 0 ], 0.08, C.pink ); strut( [ e * w, u * high, 0 ], [ e * w, u * high - 1.3, 0 ], 0.12, '#6d3f3a' ); } }

	}

	for ( const P of land.power ) {

		const turn = P.map( ( _, i ) => { const a = P[ Math.max( 0, i - 1 ) ], b = P[ Math.min( P.length - 1, i + 1 ) ]; return Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); } );
		const hang = ( i, t, y ) => [ P[ i ][ 0 ] + Math.cos( turn[ i ] ) * t, y, P[ i ][ 1 ] - Math.sin( turn[ i ] ) * t ];
		for ( let i = 1; i < P.length; i ++ ) for ( const [ t, y ] of [ [ 0, high ], ...arms.flatMap( ( [ u, w ] ) => [ [ - w, u * high - 1.3 ], [ w, u * high - 1.3 ] ] ) ] ) {

			const a = hang( i - 1, t, y ), b = hang( i, t, y ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ), sag = Math.min( 6, l * l / 12000 ), at = ( k ) => a.map( ( v, j ) => v + ( b[ j ] - v ) * k / 10 - ( j === 1 ? sag * 4 * k / 10 * ( 1 - k / 10 ) : 0 ) );
			for ( let k = 0; k < 10; k ++ ) wires.push( ...at( k ), ...at( k + 1 ) );

		}

	}

	if ( steel.pos.length ) finish( steel );
	scene.add( new THREE.LineSegments( new THREE.BufferGeometry().setAttribute( 'position', new THREE.Float32BufferAttribute( wires, 3 ) ), new THREE.LineBasicMaterial( { color: '#5b4a96' } ) ) );

	// ---------- The woods: only the trees around the car exist ----------
	const [ most, reach ] = VIEW.trees, tints = [ '#8ff0cc', '#5fd6a8', '#b8f0a0', '#ff9ad5', '#6fe0c0' ].map( ( c ) => new THREE.Color( c ) );
	const stems = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.16, 0.24, 3.4, 5 ).translate( 0, 1.7, 0 ), mat( { color: '#8a5a3c' } ), most ), crowns = new THREE.InstancedMesh( new THREE.ConeGeometry( 2.3, 6.4, 6 ).translate( 0, 5.4, 0 ), mat( {} ), most );
	for ( const m of [ stems, crowns ] ) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; for ( let i = 0; i < most; i ++ ) m.setColorAt( i, tints[ 0 ] ); m.count = 0; scene.add( m ); }
	const still = scene.children.filter( ( m ) => m.isMesh && ! m.isInstancedMesh && m.frustumCulled && ! m.userData.roams ).map( ( m ) => { m.geometry.computeBoundingSphere(); const { center, radius } = m.geometry.boundingSphere; return { m, x: center.x + m.position.x, z: center.z + m.position.z, r: radius }; } ).filter( ( q ) => q.r < 160 );
	const at = { x: Infinity, z: 0 };
	return ( x, z ) => {

		if ( Math.hypot( x - at.x, z - at.z ) < 25 ) return;
		at.x = x; at.z = z;
		for ( const q of still ) q.m.visible = Math.hypot( q.x - x, q.z - z ) < q.r + VIEW.far;
		let n = 0;
		for ( const p of land.wood.around( x - reach, x + reach, z - reach, z + reach ) ) {

			if ( n === most ) break;
			if ( Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) > reach ) continue;
			const d = Math.abs( Math.sin( p[ 0 ] * 12.9898 + p[ 1 ] * 78.233 ) * 43758.5453 ) % 1;
			o3.position.set( p[ 0 ], 0, p[ 1 ] ); o3.rotation.y = d * 6; o3.scale.setScalar( 0.8 + d * 0.6 ); o3.updateMatrix();
			stems.setMatrixAt( n, o3.matrix ); crowns.setMatrixAt( n, o3.matrix ); crowns.setColorAt( n, tints[ d * 50 % 5 | 0 ] ); n ++;

		}

		stems.count = crowns.count = n;
		for ( const m of [ stems.instanceMatrix, crowns.instanceMatrix, crowns.instanceColor ] ) m.needsUpdate = true;

	};

}

// A rectangle [ u0, u1, v0, v1 ] without a hole in it, in up to four pieces
function cut( [ a, b, c, d ], hole ) {

	if ( ! hole ) return [ [ a, b, c, d ] ];
	const [ p, q, r, s ] = [ Math.max( a, hole[ 0 ] ), Math.min( b, hole[ 1 ] ), Math.max( c, hole[ 2 ] ), Math.min( d, hole[ 3 ] ) ];
	return p >= q || r >= s ? [ [ a, b, c, d ] ] : [ [ a, p, c, d ], [ q, b, c, d ], [ p, q, c, r ], [ p, q, s, d ] ].filter( ( k ) => k[ 1 ] > k[ 0 ] && k[ 3 ] > k[ 2 ] );

}
