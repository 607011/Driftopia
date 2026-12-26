// Runs the test drive with one process per track, side by side. Tracks can be named, otherwise all.
// Prints the full log only for tracks with errors.

import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { TRACKS, buildTrack } from '../js/track.js';

const only = process.argv.slice( 2 ), wrong = only.filter( ( id ) => ! TRACKS[ id ] );
if ( wrong.length ) { console.error( `Unknown track ${ wrong.join( ', ' ) }, available: ${ Object.keys( TRACKS ).join( ', ' ) }` ); process.exit( 1 ); }

// The longest first, they take the most time
const queue = [ ...new Set( only.length ? only : Object.keys( TRACKS ) ) ].map( ( id ) => [ id, buildTrack( TRACKS[ id ] ).length ] ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( ( [ id ] ) => id );
const script = fileURLToPath( new URL( '../tests/testfahrt.mjs', import.meta.url ) ), start = Date.now(), bad = [];

function run( id ) {

	return new Promise( ( done ) => {

		let log = '';
		const child = spawn( process.execPath, [ script, id ] );
		child.stdout.on( 'data', ( d ) => { log += d; } );
		child.stderr.on( 'data', ( d ) => { log += d; } );
		child.on( 'close', ( code ) => {

			if ( code !== 0 ) { bad.push( id ); console.log( log ); }
			console.log( `${ code === 0 ? 'ok    ' : 'FAILED' }  ${ id.padEnd( 16 ) }${ Math.round( ( Date.now() - start ) / 1000 ) } s` );
			done();

		} );

	} );

}

console.log( `Test drive: ${ queue.length } ${ queue.length === 1 ? 'track' : 'tracks' }` );
await Promise.all( Array.from( { length: Math.max( 1, availableParallelism() - 1 ) }, async () => { while ( queue.length ) await run( queue.shift() ); } ) );
console.log( bad.length ? `\nErrors on ${ bad.join( ', ' ) }` : '\nAll good' );
process.exit( bad.length ? 1 : 0 );
