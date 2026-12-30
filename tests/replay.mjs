// Test of the replay (js/tape.js, js/director.js): what is read back is what was driven, the cuts leave nothing out,
// the cameras see the car and are not in its way
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { Director, DIRECTOR, Operator, duration } from '../js/director.js';
import { Race } from '../js/race.js';
import { Suspension } from '../js/setup.js';
import { Actor, Tape } from '../js/tape.js';
import { TRACKS, buildTrack } from '../js/track.js';
import { drive } from '../js/driver.js';
import { isCup } from '../js/cup.js';
import { rise } from '../js/decks.js';
import { STADIUM } from '../js/speedway.js';

const FIELD = [ 'buggy', 'muscle', 'sattelzug', 'gruppeb' ].filter( ( id ) => VEHICLES[ id ] );

// A race of four, the first one as if a human drove. Returns the tape and what the springs of the first car did
export function shoot( id, level = 4, most = 90 ) {

	const track = buildTrack( TRACKS[ id ] );
	let tape = null, k = 0;
	const race = new Race( track, FIELD.map( ( vehicle, i ) => ( { vehicle, human: ! i } ) ), ( kind, r, d ) => {

		if ( ! tape ) return;
		if ( kind === 'fight' ) tape.note( 'fight', r.i, { how: d.kind, other: d.victim.i, gain: d.gain, name: d.name } );
		else if ( kind === 'finish' ) tape.note( 'finish', r.i, { place: r.place } );
		else if ( kind === 'arms' && d.kind === 'boom' ) tape.note( 'boom', r.i, { aim: { ...d.data.aim }, sky: ! d.data.target } );
		else if ( kind === 'style' && d.kind === 'trap' ) tape.note( 'trap', r.i, { i: d.d.i, kmh: d.d.kmh } );

	}, level, true, isCup( track ) );   // on an oval with the whole field
	tape = new Tape( track, race.racers.map( ( r ) => ( { car: r.car, vehicle: r.vehicle, human: r.human } ) ), race.loot, race.arms );
	const R = race.racers[ 0 ], seen = [];
	for ( ; k * STEP < most && ! R.done; ) {

		R.input = drive( R.car, { courage: 26, line: 1 } );
		const waits = race.wait > 0;
		race.step();
		if ( waits ) continue;
		if ( k % 97 === 0 ) seen.push( { k, x: R.car.x, y: R.car.y, z: R.car.z, yaw: R.car.yaw, marks: R.car.marks, ground: R.car.where.y, s: R.car.where.s, slicks: race.arms.slicks.length, missiles: race.arms.missiles.length, gone: race.loot.items.map( ( q ) => q.gone > 0 ) } );
		tape.step( race.racers.map( ( r ) => r.pedals ), race.racers.map( ( r ) => r.progress ) );
		k ++;

	}

	return { tape, race, seen, track };

}

// Height of what is solid at this place: a road that leans, the walls of an oval
function solid( track, x, z, index ) {

	const g = track.ground( x, z, index, 0 ), p = track.at( g.s ), half = track.halfAt( g.s ), over = Math.abs( g.side ) - half;
	return ! p.up ? - 99 : over <= 0 ? rise( p, g.side ) : track.bowl && over < 0.7 ? rise( p, Math.sign( g.side ) * half ) + STADIUM.wall : - 99;

}

export function replayTest( id, check ) {

	const { tape, seen, track } = shoot( id ), name = `Replay, ${ TRACKS[ id ].name }`, near = ( a, b, d = 0.002 ) => Math.abs( a - b ) < d;

	// Read back: the same places, the same ground, the same things on the road
	const a = Actor.of( tape, 0 ), known = new Map();
	let wrong = 0;
	for ( const q of seen ) {

		Actor.load( a, q.k );
		const gone = tape.looted( q.k ), arms = tape.armed( q.k, known );
		if ( ! near( a.x, q.x ) || ! near( a.y, q.y ) || ! near( a.z, q.z ) || ! near( a.yaw, q.yaw ) || a.marks !== q.marks || ! near( a.where.y, q.ground, 0.05 ) || arms.slicks.length !== q.slicks || arms.missiles.length !== q.missiles || q.gone.some( ( v, i ) => Math.abs( gone[ i ] ) > 0.03 && v !== gone[ i ] > 0 ) ) wrong ++;

	}

	check( seen.length > 5 && ! wrong, `${ name }: ${ wrong } of ${ seen.length } moments differ from the drive` );
	check( Object.getPrototypeOf( a ) === Car.prototype && ! ( 'world' in a ), `${ name }: the actor is no stand-in` );

	const D = new Director( tape ), clips = D.highlights(), all = D.whole();
	check( clips.length > 0 && clips.length <= DIRECTOR.best && clips.every( ( c, i ) => c.to > c.from && ( ! i || c.from >= clips[ i - 1 ].to ) ), `${ name }: highlights overlap or are missing` );
	check( D.moments.some( ( m ) => m.kind === 'finish' && ! m.who ) === tape.notes.some( ( q ) => q.kind === 'finish' && ! q.who ), `${ name }: the finish is missing` );

	const kinds = {};
	for ( const [ what, list ] of [ [ 'highlights', clips ], [ 'all of it', all ] ] ) for ( const kind of [ null, 'wheel', 'side' ] ) {

		const shots = D.script( list, kind ? 0 : null, kind ), slow = D.slow( list );
		let at = 0, gaps = 0;
		for ( const c of list ) { let k = c.from; while ( at < shots.length && shots[ at ].from < c.to && shots[ at ].from >= c.from ) { if ( shots[ at ].from !== k || shots[ at ].to <= k ) gaps ++; k = shots[ at ++ ].to; } if ( k !== c.to ) gaps ++; }
		check( ! gaps && at === shots.length, `${ name }, ${ what }, ${ kind }: ${ gaps } gaps between the shots` );
		const time = duration( list, slow ), real = list.reduce( ( s, c ) => s + ( c.to - c.from ) * STEP, 0 );
		check( time > real - 0.01 && time < real * ( what === 'highlights' ? 2.2 : 1.35 ), `${ name }, ${ what }: ${ time.toFixed() } s for ${ real.toFixed() } s of driving` );
		if ( kind ) continue;
		for ( const s of shots ) kinds[ s.kind ] = ( kinds[ s.kind ] || 0 ) + 1;

		// Through the lens: the car is in the picture, the camera neither below the ground nor inside a car
		const O = new Operator( tape ), actors = tape.cast.map( ( _, i ) => Actor.of( tape, i ) );
		let out = 0, low = 0, hit = 0, n = 0, grey = 0;
		for ( const s of shots ) for ( let k = s.from; k <= s.to; k += 3 ) {

			for ( const c of actors ) Actor.load( c, k );
			const c = actors[ s.who ], { eye, look, fov } = O.film( s, c, { x: c.x, y: c.y - 0.5, z: c.z, yaw: c.yaw }, k, STEP * 3 );
			if ( ! [ ...eye, ...look, fov ].every( isFinite ) ) { check( false, `${ name }: camera ${ s.kind } nowhere` ); return; }
			n ++;
			const u = [ look[ 0 ] - eye[ 0 ], look[ 1 ] - eye[ 1 ], look[ 2 ] - eye[ 2 ] ], v = [ c.x - eye[ 0 ], c.y - eye[ 1 ], c.z - eye[ 2 ] ], dot = u.reduce( ( t, e, i ) => t + e * v[ i ], 0 );
			const angle = Math.acos( Math.max( - 1, Math.min( 1, dot / Math.hypot( ...u ) / Math.hypot( ...v ) ) ) ) * 180 / Math.PI;
			if ( s.kind !== 'wheel' && angle > fov * 0.6 ) out ++;
			if ( eye[ 1 ] < track.terrain( eye[ 0 ], eye[ 2 ] )[ 0 ] ) low ++;
			const index = tape.get( k, s.who, 'index' ), to = [ c.x, c.y + 0.4, c.z ];
			if ( eye[ 1 ] < solid( track, eye[ 0 ], eye[ 2 ], index ) + 0.1 || [ 0.03, 0.06, 0.1, 0.2, 0.4, 0.6, 0.8, 0.9 ].some( ( u ) => { const [ x, y, z ] = eye.map( ( e, j ) => e + ( to[ j ] - e ) * u ); return y < solid( track, x, z, index ) - 0.05; } ) ) grey ++;
			if ( actors.some( ( q ) => q.i !== s.who && Math.hypot( q.x - eye[ 0 ], q.y - eye[ 1 ], q.z - eye[ 2 ] ) < 0.8 ) ) hit ++;

		}

		check( grey < n * 0.03, `${ name }, ${ what }: ${ grey } of ${ n } pictures show the inside of a banked road or a wall` );
		check( out < n * 0.03 && ! low && hit < n * 0.02, `${ name }, ${ what }: of ${ n } pictures ${ out } miss the car, ${ low } are below the ground, ${ hit } inside another car` );

	}

	// The springs work by themselves when read back
	const S = new Suspension( VEHICLES[ tape.cast[ 0 ].vehicle ].trailer );
	let most = 0;
	for ( let k = tape.first; k < tape.n; k ++ ) { if ( Actor.load( a, k ) ) S.reset(); S.step( a, STEP ); most = Math.max( most, Math.abs( S.pitch ) ); }
	check( most > 0.005 && most < 1, `${ name }: springs move by ${ most }` );
	return { kinds, clips, tape, D };

}
