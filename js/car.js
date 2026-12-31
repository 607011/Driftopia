// Driving physics: an invisible rolling ball. Ported and adapted from
// Starter Kit Racing (MIT, (c) 2023 Kenney, (c) 2026 mrdoob), see THIRD_PARTY.md.
import {
	createWorldSettings, createWorld, addBroadphaseLayer, addObjectLayer, enableCollision,
	registerAll, updateWorld, rigidBody, box, sphere, MotionType, MotionQuality,
} from 'crashcat';
import { offset, WATER } from './track.js';
import { TUNING, WET, SNOW, OILY } from './setup.js';
import { LOOT } from './loot.js';
import { WILD } from './wild.js';
import { Soccer } from './soccer.js';
import { dash } from './dash.js';
import { keepOut } from './ends.js';
import { CITY } from './city.js';
import { TRAMS } from './trams.js';
import { Chassis, CHASSIS } from './chassis.js';
import { LOOP, bounce, pull, travel, tumble } from './loops.js';

const KMH = 92.3;   // displayed km/h per unit of engine power

// All values that shape the driving feel live in setup.js
const ROLL = 1.5;   // m/s from which on the steering bites fully
export const STEP = 1 / 60;
const WADE = 2.6;       // share of the speed that a river takes per second
const REVERSE = 0.93;   // drive in reverse gear: about 100 km/h on the flat, less would not make it up the mountains
const R = 0.5;
const CARTON = { mass: 6, drag: 0.05, burst: 6, near: 4.5 };   // pizza boxes: kg, m/s that touching one costs per step, m/s from which the wall bursts and how far around the car
const lerp = ( a, b, t ) => a + ( b - a ) * Math.min( 1, t );
// Coasting, see step: losses in m/s² (air at 180 km/h), hold: factor on the drive that keeps the car rolling, slack: how far the drive may run ahead in m/s
export const COAST = { engine: 0.5, air: 0.5, hold: 0.94, slack: 1 };

const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
let registered = false;

export function createPhysics( track, tuning, hull ) {

	if ( ! registered ) { registerAll(); registered = true; }

	const settings = createWorldSettings();
	settings.gravity = [ 0, - 9.81, 0 ];
	const bpMove = addBroadphaseLayer( settings ), bpStatic = addBroadphaseLayer( settings );
	const MOVE = addObjectLayer( settings, bpMove ), STATIC = addObjectLayer( settings, bpStatic );
	enableCollision( settings, MOVE, STATIC );
	enableCollision( settings, MOVE, MOVE );
	// Pizza boxes only know each other, what stands around, a floor of their own and the outline of the car
	const LOOSE = addObjectLayer( settings, bpMove ), SOLID = addObjectLayer( settings, bpStatic ), YARD = addObjectLayer( settings, bpStatic ), SHELL = addObjectLayer( settings, bpMove ), TRAM = addObjectLayer( settings, bpMove );
	for ( const [ a, b ] of [ [ MOVE, SOLID ], [ MOVE, TRAM ], [ LOOSE, LOOSE ], [ LOOSE, SOLID ], [ LOOSE, YARD ], [ LOOSE, SHELL ] ] ) enableCollision( settings, a, b );
	const world = createWorld( settings );
	const fixed = { motionType: MotionType.STATIC, objectLayer: STATIC };

	// Road: a single smooth plate that is moved under the ball every step and tilted
	// to match the height profile. A triangle mesh would make the ball hop at
	// every seam.
	const S = track.samples;
	const floor = rigidBody.create( world, {
		...fixed, shape: box.create( { halfExtents: [ 8, 1, 8 ] } ),
		position: [ 0, - 1, 0 ], friction: tuning.friction, restitution: 0,
	} );

	// Back wall of each ramp, in case someone drives into it from behind
	for ( const f of track.features ) if ( f.type === 'ramp' && ! track.decks?.some( ( D ) => f.s0 >= D.base ) ) {   // decks have wedges of their own

		const p = { ...track.at( f.s1 - 0.35 ), h: track.halfAt( f.s1 ) }, h = f.height - 0.3;
		rigidBody.create( world, {
			...fixed, shape: box.create( { halfExtents: [ p.h + 1, h / 2, 0.3 ] } ),
			position: [ p.x, p.b + h / 2, p.z ], quaternion: [ 0, Math.sin( p.yaw / 2 ), 0, Math.cos( p.yaw / 2 ) ],
			friction: 0, restitution: 0.1,
		} );

	}

	// Rails: frictionless and invisibly higher than drawn
	const rails = new Set(), blocks = new Set(), rocks = new Set();   // for detecting contacts
	const upright = [];   // the same once more for nose and tail, see ends.js
	const barrier = ( ax, az, bx, bz, y ) => {

		const yaw = Math.atan2( bx - ax, bz - az );
		upright.push( { x: ( ax + bx ) / 2, z: ( az + bz ) / 2, yaw, w: 0.6, l: Math.hypot( bx - ax, bz - az ) + 0.1, low: y - 1, high: y + 7 } );
		rails.add( rigidBody.create( world, {
			...fixed,
			shape: box.create( { halfExtents: [ 0.3, 4, Math.hypot( bx - ax, bz - az ) / 2 + 0.05 ] } ),
			position: [ ( ax + bx ) / 2, y + 3, ( az + bz ) / 2 ],
			quaternion: [ 0, Math.sin( yaw / 2 ), 0, Math.cos( yaw / 2 ) ],
			friction: 0, restitution: 0.1,
		} ) );

	};

	const edge = ( p, side ) => offset( p, side * ( p.h + 0.3 ) );
	// Side rails: one smooth plate per side that travels along next to the car. Built from
	// separate pieces, every seam would knock the car sideways.
	const tall = track.garage ? 14 : 4;   // half the height; nobody flies over them after a long jump
	const planks = [ - 1, 1 ].map( ( side ) => {

		const body = rigidBody.create( world, { ...fixed, shape: box.create( { halfExtents: [ 0.3, tall, 4 ] } ), position: [ 0, - 500, 0 ], friction: 0, restitution: 0.05 } );
		rails.add( body );
		return { side, body };

	} );

	if ( track.open ) for ( const p of [ S[ 0 ], S[ S.length - 1 ] ] ) barrier( ...edge( p, - 1 ), ...edge( p, 1 ), p.y );

	// Crash cushions in the forks
	for ( const n of track.noses ) blocks.add( rigidBody.create( world, {
		...fixed, shape: box.create( { halfExtents: [ 0.7, 1.5, 1 ] } ),
		position: [ n.x, n.y + 0.8, n.z ], quaternion: [ 0, Math.sin( n.yaw / 2 ), 0, Math.cos( n.yaw / 2 ) ], friction: 0, restitution: 0.2,
	} ) );

	for ( const n of track.noses ) for ( const a of n.arms ) for ( let i = 1; i < a.length; i ++ ) barrier( a[ i - 1 ][ 0 ], a[ i - 1 ][ 1 ], a[ i ][ 0 ], a[ i ][ 1 ], a[ i ][ 2 ] );

	for ( const f of track.fences || [] ) barrier( ...f, 0 );   // around the square behind a jump, see landingOf

	for ( const b of track.blocks ) blocks.add( rigidBody.create( world, {
		...fixed, shape: box.create( { halfExtents: [ b.w / 2, 1.3, 0.6 ] } ),
		position: [ b.x, b.y + 0.4, b.z ], quaternion: [ 0, Math.sin( b.yaw / 2 ), 0, Math.cos( b.yaw / 2 ) ],
		friction: 0, restitution: 0.2,
	} ) );

	for ( const n of track.noses ) upright.push( { ...n, w: 1.4, l: 2, low: n.y - 0.7, high: n.y + 2.3, sort: 'block' } );
	for ( const b of track.blocks ) upright.push( { x: b.x, z: b.z, yaw: b.yaw, w: b.w, l: 1.2, low: b.y - 0.9, high: b.y + 1.7, sort: 'block' } );
	for ( const o of track.solids ) upright.push( { x: o.x, z: o.z, yaw: o.yaw, w: o.w, l: o.l, low: - 1, high: o.h } );

	// Airfield: whatever stands around
	for ( const o of track.solids ) rails.add( rigidBody.create( world, {
		...fixed, objectLayer: SOLID, shape: box.create( { halfExtents: [ o.w / 2, o.h / 2 + 0.5, o.l / 2 ] } ),
		position: [ o.x, o.h / 2 - 0.5, o.z ], quaternion: [ 0, Math.sin( o.yaw / 2 ), 0, Math.cos( o.yaw / 2 ) ], friction: 0, restitution: 0.1,
	} ) );

	const ball = rigidBody.create( world, {
		shape: sphere.create( { radius: R } ), motionType: MotionType.DYNAMIC, objectLayer: MOVE,
		position: [ 0, R, 0 ], mass: 1000, friction: tuning.friction, restitution: 0.1,
		linearDamping: 0.1, angularDamping: tuning.grip, gravityFactor: tuning.gravity,
		motionQuality: MotionQuality.LINEAR_CAST, allowSleeping: false,
	} );

	ball.motionProperties.maxAngularVelocity = 200;   // otherwise it tops out at just over 200 km/h

	for ( const A of track.arenas ) if ( A.rock ) rocks.add( rigidBody.create( world, {
		...fixed, shape: sphere.create( { radius: A.rock } ), position: [ A.x, A.y + 0.7, A.z ], friction: 0, restitution: 0.2,
	} ) );

	// Pizza boxes, pushed around by the outline of the car. Asleep until somebody comes
	const cartons = ( track.cartons || [] ).map( ( o ) => rigidBody.create( world, {
		motionType: MotionType.DYNAMIC, objectLayer: LOOSE, shape: box.create( { halfExtents: [ o.w / 2, o.h / 2, o.l / 2 ] } ), mass: CARTON.mass,
		position: [ o.x, o.y, o.z ], quaternion: [ 0, Math.sin( o.yaw / 2 ), 0, Math.cos( o.yaw / 2 ) ], friction: 0.6, restitution: 0.15, linearDamping: 0.25, angularDamping: 0.6, gravityFactor: 1.5,
	} ) ), loose = new Set( cartons );
	let shell = null;
	if ( cartons.length ) {

		const [ x0, x1, z0, z1 ] = track.def.airfield.fence.map( ( v, i ) => v + ( i % 2 ? 90 : - 90 ) );   // also under the football pitch
		rigidBody.create( world, { ...fixed, objectLayer: YARD, shape: box.create( { halfExtents: [ ( x1 - x0 ) / 2 + 5, 1, ( z1 - z0 ) / 2 + 5 ] } ), position: [ ( x0 + x1 ) / 2, - 1, ( z0 + z1 ) / 2 ], friction: 0.7, restitution: 0.1 } );
		shell = rigidBody.create( world, { motionType: MotionType.KINEMATIC, objectLayer: SHELL, shape: box.create( { halfExtents: [ hull.radius * 0.95, 0.45, hull.reach + hull.radius ] } ), position: [ 0, - 500, 0 ], friction: 0.3, restitution: 0.1, allowSleeping: false } );

	}

	const touching = { rail: false, block: false, rock: false, carton: 0, shoved: null };   // shoved: football or a wing of the gate
	const note = ( a, b ) => {

		if ( a === shell || b === shell ) { const o = a === shell ? b : a; if ( loose.has( o ) ) touching.carton ++; else touching.shoved = o; return; }
		if ( a !== ball && b !== ball ) return;

		const o = a === ball ? b : a;
		if ( rails.has( o ) ) touching.rail = true;
		else if ( blocks.has( o ) ) touching.block = true;
		else if ( rocks.has( o ) ) touching.rock = true;

	};

	// City: only the walls close by are solid, there are thousands of them
	const standing = new Map(), ahead = new Map(), looked = { x: Infinity, z: 0, turns: 0 };
	const streets = track.city && ( ( x, z ) => {

		if ( Math.hypot( x - looked.x, z - looked.z ) < CITY.stride && looked.turns === track.city.turns ) return;
		looked.x = x; looked.z = z; looked.turns = track.city.turns;   // a gate has opened or shut
		const near = track.city.around( x, z );
		for ( const [ o, body ] of standing ) if ( ! near.has( o ) ) { rails.delete( body ); rigidBody.remove( world, body ); standing.delete( o ); ahead.delete( o ); }
		for ( const o of near ) if ( ! standing.has( o ) ) {

			const to = o.kind === 'house' || o.kind === 'arch' ? CITY.tall : o.to, body = rigidBody.create( world, {
				...fixed, objectLayer: SOLID, shape: box.create( { halfExtents: [ o.w / 2, ( to - o.from ) / 2, o.l / 2 ] } ),
				position: [ o.x, ( to + o.from ) / 2, o.z ], quaternion: [ 0, Math.sin( o.yaw / 2 ), 0, Math.cos( o.yaw / 2 ) ], friction: 0, restitution: 0.1,
			} );
			standing.set( o, body ); rails.add( body );
			if ( o.kind !== 'stack' ) ahead.set( o, { x: o.x, z: o.z, yaw: o.yaw, w: o.w, l: o.l, low: o.from, high: to } );

		}

	} );

	// Trams close by: walls that move. As high as houses, nobody is to ride on the roof
	const riding = new Map();
	const tramway = track.city?.trams && ( ( x, z, dt ) => {

		const near = track.city.trams.around( x, z, 30 );
		if ( ! near.length && ! riding.size ) return;
		for ( const [ b, body ] of riding ) if ( ! near.includes( b ) ) { rails.delete( body ); rigidBody.remove( world, body ); riding.delete( b ); }
		for ( const b of near ) {

			const at = [ b.x, CITY.tall / 2, b.z ], turn = [ 0, Math.sin( b.yaw / 2 ), 0, Math.cos( b.yaw / 2 ) ];
			if ( riding.has( b ) ) { rigidBody.moveKinematic( riding.get( b ), at, turn, dt ); continue; }
			const body = rigidBody.create( world, { motionType: MotionType.KINEMATIC, objectLayer: TRAM, shape: box.create( { halfExtents: [ TRAMS.wide / 2, CITY.tall / 2, b.l / 2 + TRAMS.gap / 2 ] } ), position: at, quaternion: turn, friction: 0, restitution: 0.1, allowSleeping: false } );
			riding.set( b, body ); rails.add( body );

		}

	} );

	// Everything nose and tail can hit
	const walls = () => track.city ? [ ...ahead.values(), ...[ ...riding.keys() ].map( ( b ) => ( { x: b.x, z: b.z, yaw: b.yaw, w: TRAMS.wide, l: b.l + TRAMS.gap, low: 0, high: CITY.tall } ) ) ] : upright;
	return { walls, world, ball, floor, planks, tall, touching, cartons, shell, tramway, streets, standing, layers: { LOOSE }, listener: { onContactAdded: note, onContactPersisted: note } };

}

export class Car {

	// tuning: driving values; if omitted, the shared ones that the garage adjusts
	constructor( track, tuning = TUNING, hull = { reach: 0.6, radius: 0.65 } ) {

		this.track = track; this.tuning = tuning;
		track.city?.open();
		this.nitro = 1;   // tank level 0..1
		this.flown = new Set();   // pizza boxes that have burst apart
		this.wet = track.def.rain === 'on'; this.snowy = !! track.def.snow;   // the pages set them themselves
		this.free = false;   // open desert: only people jump the rail, computer drivers would lose their way out there
		this.empty();
		this.route = [];   // for computer drivers: which branches to take
		Object.assign( this, createPhysics( track, tuning, hull ), { hull } );
		this.soccer = track.stunt?.pitch ? new Soccer( this, this ) : null;
		this.placeAt( track.startS - 6 );

	}

	// Realistic physics, see chassis.js. spec: a row of REAL, or null for the ball
	// Works at full speed as well: the wheels, or the ball, take over rolling
	mount( spec ) {

		const was = this.chassis;
		this.chassis = spec ? new Chassis( spec ) : null;
		if ( spec ) this.chassis.wheels.forEach( ( w ) => { w.spin = this.vx * Math.sin( this.yaw ) + this.vz * Math.cos( this.yaw ); } );
		else if ( was ) { this.ball.motionProperties.linearDamping = 0.1; rigidBody.setAngularVelocity( this.world, this.ball, [ this.vz / R, 0, - this.vx / R ] ); }

	}

	get roving() { return this.free && this.track.wild ? this.astray ? 2 : 1 : 0; }

	// Coins, magnet and rocket only last for one lap, see loot.js. So does the stack of power-ups when laps
	// are timed one by one, otherwise a head start could be saved up; in a race it stays
	empty( keep = false ) { this.coins = this.magnet = this.rocket = this.shades = 0; if ( ! keep ) { this.stack = []; this.fired = null; } }

	// side: offset from the centre line, right is positive
	placeAt( s, side = 0 ) {

		for ( const b of this.track.blocks ) if ( Math.abs( s - b.s ) < 5 ) s = b.s - 7;   // do not land inside a block
		for ( const A of this.track.arenas ) if ( A.rock && Math.abs( s - A.s ) < A.rock + 3 ) s = A.s - A.rock - 7;
		const p = this.track.at( s );
		[ p.x, p.z ] = offset( p, side );
		this.put( p, this.track.indexAt( p.s ) );

	}

	// Where a run begins: before the line, or in the garage of the Gymkhana, nose out
	begin() {

		this.orgone = false;   // free energy (orgone.js)
		// The pizza boxes are stacked up again
		this.flown.clear(); this.soccer?.reset();
		this.cartons.forEach( ( b, i ) => {

			const o = this.track.cartons[ i ];
			rigidBody.setTransform( this.world, b, [ o.x, o.y, o.z ], [ 0, Math.sin( o.yaw / 2 ), 0, Math.cos( o.yaw / 2 ) ], true );
			rigidBody.setLinearVelocity( this.world, b, [ 0, 0, 0 ] ); rigidBody.setAngularVelocity( this.world, b, [ 0, 0, 0 ] );

		} );

		if ( this.track.city ) { this.put( { ...this.track.city.start, y: 0, s: 0 } ); return; }
		const h = this.track.stunt?.home;
		if ( ! h ) { this.placeAt( this.track.startS - 6 ); return; }
		const x = h.x + Math.sin( h.yaw ) * 4, z = h.z + Math.cos( h.yaw ) * 4;
		this.put( { x, y: 0, z, yaw: h.yaw, s: this.track.ground( x, z ).s } );

	}

	// Back to the last safe spot: on the course, in a city wherever that was
	rescue() { if ( this.safe ) this.put( { ...this.safe[ 0 ], y: 0, s: 0 } ); else this.placeAt( this.safeS ); }

	// At rest at p: { x, y, z, yaw, s }
	put( p, hint ) {

		const pos = [ p.x, p.y + R + 0.05, p.z ];
		rigidBody.setPosition( this.world, this.ball, pos, true );
		rigidBody.setLinearVelocity( this.world, this.ball, [ 0, 0, 0 ] );
		rigidBody.setAngularVelocity( this.world, this.ball, [ 0, 0, 0 ] );
		Object.assign( this, {
			x: p.x, y: pos[ 1 ], z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.yaw, yawRate: 0,
			throttle: 0, lag: 0, spool: 0, slip: 0, skid: 0, sideways: 0, speed: 0, airTime: 0, grounded: true, landed: 0, steer: 0,
			safeS: p.s, falling: 0, offroad: 0, astray: false, cut: false, twirl: null, wade: 0, sunk: false, drowned: false, draft: 0, loop: null, tumble: null, event: '', boost: false, trail: [], hit: 0, dash: null, dashed: null,
		} );
		this.chassis?.reset();
		if ( this.shell ) rigidBody.setTransform( this.world, this.shell, pos, [ 0, Math.sin( p.yaw / 2 ), 0, Math.cos( p.yaw / 2 ) ], false );   // no pushing on the way
		this.where = this.track.ground( p.x, p.z, hint );
		if ( this.track.city ) { const { x, z, yaw } = p; this.safe = [ { x, z, yaw }, { x, z, yaw } ]; this.streets( x, z ); }
		this.prev = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };

	}

	// The first hit makes the wall of pizza boxes fly apart. After that they lie around as what they are
	burst() {

		this.cartons.forEach( ( b, i ) => {

			const o = this.track.cartons[ i ], [ x, y, z ] = b.position;
			if ( this.flown.has( i ) || Math.hypot( x - this.x, z - this.z ) > CARTON.near || Math.hypot( x - o.x, z - o.z ) > 1 ) return;
			this.flown.add( i );
			const r = ( n ) => { const v = Math.sin( i * 12.9898 + n * 78.233 ) * 43758.5453; return v - Math.floor( v ) - 0.5; };   // scattered, but the same every time
			rigidBody.setLinearVelocity( this.world, b, [ this.vx * ( 0.7 + 0.6 * r( 1 ) ) + r( 2 ) * 8, 4 + r( 3 ) * 5 + y * 0.4, this.vz * ( 0.7 + 0.6 * r( 4 ) ) + r( 5 ) * 8 ] );
			rigidBody.setAngularVelocity( this.world, b, [ r( 6 ) * 14, r( 7 ) * 10, r( 8 ) * 14 ] );

		} );

	}

	// Shove from another car: offset and change of speed. The ball's roll is adjusted to match.
	// Leaves tyre marks: drifting, in a city also braking, where the police read them
	get marks() { return this.grounded && !! this.where.road && this.speed > 5 && ( Math.abs( this.skid ) > 0.38 || !! this.track.city && this.braking && this.speed > 8 || this.chassis?.slide > 2.5 ); }

	nudge( ...shove ) {

		const [dx, dz, dvx, dvz] = this.hemmed(...shove);
		this.shift( dx, dz, dvx, dvz );
		for ( const v of this.trail ) { v[ 0 ] += dvx; v[ 1 ] += dvz; }   // does not count as hitting the rail

	}

	// What is left of a shove: not through the guard rail, however many are shoving, only along it
	hemmed(dx, dz, dvx, dvz) {

		const g = this.where, side = Math.sign( g.side ), yaw = g.roadYaw ?? g.yaw, ox = - Math.cos( yaw ) * side, oz = Math.sin( yaw ) * side;
		const out = dx * ox + dz * oz, over = Math.abs( g.side ) - g.half;
		if ( out > 0 && over > - 0.3 && over < 0.6 && this.track.hasWall( g, side ) ) {

			const push = Math.max( 0, dvx * ox + dvz * oz );
			dx -= ox * out; dz -= oz * out; dvx -= ox * push; dvz -= oz * push;

		}

		return [dx, dz, dvx, dvz];

	}

	shift( dx, dz, dvx, dvz ) {

		this.x += dx; this.z += dz; this.vx += dvx; this.vz += dvz;
		const w = this.ball.motionProperties.angularVelocity;
		rigidBody.setPosition( this.world, this.ball, [ this.x, this.y, this.z ], true );
		rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx, this.vy, this.vz ] );
		rigidBody.setAngularVelocity( this.world, this.ball, [ w[ 0 ] + dvz / R, w[ 1 ], w[ 2 ] - dvx / R ] );
		this.speed = Math.hypot( this.vx, this.vz );

	}

	// Loses control for some seconds, see arms.js. It turns around itself so many times and points
	// the same way as before afterwards; with turns = 0 it only fishtails
	spinOut( time, turns, dir ) { this.twirl = { t: 0, time, turns, dir }; this.yawRate = 0; }

	// Explosion: only a share of the speed is left, plus a push
	hurl( dvx, dvy, dvz, keep ) {

		const { angularVelocity: w } = this.ball.motionProperties;
		this.throttle *= keep;
		rigidBody.setAngularVelocity( this.world, this.ball, [ w[ 0 ] * keep, w[ 1 ] * keep, w[ 2 ] * keep ] );
		this.vy = Math.max( 0, this.vy ) + dvy;
		this.nudge( 0, 0, this.vx * ( keep - 1 ) + dvx, this.vz * ( keep - 1 ) + dvz );
		this.trail = [];   // does not count as a crash

	}

	// Hint for track.ground: with decks the height decides which road is below the car
	level( x, z ) { const { index } = this.where; return this.track.level ? this.track.level( x, z, this.y - R, index ) : index; }

	// On a steep slope the ball touches the ground beside its lowest point and so sits higher above it
	get lifted() { return this.where.bank ? R * ( Math.hypot( 1, this.where.slope ) - 1 ) : 0; }

	// The ground at a place: that of the loop the car is in, otherwise that of the world
	land(x, z) { return this.loop ? this.loop.ground(x, z) : this.track.ground(x, z, this.level(x, z), this.roving); }

	// In a loop gravity pulls somewhere else at every place, and the bend presses the car onto the road. What the wings add decides at the top
	// whether it stays there: with the simple physics it is in the ball already, with the realistic one only the tyres know of it so far
	hang(T, dt) {

		const g = 9.81 * T.gravity, { along, across, lift } = pull(this, g), { down, mass } = this.chassis?.spec || {}, wings = down && this.grounded ? g * down[0] / mass * (this.speed * 9 / down[1]) ** 2 : 0, { sin, cos } = this.loop, x = (sin * along - cos * across) * dt, z = (cos * along + sin * across) * dt;
		rigidBody.addLinearVelocity(this.world, this.ball, [x, (lift - wings) * dt, z]);
		this.vx += x; this.vz += z;

	}

	moveFloor( x, z ) {

		const low = this.y - R, { wild } = this.track, g = this.land(x, z);
		if ( this.track.knobs?.list.length ) this.track.knobs.stand( g, this, x, z );
		if ( g.rim && low > g.roadY + WILD.over ) g.y = g.roadY + WILD.rail;   // sliding along on top of the rail
		if ( g.jump && low < g.y - 0.6 ) { g.y = 0; g.slope = 0; }
		if ( g.ramp && low < g.y - 0.6 ) { g.y = WILD.floor; g.slope = 0; }   // beside a ramp, not on it
		const clear = this.track.clears?.( low, g ) || this.astray || this.roving && low > g.roadY + WILD.over && ! wild.closed( this.track.samples[ g.index ] );   // rails only as high as they look
		if ( this.track.city && low < - 0.7 ) this.track.city.river( g );   // below the street there is only the river
		else if ( this.sunk ) g.y = WATER.bottom;   // no coming up under the far bank
		const a = - Math.atan( g.slope ) / 2, b = g.yaw / 2;
		const sa = Math.sin( a ), ca = Math.cos( a ), sb = Math.sin( b ), cb = Math.cos( b );
		const l = Math.hypot( 1, g.slope );   // normal = ( -slope * forward + up ) / l
		rigidBody.setTransform( this.world, this.floor, [
			x + Math.sin( g.yaw ) * g.slope / l, g.y - 1 / l, z + Math.cos( g.yaw ) * g.slope / l,
		], [ cb * sa, sb * ca, - sb * sa, cb * ca ], false );

		// Rails only where the track has them and the car is still behind them
		const slim = ( this.track.halfAt( g.s + 1 ) - this.track.halfAt( g.s - 1 ) ) / 2;   // road gets wider/narrower
		for ( const plank of this.planks ) {

			// Where a rail begins or steps inwards at a fork, a car on the very edge would suddenly have it inside.
			// Then it starts next to the car (give, in m) and eases it back onto the road, also when it has slipped out before
			const { side, body } = plank, wall = this.track.hasWall( g, side ), out = side * g.side - g.half;
			plank.give = Math.max( 0, ( plank.give || 0 ) - 0.04 );
			if ( this.track.branches.length && wall && ( ! plank.wall || plank.half - g.half > 0.2 ) && out < 3 ) plank.give = Math.max( plank.give, out + R );
			plank.wall = wall; plank.half = g.half;
			const on = Math.abs( g.side ) < g.half + 0.2 + plank.give && wall && ! clear, d = side * ( g.half + 0.3 + plank.give ) - g.side;
			const q = ( g.roadYaw - side * Math.atan( slim ) ) / 2, nx = side * Math.cos( q * 2 ), nz = - side * Math.sin( q * 2 );
			Object.assign( plank, { on, nx, nz, x: x - Math.cos( g.roadYaw ) * d + nx * 0.3, z: z + Math.sin( g.roadYaw ) * d + nz * 0.3 } );   // its inner face, for ends.js
			rigidBody.setTransform( this.world, body, on ? [ x - Math.cos( g.roadYaw ) * d, g.roadY + this.tall - 1, z + Math.sin( g.roadYaw ) * d ] : [ 0, - 500, 0 ], [ 0, Math.sin( q ), 0, Math.cos( q ) ], false );

		}

	}

	// Where the car is now. In the open desert it may leave the road over the rail and come back over a ramp.
	// Meanwhile its place on the road stays where it left it, otherwise laps could be cut short
	roam() {

		const { wild } = this.track, at = () => this.where = this.land(this.x, this.z);
		this.cut = false;
		at();
		if ( this.track.knobs?.list.length ) this.track.knobs.stand( this.where, this, this.x, this.z );
		if ( this.track.city && this.y - R < - 0.7 ) this.track.city.river( this.where );
		if ( ! this.roving ) return;
		if ( ! this.astray ) {

			if ( this.where.road ) return;
			this.astray = true; this.left = this.where.s; this.event = 'astray';
			at();

		}

		if ( wild.collide( this ) ) {

			this.astray = false; at();
			this.cut = wild.skipped( this.left, this.where.s ) > WILD.cut;
			return;

		}

		at(); this.where.s = this.left;

	}

	// City: remember where all was well, some metres apart, so that nobody comes back on the very edge of the bank
	remember() {

		const { x, z, yaw } = this, now = { x, z, yaw }, { city } = this.track;
		if ( Math.hypot( x - this.safe[ 1 ].x, z - this.safe[ 1 ].z ) < 6 || [ 0, 1, 2, 3 ].some( ( i ) => city.sinks( x + Math.cos( i * Math.PI / 2 ) * 5, z + Math.sin( i * Math.PI / 2 ) * 5 ) ) ) return;
		this.safe = [ this.safe[ 1 ], now ];

	}

	// Jet engine: takes its time to spool up, and pushes on for a moment after lifting off. In m/s², top: m/s without any thrust left
	jet( input, T, top, dt ) {

		if ( ! T.thrust ) return 0;
		const want = Math.max( 0, input.z );
		this.spool = lerp( this.spool, want, dt * ( input.z < 0 ? 6 : want > this.spool ? 1.5 : 2 ) );
		return T.thrust * this.spool * Math.max( 0, 1 - ( this.speed / top ) ** 2 );

	}

	// On four wheels: the ball only slides along below
	roll4( input, T, slick, dt ) {

		const m = this.ball.motionProperties, { twirl } = this, top = T.topSpeed / 9 * ( this.boost || this.rocket ? T.nitroSpeed : 1 );
		this.ball.friction = this.floor.friction = 0; m.linearDamping = 0;
		if ( twirl ) {

			const u = ( twirl.t += dt ) / twirl.time, full = Math.PI * 2;
			this.yaw += twirl.dir * dt / twirl.time * ( twirl.turns ? twirl.turns * full * ( 1 - Math.cos( u * full ) ) : 0.5 * full * Math.cos( u * full ) );
			this.yawRate = 0;
			if ( u >= 1 ) this.twirl = null;

		}
		const push = ( this.boost || this.rocket ? T.nitroPush * Math.max( 0, 1 - ( this.speed / top ) ** 4 ) * ( this.grounded ? 1 : 0.4 ) : 0 ) + this.jet( input, T, top, dt );
		if ( this.touching.rail ) this.yawRate *= 0.85;   // a wall holds the car
		this.chassis.step( this, input, dt, { g: 9.81 * T.gravity, wet: ( slick ? slick.grip : 1 ) * ( this.claws ? ( this.chassis.spec.claws || 0 ) / this.chassis.spec.grip || 1 : 1 ), push, top } );
		const u = this.throttle, { where, grounded } = this;
		this.throttle = this.lag = u * 9 / KMH;
		if ( grounded && ! this.falling && ! this.track.city && ! this.track.stunt ) {

			const k = 1 - CHASSIS.verge * T.offroad * this.soft * dt;
			this.vx *= k; this.vz *= k;
			// The ball feels every hill by itself, so what is too much of it is given back
			const { slope = 0, climb = slope, yaw, bank, roadYaw } = where, way = bank ? roadYaw : yaw, pull = ( m ) => 9.81 * T.gravity * m / ( 1 + m * m );
			const [ most, start, fade ] = CHASSIS.steep, steep = climb * Math.cos( this.yaw - way ) * input.z > 0 ? lerp( start, most, Math.min( 1, this.speed / fade ) ) : most;
			if ( Math.abs( climb ) > steep ) { const less = ( pull( climb ) - pull( Math.sign( climb ) * steep ) ) * dt; this.vx += Math.sin( way ) * less; this.vz += Math.cos( way ) * less; }
			if ( ! input.z && ! this.boost && ! this.rocket && ! twirl && where.slope && this.speed < CHASSIS.hold ) { this.vx = this.vz = 0; for ( const o of this.chassis.wheels ) o.spin = 0; }

		}
		if ( this.wade ) { const k = 1 - Math.min( 1, this.wade / 0.3 ) * WADE * ( this.ford?.drag ?? 1 ) * dt; this.vx *= k; this.vz *= k; } else if ( this.sunk ) { this.vx *= 1 - 3 * dt; this.vz *= 1 - 3 * dt; this.vy = Math.max( - 1.6, this.vy ); }
		rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx, this.vy, this.vz ] );
		rigidBody.setAngularVelocity( this.world, this.ball, [ 0, 0, 0 ] );
		if ( this.track.pads.length && ! this.falling ) dash( this, dt );

	}

	// How soft the ground is: share of the offroad drag
	get soft() { return this.where.road ? this.where.loose ?? this.track.looseAt( this.where.s ) : this.astray ? WILD.drag : 1; }

	// How far the steering goes: stock cars have a short one on ovals
	get rack() { return this.track.bowl && this.tuning.rack || 1; }

	// input: { x: -1..1 (right positive), z: -1..1 (throttle positive), nitro: bool }
	step( input ) {

		const dry = this.tuning, dt = STEP, m = this.ball.motionProperties;
		const { twirl } = this;
		// Knobbly tyres bite into anything loose, snow included, and lose nothing on it. Only rain and oil get at them
		const claws = this.claws = ! twirl && dry.claws > 0 && ( this.snowy || this.soft > 0 ), firm = claws ? { ...dry, grip: dry.claws } : dry;
		const slick = twirl ? OILY : this.wet ? WET : this.snowy && ! claws ? SNOW : null;
		if ( twirl ) input = { x: 0, z: 0, nitro: false };
		const T = slick ? { ...firm, grip: firm.grip * slick.grip, brakeForce: firm.brakeForce * slick.brakeForce, steerResponse: firm.steerResponse * slick.steerResponse } : firm;

		// Tuning takes effect immediately. Drive grows with grip so that top speed stays the same.
		m.angularDamping = T.grip;
		m.gravityFactor = T.gravity;
		this.ball.friction = this.floor.friction = T.friction;
		this.magnet = Math.max( 0, this.magnet - dt );
		this.shades = Math.max( 0, this.shades - dt );
		this.rocket = Math.max( 0, this.rocket - dt );
		const top = T.topSpeed / KMH * ( 1 + Math.min( LOOT.coinMax, this.coins ) * LOOT.coinSpeed ) * ( this.rocket ? LOOT.rocketSpeed : 1 ) * ( 1 + this.draft ), drive = 100 * ( 0.4 * T.grip + 0.1 ) / 1.7 * ( 1 - 4 * dt ) / ( 1 - T.grip * dt );
		this.event = '';
		this.prev = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
		this.steer = input.x * this.rack;

		// Steering only turns the drive direction, the ball slides after it
		// Nitro: needs some pressure to ignite, then burns to the last drop
		this.boost = T.nitroTime > 0 && !! input.nitro && input.z >= 0 && ! this.falling && this.nitro > ( this.boost ? 0 : 0.1 );
		if ( this.boost ) { this.nitro = this.orgone ? 1 : Math.max( 0, this.nitro - dt / T.nitroTime ); input = { ...input, z: 1 }; }
		else if ( ! T.nitroTime ) this.nitro = 0;
		else this.nitro = Math.min( 1, this.nitro + dt / ( this.grounded && Math.abs( this.skid ) > 0.38 && this.speed > 5 ? T.nitroDrift : T.nitroRefill ) );

		let fx = 0, fz = 0;
		const point = () => { fx = Math.sin( this.yaw ); fz = Math.cos( this.yaw ); };
		if ( this.chassis ) { this.roll4( input, T, slick, dt ); point(); } else {

		const dir = Math.abs( this.throttle ) > 0.01 ? Math.sign( this.throttle ) : ( input.z < 0 ? - 1 : 1 );
		// On its wheels a car only turns as far as it rolls, never on the spot
		const bite = clamp( Math.abs( this.throttle ), 0.2, 1 ) * ( this.grounded ? Math.min( 1, this.speed / ROLL ) : T.airSteer );
		this.yawRate = lerp( this.yawRate, - input.x * bite * T.steer * this.rack * dir, dt * T.steerResponse );
		this.yaw += this.yawRate * dt;
		if ( twirl ) {

			const u = ( twirl.t += dt ) / twirl.time, full = Math.PI * 2;
			this.yaw += twirl.dir * dt / twirl.time * ( twirl.turns ? twirl.turns * full * ( 1 - Math.cos( u * full ) ) : 0.5 * full * Math.cos( u * full ) );
			if ( u >= 1 ) this.twirl = null;

		}


		// Coasting (prototype, single player): off the throttle the car rolls on and only loses a little speed.
		// The drive has to follow the speed for that, otherwise the damping of the ball brakes hard
		const { soft } = this;
		const goal = input.z * top, rolls = this.coast && ! this.boost && ! this.rocket && this.throttle > 0.01 && input.z >= 0 && goal < this.throttle;
		if ( rolls ) {

			const unit = 9 / KMH, ahead = Math.max( 0, this.vx * Math.sin( this.yaw ) + this.vz * Math.cos( this.yaw ) ) * COAST.hold;
			if ( ! this.rolling ) this.throttle = Math.max( goal, ahead * unit );
			const loss = COAST.engine + COAST.air * ( this.speed / 20 ) ** 2 + T.offroad * soft * this.speed;
			this.throttle = Math.max( goal, Math.min( this.throttle, ( ahead + COAST.slack ) * unit ) - loss * unit * dt );

		} else if ( input.z < 0 && this.throttle > 0.01 ) this.throttle = lerp( this.throttle, 0, dt * ( T.accel + ( T.brake - T.accel ) * - input.z ) );
		// Reverse gear at full strength only once the car stands or rolls backwards. While it still
		// slides forwards this is part of the brakes and stays gentle.
		else if ( input.z < 0 ) this.throttle = lerp( this.throttle, input.z * ( this.speed < 3 || this.sideways > 2.6 ? REVERSE : 0.5 ), dt * 2 );
		else this.throttle = lerp( this.throttle, input.z * top * ( this.boost ? T.nitroSpeed : 1 ), dt * T.accel * ( this.boost || this.rocket ? 3 : 1 ) );
		const shoved = this.track.pads.length && ! this.falling && dash( this, dt );
		if ( shoved ) this.throttle = Math.max( this.throttle, shoved * 9 / KMH );
		if ( ! rolls ) this.throttle *= 1 - ( ( this.where.road || this.astray ? 0.1 : 0 ) + T.offroad * soft ) * dt;   // sluggish off the road
		this.rolling = rolls;
		// Water: a river holds the car back, the deeper and faster the more. In a lake it sinks slowly
		if ( this.wade ) { const k = 1 - Math.min( 1, this.wade / 0.3 ) * WADE * ( this.ford?.drag ?? 1 ) * dt; this.throttle *= 1 - ( 1 - k ) * 0.5; rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx * k, this.vy, this.vz * k ] ); }
		else if ( this.sunk ) rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx * ( 1 - 3 * dt ), Math.max( - 1.6, this.vy ), this.vz * ( 1 - 3 * dt ) ] );
		this.lag = lerp( this.lag, this.throttle * ( 1 + 0.25 * Math.abs( this.throttle ) ), dt );

		// Drive: angular momentum around the ball's lateral axis
		point();
		const w = this.ball.motionProperties.angularVelocity, d = this.throttle * drive * dt;
		rigidBody.setAngularVelocity( this.world, this.ball, [ w[ 0 ] + fz * d, w[ 1 ], w[ 2 ] - fx * d ] );

		if ( this.boost ) {

			const k = T.nitroPush * ( this.grounded ? 1 : 0.4 ) * dt;
			rigidBody.addLinearVelocity( this.world, this.ball, [ fx * k, 0, fz * k ] );

		}

		// Electric motor: full torque from a standstill
		if ( T.torque && this.grounded && input.z > 0 ) {

			const k = T.torque * input.z * Math.max( 0, 1 - ( this.speed * 9 / T.topSpeed ) ** 2 ) * dt;
			rigidBody.addLinearVelocity( this.world, this.ball, [ fx * k, 0, fz * k ] );

		}

		if ( T.thrust ) {

			const k = this.jet( input, T, top * KMH / 9, dt ) * dt;
			rigidBody.addLinearVelocity( this.world, this.ball, [ fx * k, 0, fz * k ] );

		}

		// Downforce presses the car onto the road: more traction, less lift-off over crests.
		// Flung off a sherbet strip it does not count: all cars fly equally far
		if ( T.downforce && ( this.grounded || ! this.dash ) ) rigidBody.addLinearVelocity( this.world, this.ball, [ 0, - T.downforce * Math.min( 2.5, ( this.speed / 20 ) ** 2 ) * ( this.grounded ? 1 : 0.25 ) * dt, 0 ] );

		// Brake: force proportional to pedal travel, only against forward motion
		const ahead = this.vx * fx + this.vz * fz;
		this.braking = input.z < - 0.03 && ahead > 0.8;   // for the brake lights
		if ( input.z < 0 && this.grounded && ahead > 0.5 ) {

			const k = Math.min( ahead, - input.z * T.brakeForce * dt ) / this.speed;
			rigidBody.addLinearVelocity( this.world, this.ball, [ - this.vx * k, 0, - this.vz * k ] );

		}

		// Slows uphill, pushes downhill. At a standstill the car holds by itself.
		if ( this.grounded && this.where.road && this.where.slope ) {

			if ( ! input.z && Math.hypot( this.vx, this.vz ) < 1.2 ) {

				rigidBody.setLinearVelocity( this.world, this.ball, [ 0, this.vy, 0 ] );
				rigidBody.setAngularVelocity( this.world, this.ball, [ 0, 0, 0 ] );

			} else {

				const { slope, climb = slope, yaw, bank, roadYaw } = this.where, way = bank ? roadYaw : yaw;   // on a banked road only what goes uphill along it
				const k = - 9.81 * T.gravity * climb * T.hillDrag * dt;
				rigidBody.addLinearVelocity( this.world, this.ball, [ Math.sin( way ) * k, 0, Math.cos( way ) * k ] );

			}

		}

		}

		if (this.loop) this.hang(T, dt);
		this.streets?.( this.x, this.z );
		this.tramway?.( this.x, this.z, dt );
		this.moveFloor( this.x + this.vx * dt, this.z + this.vz * dt );
		// Speed four steps ago: an impact is spread over several physics steps
		this.trail.push( [ this.vx, this.vz ] );
		if ( this.trail.length > 4 ) this.trail.shift();
		const [ ox, oz ] = this.trail[ 0 ];
		this.touching.rail = this.touching.block = this.touching.rock = false; this.touching.carton = 0; this.touching.shoved = null;
		if ( this.shell ) rigidBody.moveKinematic( this.shell, [ this.x + this.vx * dt, this.y, this.z + this.vz * dt ], [ 0, Math.sin( this.yaw / 2 ), 0, Math.cos( this.yaw / 2 ) ], dt );
		updateWorld( this.world, this.listener, dt );

		[ this.x, this.y, this.z ] = this.ball.position;
		[ this.vx, this.vy, this.vz ] = this.ball.motionProperties.linearVelocity;
		this.speed = Math.hypot( this.vx, this.vz );
		if ( T.cap && this.speed > T.cap / 9 ) { const k = T.cap / 9 / this.speed; this.speed *= k; this.vx *= k; this.vz *= k; rigidBody.setLinearVelocity( this.world, this.ball, [ this.vx, this.vy, this.vz ] ); }
		if ( this.touching.carton && this.speed > CARTON.burst ) this.burst();
		if ( this.touching.carton && this.speed > 1 ) { const k = - Math.min( 0.06, this.touching.carton * CARTON.drag / this.speed ); this.nudge( 0, 0, this.vx * k, this.vz * k ); }
		keepOut( this, R, this.walls(), this.track.city ? this.hull.radius : R );
		if (this.track.loops.length && travel(this, R)) { rigidBody.setPosition(this.world, this.ball, [this.x, this.y, this.z], true); rigidBody.setLinearVelocity(this.world, this.ball, [this.vx, this.vy, this.vz]); }
		this.roam();
		this.hit = this.touching.rail || this.touching.block || this.touching.rock ? Math.hypot( this.vx - ox, this.vz - oz ) : 0;   // force in m/s

		const wasAir = this.airTime;
		this.grounded = this.y - R - this.where.y - ( this.where.rim && this.y - R > this.where.roadY + WILD.over ? WILD.rail : 0 ) - this.lifted < 0.15;
		this.airTime = this.grounded ? 0 : this.airTime + dt;
		this.landed = this.grounded && wasAir > 0.25 ? wasAir : 0;

		if ( this.track.knobs?.list.length ) this.track.knobs.feel( this, dt );
		this.soccer?.step( dt, this.hull );

		// Angle between heading and direction of travel
		const f = this.vx * fx + this.vz * fz, r = - this.vx * fz + this.vz * fx;
		this.slip = this.speed > 3 && f > 0 ? Math.atan2( r, f ) : 0;
		this.sideways = this.speed > 3 ? Math.abs( Math.atan2( r, f ) ) : 0;   // 0 to π, even when the tail leads
		this.skid = this.speed > 3 ? Math.atan2( r, Math.abs( f ) ) : 0;   // like slip, but without the jump at 90 degrees

		// Airfield: everyone may leave the road and come back anywhere, the nearest one counts
		if ( this.track.def.airfield && Math.abs( this.where.side ) > this.where.half + 1 ) this.where = this.track.ground( this.x, this.z );

		// Fallen off or lost in the terrain: continue at the last safe spot
		const g = this.where;
		if ( g.road && this.grounded && g.deck === undefined && !g.loop && !this.tumble && Math.abs( g.side ) < g.half - 0.4 ) { this.safeS = this.track.loops.find((L) => g.s < L.s && g.s > L.s - L.back) ? this.track.loops.reduce((s, L) => g.s < L.s && g.s > L.s - L.back ? L.s - L.back : s, g.s) : this.track.shore ? this.track.shore( g.s ) : g.s; this.offroad = 0; }
		if ( ! g.road && ! this.astray ) this.offroad += dt;
		this.ford = g.road && ! this.sunk && this.track.water?.find( ( w ) => ! w.deep && g.s > w.s0 && g.s < w.s1 );
		this.wade = this.ford ? Math.max( 0, WATER.level - ( this.y - R ) ) : 0;
		if ( this.safe && g.road && this.grounded && ! g.jump ) this.remember();
		if ( g.lake && this.y - R < ( this.track.city ? CITY.river : WATER.level ) ) this.sunk = true;
		const wet = this.wade > 0 || this.sunk;
		this.splash = wet && ! this.damp ? this.speed + 1 : 0;   // the moment it hits the water
		this.damp = wet ? 0.5 : Math.max( 0, ( this.damp || 0 ) - dt );
		if ( this.falling || this.sunk || ( ! g.road && ! this.astray && this.y < g.roadY - 2 ) || ( ! g.road && this.track.decks && this.grounded ) ) {   // beyond the rails of a track with decks

			if ( ! this.falling ) this.event = 'fall';
			this.falling += dt;

		}

		if ( this.drowned ) return;   // out of the game, see hunt.js
		if (this.tumble) { tumble(this, dt); if (bounce(this)) { rigidBody.setPosition(this.world, this.ball, [this.x, this.y, this.z], true); rigidBody.setLinearVelocity(this.world, this.ball, [this.vx, this.vy, this.vz]); } }
		if ( this.falling > T.fallTime + (this.tumble ? LOOP.linger : 0) || this.offroad > 4 || this.y < - 12 ) { this.rescue(); this.event = 'respawn'; }
		if ( this.cut || this.where.away > WILD.far ) { const { cut } = this; this.placeAt( this.safeS ); Object.assign( this, { event: 'respawn', cut } ); }

	}

}
