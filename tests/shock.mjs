// Test of the sugar shock (js/shock.js): figures with both kinds of physics, the limit, the code
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { Badges } from '../js/badges.js';
import { setupValues } from '../js/setup.js';
import { Code, SHOCK } from '../js/shock.js';
import { TRACKS, buildTrack } from '../js/track.js';

export function shockTest( check ) {

	const field = buildTrack( TRACKS.gymkhana );
	for ( const real of [ false, true ] ) for ( const nitro of [ false, true ] ) {

		const name = `Sugar shock, ${ real ? 'realistic' : 'simple' } physics${ nitro ? ', nitro' : '' }`;
		const c = new Car( field, { ...setupValues( {}, 'original' ), ...SHOCK.set }, VEHICLES.buggy.hull );
		if ( real ) c.mount( SHOCK.real );
		c.begin(); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } );
		let t = 0, zero = 0, top = 0, v = 0;
		for ( let i = 0; i < 400; i ++ ) {

			if ( c.x > 120 ) c.ball.position[ 0 ] -= 180;   // the runway never ends
			c.step( { x: 0, z: 1, nitro } ); t += STEP;
			const now = c.speed * 9;
			if ( ! zero && now >= 100 ) zero = t - STEP * ( now - 100 ) / ( now - v );
			v = now; top = Math.max( top, now );

		}
		// The seconds of the real car, by the scale of each physics
		const sheet = real ? zero * 3.745 : ( zero / 0.305 ) ** 1.6;
		if ( ! nitro ) check( Math.abs( sheet - 1.99 ) < 0.03, `${ name }: 0 to 100 in ${ sheet.toFixed( 2 ) } s` );
		check( top > 449 && top < 450.01, `${ name }: top speed ${ top.toFixed( 1 ) }` );
		for ( let i = 0; i < 200; i ++ ) { if ( c.x > 120 ) c.ball.position[ 0 ] -= 180; c.step( { x: 0, z: c.speed > 1 ? - 1 : 0 } ); }
		check( c.speed < 2, `${ name }: does not stop, ${ c.speed.toFixed( 1 ) } m/s` );

	}

	const code = new Code();
	let t = 0;
	const type = ( keys, gap = 0.3 ) => keys.filter( ( k ) => code.press( k, t += gap ) ).length;
	check( type( SHOCK.code ) === 1 && type( [ 'up', ...SHOCK.code ] ) === 1, 'Sugar shock: the code does not work' );
	check( ! type( SHOCK.code, SHOCK.patience + 1 ) && ! type( [ ...SHOCK.code.slice( 0, 9 ), 'b' ] ) && ! type( [ 'a' ] ), 'Sugar shock: works without the code' );

	const B = new Badges( { get: () => null, set() {} } );
	B.ctx = { shocked: true }; B.win( 'falls' ); check( ! B.got.falls, 'Sugar shock: earns badges' );
	B.ctx = {}; B.win( 'falls' ); check( B.got.falls, 'Badges: none without sugar shock either' );

}
