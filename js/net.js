// Races over the net: the line to the server (server/, in Rust) and the cars of the others (Far).
// Every computer drives its own car only and tells the others 30 times a second where it is. They work out
// where it must be by now, so that two cars side by side are side by side on both screens.
// Without graphics or page, the lobby is in online.js.
import { STEP } from './car.js';

/* global SERVER_URL */   // filled in by tools/build.mjs, if the build is told about a server

// Messages to the server: open, join { code }, ping { c }, say { d }. From it: room { code, you, leader, seats },
// peer { seat, here, leader }, no { why }, pong { c, s }, say { from, d }. State of a car goes as bytes, see pack
export const VERSION = 3;   // has to be the same as VERSION in server/src/main.rs. Up with every change to what is said
export const CODE = { letters: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', length: 6 };
export const NET = {
	server: typeof SERVER_URL === 'string' ? SERVER_URL.replace(/^http/, 'ws') + '/ws' : '',   // without one, only a local game can go online
	port: 8787,
	every: 2,        // steps between two reports
	most: 0.35,      // s a car is driven on without news, then it stops
	calm: 9,         // how fast a wrong guess is put right, 1/s
	snap: 9,         // m: further off than that the car jumps
	ping: 2,         // s
	bygones: 0.6,    // s after which a bump the other computer never confirmed is forgotten
	jam: 4000,       // bytes waiting to be sent, from there on reports are left out
};

// Where the server is for a page at this address, '' if there is none
export function serverFor( { protocol, hostname } ) {

	const near = hostname === 'localhost' || hostname.endsWith( '.local' ) || /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test( hostname );
	return NET.server || (protocol === 'http:' && near ? `ws://${hostname}:${NET.port}/ws` : '');

}

// A code from whatever somebody has typed or pasted, also a whole invitation. '' if there is none in it
export function codeIn( text ) {

	const all = text.toUpperCase(), linked = all.match( /#JOIN-([A-Z0-9]+)/ );
	const word = linked ? linked[ 1 ] : all.trim();
	return word.length === CODE.length && [ ...word ].every( ( c ) => CODE.letters.includes( c ) ) ? word : '';

}

export class Line {

	// on( kind, data ): what the server says, 'state' ( seat, numbers ) and 'dead' once. Socket: another one for tests
	constructor( url, on, Socket = WebSocket ) {

		this.on = on; this.clocks = []; this.offset = 0;
		const ws = this.ws = new Socket( url );
		ws.binaryType = 'arraybuffer';
		ws.onopen = () => { this.first?.(); for ( let i = 0; i < 5; i ++ ) this.ping(); this.beat = setInterval( () => this.ping(), NET.ping * 1000 ); };
		ws.onmessage = ( { data } ) => this.hear( data );
		ws.onclose = ws.onerror = () => { clearInterval( this.beat ); if ( ! this.dead ) { this.dead = true; on( 'dead' ); } };

	}

	tell( m ) { if ( this.ws.readyState === 1 ) this.ws.send( JSON.stringify( m ) ); }
	// The first thing to say, as soon as somebody listens
	open() { this.first = () => this.tell( { t: 'open', v: VERSION } ); }
	join( code ) { this.first = () => this.tell( { t: 'join', v: VERSION, code } ); }
	again(code) { this.tell(code ? { t: 'join', v: VERSION, code } : { t: 'open', v: VERSION }); }   // after a wrong code
	say( d ) { this.tell( { t: 'say', d } ); }
	state( data ) { if ( this.ws.readyState === 1 && this.ws.bufferedAmount < NET.jam ) this.ws.send( data ); }
	ping() { this.tell( { t: 'ping', c: performance.now() } ); }
	close() { this.dead = true; clearInterval( this.beat ); this.ws.close(); }

	hear( data ) {

		if ( typeof data !== 'string' ) { const s = unpack( data.slice( 1 ) ); if ( s ) this.on( 'state', { seat: new Uint8Array( data )[ 0 ], ...s } ); return; }
		const m = JSON.parse( data );
		if ( m.t === 'pong' ) this.clock( m ); else this.on( m.t, m );

	}

	// The fastest answer tells most about the clock of the server
	clock( { c, s } ) {

		const now = performance.now();
		this.clocks = [ ...this.clocks, { trip: now - c, offset: s + ( now - c ) / 2 - now } ].slice( - 12 );
		const best = this.clocks.reduce( ( a, b ) => b.trip < a.trip ? b : a );
		this.offset = best.offset; this.trip = best.trip;

	}

	// ms on the clock of the server, which is the same for all
	now() { return performance.now() + this.offset; }

}

// ---------- State of a car ----------
const FIELDS = [ 'round', 't', 'x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'yawRate', 'throttle', 'steer', 'skid', 'spool', 'wade', 'landed', 'splash', 'gas', 'progress', 'high', 'index', 'jumps', 'flags', 'magnet', 'stacked', 'pushx', 'pushz',
	...[0, 1, 2, 3].flatMap((no) => [`gavex${no}`, `gavez${no}`]) ];
const PLAIN = [ 'throttle', 'steer', 'skid', 'spool', 'wade', 'magnet' ];
const FLAGS = [ 'grounded', 'boost', 'braking', 'falling', 'sunk', 'astray', 'dash', 'twirl' ];
const SPUN = 1 << FLAGS.indexOf('twirl');
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

// round: number of the race, so that nothing from the last one gets into this one. t: s since the start.
// push: all shoves the car has got so far, gave: those it has dealt out, per seat. As sums, so that none gets lost
export function pack( r, round, t, racers = [] ) {

	const { car } = r, one = { ...car, round, t, gas: r.pedals?.z, progress: r.progress, high: car.y - car.where.y, index: car.where.index ?? - 1, jumps: r.jumps, landed: r.hard, splash: r.wet };
	one.flags = FLAGS.reduce( ( n, f, i ) => n | ( car[ f ] ? 1 << i : 0 ), 0 );
	one.stacked = car.stack?.length;
	if (car.twirl) one.yawRate = wrap(car.yaw - car.prev.yaw) / STEP;   // spun by oil or a missile, not by steering
	one.pushx = r.push?.x; one.pushz = r.push?.z;
	for (const { net, no } of racers) if (net) { one[`gavex${no}`] = net.gave.x; one[`gavez${no}`] = net.gave.z; }
	r.hard = r.wet = 0;
	return Float32Array.from( FIELDS, ( f ) => one[ f ] || 0 ).buffer;

}

// null for anything that is not a car
export function unpack( data ) {

	if ( data.byteLength !== FIELDS.length * 4 ) return null;
	const a = new Float32Array( data ), s = {};
	for ( let i = 0; i < a.length; i ++ ) { if ( ! Number.isFinite( a[ i ] ) || Math.abs( a[ i ] ) > 1e6 ) return null; s[ FIELDS[ i ] ] = a[ i ]; }
	return s;

}

// Somebody else's car: takes the place of the physics in car, a Car that is never stepped.
// Bumping: both computers see nearly the same contact at the same time, so each shoves its own car at once and lets the
// other one give way on screen (pend) until its computer confirms it. If only one of them has seen it, the other one
// makes up for it (owed). me: seat of the player at this computer
export class Far {

	constructor( car, me = 0 ) { Object.assign( this, { car, me, gave: { x: 0, z: 0 }, told: { x: 0, z: 0 }, debt: { x: 0, z: 0 }, pend: { x: 0, z: 0, dx: 0, dz: 0 }, last: null, fresh: false, off: { x: 0, y: 0, z: 0, yaw: 0 }, landed: 0, splash: 0 } ); }

	hear( s ) {

		if ( this.last && s.t <= this.last.t ) return;
		if ( this.last?.jumps !== s.jumps ) this.moved = true;
		const { pend, told, last, me } = this, since = (f) => s[f] - (last?.[f] || 0), all = pend.x ** 2 + pend.z ** 2;
		told.x += since(`gavex${me}`); told.z += since(`gavez${me}`);
		if (all) { const rest = 1 - Math.min(1, Math.max(0, (since('pushx') * pend.x + since('pushz') * pend.z) / all)); for (const f in pend) pend[f] *= rest; }
		Object.assign( this, { last: s, fresh: true, landed: Math.max( this.landed, s.landed ), splash: Math.max( this.splash, s.splash ) } );

	}

	// A shove dealt out here, like car.nudge
	nudge(...shove) {

		const { car, gave, pend } = this, [dx, dz, dvx, dvz] = car.hemmed(...shove);
		gave.x += shove[2]; gave.z += shove[3];
		pend.x += dvx; pend.z += dvz; pend.dx += dx; pend.dz += dz;
		car.x += dx; car.z += dz; car.vx += dvx; car.vz += dvz;

	}

	// The own car got this shove from this one
	felt(x, z) { this.debt.x -= x; this.debt.z -= z; }

	// The shove [ x, z ] the other computer has seen and this one has not, or null. Once per step
	owed() {

		const { told, debt } = this, size = Math.hypot(told.x, told.z), k = Math.exp(-STEP / NET.bygones);
		debt.x = debt.x * k + told.x; debt.z = debt.z * k + told.z;
		const x = told.x / size, z = told.z / size, open = debt.x * x + debt.z * z;
		told.x = told.z = 0;
		if (size < 0.3 || size > 40 || !(open > size / 2)) return null;
		debt.x = debt.z = 0;
		return [x * open, z * open];

	}

	// Is there any news? Nobody is to run into a car that only stands there because its line is slow
	near(t) { return !!this.last && t - this.last.t < NET.most; }

	// Where it is at this time, going on as it did: round the bend it is in, up and down with the road or in free fall
	guess( t ) {

		const s = this.last, d = Math.max( - 0.2, Math.min( NET.most, t - s.t ) ), up = !! ( s.flags & 1 ), a = s.flags & SPUN ? 0 : s.yawRate * d / 2, c = Math.cos( a ), n = Math.sin( a );
		return {
			x: s.x + ( s.vx * c + s.vz * n ) * d, z: s.z + ( s.vz * c - s.vx * n ) * d, yaw: s.yaw + s.yawRate * d,
			y: up ? s.y : s.y + s.vy * d - 9.81 * this.car.tuning.gravity * d * Math.abs( d ) / 2, d,
		};

	}

	// One step of the physics, t: s since the start at its end. Returns how far the car has come, null before the first news
	step( t ) {

		const { car, last: s, off, pend } = this;
		car.event = ''; car.prev = { x: car.x, y: car.y, z: car.z, yaw: car.yaw };
		if ( ! s ) return null;
		const at = this.guess( t );
		if (this.moved) pend.x = pend.z = pend.dx = pend.dz = 0;
		const fade = Math.exp(-STEP / NET.bygones);
		pend.dx = (pend.dx + pend.x * STEP) * fade; pend.dz = (pend.dz + pend.z * STEP) * fade; pend.x *= fade; pend.z *= fade;
		at.x += pend.dx; at.z += pend.dz;
		if ( this.fresh ) {

			this.fresh = false;
			for ( const f of PLAIN ) car[ f ] = s[ f ];
			FLAGS.forEach( ( f, i ) => { car[ f ] = !! ( s.flags & 1 << i ); } );
			// The new guess is another one: from where the car is seen it glides over
			off.x = car.x + car.vx * STEP - at.x; off.z = car.z + car.vz * STEP - at.z; off.yaw = wrap( car.yaw + car.yawRate * STEP - at.yaw );
			if ( this.moved || Math.hypot( off.x, off.z ) > NET.snap ) { off.x = off.z = off.yaw = 0; this.moved = true; car.where = { ...car.where, index: s.index }; car.y = s.y; }
			car.yawRate = s.yawRate;

		}

		const k = Math.exp( - NET.calm * STEP );
		off.x *= k; off.z *= k; off.yaw *= k;
		car.x = at.x + off.x; car.z = at.z + off.z; car.yaw = at.yaw + off.yaw;
		const turned = s.flags & SPUN ? 0 : s.yawRate * at.d, c = Math.cos( turned ), n = Math.sin( turned ), rolls = at.d < NET.most;
		car.vx = rolls ? s.vx * c + s.vz * n : 0; car.vz = rolls ? s.vz * c - s.vx * n : 0; car.vy = s.vy;
		if (rolls) { car.vx += pend.x; car.vz += pend.z; }
		car.speed = Math.hypot( car.vx, car.vz );
		car.where = car.land( car.x, car.z );
		const y = car.grounded ? car.where.y + s.high : at.y;
		car.y = this.moved ? y : y + ( car.y + ( car.grounded ? 0 : car.vy * STEP ) - y ) * k * ( car.grounded ? 0.5 : 1 );
		car.landed = this.landed; car.splash = this.splash; this.landed = this.splash = 0;
		if ( this.moved ) { this.moved = false; car.event = 'respawn'; car.prev = { x: car.x, y: car.y, z: car.z, yaw: car.yaw }; }
		return s.progress + ( car.falling ? 0 : car.speed * at.d );

	}

}
