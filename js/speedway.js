// Banked bends of a speedway (tracks with oval): how steep, how the bank rises, the flat apron along the inside.
// Also what stands around it and how large that is. Without graphics, drawn by speedwayview.js.
import { offset } from './track.js';

export const OVAL = {
	flat: 0.14,      // share of the bank on the apron
	soft: 2.2,       // m across which the apron turns into the bank
	line: 0.45,      // m, width of the yellow line between them
};

export const STADIUM = {
	wall: 1.25,                    // m, height of the walls with the advertising
	ad: 8,                         // m, length of one of them
	stand: { near: 5.5, rows: 13, deep: 1.15, step: 0.78, seat: 1.05, long: 88, low: 3.4 },   // m behind the wall, rows, their depth and height, m per seat, half the length, height of the first row above the ground
	wave: [ 26, 11, 0.62 ],        // the crowd does the wave: m/s, m wide, m high
	rest: 9,                       // s between two waves
	bowl: [ - 34, - 58, 1.5 ],     // where the sugar bowl stands, size
	pylon: [ 34, - 17 ],
	pits: { x: 66, z: - 26, n: 9, wide: 7 },
	ship: { round: [ 150, 92 ], high: 46, lap: 95 },   // airship: how far out, how high, s per round
};

const soft = ( v ) => v <= 0 ? [ 0, 0 ] : v >= 1 ? [ 1, 0 ] : [ v * v * ( 3 - 2 * v ), 6 * v * ( 1 - v ) ];

// arcs: [ from, to ] of every bend in m along the course
export function speedway( { tilt, lean = 0, apron = 3, ease: [ out, into ], left = true }, arcs, length ) {

	const spans = tilt.map( ( { from, to = from, most } ) => { const a = arcs[ from ][ 0 ] - out, b = arcs[ to ][ 1 ] + out; return { mid: ( a + b ) / 2, half: ( b - a ) / 2, more: most - lean }; } ), ramp = out + into;
	return {
		in: left ? - 1 : 1,   // which side is the inside
		apron, spans,

		// Rise per m to the outside at s, and how fast that changes
		tilt( s ) {

			let m = lean, dm = 0;
			for ( const { mid, half, more } of spans ) {

				const d = ( ( s - mid ) % length + length * 1.5 ) % length - length / 2, [ v, dv ] = soft( ( half - Math.abs( d ) ) / ramp );
				m += more * v; dm -= more * dv / ramp * Math.sign( d );

			}
			return [ m, dm ];

		},

		// Height u m from the inner edge, for a rise of 1, and the rise there as a share of it
		shape( u ) {

			const { flat, soft: wide } = OVAL, v = ( u - apron ) / wide, k = 1 - flat;
			if ( v <= 0 ) return [ flat * u, flat ];
			if ( v >= 1 ) return [ flat * u + k * ( u - apron - wide / 2 ), 1 ];
			return [ flat * u + k * wide * ( v ** 3 - v ** 4 / 2 ), flat + k * soft( v )[ 0 ] ];

		},
	};

}

// What the replay has to keep clear of: [ x, y, z, radius ]
export function bulky( track ) {

	const { stand: { near, rows, deep, long }, bowl, pylon, pits, wall } = STADIUM, L = track.length, balls = [], mid = track.startS;
	for ( let d = - long; d <= long; d += 7 ) { const p = track.at( ( mid + d + L ) % L ); for ( const e of [ 3, 9, 15 ] ) { const [ x, z ] = offset( p, - track.bowl.in * ( p.h ?? track.halfAt( p.s ) ) + ( near + e ) ); balls.push( [ x, 3 + e * 0.7, z, 5 ] ); } }
	balls.push( [ bowl[ 0 ], 6, bowl[ 1 ], 13 ], [ pylon[ 0 ], 6, pylon[ 1 ], 3 ], [ pylon[ 0 ], 14, pylon[ 1 ], 3.5 ] );
	for ( let i = 0; i < pits.n; i += 1 ) balls.push( [ pits.x + ( i - ( pits.n - 1 ) / 2 ) * pits.wide, 2, pits.z, 5 ] );
	return balls;

}

// Where nothing may grow: [ x, z, radius ]
export function reserved( track ) {

	const all = bulky( track ).map( ( [ x, , z, r ] ) => [ x, z, r + 2 ] ), { pits } = STADIUM;
	for ( let x = - 80; x <= 110; x += 8 ) all.push( [ x, pits.z + 10, 7 ] );
	return all;

}
