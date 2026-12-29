// Where the sun stands (sun.js), checked against almanacs, and the tables that make light of it.
import { SUN, along, moment, rise, showDay, showHour, showLat, sunlight } from '../js/sun.js';
import { clock, kind, local } from '../js/timetable.js';

export function sunTest( check ) {

	const at = ( o ) => sunlight( { ...SUN.usual, ...o } ), near = ( a, b, d ) => Math.abs( a - b ) < d, noon = at( {} );
	check( near( noon.high, 61.4, 0.3 ) && noon.z > 0.4 && Math.abs( noon.x ) < 0.01 && noon.shine === 1 && noon.sky === 1 && ! noon.warm && ! noon.dark && ! noon.night, `Sun: noon on 21 June at ${ noon.high.toFixed( 1 ) } degrees` );
	check( near( at( { day: 355 } ).high, 14.6, 0.3 ) && near( at( { day: 80 } ).high, 38, 0.7 ), 'Sun: wrong height in winter or spring' );
	check( at( { hour: 6 } ).x > 0.8 && at( { hour: 18 } ).x < - 0.8, 'Sun: does not rise in the east' );
	check( at( { lat: - 34 } ).z < - 0.5 && at( { lat: - 34, day: 355 } ).high > 75, 'Sun: does not stand in the north in Sydney' );
	const deep = at( { hour: 0 } ), high = at( { hour: 24 } );
	check( deep.night && deep.dark === 1 && ! deep.shine && ! deep.sky && near( deep.high, high.high, 1e-6 ), 'Sun: midnight is not dark' );
	check( ! at( { hour: 0, lat: 70 } ).night && at( { lat: 75, day: 355 } ).night && rise( { day: 172, lat: 70 } ) === null, 'Sun: no midnight sun, or no polar night' );
	for ( const lat of [ - 60, - 10, 0, 35, 52, 64 ] ) for ( const day of [ 1, 80, 172, 266, 355 ] ) { const [ a, b ] = rise( { day, lat } ); check( near( at( { hour: a, day, lat } ).high, 0, 0.01 ) && near( at( { hour: b, day, lat } ).high, 0, 0.01 ) && a < 12, `Sun: rises at the wrong time, ${ lat } degrees, day ${ day }` ); }
	// Dusk without a jump: every half hour on the slider, all year, everywhere, is a direction and light within bounds
	for ( let lat = - 90; lat <= 90; lat += 15 ) for ( let day = 1; day <= 365; day += 14 ) for ( let hour = 0; hour <= 24; hour += 0.5 ) { const s = at( { hour, day, lat } ); if ( ! near( Math.hypot( s.x, s.y, s.z ), 1, 1e-9 ) || [ 'shine', 'sky', 'warm', 'dark' ].some( ( k ) => ! ( s[ k ] >= 0 && s[ k ] <= 1 ) ) ) check( false, `Sun: nonsense at ${ lat }, ${ day }, ${ hour }` ); }
	for ( let h = - 15; h < 60; h += 0.1 ) for ( const k of [ 'shine', 'sky', 'warm', 'dark' ] ) if ( Math.abs( along( SUN[ k ], h ) - along( SUN[ k ], h + 0.1 ) ) > 0.05 ) check( false, `Sun: ${ k } jumps at ${ h.toFixed( 1 ) } degrees` );
	// The clocks in Hannover, summer time included, and the days of the timetable
	for ( const hour of [ 0, 3.5, 12, 23.5 ] ) for ( const day of [ 1, 86, 87, 88, 172, 303, 304, 346, 347, 365 ] ) { const t = moment( { hour, day } ); check( clock( t ) === showHour( hour ).replace( ':', '.' ) || day === 87 && hour === 2.5, `Sun: the clocks say ${ clock( t ) } instead of ${ showHour( hour ) } on day ${ day }` ); check( t >= Date.UTC( 2026, 11, 12, 22 ) && t < Date.UTC( 2027, 11, 13 ), `Sun: day ${ day } is not in the timetable` ); }
	check( kind( Math.floor( local( moment( SUN.usual ) ) / 864e5 ) * 864e5 ) === 'week' && kind( Math.floor( local( moment( { hour: 12, day: 359 } ) ) / 864e5 ) * 864e5 ) === 'sun', 'Sun: wrong kind of day' );
	check( showDay( 172 ) === '21 June' && showDay( 1 ) === '1 January' && showDay( 365 ) === '31 December' && showHour( 24 ) === '24:00' && showHour( 9.5 ) === '9:30' && showLat( - 34 ) === '34° S', 'Sun: wrong labels' );

}
