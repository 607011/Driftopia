// Realistic physics: does the car do what the real one does, and does it get through the city?
import { FIGURES } from '../js/figures.js';
import { figuresTest } from './figures.mjs';
import { SHOWROOM } from '../js/showroom.js';
import { Car, STEP } from '../js/car.js';
import { CHASSIS } from '../js/chassis.js';
import { REAL } from '../js/specs.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { drive } from '../js/driver.js';
import { Pilot } from '../js/streets.js';
import { Assist } from '../js/assist.js';
import { Style } from '../js/style.js';
import { TRACKS, buildTrack } from '../js/track.js';
import { Badges } from '../js/badges.js';

// A lap of a race track on four wheels, with the hands and feet of the patrol cars. Every vehicle has its turn on one of the
// tracks (nth of so many), the Ram and the weakest one on all of them
export function wheelsRace( check, id, n, many, ids = Object.keys( VEHICLES ).filter( ( v, i ) => i % many === n || v === 'ram' || v === 'pappe' ) ) {

	const track = buildTrack( TRACKS[ id ] ), slick = track.def.rain === 'on' || track.def.snow, goal = track.open ? track.finishS - 1 : track.length, times = [];
	for ( const v of ids ) {

		const make = () => { const c = new Car( track, setupValues( VEHICLES[ v ].set, 'original' ), VEHICLES[ v ].hull ); c.mount( REAL[ v ] ); c.begin(); return c; };
		const c = make(), hands = { car: c, gas: 0 };
		let last = track.progress( c.where.s ), gone = track.open ? last : 0, t = 0, still = 0, back = 0, falls = 0;
		for ( ; t < 900 && gone < goal; t += STEP ) {

			const d = drive( c, { courage: slick ? 6 : 9, turn: 1, brake: slick ? 8 : 12 } );
			still = c.speed < 0.5 ? still + STEP : 0; back -= STEP;
			if ( still > 1.5 ) { still = 0; back = 1.2; }
			c.step( back > 0 ? { x: Math.sign( c.where.side ) || 1, z: - 1 } : { ...Pilot.prototype.wheel.call( hands, c.yaw - d.x, c.speed - d.pace, d.pace ), nitro: d.nitro && Math.abs( c.slip ) < 0.1 } );
			if ( c.event === 'fall' ) falls ++;
			const s = track.progress( c.where.s ), ds = s - last;
			gone += track.open || Math.abs( ds ) < track.length / 2 ? ds : ds - Math.sign( ds ) * track.length; last = s;

		}
		check( gone >= goal && falls < 2, `${ v } on four wheels does not get round ${ id }: ${ gone.toFixed() } of ${ goal.toFixed() } m, ${ falls } falls` );
		times.push( `${ v } ${ t.toFixed() } s` );

	}
	console.log( `  Realistic physics: ${ times.join( ', ' ) }` );

	// Stands still on the steepest hill, can be driven off again, and there are no driving aids
	const c = new Car( track, setupValues( VEHICLES.pappe.set, 'original' ), VEHICLES.pappe.hull ), top = track.samples.reduce( ( a, b ) => ! b.sec && b.s < track.length - 40 && track.slopeAt( b.s ) > track.slopeAt( a.s ) ? b : a, track.samples[ 0 ] );
	c.mount( REAL.pappe ); c.begin(); c.put( { x: top.x, y: top.y, z: top.z, yaw: top.yaw, s: top.s } );
	for ( let i = 0; i < 240; i ++ ) c.step( { x: 0, z: 0 } );
	const rolled = Math.abs( c.where.s - top.s ), aid = new Assist( 1, 1, 1 ), input = { x: 0.5, z: 1, nitro: false };
	check( aid.help( c, input, STEP ) === input && ! Assist.leads( c ), `${ id }: driving aids step in with realistic physics` );
	for ( let i = 0; i < 360; i ++ ) c.step( { x: 0, z: 1 } );
	check( rolled < 1, `${ id }: a car without a foot on the pedals rolls ${ rolled.toFixed( 1 ) } m` );
	check( Math.abs( c.where.s - top.s ) > 2 || c.touching.block, `${ id }: no getting away on a slope of ${ track.slopeAt( top.s ).toFixed( 2 ) }` );

}

// What there is to do in the Gymkhana can be done on four wheels
export function wheelsOut( check ) {

	const track = buildTrack( TRACKS.gymkhana ), { bays, rings, kickers } = track.stunt, id = 'ram';
	const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) ), clamp = ( v ) => Math.max( - 1, Math.min( 1, v ) );
	const at = ( x, z, yaw, far = 0 ) => { const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ); c.mount( REAL[ id ] ); c.chassis.guard = 0; c.begin(); c.put( { x: x - Math.sin( yaw ) * far, y: 0, z: z - Math.cos( yaw ) * far, yaw, s: c.where.s } ); return c; };

	// Donuts around the rings: first on open tarmac, to know where the middle of a drift held with small corrections
	// ends up, then the same beside each ring. And spinning on the spot with stick and throttle simply held
	const drift = ( x, z, yaw, hold, gas, seen ) => {

		const c = at( x, z, yaw );
		for ( let i = 0; i < 1500; i ++ ) { const beta = wrap( c.yaw - Math.atan2( c.vx, c.vz ) ); c.step( { x: i < 30 ? 0 : i < 60 ? - 1 : clamp( - 2 * ( hold - beta ) ), z: i < 60 ? 1 : gas } ); seen( c, i ); }

	};
	const around = rings.map( () => 0 ), wide = rings.findIndex( ( r ) => r.inner === 5 );   // the crate needs a wider drift than pedals held still give, that one is left to people
	for ( const hold of [ 0.5, 0.7, 0.9 ] ) for ( const gas of [ 0.7, 1 ] ) {

		let x = 0, z = 0, n = 0;
		drift( - 180, - 30, Math.PI, hold, gas, ( c, i ) => { if ( i > 300 ) { x += c.x + 180; z += c.z + 30; n ++; } } );
		x /= - n; z /= - n;   // as if it had set off with a yaw of 0
		// From four sides, because something may be in the way of the run-up
		rings.forEach( ( r, k ) => { if ( k !== wide ) for ( let yaw = 0; yaw < 6 && ! around[ k ]; yaw += Math.PI / 2 ) { let got = 0; const s = Math.sin( yaw ), c = Math.cos( yaw ), style = new Style( ( kind, d ) => { if ( kind === 'donut' && d.rock ) got ++; } ); drift( r.x - x * c - z * s, r.z + x * s - z * c, yaw, hold, gas, ( c ) => style.step( c, 0, STEP ) ); around[ k ] = got; } } );

	}
	check( around.every( ( n, k ) => n || k === wide ), `${ id } on four wheels: donuts around the rings ${ around.join( ', ' ) }` );
	let spins = 0;
	{ const c = at( - 240, - 60, Math.PI / 2, - 60 ), style = new Style( ( kind, d ) => { if ( kind === 'donut' && ! d.rock ) spins ++; } ); for ( let t = 0; t < 12; t += STEP ) { c.step( { x: 1, z: 1 } ); style.step( c, 0, STEP ); } }
	check( spins > 1, `${ id } on four wheels: only ${ spins } donuts on the spot` );

	// Into every bay
	const parked = bays.filter( ( b ) => {

		let got = false;
		const c = at( b.x, b.z, b.yaw, 14 ), style = new Style( ( kind ) => { got ||= kind === 'park'; } ), S = Math.sin( b.yaw ), C = Math.cos( b.yaw );
		for ( let t = 0; t < 14 && ! got; t += STEP ) {

			const left = ( b.x - c.x ) * S + ( b.z - c.z ) * C, v = c.vx * S + c.vz * C, want = Math.abs( left ) < 0.4 ? 0 : clamp( left / 4 ) * 5;
			c.step( { x: 0, z: ! want && Math.abs( v ) < 0.4 ? 0 : clamp( ( want - v ) * 0.5 ) } );
			style.step( c, 0, STEP );

		}
		return got;

	} ).length;
	check( parked === bays.length, `${ id } on four wheels: parks in ${ parked } of ${ bays.length } bays` );

	for ( const k of kickers ) { const c = at( k.x, k.z, k.yaw, 45 ); let air = 0; for ( let t = 0; t < 7; t += STEP ) { c.step( { x: 0, z: 1 } ); air = Math.max( air, c.airTime ); } check( air > 0.35, `${ id } on four wheels does not take off from the ramp, ${ air.toFixed( 2 ) } s` ); }

	// Pizza boxes and football give way
	{

		const o = track.cartons[ 0 ], moved = Math.max( ...[ 0, 1, 2, 3 ].map( ( n ) => { const c = at( o.x, o.z, n * Math.PI / 2, 12 ), was = c.cartons.map( ( b ) => [ ...b.position ] ); for ( let t = 0; t < 2; t += STEP ) c.step( { x: 0, z: 1 } ); return c.cartons.filter( ( b, i ) => Math.hypot( b.position[ 0 ] - was[ i ][ 0 ], b.position[ 2 ] - was[ i ][ 2 ] ) > 1 ).length; } ) );
		const { pitch } = track.stunt, c = at( pitch.x, pitch.z, 0, 8 ), [ x, , z ] = c.soccer.body.position;
		for ( let t = 0; t < 1.5; t += STEP ) c.step( { x: 0, z: 1 } );
		const [ bx, , bz ] = c.soccer.body.position, far = Math.hypot( bx - x, bz - z );
		check( moved > 5 && far > 3, `${ id } on four wheels: ${ moved } boxes knocked over, the ball rolls ${ far.toFixed( 1 ) } m` );

	}

	// Once around, also through the secret
	for ( const route of [ [], [ true ] ] ) {

		const c = at( 0, 0, 0 ); let way = 0, last = 0;
		c.route = route; c.placeAt( track.startS + 10 ); last = track.progress( c.where.s );
		for ( let t = 0; t < 100 && way < track.length; t += STEP ) { c.step( drive( c, { courage: 10 } ) ); const p = track.progress( c.where.s ); let d = p - last; if ( d < - track.length / 2 ) d += track.length; if ( Math.abs( d ) < 50 ) way += d; last = p; }
		check( way >= track.length, `${ id } on four wheels gets no further than ${ way.toFixed() } m` );

	}
	console.log( `  On four wheels, ${ VEHICLES[ id ].name }: donuts around the rings ${ around.join( ', ' ) }, ${ spins } on the spot, parks in ${ parked } bays` );

}

// The badge for spinning round while sliding straight on, as told in HOWTODRIVE.md: a flick, full lock on nitro, and once
// the car stands across, the other way on the brakes until it has nearly come round. The Pepper Pony just holds the lock.
// Neither a donut on nitro nor the simple physics win it, nor does it without nitro
export function wheelsSpin( check ) {

	const track = buildTrack( TRACKS.gymkhana );
	const go = ( id, pace, side, { real = true, hot = true, flick = true, guard = 0 } = {} ) => {

		const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ), b = new Badges( { get: () => null, set() {} } );
		b.ctx = { vehicle: id, custom: real };
		c.begin(); c.put( { x: flick ? -240 : -70, y: 0, z: flick ? -60 : 38, yaw: flick ? Math.PI / 2 : side * Math.PI / 2, s: 0 } );   // where nothing is in the way
		if ( real ) { c.mount( REAL[ id ] ); c.chassis.guard = guard; }
		for ( let t = 0; t < 8 && c.speed * 9 < pace; t += STEP ) { c.step( { x: 0, z: 1, nitro: hot } ); b.spin( c ); }
		c.nitro = 1; let deg = 0, was = c.yaw;
		for ( let t = 0; t < 5; t += STEP ) {

			c.step( flick && t < 0.6 ? { x: - side, z: 1, nitro: hot } : flick && deg > 90 && deg < 240 ? { x: - side, z: - 1, nitro: false } : { x: side, z: 1, nitro: hot } ); b.spin( c );
			deg += Math.atan2( Math.sin( was - c.yaw ), Math.cos( was - c.yaw ) ) * side * 57.3; was = c.yaw;

		}
		return !! b.got.spin360;

	};
	const all = ( id, paces, o ) => paces.flatMap( ( pace ) => [ - 1, 1 ].map( ( side ) => go( id, pace, side, o ) ) );
	const buggy = all( 'buggy', [ 170, 180, 188 ] ), ram = all( 'ram', [ 225, 240, 255 ] ), pony = all( 'pfefferpony', [ 200, 225, 250 ], { flick: false } );
	console.log( `  Spinning straight on, left and right at three speeds: Candy Buggy ${ buggy.map( Number ).join( ' ' ) }, Hellcandy Ram ${ ram.map( Number ).join( ' ' ) }, Pepper Pony ${ pony.map( Number ).join( ' ' ) }` );
	for ( const [ id, L ] of Object.entries( { buggy, ram, pony } ) ) check( L.filter( Boolean ).length > 4, `Spinning straight on with ${ id }: ${ L.join( ', ' ) }` );
	check( ! go( 'pfefferpony', 225, 1, { hot: false, flick: false } ) && ! go( 'buggy', 175, 1, { hot: false } ), 'Spinning straight on: also without nitro' );
	check( ! [ 'buggy', 'pfefferpony', 'ram' ].some( ( id ) => [ 60, 150, 200 ].some( ( pace ) => [ true, false ].some( ( flick ) => go( id, pace, 1, { real: false, flick } ) ) ) ), 'Spinning straight on: also for a donut, or with the simple physics' );

}

// The badge for turning half way round in mid-air: over the river off the throttle and with full lock on the ramp, hands off
// from the lip on. Whoever only steers up there does not turn at all, and with the simple physics it does not count
export function wheelsFlip( check ) {

	const track = buildTrack( TRACKS.butterkeks ), q = track.city.open().jumps.reduce( ( a, b ) => ( b.pace || 0 ) > ( a.pace || 0 ) ? b : a ), sx = Math.sin( q.yaw ), cz = Math.cos( q.yaw );
	// lead: m before the lip where the turn begins. Returns whether it won and how far the car turned before it came down, rad
	const jump = ( back, side, { lead = 13, real = true, guard = 0, late = 0 } = {} ) => {

		const c = new Car( track, setupValues( VEHICLES.buggy.set, 'original' ), VEHICLES.buggy.hull ), b = new Badges( { get: () => null, set() {} } );
		b.ctx = { vehicle: 'buggy', custom: real };
		c.begin(); c.put( { x: q.x - sx * back, y: 0, z: q.z - cz * back, yaw: q.yaw, s: 0 } );
		if ( real ) { c.mount( REAL.buggy ); c.chassis.guard = guard; }
		c.nitro = 1; let up = false, turn = 0;
		for ( let t = 0; t < 9 && ! c.falling; t += STEP ) {

			const to = ( c.x - q.x ) * sx + ( c.z - q.z ) * cz, was = c.yaw;
			if ( to > - 3 && ! c.grounded ) up = true;
			c.step( up ? { x: late, z: 0 } : to > - lead ? { x: side, z: 0 } : { x: 0, z: 1, nitro: true } ); b.flip( c );
			if ( up && c.airTime > 0.1 ) turn += Math.abs( Math.atan2( Math.sin( c.yaw - was ), Math.cos( c.yaw - was ) ) );
			if ( up && c.grounded && c.landed ) up = false, t = Math.max( t, 7.5 );

		}
		return { won: !! b.got.air180, turn };

	};
	const runs = [ 60, 80, 100 ].flatMap( ( back ) => [ - 1, 1 ].map( ( side ) => jump( back, side ).won ) ), tame = [ - 1, 1 ].map( ( side ) => jump( 80, side, { guard: 1 } ).won );
	console.log( `  Half way round in mid-air, left and right after 60, 80 and 100 m: ${ runs.map( Number ).join( ' ' ) }, with stability control ${ tame.map( Number ).join( ' ' ) }` );
	check( runs.filter( Boolean ).length > 4, `Half way round in mid-air: ${ runs.join( ', ' ) }` );
	const idle = jump( 80, 0, { late: 1 } ), usual = jump( 80, 1, { real: false, late: 1 } );
	check( ! idle.won && idle.turn < 0.1, `Steering in mid-air turns the car by ${ idle.turn.toFixed( 2 ) } rad with realistic physics` );
	check( ! usual.won, 'Half way round in mid-air: also with the simple physics' );

	// Landing in the river, or touching something on the way, does not count
	const fly = ( { wet = false, bump = false } = {} ) => {

		const b = new Badges( { get: () => null, set() {} } ); b.ctx = { custom: true };
		for ( let i = 0; i < 240; i ++ ) b.flip( { chassis: {}, yaw: Math.min( i, 100 ) * 0.04, grounded: i < 5 || i > 100, falling: wet && i > 130, touching: { rail: bump && i === 50 } } );
		return !! b.got.air180;

	};
	check( fly() && ! fly( { wet: true } ) && ! fly( { bump: true } ), `Half way round in mid-air: dry ${ fly() }, wet ${ fly( { wet: true } ) }, after a touch ${ fly( { bump: true } ) }` );

}

// Donut School: laps without touching anything, and donuts around the two smaller rocks
export function wheelsSchool( check ) {

	const track = buildTrack( TRACKS.kringelschule ), id = 'ram', laps = [], around = [];
	const make = () => { const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ); c.mount( REAL[ id ] ); c.chassis.guard = 0; c.begin(); return c; };
	const c = make(); let way = 0, from = 0, touched = false;
	c.placeAt( track.startS - 6 );
	for ( let t = 0, last = track.progress( c.where.s ); t < 60 && laps.length < 2; t += STEP ) {

		c.step( drive( c ) );
		const p = track.progress( c.where.s ), d = p - last;
		way += d - track.length * Math.round( d / track.length ); last = p;
		touched ||= c.touching.rail || c.touching.rock;
		if ( way >= ( laps.length + 1 ) * track.length ) { laps.push( t - from ); from = t; }

	}
	check( laps.length === 2 && ! touched, `${ id } on four wheels: ${ laps.length } of 2 laps in Donut School${ touched ? ', not without touching something' : '' }` );

	for ( const [ i, R ] of [ 4, 6.5 ].entries() ) {

		const a = track.arenas[ i ], c = make(), wrap = ( v ) => Math.atan2( Math.sin( v ), Math.cos( v ) ); let n = 0;
		const style = new Style( ( kind, d ) => { if ( kind === 'donut' && d.rock ) n ++; } );
		c.put( { x: a.x - R, y: 0, z: a.z - 6, yaw: 0, s: a.s } );
		for ( let k = 0; k < 900; k ++ ) { c.step( { x: k < 30 ? 0 : k < 60 ? - 1 : Math.max( - 1, Math.min( 1, - 2 * ( 0.7 - wrap( c.yaw - Math.atan2( c.vx, c.vz ) ) ) ) ), z: 1 } ); style.step( c, track.progress( c.where.s ), STEP ); }
		around.push( n );

	}
	check( around.every( Boolean ), `${ id } on four wheels: donuts around the rocks ${ around.join( ', ' ) }` );
	console.log( `  On four wheels in Donut School: laps ${ laps.map( ( t ) => t.toFixed( 1 ) ).join( ', ' ) } s, donuts around the rocks ${ around.join( ', ' ) }` );

}

export function wheels( check ) {

	const city = buildTrack( TRACKS.butterkeks ), field = buildTrack( TRACKS.gymkhana ), id = 'ram';
	const make = ( track ) => { const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ); c.mount( REAL[ id ] ); c.chassis.guard = 0; c.begin(); return c; };
	// On the flat, where nothing stands in the way
	const lane = () => { const c = make( field ); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } ); return c; };
	const run = ( kmh ) => { const c = lane(); for ( let i = 0; i < 900 && c.speed * 9 < kmh; i ++ ) c.step( { x: 0, z: 1 } ); return c; };
	const sane = ( c, what ) => check( [ c.x, c.y, c.z, c.yaw, c.yawRate, c.chassis.h, c.chassis.p, c.chassis.l ].every( Number.isFinite ), `${ id }: ${ what } ends in nonsense` );

	let c = lane(), t = 0;
	while ( c.speed * 9 < 100 && t < 9 ) { c.step( { x: 0, z: 1 } ); t += STEP; }
	const x = c.x; let stop = 0;
	while ( c.speed > 0.3 && stop < 9 ) { c.step( { x: 0, z: - 1 } ); stop += STEP; }
	const way = c.x - x;
	c = run( 120 );
	for ( let i = 0; i < 150; i ++ ) c.step( { x: 1, z: c.speed * 9 < 120 ? 0.6 : 0.2 } );
	const side = c.speed * Math.abs( c.yawRate ) / 14.7, roll = c.chassis.l;
	check( c.yawRate < 0 && roll < - 0.03 && roll > - 0.2, `${ id }: turns or leans the wrong way: ${ c.yawRate.toFixed( 2 ) }, ${ roll.toFixed( 2 ) }` );
	check( t > 1 && t < 1.6 && way > 4 && way < 6 && side > 0.62 && side < 0.82, `${ id }: 0 to 100 in ${ t.toFixed( 2 ) } s, stops within ${ way.toFixed( 1 ) } m, ${ side.toFixed( 2 ) } g in bends` );

	// Flat out the tail comes round, off the throttle the car catches itself
	c = run( 100 );
	let slip = 0;
	for ( let i = 0; i < 150; i ++ ) { c.step( { x: 1, z: 1 } ); slip = Math.max( slip, Math.abs( c.skid ) ); }
	for ( let i = 0; i < 180; i ++ ) c.step( { x: 0, z: 0.2 } );
	check( slip > 0.45 && Math.abs( c.skid ) < 0.1, `${ id }: drifts at ${ ( slip * 57 ).toFixed() } degrees, ${ ( c.skid * 57 ).toFixed() } after letting go` );

	// The wheels never steer by themselves, also not in a drift: always to the side of the stick, straight on without it
	let own = 0, against = 0;
	for ( const kmh of [ 30, 60, 100, 150 ] ) for ( const z of [ 0, 0.5, 1 ] ) for ( const x of [ - 1, 0.5, 1 ] ) {

		// A wall may turn the car, that ends the attempt
		c = run( kmh );
		for ( let i = 0; i < 180 && ! c.touching.rail; i ++ ) { c.step( { x: i < 120 ? x : 0, z: i < 60 ? 1 : z } ); if ( i > 15 && ( i < 120 ? c.steer * x < 0 : i > 140 && Math.abs( c.steer ) > 0.01 ) ) own ++; if ( i > 15 && i < 120 && c.yawRate * x > 0.05 && ! c.touching.rail ) against ++; }

	}
	check( ! own && ! against, `${ id }: steers by itself in ${ own } steps, turns against the stick in ${ against }` );

	// Stick held over is full lock, at any speed and on any throttle
	let least = 9;
	for ( const kmh of [ 40, 90, 160 ] ) for ( const z of [ 0, 0.5, 1 ] ) { c = run( kmh ); for ( let i = 0; i < 60; i ++ ) { c.step( { x: 1, z } ); if ( i > 15 ) least = Math.min( least, c.chassis.steer / CHASSIS.lock ); } }
	check( least > 0.99, `${ id }: only ${ ( least * 100 ).toFixed() } % of full lock` );

	// Standing still it stays where it is, whatever the steering does; backwards it goes as well
	c = lane();
	const from = c.x;
	for ( let i = 0; i < 300; i ++ ) c.step( { x: 1, z: 0 } );
	check( Math.abs( c.x - from ) < 0.02 && Math.abs( c.yaw - Math.PI / 2 ) < 0.02, `${ id }: moves while it stands` );
	for ( let i = 0; i < 180; i ++ ) c.step( { x: 0, z: - 1 } );
	check( c.x < from - 5 && c.throttle < 0, `${ id }: does not reverse` );
	c.spinOut( 1.5, 2, 1 );
	for ( let i = 0; i < 200; i ++ ) c.step( { x: 1, z: 1 } );
	c.hurl( 5, 6, 5, 0.3 );
	for ( let i = 0; i < 200; i ++ ) c.step( { x: - 1, z: 1, nitro: true } );
	sane( c, 'oil and an explosion' );

	// Over every river, with and without nitro
	const short = [];
	for ( const [ i, j ] of city.city.jumps.entries() ) for ( const nitro of [ false, true ] ) {

		c = make( city );
		const sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), run = j.length + 22;
		c.put( { x: j.x - sin * run, y: 0, z: j.z - cos * run, yaw: j.yaw, s: 0 } );
		let there = false, wet = false, flown = false;
		for ( let t = 0; t < 8 && ! there && ! wet; t += STEP ) {

			const s = ( c.x - j.x ) * sin + ( c.z - j.z ) * cos;
			c.step( { x: Math.max( - 1, Math.min( 1, Math.sin( c.yaw - j.yaw ) * 2 ) ), z: 1, nitro } );
			flown ||= s > 1 && ! c.grounded; there = flown && c.grounded && s > 1; wet = c.event === 'fall';

		}
		if ( ! there ) short.push( i );

	}
	check( ! short.length, `${ id } on four wheels does not get over the river at ramp ${ short.join( ', ' ) }` );

	// Wild driving into every wall of the neighbourhood
	c = make( city );
	const springs = new Suspension();
	for ( let i = 0; i < 60 * 60; i ++ ) { c.step( { x: Math.sin( i / 37 ), z: i % 400 < 300 ? 1 : - 1, nitro: i % 900 < 120 } ); springs.step( c, STEP ); }
	sane( c, 'a minute of wild driving' );
	console.log( `  On four wheels, ${ VEHICLES[ id ].name }: 0 to 100 in ${ t.toFixed( 2 ) } s, stops within ${ way.toFixed( 1 ) } m, ${ side.toFixed( 2 ) } g, drifts at ${ ( slip * 57 ).toFixed() } degrees` );

}

// Every vehicle: as quick as the real one, steers where it is told to, gets over the rivers and around Donut School.
// The round ones have the figures of the real cars, for the others js/figures.js only says what was measured
const KNOWN = Object.fromEntries( SHOWROOM.cars.map( ( id ) => [ id, FIGURES[ id ] ] ) );
export function wheelsAll( check, ids = Object.keys( VEHICLES ) ) {

	figuresTest( check, ids );

	// Nobody has better tyres on loose ground than the Banana Baja
	const most = ( list ) => Math.max( ...list ), others = Object.keys( VEHICLES ).filter( ( id ) => id !== 'kaefer' );
	if ( ids.includes( 'kaefer' ) ) check( VEHICLES.kaefer.set.claws > most( others.map( ( id ) => VEHICLES[ id ].set.claws || setupValues( VEHICLES[ id ].set, 'original' ).grip ) ) && REAL.kaefer.claws > most( others.map( ( id ) => REAL[ id ].claws || REAL[ id ].grip ) ), 'the Banana Baja has the best grip on loose ground' );

	const field = buildTrack( TRACKS.gymkhana ), city = buildTrack( TRACKS.butterkeks ), school = buildTrack( TRACKS.kringelschule ), g = 14.7, rows = [];
	for ( const id of ids ) {

		const V = VEHICLES[ id ], make = ( track ) => { const c = new Car( track, setupValues( V.set, 'original' ), V.hull ); c.mount( REAL[ id ] ); c.begin(); return c; };
		const lane = () => { const c = make( field ); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } ); return c; };
		const sane = ( c, what ) => check( [ c.x, c.y, c.z, c.yaw, c.yawRate, c.chassis.h, c.chassis.p, c.chassis.l, c.chassis.rpm ].every( Number.isFinite ), `${ id }: ${ what } ends in nonsense` );
		check( REAL[ id ], `${ id } has no specs` );
		if ( ! REAL[ id ] ) continue;

		// Pace, in the figures of the real car
		let c = lane(), t = 0;
		while ( c.speed * 9 < 100 && t < 14 && c.x < 150 ) { c.step( { x: 0, z: 1 } ); t += STEP; }
		const quick = c.speed * 9 >= 100 ? t * 3.745 : NaN, from = c.x, v = c.speed * 9;
		for ( let i = 0; i < 600 && c.speed > 0.3; i ++ ) c.step( { x: 0, z: - 1 } );
		const stop = ( c.x - from ) * 9.36 * ( 100 / v ) ** 2, known = KNOWN[ id ];
		check( v > 60 && stop > 10 && stop < 75, `${ id } on four wheels: reaches ${ v.toFixed() } km/h, stops within ${ stop.toFixed() } m` );
		if ( known ) check( Math.abs( quick / known[ 0 ] - 1 ) < 0.3 && Math.abs( stop / known[ 1 ] - 1 ) < 0.2, `${ id } on four wheels: 0 to 100 in ${ quick.toFixed( 1 ) } s instead of ${ known[ 0 ] }, stops within ${ stop.toFixed() } m instead of ${ known[ 1 ] }` );

		// Full lock is full lock, never the other way, and off the throttle the car catches itself
		let least = 9, against = 0, slip = 0;
		for ( const z of [ 0.3, 1 ] ) {

			c = lane(); c.put({ x: -240, y: 0, z: -70, yaw: Math.PI / 2, s: 0 });   // further out, the Stinggrape is at 250 km/h by then
			for ( let i = 0; i < 100; i ++ ) c.step( { x: 0, z: 1 } );
			for ( let i = 0; i < 100; i ++ ) { c.step( { x: 1, z } ); slip = Math.max( slip, Math.abs( c.skid ) ); if ( i > 15 ) least = Math.min( least, c.chassis.steer / CHASSIS.lock ); if ( i > 15 && c.yawRate > 0.05 ) against ++; }
			let rest = c.skid;   // up to where something stands in the way
			for ( let i = 0; i < 180; i ++ ) { c.step( { x: 0, z: 0 } ); if ( c.touching.rail || c.touching.block ) { check( i > 40, `${ id } on four wheels: no room to catch itself` ); break; } rest = c.speed < 1 ? 0 : c.skid; }
			check( Math.abs( rest ) < 0.1, `${ id } on four wheels does not catch itself, ${ ( rest * 57 ).toFixed() } degrees` );

		}
		check( least > 0.99 && ! against, `${ id } on four wheels: ${ ( least * 100 ).toFixed() } % of full lock, against the stick in ${ against } steps` );

		// Stands still, reverses, survives oil and an explosion
		c = lane(); const x = c.x;
		for ( let i = 0; i < 200; i ++ ) c.step( { x: 1, z: 0 } );
		check( Math.abs( c.x - x ) < 0.03 && Math.abs( c.yaw - Math.PI / 2 ) < 0.03, `${ id } on four wheels moves while it stands` );
		for ( let i = 0; i < 180; i ++ ) c.step( { x: 0, z: - 1 } );
		check( c.x < x - 3, `${ id } on four wheels does not reverse` );
		c.spinOut( 1.5, 2, 1 ); for ( let i = 0; i < 150; i ++ ) c.step( { x: 1, z: 1 } );
		c.hurl( 5, 6, 5, 0.3 ); for ( let i = 0; i < 200; i ++ ) c.step( { x: - 1, z: 1, nitro: true } );
		sane( c, 'oil and an explosion' );

		// From the gamepad to the keyboard and back at speed, without a jolt
		c = lane(); for ( let i = 0; i < 100; i ++ ) c.step( { x: 0, z: 1 } );
		for ( const spec of [ null, REAL[ id ] ] ) { const v = c.speed; c.mount( spec ); for ( let i = 0; i < 12; i ++ ) c.step( { x: 0, z: 0.7 } ); check( Math.abs( c.speed - v ) < 2 + v * 0.1, `${ id }: ${ v.toFixed( 1 ) } m/s turn into ${ c.speed.toFixed( 1 ) } with ${ spec ? 'four wheels' : 'the simple physics' }` ); }

		// Over the rivers
		const short = [];
		for ( const [ i, j ] of city.city.jumps.entries() ) for ( const nitro of [ false, true ] ) {

			c = make( city );
			const sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), run = j.length + 22;
			c.put( { x: j.x - sin * run, y: 0, z: j.z - cos * run, yaw: j.yaw, s: 0 } );
			let there = false, wet = false, flown = false;
			for ( let t = 0; t < 10 && ! there && ! wet; t += STEP ) {

				const s = ( c.x - j.x ) * sin + ( c.z - j.z ) * cos;
				c.step( { x: Math.max( - 1, Math.min( 1, Math.sin( c.yaw - j.yaw ) * 2 ) ), z: 1, nitro } );
				flown ||= s > 1 && ! c.grounded; there = flown && c.grounded && s > 1; wet = c.event === 'fall';

			}
			if ( ! there ) short.push( i + ( nitro ? 'n' : '' ) );

		}
		check( ! short.length, `${ id } on four wheels does not get over the river at ramp ${ short.join( ', ' ) }` );

		// Wild driving in the city, with everything that hangs on the springs
		c = make( city );
		const springs = new Suspension( V.trailer ); let odd = 0;
		for ( let i = 0; i < 60 * 25; i ++ ) { c.step( { x: Math.sin( i / 37 ), z: i % 400 < 300 ? 1 : - 1, nitro: i % 900 < 120 } ); springs.step( c, STEP ); if ( Math.abs( c.chassis.l ) > 0.35 || Math.abs( c.chassis.p ) > 0.35 ) odd ++; }
		sane( c, 'wild driving' );
		check( odd < 90, `${ id } on four wheels leans over too far in ${ odd } steps` );

		// Once around Donut School, by somebody who knows what a trigger is for: less throttle the more it steers and slides
		c = make( school ); c.placeAt( school.startS - 6 );
		let way = 0, last = school.progress( c.where.s ), lap = 0;
		for ( ; lap < 70 && way < school.length; lap += STEP ) { const i = drive( c, { courage: 10 } ); c.step( { ...i, z: i.z > 0 ? i.z * Math.max( 0.1, 1 - Math.abs( i.x ) * 0.6 - Math.abs( c.skid ) * 3 ) : i.z } ); const p = school.progress( c.where.s ), d = p - last; way += d - school.length * Math.round( d / school.length ); last = p; }
		check( way >= school.length, `${ id } on four wheels gets no further than ${ way.toFixed() } m in Donut School` );
		rows.push( `${ id } ${ quick ? quick.toFixed( 1 ) : '-' } s ${ stop.toFixed() } m ${ ( slip * 57 ).toFixed() }° lap ${ lap.toFixed( 1 ) }` );

	}
	console.log( `  On four wheels, as the real ones: ${ rows.join( ', ' ) }` );

}

// Traction control and stability program: only modern vehicles have them, they keep the car from spinning, and never steer
// Flat out on the brakes with the wheels turned: with anti-lock brakes the car goes where they point, without them it slides straight on
export function brakes( check ) {

	const track = buildTrack( TRACKS.gymkhana );
	const go = ( id, on, z ) => {

		const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ); c.mount( REAL[ id ] ); c.chassis.guard = 0; c.chassis.abs = on;
		c.begin(); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } );
		for ( let i = 0; i < 900 && c.speed * 9 < 80; i ++ ) c.step( { x: 0, z: 1 } );
		const yaw = c.yaw;
		for ( let i = 0; i < 300 && c.speed > 0.3; i ++ ) c.step( { x: 0.5, z: - z } );
		return Math.abs( c.yaw - yaw ) * 57;

	};
	for ( const id of [ 'rhabarber', 'familie', 'minze', 'elfer' ] ) { const a = go( id, true, 1 ), b = go( id, false, 1 ); check( a > 10 && b < a * 0.6, `${ id } turns ${ a.toFixed() }° on the brakes with ABS, ${ b.toFixed() }° without` ); }
	// The old ones never have it, but dosing the brakes does the same
	for ( const id of [ 'pappe', 'kobra', 'buggy' ] ) { const a = go( id, true, 1 ), b = go( id, false, 1 ), c = go( id, true, 0.7 ); check( a === b && c > 10 && a < c * 0.6, `${ id } turns ${ a.toFixed() }° with locked wheels, ${ b.toFixed() }° with ABS off, ${ c.toFixed() }° with 70 % brakes` ); }

}

export function guards( check ) {

	const track = buildTrack( TRACKS.gymkhana ), rows = [];
	const lane = ( id, on ) => { const c = new Car( track, setupValues( VEHICLES[ id ].set, 'original' ), VEHICLES[ id ].hull ); c.mount( REAL[ id ] ); c.chassis.guard = on; c.begin(); c.put( { x: - 240, y: 0, z: - 60, yaw: Math.PI / 2, s: 0 } ); return c; };
	// Flat out in the bend: how far does it slide, how fast is it afterwards, do the wheels go where the stick says
	const bend = ( id, on, x, z = 1 ) => {

		const c = lane( id, on ); let slide = 0, own = 0, busy = 0;
		for ( let i = 0; i < 600 && c.speed * 9 < 100 && c.x < 60; i ++ ) c.step( { x: 0, z: 1 } );
		for ( let i = 0; i < 120; i ++ ) { c.step( { x, z } ); slide = Math.max( slide, c.sideways ); if ( i > 15 && c.chassis.steer * x < 0 ) own ++; if ( c.chassis.esp || c.chassis.tc ) busy ++; }
		return { slide: slide * 57, own, busy, end: `${ c.x } ${ c.z } ${ c.yaw }` };

	};
	for ( const id of [ 'pappe', 'marmelade', 'cabrio', 'van', 'muscle', 'streife', 'formel' ] ) {

		check( ! REAL[ id ].tc && ! REAL[ id ].esp, `${ id } is too old for traction control, or not allowed to have it` );
		const a = bend( id, 1, 1 ), b = bend( id, 0, 1 );
		check( a.end === b.end && ! a.busy, `${ id } has no electronics, but they act` );

	}
	for ( const id in REAL ) if ( REAL[ id ].tc ) for ( const x of [ 0.5, 1 ] ) {

		const a = bend( id, 1, x ), b = bend( id, 0, x );
		check( a.slide < 20 && a.slide < b.slide + 8 && ! a.own, `${ id } with stability control slides by ${ a.slide.toFixed() } degrees, ${ b.slide.toFixed() } without, steers by itself in ${ a.own } steps` );
		check( ! b.busy, `${ id }: the electronics act although they are switched off` );
		if ( b.slide > 25 ) rows.push( `${ id } ${ a.slide.toFixed() } instead of ${ b.slide.toFixed() }` );

	}
	// Turned down in steps: the less of it, the wider the slide, but from the first step on nobody spins
	for ( const id of [ 'rhabarber', 'zehner', 'elfer', 'stromer' ] ) {

		const steps = [ 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1 ].map( ( g ) => bend( id, g, 1 ) ), wide = steps.map( ( q ) => q.slide );
		check( wide.every( ( a, i ) => a < 100 && ( ! i || a < wide[ i - 1 ] + 6 ) ) && wide[ 4 ] > wide[ 9 ] + 8 && ! steps.some( ( q ) => q.own ), `${ id }: stability control does not grade, ${ wide.map( ( a ) => a.toFixed() ) } degrees` );
		console.log( `  Stability control from 10 to 100 %, ${ id }: slides by ${ wide.map( ( a ) => a.toFixed() ).join( ', ' ) } degrees` );

	}
	// Donuts out of a standstill, full lock and full throttle: up to half way as many as without electronics
	for ( const id of [ 'rhabarber', 'zehner', 'elfer', 'ram' ] ) {

		const count = [ 0, 0.1, 0.3, 0.5 ].map( ( g ) => { let n = 0; const c = lane( id, g ), style = new Style( ( kind, d ) => { if ( kind === 'donut' && ! d.rock ) n ++; } ); for ( let t = 0; t < 12; t += STEP ) { c.step( { x: 1, z: 1 } ); style.step( c, 0, STEP ); } return n; } );
		check( count[ 0 ] > 2 && count.every( ( n ) => n >= count[ 0 ] - 1 ), `${ id }: ${ count.join( ', ' ) } donuts with 0, 10, 30 and 50 % of stability control` );

	}
	check( rows.length > 3, `Stability control has nothing to do: ${ rows.join( ', ' ) }` );
	console.log( `  Stability control, degrees of sliding: ${ rows.join( ', ' ) }` );

}

// A crash into the rail has to hurt: head on the car stays where it is instead of being turned back into the road, at an angle it
// loses a lot of speed, a glancing touch costs little. And there is a way out, backwards
export function wheelsCrash(check) {

	const track = buildTrack(TRACKS.zuckerschleife), s = 5, p = track.at(s), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
	const out = [];
	for (const id of ['ram', 'matcha', 'formel', 'gliederzug']) {

		const crash = (deg, kmh) => {

			const c = new Car(track, setupValues(VEHICLES[id].set, 'original'), VEHICLES[id].hull), yaw = p.yaw + deg * Math.PI / 180, side = track.ground(p.x, p.z).half - 3.1, v = kmh / 9;
			c.mount(REAL[id]); c.begin(); c.put({ x: p.x + Math.cos(p.yaw) * side, y: p.y, z: p.z - Math.sin(p.yaw) * side, yaw, s: s + 5 });
			c.vx = Math.sin(yaw) * v; c.vz = Math.cos(yaw) * v; c.shift(0, 0, 0, 0); for (const w of c.chassis.wheels) w.spin = v;
			let t = 0; while (!c.touching.rail && t++ < 120) c.step({ x: 0, z: 0 });
			for (let i = 0; i < 6; i++) c.step({ x: 0, z: 1 });
			const kept = c.speed / v;
			for (let i = 0; i < 114; i++) c.step({ x: 0, z: 1 });
			const turned = wrap(c.yaw - p.yaw) * 180 / Math.PI, { x, z } = c;
			for (let i = 0; i < 150; i++) c.step({ x: 0, z: -1 });
			return { kept, turned, away: Math.hypot(c.x - x, c.z - z) };

		};
		// Front-wheel drive pulls the nose round again by itself after bouncing off at speed
		for (const kmh of [100, 200]) { const { turned, away } = crash(70, kmh); check(turned > 40 || id === 'matcha' && kmh === 200, `${id}: the rail turns the car back into the road after a crash at 70 degrees and ${kmh} km/h, ${turned.toFixed()} left`); check(away > 1.5, `${id}: no way back out of the rail, ${away.toFixed(1)} m`); }
		const hard = crash(45, 200).kept, soft = crash(10, 200).kept;
		check(hard < 0.5, `${id}: a crash at 45 degrees leaves ${(hard * 100).toFixed()} % of the speed`);
		check(soft > 0.75, `${id}: a glancing touch leaves only ${(soft * 100).toFixed()} % of the speed`);
		out.push(`${id} ${(hard * 100).toFixed()}/${(soft * 100).toFixed()} %`);

	}
	console.log(`  Into the rail at 45 and 10 degrees, speed left: ${out.join(', ')}`);

}
