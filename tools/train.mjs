// Finds the best way to drive every vehicle on every track for the top level of the computer drivers.
// Tries lines and tempers one after the other, keeps what is fastest without a fall, and writes
// js/trained.js. Run again after changes to tracks, physics or driving values (takes some minutes):
//   node tools/train.mjs [track ...]
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { drive } from '../js/driver.js';
import { nerves } from '../js/trained.js';

const FILE = new URL( '../js/trained.js', import.meta.url );

function run( track, vid, how, own ) {

	const car = Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ) ), { route: track.branches.map( () => false ) } );
	const goal = track.open ? track.finishS : track.length + track.startS;
	car.placeAt( track.startS - 6, own );
	let s = track.startS - 6, time = 0;
	while ( s < goal ) {

		const from = track.progress( car.where.s );
		car.step( drive( car, { ...how, own } ) );
		if ( car.event || time > 300 ) return 999;
		let d = track.progress( car.where.s ) - from;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		s += d; time += STEP;

	}

	return time;

}

// --cars=a,b: only these vehicles, the others keep what they have
const CARS = process.argv.find( ( a ) => a.startsWith( '--cars=' ) )?.slice( 7 ).split( ',' ) || Object.keys( VEHICLES );

function train( id ) {

	const track = buildTrack( TRACKS[ id ] ), out = {};
	for ( const vid of CARS ) {

		// Three runs with slightly different lines, so that nothing wins by mere luck
		let best = [ 0, 0, 45, 0.45, 0.25, 40 ], time = Infinity;
		const attempt = ( v ) => { let t = 0; for ( const own of [ - 0.5, 0, 0.4 ] ) if ( ( t += run( track, vid, nerves( v ), own ) ) >= time ) return; time = t; best = v; };
		attempt( best );
		for ( const pull of [ 0, 0.1, 0.5 ] ) for ( const verge of track.open ? [ 0.3, 1.2, 2.2 ] : [ 0 ] ) attempt( [ pull, verge, 80, 0.55, 0.25, 25 ] );
		for ( const [ k, values ] of [ [ 3, [ 0.4, 0.7, 0.85, 1, 1.2 ] ], [ 2, [ 55, 110 ] ], [ 4, [ 0.1, 0.45 ] ], [ 5, [ 40 ] ] ] ) for ( const v of values ) attempt( best.map( ( w, i ) => i === k ? v : w ) );
		out[ vid ] = best;
		console.error( `${ id } ${ vid }: ${ ( time / 3 ).toFixed( 1 ) } s, ${ best.join( ' ' ) }` );

	}

	return out;

}

if ( process.argv[ 2 ] === '--one' ) console.log( JSON.stringify( train( process.argv[ 3 ] ) ) );
else {

	const { TRAINED } = await import( '../js/trained.js' ), named = process.argv.slice( 2 ).filter( ( a ) => ! a.startsWith( '--' ) ), ids = named.length ? named : Object.keys( TRACKS );
	await Promise.all( ids.map( ( id ) => new Promise( ( done, fail ) => {

		const p = spawn( process.execPath, [ process.argv[ 1 ], '--one', id, `--cars=${ CARS }` ], { stdio: [ 'ignore', 'pipe', 'inherit' ] } );
		let text = '';
		p.stdout.on( 'data', ( d ) => { text += d; } );
		p.on( 'close', ( code ) => { if ( code ) return fail( new Error( id ) ); TRAINED[ id ] = { ...TRAINED[ id ], ...JSON.parse( text ) }; done(); } );

	} ) ) );
	const table = Object.keys( TRACKS ).filter( ( id ) => TRAINED[ id ] ).map( ( id ) => `	${ id }: {\n${ Object.entries( TRAINED[ id ] ).map( ( [ v, a ] ) => `		${ v }: [ ${ a.join( ', ' ) } ],` ).join( '\n' ) }\n	},` ).join( '\n' );
	writeFileSync( FILE, readFileSync( FILE, 'utf8' ).replace( /export const TRAINED = \{[\s\S]*\};\n$/, () => `export const TRAINED = {\n${ table }\n};\n` ) );

}
