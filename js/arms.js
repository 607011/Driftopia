// Oil and Iskandy missiles: what happens after usePower (loot.js) has set one off. Rules only, without
// graphics, so that the test driver can check them; ArmsView in armsview.js shows them.
// Racers are those of race.js; in single player there is just one, { i, car, style, vehicle }.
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
	spare: 2,          // seconds after a spin during which neither oil nor missile does it again
};

export class Arms {

	// on( kind, racer, data ): 'oil' | 'slip' | 'launch' | 'lock' | 'boom'. pay( kind, attacker, victim, name, base )
	constructor( track, on = () => {}, pay = () => {} ) { Object.assign( this, { track, on, pay } ); this.reset(); }

	reset() { this.slicks = []; this.missiles = []; this.time = 0; }   // time as in race.js, for fight.js

	step( dt, racers ) {

		this.time += dt;
		for ( const r of racers ) {

			const kind = r.car.fired;
			r.car.fired = null;
			if ( kind === 'oil' ) this.spill( r ); else if ( kind === 'iskandy' ) this.launch( r, racers );

		}

		for ( const o of this.slicks ) for ( const r of racers ) {

			const { car } = r;
			if ( ! o.hits || ! car.grounded || ( r === o.by && this.time - o.time < ARMS.oilSpare ) || ! this.touchy( r ) ) continue;
			if ( Math.hypot( car.x - o.x, car.z - o.z ) > ARMS.oilRadius || Math.abs( car.y - o.y ) > 1.5 || car.speed < 4 ) continue;
			o.hits --;
			this.spin( r, ARMS.oilSpin );
			if ( r !== o.by ) this.blame( 'oil', o.by, r, 'Oiled', ARMS.oilPoints );
			this.on( 'slip', r, o );

		}

		this.slicks = this.slicks.filter( ( o ) => o.hits && this.time - o.time < ARMS.oilTime );
		for ( const m of this.missiles ) this.fly( m, dt, racers );
		this.missiles = this.missiles.filter( ( m ) => m.t < m.flight );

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
		const g = this.track.ground( car.x - Math.sin( car.yaw ) * d, car.z - Math.cos( car.yaw ) * d, car.where.index ), p = this.track.at( g.s );
		const side = Math.max( - g.half + 0.5, Math.min( g.half - 0.5, g.side ) ), [ x, z ] = offset( p, side );
		const o = { by: r, x, y: p.y, z, s: g.s, side, yaw: p.yaw, slope: g.slope, time: this.time, hits: ARMS.oilHits };
		this.slicks.push( o );
		this.on( 'oil', r, o );

	}

	// The next one ahead, or the nearest pursuer for whoever is in the lead
	target( r, racers ) {

		const gap = ( q ) => q.progress - r.progress, near = racers.filter( ( q ) => q !== r && ! q.done && ! q.car.falling ).sort( ( a, b ) => Math.abs( gap( a ) ) - Math.abs( gap( b ) ) );
		return near.find( ( q ) => gap( q ) > 0 && gap( q ) < ARMS.range ) || near.find( ( q ) => gap( q ) <= 0 && gap( q ) > - ARMS.range / 2 ) || null;

	}

	launch( r, racers ) {

		const { car } = r, target = this.target( r, racers ), q = target?.car;
		const far = q ? Math.hypot( q.x - car.x, q.z - car.z ) : 0;
		const m = { by: r, target, t: 0, flight: ARMS.flight + far / ARMS.reach, from: { x: car.x, y: car.y + 1, z: car.z }, locked: false };
		m.aim = q ? { x: q.x, y: q.where.y, z: q.z } : this.ahead( car, car.speed * m.flight + 25, 0 );
		if ( ! q ) m.aim.y += 14;
		this.place( m );
		this.missiles.push( m );
		this.on( 'launch', r, m );

	}

	ahead( car, d, side ) {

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
		if ( m.target && ! m.locked ) {

			const { car } = m.target, left = m.flight - m.t;
			if ( left > ARMS.lock ) m.aim = { x: car.x, y: car.where.y, z: car.z };
			else {

				// Now it bets on the car carrying on like this
				const v = car.vx * Math.sin( car.where.roadYaw ?? car.where.yaw ) + car.vz * Math.cos( car.where.roadYaw ?? car.where.yaw );
				m.aim = this.ahead( car, v * left, car.where.side ); m.locked = true;
				this.on( 'lock', m.target, m );

			}

		}

		this.place( m );
		if ( m.t < m.flight ) return;
		if ( m.target ) for ( const r of racers ) {

			const { car } = r, dx = car.x - m.aim.x, dz = car.z - m.aim.z, d = Math.hypot( dx, dz );
			if ( r === m.by || d > ARMS.blast || Math.abs( car.y - m.aim.y ) > 4 || ! this.touchy( r ) ) continue;
			const k = 1 - 0.5 * d / ARMS.blast, push = 3 * k / ( d || 1 );
			car.hurl( dx * push, ARMS.lift * k, dz * push, ARMS.keep );
			this.spin( r, 1.2 );
			this.blame( 'missile', m.by, r, r === m.target ? 'Direct Hit' : 'Collateral Damage', r === m.target ? ARMS.hitPoints : ARMS.nearPoints );

		} else m.by.style.award( 'Fireworks', ARMS.show, 0, m.by.car );
		this.on( 'boom', m.target || m.by, m );

	}

}
