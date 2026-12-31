// The showroom: the round, detailed vehicles stay locked until the player has won a few badges
// and has driven every mode once. Without graphics; the list of what is missing is in main.js.
import { MODES, modeOf } from './lists.js';
import { TRACKS } from './track.js';
import { VEHICLES } from './cars.js';
import { BADGES } from './badges.js';
import { COP } from './hunt.js';
import { readKey } from './scores.js';

export const SHOWROOM = {
	cars: [ 'pappe', 'marmelade', 'van', 'kaefer', 'matcha', 'cabrio', 'familie', 'kirsche', 'kobra', 'rhabarber', 'nachtschicht', 'elfer', 'dumango', 'zehner', 'stockcar', 'stromer', 'minze', 'saeure', 'traube' ],   // the end of VEHICLES
	badges: [ 'license', 'donut3', 'clean', 'nitrofinish' ],
	modes: [ 'race', 'chase', 'gymkhana' ],   // one run each, driven to its end
};

// Which patrol car goes after a vehicle: a detailed one after the detailed ones
export const copFor = ( vehicle ) => SHOWROOM.cars.includes( vehicle ) ? 'verfolger' : COP;

export class Showroom {

	// badges: a Badges. vehicles: all ids. on(): the doors have just opened
	constructor( store, badges, vehicles, on = () => {} ) {

		Object.assign( this, { store, badges, vehicles, on, driven: [], guest: '' } );
		try { const d = JSON.parse( store.get( 'driven' ) ); if ( Array.isArray( d ) ) this.driven = d; } catch { /* start afresh */ }
		// Records from before count as well
		for ( const key of store.keys() ) {

			const d = readKey( key, vehicles ), now = d && TRACKS[ d.id ] && modeOf( TRACKS[ d.id ] ), mode = now && ( { best: 'race', escape: 'chase' }[ d.kind ] || now );   // Donut School used to have laps
			if ( mode && ! this.driven.includes( mode ) ) this.driven.push( mode );

		}

		this.was = this.open;

	}

	// What has to be done: { name, done }
	get tasks() {

		return [
			...SHOWROOM.badges.map( ( id ) => ( { name: BADGES.find( ( b ) => b.id === id ).name, done: !! this.badges.got[ id ] } ) ),
			...SHOWROOM.modes.map( ( m ) => ( { name: `Drive ${ MODES[ m ].name }`, done: this.driven.includes( m ) } ) ),
		];

	}

	get open() { return this.tasks.every( ( t ) => t.done ); }
	locked( id ) { return SHOWROOM.cars.includes( id ) && id !== this.guest && ! this.open; }
	get cars() { return this.vehicles.filter( ( id ) => ! this.locked( id ) ); }

	// name: display name of a locked vehicle as it stands in an address. Open only as long as it stands
	// there, so nothing is stored. Returns its id, '' if there is nothing to open
	unlock( name ) {

		this.guest = '';
		try { name = decodeURIComponent( name ); } catch { return ''; }
		const id = SHOWROOM.cars.find( ( c ) => VEHICLES[ c ].name.toLowerCase() === name.trim().toLowerCase() );
		if ( ! id || ! this.locked( id ) ) return '';
		return this.guest = id;

	}

	// A run of this mode is over
	drove( mode ) {

		if ( ! this.driven.includes( mode ) ) { this.driven.push( mode ); this.store.set( 'driven', JSON.stringify( this.driven ) ); }
		this.check();

	}

	// Also after every new badge
	check() { if ( this.open && ! this.was ) { this.was = true; this.on(); } }

}
