// Badges for special feats, single player only. Each one is won once per player and is
// kept with vehicle and date. The rules (Badges) know no page, so that the test driver
// can check them; BadgeCase shows the announcement and the display case.
import { STEP } from './car.js';
import { FAR, SQUEEZE, TRACKS } from './track.js';
import { STYLE } from './style.js';
import { under } from './rumble.js';

const TONES = { air: '#3ad8ff', drift: '#ff3fa4', reverse: '#a8f03a', donut: '#ff9a3c', speed: '#ff5a6e', clean: '#fff6fb', ring: '#5fce5a', scrape: '#ffd84a', silly: '#c79bff', chase: '#6f8cff' };
export const DELAY = 30;   // s a tram has to be held up
export const ESCAPES = [ 1, 2, 3, 5, 8, 13, 21, 34 ];   // min on the run from the police, Fibonacci
export const POSTS = { time: 60, lamps: 20, signs: [ 8, 16 ], hot: 5, pause: 3 };   // s, so many within, lamps on one tank of nitro, s the nitro may be off in between
export const STEALTH = 120;   // s in one place unseen by them, see lurk in hunt.js

// mark: text on the medal. any: also with a custom setup. secret: hint only once won
// The ids are stored in the browser: never rename them.
export const BADGES = [
	{ id: 'license', tone: 'ring', mark: 'L', name: 'Driver\'s License', hint: 'Complete the tutorial', any: true },
	{ id: 'air1', tone: 'air', mark: '1 s', name: 'Lift-Off', hint: 'Fly for 1 second' },
	{ id: 'air2', tone: 'air', mark: '2 s', name: 'Frequent Flyer', hint: 'Fly for 2 seconds' },
	{ id: 'air3', tone: 'air', mark: '3 s', name: 'Cabin Crew', hint: 'Fly for 3 seconds. Save your nitro for the ski jump' },
	{ id: 'air5', tone: 'air', mark: '5 s', name: 'Sugar Orbit', hint: 'Fly for 5 seconds. Gravity? There is a slider for that in the garage', any: true },
	{ id: 'drift1', tone: 'drift', mark: '1 s', name: 'Little Slip', hint: 'Drift for 1 second' },
	{ id: 'drift2', tone: 'drift', mark: '2 s', name: 'Sideways', hint: 'Drift for 2 seconds' },
	{ id: 'drift5', tone: 'drift', mark: '5 s', name: 'Smooth Caramel', hint: 'Drift for 5 seconds' },
	{ id: 'drift10', tone: 'drift', mark: '10 s', name: 'Eternal Slide', hint: 'Drift for 10 seconds without a break' },
	{ id: 'curbdrift', tone: 'drift', mark: '▞', name: 'Curb Drifter', hint: 'Drift for 2 seconds without taking your wheels off the striped curb' },
	{ id: 'driftloot1', tone: 'drift', mark: '1¢', name: 'Sticky Fingers', hint: 'Grab a coin or power-up while drifting. The Green Hell is full of them' },
	{ id: 'driftloot2', tone: 'drift', mark: '2¢', name: 'Sideways Shopper', hint: 'Grab 2 coins or power-ups in a single drift' },
	{ id: 'driftloot5', tone: 'drift', mark: '5¢', name: 'Drift-Thru', hint: 'Grab 5 coins or power-ups in a single drift' },
	{ id: 'revlap', tone: 'reverse', mark: 'R', name: 'Rear View', hint: 'A whole lap in reverse gear. Turn round before the line' },
	{ id: 'revhill', tone: 'reverse', mark: 'R↑', name: 'Tail First', hint: 'A whole hill climb in reverse gear' },
	{ id: 'donut3', tone: 'donut', mark: '×3', name: 'Baker\'s Boy', hint: '3 donuts in a row' },
	{ id: 'donut5', tone: 'donut', mark: '×5', name: 'Baker', hint: '5 donuts in a row' },
	{ id: 'donut10', tone: 'donut', mark: '×10', name: 'Donut Factory', hint: '10 donuts in a row' },
	{ id: 'donutrock', tone: 'donut', mark: '◎', name: 'Rock Hugger', hint: 'A razor-sharp donut around the rock' },
	{ id: 'donuthot', tone: 'donut', mark: 'N₂O', name: 'Deep-Fried', hint: 'A whole donut on nitro' },
	{ id: 'donutback', tone: 'donut', mark: 'R◎', name: 'Inside-Out Donut', hint: 'A whole donut in reverse gear. Trailers may be pushed along sideways' },
	{ id: 'spin360', tone: 'donut', mark: '360°', name: 'Straight Round the Bend', hint: 'Spin all the way round on nitro while sliding on almost straight ahead. A donut is something else! Takes realistic physics and a lot of speed', any: true },
	{ id: 'speed300', tone: 'speed', mark: '300', name: 'Sugar Rush', hint: 'Reach 300 km/h' },
	{ id: 'speed400', tone: 'speed', mark: '400', name: 'Tooth Rattler', hint: 'Reach 400 km/h' },
	{ id: 'speed450', tone: 'speed', mark: '450', name: 'Melting Point', hint: 'Reach 450 km/h. Coins make you faster' },
	{ id: 'nitrostart', tone: 'speed', mark: 'N₂↑', name: 'Shaken, Then Stirred', hint: 'Cross the start line on nitro' },
	{ id: 'nitrofinish', tone: 'speed', mark: 'N₂!', name: 'Photo Finish', hint: 'Cross the finish line on nitro' },
	{ id: 'busflash', tone: 'speed', mark: 'BUS', name: 'Express Service', hint: 'Get fined by a speed camera in the Citrus Bus' },
	{ id: 'clean', tone: 'clean', mark: '✓', name: 'Spotless', hint: 'A lap or climb without touching a rail or block' },
	{ id: 'nobrake', tone: 'clean', mark: 'GO', name: 'Brakes? What Brakes?', hint: 'A lap or climb without braking. Ovals are too easy' },
	{ id: 'peak', tone: 'clean', mark: '▲', name: 'Head for Heights', hint: 'Climb Pikes Peak without falling off' },
	{ id: 'allgates', tone: 'clean', mark: '⚑', name: 'Never Missed a Gate', hint: 'Every gate of the Sugar Slopes in one run' },
	{ id: 'limbo', tone: 'drift', mark: '⟂', name: 'Limbo Lord', hint: 'Drift sideways under every lorry of the Gymkhana in one run' },
	{ id: 'parkback', tone: 'reverse', mark: 'P', name: 'Valet Service', hint: 'Park in reverse in a marked bay of the Gymkhana, perfect fit' },
	{ id: 'parkside', tone: 'drift', mark: 'P!', name: 'Parking Is Such Sweet Sorrow', hint: 'Drift sideways into a marked bay of the Gymkhana and stop there' },
	{ id: 'soot', tone: 'reverse', mark: 'P↓', name: 'Rückwärts eingeparkt', hint: 'Park in reverse under the sign in the city that forbids it. Think of the poor wall! Looking back while you do it (d-pad down) pays double', any: true },
	{ id: 'gatecrash', tone: 'silly', mark: '⚡', name: 'Gatecrasher', hint: 'Tear the gate in the far corner of the airport off its hinges' },
	{ id: 'goal', tone: 'ring', mark: '⚽', name: 'Top Scorer', hint: 'Score a goal on the football pitch behind the gate' },
	{ id: 'salami', tone: 'ring', mark: '?!', name: 'Secret Ingredient', hint: 'Found the hollow salami', any: true, secret: true },
	{ id: 'coins', tone: 'ring', mark: '¢', name: 'Piggy Bank', hint: 'Every coin of the Green Hell in one lap' },
	{ id: 'forks', tone: 'ring', mark: 'Y', name: 'Pathfinder', hint: 'Drive all three side roads of the Green Hell' },
	{ id: 'karussell', tone: 'ring', mark: '↻', name: 'Merry-Go-Round', hint: 'Drift all the way round the Karussell' },
	{ id: 'escape1', tone: 'chase', mark: '1\'', name: 'Flight Risk', hint: 'Stay on the run from the police for 1 minute. Dawdling below 50 km/h does not count' },
	{ id: 'escape2', tone: 'chase', mark: '2\'', name: 'Person of Interest', hint: 'Stay on the run from the police for 2 minutes' },
	{ id: 'escape3', tone: 'chase', mark: '3\'', name: 'Sugar Fugitive', hint: 'Stay on the run from the police for 3 minutes' },
	{ id: 'escape5', tone: 'chase', mark: '5\'', name: 'Usual Suspect', hint: 'Stay on the run from the police for 5 minutes' },
	{ id: 'escape8', tone: 'chase', mark: '8\'', name: 'Public Enemy', hint: 'Stay on the run from the police for 8 minutes' },
	{ id: 'escape13', tone: 'chase', mark: '13\'', name: 'Lucky for Some', hint: 'Stay on the run from the police for 13 minutes' },
	{ id: 'escape21', tone: 'chase', mark: '21\'', name: 'Most Wanted', hint: 'Stay on the run from the police for 21 minutes' },
	{ id: 'escape34', tone: 'chase', mark: '34\'', name: 'The One That Got Away', hint: 'Stay on the run from the police for 34 minutes' },
	{ id: 'stealth', tone: 'chase', mark: 'Zz', name: 'Stealth Mode', hint: 'Lie low from the police in one place for 2 minutes without being seen. Park there and somebody will call them, so keep rolling' },
	{ id: 'fog1', tone: 'chase', mark: '1 s', name: 'Patchy Fog', hint: 'Drive through the fog of a candle on nitro for 1 second. Turn round and take your own trail' },
	{ id: 'fog2', tone: 'chase', mark: '2 s', name: 'Pea Soup', hint: 'Drive through the fog of a candle on nitro for 2 seconds in one go' },
	{ id: 'fog3', tone: 'chase', mark: '3 s', name: 'Fog of War', hint: 'Drive through the fog of a candle on nitro for 3 seconds in one go. Small tanks need a refill from the stack on the way' },
	{ id: 'lamps5', tone: 'chase', mark: '5×', name: 'One-Tank Blackout', hint: 'Run down 5 street lamps of the city, all of them on nitro and with a single tank. A big tank helps' },
	{ id: 'lamps20', tone: 'chase', mark: '20×', name: 'Dark Ages', hint: 'Run down 20 street lamps of the city within a minute' },
	{ id: 'signs8', tone: 'chase', mark: '8×', name: 'Sign Language', hint: 'Run down 8 "no entry" signs of the city within a minute' },
	{ id: 'signs16', tone: 'chase', mark: '16×', name: 'No Entry? No Problem!', hint: 'Run down 16 "no entry" signs of the city within a minute. You will need a plan' },
	// One for every city, see explore.js
	...Object.entries( TRACKS ).filter( ( [ , t ] ) => t.city ).map( ( [ id, t ] ) => ( { id: 'explore.' + id, area: id, tone: 'chase', mark: '▦', name: `Explored all of ${ t.name }`, hint: 'Drive through every square of it with the police on your heels. As many chases as you like, the map remembers' } ) ),
	{ id: 'scrape100', tone: 'scrape', mark: '100m', name: 'Chipped Paint', hint: 'Scrape along the rail for 100 m in one go' },
	{ id: 'scrape200', tone: 'scrape', mark: '200m', name: 'Wall Hugger', hint: 'Scrape along the rail for 200 m in one go' },
	{ id: 'scrape500', tone: 'scrape', mark: '500m', name: 'Cheese Grater', hint: 'Scrape along the rail for 500 m in one go. Who needs doors?' },
	{ id: 'revflash', tone: 'silly', mark: 'R*', name: 'Wrong Profile', hint: 'Get flashed by a speed camera in reverse gear', any: true },
	{ id: 'air180', tone: 'air', mark: '180°', name: 'About Face', hint: 'Turn half way round in mid-air and land dry. Steering does nothing up there, so take the spin with you from the ramp. Realistic physics only', any: true },
	{ id: 'airflash', tone: 'silly', mark: '↑*', name: 'In-Flight Photo', hint: 'Get flashed by a speed camera in mid-air', any: true },
	{ id: 'fines', tone: 'silly', mark: '100', name: 'Lollipop Debt', hint: '100 lollipops in fines', any: true, secret: true },
	{ id: 'needle', tone: 'speed', mark: '200', name: 'Eye of the Needle', hint: 'Over 200 mph (322 km/h) all the way through a squeeze of Jawbreaker Alley' },
	{ id: 'lakes', tone: 'air', mark: '≈', name: 'Flying Fish', hint: 'Fly across both lakes of Soda Springs in one lap' },
	{ id: 'falls', tone: 'silly', mark: '×10', name: 'Gravity Tester', hint: 'Fell off 10 times', any: true, secret: true },
	{ id: 'nightbus', tone: 'silly', mark: 'N1', name: 'Night Bus', hint: 'Up Ice Peak by night in the Citrus Bus', any: true, secret: true },
	{ id: 'delay', tone: 'silly', mark: `+${ DELAY }`, name: 'Verzögerung im Betriebsablauf', hint: `Bring a tram to a standstill for more than ${ DELAY } seconds in one go. We apologise for any inconvenience`, any: true },
	{ id: 'truth', tone: 'silly', mark: '●●', name: 'Bitter Truth', hint: 'Put on the sunglasses and read what the giant sign really says, for 5 seconds', any: true, secret: true },
	{ id: 'orgone', tone: 'silly', mark: '∞', name: 'Perpetuum Mobile', hint: 'Energy is all around you. So look all around you, quickly, in something fast that hums', any: true, secret: true },
	{ id: 'maze', tone: 'chase', mark: '×7', name: 'Smart Cookie', hint: 'Every golden butter biscuit of the Ihme-Zentrum in a single run', any: true, secret: true },
	{ id: 'slowphoto', tone: 'silly', mark: '<50', name: 'Say Cheese', hint: 'Speed camera photo at less than 50 km/h', any: true, secret: true },
];

// turn: rad. course: rad the direction of travel may change meanwhile. hot: share of the time on nitro. time: s at most
const SPIN = { turn: Math.PI * 2, course: Math.PI / 2, hot: 1 / 3, slow: 50 / 9, time: 5 };
const FLIP = { turn: Math.PI, dry: 1 };   // rad in the air, s after the landing without falling into anything
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const WHEELS = { tx: 0.55, tz: 0.65 };   // the same for all vehicles, so that the badge is equally hard
const CURVE = [ 2010, 2034 ];   // the Karussell itself, m along the Green Hell

export class Badges {

	// store: get( key ) and set( key, value ). on( badge ) is called for every new one
	constructor( store, on = () => {} ) {

		Object.assign( this, { store, on, got: {}, count: { fines: 0, falls: 0, forks: [], fields: {} } } );
		try {

			const d = JSON.parse( store.get( 'badges' ) );
			if ( d?.got ) this.got = d.got;
			for ( const k of [ 'fines', 'falls' ] ) if ( isFinite( d?.count?.[ k ] ) ) this.count[ k ] = d.count[ k ];
			if ( Array.isArray( d?.count?.forks ) ) this.count.forks = d.count.forks;
			for ( const [ k, f ] of Object.entries( d?.count?.fields || {} ) ) if ( Array.isArray( f?.seen ) && isFinite( f.of ) ) this.count.fields[ k ] = f;

		} catch { /* start afresh */ }

		this.reset();

	}

	save() { this.store.set( 'badges', JSON.stringify( { got: this.got, count: this.count } ) ); }

	// ctx: { vehicle, custom, shocked, track, night }, set by main.js. shocked: sugar shock (shock.js) or free energy (orgone.js), no badges at all
	win( id ) {

		const b = BADGES.find( ( q ) => q.id === id );
		if ( this.got[ id ] || this.ctx?.shocked || ( this.ctx?.custom && ! b.any ) ) return;
		this.got[ id ] = { vehicle: this.ctx?.vehicle, time: Date.now() };
		this.save();
		this.on( b );

	}

	reset() { this.whirl = []; this.flight = null; this.posts = { t: 0, burnt: 0, off: 0, lamps: [], signs: [], hot: [] }; this.drift = this.gap = this.curb = this.offCurb = this.scrape = this.picked = 0; this.newLap(); }
	newLap() { Object.assign( this, { touched: false, braked: false, forward: false, fell: false, round: null, flown: new Set(), over: null, tight: null } ); }

	// Once round its own axis while sliding on, in every mode. whirl: { yaw, course, hot } summed up, one per step.
	// Not after oil, that would be too easy
	spin( car ) {

		const W = this.whirl, last = W.at( - 1 ), yaw = car.yaw, way = Math.atan2( car.vx, car.vz ), t = car.touching;
		if ( ! car.grounded || car.falling || car.twirl || car.speed < SPIN.slow || t.rail || t.block || t.rock ) { W.length = 0; return; }
		W.push( { yaw: last ? last.yaw + wrap( yaw - this.yaw ) : 0, course: last ? last.course + wrap( way - this.way ) : 0, hot: ( last?.hot || 0 ) + ( car.boost ? 1 : 0 ) } );
		this.yaw = yaw; this.way = way;
		if ( W.length > SPIN.time / STEP ) W.shift();
		const now = W.at( - 1 );
		let i = W.length - 1, from = now.course, to = now.course;
		if ( ! car.boost && ! last?.hot ) return;
		while ( i >= 0 && Math.abs( now.yaw - W[ i ].yaw ) < SPIN.turn ) { from = Math.min( from, W[ i ].course ); to = Math.max( to, W[ i ].course ); i --; }
		if ( i >= 0 && to - from <= SPIN.course && now.hot - W[ i ].hot >= SPIN.hot * ( W.length - 1 - i ) ) this.win( 'spin360' );

	}

	// Every physics step of a timed run, after style.step
	step( car, input, style ) {

		const { track } = car, s = car.where.s, kmh = car.speed * 9;

		if ( car.landed && car.where.road && ! car.falling ) for ( const t of [ 1, 2, 3, 5 ] ) if ( car.landed >= t ) this.win( 'air' + t );

		// Counted here and not in style.js, which credits a drift in the spiral every few seconds
		if ( style.sliding ) { this.drift += STEP; this.gap = 0; for ( const t of [ 1, 2, 5, 10 ] ) if ( this.drift >= t ) this.win( 'drift' + t ); }
		else if ( this.drift && ( this.gap += STEP ) > STYLE.driftGrace ) this.drift = 0;
		// At least one wheel on the curb all the time; a hop between two stripes is forgiven
		if ( ! this.drift ) this.curb = 0;
		else if ( style.sliding && under( car, WHEELS ) === 'kerb' ) { this.curb += STEP; this.offCurb = 0; if ( this.curb >= 2 ) this.win( 'curbdrift' ); }
		else if ( ( this.offCurb += STEP ) > 0.15 ) this.curb = 0;
		// Loot of a single drift, from a second on, so that a mere twitch does not count
		if ( ! this.drift ) this.picked = 0;
		else if ( style.sliding && this.drift >= 1 ) for ( const n of [ 1, 2, 5 ] ) if ( this.picked >= n ) this.win( 'driftloot' + n );

		if ( car.where.road && ! car.falling ) for ( const v of [ 300, 400, 450 ] ) if ( kmh >= v ) this.win( 'speed' + v );

		const t = car.touching;
		if ( t.rail || t.block || t.rock ) this.touched = true;
		// Metres on the rail; style.js decides when a scrape is over and forgives short hops
		if ( ! style.scrape ) this.scrape = 0;
		else if ( t.rail ) { this.scrape += car.speed * STEP; for ( const m of [ 100, 200, 500 ] ) if ( this.scrape >= m ) this.win( 'scrape' + m ); }
		if ( input.z < 0 ) this.braked = true;
		// Reverse gear only: no throttle, no nitro, no rolling forwards
		if ( input.z > 0 || car.boost || car.vx * Math.sin( car.yaw ) + car.vz * Math.cos( car.yaw ) > 1 ) this.forward = true;
		if ( car.event === 'fall' ) { this.fell = true; this.count.falls ++; this.save(); if ( this.count.falls >= 10 ) this.win( 'falls' ); }

		// Squeezes: the slowest moment between both ends counts, and only when driven through from the start
		const tight = car.where.half < SQUEEZE / 2 + 0.1;
		if ( tight && car.event !== 'respawn' ) this.tight = Math.min( this.tight ?? ( this.wide ? kmh : 0 ), kmh );
		else { if ( this.tight >= 322 && ! car.event ) this.win( 'needle' ); this.tight = null; }
		this.wide = ! tight && car.event !== 'respawn';

		// Lakes: from one bank to the other without the pier
		const lake = track.lakes?.find( ( w ) => s > w.s0 && s < w.s1 );
		if ( lake ) { if ( this.over?.lake !== lake ) this.over = { lake, dry: true }; if ( car.grounded || car.sunk ) this.over.dry = false; }
		else if ( this.over ) { if ( this.over.dry && s > this.over.lake.s1 ) { this.flown.add( this.over.lake ); if ( this.flown.size === track.lakes.length ) this.win( 'lakes' ); } this.over = null; }

		if ( ! track.branches.length ) return;
		const side = track.branches[ Math.round( s / FAR ) - 1 ];
		if ( side?.def.secret ) { if ( Math.abs( car.where.side ) < car.where.half + 1 && ( s - side.base ) / side.len > 0.6 ) this.win( 'salami' ); }
		if ( track.def.spice || track.def.water ) return;   // the rest is about the Green Hell
		// Only in the middle: at the junctions the roads overlap and the car may count as being on either
		const n = Math.round( s / FAR ) - 1, B = track.branches[ n ];
		if ( B && Math.abs( ( s - B.base ) / B.len - 0.5 ) < 0.1 && ! this.count.forks.includes( n ) ) { this.count.forks.push( n ); this.save(); }
		if ( this.count.forks.length >= track.branches.length ) this.win( 'forks' );
		this.total ??= new Map();
		if ( ! this.total.has( track ) ) this.total.set( track, ( track.def.loot || [] ).reduce( ( a, l ) => a + ( l.kind === 'coin' ? l.count || 1 : 0 ), 0 ) );
		if ( car.coins >= this.total.get( track ) ) this.win( 'coins' );
		if ( s < CURVE[ 0 ] || s > CURVE[ 1 ] + 20 ) this.round = null;
		else if ( s <= CURVE[ 1 ] ) this.round = ( this.round ?? s < CURVE[ 0 ] + 3 ) && this.drift > 0;
		else if ( this.round ) { this.round = false; this.win( 'karussell' ); }

	}

	// From style.js
	event( kind, d ) {

		if ( kind === 'donut' ) {

			for ( const n of [ 3, 5, 10 ] ) if ( d.n >= n ) this.win( 'donut' + n );
			if ( d.rock && d.tight >= 2.5 ) this.win( 'donutrock' );
			if ( d.hot >= 0.95 ) this.win( 'donuthot' );
			if ( d.back >= 0.95 ) this.win( 'donutback' );

		} else if ( kind === 'coin' || kind === 'power' ) this.picked ++;
		else if ( kind === 'gate' ) { if ( d.i === d.total - 1 && d.hits === d.total && this.ctx?.track === 'puderpiste' ) this.win( 'allgates' ); }
		else if ( kind === 'goal' ) this.win( 'goal' );
		else if ( kind === 'gatecrash' ) { if ( d.torn ) this.win( 'gatecrash' ); }
		else if ( kind === 'biscuit' ) { if ( d.n >= d.of && ! this.ctx?.easy ) this.win( 'maze' ); }
		else if ( kind === 'park' && d.city ) { if ( d.kind === 'back' && ! this.ctx?.easy ) this.win( 'soot' ); }
		else if ( kind === 'park' ) { if ( d.kind === 'back' && d.fit > 0.7 ) this.win( 'parkback' ); if ( d.kind === 'side' ) this.win( 'parkside' ); }
		else if ( kind === 'limbo' ) { if ( d.done === d.total ) this.win( 'limbo' ); }
		else if ( kind === 'trap' ) {

			if ( d.kmh < 50 ) this.win( 'slowphoto' );
			if ( d.back ) this.win( 'revflash' );
			if ( d.air ) this.win( 'airflash' );

		}

	}

	// On the run from the police for so many seconds (hunt.time)
	// Longest time a single tram had to wait for the player, see trams.js
	hold( time ) { if ( time > DELAY ) this.win( 'delay' ); }
	escape( time ) { for ( const m of ESCAPES ) if ( time >= m * 60 ) this.win( 'escape' + m ); }

	// So many seconds in one place while the police search elsewhere (hunt.lurk)
	lurk( time ) { if ( time >= STEALTH ) this.win( 'stealth' ); }

	// Half way round in mid-air, with the swing from the ramp. Only on four wheels (chassis.js), the simple physics steers
	// up there as well. flight: { turn, yaw, down: s since the landing }, null after a touch
	flip( car ) {

		const F = this.flight, t = car.touching;
		if ( ! car.chassis || car.falling || car.sunk || car.drowned || car.twirl ) { this.flight = null; return; }
		if ( F?.down >= 0 ) { if ( ( F.down += STEP ) >= FLIP.dry ) { this.win( 'air180' ); this.flight = null; } return; }
		if ( F ) { F.turn += wrap( car.yaw - F.yaw ); F.yaw = car.yaw; F.clean &&= ! ( t.rail || t.block || t.rock ); }
		if ( ! car.grounded ) this.flight ??= { turn: 0, yaw: car.yaw, clean: true };
		else if ( F ) { if ( F.clean && Math.abs( F.turn ) >= FLIP.turn ) F.down = 0; else this.flight = null; }

	}

	// Every physics step in a city: how many lamps and signs the car has just run down. burnt: tanks of nitro so far
	topple( car, lamps, signs ) {

		const P = this.posts, late = ( L ) => { while ( P.t - L[ 0 ] > POSTS.time ) L.shift(); };
		P.t += STEP;
		if ( car.boost ) { P.burnt += STEP / car.tuning.nitroTime; P.off = 0; } else if ( ( P.off += STEP ) > POSTS.pause ) P.hot.length = 0;
		for ( ; lamps > 0; lamps -- ) { P.lamps.push( P.t ); if ( car.boost ) P.hot.push( P.burnt ); }
		for ( ; signs > 0; signs -- ) P.signs.push( P.t );
		late( P.lamps ); late( P.signs );
		while ( P.burnt - P.hot[ 0 ] > 1 ) P.hot.shift();
		if ( P.hot.length >= POSTS.hot ) this.win( 'lamps5' );
		if ( P.lamps.length >= POSTS.lamps ) this.win( 'lamps20' );
		for ( const n of POSTS.signs ) if ( P.signs.length >= n ) this.win( 'signs' + n );

	}

	// So many seconds on nitro through fog in one go (hunt.fogged)
	fog( time ) { for ( const t of [ 1, 2, 3 ] ) if ( time >= t - 1e-6 ) this.win( 'fog' + t ); }

	// In this square of a city (explore.js), open: all that count. The squares seen are kept across all chases.
	// Returns { seen, of } if it is a new one
	visit( field, open ) {

		if ( this.ctx?.custom || ! open.has( field ) ) return null;
		const f = this.count.fields[ this.ctx.track ] ??= { seen: [], of: 0 };
		f.of = open.size;
		if ( f.seen.includes( field ) ) return null;
		f.seen.push( field ); this.save();
		if ( [ ...open ].every( ( i ) => f.seen.includes( i ) ) ) this.win( 'explore.' + this.ctx.track );
		return { seen: f.seen.length, of: f.of };

	}

	// The tutorial is over
	graduate() { this.win( 'license' ); }

	fined( fine ) {

		if ( ! fine ) return;
		this.count.fines += fine; this.save();
		if ( this.ctx?.vehicle === 'zitrusbus' ) this.win( 'busflash' );
		if ( this.count.fines >= 100 ) this.win( 'fines' );

	}

	// The clock starts running: only the first line of a run, not every new lap
	start( car ) { if ( car.boost ) this.win( 'nitrostart' ); }

	// A lap or climb is complete
	lap( car ) {

		const { track } = car;
		if ( car.boost ) this.win( 'nitrofinish' );
		if ( ! this.touched ) this.win( 'clean' );
		if ( ! this.braked && ! track.bowl ) this.win( 'nobrake' );
		if ( ! this.forward ) this.win( track.open ? 'revhill' : 'revlap' );
		if ( ! this.fell && this.ctx?.track === 'pikespeak' ) this.win( 'peak' );
		if ( this.ctx?.track === 'eisgipfel' && this.ctx.night && this.ctx.vehicle === 'zitrusbus' ) this.win( 'nightbus' );

	}

}

const medal = ( b, won ) => `<i class="medal${ won ? ' won' : '' }" style="--tone:${ TONES[ b.tone ] }"><b>${ won || ! b.secret ? b.mark.replace( '<', '&lt;' ) : '?' }</b></i>`;
const $ = ( id ) => document.getElementById( id );

export class BadgeCase {

	// names: vehicle id -> display name
	constructor( badges, names ) { Object.assign( this, { badges, names, queue: [], timer: 0 } ); }

	get open() { return ! $( 'badges' ).hidden; }

	// Several at once are announced one after the other
	announce( b ) { this.queue.push( b ); }

	// Returns the badge that has just appeared, for the fanfare
	update( dt ) {

		if ( this.timer > 0 ) { if ( ( this.timer -= dt ) < 0.3 ) $( 'badge' ).classList.remove( 'on' ); return null; }
		const b = this.queue.shift();
		if ( ! b ) return null;
		$( 'badge' ).innerHTML = `${ medal( b, true ) }<span><small>${ b.title || 'New badge' }</small><strong></strong><span></span></span>`;
		$( 'badge' ).querySelector( 'strong' ).textContent = b.name;
		$( 'badge' ).querySelector( 'span span' ).textContent = b.hint;
		$( 'badge' ).classList.add( 'on' );
		this.timer = 3.6;
		return b;

	}

	tally() { return `${ BADGES.filter( ( b ) => this.badges.got[ b.id ] ).length } / ${ BADGES.length }`; }

	show( on ) {

		$( 'badges' ).hidden = ! on;
		if ( ! on ) return;
		$( 'badgesum' ).textContent = this.tally();
		$( 'badgelist' ).innerHTML = BADGES.map( ( b ) => {

			const g = this.badges.got[ b.id ], c = this.badges.count;
			const f = b.area && c.fields[ b.area ];
			const so = f ? ` (${ f.seen.length } of ${ f.of })` : b.id === 'forks' && c.forks.length ? ` (${ c.forks.length } of 3)` : '';
			const day = g && new Date( g.time ).toLocaleDateString( 'en-GB' );
			return `<li class="${ g ? 'won' : '' }">${ medal( b, g ) }<div><strong>${ g || ! b.secret ? b.name : '???' }</strong><span>${ g || ! b.secret ? b.hint + ( g ? '' : so ) : 'A secret. Just fool around' }</span>${ g ? `<small>${ this.names[ g.vehicle ] || 'Unknown car' }, ${ day }</small>` : '' }</div></li>`;

		} ).join( '' );
		$( 'badgelist' ).scrollTo( 0, 0 );

	}

	scroll( d ) { $( 'badgelist' ).scrollBy( 0, d * 160 ); }

}
