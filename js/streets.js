// The streets of a city as a net of junctions, and a driver that finds its way through it. For the
// police (hunt.js) and the tests. Without graphics.
import { PATH } from './city.js';
import { STEP } from './car.js';

const PIECE = 10, LINK = 13;       // m: longest stretch between two nodes, longest shortcut across a square or a lawn
const WAIVE = 40;                  // times as dear is driving against a one-way street for whoever obeys the law: only if there is no other way at all
const ASIDE = 5;                   // times as dear for them are footpaths and lawns
const QUARTER = 60;                // ways from node to node a quarter needs at least, less is not worth a round
const ROUND = 60;                  // m further it rather drives than turn round in the street
const SLIM = 0.7;                  // m, half the room a car needs
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v, a = - 1, b = 1 ) => Math.min( b, Math.max( a, v ) );

// Does the way from a over b to c turn back?
const sharp = ( a, b, c ) => { const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; return ux * vx + uz * vz < - 0.5 * Math.hypot( ux, uz ) * Math.hypot( vx, vz ); };

// Distance between the segments a-b and c-d
function gap( ax, az, bx, bz, [ cx, cz ], [ dx, dz ] ) {

	const cross = ( ox, oz, px, pz, qx, qz ) => ( px - ox ) * ( qz - oz ) - ( pz - oz ) * ( qx - ox );
	if ( cross( ax, az, bx, bz, cx, cz ) * cross( ax, az, bx, bz, dx, dz ) < 0 && cross( cx, cz, dx, dz, ax, az ) * cross( cx, cz, dx, dz, bx, bz ) < 0 ) return 0;
	const to = ( x, z, px, pz, qx, qz ) => { const ex = qx - px, ez = qz - pz, u = clamp( ( ( x - px ) * ex + ( z - pz ) * ez ) / ( ex * ex + ez * ez || 1 ), 0, 1 ); return Math.hypot( x - px - ex * u, z - pz - ez * u ); };
	return Math.min( to( ax, az, cx, cz, dx, dz ), to( bx, bz, cx, cz, dx, dz ), to( cx, cz, ax, az, bx, bz ), to( dx, dz, ax, az, bx, bz ) );

}

export class StreetNet {

	constructor( city ) {

		this.city = city; this.nodes = []; this.cells = new Map();
		const known = new Map(), [ x0, x1, z0, z1 ] = city.area;
		const node = ( x, z ) => {

			const key = Math.round( x * 10 ) + ',' + Math.round( z * 10 );
			if ( known.has( key ) ) return known.get( key );
			const n = { i: this.nodes.length, x, z, out: [] }, c = this.cell( x, z );
			known.set( key, n ); this.nodes.push( n );
			if ( this.cells.has( c ) ) this.cells.get( c ).push( n ); else this.cells.set( c, [ n ] );
			return n;

		};
		const join = ( a, b, dear, road = false, short = false ) => { const cost = Math.hypot( a.x - b.x, a.z - b.z ) * dear; a.out.push( { to: b, cost, road, short } ); b.out.push( { to: a, cost, road, short } ); };
		const inside = ( x, z ) => x > x0 + 2 && x < x1 - 2 && z > z0 + 2 && z < z1 - 2;
		for ( const s of city.streets ) if ( s.kind !== 'steps' ) for ( let i = 1; i < s.P.length; i ++ ) {

			const [ a, b ] = s.P[ i - 1 ], [ c, d ] = s.P[ i ], n = Math.max( 1, Math.ceil( Math.hypot( c - a, d - b ) / PIECE ) );
			for ( let k = 0; k < n; k ++ ) {

				const p = [ a + ( c - a ) * k / n, b + ( d - b ) * k / n ], q = [ a + ( c - a ) * ( k + 1 ) / n, b + ( d - b ) * ( k + 1 ) / n ];
				if ( inside( ...p ) && inside( ...q ) && this.clear( ...p, ...q ) ) join( node( ...p ), node( ...q ), ( s.flags & PATH ? 1.3 : 1 ) * ( this.dry( ...p, ...q ) ? 1 : 3 ), ! ( s.flags & PATH ) );

			}

		}

		// Shortcuts over open ground
		for ( const a of this.nodes ) {

			const near = this.around( a.x, a.z, LINK ).filter( ( b ) => b.i > a.i && ! a.out.some( ( o ) => o.to === b ) ).slice( 0, 6 );
			for ( const b of near ) if ( this.clear( a.x, a.z, b.x, b.z, 0.9 ) ) join( a, b, this.dry( a.x, a.z, b.x, b.z ) ? 1.5 : 4, false, true );

		}

		this.split();
		this.yards = city.yards.map( ( y ) => this.enter( y, node, join ) );
		this.split();

	}

	// Backyards often have no way of their own on the map: a ring around the stack, and the shortest way out to the net.
	// Returns a node in the yard
	enter( { x, z, outer, rock }, node, join ) {

		const N = 8, r = ( outer + rock ) / 2, S = 2.5, ring = Array.from( { length: N }, ( _, i ) => node( x + Math.sin( i / N * Math.PI * 2 ) * r, z + Math.cos( i / N * Math.PI * 2 ) * r ) );
		ring.forEach( ( n, i ) => { const m = ring[ ( i + 1 ) % N ]; if ( this.clear( n.x, n.z, m.x, m.z ) ) join( n, m, 1.3 ); } );
		const seen = new Set(), todo = ring.map( ( n ) => ( { x: n.x, z: n.z, n, from: null } ) );
		for ( let i = 0; i < todo.length && i < 4000; i ++ ) {

			const p = todo[ i ], out = this.around( p.x, p.z, 8 ).find( ( n ) => n.part === this.main && ! ring.includes( n ) && this.clear( p.x, p.z, n.x, n.z, 0.9 ) );
			if ( out ) { for ( let q = p, last = out; q; q = q.from ) { const n = q.n || node( q.x, q.z ); if ( n !== last ) join( n, last, 1.3 ); last = n; } break; }
			for ( const [ a, b ] of [ [ S, 0 ], [ - S, 0 ], [ 0, S ], [ 0, - S ] ] ) {

				const q = { x: p.x + a, z: p.z + b, from: p }, key = Math.round( q.x / S ) + ',' + Math.round( q.z / S );
				if ( seen.has( key ) || ! this.clear( p.x, p.z, q.x, q.z, 0.9 ) || ! this.dry( p.x, p.z, q.x, q.z ) ) continue;
				seen.add( key ); todo.push( q );

			}

		}

		return ring[ 0 ];

	}

	cell( x, z ) { return Math.floor( x / 20 ) * 4096 + Math.floor( z / 20 ); }

	// Nodes within r metres, the closest first
	around( x, z, r ) {

		const out = [];
		for ( let i = x - r; i < x + r + 20; i += 20 ) for ( let k = z - r; k < z + r + 20; k += 20 ) for ( const n of this.cells.get( this.cell( i, k ) ) || [] ) { const d = Math.hypot( n.x - x, n.z - z ); if ( d <= r ) out.push( [ d, n ] ); }
		return out.sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( v ) => v[ 1 ] );

	}

	// Number the parts that hang together, the largest one is the city
	split() {

		const size = [];
		for ( const n of this.nodes ) n.part = undefined;
		for ( const n of this.nodes ) if ( n.part === undefined ) { const part = size.length, open = [ n ]; n.part = part; size.push( 0 ); while ( open.length ) { const a = open.pop(); size[ part ] ++; for ( const { to } of a.out ) if ( to.part === undefined ) { to.part = part; open.push( to ); } } }
		this.main = size.indexOf( Math.max( ...size ) );
		this.town = this.nodes.filter( ( n ) => n.part === this.main );

	}

	// Can a car drive straight from a to b? r: half its width with some room
	clear( ax, az, bx, bz, r = SLIM ) {

		const { city } = this;
		for ( const o of city.near.around( Math.min( ax, bx ) - r, Math.max( ax, bx ) + r, Math.min( az, bz ) - r, Math.max( az, bz ) + r ) ) if ( o.to > 0 && gap( ax, az, bx, bz, o.a, o.b ) < r + ( [ 'tree', 'rail', 'pole' ].includes( o.kind ) ? o.w / 2 : 0 ) ) return false;
		const l = Math.hypot( bx - ax, bz - az ) || 1, n = Math.ceil( l / 1.5 ), nx = ( bz - az ) / l * r, nz = - ( bx - ax ) / l * r;
		if ( ! city.water.some( ( { box: b } ) => Math.min( ax, bx ) - r < b[ 1 ] && Math.max( ax, bx ) + r > b[ 0 ] && Math.min( az, bz ) - r < b[ 3 ] && Math.max( az, bz ) + r > b[ 2 ] ) ) return true;
		for ( let i = 0; i <= n; i ++ ) { const x = ax + ( bx - ax ) * i / n, z = az + ( bz - az ) * i / n; if ( city.sinks( x + nx, z + nz ) || city.sinks( x - nx, z - nz ) ) return false; }
		return true;

	}

	// Room for a slide without ending up in the river?
	dry( ax, az, bx, bz ) {

		const { city } = this, l = Math.hypot( bx - ax, bz - az ) || 1, nx = ( bz - az ) / l * 3, nz = - ( bx - ax ) / l * 3;
		return [ 0, 0.5, 1 ].every( ( u ) => [ - 1, 1 ].every( ( e ) => ! city.sinks( ax + ( bx - ax ) * u + nx * e, az + ( bz - az ) * u + nz * e ) || city.spanned( ax + ( bx - ax ) * u, az + ( bz - az ) * u ) ) );

	}

	// Nodes one can get to from anywhere, straight across if possible
	access( x, z, most = 4 ) {

		const near = this.around( x, z, 45 ).filter( ( n ) => n.part === this.main ), open = [];
		for ( const n of near.slice( 0, 30 ) ) if ( this.clear( x, z, n.x, n.z, 0.55 ) && open.push( n ) === most ) break;
		if ( open.length ) return open;
		return near.length ? near.slice( 0, 1 ) : [ this.town.reduce( ( a, b ) => Math.hypot( b.x - x, b.z - z ) < Math.hypot( a.x - x, a.z - z ) ? b : a ) ];

	}

	// Does the straight way from a to b go against a one-way street?
	wrong( ax, az, bx, bz ) {

		const dx = bx - ax, dz = bz - az, n = Math.max( 2, Math.ceil( Math.hypot( dx, dz ) / 3 ) );
		for ( let i = 0; i < n; i ++ ) { const u = ( i + 0.5 ) / n; if ( this.city.oneway.against( ax + dx * u, az + dz * u, dx, dz ) ) return true; }
		return false;

	}

	// The same for the way from one node to the next, o out of n.out
	banned( n, o ) { return o.wrong ??= this.wrong( n.x, n.z, o.to.x, o.to.z ); }

	// All nodes that a car can reach on the streets and leave again, without going against a one-way street and without ever
	// turning round. Some streets end, others lead out of the map, whoever enters them would be trapped.
	// It goes by the ways between the nodes, because what comes next depends on where one comes from.
	// Returns the nodes with the number of their quarter: a river may leave several, joined by nothing but footpaths
	get legal() {

		if ( this.lawful ) return this.lawful;
		const ways = new Map(), into = new Map(), paved = ( n ) => n.out.some( ( o ) => o.road );   // short cuts from one street to another close the gaps at the crossings
		for ( const n of this.town ) ways.set( n, n.out.filter( ( o ) => ( o.road || o.short && paved( n ) && paved( o.to ) ) && ! this.banned( n, o ) ).map( ( o ) => ( { from: n, to: o.to } ) ) );
		const next = ( w ) => ways.get( w.to ).filter( ( o ) => ! sharp( w.from, w.to, o.to ) ), all = [ ...ways.values() ].flat();
		for ( const w of all ) into.set( w, [] );
		for ( const w of all ) for ( const o of next( w ) ) into.get( o ).push( w );
		const spread = ( from, step ) => { const seen = new Set( [ from ] ); for ( const w of seen ) for ( const o of step( w ) ) seen.add( o ); return seen; };
		const left = new Set( all ), quarters = [];
		// Dead ends first, that leaves little to look through
		for ( let n = - 1; n !== left.size; ) { n = left.size; for ( const w of left ) if ( ! next( w ).some( ( o ) => left.has( o ) ) || ! into.get( w ).some( ( o ) => left.has( o ) ) ) left.delete( w ); }
		while ( left.size ) {

			const [ w ] = left, back = spread( w, ( o ) => into.get( o ) ), both = new Set( [ ...spread( w, next ) ].filter( ( o ) => back.has( o ) ) );
			left.delete( w ); for ( const o of both ) left.delete( o );
			if ( both.size > QUARTER ) quarters.push( both );

		}

		return this.lawful = new Map( quarters.sort( ( a, b ) => a.size - b.size ).flatMap( ( q, i ) => [ ...q ].map( ( w ) => [ w.to, i ] ) ) );

	}

	// Shortest way as a list of [ x, z ], from a to b, both { x, z }; with its length as .len. legal: mind the one-way
	// streets and do not turn round on the spot, a.yaw is where the car points
	route( a, b, legal = false ) {

		const from = this.access( a.x, a.z, legal ? 8 : 4 ), to = new Set( this.access( b.x, b.z ) ), cost = new Map(), back = new Map(), done = new Set(), heap = [];
		const push = ( n, f ) => { let i = heap.push( [ f, n ] ) - 1; while ( i ) { const p = ( i - 1 ) >> 1; if ( heap[ p ][ 0 ] <= f ) break; [ heap[ i ], heap[ p ] ] = [ heap[ p ], heap[ i ] ]; i = p; } };
		const pop = () => { const top = heap[ 0 ], last = heap.pop(); if ( heap.length ) { heap[ 0 ] = last; for ( let i = 0; ; ) { let c = i * 2 + 1; if ( c >= heap.length ) break; if ( c + 1 < heap.length && heap[ c + 1 ][ 0 ] < heap[ c ][ 0 ] ) c ++; if ( heap[ i ][ 0 ] <= heap[ c ][ 0 ] ) break; [ heap[ i ], heap[ c ] ] = [ heap[ c ], heap[ i ] ]; i = c; } } return top[ 1 ]; };
		const left = ( n ) => Math.hypot( n.x - b.x, n.z - b.z );
		for ( const n of from ) { const c = Math.hypot( n.x - a.x, n.z - a.z ) * ( legal && this.wrong( a.x, a.z, n.x, n.z ) ? WAIVE : 1 ) + ( legal && a.yaw !== undefined && ( n.x - a.x ) * Math.sin( a.yaw ) + ( n.z - a.z ) * Math.cos( a.yaw ) < 0 ? ROUND : 0 ); cost.set( n, c ); push( n, c + left( n ) ); }
		let end = null;
		while ( heap.length ) {

			const n = pop();
			if ( done.has( n ) ) continue;
			done.add( n );
			if ( to.has( n ) ) { end = n; break; }
			const p = legal && ( back.get( n ) || a );
			for ( const o of n.out ) { const m = o.to, v = cost.get( n ) + ( legal ? o.cost * ( this.banned( n, o ) ? WAIVE : o.road ? 1 : ASIDE ) + ( sharp( p, n, m ) ? ROUND : 0 ) : o.cost ); if ( v < ( cost.get( m ) ?? Infinity ) ) { cost.set( m, v ); back.set( m, n ); push( m, v + left( m ) ); } }

		}

		if ( ! end ) return null;
		const P = [ [ b.x, b.z ] ];
		for ( let n = end; n; n = back.get( n ) ) P.unshift( [ n.x, n.z ] );
		P.unshift( [ a.x, a.z ] );
		return Object.assign( P, { len: cost.get( end ) + left( end ) } );

	}

}

// Drives a car to a place that may move: along the streets, straight once there is nothing in between
// How the driver handles realistic physics
const WHEEL = {
	turn: 1.1,        // rad the wheels are turned per rad the car is off its way
	damp: 0.06,       // s, against swinging
	calm: 0.12,       // rad of sliding from which it lifts
	spin: 1.6,        // slip of the driven wheels, 1 is the best a tyre can do
	least: 0.12,      // as far as it lifts for that
	near: 1,          // m/s below the pace for a tight bend from which on it goes easy on the throttle
	back: 1.7,         // times as long in reverse
	feed: 5, lift: 9,   // how quickly the foot goes down and up, per s
};

export class Pilot {

	constructor( net, car ) { Object.assign( this, { net, car, nerve: 1, legal: false } ); this.reset(); }   // nerve: how fast into bends, 1 is safe. legal: minds the one-way streets

	reset() { Object.assign( this, { path: null, wait: 0, aim: null, look: 0, gas: 0, wet: false, direct: false, still: 0, back: 0, turn: 0, tries: 0, lost: 0, spot: { x: this.car.x, z: this.car.z } } ); }

	// Points on the path from here on: the place d metres ahead, the end beyond that
	ahead( d ) {

		const P = this.path;
		for ( let i = this.leg; i < P.length; i ++ ) {

			const [ a, b ] = i === this.leg ? this.foot : P[ i - 1 ], [ c, e ] = P[ i ], l = Math.hypot( c - a, e - b );
			if ( d <= l && l ) return [ a + ( c - a ) * d / l, b + ( e - b ) * d / l ];
			d -= l;

		}

		return P.at( - 1 );

	}

	// Which part of the path is the car on? Only looks a little ahead, so that it does not skip a loop
	follow() {

		const { car, path: P } = this;
		let best = Infinity, leg = this.leg, foot = this.foot;
		for ( let i = this.leg; i < Math.min( P.length, this.leg + 5 ); i ++ ) {

			const [ a, b ] = P[ i - 1 ], [ c, d ] = P[ i ], ex = c - a, ez = d - b, u = clamp( ( ( car.x - a ) * ex + ( car.z - b ) * ez ) / ( ex * ex + ez * ez || 1 ), 0, 1 ), f = [ a + ex * u, b + ez * u ], q = Math.hypot( car.x - f[ 0 ], car.z - f[ 1 ] );
			if ( q < best - 0.01 ) { best = q; leg = i; foot = f; }

		}

		this.leg = leg; this.foot = foot;
		return best;

	}

	// Realistic physics (chassis.js): on real tyres it takes a driver who countersteers and feeds in the throttle. Only stick and pedals, no help.
	// to: where to go, rad. over: m/s too fast for what is coming, at most `most`
	wheel( to, over, most ) {

		const { car } = this, { chassis: C } = car, W = WHEEL, slide = car.speed > 3 ? car.slip : 0, off = wrap( to - car.yaw );   // left is positive
		// The wheels point where the car is going, plus what it takes to get to where it should
		const turn = - wrap( off + slide ) * W.turn, angle = clamp( slide + turn + car.yawRate * W.damp, - 0.6, 0.6 );
		const spin = Math.max( ...C.wheels.map( ( w ) => w.drive ? w.slip : 0 ) ), loose = Math.abs( slide );
		const gas = ( over > 0 ? 0 : most < 11 ? clamp( - over / W.near, 0.25, 1 ) : 1 ) * clamp( 1 - ( loose - W.calm ) / 0.3, 0.15, 1 );
		this.gas = gas < this.gas ? gas : Math.min( gas, this.gas + STEP * W.feed );
		if ( spin > W.spin && car.speed > 1 ) this.gas = Math.max( W.least, this.gas - STEP * W.lift );
		return { x: C.stick( angle, car ), z: over > 0.5 ? - clamp( over / 4, 0.1, 1 ) * clamp( 1.3 - loose * 1.5, 0.3, 1 ) : this.gas, nitro: false };

	}

	// goal: { x, z, vx, vz }. Returns the pedals
	steer( goal ) {

		const { car, net } = this, far = Math.hypot( goal.x - car.x, goal.z - car.z );
		this.wait -= STEP;
		if ( -- this.look <= 0 ) {   // looking around takes time, every few steps is enough

			this.look = 4;
			// Would the car slide into the river at this rate?
			this.wet = car.speed > 6 && [ 0.35, 0.7, 1.05 ].some( ( t ) => net.city.sinks( car.x + car.vx * t, car.z + car.vz * t ) );
			this.direct = far < 45 && net.clear( car.x, car.z, goal.x, goal.z ) && ! ( this.legal && net.wrong( car.x, car.z, goal.x, goal.z ) );
			if ( this.direct ) {

				const lead = Math.min( 0.7, far / 25 ), x = goal.x + ( goal.vx || 0 ) * lead, z = goal.z + ( goal.vz || 0 ) * lead;
				this.aim = net.clear( car.x, car.z, x, z ) ? [ x, z ] : [ goal.x, goal.z ];
				this.path = null;

			} else {

				const off = this.path ? this.follow() : 99;
				if ( ! this.path || off > 9 || this.wait <= 0 ) { this.path = net.route( car, goal, this.legal ); this.wait = 0.6; this.leg = 1; if ( this.path ) { this.foot = this.path[ 0 ]; this.follow(); } }
				if ( this.path ) {

					this.aim = this.ahead( 3 );
					for ( let d = 8 + car.speed * 0.8; d > 3.5; d -= 2 ) { const p = this.ahead( d ); if ( net.clear( car.x, car.z, ...p, 0.85 ) ) { this.aim = p; break; } }

				} else this.aim = [ goal.x, goal.z ];

			}

		}

		const course = car.speed > 4 && Math.abs( car.sideways ) < 1.2 ? Math.atan2( car.vx, car.vz ) : car.yaw, to = Math.atan2( this.aim[ 0 ] - car.x, this.aim[ 1 ] - car.z );
		const e = wrap( to - car.yaw ) * 0.75 + wrap( to - course ) * 0.25;

		// Not getting anywhere: back up, a bit further every time
		this.still = car.speed < 1 && ! ( this.direct && far < 4 ) ? this.still + STEP : 0;
		if ( this.still > 0.7 && this.back <= 0 ) { this.still = 0; this.back = ( 0.8 + 0.4 * ( this.tries ++ % 4 ) ) * ( car.chassis ? WHEEL.back : 1 ); this.turn = Math.sign( e ) || 1; }
		if ( ( this.back -= STEP ) > 0 ) return { x: this.turn * ( this.tries % 3 ? 1 : - 1 ), z: - 1, nitro: false };
		if ( Math.hypot( car.x - this.spot.x, car.z - this.spot.z ) > 8 || far < 8 ) { this.spot = { x: car.x, z: car.z }; this.lost = this.tries = 0; } else this.lost += STEP;

		// How fast through what is coming
		let most = this.wet ? 6 : Math.abs( e ) > 1.2 ? 5 : Math.abs( e ) > 0.6 ? 10 : 99;
		if ( this.path && ! this.direct ) {

			const now = course;
			for ( let d = 4; d < 8 + car.speed ** 2 / 14; d += 3 ) {

				const p = this.ahead( d ), q = this.ahead( d + 4 ), l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
				if ( l < 0.5 ) break;
				const bend = Math.abs( wrap( Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) - now ) );
				if ( bend > 0.3 ) most = Math.min( most, Math.sqrt( ( this.nerve * ( 21 - 13 * Math.min( 1, ( bend - 0.3 ) / 1.1 ) ) ) ** 2 + 2 * 8 * Math.max( 0, d - 3 ) ) );

			}

		}

		const over = car.speed - most;
		if ( car.chassis ) return this.wheel( to, car.speed - most, most );
		return { x: clamp( - e * 2.4 ), z: over > 0 ? - clamp( over / 4, 0.1, 1 ) : most < 11 ? clamp( - over / 3, 0.25, 1 ) : 1, nitro: false };

	}

}
