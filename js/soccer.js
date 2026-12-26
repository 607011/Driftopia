// The locked gate in the far corner of the airport and the football pitch behind it: two wings that
// swing open or fly off their hinges, and a ball to push into a goal. Rules and physics without graphics,
// one per car (Car.soccer); what happened in a step is in feats, the points are given in style.js.
// Where everything is: pitch in the track data (stunt). The walls around it are in obstacles in track.js.
import { seenFrom } from './stunt.js';
import { rigidBody, box, sphere, MotionType, MotionQuality } from 'crashcat';

export const SOCCER = {
	rip: 14,           // m/s straight into the gate that tear its wings off, 1 m/s = 9 "km/h"
	wing: [ 3.4, 0.24 ],   // height and thickness of a wing in m
	wide: 2,           // rad that a wing opens at most
	cost: [ 0.35, 0.12 ],  // share of the speed that it costs to push it open, to tear it off
	ball: 0.5,         // radius in m
	goal: [ 9, 3.2, 3 ],   // width, height and depth of a goal in m
	again: 3,          // s until the ball is back on the spot after a goal
	out: 2,            // s off the pitch after which it is put back as well, or it would get stuck at the fence
	flank: [ 2.5, 25 ],    // with the side of the car while sliding by at least so many degrees: this many times the points
	roll: 25,          // m from the last touch to the goal that double the points, 0 m = pushed over the line
	far: 50,           // m that count at most
	points: { open: 2000, torn: 50000, goal: 100000 },   // flat, no combo: worth a trip straight there
};

export class Soccer {

	constructor( car, physics ) {

		Object.assign( this, { car, physics, pitch: car.track.stunt.pitch, feats: [], wings: [], body: null } );
		const { world, layers } = physics;
		this.body = rigidBody.create( world, {
			motionType: MotionType.DYNAMIC, objectLayer: layers.LOOSE, shape: sphere.create( { radius: SOCCER.ball } ), mass: 5, position: [ 0, 0, 0 ], motionQuality: MotionQuality.LINEAR_CAST,
			friction: 0.5, restitution: 0.55, linearDamping: 0.35, angularDamping: 0.35, gravityFactor: 1.4,
		} );
		this.reset();

	}

	reset() {

		for ( const w of this.wings ) if ( w.body ) rigidBody.remove( this.physics.world, w.body );
		const { gate } = this.pitch;
		// side: which hinge, a: angle, v: its speed. Closed they reach to the middle
		this.wings = [ - 1, 1 ].map( ( side ) => ( { side, x: gate.x + side * gate.width / 2, z: gate.z, a: 0, v: 0, body: null } ) );
		this.opened = this.torn = false; this.goals = 0;
		this.kickOff();

	}

	kickOff() {

		const { x, z } = this.pitch, { world } = this.physics;
		this.wait = this.off = 0;
		this.touch = null;   // the last one: { x, z, flank }
		rigidBody.setTransform( world, this.body, [ x, SOCCER.ball + 0.02, z ], [ 0, 0, 0, 1 ], true );
		rigidBody.setLinearVelocity( world, this.body, [ 0, 0, 0 ] ); rigidBody.setAngularVelocity( world, this.body, [ 0, 0, 0 ] );

	}

	// After every physics step. hull: outline of the car, see cars.js
	step( dt, hull ) {

		this.feats.length = 0;
		this.swing( dt, hull );
		const [ bx, by, bz ] = this.body.position, { x, z, length, width } = this.pitch, { car } = this, [ w, h, d ] = SOCCER.goal;
		if ( this.wait ) { if ( ( this.wait = Math.max( 0, this.wait - dt ) ) === 0 ) this.kickOff(); return; }
		if ( car.touching.shoved === this.body ) {

			const [ right, ahead ] = seenFrom( car, bx, bz );
			this.touch = { x: bx, z: bz, flank: Math.abs( ahead ) < hull.reach + hull.radius * 0.6 && Math.abs( right ) > hull.radius * 0.7 && Math.abs( car.skid ) * 180 / Math.PI > SOCCER.flank[ 1 ] };

		}
		const over = Math.abs( bx - x ) - length / 2 - SOCCER.ball;
		if ( over > 0 && over < d && Math.abs( bz - z ) < w / 2 && by < h ) { this.goals ++; this.wait = SOCCER.again; this.feats.push( { kind: 'goal', n: this.goals, side: Math.sign( bx - x ), flank: !! this.touch?.flank, roll: this.touch ? Math.min( SOCCER.far, Math.hypot( bx - this.touch.x, bz - this.touch.z ) ) : 0 } ); return; }
		this.off = over > 0 || Math.abs( bz - z ) > width / 2 + SOCCER.ball ? this.off + dt : 0;
		if ( this.off > SOCCER.out ) { this.kickOff(); this.feats.push( { kind: 'out' } ); }

	}

	swing( dt, hull ) {

		const { car } = this, L = this.pitch.gate.width / 2, near = Math.hypot( car.x - this.pitch.gate.x, car.z - this.pitch.gate.z ) < L + 6;
		for ( const w of this.wings ) {

			if ( w.body ) continue;
			w.v *= 1 - 1.2 * dt; w.a += w.v * dt;
			if ( Math.abs( w.a ) > SOCCER.wide ) { w.a = Math.sign( w.a ) * SOCCER.wide; w.v *= - 0.3; }
			if ( ! near || car.y > SOCCER.wing[ 0 ] ) continue;
			for ( const e of [ - 1, 0, 1 ] ) {

				// The disc of the car as seen from the hinge: distance and angle, 0 = along the closed wing
				const px = ( w.x - ( car.x + Math.sin( car.yaw ) * hull.reach * e ) ) * w.side, pz = car.z + Math.cos( car.yaw ) * hull.reach * e - w.z, r = hull.radius + SOCCER.wing[ 1 ] / 2, far = Math.hypot( px, pz ), at = Math.atan2( pz, px );
				if ( far > L + r * 0.5 || far < 0.2 ) continue;
				const room = Math.asin( Math.min( 1, r / far ) ), off = at - w.a;
				if ( Math.abs( off ) >= room ) continue;
				if ( Math.abs( car.vz ) >= SOCCER.rip ) { this.tear( hull ); return; }
				if ( ! this.opened ) { this.opened = true; const k = - SOCCER.cost[ 0 ]; car.nudge( 0, 0, car.vx * k, car.vz * k ); this.feats.push( { kind: 'gate', torn: false, speed: car.speed } ); }
				const to = Math.max( - SOCCER.wide, Math.min( SOCCER.wide, at + ( off < 0 ? room : - room ) ) );
				w.v = Math.max( - 6, Math.min( 6, ( to - w.a ) / dt * 0.8 ) ); w.a = to;

			}

		}

	}

	// Both wings off their hinges, from now on they are scrap like the pizza boxes
	tear() {

		const { car, physics: { world, layers } } = this, L = this.pitch.gate.width / 2, [ tall, thick ] = SOCCER.wing, { vx, vz, speed } = car;
		for ( const w of this.wings ) {

			const yaw = this.yaw( w ), mid = [ w.x - w.side * Math.cos( w.a ) * L / 2, tall / 2 + 0.1, w.z + Math.sin( w.a ) * L / 2 ];
			w.body = rigidBody.create( world, {
				motionType: MotionType.DYNAMIC, objectLayer: layers.LOOSE, shape: box.create( { halfExtents: [ L / 2, tall / 2, thick / 2 ] } ), mass: 14, position: mid, quaternion: [ 0, Math.sin( yaw / 2 ), 0, Math.cos( yaw / 2 ) ],
				friction: 0.5, restitution: 0.2, linearDamping: 0.3, angularDamping: 0.5, gravityFactor: 1.4,
			} );
			rigidBody.setLinearVelocity( world, w.body, [ vx * 1.1 + w.side * 4, 5 + speed * 0.15, vz * 1.25 ] );
			rigidBody.setAngularVelocity( world, w.body, [ Math.sign( vz ) * 5, w.side * 4, w.side * 2.5 ] );

		}

		const k = - SOCCER.cost[ 1 ];
		car.nudge( 0, 0, vx * k, vz * k );
		this.opened = this.torn = true;
		this.feats.push( { kind: 'gate', torn: true, speed } );

	}

	// Heading of a wing for display, its length runs along x
	yaw( w ) { return w.side * w.a; }

}
