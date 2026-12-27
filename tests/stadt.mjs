// Test drive through a city (tracks with city), called by testfahrt.mjs: streets as wide as in the data,
// passages open, rivers wet, nobody gets into a house or out of the area, the camera sees the car.
import { PerspectiveCamera } from 'three';
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Chase } from '../js/view.js';
import { Hunt, HUNT } from '../js/hunt.js';
import { Pilot, StreetNet } from '../js/streets.js';
import { LIGHTS } from '../js/lights.js';
import { Style } from '../js/style.js';
import { CITY, BRIDGE, PASSAGE, PATH } from '../js/city.js';

export function cityDrive( id, check ) {

	const def = TRACKS[ id ], track = buildTrack( def ), city = track.city.open(), [ x0, x1, z0, z1 ] = city.area;
	const stock = ( v ) => setupValues( VEHICLES[ v ].set, 'original' ), wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
	const inArea = ( x, z, m = 0 ) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m, seeded = ( n ) => () => ( n = ( n * 16807 ) % 2147483647 ) / 2147483647;
	const open = ( x, z ) => ! city.house( x, z ) || city.on( city.archways, x, z, 0.3 );
	console.log( `${ def.name }: ${ x1 - x0 } × ${ z1 - z0 } m, ${ city.streets.length } streets, ${ city.houses.length } houses, ${ city.walls.length } walls` );

	// Widths are those of the data, nothing gets widened or narrowed
	check( city.streets.every( ( s, i ) => s.width === def.city.data.streets[ i ][ 0 ] / 10 && s.width > 0 ), `${ id }: street widths are not those of the map` );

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

		const car = new Car( track, stock( vid ) ), [ [ a, b ], [ c, d ] ] = P;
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

	console.log( `  ${ through } passages and ${ over } bridges driven` );
	check( through > 4 && over > 1, `${ id }: passages or bridges are missing` );

	// Into the river from every bank: sinks, and comes back onto dry land
	let dives = 0;
	for ( const [ a, b ] of city.quays ) {

		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = ( b[ 1 ] - a[ 1 ] ) / l, nz = - ( b[ 0 ] - a[ 0 ] ) / l, mx = ( a[ 0 ] + b[ 0 ] ) / 2, mz = ( a[ 1 ] + b[ 1 ] ) / 2, at = ( d ) => [ mx + nx * d, mz + nz * d ];
		if ( l < 12 || ! inArea( mx, mz, 25 ) || [ - 14, - 10, - 6, - 3 ].some( ( d ) => ! open( ...at( d ) ) || city.wet( ...at( d ) ) || walls( ...at( d ), 1 ).length ) || [ 1, 5, 9, 13, 17 ].some( ( d ) => ! city.sinks( ...at( d ) ) || [ ...city.around( ...at( d ), 3 ) ].some( ( o ) => o.kind === 'rail' ) ) ) continue;
		for ( const pace of [ 5, 22 ] ) {

			const car = new Car( track, stock( 'buggy' ) );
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
	for ( const [ n, vid ] of [ 'buggy', 'kart', 'formel', 'duese', 'zitrusbus', 'stromer' ].entries() ) {

		const car = new Car( track, stock( vid ) ), rnd = seeded( 77 + n * 131 ), camera = new PerspectiveCamera( 60, 1.6, 0.1, 900 ), chase = new Chase( camera );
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
	const { start } = city, first = new Car( track, stock( 'buggy' ) );
	first.begin();
	check( city.on( city.roads, start.x, start.z ) && open( start.x, start.z ) && ! walls( start.x, start.z, 1.5 ).length, `${ id }: bad start` );
	check( first.standing.size < 900 && first.standing.size === city.around( first.x, first.z ).size, `${ id }: ${ first.standing.size } walls in the world of a car` );
	check( CITY.reach - CITY.stride > 20, 'City: walls appear too late for fast cars' );

	jumps( id, check, track, stock );
	lights( id, check, track );
	yards( id, check, track, stock );
	police( id, check, track, stock, seeded, open );

}

// Every car gets across the river on every ramp, with and without nitro
function jumps( id, check, track, stock ) {

	const { city } = track, short = [];
	for ( const [ i, j ] of city.jumps.entries() ) for ( const vid of Object.keys( VEHICLES ) ) for ( const nitro of [ false, true ] ) {

		const car = new Car( track, stock( vid ) ), sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), run = j.length + 22;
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
	const spin = ( x, z, r, steer ) => {

		const car = new Car( track, stock( 'gruppeb' ) ), style = new Style( () => {} ), paid = [];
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

		const car = new Car( track, stock( vid ) ), pilot = new Pilot( net, car );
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
	const chase = ( vid, on ) => { const car = new Car( track, stock( vid ) ), springs = new Suspension( VEHICLES[ vid ].trailer ); car.begin(); return { car, springs, hunt: new Hunt( track, { car, springs, vehicle: vid }, on, rnd ) }; };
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

	// Fleeing by the same skill at the wheel, long enough for reinforcements
	const flight = [];
	let missed = 0;
	for ( const vid of [ 'buggy', 'ape', 'formel', 'sattelzug' ] ) {

		let near = Infinity, stuck = 0, house = 0, goal = some(), t = 0, busted = 0;
		const { car, springs, hunt } = chase( vid, ( kind, d ) => { if ( kind === 'busted' ) busted = d; } ), pilot = new Pilot( net, car );
		for ( ; t < 75 && ! busted; t += STEP ) {

			if ( pilot.lost > 4 || Math.hypot( goal.x - car.x, goal.z - car.z ) < 12 ) { goal = some(); pilot.reset(); }
			car.step( pilot.steer( goal ) ); springs.step( car, STEP ); hunt.step();
			if ( near === Infinity && hunt.far < 25 ) near = t;
			for ( const { car: c, pilot: p } of hunt.out ) { stuck = Math.max( stuck, p.lost ); if ( ! open( c.x, c.z ) ) house ++; }

		}

		flight.push( `${ vid } reached after ${ near.toFixed() } s${ busted ? `, arrested after ${ busted.toFixed() }` : '' }` );
		if ( near === Infinity ) missed ++;
		check( busted || hunt.sent > 1, `${ id }: no reinforcements` );
		check( stuck < HUNT.lost * 2 + 0.1 && ! house, `${ id }: the police are stuck for ${ stuck.toFixed( 1 ) } s or in a house (${ house }) chasing ${ vid }` );

	}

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
		const [ , plain ] = watched( [] ), counts = [ 1, 3, 5, 8 ].map( ( n ) => [ n, ...watched( free.slice( 0, n ) ) ] );
		check( plain > 0 && counts.every( ( [ n, crowd, points ] ) => crowd === n && points === plain * 2 ** n ), `${ id }: donuts under the eyes of the police pay ${ plain }, ${ counts.map( ( c ) => c.join( '/' ) ).join( ', ' ) }` );
		check( far && hidden && watched( [ far, hidden ] )[ 0 ] === 0, `${ id }: patrol cars far off or behind a house count as an audience` );
		console.log( `  a donut for ${ plain } points pays ${ counts.map( ( [ n, , p ] ) => `${ p } before ${ n }` ).join( ', ' ) } patrol cars` );

	}

	// Whoever drives in circles in front of them has no way to cut off: they all come straight, instead of dithering around the square
	{

		const plaza = city.yards.find( ( y ) => y.open ), { car, hunt } = chase( 'buggy' ), r = 7, v = 11, seen = new Map();
		hunt.random = seeded( 77 ); hunt.running = true; hunt.bust = () => {};
		for ( let t = 0; t < 60; t += STEP ) {

			const w = t * v / r, dx = - Math.sin( w ), dz = Math.cos( w );
			car.put( { x: plaza.x + dz * r, y: 0, z: plaza.z - dx * r, yaw: Math.atan2( dx, dz ), s: 0 } );
			Object.assign( car, { vx: dx * v, vz: dz * v, speed: v } );   // round and round, whoever bumps into it
			hunt.held = 0; hunt.clock = Math.max( hunt.clock, HUNT.start + hunt.sent * HUNT.every - 6 );   // the next one is only ever 6 s away
			hunt.step();
			for ( const c of hunt.out ) {

				const d = Math.hypot( c.car.x - plaza.x, c.car.z - plaza.z );
				if ( c.sees && d < 90 && ! seen.has( c ) ) seen.set( c, { from: t, took: 0 } );
				if ( seen.has( c ) && d < 25 ) seen.get( c ).took ||= t - seen.get( c ).from;

			}

		}

		const took = [ ...seen.values() ].filter( ( q ) => q.from < 45 ).map( ( q ) => q.took || 99 );
		check( took.length > 3 && Math.max( ...took ) < 9, `${ id }: patrol cars dither in front of donuts, s to get there: ${ took.map( ( q ) => q.toFixed( 1 ) ).join( ', ' ) }` );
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
		// All vehicles get through, there and back
		for ( const vid of Object.keys( VEHICLES ) ) for ( const e of [ 0, 1 ] ) {

			const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), a = ends[ e ], b = ends[ 1 - e ];
			car.begin(); car.put( { x: a.x, y: 0, z: a.z, yaw: Math.atan2( b.x - a.x, b.z - a.z ), s: 0 } );
			let t = 0;
			for ( ; t < 12 && Math.hypot( car.x - b.x, car.z - b.z ) > 3; t += STEP ) car.step( { x: 0, z: car.speed < 8 ? 1 : 0 } );
			check( t < 12, `${ id }: ${ vid } does not get through the workshop` );

		}

	}

	// Time only counts at speed, and stopping does not keep the police away
	const { car, hunt } = chase( 'buggy' );
	let brisk = 0, came = false;
	for ( let t = 0; t < 20 && ! hunt.done; t += STEP ) { car.step( { x: 0, z: t < 3 ? 1 : car.speed > 1 ? - 1 : 0 } ); hunt.step(); if ( car.speed >= HUNT.brisk ) brisk += STEP; came ||= hunt.out.length > 0; }
	check( brisk > 0.5 && Math.abs( hunt.time - brisk ) < 0.05, `${ id }: ${ hunt.time.toFixed( 1 ) } s count instead of ${ brisk.toFixed( 1 ) } s at speed` );
	check( came, `${ id }: the police wait for a parked car` );
	console.log( `  Police: arrests after ${ Math.min( ...times ) } to ${ Math.max( ...times ) } s; ${ flight.join( ', ' ) }; found within 40 s: ${ quick( led ) } of 8 by tyre marks, ${ quick( blind ) } without` );

}
