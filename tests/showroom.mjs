// Test of the showroom: order of the vehicles, what opens it, records from before
import { Showroom, SHOWROOM, copFor } from '../js/showroom.js';
import { Badges } from '../js/badges.js';
import { VEHICLES } from '../js/cars.js';

export function showroomTest( check ) {

	const ids = Object.keys( VEHICLES ), n = SHOWROOM.cars.length, speed = SHOWROOM.cars.map( ( id ) => VEHICLES[ id ].set.topSpeed );
	const make = ( data = {} ) => {

		const store = { get: ( k ) => data[ k ] ?? null, set: ( k, v ) => { data[ k ] = String( v ); }, keys: () => Object.keys( data ) }, badges = new Badges( store, () => room.check() );
		let opened = 0;
		const room = new Showroom( store, badges, ids, () => opened ++ );
		return { room, badges, data, get opened() { return opened; } };

	};

	check( ids.slice( - n ).join() === SHOWROOM.cars.join(), 'Showroom: its vehicles are not the end of the list' );
	check( speed.every( ( v, i ) => ! i || v > speed[ i - 1 ] - 5 ), 'Showroom: not sorted by top speed' );   // topSpeed is only roughly what they reach

	// Everything but one thing keeps it shut, whatever is missing
	const all = [ ...SHOWROOM.badges, ...SHOWROOM.modes ], give = ( t, k ) => SHOWROOM.modes.includes( k ) ? t.room.drove( k ) : t.badges.win( k );
	for ( const last of all ) {

		const t = make();
		for ( const k of all ) if ( k !== last ) give( t, k );
		check( ! t.room.open && ! t.opened && t.room.cars.length === ids.length - n && t.room.tasks.filter( ( q ) => ! q.done ).length === 1, `Showroom: open without ${ last }` );
		give( t, last ); give( t, last );
		check( t.room.open && t.opened === 1 && t.room.cars.length === ids.length, `Showroom: ${ last } does not open it, or more than once` );
		const again = make( t.data );
		again.room.check();
		check( again.room.open && ! again.opened, 'Showroom: shut again or announced again after a reload' );

	}

	const old = make( { 'best.eisgipfel.1': '100', 'escape.butterkeks.1.muscle': '80', 'points.gymkhana.1': '9000', 'best.fahrschule.1': '50', vehicle: 'elfer' } );
	check( old.room.driven.length === 3 && ! old.room.open, 'Showroom: records from before do not count' );
	check( ! make( { 'best.fahrschule.1': '50' } ).room.driven.length, 'Showroom: the tutorial counts as a mode' );
	const t = make();
	for ( const bad of [ '', '%', 'Trabonbon', 'Candy%20Buggy' ] ) check( ! t.room.unlock( bad ), `Showroom: "${ bad }" opens something` );
	for ( const id of SHOWROOM.cars ) {

		check( t.room.unlock( encodeURIComponent( VEHICLES[ id ].name ) ) === id && ! t.room.locked( id ) && t.room.cars.length === ids.length - n + 1, `Showroom: the address does not open just ${ id }` );
		check( make( t.data ).room.locked( id ), `Showroom: ${ id } stays open without the address` );
		t.room.unlock( '' );
		check( t.room.locked( id ), `Showroom: ${ id } stays open once its name is gone` );

	}
	check( ids.every( ( id ) => copFor( id ) === ( SHOWROOM.cars.includes( id ) ? 'verfolger' : 'streife' ) ) && ! ids.includes( 'verfolger' ), 'Showroom: the wrong patrol car, or it can be chosen' );
	console.log( `  Showroom: ${ n } vehicles behind ${ all.length } tasks` );

}
