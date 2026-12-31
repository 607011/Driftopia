// Finds the best way to drive every vehicle on every track for the top level of the computer drivers.
// Starts from what js/trained.js knows, changes a few values at random, keeps what is fastest without a
// fall, and writes js/trained.js. Drives as in a race, with style points, coins and power-ups, because
// drifts and jumps fill the tank. Run again after changes to tracks, physics or driving values:
//   node tools/train.mjs [track ...] [--cars=a,b] [--tries=200]
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { craves, drive } from '../js/driver.js';
import { Loot, usePower } from '../js/loot.js';
import { Style } from '../js/style.js';
import { TRAINED, nerves } from '../js/trained.js';

const FILE = new URL( '../js/trained.js', import.meta.url ), PARTS = 8;
const option = ( name ) => process.argv.find( ( a ) => a.startsWith( `--${ name }=` ) )?.split( '=' )[ 1 ];
const TRIES = + ( option( 'tries' ) || 200 );

// Time for one run, with those at the way marks in between. Gives up as soon as it is clearly slower than rival
function run( track, vid, how, own, rival ) {

	const car = Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), { route: track.branches.map( () => false ) } );
	const goal = track.open ? track.finishS - track.startS : track.length * ( track.length < 1500 ? 2 : 1 ), style = new Style( () => {} ), loot = new Loot( track ), marks = [];
	car.placeAt( track.startS - 6, own );
	let done = - 6, time = 0, lap = 1;
	while ( done < goal ) {

		const from = track.progress( car.where.s );
		car.step( drive( car, { ...how, own } ) );
		if ( car.event || time > 400 ) return null;
		let d = track.progress( car.where.s ) - from;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		done += d; time += STEP;
		loot.tick( STEP ); loot.collect( car, style );
		if ( craves( car ) ) usePower( car, style );
		if ( done > 0 ) style.step( car, done, STEP );
		if ( ! track.open && done >= lap * track.length ) { lap ++; car.empty( true ); }
		if ( done >= goal * ( marks.length + 1 ) / PARTS ) { marks.push( time ); if ( rival && time > rival[ marks.length - 1 ] * 1.01 + 0.4 ) return null; }

	}

	return marks;

}

// The values of a row in trained.js: how much they vary, least, most. The first two are added to, the others multiplied
const KNOBS = [ [ 0.3, 0, 0.9 ], [ 1.2, 0, 4 ], [ 0.4, 20, 300 ], [ 0.3, 0.2, 1.6 ], [ 0.6, 0.03, 2 ], [ 0.5, 8, 80 ], [ 0.6, 0.02, 1 ], [ 0.4, 10, 80 ], [ 0.4, 1, 8 ], [ 0.3, 0, 0.9 ], [ 0.5, 0, 1 ], [ 0.5, 0, 1 ] ];
const ADDED = [ 0, 1, 9, 10, 11 ], LINES = [ - 0.5, 0, 0.4 ];

function train( id, vid ) {

	const track = buildTrack( TRACKS[ id ] ), rows = [ TRAINED[ id ]?.[ vid ], [ 0, 0, 80, 1, 0.25, 25 ], [ 0.1, track.open ? 0.3 : 0, 80, 0.55, 0.25, 25 ], [ 0, 0, 45, 0.45, 0.25, 40 ] ];
	let seed = 7, best, time = Infinity, marks = [];
	const random = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, bell = () => ( random() + random() + random() - 1.5 ) * 1.4;
	// Three runs with slightly different lines, so that nothing wins by mere luck
	const attempt = ( row ) => {

		let sum = 0;
		const all = [];
		for ( const [ i, own ] of LINES.entries() ) { const m = run( track, vid, nerves( row ), own, marks[ i ] ); if ( ! m || ( sum += m.at( - 1 ) ) >= time ) return; all.push( m ); }
		time = sum; best = row; marks = all;

	};
	const fill = [ 0, 0, 0, 0, 0, 0, 0.05, 28, 2.5, 0, 0, 0 ], full = ( row ) => fill.map( ( v, i ) => row[ i ] ?? v );
	for ( const row of rows ) if ( row ) attempt( full( row ) );
	// None of them arrives: look further around, and more timidly
	for ( let n = 0; n < TRIES && ! best; n ++ ) {

		const row = full( rows[ 1 + n % ( rows.length - 1 ) ] );
		attempt( row.map( ( v, i ) => { const [ much, least, most ] = KNOBS[ i ]; return + Math.min( most, Math.max( least, ADDED.includes( i ) ? Math.round( ( i > 8 ? random() * 0.4 : v + bell() * much ) * 10 ) / 10 : v * Math.exp( bell() * much * 1.5 ) * ( i === 2 ? 0.6 : 1 ) ) ).toPrecision( 3 ); } ) );

	}
	const first = time;
	// The same again, drifting into the bends and catching it with nitro
	if ( best && ! best[ 10 ] && ! best[ 11 ] ) for ( const [ scrub, rescue ] of [ [ 0.6, 0 ], [ 0, 0.6 ], [ 0.6, 0.6 ], [ 0.9, 0.9 ] ] ) attempt( [ ...best.slice( 0, 10 ), scrub, rescue ] );
	for ( let n = 0; n < TRIES && best; n ++ ) {

		const share = random() < 0.5 ? 0.2 : 0.45;
		attempt( best.map( ( v, i ) => {

			if ( random() > share || ( i === 1 && ! track.open ) ) return v;
			const [ much, least, most ] = KNOBS[ i ];
			return + Math.min( most, Math.max( least, ADDED.includes( i ) ? Math.round( ( v + bell() * much ) * 10 ) / 10 : v * Math.exp( bell() * much ) ) ).toPrecision( 3 );

		} ) );

	}

	if ( ! best ) throw new Error( `${ vid } always falls off on ${ id }` );
	console.error( `${ id } ${ vid }: ${ ( first / 3 ).toFixed( 1 ) } -> ${ ( time / 3 ).toFixed( 1 ) } s, ${ best.join( ' ' ) }` );
	return best;

}

if ( process.argv[ 2 ] === '--one' ) console.log( JSON.stringify( train( process.argv[ 3 ], process.argv[ 4 ] ) ) );
else {

	// --cars=a,b: only these vehicles, the others keep what they have
	const named = process.argv.slice( 2 ).filter( ( a ) => ! a.startsWith( '--' ) ), ids = ( named.length ? named : Object.keys( TRACKS ) ).filter( ( id ) => ! TRACKS[ id ].stunt && ! TRACKS[ id ].city && ! TRACKS[ id ].school && !TRACKS[id].loops ), cars = option( 'cars' )?.split( ',' ) || Object.keys( VEHICLES );
	const jobs = ids.map( ( id ) => [ id, buildTrack( TRACKS[ id ] ).length ] ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).flatMap( ( [ id ] ) => cars.map( ( vid ) => [ id, vid ] ) );
	const lost = [];
	// After every result, so that nothing is lost when it is interrupted
	const save = () => {

		const table = Object.keys( TRACKS ).filter( ( id ) => TRAINED[ id ] ).map( ( id ) => `	${ id }: {\n${ Object.keys( VEHICLES ).filter( ( v ) => TRAINED[ id ][ v ] ).map( ( v ) => `		${ v }: [ ${ TRAINED[ id ][ v ].join( ', ' ) } ],` ).join( '\n' ) }\n	},` ).join( '\n' );
		writeFileSync( FILE, readFileSync( FILE, 'utf8' ).replace( /export const TRAINED = \{[\s\S]*\};\n$/, () => `export const TRAINED = {\n${ table }\n};\n` ) );

	};
	const worker = async () => {

		for ( let job; job = jobs.shift(); ) await new Promise( ( done ) => {

			const [ id, vid ] = job, p = spawn( process.execPath, [ process.argv[ 1 ], '--one', id, vid, `--tries=${ TRIES }` ], { stdio: [ 'ignore', 'pipe', 'inherit' ] } );
			let text = '';
			p.stdout.on( 'data', ( d ) => { text += d; } );
			p.on( 'close', ( code ) => { if ( code ) lost.push( `${ id } ${ vid }` ); else { TRAINED[ id ] = { ...TRAINED[ id ], [ vid ]: JSON.parse( text ) }; save(); } done(); } );

		} );

	};
	await Promise.all( Array.from( { length: Math.max( 1, availableParallelism() - 1 ) }, worker ) );
	if ( lost.length ) { console.error( `No way found, unchanged: ${ lost.join( ', ' ) }` ); process.exitCode = 1; }

}
