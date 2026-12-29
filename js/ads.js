// Advertising in a city: billboards flat on the houses and neon signs that stick out from them, only on fronts
// that face a main street. Without graphics, what is on them is in adsview.js.
import { PATH, PASSAGE, away } from './city.js';

export const ADS = {
	main: new Set( [ 'primary', 'secondary', 'tertiary', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk', 'trunk_link' ] ),
	view: 20,          // m from the front to the edge of the main street, at most
	board: { wide: [ 4.4, 9 ], low: 4, apart: 30 },   // m: width (half as high), height of the bottom edge, distance to the next one
	neon: { wide: 1.2, high: 4.8, low: 4.4, out: 0.3, apart: 24 },   // out: gap to the wall
	between: 7,        // m between a billboard and a neon sign
};

// The giant sign on a mast that says what it really wants from you, after the film They Live (`order` in the track data)
export const ORDER = {
	words: [ 'RACE', 'DRIFT', 'JUMP', 'ESCAPE', 'EXPLORE', 'DESTROY', 'MISBEHAVE' ],
	truths: [ 'STAY IN\nLANE', 'STAY\nHOME', 'OBEY', 'BE\nBASED', 'SURRENDER', 'MAINTAIN', 'DRIVE\nCONSCIOUSLY' ],   // what it says through the sunglasses, see shades.js
	every: 5,          // s until the next word
	wide: 16, high: 8, low: 6.8,   // m, the board and its bottom edge, above trams and their wire
	mast: 0.6,         // m, thickness
};

export class Ads {

	// boards and neons: { x, z (middle, on the wall), y (bottom), yaw (looks away from the house), w, h, n: which picture }
	// kinds: how many different pictures there are of each. The first ones may come more often: weights
	constructor( city, kinds = { boards: [ 2.2, 1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1 ], neons: [ 1.6, 1.2, 1, 1, 1, 1, 1, 1 ] } ) {

		this.city = city; this.boards = []; this.neons = [];
		const [ x0, x1, z0, z1 ] = city.area, spots = { boards: [], neons: [] };
		for ( const f of city.fronts ) {

			const { h, a, b, from, to, open } = f, l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), long = to - from;
			if ( open || h.base > 0 || long < 2 || a[ 0 ] < x0 || a[ 0 ] > x1 || a[ 1 ] < z0 || a[ 1 ] > z1 ) continue;
			const nx = - ( b[ 1 ] - a[ 1 ] ) / l, nz = ( b[ 0 ] - a[ 0 ] ) / l, yaw = Math.atan2( nx, nz ), at = ( u ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l ];
			const { wide, low } = ADS.board, w = Math.min( wide[ 1 ], long - 1, ( h.high - 1 - low ) * 2 );
			if ( w >= wide[ 0 ] ) for ( let u = from + 0.5 + w / 2; u <= to - 0.5 - w / 2; u += 3 ) {

				const views = [ 0, - w / 2, w / 2 ].map( ( o ) => this.faces( ...at( u + o ), nx, nz ) ), [ x, z ] = at( u );
				// Large, close to the street and not behind a tree
				if ( views.every( ( v ) => v !== null ) ) spots.boards.push( { x, z, y: low, yaw, w, h: w / 2, score: w - views[ 0 ] * 0.2 - this.hidden( x, z, nx, nz, w / 2 ) * 4 } );

			}

			const N = ADS.neon, reach = N.out + N.wide;
			if ( h.high > N.low + N.high + 0.8 ) for ( const u of [ from + 1, to - 1 ] ) {

				const [ x, z ] = at( u ), view = this.faces( x, z, nx, nz ), tip = [ x + nx * reach, z + nz * reach ];
				if ( view === null || city.house( ...tip ) || this.near( city.lamps.list, tip[ 0 ], tip[ 1 ], 1.6 ) ) continue;
				spots.neons.push( { x, z, y: N.low, yaw, w: N.wide, h: N.high, score: - view * 0.2 - this.hidden( x, z, nx, nz, 1 ) * 4 } );

			}

		}

		for ( const kind of [ 'boards', 'neons' ] ) for ( const s of spots[ kind ].sort( ( a, b ) => b.score - a.score || a.x - b.x || a.z - b.z ) ) {

			const L = this[ kind ], other = kind === 'boards' ? [] : this.boards;
			if ( this.near( L, s.x, s.z, ADS[ kind === 'boards' ? 'board' : 'neon' ].apart ) || other.some( ( o ) => Math.hypot( o.x - s.x, o.z - s.z ) < ADS.between + ( o.w - 6 ) / 2 ) ) continue;
			// The picture whose last copy is farthest away
			const far = kinds[ kind ].map( ( k, n ) => k * Math.min( 1e4, ...L.filter( ( o ) => o.n === n ).map( ( o ) => Math.hypot( o.x - s.x, o.z - s.z ) ) ) );
			s.n = far.indexOf( Math.max( ...far ) );
			L.push( s );

		}

	}

	near( L, x, z, r ) { return L.some( ( o ) => Math.hypot( o.x - x, o.z - z ) < r ); }

	// Trees between a front and the street
	hidden( x, z, nx, nz, half ) { return this.city.trees.filter( ( [ a, b ] ) => { const d = ( a - x ) * nx + ( b - z ) * nz; return d > 0 && d < 14 && Math.abs( ( a - x ) * nz - ( b - z ) * nx ) < half + 1.5; } ).length; }

	// Distance to the main street a front looks at, null if there is none, or a house or another street comes first
	faces( x, z, nx, nz ) {

		const { city } = this;
		for ( let d = 0.4; d <= ADS.view; d += 0.5 ) {

			const a = x + nx * d, b = z + nz * d;
			if ( city.house( a, b ) ) return null;
			const on = city.roads.at( a, b ).filter( ( o ) => ! ( o.street.flags & ( PATH | PASSAGE ) ) && away( a, b, o.a, o.b ) < o.half );
			if ( ! on.length ) continue;
			return on.some( ( o ) => { const dx = o.b[ 0 ] - o.a[ 0 ], dz = o.b[ 1 ] - o.a[ 1 ]; return ADS.main.has( o.street.kind ) && Math.abs( dx * nx + dz * nz ) < 0.6 * Math.hypot( dx, dz ); } ) ? d : null;

		}

		return null;

	}

}
