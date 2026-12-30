// The modes of the main menu and a list of buttons for mouse, keyboard and gamepad (main menu,
// pause). The choice has the focus and is marked, because without a focused window there is none.
const $ = ( id ) => document.getElementById( id );

// has: which tracks belong to a mode. Each has levels of its own. The tutorial belongs to none
export const MODES = {
	race: { name: 'Race', note: 'Against the clock and your ghost', ask: 'Choose your track', has: ( t ) => ! t.city && ! t.stunt && ! t.school },
	chase: { name: 'Chase', note: 'Outrun more and more police', ask: 'Choose where to run', has: ( t ) => !! t.city && ! t.jobs },
	jobs: { name: 'Odd Jobs', note: 'Run errands for the boss, and do not get noticed', ask: 'Choose where to work', has: ( t ) => !! t.jobs },
	gymkhana: { name: 'Gymkhana', note: 'Stunts and donuts for points', ask: 'Choose your playground', has: ( t ) => !! t.stunt },
};
// The mode whose highscores a track belongs to: none while practising, and none for the odd jobs so far
export const rankedAs = ( track ) => track.jobs || track.stunt && ! track.stunt.time ? undefined : modeOf( track );
export const modeOf = ( track ) => Object.keys( MODES ).find( ( m ) => MODES[ m ].has( track ) );

export class List {

	// entries: { id, name, note, key (gamepad button), run() }, name and note may be functions, hide() leaves one out
	constructor( box, entries ) {

		Object.assign( this, { box: $( box ), entries } );
		this.box.replaceChildren( ...entries.map( ( q ) => {

			const b = q.button = Object.assign( document.createElement( 'button' ), { type: 'button', id: `${ box }-${ q.id }` } );
			b.append( document.createElement( 'strong' ), document.createElement( 'small' ) );
			if ( q.key !== undefined ) b.dataset.key = q.key;
			b.addEventListener( 'click', () => q.run() );
			b.addEventListener( 'focus', () => this.mark( b ) );
			b.addEventListener( 'pointermove', () => this.choose( q ) );
			return b;

		} ) );

	}

	// first: id of the entry to start from
	show( first ) {

		const text = ( v ) => typeof v === 'function' ? v() : v || '';
		for ( const q of this.entries ) {

			q.button.hidden = !! q.hide?.();
			if ( q.button.hidden ) continue;   // its texts may need what is not there yet, like the last track on the first visit
			q.button.children[ 0 ].textContent = text( q.name );
			q.button.children[ 1 ].textContent = text( q.note );

		}

		this.choose( this.shown.find( ( q ) => q.id === first ) || this.shown[ 0 ] );

	}

	mark( button ) { for ( const q of this.entries ) q.button.classList.toggle( 'on', q.button === button ); }

	choose( q ) { this.mark( q.button ); if ( document.activeElement !== q.button ) q.button.focus(); }

	get shown() { return this.entries.filter( ( q ) => ! q.button.hidden ); }

	// Returns whether the list knows what to do with it
	nav( dir ) {

		const { shown } = this, i = shown.findIndex( ( q ) => q.button.classList.contains( 'on' ) ), n = shown.length;
		if ( dir === 'up' || dir === 'down' ) this.choose( shown[ i < 0 ? 0 : ( i + ( dir === 'up' ? n - 1 : 1 ) ) % n ] );
		else if ( dir === 'ok' ) { if ( i < 0 ) this.choose( shown[ 0 ] ); else shown[ i ].run(); }
		else return false;
		return true;

	}

}
