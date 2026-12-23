// Testfahrer: fährt jedes Fahrzeug ohne Browser über jede Strecke und prüft,
// dass es ankommt, nicht hängen bleibt und nicht abstürzt. Aufruf: npm test
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { TUNING, setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Style, STYLE } from '../js/style.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  FEHLER:', text ); } };

// Seitlicher Versatz, um durch die Schikanenblöcke zu fahren
function lane( track, s ) {

	// Am Felsen auf dem Donut-Platz rechts vorbei
	for ( const A of track.arenas ) {

		const left = A.rock + 19 - Math.abs( s - A.s );
		if ( A.rock && left > 0 ) return ( A.rock + 4.5 ) * Math.min( 1, left / 12 );

	}

	const B = track.blocks, k = B.findIndex( ( b ) => b.s > s );
	if ( k < 0 ) { const l = B.at( - 1 ); return l && s - l.s < 14 ? l.pass * ( 1 - ( s - l.s ) / 14 ) : 0; }
	const b = B[ k ], a = B[ k - 1 ], da = a ? s - a.s : 99, db = b.s - s;
	if ( da < 30 && db < 30 ) return a.pass + ( b.pass - a.pass ) * Math.min( 1, Math.max( 0, ( da - 3 ) / ( b.s - a.s - 6 ) ) );
	if ( db < 22 ) return b.pass * Math.min( 1, ( 22 - db ) / 16 );
	return da < 14 ? a.pass * ( 1 - da / 14 ) : 0;

}

function drive( track, courage, nitro ) {

	const car = new Car( track ), goal = track.open ? track.finishS - track.startS : track.length;
	const out = { time: 0, top: 0, stuck: 0, falls: 0 }, style = new Style( () => {} );
	let progress = - 6, last = car.where.s;
	const bend = ( a, b ) => { let k = 0; for ( let d = a; d < b; d += 2 ) k = Math.max( k, Math.abs( track.at( car.where.s + d ).k ) ); return k; };

	while ( progress < goal && out.time < 300 ) {

		const s = car.where.s, S = s + 3 + car.speed * 0.45, p = track.at( S ), o = lane( track, S );
		const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) - car.yaw );
		let v = bend( 0, 18 ) ? Math.sqrt( courage / bend( 0, 18 ) ) + 1 : 99;
		for ( let d = 18; d < 70; d += 3 ) { const k = Math.abs( track.at( s + d ).k ); if ( k > 0.02 ) v = Math.min( v, Math.sqrt( ( Math.sqrt( courage / k ) + 1 ) ** 2 + 14 * ( d - 14 ) ) ); }
		for ( const b of track.blocks ) { const d = b.s - s; if ( d > - 2 && d < 70 ) v = Math.min( v, Math.sqrt( ( Math.min( courage, 12 ) + 3 ) ** 2 + 14 * Math.max( 0, d - 20 ) ) ); }
		const clear = bend( 0, 70 ) < 0.02 && ! track.blocks.some( ( b ) => b.s > s && b.s - s < 70 );
		car.step( { x: clamp( - e * 2.5 ), z: car.speed > v ? ( car.speed > v + 2 ? - 1 : 0 ) : 1, nitro: nitro && clear } );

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
	const car = { track: { arenas: [], traps: [] }, where: { road: true, s: 0 }, touching: {}, grounded: true, speed: 15, nitro: 0, throttle, slip: a < Math.PI / 2 ? a : 0, sideways: a, skid };
	for ( let i = 0; i < 180; i ++ ) { if ( i === 120 ) car.skid = car.sideways = car.slip = 0; style.step( car, i, STEP ); }
	return style.points;

}

const plain = driftPoints( 60 );
check( plain > 0, 'Drift bringt keine Punkte' );
for ( const [ deg, factor ] of [ [ 80, 1 ], [ 90, 2 ], [ 100, 4 ], [ 110, 8 ], [ 120, 16 ] ] ) check( Math.abs( driftPoints( deg ) / plain - factor ) < 0.1, `Drift mit ${ deg } Grad zählt nicht ×${ factor }` );
check( driftPoints( 175 ) === 0 && driftPoints( 120, - 0.3 ) === 0, 'Rückwärtsfahren zählt als Drift' );

for ( const [ id, def ] of Object.entries( TRACKS ) ) {

	const track = buildTrack( def );
	console.log( `\n${ def.name }: ${ Math.round( track.length ) } m` );

	let gap = Infinity;
	for ( const a of track.samples ) for ( const b of track.samples ) {

		let d = Math.abs( a.s - b.s );
		if ( ! track.open ) d = Math.min( d, track.length - d );
		if ( d > 45 ) gap = Math.min( gap, Math.hypot( a.x - b.x, a.z - b.z ) - a.h - b.h );

	}

	check( gap > 3, `Fahrbahnen liegen nur ${ gap.toFixed( 1 ) } m auseinander` );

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
		const r = drive( track, 10, nitro );
		console.log( `  ${ v.name.padEnd( 15 ) }${ nitro ? 'Nitro' : '     ' }  ${ r.time.toFixed( 1 ).padStart( 6 ) } s  max ${ Math.round( r.top ) } km/h  ${ r.points } Punkte` );
		check( r.arrived, `${ vid } kommt auf ${ id } nicht an` );
		check( r.stuck < 120, `${ vid } hängt auf ${ id } fest` );
		check( r.falls === 0, `${ vid } stürzt auf ${ id } ab` );

	}

}

console.log( failed ? `\n${ failed } Fehler` : '\nAlles in Ordnung' );
process.exit( failed ? 1 : 0 );
