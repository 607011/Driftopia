// Fight mode for multiplayer races: points for ramming, shoving others off the road and
// over the edge. Rules only, without graphics, so that the test driver can check them.
export const FIGHT = {
	from: 1,          // m/s more towards the other than the other way round, from which a ram counts
	points: 100,      // for each of these m/s
	most: 800,        // for a single ram
	rear: 0.5,        // share for ramming the nose or tail instead of the side
	pause: 1,         // seconds without contact before the same rival is worth points again
	off: 1000,        // shoved off the road, or into the rail
	fall: 5000,       // shoved over the edge, including what was already paid for off
	blame: 3,         // seconds after a ram in which leaving the road is the attacker's doing
	rail: 1.5,        // the same for hitting the rail
	knock: 2,         // m/s with which the rail has to be hit
	wait: 1.5,        // seconds off the road before off is paid; a slow fall earns the rest later
	spare: 4,         // seconds after being shoved off during which nobody earns that again
};

// What a computer may claim for somebody else over the net: kind and the most it is worth. Rams are not among them,
// everybody sees their own
const CLAIMS = { Oiled: ['oil', 400], 'Direct Hit': ['missile', 1000], 'Collateral Damage': ['missile', 400], 'Over the Edge': ['fall', FIGHT.fall], 'Shoved Off': ['off', FIGHT.off], 'Into the Rail': ['rail', FIGHT.off] };

// Who rammed whom? a and b: { x, z, vx, vz, yaw } of the parts that touch, side: b is hit on its
// side. road: yaw of the road. Returns the lead of a over b in m/s, seen from b: only the
// speed across b's side counts (or along b, for nose and tail). What both share along the road is
// taken out first, otherwise two cars side by side at slightly different angles would both be ramming.
export function lead( a, b, side, road ) {

	const f = [ Math.sin( road ), Math.cos( road ) ], p = a.vx * f[ 0 ] + a.vz * f[ 1 ], q = b.vx * f[ 0 ] + b.vz * f[ 1 ];
	const flow = p * q > 0 ? Math.sign( p ) * Math.min( Math.abs( p ), Math.abs( q ) ) : 0;
	const n = side ? [ - Math.cos( b.yaw ), Math.sin( b.yaw ) ] : [ Math.sin( b.yaw ), Math.cos( b.yaw ) ];
	const to = Math.sign( ( b.x - a.x ) * n[ 0 ] + ( b.z - a.z ) * n[ 1 ] ) || 1;
	const across = ( v ) => to * ( ( v.vx - flow * f[ 0 ] ) * n[ 0 ] + ( v.vz - flow * f[ 1 ] ) * n[ 1 ] );
	return across( a ) - Math.abs( across( b ) );

}

export class Fight {

	// on( kind, attacker, victim, gain, name ): 'ram' | 'off' | 'rail' | 'fall'
	constructor( on = () => {} ) { this.on = on; this.tell = null; this.pairs = new Map(); }

	pay( kind, r, victim, name, base ) {

		if ( r.done ) return;
		if (r.net) {   // the points are booked where this car is driven

			if (kind !== 'ram') { this.tell?.({ k: 'pay', by: r.no, name, base }); this.on(kind, r, victim, 0, name); }
			return;

		}
		const gain = r.style.award( name, base, 0, r.car );
		r.fight = ( r.fight || 0 ) + gain;
		this.on( kind, r, victim, gain, name );

	}

	// The victim's computer says what this one's driver has earned
	hear(r, victim, { name, base }) {

		const claim = Object.hasOwn(CLAIMS, name) && CLAIMS[name];
		if (claim && base > 0) this.pay(claim[0], r, victim, name, Math.min(claim[1], base));

	}

	// Two cars touch, before they are pushed apart. i and j: the parts, nx, nz: from i to j
	contact( a, b, i, j, nx, nz, time ) {

		const key = a.i * 64 + b.i, pair = this.pairs.get( key ) || { touched: - 9, spent: false };
		this.pairs.set( key, pair );
		if ( time - pair.touched > FIGHT.pause ) pair.spent = false;
		pair.touched = time;
		if ( a.done || b.done ) return;

		const road = b.car.where.roadYaw ?? b.car.where.yaw;
		// Side or end? Between the discs of a car it is always the side
		const flank = ( v, o ) => Math.abs( nx * Math.cos( v.yaw ) - nz * Math.sin( v.yaw ) ) > 0.7 || Math.abs( ( o.x - v.cx ) * Math.sin( v.yaw ) + ( o.z - v.cz ) * Math.cos( v.yaw ) ) < v.reach;
		const sideB = flank( j, i ), sideA = flank( i, j ), ab = lead( i, j, sideB, road ), ba = lead( j, i, sideA, road );
		const [ r, victim, by, side ] = ab >= ba ? [ a, b, ab, sideB ] : [ b, a, ba, sideA ];
		const old = victim.hurt;
		if ( by < FIGHT.from ) { if ( old && ! old.off && ( old.by === a || old.by === b ) ) old.time = time; return; }   // still pushing
		if ( ! old?.off ) victim.hurt = { by: r, time, clean: ! victim.car.touching.rail, off: 0 };
		if ( pair.spent ) return;
		pair.spent = true;
		this.pay( 'ram', r, victim, ! side ? 'Rear-Ender' : by < 3 ? 'Nudge' : by < 6 ? 'Side Swipe' : 'Body Slam', Math.min( FIGHT.most, FIGHT.points * by ) * ( side ? 1 : FIGHT.rear ) );

	}

	// Every step for every car, before style.step: does a victim leave the road?
	watch( r, time ) {

		const { car } = r, h = r.hurt, spared = time < ( r.spared || 0 );
		r.style.pushed = false;
		if ( ! h ) return;
		const end = ( kind, name, base, over = true ) => {

			if ( over ) r.hurt = null;
			if ( ! kind || r.done || ( spared && ! h.paid ) ) return;
			r.spared = time + FIGHT.spare;
			this.pay( kind, h.by, r, name, base );

		};
		if ( car.event === 'respawn' ) end();
		else if ( ! h.off && time - h.time > FIGHT.blame ) end();
		else if ( car.event === 'fall' ) { r.style.pushed = true; end( 'fall', 'Over the Edge', FIGHT.fall - ( h.paid || 0 ) ); }
		else if ( h.off ) {

			const back = car.where.road;
			if ( h.paid ) { if ( back ) end(); }
			else if ( back || time - h.off > FIGHT.wait ) { end( 'off', 'Shoved Off', FIGHT.off, back ); h.paid = spared ? 0 : FIGHT.off; }

		}
		else if ( ! car.where.road ) h.off = time;
		else if ( h.clean && car.touching.rail && car.hit > FIGHT.knock && time - h.time < FIGHT.rail ) end( 'rail', 'Into the Rail', FIGHT.off );

	}

}
