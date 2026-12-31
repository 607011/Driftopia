// The highscores on screen: list, filter, initials. Rules in scores.js.
import { SCORES } from './scores.js';

const $ = ( id ) => document.getElementById( id );
const el = ( tag, text = '', cls = '' ) => Object.assign( document.createElement( tag ), { textContent: text, className: cls } );

export class ScoreBoard {

	// show( kind, value ): a value in words. names: vehicle -> name. setups: setup -> name. on.again(), on.close()
	constructor( scores, { show, names, setups, on } ) {

		Object.assign( this, { scores, show, names, setups, on, ready: 0, letter: - 1 } );
		const click = ( id, dir ) => $( id ).addEventListener( 'click', () => { this.nav( dir, true ); $( id ).blur(); } );
		click( 'scoresclose', 'back' ); click( 'scorelist', 'scores' ); click( 'scorecar', 'help' ); click( 'scoresign', 'badges' ); click( 'scorereal', 'settings' ); click( 'scoreagain', 'ok' );
		// Initials can be typed as well. Ahead of the keys for the menus, some of which are letters
		addEventListener( 'keydown', ( e ) => {

			if ( ! this.open || this.letter < 0 || e.ctrlKey || e.metaKey || e.altKey ) return;
			const c = e.key.toUpperCase();
			if ( e.key === 'Backspace' ) this.letter = Math.max( 0, this.letter - 1 );
			else if ( c.length === 1 && SCORES.signs.includes( c ) ) { if ( ! e.repeat && performance.now() > this.ready ) this.type( c ); }
			else return;
			e.preventDefault(); e.stopImmediatePropagation();
			this.fill();

		}, true );

	}

	get open() { return ! $( 'scores' ).hidden; }

	// track: { id, name }. car: the vehicle to filter by. real: the lists for realistic physics. run: whose entries are marked and can be signed. places: see Scores.add. again: whether the run is over
	start( { track, car, real = false, run = null, places = [], again = false } ) {

		const kinds = this.scores.kinds( track.id ), best = places.find( ( p ) => p.all ) || places[ 0 ];
		Object.assign( this, { track, car, real, run, again, kinds, kind: best?.kind || kinds[ 0 ], own: !! best && ! best.all, letter: - 1, ready: performance.now() + ( again ? 700 : 0 ) } );   // ms
		$( 'scores' ).hidden = false;
		document.body.classList.add( 'scoring' );
		if ( run && places.length && ! this.scores.who ) this.edit();
		this.fill();
		$( 'scorerows' ).scrollTo( 0, 0 );

	}

	hide() { $( 'scores' ).hidden = true; this.letter = - 1; document.body.classList.remove( 'scoring' ); }

	edit() { this.text = [ ...( this.scores.who || SCORES.nobody ) ]; this.letter = 0; }
	type( c ) { this.text[ this.letter ] = c; if ( this.letter < 2 ) this.letter ++; }
	done() { this.letter = - 1; this.scores.sign( this.text.join( '' ), this.track.id, this.run ); }

	fill() {

		const { track, kind, kinds, own, real, run, letter } = this, other = kinds.find( ( k ) => k !== kind ), editing = letter >= 0;
		const list = this.scores.list( kind, track.id, real ).filter( ( e ) => ! own || e.car === this.car ).slice( 0, SCORES.most );
		$( 'scorename' ).textContent = track.name;
		$( 'scorekind' ).textContent = `${ kind.name }${ real ? ', realistic physics' : '' }${ own ? `, ${ this.names[ this.car ] }` : '' }`;
		$( 'scorelist' ).hidden = kinds.length < 2; $( 'scorelist' ).textContent = other ? `Show ${ other.name.toLowerCase() }` : '';
		$( 'scorecar' ).textContent = own ? 'All vehicles' : `Only ${ this.names[ this.car ] }`;
		$( 'scorereal' ).textContent = real ? 'Simple physics' : 'Realistic physics';
		$( 'scoreagain' ).hidden = ! this.again;
		$( 'scoresign' ).textContent = editing ? 'Sign' : 'Change initials';
		$( 'scorehint' ).textContent = editing ? 'Your initials, please! Type them, or up and down for the letter, left and right for the place' : list.length ? '' : 'Nobody yet. Be the first!';
		const write = ( box ) => { this.text.forEach( ( c, i ) => box.append( el( 'i', c, i === letter ? 'on' : '' ) ) ); return box; };
		$( 'scorerows' ).replaceChildren( ...list.map( ( e, i ) => {

			const mine = !! run && e.run === run, li = el( 'li', '', mine ? 'mine' : '' ), who = el( 'b', editing && mine ? '' : e.who || SCORES.nobody, 'who' ), what = el( 'span', '', 'what' );
			if ( editing && mine ) write( who );
			const how = [ e.night && 'night', e.rain && 'rain', e.snow && 'snow', e.setup !== 'original' && `${ this.setups[ e.setup ] || e.setup } setup`, e.coast && 'realistic coasting' ].filter( Boolean ).join( ', ' );
			what.append( el( 'span', this.names[ e.car ] || 'Unknown car' ), el( 'small', [ e.at ? new Date( e.at ).toLocaleDateString( 'en-GB' ) : 'Before the lists', how ].filter( Boolean ).join( ', ' ) ) );
			const value = el( 'span', '', 'value' );
			value.append( el( 'b', this.show( kind, e.v ) ), el( 'small', other && e.o !== null ? this.show( other, e.o ) : '' ) );
			li.append( el( 'span', `${ i + 1 }`, 'place' ), who, what, value );
			return li;

		} ) );
		// Without a row of one's own in this list the letters need a place, too
		$( 'scoreme' ).replaceChildren();
		if ( editing && ! list.some( ( e ) => run && e.run === run ) ) write( $( 'scoreme' ) );

	}

	// click: by mouse, which nobody does by accident
	nav( dir, click = false ) {

		if ( performance.now() < this.ready && ! click ) return;   // the driver still had a thumb on something
		if ( this.letter >= 0 ) {

			const { signs } = SCORES, turn = ( d ) => { this.text[ this.letter ] = signs[ ( signs.indexOf( this.text[ this.letter ] ) + d + signs.length ) % signs.length ]; };
			if ( dir === 'up' ) turn( 1 ); else if ( dir === 'down' ) turn( - 1 );
			else if ( dir === 'left' ) this.letter = Math.max( 0, this.letter - 1 ); else if ( dir === 'right' ) this.letter = Math.min( 2, this.letter + 1 );
			else if ( dir === 'back' ) this.letter = - 1;
			else {

				this.done();
				if ( click && dir === 'ok' ) { this.on.again(); return; }

			}

		} else if ( dir === 'back' ) { this.on.close(); return; }
		else if ( dir === 'ok' ) { if ( this.again ) this.on.again(); else this.on.close(); return; }
		else if ( dir === 'badges' || dir === 'level' ) this.edit();
		else if ( dir === 'help' || dir === 'fight' ) this.own = ! this.own;
		else if ( dir === 'settings' ) this.real = ! this.real;
		else if ( [ 'scores', 'left', 'right' ].includes( dir ) ) this.kind = this.kinds.find( ( k ) => k !== this.kind ) || this.kind;
		else if ( dir === 'up' || dir === 'down' ) $( 'scorerows' ).scrollBy( 0, dir === 'up' ? - 120 : 120 );
		this.fill();

	}

}
