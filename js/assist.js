// Steering assist: pulls the car to the racing line of the computer drivers. The player's own steering only
// shifts it to the side, so even full lock the wrong way does not end in the rail. Gas, brake and nitro stay
// with the player. share says how much of all that is used. It works in races only (allowed), not in a
// chase, the Gymkhana or the tutorial, and in the open desert there is no course to follow. The throttle assist goes with it, but works on its own as well: it takes
// back throttle where the car is too fast for the line, and nitro from ASSIST.nitro on, and never adds any. The
// brake assist only brakes when the car is far too fast for what is coming. Without graphics.
import { FAR } from './track.js';
import { drive } from './driver.js';
import { modeOf } from './lists.js';

export const ASSIST = {
	own: 0.25,     // how much of the player's steering gets through beside the line, 0 to 1
	line: 0.7,     // how closely it follows the racing line, see drive
	slide: 0.3,    // how well it catches the tail; more of it swings, less of it touches the rail
	turn: 4,       // how hard it steers; with lead this only makes it quicker
	look: 0.6,     // how far it looks ahead, in s
	lead: 1,       // damping, see drive: 1 is without overshooting
	courage: 14,   // throttle assist: lateral acceleration it allows in bends, see drive
	lift: 0.4,     // slowing down by lifting it reckons with, as a share of accel * speed
	firm: 0.5,     // how much throttle it takes per m/s too fast
	nitro: 0.75,   // share from which it switches off the nitro as well
	wait: 0.4,     // s without a reason before the nitro may burn again
	dare: 20,      // brake assist: the same, for the bends it has to brake for
	dire: [ 4, 1 ],   // m/s too fast, even with the brakes on from here: it steps in, and lets go again
	bite: 0.3,     // how hard it brakes per m/s
	fork: 0.3,     // steering this far (averaged) towards a side road takes it
	wish: 2.5,     // how fast that average follows, per s
	felt: [ 0.3, 0.15 ],   // how far the player's steering is off (whatever the share) for it to count as stepping in, and what that has to fall below again
	smooth: 8,     // how fast that is averaged, per s
	rest: 0.5,     // s at least between two times
};

const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );

export class Assist {

	// share, gas, brake: steering, throttle and brake assist, 0 (off) to 1. For the rumble: nudged is true for the one step in which the steering assist
	// has begun to step in, snuffed for the one in which nitro that would burn has been switched off. eased and braked are how much throttle is being taken and how hard it brakes, 0 to 1
	constructor( share = 1, gas = 0, brake = 0 ) { Object.assign( this, { share, gas, brake } ); this.reset(); }

	reset() { this.wish = this.x = this.extra = this.wait = this.hush = this.shut = this.eased = this.braked = this.calm = 0; this.route = []; this.busy = this.nudged = this.brakes = this.snuffed = this.out = false; }

	// All aids are for races only, never for a chase, the Gymkhana or the tutorial
	static allowed( track ) { return modeOf( track.def ) === 'race'; }

	// Is there a course to follow right here?
	static leads( car ) { return Assist.allowed( car.track ) && ! car.chassis && ! car.astray && ! car.falling && !car.track.loops.length; }   // nor before loops, the line knows nothing of the lanes

	// Takes what the player does and returns what the car gets
	help( car, input, dt ) {

		if ( ! Assist.allowed( car.track ) || car.chassis ) { this.eased = this.braked = 0; this.nudged = this.snuffed = this.brakes = false; return input; }
		if ( this.share ) input = this.steer( car, input, dt ); else { this.lean( input, dt ); this.nudged = false; }
		const got = this.gas || this.brake ? this.ease( car, input, dt ) : input, z = got.z || 0, fires = got.nitro && car.boost;
		this.braked = Math.max( 0, - z - Math.max( 0, - ( input.z || 0 ) ) );
		this.eased = z < 0 || fires ? 0 : Math.max( 0, ( input.z || 0 ) - z );   // while the nitro burns the throttle is open anyway
		// The tank fills up meanwhile, that is no second time
		this.calm = Math.max( 0, this.calm - dt );
		const was = this.out;
		this.out = !! input.nitro && ! got.nitro && ( was || car.boost || ( car.nitro > 0.1 && car.tuning.nitroTime > 0 ) );
		this.snuffed = this.out && ! was && ! this.calm && ! this.shut && this.gas >= ASSIST.nitro;   // the brakes have a buzz of their own
		if ( this.snuffed ) this.calm = ASSIST.rest;
		return got;

	}

	// Throttle and brake assist
	ease( car, input, dt ) {

		this.hush = Math.max( 0, this.hush - dt );
		this.shut = Math.max( 0, this.shut - dt );
		const { where, speed, tuning: T } = car, z = input.z || 0, way = where.roadYaw ?? where.yaw;
		// Only along the course and on the road. Decks are for jumps and loops, where only speed helps
		if ( z < 0 || ! car.grounded || car.throttle < 0 || ! Assist.leads( car ) || where.deck !== undefined || car.vx * Math.sin( way ) + car.vz * Math.cos( way ) < speed * 0.5 ) return input;
		if ( ! this.share ) this.choose( car );
		const pace = ( brake, courage = ASSIST.courage ) => drive( car, { line: ASSIST.line, courage, brake, nitro: false } ).pace;
		if ( this.brake ) {

			const over = speed - pace( T.brakeForce, ASSIST.dare );
			this.brakes = over > ASSIST.dire[ this.brakes ? 1 : 0 ];
			if ( this.brakes ) { this.shut = ASSIST.wait; return { ...input, z: - Math.min( 1, over * ASSIST.bite ) * this.brake, nitro: false }; }
			if ( this.shut ) input = { ...input, nitro: false };   // no nitro right after that

		}

		if ( ! this.gas || ! ( z || input.nitro ) ) return input;
		// As much as holds this speed, less when too fast, more when too slow
		const v = pace( car.coast ? 2 : Math.min( 14, T.accel * speed * ASSIST.lift ) ), most = clamp( Math.max( 0, v * 9 / T.topSpeed + ( v - speed ) * ASSIST.firm ) );
		if ( most < 1 ) this.hush = ASSIST.wait;
		return { ...input, z: z ? Math.min( z, z + ( most - z ) * this.gas ) : input.z, nitro: input.nitro && ( this.gas < ASSIST.nitro || ! this.hush ) };

	}

	// Which way does the player lean?
	lean( input, dt ) { this.wish += ( ( input.x || 0 ) - this.wish ) * Math.min( 1, dt * ASSIST.wish ); }

	steer( car, input, dt ) {

		const x = input.x || 0, out = this.guide( car, input, dt ), to = x + ( out.x - x ) * this.share;
		this.extra += ( out.x - x - this.extra ) * Math.min( 1, dt * ASSIST.smooth );
		this.wait = Math.max( 0, this.wait - dt );
		const much = Math.abs( this.extra ), was = this.busy;
		this.busy = much > ASSIST.felt[ was ? 1 : 0 ];
		this.nudged = this.busy && ! was && ! this.wait;
		if ( this.nudged ) this.wait = ASSIST.rest;
		return { ...input, x: to };

	}

	// The same with the full share
	guide( car, input, dt ) {

		const x = input.x || 0;
		this.lean( input, dt );
		// Backwards everything is the other way round, there the player steers alone
		if ( car.throttle < - 0.01 || ( input.z < 0 && car.speed < 2 ) ) { this.x = x; return { ...input, x }; }
		if ( ! Assist.leads( car ) ) { this.x = x; return { ...input, x }; }

		this.choose( car );
		const { x: best } = drive( car, { line: ASSIST.line, slide: ASSIST.slide, turn: ASSIST.turn, look: ASSIST.look, lead: ASSIST.lead, nitro: !! input.nitro } );
		this.x = clamp( best + x * ASSIST.own );
		return { ...input, x: this.x };

	}

	// Which way at the next fork? The side the player steers to
	choose( car ) {

		const { track, where: { s } } = car;
		if ( ! track.branches.length || s >= FAR ) return;
		for ( const B of track.branches ) {

			const rest = track.open ? B.a - s : ( ( B.a - s ) % track.length + track.length ) % track.length;
			if ( B.def.secret || rest > 10 + car.speed * 2 ) { if ( rest < track.length - 60 ) this.route[ B.n ] = false; continue; }
			const d = B.mouth[ 0 ] + 8, a = track.at( track.ahead( B.a, d ) ), b = track.at( B.base + d );
			const right = - ( b.x - a.x ) * Math.cos( a.yaw ) + ( b.z - a.z ) * Math.sin( a.yaw );
			this.route[ B.n ] = this.wish * Math.sign( right ) > ASSIST.fork;

		}

		car.route = this.route;

	}

}
