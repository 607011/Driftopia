// Gamepad rumble when wheels run over kerbs or the edge strip. One per player.
import { EDGE } from './track.js';

export const RUMBLE = {
	kerb: [ 0.55, 0.8 ],   // strength of the slow, heavy and of the fast, light motor
	strip: [ 0.12, 0.4 ],  // painted line, gravel edge
	full: 16,              // m/s from which it shakes at full strength
	pulse: 140,            // ms per effect, renewed every
	renew: 90,             // ms, so that it never breaks off in between
};

// What lies d metres inside the edge of the road at the position g: 'kerb', 'strip' or ''.
// The same zones as drawn in world.js. tyre: half the width of a tyre
export function edgeAt( track, g, side, tyre = 0.12 ) {

	const d = g.half - Math.abs( side );
	if ( ! g.road || d < - 1 ) return '';
	if ( track.branches.length ) {

		if ( ! track.edged( g, Math.sign( side ) ) ) return '';   // mouth of a fork
		if ( Math.abs( track.at( g.s ).k ) > EDGE.bend ) return d - tyre < EDGE.kerb ? track.looseAt( g.s ) ? 'strip' : 'kerb' : '';
		return d - tyre < EDGE.line[ 1 ] ? 'strip' : '';   // the line and everything beyond it

	}

	if ( track.def.snow ) return '';   // no painted edge
	const px = g.half * 2 / 80, G = track.garage;   // the road texture is 80 pixels wide
	if ( track.def.nature ) return d - tyre < 7 * px ? 'strip' : '';
	if ( G && g.s > G.paved && g.s < G.s1 ) return d - tyre < 4 * px ? 'strip' : '';
	return d - tyre < 5 * px ? 'kerb' : '';

}

// What the wheels are running over; tx, tz: half the track width and wheelbase. A kerb beats a strip
export function under( car, { tx, tz } ) {

	const g = car.where, turn = car.yaw - ( g.roadYaw ?? g.yaw );
	let hit = '';
	for ( const x of [ - tx, tx ] ) for ( const z of [ - tz, tz ] ) {

		const e = edgeAt( car.track, g, g.side + Math.cos( turn ) * x - Math.sin( turn ) * z );
		if ( e === 'kerb' || ! hit ) hit = e || hit;

	}

	return hit;

}

export class Rumble {

	constructor() { this.heavy = this.light = this.last = 0; }

	// Every physics step: a fast car may cross the strip between two frames
	feel( car, wheels ) {

		if ( ! car.grounded || car.falling || car.speed < 1 ) return;
		const pace = 0.35 + 0.65 * Math.min( 1, car.speed / RUMBLE.full );
		if ( car.dash ) { this.heavy = Math.max( this.heavy, 0.7 * car.dash.left ); this.light = Math.max( this.light, 0.8 * car.dash.left ); }   // sherbet strip
		const hit = under( car, wheels );
		if ( ! hit ) return;
		this.heavy = Math.max( this.heavy, RUMBLE[ hit ][ 0 ] * pace );
		this.light = Math.max( this.light, RUMBLE[ hit ][ 1 ] * pace );

	}

	// Every frame. Without a gamepad, or one that cannot rumble, nothing happens
	send( pad, now = performance.now() ) {

		if ( now - this.last < RUMBLE.renew ) return;
		const { heavy, light } = this, motor = pad?.vibrationActuator;
		this.heavy = this.light = 0;
		if ( ! light || ! motor?.playEffect ) return;
		this.last = now;
		try { motor.playEffect( 'dual-rumble', { startDelay: 0, duration: RUMBLE.pulse, strongMagnitude: heavy, weakMagnitude: light } )?.catch?.( () => {} ); } catch { /* effect unknown */ }

	}

}
