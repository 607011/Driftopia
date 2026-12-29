// Computer driver: stays in lane, brakes before corners, fires nitro on clear stretches.
// Drives as an opponent in multiplayer and as the test driver in tests/.
import { FAR, WATER } from './track.js';

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );

// Lateral offset for getting around rocks and chicane blocks
export function lane( track, s ) {

	// Pass the rocks on the donut areas on the right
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

// Lakes: fly across or take the pier? Settled shortly before the ramp, by how far it would get with this
// speed. Returns the place to aim for and whether nitro is needed, or nothing where there is no lake
function ferry( car, s, S, nitro ) {

	const { track, tuning: T } = car, w = track.lakes?.find( ( l ) => s > l.s0 - 70 && s < l.s1 + 4 );
	if ( ! w ) return car.leap = null;
	const f = w.jump, far = ( v ) => {

		const g = 9.81 * T.gravity + T.downforce * 0.25 * Math.min( 2.5, ( v / 20 ) ** 2 ), up = v * 1.6 * f.height / ( f.s1 - f.s0 );
		return v * ( up + Math.sqrt( up * up + 2 * g * f.height ) ) / g;

	};

	const need = w.s1 - w.s0 + 2.5, tank = nitro && T.nitroTime && car.nitro > 0.25;
	const fast = car.nitro > 0.55 || car.rocket > 2.5 ? car.speed : Math.min( car.speed, T.topSpeed / 9 );   // no more than what will last
	if ( ! f ) car.leap = false; else if ( s < w.s0 - 38 || car.leap === null ) car.leap = s < w.s0 - 20 && far( fast * 0.87 + ( tank ? 3.5 : 0 ) ) > need;   // the ramp costs some speed
	return { side: car.leap ? - w.pier * WATER.pier / 2 : w.pier * ( track.halfAt( S ) - WATER.pier / 2 ), nitro: car.leap && far( car.speed ) < need + 3 };

}

// Line through the slalom gates: a smooth curve from one to the next
function weave( track, s ) {

	const G = track.gates, k = G.findIndex( ( g ) => g.s > s ), EASE = 40;
	const b = k < 0 ? { s: G.at( - 1 ).s + EASE, side: 0 } : G[ k ], a = k > 0 ? G[ k - 1 ] : k ? G.at( - 1 ) : { s: b.s - EASE, side: 0 };
	const u = Math.min( 1, Math.max( 0, ( s - a.s ) / ( b.s - a.s ) ) );
	return a.side + ( b.side - a.side ) * u * u * ( 3 - 2 * u );

}

// Do the gates set the line here? On the piste always, on circuits only around them
export const weaves = ( track, s ) => track.gates.length > 0 && ( track.open || ( s > track.gates[ 0 ].s - 60 && s < track.gates.at( - 1 ).s + 40 ) );

// At forks: keep away from the crash cushion, and so on the side of the chosen road
function shy( track, p ) {

	for ( const n of track.noses ) {

		const dx = n.x - p.x, dz = n.z - p.z, along = dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ), side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );
		if ( along > - 6 && along < 26 && Math.abs( side ) < 14 && Math.abs( n.y - p.y ) < 5 ) return - Math.sign( side ) * 1.8;

	}

	return 0;

}

// Racing line: the smoothest curve that fits between the edges, wide in, close to the apex, wide out.
// Worked out once per track as an offset ( right is positive ) and the curvature that is left.
// cut: { pull, verge } makes it short rather than smooth, for cars that never have to brake anyway:
// pull (0 to 1) straightens the bends, verge is how many m beyond the edge it may go where there is no rail
const PITCH = 6, RAIL = 1.3, lines = new WeakMap();

export function racingLine( track, cut = null ) {

	const key = cut ? `${ cut.pull } ${ cut.verge }` : '', known = lines.get( track ) || new Map();
	lines.set( track, known );
	if ( known.has( key ) ) return known.get( key );
	const pieces = [ { base: 0, len: track.length, loop: ! track.open }, ...track.branches.map( ( B ) => ( { base: B.base, len: B.len, loop: false } ) ) ].map( ( { base, len, loop } ) => {

		const n = Math.floor( len / PITCH ), gap = len / n, o = new Float64Array( n ), k = new Float64Array( n );
		const id = ( i ) => loop ? ( i + n ) % n : Math.max( 0, Math.min( n - 1, i ) );
		const P = Array.from( o, ( _, i ) => track.at( base + i * gap ) );
		const X = P.map( ( p ) => p.x ), Z = P.map( ( p ) => p.z );
		const room = P.map( ( p, i ) => {

			const s = base + i * gap;
			if ( ! loop && ( i < 3 || i > n - 4 ) ) return 0;
			if ( track.noses.some( ( q ) => Math.hypot( q.x - p.x, q.z - p.z ) < 40 && Math.abs( q.y - p.y ) < 5 ) ) return 0;
			if ( track.lakes?.some( ( w ) => s > w.s0 - 45 && s < w.s1 + 10 ) || track.blocks.some( ( b ) => Math.abs( b.s - s ) < 30 ) || track.arenas.some( ( A ) => Math.abs( A.s - s ) < A.rock + 26 ) ) return 0;
			if ( track.wedges?.some( ( w ) => Math.hypot( w.x - p.x, w.z - p.z ) < 14 ) ) return 0;   // the foot of a deck
			let half = 99;   // narrowest spot nearby
			for ( const d of [ - gap, 0, gap ] ) half = Math.min( half, track.halfAt( loop ? ( s + d + len ) % len : Math.max( base, Math.min( base + len - 0.1, s + d ) ) ) );
			return Math.max( 0, Math.min( 9, half - 2 ) );

		} );
		// How far to the left and to the right. Ramps, humps and other tight spots are the same for all lines
		const [ lo, hi ] = [ - 1, 1 ].map( ( side ) => Float64Array.from( room, ( r, i ) => {

			const s = base + i * gap;
			if ( ! cut || ! r || track.features.some( ( f ) => s > f.s0 - 12 && s < f.s1 + 12 ) || track.limbo.some( ( l ) => Math.abs( l.s - s ) < 14 ) ) return side * r;
			let free = 12;
			for ( const d of [ - gap, 0, gap ] ) { const q = track.at( loop ? ( s + d + len ) % len : Math.max( base, Math.min( base + len - 0.1, s + d ) ) ); free = Math.min( free, track.halfAt( q.s ) + ( track.hasWall( q, side ) ? - RAIL : cut.verge ) ); }
			return side * Math.max( 0, free );

		} ) );
		for ( let round = 0; round < 500; round ++ ) for ( let i = 0; i < n; i ++ ) if ( room[ i ] ) {

			const a = id( i - 1 ), b = id( i + 1 ), c = id( i - 2 ), d = id( i + 2 ), p = P[ i ];
			const x = ( 4 * ( X[ a ] + X[ b ] ) - X[ c ] - X[ d ] ) / 6 - p.x, z = ( 4 * ( Z[ a ] + Z[ b ] ) - Z[ c ] - Z[ d ] ) / 6 - p.z;
			const mid = cut ? cut.pull : 0, mx = ( X[ a ] + X[ b ] ) / 2 - p.x, mz = ( Z[ a ] + Z[ b ] ) / 2 - p.z;
			o[ i ] = Math.max( lo[ i ], Math.min( hi[ i ], - ( x + ( mx - x ) * mid ) * Math.cos( p.yaw ) + ( z + ( mz - z ) * mid ) * Math.sin( p.yaw ) ) );
			X[ i ] = p.x - Math.cos( p.yaw ) * o[ i ]; Z[ i ] = p.z + Math.sin( p.yaw ) * o[ i ];

		}

		for ( let i = 0; i < n; i ++ ) {

			const a = id( i - 1 ), b = id( i + 1 ), ux = X[ i ] - X[ a ], uz = Z[ i ] - Z[ a ], wx = X[ b ] - X[ i ], wz = Z[ b ] - Z[ i ];
			k[ i ] = a === i || b === i ? 0 : 2 * ( uz * wx - ux * wz ) / ( Math.hypot( ux, uz ) * Math.hypot( wx, wz ) * Math.hypot( ux + wx, uz + wz ) );

		}

		return { base, len, n, gap, loop, id, o, k, lo, hi };

	} );
	const read = ( key ) => ( s ) => {

		const q = pieces.find( ( e ) => e.base && s >= e.base && s <= e.base + e.len ) || pieces[ 0 ];
		const u = ( q.loop ? ( ( s % q.len ) + q.len ) % q.len : s - q.base ) / q.gap, i = Math.floor( u ), t = u - i;
		return q[ key ][ q.id( i ) ] * ( 1 - t ) + q[ key ][ q.id( i + 1 ) ] * t;

	};
	const line = { side: read( 'o' ), bend: read( 'k' ), lo: read( 'lo' ), hi: read( 'hi' ) };
	known.set( key, line );
	return line;

}

// Where the roads of a fork still overlap, a slow car may count as being on the one it does not want.
// It then goes on as if on the main road, instead of giving in. On an airfield nothing stops it from being
// shoved further, so there it turns back up to the salami
function wanted( { track, where: { s }, route } ) {

	const B = s >= FAR && track.branches[ Math.round( s / FAR ) - 1 ];
	return B && route && ! route[ B.n ] && s - B.base < B.mouth[ 0 ] + ( track.def.airfield ? 34 : - 8 ) ? B.a + s - B.base : s;

}

// Is this the moment for the power-up on top of the stack? Nitro once the tank runs low, a rocket
// where the road is straight, the magnet at once. Weapons are up to Race.shoots, on its own a car just gets rid of them
export function craves( { track, stack, nitro, route, grounded, skid, where: { s } } ) {

	const kind = stack.at( - 1 );
	if ( kind !== 'rocket' ) return [ 'magnet', 'oil', 'iskandy' ].includes( kind ) || ( kind === 'nitro' && nitro < 0.25 );
	if ( ! grounded || Math.abs( skid ) > 0.2 ) return false;
	for ( let d = 0; d < 60; d += 5 ) if ( Math.abs( track.turnAt( track.ahead( s, d, route ) ) ) > 0.015 ) return false;
	return true;

}

// courage: lateral acceleration it dares to use in corners. own: its own line in m,
// right is positive; only applies where no obstacle dictates the line.
// line: how closely it follows the racing line, 0 to 1. slide: how well it catches the tail,
// 0 to 1. eager: fires nitro even where the road is not quite straight: clear for reach metres, no bend
// tighter than bold. brake: how late it brakes. look: how far it looks ahead, in s. cut: see racingLine.
// turn: how hard it steers. save: how full the tank has to be before it fires. scrub: goes into bends too fast
// and lets the drift do the braking, the more, the smaller the angle that is enough for it. rescue: catches
// understeer with nitro, the more, the sooner. Both from 0 (never) to 1. lead: 1 takes into account how far the car
// will go on turning after the steering has been let go, then it does not overshoot; 0 as the computer drivers learnt it
// Also returns pace, the speed in m/s it thinks right for what is coming
export function drive( car, { courage = 10, nitro = true, own = 0, line = 0, slide = 0, eager = false, brake = 14, look = 0.45, reach = 40, bold = 0.035, cut = null, turn = 2.5, save = 0, scrub = 0, rescue = 0, lead = 0 } = {} ) {

	const track = car.track, s = wanted( car ), on = ( d ) => track.ahead( s, d, car.route ), S = on( 3 + car.speed * look ), p = track.at( S );
	const G = weaves( track, S ), w = ( d ) => weave( track, s + d ), best = line && ! G ? racingLine( track, cut ) : null;
	// Curvature ahead; with gates it includes the weaving
	const curve = ( d ) => best ? Math.abs( track.turnAt( on( d ) ) * ( 1 - line ) + best.bend( on( d ) ) * line ) : Math.abs( track.turnAt( on( d ) ) - ( G ? ( w( d + 6 ) - 2 * w( d ) + w( d - 6 ) ) / 36 : 0 ) );
	const bend = ( a, b ) => { let k = 0; for ( let d = a; d < b; d += 2 ) k = Math.max( k, curve( d ) ); return k; };
	const close = track.halfAt( on( 3 ) ), room = Math.max( 0, Math.min( track.halfAt( S ), close < 3 ? close : 99 ) - 1.4 ), mine = own + ( best ? best.side( S ) * line : 0 );
	const boat = ferry( car, s, S, nitro );
	const o = boat ? boat.side : G ? weave( track, S ) + own * 0.4 : lane( track, S ) || Math.max( best && cut ? Math.min( - room, best.lo( S ) ) : - room, Math.min( best && cut ? Math.max( room, best.hi( S ) ) : room, mine + shy( track, p ) ) );
	const to = Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) - car.yaw, e = wrap( to - ( lead ? car.yawRate * lead / car.tuning.steerResponse : 0 ) + ( car.grounded ? car.slip * slide : 0 ) );
	// Sliding wide with the nose already pointing inwards: now the engine pulls it round the bend
	const wide = wrap( to + car.slip ), pulls = car.grounded && car.slip * wide > 0;
	const near = bend( 0, 18 );
	let v = near ? Math.sqrt( courage / near ) + 1 : 99;
	for ( let d = 18; d < 70; d += 3 ) { const k = curve( d ); if ( k > 0.02 ) v = Math.min( v, Math.sqrt( ( Math.sqrt( courage / k ) + 1 ) ** 2 + brake * ( d - 14 ) ) ); }
	for ( const b of track.blocks ) { const d = b.s - s; if ( d > - 2 && d < 70 ) v = Math.min( v, Math.sqrt( ( Math.min( courage, 12 ) + 3 ) ** 2 + 14 * Math.max( 0, d - 20 ) ) ); }
	// Eager, but not when pointing askew or just before a crest, that ends in the abyss
	const calm = Math.abs( e ) < 0.15 && ! track.features.some( ( f ) => s > f.s0 - 45 && s < f.s1 + 5 );
	const [ far, limit ] = eager && calm ? [ reach, bold ] : [ 70, 0.02 ];
	const clear = nitro && bend( 0, far ) < limit && ! track.blocks.some( ( b ) => b.s > s && b.s - s < 70 );
	const slides = scrub && pulls && Math.abs( car.slip ) > 1 - scrub * 0.9, caught = nitro && rescue && pulls && Math.abs( car.slip ) > 0.12 && Math.abs( wide ) > ( 1 - rescue ) * 0.6;
	return { x: clamp( - e * turn ), pace: v, z: car.speed > v && ! slides && ! caught ? ( car.speed > v + 2 ? - 1 : 0 ) : 1, nitro: boat ? nitro && ( boat.nitro || ( car.leap && clear ) ) : ( clear || caught ) && ( car.boost || car.nitro > save ) };

}
