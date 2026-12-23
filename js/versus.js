// Mehrspieler: Beitreten, geteiltes Bild und Anzeige. Die Rennlogik steht in race.js.
// Ein Mitspieler ist 'keys' (Tastatur) oder die Nummer seines Gamepads; null = Computer.
import * as THREE from 'three';
import { STEP } from './car.js';
import { TRACKS } from './track.js';
import { VEHICLES, buildCar, disposeCar } from './cars.js';
import { buildWorld, Effects, C } from './world.js';
import { Race, LAPS } from './race.js';
import { Chase, pose, trails } from './view.js';
import { padControls } from './input.js';
import { Sound, SOUND } from './sound.js';

const $ = ( id ) => document.getElementById( id );
const COLORS = [ C.pink, C.blue, C.lime, C.orange ], SEATS = 4;
const cars = Object.keys( VEHICLES ), tracks = Object.keys( TRACKS );
const turn = ( list, now, by ) => list[ ( list.indexOf( now ) + by + list.length ) % list.length ];
const label = ( who ) => who === null ? 'Computer' : who === 'keys' ? 'Tastatur' : `Gamepad ${ who + 1 }`;

// Ausschnitte als [ links, oben, Breite, Höhe ] in Anteilen des Bildes
const LAYOUTS = {
	1: [ [ 0, 0, 1, 1 ] ],
	2: [ [ 0, 0, 0.5, 1 ], [ 0.5, 0, 0.5, 1 ] ],
	4: [ [ 0, 0, 0.5, 0.5 ], [ 0.5, 0, 0.5, 0.5 ], [ 0, 0.5, 0.5, 0.5 ], [ 0.5, 0.5, 0.5, 0.5 ] ],
};

export class Versus {

	// host: was main.js bereitstellt (renderer, input, built, fmt, drawTrack, fitted, setRows, dispose, backdrop, sound, muted, leave)
	constructor( host ) {

		Object.assign( this, { host, mode: '', held: {}, seats: [], sounds: [], race: null } );
		$( 'seats' ).innerHTML = COLORS.map( ( c ) => `<div class="seat" style="--c:${ c }"><canvas width="150" height="96"></canvas><strong></strong><span class="who"></span><span class="how"></span></div>` ).join( '' );
		$( 'vsback' ).addEventListener( 'click', () => this.close() );
		$( 'vstrack' ).addEventListener( 'click', () => { this.trackId = turn( tracks, this.trackId, 1 ); this.showLobby(); $( 'vstrack' ).blur(); } );
		$( 'vsgo' ).addEventListener( 'click', () => { if ( ! this.humans().length ) this.join( 'keys' ); this.start(); $( 'vsgo' ).blur(); } );

	}

	humans() { return this.seats.filter( ( s ) => s.who !== null ); }
	seat( who ) { return this.seats.find( ( s ) => s.who === who ); }

	// ---------- Beitreten ----------
	open( vehicle, trackId ) {

		const rest = cars.filter( ( id ) => id !== vehicle ).sort( () => Math.random() - 0.5 );
		this.seats = [ vehicle, ...rest ].slice( 0, SEATS ).map( ( id ) => ( { vehicle: id, who: null } ) );
		this.trackId = trackId;
		this.lobby();

	}

	lobby() {

		this.stopRace();
		this.mode = 'lobby';
		this.host.input.menu = true;
		document.body.classList.add( 'inmenu' );
		$( 'lobby' ).hidden = false;
		for ( const p of this.pads() ) this.held[ p.index ] = this.buttons( p );   // schon gedrückte Knöpfe zählen nicht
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
			q( '.who' ).textContent = s.who === null ? 'Computer' : `Spieler ${ i + 1 }: ${ label( s.who ) }`;
			q( '.how' ).textContent = s.who === null ? 'Start drücken und mitmachen' : `◄ ► Fahrzeug, ${ s.who === 'keys' ? 'Esc' : 'B' } aussteigen`;

		} );
		const n = this.humans().length;
		$( 'vstrack' ).textContent = `Strecke: ${ TRACKS[ this.trackId ].name }`;
		$( 'vshint' ).textContent = n ? `Los geht es mit A oder Enter. ▲ ▼ wechselt die Strecke.${ n < SEATS ? ' Freie Plätze fährt der Computer.' : '' }` : 'Mitmachen: Start am Gamepad drücken, an der Tastatur Enter.';

	}

	// Kleines Bild des Fahrzeugs: einmal in eine Ecke der Zeichenfläche rendern und kopieren
	thumb( id ) {

		this.thumbs ??= {};
		if ( this.thumbs[ id ] ) return this.thumbs[ id ];
		const { renderer } = this.host, size = renderer.getSize( new THREE.Vector2() ), w = 150, h = 96;
		const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera( 26, w / h, 0.1, 50 ), sun = new THREE.DirectionalLight( '#fff4d8', 2.4 ), model = buildCar( id );
		scene.background = new THREE.Color( C.fog );
		sun.position.set( - 3, 6, 5 );
		scene.add( sun, new THREE.HemisphereLight( '#ffffff', '#ffb0e0', 2 ), model.root );
		model.root.rotation.y = 0.75;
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

		// Mitten im Rennen: den Platz eines Computerfahrers übernehmen
		const r = this.race.racers[ this.seats.indexOf( s ) ];
		r.human = true; r.input = { x: 0, z: 0, nitro: false };
		this.say( r, 'Du bist dran!' );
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

	// Einmalige Aktion eines Spielers
	act( who, what ) {

		const s = this.seat( who ), keys = who === 'keys';
		if ( this.mode === 'lobby' ) {

			if ( what === 'select' ) this.close();
			else if ( ! s ) {

				if ( what === 'start' || ( keys && what === 'ok' ) ) this.join( who );
				else if ( what === 'back' && ( keys || ! this.humans().length ) ) this.close();

			} else if ( what === 'left' || what === 'right' ) { s.vehicle = turn( cars, s.vehicle, what === 'left' ? - 1 : 1 ); this.showLobby(); }
			else if ( what === 'up' || what === 'down' ) { this.trackId = turn( tracks, this.trackId, what === 'up' ? - 1 : 1 ); this.showLobby(); }
			else if ( what === 'ok' ) this.start();
			else if ( what === 'back' ) this.drop( who );

		} else if ( this.mode === 'race' ) {

			if ( what === 'select' ) this.lobby();
			else if ( ! s ) { if ( what === 'start' && ! this.over ) this.join( who ); }
			else if ( this.over ) { if ( what === 'ok' || what === 'start' ) this.start(); else if ( what === 'back' ) this.lobby(); }
			else if ( what === 'reset' ) { const r = this.race.racers[ this.seats.indexOf( s ) ]; if ( ! this.race.wait && ! r.done ) { r.style.lose(); r.car.placeAt( r.car.safeS ); this.jump( r ); } }

		}

	}

	// ---------- Gamepads ----------
	pads() { try { return [ ...navigator.getGamepads() ].filter( ( p ) => p && p.connected ); } catch { return []; } }

	buttons( p ) {

		const b = ( i ) => ( p.buttons[ i ]?.value || 0 ) > 0.5, [ ax = 0, ay = 0 ] = p.axes;
		return { left: b( 14 ) || ax < - 0.6, right: b( 15 ) || ax > 0.6, up: b( 12 ) || ay < - 0.6, down: b( 13 ) || ay > 0.6, ok: b( 0 ), back: b( 1 ), start: b( 9 ), select: b( 8 ), reset: b( 3 ) };

	}

	pollPads() {

		const pads = this.pads();
		for ( const s of this.humans() ) if ( s.who !== 'keys' && ! pads.some( ( p ) => p.index === s.who ) ) this.drop( s.who );   // abgezogen: Computer übernimmt
		for ( const p of pads ) {

			const now = this.buttons( p ), old = this.held[ p.index ] || {};
			this.held[ p.index ] = now;
			for ( const k in now ) if ( now[ k ] && ! old[ k ] ) this.act( p.index, k );

		}

		return pads;

	}

	// ---------- Rennen ----------
	start() {

		this.stopRace();
		const { host } = this;
		this.mode = 'race'; this.over = this.ending = this.acc = 0; this.flash = 0;
		host.input.menu = false;
		$( 'lobby' ).hidden = true;
		document.body.classList.remove( 'inmenu' );
		document.body.classList.add( 'versus' );
		this.track = host.built[ this.trackId ];
		this.scene = new THREE.Scene();
		this.world = buildWorld( this.scene, this.track );
		this.fx = new Effects( this.scene, this.track, 3 );
		this.race = new Race( this.track, this.seats.map( ( s ) => ( { vehicle: s.vehicle, human: s.who !== null } ) ), ( kind, r, d ) => this.event( kind, r, d ) );
		for ( const r of this.race.racers ) {

			r.model = buildCar( r.vehicle );
			r.chase = new Chase( new THREE.PerspectiveCamera( 60, 1, 0.1, 900 ) );
			r.snap = true; r.big = r.small = null;
			// Bunter Pfeil über dem Dach, für alle anderen sichtbar
			r.tag = new THREE.Mesh( new THREE.ConeGeometry( 0.32, 0.6, 4 ).rotateX( Math.PI ), new THREE.MeshBasicMaterial( { color: COLORS[ r.i ] } ) );
			this.scene.add( r.model.root, r.tag );

		}

		const map = $( 'vsmap' );
		this.fit = host.fitted( this.track, map.width, map.height, 12 );
		this.arrange();

	}

	stopRace() {

		if ( ! this.race ) return;
		this.race = null;
		this.host.dispose( this.scene );
		this.scene = null;
		this.sounds.forEach( ( s ) => s.setMuted( true ) );
		this.host.sound()?.setMuted( this.host.muted() );
		this.host.setRows();
		$( 'panes' ).innerHTML = ''; $( 'result' ).hidden = true;
		document.body.classList.remove( 'versus' );

	}

	// Bild aufteilen: ein Mensch sieht alles, zwei nebeneinander, ab drei im Karo.
	// Bei dreien zeigt das vierte Feld den Computerfahrer.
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
			el.innerHTML = '<div class="pos"></div><div class="name"></div><div class="info"></div><div class="big"></div><div class="small"></div><div class="tank"><i></i></div><div class="kmh"></div>';
			el.querySelector( '.name' ).textContent = `${ r.human ? 'Spieler ' + ( r.i + 1 ) : 'Computer' }, ${ VEHICLES[ r.vehicle ].name }`;
			$( 'panes' ).append( el );
			r.chase.snap = true;
			return { r, box: boxes[ k ], el: Object.fromEntries( [ ...el.children ].map( ( c ) => [ c.className, c ] ) ), fill: el.querySelector( 'i' ) };

		} );
		this.tune();

	}

	// Je Mensch ein eigener Motorklang, zusammen nicht lauter als einer
	tune() {

		const main = this.host.sound(), people = this.race.racers.filter( ( r ) => r.human );
		for ( const r of this.race.racers ) r.sound = null;
		if ( ! main ) return;
		main.setMuted( true );
		people.forEach( ( r, k ) => {

			const s = this.sounds[ k ] ??= new Sound( main.ctx, VEHICLES[ r.vehicle ].sound );
			s.volume = SOUND.volume / Math.sqrt( people.length );
			s.voice( VEHICLES[ r.vehicle ].sound );
			r.sound = s;

		} );
		this.sounds.forEach( ( s, k ) => s.setMuted( this.host.muted() || k >= people.length ) );
		this.quiet = this.host.muted();

	}

	say( r, text, time = 1.6 ) { r.big = { text, time }; }
	jump( r ) { r.snap = r.chase.snap = true; r.springs.reset(); }

	event( kind, r, d ) {

		const all = ( text, time ) => { for ( const q of this.race.racers ) this.say( q, text, time ); };
		if ( kind === 'count' ) { all( String( d ), 0.95 ); this.race.racers.forEach( ( q ) => q.sound?.tick( d ) ); }
		else if ( kind === 'go' ) { all( 'Los!', 1 ); this.race.racers.forEach( ( q ) => q.sound?.chime( 3 ) ); }
		else if ( kind === 'lap' ) this.say( r, r.lap === LAPS ? 'Letzte Runde!' : `Runde ${ r.lap }` );
		else if ( kind === 'finish' ) { this.say( r, r.place === 1 ? 'Gewonnen!' : `${ r.place }. Platz`, 4 ); r.sound?.fanfare( 5 - r.place ); }
		else if ( kind === 'bump' ) r.sound?.crash( Math.min( 0.7, d / 14 ), false );
		else if ( kind === 'style' ) this.styled( r, d );

	}

	styled( r, { kind, d } ) {

		const n = ( v ) => Math.round( v ).toLocaleString( 'de-DE' ), note = ( text, bad ) => { r.small = { text, bad, time: 1.6 }; };
		if ( kind === 'award' ) { note( `${ d.name } +${ n( d.gain ) }` ); r.sound?.chime( d.combo ); }
		else if ( kind === 'donut' ) { note( `${ d.hot >= 0.5 ? 'Nitro-' : '' }Donut ×${ d.n } +${ n( d.gain ) }` ); r.sound?.fanfare( d.n ); }
		else if ( kind === 'cost' ) note( `${ d.name }${ d.cost ? ` –${ n( d.cost ) }` : '' }`, true );
		else if ( kind === 'crash' ) r.sound?.crash( d.power, d.block );
		else if ( kind === 'trap' && r.human ) { this.world.flash( d.i, true ); this.flash = 0.14; this.flashAt = d.i; r.sound?.shutter(); }

	}

	result() {

		$( 'result' ).hidden = false;
		$( 'ranks' ).replaceChildren( ...this.race.order().map( ( r, k ) => {

			const li = document.createElement( 'li' );
			li.style.setProperty( '--c', COLORS[ r.i ] );
			li.textContent = `${ k + 1 }. ${ r.human ? 'Spieler ' + ( r.i + 1 ) : 'Computer' }, ${ VEHICLES[ r.vehicle ].name }: ${ r.done ? this.host.fmt( r.time ) : 'noch unterwegs' }, ${ Math.round( r.style.points ).toLocaleString( 'de-DE' ) } Punkte`;
			return li;

		} ) );
		this.listed = this.race.finished;

	}

	frame( dt ) {

		const pads = this.pollPads();
		if ( this.mode === 'lobby' ) { this.host.backdrop( dt ); return; }
		if ( this.mode !== 'race' ) return;
		const { race, fx } = this;

		for ( const s of this.humans() ) {

			const pad = pads.find( ( p ) => p.index === s.who ), c = s.who === 'keys' ? this.host.input.keys() : padControls( pad );
			race.racers[ this.seats.indexOf( s ) ].input = { x: c.x || 0, z: c.z || 0, nitro: c.nitro };

		}

		this.acc += dt;
		while ( this.acc >= STEP ) {

			this.acc -= STEP;
			race.step();
			if ( race.wait ) continue;
			for ( const r of race.racers ) {

				if ( r.car.event === 'respawn' ) this.jump( r );
				trails( r.car, r.model, fx );
				if ( r.car.landed ) r.sound?.thump( Math.min( 1, r.car.landed ) );

			}

		}

		// Vorbei, wenn alle Menschen im Ziel sind; kurz warten, damit niemand aus Versehen weiterdrückt
		const people = race.racers.filter( ( r ) => r.human );
		if ( ! this.over && ( people.length ? people : race.racers ).every( ( r ) => r.done ) ) {

			this.ending += dt;
			if ( this.ending > 2 ) { this.over = 1; this.result(); }

		}

		if ( this.over && this.listed !== race.finished ) this.result();

		if ( this.quiet !== this.host.muted() || ( ! race.racers.some( ( r ) => r.sound ) && this.host.sound() && people.length ) ) this.tune();
		if ( this.flash > 0 && ( this.flash -= dt ) <= 0 ) this.world.flash( this.flashAt, false );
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

		fx.update( dt );
		renderer.setScissorTest( true );
		for ( const { r, box: [ bx, by, bw, bh ], el, fill } of this.views ) {

			// Die Zeichenfläche zählt von unten
			const x = Math.round( bx * size.x ), w = Math.round( ( bx + bw ) * size.x ) - x, top = Math.round( by * size.y ), h = Math.round( ( by + bh ) * size.y ) - top, cam = r.chase.camera;
			cam.aspect = innerWidth * bw / ( innerHeight * bh );
			r.chase.follow( r.car, r.at, r.style, r.model.flare, dt );
			world.follow( r.at.x, r.at.y, r.at.z );
			r.tag.visible = false;
			renderer.setViewport( x, size.y - top - h, w, h ); renderer.setScissor( x, size.y - top - h, w, h );
			renderer.render( scene, cam );
			r.tag.visible = true;

			el.pos.textContent = `${ order.indexOf( r ) + 1 }.`;
			el.info.textContent = `${ this.track.open ? `Noch ${ Math.max( 0, Math.round( race.goal - r.progress ) ).toLocaleString( 'de-DE' ) } m` : `Runde ${ r.lap }/${ LAPS }` }   ${ this.host.fmt( r.done ? r.time : race.time ) }${ r.style.combo > 1 ? `   Combo ×${ r.style.combo }` : '' }`;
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
