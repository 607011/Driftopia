// What one sees of the car from the driver's seat (Chase.ride in view.js): bonnet, dashboard, steering wheel, gauges,
// pillars. For the vehicles in CABINS, all others are simply not there. Same measures as the bodies in cars.js:
// from the middle of the car on the ground, x to the left, z ahead.
import * as THREE from 'three';
import { kit, disposeCar, bajaNose, tube, twice, brick, BAJA } from './cars.js';

export const CABIN = {
	turn: 2.1,            // rad the steering wheel turns at full lock
	hand: 9,              // how quickly, per s
	needle: 14,           // how quickly the needles follow, per s
	sweep: [ 3.93, 4.71 ],   // rad, where a gauge begins (lower left) and how far round it goes
	wipe: [ 1.1, 1.75 ],  // s there and back, rad
	dice: [ 90, 5, 0.6 ], // pull back to the middle, damping, most they swing in rad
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
// two letters at the ends. pale: a light face
function dial( { most, step, named, red, unit, small, pale } ) {

	const N = small ? 48 : 96, cv = document.createElement( 'canvas' ), c = cv.getContext( '2d' ), [ from, round ] = CABIN.sweep;
	const disc = ( r, color ) => { c.fillStyle = color; c.beginPath(); c.arc( 0, 0, r, 0, 7 ); c.fill(); };
	cv.width = cv.height = N;
	c.translate( N / 2, N / 2 ); c.scale( N / 96, N / 96 );
	disc( 48, pale ? '#8d929b' : '#d5dae4' ); disc( 43, pale ? '#e6e8ec' : small ? '#0c0d14' : '#e0c4cc' ); if ( ! small && ! pale ) disc( 34, '#0c0d14' );
	c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${ small ? 34 : 20 }px "Pixelify Sans", monospace`;
	for ( let i = 0; i * step <= most; i ++ ) {

		const at = i * step, a = from - round * at / most, x = Math.cos( a ), y = - Math.sin( a ), full = i % named === 0;
		c.strokeStyle = at >= red ? '#ff2a3c' : small && ! pale ? '#f2f5ff' : '#1b1c25'; c.lineWidth = small ? 8 : full ? 5 : 3;
		c.beginPath(); c.moveTo( x * ( small ? 28 : 35 ), y * ( small ? 28 : 35 ) ); c.lineTo( x * 42, y * 42 ); c.stroke();
		c.fillStyle = pale ? '#1b1c25' : '#f2f5ff';
		if ( full && ! small ) c.fillText( at, x * 23, y * 23 );

	}
	c.fillStyle = pale ? '#5a5f6d' : small ? '#ffd23a' : '#9aa0ad'; if ( ! small ) c.font = '700 13px "Pixelify Sans", monospace'; c.fillText( unit, 0, small ? 24 : 32 );
	return picture( cv );

}

// What moves in a cabin, with its parts: wheel (turns about z), needles ({ hand, most, of }), figures, screen, leds, wipers, dice
function fittings( k ) {

	const { box, add, body } = k, moving = { wheel: null, needles: [], leds: [], wipers: [], dice: null, figures: null, screen: null };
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

		// of( state ): what it shows, from 0 to most
		gauge( r, x, y, z, lean, scale, of ) {

			const g = group( x, y, z );
			g.rotation.set( - lean, PI, 0, 'YXZ' );   // faces the driver
			const face = add( new THREE.CircleGeometry( r, 20 ), '#ffffff', 0, 0, 0, g, true );
			face.material.map = dial( scale );
			const hand = group( 0, 0, 0.003, g );
			box( r * 0.86, r * ( scale.small ? 0.16 : 0.09 ), 0.002, r * 0.33, 0, 0, '#ff3b30', hand, true );
			add( new THREE.CircleGeometry( r * 0.2, 8 ), '#3a3c48', 0, 0, 0.005, g, true );
			moving.needles.push( { hand, most: scale.most, of, at: 0 } );

		},

		// The speed in figures. gears: with the lever of an automatic below
		figures( w, h, x, y, z, lean, ink, gears = true ) {

			const cv = Object.assign( document.createElement( 'canvas' ), { width: 72, height: 64 } ), map = picture( cv ), m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' ); m.material.map = map;
			moving.figures = { c: cv.getContext( '2d' ), map, ink, gears, shown: '' };

		},

		// Sat nav: whatever is on the canvas called `nav`
		screen( w, h, x, y, z, lean ) {

			const m = add( new THREE.PlaneGeometry( w, h ), '#ffffff', x, y, z, body, true );
			m.rotation.set( - lean, PI, 0, 'YXZ' );
			moving.screen = { m, shape: w / h, cv: Object.assign( document.createElement( 'canvas' ), { width: 120, height: 160 } ), wait: 0 };
			m.material.map = moving.screen.map = picture( moving.screen.cv );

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

			const g = moving.dice = group( x, y, z );
			for ( const [ s, long, color ] of [ [ 1, 0.085, one ], [ - 1, 0.11, two ] ] ) {

				box( 0.003, long, 0.003, s * 0.013, - long / 2, 0, '#f2e9ff', g );
				const d = group( s * 0.016, - long - 0.016, 0, g ); d.rotation.set( 0.3 * s, 0.5 * s, 0.2 );
				box( 0.032, 0.032, 0.032, 0, 0, 0, color, d );
				for ( const [ a, b ] of [ [ - 0.008, 0.008 ], [ 0.008, - 0.008 ], [ 0, 0 ] ] ) box( 0.007, 0.007, 0.034, a, b, 0, '#fff6fb', d );

			}
			g.userData = { side: 0, fore: 0, vs: 0, vf: 0, pace: 0 };

		},
	};

}

const CABINS = {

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
export class Cabin {

	constructor( id ) {

		const k = kit(), f = fittings( k );
		CABINS[ id ]( k, f );
		Object.assign( this, f.moving, { id, root: k.root, spot: new THREE.Vector3(), clock: 0, heat: 0.1 } );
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

	// rpm: engine speed, rain: do the wipers run? nav: a canvas for the screen
	update( dt, car, rpm, rain, nav ) {

		const { wheel, needles, leds, wipers, dice } = this, state = { rpm, kmh: car.speed * 9, nitro: car.nitro, heat: this.heat += ( 0.35 + ( car.boost ? 0.5 : 0.25 ) * Math.min( 1, rpm / 6000 ) - this.heat ) * ease( 0.15, dt ) };
		if ( wheel ) wheel.rotation.z += ( car.steer * CABIN.turn - wheel.rotation.z ) * ease( CABIN.hand, dt );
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
			c.fillStyle = '#0c0d13'; c.fillRect( 0, 0, 72, 64 );
			c.textAlign = 'center'; c.fillStyle = F.ink; c.font = '700 34px "Pixelify Sans", monospace'; c.fillText( kmh, 36, 28 );
			c.fillStyle = '#9aa0ad'; c.font = '500 12px "Pixelify Sans", monospace'; c.fillText( 'km/h', 36, 41 );
			if ( F.gears ) c.font = '700 15px "Pixelify Sans", monospace', [ ...'PRND' ].forEach( ( l, i ) => { c.fillStyle = i === gear ? '#ffd23a' : '#5a5f6d'; c.fillText( l, 14 + i * 15, 59 ); } );

		}
		if ( N && nav?.width && ( N.wait -= dt ) <= 0 ) {

			const c = N.cv.getContext( '2d' ), { width: W, height: H } = N.cv, k = Math.min( ( W - 6 ) / nav.width, ( H - 30 ) / nav.height ), w = nav.width * k, h = nav.height * k;
			N.wait = 0.1; N.map.needsUpdate = true;
			c.fillStyle = '#3a2a7a'; c.fillRect( 0, 0, W, H );
			c.drawImage( nav, ( W - w ) / 2, ( H - 14 - h ) / 2, w, h );
			c.fillStyle = '#14101f'; c.fillRect( 0, H - 14, W, 14 );
			[ '#ff5fb0', '#ffd23a', '#6ff0ff', '#8fe36a', '#8a5cff' ].forEach( ( color, i ) => { c.fillStyle = color; c.fillRect( 8 + i * 23, H - 11, 12, 8 ); } );

		}

		// Wipers finish their way before they rest
		const [ time, round ] = CABIN.wipe;
		if ( rain || this.clock % time ) { const was = Math.floor( this.clock / time ); this.clock += dt; if ( ! rain && Math.floor( this.clock / time ) !== was ) this.clock = 0; }
		for ( const w of wipers ) w.rotation.z = - ( 0.5 - Math.cos( this.clock / time * PI * 2 ) / 2 ) * round;

		if ( dice ) {

			const u = dice.userData, [ pull, damp, most ] = CABIN.dice, h = Math.min( dt, 0.03 );
			const push = Math.max( - 40, Math.min( 40, ( car.speed - u.pace ) / Math.max( dt, 1e-3 ) ) ), turn = Math.max( - 40, Math.min( 40, car.yawRate * car.speed ) );
			u.pace = car.speed;
			u.vs += ( turn * 1.4 - u.side * pull - u.vs * damp ) * h; u.side = Math.max( - most, Math.min( most, u.side + u.vs * h ) );
			u.vf += ( push * 1.2 - u.fore * pull - u.vf * damp ) * h; u.fore = Math.max( - most, Math.min( most, u.fore + u.vf * h ) );
			dice.rotation.set( u.fore, 0, u.side );

		}

	}

	dispose() { this.root.removeFromParent(); this.root.traverse( ( o ) => o.material?.map?.dispose() ); disposeCar( { root: this.root } ); }

}
