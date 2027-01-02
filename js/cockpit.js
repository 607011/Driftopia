// What one sees of the car from the driver's seat (Chase.ride in view.js): bonnet, dashboard, steering wheel, gauges,
// pillars. For the vehicles in CABINS, all others are simply not there. Same measures as the bodies in cars.js:
// from the middle of the car on the ground, x to the left, z ahead.
import * as THREE from 'three';
import { BOOTHS } from './booths.js';
import { kit, disposeCar, bajaNose, cobraSkin, COBRA, mintSkin, MINT, acidSkin, ACID, imp, vineSkin, VINE, grapes, dumangoSkin, STEEL, mango, jawSkin, LOW, JAW, tube, twice, brick, BAJA } from './cars.js';

export const CABIN = {
	turn: 2.1,            // rad the steering wheel turns at full lock
	hand: 9,              // how quickly, per s
	needle: 14,           // how quickly the needles follow, per s
	sweep: [ 3.93, 4.71 ],   // rad, where a gauge begins (lower left) and how far round it goes
	wipe: [ 1.1, 1.75 ],  // s there and back, rad
	dice: [ 90, 5, 0.6 ], // pull back to the middle, damping, most they swing in rad
	live: 0.07,           // s between two pictures of a display
	glow: 0.1,            // how much the parts shine by themselves, as if lit by the gauges at night
	front: 0.1,           // the share of the depth in front of everything else, so that no rain falls inside
};

const { PI } = Math, ease = ( rate, dt ) => 1 - Math.exp( - rate * dt );

function picture( cv ) {

	const map = new THREE.CanvasTexture( cv );
	map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false;
	return map;

}

// A round gauge as a picture: a mark every `step`, figures at every `named`-th, red from `red` on. small: no figures but
// two letters at the ends. pale: a light face, plain: a black one without a ring, lit: glowing red from the edge
function dial( { most, step, named, red, unit, small, pale, plain, lit } ) {

	const N = small ? 48 : 96, cv = document.createElement( 'canvas' ), c = cv.getContext( '2d' ), [ from, round ] = CABIN.sweep;
	const disc = ( r, color ) => { c.fillStyle = color; c.beginPath(); c.arc( 0, 0, r, 0, 7 ); c.fill(); };
	cv.width = cv.height = N;
	c.translate( N / 2, N / 2 ); c.scale( N / 96, N / 96 );
	disc( 48, pale ? '#8d929b' : plain ? '#2b2c33' : '#d5dae4' ); disc( 43, pale ? '#e6e8ec' : small || plain ? '#0c0d14' : '#e0c4cc' ); if ( ! small && ! pale ) disc( 34, '#0c0d14' );
	if (lit) { const glow = c.createRadialGradient(0, 0, 10, 0, 0, 46); glow.addColorStop(0, '#0a0b0e'); glow.addColorStop(0.35, '#4a0a12'); glow.addColorStop(0.85, '#c8142a'); glow.addColorStop(1, '#ff4a4a'); disc(48, '#0a0b0e'); disc(46, glow); disc(13, '#0a0b0e'); }
	c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${ small ? 34 : 20 }px "Jersey 10", monospace`;
	for ( let i = 0; i * step <= most; i ++ ) {

		const at = i * step, a = from - round * at / most, x = Math.cos( a ), y = - Math.sin( a ), full = i % named === 0;
		c.strokeStyle = at >= red ? lit ? '#ffd23a' : '#ff2a3c' : ( small || plain || lit ) && ! pale ? '#f2f5ff' : '#1b1c25'; c.lineWidth = small ? 8 : full ? 5 : 3;
		c.beginPath(); c.moveTo( x * ( small ? 28 : 35 ), y * ( small ? 28 : 35 ) ); c.lineTo( x * 42, y * 42 ); c.stroke();
		c.fillStyle = pale ? '#1b1c25' : '#f2f5ff';
		if (lit) c.font = '700 15px "Jersey 10", monospace';
		if ( full && ! small ) c.fillText( at, x * ( lit ? 25 : 23 ), y * ( lit ? 25 : 23 ) );

	}
	c.fillStyle = pale ? '#5a5f6d' : small ? '#ffd23a' : lit ? '#f2f5ff' : '#9aa0ad'; if ( ! small ) c.font = '700 13px "Jersey 10", monospace'; c.fillText( unit, 0, small ? 24 : 32 );
	return picture( cv );

}

// Figures made of seven bars, from the left, h high. ghost: the bars that are off
const BARS = [ 0b1110111, 0b0100100, 0b1011101, 0b1101101, 0b0101110, 0b1101011, 0b1111011, 0b0100101, 0b1111111, 0b1101111 ];
function digits( c, text, x, y, h, color, ghost ) {

	const w = Math.round( h * 0.55 ), t = Math.max( 1, Math.round( h * 0.14 ) ), m = Math.round( ( h - t ) / 2 );
	const bars = [ [ t, 0, w - 2 * t, t ], [ 0, t, t, m - t ], [ w - t, t, t, m - t ], [ t, m, w - 2 * t, t ], [ 0, m + t, t, m - t ], [ w - t, m + t, t, m - t ], [ t, h - t, w - 2 * t, t ] ];
	[ ...String( text ) ].forEach( ( l, i ) => bars.forEach( ( [ a, b, p, q ], k ) => {

		const on = l !== ' ' && BARS[ l ] >> k & 1;
		if ( on || ghost ) { c.fillStyle = on ? color : ghost; c.fillRect( x + i * ( w + t ) + a, y + b, p, q ); }

	} ) );

}

// A row of n little fields, lit up to `share`. color( i / n )
function row( c, x, y, w, h, n, share, color ) {

	const step = w / n;
	for ( let i = 0; i < n; i ++ ) { c.globalAlpha = i < share * n - 0.01 ? 1 : 0.2; c.fillStyle = color( i / n ); c.fillRect( Math.round( x + i * step ), y, Math.max( 1, Math.floor( step ) - 1 ), h ); }
	c.globalAlpha = 1;

}

// What moves in a cabin, with its parts: wheel (turns about z), needles ({ hand, most, of }), figures, screen, leds, wipers, charm (what hangs from the mirror)
function fittings( k ) {

	const { box, add, body } = k, moving = { wheel: null, needles: [], leds: [], wipers: [], lives: [], scan: [], charm: null, figures: null, screen: null };
	const group = ( x, y, z, parent = body ) => { const g = new THREE.Group(); g.position.set( x, y, z ); parent.add( g ); return g; };

	return {
		moving, group,

		// lean: rad its top is tilted away from the driver. Returns the part that turns
		wheel( r, thick, x, y, z, lean, color, mark ) {

			const seat = group( x, y, z ), g = moving.wheel = group( 0, 0, 0, seat );
			seat.rotation.x = lean;
			add( new THREE.TorusGeometry( r, thick, 6, 22 ), color, 0, 0, 0, g );
			box( 0.012, thick * 2.1, thick * 2.1, 0, r, 0, mark, g );   // tells how far it is turned
			return g;

		},

		// A yoke instead: only the part that turns, up to lock in rad
		yoke( x, y, z, lean, lock ) {

			const seat = group( x, y, z ), g = moving.wheel = group( 0, 0, 0, seat );
			seat.rotation.x = lean; moving.lock = lock;
			return g;

		},

		// A display that is painted again all the time: draw( context, width, height, state )
		live( w, h, x, y, z, lean, draw, pixels = 900 ) {

			const cv = Object.assign( document.createElement( 'canvas' ), { width: Math.round( w * pixels ), height: Math.round( h * pixels ) } ), map = picture( cv ), m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' ); m.material.map = map;
			moving.lives.push( { c: cv.getContext( '2d' ), map, draw } );
			return m;

		},

		// of( state ): what it shows, from 0 to most
		gauge( r, x, y, z, lean, scale, of ) {

			const g = group( x, y, z );
			g.rotation.set( - lean, PI, 0, 'YXZ' );   // faces the driver
			const face = add( new THREE.CircleGeometry( r, 20 ), '#ffffff', 0, 0, 0, g, true );
			face.material.map = dial( scale );
			const hand = group( 0, 0, 0.003, g );
			box( r * 0.86, r * ( scale.small ? 0.16 : 0.09 ), 0.002, r * 0.33, 0, 0, scale.lit ? '#f2f5ff' : '#ff3b30', hand, true );
			add( new THREE.CircleGeometry( r * 0.2, 8 ), '#3a3c48', 0, 0, 0.005, g, true );
			moving.needles.push( { hand, most: scale.most, of, at: 0 } );

		},

		// The speed in figures. gears: with the lever of an automatic below. back: colour of the display
		figures( w, h, x, y, z, lean, ink, gears = true, back = '#0c0d13' ) {

			const cv = Object.assign( document.createElement( 'canvas' ), { width: 72, height: 64 } ), map = picture( cv ), m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' ); m.material.map = map;
			moving.figures = { c: cv.getContext( '2d' ), map, ink, gears, back, shown: '' };

		},

		// Sat nav: whatever is on the canvas called `nav`
		screen( w, h, x, y, z, lean ) {

			const m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' );
			moving.screen = { m, shape: w / h, cv: Object.assign( document.createElement( 'canvas' ), w > h ? { width: 160, height: 116 } : { width: 120, height: 160 } ), wait: 0 };
			m.material.map = moving.screen.map = picture( moving.screen.cv );

		},

		// Something painted: draw( context, width, height ) at pixels per m
		sticker( w, h, x, y, z, lean, draw, pixels = 700 ) {

			const cv = Object.assign( document.createElement( 'canvas' ), { width: Math.round( w * pixels ), height: Math.round( h * pixels ) } );
			draw( cv.getContext( '2d' ), cv.width, cv.height );
			const m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' ); Object.assign( m.material, { map: picture( cv ), transparent: true, alphaTest: 0.5 } );
			return m;

		},

		// A row of little lights for the nitro
		leds( n, x, y, z, gap, on, off ) { for ( let i = 0; i < n; i ++ ) moving.leds.push( { m: box( gap * 0.7, 0.009, 0.006, x - ( i - ( n - 1 ) / 2 ) * gap, y, z, off, body, true ), on, off, from: ( i + 0.3 ) / n } ); },

		// tilt: rad the windscreen leans back
		wiper( x, y, z, length, tilt ) {

			const pane = group( x, y, z ), arm = group( 0, 0, 0, pane );
			pane.rotation.x = - tilt;
			box( length, 0.012, 0.008, - length / 2, 0, 0, '#0b0b10', arm );
			box( length * 0.72, 0.02, 0.008, - length * 0.62, 0.008, 0, '#1c1d25', arm );
			moving.wipers.push( arm );

		},

		dice( x, y, z, one, two ) {

			const g = moving.charm = group( x, y, z );
			for ( const [ s, long, color ] of [ [ 1, 0.085, one ], [ - 1, 0.11, two ] ] ) {

				box( 0.003, long, 0.003, s * 0.013, - long / 2, 0, '#f2e9ff', g );
				const d = group( s * 0.016, - long - 0.016, 0, g ); d.rotation.set( 0.3 * s, 0.5 * s, 0.2 );
				box( 0.032, 0.032, 0.032, 0, 0, 0, color, d );
				for ( const [ a, b ] of [ [ - 0.008, 0.008 ], [ 0.008, - 0.008 ], [ 0, 0 ] ] ) box( 0.007, 0.007, 0.034, a, b, 0, '#fff6fb', d );

			}
			g.userData = { side: 0, fore: 0, vs: 0, vf: 0, pace: 0 };

		},

		// An air freshener on a loop of string: only its outline, no writing (the user's wish)
		tree( x, y, z, color ) {

			const g = moving.charm = group( x, y, z ), t = group( 0, - 0.026, 0, g );
			for ( const s of [ - 1, 1 ] ) box( 0.002, 0.03, 0.002, s * 0.004, - 0.014, 0, '#d9b526', g ).rotation.z = s * 0.28;
			const half = [ [ 0, 0 ], [ 4, 2 ], [ 8, 14 ], [ 19, 24 ], [ 20, 29 ], [ 11, 31 ], [ 17, 40 ], [ 31, 48 ], [ 32, 54 ], [ 19, 56 ], [ 26, 64 ], [ 42, 71 ], [ 43, 77 ], [ 28, 79 ], [ 36, 87 ], [ 50, 93 ], [ 51, 100 ], [ 44, 103 ], [ 24, 102 ], [ 12, 108 ], [ 12, 118 ], [ 31, 121 ], [ 31, 144 ] ];
			const line = [ ...half, ...half.slice( 1 ).reverse().map( ( [ a, b ] ) => [ - a, b ] ) ].map( ( [ a, b ] ) => new THREE.Vector2( a * 0.00085, - b * 0.00085 ) );
			add( new THREE.ExtrudeGeometry( new THREE.Shape( line ), { depth: 0.004, bevelEnabled: false } ), color, 0, 0, - 0.002, t );
			t.rotation.y = 0.35;   // a little towards the driver
			g.userData = { side: 0, fore: 0, vs: 0, vf: 0, pace: 0 };

		},

		// An air freshener as well, but a moose, sawn out of wood by the user: outline, eye and cuts after a photo of it
		moose( x, y, z, color, size = 0.00053 ) {

			const g = moving.charm = group( x, y, z ), m = group( 0, - 0.024, 0, g ), at = ( [ a, b ] ) => new THREE.Vector2( a * size, - b * size );
			box( 0.0018, 0.026, 0.0018, 0, - 0.012, 0, '#f2e9ff', g );   // the thread
			const shape = new THREE.Shape( [ [ 60, 0 ], [ 66, 4 ], [ 67, 15 ], [ 65, 22 ], [ 60, 25 ], [ 52, 24 ], [ 44, 26 ], [ 41, 28 ], [ 42, 32 ], [ 51, 36 ], [ 62, 40 ], [ 71, 45 ], [ 76, 51 ], [ 78, 60 ], [ 78, 68 ], [ 77, 78 ], [ 74, 85 ], [ 70, 88 ], [ 64, 87 ], [ 62, 82 ], [ 57, 83 ], [ 52, 83 ], [ 48, 78 ], [ 46, 81 ], [ 40, 82 ], [ 36, 80 ], [ 36, 88 ], [ 34, 94 ], [ 29, 98 ], [ 23, 102 ], [ 18, 108 ], [ 16, 116 ], [ 18, 124 ], [ 22, 131 ], [ 24, 138 ], [ 24, 143 ], [ 1, 144 ], [ - 1, 137 ], [ - 2, 129 ], [ - 1, 120 ], [ - 2, 112 ], [ - 5, 106 ], [ - 13, 102 ], [ - 21, 96 ], [ - 28, 94 ], [ - 34, 98 ], [ - 39, 104 ], [ - 46, 108 ], [ - 50, 113 ], [ - 51, 119 ], [ - 48, 126 ], [ - 44, 132 ], [ - 41, 138 ], [ - 40, 145 ], [ - 67, 146 ], [ - 69, 135 ], [ - 69, 120 ], [ - 66, 107 ], [ - 67, 95 ], [ - 70, 85 ], [ - 72, 75 ], [ - 70, 67 ], [ - 66, 60 ], [ - 59, 57 ], [ - 47, 55 ], [ - 34, 54 ], [ - 23, 51 ], [ - 16, 48 ], [ - 12, 45 ], [ - 23, 37 ], [ - 34, 28 ], [ - 45, 22 ], [ - 53, 19 ], [ - 59, 14 ], [ - 62, 7 ], [ - 60, 2 ], [ - 54, - 1 ], [ - 47, 0 ], [ - 42, 5 ], [ - 37, 9 ], [ - 33, 8 ], [ - 30, 4 ], [ - 24, 3 ], [ - 19, 6 ], [ - 14, 11 ], [ - 10, 13 ], [ - 7, 10 ], [ - 7, 4 ], [ - 4, 0 ], [ 2, 0 ], [ 7, 4 ], [ 13, 10 ], [ 20, 14 ], [ 26, 16 ], [ 30, 12 ], [ 33, 4 ], [ 37, - 1 ], [ 42, 0 ], [ 47, 5 ], [ 52, 8 ], [ 56, 4 ] ].map( at ) );
			const eye = at( [ 35, 44 ] ); shape.holes.push( new THREE.Path().absarc( eye.x, eye.y, size * 4.2, 0, PI * 2 ) );
			add( new THREE.ExtrudeGeometry( shape, { depth: 0.008, bevelEnabled: false, curveSegments: 5 } ), color, 0, 0, - 0.004, m );
			for ( const [ a, b ] of [ [ [ 14, 50 ], [ - 11, 45 ] ], [ [ 63, 64 ], [ 62, 81 ] ], [ [ 48, 66 ], [ 49, 78 ] ], [ [ 33, 70 ], [ 36, 79 ] ] ].map( ( c ) => c.map( at ) ) ) { const d = b.clone().sub( a ); box( d.length(), 0.0014, 0.0086, ( a.x + b.x ) / 2, ( a.y + b.y ) / 2, 0, '#08301c', m ).rotation.z = Math.atan2( d.y, d.x ); }
			m.rotation.y = 0.3;
			g.userData = { side: 0, fore: 0, vs: 0, vf: 0, pace: 0 };

		},
	};

}

const CABINS = {

	...BOOTHS,   // the blocky ones, and the marmelade

	// After photos from the user, a surprise: the talking car of the year 2000 from the television, all edges. Black, two clusters full of red, yellow and green, between them
	// the voice, a yoke with two handles, two monitors (one shows the small map), switches overhead, and a red light that runs to and fro on the bonnet
	buggy( { box, slab, gloss, bundle, plate }, { yoke, live, screen, moving, wiper, moose } ) {

		const X = 0.2, red = '#ff2f4e', white = '#fff6fb', d = '#08080c', black = '#15161c', soft = '#20222b', edge = '#3a3d4a', lit = '#ff2030', amber = '#ffc21f', green = '#35d060', lean = 0.3;
		const shiny = ( m ) => gloss( m, '#aab4d0', 30 ), font = ( h ) => `700 ${ h }px "Jersey 10", monospace`;
		const heat = ( u ) => u < 0.55 ? green : u < 0.78 ? amber : lit;
		// The bonnet, as on the outside, with the running light at its end
		box( 0.9, 0.16, 0.25, 0, 0.68, 0.825, red ); box( 0.28, 0.02, 0.26, 0, 0.77, 0.83, white ); box( 1.05, 0.34, 0.1, 0, 0.45, 0.95, red );
		box( 0.5, 0.022, 0.03, 0, 0.784, 0.93, d );
		for ( let i = 0; i < 10; i ++ ) moving.scan.push( box( 0.042, 0.018, 0.012, 0.207 - i * 0.046, 0.788, 0.912, '#3a0810', undefined, true ) );
		box( 1.1, 0.02, 1.2, 0, 0.3, 0, d );
		wiper( 0.46, 0.83, 0.68, 0.4, 0.8 ); wiper( 0.02, 0.83, 0.68, 0.4, 0.8 );

		// Dashboard: one long wedge with a sharp lip, below it the panel, kinked
		shiny( slab( 1.14, [ [ 0.7, 0.79 ], [ 0.42, 0.934 ], [ 0.4, 0.93 ], [ 0.402, 0.922 ], [ 0.438, 0.912 ], [ 0.392, 0.76 ], [ 0.392, 0.3 ], [ 0.7, 0.3 ] ], black ) );
		box( 1.14, 0.003, 0.003, 0, 0.9335, 0.415, edge );
		const at = ( y ) => 0.434 - ( 0.9 - y ) * 0.31;   // the front of the panel at this height
		const panel = ( w, h, x, y, out, color, top = w, slip = 0 ) => { const m = plate( [ [ - w / 2, - h / 2 ], [ slip - top / 2, h / 2 ], [ slip + top / 2, h / 2 ], [ w / 2, - h / 2 ] ], 0, color, 0.004 ); m.position.set( x, y, at( y ) - out ); m.rotation.x = lean; return m; };
		// Walls between the parts of the panel, leaning outwards
		for ( const x of [ 0.508, - 0.133, - 0.43 ] ) shiny( slab( 0.012, [ [ 0.48, 0.92 ], [ 0.402, 0.924 ], [ 0.38, 0.772 ], [ 0.48, 0.76 ] ], soft, x ) );
		shiny( slab( 1.14, [ [ 0.48, 0.786 ], [ 0.396, 0.786 ], [ 0.38, 0.774 ], [ 0.388, 0.73 ], [ 0.48, 0.73 ] ], soft ) );

		const word = ( c, text, x, y, color, h = 9 ) => { c.fillStyle = color; c.font = font( h ); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText( text, x, y ); };
		const dark = ( c, w, h ) => { c.fillStyle = '#07070b'; c.fillRect( 0, 0, w, h ); c.fillStyle = '#16171f'; for ( let x = 0; x < w; x += 9 ) c.fillRect( x, 0, 1, h ); };
		// Left: engine speed as a row of lights, speed, gear up or down, and the way driven so far
		live( 0.21, 0.108, 0.396, 0.848, at( 0.848 ) - 0.005, lean, ( c, w, h, o ) => {

			dark( c, w, h );
			row( c, 6, 5, w - 12, 9, 26, o.rpm / 6500, heat );
			digits( c, String( Math.round( o.rpm / 10 ) * 10 ).padStart( 4 ), 7, 23, 16, amber, '#2a2208' ); word( c, 'RPM', 7, 41, '#c9a040' );
			digits( c, String( Math.min( 999, Math.round( o.kmh ) ) ).padStart( 3 ), 72, 21, 38, lit, '#2c090d' ); word( c, 'km/h', 154, 50, lit );
			row( c, 154, 22, 28, 7, 4, o.kmh / 300, heat ); row( c, 154, 32, 28, 7, 4, o.kmh / 200, heat );
			[ [ 'GAS', o.gas > 0, green ], [ 'BRK', o.brake, lit ], [ 'REV', o.gas < 0 && ! o.brake, amber ], [ 'SLIP', o.slip > 0.25, amber ], [ 'YUM', o.boost, '#ff5fd0' ] ].forEach( ( [ name, on, color ], i ) => {

				c.fillStyle = on ? color : '#23242e'; c.fillRect( 6 + i * 36, 64, 33, 11 );
				word( c, name, 11 + i * 36, 65, on ? '#08080c' : '#6d7080' );

			} );
			digits( c, String( Math.floor( o.way ) % 1e8 ).padStart( 8, '0' ), 7, 80, 13, lit ); word( c, 'metres', 90, 82, lit );
			row( c, 130, 82, w - 137, 9, 8, o.heat, heat );

		} );
		// Right: the nitro as an arc of lights, and four bars
		live( 0.234, 0.108, - 0.009, 0.848, at( 0.848 ) - 0.005, lean, ( c, w, h, o ) => {

			dark( c, w, h );
			for ( let i = 0; i < 22; i ++ ) {

				const u = i / 21, a = PI - u * PI / 2;
				c.save(); c.translate( 104 + Math.cos( a ) * 96, 58 - Math.sin( a ) * 48 ); c.rotate( u * 0.9 - 0.9 );
				c.globalAlpha = u <= o.nitro && o.nitro > 0.01 ? 1 : 0.2; c.fillStyle = u < 0.2 ? lit : u < 0.45 ? amber : green; c.fillRect( - 2, - 5, 5, 11 ); c.restore();

			}
			digits( c, String( Math.round( o.nitro * 100 ) ).padStart( 3 ), 44, 28, 28, o.boost ? '#ff5fd0' : lit, '#2c090d' );
			word( c, 'TURBO SUGAR', 12, 62, o.boost ? '#ff5fd0' : amber );
			[ [ 'HEAT', o.heat ], [ 'GAS', Math.abs( o.gas ) ], [ 'SLIP', Math.min( 1, o.slip ) ], [ 'PACE', o.kmh / 300 ] ].forEach( ( [ name, share ], i ) => { word( c, name, 116, 7 + i * 16, '#d8dae6' ); row( c, 146, 8 + i * 16, w - 152, 8, 10, share, heat ); } );
			// A trace of the road, as if it was measuring something important
			for ( let i = 0; i < 40; i ++ ) { const y = 86 - Math.sin( i * 0.7 + o.time * 9 ) * Math.sin( i * 0.23 - o.time * 3 ) * ( 1 + 7 * Math.min( 1, o.kmh / 150 ) ); c.fillStyle = i % 8 ? green : amber; c.fillRect( 8 + i * 5, Math.round( y ), 4, 3 ); }

		} );
		// The voice beside them: it chats now and then, and shouts on nitro. Below it says how the car is being driven
		const V = - 0.182;
		shiny( slab( 0.076, [ [ 0.46, 0.94 ], [ 0.41, 0.952 ], [ 0.387, 0.945 ], [ 0.332, 0.768 ], [ 0.46, 0.75 ] ], d, V ) );
		live( 0.066, 0.138, V, 0.86, 0.358, 0.301, ( c, w, h, o ) => {

			dark( c, w, h );
			const talk = o.boost ? 1 : Math.max( 0, Math.sin( o.time * 0.9 ) + 0.1 ) * 0.8, loud = talk * ( 0.35 + 0.65 * Math.abs( Math.sin( o.time * 13 ) * Math.sin( o.time * 7.3 ) ) );
			for ( const [ i, k ] of [ [ - 1, 0.65 ], [ 0, 1 ], [ 1, 0.65 ] ] ) for ( let j = - 8; j <= 8; j ++ ) { c.fillStyle = Math.abs( j ) <= loud * k * 8.5 - 0.2 ? lit : '#30090e'; c.fillRect( Math.round( w / 2 ) - 5 + i * 13, 46 + j * 5, 10, 4 ); }
			for ( let i = 0; i < 4; i ++ ) for ( const s of [ 0, 1 ] ) { c.fillStyle = i < 2 ? amber : lit; c.globalAlpha = ( Math.floor( o.time * 1.5 ) + i * 3 + s * 5 ) % 7 ? 1 : 0.35; c.fillRect( s ? w - 14 : 3, 8 + i * 20, 11, 15 ); c.globalAlpha = 1; }
			const mode = o.boost ? 2 : o.kmh > 110 ? 1 : 0;
			[ [ 'CRUISE', green ], [ 'HURRY', amber ], [ 'PURSUIT', lit ] ].forEach( ( [ name, color ], i ) => { const on = i === mode; c.fillStyle = on ? color : '#23242e'; c.fillRect( 4, 94 + i * 15, w - 8, 13 ); c.fillStyle = on ? d : '#6d7080'; c.font = font( 12 ); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText( name, w / 2, 101 + i * 15 ); } );

		}, 1100 );
		bundle( [ - 1, 0, 1 ].map( ( i ) => brick( 0.018, 0.007, 0.02, V + i * 0.022, 0.954, 0.402, - 0.2 ) ), amber, undefined, true );   // lights on top

		// Two monitors: the small map, and what the car has to say, right in front of the driver above the yoke (the user's wish)
		shiny( panel( 0.152, 0.116, - 0.345, 0.846, 0.012, soft, 0.142 ) ); panel( 0.132, 0.1, - 0.345, 0.846, 0.015, d );
		shiny( slab( 0.17, [ [ 0.46, 0.925 ], [ 0.41, 0.937 ], [ 0.386, 0.931 ], [ 0.339, 0.778 ], [ 0.46, 0.76 ] ], soft, X ) );
		screen( 0.122, 0.0885, - 0.345, 0.846, at( 0.846 ) - 0.018, lean );
		live( 0.15, 0.1088, X, 0.868, 0.3625, 0.301, ( c, w, h, o ) => {

			// In a race it reads the pace notes, elsewhere it has its say about what happens, in between it chats
			if ( o.note && ! o.note.say ) { readOut( c, w, h, o, font ); return; }
			c.fillStyle = '#16306e'; c.fillRect( 0, 0, w, h ); c.fillStyle = '#1b3a80'; for ( let y = 0; y < h; y += 4 ) c.fillRect( 0, y, w, 2 );
			const say = o.note?.say ?? ( o.boost ? [ 'HOLD ON', 'TO YOUR', 'TEETH!' ] : o.slip > 0.4 ? [ 'I SAW', 'THAT.', 'NICE.' ] : o.kmh < 5 ? [ 'HELLO,', 'SUGAR.', 'DRIVE?' ] : o.nitro < 0.05 ? [ 'OUT OF', 'FIZZ.' ] : o.kmh > 160 ? [ 'FASTER', 'THAN MY', 'LAWYER' ] : [ 'ALL', 'SWEETS', 'OK' ] );
			c.font = font( 19 ); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#d8f0ff'; say.forEach( ( line, i ) => c.fillText( line, 9, 6 + i * 20, w - 14 ) );
			if ( o.time * 2 % 2 < 1 ) c.fillRect( 9, h - 11, 9, 4 );

		}, 732 );
		// Switches below, some of them lit
		const keys = ( from, n, gap, w, color ) => bundle( Array.from( { length: n }, ( _, i ) => brick( w, 0.018, 0.008, from - i * gap, 0.78, 0.386, 0.9 ) ), color, undefined, true );
		keys( - 0.29, 4, 0.036, 0.026, lit ); keys( 0.05, 5, 0.022, 0.016, amber ); keys( - 0.07, 5, 0.022, 0.016, green ); keys( 0.455, 4, 0.026, 0.018, lit ); keys( 0.35, 3, 0.026, 0.018, amber );

		// The yoke: a kinked beam with two handles, and buttons on their heads. In the middle a wrapped sweet
		const w = yoke( X, 0.815, 0.215, 0.42, 0.85 );
		const part = ( points, z, color, depth ) => { const m = plate( points, z, color, depth ); w.add( m ); return shiny( m ); };
		part( [ [ - 0.135, - 0.05 ], [ - 0.15, - 0.012 ], [ - 0.06, 0.03 ], [ - 0.034, 0.05 ], [ 0.034, 0.05 ], [ 0.06, 0.03 ], [ 0.15, - 0.012 ], [ 0.135, - 0.05 ] ], - 0.01, black, 0.03 );
		part( [ [ - 0.022, - 0.045 ], [ - 0.028, 0.044 ], [ 0.028, 0.044 ], [ 0.022, - 0.045 ] ], - 0.018, soft, 0.01 );
		for ( const s of [ - 1, 1 ] ) {

			const flip = ( p ) => s > 0 ? p : p.map( ( [ x, y ] ) => [ - x, y ] );
			part( flip( [ [ 0.128, - 0.075 ], [ 0.142, 0.085 ], [ 0.152, 0.1 ], [ 0.186, 0.1 ], [ 0.176, - 0.06 ], [ 0.16, - 0.08 ] ] ), - 0.026, '#1d1f28', 0.036 );
			part( flip( [ [ 0.14, 0.03 ], [ 0.144, 0.092 ], [ 0.184, 0.092 ], [ 0.18, 0.03 ] ] ), - 0.031, soft, 0.006 );
			const cap = ( rows, side, color ) => bundle( rows.map( ( i ) => brick( 0.0135, 0.0095, 0.004, s * 0.1625 + side * 0.0085, 0.082 - i * 0.0125, - 0.033 ) ), color, w, true );
			cap( [ 0, 3 ], 1, lit ); cap( [ 1, 2 ], 1, green ); cap( [ 0, 2 ], - 1, lit ); cap( [ 1 ], - 1, green ); cap( [ 3 ], - 1, amber );

		}
		box( 0.24, 0.003, 0.003, 0, - 0.043, - 0.012, edge, w );
		const sweet = ( points, color, z ) => { const m = plate( points.map( ( [ x, y ] ) => [ x * 0.0011, y * 0.0011 + 0.012 ] ), z, color, 0.004 ); m.material.emissive?.set( color ); w.add( m ); };
		sweet( [ [ - 11, 0 ], [ - 6, 10 ], [ 6, 10 ], [ 11, 0 ], [ 6, - 10 ], [ - 6, - 10 ] ], lit, - 0.023 );
		for ( const s of [ - 1, 1 ] ) sweet( [ [ s * 10, 0 ], [ s * 21, 9 ], [ s * 21, - 9 ] ], '#ff7a86', - 0.022 );
		box( 0.06, 0.05, 0.16, X, 0.8, 0.32, black ).rotation.x = 0.35;   // column

		// Around it: black pillars with a red outside, doors, mirrors, and the switches overhead
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.03, [ [ 0.72, 0.79 ], [ 0.65, 0.8 ], [ 0.146, 1.357 ], [ 0.226, 1.357 ] ], black, s * 0.55 ); slab( 0.02, [ [ 0.73, 0.79 ], [ 0.67, 0.8 ], [ 0.176, 1.357 ], [ 0.246, 1.357 ] ], red, s * 0.575 );
			box( 0.07, 0.04, 1.2, s * 0.6, 0.8, - 0.18, black ); box( 0.05, 0.5, 1.2, s * 0.61, 0.54, - 0.18, soft ); box( 0.006, 0.006, 0.9, s * 0.563, 0.79, - 0.1, lit, undefined, true );
			box( 0.09, 0.025, 0.04, s * 0.65, 0.84, 0.4, d ); box( 0.15, 0.09, 0.07, s * 0.74, 0.88, 0.4, red ); box( 0.13, 0.072, 0.006, s * 0.74, 0.88, 0.362, '#9fc4e8' );

		}
		box( 1.14, 0.03, 0.14, 0, 1.36, 0.2, black );
		shiny( slab( 0.34, [ [ 0.27, 1.355 ], [ 0.25, 1.32 ], [ 0.14, 1.3 ], [ 0.1, 1.355 ] ], soft, 0.0 ) );
		const lamps = ( color, list ) => bundle( list.map( ( i ) => brick( 0.026, 0.004, 0.034, 0.133 - i * 0.038, 1.3075, 0.2, - 0.18 ) ), color, undefined, true );
		lamps( lit, [ 0, 3, 6, 7 ] ); lamps( amber, [ 1, 4 ] ); lamps( '#4aa0ff', [ 2 ] ); lamps( white, [ 5 ] );
		box( 0.15, 0.042, 0.018, 0, 1.25, 0.27, d ); box( 0.138, 0.031, 0.004, 0, 1.25, 0.259, '#9fc4e8' ); box( 0.012, 0.07, 0.012, 0, 1.295, 0.275, d );
		moose( 0, 1.23, 0.262, '#14653a' );   // smells of fir

	},

	// After photos from the user: black leather, silver trim, a strip of wood, pale pillars with handles, four spokes, a wide cluster with the speed in figures, and a
	// sat nav standing on end that shows the small map
	ram( { box, slab, gloss, add }, { wheel, gauge, figures, screen, leds, wiper, dice, group } ) {

		const c = '#3b3f47', d = '#0c0d13', trim = '#1b1c25', soft = '#2a2c37', red = '#d8202a', silver = '#a9afbb', pale = '#b9b0a4', wood = '#6e3b24', amber = '#ffa21f', X = 0.28;
		const paint = ( m ) => gloss( m, '#c3cad6', 10 );
		// The bonnet, as on the outside
		paint( slab( 1.3, [ [ 1.52, 0.6 ], [ 1.56, 0.86 ], [ 1.46, 0.95 ], [ 0.6, 0.98 ], [ 0.6, 0.6 ] ], c ) );
		paint( slab( 0.62, [ [ 1.42, 0.94 ], [ 1.3, 1.03 ], [ 0.76, 1.05 ], [ 0.7, 0.97 ] ], c ) );
		for ( const s of [ - 1, 1 ] ) box( 0.09, 0.012, 0.3, s * 0.2, 1.045, 1.02, d ).rotation.x = 0.037;
		for ( const x of [ - 0.15, 0, 0.15 ] ) box( 0.05, 0.02, 0.04, x, 1.018, 1.36, amber, undefined, true );
		box( 1.16, 0.02, 0.14, 0, 0.975, 0.7, d ); box( 1.2, 0.02, 1.4, 0, 0.3, 0, d );
		wiper( 0.5, 0.995, 0.7, 0.42, 0.69 ); wiper( 0.02, 0.995, 0.7, 0.42, 0.69 );

		// Dashboard with a silver line, and the hood over the cluster
		slab( 1.12, [ [ 0.7, 0.96 ], [ 0.62, 1.03 ], [ 0.5, 1.045 ], [ 0.44, 1.01 ], [ 0.42, 0.7 ], [ 0.7, 0.7 ] ], trim );
		box( 0.6, 0.007, 0.006, - 0.26, 1.02, 0.45, silver );
		slab( 0.38, [ [ 0.62, 1.0 ], [ 0.58, 1.1 ], [ 0.42, 1.152 ], [ 0.4, 1.15 ], [ 0.402, 1.138 ], [ 0.47, 1.12 ], [ 0.47, 1.0 ] ], soft, X );
		box( 0.38, 0.004, 0.004, X, 1.153, 0.405, silver );
		box( 0.36, 0.15, 0.01, X, 1.058, 0.443, d ).rotation.x = 0.3;
		box( 0.09, 0.012, 0.004, X, 1.118, 0.45, silver ).rotation.x = 0.3;
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.014, [ [ 0.6, 0.98 ], [ 0.58, 1.1 ], [ 0.41, 1.145 ], [ 0.41, 0.98 ] ], soft, X + s * 0.186 );
			box( 0.006, 0.08, 0.004, X + s * 0.174, 1.06, 0.43, '#9d96ff', undefined, true ).rotation.x = 0.3;   // the glowing edges

		}
		// Engine speed and how warm it is, speed and nitro in the place of the fuel
		gauge( 0.06, X + 0.108, 1.06, 0.434, 0.3, { most: 7, step: 0.5, named: 2, red: 6, unit: 'RPM' }, ( o ) => o.rpm / 1000 );
		gauge( 0.06, X - 0.108, 1.06, 0.434, 0.3, { most: 350, step: 25, named: 4, red: 999, unit: 'km/h' }, ( o ) => o.kmh );
		gauge( 0.027, X + 0.147, 1.018, 0.415, 0.3, { most: 1, step: 0.25, named: 9, red: 1, unit: 'H', small: true }, ( o ) => o.heat );
		gauge( 0.027, X - 0.147, 1.018, 0.415, 0.3, { most: 1, step: 0.25, named: 9, red: 9, unit: 'N', small: true }, ( o ) => o.nitro );
		figures( 0.09, 0.08, X, 1.06, 0.434, 0.3, '#f2f5ff' );
		leds( 8, X, 1.142, 0.398, 0.022, '#6ff0ff', '#24323c' );

		slab( 0.5, [ [ 0.46, 0.985 ], [ 0.43, 0.975 ], [ 0.42, 0.9 ], [ 0.46, 0.9 ] ], soft, - 0.42 );   // glove box
		box( 0.24, 0.012, 0.01, - 0.4, 0.985, 0.43, wood );
		// Sat nav, standing on end in a silver frame, with its knob and the vents beside it
		box( 0.35, 0.21, 0.012, - 0.095, 0.985, 0.455, silver ).rotation.x = 0.16;
		box( 0.19, 0.25, 0.02, - 0.09, 1.0, 0.448, d ).rotation.x = 0.16;
		screen( 0.15, 0.2, - 0.097, 1.008, 0.436, 0.16 );
		box( 0.2, 0.014, 0.012, - 0.095, 1.122, 0.468, wood );
		for ( const x of [ - 0.003, - 0.187 ] ) add( new THREE.CylinderGeometry( 0.013, 0.013, 0.02, 8 ).rotateX( PI / 2 ), silver, x, 0.93, 0.43 );
		add( new THREE.CylinderGeometry( 0.02, 0.022, 0.03, 10 ).rotateX( PI / 2 ), silver, 0.045, 0.9, 0.425 );   // gears
		add( new THREE.CylinderGeometry( 0.016, 0.016, 0.01, 10 ).rotateX( PI / 2 ), silver, 0.1, 0.94, 0.425 ); add( new THREE.CylinderGeometry( 0.011, 0.011, 0.012, 10 ).rotateX( PI / 2 ), red, 0.1, 0.94, 0.424 );   // start
		for ( const x of [ 0.045, - 0.235, 0.515 ] ) {

			box( 0.062, 0.13, 0.02, x, 1.0, 0.446, silver );
			box( 0.05, 0.118, 0.02, x, 1.0, 0.441, d );
			for ( let i = 0; i < 5; i ++ ) box( 0.046, 0.007, 0.02, x, 0.96 + i * 0.02, 0.436, soft );

		}

		// The wheel: thick rim, two spokes across, two down, and in the middle a head that means business
		const w = wheel( 0.172, 0.014, X, 1.045, 0.29, 0.38, d, red );
		for ( const s of [ - 1, 1 ] ) {

			box( 0.11, 0.032, 0.014, s * 0.11, - 0.02, 0, silver, w ); box( 0.08, 0.021, 0.014, s * 0.105, - 0.02, - 0.003, d, w );
			const leg = box( 0.036, 0.11, 0.014, s * 0.05, - 0.112, 0, silver, w ); leg.rotation.z = s * 0.24;

		}
		const pad = add( new THREE.CylinderGeometry( 0.062, 0.066, 0.034, 8 ).rotateY( PI / 8 ).rotateX( PI / 2 ), soft, 0, - 0.024, - 0.01, w ); pad.scale.y = 0.74;
		const head = group( 0, - 0.02, - 0.032, w ); head.scale.setScalar( 1.1 );
		for ( const s of [ - 1, 1 ] ) add( new THREE.TorusGeometry( 0.0125, 0.0045, 4, 8, 3.9 ), '#e2e6ee', s * 0.02, 0.002, 0, head ).rotation.set( 0, 0, s > 0 ? - 2 : 1.24 );
		add( new THREE.CylinderGeometry( 0.012, 0.005, 0.032, 6 ), '#e2e6ee', 0, - 0.002, 0, head );

		// Around the windscreen: pillars with a handle to hold on to, mirrors, and what hangs from the one in the middle
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.05, [ [ 0.78, 0.97 ], [ 0.69, 0.97 ], [ 0.24, 1.6 ], [ 0.33, 1.6 ] ], pale, s * 0.555 );
			slab( 0.022, [ [ 0.63, 1.06 ], [ 0.6, 1.05 ], [ 0.38, 1.36 ], [ 0.41, 1.37 ] ], '#8d857b', s * 0.51 );
			box( 0.07, 0.05, 1.3, s * 0.6, 0.965, 0.05, trim ); box( 0.05, 0.75, 1.3, s * 0.61, 0.58, 0.05, soft );   // door
			 box( 0.012, 0.014, 0.8, s * 0.56, 0.95, 0.05, wood );
			paint( box( 0.16, 0.15, 0.1, s * 0.78, 1.05, 0.58, c ) );
			box( 0.13, 0.12, 0.01, s * 0.78, 1.05, 0.525, '#9fc4e8' );

		}
		box( 1.14, 0.05, 0.16, 0, 1.6, 0.28, pale );
		box( 0.2, 0.055, 0.025, - 0.06, 1.52, 0.4, d ); box( 0.18, 0.04, 0.005, - 0.06, 1.52, 0.386, '#9fc4e8' ); box( 0.02, 0.06, 0.02, - 0.06, 1.565, 0.4, d );
		dice( - 0.06, 1.495, 0.4, red, '#ff5fb0' );

	},

	// After photos from the user: soft black dashboard, silver trim, three round vents in the middle, a cluster in a silver frame with
	// a blue display between engine speed and speed, and pale double pillars with a little window in between
	familie( { box, slab, gloss, add, bundle, plate, ball }, { wheel, gauge, figures, screen, leds, wiper, group, tree } ) {

		const X = 0.24, b = '#2146d6', d = '#0e0f15', soft = '#2b2d35', trim = '#1d1e25', silver = '#aeb4bf', chrome = '#dfe3ea', pale = '#b4b6b8', black = '#15161d', berry = '#4a3fa8', blue = '#2f62cf', amber = '#ffa21f', lean = 0.16;
		const paint = ( m ) => gloss( m, '#c4d6ff', 12 ), shiny = ( m ) => gloss( m, '#ffffff', 40 );
		const round = ( r, l, x, y, z, color, parent ) => add( new THREE.CylinderGeometry( r, r, l, 16 ).rotateX( PI / 2 ), color, x, y, z, parent );
		// The bonnet falls away steeply, only its edge shows
		paint( slab( 0.96, [ [ 1.33, 0.6 ], [ 1.25, 0.735 ], [ 1.0, 0.8 ], [ 0.76, 0.855 ], [ 0.68, 0.87 ], [ 0.68, 0.6 ] ], b ) );
		for ( const s of [ - 1, 1 ] ) paint( slab( 0.1, [ [ 1.22, 0.6 ], [ 1.12, 0.74 ], [ 0.9, 0.795 ], [ 0.68, 0.835 ], [ 0.68, 0.6 ] ], b, s * 0.52 ) );
		box( 1.08, 0.02, 0.12, 0, 0.868, 0.7, d ); box( 1.1, 0.02, 1.3, 0, 0.3, 0, d );
		wiper( 0.47, 0.9, 0.7, 0.4, 0.95 ); wiper( 0.02, 0.9, 0.7, 0.4, 0.95 );

		// Dashboard, sweeping up to the windscreen, with a silver line across the passenger's side
		slab( 1.12, [ [ 0.74, 0.9 ], [ 0.66, 0.935 ], [ 0.56, 0.945 ], [ 0.5, 0.932 ], [ 0.476, 0.905 ], [ 0.47, 0.6 ], [ 0.74, 0.6 ] ], soft );
		box( 0.17, 0.012, 0.1, - 0.115, 0.945, 0.58, trim );
		shiny( slab( 0.36, [ [ 0.478, 0.862 ], [ 0.46, 0.862 ], [ 0.455, 0.845 ], [ 0.478, 0.838 ] ], silver, - 0.4 ) );
		slab( 0.36, [ [ 0.478, 0.838 ], [ 0.462, 0.838 ], [ 0.466, 0.7 ], [ 0.478, 0.7 ] ], trim, - 0.4 );
		// The hood over the cluster
		slab( 0.38, [ [ 0.64, 0.93 ], [ 0.58, 0.968 ], [ 0.46, 0.985 ], [ 0.42, 0.976 ], [ 0.424, 0.966 ], [ 0.47, 0.965 ], [ 0.47, 0.9 ] ], soft, X );
		for ( const s of [ - 1, 1 ] ) slab( 0.016, [ [ 0.6, 0.92 ], [ 0.56, 0.965 ], [ 0.425, 0.974 ], [ 0.455, 0.82 ], [ 0.6, 0.82 ] ], soft, X + s * 0.189 );

		// Cluster in its silver frame. Speed and engine speed, how warm it is, and the methanol in the place of the fuel
		const mid = 0.895, panel = ( w, h, y, z, color, top = w ) => { const m = plate( [ [ - w / 2, - h / 2 ], [ - top / 2, h / 2 ], [ top / 2, h / 2 ], [ w / 2, - h / 2 ] ], 0, color, 0.004 ); m.position.set( X, y, z ); m.rotation.x = lean; return m; };
		shiny( panel( 0.35, 0.142, mid, 0.449, silver, 0.31 ) );
		panel( 0.335, 0.13, mid, 0.446, d, 0.297 );
		shiny( panel( 0.15, 0.024, mid + 0.052, 0.45, silver, 0.17 ) ); panel( 0.14, 0.017, mid + 0.052, 0.447, d, 0.158 );
		gauge( 0.052, X + 0.107, mid - 0.004, 0.441, lean, { most: 6, step: 0.5, named: 2, red: 5, unit: 'RPM' }, ( o ) => o.rpm / 1000 );
		gauge( 0.052, X - 0.107, mid - 0.004, 0.441, lean, { most: 260, step: 20, named: 4, red: 999, unit: 'km/h' }, ( o ) => o.kmh );
		gauge( 0.018, X - 0.128, mid - 0.037, 0.43, lean, { most: 1, step: 0.25, named: 9, red: 9, unit: 'A', small: true }, ( o ) => o.nitro );
		gauge( 0.018, X - 0.086, mid - 0.037, 0.43, lean, { most: 1, step: 0.25, named: 9, red: 1, unit: 'H', small: true }, ( o ) => o.heat );
		panel( 0.108, 0.082, mid - 0.006, 0.444, blue );
		figures( 0.072, 0.074, X - 0.015, mid - 0.006, 0.441, lean, '#ffffff', true, blue );
		// The car itself on the left of the display, as if somebody had left a door open
		for ( const [ w, h, x, y, color ] of [ [ 0.017, 0.042, 0.037, 0, '#e8eefc' ], [ 0.013, 0.009, 0.037, 0.008, '#6a86c4' ], [ 0.012, 0.006, 0.037, - 0.013, '#6a86c4' ], [ 0.007, 0.003, 0.049, 0.001, '#e8eefc' ] ] ) { const m = box( w, h, 0.002, X + x, mid - 0.004 + y, 0.4395 + ( color[ 1 ] === '6' ? - 0.0015 : 0 ), color, undefined, true ); m.rotation.x = lean; }
		leds( 7, X, mid + 0.052, 0.442, 0.018, amber, '#3a2c18' );

		// Round vents: three in the middle, one in the corner
		for ( const [ x, y, r ] of [ [ - 0.045, 0.902, 0.027 ], [ - 0.112, 0.902, 0.027 ], [ - 0.179, 0.902, 0.027 ], [ 0.492, 0.885, 0.028 ], [ - 0.51, 0.895, 0.026 ] ] ) {

			shiny( round( r, 0.012, x, y, 0.466, chrome ) ); round( r * 0.84, 0.012, x, y, 0.4645, d );
			bundle( [ - 0.4, 0, 0.4 ].map( ( t ) => brick( r * 1.5 * Math.sqrt( 1 - t * t ), r * 0.13, 0.004, x, y + t * r, 0.458 ) ), soft );
			shiny( box( r * 0.9, r * 0.2, 0.004, x, y, 0.4565, silver ) );

		}
		// Middle: a row of buttons, the sat nav between two columns of silver keys, and below it the air conditioning
		const wide = 0.225, x0 = - 0.112;
		shiny( slab( wide, [ [ 0.478, 0.874 ], [ 0.452, 0.868 ], [ 0.45, 0.6 ], [ 0.478, 0.6 ] ], black, x0 ) );
		for ( const s of [ - 1, 1 ] ) shiny( slab( 0.008, [ [ 0.478, 0.88 ], [ 0.446, 0.872 ], [ 0.442, 0.6 ], [ 0.478, 0.6 ] ], silver, x0 + s * wide / 2 ) );
		bundle( [ - 2, - 1, 1, 2 ].map( ( i ) => brick( 0.036, 0.009, 0.006, x0 + i * 0.041, 0.863, 0.45 ) ), silver ); box( 0.036, 0.011, 0.007, x0, 0.863, 0.45, '#d8202a' );
		box( 0.128, 0.09, 0.008, x0, 0.803, 0.449, d );
		screen( 0.118, 0.0855, x0, 0.803, 0.443, 0.06 );
		const keys = [ - 1, 1 ].flatMap( ( s ) => [ 0, 1, 2, 3, 4 ].map( ( i ) => [ x0 + s * 0.081, 0.838 - i * 0.0175 ] ) );
		shiny( bundle( keys.map( ( [ x, y ] ) => brick( 0.026, 0.0145, 0.006, x, y, 0.447 ) ), chrome ) );
		bundle( keys.map( ( [ x, y ] ) => brick( 0.015, 0.003, 0.002, x, y, 0.4435 ) ), '#5a5f6d' );
		shiny( box( 0.19, 0.034, 0.008, x0, 0.728, 0.446, silver ) );
		for ( const x of [ - 0.075, 0, 0.075 ] ) { round( 0.014, 0.018, x0 + x, 0.728, 0.44, x ? chrome : trim ); box( 0.003, 0.01, 0.002, x0 + x, 0.735, 0.43, '#d8202a' ); }
		// Gear lever in its silver collar, start button
		shiny( box( 0.12, 0.012, 0.14, x0, 0.62, 0.36, silver ) ); bundle( tube( 0.009, [ x0, 0.62, 0.36 ], [ x0, 0.7, 0.34 ] ), black ); ball( 0.02, x0, 0.715, 0.337, d ); shiny( box( 0.012, 0.03, 0.008, x0, 0.712, 0.32, chrome ) );
		shiny( round( 0.015, 0.012, 0.035, 0.845, 0.462, chrome ) ); round( 0.011, 0.014, 0.035, 0.845, 0.461, d );
		// Lights: a big knob left of the wheel
		box( 0.075, 0.045, 0.01, 0.492, 0.822, 0.465, black ); shiny( round( 0.016, 0.02, 0.492, 0.822, 0.458, chrome ) ); box( 0.006, 0.026, 0.01, 0.492, 0.822, 0.447, d );

		// The wheel: a broad pad, silver spokes with buttons across, two silver legs. In the middle a blueberry
		const w = wheel( 0.158, 0.0115, X, 0.868, 0.305, 0.36, d, silver );
		for ( const s of [ - 1, 1 ] ) {

			const arm = shiny( box( 0.062, 0.044, 0.012, s * 0.1, - 0.004, 0, silver, w ) ); arm.rotation.z = s * - 0.12;
			box( 0.03, 0.026, 0.004, s * 0.1, 0.004, - 0.008, chrome, w ); box( 0.009, 0.009, 0.004, s * 0.1, 0.004, - 0.011, d, w );
			bundle( [ 0, 1, 2 ].map( ( i ) => brick( 0.021, 0.013, 0.012, s * ( 0.083 - i * 0.002 ), - 0.033 - i * 0.016, - 0.003 ) ), black, w );
			const leg = shiny( box( 0.026, 0.1, 0.012, s * 0.078, - 0.098, 0, silver, w ) ); leg.rotation.z = s * 0.62;

		}
		const pad = add( new THREE.CylinderGeometry( 0.078, 0.082, 0.03, 8 ).rotateY( PI / 8 ).rotateX( PI / 2 ), soft, 0, - 0.018, - 0.008, w ); pad.scale.y = 0.82;
		box( 0.05, 0.009, 0.002, 0, - 0.058, - 0.024, trim, w );
		const badge = shiny( round( 0.02, 0.006, 0, 0.004, - 0.025, chrome, w ) ); badge.scale.x = 1.35;
		add( new THREE.IcosahedronGeometry( 0.0145, 1 ), berry, 0, 0.004, - 0.026, w ).scale.z = 0.6;
		bundle( [ 0, 1, 2, 3, 4 ].map( ( i ) => brick( 0.004, 0.006, 0.003, Math.sin( i * 1.257 ) * 0.005, 0.004 + Math.cos( i * 1.257 ) * 0.005, - 0.035, 0, 0, - i * 1.257 ) ), '#8f86e8', w );
		// Stalks
		bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.075, 0.013, 0.013, X + s * 0.1, 0.864, 0.36, 0, 0, s * 0.2 ), brick( 0.022, 0.022, 0.018, X + s * 0.142, 0.873, 0.358, 0, 0, s * 0.2 ) ] ), black );

		// Around it: double pillars with a small window in between, roof with visors, doors, mirrors
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.035, [ [ 0.74, 0.91 ], [ 0.68, 0.91 ], [ 0.17, 1.42 ], [ 0.24, 1.42 ] ], pale, s * 0.535 );
			slab( 0.035, [ [ 0.45, 0.9 ], [ 0.4, 0.9 ], [ 0.1, 1.42 ], [ 0.16, 1.42 ] ], pale, s * 0.555 );
			slab( 0.012, [ [ 0.46, 0.895 ], [ 0.445, 0.895 ], [ 0.15, 1.42 ], [ 0.17, 1.42 ] ], black, s * 0.55 );
			box( 0.07, 0.045, 1.3, s * 0.59, 0.885, - 0.18, trim ); box( 0.05, 0.6, 1.3, s * 0.6, 0.57, - 0.18, soft );
			shiny( box( 0.012, 0.012, 0.34, s * 0.55, 0.862, 0.2, silver ) ); shiny( box( 0.02, 0.024, 0.09, s * 0.55, 0.815, 0.28, chrome ) );
			paint( box( 0.17, 0.12, 0.09, s * 0.72, 0.965, 0.5, b ) ); box( 0.145, 0.095, 0.01, s * 0.72, 0.967, 0.45, '#9fc4e8' ); box( 0.09, 0.03, 0.05, s * 0.62, 0.915, 0.5, d );
			box( 0.4, 0.075, 0.018, s * 0.27, 1.4, 0.2, '#a2a4a7' ).rotation.x = 0.9;   // visors

		}
		box( 1.1, 0.04, 0.16, 0, 1.43, 0.15, pale );
		box( 0.17, 0.05, 0.022, 0, 1.335, 0.36, d ); box( 0.155, 0.038, 0.005, 0, 1.335, 0.347, '#9fc4e8' ); box( 0.018, 0.07, 0.018, 0, 1.38, 0.35, d );
		tree( 0, 1.312, 0.36, '#ffff1c' );   // vanilla

	},

	// After photos from the user: a plastic dashboard with one round clock in a hood of its own, buttons like sweets, the gear lever on the
	// column, a felt shelf. There never was a sat nav, so the small map is a page of the road atlas under a clip
	pappe( { box, slab, gloss, add, bundle, ball }, { wheel, gauge, screen, wiper, group } ) {

		const X = 0.2, b = '#e2d6b2', d = '#141418', top = '#4b505d', face = '#25262d', knob = '#3b3d46', chrome = '#d6dbe1', felt = '#a4562a', door = '#c67a36', pale = '#d9d4c4', amber = '#f59a1c', red = '#d8202a', green = '#1f7a55';
		const paint = ( m ) => gloss( m, '#ffffff', 26 ), shiny = ( m ) => gloss( m, '#ffffff', 40 );
		const round = ( r, l, x, y, z, color, parent ) => add( new THREE.CylinderGeometry( r, r, l, 16 ).rotateX( PI / 2 ), color, x, y, z, parent );
		// Bonnet between its two wings, the lamps in their pots at the end
		paint( slab( 0.66, [ [ 1.0, 0.5 ], [ 1.0, 0.662 ], [ 0.92, 0.7 ], [ 0.62, 0.742 ], [ 0.42, 0.768 ], [ 0.42, 0.5 ] ], b ) );
		for ( const s of [ - 1, 1 ] ) {

			paint( slab( 0.15, [ [ 1.0, 0.5 ], [ 1.0, 0.676 ], [ 0.92, 0.697 ], [ 0.62, 0.72 ], [ 0.42, 0.735 ], [ 0.42, 0.5 ] ], b, s * 0.4 ) );
			paint( add( new THREE.CylinderGeometry( 0.115, 0.1, 0.16, 14 ).rotateX( PI / 2 ), b, s * 0.415, 0.6, 0.99 ) );

		}
		shiny( round( 0.022, 0.012, 0, 0.69, 0.965, chrome ) ).rotation.x = - 0.3; ball( 0.013, 0, 0.697, 0.97, '#ff5fa2' );
		box( 0.9, 0.02, 0.06, 0, 0.784, 0.42, d ); box( 0.92, 0.02, 1.0, 0, 0.27, - 0.1, felt );
		wiper( 0.4, 0.805, 0.405, 0.34, 0.65 ); wiper( 0.02, 0.805, 0.405, 0.34, 0.65 );

		// Dashboard: grey on top with its little press studs, black in front
		slab( 0.92, [ [ 0.4, 0.8 ], [ 0.36, 0.838 ], [ 0.29, 0.85 ], [ 0.25, 0.838 ], [ 0.243, 0.825 ], [ 0.4, 0.8 ] ], top );
		slab( 0.92, [ [ 0.4, 0.8 ], [ 0.246, 0.826 ], [ 0.238, 0.818 ], [ 0.246, 0.735 ], [ 0.3, 0.72 ], [ 0.4, 0.72 ] ], face );
		bundle( [ 0.03, - 0.2, - 0.33, 0.42 ].map( ( x ) => new THREE.CylinderGeometry( 0.006, 0.007, 0.006, 8 ).translate( x, 0.849, 0.285 ) ), d );
		slab( 0.09, [ [ 0.33, 0.844 ], [ 0.325, 0.862 ], [ 0.285, 0.864 ], [ 0.28, 0.848 ] ], d, - 0.02 );   // ashtray
		// The clock: speed, and beside it the oil that is left for the nitro
		const S = X - 0.032, Y = 0.8, tilt = 0.2;
		add( new THREE.CylinderGeometry( 0.0615, 0.064, 0.085, 20, 1, true ).rotateX( PI / 2 ), top, S, Y + 0.004, 0.251 ).material.side = THREE.DoubleSide;
		add( new THREE.TorusGeometry( 0.0605, 0.0045, 6, 20 ), face, S, Y + 0.004, 0.209 );
		round( 0.06, 0.004, S, Y + 0.004, 0.238, d );
		gauge( 0.052, S, Y + 0.002, 0.228, tilt, { most: 120, step: 10, named: 4, red: 999, unit: 'km/h', plain: true }, ( o ) => o.kmh );
		shiny( round( 0.031, 0.01, S - 0.096, 0.784, 0.238, chrome ) );
		gauge( 0.027, S - 0.096, 0.784, 0.2315, 0.1, { most: 1, step: 0.25, named: 9, red: 9, unit: 'O', small: true }, ( o ) => o.nitro );
		// Buttons and knobs on the left
		box( 0.11, 0.046, 0.004, S + 0.127, 0.789, 0.24, d );
		for ( const [ x, color ] of [ [ 0.092, red ], [ 0.121, green ], [ 0.15, amber ] ] ) { const m = shiny( box( 0.022, 0.036, 0.012, S + x, 0.789, 0.236, color ) ); m.rotation.x = 0.1; box( 0.01, 0.007, 0.002, S + x, 0.794, 0.2288, '#fff6e0', undefined, true ); }
		shiny( round( 0.0075, 0.014, S + 0.172, 0.8, 0.236, red ) ); round( 0.0075, 0.012, S + 0.172, 0.779, 0.236, green );
		for ( const x of [ 0.2, 0.245 ] ) { round( 0.018, 0.02, S + x, 0.788, 0.234, knob ); round( 0.0125, 0.024, S + x, 0.788, 0.233, '#6b6f7a' ); }

		// Cassette radio, the atlas under its clip, the open pocket
		const R = - 0.022;
		box( 0.13, 0.048, 0.012, R, 0.784, 0.238, d ); shiny( box( 0.126, 0.003, 0.004, R, 0.8065, 0.231, chrome ) );
		for ( const s of [ - 1, 1 ] ) shiny( round( 0.0105, 0.02, R + s * 0.051, 0.782, 0.227, chrome ) );
		box( 0.07, 0.014, 0.004, R, 0.794, 0.231, '#f3e3b0', undefined, true ); box( 0.002, 0.014, 0.003, R - 0.012, 0.794, 0.2285, red, undefined, true );
		bundle( [ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.006, 0.004, 0.002, R + i * 0.0125, 0.794, 0.2285 ) ), '#5b4a2a' );
		bundle( [ - 2, - 1, 0, 1, 2 ].map( ( i ) => brick( 0.012, 0.009, 0.008, R + i * 0.0145, 0.774, 0.23 ) ), '#8b9099' );
		box( 0.112, 0.136, 0.01, - 0.146, 0.79, 0.226, '#b5232f' ).rotation.x = 0.08; box( 0.1, 0.124, 0.006, - 0.146, 0.79, 0.2205, '#fbf3dc' ).rotation.x = 0.08;
		screen( 0.087, 0.112, - 0.146, 0.789, 0.2155, 0.08 );
		shiny( box( 0.036, 0.014, 0.014, - 0.146, 0.856, 0.224, chrome ) );
		box( 0.17, 0.056, 0.006, - 0.32, 0.786, 0.239, d ); box( 0.155, 0.032, 0.006, - 0.32, 0.79, 0.2365, felt ); bundle( [ 0, 1, 2, 3 ].map( ( i ) => brick( 0.16, 0.003, 0.012, - 0.32, 0.758 + i * 0.0045, 0.234 ) ), knob );
		// Shelf below, all the way across
		box( 0.92, 0.012, 0.16, 0, 0.66, 0.27, felt ); box( 0.92, 0.024, 0.014, 0, 0.665, 0.19, door );

		// The wheel: thin and large, a broad pad with four arms like an X. In the middle a bonbon
		const w = wheel( 0.139, 0.009, X, 0.782, 0.12, 0.42, d, pale ), hide = '#2b2c33';
		for ( const s of [ - 1, 1 ] ) { box( 0.085, 0.03, 0.01, s * 0.093, 0.006, 0, hide, w ).rotation.z = s * - 0.06; box( 0.032, 0.09, 0.01, s * 0.072, - 0.074, 0, hide, w ).rotation.z = s * 0.72; }
		box( 0.125, 0.062, 0.018, 0, - 0.012, - 0.003, hide, w ); box( 0.07, 0.006, 0.003, 0.012, 0.009, - 0.013, '#50535e', w );
		round( 0.0165, 0.004, 0, - 0.02, - 0.012, '#50535e', w );
		add( new THREE.IcosahedronGeometry( 0.0085, 1 ), '#ff5fa2', 0, - 0.02, - 0.014, w ).scale.z = 0.5;
		for ( const s of [ - 1, 1 ] ) add( new THREE.ConeGeometry( 0.006, 0.009, 4 ).rotateZ( s * PI / 2 ), '#ff9cc6', s * 0.0115, - 0.02, - 0.014, w );
		// Gear lever: a bent chromed cane with a black handle, reaching out from the column. Indicators on the other side
		shiny( bundle( [ ...tube( 0.0065, [ X - 0.03, 0.748, 0.2 ], [ X - 0.075, 0.742, 0.18 ], [ X - 0.12, 0.752, 0.17 ] ) ], chrome ) ); bundle( tube( 0.0095, [ X - 0.12, 0.752, 0.17 ], [ X - 0.185, 0.764, 0.16 ] ), d );
		box( 0.075, 0.055, 0.12, X, 0.735, 0.21, face ); bundle( tube( 0.004, [ X + 0.03, 0.752, 0.18 ], [ X + 0.15, 0.768, 0.165 ] ), d );

		// Around it: thin pillars with their rubber, roof, visors, doors in caramel, mirrors
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.026, [ [ 0.4, 0.8 ], [ 0.355, 0.8 ], [ 0.09, 1.16 ], [ 0.135, 1.16 ] ], b, s * 0.452 );
			slab( 0.012, [ [ 0.395, 0.8 ], [ 0.375, 0.8 ], [ 0.11, 1.16 ], [ 0.13, 1.16 ] ], d, s * 0.435 );
			paint( box( 0.05, 0.03, 0.95, s * 0.485, 0.735, - 0.13, b ) ); box( 0.03, 0.4, 0.95, s * 0.485, 0.52, - 0.13, door );
			box( 0.02, 0.014, 0.075, s * 0.462, 0.69, 0.03, d );
			box( 0.07, 0.02, 0.02, s * 0.52, 0.765, 0.3, d ); box( 0.1, 0.075, 0.04, s * 0.575, 0.795, 0.3, d ); box( 0.086, 0.061, 0.006, s * 0.575, 0.795, 0.278, '#9fc4e8' );
			box( 0.34, 0.05, 0.01, s * 0.2, 1.146, 0.11, '#c2bdae' ).rotation.x = 1.35;

		}
		box( 0.94, 0.02, 0.6, 0, 1.165, - 0.16, pale ); box( 0.88, 0.012, 0.012, 0, 1.152, 0.14, d );
		box( 0.13, 0.037, 0.016, 0, 1.1, 0.19, d ); box( 0.118, 0.028, 0.004, 0, 1.1, 0.181, '#9fc4e8' ); box( 0.007, 0.05, 0.007, 0, 1.14, 0.18, chrome );

	},

	// After photos from the user: black leather full of round gauges in chrome, a thin wooden wheel with three slotted spokes, the bent gear lever,
	// a chrome frame around the windscreen and nothing above it. The small map sits where the lid in front of the passenger is
	kobra( k, { wheel, gauge, screen, leds, wiper, group } ) {

		const { box, slab, gloss, add, bundle } = k, { b, sheen, w, d, chrome, wood, jelly } = COBRA, X = 0.21, soft = '#1d1e25', seam = '#32343f', dark = '#0b0c10', lean = 0.12;
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), paint = ( m ) => gloss( m, sheen, 34 );
		const round = ( r, l, x, y, z, color, parent, basic ) => add( new THREE.CylinderGeometry( r, r, l, 18 ).rotateX( PI / 2 ), color, x, y, z, parent, basic );
		const ring = ( r, thick, x, y, z ) => { const m = shiny( add( new THREE.TorusGeometry( r, thick, 5, 22 ), chrome, x, y, z ) ); m.rotation.x = lean; return m; };
		cobraSkin( k, true );
		box( 1.1, 0.02, 1.2, 0, 0.3, - 0.3, dark );
		// Cowl in the colour of the car, and the panel: leather, rounded at the top
		paint( slab( 1.08, [ [ 0.36, 0.7 ], [ 0.24, 0.79 ], [ 0.17, 0.826 ], [ 0.17, 0.6 ], [ 0.36, 0.6 ] ], b ) );
		gloss( slab( 1.06, [ [ 0.2, 0.815 ], [ 0.165, 0.838 ], [ 0.14, 0.832 ], [ 0.134, 0.812 ], [ 0.112, 0.64 ], [ 0.125, 0.6 ], [ 0.112, 0.3 ], [ 0.2, 0.3 ] ], soft ), '#5a5f70', 10 );
		const on = ( y ) => 0.134 - ( 0.812 - y ) * 0.128;   // the front of the panel at this height
		const clock = ( r, x, y, scale, of ) => { round( r + 0.003, 0.006, x, y, on( y ) - 0.001, dark ).rotation.x = lean; ring( r + 0.002, 0.0035, x, y, on( y ) - 0.006 ); gauge( r, x, y, on( y ) - 0.007, lean, scale, of ); };
		const small = ( unit, red = 9 ) => ( { most: 1, step: 0.25, named: 9, red, unit, small: true } );
		// Engine speed and speed, large, either side of the column. Around them how warm it is, the nitro for the fuel, oil, volts
		clock( 0.045, X + 0.056, 0.765, { most: 7, step: 0.5, named: 2, red: 6, unit: 'RPM', plain: true }, ( o ) => o.rpm / 1000 );
		clock( 0.045, X - 0.062, 0.765, { most: 280, step: 20, named: 4, red: 999, unit: 'km/h', plain: true }, ( o ) => o.kmh );
		clock( 0.024, X + 0.138, 0.78, small( 'N' ), ( o ) => o.nitro );
		clock( 0.024, X + 0.19, 0.745, small( 'V' ), ( o ) => 0.55 + Math.min( 0.2, o.rpm / 20000 ) );
		clock( 0.024, X - 0.143, 0.785, small( 'H', 1 ), ( o ) => o.heat );
		clock( 0.024, X - 0.202, 0.785, small( 'O' ), ( o ) => Math.min( 0.85, 0.25 + o.rpm / 7000 ) );
		clock( 0.024, X - 0.261, 0.785, small( 'T' ), ( o ) => 0.3 + o.heat * 0.4 );
		// Toggles and warning lights, the nitro once more as a row of little lamps
		const toggles = [ 0, 1, 2, 3, 4 ].map( ( i ) => X - 0.137 - i * 0.032 );
		shiny( bundle( toggles.map( ( x ) => new THREE.CylinderGeometry( 0.009, 0.011, 0.012, 10 ).rotateX( PI / 2 ).translate( x, 0.728, on( 0.728 ) - 0.004 ) ), chrome ) ); bundle( toggles.map( ( x, i ) => brick( 0.006, 0.006, 0.026, x, 0.728 + ( i % 2 ? 0.006 : - 0.006 ), on( 0.728 ) - 0.02, i % 2 ? 0.45 : - 0.45 ) ), '#c9ced8' );
		for ( const [ x, y, color ] of [ [ X + 0.105, 0.815, '#2f7bff' ], [ X + 0.18, 0.796, '#ff2a3c' ], [ X - 0.003, 0.8, '#35d060' ] ] ) { shiny( round( 0.008, 0.008, x, y, on( y ) - 0.002, chrome ) ); round( 0.0055, 0.01, x, y, on( y ) - 0.004, color, undefined, true ); }
		leds( 7, X - 0.202, 0.755, on( 0.755 ) - 0.003, 0.016, '#7fd8ff', '#22303a' );
		// The lid, with the small map in it
		const lid = box( 0.186, 0.142, 0.008, - 0.33, 0.752, on( 0.752 ) - 0.001, seam ); lid.rotation.x = lean; const edge = shiny( box( 0.162, 0.118, 0.008, - 0.33, 0.752, on( 0.752 ) - 0.004, chrome ) ); edge.rotation.x = lean;
		screen( 0.148, 0.106, - 0.33, 0.752, on( 0.752 ) - 0.0095, lean );
		// Radio below, tunnel, gear lever bent back towards the driver
		shiny( box( 0.14, 0.04, 0.012, - 0.02, 0.675, 0.106, chrome ) ); box( 0.085, 0.022, 0.006, - 0.02, 0.678, 0.1, '#f3e3b0', undefined, true ); for ( const s of [ - 1, 1 ] ) shiny( round( 0.011, 0.02, - 0.02 + s * 0.056, 0.675, 0.095, chrome ) );
		slab( 0.17, [ [ 0.12, 0.64 ], [ - 0.1, 0.58 ], [ - 0.6, 0.56 ], [ - 0.6, 0.3 ], [ 0.12, 0.3 ] ], soft, - 0.02 );
		add( new THREE.CylinderGeometry( 0.025, 0.05, 0.05, 10 ), dark, - 0.02, 0.6, - 0.08 ); shiny( bundle( tube( 0.007, [ - 0.02, 0.61, - 0.08 ], [ - 0.02, 0.68, - 0.035 ], [ - 0.02, 0.715, 0.0 ] ), chrome ) ); gloss( add( new THREE.SphereGeometry( 0.019, 10, 8 ), dark, - 0.02, 0.724, 0.005 ), '#ffffff', 60 );

		// The wheel: wood with rivets, three spokes with a slot each, in the middle the jelly snake
		const g = wheel( 0.15, 0.0085, X, 0.735, - 0.03, 0.36, wood, wood );
		shiny( add( new THREE.TorusGeometry( 0.1425, 0.003, 4, 24 ), chrome, 0, 0, 0, g ) );
		shiny( bundle( Array.from( { length: 9 }, ( _, i ) => { const a = i / 9 * PI * 2 + 0.2; return new THREE.CylinderGeometry( 0.003, 0.003, 0.004, 6 ).rotateX( PI / 2 ).translate( Math.cos( a ) * 0.15, Math.sin( a ) * 0.15, - 0.0085 ); } ), chrome, g ) );
		for ( const a of [ 0.3, PI - 0.3, - PI / 2 ] ) {

			const arm = group( 0, 0, 0, g ); arm.rotation.z = a;
			const spoke = new THREE.Shape( [ [ 0.02, - 0.02 ], [ 0.142, - 0.011 ], [ 0.142, 0.011 ], [ 0.02, 0.02 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ) ); spoke.holes.push( new THREE.Path( [ [ 0.05, - 0.008 ], [ 0.05, 0.008 ], [ 0.118, 0.004 ], [ 0.118, - 0.004 ] ].map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ) ) );
			shiny( add( new THREE.ExtrudeGeometry( spoke, { depth: 0.005, bevelEnabled: false } ), '#c3c9d3', 0, 0, 0, arm ) );

		}
		shiny( round( 0.031, 0.014, 0, 0, - 0.002, chrome, g ) ); round( 0.026, 0.016, 0, 0, - 0.003, dark, g );
		bundle( [ new THREE.TorusGeometry( 0.0105, 0.004, 5, 10, 4.6 ).translate( 0, - 0.005, 0 ), brick( 0.008, 0.014, 0.007, 0.003, 0.011, 0, 0, 0, 0.3 ), brick( 0.013, 0.009, 0.008, 0, 0.018, 0 ) ], jelly, g ).position.z = - 0.0125;
		bundle( tube( 0.018, [ X, 0.73, 0.0 ], [ X, 0.71, 0.13 ] ), dark ); shiny( bundle( tube( 0.004, [ X + 0.02, 0.735, 0.03 ], [ X + 0.12, 0.755, 0.02 ] ), chrome ) );

		// Around it: chrome frame, visors one can look through, glass wings, door tops in leather, a mirror on a stalk and a bullet on the wing
		shiny( bundle( [ ...twice( 0.013, [ 0.51, 0.79, 0.2 ], [ 0.46, 1.24, 0.052 ] ), ...tube( 0.012, [ 0.46, 1.24, 0.052 ], [ 0, 1.255, 0.072 ], [ - 0.46, 1.24, 0.052 ] ), ...tube( 0.009, [ 0.51, 0.815, 0.21 ], [ 0, 0.83, 0.225 ], [ - 0.51, 0.815, 0.21 ] ) ], chrome ) );
		const clear = ( m, opacity ) => Object.assign( m.material, { transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false } );
		wiper( 0.42, 0.826, 0.215, 0.3, 0.32 ); wiper( 0.02, 0.826, 0.215, 0.3, 0.32 );
		for ( const s of [ - 1, 1 ] ) {

			clear( box( 0.25, 0.045, 0.005, s * 0.225, 1.217, 0.055, '#e08a48' ), 0.62 ); bundle( [ - 0.09, 0.09 ].map( ( x ) => brick( 0.012, 0.03, 0.012, s * 0.225 + x, 1.239, 0.06 ) ), dark );
			clear( add( new THREE.CircleGeometry( 0.1, 7 ).rotateY( PI / 2 ), '#cfe6f2', s * 0.515, 0.92, 0.08 ), 0.25 );
			gloss( box( 0.05, 0.05, 0.75, s * 0.525, 0.72, - 0.26, soft ), '#5a5f70', 10 ); paint( box( 0.07, 0.03, 0.95, s * 0.565, 0.73, - 0.2, b ) ); box( 0.03, 0.4, 0.8, s * 0.55, 0.5, - 0.26, dark );

		}
		shiny( add( new THREE.SphereGeometry( 0.042, 12, 8 ), chrome, 0.56, 0.79, 0.34 ) ); round( 0.036, 0.008, 0.56, 0.79, 0.304, '#9fc4e8' ); box( 0.01, 0.07, 0.01, 0.56, 0.74, 0.34, chrome );
		shiny( box( 0.12, 0.038, 0.014, - 0.07, 0.905, 0.2, chrome ) ); box( 0.109, 0.028, 0.004, - 0.07, 0.905, 0.191, '#9fc4e8' ); shiny( bundle( tube( 0.005, [ - 0.07, 0.83, 0.2 ], [ - 0.07, 0.89, 0.205 ] ), chrome ) );

	},

	// After photos from the user: a wide black dashboard with one long hollow full of silver rings, engine speed in front of the driver, the speed far over
	// in the middle, a row of toggles below, round vents, the red button, a silver tunnel with a ball for a gear lever, seats with holes
	minze( k, { wheel, gauge, screen, leds, wiper, group } ) {

		const { box, slab, gloss, add, bundle } = k, { b, sheen, o, d, silver } = MINT, X = 0.2, soft = '#1f2027', seam = '#33353f', dark = '#0b0c10', chrome = '#dfe4ec', red = '#e01f2c', blue = '#22306e', lean = 0.2;
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), paint = ( m ) => gloss( m, sheen, 40 ), hide = ( m ) => gloss( m, '#565b6b', 10 );
		const round = ( r, l, x, y, z, color, parent, basic ) => add( new THREE.CylinderGeometry( r, r, l, 18 ).rotateX( PI / 2 ), color, x, y, z, parent, basic );
		const ring = ( r, thick, x, y, z, parent ) => shiny( add( new THREE.TorusGeometry( r, thick, 5, 24 ), silver, x, y, z, parent ) );
		mintSkin( k, true );
		box( 1.05, 0.02, 0.06, 0, 0.683, 0.54, dark ); box( 1.1, 0.02, 1.2, 0, 0.2, - 0.2, dark );
		wiper( 0.44, 0.712, 0.5, 0.4, 1.05 ); wiper( 0.0, 0.712, 0.5, 0.4, 1.05 );

		// Dashboard: a broad shelf that curls over the hollow with the gauges
		hide( slab( 1.12, [ [ 0.53, 0.675 ], [ 0.4, 0.695 ], [ 0.28, 0.711 ], [ 0.225, 0.708 ], [ 0.21, 0.697 ], [ 0.25, 0.69 ], [ 0.53, 0.65 ] ], soft ) );
		hide( slab( 1.12, [ [ 0.5, 0.67 ], [ 0.262, 0.7 ], [ 0.238, 0.6 ], [ 0.21, 0.575 ], [ 0.225, 0.4 ], [ 0.5, 0.4 ] ], dark ) );
		for ( const [ w, x ] of [ [ 0.32, - 0.4 ], [ 0.17, 0.475 ] ] ) hide( slab( w, [ [ 0.4, 0.69 ], [ 0.214, 0.703 ], [ 0.196, 0.66 ], [ 0.205, 0.58 ], [ 0.24, 0.5 ], [ 0.4, 0.5 ] ], soft, x ) );   // beside the hollow
		box( 0.24, 0.003, 0.004, - 0.42, 0.655, 0.1955, seam );
		const Y = 0.647, on = ( y ) => 0.243 - ( 0.7 - y ) * 0.2;   // the front of the panel at this height
		const clock = ( r, x, scale, of, y = Y ) => { round( r + 0.004, 0.012, x, y, on( y ) + 0.002, dark ).rotation.x = lean; ring( r + 0.002, 0.0042, x, y, on( y ) - 0.006 ).rotation.x = lean; gauge( r, x, y, on( y ) - 0.007, lean, scale, of ); };
		const small = ( unit, red = 9 ) => ( { most: 1, step: 0.25, named: 9, red, unit, small: true } );
		clock( 0.045, X + 0.028, { most: 8, step: 0.5, named: 2, red: 6.5, unit: 'RPM', plain: true }, ( o ) => o.rpm / 1000 );
		clock( 0.045, - 0.158, { most: 360, step: 20, named: 5, red: 999, unit: 'km/h', plain: true }, ( o ) => o.kmh );
		clock( 0.0205, X + 0.102, small( 'O' ), ( o ) => Math.min( 0.85, 0.25 + o.rpm / 8000 ) );
		clock( 0.0225, X - 0.048, small( 'N' ), ( o ) => o.nitro, Y + 0.006 );
		clock( 0.0225, X - 0.105, small( 'H', 1 ), ( o ) => o.heat, Y + 0.006 );
		clock( 0.0225, X - 0.162, small( 'V' ), ( o ) => 0.55 + Math.min( 0.2, o.rpm / 20000 ), Y + 0.006 );
		clock( 0.0225, X - 0.219, small( 'B' ), ( o ) => Math.max( 0, o.rpm - 1500 ) / 6000, Y + 0.006 );   // boost of the blower
		leds( 9, X - 0.133, 0.6115, on( 0.61 ) - 0.004, 0.0145, '#7fe0ff', blue );
		// Toggles, each on its own silver tongue
		const toggles = [ 0, 1, 2, 3, 4 ].map( ( i ) => X - 0.055 - i * 0.04 );
		slab( 0.215, [ [ 0.24, 0.6 ], [ 0.2, 0.59 ], [ 0.185, 0.562 ], [ 0.24, 0.555 ] ], soft, X - 0.135 );
		shiny( bundle( toggles.flatMap( ( x ) => [ brick( 0.03, 0.034, 0.004, x, 0.577, 0.189, 0.45 ), new THREE.CylinderGeometry( 0.013, 0.013, 0.006, 12 ).rotateX( PI / 2 - 0.45 ).translate( x, 0.588, 0.193 ) ] ), silver ) );
		shiny( bundle( toggles.map( ( x, i ) => brick( 0.009, 0.026, 0.009, x, 0.59, 0.178, i === 1 ? 0.9 : - 0.2 ) ), chrome ) );
		// Round vents in thick silver rings, with two blades each
		for ( const [ x, r ] of [ [ 0.445, 0.036 ], [ - 0.262, 0.034 ], [ - 0.525, 0.034 ] ] ) {

			round( r, 0.012, x, 0.648, 0.196, dark ); ring( r, 0.006, x, 0.648, 0.188 );
			shiny( bundle( [ - 1, 1 ].map( ( s ) => brick( 0.012, r * 1.6, 0.012, x + s * r * 0.36, 0.648, 0.189, 0, s * 0.4 ) ), '#a9aeb8' ) );

		}
		// Sat nav on the passenger's side
		shiny( box( 0.158, 0.106, 0.012, - 0.397, 0.65, 0.194, silver ) ).rotation.x = 0.1; box( 0.146, 0.095, 0.006, - 0.397, 0.65, 0.187, dark ).rotation.x = 0.1;
		screen( 0.137, 0.087, - 0.397, 0.65, 0.1825, 0.1 );
		// Middle: silver console with the red button and the radio, tunnel, gear lever, handbrake, knobs
		const M = - 0.055;
		shiny( slab( 0.2, [ [ 0.24, 0.555 ], [ 0.2, 0.55 ], [ 0.165, 0.47 ], [ 0.24, 0.46 ] ], silver, M ) ); box( 0.17, 0.034, 0.008, M, 0.497, 0.174, dark ).rotation.x = 0.4;
		round( 0.016, 0.02, M + 0.065, 0.533, 0.186, '#8f959f' ); shiny( round( 0.0115, 0.026, M + 0.065, 0.533, 0.185, red ) ); round( 0.014, 0.024, M + 0.02, 0.533, 0.186, dark );
		for ( const s of [ - 1, 1 ] ) shiny( round( 0.011, 0.02, M + s * 0.07, 0.497, 0.168, chrome ) ); box( 0.09, 0.012, 0.004, M, 0.5, 0.168, '#7fe0ff', undefined, true );
		shiny( slab( 0.19, [ [ 0.2, 0.48 ], [ 0.06, 0.445 ], [ - 0.5, 0.43 ], [ - 0.5, 0.2 ], [ 0.2, 0.2 ] ], silver, M ) );
		shiny( add( new THREE.CylinderGeometry( 0.04, 0.066, 0.045, 14 ), silver, M + 0.02, 0.465, 0.03 ) ); add( new THREE.CylinderGeometry( 0.016, 0.038, 0.03, 12 ), dark, M + 0.02, 0.5, 0.03 );
		shiny( bundle( tube( 0.006, [ M + 0.02, 0.5, 0.03 ], [ M + 0.02, 0.56, 0.024 ] ), chrome ) ); gloss( add( new THREE.SphereGeometry( 0.024, 14, 10 ), chrome, M + 0.02, 0.578, 0.022 ), '#ffffff', 70 );
		bundle( tube( 0.013, [ M - 0.07, 0.45, - 0.1 ], [ M - 0.06, 0.49, 0.05 ] ), dark ); shiny( bundle( tube( 0.014, [ M - 0.06, 0.49, 0.05 ], [ M - 0.057, 0.5, 0.1 ] ), silver ) );

		// The wheel: thick black leather, three short silver spokes, a deep round hub with a brushed disc and the peppermint on it
		const w = wheel( 0.14, 0.0115, X, 0.625, 0.065, 0.36, dark, o );
		for ( const [ a, wide ] of [ [ 0.02, 0.034 ], [ PI - 0.02, 0.034 ], [ - PI / 2 - 0.16, 0.022 ], [ - PI / 2 + 0.16, 0.022 ] ] ) { const arm = group( 0, 0, 0, w ); arm.rotation.z = a; shiny( box( 0.085, wide, 0.009, 0.092, 0, 0, silver, arm ) ); if ( wide > 0.03 ) box( 0.03, 0.018, 0.004, 0.088, 0, - 0.006, soft, arm ); }
		hide( round( 0.062, 0.03, 0, 0, - 0.004, soft, w ) ); shiny( round( 0.027, 0.004, 0, 0, - 0.021, silver, w ) );
		round( 0.0185, 0.003, 0, 0, - 0.0235, '#fbfbf7', w ); bundle( [ 0, 1, 2, 3, 4 ].map( ( i ) => brick( 0.0055, 0.013, 0.002, Math.sin( i * 1.257 ) * 0.0095, Math.cos( i * 1.257 ) * 0.0095, - 0.0255, 0, 0, - i * 1.257 - 0.5 ) ), '#e8313f', w );
		bundle( tube( 0.034, [ X, 0.615, 0.08 ], [ X, 0.585, 0.21 ] ), dark ); bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.075, 0.011, 0.011, X + s * 0.1, 0.617, 0.12, 0, 0, s * 0.12 ), brick( 0.022, 0.018, 0.016, X + s * 0.143, 0.622, 0.118, 0, 0, s * 0.12 ) ] ), dark );   // stalks

		// Around it: raked pillars, low roof, doors with silver rails, seats with holes, mirrors
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.034, [ [ 0.52, 0.69 ], [ 0.44, 0.69 ], [ - 0.12, 1.04 ], [ - 0.03, 1.04 ] ], soft, s * 0.505 );
			hide( box( 0.07, 0.04, 1.0, s * 0.565, 0.68, - 0.25, soft ) ); hide( box( 0.05, 0.5, 1.0, s * 0.575, 0.42, - 0.25, dark ) ); shiny( box( 0.014, 0.026, 0.6, s * 0.545, 0.6, - 0.12, silver ) ); shiny( box( 0.016, 0.13, 0.03, s * 0.545, 0.53, 0.06, silver ) );
			paint( add( new THREE.SphereGeometry( 0.066, 12, 8 ), b, s * 0.685, 0.745, 0.32 ) ).scale.set( 1.25, 0.72, 0.8 ); box( 0.12, 0.062, 0.006, s * 0.685, 0.747, 0.263, '#9fc4e8' ); box( 0.08, 0.018, 0.03, s * 0.6, 0.715, 0.32, dark );
			hide( slab( 0.34, [ [ 0.02, 0.36 ], [ - 0.02, 0.4 ], [ - 0.4, 0.37 ], [ - 0.4, 0.3 ], [ 0.02, 0.3 ] ], dark, s * 0.24 + 0.01 ) );
			shiny( bundle( [ 0, 1, 2 ].flatMap( ( i ) => [ - 1, 0, 1 ].map( ( j ) => new THREE.TorusGeometry( 0.014, 0.004, 4, 10 ).rotateX( PI / 2 ).translate( s * 0.24 + 0.01 + j * 0.05, 0.401 - ( i + 1 ) * 0.0045, - 0.07 - i * 0.05 ) ) ), chrome ) );

		}
		box( 1.05, 0.03, 0.5, 0, 1.05, - 0.34, soft );
		box( 0.13, 0.036, 0.014, 0, 1.0, 0.04, dark ); box( 0.118, 0.026, 0.003, 0, 1.0, 0.032, '#9fc4e8' ); box( 0.022, 0.026, 0.004, 0.0, 1.0, 0.031, o ); box( 0.01, 0.05, 0.01, 0, 1.03, 0.03, dark );

	},

	// After photos from the user: one long pod in a silver frame that holds the cluster, two tall vents and the screen, black leather above and
	// below it, clocks that glow red, a shield on the wheel. The bear with the horns is on it, where the real one has its name
	saeure(k, { wheel, gauge, live, screen, leds, wiper, group }) {

		const { box, slab, gloss, add, bundle } = k, { b, sheen, silver, red } = ACID, X = 0.2, lean = 0.2, Y = 0.67, soft = '#24262d', dark = '#0a0b0e', carbon = '#363941', chrome = '#dfe4ec', seam = '#4a4e59';
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 46), hide = (m) => gloss(m, '#565b6b', 10);
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 18).rotateX(PI / 2), color, x, y, z, parent, basic);
		acidSkin(k, true);
		box(1.1, 0.02, 0.07, 0, 0.712, 0.6, dark); box(1.1, 0.02, 1.2, 0, 0.2, -0.2, dark);
		wiper(0.46, 0.742, 0.55, 0.42, 1.0); wiper(0.0, 0.742, 0.55, 0.42, 1.0);

		// Dashboard: a broad shelf, on the driver's side with a brow over the clocks
		const on = (y) => 0.243 - (0.73 - y) * lean;   // the front of the panel at this height
		hide(slab(1.14, [[0.6, 0.7], [0.45, 0.728], [0.3, 0.738], [0.238, 0.732], [0.226, 0.72], [0.2, 0.56], [0.24, 0.4], [0.6, 0.4]], soft));
		hide(slab(0.36, [[0.44, 0.72], [0.34, 0.756], [0.24, 0.764], [0.2, 0.757], [0.204, 0.75], [0.25, 0.735], [0.25, 0.71]], soft, X));
		for (const s of [-1, 1]) hide(slab(0.09, [[0.44, 0.72], [0.34, 0.742], [0.24, 0.748], [0.206, 0.742], [0.215, 0.733], [0.25, 0.71]], soft, X + s * 0.2));

		// Everything on the panel hangs on one tilted plate. Outlines are [x, y] on it, rounded off by a curve
		const plate = group(0, Y, on(Y)), curve = (points, n = 44) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y - Y, 0)), true, 'catmullrom', 0.35).getPoints(n);
		plate.rotation.x = lean;
		const piece = (points, off, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(curve(points).map((p) => new THREE.Vector2(p.x, p.y))), { depth: 0.006, bevelEnabled: false }), color, 0, 0, -off, plate);
		const rim = (points, off, r, color) => shiny(bundle(tube(r, ...curve(points).map((p) => [p.x, p.y, -off])), color, plate));
		const pod = [[0.375, 0.655], [0.366, 0.702], [0.3, 0.721], [0.1, 0.721], [0.03, 0.716], [-0.2, 0.712], [-0.268, 0.7], [-0.298, 0.65], [-0.268, 0.595], [-0.2, 0.578], [0, 0.576], [0.1, 0.588], [0.33, 0.592]];
		gloss(piece(pod, 0.008, carbon), '#9aa0ad', 20); rim(pod, 0.01, 0.0045, silver);
		const nest = [[0.325, 0.662], [0.31, 0.708], [0.262, 0.718], [0.2, 0.713], [0.138, 0.718], [0.09, 0.708], [0.075, 0.662], [0.1, 0.609], [0.2, 0.604], [0.3, 0.609]];
		piece(nest, 0.013, dark); rim(nest, 0.015, 0.003, chrome);

		// Engine speed and speed, between them a display: figures, nitro, boost of the blower
		for (const s of [-1, 1]) { const m = add(new THREE.TorusGeometry(0.0485, 0.0025, 5, 26), '#5a1018', X + s * 0.068, 0.663 - Y, -0.018, plate); shiny(m); }
		gauge(0.047, X + 0.068, 0.663, on(0.663) - 0.021, lean, { most: 7, step: 0.5, named: 2, red: 6, unit: 'RPM', lit: true }, (o) => o.rpm / 1000);
		gauge(0.047, X - 0.068, 0.663, on(0.663) - 0.021, lean, { most: 360, step: 20, named: 4, red: 999, unit: 'km/h', lit: true }, (o) => o.kmh);
		live(0.044, 0.07, X, 0.664, on(0.664) - 0.024, lean, (c, W, H, o) => {

			c.fillStyle = '#08090c'; c.fillRect(0, 0, W, H);
			c.textAlign = 'center'; c.fillStyle = '#f2f5ff'; c.font = '700 24px "Jersey 10", monospace'; c.fillText(Math.round(o.kmh), W / 2, 22);
			c.fillStyle = '#9aa0ad'; c.font = '500 9px "Jersey 10", monospace'; c.fillText('km/h', W / 2, 31);
			const bar = (y, share, color) => { c.fillStyle = '#24262d'; c.fillRect(4, y, W - 8, 6); c.fillStyle = color; c.fillRect(4, y, Math.round((W - 8) * Math.max(0, Math.min(1, share))), 6); };
			bar(38, o.nitro, o.boost ? '#ff3fd0' : '#a6ff1a'); bar(47, Math.max(0, o.gas) * (o.rpm - 1200) / 5000, '#ff3b30'); bar(56, o.heat, '#ffb52e');

		}, 1000);
		leds(9, X, 0.7515, 0.199, 0.018, '#a6ff1a', '#2c3a10');

		// Tall vents in silver frames, one left of the clocks, two around the screen, a flat one in front of the passenger
		const vent = (x, y, w, h, slant = 0) => {

			const o = [[x + w, y - h], [x + w + slant, y + h], [x - w, y + h], [x - w + slant, y - h]];
			piece(o, 0.014, dark); rim(o, 0.016, 0.003, silver);
			bundle(Array.from({ length: Math.round(h / 0.008) }, (_, i, n = Math.round(h / 0.008)) => brick(w * 1.7, 0.003, 0.008, x, y - Y + ((i + 0.5) / n - 0.5) * h * 1.7, -0.019)), carbon, plate);
			shiny(box(0.012, 0.006, 0.008, x, y - Y, -0.023, chrome, plate));

		};
		vent(0.349, 0.662, 0.014, 0.04, 0.004); vent(0.024, 0.654, 0.024, 0.048, 0.004); vent(-0.222, 0.65, 0.024, 0.045, -0.004); vent(-0.46, 0.672, 0.042, 0.019);
		shiny(box(0.152, 0.112, 0.006, -0.099, 0.65 - Y, -0.012, silver, plate)); box(0.142, 0.103, 0.006, -0.099, 0.65 - Y, -0.0155, dark, plate);
		screen(0.132, 0.092, -0.099, 0.651, on(0.651) - 0.0215, lean);
		// Glove box, seams, the button that starts it all, lights
		box(0.3, 0.003, 0.004, -0.4, 0.628, on(0.628) - 0.001, seam); box(0.28, 0.1, 0.012, -0.41, 0.565, 0.206, '#1b1c22').rotation.x = 0.1; shiny(box(0.07, 0.014, 0.008, -0.33, 0.59, 0.198, carbon));
		shiny(round(0.017, 0.012, 0.03, 0.553, 0.2, chrome)); round(0.014, 0.014, 0.03, 0.553, 0.198, dark); box(0.012, 0.004, 0.002, 0.03, 0.556, 0.19, '#ffb52e', undefined, true);
		round(0.018, 0.014, 0.385, 0.565, 0.2, dark); shiny(box(0.005, 0.026, 0.006, 0.385, 0.565, 0.191, silver));

		// Console: silver frame, two rows of buttons between knobs, the lever of the automatic in its boot
		const M = -0.08;
		shiny(slab(0.19, [[0.24, 0.55], [0.2, 0.548], [0.12, 0.49], [0.03, 0.462], [-0.5, 0.445], [-0.5, 0.2], [0.24, 0.2]], silver, M)); hide(slab(0.168, [[0.22, 0.553], [0.199, 0.551], [0.119, 0.494], [0.03, 0.466], [-0.5, 0.449], [-0.5, 0.4], [0.22, 0.4]], '#17181d', M));
		for (const [i, z, y] of [[0, 0.178, 0.539], [1, 0.146, 0.516]]) {

			bundle([-1.5, -0.5, 0.5, 1.5].map((j) => brick(0.022, 0.004, 0.02, M + j * 0.025, y, z, -0.62)), i ? carbon : seam);
			for (const s of [-1, 1]) shiny(add(new THREE.CylinderGeometry(0.011, 0.012, 0.016, 12).rotateX(-0.62), i ? carbon : silver, M + s * 0.068, y + 0.003, z));

		}
		box(0.008, 0.003, 0.008, M, 0.543, 0.177, red, undefined, true).rotation.x = -0.62;
		add(new THREE.CylinderGeometry(0.014, 0.045, 0.05, 8), dark, M + 0.01, 0.485, 0.02); shiny(bundle(tube(0.008, [M + 0.01, 0.5, 0.02], [M + 0.01, 0.55, 0.012]), chrome));
		hide(box(0.034, 0.04, 0.034, M + 0.01, 0.555, 0.01, soft)); shiny(box(0.05, 0.016, 0.046, M + 0.01, 0.58, 0.006, silver)); box(0.036, 0.004, 0.03, M + 0.01, 0.5885, 0.004, dark); box(0.008, 0.003, 0.008, M + 0.01, 0.591, 0.012, red, undefined, true);

		// The wheel: thick leather, silver frames with buttons left and right, two silver legs, a broad hub with the shield
		const w = wheel(0.15, 0.0135, X, 0.648, 0.07, 0.34, '#15161b', b), flat = (points, z, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false }), color, 0, 0, z, w);
		for (const s of [-1, 1]) {

			shiny(flat([[0.05, 0.022], [0.115, 0.026], [0.142, 0.012], [0.14, -0.018], [0.1, -0.034], [0.055, -0.03]].map(([x, y]) => [x * s, y]), -0.008, 0.01, silver));
			flat([[0.056, 0.016], [0.112, 0.02], [0.131, 0.008], [0.129, -0.013], [0.1, -0.027], [0.06, -0.024]].map(([x, y]) => [x * s, y]), -0.011, 0.004, dark);
			bundle([[0.075, 0.007], [0.095, 0.008], [0.114, 0.005], [0.077, -0.014], [0.099, -0.014]].map(([x, y]) => brick(0.015, 0.011, 0.004, x * s, y, -0.012)), seam, w);
			shiny(flat([[0.012, -0.05], [0.042, -0.045], [0.034, -0.1], [0.045, -0.146], [0.008, -0.15], [0.02, -0.1]].map(([x, y]) => [x * s, y]), -0.004, 0.01, '#8c929d'));

		}
		hide(flat([[-0.05, 0.042], [0, 0.05], [0.05, 0.042], [0.064, 0.012], [0.058, -0.035], [0.034, -0.056], [0, -0.06], [-0.034, -0.056], [-0.058, -0.035], [-0.064, 0.012]], -0.024, 0.026, soft));
		const shield = [[-0.036, 0.03], [0, 0.034], [0.036, 0.03], [0.039, 0.01], [0.028, -0.024], [0.012, -0.034], [-0.012, -0.034], [-0.028, -0.024], [-0.039, 0.01]];
		flat(shield, -0.0255, 0.003, '#1a1b21'); shiny(bundle(tube(0.0016, ...[...shield, shield[0]].map(([x, y]) => [x, y, -0.026])), chrome, w));
		const bear = group(0, 0.002, -0.0275, w); imp({ add: (geo, color, x, y, z, parent = bear) => shiny(add(geo, color, x, y, z, parent)) }, 0.044, 0, 0, 0, PI, chrome);
		hide(bundle(tube(0.036, [X, 0.636, 0.085], [X, 0.6, 0.22]), dark)); bundle([-1, 1].flatMap((s) => [brick(0.08, 0.011, 0.011, X + s * 0.1, 0.638, 0.125, 0, 0, s * 0.1), brick(0.022, 0.018, 0.016, X + s * 0.147, 0.643, 0.123, 0, 0, s * 0.1)]), dark);

		// Around it: thick black pillars, sun visors, doors, seats, green mirrors, the wide one in the middle
		for (const s of [-1, 1]) {

			hide(slab(0.045, [[0.6, 0.715], [0.5, 0.715], [-0.1, 1.07], [0.0, 1.07]], soft, s * 0.525));
			hide(box(0.08, 0.05, 1.0, s * 0.58, 0.705, -0.22, soft)); hide(box(0.05, 0.5, 1.0, s * 0.59, 0.44, -0.22, dark)); shiny(box(0.014, 0.02, 0.5, s * 0.555, 0.61, -0.1, silver)); hide(box(0.05, 0.03, 0.36, s * 0.545, 0.56, -0.15, soft));
			paint(add(new THREE.SphereGeometry(0.066, 12, 8), b, s * 0.7, 0.775, 0.36)).scale.set(1.3, 0.75, 0.8); box(0.125, 0.066, 0.006, s * 0.7, 0.777, 0.303, '#9fc4e8'); box(0.09, 0.02, 0.03, s * 0.615, 0.745, 0.36, dark);
			hide(box(0.36, 0.012, 0.09, s * 0.26, 1.074, -0.09, carbon)).rotation.x = -0.12;
			hide(slab(0.34, [[0.02, 0.37], [-0.02, 0.41], [-0.4, 0.38], [-0.4, 0.3], [0.02, 0.3]], dark, s * 0.24 + 0.01));

		}
		hide(box(1.08, 0.03, 0.5, 0, 1.09, -0.32, soft));
		box(0.16, 0.044, 0.016, 0, 1.028, 0.06, dark); shiny(box(0.147, 0.034, 0.003, 0, 1.029, 0.051, '#9fc4e8')); box(0.008, 0.004, 0.003, -0.012, 1.009, 0.051, red, undefined, true); box(0.012, 0.05, 0.012, 0, 1.065, 0.055, dark);

	},

	// After a photo from the user: high up in a big car. A hood over the clocks with red stitches, screen and vents in a frame of their
	// own, a wheel with a broad hub, the lever of the automatic between the seats
	dumango(k, { wheel, gauge, live, screen, moving, wiper, group }) {

		const { box, slab, gloss, add, bundle } = k, { b, sheen, silver, red } = STEEL, X = 0.22, lean = 0.2, Y = 0.79, soft = '#25272e', dark = '#0a0b0e', piano = '#0d0e12', carbon = '#383b44', chrome = '#dfe4ec', seam = '#d41c30';
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 46), hide = (m) => gloss(m, '#565b6b', 10);
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 18).rotateX(PI / 2), color, x, y, z, parent, basic);
		dumangoSkin(k, true);
		box(1.1, 0.02, 0.07, 0, 0.845, 0.7, dark); box(1.1, 0.02, 1.3, 0, 0.25, -0.12, dark);
		wiper(0.47, 0.872, 0.65, 0.42, 1.0); wiper(0, 0.872, 0.65, 0.42, 1.0);

		// Dashboard: a deep shelf, over the clocks a hood that is drawn down on both sides
		const on = (y) => 0.31 - (0.85 - y) * lean;   // the front of the panel at this height
		hide(slab(1.14, [[0.7, 0.835], [0.5, 0.852], [0.36, 0.858], [0.305, 0.85], [0.293, 0.838], [0.27, 0.7], [0.31, 0.5], [0.7, 0.5]], soft));
		hide(slab(0.3, [[0.5, 0.845], [0.4, 0.884], [0.29, 0.892], [0.25, 0.884], [0.254, 0.876], [0.31, 0.855], [0.31, 0.83]], soft, X));
		for (const s of [-1, 1]) for (const [w, x, y] of [[0.05, 0.17, 0.012], [0.04, 0.21, 0.026]]) hide(slab(w, [[0.5, 0.845], [0.4, 0.884 - y], [0.29, 0.892 - y], [0.254 + y * 0.4, 0.884 - y], [0.258 + y * 0.4, 0.872 - y], [0.31, 0.83]], soft, X + s * x));
		bundle([brick(0.3, 0.0025, 0.003, X, 0.8925, 0.283), ...[-1, 1].flatMap((s) => [brick(0.05, 0.0025, 0.003, X + s * 0.17, 0.881, 0.285, 0, 0, -s * 0.2), brick(0.05, 0.0025, 0.003, X + s * 0.212, 0.866, 0.288, 0, 0, -s * 0.3)]), brick(0.27, 0.0025, 0.003, -0.41, 0.745, 0.272), brick(0.27, 0.0025, 0.003, -0.41, 0.739, 0.271), brick(0.12, 0.0025, 0.003, 0.48, 0.728, 0.27)], seam);

		// Everything on the panel hangs on one tilted plate. Outlines are [x, y] on it, rounded off by a curve
		const plate = group(0, Y, on(Y)), curve = (points, n = 44) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y - Y, 0)), true, 'catmullrom', 0.35).getPoints(n);
		plate.rotation.x = lean;
		const piece = (points, off, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(curve(points).map((p) => new THREE.Vector2(p.x, p.y))), { depth: 0.006, bevelEnabled: false }), color, 0, 0, -off, plate);
		const rim = (points, off, r, color) => shiny(bundle(tube(r, ...curve(points).map((p) => [p.x, p.y, -off])), color, plate));
		const nest = [[X + 0.165, 0.79], [X + 0.145, 0.85], [X + 0.08, 0.866], [X - 0.08, 0.866], [X - 0.145, 0.85], [X - 0.165, 0.79], [X - 0.13, 0.735], [X, 0.722], [X + 0.13, 0.735]];
		shiny(piece(nest, 0.012, piano)); rim(nest, 0.014, 0.0035, '#2a2c33');

		// Speed in the middle, large, a red glow behind it. Left the figures, right engine speed
		shiny(add(new THREE.TorusGeometry(0.0525, 0.0025, 5, 28), '#7a1420', X, 0.796 - Y, -0.018, plate)); for (const s of [-1, 1]) shiny(add(new THREE.TorusGeometry(0.0385, 0.002, 5, 24), '#5a1018', X + s * 0.1, 0.792 - Y, -0.018, plate));
		gauge(0.051, X, 0.796, on(0.796) - 0.021, lean, { most: 300, step: 20, named: 5, red: 999, unit: 'km/h', lit: true }, (o) => o.kmh);
		gauge(0.037, X + 0.1, 0.792, on(0.792) - 0.021, lean, { most: 7, step: 1, named: 2, red: 6, unit: 'RPM', lit: true }, (o) => o.rpm / 1000);
		live(0.062, 0.058, X - 0.101, 0.792, on(0.792) - 0.024, lean, (c, W, H, o) => {

			c.fillStyle = '#08090c'; c.fillRect(0, 0, W, H); c.textAlign = 'left';
			[['NITRO', o.nitro, o.boost ? '#ff3fd0' : '#ffa21f'], ['BOOST', Math.max(0, o.gas) * (o.rpm - 1200) / 4800, '#ff3b30'], ['HEAT', o.heat, '#ffe14a']].forEach(([name, u, color], i) => {

				const y = 11 + i * H / 3.1;
				c.fillStyle = '#c9ceda'; c.font = '700 10px "Jersey 10", monospace'; c.fillText(name, 3, y);
				c.fillStyle = '#2a2c34'; c.fillRect(3, y + 3, W - 6, 5); c.fillStyle = color; c.fillRect(3, y + 3, Math.round((W - 6) * Math.max(0, Math.min(1, u))), 5);

			});

		}, 1000);

		// Vents in chrome: six corners at the door, two around the screen in the same black frame, one for the passenger
		const vent = (o) => {

			const xs = o.map((p) => p[0]), ys = o.map((p) => p[1]), [l, r, t, u] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], n = Math.round((u - t) / 0.014);
			piece(o, 0.016, dark); rim(o, 0.018, 0.0028, silver);
			bundle(Array.from({ length: n }, (_, i) => brick((r - l) * 0.78, 0.003, 0.008, (l + r) / 2, t - Y + (i + 0.5) / n * (u - t), -0.021)), carbon, plate);
			shiny(box((r - l) * 0.3, 0.006, 0.01, (l + r) / 2, (t + u) / 2 - Y, -0.024, chrome, plate));

		};
		vent([[0.525, 0.775], [0.52, 0.815], [0.43, 0.815], [0.42, 0.79], [0.435, 0.755], [0.505, 0.75]]);
		const pod = [[0.028, 0.845], [-0.12, 0.85], [-0.275, 0.845], [-0.3, 0.8], [-0.27, 0.735], [-0.22, 0.705], [-0.02, 0.705], [0.02, 0.73], [0.035, 0.79]];
		shiny(piece(pod, 0.011, piano)); rim(pod, 0.013, 0.003, silver);
		vent([[0.022, 0.83], [-0.024, 0.835], [-0.024, 0.745], [0.012, 0.75]]); vent([[-0.222, 0.835], [-0.27, 0.83], [-0.283, 0.8], [-0.258, 0.75], [-0.222, 0.745]]); vent([[-0.42, 0.825], [-0.53, 0.82], [-0.535, 0.785], [-0.5, 0.775], [-0.42, 0.785]]);
		shiny(box(0.178, 0.126, 0.006, -0.123, 0.778 - Y, -0.0155, '#1c1d23', plate)); screen(0.164, 0.112, -0.123, 0.779, on(0.779) - 0.0215, lean);
		shiny(box(0.1, 0.006, 0.006, -0.365, 0.805 - Y, -0.012, chrome, plate)); hide(box(0.28, 0.1, 0.012, -0.41, 0.67, 0.262, '#1b1c22'));
		shiny(round(0.02, 0.014, 0.47, 0.69, 0.258, silver)); round(0.014, 0.018, 0.47, 0.69, 0.257, dark);

		// Console: a row of knobs below the screen, the lever, two cups with a ring of light
		const M = -0.06;
		hide(slab(0.21, [[0.31, 0.69], [0.262, 0.688], [0.17, 0.63], [0.08, 0.59], [-0.5, 0.57], [-0.5, 0.25], [0.31, 0.25]], '#17181d', M)); shiny(slab(0.15, [[0.24, 0.677], [0.168, 0.633], [0.08, 0.594], [-0.28, 0.581], [-0.28, 0.55], [0.24, 0.55]], piano, M));
		for (const s of [-1, 1]) { shiny(bundle(tube(0.003, ...[[0.24, 0.679], [0.168, 0.635], [0.08, 0.596], [-0.28, 0.583]].map(([z, y]) => [M + s * 0.077, y, z])), chrome)); bundle(tube(0.0016, ...[[0.255, 0.69], [0.17, 0.633], [0.08, 0.593], [-0.45, 0.574]].map(([z, y]) => [M + s * 0.099, y, z])), seam); }
		for (const x of [-0.055, 0, 0.055]) { shiny(add(new THREE.CylinderGeometry(0.014, 0.015, 0.018, 14).rotateX(-0.6), silver, M + x, 0.665, 0.214)); add(new THREE.CylinderGeometry(0.01, 0.01, 0.02, 12).rotateX(-0.6), dark, M + x, 0.6655, 0.213); }
		bundle([-0.05, -0.017, 0.017, 0.05].map((x) => brick(0.024, 0.004, 0.014, M + x, 0.646, 0.184, -0.6)), carbon); box(0.01, 0.003, 0.006, M - 0.05, 0.649, 0.184, '#ffb52e', undefined, true).rotation.x = -0.6;
		add(new THREE.CylinderGeometry(0.014, 0.046, 0.05, 8), dark, M + 0.02, 0.613, 0.06); shiny(bundle(tube(0.008, [M + 0.02, 0.63, 0.06], [M + 0.02, 0.68, 0.054]), chrome));
		hide(box(0.034, 0.04, 0.038, M + 0.02, 0.69, 0.052, soft)); shiny(box(0.044, 0.012, 0.05, M + 0.02, 0.713, 0.048, '#3a3d46')); box(0.008, 0.003, 0.02, M + 0.02, 0.72, 0.044, red, undefined, true);
		for (const z of [-0.05, -0.14]) { add(new THREE.TorusGeometry(0.034, 0.0035, 5, 22).rotateX(PI / 2), '#d8ecff', M, 0.59 + z * 0.03, z, undefined, true); add(new THREE.CylinderGeometry(0.033, 0.033, 0.004, 18), '#050507', M, 0.589 + z * 0.03, z); }
		hide(box(0.2, 0.06, 0.26, M, 0.6, -0.37, soft));

		// The wheel: thick, two broad spokes with buttons, a silver fork below, the fruit in the shield
		const w = wheel(0.152, 0.0145, X, 0.772, 0.14, 0.34, '#17181d', red), flat = (points, z, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false }), color, 0, 0, z, w);
		for (const s of [-1, 1]) {

			hide(flat([[0.045, 0.03], [0.142, 0.028], [0.146, -0.02], [0.05, -0.04]].map(([x, y]) => [x * s, y]), -0.006, 0.01, soft));
			flat([[0.066, 0.024], [0.118, 0.022], [0.122, -0.022], [0.072, -0.03]].map(([x, y]) => [x * s, y]), -0.01, 0.004, dark);
			bundle([[0.08, 0.012], [0.104, 0.011], [0.092, -0.002], [0.082, -0.018], [0.108, -0.015]].map(([x, y]) => brick(0.017, 0.01, 0.004, x * s, y, -0.012)), carbon, w);
			shiny(flat([[0.014, -0.05], [0.036, -0.05], [0.054, -0.142], [0.03, -0.148]].map(([x, y]) => [x * s, y]), -0.006, 0.01, '#8c929d'));

		}
		shiny(flat([[-0.034, -0.128], [0.034, -0.128], [0.05, -0.143], [0, -0.151], [-0.05, -0.143]], -0.006, 0.01, '#8c929d'));
		hide(flat([[-0.056, 0.044], [0, 0.05], [0.056, 0.044], [0.066, 0.014], [0.058, -0.036], [0.034, -0.056], [0, -0.06], [-0.034, -0.056], [-0.058, -0.036], [-0.066, 0.014]], -0.024, 0.026, soft));
		const shield = [[-0.038, 0.033], [0, 0.037], [0.038, 0.033], [0.04, 0.008], [0.026, -0.03], [0, -0.037], [-0.026, -0.03], [-0.04, 0.008]];
		flat(shield, -0.0255, 0.003, '#1a1b21'); shiny(bundle(tube(0.0018, ...[...shield, shield[0]].map(([x, y]) => [x, y, -0.026])), chrome, w));
		mango({ add: (geo, color, x, y, z, parent = w) => shiny(add(geo, color, x, y, z, parent)) }, 0.042, 0, -0.001, -0.027, PI);
		hide(bundle(tube(0.036, [X, 0.755, 0.155], [X, 0.72, 0.29]), dark)); bundle([-1, 1].flatMap((s) => [brick(0.08, 0.011, 0.011, X + s * 0.1, 0.757, 0.195, 0, 0, s * 0.1), brick(0.022, 0.018, 0.016, X + s * 0.147, 0.762, 0.193, 0, 0, s * 0.1)]), dark);

		// Around it: pillars, a high roof, doors with a red seam, seats, black mirrors
		for (const s of [-1, 1]) {

			hide(slab(0.045, [[0.72, 0.845], [0.62, 0.845], [0.04, 1.2], [0.14, 1.2]], soft, s * 0.545));
			hide(box(0.08, 0.05, 1.1, s * 0.58, 0.815, -0.15, soft)); hide(box(0.05, 0.55, 1.1, s * 0.59, 0.53, -0.15, dark)); shiny(box(0.014, 0.018, 0.44, s * 0.555, 0.735, 0, piano)); shiny(box(0.016, 0.008, 0.09, s * 0.55, 0.77, 0.12, chrome)); hide(box(0.05, 0.03, 0.4, s * 0.545, 0.69, -0.08, soft)); box(0.004, 0.0025, 0.4, s * 0.518, 0.706, -0.08, seam);
			shiny(box(0.15, 0.105, 0.08, s * 0.705, 0.895, 0.45, piano)); box(0.132, 0.086, 0.006, s * 0.705, 0.895, 0.405, '#9fc4e8'); box(0.09, 0.024, 0.04, s * 0.615, 0.852, 0.45, dark);
			hide(box(0.36, 0.012, 0.09, s * 0.27, 1.225, -0.09, carbon)).rotation.x = -0.05;
			hide(slab(0.34, [[0.06, 0.45], [0.02, 0.49], [-0.4, 0.46], [-0.4, 0.38], [0.06, 0.38]], dark, s * 0.25)); bundle([-0.1, 0.1].map((x) => brick(0.003, 0.003, 0.36, s * 0.25 + x, 0.478, -0.18, 0.07)), seam);

		}
		hide(box(1.1, 0.03, 0.5, 0, 1.225, -0.37, soft));
		box(0.17, 0.05, 0.016, 0, 1.135, 0.17, dark); shiny(box(0.156, 0.038, 0.003, 0, 1.136, 0.161, '#9fc4e8')); box(0.012, 0.06, 0.012, 0, 1.18, 0.165, dark);

	},

	// After a photo from the user: everything bends round the driver. A square wheel, one wide display under a hood, the screen turned towards
	// the seat, and a long ridge with a row of buttons that walls off the passenger. Black leather, red stitches
	traube(k, { yoke, live, screen, moving, wiper, group }) {

		const { box, slab, gloss, add, bundle } = k, { b, sheen, silver, red } = VINE, X = 0.2, lean = 0.2, soft = '#23242c', dark = '#0a0b0f', carbon = '#363844', chrome = '#dfe4ec', seam = '#d41c30';
		const shiny = (m) => gloss(m, '#ffffff', 50), paint = (m) => gloss(m, sheen, 60), hide = (m) => gloss(m, '#5d6070', 10);
		const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 18).rotateX(PI / 2), color, x, y, z, parent, basic);
		vineSkin(k, true);
		box(1.05, 0.02, 0.06, 0, 0.678, 0.54, dark); box(1.1, 0.02, 1.2, 0, 0.2, -0.2, dark);
		wiper(0.44, 0.705, 0.5, 0.4, 1.05); wiper(0, 0.705, 0.5, 0.4, 1.05);

		// Dashboard: low, higher above the display, a slim vent all along the passenger's side
		const on = (y) => 0.238 - (0.7 - y) * lean;   // the front of the panel at this height
		hide(slab(1.12, [[0.53, 0.67], [0.4, 0.685], [0.28, 0.692], [0.232, 0.688], [0.215, 0.675], [0.2, 0.56], [0.24, 0.4], [0.53, 0.4]], soft));
		hide(slab(0.33, [[0.42, 0.68], [0.32, 0.712], [0.22, 0.722], [0.182, 0.718], [0.186, 0.71], [0.24, 0.695]], soft, X + 0.01));
		for (const s of [-1, 1]) shiny(slab(0.008, [[0.24, 0.72], [0.183, 0.717], [0.196, 0.59], [0.24, 0.59]], silver, X + 0.01 + s * 0.162));
		hide(slab(0.36, [[0.24, 0.6], [0.178, 0.594], [0.17, 0.58], [0.2, 0.55], [0.24, 0.55]], soft, X + 0.01));
		bundle([brick(0.33, 0.0025, 0.003, X + 0.01, 0.7235, 0.222), brick(0.35, 0.0025, 0.003, X + 0.01, 0.594, 0.177), brick(0.36, 0.0025, 0.003, -0.37, 0.692, 0.236), brick(0.36, 0.0025, 0.003, -0.37, 0.6, 0.206)], seam);
		box(0.34, 0.03, 0.006, -0.38, 0.655, on(0.655) - 0.024, dark); shiny(box(0.36, 0.004, 0.008, -0.38, 0.636, on(0.636) - 0.02, chrome)); bundle([0, 1].map((i) => brick(0.33, 0.003, 0.006, -0.38, 0.65 + i * 0.01, on(0.65) - 0.028)), carbon);
		box(0.07, 0.03, 0.006, 0.47, 0.65, on(0.65) - 0.024, dark); shiny(box(0.08, 0.004, 0.008, 0.47, 0.632, on(0.632) - 0.022, chrome));

		// The display, all of it below the rim of the wheel: revs as a sweep of bars, speed, beside it nitro and heat, boost of the turbos
		box(0.312, 0.104, 0.008, X + 0.01, 0.655, on(0.655) - 0.014, dark).rotation.x = lean;
		let spool = 0;
		live(0.3, 0.094, X + 0.01, 0.655, on(0.655) - 0.021, lean, (c, W, H, o) => {

			const glow = c.createLinearGradient(0, 0, 0, H); glow.addColorStop(0, '#07060e'); glow.addColorStop(1, '#3a1080');
			c.fillStyle = glow; c.fillRect(0, 0, W, H);
			const n = 32, share = o.rpm / 8000, font = (h) => { c.font = `700 ${h}px "Jersey 10", monospace`; };
			for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = 5 + 11 * u; c.fillStyle = u > 0.9 ? share > u ? '#ff2238' : '#4a1020' : share > u ? u > 0.75 ? '#ffc21f' : '#f4f0ff' : '#2c2050'; c.fillRect(8 + i * (W - 16) / n, 47 - h, (W - 16) / n - 2, h); }
			c.textAlign = 'center'; c.fillStyle = '#ffffff'; font(34); c.fillText(Math.round(o.kmh), W / 2, 76);
			font(11); c.fillStyle = '#b9a6e8'; c.fillText('km/h', W / 2, 88);
			spool += (Math.max(0, o.gas) * Math.min(1, o.rpm / 5000) - spool) * 0.25;
			const bar = (x, name, u, color) => { c.textAlign = 'left'; c.fillStyle = '#b9a6e8'; font(11); c.fillText(name, x, 61); c.fillStyle = '#1a1235'; c.fillRect(x, 65, 74, 9); c.fillStyle = color; c.fillRect(x, 65, Math.round(74 * Math.max(0, Math.min(1, u))), 9); };
			bar(10, 'NITRO', o.nitro, o.boost ? '#ff3fd0' : '#b46bff'); bar(W - 84, 'BOOST', spool, '#ff2238');
			c.fillStyle = '#1a1235'; c.fillRect(10, 80, 74, 4); c.fillStyle = '#ffb52e'; c.fillRect(10, 80, 74 * Math.min(1, o.heat), 4);

		}, 1000);

		// The screen in the middle, turned towards the driver
		const turn = -0.24, face = group(-0.068, 0.655, 0.196); face.rotation.set(-lean, PI + turn, 0, 'YXZ');
		shiny(box(0.172, 0.112, 0.012, 0, 0, -0.007, carbon, face)); box(0.162, 0.102, 0.004, 0, 0, 0, dark, face);
		screen(0.148, 0.09, -0.068, 0.655, 0.196, lean); face.add(moving.screen.m); moving.screen.m.position.set(0, 0, 0.004); moving.screen.m.rotation.set(0, 0, 0);
		shiny(box(0.15, 0.004, 0.02, -0.06, 0.583, 0.186, chrome)); box(0.14, 0.018, 0.01, -0.06, 0.572, 0.188, dark);

		// The ridge: from the dashboard down to the seats, one button after the other on it
		const way = [[-0.172, 0.672, 0.225], [-0.166, 0.62, 0.14], [-0.158, 0.545, 0], [-0.152, 0.5, -0.14], [-0.15, 0.485, -0.5]];
		hide(bundle(way.slice(1).map((q, i) => { const p = way[i], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dy, dz); return brick(0.036, 0.05, l + 0.02, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.025, (p[2] + q[2]) / 2, -Math.atan2(-dy, -dz) * -1); }), soft));
		const along = (u) => { const i = Math.min(3, Math.floor(u * 2) + 0), f = u * 2 - i, [p, q] = [way[i], way[i + 1]]; return [...p.map((v, n) => v + (q[n] - v) * f), Math.atan2(q[1] - p[1], p[2] - q[2])]; };
		shiny(bundle(Array.from({ length: 12 }, (_, i) => { const [x, y, z, a] = along(0.2 + i * 0.075); return brick(0.02, 0.006, 0.014, x, y + 0.002, z, -a); }), chrome));
		bundle(tube(0.0016, ...way.map(([x, y, z]) => [x + 0.017, y + 0.002, z])), seam);

		// Console: switches of the gearbox, the knob for the modes, two cups
		const M = -0.05;
		hide(slab(0.18, [[0.24, 0.55], [0.19, 0.53], [0.05, 0.46], [-0.5, 0.435], [-0.5, 0.2], [0.24, 0.2]], '#17181f', M));
		shiny(bundle([0, 1, 2, 3].map((i) => brick(0.028, 0.01, 0.017, M + 0.03, 0.524 - i * 0.0125, 0.172 - i * 0.025, -0.46)), chrome)); box(0.012, 0.002, 0.006, M + 0.03, 0.531, 0.171, red, undefined, true);
		shiny(add(new THREE.CylinderGeometry(0.021, 0.023, 0.018, 16).rotateX(-0.2), silver, M + 0.03, 0.468, 0.035)); add(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 12).rotateX(-0.2), dark, M + 0.03, 0.4695, 0.035);
		for (const z of [-0.06, -0.15]) { shiny(add(new THREE.TorusGeometry(0.031, 0.004, 5, 20).rotateX(PI / 2), chrome, M + 0.01, 0.458 + z * 0.04, z)); add(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 18), '#050507', M + 0.01, 0.457 + z * 0.04, z); }

		// The wheel: nearly square, two spokes, red stitches, the grapes in a frame of six corners
		const w = yoke(X, 0.628, 0.062, 0.34, 2.1), flatly = (points, z, h, color) => add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false }), color, 0, 0, z, w);
		const ring = (r, z = 0) => Array.from({ length: 33 }, (_, i) => { const a = i / 32 * PI * 2, c = Math.cos(a), s = Math.sin(a), k = r / (Math.abs(c) ** 3.6 + Math.abs(s) ** 3.6) ** (1 / 3.6); return [c * k * 1.06, s * k * 0.92, z]; });
		hide(bundle(tube(0.0135, ...ring(0.134)), '#15161c', w)); bundle(tube(0.0016, ...ring(0.1235, -0.007)), seam, w); box(0.022, 0.03, 0.029, 0, 0.123, 0, red, w);
		for (const s of [-1, 1]) {

			hide(flatly([[0.045, 0.022], [0.134, 0.026], [0.134, -0.03], [0.045, -0.035]].map(([x, y]) => [x * s, y]), -0.004, 0.01, dark));
			shiny(flatly([[0.058, 0.008], [0.126, 0.018], [0.13, -0.006], [0.075, -0.05], [0.062, -0.048]].map(([x, y]) => [x * s, y]), -0.009, 0.006, silver));
			flatly([[0.068, 0.002], [0.119, 0.01], [0.121, -0.005], [0.076, -0.038]].map(([x, y]) => [x * s, y]), -0.0115, 0.004, dark);
			bundle([[0.083, -0.004], [0.104, 0], [0.083, -0.018], [0.103, -0.011]].map(([x, y]) => brick(0.014, 0.009, 0.004, x * s, y, -0.013)), carbon, w);

		}
		const hub = [[-0.05, 0.034], [-0.03, 0.046], [0.03, 0.046], [0.05, 0.034], [0.054, -0.012], [0.03, -0.054], [-0.03, -0.054], [-0.054, -0.012]];
		hide(flatly(hub, -0.022, 0.026, soft)); bundle(tube(0.0014, ...[...hub, hub[0]].map(([x, y]) => [x * 0.94, y * 0.94, -0.0225])), seam, w);
		const badge = [0, 1, 2, 3, 4, 5, 6].map((i) => [Math.sin(i * PI / 3) * 0.031, Math.cos(i * PI / 3) * 0.031, -0.0235]);
		shiny(bundle(tube(0.0016, ...badge), chrome, w));
		const bunch = group(0, 0, -0.024, w); grapes({ add: (geo, color, x, y, z, parent = bunch) => shiny(add(geo, color, x, y, z, parent)) }, 0.042, 0, 0, 0, [0, PI]);
		hide(bundle(tube(0.026, [X, 0.588, 0.08], [X, 0.565, 0.21]), dark)); shiny(bundle([-1, 1].flatMap((s) => [brick(0.07, 0.01, 0.01, X + s * 0.105, 0.608, 0.115, 0, 0, s * 0.12), brick(0.02, 0.05, 0.006, X + s * 0.12, 0.623, 0.085, 0, 0, -s * 0.2)]), carbon));

		// Around it: raked pillars, low roof, doors with a silver line, seats with red belts, mirrors
		for (const s of [-1, 1]) {

			hide(slab(0.036, [[0.52, 0.685], [0.44, 0.685], [-0.12, 1.02], [-0.03, 1.02]], soft, s * 0.505));
			hide(box(0.07, 0.04, 1.0, s * 0.565, 0.67, -0.25, soft)); hide(box(0.05, 0.5, 1.0, s * 0.575, 0.41, -0.25, dark)); shiny(box(0.014, 0.008, 0.6, s * 0.545, 0.61, -0.12, silver)); box(0.014, 0.0025, 0.7, s * 0.537, 0.645, -0.12, seam); round(0.045, 0.01, s * 0.545, 0.54, 0.05, carbon).rotation.y = PI / 2;
			paint(add(new THREE.SphereGeometry(0.066, 12, 8), b, s * 0.69, 0.74, 0.34)).scale.set(1.25, 0.72, 0.8); box(0.12, 0.06, 0.006, s * 0.69, 0.742, 0.283, '#9fc4e8'); box(0.09, 0.018, 0.03, s * 0.605, 0.707, 0.34, dark);
			hide(slab(0.34, [[0.02, 0.35], [-0.02, 0.39], [-0.4, 0.36], [-0.4, 0.29], [0.02, 0.29]], dark, s * 0.24 + 0.01));

		}
		hide(box(1.05, 0.03, 0.4, 0, 1.075, -0.38, soft));
		box(0.14, 0.036, 0.014, 0, 0.985, 0.05, dark); shiny(box(0.128, 0.027, 0.003, 0, 0.985, 0.042, '#9fc4e8')); box(0.01, 0.05, 0.01, 0, 1.015, 0.045, dark);

	},

	// After photos from the user: a flat black sheet with round clocks in silver rings, rows of toggles with their names, a cage all around, braces
	// across the windscreen, a net instead of a window. Nothing in here is made of anything soft but the wheel
	stockcar( k, { wheel, gauge, screen, sticker, leds, wiper, group } ) {

		const { box, slab, gloss, add, bundle } = k, { d, r, b, steel, w } = JAW, X = 0.2, sheet = '#1b1c23', dark = '#0a0b0f', pipe = '#8b91a0', lean = 0.12;
		const shiny = ( m ) => gloss( m, '#ffffff', 50 ), round = ( rad, l, x, y, z, color, parent, basic ) => add( new THREE.CylinderGeometry( rad, rad, l, 18 ).rotateX( PI / 2 ), color, x, y, z, parent, basic );
		const ring = ( rad, thick, x, y, z ) => { const m = shiny( add( new THREE.TorusGeometry( rad, thick, 5, 26 ), steel, x, y, z ) ); m.rotation.x = lean; return m; };
		k.body.position.y = -LOW;   // as low as the car
		jawSkin( k, true );
		box( 1.05, 0.02, 0.06, 0, 0.683, 0.54, dark ); box( 1.1, 0.02, 1.2, 0, 0.2, - 0.2, dark );
		wiper( - 0.1, 0.735, 0.49, 0.4, 0.95 );

		// The panel: folded sheet metal, a shelf up to the windscreen, rivets along the edge
		slab( 1.12, [ [ 0.54, 0.69 ], [ 0.27, 0.722 ], [ 0.262, 0.716 ], [ 0.225, 0.4 ], [ 0.54, 0.4 ] ], sheet );
		const on = ( y ) => 0.262 - ( 0.716 - y ) * 0.117;   // the front of the panel at this height
		bundle( Array.from( { length: 19 }, ( _, i ) => brick( 0.007, 0.007, 0.004, - 0.52 + i * 0.058, 0.709, on( 0.709 ) - 0.001, lean ) ), steel );
		const clock = ( rad, x, y, scale, of ) => { round( rad + 0.005, 0.012, x, y, on( y ) + 0.002, dark ).rotation.x = lean; ring( rad + 0.003, 0.0045, x, y, on( y ) - 0.005 ); gauge( rad, x, y, on( y ) - 0.007, lean, scale, of ); };
		const small = ( unit, red = 9 ) => ( { most: 1, step: 0.25, named: 9, red, unit, small: true, pale: true } );
		clock( 0.052, X, 0.64, { most: 11, step: 0.5, named: 2, red: 9, unit: 'x1000', plain: true }, ( o ) => o.rpm / 1000 );
		clock( 0.026, X + 0.093, 0.666, small( 'OIL' ), ( o ) => Math.min( 0.85, 0.3 + o.rpm / 12000 ) );
		clock( 0.026, X + 0.093, 0.603, small( 'H2O', 0.9 ), ( o ) => o.heat );
		clock( 0.026, X - 0.093, 0.666, small( 'NOS' ), ( o ) => o.nitro );
		clock( 0.026, X - 0.093, 0.603, small( 'VOLT' ), ( o ) => 0.55 + Math.min( 0.2, o.rpm / 30000 ) );
		clock( 0.036, X - 0.172, 0.65, { most: 360, step: 30, named: 4, red: 999, unit: 'km/h', plain: true, pale: true }, ( o ) => o.kmh );
		// Lights for the nitro on the shelf, as others have them for changing up
		box( 0.02, 0.03, 0.02, X, 0.73, 0.27, dark ); box( 0.15, 0.022, 0.024, X, 0.753, 0.262, dark ); leds( 9, X, 0.7545, 0.248, 0.0155, '#ffc62e', '#4a3410' );

		// Toggles with their names: left of the wheel close to the door, the others in the middle
		const names = ( list, x, y, gap, size = 0.026 ) => sticker( gap * list.length, size, x, y, on( y ) - 0.002, lean, ( c, W, H ) => { c.fillStyle = '#f4f4f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${ Math.round( H * 0.86 ) }px "Jersey 10", monospace`; list.forEach( ( t, i ) => c.fillText( t, W * ( i + 0.5 ) / list.length, H / 2, W / list.length * 0.94 ) ); }, 1300 );
		const toggles = ( list, x, y, gap, flips ) => {

			const at = list.map( ( _, i ) => x + ( ( list.length - 1 ) / 2 - i ) * gap );
			names( list, x, y + 0.026, gap );
			shiny( bundle( at.map( ( a ) => new THREE.CylinderGeometry( 0.0085, 0.0085, 0.006, 10 ).rotateX( PI / 2 ).translate( a, y, on( y ) - 0.002 ) ), steel ) );
			shiny( bundle( at.map( ( a, i ) => brick( 0.006, 0.022, 0.006, a, y + ( flips[ i ] ? 0.007 : - 0.007 ), on( y ) - 0.011, flips[ i ] ? - 0.7 : 0.7 ) ), '#eef1f6' ) );

		};
		toggles( [ 'GO', 'FAN', 'JAM' ], X + 0.226, 0.664, 0.058, [ 1, 1, 0 ] );
		toggles( [ 'ICE', 'OIL', 'TEA' ], X + 0.226, 0.595, 0.058, [ 0, 1, 0 ] );
		toggles( [ 'L', 'L', 'L', 'R' ], - 0.075, 0.592, 0.045, [ 1, 1, 1, 0 ] );
		box( 0.03, 0.034, 0.006, - 0.1425, 0.588, on( 0.6 ) - 0.022, r ).rotation.x = lean;   // the one for right turns is covered up
		// Red battery switch, a coiled cable, the map taped to the sheet
		round( 0.024, 0.008, - 0.06, 0.66, on( 0.66 ), b ).rotation.x = lean; round( 0.012, 0.02, - 0.06, 0.66, on( 0.66 ) - 0.01, r ); shiny( add( new THREE.BoxGeometry( 0.036, 0.011, 0.012 ).rotateZ( 0.5 ), r, - 0.06, 0.66, on( 0.66 ) - 0.022 ) );
		const coil = Array.from( { length: 70 }, ( _, i ) => { const u = i / 69, a = i * 0.95; return [ - 0.5 + u * 0.32 + Math.cos( a ) * 0.004, 0.565 - Math.sin( u * PI ) * 0.03 + Math.sin( a ) * 0.011, on( 0.57 ) - 0.02 + Math.cos( a ) * 0.011 ]; } );
		bundle( tube( 0.0035, ...coil ), '#2f313b' );
		box( 0.186, 0.106, 0.004, - 0.345, 0.655, on( 0.655 ) - 0.002, '#e9e6da' ).rotation.x = lean; screen( 0.17, 0.092, - 0.345, 0.655, on( 0.655 ) - 0.006, lean );
		for ( const [ x, y, a ] of [ [ - 0.257, 0.7, 0.7 ], [ - 0.433, 0.7, - 0.7 ], [ - 0.257, 0.61, - 0.7 ], [ - 0.433, 0.61, 0.7 ] ] ) box( 0.04, 0.014, 0.002, x, y, on( y ) - 0.0085, '#a9aeb9' ).rotation.set( lean, 0, a );
		sticker( 0.105, 0.046, - 0.165, 0.665, on( 0.665 ) - 0.003, lean, ( c, W, H ) => { c.fillStyle = b; c.fillRect( 0, 0, W, H ); c.fillStyle = d; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${ Math.round( H * 0.48 ) }px "Jersey 10", monospace`; c.fillText( 'NO', W / 2, H * 0.27 ); c.fillText( 'SNACKS', W / 2, H * 0.73, W * 0.94 ); } );

		// The wheel: thick, dished, three silver spokes with holes, a padded hub, a yellow band at the top
		const g = wheel( 0.165, 0.0145, X, 0.628, 0.055, 0.3, '#16171d', b );
		box( 0.03, 0.031, 0.031, 0, 0.165, 0, b, g );
		for ( const a of [ 0, PI, - PI / 2 ] ) { const arm = group( 0, 0, 0, g ); arm.rotation.z = a; shiny( box( 0.115, 0.03, 0.006, 0.1, 0, 0.006, steel, arm ) ); for ( const x of [ 0.075, 0.1, 0.125 ] ) round( 0.007, 0.008, x, 0, 0.005, dark, arm ); }
		gloss( round( 0.05, 0.034, 0, 0, - 0.002, '#22242c', g ), '#6a7080', 12 );
		for ( const l of [ - 1, 1 ] ) for ( const [ q, u, v ] of [ [ 0, 0, 0.012 ], [ 0.35, - 0.002, - 0.004 ] ] ) box( q ? 0.006 : 0.019, q ? 0.028 : 0.006, 0.003, l * 0.0125 + u, v, - 0.0205, b, g ).rotation.z = q;   // 77
		bundle( tube( 0.026, [ X, 0.606, 0.07 ], [ X, 0.57, 0.24 ] ), dark );

		// The cage: tubes all around, padded where the head could go, braces with holes across the windscreen
		for ( const s of [ - 1, 1 ] ) {

			gloss( bundle( [ ...tube( 0.017, [ s * 0.53, 0.3, 0.36 ], [ s * 0.52, 0.72, 0.37 ], [ s * 0.42, 1.035, 0.01 ], [ s * 0.42, 1.05, - 0.7 ] ), ...tube( 0.015, [ s * 0.55, 0.62, 0.36 ], [ s * 0.56, 0.6, - 0.7 ] ), ...tube( 0.015, [ s * 0.55, 0.47, 0.36 ], [ s * 0.56, 0.45, - 0.7 ] ) ], pipe ), '#ffffff', 30 );
			bundle( tube( 0.026, [ s * 0.5, 0.79, 0.29 ], [ s * 0.445, 0.965, 0.09 ] ), dark );
			box( 0.03, 0.5, 1.1, s * 0.592, 0.42, - 0.2, sheet ); box( 0.05, 0.03, 1.1, s * 0.585, 0.69, - 0.2, b );

		}
		gloss( bundle( [ ...tube( 0.017, [ - 0.42, 1.035, 0.01 ], [ 0.42, 1.035, 0.01 ] ), ...tube( 0.014, [ - 0.42, 1.045, - 0.02 ], [ 0.1, 1.05, - 0.7 ] ) ], pipe ), '#ffffff', 30 );
		box( 1.05, 0.02, 0.8, 0, 1.075, - 0.36, '#2a2c36' );
		for ( const x of [ - 0.02, - 0.24 ] ) {

			const from = new THREE.Vector3( x, 0.72, 0.47 ), to = new THREE.Vector3( x * 0.96, 1.05, 0.03 ), way = to.clone().sub( from ), turn = Math.atan2( way.z, way.y ), at = ( t ) => from.clone().addScaledVector( way, t );
			shiny( bundle( [ brick( 0.02, way.length(), 0.006, ...at( 0.5 ), turn ) ], steel ) );
			bundle( Array.from( { length: 9 }, ( _, i ) => brick( 0.009, 0.026, 0.009, ...at( ( i + 0.7 ) / 9.4 ), turn ) ), dark );

		}
		// The net in the window, a seat with ears, mirrors: a wide one, and a round one on the bar
		const net = [];
		for ( let i = 0; i < 7; i ++ ) net.push( ...tube( 0.0045, [ 0.545, 0.72, 0.2 - i * 0.075 ], [ 0.45, 1.02, - 0.02 - i * 0.055 ] ) );
		for ( let i = 0; i < 5; i ++ ) { const t = i / 4; net.push( ...tube( 0.0045, [ 0.545 - t * 0.095, 0.72 + t * 0.3, 0.2 - t * 0.22 ], [ 0.545 - t * 0.095, 0.72 + t * 0.3, - 0.25 - t * 0.1 ] ) ); }
		bundle( net, '#23252e' );
		box( 0.36, 0.044, 0.018, 0.02, 1.02, 0.02, dark ); shiny( box( 0.345, 0.031, 0.004, 0.02, 1.02, 0.01, '#9fc4e8' ) ); bundle( [ - 0.12, 0.16 ].map( ( x ) => brick( 0.012, 0.04, 0.012, x, 1.045, 0.02 ) ), steel );
		round( 0.034, 0.014, 0.425, 0.87, 0.13, dark ).rotation.y = 0.5; shiny( round( 0.029, 0.004, 0.421, 0.87, 0.122, '#9fc4e8' ) ).rotation.y = 0.5;

	},

	// After photos from the user: three round clocks in one hood, the big one for the engine speed with the speed in figures inside, shiny black
	// middle with a silver ring, red lettering, three spokes. Over the wings one looks between two crests
	rhabarber( { box, slab, shell, gloss, add, bundle }, { wheel, gauge, figures, screen, sticker, leds, wiper, group } ) {

		const X = 0.21, r = '#c60815', sheen = '#ff7a4a', d = '#0d0e13', soft = '#292b32', trim = '#1a1b21', shine = '#0b0b10', silver = '#aab0bb', chrome = '#e2e6ed', red = '#e0202c', glow = '#ff3a2c', lean = 0.2;
		const paint = ( m ) => gloss( m, sheen, 30 ), shiny = ( m ) => gloss( m, '#ffffff', 50 );
		const round = ( k, l, x, y, z, color, parent ) => add( new THREE.CylinderGeometry( k, k, l, 18 ).rotateX( PI / 2 ), color, x, y, z, parent );
		const ring = ( k, thick, x, y, z, color = chrome, parent, arc = PI * 2, from = 0 ) => shiny( add( new THREE.TorusGeometry( k, thick, 5, 24, arc ).rotateZ( from ), color, x, y, z, parent ) );
		// The front, as on the outside, with the rotor in the bonnet
		shell( [
			[ 1.36, 0.3, 0.2, 0.38, 0.27, 0.39, 0.36, 0.36, 0.44, 0.31, 0.475, 0.2, 0.495, 0, 0.505 ],
			[ 1.24, 0.48, 0.17, 0.53, 0.28, 0.535, 0.4, 0.5, 0.505, 0.43, 0.545, 0.28, 0.555, 0, 0.575 ],
			[ 1.05, 0.57, 0.16, 0.605, 0.3, 0.605, 0.46, 0.58, 0.635, 0.5, 0.672, 0.36, 0.612, 0, 0.64 ],
			[ 0.82, 0.58, 0.16, 0.625, 0.32, 0.625, 0.52, 0.597, 0.71, 0.515, 0.752, 0.375, 0.668, 0, 0.7 ],
			[ 0.6, 0.57, 0.16, 0.605, 0.32, 0.605, 0.55, 0.582, 0.705, 0.525, 0.745, 0.41, 0.71, 0, 0.745 ],
			[ 0.46, 0.565, 0.16, 0.595, 0.32, 0.595, 0.56, 0.572, 0.7, 0.53, 0.735, 0.45, 0.755, 0, 0.782 ],
		], () => r, r, sheen, 30 );
		const bulge = paint( add( new THREE.CylinderGeometry( 0.12, 0.25, 0.035, 3, 1 ), r, 0, 0.722, 0.74 ) ); bulge.scale.z = 1.35; bulge.rotation.x = 0.21;
		box( 1.0, 0.02, 0.07, 0, 0.768, 0.45, d ); box( 1.1, 0.02, 1.2, 0, 0.24, - 0.2, d );
		wiper( 0.44, 0.788, 0.43, 0.38, 1.05 ); wiper( 0.0, 0.788, 0.43, 0.38, 1.05 );

		// Dashboard, low and smooth. The hood over the clocks has three humps
		slab( 1.12, [ [ 0.46, 0.765 ], [ 0.4, 0.78 ], [ 0.27, 0.792 ], [ 0.21, 0.778 ], [ 0.19, 0.73 ], [ 0.2, 0.6 ], [ 0.46, 0.6 ] ], soft );
		slab( 0.3, [ [ 0.21, 0.788 ], [ 0.182, 0.784 ], [ 0.172, 0.735 ], [ 0.2, 0.728 ] ], trim, - 0.4 );   // lid in front of the passenger
		const Y = 0.752, clocks = [ [ 0.104, 0.044, 0.182 ], [ - 0.104, 0.044, 0.182 ], [ 0, 0.063, 0.174 ] ];
		for ( const [ x, k, z ] of clocks ) {

			const hood = add( new THREE.CylinderGeometry( k + 0.009, k + 0.012, 0.07, 22, 1, true ).rotateX( - PI / 2 ), soft, X + x, Y + 0.002, z + 0.028 ); hood.material.side = THREE.DoubleSide;
			round( k + 0.008, 0.004, X + x, Y, z + 0.008, d ).rotation.x = lean;
			ring( k + 0.002, 0.0026, X + x, Y, z - 0.001 ).rotation.x = lean;

		}
		gauge( 0.044, X + 0.104, Y, 0.181, lean, { most: 1, step: 0.25, named: 9, red: 9, unit: 'C', small: true }, ( o ) => o.nitro );
		gauge( 0.044, X - 0.104, Y, 0.181, lean, { most: 1, step: 0.25, named: 9, red: 1, unit: 'H', small: true }, ( o ) => o.heat );
		gauge( 0.063, X, Y, 0.173, lean, { most: 10, step: 0.5, named: 4, red: 9, unit: '', plain: true }, ( o ) => o.rpm / 1000 );
		figures( 0.046, 0.041, X, Y - 0.042, 0.159, lean, '#ffffff', false );
		leds( 6, X, Y + 0.079, 0.17, 0.013, glow, '#3a1a1c' );

		// Vents: one in the corner on either side
		for ( const x of [ 0.45, - 0.5 ] ) { round( 0.045, 0.02, x, 0.742, 0.192, trim ); ring( 0.037, 0.0035, x, 0.742, 0.18 ); round( 0.034, 0.01, x, 0.742, 0.184, d ); bundle( [ - 0.5, 0, 0.5 ].map( ( t ) => brick( 0.064 * Math.sqrt( 1 - t * t ), 0.004, 0.006, x, 0.742 + t * 0.034, 0.177, 0, 0, 0.35 ) ), soft ); }

		// The middle: red lettering under a lid, two vents, below them the sat nav in a silver ring, all of it black and shiny
		const M = - 0.075;
		slab( 0.2, [ [ 0.36, 0.79 ], [ 0.24, 0.808 ], [ 0.178, 0.798 ], [ 0.19, 0.78 ], [ 0.36, 0.78 ] ], trim, M );
		shiny( slab( 0.2, [ [ 0.2, 0.792 ], [ 0.176, 0.788 ], [ 0.166, 0.6 ], [ 0.2, 0.6 ] ], shine, M ) );
		for ( const s of [ - 1, 1 ] ) slab( 0.012, [ [ 0.3, 0.802 ], [ 0.17, 0.796 ], [ 0.155, 0.6 ], [ 0.2, 0.6 ] ], soft, M + s * 0.106 );
		sticker( 0.172, 0.019, M, 0.782, 0.172, 0.06, ( c, w, h ) => { c.fillStyle = '#5a0a10'; c.fillRect( 0, 0, w, h ); c.fillStyle = '#ff5a4a'; c.font = `700 ${ h }px "Jersey 10", monospace`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText( 'JAM FM', 5, h / 2 + 1 ); c.textAlign = 'right'; c.fillText( '99.9', w - 5, h / 2 + 1 ); } );
		for ( const s of [ - 1, 1 ] ) { box( 0.082, 0.027, 0.004, M + s * 0.046, 0.754, 0.172, d ); bundle( [ - 1, 0, 1 ].map( ( i ) => brick( 0.08, 0.0035, 0.008, M + s * 0.046, 0.754 + i * 0.008, 0.169, 0.3 ) ), '#3a3c45' ); box( 0.012, 0.008, 0.006, M + s * 0.046, 0.754, 0.164, silver ); }
		shiny( add( new THREE.CylinderGeometry( 0.024, 0.024, 0.006, 14, 1, false, - PI / 2, PI ).rotateX( PI / 2 ), silver, M, 0.734, 0.167 ) ); box( 0.01, 0.007, 0.003, M, 0.738, 0.163, red, undefined, true );
		box( 0.108, 0.08, 0.006, M, 0.689, 0.168, d ); screen( 0.1, 0.0725, M, 0.689, 0.1635, 0.06 );
		ring( 0.077, 0.003, M, 0.69, 0.165, chrome, undefined, PI + 0.5, PI - 0.25 );
		const keys = [ - 1, 1 ].flatMap( ( s ) => [ 0, 1, 2, 3 ].map( ( i ) => brick( 0.022, 0.014, 0.006, M + s * 0.0705, 0.717 - i * 0.017, 0.166 ) ) ); shiny( bundle( keys, '#5b5f6a' ) );
		for ( const s of [ - 1, 1 ] ) { round( 0.018, 0.012, M + s * 0.062, 0.62, 0.162, silver ); round( 0.013, 0.016, M + s * 0.062, 0.62, 0.16, d ); }
		// What it sounds like, as a sticker
		sticker( 0.085, 0.05, - 0.246, 0.752, 0.165, 0.2, ( c, w, h ) => {

			const star = ( k, color ) => { c.fillStyle = color; c.beginPath(); for ( let i = 0; i < 22; i ++ ) { const a = i / 22 * PI * 2, q = ( i % 2 ? 0.7 : 1 ) * k; c.lineTo( w / 2 + Math.cos( a ) * w / 2 * q, h / 2 + Math.sin( a ) * h / 2 * q ); } c.fill(); };
			star( 1, '#e0202c' ); star( 0.86, '#ffd21f' );
			c.translate( w / 2, h / 2 ); c.rotate( - 0.12 ); c.font = `700 ${ Math.round( h * 0.46 ) }px "Jersey 10", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b1c25'; c.fillText( 'BRAP!', 0, 0 );

		} );

		// The wheel: thick rim, round hub in a silver ring, two shiny arms with buttons, one down. In the middle the rotor
		const w = wheel( 0.148, 0.0125, X, 0.703, 0.06, 0.36, d, red );
		for ( const s of [ - 1, 1 ] ) { shiny( box( 0.085, 0.036, 0.012, s * 0.1, 0.004, 0, shine, w ) ); bundle( [ [ 0.085, 0.011 ], [ 0.108, 0.011 ], [ 0.085, - 0.004 ], [ 0.108, - 0.004 ] ].map( ( [ x, y ] ) => brick( 0.018, 0.009, 0.004, s * x, y, - 0.008 ) ), '#7b808c', w ); }
		for ( const s of [ - 1, 1 ] ) box( 0.012, 0.085, 0.012, s * 0.02, - 0.1, 0, soft, w );
		shiny( box( 0.03, 0.085, 0.01, 0, - 0.1, 0.001, shine, w ) );
		round( 0.052, 0.026, 0, - 0.002, - 0.004, soft, w ); ring( 0.032, 0.004, 0, 0.002, - 0.018, silver, w ); round( 0.03, 0.004, 0, 0.002, - 0.017, shine, w );
		const rotor = shiny( add( new THREE.CylinderGeometry( 0.021, 0.021, 0.005, 3 ).rotateX( PI / 2 ), chrome, 0, 0.002, - 0.02, w ) ); round( 0.0065, 0.007, 0, 0.002, - 0.021, shine, w ); rotor.rotation.z = 0;
		bundle( [ - 1, 1 ].flatMap( ( s ) => [ brick( 0.075, 0.011, 0.011, X + s * 0.105, 0.717, 0.115, 0, 0, s * 0.12 ), brick( 0.02, 0.019, 0.016, X + s * 0.15, 0.7225, 0.113, 0, 0, s * 0.12 ) ] ), shine );   // stalks

		// Around it: dark roof, raked pillars, doors, mirrors
		for ( const s of [ - 1, 1 ] ) {

			slab( 0.03, [ [ 0.47, 0.79 ], [ 0.4, 0.79 ], [ - 0.13, 1.11 ], [ - 0.06, 1.11 ] ], trim, s * 0.5 );
			box( 0.07, 0.04, 1.0, s * 0.56, 0.745, - 0.25, soft ); box( 0.05, 0.5, 1.0, s * 0.57, 0.48, - 0.25, trim );
			shiny( box( 0.012, 0.018, 0.09, s * 0.52, 0.69, 0.04, chrome ) );
			box( 0.1, 0.025, 0.05, s * 0.6, 0.755, 0.33, d ); paint( box( 0.14, 0.085, 0.1, s * 0.685, 0.8, 0.315, r ) ); box( 0.12, 0.068, 0.006, s * 0.685, 0.802, 0.262, '#9fc4e8' );

		}
		box( 1.02, 0.03, 0.5, 0, 1.12, - 0.34, trim );
		box( 0.12, 0.034, 0.014, 0, 1.065, 0.03, d ); box( 0.108, 0.025, 0.003, 0, 1.065, 0.022, '#9fc4e8' ); box( 0.01, 0.05, 0.01, 0, 1.095, 0.02, d );

	},

	// After photos from the user: a bare aluminium panel full of switches with labels, pale gauges, a wheel with drilled spokes, nets for
	// windows, padded tubes and no windscreen. The tablet in its holder shows the small map, the trip computer the speed
	kaefer( k, { wheel, gauge, figures, screen, leds, group } ) {

		const { box, slab, gloss, add, bundle } = k, { b, shine, d, tube: grey, red } = BAJA, X = 0.19, alu = '#b4b9c0', dull = '#969ca5', chrome = '#dfe3ea', w = '#f4f4ee', amber = '#ff9a1a', soft = '#1f2027';
		const paint = ( m ) => gloss( m, shine, 24 );
		bajaNose( k );
		box( 0.9, 0.02, 1.1, 0, 0.3, - 0.1, d );
		// The panel, bolted together from sheets
		gloss( slab( 0.86, [ [ 0.35, 0.925 ], [ 0.3, 0.955 ], [ 0.275, 0.945 ], [ 0.255, 0.73 ], [ 0.35, 0.73 ] ], alu ), '#ffffff', 30 );
		const lean = 0.09, on = ( y ) => 0.273 - ( 0.945 - y ) * 0.093;   // the front of the panel at this height
		const flat = ( wide, high, x, y, out = 0 ) => brick( wide, high, 0.004, x, y, on( y ) - 0.002 - out, lean );
		bundle( [ flat( 0.13, 0.13, 0.01, 0.84 ), flat( 0.17, 0.12, - 0.17, 0.835 ), flat( 0.12, 0.13, - 0.34, 0.84 ) ], dull );
		const bolts = [ [ - 0.05, 0.9 ], [ 0.07, 0.9 ], [ - 0.05, 0.78 ], [ 0.07, 0.78 ], [ - 0.095, 0.888 ], [ - 0.245, 0.888 ], [ - 0.095, 0.782 ], [ - 0.245, 0.782 ], [ 0.41, 0.93 ], [ 0.41, 0.76 ], [ - 0.41, 0.93 ] ];
		bundle( bolts.map( ( [ x, y ] ) => flat( 0.009, 0.009, x, y, 0.003 ) ), chrome );
		// Toggle switches and their labels
		const toggles = [ [ 0.045, 0.875 ], [ - 0.005, 0.875 ], [ 0.045, 0.81 ], [ - 0.005, 0.81 ], [ 0.36, 0.86 ], [ 0.36, 0.8 ], [ - 0.31, 0.88 ], [ - 0.36, 0.88 ], [ - 0.31, 0.82 ], [ - 0.36, 0.82 ] ];
		bundle( toggles.flatMap( ( [ x, y ], i ) => [ flat( 0.018, 0.018, x, y, 0.004 ), brick( 0.008, 0.008, 0.03, x, y + ( i % 3 ? 0.007 : - 0.007 ), on( y ) - 0.018, i % 3 ? 0.5 : - 0.4 ) ] ), d );
		const signs = [ ...toggles.map( ( [ x, y ] ) => [ x, y + 0.024, 0.036 ] ), [ 0.3, 0.925, 0.12 ], [ - 0.17, 0.93, 0.1 ] ];
		bundle( signs.map( ( [ x, y, l ] ) => flat( l, 0.013, x, y, 0.001 ) ), w );
		bundle( signs.map( ( [ x, y, l ] ) => flat( l * 0.74, 0.005, x, y, 0.002 ) ), d );
		for ( const [ x, y, color ] of [ [ 0.315, 0.895, amber ], [ 0.25, 0.895, red ], [ - 0.09, 0.925, amber ] ] ) { add( new THREE.CylinderGeometry( 0.013, 0.013, 0.012, 10 ).rotateX( PI / 2 ), chrome, x, y, on( y ) - 0.004 ); add( new THREE.CylinderGeometry( 0.0095, 0.0095, 0.02, 10 ).rotateX( PI / 2 ), color, x, y, on( y ) - 0.006, undefined, true ); }
		// Gauges: engine speed on top by itself, with little lights for the nitro; how hot it is and how much nitro is left in the panel
		gauge( 0.047, 0.045, 0.995, 0.235, 0.12, { most: 8, step: 0.5, named: 2, red: 7, unit: 'RPM', pale: true }, ( o ) => o.rpm / 1000 );
		add( new THREE.CylinderGeometry( 0.05, 0.044, 0.04, 16 ).rotateX( PI / 2 ), '#8d929b', 0.045, 0.995, 0.259 ).rotation.x = 0.12;
		gauge( 0.032, - 0.13, 0.842, on( 0.842 ) - 0.012, lean, { most: 1, step: 0.25, named: 9, red: 1, unit: 'H', small: true, pale: true }, ( o ) => o.heat );
		gauge( 0.032, - 0.205, 0.842, on( 0.842 ) - 0.012, lean, { most: 1, step: 0.25, named: 9, red: 9, unit: 'N', small: true, pale: true }, ( o ) => o.nitro );
		leds( 7, 0.045, 1.052, 0.24, 0.014, '#ffb21a', '#4a4030' );
		// Tablet in a holder on an arm, trip computer beside it, the sat nav under its lid
		bundle( [ brick( 0.128, 0.168, 0.012, - 0.065, 1.0, 0.232, 0.12 ), brick( 0.14, 0.02, 0.03, - 0.065, 0.918, 0.215, 0.12 ), brick( 0.14, 0.016, 0.026, - 0.065, 1.083, 0.236, 0.12 ), ...tube( 0.013, [ - 0.065, 0.97, 0.24 ], [ - 0.03, 0.94, 0.3 ] ) ], soft );
		screen( 0.108, 0.144, - 0.065, 1.0, 0.224, 0.12 );
		box( 0.15, 0.085, 0.05, - 0.235, 1.01, 0.275, soft ).rotation.x = 0.12; box( 0.165, 0.008, 0.085, - 0.235, 1.056, 0.262, soft );
		bundle( [ 0, 1, 2 ].flatMap( ( i ) => [ - 0.18, - 0.199 ].map( ( x ) => brick( 0.015, 0.018, 0.004, x, 0.985 + i * 0.024, 0.246 + i * 0.003, 0.12 ) ) ), '#2f8fe0' );
		bundle( [ brick( 0.022, 0.018, 0.004, - 0.292, 1.033, 0.252, 0.12 ), brick( 0.022, 0.018, 0.004, - 0.292, 1.009, 0.249, 0.12 ), brick( 0.07, 0.014, 0.004, - 0.247, 0.981, 0.246, 0.12 ) ], red );
		figures( 0.062, 0.055, - 0.244, 1.013, 0.246, 0.12, '#c8f5b0', false );
		gloss( box( 0.17, 0.1, 0.03, - 0.33, 0.905, 0.235, w ), '#ffffff', 40 ).rotation.x = 0.2; box( 0.1, 0.016, 0.004, - 0.33, 0.91, 0.217, '#2456d6' ).rotation.x = 0.2;

		// The wheel: three chromed spokes full of holes, a yellow mark on top
		const g = wheel( 0.142, 0.0115, X, 0.865, 0.155, 0.36, d, b );
		for ( const a of [ 0.45, PI - 0.45, - PI / 2 ] ) {

			const arm = group( 0, 0, 0, g ); arm.rotation.z = a;
			gloss( box( 0.128, 0.03, 0.005, 0.072, 0, 0, chrome, arm ), '#ffffff', 60 );
			bundle( [ 0.06, 0.086, 0.11 ].map( ( x, i ) => new THREE.CylinderGeometry( 0.0105 - i * 0.0015, 0.0105 - i * 0.0015, 0.008, 10 ).rotateX( PI / 2 ).translate( x, 0, 0 ) ), '#3a3d46', arm );

		}
		gloss( add( new THREE.CylinderGeometry( 0.036, 0.036, 0.012, 14 ).rotateX( PI / 2 ), chrome, 0, 0, 0, g ), '#ffffff', 60 );
		bundle( [ [ 0, 0, 0.011 ], [ 0.021, 0.01, 0.007 ], [ - 0.021, 0.01, 0.007 ], [ 0, - 0.023, 0.007 ] ].map( ( [ x, y, r ] ) => new THREE.CylinderGeometry( r, r, 0.022, 8 ).rotateX( PI / 2 ).translate( x, y, 0 ) ), d, g );
		add( new THREE.CylinderGeometry( 0.008, 0.008, 0.02, 8 ).rotateX( PI / 2 ), red, 0.112, 0.05, - 0.004, g );   // horn

		// Around it: yellow frame, cage, nets, padding, a round mirror outside
		const mesh = [];
		for ( const s of [ - 1, 1 ] ) {

			for ( let i = 0; i < 9; i ++ ) mesh.push( brick( 0.005, 0.44, 0.005, s * 0.452, 1.07, 0.13 - i * 0.062, 0, 0, s * 0.12 ) );
			for ( let i = 0; i < 7; i ++ ) mesh.push( brick( 0.005, 0.005, 0.56, s * ( 0.474 - i * 0.0075 ), 0.88 + i * 0.062, - 0.12 ) );
			box( 0.03, 0.55, 0.9, s * 0.475, 0.58, - 0.15, soft ); paint( box( 0.035, 0.02, 0.9, s * 0.475, 0.862, - 0.13, b ) );

		}
		bundle( mesh, '#0c0c11' );
		paint( bundle( [ ...twice( 0.016, [ 0.43, 0.9, 0.36 ], [ 0.41, 1.33, 0.13 ] ), ...tube( 0.018, [ 0.42, 1.335, 0.13 ], [ - 0.42, 1.335, 0.13 ] ), ...tube( 0.012, [ 0.43, 0.945, 0.35 ], [ - 0.43, 0.945, 0.35 ] ) ], b ) );
		bundle( [ ...twice( 0.014, [ 0.455, 0.86, 0.23 ], [ 0.42, 1.35, 0.07 ], [ 0.42, 1.36, - 0.4 ] ), ...tube( 0.013, [ - 0.015, 0.95, 0.31 ], [ 0.02, 1.35, 0.1 ] ), ...tube( 0.013, [ - 0.015, 0.95, 0.31 ], [ - 0.1, 1.35, 0.1 ] ), ...tube( 0.019, [ 0.42, 1.37, 0.06 ], [ - 0.42, 1.37, 0.06 ] ) ], grey );
		for ( let i = 0; i < 3; i ++ ) for ( const y of [ 0.8, 0.735 ] ) add( new THREE.SphereGeometry( 0.05, 8, 6 ).scale( 0.65, 0.62, 1 ), '#ffe14a', - 0.43, y, 0.13 - i * 0.095 );
		add( new THREE.CylinderGeometry( 0.05, 0.05, 0.012, 14 ).rotateX( PI / 2 ), b, - 0.545, 1.0, 0.22 ); add( new THREE.CylinderGeometry( 0.042, 0.042, 0.006, 14 ).rotateX( PI / 2 ), '#9fc4e8', - 0.545, 1.0, 0.212 );
		bundle( tube( 0.006, [ 0, 0.55, 0.16 ], [ 0.01, 0.74, 0.12 ] ), chrome ); add( new THREE.SphereGeometry( 0.02, 10, 8 ), d, 0.01, 0.755, 0.117 );   // gear lever

	},

};

export const hasCabin = ( id ) => id in CABINS;

// The cabin of a vehicle, or null
// Pace notes on a screen: an arrow as sharp as the bend and its number, below how far it is and what follows
const CALLS = { jump: [ 'JUMP!', '#ffb52e' ], crest: [ 'CREST', '#8fe36a' ], bumps: [ 'BUMPS', '#8fe36a' ], dip: [ 'DIP', '#8fe36a' ], narrow: [ 'NARROW', '#ffb52e' ], chicane: [ 'CHICANE', '#ff8a3a' ], split: [ 'SPLIT', '#6ff0ff' ], finish: [ 'FINISH', '#ffffff' ] };
const SHARP = [ 0, '#ff5a5a', '#ff8a3a', '#ffc22e', '#e8f04a', '#8fe36a', '#6ff0ff' ];   // by the number of the bend
function readOut( c, w, h, { note, time }, font ) {

	const { now, gap, then, brake, lost } = note, blink = time * 6 % 2 < 1, alarm = lost || brake && blink;
	const text = ( t, x, y, size, color, most = w - 8 ) => { c.font = font( size ); c.fillStyle = color; c.textBaseline = 'middle'; c.fillText( t, x, y, most ); };
	// Up, then off to the side, in the end back down for a hairpin
	const arrow = ( { side, grade, extra }, x, y, r, color ) => {

		const turn = extra === 'HAIRPIN' ? Math.PI * 0.95 : [ 0, 1.95, 1.6, 1.25, 0.95, 0.65, 0.4 ][ grade ], X = ( v ) => x + side * v;
		const P = [ [ 0, r ], [ 0, 0 ] ], R = r * 0.62;
		for ( let i = 1; i <= 6; i ++ ) { const a = turn * i / 6; P.push( [ R * ( 1 - Math.cos( a ) ), - R * Math.sin( a ) ] ); }
		const [ ex, ey ] = P.at( - 1 ), sx = Math.sin( turn ), sy = - Math.cos( turn ), tip = r * 0.62, tail = [ ex + sx * r * 0.15, ey + sy * r * 0.15 ];
		const mid = Math.max( ...P.map( ( p ) => p[ 0 ] ), tail[ 0 ] + sx * tip ) / 2;
		c.strokeStyle = c.fillStyle = color; c.lineWidth = r * 0.36; c.lineJoin = 'round';
		c.beginPath(); for ( const [ a, b ] of [ ...P, tail ] ) c.lineTo( X( a - mid ), y + b ); c.stroke();
		c.beginPath(); for ( const [ a, b ] of [ [ sx * tip, sy * tip ], [ - sy * r * 0.5, sx * r * 0.5 ], [ sy * r * 0.5, - sx * r * 0.5 ] ] ) c.lineTo( X( tail[ 0 ] + a - mid ), y + tail[ 1 ] + b ); c.fill();

	};
	c.fillStyle = alarm ? '#8a1020' : '#0d1a3c'; c.fillRect( 0, 0, w, h );
	c.textAlign = 'center';
	if ( lost ) { text( 'OTHER', w / 2, h * 0.22, h * 0.27, '#ffffff' ); text( 'WAY,', w / 2, h * 0.5, h * 0.27, '#ffffff' ); text( 'SUGAR!', w / 2, h * 0.78, h * 0.27, '#ffffff' ); return; }
	if ( now.kind === 'bend' ) {

		arrow( now, w * 0.3, h * 0.36, h * 0.27, SHARP[ now.grade ] );
		text( now.grade, w * 0.76, h * 0.36, h * 0.66, SHARP[ now.grade ] );

	} else if ( now.kind === 'chicane' ) {

		// A winding arrow that sets out to the side where the first gap is
		const [ name, color ] = CALLS.chicane, X = ( v ) => w / 2 + now.side * v * w, y = ( v ) => h * v;
		text( name, w / 2, y( 0.15 ), h * 0.22, color );
		c.strokeStyle = c.fillStyle = color; c.lineWidth = h * 0.075; c.lineJoin = 'round';
		c.beginPath(); for ( const [ a, b ] of [ [ 0, 0.67 ], [ 0.13, 0.58 ], [ - 0.13, 0.47 ], [ 0, 0.4 ] ] ) c.lineTo( X( a ), y( b ) ); c.stroke();
		c.beginPath(); for ( const [ a, b ] of [ [ 0.1, 0.33 ], [ - 0.045, 0.34 ], [ 0.045, 0.47 ] ] ) c.lineTo( X( a ), y( b ) ); c.fill();

	} else text( CALLS[ now.kind ][ 0 ], w / 2, h * 0.36, h * 0.34, CALLS[ now.kind ][ 1 ] );

	// Below: brake, or what follows, or what is special about it, or how far
	c.fillStyle = '#050a1c'; c.fillRect( 0, h * 0.7, w, h * 0.3 );
	if ( brake ) text( 'BRAKE, PLEASE', w / 2, h * 0.855, h * 0.2, '#ffffff' );
	else if ( then ) {

		text( 'THEN', w * 0.24, h * 0.855, h * 0.19, '#d8f0ff' );
		if ( then.kind === 'bend' ) { arrow( then, w * 0.58, h * 0.87, h * 0.105, SHARP[ then.grade ] ); text( then.grade, w * 0.83, h * 0.855, h * 0.28, SHARP[ then.grade ] ); }
		else text( CALLS[ then.kind ][ 0 ], w * 0.71, h * 0.855, h * 0.2, CALLS[ then.kind ][ 1 ], w * 0.52 );

	} else if ( now.extra ) text( now.extra, w / 2, h * 0.855, h * 0.2, '#ffffff' );
	else text( gap > 5 ? `${ Math.ceil( gap / 10 ) * 10 } M` : 'NOW', w / 2, h * 0.855, h * 0.22, '#d8f0ff' );

}

export class Cabin {

	constructor( id ) {

		const k = kit(), f = fittings( k );
		CABINS[ id ]( k, f );
		Object.assign( this, f.moving, { id, root: k.root, legs: k.legs, wheels: k.wheels, spot: new THREE.Vector3(), clock: 0, heat: 0.1, time: 0, way: 0, fresh: 0 } );
		this.root.visible = false;
		// Always in front of the world, whatever comes close to the windscreen: rain, smoke, a wall
		const near = ( renderer ) => { const gl = renderer.getContext(); gl.depthRange( 0, CABIN.front ); }, back = ( renderer ) => { const gl = renderer.getContext(); gl.depthRange( 0, 1 ); };
		this.root.traverse( ( o ) => {

			if ( ! o.isMesh ) return;
			Object.assign( o, { castShadow: false, frustumCulled: false, onBeforeRender: near, onAfterRender: back } );
			if ( o.material.emissive ) o.material.emissive.copy( o.material.color ).multiplyScalar( CABIN.glow );

		} );

	}

	// Around the eyes of the driver, wherever the camera is. eye: their place in the car, tip: how it leans
	sit( position, tip, [ high, ahead, aside = 0 ] ) {

		this.root.quaternion.copy( tip );
		this.root.position.copy( position ).sub( this.spot.set( aside, high, ahead ).applyQuaternion( tip ) );

	}

	// rpm: engine speed, rain: do the wipers run? nav: a canvas for the screen, note: what a co-driver would say now (Notes.read), or the car itself (Quips.read)
	update( dt, car, rpm, rain, nav, note = null ) {

		const { wheel, needles, leds, wipers, charm, lives, scan } = this, state = { rpm, kmh: car.speed * 9, nitro: car.nitro, spool: car.spool, heat: this.heat += ( 0.35 + ( car.boost ? 0.5 : 0.25 ) * Math.min( 1, rpm / 6000 ) - this.heat ) * ease( 0.15, dt ) };
		for (const { hub, w } of this.wheels) { w.rotation.x += car.throttle * 24 * dt; hub.rotation.y += (-car.steer * 0.5 - hub.rotation.y) * ease(10, dt); }   // front wheels in the open, as in view.js
		if ( wheel ) wheel.rotation.z += ( car.steer * ( this.lock ?? CABIN.turn ) - wheel.rotation.z ) * ease( CABIN.hand, dt );
		for ( const n of needles ) {

			n.at += ( Math.max( 0, Math.min( n.most, n.of( state ) ) ) - n.at ) * ease( CABIN.needle, dt );
			n.hand.rotation.z = CABIN.sweep[ 0 ] - CABIN.sweep[ 1 ] * n.at / n.most;

		}
		for ( const l of leds ) l.m.material.color.set( car.nitro >= l.from ? car.boost ? '#ff3fd0' : l.on : l.off );

		const F = this.figures, N = this.screen, kmh = Math.round( state.kmh );
		const gear = car.throttle < 0 && ! car.braking ? 1 : kmh < 1 && ! car.throttle ? 2 : 3, shown = `${ kmh } ${ gear }`;   // in PRND
		if ( F && F.shown !== shown ) {

			const { c } = F;
			F.shown = shown; F.map.needsUpdate = true;
			c.fillStyle = F.back; c.fillRect( 0, 0, 72, 64 );
			c.textAlign = 'center'; c.fillStyle = F.ink; c.font = '700 34px "Jersey 10", monospace'; c.fillText( kmh, 36, 28 );
			const dim = F.back === '#0c0d13'; c.fillStyle = dim ? '#9aa0ad' : F.ink; c.font = '500 12px "Jersey 10", monospace'; c.fillText( 'km/h', 36, 41 );
			if ( F.gears ) c.font = '700 15px "Jersey 10", monospace', [ ...'PRND' ].forEach( ( l, i ) => { c.fillStyle = i === gear ? '#ffd23a' : dim ? '#5a5f6d' : '#a9c4f5'; c.fillText( l, 14 + i * 15, 59 ); } );

		}
		if ( N && nav?.width && ( N.wait -= dt ) <= 0 ) {

			const c = N.cv.getContext( '2d' ), { width: W, height: H } = N.cv, k = Math.min( ( W - 6 ) / nav.width, ( H - 30 ) / nav.height ), w = nav.width * k, h = nav.height * k;
			N.wait = 0.1; N.map.needsUpdate = true;
			c.fillStyle = '#3a2a7a'; c.fillRect( 0, 0, W, H );
			c.drawImage( nav, ( W - w ) / 2, ( H - 14 - h ) / 2, w, h );
			c.fillStyle = '#14101f'; c.fillRect( 0, H - 14, W, 14 );
			[ '#ff5fb0', '#ffd23a', '#6ff0ff', '#8fe36a', '#8a5cff' ].forEach( ( color, i ) => { c.fillStyle = color; c.fillRect( 8 + i * ( W - 5 ) / 5, H - 11, 12, 8 ); } );

		}

		this.time += dt; this.way += car.speed * dt;
		if ( lives.length && ( this.fresh -= dt ) <= 0 ) {

			this.fresh = CABIN.live;
			const q = this.root.quaternion, tilt = (x, y, z) => Math.asin(Math.max(-1, Math.min(1, this.spot.set(x, y, z).applyQuaternion(q).y)));
			Object.assign(state, { pitch: tilt(0, 0, 1), roll: tilt(1, 0, 0) });   // nose up, left side up
			Object.assign( state, { gear: car.chassis?.gear, time: this.time, way: this.way, boost: car.boost, gas: Math.max( - 1, Math.min( 1, ( car.throttle || 0 ) / 2.2 ) ), brake: car.braking, slip: Math.abs( car.skid || 0 ), note } );
			for ( const l of lives ) { l.c.setTransform( 1, 0, 0, 1, 0, 0 ); l.draw( l.c, l.c.canvas.width, l.c.canvas.height, state ); l.map.needsUpdate = true; }

		}
		// To and fro, with a tail
		scan.forEach( ( m, i ) => { const n = scan.length - 1, at = ( 1 - Math.cos( this.time * 3.4 ) ) / 2 * n, back = Math.sin( this.time * 3.4 ) > 0 ? at - i : i - at; m.material.color.setRGB( 0.05 + 0.95 * Math.max( 0, back < 0 ? 1 + back * 1.4 : 1 - back / 3.5 ), 0.01, 0.02 ); } );

		// Wipers finish their way before they rest
		const [ time, round ] = CABIN.wipe;
		if ( rain || this.clock % time ) { const was = Math.floor( this.clock / time ); this.clock += dt; if ( ! rain && Math.floor( this.clock / time ) !== was ) this.clock = 0; }
		for ( const w of wipers ) w.rotation.z = - ( 0.5 - Math.cos( this.clock / time * PI * 2 ) / 2 ) * round;

		if ( charm ) {

			const u = charm.userData, [ pull, damp, most ] = CABIN.dice, h = Math.min( dt, 0.03 );
			const push = Math.max( - 40, Math.min( 40, ( car.speed - u.pace ) / Math.max( dt, 1e-3 ) ) ), turn = Math.max( - 40, Math.min( 40, car.yawRate * car.speed ) );
			u.pace = car.speed;
			u.vs += ( turn * 1.4 - u.side * pull - u.vs * damp ) * h; u.side = Math.max( - most, Math.min( most, u.side + u.vs * h ) );
			u.vf += ( push * 1.2 - u.fore * pull - u.vf * damp ) * h; u.fore = Math.max( - most, Math.min( most, u.fore + u.vf * h ) );
			charm.rotation.set( u.fore, 0, u.side );

		}

	}

	dispose() { this.root.removeFromParent(); this.root.traverse( ( o ) => o.material?.map?.dispose() ); disposeCar( { root: this.root } ); }

}
