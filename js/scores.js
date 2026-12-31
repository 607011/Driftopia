// Highscores: the best runs per track, all vehicles together, for time and for points. Kept in the browser
// only. Without a page; scoreview.js shows them.
export const SCORES = {
	most: 10,        // places per list, and as many again for every vehicle of its own
	nobody: 'AAA',   // shown until somebody has signed
	signs: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-',
};

// Per mode, the one that counts most comes first. up: more is better. old: what the record alone was stored as
const TIME = { id: 'time', name: 'Time', up: false, old: 'best' }, ESCAPE = { id: 'escape', name: 'Time', up: true, old: 'escape' }, POINTS = { id: 'points', name: 'Points', up: true, old: 'points' };
export const LISTS = { race: [ TIME, POINTS ], chase: [ ESCAPE, POINTS ], gymkhana: [ POINTS ] };

export const nth = ( n ) => n + ( n % 100 > 10 && n % 100 < 14 ? 'th' : [ 'th', 'st', 'nd', 'rd' ][ n % 10 ] || 'th' );

// What a key of a single record says (recordKey in main.js): { kind, id, rev, vehicle, setup, night, rain, snow, coast, real }, null for anything else
export function readKey( key, vehicles ) {

	const [ kind, id, rev, ...rest ] = key.split( '.' );
	if ( ! [ 'best', 'escape', 'points' ].includes( kind ) || ! rev ) return null;
	if ( rest.includes( 'aid' ) ) return null;   // from the first days of the steering assist, no longer counts
	const d = { kind, id, rev: + rev, vehicle: 'buggy', setup: 'original' };
	for ( const r of rest ) if ( [ 'night', 'rain', 'snow', 'coast', 'real' ].includes( r ) ) d[ r ] = true; else if ( vehicles.includes( r ) ) d.vehicle = r; else d.setup = r;
	return d;

}

export class Scores {

	// store: get, set, keys. modeOf( id ): mode of a track, undefined for none (rankedAs in lists.js). revOf( id ): number of its course
	constructor( store, vehicles, modeOf, revOf ) {

		Object.assign( this, { store, vehicles, modeOf, revOf } );
		if ( ! store.get( 'top.old' ) ) this.adopt();

	}

	get who() { return this.store.get( 'initials' ) || ''; }
	kinds( id ) { return LISTS[ this.modeOf( id ) ] || []; }
	// real: the lists for realistic physics, everything apart from the others
	key( kind, id, real = false ) { return `top.${ kind.id }.${ id }.${ this.revOf( id ) }${ real ? '.real' : '' }`; }

	// Entries, best first: { v, o (the other value, null if unknown), who ('' if not signed), car, setup, night, rain, snow, coast, at (ms, 0 if unknown), run }
	list( kind, id, real ) { try { const l = JSON.parse( this.store.get( this.key( kind, id, real ) ) ); return Array.isArray( l ) ? l.filter( ( e ) => ! e?.aid ) : []; } catch { return []; } }

	// The value first, then the other one, then whoever was first
	sort( kind, id, list ) {

		const kinds = this.kinds( id ), other = kinds.find( ( k ) => k !== kind ), by = ( k, a, b ) => a === b || ! k ? 0 : a === null ? 1 : b === null ? - 1 : k.up ? b - a : a - b;
		return list.sort( ( a, b ) => by( kind, a.v, b.v ) || by( other, a.o, b.o ) || a.at - b.at );

	}

	put( kind, id, entry, real ) {

		const list = this.sort( kind, id, [ ...this.list( kind, id, real ), entry ] ), own = {};
		const kept = list.filter( ( e, i ) => { own[ e.car ] = ( own[ e.car ] || 0 ) + 1; return i < SCORES.most || own[ e.car ] <= SCORES.most; } );
		this.store.set( this.key( kind, id, real ), JSON.stringify( kept ) );
		const at = list.indexOf( entry ) + 1, mine = list.filter( ( e ) => e.car === entry.car ).indexOf( entry ) + 1;
		return { kind, all: at <= SCORES.most ? at : 0, own: mine <= SCORES.most ? mine : 0 };

	}

	// A run that counts. values: { time | escape, points }, run: vehicle and conditions, real: with realistic physics. Returns the places it made: [ { kind, all, own } ], 0 is none
	add( id, values, run, real ) {

		const kinds = this.kinds( id ), out = [];
		for ( const kind of kinds ) {

			const v = values[ kind.id ], other = kinds.find( ( k ) => k !== kind );
			if ( ! ( v > 0 ) ) continue;
			const p = this.put( kind, id, { v, o: other ? values[ other.id ] ?? null : null, who: this.who, ...run }, real );
			if ( p.own || p.all ) out.push( p );

		}

		return out;

	}

	// New initials, for all of this run. Whoever signs for the first time gets everything not signed yet, AAA does not count
	sign( who, id, run ) {

		const { nobody } = SCORES, first = ! this.who || this.who === nobody;
		this.store.set( 'initials', who );
		const change = ( key, which ) => {

			let list;
			try { list = JSON.parse( this.store.get( key ) ); } catch { /* never mind */ }
			if ( ! Array.isArray( list ) ) return;
			for ( const e of list ) if ( which( e ) ) e.who = who;
			this.store.set( key, JSON.stringify( list ) );

		};
		if ( first ) for ( const key of this.store.keys() ) if ( /^top\.\w+\.\w+\.\d+(\.real)?$/.test( key ) ) change( key, ( e ) => ! e.who || e.who === nobody );
		if ( run ) for ( const kind of this.kinds( id ) ) for ( const real of [ false, true ] ) change( this.key( kind, id, real ), ( e ) => e.run === run );

	}

	// The records from before there were lists. Which points belong to which time is not known, nor the day
	adopt() {

		for ( const key of this.store.keys() ) {

			const d = readKey( key, this.vehicles ), kind = d && this.kinds( d.id ).find( ( k ) => k.old === d.kind ), v = kind && parseFloat( this.store.get( key ) );
			if ( ! ( v > 0 ) || d.rev !== this.revOf( d.id ) ) continue;
			this.put( kind, d.id, { v, o: null, who: '', car: d.vehicle, setup: d.setup, night: d.night, rain: d.rain, snow: d.snow, coast: d.coast, at: 0 }, d.real );

		}

		this.store.set( 'top.old', '1' );

	}

}
