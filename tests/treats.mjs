// Test drive for the extras of a city, called by stadt.mjs: parking bays, points for the jumps over the rivers (leaps.js), golden
// biscuits (maze.js).
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { REAL } from '../js/specs.js';
import { STUNT } from '../js/stunt.js';
import { LEAPS } from '../js/leaps.js';
import { MAZE, Jingle, treats } from '../js/maze.js';
import { Loot, LOOT } from '../js/loot.js';
import { Style } from '../js/style.js';
import { Badges } from '../js/badges.js';
import { StreetNet, Pilot } from '../js/streets.js';
import { away } from '../js/city.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
const badgesOf = ( id, style, easy = false ) => { const kept = {}, b = new Badges( { get: ( k ) => kept[ k ] ?? null, set( k, v ) { kept[ k ] = v; } } ); b.ctx = { vehicle: 'buggy', custom: true, track: id, easy }; style.on = ( kind, d ) => b.event( kind, d ); return b; };

export function extras( id, check, track, stock ) { parking( id, check, track, stock ); leaps( id, check, track, stock ); biscuits( id, check, track, stock ); }

function parking( id, check, track, stock ) {

	const { city } = track, { bays } = city;
	if ( ! bays.length ) return;
	const net = new StreetNet( city );
	bays.forEach( ( b, i ) => {

		for ( let v = - 1.6; v < 9; v += 0.7 ) for ( const u of [ - 1, 0, 1 ] ) {

			const x = b.x + Math.sin( b.yaw ) * v + Math.cos( b.yaw ) * u, z = b.z + Math.cos( b.yaw ) * v - Math.sin( b.yaw ) * u;
			check( ! city.house( x, z ) && ! city.lamps.list.some( ( p ) => Math.hypot( p.x - x, p.z - z ) < 0.5 ) && ! [ ...city.around( x, z, 3 ) ].some( ( o ) => o.to > 0 && away( x, z, o.a, o.b ) < 0.4 ), `${ id }: something in the way of bay ${ i }` );

		}

		const x = b.x + Math.sin( b.yaw ) * 9, z = b.z + Math.cos( b.yaw ) * 9;
		check( net.around( x, z, 40 ).some( ( n ) => n.part === net.main && net.clear( n.x, n.z, x, z, 1 ) ), `${ id }: no way to bay ${ i }` );
		check( city.house( b.x - Math.sin( b.yaw ) * 3.2, b.z - Math.cos( b.yaw ) * 3.2 ), `${ id }: no wall behind bay ${ i }` );

	} );

	// back: tail first, otherwise nose first. Returns what style.js says about it
	const park = ( vid, b, { back = true, look = false, crowd = 0, style = new Style( () => {} ), real = false } = {} ) => {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), sin = Math.sin( b.yaw ), cos = Math.cos( b.yaw ), out = [], { on } = style;
		if ( real ) car.mount( REAL[ vid ] );
		car.put( { x: b.x + sin * 9, y: 0, z: b.z + cos * 9, yaw: b.yaw + ( back ? 0 : Math.PI ), s: 0 } );
		style.on = ( kind, d ) => { on( kind, d ); if ( kind === 'park' ) out.push( d ); };
		Object.assign( style, { look, crowd } );
		const before = style.points;
		for ( let t = 0; t < 20 && ! out.length; t += STEP ) {

			const left = ( car.x - b.x ) * sin + ( car.z - b.z ) * cos, v = - car.vx * sin - car.vz * cos, want = Math.min( 2.5, Math.max( 0, left - 0.1 ) * 0.8 );
			const z = v > want + 0.3 ? Math.min( 0.5, ( v - want ) * 0.3 ) : v < want - 0.2 ? - 0.35 : 0;
			car.step( { x: 0, z: back ? z : - z } );
			style.park( car, STEP );

		}

		style.on = on;
		return { d: out[ 0 ], points: style.points - before };

	};

	const failed = [];
	for ( const vid of Object.keys( VEHICLES ) ) for ( const [ back, i ] of [ [ true, 0 ], [ true, bays.length - 1 ], [ false, 3 ] ] ) { const { d } = park( vid, bays[ i ], { back } ); if ( d?.kind !== ( back ? 'back' : 'nose' ) || d.i !== i || ! d.city || d.look ) failed.push( `${ vid } ${ back ? 'backwards' : 'forwards' } in bay ${ i }: ${ d?.kind }` ); }
	check( ! failed.length, `${ id }: do not park: ${ failed.join( ', ' ) }` );
	for ( const vid of [ 'ram', 'rhabarber' ] ) check( park( vid, bays[ 2 ], { real: true } ).d?.kind === 'back', `${ id }: ${ vid } on four wheels does not get into the bay` );

	// Looking back doubles it, so does every patrol car, and the same bay wears off until another one was used
	const once = park( 'buggy', bays[ 1 ] ).points, near = ( a, b ) => Math.abs( a / b - 1 ) < 0.03;
	check( once > STUNT.points.back / 2 && near( park( 'buggy', bays[ 1 ], { look: true } ).points, once * 2 ), `${ id }: looking back does not pay double` );
	check( near( park( 'buggy', bays[ 1 ], { crowd: 2 } ).points, once * 4 ), `${ id }: patrol cars watching do not double the points for parking` );
	check( near( park( 'buggy', bays[ 1 ], { back: false, look: true } ).points, park( 'buggy', bays[ 1 ], { back: false } ).points ), `${ id }: looking back pays when parking nose first` );
	const style = new Style( () => {} ), row = [ 1, 1, 1, 2, 1 ].map( ( i ) => { style.combo = 1; return Math.round( 1 / park( 'buggy', bays[ i ], { style } ).d.share ); } ).join();
	check( row === '1,2,3,1,1', `${ id }: parking wears off as ${ row }` );
	for ( const [ back, easy, won ] of [ [ true, false, true ], [ false, false, false ], [ true, true, false ] ] ) { const s = new Style( () => {} ), b = badgesOf( id, s, easy ); park( 'buggy', bays[ 0 ], { back, style: s } ); check( !! b.got.soot === won && ! b.got.parkback, `${ id }: badge for parking in reverse ${ won ? 'not ' : '' }won, back ${ back }, easy ${ easy }` ); }
	console.log( `  ${ bays.length } parking bays, reversing into one ${ Math.round( once ) } points` );

}

function leaps( id, check, track, stock ) {

	const { city } = track, L = city.leaps, short = [], far = [];
	// Along the ramp and on to the other side. cops, crowd: see leaps.js
	const jump = ( vid, j, { nitro = false, crowd = 0, cops = [], aside = 0, coast = false } = {} ) => {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), run = j.length + 22, paid = [];
		car.put( { x: j.x - sin * run + cos * aside, y: 0, z: j.z - cos * run - sin * aside, yaw: j.yaw, s: 0 } );
		for ( let t = 0, dry = 0; t < 9 && dry < 0.4; t += STEP ) {

			car.step( { x: clamp( Math.sin( car.yaw - j.yaw ) * 2 ), z: coast ? 0.12 : 1, nitro } );
			const p = L.step( STEP, car, crowd, cops );
			if ( p ) paid.push( p );
			if ( car.event || car.sunk ) break;
			if ( L.beyond( j, car ) > 5 && car.grounded ) dry += STEP;

		}

		return paid;

	};
	for ( const [ i, j ] of city.jumps.entries() ) for ( const vid of Object.keys( VEHICLES ) ) for ( const nitro of [ false, true ] ) {

		L.reset();
		const p = jump( vid, j, { nitro } );
		if ( p.length !== 1 || p[ 0 ].i !== i || p[ 0 ].points < LEAPS.base ) short.push( `${ vid } at ramp ${ i }${ nitro ? ' with nitro' : '' }: ${ p.length }` ); else far.push( p[ 0 ].far );

	}

	check( ! short.length, `${ id }: jumps are not paid once: ${ short.join( ', ' ) }` );
	const [ j, k ] = city.jumps, first = ( o ) => { L.reset(); return jump( 'buggy', j, o ); };
	const once = first()[ 0 ].points;
	check( Math.abs( first( { crowd: 3 } )[ 0 ].points / once - 8 ) < 0.01, `${ id }: patrol cars watching do not double the points for a jump` );
	L.reset(); { const row = [ j, j, j, k, j ].map( ( q ) => jump( 'buggy', q )[ 0 ]?.n ).join(); check( row === '1,2,3,1,1', `${ id }: jumps wear off as ${ row }` ); }
	check( ! first( { coast: true } ).length, `${ id }: falling into the river off a ramp pays` );
	// A patrol car goes for a swim: paid once, only close by and soon after a jump
	const swim = ( d, late = 0 ) => { L.reset(); jump( 'buggy', j ); const car = { x: 0, z: 0, y: 0, grounded: true, where: {} }, cop = { sunk: 0, car: { x: j.x + d, z: j.z } }, got = []; for ( let t = 0; t < late + 2; t += STEP ) { if ( t > late ) cop.sunk += STEP; const p = L.step( STEP, car, 0, [ cop ] ); if ( p ) got.push( p ); } return got; };
	check( swim( 5 ).length === 1 && swim( 5 )[ 0 ].soggy && ! swim( LEAPS.near + 5 ).length && ! swim( 5, LEAPS.after ).length, `${ id }: patrol cars in the river after a jump are paid wrongly` );
	L.reset();
	console.log( `  Jumps over the rivers: ${ Math.min( ...far ).toFixed() } to ${ Math.max( ...far ).toFixed() } m, ${ Math.round( once ) } points in the buggy` );

}

function biscuits( id, check, track, stock ) {

	const { city } = track, items = treats( city );
	if ( ! items.length ) return;
	// One after the other, from the start of the chase, in a single run
	const net = new StreetNet( city ), times = [];
	for ( const vid of [ 'buggy', 'ram' ] ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), pilot = new Pilot( net, car ), loot = new Loot( track, true, items ), style = new Style( () => {} ), badges = badgesOf( id, style ), jingle = new Jingle(), left = loot.items.filter( ( q ) => q.kind === 'biscuit' );
		car.begin(); car.stack = Array( LOOT.stack ).fill( 'oil' );
		let t = 0, rung = 0, was = 0;
		const lost = [];
		while ( left.length ) {

			left.sort( ( a, b ) => Math.hypot( b.x - car.x, b.z - car.z ) - Math.hypot( a.x - car.x, a.z - car.z ) );
			const q = left.pop();
			pilot.reset();
			// The pilot gets lost in blind alleys, so once more from the start. People reverse out of them, see below
			for ( let i = 0; i < 2 && q.gone <= 0; i ++ ) for ( i && ( car.begin(), pilot.reset() ), was = t; q.gone <= 0 && t - was < 60; t += STEP ) { car.step( pilot.steer( q ) ); loot.tick( STEP ); loot.collect( car, style ); if ( jingle.step( STEP, car, loot.items ) ) rung ++; }
			if ( q.gone <= 0 ) lost.push( `${ q.x }, ${ q.z } (stuck at ${ car.x.toFixed() }, ${ car.z.toFixed() })` );

		}

		check( ! lost.length, `${ id }: ${ vid } does not get to the biscuits at ${ lost.join( '; ' ) }` );
		check( lost.length || style.biscuits === items.length && badges.got.maze && rung > items.length && car.stack.length === LOOT.stack, `${ id }: ${ vid } has ${ style.biscuits } biscuits, badge ${ !! badges.got.maze }, ${ rung } jingles` );
		check( lost.length || style.points >= MAZE.all, `${ id }: all the biscuits pay only ${ style.points }` );
		times.push( `${ vid } ${ t.toFixed() } s` );
		loot.reset(); check( loot.items.every( ( q ) => q.gone <= 0 ), `${ id }: biscuits stay eaten in the next run` );

	}

	// The longest one fits in everywhere as well, the pilot just needs a start close by
	for ( const q of items ) {

		const near = net.town.filter( ( n ) => { const d = Math.hypot( n.x - q.x, n.z - q.z ); return d > 12 && d < 70 && city.ceiling( n.x, n.z ) > 99; } ), every = Math.ceil( near.length / 10 );
		const there = near.some( ( n, i ) => i % every === 0 && [ 0, 1, 2, 3 ].some( ( k ) => {

			const car = new Car( track, stock( 'zitrusbus' ), VEHICLES.zitrusbus.hull ), pilot = new Pilot( net, car );
			car.put( { x: n.x, y: 0, z: n.z, yaw: k * Math.PI / 2, s: 0 } ); pilot.reset(); pilot.nerve = 0.6;
			for ( let t = 0; t < 25; t += STEP ) { car.step( pilot.steer( q ) ); if ( Math.hypot( car.x - q.x, car.z - q.z ) < LOOT.reach ) return true; }
			return false;

		} ) );
		check( there, `${ id }: the bus does not fit through to the biscuit at ${ q.x }, ${ q.z }` );

	}

	// Nobody is stuck for good in the blind alley: tail first out of it
	const blind = items.find( ( q ) => q.x === - 364 ), stuck = [];
	if ( blind ) for ( const vid of Object.keys( VEHICLES ) ) {

		const car = new Car( track, stock( vid ), VEHICLES[ vid ].hull ), dx = 29.8, dz = - 6.6, l = Math.hypot( dx, dz ), ux = dx / l, uz = dz / l;
		car.put( { x: blind.x, y: 0, z: blind.z, yaw: Math.atan2( ux, uz ), s: 0 } );
		let t = 0;
		for ( ; t < 30 && Math.hypot( car.x - blind.x, car.z - blind.z ) < 24; t += STEP ) { const off = ( car.x - blind.x ) * uz - ( car.z - blind.z ) * ux, err = wrap( Math.atan2( ux, uz ) + off * 0.2 - car.yaw ); car.step( { x: clamp( err * 2 ), z: car.speed > 5 ? 0 : - 0.6 } ); }
		if ( t >= 30 ) stuck.push( vid );

	}

	check( ! stuck.length, `${ id }: stuck in the blind alley: ${ stuck.join( ', ' ) }` );
	check( items.every( ( q, i ) => items.every( ( p, k ) => k <= i || Math.hypot( p.x - q.x, p.z - q.z ) > 18 ) ), `${ id }: biscuits too close together` );
	// Out of earshot nothing rings, close by it rings faster
	const rings = ( d ) => { const g = new Jingle(); let n = 0; for ( let t = 0; t < 10; t += STEP ) if ( g.step( STEP, { x: items[ 0 ].x + d, z: items[ 0 ].z }, [ { ...items[ 0 ] } ] ) ) n ++; return n; };
	check( ! rings( MAZE.hear + 1 ) && rings( 3 ) > rings( 25 ) * 2 && rings( 25 ) > 2, `${ id }: the jingle rings ${ rings( 3 ) } and ${ rings( 25 ) } times in 10 s` );
	console.log( `  ${ items.length } golden biscuits, all of them: ${ times.join( ', ' ) }` );

}
