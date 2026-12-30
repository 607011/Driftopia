// Pace notes: what a co-driver reads out in a rally, worked out from the course itself, so they are right on every track.
// Bends with a side and a number from 1 (hardly faster than walking) to 6 (nearly flat out), jumps, crests, narrow
// places, chicanes, forks. Notes.read says what comes next, how that looks or sounds is up to whoever asks: so far the talking
// screen of the Candy Buggy (cockpit.js). Without graphics.
import { FAR } from './track.js';

export const NOTES = {
	step: 2,          // m between two looks at the road
	bend: 1 / 130,    // 1/m, anything straighter is a straight
	least: 0.2,       // rad, a bend that turns less is none
	join: 9,          // m, bends to the same side closer together are one
	grades: [ 15, 24, 36, 54, 84, 170 ],   // m, radius of the best line up to which a bend is a 1, 2, 3 … 6, straighter ones are not worth a word
	hairpin: [ 2.2, 17 ],   // rad at least and m of radius at most
	long: 55,         // m
	tight: 1.45,      // times narrower at the end than at the beginning
	bumps: 26,        // m, humps closer together are one row
	hump: 0.7,        // m, lower ones are not worth a word
	row: 40,          // m, blocks closer together are one chicane
	narrow: 0.72,     // share of the usual width
	weave: 15,        // m/s, what a car takes between the blocks of a chicane
	lead: 3.2,        // s ahead
	near: 32,         // m ahead at least
	hold: [ 0.5, 14 ],   // a note stays until so much of it is behind the car: share, m at most
	then: [ 1.1, 14 ],   // the one after it is read along if it follows within so many s, m at least
	pace: 95,         // m/s², what a car takes in a bend at the very most
	brake: 60,        // m/s², twice what it brakes with
	lost: 0.8,        // s the wrong way round, a spin does not count
	whirl: [ 0.6, 0.7 ],   // rad/s from which the car goes round in circles, s it may falter
};

// Whoever drives donuts is not lost but doing fine (the user's wish): by how many are done, the last ones in turn
export const CHEERS = [
	[ 'ROUND WE/GO!' ], [ 'ONE!/ONE MORE,/SUGAR!' ], [ 'TWO!/STILL/HUNGRY!' ], [ 'THREE!/A BAKER!/MORE!' ], [ 'FOUR!/DO NOT/STOP!' ], [ 'FIVE!/HALF A/BOX!' ],
	[ 'MORE/DONUTS!/MORE!', 'KEEP/THEM/COMING!', 'EXTRA/GLAZING,/PLEASE!', 'I AM NOT/DIZZY./GO ON!', 'THE BOX/HAS ROOM/LEFT!' ],
];

// All notes of one road from 0 to length, m: { kind, s, end, side (1 right, -1 left), grade, extra, line }
function read( track, base, length, wrap ) {

	const N = NOTES, bends = [], out = [], n = Math.floor( length / N.step );
	let now = null;
	for ( let i = 0; i <= n; i ++ ) {

		const u = i * N.step, k = track.turnAt( base + Math.min( u, length - 0.01 ) ), side = - Math.sign( k );
		if ( Math.abs( k ) < N.bend ) { now = null; continue; }
		if ( ! now || now.side !== side ) {

			const last = bends.at( - 1 );
			if ( last && last.side === side && u - last.end < N.join ) now = last; else bends.push( now = { side, s: u, end: u, turns: [] } );

		}
		now.turns.push( Math.abs( k ) ); now.end = u + N.step;

	}
	// Over the start line it goes on
	const [ a, z ] = [ bends[ 0 ], bends.at( - 1 ) ];
	if ( wrap && a !== z && a?.side === z.side && a.s + length - z.end < N.join ) { bends.shift(); z.turns.push( ...a.turns ); z.end = a.end + length; }

	for ( const { side, s, end, turns } of bends ) {

		const angle = turns.reduce( ( q, k ) => q + k * N.step, 0 ), most = ( list ) => 1 / Math.max( ...list ), r = most( turns ), half = Math.min( Math.PI, angle ) / 2;
		if ( angle < N.least ) continue;
		// Short bends can be cut from edge to edge, that makes them faster than their radius
		const line = r + track.halfAt( base + ( s + Math.min( end, length ) ) / 2 % length ) * Math.cos( half ) / Math.max( 0.02, 1 - Math.cos( half ) ), grade = N.grades.findIndex( ( g ) => line < g ) + 1;
		if ( ! grade ) continue;
		const third = Math.max( 1, turns.length / 3 | 0 ), [ first, last ] = [ most( turns.slice( 0, third ) ), most( turns.slice( - third ) ) ];
		const extra = angle > N.hairpin[ 0 ] && r < N.hairpin[ 1 ] ? 'HAIRPIN' : turns.length > 8 && first > last * N.tight ? 'TIGHTENS' : end - s > N.long ? 'LONG' : '';
		out.push( { kind: 'bend', s, end, side, grade, extra, line } );

	}

	const mine = track.features.filter( ( f ) => f.s0 >= base && f.s0 < base + length ).map( ( f ) => ( { type: f.type, height: f.height, s: f.s0 - base, end: f.s1 - base } ) ).sort( ( a, b ) => a.s - b.s );
	const humps = [];
	for ( const f of mine ) {

		if ( f.type === 'ramp' ) out.push( { kind: 'jump', s: f.s, end: f.end } );
		else if ( f.type === 'dip' ) out.push( { kind: 'dip', s: f.s, end: f.end } );
		else if ( f.type === 'hill' && f.height >= N.hump ) { const last = humps.at( - 1 ); if ( last && f.s - last.end < N.bumps ) { last.end = f.end; last.n ++; } else humps.push( { s: f.s, end: f.end, n: 1 } ); }

	}
	for ( const { s, end, n } of humps ) out.push( { kind: n > 1 ? 'bumps' : 'crest', s, end } );

	const wide = []; for ( let u = 0; u < length; u += N.step ) wide.push( track.halfAt( base + u ) );
	const usual = [ ...wide ].sort( ( p, q ) => p - q )[ wide.length >> 1 ];
	for ( let i = 1, from = - 1; i < wide.length; i ++ ) { const slim = wide[ i ] < usual * N.narrow; if ( slim && from < 0 ) from = i; if ( from >= 0 && ( ! slim || i === wide.length - 1 ) ) { out.push( { kind: 'narrow', s: from * N.step, end: i * N.step } ); from = - 1; } }

	// Chicanes: the side is the one to pass the first block on
	const blocks = track.blocks.filter( ( b ) => b.s >= base && b.s < base + length ).sort( ( a, b ) => a.s - b.s );
	let row = null;
	for ( const b of blocks ) {

		if ( row && b.s - base - row.end < N.row ) { row.end = b.s - base; continue; }
		const p = track.at( b.s ), right = ( b.x - p.x ) * - Math.cos( p.yaw ) + ( b.z - p.z ) * Math.sin( p.yaw );
		out.push( row = { kind: 'chicane', s: b.s - base, end: b.s - base, side: right > 0 ? - 1 : 1 } );

	}
	return out.filter( ( q ) => q.kind !== 'narrow' || ! out.some( ( c ) => c.kind === 'chicane' && c.s < q.end && c.end > q.s ) );

}

export class Notes {

	constructor( track ) {

		this.track = track; this.reset();
		// No course, no notes: cities, and where everything goes round in circles
		this.roads = [];
		if ( track.city || track.stunt ) return;
		const last = track.open ? track.finishS : track.length, main = read( track, 0, track.length, ! track.open ).filter( ( n ) => n.s < last );
		if ( track.open ) main.push( { kind: 'finish', s: last, end: last + 5 } );
		for ( const b of track.branches || [] ) if ( ! b.def.secret ) main.push( { kind: 'split', s: b.a, end: b.a + 10 } );
		this.roads = [ main, ...( track.branches || [] ).map( ( b ) => b.def.secret ? [] : read( track, b.base, b.len, false ) ) ];
		for ( const r of this.roads ) r.sort( ( a, b ) => a.s - b.s );

	}

	reset() { Object.assign( this, { back: 0, yaw: null, spin: 0, still: 0, round: false } ); }

	// Donuts finished in one go, - 1 while the car is not going round in circles. facing: 1 along the road, - 1 against it.
	// Bends and spirals never point it back along the road
	circles( car, dt, facing ) {

		const [ rate, falter ] = NOTES.whirl, d = this.yaw === null ? 0 : Math.atan2( Math.sin( car.yaw - this.yaw ), Math.cos( car.yaw - this.yaw ) );
		this.yaw = car.yaw;
		if ( car.speed > 1 && Math.abs( d ) > rate * dt && d * this.spin >= 0 ) { this.spin += d; this.still = 0; if ( facing < - 0.4 ) this.round = true; }
		else if ( ( this.still += dt ) > falter ) { this.spin = 0; this.round = false; }
		return this.round && Math.abs( this.spin ) > 2 ? Math.floor( Math.abs( this.spin ) / 2 / Math.PI ) : - 1;

	}

	// What to tell the driver of this car: null if there is nothing to say, otherwise { now, gap (m, below 0 in the middle of it), then, brake }, { lost: true }, or { say: up to three lines }
	read( car, dt = 0 ) {

		const N = NOTES, { track, roads } = this, { where } = car;
		if ( ! roads.length || car.astray || car.falling || ! where ) return null;
		const facing = Math.cos( car.yaw - ( where.roadYaw ?? where.yaw ) );
		const donuts = this.circles( car, dt, facing );
		if ( donuts >= 0 ) { this.back = 0; const all = CHEERS[ Math.min( donuts, CHEERS.length - 1 ) ]; return { say: all[ donuts % all.length ].split( '/' ) }; }
		this.back = facing < - 0.4 && car.speed > 1 ? this.back + dt : 0;
		if ( this.back > N.lost ) return { lost: true };
		const n = Math.floor( where.s / FAR ), u = where.s - n * FAR, L = track.length, B = n ? track.branches?.[ n - 1 ] : null;
		if ( n && ! B ) return null;   // on a deck
		const hold = ( q ) => Math.min( ( q.end - q.s ) * N.hold[ 0 ], N.hold[ 1 ] );
		const around = ( d ) => track.open ? d : d < - L / 2 ? d + L : d > L / 2 ? d - L : d;
		let list = roads[ n ].map( ( q ) => ( { q, gap: B ? q.s - u : around( q.s - u ) } ) );
		// At the end of a branch the main road goes on
		if ( B ) list = list.concat( roads[ 0 ].map( ( q ) => ( { q, gap: B.len - u + around( q.s - track.progress( B.b ) ) } ) ).filter( ( e ) => e.gap > B.len - u ) );
		list = list.filter( ( e ) => e.gap > - hold( e.q ) ).sort( ( a, b ) => a.gap - b.gap );
		const [ first, next ] = list;
		if ( ! first || first.gap > Math.max( N.near, car.speed * N.lead ) ) return null;
		const after = next && next.gap - first.gap - ( first.q.end - first.q.s ) < Math.max( N.then[ 1 ], car.speed * N.then[ 0 ] ) ? next : null;
		// Far too fast for one of the two, even with the brakes on from here
		const wild = ( e ) => ( e?.q.kind === 'bend' || e?.q.kind === 'chicane' ) && car.speed ** 2 > ( e.q.line ? N.pace * e.q.line : N.weave ** 2 ) + N.brake * Math.max( 0, e.gap );
		return { now: first.q, gap: first.gap, then: after?.q || null, brake: wild( first ) || wild( after ) };

	}

}
