// Street lamps of a city: candy canes along the streets. Whoever drives into one tears it off, and it flies and
// tumbles like the gate of the Gymkhana. Without graphics, those are in cityview.js, their light in glow.js.
import {
	createWorldSettings, createWorld, addBroadphaseLayer, addObjectLayer, enableCollision,
	updateWorld, rigidBody, box, sphere, compound, MotionType, MotionQuality,
} from 'crashcat';
import { CITY, PATH, PASSAGE, Grid, away } from './city.js';

export const LAMPS = {
	every: 27,         // m along a street, on alternating sides
	apart: 17,         // m, never closer together
	beside: 0.7,       // m from the edge of the street
	high: 5.2, arm: 1.5,   // m, height of the bend, how far the lamp hangs out over the street
	thick: 0.13,       // m, half the thickness of the post
	cost: [ 0.2, 1.5 ],    // speed it takes to tear one off: at most this share, at most so many m/s
	tip: 6,            // m/s, below that it only tips over
	lift: [ 3, 0.2 ], // m/s upwards, and for every m/s of the car on top
	spin: [ 0.13, 5 ], // rad/s head over heels for every m/s of the car, at most
	points: [ 1000, 60 ],  // for running one down, and for every m/s on top
	nitro: 0.08,       // nitro on top
	night: 2,          // times as many while they shine
};

export const LIT = new Set( [ 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk', 'trunk_link', 'pedestrian' ] );

export class Lamps {

	// list: { x, z, yaw (towards the street), head: [ x, z ] below the light, down: 1 once it is torn off, body: from then on, gone: sunk in the river }
	constructor( city ) {

		this.city = city; this.list = []; this.near = new Grid(); this.scrap = []; this.world = null;
		let side = 1;
		// The wide streets first, they get the best places
		for ( const s of city.streets.filter( ( s ) => ! ( s.flags & ( PATH | PASSAGE ) ) && ! s.over && LIT.has( s.kind ) ).sort( ( a, b ) => b.width - a.width ) ) {

			let left = LAMPS.every / 2;
			for ( let i = 1; i < s.P.length; i ++ ) {

				const [ a, b ] = s.P[ i - 1 ], [ c, d ] = s.P[ i ], l = Math.hypot( c - a, d - b ), ux = ( c - a ) / l, uz = ( d - b ) / l;
				if ( ! l ) continue;
				let at = left;
				for ( ; at < l; at += LAMPS.every ) {

					// A little to and fro, or on the other side, if something is in the way
					const spot = [ side, - side ].flatMap( ( e ) => [ 0, 3, - 3, 6, - 6 ].map( ( o ) => [ e, at + o ] ) ).find( ( [ e, u ] ) => u >= 0 && u <= l && this.fits( ...this.beside( a + ux * u, b + uz * u, ux, uz, s.width / 2, e ) ) );
					if ( ! spot ) continue;
					const [ e, u ] = spot, [ x, z ] = this.beside( a + ux * u, b + uz * u, ux, uz, s.width / 2, e ), yaw = Math.atan2( - uz * e, ux * e );
					const lamp = { i: this.list.length, x, z, yaw, head: [ x + Math.sin( yaw ) * LAMPS.arm, z + Math.cos( yaw ) * LAMPS.arm ], down: 0, body: null };
					this.list.push( lamp ); this.near.add( lamp, [ x, x, z, z ] );
					side = - e;

				}

				left = at - l;

			}

		}

	}

	beside( x, z, ux, uz, half, e ) { const t = ( half + LAMPS.beside ) * e; return [ x + uz * t, z - ux * t ]; }

	// apart: m to the next lamp
	fits( x, z, apart = LAMPS.apart ) {

		const { city } = this, [ x0, x1, z0, z1 ] = city.area, far = ( r, L, at ) => L.every( ( o ) => { const [ a, b ] = at( o ); return Math.hypot( a - x, b - z ) > r; } );
		if ( x < x0 + 2 || x > x1 - 2 || z < z0 + 2 || z > z1 - 2 || city.wet( x, z ) || city.land && ! city.land.inTown( x, z ) || city.railed( x, z, 2 ) || city.yard( x, z, 1.5 ) || city.shops.some( ( s ) => Math.hypot( s.x - x, s.z - z ) < 14 ) ) return false;
		if ( [ [ 0, 0 ], [ 0.5, 0 ], [ - 0.5, 0 ], [ 0, 0.5 ], [ 0, - 0.5 ] ].some( ( [ a, b ] ) => city.house( x + a, z + b ) ) || city.ceiling( x, z ) < 99 ) return false;
		if ( city.roads.at( x, z ).some( ( o ) => ! ( o.street.flags & PATH ) && away( x, z, o.a, o.b ) < o.half + 0.35 ) ) return false;
		if ( city.jumps.some( ( j ) => { const s = ( x - j.x ) * Math.sin( j.yaw ) + ( z - j.z ) * Math.cos( j.yaw ), t = ( x - j.x ) * Math.cos( j.yaw ) - ( z - j.z ) * Math.sin( j.yaw ); return s > - 45 && s < 45 && Math.abs( t ) < 5; } ) ) return false;   // run-up and landing
		return far( apart, [ ...this.near.around( x - apart, x + apart, z - apart, z + apart ) ], ( o ) => [ o.x, o.z ] ) && far( 1.8, city.trees, ( t ) => t ) && far( 2.5, city.lights.lines, ( l ) => l.pole );

	}

	// Once per physics step. Returns the lamps that were just torn off, by: index of the car
	step( dt, cars ) {

		const hit = [];
		cars.forEach( ( car, i ) => {

			if ( car.falling || car.speed < 0.3 || car.y > 3 ) return;
			// The outline of the car, with the way it makes in this step
			const s = Math.sin( car.yaw ), c = Math.cos( car.yaw ), ahead = car.speed * dt + LAMPS.thick, w = car.hull.radius + ahead * Math.abs( Math.sin( car.skid ) ) + LAMPS.thick, l = car.hull.reach + car.hull.radius + ahead;
			for ( const p of this.near.around( car.x - l, car.x + l, car.z - l, car.z + l ) ) {

				const dx = p.x - car.x, dz = p.z - car.z, side = dx * c - dz * s;
				if ( p.down || Math.abs( side ) > w || Math.abs( dx * s + dz * c ) > l ) continue;
				this.tear( p, car, side / w );
				p.by = i; hit.push( p );

			}

		} );
		if ( this.world ) this.fly( dt, cars );
		return hit;

	}

	// Off its foot. aside: where on the bumper, - 1 to 1
	tear( p, car, aside ) {

		const { world, layers, shape } = this.yard, { vx, vz, speed } = car, ux = vx / speed, uz = vz / speed, c = Math.cos( car.yaw ), s = Math.sin( car.yaw );
		// The bumper kicks the foot away, so the top comes back over the car. When slow it only tips over ahead
		const { lift, spin, tip } = LAMPS, turn = speed > tip ? Math.min( spin[ 1 ], speed * spin[ 0 ] ) : - 0.9, off = aside * speed * 0.3;
		p.down = 1;
		p.body = rigidBody.create( world, {
			motionType: MotionType.DYNAMIC, objectLayer: layers.LOOSE, shape, mass: 60, position: [ p.x, 0.12, p.z ], quaternion: [ 0, Math.sin( p.yaw / 2 ), 0, Math.cos( p.yaw / 2 ) ],
			friction: 0.55, restitution: 0.25, linearDamping: 0.15, angularDamping: 0.4, gravityFactor: 1.4, motionQuality: MotionQuality.LINEAR_CAST,
		} );
		rigidBody.setLinearVelocity( world, p.body, [ vx * 0.95 + c * off, speed > tip ? lift[ 0 ] + speed * lift[ 1 ] : 0, vz * 0.95 - s * off ] );
		rigidBody.setAngularVelocity( world, p.body, [ - uz * turn, - aside * speed * 0.12, ux * turn ] );
		this.scrap.push( p );
		const k = - Math.min( LAMPS.cost[ 0 ], LAMPS.cost[ 1 ] / speed );
		car.nudge( 0, 0, vx * k, vz * k );

	}

	get yard() { return this.world ??= this.scrapyard(); }
	drop( p ) { rigidBody.remove( this.world.world, p.body ); p.body = null; this.scrap.splice( this.scrap.indexOf( p ), 1 ); }

	// A world of their own for the torn off ones, because everybody shares them: every car has its own physics
	scrapyard() {

		const settings = createWorldSettings();
		settings.gravity = [ 0, - 9.81, 0 ];
		const moving = addBroadphaseLayer( settings ), still = addBroadphaseLayer( settings );
		const LOOSE = addObjectLayer( settings, moving ), SHELL = addObjectLayer( settings, moving ), SUNK = addObjectLayer( settings, moving ), BITS = addObjectLayer( settings, moving ), SOLID = addObjectLayer( settings, still ), FLOOR = addObjectLayer( settings, still );
		for ( const [ a, b ] of [ [ LOOSE, LOOSE ], [ LOOSE, SHELL ], [ LOOSE, SOLID ], [ LOOSE, FLOOR ], [ SUNK, SOLID ], [ BITS, SHELL ], [ BITS, SOLID ], [ BITS, FLOOR ] ] ) enableCollision( settings, a, b );
		const world = createWorld( settings ), [ x0, x1, z0, z1 ] = this.city.area, { high, arm, thick } = LAMPS, straight = high / 2;
		rigidBody.create( world, { motionType: MotionType.STATIC, objectLayer: FLOOR, shape: box.create( { halfExtents: [ ( x1 - x0 ) / 2 + 60, 1, ( z1 - z0 ) / 2 + 60 ] } ), position: [ ( x0 + x1 ) / 2, - 1, ( z0 + z1 ) / 2 ], friction: 0.7, restitution: 0.2 } );
		// Post, hook and sweet. Its origin is the foot, as on screen
		const flat = [ 0, 0, 0, 1 ], shape = compound.create( { children: [
			{ shape: box.create( { halfExtents: [ thick, straight, thick ] } ), position: [ 0, straight, 0 ], quaternion: flat },
			{ shape: box.create( { halfExtents: [ thick, thick, arm / 2 ] } ), position: [ 0, high - thick, arm / 2 ], quaternion: flat },
			{ shape: sphere.create( { radius: 0.36 } ), position: [ 0, high - 0.85, arm ], quaternion: flat },
		] } );
		return { world, shape, layers: { LOOSE, SHELL, SUNK, SOLID, BITS }, shells: new Map(), walls: new Set() };

	}

	fly( dt, cars ) {

		const { world, layers, shells, walls } = this.world, { city } = this;
		// The cars shove them around
		for ( const car of cars ) if ( ! shells.has( car ) ) shells.set( car, rigidBody.create( world, { motionType: MotionType.KINEMATIC, objectLayer: layers.SHELL, shape: box.create( { halfExtents: [ car.hull.radius * 0.95, 0.45, car.hull.reach + car.hull.radius ] } ), position: [ 0, - 500, 0 ], friction: 0.3, restitution: 0.1, allowSleeping: false } ) );
		for ( const [ car, body ] of shells ) {

			const turn = [ 0, Math.sin( car.yaw / 2 ), 0, Math.cos( car.yaw / 2 ) ], to = [ car.x, car.y, car.z ], [ x, y, z ] = body.position;
			if ( ! cars.includes( car ) || car.falling ) to[ 1 ] = - 500;
			if ( Math.hypot( to[ 0 ] - x, to[ 1 ] - y, to[ 2 ] - z ) > 3 ) { rigidBody.setTransform( world, body, to, turn, false ); rigidBody.setLinearVelocity( world, body, [ 0, 0, 0 ] ); rigidBody.setAngularVelocity( world, body, [ 0, 0, 0 ] ); }   // not driven there
			else rigidBody.moveKinematic( body, to, turn, dt );

		}

		for ( const p of this.flying ) {

			const [ x, y, z ] = p.body.centerOfMassPosition;
			if ( ! p.seen || Math.hypot( x - p.seen[ 0 ], z - p.seen[ 1 ] ) > 8 ) {

				p.seen = [ x, z ];
				for ( const o of city.around( x, z, 20 ) ) if ( ! walls.has( o ) ) {

					walls.add( o );
					rigidBody.create( world, { motionType: MotionType.STATIC, objectLayer: layers.SOLID, shape: box.create( { halfExtents: [ o.w / 2, ( o.to - o.from ) / 2, o.l / 2 ] } ), position: [ o.x, ( o.to + o.from ) / 2, o.z ], quaternion: [ 0, Math.sin( o.yaw / 2 ), 0, Math.cos( o.yaw / 2 ) ], friction: 0.4, restitution: 0.3 } );

				}

			}

			// The floor has no holes, so over a river they leave it, never to be seen again
			if ( ! p.sunk && y < 1.5 && city.sinks( x, z ) ) { p.sunk = true; rigidBody.setObjectLayer( world, p.body, layers.SUNK ); }
			if ( y < CITY.bed - 3 ) { this.drop( p ); p.gone = true; }

		}

		updateWorld( world, undefined, dt );

	}

	// Torn off and still on the move
	get flying() { return this.scrap.filter( ( p ) => ! p.body.sleeping ); }

	// All upright again. Returns those that were not
	reset() {

		const lay = this.list.filter( ( p ) => p.down );
		this.world = null; this.scrap = [];
		for ( const p of lay ) Object.assign( p, { down: 0, body: null, seen: null, sunk: false, gone: false } );
		return lay;

	}

}

// What a lamp pays that a car runs down, speed in m/s
export function lampPoints( speed, night ) { return ( LAMPS.points[ 0 ] + LAMPS.points[ 1 ] * speed ) * ( night ? LAMPS.night : 1 ); }
