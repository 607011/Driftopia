// Rivers and lakes on screen (tracks with water). Where they are and what they do to a car is in track.js and car.js
import * as THREE from 'three';
import { offset, WATER } from './track.js';

const GROUND = - 0.3, DEPTH = 1.5, CELL = 4, MARGIN = 130;

// tools: add, mat, pixels, grain, run, rnd and the palette C of world.js, box: outline of the track, land: material of the ground
export function buildWater( track, scene, { add, mat, pixels, grain, run, rnd, C }, box, land ) {

	const x0 = box.minX - MARGIN, z0 = box.minZ - MARGIN, nx = Math.ceil( ( box.maxX - box.minX + MARGIN * 2 ) / CELL ), nz = Math.ceil( ( box.maxZ - box.minZ + MARGIN * 2 ) / CELL );
	const x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;

	// Ground as a grid with the beds dug into it: meadow and, close to the water, biscuit crumbs
	const pos = [], uv = [], wet = [], index = [ [], [] ];
	for ( let j = 0; j <= nz; j ++ ) for ( let i = 0; i <= nx; i ++ ) {

		const x = x0 + i * CELL, z = z0 + j * CELL, d = track.inWater( x, z ), u = Math.min( 1, Math.max( 0, ( d + 1.5 ) / 3.5 ) );
		pos.push( x, track.terrain( x, z )[ 0 ] - DEPTH * u * u * ( 3 - 2 * u ), z ); uv.push( x / 900, - z / 900 ); wet.push( d );

	}

	for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) {

		const a = j * ( nx + 1 ) + i, b = a + 1, c = a + nx + 1, d = c + 1;
		index[ Math.max( wet[ a ], wet[ b ], wet[ c ], wet[ d ] ) > - 2.5 ? 1 : 0 ].push( a, c, b, b, c, d );

	}

	const crumbs = grain( 32, 32, ( px, speck ) => { px( '#ffd98a', 0, 0, 32, 32 ); for ( let i = 0; i < 40; i ++ ) speck( [ '#f3c063', '#fff0c0', '#e8a94f' ][ i % 3 ], rnd() * 31 | 0, rnd() * 31 | 0, 2, 1 ); } );
	crumbs.repeat.set( 82, 82 );
	for ( const [ k, m ] of [ land, mat( { map: crumbs } ) ].entries() ) {

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
		g.setIndex( index[ k ] ); g.computeVertexNormals();
		add( g, m, false );

	}

	// The rest of the world around the grid is flat
	const LEVEL = GROUND + ( track.def.vale?.high || 0 );
	const REST = 450, cx = ( x0 + x1 ) / 2, cz = ( z0 + z1 ) / 2, X0 = cx - REST, X1 = cx + REST, Z0 = cz - REST, Z1 = cz + REST;
	for ( const [ a, b, c, d ] of [ [ X0, X1, Z0, z0 ], [ X0, X1, z1, Z1 ], [ X0, x0, z0, z1 ], [ x1, X1, z0, z1 ] ] ) {

		const g = new THREE.PlaneGeometry( b - a, d - c ).rotateX( - Math.PI / 2 ).translate( ( a + b ) / 2, LEVEL, ( c + d ) / 2 ), p = g.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) g.attributes.uv.setXY( i, p.getX( i ) / 900, - p.getZ( i ) / 900 );
		add( g, land, false );

	}

	// Blue raspberry soda: one surface for everything, it only shows where the ground is lower
	const soda = pixels( 48, 48, ( px ) => {

		px( '#1fb6ff', 0, 0, 48, 48 );
		for ( let i = 0; i < 34; i ++ ) px( [ '#3cc6ff', '#12a2f0', '#5fd6ff' ][ i % 3 ], rnd() * 42 | 0, rnd() * 47 | 0, 3 + rnd() * 5 | 0, 1 );
		for ( let i = 0; i < 9; i ++ ) px( '#e6faff', rnd() * 46 | 0, rnd() * 47 | 0, 1 + ( i % 3 ), 1 );

	} );
	soda.repeat.set( ( x1 - x0 ) / 12, ( z1 - z0 ) / 12 );
	run( soda, 'y', 0.12 );
	const surface = add( new THREE.PlaneGeometry( x1 - x0, z1 - z0 ).rotateX( - Math.PI / 2 ), new THREE.MeshLambertMaterial( { map: soda, transparent: true, opacity: 0.82, emissive: '#1f8fe0', emissiveIntensity: 0.25 } ), false );
	surface.position.set( cx, WATER.level, cz );

	// Lakes: the road ends in a wall of cake, a wafer pier leads along the edge, buoys show how far it goes
	const wafer = pixels( 16, 8, ( px ) => { px( '#e8a55a', 0, 0, 16, 8 ); px( '#c67f3a', 0, 0, 16, 1 ); for ( let x = 2; x < 16; x += 5 ) px( '#d18f47', x, 1, 1, 7 ); } );
	const cake = mat( { color: '#d9935a' } ), icing = mat( { color: C.pink } ), white = mat( { color: C.white } ), floats = [];
	const box3 = ( p, side, w, h, l, y, material ) => { const [ x, z ] = offset( p, side ), m = add( new THREE.BoxGeometry( w, h, l ), material ); m.position.set( x, y, z ); m.rotation.y = p.yaw; return m; };
	for ( const w of track.lakes ) {

		for ( const s of [ w.s0 - 0.35, w.s1 + 0.35 ] ) {

			const p = track.at( s ), top = p.y - 0.06;
			box3( p, 0, track.halfAt( s ) * 2, top + 2, 0.6, ( top - 2 ) / 2, cake );
			if ( top < 0.5 ) box3( p, 0, track.halfAt( s ) * 2, 0.16, 0.5, 0, icing );

		}

		const n = Math.ceil( w.s1 - w.s0 ), step = ( w.s1 - w.s0 ) / n;
		for ( let i = 0; i < n; i ++ ) {

			const p = track.at( w.s0 + ( i + 0.5 ) * step ), half = track.halfAt( p.s );
			box3( p, w.pier * ( half - WATER.pier / 2 ), WATER.pier, 0.18, step * 0.9, - 0.09, mat( { map: wafer } ) );
			if ( i % 4 === 1 ) for ( const e of [ 0.25, WATER.pier - 0.25 ] ) box3( p, w.pier * ( half - e ), 0.3, 2.4, 0.3, - 1.2, white );
			if ( i % 3 === 1 ) for ( const side of [ - w.pier * ( half + 0.3 ), w.pier * ( half - WATER.pier - 0.5 ) ] ) {

				const [ x, z ] = offset( p, side ), g = new THREE.Group();
				g.add( new THREE.Mesh( new THREE.IcosahedronGeometry( 0.42, 1 ), i % 2 ? icing : white ), new THREE.Mesh( new THREE.CylinderGeometry( 0.05, 0.05, 0.9, 5 ).translate( 0, 0.6, 0 ), white ) );
				g.position.set( x, WATER.level + 0.1, z ); scene.add( g ); floats.push( g );

			}

		}

	}

	// Rubber ducks. They look at whoever flies past
	const ducks = [];
	const duck = ( x, z, size ) => {

		const g = new THREE.Group(), yellow = mat( { color: C.yellow } ), part = ( geo, m, px, py, pz ) => { const q = new THREE.Mesh( geo, m ); q.position.set( px, py, pz ); q.castShadow = true; g.add( q ); return q; };
		part( new THREE.IcosahedronGeometry( 1, 1 ), yellow, 0, 0.45, 0 ).scale.set( 0.95, 0.7, 1.25 );
		part( new THREE.ConeGeometry( 0.45, 0.9, 5 ).rotateX( - 0.9 ), yellow, 0, 0.95, - 1.15 );
		part( new THREE.IcosahedronGeometry( 0.62, 1 ), yellow, 0, 1.45, 0.65 );
		part( new THREE.ConeGeometry( 0.28, 0.6, 5 ).rotateX( Math.PI / 2 ), mat( { color: C.orange } ), 0, 1.38, 1.4 );
		for ( const e of [ - 1, 1 ] ) part( new THREE.BoxGeometry( 0.14, 0.2, 0.14 ), mat( { color: C.night } ), e * 0.3, 1.62, 1.14 );
		g.position.set( x, WATER.level, z ); g.scale.setScalar( size ); g.rotation.y = rnd() * 6.3;
		scene.add( g ); floats.push( g ); ducks.push( g );

	};

	for ( const { path } of track.def.water ) for ( const [ x, z, w ] of path ) if ( w > 30 ) for ( let i = 0; i < w / 14; i ++ ) {

		const a = rnd() * 6.3, d = rnd() * ( w / 2 - 5 ), px = x + Math.cos( a ) * d, pz = z + Math.sin( a ) * d;
		if ( track.inWater( px, pz ) > 3.5 && track.samples.every( ( p ) => Math.hypot( p.x - px, p.z - pz ) > p.h + 3 ) && ducks.every( ( q ) => Math.hypot( q.position.x - px, q.position.z - pz ) > 6 ) ) duck( px, pz, 1 + rnd() * 1.4 );

	}

	return ( t, cars ) => {

		floats.forEach( ( g, i ) => { g.position.y = WATER.level + 0.08 + Math.sin( t * 1.7 + i * 1.3 ) * 0.1; g.rotation.z = Math.sin( t * 1.3 + i ) * 0.07; } );
		for ( const g of ducks ) {

			let best = 45, to = null;
			for ( const { car } of cars ) { const d = Math.hypot( car.x - g.position.x, car.z - g.position.z ); if ( d < best ) { best = d; to = Math.atan2( car.x - g.position.x, car.z - g.position.z ); } }
			if ( to !== null ) { const e = to - g.rotation.y; g.rotation.y += Math.atan2( Math.sin( e ), Math.cos( e ) ) * 0.06; }

		}

	};

}
