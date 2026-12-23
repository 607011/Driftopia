// Album: keeps the latest speed camera photos of every vehicle in the browser and shows
// them on the start screen. A photo is { img, kmh, fine, time, track }.
import { fineText, timeText } from './photo.js';

const KEEP = 12;   // per vehicle, about 6 kB each
const $ = ( id ) => document.getElementById( id );

export class Album {

	// store: get( key ) and set( key, value ), which returns whether there was room
	constructor( store ) {

		Object.assign( this, { store, shots: [], open: - 1 } );
		$( 'bigshot' ).addEventListener( 'click', () => this.show( - 1 ) );

	}

	load( vehicle ) {

		try {

			const list = JSON.parse( this.store.get( 'photos.' + vehicle ) );
			return Array.isArray( list ) ? list.filter( ( p ) => typeof p?.img === 'string' && p.img.startsWith( 'data:image/' ) ) : [];

		} catch { return []; }

	}

	// Newest first. If storage is full, older photos have to go: best times matter more
	add( vehicle, shot ) {

		const list = [ shot, ...this.load( vehicle ) ].slice( 0, KEEP );
		while ( list.length && ! this.store.set( 'photos.' + vehicle, JSON.stringify( list ) ) ) list.pop();

	}

	// Fill the gallery with the photos of this vehicle only
	fill( vehicle ) {

		this.shots = this.load( vehicle );
		$( 'albumcount' ).textContent = this.shots.length || '';
		$( 'albumempty' ).hidden = this.shots.length > 0;
		$( 'album' ).classList.toggle( 'empty', ! this.shots.length );
		$( 'shots' ).replaceChildren( ...this.shots.map( ( p, i ) => {

			const b = document.createElement( 'button' ), img = new Image(), tag = document.createElement( 'span' );
			b.type = 'button';
			img.src = p.img; img.alt = '';
			tag.textContent = `${ p.kmh } km/h`;
			b.setAttribute( 'aria-label', `Photo: ${ p.kmh } km/h, ${ p.track }` );
			b.append( img, tag );
			b.addEventListener( 'click', ( e ) => { this.show( this.open === i ? - 1 : i ); if ( e.detail ) b.blur(); } );
			return b;

		} ) );
		$( 'shots' ).scrollTo( 0, 0 );
		this.show( - 1 );

	}

	// Large view of photo i, -1 closes it
	show( i ) {

		const p = this.shots[ i ], big = $( 'bigshot' );
		this.open = p ? i : - 1;
		big.hidden = ! p;
		[ ...$( 'shots' ).children ].forEach( ( b, k ) => b.setAttribute( 'aria-pressed', String( k === this.open ) ) );
		if ( ! p ) return;
		big.querySelector( 'img' ).src = p.img;
		const [ speed, place, time, fine ] = big.querySelector( 'figcaption' ).children;
		speed.textContent = `${ p.kmh } km/h`;
		place.textContent = p.track;
		time.textContent = timeText( new Date( p.time ) );
		fine.textContent = fineText( p.fine );
		$( 'shots' ).children[ i ].scrollIntoView( { block: 'nearest', inline: 'nearest' } );

	}

	// Browse with up and down; going up from the first photo closes the large view
	step( d ) { if ( this.shots.length ) this.show( Math.min( this.shots.length - 1, Math.max( - 1, this.open + d ) ) ); }

}
