// Golden butter biscuits hidden in the passages and yards of a city's maze (treats in the track data). Not on any map,
// a faint jingle tells that one is close. Without graphics; picked up in loot.js, points in style.js.
export const MAZE = {
	first: 1000,        // points for the first one, the nth is worth n times as much
	all: 30000,         // on top for having them all in one run
	hear: 32,           // m from which they can be heard
	every: [ 0.35, 2 ], // s between two jingles, right next to one and far away
};

// Items for Loot, gone until the next run once taken
export const treats = ( city ) => ( city?.treats || [] ).map( ( [ x, z ] ) => ( { kind: 'biscuit', s: 0, x, y: 0.95, z, gone: 0, back: Infinity } ) );

export class Jingle {

	constructor() { this.wait = 0; }

	// Returns how close the next one is (0 to 1) whenever it is time to ring, otherwise 0
	step( dt, car, items ) {

		this.wait -= dt;
		let near = Infinity;
		for ( const q of items ) if ( q.kind === 'biscuit' && q.gone <= 0 ) near = Math.min( near, Math.hypot( q.x - car.x, q.z - car.z ) );
		if ( near > MAZE.hear || car.falling ) return 0;
		const u = 1 - near / MAZE.hear, [ fast, slow ] = MAZE.every, wait = slow + ( fast - slow ) * u;
		this.wait = Math.min( this.wait, wait );
		if ( this.wait > 0 ) return 0;
		this.wait = wait;
		return Math.max( 0.05, u );

	}

}
