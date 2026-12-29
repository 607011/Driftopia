// Knobs: under the wheels of one side they lift and lean the car and throw it to that side, and all can be dodged. For all vehicles, both kinds of physics
import { Car } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { REAL } from '../js/specs.js';
import { buildTrack, TRACKS, offset } from '../js/track.js';

export function knobTest( id, track, check ) {

	const { list } = track.knobs, lost = [], both = [], wrong = [], tame = [], hurt = [], level = [], shut = [];
	// The same road without waves, otherwise some cars fly across, and one knob on its flat first leg
	const flat = buildTrack( { ...TRACKS[ id ], waves: [], drifts: [], knobs: [ [ 0, [ 90, 0 ] ] ] } ), [ k ] = flat.knobs.list;
	const run = ( vid, off, real ) => {

		const { set, hull } = VEHICLES[ vid ], car = new Car( flat, setupValues( set, 'original' ), hull );
		if ( real ) car.mount( REAL[ vid ] );
		car.begin(); car.placeAt( k.s - 45, off );
		const from = car.yaw, hits = [];
		let lean = 0;
		for ( let i = 0; i < 900 && car.where.s < k.s + 5; i ++ ) { car.step( { x: 0, z: 0.7 } ); if ( car.struck ) hits.push( ...car.struck ); if ( car.grounded ) lean = Math.max( lean, Math.abs( car.where.bank || 0 ) ); }
		return { hits, turn: car.yaw - from, lean };

	};

	for ( const k of list ) if ( Math.abs( k.side ) + k.wide > track.halfAt( k.s ) ) hurt.push( k.s | 0 );
	// A way past each one, also for the widest car
	for ( const k of list ) {

		let free = 0, most = 0;
		const half = track.halfAt( k.s ), p = track.at( k.s );
		for ( let d = - half + 0.1; d < half; d += 0.1 ) { const [ x, z ] = offset( p, d ); free = track.knobs.at( x, z, k.s ) ? 0 : free + 0.1; most = Math.max( most, free ); }
		if ( most < 2 ) shut.push( `${ k.s | 0 } (${ most.toFixed( 1 ) } m)` );

	}
	for ( const real of [ false, true ] ) for ( const vid of Object.keys( VEHICLES ) ) {

		// The lorries weigh a lot, with realistic physics it is little more than a twitch
		const b = VEHICLES[ vid ].hull.radius - 0.07, name = `${ vid }${ real ? ' (real)' : '' }`, past = run( vid, 3, real );
		if ( past.hits.length ) both.push( `${ name } beside it` );
		for ( const side of [ - 1, 1 ] ) {

			const r = run( vid, - side * b, real ), turn = ( r.turn - past.turn ) * - side;
			if ( ! r.hits.some( ( h ) => h.front > 0 ) ) lost.push( name );
			if ( r.hits.some( ( h ) => h.side !== side ) ) both.push( name );
			if ( r.lean < 0.15 || past.lean ) level.push( `${ name } ${ r.lean.toFixed( 2 ) }` );
			if ( real && REAL[ vid ].solo ) continue;   // a single front wheel in the middle slips down the flank instead
			if ( turn < 0 ) wrong.push( `${ name } ${ turn.toFixed( 3 ) }` ); else if ( turn < 0.005 ) tame.push( `${ name } ${ turn.toFixed( 3 ) }` );

		}

	}

	console.log( `  Knobs: ${ list.length }` );
	check( list.length > 60, `${ id }: only ${ list.length } knobs` );
	check( ! hurt.length, `${ id }: knobs in the rail at ${ hurt }` );
	check( ! shut.length, `${ id }: no way past the knobs at ${ shut }` );
	check( ! level.length, `${ id }: knobs do not lean ${ level }` );
	check( ! lost.length, `${ id }: knobs do nothing to ${ lost }` );
	check( ! both.length, `${ id }: knobs hit more than one side of ${ both }` );
	check( ! wrong.length, `${ id }: knobs throw the wrong way: ${ wrong }` );
	check( ! tame.length, `${ id }: knobs hardly move ${ tame }` );

}
