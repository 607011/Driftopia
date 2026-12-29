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
	const push = ( end, [ nx, nz, depth ] ) => {

		// Turning helps with a glancing touch and not at all head on
		const lever = end * L * ( Math.cos( car.yaw ) * nx - Math.sin( car.yaw ) * nz ), turn = car.twirl ? 0 : Math.max( - ENDS.most, Math.min( ENDS.most, ENDS.turn * depth * lever / ( L * L ) ) );
		car.yaw += turn;
		const d = Math.max( 0, depth - turn * lever ), into = Math.max( 0, - car.vx * nx - car.vz * nz );
		// On four wheels the wall has to turn the car as well, as a blow beside its middle does: the tyres hold it
		// where it points, and once across a narrow passage it would be stuck there for good
		const I = ! car.twirl && car.chassis?.inertia.yaw, blow = I ? Math.max( 0, into - car.yawRate * lever ) / ( 1 + lever * lever / I ) : into;
		if ( I ) car.yawRate += blow * lever / I;
		car.shift( nx * d, nz * d, nx * blow, nz * blow );   // no bounce, or it would hop along the rail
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
