import * as THREE from 'three';
import { TRACKS, buildTrack, FAR } from './track.js';
import { Car, STEP } from './car.js';
import { TUNING, PRESETS, SLIDERS, setupValues, Suspension } from './setup.js';
import { raiseWorld, Effects, C } from './world.js';
import { Showroom, copFor } from './showroom.js';
import { VEHICLES, PATROL, buildCar, packCar, carBits, buildGhost, freshen } from './cars.js';
import { Style, STYLE } from './style.js';
import { Shift, STUNT } from './stunt.js';
import { buildGarage } from './garage.js';
import { Input } from './input.js';
import { Wheel } from './wheel.js';
import { Sound, SOUND, hear } from './sound.js';
import { crowd, room, OUTPUTS } from './surround.js';
import { discharge, Chase, pose, trails } from './view.js';
import { Album } from './album.js';
import { Photo } from './photo.js';
import { Arms, ARMS } from './arms.js';
import { ArmsView, WreckView } from './armsview.js';
import { Wrecks } from './wreck.js';
import { stash, STASH } from './stash.js';
import { hiddenShades, ShadesView, Stare } from './shades.js';
import { Loot, LootView, LOOT, POWERS, showStack, usePower } from './loot.js';
import { GateView } from './gates.js';
import { Rumble } from './rumble.js';
import { Badges, BadgeCase } from './badges.js';
import { Settings } from './settings.js';
import { Assist } from './assist.js';
import { REAL } from './specs.js';
import { charged, ORGONE } from './orgone.js';
import { SHOCK } from './shock.js';
import { facts } from './figures.js';
import { Gallery } from './gallery.js';
import { racingLine } from './driver.js';
import { Versus } from './versus.js';
import { server } from './online.js';
import { codeIn } from './net.js';
import { padButton, showKeys } from './pads.js';
import { Night, NIGHT } from './night.js';
import { daylight } from './daylight.js';
import { SUN, dateIn, dayOf, moment, placeAt, rise, showHour, showLat, showWeek, sunlight, weeksIn } from './sun.js';
import { Rain, RAIN } from './rain.js';
import { Snowfall } from './snow.js';
import { Forecast, SNOWPAR, WEATHER, skies } from './weather.js';
import { Hunt, HUNT, COP } from './hunt.js';
import { CHOPPER } from './chopper.js';
import { ChopperView } from './chopperview.js';
import { Mirror } from './mirror.js';
import { Tube } from './tube.js';
import { Notes } from './notes.js';
import { CoDriver, Quips } from './quips.js';
import { Cabin, hasCabin } from './cockpit.js';
import { Debug } from './debug.js';
import { LIGHTS } from './lights.js';
import { FOOT } from './footbridges.js';
import { WRONG } from './oneway.js';
import { SMOKE, candles } from './smoke.js';
import { SmokeView } from './smokeview.js';
import { Soot } from './soot.js';
import { LEAPS } from './leaps.js';
import { Jingle, treats } from './maze.js';
import { fieldAt, fieldBox, openFields } from './explore.js';
import { LAMPS, lampPoints } from './lamps.js';
import { List, MODES, modeOf, rankedAs } from './lists.js';
import { placed } from './loops.js';
import { Scores, nth } from './scores.js';
import { ScoreBoard } from './scoreview.js';
import { Tape } from './tape.js';
import { Rerun } from './rerun.js';
import { School, SCHOOL, LINES } from './school.js';
import { SchoolView, controls as keysNow, showLicense, licenseOpen } from './schoolview.js';

// The signs in the world are painted once, so the font has to be there first. Starts without it after a second.
await Promise.race( [ document.fonts.load('18px "Jersey 10"').catch(() => {}), new Promise( ( r ) => setTimeout( r, 1000 ) ) ] );

const PIXEL_ROWS = { min: 256, max: 1536, step: 64, usual: 320 };   // picture height in coarse pixels; smaller = coarser
const $ = ( id ) => document.getElementById( id );
const store = {
	get( k ) { try { return localStorage.getItem( 'zuckerpiste.' + k ); } catch { return null; } },
	set( k, v ) { try { localStorage.setItem( 'zuckerpiste.' + k, v ); return true; } catch { return false; /* playable without storage */ } },
	keys() { try { return Object.keys( localStorage ).filter( ( k ) => k.startsWith( 'zuckerpiste.' ) ).map( ( k ) => k.slice( 12 ) ); } catch { return []; } },
};

const renderer = new THREE.WebGLRenderer( { antialias: false, canvas: $( 'view' ) } );
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
const camera = new THREE.PerspectiveCamera( 60, 1, 0.1, 900 );
const springs = new Suspension(), ghostTow = new Suspension(), rumble = new Rumble();
const garage = buildGarage();
let vehicleId, model, ghostCar, mine;   // mine: the last one chosen that is not locked
let trackId, track, car, scene, world, fx, night, rain, loot, lootView, arms, armsView, smokeView, soot, shadesView, rider, gateView, wasAt = '';

// pixels: chosen in the settings. least: the split screen needs some more
let pixels = Math.min( PIXEL_ROWS.max, Math.max( PIXEL_ROWS.min, parseInt( store.get( 'rows' ) ) || PIXEL_ROWS.usual ) ), least = 0;
const finest = () => Math.round( Math.min( innerWidth, innerHeight ) * Math.max( 1, devicePixelRatio ) );   // what the screen can show
function resize() {

	const w = innerWidth, h = innerHeight, k = Math.min( w, h ) / Math.min( finest(), Math.max( pixels, least ) );
	renderer.setPixelRatio( 1 );
	renderer.setSize( Math.round( w / k ), Math.round( h / k ), false );
	camera.aspect = w / h;
	camera.updateProjectionMatrix();

}

addEventListener( 'resize', () => { resize(); redraw(); } );
resize();
const tube = new Tube( renderer, $( 'tube' ) );
tube.set( store.get( 'tube' ) !== 'off' );
// While pausing nothing is drawn, so whatever changes the picture has to ask for a new one
function redraw() { if ( ! pausing() ) return; if ( versus.mode === 'race' ) versus.draw( STEP, 1 ); else draw( STEP, 1 ); tube.show(); }

// ---------- Timing ----------
// Circuit: count laps. Hill climb: one run with split times.
const album = new Album( store );
// Screenshots, see gallery.js
const gallery = new Gallery( { close() { if ( pausing() ) pauseList.show( 'shots' ); else if ( menu.page === 'main' ) mainList.show( 'shots' ); }, full: () => toast( 'No room for the screenshot' ) } );
let shotDue = false;
const badges = new Badges( store, ( b ) => { badgeCase.announce( b ); doors.check(); } ), badgeCase = new BadgeCase( badges, Object.fromEntries( Object.entries( VEHICLES ).map( ( [ id, v ] ) => [ id, v.name ] ) ) );
const lap = {};
let ranked = [], boardIn = 0;   // places of the latest run in the highscores, s until they are shown
const doors = new Showroom( store, badges, Object.keys( VEHICLES ), () => badgeCase.announce( { title: 'Showroom open', tone: 'ring', mark: '★', name: 'All vehicles unlocked!', hint: 'The fine ones are waiting at the end of the list' } ) );
let school = null, blackboard = null, parked = null;   // the tutorial: rules, signs, the vehicle that waits meanwhile
let shift = null;   // the clock of the Gymkhana, see stunt.js
let wrecks = null, wreckView = null, bits = {};   // what missiles leave of patrol cars, parts per kind
let hunt = null, copId = '', patrol = [], longest = 0, wailers = null, hush = null, chopperView = null;   // the police in the city: rules, kind of car, models, record, sounds, output of the sounds, helicopter on screen
const LOUD = 3;   // so many patrol cars are heard and have headlights, the closest ones
let best = Infinity, bestSplits = [];
const fmt = ( t ) => t === null || ! isFinite( t ) ? '–:––.––' : `${ Math.floor( t / 60 ) }:${ ( t % 60 ).toFixed( 2 ).padStart( 5, '0' ) }`;
const diff = ( d ) => `${ d < 0 ? '–' : '+' }${ Math.abs( d ).toFixed( 2 ) }`;

let toastTimer = 0;
function toast( text, time = 1.6 ) { $( 'toast' ).textContent = text; $( 'toast' ).classList.add( 'on' ); toastTimer = time; }

// Oil or a missile got a patrol car
let burst = false;   // the impact that follows blows one up
function struck( kind, by, cop, name, points ) {

	if ( kind === 'stinger' ) { if ( ! lap.done ) { style.award( name, points, 0, car, 'The crew bailed out. The next one is on its way' ); style.timer = LIGHTS.combo; } return; }
	if ( kind === 'missile' ) { wrecks.blow( cop.car ); burst = true; }
	const n = hunt.out.length - ( kind === 'missile' ? 1 : 0 );
	if ( ! lap.done ) style.award( name, points, 0, car, kind === 'missile' ? `Patrol car blown to bits, ${ n || 'none' } left${ n ? '' : ' for now' }` : `Patrol car out of action for ${ HUNT.daze[ kind ] } s` );
	if ( ! lap.done ) style.timer = LIGHTS.combo;
	hunt.stun( cop, kind );   // last, the bonus for the last one goes on top

}

function resetTimer() { assist.reset(); copilot?.reset?.(); ranked = []; boardIn = film.wait = film.tail = 0; film.now = reel(); Object.assign( lap, { run: Date.now(), progress: - 6, n: 0, t: 0, last: null, splits: [], done: false, mixed: false } ); tape = []; shift = track.stunt ? new Shift( track ) : null; hunt?.reset( debug.on && gentle ); track.city?.lights?.reset(); relight( track.city?.lamps?.reset() ); wrecks?.reset(); track.city?.trams?.reset( moment( when ) ); track.city?.footbridges?.reset(); track.city?.oneway?.reset(); track.city?.leaps?.reset(); for ( const b of track.city?.bays || [] ) b.soot = 0; style.reset(); badges.reset(); school?.reset(); hidePhoto(); feedTimer = 0.01; }

// ---------- Replay ----------
// What the replay needs is recorded in races: now is the lap or hill climb going on, last the one that is over,
// tail: steps still to be added to it, wait: s until the replay begins by itself, on hill climbs only, because circuits go on
const film = { now: null, last: null, tail: 0, wait: 0 };
let rerun = null;
const reel = () => modeOf( track.def ) === 'race' && ! school && !track.loops.length ? new Tape( track, [ { car, vehicle: vehicleId, human: true } ], loot, arms ) : null;
const noted = ( kind, d ) => film.now?.note( kind, 0, d );

function shoot( controls ) {

	if ( ! film.now ) return;
	if ( film.tail > 0 ) { film.tail --; film.last.step( [ controls ], [ lap.progress ] ); }
	if ( film.now !== film.last ) film.now.step( [ controls ], [ lap.progress ] );

}

function startRerun() {

	film.wait = 0;
	if ( rerun || ! film.last ) return;
	film.tail = 0;
	document.activeElement?.blur();
	hidePhoto(); if ( flashTimer > 0 ) { flashTimer = 0; world.flash( flashAt, false ); }
	model.root.visible = true; if ( cabin ) cabin.root.visible = false;
	toastTimer = lap.done ? 6 : 0.01;
	rerun = new Rerun( { renderer, tube, sound: () => sound, muted: () => muted, toast, gallery }, {
		scene, world, track, tape: film.last, cast: [ { model, vehicle: vehicleId, name: VEHICLES[ vehicleId ].name } ], fx, soot, night, rain, lootView, armsView, gateView,
		log: film.last.log || [], hide: [ ghostCar.root ], title: [ track.name, `${ VEHICLES[ vehicleId ].name }${ lap.last ? `, ${ fmt( lap.last ) }` : '' }` ],
		again() { restart(); }, leave() { stopRerun(); pause( true, 'replay' ); },
	} );
	input.show = true; input.watchOne( true ); then = performance.now();
	sound?.scratch( 0 ); sound?.rain( 0 ); showMute();

}

function stopRerun() {

	film.wait = 0;
	if ( ! rerun ) return;
	rerun.close(); rerun = null;
	input.show = false; input.sticky = true; input.down.clear();
	showMute();
	chase.snap = true; acc = 0;

}

function restart() {

	stopRerun();
	hunt?.settle();
	car.begin(); discharge( model );
	car.nitro = 1;
	car.empty(); loot.reset(); arms.reset(); delete rider.dizzy;
	springs.reset();
	resetTimer();
	toastTimer = 0.01;
	chase.snap = true;

}

function finish() {

	lap.last = lap.t;
	if ( school ) { graduate(); return; }
	doors.drove( 'race' );
	if ( lap.mixed ) {

		toast( `${ fmt( lap.t ) }\nNot counted: ${ lap.mixed }` + ( track.open ? `\nAgain: Enter or ${ padButton( 9 ) }` : '' ), track.open ? 1e9 : 2.5 );
		return;

	}

	badges.lap( car );
	saveGhost();
	const points = savePoints(), places = rank( { time: lap.t } );
	const record = lap.t < best, medal = medals() && medalFor( lap.t );
	if ( record ) {

		best = lap.t;
		store.set( recordKey( 'best' ), best );
		if ( track.open ) { bestSplits = lap.splits.slice(); store.set( recordKey( 'splits' ), JSON.stringify( bestSplits ) ); }

	}

	const head = track.open ? `${ track.def.snow ? 'Finish!' : 'Summit!' } ${ fmt( lap.t ) }` : record ? '' : fmt( lap.t );
	toast( [ head, medal && ( record || track.open ) && `${ medal } medal!`, record && 'New best time!', track.gates.length && ( style.gateHits === track.gates.length ? 'All gates!' : `${ style.gateHits } of ${ track.gates.length } gates` ), points, places, track.open && `Again: Enter or ${ padButton( 9 ) }` ].filter( Boolean ).join( '\n' ), track.open ? 1e9 : 1.6 );

}

// ---------- Highscores ----------
const scores = new Scores( store, Object.keys( VEHICLES ), ( id ) => TRACKS[ id ] && rankedAs( TRACKS[ id ] ), ( id ) => TRACKS[ id ].rev || 1 );
const board = new ScoreBoard( scores, {
	show: ( kind, v ) => kind.id === 'points' ? `${ thousands( v ) }${ kind === scores.kinds( board.track.id )[ 0 ] ? '' : ' points' }` : fmt( v ),
	names: Object.fromEntries( Object.entries( VEHICLES ).map( ( [ id, v ] ) => [ id, v.name ] ) ),
	setups: { ...Object.fromEntries( Object.entries( PRESETS ).map( ( [ id, p ] ) => [ id, p.name ] ) ), eigen: 'custom' },
	on: { again() { closeBoard(); restart(); }, close: () => closeBoard() },
} );

// Enters the run that has just ended. Returns the line for the finish message
function rank( values ) {

	const flags = { night: isNight( trackId ) || undefined, rain: isWet( trackId ) || undefined, snow: isSnowy( trackId ) || undefined, coast: coasting && ! car.chassis || undefined };
	ranked = scores.add( trackId, { ...values, points: style.points }, { car: vehicleId, setup: car.chassis ? 'original' : setup, ...flags, at: Date.now(), run: lap.run }, !! car.chassis );
	if ( lap.done && ranked.some( ( p ) => p.all ) ) boardIn = 2.8;   // time to read the message first
	return ranked.map( ( p ) => `${ p.kind.name }: ${ nth( p.all || p.own ) }${ p.all ? '' : ` with the ${ VEHICLES[ vehicleId ].name }` }` ).join( ', ' ) + ( ranked.some( ( p ) => p.all === 1 ) ? '!' : '' );

}

function openBoard( id = trackId, now = false ) {

	boardIn = 0;
	input.enter();
	board.start( { track: { id, name: TRACKS[ id ].name }, car: vehicleId, real: now ? !! car.chassis : lifelike( id ), run: now ? lap.run : null, places: now ? ranked : [], again: now && lap.done && ! pausing() } );

}

function closeBoard() {

	board.hide();
	if ( pausing() ) pauseList.show( 'scores' );
	else if ( ! menu.open ) { input.menu = false; input.sticky = true; document.activeElement?.blur(); }

}

// A model for every patrol car, there may be more of them at any time
function muster() {

	while ( patrol.length < hunt.cops.length ) {

		const m = packCar( buildCar( copId ) );
		m.root.visible = false; scene.add( m.root ); patrol.push( m );
		night?.lamps( m );

	}

}

// The police: what counts is how long one gets away
const fighting = () => store.get( 'fight' ) !== 'off';   // without fight mode they only patrol (the user's explicit wish)
const chased = ( id ) => !! TRACKS[ id ].city && store.get( 'police' ) !== '0';
function hunted( kind, d ) {

	copilot?.hear?.( kind, d );
	if ( kind === 'go' && hunt.calm ) toast( 'The police are only on patrol\nEnjoy the ride!', 2.4 );
	else if ( kind === 'go' ) toast( `${ HUNT.start } seconds head start!${ hunt.easy ? '\nEasy chase: nothing counts' : '' }`, 2.4 );
	else if ( kind === 'come' ) { muster(); toast( d === 1 ? 'Here come the police!' : `Reinforcements!\n${ d } patrol cars`, 2 ); sound?.alarm(); }
	else if ( kind === 'shaken' ) {

		toast( d.fog ? 'Lost you in the fog!' : 'You shook them off!', 1.6 ); sound?.chime( 3 );
		style.points += d.points;   // without combo, this is plenty
		style.on( 'award', { name: 'Shaken off', gain: d.points, combo: 1, nitro: 0, detail: `${ d.saw } of ${ Math.max( d.saw, d.out ) } patrol car${ d.saw > 1 || d.out > 1 ? 's' : '' } had seen you` } );

	}
	else if ( kind === 'sweep' ) {

		toast( `${ $( 'toast' ).textContent === 'Un-busted!' && toastTimer > 1 ? 'Un-busted!\n' : '' }All gone!`, 1.8 ); sound?.chime( 7 );
		style.points += d.points;   // without combo as well
		style.on( 'award', { name: 'Clean Sweep', gain: d.points, combo: 1, nitro: 0, detail: `${ d.n } patrol cars blown to bits. Fresh ones are on their way` } );

	}
	else if ( kind === 'spotted' ) { toast( 'Spotted!', 1.2 ); sound?.alarm( true ); }
	else if ( kind === 'chopper' ) { toast( 'Look up!', 3 ); feed( d ? 'Another helicopter' : 'Police helicopter', `${ input.padName ? `Hold ${ padButton( 4 ) }` : 'Hold V' } to see it. Get under a roof, or find the Stingerbread missile!`, 5, 1, false, true ); sound?.alarm(); }
	else if ( kind === 'crashed' ) { armsView.boom( d ); sound?.blast( 'chopper' ); }
	else if ( kind === 'radio' ) { if ( d.news ) { toast( `Helicopter: “${ d.street }!”`, 1.6 ); sound?.alarm( true ); } }
	else if ( kind === 'marks' ) toast( 'They found your tyre marks!', 1.8 );
	else if (kind === 'fooled') {

		toast(d.n > 1 ? `Fooled ${d.n} of them!` : 'Fooled one!', 1.6); sound?.chime(Math.min(7, 2 + d.n));
		style.points += d.points;   // without combo as well
		style.on('award', { name: 'Red Herring', gain: d.points, combo: 1, nitro: 0, detail: 'They followed your tyre marks to nowhere' });

	}
	else if ( kind === 'neighbours' ) { toast( 'A neighbour called the police!', 3 ); feed( 'Disturbing the peace!', 'And dangerous interference with road traffic', 3, 1, false, true ); sound?.alarm(); }
	else if ( kind === 'loiter' ) { toast( 'Somebody called the police!', 3 ); feed( 'Suspicious vehicle!', 'Hanging around in the same place for too long', 3, 1, false, true ); sound?.alarm(); }
	else if ( kind === 'warned' ) { toast( 'Ouch! That was a hard one\nAnother one and you are busted!\nThe workshop can fix it', 3.5 ); sound?.alarm(); }
	else if ( kind === 'mending' ) sound?.thump( 0.35 );   // hammering
	else if ( kind === 'gate' ) sound?.rollgate( d );
	else if ( kind === 'mended' ) { toast( 'Good as new!', 2 ); feed( 'Damage repaired', 'The police may ram you once more', 2.4 ); sound?.chime( 5 ); }
	else if ( kind === 'ram' ) { style.award( d.side ? d.hit > 8 ? 'Body Slam' : 'Side Swipe' : 'Rear-Ender', d.points, 0, car, 'Right into the police!' ); style.timer = LIGHTS.combo; }
	else if ( kind === 'bump' ) sound?.crash( Math.min( 0.7, d / 14 ), false );
	else if ( kind === 'sunk' ) { toast( `Splash! ${ d ? `${ d } patrol car${ d > 1 ? 's' : '' } left` : 'No patrol car left, for now' }`, 1.8 ); sound?.chime( 5 ); }
	else if ( kind === 'nabbed' ) { toast( `Busted!\nQuick, Iskandy: ${ input.pad ? padButton( 3 ) : 'Q' }!`, 1e9 ); sound?.alarm(); }
	else if ( kind === 'freed' ) { toast( 'Un-busted!', 2.4 ); sound?.chime( 7 ); }
	else if ( kind === 'busted' ) {

		lap.done = true; lap.mixed = hunt.mixed;
		if ( ! hunt.easy ) doors.drove( 'chase' );
		const points = savePoints(), places = hunt.mixed ? '' : rank( { escape: d } );
		const record = ! hunt.mixed && d > longest;
		if ( record ) { longest = d; store.set( recordKey( 'escape' ), d ); sound?.fanfare( 5 ); } else sound?.fanfare( 1 );
		toast( [ hunt.drowned ? 'Splash! Fished out and busted!' : hunt.crashed ? 'Crash! Rammed and busted!' : 'Busted!', `On the run for ${ fmt( d ) }`, points, places, hunt.easy ? 'Not counted: easy chase' : hunt.mixed ? `Not counted: ${ hunt.mixed }` : record && 'Longest escape yet!', `Again: Enter or ${ padButton( 9 ) }` ].filter( Boolean ).join( '\n' ), 1e9 );

	}

}

// ---------- Tutorial ----------
const SCHOOLTRACK = Object.keys( TRACKS ).find( ( id ) => TRACKS[ id ].school );
const license = () => { try { return JSON.parse( store.get( 'license' ) ); } catch { return null; } };

// Always the same vehicle as it comes from the factory, so that every lesson works. The chosen one waits
function learn() {

	parked ??= vehicleId;
	chooseVehicle( SCHOOL.vehicle, false );
	setup = 'original';
	Object.assign( TUNING, setupValues( VEHICLES[ SCHOOL.vehicle ].set, setup ) );
	loader.start( TRACKS[ SCHOOLTRACK ].name, prepare( SCHOOLTRACK ) );

}

function teach( kind, d ) {

	if ( kind === 'lesson' ) { toast( `Lesson ${ d.n } of ${ d.of }\n${ d.lesson.name }`, 2.2 ); sound?.tick( 3 ); }
	else if ( kind === 'passed' ) { toast( [ 'Got it!', 'Well done!', 'Just like that!', 'Look at you!' ][ school.at % 4 ], 1.4 ); sound?.chime( 5 ); }
	else if ( kind === 'again' ) { chase.snap = true; springs.reset(); style.lose(); toast( `${ d.miss }\nOnce more!`, 2.2 ); }
	else if ( kind === 'letgo' ) toast( 'Never mind\nOn you go!', 1.8 );
	else if ( kind === 'line' ) { feed( `${ LINES[ d.kind ] } line`, `${ d.time.toFixed( 2 ) } s`, 2 ); sound?.chime( 2 ); }

}

function graduate() {

	const mine = school.lines, best = Object.values( mine ).sort( ( a, b ) => a.time - b.time )[ 0 ];
	const d = { img: school.photo?.img, kmh: school.photo?.kmh, time: Date.now(), bends: best && `${ LINES[ best.kind ] }, ${ best.time.toFixed( 2 ) } s` };
	store.set( 'license', JSON.stringify( d ) ); store.set( 'seen', '1' );
	badges.graduate();
	sound?.fanfare( 8 );
	showLicense( $( 'licensecard' ), d );
	$( 'licensesub' ).textContent = `${ thousands( style.points ) } points on the way. In a race you would keep them`;
	$( 'license' ).hidden = false;
	hidePhoto(); toastTimer = 0.01;
	input.enter();
	$( 'licensego' ).focus();

}

// Gymkhana: what counts is points, and being back in the garage in time. Donut School is for practice: no clock, so it never ends
const practice = ( id = trackId ) => !! TRACKS[ id ].stunt && ! TRACKS[ id ].stunt.time;
function stunts() {

	const now = shift.step( car, STEP );
	lap.t = practice() ? lap.n ? lap.t + STEP : 0 : track.stunt.time - shift.left;
	if ( now === 'go' ) { lap.n = 1; lap.mixed = false; style.newLap(); badges.newLap(); car.empty(); toast( practice() ? 'Take your time!' : 'Show them!' ); }
	else if ( now === 'warn' ) { toast( `${ STUNT.warn } seconds left\nBack to the garage!`, 2.6 ); sound?.fanfare( 2 ); }
	else if ( now ) {

		lap.done = true;
		doors.drove( 'gymkhana' );
		style.endDonuts();
		const home = now === 'home', again = `Again: Enter or ${ padButton( 9 ) }`;
		if ( ! home ) { sound?.crash( 0.5, false ); toast( `Too late, the garage is shut!\n${ thousands( style.points ) } points gone\n${ again }`, 1e9 ); return; }
		if ( lap.mixed ) { toast( `${ thousands( style.points ) } points\nNot counted: ${ lap.mixed }\n${ again }`, 1e9 ); return; }
		const points = savePoints(), places = rank( {} ), medal = medals() && medalFor( style.points );
		if ( points ) sound?.fanfare( 6 );
		toast( [ 'Home in time!', points || 'Not a single point?', places, medal && `${ medal } medal!`, again ].filter( Boolean ).join( '\n' ), 1e9 );

	} else if ( shift.running && shift.left <= 10 && Math.ceil( shift.left ) !== Math.ceil( shift.left + STEP ) ) sound?.tick( 11 - Math.ceil( shift.left ) );

}

function timing( from, to ) {

	if ( lap.done || track.city ) return;   // a city has no laps
	if ( shift ) { stunts(); return; }
	let d = to - from;
	if ( ! track.open && d > track.length / 2 ) d -= track.length;
	if ( ! track.open && d < - track.length / 2 ) d += track.length;
	lap.progress += d;
	if ( lap.n ) lap.t += STEP;

	if ( lap.n && track.open ) {

		const i = lap.splits.length;
		if ( i < track.splits.length && to >= track.splits[ i ] ) {

			lap.splits.push( lap.t );
			toast( fmt( lap.t ) + ( bestSplits[ i ] ? `\n${ diff( lap.t - bestSplits[ i ] ) }` : '' ) );

		}

		if ( to >= track.finishS ) { lap.done = true; noted( 'finish', { place: 1 } ); finish(); if ( film.now ) { film.last = film.now; film.last.log = style.gateLog; film.tail = 240; film.wait = 3; } }
		return;

	}

	if ( lap.progress < lap.n * track.length ) return;
	if ( lap.n ) { noted( 'finish', { place: 1 } ); finish(); } else { badges.start( car ); toast( 'Go!' ); }
	lap.n ++; lap.t = 0; lap.mixed = false; tape = [];
	if ( film.now ) { if ( lap.n > 1 ) { film.last = film.now; film.tail = 90; } film.now = reel(); }
	style.newLap(); badges.newLap();
	car.empty();

}

// ---------- Ghost ----------
// Recording: position and angle every 4 steps as integers (cm and 1/100 rad)
const EVERY = 4, F = 4;
let ghost = null, tape = [], ghostOn = store.get( 'ghost' ) !== '0', ghostAt = null;

function record() {

	if ( ! lap.n || lap.done || shift || school || track.loops.length ) return;   // a ghost knows no upside down
	const i = Math.round( lap.t / STEP );
	if ( i % EVERY === 0 ) tape.push( Math.round( car.x * 100 ), Math.round( car.y * 100 ), Math.round( car.z * 100 ), Math.round( car.yaw * 100 ) );

}

function saveGhost() {

	if ( ghost && lap.t >= ghost.t ) return;
	ghost = { t: lap.t, d: tape };
	store.set( recordKey( 'ghost' ), JSON.stringify( ghost ) );

}

function showGhost( dt ) {

	const u = lap.t / STEP / EVERY, i = Math.floor( u ) * F, d = ghost?.d;
	const show = ghostOn && d && lap.n > 0 && ! lap.done && i + F * 2 <= d.length;
	ghostCar.root.visible = !! show;
	ghostAt = null;
	if ( ! show ) { ghostTow.trailer?.reset(); return; }
	const far = Math.hypot( d[ i + 4 ] - d[ i ], d[ i + 6 ] - d[ i + 2 ] ) > 400, k = far ? 0 : u % 1;   // do not glide on a reset
	const [ x, y, z, yaw ] = [ 0, 1, 2, 3 ].map( ( j ) => ( d[ i + j ] + ( d[ i + j + F ] - d[ i + j ] ) * k ) / 100 );
	const run = Math.hypot( d[ i + 4 ] - d[ i ], d[ i + 6 ] - d[ i + 2 ] ) || 1, rise = far ? 0 : ( d[ i + 5 ] - d[ i + 1 ] ) / Math.max( 20, run );
	ghostCar.root.position.set( x, y - 0.5, z );
	ghostCar.root.rotation.set( - Math.atan( rise ), yaw, 0, 'YXZ' );
	if ( ghostTow.trailer ) {

		// It was not recorded, but follows from the course of the tractor
		const now = { x, y, z, yaw, slope: rise };
		ghostTow.trailer.step( now, dt );
		ghostTow.trailer.pose( ghostCar, now, 0, 1 );

	}

	for ( const wh of ghostCar.wheels ) wh.w.rotation.x += run / EVERY * 0.2 * dt * 60 / 6;
	// Paler close to your own car so that it does not block the view
	ghostCar.material.opacity = Math.min( 0.85, 0.12 + Math.hypot( x - car.x, z - car.z ) * 0.06 );
	ghostAt = [ x, z ];

}

function toggleGhost() { if ( school ) return; ghostOn = ! ghostOn; store.set( 'ghost', ghostOn ? '1' : '0' ); toast( ghostOn ? 'Ghost on' : 'Ghost off' ); }

// ---------- Garage ----------
// Every preset has its own best times and its own ghost, and so does 'eigen' (custom).
let setup = 'original';
// Night drives also have their own: from sunset on. Time, week and latitude count for all tracks but the tutorial
if ( store.get( 'hour' ) === null && store.get( 'night' ) === '1' ) store.set( 'hour', 0 );   // the night mode there used to be
const setting = ( key, least, most ) => { const v = parseFloat( store.get( key ) ); return isNaN( v ) ? SUN.usual[ key ] : Math.min( most, Math.max( least, v ) ); };
// The weekday is that of today, looked up only when a track is loaded, or midnight could turn a run into a night drive
const when = { hour: setting( 'hour', 0, 24 ), week: setting( 'week', 1, weeksIn() ), lat: setting( 'lat', - 90, 90 ), now: new Date(), get date() { return dateIn( this.week, this.now ); }, get day() { return dayOf( this.date ); } };
const sunOver = ( id ) => sunlight( TRACKS[ id ].school ? SUN.usual : when ), isNight = ( id ) => sunOver( id ).night;
// A slider for one of them. Not while pausing, it would change the record this run counts for
const sunRow = ( key, row ) => ( { hide: pausing, get: () => when[ key ], set( v ) { when[ key ] = v; store.set( key, v ); }, ...row } );
// The same for the weather, see weather.js
const forecast = new Forecast( store ), skyOver = ( id ) => forecast.of( id, TRACKS[ id ] );
const isWet = ( id ) => skyOver( id ) === 'rain', isSnowy = ( id ) => skyOver( id ) === 'snow';
// Coasting, a prototype: off the throttle the car rolls on, so corners need the brake
let coasting = store.get( 'coast' ) === '1';
// Steering, throttle and brake assist in percent, single player; in multiplayer everybody chooses for themselves. With any of them no lap counts
const percent = ( key ) => store.get( key ) === 'on' ? 100 : Math.min( 100, Math.max( 0, parseInt( store.get( key ) ) || 0 ) );
const aids = { share: percent( 'aid' ), gas: percent( 'aid.gas' ), brake: percent( 'aid.brake' ) }, aided = () => aids.share || aids.gas || aids.brake;
const assist = new Assist( aids.share / 100, aids.gas / 100, aids.brake / 100 );
let realistic = store.get( 'real' ) === 'on', antilock = store.get( 'abs' ) !== 'off', guarded = store.get( 'esp' ) ? percent( 'esp' ) : 100;   // guarded: traction control and stability program in percent, for vehicles that have them
// A slider for one of them
const aidRow = ( kind, key, row ) => ( { hide: () => realistic, min: 0, max: 100, step: 5, show: ( v ) => v ? `${ v } %` : 'Off', get: () => aids[ kind ],
	set( v ) { aids[ kind ] = v; assist[ kind ] = v / 100; store.set( key, v ); if ( v && track && Assist.leads( car ) ) racingLine( track ); }, ...row } );
// Key for best time, splits and ghost: track, vehicle, setup, night, rain or snow, coasting, realistic physics. That one always has
// the Stock setup and coasts by itself. real: in the menu lifelike( id ), otherwise what the car drives by right now
const recordKey = ( kind, id = trackId, real = !! car?.chassis ) => `${ kind }.${ id }.${ TRACKS[ id ].rev || 1 }${ vehicleId === 'buggy' ? '' : '.' + vehicleId }${ real || setup === 'original' ? '' : '.' + setup }${ isNight( id ) ? '.night' : '' }${ isWet( id ) ? '.rain' : isSnowy( id ) ? '.snow' : '' }${ real ? '.real' : coasting ? '.coast' : '' }`;
const setupKey = () => vehicleId === 'buggy' ? 'setup' : 'setup.' + vehicleId;

const MEDALS = [ 'Gold', 'Silver', 'Bronze' ];
const medalTimes = ( id ) => ( TRACKS[ id ].medals || [] ).map( ( m ) => Math.round( m * VEHICLES[ vehicleId ].par * ( TRACKS[ id ].rain === 'on' ? 1 : isWet( id ) ? VEHICLES[ vehicleId ].wetPar : isSnowy( id ) ? SNOWPAR[ vehicleId ] ?? SNOWPAR.usual : 1 ) * 2 ) / 2 );
// Gymkhana: points instead of times, the slower the vehicle the fewer
const medalPoints = ( id ) => ( TRACKS[ id ].medals || [] ).map( ( m ) => Math.round( m / VEHICLES[ vehicleId ].par / 500 ) * 500 );
// They are meant for the simple physics, whose cars are much quicker
const medals = ( real = !! car?.chassis ) => ! real && setup === 'original';
const medalFor = ( v, id = trackId ) => MEDALS[ TRACKS[ id ].stunt ? medalPoints( id ).findIndex( ( m ) => v >= m ) : medalTimes( id ).findIndex( ( m ) => v <= m ) ];

function loadRecords() {

	best = parseFloat( store.get( recordKey( 'best' ) ) ) || Infinity;
	bestSplits = []; ghost = null; trapBest = [];
	bestPoints = parseInt( store.get( recordKey( 'points' ) ) ) || 0;
	longest = parseFloat( store.get( recordKey( 'escape' ) ) ) || 0;
	try { trapBest = JSON.parse( store.get( recordKey( 'traps' ) ) ) || []; } catch { /* never mind */ }
	try { bestSplits = JSON.parse( store.get( recordKey( 'splits' ) ) ) || []; } catch { /* never mind */ }
	try { ghost = JSON.parse( store.get( recordKey( 'ghost' ) ) ); } catch { /* never mind */ }

}

function showSetup() {

	for ( const b of document.querySelectorAll( '[data-setup]' ) ) b.setAttribute( 'aria-pressed', String( b.dataset.setup === setup ) );
	for ( const [ key, , , , , unit ] of SLIDERS ) {

		$( 'set-' + key ).value = TUNING[ key ];
		$( 'val-' + key ).textContent = String( Math.round( TUNING[ key ] * 100 ) / 100 ) + unit;

	}

	$( 'setname' ).textContent = `${ VEHICLES[ vehicleId ].name }, ${ setup === 'eigen' ? 'custom setup' : PRESETS[ setup ].name + ' setup' }`;

}

// The run that is on no longer counts
function spoil( why ) {

	if ( track && lap.n && ! lap.done ) lap.mixed ||= why;
	if ( hunt?.running && ! hunt.done ) hunt.mixed ||= why;

}

function useSetup( id, values ) {

	// The current run no longer counts, otherwise the best time would be a mix
	if ( ! car?.chassis ) spoil( 'setup changed' );
	const other = id !== setup;
	setup = id;
	Object.assign( TUNING, values );
	store.set( setupKey(), JSON.stringify( { id, values: { ...TUNING } } ) );
	if ( track && other ) loadRecords();
	showSetup();

}

$( 'presets' ).innerHTML = Object.entries( PRESETS ).map( ( [ id, p ] ) => `<button type="button" data-setup="${ id }">${ p.name }</button>` ).join( '' );
$( 'sliders' ).innerHTML = SLIDERS.map( ( [ key, name, min, max, step ] ) => `<label for="set-${ key }">${ name }<output id="val-${ key }"></output></label><input type="range" id="set-${ key }" min="${ min }" max="${ max }" step="${ step }">` ).join( '' );
for ( const b of document.querySelectorAll( '[data-setup]' ) ) b.addEventListener( 'click', () => { useSetup( b.dataset.setup, setupValues( VEHICLES[ vehicleId ].set, b.dataset.setup ) ); b.blur(); } );
for ( const [ key ] of SLIDERS ) {

	const s = $( 'set-' + key );
	s.addEventListener( 'input', () => useSetup( 'eigen', { [ key ]: parseFloat( s.value ) } ) );
	s.addEventListener( 'pointerup', () => s.blur() );   // the arrow keys belong to the car again

}

const showCoast = () => { $( 'coastbtn' ).textContent = `Off the throttle: ${ coasting ? 'rolls on (hard)' : 'slows down (easy)' }`; $( 'coastbtn' ).setAttribute( 'aria-pressed', String( coasting ) ); };
$( 'coastbtn' ).addEventListener( 'click', () => {

	if ( ! car?.chassis ) spoil( 'setup changed' );
	coasting = ! coasting;
	store.set( 'coast', coasting ? '1' : '0' );
	if ( car ) car.coast = coasting;
	if ( track ) loadRecords();
	showCoast(); $( 'coastbtn' ).blur();

} );
showCoast();

function toggleShop() { if ( school && ! menu.open || doors.locked( vehicleId ) ) return; $( 'shop' ).hidden = ! $( 'shop' ).hidden; $( 'help' ).hidden = true; }
$( 'shopbtn' ).addEventListener( 'click', () => { toggleShop(); $( 'shopbtn' ).blur(); } );
$( 'shopclose' ).addEventListener( 'click', toggleShop );
// ---------- Sugar points ----------
let scrapeTimer = 0;
function sparks( n ) {   // on the side where the car is touching

	const side = Math.sign( car.where.side ) || 1, yaw = car.where.yaw;
	for ( let i = 0; i < n; i ++ ) fx.puff( car.x - Math.cos( yaw ) * side * 0.55, car.y - 0.15, car.z + Math.sin( yaw ) * side * 0.55, 0.7 );

}

let bestPoints = 0, trapBest = [], feedTimer = 0, flashTimer = 0, flashAt = 0;
const decimal = ( n ) => n.toFixed( 1 );
const thousands = ( n ) => Math.round( n ).toLocaleString( 'en-GB' );

function feed( text, sub = '', time = 1.5, size = 1, hot = false, bad = false ) {

	const own = VEHICLES[ vehicleId ].boost;   // electric car: Boost instead of Nitro
	if ( own ) { text = text.replace( 'Nitro', own ); sub = sub.replace( 'Nitro', own ); }
	$( 'feedmain' ).classList.toggle( 'hot', hot );
	$( 'feedmain' ).classList.toggle( 'bad', bad );
	$( 'feedmain' ).style.setProperty( '--grow', size );
	$( 'feedmain' ).textContent = text; $( 'feedsub' ).textContent = sub;
	$( 'feed' ).classList.add( 'on' );
	feedTimer = time;

}

const style = new Style( ( kind, d ) => {

	if ( kind === 'trap' ) noted( 'trap', { i: d.i, kmh: d.kmh } ); else if ( kind === 'crash' ) noted( 'crash', { power: d.power, block: d.block } );
	badges.event( kind, d ); school?.event( kind ); copilot?.hear?.( kind, d );
	if ( kind === 'award' ) {

		feed( `${ d.name } +${ thousands( d.gain ) }`, [ d.detail, d.combo > 1 && `Combo ×${ d.combo }`, car.tuning.nitroTime && d.nitro > 0 && `+${ Math.round( d.nitro * 100 ) }% ${ VEHICLES[ vehicleId ].boost || 'Nitro' }` ].filter( Boolean ).join( '   ' ), d.big ? 2.6 : 1.7, d.big ? 1.6 : 1, d.big || d.name.startsWith( 'Nitro ' ) );
		if ( d.big ) sound?.fanfare( 8 ); else sound?.chime( d.combo );

	} else if ( kind === 'drift' ) { if ( feedTimer < 0.9 ) feed( `${ d.boost ? 'Nitro Drift' : 'Drift' } +${ thousands( d.gain ) }`, `${ decimal( d.time ) } s, ${ Math.round( d.deg ) }°${ d.factor >= 1.05 ? `, angle ×${ decimal( d.factor ) }` : '' }`, 0.45, Math.min( 1.6, 1 + d.time * 0.1 ), d.boost ); }
	else if ( kind === 'driftSecond' ) sound?.tick( d.second );
	else if ( kind === 'rush' ) { if ( feedTimer < 0.9 ) feed( `Speed Rush +${ thousands( d.gain ) }`, `${ d.kmh } km/h`, 0.25 ); }
	else if ( kind === 'trap' ) {

		world.flash( d.i, true ); flashAt = d.i; flashTimer = 0.14;
		sound?.shutter();
		photoDue = d;
		if ( ! lap.mixed && d.kmh > ( trapBest[ d.i ] || 0 ) ) {

			if ( trapBest[ d.i ] ) toast( `Speed camera record: ${ d.kmh } km/h` );
			trapBest[ d.i ] = d.kmh;
			store.set( recordKey( 'traps' ), JSON.stringify( trapBest ) );

		}

	} else if ( kind === 'gatecrash' ) { if ( d.torn ) sound?.boom( 0.7 ); sound?.crash( d.torn ? 1 : 0.4, true ); }
	else if ( kind === 'coin' ) sound?.coin( d.coins );
	else if ( kind === 'biscuit' ) sound?.coin( 6 );
	else if ( kind === 'park' ) { if ( d.city && d.kind === 'back' && VEHICLES[ vehicleId ].sound.type !== 'electric' ) { d.bay.soot ++; for ( let i = 0; i < 6; i ++ ) fx.puff( car.x - Math.sin( car.yaw ) * 1.2, car.y + 0.3, car.z - Math.cos( car.yaw ) * 1.2, 1 ); } }
	else if ( kind === 'shades' ) { sound?.coin( 6 ); feed( 'Sunglasses!', 'Now you see it' ); }
	else if ( kind === 'dash' ) { sound?.fizz( d.hot ); if ( ! d.wide && feedTimer < 0.9 ) feed( d.hot ? 'MEGA SHERBET!' : 'Sherbet!', `+${ d.gain }`, 0.7 ); }
	else if ( kind === 'used' ) { feed( `${ POWERS[ d.kind ] }!`, { nitro: 'Go, go, go!', rocket: `${ LOOT.rocketTime } s of thrust`, magnet: 'Coins come flying', oil: 'Do not go back there', smoke: 'Now they see nothing but sugar', iskandy: hunt && arms.target( rider, [ rider, ...hunt.out ] ) ? `Goodbye to every patrol car within ${ ARMS.crush[ 0 ] } m` : 'Nobody to aim at? Fireworks!', stinger: arms.locks( car ) ? 'Locked on to the helicopter' : 'Nobody up there? Fireworks!' }[ d.kind ] ); sound?.fanfare( 4 ); }
	else if ( kind === 'gate' ) {

		if ( d.hit ) { feed( `Gate${ d.row > 1 ? ' ×' + d.row : '!' } +${ thousands( d.gain ) }`, d.combo > 1 ? `Combo ×${ d.combo }` : '', 1, 1 + Math.min( 10, d.row ) * 0.05 ); sound?.tick( d.row ); }
		else feed( 'Missed a gate!', 'The row starts afresh', 1, 1, false, true );

	}
	else if ( kind === 'donut' ) {

		feed( `${ d.crowd ? 'Cheeky ' : '' }${ d.hot >= 0.5 ? 'Nitro ' : d.back >= 0.95 ? 'Reverse ' : '' }${ d.rock ? 'Rock Donut' : 'Donut' }${ d.n > 1 ? ' ×' + d.n : '!' } +${ thousands( d.gain ) }`, `${ d.crowd ? `${ d.crowd } patrol car${ d.crowd > 1 ? 's' : '' } watching: ×${ 2 ** d.crowd }!\n` : '' }${ d.tight >= 2.5 ? 'Razor-sharp! ' : d.tight >= 2 ? 'Nice and tight! ' : '' }Radius ${ decimal( d.radius ) } m, tight bonus ×${ decimal( d.tight ) }${ d.hot >= 0.1 ? `, Nitro ×${ decimal( d.boost ) }` : '' }\nDonut clock: ${ Math.ceil( d.clock ) } s left`, 2.2, Math.min( 1.7, 1 + d.n * 0.08 ), true );
		sound?.fanfare( d.n );
		hunt?.donut( style.place );

	} else if ( kind === 'donutEnd' ) {

		if ( d.n > 1 || d.over ) toast( `${ d.over ? 'Donut clock ran out!\n' : '' }${ d.n } ${ d.n === 1 ? 'Donut' : 'Donuts in a row' }: ${ thousands( d.total ) } points`, 2.4 );

	} else if ( kind === 'lost' ) feed( 'Combo lost!', '', 0.9, 1, false, true );
	else if ( kind === 'cost' ) feed( `${ d.name }${ d.cost ? ` –${ thousands( d.cost ) }` : '' }`, d.detail, 1.7, 1, false, true );
	else if ( kind === 'crash' ) { sound?.crash( d.power, d.block ); sparks( 14 ); }
	else if ( kind === 'scrape' ) {

		scrapeTimer = 0.1;
		if ( feedTimer < 0.9 || $( 'feedmain' ).classList.contains( 'bad' ) ) feed( `Scraping${ d.cost ? ` –${ thousands( d.cost ) }` : '' }`, badges.scrape > 30 ? `${ Math.floor( badges.scrape / 10 ) * 10 } m along the rail` : 'Get off the rail!', 0.5, 1, false, true );
		if ( Math.random() < 0.6 ) sparks( 1 );

	}

} );

function savePoints() {   // returns the line for the finish message

	style.points = Math.round( style.points );
	const record = ! lap.mixed && style.points > bestPoints;
	if ( record ) { bestPoints = style.points; store.set( recordKey( 'points' ), bestPoints ); }
	return style.points ? `${ thousands( style.points ) } points${ record ? ', a record!' : '' }` : '';

}

// ---------- Speed camera photo ----------
// Due after a flash, taken in the next frame
const photo = new Photo( $( 'photo' ) );
let photoDue = null;

function takePhoto() {

	night?.flash();
	const shot = photo.take( renderer, scene, world, photoDue, model.root.position, VEHICLES[ vehicleId ].name, car.tuning.topSpeed, [ ghostCar.root ] );
	album.add( vehicleId, { ...shot, track: track.name + ( night ? ' by night' : '' ) + ( rain ? ` ${ WEATHER[ skyOver( trackId ) ].by }` : '' ) } );
	badges.fined( shot.fine );
	if ( school ) school.photo = shot;
	photoDue = null;

}

function hidePhoto() { photoDue = null; photo.hide(); }

// ---------- Choosing a vehicle ----------
// Models once built are kept, the detailed ones take a while: id -> { model, fresh }
const models = new Map(), ghosts = new Map();
function kept(store, id, build) {

	if (!store.has(id)) { const model = build(id); store.set(id, { model, fresh: freshen(model) }); }
	const { model, fresh } = store.get(id);
	fresh();
	return model;

}

// keep: this is the player's choice, not only for the tutorial
function chooseVehicle( id, keep = true ) {

	if ( ! VEHICLES[ id ] ) id = 'buggy';
	if ( model ) { discharge( model ); model.root.removeFromParent(); }
	cabin?.dispose(); cabin = null;
	vehicleId = id; shocked = false; if ( car ) car.orgone = false;
	model = kept(models, id, buildCar);   // its ghost only comes with the track, see prepare
	springs.tow( VEHICLES[ id ].trailer ); ghostTow.tow( VEHICLES[ id ].trailer );
	if ( keep ) { mine = id; store.set( 'vehicle', id ); }

	let saved = null;
	try { saved = JSON.parse( store.get( setupKey() ) ); } catch { /* never mind */ }
	const tune = saved && ( saved.id === 'eigen' || PRESETS[ saved.id ] ) ? saved.id : 'original', fresh = setupValues( VEHICLES[ id ].set, tune === 'eigen' ? 'original' : tune );
	setup = tune;
	Object.assign( TUNING, fresh, tune === 'eigen' ? Object.fromEntries( Object.entries( saved.values || {} ).filter( ( [ k, v ] ) => k in TUNING && isFinite( v ) ) ) : {} );
	showSetup();
	$( 'nitro' ).hidden = ! TUNING.nitroTime;
	$( 'nitroname' ).textContent = VEHICLES[ id ].boost || 'Nitro';
	sound?.voice( VEHICLES[ id ].sound );

}

// ---------- Loading a track ----------
const ids = Object.keys( TRACKS ), built = Object.fromEntries( ids.map( ( id ) => [ id, buildTrack( TRACKS[ id ] ) ] ) );

function disposeScene( s ) {

	s.traverse( ( o ) => {

		o.geometry?.dispose();
		if ( o.material ) { o.material.map?.dispose(); o.material.userData.lit?.dispose(); o.material.dispose(); }
		if ( o.isInstancedMesh ) o.dispose();
		if ( o.isLight && o.shadow ) o.shadow.dispose();

	} );

}

// In one go, for the console
function load( id ) { for ( const work = prepare( id ); ! work.next().done; ); }

// Realistic physics, a prototype (chassis.js): everywhere but in multiplayer, the tutorial and a city without police, and only with the gamepad, because keys know no half throttle. Always with the Stock setup, so that everybody drives the same car, and with records of its own
let byPad = false;
// Sugar shock, the secret mode of the buggy (shock.js): until the code is entered again, another vehicle is chosen or the page reloads
let shocked = false;
function shock() {

	if ( vehicleId !== SHOCK.vehicle || school || versus.mode || lap.done || hunt?.nabbed ) return;
	shocked = ! shocked;
	mount(); revoice();
	sound?.fanfare( shocked ? 5 : 1 );
	toast( shocked ? `Sugar shock!\n${ SHOCK.set.cap } km/h. Nothing counts, hold on tight` : 'Sugar shock is over.\nBreathe', 2.6 );

}
// Free energy, the secret mode of the Formula Fizz (orgone.js): until the run starts over
function orgone() {

	if ( school || versus.mode || lap.done || hunt?.nabbed || ! charged( vehicleId, car ) ) return;
	badges.win( 'orgone' );
	car.orgone = true; car.nitro = 1;
	sound?.fanfare( 6 );
	toast( 'Orgone mode!', 2.6 ); feed( 'Physics has left the chat', 'Free energy for this run, but nothing counts', 2.6 );

}
const revoice = () => { const { sound: S } = VEHICLES[ vehicleId ]; sound?.voice( shocked ? { ...S, gears: S.gears.map( ( g ) => g * SHOCK.gears ) } : S ); };
const onPad = () => input.padOn ?? !! input.padName;
const lifelike = ( id = trackId ) => realistic && onPad() && ( chased( id ) || [ 'race', 'gymkhana' ].includes( modeOf( TRACKS[ id ] ) ) ) && !! REAL[ vehicleId ];
function mount() {

	const was = !! car.chassis, real = lifelike();
	byPad = onPad();
	car.mount( real ? shocked ? SHOCK.real : REAL[ vehicleId ] : null );
	car.tuning = shocked ? { ...setupValues( VEHICLES[ vehicleId ].set, 'original' ), ...SHOCK.set } : real ? setupValues( VEHICLES[ vehicleId ].set, 'original' ) : TUNING;
	car.meek = shocked ? SHOCK.meek : null;
	if ( real ) Object.assign( car.chassis, { guard: guarded / 100, abs: antilock } );
	$( 'nitro' ).hidden = ! car.tuning.nitroTime;
	if ( was === real ) return;
	spoil( 'physics changed on the way' );
	loadRecords();

}
// Whoever takes over on the keyboard gets the simple physics, and the other way round
function handover() {

	if ( ! realistic || lap.done || byPad === onPad() ) return;   // whatever is pressed after the run no longer matters
	const was = !! car.chassis;
	mount();
	if ( was !== !! car.chassis ) toast( car.chassis ? 'Gamepad: realistic physics' : 'Keyboard: simple physics', 2 );

}

// In small steps, see loader
function* prepare( id ) {

	stopRerun(); film.now = film.last = null;
	when.now = new Date();
	if ( ! TRACKS[ id ] ) id = 'eisgipfel';
	model.root.removeFromParent(); ghostCar?.root.removeFromParent();
	model = kept(models, vehicleId, buildCar); ghostCar = kept(ghosts, vehicleId, buildGhost);   // also puts out the headlights after a night drive
	cabin?.dispose(); cabin = null;
	if ( scene ) disposeScene( scene );
	trackId = id;
	track = built[ id ];
	car = new Car( track, TUNING, VEHICLES[ vehicleId ].hull );
	car.free = true;
	mount();
	car.begin();
	springs.reset();
	scene = new THREE.Scene();
	world = yield* raiseWorld( scene, track );
	scene.add( model.root, ghostCar.root );
	car.wet = isWet( id ); car.snowy = isSnowy( id ) || !! track.def.snow;   // before the police, they drive on the same road
	hunt = chased( id ) ? new Hunt( track, { car, springs, vehicle: vehicleId }, hunted ) : null;
	if ( hunt ) hunt.calm = ! fighting();
	if ( hunt ) hunt.hope = () => car.fired === 'iskandy' || arms.missiles.some( ( m ) => m.target ) ? 'flying' : car.stack.includes( 'iskandy' ) ? 'ready' : '';
	patrol = []; night = null; copId = copFor( vehicleId );
	wailers?.forEach( ( w ) => { if ( w.voice.spec !== PATROL[ copId ].sound ) w.voice.voice( PATROL[ copId ].sound ); } );
	if ( hunt ) muster();
	const light = sunOver( id );
	daylight( scene, world, light );
	night = light.night ? new Night( scene, world, [ { model, vehicle: vehicleId, beams: 2 }, ...patrol.slice( 0, LOUD ).map( ( m ) => ( { model: m, vehicle: copId, beams: 1 } ) ) ], track.city?.lamps, light.dark ) : null;
	if ( night ) patrol.forEach( ( m ) => night.lamps( m ) );
	chopperView = hunt ? new ChopperView( scene, hunt.chopper, !! night, copId !== COP, fx ) : null;
	soot = new Soot( scene );
	fx = new Effects( scene, track, hunt ? HUNT.trail * 2 / 700 : 1 );   // the marks have to stay as long as the police can read them
	fx.marks.material.color.multiplyScalar( 1 - 0.88 * light.dark );   // marks are unlit and would glow
	rain = isWet( id ) ? new Rain( scene, world, track, fx, light.dark ) : isSnowy( id ) ? new Snowfall( scene, world, track, fx, light.dark, [ model.root, ghostCar.root ] ) : null;
	school = track.school ? new School( track, teach ) : null;
	copilot = school ? null : modeOf( track.def ) === 'race' ? new CoDriver( new Notes( track ) ) : new Quips();
	blackboard = school && new SchoolView( scene, track, school );
	$( 'shopbtn' ).hidden = !! school;
	car.coast = coasting && ! school;
	if ( aided() && Assist.leads( car ) ) racingLine( track );   // work it out now, not while driving
	loadRecords();
	if ( ! school ) store.set( 'track', id );
	loot = new Loot( track, true, [ ...hunt && ! hunt.calm ? [ ...stash( track.city, hunt.net ), ...candles( track.city, hunt.net ) ] : [], ...hiddenShades( track.city ), ...treats( track.city ) ] ); shadesView = new ShadesView( scene ); lootView = new LootView( scene, loot, track.city ? STASH.seen : Infinity ); arms = new Arms( track, armed, struck ); rider = { i: 0, car, style, vehicle: vehicleId, progress: 0 }; arms.sky = hunt?.chopper; arms.smoke = hunt?.smoke; smokeView = hunt && new SmokeView( scene, hunt.smoke ); armsView = new ArmsView( scene, arms, fx ); wrecks = hunt ? new Wrecks( track.city.lamps, bits[ copId ] ??= carBits( copId ) ) : null; wreckView = hunt && new WreckView( scene, wrecks, fx );
	if ( hunt ) night?.streets?.touch( { traverse: ( f ) => f( { material: wreckView.skin } ) } );
	 gateView = new GateView( scene, track ); wasAt = '';
	$( 'license' ).hidden = true;
	resetTimer();
	toast( track.name + ( night || rain ? '\n' + [ night && 'by night', rain && WEATHER[ skyOver( id ) ].by ].filter( Boolean ).join( ', ' ) : '' ) );
	chase.snap = true;
	fitMap();
	Object.assign( game, { car, track, id } );
	closeMenu();

}

// Long tracks take seconds to build. The work is cut into slices, in between the browser gets to draw the bar.
// Messages instead of animation frames: those would leave most of the time unused at a low frame rate
const relay = new MessageChannel();
relay.port1.onmessage = () => { if ( loader.work ) loader.step(); };
const loader = {
	work: null, done: null, since: 0,
	start( name, work, done ) {

		Object.assign( this, { work, done, since: performance.now() } );
		$( 'buildname' ).textContent = name;
		$( 'menu' ).inert = $( 'lobby' ).inert = true;
		this.show( 0 );
		relay.port2.postMessage( 0 );

	},
	show( part ) {

		$( 'build' ).hidden = ! this.work || performance.now() - this.since < 150;   // short tracks are there before the bar could be
		$( 'buildbar' ).style.width = `${ part * 100 }%`;
		$( 'buildmeter' ).setAttribute( 'aria-valuenow', Math.round( part * 100 ) );

	},
	step() {

		const until = performance.now() + 14;
		let part = 0;
		try {

			while ( performance.now() < until ) {

				const { done, value } = this.work.next();
				if ( done ) { this.end(); this.done?.(); return; }
				part = value;

			}

		} catch ( e ) { this.end(); throw e; }

		this.show( Math.min( 1, part ) );
		relay.port2.postMessage( 0 );

	},
	end() {

		this.work = null;
		$( 'menu' ).inert = $( 'lobby' ).inert = false;
		this.show( 0 );
		then = performance.now(); acc = 0;

	},
};

// Oil and missiles, see arms.js
function armed( kind, r, d ) {

	if ( kind !== 'lock' && kind !== 'smoke' ) noted( kind, kind === 'boom' ? { aim: { ...d.aim }, sky: ! d.target } : {} );
	if ( kind === 'launch' ) sound?.launch();
	else if ( kind === 'boom' ) { if ( d.hits ) armsView.blast( d.aim, d.hits ); else armsView.boom( d.aim, ! d.target ); if ( burst || ! d.target ) sound?.blast( burst ? 'cop' : 'fireworks' ); else sound?.boom( 0.6 ); burst = false; }
	else if ( kind === 'smoke' ) sound?.hiss( SMOKE.burn );
	else if ( kind !== 'lock' ) sound?.splat();
	if ( kind === 'slip' && r === rider ) feed( 'Slipped on your own oil!', 'Serves you right', 1, 1, false, true );

}

// ---------- Start screen ----------
// page: 'main' | 'car' | 'track'. mode: one of MODES, '' just looks at the cars. pick: the level, one per mode is kept
const menu = { open: false, page: 'main', mode: 'race', pick: 'eisgipfel', rev: 0, spool: 0 };
const levels = ( mode = menu.mode ) => ids.filter( ( id ) => MODES[ mode ].has( TRACKS[ id ] ) );
const cars = Object.keys( VEHICLES );

$( 'dots' ).innerHTML = cars.map( ( id ) => `<button type="button" data-car="${ id }" aria-label="${ VEHICLES[ id ].name }"></button>` ).join( '' );
$( 'stats' ).innerHTML = [ 'Top speed', '0 to 100', 'Grip', 'Grip, loose', 'Nitro' ].map( ( n ) => `<span>${ n }</span><div><i></i></div><b></b>` ).join( '' );
$( 'cards' ).innerHTML = ids.map( ( id ) => `<button type="button" data-track="${ id }"><canvas width="220" height="150"></canvas><strong>${ TRACKS[ id ].name }</strong><span>${ TRACKS[ id ].text }</span><span class="facts"></span><span class="rec"></span><span class="pts"></span><span class="aim"></span></button>` ).join( '' );

function showCar( turn ) {

	// Locked ones can only be looked at, on the page of the vehicles
	const list = menu.page === 'track' ? doors.cars : cars, next = list[ ( list.indexOf( vehicleId ) + turn + list.length ) % list.length ];
	if ( turn ) { chooseVehicle( next, ! doors.locked( next ) ); menu.rev = 0.9; }
	const locked = doors.locked( vehicleId );
	if ( locked ) $( 'shop' ).hidden = true;
	$( 'carbox' ).classList.toggle( 'locked', locked );
	$( 'lock' ).innerHTML = locked ? doors.tasks.map( ( t ) => `<li class="${ t.done ? 'done' : '' }">${ t.name }</li>` ).join( '' ) : '';
	$( 'go' ).disabled = locked;
	$( 'go' ).textContent = locked ? 'Locked' : menu.page === 'track' ? 'Go!' : menu.mode ? 'Continue' : 'Tune';
	garage.show( model );
	const v = VEHICLES[ vehicleId ];
	album.fill( vehicleId );
	$( 'carname' ).textContent = v.name;
	$( 'barname' ).textContent = v.name;
	$( 'cartext' ).textContent = v.text;
	$( 'carrec' ).textContent = menu.mode ? `${ TRACKS[ menu.pick ].name }: ${ bestOf( menu.pick ) || 'no record yet' }` : '';
	const f = facts( vehicleId ), [ speed, accel, grip, nitro ] = v.stats;
	$( 'stats' ).classList.toggle( 'firm', ! f.loose );   // only tyres made for loose ground have a figure of their own there
	document.querySelectorAll( '#stats i' ).forEach( ( bar, k ) => bar.style.width = `${ [ speed, accel, grip, Math.min( 1, f.loose / 2 ), nitro ][ k ] * 100 }%` );
	document.querySelectorAll( '#stats b' ).forEach( ( el, k ) => el.textContent = [ `${ f.top } km/h`, f.zero ? `${ f.zero } s` : 'never', `${ f.grip } g`, `${ f.loose } g`, f.nitro ? `${ f.nitro } s` : 'none' ][ k ] );
	$( 'facts' ).innerHTML = [ `${ thousands( f.ps ) } hp`, `${ thousands( f.nm ) } Nm`, `${ thousands( f.mass ) } kg`, `${ f.drive } drive`, `100 to 0 in ${ f.stop } m`, `${ f.abs ? '✅' : '❌' }ABS`, `${ f.esp ? '✅' : '❌' }ESP` ].map( ( t ) => `<span>${ t }</span>` ).join( '' );
	for ( const b of document.querySelectorAll( '[data-car]' ) ) { b.setAttribute( 'aria-pressed', String( b.dataset.car === vehicleId ) ); b.classList.toggle( 'locked', doors.locked( b.dataset.car ) ); }

}

// Another vehicle while choosing the track: records and medals are its own
function swapCar( turn ) { showCar( turn ); showTracks(); }

// The record of this vehicle, '' without one
function bestOf( id ) {

	if ( practice( id ) ) return '';
	const kind = { race: 'best', chase: 'escape', gymkhana: 'points' }[ modeOf( TRACKS[ id ] ) ], v = parseFloat( store.get( recordKey( kind, id, lifelike( id ) ) ) );
	return ! v ? '' : kind === 'points' ? `${ thousands( v ) } points` : fmt( v );

}

function showTracks() {

	showNight();
	$( 'scoresbtn' ).hidden = practice( menu.pick );
	for ( const b of document.querySelectorAll( '[data-track]' ) ) {

		b.hidden = ! levels().includes( b.dataset.track );
		if ( b.hidden ) continue;
		const id = b.dataset.track, tr = built[ id ], real = lifelike( id ), stock = medals( real ), aim = real ? 'Medals require simple physics' : 'Medals require the Stock setup', ys = tr.samples.map( ( p ) => p.y ), cv = b.querySelector( 'canvas' ), g = cv.getContext( '2d' );
		const q = ( c ) => b.querySelector( c ), time = parseFloat( store.get( recordKey( 'best', id, real ) ) ), goals = medalTimes( id );
		b.setAttribute( 'aria-pressed', String( id === menu.pick ) );
		q( '.facts' ).textContent = `${ Math.round( tr.open ? tr.finishS - tr.startS : tr.length ).toLocaleString( 'en-GB' ) } m, ${ Math.round( Math.max( ...ys ) - Math.min( ...ys ) ) } m ${ tr.open && ys[ 0 ] > ys.at( - 1 ) ? 'drop' : 'elevation gain' }`;
		q( '.rec' ).textContent = time ? `Best time ${ fmt( time ) }${ stock && medalFor( time, id ) ? ', ' + medalFor( time, id ) : '' }` : isNight( id ) || skyOver( id ) !== 'dry' || real ? `No best time ${ [ isNight( id ) && 'by night', WEATHER[ skyOver( id ) ].by, real && 'with realistic physics' ].filter( Boolean ).join( ', ' ) } yet` : 'No best time yet';
		q( '.rec' ).dataset.medal = time && stock ? medalFor( time, id ) || '' : '';
		const pts = parseInt( store.get( recordKey( 'points', id, real ) ) );
		q( '.pts' ).textContent = pts ? `Points record ${ thousands( pts ) }` : '';
		const next = time ? goals.findLastIndex( ( m ) => time > m ) : 2;
		q( '.aim' ).textContent = ! stock ? aim : next < 0 ? 'All gold!' : `${ MEDALS[ next ] } below ${ fmt( goals[ next ] ) }`;
		const f = fitted( tr, cv.width, cv.height, 16 );
		g.clearRect( 0, 0, cv.width, cv.height );
		drawTrack( g, tr, f, 5 );
		if ( tr.stunt ) {

			const top = pts ? medalPoints( id ).findLastIndex( ( m ) => pts < m ) : 2;
			drawStunt( g, tr, f );
			q( '.facts' ).textContent = practice( id ) ? 'Donuts, no clock' : `Free roaming, ${ fmt( tr.stunt.time ).slice( 0, 4 ) } min on the clock`;
			q( '.rec' ).textContent = pts ? `Points record ${ thousands( pts ) }${ stock && medalFor( pts, id ) ? ', ' + medalFor( pts, id ) : '' }` : 'No points record yet';
			q( '.rec' ).dataset.medal = pts && stock ? medalFor( pts, id ) || '' : '';
			q( '.pts' ).textContent = '';
			q( '.aim' ).textContent = ! stock ? aim : top < 0 ? 'All gold!' : `${ MEDALS[ top ] } from ${ thousands( medalPoints( id )[ top ] ) }`;
			if ( practice( id ) ) { q( '.rec' ).textContent = 'Just for practice'; q( '.rec' ).dataset.medal = q( '.aim' ).textContent = ''; }

		}

		if ( tr.city ) {

			const [ x0, x1, z0, z1 ] = tr.city.area;
			q( '.facts' ).textContent = `Free roaming, ${ x1 - x0 } × ${ z1 - z0 } m of a real city`;
			const long = parseFloat( store.get( recordKey( 'escape', id, real ) ) );
			q( '.rec' ).textContent = ! chased( id ) ? 'No police, just a drive' : long ? `Longest escape ${ fmt( long ) }` : 'Get away from the police!';
			q( '.aim' ).textContent = ''; q( '.rec' ).dataset.medal = ''; if ( ! chased( id ) ) q( '.pts' ).textContent = '';

		}

		if ( id === menu.pick ) b.scrollIntoView( { block: 'nearest' } );

	}

}

function showNight() {

	$( 'scoresbtn' ).hidden = menu.page !== 'track' || practice( menu.pick );
	$( 'copbtn' ).hidden = menu.page !== 'track' || ! TRACKS[ menu.pick ].city;
	$( 'copbtn' ).textContent = chased( menu.pick ) || ! TRACKS[ menu.pick ].city ? fighting() ? 'Police: on' : 'Police: patrol' : 'Police: off';
	$( 'copbtn' ).setAttribute( 'aria-pressed', String( chased( menu.pick ) ) );
	$( 'rainbtn' ).hidden = menu.page !== 'track' || skies( TRACKS[ menu.pick ] ).length < 2;
	$( 'rainbtn' ).textContent = `Weather: ${ WEATHER[ skyOver( menu.pick ) ].name.toLowerCase() }`;
	showWeather( false );

}

// The list of what the sky can do on this track
function showWeather( on ) {

	$( 'weather' ).hidden = ! on; $( 'rainbtn' ).setAttribute( 'aria-expanded', String( on ) );
	if ( on ) weatherList.show( skyOver( menu.pick ) );

}

function togglePolice() {

	if (menu.page !== 'track' || !TRACKS[menu.pick].city) return;
	store.set('police', chased(menu.pick) ? '0' : '1');
	showTracks();

}

function toggleRain() {

	if ( menu.page !== 'track' || skies( TRACKS[ menu.pick ] ).length < 2 ) return;
	showWeather( $( 'weather' ).hidden );

}

function openMenu( page = 'main' ) {

	stopRerun();
	if ( hunt?.nabbed ) { hunt.settle(); boardIn = 0; }
	board.hide();
	pause( false );
	if ( car ) car.orgone = false;   // free energy stays on the track
	$( 'license' ).hidden = true;
	if ( parked ) { chooseVehicle( parked ); parked = null; }
	if ( page !== 'car' && doors.locked( vehicleId ) ) chooseVehicle( doors.locked( mine ) ? 'buggy' : mine );
	if ( page === 'track' && ! menu.mode ) page = 'car';
	input.enter();
	sound?.scratch( 0 ); sound?.rain( 0 ); sound?.tram( null, 0 ); sound?.rotor( null ); listen( 0, true );
	menu.open = true;
	menu.page = page;
	document.body.classList.add( 'inmenu' );
	$( 'shop' ).hidden = $( 'help' ).hidden = true; showWeather( false );
	$( 'menu' ).hidden = false;
	$( 'mainpage' ).hidden = page !== 'main';
	$( 'carpage' ).hidden = page !== 'car';
	$( 'trackpage' ).hidden = page !== 'track';
	album.show( - 1 );
	badgeCase.show( false ); settings.show( false );
	$( 'badgecount' ).textContent = badgeCase.tally();
	const mode = MODES[ menu.mode ];
	$( 'step' ).textContent = page === 'main' ? '' : ! mode ? 'Garage: have a look around' : `${ mode.name }: ${ page === 'car' ? 'Choose your vehicle' : mode.ask }`;
	$( 'go' ).hidden = $( 'back' ).hidden = $( 'setbtn' ).hidden = page === 'main';
	showKeys();
	showCar( 0 );
	showNight();
	if ( page === 'track' ) showTracks();
	if ( page === 'main' ) mainList.show( menu.last ); else document.activeElement?.blur();

}

function closeMenu() {

	menu.open = input.menu = false;
	$( 'menu' ).hidden = true;
	document.body.classList.remove( 'inmenu' );
	then = performance.now(); acc = 0;

}

function goOn() {

	if ( loader.work ) return;
	if ( ! $( 'help' ).hidden ) { $( 'help' ).hidden = true; return; }
	if ( menu.page === 'car' ) { if ( doors.locked( vehicleId ) ) return; if ( menu.mode ) openMenu( 'track' ); else toggleShop(); }
	else {

		store.set( `pick.${ menu.mode }`, menu.pick );
		const first = ! store.get( 'seen' );
		loader.start( TRACKS[ menu.pick ].name, prepare( menu.pick ), () => { $( 'help' ).hidden = ! first; store.set( 'seen', '1' ); } );

	}

}

function goBack() {

	if ( ! $( 'help' ).hidden ) $( 'help' ).hidden = true;
	else if ( ! $( 'shop' ).hidden ) toggleShop();
	else if ( album.open >= 0 ) album.show( - 1 );
	else if ( menu.page === 'track' ) openMenu( 'car' );
	else if ( menu.page === 'car' ) openMenu();

}

function toggleHelp() { $( 'help' ).hidden = ! $( 'help' ).hidden; $('help').scrollTop = 0; }

// The controls do not fit on most screens. Returns whether they were there to be scrolled
function scrollHelp(dir) {

	if ($('help').hidden || dir !== 'up' && dir !== 'down') return false;
	$('help').scrollBy(0, dir === 'up' ? -80 : 80);
	return true;

}

// ---------- Main menu ----------
const enterMode = ( mode ) => () => {

	menu.mode = mode; menu.last = mode || 'garage';
	const kept = store.get( `pick.${ mode }` );
	if ( mode && ! levels().includes( menu.pick ) ) menu.pick = levels().includes( kept ) ? kept : levels()[ 0 ];
	openMenu( 'car' );

};

const mainList = new List( 'mainlist', [
	{ id: 'again', name: 'Continue', hide: () => ! TRACKS[ store.get( 'track' ) ],
		note() { const id = store.get( 'track' ); return `${ MODES[ modeOf( TRACKS[ id ] ) ].name }: ${ TRACKS[ id ].name }, ${ VEHICLES[ vehicleId ].name }`; },
		run() { menu.pick = store.get( 'track' ); menu.mode = modeOf( TRACKS[ menu.pick ] ); menu.last = 'again'; menu.page = 'track'; goOn(); } },
	{ id: 'school', name: 'Tutorial', note: () => license() ? 'You have your license. Drive it again' : 'New here? Get your license first', run() { menu.last = 'school'; learn(); } },
	...Object.entries( MODES ).map( ( [ id, m ] ) => ( { id, name: m.name, note: m.note, run: enterMode( id ) } ) ),
	{ id: 'versus', name: 'Multiplayer', note: 'Up to four on one screen, the computer fills up', run() { menu.last = 'versus'; openVersus(); } },
	{ id: 'online', name: 'Online', note: 'Race your friends over the net, by invitation only', hide: () => !server(), run() { menu.last = 'online'; openOnline(); } },
	{ id: 'garage', name: 'Garage', note: 'Vehicles, tuning and speed camera photos', run: enterMode( '' ) },
	{ id: 'shots', name: 'Screenshots', note: () => `Take one while driving: P${ input.padName && ! input.wheel.pad ? ` or ${ padButton( 5 ) }` : '' }`, run: () => showGallery() },
	{ id: 'badges', name: 'Badges', note: () => badgeCase.tally(), key: 4, run: () => nav( 'badges' ) },
	{ id: 'settings', name: 'Settings', key: 5, run: () => settings.show( true ) },
	{ id: 'controls', name: 'Controls', key: 2, run: () => toggleHelp() },
] );

const weatherList = new List( 'weatherlist', Object.entries( WEATHER ).map( ( [ id, w ] ) => ( { id, name: w.name, note: w.note, hide: () => ! skies( TRACKS[ menu.pick ] ).includes( id ),
	run() { forecast.set( menu.pick, TRACKS[ menu.pick ], id ); showWeather( false ); showTracks(); $( 'rainbtn' ).focus(); $( 'rainbtn' ).blur(); } } ) ) );

// ---------- Pause ----------
const pausing = () => ! $( 'pause' ).hidden;

// Everything stands still, the picture stays. first: the entry to start from
function pause( on, first ) {

	if ( on === pausing() ) return;
	$( 'pause' ).hidden = ! on;
	$( 'help' ).hidden = $( 'shop' ).hidden = true;
	if ( on ) {

		input.enter();
		pauseList.show( first );

	} else {

		settings.show( false );
		input.menu = false;
		document.activeElement?.blur();
		if ( versus.race ) versus.hush( false );
		then = performance.now();

	}

	hum();

}

const pauseList = new List( 'pauselist', [
	{ id: 'resume', name: 'Resume', note: () => versus.net ? 'The others do not wait for you' : '', hide: () => ! versus.mode && lap.done, run: () => pause( false ) },
	{ id: 'restart', name: () => ! versus.mode && lap.done ? 'Again' : 'Restart', run() { pause( false ); if ( versus.mode ) versus.start(); else restart(); }, hide: () => versus.looksOn },
	{ id: 'level', name: 'Change track', hide: () => !! school || versus.looksOn, run() { if ( versus.mode ) { pause( false ); versus.pickTrack(); return; } menu.mode = modeOf( track.def ); menu.pick = trackId; openMenu( 'track' ); } },
	{ id: 'car', name: 'Change vehicle', hide: () => !! versus.mode || !! school, run() { menu.mode = modeOf( track.def ); menu.pick = trackId; openMenu( 'car' ); } },
	{ id: 'lobby', name: 'Back to the lobby', note: 'Other vehicles or players', hide: () => ! versus.mode || versus.looksOn, run() { pause( false ); versus.lobby(); } },
	{ id: 'replay', name: 'Replay', note: () => track.open ? 'All of it or the highlights, also as a video' : 'Your last lap, also as a video', hide: () => !! versus.mode || ! film.last, run() { pause( false ); startRerun(); } },
	{ id: 'scores', name: 'Highscores', hide: () => !! versus.mode || !! school || practice(), run: () => openBoard( trackId, true ) },
	{ id: 'shots', name: 'Screenshots', run: () => showGallery() },
	{ id: 'settings', name: 'Settings', run: () => settings.show( true ) },
	{ id: 'controls', name: 'Controls', run: () => toggleHelp() },
	{ id: 'quit', name: 'Main menu', run() { pause( false ); if ( versus.mode ) versus.close(); else openMenu(); } },
] );

function showGallery() { input.enter(); $( 'help' ).hidden = true; gallery.show(); }

function nav( dir ) {

	if ( loader.work ) return;
	if ( licenseOpen() ) { if ( dir === 'ok' || dir === 'back' ) openMenu(); return; }
	if ( settings.open ) { settings.nav( dir ); return; }
	if ( board.open ) { board.nav( dir ); return; }
	if ( gallery.open ) { gallery.nav( dir ); return; }
	if ((pausing() || !versus.mode && !badgeCase.open) && scrollHelp(dir)) return;
	if ( dir === 'scores' ) { if ( ! versus.mode && ! pausing() && ! badgeCase.open && menu.page === 'track' && ! practice( menu.pick ) ) openBoard( menu.pick ); return; }
	if ( pausing() ) {

		if ( ! $( 'help' ).hidden ) { if ( dir === 'back' || dir === 'ok' ) $( 'help' ).hidden = true; }
		else if ( dir === 'back' ) pause( false );
		else if ( dir === 'settings' ) settings.show( true );
		else if ( dir === 'help' ) toggleHelp();
		else pauseList.nav( dir );
		return;

	}

	if ( versus.mode ) { versus.act( 'keys', dir ); return; }
	if ( badgeCase.open ) {

		if ( dir === 'up' || dir === 'left' ) badgeCase.scroll( - 1 );
		else if ( dir === 'down' || dir === 'right' ) badgeCase.scroll( 1 );
		else badgeCase.show( false );
		return;

	}

	if ( ! $( 'weather' ).hidden ) { if ( ! weatherList.nav( dir ) ) showWeather( false ); return; }
	if ( menu.page === 'track' && ( dir === 'help' || dir === 'fight' ) ) { togglePolice(); return; }   // X or F
	if ( [ 'level', 'dice', 'fight', 'aid', 'pedals', 'delete' ].includes( dir ) ) return;   // only in the lobby
	if ( menu.page === 'main' && $( 'help' ).hidden && mainList.nav( dir ) ) return;
	if ( dir === 'settings' ) settings.show( true );
	else if ( dir === 'badges' ) { if ( menu.page !== 'track' ) { $( 'help' ).hidden = true; const d = license(); $( 'licensekept' ).hidden = ! d; if ( d ) showLicense( $( 'licensekept' ), d ); badgeCase.show( true ); } else toggleRain(); }
	else if ( dir === 'rain' ) toggleRain();
	else if ( dir === 'ok' ) goOn();
	else if ( dir === 'back' ) goBack();
	else if ( dir === 'help' ) toggleHelp();
	else if ( menu.page === 'car' ) { if ( dir === 'left' ) showCar( - 1 ); if ( dir === 'right' ) showCar( 1 ); if ( dir === 'down' ) album.step( 1 ); if ( dir === 'up' ) album.step( - 1 ); }
	else if ( menu.page === 'track' ) {

		if ( dir === 'up' || dir === 'down' ) { swapCar( dir === 'up' ? - 1 : 1 ); return; }
		const d = dir === 'left' ? - 1 : 1, L = levels();
		menu.pick = L[ ( L.indexOf( menu.pick ) + d + L.length ) % L.length ];
		showTracks();

	}

}

for ( const b of document.querySelectorAll( '#rerun [data-act]' ) ) b.addEventListener( 'click', ( e ) => { ( rerun || versus.rerun )?.act( b.dataset.act ); if ( e.detail ) b.blur(); } );
const press = ( id, fn ) => $( id ).addEventListener( 'click', ( e ) => { fn(); if ( e.detail ) $( id ).blur(); } );
press( 'prev', () => showCar( - 1 ) );
press( 'next', () => showCar( 1 ) );
press( 'barprev', () => swapCar( - 1 ) );
press( 'barnext', () => swapCar( 1 ) );
press( 'go', goOn );
press( 'back', goBack );
press( 'licensego', () => openMenu() );
press( 'badgesbtn', () => nav( 'badges' ) );
press( 'badgesclose', () => badgeCase.show( false ) );
press( 'setbtn', () => settings.show( true ) );
press( 'setclose', () => settings.show( false ) );
press( 'scoresbtn', () => nav( 'scores' ) );
press( 'rainbtn', toggleRain );
press( 'copbtn', togglePolice );
press( 'menubtn', () => { if ( ! licenseOpen() && ! board.open ) pause( true ); } );
for ( const b of document.querySelectorAll( '[data-car]' ) ) b.addEventListener( 'click', () => { showCar( cars.indexOf( b.dataset.car ) - cars.indexOf( vehicleId ) ); b.blur(); } );
for ( const b of document.querySelectorAll( '[data-track]' ) ) b.addEventListener( 'click', () => { menu.pick = b.dataset.track; goOn(); } );

// ---------- Input ----------
const input = new Input( {
	hold( side ) {

		if ( side === 'left' || side === 'right' ) { if ( settings.open ) settings.nav( side ); return; }
		// Up and down only in the main menu and the pause (the user's wish)
		if ( loader.work || licenseOpen() || settings.open || board.open || gallery.open || badgeCase.open ) return;
		if ((pausing() || menu.open && !versus.mode) && scrollHelp(side) || !$('help').hidden) return;
		if ( pausing() ) pauseList.nav( side ); else if ( menu.open && menu.page === 'main' && ! versus.mode ) mainList.nav( side );

	},
	start() { $( 'help' ).hidden = true; },
	wheel( text ) { $( 'wheelsay' ).textContent = text; },
	reset() { if ( versus.mode ) { versus.act( 'keys', 'reset' ); return; } if ( hunt?.done ) return; if ( hunt?.close ) { toast( 'No beaming away from the police!' ); return; } style.lose(); car.rescue(); chase.snap = true; },
	power: () => { if ( versus.mode ) versus.act( 'keys', 'power' ); else if ( ! lap.done ) {

		// Without a clear view of the helicopter the missile stays in the car
		if ( car.stack.at( - 1 ) === 'stinger' && hunt?.chopper.here && ! hunt.chopper.down && ! arms.locks( car ) ) { toast( 'No lock!\nThe helicopter has to be in plain view', 1.8 ); return; }
		usePower( car, style );

	} },
	shot() { if ( versus.mode ) versus.act( 'keys', 'shot' ); else shotDue = true; },
	restart: () => versus.mode ? versus.act( 'keys', 'start' ) : restart(),
	shock, orgone,
	show: ( act ) => { if ( versus.mode ) versus.act( 'keys', act ); else rerun?.act( act ); },
	toggleGhost: () => versus.mode || toggleGhost(),
	toggleShop: () => versus.mode || toggleShop(),
	pause: () => versus.mode ? versus.act( 'keys', 'select' ) : pause( true ),
	start9: () => lap.done ? restart() : pause( true ),   // Start on the gamepad
	nav,
} );

// Joy-Con wheel, only where the browser can do it
$( 'wheelbox' ).hidden = ! Wheel.possible;
$( 'lock' ).value = parseInt( store.get( 'wheellock' ) ) || 45;
function setLock() { input.wheel.lock = + $( 'lock' ).value; $( 'lockout' ).textContent = $( 'lock' ).value; }
setLock();
$( 'lock' ).addEventListener( 'input', () => { setLock(); store.set( 'wheellock', $( 'lock' ).value ); } );
$( 'wheelbtn' ).addEventListener( 'click', () => { input.wheel.connect(); $( 'wheelbtn' ).blur(); } );

// ---------- Sound ----------
// Browsers only allow sound after a click or key press, a gamepad does not count.
let sound = null, muted = false;
muted = store.get( 'muted' ) === '1';
// Volume in percent, 100 is SOUND.volume. Squared, because that is how ears count
const LOUDEST = SOUND.volume;
let volume = Math.min( 100, Math.max( 0, parseInt( store.get( 'volume' ) ?? 100 ) || 0 ) );
SOUND.volume = LOUDEST * ( volume / 100 ) ** 2;

function setVolume( v ) {

	volume = v;
	store.set( 'volume', v );
	SOUND.volume = LOUDEST * ( v / 100 ) ** 2;
	if ( muted && v ) toggleMute(); else sound?.setMuted( muted );
	if ( performance.now() - chimed > 150 && ! pausing() ) { chimed = performance.now(); sound?.chime( 2 ); }   // to hear what you get

}

let chimed = 0;

function showMute() {

	$( 'mute' ).textContent = muted ? 'Sound off' : 'Sound on';
	$( 'mute' ).setAttribute( 'aria-pressed', String( ! muted ) );
	sound?.setMuted( muted || !! rerun );   // the replay has sounds of its own

}

function wake() {

	try {

		if ( ! sound ) { sound = game.sound = new Sound( new AudioContext(), VEHICLES[ vehicleId ].sound ); showMute(); plugged(); }
		if ( sound.ctx.state !== 'running' ) hum();

	} catch ( e ) { console.warn( 'No sound:', e ); }

}

// No sound while pausing or in the background. The clock of the sound stops as well, so it goes on where it was
function hum() { if ( document.hidden || pausing() ) sound?.ctx.suspend(); else sound?.ctx.resume(); }

// 5.1 as soon as the output has six channels, unless something else is chosen. Outputs may come and go
let around = OUTPUTS.includes( store.get( 'surround' ) ) ? store.get( 'surround' ) : 'six';
function plugged() { if ( ! sound ) return; const r = room( sound.ctx ); r.wanted = around; r.check(); if ( settings?.open ) settings.fill(); }
navigator.mediaDevices?.addEventListener?.( 'devicechange', plugged );
function setAround( n ) {

	around = OUTPUTS[ n ];
	store.set( 'surround', around );
	plugged();
	if ( sound && ! pausing() && ! muted ) { const r = room( sound.ctx ); r.level = SOUND.volume; r.test(); }

}

function toggleMute() {

	muted = ! muted;
	store.set( 'muted', muted ? '1' : '0' );
	showMute();

}

for ( const type of [ 'keydown', 'pointerup' ] ) addEventListener( type, wake );
addEventListener( 'keydown', ( e ) => { if ( e.code === 'KeyM' && ! e.repeat && ! e.ctrlKey && ! e.metaKey ) toggleMute(); } );
$( 'mute' ).addEventListener( 'click', () => { toggleMute(); $( 'mute' ).blur(); } );
document.addEventListener( 'visibilitychange', hum );
showMute();

// ---------- Camera and car ----------
const chase = new Chase( camera ), mirror = new Mirror( renderer, $( 'mirror' ), tube );
let mirrored = store.get( 'mirror' ) !== 'off';
let cockpit = store.get( 'cockpit' ) === 'on', riding = false, cabin = null, copilot = null;   // the driver's view: wanted, and on right now; what there is to see of the car then, and what it has to say there: pace notes and a few remarks in races, all sorts of remarks in chase and Gymkhana
let gentle = store.get( 'easy' ) === 'on';   // easy chase, only in debug mode, from the next start on
const debug = new Debug( renderer, $( 'debug' ), $( 'times' ) );
debug.set( store.get( 'debug' ) === 'on' );
const whereabouts = () => `${ trackId }${ track.city ? '' : ` ${ car.where.s.toFixed( 0 ) } m` }\nx ${ car.x.toFixed( 1 ) }  z ${ car.z.toFixed( 1 ) }\nheight ${ car.y.toFixed( 1 ) }  heading ${ Math.round( ( car.yaw * 180 / Math.PI % 360 + 360 ) % 360 ) }°`;

function draw( dt, t ) {

	const at = pose( car, model, springs, dt, t, chase.snap );
	hunt?.cops.forEach( ( cop, i ) => { if ( ! patrol[ i ] ) return; /* still looking for a place to turn up */ patrol[ i ].root.visible = cop.here; if ( cop.here ) { pose( cop.car, patrol[ i ], cop.springs, dt, t, cop.snap ); cop.snap = false; } } );
	input.sky = !! hunt?.chopper.here;
	chase.gaze = input.look && hunt?.chopper.here ? hunt.chopper : null;
	chase.follow( car, at, style, model.flare, dt );
	// From outside again when the car is lost and when the run is over, there is more to see
	const inside = cockpit && ! car.falling && ! car.sunk && ! lap.done;
	if ( inside ) {

		if ( ! cabin && hasCabin( vehicleId ) ) { cabin = new Cabin( vehicleId ); scene.add( cabin.root ); night?.streets?.touch( cabin.root ); }
		chase.ride( model, vehicleId, car, model.flare, dt, ! riding, cabin );
		cabin?.update( dt, car, car.chassis?.rpm ?? sound?.rpm ?? 0, !! rain, map, copilot?.read( car, dt, { hunt, shift } ) );

	}
	riding = inside;
	if (night) night.inside = inside;
	document.body.classList.toggle( 'dials', inside && !! cabin?.lives.length );   // speed and nitro are on displays of its own, which the usual ones would cover
	chopperView?.update( dt, car );
	showGhost( dt );
	world.follow( at.x, at.y, at.z );
	world.update( dt, [ { car, vehicle: vehicleId } ] );
	fx.update( dt ); soot.feed( model, dt, ! car.sunk ); soot.update( dt );
	shadesView.update( dt, car ); lootView.update( dt, car ); armsView.update( dt ); smokeView?.update( dt ); wreckView?.update();
	gateView.update( dt, [ car ], style.gateLog );
	blackboard?.update( dt, car, keysNow( input.padOn ?? !! input.padName, !! input.wheel.pad ) );
	if ( night && hunt ) {

		const near = closest();
		for ( let i = 0; i < LOUD; i ++ ) if ( near[ i ] ) night.rigs[ i + 1 ].model = patrol[ near[ i ].i ];
		night.update( [ car, ...Array.from( { length: LOUD }, ( _, i ) => near[ i ]?.car || { gone: true } ) ], dt );

	} else night?.update( [ car ], dt );
	rain?.update( car, camera, dt );
	world.mist?.see( camera );
	sound?.rain( rain && ! rain.snow ? 1 : 0 );
	if ( photoDue ) takePhoto();
	const out = input.peek ?? null;
	if ( out !== null ) chase.peek( model, out );
	if ( out !== null || inside ) model.root.visible = false;
	if ( cabin ) cabin.root.visible = inside && out === null;
	if ( shotDue ) { shotDue = false; gallery.take( renderer, { track: track.name, car: VEHICLES[ vehicleId ].name }, innerWidth * devicePixelRatio, innerHeight * devicePixelRatio, () => renderer.render( scene, camera ) ); sound?.shutter(); toast( 'Click!', 0.6 ); }
	renderer.render( scene, camera );
	model.root.visible = true;
	if ( cabin ) cabin.root.visible = false;
	soot.mesh.visible = false;   // the mirror is to stay of use
	mirror.draw( scene, mirrored && !! hunt?.out.length && ! hunt.calm && ! hunt.done, at, chase.yaw, model.root, dt, hunt ? { seen: hunt.seen, threat: hunt.threat, cracked: hunt.warned !== null, cops: hunt.out.length } : {} );
	soot.mesh.visible = true;

}

const stare = new Stare(), jingle = new Jingle();
let wasCarton = 0;
function afterStep() {

	if ( car.event === 'fall' && ! ( lap.n && ! lap.done ) ) toast( track.city ? 'Splash!' : 'You fell off!' );
	if ( track.city && car.hit > 2.5 ) sound?.crash( Math.min( 1, car.hit / 15 ), false );   // otherwise the points do that
	if ( car.event === 'astray' ) toast( 'Lost! Find a ramp' );
	if ( car.cut ) toast( 'No shortcuts!' );
	if ( car.event === 'respawn' ) { chase.snap = true; springs.reset(); }
	trails( car, model, fx, springs.trailer );
	if ( hunt && hunt.warned !== null && ! car.sunk && Math.random() < 0.3 ) fx.puff( car.x + Math.sin( car.yaw ) * 0.9, car.y + 0.3, car.z + Math.cos( car.yaw ) * 0.9, 0.9 );   // steam from under the bonnet
	if ( hunt ) for ( const { car: c, daze } of hunt.out ) if ( daze > 0 && Math.random() < 0.3 ) fx.puff( c.x + Math.sin( c.yaw ) * 0.9, c.y + 0.3, c.z + Math.cos( c.yaw ) * 0.9, 1.4 );
	if ( hunt ) for ( const c of closest() ) trails( c.car, patrol[ c.i ], fx, null, true );
	rumble.feel( car, model );
	if ( car.dashed && track.city ) sound?.fizz( car.boost );
	if ( car.splash ) sound?.splash( Math.min( 1, car.splash / 20 ) );
	if ( car.touching.carton && ! wasCarton ) sound?.thump( Math.min( 0.5, car.speed / 30 ) );
	wasCarton = car.touching.carton;
	if ( car.landed ) { sound?.thump( Math.min( 1, car.landed ) ); }

}

// ---------- Display ----------
const map = $( 'map' ), mg = map.getContext( '2d' );
// Fit the course into a picture, for the minimap and the track selection
function fitted( tr, w, h, pad ) {

	const xs = tr.samples.map( ( p ) => p.x ), zs = tr.samples.map( ( p ) => p.z );
	if ( tr.stunt?.pitch ) { xs.push( tr.stunt.home.x + 8 ); zs.push( tr.stunt.pitch.yard[ 3 ] ); xs.push( tr.stunt.pitch.yard[ 0 ] ); }
	const minX = Math.min( ...xs ), maxX = Math.max( ...xs ), minZ = Math.min( ...zs ), maxZ = Math.max( ...zs );
	const k = Math.min( ( w - pad ) / ( maxX - minX ), ( h - pad ) / ( maxZ - minZ ) );
	return { k, x: ( x ) => w / 2 - ( x - ( minX + maxX ) / 2 ) * k, y: ( z ) => h / 2 - ( z - ( minZ + maxZ ) / 2 ) * k };

}

// A city from above, north at the top, k pixels per metre
const plans = new Map();
function cityPlan( city, k ) {

	if ( plans.has( k ) ) return plans.get( k );
	const [ x0, x1, z0, z1 ] = city.area, cv = document.createElement( 'canvas' ), g = cv.getContext( '2d' );
	cv.width = ( x1 - x0 ) * k; cv.height = ( z1 - z0 ) * k;
	g.setTransform( k, 0, 0, k, - x0 * k, - z0 * k );
	const line = ( P ) => { g.beginPath(); for ( const p of P ) g.lineTo( ...p ); };
	g.fillStyle = 'rgba(53,19,122,.55)'; g.fillRect( x0, z0, x1 - x0, z1 - z0 );
	g.fillStyle = C.blue; for ( const w of city.water ) { line( w.rings[ 0 ] ); g.fill(); }
	g.strokeStyle = C.white; g.lineJoin = g.lineCap = 'round';
	for ( const s of city.streets ) { line( s.P ); g.globalAlpha = s.flags & 1 ? 0.35 : 1; g.lineWidth = Math.max( s.width, 1 / k ); g.stroke(); }
	plans.set( k, cv );
	return cv;

}

// Squares the player has explored, until there is a badge for it. x, z: the corner of the area on the canvas, k: pixels per metre
function drawFields( g, id, city, x, z, k ) {

	if ( badges.got[ 'explore.' + id ] ) return;
	g.fillStyle = 'rgba(120,240,50,.55)';
	for ( const i of badges.count.fields[ id ]?.seen || [] ) { const [ a, b, w, h ] = fieldBox( city, i ); g.fillRect( Math.round( x + ( a - city.area[ 0 ] ) * k ), Math.round( z + ( b - city.area[ 2 ] ) * k ), Math.round( w * k ) - 1, Math.round( h * k ) - 1 ); }

}

function drawTrack( g, tr, f, width ) {

	if ( tr.city ) { const cv = cityPlan( tr.city, 0.6 ), k = Math.min( g.canvas.width / cv.width, g.canvas.height / cv.height ), [ w, h ] = [ cv.width * k, cv.height * k ]; g.imageSmoothingEnabled = true; const x = ( g.canvas.width - w ) / 2, y = ( g.canvas.height - h ) / 2; g.drawImage( cv, x, y, w, h ); drawFields( g, Object.keys( TRACKS ).find( ( id ) => TRACKS[ id ] === tr.def ), tr.city, x, y, k * 0.6 ); return; }

	g.strokeStyle = C.blue; g.lineCap = 'round';
	for ( const { path } of tr.def.water || [] ) path.forEach( ( [ x, z, w ], i ) => { if ( ! i ) return; const [ a, b, v ] = path[ i - 1 ]; g.lineWidth = Math.max( 2, Math.min( w, v ) * f.k ); g.beginPath(); g.moveTo( f.x( a ), f.y( b ) ); g.lineTo( f.x( x ), f.y( z ) ); g.stroke(); } );
	g.lineCap = 'butt';

	for ( const [ w, color ] of [ [ width + 3, C.night ], [ width, C.white ] ] ) {

		g.beginPath();
		tr.sections.forEach( ( [ a, b ], n ) => { if ( n && ( tr.decks || tr.branches )[ n - 1 ].def.secret ) return; for ( let i = a; i < b; i ++ ) { const p = tr.samples[ i ]; g[ i === a ? 'moveTo' : 'lineTo' ]( f.x( p.x ), f.y( p.z ) ); } if ( ! n && ! tr.open ) g.closePath(); } );
		g.lineWidth = w; g.strokeStyle = color; g.lineJoin = 'round'; g.stroke();

	}

	// Draw the bridges once more on top, to show which road goes over
	for ( const { s0, s1 } of tr.bridges ) for ( const [ w, color ] of [ [ width + 5, C.night ], [ width, C.white ] ] ) {

		g.beginPath();
		tr.samples.filter( ( p ) => p.s > s0 + 10 && p.s < s1 - 10 ).forEach( ( p ) => g.lineTo( f.x( p.x ), f.y( p.z ) ) );
		g.lineWidth = w; g.strokeStyle = color; g.stroke();

	}

	if ( ! tr.stunt ) for ( const [ s, color ] of [ [ tr.startS, C.yellow ], ...tr.splits.map( ( s ) => [ s, C.blue ] ), ...( tr.open ? [ [ tr.finishS, C.red ] ] : [] ) ] ) {

		const st = tr.at( s );
		g.fillStyle = color; g.fillRect( f.x( st.x ) - width / 3, f.y( st.z ) - width, width * 0.75, width * 2 );

	}

}

// Garage and bays of the Gymkhana
function drawStunt( g, { stunt }, f, blink = false ) {

	g.fillStyle = C.yellow; for ( const b of stunt.bays ) g.fillRect( f.x( b.x ) - 1, f.y( b.z ) - 1, 3, 3 );
	if ( stunt.pitch ) { const { yard: [ a, b, c, d ] } = stunt.pitch; g.fillStyle = '#4f9a34'; g.fillRect( f.x( b ), f.y( d ), f.x( a ) - f.x( b ), f.y( c ) - f.y( d ) ); }
	const { x, z } = stunt.home, r = blink ? 6 : 4;
	g.fillStyle = C.night; g.fillRect( f.x( x ) - r - 1, f.y( z ) - r - 1, r * 2 + 2, r * 2 + 2 );
	g.fillStyle = blink ? C.yellow : C.red; g.fillRect( f.x( x ) - r, f.y( z ) - r, r * 2, r * 2 );

}

// City: only the surroundings, the car in the middle as a wedge
function drawAround() {

	const k = 0.6, cv = cityPlan( track.city, k ), [ x0, , z0 ] = track.city.area, w = map.width / 2, h = map.height / 2;
	mg.drawImage( cv, Math.round( w - ( car.x - x0 ) * k ), Math.round( h - ( car.z - z0 ) * k ) );
	if ( plain() ) drawFields( mg, trackId, track.city, w - ( car.x - x0 ) * k, h - ( car.z - z0 ) * k, k );
	// Donuts in the backyards
	for ( const y of track.city.yards ) for ( const [ r, c ] of [ [ 5, C.night ], [ 3, C.pink ] ] ) { mg.lineWidth = r; mg.strokeStyle = c; mg.beginPath(); mg.arc( w + ( y.x - car.x ) * k, h + ( y.z - car.z ) * k, 4.5, 0, 7 ); mg.stroke(); }
	// Bridges for walkers and cyclists
	for ( const { a, b } of track.city.footbridges.list ) for ( const [ r, c ] of [ [ 7, C.night ], [ 4, C.pink ] ] ) { mg.lineWidth = r; mg.strokeStyle = c; mg.beginPath(); for ( const [ x, z ] of [ a, b ] ) mg.lineTo( w + ( x - car.x ) * k, h + ( z - car.z ) * k ); mg.stroke(); }
	// Ramps over the river, pointing the way they throw
	// Parking bays
	for ( const p of track.city.lots ) { const x = Math.round( w + ( p.x + Math.sin( p.yaw ) * 3 - car.x ) * k ), y = Math.round( h + ( p.z + Math.cos( p.yaw ) * 3 - car.z ) * k ); mg.fillStyle = C.white; mg.fillRect( x - 7, y - 7, 14, 14 ); mg.fillStyle = '#2468e8'; mg.fillRect( x - 6, y - 6, 12, 12 ); mg.fillStyle = C.white; mg.fillRect( x - 3, y - 4, 2, 9 ); mg.fillRect( x - 1, y - 4, 4, 2 ); mg.fillRect( x + 2, y - 3, 2, 3 ); mg.fillRect( x - 1, y, 4, 2 ); }
	for ( const j of track.city.jumps ) { mg.save(); mg.translate( w + ( j.x - car.x ) * k, h + ( j.z - car.z ) * k ); mg.rotate( Math.PI - j.yaw ); for ( const [ r, c ] of [ [ 6, C.night ], [ 4, C.yellow ] ] ) { mg.fillStyle = c; mg.beginPath(); mg.moveTo( 0, - r ); mg.lineTo( r, r ); mg.lineTo( - r, r ); mg.fill(); } mg.restore(); }
	// The workshop: a spanner, at the edge of the map if it is further away. With a damaged car it blinks
	for ( const s of track.city.shops ) {

		const hurt = hunt && ! hunt.done && hunt.warned !== null, put = ( v, size ) => Math.max( 9, Math.min( size - 9, v ) );
		mg.save(); mg.translate( Math.round( put( w + ( s.x - car.x ) * k, map.width ) ), Math.round( put( h + ( s.z - car.z ) * k, map.height ) ) );
		mg.fillStyle = C.night; mg.fillRect( - 8, - 8, 16, 16 ); mg.fillStyle = hurt && performance.now() % 600 < 300 ? C.yellow : C.lime; mg.fillRect( - 7, - 7, 14, 14 );
		mg.rotate( Math.PI / 4 ); mg.fillStyle = C.night; mg.fillRect( - 1.5, - 4, 3, 11 ); mg.fillRect( - 4, - 7, 3, 5 ); mg.fillRect( 1, - 7, 3, 5 ); mg.fillRect( - 4, - 4, 8, 3 );
		mg.restore();

	}

	// Oil and missiles, in the colours of the stack
	for ( const q of loot.items ) if ( q.gone <= 0 && ! q.off && q.kind in STASH.map && q.kind !== 'stinger' ) { const x = Math.round( w + ( q.x - car.x ) * k ), y = Math.round( h + ( q.z - car.z ) * k ); mg.fillStyle = C.white; mg.fillRect( x - 4, y - 4, 8, 8 ); mg.fillStyle = STASH.map[ q.kind ]; mg.fillRect( x - 3, y - 3, 6, 6 ); }
	mg.save(); mg.translate( w, h ); mg.rotate( Math.PI - car.yaw );
	for ( const [ s, c ] of [ [ 9, C.night ], [ 6.5, C.red ] ] ) { mg.fillStyle = c; mg.beginPath(); mg.moveTo( 0, - s ); mg.lineTo( s * 0.75, s * 0.8 ); mg.lineTo( - s * 0.75, s * 0.8 ); mg.fill(); }
	mg.restore();
	// The police flash while they see the car, at the edge of the map if they are further away
	if ( hunt ) for ( const { car: q } of hunt.out ) {

		const x = Math.max( 5, Math.min( map.width - 5, w + ( q.x - car.x ) * k ) ), y = Math.max( 5, Math.min( map.height - 5, h + ( q.z - car.z ) * k ) );
		mg.fillStyle = C.night; mg.fillRect( x - 5, y - 5, 10, 10 );
		mg.fillStyle = hunt.seen && performance.now() % 500 < 250 ? C.yellow : C.blue; mg.fillRect( x - 4, y - 4, 8, 8 );

	}

	// The helicopter: a spinning cross, yellow while it sees the car
	if ( hunt?.chopper.here ) {

		const c = hunt.chopper;
		mg.save(); mg.translate( Math.max( 8, Math.min( map.width - 8, w + ( c.x - car.x ) * k ) ), Math.max( 8, Math.min( map.height - 8, h + ( c.z - car.z ) * k ) ) ); mg.rotate( performance.now() / 120 );
		for ( const [ l, t, tone ] of [ [ 18, 6, C.night ], [ 15, 3, c.sees ? C.yellow : C.white ] ] ) { mg.fillStyle = tone; mg.fillRect( - l / 2, - t / 2, l, t ); mg.fillRect( - t / 2, - l / 2, t, l ); }
		mg.restore();

	}

	// The missile against it, on top of everything and at the edge of the map if it is further away, because there is just one
	const one = loot.items.find( ( q ) => q.kind === 'stinger' && ! q.off && q.gone <= 0 );
	if ( one ) {

		const put = ( v, size ) => Math.round( Math.max( 10, Math.min( size - 10, v ) ) ), on = performance.now() % 800 < 500;
		mg.save(); mg.translate( put( w + ( one.x - car.x ) * k, map.width ), put( h + ( one.z - car.z ) * k, map.height ) );
		mg.fillStyle = C.night; mg.fillRect( - 9, - 9, 18, 18 ); mg.fillStyle = on ? STASH.map.stinger : C.white; mg.fillRect( - 8, - 8, 16, 16 );
		mg.fillStyle = on ? C.white : STASH.map.stinger; mg.beginPath(); for ( const [ x, y ] of [ [ 0, - 7 ], [ 3, - 2 ], [ 3, 3 ], [ 6, 7 ], [ - 6, 7 ], [ - 3, 3 ], [ - 3, - 2 ] ] ) mg.lineTo( x, y ); mg.fill();
		mg.restore();

	}

}

let mx, my;
function fitMap() { const f = fitted( track, map.width, map.height, 10 ); mx = f.x; my = f.y; }

// Pikes Peak shows the real altitude above sea level
function altitude( tr, y ) {

	const a = tr.def.altitude;
	return Math.round( a ? a[ 0 ] + y / tr.def.mountain.height * ( a[ 1 ] - a[ 0 ] ) : y ).toLocaleString( 'en-GB' );

}

function hud( dt, controls = { z: 0 } ) {

	const place = track.placeName( car.where.s );
	$( 'times' ).classList.toggle( 'hurry', !! shift?.running && shift.left <= STUNT.warn && ! lap.done );
	$( 'time' ).hidden = !! track.city && ( ! hunt || hunt.calm ) || !! school || practice(); 	$( 'bust' ).hidden = ! hunt?.held || hunt.done;
	$( 'mend' ).hidden = ! hunt?.mending || hunt.done;
	$( 'mended' ).style.width = `${ ( hunt?.mending || 0 ) / HUNT.repair * 100 }%`;
	$( 'time' ).style.opacity = hunt?.running && hunt.paused && ! hunt.done ? 0.4 : '';
	$( 'busted' ).style.width = `${ ( hunt?.held || 0 ) * 100 }%`;
	$( 'lap' ).textContent = school ? school.now ? `Lesson ${ school.at + 1 } of ${ school.lessons.length }: ${ school.now.name }` : 'Off you go' : track.city ? track.city.street( car.x, car.z ) : shift ? ! lap.n ? 'Off you go' : shift.left <= STUNT.warn ? 'Back to the garage!' : practice() ? 'Practice' : 'Time left' : track.open ? `Altitude ${ altitude( track, Math.max( 0, car.y - 0.5 ) ) } m` : `Lap ${ Math.max( 1, lap.n ) }${ place ? ` · ${ place }` : '' }`;
	$( 'coins' ).textContent = [ track.gates.length && `Gates ${ style.gateHits }/${ track.gates.length }`, car.coins && `${ car.coins } ${ car.coins === 1 ? 'coin' : 'coins' }` ].filter( Boolean ).join( ' · ' );
	if ( school?.now ) $( 'coins' ).textContent = school.now.miss && school.done ? 'Done!' : `${ school.now.goal }${ school.progress && ` · ${ school.progress }` }`;
	if ( hunt?.calm ) $( 'coins' ).textContent = hunt.out.length ? `${ hunt.out.length } patrol car${ hunt.out.length > 1 ? 's' : '' } on their rounds` : '';
	else if ( hunt?.running && ! hunt.done ) $( 'coins' ).textContent = hunt.still > 1 ? 'Faster! The clock only runs from 50 km/h' : hunt.out.length ? `${ hunt.out.length > 1 ? hunt.out.length + ' patrol cars' : 'Police' } ${ Math.round( hunt.far ) } m · ${ hunt.seen ? 'They see you!' : hunt.chopper.sees ? 'Watched from above' : 'Out of sight' }${ hunt.warned !== null ? ' · Damaged!' : '' }` : `Police in ${ Math.ceil( hunt.wait ) }`;
	$( 'power' ).textContent = [ car.rocket && `Rocket ${ Math.ceil( car.rocket ) }`, car.magnet && `Magnet ${ Math.ceil( car.magnet ) }` ].filter( Boolean ).join( '   ' );
	showStack( $( 'stack' ), car, input.pad ? padButton( 3 ) : 'Q' );
	if ( place !== wasAt && ( ! track.stunt || Math.abs( car.where.side ) < car.where.half + 1 ) ) { wasAt = place; const B = ( track.decks || track.branches )[ Math.round( car.where.s / FAR ) - 1 ]; if ( B ) toast( B.name ); }
	$( 'time' ).textContent = fmt( shift ? shift.left : hunt ? hunt.time : lap.t );
	$( 'last' ).parentNode.hidden = !! shift || !! track.city || !! school; $( 'best' ).parentNode.hidden = !! track.city && ( ! hunt || hunt.calm ) || !! school || practice();
	$( 'last' ).textContent = fmt( lap.last );
	$( 'best' ).textContent = shift ? thousands( bestPoints ) : fmt( hunt ? longest || null : best );
	$( 'speed' ).textContent = Math.round( car.speed * 9 );
	{

		// Like in a real car: dim while it is on guard, flashing while it is at work
		const C = car.chassis, has = C?.guard && C.spec.tc, busy = has && ( C.esp || C.tc );
		$( 'lamp' ).hidden = ! has;
		if ( has ) { $( 'lamp' ).textContent = C.spec.esp ? 'ESP' : 'TC'; $( 'lamp' ).className = busy && performance.now() % 240 < 150 ? 'on' : ''; }

	}
	$( 'points' ).textContent = thousands( Math.floor( style.points ) );
	$( 'combo' ).textContent = style.combo > 1 ? `×${ style.combo }` : '';
	$( 'comboleft' ).style.width = `${ style.combo > 1 ? Math.min( 1, style.timer / STYLE.comboTime ) * 100 : 0 }%`;
	if ( feedTimer > 0 && ( feedTimer -= dt ) <= 0 ) $( 'feed' ).classList.remove( 'on' );
	photo.update( dt );
	if ( badgeCase.update( dt ) ) sound?.fanfare( 6 );
	if ( flashTimer > 0 && ( flashTimer -= dt ) <= 0 ) world.flash( flashAt, false );
	$( 'pedals' ).hidden = ! input.padName;
	$( 'gas' ).style.height = `${ Math.max( 0, controls.z ) * 100 }%`;
	$( 'brake' ).style.height = `${ Math.max( 0, - controls.z ) * 100 }%`;
	$( 'tank' ).style.width = `${ car.nitro * 100 }%`;
	$( 'nitro' ).className = ( car.boost ? 'hud on' : car.nitro < 0.1 ? 'hud low' : 'hud' ) + ( car.orgone ? ' orgone' : '' );
	$( 'pad' ).textContent = input.padName ? ( input.wheel.pad ? 'Joy-Con wheel at the ready' : 'Gamepad detected' ) : 'Gamepad: press a button to connect';
	if ( toastTimer > 0 && ( toastTimer -= dt ) <= 0 ) $( 'toast' ).classList.remove( 'on' );

	mg.clearRect( 0, 0, map.width, map.height );
	if ( track.city ) { drawAround(); return; }
	drawTrack( mg, track, { x: mx, y: my }, 4 );
	if ( track.stunt ) drawStunt( mg, track, { x: mx, y: my }, shift?.running && shift.left <= STUNT.warn && performance.now() % 600 < 300 );
	if ( ghostAt ) { mg.fillStyle = C.blue; mg.fillRect( mx( ghostAt[ 0 ] ) - 3, my( ghostAt[ 1 ] ) - 3, 6, 6 ); }
	const spot = car.loop ? placed(car, 0.5) : car;
	mg.fillStyle = C.night; mg.fillRect( mx( spot.x ) - 4, my( spot.z ) - 4, 8, 8 );
	mg.fillStyle = C.red; mg.fillRect( mx( spot.x ) - 3, my( spot.z ) - 3, 6, 6 );

}

// ---------- Multiplayer ----------
const versus = new Versus( {
	renderer, input, built, fmt, drawTrack, fitted, dispose: disposeScene, backdrop: showroom,
	sound: () => sound, muted: () => muted,
	setRows( n = 0 ) { least = n; resize(); },
	leave() { openMenu(); },
	tube, toast, filmed( dt ) { filmed = dt; },
	pause: () => pause( true ), resume: () => pause( false ), pausing, busy: () => gate.waiting || settings.open || pausing(), nav, stepped: () => debug.stepped(),
	raise: ( name, work ) => loader.start( name, work ),
	// Weather only where rain belongs to the track: on the others the computer has only learnt to drive in the dry
	sunOver, sun: () => ({ hour: when.hour, day: when.day, lat: when.lat }), weather: ( id ) => TRACKS[ id ].rain === 'on' ? skyOver( id ) : 'dry',
	keep: ( vehicle, shot ) => album.add( vehicle, shot ), gallery,
	cars: () => doors.cars, aids: () => aids,
	lastTrack: () => store.get( 'pick.versus' ), keepTrack( id ) { store.set( 'pick.versus', id ); },
	level: parseInt( store.get( 'level' ) ), setLevel( n ) { store.set( 'level', n ); },
	fight: store.get( 'fight' ) !== 'off', setFight( on ) { store.set( 'fight', on ? 'on' : 'off' ); },
} );

// ---------- Settings ----------
const settings = new Settings( [
	sunRow( 'hour', { id: 'opt-hour', head: 'Sun', name: 'Time of day', min: 0, max: 24, step: 0.5, show: showHour, hint() {

		const up = rise( when ), { high, night } = sunlight( when );
		return `${ up ? `The sun is up from ${ showHour( up[ 0 ] ) } to ${ showHour( up[ 1 ] ) }, highest at 12:00` : high > 0 ? 'The sun never sets' : 'The sun never rises' }. ${ night ? 'It is night now, with best times of its own. ' : '' }The trams run by this clock, too`;

	} } ),
	sunRow( 'week', { id: 'opt-week', name: 'Calendar week', min: 1, max: weeksIn(), step: 1, show: ( v ) => showWeek( v, when.now ), hint: 'For the height of the sun. The weekday is that of today, the trams run by it' } ),
	sunRow( 'lat', { id: 'opt-lat', name: 'Latitude', min: - 90, max: 90, step: 1, show: showLat, hint: () => `As far north or south as ${ placeAt( when.lat ) }` } ),
	{ id: 'opt-real', head: 'Game', name: 'Realistic physics', hint: 'Prototype: wheels with springs, tyres and gears of their own, for every vehicle, the police included. Only with a gamepad, keys know no half throttle, and not in multiplayer. Always with the Stock setup and without driving aids. Best times and highscores of its own, but whoever changes over to the keys on the way is not counted', hide: pausing, get: () => realistic, set( on ) { realistic = on; store.set( 'real', on ? 'on' : 'off' ); if ( car ) mount(); if ( menu.page === 'track' ) showTracks(); } },
	{ id: 'opt-abs', name: 'Anti-lock brakes', hide: () => ! realistic, hint() {

		const { abs } = REAL[ vehicleId ] || {}, { name } = VEHICLES[ vehicleId ];
		return `Keeps the wheels turning when you hit the brakes, so you can still steer. Without it, go easy on the trigger. Only vehicles that have it in real life have it here. ${ name }: ${ abs ? 'has it' : 'does not' }`;

	}, get: () => antilock, set( on ) { antilock = on; store.set( 'abs', on ? 'on' : 'off' ); if ( car?.chassis ) car.chassis.abs = on; } },
	{ id: 'opt-esp', name: 'Traction and stability control', hide: () => ! realistic, min: 0, max: 100, step: 10, show: ( v ) => v ? `${ v } %` : 'Off', hint() {

		const { tc, esp } = REAL[ vehicleId ] || {}, { name } = VEHICLES[ vehicleId ];
		return `Takes back the engine and brakes single wheels before the car spins, never steers. The less of it, the wider you can slide, in between it catches only what goes too far. Only modern vehicles have it. ${ name }: ${ esp ? 'has both, 40 % or less for donuts' : tc ? 'traction control only' : 'has neither' }`;

	}, get: () => guarded, set( v ) { guarded = v; store.set( 'esp', v ); if ( car?.chassis ) car.chassis.guard = v / 100; } },
	{ id: 'opt-fight', name: 'Fight mode', hint: 'Points for ramming, plus oil and missiles in multiplayer. Without it the police only patrol in a chase and leave you alone', hide: pausing, get: () => versus.fight, set( on ) { versus.fight = on; store.set( 'fight', on ? 'on' : 'off' ); if ( menu.page === 'track' ) showNight(); } },
	aidRow( 'share', 'aid', { id: 'opt-aid', head: 'Driving aids', name: 'Steering assist', hint: 'Pulls the car to the racing line, the gamepad gives a short rumble when it steps in' } ),
	aidRow( 'gas', 'aid.gas', { id: 'opt-gas', name: 'Throttle assist', hint: 'Lifts off where you are too fast for the bend. From 75 % it switches off the nitro there as well. It never steps on it for you. The gamepad buzzes faintly meanwhile and rumbles hard when the nitro goes out' } ),
	aidRow( 'brake', 'aid.brake', { id: 'opt-brake', name: 'Brake assist', hint: 'Hits the brakes when things look really grim, with a stronger buzz. Best times and highscores only count with all three off. All three work in races only, never in the chase, the Gymkhana or the tutorial. In multiplayer everybody chooses in the lobby' } ),
	{ id: 'opt-rows', head: 'Picture and sound', name: 'Resolution', ...PIXEL_ROWS, show: ( v ) => `${ v } rows`, get: () => pixels, set( v ) { pixels = v; store.set( 'rows', v ); resize(); redraw(); },
		hint: () => `Few are chunky, many are smooth but hard work. ${ finest() < PIXEL_ROWS.max ? `This window can show ${ finest() }` : '' }` },
	{ id: 'opt-tube', name: 'Old television', hint: 'Bulging glass and faint scan lines, like in the arcades of old', get: () => tube.on, set( on ) { tube.set( on ); store.set( 'tube', on ? 'on' : 'off' ); redraw(); } },
	{ id: 'opt-cockpit', name: 'Driver\'s view', hint: 'Through the windscreen instead of from behind. In single player only', get: () => cockpit, set( on ) { cockpit = on; store.set( 'cockpit', on ? 'on' : 'off' ); } },
	{ id: 'opt-mirror', name: 'Rear-view mirror', hint: 'In a chase, as soon as the police are after you', get: () => mirrored, set( on ) { mirrored = on; store.set( 'mirror', on ? 'on' : 'off' ); } },
	{ id: 'opt-volume', name: 'Volume', hint: 'Engines, tyres and everything else', min: 0, max: 100, step: 5, show: ( v ) => `${ v } %`, get: () => volume, set: setVolume },
	{ id: 'opt-around', name: 'Surround sound', min: 0, max: 2, step: 1, show: ( v ) => [ 'Off', 'Pro Logic', '5.1' ][ v ], get: () => OUTPUTS.indexOf( around ), set: setAround, hint() {

		if ( around === 'stereo' ) return 'Plain stereo';
		if ( around === 'logic' ) return 'Over any stereo cable. Set your receiver to Dolby Pro Logic II or Dolby Surround';
		if ( ! sound ) return 'If the audio output has six channels';
		const r = room( sound.ctx );
		return r.able ? 'Playing in 5.1, with a beep from every speaker when you switch' : `Stereo for now: 5.1 needs six channels, this audio output has ${ r.most }. If you have just changed it, reload the page`;

	} },
	{ id: 'opt-debug', head: 'Testing', name: 'Debug info', hint: 'Frame rate, memory, position and more while driving', get: () => debug.on, set( on ) { debug.set( on ); store.set( 'debug', on ? 'on' : 'off' ); } },
	{ id: 'opt-easy', name: 'Easy chase', hint: () => `For trying things out: the police can do nothing to you, the helicopter comes after ${ CHOPPER.easy / 60 } minutes, and nothing counts`, hide: () => ! debug.on || pausing(), get: () => gentle, set( on ) { gentle = on; store.set( 'easy', on ? 'on' : 'off' ); } },
], ( on ) => { if ( on ) { plugged(); $( 'help' ).hidden = true; album.show( - 1 ); } else if ( pausing() ) pauseList.show( 'settings' ); else if ( menu.page === 'track' ) showTracks(); else if ( menu.page === 'main' ) mainList.show( 'settings' ); } );

function openVersus() {

	$( 'help' ).hidden = $( 'menu' ).hidden = true;
	menu.open = false;
	versus.open( vehicleId, menu.pick );

}

// code: from an invitation
function openOnline(code = '') {

	$('help').hidden = $('menu').hidden = true;
	menu.open = false;
	versus.openNet(vehicleId, menu.pick, code);

}

// An invitation behind the address, #join-… Used up at once, reloading the page does not knock again
function invited() {

	const code = location.hash.startsWith('#join-') && codeIn(location.hash);
	if (!code || !server() || gate.waiting || loader.work || !menu.open && !versus.net) return;
	history.replaceState(null, '', location.pathname + location.search);
	openOnline(code);

}

// ---------- Loop ----------
// A chase that counts for badges and exploring: not with realistic physics, although that has highscores
const plain = () => !! hunt && ! hunt.mixed && ! car.chassis;
function tick( controls ) {

	const s = car.where.s;
	if ( shocked ) spoil( SHOCK.why );
	if ( car.orgone ) spoil( ORGONE.why );
	if ( aided() ) {

		controls = assist.help( car, controls, STEP );
		if ( ! lap.done ) rumble.aids( assist, STEP );
		if ( ! lap.done && Assist.leads( car ) ) { lap.mixed ||= 'driving aids'; }

	}

	track.city?.trams?.step( STEP, [ car, ...hunt ? hunt.out.map( ( c ) => c.car ) : [] ] );
	if ( track.city?.trams?.trams.some( ( t ) => t.rung && Math.hypot( t.parts[ 0 ].x - car.x, t.parts[ 0 ].z - car.z ) < 60 ) ) sound?.gong();
	car.step( lap.done || hunt?.nabbed ? { x: controls.x, z: car.speed > 2 ? - 1 : 0 } : controls );   // coast to a stop after the finish
	springs.step( car, STEP );
	style.look = input.peek === Math.PI;
	hunt?.step();
	if ( track.city ) {

		const pace = car.speed, down = track.city.lamps.step( STEP, [ car, ...hunt ? hunt.out.map( ( c ) => c.car ) : [] ] );
		if ( down.length ) relight( down );
		for ( const p of down ) if ( ! p.by ) {

			sound?.crash( Math.min( 1, 0.3 + pace / 30 ), true ); sound?.ding( pace ); sparks( 14 );
			if ( lap.done ) continue;
			style.award( night ? 'Lights Out' : 'Lamp Down', lampPoints( pace, !! night ), LAMPS.nitro, car, `${ Math.round( pace * 9 ) } km/h${ night ? ', double at night' : '' }` ); style.timer = LIGHTS.combo;

		}

		const red = track.city.lights.step( STEP, car, !! hunt?.out.length && hunt.seen );
		if ( ! lap.done && ! car.falling ) style.points += car.speed * STEP;   // one for every metre
		const bent = track.city.oneway.knock( STEP, [ car, ...hunt ? hunt.out.map( ( c ) => c.car ) : [] ] );
		if ( plain() && ! lap.done ) badges.topple( car, down.filter( ( p ) => ! p.by ).length, bent.filter( ( q ) => ! q.by ).length );
		if ( track.city.oneway.fresh ) { if ( track.city.oneway.signs.some( ( q ) => q.down && q.down < 0.1 && Math.hypot( q.x - car.x, q.z - car.z ) < 25 ) ) sound?.ding( 8 ); track.city.oneway.fresh = 0; }
		const wrong = lap.done ? 0 : track.city.oneway.step( STEP, car );
		if ( wrong ) { style.points += wrong * ( WRONG.pay - 1 ); if ( track.city.oneway.far > 10 && feedTimer < 0.9 ) feed( `Wrong Way +${ thousands( track.city.oneway.far * WRONG.pay ) }`, `${ WRONG.pay } points per metre against the traffic`, 0.4 ); }
		style.crowd = hunt?.crowd || 0;
		if ( ! lap.done ) style.yard( car, STEP );
		if ( ! lap.done && style.park( car, STEP ) ) style.timer = LIGHTS.combo;
		const leap = ! lap.done && track.city.leaps.step( STEP, car, style.crowd, hunt?.cops );
		if ( leap ) { if ( leap.soggy ) style.award( 'Soggy Pursuit', leap.points, LEAPS.nitro, car, 'They tried to follow you' ); else style.award( leap.crowd ? 'Cheeky River Jump' : 'River Jump', leap.points, LEAPS.nitro, car, `${ Math.round( leap.far ) } m at ${ leap.kmh } km/h${ leap.crowd ? `, ${ leap.crowd } patrol car${ leap.crowd > 1 ? 's' : '' } watching: ×${ 2 ** leap.crowd }!` : leap.n > 1 ? `, number ${ leap.n } here` : '' }` ); style.timer = LIGHTS.combo; }
		const foot = ! lap.done && track.city.footbridges.step( STEP, car, style.crowd );
		if ( foot ) { style.award( foot.crowd ? 'Cheeky Footbridge' : 'Footbridge', foot.points, FOOT.nitro, car, `${ foot.kmh } km/h${ foot.crowd ? `, ${ foot.crowd } patrol car${ foot.crowd > 1 ? 's' : '' } watching: ×${ 2 ** foot.crowd }!` : foot.n > 1 ? `, number ${ foot.n } here` : ', mind the cyclists' }` ); style.timer = LIGHTS.combo; }
		if ( style.timer > 0 && ( style.timer -= STEP ) <= 0 ) style.combo = 1;
		if ( red && ! lap.done ) { style.award( 'Red Light', red.points, LIGHTS.nitro, car, `${ red.kmh } km/h${ red.watched ? ', right in front of the police' : '' }` ); style.timer = LIGHTS.combo; }

	}

	loot.tick( STEP );
	if ( ! lap.done ) { loot.collect( car, style ); const near = track.city ? jingle.step( STEP, car, loot.items ) : 0; if ( near ) sound?.jingle( near ); }
	wrecks?.step( STEP );
	if ( hunt?.smoke.left > 0 && hunt.smoke.last?.t === 0 ) fx.puff( hunt.smoke.last.x, hunt.smoke.last.y, hunt.smoke.last.z, 1.6 );
	if ( hunt ) loot.sky( hunt.chopper.here && ! hunt.chopper.down );
	arms.step( STEP, hunt ? [ rider, ...hunt.out ] : [ rider ] );
	badges.ctx = { vehicle: vehicleId, custom: setup === 'eigen' || !! car.chassis, shocked: shocked || car.orgone, track: trackId, night: !! night, easy: !! hunt?.easy };
	if ( car.shades && ! lap.done && track.city?.order && stare.step( STEP, track.city, car, camera ) ) badges.win( 'truth' );
	if ( ! lap.done ) { badges.spin( car ); badges.flip( car ); }
	if ( track.city?.trams && ! lap.done ) badges.hold( track.city.trams.delay );
	if ( plain() ) { badges.escape( hunt.time ); badges.lurk( hunt.lurk?.t || 0 ); badges.fog( hunt.fogged ); }
	if ( plain() && ! hunt.done && ! car.falling ) {

		const f = badges.visit( fieldAt( track.city, car.x, car.z ), openFields( track.city, hunt.net ) );
		if ( f && ( f.seen % 10 === 0 || f.of - f.seen < 5 ) ) feed( 'Explored', `${ f.seen } of ${ f.of } squares of the city`, 1.8 );

	}
	if ( lap.n && ! lap.done ) {

		style.step( car, lap.progress, STEP );
		badges.step( car, controls, style );

	}

	timing( track.progress( s ), track.progress( car.where.s ) );
	if ( ! lap.done ) school?.step( car );
	record(); shoot( controls );
	afterStep();

}

function showroom( dt ) {

	const own = menu.open && !versus.mode;   // zoom and turning by hand, not in the lobby
	garage.render(renderer, model, dt, matchMedia('(prefers-reduced-motion: reduce)').matches, own ? input.near : 0, own ? input.turn : 0);
	// A taste of the engine while browsing
	menu.rev = Math.max( 0, menu.rev - dt );
	const gas = menu.page === 'car' ? input.rev : 0, whirl = vehicleId === 'formel' ? Math.sin( Math.min( 1, menu.rev / 0.9 ) * Math.PI ) * 13 : 0;
	menu.spool += ( gas - menu.spool ) * ( 1 - Math.exp( - 2.5 * dt ) );   // a jet engine and electric motors take their time
	// The throttle trigger revs it up, all the way to the red line. Out of gear, so like a chassis whose engine turns freely (combust in sound.js)
	const free = gas ? { gear: 0, rpm: gas, slide: 0, spec: { idle: 0, redline: 1 / 1.03 } } : null;
	sound?.update( dt, { speed: Math.max( whirl, VEHICLES[ vehicleId ].sound.type === 'electric' ? menu.spool * 15 : 0 ), skid: 0, grounded: true, boost: false, spool: menu.spool, chassis: free }, { z: Math.max( gas, menu.rev > 0.25 ? 1 : 0 ) } );

}

// Street lamps that were knocked over, or stand again
function relight( L ) { if ( L?.length ) { world?.lamps?.move( L ); night?.streets?.change( L ); } }

// The patrol cars on the road, the closest first, no more than can be heard
function closest() { return hunt.out.map( ( c ) => [ Math.hypot( c.car.x - car.x, c.car.z - car.z ), c ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).slice( 0, LOUD ).map( ( v ) => v[ 1 ] ); }

// The closest tram rumbles past
function ride() {

	let best = null, far = 70;
	for ( const t of track.city.trams.trams ) for ( const b of t.parts ) { const d = Math.hypot( b.x - car.x, b.z - car.z ); if ( d < far ) { far = d; best = { x: b.x, z: b.z, vx: Math.sin( b.yaw ) * t.v, vz: Math.cos( b.yaw ) * t.v, v: t.v }; } }
	sound?.tram( best && hear( { x: car.x, z: car.z, vx: car.vx, vz: car.vz, yaw: chase.yaw }, best ), best?.v || 0 );

}

// The helicopter, from high up and far away
function whirr() {

	const c = hunt?.chopper;
	if ( ! c?.here ) { sound?.rotor( null ); return; }
	const d = Math.hypot( c.x - car.x, c.y - car.y, c.z - car.z );
	sound?.rotor( { ...hear( { x: car.x, z: car.z, vx: car.vx, vz: car.vz, yaw: chase.yaw }, c ), gain: 0.8 / ( 1 + ( d / 45 ) ** 1.6 ) * Math.max( 0, Math.min( 1, ( 380 - d ) / 120 ) ) } );

}

// They are heard from where they are. The siren carries much further than the engine
function listen( dt, off = false ) {

	const near = hunt && ! off ? closest() : [];
	if ( ! sound || ! near.length && ! wailers ) return;
	hush ??= crowd( sound.ctx );
	wailers ??= Array.from( { length: LOUD }, () => ( { voice: new Sound( sound.ctx, PATROL[ copId ].sound, hush ), cop: null, state: '' } ) );
	// Whoever has a voice keeps it, otherwise the sirens would jump about
	for ( const w of wailers ) if ( ! near.includes( w.cop ) ) w.cop = null;
	for ( const c of near ) if ( ! wailers.some( ( w ) => w.cop === c ) ) wailers.find( ( w ) => ! w.cop ).cop = c;
	for ( const w of wailers ) {

		const { voice, cop } = w, state = `${ !! cop && ! muted } ${ SOUND.volume }`;
		if ( state !== w.state ) { w.state = state; voice.volume = SOUND.volume; voice.setMuted( muted || ! cop ); }
		if ( ! cop ) continue;
		const q = cop.car, d = Math.hypot( q.x - car.x, q.z - car.z ), h = hear( { x: car.x, z: car.z, vx: car.vx, vz: car.vz, yaw: chase.yaw }, q );
		voice.place( { ...h, gain: Math.max( h.gain, q.siren === true ? 0.4 * Math.min( 1, Math.max( 0, ( 220 - d ) / 200 ) ) : 0 ) } );
		voice.update( dt, q, cop.pedals );

	}

}

let then = performance.now(), acc = 0, filmed = 0;   // filmed: s since the last frame of the replay, for its video
function frame( now ) {

	requestAnimationFrame( frame );
	if ( game.paused ) return;
	turn( now );
	tube.show();
	const show = rerun || versus.rerun;
	if ( show?.film && filmed ) show.taken( filmed );
	filmed = 0;

}

function turn( now ) {

	const dt = Math.min( 0.1, ( now - then ) / 1000 ), before = then;
	then = now;

	if ( gate.waiting ) { pollGate(); showroom( dt ); return; }
	if ( loader.work ) return;
	if ( versus.mode ) {

		const racing = versus.mode === 'race' && ! pausing();
		if ( racing ) debug.begin( now, before );
		versus.frame( dt );
		if ( racing ) debug.end();
		if ( versus.rerun && toastTimer > 0 && ( toastTimer -= dt ) <= 0 ) $( 'toast' ).classList.remove( 'on' );
		return;

	}

	if ( pausing() ) {

		input.pollMenu();
		return;

	}

	if ( menu.open ) {

		input.pollMenu();
		if ( menu.open ) showroom( dt );
		return;

	}

	acc += dt;
	// Behind the license and the highscores the car rolls to a stop, the engine calms down with it
	if ( boardIn > 0 && ( boardIn -= dt ) <= 0 ) openBoard( trackId, true );
	if ( film.wait > 0 && ( film.wait -= dt ) <= 0 ) startRerun();
	const over = licenseOpen() || board.open;
	if ( over ) input.pollMenu();
	if ( rerun ) {

		acc = 0;
		if ( ! over ) input.watchOne();
		if ( ! rerun || menu.open || pausing() ) return;   // a button has ended it
		rerun.fast = input.fast && ! over;
		rerun.frame( dt );
		if ( toastTimer > 0 && ( toastTimer -= dt ) <= 0 ) $( 'toast' ).classList.remove( 'on' );
		if ( badgeCase.update( dt ) ) sound?.fanfare( 6 );
		filmed = dt;
		return;

	}

	const controls = over ? { x: 0, z: 0, nitro: false } : input.poll();
	if ( ! over ) handover();
	if ( menu.open || pausing() ) return;   // the gamepad has just opened it
	debug.begin( now, before );
	while ( acc >= STEP ) { tick( controls ); acc -= STEP; }
	debug.stepped();
	draw( dt, acc / STEP );
	debug.end( debug.on && whereabouts() );
	hud( dt, controls );
	rumble.send( input.pad );
	sound?.update( dt, car, controls );
	if ( track.city?.trams ) ride();
	whirr();
	listen( dt );
	scrapeTimer -= dt;
	sound?.scratch( scrapeTimer > 0 ? 0.1 + Math.min( 1, car.speed / 20 ) * 0.4 : 0 );

}

// For the console: game.TUNING.steer = 3 takes effect immediately
const game = window.game = { style, badges, badgeCase, scores, board, mirror, tube, redraw, TUNING, SOUND, NIGHT, RAIN, lap, doors, tick, draw, hud, get wrecks() { return wrecks; }, load, chooseVehicle, openMenu, menu, versus, HUNT, get hunt() { return hunt; }, get rerun() { return rerun || versus.rerun; }, film, startRerun, paused: false };
menu.pick = TRACKS[ store.get( 'track' ) ] ? store.get( 'track' ) : 'eisgipfel';
// The name of a locked vehicle behind the address (#Trabonbon%20601) opens just this one, as long as it stands there
function trick() {

	const id = doors.unlock( location.hash.slice( 1 ) );
	if ( ! menu.open || versus.mode ) return;
	if ( menu.page !== 'car' ) { if ( doors.locked( vehicleId ) ) openMenu( menu.page ); return; }
	if ( vehicleId === id ) chooseVehicle( id );
	showCar( 0 );

}
trick();
addEventListener( 'hashchange', trick );
addEventListener('hashchange', invited);
chooseVehicle( doors.locked( store.get( 'vehicle' ) ) ? 'buggy' : store.get( 'vehicle' ) );
menu.mode = modeOf( TRACKS[ menu.pick ] );
openMenu();

// ---------- Title ----------
// Asks for a click or a key, otherwise the browser keeps the sound off. A gamepad alone only
// gets in if the browser accepts it for sound.
const gate = { waiting: true, pressed: false, held: false };

function enter() {

	if ( ! gate.waiting ) return;
	gate.waiting = false;
	wake();
	sound?.chime( 3 );
	document.body.classList.remove( 'waiting' );
	$( 'load' ).remove();
	mainList.show();
	invited();

}

function pollGate() {

	let pads = [];
	try { pads = [ ...navigator.getGamepads() ]; } catch { /* blocked in frames */ }
	pads.push( input.wheel.pad );
	const down = pads.some( ( p ) => p?.connected && p.buttons.some( ( b ) => b.pressed ) );
	if ( down && ! gate.pressed ) wake();
	else if ( gate.pressed && ! down ) {

		if ( sound?.ctx.state === 'running' ) enter();
		else $( 'why' ).textContent = 'Your browser wants a click or a key press before it allows sound. After that, the gamepad is all you need.';

	}

	gate.pressed = down;

}

// Before all other key handlers, so that the key does nothing else, not even when held down
addEventListener( 'keydown', ( e ) => {

	if ( gate.waiting ) {

		if ( e.ctrlKey || e.metaKey || e.altKey || [ 'Escape', 'Tab', 'Shift', 'CapsLock' ].includes( e.key ) ) return e.stopImmediatePropagation();   // do not count for sound
		gate.held = true;
		enter();

	} else if ( ! e.repeat || ! gate.held ) { gate.held = false; return; }
	e.preventDefault();
	e.stopImmediatePropagation();

}, true );

document.body.classList.add( 'waiting' );
$( 'load' ).className = 'ready';
$( 'load' ).innerHTML = `<h1>Driftopia</h1><button type="button">${ matchMedia( '(pointer:coarse)' ).matches ? 'Tap' : 'Click' } to start</button><p id="why" role="status"></p>`;
$( 'load' ).addEventListener( 'click', enter );
$( 'load' ).querySelector( 'button' ).focus( { preventScroll: true } );
requestAnimationFrame( frame );
