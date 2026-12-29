// Knobs: every one catches a single wheel, throws the car to that side, and can be dodged. For all vehicles, both kinds of physics
import { Car } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { REAL } from '../js/specs.js';
import { buildTrack, TRACKS } from '../js/track.js';

export function knobTest( id, track, check ) {

	const { list } = track.knobs, lost = [], both = [], wrong = [], tame = [], hurt = [];
	// The same road without waves, otherwise some cars fly across, and one knob on its flat first leg
	const flat = buildTrack( { ...TRACKS[ id ], waves: [], drifts: [], knobs: [ [ 0, [ 90, 0 ] ] ] } ), [ k ] = flat.knobs.list;
	const run = ( vid, off, real ) => {

		const { set, hull } = VEHICLES[ vid ], car = new Car( flat, setupValues( set, 'original' ), hull );
		if ( real ) car.mount( REAL[ vid ] );
		car.begin(); car.placeAt( k.s - 45, off );
		const from = car.yaw, hits = [];
		for ( let i = 0; i < 900 && car.where.s < k.s + 5; i ++ ) { car.step( { x: 0, z: 0.7 } ); if ( car.struck ) hits.push( ...car.struck ); }
		return { hits, turn: car.yaw - from };

	};

	for ( const k of list ) if ( Math.abs( k.side ) + 0.5 > track.at( k.s ).half ) hurt.push( k.s | 0 );
	for ( const real of [ false, true ] ) for ( const vid of Object.keys( VEHICLES ) ) {

		// The lorries weigh a lot, with realistic physics it is little more than a twitch
		const b = VEHICLES[ vid ].hull.radius - 0.07, name = `${ vid }${ real ? ' (real)' : '' }`, past = run( vid, 1.9, real );
		if ( past.hits.length ) both.push( `${ name } beside it` );
		for ( const side of [ - 1, 1 ] ) {

			const r = run( vid, - side * b, real ), turn = ( r.turn - past.turn ) * - side;
			if ( ! r.hits.some( ( h ) => h.front > 0 ) ) lost.push( name );
			if ( r.hits.some( ( h ) => h.side !== side ) ) both.push( name );
			if ( turn < 0 ) wrong.push( `${ name } ${ turn.toFixed( 3 ) }` ); else if ( turn < 0.005 ) tame.push( `${ name } ${ turn.toFixed( 3 ) }` );

		}

	}

	console.log( `  Knobs: ${ list.length }` );
	check( list.length > 60, `${ id }: only ${ list.length } knobs` );
	check( ! hurt.length, `${ id }: knobs in the rail at ${ hurt }` );
	check( ! lost.length, `${ id }: knobs do nothing to ${ lost }` );
	check( ! both.length, `${ id }: knobs hit more than one side of ${ both }` );
	check( ! wrong.length, `${ id }: knobs throw the wrong way: ${ wrong }` );
	check( ! tame.length, `${ id }: knobs hardly move ${ tame }` );

}
