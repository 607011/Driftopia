// Exploring a city: its area cut into squares, those at the far edges into whatever is left. Which ones the player has
// been to is kept by Badges, across all chases. Without graphics, drawn on the maps by main.js
export const FIELD = 71;   // m, about a hundred for a city like Butter Biscuit City. Another value makes the squares kept so far wrong

// Larger cities have larger squares (field in the track data), so that there are about a hundred as well
export const fieldsOf = ( { area: [ x0, x1, z0, z1 ], field } ) => { const size = field || FIELD; return { size, cols: Math.ceil( ( x1 - x0 ) / size ), rows: Math.ceil( ( z1 - z0 ) / size ) }; };

// Number of the square a place is in, row by row from the north-west, - 1 outside
export function fieldAt( city, x, z ) {

	const { size, cols, rows } = fieldsOf( city ), c = Math.floor( ( x - city.area[ 0 ] ) / size ), r = Math.floor( ( z - city.area[ 2 ] ) / size );
	return c < 0 || r < 0 || c >= cols || r >= rows ? - 1 : r * cols + c;

}

// Its edges: [ x, z, width, depth ]
export function fieldBox( city, i ) {

	const { size, cols } = fieldsOf( city ), [ x0, x1, z0, z1 ] = city.area, x = x0 + i % cols * size, z = z0 + Math.floor( i / cols ) * size;
	return [ x, z, Math.min( size, x1 - x ), Math.min( size, z1 - z ) ];

}

// The squares that count: those the streets lead to. net: the streets as in streets.js
const known = new WeakMap();
export function openFields( city, net ) {

	if ( ! known.has( net ) ) known.set( net, new Set( net.town.map( ( n ) => fieldAt( city, n.x, n.z ) ).filter( ( i ) => i >= 0 ) ) );
	return known.get( net );

}
