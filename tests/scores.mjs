// Test of the highscores: order, places, filter by vehicle, initials, and the records from before
import { Scores, SCORES, nth, readKey } from '../js/scores.js';
import { TRACKS } from '../js/track.js';
import { VEHICLES } from '../js/cars.js';
import { modeOf } from '../js/lists.js';

export function scoreTest( check ) {

	const make = ( data = {} ) => { const store = { get: ( k ) => data[ k ] ?? null, set: ( k, v ) => { data[ k ] = String( v ); }, keys: () => Object.keys( data ) }; return Object.assign( new Scores( store, Object.keys( VEHICLES ), ( id ) => TRACKS[ id ] && modeOf( TRACKS[ id ] ), ( id ) => TRACKS[ id ].rev || 1 ), { data } ); };
	const run = ( n, car = 'buggy' ) => ( { car, setup: 'original', at: n, run: n } ), v = ( s, id, k = 0 ) => s.list( s.kinds( id )[ k ], id ).map( ( e ) => e.v ).join();
	let s = make();
	const lap = 'zuckerschleife';

	check( [ 1, 2, 3, 4, 11, 12, 13, 21 ].map( nth ).join() === '1st,2nd,3rd,4th,11th,12th,13th,21st', 'Highscores: ordinals' );

	// Times: less is better, points decide a tie, then who was first
	for ( const [ i, [ time, points ] ] of [ [ 60, 500 ], [ 50, 100 ], [ 60, 900 ], [ 60, 500 ] ].entries() ) s.add( lap, { time, points }, run( i + 1 ) );
	check( s.list( s.kinds( lap )[ 0 ], lap ).map( ( e ) => e.run ).join() === '2,3,1,4', 'Highscores: wrong order of times' );
	check( s.list( s.kinds( lap )[ 1 ], lap ).map( ( e ) => e.run ).join() === '3,1,4,2', 'Highscores: wrong order of points' );
	const both = s.add( lap, { time: 40, points: 700 }, run( 5 ) );
	check( both.length === 2 && both[ 0 ].all === 1 && both[ 1 ].all === 2, 'Highscores: one run does not get into both lists' );
	check( s.add( lap, { time: 41, points: 0 }, run( 6 ) ).length === 1, 'Highscores: no points still get a place' );

	// Escapes: more is better. Points only for the Gymkhana. Nothing for the tutorial
	for ( const [ i, escape ] of [ 100, 300, 200 ].entries() ) s.add( 'butterkeks', { escape, points: 10 }, run( i ) );
	check( v( s, 'butterkeks' ) === '300,200,100', 'Highscores: wrong order of escapes' );
	check( s.kinds( 'gymkhana' ).length === 1 && s.add( 'gymkhana', { points: 5000 }, run( 1 ) )[ 0 ].all === 1, 'Highscores: Gymkhana' );
	check( modeOf( TRACKS.kringelschule ) === 'gymkhana' && s.kinds( 'kringelschule' ).length === 1, 'Highscores: Donut School does not go by the rules of the Gymkhana' );
	check( ! make( { 'points.kringelschule.1': '99999', 'best.kringelschule.1': '20' } ).list( s.kinds( 'kringelschule' )[ 0 ], 'kringelschule' ).length, 'Highscores: points from laps in Donut School still count' );
	check( ! s.add( 'fahrschule', { time: 1, points: 1 }, run( 1 ) ).length, 'Highscores: the tutorial has a list' );

	// Full: the last one drops out, but every vehicle keeps its own best
	s = make();
	for ( let i = 1; i <= 15; i ++ ) s.add( lap, { time: 50 + i }, run( i ) );
	check( v( s, lap ).split( ',' ).length === SCORES.most && ! s.add( lap, { time: 99 }, run( 20 ) ).length, 'Highscores: the list grows without end' );
	const ape = s.add( lap, { time: 99 }, run( 21, 'ape' ) );
	check( ape.length === 1 && ! ape[ 0 ].all && ape[ 0 ].own === 1, 'Highscores: a slow vehicle has no list of its own' );

	// Initials: the first ones sign everything, later ones only their own run
	s.sign( SCORES.nobody, lap, 21 ); s.sign( 'OLA', lap, 21 );
	check( s.who === 'OLA' && s.list( s.kinds( lap )[ 0 ], lap ).every( ( e ) => e.who === 'OLA' ), 'Highscores: the first initials do not sign everything' );
	s.add( lap, { time: 10 }, run( 30 ) ); s.sign( 'BOB', lap, 30 );
	check( s.list( s.kinds( lap )[ 0 ], lap ).map( ( e ) => e.who ).join() === [ 'BOB', ...Array( 10 ).fill( 'OLA' ) ].join(), 'Highscores: initials on the wrong run' );

	// Single records from before: taken over once, not changed, and only those of the present course
	const rev = TRACKS[ lap ].rev || 1, old = { [ `best.${ lap }.${ rev }` ]: '61.5', [ `best.${ lap }.${ rev }.ape.grip.night` ]: '88', [ `best.${ lap }.${ rev + 1 }` ]: '1', [ `points.${ lap }.${ rev }` ]: '4200', [ `escape.butterkeks.${ TRACKS.butterkeks.rev || 1 }.ape` ]: '212', 'best.nowhere.1': '5', vehicle: 'ape', 'pick.race': lap };
	s = make( { ...old } );
	const [ a, b, more ] = s.list( s.kinds( lap )[ 0 ], lap );
	check( a?.v === 61.5 && a.car === 'buggy' && a.o === null && b?.car === 'ape' && b.setup === 'grip' && b.night && ! more, 'Highscores: old best times are not taken over' );
	check( v( s, lap, 1 ) === '4200' && v( s, 'butterkeks' ) === '212' && Object.entries( old ).every( ( [ k, w ] ) => s.data[ k ] === w ), 'Highscores: old points or escapes are lost' );
	check( v( make( s.data ), lap ) === '61.5,88', 'Highscores: old records are taken over twice' );
	check( readKey( 'ghost.x.1', [] ) === null, 'Highscores: takes a ghost for a record' );
	const broken = make( { [ `top.time.${ lap }.${ rev }` ]: '{broken' } );
	check( broken.add( lap, { time: 5 }, run( 1 ) )[ 0 ].all === 1, 'Highscores: a broken list cannot be used again' );
	console.log( '  Highscores checked' );

}
