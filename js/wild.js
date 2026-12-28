// Open desert (tracks with returns): what happens beyond the guard rail. Rails are only as high as they
// look, so a good jump clears them. Outside they are solid as well, and only ramps lead back onto the road.
// Without graphics and without physics engine: it only corrects the car after a step.
import { seenFrom } from './stunt.js';
import { ENDS } from './ends.js';

export const WILD = {
	rail: 0.55,      // height of the rail above the road, as drawn in world.js
	over: 0.4,       // so high above the road the wheels have to be to clear it
	wide: 0.6,       // thickness of the rail
	floor: - 0.3,    // height of the sand
	drag: 0.3,       // share of the vehicle's offroad drag
	bounce: 0.15,
	cut: 140,        // m that may be skipped between leaving the road and coming back
	far: 260,        // m from the road where the desert ends
	ramp: { width: 5, length: 12, height: 3, turn: 40 },   // turn: angle to the road in degrees
};
const R = 0.5;   // ball in car.js

// The desert of a track: def.returns is a list of ramps { leg, at, side, turn }, at is where their high end stands
export class Wild {

	constructor( { def, samples, length, garage, half, onLeg, at, halfAt, heightAt } ) {

		Object.assign( this, { length, heightAt, halfAt } );
		// The spiral cannot be left. From outside it is one round block, everything else a wall down to the sand
		this.block = garage && { x: garage.x, z: garage.z, r: garage.r + half + 1.25 };
		const inBlock = ( p ) => this.block && Math.hypot( p.x - this.block.x, p.z - this.block.z ) < this.block.r - 1;
		this.closed = ( p ) => garage && p.s > garage.paved && p.s < garage.s1 && inBlock( p );
		this.walls = samples.map( ( p, index ) => ( { p, index } ) ).filter( ( { p } ) => ! ( garage && p.s > garage.s0 && p.s < garage.s1 && inBlock( p ) ) );
		this.ramps = def.returns.map( ( o ) => {

			const s = onLeg( o ), p = at( s ), { width, length: long, height } = WILD.ramp, turn = ( o.turn || WILD.ramp.turn ) * Math.PI / 180;
			const yaw = p.yaw + o.side * turn, out = o.side * ( halfAt( s ) + WILD.wide + 0.3 + ( width / 2 + 0.4 ) * Math.cos( turn ) );
			return { s, side: o.side, yaw, width, length: long, height: height + p.b, x: p.x - Math.cos( p.yaw ) * out - Math.sin( yaw ) * long, z: p.z + Math.sin( p.yaw ) * out - Math.cos( yaw ) * long };

		} );

	}

	// Sand or ramp, plus where the nearest road is
	ground( x, z ) {

		let bd = Infinity, best = null;
		for ( const w of this.walls ) { const d = ( w.p.x - x ) ** 2 + ( w.p.z - z ) ** 2; if ( d < bd ) { bd = d; best = w; } }
		const { p, index } = best, dx = x - p.x, dz = z - p.z, s = ( p.s + dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ) + this.length ) % this.length;
		const g = { index, s, side: - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw ), half: this.halfAt( s ), roadY: this.heightAt( s ), roadYaw: p.yaw, yaw: p.yaw, y: WILD.floor, slope: 0, road: false, away: Math.sqrt( bd ) };
		for ( const k of this.ramps ) {

			const [ u, v ] = seenFrom( k, x, z );
			if ( Math.abs( u ) < k.width / 2 + 0.4 && v > 0 && v < k.length ) Object.assign( g, { y: WILD.floor + v / k.length * k.height, slope: k.height / k.length, yaw: k.yaw, ramp: k } );

		}

		return g;

	}

	// After every step of a car that is out there. Returns true once it is back above the road
	collide( car ) {

		const g = car.where, low = car.y - R, side = Math.sign( g.side ), gap = Math.abs( g.side ) - g.half - WILD.wide;
		const long = car.hull.reach + car.hull.radius - R, ends = ENDS.on ? long * Math.abs( Math.sin( car.yaw - g.roadYaw ) ) : 0;   // how far nose or tail stick out towards the road, see ends.js
		if ( gap < R + ends ) {

			if ( low < g.roadY + WILD.over ) this.push( car, - Math.cos( g.roadYaw ) * side, Math.sin( g.roadYaw ) * side, R + ends - gap );
			else if ( gap <= 0 ) return true;

		}

		const b = this.block;
		if ( b ) { const dx = car.x - b.x, dz = car.z - b.z, d = Math.hypot( dx, dz ) || 1; if ( d < b.r + R ) this.push( car, dx / d, dz / d, b.r + R - d ); }

		// Ramps: closed at the sides and at the high end
		for ( const k of this.ramps ) {

			const [ u, v ] = seenFrom( k, car.x, car.z ), w = k.width / 2 + 0.4 + R - Math.abs( u ), l = k.length + R - v, sin = Math.sin( k.yaw ), cos = Math.cos( k.yaw );
			if ( w <= 0 || l <= 0 || v <= 0 || low > WILD.floor + Math.min( 1, v / k.length ) * k.height - 0.5 ) continue;
			if ( l < w ) this.push( car, sin, cos, l ); else this.push( car, - cos * Math.sign( u ), sin * Math.sign( u ), w );

		}

		return false;

	}

	push( car, nx, nz, d ) {

		const v = Math.min( 0, car.vx * nx + car.vz * nz ) * - ( 1 + WILD.bounce );
		car.shift( nx * d, nz * d, nx * v, nz * v );
		car.touching.rail = true;

	}

	// Metres of road skipped by coming back at s after leaving at left; negative = lost some
	skipped( left, s ) { const d = ( s - left + this.length ) % this.length; return d > this.length / 2 ? d - this.length : d; }

}
