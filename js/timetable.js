// The real timetable of the trams through Butter Biscuit City, as of 13 December 2026 (ÜSTRA, lines 10, 12 and 17),
// and the clock of Hannover that goes with it, whatever the clock of the player says. Without graphics.

const CENTRE = [ 373, - 168 ], CENTRE_ = [ 380, - 168 ], WEST = [ - 609, 128 ], WEST_ = [ - 611, 131 ], SOUTH = [ 42, 437 ], SOUTH_ = [ 45, 441 ], DEPOT = [ - 316, - 336 ], DEPOT_ = [ - 451, - 307 ];   // with _ the other track

// from, till: where the tram enters and leaves the map. at: min to every stop there, times: when it sets off, by kind of day.
// '6.02-20.47/15+5' is from 6.02 to 20.47 every 15 min, all of it 5 min later. After midnight it goes on with 24.
// calm: only in nights without night service, night: only in those with it (after Friday and Saturday)
export const LINES = [
	{ line: 10, to: 'Ahlem', from: CENTRE, till: WEST, at: { Goetheplatz: 5, Glocksee: 6 },
		week: '4.03-5.48/15 5.54 6.02-20.47/15 6.09-20.39/15 21.03-25.03/15', sat: '4.33-8.48/15 8.58-20.18/10 20.33-25.03/15', sun: '5.18-8.48/15 8.58-20.18/10 20.33-25.03/15' },
	{ line: 10, to: 'Depot', from: CENTRE, till: DEPOT, at: { Goetheplatz: 5, Glocksee: 6, 'Glocksee/Betriebshof': 8 }, week: '20.54' },
	{ line: 10, to: 'Ahlem', from: DEPOT_, till: WEST, at: { 'Glocksee/Betriebshof': 0 }, week: '3.40-3.55/15 5.18-5.48/15', sat: '3.40-4.10/15', sun: '4.40-5.10/15' },
	{ line: 10, to: 'Main Station', from: WEST_, till: CENTRE_, at: { Glocksee: 0, Goetheplatz: 1 },
		week: '4.05-5.35/15+12 5.43-20.28/15+13 5.50-20.20/15+13 20.35-24.35/15+12', sat: '4.05-8.20/15+12 8.30-20.20/10+13 20.35-24.35/15+12', sun: '4.50-8.20/15+12 8.30-20.20/10+13 20.35-24.35/15+12' },
	{ line: 10, to: 'Depot', from: WEST_, till: DEPOT, at: { 'Glocksee/Betriebshof': 12 }, week: '20.43-21.13/15 25.03-25.33/15', sat: '25.03-25.33/15', sun: '25.03-25.33/15', calm: '24.48' },
	{ line: 10, to: 'Main Station', from: DEPOT_, till: CENTRE_, at: { 'Glocksee/Betriebshof': 0, Glocksee: 1, Goetheplatz: 2 }, week: '3.46-4.01/15 5.40' },
	{ line: 17, to: 'Wallensteinstr.', from: CENTRE, till: SOUTH, at: { Goetheplatz: 5, 'Humboldtstraße': 6 }, week: '6.12 6.31 6.51-20.11/20 20.29', sat: '12.11-18.51/20' },
	{ line: 17, to: 'Glocksee', from: CENTRE, till: DEPOT, at: { Goetheplatz: 5, Glocksee: 6 }, week: '20.51', sat: '19.11' },
	{ line: 17, to: 'Wallensteinstr.', from: DEPOT_, till: SOUTH, at: { Glocksee: 0, 'Humboldtstraße': 1 }, week: '5.35 5.55', sat: '11.34 11.56' },
	{ line: 17, to: 'Main Station', from: SOUTH_, till: CENTRE_, at: { 'Humboldtstraße': 11, Goetheplatz: 12 }, week: '5.58-19.58/20 20.20', sat: '11.57 12.18-18.38/20' },
	{ line: 17, to: 'Glocksee', from: SOUTH_, till: DEPOT, at: { 'Humboldtstraße': 11, Glocksee: 13 }, week: '20.38 20.57', sat: '18.58 19.18' },
	{ line: 17, to: 'Main Station', from: DEPOT_, till: CENTRE_, at: { Glocksee: 0, Goetheplatz: 1 }, week: '5.53', sat: '11.48' },
	{ line: 12, to: 'Ahlem', from: SOUTH_, till: WEST, at: { 'Humboldtstraße': 0, Glocksee: 2 }, night: '25.23-28.23/60' },
	{ line: 12, to: 'Main Station', from: WEST_, till: SOUTH, at: { Glocksee: 0, 'Humboldtstraße': 1 }, night: '25.00-28.00/60' },
];

// Minutes since midnight
export function minutes( text = '' ) {

	return text.split( ' ' ).filter( Boolean ).flatMap( ( part ) => {

		const [ , h, m, , H, M, every, plus ] = part.match( /^(\d+)\.(\d+)(-(\d+)\.(\d+)\/(\d+))?(?:\+(\d+))?$/ ), a = h * 60 + + m, b = every ? H * 60 + + M : a, out = [];
		for ( let t = a; t <= b; t += + every || 1 ) out.push( t + ( + plus || 0 ) );
		return out;

	} ).sort( ( a, b ) => a - b );

}

const HOUR = 3600e3, DAY = 24 * HOUR;
const berlin = new Intl.DateTimeFormat( 'en-GB', { timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' } );

// The time in Hannover as if it were UTC, so that the getUTC… functions tell it
export function local( now ) { const p = Object.fromEntries( berlin.formatToParts( now ).map( ( q ) => [ q.type, + q.value ] ) ); return Date.UTC( p.year, p.month - 1, p.day, p.hour, p.minute, p.second ); }

// '7.05' for a moment
export function clock( now ) { const d = new Date( local( now ) ); return `${ d.getUTCHours() }.${ String( d.getUTCMinutes() ).padStart( 2, '0' ) }`; }

// 'week', 'sat' or 'sun' for a day given as midnight UTC, with the holidays of Lower Saxony. Christmas Eve and New Year's
// Eve have timetables of their own, here they are like Saturdays
export function kind( day ) {

	const d = new Date( day ), y = d.getUTCFullYear(), md = ( d.getUTCMonth() + 1 ) * 100 + d.getUTCDate(), week = d.getUTCDay();
	// Easter Sunday (Gauss, as put by Meeus)
	const a = y % 19, b = y / 100 | 0, c = y % 100, h = ( 19 * a + b - ( b >> 2 ) - ( ( b - ( ( b + 8 ) / 25 | 0 ) + 1 ) / 3 | 0 ) + 15 ) % 30, l = ( 32 + 2 * ( b % 4 ) + 2 * ( c >> 2 ) - h - c % 4 ) % 7, n = h + l - 7 * ( ( a + 11 * h + 22 * l ) / 451 | 0 ) + 114;
	const easter = ( day - Date.UTC( y, ( n / 31 | 0 ) - 1, n % 31 + 1 ) ) / DAY;
	if ( week === 0 || [ 101, 501, 1003, 1031, 1225, 1226 ].includes( md ) || [ - 2, 1, 39, 50 ].includes( easter ) ) return 'sun';
	return week === 6 || md === 1224 || md === 1231 ? 'sat' : 'week';

}

// All departures of a line from the day before until the day after, in ms like Date.now(). Days are counted from noon,
// so nothing gets lost when the clocks change
export function departures( line, now ) {

	const today = Math.floor( local( now ) / DAY ) * DAY, out = [];
	for ( const day of [ today - DAY, today, today + DAY ] ) {

		const night = [ 5, 6 ].includes( new Date( day ).getUTCDay() ), noon = day + DAY / 2, zero = noon - ( local( noon ) - noon ) - DAY / 2;
		for ( const text of [ line[ kind( day ) ], night ? line.night : line.calm ] ) for ( const m of minutes( text ) ) out.push( zero + m * 60e3 );

	}

	return out.sort( ( a, b ) => a - b );

}

// When to work them out again: at the next midnight in Hannover
export function midnight( now ) { return now + DAY - local( now ) % DAY; }
