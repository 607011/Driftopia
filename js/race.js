// Race with four cars: starting grid, bumping, computer drivers, placing.
// Without graphics or input, so that the test driver can check it.
import { Car, STEP } from './car.js';
import { setupValues, Suspension } from './setup.js';
import { VEHICLES } from './cars.js';
import { Style } from './style.js';
import { drive, racingLine } from './driver.js';
import { Loot } from './loot.js';

export const LAPS = 3;         // laps on circuits
// How well the computer drives, from tame to merciless. courage, line, slide, eager: see driver.js.
// wait: how much it slows down when far ahead of the humans
export const LEVELS = [
	{ name: 'Marshmallow', courage: 9.5, line: 0, slide: 0, wait: 0.35 },
	{ name: 'Caramel', courage: 12, line: 0.35, slide: 0.1, wait: 0.35 },
	{ name: 'Ginger', courage: 15, line: 0.7, slide: 0.2, wait: 0.3 },
	{ name: 'Chilli', courage: 26, line: 1, slide: 0.25, wait: 0.15 },
	{ name: 'Ghost Pepper', courage: 45, line: 1, slide: 0.25, wait: 0, eager: true },
];
export const LEVEL = 1;        // unless chosen otherwise
const COUNTDOWN = 3;           // seconds
const GRID = [ [ - 5, - 2.2 ], [ - 5, 2.2 ], [ - 9.5, - 2.2 ], [ - 9.5, 2.2 ] ];   // [ ahead of/behind the line, sideways ]
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );

export class Race {

	// entries: [ { vehicle, human } ], level: index in LEVELS. on( kind, racer, data ): 'count' | 'go' | 'lap' | 'finish' | 'bump' | 'style'
	constructor( track, entries, on = () => {}, level = LEVEL ) {

		this.track = track; this.on = on; this.level = LEVELS[ level ];
		if ( this.level.line ) racingLine( track );   // work it out now, not at the first corner
		this.loot = new Loot( track );
		this.goal = track.open ? track.finishS - track.startS : track.length * ( this.laps = track.def.laps || LAPS );
		this.wait = COUNTDOWN; this.time = 0; this.finished = 0;
		this.racers = entries.map( ( { vehicle, human }, i ) => {

			const v = VEHICLES[ vehicle ], car = new Car( track, setupValues( v.set, 'original' ) );
			const tail = v.trailer?.tail || 0, row = GRID[ i ][ 0 ] + ( tail && Math.max( 0, tail - ( i < 2 ? 2 : 3.95 ) ) );   // room for a trailer, in front of the second row or of the start wall
			car.placeAt( track.startS + row, GRID[ i ][ 1 ] );
			const r = {
				i, vehicle, human, car, springs: new Suspension( v.trailer ), input: { x: 0, z: 0, nitro: false },
				progress: row, lap: 1, time: 0, done: false, place: 0, stuck: 0,
				courage: this.level.courage * ( 0.9 + Math.random() * 0.2 ), own: GRID[ i ][ 1 ] * 0.8 * ( 1 - 0.6 * this.level.line ), shift: 0,
			};
			this.choose( r );
			r.style = new Style( ( kind, d ) => this.on( 'style', r, { kind, d } ) );
			return r;

		} );

	}

	// Computer drivers pick their way at random, anew every lap
	choose( r ) { r.car.route = this.track.branches.map( () => Math.random() < 0.5 ); }

	// Who is ahead? Arrival order counts at the finish, distance driven before that
	order() { return [ ...this.racers ].sort( ( a, b ) => ( a.place || 9 ) - ( b.place || 9 ) || b.progress - a.progress ); }

	step() {

		if ( this.wait > 0 ) {

			const before = Math.ceil( this.wait );
			if ( this.wait === COUNTDOWN ) this.on( 'count', null, COUNTDOWN );
			this.wait = Math.max( 0, this.wait - STEP );
			for ( const r of this.racers ) r.car.prev = { x: r.car.x, y: r.car.y, z: r.car.z, yaw: r.car.yaw };
			if ( ! this.wait ) this.on( 'go' ); else if ( Math.ceil( this.wait ) < before ) this.on( 'count', null, before - 1 );
			return;

		}

		this.time += STEP;
		this.loot.tick( STEP );
		for ( const r of this.racers ) this.move( r );
		for ( let a = 0; a < 4; a ++ ) for ( let b = a + 1; b < this.racers.length; b ++ ) this.bump( this.racers[ a ], this.racers[ b ] );

	}

	move( r ) {

		const { car, track } = { car: r.car, track: this.track }, from = car.where.s;
		let input = r.input;
		if ( ! r.human || r.done ) input = this.steer( r );
		if ( r.done && track.open ) input = { x: input.x, z: car.speed > 2 ? - 1 : 0 };   // coast to a stop at the summit
		r.pedals = input;   // also those of the computer, for the sound
		car.step( input );
		r.springs.step( car, STEP );
		if ( car.event === 'respawn' ) r.springs.reset();

		let d = track.progress( car.where.s ) - track.progress( from );
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		r.progress += d;
		if ( r.done ) return;
		this.loot.collect( car, r.style );
		if ( r.progress > 0 ) r.style.step( car, r.progress, STEP );
		if ( r.progress >= this.goal ) {

			r.done = true; r.time = this.time; r.place = ++ this.finished;
			this.on( 'finish', r );

		} else if ( ! track.open && r.progress >= r.lap * track.length ) {

			r.lap ++;
			car.empty();
			this.choose( r );
			r.style.traps.clear(); r.style.placeBest.clear();
			this.on( 'lap', r );

		}

	}

	// Computer driver: keeps the field together, dodges others and frees itself when stuck
	steer( r ) {

		const { car } = r, { line, slide, eager, wait } = this.level, humans = this.racers.filter( ( q ) => q.human && ! q.done );
		const lead = humans.length ? r.progress - Math.max( ...humans.map( ( q ) => q.progress ) ) : 0;
		const courage = r.courage * ( 1 - clamp( lead / 200, - 0.25, wait ) );

		// Dodging: the target is a place on the road, so the racing line has to be taken off
		const base = r.own + ( line && ! this.track.gates.length ? racingLine( this.track ).side( car.where.s ) * line : 0 );
		let aim = 0;
		for ( const q of this.racers ) {

			const gap = q.progress - r.progress, aside = q.car.where.side - car.where.side;
			if ( q !== r && gap > 0 && gap < 12 && Math.abs( aside ) < 2 && q.car.speed < car.speed + 1 ) aim = q.car.where.side + ( aside > 0 || ( aside === 0 && r.i % 2 ) ? - 2.6 : 2.6 ) - base;

		}

		r.shift += ( aim - r.shift ) * 0.05;
		if ( car.speed < 1.5 && ! car.falling ) r.stuck += STEP; else r.stuck = 0;
		if ( r.stuck > 2.5 && ! r.done ) { r.stuck = 0; r.style.lose(); car.placeAt( car.safeS ); car.event = 'respawn'; }
		return drive( car, { courage, nitro: ! r.done && ( ! wait || lead < 60 ), own: r.own + r.shift, line, slide, eager } );

	}

	// Outline: two discs, rear and front, and a few more for a trailer
	discs( { vehicle, car, springs } ) {

		const { reach, radius } = VEHICLES[ vehicle ].hull;
		return [ ...[ - 1, 1 ].map( ( i ) => [ car.x + Math.sin( car.yaw ) * reach * i, car.z + Math.cos( car.yaw ) * reach * i ] ), ...springs.trailer?.discs() || [] ].map( ( [ x, z ] ) => ( { x, z, radius } ) );

	}

	// Bumping: disc against disc. Heavy cars push light ones.
	bump( a, b ) {

		const p = a.car, q = b.car;
		if ( p.falling || q.falling || Math.abs( p.y - q.y ) > 1.6 || Math.hypot( p.x - q.x, p.z - q.z ) > 5 + ( a.springs.trailer?.spec.tail || 0 ) + ( b.springs.trailer?.spec.tail || 0 ) ) return;
		const A = VEHICLES[ a.vehicle ].hull, B = VEHICLES[ b.vehicle ].hull;
		let deep = 0, nx = 0, nz = 0;
		for ( const i of this.discs( a ) ) for ( const j of this.discs( b ) ) {

			let dx = j.x - i.x;
			let dz = j.z - i.z;
			let d = Math.hypot( dx, dz );
			if ( d < 0.01 ) { dx = Math.cos( p.yaw ); dz = - Math.sin( p.yaw ); d = 1e-9; } else { dx /= d; dz /= d; }
			if ( A.radius + B.radius - d > deep ) { deep = A.radius + B.radius - d; nx = dx; nz = dz; }

		}

		if ( ! deep ) return;
		const wa = B.mass / ( A.mass + B.mass ), wb = 1 - wa, apart = Math.min( 0.1, deep );
		const closing = ( p.vx - q.vx ) * nx + ( p.vz - q.vz ) * nz, kick = Math.max( 0, closing ) * 1.3;
		p.nudge( - nx * apart * wa, - nz * apart * wa, - nx * kick * wa, - nz * kick * wa );
		q.nudge( nx * apart * wb, nz * apart * wb, nx * kick * wb, nz * kick * wb );
		if ( closing > 1.5 ) { this.on( 'bump', a, closing ); this.on( 'bump', b, closing ); }

	}

}
