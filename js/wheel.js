// Joy-Con (first Switch) in the little plastic steering wheel: steers by tilting. The gamepad API
// does not pass on motion, so it is read via WebHID; only Chrome, Edge and the like can do that.
// To the rest of the game it looks like a gamepad ( pad ) with an extra steering value, wheel.
const NINTENDO = 0x057e, LEFT = 0x2006, RIGHT = 0x2007, FULL = 0x30;   // FULL: report with buttons, stick and motion
const G = 1 / 4096, DEG = 2000 / 32767, SAMPLE = 0.005, ALIVE = 1000;  // full scale 8 g and 2000 degrees/s; three samples per report
const wrap = ( a ) => ( ( a + 180 ) % 360 + 360 ) % 360 - 180;
const clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
const wait = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );

// Gamepad button numbers go by position with the rail on top: [ byte, bit ] in the report
const COMMON = { 5: [ 0x10 ], 6: [ 0x20 ] };   // SR and SL, under the shoulder buttons of the wheel
// swap: throttle and brake the other way round, only for driving
const SIDES = {
	[ LEFT ]: { name: 'joywheel left', at: 4, bits: { ...COMMON, 0: [ 8 ], 1: [ 1 ], 2: [ 2 ], 3: [ 4 ], 4: [ 0x40, 0x80 ] }, start: 1, menu: 0x20, click: 8, stick: 5, turn: - 1, swap: true },
	[ RIGHT ]: { name: 'joywheel right', at: 2, bits: { ...COMMON, 0: [ 8 ], 1: [ 2 ], 2: [ 4 ], 3: [ 1 ], 4: [ 0x40, 0x80 ] }, start: 2, menu: 0x10, click: 4, stick: 8, turn: 1 },
};

export class Wheel {

	// say( text ): message for the player
	constructor( say = () => {} ) {

		Object.assign( this, { say, lock: 45, device: null, angle: null, centre: 0, seen: 0, count: 0, state: null } );
		if ( ! Wheel.possible ) return;
		navigator.hid.addEventListener( 'disconnect', ( { device } ) => { if ( device === this.device ) { this.device = this.state = null; this.say( 'The Joy-Con is gone.' ); } } );
		// Allowed before: no need to ask again
		navigator.hid.addEventListener( 'connect', ( { device } ) => { if ( this.fits( device ) ) this.open( device ); } );
		navigator.hid.getDevices().then( ( all ) => { const d = all.find( ( q ) => this.fits( q ) ); if ( d ) this.open( d ); } ).catch( () => {} );

	}

	static get possible() { return typeof navigator !== 'undefined' && !! navigator.hid; }

	fits( d ) { return d.vendorId === NINTENDO && !! SIDES[ d.productId ]; }

	// Only from a click, the browser then shows its list
	async connect() {

		try {

			const [ device ] = await navigator.hid.requestDevice( { filters: [ LEFT, RIGHT ].map( ( productId ) => ( { vendorId: NINTENDO, productId } ) ) } );
			if ( device ) await this.open( device ); else this.say( 'No Joy-Con chosen. If it is not in the list, pair it via Bluetooth first.' );

		} catch ( e ) { this.say( `That did not work: ${ e.message }` ); }

	}

	async open( device ) {

		if ( this.opening ) return;
		this.opening = true;
		try {

			if ( this.device && this.device !== device ) await this.device.close();
			Object.assign( this, { device, angle: null, state: null, seen: 0, side: SIDES[ device.productId ] } );
			if ( ! device.opened ) await device.open();
			device.oninputreport = ( e ) => this.report( e );
			this.say( 'Waking up the Joy-Con …' );
			// Commands get lost now and then, so repeat until the full reports arrive
			for ( let i = 0; i < 5 && ! this.seen; i ++ ) { await this.send( 0x40, 1 ); await wait( 100 ); await this.send( 0x03, FULL ); await wait( 400 ); }
			if ( this.seen ) { await this.send( 0x30, 1 ); this.say( 'Joy-Con wheel ready. Crooked? Hold it straight and press its stick.' ); }
			else this.say( 'The Joy-Con sends no motion data. Pair it again and retry.' );

		} catch ( e ) { this.say( `That did not work: ${ e.message }` ); }

		this.opening = false;

	}

	// Subcommand with a neutral rumble in front
	send( cmd, ...args ) { return this.device.sendReport( 0x01, new Uint8Array( [ this.count ++ & 15, 0, 1, 0x40, 0x40, 0, 1, 0x40, 0x40, cmd, ...args ] ) ); }

	report( { reportId, data } ) {

		if ( reportId !== FULL || data.byteLength < 48 ) return;
		this.seen = performance.now();
		for ( let i = 0; i < 3; i ++ ) {

			// z points out of the front of the Joy-Con and so is the axle of the wheel
			const v = ( k ) => data.getInt16( 12 + i * 12 + k * 2, true ), x = v( 0 ) * G, y = v( 1 ) * G, z = v( 2 ) * G;
			const tilt = Math.atan2( x, y ) * 180 / Math.PI;
			if ( this.angle === null ) { this.angle = tilt; this.centre = Math.abs( tilt ) < 90 ? 0 : 180; continue; }   // rail on top means straight
			// The gyroscope is quick, gravity corrects its drift. Held flat or shaken, gravity says little.
			const trust = Math.abs( Math.hypot( x, y, z ) - 1 ) < 0.25 ? 0.02 * Math.min( 1, Math.max( 0, ( Math.hypot( x, y ) - 0.2 ) / 0.4 ) ) : 0;
			this.angle = wrap( this.angle + v( 5 ) * DEG * SAMPLE );
			this.angle = wrap( this.angle + wrap( tilt - this.angle ) * trust );

		}

		const { at, bits, start, menu, click, stick, turn } = this.side, own = data.getUint8( at ), shared = data.getUint8( 3 );
		const buttons = Array.from( { length: 17 }, ( _, i ) => { const on = i === 8 ? shared & menu : i === 9 ? shared & start : bits[ i ]?.some( ( b ) => own & b ); return { pressed: !! on, value: on ? 1 : 0 }; } );
		if ( shared & click ) this.centre = this.angle;
		// The stick lies on its side as well. It is for the menus only.
		const [ a, b, c ] = [ 0, 1, 2 ].map( ( i ) => data.getUint8( stick + i ) ), sx = clamp( ( ( a | ( b & 15 ) << 8 ) - 2048 ) / 1200 ), sy = clamp( ( ( b >> 4 | c << 4 ) - 2048 ) / 1200 );
		this.state = { id: this.side.name, index: - 1, connected: true, swap: !! this.side.swap, axes: [ sy * turn, sx * turn ], buttons };

	}

	// Like a gamepad, or null without a Joy-Con
	get pad() {

		if ( ! this.state || performance.now() - this.seen > ALIVE ) return null;
		return { ...this.state, wheel: clamp( wrap( this.angle - this.centre ) * this.side.turn / this.lock ) };

	}

}
