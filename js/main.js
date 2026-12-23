import * as THREE from 'three';
import { TRACKS, buildTrack } from './track.js';
import { Car, STEP } from './car.js';
import { TUNING, PRESETS, SLIDERS, setupValues, Suspension } from './setup.js';
import { buildWorld, Effects, C } from './world.js';
import { VEHICLES, buildCar, buildGhost, disposeCar } from './cars.js';
import { Style, STYLE } from './style.js';
import { buildGarage } from './garage.js';
import { Input } from './input.js';
import { Sound, SOUND } from './sound.js';

const PIXEL_ROWS = 270;   // Bildhöhe in groben Pixeln; kleiner = gröber
const $ = ( id ) => document.getElementById( id );

const renderer = new THREE.WebGLRenderer( { antialias: false, canvas: $( 'view' ) } );
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
const camera = new THREE.PerspectiveCamera( 60, 1, 0.1, 900 );
const springs = new Suspension();
const garage = buildGarage();
let vehicleId, model, ghostCar;
let trackId, track, car, scene, world, fx;

function resize() {

	const w = innerWidth, h = innerHeight, k = Math.max( 1, Math.min( w, h ) / PIXEL_ROWS );
	renderer.setPixelRatio( 1 );
	renderer.setSize( Math.round( w / k ), Math.round( h / k ), false );
	camera.aspect = w / h;
	camera.updateProjectionMatrix();

}

addEventListener( 'resize', resize );
resize();

// ---------- Zeitnahme ----------
// Rundkurs: Runden zählen. Bergrennen: eine Fahrt mit Zwischenzeiten.
const store = {
	get( k ) { try { return localStorage.getItem( 'zuckerpiste.' + k ); } catch { return null; } },
	set( k, v ) { try { localStorage.setItem( 'zuckerpiste.' + k, v ); } catch { /* ohne Speicher spielbar */ } },
};
const lap = {};
let best = Infinity, bestSplits = [];
const fmt = ( t ) => t === null || ! isFinite( t ) ? '–:––,––' : `${ Math.floor( t / 60 ) }:${ ( t % 60 ).toFixed( 2 ).padStart( 5, '0' ).replace( '.', ',' ) }`;
const diff = ( d ) => `${ d < 0 ? '–' : '+' }${ Math.abs( d ).toFixed( 2 ).replace( '.', ',' ) }`;

let toastTimer = 0;
function toast( text, time = 1.6 ) { $( 'toast' ).textContent = text; $( 'toast' ).classList.add( 'on' ); toastTimer = time; }

function resetTimer() { Object.assign( lap, { progress: - 6, n: 0, t: 0, last: null, splits: [], done: false, mixed: false } ); tape = []; style.reset(); hidePhoto(); feedTimer = 0.01; }

function restart() {

	car.placeAt( track.startS - 6 );
	car.nitro = 1;
	springs.reset();
	resetTimer();
	toastTimer = 0.01;
	snapCamera = true;

}

function finish() {

	lap.last = lap.t;
	if ( lap.mixed ) {

		toast( `${ fmt( lap.t ) }\nOhne Wertung: Setup geändert` + ( track.open ? '\nNochmal: Enter oder Start' : '' ), track.open ? 1e9 : 2.5 );
		return;

	}

	saveGhost();
	const points = savePoints();
	const record = lap.t < best, medal = setup === 'original' && medalFor( lap.t );
	if ( record ) {

		best = lap.t;
		store.set( recordKey( 'best' ), best );
		if ( track.open ) { bestSplits = lap.splits.slice(); store.set( recordKey( 'splits' ), JSON.stringify( bestSplits ) ); }

	}

	const head = track.open ? `Gipfel! ${ fmt( lap.t ) }` : record ? '' : fmt( lap.t );
	toast( [ head, medal && ( record || track.open ) && `${ medal }medaille!`, record && 'Neue Bestzeit!', points, track.open && 'Nochmal: Enter oder Start' ].filter( Boolean ).join( '\n' ), track.open ? 1e9 : 1.6 );

}

function timing( from, to ) {

	if ( lap.done ) return;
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

		if ( to >= track.finishS ) { lap.done = true; finish(); }
		return;

	}

	if ( lap.progress < lap.n * track.length ) return;
	if ( lap.n ) finish(); else toast( 'Los!' );
	lap.n ++; lap.t = 0; lap.mixed = false; tape = [];
	style.newLap();

}

// ---------- Geist ----------
// Aufzeichnung: alle 4 Schritte Position und Winkel als ganze Zahlen (cm bzw. 1/100 rad)
const EVERY = 4, F = 4;
let ghost = null, tape = [], ghostOn = store.get( 'ghost' ) !== '0', ghostAt = null;

function record() {

	if ( ! lap.n || lap.done ) return;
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
	if ( ! show ) return;
	const far = Math.hypot( d[ i + 4 ] - d[ i ], d[ i + 6 ] - d[ i + 2 ] ) > 400, k = far ? 0 : u % 1;   // beim Zurücksetzen nicht gleiten
	const [ x, y, z, yaw ] = [ 0, 1, 2, 3 ].map( ( j ) => ( d[ i + j ] + ( d[ i + j + F ] - d[ i + j ] ) * k ) / 100 );
	const run = Math.hypot( d[ i + 4 ] - d[ i ], d[ i + 6 ] - d[ i + 2 ] ) || 1, rise = far ? 0 : ( d[ i + 5 ] - d[ i + 1 ] ) / Math.max( 20, run );
	ghostCar.root.position.set( x, y - 0.5, z );
	ghostCar.root.rotation.set( - Math.atan( rise ), yaw, 0, 'YXZ' );
	for ( const wh of ghostCar.wheels ) wh.w.rotation.x += run / EVERY * 0.2 * dt * 60 / 6;
	// Dicht am eigenen Auto blasser, damit er nicht die Sicht nimmt
	ghostCar.material.opacity = Math.min( 0.85, 0.12 + Math.hypot( x - car.x, z - car.z ) * 0.06 );
	ghostAt = [ x, z ];

}

function toggleGhost() { ghostOn = ! ghostOn; store.set( 'ghost', ghostOn ? '1' : '0' ); toast( ghostOn ? 'Geist an' : 'Geist aus' ); }

// ---------- Werkstatt ----------
// Jede Voreinstellung hat eigene Bestzeiten und einen eigenen Geist, 'eigen' ebenso.
let setup = 'original';
// Schlüssel für Bestzeit, Zwischenzeiten und Geist: Strecke, Fahrzeug, Setup
const recordKey = ( kind, id = trackId, tune = setup ) => `${ kind }.${ id }.${ TRACKS[ id ].rev || 1 }${ vehicleId === 'buggy' ? '' : '.' + vehicleId }${ tune === 'original' ? '' : '.' + tune }`;
const setupKey = () => vehicleId === 'buggy' ? 'setup' : 'setup.' + vehicleId;

const MEDALS = [ 'Gold', 'Silber', 'Bronze' ];
const medalTimes = ( id ) => TRACKS[ id ].medals.map( ( m ) => Math.round( m * VEHICLES[ vehicleId ].par * 2 ) / 2 );
const medalFor = ( time, id = trackId ) => MEDALS[ medalTimes( id ).findIndex( ( m ) => time <= m ) ];

function loadRecords() {

	best = parseFloat( store.get( recordKey( 'best' ) ) ) || Infinity;
	bestSplits = []; ghost = null; trapBest = [];
	bestPoints = parseInt( store.get( recordKey( 'points' ) ) ) || 0;
	try { trapBest = JSON.parse( store.get( recordKey( 'traps' ) ) ) || []; } catch { /* egal */ }
	try { bestSplits = JSON.parse( store.get( recordKey( 'splits' ) ) ) || []; } catch { /* egal */ }
	try { ghost = JSON.parse( store.get( recordKey( 'ghost' ) ) ); } catch { /* egal */ }

}

function showSetup() {

	for ( const b of document.querySelectorAll( '[data-setup]' ) ) b.setAttribute( 'aria-pressed', String( b.dataset.setup === setup ) );
	for ( const [ key, , , , , unit ] of SLIDERS ) {

		$( 'set-' + key ).value = TUNING[ key ];
		$( 'val-' + key ).textContent = String( Math.round( TUNING[ key ] * 100 ) / 100 ).replace( '.', ',' ) + unit;

	}

	$( 'setname' ).textContent = `${ VEHICLES[ vehicleId ].name }, ${ setup === 'eigen' ? 'eigenes Setup' : 'Setup ' + PRESETS[ setup ].name }`;

}

function useSetup( id, values ) {

	// Laufende Fahrt zählt nicht mehr, sonst wäre die Bestzeit gemischt
	if ( track && lap.n && ! lap.done ) lap.mixed = true;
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
	s.addEventListener( 'pointerup', () => s.blur() );   // Pfeiltasten gehören wieder dem Auto

}

function toggleShop() { $( 'shop' ).hidden = ! $( 'shop' ).hidden; $( 'help' ).hidden = true; }
$( 'shopbtn' ).addEventListener( 'click', () => { toggleShop(); $( 'shopbtn' ).blur(); } );
$( 'shopclose' ).addEventListener( 'click', toggleShop );
// ---------- Zuckerpunkte ----------
let scrapeTimer = 0;
function sparks( n ) {   // an der Seite, mit der das Auto anliegt

	const side = Math.sign( car.where.side ) || 1, yaw = car.where.yaw;
	for ( let i = 0; i < n; i ++ ) fx.puff( car.x - Math.cos( yaw ) * side * 0.55, car.y - 0.15, car.z + Math.sin( yaw ) * side * 0.55, 0.7 );

}

let bestPoints = 0, trapBest = [], feedTimer = 0, flashTimer = 0, flashAt = 0;
const comma = ( n ) => n.toFixed( 1 ).replace( '.', ',' );
const thousands = ( n ) => Math.round( n ).toLocaleString( 'de-DE' );

function feed( text, sub = '', time = 1.5, size = 1, hot = false, bad = false ) {

	const own = VEHICLES[ vehicleId ].boost;   // Elektroauto: Boost statt Nitro
	if ( own ) { text = text.replace( 'Nitro', own ); sub = sub.replace( 'Nitro', own ); }
	$( 'feedmain' ).classList.toggle( 'hot', hot );
	$( 'feedmain' ).classList.toggle( 'bad', bad );
	$( 'feedmain' ).style.setProperty( '--grow', size );
	$( 'feedmain' ).textContent = text; $( 'feedsub' ).textContent = sub;
	$( 'feed' ).classList.add( 'on' );
	feedTimer = time;

}

const style = new Style( ( kind, d ) => {

	if ( kind === 'award' ) {

		feed( `${ d.name } +${ thousands( d.gain ) }`, [ d.detail, d.combo > 1 && `Combo ×${ d.combo }`, `+${ Math.round( d.nitro * 100 ) } % ${ VEHICLES[ vehicleId ].boost || 'Nitro' }` ].filter( Boolean ).join( '   ' ), 1.7, 1, d.name.startsWith( 'Nitro-' ) );
		sound?.chime( d.combo );

	} else if ( kind === 'drift' ) { if ( feedTimer < 0.9 ) feed( `${ d.boost ? 'Nitro-Drift' : 'Drift' } +${ thousands( d.gain ) }`, `${ comma( d.time ) } s, ${ Math.round( d.deg ) }°${ d.factor >= 1.05 ? `, Winkel ×${ comma( d.factor ) }` : '' }`, 0.45, Math.min( 1.6, 1 + d.time * 0.1 ), d.boost ); }
	else if ( kind === 'driftSecond' ) sound?.tick( d.second );
	else if ( kind === 'rush' ) { if ( feedTimer < 0.9 ) feed( `Temporausch +${ thousands( d.gain ) }`, `${ d.kmh } km/h`, 0.25 ); }
	else if ( kind === 'trap' ) {

		world.flash( d.i, true ); flashAt = d.i; flashTimer = 0.14;
		sound?.shutter();
		photo.due = d;
		if ( ! lap.mixed && d.kmh > ( trapBest[ d.i ] || 0 ) ) {

			if ( trapBest[ d.i ] ) toast( `Blitzer-Rekord: ${ d.kmh } km/h` );
			trapBest[ d.i ] = d.kmh;
			store.set( recordKey( 'traps' ), JSON.stringify( trapBest ) );

		}

	} else if ( kind === 'donut' ) {

		feed( `${ d.hot >= 0.5 ? 'Nitro-' : '' }${ d.rock ? 'Felsen-Donut' : 'Donut' }${ d.n > 1 ? ' ×' + d.n : '!' } +${ thousands( d.gain ) }`, `${ d.tight >= 2.5 ? 'Haarscharf! ' : d.tight >= 2 ? 'Schön eng! ' : '' }Radius ${ comma( d.radius ) } m, Eng-Bonus ×${ comma( d.tight ) }${ d.hot >= 0.1 ? `, Nitro ×${ comma( d.boost ) }` : '' }\nDonut-Uhr: noch ${ Math.ceil( d.clock ) } s`, 2.2, Math.min( 1.7, 1 + d.n * 0.08 ), true );
		sound?.fanfare( d.n );

	} else if ( kind === 'donutEnd' ) {

		if ( d.n > 1 || d.over ) toast( `${ d.over ? 'Donut-Uhr abgelaufen!\n' : '' }${ d.n } ${ d.n === 1 ? 'Donut' : 'Donuts am Stück' }: ${ thousands( d.total ) } Punkte${ d.best ? d.total > d.best ? '\nDeine beste Serie hier!' : `\nBeste Serie hier: ${ thousands( d.best ) }` : '' }`, 2.4 );

	} else if ( kind === 'lost' ) feed( 'Combo weg!', '', 0.9, 1, false, true );
	else if ( kind === 'cost' ) feed( `${ d.name }${ d.cost ? ` –${ thousands( d.cost ) }` : '' }`, d.detail, 1.7, 1, false, true );
	else if ( kind === 'crash' ) { sound?.crash( d.power, d.block ); sparks( 14 ); }
	else if ( kind === 'scrape' ) {

		scrapeTimer = 0.1;
		if ( feedTimer < 0.9 || $( 'feedmain' ).classList.contains( 'bad' ) ) feed( `Schrammen${ d.cost ? ` –${ thousands( d.cost ) }` : '' }`, 'Weg von der Planke!', 0.5, 1, false, true );
		if ( Math.random() < 0.6 ) sparks( 1 );

	}

} );

function savePoints() {   // Rückgabe: Zeile für die Zielanzeige

	style.points = Math.round( style.points );
	const record = ! lap.mixed && style.points > bestPoints;
	if ( record ) { bestPoints = style.points; store.set( recordKey( 'points' ), bestPoints ); }
	return style.points ? `${ thousands( style.points ) } Punkte${ record ? ', Rekord!' : '' }` : '';

}

// ---------- Blitzerfoto ----------
// Wird im nächsten Bild aus Sicht des Blitzers aufgenommen: erst das Foto in eine
// Ecke der Zeichenfläche rendern, kopieren, dann normal weiterzeichnen.
const photo = { due: null, timer: 0, cam: new THREE.PerspectiveCamera( 30, 1.6, 0.1, 400 ) };
const pg = $( 'photopic' ).getContext( '2d', { willReadFrequently: true } );

function takePhoto() {

	const { i, kmh } = photo.due, eye = world.eyes[ i ], size = renderer.getSize( new THREE.Vector2() );
	photo.due = null;
	const w = Math.min( 208, size.x ), h = Math.min( Math.round( w / 1.6 ), size.y ), at = model.root.position, seen = ghostCar.root.visible;
	photo.cam.aspect = w / h;
	photo.cam.position.set( ...eye );
	photo.cam.lookAt( at.x, at.y + 0.75, at.z );
	// Ausschnitt an die Entfernung anpassen, damit das Auto immer gut im Bild ist
	photo.cam.fov = Math.min( 60, Math.max( 18, 2 * Math.atan( 1.75 / photo.cam.position.distanceTo( at ) ) * 180 / Math.PI ) );
	photo.cam.updateProjectionMatrix();
	ghostCar.root.visible = false;
	world.flash( i, false );
	renderer.setScissorTest( true );
	renderer.setViewport( 0, 0, w, h ); renderer.setScissor( 0, 0, w, h );
	renderer.render( scene, photo.cam );
	const cv = pg.canvas;
	pg.imageSmoothingEnabled = false;
	pg.drawImage( renderer.domElement, 0, size.y - h, w, h, 0, 0, cv.width, cv.height );
	renderer.setScissorTest( false );
	renderer.setViewport( 0, 0, size.x, size.y );
	ghostCar.root.visible = seen;
	world.flash( i, true );

	// Schwarz-Weiß, harter Blitzkontrast, Korn
	const d = pg.getImageData( 0, 0, cv.width, cv.height ), p = d.data;
	for ( let k = 0; k < p.length; k += 4 ) {

		const g = ( p[ k ] * 0.35 + p[ k + 1 ] * 0.5 + p[ k + 2 ] * 0.15 - 118 ) * 1.35 + 128 + ( Math.random() - 0.5 ) * 26;
		p[ k ] = p[ k + 1 ] = p[ k + 2 ] = g;

	}

	pg.putImageData( d, 0, 0 );

	const now = new Date(), fine = Math.max( 0, Math.round( ( kmh / TUNING.topSpeed - 0.7 ) * 14 ) );
	$( 'photospeed' ).textContent = `${ kmh } km/h`;
	$( 'photoinfo' ).textContent = `${ VEHICLES[ vehicleId ].name }, ${ now.toLocaleDateString( 'de-DE' ) } ${ now.toLocaleTimeString( 'de-DE', { hour: '2-digit', minute: '2-digit' } ) }`;
	$( 'photofine' ).textContent = fine ? `Bußgeld: ${ fine } Lutscher` : 'Vorbildlich. Kein Bußgeld.';
	$( 'photo' ).classList.add( 'on' );
	photo.timer = 4.5;

}

function hidePhoto() { photo.due = null; photo.timer = 0; $( 'photo' ).classList.remove( 'on' ); }

// ---------- Fahrzeug wählen ----------
function chooseVehicle( id ) {

	if ( ! VEHICLES[ id ] ) id = 'buggy';
	if ( model ) { disposeCar( model ); disposeCar( ghostCar ); }
	vehicleId = id;
	model = buildCar( id );
	ghostCar = buildGhost( id );
	store.set( 'vehicle', id );

	let saved = null;
	try { saved = JSON.parse( store.get( setupKey() ) ); } catch { /* egal */ }
	const tune = saved && ( saved.id === 'eigen' || PRESETS[ saved.id ] ) ? saved.id : 'original', fresh = setupValues( VEHICLES[ id ].set, tune === 'eigen' ? 'original' : tune );
	setup = tune;
	Object.assign( TUNING, fresh, tune === 'eigen' ? Object.fromEntries( Object.entries( saved.values || {} ).filter( ( [ k, v ] ) => k in TUNING && isFinite( v ) ) ) : {} );
	showSetup();
	$( 'nitroname' ).textContent = VEHICLES[ id ].boost || 'Nitro';
	sound?.voice( VEHICLES[ id ].sound );

}

// ---------- Strecke laden ----------
const ids = Object.keys( TRACKS ), built = Object.fromEntries( ids.map( ( id ) => [ id, buildTrack( TRACKS[ id ] ) ] ) );

function load( id ) {

	if ( ! TRACKS[ id ] ) id = 'eisgipfel';
	closeMenu();
	model.root.removeFromParent(); ghostCar.root.removeFromParent();
	if ( scene ) scene.traverse( ( o ) => {

		o.geometry?.dispose();
		if ( o.material ) { o.material.map?.dispose(); o.material.dispose(); }
		if ( o.isInstancedMesh ) o.dispose();
		if ( o.isLight && o.shadow ) o.shadow.dispose();

	} );
	trackId = id;
	track = built[ id ];
	car = new Car( track );
	springs.reset();
	scene = new THREE.Scene();
	world = buildWorld( scene, track );
	scene.add( model.root, ghostCar.root );
	fx = new Effects( scene );
	loadRecords();
	store.set( 'track', id );
	resetTimer();
	toast( track.name );
	snapCamera = true;
	fitMap();
	Object.assign( game, { car, track, id } );

}

// ---------- Startbildschirm ----------
const menu = { open: false, page: 'car', pick: 'eisgipfel', rev: 0 };
const cars = Object.keys( VEHICLES );

$( 'dots' ).innerHTML = cars.map( ( id ) => `<button type="button" data-car="${ id }" aria-label="${ VEHICLES[ id ].name }"></button>` ).join( '' );
$( 'stats' ).innerHTML = [ 'Tempo', 'Beschleunigung', 'Grip', 'Nitro' ].map( ( n ) => `<span>${ n }</span><div><i></i></div>` ).join( '' );
$( 'cards' ).innerHTML = ids.map( ( id ) => `<button type="button" data-track="${ id }"><canvas width="220" height="150"></canvas><strong>${ TRACKS[ id ].name }</strong><span>${ TRACKS[ id ].text }</span><span class="facts"></span><span class="rec"></span><span class="pts"></span><span class="aim"></span></button>` ).join( '' );

function showCar( turn ) {

	const i = ( cars.indexOf( vehicleId ) + turn + cars.length ) % cars.length;
	if ( turn ) { chooseVehicle( cars[ i ] ); menu.rev = 0.9; }
	garage.show( model );
	const v = VEHICLES[ vehicleId ];
	$( 'carname' ).textContent = v.name;
	$( 'cartext' ).textContent = v.text;
	document.querySelectorAll( '#stats i' ).forEach( ( bar, k ) => bar.style.width = `${ v.stats[ k ] * 100 }%` );
	for ( const b of document.querySelectorAll( '[data-car]' ) ) b.setAttribute( 'aria-pressed', String( b.dataset.car === vehicleId ) );

}

function showTracks() {

	for ( const b of document.querySelectorAll( '[data-track]' ) ) {

		const id = b.dataset.track, tr = built[ id ], ys = tr.samples.map( ( p ) => p.y ), cv = b.querySelector( 'canvas' ), g = cv.getContext( '2d' );
		const q = ( c ) => b.querySelector( c ), time = parseFloat( store.get( recordKey( 'best', id ) ) ), goals = medalTimes( id );
		b.setAttribute( 'aria-pressed', String( id === menu.pick ) );
		q( '.facts' ).textContent = `${ Math.round( tr.open ? tr.finishS - tr.startS : tr.length ).toLocaleString( 'de-DE' ) } m, ${ Math.round( Math.max( ...ys ) - Math.min( ...ys ) ) } m Höhenunterschied`;
		q( '.rec' ).textContent = time ? `Bestzeit ${ fmt( time ) }${ setup === 'original' && medalFor( time, id ) ? ', ' + medalFor( time, id ) : '' }` : 'Noch keine Bestzeit';
		q( '.rec' ).dataset.medal = time && setup === 'original' ? medalFor( time, id ) || '' : '';
		const pts = parseInt( store.get( recordKey( 'points', id ) ) );
		q( '.pts' ).textContent = pts ? `Punkterekord ${ thousands( pts ) }` : '';
		const next = time ? goals.findLastIndex( ( m ) => time > m ) : 2;
		q( '.aim' ).textContent = setup !== 'original' ? 'Medaillen gibt es im Setup Serie' : next < 0 ? 'Alles Gold!' : `${ MEDALS[ next ] } unter ${ fmt( goals[ next ] ) }`;
		const f = fitted( tr, cv.width, cv.height, 16 );
		g.clearRect( 0, 0, cv.width, cv.height );
		drawTrack( g, tr, f, 5 );

	}

}

function openMenu( page = 'car' ) {

	sound?.scratch( 0 );
	menu.open = input.menu = true;
	menu.page = page;
	document.body.classList.add( 'inmenu' );
	$( 'shop' ).hidden = $( 'help' ).hidden = true;
	$( 'menu' ).hidden = false;
	$( 'carpage' ).hidden = page !== 'car';
	$( 'trackpage' ).hidden = page !== 'track';
	$( 'step' ).textContent = page === 'car' ? 'Wähle dein Fahrzeug' : `Wähle deine Strecke für: ${ VEHICLES[ vehicleId ].name }`;
	$( 'go' ).textContent = page === 'car' ? 'Weiter' : 'Los!';
	$( 'back' ).textContent = page === 'car' ? 'Steuerung' : 'Zurück';
	showCar( 0 );
	if ( page === 'track' ) showTracks();

}

function closeMenu() {

	menu.open = input.menu = false;
	$( 'menu' ).hidden = true;
	document.body.classList.remove( 'inmenu' );
	then = performance.now(); acc = 0;

}

function goOn() {

	if ( ! $( 'help' ).hidden ) { $( 'help' ).hidden = true; return; }
	if ( menu.page === 'car' ) openMenu( 'track' );
	else {

		const first = ! store.get( 'seen' );
		load( menu.pick );
		$( 'help' ).hidden = ! first;
		store.set( 'seen', '1' );

	}

}

function goBack() {

	if ( ! $( 'help' ).hidden ) $( 'help' ).hidden = true;
	else if ( menu.page === 'track' ) openMenu( 'car' );

}

function nav( dir ) {

	if ( dir === 'ok' ) goOn();
	else if ( dir === 'back' ) goBack();
	else if ( menu.page === 'car' ) { if ( dir === 'left' ) showCar( - 1 ); if ( dir === 'right' ) showCar( 1 ); }
	else {

		const d = dir === 'left' || dir === 'up' ? - 1 : 1;
		menu.pick = ids[ ( ids.indexOf( menu.pick ) + d + ids.length ) % ids.length ];
		showTracks();

	}

}

const press = ( id, fn ) => $( id ).addEventListener( 'click', ( e ) => { fn(); if ( e.detail ) $( id ).blur(); } );
press( 'prev', () => showCar( - 1 ) );
press( 'next', () => showCar( 1 ) );
press( 'go', goOn );
press( 'back', () => menu.page === 'car' ? $( 'help' ).hidden = ! $( 'help' ).hidden : goBack() );
press( 'menubtn', () => openMenu() );
for ( const b of document.querySelectorAll( '[data-car]' ) ) b.addEventListener( 'click', () => { showCar( cars.indexOf( b.dataset.car ) - cars.indexOf( vehicleId ) ); b.blur(); } );
for ( const b of document.querySelectorAll( '[data-track]' ) ) b.addEventListener( 'click', () => { menu.pick = b.dataset.track; goOn(); } );

// ---------- Eingabe ----------
const input = new Input( {
	start() { $( 'help' ).hidden = true; },
	reset() { style.lose(); car.placeAt( car.safeS ); snapCamera = true; },
	restart, toggleGhost, toggleShop, nav, openMenu: () => openMenu(),
} );

// ---------- Sound ----------
// Browser erlauben Ton erst nach Klick oder Tastendruck, ein Gamepad zählt nicht.
let sound = null, muted = false;
muted = store.get( 'muted' ) === '1';

function showMute() {

	$( 'mute' ).textContent = muted ? 'Ton aus' : 'Ton an';
	$( 'mute' ).setAttribute( 'aria-pressed', String( ! muted ) );
	sound?.setMuted( muted );

}

function wake() {

	try {

		if ( ! sound ) { sound = game.sound = new Sound( new AudioContext(), VEHICLES[ vehicleId ].sound ); showMute(); }
		if ( sound.ctx.state !== 'running' && ! document.hidden ) sound.ctx.resume();

	} catch ( e ) { console.warn( 'Kein Ton:', e ); }

}

function toggleMute() {

	muted = ! muted;
	store.set( 'muted', muted ? '1' : '0' );
	showMute();

}

for ( const type of [ 'keydown', 'pointerup' ] ) addEventListener( type, wake );
addEventListener( 'keydown', ( e ) => { if ( e.code === 'KeyM' && ! e.repeat && ! e.ctrlKey && ! e.metaKey ) toggleMute(); } );
$( 'mute' ).addEventListener( 'click', () => { toggleMute(); $( 'mute' ).blur(); } );
document.addEventListener( 'visibilitychange', () => document.hidden ? sound?.ctx.suspend() : sound?.ctx.resume() );
showMute();

// ---------- Kamera und Auto ----------
var snapCamera = true;
let camYaw = 0, fov = 60, camY = 0, tilt = 0, flare = 0, calm = 0;
const up = new THREE.Vector3( 0, 1, 0 ), fwd = new THREE.Vector3(), right = new THREE.Vector3(), m4 = new THREE.Matrix4(), quat = new THREE.Quaternion();
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const ease = ( k, dt ) => 1 - Math.exp( - k * dt );

function draw( dt, t ) {

	const p = car.prev, x = p.x + ( car.x - p.x ) * t, y = p.y + ( car.y - p.y ) * t - 0.5, z = p.z + ( car.z - p.z ) * t;
	const yaw = p.yaw + ( car.yaw - p.yaw ) * t, w = car.where;

	// Neigung: am Boden wie die Fahrbahn, in der Luft entlang der Flugbahn
	const slope = car.grounded ? Math.min( 1.5, w.slope ) : 0.5 * car.vy / Math.max( 6, car.speed );
	const dir = car.grounded ? w.yaw : yaw;
	up.set( - Math.sin( dir ) * slope, 1, - Math.cos( dir ) * slope ).normalize();
	fwd.set( Math.sin( yaw ), 0, Math.cos( yaw ) );
	right.crossVectors( up, fwd ).normalize();
	fwd.crossVectors( right, up );
	quat.setFromRotationMatrix( m4.makeBasis( right, up, fwd ) );
	if ( snapCamera ) model.root.quaternion.copy( quat ); else model.root.quaternion.slerp( quat, ease( 14, dt ) );
	model.root.position.set( x, y, z );

	// Karosserie hängt an den Federn, Räder bleiben am Boden
	const b = model.body;
	b.rotation.set( springs.pitch, 0, springs.roll );
	b.position.y = springs.y;
	for ( const wh of model.wheels ) {

		wh.w.rotation.x += ( car.throttle * 12 ) * dt * 2;
		if ( wh.front ) wh.hub.rotation.y += ( - car.steer * 0.5 - wh.hub.rotation.y ) * ease( 10, dt );

	}

	// Verfolgerkamera: schaut zwischen Fahrzeugnase und Fahrtrichtung
	const target = yaw - car.skid * 0.45;
	if ( snapCamera ) { camYaw = target; camY = y; }
	// Beim Donutfahren hält die Kamera still und rückt ab, sonst wird einem schwindelig
	calm += ( ( style.spin > 2.2 && style.orbit < style.spin * 0.6 ? 1 : 0 ) - calm ) * ease( 3, dt );
	camYaw += wrap( target - camYaw ) * ease( 5 * ( 1 - calm ) ** 2, dt );
	camY += ( y - camY ) * ease( car.grounded ? 9 : 4, dt );
	const pace = Math.min( 1, car.speed / 20 ), dist = 6.2 + pace * 0.8 + calm * 5;
	if ( car.falling ) camera.lookAt( x, y, z );   // beim Absturz oben stehen bleiben und hinterherschauen
	else {

		const cx = x - Math.sin( camYaw ) * dist, cz = z - Math.cos( camYaw ) * dist;
		const climb = car.grounded && w.road ? w.slope * Math.cos( camYaw - w.yaw ) : 0;
		tilt += ( climb - tilt ) * ease( 4, dt );
		camera.position.set( cx, Math.max( camY + 3.9 + calm * 4 - tilt * dist * 0.8, track.terrain( cx, cz )[ 0 ] + 1.6 ), cz );
		camera.lookAt( x + Math.sin( camYaw ) * 4.5, camY + 0.7 + tilt * 4.5, z + Math.cos( camYaw ) * 4.5 );

	}

	const wide = camera.aspect < 1 ? 14 : 0;
	fov += ( 56 + wide + pace * 14 + flare * 13 - fov ) * ease( 4, dt );
	camera.fov = fov; camera.updateProjectionMatrix();
	flare += ( car.boost - flare ) * ease( car.boost ? 18 : 10, dt );
	for ( const f of model.flames ) { f.visible = flare > 0.05; f.scale.set( 0.8 + flare * 0.4, 0.8 + flare * 0.4, flare * ( 0.75 + Math.random() * 0.6 ) + 0.01 ); }
	model.brake( !! car.braking );
	showGhost( dt );
	world.follow( x, y, z );
	fx.update( dt );
	snapCamera = false;
	if ( photo.due ) takePhoto();
	renderer.render( scene, camera );

}

function trails() {

	if ( car.event === 'fall' && ! ( lap.n && ! lap.done ) ) toast( 'Abgestürzt!' );
	if ( car.event === 'respawn' ) { snapCamera = true; springs.reset(); }
	const sliding = car.grounded && car.where.road && Math.abs( car.skid ) > 0.38 && car.speed > 5;
	const g = car.where, travel = Math.atan2( car.vx, car.vz ), sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
	for ( const side of [ - 1, 1 ] ) {

		const x = car.x - sin * model.tz + cos * model.tx * side, z = car.z - cos * model.tz - sin * model.tx * side;
		if ( sliding ) {

			fx.mark( x, g.y, z, travel, car.speed * STEP, - Math.atan( g.slope * Math.cos( travel - g.yaw ) ) );
			if ( Math.random() < 0.45 ) fx.puff( x, g.y, z, Math.min( 1, Math.abs( car.skid ) ) );

		}

		if ( car.boost && Math.random() < 0.5 ) fx.puff( x - sin * 1.2, car.y - 0.35, z - cos * 1.2, 0.5 );
		if ( car.landed ) for ( let i = 0; i < 10; i ++ ) fx.puff( x, g.y, z, 1 );

	}

	if ( car.landed ) { sound?.thump( Math.min( 1, car.landed ) ); }

}

// ---------- Anzeige ----------
const map = $( 'map' ), mg = map.getContext( '2d' );
// Streckenverlauf in ein Bild einpassen, für Minikarte und Streckenwahl
function fitted( tr, w, h, pad ) {

	const xs = tr.samples.map( ( p ) => p.x ), zs = tr.samples.map( ( p ) => p.z );
	const minX = Math.min( ...xs ), maxX = Math.max( ...xs ), minZ = Math.min( ...zs ), maxZ = Math.max( ...zs );
	const k = Math.min( ( w - pad ) / ( maxX - minX ), ( h - pad ) / ( maxZ - minZ ) );
	return { x: ( x ) => w / 2 - ( x - ( minX + maxX ) / 2 ) * k, y: ( z ) => h / 2 - ( z - ( minZ + maxZ ) / 2 ) * k };

}

function drawTrack( g, tr, f, width ) {

	for ( const [ w, color ] of [ [ width + 3, C.night ], [ width, C.white ] ] ) {

		g.beginPath();
		tr.samples.forEach( ( p ) => g.lineTo( f.x( p.x ), f.y( p.z ) ) );
		if ( ! tr.open ) g.closePath();
		g.lineWidth = w; g.strokeStyle = color; g.lineJoin = 'round'; g.stroke();

	}

	for ( const [ s, color ] of [ [ tr.startS, C.yellow ], ...tr.splits.map( ( s ) => [ s, C.blue ] ), ...( tr.open ? [ [ tr.finishS, C.red ] ] : [] ) ] ) {

		const st = tr.at( s );
		g.fillStyle = color; g.fillRect( f.x( st.x ) - width / 3, f.y( st.z ) - width, width * 0.75, width * 2 );

	}

}

let mx, my;
function fitMap() { const f = fitted( track, map.width, map.height, 10 ); mx = f.x; my = f.y; }

function hud( dt, controls = { z: 0 } ) {

	$( 'lap' ).textContent = track.open ? `Höhe ${ Math.max( 0, Math.round( car.y - 0.5 ) ) } m` : `Runde ${ Math.max( 1, lap.n ) }`;
	$( 'time' ).textContent = fmt( lap.t );
	$( 'last' ).textContent = fmt( lap.last );
	$( 'best' ).textContent = fmt( best );
	$( 'speed' ).textContent = Math.round( car.speed * 9 );
	$( 'points' ).textContent = thousands( Math.floor( style.points ) );
	$( 'combo' ).textContent = style.combo > 1 ? `×${ style.combo }` : '';
	$( 'comboleft' ).style.width = `${ style.combo > 1 ? Math.min( 1, style.timer / STYLE.comboTime ) * 100 : 0 }%`;
	if ( feedTimer > 0 && ( feedTimer -= dt ) <= 0 ) $( 'feed' ).classList.remove( 'on' );
	if ( photo.timer > 0 && ( photo.timer -= dt ) <= 0 ) hidePhoto();
	if ( flashTimer > 0 && ( flashTimer -= dt ) <= 0 ) world.flash( flashAt, false );
	$( 'pedals' ).hidden = ! input.padName;
	$( 'gas' ).style.height = `${ Math.max( 0, controls.z ) * 100 }%`;
	$( 'brake' ).style.height = `${ Math.max( 0, - controls.z ) * 100 }%`;
	$( 'tank' ).style.width = `${ car.nitro * 100 }%`;
	$( 'nitro' ).className = car.boost ? 'hud on' : car.nitro < 0.1 ? 'hud low' : 'hud';
	$( 'pad' ).textContent = input.padName ? 'Gamepad erkannt' : 'Gamepad: Taste drücken zum Verbinden';
	if ( toastTimer > 0 && ( toastTimer -= dt ) <= 0 ) $( 'toast' ).classList.remove( 'on' );

	mg.clearRect( 0, 0, map.width, map.height );
	drawTrack( mg, track, { x: mx, y: my }, 4 );
	if ( ghostAt ) { mg.fillStyle = C.blue; mg.fillRect( mx( ghostAt[ 0 ] ) - 3, my( ghostAt[ 1 ] ) - 3, 6, 6 ); }
	mg.fillStyle = C.night; mg.fillRect( mx( car.x ) - 4, my( car.z ) - 4, 8, 8 );
	mg.fillStyle = C.red; mg.fillRect( mx( car.x ) - 3, my( car.z ) - 3, 6, 6 );

}

// ---------- Schleife ----------
function tick( controls ) {

	const s = car.where.s;
	car.step( lap.done ? { x: controls.x, z: car.speed > 2 ? - 1 : 0 } : controls );   // nach dem Ziel ausrollen
	springs.step( car, STEP );
	if ( lap.n && ! lap.done ) style.step( car, lap.progress, STEP );
	timing( s, car.where.s );
	record();
	trails();

}

let then = performance.now(), acc = 0;
function frame( now ) {

	requestAnimationFrame( frame );
	if ( game.paused ) return;
	const dt = Math.min( 0.1, ( now - then ) / 1000 );
	then = now;

	if ( menu.open ) {

		input.pollMenu();
		if ( ! menu.open ) return;
		garage.render( renderer, model, dt, matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
		// Kostprobe des Motors beim Durchblättern
		menu.rev = Math.max( 0, menu.rev - dt );
		sound?.update( dt, { speed: vehicleId === 'formel' ? Math.sin( Math.min( 1, menu.rev / 0.9 ) * Math.PI ) * 13 : 0, skid: 0, grounded: true, boost: false }, { z: menu.rev > 0.25 ? 1 : 0 } );
		return;

	}

	acc += dt;
	const controls = input.poll();
	while ( acc >= STEP ) { tick( controls ); acc -= STEP; }
	draw( dt, acc / STEP );
	hud( dt, controls );
	sound?.update( dt, car, controls );
	scrapeTimer -= dt;
	sound?.scratch( scrapeTimer > 0 ? 0.1 + Math.min( 1, car.speed / 20 ) * 0.4 : 0 );

}

// Für die Konsole: game.TUNING.steer = 3 wirkt sofort
const game = window.game = { style, TUNING, SOUND, lap, tick, draw, hud, load, chooseVehicle, openMenu, menu, paused: false };
menu.pick = TRACKS[ store.get( 'track' ) ] ? store.get( 'track' ) : 'eisgipfel';
chooseVehicle( store.get( 'vehicle' ) );
openMenu();
$( 'load' ).remove();
requestAnimationFrame( frame );
