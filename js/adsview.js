// The advertising of a city on screen: what is on the billboards and neon signs. Where they hang is in ads.js.
// All brands are made up. Every picture lies in one of two atlases, so it takes two draw calls for all of them
import * as THREE from 'three';
import { ADS, ORDER } from './ads.js';

const W = 256, H = 128, COLS = 4;   // pixels of a billboard, billboards per row
const NW = 64, NH = 256;            // pixels of a neon sign
const NIGHT = '#2a1458', PINK = '#ff3fa4', YELLOW = '#ffe135', WHITE = '#fff6fb', MINT = '#7df0c0', BLUE = '#3f8cff', RED = '#e8203a', BROWN = '#7a4630', CAKE = '#f2b866', ORANGE = '#ff8a2b', BLACK = '#140a26';

// Tools for one picture. Round things are made of blocks, like everything else here
const kit = ( g ) => {

	const box = ( c, x, y, w, h ) => { g.fillStyle = c; g.fillRect( x, y, w, h ); };
	const blob = ( c, x, y, rx, ry = rx, p = 4 ) => { g.fillStyle = c; for ( let v = - ry; v < ry; v += p ) for ( let u = - rx; u < rx; u += p ) if ( ( ( u + p / 2 ) / rx ) ** 2 + ( ( v + p / 2 ) / ry ) ** 2 < 1 ) g.fillRect( x + u, y + v, p, p ); };
	const text = ( t, x, y, size, c, { edge = null, align = 'center', wide = W - 20, bold = 700 } = {} ) => {

		g.font = `${ bold } ${ size }px "Pixelify Sans", monospace`; g.textAlign = align; g.textBaseline = 'middle';
		if ( edge ) { g.strokeStyle = edge; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeText( t, x, y, wide ); }
		g.fillStyle = c; g.fillText( t, x, y, wide );

	};
	const donut = ( x, y, r, hole, icing = PINK ) => { blob( CAKE, x, y, r ); blob( icing, x, y, r - 4 ); blob( hole, x, y, r * 0.35 ); [ YELLOW, WHITE, MINT, BLUE ].forEach( ( c, i ) => box( c, x + Math.cos( i * 1.6 + 0.4 ) * r * 0.62 - 3, y + Math.sin( i * 1.6 + 0.4 ) * r * 0.62 - 2, 6, 4 ) ); };
	return { box, blob, text, donut };

};

// Twelve billboards of 256 × 128. The first two come more often, see ads.js
const BOARDS = [
	( { box, text, donut } ) => {   // the game itself

		box( '#6a3df0', 0, 0, W, H );
		for ( let i = 0; i < 8; i ++ ) box( i % 2 ? '#7d52ff' : '#6a3df0', 0, i * 16, W, 16 );
		donut( 30, 98, 22, '#6a3df0' ); donut( 226, 98, 22, '#6a3df0', YELLOW );
		text( 'DRIFTOPIA', W / 2, 46, 50, YELLOW, { edge: NIGHT } );
		text( 'Life is sweeter', W / 2, 86, 21, WHITE, { wide: 150 } ); text( 'sideways', W / 2, 107, 21, WHITE, { wide: 150 } );

	},
	( { box, blob, text } ) => {   // an energy drink

		box( '#27408f', 0, 0, W, H ); box( '#c9d2e6', 0, 0, W / 2, 86 ); box( '#27408f', W / 2, 0, W / 2, 86 );
		blob( RED, 60, 46, 40, 26 ); blob( RED, 100, 32, 18 );                                  // a bull that has had a few too many
		for ( const x of [ 32, 48, 72, 86 ] ) box( RED, x, 62, 8, 14 );
		box( WHITE, 84, 8, 6, 12 ); box( WHITE, 112, 8, 6, 12 ); box( RED, 16, 28, 8, 24 );
		blob( '#ff9ab0', 110, 38, 10, 8 ); box( BLACK, 106, 36, 3, 4 ); box( BLACK, 113, 36, 3, 4 ); box( BLACK, 94, 26, 8, 3 ); box( BLACK, 106, 26, 8, 3 );
		blob( '#ff5a70', 60, 54, 26, 14 );
		text( 'FED', 192, 28, 38, YELLOW, { wide: 110 } ); text( 'BULL', 192, 62, 38, YELLOW, { wide: 110 } );
		box( YELLOW, 0, 86, W, 42 ); text( 'gives you dings!', W / 2, 108, 27, RED );

	},
	( { box, text } ) => {   // butter biscuits

		box( '#fff0bd', 0, 0, W, H );
		for ( let i = 0; i < 9; i ++ ) { box( CAKE, 12 + i * 10, 14, 7, 6 ); box( CAKE, 12 + i * 10, 108, 7, 6 ); box( CAKE, 6, 20 + i * 10, 6, 7 ); box( CAKE, 101, 20 + i * 10, 6, 7 ); }
		box( CAKE, 12, 20, 89, 88 ); box( '#dd9a45', 20, 28, 73, 72 ); box( CAKE, 23, 31, 67, 66 );
		text( 'NIBBLE', 56, 54, 20, BROWN, { wide: 60 } ); text( 'NIZ', 56, 75, 20, BROWN, { wide: 60 } );
		text( 'Bites', 180, 34, 32, BROWN, { wide: 130 } ); text( 'back!', 180, 64, 32, BROWN, { wide: 130 } );
		text( 'Has 52 teeth', 180, 98, 19, RED, { wide: 132 } );

	},
	( { box, blob, text } ) => {   // the workshop

		box( MINT, 0, 0, W, H ); for ( let x = 0; x < W; x += 32 ) { box( YELLOW, x, 112, 16, 16 ); box( BLACK, x + 16, 112, 16, 16 ); }
		blob( WHITE, 38, 56, 28 ); box( RED, 32, 38, 12, 36 ); box( RED, 20, 50, 36, 12 );
		text( 'DENT &', 160, 30, 34, NIGHT, { wide: 170 } ); text( 'BREAKFAST', 160, 62, 34, NIGHT, { wide: 170 } ); text( 'Drive-thru repairs in 5 s', 128, 95, 19, NIGHT );

	},
	( { box, blob, text } ) => {   // tyres

		box( YELLOW, 0, 0, W, H ); blob( BLACK, 42, 64, 36 ); blob( '#c9d2e6', 42, 64, 18 ); blob( RED, 42, 64, 6 );
		text( 'SKIDELLI', 166, 42, 38, RED, { wide: 160 } ); text( 'No grip,', 166, 78, 22, BLACK, { wide: 160 } ); text( 'no worries', 166, 102, 22, BLACK, { wide: 160 } );

	},
	( { box, blob, text } ) => {   // insurance

		box( BLUE, 0, 0, W, H ); blob( WHITE, 128, 28, 44, 20 ); blob( BLACK, 112, 28, 8 ); blob( BLACK, 148, 28, 8 ); box( BLACK, 84, 20, 88, 5 );
		text( 'GETAWAY INSURANCE', W / 2, 70, 28, YELLOW ); text( 'We never saw you', W / 2, 102, 22, WHITE );

	},
	( { box, text } ) => {   // the police

		box( WHITE, 0, 0, W, H ); box( '#2f9e58', 0, 0, W, 34 ); box( BLUE, 14, 8, 24, 18 ); box( BLUE, 218, 8, 24, 18 ); box( WHITE, 22, 12, 6, 6 ); box( WHITE, 226, 12, 6, 6 );
		text( 'YOUR POLICE', W / 2, 18, 24, WHITE, { wide: 160 } ); text( 'Please slow down.', W / 2, 62, 27, NIGHT ); text( 'We would like to catch you.', W / 2, 98, 18, NIGHT );

	},
	( { box, donut, text } ) => {   // hotel

		box( '#ff9ad5', 0, 0, W, H ); donut( 42, 64, 34, '#ff9ad5', BROWN );
		text( 'DONUT', 164, 32, 38, NIGHT, { wide: 160 } ); text( 'DISTURB', 164, 66, 38, NIGHT, { wide: 160 } ); text( 'Hotel & hideout', 164, 102, 20, WHITE, { wide: 160, edge: PINK } );

	},
	( { box, text } ) => {   // fuel

		box( RED, 0, 0, W, H ); box( WHITE, 18, 22, 46, 88 ); box( BLACK, 25, 30, 32, 22 ); text( '99.9', 41, 41, 14, MINT, { wide: 30 } ); box( ORANGE, 25, 62, 32, 40 ); box( BLACK, 64, 40, 10, 5 ); box( BLACK, 70, 40, 5, 48 );
		text( 'SODA STOP', 164, 38, 32, YELLOW, { wide: 160 } ); text( 'Shake well', 164, 74, 23, WHITE, { wide: 160 } ); text( 'before driving', 164, 98, 23, WHITE, { wide: 160 } );

	},
	( { box, blob, text } ) => {   // sauce, greetings from the Gymkhana

		box( '#2f7d3a', 0, 0, W, H ); for ( let i = 0; i < 9; i ++ ) blob( RED, 24 + i * 5, 24 + i * 9, 14 - i, 10 ); box( MINT, 16, 8, 8, 10 );
		text( 'SALSA DIAVOLA', 162, 34, 26, YELLOW, { wide: 170 } ); text( 'Burns more', 162, 70, 24, WHITE, { wide: 170 } ); text( 'than rubber', 162, 97, 24, WHITE, { wide: 170 } );

	},
	( { box, donut, text } ) => {   // driving school

		box( ORANGE, 0, 0, W, H ); box( WHITE, 14, 22, 62, 62 ); text( 'L', 46, 54, 56, RED ); for ( let i = 0; i < 5; i ++ ) donut( 102 + i * 32, 108, 12, ORANGE, i % 2 ? PINK : BROWN );
		text( 'DONUT SCHOOL', 166, 34, 26, NIGHT, { wide: 160 } ); text( 'Going round in', 166, 63, 19, WHITE, { wide: 160 } ); text( 'circles since 2026', 166, 84, 19, WHITE, { wide: 160 } );

	},
	( { box, blob, text } ) => {   // dentist

		box( '#8fe3ff', 0, 0, W, H ); blob( WHITE, 44, 48, 30, 28 ); box( WHITE, 20, 56, 16, 40 ); box( WHITE, 52, 56, 16, 40 ); blob( BLACK, 34, 44, 4 ); blob( BLACK, 54, 44, 4 ); box( BLACK, 36, 58, 16, 4 );
		text( 'DR. MOLAR', 164, 34, 30, NIGHT, { wide: 160 } ); text( 'You live here?', 164, 72, 20, NIGHT, { wide: 160 } ); text( 'You need me.', 164, 98, 20, PINK, { wide: 160 } );

	},
];

// Neon signs, read from top to bottom: word, colour, colour of the frame
const NEONS = [ [ 'DRIFTOPIA', YELLOW, PINK ], [ 'FED BULL', '#ff5a6e', '#6fa0ff' ], [ 'DONUTS', PINK, YELLOW ], [ 'HOTEL', MINT, PINK ], [ 'PIZZA', ORANGE, MINT ], [ 'NITRO', '#6fd8ff', WHITE ], [ 'KARAOKE', '#d59aff', YELLOW ], [ 'OPEN 25 H', WHITE, RED ] ];

function neon( g, x, [ word, c, frame ], phase ) {

	g.save(); g.translate( x, 0 );
	const { box, text } = kit( g ), step = Math.min( 36, 224 / word.length );
	box( BLACK, 0, 0, NW, NH );
	// Bulbs around the edge, every other one is on
	for ( let i = 0, n = 0; i < NH; i += 12, n ++ ) for ( const e of [ 4, NW - 10 ] ) box( n % 2 === phase ? frame : '#4a3a66', e, i + 3, 6, 6 );
	// Letters wider than high, otherwise they are hard to read from the side
	const size = Math.min( 42, step * 1.4 ), broad = 1.2 * 42 / size;
	g.translate( NW / 2, 0 ); g.scale( broad, 1 );
	[ ...word ].forEach( ( l, i ) => text( l, 0, NH / 2 + ( i - ( word.length - 1 ) / 2 ) * step, size, c, { wide: 42 / broad } ) );
	g.restore();

}

function atlas( w, h, paint ) {

	const c = document.createElement( 'canvas' );
	c.width = w; c.height = h; paint( c.getContext( '2d' ) );
	const t = new THREE.CanvasTexture( c );
	t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
	t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
	return t;

}

// The giant sign: black on white, a different word on each side. Returns update( clock, truth ), truth: seen through the sunglasses
export function buildOrder( { x, z, yaw }, { scene, mat } ) {

	const { words, truths, every, wide, high, low, mast } = ORDER, all = [ ...words, ...truths ], n = all.length, group = new THREE.Group();
	const print = () => atlas( W, H * n, ( g ) => all.forEach( ( word, i ) => {

		g.fillStyle = '#f4f2ea'; g.fillRect( 0, i * H, W, H );
		g.fillStyle = '#0c0c0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 100px "Helvetica Neue", Helvetica, Arial, sans-serif';
		// Every word as wide as the board, but not higher than it
		const lines = word.split( '\n' ), most = lines.length > 1 ? 0.56 : 1;
		lines.forEach( ( line, j ) => {

			const k = Math.min( most, ( W - 24 ) / g.measureText( line ).width );
			g.save(); g.translate( W / 2, ( i + 0.53 + ( j - ( lines.length - 1 ) / 2 ) * 0.45 ) * H ); g.scale( k, Math.min( most, k * 1.5 ) ); g.fillText( line, 0, 0 ); g.restore();

		} );

	} ) );
	const dark = mat( { color: '#2b2b33' } ), block = ( w, h, d, y ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, d ), dark ); m.position.y = y; m.castShadow = m.receiveShadow = true; group.add( m ); };
	block( mast, low + 0.2, mast, low / 2 ); block( wide + 0.5, high + 0.5, 0.5, low + high / 2 );
	const faces = [ 0, 1 ].map( ( back ) => {

		const map = print(), geo = new THREE.PlaneGeometry( wide, high ), uv = geo.attributes.uv, m = mat( { map } );
		for ( let i = 0; i < uv.count; i ++ ) uv.setY( i, uv.getY( i ) / n );
		m.userData.glow = 0.9;   // see night.js
		const face = new THREE.Mesh( geo, m );
		face.position.set( 0, low + high / 2, back ? - 0.27 : 0.27 ); face.rotation.y = back * Math.PI;
		group.add( face );
		return map;

	} );
	group.position.set( x, 0, z ); group.rotation.y = yaw; scene.add( group );
	return ( clock, truth ) => faces.forEach( ( map, back ) => { const list = truth ? truths : words, i = ( Math.floor( clock / every ) + back * 2 ) % list.length; map.offset.y = 1 - ( i + 1 + ( truth ? words.length : 0 ) ) / n; } );

}

// Returns update( clock ): the bulbs run
export function buildAds( { boards, neons }, { add, mat } ) {

	const rows = Math.ceil( BOARDS.length / COLS );
	const print = atlas( W * COLS, H * rows, ( g ) => BOARDS.forEach( ( draw, i ) => {

		g.save(); g.translate( i % COLS * W, ( i / COLS | 0 ) * H ); g.beginPath(); g.rect( 0, 0, W, H ); g.clip();
		draw( kit( g ) );
		g.strokeStyle = NIGHT; g.lineWidth = 8; g.strokeRect( 0, 0, W, H );   // the frame, the edges of the box take their colour from it
		g.restore();

	} ) );
	const glass = atlas( NW * NEONS.length * 2, NH, ( g ) => { for ( const p of [ 0, 1 ] ) NEONS.forEach( ( s, i ) => neon( g, ( p * NEONS.length + i ) * NW, s, p ) ); } );

	const shape = () => ( { pos: [], uv: [] } );
	// A flat box: middle, half its width along r, thickness along n. Pictures on the sides named, the rest takes a dark spot
	const plate = ( o, [ x, z ], [ rx, rz ], [ nx, nz ], w, y0, y1, thick, [ u0, u1, v0, v1 ], both, dark ) => {

		const p = ( a, b, y ) => [ x + rx * a + nx * b, y, z + rz * a + nz * b ], a = w / 2, t = thick / 2;
		const quad = ( A, B, C, D, c ) => { o.pos.push( ...A, ...B, ...C, ...A, ...C, ...D ); const [ s, e, f, g ] = c || [ dark[ 0 ], dark[ 0 ], dark[ 1 ], dark[ 1 ] ]; o.uv.push( s, f, e, f, e, g, s, f, e, g, s, g ); };
		quad( p( - a, t, y0 ), p( a, t, y0 ), p( a, t, y1 ), p( - a, t, y1 ), [ u0, u1, v0, v1 ] );
		quad( p( a, - t, y0 ), p( - a, - t, y0 ), p( - a, - t, y1 ), p( a, - t, y1 ), both && [ u0, u1, v0, v1 ] );
		quad( p( a, t, y0 ), p( a, - t, y0 ), p( a, - t, y1 ), p( a, t, y1 ) ); quad( p( - a, - t, y0 ), p( - a, t, y0 ), p( - a, t, y1 ), p( - a, - t, y1 ) );
		quad( p( - a, t, y1 ), p( a, t, y1 ), p( a, - t, y1 ), p( - a, - t, y1 ) ); quad( p( - a, - t, y0 ), p( a, - t, y0 ), p( a, t, y0 ), p( - a, t, y0 ) );

	};
	const finish = ( o, map, glow ) => {

		const geo = new THREE.BufferGeometry(), m = mat( { map } );
		geo.setAttribute( 'position', new THREE.Float32BufferAttribute( o.pos, 3 ) ); geo.setAttribute( 'uv', new THREE.Float32BufferAttribute( o.uv, 2 ) ); geo.computeVertexNormals();
		m.userData.glow = glow;   // see night.js
		add( geo, m );

	};

	const flat = shape(), signs = shape();
	for ( const { x, z, y, yaw, w, h, n } of boards ) {

		const s = Math.sin( yaw ), c = Math.cos( yaw ), i = n % COLS, k = n / COLS | 0;
		plate( flat, [ x + s * 0.2, z + c * 0.2 ], [ c, - s ], [ s, c ], w, y, y + h, 0.3, [ i / COLS, ( i + 1 ) / COLS, 1 - ( k + 1 ) / rows, 1 - k / rows ], false, [ 1 / W / COLS, 1 - 1 / H / rows ] );

	}

	for ( const { x, z, y, yaw, w, h, n } of neons ) {

		// Across the wall, to be read from both ways along the street, on two brackets
		const s = Math.sin( yaw ), c = Math.cos( yaw ), m = ADS.neon.out + w / 2, k = NEONS.length * 2, dark = [ 1 / NW / k, 0.002 ];
		plate( signs, [ x + s * m, z + c * m ], [ s, c ], [ - c, s ], w, y, y + h, 0.3, [ n / k, ( n + 1 ) / k, 0, 1 ], true, dark );
		for ( const e of [ y + 0.5, y + h - 0.7 ] ) plate( signs, [ x + s * m / 2, z + c * m / 2 ], [ s, c ], [ - c, s ], m, e, e + 0.14, 0.14, [ dark[ 0 ], dark[ 0 ], dark[ 1 ], dark[ 1 ] ], false, dark );

	}

	finish( flat, print, 0.85 ); finish( signs, glass, 2.2 );
	return ( clock ) => { glass.offset.x = Math.floor( clock * 1.6 ) % 2 / 2; };

}
