// Multiplayer: joining, split screen and display. The race logic lives in race.js.
// A player is 'keys' (keyboard) or the number of their gamepad; null = computer.
import * as THREE from 'three';
import { STEP } from './car.js';
import { TRACKS } from './track.js';
import { padButton, showKeys, usePad } from './pads.js';
import { VEHICLES, buildCar, disposeCar } from './cars.js';
import { raiseWorld, Effects, C } from './world.js';
import { Soot } from './soot.js';
import { Race, LEVELS, LEVEL } from './race.js';
import { ArmsView } from './armsview.js';
import { LootView, POWERS, showStack, usePower } from './loot.js';
import { GateView } from './gates.js';
import { Rumble } from './rumble.js';
import { Chase, pose, trails } from './view.js';
import { Photo } from './photo.js';
import { Night } from './night.js';
import { daylight } from './daylight.js';
import { Rain } from './rain.js';
import { padControls } from './input.js';
import { Sound, SOUND, hear } from './sound.js';
import { crowd } from './surround.js';
import { Assist } from './assist.js';
import { racingLine } from './driver.js';

const $ = ( id ) => document.getElementById( id );
const COLORS = [ C.pink, C.blue, C.lime, C.orange ], SEATS = 4;
const tracks = Object.keys( TRACKS ).filter( ( id ) => ! TRACKS[ id ].stunt && ! TRACKS[ id ].city && ! TRACKS[ id ].school );
const turn = ( list, now, by ) => list[ ( list.indexOf( now ) + by + list.length ) % list.length ];
const label = ( who ) => who === null ? 'Computer' : who === 'keys' ? 'Keyboard' : `Gamepad ${ who + 1 }`;

// Viewports as [ left, top, width, height ] in fractions of the picture
const LAYOUTS = {
	1: [ [ 0, 0, 1, 1 ] ],
	2: [ [ 0, 0, 0.5, 1 ], [ 0.5, 0, 0.5, 1 ] ],
	4: [ [ 0, 0, 0.5, 0.5 ], [ 0.5, 0, 0.5, 0.5 ], [ 0, 0.5, 0.5, 0.5 ], [ 0.5, 0.5, 0.5, 0.5 ] ],
};

export class Versus {

	// host: what main.js provides (renderer, input, built, fmt, drawTrack, fitted, setRows, dispose, backdrop, sound, muted, leave, sunOver, isWet, keep, level, setLevel, fight, setFight)
	constructor( host ) {

		Object.assign( this, { host, mode: '', held: {}, aided: new Map(), seats: [], sounds: [], rivals: [], race: null, level: LEVELS[ host.level ] ? host.level : LEVEL, fight: host.fight } );
		$( 'seats' ).innerHTML = COLORS.map( ( c ) => `<div class="seat" style="--c:${ c }"><canvas width="150" height="96"></canvas><strong></strong><span class="who"></span><span class="how"></span></div>` ).join( '' );
		$( 'vsback' ).addEventListener( 'click', () => this.close() );
		$( 'vstrack' ).addEventListener( 'click', () => { this.trackId = turn( tracks, this.trackId, 1 ); this.showLobby(); $( 'vstrack' ).blur(); } );
		$( 'vslevel' ).addEventListener( 'click', () => { this.nextLevel(); $( 'vslevel' ).blur(); } );
		$( 'vsfight' ).addEventListener( 'click', () => { this.toggleFight(); $( 'vsfight' ).blur(); } );
		$( 'vsgo' ).addEventListener( 'click', () => { if ( ! this.humans().length ) this.join( 'keys' ); this.start(); $( 'vsgo' ).blur(); } );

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

	humans() { return this.seats.filter( ( s ) => s.who !== null ); }
	seat( who ) { return this.seats.find( ( s ) => s.who === who ); }

	// How well the computer drives; after the hardest level comes the easiest
	nextLevel() { this.level = ( this.level + 1 ) % LEVELS.length; this.host.setLevel( this.level ); this.showLobby(); }

	toggleFight() { this.fight = ! this.fight; this.host.setFight( this.fight ); this.showLobby(); }

	// ---------- Joining ----------
	open( vehicle, trackId ) {

		const rest = this.host.cars().filter( ( id ) => id !== vehicle ).sort( () => Math.random() - 0.5 );
		this.seats = [ vehicle, ...rest ].slice( 0, SEATS ).map( ( id ) => ( { vehicle: id, who: null } ) );
		this.trackId = tracks.includes( trackId ) ? trackId : tracks[ 0 ];   // the Gymkhana is for one
		this.lobby();

	}

	lobby() {

		this.stopRace();
		this.mode = 'lobby';
		this.host.input.menu = true;
		document.body.classList.add( 'inmenu' );
		$( 'lobby' ).hidden = false;
		for ( const p of this.pads() ) this.held[ p.index ] = this.buttons( p );   // buttons already held do not count
		this.showLobby();

	}

	close() {

		this.stopRace();
		this.mode = '';
		$( 'lobby' ).hidden = true;
		this.host.leave();

	}

	showLobby() {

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
		$( 'vstrack' ).textContent = `Track: ${ TRACKS[ this.trackId ].name }${ [ this.host.sunOver( this.trackId ).night && ', night', this.host.isWet( this.trackId ) && ', rain' ].filter( Boolean ).join( '' ) }`;
		$( 'vslevel' ).textContent = `Computer: ${ LEVELS[ this.level ].name } ${ this.level + 1 }/${ LEVELS.length }`;
		$( 'vsfight' ).textContent = `Fight: ${ this.fight ? 'on' : 'off' }`;
		$( 'vshint' ).textContent = n ? `Press ${ padButton( 0 ) } or Enter to go. ▲ ▼ changes the track.${ n < SEATS ? ' The computer drives the free seats.' : '' }` : `To join, press ${ padButton( 9 ) } on the gamepad or Enter on the keyboard.`;
		// Go and track selection only obey gamepads that have joined
		const joined = this.humans().some( ( s ) => s.who !== 'keys' );
		$( 'vsgo' ).dataset.key = joined ? 0 : '';
		$( 'vstrack' ).dataset.key = joined ? 12 : '';
		$( 'vslevel' ).dataset.key = joined ? 3 : '';
		$( 'vsfight' ).dataset.key = joined ? 2 : '';
		showKeys();

	}

	// Small picture of the vehicle: render once into a corner of the canvas and copy
	thumb( id ) {

		this.thumbs ??= {};
		if ( this.thumbs[ id ] ) return this.thumbs[ id ];
		const { renderer } = this.host, size = renderer.getSize( new THREE.Vector2() ), w = 150, h = 96;
		const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera( 26, w / h, 0.1, 50 ), sun = new THREE.DirectionalLight( '#fff4d8', 2.4 ), model = buildCar( id );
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
		return this.thumbs[ id ] = cv;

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
		if ( this.mode === 'lobby' ) { this.showLobby(); return; }
		this.race.racers[ this.seats.indexOf( s ) ].human = false;
		this.arrange();

	}

	// One-off action by a player
	act( who, what ) {

		const s = this.seat( who ), keys = who === 'keys';
		if ( this.host.pausing() ) this.host.nav( { start: 'back', select: 'back' }[ what ] || what );
		else if ( this.mode === 'lobby' ) {

			if ( what === 'select' ) this.close();
			else if ( what === 'level' && ( keys || s ) ) this.nextLevel();
			else if ( what === 'fight' && ( keys || s ) ) this.toggleFight();
			else if ( what === 'aid' ) { if ( s ) this.turnAid( who, 'share' ); }
			else if ( what === 'pedals' ) { if ( s ) this.turnAid( who, 'gas', 'brake' ); }
			else if ( ! s ) {

				if ( what === 'start' || ( keys && what === 'ok' ) ) this.join( who );
				else if ( what === 'back' && ( keys || ! this.humans().length ) ) this.close();

			} else if ( what === 'left' || what === 'right' ) { s.vehicle = turn( this.host.cars(), s.vehicle, what === 'left' ? - 1 : 1 ); this.showLobby(); }
			else if ( what === 'up' || what === 'down' ) { this.trackId = turn( tracks, this.trackId, what === 'up' ? - 1 : 1 ); this.showLobby(); }
			else if ( what === 'ok' ) this.start();
			else if ( what === 'back' ) this.drop( who );

		} else if ( this.mode === 'race' ) {

			if ( what === 'select' ) this.host.pause();
			else if ( ! s ) { if ( what === 'start' && ! this.over ) this.join( who ); }
			else if ( this.over ) { if ( what === 'ok' || what === 'start' ) this.start(); else if ( what === 'back' ) this.lobby(); }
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
		return { left: b( 14 ) || ax < - 0.6, right: b( 15 ) || ax > 0.6, up: b( 12 ) || ay < - 0.6, down: b( 13 ) || ay > 0.6, ok: b( 0 ), back: b( 1 ), start: b( 9 ), select: b( 8 ), level: b( 3 ), power: b( 3 ), reset: b( 4 ), aid: b( 4 ), shot: b( 5 ), pedals: b( 5 ), fight: b( 2 ) };

	}

	pollPads() {

		const pads = this.pads();
		if ( usePad( pads[ 0 ]?.id || '' ) && this.mode === 'lobby' ) this.showLobby();
		for ( const s of this.humans() ) if ( s.who !== 'keys' && ! pads.some( ( p ) => p.index === s.who ) ) this.drop( s.who );   // unplugged: the computer takes over
		for ( const p of pads ) {

			const now = this.buttons( p ), old = this.held[ p.index ] || {};
			this.held[ p.index ] = now;
			for ( const k in now ) if ( now[ k ] && ! old[ k ] ) this.act( p.index, k );

		}

		return pads;

	}

	// ---------- Race ----------
	start() {

		if ( this.mode === 'loading' ) return;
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
		this.race = new Race( this.track, this.seats.map( ( s ) => ( { vehicle: s.vehicle, human: s.who !== null } ) ), ( kind, r, d ) => this.event( kind, r, d ), this.level, this.fight );
		this.lootView = new LootView( this.scene, this.race.loot ); this.armsView = new ArmsView( this.scene, this.race.arms, this.fx ); this.gateView = new GateView( this.scene, this.race.track );
		for ( const r of this.race.racers ) {

			if ( r.human ) this.assist( r, this.seats[ r.i ].who );
			r.model = buildCar( r.vehicle ); r.car.wet = host.isWet( this.trackId );
			r.chase = new Chase( new THREE.PerspectiveCamera( 60, 1, 0.1, 900 ) );
			r.rumble = new Rumble();
			r.snap = true; r.big = r.small = null;
			// Colourful arrow above the roof, visible to everyone else
			r.tag = new THREE.Mesh( new THREE.ConeGeometry( 0.32, 0.6, 4 ).rotateX( Math.PI ), new THREE.MeshBasicMaterial( { color: COLORS[ r.i ] } ) );
			this.scene.add( r.model.root, r.tag );

		}

		const light = host.sunOver( this.trackId );
		daylight( this.scene, this.world, light );
		this.night = light.night ? new Night( this.scene, this.world, this.race.racers, null, light.dark ) : null;
		this.fx.marks.material.color.multiplyScalar( 1 - 0.88 * light.dark );   // like in main.js
		this.rain = host.isWet( this.trackId ) ? new Rain( this.scene, this.world, this.track, this.fx, light.dark, SEATS ) : null;
		const map = $( 'vsmap' );
		this.fit = host.fitted( this.track, map.width, map.height, 12 );
		this.arrange();

	}

	stopRace() {

		if ( ! this.race ) return;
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
		const shown = n > 2 ? racers : n ? people : racers.slice( 0, 1 ), boxes = LAYOUTS[ shown.length ];
		this.host.setRows( shown.length === 4 ? 440 : undefined );
		$( 'panes' ).innerHTML = '';
		$( 'panes' ).className = `split${ shown.length }`;
		$( 'vsmap' ).className = `split${ shown.length }`;
		this.views = shown.map( ( r, k ) => {

			const [ x, y, w, h ] = boxes[ k ], el = document.createElement( 'div' );
			el.className = `pane p${ k }`;
			el.style.cssText = `left:${ x * 100 }%;top:${ y * 100 }%;width:${ w * 100 }%;height:${ h * 100 }%;--c:${ COLORS[ r.i ] }`;
			el.innerHTML = '<div class="pos"></div><div class="name"></div><div class="info"></div><div class="big"></div><div class="small"></div><div class="tank"><i></i></div><div class="kmh"></div><div class="stack"></div><figure class="photo"></figure>';
			el.querySelector( '.name' ).textContent = `${ r.human ? 'Player ' + ( r.i + 1 ) : 'Computer' }, ${ VEHICLES[ r.vehicle ].name }`;
			el.querySelector( '.tank' ).hidden = ! r.car.tuning.nitroTime;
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
		const others = people.length ? this.race.racers.filter( ( r ) => ! r.human ) : [];
		others.forEach( ( r, k ) => {

			const s = this.rivals[ k ] ??= new Sound( main.ctx, VEHICLES[ r.vehicle ].sound, this.crowd ??= crowd( main.ctx ) );
			s.volume = SOUND.volume * SOUND.rival;
			s.voice( VEHICLES[ r.vehicle ].sound );
			r.rival = s;

		} );
		this.rivals.forEach( ( s, k ) => s.setMuted( this.host.muted() || k >= others.length ) );
		this.quiet = this.host.muted();

	}

	// With several humans the one it is loudest for hears it from their side
	listen( dt ) {

		const ears = this.race.racers.filter( ( r ) => r.human ).map( ( { car, chase } ) => ( { x: car.x, z: car.z, vx: car.vx, vz: car.vz, yaw: chase.yaw } ) );
		for ( const r of this.race.racers ) if ( r.rival && ears.length ) {

			r.rival.place( ears.map( ( e ) => hear( e, r.car ) ).reduce( ( a, b ) => b.gain > a.gain ? b : a ) );
			r.rival.update( dt, r.car, r.pedals || { x: 0, z: 0 } );

		}

	}

	say( r, text, time = 1.6 ) { r.big = { text, time }; }
	jump( r ) { r.snap = r.chase.snap = true; r.springs.reset(); }

	event( kind, r, d ) {

		const all = ( text, time ) => { for ( const q of this.race.racers ) this.say( q, text, time ); };
		if ( kind === 'count' ) { all( String( d ), 0.95 ); this.race.racers.forEach( ( q ) => q.sound?.tick( d ) ); }
		else if ( kind === 'go' ) { all( 'Go!', 1 ); this.race.racers.forEach( ( q ) => q.sound?.chime( 3 ) ); }
		else if ( kind === 'lap' ) this.say( r, r.lap === this.race.laps ? 'Final lap!' : `Lap ${ r.lap }` );
		else if ( kind === 'finish' ) { this.say( r, r.place === 1 ? 'You won!' : `${ [ '1st', '2nd', '3rd', '4th' ][ r.place - 1 ] } place`, 4 ); r.sound?.fanfare( 5 - r.place ); }
		else if ( kind === 'bump' ) ( r.sound || r.rival )?.crash( Math.min( 0.7, d / 14 ), false );
		else if ( kind === 'style' ) this.styled( r, d );
		else if ( kind === 'arms' ) this.armed( r, d );
		else if ( kind === 'fight' && ( d.kind === 'oil' || d.kind === 'missile' ) ) {

			this.say( r, 'Gotcha!', 1.2 );
			this.say( d.victim, `${ d.kind === 'oil' ? 'Oiled' : 'Blown up' } by ${ this.who( r ) }!` );

		} else if ( kind === 'fight' && d.kind !== 'ram' ) {

			this.say( r, d.kind === 'fall' ? d.victim.car.sunk ? 'Splash!' : 'Bye-bye!' : 'Out of my way!' );
			this.say( d.victim, `Shoved by ${ this.who( r ) }!` );

		}

	}

	who( r ) { return r.human ? 'Player ' + ( r.i + 1 ) : VEHICLES[ r.vehicle ].name; }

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

		$( 'result' ).hidden = false;
		const bully = this.race.bully();
		$( 'ranks' ).replaceChildren( ...this.race.order().map( ( r, k ) => {

			const li = document.createElement( 'li' );
			li.style.setProperty( '--c', COLORS[ r.i ] );
			li.textContent = `${ k + 1 }. ${ r.human ? 'Player ' + ( r.i + 1 ) : 'Computer' }, ${ VEHICLES[ r.vehicle ].name }: ${ r.done ? this.host.fmt( r.time ) : 'still driving' }, ${ Math.round( r.style.points ).toLocaleString( 'en-GB' ) } points`;
			if ( r === bully ) li.append( Object.assign( document.createElement( 'em' ), { textContent: `Bully of the Race: ${ r.fight.toLocaleString( 'en-GB' ) } fight points` } ) );
			return li;

		} ) );
		this.listed = this.race.finished;

	}

	frame( dt ) {

		const pads = this.pollPads();
		if ( this.mode === 'lobby' ) { this.host.backdrop( dt ); return; }
		if ( this.mode !== 'race' || this.host.pausing() ) return;
		const { race, fx } = this;

		for ( const s of this.humans() ) {

			const pad = pads.find( ( p ) => p.index === s.who ), c = s.who === 'keys' ? this.host.input.keys() : padControls( pad );
			race.racers[ this.seats.indexOf( s ) ].input = { x: c.x || 0, z: c.z || 0, nitro: c.nitro };
			race.racers[ this.seats.indexOf( s ) ].peek = c.peek ?? null;

		}

		this.acc += dt;
		while ( this.acc >= STEP ) {

			this.acc -= STEP;
			race.step();
			if ( race.wait ) continue;
			for ( const r of race.racers ) {

				if ( r.car.event === 'respawn' ) this.jump( r );
				if ( r.car.event === 'astray' ) this.say( r, 'Find a ramp!' );
				if ( r.car.cut ) this.say( r, 'No shortcuts!' );
				trails( r.car, r.model, fx, r.springs.trailer );
				if ( r.human ) r.rumble.feel( r.car, r.model );
				if ( r.human && r.aid && ! r.done ) r.rumble.aids( r.aid, STEP );
				if ( r.car.splash ) ( r.sound || r.rival )?.splash( Math.min( 1, r.car.splash / 20 ) );
				if ( r.car.landed ) r.sound?.thump( Math.min( 1, r.car.landed ) );

			}

		}

		for ( const s of this.humans() ) if ( s.who !== 'keys' ) race.racers[ this.seats.indexOf( s ) ].rumble.send( pads.find( ( p ) => p.index === s.who ) );

		// Over once all humans have finished; wait briefly so that nobody skips on by accident
		const people = race.racers.filter( ( r ) => r.human );
		if ( ! this.over && ( people.length ? people : race.racers ).every( ( r ) => r.done ) ) {

			this.ending += dt;
			if ( this.ending > 2 ) { this.over = 1; this.result(); }

		}

		if ( this.over && this.listed !== race.finished ) this.result();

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
		fx.update( dt ); for ( const r of race.racers ) this.soot.feed( r.model, dt, ! r.car.sunk ); this.soot.update( dt );
		this.lootView.update( dt ); this.armsView.update( dt ); this.gateView.update( dt, race.racers.map( ( r ) => r.car ) );
		world.update( dt, race.racers );
		const all = race.racers.map( ( r ) => r.car );
		this.night?.update( all, dt ); this.rain?.tick( all, dt );
		race.racers.find( ( r ) => r.sound )?.sound.rain( this.rain ? 1 : 0 );   // heard once is enough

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
			r.tag.visible = false;
			r.model.root.visible = r.peek === null || r.peek === undefined;
			renderer.render( scene, r.chase.camera );
			r.tag.visible = r.model.root.visible = true;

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
			fill.style.width = `${ r.car.nitro * 100 }%`;

		}

		renderer.setScissorTest( false );
		renderer.setViewport( 0, 0, size.x, size.y );

		const map = $( 'vsmap' ), g = map.getContext( '2d' );
		g.clearRect( 0, 0, map.width, map.height );
		this.host.drawTrack( g, this.track, this.fit, 4 );
		for ( const r of [ ...order ].reverse() ) { const x = this.fit.x( r.car.x ), y = this.fit.y( r.car.z ); g.fillStyle = C.night; g.fillRect( x - 5, y - 5, 10, 10 ); g.fillStyle = COLORS[ r.i ]; g.fillRect( x - 3, y - 3, 6, 6 ); }

	}

}
