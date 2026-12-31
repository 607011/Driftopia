// Oil, Iskandy missiles and, against the helicopter of the police, Stingerbread missiles: what happens after usePower (loot.js) has set one off. Rules only, without
// graphics, so that the test driver can check them; ArmsView in armsview.js shows them.
// Over the net every computer decides only what happens to its own car and tells the others (tell, hear).
// Racers are those of race.js; in single player there is just one, { i, car, style, vehicle }, in a city
// also the patrol cars of hunt.js. There is no course there, everything goes by the place.
import { VEHICLES } from './cars.js';
import { offset } from './track.js';

export const ARMS = {
	oilRadius: 1.7,    // m
	oilTime: 45,       // seconds until it has dried up
	oilHits: 3,        // so many cars take it away on their tyres
	oilSpare: 1.5,     // seconds during which it does nothing to whoever dropped it
	oilSpin: 1.1,      // seconds of spinning
	oilPoints: 400,
	flight: 1.8,       // seconds in the air, plus one for every reach metres
	reach: 150,
	range: 300,        // m ahead of the shooter, half of that behind
	apex: 22,          // m
	lock: 1,           // seconds before impact when it stops following. Whoever brakes or fires nitro now gets away
	blast: 3.2,        // m
	keep: 0.35,        // share of the speed that is left after a hit
	lift: 5,           // m/s upwards
	hitPoints: 1000,
	nearPoints: 400,   // for others who were too close
	show: 500,         // points for fireworks, when there is nobody to aim at
	city: 120,         // m, the closest patrol car within is what a missile goes for
	crush: [ 15, 0.9 ],   // in a city a missile blows up every patrol car within so many m. If the closest one is that near, all those around the shooter as well, and it takes only so many s: the way out for whoever is boxed in, before the arrest
	late: 0.25,        // the same as lock in a city: patrol cars do not dodge, but they take every corner
	rise: [ 0.9, 55 ], // seconds a Stingerbread takes, plus one for every so many m
	chopper: 5000,     // points for the helicopter
	spare: 2,          // seconds after a spin during which neither oil nor missile does it again
};

export class Arms {

	// sky: the helicopter, smoke: the fog of a hunt (chopper.js, smoke.js), both set from outside
	// on( kind, racer, data ): 'oil' | 'slip' | 'launch' | 'lock' | 'boom' | 'smoke'. pay( kind, attacker, victim, name, base )
	constructor( track, on = () => {}, pay = () => {} ) { Object.assign( this, { track, on, pay, sky: null, smoke: null, tell: null, n: 0 } ); this.reset(); }

	reset() { this.slicks = []; this.missiles = []; this.rising = []; this.time = 0; }   // time as in race.js, for fight.js

	step( dt, racers ) {

		this.time += dt;
		for ( const r of racers ) {

			const kind = r.car.fired;
			r.car.fired = null;
			if ( kind === 'oil' ) this.spill( r ); else if ( kind === 'iskandy' ) this.launch( r, racers ); else if ( kind === 'stinger' ) this.shoot( r ); else if ( kind === 'smoke' && this.smoke ) { this.smoke.light(); this.on( 'smoke', r ); }

		}

		for ( const o of this.slicks ) for ( const r of racers ) {

			const { car } = r;
			if ( r.net || ! o.hits || ! car.grounded || ( r === o.by && this.time - o.time < ARMS.oilSpare ) || ! this.touchy( r ) ) continue;
			if ( Math.hypot( car.x - o.x, car.z - o.z ) > ARMS.oilRadius || Math.abs( car.y - o.y ) > 1.5 || car.speed < 4 ) continue;
			o.hits --;
			this.spin( r, ARMS.oilSpin );
			if ( r !== o.by ) this.blame( 'oil', o.by, r, 'Oiled', ARMS.oilPoints );
			this.on( 'slip', r, o );
			this.tell?.({ k: 'slip', id: o.id });

		}

		this.slicks = this.slicks.filter( ( o ) => o.hits && this.time - o.time < ARMS.oilTime );
		for ( const m of this.missiles ) this.fly( m, dt, racers );
		this.missiles = this.missiles.filter( ( m ) => m.t < m.flight );
		for ( const m of this.rising ) this.climb( m, dt );
		this.rising = this.rising.filter( ( m ) => m.t < m.flight );

	}

	// Time that was not driven, see race.js
	skip(s) { this.time += s; for (const m of this.missiles) m.t += s; }

	// What the car r on another computer has set off or run into, late s ago
	hear(r, d, late, racers) {

		const fine = (...all) => all.every(Number.isFinite), spot = (p) => p && fine(p.x, p.y, p.z);
		if (d.k === 'oil' && spot(d) && fine(d.s, d.side, d.yaw, d.slope)) {

			const { id, x, y, z, s, side, yaw, slope } = d, o = { by: r, id, x, y, z, s, side, yaw, slope, time: this.time - late, hits: ARMS.oilHits };
			this.slicks.push(o); this.on('oil', r, o);

		} else if (d.k === 'slip') {

			const o = this.slicks.find((q) => q.id === d.id);
			if (o) { o.hits --; this.on('slip', r, o); }

		} else if (d.k === 'launch' && spot(d.from) && spot(d.aim) && fine(d.flight)) {

			const { from, aim } = d, target = racers.find((q) => q.no === d.target && q !== r) || null;
			const m = { by: r, target, t: late, flight: Math.min(20, Math.max(ARMS.flight, d.flight)), from: { x: from.x, y: from.y, z: from.z }, aim: { x: aim.x, y: aim.y, z: aim.z }, locked: false };
			this.place(m); this.missiles.push(m); this.on('launch', r, m);

		}

	}

	// sky: the helicopter (chopper.js). Can a missile lock on to it from this car? Only in plain view
	locks( car ) { const c = this.sky; return !! c?.here && ! c.down && c.spots( car ); }

	shoot( r ) {

		const { car } = r, target = this.locks( car ) ? this.sky : null, from = { x: car.x, y: car.y + 1, z: car.z };
		const aim = target ?? { x: car.x + car.vx * 1.5, y: car.y + 30, z: car.z + car.vz * 1.5 }, m = { by: r, target, t: 0, from, aim: { x: aim.x, y: aim.y, z: aim.z }, last: from, ...from };
		m.flight = ARMS.rise[ 0 ] + Math.hypot( aim.x - from.x, aim.y - from.y, aim.z - from.z ) / ARMS.rise[ 1 ];
		this.rising.push( m );
		this.on( 'launch', r, m );

	}

	// Straight up at first, then faster and faster after the helicopter, there is no getting away from it
	climb( m, dt ) {

		m.t += dt;
		const { from: a, aim: b, target: c } = m;
		if ( c?.here ) { b.x = c.x; b.y = c.y + 1.5; b.z = c.z; }
		const u = Math.min( 1, m.t / m.flight ), k = u ** 2.2, h = u ** 1.2;
		m.last = { x: m.x, y: m.y, z: m.z };
		m.x = a.x + ( b.x - a.x ) * k; m.y = a.y + ( b.y - a.y ) * h; m.z = a.z + ( b.z - a.z ) * k;
		if ( u < 1 ) return;
		if ( ! c ) m.by.style.award( 'Fireworks', ARMS.show, 0, m.by.car );
		else if ( c.here && ! c.down ) { c.hit(); this.pay( 'stinger', m.by, null, 'Helicopter Down', ARMS.chopper ); }
		this.on( 'boom', m.by, m );

	}

	touchy( { car, done, dizzy = - 9 } ) { return ! done && ! car.falling && ! car.twirl && this.time - dizzy > ARMS.spare; }

	// Trucks with trailers only fishtail, a full turn would wrap the trailer around them
	spin( r, time ) { r.dizzy = this.time; r.style.lose(); r.car.spinOut( time, VEHICLES[ r.vehicle ].trailer ? 0 : 1, r.i % 2 ? 1 : - 1 ); }

	// Whoever leaves the road after this was shoved off it, see fight.js
	blame( kind, by, victim, name, points ) {

		if ( ! victim.hurt?.off ) victim.hurt = { by, time: this.time, clean: true, off: 0 };
		this.pay( kind, by, victim, name, points );

	}

	spill( r ) {

		const { car } = r, d = 1.6 + ( VEHICLES[ r.vehicle ].trailer?.tail || VEHICLES[ r.vehicle ].hull.reach );
		const px = car.x - Math.sin( car.yaw ) * d, pz = car.z - Math.cos( car.yaw ) * d, g = this.track.ground( px, pz, car.where.index );
		const o = { by: r, id: `${r.no}:${++ this.n}`, s: g.s, slope: g.slope, time: this.time, hits: ARMS.oilHits };
		if ( this.track.city ) { Object.assign( o, { x: px, y: g.y, z: pz, side: 0, yaw: g.yaw } ); if ( g.lake ) o.hits = 0; }   // the river takes it
		else {

			const p = this.track.at( g.s ), side = Math.max( - g.half + 0.5, Math.min( g.half - 0.5, g.side ) ), [ x, z ] = offset( p, side );
			Object.assign( o, { x, y: p.y, z, side, yaw: p.yaw } );

		}

		this.slicks.push( o );
		this.on( 'oil', r, o );
		this.tell?.({ ...o, by: undefined, hits: undefined, time: undefined, k: 'oil' });

	}

	// The next one ahead, or the nearest pursuer for whoever is in the lead
	target( r, racers ) {

		if ( this.track.city ) {   // whoever is closest, but not the same one twice, and rather one that is not spinning on oil already

			const far = ( q ) => Math.hypot( q.car.x - r.car.x, q.car.z - r.car.z ) + ( q.car.twirl || this.missiles.some( ( m ) => m.target === q ) ? ARMS.city : 0 );
			return racers.filter( ( q ) => q !== r && ! q.car.falling && far( q ) < ARMS.city * 1.5 ).sort( ( a, b ) => far( a ) - far( b ) )[ 0 ] || null;

		}

		const gap = ( q ) => q.progress - r.progress, near = racers.filter( ( q ) => q !== r && ! q.done && ! q.lost && ! q.car.falling ).sort( ( a, b ) => Math.abs( gap( a ) ) - Math.abs( gap( b ) ) );
		return near.find( ( q ) => gap( q ) > 0 && gap( q ) < ARMS.range ) || near.find( ( q ) => gap( q ) <= 0 && gap( q ) > - ARMS.range / 2 ) || null;

	}

	launch( r, racers ) {

		const { car } = r, target = this.target( r, racers ), q = target?.car;
		const far = q ? Math.hypot( q.x - car.x, q.z - car.z ) : 0;
		const m = { by: r, target, t: 0, flight: this.track.city && q && far < ARMS.crush[ 0 ] ? ARMS.crush[ 1 ] : ARMS.flight + far / ARMS.reach, from: { x: car.x, y: car.y + 1, z: car.z }, locked: false };
		m.aim = q ? { x: q.x, y: q.where.y, z: q.z } : this.ahead( car, car.speed * m.flight + 25, 0 );
		if ( ! q ) m.aim.y += 14;
		this.place( m );
		this.missiles.push( m );
		this.on( 'launch', r, m );
		this.tell?.({ k: 'launch', target: target?.no, flight: m.flight, from: m.from, aim: m.aim });

	}

	ahead( car, d, side ) {

		if ( this.track.city ) { const v = Math.hypot( car.vx, car.vz ), x = car.x + ( v > 1 ? car.vx / v : Math.sin( car.yaw ) ) * d, z = car.z + ( v > 1 ? car.vz / v : Math.cos( car.yaw ) ) * d; return { x, y: this.track.ground( x, z ).y, z }; }
		const p = this.track.at( this.track.ahead( car.where.s, d, car.route ) ), [ x, z ] = offset( p, side );
		return { x, y: p.y, z };

	}

	// Straight across the map, up and down in an arc
	place( m ) {

		const u = Math.min( 1, m.t / m.flight ), { from: a, aim: b } = m;
		m.last = { x: m.x ?? a.x, y: m.y ?? a.y, z: m.z ?? a.z };
		m.x = a.x + ( b.x - a.x ) * u; m.z = a.z + ( b.z - a.z ) * u; m.y = a.y + ( b.y - a.y ) * u + ARMS.apex * 4 * u * ( 1 - u );

	}

	fly( m, dt, racers ) {

		m.t += dt;
		if ( m.target?.car.gone && ! m.locked ) m.target = this.target( m.by, racers ) || m.target;   // another one was quicker
		if ( m.target && ! m.locked ) {

			const { car } = m.target, left = m.flight - m.t;
			if ( left > ( this.track.city ? ARMS.late : ARMS.lock ) ) m.aim = { x: car.x, y: car.where.y, z: car.z };
			else {

				// Now it bets on the car carrying on like this
				const v = this.track.city ? car.speed : car.vx * Math.sin( car.where.roadYaw ?? car.where.yaw ) + car.vz * Math.cos( car.where.roadYaw ?? car.where.yaw );
				m.aim = this.ahead( car, v * left, car.where.side ); m.locked = true;
				this.on( 'lock', m.target, m );

			}

		}

		this.place( m );
		if ( m.t < m.flight ) return;
		if ( m.target && this.track.city ) this.crush( m, racers );
		else if ( m.target ) for ( const r of racers ) {

			const { car } = r, dx = car.x - m.aim.x, dz = car.z - m.aim.z, d = Math.hypot( dx, dz );
			if ( r === m.by || r.net || d > ARMS.blast || Math.abs( car.y - m.aim.y ) > 4 || ! this.touchy( r ) ) continue;
			const k = 1 - 0.5 * d / ARMS.blast, push = 3 * k / ( d || 1 );
			car.hurl( dx * push, ARMS.lift * k, dz * push, ARMS.keep );
			this.spin( r, 1.2 );
			this.blame( 'missile', m.by, r, r === m.target ? 'Direct Hit' : 'Collateral Damage', r === m.target ? ARMS.hitPoints : ARMS.nearPoints );

		} else if (!m.by.net) m.by.style.award( 'Fireworks', ARMS.show, 0, m.by.car );
		this.on( 'boom', m.target || m.by, m );

	}

	// In a city: everything around the impact, and around the shooter if that is just as close. m.hits: where they were
	crush( m, racers ) {

		const [ most ] = ARMS.crush, { car } = m.by, away = ( c, p ) => Math.hypot( c.x - p.x, c.z - p.z ), spots = [ m.aim ];
		if ( away( car, m.aim ) < most ) spots.push( car );
		const hit = racers.filter( ( r ) => r !== m.by && ! r.car.gone && ! r.car.falling && spots.some( ( p ) => away( r.car, p ) < most && Math.abs( r.car.y - p.y ) < 4 ) );
		m.hits = hit.map( ( { car: { x, y, z } } ) => ( { x, y, z } ) );
		for ( const r of hit ) this.blame( 'missile', m.by, r, r === m.target ? 'Direct Hit' : 'Collateral Damage', r === m.target ? ARMS.hitPoints : ARMS.nearPoints );

	}

}
