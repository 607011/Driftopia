// The co-driver on the screen of the Candy Buggy: pace notes that fit the course, and remarks that fit the screen. Without graphics
import { Car, STEP } from '../js/car.js';
import { drive } from '../js/driver.js';
import { CHEERS, NOTES, Notes } from '../js/notes.js';
import { CoDriver, QUIPS, Quips, SAY } from '../js/quips.js';

// One lap with the notes read out, as in the game
export function notesTest( id, track, check ) {

	const notes = new Notes( track );
	if ( track.stunt || track.city ) { check( ! notes.roads.length, 'pace notes without a course' ); return; }
	const car = new Car( track ), goal = ( track.open ? track.finishS - track.startS : track.length ) + 6, met = new Set(), late = [], wrong = [], order = [];
	car.begin();
	let gone = 0, last = track.progress( car.where.s ), said = null, since = 0, brief = 0, changes = 0, t = 0;
	for ( ; gone < goal && t < 400; t += STEP ) {

		car.step( drive( car, {} ) );
		const now = track.progress( car.where.s ), d = now - last;
		gone += d < - track.length / 2 ? d + track.length : d > track.length / 2 ? d - track.length : d; last = now;
		const r = notes.read( car, STEP );
		if ( r?.say ) { wrong.push( `cheers for donuts at ${ now | 0 }` ); continue; }
		if ( r?.lost ) { wrong.push( `lost at ${ now | 0 }` ); continue; }
		if ( r && r.now !== said ) {

			// Early enough, unless it was read along with the one before
			if ( ! met.has( r.now ) && r.gap < Math.min( NOTES.near, car.speed * 0.8 ) - 3 && t > 3 ) late.push( r.now.s | 0 );
			if ( said && t - since < 0.25 ) brief ++;
			changes ++; since = t; order.push( r.now.s );

		}
		said = r?.now ?? null;
		if ( r ) { met.add( r.now ); if ( r.then ) met.add( r.then ); }

	}
	// Donuts of any size, either way round, are cheered on, never sent back. Whoever really drives the wrong way still is
	const where = car.where, road = where.roadYaw ?? where.yaw, fake = { track, where, speed: 6, yaw: road };
	for ( const rate of [ - 4, - 1.1, 0.8, 2 ] ) {

		notes.reset(); fake.yaw = road;
		const heard = new Set(); let lost = 0;
		for ( let a = 0; a < 7 * 2 * Math.PI; a += Math.abs( rate ) * STEP ) { fake.yaw += rate * STEP; const r = notes.read( fake, STEP ); if ( r?.lost ) lost ++; if ( r?.say ) heard.add( r.say.join() ); }
		check( ! lost && heard.size >= CHEERS.length, `donuts at ${ rate } rad/s: ${ lost } steps sent back, ${ heard.size } cheers` );
		fake.yaw = road + Math.PI; let r; for ( let t = 0; t < 2; t += STEP ) r = notes.read( fake, STEP );
		check( r?.lost, 'does not notice the wrong way after donuts' );

	}
	const main = notes.roads[ 0 ].filter( ( q ) => q.s > track.startS + 5 && q.s < goal ), missed = main.filter( ( q ) => ! met.has( q ) );
	check( gone >= goal, `the co-driver never arrived: ${ gone | 0 } m` );
	check( ! wrong.length, `sent back the wrong way: ${ wrong[ 0 ] }` );
	check( missed.length <= main.length * 0.04 + 1, `never read out: ${ missed.map( ( q ) => `${ q.kind } at ${ q.s | 0 }` ) }` );
	check( late.length <= changes * 0.06, `read out too late: ${ late }` );
	check( brief <= changes * 0.1, `${ brief } of ${ changes } notes are gone before anybody can read them` );
	// Every chicane is announced, with the side where the gap is
	const blocks = track.blocks.filter( ( b ) => b.s < track.length ), rows = notes.roads[ 0 ].filter( ( q ) => q.kind === 'chicane' );
	for ( const b of blocks ) check( rows.some( ( q ) => b.s >= q.s - 0.1 && b.s <= q.end + 0.1 ), `no warning of the chicane at ${ b.s | 0 }` );
	for ( const q of rows ) {

		const b = blocks.find( ( b ) => Math.abs( b.s - q.s ) < 0.1 ), p = track.at( q.s );
		check( ( ( b.x - p.x ) * - Math.cos( p.yaw ) + ( b.z - p.z ) * Math.sin( p.yaw ) ) * q.side < 0 && met.has( q ), `chicane at ${ q.s | 0 }: sent into the block, or not read out` );

	}
	// The arrow points where the road goes
	for ( const q of notes.roads[ 0 ] ) if ( q.kind === 'bend' ) {

		let turn = 0; for ( let s = q.s; s < q.end; s ++ ) turn += track.turnAt( s % track.length );
		check( Math.sign( turn ) === - q.side, `arrow to the wrong side at ${ q.s | 0 }` );
		const a = track.at( ( q.s + track.length - 3 ) % track.length ), b = track.at( Math.min( q.end, q.s + 30 ) % track.length );
		if ( q.grade < 5 ) check( ( ( b.x - a.x ) * - Math.cos( a.yaw ) + ( b.z - a.z ) * Math.sin( a.yaw ) ) * q.side > 0, `bend at ${ q.s | 0 } goes the other way` );

	}

}

// In a race: remarks on jumps, drifts and falls, but never over a note that matters
function mateTest( check ) {

	let note = null;
	const car = { speed: 10 }, m = new CoDriver( { read: () => note, reset() {} }, () => 0 ), run = ( s ) => { let r; for ( let t = 0; t < s; t += STEP ) r = m.read( car, STEP ); return r; };
	for ( const name of [ 'Hop', 'Big Jump', 'Giant Leap', 'Moon Flight', 'Drift', 'Nitro Juicy Drift', 'Nitro Powerslide', 'Sugar Slingshot', 'Endless Drift' ] ) {

		m.reset(); m.hear( 'award', { name } );
		check( run( 0.1 )?.say, `says nothing about: ${ name }` ); check( run( QUIPS.race.stay ) === null, 'a remark in a race never goes away' );

	}
	m.hear( 'award', { name: 'Speed Rush' } ); m.hear( 'lost' ); check( ! run( 0.1 ), 'talks too much in a race' );
	const has = ( k, r ) => SAY[ k ].includes( r?.say?.join( '/' ) );
	m.reset(); m.hear( 'trap', {} ); check( has( 'trap', run( 0.1 ) ), 'no word about being flashed' );
	m.reset(); m.hear( 'crash', { block: true } ); m.hear( 'scrape', {} ); check( ! run( 0.1 ), 'takes a wall for a chicane' );
	m.reset(); m.hear( 'crash', { chicane: true } ); check( has( 'chicane', run( 0.1 ) ), 'no word about running into a chicane' );
	m.hear( 'scrape', { chicane: true } ); check( ! run( QUIPS.race.stay + 0.1 ), 'goes on and on about a chicane' );
	m.reset(); m.hear( 'scrape', { chicane: true } ); check( has( 'brushed', run( 0.1 ) ), 'no word about brushing a chicane' );
	m.reset(); Object.assign( car, { speed: 0.2, touching: { block: true } } ); check( has( 'stuck', run( QUIPS.race.stuck + 0.2 ) ), 'no word about being stuck' );
	Object.assign( car, { speed: 10, touching: {} } ); m.reset();
	const far = { now: {}, gap: 60 }, close = { now: {}, gap: 9 };
	note = far; m.hear( 'award', { name: 'Hop' } ); check( run( 0.1 ).say, 'a note far off keeps it quiet' );
	note = close; check( run( QUIPS.race.least + 0.1 ) === close, 'a remark covers a note that is close' );
	m.hear( 'award', { name: 'Hop' } ); check( run( QUIPS.race.fresh + 0.2 ) === close, 'talks over a note that is close' );
	note = far; check( run( 0.1 ) === far, 'comes out with a remark much too late' );
	m.hear( 'award', { name: 'Hop' } ); run( 0.1 ); note = { ...far, brake: true }; check( run( 0.05 ) === note, 'talks instead of warning' );
	note = { now: { kind: 'chicane' }, gap: 24 }; m.reset(); m.hear( 'award', { name: 'Drift' } ); check( run( 0.1 ) === note, 'a remark covers the warning of a chicane' );
	// The photo is worth waiting for a quiet moment, a block is not
	m.reset(); note = close; m.hear( 'trap', {} ); check( run( 2 ) === close, 'talks about the photo over a note that is close' ); note = far; check( has( 'trap', run( 0.1 ) ), 'has forgotten about the photo' );
	m.reset(); note = close; m.hear( 'crash', { chicane: true } ); check( has( 'chicane', run( 0.1 ) ), 'keeps quiet about the block it hit' );
	note = close;
	for ( const [ name, key ] of [ [ 'You fell off!', 'fall' ], [ 'Splash!', 'splash' ], [ 'Shoved over the edge!', 'fall' ], [ 'Pushed into the lake!', 'splash' ] ] ) {

		m.reset(); m.hear( 'award', { name: 'Drift' } ); m.hear( 'cost', { name } );
		check( has( key, run( 0.1 ) ), `no word about: ${ name }` ); check( has( 'respawn', run( QUIPS.race.stay ) ), 'no word about being put back' ); check( run( QUIPS.race.stay + 0.1 ) === close, 'does not get back to the notes' );

	}

}

export function quipsTest( check ) {

	mateTest( check );

	for ( const q of CHEERS.flat() ) check( q.split( '/' ).length <= 3 && q.split( '/' ).every( ( l ) => l && l.length <= QUIPS.letters + 1 ), `does not fit the screen: ${ q }` );
	for ( const [ key, [ rank, ...all ] ] of Object.entries( SAY ) ) {

		check( rank >= 0 && rank <= 3 && all.length, `no remark for ${ key }` );
		for ( const q of all ) check( q.split( '/' ).length <= 3 && q.split( '/' ).every( ( l ) => l && l.length <= QUIPS.letters + 1 ), `does not fit the screen: ${ q }` );

	}
	const car = { track: {}, speed: 8, throttle: 1, nitro: 0.5, tuning: { nitroTime: 3 } }, q = new Quips( () => 0 ), run = ( s, around ) => { let r; for ( let t = 0; t < s; t += STEP ) r = q.read( car, STEP, around ); return r; };
	check( run( 20 ) === null, 'talks without a reason' );
	const texts = new Set(); for ( let i = 0; i < SAY.crash.length - 1; i ++ ) { q.hear( 'crash' ); texts.add( run( 0.1 ).say.join() ); run( 5 ); }
	check( texts.size === SAY.crash.length - 1, 'repeats itself too soon' );
	q.hear( 'warned' ); const was = q.say; q.hear( 'crash' ); check( q.say === was, 'something small drowns out what matters' );
	check( run( QUIPS.stay + 0.1 ) === null, 'a remark never goes away' );
	q.hear( 'coin', {} ); q.hear( 'award', { name: 'toString' } ); check( ! q.say, 'talks about nothing' );
	car.speed = 0; check( run( QUIPS.calm - 2 ), 'says nothing about standing around' );
	q.reset(); check( run( 1, { shift: { running: true, left: 5 } } ), 'does not see that time is running out' );
	q.reset(); check( run( 1, { hunt: { held: 0.8, out: [] } } ), 'does not see the arrest coming' );

}
