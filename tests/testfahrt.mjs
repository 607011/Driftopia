// Test driver: drives every vehicle over every track without a browser and checks
// that it arrives, does not get stuck and does not fall off. Usage: npm test
// Only certain tracks: npm test -- eisgipfel pikespeak
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { Vector3 } from 'three';
import { TUNING, setupValues, Suspension } from '../js/setup.js';
import { VEHICLES, buildCar } from '../js/cars.js';
import { pose } from '../js/view.js';
import { Style, STYLE } from '../js/style.js';
import { drive } from '../js/driver.js';
import { Race } from '../js/race.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const only = process.argv.slice( 2 ), tracks = Object.entries( TRACKS ).filter( ( [ id ] ) => ! only.length || only.includes( id ) );
if ( only.some( ( id ) => ! TRACKS[ id ] ) ) throw new Error( `Unknown track, available: ${ Object.keys( TRACKS ).join( ', ' ) }` );
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  ERROR:', text ); } };

function lapTime( track, courage, nitro, vid ) {

	const car = new Car( track ), goal = track.open ? track.finishS - track.startS : track.length;
	const out = { time: 0, top: 0, stuck: 0, falls: 0, sunk: 0 }, style = new Style( () => {} );
	const model = buildCar( vid ), springs = new Suspension(), v = new Vector3();
	let progress = - 6, last = car.where.s;
	while ( progress < goal && out.time < 300 ) {

		car.step( drive( car, { courage, nitro } ) );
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

		let d = car.where.s - last;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		progress += d; last = car.where.s;
		if ( progress > 0 ) { out.time += STEP; style.step( car, progress, STEP ); }
		if ( out.time > 3 && car.speed < 1.5 ) out.stuck ++;
		if ( car.event === 'fall' ) out.falls ++;
		out.top = Math.max( out.top, car.speed * 9 );
		if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position is not a number' );

	}

	return Object.assign( out, { arrived: progress >= goal, points: style.points } );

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

		let d = Math.abs( a.s - b.s );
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

	for ( const [ vid, v ] of Object.entries( VEHICLES ) ) for ( const nitro of [ false, true ] ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = lapTime( track, 10, nitro, vid );
		console.log( `  ${ v.name.padEnd( 17 ) }${ nitro ? 'Nitro' : '     ' }  ${ r.time.toFixed( 1 ).padStart( 6 ) } s  max ${ Math.round( r.top ) } km/h  ${ r.points } points` );
		check( r.arrived, `${ vid } does not arrive on ${ id }` );
		check( r.stuck < 120, `${ vid } gets stuck on ${ id }` );
		check( r.sunk < 0.05, `${ vid } sinks ${ Math.round( r.sunk * 100 ) } cm into the road on ${ id }` );
		check( r.falls === 0, `${ vid } falls off on ${ id }` );

	}

}

// Race: four computer drivers, every vehicle takes part
console.log( '\nRaces' );
for ( const [ id, def ] of tracks ) for ( const field of [ [ 'buggy', 'muscle', 'kart', 'eiswagen' ], [ 'zitrusbus', 'formel', 'kart', 'grandprix' ], [ 'raid', 'gruppeb', 'buggy', 'muscle' ] ] ) {

	const track = buildTrack( def );
	let bumps = 0, falls = 0, resets = 0, outside = 0, seen = [];
	const race = new Race( track, field.map( ( vehicle ) => ( { vehicle, human: false } ) ), ( kind, r, d ) => {

		if ( kind === 'bump' ) bumps += 0.5;
		if ( kind === 'count' ) seen.push( d );
		if ( kind === 'go' ) seen.push( 0 );

	} );
	while ( race.finished < 4 && race.time < 420 ) {

		race.step();
		for ( const { car } of race.racers ) {

			if ( car.event === 'fall' ) falls ++;
			if ( car.event === 'respawn' ) resets ++;
			if ( ! track.open && Math.abs( car.where.side ) > car.where.half + 0.2 ) outside ++;
			if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position is not a number' );

		}

	}

	const order = race.order();
	console.log( `  ${ def.name.padEnd( 17 ) }${ order.map( ( r ) => `${ r.place }. ${ r.vehicle } ${ r.time.toFixed( 1 ) }` ).join( ', ' ) } | ${ Math.round( bumps ) } bumps, ${ falls } falls, ${ resets } resets` );
	check( race.finished === 4, `Race on ${ id }: only ${ race.finished } of 4 finished` );
	check( order.every( ( r, i ) => r.place === i + 1 && ( ! i || r.time >= order[ i - 1 ].time ) ), `Race on ${ id }: placing is wrong` );
	check( seen.join() === '3,2,1,0', `Wrong countdown: ${ seen }` );
	check( ! outside, `Race on ${ id }: car pushed through the guard rail` );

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
