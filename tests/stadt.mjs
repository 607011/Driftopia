// Test drive through a city (tracks with city), called by testfahrt.mjs: streets as wide as in the data,
// passages open, rivers wet, nobody gets into a house or out of the area, the camera sees the car.
import * as THREE from 'three';
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Chase } from '../js/view.js';
import { Hunt, HUNT, COP } from '../js/hunt.js';
import { Pilot, StreetNet } from '../js/streets.js';
import { LIGHTS } from '../js/lights.js';
import { FOOT } from '../js/footbridges.js';
import { LAMPS, lampPoints } from '../js/lamps.js';
import { Wrecks, WRECK } from '../js/wreck.js';
import { carBits, PATROL } from '../js/cars.js';
import { ADS, ORDER } from '../js/ads.js';
import { TRAMS } from '../js/trams.js';
import { REAL } from '../js/specs.js';
import { clock } from '../js/timetable.js';
import { furnish, storeys, plots } from '../js/houses.js';
import { Style } from '../js/style.js';
import { Arms, ARMS } from '../js/arms.js';
import { Loot, LOOT, usePower } from '../js/loot.js';
import { stash, STASH } from '../js/stash.js';
import { hiddenShades, SHADES, Stare } from '../js/shades.js';
import { CHOPPER } from '../js/chopper.js';
import { CITY, BRIDGE, PASSAGE, PATH } from '../js/city.js';
import { Badges, BADGES, DELAY, STEALTH } from '../js/badges.js';
import { Assist } from '../js/assist.js';
import { extras } from './treats.mjs';
import { FIELD, fieldsOf, fieldAt, fieldBox, openFields } from '../js/explore.js';

export function cityDrive( id, check ) {

	const def = TRACKS[ id ], track = buildTrack( def ), city = track.city.open(), [ x0, x1, z0, z1 ] = city.area;
	const stock = ( v ) => setupValues( VEHICLES[ v ].set, 'original' ), wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );

	// There is no racing line here, so the steering assist must not touch the steering, or the chase gets sluggish
	{ const car = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull ), assist = new Assist( 1 ); car.placeAt( track.startS ); let off = 0; for ( let i = 0; i < 180; i ++ ) { const x = i < 90 ? 0 : i % 40 < 20 ? 1 : - 1, input = assist.steer( car, { x, z: 1 }, STEP ); if ( input.x !== x || assist.nudged ) off ++; car.step( input ); } check( ! off, `${ id }: the steering assist interferes, ${ off } steps` ); }
	const inArea = ( x, z, m = 0 ) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m, seeded = ( n ) => () => ( n = ( n * 16807 ) % 2147483647 ) / 2147483647;
	const open = ( x, z ) => ! city.house( x, z ) || city.on( city.archways, x, z, 0.3 );
	console.log( `${ def.name }: ${ x1 - x0 } × ${ z1 - z0 } m, ${ city.streets.length } streets, ${ city.houses.length } houses, ${ city.walls.length } walls` );

	// Widths are those of the data, nothing gets widened or narrowed
	check( city.streets.every( ( s, i ) => s.width === def.city.data.streets[ i ][ 0 ] / 10 && s.width > 0 ), `${ id }: street widths are not those of the map` );

	// Street lamps stand beside the streets, not on them, in houses or in the water, and light all of them
	{

		const { lamps } = city, L = lamps.list, roads = city.streets.filter( ( s ) => ! ( s.flags & PATH ) );
		const bad = L.filter( ( p ) => city.house( p.x, p.z ) || city.wet( p.x, p.z ) || roads.some( ( s ) => s.P.some( ( [ c, d ], i ) => {

			if ( ! i ) return false;
			const [ a, b ] = s.P[ i - 1 ], l = ( c - a ) ** 2 + ( d - b ) ** 2, t = l && Math.max( 0, Math.min( 1, ( ( p.x - a ) * ( c - a ) + ( p.z - b ) * ( d - b ) ) / l ) );
			return Math.hypot( a + ( c - a ) * t - p.x, b + ( d - b ) * t - p.z ) < s.width / 2;

		} ) ) );
		check( ! bad.length, `${ id }: ${ bad.length } lamps in the way, the first at ${ bad[ 0 ]?.x.toFixed() }, ${ bad[ 0 ]?.z.toFixed() }` );
		check( L.every( ( p, i ) => L.every( ( q, k ) => k <= i || Math.hypot( p.x - q.x, p.z - q.z ) >= LAMPS.apart - 0.01 ) ), `${ id }: lamps too close together` );
		const spots = roads.filter( ( s ) => [ 'secondary', 'tertiary', 'residential' ].includes( s.kind ) ).flatMap( ( s ) => s.P ).filter( ( [ x, z ] ) => inArea( x, z ) ), dark = spots.filter( ( [ x, z ] ) => ! L.some( ( p ) => Math.hypot( p.x - x, p.z - z ) < LAMPS.every ) ).length;
		check( L.length > 150 && dark < spots.length * 0.05, `${ id }: ${ L.length } lamps, dark at ${ dark } of ${ spots.length } places` );
		// Every vehicle tears one off, hardly slower for it. It flies the farther the faster the car was, comes to rest
		// on the ground and outside the houses, and next time they all stand again
		const flown = {};
		for ( const vid of Object.keys( VEHICLES ) ) for ( const pace of [ 5, 25 ] ) {

			const p = L[ 3 ], yaw = p.yaw + Math.PI / 2, s = Math.sin( yaw ), c = Math.cos( yaw ), car = new Car( track, stock( vid ), VEHICLES[ vid ].hull );
			car.begin(); car.put( { x: p.x - s * 5, y: 0, z: p.z - c * 5, yaw, s: 0 } ); car.nudge( 0, 0, s * pace, c * pace );
			let hit = [], before = 0, after = 0;
			for ( let i = 0; i < 200 && ! hit.length; i ++ ) { car.step( { x: 0, z: 0.5 } ); before = car.speed; hit = lamps.step( STEP, [ car ] ); after = car.speed; }
			check( hit.length === 1 && hit[ 0 ] === p && p.body, `${ id }: ${ vid } does not tear off a lamp at ${ pace } m/s` );
			if ( ! p.body ) continue;
			check( after > before * 0.79 && after < before, `${ id }: a lamp slows ${ vid } from ${ before.toFixed( 1 ) } to ${ after.toFixed( 1 ) } m/s` );
			// The car stays behind
			let again = 0;
			for ( let t = 0; t < 8; t += STEP ) again += lamps.step( STEP, [] ).length;
			const [ x, y, z ] = p.body.centerOfMassPosition, far = Math.hypot( x - p.x, z - p.z );
			check( ! again && y > 0 && y < 1.5 && ! city.house( x, z ), `${ id }: the lamp of ${ vid } ends up at ${ x.toFixed() }, ${ y.toFixed( 1 ) }, ${ z.toFixed() }` );
			( flown[ pace ] ??= [] ).push( far );
			check( lamps.reset().length === 1 && ! p.down && ! p.body && ! lamps.flying.length, `${ id }: lamps do not stand up again` );

		}

		const mean = ( a ) => a.reduce( ( p, q ) => p + q, 0 ) / a.length;
		check( mean( flown[ 25 ] ) > mean( flown[ 5 ] ) + 4, `${ id }: lamps fly ${ mean( flown[ 25 ] ).toFixed( 1 ) } m when hit fast, ${ mean( flown[ 5 ] ).toFixed( 1 ) } m when slow` );
		check( lampPoints( 20, true ) === 2 * lampPoints( 20, false ) && lampPoints( 20, false ) > LIGHTS.base + LIGHTS.speed * 20, `${ id }: lamps pay too little` );
		console.log( `  lamps fly ${ mean( flown[ 5 ] ).toFixed( 1 ) } m at 45 km/h, ${ mean( flown[ 25 ] ).toFixed( 1 ) } m at 225 km/h` );
		console.log( `  ${ L.length } street lamps` );

	}

	// Advertising hangs on houses, only where a main street can be seen from, high enough and nowhere twice in a row
	{

		const { boards, neons } = city.ads, all = [ ...boards, ...neons ], main = city.streets.filter( ( s ) => ADS.main.has( s.kind ) );
		const off = all.filter( ( o ) => { const nx = Math.sin( o.yaw ), nz = Math.cos( o.yaw ); return ! city.house( o.x - nx * 0.4, o.z - nz * 0.4 ) || city.house( o.x + nx * 0.4, o.z + nz * 0.4 ); } ).length;
		const away = all.filter( ( o ) => {

			// Straight ahead a main street has to come before any house
			for ( let d = 0.4; d < ADS.view + 1; d += 0.25 ) {

				const x = o.x + Math.sin( o.yaw ) * d, z = o.z + Math.cos( o.yaw ) * d;
				if ( city.house( x, z ) ) return true;
				if ( main.some( ( s ) => city.roads.at( x, z ).some( ( r ) => r.street === s && city.on( { at: () => [ r ] }, x, z ) ) ) ) return false;

			}

			return true;

		} ).length;
		check( ! off && ! away, `${ id }: ${ off } signs do not hang on a front, ${ away } do not face a main street` );
		check( all.every( ( o ) => o.y >= 4 && city.house( o.x - Math.sin( o.yaw ) * 0.4, o.z - Math.cos( o.yaw ) * 0.4 )?.high > o.y + o.h ), `${ id }: signs too low or higher than their house` );
		for ( const L of [ boards, neons ] ) check( L.length > 30 && L.filter( ( o ) => o.n === 0 ).length > 4 && L.every( ( o, i ) => L.every( ( q, k ) => k <= i || q.n !== o.n || Math.hypot( q.x - o.x, q.z - o.z ) > 45 ) ), `${ id }: too few signs, or the same one twice in a row` );
		console.log( `  ${ boards.length } billboards, ${ neons.length } neon signs` );

	}

	// The giant sign: its mast stands clear of streets and trams, its board hangs over them in the open
	if ( city.order ) {

		const { x, z, yaw } = city.order, r = ORDER.mast / 2 * Math.SQRT2, along = ( t ) => [ x + Math.cos( yaw ) * t, z - Math.sin( yaw ) * t ];
		check( ! city.railed( x, z, TRAMS.wide / 2 + ORDER.mast / 2 + 0.1 ) && ! city.on( city.roads, x, z, r ) && ! city.sinks( x, z ), `${ id }: the giant sign is in the way` );
		check( city.walls.some( ( o ) => o.kind === 'pole' && Math.hypot( o.x - x, o.z - z ) < 0.01 && o.w === ORDER.mast ), `${ id }: the mast of the giant sign is not solid` );
		check( [ - 1, - 0.5, 0, 0.5, 1 ].every( ( k ) => ! city.roof( ...along( k * ORDER.wide / 2 ) ) ) && ORDER.low > 6, `${ id }: the giant sign hits a house or a tram` );

	}

	// The sunglasses near it: firm ground, a car can get there and out again, they are worn for two minutes, not stashed,
	// and only the sign itself, in the picture and in the open, for long enough wins the badge
	if ( city.order?.shades ) {

		const { x, z, yaw } = city.order, items = hiddenShades( city ), [ q ] = items, net = new StreetNet( city ), far = Math.hypot( q.x - x, q.z - z );
		check( items.length === 1 && far < 60 && ! city.sinks( q.x, q.z ) && ! city.house( q.x, q.z ) && ORDER.truths.length === 7, `${ id }: the sunglasses lie in the wrong place, ${ far.toFixed() } m from the sign` );
		const from = net.around( q.x, q.z, 30 ).filter( ( n ) => n.part === net.main && net.clear( n.x, n.z, q.x, q.z, 1 ) ).sort( ( a, b ) => Math.hypot( a.x - q.x, a.z - q.z ) - Math.hypot( b.x - q.x, b.z - q.z ) )[ 0 ];
		check( from, `${ id }: no way to the sunglasses` );
		if ( from ) for ( const vid of [ 'buggy', 'zitrusbus', 'sattelzug' ] ) {

			const v = VEHICLES[ vid ], car = new Car( track, setupValues( v.set, 'original' ), v.hull ), loot = new Loot( track, true, items ), got = [], style = new Style( ( kind ) => got.push( kind ) );
			car.stack = Array( LOOT.stack ).fill( 'oil' );
			car.put( { x: from.x, y: 0, z: from.z, yaw: Math.atan2( q.x - from.x, q.z - from.z ), s: 0 } );
			const step = ( stick ) => { car.step( stick ); loot.tick( STEP ); loot.collect( car, style ); };
			for ( let t = 0; t < 10 && ! car.shades; t += STEP ) step( { x: 0, z: car.speed < 5 ? 0.6 : 0 } );
			check( got.join() === 'shades' && Math.abs( car.shades - SHADES.time ) < 0.1 && car.stack.length === LOOT.stack, `${ id }: ${ vid } does not get the sunglasses` );
			for ( let t = 0; t < 15 && Math.hypot( car.x - q.x, car.z - q.z ) < 8; t += STEP ) step( { x: 0, z: - 1 } );
			check( Math.hypot( car.x - q.x, car.z - q.z ) >= 8, `${ id }: ${ vid } does not get away from the sunglasses` );
			if ( vid !== 'buggy' ) continue;
			for ( let t = 0; t < SHADES.time + 1; t += STEP ) car.shades = Math.max( 0, car.shades - STEP );
			check( ! car.shades, `${ id }: the sunglasses never come off` );
			car.shades = 9; car.empty( true ); check( ! car.shades, `${ id }: still wearing sunglasses on a new run` );

		}

		const look = ( d, { turn = 0, side = 0, time = SHADES.stare + 0.1, shades = 60 } = {} ) => {

			const cam = new THREE.PerspectiveCamera( 60, 1.6, 0.1, 900 ), a = yaw + side, stare = new Stare();
			cam.position.set( x + Math.sin( a ) * d, 3, z + Math.cos( a ) * d ); cam.rotation.set( 0, a + turn, 0 ); cam.updateMatrixWorld();
			let won = false;
			for ( let t = 0; t < time; t += STEP ) won = stare.step( STEP, city, { shades, falling: false }, cam );
			return won;

		};
		check( look( 60 ) && look( - 60, { turn: Math.PI } ), `${ id }: reading the sign does not count` );
		check( ! look( 60, { time: SHADES.stare - 0.5 } ) && ! look( 60, { shades: 0 } ) && ! look( 60, { turn: Math.PI } ) && ! look( 60, { turn: 0.9 } ) && ! look( 150 ) && ! look( 60, { side: 1.5 } ) && ! look( 12 ), `${ id }: looking elsewhere counts as reading the sign` );
		const b = new Badges( { get: () => null, set() {} }, () => {} ); b.ctx = { vehicle: 'buggy', custom: true, track: id }; b.win( 'truth' ); check( b.got.truth, `${ id }: no badge for the bitter truth` );
		console.log( `  Sunglasses ${ far.toFixed() } m from the giant sign` );

	}

	// The thickness of a wall belongs into the house, never onto the street
	const outside = city.walls.filter( ( o ) => o.kind === 'house' && o.l > 1 && ! city.house( o.x, o.z ) ).length;
	check( outside < city.walls.length * 0.01, `${ id }: ${ outside } walls of houses stand on the street` );

	// Every metre of road can be driven: neither a wall nor water in the middle of it
	let metres = 0, blocked = 0;
	const walls = ( x, z, r ) => [ ...city.around( x, z, 3 ) ].filter( ( o ) => { const dx = x - o.x, dz = z - o.z, s = Math.sin( o.yaw ), c = Math.cos( o.yaw ); return o.from > - 2 && Math.abs( dx * s + dz * c ) < o.l / 2 + r && Math.abs( dx * c - dz * s ) < o.w / 2 + r; } );
	for ( const s of city.streets ) if ( ! ( s.flags & PATH ) ) for ( let i = 1; i < s.P.length; i ++ ) {

		const [ a, b ] = s.P[ i - 1 ], [ c, d ] = s.P[ i ], l = Math.hypot( c - a, d - b );
		for ( let u = 0.5; u < l; u ++ ) {

			const x = a + ( c - a ) * u / l, z = b + ( d - b ) * u / l;
			if ( ! inArea( x, z, 2 ) ) continue;
			metres ++;
			if ( walls( x, z, 0.5 ).some( ( o ) => o.kind !== 'tree' ) || city.sinks( x, z ) ) { blocked ++; if ( blocked < 6 ) console.log( `  blocked: ${ s.name || s.kind } at ${ x.toFixed( 1 ) }, ${ z.toFixed( 1 ) }`, walls( x, z, 0.5 ).map( ( o ) => o.kind ).join() ); }

		}

	}

	console.log( `  ${ metres } m of road, ${ blocked } m blocked` );
	check( metres > 5000 && blocked < metres * 0.002, `${ id }: ${ blocked } of ${ metres } m of road are blocked` );

	// Along a street from one end to the other
	const follow = ( vid, P, time ) => {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), [ [ a, b ], [ c, d ] ] = P;
		car.put( { x: a, y: 0, z: b, yaw: Math.atan2( c - a, d - b ), s: 0 } );
		let i = 1, t = 0, wet = false, still = 0, back = 0;
		for ( ; t < time && i < P.length; t += STEP ) {

			const [ ex, ez ] = P[ i ], [ sx, sz ] = P[ i - 1 ], l = Math.hypot( ex - sx, ez - sz ) || 1, u = ( ( car.x - sx ) * ( ex - sx ) + ( car.z - sz ) * ( ez - sz ) ) / l, far = Math.hypot( ex - car.x, ez - car.z );
			if ( far < 1.6 || u > l ) { i ++; continue; }
			const v = Math.min( l, Math.max( 0, u ) + 3.5 ) / l, x = sx + ( ex - sx ) * v, z = sz + ( ez - sz ) * v;   // a little ahead on the middle of the road
			const e = wrap( Math.atan2( x - car.x, z - car.z ) - car.yaw ), pace = Math.min( 6, 2 + far * 0.5 );
			still = car.speed < 0.5 ? still + STEP : 0;
			if ( still > 1 ) { still = 0; back = 1.6; }
			if ( ( back -= STEP ) > 0 ) car.step( { x: clamp( e * 2.2 ), z: - 0.7 } );   // stuck in a sharp bend: back up like anybody would
			else car.step( { x: clamp( - e * 2.2 ), z: car.speed > pace ? - 0.2 : 0.35 } );
			wet ||= car.sunk;

		}

		return { arrived: i === P.length, wet, car, i };

	};

	// Through all passages, and over all bridges for cars
	let through = 0, over = 0;
	for ( const s of city.streets ) if ( ! ( s.flags & PATH ) && s.flags & ( PASSAGE | BRIDGE ) && s.P.every( ( p ) => inArea( ...p, 2 ) ) ) {

		const r = follow( 'buggy', s.P, 90 );
		if ( s.flags & BRIDGE ) over ++; else through ++;
		check( r.arrived && ! r.wet, `${ id }: no way along ${ s.name || s.kind } at ${ s.P[ 0 ].map( Math.round ) }, stuck at ${ r.car.x.toFixed( 1 ) }, ${ r.car.z.toFixed( 1 ) } before point ${ r.i }` );

	}

	// Footbridges: every kind of car gets across, both ways, and is paid for it once each time
	const F = city.footbridges, cross = ( vid, f, e, crowd = 0, turn = false ) => {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), ux = Math.sin( f.yaw ) * e, uz = Math.cos( f.yaw ) * e, paid = [];
		car.put( { x: f.x - ux * ( f.long / 2 + 9 ), y: 0, z: f.z - uz * ( f.long / 2 + 9 ), yaw: Math.atan2( ux, uz ), s: 0 } );
		for ( let t = 0, back = false; t < 20; t += STEP ) {

			const s = ( car.x - f.x ) * ux + ( car.z - f.z ) * uz, side = ( car.x - f.x ) * uz - ( car.z - f.z ) * ux;
			back ||= turn && s > 0;
			if ( s > f.long / 2 + 4 ) break;
			const err = wrap( Math.atan2( ux, uz ) - side * 0.12 - car.yaw );
			car.step( back ? { x: 0, z: - 1 } : { x: clamp( - err * 2.5 ), z: car.speed > 12 ? 0 : 0.6 } );
			const p = F.step( STEP, car, s > 0 ? 0 : crowd );
			if ( p ) paid.push( p );

		}

		return paid;

	};
	if ( F.list.length ) {

		F.list.forEach( ( f, i ) => { for ( const vid of [ 'buggy', 'ape', 'formel', 'sattelzug' ] ) { F.reset(); const n = [ 1, - 1 ].map( ( e ) => cross( vid, f, e ) ); check( n.every( ( p, k ) => p.length === 1 && p[ 0 ].i === i && p[ 0 ].n === k + 1 && p[ 0 ].points * ( k + 1 ) > FOOT.base ), `${ id }: ${ vid } on footbridge ${ i } at ${ Math.round( f.x ) }, ${ Math.round( f.z ) } is paid ${ JSON.stringify( n ) }` ); } } );
		const paid = ( crowd, turn ) => { F.reset(); return cross( 'buggy', F.list[ 0 ], 1, crowd, turn )[ 0 ]?.points; }, alone = paid( 0 );
		check( Math.abs( paid( 1 ) / alone - 2 ) < 0.01 && Math.abs( paid( 3 ) / alone - 8 ) < 0.01, `${ id }: patrol cars watching do not double the points for a footbridge` );
		check( paid( 0, true ) === undefined, `${ id }: turning round on a footbridge pays` );
		// In a row on the same bridge less and less, another one in between makes it whole again
		F.reset();
		const row = [ 0, 0, 0, 1, 0, 0 ].map( ( i ) => cross( 'buggy', F.list[ i ], 1 )[ 0 ]?.n ).join();
		check( row === '1,2,3,1,1,2', `${ id }: footbridges wear off as ${ row }` );
		F.reset();

	}

	console.log( `  ${ F.list.length } footbridges, ${ F.list.map( ( f ) => `${ f.long.toFixed() } m` ).join( ', ' ) }` );
	console.log( `  ${ through } passages and ${ over } bridges driven` );
	check( through > 4 && over > 1, `${ id }: passages or bridges are missing` );

	// Into the river from every bank: sinks, and comes back onto dry land
	let dives = 0;
	for ( const [ a, b ] of city.quays ) {

		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = ( b[ 1 ] - a[ 1 ] ) / l, nz = - ( b[ 0 ] - a[ 0 ] ) / l, mx = ( a[ 0 ] + b[ 0 ] ) / 2, mz = ( a[ 1 ] + b[ 1 ] ) / 2, at = ( d ) => [ mx + nx * d, mz + nz * d ];
		if ( l < 12 || ! inArea( mx, mz, 25 ) || [ - 14, - 10, - 6, - 3 ].some( ( d ) => ! open( ...at( d ) ) || city.wet( ...at( d ) ) || walls( ...at( d ), 1 ).length ) || [ 1, 5, 9, 13, 17 ].some( ( d ) => ! city.sinks( ...at( d ) ) || [ ...city.around( ...at( d ), 3 ) ].some( ( o ) => o.kind === 'rail' ) ) ) continue;
		for ( const pace of [ 5, 22 ] ) {

			const car = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull );
			car.put( { x: at( - 14 )[ 0 ], y: 0, z: at( - 14 )[ 1 ], yaw: Math.atan2( nx, nz ), s: 0 } );
			car.nudge( 0, 0, nx * pace, nz * pace );
			let sunk = false, back = false;
			for ( let t = 0; t < 12 && ! back; t += STEP ) { car.step( { x: 0, z: sunk ? 0 : 0.5 } ); sunk ||= car.sunk; back = car.event === 'respawn'; }
			dives ++;
			check( sunk && back && ! city.sinks( car.x, car.z ) && open( car.x, car.z ), `${ id }: river at ${ mx.toFixed( 0 ) }, ${ mz.toFixed( 0 ) } with ${ pace } m/s: ${ sunk ? back ? 'comes back in a bad place' : 'does not come back' : 'does not sink' }` );

		}

	}

	console.log( `  ${ dives } dives into the river` );
	check( dives > 5, `${ id }: no bank to try` );

	// Wild driving with several cars: never inside a house, never out of the area, camera with a clear view
	const worst = { house: 0, out: 0, blind: 0, lid: 0, steps: 0, slow: 0 };
	for ( const [ n, vid ] of [ 'buggy', 'muscle', 'formel', 'duese', 'zitrusbus', 'stromer' ].entries() ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), rnd = seeded( 77 + n * 131 ), camera = new THREE.PerspectiveCamera( 60, 1.6, 0.1, 900 ), chase = new Chase( camera );
		car.begin();
		let steer = 0, gas = 1, nitro = false;
		for ( let i = 0; i < 60 * 150; i ++ ) {

			if ( i % 45 === 0 ) { steer = rnd() < 0.4 ? 0 : rnd() * 2 - 1; gas = car.speed < 1.5 && i % 90 ? - 1 : 1; nitro = rnd() < 0.3; }
			if ( i % 1500 === 0 && i ) {   // somewhere else

				for ( ;; ) { const s = city.streets[ rnd() * city.streets.length | 0 ], p = s.P[ 0 ]; if ( s.flags & 7 || ! inArea( ...p, 6 ) || ! open( ...p ) || walls( ...p, 1 ).length || city.sinks( ...p ) ) continue; car.put( { x: p[ 0 ], y: 0, z: p[ 1 ], yaw: Math.atan2( s.P[ 1 ][ 0 ] - p[ 0 ], s.P[ 1 ][ 1 ] - p[ 1 ] ), s: 0 } ); chase.snap = true; break; }

			}

			car.step( { x: steer, z: gas, nitro } );
			if ( car.event === 'respawn' ) chase.snap = true;
			worst.steps ++;
			if ( ! open( car.x, car.z ) ) worst.house ++;
			if ( ! inArea( car.x, car.z ) ) worst.out ++;
			if ( car.falling ) continue;
			chase.follow( car, { x: car.x, y: car.y - 0.5, z: car.z, yaw: car.yaw }, { spin: 0, orbit: 0 }, car.boost ? 1 : 0, STEP );
			const p = camera.position;
			if ( city.sight( car.x, car.z, p.x, p.z, p.y ) < 1 ) worst.blind ++;
			if ( p.y > city.ceiling( p.x, p.z ) - 0.2 && p.y < city.ceiling( p.x, p.z ) + 1 ) worst.lid ++;

		}

	}

	console.log( `  Wild driving: ${ JSON.stringify( worst ) }` );
	check( ! worst.house && ! worst.out, `${ id }: cars get into houses (${ worst.house }) or out of the area (${ worst.out })` );
	check( worst.blind < worst.steps * 0.002 && worst.lid < worst.steps * 0.002, `${ id }: the camera is behind a wall (${ worst.blind }) or in a ceiling (${ worst.lid }) of ${ worst.steps } steps` );

	// The start is on a road, and the walls around a car do not pile up
	const { start } = city, first = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull );
	first.begin();
	check( city.on( city.roads, start.x, start.z ) && open( start.x, start.z ) && ! walls( start.x, start.z, 1.5 ).length, `${ id }: bad start` );
	check( first.standing.size < 900 && first.standing.size === city.around( first.x, first.z ).size, `${ id }: ${ first.standing.size } walls in the world of a car` );
	check( CITY.reach - CITY.stride > 20, 'City: walls appear too late for fast cars' );

	jumps( id, check, track, stock );
	extras( id, check, track, stock );
	lights( id, check, track );
	yards( id, check, track, stock );
	police( id, check, track, stock, seeded, open );

}

// Every car gets across the river on every ramp, with and without nitro
function jumps( id, check, track, stock ) {

	const { city } = track, short = [];
	for ( const [ i, j ] of city.jumps.entries() ) for ( const vid of Object.keys( VEHICLES ) ) for ( const nitro of [ false, true ] ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), run = j.length + 22;
		car.put( { x: j.x - sin * run, y: 0, z: j.z - cos * run, yaw: j.yaw, s: 0 } );
		let there = false, wet = false, flown = false;
		for ( let t = 0; t < 8 && ! there && ! wet; t += STEP ) {

			const s = ( car.x - j.x ) * sin + ( car.z - j.z ) * cos;
			car.step( { x: Math.max( - 1, Math.min( 1, Math.sin( car.yaw - j.yaw ) * 2 ) ), z: 1, nitro } );
			flown ||= s > 1 && ! car.grounded;
			there = flown && car.grounded && s > 1; wet = car.event === 'fall';

		}

		if ( ! there ) short.push( `${ vid } at ramp ${ i }` );

	}

	check( ! short.length, `${ id }: do not get across the river: ${ short.join( ', ' ) }` );
	// The flanks are solid, and beside the ramp the street is flat
	for ( const j of city.jumps ) { const x = j.x - Math.sin( j.yaw ) * 2 + Math.cos( j.yaw ) * ( j.half + 1 ), z = j.z - Math.cos( j.yaw ) * 2 - Math.sin( j.yaw ) * ( j.half + 1 ); check( city.ground( x, z ).y <= 0 && city.jump( j.x - Math.sin( j.yaw ) * 0.1, j.z - Math.cos( j.yaw ) * 0.1 ).y > 2, `${ id }: ramp in the wrong place` ); }
	console.log( `  ${ city.jumps.length } ramps over the river` );

}

// Backyards: room to turn, a way in, out of sight from the streets, and donuts pay there and nowhere else
function yards( id, check, track, stock ) {

	const { city } = track, net = new StreetNet( city ), start = net.around( city.start.x, city.start.z, 40 ).find( ( n ) => n.part === net.main );
	const roads = city.streets.filter( ( s ) => ! ( s.flags & PATH ) && ! [ 'service', 'pedestrian' ].includes( s.kind ) ).flatMap( ( s ) => s.P );
	// Nose and tail stay out of the houses, head on, at an angle and backwards
	{

		const walls = [ ...city.around( city.start.x, city.start.z, 150 ) ].filter( ( o ) => o.kind === 'house' && o.l > 12 && o.from < 0.5 );
		let deep = 0, touched = 0, seed = 9;
		const rnd = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
		for ( let n = 0; n < 60; n ++ ) {

			const o = walls[ rnd() * walls.length | 0 ], vid = [ 'van', 'formel', 'ape' ][ n % 3 ], { hull } = VEHICLES[ vid ], back = n % 4 === 3, long = hull.reach + hull.radius;
			let nx = Math.cos( o.yaw ), nz = - Math.sin( o.yaw );
			if ( city.house( o.x + nx * 1.5, o.z + nz * 1.5 ) ) { nx = - nx; nz = - nz; }
			if ( [ 1.5, 3, 5, 6.5 ].some( ( d ) => city.house( o.x + nx * d, o.z + nz * d ) || city.sinks( o.x + nx * d, o.z + nz * d ) ) ) continue;
			const car = new Car( track, stock( vid ), hull );
			car.put( { x: o.x + nx * 5, y: 0, z: o.z + nz * 5, yaw: Math.atan2( - nx, - nz ) + ( back ? Math.PI : 0 ) + ( rnd() - 0.5 ), s: 0 } );
			for ( let t = 0; t < 2.5; t += STEP ) {

				car.step( { x: 0, z: back ? - 1 : 1 } );
				if ( car.touching.rail ) touched ++;
				for ( const e of [ 1, - 1 ] ) for ( const d of [ 0.4, 0.2, 0.1 ] ) if ( city.house( car.x + Math.sin( car.yaw ) * e * ( long - d ), car.z + Math.cos( car.yaw ) * e * ( long - d ) ) ) deep = Math.max( deep, d );

			}

		}

		check( touched && deep < 0.2, `${ id }: nose or tail ${ deep } m deep in a house, ${ touched } steps of contact` );

	}

	const spin = ( x, z, r, steer ) => {

		const car = new Car( track, stock( 'gruppeb' ), VEHICLES.gruppeb.hull ), style = new Style( () => {} ), paid = [];
		for ( let k = 0; k < 2; k ++ ) {

			const before = style.points;
			car.put( { x: x + r, y: 0, z, yaw: 0, s: 0 } );
			for ( let t = 0; t < 8; t += STEP ) { car.step( { x: steer, z: 1, nitro: false } ); style.yard( car, STEP ); }
			style.endDonuts(); style.combo = 1;
			paid.push( style.points - before );

		}

		return paid;

	};
	for ( const [ i, y ] of city.yards.entries() ) {

		const r = ( y.outer + y.rock ) / 2, name = `${ id }: backyard ${ i }`;
		let tight = 0;
		for ( let a = 0; a < 6.28; a += 0.1 ) for ( const d of [ y.rock + 1, r, y.outer - 0.5 ] ) { const x = y.x + Math.sin( a ) * d, z = y.z + Math.cos( a ) * d; if ( city.house( x, z ) || city.sinks( x, z ) || city.jump( x, z ) ) tight ++; }
		check( ! tight, `${ name } has no room for a donut` );
		const way = net.around( y.x, y.z, 45 ).some( ( n ) => n.part === net.main && net.clear( n.x, n.z, y.x + Math.sin( Math.atan2( n.x - y.x, n.z - y.z ) ) * r, y.z + Math.cos( Math.atan2( n.x - y.x, n.z - y.z ) ) * r ) && net.route( start, n ) );
		check( way, `${ name } cannot be reached` );
		const eyes = roads.filter( ( [ x, z ] ) => Math.hypot( x - y.x, z - y.z ) < 90 ), seen = eyes.filter( ( [ x, z ] ) => city.sight( y.x, y.z, x, z, 1 ) === 1 ).length;
		check( y.open || seen <= eyes.length * 0.15, `${ name } can be seen from ${ seen } of ${ eyes.length } places on the streets` );
		const best = [ 1, 0.6 ].map( ( s ) => spin( y.x, y.z, r, s ) ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] )[ 0 ];
		check( best[ 0 ] > 500, `${ name } pays ${ best[ 0 ] } for donuts` );
		check( best[ 1 ] < best[ 0 ], `${ name } pays the same again (${ best.join( ', ' ) })` );

	}

	// Worth it: there is time for donuts on the open one before the police turn up
	const plaza = city.yards.find( ( y ) => y.open ), late = [];
	for ( const vid of [ 'buggy', 'ape', 'formel', 'sattelzug' ] ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), pilot = new Pilot( net, car );
		car.begin();
		let t = 0;
		for ( ; t < 40 && city.yard( car.x, car.z ) !== plaza; t += STEP ) car.step( pilot.steer( plaza ) );
		late.push( `${ vid } ${ t.toFixed( 1 ) }` );
		check( t < 25, `${ id }: ${ vid } takes ${ t.toFixed() } s to the roundabout` );

	}

	console.log( `  donuts on the roundabout after ${ late.join( ', ' ) } s` );
	const { x, z } = city.start;
	check( spin( x, z, 0, 1 )[ 0 ] === 0, `${ id }: donuts pay in the middle of the street` );
	console.log( `  ${ city.yards.length } places for donuts, ${ city.yards.length - 1 } of them backyards` );

}

// Never green both ways, points only at red, at speed, in the right direction, and not over and over again
function lights( id, check, track ) {

	const { lights: L } = track.city, both = L.junctions.filter( ( j ) => new Set( j.lines.map( ( l ) => l.group ) ).size > 1 );
	check( L.junctions.length > 8 && both.length > 2, `${ id }: only ${ L.junctions.length } junctions with traffic lights` );
	let clash = 0, dark = 0;
	const seen = new Map( L.lines.map( ( l ) => [ l, new Set() ] ) );
	for ( L.clock = 0; L.clock < LIGHTS.cycle; L.clock += 0.1 ) {

		for ( const l of L.lines ) seen.get( l ).add( L.state( l ) );
		for ( const j of both ) if ( new Set( j.lines.filter( ( l ) => L.state( l ) !== 'red' ).map( ( l ) => l.group ) ).size > 1 ) clash ++;

	}

	for ( const s of seen.values() ) if ( s.size < 3 ) dark ++;
	check( ! clash && ! dark, `${ id }: both ways may go (${ clash }) or a light is stuck (${ dark })` );
	const drive = ( l, state, speed, back = false ) => {

		L.reset(); L.clock = 0;
		while ( L.state( l ) !== state ) L.clock += 0.1;
		const sin = Math.sin( l.yaw ), cos = Math.cos( l.yaw ), e = back ? - 1 : 1, at = ( d ) => ( { x: l.x + sin * d * e, z: l.z + cos * d * e, speed, falling: 0 } );
		L.step( 0, at( - 0.2 ) );
		return [ L.step( 0, at( 0.2 ) ), L.step( 0, at( - 0.2 ) ), L.step( 0, at( 0.2 ) ) ];

	};
	let wrong = 0;
	for ( const l of L.lines ) {

		const alone = ! L.lines.some( ( o ) => o !== l && Math.hypot( o.x - l.x, o.z - l.z ) < o.half + l.half + 2 ), [ first, , again ] = drive( l, 'red', 15 );
		if ( ! ( first?.points > LIGHTS.base ) || again || drive( l, 'green', 15 )[ 0 ] && alone || drive( l, 'red', 3 )[ 0 ] || alone && drive( l, 'red', 15, true )[ 0 ] ) wrong ++;

	}

	check( ! wrong, `${ id }: ${ wrong } of ${ L.lines.length } stop lines do not count red lights properly` );
	L.reset();
	console.log( `  ${ L.junctions.length } junctions with traffic lights, ${ L.lines.length } stop lines` );

}

// The police: find their way everywhere, arrest whoever stands still, stay close to whoever flees
function police( id, check, track, stock, seeded, open ) {

	const rnd = seeded( 4711 ), { city } = track;
	const chase = ( vid, on ) => { const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), springs = new Suspension( VEHICLES[ vid ].trailer ); car.begin(); return { car, springs, hunt: new Hunt( track, { car, springs, vehicle: vid }, on, rnd ) }; };
	const { net } = chase( 'buggy' ).hunt, some = () => net.town[ rnd() * net.town.length | 0 ];
	const share = net.town.length / net.nodes.length;
	check( share > 0.9, `${ id }: only ${ Math.round( share * 100 ) } % of the streets hang together` );
	let lost = 0;
	for ( let i = 0; i < 100; i ++ ) if ( ! net.route( some(), some() ) ) lost ++;
	check( ! lost, `${ id }: ${ lost } of 100 ways not found` );

	// Standing still, the police known to be coming
	const times = [];
	for ( let i = 0; i < 12; i ++ ) {

		let busted = false;
		const { car, hunt } = chase( 'buggy', ( kind ) => { busted ||= kind === 'busted'; } ), p = some();
		car.put( { x: p.x, y: 0, z: p.z, yaw: rnd() * 6, s: 0 } );
		hunt.running = true; hunt.clock = HUNT.start;
		let t = 0;
		for ( ; t < 90 && ! busted; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( busted, `${ id }: nobody arrests a car standing at ${ p.x.toFixed() }, ${ p.z.toFixed() }` );
		times.push( Math.round( t ) );

	}

	// Houses: no gap in any wall, the landmarks are what they should be, no advertising in the air above the eaves
	{

		furnish( city, city.places );
		const gaps = city.fronts.filter( ( f ) => plots( f.h, f.a, f.b ).some( ( p ) => { const L = storeys( f.h, f, p.look ); return L[ 0 ][ 1 ] !== f.h.base || Math.abs( L.at( - 1 )[ 2 ] - f.h.eaves ) > 0.01 || L.some( ( s, i ) => ! s[ 0 ] || s[ 0 ].startsWith( 'undefined' ) || s[ 2 ] <= s[ 1 ] && f.h.eaves > f.h.base || i && Math.abs( s[ 1 ] - L[ i - 1 ][ 2 ] ) > 0.01 ); } ) );
		check( ! gaps.length, `${ id }: ${ gaps.length } walls with gaps, the first of a house of kind ${ gaps[ 0 ]?.h.kind }, ${ gaps[ 0 ]?.h.high } m` );
		check( city.houses.every( ( h ) => h.eaves <= h.high && ( ! h.roof || h.roof.rise > 0 && h.eaves > h.base ) ), `${ id }: a roof does not fit its house` );
		const kinds = {};
		for ( const h of city.houses ) kinds[ h.kind ] = ( kinds[ h.kind ] || 0 ) + 1;
		check( ! city.places.length || city.places.every( ( p ) => kinds[ p.kind ] ) && city.houses.filter( ( h ) => h.kind === 'power' && h.high > 120 ).length === 3, `${ id }: a landmark is missing` );
		const loose = [ ...city.ads.boards, ...city.ads.neons ].filter( ( o ) => { const h = city.house( o.x - Math.sin( o.yaw ) * 0.3, o.z - Math.cos( o.yaw ) * 0.3 ); return h && o.y + o.h > h.eaves + 0.05; } );
		check( ! loose.length, `${ id }: ${ loose.length } signs stick out above the eaves` );
		console.log( `  Houses: ${ Object.entries( kinds ).map( ( [ k, n ] ) => `${ n } ${ k }` ).join( ', ' ) }, ${ city.houses.filter( ( h ) => h.roof ).length } with a roof` );

	}

	// Trams: nothing on their tracks, every line gets through, stops where it should, and none comes too close to another
	if ( city.trams ) {

		const T = city.trams, [ x0, x1, z0, z1 ] = city.area, inArea = ( x, z, m = 0 ) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m;
		const spots = T.routes.flatMap( ( r ) => { const L = []; for ( let s = r.s0 + 14; s < r.s1 - 14; s += 2 ) L.push( T.on( r, s ) ); return L; } ).filter( ( [ x, z ] ) => inArea( x, z ) );
		const blocked = spots.filter( ( [ x, z ] ) => city.house( x, z ) || city.sinks( x, z ) || city.yard( x, z ) || city.lamps.near.around( x - 2, x + 2, z - 2, z + 2 ).size && city.lamps.list.some( ( p ) => Math.hypot( p.x - x, p.z - z ) < 1.6 ) || [ ...city.trees, ...city.lights.lines.map( ( l ) => l.pole ) ].some( ( p ) => Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) < 1.5 ) );
		check( ! blocked.length, `${ id }: ${ blocked.length } places on the tracks are blocked, the first at ${ blocked[ 0 ]?.map( Math.round ) }` );
		// A fixed clock, Monday morning when there is most to do: 7.00 in Hannover
		const RUSH = Date.UTC( 2026, 11, 28, 6 ), { lapse } = TRAMS;
		T.reset( RUSH );
		const spread = ( b ) => [ - 0.45, - 0.15, 0.15, 0.45 ].map( ( u ) => [ b.x + Math.sin( b.yaw ) * b.l * u, b.z + Math.cos( b.yaw ) * b.l * u ] ), idle = new Map(), served = new Map();
		let close = Infinity, wait = 0, through = 0, stops = 0, late = 0, early = 0, before = new Set( T.trams );
		const resting = new Map(), leaving = () => { for ( const t of T.trams ) { if ( resting.get( t ) > 0 && t.rest <= 0 ) { const d = ( T.now - t.due[ t.stop - 1 ] ) / 1000 / TRAMS.lapse; stops ++; late = Math.max( late, d ); early = Math.max( early, - d ); } resting.set( t, t.rest ); } };
		for ( let i = 0; i < 40 * 60 * 20; i ++ ) {

			T.step( 0.05, [] ); leaving();
			for ( const t of before ) if ( ! T.trams.includes( t ) ) { through ++; if ( t.stop === t.route.stops.length ) served.set( t.route, true ); }
			before = new Set( T.trams );
			for ( const t of T.trams ) { const w = t.v < 0.05 ? ( idle.get( t ) || 0 ) + 0.05 : 0; idle.set( t, w ); wait = Math.max( wait, w ); }
			if ( i % 10 ) continue;
			const all = [ ...T.trams, ...T.parked ];
			all.forEach( ( a, k ) => all.slice( k + 1 ).forEach( ( b ) => { for ( const p of a.parts ) for ( const q of b.parts ) if ( ! p.out && ! q.out && Math.hypot( p.x - q.x, p.z - q.z ) < 13 ) for ( const u of spread( p ) ) for ( const v of spread( q ) ) close = Math.min( close, Math.hypot( u[ 0 ] - v[ 0 ], u[ 1 ] - v[ 1 ] ) ); } ) );

		}

		check( close > TRAMS.wide + 0.2, `${ id }: two trams get as close as ${ close.toFixed( 2 ) } m` );
		check( wait < 45, `${ id }: a tram waits for ${ wait.toFixed() } s` );
		// The rest in real time. Evening and the night from Friday to Saturday, with the ways into the depot, out of it and line 12
		TRAMS.lapse = 1;
		for ( const [ from, hours ] of [ [ Date.UTC( 2026, 11, 28, 19, 30 ), 1.2 ], [ Date.UTC( 2027, 0, 1, 23, 50 ), 1 ], [ Date.UTC( 2026, 11, 29, 2, 30 ), 3 ] ] ) {

			T.reset( from );
			for ( let i = 0, was = new Set(); i < hours * 36000; i ++ ) { T.step( 0.1, [] ); leaving(); for ( const t of was ) if ( ! T.trams.includes( t ) && t.stop === t.route.stops.length ) served.set( t.route, true ); was = new Set( T.trams ); }

		}

		check( served.size === T.routes.length, `${ id }: only ${ served.size } of ${ T.routes.length } lines get through` );
		check( late < 20 && early < 5, `${ id }: trams are up to ${ late.toFixed() } s late and ${ early.toFixed() } s early` );
		// Boards: what they say is in the timetable, also on a Sunday, on a holiday and in summer
		check( T.boards.length === T.stops.length, `${ id }: only ${ T.boards.length } of ${ T.stops.length } stops have a board` );
		const goethe = T.stops.map( ( _, i ) => i ).filter( ( i ) => T.names[ i ] === 'Goetheplatz' );
		for ( const [ when, ...said ] of [ [ Date.UTC( 2026, 11, 28, 6, 0, 30 ), '10 Ahlem 7.07', '10 Main Station 7.04' ], [ Date.UTC( 2027, 0, 3, 11 ), '10 Ahlem 12.03', '10 Main Station 12.04' ], [ Date.UTC( 2027, 2, 29, 10 ), '10 Ahlem 12.03', '10 Main Station 12.04' ], [ Date.UTC( 2027, 5, 30, 18, 57 ), '10 Depot 20.59', '10 Main Station 21.03' ] ] ) {

			T.reset( when );
			const got = goethe.map( ( i ) => T.coming( i )[ 0 ] ).map( ( o ) => `${ o.line } ${ o.to } ${ clock( o.due ) }` );
			check( said.every( ( s ) => got.includes( s ) ), `${ id }: at ${ clock( when ) } the boards say ${ got.join( ', ' ) } instead of ${ said.join( ', ' ) }` );

		}

		// Twenty times as fast: the clock runs ahead, more trams, still none too close (above), and back to normal
		TRAMS.lapse = 20; T.reset( RUSH ); for ( let i = 0; i < 600; i ++ ) T.step( 0.05, [] );
		check( Math.abs( T.now - RUSH - 600e3 ) < 100 && T.trams.length > 3, `${ id }: the timetable does not run faster` );
		TRAMS.lapse = lapse;
		T.reset( RUSH );
		check( T.parked.length > 2, `${ id }: only ${ T.parked.length } trams in the depot` );
		// A car standing on the tracks: with room to brake the tram does not even touch it. One that drives into its side bounces off
		const free = () => T.trams.find( ( t ) => t.v > TRAMS.pace * 0.8 && t.s < t.route.s1 - 120 && inArea( ...T.on( t.route, t.s + 30 ), 5 ) );
		for ( let i = 0; i < 12000 && ! free(); i ++ ) T.step( 0.05, [] );
		const t = free(), [ x, z ] = T.on( t.route, t.s + 30 ), car = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull );
		car.put( { x, y: 0, z, yaw: t.parts[ 0 ].yaw + 1.5, s: 0 } );
		let rang = 0;
		for ( let i = 0; i < 600; i ++ ) { T.step( STEP, [ car ] ); if ( t.rung ) rang ++; car.step( { x: 0, z: 0 } ); }
		check( rang && t.v < 0.05 && Math.hypot( car.x - x, car.z - z ) < 0.3, `${ id }: the tram rings ${ rang } times, still does ${ t.v.toFixed( 1 ) } m/s and shoves the car ${ Math.hypot( car.x - x, car.z - z ).toFixed( 1 ) } m` );
		// Held up for more than 30 s there is a badge for it, but not for the time at a stop, nor if somebody else is in the way
		{

			const b = new Badges( { get: () => null, set() {} }, () => {} ), other = { x: x0, y: 0, z: z0 }, before = T.delay;
			b.ctx = { vehicle: 'buggy', custom: true, track: id };
			for ( let i = 0; i < 900; i ++ ) T.step( STEP, [ other, car ] );
			check( T.delay === before && before > 2 && before < 10, `${ id }: ${ before.toFixed( 1 ) } s of delay in 10 s, ${ T.delay.toFixed( 1 ) } s after somebody else was in the way` );
			// Twenty seconds, off the track for a moment, and from the start again
			for ( let i = 0; i < 1200; i ++ ) T.step( STEP, [ car ] );
			const most = T.delay;
			for ( let i = 0; i < 30; i ++ ) T.step( STEP, [ other ] );
			check( Math.abs( most - 20 ) < 0.1 && t.v > 0.1 && ! t.kept, `${ id }: ${ most.toFixed( 1 ) } s of delay in 20 s, and ${ t.kept.toFixed( 1 ) } s once the tram rolls again` );
			for ( let i = 0; i < 600 && ( t.v > 0 || ! t.kept ); i ++ ) T.step( STEP, [ car ] );
			let s = t.kept;
			for ( ; s < 60 && ! b.got.delay; s += STEP ) { T.step( STEP, [ car ] ); b.hold( T.delay ); }
			check( b.got.delay && Math.abs( s - DELAY ) < 0.1, `${ id }: badge for the delay after ${ s.toFixed( 1 ) } s` );
			t.rest = 5; for ( let i = 0; i < 240; i ++ ) T.step( STEP, [ car ] );
			check( ! t.kept, `${ id }: the time at a stop counts as a delay` );
			T.reset( RUSH ); check( ! T.delay, `${ id }: the delay outlives the run` );
			for ( let i = 0; i < 6000; i ++ ) T.step( 0.05, [ other ] );
			check( ! T.delay, `${ id }: trams are delayed without anybody in the way` );

		}
		const b = T.parked[ 0 ].parts[ 1 ], c = Math.cos( b.yaw ), s = Math.sin( b.yaw );
		let into = Infinity, hit = 0;
		for ( const e of [ 1, - 1 ] ) { car.put( { x: b.x + c * 5 * e, y: 0, z: b.z - s * 5 * e, yaw: 0, s: 0 } ); car.nudge( 0, 0, - c * 25 * e, s * 25 * e ); for ( let i = 0; i < 40; i ++ ) { car.step( { x: 0, z: 0 } ); hit = Math.max( hit, car.hit ); into = Math.min( into, ( ( car.x - b.x ) * c - ( car.z - b.z ) * s ) * e ); } }
		check( into > TRAMS.wide / 2 && hit > 5, `${ id }: a car gets into a tram, ${ into.toFixed( 2 ) } m from its middle` );
		console.log( `  Trams: ${ T.routes.length } lines, ${ through } through in 40 min, up to ${ late.toFixed() } s late at ${ stops } stops, never closer than ${ close.toFixed( 1 ) } m, longest wait ${ wait.toFixed() } s, ${ T.parked.length } in the depot` );
		// From here on they are on their way while the police chase
		T.reset( RUSH );

	}

	// Fleeing by the same skill at the wheel, long enough for reinforcements
	const flight = [];
	let missed = 0;
	for ( const vid of [ 'buggy', 'ape', 'formel', 'sattelzug' ] ) {

		let near = Infinity, stuck = 0, house = 0, goal = some(), t = 0, busted = 0;
		const { car, springs, hunt } = chase( vid, ( kind, d ) => { if ( kind === 'busted' ) busted = d; } ), pilot = new Pilot( net, car );
		for ( ; t < 75 && ! busted; t += STEP ) {

			if ( pilot.lost > 4 || Math.hypot( goal.x - car.x, goal.z - car.z ) < 12 ) { goal = some(); pilot.reset(); }
			city.trams?.step( STEP, [ car, ...hunt.out.map( ( c ) => c.car ) ] );
			car.step( pilot.steer( goal ) ); springs.step( car, STEP ); hunt.step();
			if ( near === Infinity && hunt.far < 25 ) near = t;
			for ( const { car: c, pilot: p } of hunt.out ) { stuck = Math.max( stuck, p.lost ); if ( ! open( c.x, c.z ) ) house ++; }

		}

		flight.push( `${ vid } reached after ${ near.toFixed() } s${ busted ? `, arrested after ${ busted.toFixed() }` : '' }` );
		if ( near === Infinity ) missed ++;
		check( busted || hunt.sent > 1, `${ id }: no reinforcements` );
		check( stuck < HUNT.lost * 2 + 0.1 && ! house, `${ id }: the police are stuck for ${ stuck.toFixed( 1 ) } s or in a house (${ house }) chasing ${ vid }` );

	}

	// The same with realistic physics, for everybody. Whoever changes over in the middle takes the police along
	const real = [];
	for ( const vid of [ 'muscle', 'ape', 'zehner' ] ) for ( let tries = 0, met = false; tries < 3 && ! met; tries ++ ) {   // the way is picked at random, and now and then a fast car is gone before they have a clue

		let near = 0, n = 0, stuck = 0, house = 0, spins = 0, goal = some(), t = 0, busted = 0;
		const { car, springs, hunt } = chase( vid, ( kind, d ) => { if ( kind === 'busted' ) busted = d; } ), pilot = new Pilot( net, car );
		car.mount( REAL[ vid ] );
		for ( ; t < 75 && ! busted; t += STEP ) {

			if ( pilot.lost > 4 || Math.hypot( goal.x - car.x, goal.z - car.z ) < 12 ) { goal = some(); pilot.reset(); }
			car.step( pilot.steer( goal ) ); springs.step( car, STEP ); hunt.step();
			for ( const c of hunt.out ) {

				n ++; if ( Math.hypot( c.car.x - car.x, c.car.z - car.z ) < 40 ) near ++;
				stuck = Math.max( stuck, c.pilot.lost ); if ( ! open( c.car.x, c.car.z ) ) house ++;
				const round = c.car.sideways > 1.2 && c.car.speed > 5; if ( round && ! c.round ) spins ++; c.round = round;
				if ( ! c.car.chassis || ! Number.isFinite( c.car.x + c.car.yaw + c.car.chassis.h ) ) house += 1e6;

			}

		}

		met = near > 0;
		real.push( `${ vid } ${ busted ? `arrested after ${ busted.toFixed() } s` : 'got away' }, ${ spins } spins` );
		check( ( met || tries < 2 ) && stuck < HUNT.lost * 2 + 0.1 && ! house, `${ id }: realistic police chasing ${ vid }: close ${ near } of ${ n } steps, stuck for ${ stuck.toFixed( 1 ) } s, in a house or without wheels ${ house }` );
		check( spins < 12, `${ id }: realistic police spin ${ spins } times chasing ${ vid }` );
		car.mount( null ); hunt.done = false; hunt.held = 0; hunt.step();
		check( hunt.out.every( ( c ) => ! c.car.chassis ), `${ id }: the police keep realistic physics when the player goes back to the simple one` );

	}

	console.log( `  Realistic police: ${ real.join( '; ' ) }` );
	// Standing still they get everybody that way, too
	for ( let i = 0; i < 6; i ++ ) {

		let busted = false;
		const { car, hunt } = chase( 'buggy', ( kind ) => { busted ||= kind === 'busted'; } ), p = some();
		car.mount( REAL.buggy ); car.put( { x: p.x, y: 0, z: p.z, yaw: rnd() * 6, s: 0 } );
		hunt.running = true; hunt.clock = HUNT.start;
		for ( let t = 0; t < 90 && ! busted; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( busted, `${ id }: realistic police do not arrest a car standing at ${ p.x.toFixed() }, ${ p.z.toFixed() }` );

	}

	const riding = ( on ) => { if ( city.trams ) city.trams.live = on; };   // out of the way for everything that does not let them drive
	riding( false );
	check( missed < 2, `${ id }: the police never get close to ${ missed } of 4 cars` );

	// Ten donuts in a backyard, and the neighbours give the police the address. Not before, and they do come
	const visits = [];
	for ( const [ i, y ] of city.yards.entries() ) {

		let calls = 0;
		const { car, hunt } = chase( 'buggy', ( kind ) => { if ( kind === 'neighbours' ) calls ++; } ), spot = net.yards[ i ], old = net.town.reduce( ( a, n ) => Math.abs( Math.hypot( n.x - y.x, n.z - y.z ) - 250 ) < Math.abs( Math.hypot( a.x - y.x, a.z - y.z ) - 250 ) ? n : a );
		car.put( { x: spot.x, y: 0, z: spot.z, yaw: 0, s: 0 } );
		hunt.running = true; hunt.clock = HUNT.start;
		hunt.learn( old.x, old.z, 0, 0, hunt.clock, 0 );
		for ( let n = 1; n < HUNT.patience; n ++ ) hunt.donut( y );
		check( ! calls && hunt.known.x === old.x, `${ id }: the neighbours of backyard ${ i } have no patience` );
		hunt.donut( y ); hunt.donut( y );
		check( calls === 1 && Math.hypot( hunt.known.x - car.x, hunt.known.z - car.z ) < 1, `${ id }: nobody calls the police to backyard ${ i }` );
		let t = 0;
		for ( ; t < 60 && ! hunt.seen; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( hunt.seen, `${ id }: the police do not find backyard ${ i } after a call` );
		visits.push( Math.round( t ) );

	}

	console.log( `  police in the backyards ${ visits.join( ', ' ) } s after the call` );

	// Lying low for the stealth badge: rolling quietly around the stack of a backyard it can be won, parked it cannot,
	// because passers-by call the police. Being seen or moving on starts it all over, and without police it does not count
	{

		const lie = ( y, seed, roll ) => {

			const b = new Badges( { get: () => null, set() {} } ), { car, hunt } = chase( 'buggy' ), r = ( y.rock + y.outer ) / 2, clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
			b.ctx = { vehicle: 'buggy', custom: false };
			hunt.random = seeded( seed ); hunt.running = true;
			hunt.clock = Math.max( HUNT.start, Math.hypot( y.x - city.start.x, y.z - city.start.z ) / 15 );   // as long as it takes to get there
			hunt.learn( city.start.x, city.start.z, 0, 0, 0, 0 );
			car.put( { x: y.x + r, y: 0, z: y.z, yaw: Math.PI, s: 0 } );
			let t = 0, most = 0;
			for ( ; t < STEALTH + 10 && ! hunt.done && ! b.got.stealth; t += STEP ) {

				const dx = car.x - y.x, dz = car.z - y.z, e = Math.atan2( dx, dz ) + Math.PI / 2 + clamp( ( Math.hypot( dx, dz ) - r ) * 0.25 ) - car.yaw;
				car.step( roll ? { x: clamp( - 3 * Math.atan2( Math.sin( e ), Math.cos( e ) ) ), z: clamp( ( 4.4 - car.speed ) * 0.6 ) } : { x: 0, z: 0 } );
				hunt.step(); b.lurk( hunt.lurk?.t || 0 ); most = Math.max( most, hunt.lurk?.t || 0 );

			}
			return { won: !! b.got.stealth, most, t };

		};
		const quiet = city.yards.filter( ( y ) => ! y.open ), runs = [];
		for ( let seed = 1; seed <= 4 && ! runs.some( ( q ) => q.won ); seed ++ ) for ( const y of quiet ) { runs.push( lie( y, seed, true ) ); if ( runs.at( - 1 ).won ) break; }
		check( runs.some( ( q ) => q.won ), `${ id }: nobody can lie low for ${ STEALTH } s, at most ${ Math.max( ...runs.map( ( q ) => q.most ) ).toFixed() }` );
		const parked = quiet.map( ( y, i ) => lie( y, i + 1, false ) );
		check( ! parked.some( ( q ) => q.won ), `${ id }: parked in a backyard the police never come` );

		const { car, hunt } = chase( 'buggy' ), at = ( x ) => { car.x = x; hunt.hide(); return hunt.lurk?.t || 0; }, x = car.x;
		hunt.unseen = 99; at( x ); check( ! at( x ), `${ id }: lying low counts without police` );
		hunt.cops[ 0 ].here = true; at( x + HUNT.lurk - 1 ); check( at( x ) > 0 && ! at( x + HUNT.lurk + 1 ), `${ id }: lying low goes on elsewhere, or not in one place` );
		at( car.x ); hunt.unseen = 0; check( ! at( car.x ) && ! hunt.lurk, `${ id }: lying low in front of the police` );
		console.log( `  lying low for ${ STEALTH } s: won in run ${ runs.length }, parked for ${ Math.max( ...parked.map( ( q ) => q.most ) ).toFixed() } s at most` );

	}

	// Realistic physics, across a passage of the Ihme-Zentrum, bumper to wall at both ends: full lock to and fro gets it out
	for ( const [ vid, x, z, yaw ] of [ [ 'elfer', - 379.18, 143.78, 0.37 ], [ 'elfer', - 441.76, 54.41, 5.54 ], [ 'elfer', - 463.85, 173.9, 0.97 ], [ 'muscle', - 459.75, 167, 3.85 ] ] ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull );
		let free = 99;
		car.mount( REAL[ vid ] ); car.chassis.guard = 0;
		for ( const side of [ 1, - 1 ] ) {

			car.put( { x, y: 0, z, yaw, s: 0 } );
			for ( let t = 0, dir = 1, since = 0; t < 25 && t < free; t += STEP ) {

				car.step( { x: side * dir, z: dir } );
				if ( ( since += STEP ) > 0.8 && car.speed < 0.3 || since > 2.5 ) { dir = - dir; since = 0; }
				if ( Math.hypot( car.x - x, car.z - z ) > 5 ) free = t;

			}

		}
		check( free < 99, `${ id }: ${ vid } is stuck across the passage at ${ x }, ${ z }` );

	}

	// The badge for exploring: about a hundred squares, every one that counts can be driven into from the one before,
	// each counts once, across all chases, and not with a custom setup
	{

		const [ x0, x1, z0, z1 ] = city.area, all = openFields( city, net ), { cols, rows } = fieldsOf( city ), kept = {}, store = { get: ( k ) => kept[ k ] ?? null, set( k, v ) { kept[ k ] = v; } }, ctx = { vehicle: 'buggy', custom: false, track: id };
		check( all.size > 85 && all.size < 115 && all.size >= cols * rows - 3, `${ id }: ${ all.size } of ${ cols * rows } squares to explore` );
		check( fieldAt( city, x0 - 1, z0 ) < 0 && fieldAt( city, x1 + 1, z1 - 1 ) < 0 && fieldAt( city, x1 - 0.1, z1 - 0.1 ) === cols * rows - 1, `${ id }: squares beyond the edge` );
		check( [ ...all ].every( ( i ) => { const [ a, b, w, h ] = fieldBox( city, i ); return fieldAt( city, a + w / 2, b + h / 2 ) === i && ( w === FIELD || i % cols === cols - 1 ) && ( h === FIELD || i >= cols * ( rows - 1 ) ); } ), `${ id }: squares are not square` );
		let b = new Badges( store ), news = 0;
		b.ctx = { ...ctx, custom: true }; for ( const i of all ) b.visit( i, all );
		check( ! b.got[ 'explore.' + id ] && ! b.count.fields[ id ], `${ id }: explored with a custom setup` );
		b.ctx = ctx;
		const car = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull ), pilot = new Pilot( net, car ), todo = new Set( all ), missed = [];
		car.begin();
		let time = 0;
		while ( todo.size ) {

			// The closest one next, the places furthest inside it first
			const inner = ( n, i ) => { const [ x, z, w, h ] = fieldBox( city, i ); return Math.min( n.x - x, x + w - n.x, n.z - z, z + h - n.z ); };
			const next = [ ...todo ].map( ( i ) => { const [ x, z, w, h ] = fieldBox( city, i ); return [ Math.hypot( x + w / 2 - car.x, z + h / 2 - car.z ), i ]; } ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] )[ 0 ][ 1 ];
			const spots = net.town.filter( ( n ) => fieldAt( city, n.x, n.z ) === next ).sort( ( p, q ) => inner( q, next ) - inner( p, next ) );
			for ( const goal of [ spots[ 0 ], spots[ spots.length >> 1 ], spots.at( - 1 ) ] ) {

				if ( ! todo.has( next ) ) break;
				if ( goal !== spots[ 0 ] ) car.begin();   // the pilot gets lost in blind alleys, so once more from the start
				pilot.reset();
				for ( let t = 0; t < 60 && todo.has( next ); t += STEP ) {

					car.step( pilot.steer( goal ) ); time += STEP;
					const f = fieldAt( city, car.x, car.z );
					if ( ! car.falling && ! car.sunk ) { if ( b.visit( f, all ) ) news ++; todo.delete( f ); }

				}

			}
			if ( todo.delete( next ) ) missed.push( next );
			if ( todo.size === 40 ) { b = new Badges( store ); b.ctx = ctx; }   // another day

		}
		check( ! missed.length, `${ id }: no way into the squares ${ missed.map( ( i ) => fieldBox( city, i ).map( Math.round ) ).join( ' | ' ) }` );
		check( b.got[ 'explore.' + id ] && BADGES.find( ( q ) => q.id === 'explore.' + id ).name === `Explored all of ${ TRACKS[ id ].name }` && Object.keys( b.got ).length === 1 && news === all.size, `${ id }: explored everything, but ${ news } of ${ all.size } counted` );
		console.log( `  exploring: ${ all.size } of ${ cols } × ${ rows } squares, all in ${ ( time / 60 ).toFixed( 1 ) } min` );

	}

	// Donuts under their eyes: double for every patrol car that sees them from close by, not for those far off or behind a house
	{

		const plaza = city.yards.find( ( y ) => y.open ), { car, hunt } = chase( 'buggy' ), at = ( d, a ) => ( { x: plaza.x + Math.sin( a ) * d, z: plaza.z + Math.cos( a ) * d } );
		car.put( { x: plaza.x + 7, y: 0, z: plaza.z, yaw: 0, s: 0 } );
		const free = []; for ( let a = 0; a < 6.2; a += 0.3 ) free.push( at( 25, a ) );
		const far = free.map( ( _, i ) => at( 130, i * 0.3 ) ).concat( Array.from( { length: 60 }, ( _, i ) => at( 105 + i % 5 * 10, i * 0.7 ) ) ).find( ( p ) => city.sight( p.x, p.z, car.x, car.z, 1 ) === 1 ), hidden = Array.from( { length: 200 }, ( _, i ) => at( 60 + i % 6 * 5, i * 0.37 ) ).find( ( p ) => city.sight( p.x, p.z, car.x, car.z, 1 ) < 1 );
		const watched = ( places ) => {

			hunt.cops.forEach( ( c, i ) => { const p = places[ i ]; c.here = !! p; if ( ! p ) return; c.car.put( { x: p.x, y: 0, z: p.z, yaw: Math.atan2( car.x - p.x, car.z - p.z ), s: 0 } ); c.sees = hunt.spots( c ); } );
			const style = new Style( () => {} );
			style.free = true; style.place = plaza; style.crowd = hunt.crowd;
			style.countDonut( car, true, 0, 0, 5, 3, 10 );
			return [ hunt.crowd, style.points ];

		};
		const worn = new Style( () => {} ), row = [ 0, 0, 1, 0, 0 ].map( ( i ) => { worn.free = true; worn.place = city.yards[ i ]; worn.points = 0; worn.countDonut( car, true, 0, 0, 5, 3, 10 ); return worn.points; } );
		check( row[ 1 ] * 2 === row[ 0 ] && row[ 2 ] === row[ 0 ] && row[ 3 ] === row[ 0 ] && row[ 4 ] === row[ 1 ], `${ id }: donuts wear off as ${ row.join() }` );
		const [ , plain ] = watched( [] ), counts = [ 1, 3, 5, 8 ].map( ( n ) => [ n, ...watched( free.slice( 0, n ) ) ] );
		check( plain > 0 && counts.every( ( [ n, crowd, points ] ) => crowd === n && points === plain * 2 ** n ), `${ id }: donuts under the eyes of the police pay ${ plain }, ${ counts.map( ( c ) => c.join( '/' ) ).join( ', ' ) }` );
		check( far && hidden && watched( [ far, hidden ] )[ 0 ] === 0, `${ id }: patrol cars far off or behind a house count as an audience` );
		console.log( `  a donut for ${ plain } points pays ${ counts.map( ( [ n, , p ] ) => `${ p } before ${ n }` ).join( ', ' ) } patrol cars` );

	}

	// Easy chase: surrounded and rammed for a minute without any harm, while the helicopter comes early. Otherwise that is the end
	{

		const run = ( easy ) => {

			const said = [], { car, hunt } = chase( 'buggy', ( kind ) => said.push( kind ) ), p = city.start;
			hunt.reset( easy );
			car.put( { x: p.x, y: 0, z: p.z, yaw: p.yaw || 0, s: 0 } );
			hunt.running = true; hunt.clock = CHOPPER.easy - 30; hunt.sent = 3;
			hunt.learn( car.x, car.z, 0, 0, hunt.clock );
			hunt.cops.slice( 0, 3 ).forEach( ( c, i ) => { hunt.turnUp( c, 20, 90 ); c.nr = i; } );
			let came = null, held = 0;
			for ( let t = 0; t < 60 && ! hunt.done; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); held = Math.max( held, hunt.held ); if ( came === null && hunt.chopper.here ) came = hunt.clock; }
			for ( let i = 0; i < 3 && ! hunt.done; i ++ ) { Object.assign( car, { yaw: 0, vx: 0, vz: 0 } ); Object.assign( hunt.cops[ 0 ].car, { yaw: Math.PI, vx: 0, vz: - HUNT.crash - 5 } ); hunt.hit( hunt.cops[ 0 ], 0, 1 ); hunt.clock += HUNT.mercy + 0.1; }
			return { done: hunt.done, held, came, warned: said.includes( 'warned' ), mixed: hunt.mixed, near: hunt.far };

		};
		const easy = run( true ), hard = run( false );
		check( ! easy.done && ! easy.held && ! easy.warned && easy.mixed && easy.near < 20, `${ id }: easy chase: ${ JSON.stringify( easy ) }` );
		check( Math.abs( easy.came - CHOPPER.easy ) < 0.1, `${ id }: easy chase: the helicopter comes after ${ easy.came } s` );
		check( hard.done && ! hard.mixed && hard.came === null, `${ id }: not an easy chase, but ${ JSON.stringify( hard ) }` );

	}

	// Shooting down the helicopter: missiles for it turn up with it, lock on only in plain view, and the next one comes later
	{

		const said = [], paid = [], { car, hunt } = chase( 'buggy', ( kind, d ) => { if ( kind === 'chopper' || kind === 'crashed' ) said.push( `${ kind }${ d === true ? '+' : '' }` ); } ), C = hunt.chopper;
		const loot = new Loot( track, true, stash( city, hunt.net ) ), rider = { i: 0, car, vehicle: 'buggy', style: new Style( () => {} ) }, arms = new Arms( track, () => {}, ( kind, by, cop, name, points ) => paid.push( `${ kind }:${ points }` ) );
		const there = ( kind ) => loot.items.filter( ( q ) => q.kind === kind && ! q.off ).length, put = ( x, z ) => { car.put( { x, y: 0, z, yaw: 0, s: 0 } ); car.vx = car.vz = car.speed = 0; };
		arms.sky = C; hunt.running = true; hunt.reinforce = () => {}; hunt.idle = () => {};
		const plaza = city.yards.find( ( y ) => y.open ), roof = city.shops[ 0 ], before = [ there( 'oil' ), there( 'stinger' ) ];
		loot.sky( true );
		check( ! before[ 1 ] && there( 'stinger' ) === 1 && there( 'oil' ) === before[ 0 ] - 1, `${ id }: ${ before[ 1 ] } missiles against the helicopter without it, ${ there( 'stinger' ) } with it` );
		const all = loot.items.filter( ( q ) => q.kind === 'stinger' ).length;
		const item = loot.items.find( ( q ) => q.kind === 'stinger' && ! q.off );
		car.empty(); put( item.x, item.z ); loot.collect( car, rider.style ); check( car.stack.join() === 'stinger', `${ id }: picked up ${ car.stack.join() || 'nothing' } instead of a missile against the helicopter` );
		for ( let i = 0; i < 600; i ++ ) loot.tick( 1 );
		check( ! loot.items.some( ( q ) => q.kind === 'stinger' && ! q.off && q.gone <= 0 ), `${ id }: a second missile against the same helicopter` );
		loot.sky( false ); check( ! there( 'stinger' ) && there( 'oil' ) === before[ 0 ], `${ id }: the missile stays when the helicopter is gone` );
		loot.sky( true ); check( loot.items.filter( ( q ) => q.kind === 'stinger' && ! q.off && q.gone <= 0 ).length === 1, `${ id }: no missile against the next helicopter` );
		const go = ( s, stop = () => false ) => { for ( let t = 0; t < s && ! stop(); t += STEP ) { hunt.step(); arms.step( STEP, [ rider ] ); } };
		put( plaza.x + 9, plaza.z ); check( ! arms.locks( car ), `${ id }: a missile locks on to nothing` );
		hunt.clock = CHOPPER.from; go( 25 );
		put( roof.x, roof.z ); go( 1 ); check( C.here && ! arms.locks( car ), `${ id }: a missile locks on through the roof of the workshop` );
		put( plaza.x + 9, plaza.z ); go( 20, () => arms.locks( car ) ); check( arms.locks( car ), `${ id }: no lock in plain view` );
		usePower( car, rider.style ); go( 4, () => C.down ); check( C.down && paid.join() === `stinger:${ ARMS.chopper }` && ! arms.locks( car ), `${ id }: the missile against the helicopter hit ${ paid.join() || 'nothing' }` );
		go( 12, () => ! C.here ); const at = hunt.clock; check( ! C.here && said.join() === 'chopper,crashed', `${ id }: shot down, but ${ said.join() }` );
		go( 2 ); hunt.clock = at + CHOPPER.again[ 0 ] - 1; go( 0.8 ); check( ! C.here, `${ id }: the next helicopter comes too early` );
		go( 1 ); check( C.here && ! C.down && said.at( - 1 ) === 'chopper+', `${ id }: no second helicopter` );
		car.fired = 'stinger'; hunt.reset(); arms.step( STEP, [ rider ] ); go( 3 ); check( paid.length === 1 && ! arms.rising.length, `${ id }: fireworks bring something down` );
		console.log( `  Against the helicopter: one missile at a time, in one of ${ all } places` );

	}

	// Clean sweep: a bonus once missiles have emptied the road, neither for a single patrol car nor for the river alone
	{

		const said = [], { hunt } = chase( 'buggy', ( kind, d ) => { if ( kind === 'sweep' ) said.push( `${ d.n }:${ d.points }` ); } ), [ a, b, c ] = hunt.cops, out = ( ...l ) => { for ( const q of l ) q.here = true; }, sum = ( n ) => `${ n }:${ HUNT.sweep[ 1 ] * n ** 3 }`;
		out( a ); hunt.stun( a, 'missile' ); check( ! said.length, `${ id }: a clean sweep for a single patrol car` );
		out( a, b, c ); hunt.stun( a, 'missile' ); hunt.stun( b, 'oil' ); hunt.stun( b, 'missile' ); check( ! said.length, `${ id }: a clean sweep with one patrol car left` );
		hunt.stun( c, 'missile' ); check( said.join() === sum( 3 ), `${ id }: a clean sweep of 3 pays ${ said.join() || 'nothing' }` );
		out( a, b ); hunt.stun( a, 'missile' ); hunt.reset(); out( b ); hunt.stun( b, 'missile' ); check( said.length === 1, `${ id }: patrol cars of the last run count for the clean sweep` );
		hunt.swept(); check( said.length === 1, `${ id }: a clean sweep without any missile` );

	}

	// The helicopter: comes on time, never leaves the car, reports once per street, and keeps quiet when it cannot see the car
	{

		const { car, hunt } = chase( 'buggy' ), said = [], C = hunt.chopper, plaza = city.yards.find( ( y ) => y.open );
		hunt.on = ( kind, d ) => { if ( kind === 'chopper' || kind === 'radio' ) said.push( kind === 'radio' ? d.street : kind ); };
		hunt.bust = () => {}; hunt.running = true; hunt.reinforce = () => {}; hunt.idle = () => {};   // on its own
		const at = ( x, z ) => { car.put( { x, y: 0, z, yaw: 0, s: 0 } ); car.vx = car.vz = car.speed = 0; }, wait = ( s ) => { for ( let t = 0; t < s; t += STEP ) hunt.step(); };
		const open = city.streets.filter( ( q ) => q.name && ! ( q.flags & PATH ) ).map( ( q ) => [ q.name, q.P.find( ( [ x, z ] ) => city.ceiling( x, z ) === Infinity && city.named( x, z ).every( ( n ) => n === q.name ) && city.named( x, z ).length ) ] ).filter( ( [ , p ] ) => p );
		const [ one, two ] = [ open[ 0 ], open.find( ( [ n, p ] ) => n !== open[ 0 ][ 0 ] && Math.hypot( p[ 0 ] - open[ 0 ][ 1 ][ 0 ], p[ 1 ] - open[ 0 ][ 1 ][ 1 ] ) < 250 ) || open.find( ( [ n ] ) => n !== open[ 0 ][ 0 ] ) ];
		at( ...one[ 1 ] ); hunt.clock = CHOPPER.from - 1;
		wait( 0.9 ); check( ! C.here && ! said.length, `${ id }: the helicopter comes too early` );
		wait( 20 ); check( C.here && Math.hypot( C.x - car.x, C.z - car.z ) < 45, `${ id }: the helicopter is ${ Math.hypot( C.x - car.x, C.z - car.z ).toFixed() } m away` );
		check( said.join() === `chopper,${ one[ 0 ] }`, `${ id }: the helicopter reports ${ said.join() } instead of ${ one[ 0 ] }` );
		check( hunt.known && Math.hypot( hunt.known.x - car.x, hunt.known.z - car.z ) < 1, `${ id }: the patrol cars do not hear the helicopter` );
		said.length = 0; at( ...two[ 1 ] ); wait( 20 );
		check( said.join() === two[ 0 ], `${ id }: on ${ two[ 0 ] } the helicopter reports ${ said.join() || 'nothing' }` );
		// Under a roof: in the workshop and in every passage
		const roofs = [ ...city.shops ?? [], ...city.streets.filter( ( q ) => q.flags & PASSAGE ).flatMap( ( q ) => q.P.slice( 1 ).map( ( p, i ) => ( { x: ( p[ 0 ] + q.P[ i ][ 0 ] ) / 2, z: ( p[ 1 ] + q.P[ i ][ 1 ] ) / 2 } ) ) ) ].filter( ( p ) => city.ceiling( p.x, p.z ) < Infinity );
		said.length = 0; hunt.known = null;
		let peeks = 0;
		for ( const p of roofs.slice( 0, 12 ) ) { at( p.x, p.z ); C.told = null; for ( let t = 0; t < 8; t += STEP ) { hunt.step(); if ( t > 0.2 && C.sees ) peeks ++; } }
		check( roofs.length > 3 && ! peeks && ! said.length && ! hunt.known, `${ id }: the helicopter sees through ${ roofs.length } roofs: ${ peeks } times, says ${ said.join() }` );
		at( ...one[ 1 ] ); wait( 20 ); check( said.join() === one[ 0 ], `${ id }: back in the open the helicopter reports ${ said.join() || 'nothing' }` );
		// Faster than any car
		let far = 0, low = Infinity;
		for ( let t = 0; t < 40; t += STEP ) { const w = t * 45 / 150; at( plaza.x + Math.sin( w ) * 150, plaza.z + Math.cos( w ) * 150 ); Object.assign( car, { vx: Math.cos( w ) * 45, vz: - Math.sin( w ) * 45, speed: 45 } ); hunt.step(); if ( t > 12 ) { far = Math.max( far, Math.hypot( C.x - car.x, C.z - car.z ) ); low = Math.min( low, C.y - city.roof( C.x, C.z ) ); } }
		check( far < 90 && low > 2, `${ id }: the helicopter falls ${ far.toFixed() } m behind and flies ${ low.toFixed( 1 ) } m above the roofs` );
		console.log( `  Helicopter: at most ${ far.toFixed() } m from a car at 405 km/h, ${ low.toFixed() } m above the roofs, blind under ${ roofs.length } roofs` );
		hunt.reset(); check( ! C.here, `${ id }: the helicopter stays after a new start` );

	}

	// Whoever drives in circles in front of them has no way to cut off: they all come straight, instead of dithering around the square
	riding( true );
	{

		const plaza = city.yards.find( ( y ) => y.open ), { car, hunt } = chase( 'buggy' ), r = 7, v = 11, seen = new Map();
		hunt.random = seeded( 77 ); hunt.running = true; hunt.bust = () => {};
		for ( let t = 0; t < 60; t += STEP ) {

			const w = t * v / r, dx = - Math.sin( w ), dz = Math.cos( w );
			car.put( { x: plaza.x + dz * r, y: 0, z: plaza.z - dx * r, yaw: Math.atan2( dx, dz ), s: 0 } );
			Object.assign( car, { vx: dx * v, vz: dz * v, speed: v } );   // round and round, whoever bumps into it
			hunt.held = 0; hunt.clock = Math.max( hunt.clock, HUNT.start + hunt.sent * HUNT.every - 6 );   // the next one is only ever 6 s away
			city.trams?.step( STEP, [ car, ...hunt.out.map( ( c ) => c.car ) ] ); hunt.step();
			for ( const c of hunt.out ) {

				const d = Math.hypot( c.car.x - plaza.x, c.car.z - plaza.z );
				if ( c.sees && d < 90 && ! seen.has( c ) ) seen.set( c, { from: t, took: 0 } );
				if ( seen.has( c ) && d < 25 ) seen.get( c ).took ||= t - seen.get( c ).from;

			}

		}

		const took = [ ...seen.values() ].filter( ( q ) => q.from < 45 ).map( ( q ) => q.took || 99 );
		riding( false );
		check( took.length > 3 && Math.max( ...took ) < 11, `${ id }: patrol cars dither in front of donuts, s to get there: ${ took.map( ( q ) => q.toFixed( 1 ) ).join( ', ' ) }` );
		console.log( `  ${ took.length } patrol cars reach the donuts within ${ Math.max( ...took ).toFixed( 1 ) } s of seeing them` );

	}

	// No second sight: a car that was put elsewhere without a trace is not followed, the police look around the last clue.
	// With tyre marks leading there they find it
	const find = ( traces ) => {

		const { car, hunt } = chase( 'buggy' ), a = some(), way = net.town.map( ( n ) => [ Math.hypot( n.x - a.x, n.z - a.z ), n ] ).filter( ( [ d ] ) => d > 150 && d < 220 ).map( ( v ) => v[ 1 ] );
		hunt.idle = () => {};   // no calls from passers-by, only what the police find out themselves
		const b = way[ rnd() * way.length | 0 ], path = net.route( a, b );
		car.put( { x: a.x, y: 0, z: a.z, yaw: 0, s: 0 } );
		hunt.running = true; hunt.clock = HUNT.start;
		for ( let t = 0; t < 10 && ! hunt.out.length; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		if ( ! hunt.out.length ) { check( false, `${ id }: no police turn up at ${ a.x.toFixed() }, ${ a.z.toFixed() }` ); return Infinity; }
		const clue = hunt.known.at;
		car.put( { x: b.x, y: 0, z: b.z, yaw: 0, s: 0 } );
		if ( traces ) for ( let i = 1; i < path.length; i ++ ) { const [ x, z ] = path[ i - 1 ], [ u, w ] = path[ i ], l = Math.hypot( u - x, w - z ); for ( let d = 0; d < l; d += 2 ) hunt.trail.push( { x: x + ( u - x ) * d / l, z: z + ( w - z ) * d / l, dx: u - x, dz: w - z, at: clue + 0.1 + hunt.trail.length * 0.01, laid: 0 } ); }
		for ( let t = 0; t < 40; t += STEP ) {

			car.step( { x: 0, z: 0 } ); hunt.step();
			if ( hunt.seen ) return t;
			if ( ! traces && hunt.known.at !== clue ) { check( false, `${ id }: the police know something nobody has seen` ); return t; }

		}

		return Infinity;

	};
	const blind = Array.from( { length: 8 }, () => find( false ) ), led = Array.from( { length: 8 }, () => find( true ) ), quick = ( T ) => T.filter( isFinite ).length;
	check( quick( led ) >= 6 && quick( led ) > quick( blind ), `${ id }: tyre marks lead to ${ quick( led ) } of 8 cars, without them ${ quick( blind ) } are found` );

	// Shaking them off pays with the patrol cars on the road and the square of those that saw the car, once until they see it again
	for ( const [ all, saw ] of [ [ 1, 1 ], [ 3, 1 ], [ 3, 2 ], [ 8, 8 ] ] ) {

		const paid = [], { car, hunt } = chase( 'buggy', ( kind, d ) => { if ( kind === 'shaken' ) paid.push( d.points ); } );
		let looking = false;
		hunt.spots = ( c ) => looking && c.i < saw;
		car.put( { x: city.start.x, y: 0, z: city.start.z, yaw: 0, s: 0 } );
		hunt.learn( car.x, car.z, 0, 0, 0 );
		hunt.cops.slice( 0, all ).forEach( ( c, i ) => { c.here = true; c.nr = i; } );
		for ( const look of [ false, true, false, false, true, false ] ) { looking = look; for ( let i = 0; i < 6 / STEP; i ++ ) { hunt.ticks ++; hunt.clock += STEP; hunt.watch(); } }
		check( paid.join() === [ 1, 1 ].map( () => HUNT.shake[ 1 ] * all * saw ** 2 ).join(), `${ id }: shaking off ${ saw } of ${ all } patrol cars pays ${ paid.join() || 'nothing' }` );

	}

	// Contacts: ramming the police pays from behind and from the side, not head-on, and not twice at once. Being rammed too hard is the end, the second time
	{

		const crash = ( mine, theirs, yaw ) => {   // the player drives north into (or is hit by) a patrol car, m/s, yaw of the police

			const got = [], { car, hunt } = chase( 'buggy', ( kind, d ) => got.push( [ kind, d ] ) ), cop = hunt.cops[ 0 ];
			Object.assign( car, { yaw: 0, vx: 0, vz: mine } ); Object.assign( cop.car, { yaw, vx: Math.sin( yaw ) * theirs, vz: Math.cos( yaw ) * theirs } );
			hunt.hit( cop, 0, 1 ); hunt.hit( cop, 0, 1 );
			const spared = ! hunt.done;   // the first one is forgiven, and still the same crash a moment later
			hunt.clock += HUNT.mercy + 0.1; hunt.hit( cop, 0, 1 );
			return { spared, warned: got.filter( ( g ) => g[ 0 ] === 'warned' ).length, ram: got.filter( ( g ) => g[ 0 ] === 'ram' ).map( ( g ) => g[ 1 ] ), busted: hunt.done && hunt.crashed };

		};
		const rear = crash( 20, 10, 0 ), side = crash( 20, 10, Math.PI / 2 ), nose = crash( 20, 5, Math.PI ), soft = crash( 11, 10, 0 );
		check( rear.ram.length === 1 && ! rear.ram[ 0 ].side && side.ram.length === 1 && side.ram[ 0 ].side && side.ram[ 0 ].points > rear.ram[ 0 ].points, `${ id }: ramming the police from behind or the side pays ${ rear.ram.length } and ${ side.ram.length } times` );
		check( ! nose.ram.length && ! soft.ram.length, `${ id }: a nudge or a head-on crash with the police pays` );
		const hard = crash( 0, HUNT.crash + 1, Math.PI );
		check( hard.spared && hard.warned === 1, `${ id }: the first hard ram is not forgiven, or without a warning` );
		check( hard.busted && ! crash( 0, HUNT.crash - 1, Math.PI ).busted && ! crash( HUNT.crash + 5, 0, 0 ).busted, `${ id }: being rammed ends the hunt at the wrong force` );

	}

	// The mirror warns of a dangerous crash from behind in time, and of nothing else
	{

		const from = ( pace, own, d = 25, aside = 0, a = Math.PI ) => {

			const { car, hunt } = chase( 'buggy' ), cop = hunt.cops[ 0 ], w = road;
			car.put( { ...w, y: 0, s: 0 } ); cop.here = true;
			Object.assign( car, { vx: Math.sin( w.yaw ) * own, vz: Math.cos( w.yaw ) * own } );
			const s = Math.sin( w.yaw + a ), c = Math.cos( w.yaw + a );
			Object.assign( cop.car, { x: car.x + s * d - c * aside, z: car.z + c * d + s * aside, vx: - s * pace, vz: - c * pace, falling: 0 } );
			return hunt.threat;

		};
		let road = null;
		while ( ! road ) { const n = some(), yaw = rnd() * Math.PI * 2, s = Math.sin( yaw ), c = Math.cos( yaw ); if ( [ - 5, 0, 5 ].every( ( d ) => city.sight( n.x - c * d - s * 50, n.z + s * d - c * 50, n.x - c * d + s * 50, n.z + s * d + c * 50, 1 ) === 1 ) ) road = { x: n.x, z: n.z, yaw }; }
		const fast = HUNT.crash + 2;
		check( from( fast, 0 ) && from( fast + 5, 5 ), `${ id }: no warning of a hard ram from behind` );
		check( ! from( 12, 0 ) && ! from( fast, 15 ) && ! from( fast, 0, 25, 4 ) && ! from( fast, 0, 48 ) && ! from( fast, 0, 25, 0, 0 ), `${ id }: warned of a hard ram that is none` );

	}

	// Wedged in between four patrol cars, bumper to bumper: stuck without nitro, free with it
	{

		const flee = ( n, nitro ) => {

			const { car, hunt } = chase( 'buggy' ), S = Math.sin( n.yaw ), C = Math.cos( n.yaw ), at = ( u, d, a ) => ( { x: n.x + S * u - C * d, y: 0, z: n.z + C * u + S * d, yaw: n.yaw + a, s: 0 } );
			car.put( at( 0, 0, 0 ) );
			hunt.running = true; hunt.clock = HUNT.start; hunt.sent = 999; hunt.learn( n.x, n.z, S, C, hunt.clock );
			[ [ - 2.7, 0, 0 ], [ 2.7, 0, Math.PI ], [ 0, - 1.6, 0 ], [ 0, 1.6, 0 ] ].forEach( ( [ u, d, a ], i ) => { const c = hunt.cops[ i ], p = at( u, d, a ); hunt.place( c, p, [ [ p.x + 5, p.z ] ] ); c.car.put( p ); c.sees = true; } );
			for ( let t = 0; t < 2.4 && ! hunt.done; t += STEP ) { const e = Math.atan2( Math.sin( n.yaw - car.yaw ), Math.cos( n.yaw - car.yaw ) ); car.step( { x: Math.max( - 1, Math.min( 1, - e * 2 ) ), z: 1, nitro } ); hunt.step(); }
			return ! hunt.done && hunt.far > 7;

		};
		const spots = [];
		for ( let i = 0; i < 20000 && spots.length < 6; i ++ ) { const n = some(), yaw = rnd() * Math.PI * 2, s = Math.sin( yaw ), c = Math.cos( yaw ); if ( [ - 4, 0, 4 ].every( ( d ) => city.sight( n.x - c * d - s * 8, n.z + s * d - c * 8, n.x - c * d + s * 60, n.z + s * d + c * 60, 1 ) === 1 ) && ! [ 0, 20, 40, 60 ].some( ( u ) => city.sinks( n.x + s * u, n.z + c * u ) ) ) spots.push( { x: n.x, z: n.z, yaw } ); }
		const free = spots.filter( ( n ) => flee( n, true ) ).length, plain = spots.filter( ( n ) => flee( n, false ) ).length;
		check( spots.length === 6 && free === 6 && ! plain, `${ id }: wedged in by the police, ${ free } of ${ spots.length } get away with nitro, ${ plain } without` );

	}

	// The river ends it: for a patrol car, which is lost, and for the player, who is arrested
	{

		let sunk = 0, busted = false;
		const { car, hunt } = chase( 'buggy', ( kind ) => { if ( kind === 'sunk' ) sunk ++; busted ||= kind === 'busted'; } ), j = city.jumps[ 0 ], wet = { x: j.x + Math.sin( j.yaw ) * 8, z: j.z + Math.cos( j.yaw ) * 8, y: 1, yaw: j.yaw, s: 0 };
		hunt.running = true; hunt.clock = HUNT.start;
		for ( let t = 0; t < 10 && ! hunt.out.length; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		hunt.cops[ 0 ].car.put( wet );
		for ( let t = 0; t < 8; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( sunk === 1 && ! hunt.out.length && ! hunt.cops[ 0 ].here && ! busted, `${ id }: a patrol car in the river is not lost` );
		hunt.clock = HUNT.start + HUNT.every;
		for ( let t = 0; t < 10 && ! hunt.out.length; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( hunt.out.length === 1, `${ id }: nobody replaces a lost patrol car` );
		car.put( wet );
		for ( let t = 0; t < 6; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( busted && hunt.done && hunt.drowned && car.sunk, `${ id }: falling into the river does not end the hunt` );

	}

	// One more every 30 s, more than are made in advance, on time even if some are lost
	{

		let came = 0, sunk = 0;
		const { car, hunt } = chase( 'buggy', ( kind ) => { if ( kind === 'come' ) came ++; if ( kind === 'sunk' ) sunk ++; } ), due = HUNT.ready + 4, late = [];
		hunt.running = true; hunt.bust = () => {};
		for ( let n = 0; n < due; n ++ ) {

			hunt.clock = HUNT.start + n * HUNT.every - 0.5; hunt.held = 0;
			let t = 0;
			for ( ; t < 8 && came <= n; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.held = 0; hunt.step(); }
			late.push( t );

		}

		check( came === due && hunt.out.length === due - sunk && Math.min( ...late ) > 0.45 && Math.max( ...late ) < 4, `${ id }: ${ came } of ${ due } patrol cars turn up, ${ hunt.out.length } are there and ${ sunk } sank, after ${ Math.min( ...late ).toFixed( 1 ) } to ${ Math.max( ...late ).toFixed( 1 ) } s` );
		hunt.reset();
		check( ! hunt.out.length && ! hunt.sent, `${ id }: patrol cars left over after a restart` );

	}

	// Hanging around: a call after 30 s with less than 100 m, none for whoever drives on or is seen anyway
	{

		const calls = ( speed, seen = false ) => {

			const at = [], { car, hunt } = chase( 'buggy', ( kind ) => { if ( kind === 'loiter' ) at.push( hunt.ticks * STEP ); } );
			car.speed = speed; hunt.unseen = seen ? 0 : 99;
			for ( let t = 0; t < 70; t += STEP ) { hunt.ticks ++; hunt.clock += STEP; hunt.idle(); }
			return { at, known: hunt.known, car };

		};
		const parked = calls( 0 ), slow = calls( 3 );
		check( parked.at.map( Math.round ).join() === '30,60' && slow.at.length === 2 && Math.hypot( parked.known.x - parked.car.x, parked.known.z - parked.car.z ) < 1, `${ id }: hanging around is reported after ${ parked.at.join() || 'never' }` );
		check( ! calls( 3.6 ).at.length && ! calls( 0, true ).at.length, `${ id }: reported for hanging around while driving or in view of the police` );

	}

	// The workshop: on a way the police can take, and a few seconds inside make up for the first hard ram
	for ( const s of city.shops ) {

		const calls = [], { car, hunt } = chase( 'buggy', ( kind ) => calls.push( kind ) ), stay = ( t ) => { for ( let i = 0; i < Math.round( t / STEP ); i ++ ) hunt.mend(); }, ends = [ - 1, 1 ].map( ( e ) => ( { x: s.x + Math.sin( s.yaw ) * e * 11, z: s.z + Math.cos( s.yaw ) * e * 11 } ) );
		const place = ( p ) => Object.assign( car, { x: p.x, z: p.z } ), count = ( kind ) => calls.filter( ( k ) => k === kind ).length;
		check( net.clear( ends[ 0 ].x, ends[ 0 ].z, ends[ 1 ].x, ends[ 1 ].z, 1.4 ) && net.town.some( ( n ) => city.shop( n.x, n.z ) ), `${ id }: no way through the workshop` );
		place( s ); stay( HUNT.repair + 2 );
		check( ! calls.length, `${ id }: the workshop repairs a car without damage` );
		hunt.warned = hunt.clock = 5;
		stay( HUNT.repair - 0.1 ); place( ends[ 0 ] ); stay( 0.1 ); place( s ); stay( HUNT.repair - 0.1 );
		check( hunt.warned === 5 && ! count( 'mended' ), `${ id }: repaired without staying long enough in one go` );
		stay( 0.2 );
		check( hunt.warned === null && count( 'mended' ) === 1, `${ id }: ${ HUNT.repair } s in the workshop do not repair the car` );
		// The gate: open without damage, shut as soon as the car is past it, open again when it is repaired or gone
		for ( const g of city.gates.filter( ( g ) => g.shop === s ) ) {

			const at = ( d ) => ( { x: g.x + Math.sin( s.yaw ) * g.e * d, z: g.z + Math.cos( s.yaw ) * g.e * d } ), out = at( 5 ), free = () => city.sight( s.x, s.z, out.x, out.z, 1 ) === 1;
			hunt.reset(); place( s ); stay( 1 );
			check( ! g.shut && free(), `${ id }: the gate of the workshop shuts without damage` );
			hunt.warned = hunt.clock = 5;
			place( at( 0.5 - HUNT.gate ) ); stay( 0.1 );
			check( ! g.shut, `${ id }: the gate comes down on the car` );
			// A patrol car right below is pushed out, and cannot touch the hunted one through the gate
			const cop = hunt.cops[ 0 ], below = at( 0.2 );
			cop.car.put( { ...below, y: 0, yaw: s.yaw, s: 0 } ); cop.here = true;
			place( at( - 3 ) ); stay( 0.1 );
			check( g.shut && ! free() && city.before( g, cop.car.x, cop.car.z ) > 0.5 && hunt.barred( cop.car ), `${ id }: the gate does not keep the police out` );
			hunt.rest( cop );
			stay( HUNT.repair );
			check( ! g.shut && free() && hunt.warned === null, `${ id }: the gate stays shut after the repair` );
			hunt.warned = hunt.clock; stay( 1 ); const shut = g.shut; place( ends[ g.e < 0 ? 1 : 0 ] ); stay( 0.1 );
			check( shut && ! g.shut, `${ id }: the gate stays shut although the car has left at the other end` );
			// Solid from both sides, at full speed, also for a car that is close by already
			for ( const from of [ 14, - 9 ] ) {

				const car = new Car( track, stock( 'buggy' ), VEHICLES.buggy.hull ), p = at( from ), v = - Math.sign( from ) * g.e * 28;
				car.begin(); car.put( { ...p, y: 0, yaw: Math.atan2( Math.sin( s.yaw ) * v, Math.cos( s.yaw ) * v ), s: 0 } );
				for ( let i = 0; i < 10; i ++ ) car.step( { x: 0, z: 0 } );
				city.bar( true, s ); car.nudge( 0, 0, Math.sin( s.yaw ) * v, Math.cos( s.yaw ) * v );
				for ( let i = 0; i < 90; i ++ ) car.step( { x: 0, z: 1 } );
				check( city.before( g, car.x, car.z ) * from > 0, `${ id }: a car gets through the shut gate` );
				city.bar( false );

			}

			hunt.warned = 5; place( s ); stay( 0.1 ); hunt.reset();
			check( ! g.shut, `${ id }: the gate is still shut in the next run` );

		}

		// All vehicles get through, there and back
		for ( const vid of Object.keys( VEHICLES ) ) for ( const e of [ 0, 1 ] ) {

			const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), a = ends[ e ], b = ends[ 1 - e ];
			car.begin(); car.put( { x: a.x, y: 0, z: a.z, yaw: Math.atan2( b.x - a.x, b.z - a.z ), s: 0 } );
			let t = 0;
			for ( ; t < 12 && Math.hypot( car.x - b.x, car.z - b.z ) > 3; t += STEP ) car.step( { x: 0, z: car.speed < 8 ? 1 : 0 } );
			check( t < 12, `${ id }: ${ vid } does not get through the workshop` );

		}

	}

	// Oil and missiles: hidden from the streets, within reach, both sorts in every backyard, and the last one found is the first one used
	{

		const items = stash( city, net ), roads = city.streets.filter( ( s ) => [ 'primary', 'secondary', 'tertiary', 'residential' ].includes( s.kind ) && ! ( s.flags & ( PATH | PASSAGE ) ) );
		const seen = items.filter( ( q ) => roads.some( ( { P } ) => P.some( ( [ x, z ] ) => Math.hypot( x - q.x, z - q.z ) < STASH.hidden && city.sight( q.x, q.z, x, z, 1 ) === 1 ) ) ).length;
		const far = items.filter( ( q ) => ! net.around( q.x, q.z, 30 ).some( ( n ) => n.part === net.main && net.clear( n.x, n.z, q.x, q.z, 0.9 ) ) ).length;
		check( items.length >= 30 && ! seen && ! far && items.every( ( q ) => ! city.house( q.x, q.z ) && ! city.sinks( q.x, q.z ) ), `${ id }: of ${ items.length } hidden weapons ${ seen } can be seen from a street and ${ far } cannot be reached` );
		check( city.yards.every( ( y ) => y.open || [ 'oil', 'iskandy' ].every( ( k ) => items.some( ( q ) => q.kind === k && Math.hypot( q.x - y.x, q.z - y.z ) < y.outer ) ) ), `${ id }: a backyard without oil or missile` );

		const { car, hunt } = chase( 'buggy' ), loot = new Loot( track, true, items ), rider = { i: 0, car, vehicle: 'buggy', style: new Style( () => {} ) }, paid = [], put = ( c, p, yaw = 0 ) => c.put( { x: p.x, y: 0, z: p.z, yaw, s: 0 } );
		const arms = new Arms( track, () => {}, ( kind, by, cop, name, points ) => { hunt.stun( cop, kind ); paid.push( [ kind, by === rider, points ] ); } );
		car.empty();
		for ( const kind of [ 'oil', 'iskandy' ] ) { put( car, items.find( ( q ) => q.kind === kind ) ); loot.collect( car, rider.style ); loot.collect( car, rider.style ); }
		check( car.stack.join() === 'oil,iskandy' && [ 'oil', 'iskandy' ].every( ( kind ) => loot.items.filter( ( q ) => q.kind === kind && q.gone === STASH.back[ kind ] ).length === 1 ), `${ id }: picked up ${ car.stack.join() || 'nothing' }` );
		// In the open square: a patrol car right behind, another one further away
		const plaza = city.yards.find( ( y ) => y.open ), [ near, other ] = hunt.cops, a = { x: plaza.x + 9, z: plaza.z };
		const line = [ 0, 1, 2, 3, 4, 5, 6, 7 ].map( ( i ) => i * Math.PI / 4 ).find( ( yaw ) => net.clear( a.x, a.z, a.x - Math.sin( yaw ) * 22, a.z - Math.cos( yaw ) * 22, 1.2 ) ), back = ( d ) => ( { x: a.x - Math.sin( line ) * d, z: a.z - Math.cos( line ) * d } );
		check( line !== undefined, `${ id }: no room to try out the weapons` );
		put( car, a, line ); put( near.car, back( 20 ), line ); put( other.car, back( 60 ), line ); near.here = other.here = true; near.car.gone = other.car.gone = false;
		check( usePower( car, rider.style ) === 'iskandy' && arms.target( rider, [ rider, near, other ] ) === near, `${ id }: the last one found is not the first one used, or goes for the wrong car` );
		for ( let i = 0; i < 6 / STEP && ! paid.length; i ++ ) arms.step( STEP, [ rider, near, other ] );
		check( paid.join() === 'missile,true,1000' && ! near.here && near.car.gone && hunt.out.join() === [ other ].join() && other.here && ! ( other.daze > 0 ), `${ id }: the missile hit ${ paid.join() || 'nothing' }, or the wreck is still in the game` );
		// Boxed in: bumper to bumper on all sides and about to be arrested. One missile gets all of them within its reach, also one that spins on
		// oil, and spares the one beyond. Afterwards the way is clear
		{

			const { car, hunt } = chase( 'buggy' ), out = hunt.cops.slice( 0, 7 ), me = { i: 0, car, vehicle: 'buggy', style: new Style( () => {} ) }, [ reach ] = ARMS.crush, spots = [ [ 0, 2.6 ], [ 0, - 2.6 ], [ 1.7, 0 ], [ - 1.7, 0 ], [ 0, - 5.4 ], [ 0, - reach + 1 ], [ 0, - reach - 5 ] ];
			const how = [], arms = new Arms( track, () => {}, ( kind, by, cop ) => { hunt.stun( cop, kind ); how.push( kind ); } );
			car.empty(); put( car, a, line );
			out.forEach( ( cop, i ) => { const [ x, z ] = spots[ i ], s = Math.sin( line ), c = Math.cos( line ); put( cop.car, { x: a.x + x * c + z * s, z: a.z - x * s + z * c }, line ); cop.here = true; cop.car.gone = false; } );
			out[ 2 ].car.twirl = 1; hunt.held = 0.65;
			const far = out.at( - 1 );
			car.stack.push( 'iskandy' ); usePower( car, me.style );
			let t = 0;
			for ( ; t < 3 && ! how.length && ! hunt.done; t += STEP ) { arms.step( STEP, [ me, ...hunt.out ] ); hunt.held = Math.min( 1, hunt.held + STEP / HUNT.hold ); if ( hunt.held >= 1 ) hunt.bust(); }
			check( how.length === 6 && ! hunt.done && hunt.out.length === 1 && hunt.out[ 0 ] === far, `${ id }: boxed in by 6, a missile gets ${ how.length } after ${ t.toFixed( 2 ) } s${ hunt.done ? ', too late' : '' }` );
			const from = { x: car.x, z: car.z };
			for ( let i = 0; i < 1.5 / STEP; i ++ ) car.step( { x: 0, z: 1 } );
			check( Math.hypot( car.x - from.x, car.z - from.z ) > 4 && ! car.twirl, `${ id }: still stuck after the missile` );
			console.log( `  Boxed in by 6: one missile frees the car after ${ t.toFixed( 2 ) } s` );
			hunt.reset();

			// Just arrested: an Iskandy set off within HUNT.grace s undoes it, also one still on its way. Too late, none at all or in the river: that was it
			const story = ( { wait, stack = [ 'iskandy' ], wet = false } ) => {

				const said = [], cop = hunt.cops[ 0 ], blast = new Arms( track, () => {}, ( kind, by, c ) => hunt.stun( c, kind ) );
				hunt.reset(); car.empty(); car.fired = null; put( car, a, line ); put( cop.car, back( 3 ), line ); cop.here = true; cop.car.gone = false;
				Object.assign( hunt, { on: ( kind ) => said.push( kind ), hope: () => car.fired === 'iskandy' || blast.missiles.some( ( m ) => m.target ) ? 'flying' : car.stack.includes( 'iskandy' ) ? 'ready' : '', running: true, time: 50, drowned: wet } );
				car.stack.push( ...stack ); hunt.bust();
				for ( let s = 0; s < 4; s += STEP ) { if ( wait !== undefined && s >= wait && car.stack.length && ! said.includes( 'busted' ) ) usePower( car, me.style ); hunt.step(); blast.step( STEP, [ me, ...hunt.out ] ); if ( said.includes( 'freed' ) ) break; }
				const end = { said: said.filter( ( k ) => [ 'nabbed', 'freed', 'busted' ].includes( k ) ).join(), done: hunt.done, held: hunt.held, time: hunt.time };
				hunt.reset(); hunt.on = () => {}; hunt.hope = () => '';
				return end;

			};
			for ( const wait of [ 0, 1, HUNT.grace - 0.1 ] ) { const e = story( { wait } ); check( e.said === 'nabbed,freed' && ! e.done && ! e.held && Math.abs( e.time - 50 ) < 0.1, `${ id }: an Iskandy ${ wait } s after the arrest: ${ e.said }, ${ e.time.toFixed( 1 ) } s` ); }
			for ( const [ what, how, want ] of [ [ 'too late', { wait: HUNT.grace + 0.1 }, 'nabbed,busted' ], [ 'never', {}, 'nabbed,busted' ], [ 'none left', { stack: [ 'oil' ], wait: 0 }, 'busted' ], [ 'in the river', { wait: 0, wet: true }, 'busted' ] ] ) { const e = story( how ); check( e.said === want && e.done, `${ id }: arrested, Iskandy ${ what }: ${ e.said }` ); }

		}
		// Its parts fly all over the place, stay out of houses and are cleared away in the end
		for ( const kind of Object.keys( PATROL ) ) {

			const mean = ( l ) => l.reduce( ( p, q ) => p + q, 0 ) / l.length, wrecks = new Wrecks( city.lamps, carBits( kind ) ), w = wrecks.blow( { ...a, y: 0.5, yaw: line, vx: 0, vz: 0 } );
			let high = 0;
			for ( let t = 0; t < 8; t += STEP ) { city.lamps.step( STEP, [] ); wrecks.step( STEP ); high = Math.max( high, ...w.parts.map( ( p ) => p.body ? p.body.position[ 1 ] : 0 ) ); }
			const lie = w.parts.filter( ( p ) => p.body ).map( ( p ) => p.body.position ), far = lie.map( ( [ x, , z ] ) => Math.hypot( x - a.x, z - a.z ) );
			check( lie.length > 15 && high > 3 && high < 15 && mean( far ) > 3 && Math.max( ...far ) < 40, `${ id }: ${ lie.length } parts of a wreck fly ${ high.toFixed( 1 ) } m high and ${ mean( far ).toFixed( 1 ) } m far` );
			check( lie.every( ( [ x, y, z ] ) => y > - 0.1 && y < 12 && ! ( y < 2 && city.house( x, z ) ) ), `${ id }: parts of a wreck in a house or below the street` );
			for ( let i = 0; i < WRECK.most; i ++ ) wrecks.blow( { ...a, y: 0.5, yaw: line, vx: 20, vz: 0 } );
			check( wrecks.list.length === WRECK.most && ! wrecks.list.includes( w ) && city.lamps.scrap.length <= WRECK.most * w.parts.length, `${ id }: old wrecks are not cleared away` );
			const from = performance.now();
			for ( let t = 0; t < 2; t += STEP ) city.lamps.step( STEP, [ car ] );
			const cost = ( performance.now() - from ) * STEP / 2;
			for ( let t = 0; t < WRECK.stay + WRECK.fade + 0.1; t += STEP ) wrecks.step( STEP );
			check( ! wrecks.list.length && ! city.lamps.scrap.length, `${ id }: wrecks stay for ever` );
			city.lamps.reset();
			console.log( `  Wreck of ${ kind }: ${ w.parts.length } parts, ${ high.toFixed( 1 ) } m high, ${ mean( far ).toFixed( 1 ) } m far; ${ WRECK.most } at once take ${ cost.toFixed( 2 ) } ms per step` );

		}

		// Out of action after oil it neither sees nor arrests, although it stands right beside
		near.here = true; near.car.gone = false; put( near.car, back( 4 ), line ); hunt.stun( near, 'oil' );
		let held = false, t = 0;
		for ( ; near.daze > 0 && t < 20; t += STEP ) { const got = hunt.drive( near, 0, 4 ) || hunt.spots( near ); held ||= got && near.daze > 0; }
		check( ! held && Math.abs( t - HUNT.daze.oil ) < 0.2 && hunt.spots( near ), `${ id }: a patrol car that was hit is back after ${ t.toFixed( 1 ) } s${ held ? ' and arrests meanwhile' : '' }` );
		paid.length = 0; near.dizzy = undefined;
		check( usePower( car, rider.style ) === 'oil' && ! usePower( car, rider.style ), `${ id }: there is no oil below the missile` );
		put( car, a, line ); arms.step( STEP, [ rider ] );
		put( near.car, back( 16 ), line ); near.car.nudge( 0, 0, Math.sin( line ) * 14, Math.cos( line ) * 14 );
		for ( let i = 0; i < 2 / STEP && ! paid.length; i ++ ) { near.car.step( { x: 0, z: 1 } ); arms.step( STEP, [ rider, near ] ); }
		check( paid.join() === 'oil,true,400' && near.daze === HUNT.daze.oil, `${ id }: a patrol car drives through the oil unharmed` );
		hunt.reset();
		check( ! near.daze && near.dizzy === undefined, `${ id }: a patrol car is still out of action in the next run` );
		console.log( `  ${ items.length } hidden weapons` );

	}

	// Time only counts at speed, and stopping does not keep the police away
	const { car, hunt } = chase( 'buggy' );
	let brisk = 0, came = false;
	for ( let t = 0; t < 20 && ! hunt.done; t += STEP ) { car.step( { x: 0, z: t < 3 ? 1 : car.speed > 1 ? - 1 : 0 } ); hunt.step(); if ( car.speed >= HUNT.brisk ) brisk += STEP; came ||= hunt.out.length > 0; }
	check( brisk > 0.5 && Math.abs( hunt.time - brisk ) < 0.05, `${ id }: ${ hunt.time.toFixed( 1 ) } s count instead of ${ brisk.toFixed( 1 ) } s at speed` );
	check( came, `${ id }: the police wait for a parked car` );
	console.log( `  Police: arrests after ${ Math.min( ...times ) } to ${ Math.max( ...times ) } s; ${ flight.join( ', ' ) }; found within 40 s: ${ quick( led ) } of 8 by tyre marks, ${ quick( blind ) } without` );

}
