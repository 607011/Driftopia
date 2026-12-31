// Keyboard and gamepad. poll() returns { x, z, nitro }, on.* are one-off actions.
import { usePad } from './pads.js';
import { Wheel } from './wheel.js';
import { Whirl } from './orgone.js';
import { Code } from './shock.js';

const LEFT = [ 'ArrowLeft', 'KeyA' ], RIGHT = [ 'ArrowRight', 'KeyD' ];
const GAS = [ 'ArrowUp', 'KeyW' ], BRAKE = [ 'ArrowDown', 'KeyS' ], NITRO = [ 'Space', 'KeyN' ];
const USED = new Set( [ ...LEFT, ...RIGHT, ...GAS, ...BRAKE, ...NITRO ] );

// Analogue triggers: small dead zone, then linear from 0 to 1
const pedal = ( pad, i ) => Math.min( 1, Math.max( 0, ( ( pad.buttons[ i ]?.value || 0 ) - 0.05 ) / 0.92 ) );

// Driving commands of a gamepad; x and z are null while nothing is pressed
export function padControls( pad ) {

	const b = ( i ) => pad.buttons[ i ]?.value || 0;
	const a = pad.axes[ 0 ] || 0, m = Math.abs( a );
	let x = m > 0.12 ? Math.sign( a ) * Math.min( 1, ( m - 0.12 ) / 0.8 ) ** 1.4 : null;
	if ( pad.wheel !== undefined ) x = Math.abs( pad.wheel ) > 0.02 ? pad.wheel : null;   // Joy-Con wheel, see wheel.js
	let gas = Math.max( pedal( pad, 7 ), b( 0 ) ), brake = Math.max( pedal( pad, 6 ), b( 2 ) );
	if ( pad.swap ) [ gas, brake ] = [ brake, gas ];   // left Joy-Con in the wheel
	// D-pad: a look out of the car for as long as it is held, rad to the left of ahead
	const peek = b( 12 ) ? 0 : b( 13 ) ? Math.PI : b( 14 ) ? Math.PI / 2 : b( 15 ) ? - Math.PI / 2 : null;
	return { x, z: brake ? - brake : gas || null, nitro: !! ( b( 1 ) || ( pad.wheel !== undefined && b( 5 ) ) ), peek };

}

// The keys of the secret code: arrows or WASD, d-pad and buttons by their place
const SIGNS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyD: 'right', KeyB: 'b', KeyA: 'a' };
// What the keys and the buttons of a gamepad do in a replay
const SHOW = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyC: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyH: 'reel', KeyV: 'video', KeyR: 'first', KeyP: 'shot', Space: 'hide', Enter: 'again', Escape: 'leave' };
export const SHOWPAD = { 0: 'hide', 1: 'leave', 2: 'reel', 3: 'video', 4: 'first', 5: 'shot', 8: 'leave', 9: 'again', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const PADS = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 1: 'b', 0: 'a' };

export class Input {

	constructor( on ) {

		this.on = on;
		this.down = new Set();
		this.fresh = new Set();   // keys pressed since the menu opened
		this.pad = null;   // the gamepad, while it and not the keyboard is steering
		this.padName = '';
		this.rev = 0;      // throttle trigger in the menu, 0 to 1
		this.near = 0;     // the same for the brake trigger, a closer look at the car
		this.turn = 0;     // right stick in the menu, turns the car by hand, -1 to 1
		this.show = false; this.fast = false;   // a replay is running (rerun.js), and fast forward is held
		this.sky = false;   // is there a helicopter to look at?
		this.padHeld = {};
		this.code = new Code(); this.whirl = new Whirl(); this.signed = {};
		this.wheel = new Wheel( ( text ) => on.wheel?.( text ) );
		addEventListener( 'keydown', ( e ) => {

			if ( e.ctrlKey || e.metaKey || e.altKey ) return;
			if ( e.target.type === 'range' && e.code.startsWith( 'Arrow' ) && ! ( this.menu && e.target.closest( '#settings' ) ) ) return;   // slider via keyboard; the settings see to theirs
			if ( this.menu ) {

				const go = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyR: 'rain', KeyB: 'badges', KeyO: 'settings', KeyC: 'level', KeyN: 'dice', KeyF: 'fight', KeyL: 'aid', KeyG: 'pedals', Delete: 'delete', KeyH: 'scores', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' }[ e.code ];
				if ( e.repeat && go && ! this.fresh.has( e.code ) ) { e.preventDefault(); return; }   // still held down from driving
				this.fresh.add( e.code );
				if ( go === 'ok' && e.repeat ) { e.preventDefault(); return; }   // still held down from the page before
				if ( ! go || ( go === 'ok' && e.target.tagName === 'BUTTON' ) ) return;   // button selected with Tab
				e.preventDefault();
				on.nav( go );
				return;

			}

			if ( this.show ) {

				const act = SHOW[ e.code ];
				this.down.add( e.code );
				if ( ! act || act === 'hide' && e.target.tagName === 'BUTTON' ) return;
				e.preventDefault();
				if ( ! e.repeat ) on.show( act );
				return;

			}

			if ( USED.has( e.code ) ) e.preventDefault();
			if ( e.repeat ) return;
			this.down.add( e.code );
			if ( SIGNS[ e.code ] ) this.sign( SIGNS[ e.code ] );
			if ( e.code === 'KeyR' ) on.reset();
			else if ( e.code === 'Enter' ) on.restart();
			else if ( e.code === 'Escape' ) on.pause();
			else if ( e.code === 'KeyQ' ) on.power();
			else if ( e.code === 'KeyG' ) on.toggleGhost();
			else if ( e.code === 'KeyP' ) on.shot();
			else if ( e.code === 'KeyE' ) on.toggleShop();
			else if ( USED.has( e.code ) ) on.start();

		} );
		addEventListener( 'keyup', ( e ) => this.down.delete( e.code ) );
		addEventListener( 'blur', () => this.down.clear() );

	}

	// What is held down when a menu opens does not count for it
	enter() { this.menu = true; this.fresh.clear(); this.navHeld = Object.fromEntries( [ 'left', 'right', 'up', 'down', 'ok', 'back', 'help', 'badges', 'settings', 'scores' ].map( ( k ) => [ k, true ] ) ); this.sticky = true; this.side = null; this.stale = true; }

	// Menu control with the gamepad: d-pad or stick, A = continue, B = back, X = controls, LB = badges or rain, RB = settings, Y = highscores
	pollMenu() {

		let pads = [];
		try { pads = navigator.getGamepads(); } catch { /* blocked in frames */ }
		const pad = this.wheel.pad || [ ...pads ].find( ( p ) => p && p.connected );   // the browser may list the Joy-Con as well
		this.padName = pad ? pad.id : '';
		usePad( this.padName );
		this.rev = pad ? pedal( pad, pad.swap ? 6 : 7 ) : 0;
		this.near = pad ? pedal(pad, pad.swap ? 7 : 6) : 0;
		const tilt = pad?.mapping === 'standard' && pad.axes[2] || 0, far = Math.max(0, Math.abs(tilt) - 0.15) / 0.8;   // elsewhere axis 2 may be a trigger
		this.turn = Math.sign(tilt) * Math.min(1, far) ** 1.6;
		if ( ! pad ) return;
		const b = ( i ) => ( pad.buttons[ i ]?.value || 0 ) > 0.5, [ ax = 0, ay = 0 ] = pad.axes;
		const now = { left: b( 14 ) || ax < - 0.6, right: b( 15 ) || ax > 0.6, up: b( 12 ) || ay < - 0.6, down: b( 13 ) || ay > 0.6, ok: b( 0 ) || b( 9 ), back: b( 1 ) || b( 8 ), help: b( 2 ), badges: b( 4 ), settings: b( 5 ), scores: b( 3 ) };
		for ( const [ k, v ] of Object.entries( now ) ) {

			if ( v && ! this.navHeld?.[ k ] ) this.on.nav( k );
			if ( ! this.menu ) break;

		}

		// Whoever holds a direction goes on: sliders quickly, lists at a pace one can follow
		const side = [ 'left', 'right', 'up', 'down' ].find( ( k ) => now[ k ] ) || '', t = performance.now();
		if ( side !== this.side ) Object.assign( this, { side, again: this.stale && side ? Infinity : t + 400, stale: false } );
		else if ( side && this.menu && t > this.again ) { this.again = t + ( side === 'up' || side === 'down' ? 140 : 50 ); this.on.hold?.( side ); }
		this.navHeld = now;
		this.padHeld = { 8: b( 8 ), 9: b( 9 ), 3: b( 3 ), 4: b( 4 ), 5: b( 5 ), 11: b( 11 ) };

	}

	// Buttons in a replay. held: those that were down before, one record per gamepad. Returns whether fast forward is held
	watch( pad, held, act ) {

		const b = ( i ) => ( pad?.buttons[ i ]?.value || 0 ) > 0.5;
		if ( pad ) for ( const i in SHOWPAD ) { const now = b( i ); if ( now && held[ i ] === false ) act( SHOWPAD[ i ] ); held[ i ] = now; }
		return b( 7 );

	}

	// The same for single player. enter: whatever is held now does not count
	watchOne( enter = false ) {

		if ( enter ) this.showHeld = {};
		let pads = [];
		try { pads = navigator.getGamepads(); } catch { /* blocked in frames */ }
		const pad = this.wheel.pad || [ ...pads ].find( ( p ) => p && p.connected );
		usePad( this.padName = pad ? pad.id : '' );
		if ( pad ) { this.padHeld = {}; for ( const i of [ 3, 4, 5, 8, 9, 11 ] ) this.padHeld[ i ] = ( pad.buttons[ i ]?.value || 0 ) > 0; if ( ( pad.buttons[ 1 ]?.value || 0 ) > 0 ) this.sticky = true; }
		this.fast = this.watch( pad, this.showHeld, ( k ) => this.on.show( k ) ) || this.down.has( 'KeyF' );

	}

	// One press while driving that may belong to the secret code (shock.js)
	sign( key ) { if ( this.code.press( key, performance.now() / 1000 ) ) this.on.shock?.(); }

	keys() {

		const held = ( keys ) => keys.some( ( k ) => this.down.has( k ) );
		this.look = this.down.has( 'KeyV' );   // up to the helicopter
		return { x: held( RIGHT ) - held( LEFT ), z: held( BRAKE ) ? - 1 : + held( GAS ), nitro: held( NITRO ) };

	}

	poll() {

		let { x, z, nitro } = this.keys();
		if ( x || z || nitro ) this.padOn = false;
		let pads = [];
		try { pads = navigator.getGamepads(); } catch { /* blocked in frames */ }
		const pad = this.wheel.pad || [ ...pads ].find( ( p ) => p && p.connected );   // the browser may list the Joy-Con as well
		this.padName = pad ? pad.id : '';
		usePad( this.padName );
		this.peek = null;

		if ( pad ) {

			const b = ( i ) => pad.buttons[ i ]?.value || 0, c = padControls( pad );
			if ( ! c.nitro ) this.sticky = false; else if ( this.sticky ) c.nitro = false;   // the button that has just closed a menu
			// While the helicopter is up, LB looks at it and the right stick resets instead
			if ( this.sky && b( 4 ) ) this.look = true;
			this.peek = c.peek;
			if ( c.x !== null ) x = c.x;
			if ( c.z !== null ) { z = c.z; this.on.start(); }
			if ( c.nitro ) { nitro = true; this.on.start(); }
			if ( c.x !== null || c.z !== null || c.nitro ) this.padOn = true;
			for ( const [ i, act ] of [ [ 3, 'power' ], [ 5, pad.wheel === undefined ? 'shot' : '' ], [ 4, this.sky ? '' : 'reset' ], [ 11, this.sky ? 'reset' : 'toggleGhost' ], [ 9, 'start9' ], [ 8, 'pause' ] ] ) {

				if ( act && b( i ) && ! this.padHeld[ i ] ) this.on[ act ]();
				this.padHeld[ i ] = b( i ) > 0;

			}

		}

		for ( const i in PADS ) { const now = !! pad && pad.wheel === undefined && ( pad.buttons[ i ]?.value || 0 ) > 0.5; if ( now && ! this.signed[ i ] ) { this.sign( PADS[ i ] ); if ( this.whirl.press( PADS[ i ], performance.now() / 1000 ) ) this.on.orgone?.(); } this.signed[ i ] = now; }
		this.pad = pad && this.padOn ? pad : null;
		return { x, z, nitro };

	}

}
