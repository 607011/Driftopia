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

// At forks: keep away from the crash cushion, and so on the side of the chosen road
function shy( track, p ) {

	for ( const n of track.noses ) {

		const dx = n.x - p.x, dz = n.z - p.z, along = dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ), side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );
		if ( along > - 6 && along < 26 && Math.abs( side ) < 14 && Math.abs( n.y - p.y ) < 5 ) return - Math.sign( side ) * 1.8;

	}

	return 0;

}

// courage: lateral acceleration it dares to use in corners. own: its own line in m,
// right is positive; only applies where no obstacle dictates the line.
export function drive( car, { courage = 10, nitro = true, own = 0 } = {} ) {

	const track = car.track, s = car.where.s, on = ( d ) => track.ahead( s, d, car.route ), S = on( 3 + car.speed * 0.45 ), p = track.at( S );
	const bend = ( a, b ) => { let k = 0; for ( let d = a; d < b; d += 2 ) k = Math.max( k, Math.abs( track.at( on( d ) ).k ) ); return k; };
	const room = Math.max( 0, track.halfAt( S ) - 1.4 ), o = lane( track, S ) || Math.max( - room, Math.min( room, own + shy( track, p ) ) );
	const e = wrap( Math.atan2( p.x - Math.cos( p.yaw ) * o - car.x, p.z + Math.sin( p.yaw ) * o - car.z ) - car.yaw );
	const near = bend( 0, 18 );
	let v = near ? Math.sqrt( courage / near ) + 1 : 99;
	for ( let d = 18; d < 70; d += 3 ) { const k = Math.abs( track.at( on( d ) ).k ); if ( k > 0.02 ) v = Math.min( v, Math.sqrt( ( Math.sqrt( courage / k ) + 1 ) ** 2 + 14 * ( d - 14 ) ) ); }
	for ( const b of track.blocks ) { const d = b.s - s; if ( d > - 2 && d < 70 ) v = Math.min( v, Math.sqrt( ( Math.min( courage, 12 ) + 3 ) ** 2 + 14 * Math.max( 0, d - 20 ) ) ); }
	const clear = nitro && bend( 0, 70 ) < 0.02 && ! track.blocks.some( ( b ) => b.s > s && b.s - s < 70 );
	return { x: clamp( - e * 2.5 ), z: car.speed > v ? ( car.speed > v + 2 ? - 1 : 0 ) : 1, nitro: clear };

}
