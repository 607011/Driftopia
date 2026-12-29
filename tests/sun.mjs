// Where the sun stands (sun.js), checked against almanacs, and the tables that make light of it.
import { SUN, along, dateIn, dayOf, moment, monday, rise, showDate, showHour, showLat, sunlight, weeksIn } from '../js/sun.js';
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
	// Calendar weeks: always a Monday, one after the other across all years, week 1 with 4 January
	for ( let y = 2024; y < 2060; y ++ ) {

		const n = weeksIn( y ), first = monday( 1, y );
		check( ( n === 52 || n === 53 ) && first <= Date.UTC( y, 0, 4 ) && first > Date.UTC( y, 0, 4 ) - 7 * 864e5, `Sun: week 1 of ${ y } starts at the wrong time` );
		for ( let w = 1; w <= n; w ++ ) if ( new Date( monday( w, y ) ).getUTCDay() !== 1 || ! ( dayOf( monday( w, y ) ) >= 1 && dayOf( monday( w, y ) ) <= 366 ) ) check( false, `Sun: week ${ w } of ${ y } does not start on a Monday` );

	}

	check( weeksIn( 2026 ) === 53 && weeksIn( 2027 ) === 52 && showDate( monday( 25, 2027 ) ) === 'Mon 21 June' && showDate( monday( 1, 2026 ) ) === 'Mon 29 December' && dayOf( monday( 25, 2027 ) ) === SUN.usual.day, 'Sun: wrong calendar weeks' );
	// The weekday of today, whatever the week
	for ( let i = 0; i < 400; i += 3 ) { const now = new Date( 2026, 5, i, 13 ), d = new Date( dateIn( 1 + i % 52, now ) ); check( d.getUTCDay() === now.getDay() && d >= monday( 1 + i % 52, now.getFullYear() ) && d - monday( 1 + i % 52, now.getFullYear() ) < 7 * 864e5, `Sun: ${ d.toUTCString() } on ${ now }` ); }
	// The clocks in Hannover, summer time included, and holidays on a Monday
	for ( const hour of [ 0, 3.5, 12, 23.5 ] ) for ( const y of [ 2026, 2027 ] ) for ( let w = 1; w <= weeksIn( y ); w ++ ) { const t = moment( { hour, date: monday( w, y ) } ); check( clock( t ) === showHour( hour ).replace( ':', '.' ), `Sun: the clocks say ${ clock( t ) } instead of ${ showHour( hour ) } in week ${ w }` ); }
	check( kind( monday( 25, 2027 ) ) === 'week' && kind( monday( 13, 2027 ) ) === 'sun', 'Sun: wrong kind of day' );
	check( showHour( 24 ) === '24:00' && showHour( 9.5 ) === '9:30' && showLat( - 34 ) === '34° S', 'Sun: wrong labels' );

}
