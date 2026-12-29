// The peaceful police (fight mode off): they drive their rounds and leave everybody alone. For all cities
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { REAL } from '../js/specs.js';
import { Hunt, HUNT } from '../js/hunt.js';
import { CHOPPER } from '../js/chopper.js';

export function patrolTest( id, check ) {

	const track = buildTrack( TRACKS[ id ] ), city = track.city.open(), { cars, pace } = HUNT.patrol, v = VEHICLES.buggy, laps = [], oneways = [];
	for ( const real of [ false, true ] ) {

		let seed = 99; const rnd = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, calls = {};
		const car = new Car( track, setupValues( v.set, 'original' ), v.hull ), name = `${ id }, peaceful${ real ? ', realistic physics' : '' }`;
		if ( real ) car.mount( REAL.buggy );
		car.begin(); car.put( { x: city.start.x, y: 0, z: city.start.z, yaw: city.start.yaw, s: 0 } );
		const hunt = new Hunt( track, { car, springs: new Suspension(), vehicle: 'buggy' }, ( kind, d ) => { calls[ kind ] = Math.max( calls[ kind ] ?? 0, + d || 1 ); }, rnd );
		hunt.calm = true; hunt.reset(); hunt.running = true; hunt.clock = CHOPPER.from + 1;   // late enough for the helicopter
		const far = new Map(), last = new Map(); let fast = 0, loud = 0, most = 0, along = 0, wrong = 0;
		for ( let t = 0; t < 150; t += STEP ) {

			car.step( { x: 0, z: 0 } ); hunt.step(); most = Math.max( most, hunt.out.length );
			for ( const { car: c, i } of hunt.out ) {

				const p = last.get( i ); const d = p ? Math.hypot( c.x - p[ 0 ], c.z - p[ 1 ] ) : 9; if ( d < 1 ) far.set( i, ( far.get( i ) || 0 ) + d );   // not when it is put somewhere
				if ( d < 1 && d > 0.005 ) { const dx = c.x - p[ 0 ], dz = c.z - p[ 1 ]; along += d * city.oneway.against( c.x, c.z, - dx, - dz ); wrong += d * city.oneway.against( c.x, c.z, dx, dz ); }
				last.set( i, [ c.x, c.z ] ); fast = Math.max( fast, c.speed ); loud += c.siren ? 1 : 0;

			}

		}

		const m = [ ...far.values() ].map( Math.round );
		check( most === cars && m.length >= cars && Math.min( ...m ) > 250, `${ name }: ${ most } patrol cars drive ${ m.join( ', ' ) } m in 150 s` );
		check( along > 300 && wrong < 15, `${ name }: patrol cars go ${ wrong.toFixed() } m against one-way streets, ${ along.toFixed() } m along them` );
		oneways.push( `${ along.toFixed() } m along one-way streets, ${ wrong.toFixed() } against` );
		check( fast < pace + 4 && ! loud, `${ name }: patrol cars do ${ ( fast * 9 ).toFixed() } km/h, ${ loud } steps with lights on` );
		check( ! hunt.done && ! hunt.held && ! hunt.seen && ! hunt.chopper.here && ! hunt.threat && hunt.mixed && Object.keys( calls ).every( ( k ) => k === 'bump' ), `${ name }: they do not leave a parked car alone: ${ Object.keys( calls ).join( ', ' ) }` );
		// Right in the way of one: it stops, later it finds another way. Donuts and ramming have no consequences
		const cop = hunt.out.toSorted( ( a, b ) => b.car.speed - a.car.speed )[ 0 ], c = cop.car, s = Math.sin( c.yaw ), k = Math.cos( c.yaw );
		car.put( { x: c.x + s * 11, y: 0, z: c.z + k * 11, yaw: c.yaw + Math.PI / 2, s: 0 } ); delete calls.bump;
		for ( let t = 0; t < 3; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( ( calls.bump || 0 ) < 4, `${ name }: a patrol car rams whoever stands in its way, ${ calls.bump } m/s` );
		for ( let i = 0; i < HUNT.patience + 2; i ++ ) hunt.donut( city.yards[ 0 ] );
		car.put( { x: c.x + s * 8, y: 0, z: c.z + k * 8, yaw: c.yaw + Math.PI, s: 0 } ); car.nudge( 0, 0, - s * 30, - k * 30 );
		for ( let t = 0; t < 5; t += STEP ) { car.step( { x: 0, z: 1 } ); hunt.step(); }
		check( ! hunt.done && Object.keys( calls ).every( ( k ) => k === 'bump' ), `${ name }: ramming them has consequences: ${ Object.keys( calls ).join( ', ' ) }` );
		laps.push( m.join( ', ' ) );
		// And with fight mode everything is as ever
		hunt.calm = false; hunt.reset(); hunt.running = true; hunt.clock = HUNT.start; for ( let t = 0; t < 3; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( ! hunt.mixed && calls.come, `${ name }: no police afterwards` );

	}

	console.log( `  patrols without fight mode: ${ laps.join( ' m, realistic ' ) } m in 150 s; ${ oneways.join( ', realistic ' ) }` );

}
