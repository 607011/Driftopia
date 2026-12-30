// Screenshots: draws the picture once more in the full resolution of the window, keeps it in the browser (IndexedDB, best times
// have the other storage to themselves) and shows them all, newest first, to be saved as PNG or deleted.
// A shot is { id, blob, w, h, time, track, car }.
import { Vector2 } from 'three';
import { timeText } from './photo.js';

export const GALLERY = {
	sure: 3,   // s in which deleting has to be confirmed
};

const $ = ( id ) => document.getElementById( id );
const wait = ( q ) => new Promise( ( done, fail ) => { q.onsuccess = () => done( q.result ); q.onerror = () => fail( q.error ); } );

// What a file saved from the game is called
export function fileName( track, t, end ) {

	const two = ( n ) => String( n ).padStart( 2, '0' );
	return `driftopia-${ track.toLowerCase().replace( /[^a-z0-9]+/g, '-' ) }-${ t.getFullYear() }-${ two( t.getMonth() + 1 ) }-${ two( t.getDate() ) }-${ two( t.getHours() ) }-${ two( t.getMinutes() ) }-${ two( t.getSeconds() ) }.${ end }`;

}

export class Gallery {

	// on.close(), on.full(): there was no room for a picture
	constructor( on ) {

		Object.assign( this, { on, shots: [], at: 0, asked: 0, urls: [] } );
		const click = ( id, dir ) => $( id ).addEventListener( 'click', () => { this.nav( dir ); $( id ).blur(); } );
		click( 'galleryclose', 'back' ); click( 'gallerysave', 'ok' ); click( 'gallerydelete', 'delete' );

	}

	get open() { return ! $( 'gallery' ).hidden; }

	// Only when it is needed. The name is the old working title, like in front of the other keys
	store( mode ) {

		this.db ??= new Promise( ( done, fail ) => {

			const q = indexedDB.open( 'zuckerpiste', 1 );
			q.onupgradeneeded = () => q.result.createObjectStore( 'shots', { keyPath: 'id', autoIncrement: true } );
			q.onsuccess = () => done( q.result ); q.onerror = () => fail( q.error );

		} );
		return this.db.then( ( db ) => db.transaction( 'shots', mode ).objectStore( 'shots' ) );

	}

	// Call before drawing the frame, because it clears the canvas. w and h: size in real pixels, render() draws into the
	// canvas. Only drawing and copying happen now, packing and storing go on beside the driving. The canvas is made larger
	// instead of using a target of its own, for that all materials would have to be compiled again
	take( renderer, about, w, h, render ) {

		const size = renderer.getSize( new Vector2() ), { shadowMap } = renderer, fresh = shadowMap.autoUpdate, time = Date.now();
		const cv = Object.assign( document.createElement( 'canvas' ), { width: Math.round( w ), height: Math.round( h ) } );
		renderer.setSize( cv.width, cv.height, false );
		shadowMap.autoUpdate = false;   // those of the last frame will do
		render();
		cv.getContext( '2d', { alpha: false } ).drawImage( renderer.domElement, 0, 0 );
		shadowMap.autoUpdate = fresh;
		renderer.setSize( size.x, size.y, false );
		return new Promise( ( done ) => cv.toBlob( done, 'image/png' ) )
			.then( async ( blob ) => wait( ( await this.store( 'readwrite' ) ).add( { blob, w: cv.width, h: cv.height, time, ...about } ) ) )
			.catch( () => this.on.full() );

	}

	async show() {

		$( 'gallery' ).hidden = false;
		$( 'menu' ).inert = $( 'pause' ).inert = true;   // otherwise Enter still belongs to the button there
		document.activeElement?.blur();
		this.at = this.asked = 0; this.shots = [];
		this.fill();
		try { this.shots = ( await wait( ( await this.store( 'readonly' ) ).getAll() ) ).reverse(); } catch { /* the browser keeps nothing, private window */ }
		if ( this.open ) this.list();

	}

	hide() {

		$( 'gallery' ).hidden = true;
		$( 'menu' ).inert = $( 'pause' ).inert = false;
		$( 'galleryshots' ).replaceChildren(); $( 'gallerybig' ).removeAttribute( 'src' );
		this.urls.forEach( ( u ) => URL.revokeObjectURL( u ) ); this.urls = [];

	}

	list() {

		this.urls.forEach( ( u ) => URL.revokeObjectURL( u ) );
		this.urls = this.shots.map( ( s ) => URL.createObjectURL( s.blob ) );
		$( 'galleryshots' ).replaceChildren( ...this.shots.map( ( s, i ) => {

			const b = Object.assign( document.createElement( 'button' ), { type: 'button' } ), img = new Image();
			img.loading = 'lazy'; img.src = this.urls[ i ]; img.alt = '';
			b.setAttribute( 'aria-label', `${ s.track }, ${ timeText( new Date( s.time ) ) }` );
			b.append( img );
			b.addEventListener( 'click', () => { this.at = i; this.asked = 0; this.fill(); b.blur(); } );
			return b;

		} ) );
		this.fill();

	}

	fill() {

		const s = this.shots[ this.at ], big = $( 'gallerybig' );
		$( 'gallerycount' ).textContent = this.shots.length ? `${ this.at + 1 } / ${ this.shots.length }` : '';
		$( 'galleryempty' ).hidden = !! s;
		big.hidden = $( 'gallerysave' ).hidden = $( 'gallerydelete' ).hidden = ! s;
		$( 'gallerydelete' ).textContent = this.asked > performance.now() ? 'Sure? Press again' : 'Delete';
		$( 'galleryinfo' ).textContent = s ? `${ s.track }, ${ s.car }, ${ timeText( new Date( s.time ) ) }` : '';
		[ ...$( 'galleryshots' ).children ].forEach( ( b, i ) => b.setAttribute( 'aria-pressed', String( i === this.at ) ) );
		if ( ! s ) return;
		if ( big.src !== this.urls[ this.at ] ) big.src = this.urls[ this.at ];
		$( 'galleryshots' ).children[ this.at ]?.scrollIntoView( { block: 'nearest', inline: 'nearest' } );

	}

	save( s ) {

		const name = fileName( s.track, new Date( s.time ), 'png' );
		Object.assign( document.createElement( 'a' ), { href: this.urls[ this.shots.indexOf( s ) ], download: name } ).click();
		return name;

	}

	async drop( s ) {

		try { await wait( ( await this.store( 'readwrite' ) ).delete( s.id ) ); } catch { return; }
		this.shots = this.shots.filter( ( q ) => q !== s );
		this.at = Math.max( 0, Math.min( this.at, this.shots.length - 1 ) );
		if ( this.open ) this.list();

	}

	nav( dir ) {

		const s = this.shots[ this.at ], d = { left: - 1, up: - 1, right: 1, down: 1 }[ dir ];
		if ( dir === 'back' ) { this.hide(); this.on.close(); return; }
		if ( ! s ) return;
		if ( dir === 'delete' || dir === 'help' ) {

			if ( this.asked > performance.now() ) { this.asked = 0; this.drop( s ); return; }
			this.asked = performance.now() + GALLERY.sure * 1000;
			setTimeout( () => { if ( this.open ) this.fill(); }, GALLERY.sure * 1000 + 50 );

		} else this.asked = 0;
		if ( d ) this.at = Math.max( 0, Math.min( this.shots.length - 1, this.at + d ) );
		if ( dir === 'ok' ) this.save( s );
		this.fill();

	}

}
