// Keyboard and gamepad. poll() returns { x, z, nitro }, on.* are one-off actions.
import { usePad } from './pads.js';
import { Wheel } from './wheel.js';

const LEFT = [ 'ArrowLeft', 'KeyA' ], RIGHT = [ 'ArrowRight', 'KeyD' ];
const GAS = [ 'ArrowUp', 'KeyW' ], BRAKE = [ 'ArrowDown', 'KeyS' ], NITRO = [ 'Space', 'KeyN' ];
const USED = new Set( [ ...LEFT, ...RIGHT, ...GAS, ...BRAKE, ...NITRO ] );

// Driving commands of a gamepad; x and z are null while nothing is pressed
export function padControls( pad ) {

	const b = ( i ) => pad.buttons[ i ]?.value || 0;
	const a = pad.axes[ 0 ] || 0, m = Math.abs( a );
	let x = m > 0.12 ? Math.sign( a ) * Math.min( 1, ( m - 0.12 ) / 0.8 ) ** 1.4 : null;
	if ( pad.wheel !== undefined ) x = Math.abs( pad.wheel ) > 0.02 ? pad.wheel : null;   // Joy-Con wheel, see wheel.js
	if ( b( 14 ) ) x = - 1;
	if ( b( 15 ) ) x = 1;
	// Analogue triggers: small dead zone, then linear from 0 to 1
	const pedal = ( i ) => Math.min( 1, Math.max( 0, ( b( i ) - 0.05 ) / 0.92 ) );
	let gas = Math.max( pedal( 7 ), b( 0 ) ), brake = Math.max( pedal( 6 ), b( 2 ) );
	if ( pad.swap ) [ gas, brake ] = [ brake, gas ];   // left Joy-Con in the wheel
	return { x, z: brake ? - brake : gas || null, nitro: !! ( b( 1 ) || b( 5 ) ) };

}

export class Input {

	constructor( on ) {

		this.on = on;
		this.down = new Set();
		this.fresh = new Set();   // keys pressed since the menu opened
		this.pad = null;   // the gamepad, while it and not the keyboard is steering
		this.padName = '';
		this.padHeld = {};
		this.wheel = new Wheel( ( text ) => on.wheel?.( text ) );
		addEventListener( 'keydown', ( e ) => {

			if ( e.ctrlKey || e.metaKey || e.altKey ) return;
			if ( e.target.type === 'range' && e.code.startsWith( 'Arrow' ) && ! ( this.menu && e.target.closest( '#settings' ) ) ) return;   // slider via keyboard; the settings see to theirs
			if ( this.menu ) {

				const go = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyN: 'night', KeyR: 'rain', KeyB: 'badges', KeyO: 'settings', KeyC: 'level', KeyF: 'fight', KeyH: 'scores', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' }[ e.code ];
				if ( e.repeat && go && ! this.fresh.has( e.code ) ) { e.preventDefault(); return; }   // still held down from driving
				this.fresh.add( e.code );
				if ( go === 'ok' && e.repeat ) { e.preventDefault(); return; }   // still held down from the page before
				if ( ! go || ( go === 'ok' && e.target.tagName === 'BUTTON' ) ) return;   // button selected with Tab
				e.preventDefault();
				on.nav( go );
				return;

			}

			if ( USED.has( e.code ) ) e.preventDefault();
			if ( e.repeat ) return;
			this.down.add( e.code );
			if ( e.code === 'KeyR' ) on.reset();
			else if ( e.code === 'Enter' ) on.restart();
			else if ( e.code === 'Escape' ) on.pause();
			else if ( e.code === 'KeyQ' ) on.power();
			else if ( e.code === 'KeyG' ) on.toggleGhost();
			else if ( e.code === 'KeyE' ) on.toggleShop();
			else if ( USED.has( e.code ) ) on.start();

		} );
		addEventListener( 'keyup', ( e ) => this.down.delete( e.code ) );
		addEventListener( 'blur', () => this.down.clear() );

	}

	// What is held down when a menu opens does not count for it
	enter() { this.menu = true; this.fresh.clear(); this.navHeld = Object.fromEntries( [ 'left', 'right', 'up', 'down', 'ok', 'back', 'help', 'badges', 'settings', 'scores' ].map( ( k ) => [ k, true ] ) ); this.sticky = true; }

	// Menu control with the gamepad: d-pad or stick, A = continue, B = back, X = controls or day/night, LB = badges or rain, RB = settings, Y = highscores
	pollMenu() {

		let pads = [];
		try { pads = navigator.getGamepads(); } catch { /* blocked in frames */ }
		const pad = this.wheel.pad || [ ...pads ].find( ( p ) => p && p.connected );   // the browser may list the Joy-Con as well
		this.padName = pad ? pad.id : '';
		usePad( this.padName );
		if ( ! pad ) return;
		const b = ( i ) => ( pad.buttons[ i ]?.value || 0 ) > 0.5, [ ax = 0, ay = 0 ] = pad.axes;
		const now = { left: b( 14 ) || ax < - 0.6, right: b( 15 ) || ax > 0.6, up: b( 12 ) || ay < - 0.6, down: b( 13 ) || ay > 0.6, ok: b( 0 ) || b( 9 ), back: b( 1 ) || b( 8 ), help: b( 2 ), badges: b( 4 ), settings: b( 5 ), scores: b( 3 ) };
		for ( const [ k, v ] of Object.entries( now ) ) {

			if ( v && ! this.navHeld?.[ k ] ) this.on.nav( k );
			if ( ! this.menu ) break;

		}

		this.navHeld = now;
		this.padHeld = { 8: b( 8 ), 9: b( 9 ), 3: b( 3 ), 4: b( 4 ), 12: b( 12 ) };

	}

	keys() {

		const held = ( keys ) => keys.some( ( k ) => this.down.has( k ) );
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

		if ( pad ) {

			const b = ( i ) => pad.buttons[ i ]?.value || 0, c = padControls( pad );
			if ( ! c.nitro ) this.sticky = false; else if ( this.sticky ) c.nitro = false;   // the button that has just closed a menu
			if ( c.x !== null ) x = c.x;
			if ( c.z !== null ) { z = c.z; this.on.start(); }
			if ( c.nitro ) { nitro = true; this.on.start(); }
			if ( c.x !== null || c.z !== null || c.nitro ) this.padOn = true;
			for ( const [ i, act ] of [ [ 3, 'power' ], [ 4, 'reset' ], [ 9, 'start9' ], [ 8, 'pause' ], [ 12, 'toggleGhost' ] ] ) {

				if ( b( i ) && ! this.padHeld[ i ] ) this.on[ act ]();
				this.padHeld[ i ] = b( i ) > 0;

			}

		}

		this.pad = pad && this.padOn ? pad : null;
		return { x, z, nitro };

	}

}
