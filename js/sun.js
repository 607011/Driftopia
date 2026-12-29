// Where the sun stands, by time, calendar week and latitude (sliders in the settings), and how much light is left.
// The hour is that of the sun: at 12 it is at its highest, everywhere and all year. Without graphics, see daylight.js.
import { local } from './timetable.js';

export const SUN = {
	usual: { hour: 12, week: 25, day: 172, lat: 52 },   // noon on 21 June in Hannover. The day is for whoever has no week
	tilt: 23.44,          // degrees, the axis of the earth
	least: 3,             // degrees: no shadows from any lower than this, they would never end
	moon: [ 32, 55, - 26 ],   // where its light comes from
	// By the height of the sun in degrees: [ height, value, … ]
	shine: [ - 1, 0, 2, 0.5, 8, 0.85, 20, 1 ],              // the sun itself
	sky: [ - 9, 0, - 4, 0.22, 0, 0.5, 10, 0.8, 30, 1 ],     // light from all sides
	warm: [ - 9, 0, - 5, 0.6, - 2, 1, 3, 1, 12, 0.35, 25, 0 ],   // how orange everything is
	dark: [ - 10, 1, - 7, 0.8, - 3, 0.35, 1, 0 ],           // how much of a night it is
};

const RAD = Math.PI / 180, DAYS = 365;
const PLACES = [ [ 90, 'the North Pole' ], [ 78, 'Longyearbyen' ], [ 70, 'Tromsø' ], [ 64, 'Reykjavík' ], [ 60, 'Helsinki' ], [ 56, 'Edinburgh' ], [ 52, 'Hannover' ], [ 49, 'Paris' ], [ 45, 'Venice' ], [ 41, 'New York' ], [ 36, 'Tokyo' ], [ 30, 'Cairo' ], [ 26, 'Miami' ], [ 19, 'Mexico City' ], [ 14, 'Bangkok' ], [ 6, 'Bogotá' ], [ 1, 'Singapore' ], [ - 1, 'Nairobi' ], [ - 12, 'Lima' ], [ - 23, 'Rio de Janeiro' ], [ - 34, 'Sydney' ], [ - 41, 'Wellington' ], [ - 55, 'Ushuaia' ], [ - 78, 'McMurdo' ], [ - 90, 'the South Pole' ] ];

// Straight lines between the points of a table
export function along( table, v ) {

	if ( v <= table[ 0 ] ) return table[ 1 ];
	for ( let i = 2; i < table.length; i += 2 ) if ( v < table[ i ] ) return table[ i - 1 ] + ( table[ i + 1 ] - table[ i - 1 ] ) * ( v - table[ i - 2 ] ) / ( table[ i ] - table[ i - 2 ] );
	return table.at( - 1 );

}

const lean = ( day ) => SUN.tilt * RAD * Math.sin( 2 * Math.PI * ( day - 81 ) / DAYS );

// day: 1 is 1 January. x is east, z is south. Returns the direction of the sun, high in degrees, the light by the tables
// above, night: do the headlights have to be on? That is also what decides which best times a run counts for
export function sunlight( { hour, day, lat } ) {

	const d = lean( day ), w = ( hour - 12 ) * 15 * RAD, p = lat * RAD, up = Math.sin( p ) * Math.sin( d ) + Math.cos( p ) * Math.cos( d ) * Math.cos( w ), high = Math.asin( Math.max( - 1, Math.min( 1, up ) ) ) / RAD;
	return { x: - Math.cos( d ) * Math.sin( w ), y: up, z: Math.sin( p ) * Math.cos( d ) * Math.cos( w ) - Math.cos( p ) * Math.sin( d ), high, night: high < 0, ...Object.fromEntries( [ 'shine', 'sky', 'warm', 'dark' ].map( ( k ) => [ k, along( SUN[ k ], high ) ] ) ) };

}

// Hours of sunrise and sunset, null if it does not rise at all or never sets
export function rise( { day, lat } ) {

	const c = - Math.tan( Math.max( - 89.9, Math.min( 89.9, lat ) ) * RAD ) * Math.tan( lean( day ) );
	return Math.abs( c ) > 1 ? null : [ 12 - Math.acos( c ) / RAD / 15, 12 + Math.acos( c ) / RAD / 15 ];

}

// Calendar weeks as in Germany and ISO 8601: week 1 is the one with 4 January in it. The Monday of a week, as midnight UTC
export function monday( week, year = new Date().getFullYear() ) {

	const d = Date.UTC( year, 0, 4 );
	return d + ( ( week - 1 ) * 7 - ( new Date( d ).getUTCDay() + 6 ) % 7 ) * 864e5;

}

// The day of this week that has the weekday of today, as midnight UTC, in the running year
export const dateIn = ( week, now = new Date() ) => monday( week, now.getFullYear() ) + ( now.getDay() + 6 ) % 7 * 864e5;
export const weeksIn = ( year = new Date().getFullYear() ) => Math.round( ( monday( 1, year + 1 ) - monday( 1, year ) ) / 6048e5 );   // 52 or 53
export const dayOf = ( date ) => ( date - Date.UTC( new Date( date ).getUTCFullYear(), 0, 1 ) ) / 864e5 + 1;

// The moment in ms at which the clocks in Hannover say this. date: midnight UTC
export function moment( { hour, date } ) {

	const want = date + hour * 3600e3;
	let t = want;
	for ( let i = 0; i < 2; i ++ ) t += want - local( t );
	return t;

}

export const showHour = ( h ) => `${ Math.floor( Math.round( h * 60 ) / 60 ) }:${ String( Math.round( h * 60 ) % 60 ).padStart( 2, '0' ) }`;
export const showDate = ( date ) => new Intl.DateTimeFormat( 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' } ).format( date );
export const showWeek = ( week, now ) => `${ week } (${ showDate( dateIn( week, now ) ) })`;
export const showLat = ( lat ) => lat ? `${ Math.abs( lat ) }° ${ lat > 0 ? 'N' : 'S' }` : 'Equator';
export function placeAt( lat ) { return PLACES.reduce( ( a, b ) => Math.abs( b[ 0 ] - lat ) < Math.abs( a[ 0 ] - lat ) ? b : a )[ 1 ]; }
