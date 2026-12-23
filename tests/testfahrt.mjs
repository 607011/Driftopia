// Testfahrer: fährt jedes Fahrzeug ohne Browser über jede Strecke und prüft,
// dass es ankommt, nicht hängen bleibt und nicht abstürzt. Aufruf: npm test
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { TUNING, setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Style } from '../js/style.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
let failed = 0;
const check = ( ok, text ) => { if ( ! ok ) { failed ++; console.log( '  FEHLER:', text ); } };

// Seitlicher Versatz, um durch die Schikanenblöcke zu fahren
function lane( track, s ) {

	// Am Felsen auf dem Donut-Platz rechts vorbei
	const A = track.arena;
	if ( A?.rock && Math.abs( s - A.s ) < 22 ) return 7.5 * Math.min( 1, ( 22 - Math.abs( s - A.s ) ) / 12 );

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
