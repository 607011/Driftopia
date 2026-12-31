// What a replay is made from: every step of the physics of every car, and what happened when. Nothing is driven
// again for it, that would not end the same way twice. An Actor is a car read back from the tape: whatever draws or
// sounds a Car takes it as one. Without graphics, shown by rerun.js, cut by director.js.
import { Car, STEP } from './car.js';

export const TAPE = {
	most: 900,      // s that are kept at most, after that the beginning goes
	reel: 600,      // steps per piece
	jump: 3,        // m in one step: the car was put somewhere else
};

const FIELDS = [ 'x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'yawRate', 'throttle', 'steer', 'skid', 'spool', 'landed', 'splash', 'wade', 'index', 'gas', 'progress', 'flags', 'h', 'p', 'l', 'rpm', 'gear', 'slide' ];
const N = FIELDS.length, AT = Object.fromEntries( FIELDS.map( ( f, i ) => [ f, i ] ) );
const FLAGS = [ 'grounded', 'boost', 'braking', 'falling', 'sunk', 'astray', 'dash', 'orgone', 'siren', 'four', 'back' ];   // four: realistic physics, back: put on the road again
const BIT = Object.fromEntries( FLAGS.map( ( f, i ) => [ f, 1 << i ] ) );

export class Tape {

	// cast: [ { car, vehicle, human, name } ], loot and arms: those of the race
	constructor( track, cast, loot = null, arms = null ) {

		Object.assign( this, { track, cast, loot, arms, first: 0, n: 0, reels: [], notes: [], took: [], slicks: [], missiles: new Map(), struck: new Map(), ids: new Map() } );
		this.gone = loot ? loot.items.map( ( q ) => q.gone ) : [];
		this.was = [ ...this.gone ]; this.sign = '';

	}

	get seconds() { return ( this.n - this.first ) * STEP; }

	// Something worth showing happened in this step. who, other: numbers in the cast
	note( kind, who, d = {} ) { this.notes.push( { k: this.n, kind, who, ...d } ); }

	// After every step of the physics. pedals and progress: one each per car
	step( pedals = [], progress = [] ) {

		const { cast, n } = this, room = n % TAPE.reel;
		if ( ! room ) {

			this.reels.push( new Float32Array( TAPE.reel * N * cast.length ) );
			if ( this.reels.length * TAPE.reel * STEP > TAPE.most + TAPE.reel * STEP ) { this.reels[ this.first / TAPE.reel ] = null; this.first += TAPE.reel; this.forget(); }

		}

		const a = this.reels[ this.reels.length - 1 ];
		cast.forEach( ( { car }, i ) => {

			const o = ( room * cast.length + i ) * N, c = car.chassis;
			for ( const f of [ 'x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'yawRate', 'throttle', 'steer', 'skid', 'spool', 'landed', 'splash', 'wade' ] ) a[ o + AT[ f ] ] = car[ f ] || 0;
			a[ o + AT.index ] = car.where.index ?? - 1; a[ o + AT.gas ] = pedals[ i ]?.z || 0; a[ o + AT.progress ] = progress[ i ] || 0;
			let bits = car.event === 'respawn' ? BIT.back : 0;
			for ( const f of [ 'grounded', 'boost', 'braking', 'falling', 'sunk', 'astray', 'dash', 'orgone', 'siren' ] ) if ( car[ f ] ) bits |= BIT[ f ];
			if ( c ) { bits |= BIT.four; a[ o + AT.h ] = c.h; a[ o + AT.p ] = c.p; a[ o + AT.l ] = c.l; a[ o + AT.rpm ] = c.rpm; a[ o + AT.gear ] = c.gear; a[ o + AT.slide ] = c.slide; }
			a[ o + AT.flags ] = bits;
			if ( car.struck ) this.struck.set( n * 64 + i, car.struck );

		} );

		this.loot?.items.forEach( ( q, i ) => { if ( q.gone > this.was[ i ] ) this.took.push( { k: n, i, gone: q.gone } ); this.was[ i ] = q.gone; } );
		if ( this.arms ) this.weapons( n );
		this.n ++;

	}

	id( o ) { if ( ! this.ids.has( o ) ) this.ids.set( o, this.ids.size ); return this.ids.get( o ); }

	weapons( k ) {

		const { arms: { slicks, missiles, time } } = this, sign = slicks.map( ( o ) => `${ this.id( o ) } ${ o.hits }` ).join();
		if ( sign !== this.sign ) { this.sign = sign; this.slicks.push( { k, list: slicks.map( ( o ) => ( { id: this.id( o ), x: o.x, y: o.y, z: o.z, slope: o.slope, yaw: o.yaw, hits: o.hits, time: k * STEP - ( time - o.time ) } ) ) } ); }
		if ( missiles.length ) this.missiles.set( k, missiles.map( ( m ) => ( { id: this.id( m ), x: m.x, y: m.y, z: m.z, last: m.last, aim: { ...m.aim }, target: !! m.target, locked: m.locked } ) ) );

	}

	// The beginning is gone, and with it whatever happened then
	forget() {

		const { first } = this;
		this.notes = this.notes.filter( ( q ) => q.k >= first );
		for ( const m of [ this.missiles, this.struck ] ) for ( const k of m.keys() ) if ( ( m === this.struck ? Math.floor( k / 64 ) : k ) < first ) m.delete( k );

	}

	// One value of car i in step k
	get( k, i, field ) { return this.reels[ Math.floor( k / TAPE.reel ) ][ ( k % TAPE.reel * this.cast.length + i ) * N + AT[ field ] ]; }
	is( k, i, flag ) { return !! ( this.get( k, i, 'flags' ) & BIT[ flag ] ); }

	// Has the car been put somewhere else between the step before and this one?
	moved( k, i ) { return k <= this.first || this.is( k, i, 'back' ) || Math.hypot( this.get( k, i, 'x' ) - this.get( k - 1, i, 'x' ), this.get( k, i, 'z' ) - this.get( k - 1, i, 'z' ) ) > TAPE.jump; }

	// What lies on the road and flies through the air in step k, in the shape ArmsView wants. known: keeps the objects between two calls
	armed( k, known ) {

		const keep = ( q ) => { const o = known.get( q.id ); if ( ! o ) { known.set( q.id, { ...q } ); return known.get( q.id ); } return Object.assign( o, q ); };
		let now = null;
		for ( const s of this.slicks ) if ( s.k <= k ) now = s; else break;
		return { track: this.track, time: k * STEP, slicks: ( now?.list || [] ).map( keep ), missiles: ( this.missiles.get( k ) || [] ).map( keep ), rising: [] };

	}

	// s until every coin and power-up is back, in step k
	looted( k ) {

		const gone = this.gone.map( ( v ) => v - ( k + 1 ) * STEP );
		for ( const t of this.took ) if ( t.k <= k ) gone[ t.i ] = t.gone - ( k - t.k ) * STEP; else break;
		return gone;

	}

}

// Car i of the tape as it was in step k. Takes track, driving values and size from the real one
export class Actor {

	static of( tape, i ) {

		const { car, vehicle } = tape.cast[ i ], a = Object.create( Car.prototype );
		return Object.assign( a, { tape, i, vehicle, track: tape.track, tuning: car.tuning, hull: car.hull, wet: car.wet, snowy: car.snowy, free: car.free, route: car.route, frame: car.chassis ? { spec: car.chassis.spec } : null, trail: [], hit: 0, event: '', prev: { x: 0, y: 0, z: 0, yaw: 0 } } );

	}

	// Reads step k. Returns whether the car has jumped there
	static load( a, k ) {

		const { tape, i, track } = a, moved = tape.moved( k, i ), prev = { x: a.x, y: a.y, z: a.z, yaw: a.yaw };
		for ( const f of [ 'x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'yawRate', 'throttle', 'steer', 'skid', 'spool', 'landed', 'splash', 'wade' ] ) a[ f ] = tape.get( k, i, f );
		for ( const f of [ 'grounded', 'boost', 'braking', 'falling', 'sunk', 'astray', 'dash', 'orgone', 'siren' ] ) a[ f ] = tape.is( k, i, f );
		a.speed = Math.hypot( a.vx, a.vz );
		a.gas = tape.get( k, i, 'gas' );
		a.struck = tape.struck.get( k * 64 + i ) || null;
		a.chassis = a.frame && tape.is( k, i, 'four' ) ? Object.assign( a.frame, Object.fromEntries( [ 'h', 'p', 'l', 'rpm', 'gear', 'slide' ].map( ( f ) => [ f, tape.get( k, i, f ) ] ) ) ) : null;
		a.where = track.ground( a.x, a.z, tape.get( k, i, 'index' ), a.roving );
		if ( track.knobs?.list.length ) track.knobs.stand( a.where, a, a.x, a.z );
		a.prev = moved || k !== a.k + 1 ? { x: a.x, y: a.y, z: a.z, yaw: a.yaw } : prev;
		a.k = k;
		return moved;

	}

}
