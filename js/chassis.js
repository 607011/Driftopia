// Realistic physics, a prototype: a car on four wheels with springs, tyres, gears and weight that moves about.
// So far only for the Hellcandy Ram in the chase. The ball of car.js stays as the body that lies on the ground and
// bumps into walls, but without friction: how the car moves along the ground is worked out here.
//
// Scale: metres and seconds are those of the game, the car is as big as its model. Displayed speed is the real one
// (1 m/s = 9 km/h), so all speeds are a 2.5th of the real ones. Gravity is that of the game, 1.5 times the real one,
// and all other accelerations grow with it, so the car grips, leans and squats as it should, only quicker.
// All forces are per kilogram of the car. Right is positive, also for turning. Without graphics.
export const REAL = {
	ram: {
		// The real one: Ram 1500 TRX. mass, front, axle and gears as published, the rest estimated (torque curve from 702 hp and 881 Nm)
		mass: 2880,          // kg
		front: 0.57,         // share of the weight on the front wheels
		torque: [ [ 600, 420 ], [ 1500, 640 ], [ 2500, 760 ], [ 3500, 830 ], [ 4800, 881 ], [ 5600, 850 ], [ 6200, 790 ], [ 6500, 740 ], [ 6700, 0 ] ],   // rpm, Nm
		gears: [ 4.71, 3.14, 2.1, 1.67, 1.29, 1, 0.84, 0.67 ], reverse: 3.3, axle: 3.55,
		tyre: 0.43,          // rolling radius in m
		loss: 0.9,           // what is left of the torque at the wheels
		inertia: 0.2,        // kg m², engine
		drag: 1.9,           // m², drag coefficient times frontal area
		split: 0.35,         // share of the drive that goes to the front wheels
		// The model: wheels, centre of gravity in m
		base: 2, track: 1.12, height: 0.4,
		grip: 0.9,           // tyre on dry tarmac at its best
		rate: 1.7, damping: 0.35,   // springs: Hz and share of critical damping
		stiff: 0.56,         // share of the front axle in what resists rolling: more means understeer
	},
};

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
	diff: [ 0.6, 4, 1.5 ],   // how firmly the left and right wheels in front, at the back, and both axles are tied together
	change: 3100,    // rpm above 3000 at which it changes up on full throttle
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
		this.inertia = { yaw: a * b, pitch: a * b * 0.9, roll: ( spec.track * 0.38 ) ** 2 };
		this.reset();

	}

	// h: body above its place of rest in m, p: nose down, l: right side down, both in rad. spin: speed of the tread in m/s
	reset() {

		Object.assign( this, { turning: 0, steer: 0, gear: 0, rpm: 650, shift: 0, wait: 0, h: 0, vh: 0, p: 0, vp: 0, l: 0, vl: 0, ax: 0, ay: 0, slide: 0, back: false, air: false } );
		for ( const w of this.wheels ) Object.assign( w, { spin: 0, load: 0, slip: 0, up: 0 } );

	}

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
		const tread = this.wheels.reduce( ( s, o ) => s + o.spin * ( o.front ? S.split : 1 - S.split ) / 2, 0 ), rev = ( i, v = tread ) => Math.abs( v ) * C.real / S.tyre * 30 / Math.PI * ( this.back ? S.reverse : S.gears[ i ] ) * S.axle;
		this.shift = Math.max( 0, this.shift - dt ); this.wait = Math.max( 0, this.wait - dt );
		if ( this.back ) this.gear = 0;
		else if ( ! this.wait ) {

			// It goes by the speed of the car: with spinning wheels it holds the gear, and the limiter keeps them from running away
			const pace = Math.hypot( f, r ), next = rev( this.gear, pace ) > 3000 + C.change * gas && this.gear < S.gears.length - 1 && ! this.air ? 1 : this.gear && rev( this.gear - 1, pace ) < 1900 + 3400 * gas ? - 1 : 0;
			if ( next ) { this.gear += next; this.shift = C.gap[ 0 ]; this.wait = next > 0 ? C.rest : C.gap[ 0 ]; }

		}
		const ratio = ( this.back ? S.reverse : S.gears[ this.gear ] ) * S.axle, turns = rev( this.gear ), stall = 650 + gas * 2250, rpm = Math.max( 650, turns, stall );
		const boost = 1 + 0.9 * gas * Math.max( 0, 1 - turns / stall );   // the converter slips at low speed and multiplies the torque meanwhile
		this.rpm = Math.min( 6700, rpm );
		const limit = this.back ? 5 : top;
		let drive = ( this.shift ? C.gap[ 1 ] : 1 ) * gas * this.pull( rpm ) * boost * clamp( ( limit - Math.abs( f ) ) * 1.5, 0, 1 ) * ratio * S.loss / S.tyre / S.mass * scale;
		if ( this.back ) drive = - drive;
		const drag = gas < 0.05 ? C.coast * Math.min( 1, rpm / 3500 ) : 0;
		const heavy = 0.02 + S.inertia * ( ratio / S.tyre ) ** 2 / S.mass / 4;   // what has to be spun up with every wheel

		// Steering: at speed most of the way of the stick covers what the tyres can use, against a slide that much further,
		// and only the last bit goes on to full lock. The wheels always
		// point to the side the player steers to and straight ahead without steering, never anywhere by themselves
		const speed = Math.hypot( f, r ), grip = S.grip * wet;
		const most = Math.min( C.lock, Math.atan( S.base * grip * g / Math.max( 1, speed * speed ) ) + C.across * C.margin );
		const loose = speed > 3 && f > 0 ? Math.atan2( r, f ) : 0, x = input.x || 0, useful = Math.min( C.lock, most + ( x * loose > 0 ? Math.abs( loose ) : 0 ) ), want = x * ( useful + ( C.lock - useful ) * Math.abs( x ) ** C.last );
		this.steer += clamp( want - this.steer, - C.turn * dt, C.turn * dt );
		const sin = Math.sin( this.steer ), cos = Math.cos( this.steer );

		// Springs: the body falls onto them after a jump
		const ground = car.grounded && ! car.falling;
		if ( ground && this.air ) this.vh = clamp( car.fell || 0, - 5, 0 );
		this.air = ! ground; car.fell = car.vy;
		const k = ( Math.PI * 2 * S.rate ) ** 2, c = 2 * S.damping * Math.sqrt( k ), I = this.inertia, half = S.track / 2;
		this.bumps( car, ground );
		let slide = 0;

		for ( let n = 0; n < C.steps; n ++ ) {

			let sumF = 0, sumR = 0, turn = 0, lift = 0, nose = 0, lean = 0;
			const [ fl, fr, rl, rr ] = this.wheels, mean = ( fl.spin + fr.spin + rl.spin + rr.spin ) / 4;
			for ( const o of this.wheels ) {

				// Load: weight plus what the spring is pressed together. A bar ties left and right, more so in front
				const press = o.up - ( this.h - o.a * this.p - o.b * this.l ), rate = - ( this.vh - o.a * this.vp - o.b * this.vl );
				const bar = ( o.front ? S.stiff : 1 - S.stiff ) - 0.5, F = ground ? Math.max( 0, o.share * ( g + k * press + c * rate ) + o.b * bar * this.l * k * 0.5 ) : 0;
				o.load = F;
				const vf = f - w * o.b, vr = r + w * o.a, uf = o.front ? vf * cos + vr * sin : vf, ur = o.front ? - vf * sin + vr * cos : vr;
				const base = Math.max( C.slow, Math.abs( uf ) ), sf = ( o.spin - uf ) / base / C.along, sr = - ur / base / C.across, s = Math.hypot( sf, sr );
				const hold = F * grip * ( 1 - C.tired * ( F / ( o.share * g ) - 1 ) ), curve = s > 1e-4 ? Math.sin( C.shape * Math.atan( B * s ) ) / s : C.shape * B;
				// The wheel: drive, differentials and brakes against the tyre. Solved ahead, otherwise it would shake
				const K = hold * curve / base / C.along, mate = o.front ? ( o === fl ? fr : fl ) : o === rl ? rr : rl;
				const own = drive * ( o.front ? S.split : 1 - S.split ) / 2 - Math.sign( o.spin ) * drag / 4 * Math.min( 1, Math.abs( o.spin ) ) + ( mate.spin - o.spin ) * C.diff[ o.front ? 0 : 1 ] * 0.5 + ( mean - o.spin ) * C.diff[ 2 ] * 0.5;
				const all = heavy + sub * K;
				let spin = ( o.spin * heavy + sub * ( own + K * uf ) ) / all;
				if ( foot ) { const stop = foot * C.brake * hold * ( o.spin * Math.sign( uf ) < Math.abs( uf ) * ( 1 - C.bias ) - 0.3 ? 0.4 : 1 ) * sub / all; spin = Math.abs( spin ) < stop ? 0 : spin - Math.sign( spin ) * stop; }
				o.spin = spin; o.slip = s;
				const Ff = clamp( K * ( spin - uf ), - hold, hold ), Fr = hold * curve * sr;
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

				this.vh += ( lift - g ) * sub;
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
		car.throttle = this.wheels.reduce( ( s, o ) => s + o.spin, 0 ) / 4;   // in m/s, car.js turns it into its own unit
		car.steer = this.steer / 0.5;   // as view.js shows it

	}

	// How far the ground below every wheel is above the plane the car stands on, for ramps and kerbs
	bumps( car, ground ) {

		const g = car.where, sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
		for ( const o of this.wheels ) {

			if ( ! ground ) { o.up = 0; continue; }
			const x = sin * o.a - cos * o.b, z = cos * o.a + sin * o.b, there = car.track.ground( car.x + x, car.z + z, g.index );
			o.up = clamp( there.y - g.y - ( g.slope || 0 ) * ( x * Math.sin( g.yaw ) + z * Math.cos( g.yaw ) ), - 0.3, 0.12 );

		}

	}

}
