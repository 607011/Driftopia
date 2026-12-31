// Nose and tail of a car against rails and walls. The physics only know the ball in the middle, so without
// this both would stick deep in whatever the car hits. Two more discs sit where the car ends. On the tracks they
// are as wide as the ball: they never touch anything while the car drives alongside a rail, so no road gets any
// narrower and clean laps take as long as ever. In a city they are as wide as the car.
// Rocks and stacks of donuts are left to the ball alone: tails wipe across them all the time in a good donut.
// Without graphics.
export const ENDS = {
	on: true,
	turn: 0.5,       // share of the way out that the car turns away from the wall, the rest is a push
	most: 0.05,      // rad at most per step
	brush: 2.5,      // m/s, the tail may touch as gently as this without it counting: it does so in every good drift. Only while sliding
	skin: 0.03,      // m from the rail that still count as touching it
	low: 0.3,        // m, whatever ends that little above the wheels is no wall, for example the ramp below them. More on a slope, for long cars
	// Realistic physics only. rub: friction of a wall against the force of the blow. It costs speed and holds on to the nose: from
	// about 60 degrees on the wall no longer turns the car back into the road, it stays where it has crashed.
	// back: share of the speed it bounces back with, in blows harder than so many m/s, or it would hop along the rail
	// tight: wedged in, nose and tail against different walls within so many steps and slower than so many m/s, nothing rubs, or it
	// would never get out of a narrow passage again
	rub: 0.55, back: [0.18, 4], tight: [150, 4],
};

// Way out of a disc at ( px, pz ) from an upright box { x, z, yaw, w, l }, seen from ( cx, cz ), the middle of the car:
// it comes out where it went in, however thin the box is. Returns [ nx, nz, depth ] or null
export function clear( o, cx, cz, px, pz, r ) {

	const s = Math.sin( o.yaw ), c = Math.cos( o.yaw ), a = o.w / 2, b = o.l / 2;
	const u0 = ( cx - o.x ) * c - ( cz - o.z ) * s, v0 = ( cx - o.x ) * s + ( cz - o.z ) * c, u1 = ( px - o.x ) * c - ( pz - o.z ) * s, v1 = ( px - o.x ) * s + ( pz - o.z ) * c;
	const world = ( nu, nv, depth ) => [ nu * c + nv * s, - nu * s + nv * c, depth ];
	// Through which side does the way from the middle to the disc enter the box?
	let from = - Infinity, to = 1, nu = 0, nv = 0;
	for ( const [ p, d, h, side ] of [ [ u0, u1 - u0, a, 0 ], [ v0, v1 - v0, b, 1 ] ] ) {

		if ( Math.abs( d ) < 1e-9 ) { if ( Math.abs( p ) >= h ) from = Infinity; continue; }
		const t = ( - Math.sign( d ) * h - p ) / d;
		if ( t > from ) { from = t; [ nu, nv ] = side ? [ 0, - Math.sign( d ) ] : [ - Math.sign( d ), 0 ]; }
		to = Math.min( to, ( Math.sign( d ) * h - p ) / d );

	}
	if ( from > to || from > 1 ) {

		const du = u1 - Math.max( - a, Math.min( a, u1 ) ), dv = v1 - Math.max( - b, Math.min( b, v1 ) ), d = Math.hypot( du, dv );
		return d > 1e-6 && d < r ? world( du / d, dv / d, r - d ) : null;

	}
	return from < 0 ? null : world( nu, nv, ( nu ? a : b ) + r - ( nu ? u1 * nu : v1 * nv ) );   // the middle itself is inside: the ball sees to that

}

// After every step of the physics. ball: its radius, r: that of the discs, walls: boxes as above with the heights low and high
export function keepOut( car, ball, walls, r = ball ) {

	const L = car.hull.reach + car.hull.radius - r;
	if ( ! ENDS.on || L <= 0 || car.falling || car.sunk ) return;
	const { x, z } = car, foot = car.y - ball + ENDS.low + L * Math.abs( car.where.slope || 0 ), head = car.y + ball, near = [];
	for ( const o of walls ) { const far = L + r + Math.hypot( o.w, o.l ) / 2; if ( Math.abs( o.x - x ) < far && Math.abs( o.z - z ) < far && o.high > foot && o.low < head ) near.push( o ); }
	const met = car.met ??= {}, now = car.metAt = (car.metAt || 0) + 1, { 1: nose, [-1]: tail } = met, fresh = (m) => m && now - m[2] < ENDS.tight[0],
		mu = car.speed < ENDS.tight[1] && fresh(nose) && fresh(tail) && nose[0] * tail[0] + nose[1] * tail[1] < 0.5 ? 0 : ENDS.rub, I = !car.twirl && car.chassis?.inertia.yaw, [before] = car.trail.slice(-1);
	// The ball has hit something by itself, without friction: that is made up for here
	if (I && before && (car.touching.rail || car.touching.block)) {

		const jx = car.vx - before[0], jz = car.vz - before[1], v = Math.hypot(car.vx, car.vz), k = v > 0.1 ? Math.min(1, mu * Math.hypot(jx, jz) / v) : 0;
		car.shift(0, 0, -car.vx * k, -car.vz * k);

	}
	const push = ( end, [ nx, nz, depth ] ) => {

		met[end] = [nx, nz, now];
		// How far the end moves in a direction when the car turns
		const arm = (x, z) => end * L * (Math.cos(car.yaw) * x - Math.sin(car.yaw) * z);
		// Turning helps with a glancing touch and not at all head on
		const lever = arm(nx, nz), into = Math.max( 0, - car.vx * nx - car.vz * nz );
		if (I) {

			// On four wheels it is a real blow at the end of the car: the wall pushes it away, which turns it into the road, and rubs
			// along it, which turns it into the wall
			const hit = Math.max(0, into - car.yawRate * lever), goal = hit * (1 + (hit > ENDS.back[1] ? ENDS.back[0] : 0));
			const hold = arm(-nz, nx), along = car.vz * nx - car.vx * nz + car.yawRate * hold, nn = 1 + lever * lever / I, tt = 1 + hold * hold / I, nt = lever * hold / I;
			// Either the nose sticks where it hit, or it slides on against the friction
			let blow = (goal * tt + along * nt) / (nn * tt - nt * nt), rub = (-along - nt * blow) / tt;
			if (blow < 0 || Math.abs(rub) > mu * blow) { const k = -Math.sign(along) * mu; blow = goal / Math.max(0.3, nn + k * nt); rub = k * blow; }
			if (!hit) blow = rub = 0;
			car.yawRate += (blow * lever + rub * hold) / I;
			// Pushed out of the wall it turns only as far as the friction lets it
			const free = Math.sign(lever) * Math.max(0, Math.abs(lever) - mu * Math.abs(hold)), turn = Math.max(-ENDS.most, Math.min(ENDS.most, ENDS.turn * depth * free / (L * L))), d = Math.max(0, depth - turn * lever);
			car.yaw += turn;
			car.shift(nx * d, nz * d, nx * blow - nz * rub, nz * blow + nx * rub);

		} else {

			const turn = car.twirl ? 0 : Math.max( - ENDS.most, Math.min( ENDS.most, ENDS.turn * depth * lever / ( L * L ) ) );
			car.yaw += turn;
			const d = Math.max( 0, depth - turn * lever );
			car.shift( nx * d, nz * d, nx * into, nz * into );   // no bounce, or it would hop along the rail

		}
		return end > 0 || ! car.marks || into > ENDS.brush;

	};
	for ( const end of [ 1, - 1 ] ) {

		const at = () => [ car.x + Math.sin( car.yaw ) * L * end, car.z + Math.cos( car.yaw ) * L * end ];
		for ( const p of car.planks ) if ( p.on ) {

			const [ px, pz ] = at(), depth = ( px - p.x ) * p.nx + ( pz - p.z ) * p.nz;   // the rail, as moveFloor has put it
			const felt = depth < r ? push( end, [ p.nx, p.nz, r - depth ] ) : ( end > 0 || ! car.marks ) && depth < r + ENDS.skin;
			if ( felt ) car.touching.rail = true;

		}
		for ( const o of near ) { const out = clear( o, car.x, car.z, ...at(), r ); if ( out && push( end, out ) ) car.touching[ o.sort || 'rail' ] = true; }

	}

}
