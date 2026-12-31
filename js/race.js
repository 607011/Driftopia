// Race with four cars, or a whole field of the same ones on an oval (cup.js): starting grid, bumping, computer drivers, placing.
// Without graphics or input, so that the test driver can check it.
import { Car, STEP } from './car.js';
import { setupValues, Suspension } from './setup.js';
import { VEHICLES } from './cars.js';
import { Style } from './style.js';
import { craves, drive, racingLine, weaves } from './driver.js';
import { LOOT, Loot, usePower } from './loot.js';
import { Fight } from './fight.js';
import { Arms, ARMS } from './arms.js';
import { TRACKS, offset } from './track.js';
import { TRAINED, nerves } from './trained.js';
import { CUP, LIVERIES, Pack, slot } from './cup.js';
import { Far } from './net.js';

export const nth = ( n ) => `${ n }${ [ '', 'st', 'nd', 'rd' ][ n ] || 'th' }`;   // of a place, up to 20
export const LAPS = 3;         // laps on circuits
// How well the computer drives, from tame to merciless. courage, line, slide, eager: see driver.js.
// wait: how much it slows down when far ahead of the humans. fight: how often it rams, from 0 to 1; at 1 it
// prefers to do so next to a drop. trained: share of what the table in trained.js knows, from 0 to 1
export const LEVELS = [
	{ name: 'Marshmallow', courage: 9.5, line: 0, slide: 0, wait: 0.35 },
	{ name: 'Caramel', courage: 12, line: 0.35, slide: 0.1, wait: 0.35 },
	{ name: 'Ginger', courage: 15, line: 0.7, slide: 0.2, wait: 0.3, fight: 0.3 },
	{ name: 'Chilli', courage: 26, line: 1, slide: 0.25, wait: 0.15, fight: 0.6 },
	{ name: 'Ghost Pepper', courage: 45, line: 1, slide: 0.25, wait: 0, eager: true, fight: 1 },
	{ name: 'Pepper X', courage: 45, line: 1, slide: 0.25, wait: 0, eager: true, fight: 1, trained: 0.5 },
	{ name: 'Capsaicin', courage: 45, line: 1, slide: 0.25, wait: 0, eager: true, fight: 1, trained: 1 },
];
const WEAPONS = { oil: 1, iskandy: 1 };
export const LEVEL = 1;        // unless chosen otherwise
const COUNTDOWN = 3;           // seconds
const GRID = [ [ - 5, - 2.2 ], [ - 5, 2.2 ], [ - 9.5, - 2.2 ], [ - 9.5, 2.2 ] ];   // [ ahead of/behind the line, sideways ]
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );

// How a computer driver of this level takes this track in this vehicle, for drive() and racingLine()
export function manner( track, vehicle, level ) {

	const best = level.trained && TRAINED[ Object.keys( TRACKS ).find( ( id ) => TRACKS[ id ] === track.def ) ]?.[ vehicle ];
	if ( ! best ) return level;
	const how = nerves( best ), t = level.trained, mix = ( a, b ) => a + ( b - a ) * t;
	return t === 1 ? how : { ...how, courage: mix( level.courage, how.courage ), look: mix( 0.45, how.look ), slide: mix( level.slide, how.slide ), reach: mix( 40, how.reach ), bold: mix( 0.035, how.bold ), brake: mix( 14, how.brake ), turn: mix( 2.5, how.turn ), save: how.save * t, scrub: how.scrub * t, rescue: how.rescue * t, cut: { pull: how.cut.pull * t, verge: how.cut.verge * t } };

}

export class Race {

	// entries: [ { vehicle, human, far, no } ], far: driven on another computer (net.js), no: seat there. level: index in LEVELS, fight: points for ramming.
	// on( kind, racer, data ): 'count' | 'go' | 'lap' | 'finish' | 'bump' | 'style' | 'fight' | 'arms'
	// cup: a stock car race, whatever vehicles are entered
	constructor( track, entries, on = () => {}, level = LEVEL, fight = true, cup = false ) {

		this.track = track; this.on = on; this.level = LEVELS[ level ];
		this.fight = fight ? new Fight( ( kind, r, victim, gain, name ) => this.on( 'fight', r, { kind, victim, gain, name } ) ) : null;
		this.loot = new Loot( track, fight ); if ( cup ) this.loot.items = [];
		this.arms = new Arms( track, ( kind, r, data ) => this.on( 'arms', r, { kind, data } ), ( ...hit ) => this.fight?.pay( ...hit ) );
		this.goal = track.open ? track.finishS - track.startS : track.length * ( this.laps = cup ? CUP.laps : track.def.laps || LAPS );
		this.wait = COUNTDOWN; this.time = 0; this.finished = 0;
		if ( cup ) entries = Array.from( { length: CUP.field }, ( _, i ) => ( { human: false, ...entries[ i ], vehicle: CUP.car } ) );
		const me = entries.findIndex((e) => !e.far);
		this.racers = entries.map( ( { vehicle, human, far, no }, i ) => {

			const v = VEHICLES[ vehicle ], place = cup ? slot( i ) : GRID[ i ], car = new Car( track, { ...setupValues( v.set, 'original' ), ...cup && { nitroTime: 0 } }, v.hull );
			const tail = v.trailer?.tail || 0, row = place[ 0 ] + ( tail && Math.max( 0, tail - ( i < 2 ? 3 - Math.max( 1, v.trailer.nose ) : 3.95 ) ) );   // room for a trailer, in front of the second row (and its noses) or of the start wall
			car.free = human || !! far;
			car.placeAt( cup ? ( track.startS + row + track.length ) % track.length : track.startS + row, place[ 1 ] );
			const how = manner( track, vehicle, this.level ), { trained } = this.level;
			if ( how.line ) racingLine( track, how.cut );   // work it out now, not at the first corner
			const r = {
				how, i, no: no ?? i, vehicle, human, car, springs: new Suspension( v.trailer ), input: { x: 0, z: 0, nitro: false },
				progress: row, lap: 1, time: 0, done: false, place: 0, stuck: 0, fight: 0, hurt: null, ram: null, calm: 0, itch: 0, idle: 0, far: row,
				courage: how.courage * ( trained ? 1 : 0.9 + Math.random() * 0.2 ), own: place[ 1 ] * ( trained ? 0.2 : 0.8 * ( 1 - 0.6 * this.level.line ) ), shift: 0,
			};
			if (far) r.net = new Far(car, entries[me]?.no ?? me); else r.push = { x: 0, z: 0 };
			this.choose( r );
			r.style = new Style( ( kind, d ) => this.on( 'style', r, { kind, d } ) );
			if ( cup ) r.livery = LIVERIES[ i ];
			return r;

		} );
		this.pack = cup ? new Pack( track, this.racers, level, fight, ( r, victim ) => this.fight.pay( 'spin', r, victim, 'Spun Out', CUP.hit.points ) ) : null;

	}

	// Over the net: what the others have to know about the own car, and what they say about theirs (r)
	set tell(tell) { const say = (d) => tell({ ...d, t: this.time }); this.say = this.arms.tell = say; if (this.fight) this.fight.tell = say; }

	hear(r, d) {

		if (!Number.isFinite(d.t)) return;
		const late = clamp(this.time - d.t, 0, 10);
		if (d.k === 'took') { if (Array.isArray(d.items)) for (const i of d.items) this.loot.took(i, late); }
		else if (d.k === 'pay') { const own = this.racers.find((q) => q.no === d.by && !q.net); if (own) this.fight?.hear(own, r, d); }
		else this.arms.hear(r, d, late, this.racers);

	}

	// Computer drivers pick their way at random, anew every lap
	choose( r ) { r.car.route = this.track.branches.map( ( B ) => ! B.def.secret && ! B.def.landing && Math.random() < 0.5 ); }

	// Who is ahead? Arrival order counts at the finish, distance driven before that
	order() { return [ ...this.racers ].sort( ( a, b ) => ( a.place || 99 ) - ( b.place || 99 ) || b.progress - a.progress ); }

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
		this.pack?.step( STEP );
		for (const r of this.racers) if (r.net) this.follow(r); else this.move(r);
		this.arms.step( STEP, this.racers );
		for ( let a = 0; a < this.racers.length; a ++ ) for ( let b = a + 1; b < this.racers.length; b ++ ) this.bump( this.racers[ a ], this.racers[ b ] );

	}

	move( r ) {

		const { car, track } = { car: r.car, track: this.track }, from = car.where.s;
		let input = r.input;
		if ( ! r.human || r.done ) input = this.steer( r ); else if ( r.aid ) input = r.aid.help( car, input, STEP );
		if ( r.done && track.open ) input = { x: input.x, z: car.speed > 2 ? - 1 : 0 };   // coast to a stop at the summit
		r.pedals = input;   // also those of the computer, for the sound
		car.step( input );
		r.springs.step( car, STEP );
		if ( car.event === 'respawn' ) r.springs.reset();
		this.fight?.watch( r, this.time );

		let d = track.progress( car.where.s ) - track.progress( from );
		if ( ! track.open && Math.abs( d ) > track.length / 2 ) d -= Math.sign( d ) * track.length;
		r.progress += d;
		if ( r.done ) return;
		const got = this.loot.collect( car, r.style );
		if (got) this.say?.({ k: 'took', items: got });
		if ( ! r.human && ( car.stack.at( - 1 ) in WEAPONS ? this.shoots( r ) : craves( car ) ) ) usePower( car, r.style );
		if ( r.progress > 0 ) r.style.step( car, r.progress, STEP );
		if ( r.progress >= this.goal ) {

			this.arrived(r, this.time);
			this.on( 'finish', r );

		} else if ( ! track.open && r.progress >= r.lap * track.length ) {

			r.lap ++;
			car.empty( true );
			this.choose( r );
			r.style.traps.clear(); r.style.clearGates();
			this.on( 'lap', r );

		}

	}

	// Places go by the time: over the net somebody faster may report later
	arrived(r, time) {

		r.done = true; r.time = time;
		const all = this.racers.filter((q) => q.done).sort((a, b) => a.time - b.time || (a.place || 99) - (b.place || 99));
		all.forEach((q, k) => { q.place = k + 1; });
		this.finished = all.length;

	}

	// A car driven on another computer
	follow(r) {

		const { car } = r, progress = r.net.step(this.time), owed = r.net.owed(), own = this.racers.find((q) => !q.net);
		if (owed && !own.car.falling) { own.car.nudge(0, 0, ...owed); own.push.x += owed[0]; own.push.z += owed[1]; if (this.fight && !own.hurt?.off) own.hurt = { by: r, time: this.time, clean: !own.car.touching.rail, off: 0 }; if (Math.hypot(...owed) > 1) this.on('bump', own, Math.hypot(...owed)); }
		r.pedals = { x: 0, z: r.net.last?.gas || 0 };
		if (car.event === 'respawn') r.springs.reset();
		r.springs.step(car, STEP);
		if (progress === null) return;
		if (!r.done && !r.lost && r.net.near(this.time)) this.loot.foresee(car, r.net.last.stacked >= LOOT.stack);
		r.progress = progress;
		if (!this.track.open) r.lap = clamp(Math.floor(progress / this.track.length) + 1, 1, this.laps);

	}

	// Time that was not driven, because the computer was busy: over the net the clock does not wait
	skip(s) { const w = Math.min(this.wait, s); this.wait -= w; this.time += s - w; this.loot.tick(s - w); this.arms.skip(s - w); }

	// Who has points to be proud of?
	bully() { const r = this.racers.reduce( ( a, b ) => b.fight > a.fight ? b : a ); return r.fight ? r : null; }

	// Computer driver: time for the weapon on top of the stack? The tame ones take a while to think of it.
	// Oil goes in front of a pursuer, best where the road is narrow, a missile to someone ahead. Nobody
	// sits on a weapon forever, it would block the stack
	shoots( r ) {

		const { fight = 0 } = this.level, { car } = r, narrow = car.where.half < 2.5;
		r.itch += STEP;
		if ( r.itch < 1 + ( 1 - fight ) * 5 || ! car.where.road || ! car.grounded ) return false;
		const gaps = this.racers.filter( ( q ) => q !== r && ! q.done ).map( ( q ) => q.progress - r.progress );
		const now = car.stack.at( - 1 ) === 'oil' ? gaps.some( ( d ) => d < - 4 && d > ( narrow ? - 60 : - 22 ) ) : gaps.some( ( d ) => d > 12 && d < ARMS.range / 2 );
		if ( ! now && r.itch < 12 ) return false;
		r.itch = 0;
		return true;

	}

	// Is there an abyss beside this car?
	drop( { where }, side ) {

		if ( ! this.track.open || ! where.road || this.track.hasWall( where, side ) ) return false;
		const p = this.track.at( where.s ), [ x, z ] = offset( p, side * ( where.half + 8 ) );
		return p.y - this.track.ground( x, z, where.index ).y > 2;

	}

	// Computer driver: swerves into a car next to it, then leaves it alone for a while. Returns the place to aim for
	ram( r ) {

		const { fight = 0 } = this.level, { car } = r, m = r.ram;
		if ( ! this.fight || ! fight || r.done || car.falling || ! car.where.road ) return r.ram = null;
		const near = ( q ) => q !== r && ! q.done && ! q.car.falling && q.car.where.road && Math.abs( q.progress - r.progress ) < 2.5 && Math.abs( q.car.y - car.y ) < 1.6;
		if ( m ) { if ( this.time < m.end && near( m.q ) ) return m.q.car.where.side + m.dir * 1.5; r.ram = null; return null; }
		if ( car.speed < 10 ) return null;
		for ( const q of this.racers ) {

			const aside = q.car.where.side - car.where.side, dir = Math.sign( aside ), side = Math.abs( aside );
			if ( ! near( q ) || side < 1.2 || side > 6 || this.time < r.calm - ( fight === 1 && this.drop( q.car, dir ) ? 2 : 0 ) ) continue;
			r.ram = { q, dir, end: this.time + 0.9 };
			r.calm = this.time + 3 + ( 1 - fight ) * 9;
			break;

		}

		return null;

	}

	// Computer driver: keeps the field together, dodges others and frees itself when stuck
	steer( r ) {

		const { car } = r, { wait } = this.level, { line, cut } = r.how, humans = this.racers.filter( ( q ) => q.human && ! q.done );
		const lead = humans.length ? r.progress - Math.max( ...humans.map( ( q ) => q.progress ) ) : 0;
		const courage = r.courage * ( this.level.trained ? 1 : 1 - clamp( lead / 200, - 0.25, wait ) );   // trained: already at its best

		// Dodging: the target is a place on the road, so the racing line has to be taken off
		const base = r.own + ( line && ! weaves( this.track, car.where.s ) ? racingLine( this.track, cut ).side( car.where.s ) * line : 0 );
		let aim = 0;
		if ( ! this.pack ) for ( const q of this.racers ) {

			const gap = q.progress - r.progress, aside = q.car.where.side - car.where.side;
			if ( q !== r && gap > 0 && gap < 12 && Math.abs( aside ) < 2 && q.car.speed < car.speed + 1 ) {

				// The nastiest one comes from the inside when there is a drop on one side only
				const drop = this.fight && this.level.fight === 1 ? [ 1, - 1 ].filter( ( e ) => this.drop( q.car, e ) ) : [];
				aim = q.car.where.side + ( drop.length === 1 ? - drop[ 0 ] : aside > 0 || ( aside === 0 && r.i % 2 ) ? - 1 : 1 ) * 2.6 - base;

			}

		}

		// Around oil, for those who look where they are going and where there is room
		if ( this.level.fight ) for ( const o of this.arms.slicks ) {

			let gap = o.s - car.where.s;
			if ( gap < 0 && ! this.track.open ) gap += this.track.length;
			const aside = o.side - car.where.side, room = this.track.halfAt( o.s ) - 1;
			if ( gap < 0 || gap > 28 || Math.abs( aside ) > 2.4 || room < 2.4 ) continue;
			const to = [ - 1, 1 ].map( ( e ) => o.side + e * 2.6 ).filter( ( v ) => Math.abs( v ) < room ).sort( ( a, b ) => Math.abs( a - car.where.side ) - Math.abs( b - car.where.side ) )[ 0 ];
			if ( to !== undefined ) aim = to - base;

		}

		const ram = this.pack ? null : this.ram( r );
		if ( ram !== null ) aim = ram - base;
		r.shift += ( aim - r.shift ) * ( ram === null ? 0.05 : 0.15 );
		if ( car.speed < 1.5 && ! car.falling ) r.stuck += STEP; else r.stuck = 0;
		// Bouncing about in front of an obstacle counts as well
		if ( ! r.done && ! car.falling && r.progress < r.far + 2 ) r.idle += STEP; else { r.idle = 0; r.far = r.progress; }
		if ( ( r.stuck > 2.5 || r.idle > 5 ) && ! r.done ) { r.stuck = r.idle = 0; r.far = r.progress; r.style.lose(); car.placeAt( car.safeS ); car.event = 'respawn'; }
		if ( this.pack ) return this.pack.steer( r );
		return drive( car, { ...r.how, courage, nitro: ! r.done && ( ! wait || lead < 60 ), own: r.own + r.shift } );

	}

	bump( a, b ) {

		const far = a.net || b.net, own = a.net ? b : a;
		if (far && (own.net || a.lost || b.lost || !far.near(this.time))) return;   // two cars from elsewhere are the business of their own computers
		const got = bump( a, b, ( p, q, closing ) => { this.on( 'bump', p, closing ); this.on( 'bump', q, closing ); }, this.fight && ( ( p, q, i, j, nx, nz ) => { this.fight.contact( p, q, i, j, nx, nz, this.time ); this.pack?.touch( p, q, nx, nz ); } ) );
		if (!far || !got) return;
		const [x, z] = own === a ? got.slice(0, 2) : got.slice(2);
		own.push.x += x; own.push.z += z; far.felt(x, z);

	}

}

// Outline: two discs, rear and front, and a few more for a trailer. With velocity and heading, and
// for telling side from end the middle and half the length (0 for a trailer's disc)
export function discs( { vehicle, car, springs } ) {

	const { reach, radius } = VEHICLES[ vehicle ].hull;
	return [ ...[ - 1, 1 ].map( ( i ) => [ car.x + Math.sin( car.yaw ) * reach * i, car.z + Math.cos( car.yaw ) * reach * i, car.vx, car.vz, car.yaw, reach ] ), ...springs.trailer?.discs() || [] ].map( ( [ x, z, vx, vz, yaw, reach = 0 ] ) => ( { x, z, vx, vz, yaw, reach, cx: reach ? car.x : x, cz: reach ? car.z : z, radius } ) );

}

// Bumping: disc against disc. Heavy cars push light ones.
// on( a, b, closing ) for the harder ones, fight( … ) for every contact, see Fight.contact.
// Returns the changes of speed, [ x, z ] of the one and [ x, z ] of the other, if they touch
export function bump( a, b, on = () => {}, fight = null ) {

	const p = a.car, q = b.car;
	if ( p.falling || q.falling || Math.abs( p.y - q.y ) > 1.6 || Math.hypot( p.x - q.x, p.z - q.z ) > 5 + ( a.springs.trailer?.spec.tail || 0 ) + ( b.springs.trailer?.spec.tail || 0 ) ) return;
	const A = a.hull || VEHICLES[ a.vehicle ].hull, B = b.hull || VEHICLES[ b.vehicle ].hull;
	let deep = 0, nx = 0, nz = 0, one, two;
	for ( const i of discs( a ) ) for ( const j of discs( b ) ) {

		let dx = j.x - i.x;
		let dz = j.z - i.z;
		let d = Math.hypot( dx, dz );
		if ( d < 0.01 ) { dx = Math.cos( p.yaw ); dz = - Math.sin( p.yaw ); d = 1e-9; } else { dx /= d; dz /= d; }
		if ( A.radius + B.radius - d > deep ) { deep = A.radius + B.radius - d; nx = dx; nz = dz; one = i; two = j; }

	}

	if ( ! deep ) return;
	fight?.( a, b, one, two, nx, nz );
	const wa = B.mass / ( A.mass + B.mass ), wb = 1 - wa, apart = Math.min( 0.1, deep );
	const closing = ( p.vx - q.vx ) * nx + ( p.vz - q.vz ) * nz, kick = Math.max( 0, closing ) * 1.3;
	const got = [- nx * kick * wa, - nz * kick * wa, nx * kick * wb, nz * kick * wb];
	(a.net || p).nudge(- nx * apart * wa, - nz * apart * wa, got[0], got[1]);
	(b.net || q).nudge(nx * apart * wb, nz * apart * wb, got[2], got[3]);
	if ( closing > 1.5 ) on( a, b, closing );
	return got;

}
