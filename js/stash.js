// Oil and missiles hidden in the city, against the police: in the backyards and behind houses, where nobody
// can see them from a street. Worked out from the map. Without graphics; the rules of picking up are in loot.js,
// those of oil and missiles in arms.js.
import { PASSAGE, PATH, away } from './city.js';
import { LIT } from './lamps.js';

export const STASH = {
	apart: 48,       // m between two places
	land: 130,       // the same where the country around belongs to the city, there is much more of it
	wall: 3.2,       // m from the wall of the house
	house: [ 5, 60 ], // least height in m and area in m² of a house worth hiding behind
	hidden: 45,      // m, no street this close may have a clear view of it
	reach: 24,       // m to a way the car can take
	room: 1.7,       // m without walls and trees around it
	back: { oil: 60, iskandy: 90 },   // s until a place is filled again
	seen: 130,       // m from which they are drawn, there are many of them
	map: { oil: '#b98cff', iskandy: '#a8f03a', stinger: '#ff8a1f' },   // on the small map, as in the stack
};

const nets = new WeakMap();

// Items for Loot: { kind, x, y, z, … }. net: the streets as in streets.js
export function stash( city, net ) {

	if ( ! nets.has( net ) ) nets.set( net, hide( city, net ) );
	// Behind the houses, not in the backyards, every oil could make room for the missile against the helicopter (Loot.sky picks one).
	// Once taken it does not come back, only with the next helicopter
	const yards = city.yards.filter( ( y ) => ! y.open ).length * 2;
	return nets.get( net ).flatMap( ( [ x, z ], i ) => {

		const q = { s: 0, x, y: 0.95, z, gone: 0, back: STASH.back.oil };
		return i % 2 ? { ...q, kind: 'iskandy', back: STASH.back.iskandy } : i < yards ? { ...q, kind: 'oil' } : [ { ...q, kind: 'oil', sky: false, off: false }, { ...q, kind: 'stinger', sky: true, off: true, back: Infinity } ];

	} );

}

function hide( city, net ) {

	const [ x0, x1, z0, z1 ] = city.area, out = [];
	const apart = city.land ? STASH.land : STASH.apart, free = ( x, z ) => out.every( ( [ a, b ] ) => Math.hypot( a - x, b - z ) > apart );
	// Both sorts in every backyard, on either side of the donuts
	for ( const y of city.yards ) if ( ! y.open ) for ( const e of [ - 1, 1 ] ) out.push( [ y.x + e * ( y.rock + y.outer ) / 2, y.z ] );
	const spots = [];
	for ( const { h, a, b, from, to, open } of city.fronts ) {

		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), u = ( from + to ) / 2 / l;
		if ( open || h.base || to - from < 5 || h.high < STASH.house[ 0 ] || ( h.box[ 1 ] - h.box[ 0 ] ) * ( h.box[ 3 ] - h.box[ 2 ] ) < STASH.house[ 1 ] ) continue;
		const x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u - ( b[ 1 ] - a[ 1 ] ) / l * STASH.wall, z = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u + ( b[ 0 ] - a[ 0 ] ) / l * STASH.wall;
		if ( x > x0 + 8 && x < x1 - 8 && z > z0 + 8 && z < z1 - 8 ) spots.push( [ x, z ] );

	}

	for ( const [ x, z ] of spots ) if ( free( x, z ) && roomy( city, x, z ) && ! watched( city, x, z ) && net.around( x, z, STASH.reach ).some( ( n ) => n.part === net.main && net.clear( n.x, n.z, x, z, 1 ) ) ) out.push( [ x, z ] );
	return out;

}

// Firm ground under the open sky, and nothing in the way
function roomy( city, x, z ) {

	const r = STASH.room;
	if ( city.house( x, z ) || city.ceiling( x, z ) < 99 || city.railed( x, z, r ) || city.yard( x, z, 3 ) || city.jump( x, z ) ) return false;
	if ( [ [ 0, 0 ], [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].some( ( [ a, b ] ) => city.sinks( x + a, z + b ) ) ) return false;
	return ! [ ...city.around( x, z, r + 1 ) ].some( ( o ) => o.to > 0 && away( x, z, o.a, o.b ) < r );

}

// Can it be seen from a street?
export function watched( city, x, z ) {

	const r = STASH.hidden;
	for ( const o of city.roads.around( x - r, x + r, z - r, z + r ) ) {

		if ( ! LIT.has( o.street.kind ) || o.street.flags & ( PATH | PASSAGE ) || away( x, z, o.a, o.b ) > r ) continue;
		if ( away( x, z, o.a, o.b ) < o.half + 2 ) return true;
		const [ a, b ] = o.a, [ c, d ] = o.b;
		const n = Math.ceil( Math.hypot( c - a, d - b ) / 5 ) || 1;
		for ( let k = 0; k <= n; k ++ ) { const p = [ a + ( c - a ) * k / n, b + ( d - b ) * k / n ]; if ( Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) < STASH.hidden && city.sight( x, z, ...p, 1 ) === 1 ) return true; }

	}

	return false;

}
