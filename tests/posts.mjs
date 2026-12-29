// Test drive for the badges for running down street lamps and "no entry" signs, called by testfahrt.mjs: a driver goes
// from post to post for a minute, always to the one that costs the least time, and wins all of them.
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { StreetNet, Pilot } from '../js/streets.js';
import { Badges, POSTS } from '../js/badges.js';
import { LAMPS } from '../js/lamps.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), fresh = ( custom = false ) => Object.assign( new Badges( { get: () => null, set() {} } ), { ctx: { custom } } );

export function postTest( id, check ) {

	const track = buildTrack( TRACKS[ id ] ), city = track.city.open(), net = new StreetNet( city ), { lamps, oneway } = city;

	// One minute. aim: after signs or lamps, hot: always on nitro, enough: the badge that ends it
	const minute = ( vid, aim, seed, { hot = false, enough = '' } = {} ) => {

		const rnd = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, L = aim === 'signs' ? oneway.signs : lamps.list, car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), b = fresh();
		for ( let i = 0; i < 9; i ++ ) rnd();
		const first = L[ rnd() * L.length | 0 ], side = aim === 'signs' ? - 5 : 5, fuzz = rnd() * 0.5, turn = 8 + rnd() * 20, near = 40 + rnd() * 50, pilot = new Pilot( net, car ), skip = new Set(), n = { lamps: 0, signs: 0 };
		pilot.nerve = 1.05 + rnd() * 0.2;
		lamps.reset(); oneway.reset(); car.begin();
		car.put( { x: first.x + Math.sin( first.yaw ) * side, y: 0, z: first.z + Math.cos( first.yaw ) * side, yaw: rnd() * 6.28, s: 0 } );
		let goal = null, since = 0, t = 0;
		for ( ; t < POSTS.time && ! b.got[ enough ]; t += STEP ) {

			if ( ! goal || goal.down || ( since += STEP ) > 9 || pilot.lost > 2.5 ) {

				if ( goal && ! goal.down ) skip.add( goal );
				goal = null; since = 0; pilot.reset();
				let least = Infinity;
				for ( const p of L ) {

					const d = Math.hypot( p.x - car.x, p.z - car.z );
					if ( p.down || d > 200 || skip.has( p ) ) continue;
					const others = L.filter( ( q ) => ! q.down && Math.hypot( q.x - p.x, q.z - p.z ) < near ).length;
					const cost = ( d + turn * Math.abs( wrap( Math.atan2( p.x - car.x, p.z - car.z ) - car.yaw ) ) ) * ( 1 + fuzz * ( rnd() - 0.5 ) ) - others * 2;
					if ( cost < least ) { least = cost; goal = p; }

				}
				if ( ! goal ) break;

			}

			const i = pilot.steer( goal );
			car.step( { ...i, nitro: i.z === 1 && ( hot || Math.abs( i.x ) < 0.2 ) } );
			const down = lamps.step( STEP, [ car ] ).length, bent = oneway.knock( STEP, [ car ] ).length;
			car.nitro = Math.min( 1, car.nitro + down * LAMPS.nitro );   // as style.award does
			n.lamps += down; n.signs += bent; b.topple( car, down, bent );

		}

		return { b, n: n[ aim ], t };

	};

	const won = [];
	for ( const [ badge, vid, aim, hot ] of [ [ 'signs8', 'gruppeb', 'signs' ], [ 'signs16', 'gruppeb', 'signs' ], [ 'lamps20', 'gruppeb', 'lamps' ], [ 'lamps5', 'sattelzug', 'lamps', true ] ] ) {

		let r = null, tries = 0;
		while ( ! r?.b.got[ badge ] && tries < 25 ) r = minute( vid, aim, 1000 + 77 * ++ tries, { hot, enough: badge } );
		check( r.b.got[ badge ], `${ id }: nobody wins ${ badge }, last time ${ r.n } ${ aim }` );
		won.push( `${ badge } with ${ vid } after ${ r.t.toFixed() } s, try ${ tries }` );

	}

	console.log( `  posts: ${ won.join( '; ' ) }` );

	// The rules: n posts, every so many s, on nitro or not. All of them within a minute, or on a single tank
	const rule = ( kind, n, every, boost, tank = 2.4, custom ) => {

		const b = fresh( custom ), car = { boost, tuning: { nitroTime: tank } }, gap = Math.round( every / STEP );
		for ( let i = 0; i <= gap * ( n - 1 ); i ++ ) b.topple( car, kind === 'lamps' && i % gap === 0 ? 1 : 0, kind === 'signs' && i % gap === 0 ? 1 : 0 );
		return Object.keys( b.got ).join();

	};
	const got = [ rule( 'lamps', 20, 3.1, false ), rule( 'lamps', 20, 3.2, false ), rule( 'signs', 16, 3.9, false ), rule( 'signs', 16, 4.1, false ), rule( 'signs', 8, 9, false ), rule( 'lamps', 5, 0.5, true ), rule( 'lamps', 5, 0.7, true ), rule( 'lamps', 5, 0.5, false ), rule( 'signs', 5, 0.5, true ), rule( 'signs', 16, 1, false, 2.4, true ) ];
	check( got.join( '/' ) === [ 'lamps20', '', 'signs8,signs16', 'signs8', '', 'lamps5', '', '', '', '' ].join( '/' ), `${ id }: rules for the posts: ${ got.join( '/' ) }` );
	lamps.reset(); oneway.reset();
	const police = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ), s = oneway.signs[ 0 ];
	police.put( { x: s.x, y: 0, z: s.z, yaw: 0, s: 0 } ); police.speed = 5;
	const other = { x: 1e5, z: 1e5, y: 0, yaw: 0, speed: 9, hull: police.hull };
	const hit = oneway.knock( STEP, [ other, police ] );
	check( hit.length && hit.every( ( q ) => q.by === 1 ), `${ id }: signs run down by the police count for the player` );
	oneway.reset();

}
