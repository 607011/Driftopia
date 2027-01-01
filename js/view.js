// Displays a moving car: pose, wheels, flames, tyre marks and the
// chase camera. For single player and multiplayer.
import * as THREE from 'three';
import { STEP } from './car.js';
import { ORGONE } from './orgone.js';
import { SPICE, burrow, ducking } from './spice.js';
import { WATER } from './track.js';
import { CITY } from './city.js';
import { placed } from './loops.js';

const up = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), m4 = new THREE.Matrix4(), quat = new THREE.Quaternion();
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const ease = ( k, dt ) => 1 - Math.exp( - k * dt );

const spot = new THREE.Vector3(), tip = new THREE.Quaternion(), nod = new THREE.Euler( 0, 0, 0, 'YXZ' );

// Orgone mode: flames of another colour, and a haze around the car that swells and fades (swell from 0 to 1)
function charge( model, on, swell ) {

	if ( on !== !! model.charged ) for ( const f of model.flames ) f.children.forEach( ( m, i ) => {

		if ( on ) { m.userData.plain = m.material; m.material = m.material.clone(); m.material.color.set( ORGONE.colors[ i ] ); }
		else if ( m.userData.plain ) { m.material.dispose(); m.material = m.userData.plain; delete m.userData.plain; }

	} );
	model.charged = on;
	if ( on && ! model.haze ) {

		const look = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
		model.haze = new THREE.Group();
		for ( const r of [ 1, 0.8 ] ) model.haze.add( new THREE.Mesh( new THREE.IcosahedronGeometry( r, 2 ), new THREE.MeshBasicMaterial( { color: ORGONE.glow, ...look } ) ) );
		model.haze.position.set( 0, 0.4, 0.1 );
		model.root.add( model.haze );

	}
	if ( ! model.haze ) return;
	model.haze.visible = on;
	model.haze.scale.set( 1.15, 0.75, 2.2 ).multiplyScalar( 1 + swell * 0.12 );
	model.haze.children.forEach( ( m, i ) => { m.material.opacity = ( 0.1 + swell * 0.14 ) * ( 1 + i * 0.6 ); } );

}

// Back to normal at once: for a new run, and for the turntable, where nobody calls pose
export function discharge( model ) { if ( model.charged || model.haze?.visible ) charge( model, false, 0 ); }

// The driver's view (Chase.ride)
export const COCKPIT = {
	eye: [ 0.9, 0.1 ],   // m above the ground and ahead of the middle of the car, for all that are not in eyes. A third one: m to the left
	eyes: {
		buggy: [ 1.1, - 0.12, 0.2 ], muscle: [1.08, -0.2, 0.21], eiswagen: [1.22, 0.35, 0.24], zitrusbus: [1.46, 1.05, 0.3], sattelzug: [1.46, 0.3, 0.29], gliederzug: [1.35, 0.4, 0.28], formel: [0.72, -0.02], grandprix: [0.76, -0.02], raid: [1.2, -0.1, 0.2],
		ape: [1.02, 0.22], streife: [1.02, -0.16, 0.24], gruppeb: [0.98, -0.2, 0.2], rauchlaster: [1.14, 0, 0.24], ram: [ 1.33, - 0.1, 0.28 ], pappe: [ 1.02, - 0.16, 0.2 ], marmelade: [1.05, -0.2, 0.2], matcha: [0.975, -0.15, 0.2], cabrio: [1.03, -0.25, 0.21], pfefferpony: [1.08, -0.22, 0.22], duese: [1.02, -0.12, 0.22], van: [1.17, 0.16, 0.27], nachtschicht: [0.93, -0.28, 0.2], elfer: [0.92, -0.26, 0.2], kaefer: [ 1.12, - 0.14, 0.19 ], familie: [ 1.15, - 0.02, 0.24 ], kirsche: [ 1, 0.2 ], kobra: [ 1.04, - 0.32, 0.21 ], rhabarber: [ 0.98, - 0.24, 0.21 ], zehner: [ 0.82, 0.1 ], minze: [ 0.92, - 0.24, 0.2 ], saeure: [0.95, -0.24, 0.2], dumango: [1.1, -0.24, 0.22], traube: [0.93, -0.3, 0.2], stockcar: [0.84, -0.26, 0.2], stromer: [0.95, -0.2, 0.21],
	},
	sway: 0.5,           // share of the diving and leaning of the body
	drift: [ 0.45, 0.6 ],   // how far the eyes follow the direction of travel in a drift, and at most in rad
	turn: 6,             // how quickly they do, per s
	down: 0.06,          // rad the view is tilted down
	fov: [ 68, 8, 10 ],  // degrees at a standstill, more at speed, more on nitro
};

// Working suspension of the vehicles that have legs (cars.js), so far the kaefer. Display only, for real and simple physics alike:
// every wheel goes by the ground right below it, the body by its springs
export const TRAVEL = {
	up: 0.13, down: 0.16,   // m a wheel moves up and down from where it rests
	sink: 16,               // how quickly it comes down, per s. Up it goes at once
	body: 1.5,              // the body dives and leans so many times as much, otherwise nothing of it shows from behind
	arm: 0.45,              // m from the pivot to the wheel: the shorter, the more it moves inwards and leans
	lean: 0.25,             // share of the angle of the arm that the wheel leans with
};
const hub = new THREE.Vector3(), back = new THREE.Quaternion();

// Where the wheels are. Returns how far the car has to be lifted because the ground is higher than they can go
function reach( { legs, feet, root }, car, dt, snap ) {

	let lift = 0;
	legs.forEach( ( l, i ) => {

		spot.set( l.home.x, 0, l.home.z ).applyQuaternion( root.quaternion ).add( root.position );
		const gap = car.falling ? - 9 : car.track.ground( spot.x, spot.z, car.where.index, car.roving ).y - spot.y;
		const to = Math.max( - TRAVEL.down, Math.min( TRAVEL.up, gap ) );
		l.travel = to > l.travel || snap ? to : l.travel + ( to - l.travel ) * ease( TRAVEL.sink, dt );
		lift = Math.max( lift, gap - TRAVEL.up );
		feet[ i ].y = l.travel;

	} );
	return lift;

}

// Hubs, arms, springs and shock absorbers, once it is clear where the body is
function settle( { legs, wheels, body } ) {

	back.copy( body.quaternion ).invert();
	legs.forEach( ( l, i ) => {

		const h = wheels[ i ].hub, high = l.home.y + l.travel;
		const rise = Math.max( - 0.3, Math.min( 0.3, hub.set( l.home.x, high, l.home.z ).sub( body.position ).applyQuaternion( back ).y - l.home.y ) );
		h.position.set( l.home.x - l.side * ( TRAVEL.arm - Math.sqrt( TRAVEL.arm ** 2 - rise ** 2 ) ), high, l.home.z );
		h.rotation.z = l.side * TRAVEL.lean * Math.asin( rise / TRAVEL.arm );
		l.place( hub.copy( h.position ).sub( body.position ).applyQuaternion( back ), h.rotation.y );

	} );

}

// How far the lowest of these points on the car is below the ground. Capped, because the
// back wall of a ramp is no ground to climb onto.
function depth( points, { root, body, climb }, car, onBody ) {

	let d = 0;
	if ( car.falling ) return d;
	for ( const p of points ) {

		spot.copy( p );
		if ( onBody ) spot.applyEuler( body.rotation ).add( body.position );
		spot.applyQuaternion( root.quaternion ).add( root.position );
		d = Math.max( d, car.track.ground( spot.x, spot.z, car.where.index, car.roving ).y - spot.y );

	}

	return Math.min( climb * ( car.track.askew?.length ? 1.5 : 1 ), d );   // no ramps among the steep waves

}

// Tilt the loose load: the first group is the foot, the others wobble on top of it. null = at rest
export function wobble( model, o ) {

	model.load.forEach( ( g, i ) => {

		const k = g.userData.sway, a = o ? i ? o.scoop : o.cone : [ 0, 0 ], q = ! i && o ? o.squash * k : 0;
		g.rotation.set( a[ 0 ] * k, 0, a[ 1 ] * k );
		if ( ! i ) g.scale.set( 1 - q * 0.5, 1 + q, 1 - q * 0.5 );

	} );
	// Aerials: every link bends a little, the upper ones also with the lash
	model.whip.forEach( ( g ) => {

		const { i, links: n, sway } = g.userData, bend = ( k ) => o ? sway * ( o.whip[ k ] / n + o.lash[ k ] * 2 * i / ( n * ( n - 1 ) ) ) : 0;
		g.rotation.set( bend( 0 ), 0, bend( 1 ) );

	} );

}

// The same in a loop, or while falling out of one (loops.js): there the road says which way is up
function hung(car, model, springs, dt, t, at) {

	const { root, body: b, legs } = model, much = legs.length ? TRAVEL.body : 1;
	quat.setFromRotationMatrix(m4.makeBasis(right.set(...at.right).negate(), up.set(...at.up), fwd.set(...at.ahead)));
	root.quaternion.copy(quat); root.position.set(at.x, at.y, at.z);
	b.rotation.set(springs.pitch * much, 0, springs.roll * much);
	b.position.y = springs.y * much;
	wobble(model, springs.load);
	legs.forEach((l, i) => { l.travel = 0; model.feet[i].y = 0; });
	model.lift = model.raise = 0;

}

// Fit the model between two physics steps (t = 0..1). Returns position and heading
export function pose( car, model, springs, dt, t, snap ) {

	const p = car.prev, x = p.x + ( car.x - p.x ) * t, y = p.y + ( car.y - p.y ) * t - 0.5 - ( car.grounded ? car.lifted : 0 ), z = p.z + ( car.z - p.z ) * t;
	const yaw = p.yaw + ( car.yaw - p.yaw ) * t, w = car.where, at = car.loop || car.tumble ? placed(car, 0.5, t) : null, { legs } = model;
	if (at) hung(car, model, springs, dt, t, at); else {

	// Tilt: like the road when on the ground, along the flight path in the air
	const slope = car.grounded ? Math.min( 1.5, w.slope ) : 0.5 * car.vy / Math.max( 6, car.speed );
	const dir = car.grounded ? w.yaw : yaw;
	up.set( - Math.sin( dir ) * slope, 1, - Math.cos( dir ) * slope ).normalize();
	fwd.set( Math.sin( yaw ), 0, Math.cos( yaw ) );
	right.crossVectors( up, fwd ).normalize();
	fwd.crossVectors( right, up );
	quat.setFromRotationMatrix( m4.makeBasis( right, up, fwd ) );
	if ( snap ) model.root.quaternion.copy( quat ); else model.root.quaternion.slerp( quat, ease( 14, dt ) );
	model.root.position.set( x, y, z );

	// The body hangs on the springs, the wheels stay on the ground
	const b = model.body;
	const much = legs.length ? TRAVEL.body : 1;
	b.rotation.set( springs.pitch * much, 0, springs.roll * much );
	b.position.y = springs.y * much;
	wobble( model, springs.load );

	// Nothing may dip into the road: the ball sinks in a little in hollows, the tilt lags behind
	// at kinks, and the springs let nose and tail dive. Up at once, back down gently. Display
	// only, the physics knows nothing of it.
	const sink = snap ? 0 : Math.exp( - 12 * dt );
	model.root.position.y += model.lift = Math.max( legs.length ? Math.min( model.climb, reach( model, car, dt, snap ) ) : depth( model.feet, model, car ), ( model.lift || 0 ) * sink );
	b.position.y += model.raise = Math.max( depth( model.soles, model, car, true ), ( model.raise || 0 ) * sink );
	if ( car.track?.knobs?.list.length && model.raise > 0.05 ) { const more = depth( model.soles, model, car, true ); b.position.y += more; model.raise += more; }
	}   // a leaning car goes up askew, a long nose is still in the bump then
	for ( const wh of model.wheels ) {

		wh.w.rotation.x += ( car.throttle * 12 ) * dt * 2;
		if ( wh.front ) wh.hub.rotation.y += ( - car.steer * 0.5 - wh.hub.rotation.y ) * ease( 10, dt );

	}

	model.rider?.step(car.steer, springs.load, car.speed, dt);
	if (model.neon) model.neon.visible = car.grounded || !!at;   // its glow lies on the road
	if ( legs.length ) settle( model );
	if ( springs.trailer ) springs.trailer.pose( model, car, springs.roll, t, at );

	const flare = model.flare = ( model.flare || 0 ) + ( car.boost - ( model.flare || 0 ) ) * ease( car.boost ? 18 : 10, dt );
	if ( car.spit ) car.spit = car.spit > 0.06 ? car.spit * Math.exp( - 14 * dt ) : 0;   // bangs from the exhaust, set by the sound
	const swell = car.orgone ? 0.5 + 0.5 * Math.sin( performance.now() / 500 * Math.PI * ORGONE.beat ) : 0;
	if ( !! car.orgone !== !! model.charged || model.haze?.visible ) charge( model, !! car.orgone, swell );
	const burn = Math.max( flare, car.spool * 0.45 || 0, car.spit || 0, car.orgone ? 0.3 + swell * 0.3 : 0 );   // a jet engine always has a little flame
	for ( const f of model.fans ) f.rotation.z += ( 3 + ( car.spool || 0 ) * 40 ) * dt;
	for ( const f of model.flames ) { f.visible = burn > 0.05; f.scale.set( 0.8 + burn * 0.4, 0.8 + burn * 0.4, burn * ( 0.75 + Math.random() * 0.6 ) + 0.01 ); }
	model.zap( flare, dt );
	model.brake( !! car.braking ); model.siren( car.boost || car.siren, performance.now() / 1000 );
	if (at) return { x: at.x, y: at.y, z: at.z, yaw, tail: springs.trailer?.spec.tail || 0, at };
	return { x, y, z, yaw, tail: springs.trailer?.spec.tail || 0 };

}

// Chase camera: looks between the car's nose and its direction of travel. snap = jump on the next frame
export class Chase {

	constructor( camera ) { Object.assign( this, { camera, snap: true, yaw: 0, y: 0, fov: 60, tilt: 0, calm: 0, room: 1, lid: null, outside: null, gaze: null, up: 0, glance: 0, lens: COCKPIT.fov[ 0 ] } ); }   // gaze: something in the sky to look up to, { x, y, z }

	follow( car, { x, y, z, yaw, tail = 0, at = null }, style, flare, dt ) {

		if (car.loop && at) { this.loop(car, at, yaw, flare, dt, tail); return; }
		this.settle(car, { x, y, z, yaw, tail }, style, flare, dt);
		this.recover(dt);

	}

	// In a loop the camera drives behind on the same road, so it stands up and turns over as well
	loop(car, { x, y, z, u, side }, yaw, flare, dt, tail) {

		const { camera } = this, L = car.loop, pace = Math.min(1, car.speed / 20), dist = 6.2 + pace * 0.8 + tail * 0.8;
		this.yaw += wrap(yaw - car.skid * 0.45 - this.yaw) * ease(5, dt); this.y = L.p.y; this.tilt = 0; this.outside = null;
		const a = this.yaw - L.p.yaw, eye = L.frame(u - Math.cos(a) * dist, side + Math.sin(a) * dist, 3.9 + tail * 0.55), far = 4.5 * Math.max(0.1, 1 - L.tight(u) * 7), aim = L.frame(u + Math.cos(a) * far, side - Math.sin(a) * far, 0.7);   // in a tight bend not so far ahead, or the car drops out of the picture
		camera.position.set(eye.x, eye.y, eye.z); this.high ??= new THREE.Vector3(0, 1, 0);
		this.high.set(...L.frame(u - dist / 2).up); camera.up.copy(this.high); camera.lookAt(aim.x, aim.y, aim.z); camera.up.set(0, 1, 0);
		this.wide(car, flare, dt, pace); this.snap = false; this.home = { p: camera.position.clone(), q: camera.quaternion.clone(), left: 1 };

	}

	// Back to the usual view without a jump
	recover(dt) {

		const { camera, home } = this;
		if (!home) return;
		if (this.snapped || (home.left *= Math.exp(-5 * dt)) < 0.01) { this.home = null; return; }
		home.off ??= home.p.sub(camera.position); home.turn ??= home.q.premultiply(quat.copy(camera.quaternion).invert());
		camera.position.addScaledVector(home.off, home.left); camera.quaternion.multiply(quat.identity().slerp(home.turn, home.left));

	}

	wide(car, flare, dt, pace) {

		const { camera } = this, wide = camera.aspect < 1 ? 14 : 0;
		this.fov += (56 + wide + pace * 14 + (flare + (car.dash ? 0.9 : 0)) * 13 - this.fov) * ease(4, dt);
		camera.fov = this.fov; camera.updateProjectionMatrix();

	}

	settle(car, { x, y, z, yaw, tail = 0 }, style, flare, dt) {

		const camera = this.camera, w = car.where, target = yaw - car.skid * 0.45;
		this.snapped = this.snap;
		if ( this.snap ) { this.yaw = target; this.y = y; }
		// During donuts the camera keeps still and backs off, otherwise you get dizzy
		this.calm += ( ( style.spin > 2.2 && style.orbit < style.spin * 0.6 ? 1 : 0 ) - this.calm ) * ease( 3, dt );
		this.yaw += wrap( target - this.yaw ) * ease( 5 * ( 1 - this.calm ) ** 2, dt );
		this.y += ( y - this.y ) * ease( car.grounded ? 9 : 4, dt );
		const pace = Math.min( 1, car.speed / 20 ), dist = 6.2 + pace * 0.8 + this.calm * 5 + tail * 0.8;   // room for a trailer
		if ( car.falling ) {   // on a fall, stay at the top and watch the car go

			if (car.tumble) { const { x: sx, y: sy, z: sz } = car.tumble.seat; camera.position.set(sx, sy, sz); this.home = null; }
			else if ( this.outside ) camera.position.copy( this.outside );
			camera.lookAt( x, y, z );

		} else {

			this.outside = null;
			const cx = x - Math.sin( this.yaw ) * dist, cz = z - Math.cos( this.yaw ) * dist;
			const climb = car.grounded && w.road ? w.slope * Math.cos( this.yaw - w.yaw ) : 0;
			this.tilt += ( climb - this.tilt ) * ease( 4, dt );
			let cy = Math.max( this.y + 3.9 + tail * 0.55 + this.calm * 4 - this.tilt * dist * 0.8, car.track.terrain( cx, cz )[ 0 ] + 1.6 );
			cy += ( w.y + SPICE.eye - cy ) * ducking( car.track, car, dist );   // heads down, a lorry
			camera.position.set( cx, cy, cz );
			const up = this.up += ( ( this.gaze ? 1 : 0 ) - this.up ) * ease( 6, dt );
			if ( up > 0.01 ) { this.raise( car, x, z, dist, up, dt ); return; }
			if ( car.track.city ) this.squeeze( car.track.city, x, z, dt );
			burrow( car.track, car, camera.position, dist );   // not out of the salami
			camera.lookAt( x + Math.sin( this.yaw ) * 4.5, this.y + 0.7 + this.tilt * 4.5, z + Math.cos( this.yaw ) * 4.5 );

		}

		this.wide(car, flare, dt, pace);
		this.snap = false;

	}

	// The driver's view, after follow, which keeps the usual one ready. The car has to be hidden here as well
	// cabin: what there is to see of it from the inside (cockpit.js)
	ride( model, vehicle, car, flare, dt, snap, cabin ) {

		const { camera } = this, { root, body } = model, eyes = COCKPIT.eyes[ vehicle ] || COCKPIT.eye, [ high, ahead, aside = 0 ] = eyes, sway = COCKPIT.sway / ( model.legs.length ? TRAVEL.body : 1 ), { drift: [ share, most ], fov } = COCKPIT;
		this.leave();
		const k = snap ? 1 : ease( COCKPIT.turn, dt ), wide = camera.aspect < 1 ? 14 : 0;
		this.glance += ( Math.max( - most, Math.min( most, - car.skid * share ) ) - this.glance ) * k;
		tip.setFromEuler( nod.set( body.rotation.x * sway, 0, body.rotation.z * sway ) ).premultiply( root.quaternion );
		camera.position.set( aside, high + body.position.y * sway, ahead ).applyQuaternion( root.quaternion ).add( root.position );
		cabin?.sit( camera.position, tip, eyes );
		cabin?.legs.forEach( ( l, i ) => l.place( model.legs[ i ].at, model.legs[ i ].turn ) );
		// Forwards, or up to the helicopter
		fwd.set( Math.sin( this.glance ), - COCKPIT.down, Math.cos( this.glance ) ).applyQuaternion( tip );
		if ( this.up > 0.01 && this.last ) fwd.normalize().lerp( spot.copy( this.last ).sub( camera.position ).normalize(), this.up );
		camera.up.set( 0, 1, 0 ).applyQuaternion( tip );
		camera.lookAt( fwd.add( camera.position ) );
		camera.up.set( 0, 1, 0 );
		this.lens += ( fov[ 0 ] + wide + Math.min( 1, car.speed / 20 ) * fov[ 1 ] + ( flare + ( car.dash ? 0.9 : 0 ) ) * fov[ 2 ] - this.lens ) * ( snap ? 1 : ease( 4, dt ) );
		camera.fov = this.lens; camera.updateProjectionMatrix();

	}

	// Where the usual camera is, for as long as it looks out of the car
	leave() { ( this.outside ??= new THREE.Vector3() ).copy( this.camera.position ); }

	// Out of the car, turned by dir, rad to the left of ahead. After follow, which has the usual view back in the next frame.
	// The car itself has to be hidden for it, one would look at its insides
	peek( model, dir ) {

		this.leave();
		const { camera } = this, { root } = model;
		if ( ! model.eye ) {   // where the eyes are: a good way up, measured once

			root.updateMatrixWorld( true );
			model.eye = Math.max( 0.8, Math.min( 2.4, new THREE.Box3().setFromObject( model.body ).getSize( up ).y * 0.75 ) );

		}

		camera.position.set( 0, model.eye, 0 ).applyQuaternion( root.quaternion ).add( root.position );
		camera.up.set( 0, 1, 0 ).applyQuaternion( root.quaternion );
		camera.lookAt( fwd.set( Math.sin( dir ), - 0.04, Math.cos( dir ) ).applyQuaternion( root.quaternion ).add( camera.position ) );
		camera.up.set( 0, 1, 0 );
		camera.fov = camera.aspect < 1 ? 85 : 70; camera.updateProjectionMatrix();

	}

	// Looks up from right behind the car, through a longer lens
	raise( car, x, z, dist, up, dt ) {

		const { camera } = this, p = camera.position, g = this.last = this.gaze || this.last, yaw = this.yaw + wrap( Math.atan2( g.x - x, g.z - z ) - this.yaw ) * up;
		const high = Math.atan2( g.y + 1.5 - this.y - 1.4, Math.hypot( g.x - x, g.z - z ) + dist ), low = Math.atan2( this.y + 0.7 - p.y, dist + 4.5 ), tilt = low + ( high + 0.1 - low ) * up;   // below the messages
		p.set( x - Math.sin( yaw ) * dist, p.y + ( this.y + 1.2 - p.y ) * up, z - Math.cos( yaw ) * dist );
		if ( car.track.city ) this.squeeze( car.track.city, x, z, dt );
		camera.lookAt( p.x + Math.sin( yaw ) * Math.cos( tilt ), p.y + Math.sin( tilt ), p.z + Math.cos( yaw ) * Math.cos( tilt ) );
		this.fov += ( ( camera.aspect < 1 ? 50 : 36 ) - this.fov ) * ease( 4, dt );
		camera.fov = this.fov; camera.updateProjectionMatrix();
		this.snap = false;

	}

	// In the city: never behind a wall, instead closer to the car and a little higher, but not through a ceiling
	squeeze( city, x, z, dt ) {

		const p = this.camera.position, dx = p.x - x, dz = p.z - z, l = Math.hypot( dx, dz ) || 1, lid = Math.min( city.ceiling( x, z ), city.ceiling( p.x, p.z ) );
		if ( lid < p.y + 0.6 ) this.lid = Math.min( this.lid ?? Infinity, p.y, lid - 0.6 ); else this.lid = Math.min( p.y, ( this.lid ?? p.y ) + dt * 4 );
		p.y = this.lid;
		const free = Math.max( 0.15 / l, city.sight( x, z, p.x + dx / l * 0.5, p.z + dz / l * 0.5, p.y ) * ( l + 0.5 ) / l - 0.5 / l );
		this.room = this.snap || free < this.room ? Math.min( 1, free ) : this.room + ( Math.min( 1, free ) - this.room ) * ease( 3, dt );
		p.x = x + dx * this.room; p.z = z + dz * this.room;
		if ( lid === Infinity ) p.y += ( 1 - this.room ) ** 2 * 3.5;   // back to the wall: look down from above

	}

}

// Tyre marks and sugar dust, once per physics step
// clean: only dust, no marks
export function trails( car, model, fx, trailer, clean = false ) {

	if (car.loop || car.tumble) return;   // it is not where x and z say
	const sliding = car.marks;
	const tide = car.track.city ? CITY.river : WATER.level, g = car.where, travel = Math.atan2( car.vx, car.vz ), sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
	for ( const side of [ - 1, 1 ] ) {

		const x = car.x - sin * model.tz + cos * model.tx * side, z = car.z - cos * model.tz - sin * model.tx * side;
		if ( sliding ) {

			if ( ! clean ) fx.mark( x, g.y, z, travel, car.speed * STEP, - Math.atan( g.slope * Math.cos( travel - g.yaw ) ) );
			if ( Math.random() < 0.45 ) fx.puff( x, g.y, z, Math.min( 1, Math.max( Math.abs( car.skid ), ( car.chassis?.slide || 0 ) * 0.2 ) ) );

		}

		if ( car.snowy && car.grounded && Math.random() < car.speed * 0.012 ) fx.puff( x, g.y, z, 0.5 );   // powder
		if ( car.boost && ! model.electric && Math.random() < 0.5 ) fx.puff( x - sin * 1.2, car.y - 0.35, z - cos * 1.2, 0.5 );
		if ( car.dash && car.grounded ) for ( let i = 0; i < 2; i ++ ) fx.puff( x, g.y, z, 1.1 );   // sherbet
		if ( car.landed ) for ( let i = 0; i < 10; i ++ ) fx.puff( x, g.y, z, 1 );

	}

	// Water: a bow wave in the river, a fountain on the way in
	if ( car.wade ) for ( let i = 0; i < car.speed / 6; i ++ ) fx.puff( car.x + ( Math.random() - 0.5 ) * 1.6 + sin * 0.6, car.where.y + car.wade, car.z + ( Math.random() - 0.5 ) * 1.6 + cos * 0.6, 1.2, true );
	if ( car.splash ) for ( let i = 0; i < 34; i ++ ) fx.puff( car.x + ( Math.random() - 0.5 ) * 2, tide, car.z + ( Math.random() - 0.5 ) * 2, 1 + car.splash / 12 * Math.random(), true );
	if ( car.sunk && Math.random() < 0.3 ) fx.puff( car.x, tide, car.z, 0.4, true );   // blub

	// The trailer leaves marks of its own when it swings out
	if ( trailer?.at && car.grounded && car.where.road ) for ( const link of trailer.links() ) if ( Math.abs( link.slide ) > 2.5 ) for ( const side of [ - 1, 1 ] ) {

		const x = link.x + Math.cos( link.yaw ) * 0.6 * side, z = link.z - Math.sin( link.yaw ) * 0.6 * side;
		fx.mark( x, link.y, z, travel, car.speed * STEP, - Math.atan( g.slope * Math.cos( travel - g.yaw ) ) );
		if ( Math.random() < 0.3 ) fx.puff( x, link.y, z, 0.6 );

	}

}
