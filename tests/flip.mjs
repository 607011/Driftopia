// The Flip Side of Soda Springs: jump, turn round in the air and drive back, or drown. With both physics

import { FAR, TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { setupValues } from '../js/setup.js';
import { REAL } from '../js/specs.js';
import { drive } from '../js/driver.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

export function flipTest( check ) {

	const track = buildTrack( TRACKS.brauseseen ), B = track.branches[ 0 ], Q = B.square, from = track.at( B.base + Q.lip - Q.back );
	const make = ( id, real ) => {

		const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull );
		if ( real ) { c.mount( REAL[ id ] ); c.chassis.guard = 0; }
		c.route = [ true ]; c.placeAt( track.lakes[ 0 ].s1 + 5 ); c.nitro = 1; c.nudge( 0, 0, 15, 0 );
		return c;

	};
	const out = ( c ) => ( c.x - Q.x ) * Q.sin + ( c.z - Q.z ) * Q.cos;   // m beyond the lip

	// Nobody has to be able to do it: whoever drives round the square like round a bend gets through as well, and nobody gets stuck
	const slow = [];
	for ( const id in VEHICLES ) for ( const real of [ false, true ] ) {

		const c = make( id, real ); let t = 0, falls = 0, on = false;
		for ( ; t < 90 && ! ( on && c.where.s < FAR ); t += STEP ) { c.step( drive( c ) ); on ||= c.where.s > B.base + Q.to; if ( c.event === 'fall' ) falls ++; }
		slow.push( t ); check( t < 90 && ! falls, `Flip Side: ${ id }${ real ? ' on four wheels' : '' } does not get through, ${ falls } falls` );

	}

	// Straight on at full speed: into the lake, and back before the ramp, pointing at it
	for ( const id of [ 'buggy', 'muscle', 'ram', 'stromer' ] ) for ( const real of [ false, true ] ) {

		const c = make( id, real ); let sunk = false, t = 0;
		for ( ; t < 30 && c.event !== 'respawn'; t += STEP ) { const u = out( c ); c.step( u < - 20 ? { ...drive( c, { courage: 30 } ), nitro: u > - 130 } : { x: 0, z: 1, nitro: true } ); sunk ||= c.sunk; }
		check( sunk && Math.hypot( c.x - from.x, c.z - from.z ) < 2 && Math.abs( wrap( c.yaw - Q.yaw ) ) < 0.1, `Flip Side: ${ id } goes straight on and ${ sunk ? `starts again at ${ c.where.s.toFixed( 0 ) }` : 'stays dry' }` );

	}

	// Turned round: the simple physics steers in the air, the realistic one takes the spin along from the take-off
	const done = [];
	for ( const [ id, real, lead, z ] of [ [ 'buggy', false, 16, 1 ], [ 'muscle', false, 16, 1 ], [ 'ram', false, 16, 1 ], [ 'ape', false, 8, 1 ], [ 'muscle', true, 24, 1 ], [ 'stromer', true, 18, - 1 ] ] ) {

		const c = make( id, real ); let up = false, air = 0, all = 0, turned = 0, far = 0, back = 0;
		for ( let t = 0; t < 45 && ! back && ! c.sunk; t += STEP ) {

			const u = out( c ), yaw = c.yaw, e = wrap( Q.yaw + Math.PI - c.yaw );   // what is left to turn
			c.step( ! up && u < - lead - ( real ? 8 : 0 ) ? { ...drive( c, { courage: 30 } ), nitro: u > - 130 }
				: ! up && u < - lead ? { x: - 1, z: 1 } : ! up ? { x: 1, z, nitro: ! real }
					: { x: Math.abs( e ) < 0.35 ? 0 : 1, z: real && Math.abs( e ) > 1.2 && c.speed > 3 ? - 1 : 1 } );
			if ( u > - lead - 8 && ! far ) all += wrap( yaw - c.yaw );
			if ( u > 0 && ! c.grounded ) up = true;
			if ( up && ! c.grounded && ! far ) air += STEP;
			if ( up && c.grounded ) { turned ||= Math.abs( all ); far = Math.max( far, u ); }
			if ( far && c.vx * Q.sin + c.vz * Q.cos < - 2 && Math.abs( e ) < 1 ) back = t;

		}

		done.push( `${ id }${ real ? ' (real)' : '' } ${ Math.round( turned * 180 / Math.PI ) }° in ${ air.toFixed( 1 ) } s, ${ Math.round( Q.length - far ) } m to spare` );
		check( back && ! c.sunk && turned > 2.4, `Flip Side: ${ id }${ real ? ' on four wheels' : '' } does not turn round, ${ turned.toFixed( 1 ) } rad when it lands` );

	}

	console.log( `  Flip Side: round the square in ${ Math.min( ...slow ).toFixed() } to ${ Math.max( ...slow ).toFixed() } s; ${ done.join( ', ' ) }` );

}
