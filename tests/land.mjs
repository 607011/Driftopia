// Test drive through a town with open country around it (cities with land), called by testfahrt.mjs: closed roads are
// closed, bridge and car park can be driven on every level, the police come from their station and get everywhere.
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { Hunt, HUNT } from '../js/hunt.js';
import { Pilot } from '../js/streets.js';
import { Style } from '../js/style.js';
import { stash } from '../js/stash.js';
import { FLOORS } from '../js/floors.js';
import { PATH, away } from '../js/city.js';
import { fieldsOf, openFields } from '../js/explore.js';

export function landDrive( id, check ) {

	const def = TRACKS[ id ], track = buildTrack( def ), city = track.city.open(), { land, floors } = city, [ x0, x1, z0, z1 ] = city.area;
	const stock = ( v ) => setupValues( VEHICLES[ v ].set, 'original' ), make = ( vid ) => { const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ); car.begin(); return car; };
	let seed = 4711; const rnd = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, f = ( v ) => v.toFixed();
	const chase = ( vid, on ) => { const car = make( vid ), springs = new Suspension( VEHICLES[ vid ].trailer ); return { car, hunt: new Hunt( track, { car, springs, vehicle: vid }, on, rnd ) }; };
	const { net } = chase( 'buggy' ).hunt, main = net.nodes.filter( ( n ) => n.part === net.main ), some = ( L ) => L[ rnd() * L.length | 0 ];
	const put = ( car, x, z, yaw = 0, y = 0 ) => car.put( { x, y, z, yaw, s: 0 } );
	console.log( `${ def.name }: ${ x1 - x0 } × ${ z1 - z0 } m, ${ city.streets.length } streets, ${ city.houses.length } houses, ${ land.trees.length } trees in the woods, ${ land.masts.length } masts` );
	check( city.streets.every( ( s, i ) => s.width === def.city.data.streets[ i ][ 0 ] / 10 && s.width > 0 ), `${ id }: street widths are not those of the map` );
	check( net.town.length > net.nodes.length * 0.9, `${ id }: only ${ f( net.town.length / net.nodes.length * 100 ) } % of the streets hang together` );

	// Nothing stands on the roads or on the railway, but for what is meant to
	{

		const roads = city.streets.filter( ( s ) => ! ( s.flags & PATH ) && s.kind !== 'service' ).flatMap( ( s ) => s.P.slice( 1 ).map( ( p, i ) => [ s.P[ i ], p, s.width / 2 ] ) );
		const things = [ ...land.trees, ...land.masts.map( ( m ) => [ m.x, m.z ] ), ...city.lamps.list.map( ( p ) => [ p.x, p.z ] ) ], cells = new Map();
		for ( const p of things ) { const k = ( p[ 0 ] >> 5 ) + ',' + ( p[ 1 ] >> 5 ); if ( cells.has( k ) ) cells.get( k ).push( p ); else cells.set( k, [ p ] ); }
		let bad = [];
		for ( const [ a, b, h ] of roads ) for ( let i = Math.min( a[ 0 ], b[ 0 ] ) - 5 >> 5; i <= Math.max( a[ 0 ], b[ 0 ] ) + 5 >> 5; i ++ ) for ( let k = Math.min( a[ 1 ], b[ 1 ] ) - 5 >> 5; k <= Math.max( a[ 1 ], b[ 1 ] ) + 5 >> 5; k ++ ) for ( const p of cells.get( i + ',' + k ) || [] ) if ( away( ...p, a, b ) < h - 0.2 ) bad.push( p );
		check( ! bad.length, `${ id }: ${ bad.length } trees, masts or lamps on a road, the first at ${ bad[ 0 ]?.map( f ) }` );
		check( land.railway.length > 1 && land.power.length > 1 && land.masts.length > 30, `${ id }: railway or power lines are missing` );

	}

	// Closed roads: at full speed with nitro nobody gets past, from either side
	for ( const b of land.barriers ) for ( const e of [ - 1, 1 ] ) {

		const s = Math.sin( b.yaw ) * e, c = Math.cos( b.yaw ) * e, X = b.x - s * 30, Z = b.z - c * 30;
		if ( X < x0 + 3 || X > x1 - 3 || Z < z0 + 3 || Z > z1 - 3 ) continue;
		const car = make( 'gruppeb' ); put( car, b.x - s * 9, b.z - c * 9, Math.atan2( s, c ) ); car.nudge( 0, 0, s * 45, c * 45 );
		let past = - 99;
		for ( let t = 0; t < 1.2; t += STEP ) { car.step( { x: 0, z: 1, nitro: true } ); past = Math.max( past, ( car.x - b.x ) * s + ( car.z - b.z ) * c ); }
		check( past < 0, `${ id }: a car gets ${ past.toFixed( 1 ) } m past the barrier at ${ f( b.x ) }, ${ f( b.z ) } (${ b.name })` );

	}

	check( land.barriers.length === def.city.closed.length && land.warnings.length > 0, `${ id }: barriers or the warning sign are missing` );

	// Every bridge from end to end, above and below, slowly and as fast as it goes. Nobody falls off or through
	for ( const v of floors.flyovers ) for ( const vid of Object.keys( VEHICLES ) ) for ( const [ back, nitro ] of [ [ false, false ], [ true, true ] ] ) {

		const car = make( vid ), at = ( s ) => v.place( back ? v.long - s : s ), a = at( 0 ), b = at( 6 );
		put( car, ...a, Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) );
		let s = 0, t = 0, top = 0, deep = 0;
		for ( ; t < 40 && s < v.long - 6; t += STEP ) {

			const n = v.near( car.x, car.z ); s = back ? v.long - n.s : n.s;
			const p = at( Math.min( v.long, s + 6 + car.speed * 0.35 ) ), e = Math.atan2( p[ 0 ] - car.x, p[ 1 ] - car.z ) - car.yaw;
			car.step( { x: Math.max( - 1, Math.min( 1, - 2.4 * Math.atan2( Math.sin( e ), Math.cos( e ) ) ) ), z: car.speed > ( nitro ? 40 : 18 ) ? 0 : 1, nitro } );
			top = Math.max( top, car.y ); deep = Math.max( deep, v.up( n.s ) - car.y );

		}

		check( t < 40 && top > v.high && deep < 0.3, `${ id }: ${ vid } ${ nitro ? 'with' : 'without' } nitro on the bridge: ${ f( s ) } of ${ f( v.long ) } m, ${ top.toFixed( 1 ) } m high, ${ deep.toFixed( 1 ) } m deep in it` );

	}

	// From a to b with the driver of the police
	const go = ( car, goal, most, each = () => {} ) => { const pilot = new Pilot( net, car ); let t = 0; for ( ; t < most && ( Math.hypot( car.x - goal.x, car.z - goal.z ) > 6 || Math.abs( ( car.where.index ? car.where.y : 0 ) - ( goal.ground || 0 ) ) > 1 ); t += STEP ) { car.step( pilot.steer( goal ) ); each( car ); } return t; };
	for ( const v of floors.flyovers ) {

		// Below it: straight across at right angles where it is highest, on the ground all the time
		const mid = v.near( - 424, 807 ), yaw = mid.yaw + Math.PI / 2, s = Math.sin( yaw ), c = Math.cos( yaw ), car = make( 'van' ), p = v.place( mid.s );
		put( car, p[ 0 ] - s * 16, p[ 1 ] - c * 16, yaw );
		let high = 0, far = 0; for ( let t = 0; t < 9 && far < 14; t += STEP ) { car.step( { x: 0, z: 0.6 } ); high = Math.max( high, car.where.index ? car.where.y : 0 ); far = ( car.x - p[ 0 ] ) * s + ( car.z - p[ 1 ] ) * c; }
		check( far >= 14 && high < 0.3, `${ id }: no way below the bridge, ${ far.toFixed( 1 ) } m, ${ high.toFixed( 1 ) } m high` );

	}

	// Car park: in from the street, up to the open top and out again
	for ( const p of floors.parks ) for ( const vid of [ 'buggy', 'ape', 'van', 'cabrio', 'ram', 'streife' ].filter( ( v ) => VEHICLES[ v ] ) ) {

		const deck = p.world( 100, 9.5 ), out = p.world( 25, 24 ), top = ( p.levels - 1 ) * FLOORS.level, car = make( vid );
		put( car, ...out, p.yaw );
		let last = 0, jump = 0; const watch = () => { const y = car.where.index ? car.where.y : 0; jump = Math.max( jump, Math.abs( y - last ) ); last = y; };
		const up = go( car, { x: deck[ 0 ], z: deck[ 1 ], ground: top }, 60, watch ), high = car.where.y, sky = city.ceiling( car.x, car.z, high ), down = go( car, { x: out[ 0 ], z: out[ 1 ], ground: 0 }, 60, watch );
		check( up < 60 && Math.abs( high - top ) < 0.1 && sky === Infinity, `${ id }: ${ vid } does not get to the top of ${ p.name }, ${ f( up ) } s, ${ high.toFixed( 1 ) } m, now at ${ f( car.x ) }, ${ f( car.z ) }` );
		check( down < 60 && jump < 0.7, `${ id }: ${ vid } does not get out of ${ p.name } again, ${ f( down ) } s, steps of ${ jump.toFixed( 1 ) } m` );

	}

	// Tracks through fields and woods can be driven, and slow a car down only a little, the fields more
	{

		const tracks = main.filter( ( n ) => n.y < 1 && city.roads.at( n.x, n.z ).some( ( o ) => o.street.kind === 'track' ) );
		let lost = 0;
		for ( let i = 0; i < 12; i ++ ) { const a = some( tracks ), b = net.around( a.x, a.z, 400 ).filter( ( n ) => n.part === net.main && Math.hypot( n.x - a.x, n.z - a.z ) > 250 ), g = some( b ); if ( ! g ) continue; const way = net.route( a, g ), car = make( 'buggy' ); if ( ! way ) { lost ++; continue; } put( car, a.x, a.z, Math.atan2( ( way[ 1 ] || way[ 0 ] )[ 0 ] - a.x, ( way[ 1 ] || way[ 0 ] )[ 1 ] - a.z ) ); if ( go( car, g, 20 + way.len / 6 ) >= 20 + way.len / 6 ) { lost ++; console.log( `  lost from ${ f( a.x ) }, ${ f( a.z ) } to ${ f( g.x ) }, ${ f( g.z ) }, at ${ f( car.x ) }, ${ f( car.z ) }` ); } }
		check( lost < 2, `${ id }: ${ lost } of 12 ways over farm tracks end nowhere` );

	}

	// A tree, a mast: solid
	for ( const [ what, x, z ] of [ [ 'tree', ...land.trees[ 5000 ] ], [ 'mast', land.masts[ 20 ].x, land.masts[ 20 ].z ] ] ) {

		const car = make( 'buggy' ), r = what === 'mast' ? 2.3 : 0.2; put( car, x, z - r - 5.2, 0 ); car.nudge( 0, 0, 0, 25 );
		let near = 99; for ( let t = 0; t < 1; t += STEP ) { car.step( { x: 0, z: 1 } ); near = Math.min( near, Math.hypot( car.x - x, car.z - z ) ); }
		check( near > r, `${ id }: a car drives through a ${ what }, ${ near.toFixed( 1 ) } m` );

	}

	// Backyards: room, a way there, donuts pay
	for ( const [ i, y ] of city.yards.entries() ) {

		const r = ( y.outer + y.rock ) / 2, best = Math.max( ...[ 1, 0.6 ].map( ( steer ) => {

			const car = make( 'gruppeb' ), style = new Style( () => {} ); put( car, y.x + r, y.z );
			for ( let t = 0; t < 8; t += STEP ) { car.step( { x: steer, z: 1, nitro: false } ); style.yard( car, STEP ); }
			style.endDonuts(); return style.points;

		} ) );
		check( best > 500, `${ id }: backyard ${ i } pays ${ f( best ) } for donuts` );
		check( net.around( y.x, y.z, 45 ).some( ( n ) => n.part === net.main && net.route( city.station, n ) ), `${ id }: backyard ${ i } cannot be reached` );

	}

	// The workshop repairs
	for ( const s of city.shops ) {

		const calls = [], { car, hunt } = chase( 'buggy', ( kind ) => calls.push( kind ) ); put( car, s.x, s.z, s.yaw );
		hunt.running = true; hunt.warned = 0; for ( let t = 0; t < HUNT.repair + 1; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); }
		check( calls.includes( 'mended' ) && net.town.some( ( n ) => city.shop( n.x, n.z ) ), `${ id }: the workshop does not repair or lies off the net` );

	}

	// Hidden oil and missiles, and squares to explore
	const items = stash( city, net ), size = fieldsOf( city ), open = openFields( city, net );
	check( items.length > 100 && items.every( ( q ) => ! city.house( q.x, q.z ) && ! city.sinks( q.x, q.z ) ), `${ id }: hidden things in houses or water, ${ items.length } in all` );
	check( open.size > 90 && open.size <= size.cols * size.rows && size.cols * size.rows < 115, `${ id }: ${ open.size } of ${ size.cols * size.rows } squares to explore` );
	console.log( `  ${ land.barriers.length } closed roads, ${ items.length } hidden things, ${ open.size } of ${ size.cols * size.rows } squares` );

	// The police: every car sets off at the station, and one that stands still is found wherever it is
	{

		const P = floors.parks[ 0 ], deck = P.world( 100, 9.5 ), wood = main.filter( ( n ) => n.y < 1 && ! land.inTown( n.x, n.z ) && city.roads.at( n.x, n.z ).some( ( o ) => o.street.kind === 'track' ) );
		const spots = [ [ 'the start', city.start.x, city.start.z, 0 ], [ 'the top deck', ...deck, ( P.levels - 1 ) * FLOORS.level ], [ 'a yard', city.yards[ 0 ].x + 6, city.yards[ 0 ].z, 0 ], ...[ 0, 1 ].map( () => { const n = some( wood ); return [ 'a farm track', n.x, n.z, 0 ]; } ), ...[ 0, 1 ].map( () => { const n = some( main.filter( ( n ) => n.y < 1 && land.inTown( n.x, n.z ) ) ); return [ 'a street', n.x, n.z, 0 ]; } ) ], times = [];
		for ( const [ name, x, z, y ] of spots ) {

			let busted = false, far = 0; const known = new Set();
			const { car, hunt } = chase( 'buggy', ( kind ) => { busted ||= kind === 'busted'; } );
			put( car, x, z, 0, y ? y + 0.3 : 0 ); hunt.running = true; hunt.clock = HUNT.start;
			const way = net.route( city.station, car )?.len ?? 0, most = 60 + way / 12;
			let t = 0;
			for ( ; t < most && ! busted; t += STEP ) { car.step( { x: 0, z: 0 } ); hunt.step(); for ( const c of hunt.out ) if ( ! known.has( c ) ) { known.add( c ); far = Math.max( far, Math.hypot( c.car.x - city.station.x, c.car.z - city.station.z ) ); } }
			check( busted, `${ id }: nobody arrests a car standing at ${ name }, ${ f( x ) }, ${ f( z ) }, in ${ f( most ) } s, ${ hunt.out.length } on the road, the closest ${ f( hunt.far ) } m away` );
			check( far < 65, `${ id }: a patrol car sets off ${ f( far ) } m from the station` );
			times.push( `${ name } ${ f( t ) } s (${ f( way ) } m)` );

		}

		console.log( `  arrested at ${ times.join( ', ' ) }` );

	}

	// In the villages somebody calls, out in the woods nobody does
	for ( const [ inside, want ] of [ [ true, true ], [ false, false ] ] ) {

		let tips = 0;
		const { car, hunt } = chase( 'buggy', ( kind ) => { if ( kind === 'tip' ) tips ++; } ), n = main.find( ( n ) => n.x < - 1200 && n.y < 1 && land.inTown( n.x, n.z ) === inside && ( inside || ! land.built.around( n.x - 200, n.x + 200, n.z - 200, n.z + 200 ).size ) );
		hunt.running = true; hunt.clock = HUNT.start;
		for ( let t = 0; t < 40; t += STEP ) { put( car, n.x, n.z ); car.nudge( 0, 0, 0, 15 ); car.step( { x: 0, z: 1 } ); hunt.step(); if ( hunt.done ) break; }
		check( tips > 0 === want, `${ id }: ${ tips } calls from ${ inside ? 'a village' : 'the open country' }` );

	}

}
