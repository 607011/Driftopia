// The replay on screen, for single player and multiplayer: runs the tape (tape.js) through the models, the smoke and the
// sounds of the race that has just ended, seen by the cameras of director.js. The race itself stays as it is, the cars
// are actors here. set says what there is to show, see the constructor.
import * as THREE from 'three';
import { STEP } from './car.js';
import { Actor } from './tape.js';
import { CAMERAS, CAMERA_NAMES, Director, duration, Operator, pace } from './director.js';
import { Film } from './film.js';
import { fileName } from './gallery.js';
import { Suspension } from './setup.js';
import { Sound, SOUND, hear } from './sound.js';
import { crowd, tap } from './surround.js';
import { pose, trails } from './view.js';
import { VEHICLES } from './cars.js';

export const RERUN = {
	fast: 4,           // fast forward
	lead: 45,          // steps before a cut that are gone through unseen: springs settle, marks are on the road
	hold: 1.4,         // s the last picture stays before it starts all over again
	idle: 7,           // s until the buttons go away
	say: [ 0.25, 2.2 ],   // s before and after a moment in which it is named
	voices: 6,         // of so many cars at most one hears the engine
	loud: 1.1, far: 22,   // loudness of the cars, m at which half of it is left
};

const $ = ( id ) => document.getElementById( id );
const voices = new WeakMap();   // per audio context, they are kept

export class Rerun {

	// host: { renderer, tube, sound(), muted(), toast( text, time ), gallery }
	// set: { scene, world, track, tape, cast: [ { model, vehicle, name } ] in the order of the tape, fx, soot, night, rain, lootView, armsView, gateView,
	// log: colours of the gates, hide: [ objects ], best: begin with the highlights, title: two lines, again(), leave() }
	constructor( host, set ) {

		Object.assign( this, { host, set, camera: new THREE.PerspectiveCamera( 50, 1, 0.1, 900 ), director: new Director( set.tape ), operator: new Operator( set.tape ), who: null, kind: 0, bare: false, idle: 0, film: null, fast: false, known: new Map(), flash: 0, text: '' } );
		this.actors = set.cast.map( ( c, i ) => Actor.of( set.tape, i ) );
		this.springs = set.cast.map( ( c ) => new Suspension( VEHICLES[ c.vehicle ].trailer ) );
		this.hidden = ( set.hide || [] ).map( ( o ) => [ o, o.visible ] );
		this.arms = set.armsView.arms;
		this.marks = set.fx.keep();
		this.best = !! set.best && this.director.highlights().length > 1;
		document.body.classList.add( 'rerun' );
		$( 'rerun' ).hidden = false;
		$( 'rerunwho' ).hidden = set.cast.length < 2;
		$( 'rerunvideo' ).hidden = ! Film.possible;
		this.stirred = () => this.stir();
		addEventListener( 'pointermove', this.stirred );
		this.sounds();
		this.choose();

	}

	close() {

		const { set } = this;
		this.cancel();
		for ( const [ o, v ] of this.hidden ) o.visible = v;
		set.armsView.arms = this.arms; set.lootView.gone = null;
		set.fx.restore( this.marks );
		if ( this.flash > 0 ) set.world.flash( this.flashAt, false );
		for ( const v of this.voices ) if ( v ) { v.rain( 0 ); v.setMuted( true ); }
		removeEventListener( 'pointermove', this.stirred );
		document.body.classList.remove( 'rerun', 'bare' );
		$( 'rerun' ).hidden = true;

	}

	// ---------- What to show ----------
	// All of it or the highlights, from the beginning
	choose() {

		const D = this.director;
		this.clips = this.best ? D.highlights() : D.whole();
		this.slow = D.slow( this.clips );
		this.long = duration( this.clips, this.slow );
		this.cut();
		this.first();

	}

	// Who with which camera. Goes on where it is
	cut() { const kind = CAMERAS[ this.kind ]; this.shots = this.director.script( this.clips, this.who, kind === 'director' ? null : kind ); this.show(); }

	first() { this.c = 0; this.shown = 0; this.hold = 0; this.seek(); }

	seek() {

		const { set, actors } = this, { from } = this.clips[ this.c ];
		this.t = from; this.snap = true;
		set.fx.clear();
		for ( const a of actors ) a.k = - 9;
		this.springs.forEach( ( s ) => s.reset() );
		this.k = Math.max( set.tape.first, from - RERUN.lead ) - 1;
		this.told = set.tape.notes.findIndex( ( q ) => q.k > from );
		if ( this.told < 0 ) this.told = set.tape.notes.length;
		while ( this.k < Math.min( from + 1, set.tape.n - 1 ) ) this.step( this.k + 1 );

	}

	step( k ) {

		const { set, actors } = this;
		this.k = k;
		actors.forEach( ( a, i ) => {

			const springs = this.springs[ i ];
			if ( Actor.load( a, k ) ) { springs.reset(); this.snap = true; }
			springs.step( a, STEP );
			trails( a, set.cast[ i ].model, set.fx, springs.trailer );

		} );

	}

	// ---------- Buttons ----------
	act( what ) {

		const turn = ( list, now, by ) => ( now + by + list.length ) % list.length;
		if ( what === 'again' ) { this.set.again(); return; }
		if ( what === 'leave' && this.film ) { this.cancel(); this.host.toast( 'No video then', 1.4 ); this.show(); return; }
		if ( what === 'leave' ) { this.set.leave(); return; }
		this.stir();
		if ( what === 'left' || what === 'right' ) { this.kind = turn( CAMERAS, this.kind, what === 'left' ? - 1 : 1 ); this.cut(); }
		else if ( what === 'up' || what === 'down' ) {

			if ( this.actors.length < 2 ) return;
			const all = [ null, ...this.actors.map( ( _, i ) => i ) ];
			this.who = all[ turn( all, all.indexOf( this.who ), what === 'up' ? - 1 : 1 ) ];
			this.cut();

		} else if ( what === 'hide' ) { this.bare = ! this.bare; document.body.classList.toggle( 'bare', this.bare ); }
		else if ( what === 'shot' ) this.wants = true;
		else if ( this.film ) return;   // the film goes on as it is
		else if ( what === 'reel' ) { this.best = ! this.best; this.choose(); }
		else if ( what === 'first' ) this.first();
		else if ( what === 'video' ) this.roll();

	}

	stir() { this.idle = 0; $( 'rerun' ).classList.remove( 'idle' ); }

	show() {

		const { cast } = this.set, put = ( id, text ) => { $( id ).querySelector( 'span' ).textContent = text; };
		$( 'rerunmark' ).textContent = this.film ? 'Recording video' : this.best ? 'Highlights' : 'Replay';
		$( 'rerun' ).classList.toggle( 'filming', !! this.film );
		put( 'reruncam', `Camera: ${ CAMERA_NAMES[ CAMERAS[ this.kind ] ] }` );
		put( 'rerunwho', `Watch: ${ this.who === null ? 'whoever is worth it' : cast[ this.who ].name }` );
		put( 'rerunreel', this.best ? 'All of it' : 'Highlights' );
		put( 'rerunvideo', 'Save as video' );
		put( 'rerunleave', this.film ? 'Cancel' : 'Leave' );
		for ( const id of [ 'rerunreel', 'rerunvideo', 'rerunfirst' ] ) $( id ).disabled = !! this.film;

	}

	// ---------- Video ----------
	roll() {

		const ctx = this.host.sound()?.ctx;
		if ( ! Film.possible ) return;
		try { this.film = new Film( innerWidth / innerHeight, ctx ? tap( ctx ) : null ); } catch ( e ) { console.warn( 'No video:', e ); this.host.toast( 'No video, this browser\ncannot record one', 2.4 ); return; }
		this.first(); this.show();

	}

	cancel() { this.film?.stop(); this.film = null; }

	async develop() {

		const { film } = this;
		this.film = null; this.show();
		try {

			const url = URL.createObjectURL( await film.stop() ), name = fileName( this.set.track.name, new Date(), film.end );
			Object.assign( document.createElement( 'a' ), { href: url, download: name } ).click();
			setTimeout( () => URL.revokeObjectURL( url ), 60000 );
			this.host.toast( 'Video saved', 2 );

		} catch ( e ) { console.warn( 'No video:', e ); this.host.toast( 'The video did not work out', 2.4 ); }

	}

	// ---------- Every frame ----------
	frame( dt ) {

		const { set } = this, { tape } = set, clip = this.clips[ this.c ];
		this.idle += dt;
		if ( this.idle > RERUN.idle ) $( 'rerun' ).classList.add( 'idle' );
		const rate = this.hold > 0 ? 0 : this.fast && ! this.film ? RERUN.fast : pace( this.slow, this.t );
		if ( this.hold > 0 ) { if ( ( this.hold -= dt ) <= 0 ) { if ( this.film ) this.develop(); this.first(); } }
		else {

			this.t += rate * dt / STEP; this.shown += dt * ( this.fast ? RERUN.fast : 1 );
			if ( this.t >= clip.to ) { if ( this.c < this.clips.length - 1 ) { this.c ++; this.seek(); } else { this.t = clip.to; this.hold = RERUN.hold; } }

		}

		while ( this.k < Math.min( Math.floor( this.t ) + 1, tape.n - 1 ) ) { this.step( this.k + 1 ); this.noises(); }
		for ( const { notes } = tape; this.told < notes.length && notes[ this.told ].k <= this.t; ) this.happen( notes[ this.told ++ ] );
		this.draw( dt, dt * rate, rate );

	}

	draw( dt, slow, rate ) {

		const { set, actors, camera } = this, { world, tape } = set, part = Math.min( 1, this.t - this.k + 1 );
		for ( const [ o ] of this.hidden ) o.visible = false;
		const at = actors.map( ( a, i ) => pose( a, set.cast[ i ].model, this.springs[ i ], slow, part, this.snap ) );
		this.snap = false;
		const shot = this.shots.find( ( s ) => this.t >= s.from && this.t < s.to ) || this.shots.findLast( ( s ) => this.t >= s.from ) || this.shots[ 0 ], me = at[ shot.who ];
		const other = shot.moment && shot.moment.other !== undefined && shot.moment.other !== shot.who ? at[ shot.moment.other ] : null;
		const cut = this.shot !== shot;
		this.shot = shot;
		const { eye, look, fov } = this.operator.film( shot, actors[ shot.who ], me, this.t, slow || dt, other );
		const was = camera.position.clone();
		camera.position.set( ...eye ); camera.lookAt( ...look );
		camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? Math.min( 90, fov * 1.4 ) : fov; camera.updateProjectionMatrix();

		set.fx.update( slow );
		for ( const [ i, c ] of set.cast.entries() ) set.soot.feed( c.model, slow, ! actors[ i ].sunk );
		set.soot.update( slow );
		set.lootView.gone = tape.looted( this.k ); set.lootView.update( slow );
		set.armsView.arms = tape.armed( this.k, this.known ); set.armsView.update( slow );
		const { gates } = set.track, { s } = actors[ shot.who ].where;
		set.gateView.update( slow, actors, set.log ? set.log.filter( ( _, i ) => gates[ i ].s <= s ) : [] );
		world.follow( me.x, me.y, me.z );
		world.update( slow, actors.map( ( car, i ) => ( { car, vehicle: set.cast[ i ].vehicle } ) ) );
		if ( this.flash > 0 && ( this.flash -= dt ) <= 0 ) world.flash( this.flashAt, false );
		set.night?.update( actors, slow );
		if ( set.rain ) { set.rain.tick( actors, slow ); set.rain.fall( camera ); }
		set.world.mist?.see( camera );

		const { renderer, gallery, toast } = this.host;
		if ( this.wants ) { this.wants = false; gallery.take( renderer, { track: set.track.name, car: VEHICLES[ set.cast[ shot.who ].vehicle ].name }, innerWidth * devicePixelRatio, innerHeight * devicePixelRatio, () => renderer.render( set.scene, camera ) ); toast( 'Click!', 0.6 ); }
		renderer.render( set.scene, camera );

		const m = shot.moment, d = m ? ( this.t - m.k ) * STEP : 9;
		this.text = m && d > - RERUN.say[ 0 ] && d < RERUN.say[ 1 ] ? `${ set.cast.length > 1 ? `${ set.cast[ m.kind === 'hit' ? m.other : m.who ].name }: ` : '' }${ m.name }` : '';
		if ( $( 'rerunsay' ).textContent !== this.text ) $( 'rerunsay' ).textContent = this.text;
		$( 'rerunbar' ).style.width = `${ Math.min( 1, this.shown / this.long ) * 100 }%`;
		this.listen( dt, cut ? null : was, rate );

	}

	// After the picture is on the canvas
	taken( dt ) { const { tube, renderer } = this.host; this.film?.take( tube.on ? tube.to : renderer.domElement, this.set.title, this.text, dt ); }

	// ---------- Sound ----------
	sounds() {

		const main = this.host.sound();
		this.voices = [];
		if ( ! main ) return;
		const { ctx } = main;
		if ( ! voices.has( ctx ) ) voices.set( ctx, { out: crowd( ctx ), list: [] } );
		const { out, list } = voices.get( ctx );
		const { cast } = this.set, n = Math.min( RERUN.voices, cast.length );
		this.voices = cast.map( ( { vehicle }, i ) => { if ( i >= n ) return null; const spec = VEHICLES[ vehicle ].sound, v = list[ i ] ??= new Sound( ctx, spec, out ); v.voice( spec ); return v; } );
		this.quiet = null;

	}

	listen( dt, was, rate ) {

		if ( ! this.voices.length ) { if ( this.host.sound() ) this.sounds(); return; }
		const quiet = this.host.muted() || rate === 0 && ! this.film, state = `${ quiet } ${ SOUND.volume }`;
		if ( state !== this.quiet ) { this.quiet = state; for ( const v of this.voices ) if ( v ) { v.volume = SOUND.volume * RERUN.loud; v.setMuted( quiet ); } }
		const p = this.camera.position, dir = this.camera.getWorldDirection( new THREE.Vector3() ), k = was && dt > 0 && was.distanceTo( p ) < 4 ? Math.min( 1, rate, 40 * dt / was.distanceTo( p ) ) / dt : 0;   // a jerk must not sound like a jet
		const ear = { x: p.x, z: p.z, vx: was ? ( p.x - was.x ) * k : 0, vz: was ? ( p.z - was.z ) * k : 0, yaw: Math.atan2( dir.x, dir.z ) };
		this.lend( dt, p );
		this.voices.forEach( ( v, i ) => {

			if ( ! v ) return;
			const a = this.actors[ i ], h = hear( ear, a ), d = Math.hypot( a.x - p.x, a.y - p.y, a.z - p.z );
			v.place( { ...h, gain: 1 / ( 1 + ( d / RERUN.far ) ** 1.6 ), pitch: h.pitch * ( 0.55 + 0.45 * Math.min( 1, rate ) ) } );   // slow motion sounds deeper
			v.update( dt, a, { x: 0, z: a.gas } );
			v.rain( this.set.rain && ! this.set.rain.snow && i === this.shot.who ? 1 : 0 );

		} );

	}

	// In a large field only the closest cars have a voice, and they all sound alike: it moves on to another one
	lend( dt, p ) {

		if ( this.actors.length <= RERUN.voices || ( this.lent = ( this.lent || 0 ) - dt ) > 0 ) return;
		this.lent = 0.4;
		const near = this.actors.map( ( a, i ) => [ Math.hypot( a.x - p.x, a.z - p.z ), i ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( q ) => q[ 1 ] );
		for ( const i of near.slice( 0, RERUN.voices - 1 ) ) if ( ! this.voices[ i ] ) { const j = near.findLast( ( q ) => this.voices[ q ] ); this.voices[ i ] = this.voices[ j ]; this.voices[ j ] = null; }

	}

	noises() { this.actors.forEach( ( a, i ) => { const v = this.voices[ i ]; if ( a.landed ) v?.thump( Math.min( 1, a.landed ) ); if ( a.splash ) v?.splash( Math.min( 1, a.splash / 20 ) ); } ); }

	// What was noted while driving
	happen( q ) {

		const { set } = this, v = this.voices[ q.who ];
		if ( q.kind === 'bump' ) v?.crash( Math.min( 0.7, q.power / 14 ), false );
		else if ( q.kind === 'crash' ) v?.crash( q.power, q.block );
		else if ( q.kind === 'oil' || q.kind === 'slip' ) v?.splat();
		else if ( q.kind === 'launch' ) v?.launch();
		else if ( q.kind === 'boom' ) { set.armsView.boom( q.aim, q.sky ); if ( q.sky ) v?.blast( 'fireworks', 1 ); else v?.boom( 1 ); }
		else if ( q.kind === 'trap' ) { if ( this.flash > 0 ) set.world.flash( this.flashAt, false ); set.world.flash( q.i, true ); this.flashAt = q.i; this.flash = 0.14; set.night?.flash(); v?.shutter(); }

	}

}
