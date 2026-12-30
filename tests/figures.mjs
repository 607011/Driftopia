// Test of the figures on the vehicle page and of the rivals that are picked by them.
// `node tests/figures.mjs` prints the table for js/figures.js
import { FIGURES, RIVALS, apart, facts, rivals } from '../js/figures.js';
import { REAL } from '../js/specs.js';
import { SHOWROOM } from '../js/showroom.js';
import { VEHICLES } from '../js/cars.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { TRACKS, buildTrack } from '../js/track.js';

// 0 to 100 in s, braking from 100 in m, top speed: with realistic physics, in the seconds and metres of the real car (see chassis.js)
export function measure( id, field ) {

	const V = VEHICLES[ id ], make = () => { const c = new Car( field, setupValues( V.set, 'original' ), V.hull ); c.mount( REAL[ id ] ); c.begin(); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } ); return c; };
	const on = ( c, z ) => { if ( c.x > 120 ) c.ball.position[ 0 ] -= 180; c.step( { x: 0, z } ); };   // the runway never ends
	let c = make(), t = 0, top = 0;
	while ( c.speed * 9 < 100 && t < 25 ) { on( c, 1 ); t += STEP; }
	const v = c.speed * 9, quick = v >= 100 ? t * 3.745 : 0;
	let way = 0;
	for ( let i = 0; i < 900 && c.speed > 0.3; i ++ ) { on( c, - 1 ); way += c.speed * STEP; }
	c = make();
	for ( let i = 0; i < 3000; i ++ ) { on( c, 1 ); if ( i > 2400 ) top = Math.max( top, c.speed * 9 ); }
	return [ + quick.toFixed( 1 ), Math.round( way * 9.36 * ( 100 / v ) ** 2 ), Math.round( top ) ];

}

export function figuresTest( check, ids = Object.keys( VEHICLES ) ) {

	const field = buildTrack( TRACKS.gymkhana );
	for ( const id of ids ) {

		// The round ones say what the real car does, chassis.mjs checks how close they come to it
		const is = measure( id, field ), says = FIGURES[ id ], real = SHOWROOM.cars.includes( id );
		check( says && ( real ? Math.abs( is[ 2 ] / says[ 2 ] - 1 ) < 0.08 : is.every( ( v, i ) => Math.abs( v - says[ i ] ) <= Math.max( [ 0.2, 1, 2 ][ i ], v * 0.03 ) ) ), `${ id }: the vehicle page says ${ says }, measured ${ is }, see js/figures.js` );
		const f = facts( id );
		check( [ f.ps, f.nm, f.mass, f.grip ].every( ( v ) => v > 0 ) && !! f.loose === !! VEHICLES[ id ].set.claws && f.esp === !! REAL[ id ].esp && f.abs === !! REAL[ id ].abs, `${ id }: facts are wrong` );

	}

}

// Rivals: always as many as asked for, never the car itself, closer ones first, and every roll brings others
export function rivalsTest( check ) {

	const all = Object.keys( VEHICLES ), few = all.filter( ( id ) => ! SHOWROOM.cars.includes( id ) );
	check( RIVALS.names.length === RIVALS.widths.length && RIVALS.least.length === RIVALS.widths.length, 'Rivals: tables of different length' );
	for ( const list of [ all, few ] ) for ( const id of list ) {

		const mean = [ 0, 0, 0, 0 ]; let now = [];
		for ( let i = 0; i < 200; i ++ ) {

			const got = rivals( id, list, 3, i, now );
			check( got.length === 3 && new Set( got ).size === 3 && ! got.includes( id ) && got.every( ( q ) => list.includes( q ) ), `Rivals of ${ id }: ${ got }` );
			check( got.some( ( q ) => ! now.includes( q ) ), `Rivals of ${ id }: a roll changes nothing` );
			for ( const q of got ) mean[ i % 4 ] += apart( id, q ) / 150;
			now = got;

		}
		check( mean[ 0 ] < mean[ 1 ] && mean[ 1 ] < mean[ 2 ] && mean[ 3 ] < mean[ 2 ], `Rivals of ${ id }: the range does not go up and down, ${ mean.map( ( v ) => v.toFixed( 2 ) ) }` );

	}
	check( rivals( 'buggy', [ 'buggy', 'ape' ], 3 ).join() === 'ape' && ! rivals( 'buggy', [ 'buggy' ], 3 ).length, 'Rivals: trouble with a short list' );

}

if ( process.argv[ 1 ]?.endsWith( 'figures.mjs' ) ) {

	const field = buildTrack( TRACKS.gymkhana );
	for ( const id of Object.keys( VEHICLES ) ) console.log( `\t${ id }: [ ${ measure( id, field ).join( ', ' ) } ],` );

}
