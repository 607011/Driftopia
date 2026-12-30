// Splits the test drive of long tracks into parts that run side by side, for tools/test.mjs:
// laps0, laps1 … (every vehicle once around), races0, races1 … (by level) and rest (everything else)

import { VEHICLES } from '../js/cars.js';

// Computing time in s, roughly: decides what starts first. Then into how many parts laps and races go, 0 leaves them in the rest
export const WORK = {
	wackelwueste: [ 330, 5, 3 ],
	gruenehoelle: [ 230, 4, 3 ], gymkhana: [ 130, 2, 0 ], karamellgewitter: [ 110, 1, 2 ], pikespeak: [ 110, 2, 2 ], brausewirbel: [ 110, 1, 3 ],
	eisgipfel: [ 95, 1, 2 ], karamellduenen: [ 80, 1, 1 ], knallbonbon: [ 80, 1, 1 ], butterkeks: [ 80, 0, 0 ], handlanger: [ 150, 4, 0 ], brauseseen: [ 165, 1, 2 ], puderpiste: [ 60, 0, 0 ],
	zuckerschleife: [ 45, 1, 1 ], zuckerbrezel: [ 45, 0, 0 ], kringelschule: [ 70, 0, 0 ], fahrschule: [ 3, 0, 0 ]
};

export function partsOf( id ) {

	const [ cost, laps, races ] = WORK[ id ] || [ 60, 0, 0 ], names = [ 'rest' ];
	for ( let i = 0; i < laps; i ++ ) names.push( 'laps' + i );
	for ( let i = 0; i < races; i ++ ) names.push( 'races' + i );
	return names.map( ( name ) => ( { id, name, cost: cost / names.length } ) );

}

// What a process has to do. Without a part everything. Whatever it leaves out has to be in another part
export class Share {

	constructor( id, part ) {

		this.names = part ? partsOf( id ).map( ( p ) => p.name ) : [];
		if ( part && ! this.names.includes( part ) ) throw new Error( `${ id } has no part ${ part }, only ${ this.names.join( ', ' ) }` );
		this.part = part;

	}

	get rest() { return ! this.part || this.part === 'rest'; }

	// Is item i of n, or all of them, up to this process?
	has( kind, i, n ) {

		const many = this.names.filter( ( name ) => name.startsWith( kind ) ).length;
		return many ? this.part === kind + Math.floor( i * many / n ) : this.rest;

	}

	// These are compared with each other and stay together
	get laps() {

		const first = [ 'buggy', 'ape', 'zitrusbus', ...Object.keys( VEHICLES ).filter( ( id ) => VEHICLES[ id ].trailer ) ], all = [ ...first, ...Object.keys( VEHICLES ).filter( ( id ) => ! first.includes( id ) ) ];
		const mine = all.filter( ( id, i ) => this.has( 'laps', i, all.length ) ), torn = first.filter( ( id ) => mine.includes( id ) ).length;
		if ( torn && torn < first.length ) throw new Error( 'Too many parts, vehicles that are compared got separated' );
		return Object.entries( VEHICLES ).filter( ( [ id ] ) => mine.includes( id ) );

	}

}
