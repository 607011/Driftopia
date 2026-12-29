// Runs the test drive with one process per track, side by side, long tracks in several parts (tests/parts.mjs). Tracks can be named, otherwise all.
// Prints the full log only for tracks with errors. --shard=2/12 drives the second of twelve shares, for several machines (.github/workflows/test.yml).

import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { TRACKS } from '../js/track.js';
import { partsOf } from '../tests/parts.mjs';

const args = process.argv.slice( 2 ), only = args.filter( ( a ) => ! a.startsWith( '--' ) ), wrong = only.filter( ( id ) => ! TRACKS[ id ] );
if ( wrong.length ) { console.error( `Unknown track ${ wrong.join( ', ' ) }, available: ${ Object.keys( TRACKS ).join( ', ' ) }` ); process.exit( 1 ); }

const option = args.find( ( a ) => a.startsWith( '--' ) ), [ , share, shares ] = ( /^--shard=(\d+)\/(\d+)$/.exec( option || '--shard=1/1' ) || [] ).map( Number );
if ( ! ( share >= 1 && share <= shares ) ) { console.error( `Unknown option ${ option }, only --shard=2/12` ); process.exit( 1 ); }

// The longest first, they take the most time
const ids = [ ...new Set( only.length ? only : Object.keys( TRACKS ) ) ], parts = ids.flatMap( partsOf ).sort( ( a, b ) => b.cost - a.cost );

// Each part goes to the machine with the least to do so far. All of them work this out alike, so nothing gets lost
const loads = Array.from( { length: shares }, () => ( { cost: 0, parts: [] } ) );
for ( const part of parts ) {

	const least = loads.reduce( ( a, b ) => b.cost < a.cost ? b : a );
	least.cost += part.cost;
	least.parts.push( part );

}

const queue = loads[ share - 1 ].parts;
const script = fileURLToPath( new URL( '../tests/testfahrt.mjs', import.meta.url ) ), start = Date.now(), bad = [];

function run( { id, name } ) {

	return new Promise( ( done ) => {

		const title = `${ id } ${ name === 'rest' ? '' : name }`.trim(), from = Date.now();
		let log = '';
		const child = spawn( process.execPath, [ script, id, `--part=${ name }` ] );
		child.stdout.on( 'data', ( d ) => { log += d; } );
		child.stderr.on( 'data', ( d ) => { log += d; } );
		child.on( 'close', ( code ) => {

			if ( code !== 0 ) { bad.push( title ); console.log( log ); }
			console.log( `${ code === 0 ? 'ok    ' : 'FAILED' }  ${ title.padEnd( 26 ) }${ Math.round( ( Date.now() - from ) / 1000 ) } s, done after ${ Math.round( ( Date.now() - start ) / 1000 ) } s` );
			done();

		} );

	} );

}

console.log( `Test drive: ${ ids.length } ${ ids.length === 1 ? 'track' : 'tracks' } in ${ parts.length } ${ parts.length === 1 ? 'part' : 'parts' }${ shares > 1 ? `, ${ queue.length } of them here` : '' }` );
await Promise.all( Array.from( { length: Math.max( 1, availableParallelism() - ( shares > 1 ? 0 : 1 ) ) }, async () => { while ( queue.length ) await run( queue.shift() ); } ) );
console.log( bad.length ? `\nErrors on ${ bad.join( ', ' ) }` : '\nAll good' );
process.exit( bad.length ? 1 : 0 );
