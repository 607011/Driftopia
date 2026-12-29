// Trams of a city: the net of their tracks, the lines, when they come (by the real timetable, timetable.js, and the
// clock of Hannover) and how they drive: slow in bends, a rest at every stop,
// one after the other where tracks meet, and brakes and the bell for whoever is in the way. To everybody else they
// are walls that move (tramway in car.js). Without graphics, those are in tramview.js.
import { Grid, away } from './city.js';
import { departures, midnight } from './timetable.js';

export const TRAMS = {
	lapse: 3,          // how many times faster than real time the timetable runs, so there are that many times more trams. They do not drive any faster
	early: 6,          // s before its time a tram gets to the first stop, on top of the rest there
	gone: 20,          // s the game may stand still until the trams are put where they should be by now
	shown: 3,          // departures on a board
	wide: 2.5, high: 3.4,
	parts: [ 10, 7, 10 ],      // m, length of the sections, the first and the last one with a cab
	gap: 0.5,          // m between them
	pace: 11, yard: 5, // m/s, on the line and in the depot
	lean: 1.6,         // m/s² sideways, sets the pace in bends
	gas: 1.3, brake: 2, panic: 5,   // m/s²
	rest: 7,           // s at a stop
	look: 32,          // m ahead, for cars on the track
	side: 2.2,         // m from the middle of the track in which a car is in the way
	keep: 6,           // m to the tram in front
	clear: 3.3,        // m between two tracks, less is too close for two trams
	bell: 2.5,         // s until it rings again
	gauge: 1.45,
};

const key = ( [ x, z ] ) => `${ Math.round( x * 10 ) },${ Math.round( z * 10 ) }`;
const dist = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] );
const LONG = TRAMS.parts.reduce( ( a, b ) => a + b + TRAMS.gap, - TRAMS.gap );

export class Trams {

	// ways: { yard, one, P }, stops: [ x, z ] with their names. lines: see LINES in timetable.js
	constructor( city, { ways, stops, names }, lines ) {

		Object.assign( this, { city, ways, stops, names, live: false, trams: [], parked: [], boards: [], near: new Grid(), now: 0, until: 0, last: null } );
		for ( const w of ways ) for ( let i = 1; i < w.P.length; i ++ ) { const [ a, b ] = [ w.P[ i - 1 ], w.P[ i ] ]; this.near.add( { a, b }, city.grown( a, b, 3 ) ); }
		this.net();
		this.routes = lines.map( ( l ) => this.route( l ) );
		this.meet();
		// reach: s each of them takes to its stops, if nothing is in the way
		for ( const r of this.routes ) { const t = this.tram( r, [] ); r.reach = []; for ( let s = 0; r.reach.length < r.stops.length && s < 600; s += 0.1 ) { this.drive( t, 0.1, [] ); if ( t.stop > r.reach.length ) r.reach.push( s ); } this.held.clear(); }

	}

	// Is there a track so close to this place?
	at( x, z, r ) { return this.near.at( x, z ).some( ( o ) => away( x, z, o.a, o.b ) < r ); }

	net() {

		this.nodes = new Map(); this.links = new Map(); this.slow = new Set();
		const link = ( a, b ) => { const k = key( a ); this.nodes.set( k, a ); this.nodes.set( key( b ), b ); if ( ! this.links.has( k ) ) this.links.set( k, [] ); this.links.get( k ).push( b ); };
		for ( const { yard, one, P } of this.ways ) for ( let i = 1; i < P.length; i ++ ) if ( dist( P[ i ], P[ i - 1 ] ) > 0.05 ) { link( P[ i - 1 ], P[ i ] ); if ( ! one ) link( P[ i ], P[ i - 1 ] ); if ( yard ) this.slow.add( key( P[ i - 1 ] ) + '|' + key( P[ i ] ) ).add( key( P[ i ] ) + '|' + key( P[ i - 1 ] ) ); }

	}

	// Shortest way along the tracks. Trams cannot turn on the spot
	way( from, till ) {

		const close = ( p, first ) => [ ...this.nodes.values() ].filter( ( n ) => ! first || this.links.has( key( n ) ) ).reduce( ( a, b ) => dist( b, p ) < dist( a, p ) ? b : a );
		const start = close( from, true ), end = key( close( till ) ), D = new Map( [ [ key( start ), 0 ] ] ), before = new Map(), open = [ start ];
		while ( open.length ) {

			const p = open.sort( ( a, b ) => D.get( key( b ) ) - D.get( key( a ) ) ).pop(), k = key( p ), o = before.get( k );
			if ( k === end ) break;
			for ( const q of this.links.get( k ) || [] ) {

				if ( o && ( ( p[ 0 ] - o[ 0 ] ) * ( q[ 0 ] - p[ 0 ] ) + ( p[ 1 ] - o[ 1 ] ) * ( q[ 1 ] - p[ 1 ] ) ) < 0.7 * dist( o, p ) * dist( p, q ) ) continue;
				const d = D.get( k ) + dist( p, q ), n = key( q );
				if ( d < ( D.get( n ) ?? Infinity ) ) { D.set( n, d ); before.set( n, p ); if ( ! open.includes( q ) ) open.push( q ); }

			}

		}

		const P = [ this.nodes.get( end ) ];
		while ( before.has( key( P[ 0 ] ) ) ) P.unshift( before.get( key( P[ 0 ] ) ) );
		return key( P[ 0 ] ) === key( start ) ? P : null;

	}

	// P with the metres S at every point, s0 and s1 where it enters and leaves the world, V the pace allowed there
	route( line ) {

		const P = this.way( line.from, line.till );
		if ( ! P ) throw new Error( `No tracks for the tram to ${ line.to }` );
		const { city } = this, S = [ 0 ], [ x0, x1, z0, z1 ] = city.area.map( ( v, i ) => v + ( i % 2 ? 1 : - 1 ) * ( city.rest - 2 ) ), inside = ( [ x, z ] ) => x > x0 && x < x1 && z > z0 && z < z1;
		for ( let i = 1; i < P.length; i ++ ) S.push( S[ i - 1 ] + dist( P[ i - 1 ], P[ i ] ) );
		const r = { ...line, P, S, V: [], gates: [], edges: new Map(), long: S.at( - 1 ) };
		r.s0 = 0; while ( r.s0 < r.long && ! inside( this.on( r, r.s0 ) ) ) r.s0 ++;
		r.s1 = r.long; while ( r.s1 > r.s0 && ! inside( this.on( r, r.s1 ) ) ) r.s1 --;
		for ( let i = 1; i < P.length; i ++ ) r.edges.set( key( P[ i - 1 ] ) + '|' + key( P[ i ] ), S[ i - 1 ] );
		// Bend over 12 m, single points of the map are too coarse
		for ( let s = 0; s <= r.long; s += 2 ) {

			const [ a, b, c ] = [ - 6, 0, 6 ].map( ( d ) => this.on( r, s + d ) ), t = Math.atan2( c[ 0 ] - b[ 0 ], c[ 1 ] - b[ 1 ] ) - Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), bend = Math.abs( Math.atan2( Math.sin( t ), Math.cos( t ) ) ) / 6;
			r.V.push( Math.max( 3, Math.min( this.slow.has( this.edge( r, s ).k ) ? TRAMS.yard : TRAMS.pace, Math.sqrt( TRAMS.lean / Math.max( bend, 1e-3 ) ) ) ) );

		}

		// The middle of the tram comes to rest at the stop
		const halts = this.stops.flatMap( ( q, i ) => { let at = 0, d = Infinity; for ( let s = r.s0; s < r.s1; s ++ ) { const e = dist( this.on( r, s ), q ); if ( e < d ) { d = e; at = s; } } return d < 4 && line.at[ this.names[ i ] ] !== undefined ? [ { s: at + LONG / 2, i, min: line.at[ this.names[ i ] ] } ] : []; } ).sort( ( a, b ) => a.s - b.s );
		if ( halts.length !== Object.keys( line.at ).length ) throw new Error( `Tram ${ line.line } to ${ line.to } does not get to all of its stops` );
		return Object.assign( r, { halts, stops: halts.map( ( h ) => h.s ), plan: [], next: 0 } );

	}

	// Place on a route, straight on beyond its ends
	on( r, s ) {

		const { P, S } = r;
		let i = 1, k = S.length - 1;
		while ( i < k ) { const m = i + k >> 1; if ( S[ m ] < s ) i = m + 1; else k = m; }
		const a = P[ i - 1 ], b = P[ i ], u = ( s - S[ i - 1 ] ) / ( S[ i ] - S[ i - 1 ] );
		return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u ];

	}

	// Where routes run into each other or cross: whoever comes first goes first, the others wait at hold until its tail is past free
	meet() {

		const spots = new Map();
		for ( const r of this.routes ) r.P.forEach( ( p, i ) => { const k = key( p ); if ( ! spots.has( k ) ) spots.set( k, [] ); spots.get( k ).push( { r, i, from: i ? key( r.P[ i - 1 ] ) : '', to: i < r.P.length - 1 ? key( r.P[ i + 1 ] ) : '' } ); } );
		for ( const [ k, L ] of spots ) for ( const a of L ) {

			const others = L.filter( ( b ) => a.from && b.from && b.from !== a.from );
			if ( ! others.length ) continue;
			const s = a.r.S[ a.i ], far = ( at ) => others.every( ( b ) => { const p = this.on( a.r, at ), t = b.r.S[ b.i ]; for ( let d = - 45; d <= 45; d += 1.5 ) if ( dist( p, this.on( b.r, t + d ) ) < TRAMS.clear ) return false; return true; } );
			let hold = s - 3, free = s + 2;
			while ( hold > s - 45 && ! far( hold ) ) hold --;
			if ( others.some( ( b ) => b.to !== a.to ) ) while ( free < s + 45 && ! far( free ) ) free ++;
			a.r.gates.push( { k, from: a.from, hold: hold - 1.5, free } );

		}

		for ( const r of this.routes ) r.gates.sort( ( a, b ) => a.hold - b.hold );
		this.held = new Map();

	}

	// Everything where it is by the timetable at the moment. now: another moment, in ms like Date.now(), from which the
	// clock then goes on with every step instead of by itself (for tests)
	reset( now ) {

		this.live = true; this.delay = 0; this.last = now === undefined ? Date.now() : null;
		if ( ! this.parked.length ) this.park();
		this.settle( now ?? this.last );

	}

	// Lets the last minutes pass without anybody watching. cars: where nobody may appear out of nowhere
	settle( now, cars = [] ) {

		const { lapse } = TRAMS, dt = 0.1;
		this.trams = []; this.held.clear(); this.count = 0;
		this.now = now - 300e3 * lapse; this.schedule();
		while ( this.now < now ) {

			// Nobody on the way: straight on to the next one
			if ( ! this.trams.length ) this.now = Math.min( now, Math.max( this.now, ...[ Math.min( ...this.routes.map( ( r ) => r.plan[ r.next ]?.at ?? Infinity ) ) ].filter( isFinite ) ) );
			this.now += dt * 1000 * lapse; this.run( dt, [] );

		}

		this.now = now;
		for ( const t of this.trams ) if ( cars.some( ( c ) => t.parts.some( ( b ) => Math.hypot( b.x - c.x, b.z - c.z ) < b.l / 2 + 4 ) ) ) this.drop( t );

	}

	// plan: { at: when it enters the map, due: when it leaves each of its stops, later than listed if it cannot get there
	// in time because the timetable runs faster }, next: the first one that is still to come
	schedule() {

		const { lapse, rest, early } = TRAMS;
		this.until = midnight( this.now );
		for ( const r of this.routes ) {

			r.plan = departures( r, this.now ).map( ( t ) => { const first = t + r.halts[ 0 ].min * 60e3, due = r.halts.map( ( h, i ) => Math.max( t + h.min * 60e3, first + ( r.reach[ i ] - r.reach[ 0 ] ) * 1000 * lapse ) ); return { at: first - ( r.reach[ 0 ] + rest + early ) * 1000 * lapse, due }; } );
			r.next = r.plan.findIndex( ( p ) => p.at > this.now ); if ( r.next < 0 ) r.next = r.plan.length;

		}

	}

	tram( r, due ) {

		const t = { route: r, due, s: r.s0 - 1, v: 5, rest: 0, stop: 0, parts: this.bodies(), kind: this.count ++ % 3 === 2 ? 1 : 0, to: r.to, line: r.line, bell: 0, rung: false, kept: 0, gates: new Set() };
		this.pose( t );
		return t;

	}

	// Trams for the night on the dead ends of the depot
	park() {

		const ends = [ ...this.nodes ].filter( ( [ k ] ) => new Set( ( this.links.get( k ) || [] ).map( key ) ).size === 1 && this.ways.every( ( w ) => ! w.one || ! w.P.some( ( p ) => key( p ) === k ) ) );
		const [ x0, x1, z0, z1 ] = this.city.area;
		for ( const [ k, p ] of ends ) {

			// Back along the straightest track
			const P = [ p, this.links.get( k )[ 0 ] ];
			let long = dist( ...P );
			while ( long < LONG + 3 ) {

				const [ a, b ] = P.slice( - 2 ), next = ( this.links.get( key( b ) ) || [] ).map( ( c ) => [ c, ( ( b[ 0 ] - a[ 0 ] ) * ( c[ 0 ] - b[ 0 ] ) + ( b[ 1 ] - a[ 1 ] ) * ( c[ 1 ] - b[ 1 ] ) ) / dist( a, b ) / dist( b, c ) ] ).sort( ( u, v ) => v[ 1 ] - u[ 1 ] )[ 0 ];
				if ( ! next || next[ 1 ] < 0.9 ) break;
				P.push( next[ 0 ] ); long += dist( b, next[ 0 ] );

			}

			if ( long < LONG + 2 ) continue;
			P.reverse();
			const S = [ 0 ]; for ( let i = 1; i < P.length; i ++ ) S.push( S[ i - 1 ] + dist( P[ i - 1 ], P[ i ] ) );
			const t = { route: { P, S }, s: long - 1, v: 0, parts: this.bodies(), kind: this.parked.length % 2, to: '' };
			this.pose( t );
			const spots = t.parts.flatMap( ( b ) => [ - 0.5, 0, 0.5 ].map( ( u ) => [ b.x + Math.sin( b.yaw ) * b.l * u, b.z + Math.cos( b.yaw ) * b.l * u ] ) );
			if ( ! spots.every( ( [ x, z ] ) => x > x0 && x < x1 && z > z0 && z < z1 && ! this.city.house( x, z ) && ! this.city.sinks( x, z ) && ! this.city.yard( x, z, 2 ) ) ) continue;
			if ( this.routes.some( ( r ) => spots.some( ( q ) => { for ( let s = r.s0; s < r.s1; s += 2 ) if ( dist( this.on( r, s ), q ) < TRAMS.clear + 0.5 ) return true; return false; } ) ) ) continue;
			if ( this.parked.some( ( o ) => o.parts.some( ( b ) => spots.some( ( q ) => [ - 0.5, - 0.25, 0, 0.25, 0.5 ].some( ( u ) => Math.hypot( b.x + Math.sin( b.yaw ) * b.l * u - q[ 0 ], b.z + Math.cos( b.yaw ) * b.l * u - q[ 1 ] ) < TRAMS.clear ) ) ) ) ) continue;
			this.parked.push( t );

		}

	}

	bodies() { return TRAMS.parts.map( ( l ) => ( { l, w: TRAMS.wide, x: 0, z: 0, yaw: 0, out: false } ) ); }

	// Every section hangs between two points of the track
	pose( t ) {

		const { city } = this, [ x0, x1, z0, z1 ] = city.area, m = city.rest + 1;
		let s = t.s;
		for ( const b of t.parts ) {

			const p = this.on( t.route, s - 1 ), q = this.on( t.route, s - b.l + 1 );
			b.x = ( p[ 0 ] + q[ 0 ] ) / 2; b.z = ( p[ 1 ] + q[ 1 ] ) / 2; b.yaw = Math.atan2( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] );
			b.out = b.x < x0 - m || b.x > x1 + m || b.z < z0 - m || b.z > z1 + m;   // beyond the edge of the world
			s -= b.l + TRAMS.gap;

		}

	}

	step( dt, cars ) {

		if ( ! this.live ) return;
		if ( this.last === null ) this.now += dt * 1000 * TRAMS.lapse;
		else {

			// Always the real time, also after a pause
			const real = Date.now(), gone = real - this.last;
			this.last = real; this.now += gone * TRAMS.lapse;
			if ( Math.abs( gone ) > TRAMS.gone * 1000 ) return this.settle( this.now, cars );

		}

		this.run( dt, cars );

	}

	run( dt, cars ) {

		if ( this.now >= this.until ) this.schedule();
		for ( const r of this.routes ) {

			if ( ! ( r.plan[ r.next ]?.at <= this.now ) ) continue;
			while ( r.plan[ r.next + 1 ]?.at <= this.now ) r.next ++;   // the one before was held up for so long that it is cancelled
			const p = this.on( r, r.s0 );
			if ( this.trams.some( ( t ) => t.parts.some( ( b ) => Math.hypot( b.x - p[ 0 ], b.z - p[ 1 ] ) < b.l / 2 + 14 ) ) ) continue;
			this.trams.push( this.tram( r, r.plan[ r.next ++ ].due ) );

		}

		for ( const t of this.trams ) this.drive( t, dt, cars );
		for ( const t of this.trams ) if ( t.s - LONG >= t.route.s1 + 2 ) this.drop( t );

	}

	drop( t ) { for ( const g of t.gates ) this.leave( t, g ); this.trams = this.trams.filter( ( o ) => o !== t ); }

	// What comes next at stop i, the first one first: { line, to, due, wait (ms, 0 if it is there or late) }
	coming( i ) {

		const out = [], add = ( r, due, k ) => out.push( { line: r.line, to: r.to, due: due[ k ], wait: Math.max( 0, due[ k ] - this.now ) } );
		for ( const r of this.routes ) {

			const k = r.halts.findIndex( ( h ) => h.i === i );
			if ( k < 0 ) continue;
			for ( const t of this.trams ) if ( t.route === r && ( t.stop <= k || t.stop === k + 1 && t.rest > 0 ) ) add( r, t.due, k );
			for ( const p of r.plan.slice( r.next, r.next + TRAMS.shown ) ) add( r, p.due, k );

		}

		return out.sort( ( a, b ) => a.due - b.due ).slice( 0, TRAMS.shown );

	}

	// Where the boards stand, wide as they are clear of every tram, one per stop, next to the tram, on the right if there is room: { i, x, z, yaw (along the track) }
	signs() {

		const { city } = this;
		for ( const [ i, q ] of this.stops.entries() ) {

			const r = this.routes.find( ( r ) => r.halts.some( ( h ) => h.i === i ) ), s = r.halts.find( ( h ) => h.i === i ).s - LONG / 2, [ a, b ] = this.on( r, s - 2 ), [ c, d ] = this.on( r, s + 2 ), l = Math.hypot( c - a, d - b ), ux = ( c - a ) / l, uz = ( d - b ) / l;
			let best = null;
			for ( let t = 3.8; t < 16 && ! best; t += 0.4 ) for ( const e of [ - 1, 1 ] ) for ( const u of [ 0, 4, - 4, 8, - 8, 12, - 12 ] ) { const x = q[ 0 ] + ux * u + uz * t * e, z = q[ 1 ] + uz * u - ux * t * e; if ( ! best && ! city.railed( x, z, 3.7 ) && city.lamps.fits( x, z, 2.5 ) ) best = { i, x, z, yaw: Math.atan2( ux, uz ) }; }
			if ( best ) this.boards.push( best );

		}

	}

	leave( t, g ) { t.gates.delete( g ); const h = this.held.get( g.k ); h?.by.delete( t ); if ( h && ! h.by.size ) this.held.delete( g.k ); }

	drive( t, dt, cars ) {

		const { route: r } = t, T = TRAMS, need = t.v * t.v / 2 / T.brake;
		let v = r.V[ Math.max( 0, Math.min( r.V.length - 1, Math.round( t.s / 2 ) ) ) ], hard = false;
		const by = ( d, to = 0 ) => { v = Math.min( v, d <= 0 ? to : Math.sqrt( to * to + 2 * T.brake * 0.8 * d ) ); };   // so slow that it can still brake to that pace in d metres
		// Bends: the whole tram has to be round
		for ( let d = - LONG; d < need + 6; d += 2 ) { const i = Math.round( ( t.s + d ) / 2 ); if ( i >= 0 && i < r.V.length ) by( d, r.V[ i ] ); }
		if ( t.rest > 0 ) { t.rest -= dt; v = 0; }
		else if ( t.stop < r.stops.length ) { const d = r.stops[ t.stop ] - t.s; if ( d < 0.4 ) { t.rest = Math.max( T.rest, Math.min( 90, ( t.due[ t.stop ] - this.now ) / 1000 / T.lapse || 0 ) ); t.stop ++; v = 0; } else by( d - 0.2, 0.25 ); }
		for ( const g of r.gates ) {

			if ( t.gates.has( g ) ) { if ( t.s - LONG > g.free ) this.leave( t, g ); continue; }
			const d = g.hold - t.s;
			if ( d > need + 10 || t.s - LONG > g.free || d < - 8 ) continue;
			const h = this.held.get( g.k );
			if ( ! h ) { this.held.set( g.k, { from: g.from, by: new Set( [ t ] ) } ); t.gates.add( g ); } else if ( h.from === g.from ) { h.by.add( t ); t.gates.add( g ); } else by( d );

		}

		// The tram in front, as far as it is on the same track
		for ( const o of this.trams ) if ( o !== t ) for ( let u = 0; u <= LONG; u += 4.5 ) {

			const i = this.edge( o.route, o.s - u ), at = r.edges.get( i.k );
			if ( at === undefined ) continue;
			const d = at + i.d - t.s;
			if ( d > - 1 && d < need + 30 ) by( d - T.keep );

		}

		// Cars on the track
		t.rung = false; t.bell -= dt;
		let way = Infinity, player = false;   // player: the first car is in the way, whoever else is
		const free = v, { kept } = t;
		t.kept = 0;
		for ( const c of cars ) {

			if ( c.y > T.high || Math.hypot( c.x - t.parts[ 0 ].x, c.z - t.parts[ 0 ].z ) > T.look + 10 ) continue;
			for ( let d = 0; d < T.look && d < way; d += 1.5 ) { const p = this.on( r, t.s + d ); if ( Math.hypot( p[ 0 ] - c.x, p[ 1 ] - c.z ) < T.side ) { way = d; if ( c === cars[ 0 ] ) player = true; } }

		}

		if ( way < need + 14 ) {

			if ( t.bell <= 0 && ( t.v > 1 || t.bell < - 4 ) ) { t.rung = true; t.bell = T.bell; }
			const to = way < 4 ? 0 : Math.sqrt( 2 * T.brake * ( way - 4 ) );
			if ( to < v ) { v = to; hard = true; }
			// At a standstill only because of the player: it could go, no stop, no other tram. In one go, from 0 again once it rolls
			if ( player && t.v < 0.01 && free > 1 ) { t.kept = kept + dt; this.delay = Math.max( this.delay, t.kept ); }

		}

		t.v += Math.max( - ( hard ? T.panic : T.brake * 1.3 ) * dt, Math.min( T.gas * dt, v - t.v ) );
		t.v = Math.max( 0, t.v ); t.s += t.v * dt;
		this.pose( t );

	}

	// Piece of track at s: its name in edges, and how far along
	edge( { P, S }, s ) {

		let i = 1, k = S.length - 1;
		while ( i < k ) { const m = i + k >> 1; if ( S[ m ] < s ) i = m + 1; else k = m; }
		return { k: key( P[ i - 1 ] ) + '|' + key( P[ i ] ), d: s - S[ i - 1 ] };

	}

	// Sections close to a place
	around( x, z, r ) {

		const out = [];
		if ( this.live ) for ( const L of [ this.trams, this.parked ] ) for ( const t of L ) for ( const b of t.parts ) if ( ! b.out && Math.abs( b.x - x ) < r && Math.abs( b.z - z ) < r ) out.push( b );
		return out;

	}

}
