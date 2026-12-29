// Test drive for the one-way streets of a city (oneway.js), called by testfahrt.mjs: only against the traffic it pays,
// forwards as well as in reverse, and nowhere else.
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { PATH, ONEWAY, away } from '../js/city.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );

export function oneWayTest( id, check ) {

	const track = buildTrack( TRACKS[ id ] ), city = track.city.open(), { oneway } = city;
	const open = city.streets.filter( ( s ) => ! ( s.flags & PATH ) ), only = open.filter( ( s ) => s.flags & ONEWAY );
	// Every m of a street, in one direction and in the other: [ m, of these against the traffic ]
	const walk = ( L, e ) => {

		let all = 0, wrong = 0;
		for ( const s of L ) for ( let i = 1; i < s.P.length; i ++ ) {

			const [ a, b ] = [ s.P[ i - 1 ], s.P[ i ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			for ( let u = 0.5; u < l; u ++ ) { all ++; if ( oneway.against( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l, ( b[ 0 ] - a[ 0 ] ) * e, ( b[ 1 ] - a[ 1 ] ) * e ) ) wrong ++; }

		}

		return [ all, wrong ];

	};
	const [ long, along ] = walk( only, 1 ), [ , against ] = walk( only, - 1 ), two = open.filter( ( s ) => ! ( s.flags & ONEWAY ) );
	check( long > 1000 && ! along, `${ id }: ${ along } m of the one-way streets are wrong in the right direction` );
	check( against > long * 0.8, `${ id }: only ${ against } of ${ long } m of the one-way streets pay in the wrong direction` );
	check( ! walk( two, 1 )[ 1 ] && ! walk( two, - 1 )[ 1 ], `${ id }: streets for both directions pay` );

	// Signs: beside every road, out of the houses, and whoever faces one is about to go the wrong way
	const { signs } = oneway, clear = ( p ) => ! city.house( p.x, p.z ) && ! city.sinks( p.x, p.z ) && ! city.roads.at( p.x, p.z ).some( ( o ) => ! ( o.street.flags & PATH ) && away( p.x, p.z, o.a, o.b ) < o.half - 0.55 );
	check( signs.length > 20 && signs.every( clear ), `${ id }: ${ signs.length } signs, in the way: ${ signs.filter( ( p ) => ! clear( p ) ).map( ( p ) => `${ p.x.toFixed() }, ${ p.z.toFixed() }` ).join( '; ' ) }` );
	const sense = signs.filter( ( p ) => { const s = Math.sin( p.yaw ), c = Math.cos( p.yaw ); return [ 1, 2, 3, 4, 5, 6 ].some( ( d ) => [ - 1, 1 ].some( ( e ) => oneway.against( p.x + c * d * e, p.z - s * d * e, - s, - c ) ) ); } ).length;
	check( sense > signs.length * 0.95, `${ id }: only ${ sense } of ${ signs.length } signs stand at a wrong way` );
	// Run over they fall without holding up the car, next time they stand again
	// (not all of them, some have a wall right in front)
	let fell = 0;
	for ( const post of signs ) {

		const ram = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull );
		ram.put( { x: post.x + Math.sin( post.yaw + Math.PI ) * 5, y: 0, z: post.z + Math.cos( post.yaw + Math.PI ) * 5, yaw: post.yaw, s: 0 } );
		for ( let t = 0; t < 1.6; t += STEP ) { ram.step( { x: 0, z: 1 } ); oneway.knock( STEP, [ ram ] ); }
		if ( post.down === 1 && ram.speed > 6 ) fell ++;

	}

	check( fell > signs.length * 0.6, `${ id }: only ${ fell } of ${ signs.length } signs can be run over` );
	oneway.reset(); check( signs.every( ( p ) => ! p.down ), `${ id }: signs stay down` );

	// Driven for real along a long straight one: against the traffic, along them, and against them in reverse
	let best = null;
	for ( const s of only ) for ( let i = 1; i < s.P.length; i ++ ) { const [ a, b ] = [ s.P[ i - 1 ], s.P[ i ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); if ( ! ( best?.l > l ) && ! s.over && walk( [ { P: [ a, b ] } ], - 1 )[ 1 ] > l - 2 ) best = { a, b, l }; }
	const drive = ( e, back ) => {

		const car = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ), [ p, q ] = e > 0 ? [ best.a, best.b ] : [ best.b, best.a ], ux = ( q[ 0 ] - p[ 0 ] ) / best.l, uz = ( q[ 1 ] - p[ 1 ] ) / best.l, turned = back ? Math.PI : 0;
		car.put( { x: p[ 0 ] + ux * 4, y: 0, z: p[ 1 ] + uz * 4, yaw: Math.atan2( ux, uz ) + turned, s: 0 } );
		oneway.reset();
		let m = 0, s = 4;
		for ( let t = 0; t < 15 && s < best.l - 4; t += STEP ) {

			const side = ( car.x - p[ 0 ] ) * uz - ( car.z - p[ 1 ] ) * ux, err = wrap( Math.atan2( ux, uz ) - side * 0.1 + turned - car.yaw );
			car.step( { x: clamp( - err * 2.5 ) * ( back ? - 1 : 1 ), z: ( back ? - 1 : 1 ) * ( car.speed > 9 ? 0 : 0.6 ) } );
			m += oneway.step( STEP, car );
			s = ( car.x - p[ 0 ] ) * ux + ( car.z - p[ 1 ] ) * uz;

		}

		return [ m, s - 4 ];

	};
	const [ wrong, right, tail ] = [ drive( - 1 ), drive( 1 ), drive( - 1, true ) ];
	check( wrong[ 1 ] > 25 && Math.abs( wrong[ 0 ] - wrong[ 1 ] ) < 2 && ! right[ 0 ] && right[ 1 ] > 25 && tail[ 1 ] > 25 && Math.abs( tail[ 0 ] - tail[ 1 ] ) < 2, `${ id }: against the traffic ${ wrong.map( Math.round ) }, along ${ right.map( Math.round ) }, in reverse ${ tail.map( Math.round ) } (m paid, m driven)` );
	console.log( `  one-way streets: ${ long } m, ${ against } of them pay against the traffic, ${ signs.length } signs` );

}
