// Test drive for the tutorial: every lesson can be done, none can hold anybody up, and the signs tell the truth
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Style } from '../js/style.js';
import { Loot, usePower } from '../js/loot.js';
import { School, SCHOOL } from '../js/school.js';
import { Badges } from '../js/badges.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );

// way: how to take the bends, lazy: never does what the lessons ask for
function lesson( track, { way = 'safe', lazy = false, limit = 400, gentle = false } = {} ) {

	const car = new Car( track, setupValues( VEHICLES[ SCHOOL.vehicle ].set, 'original' ), VEHICLES[ SCHOOL.vehicle ].hull ), said = [], school = new School( track, ( kind, d ) => said.push( [ kind, d?.id || d?.lesson?.id || d ] ) );
	const style = new Style( ( kind, d ) => school.event( kind, d ) ), loot = new Loot( track ), { bends, swerve } = track.school;
	car.begin(); style.reset();
	const out = { time: 0, stuck: 0, rescued: 0, falls: 0, trap: 0, said, school, coins: 0 };
	while ( out.time < limit && car.where.s < track.finishS ) {

		const s = car.where.s, b = bends.find( ( q ) => s > q.from - 30 && s < q.to + 8 ), over = { safe: null, smooth: - 1, brave: SCHOOL.brave }[ way ], ahead = b && over === null ? 2.5 + car.speed * 0.15 : 4 + car.speed * 0.42, p = track.at( s + ahead );
		const side = b && over !== null ? swerve( b, s + ahead, over ) : 0, id = school.now?.id;
		const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * side - car.x, p.z + Math.sin( p.yaw ) * side - car.z ) - car.yaw );
		let bend = 0;
		for ( let d = 0; d < 34; d += 3 ) bend = Math.max( bend, Math.abs( track.at( s + d ).k ) * ( 1 - d / 60 ) );
		const pace = lazy ? 9 : b ? 17 : Math.sqrt( 9 / Math.max( bend, 0.012 ) );
		let x = clamp( - e * 2.5 ), z = car.speed > pace + 2 ? - 0.6 : car.speed > pace ? 0 : 1, nitro = false;
		if ( ! lazy ) {

			if ( id === 'drift' && Math.abs( track.at( s + 5 ).k ) > 0 ) { x = clamp( x * 3 ); z = 1; }
			if ( id === 'nitro' || id === 'bend2' && s > bends[ 1 ].apexes[ 0 ].s - 14 ) nitro = true;
			if ( id === 'jump' ) z = 1;
			if ( car.stack.length ) usePower( car, style );

		} else if ( id === 'jump' && gentle ) z = car.speed > 4 ? 0 : 1;
		car.step( { x, z, nitro } );
		loot.tick( STEP ); loot.collect( car, style );
		style.step( car, s, STEP );
		school.step( car );
		out.time += STEP;
		out.coins = Math.max( out.coins, car.coins );
		if ( car.speed < 1 && out.time > 3 ) out.stuck += STEP;
		if ( car.event === 'respawn' ) out.rescued ++;
		if ( car.event === 'fall' ) out.falls ++;

	}

	return Object.assign( out, { arrived: car.where.s >= track.finishS } );

}

export function schoolDrive( id, check ) {

	const track = buildTrack( TRACKS[ id ] ), { lessons, signs, bends } = track.school, n = lessons.length;
	console.log( `\n${ TRACKS[ id ].name }: ${ Math.round( track.length ) } m, ${ n } lessons` );
	check( lessons.every( ( l, i ) => l.s1 > l.s0 && ( ! i || l.s0 >= lessons[ i - 1 ].s1 - 0.01 ) ), `${ id }: lessons overlap` );
	const spots = signs.map( ( q ) => q.s ).sort( ( a, b ) => a - b );
	check( spots.every( ( s, i ) => ! i || s - spots[ i - 1 ] > 22 ), `${ id }: signs too close together, ${ spots.map( ( s, i ) => i ? Math.round( s - spots[ i - 1 ] ) : 0 ) } m` );
	check( bends.length === 2 && Math.abs( ( bends[ 0 ].to - bends[ 0 ].from ) - ( bends[ 1 ].to - bends[ 1 ].from ) ) < 1 && bends.every( ( b ) => b.apexes.length === 2 ), `${ id }: the two S-bends differ, their times cannot be compared` );

	const won = [], badges = new Badges( { get: () => null, set() {} }, ( b ) => won.push( b.id ) );
	badges.ctx = { vehicle: SCHOOL.vehicle, custom: false }; badges.graduate(); badges.graduate();
	check( won.join() === 'license', `${ id }: the badge does not come, or comes twice` );

	const runs = {};
	for ( const way of [ 'safe', 'smooth', 'brave' ] ) {

		const r = runs[ way ] = lesson( track, { way } ), { school } = r;
		console.log( `  ${ way.padEnd( 7 ) }${ r.time.toFixed( 0 ) } s, S-bends ${ Object.values( school.lines ).map( ( l ) => `${ l.kind } ${ l.time.toFixed( 2 ) } s` ).join( ', ' ) }, up ${ school.speeds.up }, down ${ school.speeds.down } km/h, repeated ${ r.said.filter( ( [ k ] ) => k === 'again' ).map( ( [ , l ] ) => l ).join( ' ' ) || 'nothing' }, ${ r.coins } coins` );
		check( r.arrived && r.stuck < 2 && ! r.falls && ! r.rescued, `${ id }, ${ way }: does not get through (${ Math.round( r.stuck ) } s stuck, ${ r.falls } falls, ${ r.rescued } rescues)` );
		check( r.said.filter( ( [ k ] ) => k === 'lesson' ).length === n && ! r.said.some( ( [ k ] ) => k === 'again' || k === 'letgo' ), `${ id }, ${ way }: lessons not done at the first try, ${ JSON.stringify( r.said ) }` );
		// On nitro even the middle of the road leads out to the edge
		check( school.lines.bend?.kind === way && ( school.lines.bend2?.kind === way || way === 'safe' && school.lines.bend2?.kind === 'smooth' ), `${ id }: the ${ way } line is taken for ${ JSON.stringify( school.lines ) }` );
		check( school.speeds.down > school.speeds.up + 10, `${ id }: uphill ${ school.speeds.up }, downhill ${ school.speeds.down } km/h, nobody notices` );
		check( school.lines.bend2.time < school.lines.bend.time - 0.2, `${ id }, ${ way }: nitro makes no difference in the S-bend` );

	}

	check( runs.safe.coins >= 1, `${ id }: the coins behind the ramp are out of reach` );
	// Whoever does nothing right still arrives, after the promised number of tries
	const l = lesson( track, { lazy: true, gentle: true, limit: 1500 } ), wanted = lessons.filter( ( q ) => q.miss ).length, count = ( k ) => l.said.filter( ( q ) => q[ 0 ] === k ).length;
	console.log( `  lazy   ${ l.time.toFixed( 0 ) } s, ${ count( 'again' ) } times back, ${ count( 'letgo' ) } lessons let go` );
	check( l.arrived && count( 'letgo' ) >= wanted - 2 && count( 'again' ) === count( 'letgo' ) * SCHOOL.tries, `${ id }: a lazy driver does not get through, ${ JSON.stringify( l.said ) }` );

}
