// Multiplayer: joining, split screen and display. The race logic lives in race.js.
// A player is 'keys' (keyboard) or the number of their gamepad; null = computer.
import * as THREE from 'three';
import { STEP } from './car.js';
import { TRACKS } from './track.js';
import { padButton, showKeys, usePad } from './pads.js';
import { VEHICLES, buildCar, packCar, disposeCar } from './cars.js';
import { raiseWorld, Effects, C } from './world.js';
import { Soot } from './soot.js';
import { Race, LEVELS, LEVEL, nth } from './race.js';
import { CUP, LIVERIES, called, drawn, isCup } from './cup.js';
import { ArmsView } from './armsview.js';
import { LootView, POWERS, showStack, usePower } from './loot.js';
import { GateView } from './gates.js';
import { Rumble } from './rumble.js';
import { Chase, pose, trails } from './view.js';
import { Photo } from './photo.js';
import { Night } from './night.js';
import { daylight } from './daylight.js';
import { Rain } from './rain.js';
import { Snowfall } from './snow.js';
import { WEATHER } from './weather.js';
import { padControls } from './input.js';
import { Sound, SOUND, hear } from './sound.js';
import { crowd } from './surround.js';
import { Assist } from './assist.js';
import { racingLine } from './driver.js';
import { RIVALS, rivals } from './figures.js';
import { Tape } from './tape.js';
import { Rerun } from './rerun.js';
import { Online } from './online.js';

const $ = ( id ) => document.getElementById( id );
const REPLAY = 3;   // s after the results
const COLORS = [ C.pink, C.blue, C.lime, C.orange ], SEATS = 4, VOICES = 4;   // of so many other cars one hears the engine
const tone = (r) => r.livery?.mark || COLORS[r.no];
const tracks = Object.keys( TRACKS ).filter( ( id ) => ! TRACKS[ id ].stunt && ! TRACKS[ id ].city && ! TRACKS[ id ].school && !TRACKS[id].loops );
const turn = ( list, now, by ) => list[ ( list.indexOf( now ) + by + list.length ) % list.length ];
const label = ( who ) => who === null ? 'Computer' : who === 'keys' ? 'Keyboard' : `Gamepad ${ who + 1 }`;

// Viewports as [ left, top, width, height ] in fractions of the picture
const LAYOUTS = {
	1: [ [ 0, 0, 1, 1 ] ],
	2: [ [ 0, 0, 0.5, 1 ], [ 0.5, 0, 0.5, 1 ] ],
	4: [ [ 0, 0, 0.5, 0.5 ], [ 0.5, 0, 0.5, 0.5 ], [ 0, 0.5, 0.5, 0.5 ], [ 0.5, 0.5, 0.5, 0.5 ] ],
};

export class Versus {

	// host: what main.js provides (renderer, input, built, fmt, drawTrack, fitted, setRows, dispose, backdrop, sound, muted, leave, sunOver, sun, busy, resume, weather, keep, lastTrack, keepTrack, level, setLevel, fight, setFight)
	constructor( host ) {

		Object.assign( this, { host, mode: '', held: {}, aided: new Map(), seats: [], sounds: [], rivals: [], race: null, net: null, level: LEVELS[ host.level ] ? host.level : LEVEL, fight: host.fight } );
		$( 'seats' ).innerHTML = COLORS.map( ( c ) => `<div class="seat" style="--c:${ c }"><canvas width="150" height="96"></canvas><strong></strong><span class="who"></span><span class="how"></span></div>` ).join( '' );
		$( 'vsback' ).addEventListener( 'click', () => { if (this.net) this.press('back'); else if ( this.mode === 'track' ) this.lobby(); else this.close(); $( 'vsback' ).blur(); } );
		$('codeopen').addEventListener('click', () => { if (this.mode === 'door') this.net.join(); else this.press('dice'); $('codeopen').blur(); });
		$('codehost').addEventListener('click', () => { this.net.open(); $('codehost').blur(); });
		$('invite').addEventListener('click', () => { if (this.mode === 'door') this.net.turnTo(false); });
		$( 'vscards' ).innerHTML = tracks.map( ( id ) => `<button type="button" data-course="${ id }"><canvas width="220" height="130"></canvas><strong>${ TRACKS[ id ].name }</strong><span></span></button>` ).join( '' );
		for ( const b of this.cards = [ ...document.querySelectorAll( '[data-course]' ) ] ) b.addEventListener( 'click', () => { b.blur(); if (this.looksOn) return; this.trackId = b.dataset.course; this.start(); } );
		$( 'vsrandom' ).addEventListener( 'click', () => { this.anyTrack(); $( 'vsrandom' ).blur(); } );
		$( 'vslevel' ).addEventListener( 'click', () => { this.nextLevel(); $( 'vslevel' ).blur(); } );
		$( 'vsdice' ).addEventListener( 'click', () => { this.roll(); $( 'vsdice' ).blur(); } );
		$( 'vsfight' ).addEventListener( 'click', () => { this.toggleFight(); $( 'vsfight' ).blur(); } );
		$( 'vsgo' ).addEventListener( 'click', () => { if (this.net) this.press('ok'); else if ( this.mode === 'track' ) this.start(); else { if ( ! this.humans().length ) this.join( 'keys' ); this.pickTrack(); } $( 'vsgo' ).blur(); } );

	}

	// Driving aids in percent: { share, gas, brake }. Remembered per keyboard and gamepad, start out as in the settings
	aids( who ) { return { ...this.host.aids(), ...this.aided.get( who ) }; }
	assist( r, who ) { const { share, gas, brake } = this.aids( who ); r.aid = share || gas || brake ? new Assist( share / 100, gas / 100, brake / 100 ) : null; if ( r.aid ) racingLine( this.track ); }
	aidText( who ) {

		const { share, gas, brake } = this.aids( who ), say = ( v ) => v ? `${ v } %` : 'off', key = ( k, b ) => who === 'keys' ? k : padButton( b, this.padId( who ) );
		return `${ key( 'L', 4 ) } steering assist: ${ say( share ) }, ${ key( 'G', 5 ) } throttle and brakes: ${ gas === brake ? say( gas ) : `${ say( gas ) } / ${ say( brake ) }` }`;

	}

	// One step up, after 100 back to off
	turnAid( who, ...kinds ) { const now = this.aids( who )[ kinds[ 0 ] ], next = now >= 100 ? 0 : ( Math.floor( now / 25 ) + 1 ) * 25; this.aided.set( who, { ...this.aided.get( who ), ...Object.fromEntries( kinds.map( ( k ) => [ k, next ] ) ) } ); this.showLobby(); }

	// Over the net (online.js) only the first player in the room chooses, the others look on
	get looksOn() { return !!this.net && !this.net.leads; }
	get courses() { return this.net ? tracks.filter((id) => !TRACKS[id].oval) : tracks; }   // a stock car race needs the computer drivers
	press(what) { this.act(this.humans()[0]?.who ?? 'keys', what); }
	weather() { return this.net ? this.net.weather : this.host.weather(this.trackId); }

	humans() { return this.seats.filter( ( s ) => s.who !== null ); }
	seat( who ) { return this.seats.find( ( s ) => s.who === who ); }

	// How well the computer drives; after the hardest level comes the easiest
	nextLevel() { this.level = ( this.level + 1 ) % LEVELS.length; this.host.setLevel( this.level ); this.showLobby(); }

	// The computer's cars suit the one of the first player (figures.js); nobody drives the same as somebody else if it can be helped
	match() {

		const first = this.humans()[ 0 ] || this.seats[ 0 ], free = this.seats.filter( ( s ) => s.who === null && s !== first ), taken = this.seats.filter( ( s ) => ! free.includes( s ) ).map( ( s ) => s.vehicle );
		const got = rivals( first.vehicle, this.host.cars().filter( ( id ) => ! taken.includes( id ) ), free.length, this.dice, free.map( ( s ) => s.vehicle ) );
		free.forEach( ( s, i ) => { s.vehicle = got[ i ] ?? first.vehicle; } );

	}

	// Somebody else has picked the car of a computer driver: that one gets another
	yield( mine ) {

		const s = this.seats.find( ( q ) => q.who === null && q.vehicle === mine.vehicle ), taken = this.seats.map( ( q ) => q.vehicle );
		if ( s ) s.vehicle = rivals( this.humans()[ 0 ].vehicle, this.host.cars().filter( ( id ) => ! taken.includes( id ) ), 1, this.dice )[ 0 ] ?? s.vehicle;

	}

	// Others, from a range of figures that gets wider and narrower again with every roll
	roll() { if ( this.humans().length === SEATS ) return; this.dice ++; this.match(); this.showLobby(); }

	toggleFight() { this.fight = ! this.fight; this.host.setFight( this.fight ); this.showLobby(); }

	// ---------- Joining ----------
	open( vehicle, trackId ) {

		this.seats = Array.from( { length: SEATS }, () => ( { vehicle, who: null } ) );
		this.dice = 0;
		this.match();
		this.trackId = [ this.host.lastTrack(), trackId, tracks[ 0 ] ].find( ( id ) => tracks.includes( id ) );   // the Gymkhana is for one
		this.lobby();

	}

	// Over the net. code: from an invitation
	openNet(vehicle, trackId, code = '') {

		this.close(false);
		document.activeElement?.blur();   // Enter would press the button of the main menu again
		this.seats = [{ no: 0, vehicle, who: 'keys' }];
		this.net = new Online(this, vehicle, code);
		this.trackId = [this.host.lastTrack(), trackId, this.courses[0]].find((id) => this.courses.includes(id));
		this.page('door');
		if (code) this.net.join();

	}

	lobby() { if (!this.looksOn) this.page('lobby'); }

	// After the vehicles: which track. The first player decides, the others look on (the user's explicit wish)
	pickTrack() { if (!this.looksOn) this.page( this.humans().length ? 'track' : 'lobby' ); }

	page( mode ) {

		if (this.host.pausing()) this.host.resume();
		this.stopRace();
		this.mode = mode;
		$('lobby').classList.toggle('net', !!this.net); $('lobby').classList.toggle('door', mode === 'door');
		if (this.net && mode !== 'door') { this.net.sit(); this.net.sync(); }
		this.host.input.menu = true;
		document.body.classList.add( 'inmenu' );
		$( 'lobby' ).hidden = false;
		$( 'lobby' ).classList.toggle( 'picking', mode === 'track' );
		for ( const p of this.pads() ) this.held[ p.index ] = this.buttons( p );   // buttons already held do not count
		this.show();

	}

	show() { if (this.net && ['door', 'lobby'].includes(this.mode)) this.net.show(); else if ( this.mode === 'lobby' ) this.showLobby(); else if ( this.mode === 'track' ) this.showTracks(); }

	showTracks() {

		const { host } = this, first = this.humans()[ 0 ], pad = first.who !== 'keys', name = ( b, k ) => pad ? padButton( b, this.padId( first.who ) ) : k;
		$( 'vstitle' ).textContent = 'Track'; $( 'vsgo' ).textContent = 'Go!';
		$( 'vshint' ).textContent = `Player ${ this.seats.indexOf( first ) + 1 } chooses: ◄ ► ▲ ▼, then ${ name( 0, 'Enter' ) } to go. ${ name( 3, 'N' ) } picks one at random.`;
		if (this.net) $('vshint').textContent = this.looksOn ? `${this.net.name(this.net.leader)} is choosing the track` : $('vshint').textContent.replace(/^.*?:/, 'You choose:');
		$('vsgo').disabled = $('vsrandom').disabled = this.looksOn; $('vsback').textContent = this.looksOn ? 'Leave' : 'Back';
		this.lined = null;
		for ( const b of this.cards ) {

			b.hidden = !this.courses.includes(b.dataset.course);
			const id = b.dataset.course, tr = host.built[ id ], cv = b.querySelector( 'canvas' ), g = cv.getContext( '2d' );
			g.clearRect( 0, 0, cv.width, cv.height );
			host.drawTrack( g, tr, host.fitted( tr, cv.width, cv.height, 16 ), 5 );
			b.querySelector( 'span' ).textContent = `${ Math.round( tr.open ? tr.finishS - tr.startS : tr.length ).toLocaleString( 'en-GB' ) } m${ [ !this.looksOn && host.sunOver( id ).night && ', night', !this.looksOn && host.weather( id ) !== 'dry' && `, ${ WEATHER[ host.weather( id ) ].name.toLowerCase() }` ].filter( Boolean ).join( '' ) }`;

		}
		$( 'vsback' ).dataset.key = pad ? 1 : '';
		$( 'vsgo' ).dataset.key = pad ? 0 : '';
		$( 'vsrandom' ).dataset.key = pad ? 3 : '';
		showKeys();
		this.mark();

	}

	// Who drives what there. For a stock car race everybody gets another car
	line() {

		const cup = isCup( this.host.built[ this.trackId ] );
		if ( this.lined === cup ) return;
		this.lined = cup;
		const cast = this.net ? this.seats : null;
		$( 'lineup' ).replaceChildren( ...this.seats.map( ( s, i ) => {

			const el = document.createElement( 'span' ), cv = Object.assign( document.createElement( 'canvas' ), { width: 150, height: 96 } ), text = document.createElement( 'b' ), who = document.createElement( 'small' );
			cv.getContext( '2d' ).drawImage( cup ? this.thumb( CUP.car, LIVERIES[ i ] ) : this.thumb( s.vehicle ), 0, 0 );
			who.textContent = cast || s.who !== null ? `Player ${(s.no ?? i) + 1}` : 'Computer';
			text.append( who, cup ? called( LIVERIES[ i ] ) : VEHICLES[ s.vehicle ].name );
			el.className = s.who === null ? '' : 'human'; el.style.setProperty( '--c', cup ? LIVERIES[ i ].mark : COLORS[s.no ?? i] );
			el.append( cv, text );
			return el;

		} ), ...cup ? [ Object.assign( document.createElement( 'span' ), { className: 'more', textContent: `and ${ CUP.field - SEATS } more` } ) ] : [] );

	}

	// Only the chosen card, the pictures stay
	mark() {

		this.line();

		for ( const b of this.cards ) b.setAttribute( 'aria-pressed', String( b.dataset.course === this.trackId ) );
		$( 'vsabout' ).textContent = this.lined ? `Stock car race: ${ CUP.field } cars, all the same, no nitro. Use the slipstream, then pull out` : TRACKS[ this.trackId ].text;
		this.cards.find( ( b ) => b.dataset.course === this.trackId ).scrollIntoView( { block: 'nearest' } );
		this.net?.sync();

	}

	anyTrack() { if (this.looksOn) return; const others = this.courses.filter( ( id ) => id !== this.trackId ); this.trackId = others[ Math.floor( Math.random() * others.length ) ]; this.mark(); }

	// Up and down go by what is on screen: as many cards as there are in a row. The last row may be shorter
	step( what ) {

		if ( what === 'left' || what === 'right' ) this.trackId = turn( this.courses, this.trackId, what === 'left' ? - 1 : 1 );
		else {

			const { courses } = this, row = this.cards.filter( ( b ) => ! b.hidden && b.offsetTop === this.cards[ 0 ].offsetTop ).length;
			const now = courses.indexOf( this.trackId ), last = courses.length - 1, next = now + ( what === 'up' ? - row : row );
			if ( next >= 0 && Math.floor( now / row ) !== ( what === 'up' ? - 1 : Math.floor( last / row ) ) ) this.trackId = courses[ Math.min( last, next ) ];

		}
		this.mark();

	}

	// menu: back to the main menu
	close(menu = true) {

		this.stopRace();
		this.net?.leave(); this.net = null;
		this.mode = '';
		$( 'lobby' ).hidden = true;
		$('lobby').classList.remove('net', 'door'); $('vsgo').disabled = $('vsrandom').disabled = false; $('vsback').textContent = 'Back';
		if (menu) this.host.leave();

	}

	// The four seats, over the net some may be empty
	showSeats() {

		document.querySelectorAll('.seat').forEach((el, i) => {

			const s = this.seats.find((q) => q.no === i), g = el.querySelector('canvas').getContext('2d'), say = (c, text) => { el.querySelector(c).textContent = text; };
			el.classList.toggle('human', !!s);
			g.imageSmoothingEnabled = false;
			g.clearRect(0, 0, 150, 96);
			if (s) g.drawImage(this.thumb(s.vehicle), 0, 0);
			say('strong', s ? VEHICLES[s.vehicle].name : 'Free');
			say('.who', s ? `Player ${i + 1}${s.far ? '' : ' (you)'}` : '');
			say('.how', !s ? 'Waiting for somebody with the code' : s.far ? '' : this.aidText(s.who));

		});

	}

	showLobby() {

		if (this.net) { this.net.show(); return; }

		document.querySelectorAll( '.seat' ).forEach( ( el, i ) => {

			const s = this.seats[ i ], g = el.querySelector( 'canvas' ).getContext( '2d' ), q = ( c ) => el.querySelector( c );
			el.classList.toggle( 'human', s.who !== null );
			g.imageSmoothingEnabled = false;
			g.clearRect( 0, 0, 150, 96 );
			g.drawImage( this.thumb( s.vehicle ), 0, 0 );
			q( 'strong' ).textContent = VEHICLES[ s.vehicle ].name;
			q( '.who' ).textContent = s.who === null ? 'Computer' : `Player ${ i + 1 }: ${ label( s.who ) }`;
			q( '.how' ).textContent = s.who === null ? `Press ${ padButton( 9 ) } to join` : `◄ ► vehicle, ${ s.who === 'keys' ? 'Esc' : padButton( 1, this.padId( s.who ) ) } to leave, ${ this.aidText( s.who ) }`;

		} );
		const n = this.humans().length;
		const option = ( id, text ) => { $( id ).querySelector( 'strong' ).textContent = text; };   // fields of a fixed width, so nothing jumps
		option( 'vslevel', `${ LEVELS[ this.level ].name } ${ this.level + 1 }/${ LEVELS.length }` );
		option( 'vsdice', `${ RIVALS.names[ this.dice % RIVALS.names.length ] }` );
		$( 'vsdice' ).disabled = n === SEATS;
		option( 'vsfight', `${ this.fight ? 'on' : 'off' }` );
		$( 'vstitle' ).textContent = 'Multiplayer'; $( 'vsgo' ).textContent = 'Choose track';
		$( 'vshint' ).textContent = n ? `Press ${ padButton( 0 ) } or Enter to choose the track.${ n < SEATS ? ' The computer drives the free seats.' : '' }` : `To join, press ${ padButton( 9 ) } on the gamepad or Enter on the keyboard.`;
		// Go and the settings only obey gamepads that have joined
		const joined = this.humans().some( ( s ) => s.who !== 'keys' );
		$( 'vsback' ).dataset.key = 8;
		$( 'vsgo' ).dataset.key = joined ? 0 : '';
		$( 'vslevel' ).dataset.key = joined ? 7 : '';
		$( 'vsdice' ).dataset.key = joined ? 3 : '';
		$( 'vsfight' ).dataset.key = joined ? 2 : '';
		showKeys();

	}

	// Small picture of the vehicle: render once into a corner of the canvas and copy
	thumb( id, livery = null ) {

		const key = id + ( livery?.no || '' );
		this.thumbs ??= {};
		if ( this.thumbs[ key ] ) return this.thumbs[ key ];
		const { renderer } = this.host, size = renderer.getSize( new THREE.Vector2() ), w = 150, h = 96;
		const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera( 26, w / h, 0.1, 50 ), sun = new THREE.DirectionalLight( '#fff4d8', 2.4 ), model = buildCar( id, livery );
		scene.background = new THREE.Color( C.fog );
		sun.position.set( - 3, 6, 5 );
		scene.add( sun, new THREE.HemisphereLight( '#ffffff', '#ffb0e0', 2 ), model.root );
		model.root.rotation.y = 0.75; model.root.translateZ( model.middle );
		cam.position.set( 0, 3.2, 8.4 ); cam.lookAt( 0, 1.05, 0 );
		renderer.setScissorTest( true );
		renderer.setViewport( 0, 0, w, h ); renderer.setScissor( 0, 0, w, h );
		renderer.render( scene, cam );
		const cv = Object.assign( document.createElement( 'canvas' ), { width: w, height: h } );
		cv.getContext( '2d' ).drawImage( renderer.domElement, 0, size.y - h, w, h, 0, 0, w, h );
		renderer.setScissorTest( false ); renderer.setViewport( 0, 0, size.x, size.y );
		disposeCar( model );
		return this.thumbs[ key ] = cv;

	}

	join( who ) {

		const s = this.seats.find( ( q ) => q.who === null );
		if ( ! s ) return;
		s.who = who;
		if ( this.mode === 'lobby' ) { this.showLobby(); return; }

		// In mid-race: take over the place of a computer driver
		const r = this.race.racers[ this.seats.indexOf( s ) ];
		r.human = true; r.input = { x: 0, z: 0, nitro: false }; this.assist( r, who );
		this.say( r, 'You take over!' );
		this.arrange();

	}

	drop( who ) {

		const s = this.seat( who );
		if ( ! s ) return;
		s.who = null;
		if ( this.mode === 'track' && ! this.humans().length ) { this.lobby(); return; }
		if ( ! this.race ) { this.show(); return; }
		this.race.racers[ this.seats.indexOf( s ) ].human = false;
		this.arrange();

	}

	// One-off action by a player
	act( who, what ) {

		if (this.net) { const me = this.humans()[0]; if (me) me.who = who; }   // one player, with whatever is at hand
		const s = this.seat( who ), keys = who === 'keys';
		if ( this.rerun ) { if ( s || ! this.humans().length ) this.rerun.act( what ); }   // only what SHOWPAD and SHOW name gets here then
		else if ( this.host.pausing() ) this.host.nav( { start: 'back', select: 'back' }[ what ] || what );
		else if (this.net && ['door', 'lobby'].includes(this.mode)) this.net.act(what);
		else if ( this.mode === 'lobby' ) {

			if ( what === 'select' ) this.close();
			else if ( what === 'level' && ( keys || s ) ) this.nextLevel();
			else if ( what === 'dice' && ( keys || s ) ) this.roll();
			else if ( what === 'fight' && ( keys || s ) ) this.toggleFight();
			else if ( what === 'aid' ) { if ( s ) this.turnAid( who, 'share' ); }
			else if ( what === 'pedals' ) { if ( s ) this.turnAid( who, 'gas', 'brake' ); }
			else if ( ! s ) {

				if ( what === 'start' || ( keys && what === 'ok' ) ) this.join( who );
				else if ( what === 'back' && ( keys || ! this.humans().length ) ) this.close();

			} else if ( what === 'left' || what === 'right' ) { s.vehicle = turn( this.host.cars(), s.vehicle, what === 'left' ? - 1 : 1 ); if ( s === this.humans()[ 0 ] ) this.match(); else this.yield( s ); this.showLobby(); }
			else if ( what === 'ok' ) this.pickTrack();
			else if ( what === 'back' ) this.drop( who );

		} else if ( this.mode === 'track' ) {

			if ( ! s || s !== this.humans()[ 0 ] ) return;
			if (this.looksOn) { if (what === 'back' || what === 'select') this.close(); return; }
			if ( what === 'ok' || what === 'start' ) this.start();
			else if ( what === 'back' || what === 'select' ) this.lobby();
			else if ( what === 'dice' ) this.anyTrack();
			else if ( [ 'left', 'right', 'up', 'down' ].includes( what ) ) this.step( what );

		} else if ( this.mode === 'race' ) {

			if ( what === 'select' ) this.host.pause();
			else if ( ! s ) { if ( what === 'start' && ! this.over ) this.join( who ); }
			else if ( this.over ) { if ( what === 'start' ) this.start(); else if ( what === 'back' ) { if (this.looksOn) this.host.pause(); else this.pickTrack(); } }
			else if ( what === 'start' && ! keys ) this.host.pause();
			else if ( what === 'shot' ) this.race.racers[ this.seats.indexOf( s ) ].wants = true;
			else if ( what === 'power' ) { const r = this.race.racers[ this.seats.indexOf( s ) ]; if ( ! this.race.wait && ! r.done ) usePower( r.car, r.style ); }
			else if ( what === 'reset' ) { const r = this.race.racers[ this.seats.indexOf( s ) ]; if ( ! this.race.wait && ! r.done ) { r.style.lose(); r.car.placeAt( r.car.safeS ); this.jump( r ); } }

		}

	}

	// ---------- Gamepads ----------
	pads() { try { return [ ...navigator.getGamepads() ].filter( ( p ) => p && p.connected ); } catch { return []; } }

	padId( index ) { return this.pads().find( ( p ) => p.index === index )?.id; }

	buttons( p ) {

		const b = ( i ) => ( p.buttons[ i ]?.value || 0 ) > 0.5, [ ax = 0, ay = 0 ] = p.axes;
		return { left: b( 14 ) || ax < - 0.6, right: b( 15 ) || ax > 0.6, up: b( 12 ) || ay < - 0.6, down: b( 13 ) || ay > 0.6, ok: b( 0 ), back: b( 1 ), start: b( 9 ), select: b( 8 ), dice: b( 3 ), level: b( 7 ), power: b( 3 ), reset: b( 4 ), aid: b( 4 ), shot: b( 5 ), pedals: b( 5 ), fight: b( 2 ) };

	}

	pollPads() {

		const pads = this.pads();
		let fast = this.host.input.down.has( 'KeyF' );
		if ( usePad( pads[ 0 ]?.id || '' ) ) this.show();
		for ( const s of this.humans() ) if ( s.who !== 'keys' && ! pads.some( ( p ) => p.index === s.who ) ) if (this.net) s.who = 'keys'; else this.drop( s.who );   // unplugged: the computer takes over
		for ( const p of pads ) {

			const now = this.buttons( p ), old = this.held[ p.index ] || {};
			this.held[ p.index ] = now;
			if ( this.rerun ) { fast = this.host.input.watch( p, this.shown[ p.index ] ??= {}, ( k ) => { if ( this.rerun ) this.act( p.index, k ); } ) || fast; continue; }
			for ( const k in now ) if ( now[ k ] && ! old[ k ] ) this.act( p.index, k );

		}

		if ( this.rerun ) this.rerun.fast = fast;
		return pads;

	}

	// ---------- Race ----------
	start() {

		if (this.mode === 'loading' || this.looksOn) return;
		this.host.keepTrack( this.trackId );
		if (this.net) this.net.start(); else this.launch();

	}

	launch() {

		if (this.host.pausing()) this.host.resume();
		this.stopRace();
		this.mode = 'loading';
		this.host.raise( TRACKS[ this.trackId ].name, this.prepare() );

	}

	*prepare() {

		const { host } = this;
		this.track = host.built[ this.trackId ];
		this.scene = new THREE.Scene();
		this.world = yield* raiseWorld( this.scene, this.track );
		this.mode = 'race'; this.over = this.ending = this.acc = 0; this.flash = 0;
		host.input.menu = false;
		$( 'lobby' ).hidden = true;
		document.body.classList.remove( 'inmenu' );
		document.body.classList.add( 'versus' );
		this.fx = new Effects( this.scene, this.track, 3 );
		this.soot = new Soot( this.scene, 4 );
		this.race = new Race( this.track, this.seats.map( ( s ) => ( { vehicle: s.vehicle, human: s.who !== null, far: s.far, no: s.no } ) ), ( kind, r, d ) => this.event( kind, r, d ), this.level, this.net ? this.net.fight : this.fight, isCup( this.track ) );
		this.lootView = new LootView( this.scene, this.race.loot ); this.armsView = new ArmsView( this.scene, this.race.arms, this.fx ); this.gateView = new GateView( this.scene, this.race.track );
		for ( const r of this.race.racers ) {

			r.jumps = r.hard = r.wet = 0;
			if ( r.human ) this.assist( r, this.seats[ r.i ].who );
			r.model = buildCar( r.vehicle, r.livery ); if ( r.livery ) packCar( r.model ); r.car.wet = this.weather() === 'rain'; r.car.snowy = this.weather() === 'snow' || !! this.track.def.snow;
			r.chase = new Chase( new THREE.PerspectiveCamera( 60, 1, 0.1, 900 ) );
			r.rumble = new Rumble();
			r.snap = true; r.big = r.small = null;
			// Colourful arrow above the roof, visible to everyone else
			r.tag = new THREE.Mesh( new THREE.ConeGeometry( 0.32, 0.6, 4 ).rotateX( Math.PI ), new THREE.MeshBasicMaterial( { color: tone( r ) } ) );
			this.scene.add( r.model.root, r.tag );

		}

		const light = this.net ? this.net.light : host.sunOver( this.trackId );
		daylight( this.scene, this.world, light );
		this.night = light.night ? new Night( this.scene, this.world, this.race.racers.slice( 0, SEATS ), null, light.dark ) : null;
		if ( this.night ) for ( const r of this.race.racers.slice( SEATS ) ) this.night.lamps( r.model );
		this.fx.marks.material.color.multiplyScalar( 1 - 0.88 * light.dark );   // like in main.js
		const sky = this.weather();
		this.rain = sky === 'rain' ? new Rain( this.scene, this.world, this.track, this.fx, light.dark, SEATS ) : sky === 'snow' ? new Snowfall( this.scene, this.world, this.track, this.fx, light.dark, this.race.racers.flatMap( ( r ) => [ r.model.root, r.tag ] ) ) : null;
		this.tape = this.net ? null : new Tape( this.track, this.race.racers.map( ( r ) => ( { car: r.car, vehicle: r.vehicle, get human() { return r.human; } } ) ), this.race.loot, this.race.arms );
		const map = $( 'vsmap' );
		this.fit = host.fitted( this.track, map.width, map.height, 12 );
		this.arrange();
		this.net?.loaded();

	}

	stopRace() {

		if ( ! this.race ) return;
		this.endReplay();
		this.race = null;
		this.host.dispose( this.scene );
		this.scene = this.night = this.rain = null;
		this.sounds.forEach( ( s ) => s.rain( 0 ) );
		for ( const s of [ ...this.sounds, ...this.rivals ] ) s.setMuted( true );
		this.host.sound()?.setMuted( this.host.muted() );
		this.host.setRows();
		$( 'panes' ).innerHTML = ''; $( 'result' ).hidden = true;
		document.body.classList.remove( 'versus' );

	}

	// Silence while pausing
	hush( on ) {

		for ( const s of [ ...this.sounds, ...this.rivals ] ) { s.setMuted( true ); if ( on ) s.rain( 0 ); }
		if ( ! on ) this.tune();

	}

	// Split the picture: one human sees everything, two side by side, a grid from three up.
	// With three, the fourth pane shows the computer driver.
	arrange() {

		const { racers } = this.race, people = racers.filter( ( r ) => r.human ), n = people.length;
		const shown = n > 2 ? racers.slice( 0, SEATS ) : n ? people : racers.slice( 0, 1 ), boxes = LAYOUTS[ shown.length ];
		this.host.setRows( shown.length === 4 ? 440 : undefined );
		$( 'panes' ).innerHTML = '';
		$( 'panes' ).className = `split${ shown.length }`;
		$( 'vsmap' ).className = `split${ shown.length }`;
		this.views = shown.map( ( r, k ) => {

			const [ x, y, w, h ] = boxes[ k ], el = document.createElement( 'div' );
			el.className = `pane p${ k }`;
			el.style.cssText = `left:${ x * 100 }%;top:${ y * 100 }%;width:${ w * 100 }%;height:${ h * 100 }%;--c:${ tone( r ) }`;
			el.innerHTML = '<div class="pos"></div><div class="name"></div><div class="info"></div><div class="big"></div><div class="small"></div><div class="tank"><i></i></div><div class="kmh"></div><div class="stack"></div><figure class="photo"></figure>';
			el.querySelector( '.name' ).textContent = `${ r.human ? 'Player ' + ( r.no + 1 ) : 'Computer' }, ${ r.livery ? called( r.livery ) : VEHICLES[ r.vehicle ].name }`;
			el.querySelector( '.tank' ).hidden = ! r.car.tuning.nitroTime && ! r.livery;
			el.classList.toggle( 'cup', !! r.livery );
			$( 'panes' ).append( el );
			r.chase.snap = true;
			return { r, box: boxes[ k ], photo: new Photo( el.querySelector( '.photo' ) ), el: Object.fromEntries( [ ...el.children ].map( ( c ) => [ c.className, c ] ) ), fill: el.querySelector( 'i' ) };

		} );
		this.tune();

	}

	// Every human gets their own engine sound, together no louder than one. The computer's cars
	// are heard from where they are, see listen
	tune() {

		const main = this.host.sound(), people = this.race.racers.filter( ( r ) => r.human );
		for ( const r of this.race.racers ) r.sound = r.rival = null;
		if ( ! main ) return;
		main.setMuted( true );
		people.forEach( ( r, k ) => {

			const s = this.sounds[ k ] ??= new Sound( main.ctx, VEHICLES[ r.vehicle ].sound );
			s.volume = SOUND.volume / Math.sqrt( people.length ) * ( people.length < SEATS ? 0.85 : 1 );   // room for the others
			s.voice( VEHICLES[ r.vehicle ].sound );
			r.sound = s;

		} );
		this.sounds.forEach( ( s, k ) => s.setMuted( this.host.muted() || k >= people.length ) );
		const others = people.length ? this.closest().slice( 0, this.race.pack ? VOICES : undefined ) : [];
		others.forEach( ( r, k ) => {

			const s = this.rivals[ k ] ??= new Sound( main.ctx, VEHICLES[ r.vehicle ].sound, this.crowd ??= crowd( main.ctx ) );
			s.volume = SOUND.volume * SOUND.rival;
			s.voice( VEHICLES[ r.vehicle ].sound );
			r.rival = s;

		} );
		this.rivals.forEach( ( s, k ) => s.setMuted( this.host.muted() || k >= others.length ) );
		this.quiet = this.host.muted();

	}

	// The cars of the computer, those next to a human first
	closest() {

		const { racers } = this.race, people = racers.filter( ( r ) => r.human ), away = ( r ) => Math.min( ...people.map( ( q ) => Math.hypot( q.car.x - r.car.x, q.car.z - r.car.z ) ) );
		return racers.filter( ( r ) => ! r.human && ! r.lost ).map( ( r ) => [ away( r ), r ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] || a[ 1 ].i - b[ 1 ].i ).map( ( q ) => q[ 1 ] );

	}

	// A large field shares a few voices, which go to whoever is close; there all cars sound alike
	lend( dt ) {

		if ( ! this.race.pack || ( this.lent = ( this.lent || 0 ) - dt ) > 0 ) return;
		this.lent = 0.4;
		const near = this.closest();
		for ( const r of near.slice( 0, VOICES - 1 ) ) if ( ! r.rival ) { const q = near.findLast( ( o ) => o.rival ); if ( ! q ) return; r.rival = q.rival; q.rival = null; }

	}

	// With several humans the one it is loudest for hears it from their side
	listen( dt ) {

		const ears = this.race.racers.filter( ( r ) => r.human ).map( ( { car, chase } ) => ( { x: car.x, z: car.z, vx: car.vx, vz: car.vz, yaw: chase.yaw } ) );
		if ( ears.length ) this.lend( dt );
		for ( const r of this.race.racers ) if ( r.rival && ears.length ) {

			r.rival.place( ears.map( ( e ) => hear( e, r.car ) ).reduce( ( a, b ) => b.gain > a.gain ? b : a ) );
			r.rival.update( dt, r.car, r.pedals || { x: 0, z: 0 } );

		}

	}

	say( r, text, time = 1.6 ) { r.big = { text, time }; }
	shout(text) { const r = this.race?.racers.find((q) => q.human); if (r) this.say(r, text, 2.5); }
	announce(r) { this.say( r, r.place === 1 ? 'You won!' : `${ nth( r.place ) } place`, 4 ); r.sound?.fanfare( Math.max( 1, 5 - r.place ) ); }
	jump( r ) { if (!r.net) r.jumps ++; r.snap = r.chase.snap = true; r.springs.reset(); }

	event( kind, r, d ) {

		if ( this.rerun ) return;   // whoever is still on the way arrives behind the scenes
		this.note( kind, r, d );
		const all = ( text, time ) => { for ( const q of this.race.racers ) this.say( q, text, time ); };
		if ( kind === 'count' ) { all( String( d ), 0.95 ); this.race.racers.forEach( ( q ) => q.sound?.tick( d ) ); }
		else if ( kind === 'go' ) { all( 'Go!', 1 ); this.race.racers.forEach( ( q ) => q.sound?.chime( 3 ) ); }
		else if ( kind === 'lap' ) this.say( r, r.lap === this.race.laps ? 'Final lap!' : `Lap ${ r.lap }` );
		else if (kind === 'finish') { if (this.net) this.net.finished(r); else this.announce(r); }
		else if ( kind === 'bump' ) ( r.sound || r.rival )?.crash( Math.min( 0.7, d / 14 ), false );
		else if ( kind === 'style' ) this.styled( r, d );
		else if ( kind === 'arms' ) this.armed( r, d );
		else if ( kind === 'fight' && ( d.kind === 'oil' || d.kind === 'missile' ) ) {

			this.say( r, 'Gotcha!', 1.2 );
			this.say( d.victim, `${ d.kind === 'oil' ? 'Oiled' : 'Blown up' } by ${ this.who( r ) }!` );

		} else if ( kind === 'fight' && d.kind === 'spin' ) {

			this.say( r, 'Oops! Sorry!', 1.2 );
			this.say( d.victim, `Spun round by ${ this.who( r ) }!` );

		} else if ( kind === 'fight' && d.kind !== 'ram' ) {

			this.say( r, d.kind === 'fall' ? d.victim.car.sunk ? 'Splash!' : 'Bye-bye!' : 'Out of my way!' );
			this.say( d.victim, `Shoved by ${ this.who( r ) }!` );

		}

	}

	// For the replay
	note( kind, r, d ) {

		const { tape } = this;
		if (!tape) return;
		if ( kind === 'finish' ) tape.note( 'finish', r.i, { place: r.place } );
		else if ( kind === 'bump' ) tape.note( 'bump', r.i, { power: d } );
		else if ( kind === 'fight' ) tape.note( 'fight', r.i, { how: d.kind, other: d.victim.i, gain: d.gain, name: d.name } );
		else if ( kind === 'arms' ) { if ( d.kind !== 'lock' ) tape.note( d.kind, r.i, d.kind === 'boom' ? { aim: { ...d.data.aim }, sky: ! d.data.target } : {} ); }
		else if ( kind === 'style' && d.kind === 'crash' ) tape.note( 'crash', r.i, { power: d.d.power, block: d.d.block } );
		else if ( kind === 'style' && d.kind === 'trap' && r.human ) tape.note( 'trap', r.i, { i: d.d.i, kmh: d.d.kmh } );

	}

	// ---------- Replay ----------
	// Starts by itself behind the results, with the highlights: that is where the rams are
	replay() {

		const { host, race } = this, { racers } = race;
		if ( this.rerun || ! this.tape.n ) return;
		if ( this.flash > 0 ) { this.flash = 0; this.world.flash( this.flashAt, false ); }
		for ( const s of [ ...this.sounds, ...this.rivals ] ) { s.setMuted( true ); s.rain( 0 ); }
		host.setRows();
		this.shown = {}; host.input.show = true; host.input.down.clear();
		document.activeElement?.blur(); host.toast( '', 0.01 );
		const winner = race.order()[ 0 ];
		this.rerun = new Rerun( host, {
			scene: this.scene, world: this.world, track: this.track, tape: this.tape, cast: racers.map( ( r ) => ( { model: r.model, vehicle: r.vehicle, name: this.who( r ) } ) ),
			fx: this.fx, soot: this.soot, night: this.night, rain: this.rain, lootView: this.lootView, armsView: this.armsView, gateView: this.gateView,
			hide: racers.map( ( r ) => r.tag ), best: true, title: [ this.track.name, `${ this.who( winner ) } won${ winner.time ? `, ${ host.fmt( winner.time ) }` : '' }` ],
			again: () => this.start(), leave: () => this.pickTrack(),
		} );

	}

	endReplay() {

		if ( ! this.rerun ) return;
		this.rerun.close(); this.rerun = null;
		Object.assign( this.host.input, { show: false, sticky: true } );
		this.host.input.down.clear();

	}

	// The others drive on to the finish, unseen, a little faster than time
	arrive() {

		const { race } = this;
		for ( let i = 0; i < 3 && race.finished < race.racers.length && race.time < this.until; i ++ ) race.step();
		if ( this.listed !== race.finished ) this.result();

	}

	who( r ) { return r.human || r.net ? 'Player ' + ( r.no + 1 ) : r.livery ? called( r.livery ) : VEHICLES[ r.vehicle ].name; }

	// Oil and missiles, see arms.js
	armed( r, { kind, data } ) {

		const voice = r.sound || r.rival;
		if ( kind === 'oil' || kind === 'slip' ) voice?.splat();
		else if ( kind === 'launch' ) { voice?.launch(); if ( data.target ) { data.target.sound?.alarm(); if ( data.target.human ) this.say( data.target, 'Incoming!', data.flight ); } }
		else if ( kind === 'lock' ) { r.sound?.alarm( true ); if ( r.human ) this.say( r, 'Dodge it!', 1 ); }
		else {

			this.armsView.boom( data.aim, ! data.target );
			for ( const q of this.race.racers ) { const near = Math.max( 0.12, 1 - Math.hypot( q.car.x - data.aim.x, q.car.z - data.aim.z ) / 90 ); if ( data.target ) q.sound?.boom( near ); else q.sound?.blast( 'fireworks', near ); }

		}

	}

	styled( r, { kind, d } ) {

		const n = ( v ) => Math.round( v ).toLocaleString( 'en-GB' ), note = ( text, bad ) => { r.small = { text, bad, time: 1.6 }; };
		if ( kind === 'award' ) { note( `${ d.name } +${ n( d.gain ) }` ); r.sound?.chime( d.combo ); }
		else if ( kind === 'coin' ) r.sound?.coin( d.coins );
		else if ( kind === 'dash' ) r.sound?.fizz( d.hot );
		else if ( kind === 'used' ) { note( `${ POWERS[ d.kind ] }!` ); r.sound?.fanfare( 4 ); }
		else if ( kind === 'gate' ) { if ( d.hit ) { note( `Gate${ d.row > 1 ? ' ×' + d.row : '!' } +${ n( d.gain ) }` ); r.sound?.tick( d.row ); } else note( 'Missed a gate!', true ); }
		else if ( kind === 'donut' ) { note( `${ d.hot >= 0.5 ? 'Nitro ' : d.back >= 0.95 ? 'Reverse ' : '' }Donut ×${ d.n } +${ n( d.gain ) }` ); r.sound?.fanfare( d.n ); }
		else if ( kind === 'cost' ) note( `${ d.name }${ d.cost ? ` –${ n( d.cost ) }` : '' }`, true );
		else if ( kind === 'crash' ) r.sound?.crash( d.power, d.block );
		else if ( kind === 'trap' && r.human ) {

			if ( this.flash > 0 ) this.world.flash( this.flashAt, false );   // two cameras at once
			this.world.flash( d.i, true ); this.flash = 0.14; this.flashAt = d.i; this.night?.flash();
			r.shot = d;
			r.sound?.shutter();

		}

	}

	result() {

		$('resultown').hidden = this.looksOn; $('resultnet').hidden = !this.looksOn;
		if (this.looksOn) $('resultnet').textContent = `${this.net.name(this.net.leader)} decides what comes next`;
		$( 'result' ).hidden = false;
		$( 'result' ).classList.toggle( 'many', !! this.race.pack );
		const bully = this.race.bully();
		$( 'ranks' ).replaceChildren( ...this.race.order().map( ( r, k ) => {

			const li = document.createElement( 'li' );
			li.style.setProperty( '--c', tone( r ) );
			li.textContent = `${ k + 1 }. ${ r.livery ? this.who( r ) : `${ r.human || r.net ? 'Player ' + ( r.no + 1 ) : 'Computer' }, ${ VEHICLES[ r.vehicle ].name }` }: ${ r.done ? this.host.fmt( r.time ) : r.lost ? 'has left' : 'still driving' }, ${ Math.round( r.style.points ).toLocaleString( 'en-GB' ) } points`;
			if ( r === bully ) li.append( Object.assign( document.createElement( 'em' ), { textContent: `Bully of the Race: ${ r.fight.toLocaleString( 'en-GB' ) } fight points` } ) );
			return li;

		} ) );
		this.listed = this.race.finished;

	}

	frame( dt ) {

		const pads = this.pollPads();
		if ( this.mode === 'lobby' || this.mode === 'track' || this.mode === 'door' ) { this.host.backdrop( dt ); return; }
		const idle = this.host.pausing();
		if ( this.mode !== 'race' || idle && ! this.net ) return;   // the others do not wait
		if ( this.rerun ) { this.arrive(); this.rerun.frame( dt ); this.host.filmed( dt ); return; }
		const { race, fx } = this;

		for ( const s of this.humans() ) {

			if (this.net) { const k = this.host.input.keys(); if (k.x || k.z || k.nitro) s.who = 'keys'; }
			const pad = pads.find( ( p ) => p.index === s.who ), c = idle ? {} : s.who === 'keys' ? this.host.input.keys() : padControls( pad );
			race.racers[ this.seats.indexOf( s ) ].input = { x: c.x || 0, z: c.z || 0, nitro: !! c.nitro };
			race.racers[ this.seats.indexOf( s ) ].peek = c.peek ?? null;

		}

		this.acc += this.net ? this.net.due(dt) : dt;
		while ( this.acc >= STEP ) {

			this.acc -= STEP;
			const waits = race.wait > 0;
			race.step();
			if ( ! waits ) this.tape?.step( race.racers.map( ( r ) => r.pedals ), race.racers.map( ( r ) => r.progress ) );
			if ( race.wait ) continue;
			for ( const r of race.racers ) {

				if (r.lost) continue;
				if ( r.car.event === 'respawn' ) this.jump( r );
				if ( r.car.event === 'astray' ) this.say( r, 'Find a ramp!' );
				if ( r.car.cut ) this.say( r, 'No shortcuts!' );
				trails( r.car, r.model, fx, r.springs.trailer );
				if ( r.human ) r.rumble.feel( r.car, r.model );
				if ( r.human && r.aid && ! r.done ) r.rumble.aids( r.aid, STEP );
				if ( r.car.splash ) ( r.sound || r.rival )?.splash( Math.min( 1, r.car.splash / 20 ) );
				if ( r.car.landed ) r.sound?.thump( Math.min( 1, r.car.landed ) );

			}
			this.net?.stepped();

		}

		for ( const s of this.humans() ) if ( s.who !== 'keys' ) race.racers[ this.seats.indexOf( s ) ].rumble.send( pads.find( ( p ) => p.index === s.who ) );

		// Over once all humans have finished; wait briefly so that nobody skips on by accident
		const people = race.racers.filter( ( r ) => r.human );
		if ( ! this.over && ( people.length ? people : race.racers ).every( ( r ) => r.done ) ) {

			this.ending += dt;
			if ( this.ending > 2 ) { this.over = 1; this.wait = REPLAY; this.until = race.time + 240; this.result(); }

		}

		if ( this.over && this.listed !== race.finished ) this.result();
		if ( this.over && ! this.net && ( this.wait -= dt ) <= 0 ) { this.replay(); return; }

		if ( this.quiet !== this.host.muted() || ( ! race.racers.some( ( r ) => r.sound ) && this.host.sound() && people.length ) ) this.tune();
		if ( this.flash > 0 && ( this.flash -= dt ) <= 0 ) this.world.flash( this.flashAt, false );
		this.host.stepped();
		this.draw( dt, this.acc / STEP );

	}

	draw( dt, t ) {

		const { race, scene, world, fx } = this, { renderer } = this.host, size = renderer.getSize( new THREE.Vector2() ), order = race.order();
		for ( const r of race.racers ) {

			r.at = pose( r.car, r.model, r.springs, dt, t, r.snap );
			r.snap = false;
			r.tag.position.set( r.at.x, r.at.y + 3.1, r.at.z ); r.tag.rotation.y += dt * 3;
			r.sound?.update( dt, r.car, r.done ? { x: 0, z: 0.3 } : r.input );
			for ( const k of [ 'big', 'small' ] ) if ( r[ k ] && ( r[ k ].time -= dt ) <= 0 ) r[ k ] = null;

		}

		this.listen( dt );
		fx.update( dt ); for ( const r of race.racers ) this.soot.feed( r.model, dt, ! r.car.sunk && ! r.lost ); this.soot.update( dt );
		this.lootView.update( dt ); this.armsView.update( dt ); this.gateView.update( dt, race.racers.map( ( r ) => r.car ) );
		world.update( dt, race.racers );
		const all = race.racers.map( ( r ) => r.car );
		this.night?.update( all, dt ); this.rain?.tick( all, dt );
		race.racers.find( ( r ) => r.sound )?.sound.rain( this.rain && ! this.rain.snow ? 1 : 0 );   // heard once is enough

		// Photos first, the panes then draw over the corner used for them
		for ( const { r, photo } of this.views ) {

			photo.update( dt );
			if ( ! r.shot ) continue;
			world.follow( r.at.x, r.at.y, r.at.z );
			const shot = photo.take( renderer, scene, world, r.shot, r.model.root.position, VEHICLES[ r.vehicle ].name, r.car.tuning.topSpeed, race.racers.map( ( q ) => q.tag ) );
			this.host.keep( r.vehicle, { ...shot, track: this.track.name } );
			r.shot = null;

		}

		for ( const { r, box: [ , , bw, bh ] } of this.views ) {

			r.chase.camera.aspect = innerWidth * bw / ( innerHeight * bh );
			r.chase.follow( r.car, r.at, r.style, r.model.flare, dt );
			if ( r.peek !== null && r.peek !== undefined ) r.chase.peek( r.model, r.peek );

		}

		const paint = ( r ) => {

			world.follow( r.at.x, r.at.y, r.at.z );
			this.rain?.fall( r.chase.camera );
			this.world.mist?.see( r.chase.camera );
			const from = r.chase.camera.position;
			for ( const q of race.racers ) q.tag.visible = q !== r && ! q.lost && ( ! race.pack || ( q.human && q.tag.position.distanceTo( from ) > 11 ) );   // in the crowd one goes by the colours
			r.model.root.visible = r.peek === null || r.peek === undefined;
			renderer.render( scene, r.chase.camera );
			r.model.root.visible = true;

		};

		// Screenshots of a single pane, see gallery.js
		for ( const { r, box: [ , , bw, bh ] } of this.views ) if ( r.wants ) {

			r.wants = false;
			this.host.gallery.take( renderer, { track: this.track.name, car: VEHICLES[ r.vehicle ].name }, innerWidth * bw * devicePixelRatio, innerHeight * bh * devicePixelRatio, () => paint( r ) );
			r.sound?.shutter(); this.say( r, 'Click!' );

		}

		renderer.setScissorTest( true );
		for ( const { r, box: [ bx, by, bw, bh ], el, fill } of this.views ) {

			// The canvas counts from the bottom
			const x = Math.round( bx * size.x ), w = Math.round( ( bx + bw ) * size.x ) - x, top = Math.round( by * size.y ), h = Math.round( ( by + bh ) * size.y ) - top;
			renderer.setViewport( x, size.y - top - h, w, h ); renderer.setScissor( x, size.y - top - h, w, h );
			paint( r );

			el.pos.textContent = `${ order.indexOf( r ) + 1 }.`;
			el.info.textContent = `${ this.track.open ? `${ Math.max( 0, Math.round( race.goal - r.progress ) ).toLocaleString( 'en-GB' ) } m to go` : `Lap ${ r.lap }/${ race.laps }` }   ${ this.host.fmt( r.done ? r.time : race.time ) }${ r.style.combo > 1 ? `   Combo ×${ r.style.combo }` : '' }${ r.car.coins ? `   ${ r.car.coins } ${ r.car.coins === 1 ? 'coin' : 'coins' }` : '' }${ r.car.rocket ? '   Rocket!' : r.car.magnet ? '   Magnet' : '' }`;
			showStack( el.stack, r.car, r.human ? this.seats[ r.i ].who === 'keys' ? 'Q' : padButton( 3, this.padId( this.seats[ r.i ].who ) ) : '' );
			el.kmh.textContent = `${ Math.round( r.car.speed * 9 ) }`;
			el.big.textContent = r.big?.text || '';
			el.small.textContent = r.small?.text || '';
			el.small.classList.toggle( 'bad', !! r.small?.bad );
			fill.style.width = `${ ( r.livery ? drawn( r.car ) : r.car.nitro ) * 100 }%`;

		}

		renderer.setScissorTest( false );
		renderer.setViewport( 0, 0, size.x, size.y );

		const map = $( 'vsmap' ), g = map.getContext( '2d' );
		g.clearRect( 0, 0, map.width, map.height );
		this.host.drawTrack( g, this.track, this.fit, 4 );
		for ( const r of [ ...order ].reverse() ) if (!r.lost) { const x = this.fit.x( r.car.x ), y = this.fit.y( r.car.z ); g.fillStyle = C.night; g.fillRect( x - 5, y - 5, 10, 10 ); g.fillStyle = tone( r ); g.fillRect( x - 3, y - 3, 6, 6 ); }

	}

}
