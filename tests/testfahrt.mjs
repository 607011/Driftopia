// Test driver: drives every vehicle over every track without a browser and checks
// that it arrives, does not get stuck and does not fall off. Usage: npm test
// Only certain tracks: npm test -- eisgipfel pikespeak
import { TRACKS, buildTrack, FAR } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { Vector3 } from 'three';
import { TUNING, WOBBLE, setupValues, Suspension } from '../js/setup.js';
import { VEHICLES, buildCar } from '../js/cars.js';
import { pose, wobble } from '../js/view.js';
import { Style, STYLE } from '../js/style.js';
import { GateView } from '../js/gates.js';
import { drive, lane } from '../js/driver.js';
import { Rumble, edgeAt } from '../js/rumble.js';
import { Badges, BADGES } from '../js/badges.js';
import { Race, LEVELS } from '../js/race.js';
import { Loot } from '../js/loot.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const only = process.argv.slice( 2 ), tracks = Object.entries( TRACKS ).filter( ( [ id ] ) => ! only.length || only.includes( id ) );
if ( only.some( ( id ) => ! TRACKS[ id ] ) ) throw new Error( `Unknown track, available: ${ Object.keys( TRACKS ).join( ', ' ) }` );
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  ERROR:', text ); } };

// How far a car may be beyond the edge: a bit more at a crash cushion, its flank lies next to the road
const slack = ( track, car, usual ) => track.noses.some( ( n ) => Math.hypot( n.x - car.x, n.z - car.z ) < 5 ) ? 0.6 : usual;

function lapTime( track, courage, nitro, vid, route = [] ) {

	const car = Object.assign( new Car( track ), { route } ), goal = track.open ? track.finishS - track.startS : track.length;
	const out = { time: 0, top: 0, stuck: 0, falls: 0, sunk: 0, outside: 0, taken: new Set() }, style = new Style( () => {} ), loot = new Loot( track );
	const model = buildCar( vid ), springs = new Suspension(), v = new Vector3();
	let progress = - 6, last = track.progress( car.where.s );
	while ( progress < goal && out.time < ( track.branches.length ? 340 : 300 ) ) {

		car.step( drive( car, { courage, nitro } ) );
		loot.tick( STEP ); loot.collect( car, style );
		springs.step( car, STEP );
		pose( car, model, springs, STEP, 1, false );
		if ( car.grounded && car.where.road ) {

			// Does the visible car dip into the road?
			model.root.updateMatrixWorld( true );
			for ( const [ points, part ] of [ [ model.feet, model.root ], [ model.soles, model.body ] ] ) for ( const p of points ) {

				const g = track.ground( v.copy( p ).applyMatrix4( part.matrixWorld ).x, v.z, car.where.index );
				if ( g.road ) out.sunk = Math.max( out.sunk, g.y - v.y );

			}

		}

		if ( car.where.s >= FAR && car.where.s % FAR > 60 && car.where.s % FAR < 100 ) out.taken.add( Math.round( car.where.s / FAR ) - 1 );
		if ( Math.abs( car.where.side ) > car.where.half + slack( track, car, 0.3 ) && car.where.road ) out.outside ++;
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

for ( const [ id, def ] of tracks ) {

	const track = buildTrack( def );
	console.log( `\n${ def.name }: ${ Math.round( track.length ) } m` );

	let gap = Infinity;
	for ( const a of track.samples ) for ( const b of track.samples ) {

		let d = Math.abs( track.progress( a.s ) - track.progress( b.s ) );
		if ( ! track.open ) d = Math.min( d, track.length - d );
		if ( d > 45 && Math.abs( a.y - b.y ) < 5.5 ) gap = Math.min( gap, Math.hypot( a.x - b.x, a.z - b.z ) - a.h - b.h );

	}

	check( gap > 3, `Lanes are only ${ gap.toFixed( 1 ) } m apart` );

	// Bridge: place the car correctly on both levels at the crossing, with enough room for camera and bus
	if ( track.bridge ) {

		const mid = ( track.bridge.s0 + track.bridge.s1 ) / 2, top = track.at( mid ), car = new Car( track );
		const low = track.samples.filter( ( p ) => Math.abs( p.s - mid ) > 60 ).reduce( ( a, b ) => Math.hypot( a.x - top.x, a.z - top.z ) < Math.hypot( b.x - top.x, b.z - top.z ) ? a : b );
		check( Math.hypot( low.x - top.x, low.z - top.z ) < 1 && top.y - low.y > 6.5, `Bridge on ${ id }: no clear passage in the middle` );
		for ( const p of [ top, low ] ) {

			car.placeAt( p.s );
			for ( let i = 0; i < 60; i ++ ) car.step( { x: 0, z: 0 } );
			check( Math.abs( car.y - 0.5 - p.y ) < 0.1 && Math.abs( car.where.s - p.s ) < 1, `Bridge on ${ id }: car lands on the wrong level` );

		}

	}

	if ( track.arenas.length ) for ( const [ vid, v ] of Object.entries( VEHICLES ) ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = track.arenas.map( ( a ) => donuts( track, a ) );
		console.log( `  ${ v.name.padEnd( 17 ) }Donuts: ${ r.map( ( n ) => `${ n.rock } rock, ${ n.spin } spin` ).join( ' | ' ) }` );
		const hot = donuts( track, track.arenas.at( - 1 ), undefined, true ), cold = r.at( - 1 ).boost;
		if ( TUNING.nitroTime ) check( hot.spin && hot.boost > 1.5 && hot.boost <= STYLE.donutNitro, `${ vid }: nitro donut earns no extra on ${ id }` );
		else check( hot.boost === 1, `${ vid }: nitro bonus without nitro on board on ${ id }` );
		check( cold === 1, `${ vid }: donut without nitro gets a nitro bonus on ${ id }` );
		console.log( `                 Nitro: ${ hot.spin } spins, up to ×${ hot.boost.toFixed( 1 ) }` );
		const narrow = track.arenas.map( ( a ) => donuts( track, a, a.rock + ( a.outer - a.rock ) * 0.2 ) );
		narrow.forEach( ( n, i ) => check( n.tight > r[ i ].tight && n.tight <= STYLE.donutTight, `${ vid }: tight donut earns no extra on ${ id } at area ${ i + 1 }` ) );
		r.forEach( ( n, i ) => check( n.rock + n.spin > 0, `${ vid } manages no donut on ${ id } at area ${ i + 1 }` ) );

	}

	// With forks: all the short ways once, all the long ways once
	const ways = track.branches.length ? [ true, false ].map( ( short ) => track.branches.map( ( B ) => !! B.def.short === short ) ) : [ [] ];
	for ( const [ vid, v ] of Object.entries( VEHICLES ) ) for ( const nitro of [ false, true ] ) for ( const route of ways ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = lapTime( track, 10, nitro, vid, route );
		console.log( `  ${ v.name.padEnd( 17 ) }${ nitro ? 'Nitro' : '     ' }  ${ r.time.toFixed( 1 ).padStart( 6 ) } s  max ${ Math.round( r.top ) } km/h  ${ r.points } points${ route.length ? `  ${ r.coins } coins, ${ track.branches.filter( ( B ) => route[ B.n ] ).map( ( B ) => B.name ).join( ' + ' ) }` : '' }` );
		check( track.branches.every( ( B ) => r.taken.has( B.n ) === !! route[ B.n ] ), `${ vid } takes the wrong road on ${ id }: ${ [ ...r.taken ] } instead of ${ route }` );
		check( ! track.branches.length || ! r.outside, `${ vid } breaks through the rail on ${ id }` );
		if ( track.branches.length && ! route[ 2 ] ) check( r.coins > 25, `${ vid } finds only ${ r.coins } coins on ${ id }` );
		check( r.arrived, `${ vid } does not arrive on ${ id }` );
		check( r.stuck < 120, `${ vid } gets stuck on ${ id }` );
		check( r.sunk < 0.05, `${ vid } sinks ${ Math.round( r.sunk * 100 ) } cm into the road on ${ id }` );
		check( r.falls === 0, `${ vid } falls off on ${ id }` );

	}

}

// Forks: a tight pack of four into every fork and every junction, nobody may end up behind the cushion
for ( const [ id, def ] of tracks ) {

	const track = buildTrack( def );
	let outside = 0, packs = 0;
	for ( const B of track.branches ) for ( const end of [ 0, 1 ] ) for ( let n = 0; n < 12; n ++ ) {

		const race = new Race( track, [ 'muscle', 'buggy', 'gruppeb', 'raid' ].map( ( vehicle ) => ( { vehicle, human: false } ) ), () => {}, n % LEVELS.length );
		race.wait = 0; packs ++;
		race.racers.forEach( ( { car }, i ) => car.placeAt( ( end ? i % 2 ? B.base + B.len : B.b : B.a + B.mouth[ 0 ] ) - B.mouth[ end ] - 45 - i * 2.5, i % 2 ? 1.5 : - 1.5 ) );
		while ( race.time < 12 ) { race.step(); for ( const { car } of race.racers ) if ( Math.abs( car.where.side ) > car.where.half + slack( track, car, 0.2 ) ) outside ++; }

	}

	if ( packs ) console.log( `\n${ def.name }: ${ packs } packs through the forks` );
	check( ! outside, `${ id }: car behind the crash cushion or the rail` );

}

// Levels: each one is clearly faster than the one before, on every track
console.log( '\nLevels of the computer drivers, buggy, muscle and gruppeb together' );
for ( const [ id, def ] of tracks ) {

	const track = buildTrack( def ), goal = track.open ? track.finishS : track.length + track.startS;
	const times = LEVELS.map( ( level ) => [ 'buggy', 'muscle', 'gruppeb' ].reduce( ( sum, vid ) => {

		const car = Object.assign( new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ) ), { route: track.branches.map( () => false ) } );
		let s = track.startS - 6, time = 0;
		while ( s < goal && time < 300 ) {

			const from = track.progress( car.where.s );
			car.step( drive( car, level ) );
			let d = track.progress( car.where.s ) - from;
			if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
			s += d; time += STEP;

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
for ( const [ id, def ] of tracks ) for ( const level of [ 0, 2, 4 ] ) for ( const field of [ [ 'buggy', 'muscle', 'kart', 'eiswagen' ], [ 'zitrusbus', 'formel', 'kart', 'grandprix' ], [ 'raid', 'gruppeb', 'buggy', 'muscle' ] ] ) {

	const track = buildTrack( def );
	let bumps = 0, falls = 0, resets = 0, outside = 0, seen = [];
	const race = new Race( track, field.map( ( vehicle ) => ( { vehicle, human: false } ) ), ( kind, r, d ) => {

		if ( kind === 'bump' ) bumps += 0.5;
		if ( kind === 'count' ) seen.push( d );
		if ( kind === 'go' ) seen.push( 0 );

	}, level );
	while ( race.finished < 4 && race.time < 420 ) {

		race.step();
		for ( const { car } of race.racers ) {

			if ( car.event === 'fall' ) falls ++;
			if ( car.event === 'respawn' ) resets ++;
			if ( ! track.open && Math.abs( car.where.side ) > car.where.half + slack( track, car, 0.2 ) ) outside ++;
			if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position is not a number' );

		}

	}

	const order = race.order();
	console.log( `  ${ def.name.padEnd( 17 ) }${ LEVELS[ level ].name.padEnd( 13 ) }${ order.map( ( r ) => `${ r.place }. ${ r.vehicle } ${ r.time.toFixed( 1 ) }` ).join( ', ' ) } | ${ Math.round( bumps ) } bumps, ${ falls } falls, ${ resets } resets` );
	check( race.finished === 4, `Race on ${ id }: only ${ race.finished } of 4 finished` );
	check( order.every( ( r, i ) => r.place === i + 1 && ( ! i || r.time >= order[ i - 1 ].time ) ), `Race on ${ id }: placing is wrong` );
	check( seen.join() === '3,2,1,0', `Wrong countdown: ${ seen }` );
	check( ! outside, `Race on ${ id }: car pushed through the guard rail` );

}

// Slalom: gates count once, on their line and between their poles; a miss starts the row afresh
for ( const [ id, def ] of tracks ) if ( def.gates ) {

	const track = buildTrack( def ), G = track.gates, seen = [], style = new Style( ( kind, d ) => { if ( kind === 'gate' ) seen.push( d ); } ), car = new Car( track );
	G.forEach( ( g, i ) => {

		check( Math.abs( g.side ) + g.half < track.halfAt( g.s ) - 0.5, `${ id }: gate ${ i } stands beyond the edge` );
		check( ! track.features.some( ( f ) => g.s > f.s0 - 2 && g.s < f.s1 + 2 ), `${ id }: gate ${ i } stands on a ramp or hump` );
		check( ! i || g.s - G[ i - 1 ].s > 30, `${ id }: gate ${ i } is too close to the one before` );

	} );
	const pass = ( g, side ) => { for ( const d of [ - 0.4, 0.2, - 0.3, 0.3 ] ) { car.where = { ...car.where, s: g.s + d, side, road: true }; style.slalom( car ); } };
	G.forEach( ( g, i ) => pass( g, g.side + ( i === 6 ? g.half + 0.2 : i % 2 ? g.half - 0.1 : 0 ) ) );
	check( seen.length === G.length && style.gateHits === G.length - 1, `${ id }: ${ style.gateHits } of ${ seen.length } gates counted` );
	check( seen[ 5 ].gain === STYLE.gatePoints * 6 * 2 && ! seen[ 6 ].hit && ! seen[ 6 ].gain && seen[ 7 ].row === 1, `${ id }: gates earn the wrong points: ${ seen.slice( 5, 8 ).map( ( d ) => d.gain ) }` );
	style.newLap();
	check( ! style.gateLog.length && ! style.gateHits, `${ id }: gates are not cleared` );

	// Poles tilt when touched and come back up
	const view = new GateView( { add() {} }, track ), p = view.poles[ 3 ], bump = { x: p.x, y: p.g.y + 0.5, z: p.z, vx: 0, vz: 20, speed: 20 };
	view.update( STEP, [ bump ] ); let most = 0;
	for ( let i = 0; i < 240; i ++ ) { view.update( STEP, [] ); most = Math.max( most, p.bend ); }
	check( most > 0.4 && Math.abs( p.bend ) < 0.02 && ! view.poles[ 9 ].bend, `${ id }: gate pole bends by ${ most.toFixed( 2 ) }, rests at ${ p.bend.toFixed( 2 ) }` );

	for ( const vid in VEHICLES ) {

		const run = slalomRun( track, vid );
		console.log( `  ${ vid.padEnd( 10 ) } ${ run.hits } of ${ G.length } gates, ${ run.points } points` );
		check( run.hits >= ( vid === 'muscle' ? 13 : G.length ), `${ vid } hits only ${ run.hits } gates on ${ id }` );

	}

}

function slalomRun( track, vid ) {

	const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ) ), style = new Style( () => {} );
	for ( let t = 0; t < 200 && car.where.s < track.finishS; t += STEP ) { car.step( drive( car, { nitro: false, courage: 5 } ) ); if ( car.where.s > track.startS ) style.step( car, car.where.s, STEP ); }
	return { hits: style.gateHits, points: style.points };

}

// Rain: every vehicle makes it to the finish, slower than in the dry, and a medal stays within reach
for ( const [ id, t ] of tracks ) if ( t.rain ) {

	const track = buildTrack( t ), run = ( vid, wet, courage ) => {

		const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ) );
		car.wet = wet;
		let time = 0, falls = 0;
		while ( car.where.s < track.finishS && time < 300 ) { car.step( drive( car, { courage } ) ); if ( car.where.s > track.startS ) time += STEP; if ( car.event === 'fall' ) falls ++; }
		return { time, falls };

	};
	for ( const vid in VEHICLES ) {

		const dry = run( vid, false, 12 ), wet = run( vid, true, 10 ), v = VEHICLES[ vid ], factor = wet.time / dry.time;
		console.log( `  ${ t.name } in the rain, ${ vid.padEnd( 10 ) } ${ wet.time.toFixed( 1 ) } s, dry ${ dry.time.toFixed( 1 ) } s` );
		check( wet.time < 300 && ! wet.falls, `${ vid } does not make it through the rain: ${ wet.time.toFixed( 1 ) } s, ${ wet.falls } falls` );
		check( factor > 1.02, `${ vid } is not slowed down by the rain` );
		check( v.wetPar > 1 && wet.time < t.medals[ 2 ] * v.par * v.wetPar, `${ vid } wins no medal in the rain` );

	}

	// Longer braking distance
	const stop = ( wet ) => { const c = new Car( track ); c.wet = wet; for ( let i = 0; i < 150; i ++ ) c.step( { x: 0, z: 1 } ); const s = c.where.s; while ( c.speed > 1 && ! c.event ) c.step( { x: 0, z: - 1 } ); return c.where.s - s; };
	check( stop( true ) > stop( false ) * 1.1, `Braking in the rain: ${ stop( true ).toFixed( 1 ) } m, dry ${ stop( false ).toFixed( 1 ) } m` );

}

// Badges: win them by driving, in the same order of calls as main.js
function badgeRun( id, vehicle, control, { over = {}, custom = false, at = null, time = 600, laps = 1, back = false, route = [] } = {} ) {

	const track = buildTrack( TRACKS[ id ] ), data = {}, store = { get: ( k ) => data[ k ] ?? null, set: ( k, v ) => { data[ k ] = v; } };
	const car = Object.assign( new Car( track, { ...setupValues( VEHICLES[ vehicle ].set, 'original' ), ...over } ), { route } ), badges = new Badges( store ), loot = new Loot( track );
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
		loot.tick( STEP ); loot.collect( car, style );
		if ( n ) { style.step( car, progress, STEP ); badges.step( car, input, style ); }
		const now = track.progress( car.where.s );
		let d = now - last;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		progress += d; last = now;
		if ( progress >= n * goal ) { if ( n ) badges.lap( car ); else badges.start( car ); n ++; style.newLap(); badges.newLap(); car.empty(); }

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
	zuckerschleife: () => {

		// Nitro only at the start, only at the finish, and with a custom setup
		const near = ( c, a, b ) => { const d = c.where.s - c.track.startS; return d > a && d < b; }, L = buildTrack( TRACKS.zuckerschleife ).length;
		const nitro = ( on ) => ( c ) => ( { ...drive( c, { nitro: false } ), nitro: on( c ) } );
		has( badgeRun( 'zuckerschleife', 'buggy', ( c, t ) => nitro( () => t < 5 && near( c, - 7, 3 ) )( c ) ), [ 'nitrostart' ], [ 'nitrofinish' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', ( c, t ) => nitro( () => t > 10 && ( near( c, - 25, 0 ) || near( c, L - 25, L ) ) )( c ) ), [ 'nitrofinish' ], [ 'nitrostart' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', nitro( ( c ) => near( c, - 7, 3 ) ), { custom: true } ), [], [ 'nitrostart' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', nitro( () => false ), { laps: 2 } ), [], [ 'nitrostart', 'nitrofinish', 'scrape100' ] );
		const metal = [ 'scrape100', 'scrape200', 'scrape500' ];
		for ( const v of [ 'buggy', 'zitrusbus' ] ) has( badgeRun( 'zuckerschleife', v, hug( - 1 ), { laps: 2 } ), metal, [ 'clean' ] );
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1 ), { laps: 2, custom: true } ), [], metal );
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1, ( c ) => c.where.s % 80 > 45 ), { laps: 3 } ), [], metal );   // bits and pieces do not add up
		has( badgeRun( 'zuckerschleife', 'buggy', hug( - 1, ( c ) => c.where.s < 60 || c.where.s > 330 ) ), metal.slice( 0, 2 ), [ 'scrape500' ] );
 has( badgeRun( 'zuckerschleife', 'buggy', reverse, { back: true } ), [ 'revlap', 'revflash' ], [ 'revhill', 'nobrake', 'speed300' ] ); has( badgeRun( 'zuckerschleife', 'muscle', ( c ) => drive( c ) ), [ 'air1', 'speed300' ], [ 'revlap', 'revflash', 'air5', 'speed400', 'nightbus', 'peak' ] ); },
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
	kringelschule: () => {

		const A = buildTrack( TRACKS.kringelschule ).arenas[ 2 ];
		has( badgeRun( 'kringelschule', 'gruppeb', () => ( { x: 1, z: 0.7, nitro: false } ), { at: A.s - ( A.rock + A.outer ) / 2, time: 28 } ), [ 'donut3', 'donut5', 'donut10' ], [ 'donuthot', 'revlap', 'clean' ] );
		has( badgeRun( 'kringelschule', 'gruppeb', ( c ) => drive( c ) ), [], [ 'clean', 'nobrake', 'revlap' ] );   // practice laps do not count

	},
	gruenehoelle: () => { const b = badgeRun( 'gruenehoelle', 'grandprix', ( c ) => drive( c ), { route: [ true, true, false ] } ); has( b, [ 'speed400', 'speed450' ], [ 'forks', 'coins', 'revlap' ] ); check( b.count.forks.join() === '1,0' || b.count.forks.join() === '0,1', `Side roads counted wrongly: ${ b.count.forks }` ); },
};
for ( const [ id ] of tracks ) runs[ id ]?.();
{

	const b = new Badges( { get: () => '{broken', set() {} } );
	b.ctx = { vehicle: 'buggy' }; for ( let i = 0; i < 9; i ++ ) b.fined( 11 );
	has( b, [], [ 'fines', 'busflash' ] );
	b.ctx.vehicle = 'zitrusbus'; b.fined( 1 );
	has( b, [ 'fines', 'busflash' ] );
	// A drift goes on counting where style.js credits it in between
	const car = { track: { branches: [] }, where: { s: 0, road: true }, touching: {}, speed: 9, vx: 0, vz: 0, yaw: 0 }, drift = ( t, sliding ) => { for ( let k = 0; k < t; k += STEP ) b.step( car, { z: 1 }, { sliding } ); };
	drift( 9, true ); drift( 0.6, false ); drift( 2, true );
	has( b, [ 'drift1', 'drift2', 'drift5' ], [ 'drift10' ] );
	drift( 8.2, true );
	has( b, [ 'drift10' ] );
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
		if ( ! track.branches.length || track.hasWall( p, side ) ) { for ( const d of [ 0, 0.2, 0.4 ] ) { const e = at( d ); kinds.add( e ); check( e, `${ id }: no rumble ${ d } m from the edge at ${ p.s }` ); } }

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
	for ( const id in VEHICLES ) if ( id !== 'eiswagen' && id !== 'zitrusbus' ) check( ! buildCar( id ).load.length, `${ id } has a loose load` );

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
	for ( const id in VEHICLES ) check( !! buildCar( id ).whip.length === ( id === 'raid' ), `${ id }: wrong number of aerials` );
	sp.reset(); car.vx = car.vz = 0; run( 0.6, - 8, 0 );

	wobble( bus, null ); check( ! lemon.rotation.z, 'Lemon does not stand still on the turntable' );

}

// Bumping: the bus pushes the kart, not the other way round
{

	const race = new Race( buildTrack( TRACKS.zuckerschleife ), [ { vehicle: 'zitrusbus', human: true }, { vehicle: 'kart', human: true } ] ), [ bus, kart ] = race.racers.map( ( r ) => r.car );
	bus.placeAt( 30 ); kart.placeAt( 31.8 );
	bus.nudge( 0, 0, Math.sin( bus.yaw ) * 10, Math.cos( bus.yaw ) * 10 );
	race.bump( ...race.racers );
	check( kart.speed > 9 && bus.speed > 7 && bus.speed < 10, `Bump: bus ${ bus.speed.toFixed( 1 ) }, kart ${ kart.speed.toFixed( 1 ) } m/s` );
	check( Math.abs( bus.speed * 3 + kart.speed * 0.6 - 30 ) < 0.01, 'Bump: momentum is not conserved' );

}

console.log( failed ? `\n${ failed } errors` : '\nAll good' );
process.exit( failed ? 1 : 0 );
