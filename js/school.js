// The tutorial (track with school): lessons in driving order, what counts as done, and how the
// two S-bends were taken. Nobody can fail: whoever misses a lesson starts it again, and after some
// tries it goes on anyway. Without graphics, those are in schoolview.js.
import { STEP } from './car.js';

export const SCHOOL = {
	vehicle: 'buggy',
	tries: 2,        // so often a lesson starts again before it is let go
	drift: 1,        // s sideways in the drift lesson
	air: 0.5,        // s in the air
	near: 1,         // m between the wheels and the inside edge that make a smooth line
	flank: 0.55,     // m from the middle of the car to its wheels
	radar: 45,       // m before a speed display from which it shows the speed
	grass: 0.1,      // s on the grass, from which it is no accident
	brave: 2.5,      // m the bravest of the painted lines leads across the grass
};

// need: what is missing, for the display. Lessons without it are done by driving through.
// start: what the school does to the car first
export const LESSONS = {
	basics: { name: 'Gas, brakes, steering', goal: 'Follow the road' },
	hill: { name: 'Up and down', goal: 'Watch your speed' },
	bend: { name: 'The S-bend', goal: 'Green, yellow or red?' },
	drift: { name: 'Drifting', goal: 'Hold a drift for 1 second', miss: 'That was no drift yet', start( car ) { car.nitro = 0; } },   // to see it fill
	nitro: { name: 'Nitro', goal: 'Light the nitro', miss: 'You forgot the nitro', start( car ) { car.nitro = 1; } },
	bend2: { name: 'The S-bend on nitro', goal: 'Cut across the grass', start( car ) { car.nitro = 1; } },
	jump: { name: 'Jumping', goal: 'Take the ramp at full speed', miss: 'Barely left the ground' },
	power: { name: 'Power-ups', goal: 'Pick one up and set it off', miss: 'Nothing set off yet', start( car ) { car.empty(); } },
};

export const LINES = { safe: 'Safe', smooth: 'Smooth', brave: 'Brave', scenic: 'Scenic' };   // scenic: off the road on the wrong side

// Places from the track data in metres. bends: where the lines are painted, with the apexes
export function placeSchool( track ) {

	const { lessons, signs } = track.def.school;
	const bends = lessons.filter( ( l ) => l.id.startsWith( 'bend' ) ).map( ( l ) => {

		const from = track.onLeg( l.timed ), to = track.onLeg( l.to ), apexes = [];
		let arc = null;
		for ( const p of track.samples ) {

			if ( p.s < from || p.s > to ) continue;
			if ( ! p.k ) { arc = null; continue; }
			if ( arc?.k !== p.k ) apexes.push( arc = { k: p.k, s0: p.s, inside: p.k < 0 ? 1 : - 1 } );
			arc.s1 = p.s; arc.s = ( arc.s0 + arc.s1 ) / 2;

		}

		return { id: l.id, from, to, apexes, reach: apexes[ 1 ].s - apexes[ 0 ].s };

	} );

	return {
		lessons: lessons.map( ( l ) => ( { ...LESSONS[ l.id ], id: l.id, s0: track.onLeg( l.from ), s1: track.onLeg( l.to ) } ) ),
		signs: signs.map( ( q ) => ( { ...q, s: track.onLeg( q ) } ) ),
		bends,
		// How far to the side a line runs that touches the inside edge, or passes it, by so many m
		swerve( b, s, over ) { return b.apexes.reduce( ( d, a ) => d + a.inside * ( track.half + over ) * Math.cos( Math.min( 1, Math.abs( s - a.s ) / b.reach ) * Math.PI / 2 ) ** 2, 0 ); },
		// No posts where the brave line leaves the road
		open: ( p, side ) => bends.some( ( b ) => b.apexes.some( ( a ) => a.inside === side && Math.abs( p.s - a.s ) < b.reach * 0.6 ) ),
	};

}

export class School {

	// on( kind, data ): 'lesson' | 'passed' | 'again' | 'letgo' | 'line'
	constructor( track, on = () => {} ) { Object.assign( this, { track, on } ); this.reset(); }

	reset() { Object.assign( this, { at: - 1, tries: 0, repeats: 0, done: false, drift: 0, line: null, lines: {}, speeds: {}, last: null, used: false } ); }

	get lessons() { return this.track.school.lessons; }
	get now() { return this.lessons[ this.at ]; }

	// How far the lesson is, for the display
	get progress() { return this.now?.id === 'drift' && ! this.done ? `${ Math.min( SCHOOL.drift, this.drift ).toFixed( 1 ) } s` : ''; }

	begin( car ) { Object.assign( this, { done: ! this.now.miss, drift: 0, line: null, used: false } ); this.now.start?.( car ); }

	// From style.js
	event( kind ) { if ( kind === 'used' ) this.used = true; }

	// Every physics step
	step( car ) {

		const { s } = car.where, before = this.last ?? s;
		this.last = s;
		for ( const q of this.track.school.signs ) if ( q.speed && s > q.s - SCHOOL.radar && s <= q.s ) this.speeds[ q.speed ] = Math.round( car.speed * 9 );

		const next = this.lessons[ this.at + 1 ];
		if ( ( ! this.now || s >= this.now.s1 ) && next && s >= next.s0 ) { this.at ++; this.tries = 0; this.begin( car ); this.on( 'lesson', { n: this.at + 1, of: this.lessons.length, lesson: this.now } ); }
		const l = this.now;
		if ( ! l || s < l.s0 ) return;

		if ( s < l.s1 ) {

			if ( l.id.startsWith( 'bend' ) ) this.trace( car, before );
			if ( this.done ) return;
			if ( l.id === 'drift' && car.grounded && car.speed > 6 && Math.abs( car.skid ) > 0.38 ) this.drift += STEP;
			if ( l.id === 'drift' && this.drift >= SCHOOL.drift || l.id === 'nitro' && car.boost || l.id === 'jump' && car.landed >= SCHOOL.air || l.id === 'power' && this.used ) { this.done = true; this.on( 'passed', l ); }
			return;

		}

		if ( this.line ) this.judge( l.id );
		if ( this.done || ! car.grounded ) return;
		if ( this.tries ++ < SCHOOL.tries ) {

			this.repeats ++;
			car.placeAt( l.s0 + 1 );
			this.last = car.where.s;
			this.begin( car );
			this.on( 'again', l );

		} else { this.done = true; this.on( 'letgo', l ); }

	}

	// The S-bend: how long it takes, and where the car goes at the inside edges
	trace( car, before ) {

		const g = car.where, b = this.track.school.bends.find( ( q ) => q.id === this.now.id );
		if ( g.s < b.from ) return;
		if ( ! this.line || g.s < before - 6 ) this.line = { time: 0, near: Infinity, inside: 0, outside: 0 };   // put back: from the start
		const q = this.line, a = b.apexes.find( ( v ) => Math.abs( g.s - v.s ) < b.reach / 2 );
		q.time += STEP;
		if ( a && g.road ) q.near = Math.min( q.near, g.half - g.side * a.inside - SCHOOL.flank );
		if ( ! g.road ) q[ a && g.side * a.inside > 0 ? 'inside' : 'outside' ] += STEP;

	}

	judge( id ) {

		const q = this.line, kind = q.inside > SCHOOL.grass ? 'brave' : q.outside > SCHOOL.grass ? 'scenic' : q.near < SCHOOL.near ? 'smooth' : 'safe';
		this.line = null;
		this.lines[ id ] = { kind, time: q.time };
		this.on( 'line', { id, kind, time: q.time } );

	}

}
