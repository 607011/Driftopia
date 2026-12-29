// The fog candles (smoke.js), called by testfahrt.mjs for all cities: where they lie, what the fog hides from whom, and
// whether it helps in a chase.
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { HUNT, Hunt } from '../js/hunt.js';
import { Arms } from '../js/arms.js';
import { Loot, LOOT, POWERS, usePower } from '../js/loot.js';
import { BADGES, Badges } from '../js/badges.js';
import { STASH } from '../js/stash.js';
import { Style } from '../js/style.js';
import { StreetNet, Pilot } from '../js/streets.js';
import { SMOKE, Smoke, candles, tail } from '../js/smoke.js';

export function fogTest( id, check ) {

	const track = buildTrack( TRACKS[ id ] ), city = track.city.open(), net = new StreetNet( city ), v = VEHICLES.buggy, make = ( vid ) => new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull );

	// Everywhere in the streets, never far away, on no map
	const items = candles( city, net ), roads = city.streets.filter( ( s ) => [ 'primary', 'secondary', 'tertiary', 'residential' ].includes( s.kind ) ).flatMap( ( s ) => s.P ).filter( ( [ x, z ] ) => x > city.area[ 0 ] && x < city.area[ 1 ] && z > city.area[ 2 ] && z < city.area[ 3 ] );
	const far = roads.map( ( [ x, z ] ) => Math.min( ...items.map( ( q ) => Math.hypot( q.x - x, q.z - z ) ) ) ), mean = far.reduce( ( a, b ) => a + b, 0 ) / far.length;
	check( items.length > 15 && mean < SMOKE.field * 0.8 && ! ( 'smoke' in STASH.map ) && POWERS.smoke, `${ id }: ${ items.length } fog candles, ${ mean.toFixed() } m to the next one` );
	check( items.every( ( q ) => ! city.house( q.x, q.z ) && ! city.sinks( q.x, q.z ) && city.roads.at( q.x, q.z ).length ), `${ id }: a fog candle off the road` );

	// Picked up while driving past, set off from the stack
	const car = make( 'buggy' ), style = new Style( () => {} ), rider = { i: 0, car, vehicle: 'buggy', style };
	let seed = 7; const rnd = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	const hunt = new Hunt( track, { car, springs: new Suspension(), vehicle: 'buggy' }, () => {}, rnd ), loot = new Loot( track, true, items ), said = [], arms = new Arms( track, ( kind ) => said.push( kind ) );
	arms.smoke = hunt.smoke;
	car.begin(); car.put( { x: items[ 0 ].x, y: 0, z: items[ 0 ].z, yaw: 0, s: 0 } );
	loot.collect( car, style ); loot.collect( car, style );
	check( car.stack.join() === 'smoke' && loot.items.filter( ( q ) => q.gone === SMOKE.back ).length === 1 && SMOKE.back > LOOT.back, `${ id }: picked up ${ car.stack.join() || 'no candle' }` );
	usePower( car, style ); arms.step( STEP, [ rider ] );
	check( said.join() === 'smoke' && hunt.smoke.left === SMOKE.burn && ! car.stack.length, `${ id }: the candle does not burn` );
	hunt.reset(); check( ! hunt.smoke.left && ! hunt.smoke.puffs.length, `${ id }: fog stays in the next run` );

	// Laid at speed: nothing to see along the trail, but a good deal across it. Standing still it is a wall, and it clears
	const lay = ( pace ) => {

		const s = new Smoke(), c = { x: 0, y: 0.5, z: 0, yaw: 0 };
		s.light(); for ( let t = 0; t < SMOKE.burn; t += STEP ) { c.z += pace * STEP; s.step( STEP, c ); }
		return { s, z: c.z };

	};
	const quick = lay( 40 ), mid = quick.z / 2, row = lay( 0 ).s;
	check( quick.s.hides( { x: 0, z: - 10 }, { x: 0, z: quick.z + 5 } ) && ! quick.s.hides( { x: - 15, z: mid }, { x: 15, z: mid } ), `${ id }: fog laid at speed takes ${ quick.s.between( 0, 1, - 10, 0, 1, quick.z ).toFixed( 1 ) } of the view along it and ${ quick.s.between( - 15, 1, mid, 15, 1, mid ).toFixed( 1 ) } across` );
	check( [ 0, 1, 2, 3 ].every( ( i ) => row.hides( { x: Math.sin( i ) * 12, z: Math.cos( i ) * 12 }, { x: 0, z: 0 } ) ) && row.hides( { x: 20, z: 5 }, { x: 0, z: 0 }, 34 ) && ! row.hides( { x: 3, z: 0 }, { x: 0, z: 0 } ), `${ id }: fog around a standing car is not opaque, or hides it from somebody right beside it` );
	for ( let t = 0; t <= SMOKE.stay; t += STEP ) { row.step( STEP, { x: 0, y: 0, z: 0, yaw: 0 } ); }
	check( ! row.puffs.length, `${ id }: fog does not clear` );
	check( tail( 'sattelzug' ) > tail( 'buggy' ) + 3, `${ id }: fog comes out of the tractor instead of the trailer` );

	// A patrol car 22 m away with a clear view loses it, also from the air, and gets it back later
	const a = {}, cop = hunt.cops[ 0 ];
	const spot = net.around( city.start.x, city.start.z, 300 ).find( ( n ) => n.part === net.main && [ 0, 1, 2, 3, 4, 5, 6, 7 ].some( ( i ) => { const yaw = i * Math.PI / 4, q = { x: n.x + Math.sin( yaw ) * 22, z: n.z + Math.cos( yaw ) * 22 }; if ( ! net.clear( n.x, n.z, q.x, q.z, 1.2 ) || ! city.overlooks( q.x + 5, q.z + 5, 40, q.x, q.z, 0.5 ) ) return false; a.x = q.x; a.z = q.z; a.yaw = yaw; return true; } ) );
	car.put( { x: a.x, y: 0, z: a.z, yaw: a.yaw, s: 0 } ); cop.car.put( { x: spot.x, y: 0, z: spot.z, yaw: a.yaw, s: 0 } );
	const { chopper } = hunt; Object.assign( chopper, { x: a.x + 5, z: a.z + 5, y: 40, here: true } );
	const before = [ hunt.spots( cop ), chopper.spots( car ), arms.locks.call( { sky: chopper }, car ) ];
	hunt.smoke.light(); for ( let t = 0; t < 3; t += STEP ) hunt.smoke.step( STEP, car );
	const within = [ hunt.spots( cop ), chopper.spots( car ), arms.locks.call( { sky: chopper }, car ) ];
	for ( let t = 0; t < SMOKE.burn + SMOKE.stay; t += STEP ) hunt.smoke.step( STEP, car );
	check( before.every( Boolean ) && ! within.some( Boolean ) && hunt.spots( cop ), `${ id }: seen before ${ before }, in the fog ${ within }` );

	// The badges for driving through it: laying the trail wins none, coming back through it on nitro wins them all, one
	// after the other, without nitro none
	const through = ( vid, hot ) => {

		const c = make( vid ), H = new Hunt( track, { car: c, springs: new Suspension(), vehicle: vid }, () => {}, rnd ), b = new Badges( { get: () => null, set() {} } ), pilot = new Pilot( net, c ), when = {};
		b.ctx = { vehicle: vid, custom: false, track: id };
		c.begin(); c.put( { x: city.start.x, y: 0, z: city.start.z, yaw: city.start.yaw, s: 0 } );
		const from = net.town.reduce( ( p, q ) => Math.hypot( q.x - c.x, q.z - c.z ) < Math.hypot( p.x - c.x, p.z - c.z ) ? q : p ), to = net.town.filter( ( n ) => { const d = Math.hypot( n.x - c.x, n.z - c.z ); return d > 180 && d < 300; } ).sort( ( p, q ) => p.x - q.x )[ 0 ];
		let laid = 0, back = false, refilled = false, most = 0;
		for ( let t = 0; t < 60 && ! b.got.fog3; t += STEP ) {

			const pedals = pilot.steer( back ? from : to );
			c.step( { ...pedals, nitro: hot && ( ! back || H.smoke.at( c.x, c.z ) >= SMOKE.haze && c.speed > HUNT.brisk ) && ( back || laid > 0 && t < laid + 1 ) } ); H.clock = 0; H.step(); H.held = 0;
			if ( ! laid && c.speed > HUNT.brisk * 1.2 && t > 1 ) { H.smoke.light(); laid = t; }
			if ( laid && t > laid + SMOKE.burn && ! back ) { if ( b.got.fog1 ) return { early: true, when }; back = true; }
			if ( back && c.boost && c.nitro < 0.1 && ! refilled ) { refilled = true; c.stack.push( 'nitro' ); usePower( c, new Style( () => {} ) ); }   // the buggy has 2.4 s in its tank
			most = Math.max( most, H.fogged ); b.fog( H.fogged );
			for ( const q of [ 'fog1', 'fog2', 'fog3' ] ) if ( b.got[ q ] ) when[ q ] ??= t;

		}

		return { when, early: false, most };

	};
	for ( const vid of [ 'buggy', 'sattelzug' ] ) {

		const { when: w, early, most } = through( vid, true ), dull = through( vid, false );
		check( ! early && w.fog3 > w.fog2 && w.fog2 > w.fog1, `${ id }, ${ vid }: badges for fog at ${ JSON.stringify( w ) }, ${ most?.toFixed( 1 ) } s at most${ early ? ', already while laying it' : '' }` );
		check( ! dull.early && ! Object.keys( dull.when ).length, `${ id }, ${ vid }: badges for fog without nitro` );

	}

	check( [ 1, 2, 3 ].every( ( t ) => BADGES.some( ( q ) => q.id === 'fog' + t ) ), 'No badges for fog' );

	// Does it pay? The same flights with a candle whenever somebody is close behind, and without
	const flee = ( fog, k ) => {

		seed = 100 + k;
		const c = make( 'buggy' ), H = new Hunt( track, { car: c, springs: new Suspension(), vehicle: 'buggy' }, ( kind ) => { if ( kind === 'shaken' ) shaken ++; }, rnd ), pilot = new Pilot( net, c );
		let shaken = 0, hidden = 0, all = 0, wait = 0, lit = 0, goal = null;
		c.begin(); c.put( { x: city.start.x, y: 0, z: city.start.z, yaw: city.start.yaw, s: 0 } ); H.running = true;
		for ( let t = 0; t < 90 && ! H.done; t += STEP ) {

			if ( ! goal || Math.hypot( goal.x - c.x, goal.z - c.z ) < 15 || pilot.lost > 3 ) { goal = net.town[ rnd() * net.town.length | 0 ]; pilot.lost = 0; }
			c.step( pilot.steer( goal ) ); H.step(); H.held = 0;
			if ( fog && ( wait -= STEP ) < 0 && H.seen && H.far < 30 ) { H.smoke.light(); lit ++; wait = 12; }
			if ( H.out.length ) { all += STEP; if ( ! H.seen ) hidden += STEP; }

		}

		return [ hidden / ( all || 1 ), shaken, lit ];

	};
	const sum = ( fog ) => { const L = [ 1, 2, 3, 4, 5, 6 ].map( ( k ) => flee( fog, k ) ); return [ 0, 1, 2 ].map( ( i ) => L.reduce( ( n, r ) => n + r[ i ], 0 ) / ( i ? 1 : L.length ) ); };
	const [ clear, thick ] = [ sum( false ), sum( true ) ];
	check( thick[ 0 ] > clear[ 0 ] * 1.1 && thick[ 0 ] < 0.95, `${ id }: out of sight ${ ( clear[ 0 ] * 100 ).toFixed() } % of the time without fog, ${ ( thick[ 0 ] * 100 ).toFixed() } % with` );
	console.log( `  ${ items.length } fog candles, ${ mean.toFixed() } m to the next one; out of sight ${ ( clear[ 0 ] * 100 ).toFixed() } % of the time without, ${ ( thick[ 0 ] * 100 ).toFixed() } % with ${ thick[ 2 ] } candles, shaken off ${ clear[ 1 ] } and ${ thick[ 1 ] } times` );

}
