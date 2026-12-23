// Fahrphysik: eine unsichtbare, rollende Kugel. Portiert und angepasst aus
// Starter Kit Racing (MIT, (c) 2023 Kenney, (c) 2026 mrdoob), siehe LICENSES.txt.
import {
	createWorldSettings, createWorld, addBroadphaseLayer, addObjectLayer, enableCollision,
	registerAll, updateWorld, rigidBody, box, sphere, MotionType, MotionQuality,
} from 'crashcat';
import { offset } from './track.js';
import { TUNING } from './setup.js';

const KMH = 92.3;   // Anzeige-km/h je Einheit Motorleistung

// Alle Werte fürs Fahrgefühl stehen in setup.js
export const STEP = 1 / 60;
const R = 0.5;
const lerp = ( a, b, t ) => a + ( b - a ) * Math.min( 1, t );
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
let registered = false;

export function createPhysics( track, tuning ) {

	if ( ! registered ) { registerAll(); registered = true; }

	const settings = createWorldSettings();
	settings.gravity = [ 0, - 9.81, 0 ];
	const bpMove = addBroadphaseLayer( settings ), bpStatic = addBroadphaseLayer( settings );
	const MOVE = addObjectLayer( settings, bpMove ), STATIC = addObjectLayer( settings, bpStatic );
	enableCollision( settings, MOVE, STATIC );
	enableCollision( settings, MOVE, MOVE );
	const world = createWorld( settings );
	const fixed = { motionType: MotionType.STATIC, objectLayer: STATIC };

	// Fahrbahn: eine einzige glatte Platte, die jeden Schritt unter die Kugel geschoben
	// und passend zum Höhenprofil geneigt wird. Ein Dreiecksnetz ließe die Kugel an
	// jeder Naht hüpfen.
	const S = track.samples;
	const floor = rigidBody.create( world, {
		...fixed, shape: box.create( { halfExtents: [ 8, 1, 8 ] } ),
		position: [ 0, - 1, 0 ], friction: tuning.friction, restitution: 0,
	} );

	// Rückwand jeder Schanze, falls jemand von hinten dagegenfährt
	for ( const f of track.features ) if ( f.type === 'ramp' ) {

		const p = { ...track.at( f.s1 - 0.35 ), h: track.halfAt( f.s1 ) }, h = f.height - 0.3;
		rigidBody.create( world, {
			...fixed, shape: box.create( { halfExtents: [ p.h + 1, h / 2, 0.3 ] } ),
			position: [ p.x, p.b + h / 2, p.z ], quaternion: [ 0, Math.sin( p.yaw / 2 ), 0, Math.cos( p.yaw / 2 ) ],
			friction: 0, restitution: 0.1,
		} );

	}

	// Banden: reibungsfrei und unsichtbar höher als gezeichnet
	const rails = new Set(), blocks = new Set(), rocks = new Set();   // zum Erkennen von Berührungen
	const barrier = ( ax, az, bx, bz, y ) => {

		const yaw = Math.atan2( bx - ax, bz - az );
		rails.add( rigidBody.create( world, {
			...fixed,
			shape: box.create( { halfExtents: [ 0.3, 4, Math.hypot( bx - ax, bz - az ) / 2 + 0.05 ] } ),
			position: [ ( ax + bx ) / 2, y + 3, ( az + bz ) / 2 ],
			quaternion: [ 0, Math.sin( yaw / 2 ), 0, Math.cos( yaw / 2 ) ],
			friction: 0, restitution: 0.1,
		} ) );

	};

	const edge = ( p, side ) => offset( p, side * ( p.h + 0.3 ) );
	// Seitliche Planken: je Seite eine glatte Platte, die neben dem Auto mitwandert. Aus
	// Einzelstücken gebaut, gäbe es an jeder Naht einen Schlag zur Seite.
	const planks = [ - 1, 1 ].map( ( side ) => {

		const body = rigidBody.create( world, { ...fixed, shape: box.create( { halfExtents: [ 0.3, 4, 4 ] } ), position: [ 0, - 500, 0 ], friction: 0, restitution: 0.05 } );
		rails.add( body );
		return { side, body };

	} );

	if ( track.open ) for ( const p of [ S[ 0 ], S[ S.length - 1 ] ] ) barrier( ...edge( p, - 1 ), ...edge( p, 1 ), p.y );

	for ( const b of track.blocks ) blocks.add( rigidBody.create( world, {
		...fixed, shape: box.create( { halfExtents: [ b.w / 2, 1.3, 0.6 ] } ),
		position: [ b.x, b.y + 0.4, b.z ], quaternion: [ 0, Math.sin( b.yaw / 2 ), 0, Math.cos( b.yaw / 2 ) ],
		friction: 0, restitution: 0.2,
	} ) );

	const ball = rigidBody.create( world, {
		shape: sphere.create( { radius: R } ), motionType: MotionType.DYNAMIC, objectLayer: MOVE,
		position: [ 0, R, 0 ], mass: 1000, friction: tuning.friction, restitution: 0.1,
		linearDamping: 0.1, angularDamping: tuning.grip, gravityFactor: tuning.gravity,
		motionQuality: MotionQuality.LINEAR_CAST, allowSleeping: false,
	} );

	ball.motionProperties.maxAngularVelocity = 200;   // sonst ist bei gut 200 km/h Schluss

	for ( const A of track.arenas ) if ( A.rock ) rocks.add( rigidBody.create( world, {
		...fixed, shape: sphere.create( { radius: A.rock } ), position: [ A.x, A.y + 0.7, A.z ], friction: 0, restitution: 0.2,
	} ) );

	const touching = { rail: false, block: false, rock: false };
	const note = ( a, b ) => {

		const o = a === ball ? b : a;
		if ( rails.has( o ) ) touching.rail = true;
		else if ( blocks.has( o ) ) touching.block = true;
		else if ( rocks.has( o ) ) touching.rock = true;

	};

	return { world, ball, floor, planks, touching, listener: { onContactAdded: note, onContactPersisted: note } };

}

export class Car {

	// tuning: Fahrwerte; ohne Angabe die gemeinsamen, an denen die Werkstatt dreht
	constructor( track, tuning = TUNING ) {

		this.track = track; this.tuning = tuning;
		this.nitro = 1;   // Tankfüllung 0..1
		Object.assign( this, createPhysics( track, tuning ) );
		this.placeAt( track.startS - 6 );

	}

	// side: Versatz zur Mittellinie, rechts positiv
	placeAt( s, side = 0 ) {

		for ( const b of this.track.blocks ) if ( Math.abs( s - b.s ) < 5 ) s = b.s - 7;   // nicht in einem Block landen
		for ( const A of this.track.arenas ) if ( A.rock && Math.abs( s - A.s ) < A.rock + 3 ) s = A.s - A.rock - 7;
		const p = this.track.at( s );
		[ p.x, p.z ] = offset( p, side );
		const pos = [ p.x, p.y + R + 0.05, p.z ];
		rigidBody.setPosition( this.world, this.ball, pos, true );
		rigidBody.setLinearVelocity( this.world, this.ball, [ 0, 0, 0 ] );
		rigidBody.setAngularVelocity( this.world, this.ball, [ 0, 0, 0 ] );
		Object.assign( this, {
			x: p.x, y: pos[ 1 ], z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.yaw, yawRate: 0,
			throttle: 0, lag: 0, slip: 0, skid: 0, sideways: 0, speed: 0, airTime: 0, grounded: true, landed: 0, steer: 0,
			safeS: p.s, falling: 0, offroad: 0, event: '', boost: false, trail: [], hit: 0,
		} );
		this.where = this.track.ground( p.x, p.z, this.track.indexAt( p.s ) );
		this.prev = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };

	}

	// Schubs von einem anderen Auto: Versatz und Tempoänderung. Die Kugel rollt passend mit.
	nudge( dx, dz, dvx, dvz ) {

		this.x += dx; this.z += dz; this.vx += dvx; this.vz += dvz;
		const w = this.ball.motionProperties.angularVelocity;
		rigidBody.setPosition( this.world, this.ball, [ this.x, this.y, this.z ], true );
		rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx, this.vy, this.vz ] );
		rigidBody.setAngularVelocity( this.world, this.ball, [ w[ 0 ] + dvz / R, w[ 1 ], w[ 2 ] - dvx / R ] );
		for ( const v of this.trail ) { v[ 0 ] += dvx; v[ 1 ] += dvz; }   // zählt nicht als Aufprall an der Planke
		this.speed = Math.hypot( this.vx, this.vz );

	}

	moveFloor( x, z ) {

		const g = this.track.ground( x, z, this.where.index ), a = - Math.atan( g.slope ) / 2, b = g.yaw / 2;
		const sa = Math.sin( a ), ca = Math.cos( a ), sb = Math.sin( b ), cb = Math.cos( b );
		const l = Math.hypot( 1, g.slope );   // Normale = ( -Steigung * vorwärts + oben ) / l
		rigidBody.setTransform( this.world, this.floor, [
			x + Math.sin( g.yaw ) * g.slope / l, g.y - 1 / l, z + Math.cos( g.yaw ) * g.slope / l,
		], [ cb * sa, sb * ca, - sb * sa, cb * ca ], false );

		// Planken nur, wo die Strecke welche hat und das Auto noch dahinter ist
		const slim = ( this.track.halfAt( g.s + 1 ) - this.track.halfAt( g.s - 1 ) ) / 2;   // Fahrbahn wird breiter/schmaler
		for ( const { side, body } of this.planks ) {

			const on = Math.abs( g.side ) < g.half + 0.2 && this.track.hasWall( g, side ), d = side * ( g.half + 0.3 ) - g.side;
			const q = ( g.roadYaw - side * Math.atan( slim ) ) / 2;
			rigidBody.setTransform( this.world, body, on ? [ x - Math.cos( g.roadYaw ) * d, g.roadY + 3, z + Math.sin( g.roadYaw ) * d ] : [ 0, - 500, 0 ], [ 0, Math.sin( q ), 0, Math.cos( q ) ], false );

		}

	}

	// input: { x: -1..1 (rechts positiv), z: -1..1 (Gas positiv), nitro: bool }
	step( input ) {

		const T = this.tuning, dt = STEP, m = this.ball.motionProperties;

		// Abstimmung wirkt sofort. Der Antrieb wächst mit dem Grip, damit das Höchsttempo gleich bleibt.
		m.angularDamping = T.grip;
		m.gravityFactor = T.gravity;
		this.ball.friction = this.floor.friction = T.friction;
		const top = T.topSpeed / KMH, drive = 100 * ( 0.4 * T.grip + 0.1 ) / 1.7 * ( 1 - 4 * dt ) / ( 1 - T.grip * dt );
		this.event = '';
		this.prev = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
		this.steer = input.x;

		// Lenken: dreht nur die Antriebsrichtung, die Kugel rutscht nach
		// Nitro: braucht zum Zünden etwas Druck, brennt dann bis zum letzten Tropfen
		this.boost = !! input.nitro && input.z >= 0 && ! this.falling && this.nitro > ( this.boost ? 0 : 0.1 );
		if ( this.boost ) { this.nitro = Math.max( 0, this.nitro - dt / T.nitroTime ); input = { ...input, z: 1 }; }
		else this.nitro = Math.min( 1, this.nitro + dt / ( this.grounded && Math.abs( this.skid ) > 0.38 && this.speed > 5 ? T.nitroDrift : T.nitroRefill ) );

		const dir = Math.abs( this.throttle ) > 0.01 ? Math.sign( this.throttle ) : ( input.z < 0 ? - 1 : 1 );
		const bite = clamp( Math.abs( this.throttle ), 0.2, 1 ) * ( this.grounded ? 1 : T.airSteer );
		this.yawRate = lerp( this.yawRate, - input.x * bite * T.steer * dir, dt * T.steerResponse );
		this.yaw += this.yawRate * dt;

		if ( input.z < 0 && this.throttle > 0.01 ) this.throttle = lerp( this.throttle, 0, dt * ( T.accel + ( T.brake - T.accel ) * - input.z ) );
		else if ( input.z < 0 ) this.throttle = lerp( this.throttle, input.z / 2, dt * 2 );
		else this.throttle = lerp( this.throttle, input.z * top * ( this.boost ? T.nitroSpeed : 1 ), dt * T.accel * ( this.boost ? 3 : 1 ) );
		this.throttle *= 1 - ( this.where.road ? 0.1 : 1.8 ) * dt;   // neben der Straße zäh
		this.lag = lerp( this.lag, this.throttle * ( 1 + 0.25 * Math.abs( this.throttle ) ), dt );

		// Antrieb: Drehimpuls um die Querachse der Kugel
		const fx = Math.sin( this.yaw ), fz = Math.cos( this.yaw );
		const w = this.ball.motionProperties.angularVelocity, d = this.throttle * drive * dt;
		rigidBody.setAngularVelocity( this.world, this.ball, [ w[ 0 ] + fz * d, w[ 1 ], w[ 2 ] - fx * d ] );

		if ( this.boost ) {

			const k = T.nitroPush * ( this.grounded ? 1 : 0.4 ) * dt;
			rigidBody.addLinearVelocity( this.world, this.ball, [ fx * k, 0, fz * k ] );

		}

		// Abtrieb drückt das Auto auf die Straße: mehr Haftung, weniger Abheben an Kuppen
		if ( T.downforce ) rigidBody.addLinearVelocity( this.world, this.ball, [ 0, - T.downforce * Math.min( 2.5, ( this.speed / 20 ) ** 2 ) * ( this.grounded ? 1 : 0.25 ) * dt, 0 ] );

		// Bremse: Kraft proportional zum Pedalweg, nur gegen die Vorwärtsfahrt
		const ahead = this.vx * fx + this.vz * fz;
		this.braking = input.z < - 0.03 && ahead > 0.8;   // für die Bremsleuchten
		if ( input.z < 0 && this.grounded && ahead > 0.5 ) {

			const k = Math.min( ahead, - input.z * T.brakeForce * dt ) / this.speed;
			rigidBody.addLinearVelocity( this.world, this.ball, [ - this.vx * k, 0, - this.vz * k ] );

		}

		// Bergauf bremsen, bergab schieben. Im Stand hält das Auto von selbst.
		if ( this.grounded && this.where.road && this.where.slope ) {

			if ( ! input.z && Math.hypot( this.vx, this.vz ) < 1.2 ) {

				rigidBody.setLinearVelocity( this.world, this.ball, [ 0, this.vy, 0 ] );
				rigidBody.setAngularVelocity( this.world, this.ball, [ 0, 0, 0 ] );

			} else {

				const k = - 9.81 * T.gravity * this.where.slope * T.hillDrag * dt;
				rigidBody.addLinearVelocity( this.world, this.ball, [ Math.sin( this.where.yaw ) * k, 0, Math.cos( this.where.yaw ) * k ] );

			}

		}

		this.moveFloor( this.x + this.vx * dt, this.z + this.vz * dt );
		// Tempo vor vier Schritten: Ein Aufprall verteilt sich auf mehrere Rechenschritte
		this.trail.push( [ this.vx, this.vz ] );
		if ( this.trail.length > 4 ) this.trail.shift();
		const [ ox, oz ] = this.trail[ 0 ];
		this.touching.rail = this.touching.block = this.touching.rock = false;
		updateWorld( this.world, this.listener, dt );

		[ this.x, this.y, this.z ] = this.ball.position;
		[ this.vx, this.vy, this.vz ] = this.ball.motionProperties.linearVelocity;
		this.speed = Math.hypot( this.vx, this.vz );
		this.hit = this.touching.rail || this.touching.block || this.touching.rock ? Math.hypot( this.vx - ox, this.vz - oz ) : 0;   // Wucht in m/s
		this.where = this.track.ground( this.x, this.z, this.where.index );

		const wasAir = this.airTime;
		this.grounded = this.y - R - this.where.y < 0.15;
		this.airTime = this.grounded ? 0 : this.airTime + dt;
		this.landed = this.grounded && wasAir > 0.25 ? wasAir : 0;

		// Winkel zwischen Blick- und Fahrtrichtung
		const f = this.vx * fx + this.vz * fz, r = - this.vx * fz + this.vz * fx;
		this.slip = this.speed > 3 && f > 0 ? Math.atan2( r, f ) : 0;
		this.sideways = this.speed > 3 ? Math.abs( Math.atan2( r, f ) ) : 0;   // 0 bis π, auch wenn das Heck vorausfährt
		this.skid = this.speed > 3 ? Math.atan2( r, Math.abs( f ) ) : 0;   // wie slip, aber ohne Sprung bei 90 Grad

		// Abgestürzt oder im Gelände verirrt: an der letzten sicheren Stelle weiter
		const g = this.where;
		if ( g.road && this.grounded && Math.abs( g.side ) < g.half - 0.4 ) { this.safeS = g.s; this.offroad = 0; }
		if ( ! g.road ) this.offroad += dt;
		if ( this.falling || ( ! g.road && this.y < g.roadY - 2 ) ) {

			if ( ! this.falling ) this.event = 'fall';
			this.falling += dt;

		}

		if ( this.falling > T.fallTime || this.offroad > 4 || this.y < - 12 ) { this.placeAt( this.safeS ); this.event = 'respawn'; }

	}

}
