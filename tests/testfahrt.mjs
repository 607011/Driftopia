// Testfahrer: fährt jedes Fahrzeug ohne Browser über jede Strecke und prüft,
// dass es ankommt, nicht hängen bleibt und nicht abstürzt. Aufruf: npm test
// Nur bestimmte Strecken: npm test -- eisgipfel pikespeak
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { TUNING, setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Style, STYLE } from '../js/style.js';
import { drive } from '../js/driver.js';
import { Race } from '../js/race.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const only = process.argv.slice( 2 ), tracks = Object.entries( TRACKS ).filter( ( [ id ] ) => ! only.length || only.includes( id ) );
if ( only.some( ( id ) => ! TRACKS[ id ] ) ) throw new Error( `Unbekannte Strecke, es gibt: ${ Object.keys( TRACKS ).join( ', ' ) }` );
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  FEHLER:', text ); } };

function lapTime( track, courage, nitro ) {

	const car = new Car( track ), goal = track.open ? track.finishS - track.startS : track.length;
	const out = { time: 0, top: 0, stuck: 0, falls: 0 }, style = new Style( () => {} );
	let progress = - 6, last = car.where.s;
	while ( progress < goal && out.time < 300 ) {

		car.step( drive( car, { courage, nitro } ) );

		let d = car.where.s - last;
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		progress += d; last = car.where.s;
		if ( progress > 0 ) { out.time += STEP; style.step( car, progress, STEP ); }
		if ( out.time > 3 && car.speed < 1.5 ) out.stuck ++;
		if ( car.event === 'fall' ) out.falls ++;
		out.top = Math.max( out.top, car.speed * 9 );
		if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position ist keine Zahl' );

	}

	return Object.assign( out, { arrived: progress >= goal, points: style.points } );

}

// Einmal rutschend um den Felsen und einmal auf der Stelle kreiseln
function donuts( track, arena, mid = ( arena.rock + arena.outer ) / 2, nitro = false ) {

	const car = new Car( track ), n = { rock: 0, spin: 0, over: 0, tight: 0, boost: 0 };
	const style = new Style( ( kind, d ) => { if ( kind === 'donut' ) { n[ d.rock ? 'rock' : 'spin' ] ++; n.boost = Math.max( n.boost, d.boost ); if ( d.rock ) n.tight = Math.max( n.tight, d.tight ); } if ( kind === 'donutEnd' && d.over ) n.over ++; } );
	const run = ( time, control ) => { for ( let t = 0; t < time; t += STEP ) { car.step( control( t ) ); style.step( car, 0, STEP ); } };

	car.placeAt( arena.s - mid );
	run( 25, () => {

		// Zielpunkt etwas voraus auf dem Kreis, Tempo passend zum Radius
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

// Driftwinkel: bis 80 Grad einfach, danach alle 10 Grad doppelt; rückwärts zählt nicht
function driftPoints( deg, throttle = 1 ) {

	const a = deg * Math.PI / 180, skid = Math.min( a, Math.PI - a ), style = new Style( () => {} );
	const car = { tuning: TUNING, track: { arenas: [], traps: [] }, where: { road: true, s: 0 }, touching: {}, grounded: true, speed: 15, nitro: 0, throttle, slip: a < Math.PI / 2 ? a : 0, sideways: a, skid };
	for ( let i = 0; i < 180; i ++ ) { if ( i === 120 ) car.skid = car.sideways = car.slip = 0; style.step( car, i, STEP ); }
	return style.points;

}

const plain = driftPoints( 60 );
check( plain > 0, 'Drift bringt keine Punkte' );
for ( const [ deg, factor ] of [ [ 80, 1 ], [ 90, 2 ], [ 100, 4 ], [ 110, 8 ], [ 120, 16 ] ] ) check( Math.abs( driftPoints( deg ) / plain - factor ) < 0.1, `Drift mit ${ deg } Grad zählt nicht ×${ factor }` );
check( driftPoints( 175 ) === 0 && driftPoints( 120, - 0.3 ) === 0, 'Rückwärtsfahren zählt als Drift' );

for ( const [ id, def ] of tracks ) {

	const track = buildTrack( def );
	console.log( `\n${ def.name }: ${ Math.round( track.length ) } m` );

	let gap = Infinity;
	for ( const a of track.samples ) for ( const b of track.samples ) {

		let d = Math.abs( a.s - b.s );
		if ( ! track.open ) d = Math.min( d, track.length - d );
		if ( d > 45 && Math.abs( a.y - b.y ) < 5.5 ) gap = Math.min( gap, Math.hypot( a.x - b.x, a.z - b.z ) - a.h - b.h );

	}

	check( gap > 3, `Fahrbahnen liegen nur ${ gap.toFixed( 1 ) } m auseinander` );

	// Brücke: an der Kreuzung auf beiden Ebenen richtig aufsetzen, genug Luft für Kamera und Bus
	if ( track.bridge ) {

		const mid = ( track.bridge.s0 + track.bridge.s1 ) / 2, top = track.at( mid ), car = new Car( track );
		const low = track.samples.filter( ( p ) => Math.abs( p.s - mid ) > 60 ).reduce( ( a, b ) => Math.hypot( a.x - top.x, a.z - top.z ) < Math.hypot( b.x - top.x, b.z - top.z ) ? a : b );
		check( Math.hypot( low.x - top.x, low.z - top.z ) < 1 && top.y - low.y > 6.5, `Brücke auf ${ id }: keine Durchfahrt in der Mitte` );
		for ( const p of [ top, low ] ) {

			car.placeAt( p.s );
			for ( let i = 0; i < 60; i ++ ) car.step( { x: 0, z: 0 } );
			check( Math.abs( car.y - 0.5 - p.y ) < 0.1 && Math.abs( car.where.s - p.s ) < 1, `Brücke auf ${ id }: Auto landet auf der falschen Ebene` );

		}

	}

	if ( track.arenas.length ) for ( const [ vid, v ] of Object.entries( VEHICLES ) ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = track.arenas.map( ( a ) => donuts( track, a ) );
		console.log( `  ${ v.name.padEnd( 15 ) }Donuts: ${ r.map( ( n ) => `${ n.rock } Felsen, ${ n.spin } Kringel` ).join( ' | ' ) }` );
		const hot = donuts( track, track.arenas.at( - 1 ), undefined, true ), cold = r.at( - 1 ).boost;
		check( hot.spin && hot.boost > 1.5 && hot.boost <= STYLE.donutNitro, `${ vid }: Nitro-Donut bringt auf ${ id } nicht mehr` );
		check( cold === 1, `${ vid }: Donut ohne Nitro bekommt auf ${ id } Nitro-Bonus` );
		console.log( `                 Nitro: ${ hot.spin } Kringel, bis ×${ hot.boost.toFixed( 1 ) }` );
		const narrow = track.arenas.map( ( a ) => donuts( track, a, a.rock + ( a.outer - a.rock ) * 0.2 ) );
		narrow.forEach( ( n, i ) => check( n.tight > r[ i ].tight && n.tight <= STYLE.donutTight, `${ vid }: enger Donut bringt auf ${ id } an Platz ${ i + 1 } nicht mehr` ) );
		r.forEach( ( n, i ) => check( n.rock + n.spin > 0, `${ vid } schafft auf ${ id } an Platz ${ i + 1 } keinen Donut` ) );

	}

	for ( const [ vid, v ] of Object.entries( VEHICLES ) ) for ( const nitro of [ false, true ] ) {

		Object.assign( TUNING, setupValues( v.set, 'original' ) );
		const r = lapTime( track, 10, nitro );
		console.log( `  ${ v.name.padEnd( 15 ) }${ nitro ? 'Nitro' : '     ' }  ${ r.time.toFixed( 1 ).padStart( 6 ) } s  max ${ Math.round( r.top ) } km/h  ${ r.points } Punkte` );
		check( r.arrived, `${ vid } kommt auf ${ id } nicht an` );
		check( r.stuck < 120, `${ vid } hängt auf ${ id } fest` );
		check( r.falls === 0, `${ vid } stürzt auf ${ id } ab` );

	}

}

// Rennen: vier Computerfahrer, alle Fahrzeuge kommen vor
console.log( '\nRennen' );
for ( const [ id, def ] of tracks ) for ( const field of [ [ 'buggy', 'muscle', 'kart', 'eiswagen' ], [ 'zitrusbus', 'formel', 'kart', 'zitrusbus' ] ] ) {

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
			if ( ! Number.isFinite( car.x + car.y + car.z ) ) throw new Error( 'Position ist keine Zahl' );

		}

	}

	const order = race.order();
	console.log( `  ${ def.name.padEnd( 15 ) }${ order.map( ( r ) => `${ r.place }. ${ r.vehicle } ${ r.time.toFixed( 1 ) }` ).join( ', ' ) } | ${ Math.round( bumps ) } Rempler, ${ falls } Abstürze, ${ resets } Zurücksetzer` );
	check( race.finished === 4, `Rennen auf ${ id }: nur ${ race.finished } von 4 im Ziel` );
	check( order.every( ( r, i ) => r.place === i + 1 && ( ! i || r.time >= order[ i - 1 ].time ) ), `Rennen auf ${ id }: Platzierung stimmt nicht` );
	check( seen.join() === '3,2,1,0', `Countdown falsch: ${ seen }` );
	check( ! outside, `Rennen auf ${ id }: Auto durch die Leitplanke gedrückt` );

}

// Rempeln: Der Bus schiebt das Kart, nicht umgekehrt
{

	const race = new Race( buildTrack( TRACKS.zuckerschleife ), [ { vehicle: 'zitrusbus', human: true }, { vehicle: 'kart', human: true } ] ), [ bus, kart ] = race.racers.map( ( r ) => r.car );
	bus.placeAt( 30 ); kart.placeAt( 31.8 );
	bus.nudge( 0, 0, Math.sin( bus.yaw ) * 10, Math.cos( bus.yaw ) * 10 );
	race.bump( ...race.racers );
	check( kart.speed > 9 && bus.speed > 7 && bus.speed < 10, `Rempler: Bus ${ bus.speed.toFixed( 1 ) }, Kart ${ kart.speed.toFixed( 1 ) } m/s` );
	check( Math.abs( bus.speed * 3 + kart.speed * 0.6 - 30 ) < 0.01, 'Rempler: Impuls bleibt nicht erhalten' );

}

console.log( failed ? `\n${ failed } Fehler` : '\nAlles in Ordnung' );
process.exit( failed ? 1 : 0 );
