// The direction of a replay: finds the best moments on a tape (tape.js), cuts them together, chooses a camera for
// every shot and slows down where it is worth it. Without graphics, shown by rerun.js, checked by tests/replay.mjs.
import { nth } from './race.js';
import { rise } from './decks.js';
import { bulky, STADIUM } from './speedway.js';
import { STEP } from './car.js';
import { TAPE } from './tape.js';
import { VEHICLES } from './cars.js';
import { offset, SQUEEZE } from './track.js';

export const DIRECTOR = {
	air: 0.6, drift: 1.8,          // s from which a jump and a drift are worth watching
	skid: 0.38, gap: 0.4,          // rad of a drift, s for which it may break off
	pass: [ 9, 1.5 ],              // overtaking: m between the two, s it has to last
	best: 8, least: 2, again: 0.75,   // highlights at most, worth at least, share left of the worth for every further one of a kind
	shot: [ 2.2, 6 ],              // s, shortest and longest shot
	slow: 0.35, rest: 9,           // speed of slow motion, s of peace in between
	side: [ 2.4, 1.2, 2.6 ],       // camera beside the road: height, m from the edge, and if that is no good
	low: [ 0.55, - 0.3, 0.7 ],     // the same close to the ground, inside the rail
	near: 1.7,                     // m from any car, or it would drive through the camera
	lens: [ 13, 62 ], fill: 7.5,   // degrees, m that have to fit into the picture
};

export const CAMERAS = [ 'director', 'chase', 'wheel', 'front', 'side', 'sky' ];
export const CAMERA_NAMES = { director: 'Director', chase: 'Chase', wheel: 'Rear wheel', front: 'Ahead', side: 'Trackside', sky: 'From above' };
const ROTATION = [ 'side', 'wheel', 'low', 'front', 'side', 'sky', 'low', 'chase' ];
// What suits what, the first one that has a clear view gets it
const TASTE = { jump: [ 'low', 'side', 'front' ], drift: [ 'low', 'side', 'sky' ], ram: [ 'front', 'side', 'sky' ], hit: [ 'side', 'sky', 'front' ], fall: [ 'side', 'sky' ], pass: [ 'side', 'front', 'sky' ], trap: [ 'side', 'front' ], finish: [ 'side', 'low' ] };
const FIXED = { side: DIRECTOR.side, low: DIRECTOR.low };
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const secs = ( s ) => Math.round( s / STEP );

export class Director {

	constructor( tape ) {

		Object.assign( this, { tape, track: tape.track, grid: new Map() } );
		// Which pieces of road are where, to tell whether one is in the way
		for ( const p of this.track.samples ) { const key = `${ Math.floor( p.x / 12 ) },${ Math.floor( p.z / 12 ) }`; if ( ! this.grid.has( key ) ) this.grid.set( key, [] ); this.grid.get( key ).push( p ); }
		// What stands beside the road and is big: [ x, y, z, radius ], the giant jawbreakers (world.js) and the blocks of chicanes
		const { track } = this;
		this.balls = track.blocks.map( ( b ) => [ b.x, b.y + 0.5, b.z, 1 ] );
		if ( track.bowl ) this.balls.push( ...bulky( track ) );
		for ( const w of track.def.widths || [] ) if ( w.width === SQUEEZE ) for ( const end of [ - 1, 1 ] ) for ( const side of [ - 1, 1 ] ) {

			const s = track.onLeg( w ) + end * ( w.length / 2 - w.ease ), p = track.at( s ), [ x, z ] = offset( p, side * ( track.halfAt( s ) + 3 ) );
			this.balls.push( [ x, p.y + 1.3, z, 2.5 ] );

		}

		this.moments = this.find();

	}

	at( k, i ) { const t = this.tape; return { x: t.get( k, i, 'x' ), y: t.get( k, i, 'y' ), z: t.get( k, i, 'z' ) }; }

	// ---------- What happened ----------
	// All of it in order: { kind, k: the step it comes to, from, to, who, other, worth, name }
	find() {

		const { tape } = this, { first, n, cast } = tape, out = [], put = ( kind, k, from, to, who, worth, name, other ) => out.push( { kind, k, from: Math.max( first, from ), to: Math.min( n - 1, to ), who, other, worth: worth * ( cast.length > 1 && ! cast[ who ].human && ! cast[ other ]?.human ? 0.6 : 1 ), name } );
		const ends = cast.map( ( _, i ) => tape.notes.find( ( q ) => q.kind === 'finish' && q.who === i )?.k ?? n );

		cast.forEach( ( _, i ) => {

			let up = null, slip = null, last = 0;
			for ( let k = first; k < Math.min( n, ends[ i ] ); k ++ ) {

				const down = tape.is( k, i, 'grounded' ), lost = tape.is( k, i, 'falling' ) || tape.is( k, i, 'sunk' ) || tape.moved( k, i );
				if ( lost ) { up = slip = null; continue; }
				if ( ! down ) up ??= k;
				else if ( up !== null ) { const air = ( k - up ) * STEP; if ( air >= DIRECTOR.air ) put( 'jump', k, up, k, i, 1 + air * 3, `${ air.toFixed( 1 ) } s in the air` ); up = null; }
				const sliding = down && Math.abs( tape.get( k, i, 'skid' ) ) > DIRECTOR.skid && Math.hypot( tape.get( k, i, 'vx' ), tape.get( k, i, 'vz' ) ) > 6;
				if ( sliding ) { slip ??= k; last = k; }
				else if ( slip !== null && ( k - last ) * STEP > DIRECTOR.gap ) { const time = ( last - slip ) * STEP; if ( time >= DIRECTOR.drift ) put( 'drift', Math.round( ( slip + last ) / 2 ), slip, last, i, Math.min( 6, time * 1.1 ), `${ time.toFixed( 1 ) } s drift` ); slip = null; }

			}

		} );

		for ( const q of tape.notes ) {

			const { k, who } = q;
			if ( q.kind === 'fight' ) {

				const how = { ram: 2.5 + Math.min( 3, q.gain / 300 ), rail: 6, off: 6, fall: 8, spin: 6.5, oil: 5, missile: 7 }[ q.how ] || 2;
				put( q.how === 'fall' ? 'fall' : q.how === 'missile' || q.how === 'oil' ? 'hit' : 'ram', k, k, k, q.how === 'missile' || q.how === 'oil' ? q.other : who, how, q.name, q.how === 'missile' || q.how === 'oil' ? who : q.other );

			} else if ( q.kind === 'trap' ) put( 'trap', k, k, k, who, Math.min( 3.5, q.kmh / 100 ), `Flashed at ${ q.kmh } km/h` );
			else if ( q.kind === 'finish' ) put( 'finish', k, k, k, who, 9, cast.length > 1 ? `${ nth( q.place ) } place` : 'Finish' );

		}

		this.overtaking( put, ends );
		return out.sort( ( a, b ) => a.k - b.k );

	}

	overtaking( put, ends ) {

		const { tape } = this, { first, n, cast } = tape, [ near, hold ] = DIRECTOR.pass, wait = secs( hold );
		for ( let a = 0; a < cast.length; a ++ ) for ( let b = a + 1; b < cast.length; b ++ ) {

			let ahead = 0, since = 0, turned = null;
			for ( let k = first; k < Math.min( n, ends[ a ], ends[ b ] ); k += 3 ) {

				const d = tape.get( k, a, 'progress' ) - tape.get( k, b, 'progress' ), now = Math.sign( d ) || ahead;
				if ( now !== since ) { since = now; const p = this.at( k, a ), q = this.at( k, b ); turned = ahead && Math.hypot( p.x - q.x, p.z - q.z ) < near && ! tape.is( k, a, 'falling' ) && ! tape.is( k, b, 'falling' ) ? k : null; if ( ! ahead ) ahead = now; continue; }
				if ( turned === null || since === ahead ) { if ( turned === null ) ahead = since; continue; }
				if ( k - turned < wait ) continue;
				put( 'pass', turned, turned, turned, since > 0 ? a : b, 3, 'Overtaking', since > 0 ? b : a );
				ahead = since; turned = null;

			}

		}

	}

	// ---------- Highlights ----------
	// The best moments with some run-up, in the order they happened: [ { from, to, moment } ]
	highlights() {

		const { first, n } = this.tape, clips = [], people = this.tape.cast.some( ( c ) => c.human ), finishes = this.moments.filter( ( m ) => m.kind === 'finish' && ( ! people || this.tape.cast[ m.who ].human ) );
		const seen = { jump: [ 1.6, 1.2 ], drift: [ 0.8, 0.8 ], finish: [ 3.2, 1.6 ], pass: [ 2.2, 1.8 ], trap: [ 2, 1.4 ] };
		const left = [ ...finishes.slice( 0, 1 ), ...this.moments.filter( ( q ) => q.kind !== 'finish' && q.worth >= DIRECTOR.least ) ], many = {};
		// Every further one of a kind counts less, otherwise a ramp would be there once per lap and nothing else
		const now = ( m ) => m.worth * DIRECTOR.again ** ( many[ m.kind ] || 0 );
		while ( left.length && clips.length < DIRECTOR.best ) {

			const m = left.reduce( ( a, b ) => now( b ) > now( a ) ? b : a );
			left.splice( left.indexOf( m ), 1 );
			const [ before, after ] = seen[ m.kind ] || [ 2.2, 2.4 ], long = secs( DIRECTOR.shot[ 1 ] ), to = Math.min( n - 1, m.to + secs( after ) ), from = Math.max( first, m.from - secs( before ), to - long );
			if ( now( m ) < DIRECTOR.least / 2 || to - from < secs( 1 ) || clips.some( ( c ) => from < c.to && to > c.from ) ) continue;
			clips.push( { from, to, moment: m } ); many[ m.kind ] = ( many[ m.kind ] || 0 ) + 1;

		}

		return clips.sort( ( a, b ) => a.from - b.from );

	}

	whole() { return [ { from: this.tape.first, to: this.tape.n - 1, moment: null } ]; }

	// ---------- Cutting ----------
	// Shots without gaps for every clip: { from, to, who, kind, eye, moment, cut: a clip begins }. who: always this car, or null for whoever is
	// worth it. kind: always this camera, or null
	script( clips, who = null, kind = null ) {

		const shots = [], star = Math.max( 0, this.tape.cast.findIndex( ( c ) => c.human ) );
		let turn = 0;
		for ( const c of clips ) {

			let k = c.from;
			while ( k < c.to ) {

				const [ least, most ] = DIRECTOR.shot.map( secs ), m = c.moment || this.next( k, who, least, most );
				const i = who ?? m?.who ?? star;
				let end = c.moment ? c.to : Math.min( c.to, k + most );
				if ( ! c.moment && m ) end = Math.min( c.to, Math.max( k + least, m.to + secs( 0.9 ) ) );
				if ( c.to - end < least ) end = c.to;
				// A car that is put back on the road ends the shot
				for ( let q = k + 1; q <= end; q ++ ) if ( this.tape.moved( q, i ) ) { end = q; break; }
				let shot = null;
				if ( kind ) shot = this.plan( kind, k, end, i, m );
				else if ( m && m.who === i ) { const last = shots.at( - 1 )?.kind, all = TASTE[ m.kind ]; for ( const t of [ ...all.filter( ( q ) => q !== last ), ...all.filter( ( q ) => q === last ) ] ) if ( shot = this.plan( t, k, end, i, m ) ) break; }   // not the same twice, if it can be helped
				for ( let j = 0; ! shot && ! kind && j < ROTATION.length; j ++ ) { const t = ROTATION[ turn ++ % ROTATION.length ]; if ( t !== shots.at( - 1 )?.kind ) shot = this.plan( t, k, end, i, m ); }
				shot ||= ! this.free( 'chase', k, end, i ) && this.plan( 'sky', k, end, i, m ) || { from: k, to: end, kind: 'chase' };
				shots.push( { ...shot, who: i, moment: m && m.who === i ? m : null, cut: k === c.from } );
				k = shot.to;

			}

		}

		return shots;

	}

	// The best thing to come that fits into one shot
	next( k, who, least, most ) {

		const near = this.moments.filter( ( m ) => ( who === null || m.who === who ) && m.k > k + least / 3 && m.to < k + most && m.worth >= DIRECTOR.least );
		return near.sort( ( a, b ) => b.worth - a.worth )[ 0 ] || null;

	}

	// A shot of this kind from step k, or null if one would not see anything
	plan( kind, k, end, i, m ) {

		const { tape } = this, at = ( q ) => this.at( q, i ), lost = ( q ) => tape.is( q, i, 'falling' ) || tape.is( q, i, 'sunk' );
		if ( ! FIXED[ kind ] ) return this.free( kind, k, end, i ) ? { from: k, to: end, kind } : null;

		// Where it passes the camera: where it happens, or about halfway
		const reach = 48;
		let mid = m ? m.k : k, way = 0;
		if ( ! m ) while ( mid < end && way < reach ) { const a = at( mid ), b = at( ++ mid ); way += Math.hypot( b.x - a.x, b.z - a.z ); }
		if ( lost( mid ) ) { while ( mid > k && lost( mid ) ) mid --; }
		let to = mid; way = 0;
		while ( to < end && way < reach ) { const a = at( to ), b = at( ++ to ); way += Math.hypot( b.x - a.x, b.z - a.z ); }
		to = m && ( end - to ) * STEP < 1.5 || tape.is( to, i, 'falling' ) ? end : Math.max( to, Math.min( end, k + secs( DIRECTOR.shot[ 0 ] ) ) );
		if ( end - to < secs( 0.7 ) ) to = end;

		const p = at( mid ), g = this.track.ground( p.x, p.z, tape.get( mid, i, 'index' ), tape.is( mid, i, 'astray' ) ? 2 : 0 ), yaw = g.roadYaw ?? g.yaw ?? tape.get( mid, i, 'yaw' );
		if ( this.track.garage && g.s > this.track.garage.s0 && g.s < this.track.garage.s1 ) return null;   // its rails are high
		const a = Math.max( k, mid - 40 ), b = Math.min( to, mid + 40 ), bend = wrap( Math.atan2( tape.get( b, i, 'vx' ), tape.get( b, i, 'vz' ) ) - Math.atan2( tape.get( a, i, 'vx' ), tape.get( a, i, 'vz' ) ) );
		const out = bend > 0 ? 1 : - 1, [ high, ...aways ] = FIXED[ kind ];   // the outside of a bend sees all of it. Right is positive, a bend to the left has a growing yaw
		const astray = tape.is( mid, i, 'astray' ) || ! g.road && ! g.lake, half = astray ? 3 : g.half, middle = astray ? 0 : g.side, road = astray ? p.y - 0.5 : g.roadY ?? g.y;
		for ( const away of aways ) for ( const side of [ out, - out ] ) {

			if ( away > 0 && this.fenced( g.s, side ) ) continue;
			const d = side * ( half + away ) - middle, x = p.x - Math.cos( yaw ) * d, z = p.z + Math.sin( yaw ) * d, edge = astray ? null : this.track.at( g.s ), foot = edge?.up ? rise( edge, side * ( half + Math.min( 0, away ) ) ) : road, y = Math.max( foot, this.track.terrain( x, z )[ 0 ] ) + high, eye = [ x, y, z ];   // a banked road is much higher at its edge than below the car
			if ( this.sees( eye, k, to, i ) ) return { from: k, to, kind, eye };

		}

		return null;

	}

	// Behind the catch fence of an oval, in front of the grandstand
	fenced( s, side ) { const { bowl, length: L, startS } = this.track; return !! bowl && side !== bowl.in && Math.abs( ( s - startS + L * 1.5 ) % L - L / 2 ) < STADIUM.stand.long + 12; }

	// Does a camera at this place see car i nearly all the time, without being run over?
	sees( eye, from, to, i ) {

		const { tape } = this, [ x, y, z ] = eye;
		if ( this.buried( x, y, z ) ) return false;
		for ( let k = from; k <= to; k += 4 ) for ( let q = 0; q < tape.cast.length; q ++ ) { const p = this.at( k, q ); if ( Math.abs( p.y - y ) < 2 && Math.hypot( p.x - x, p.z - z ) < DIRECTOR.near ) return false; }
		let good = 0;
		const n = 16;
		for ( let j = 0; j <= n; j ++ ) { const p = this.at( Math.round( from + ( to - from ) * j / n ), i ); if ( this.clear( eye, [ p.x, p.y + 0.4, p.z ] ) ) good ++; }
		return good >= n;

	}

	// The cameras that move along only need room around the car: nothing above it, no other car where they are
	free( kind, from, to, i ) {

		if ( kind !== 'sky' ) {

			for ( let k = from; k <= to; k += 6 ) {

				const p = this.at( k, i ), yaw = this.tape.get( k, i, 'yaw' ), f = [ Math.sin( yaw ), Math.cos( yaw ) ];
				const [ along, side ] = { front: [ 7.4, 0 ], wheel: [ - 2, 1.4 ] }[ kind ] || [ - 6.4, 0 ], x = p.x + f[ 0 ] * along + f[ 1 ] * side, z = p.z + f[ 1 ] * along - f[ 0 ] * side;
				for ( let q = 0; q < this.tape.cast.length; q ++ ) if ( q !== i ) { const o = this.at( k, q ); if ( Math.abs( o.y - p.y ) < 2.5 && Math.hypot( o.x - x, o.z - z ) < DIRECTOR.near ) return false; }

			}

			return true;

		}

		for ( let j = 0; j <= 8; j ++ ) { const p = this.at( Math.round( from + ( to - from ) * j / 8 ), i ); if ( ! this.clear( [ p.x, p.y + 15, p.z ], [ p.x, p.y + 1, p.z ] ) ) return false; }
		return true;

	}

	roads( x, z, fn ) { const a = Math.floor( x / 12 ), b = Math.floor( z / 12 ); for ( let i = a - 1; i < a + 2; i ++ ) for ( let j = b - 1; j < b + 2; j ++ ) for ( const p of this.grid.get( `${ i },${ j }` ) || [] ) if ( fn( p ) ) return true; return false; }

	// Height of a road that leans at this place, and of the walls of an oval, or null
	leaning( x, z ) {

		let near = null, best = 1e9;
		this.roads( x, z, ( p ) => { const d = Math.hypot( p.x - x, p.z - z ); if ( d < best ) { best = d; near = p; } } );
		if ( ! near?.up ) return null;
		const side = ( z - near.z ) * Math.sin( near.yaw ) - ( x - near.x ) * Math.cos( near.yaw ), over = Math.abs( side ) - near.h;
		if ( over <= 0 ) return rise( near, side );
		return this.track.bowl && over < 1 ? rise( near, Math.sign( side ) * near.h ) + STADIUM.wall : null;

	}

	// Inside the ground, or in what holds up a road
	buried( x, y, z ) { const top = this.leaning( x, z ); return top !== null && y < top + 0.25 || this.balls.some( ( b ) => Math.hypot( b[ 0 ] - x, b[ 1 ] - y, b[ 2 ] - z ) < b[ 3 ] + 1 ) || y < this.track.terrain( x, z )[ 0 ] + 0.3 || this.roads( x, z, ( p ) => p.y > y + 0.2 && p.y < y + 5 && Math.hypot( p.x - x, p.z - z ) < p.h + 0.8 ); }

	// Nothing in between: neither hills nor ramps, other roads or giant sweets
	clear( a, b ) {

		const far = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ), dir = b.map( ( v, i ) => ( v - a[ i ] ) / ( far || 1 ) );
		for ( const q of this.balls ) { const u = Math.max( 0, Math.min( far, ( q[ 0 ] - a[ 0 ] ) * dir[ 0 ] + ( q[ 1 ] - a[ 1 ] ) * dir[ 1 ] + ( q[ 2 ] - a[ 2 ] ) * dir[ 2 ] ) ); if ( Math.hypot( a[ 0 ] + dir[ 0 ] * u - q[ 0 ], a[ 1 ] + dir[ 1 ] * u - q[ 1 ], a[ 2 ] + dir[ 2 ] * u - q[ 2 ] ) < q[ 3 ] ) return false; }
		const n = Math.max( 2, Math.ceil( far / ( this.track.bowl ? 0.4 : 1.5 ) ) );   // the walls of an oval are thin
		for ( let j = 1; j < n; j ++ ) {

			const u = j / n, x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, y = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u, z = a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * u;
			if ( y < this.track.terrain( x, z )[ 0 ] - 0.15 ) return false;
			const top = this.leaning( x, z );
			if ( top !== null ) { if ( y < top - 0.05 && top - y < 9 ) return false; continue; }
			// A road is solid for a bit below its surface, that is what a ramp looks like. The nearest piece says how high it is
			let near = null, best = 1e9;
			this.roads( x, z, ( p ) => { const d = Math.hypot( p.x - x, p.z - z ); if ( d < p.h && d < best && p.y - y < 3.4 ) { best = d; near = p; } } );
			if ( near && near.y - y > 0.15 ) return false;

		}

		return true;

	}

	// ---------- Slow motion ----------
	// [ { from, to } ] in steps: only for the best, with some peace in between
	slow( clips ) {

		const out = [], inside = ( k ) => clips.some( ( c ) => k >= c.from && k <= c.to ), few = clips.some( ( c ) => c.moment );
		const worthy = this.moments.filter( ( m ) => inside( m.k ) && ( few ? clips.some( ( c ) => c.moment === m ) : m.worth >= 4 ) && m.kind !== 'trap' && m.kind !== 'pass' && m.kind !== 'finish' ).sort( ( a, b ) => b.worth - a.worth );
		for ( const m of worthy ) {

			const s = { jump: [ Math.max( m.from, m.k - secs( 0.8 ) ), m.k + secs( 0.12 ) ], drift: [ m.k - secs( 0.45 ), m.k + secs( 0.45 ) ] }[ m.kind ] || [ m.k - secs( 0.15 ), m.k + secs( 0.7 ) ];
			if ( out.some( ( q ) => Math.abs( q.from - s[ 0 ] ) * STEP < ( few ? 3 : DIRECTOR.rest ) ) ) continue;
			out.push( { from: s[ 0 ], to: s[ 1 ] } );

		}

		return out.sort( ( a, b ) => a.from - b.from );

	}

}

// Speed of the film at step t, eased in and out
export function pace( slow, t ) {

	let v = 1;
	for ( const { from, to } of slow ) { const u = Math.min( 1, Math.max( 0, Math.min( t - from + 8, to + 8 - t ) / 8 ) ); v = Math.min( v, 1 - ( 1 - DIRECTOR.slow ) * u * u * ( 3 - 2 * u ) ); }
	return v;

}

// s it takes to show these clips
export function duration( clips, slow ) { let s = 0; for ( const c of clips ) for ( let k = c.from; k < c.to; k ++ ) s += STEP / pace( slow, k ); return s; }

// ---------- The camera itself ----------
// Where it is and where it looks, from the pose of the car (see pose in view.js) at step t. Keeps what has to move gently
export class Operator {

	constructor( tape ) { Object.assign( this, { tape, shot: null, eye: [ 0, 0, 0 ], look: [ 0, 0, 0 ], fov: 50, yaw: 0, rise: 0 } ); }

	// car: an Actor, at: { x, y, z, yaw }, y on the ground. other: a second car worth having in the picture
	film( shot, car, at, t, dt, other = null ) {

		const fresh = shot !== this.shot, { eye, look } = this, ease = ( k ) => fresh ? 1 : 1 - Math.exp( - k * dt );
		this.shot = shot;
		const { hull } = VEHICLES[ car.vehicle ], tail = VEHICLES[ car.vehicle ].trailer?.tail || 0, lost = car.falling || car.sunk, w = car.where;
		const speed = Math.hypot( car.vx, car.vz ), travel = speed > 2 && ( car.vx * Math.sin( at.yaw ) + car.vz * Math.cos( at.yaw ) > 0 ) ? at.yaw + wrap( Math.atan2( car.vx, car.vz ) - at.yaw ) * 0.6 : at.yaw;
		this.yaw += wrap( travel - this.yaw ) * ease( 4 );
		const climb = car.grounded ? ( w.slope || 0 ) * Math.cos( at.yaw - w.yaw ) : Math.max( - 0.6, Math.min( 0.6, 0.5 * car.vy / Math.max( 6, speed ) ) );
		this.rise += ( climb - this.rise ) * ease( 6 );
		const f = [ Math.sin( at.yaw ), Math.cos( at.yaw ) ], g = [ Math.sin( this.yaw ), Math.cos( this.yaw ) ], floor = ( x, z ) => car.track.terrain( x, z )[ 0 ];
		let goal = [ at.x, at.y + 0.7, at.z ], fov = 50;

		if ( shot.eye ) {

			[ eye[ 0 ], eye[ 1 ], eye[ 2 ] ] = shot.eye;
			const far = Math.hypot( at.x - eye[ 0 ], at.y - eye[ 1 ], at.z - eye[ 2 ] );
			fov = Math.min( DIRECTOR.lens[ 1 ], Math.max( DIRECTOR.lens[ 0 ], 2 * Math.atan( ( DIRECTOR.fill + tail ) / 2 / far ) * 180 / Math.PI ) );

		} else if ( ! lost || fresh ) {

			const put = ( x, y, z ) => { eye[ 0 ] = x; eye[ 1 ] = y; eye[ 2 ] = z; };
			if ( shot.kind === 'wheel' ) {

				// Beside the rear wheel, looking along the car
				const back = hull.reach + 0.9, side = hull.radius + 0.55;
				put( at.x - f[ 0 ] * back + f[ 1 ] * side, at.y + 0.62 - this.rise * back, at.z - f[ 1 ] * back - f[ 0 ] * side );
				goal = [ at.x + f[ 0 ] * 7 + f[ 1 ] * 0.1, at.y + 0.55 + this.rise * 7, at.z + f[ 1 ] * 7 - f[ 0 ] * 0.1 ];
				fov = 64;

			} else if ( shot.kind === 'front' ) {

				const [ x, y, z ] = this.ahead( car.i, t, 6.2 + hull.reach, at, g );
				put( eye[ 0 ] + ( x - eye[ 0 ] ) * ease( 9 ), eye[ 1 ] + ( y + 1.25 - eye[ 1 ] ) * ease( 7 ), eye[ 2 ] + ( z - eye[ 2 ] ) * ease( 9 ) );
				goal = [ at.x - f[ 0 ] * tail / 2, at.y + 0.75, at.z - f[ 1 ] * tail / 2 ]; fov = 52;

			} else if ( shot.kind === 'sky' ) {

				put( at.x - g[ 0 ] * 9, at.y + 14 + tail, at.z - g[ 1 ] * 9 );
				goal = [ at.x + g[ 0 ] * 3, at.y, at.z + g[ 1 ] * 3 ]; fov = 46;

			} else {

				const back = 6.4 + tail * 0.8;
				put( at.x - g[ 0 ] * back, at.y + 2.7 + tail * 0.5 - this.rise * back * 0.8, at.z - g[ 1 ] * back );
				goal = [ at.x + g[ 0 ] * 4, at.y + 0.9 + this.rise * 4, at.z + g[ 1 ] * 4 ]; fov = 60;

			}

			eye[ 1 ] = Math.max( eye[ 1 ], floor( eye[ 0 ], eye[ 2 ] ) + 0.35 );

		} else { goal = [ at.x, at.y + 0.5, at.z ]; fov = this.fov; }   // it goes down, the camera stays where it is

		// Both of them, as long as they are close to each other
		const d = other ? Math.hypot( other.x - at.x, other.y - at.y, other.z - at.z ) : 99;
		if ( d < 11 && shot.kind !== 'wheel' && shot.kind !== 'chase' ) { const k = 0.5 * Math.min( 1, ( 11 - d ) / 4 ); goal = [ goal[ 0 ] + ( other.x - at.x ) * k, goal[ 1 ] + ( other.y - at.y ) * k, goal[ 2 ] + ( other.z - at.z ) * k ]; if ( shot.eye ) fov = Math.min( DIRECTOR.lens[ 1 ], fov * ( 1 + d * k * 0.12 ) ); }
		const rigid = shot.kind === 'wheel' || shot.eye && ! other;
		for ( let i = 0; i < 3; i ++ ) look[ i ] += ( goal[ i ] - look[ i ] ) * ( rigid ? 1 : ease( 12 ) );
		this.fov += ( fov - this.fov ) * ease( shot.eye ? 5 : 3 );
		return this;

	}

	// The place on its own way that car i reaches after d more metres, straight on where the tape ends
	ahead( i, t, d, at, dir ) {

		const { tape } = this;
		let k = Math.min( tape.n - 1, Math.floor( t ) + 1 ), x = at.x, y = at.y, z = at.z, left = d;
		for ( const end = Math.min( tape.n - 1, k + TAPE.reel ); k < end && ! tape.moved( k, i ) && ! tape.is( k, i, 'falling' ); k ++ ) {

			const q = [ tape.get( k, i, 'x' ), tape.get( k, i, 'y' ) - 0.5, tape.get( k, i, 'z' ) ], way = Math.hypot( q[ 0 ] - x, q[ 2 ] - z );
			if ( way >= left ) { const u = left / way; return [ x + ( q[ 0 ] - x ) * u, y + ( q[ 1 ] - y ) * u, z + ( q[ 2 ] - z ) * u ]; }
			left -= way; [ x, y, z ] = q;

		}

		return [ x + dir[ 0 ] * left, y, z + dir[ 1 ] * left ];

	}

}
