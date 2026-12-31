// Realistic physics, a prototype: a car on four wheels with springs, tyres, gears and weight that moves about.
// Not everywhere, see lifelike in main.js. The ball of car.js stays as the body that lies on the ground and
// bumps into walls, but without friction: how the car moves along the ground is worked out here.
//
// Scale: metres and seconds are those of the game, the car is as big as its model. Displayed speed is the real one
// (1 m/s = 9 km/h), so all speeds are a 2.5th of the real ones. Gravity is that of the game, 1.5 times the real one,
// and all other accelerations grow with it, so the car grips, leans and squats as it should, only quicker.
// All forces are per kilogram of the car. Right is positive, also for turning. Without graphics.
// What the vehicles are made of is in specs.js.
import { pull } from './loops.js';

export const CHASSIS = {
	steps: 8,        // per step of the physics
	real: 2.5,       // real m/s per m/s of the game
	along: 0.11, across: 0.15,   // slip at which a tyre holds best: share of the speed, and tangent of the angle
	shape: 1.3,      // of the tyre curve: beyond its best it falls to 0.89. If it falls much lower, the car spins like a top
	tired: 0.12,     // grip lost with twice the load
	slow: 1.2,       // m/s below which slip is reckoned as if the car went that fast
	lock: 0.6,       // rad, front wheels at most
	turn: 4,         // rad/s, how fast they turn
	margin: 1.15,    // steering angle at speed: so many times the angle of best grip, on top of what the bend needs
	last: 4,         // how late on the way of the stick the rest up to full lock comes. Held over, the wheels are always at full lock
	brake: 1.05,     // brakes against grip
	bias: 0.12,      // slip at which the anti-lock brakes let go
	coast: 0.9,      // m/s², engine braking at high revs
	roll: 0.25,      // m/s², rolling resistance
	diff: [ 0.6, 1.5 ],   // how firmly the left and right wheels in front are tied together, and both axles if both are driven; at the back it is lock in specs.js
	up: [ 0.46, 0.477 ], down: [ 0.292, 0.523 ],   // share of the redline at which it changes up and down, and how much more on full throttle
	stall: 0.346,    // share of the redline the engine pulls away with on full throttle
	boost: 0.9,      // what a torque converter adds to the torque from a standstill
	// Traction control: slip of the driven wheels, 1 is the best a tyre can do, from which it takes back the engine, how firmly, how quickly
	// it lets go again per s, and the share of the drive it always leaves
	tc: [ 1, 0.8, 4, 0.1 ],
	// Stability program: m/s from which it is awake, rad/s the car may turn more or less than the wheels ask for, how firmly it brakes
	// single wheels against that, how firmly it takes back the engine, share of the grip it reckons with, how it counts sliding sideways
	// on top, loose: what it lets pass on top the further it is turned down, in rad of sliding, rad/s of turning and slip of the driven wheels, so that a slide can be held and only spinning is caught, spot: for donuts. Below the first in m/s
	// it falls asleep if the wheels are turned at least half way, and sleeps until the car is faster than the second, the sooner the more of it
	// there is, at 100 % it never does; the third is how quickly it goes to sleep and wakes up per s. A slide out of speed never gets there, and push: against a car that goes straight on instead of round the bend it is gentler, share of the force, brakes and least drive left
	esp: { from: 2.5, free: 0.25, brake: 0.9, cut: 3.6, grip: 0.95, slide: 5, loose: [ 0.7, 4, 8 ], spot: [ 7, 20, 4 ], push: [ 0.25, 0.2, 0.5 ] },
	verge: 0.4,      // beside the road and on sand: share of the drag of the simple physics (offroad in setup.js), races only
	hold: 1.2,       // m/s below which a car with no foot on the pedals stays put on a hill
	// Rise per metre from which hills get no harder, up or down, races only: Ice Peak has 0.54, where two driven wheels spin on the
	// spot. Then the same for pulling away uphill, and the speed in m/s up to which that fades out
	steep: [ 0.24, 0.02, 5 ],
	gap: [ 0.06, 0.4 ], rest: 0.25,   // s a change of gear takes and share of the drive meanwhile, s until the next one
};

const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const B = Math.tan( Math.PI / 2 / CHASSIS.shape );

export class Chassis {

	constructor( spec ) {

		this.spec = spec;
		const a = spec.base * ( 1 - spec.front ), b = spec.base * spec.front, t = spec.track / 2;
		// a: ahead of the centre of gravity, b: to the right of it, share: of the weight
		this.wheels = [ [ a, - t, spec.front / 2 ], [ a, t, spec.front / 2 ], [ - b, - t, ( 1 - spec.front ) / 2 ], [ - b, t, ( 1 - spec.front ) / 2 ] ].map( ( [ a, b, share ] ) => ( { a, b, share, front: a > 0 } ) );
		if ( spec.solo ) this.wheels.splice( 0, 2, { a, b: 0, share: spec.front, front: true } );
		for ( const w of this.wheels ) { const mates = this.wheels.filter( ( q ) => q.front === w.front ); w.mate = mates.find( ( q ) => q !== w ) || w; w.drive = ( w.front ? spec.split : 1 - spec.split ) / mates.length; w.grip = w.front ? 1 : spec.rear; }
		this.guard = 1;   // traction control and stability program, 0 (off) to 1 (all they can do), for vehicles that have them (tc, esp in specs.js)
		this.abs = true;  // the switch in the settings, for vehicles that have anti-lock brakes (abs in specs.js)
		this.force = 1;   // times the torque of the engine, for patrol cars (hunt.js)
		this.inertia = { yaw: a * b, pitch: a * b * 0.9, roll: ( spec.track * 0.38 ) ** 2 };
		this.reset();

	}

	// h: body above its place of rest in m, p: nose down, l: right side down, both in rad. spin: speed of the tread in m/s
	reset() {

		Object.assign( this, { turning: 0, steer: 0, gear: 0, rpm: this.spec.idle, shift: 0, wait: 0, h: 0, vh: 0, p: 0, vp: 0, l: 0, vl: 0, ax: 0, ay: 0, slide: 0, back: false, air: false, leash: 1, reins: 1, alert: 1, play: false, tc: false, esp: false } );
		for ( const w of this.wheels ) Object.assign( w, { spin: 0, load: 0, slip: 0, up: 0, race: 0, pinch: 0 } );

	}

	// hp per kg, the engine at its best
	get power() { return Math.max( ...this.spec.torque.map( ( [ rpm, nm ] ) => rpm * nm ) ) / 7022 / this.spec.mass; }

	// How far the stick has to go to turn the wheels to this angle, right is positive. For the computer
	stick( angle, car ) {

		const { most, loose } = this.reach( car ), want = Math.abs( angle ), useful = Math.min( CHASSIS.lock, most + ( angle * loose > 0 ? Math.abs( loose ) : 0 ) );
		let a = 0, b = 1;
		for ( let i = 0; i < 12; i ++ ) { const x = ( a + b ) / 2; if ( x * ( useful + ( CHASSIS.lock - useful ) * x ** CHASSIS.last ) < want ) a = x; else b = x; }
		return Math.sign( angle ) * b;

	}

	// most: angle of the wheels up to which the tyres still gain at this speed. loose: how far the car slides to the side, rad
	reach( { speed, slip }, grip = this.spec.grip, g = 14.7 ) { return { most: Math.min( CHASSIS.lock, Math.atan( this.spec.base * grip * g / Math.max( 1, speed * speed ) ) + CHASSIS.across * CHASSIS.margin ), loose: slip }; }

	pull( rpm ) {

		const T = this.spec.torque;
		for ( let i = 1; i < T.length; i ++ ) if ( rpm < T[ i ][ 0 ] ) { const [ r0, t0 ] = T[ i - 1 ], [ r1, t1 ] = T[ i ]; return t0 + ( t1 - t0 ) * clamp( ( rpm - r0 ) / ( r1 - r0 ), 0, 1 ); }
		return 0;

	}

	// One step of the physics. Reads speed and heading of the car and changes them. input as in Car.step, wet: factor on the grip,
	// push: extra thrust in m/s² (nitro), top: m/s at which the engine is cut off
	step( car, input, dt, { g, wet = 1, push = 0, top = 99 } ) {

		const S = this.spec, C = CHASSIS, sub = dt / C.steps, scale = g / 9.81;
		const fx = Math.sin( car.yaw ), fz = Math.cos( car.yaw );
		let f = car.vx * fx + car.vz * fz, r = - car.vx * fz + car.vz * fx, w = - car.yawRate, yaw = 0;
		const f0 = f, r0 = r, z = input.z || 0;

		// Forwards, brakes, backwards: the pedal means the other thing once the car stands
		if ( ! this.back && z < 0 && f < 0.6 ) this.back = true; else if ( this.back && z > 0 && f > - 0.6 ) this.back = false;
		if ( this.back && ! z && f > 1 ) this.back = false;
		const gas = this.back ? Math.max( 0, - z ) : Math.max( 0, z ), foot = this.back ? Math.max( 0, z ) : Math.max( 0, - z );
		car.braking = foot > 0.03 && Math.abs( f ) > 0.8;

		// Gearbox
		const tread = this.wheels.reduce( ( s, o ) => s + o.spin * o.drive, 0 ), rev = ( i, v = tread ) => Math.abs( v ) * C.real / S.tyre * 30 / Math.PI * ( this.back ? S.reverse : S.gears[ i ] ) * S.axle;
		this.shift = Math.max( 0, this.shift - dt ); this.wait = Math.max( 0, this.wait - dt );
		if ( this.back ) this.gear = 0;
		else if ( ! this.wait ) {

			// It goes by the speed of the car: with spinning wheels it holds the gear, and the limiter keeps them from running away
			const pace = Math.hypot( f, r ), next = rev( this.gear, pace ) > S.redline * ( C.up[ 0 ] + C.up[ 1 ] * gas ) && this.gear < S.gears.length - 1 && ! this.air ? 1 : this.gear && rev( this.gear - 1, pace ) < S.redline * ( C.down[ 0 ] + C.down[ 1 ] * gas ) ? - 1 : 0;
			if ( next ) { this.gear += next; this.shift = C.gap[ 0 ]; this.wait = next > 0 && !S.launch ? C.rest : C.gap[ 0 ]; }

		}
		const ratio = ( this.back ? S.reverse : S.gears[ this.gear ] ) * S.axle, turns = rev( this.gear ), stall = S.electric ? 0 : S.idle + gas * S.redline * C.stall, rpm = Math.max( S.idle, turns, stall );
		const boost = 1 + ( S.auto ? C.boost : 0 ) * gas * ( stall && Math.max( 0, 1 - turns / stall ) );   // the converter slips at low speed and multiplies the torque meanwhile
		this.rpm = Math.min( S.redline * 1.03, rpm );
		const limit = this.back ? 5 : S.top ? Math.max( top, S.top / 9 ) : top;
		let drive = (this.shift ? S.launch ? 0.85 : C.gap[1] : 1) * gas * this.force * this.pull( rpm ) * boost * clamp( ( limit - Math.abs( f ) ) * 1.5, 0, 1 ) * ratio * S.loss / S.tyre / S.mass * scale;
		if ( this.back ) drive = - drive;
		const pedal = drive;
		const drag = gas < 0.05 ? C.coast * Math.min( 1, rpm / S.redline * 1.86 ) : 0;
		const engine = S.inertia * ( ratio / S.tyre ) ** 2 / S.mass;   // what has to be spun up along with the driven wheels

		// Steering: at speed most of the way of the stick covers what the tyres can use, against a slide that much further,
		// and only the last bit goes on to full lock. The wheels always
		// point to the side the player steers to and straight ahead without steering, never anywhere by themselves
		const speed = Math.hypot( f, r ), grip = S.grip * wet;
		// On the bank of a speedway the bend presses the car onto the road, that is what it is there for
		const { bank = 0, bowl } = car.where, flank = Math.hypot( 1, bank ), cling = car.loop && car.grounded ? Math.max(-g, -pull(car, g).lift) : bowl && car.grounded ? Math.max( - g / 2, g * ( 1 / flank - 1 ) + w * f * bank / flank ) : 0;
		const lock = C.lock * car.rack, most = Math.min( lock, Math.atan( S.base * grip * ( g + cling ) / Math.max( 1, speed * speed ) ) + C.across * C.margin );
		const loose = speed > 3 && f > 0 ? Math.atan2( r, f ) : 0, x = input.x || 0, useful = Math.min( lock, most + ( x * loose > 0 ? Math.abs( loose ) : 0 ) ), want = x * ( useful + ( lock - useful ) * Math.abs( x ) ** C.last );
		this.steer += clamp( want - this.steer, - C.turn * dt, C.turn * dt );
		const sin = Math.sin( this.steer ), cos = Math.cos( this.steer );

		// The electronics
		this.watch( f, r, w, grip, g, gas, dt );
		drive = pedal * Math.min( this.leash, this.reins );

		// Springs: the body falls onto them after a jump
		const ground = car.grounded && ! car.falling;
		if ( ground && this.air ) this.vh = clamp( car.fell || 0, - 5, 0 );
		this.air = ! ground; car.fell = car.vy;
		const k = ( Math.PI * 2 * S.rate ) ** 2, c = 2 * S.damping * Math.sqrt( k ), I = this.inertia, half = S.track / 2;
		this.bumps( car, ground );
		const down = cling + ( S.down && ground ? g * S.down[ 0 ] / S.mass * ( speed * 9 / S.down[ 1 ] ) ** 2 : 0 );   // in m/s², carried by the springs and the tyres
		let slide = 0;

		for ( let n = 0; n < C.steps; n ++ ) {

			let sumF = 0, sumR = 0, turn = 0, lift = 0, nose = 0, lean = 0;
			const mean = this.wheels.reduce( ( s, o ) => s + o.spin, 0 ) / this.wheels.length;
			for ( const o of this.wheels ) {

				// Load: weight plus what the spring is pressed together. A bar ties left and right, more so in front
				const press = o.up - ( this.h - o.a * this.p - o.b * this.l ), rate = - ( this.vh - o.a * this.vp - o.b * this.vl );
				const bar = ( o.front ? S.stiff : 1 - S.stiff ) - 0.5, F = ground ? Math.max( 0, o.share * ( g + down + k * press + c * rate ) + o.b * bar * this.l * k * 0.5 ) : 0;
				o.load = F;
				const vf = f - w * o.b, vr = r + w * o.a, uf = o.front ? vf * cos + vr * sin : vf, ur = o.front ? - vf * sin + vr * cos : vr;
				const base = Math.max( C.slow, Math.abs( uf ) ), sf = ( o.spin - uf ) / base / C.along, sr = - ur / base / C.across, s = Math.hypot( sf, sr );
				const hold = F * grip * o.grip * ( 1 - C.tired * Math.min( 4, F / ( o.share * g ) - 1 ) ), curve = s > 1e-4 ? Math.sin( C.shape * Math.atan( B * s ) ) / s : C.shape * B;
				// The wheel: drive, differentials and brakes against the tyre. Solved ahead, otherwise it would shake
				const pull = S.bite && ! o.front && pedal > 0 && ! foot ? S.bite : 1, K = hold * pull * curve / base / C.along, { mate } = o;
				const own = drive * o.drive - Math.sign( o.spin ) * drag * ( S.split % 1 ? 0.25 : o.drive ) * Math.min( 1, Math.abs( o.spin ) ) + ( mate.spin - o.spin ) * ( o.front ? C.diff[ 0 ] : S.lock ) * 0.5 + ( S.split % 1 ? ( mean - o.spin ) * C.diff[ 1 ] * 0.5 : 0 );
				const heavy = 0.02 + engine * ( S.split % 1 ? 0.25 : o.drive ), all = heavy + sub * K;
				let spin = ( o.spin * heavy + sub * ( own + K * uf ) ) / all;
				const hard = Math.max( foot, o.pinch ), lets = this.abs && S.abs || o.pinch > foot;   // the stability program never locks a wheel
				if ( hard ) { const stop = hard * C.brake * hold * ( lets && o.spin * Math.sign( uf ) < Math.abs( uf ) * ( 1 - C.bias ) - 0.3 ? 0.4 : 1 ) * sub / all; spin = Math.abs( spin ) < stop ? 0 : spin - Math.sign( spin ) * stop; }
				o.spin = spin; o.slip = s; o.race = Math.abs( spin ) > Math.abs( uf ) ? Math.abs( spin - uf ) / base / C.along : 0;
				const Ff = clamp(K * (spin - uf), -hold, hold * pull), Fr = hold * curve * sr;
				const F1 = o.front ? Ff * cos - Fr * sin : Ff, F2 = o.front ? Ff * sin + Fr * cos : Fr;
				sumF += F1; sumR += F2; turn += o.a * F2 - o.b * F1;
				lift += F; nose += o.a * F; lean += o.b * F;
				if ( F > 0 ) slide = Math.max( slide, s * Math.min( 1, F / ( o.share * g ) ) * Math.min( 1, Math.hypot( ur, spin - uf ) / 2 ) );

			}
			// Air, tyres that roll, nitro
			const v = Math.hypot( f, r ), air = 0.6 * S.drag / S.mass * C.real ** 2 * scale * v;
			sumF += - air * f + push - ( ground ? Math.sign( f ) * C.roll * Math.min( 1, Math.abs( f ) ) : 0 ); sumR -= air * r;
			f += ( sumF + w * r ) * sub; r += ( sumR - w * f ) * sub;
			w += turn / I.yaw * sub; yaw += w * sub;
			// Body: heave, pitch, roll. Forces at the ground tip it over
			if ( ground ) {

				this.vh += ( lift - g - down ) * sub;
				this.vp += ( - nose - S.height * ( sumF - push ) ) / I.pitch * sub;
				this.vl += ( - lean - S.height * sumR ) / I.roll * sub;

			} else { this.vh += ( ( 0.1 - this.h ) * 60 - this.vh * 8 ) * sub; this.vp += ( - this.p * 20 - this.vp * 3 ) * sub; this.vl += ( - this.l * 20 - this.vl * 3 ) * sub; }
			this.h += this.vh * sub; this.p += this.vp * sub; this.l += this.vl * sub;
			for ( const [ x, vx, m ] of [ [ 'h', 'vh', 0.16 ], [ 'p', 'vp', 0.16 ], [ 'l', 'vl', 0.2 ] ] ) if ( Math.abs( this[ x ] ) > m ) { this[ x ] = clamp( this[ x ], - m, m ); this[ vx ] *= - 0.2; }

		}

		// f and r have turned with the car, back into the world
		car.yaw -= yaw; car.yawRate = - w;
		const sx = Math.sin( car.yaw ), cz = Math.cos( car.yaw );
		car.vx = f * sx - r * cz; car.vz = f * cz + r * sx;
		this.ax = ( f - f0 ) / dt; this.ay = ( r - r0 ) / dt + w * f;
		this.slide = slide;
		car.throttle = this.wheels.reduce( ( s, o ) => s + o.spin, 0 ) / this.wheels.length;   // in m/s, car.js turns it into its own unit
		car.steer = this.steer / 0.5;   // as view.js shows it

	}

	// Traction control and stability program, as in a real car: they take back the engine and brake single wheels, they never steer.
	// f, r, w: speed ahead and to the right, and turning. tc, esp: at work right now, for the lamp
	watch( f, r, w, grip, g, gas, dt ) {

		const S = this.spec, { tc, esp } = CHASSIS, { loose } = esp, { guard } = this, awake = guard > 0 && ! this.air, free = 1 - guard;
		const pace = Math.hypot( f, r ), [ slow, fast, turn ] = esp.spot;
		this.play = pace < free * fast && ( this.play || pace < slow && Math.abs( this.steer ) > CHASSIS.lock / 2 );
		const alert = this.alert = clamp( this.alert + ( this.play ? - dt : dt ) * turn, 0, 1 );
		for ( const o of this.wheels ) o.pinch = 0;

		const race = Math.max( ...this.wheels.map( ( o ) => o.drive ? o.race : 0 ) ), over = ( race - tc[ 0 ] - free * loose[ 2 ] ) * alert;
		if ( ! S.tc || ! awake || ! gas ) this.leash = 1;
		else this.leash = over > 0 ? Math.max( tc[ 3 ], Math.min( this.leash, 1 / ( 1 + over * tc[ 1 ] ) ) - over * tc[ 1 ] * dt * 4 ) : Math.min( 1, this.leash + tc[2] * (S.launch ? 4 : 1) * dt);
		this.tc = this.leash < 0.9;

		this.reins = 1; this.esp = false;
		if ( ! S.esp || ! awake || this.back || f < esp.from ) return;
		// What the driver asks for with the wheels, as far as the tyres go along
		const most = esp.grip * grip * g / f, want = clamp( f * Math.tan( this.steer ) / S.base, - most, most ), side = Math.sign( Math.abs( w ) > 0.05 ? w : want ) || 1;
		const beta = Math.atan2( r, f ), skid = Math.max( 0, - beta * side - S.esp - free * loose[ 0 ] ) * esp.slide;   // the tail hangs out to the other side
		const much = ( ( w - want ) * side - esp.free - free * loose[ 1 ] / ( 1 + skid ) + skid ) * alert, less = ( ( want - w ) * side - esp.free ) * guard * alert;
		if ( much > 0 ) { for ( const o of this.wheels ) if ( o.front && o.b * side < 0 ) o.pinch = Math.min( 1, much * esp.brake ); }
		else if ( less > 0 && ! skid ) { for ( const o of this.wheels ) if ( ! o.front && o.b * side > 0 ) o.pinch = Math.min( esp.push[ 1 ], less * esp.brake * esp.push[ 0 ] ); }
		else return;
		this.reins = much > 0 ? 1 / ( 1 + much * esp.cut ) : Math.max( esp.push[ 2 ], 1 / ( 1 + less * esp.cut * esp.push[ 0 ] ) ); this.esp = true;

	}

	// How far the ground below every wheel is above the plane the car stands on, for ramps and kerbs
	bumps( car, ground ) {

		const g = car.where, sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
		for ( const o of this.wheels ) {

			if (!ground || car.loop) { o.up = 0; continue; }
			const x = sin * o.a - cos * o.b, z = cos * o.a + sin * o.b, there = car.track.ground( car.x + x, car.z + z, g.index );
			o.up = clamp( there.y - g.y - ( g.slope || 0 ) * ( x * Math.sin( g.yaw ) + z * Math.cos( g.yaw ) ), - 0.3, 0.12 );

		}

	}

}
