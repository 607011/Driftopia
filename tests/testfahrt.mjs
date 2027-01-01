// Test driver: drives every vehicle over every track without a browser and checks
// that it arrives, does not get stuck and does not fall off. Usage: npm test
// Only certain tracks: npm test -- eisgipfel pikespeak
// Only a part of one track (see parts.mjs): node tests/testfahrt.mjs gruenehoelle --part=laps0
import { loopTest, coilTest } from './loops.mjs';
import { TRACKS, buildTrack, FAR, SQUEEZE, WATER, offset } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { TUNING, WOBBLE, setupValues, Suspension } from '../js/setup.js';
import { TRAINED, nerves } from '../js/trained.js';
import { VEHICLES, PATROL, buildCar } from '../js/cars.js';
import { Chase, COCKPIT, pose, wobble } from '../js/view.js';
import { Style, STYLE } from '../js/style.js';
import { GateView } from '../js/gates.js';
import { craves, drive, lane } from '../js/driver.js';
import { Rumble, edgeAt } from '../js/rumble.js';
import { Badges, BADGES, ESCAPES } from '../js/badges.js';
import { Race, LEVELS, discs, manner } from '../js/race.js';
import { FIGHT } from '../js/fight.js';
import { ARMS } from '../js/arms.js';
import { Loot, LOOT, usePower } from '../js/loot.js';
import { SPICE, salami } from '../js/spice.js';
import { hear } from '../js/sound.js';
import { spread } from '../js/surround.js';
import { Shift, seenFrom } from '../js/stunt.js';
import { modeOf } from '../js/lists.js';
import { SOCCER } from '../js/soccer.js';
import { cityDrive } from './stadt.mjs';
import { patrolTest } from './patrol.mjs';
import { oneWayTest } from './oneway.mjs';
import { postTest } from './posts.mjs';
import { fogTest } from './fog.mjs';
import { decoyTest } from './decoy.mjs';
import { vaultTest } from './vault.mjs';
import { brakes, guards, wheels, wheelsAll, wheelsCrash, wheelsOut, wheelsSpin, wheelsFlip, wheelsRace, wheelsSchool } from './chassis.mjs';
import { flipTest } from './flip.mjs';
import { mistTest } from './mist.mjs';
import { modelTest } from './models.mjs';
const third = ( n ) => Object.keys( VEHICLES ).filter( ( id, i ) => i % 3 === n );   // these three tracks share the work
import { schoolDrive } from './schule.mjs';
import { scoreTest } from './scores.mjs';
import { sunTest } from './sun.mjs';
import { Assist } from '../js/assist.js';
import { knobTest } from './knobs.mjs';
import { showroomTest } from './showroom.mjs';
import { rivalsTest } from './figures.mjs';
import { notesTest, quipsTest } from './copilot.mjs';
import { replayTest } from './replay.mjs';
import { cupTest } from './cup.mjs';
import { orgoneTest } from './orgone.mjs';
import { shockTest } from './shock.mjs';
import { Share } from './parts.mjs';
import { forecastTest, skyTest } from './weather.mjs';
import { onlineTest } from './online.mjs';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const only = process.argv.slice( 2 ).filter( ( a ) => ! a.startsWith( '--' ) ), courses = Object.entries( TRACKS ).filter( ( [ id ] ) => ! only.length || only.includes( id ) ).filter( ( [ , t ] ) => ! t.city && ! t.school && !t.loops );
if ( only.some( ( id ) => ! TRACKS[ id ] ) ) throw new Error( `Unknown track, available: ${ Object.keys( TRACKS ).join( ', ' ) }` );
const share = new Share( only[ 0 ], process.argv.find( ( a ) => a.startsWith( '--part=' ) )?.slice( 7 ) ), tracks = share.rest ? courses : [];   // laps and races go by courses, everything else belongs to the rest
if ( share.part && only.length !== 1 ) throw new Error( 'A part needs exactly one track' );
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  ERROR:', text ); } };

// Cities have no course, so nothing else in here applies to them
if ( share.rest ) for ( const id of only.length ? only : Object.keys( TRACKS ) ) if ( TRACKS[ id ].city ) { cityDrive( id, check ); patrolTest( id, check ); oneWayTest( id, check ); postTest( id, check ); wheelsFlip( check ); fogTest( id, check ); decoyTest(id, check); wheels( check ); wheelsAll( check, third( 0 ) ); } else if ( TRACKS[ id ].school ) { schoolDrive( id, check ); scoreTest( check ); sunTest( check ); forecastTest( check ); showroomTest( check ); rivalsTest( check ); quipsTest( check ); shockTest( check ); orgoneTest( check ); onlineTest(check); notesTest( id, buildTrack( TRACKS[ id ] ), check ); } else if (TRACKS[id].loops) (TRACKS[id].loops[0].angle ? coilTest : loopTest)(id, check); else if ( id === 'kringelschule' ) { wheelsSchool( check ); guards( check ); brakes( check ); wheelsAll( check, third( 1 ) ); }
if (tracks.some(([id]) => id === 'fahrschule')) modelTest(check);
if (share.rest && courses.some(([id]) => id === 'eisgipfel')) vaultTest(check);
if ( ! courses.length ) { console.log( failed ? `\n${ failed } errors` : '\nAll good' ); process.exit( failed ? 1 : 0 ); }

// How far a car may be beyond the edge: a bit more at a crash cushion, its flank lies next to the road
const slack = ( track, car, usual ) => track.noses.some( ( n ) => Math.hypot( n.x - car.x, n.z - car.z ) < 5 ) ? 0.6 : usual;

function lapTime( track, courage, nitro, vid, route = [] ) {

	const car = Object.assign( new Car( track, undefined, VEHICLES[ vid ].hull ), { route } ), goal = track.open ? track.finishS - track.startS : track.length;
	const out = { time: 0, top: 0, stuck: 0, falls: 0, sunk: 0, outside: 0, taken: new Set() }, style = new Style( () => {} ), loot = new Loot( track );
	const model = buildCar( vid ), springs = new Suspension( VEHICLES[ vid ].trailer ), v = new Vector3(), tow = springs.trailer;
	out.fold = out.tail = out.dip = 0;
	let progress = - 6, last = track.progress( car.where.s );
	while ( progress < goal && out.time < 500 ) {

		car.step( drive( car, { courage, nitro } ) );
		loot.tick( STEP ); loot.collect( car, style );
		if ( craves( car ) ) usePower( car, style );
		springs.step( car, STEP );
		pose( car, model, springs, STEP, 1, false );
		if ( tow?.at && ! car.falling ) {

			// The trailer follows: neither folded into the cab nor through the rail nor into the road
			model.root.updateMatrixWorld( true );
			tow.links().reduce( ( front, link ) => { out.fold = Math.max( out.fold, Math.abs( wrap( link.yaw - front.yaw ) ) ); check( Math.hypot( link.at[ 0 ] - front.x, link.at[ 1 ] - front.z ) < link.spec.hitch + 0.01, `${ vid }: trailer has come off` ); return link; }, car );
			for ( const w of model.wheels ) if ( w.towed ) {

				w.hub.getWorldPosition( v );
				const g = track.ground( v.x, v.z, tow.index );
				out.dip = Math.max( out.dip, g.y + w.hub.position.y - v.y );
				if ( ! track.open && track.hasWall( g, Math.sign( g.side ) ) ) out.tail = Math.max( out.tail, Math.abs( g.side ) - g.half );

			}

		}

		if ( car.grounded && car.where.road ) {

			// Does the visible car dip into the road? For longer than a single step, as at the back wall of a ramp
			let deep = 0;
			model.root.updateMatrixWorld( true );
			for ( const [ points, part ] of [ [ model.feet, model.root ], [ model.soles, model.body ] ] ) for ( const p of points ) {

				const g = track.ground( v.copy( p ).applyMatrix4( part.matrixWorld ).x, v.z, car.where.index );
				if ( g.road ) deep = Math.max( deep, g.y - v.y );

			}

			out.sunk = Math.max( out.sunk, Math.min( deep, out.deep || 0 ) ); out.deep = deep;

		}

		if ( car.where.s >= FAR && car.where.s % FAR > 60 && car.where.s % FAR < 100 ) out.taken.add( Math.round( car.where.s / FAR ) - 1 );
		if ( Math.abs( car.where.side ) > car.where.half + slack( track, car, 0.3 ) && car.where.road && ! car.where.square ) out.outside ++;
		const now = track.progress( car.where.s );
		let d = now - last;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		progress += d; last = now;
		if ( progress > 0 ) { out.time += STEP; style.step( car, progress, STEP ); }
		if ( out.time > 3 && car.speed < 1.5 ) out.stuck ++;
		if ( car.event === 'fall' ) out.falls ++;
		out.top = Math.max( out.top, car.speed * 9 );
		if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position is not a number' );

	}

	return Object.assign( out, { arrived: progress >= goal, coins: car.coins, points: style.points } );

}

// One lap with bad steering, for the steering assist
function clumsy( track, vid, help ) {

	const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), assist = new Assist(), late = [], out = { time: 0, falls: 0, hurt: 0, felt: 0 };
	const goal = track.open ? track.finishS - track.startS : track.length;
	let done = 0, last = track.progress( car.where.s ), seed = 3, wrong = 0;
	while ( done < goal && out.time < 500 ) {

		const best = drive( car, { nitro: false } );
		late.push( Math.abs( best.x ) > 0.15 ? Math.sign( best.x ) : 0 );
		const seen = late.length > 18 ? late.shift() : 0;
		seed = seed * 16807 % 2147483647;
		if ( wrong > 0 ) wrong -= STEP; else if ( seed / 2147483647 < STEP * 0.15 ) wrong = 0.7;
		const input = { x: wrong > 0 ? - ( seen || 1 ) : seen, z: best.z, nitro: false };
		car.step( help ? assist.steer( car, input, STEP ) : input );
		if ( assist.nudged ) out.felt ++;
		let d = track.progress( car.where.s ) - last;
		last += d;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		done += d; out.time += STEP;
		if ( car.event === 'fall' ) out.falls ++;
		if ( car.touching.rail || car.touching.block || car.touching.rock ) out.hurt += STEP;

	}

	return Object.assign( out, { arrived: done >= goal } );

}

// Once sliding around the rock and once spinning on the spot
function donuts( track, arena, mid = ( arena.rock + arena.outer ) / 2, nitro = false ) {

	const car = new Car( track ), n = { rock: 0, spin: 0, over: 0, tight: 0, boost: 0 };
	const style = new Style( ( kind, d ) => { if ( kind === 'donut' ) { n[ d.rock ? 'rock' : 'spin' ] ++; n.boost = Math.max( n.boost, d.boost ); if ( d.rock ) n.tight = Math.max( n.tight, d.tight ); } if ( kind === 'donutEnd' && d.over ) n.over ++; } );
	const run = ( time, control ) => { for ( let t = 0; t < time; t += STEP ) { car.step( control( t ) ); style.step( car, 0, STEP ); } };

	car.placeAt( arena.s - mid );
	run( 25, () => {

		// Aim a little ahead on the circle, speed to match the radius
		const dx = car.x - arena.x, dz = car.z - arena.z, a = Math.atan2( dx, dz ) + 0.7;
		const e = wrap( Math.atan2( arena.x + Math.sin( a ) * mid - car.x, arena.z + Math.cos( a ) * mid - car.z ) - car.yaw );
		return { x: clamp( - e * 2.5 ), z: car.speed > Math.sqrt( 11 * mid ) ? 0 : 1 };

	} );

	style.reset();
	car.placeAt( arena.s - mid );
	car.nitro = 1;
	run( 12, () => ( { x: 1, z: 1, nitro } ) );
	return n;

}

// Drift angle: counts once up to 80 degrees, then doubles every 10 degrees; reversing does not count
function driftPoints( deg, throttle = 1 ) {

	const a = deg * Math.PI / 180, skid = Math.min( a, Math.PI - a ), style = new Style( () => {} );
	const car = { tuning: TUNING, track: { arenas: [], traps: [] }, where: { road: true, s: 0 }, touching: {}, grounded: true, speed: 15, nitro: 0, throttle, slip: a < Math.PI / 2 ? a : 0, sideways: a, skid };
	for ( let i = 0; i < 180; i ++ ) { if ( i === 120 ) car.skid = car.sideways = car.slip = 0; style.step( car, i, STEP ); }
	return style.points;

}

const plain = driftPoints( 60 );
check( plain > 0, 'Drifting earns no points' );
for ( const [ deg, factor ] of [ [ 80, 1 ], [ 90, 2 ], [ 100, 4 ], [ 110, 8 ], [ 120, 16 ] ] ) check( Math.abs( driftPoints( deg ) / plain - factor ) < 0.1, `Drift at ${ deg } degrees does not count ×${ factor }` );
check( driftPoints( 175 ) === 0 && driftPoints( 120, - 0.3 ) === 0, 'Reversing counts as a drift' );

for ( const [ id, def ] of courses ) {

	const track = buildTrack( def );
	console.log( `\n${ def.name }: ${ Math.round( track.length ) } m` );

	let gap = Infinity;
	const lanes = ! share.rest ? [] : track.decks ? track.samples.filter( ( p ) => ! p.sec ) : track.samples;   // decks may well float above the road
	for ( const a of lanes ) for ( const b of lanes ) {

		let d = Math.abs( track.progress( a.s ) - track.progress( b.s ) );
		if ( ! track.open ) d = Math.min( d, track.length - d );
		if ( d > Math.max( 45, a.h + b.h + 5 ) && Math.abs( a.y - b.y ) < 5.5 ) {

			// Around the squares below the decks a circle as wide as the road would be too much, there it is from edge to edge
			const edge = ( p, e ) => [ p.x - Math.cos( p.yaw ) * p.h * e, p.z + Math.sin( p.yaw ) * p.h * e ];
			const apart = ( e, f ) => { const [ x, z ] = edge( a, e ), [ u, v ] = edge( b, f ); return Math.hypot( x - u, z - v ); };
			gap = Math.min( gap, track.decks ? Math.min( apart( 1, 1 ), apart( 1, - 1 ), apart( - 1, 1 ), apart( - 1, - 1 ) ) : Math.hypot( a.x - b.x, a.z - b.z ) - a.h - b.h );

		}

	}

	check( gap > 3, `Lanes are only ${ gap.toFixed( 1 ) } m apart` );

	// Bridges: place the car correctly on both levels at the crossing, with enough room for camera and bus
	if ( share.rest ) for ( const { s0, s1 } of track.bridges ) {

		// Every road that passes below, there may be two
		const car = new Car( track ), deck = track.samples.filter( ( p ) => p.s > s0 && p.s < s1 ), far = track.samples.filter( ( p ) => p.s < s0 - 40 || p.s > s1 + 40 ), pairs = [];
		for ( const low of far ) {

			const top = deck.reduce( ( a, b ) => Math.hypot( a.x - low.x, a.z - low.z ) < Math.hypot( b.x - low.x, b.z - low.z ) ? a : b );
			if ( Math.hypot( low.x - top.x, low.z - top.z ) < 0.8 && ! pairs.some( ( q ) => Math.abs( q[ 1 ].s - low.s ) < 9 ) ) pairs.push( [ top, low ] );

		}

		check( pairs.length, `Bridge on ${ id }: nothing passes below` );
		for ( const [ top, low ] of pairs ) check( top.y - low.y > 6.5 && top.s - s0 > low.h + 2 && s1 - top.s > low.h + 2, `Bridge on ${ id }: no clear passage at ${ Math.round( low.s ) } m` );
		for ( const p of pairs.flat() ) {

			car.placeAt( p.s );
			for ( let i = 0; i < 60; i ++ ) car.step( { x: 0, z: 0 } );
			check( Math.abs( car.y - 0.5 - p.y ) < 0.1 && Math.abs( car.where.s - p.s ) < 1, `Bridge on ${ id }: car lands on the wrong level` );

		}

	}

	if ( track.arenas.length ) for ( const [ vid, v ] of share.laps ) {

		// Nobody turns on the spot
		{

			const car = new Car( track, setupValues( v.set, 'original' ), v.hull );
			car.placeAt( track.startS );
			for ( let i = 0; i < 60; i ++ ) car.step( { x: 0, z: 0 } );
			const { yaw } = car;
			for ( let i = 0; i < 180; i ++ ) car.step( { x: 1, z: 0 } );
			check( Math.abs( car.yaw - yaw ) < 0.02, `${ vid }: turns on the spot by ${ ( Math.abs( car.yaw - yaw ) * 180 / Math.PI ).toFixed() } degrees` );

		}

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = track.arenas.map( ( a ) => donuts( track, a ) );
		console.log( `  ${ v.name.padEnd( 17 ) }Donuts: ${ r.map( ( n ) => `${ n.rock } rock, ${ n.spin } spin` ).join( ' | ' ) }` );
		const hot = donuts( track, track.arenas.at( - 1 ), undefined, true ), cold = r.at( - 1 ).boost;
		if ( TUNING.nitroTime ) check( hot.spin + hot.rock && hot.boost > 1.5 && hot.boost <= STYLE.donutNitro, `${ vid }: nitro donut earns no extra on ${ id }` );
		else check( hot.boost === 1, `${ vid }: nitro bonus without nitro on board on ${ id }` );
		check( cold === 1, `${ vid }: donut without nitro gets a nitro bonus on ${ id }` );
		console.log( `                 Nitro: ${ hot.spin } spins, up to ×${ hot.boost.toFixed( 1 ) }` );
		const narrow = track.arenas.map( ( a ) => donuts( track, a, a.rock + ( a.outer - a.rock ) * 0.2 ) );
		narrow.forEach( ( n, i ) => check( n.tight > r[ i ].tight && n.tight <= STYLE.donutTight, `${ vid }: tight donut earns no extra on ${ id } at area ${ i + 1 }` ) );
		r.forEach( ( n, i ) => check( n.rock + n.spin > 0, `${ vid } manages no donut on ${ id } at area ${ i + 1 }` ) );

	}

	// With forks: all the short ways once, all the long ways once
	const slow = {}, bus = [], pace = {}, ways = track.branches.length ? [ true, false ].map( ( short ) => track.branches.map( ( B ) => !! B.def.short === short ) ) : [ [] ];
	for ( const [ vid, v ] of share.laps ) for ( const nitro of [ false, true ] ) for ( const route of ways ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = lapTime( track, 10, nitro, vid, route );
		console.log( `  ${ v.name.padEnd( 17 ) }${ nitro ? 'Nitro' : '     ' }  ${ r.time.toFixed( 1 ).padStart( 6 ) } s  max ${ Math.round( r.top ) } km/h  ${ r.points } points${ route.length ? `  ${ r.coins } coins, ${ track.branches.filter( ( B ) => route[ B.n ] ).map( ( B ) => B.name ).join( ' + ' ) }` : '' }` );
		check( track.branches.every( ( B ) => r.taken.has( B.n ) === !! route[ B.n ] ), `${ vid } takes the wrong road on ${ id }: ${ [ ...r.taken ] } instead of ${ route }` );
		check( ! track.branches.length || def.airfield || ! r.outside, `${ vid } breaks through the rail on ${ id }` );
		if ( id === 'gymkhana' ) check( route[ 0 ] ? r.coins > 14 : ! r.coins, `${ vid }: ${ r.coins } coins on ${ id }, the secret does not work` );
		else if ( def.forest && ! route[ 2 ] ) check( r.coins > 25, `${ vid } finds only ${ r.coins } coins on ${ id }` );
		( pace[ vid ] ??= [] ).push( r.time );
		check( r.arrived, `${ vid } does not arrive on ${ id }` );
		check( r.stuck < 120, `${ vid } gets stuck on ${ id }` );
		check( r.sunk < 0.05, `${ vid } sinks ${ Math.round( r.sunk * 100 ) } cm into the road on ${ id }` );
		check( r.falls === 0, `${ vid } falls off on ${ id }` );
		if ( v.trailer ) check( r.fold > ( track.bowl ? 0.1 : 0.3 ) && r.fold < 1.56 && r.tail < 0.3 && r.dip < 0.2, `${ vid }: trailer goes astray on ${ id }: ${ r.fold.toFixed( 2 ) } rad, ${ r.tail.toFixed( 2 ) } m beyond the edge, ${ r.dip.toFixed( 2 ) } m deep` );
		if ( v.trailer ) ( slow[ vid ] ??= [] ).push( r.time ); else if ( vid === 'zitrusbus' ) bus.push( r.time );

	}

	if ( pace.ape ) check( pace.ape.every( ( t, i ) => t > pace.buggy[ i ] * 1.1 ), `ape on ${ id }: hardly slower than the buggy, ${ pace.ape.map( ( t ) => t.toFixed( 1 ) ) } s` );
	for ( const vid in slow ) check( slow[ vid ].every( ( t, i ) => t > bus[ i ] && t < bus[ i ] * 1.18 ), `${ vid } on ${ id }: ${ slow[ vid ].map( ( t ) => t.toFixed( 1 ) ) } s, bus ${ bus.map( ( t ) => t.toFixed( 1 ) ) } s` );
	if ( ! share.rest ) continue;
	notesTest( id, track, check );
	if ( ! track.def.stunt ) replayTest( id, check );
	Object.assign( TUNING, setupValues( Object.values( VEHICLES ).at( - 1 ).set, 'original' ) );   // as after the laps, also when another part drives them

	// Somebody who sees every bend late, only knows full lock and now and then turns the wrong way: with the steering assist they arrive nearly unharmed
	if ( ! track.stunt ) for ( const vid of [ 'buggy', 'cabrio' ] ) {

		const [ alone, helped ] = [ false, true ].map( ( on ) => clumsy( track, vid, on ) );
		console.log( `  Clumsy in the ${ VEHICLES[ vid ].name }: ${ [ alone, helped ].map( ( r ) => `${ r.time.toFixed( 0 ) } s, ${ r.falls } falls, ${ r.hurt.toFixed( 1 ) } s along the rail` ).join( ', with steering assist ' ) }` );
		check( helped.arrived && helped.falls < 2 && helped.hurt < 6 && helped.time < alone.time * 0.8 && ! alone.felt && helped.felt > helped.time / 6 && helped.felt < helped.time * 1.5, `${ vid } on ${ id }: the steering assist does not help: ${ helped.time.toFixed( 0 ) } s, ${ helped.falls } falls, ${ helped.hurt.toFixed( 1 ) } s along the rail, felt ${ helped.felt } times` );

	}

	// Pushed off its heading the car has to come back without swinging, the quicker, the more help it gets
	if ( id === 'zuckerschleife' ) for ( const vid of [ 'buggy', 'muscle' ] ) {

		const half = [ 0.25, 0.5, 1 ].map( ( share ) => {

			const run = ( push ) => {

				const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), assist = new Assist( share ), yaws = [];
				car.placeAt( track.startS );
				for ( let i = 0; i < 160; i ++ ) { if ( i === 70 ) car.yaw += push; car.step( assist.steer( car, { x: 0, z: 1 }, STEP ) ); if ( i >= 70 ) yaws.push( car.yaw ); }
				return yaws;

			};
			const calm = run( 0 ), off = run( 0.2 ).map( ( y, i ) => Math.atan2( Math.sin( y - calm[ i ] ), Math.cos( y - calm[ i ] ) ) ), least = Math.min( ...off );
			check( least > - 0.1, `${ vid }: the steering assist overshoots by ${ ( - least * 57.3 ).toFixed( 1 ) } degrees at ${ share * 100 } %` );
			return off.findIndex( ( d ) => d < 0.1 ) * STEP;

		} );
		check( half[ 2 ] > 0 && half[ 2 ] < half[ 1 ] && half[ 1 ] < half[ 0 ], `${ vid }: more steering assist is not quicker: ${ half.map( ( t ) => t.toFixed( 2 ) ).join( ', ' ) } s` );

	}

	// Somebody who never lifts: throttle and brake assist never add throttle, and together they keep the car off the rails
	if ( ! track.stunt ) {

		const flat = ( gas, brake ) => {

			const car = new Car( track, setupValues( VEHICLES.cabrio.set, 'original' ), VEHICLES.cabrio.hull ), assist = new Assist( 1, gas, brake ), goal = track.open ? track.finishS - track.startS : track.length, out = { time: 0, hurt: 0, braked: 0, wrong: 0, off: 0, snuffed: 0 };
			let done = 0, last = track.progress( car.where.s );
			while ( done < goal && out.time < 500 ) {

				const z = out.time % 7 < 6 ? 1 : 0.5, got = assist.help( car, { x: 0, z, nitro: true }, STEP );
				if ( got.z > z || assist.braked > 0 !== got.z < 0 || ( assist.eased && got.z >= z ) ) out.wrong ++;   // the rumble has to match
				if ( assist.snuffed ) out.snuffed ++;
				if ( got.z < 0 ) out.braked += STEP;
				if ( ! got.nitro ) out.off ++;
				car.step( got );
				if ( car.touching.rail || car.touching.block ) out.hurt += STEP;
				let d = track.progress( car.where.s ) - last;
				last += d;
				if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
				done += d; out.time += STEP;

			}

			return Object.assign( out, { arrived: done >= goal } );

		};
		const [ none, some, all ] = [ [ 0, 0 ], [ 0.7, 0 ], [ 1, 1 ] ].map( ( a ) => flat( ...a ) );
		console.log( `  Always flat out: ${ [ none, some, all ].map( ( r ) => `${ r.time.toFixed( 0 ) } s, ${ r.hurt.toFixed( 1 ) } s along the rail, ${ r.braked.toFixed( 1 ) } s braked, nitro off ${ r.snuffed } times` ).join( ' | ' ) }` );
		check( all.arrived && ! all.wrong && ! some.wrong && ! some.braked && ! some.off && ! some.snuffed && ( all.snuffed > 0 || track.bowl ) && all.snuffed < all.time && all.braked < all.time * 0.06 && all.hurt <= Math.max( 4, none.hurt ), `${ id }: throttle and brake assist: ${ JSON.stringify( [ none, some, all ] ) }` );

	}

	// Without any share the player steers alone
	if ( ! track.stunt ) { const car = new Car( track ), off = new Assist( 0 ); check( [ - 1, 0, 0.4 ].every( ( x ) => off.steer( car, { x, z: 1 }, STEP ).x === x ), `${ id }: the steering assist steers although it is off` ); }

}

// Close to the outer edge at the end of a side road, where the rail of the main road starts further in: no jolt, no way out
if ( tracks.some( ( [ id ] ) => id === 'gruenehoelle' ) ) for ( const at of [ 4, 4.4, 4.8 ] ) for ( const speed of [ 15, 22, 30 ] ) {

	const track = buildTrack( TRACKS.gruenehoelle ), B = track.branches[ 0 ], car = new Car( track, setupValues( VEHICLES.raid.set, 'original' ), VEHICLES.raid.hull );
	car.placeAt( B.base + B.len - 5, at );
	const course = track.at( B.base + B.len - 5 ).yaw;
	car.yaw += wrap( course - car.yaw );
	car.nudge( 0, 0, Math.sin( course ) * speed - Math.cos( course ) * 4, Math.cos( course ) * speed + Math.sin( course ) * 4 );   // drifting outwards
	let over = - 9, jolt = 0;
	for ( let t = 0; t < 2; t += STEP ) {

		const before = car.speed;
		car.step( { x: clamp( wrap( car.yaw - car.where.yaw ) * 4 ), z: 0.6, nitro: false } );
		over = Math.max( over, Math.abs( car.where.side ) - car.where.half ); jolt = Math.max( jolt, before - car.speed );

	}
	check( over < 2 && Math.abs( car.where.side ) < car.where.half && jolt < speed * 0.4, `Junction, ${ at } m from the middle, ${ speed } m/s: ${ over.toFixed( 2 ) } m too far out, jolt ${ jolt.toFixed( 1 ) } m/s` );

}

// Nose and tail: whoever drives into the rail, head on or at an angle, forwards or backwards, does not stick in it
for ( const [ id, def ] of tracks.filter( ( [ , t ] ) => ! t.airfield ) ) {

	const track = buildTrack( def ), far = track.open ? track.finishS : track.length, spots = [ 0.13, 0.29, 0.47, 0.66, 0.84 ].map( ( u ) => u * far ).filter( ( s ) => [ - 1, 1 ].every( ( side ) => track.hasWall( track.at( s ), side ) ) && ! track.arenas.some( ( A ) => Math.hypot( track.at( s ).x - A.x, track.at( s ).z - A.z ) < A.outer + 20 ) );
	let deep = 0, hits = 0, who = '';
	for ( const vid of [ 'van', 'formel', 'ape', 'sattelzug' ] ) for ( const s of spots ) for ( const side of [ - 1, 1 ] ) for ( const [ lean, z ] of [ [ 0.5, 1 ], [ 1.5, 1 ], [ 1.2, - 1 ] ] ) {

		const { hull, set } = VEHICLES[ vid ], car = new Car( track, setupValues( set, 'original' ), hull ), long = hull.reach + hull.radius;
		car.placeAt( s ); car.yaw += side * lean;
		for ( let t = 0; t < 2.5; t += STEP ) {

			car.step( { x: 0, z } );
			const g = car.where;
			if ( car.touching.rail ) hits ++;
			if ( ! car.falling && track.hasWall( g, Math.sign( g.side ) ) && ! track.noses.some( ( n ) => Math.hypot( n.x - car.x, n.z - car.z ) < 8 ) ) { const d = Math.abs( g.side ) + long * Math.abs( Math.sin( car.yaw - g.roadYaw ) ) - g.half; if ( d > deep ) { deep = d; who = `${ vid } at ${ g.s.toFixed() } m`; } }

		}

	}

	check( deep < 0.15, `${ id }: nose or tail ${ deep.toFixed( 2 ) } m deep in the rail, ${ who }` );
	check( hits || ! spots.length, `${ id }: nobody hits the rail` );

}

// Askew waves: the slope a car feels fits the shape of the road, left and right differ, and everybody gets through the oasis
for ( const [ id, t ] of tracks ) if ( t.waves ) {

	const track = buildTrack( t ), e = 0.01;
	let off = 0, lean = 0;
	for ( let s = 0; s < track.length; s += 1.7 ) {

		if ( track.turnAt( s ) || track.water.some( ( w ) => s > w.s0 - 3 && s < w.s1 + 3 ) ) continue;
		const p = track.at( s ), hint = track.indexAt( s ), y = ( x, z ) => track.ground( x, z, hint ).y;
		for ( const d of [ - 4, 0, 3 ] ) {

			const [ x, z ] = offset( p, d ), g = track.ground( x, z, hint );
			if ( track.knobs.at( x + e, z + e, s ) || track.knobs.at( x - e, z - e, s ) ) continue;   // those are for the wheels, see knobs.mjs
			off = Math.max( off, Math.hypot( ( y( x + e, z ) - y( x - e, z ) ) / e / 2 - Math.sin( g.yaw ) * g.slope, ( y( x, z + e ) - y( x, z - e ) ) / e / 2 - Math.cos( g.yaw ) * g.slope ) );

		}

		lean = Math.max( lean, Math.abs( track.ground( ...offset( p, 4 ), hint ).y - track.ground( ...offset( p, - 4 ), hint ).y ) );

	}

	check( off < 0.02, `${ id }: slope and shape of the waves differ by ${ off.toFixed( 3 ) }` );
	check( lean > 0.8, `${ id }: the waves are hardly askew, ${ lean.toFixed( 2 ) } m` );
	check( track.drifts.length && track.drifts.every( ( d ) => track.looseAt( ( d.s0 + d.s1 ) / 2 ) > track.looseAt( d.s0 - 1 ) ), `${ id }: deep sand is not deep` );
	const [ w ] = track.water, car = new Car( track, setupValues( VEHICLES.kaefer.set, 'original' ), VEHICLES.kaefer.hull );
	car.placeAt( w.s0 - 90, 0 );
	let wet = 0, slow = 99;
	for ( let i = 0; i < 900 && car.where.s < w.s1 + 5; i ++ ) { car.step( drive( car, { nitro: false } ) ); if ( car.wade ) { wet ++; slow = Math.min( slow, car.speed * 9 ); } }
	console.log( `  Oasis: ${ ( wet * STEP ).toFixed( 1 ) } s in the water, never below ${ slow | 0 } km/h` );
	knobTest( id, track, check );
	// The user's wish: more than three minutes, however well the Baja is driven
	const own = TRAINED[ id ].kaefer, best = new Car( track, setupValues( VEHICLES.kaefer.set, 'original' ), VEHICLES.kaefer.hull ), style = new Style( () => {} ), loot = new Loot( track );
	let time = 0, done = - 6;
	best.placeAt( track.startS - 6, 0 );
	while ( done < track.length && time < 300 ) {

		const from = best.where.s;
		best.step( drive( best, nerves( own ) ) );
		loot.tick( STEP ); loot.collect( best, style ); if ( craves( best ) ) usePower( best, style );
		done += ( best.where.s - from + track.length * 1.5 ) % track.length - track.length / 2;
		if ( done > 0 ) { time += STEP; style.step( best, done, STEP ); }

	}

	console.log( `  Banana Baja, driven as well as the computer can: ${ time.toFixed( 1 ) } s` );
	check( time > 180 && time < 240, `${ id }: the Banana Baja takes ${ time.toFixed( 1 ) } s` );
	check( wet > 40 && slow > 80 && car.where.s > w.s1, `${ id }: the oasis is no fun, ${ wet } steps in the water, ${ slow | 0 } km/h` );

}

// Open desert: rails only as high as they look, solid from outside, and every ramp brings everybody back
if ( tracks.some( ( [ id ] ) => id === 'karamellduenen' ) ) {

	const track = buildTrack( TRACKS.karamellduenen ), { wild } = track;
	const make = ( vid ) => Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), { free: true } );
	const strand = ( car, x, z, yaw, left ) => { car.put( { x, y: - 0.3, z, yaw, s: left }, 0 ); car.astray = true; car.left = left; car.where = track.ground( x, z, 0, 2 ); };
	const aim = ( car, x, z ) => clamp( - wrap( Math.atan2( x - car.x, z - car.z ) - car.yaw ) * 2 );

	wild.ramps.forEach( ( k, i ) => {

		const sin = Math.sin( k.yaw ), cos = Math.cos( k.yaw ), fails = [];
		for ( const vid of Object.keys( VEHICLES ) ) {

			const back = [ false, true ].some( ( nitro ) => [ 8, 15, 28 ].some( ( run ) => {

				const car = make( vid );
				strand( car, k.x - sin * run, k.z - cos * run, k.yaw, ( k.s - 40 + track.length ) % track.length );
				for ( let t = 0; t < 9; t += STEP ) { car.step( { x: aim( car, k.x + sin * 40, k.z + cos * 40 ), z: 1, nitro } ); if ( ! car.astray && car.grounded ) return ! car.cut; }
				return false;

			} ) );
			if ( ! back ) fails.push( vid );

		}

		check( ! fails.length, `Desert: ramp ${ i } does not bring back ${ fails }` );

	} );

	// Against the rail from outside, then hops of all heights from inside
	let rammed = 0, through = 0;
	for ( let s = 5; s < track.length; s += 23 ) for ( const side of [ - 1, 1 ] ) for ( const speed of [ 10, 30, 45 ] ) {

		const p = track.at( s ), [ x, z ] = offset( p, side * ( track.halfAt( s ) + 5 ) ), g = wild.ground( x, z ), yaw = p.yaw + side * 1.1;
		if ( wild.closed( p ) || Math.abs( g.side ) < g.half + 1.2 || Math.hypot( x - wild.block.x, z - wild.block.z ) < wild.block.r + 1 || wild.ramps.some( ( k ) => Math.hypot( k.x - x, k.z - z ) < 18 ) ) continue;
		const car = make( 'buggy' ); rammed ++;
		strand( car, x, z, yaw, s ); car.nudge( 0, 0, Math.sin( yaw ) * speed, Math.cos( yaw ) * speed );
		for ( let t = 0; t < 2 && car.astray; t += STEP ) car.step( { x: 0, z: 1 } );
		if ( ! car.astray ) through ++;

	}

	check( rammed > 100 && ! through, `Desert: ${ through } of ${ rammed } cars break through the rail from outside` );
	const hop = ( up, free ) => { const car = make( 'buggy' ); car.free = free; car.placeAt( 800 ); const { yaw } = car; car.nudge( 0, 0, Math.sin( yaw ) * 20 - Math.cos( yaw ) * 9, Math.cos( yaw ) * 20 + Math.sin( yaw ) * 9 ); car.hurl( 0, up, 0, 1 ); let out = false; for ( let t = 0; t < 1.5; t += STEP ) { car.step( { x: 0, z: 0 } ); out ||= car.astray; } return out; };
	check( ! hop( 0, true ) && ! hop( 3, true ) && hop( 7, true ) && ! hop( 7, false ), 'Desert: the rail is not as high as it looks' );

	// Fast over the bump right before the last corner: over the rail and out into the desert. Slower ones stay
	const leap = ( kmh ) => Object.keys( VEHICLES ).filter( ( vid ) => {

		const car = make( vid );
		car.placeAt( 1155 ); const { yaw } = car; car.nudge( 0, 0, Math.sin( yaw ) * kmh / 9, Math.cos( yaw ) * kmh / 9 ); car.throttle = kmh / 92.3;
		for ( let t = 0; t < 4; t += STEP ) { car.step( { x: clamp( - wrap( yaw - car.yaw ) * 2 ), z: 1, nitro: kmh > 220 } ); if ( car.astray && car.grounded ) return true; }
		return false;

	} );
	const fast = leap( 260 ), slow = leap( 160 );
	console.log( `\nCaramel Dunes: ${ rammed } cars against the rail from outside, over the last bump into the desert: ${ fast.length } at 260 km/h, ${ slow.length } at 160` );
	check( fast.length > 12 && ! slow.length, `Desert, last bump: ${ fast } fly over the rail at 260, ${ slow } at 160` );

	// A shortcut across the sand is sent back to where it left the road, and nobody is lost for good
	const cheat = make( 'buggy' ), k = wild.ramps.find( ( r ) => r.s > 700 && r.s < 800 );
	cheat.placeAt( 100 ); strand( cheat, k.x - Math.sin( k.yaw ) * 15, k.z - Math.cos( k.yaw ) * 15, k.yaw, 500 ); cheat.safeS = 480;
	let cut = false;
	for ( let t = 0; t < 6 && ! cut; t += STEP ) { cheat.step( { x: 0, z: 1 } ); cut = cheat.cut; }
	check( cut && cheat.event === 'respawn' && Math.abs( cheat.where.s - 480 ) < 1, 'Desert: a shortcut counts' );
	const lost = make( 'buggy' );
	strand( lost, - 165 - 230, - 40, - Math.PI / 2, 720 );
	let home = false;
	for ( let t = 0; t < 20 && ! home; t += STEP ) { lost.step( { x: 0, z: 1 } ); home = lost.event === 'respawn'; }
	check( home && ! lost.astray, 'Desert: no way back from far out' );

}

// Forks: a tight pack of four into every fork and every junction, nobody may end up behind the cushion
for ( const [ id, def ] of tracks ) {

	if ( def.stunt ) continue;   // single player only
	const track = buildTrack( def );
	let outside = 0, packs = 0;
	for ( const B of track.branches ) for ( const end of [ 0, 1 ] ) for ( let n = 0; n < 12; n ++ ) {

		const race = new Race( track, [ 'muscle', 'buggy', 'gruppeb', 'raid' ].map( ( vehicle ) => ( { vehicle, human: false } ) ), () => {}, n % LEVELS.length );
		race.wait = 0; packs ++;
		race.racers.forEach( ( { car }, i ) => car.placeAt( ( end ? i % 2 ? B.base + B.len : B.b : B.a + B.mouth[ 0 ] ) - B.mouth[ end ] - 45 - i * 2.5, i % 2 ? 1.5 : - 1.5 ) );
		while ( race.time < 12 ) { race.step(); for ( const { car } of race.racers ) if ( Math.abs( car.where.side ) > car.where.half + slack( track, car, 0.2 ) && ! car.where.square ) outside ++; }

	}

	if ( packs ) console.log( `\n${ def.name }: ${ packs } packs through the forks` );
	check( ! outside, `${ id }: car behind the crash cushion or the rail` );

}

// Hearing the others: right is right whichever way you look, closer is louder, approaching is higher
for ( const yaw of [ 0, 1, 2.5, - 2 ] ) {

	const still = { x: 5, z: - 3, vx: 0, vz: 0, yaw }, at = ( right, ahead, v = 0 ) => {

		const f = [ Math.sin( yaw ), Math.cos( yaw ) ], r = [ - f[ 1 ], f[ 0 ] ];   // like offset in track.js
		return hear( still, { x: 5 + r[ 0 ] * right + f[ 0 ] * ahead, z: - 3 + r[ 1 ] * right + f[ 1 ] * ahead, vx: f[ 0 ] * v, vz: f[ 1 ] * v } );

	};
	check( at( 8, 0 ).pan > 0.8 && at( - 8, 0 ).pan < - 0.8 && Math.abs( at( 0, 8 ).pan ) < 0.01, 'Stereo: wrong side' );
	// 5.1: every direction from the right speakers, always with the same power, never from the subwoofer
	const six = ( right, ahead ) => { const h = at( right, ahead ); return spread( h.right, h.ahead, h.near ); }, only = ( g, ...on ) => g.every( ( v, ch ) => on.includes( ch ) ? v > 0.3 : v < 0.01 );
	check( only( six( 0, 8 ), 2 ) && only( six( 8, 0 ), 1, 5 ) && only( six( - 8, 0 ), 0, 4 ) && only( six( 0, - 8 ), 4, 5 ) && six( 5, - 7 )[ 5 ] > six( 5, - 7 )[ 4 ] && six( - 5, - 7 )[ 4 ] > six( - 5, - 7 )[ 5 ], 'Surround: wrong speaker' );
	check( [ [ 0, 0.1 ], [ 1, 2 ], [ - 3, - 1 ], [ 9, - 9 ] ].every( ( p ) => Math.abs( six( ...p ).reduce( ( a, v ) => a + v * v, 0 ) - 1 ) < 1e-6 ), 'Surround: loudness depends on the direction' );
	check( at( 0, 5 ).gain > at( 0, 20 ).gain * 1.5 && at( 0, 150 ).gain === 0, 'Rivals: loudness does not follow the distance' );
	check( at( 0, 20, - 20 ).pitch > 1.05 && at( 0, 20, 20 ).pitch < 0.95 && at( 0, - 9 ).tone < at( 0, 9 ).tone, 'Rivals: pitch or tone is wrong' );

}

// Levels: each one is clearly faster than the one before, on every track. With points and loot, as in a race
console.log( '\nLevels of the computer drivers, buggy, muscle, gruppeb, formel and grandprix together' );
for ( const [ id, def ] of tracks ) if ( ! def.stunt ) {

	const track = buildTrack( def ), goal = track.open ? track.finishS : track.length + track.startS;
	const times = LEVELS.map( ( level ) => [ 'buggy', 'muscle', 'gruppeb', 'formel', 'grandprix' ].reduce( ( sum, vid ) => {

		const car = Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), { route: track.branches.map( () => false ) } );
		const style = new Style( () => {} ), loot = new Loot( track ), how = manner( track, vid, level );
		let s = track.startS - 6, time = 0;
		while ( s < goal && time < 300 ) {

			const from = track.progress( car.where.s );
			car.step( drive( car, how ) );
			let d = track.progress( car.where.s ) - from;
			if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
			s += d; time += STEP;
			loot.tick( STEP ); loot.collect( car, style );
			if ( craves( car ) ) usePower( car, style );
			if ( s > track.startS ) style.step( car, s - track.startS, STEP );
			check( ! level.trained || ! car.event, `${ id }: ${ vid } falls off on level ${ level.name }, run tools/train.mjs again` );

		}

		check( s >= goal, `${ id }: ${ vid } does not finish on level ${ level.name }` );
		return sum + time;

	}, 0 ) );
	console.log( `  ${ def.name.padEnd( 17 ) }${ times.map( ( t, i ) => `${ LEVELS[ i ].name } ${ t.toFixed( 1 ) }` ).join( ', ' ) }` );
	check( times.every( ( t, i ) => ! i || t < times[ i - 1 ] ), `${ id }: a harder level is not faster` );
	check( times.at( - 1 ) < times[ 0 ] * 0.9, `${ id }: the hardest level is hardly faster than the easiest` );

}

// Race: four computer drivers, every vehicle takes part, on the easiest, a middle and the hardest level
console.log( '\nRaces' );
const attacks = {}, levels = [ 0, 2, 5, 6 ].filter( ( l, i ) => share.has( 'races', i, 4 ) );
for ( const [ , def ] of courses ) if ( def.oval && levels.length ) cupTest( buildTrack( def ), check, levels );
for ( const [ id, def ] of courses.filter( ( [ , t ] ) => ! t.stunt ) ) for ( const level of levels ) for ( const field of [ [ 'buggy', 'muscle', 'minze', 'eiswagen' ], [ 'zitrusbus', 'formel', 'kobra', 'grandprix' ], [ 'raid', 'gruppeb', 'buggy', 'muscle' ], [ 'sattelzug', 'gliederzug', 'gliederzug', 'buggy' ], [ 'pfefferpony', 'rauchlaster', 'nachtschicht', 'formel' ], [ 'ape', 'streife', 'duese', 'elfer' ], [ 'stromer', 'kirsche', 'ram', 'cabrio' ], [ 'pappe', 'marmelade', 'familie', 'kaefer' ] ] ) {

	const track = buildTrack( def );
	let bumps = 0, falls = 0, fights = { ram: 0, off: 0, rail: 0, fall: 0, oil: 0, missile: 0 }, resets = 0, outside = '', seen = [];
	const race = new Race( track, field.map( ( vehicle ) => ( { vehicle, human: false } ) ), ( kind, r, d ) => {

		if ( kind === 'bump' ) bumps += 0.5;
		if ( kind === 'fight' ) fights[ d.kind ] ++;
		if ( kind === 'count' ) seen.push( d );
		if ( kind === 'go' ) seen.push( 0 );

	}, level );
	while ( race.finished < 4 && race.time < ( field.includes( 'ape' ) ? 900 : 420 ) ) {

		race.step();
		for ( const { car } of race.racers ) {

			if ( car.event === 'fall' ) falls ++;
			if ( car.event === 'respawn' ) resets ++;
			attacks[ level ] = ( attacks[ level ] || 0 ) + race.racers.filter( ( r ) => r.ram ).length;
			// Through the rail means far out or out for a while. A few centimetres for a moment are fine, as when
			// changing roads at a junction
			// With decks a car may fly over the rail, then it has fallen off and is put back
			const beyond = Math.abs( car.where.side ) - car.where.half;
			car.flew = !! track.decks && beyond > 0 && ( car.flew || track.clears( car.y - 0.5, car.where ) );
			const over = track.open || car.flew ? 0 : beyond;
			car.out = over > slack( track, car, 0.2 ) ? ( car.out || 0 ) + 1 : 0;
			if ( over > 0.6 || car.out > 10 ) outside ||= `${ over.toFixed( 2 ) } m at ${ car.where.s.toFixed( 0 ) }, ${ race.time.toFixed( 1 ) } s`;
			if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position is not a number' );

		}

	}

	const order = race.order();
	console.log( `  ${ def.name.padEnd( 17 ) }${ LEVELS[ level ].name.padEnd( 13 ) }${ order.map( ( r ) => `${ r.place }. ${ r.vehicle } ${ r.time.toFixed( 1 ) }` ).join( ', ' ) } | ${ Math.round( bumps ) } bumps, ${ falls } falls, ${ resets } resets | ${ Object.entries( fights ).map( ( e ) => e.join( ' ' ) ).join( ', ' ) }` );
	check( race.finished === 4, `Race on ${ id }: only ${ race.finished } of 4 finished` );
	check( order.every( ( r, i ) => r.place === i + 1 && ( ! i || r.time >= order[ i - 1 ].time ) ), `Race on ${ id }: placing is wrong` );
	check( seen.join() === '3,2,1,0', `Wrong countdown: ${ seen }` );
	if ( id === 'knallbonbon' ) check( fights.oil + fights.missile > 0, `Race on ${ id }: no weapons used, ${ JSON.stringify( fights ) }` );
	check( ! outside, `Race on ${ id }: car pushed through the guard rail, ${ outside }` );

}

check( courses.every( ( [ , t ] ) => t.stunt ) || levels.every( ( l ) => ! l === ! attacks[ l ] ), `Computer drivers: wrong temper, ${ JSON.stringify( attacks ) }` );

if ( ! share.rest ) { console.log( failed ? `\n${ failed } errors` : '\nAll good' ); process.exit( failed ? 1 : 0 ); }

// Slalom: gates count once, on their line and between their poles; a miss starts the row afresh
for ( const [ id, def ] of tracks ) if ( def.gates ) {

	const track = buildTrack( def ), G = track.gates, seen = [], style = new Style( ( kind, d ) => { if ( kind === 'gate' ) seen.push( d ); } ), car = new Car( track ), miss = Math.min( 6, G.length - 2 );
	G.forEach( ( g, i ) => {

		check( Math.abs( g.side ) + g.half < track.halfAt( g.s ) - 0.5, `${ id }: gate ${ i } stands beyond the edge` );
		check( ! track.features.some( ( f ) => g.s > f.s0 - 2 && g.s < f.s1 + 2 ), `${ id }: gate ${ i } stands on a ramp or hump` );
		check( ! i || g.s - G[ i - 1 ].s > ( track.open ? 30 : 12 ), `${ id }: gate ${ i } is too close to the one before` );

	} );
	const pass = ( g, side ) => { for ( const d of [ - 0.4, 0.2, - 0.3, 0.3 ] ) { car.where = { ...car.where, s: g.s + d, side, road: true }; style.slalom( car ); } };
	G.forEach( ( g, i ) => pass( g, g.side + ( i === miss ? g.half + 0.2 : i % 2 ? g.half - 0.1 : 0 ) ) );
	// Against the clock every gate counts, in any order, and none can be missed
	if ( def.stunt ) { check( seen.length === G.length - 1 && seen.every( ( d ) => d.hit ), `${ id }: ${ seen.length } of ${ G.length - 1 } gates counted` ); pass( G[ miss ], G[ miss ].side ); check( seen.length === G.length, `${ id }: no second try at a gate` ); }
	else check( seen.length === G.length && style.gateHits === G.length - 1, `${ id }: ${ style.gateHits } of ${ seen.length } gates counted` );
	if ( ! def.stunt ) check( seen[ miss - 1 ].gain === STYLE.gatePoints * miss * ( miss > STYLE.gateCombo ? 2 : 1 ) && ! seen[ miss ].hit && ! seen[ miss ].gain && seen[ miss + 1 ].row === 1, `${ id }: gates earn the wrong points: ${ seen.slice( miss - 1, miss + 2 ).map( ( d ) => d.gain ) }` );
	style.newLap();
	check( ! style.gateLog.length && ! style.gateHits, `${ id }: gates are not cleared` );

	// Poles tilt when touched and come back up
	const view = new GateView( { add() {} }, track ), p = view.poles[ 3 ], bump = { x: p.x, y: p.g.y + 0.5, z: p.z, vx: 0, vz: 20, speed: 20 };
	view.update( STEP, [ bump ] ); let most = 0;
	for ( let i = 0; i < 240; i ++ ) { view.update( STEP, [] ); most = Math.max( most, p.bend ); }
	check( most > 0.4 && Math.abs( p.bend ) < 0.02 && ! view.poles[ 9 ].bend, `${ id }: gate pole bends by ${ most.toFixed( 2 ) }, rests at ${ p.bend.toFixed( 2 ) }` );

	for ( const vid in VEHICLES ) {   // the ones that slide a lot may miss some

		const run = slalomRun( track, vid );
		console.log( `  ${ vid.padEnd( 10 ) } ${ run.hits } of ${ G.length } gates, ${ run.points } points` );
		check( run.hits >= ( G.length * ( { muscle: 0.52, pfefferpony: 0.8, rauchlaster: 0.8, streife: 0.8, ram: 0.8 }[ vid ] ?? 1 ) ), `${ vid } hits only ${ run.hits } gates on ${ id }` );

	}

}

function slalomRun( track, vid ) {

	const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), style = new Style( () => {} );
	for ( let t = 0; t < 200 && car.where.s < ( track.finishS ?? track.gates.at( - 1 ).s + 5 ); t += STEP ) { car.step( drive( car, { nitro: false, courage: 5 } ) ); if ( car.where.s > track.startS ) style.step( car, car.where.s, STEP ); }
	return { hits: style.gateHits, points: style.points };

}

// Rain and snow: the same on every race track
for (const [id, t] of courses) skyTest(id, buildTrack(t), check, share);

// Rain: every vehicle makes it to the finish, slower than in the dry, and a medal stays within reach
for ( const [ id, t ] of tracks ) if ( t.rain || id === 'eisgipfel' ) {

	const track = buildTrack( t ), run = ( vid, wet, courage ) => {

		const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull );
		car.wet = wet;
		let time = 0, falls = 0, done = - 6, last = car.where.s;
		const goal = track.open ? track.finishS - track.startS : track.length;
		while ( done < goal && time < 300 ) {

			car.step( drive( car, { courage } ) );
			let d = car.where.s - last;
			if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
			done += d; last = car.where.s;
			if ( done > 0 ) time += STEP;
			if ( car.event === 'fall' ) falls ++;

		}

		return { time, falls };

	};
	for ( const vid in VEHICLES ) {

		const dry = run( vid, false, 12 ), wet = run( vid, true, 10 ), v = VEHICLES[ vid ], factor = wet.time / dry.time;
		console.log( `  ${ t.name } in the rain, ${ vid.padEnd( 10 ) } ${ wet.time.toFixed( 1 ) } s, dry ${ dry.time.toFixed( 1 ) } s` );
		check( wet.time < 300 && ! wet.falls, `${ vid } does not make it through the rain: ${ wet.time.toFixed( 1 ) } s, ${ wet.falls } falls` );
		check( factor > 1.02, `${ vid } is not slowed down by the rain` );
		check( v.wetPar > 1 && wet.time < t.medals[ 2 ] * v.par * ( t.rain === 'on' ? 1 : v.wetPar ), `${ vid } wins no medal in the rain` );

	}

	// Longer braking distance. Always the buggy: faster ones brake across a crest, partly in the air
	const stop = ( wet ) => { const c = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ); c.wet = wet; for ( let i = 0; i < 150; i ++ ) c.step( { x: 0, z: 1 } ); const s = c.where.s; while ( c.speed > 1 && ! c.event ) c.step( { x: 0, z: - 1 } ); return c.where.s - s; };
	check( stop( true ) > stop( false ) * 1.1, `Braking in the rain: ${ stop( true ).toFixed( 1 ) } m, dry ${ stop( false ).toFixed( 1 ) } m` );

}

// Badges: win them by driving, in the same order of calls as main.js
function badgeRun( id, vehicle, control, { over = {}, custom = false, at = null, time = 600, laps = 1, back = false, route = [] } = {} ) {

	const track = buildTrack( TRACKS[ id ] ), data = {}, store = { get: ( k ) => data[ k ] ?? null, set: ( k, v ) => { data[ k ] = v; } };
	const car = Object.assign( new Car( track, { ...setupValues( VEHICLES[ vehicle ].set, 'original' ), ...over }, VEHICLES[ vehicle ].hull ), { route } ), badges = new Badges( store ), loot = new Loot( track );
	const style = new Style( ( kind, d ) => badges.event( kind, d ) );
	badges.ctx = { vehicle, custom, track: id };
	const goal = track.open ? track.finishS - track.startS : track.length;
	let progress = at === null ? - 6 : 0, last, n = at === null ? 0 : 1;
	if ( at !== null ) car.placeAt( at );
	if ( back ) car.yaw += Math.PI;
	last = track.progress( car.where.s );
	for ( let t = 0; t < time && n <= laps; t += STEP ) {

		const input = control( car, t );
		car.step( input );
		loot.tick( STEP ); loot.collect( car, style ); usePower( car, style );
		if ( n ) { style.step( car, progress, STEP ); badges.step( car, input, style ); }
		const now = track.progress( car.where.s );
		let d = now - last;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		progress += d; last = now;
		if ( progress >= n * goal ) { if ( track.stunt ) ; else if ( n ) badges.lap( car ); else badges.start( car ); n ++; style.newLap(); badges.newLap(); car.empty(); }

	}

	check( Object.keys( new Badges( store ).got ).join() === Object.keys( badges.got ).join(), 'Badges are not stored properly' );
	return badges;

}

// Reverse gear only, tail first
function reverse( car ) {

	const { track } = car, s = car.where.s, on = ( d ) => track.ahead( s, d, car.route ), S = on( 4 + car.speed * 0.5 ), p = track.at( S ), o = lane( track, S );
	const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) + Math.PI - car.yaw );
	let k = 0;
	for ( let d = 0; d < 18; d += 2 ) k = Math.max( k, Math.abs( track.at( on( d ) ).k ) );
	const v = Math.min( k ? Math.sqrt( 9 / k ) + 1 : 99, track.blocks.some( ( b ) => b.s - s > - 3 && b.s - s < 25 ) ? 5 : 99 );
	return { x: clamp( e * 2.5 ), z: car.speed > v ? 0 : - 1, nitro: false };

}

// Along the rail on one side; away: when to keep to the middle instead
const hug = ( side, away = () => false ) => ( car ) => {

	const { track } = car, S = track.ahead( car.where.s, 5 + car.speed * 0.25, car.route ), p = track.at( S ), o = away( car ) ? 0 : side * ( track.halfAt( S ) + 0.6 );
	const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) - car.yaw );
	return { x: clamp( - e * 2.5 ), z: car.speed > 11 ? 0 : 1, nitro: false };

};

const has = ( b, want, not = [] ) => { for ( const id of want ) check( b.got[ id ], `Badge ${ id } was not awarded` ); for ( const id of not ) check( ! b.got[ id ], `Badge ${ id } was awarded for nothing` ); };
const runs = {
	knallbonbon: () => {

		const dash = ( from ) => ( c ) => ( { ...drive( c, { courage: 45 } ), nitro: c.where.s > from && c.where.s < 300 } ), o = { at: 60, time: 14 };
		has( badgeRun( 'knallbonbon', 'muscle', dash( 85 ), o ), [ 'needle' ] );
		has( badgeRun( 'knallbonbon', 'muscle', dash( 85 ), { ...o, custom: true } ), [], [ 'needle' ] );
		has( badgeRun( 'knallbonbon', 'ape', dash( 85 ), { ...o, time: 25 } ), [], [ 'needle' ] );
		has( badgeRun( 'knallbonbon', 'muscle', ( c ) => drive( c, { nitro: false } ), o ), [], [ 'needle' ] );

	},
	brauseseen: () => {

		has( badgeRun( 'brauseseen', 'muscle', ( c ) => drive( c, { courage: 20 } ) ), [ 'lakes' ] );
		has( badgeRun( 'brauseseen', 'muscle', ( c ) => drive( c, { courage: 20 } ), { custom: true } ), [], [ 'lakes' ] );
		has( badgeRun( 'brauseseen', 'ape', ( c ) => drive( c ) ), [], [ 'lakes' ] );   // takes the pier

	},
	zuckerschleife: () => {

		// Nitro only at the start, only at the finish, and with a custom setup
		const near = ( c, a, b ) => { const d = c.where.s - c.track.startS; return d > a && d < b; }, L = buildTrack( TRACKS.zuckerschleife ).length;
		const nitro = ( on ) => ( c ) => ( { ...drive( c, { nitro: false } ), nitro: on( c ) } );
		has( badgeRun( 'zuckerschleife', 'buggy', ( c, t ) => nitro( () => t < 5 && near( c, - 7, 3 ) )( c ) ), [ 'nitrostart' ], [ 'nitrofinish' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', ( c, t ) => nitro( () => t > 10 && ( near( c, - 25, 0 ) || near( c, L - 25, L ) ) )( c ) ), [ 'nitrofinish' ], [ 'nitrostart' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', nitro( ( c ) => near( c, - 7, 3 ) ), { custom: true } ), [], [ 'nitrostart' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', nitro( () => false ), { laps: 2 } ), [], [ 'nitrostart', 'nitrofinish', 'scrape100' ] );
		has( badgeRun( 'zuckerschleife', 'gruppeb', nitro( () => false ) ), [ 'airflash' ], [ 'revflash' ] );   // over the hump right into the second camera
		const metal = [ 'scrape100', 'scrape200', 'scrape500' ];
		for ( const v of [ 'buggy', 'zitrusbus' ] ) has( badgeRun( 'zuckerschleife', v, hug( - 1 ), { laps: 2 } ), metal, [ 'clean' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1 ), { laps: 2, custom: true } ), [], metal );
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1, ( c ) => c.where.s % 80 > 45 ), { laps: 3 } ), [], metal );   // bits and pieces do not add up
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1, ( c ) => c.where.s < 60 || c.where.s > 330 ) ), metal.slice( 0, 2 ), [ 'scrape500' ] );
 has( badgeRun( 'zuckerschleife', 'buggy', reverse, { back: true } ), [ 'revlap', 'revflash' ], [ 'revhill', 'nobrake', 'speed300' ] ); has( badgeRun( 'zuckerschleife', 'muscle', ( c ) => drive( c ) ), [ 'air1', 'speed300' ], [ 'revlap', 'revflash', 'airflash', 'air5', 'speed400', 'nightbus', 'peak' ] ); },
	pikespeak: () => { has( badgeRun( 'pikespeak', 'raid', reverse, { back: true } ), [ 'revhill', 'peak' ], [ 'revlap' ] ); has( badgeRun( 'pikespeak', 'buggy', ( c ) => drive( c, { nitro: false } ) ), [ 'peak' ], [ 'revhill' ] ); },
	karamellduenen: () => {

		const jump = ( c ) => drive( c, { courage: 12, nitro: c.where.s > 440 && c.where.s < 640 } ), o = { at: 300, time: 25 };
		has( badgeRun( 'karamellduenen', 'raid', ( c ) => drive( c, { courage: 20, nitro: c.where.s > 410 && c.where.s < 640 } ), o ), [ 'air1', 'air2', 'air3' ], [ 'air5' ] );
		has( badgeRun( 'karamellduenen', 'buggy', jump, o ), [ 'air2' ], [ 'air3' ] );   // the ramp must not give it away
		has( badgeRun( 'karamellduenen', 'raid', jump, { ...o, over: { gravity: 0.6 }, custom: true } ), [ 'air5' ], [ 'air1', 'air2', 'air3' ] );

	},
	puderpiste: () => {

		has( badgeRun( 'puderpiste', 'raid', ( c ) => drive( c, { nitro: false } ) ), [ 'allgates' ], [ 'coins' ] );
		// One gate left out is enough to lose it
		has( badgeRun( 'puderpiste', 'raid', ( c ) => drive( c, { nitro: false, own: c.where.s > 1330 && c.where.s < 1420 ? 16 : 0 } ) ), [], [ 'allgates' ] );

	},
	gymkhana: () => {

		// A flick under every lorry wins it, tidy driving does not, and neither pays for the badges of other tracks
		const flick = ( c, on = true ) => on && c.track.limbo.some( ( l ) => l.s - c.where.s > - 1 && l.s - c.where.s < c.speed * 0.3 ) ? { x: c.where.side > 0 ? - 1 : 1, z: 1, nitro: false } : drive( c, { nitro: false } );
		has( badgeRun( 'gymkhana', 'pfefferpony', ( c ) => flick( c ), { laps: 2 } ), [ 'limbo' ], [ 'salami', 'coins', 'forks', 'allgates' ] );
		has( badgeRun( 'gymkhana', 'pfefferpony', ( c ) => flick( c, c.where.s < 500 ), { laps: 2 } ), [], [ 'limbo' ] );
		has( badgeRun( 'gymkhana', 'buggy', ( c ) => drive( c ), { route: [ true ] } ), [ 'salami' ], [ 'limbo', 'coins', 'forks' ] );

		// Every lorry pays by the angle, only for going sideways, and less every time
		const track = buildTrack( TRACKS.gymkhana ), got = [], style = new Style( ( kind, d ) => { if ( kind === 'limbo' ) got.push( d.deg ); } );
		const pass = ( skid, scraping = false ) => { for ( const d of [ - 0.4, 0.2, - 0.3, 0.3 ] ) style.limbo( { track, speed: 20, skid, where: { road: true, side: 0, s: track.limbo[ 1 ].s + d } }, scraping ); };
		pass( 0.2 ); pass( 0.8, true ); check( ! got.length, 'Limbo pays for driving straight or scraping' );
		pass( - 0.8 ); pass( 0.8 ); check( got.join() === '46', `Limbo pays wrongly: ${ got }` );
		const first = style.points; style.limbo( { track, speed: 20, skid: 0.8, where: { road: true, side: 0, s: track.limbo[ 1 ].s + 12 } }, false ); style.combo = 1; pass( 0.8 );
		check( got.length === 2 && style.points - first < first * 0.6, `Limbo again: ${ got }, ${ style.points - first } points after ${ first }` );

		// Parking in reverse and sideways, the gate, a goal
		const { bays, pitch } = track.stunt, o = { at: 100, time: 12 }, from = ( car, x, z, yaw ) => car.put( { x, y: 0, z, yaw, s: car.where.s } ), all = [ 'parkback', 'parkside', 'gatecrash', 'goal' ], but = ( id ) => all.filter( ( a ) => a !== id );
		const tail = ( c, t ) => { if ( ! t ) from( c, bays[ 1 ].x, bays[ 1 ].z + 14, bays[ 1 ].yaw ); return { x: 0, z: c.z - bays[ 1 ].z > 4.2 ? - 0.6 : 0, nitro: false }; };
		has( badgeRun( 'gymkhana', 'formel', tail, o ), [ 'parkback' ], but( 'parkback' ) );
		has( badgeRun( 'gymkhana', 'formel', tail, { ...o, custom: true } ), [], all );
		// First on open ground to see how far the slide goes, then the same into the bay
		let end = [ 0, 0 ], bay = bays[ 6 ];
		const slide = ( c, t ) => { if ( ! t ) { from( c, bay.x - end[ 0 ], bay.z - end[ 1 ] - 30, 0 ); c.slid = false; } if ( c.speed > 9 ) c.slid = true; return ! c.slid ? { x: 0, z: 1, nitro: false } : Math.abs( c.yaw ) < 1.2 ? { x: 1, z: 0.6, nitro: false } : { x: 0, z: 0, nitro: false }; };
		badgeRun( 'gymkhana', 'formel', ( c, t ) => { const i = slide( c, t ); if ( t > 11.9 ) end = [ c.x - bay.x, c.z - bay.z + 0 ]; return i; }, o );
		has( badgeRun( 'gymkhana', 'formel', slide, o ), [ 'parkside' ], but( 'parkside' ) );
		const crash = ( z ) => ( c, t ) => { if ( ! t ) from( c, pitch.gate.x, pitch.gate.z - 60, 0 ); return { x: 0, z: c.z > pitch.gate.z + 8 ? - ( c.speed > 1 ) : c.speed > z ? 0 : 1, nitro: false }; };
		has( badgeRun( 'gymkhana', 'buggy', crash( 99 ), o ), [ 'gatecrash' ], but( 'gatecrash' ) );
		has( badgeRun( 'gymkhana', 'buggy', crash( 9 ), o ), [], all );
		const aside = ( c, t ) => { const B = c.track.branches[ 0 ], p = c.track.at( B.base + B.len * 0.8 ), [ x, z ] = offset( p, 16 ); if ( ! t ) from( c, x, z, p.yaw ); return { x: 0, z: 0, nitro: false }; };
		has( badgeRun( 'gymkhana', 'buggy', aside, { ...o, time: 1 } ), [], [ 'salami' ] );   // beside it is not in it
		const shoot = ( c, t ) => { if ( ! t ) from( c, pitch.x + 8, pitch.z, - Math.PI / 2 ); const [ bx, , bz ] = c.soccer.body.position, e = wrap( Math.atan2( bx - 1 - c.x, bz + ( bz - pitch.z ) * 0.5 - c.z ) - c.yaw ); return { x: clamp( - e * 2.5 ), z: c.x < pitch.x - 24 ? - ( c.speed > 1 ) : c.speed > 13 ? 0 : 1, nitro: false }; };
		has( badgeRun( 'gymkhana', 'buggy', shoot, o ), [ 'goal' ], but( 'goal' ) );

	},
	kringelschule: () => {

		const A = buildTrack( TRACKS.kringelschule ).arenas[ 2 ];
		has( badgeRun( 'kringelschule', 'gruppeb', () => ( { x: 1, z: 0.7, nitro: false } ), { at: A.s - ( A.rock + A.outer ) / 2, time: 28 } ), [ 'donut3', 'donut5', 'donut10' ], [ 'donuthot', 'donutback', 'revlap', 'clean', 'curbdrift' ] );
		// The muscle car slides out onto the curb and stays there; tidy driving, short visits and donuts do not count
		const calm = ( c ) => drive( c, { nitro: false } );
		has( badgeRun( 'kringelschule', 'muscle', calm ), [ 'curbdrift' ] );
		has( badgeRun( 'kringelschule', 'muscle', calm, { custom: true } ), [], [ 'curbdrift' ] );
		for ( const v of [ 'elfer', 'gruppeb' ] ) has( badgeRun( 'kringelschule', v, calm ), [], [ 'curbdrift' ] );
		// In reverse gear, with and without a trailer; the first half forwards is not enough for a single one
		const o = { at: A.s - ( A.rock + A.outer ) / 2 };
		for ( const v of [ 'buggy', 'grandprix', 'zitrusbus', 'sattelzug', 'gliederzug' ] ) has( badgeRun( 'kringelschule', v, () => ( { x: 1, z: - 1, nitro: false } ), { ...o, time: 20 } ), [ 'donutback' ], [ 'donuthot', 'revlap' ] );
		let turned = 0, yaw = null;
		has( badgeRun( 'kringelschule', 'gruppeb', ( c ) => { turned += yaw === null ? 0 : Math.abs( c.yaw - yaw ); yaw = c.yaw; return { x: turned > 9 ? 0 : 1, z: turned > 3 ? - 1 : 1, nitro: false }; }, { ...o, time: 8 } ), [], [ 'donutback' ] );
		has( badgeRun( 'kringelschule', 'gruppeb', ( c ) => drive( c ) ), [], [ 'clean', 'nobrake', 'revlap' ] );   // no laps here

	},
	gruenehoelle: () => { const b = badgeRun( 'gruenehoelle', 'grandprix', ( c ) => drive( c ), { route: [ true, true, false ] } ); has( b, [ 'speed400', 'speed450' ], [ 'forks', 'coins', 'revlap' ] ); check( b.count.forks.join() === '1,0' || b.count.forks.join() === '0,1', `Side roads counted wrongly: ${ b.count.forks }` );

		// Swinging the tail through the coins of the Grand Prix loop
		const B = buildTrack( TRACKS.gruenehoelle ).branches[ 0 ], loot = [ 'driftloot1', 'driftloot2', 'driftloot5' ], o = { at: B.base + B.len * 0.36 - 60, time: 14, route: [ true, true, false ] };
		const swing = ( c, t ) => {

			const p = c.track.at( c.track.ahead( c.where.s, 4 + c.speed * 0.35, c.route ) ), e = wrap( Math.atan2( p.x - c.x, p.z - c.z ) + ( t > 1 ? 0.9 * Math.sin( 2.5 * t ) : 0 ) - c.yaw );
			return { x: clamp( - e * 4 ), z: c.speed > 20 ? 0 : 1, nitro: false };

		};
		for ( const v of [ 'buggy', 'gruppeb' ] ) has( badgeRun( 'gruenehoelle', v, swing, o ), loot );
		has( badgeRun( 'gruenehoelle', 'buggy', swing, { ...o, custom: true } ), [], loot );
		let coins = 0;
		has( badgeRun( 'gruenehoelle', 'formel', ( c ) => { coins = Math.max( coins, c.coins ); return drive( c, { courage: 6, nitro: false } ); }, o ), [], loot );
		check( coins >= 5, `Tidy drive picks up only ${ coins } coins` );

		// Only what is picked up in the same drift counts, power-ups included; a short twitch is no drift
		const drifts = ( ...parts ) => {

			const q = new Badges( { get: () => null, set() {} } ), c = new Car( buildTrack( TRACKS.gruenehoelle ) ), idle = { x: 0, z: 1 };
			for ( const [ sliding, time, kinds = [] ] of parts ) { for ( const k of kinds ) q.event( k, {} ); for ( let t = 0; t < time; t += STEP ) q.step( c, idle, { sliding, scrape: 0 } ); }
			return q;

		};
		has( drifts( [ true, 0.5 ], [ true, 1, [ 'coin', 'power' ] ] ), loot.slice( 0, 2 ), [ 'driftloot5' ] );
		has( drifts( [ true, 1 ], [ false, 0.2, [ 'coin' ] ], [ true, 1, [ 'coin' ] ] ), loot.slice( 0, 2 ) );
		has( drifts( [ true, 2, [ 'coin' ] ], [ false, 1, [ 'coin', 'coin' ] ], [ true, 2 ] ), [ 'driftloot1' ], [ 'driftloot2' ] );
		has( drifts( [ true, 0.8, [ 'coin', 'coin' ] ], [ false, 1 ] ), [], loot );

	},
};
for ( const [ id ] of tracks ) runs[ id ]?.();
{

	const b = new Badges( { get: () => '{broken', set() {} } );
	b.ctx = { vehicle: 'buggy' }; for ( let i = 0; i < 9; i ++ ) b.fined( 11 );
	has( b, [], [ 'fines', 'busflash' ] );
	b.ctx.vehicle = 'zitrusbus'; b.fined( 1 );
	has( b, [ 'fines', 'busflash' ] );
	// A drift goes on counting where style.js credits it in between
	const car = { track: { branches: [], def: {} }, where: { s: 0, road: true, half: 5, side: 0, yaw: 0 }, touching: {}, speed: 9, vx: 0, vz: 0, yaw: 0 }, drift = ( t, sliding ) => { for ( let k = 0; k < t; k += STEP ) b.step( car, { z: 1 }, { sliding } ); };
	drift( 9, true ); drift( 0.6, false ); drift( 2, true );
	has( b, [ 'drift1', 'drift2', 'drift5' ], [ 'drift10' ] );
	drift( 8.2, true );
	has( b, [ 'drift10' ], [ 'curbdrift' ] );
	// Curb: two visits do not add up, a hop between two stripes is forgiven
	const at = ( side, t ) => { car.where.side = side; drift( t, true ); };
	at( 4.5, 1.5 ); at( 0, 0.5 ); at( 4.5, 1.5 ); at( 0, 0.5 );
	has( b, [], [ 'curbdrift' ] );
	at( - 4.5, 1.2 ); at( 0, 0.1 ); at( - 4.5, 1 );
	has( b, [ 'curbdrift' ] );
	// On the run: each one at its minute and not a moment earlier, and none with a custom setup
	b.ctx = { vehicle: 'buggy', custom: true }; b.escape( 9999 );
	has( b, [], ESCAPES.map( ( m ) => 'escape' + m ) );
	b.ctx.custom = false;
	ESCAPES.forEach( ( m, i ) => { b.escape( m * 60 - STEP ); has( b, [], [ 'escape' + m ] ); b.escape( m * 60 ); has( b, [ 'escape' + m ] ); check( i < 2 || m === ESCAPES[ i - 1 ] + ESCAPES[ i - 2 ], `${ m } is no Fibonacci number` ); } );
	check( new Set( BADGES.map( ( q ) => q.id ) ).size === BADGES.length, 'Badge ids are not unique' );

}

// Rumble: nothing in the middle of the road, something at both edges, kerb or strip as drawn
for ( const [ id, def ] of tracks ) {

	const track = buildTrack( def ), kinds = new Set(), model = buildCar( 'buggy' );
	const feel = ( s, side ) => { const c = new Car( track ), r = new Rumble(), sent = []; c.placeAt( s, side ); c.speed = 20; r.feel( c, model ); r.send( { vibrationActuator: { playEffect: ( kind, e ) => { sent.push( e ); return Promise.reject( new Error( 'busy' ) ); } } }, 1000 ); return sent[ 0 ]; };
	if ( def.snow ) {   // the piste has no painted edge

		check( track.samples.every( ( p ) => [ - 1, 1 ].every( ( side ) => ! edgeAt( track, { ...p, half: p.h, road: true }, side * ( p.h - 0.2 ) ) ) ), `${ id }: rumble without a kerb` );
		continue;

	}

	for ( const p of track.samples ) for ( const side of [ - 1, 1 ] ) {

		const at = ( d ) => edgeAt( track, { ...p, half: p.h, road: true }, side * ( p.h - d ) );
		check( ! at( p.h * 0.6 ), `${ id }: rumble in the middle of the road at ${ p.s }` );
		if ( p.h > 2.5 && ( ! track.branches.length || track.hasWall( p, side ) ) ) { for ( const d of [ 0, 0.2, 0.4 ] ) { const e = at( d ); kinds.add( e ); check( e, `${ id }: no rumble ${ d } m from the edge at ${ p.s }` ); } }

	}

	const s = track.startS + 10, h = track.halfAt( s );
	check( ! feel( s, 0 ), `${ id }: rumble in the middle of the lane` );
	for ( const side of [ - 1, 1 ] ) { const e = feel( s, side * ( h - 0.55 - model.tx * 0.5 ) ); check( e && e.weakMagnitude > 0 && e.strongMagnitude <= 1 && e.duration > 0, `${ id }: no rumble with the wheels on the edge` ); }
	check( kinds.has( 'kerb' ) !== !! ( def.nature && ! def.forest ), `${ id }: wrong kind of edge: ${ [ ...kinds ] }` );

}

new Rumble().send( null ); new Rumble().send( {} );   // no gamepad, no motor

// Wobbling cone: leans back when pulling away and outwards in corners, swings, stays within its limits, comes to rest
{

	const model = buildCar( 'eiswagen' ), sp = new Suspension(), top = new Vector3(), car = { yaw: 0, vx: 0, vy: 0, vz: 0, grounded: true, landed: 0, tuning: setupValues( VEHICLES.eiswagen.set, 'original' ) };
	const run = ( time, ax, az ) => { let most = 0; for ( let t = 0; t < time; t += STEP ) { car.vx += ax * STEP; car.vz += az * STEP; sp.step( car, STEP ); most = Math.max( most, Math.abs( sp.load.cone[ 0 ] ), Math.abs( sp.load.cone[ 1 ] ) ); check( Math.abs( sp.load.scoop[ 0 ] ) <= WOBBLE.scoop.limit && Math.abs( sp.load.squash ) <= WOBBLE.squash.limit, 'Cone wobbles too far' ); } check( most <= WOBBLE.cone.limit, 'Cone leans too far' ); };
	const tip = () => { wobble( model, sp.load ); model.root.updateMatrixWorld( true ); return model.load.at( - 1 ).getWorldPosition( top ); };
	const rest = tip().clone();
	run( 1.5, 0, 6 ); check( tip().z < rest.z - 0.1, 'Cone does not lean back when accelerating' );
	run( 1.5, 0, - 8 ); check( tip().z > rest.z + 0.1, 'Cone does not nod when braking' );
	run( 1.5, - 8, 0 ); check( tip().x > rest.x + 0.1, 'Cone does not lean outwards in a right-hand corner' );
	let turns = 0, last = sp.load.cone[ 1 ];
	for ( let i = 0; i < 360; i ++ ) { run( STEP / 2, 0, 0 ); if ( last * sp.load.cone[ 1 ] < 0 ) turns ++; last = sp.load.cone[ 1 ]; }
	check( turns >= 3, `Cone does not swing on: ${ turns }` );
	check( tip().distanceTo( rest ) < 0.02, 'Cone does not come to rest' );
	car.landed = 1; run( STEP / 2, 0, 0 ); car.landed = 0; run( 0.08, 0, 0 ); check( sp.load.squash < - 0.05, 'Cone is not squashed on landing' );
	for ( const id in VEHICLES ) if ( ! [ 'eiswagen', 'zitrusbus', 'ape' ].includes( id ) ) check( ! buildCar( id ).load.length, `${ id } has a loose load` );

	// The lemon on the bus: same spring, but gentler
	const bus = buildCar( 'zitrusbus' ), lemon = bus.load[ 0 ];
	sp.reset(); car.vx = car.vz = 0; run( 0.6, - 8, 0 ); wobble( bus, sp.load );
	check( bus.load.length === 1 && lemon.rotation.z > 0.03 === sp.load.cone[ 1 ] > 0.06 && Math.abs( lemon.rotation.z ) > 0.03, `Lemon does not rock in corners: ${ lemon.rotation.z }` );
	check( Math.abs( lemon.rotation.z ) <= WOBBLE.cone.limit / 2, 'Lemon rocks too far' );
	// The aerial on the Dune Praline: bends outwards in corners, further at the tip, and swings on
	const raid = buildCar( 'raid' ), end = new Vector3(), whip = () => { wobble( raid, sp.load ); raid.root.updateMatrixWorld( true ); return end.set( 0, 0.15, 0 ).applyMatrix4( raid.whip.at( - 1 ).matrixWorld ); };
	sp.reset(); car.vx = car.vz = 0; const still = whip().clone();
	check( Math.abs( still.y - raid.whip[ 0 ].getWorldPosition( top ).y - 1.2 ) < 0.01, 'Aerial has the wrong length' );
	run( 0.6, - 8, 0 ); check( whip().x > still.x + 0.15, `Aerial does not bend outwards: ${ ( end.x - still.x ).toFixed( 2 ) }` );
	let flips = 0, was = 0; for ( let i = 0; i < 300; i ++ ) { run( STEP / 2, 0, 0 ); const d = Math.sign( whip().x - still.x ); if ( d * was < 0 ) flips ++; was = d; }
	check( flips >= 5, `Aerial does not swing on: ${ flips }` );
	run( 8, 0, 0 ); check( whip().distanceTo( still ) < 0.02, 'Aerial does not come to rest' );
	for ( const [ ax, az ] of [ [ 30, 0 ], [ - 30, 0 ], [ 0, 30 ], [ 0, - 30 ], [ 30, 30 ] ] ) for ( let i = 0; i < 20; i ++ ) { run( 0.1, ax, az ); check( whip().y > still.y - 0.9, 'Aerial bends into the bodywork' ); }
	for ( const id in VEHICLES ) check( buildCar( id ).whip.length === ( { raid: 8, ram: 16, marmelade: 8, kaefer: 8, stockcar: 5 }[ id ] || 0 ), `${ id }: wrong number of aerials` );
	sp.reset(); car.vx = car.vz = 0; run( 0.6, - 8, 0 );

	wobble( bus, null ); check( ! lemon.rotation.z, 'Lemon does not stand still on the turntable' );

}

// Bumping: the bus pushes the buggy, not the other way round
{

	const race = new Race( buildTrack( TRACKS.zuckerschleife ), [ { vehicle: 'zitrusbus', human: true }, { vehicle: 'buggy', human: true } ] ), [ bus, buggy ] = race.racers.map( ( r ) => r.car );
	bus.placeAt( 30 ); buggy.placeAt( 31.8 );
	bus.nudge( 0, 0, Math.sin( bus.yaw ) * 10, Math.cos( bus.yaw ) * 10 );
	race.bump( ...race.racers );
	check( buggy.speed > 9 && bus.speed > 6 && bus.speed < 10, `Bump: bus ${ bus.speed.toFixed( 1 ) }, buggy ${ buggy.speed.toFixed( 1 ) } m/s` );
	check( Math.abs( bus.speed * 3 + buggy.speed - 30 ) < 0.01, 'Bump: momentum is not conserved' );

}

// Fight mode: points for whoever swerves, by the speed across the victim's side
{

	const place = ( id, s, setup, { on = true, field = [ 'buggy', 'buggy' ], time = 0, input = {} } = {} ) => {

		const got = [], race = new Race( buildTrack( TRACKS[ id ] ), field.map( ( vehicle ) => ( { vehicle, human: true } ) ), ( kind, r, d ) => { if ( kind === 'fight' ) got.push( { ...d, by: r.i, to: d.victim.i } ); }, 0, on );
		race.wait = 0;
		// setup: per car [ ahead, sideways, speed along the road, speed to the right, heading to the right in rad ]
		race.racers.forEach( ( { car }, i ) => {

			const [ ahead, side, v, w, turn = 0 ] = setup[ i ];
			car.placeAt( s + ahead, side );
			const { yaw } = car;
			car.nudge( 0, 0, Math.sin( yaw ) * v - Math.cos( yaw ) * w, Math.cos( yaw ) * v + Math.sin( yaw ) * w );
			car.yaw -= turn;

		} );
		race.bump( ...race.racers );
		for ( const r of race.racers ) r.input = { x: 0, z: 0, nitro: false, ...input[ r.i ] };
		while ( race.time < time ) race.step();
		return { got, race };

	};
	const ram = ( ...o ) => place( 'zuckerschleife', 30, ...o ).got, near = ( a, b ) => Math.abs( a - b ) <= 30;
	const one = ( g, by, gain, what ) => check( g.length === 1 && g[ 0 ].kind === 'ram' && g[ 0 ].by === by && near( g[ 0 ].gain, gain ), `Fight: ${ what }: ${ JSON.stringify( g.map( ( q ) => [ q.kind, q.by, q.gain ] ) ) }` );
	const none = ( g, what ) => check( ! g.length, `Fight: points for ${ what }: ${ JSON.stringify( g.map( ( q ) => [ q.kind, q.by, q.gain ] ) ) }` );
	none( ram( [ [ 0, 0, 30, 0 ], [ 0.3, 1.1, 30, 0 ] ] ), 'driving side by side' );
	none( ram( [ [ 0, 0, 34, 0 ], [ 0.3, 1.1, 30, 0 ] ] ), 'overtaking with a touch' );
	one( ram( [ [ 0, 0, 30, 2.6, 0.087 ], [ 0, 1.1, 30, 0 ] ] ), 0, 260, 'swerving by 5 degrees' );
	one( ram( [ [ 0, 0, 30, 5.2, 0.173 ], [ 0, 1.1, 30, 0 ] ] ), 0, 520, 'swerving by 10 degrees' );
	one( ram( [ [ 0, 0, 30, 0 ], [ 0, 1.1, 30, - 5.2, - 0.173 ] ] ), 1, 520, 'swerving to the left' );
	one( ram( [ [ 0, 0, 30, 5, 0.166 ], [ 0, 1.1, 30, 2, 0.067 ] ] ), 0, 300, 'a victim that dodges' );
	none( ram( [ [ 0, 0, 30, 4, 0.133 ], [ 0, 1.1, 30, - 4, - 0.133 ] ] ), 'both swerving alike' );
	one( ram( [ [ 0, 0, 30, 12, 0.38 ], [ 0, 1.1, 30, 0 ] ] ), 0, FIGHT.most, 'a very hard ram' );
	one( ram( [ [ 0, 0, 34, 0 ], [ 2.1, 0, 30, 0 ] ] ), 0, 200, 'ramming from behind' );
	none( ram( [ [ 0, 0, 30, 5.2, 0.173 ], [ 0, 1.1, 30, 0 ] ], { on: false } ), 'a ram with fight mode off' );
	// Pushing on and on pays once. The rail comes on top
	const push = place( 'zuckerschleife', 30, [ [ 0, 0, 25, 3, 0.1 ], [ 0, 1.1, 25, 0 ] ], { time: 0.8, input: [ { x: 0.4, z: 1 }, { z: 1 } ] } );
	check( push.got.filter( ( g ) => g.kind === 'ram' && g.by === 0 ).length === 1, `Fight: pushing on pays ${ push.got.length } times` );
	check( push.race.racers[ 0 ].fight === push.got.filter( ( g ) => g.by === 0 ).reduce( ( a, g ) => a + g.gain, 0 ), 'Fight: points do not add up' );
	const rail = place( 'zuckerschleife', 30, [ [ 0, 1.5, 25, 9, 0.33 ], [ 0, 2.6, 25, 0 ] ], { time: 1.5, input: [ { z: 1 }, { z: 1 } ] } );
	check( rail.got.some( ( g ) => g.kind === 'rail' && g.by === 0 ) && ! rail.got.some( ( g ) => g.kind === 'off' || g.kind === 'fall' ), `Fight: into the rail: ${ rail.got.map( ( g ) => g.kind ) }` );
	// Over the edge: the attacker is paid once, the victim keeps its points. Falling on one's own is still expensive
	const track = buildTrack( TRACKS.pikespeak );
	let s = 200; const deep = ( q ) => { const p = track.at( q ), h = track.halfAt( q ) + 8; return p.y - track.ground( p.x - Math.cos( p.yaw ) * h, p.z + Math.sin( p.yaw ) * h, track.indexAt( q ) ).y; };
	while ( deep( s ) < 5 || deep( s + 20 ) < 5 || track.hasWall( track.at( s ), 1 ) || track.hasWall( track.at( s + 40 ), 1 ) || Math.abs( track.at( s ).k ) > 0.002 ) s += 5;
	const half = track.halfAt( s ), edge = ( w ) => { const e = place( 'pikespeak', s, [ [ 0, half - 2.3, 20, w, w / 20 ], [ 0, half - 1.2, 20, 0 ] ], { input: [ { z: - 1 }, { z: 0 } ] } ); for ( const r of e.race.racers ) r.style.points = 10000; while ( e.race.time < 4 ) e.race.step(); return e; };
	const e = edge( 12 );
	console.log( `\nFight on Pikes Peak at ${ s }: ${ e.got.map( ( g ) => `${ g.kind } ${ g.gain }` ).join( ', ' ) }` );
	check( e.got.filter( ( g ) => g.kind === 'fall' && g.by === 0 ).length === 1, `Fight: over the edge: ${ e.got.map( ( g ) => g.kind ) }` );
	check( e.race.racers[ 1 ].style.points >= 10000, `Fight: the victim pays ${ 10000 - e.race.racers[ 1 ].style.points }` );
	check( e.race.bully() === e.race.racers[ 0 ], 'Fight: wrong bully' );
	const alone = place( 'pikespeak', s, [ [ 0, half - 1.2, 20, 12, 0.5 ], [ - 40, 0, 0, 0 ] ] );
	alone.race.racers[ 0 ].style.points = 10000; while ( alone.race.time < 4 ) alone.race.step();
	check( ! alone.got.length && alone.race.racers[ 0 ].style.points <= 9000, 'Fight: falling on its own' );
	// Off the road is 1000, a slow fall afterwards the rest of the 5000, a quick one all at once
	for ( const [ steps, kinds ] of [ [ 20, 'fall 5000' ], [ 150, 'off 1000,fall 4000' ], [ 0, 'off 1000' ] ] ) {

		const r = new Race( track, [ { vehicle: 'buggy', human: true }, { vehicle: 'buggy', human: true } ], ( kind, q, d ) => { if ( kind === 'fight' ) got.push( `${ d.kind } ${ d.gain / before }` ); before = q?.style.combo; } ), got = [], [ by, v ] = r.racers;
		let before = 1;
		v.hurt = { by, time: 0, clean: true, off: 0 };
		for ( let i = 0; i < 200; i ++ ) { v.car.where = { ...v.car.where, road: i < 2 || ( ! steps && i > 40 ) }; v.car.event = i && i === steps ? 'fall' : ''; r.fight.watch( v, i * STEP ); }
		check( got.join() === kinds, `Fight: ${ got.join() } instead of ${ kinds }` );

	}

	// A trailer that swings out rams as well
	const rig = place( 'kringelschule', 30, [ [ 0, 0, 0, 0 ], [ - 40, 0, 0, 0 ] ], { field: [ 'sattelzug', 'buggy' ] } ), T = rig.race.racers[ 0 ], K = rig.race.racers[ 1 ];
	T.springs.trailer.place( T.car ); T.springs.trailer.rate = 3; T.springs.trailer.v = [ 0, 0 ];
	const tail = discs( T ).at( - 1 ), l = Math.hypot( tail.vx, tail.vz );
	K.car.placeAt( 30 ); K.car.nudge( tail.x + tail.vx / l * 1.2 - K.car.x, tail.z + tail.vz / l * 1.2 - K.car.z, 0, 0 );
	rig.race.bump( T, K );
	check( l > 7 && rig.got.length === 1 && rig.got[ 0 ].by === 0, `Fight: the trailer does not ram: ${ l.toFixed( 1 ) } m/s, ${ rig.got.length }` );

}

// Squeezes let everyone through, but not two at a time
for ( const [ id, def ] of tracks ) for ( const w of def.widths || [] ) if ( w.width === SQUEEZE ) {

	const track = buildTrack( def ), { half } = track.at( 0 ), h = track.halfAt( track.onLeg( w ) ), slim = Math.min( ...Object.values( VEHICLES ).map( ( v ) => v.hull.radius ) );
	check( 2 * ( h - 0.5 ) < 2 * slim, `${ id }: two cars fit through the squeeze on leg ${ w.leg }` );
	check( w.length > w.ease * 2 && ! track.blocks.some( ( b ) => Math.abs( b.s - track.onLeg( w ) ) < w.length / 2 + 5 ), `${ id }: the squeeze on leg ${ w.leg } is not one` );

}

if ( tracks.some( ( [ id ] ) => id === 'brauseseen' ) ) flipTest( check );
if (tracks.some(([id]) => id === 'brauseseen')) mistTest(check);

// Water: rivers can be waded through by everyone, lakes swallow everyone who neither jumps nor takes the pier
{

	const track = buildTrack( TRACKS.brauseseen ), start = ( v, s, side ) => { const c = new Car( track, setupValues( VEHICLES[ v ].set, 'original' ), VEHICLES[ v ].hull ); c.placeAt( s, side ); return c; };
	check( track.water.map( ( w ) => w.deep ).join() === 'true,false,true,false' && track.water.every( ( w ) => w.jump && Math.abs( track.at( w.s0 + 0.1 ).b ) < 0.05 && w.s1 - w.s0 > 5 ), 'Water: rivers and lakes are not where they should be' );
	check( TRACKS.brauseseen.water.every( ( { path } ) => path.every( ( [ x, z ] ) => track.inWater( x, z ) > 2 ) ) && track.inWater( - 130, - 90 ) < 0, 'Water: in the wrong place' );
	for ( const v in VEHICLES ) {

		const w = track.water[ 1 ], c = start( v, w.s0 + 4 ); let t = 0, wet = 0;
		while ( c.where.s < w.s1 + 3 && t < 12 ) { c.step( { x: 0, z: 1 } ); t += STEP; if ( c.wade ) wet ++; }
		check( t < 12 && wet > 20 && ! c.sunk, `Water: ${ v } does not get out of the river` );
		for ( const l of track.lakes ) {

			// Slowly along the pier
			const h = track.halfAt( l.s0 ), p = start( v, l.s0 - 9, l.pier * ( h - WATER.pier / 2 ) ); let fell = false;
			for ( t = 0; p.where.s < l.s1 + 3 && t < 25; t += STEP ) { p.step( { ...drive( p, { nitro: false } ), z: p.speed > 6 ? 0 : 1 } ); fell ||= p.sunk; }
			check( ! fell && t < 25, `Water: ${ v } cannot use the pier at ${ l.s0.toFixed( 0 ) }` );
			// Slowly off the ramp
			const q = start( v, l.s0 - 5 ); let back = false, high = - 9;
			for ( t = 0; ! back && t < 12; t += STEP ) { q.step( { x: 0, z: q.speed > 5 ? 0 : 1 } ); if ( q.sunk ) high = Math.max( high, q.y ); back = q.event === 'respawn'; }
			check( back && high < 0.6 && Math.abs( q.where.s - l.back ) < 1 && ! q.sunk, `Water: ${ v } falls into the lake and comes back at ${ q.where.s.toFixed( 0 ) }, ${ high.toFixed( 1 ) } m high` );

		}

	}

	// Fast into the river: slower than next to it, and a splash each
	const wade = ( side ) => { const c = start( 'muscle', side ? 512 : track.water[ 1 ].s0 + 1.6 ); c.nudge( 0, 0, Math.sin( c.yaw ) * 18, Math.cos( c.yaw ) * 18 ); let n = 0; for ( let i = 0; i < 25; i ++ ) { c.step( { x: 0, z: 0.5 } ); if ( c.splash ) n ++; } return [ c.speed, n ]; };
	const [ v, n ] = wade( 0 ); check( v < 13 && n === 1, `Water: ${ v.toFixed( 1 ) } m/s after wading, ${ n } splashes` );

}

// Weapons: oil spins whoever comes after, a missile comes down on the next one ahead, and both pay
{

	const track = buildTrack( TRACKS.knallbonbon ), s = track.onLeg( { leg: 1, at: 0.16 } );
	const duel = ( { gap = 20, speed = 15, kind, field = [ 'buggy', 'buggy' ], input = () => ( { x: 0, z: 0.6 } ), time = 4, fight = true, side = 0 } ) => {

		const said = [], race = new Race( track, field.map( ( vehicle ) => ( { vehicle, human: true } ) ), ( k, r, d ) => { if ( k === 'arms' || k === 'fight' ) said.push( `${ d.kind }${ r.i }` ); }, 0, fight );
		race.wait = 0; race.loot.items = [];
		race.racers.forEach( ( { car }, i ) => { car.placeAt( s + i * gap, i * side ); car.nudge( 0, 0, Math.sin( car.yaw ) * speed, Math.cos( car.yaw ) * speed ); car.throttle = speed / 10; } );
		race.racers.forEach( ( r, i ) => { r.progress = i * gap; } );
		const [ one, two ] = race.racers, yaw = [ one.car.yaw, two.car.yaw ], turned = [ 0, 0 ];
		let slow = 99, high = 0;
		( kind === 'oil' ? two : one ).car.stack = [ kind ]; usePower( ( kind === 'oil' ? two : one ).car, one.style );
		while ( race.time < time ) {

			for ( const r of race.racers ) r.input = input( r, race );
			race.step();
			race.racers.forEach( ( { car }, i ) => { turned[ i ] = Math.max( turned[ i ], Math.abs( car.yaw - yaw[ i ] ) ); } );
			slow = Math.min( slow, two.car.speed ); high = Math.max( high, two.car.y );

		}

		return { said: said.join(), race, one, two, turned, slow, high };

	};

	const oil = duel( { kind: 'oil', time: 2.8 } );
	check( oil.said === 'oil1,oil1,slip0' && Math.abs( oil.turned[ 0 ] - Math.PI * 2 ) < 0.4 && oil.turned[ 1 ] < 0.3 && oil.two.fight >= ARMS.oilPoints, `Oil: ${ oil.said }, turned ${ oil.turned.map( ( v ) => v.toFixed( 2 ) ) }` );
	check( duel( { kind: 'oil', side: 4, time: 2.8 } ).said === 'oil1', 'Oil: spins a car that drives past it' );
	const rig = duel( { kind: 'oil', field: [ 'sattelzug', 'buggy' ], time: 2.8 } );
	check( rig.said.includes( 'slip0' ) && rig.turned[ 0 ] < 1.8, `Oil: the rig turns by ${ rig.turned[ 0 ].toFixed( 2 ) }` );
	const hit = duel( { kind: 'iskandy' } );
	check( hit.said.startsWith( 'launch0,lock1,missile0,boom1' ) && hit.slow < 10 && hit.high > 0.7 && hit.one.fight >= ARMS.hitPoints, `Missile: ${ hit.said }, down to ${ hit.slow.toFixed( 1 ) } m/s, ${ hit.high.toFixed( 1 ) } m high` );
	// Braking as soon as it has locked on gets you out of there, with some time to react
	let lock = 0;
	const dodge = duel( { kind: 'iskandy', input: ( r, race ) => { if ( race.arms.missiles[ 0 ]?.locked ) lock ||= race.time; return { x: 0, z: r.i && lock && race.time > lock + 0.15 ? - 1 : 0.6 }; } } );
	check( dodge.said.startsWith( 'launch0,lock1,boom1' ), `Missile: cannot be dodged, ${ dodge.said }` );
	const lead = duel( { kind: 'iskandy', gap: - 20 } );
	check( lead.said.includes( 'missile0' ), `Missile: the leader has no target, ${ lead.said }` );
	const alone = duel( { kind: 'iskandy', field: [ 'buggy' ].concat( 'buggy' ), gap: 400 } );
	check( alone.said === 'launch0,boom0' && ! alone.one.fight && alone.one.style.points >= ARMS.show, `Missile: no fireworks, ${ alone.said }` );
	check( new Race( track, [ { vehicle: 'buggy' } ], () => {}, 0, false ).loot.items.every( ( q ) => q.kind !== 'oil' && q.kind !== 'iskandy' ) && new Race( track, [ { vehicle: 'buggy' } ], () => {}, 0 ).loot.items.some( ( q ) => q.kind === 'oil' ), 'Weapons on the road without fight mode, or none with it' );
	const arms = oil.race.arms; for ( let t = 0; t < ARMS.oilTime; t += 0.5 ) arms.step( 0.5, [] );
	check( ! arms.slicks.length, 'Oil never dries up' );

}

// Away from the line the Formula Fizz beats everything, even the Formula Fireball, which is faster in the end
{

	const track = buildTrack( TRACKS.zuckerschleife ), sprint = ( vid, goal ) => { const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ); let t = 0; while ( car.speed * 9 < goal && t < 5 ) { car.step( { x: 0, z: 1 } ); t += STEP; } return t; };
	for ( const vid in VEHICLES ) if ( vid !== 'formel' ) for ( const v of [ 50, 100, 150 ] ) check( sprint( 'formel', v ) < sprint( vid, v ), `Formula Fizz is not ahead of ${ vid } at ${ v } km/h` );
	check( VEHICLES.formel.set.topSpeed < VEHICLES.grandprix.set.topSpeed, 'Formula Fizz has the higher top speed' );

}

// The Ape rolls on three wheels, the patrol car flashes left and right in turns, but only when it should
{

	check( buildCar( 'ape' ).wheels.length === 3 && buildCar( 'ape' ).wheels.filter( ( w ) => w.front ).length === 1, 'Ape: wrong number of wheels' );
	for ( const id in PATROL ) {

		const cop = buildCar( id ), lights = [], seen = new Set();
		cop.body.traverse( ( o ) => { if ( o.isMesh && o.position.y > 1.1 && o.material.isMeshBasicMaterial ) lights.push( o ); } );
		const look = () => lights.map( ( o ) => o.material.color.getHexString() ).join(), dark = look();
		for ( let t = 0; t < 1; t += STEP ) { cop.siren( true, t ); seen.add( look() ); }
		cop.siren( false, 0.1 );
		check( lights.length === 4 && seen.size === 3 && look() === dark, `${ id }: ${ lights.length } siren lights show ${ seen.size } pictures` );

	}

}

// Power-ups: nothing happens on collecting, the last one in is the first one out, and five are the limit
{

	const track = buildTrack( TRACKS.gruenehoelle ), said = [], style = new Style( ( kind, d ) => said.push( kind + ( d?.kind ? ' ' + d.kind : '' ) ) );
	const take = ( car, ...kinds ) => kinds.map( ( kind ) => { const loot = new Loot( track ), q = { kind, x: car.x, y: car.y, z: car.z, gone: 0 }; loot.items = [ q ]; loot.collect( car, style ); return q.gone > 0; } );
	const car = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull );
	car.nitro = 0.1; take( car, 'magnet', 'rocket', 'nitro' );
	check( car.stack.join() === 'magnet,rocket,nitro' && ! car.magnet && ! car.rocket && car.nitro < 0.2, `Power-ups work before they are used: ${ car.stack }` );
	check( usePower( car, style ) === 'nitro' && car.nitro === 1 && ! car.rocket, 'Stack: nitro is not first out' );
	check( usePower( car, style ) === 'rocket' && car.rocket === LOOT.rocketTime && ! car.magnet, 'Stack: rocket is not second' );
	car.falling = 1; check( ! usePower( car, style ) && car.stack.length === 1, 'Stack: power-up wasted while falling' ); car.falling = 0;
	check( usePower( car, style ) === 'magnet' && car.magnet === LOOT.magnetTime && ! usePower( car, style ), 'Stack: magnet is not last, or the stack never ends' );
	check( said.filter( ( t ) => t.startsWith( 'used' ) ).join() === 'used nitro,used rocket,used magnet', `Stack: wrong messages ${ said }` );
	check( take( car, ...Array( 6 ).fill( 'rocket' ) ).join() === 'true,true,true,true,true,false' && car.stack.length === LOOT.stack && take( car, 'coin' )[ 0 ], 'Stack: more than five fit, or coins do not' );
	car.empty( true ); check( car.stack.length === 5 && ! car.coins, 'Stack: lost at the end of a lap in a race' );
	car.empty(); check( ! car.stack.length, 'Stack: kept for the next timed lap' );
	const noTank = new Car( track, setupValues( VEHICLES.grandprix.set, 'original' ), VEHICLES.grandprix.hull );
	take( noTank, 'nitro' ); check( noTank.stack.join() === 'rocket', 'Stack: no rocket for a car without a tank' );

}

// The abandoned airport of the Gymkhana: free roaming, garage, clock, bays, rings, pizza boxes, gate and football
for ( const [ id, def ] of tracks ) if ( def.stunt && ! def.airfield ) {

	// Donut School: practice, no clock, so neither time nor coming back to the start ends it
	const track = buildTrack( def ), { home, rings } = track.stunt, start = track.at( track.startS );
	check( rings.length === 3 && Math.hypot( home.x - start.x, home.z - start.z ) < 0.1 && modeOf( def ) === 'gymkhana', `${ id }: not a Gymkhana` );
	const shift = ( back ) => {

		const c = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ), S = new Shift( track ), said = []; let way = 0, last;
		c.begin(); last = track.progress( c.where.s );
		for ( let i = 0; i < 60; i ++ ) { c.step( { x: 0, z: 0 } ); if ( S.step( c, STEP ) ) said.push( 'early' ); }
		for ( let t = 0; t < 120 && ! S.done; t += STEP ) {

			const left = track.length - way, input = drive( c, { nitro: false } );
			c.step( back && left < 60 ? { ...input, z: left < 4 ? - ( c.speed > 0.4 ) : c.speed > left / 3 ? - 1 : 0.3 } : back || way < 60 ? input : { x: 0, z: - ( c.speed > 0.4 ) } );
			const p = track.progress( c.where.s ), d = p - last; way += d - track.length * Math.round( d / track.length ); last = p;
			const w = S.step( c, STEP ); if ( w ) said.push( w );

		}
		return said.join();

	};
	check( ! def.stunt.time && ! def.medals && shift( true ) === 'go', `${ id }: once around and back to the start ends the practice` );
	check( shift( false ) === 'go', `${ id }: there is a clock` );
	const s = new Style( () => {} ), c = new Car( track );
	check( [ 1, 2, 3 ].every( ( n ) => n && s.fade( c, 'x' ) === 1 ), `${ id }: repeating something wears off while practising` );

}

// Driver's view: right side up, ahead of the driver and above the road for every vehicle, and a fall is seen from outside
if ( tracks.some( ( [ id ] ) => id === 'kringelschule' ) ) {

	const track = buildTrack( TRACKS.kringelschule ), style = new Style( () => {} );
	check( Object.keys( COCKPIT.eyes ).every( ( id ) => VEHICLES[ id ] ), 'Driver\'s view: eyes for a vehicle that does not exist' );
	for ( const id in VEHICLES ) {

		const model = buildCar( id ), car = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ), springs = new Suspension( VEHICLES[ id ].trailer ), camera = new PerspectiveCamera( 60, 1.5, 0.1, 900 ), chase = new Chase( camera );
		let bad = 0, at;
		const frame = ( inside ) => { at = pose( car, model, springs, STEP, 1, chase.snap ); chase.follow( car, at, style, 0, STEP ); if ( inside ) chase.ride( model, id, car, 0, STEP, false ); camera.updateMatrixWorld(); };
		car.begin();
		for ( let i = 0; i < 500; i ++ ) {

			car.step( { x: i > 200 ? Math.sin( i / 25 ) : 0, z: 1 } ); springs.step( car, STEP ); frame( true );
			const m = camera.matrixWorld.elements, ahead = - m[ 8 ] * Math.sin( car.yaw ) - m[ 10 ] * Math.cos( car.yaw ), high = camera.position.y - at.y, far = Math.hypot( camera.position.x - at.x, camera.position.z - at.z );
			if ( ! ( ahead > 0.7 && m[ 5 ] > 0.8 && high > 0.4 && high < 2 && far < 1.8 ) ) bad ++;

		}
		check( ! bad, `Driver's view, ${ id }: wrong in ${ bad } frames` );
		car.falling = 0.1; frame( false );
		check( Math.hypot( camera.position.x - at.x, camera.position.z - at.z ) > 3, `Driver's view, ${ id }: a fall is seen from inside the car` );

	}

}

// Driving aids are for races only: everywhere else they hand on what the player does, untouched
for ( const [ id, def ] of tracks ) {

	const race = modeOf( def ) === 'race', track = buildTrack( def ), car = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ), aid = new Assist( 1, 1, 1 ); let same = 0;
	car.begin();
	for ( let i = 0; i < 300; i ++ ) { const input = { x: Math.sin( i / 20 ), z: 1, nitro: i > 200 }, got = aid.help( car, input, STEP ); if ( got === input && ! aid.nudged && ! aid.snuffed && ! aid.eased && ! aid.braked ) same ++; car.step( got ); }
	check( race ? same < 300 : same === 300, `${ id }: driving aids ${ race ? 'do nothing' : 'step in' }` );

}

const racing = Object.keys( TRACKS ).filter( ( id ) => modeOf( TRACKS[ id ] ) === 'race' && !TRACKS[id].loops );
for ( const [ id ] of tracks ) if ( racing.includes( id ) ) wheelsRace( check, id, racing.indexOf( id ), racing.length );

for ( const [ id, def ] of tracks ) if ( def.airfield ) {

	wheelsOut( check ); wheelsSpin( check ); wheelsCrash(check);
	wheelsAll( check, third( 2 ) );
	const track = buildTrack( def ), [ x0, x1, z0, z1 ] = def.airfield.fence, { home, bays, rings, kickers, pitch } = track.stunt;
	const room = ( x, z ) => Math.min( ...track.solids.map( ( o ) => { const [ u, v ] = seenFrom( o, x, z ); return Math.hypot( Math.max( 0, Math.abs( u ) - o.w / 2 ), Math.max( 0, Math.abs( v ) - o.l / 2 ) ); } ) );
	for ( const p of track.samples ) if ( ! p.sec ) check( room( p.x, p.z ) > p.h - 0.01, `${ id }: something solid on the road at ${ p.s.toFixed( 0 ) }` );
	bays.forEach( ( b, i ) => check( room( b.x, b.z ) > 3, `${ id }: bay ${ i } is blocked` ) );
	rings.forEach( ( r, i ) => { for ( let a = 0; a < 6.3; a += 0.3 ) for ( const d of [ 0.45, 0.7 ] ) { const far = r.inner + ( r.outer - r.inner ) * d; check( room( r.x + Math.sin( a ) * far, r.z + Math.cos( a ) * far ) > 1.3, `${ id }: no way around ring ${ i } at ${ a.toFixed( 1 ) }` ); } } );

	const make = ( vid = 'buggy' ) => { const c = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ); c.begin(); return c; };
	// Drives to one point after the other. each( car ) after every step
	const go = ( car, points, more = {}, each = () => {} ) => {

		const out = { hit: 0, far: - Infinity, jump: 0 };
		for ( const [ x, z ] of points ) for ( let t = 0; t < 20 && Math.hypot( x - car.x, z - car.z ) > 5; t += STEP ) {

			const at = [ car.x, car.z ];
			car.step( { x: clamp( - 2.5 * wrap( Math.atan2( x - car.x, z - car.z ) - car.yaw ) ), z: 1, nitro: false, ...more } );
			each( car );
			out.hit = Math.max( out.hit, car.hit ); out.jump = Math.max( out.jump, Math.hypot( car.x - at[ 0 ], car.z - at[ 1 ] ) );
			out.far = Math.max( out.far, x0 - car.x, car.x - x1, z0 - car.z, car.z - z1 );

		}

		return out;

	};

	// Anywhere goes, nobody is put back; the fence holds
	const start = track.at( track.startS ), far = track.at( track.startS + 330 ), c0 = make();
	c0.placeAt( track.startS + 10 );
	const cut = go( c0, [ offset( track.at( track.startS + 30 ), - 20 ), [ 28, 55 ], [ far.x, far.z ] ] );   // around the ramp, its flanks are solid
	check( cut.jump < 1 && Math.hypot( c0.x - far.x, c0.z - far.z ) < 6, `${ id }: no free roaming, jumped ${ cut.jump.toFixed( 1 ) } m` );
	for ( const [ x, z ] of [ [ x0 - 90, start.z - 40 ], [ x1 + 90, 20 ], [ start.x + 90, z0 - 90 ], [ start.x + 60, z1 + 90 ] ] ) for ( const vid of [ 'buggy', 'grandprix' ] ) {

		const c = make( vid ); c.placeAt( track.startS + 10 );
		check( go( c, [ [ x, z ] ], { nitro: true } ).far < 0, `${ id }: ${ vid } gets through the fence` );

	}

	// Out of the garage and back in: the clock starts at the gate, warns once, and wants you home
	const shift = ( back, time ) => {

		const c = make(), S = new Shift( track ), said = [], tick = ( car ) => { const w = S.step( car, STEP ); if ( w ) said.push( w ); };
		for ( let i = 0; i < 120; i ++ ) { c.step( { x: 0, z: 0 } ); tick( c ); }
		check( ! said.length && S.left === track.stunt.time, `${ id }: the clock runs in the garage` );
		const out = go( c, [ [ home.x - 45, home.z ] ], {}, tick );
		check( out.hit < 1 && said.join() === 'go', `${ id }: leaving the garage, impact ${ out.hit.toFixed( 1 ) }, ${ said }` );
		if ( time ) S.left = time;
		if ( back ) { c.put( { x: home.x - 40, y: 0, z: home.z, yaw: home.yaw + Math.PI, s: c.where.s } ); go( c, [ [ home.x - 2, home.z ] ], { z: 0.4 }, tick ); }
		for ( let i = 0; i < 40 / STEP && ! S.done; i ++ ) { c.step( { x: 0, z: c.speed > 0.4 && back ? - 1 : 0 } ); tick( c ); }
		return said.join();

	};
	check( shift( true ) === 'go,home', `${ id }: coming home early: ${ shift( true ) }` );
	check( shift( false, 31 ) === 'go,warn,late', `${ id }: staying away: ${ shift( false, 31 ) }` );

	// The free-standing ramps throw every vehicle into the air
	for ( const vid in VEHICLES ) for ( const k of kickers ) {

		const c = make( vid ); let air = 0;
		c.put( { x: k.x - Math.sin( k.yaw ) * 45, y: 0, z: k.z - Math.cos( k.yaw ) * 45, yaw: k.yaw, s: c.where.s } );
		for ( let t = 0; t < 7; t += STEP ) { c.step( { x: 0, z: 1 } ); air = Math.max( air, c.airTime ); }
		check( air > 0.35, `${ id }: ${ vid } does not take off from the ramp, ${ air.toFixed( 2 ) } s` );

	}

	// A second helping pays less
	const stale = ( n ) => { const s = new Style( () => {} ), c = make(); let v; for ( let i = 0; i < n; i ++ ) v = s.fade( c, 'x' ); return v; };
	check( stale( 1 ) === 1 && stale( 2 ) === 0.5 && Math.abs( stale( 3 ) - 1 / 3 ) < 1e-9, `${ id }: repeating a stunt does not wear off` );

	// Pizza boxes: burst on the first hit, stay solid after that, and are stacked up again for the next run
	const B = track.branches.find( ( b ) => b.def.secret ), wall = B.base + B.mouth[ 0 ] + 7, p = make( 'muscle' ), moved = ( from ) => p.cartons.filter( ( b, i ) => Math.hypot( b.position[ 0 ] - from[ i ][ 0 ], b.position[ 2 ] - from[ i ][ 1 ] ) > 0.5 ).length, spots = () => p.cartons.map( ( b ) => [ b.position[ 0 ], b.position[ 2 ] ] );
	const stack = spots();
	for ( let i = 0; i < 120; i ++ ) p.step( { x: 0, z: 0 } );
	check( ! moved( stack ), `${ id }: the pizza boxes do not stand still` );
	p.placeAt( wall - 25 ); for ( let i = 0; i < 300; i ++ ) p.step( { x: 0, z: p.where.s < wall + 15 ? 1 : - 1 } );
	check( moved( stack ) > p.cartons.length / 2 && p.cartons.every( ( b ) => b.position[ 1 ] > 0.2 ), `${ id }: only ${ moved( stack ) } pizza boxes fly` );
	const lying = spots(), one = p.cartons.map( ( b ) => b.position ).filter( ( q ) => q[ 1 ] < 0.9 && room( q[ 0 ], q[ 2 ] ) > 9 )[ 0 ];
	if ( check( one, `${ id }: no pizza box in the open` ), one ) { p.put( { x: one[ 0 ] - 7, y: 0, z: one[ 2 ], yaw: Math.PI / 2, s: p.where.s } ); for ( let i = 0; i < 90; i ++ ) p.step( { x: 0, z: 1 } ); check( moved( lying ) > 0, `${ id }: pizza boxes are not solid any more` ); }
	p.begin(); check( ! moved( stack ), `${ id }: pizza boxes are not stacked up again` );

	// Gate: pushed open when slow, torn off when fast, for every vehicle; the points for a trip straight there
	for ( const vid in VEHICLES ) for ( const fast of [ false, true ] ) {

		const c = make( vid ), feats = [], ram = ( car ) => feats.push( ...car.soccer.feats.map( ( f ) => ( { ...f } ) ) );
		c.put( { x: pitch.gate.x + 1, y: 0, z: pitch.gate.z - ( fast ? 60 : 8 ), yaw: 0, s: c.where.s } );
		for ( let t = 0; t < 7 && c.z < pitch.gate.z + 8; t += STEP ) { c.step( { x: 0, z: fast || c.speed < 8 ? 1 : 0, nitro: fast } ); ram( c ); }
		check( feats.length === 1 && feats[ 0 ].torn === fast && c.z > pitch.gate.z + 7, `${ id }: ${ vid } at the gate, ${ fast ? 'fast' : 'slow' }: ${ JSON.stringify( feats ) }, ${ ( c.z - pitch.gate.z ).toFixed( 1 ) } m behind it` );
		c.begin(); check( ! c.soccer.opened && c.soccer.wings.every( ( w ) => ! w.body && ! w.a ), `${ id }: the gate is not hung up again` );

	}

	check( SOCCER.points.torn + SOCCER.points.goal > def.medals[ 1 ], `${ id }: gate and goal alone are not worth the trip` );

	// On the pitch the nearest road is the salami: the camera must not end up in there
	{ const c = make(), camera = new PerspectiveCamera( 60, 1.5, 0.1, 900 ), chase = new Chase( camera ); c.put( { x: pitch.x, y: 0, z: pitch.z, yaw: 0, s: c.where.s } ); chase.follow( c, { x: c.x, y: 0, z: c.z, yaw: 0 }, { spin: 0, orbit: 0 }, 0, STEP ); const d = Math.hypot( camera.position.x - c.x, camera.position.z - c.z ); check( d < 9, `${ id }: camera ${ d.toFixed( 0 ) } m away on the football pitch` ); }

	// What a goal pays: pushed over the line, shot from afar, and off the flank in a drift
	{

		// All from the kick-off spot; the shots are one hit at speed, nose or flank first
		const shoot = ( how, speed ) => {

			const c = make(), got = [], st = new Style( ( k, d ) => { if ( k === 'goal' ) got.push( { ...d } ); } ), { body } = c.soccer;
			c.put( { x: pitch.x + ( how === 'side' ? 1.4 : 4 ), y: 0, z: pitch.z, yaw: how === 'side' ? 0 : - Math.PI / 2, s: c.where.s } );
			c.nudge( 0, 0, - speed, 0 );
			for ( let t = 0, hit = false; t < 9 && ! got.length; t += STEP ) {

				const [ x, , z ] = body.position, e = wrap( Math.atan2( x - 1 - c.x, z + ( z - pitch.z ) * 0.5 - c.z ) - c.yaw );
				c.step( how === 'push' ? { x: clamp( - e * 2.5 ), z: c.speed > 13 ? 0 : 1 } : { x: 0, z: hit && how === 'nose' && c.speed > 1 ? - 1 : 0 } );
				hit ||= c.touching.shoved === body; st.step( c, 0, STEP );

			}
			return { ...got[ 0 ], points: st.points };

		};
		const push = shoot( 'push', 0 ), shot = shoot( 'nose', 22 ), side = shoot( 'side', 16 );
		console.log( `  Goals: pushed ${ push.points } (${ push.roll?.toFixed( 0 ) } m), shot ${ shot.points } (${ shot.roll?.toFixed( 0 ) } m), off the flank ${ side.points } (${ side.roll?.toFixed( 0 ) } m)` );
		check( push.roll < 5 && ! push.flank && shot.roll > 10 && ! shot.flank && shot.points > push.points * 1.3, `${ id }: a shot from afar pays no more than a push` );
		check( side.flank && side.points > shot.points * 1.8, `${ id }: a goal off the flank pays no more than one with the nose` );

	}

	// Football: off the pitch it comes back to the spot
	const kick = make(), ball = kick.soccer.body, out = [];
	ball.position[ 0 ] = pitch.x; kick.soccer.physics = kick;
	kick.put( { x: pitch.x, y: 0, z: pitch.z - 6, yaw: 0, s: kick.where.s } );
	for ( let t = 0; t < 14 && ! out.length; t += STEP ) { kick.step( { x: 0, z: kick.z < pitch.z + 6 ? 1 : - ( kick.speed > 1 ) } ); out.push( ...kick.soccer.feats.map( ( f ) => f.kind ) ); }
	check( out.join() === 'out' && Math.hypot( ball.position[ 0 ] - pitch.x, ball.position[ 2 ] - pitch.z ) < 0.1, `${ id }: ball off the pitch: ${ out }, ${ ball.position.map( ( v ) => v.toFixed( 1 ) ) }` );

}

// Sherbet strips and decks: the jump to the secret deck needs nitro whatever the car, the spiral can be driven
// to the top, and whoever slips off it lands on the road below
if ( tracks.some( ( [ id ] ) => id === 'brausewirbel' ) ) {

	const track = buildTrack( TRACKS.brausewirbel ), [ ramp, cloud, spiral, wall ] = track.decks, from = track.onLeg( { leg: 0, at: 0.728 } );
	const make = ( vid, s, side = 0 ) => { const c = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ); c.placeAt( s, side ); return c; };
	const aim = ( c, x, z ) => clamp( - 3 * wrap( Math.atan2( x - c.x, z - c.z ) - c.yaw + c.slip * 0.3 ) );
	check( track.pads.every( ( p ) => Math.abs( p.side ) + p.width / 2 < track.halfAt( p.s ) + 0.01 ), 'Strips: one sticks out over the edge' );
	check( new Loot( track ).items.filter( ( q ) => track.pads.some( ( p ) => Math.abs( p.s - q.s ) < p.length / 2 ) && q.kind === 'coin' ).length >= track.pads.length * 2, 'Strips: coins are missing' );
	for ( const vid of Object.keys( VEHICLES ) ) for ( const hot of [ false, true ] ) {

		if ( ! VEHICLES[ vid ].set.nitroTime && VEHICLES[ vid ].set.nitroTime !== undefined ) continue;   // no tank, needs a rocket
		const car = make( vid, from, - 9 );
		let lip = false, on = null, end = false;
		car.nitro = 1;
		for ( let t = 0; t < 40 && ! end; t += STEP ) {

			const p = car.where.deck === cloud.n && track.at( track.ahead( car.where.s, 3 + car.speed * 0.45 ) );
			car.step( { x: p ? aim( car, p.x, p.z ) : aim( car, car.x + 10, - 9 ), z: p && car.speed > 19 ? - 1 : 1, nitro: hot && car.where.deck === ramp.n } );
			lip ||= car.where.deck === ramp.n && car.dash;
			if ( lip && on === null && car.landed ) on = car.where.deck ?? ( car.where.road ? 'road' : 'out' );
			end = car.event === 'fall' || ( on !== null && car.grounded && car.where.deck === undefined );

		}

		check( on === ( hot ? cloud.n : 'road' ) && ! car.falling && car.where.road, `${ vid }: ${ hot ? 'with' : 'without' } nitro the jump ends on ${ on }${ car.falling ? ', and then beside the road' : '' }` );

	}

	for ( const [ vid, pace ] of [ [ 'buggy', 15 ], [ 'ape', 17 ], [ 'kirsche', 15 ], [ 'elfer', 17 ], [ 'gliederzug', 15 ] ] ) {

		const car = make( vid, spiral.a - 40 ), springs = new Suspension( VEHICLES[ vid ].trailer );
		let far = 0, strips = 0, time = 0;
		for ( ; time < 70 && ! car.falling && ! ( far && car.where.deck === undefined && car.grounded ); time += STEP ) {

			const p = track.at( track.ahead( car.where.s, 2.5 + car.speed * 0.32, [ false, false, true ] ) ), high = car.where.s - spiral.base > spiral.wall;
			car.step( { x: aim( car, p.x, p.z ), z: high || car.speed < pace ? 1 : car.speed > pace + 2 ? - 1 : 0, nitro: false } );
			springs.step( car, STEP );
			if ( car.dashed ) strips ++;
			if ( car.where.deck === spiral.n ) { far = Math.max( far, car.where.s - spiral.base ); if ( springs.trailer?.at ) check( springs.trailer.y > car.y - 4, `${ vid }: the trailer hangs through the spiral` ); }

		}

		check( far > spiral.len - 45 && strips > 5 && car.where.road && ! car.falling && track.progress( car.where.s ) < track.startS, `Spiral, ${ vid }: only ${ far.toFixed() } of ${ spiral.len.toFixed() } m, ${ strips } strips` );

	}

	// Slipping off half way up
	for ( const u of [ 130, 200, 270 ] ) {

		const car = make( 'buggy', spiral.base + u ), high = car.y;
		for ( let t = 0; t < 8 && ! ( car.where.deck === undefined && car.grounded ); t += STEP ) car.step( { x: 0, z: 1, nitro: false } );
		check( car.where.deck === undefined && car.where.road && car.y < 1 && high > 5, `Spiral: slipping off at ${ u } m ends at ${ car.x.toFixed() }, ${ car.y.toFixed( 1 ) }, ${ car.z.toFixed() }` );

	}

	// The banked spiral: hit the foot at a moderate pace, then flat out to the top with every vehicle, high up on the wall, without losing the surface for a single step
	for ( const vid of Object.keys( VEHICLES ) ) {

		const car = make( vid, wall.a - 30 ), slow = VEHICLES[ vid ].set?.topSpeed < 110;   // the slowest one crawls up below the strips
		let far = 0, high = 0, lost = 0, strips = 0;   // at the very foot road and deck are level, that does not count
		for ( let t = 0; t < ( slow ? 140 : 70 ) && ! car.falling && ! ( far > 60 && car.where.deck === undefined && car.grounded && car.y < 1 ); t += STEP ) {

			const p = track.at( track.ahead( car.where.s, 2.5 + car.speed * 0.32, [ false, false, false, true ] ) );
			const up = car.where.deck === wall.n && car.where.s - wall.base > 75;
			car.step( { x: aim( car, p.x, p.z ), z: up || car.speed < 18 ? 1 : car.speed > 20 ? - 1 : 0, nitro: false } );
			if ( car.dashed ) strips ++;
			if ( car.where.deck === wall.n ) { far = Math.max( far, car.where.s - wall.base ); high = Math.max( high, car.where.bank || 0 ); } else if ( far > 60 && far < wall.len - 8 ) lost ++;

		}

		check( far > wall.len - 8 && high > ( slow ? 0.3 : 1.1 ) && ! lost && ( slow || strips > 3 ) && car.where.road && ! car.falling, `Wall, ${ vid }: ${ far.toFixed() } of ${ wall.len.toFixed() } m, ${ strips } strips, off it for ${ lost } steps` );

	}

	// From the side the foot of the spiral is solid, and against the arrows a strip does nothing
	for ( const D of [ spiral, wall ] ) for ( const from of [ - 1, 1 ] ) {

		const foot = track.wedges.find( ( w ) => w.h > 2 && track.samples.slice( D.i0, D.i1 ).some( ( p ) => p.y < 4 && Math.hypot( p.x - w.x, p.z - w.z ) < 0.8 ) );
		const ram = make( 'buggy', 100 ), nx = Math.cos( foot.yaw ) * from, nz = - Math.sin( foot.yaw ) * from, x = foot.x + nx * 11, z = foot.z + nz * 11;
		let near = 99;
		ram.put( { x, y: 0, z, yaw: Math.atan2( - nx, - nz ), s: 0 }, track.locate( x, z ).index );
		for ( let t = 0; t < 3; t += STEP ) { ram.step( { x: 0, z: 1, nitro: false } ); near = Math.min( near, ( ram.x - foot.x ) * nx + ( ram.z - foot.z ) * nz ); }
		check( near > foot.w / 2 && near < 9 && ram.y < 1, `${ D.name }: drove into its foot, to ${ near.toFixed( 1 ) } m from the middle` );

	}

	const pad = track.pads[ 0 ], [ along, against ] = [ 0, Math.PI ].map( ( turn ) => { const c = make( 'ape', pad.s, pad.side ); c.yaw += turn; let top = 0; for ( let t = 0; t < 0.7; t += STEP ) { c.step( { x: 0, z: 1, nitro: false } ); top = Math.max( top, c.speed ); } return top; } );
	check( along > 15 && against < 8, `Strip: ${ along.toFixed( 1 ) } m/s with the arrows, ${ against.toFixed( 1 ) } against them` );

}

// In the hollow salami the camera stays inside and keeps the car in view, also behind long and tall vehicles
if ( tracks.some( ( [ id ] ) => id === 'gymkhana' ) ) for ( const vid of [ 'buggy', 'zitrusbus', 'sattelzug', 'gliederzug' ] ) for ( const wild of [ false, true ] ) {

	const track = buildTrack( TRACKS.gymkhana ), B = track.branches.find( ( b ) => b.def.secret ), [ from, to ] = salami( B ), car = Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), { route: [ true ] } );
	const model = buildCar( vid ), springs = new Suspension( VEHICLES[ vid ].trailer ), camera = new PerspectiveCamera( 60, 1.5, 0.1, 900 ), chase = new Chase( camera ), calm = { spin: 0, orbit: 0 }, v = new Vector3(), was = new Vector3();
	let out = 0, lost = 0, jump = 0, seen = 0;
	car.placeAt( from - 25 );
	for ( let t = 0; t < 30 && car.where.s < to + 15 && car.where.s > FAR; t += STEP ) {

		const input = drive( car, { courage: 10, nitro: true } );
		if ( wild ) input.x = clamp( input.x + Math.sin( t * 3 ) * 0.7 );
		car.step( input ); springs.step( car, STEP );
		chase.follow( car, pose( car, model, springs, STEP, 1, false ), calm, model.flare, STEP );
		camera.updateMatrixWorld();
		const g = track.locate( camera.position.x, camera.position.z, track.indexAt( Math.max( B.base, car.where.s - 9 ) ) );
		if ( g.s > from && g.s < to ) { seen ++; out = Math.max( out, Math.hypot( g.side, ( camera.position.y - g.y - SPICE.axis ) / SPICE.squash ) ); }
		v.set( car.x, car.y + 0.5, car.z ).project( camera ); lost = Math.max( lost, Math.abs( v.x ), Math.abs( v.y ) );
		if ( t > 0.5 ) jump = Math.max( jump, camera.position.distanceTo( was ) ); was.copy( camera.position );

	}
	check( seen > 100 && out < SPICE.tube - 1 && lost < 0.8 && jump < 1.5, `Camera in the salami, ${ vid }${ wild ? ' swerving' : '' }: ${ out.toFixed( 1 ) } m from the middle, car at ${ lost.toFixed( 2 ) } of the screen, jumps ${ jump.toFixed( 2 ) } m, ${ seen } steps` );

}

// Squeezed against the guard rail by others, a car stays on the road
for ( const kick of [ 0, 3 ] ) {

	const car = new Car( buildTrack( TRACKS.zuckerschleife ), setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull );
	car.placeAt( car.track.startS + 5, 4 );
	let over = - 9;
	for ( let i = 0; i < 120; i ++ ) { const x = - Math.cos( car.where.yaw ), z = Math.sin( car.where.yaw ); car.nudge( x * 0.1, z * 0.1, x * kick, z * kick ); car.step( { x: 0, z: 0.5, nitro: false } ); over = Math.max( over, car.where.side - car.where.half ); }
	check( over < 0.1, `Car is squeezed through the guard rail, ${ over.toFixed( 2 ) } m` );

}

// The jet engine: spools up slowly, still pushes after lifting off and in the air, the brake cuts it
{

	const car = new Car( buildTrack( TRACKS.zuckerschleife ), setupValues( VEHICLES.duese.set, 'original' ), VEHICLES.duese.hull ), run = ( time, z ) => { for ( let t = 0; t < time; t += STEP ) car.step( { x: 0, z, nitro: false } ); return car.spool; };
	check( run( 0.2, 1 ) < 0.35 && run( 2, 1 ) > 0.9, 'Jet engine: spools up wrongly' );
	check( run( 0.2, 0 ) > 0.5 && run( 0.3, - 1 ) < 0.1, 'Jet engine: does not run down, or not when braking' );
	const plain = new Car( buildTrack( TRACKS.zuckerschleife ), { ...setupValues( VEHICLES.duese.set, 'original' ), thrust: 0 } );
	car.placeAt( car.track.startS ); for ( let t = 0; t < 1.5; t += STEP ) for ( const c of [ car, plain ] ) c.step( { x: 0, z: 1, nitro: false } );
	check( car.speed > plain.speed * 1.1, `Jet engine: hardly pushes, ${ car.speed.toFixed( 1 ) } instead of ${ plain.speed.toFixed( 1 ) } m/s` );
	check( buildCar( 'duese' ).fans.length === 1 && buildCar( 'buggy' ).fans.length === 0, 'Jet engine: fan is missing' );

}

// The truck: slower than the bus, twice the nitro, a trailer that folds up, straightens and pushes
{

	const bus = VEHICLES.zitrusbus.set, rig = VEHICLES.sattelzug, track = buildTrack( TRACKS.kringelschule );
	check( rig.set.nitroTime === bus.nitroTime * 2 && rig.set.topSpeed < bus.topSpeed && rig.set.accel < bus.accel, 'Truck: tank or speed do not match the bus' );
	const m = buildCar( 'sattelzug' ), axles = ( towed ) => new Set( m.wheels.filter( ( w ) => w.towed === towed ).map( ( w ) => w.hub.position.z ) ).size;
	check( axles( false ) === 2 && axles( true ) === 2, 'Truck: wrong number of axles' );

	const car = new Car( track, setupValues( rig.set, 'original' ), rig.hull ), sp = new Suspension( rig.trailer ), T = sp.trailer, bend = () => Math.abs( wrap( T.yaw - car.yaw ) );
	const run = ( time, input ) => { let most = 0; for ( let t = 0; t < time; t += STEP ) { car.step( input ); sp.step( car, STEP ); most = Math.max( most, bend() ); } return most; };
	car.placeAt( track.arenas[ 0 ].s - 10 );
	run( 0.5, { x: 0, z: 1 } ); check( bend() < 0.02, 'Trailer does not run straight' );
	const most = run( 5, { x: 1, z: 1 } );   // in the end it is flung straight outwards
	check( most <= 1.36 && most > 0.3, `Trailer does not bend in a donut: ${ most.toFixed( 2 ) }` );
	car.placeAt( track.startS + 5 ); sp.reset(); run( 0.1, { x: 0, z: 0 } ); T.yaw += 0.15;
	check( run( 4, { x: 0, z: - 1 } ) > 0.6 && bend() <= 1.36, `Trailer does not jackknife in reverse: ${ bend().toFixed( 2 ) }` );

	// The convoy: two joints, both bend and stay within their limits, also in reverse
	const road = buildCar( 'gliederzug' ), wheels = ( towed ) => road.wheels.filter( ( w ) => w.towed === towed ).length;
	check( wheels( false ) === 4 && wheels( true ) === 6 && road.trailer.next, 'Convoy: wrong number of axles or joints' );
	const lorry = new Car( track, setupValues( VEHICLES.gliederzug.set, 'original' ), VEHICLES.gliederzug.hull ), rope = new Suspension( VEHICLES.gliederzug.trailer ), [ bar, box ] = rope.trailer.links();
	for ( const input of [ { x: 1, z: 1 }, { x: 0.2, z: - 1 } ] ) {

		const most = [ 0, 0 ];
		lorry.placeAt( track.arenas[ 0 ].s - 10 ); rope.reset();
		for ( let t = 0; t < 6; t += STEP ) { lorry.step( input ); rope.step( lorry, STEP ); [ [ bar, lorry ], [ box, bar ] ].forEach( ( [ a, b ], i ) => { most[ i ] = Math.max( most[ i ], Math.abs( wrap( a.yaw - b.yaw ) ) ); } ); }
		check( most[ 0 ] > 0.3 && most[ 0 ] < 1.51 && most[ 1 ] > 0.3 && most[ 1 ] < 1.51, `Convoy bends wrongly: ${ most.map( ( v ) => v.toFixed( 2 ) ) }` );

	}

	for ( const field of [ [ 'sattelzug', 'buggy', 'sattelzug', 'sattelzug' ], [ 'gliederzug', 'gliederzug', 'gliederzug', 'gliederzug' ] ] ) {

		const grid = new Race( buildTrack( TRACKS.eisgipfel ), field.map( ( vehicle ) => ( { vehicle, human: true } ) ) ), was = grid.racers.map( ( { car: c } ) => [ c.x, c.z ] );
		for ( const r of grid.racers ) r.springs.step( r.car, STEP );
		for ( let i = 0; i < 4; i ++ ) for ( let j = i + 1; j < 4; j ++ ) grid.bump( grid.racers[ i ], grid.racers[ j ] );
		check( grid.racers.every( ( { car: c }, i ) => Math.hypot( c.x - was[ i ][ 0 ], c.z - was[ i ][ 1 ] ) < 1e-9 ), `${ field[ 0 ] }s touch on the starting grid` );

	}

	const race = new Race( buildTrack( TRACKS.zuckerschleife ), [ 'sattelzug', 'buggy', 'sattelzug', 'sattelzug' ].map( ( vehicle ) => ( { vehicle, human: true } ) ) ), [ a, k ] = race.racers;
	for ( const r of race.racers ) r.springs.step( r.car, STEP );
	let bumped = 0; race.on = ( kind ) => { if ( kind === 'bump' ) bumped ++; };
	const spots = race.racers.map( ( r ) => [ r.car.x, r.car.z ] );
	for ( let i = 0; i < 4; i ++ ) for ( let j = i + 1; j < 4; j ++ ) race.bump( race.racers[ i ], race.racers[ j ] );
	check( race.racers.every( ( r, i ) => Math.hypot( r.car.x - spots[ i ][ 0 ], r.car.z - spots[ i ][ 1 ] ) < 1e-9 ), 'Trucks touch on the starting grid' );
	const t = a.springs.trailer; k.car.nudge( t.x - k.car.x + Math.cos( t.yaw ) * 1.1, t.z - k.car.z - Math.sin( t.yaw ) * 1.1, - Math.cos( t.yaw ) * 6, Math.sin( t.yaw ) * 6 );
	race.bump( a, k ); check( bumped === 2, 'Buggy drives through the trailer' );

}

console.log( failed ? `\n${ failed } errors` : '\nAll good' );
process.exit( failed ? 1 : 0 );
