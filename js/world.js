// Everything visible: track, candy landscape, car, sugar dust.
// All textures are painted in code as small pixel images.
import * as THREE from 'three';
import { buildLoops } from './loopsview.js';
import { offset, FAR, EDGE, ARCH, SQUEEZE, MEADOW, WATER, sugared } from './track.js';
import { DECK, rise } from './decks.js';
import { DashView } from './dash.js';
import { WILD } from './wild.js';
import { STUNT } from './stunt.js';
import { buildSpice } from './spice.js';
import { buildWater } from './water.js';
import { Mist } from './mist.js';
import { buildCity } from './cityview.js';
import { lampsOff } from './glow.js';
import { reserved } from './speedway.js';
import { buildSpeedway, roadPicture } from './speedwayview.js';

export const C = {
	sky: [ '#2fc4ff', '#5fd6ff', '#93e4ff', '#c8efff', '#ffe0f4', '#ffb8e4' ], fog: '#ffb8e4',
	ground: '#5df0b0', road: '#7a4bff', roadDark: '#6c3cf0', pink: '#ff3fa4', white: '#fff6fb',
	yellow: '#ffe135', orange: '#ff8a1f', red: '#ff2f4e', blue: '#1fa8ff', lime: '#a8f03a', night: '#35137a',
	groundDark: '#4be3a2', roadLight: '#8a5cff', bounce: '#ffb0e0', cloud: '#ffc4ea', rail: [ '#ff3fa4', '#fff6fb' ], post: [ '#ff3fa4', '#fff6fb' ],
	mark: '#3c1a9c', dust: [ '#ffffff', '#ffb0e0', '#ff7cc8', '#fff0a0' ],
	// Mountain: steep layers, then flat zones from bottom to top with their upper limits
	layers: [ '#ff86c4', '#fff0bd', '#8ff0cc', '#ff9f6b', '#c79bff' ], low: [ '#ffc36e', '#f7ae52' ], middle: [ '#6ff2bb', '#5fe6ad' ], high: [ '#fffafd', '#ffe6f4' ], zones: [ 0.2, 0.58 ],
};

// Sugar-free: same names, natural colours. For tracks with nature
const NATURE = { ...C,
	sky: [ '#3f7fc4', '#5b98d3', '#82b4e0', '#abcdea', '#c6d9e6', '#c9d9e4' ], fog: '#c9d9e4',
	ground: '#5f8244', road: '#56575d', roadDark: '#4c4d53', pink: '#b8402f', white: '#f1f2ee',
	yellow: '#e9b92f', orange: '#8d8f94', red: '#c8372d', blue: '#2f6fae', lime: '#4f8a3c', night: '#20242a',
	groundDark: '#557a3d', roadLight: '#616268', bounce: '#8f9a80', cloud: '#e3eaef', rail: [ '#b3b9bd', '#a3aaaf' ], post: [ '#e0662c', '#f1f2ee' ],
	mark: '#1b1b1f', dust: [ '#c9b9a0', '#a8957c', '#d8ccb8', '#8f8576' ],
	layers: [ '#9c7f72', '#a98b7c', '#8c7468', '#b0988a', '#83706a' ], low: [ '#5f8244', '#557a3d' ], middle: [ '#8b8a5c', '#a08d74' ], high: [ '#f6f9fb', '#dfe8ee' ], zones: [ 0.58, 0.76 ],
};

// Green hell: like NATURE, but lush, damp and a little gloomy
const FOREST = { ...NATURE,
	sky: [ '#6f93ab', '#86a6b8', '#9fb9c4', '#b7cacd', '#c6d4cc', '#bccdbb' ], fog: '#b3c7b2',
	ground: '#3f7a35', groundDark: '#366d2e', road: '#4b4c53', roadDark: '#43444b', roadLight: '#55565d', bounce: '#86a86f',
	layers: [ '#4d6b3a', '#5a5f45', '#466335', '#6a6650', '#3f5c33' ], low: [ '#3f7a35', '#366d2e' ], middle: [ '#4a8438', '#3d7031' ], high: [ '#568f3c', '#47803a' ], zones: [ 0.35, 0.7 ],
	dust: [ '#8a8f7a', '#6f7a5a', '#a39a80', '#5f6b4a' ], post: [ '#c8372d', '#f1f2ee' ],
};

// Candy desert: caramel sand under a hot evening sky
const DESERT = { ...C,
	sky: [ '#3f6fe0', '#6f9cf0', '#a8c8f5', '#ffe2b0', '#ffc07a', '#ff9a6a' ], fog: '#ffbd85',
	ground: '#f6c66f', road: '#b8703a', roadDark: '#a5602f', night: '#4a1f3a',
	groundDark: '#efb85c', roadLight: '#c98148', bounce: '#ffcf90', cloud: '#ffd9b8', rail: [ '#ff5a3c', '#fff3dc' ], post: [ '#ff5a3c', '#fff3dc' ],
	mark: '#6b3518', dust: [ '#f6c66f', '#e8a94f', '#fff0c8', '#d98f45' ],
};
// Candy winter: powdered sugar over everything
const SNOW = { ...C,
	sky: [ '#3aa0f0', '#63b8f6', '#94d2fa', '#c4e8fc', '#ffeaf6', '#ffd2ea' ], fog: '#e9e4fa',
	ground: '#f4f4ff', groundDark: '#e6e8fb', road: '#d3e3fb', roadDark: '#c4d7f5', roadLight: '#e6f0ff', bounce: '#d9d4ff', cloud: '#ffe0f2',
	rail: [ '#ff4a8d', '#ff8a1f' ], post: [ '#ff3fa4', '#1fa8ff' ], mark: '#8fb0de', dust: [ '#ffffff', '#eef3ff', '#dbe7ff', '#fff0fa' ],
	layers: [ '#c9d8f8', '#ffd3ea', '#bfe9f5', '#e0cffa', '#d5e2ff' ], low: [ '#f6f3ff', '#fbe9f6' ], middle: [ '#fbfbff', '#ecf1ff' ], high: [ '#ffffff', '#fff0f8' ], zones: [ 0.3, 0.65 ],
};
// Hot and savoury: paprika earth and hot tarmac in the evening sun
const SPICY = { ...C,
	sky: [ '#3c3f8f', '#8a4a92', '#d95f6e', '#f98f4c', '#ffc05e', '#ffd88a' ], fog: '#fbb566',
	ground: '#d3793a', groundDark: '#c46a30', road: '#47404a', roadDark: '#3d3741', roadLight: '#544c57', pink: '#e0261b', white: '#fbf1dc',
	yellow: '#ffc21f', orange: '#ff7a1f', red: '#d81e1e', blue: '#2f7d3a', lime: '#6fae35', night: '#2a1418',
	bounce: '#ffb070', cloud: '#ffb48a', rail: [ '#e0261b', '#ffc21f' ], post: [ '#e0261b', '#fbf1dc' ], mark: '#120c10', dust: [ '#f3ece6', '#d9cfc8', '#ffb070', '#c9beb8' ],
};
const palette = ( track ) => track.def.spice ? SPICY : track.def.snow ? SNOW : track.def.forest ? FOREST : track.def.nature ? NATURE : track.def.desert ? DESERT : C;

function rng( seed ) {

	return () => {

		seed = ( seed + 0x6D2B79F5 ) | 0;
		let t = Math.imul( seed ^ ( seed >>> 15 ), 1 | seed );
		t = ( t + Math.imul( t ^ ( t >>> 7 ), 61 | t ) ) ^ t;
		return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;

	};

}

export function pixels( w, h, paint ) {

	const c = document.createElement( 'canvas' );
	c.width = w; c.height = h;
	const g = c.getContext( '2d' );
	paint( ( col, x, y, a = 1, b = 1 ) => { g.fillStyle = col; g.fillRect( x, y, a, b ); }, g );
	const t = new THREE.CanvasTexture( c );
	t.magFilter = THREE.NearestFilter;
	t.minFilter = THREE.NearestMipmapLinearFilter;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.SRGBColorSpace;
	return t;

}

// The same for the ground, FINE times as fine in each direction because it lies right in front of the camera. px keeps
// the coarse grid, so lines and stripes stay where they are; speck leaves a frayed spot instead of a rectangle
const FINE = 2;
export function grain( w, h, paint ) {

	return pixels( w * FINE, h * FINE, ( dot, g ) => {

		const px = ( col, x, y, a = 1, b = 1 ) => dot( col, x * FINE, y * FINE, a * FINE, b * FINE );
		paint( px, ( col, x, y, a = 1, b = 1 ) => {

			const X = x * FINE, Y = y * FINE, A = a * FINE, B = b * FINE;
			for ( let i = 0; i < A; i ++ ) for ( let k = 0; k < B; k ++ ) if ( i && k && i < A - 1 && k < B - 1 || Math.random() < 0.65 ) dot( col, X + i, Y + k );
			for ( let i = 0; i < 2; i ++ ) dot( col, X + ( Math.random() * 3 - 1 ) * A | 0, Y + ( Math.random() * 3 - 1 ) * B | 0 );   // crumbs around it

		}, g );

	} );

}

const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );
// Glows by itself at night (night.js), k = brightness; no effect during the day
// Stays clean when it snows (snow.js), it has to be seen
const bare = (o) => { const m = mat(o); m.userData.bare = true; return m; };
const glow = ( k, o ) => { const m = mat( o ); m.userData.glow = k; return m; };

// Running arrows, in pictures per second: on ramps, corner boards and chicane blocks
export const RUN = { ramp: 1.4, board: 1.1 };

// Askew waves: crests bright, hollows dark, so that they can be seen coming
const shade = ( up ) => 0.74 + 0.34 * Math.min( 1, Math.max( 0, up / 1.5 ) );

// Ribbon across the full road width, inset = distance from the edge
export function ribbon( track, from, to, inset, lift, vLen ) {

	const n = track.askew?.length ? 8 : track.bowl ? 18 : 1, tinted = !! track.askew?.length;   // strips side by side: askew waves are no plane from edge to edge, a banked bend with an apron neither
	const S = track.samples.filter( ( p ) => p.s >= from && p.s <= to );
	if ( to >= track.length && to < FAR / 2 && ! track.open ) S.push( { ...track.samples[ 0 ], s: track.length } );
	const pos = [], uv = [], idx = [], col = [];
	S.forEach( ( p, i ) => {

		for ( let k = 0; k <= n; k ++ ) {

			const u = k / n, d = ( u * 2 - 1 ) * ( p.h - inset );
			const [ x, z ] = offset( p, d );
			pos.push( x, rise( p, d ) + lift, z );
			uv.push( u, ( p.s - from ) / vLen );
			if ( tinted ) { const v = shade( rise( p, d ) - p.b ); col.push( v, v, v ); }

		}

		if ( i && ! track.lakes.some( ( w ) => S[ i - 1 ].s > w.s0 - 0.01 && p.s < w.s1 + 0.01 ) ) for ( let k = 0; k < n; k ++ ) { const a = ( i - 1 ) * ( n + 1 ) + k, b = a + n + 1; idx.push( a, a + 1, b, a + 1, b + 1, b ); }

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
	if ( tinted ) g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	g.setIndex( idx );
	g.computeVertexNormals();
	return g;

}

// The bumps of knobs.js: the picture and the brightness of the road go on across them (the user's wish)
function bumps( track, list, from, vLen ) {

	const pos = [], uv = [], col = [], idx = [], rings = 9, n = 20;
	for ( const k of list ) {

		const first = pos.length / 3, { b } = track.samples[ track.indexAt( k.s ) ];
		for ( let r = 0; r <= rings; r ++ ) for ( let i = 0; i < n; i ++ ) {

			const a = ( i + r % 2 / 2 ) / n * Math.PI * 2, d = k.wide * r / rings, p = track.at( k.s + Math.cos( a ) * d ), side = k.side + Math.sin( a ) * d, [ x, z ] = offset( p, side ), y = rise( p, side );
			pos.push( x, y + ( r < rings ? track.knobs.at( x, z, k.s ) + 0.01 : - 0.03 ), z );
			uv.push( ( side / track.halfAt( k.s ) + 1 ) / 2, ( k.s + Math.cos( a ) * d - from ) / vLen );
			const v = track.askew?.length ? shade( y - b ) : 1; col.push( v, v, v );
			if ( r ) { const o = first + r * n, q = o - n, j = ( i + 1 ) % n, e = r % 2; idx.push( q + i, q + j, o + ( e ? i : j ), o + i, q + ( e ? j : i ), o + j ); }

		}

	}
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	g.setIndex( idx );
	g.computeVertexNormals();
	return g;

}

// Next sample in the same section; circuits close, branches end
function follower( track, i ) {

	const [ a, b ] = track.sections.find( ( [ , e ] ) => i < e );
	return track.samples[ i + 1 < b ? i + 1 : a || track.open ? - 1 : 0 ];

}

// Edges for tracks with forks: kerbs in corners, a white line elsewhere, nothing in the mouths
function edges( track ) {

	const pos = [], col = [], tones = Object.fromEntries( Object.entries( { red: '#d23a2e', white: '#eeeeea', pink: C.pink, dirt: '#6b5234', yellow: '#ffc21f' } ).map( ( [ k, v ] ) => [ k, new THREE.Color( v ) ] ) );
	track.samples.forEach( ( p, i ) => {

		const q = follower( track, i );
		if ( ! q ) return;
		for ( const side of [ - 1, 1 ] ) {

			if ( ! track.edged( p, side ) || ! track.edged( q, side ) ) continue;
			const sweet = sugared( track.def ), kerb = sweet || Math.abs( p.k ) > EDGE.bend, tone = sweet ? Math.floor( p.s ) % 2 ? tones.pink : tones.white : track.looseAt( p.s ) ? tones.dirt : kerb && Math.floor( p.s / 2 ) % 2 ? tones.red : track.def.airfield && ! kerb ? tones.yellow : tones.white;
			const [ m, n ] = sweet ? [ 0, p.h / 8 ] : kerb ? [ 0, EDGE.kerb ] : track.def.airfield ? [ 0, EDGE.line[ 1 ] ] : EDGE.line, put = ( r, d ) => { const [ x, z ] = offset( r, side * ( r.h - d ) ); return [ x, r.y + 0.035, z ]; };
			const a = put( p, m ), b = put( p, n ), c = put( q, m ), d = put( q, n );
			for ( const v of side > 0 ? [ a, c, b, b, c, d ] : [ a, b, c, b, d, c ] ) { pos.push( ...v ); col.push( tone.r, tone.g, tone.b ); }

		}

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	g.computeVertexNormals();
	const m = new THREE.Mesh( g, mat( { vertexColors: true, side: THREE.DoubleSide } ) );
	m.receiveShadow = true;
	return m;

}

// Candy cane rail with cap, inside and outside. It stands a little back from the edge of the road: the ball of
// the physics stops there, but the wheels are wider
const BACK = 0.3;
function wall( track, side ) {

	const pos = [], col = [], [ a, b ] = palette( track ).rail.map( ( c ) => new THREE.Color( c ) );
	const S = track.samples;
	const ring = ( p, top = rise( p, side * p.h ) ) => [ [ p.h, - 0.02 ], [ p.h + BACK, - 0.02 ], [ p.h + BACK, 0.55 ], [ p.h + 0.6, 0.55 ], [ p.h + 0.6, track.def.banks ? - 0.1 : p.b - top - 0.4 ] ].map( ( [ d, y ] ) => {

		const [ x, z ] = offset( p, d * side );
		return [ x, top + y, z ];

	} );
	S.forEach( ( p, i ) => {

		if ( ! track.hasWall( p, side ) || ( track.open && i === S.length - 1 ) ) return;
		const next = follower( track, i );
		if ( ! next || ( p.gap && ! track.hasWall( next, side ) ) || track.lakeAt( ( p.s + next.s ) / 2, side * p.h ) ) return;
		const r = ring( p ), q = ring( next );
		const c = Math.floor( p.s / 2 ) % 2 ? a : b;
		for ( let k = 0; k < 4; k ++ ) {

			const quad = [ r[ k ], q[ k ], r[ k + 1 ], r[ k + 1 ], q[ k ], q[ k + 1 ] ];
			for ( const v of quad ) { pos.push( ...v ); col.push( c.r, c.g, c.b ); }

		}

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	g.computeVertexNormals();
	return new THREE.Mesh( g, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

}

// Safety net on poles, for the piste: hangs as far back as the rails
function net( track, side, add ) {

	const S = track.samples, pos = [], uv = [], idx = [], poles = [], TALL = 1.7;
	S.forEach( ( p, i ) => {

		const [ x, z ] = offset( p, side * ( p.h + BACK ) );
		pos.push( x, p.y - 0.1, z, x, p.y + TALL, z );
		uv.push( p.s / 1.7, 0, p.s / 1.7, 1 );
		if ( ! track.hasWall( p, side ) || ! S[ i + 1 ] ) return;
		const a = i * 2;
		idx.push( a, a + 2, a + 1, a + 1, a + 2, a + 3 );
		if ( i % 6 === 0 ) poles.push( [ ...offset( p, side * ( p.h + BACK + 0.1 ) ), p.y ] );

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
	g.setIndex( idx );
	g.computeVertexNormals();
	const [ a, b ] = palette( track ).rail, mesh = pixels( 8, 8, ( px ) => { px( a, 0, 0, 8, 1 ); px( a, 0, 7, 8, 1 ); for ( let i = 0; i < 8; i ++ ) { px( b, i, i ); px( b, 7 - i, i ); } } );
	add( g, mat( { map: mesh, side: THREE.DoubleSide, alphaTest: 0.5, flatShading: false } ) );
	const m = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.08, 0.08, 2.1, 5 ), mat( { color: a } ), poles.length ), o = new THREE.Object3D();
	poles.forEach( ( [ x, z, y ], i ) => { o.position.set( x, y + 0.9, z ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); } );
	m.castShadow = true; m.frustumCulled = false;
	return m;

}

// Vertical sides of the road, so that hills and ramps do not look hollow
function skirt( track, side, color = palette( track ).roadDark ) {

	const pos = [], idx = [], S = track.samples;
	S.forEach( ( p, i ) => {

		const [ x, z ] = offset( p, side * p.h );
		pos.push( x, rise( p, side * p.h ), z, x, p.b - 0.8, z );
		if ( i && S[ i - 1 ].sec === p.sec && ! track.lakeAt( ( S[ i - 1 ].s + p.s ) / 2, 0 ) ) { const a = i * 2 - 2; idx.push( a, a + 1, a + 2, a + 1, a + 3, a + 2 ); }

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setIndex( idx );
	return new THREE.Mesh( g, mat( { color, side: THREE.DoubleSide } ) );

}

// Slopes of sand beside a road that lies higher than the desert (tracks with banks)
const BANK = 1.7;   // m to the side per m of height
function banks( track, side ) {

	const pos = [], col = [], idx = [], S = track.samples, light = new THREE.Color( DESERT.ground ), dark = new THREE.Color( '#dc9a4c' );
	S.forEach( ( p, i ) => {

		const top = rise( p, side * p.h ) - 0.05, foot = - 0.4, out = ( top - foot ) * BANK * ( 1 + 0.18 * Math.sin( p.s * 0.23 + side ) );
		// On the inside of a bend no further than its centre
		const most = p.k && Math.sign( p.k ) === side ? Math.max( 0.3, 1 / Math.abs( p.k ) - p.h - 1.2 ) : 99, steps = [ [ 0, top ], [ 0.4, foot + ( top - foot ) * 0.7 ], [ 1, foot ] ];
		steps.forEach( ( [ u, y ], k ) => { const [ x, z ] = offset( p, side * ( p.h + 0.55 + Math.min( most, out ) * u ) ), c = k ? k > 1 ? light : light.clone().lerp( dark, 0.25 ) : dark; pos.push( x, y, z ); col.push( c.r, c.g, c.b ); } );
		const a = i * 3, b = ( i + 1 ) % S.length * 3;
		for ( const k of [ 0, 1 ] ) idx.push( a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k );

	} );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	g.setIndex( idx );
	return new THREE.Mesh( g, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

}

// Ice mountain: grid over track.terrain, one colour per triangle. Steep faces show
// layers of ice, flat ones waffle at the bottom, then mint ice, cream on top (or rock, meadow, snow).
// Yields how far it is, 0 to 1
function* buildMountain( track, rnd, box ) {

	const cell = 2.5, pad = track.def.mountain.follow ? track.def.mountain.follow[ 1 ] + 15 : 100, material = mat( { vertexColors: true } );
	const x0 = box.minX - pad, z0 = box.minZ - pad, nx = Math.ceil( ( box.maxX - box.minX + pad * 2 ) / cell ), nz = Math.ceil( ( box.maxZ - box.minZ + pad * 2 ) / cell );
	const H = new Float32Array( ( nx + 1 ) * ( nz + 1 ) );
	// On long mountains, do not even compute the distant valley
	const follow = track.def.mountain.follow, course = track.samples.filter( ( p, i ) => i % 10 === 0 ), BLOCK = 16, far = new Map();
	const valley = ( i, j ) => {

		const key = ( i / BLOCK | 0 ) * 1e4 + ( j / BLOCK | 0 );
		if ( ! far.has( key ) ) {

			const x = x0 + ( ( i / BLOCK | 0 ) + 0.5 ) * BLOCK * cell, z = z0 + ( ( j / BLOCK | 0 ) + 0.5 ) * BLOCK * cell, r = follow[ 1 ] + BLOCK * cell + 30;
			far.set( key, course.every( ( p ) => ( p.x - x ) ** 2 + ( p.z - z ) ** 2 > r * r ) );

		}

		return far.get( key );

	};

	for ( let j = 0; j <= nz; j ++ ) for ( let i = 0; i <= nx; i ++ ) {

		if ( ! i ) yield j / nz * 0.85;
		if ( follow && valley( i, j ) ) { H[ j * ( nx + 1 ) + i ] = - 0.3; continue; }
		const [ y, d ] = track.terrain( x0 + i * cell, z0 + j * cell );
		H[ j * ( nx + 1 ) + i ] = y - ( d < 0.6 ? 0.3 : 0 );   // slightly lower under the road

	}

	const hex = ( l ) => l.map( ( c ) => new THREE.Color( c ) );
	// If the mountain follows the track, use tiles: only what is in view gets drawn
	const tile = follow ? 32 : Math.max( nx, nz ), all = new THREE.Group();
	const C = palette( track ), layers = hex( C.layers ), low = hex( C.low ), middle = hex( C.middle ), high = hex( C.high );
	const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
	const P = ( i, j ) => [ x0 + i * cell, H[ j * ( nx + 1 ) + i ], z0 + j * cell ];
	for ( let tj = 0; tj < nz; tj += tile ) for ( let ti = 0; ti < nx; ti += tile ) {

		const jEnd = Math.min( nz, tj + tile ), iEnd = Math.min( nx, ti + tile ), n = ( jEnd - tj ) * ( iEnd - ti ) * 6;
		let pos = new Float32Array( n * 3 ), col = new Float32Array( n * 3 ), o = 0;
		for ( let j = tj; j < jEnd; j ++ ) for ( let i = ti; i < iEnd; i ++ ) {

			if ( i === ti ) yield 0.85 + 0.15 * ( tj * nx + ( jEnd - tj ) * ti + ( j - tj ) * ( iEnd - ti ) ) / nx / nz;
			const a = P( i, j ), b = P( i + 1, j ), c = P( i, j + 1 ), d = P( i + 1, j + 1 );
			for ( const tri of [ [ a, c, b ], [ b, c, d ] ] ) {

				if ( follow && tri.every( ( v ) => v[ 1 ] < - 0.295 ) ) continue;   // flat valley: the ground is already there
				A.fromArray( tri[ 1 ] ).sub( N.fromArray( tri[ 0 ] ) );
				B.fromArray( tri[ 2 ] ).sub( N );
				N.crossVectors( A, B ).normalize();
				const y = ( tri[ 0 ][ 1 ] + tri[ 1 ][ 1 ] + tri[ 2 ][ 1 ] ) / 3, wob = Math.sin( i * 0.21 ) * 2 + Math.sin( j * 0.17 + i * 0.05 ) * 2;
				const flat = ( y + wob + rnd() * 7 ) / track.def.mountain.height;
				const pal = N.y < 0.8 ? null : flat < C.zones[ 0 ] ? low : flat < C.zones[ 1 ] ? middle : high;
				const k = pal ? pal[ pal === low && ! track.def.nature ? ( i >> 1 ) + ( j >> 1 ) & 1 : + ( rnd() < 0.25 ) ] : layers[ Math.floor( ( y + wob + 40 ) / 4.5 ) % 5 ];
				for ( const v of tri ) { pos.set( v, o ); col[ o ] = k.r; col[ o + 1 ] = k.g; col[ o + 2 ] = k.b; o += 3; }

			}

		}

		if ( ! o ) continue;
		if ( o < pos.length ) { pos = pos.slice( 0, o ); col = col.slice( 0, o ); }
		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) );
		g.setAttribute( 'color', new THREE.BufferAttribute( col, 3 ) );
		g.computeVertexNormals();
		const m = new THREE.Mesh( g, material );
		m.castShadow = m.receiveShadow = true;
		all.add( m );

	}

	return all;

}

// Collects coloured quads and walls in horizontal cake layers, from the floor upwards
const FLOOR = - 0.35;
function cakeMaker( colors ) {

	const LAYER = 1.15, tones = colors.map( ( c ) => new THREE.Color( c ) ), pos = [], col = [];
	const quad = ( a, b, c, d, tone ) => { for ( const v of [ a, b, c, c, b, d ] ) { pos.push( ...v ); col.push( tone.r, tone.g, tone.b ); } };
	// Wall between two points, in horizontal layers
	const cake = ( [ ax, az ], ay, [ bx, bz ], by ) => {

		for ( let j = 0, y = FLOOR; y < Math.max( ay, by ); j ++, y += LAYER ) {

			const lo = ( h ) => Math.min( h, y ), hi = ( h ) => Math.min( h, y + LAYER );
			quad( [ ax, lo( ay ), az ], [ bx, lo( by ), bz ], [ ax, hi( ay ), az ], [ bx, hi( by ), bz ], tones[ j % 4 ] );

		}

	};

	const finish = ( add ) => {

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
		g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
		g.computeVertexNormals();
		add( g, mat( { vertexColors: true, side: THREE.DoubleSide } ) );

	};

	return { quad, cake, tones, finish };

}

// Elevated road: embankment of cake layers, with the bridges on candy canes in between
function buildBridges( track, add ) {

	const THICK = 0.75;
	const { quad, cake, tones, finish } = cakeMaker( [ '#e39a4e', C.white, '#ffc36e', C.pink ] );
	const S = track.samples, over = ( s ) => track.bridges.some( ( b ) => s > b.s0 && s < b.s1 ), rim = ( p, side ) => offset( p, side * ( p.h + 0.55 ) );
	S.forEach( ( p, i ) => {

		const q = S[ ( i + 1 ) % S.length ], onBridge = over( p.s ) && over( q.s );
		if ( ! onBridge ) {

			// The rail covers ramps and crests, the embankment reaches up to base height
			if ( p.b > 0.05 || q.b > 0.05 ) for ( const side of [ - 1, 1 ] ) cake( rim( p, side ), p.b - 0.05, rim( q, side ), q.b - 0.05 );
			if ( over( p.s ) !== over( q.s ) ) cake( rim( p, - 1 ), p.b - 0.05, rim( p, 1 ), p.b - 0.05 );   // end face
			return;

		}

		const [ a, b, c, d ] = [ rim( p, - 1 ), rim( q, - 1 ), rim( p, 1 ), rim( q, 1 ) ], y = p.y - THICK, z = q.y - THICK;
		quad( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], z, b[ 1 ] ], [ c[ 0 ], y, c[ 1 ] ], [ d[ 0 ], z, d[ 1 ] ], tones[ 0 ] );
		for ( const [ m, n ] of [ [ a, b ], [ c, d ] ] ) quad( [ m[ 0 ], y, m[ 1 ] ], [ n[ 0 ], z, n[ 1 ] ], [ m[ 0 ], p.y, m[ 1 ] ], [ n[ 0 ], q.y, n[ 1 ] ], tones[ 3 ] );

	} );

	finish( add );

	// Pillars wherever there is no road below
	const cane = pixels( 8, 8, ( px ) => { px( C.white, 0, 0, 8, 8 ); for ( let i = 0; i < 8; i ++ ) for ( let k = 0; k < 4; k ++ ) px( C.red, ( i + k ) % 8, i ); } );
	cane.repeat.set( 2, 4 );
	for ( const { s0, s1 } of track.bridges ) for ( let s = s0 + 3; s < s1; s += ( s1 - s0 - 6 ) / 6 ) for ( const side of [ - 1, 1 ] ) {

		const p = track.at( s ), [ x, z ] = offset( p, side * ( track.halfAt( s ) - 0.4 ) );
		if ( S.some( ( q ) => Math.abs( q.s - ( s0 + s1 ) / 2 ) > s1 - s0 && Math.hypot( q.x - x, q.z - z ) < q.h + 1.6 ) ) continue;
		const h = p.y - THICK - FLOOR;
		add( new THREE.CylinderGeometry( 0.55, 0.55, h, 8 ), mat( { map: cane } ) ).position.set( x, FLOOR + h / 2, z );
		add( new THREE.CylinderGeometry( 0.95, 0.95, 0.4, 8 ), mat( { color: C.yellow } ) ).position.set( x, FLOOR + h - 0.2, z );

	}

}

// Decks: a ribbon of sherbet with a slab below, held up by nothing but cotton candy. Their low ends stand on the ground
function buildDecks( track, add, rnd, C ) {

	const S = track.samples, { quad, cake, finish } = cakeMaker( [ C.pink, C.white, '#1fe0ff', C.yellow ] ), pink = new THREE.Color( '#ff8fd0' ), white = new THREE.Color( C.white );
	// Big squares get a plain surface, the centre line would zigzag there
	const plain = grain( 64, 32, ( px, speck ) => { px( C.road, 0, 0, 64, 32 ); for ( let i = 0; i < 46; i ++ ) speck( i % 2 ? C.roadDark : C.roadLight, rnd() * 62 | 0, rnd() * 30 | 0, 1, 2 ); } );
	let from = null;
	for ( let i = 0; i < track.decks[ 0 ].i0; i ++ ) {

		const wide = S[ i ].h > track.half * 1.5;
		if ( wide && from === null ) from = S[ i ].s;
		if ( ! wide && from !== null ) { add( ribbon( track, from, S[ i ].s, 1.2, 0.02, 12 ), mat( { map: plain, flatShading: false } ), false ); from = null; }

	}

	const puffs = [];
	for ( const D of track.decks ) {

		const cloudy = D.def.rails === 0, [ a, b ] = cloudy ? [ '#fff6fb', '#ffd9ee' ] : [ '#c9a0ff', '#b98af5' ];
		const top = grain( 32, 32, ( px, speck ) => { px( a, 0, 0, 32, 32 ); for ( let i = 0; i < 34; i ++ ) speck( b, rnd() * 30 | 0, rnd() * 30 | 0, 3, 2 ); for ( let y = 0; y < 32; y += 8 ) for ( const x of [ 0, 30 ] ) { px( C.white, x, y, 2, 4 ); px( C.red, x, y + 4, 2, 4 ); } } );
		add( ribbon( track, D.base, D.base + D.len, 0, 0.045, D.len / Math.round( D.len / 6 ) ), mat( { map: top, flatShading: false } ), false );
		for ( let i = D.i0; i < D.i1; i ++ ) {

			const p = S[ i ], q = S[ i + 1 ], l = offset( p, - p.h ), r = offset( p, p.h ), low = p.y < DECK.solid;
			const lift = ( e, side, d = 0 ) => rise( e, side * e.h ) - d;
			if ( i === D.i0 || i === D.i1 - 1 ) { const y = ( side ) => low ? FLOOR : lift( p, side, DECK.thick ); quad( [ l[ 0 ], y( - 1 ), l[ 1 ] ], [ r[ 0 ], y( 1 ), r[ 1 ] ], [ l[ 0 ], lift( p, - 1 ), l[ 1 ] ], [ r[ 0 ], lift( p, 1 ), r[ 1 ] ], pink ); }
			if ( i === D.i1 - 1 ) break;
			const m = offset( q, - q.h ), n = offset( q, q.h );
			if ( low ) { cake( l, p.y, m, q.y ); cake( r, p.y, n, q.y ); if ( q.y >= DECK.solid ) cake( m, q.y, n, q.y ); continue; }
			const T = DECK.thick;
			quad( [ l[ 0 ], lift( p, - 1, T ), l[ 1 ] ], [ m[ 0 ], lift( q, - 1, T ), m[ 1 ] ], [ r[ 0 ], lift( p, 1, T ), r[ 1 ] ], [ n[ 0 ], lift( q, 1, T ), n[ 1 ] ], white );
			for ( const [ v, w, e ] of [ [ l, m, - 1 ], [ r, n, 1 ] ] ) quad( [ v[ 0 ], lift( p, e, T ), v[ 1 ] ], [ w[ 0 ], lift( q, e, T ), w[ 1 ] ], [ v[ 0 ], lift( p, e ), v[ 1 ] ], [ w[ 0 ], lift( q, e ), w[ 1 ] ], pink );

		}

		// Nothing hangs down so far that a car below could seem to touch it
		for ( let u = 1; u < D.len; u += cloudy ? 3.2 : 9 ) {

			const p = track.at( D.base + u ), h = track.halfAt( p.s );
			for ( const side of [ - 1, 1 ] ) {

				const size = ( cloudy ? 1.3 : 0.7 ) + rnd() * 0.7, d = side * ( h + ( cloudy ? 1.3 : 0.1 ) ), [ x, z ] = offset( p, d ), y = rise( p, d );
				if ( y > DECK.solid + 1 ) puffs.push( [ x, y - ( cloudy ? 0.1 : 0.7 ), z, size, cloudy && rnd() < 0.4 ] );

			}

		}

	}

	finish( add );
	const m = new THREE.InstancedMesh( new THREE.IcosahedronGeometry( 1, 1 ), mat( {} ), puffs.length ), o = new THREE.Object3D();
	puffs.forEach( ( [ x, y, z, r, tint ], i ) => { o.position.set( x, y, z ); o.scale.set( r, r * 0.7, r ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); m.setColorAt( i, new THREE.Color( tint ? C.cloud : '#ffffff' ) ); } );
	m.castShadow = true; m.frustumCulled = false;
	return m;

}

// Car park: slabs under the spiral and the run-up, pillars, a core with a sign on top.
// Before it and behind the jump the road lies on an embankment.
function buildGarage( track, add ) {

	const { s0, s1, x, z, r } = track.garage, S = track.samples, THICK = 0.7;
	const { quad, cake, tones, finish } = cakeMaker( [ '#d98f45', '#fff3dc', '#8a4b2a', '#ffc36e' ] );
	const slab = new THREE.Color( '#cfc4dc' ), edge = new THREE.Color( DESERT.yellow );
	const rim = ( p, side ) => offset( p, side * ( p.h + 0.55 ) ), inside = ( s ) => s >= s0 && s <= s1;
	S.forEach( ( p, i ) => {

		const q = S[ ( i + 1 ) % S.length ], [ a, b, c, d ] = [ rim( p, - 1 ), rim( q, - 1 ), rim( p, 1 ), rim( q, 1 ) ];
		if ( inside( p.s ) && inside( q.s ) ) {

			const y = p.b - THICK, v = q.b - THICK;
			quad( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], v, b[ 1 ] ], [ c[ 0 ], y, c[ 1 ] ], [ d[ 0 ], v, d[ 1 ] ], slab );
			for ( const [ m, n ] of [ [ a, b ], [ c, d ] ] ) quad( [ m[ 0 ], y, m[ 1 ] ], [ n[ 0 ], v, n[ 1 ] ], [ m[ 0 ], p.b, m[ 1 ] ], [ n[ 0 ], q.b, n[ 1 ] ], edge );
			return;

		}

		if ( inside( p.s ) !== inside( q.s ) ) {   // end faces; at the jump also the back of the ramp

			const e = inside( p.s ) ? q : p, l = rim( e, - 1 ), m = rim( e, 1 );
			cake( l, e.b - 0.05, m, e.b - 0.05 );
			if ( p.y - q.y > 0.5 ) quad( [ a[ 0 ], q.y - 0.8, a[ 1 ] ], [ c[ 0 ], q.y - 0.8, c[ 1 ] ], [ a[ 0 ], p.y, a[ 1 ] ], [ c[ 0 ], p.y, c[ 1 ] ], tones[ 2 ] );
			return;

		}

		if ( p.b > 0.05 || q.b > 0.05 ) { cake( a, p.b - 0.05, b, q.b - 0.05 ); cake( c, p.b - 0.05, d, q.b - 0.05 ); }

	} );
	finish( add );

	// Pillars around the spiral and under the run-up, never on a road below
	const pillar = ( px, pz, top ) => {

		if ( S.some( ( q ) => q.y < top - 3 && Math.hypot( q.x - px, q.z - pz ) < q.h + 1.05 ) ) return;
		add( new THREE.CylinderGeometry( 0.42, 0.42, top - FLOOR, 8 ), mat( { color: '#fff3dc' } ) ).position.set( px, ( top + FLOOR ) / 2, pz );
		add( new THREE.CylinderGeometry( 0.7, 0.7, 0.5, 8 ), mat( { color: DESERT.pink } ) ).position.set( px, top, pz );

	};

	const roof = Math.max( ...S.map( ( p ) => p.b ) ), R = r + track.half + 1.25;
	for (let i = 0; i < 16; i ++) {

		// Where the way out crosses the ring, they carry the road instead of sticking through it
		const a = (i + 0.5) / 16 * Math.PI * 2, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R, far = (q) => Math.hypot(q.x - px, q.z - pz);
		const over = S.filter((q) => q.y > roof - 4 && far(q) < q.h + 1.05).sort((m, n) => far(m) - far(n))[0];
		pillar(px, pz, over ? over.b - THICK : roof + 1);

	}
	for ( let s = s1 - 2; s > s0; s -= 13 ) {

		const p = track.at( s );
		if ( Math.hypot( p.x - x, p.z - z ) < R + 2 ) break;
		for ( const side of [ - 1, 1 ] ) pillar( ...offset( p, side * ( track.halfAt( s ) - 0.6 ) ), p.b - THICK );

	}

	// Core: chocolate tower, a parking sign on all four sides
	const core = r - track.half - 1.3, tall = roof + 9;
	const brick = pixels( 16, 16, ( px ) => { px( '#8a4b2a', 0, 0, 16, 16 ); for ( let y = 0; y < 16; y += 4 ) { px( '#6e391f', 0, y, 16, 1 ); px( '#6e391f', y % 8 ? 4 : 12, y, 1, 4 ); } } );
	brick.repeat.set( 8, 6 );
	add( new THREE.CylinderGeometry( core, core, tall, 16 ), mat( { map: brick } ) ).position.set( x, tall / 2 + FLOOR, z );
	add( new THREE.CylinderGeometry( core + 0.6, core + 0.6, 1.2, 16 ), mat( { color: '#fff3dc' } ) ).position.set( x, tall, z );
	const sign = pixels( 16, 16, ( px ) => {

		px( DESERT.white, 0, 0, 16, 16 ); px( DESERT.blue, 1, 1, 14, 14 );
		px( DESERT.white, 5, 3, 2, 10 ); px( DESERT.white, 7, 3, 3, 2 ); px( DESERT.white, 7, 7, 3, 2 ); px( DESERT.white, 10, 4, 2, 4 );

	} );
	add( new THREE.BoxGeometry( 7, 7, 7 ), mat( { map: sign } ) ).position.set( x, tall + 4.1, z );

	// Low wall between the pillars, seen from the desert: this is where wild.js stops a car
	if ( ! track.wild ) return;
	const wall = ( [ ax, az ], [ bx, bz ] ) => {

		if ( S.some( ( q ) => q.y < 4 && Math.hypot( q.x - ( ax + bx ) / 2, q.z - ( az + bz ) / 2 ) < q.h + 1.2 ) ) return;
		const m = add( new THREE.BoxGeometry( 0.5, 1.7, Math.hypot( bx - ax, bz - az ) + 0.1 ), mat( { color: '#8a4b2a' } ) ), cap = add( new THREE.BoxGeometry( 0.7, 0.2, Math.hypot( bx - ax, bz - az ) + 0.1 ), mat( { color: '#fff3dc' } ) );
		for ( const [ o, y ] of [ [ m, 0.55 ], [ cap, 1.45 ] ] ) { o.position.set( ( ax + bx ) / 2, y, ( az + bz ) / 2 ); o.rotation.y = Math.atan2( bx - ax, bz - az ); }

	};
	const W = track.wild.block, round = ( i ) => [ W.x + Math.cos( i / 40 * Math.PI * 2 ) * W.r, W.z + Math.sin( i / 40 * Math.PI * 2 ) * W.r ];
	for ( let i = 0; i < 40; i ++ ) wall( round( i ), round( i + 1 ) );
	for ( let s = s1; s > s0; s -= 6 ) {

		const p = track.at( s ), q = track.at( s - 6 );
		if ( Math.hypot( p.x - W.x, p.z - W.z ) < W.r - 1 ) break;
		for ( const side of [ - 1, 1 ] ) wall( offset( p, side * ( track.halfAt( s ) + 0.35 ) ), offset( q, side * ( track.halfAt( s - 6 ) + 0.35 ) ) );

	}

}

// Candy desert: dunes, chocolate pyramids, cacti with sugar blossoms, rock candy
function* buildDesert( scatter ) {

	const sand = [ '#f2bb5e', '#e9ab4c', '#f8d083', '#e39a4e' ], bloom = [ C.pink, C.yellow, C.white, C.red ];
	const tinted = ( geo ) => ( { geo, material: mat( {} ), tint: true } ), plain = ( geo, color ) => ( { geo, material: mat( { color } ) } );
	const step = ( w, h, y ) => new THREE.BoxGeometry( w, h, w ).translate( 0, y, 0 );
	yield* scatter( 9, 12, 90, [ plain( step( 20, 4, 2 ), '#6e391f' ), plain( step( 15, 4, 6 ), '#8a4b2a' ), plain( step( 10, 4, 10 ), '#a8623a' ), plain( step( 5, 4, 14 ), '#fff3dc' ) ], sand, [ 0.7, 1.6 ] );
	yield* scatter( 26, 11, 120, [ tinted( new THREE.IcosahedronGeometry( 11, 2 ).scale( 1.2, 0.42, 0.8 ) ) ], sand, [ 0.7, 2.2 ] );
	yield* scatter( 60, 4, 40, [ tinted( new THREE.IcosahedronGeometry( 4, 1 ).scale( 1.1, 0.3, 0.8 ) ) ], sand, [ 0.5, 1.3 ] );
	const bar = ( r, h, px, y ) => new THREE.CylinderGeometry( r, r, h, 7 ).translate( px, y, 0 ), elbow = ( px, y ) => new THREE.CylinderGeometry( 0.36, 0.36, 1.5, 7 ).rotateZ( Math.PI / 2 ).translate( px, y, 0 );
	const green = [ '#2fbf71', '#38d17e', '#23a862', '#7fdc4a' ], ball = ( r, px, y ) => new THREE.IcosahedronGeometry( r, 1 ).translate( px, y, 0 );
	yield* scatter( 75, 1.8, 30, [ tinted( bar( 0.6, 5.4, 0, 2.5 ) ), tinted( elbow( - 0.9, 2.2 ) ), tinted( bar( 0.36, 1.9, - 1.6, 3 ) ), tinted( elbow( 0.9, 3 ) ), tinted( bar( 0.36, 1.5, 1.6, 3.6 ) ), plain( ball( 0.62, 0, 5.3 ), C.pink ), plain( ball( 0.42, - 1.6, 4.1 ), C.yellow ), plain( ball( 0.42, 1.6, 4.5 ), C.white ) ], green, [ 0.7, 1.4 ], 0.06 );
	yield* scatter( 80, 1, 25, [ tinted( new THREE.IcosahedronGeometry( 0.9, 1 ).translate( 0, 0.6, 0 ) ), plain( ball( 0.35, 0, 1.55 ), C.pink ) ], green, [ 0.5, 1.2 ] );
	yield* scatter( 90, 1.2, 25, [ tinted( new THREE.IcosahedronGeometry( 1.1, 0 ).translate( 0, 0.4, 0 ) ) ], [ '#c26a3a', '#a8562f', '#e08a52', ...bloom ], [ 0.4, 1.4 ], 0.5 );

}

// Palms around the water, with cherries for coconuts
function oasis( track, scene, rnd ) {

	const trunks = [], leaves = [], nuts = [], o = new THREE.Object3D(), up = new THREE.Vector3( 0, 1, 0 );
	for ( const { path, palms = 0 } of track.def.water || [] ) for ( let n = 0, tries = 0; n < palms && tries < 2000; tries ++ ) {

		const [ x0, z0, w ] = path[ rnd() * path.length | 0 ], a = rnd() * 6.3, d = w / 2 + 2 + rnd() * 9, x = x0 + Math.cos( a ) * d, z = z0 + Math.sin( a ) * d, wet = track.inWater( x, z );
		if ( wet > - 1.5 || wet < - 12 || track.samples.some( ( p ) => Math.hypot( p.x - x, p.z - z ) < p.h + 3.2 ) || trunks.some( ( t ) => t.n === 0 && Math.hypot( t.x - x, t.z - z ) < 3.4 ) ) continue;
		n ++;
		// Trunk of five pieces that leans further and further, a crown of drooping leaves
		const lean = 0.1 + rnd() * 0.22, dir = rnd() * 6.3, tall = 1 + rnd() * 0.55;
		let px = x, py = - 0.5, pz = z;
		for ( let i = 0; i < 5; i ++ ) {

			const t = lean * i * 0.5, l = 1.35 * tall, way = new THREE.Vector3( Math.cos( dir ) * Math.sin( t ), Math.cos( t ), Math.sin( dir ) * Math.sin( t ) );
			trunks.push( { n: i, x: px + way.x * l / 2, y: py + way.y * l / 2, z: pz + way.z * l / 2, q: new THREE.Quaternion().setFromUnitVectors( up, way ), r: 1 - i * 0.11, l } );
			px += way.x * l; py += way.y * l; pz += way.z * l;

		}

		for ( let i = 0; i < 8; i ++ ) leaves.push( { x: px, y: py, z: pz, a: i / 8 * 6.283 + rnd() * 0.3, r: tall * ( 0.85 + rnd() * 0.3 ), t: rnd() * 3 | 0 } );
		for ( let i = 0; i < 3; i ++ ) nuts.push( { x: px + Math.cos( i * 2.1 + a ) * 0.35, y: py - 0.35, z: pz + Math.sin( i * 2.1 + a ) * 0.35 } );

	}

	if ( ! trunks.length ) return;
	const many = ( geo, list, tone, place ) => { const m = new THREE.InstancedMesh( geo, mat( { side: THREE.DoubleSide } ), list.length ); list.forEach( ( e, i ) => { o.scale.setScalar( 1 ); o.rotation.set( 0, 0, 0 ); place( e ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); m.setColorAt( i, new THREE.Color( tone( e, i ) ) ); } ); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add( m ); };
	many( new THREE.CylinderGeometry( 0.24, 0.32, 1, 7 ), trunks, ( e ) => e.n % 2 ? '#a8623a' : '#c07a48', ( e ) => { o.position.set( e.x, e.y, e.z ); o.quaternion.copy( e.q ); o.scale.set( e.r, e.l, e.r ); } );
	// A leaf: three pieces, each hangs down more
	const leaf = new THREE.BufferGeometry(), v = [];
	const spine = [ [ 0, 0, 0.12 ], [ 1.1, 0.35, 0.5 ], [ 2.2, 0.1, 0.42 ], [ 3.1, - 0.75, 0.02 ] ];
	for ( let i = 0; i < 3; i ++ ) for ( const s of [ - 1, 1 ] ) { const [ a, b ] = [ spine[ i ], spine[ i + 1 ] ], A = [ a[ 0 ], a[ 1 ], 0 ], B = [ b[ 0 ], b[ 1 ], 0 ], c = [ a[ 0 ], a[ 1 ] - a[ 2 ] * 0.4, a[ 2 ] * s ], d = [ b[ 0 ], b[ 1 ] - b[ 2 ] * 0.4, b[ 2 ] * s ]; for ( const q of s > 0 ? [ A, c, B, B, c, d ] : [ A, B, c, B, d, c ] ) v.push( ...q ); }
	leaf.setAttribute( 'position', new THREE.Float32BufferAttribute( v, 3 ) ); leaf.computeVertexNormals();
	many( leaf, leaves, ( e ) => [ '#2fbf71', '#38d17e', '#7fdc4a' ][ e.t ], ( e ) => { o.position.set( e.x, e.y, e.z ); o.rotation.y = e.a; o.scale.setScalar( e.r ); } );
	many( new THREE.IcosahedronGeometry( 0.24, 1 ), nuts, () => '#ff3b4e', ( e ) => o.position.set( e.x, e.y, e.z ) );

}

// Candy winter: frosted firs, sugar snowmen, igloos of sugar cubes and a chairlift.
// Returns a function that moves the cabins
function* buildWinter( track, add, scatter, stripes ) {

	const tinted = ( geo ) => ( { geo, material: mat( {} ), tint: true } ), plain = ( geo, color ) => ( { geo, material: mat( { color } ) } );
	const frost = '#ffffff', cone = ( r, h, y, n = 7 ) => new THREE.ConeGeometry( r, h, n ).translate( 0, y, 0 ), ball = ( r, x, y, z = 0 ) => new THREE.IcosahedronGeometry( r, 1 ).translate( x, y, z );
	// Every tier wears a smaller, slightly higher cone of icing
	const tiers = [ [ 2, 2.9, 2.6 ], [ 1.55, 2.5, 4.1 ], [ 1.05, 2.3, 5.6 ] ].flatMap( ( [ r, h, y ] ) => [ tinted( cone( r, h, y ) ), plain( cone( r * 0.72, h * 0.72, y + h * 0.2 ), frost ) ] );
	const trunk = plain( new THREE.CylinderGeometry( 0.25, 0.32, 2, 6 ).translate( 0, 0.6, 0 ), '#a8623a' );
	yield* scatter( 330, 1.9, 45, [ trunk, ...tiers, plain( ball( 0.34, 0, 6.9 ), C.yellow ) ], [ '#35c997', '#5fdcae', '#ff86c4', '#4fb8f0', '#2fb585' ], [ 0.8, 1.9 ], 0.05 );
	yield* scatter( 26, 1.5, 14, [ plain( ball( 1.15, 0, 0.8 ), frost ), plain( ball( 0.82, 0, 2.3 ), frost ), plain( ball( 0.56, 0, 3.4 ), frost ), plain( new THREE.ConeGeometry( 0.13, 0.8, 5 ).rotateX( Math.PI / 2 ).translate( 0, 3.4, 0.8 ), C.orange ), tinted( new THREE.CylinderGeometry( 0.62, 0.62, 0.28, 9 ).translate( 0, 2.92, 0 ) ), tinted( new THREE.CylinderGeometry( 0.4, 0.55, 0.6, 8 ).translate( 0, 4.05, 0 ) ), ...[ [ - 0.2, 3.55, 0.5 ], [ 0.2, 3.55, 0.5 ], [ 0, 2.45, 0.78 ], [ 0, 2.1, 0.76 ] ].map( ( v ) => plain( ball( 0.09, ...v ), C.night ) ) ], [ C.pink, C.blue, C.red, C.lime ], [ 0.7, 1.3 ] );
	yield* scatter( 9, 3.4, 20, [ plain( new THREE.IcosahedronGeometry( 3, 2 ), '#eaf2ff' ), plain( new THREE.CylinderGeometry( 1.2, 1.2, 2.4, 9 ).rotateX( Math.PI / 2 ).translate( 0, 0.5, 2.5 ), '#d6e4fb' ), plain( new THREE.CylinderGeometry( 0.85, 0.85, 2.44, 9 ).rotateX( Math.PI / 2 ).translate( 0, 0.45, 2.52 ), C.night ) ], [ frost ], [ 0.8, 1.2 ] );
	const cane = new THREE.TubeGeometry( new THREE.CatmullRomCurve3( [ [ 0, 0 ], [ 0, 3.2 ], [ 0.35, 4.1 ], [ 1.1, 4.4 ], [ 1.8, 4 ], [ 2, 3.2 ] ].map( ( [ x, y ] ) => new THREE.Vector3( x, y, 0 ) ) ), 14, 0.3, 6 ), wrap = stripes.clone();
	wrap.repeat.set( 6, 1 );
	yield* scatter( 40, 1.6, 12, [ { geo: cane, material: mat( { map: wrap } ) } ], [ frost ], [ 0.8, 1.3 ], 0.15 );
	yield* scatter( 110, 1.3, 25, [ tinted( new THREE.IcosahedronGeometry( 1.1, 1 ).scale( 1, 0.9, 1 ).translate( 0, 0.35, 0 ) ), plain( new THREE.IcosahedronGeometry( 0.95, 1 ).scale( 1, 0.5, 1 ).translate( 0, 1, 0 ), frost ) ], [ C.pink, C.yellow, C.orange, C.blue, C.lime, '#c65bff' ], [ 0.4, 1.4 ] );

	// Lift: straight up from the finish to the start, right across the piste
	const lift = track.def.lift;
	if ( ! lift ) return null;
	const [ ax, az, bx, bz ] = lift, len = Math.hypot( bx - ax, bz - az ), yaw = Math.atan2( bx - ax, bz - az ), knots = [], n = Math.round( len / 62 );
	const near = ( x, z ) => track.samples.reduce( ( m, p ) => Math.min( m, Math.hypot( p.x - x, p.z - z ) - p.h ), Infinity );
	for ( let i = 0; i <= n; i ++ ) {

		let u = i / n;   // push pylons off the piste
		for ( let d = 0; d < 0.5 / n && near( ax + ( bx - ax ) * u, az + ( bz - az ) * u ) < 4; d += 0.002 ) u = near( ax + ( bx - ax ) * ( i / n + d ), az + ( bz - az ) * ( i / n + d ) ) > 4 ? i / n + d : i / n - d;
		const x = ax + ( bx - ax ) * u, z = az + ( bz - az ) * u;
		if ( u < 0 || u > 1 || near( x, z ) < 3 ) continue;
		const y = track.terrain( x, z )[ 0 ];
		knots.push( [ u * len, y + 13 ] );
		const mast = add( new THREE.CylinderGeometry( 0.4, 0.6, 14, 8 ), mat( { map: stripes } ) ), arm = add( new THREE.BoxGeometry( 6, 0.4, 0.5 ), mat( { color: C.blue } ) );
		mast.position.set( x, y + 6, z ); arm.position.set( x, y + 13, z ); arm.rotation.y = yaw;

	}

	const high = ( d ) => { let i = 0; while ( i < knots.length - 2 && knots[ i + 1 ][ 0 ] < d ) i ++; const [ a, p ] = knots[ i ], [ b, q ] = knots[ i + 1 ], u = Math.min( 1, Math.max( 0, ( d - a ) / ( b - a ) ) ); return p + ( q - p ) * u - Math.sin( u * Math.PI ) * 1.2; };
	const sin = Math.sin( yaw ), cos = Math.cos( yaw ), spot = ( d, side ) => [ ax + sin * d + cos * side, high( d ), az + cos * d - sin * side ];
	const rope = [], [ from, to ] = [ knots[ 0 ][ 0 ], knots.at( - 1 )[ 0 ] ];
	for ( const side of [ - 2.7, 2.7 ] ) for ( let d = from; d < to; d += 6 ) rope.push( ...spot( d, side ), ...spot( Math.min( to, d + 6 ), side ) );
	const cable = new THREE.LineSegments( new THREE.BufferGeometry().setAttribute( 'position', new THREE.Float32BufferAttribute( rope, 3 ) ), new THREE.LineBasicMaterial( { color: C.night } ) );
	cable.frustumCulled = false;
	add( new THREE.BufferGeometry(), mat( {} ), false ).add( cable );
	const count = Math.floor( ( to - from ) * 2 / 34 ), parts = [ [ new THREE.BoxGeometry( 1.9, 1.7, 1.9 ).translate( 0, - 2.6, 0 ), null ], [ new THREE.BoxGeometry( 1.94, 0.7, 1.94 ).translate( 0, - 2.4, 0 ), '#cdeeff' ], [ new THREE.BoxGeometry( 2, 0.25, 2 ).translate( 0, - 1.7, 0 ), frost ], [ new THREE.BoxGeometry( 0.12, 1.8, 0.12 ).translate( 0, - 0.9, 0 ), C.night ] ].map( ( [ geo, color ] ) => {

		const m = new THREE.InstancedMesh( geo, mat( color ? { color } : {} ), count );
		if ( ! color ) for ( let i = 0; i < count; i ++ ) m.setColorAt( i, new THREE.Color( [ C.pink, C.yellow, C.lime, C.orange ][ i % 4 ] ) );
		m.castShadow = true; m.frustumCulled = false;
		cable.add( m );
		return m;

	} );
	const o = new THREE.Object3D(), span = to - from;
	return ( t ) => {

		for ( let i = 0; i < count; i ++ ) {

			// Up on the right, round the top, down on the left
			const d = ( i * 34 + t * 5 ) % ( span * 2 ), up = d < span;
			o.position.set( ...spot( from + ( up ? d : span * 2 - d ), up ? 2.7 : - 2.7 ) ); o.rotation.y = yaw; o.updateMatrix();
			for ( const m of parts ) m.setMatrixAt( i, o.matrix );

		}

		for ( const m of parts ) m.instanceMatrix.needsUpdate = true;

	};

}

// Giant pretzel with coarse salt (made of sugar, of course)
function buildPretzel( add, rnd, x, z ) {

	const R = 11.5, curve = new THREE.CatmullRomCurve3( [ [ - 0.42, 0.62, 0.14 ], [ - 0.2, 0.25, 0.14 ], [ 0, 0, 0.12 ], [ 0.42, - 0.5, 0 ], [ 0.85, - 0.42, 0 ], [ 1.02, 0.1, 0 ], [ 0.72, 0.68, 0 ], [ 0.32, 0.74, 0 ], [ 0, 0.5, 0 ], [ - 0.32, 0.74, 0 ], [ - 0.72, 0.68, 0 ], [ - 1.02, 0.1, 0 ], [ - 0.85, - 0.42, 0 ], [ - 0.42, - 0.5, 0 ], [ 0, 0, - 0.12 ], [ 0.2, 0.25, 0.14 ], [ 0.42, 0.62, 0.14 ] ].map( ( [ a, b, c ] ) => new THREE.Vector3( a * R, b * R, c * R ) ) );
	const g = new THREE.Group(), put = ( geo, color ) => { const m = add( geo, mat( { color } ) ); g.add( m ); return m; };
	put( new THREE.TubeGeometry( curve, 90, 1.5, 7 ), '#b8622a' );
	for ( let i = 0; i < 70; i ++ ) {

		const p = curve.getPoint( rnd() ), a = rnd() * Math.PI * 2, m = put( new THREE.BoxGeometry( 0.6, 0.6, 0.6 ), C.white );
		m.position.set( p.x + Math.cos( a ) * 0.5, p.y + Math.cos( a ) * 0.5, p.z + ( rnd() < 0.5 ? - 1 : 1 ) * 1.4 );
		m.rotation.set( a, a * 2, 0 );

	}

	g.position.set( x, 7, z ); g.rotation.y = Math.PI / 2;
	return g;

}

// Sugar-free landscape: firs up to the tree line, rock and snow above it, a hut and a
// cairn at the summit. Returns the distant mountains, which travel with the camera.
function* buildWilderness( track, scene, add, scatter, rnd, bark ) {

	const greens = [ '#2f5a37', '#38663d', '#274d33', '#426f3f', '#335c44' ], stones = [ '#9b8a80', '#877a74', '#a99789', '#75706d' ];
	const lump = ( r, detail, squash ) => {   // irregular lump

		const g = new THREE.IcosahedronGeometry( r, detail ), v = g.attributes.position, seen = {};
		for ( let i = 0; i < v.count; i ++ ) {

			const f = seen[ [ v.getX( i ), v.getY( i ), v.getZ( i ) ].map( ( n ) => n.toFixed( 2 ) ).join() ] ??= 0.75 + rnd() * 0.4;
			v.setXYZ( i, v.getX( i ) * f, v.getY( i ) * f * squash, v.getZ( i ) * f );

		}

		g.computeVertexNormals();
		return g;

	};

	// Firs: stacked cones on a trunk, tall and slender below, small at the tree line
	const tiers = ( list, sides ) => list.map( ( [ r, h, y ], i ) => ( { geo: new THREE.ConeGeometry( r, h, sides ).rotateY( i ).translate( 0, y, 0 ), material: mat( {} ), tint: true } ) );
	const trunk = { geo: new THREE.CylinderGeometry( 0.22, 0.32, 2, 5 ).translate( 0, 0.6, 0 ), material: mat( { map: bark } ) };
	yield* scatter( 400, 1.7, 45, [ trunk, ...tiers( [ [ 2.1, 3, 2.7 ], [ 1.65, 2.7, 4.3 ], [ 1.1, 2.6, 6 ] ], 7 ) ], greens, [ 0.8, 1.9 ], 0.06, [ - 9, 64 ] );
	yield* scatter( 320, 1.2, 45, [ trunk, ...tiers( [ [ 1.45, 3.6, 3 ], [ 1.05, 3.6, 5.2 ] ], 6 ) ], greens, [ 0.8, 1.7 ], 0.06, [ - 9, 64 ] );
	yield* scatter( 60, 1.2, 20, tiers( [ [ 1.3, 2, 0.9 ], [ 0.9, 1.8, 2 ] ], 6 ), greens, [ 0.4, 0.8 ], 0.2, [ 56, 76 ] );
	yield* scatter( 70, 1, 20, [ { geo: lump( 1, 1, 0.7 ), material: mat( {} ), tint: true } ], [ '#5d8a3f', '#6f9447', '#4c7a3b' ], [ 0.5, 1.2 ], 0, [ - 9, 60 ] );

	// Granite boulders, denser higher up, where they also carry snow
	yield* scatter( 70, 1.4, 25, [ { geo: lump( 1.4, 1, 0.75 ), material: mat( {} ), tint: true } ], stones, [ 0.4, 1.5 ], 0.5 );
	const boulder = lump( 1.7, 1, 0.8 );
	yield* scatter( 90, 1.8, 25, [ { geo: boulder, material: mat( {} ), tint: true }, { geo: boulder.clone().scale( 0.86, 0.6, 0.86 ).translate( 0.1, 0.72, 0 ), material: mat( { color: '#f6f9fb' } ) } ], stones, [ 0.4, 1.8 ], 0, [ 78, 999 ] );

	// Summit: hut of wood and stone, cairn, flag
	const end = track.at( track.length ), put = ( geo, color, along, side, y, map ) => {

		const [ x, z ] = offset( { x: end.x + Math.sin( end.yaw ) * along, z: end.z + Math.cos( end.yaw ) * along, yaw: end.yaw }, side );
		const m = add( geo, mat( map ? { map } : { color } ) );
		m.position.set( x, end.y + y, z ); m.rotation.y = end.yaw;
		return m;

	};

	put( new THREE.BoxGeometry( 15, 6, 8 ), stones[ 0 ], 19, 0, - 1.8 );
	put( new THREE.BoxGeometry( 14, 3, 7 ), null, 19, 0, 2.5, bark );
	put( new THREE.CylinderGeometry( 5.2, 5.2, 16, 3, 1 ).rotateZ( Math.PI / 2 ).rotateX( - Math.PI / 2 ).scale( 1, 0.6, 1 ), '#f6f9fb', 19, 0, 5.4 );
	put( new THREE.BoxGeometry( 1.8, 2.4, 0.2 ), '#4a3220', 15.4, 0, 2.2 );
	for ( const s of [ - 4.4, 4.4 ] ) put( new THREE.BoxGeometry( 2, 1.2, 0.2 ), '#ffe9a8', 15.4, s, 2.7 );
	for ( const [ r, y ] of [ [ 1.5, 0.2 ], [ 1.15, 1.6 ], [ 0.85, 2.7 ], [ 0.5, 3.6 ] ] ) put( lump( r, 1, 0.65 ), stones[ y * 3 % 4 | 0 ], 11, - 11, y );
	put( new THREE.CylinderGeometry( 0.12, 0.12, 13, 6 ), '#e8e8e4', 12, 10.5, 5.5 );
	put( new THREE.BoxGeometry( 3.6, 2, 0.1 ).translate( 1.9, 0, 0 ), '#c8372d', 12, 10.5, 10.8 );

	// Distant mountain ranges in the haze
	const pos = [], col = [], far = new THREE.Color( NATURE.fog ), snow = new THREE.Color( '#eef4f8' ), R = 385;
	for ( const [ n, base, tall, tone ] of [ [ 64, 34, 46, '#a9bfd0' ], [ 90, 14, 30, '#8ca8ba' ] ] ) {

		const rock = new THREE.Color( tone ), r = tone === '#a9bfd0' ? R : R - 12, tops = Array.from( { length: n }, ( _, i ) => base + ( i % 2 ? rnd() * tall : - rnd() * 14 ) );
		for ( let i = 0; i < n; i ++ ) {

			const p = ( k, y ) => [ Math.cos( k / n * Math.PI * 2 ) * r, y, Math.sin( k / n * Math.PI * 2 ) * r ];
			const a = tops[ i ], b = tops[ ( i + 1 ) % n ], face = ( v, c ) => { for ( let j = 0; j < 3; j ++ ) { pos.push( ...v[ j ] ); col.push( c[ j ].r, c[ j ].g, c[ j ].b ); } };
			face( [ p( i, - 160 ), p( i, a ), p( i + 1, b ) ], [ far, rock, rock ] );
			face( [ p( i, - 160 ), p( i + 1, b ), p( i + 1, - 160 ) ], [ far, rock, far ] );
			// Snow caps on high peaks
			const k = i % 2 ? i : i + 1, y = tops[ k % n ], o = i % 2 ? b : a, u = 0.34;
			if ( y > base + tall * 0.35 ) { const m = p( k + ( i % 2 ? u : - u ), y + ( o - y ) * u ), q = p( k, y - 9 ); m[ 0 ] *= 0.998; m[ 2 ] *= 0.998; q[ 0 ] *= 0.998; q[ 2 ] *= 0.998; const top = p( k, y ); face( [ top, m, q ], [ snow, snow, snow ] ); }

		}

	}

	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	const ridge = new THREE.Mesh( g, new THREE.MeshBasicMaterial( { vertexColors: true, side: THREE.DoubleSide, fog: false } ) );
	ridge.material.userData.far = true;   // unlit, so the night has to dim it
	ridge.frustumCulled = false;
	scene.add( ridge );
	return ridge;

}

// Green hell: mixed forest right up to the rails, castle ruin on its hill, wooded ridges in the haze
function* buildForest( track, scene, add, scatter, rnd, bark ) {

	const leaf = [ '#4f9a34', '#3f8a30', '#66ad3c', '#2f7a30', '#7db544', '#58a03a' ], fir = [ '#24502f', '#2d5d36', '#1f4629', '#35683a' ], fresh = [ '#8cc84a', '#79bb43', '#a2d158' ];
	const tinted = ( geo ) => ( { geo, material: mat( {} ), tint: true } ), wood = ( geo, map ) => ( { geo, material: mat( { map } ) } );
	const merge = ( list ) => {   // several blobs as one geometry, for fewer draw calls

		const g = new THREE.BufferGeometry(), all = list.map( ( q ) => ( q.index ? q.toNonIndexed() : q ).attributes.position.array );
		const pos = new Float32Array( all.reduce( ( a, b ) => a + b.length, 0 ) );
		all.reduce( ( o, a ) => { pos.set( a, o ); return o + a.length; }, 0 );
		g.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) );
		g.computeVertexNormals();
		return g;

	};

	const blob = ( r, x, y, z, squash = 0.85 ) => new THREE.IcosahedronGeometry( r, 0 ).rotateY( x * 3 + z ).scale( 1, squash, 1 ).translate( x, y, z );
	const birch = pixels( 8, 8, ( px ) => { px( '#e9e7df', 0, 0, 8, 8 ); for ( const [ x, y ] of [ [ 1, 1 ], [ 5, 3 ], [ 2, 6 ] ] ) px( '#3b3b38', x, y, 2, 1 ); } );
	const stem = ( a, b, h ) => new THREE.CylinderGeometry( a, b, h, 5 ).translate( 0, h / 2 - 0.4, 0 );
	const beech = merge( [ blob( 2.3, 0, 6.6, 0 ), blob( 1.7, 1.5, 5.4, 0.5 ), blob( 1.7, - 1.3, 5.6, - 0.8 ), blob( 1.5, 0.2, 5.2, - 1.6 ) ] );
	const oak = merge( [ blob( 2.6, 0.3, 5, 0, 0.75 ), blob( 2, - 1.8, 4.3, 0.6, 0.75 ), blob( 1.9, 1.6, 4.2, - 1, 0.75 ) ] );
	const slim = merge( [ blob( 1.3, 0, 6.6, 0, 1.3 ), blob( 1.1, 0.5, 5, 0.4, 1.2 ), blob( 0.9, - 0.5, 4.4, - 0.3, 1.1 ) ] );
	const spruce = merge( [ [ 2.1, 3, 2.7 ], [ 1.65, 2.7, 4.3 ], [ 1.1, 2.6, 6 ] ].map( ( [ r, h, y ], i ) => new THREE.ConeGeometry( r, h, 7 ).rotateY( i ).translate( 0, y, 0 ) ) );
	yield* scatter( 900, 1.1, 0, [ wood( stem( 0.26, 0.4, 5.4 ), bark ), tinted( beech ) ], leaf, [ 0.8, 1.6 ], 0.05 );
	yield* scatter( 620, 1.3, 20, [ wood( stem( 0.35, 0.5, 4.4 ), bark ), tinted( oak ) ], leaf, [ 0.8, 1.7 ], 0.05 );
	yield* scatter( 330, 0.8, 0, [ wood( stem( 0.15, 0.22, 6 ), birch ), tinted( slim ) ], fresh, [ 0.8, 1.4 ], 0.08 );
	yield* scatter( 560, 1.1, 40, [ wood( stem( 0.22, 0.32, 2.2 ), bark ), tinted( spruce ) ], fir, [ 0.9, 2 ], 0.05 );
	yield* scatter( 700, 0.7, - 8, [ tinted( merge( [ blob( 0.9, 0, 0.3, 0, 0.7 ), blob( 0.7, 0.8, 0.2, 0.4, 0.7 ) ] ) ) ], [ ...leaf, ...fir ], [ 0.6, 1.4 ] );
	yield* scatter( 420, 0.4, - 10, [ tinted( merge( [ 0, 1, 2, 3, 4 ].map( ( i ) => new THREE.ConeGeometry( 0.16, 1.3, 3 ).translate( 0, 0.55, 0 ).rotateX( 0.75 ).rotateY( i * 1.257 ) ) ) ) ], fresh, [ 0.6, 1.2 ] );

	// Castle ruin: round keep, square tower, broken walls on a mound
	if ( track.def.castle ) {

		const [ x, z ] = track.def.castle, y = track.terrain( x, z )[ 0 ], g = new THREE.Group(), stone = pixels( 16, 16, ( px ) => { px( '#8d8a82', 0, 0, 16, 16 ); for ( let i = 0; i < 26; i ++ ) px( [ '#7b7870', '#9c998f', '#6f6c66' ][ i % 3 ], rnd() * 14 | 0, rnd() * 15 | 0, 3, 1 ); } );
		stone.repeat.set( 5, 5 );
		const put = ( geo, px, py, pz, m = mat( { map: stone } ) ) => { const o = add( geo, m ); o.position.set( px, py, pz ); g.add( o ); return o; };
		put( new THREE.CylinderGeometry( 20, 42, 26, 14 ), 0, 6, 0, mat( { color: '#3f7a35' } ) );
		put( new THREE.CylinderGeometry( 5, 5.6, 24, 12 ), 0, 30, 0 ); put( new THREE.CylinderGeometry( 5.7, 5.2, 2, 12 ), 0, 42, 0 );
		for ( let i = 0; i < 9; i ++ ) put( new THREE.BoxGeometry( 1.6, 1.8, 1.2 ), Math.cos( i / 9 * 6.283 ) * 5, 43.8, Math.sin( i / 9 * 6.283 ) * 5 ).rotation.y = - i / 9 * 6.283 + 1.57;
		put( new THREE.BoxGeometry( 6, 15, 6 ), 12, 25, - 6 ); put( new THREE.BoxGeometry( 3, 3, 6 ), 10.5, 33, - 6 );
		for ( const [ w, h, px, pz, a ] of [ [ 18, 7, 4, 13, 0.1 ], [ 14, 5, - 11, 6, 1.2 ], [ 12, 8, - 8, - 10, 2.4 ], [ 10, 4, 14, 5, 1.7 ] ] ) put( new THREE.BoxGeometry( w, h, 1.4 ), px, 18.5 + h / 2, pz ).rotation.y = a;
		g.position.set( x, y, z );
		scene.add( g );

	}

	// Wooded ridges in the haze
	const pos = [], col = [], far = new THREE.Color( FOREST.fog );
	for ( const [ n, base, tall, tone, r ] of [ [ 70, 26, 22, '#93ad98', 385 ], [ 110, 12, 14, '#7a9c7c', 372 ] ] ) {

		const c = new THREE.Color( tone ), tops = Array.from( { length: n }, ( _, i ) => base + Math.sin( i * 0.5 ) * tall * 0.4 + rnd() * tall * 0.4 );
		for ( let i = 0; i < n; i ++ ) {

			const p = ( k, y ) => [ Math.cos( k / n * Math.PI * 2 ) * r, y, Math.sin( k / n * Math.PI * 2 ) * r ], a = tops[ i ], b = tops[ ( i + 1 ) % n ];
			for ( const [ v, t ] of [ [ p( i, - 120 ), far ], [ p( i, a ), c ], [ p( i + 1, b ), c ], [ p( i, - 120 ), far ], [ p( i + 1, b ), c ], [ p( i + 1, - 120 ), far ] ] ) { pos.push( ...v ); col.push( t.r, t.g, t.b ); }

		}

	}

	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
	const ridge = new THREE.Mesh( g, new THREE.MeshBasicMaterial( { vertexColors: true, side: THREE.DoubleSide, fog: false } ) );
	ridge.material.userData.far = true;   // unlit, so the night has to dim it
	ridge.frustumCulled = false;
	scene.add( ridge );
	return ridge;

}

// Text as a coarse texture, w and h in pixels
function lettering( w, h, paint ) {

	return pixels( w, h, ( px, g ) => { g.textAlign = 'center'; g.textBaseline = 'middle'; paint( px, g ); } );

}

// Forks: gantry with both names in front, crash cushion with arrows in the middle.
// A coin marks the way on which there is something to collect.
function buildForks( track, scene, add ) {

	const FONT = '"Jersey 10", monospace', coin = ( g, x, y ) => { g.fillStyle = '#ffc21f'; g.beginPath(); g.arc( x, y, 9, 0, 7 ); g.fill(); g.fillStyle = '#fff08a'; g.fillRect( x - 2, y - 5, 4, 10 ); };
	const steel = '#8f979c', board = sugared( track.def ) ? '#a3286f' : '#1c5f38';
	for ( const n of track.noses ) {

		const cushion = pixels( 16, 12, ( px ) => { px( '#ffe135', 0, 0, 16, 12 ); for ( let y = 0; y < 12; y ++ ) { const x = Math.abs( y - 5.5 ) | 0; px( '#c8372d', x, y, 3, 1 ); px( '#c8372d', 13 - x, y, 3, 1 ); } } );
		const box = add( new THREE.BoxGeometry( 1.6, 1.7, 2 ), glow( 0.5, { map: cushion } ) );
		box.position.set( n.x, n.y + 0.6, n.z ); box.rotation.y = n.yaw;
		if ( n.end || track.branches[ n.branch ].def.secret ) continue;
		const B = track.branches[ n.branch ], s = B.a - 14, p = track.at( s ), h = track.halfAt( s ), g = new THREE.Group();
		const sign = lettering( 256, 48, ( px, c ) => {

			px( board, 0, 0, 256, 48 ); px( '#f1f2ee', 2, 2, 252, 2 ); px( '#f1f2ee', 2, 44, 252, 2 ); px( '#f1f2ee', 127, 4, 2, 40 );
			for ( const [ side, name, rich ] of [ [ n.side, B.name, ! B.def.short ], [ - n.side, B.def.other, !! B.def.short ] ] ) {

				const x = side < 0 ? 64 : 192, tip = side < 0 ? 10 : 246;
				c.fillStyle = '#f1f2ee'; c.beginPath(); c.moveTo( tip, 32 ); c.lineTo( tip - side * 12, 22 ); c.lineTo( tip - side * 12, 42 ); c.fill();
				c.font = `600 ${ name.length > 12 ? 14 : 18 }px ${ FONT }`; c.fillText( name, x, 15, 118 );
				if ( rich ) for ( const d of [ - 22, 0, 22 ] ) coin( c, x + d, 33 );

			}

		} );
		const face = add( new THREE.BoxGeometry( h * 2 + 2, 2.4, 0.25 ), glow( 0.5, { color: board } ) );
		face.position.y = 6.6;
		const front = new THREE.Mesh( new THREE.PlaneGeometry( h * 2 + 1.8, 2.25 ).rotateY( Math.PI ), glow( 0.6, { map: sign, flatShading: false } ) );
		front.position.set( 0, 6.6, - 0.14 );
		g.add( face, front );
		for ( const x of [ - h - 1.1, h + 1.1 ] ) { const post = add( new THREE.BoxGeometry( 0.35, 9.4, 0.35 ), mat( { color: steel } ) ); post.position.set( x, 3.2, 0 ); g.add( post ); }
		g.position.set( p.x, p.y, p.z ); g.rotation.y = p.yaw;
		scene.add( g );

	}

}

// The square behind a jump where one has to turn round (landing in the track data): surface with a painted arrow, rails,
// the edge above the lake with buoys, and signs that say what is wanted
function buildSquare( track, { base, square: Q }, scene, add, { rnd } ) {

	const W = Q.left + Q.right, mid = ( Q.right - Q.left ) / 2, FONT = '"Jersey 10", monospace', g = new THREE.Group();
	g.position.set( Q.x, 0, Q.z ); g.rotation.y = Q.yaw; scene.add( g );   // z is u, x is - v
	const put = ( geo, m, u, v, y ) => { const q = add( geo, m ); q.position.set( - v, y, u ); g.add( q ); return q; };
	const plain = grain( 64, 64, ( px, speck ) => { px( C.road, 0, 0, 64, 64 ); for ( let i = 0; i < 80; i ++ ) speck( i % 2 ? C.roadDark : C.roadLight, rnd() * 62 | 0, rnd() * 62 | 0, 2, 2 ); } );
	plain.repeat.set( W / 13, Q.length / 13 );
	const flat = ( w, l, m, u, v, y ) => { const q = put( new THREE.PlaneGeometry( w, l ).rotateX( - Math.PI / 2 ).rotateY( Math.PI ), m, u, v, y ); q.castShadow = false; return q; };
	flat( W, Q.length, mat( { map: plain, flatShading: false } ), Q.length / 2, mid, 0 );

	// Out on the left, round, and back on the right
	const turn = pixels( 48, 48, ( px ) => { for ( const [ x, y, w, h ] of [ [ 6, 10, 7, 38 ], [ 6, 6, 34, 7 ], [ 33, 6, 7, 28 ] ] ) px( C.yellow, x, y, w, h ); for ( let i = 0; i < 10; i ++ ) px( C.yellow, 27 + i, 32 + i, 19 - i * 2, 1 ); } );
	flat( Q.turn + 8, Q.length * 0.62, mat( { map: turn, transparent: true, opacity: 0.85, flatShading: false } ), Q.length * 0.5, Q.turn / 2, 0.03 );

	// Rails like those of the road, in pieces of 2 m
	const stripes = C.rail.map( ( color ) => mat( { color } ) );
	for ( const [ ax, az, bx, bz ] of Q.fences ) {

		const l = Math.hypot( bx - ax, bz - az ), n = Math.max( 1, Math.round( l / 2 ) ), yaw = Math.atan2( bx - ax, bz - az );
		for ( let i = 0; i < n; i ++ ) { const t = ( i + 0.5 ) / n, q = add( new THREE.BoxGeometry( 0.4, 0.95, l / n ), stripes[ i % 2 ] ); q.position.set( ax + ( bx - ax ) * t, 0.075, az + ( bz - az ) * t ); q.rotation.y = yaw; }

	}

	// The back of the ramp, and the edge above the lake
	const cake = mat( { color: '#d9935a' } ), icing = mat( { color: C.pink } ), white = mat( { color: C.white } ), high = track.at( base + Q.lip - 0.01 ).y - 0.08;
	put( new THREE.BoxGeometry( Q.half * 2, high, 0.5 ), cake, - 0.28, 0, high / 2 );
	put( new THREE.BoxGeometry( Q.half * 2, 0.3, 0.12 ), icing, 0, 0, high - 0.16 );
	put( new THREE.BoxGeometry( W, 2.6, 0.6 ), cake, Q.length - 0.32, mid, - 1.33 );
	put( new THREE.BoxGeometry( W, 0.18, 0.7 ), icing, Q.length - 0.3, mid, 0 );
	for ( let v = - Q.left + 2; v < Q.right; v += 5 ) put( new THREE.IcosahedronGeometry( 0.42, 1 ), Math.round( v ) % 2 ? icing : white, Q.length + 3, v, WATER.level + 0.1 );

	// Signs: what to do, on the way to the ramp, and that it was not done, out in the lake
	const sign = ( w, h, back, paint, text ) => { const map = lettering( 160, 48, ( px, c ) => { px( back, 0, 0, 160, 48 ); px( C.white, 2, 2, 156, 2 ); px( C.white, 2, 44, 156, 2 ); c.fillStyle = paint; c.font = `700 25px ${ FONT }`; c.fillText( text, 80, 25, 148 ); } ), o = new THREE.Group(); o.add( add( new THREE.BoxGeometry( w, h, 0.25 ), glow( 0.5, { color: back } ) ), new THREE.Mesh( new THREE.PlaneGeometry( w - 0.2, h - 0.2 ).rotateY( Math.PI ).translate( 0, 0, - 0.14 ), glow( 0.6, { map, flatShading: false } ) ) ); return o; };
	const poles = ( o, x, y, l ) => { for ( const e of [ - x, x ] ) { const p = add( new THREE.BoxGeometry( 0.35, l, 0.35 ), white ); p.position.set( e, y, 0 ); o.add( p ); } return o; };
	const s = base + Q.lip - 34, p = track.at( s ), first = sign( Q.half * 2 + 2, 3.6, '#6a3df0', C.yellow, 'TURN ROUND IN THE AIR' );
	for ( const o of first.children ) o.position.y += 7;
	poles( first, Q.half + 1.1, 3.6, 10 ); first.position.set( p.x, p.y, p.z ); first.rotation.y = p.yaw; scene.add( first );
	const late = sign( 26, 7.8, C.red, C.white, 'TOO LATE' );
	for ( const o of late.children ) o.position.y += 6.5;
	poles( late, 9, 0, 9 ); late.position.set( - mid, 0, Q.length + 46 ); g.add( late );

}

// Fans have painted the road, as is the custom there
function buildPaint( track, add ) {

	const words = track.def.spice ? [ 'DRIFT!', 'EXTRA HOT', 'MAMMA MIA', 'SIDEWAYS!', 'NO SUGAR', 'MIND YOUR HEAD' ] : [ 'DRIFT!', 'GO GO GO', 'HELLO MUM', 'SLOW? NO', '\u2665 \u2665 \u2665', 'CAKE AHEAD', 'WHEEE', 'MIND THE FOX', 'GREEN HELL' ];
	let k = 0;
	for ( let s = 60; s < track.length - 40; s += 105 ) {

		if ( Math.abs( track.at( s + 6 ).k ) > 1 / 60 || track.noses.some( ( n ) => Math.abs( n.s - s ) < 60 ) || Math.abs( s - track.startS ) < 25 ) continue;
		const text = words[ k % words.length ], tex = lettering( 128, 40, ( px, g ) => { g.fillStyle = [ '#f1f2ee', '#ffd9e8', '#fff3b0' ][ k % 3 ]; g.font = '700 27px "Jersey 10", monospace'; g.fillText( text, 64, 21, 122 ); } );
		add( ribbon( track, s, s + 7, 1.2, 0.03, 7 ), new THREE.MeshLambertMaterial( { map: tex, transparent: true, opacity: 0.75, depthWrite: false } ), false );
		k ++;

	}

}

// A free-standing ramp: the driving surface with its arrows, sides and the high end
function kicker( { x, z, yaw, width, length, height }, top, side ) {

	const g = new THREE.Group(), w = width / 2 + 0.4;
	const face = ( points, uv, material ) => {

		const geo = new THREE.BufferGeometry();
		geo.setAttribute( 'position', new THREE.Float32BufferAttribute( points.flat(), 3 ) ); geo.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv.flat(), 2 ) );
		geo.setIndex( points.length === 3 ? [ 0, 1, 2 ] : [ 0, 1, 2, 0, 2, 3 ] ); geo.computeVertexNormals();
		material.side = THREE.DoubleSide;
		const m = new THREE.Mesh( geo, material ); m.castShadow = m.receiveShadow = true; g.add( m );

	};
	const n = Math.round( length / 2.6 );
	face( [ [ - w, 0.02, 0 ], [ w, 0.02, 0 ], [ w, height, length ], [ - w, height, length ] ], [ [ 0, 0 ], [ 1, 0 ], [ 1, n ], [ 0, n ] ], top );
	for ( const e of [ - w, w ] ) face( [ [ e, - 0.06, 0 ], [ e, - 0.06, length ], [ e, height, length ] ], [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ] ], side );
	face( [ [ - w, - 0.06, length ], [ w, - 0.06, length ], [ w, height, length ], [ - w, height, length ] ], [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ], side );
	g.position.set( x, 0, z ); g.rotation.y = yaw;
	return g;

}

// In one go, everything stands still meanwhile
export function buildWorld( scene, track ) {

	const work = raiseWorld( scene, track );
	for ( ;; ) { const { done, value } = work.next(); if ( done ) return value; }

}

// How the time splits on tracks with a mountain: its share as measured, the rest goes by the number of plants asked for
const EFFORT = { forest: [ 0.42, 3530 ], nature: [ 0.62, 1010 ], snow: [ 0.93, 515 ], hill: [ 0.82, 371 ] };

// The same in small steps, for a progress bar: yields how far it is, 0 to 1, and returns the world in the end
export function* raiseWorld( scene, track ) {

	lampsOff();
	const C = palette( track ), nature = !! track.def.nature, desert = !! track.def.desert, snow = !! track.def.snow, spice = !! track.def.spice;
	const hill = !! track.def.mountain, follow = track.def.mountain?.follow;   // follow: long mountain along the track

	const add = ( geo, material, shadow = true ) => {

		const m = new THREE.Mesh( geo, material );
		m.castShadow = shadow; m.receiveShadow = true;
		scene.add( m );
		return m;

	};

	// Sky in bands of colour
	const sky = pixels( 1, 32, ( px ) => {

		for ( let y = 0; y < 32; y ++ ) px( C.sky[ Math.min( 5, Math.max( 0, Math.floor( ( y - 3 ) / 2.2 ) ) ) ], 0, y );

	} );
	sky.generateMipmaps = false; sky.minFilter = THREE.NearestFilter;
	const dome = new THREE.Mesh( new THREE.SphereGeometry( 420, 24, 16 ), new THREE.MeshBasicMaterial( { map: sky, side: THREE.BackSide, fog: false } ) );
	scene.add( dome );
	scene.fog = new THREE.Fog( C.fog, 70, hill ? 430 : 300 );

	const sun = new THREE.DirectionalLight( '#fff4d8', snow ? 1.9 : 2.3 );
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar( 1024 );
	Object.assign( sun.shadow.camera, { left: - 38, right: 38, top: 38, bottom: - 38, near: 1, far: 130 } );
	sun.shadow.bias = - 0.002;
	const aim = new THREE.Vector3( 32, 55, - 26 );   // where the light comes from, set by daylight.js
	const hemi = new THREE.HemisphereLight( '#ffffff', C.bounce, snow ? 1.7 : 2 );
	scene.add( sun, sun.target, hemi );

	// Ground with sprinkles
	const rnd = rng( 7 );
	const box3 = { minX: Infinity, maxX: - Infinity, minZ: Infinity, maxZ: - Infinity };
	for ( const p of track.samples ) {

		box3.minX = Math.min( box3.minX, p.x ); box3.maxX = Math.max( box3.maxX, p.x );
		box3.minZ = Math.min( box3.minZ, p.z ); box3.maxZ = Math.max( box3.maxZ, p.z );

	}

	const cx = ( box3.minX + box3.maxX ) / 2, cz = ( box3.minZ + box3.maxZ ) / 2;
	const sprinkles = grain( 64, 64, ( px, speck ) => {

		px( C.ground, 0, 0, 64, 64 );
		for ( let i = 0; i < 10; i ++ ) speck( C.groundDark, rnd() * 56 | 0, rnd() * 56 | 0, 8, 8 );
		for ( let i = 0; i < 26; i ++ ) {

			const flat = rnd() < 0.5;
			speck( nature ? [ '#6c9150', '#4d6f38' ][ i % 2 ] : snow ? [ '#ffffff', '#ffe3f2', '#dfe8ff' ][ i % 3 ] : desert ? [ '#fbd78f', '#e3a549', '#fff0c8' ][ i % 3 ] : spice ? [ '#e89a55', '#a9501f', '#e0261b', '#5b7f2a' ][ i % 4 ] : [ C.pink, C.yellow, C.white, C.blue, C.orange ][ i % 5 ], rnd() * 60 | 0, rnd() * 60 | 0, flat ? 3 : 1, flat ? 1 : 3 );

		}

	} );
	const [ gw, gd ] = follow ? [ box3.maxX - box3.minX + 1100, box3.maxZ - box3.minZ + 1100 ] : [ 900, 900 ];
	sprinkles.repeat.set( gw / 11, gd / 11 );
	const land = mat( { map: sprinkles } );
	// Cotton candy clouds
	function clouds() {

		const puff = new THREE.IcosahedronGeometry( 1, 1 ), puffs = new THREE.InstancedMesh( puff, new THREE.MeshLambertMaterial( { flatShading: true, fog: false } ), follow ? 270 : 90 );
		const o = new THREE.Object3D();
		for ( let i = 0; i < puffs.count; i += 5 ) {

			const a = i / 90 * Math.PI * 2 + rnd() * 0.2, d = 210 + rnd() * 100, y = 48 + rnd() * 70, col = new THREE.Color( rnd() < 0.5 ? '#ffffff' : C.cloud );
			// Long mountain: clouds along the track, higher up also below the road
			const p = follow ? track.at( i / puffs.count * track.length ) : null, mx = p ? p.x : cx, mz = p ? p.z : cz, my = p ? p.y - Math.min( 110, p.y * 0.6 ) : 0;
			for ( let k = 0; k < 5; k ++ ) {

				const r = [ 9, 13, 16, 12, 8 ][ k ];
				o.position.set( mx + Math.cos( a ) * d - Math.sin( a ) * ( k - 2 ) * 12, my + y + ( r - 12 ) * 0.5, mz + Math.sin( a ) * d + Math.cos( a ) * ( k - 2 ) * 12 );
				o.scale.set( r, r * 0.65, r ); o.updateMatrix();
				puffs.setMatrixAt( i + k, o.matrix ); puffs.setColorAt( i + k, col );

			}

		}

		puffs.frustumCulled = false;
		scene.add( puffs );

	}

	// Sky and sun go along with the car
	function chase( x, y, z ) {

		dome.position.set( x, hill ? y * 0.8 : 0, z );
		ridge?.position.set( x, y * 0.86, z );
		sun.position.set( x, y, z ).add( aim );
		sun.target.position.set( x, y, z );

	}

	let ridge = null;
	if ( track.city ) {   // nothing of a course, see cityview.js

		const view = yield* buildCity( track.city, scene, { add, mat, pixels, grain, rnd, C, land } ), still = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
		let clock = 0;
		const strips = [], flow = () => strips.forEach( ( [ t, axis, speed, n ] ) => { t.offset[ axis ] = Math.floor( clock * speed * n ) / n % 1; } );
		new DashView( scene, track, { pixels, mat, glow, run: ( t, axis, speed ) => { strips.push( [ t, axis, speed, t.image.height ] ); return t; } } );
		clouds();
		return { sun, hemi, dome, aim, sky: C.sky, eyes: [], roads: view.roads, lamps: view.lamps, flash() {}, update( dt, cars = [] ) { view.blink(); view.fall(); view.roll( dt ); if ( ! still ) { flow( dt ); view.update( clock += dt ); } view.read( clock, cars.some( ( { car } ) => car.shades > 0 ) ); }, follow: chase };

	}

	if ( ! track.def.water ) {   // otherwise see buildWater

		const ground = add( new THREE.PlaneGeometry( gw, gd ), land, false );
		ground.rotation.x = - Math.PI / 2;
		ground.position.set( cx, hill ? - 0.45 : track.def.meadow ? MEADOW - 0.02 : - 0.3, cz );

	}

	const [ rocky, crop ] = EFFORT[ track.def.forest ? 'forest' : nature ? 'nature' : snow ? 'snow' : 'hill' ];
	if ( hill ) {

		const work = buildMountain( track, rnd, box3 );
		for ( ;; ) { const { done, value } = work.next(); if ( done ) { scene.add( value ); break; } yield value * rocky; }
		for ( const side of [ - 1, 1 ] ) scene.add( skirt( track, side ) );

	}

	// Road
	const L = track.length, h = track.half;
	const roadTex = track.bowl ? roadPicture( grain, rnd, track ) : grain( 80, 64, ( px, speck ) => {

		px( C.road, 0, 0, 80, 64 );
		for ( let i = 0; i < 70; i ++ ) speck( i % 2 ? C.roadDark : C.roadLight, 6 + rnd() * 66 | 0, rnd() * 62 | 0, 2, 2 );
		if ( snow ) {   // grooves of the piste basher

			px( C.road, 0, 0, 80, 64 );
			for ( let x = 0; x < 80; x += 2 ) px( C.roadLight, x, 0, 1, 64 );
			for ( let i = 0; i < 40; i ++ ) speck( [ C.roadDark, '#ffffff', '#ffdff0' ][ i % 3 ], rnd() * 77 | 0, rnd() * 60 | 0, 2, 3 );
			return;

		}

		if ( nature ) {   // gravel edge, white edge lines, double yellow centre line

			for ( const x of [ 0, 77 ] ) px( '#9b8b78', x, 0, 3, 64 );
			for ( const x of [ 5, 73 ] ) px( C.white, x, 0, 2, 64 );
			for ( const x of [ 38, 41 ] ) px( C.yellow, x, 0, 1, 64 );
			return;

		}

		if ( ! track.branches.length ) for ( let y = 0; y < 64; y += 16 ) for ( const x of [ 0, 75 ] ) { px( C.white, x, y, 5, 8 ); px( C.pink, x, y + 8, 5, 8 ); }
		px( C.yellow, 39, 8, 2, 28 );

	} );
	const roads = [], byways = [];   // their materials, for the rain. byways: side roads that are not among them
	const lay = ( from, to, map, lift = 0 ) => {

		const m = mat( { map, flatShading: false, vertexColors: !! track.askew?.length } ), v = ( to - from ) / Math.round( ( to - from ) / 8 );
		roads.push( m );
		add( ribbon( track, from, to, 0, lift, v ), m, false );
		const own = track.knobs.list.filter( ( k ) => k.s >= from && k.s < to );
		if ( own.length ) add( bumps( track, own, from, v ), m, false );

	};
	if ( track.branches.length && sugared( track.def ) ) {

		lay( 0, L, roadTex );
		for ( const B of track.branches ) {

			lay( B.base, B.base + B.len, roadTex, - 0.03 );
			if ( B.square ) buildSquare( track, B, scene, add, { rnd } );

		}

		scene.add( edges( track ) );
		buildForks( track, scene, add );

	} else if ( track.branches.length ) {   // plain tarmac and gravel, the edges come separately

		const plain = ( a, b, c ) => grain( 64, 64, ( px, speck ) => { px( a, 0, 0, 64, 64 ); for ( let i = 0; i < 90; i ++ ) speck( i % 2 ? b : c, rnd() * 62 | 0, rnd() * 62 | 0, 2, 2 ); } );
		lay( 0, L, plain( C.road, C.roadDark, C.roadLight ) );
		for ( const B of track.branches ) byways.push( add( ribbon( track, B.base, B.base + B.len, 0, - 0.03, B.len / Math.round( B.len / 8 ) ), mat( { map: B.sand ? plain( '#8a6b45', '#7a5c3a', '#9b7c54' ) : plain( C.road, C.roadDark, C.roadLight ), flatShading: false } ), false ).material );
		scene.add( edges( track ) );
		if ( track.def.airfield ) for ( const side of [ - 1, 1 ] ) scene.add( skirt( track, side, C.red ) );   // for the ramp
		buildForks( track, scene, add );
		buildPaint( track, add );

	} else if ( track.garage || track.drifts.length ) {

		// Sand: hard ground, and deep sand with ripples
		const deep = track.drifts.length && grain(80, 64, (px, speck) => {

			px('#eebb62', 0, 0, 80, 64);
			for (let y = 0; y < 64; y += 8) for (let x = 0; x < 80; x += 2) px('#d99c46', x, y + Math.round(Math.sin(x * 0.157 + y) * 1.6 + 2), 2, 2);
			for (let i = 0; i < 40; i ++) speck(i % 2 ? '#f9d488' : '#e2a951', rnd() * 77 | 0, rnd() * 62 | 0, 2, 1);
			for (let y = 0; y < 64; y += 16) for (const x of [0, 77]) { px(C.white, x, y, 3, 8); px(C.pink, x, y + 8, 3, 8); }

		});
		const sand = (from, to) => { for (const d of track.drifts) if (d.s0 >= from && d.s1 <= to) { lay(from, d.s0, roadTex); lay(d.s0, d.s1, deep); from = d.s1; } lay(from, to, roadTex); };
		const { paved = L, s1 } = track.garage || {};
		sand(0, paved);
		if (track.garage) {   // concrete in the car park

			lay(paved, s1, grain(80, 64, (px, speck) => {

				px('#8f86a8', 0, 0, 80, 64);
				for (let i = 0; i < 60; i ++) speck(i % 2 ? '#857c9e' : '#9a91b3', rnd() * 76 | 0, rnd() * 62 | 0, 3, 2);
				for (const x of [2, 76]) px(C.white, x, 0, 2, 64);
				px(C.yellow, 39, 8, 2, 28);

			}));
			sand(s1, L);
			buildGarage(track, add);

		}

	} else lay( 0, L, roadTex );
	if ( track.def.banks ) for ( const side of [ - 1, 1 ] ) { const m = banks( track, side ); m.receiveShadow = true; scene.add( m ); }
	if ( track.decks ) scene.add( buildDecks( track, add, rnd, C ) );

	if ( track.bridges.length ) buildBridges( track, add );

	// Arrows that run the way they point. They move by whole pixels of their picture, to match the coarse look
	const running = [], still = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	const run = ( tex, axis, speed ) => { running.push( { tex, axis, speed, size: axis === 'x' ? tex.image.width : tex.image.height } ); return tex; };
	let clock = 0;
	const float = track.def.water ? buildWater( track, scene, { add, mat, pixels, grain, run, rnd, C }, box3, land ) : null;
	if ( track.water.length && ! track.def.banks ) for ( const side of [ - 1, 1 ] ) scene.add( skirt( track, side ) );

	if (track.loops.length) buildLoops(track, scene, { add, mat, glow, grain, pixels, run, rnd, C });
	if ( track.pads.length ) new DashView( scene, track, { pixels, mat, glow, run } );

	// Finish line and ramp arrows lie just above the road
	const check = pixels( 20, 4, ( px ) => { for ( let y = 0; y < 4; y ++ ) for ( let x = 0; x < 20; x ++ ) px( ( x + y ) % 2 ? C.white : C.night, x, y ); } );
	const line = ( s ) => add( ribbon( track, s - 1.2, s + 2.2, 0.6, 0.03, 2 ), bare( { map: check, flatShading: false } ), false );
	if ( ! track.stunt ) line( Math.floor( track.startS ) );
	else if ( ! track.def.airfield ) for ( const e of [ - 1, 1 ] ) line( Math.floor( track.startS ) + e * STUNT.room[ 1 ] );   // to stop between when the time is up
	if ( track.open ) line( Math.floor( track.finishS ) );
	const arrows = pixels( 32, 16, ( px ) => {

		px( C.orange, 0, 0, 32, 16 );
		for ( let x = 0; x < 32; x ++ ) px( C.yellow, x, ( Math.abs( x % 16 - 7.5 ) | 0 ) + 1, 1, 6 );

	} );
	run( arrows, 'y', - RUN.ramp );
	for ( const k of track.stunt?.kickers || [] ) scene.add( kicker( k, bare( { map: arrows, flatShading: false } ), mat( { color: C.red } ) ) );
	for ( const k of track.wild?.ramps || [] ) { const m = kicker( k, bare( { map: arrows, flatShading: false } ), mat( { color: C.red } ) ); m.position.y = WILD.floor + 0.02; scene.add( m ); }
	for ( const f of track.features ) if ( f.type === 'ramp' ) add( ribbon( track, f.s0, f.s1, 0.6, 0.04, 2.6 ), bare( { map: arrows, flatShading: false } ), false );

	if ( snow ) for ( const side of [ - 1, 1 ] ) scene.add( net( track, side, add ) );
	else if ( ! track.bowl ) for ( const side of [ - 1, 1 ] ) { const w = wall( track, side ); w.castShadow = w.receiveShadow = true; scene.add( w ); }

	// Arches at the start, splits and finish
	const stripes = pixels( 8, 8, ( px ) => { px( C.white, 0, 0, 8, 8 ); for ( let i = 0; i < 8; i ++ ) for ( let k = 0; k < 4; k ++ ) px( C.red, ( i + k ) % 8, i ); } );
	stripes.repeat.set( 2, 5 );
	const bark = pixels( 8, 8, ( px ) => { px( '#7a5638', 0, 0, 8, 8 ); for ( const [ x, y ] of [ [ 1, 0 ], [ 4, 3 ], [ 6, 5 ] ] ) px( '#5f4029', x, y, 1, 5 ); } );
	const arch = ( s, color, knobColor ) => {

		const gate = track.at( s ), h = track.halfAt( s ), g = new THREE.Group();
		const out = h + ( track.def.airfield ? ARCH : 1.2 ), up = track.bowl ? 3.4 : 0;   // the outer lane lies higher
		for ( const x of [ - out, out ] ) {

			const post = new THREE.Mesh( new THREE.CylinderGeometry( 0.45, 0.45, 8 + up, 8 ), mat( { map: nature ? bark : stripes } ) );
			post.position.set( x, 2.7 + up / 2, 0 );
			const knob = new THREE.Mesh( new THREE.IcosahedronGeometry( 0.95, 1 ), glow( 0.8, { color: knobColor } ) );
			knob.position.set( x, 7.2 + up, 0 );
			g.add( post );
			if ( ! nature ) g.add( knob );

		}

		const banner = new THREE.Mesh( new THREE.BoxGeometry( out * 2, 1.6, 0.4 ), glow( 0.6, { map: pixels( 48, 8, ( px ) => {

			px( color, 0, 0, 48, 8 );
			for ( let x = 0; x < 48; x ++ ) for ( const y of [ 0, 1, 6, 7 ] ) px( ( x + y ) % 2 ? C.white : C.night, x, y );

		} ) } ) );
		banner.position.y = 5.8 + up;
		g.add( banner );
		g.traverse( ( o ) => o.castShadow = true );
		g.position.set( gate.x, gate.y, gate.z );
		g.rotation.y = gate.yaw;
		scene.add( g );

	};

	if ( ! track.def.airfield ) arch( track.startS, C.pink, C.yellow );
	for ( const s of track.splits ) arch( s, C.blue, C.lime );
	if ( track.open ) arch( track.finishS, C.red, C.yellow );

	// Marshmallow posts mark edges without a guard rail
	const edge = [];
	track.samples.forEach( ( p, i ) => { if ( i % 5 === 0 && ! track.def.airfield ) for ( const side of [ - 1, 1 ] ) if ( ! track.hasWall( p, side ) && ! track.school?.open( p, side ) && ! p.gap && ! ( p.sec && track.decks && p.y < 0.7 ) ) edge.push( [ ...offset( p, side * ( p.h + 0.35 ) ), rise( p, side * ( p.h + 0.35 ) ) ] ); } );
	if ( edge.length ) {

		const m = new THREE.InstancedMesh( nature ? new THREE.CylinderGeometry( 0.09, 0.09, 1.1, 5 ) : new THREE.CylinderGeometry( 0.24, 0.24, 0.6, 7 ), mat( {} ), edge.length ), o = new THREE.Object3D();
		edge.forEach( ( [ x, z, y ], i ) => { o.position.set( x, y + 0.25, z ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); m.setColorAt( i, new THREE.Color( C.post[ ( i >> 1 ) % 2 ? 0 : 1 ] ) ); } );
		m.castShadow = true; m.frustumCulled = false;
		scene.add( m );

	}

	// Arrow boards on the outside of tight corners
	const boardGeo = new THREE.BoxGeometry( 2.2, 1.6, 0.2 );
	const board = ( dir ) => glow( 0.7, { map: run( pixels( 11, 8, ( px ) => {

		px( C.yellow, 0, 0, 11, 8 );
		for ( let y = 0; y < 8; y ++ ) { const x = 3 + ( y < 4 ? y : 7 - y ); px( C.red, dir > 0 ? x : 8 - x, y, 3, 1 ); }

	} ), 'x', - dir * RUN.board ) } );
	const boards = { 1: board( 1 ), [ - 1 ]: board( - 1 ) };
	let last = - 99;
	for ( const p of track.samples ) {

		if ( Math.abs( p.k ) < 1 / ( snow ? 85 : 13 ) || p.s - last < ( snow ? 15 : 4 ) ) continue;   // long bends on the piste
		const right = p.k < 0 ? 1 : - 1;   // the yaw angle decreases in right-hand corners
		if ( p.gap?.[ - right ] || track.noses.some( ( n ) => Math.hypot( n.x - p.x, n.z - p.z ) < 14 ) ) continue;
		last = p.s;
		const [ x, z ] = offset( p, - right * ( p.h + 1.8 ) );
		const m = add( boardGeo, boards[ right ] );
		m.position.set( x, p.y + 1.3, z );
		m.rotation.y = p.yaw + Math.PI - right * 0.75;
		if ( track.def.airfield && ! track.hasWall( p, 1 ) ) { m.rotation.set( - Math.PI / 2, m.rotation.y, 0, 'YXZ' ); m.position.y = - 0.06; m.scale.set( 1.5, 1.5, 1 ); }   // flat on the ground, to be driven over

	}

	// Chicane blocks: arrows point to the open side, icing on top
	for ( const b of track.blocks ) {

		const g = new THREE.Group(), tex = pixels( 11, 8, ( px ) => {

			px( C.yellow, 0, 0, 11, 8 );
			for ( let y = 0; y < 8; y ++ ) { const x = 3 + ( y < 4 ? y : 7 - y ); px( C.red, b.side < 0 ? x : 8 - x, y, 3, 1 ); }

		} );
		tex.repeat.set( Math.round( b.w / 2 ), 1 );
		run( tex, 'x', b.side * RUN.board );
		const core = new THREE.Mesh( new THREE.BoxGeometry( b.w, 2, 1.2 ), glow( 0.5, { map: tex } ) );
		core.position.y = 0.45;
		const icing = new THREE.Mesh( new THREE.BoxGeometry( b.w + 0.2, 0.3, 1.45 ), mat( { color: nature ? '#7a5638' : C.pink } ) );
		icing.position.y = 1.55;
		const drop = new THREE.Mesh( new THREE.IcosahedronGeometry( 0.6, 1 ), mat( { color: C.lime } ) );
		drop.position.set( b.side * ( b.w / 2 - 0.6 ), 2.05, 0 );
		g.add( core, icing );
		if ( ! nature ) g.add( drop );
		g.traverse( ( o ) => { o.castShadow = o.receiveShadow = true; } );
		g.position.set( b.x, b.y, b.z );
		g.rotation.y = b.yaw;
		scene.add( g );

	}

	// Squeezes: giant jawbreakers on both sides of where the road gets as narrow as one car
	for ( const w of track.def.widths || [] ) if ( w.width === SQUEEZE ) for ( const end of [ - 1, 1 ] ) {

		const s = track.onLeg( w ) + end * ( w.length / 2 - w.ease ), p = track.at( s ), size = 2.3;
		const layers = pixels( 32, 16, ( px ) => { [ C.white, C.red, C.yellow, C.white, C.blue, C.lime, C.white, C.pink ].forEach( ( c, y ) => px( c, 0, y * 2, 32, 2 ) ); for ( let i = 0; i < 26; i ++ ) px( C.white, rnd() * 32 | 0, rnd() * 16 | 0, 1, 1 ); } );
		for ( const side of [ - 1, 1 ] ) {

			const [ x, z ] = offset( p, side * ( track.halfAt( s ) + size + 0.7 ) );
			const m = new THREE.Mesh( new THREE.IcosahedronGeometry( size, 2 ), mat( { map: layers } ) );
			m.position.set( x, p.y + 1.3, z ); m.rotation.set( side * 0.5, p.yaw, side * 0.4 );
			m.castShadow = m.receiveShadow = true;
			scene.add( m );

		}

	}

	// Donut areas: a painted giant donut, plus two donuts to drive through
	for ( const A of track.arenas ) {

		const dough = '#e39a4e', icing = C[ A.icing ], bits = [ C.yellow, C.white, C.blue, C.lime, C.orange ];
		// Plain surface without a centre line, which would zigzag on the wide section
		const plain = grain( 64, 32, ( px, speck ) => { px( C.road, 0, 0, 64, 32 ); for ( let i = 0; i < 46; i ++ ) speck( i % 2 ? C.roadDark : C.roadLight, rnd() * 62 | 0, rnd() * 30 | 0, 1, 2 ); } );
		add( ribbon( track, A.s0 - 3, A.s1 + 3, 1.6, 0.03, 12 ), mat( { map: plain, flatShading: false } ), false );
		const p = track.at( A.s ), inner = A.rock + 1.4, outer = A.outer, paint = new THREE.Group();
		const disc = ( r0, r1, color, y ) => { const m = new THREE.Mesh( new THREE.RingGeometry( r0, r1, 40 ).rotateX( - Math.PI / 2 ), mat( { color } ) ); m.position.y = y; m.receiveShadow = true; paint.add( m ); };
		if ( ! spice ) disc( inner, outer, dough, 0.05 );   // spice.js bakes a pizza instead
		if ( ! spice ) disc( inner + 1.2, outer - 1.2, icing, 0.07 );
		if ( ! spice ) for ( let i = 0; i < 90 * ( outer ** 2 - inner ** 2 ) / 205; i ++ ) {

			const a = rnd() * Math.PI * 2, d = inner + 1.8 + rnd() * ( outer - inner - 3.6 ), m = new THREE.Mesh( new THREE.PlaneGeometry( 0.28, 1 ).rotateX( - Math.PI / 2 ), mat( { color: bits[ i % 5 ] } ) );
			m.position.set( Math.cos( a ) * d, 0.09, Math.sin( a ) * d ); m.rotation.y = rnd() * 3; m.receiveShadow = true;
			paint.add( m );

		}

		paint.position.set( p.x, p.y, p.z );
		scene.add( paint );

		// Rock candy boulder in the donut hole, with icing sugar on top
		if ( A.rock ) {

			const g = new THREE.IcosahedronGeometry( A.rock + 0.15, 2 ), v = g.attributes.position, seen = {};
			for ( let i = 0; i < v.count; i ++ ) {

				const k = [ v.getX( i ), v.getY( i ), v.getZ( i ) ].map( ( n ) => n.toFixed( 2 ) ).join(), f = seen[ k ] ??= 0.86 + rnd() * 0.24;
				v.setXYZ( i, v.getX( i ) * f, v.getY( i ) * f * 0.95, v.getZ( i ) * f );

			}

			g.computeVertexNormals();
			const n = g.attributes.normal, col = new Float32Array( v.count * 3 ), tones = ( spice ? [ '#d8301f', '#c92a1b', '#e5442c', '#b8241a' ] : [ '#8a5a3c', '#7a4a34', '#a06a44', '#6d3f3a' ] ).map( ( c ) => new THREE.Color( c ) ), sugar = new THREE.Color( spice ? '#4f9a34' : C.white );   // or a tomato
			for ( let i = 0; i < v.count; i += 3 ) { const c = n.getY( i ) > 0.62 ? sugar : tones[ rnd() * 4 | 0 ]; for ( let k = 0; k < 3; k ++ ) c.toArray( col, ( i + k ) * 3 ); }
			g.setAttribute( 'color', new THREE.BufferAttribute( col, 3 ) );
			const rock = add( g, mat( { vertexColors: true } ) );
			rock.position.set( p.x, p.y + 0.5, p.z );
			for ( const [ dx, dz, s ] of [ [ 2.9, 1.2, 0.22 ], [ - 2.6, 1.9, 0.17 ], [ 0.9, - 3.1, 0.2 ] ] ) { const m = add( g, rock.material ); m.position.set( p.x + dx * A.rock / 3, p.y + 0.15, p.z + dz * A.rock / 3 ); m.scale.setScalar( s ); m.rotation.y = dx; }

		}

		if ( ! spice ) for ( const s of [ A.s0 - 2, A.s1 + 2 ] ) {

			const q = track.at( s ), g = new THREE.Group(), R = track.halfAt( s ) + 3.4;
			g.add( new THREE.Mesh( new THREE.TorusGeometry( R, 1.9, 9, 26 ), mat( { color: dough } ) ), new THREE.Mesh( new THREE.TorusGeometry( R, 2.02, 9, 26 ).scale( 1, 1, 0.92 ).translate( 0, 0, - 0.28 ), mat( { color: icing } ) ) );
			for ( let i = 0; i < 60; i ++ ) {

				const a = rnd() * Math.PI * 2, b = ( rnd() - 0.5 ) * 2.2, m = new THREE.Mesh( new THREE.BoxGeometry( 0.22, 0.75, 0.22 ), mat( { color: bits[ i % 5 ] } ) );
				const ring = R + Math.sin( b ) * 2.05;
				m.position.set( Math.cos( a ) * ring, Math.sin( a ) * ring, - 0.3 - Math.cos( b ) * 1.9 ); m.rotation.set( rnd() * 0.5, 0, rnd() * 3 );
				g.add( m );

			}

			g.traverse( ( o ) => o.castShadow = true );
			g.position.set( q.x, q.y + 2.2, q.z ); g.rotation.y = q.yaw;
			scene.add( g );

		}

	}

	// Speed cameras: camera box on the right-hand edge and a measuring line on the road
	// The box stands a little behind the line and looks towards the car.
	const eyes = [];
	const flashes = track.traps.map( ( p ) => {

		const b = track.at( p.s + 7.5 ), g = new THREE.Group(), [ x, z ] = offset( b, track.halfAt( b.s ) + 1.5 ), foot = track.bowl ? rise( b, track.halfAt( b.s ) ) : b.y;
		const put = ( geo, m, px, py, pz ) => { const o = new THREE.Mesh( geo, m ); o.position.set( px, py, pz ); o.castShadow = true; g.add( o ); return o; };
		put( new THREE.CylinderGeometry( 0.16, 0.2, 2, 7 ), mat( { color: C.white } ), 0, 0.8, 0 );
		put( new THREE.BoxGeometry( 1, 1.3, 0.8 ), glow( 0.3, { color: C.yellow } ), 0, 2.3, 0 );
		put( new THREE.BoxGeometry( 1.12, 0.2, 0.92 ), mat( { color: C.pink } ), 0, 3, 0 );
		put( new THREE.CylinderGeometry( 0.27, 0.27, 0.2, 9 ).rotateX( Math.PI / 2 ), mat( { color: C.night } ), 0, 2.45, - 0.44 );
		put( new THREE.BoxGeometry( 0.6, 0.26, 0.1 ), new THREE.MeshBasicMaterial( { color: '#dffaff' } ), 0, 1.95, - 0.42 );
		const f = put( new THREE.IcosahedronGeometry( 1.1, 1 ), new THREE.MeshBasicMaterial( { color: '#ffffff', transparent: true, opacity: 0.85, fog: false } ), 0, 2, - 0.7 );
		f.castShadow = false; f.visible = false;
		g.position.set( x, foot, z );
		g.rotation.y = Math.atan2( x - p.x, z - p.z );   // the lens (-z) points at the measuring line
		eyes.push( [ x + ( p.x - x ) * 0.12, foot + 2.4, z + ( p.z - z ) * 0.12 ] );
		scene.add( g );
		add( ribbon( track, p.s - 0.6, p.s + 1.4, 0.6, 0.035, 2 ), mat( { map: pixels( 16, 2, ( px ) => { px( C.blue, 0, 0, 16, 2 ); for ( let i = 0; i < 16; i += 2 ) px( C.white, i, 0, 1, 2 ); } ), flatShading: false } ), false );
		return f;

	} );

	// Landscape
	const spots = ( track.wild?.ramps || [] ).flatMap( ( k ) => [ - 26, - 13, 4 ].map( ( d ) => [ k.x + Math.sin( k.yaw ) * d, k.z + Math.cos( k.yaw ) * d, 6 ] ) ), top =   // keep the run-ups clear
		 ( track.def.mountain?.height || 118 ) / 118;   // height zones grow with the mountain
	const roomy = track.def.forest ? 0.6 : hill ? 3 : track.def.school ? 6 : 0;   // the grass beside the road is to be driven on
	if ( track.def.pretzel ) { const [ x, z ] = track.def.pretzel; scene.add( buildPretzel( add, rnd, x, z ) ); spots.push( [ x, z, 14 ] ); }
	if ( track.bowl ) spots.push( ...reserved( track ) );
	if ( track.def.castle ) spots.push( [ ...track.def.castle, 34 ] );
	const free = ( x, z, r ) => track.inWater( x, z ) < - r - 2 && ! track.branches.some( ( { square: q } ) => { if ( ! q ) return false; const u = ( x - q.x ) * q.sin + ( z - q.z ) * q.cos, v = - ( x - q.x ) * q.cos + ( z - q.z ) * q.sin; return u > - r - 3 && u < q.length + r + 3 && v > - q.left - r - 3 && v < q.right + r + 3; } ) && track.samples.every( ( p, i ) => i % 3 || ( p.x - x ) ** 2 + ( p.z - z ) ** 2 > ( p.h + r + roomy + ( track.def.banks ? 2 + p.b * BANK : 0 ) ) ** 2 ) && spots.every( ( q ) => ( q[ 0 ] - x ) ** 2 + ( q[ 1 ] - z ) ** 2 > ( q[ 2 ] + r ) ** 2 );
	const yard = track.def.airfield?.fence;   // nothing grows within
	let grown = 0;
	const scatter = function* ( n, r, margin, parts, colors, scale, tilt = 0, zone = [ - 9, 999 ] ) {

		const share = hill ? n / crop : 0;   // on flat ground it takes no time worth mentioning

		if ( yard ) margin += 62;

		const at = [];
		if ( follow ) n = Math.round( n * track.length / 1200 );
		for ( let tries = 0; at.length < n && tries < n * 30; tries ++ ) {

			if ( tries % 8 === 0 ) yield rocky + ( 1 - rocky ) * ( grown + share * Math.max( at.length / n, tries / n / 30 ) );
			let x = box3.minX - margin + rnd() * ( box3.maxX - box3.minX + margin * 2 );
			let z = box3.minZ - margin + rnd() * ( box3.maxZ - box3.minZ + margin * 2 );
			if ( follow ) {   // left and right of the track instead of the whole box

				const p = track.samples[ rnd() * track.samples.length | 0 ];
				[ x, z ] = offset( p, ( rnd() < 0.5 ? - 1 : 1 ) * ( p.h + 2 + rnd() * ( 25 + margin * 2 ) ) );

			}

			const s = scale[ 0 ] + rnd() * ( scale[ 1 ] - scale[ 0 ] );
			if ( ! free( x, z, r * s + 1 ) ) continue;
			const lawn = track.stunt?.pitch?.yard;
			if ( lawn && x > lawn[ 0 ] - r * s - 2 && x < lawn[ 1 ] + r * s + 2 && z > lawn[ 2 ] - r * s - 2 && z < lawn[ 3 ] + r * s + 2 ) continue;
			if ( yard && x > yard[ 0 ] - r * s - 2 && x < yard[ 1 ] + r * s + 2 && z > yard[ 2 ] - r * s - 2 && z < yard[ 3 ] + r * s + 2 ) continue;
			let y = track.def.vale ? track.terrain( x, z )[ 0 ] : - 0.3;
			if ( hill ) {

				y = track.terrain( x, z )[ 0 ];
				const e = 2, dy = Math.max( Math.abs( track.terrain( x + e, z )[ 0 ] - y ), Math.abs( track.terrain( x, z + e )[ 0 ] - y ) );
				if ( dy / e > 0.8 || y < zone[ 0 ] * top || y > zone[ 1 ] * top ) continue;
				y -= dy * 0.4;

			}

			spots.push( [ x, z, r * s ] );
			at.push( [ x, z, s, rnd() * Math.PI * 2, colors[ rnd() * colors.length | 0 ], ( rnd() - 0.5 ) * tilt, y ] );

		}

		grown += share;
		const o = new THREE.Object3D();
		// Dense forest: split into tiles, only those in view are drawn
		const tiles = new Map(), TILE = 90;
		for ( const q of at ) { const key = track.def.forest ? Math.floor( q[ 0 ] / TILE ) + ',' + Math.floor( q[ 1 ] / TILE ) : ''; if ( ! tiles.has( key ) ) tiles.set( key, [] ); tiles.get( key ).push( q ); }
		for ( const at of tiles.values() ) for ( const { geo, material, tint } of parts ) {

			const m = new THREE.InstancedMesh( geo, material, at.length );
			at.forEach( ( [ x, z, s, ry, col, t, y ], i ) => {

				o.position.set( x, y, z ); o.scale.setScalar( s ); o.rotation.set( t, ry, t );
				o.updateMatrix(); m.setMatrixAt( i, o.matrix );
				if ( tint ) m.setColorAt( i, new THREE.Color( col ) );

			} );
			m.castShadow = m.receiveShadow = true;
			m.frustumCulled = !! track.def.forest;
			scene.add( m );

		}

	};

	let move = null, busy = null;
	const show = track.bowl ? buildSpeedway( track, scene, { add, mat, glow, pixels, grain, lettering, C, rnd, still } ) : null;
	if ( spice ) busy = yield* buildSpice( track, scene, add, scatter, rnd, pixels, grain, lettering );
	else if ( track.def.forest ) ridge = yield* buildForest( track, scene, add, scatter, rnd, bark );
	else if ( nature ) ridge = yield* buildWilderness( track, scene, add, scatter, rnd, bark );
	else if ( desert ) { oasis( track, scene, rnd ); yield* buildDesert( scatter ); }
	else if ( snow ) { move = yield* buildWinter( track, add, scatter, stripes ); move?.( 0 ); }
	else {

		const swirl = pixels( 32, 32, ( px ) => {

			for ( let y = 0; y < 32; y ++ ) for ( let x = 0; x < 32; x ++ ) {

				const dx = x - 15.5, dy = y - 15.5, a = Math.atan2( dy, dx ) / Math.PI + Math.hypot( dx, dy ) / 9;
				px( ( Math.floor( a * 3 ) & 1 ) ? '#ffffff' : '#9a9a9a', x, y );

			}

		} );
		const disc = new THREE.CylinderGeometry( 1.7, 1.7, 0.5, 14 ).rotateX( Math.PI / 2 ).translate( 0, 5, 0 );
		const stick = new THREE.CylinderGeometry( 0.16, 0.16, 4, 6 ).translate( 0, 2, 0 );
		const white = mat( { color: C.white } );
		const candy = [ C.pink, C.yellow, C.orange, C.blue, C.lime, C.red, '#c65bff' ];

		// Ice cream cones as distant mountains
		const cone = pixels( 16, 16, ( px ) => { px( '#ffb35c', 0, 0, 16, 16 ); for ( let i = 0; i < 16; i ++ ) { px( '#e8842e', i, i ); px( '#e8842e', 15 - i, i ); } } );
		cone.repeat.set( 10, 5 );
		yield* scatter( 16, 9, 110, [
			{ geo: new THREE.CylinderGeometry( 8, 5, 9, 12 ).translate( 0, 4.5, 0 ), material: mat( { map: cone } ) },
			{ geo: new THREE.IcosahedronGeometry( 8.6, 1 ).translate( 0, 12, 0 ), material: mat( {} ), tint: true },
			{ geo: new THREE.IcosahedronGeometry( 5.6, 1 ).translate( 0, 21, 0 ), material: white },
			{ geo: new THREE.IcosahedronGeometry( 1.7, 1 ).translate( 0, 27.5, 0 ), material: mat( { color: C.red } ) },
		], [ '#ff8fd0', '#8ff0d8', '#ffe88a', '#c9a0ff' ], [ 0.7, 1.7 ], 0, [ - 9, 0.5 ] );

		yield* scatter( 70, 1.8, 30, [ { geo: disc, material: mat( { map: swirl } ), tint: true }, { geo: stick, material: white } ], candy, [ 0.7, 1.4 ], 0.15, [ - 9, 40 ] );

		const cane = new THREE.TubeGeometry( new THREE.CatmullRomCurve3( [ [ 0, 0 ], [ 0, 3.2 ], [ 0.35, 4.1 ], [ 1.1, 4.4 ], [ 1.8, 4 ], [ 2, 3.2 ] ].map( ( [ x, y ] ) => new THREE.Vector3( x, y, 0 ) ) ), 14, 0.3, 6 );
		const caneTex = stripes.clone(); caneTex.repeat.set( 6, 1 );
		yield* scatter( 45, 1.6, 25, [ { geo: cane, material: mat( { map: caneTex } ) } ], candy, [ 0.7, 1.3 ], 0.2, [ - 9, 95 ] );

		const drop = new THREE.LatheGeometry( [ [ 0, 2 ], [ 0.6, 1.8 ], [ 0.95, 1.1 ], [ 1.25, 0 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ).reverse(), 9 );
		yield* scatter( 150, 1.3, 25, [ { geo: drop, material: mat( {} ), tint: true } ], candy, [ 0.4, 1.3 ], 0, [ - 9, 75 ] );

		if ( hill ) {

			// Dollops of cream in the snow and the cherry on the summit
			const swirlGeo = new THREE.LatheGeometry( [ [ 1.5, 0 ], [ 1.6, 0.5 ], [ 1.1, 0.8 ], [ 1.2, 1.2 ], [ 0.7, 1.6 ], [ 0.75, 1.9 ], [ 0, 2.8 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ), 9 );
			yield* scatter( 90, 1.7, 0, [ { geo: swirlGeo, material: mat( { color: C.white, side: THREE.DoubleSide } ) } ], candy, [ 0.5, 1.8 ], 0, [ 62, 999 ] );
			const end = track.at( track.length ), cx = end.x + Math.sin( end.yaw ) * 17, cz = end.z + Math.cos( end.yaw ) * 17;
			const put = ( geo, color, x, y, z, s ) => { const m = add( geo, mat( { color, side: THREE.DoubleSide } ) ); m.position.set( x, y, z ); m.scale.setScalar( s ); return m; };
			put( swirlGeo, C.white, cx, end.y - 5, cz, 8 );
			put( new THREE.IcosahedronGeometry( 7, 2 ), C.red, cx, end.y + 17, cz, 1 );
			put( new THREE.TubeGeometry( new THREE.CatmullRomCurve3( [ [ 0, 0, 0 ], [ 0.5, 5, 0 ], [ 3, 9, 1 ] ].map( ( v ) => new THREE.Vector3( ...v ) ) ), 8, 0.45, 6 ), C.lime, cx, end.y + 23, cz, 1 );

		}

	}

	clouds();
	const mist = track.def.mist ? new Mist( scene, track, rnd ) : null;

	return { sun, hemi, dome, aim, sky: C.sky, eyes, roads, byways, mist, flood: !! track.bowl, flash( i, on ) { if ( flashes[ i ] ) flashes[ i ].visible = on; }, update( dt, cars = [] ) {   // cars: [ { car, vehicle } ], for things that react to them

		busy?.( dt, cars, still );
		if ( ! still ) clock += dt;
		show?.( clock, cars );
		if ( still ) return;
		move?.( clock );
		float?.( clock, cars );
		mist?.update( clock );
		for ( const { tex, axis, speed, size } of running ) tex.offset[ axis ] = Math.floor( clock * speed * size ) / size % 1;

	}, follow: chase };

}

// Sugar dust (small cubes) and tyre marks
export class Effects {

	// many: multiple of dust and marks when several cars are driving
	constructor( scene, track, many = 1 ) {

		const { mark, dust } = palette( track );
		this.wet = track.water.length > 0;
		this.N = Math.round( 140 * many ); this.M = Math.round( 700 * many ); this.i = 0; this.j = 0;
		this.dust = new THREE.InstancedMesh( new THREE.BoxGeometry( 1, 1, 1 ), mat( {} ), this.N );
		this.marks = new THREE.InstancedMesh( new THREE.PlaneGeometry( 0.24, 1 ).rotateX( - Math.PI / 2 ), new THREE.MeshBasicMaterial( { color: mark, transparent: true, opacity: 0.55, depthWrite: false } ), this.M );
		this.p = Array.from( { length: this.N }, () => ( { life: 0 } ) );
		this.o = new THREE.Object3D();
		this.o.scale.setScalar( 0 ); this.o.updateMatrix();
		const c = this.colors = dust.map( ( x ) => new THREE.Color( x ) );
		this.water = [ '#1fb6ff', '#8fe2ff', '#e6faff' ].map( ( x ) => new THREE.Color( x ) );
		for ( let i = 0; i < this.N; i ++ ) { this.dust.setMatrixAt( i, this.o.matrix ); this.dust.setColorAt( i, c[ i % 4 ] ); }
		for ( let i = 0; i < this.M; i ++ ) this.marks.setMatrixAt( i, this.o.matrix );
		this.dust.frustumCulled = this.marks.frustumCulled = false;
		scene.add( this.dust, this.marks );

	}

	// wet: drops instead of sugar dust
	puff( x, y, z, power, wet = false ) {

		const r = () => Math.random() - 0.5, i = this.i % this.N;
		if ( this.wet ) { this.dust.setColorAt( i, wet ? this.water[ i % 3 ] : this.colors[ i % 4 ] ); this.dust.instanceColor.needsUpdate = true; }
		this.p[ this.i ++ % this.N ] = { x: x + r() * 0.3, y: y + 0.15, z: z + r() * 0.3, vx: r() * 2, vy: 0.8 + Math.random() * 1.6 * power, vz: r() * 2, life: 1, size: 0.16 + Math.random() * 0.26 * power };

	}

	// For the replay: the road without marks, and as it was again afterwards
	keep() { return { marks: this.marks.instanceMatrix.array.slice(), j: this.j }; }
	restore( { marks, j } ) { this.clear(); this.marks.instanceMatrix.array.set( marks ); this.j = j; }
	clear() {

		this.p.forEach( ( p ) => { p.life = 0; } );
		this.dust.instanceMatrix.array.fill( 0 ); this.marks.instanceMatrix.array.fill( 0 );
		this.dust.instanceMatrix.needsUpdate = this.marks.instanceMatrix.needsUpdate = true;

	}

	mark( x, y, z, yaw, len, pitch ) {

		const o = this.o;
		o.position.set( x, y + 0.055, z ); o.rotation.set( pitch, yaw, 0, 'YXZ' ); o.scale.set( 1, 1, len + 0.05 ); o.updateMatrix();
		this.marks.setMatrixAt( this.j ++ % this.M, o.matrix );
		this.marks.instanceMatrix.needsUpdate = true;

	}

	update( dt ) {

		const o = this.o;
		this.p.forEach( ( p, i ) => {

			if ( p.life <= 0 ) return;
			p.life -= dt * 1.7;
			p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= dt * 2;
			o.position.set( p.x, p.y, p.z ); o.rotation.set( p.life * 3, p.life * 4, 0 ); o.scale.setScalar( Math.max( 0, p.life ) * p.size ); o.updateMatrix();
			this.dust.setMatrixAt( i, o.matrix );

		} );
		this.dust.instanceMatrix.needsUpdate = true;

	}

}
