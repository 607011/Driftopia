// Test of the orgone mode (js/orgone.js): the turn round the d-pad, the tank that never runs dry, the badge
import { Badges } from '../js/badges.js';
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { charged, ORGONE, Whirl } from '../js/orgone.js';
import { setupValues } from '../js/setup.js';
import { REAL } from '../js/specs.js';
import { TRACKS, buildTrack } from '../js/track.js';

export function orgoneTest( check ) {

	const whirl = new Whirl();
	let now = 0;
	const turn = ( keys, gap ) => { now += 5; return keys.filter( ( k ) => whirl.press( k, now += gap ) ).length; };
	check( turn( ORGONE.code, 0.3 ) === 1 && turn( [ 'left', 'up', ...ORGONE.code ], 0.1 ) === 1, 'Orgone: once round the d-pad does nothing' );
	check( ! turn( ORGONE.code, 0.36 ) && ! turn( [ 'up', 'left', 'down', 'right' ], 0.1 ) && ! turn( [ 'up', 'right', 'down', 'a', 'left' ], 0.1 ), 'Orgone: comes on too easily' );

	const field = buildTrack( TRACKS.gymkhana ), id = ORGONE.vehicle, T = setupValues( VEHICLES[ id ].set, 'original' );
	for ( const real of [ false, true ] ) {

		const name = `Orgone, ${ real ? 'realistic' : 'simple' } physics`, c = new Car( field, T, VEHICLES[ id ].hull );
		if ( real ) c.mount( REAL[ id ] );
		c.begin(); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } ); c.nitro = 1;
		const drive = ( s, nitro ) => { let on = 0, low = 1; for ( let t = 0; t < s; t += STEP ) { if ( c.x > 120 ) c.ball.position[ 0 ] -= 180; c.step( { x: 0, z: 1, nitro } ); on += c.boost * STEP; low = Math.min( low, c.nitro ); } return { on, low }; };   // the runway never ends
		check( ! charged( id, c ), `${ name }: works at a standstill` );
		drive( 8, false );
		check( charged( id, c ) && ! charged( 'buggy', c ), `${ name }: not possible at ${ ( c.speed * 9 ).toFixed() } km/h` );
		const usual = drive( 6, true );
		check( usual.on < 5 && usual.low < 0.1, `${ name }: the tank never runs dry anyway` );
		c.orgone = true; c.nitro = 1;
		const free = drive( 20, true );
		check( free.on > 19.9 && c.nitro === 1 && ! charged( id, c ), `${ name }: ${ free.on.toFixed( 1 ) } of 20 s on boost, tank ${ c.nitro }` );
		c.begin(); check( ! c.orgone, `${ name }: still on in the next run` );

	}

	const B = new Badges( { get: () => null, set() {} } );
	B.ctx = { vehicle: id, custom: true }; B.win( 'orgone' ); check( B.got.orgone, 'Orgone: no badge' );

}
