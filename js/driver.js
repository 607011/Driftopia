// Computer driver: stays in lane, brakes before corners, fires nitro on clear stretches.
// Drives as an opponent in multiplayer and as the test driver in tests/.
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

// Line through the slalom gates: a smooth curve from one to the next
function weave( track, s ) {

	const G = track.gates, k = G.findIndex( ( g ) => g.s > s ), EASE = 40;
	const b = k < 0 ? { s: G.at( - 1 ).s + EASE, side: 0 } : G[ k ], a = k > 0 ? G[ k - 1 ] : k ? G.at( - 1 ) : { s: b.s - EASE, side: 0 };
	const u = Math.min( 1, Math.max( 0, ( s - a.s ) / ( b.s - a.s ) ) );
	return a.side + ( b.side - a.side ) * u * u * ( 3 - 2 * u );

}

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
const PITCH = 6, lines = new WeakMap();

export function racingLine( track ) {

	if ( lines.has( track ) ) return lines.get( track );
	const pieces = [ { base: 0, len: track.length, loop: ! track.open }, ...track.branches.map( ( B ) => ( { base: B.base, len: B.len, loop: false } ) ) ].map( ( { base, len, loop } ) => {

		const n = Math.floor( len / PITCH ), gap = len / n, o = new Float64Array( n ), k = new Float64Array( n );
		const id = ( i ) => loop ? ( i + n ) % n : Math.max( 0, Math.min( n - 1, i ) );
		const P = Array.from( o, ( _, i ) => track.at( base + i * gap ) );
		const X = P.map( ( p ) => p.x ), Z = P.map( ( p ) => p.z );
		const room = P.map( ( p, i ) => {

			const s = base + i * gap;
			if ( ! loop && ( i < 3 || i > n - 4 ) ) return 0;
			if ( track.noses.some( ( q ) => Math.hypot( q.x - p.x, q.z - p.z ) < 40 && Math.abs( q.y - p.y ) < 5 ) ) return 0;
			if ( track.blocks.some( ( b ) => Math.abs( b.s - s ) < 30 ) || track.arenas.some( ( A ) => Math.abs( A.s - s ) < A.rock + 26 ) ) return 0;
			let half = 99;   // narrowest spot nearby
			for ( const d of [ - gap, 0, gap ] ) half = Math.min( half, track.halfAt( loop ? ( s + d + len ) % len : Math.max( base, Math.min( base + len - 0.1, s + d ) ) ) );
			return Math.max( 0, Math.min( 9, half - 2 ) );

		} );
		for ( let round = 0; round < 500; round ++ ) for ( let i = 0; i < n; i ++ ) if ( room[ i ] ) {

			const a = id( i - 1 ), b = id( i + 1 ), c = id( i - 2 ), d = id( i + 2 ), p = P[ i ];
			const x = ( 4 * ( X[ a ] + X[ b ] ) - X[ c ] - X[ d ] ) / 6 - p.x, z = ( 4 * ( Z[ a ] + Z[ b ] ) - Z[ c ] - Z[ d ] ) / 6 - p.z;
			o[ i ] = Math.max( - room[ i ], Math.min( room[ i ], - x * Math.cos( p.yaw ) + z * Math.sin( p.yaw ) ) );
			X[ i ] = p.x - Math.cos( p.yaw ) * o[ i ]; Z[ i ] = p.z + Math.sin( p.yaw ) * o[ i ];

		}

		for ( let i = 0; i < n; i ++ ) {

			const a = id( i - 1 ), b = id( i + 1 ), ux = X[ i ] - X[ a ], uz = Z[ i ] - Z[ a ], wx = X[ b ] - X[ i ], wz = Z[ b ] - Z[ i ];
			k[ i ] = a === i || b === i ? 0 : 2 * ( uz * wx - ux * wz ) / ( Math.hypot( ux, uz ) * Math.hypot( wx, wz ) * Math.hypot( ux + wx, uz + wz ) );

		}

		return { base, len, n, gap, loop, id, o, k };

	} );
	const read = ( key ) => ( s ) => {

		const q = pieces.find( ( e ) => e.base && s >= e.base && s <= e.base + e.len ) || pieces[ 0 ];
		const u = ( q.loop ? ( ( s % q.len ) + q.len ) % q.len : s - q.base ) / q.gap, i = Math.floor( u ), t = u - i;
		return q[ key ][ q.id( i ) ] * ( 1 - t ) + q[ key ][ q.id( i + 1 ) ] * t;

	};
	const line = { side: read( 'o' ), bend: read( 'k' ) };
	lines.set( track, line );
	return line;

}

// courage: lateral acceleration it dares to use in corners. own: its own line in m,
// right is positive; only applies where no obstacle dictates the line.
// line: how closely it follows the racing line, 0 to 1. slide: how well it catches the tail,
// 0 to 1. eager: fires nitro even where the road is not quite straight.
export function drive( car, { courage = 10, nitro = true, own = 0, line = 0, slide = 0, eager = false } = {} ) {

	const track = car.track, s = car.where.s, on = ( d ) => track.ahead( s, d, car.route ), S = on( 3 + car.speed * 0.45 ), p = track.at( S );
	const G = track.gates.length > 0, w = ( d ) => weave( track, s + d ), best = line && ! G ? racingLine( track ) : null;
	// Curvature ahead; with gates it includes the weaving
	const curve = ( d ) => best ? Math.abs( track.at( on( d ) ).k * ( 1 - line ) + best.bend( on( d ) ) * line ) : Math.abs( track.at( on( d ) ).k - ( G ? ( w( d + 6 ) - 2 * w( d ) + w( d - 6 ) ) / 36 : 0 ) );
	const bend = ( a, b ) => { let k = 0; for ( let d = a; d < b; d += 2 ) k = Math.max( k, curve( d ) ); return k; };
	const room = Math.max( 0, track.halfAt( S ) - 1.4 ), mine = own + ( best ? best.side( S ) * line : 0 );
	const o = G ? weave( track, S ) + own * 0.4 : lane( track, S ) || Math.max( - room, Math.min( room, mine + shy( track, p ) ) );
	const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) - car.yaw + ( car.grounded ? car.slip * slide : 0 ) );
	const near = bend( 0, 18 );
	let v = near ? Math.sqrt( courage / near ) + 1 : 99;
	for ( let d = 18; d < 70; d += 3 ) { const k = curve( d ); if ( k > 0.02 ) v = Math.min( v, Math.sqrt( ( Math.sqrt( courage / k ) + 1 ) ** 2 + 14 * ( d - 14 ) ) ); }
	for ( const b of track.blocks ) { const d = b.s - s; if ( d > - 2 && d < 70 ) v = Math.min( v, Math.sqrt( ( Math.min( courage, 12 ) + 3 ) ** 2 + 14 * Math.max( 0, d - 20 ) ) ); }
	// Eager, but not when pointing askew or just before a crest, that ends in the abyss
	const calm = Math.abs( e ) < 0.15 && ! track.features.some( ( f ) => s > f.s0 - 45 && s < f.s1 + 5 );
	const [ far, limit ] = eager && calm ? [ 40, 0.035 ] : [ 70, 0.02 ];
	const clear = nitro && bend( 0, far ) < limit && ! track.blocks.some( ( b ) => b.s > s && b.s - s < 70 );
	return { x: clamp( - e * 2.5 ), z: car.speed > v ? ( car.speed > v + 2 ? - 1 : 0 ) : 1, nitro: clear };

}
