// Settings, in the main menu and while pausing: switches and sliders, for mouse, keyboard and gamepad.
const $ = ( id ) => document.getElementById( id );

export class Settings {

	// rows: { id, head (starts a section with this title), name, hint, get(), set( v ), show( v ), hide(), min, max, step }; without min it is a switch.
	// hint and show may be functions. toggled( on ) reports opening and closing
	constructor( rows, toggled ) {

		Object.assign( this, { rows, toggled } );
		$( 'setrows' ).innerHTML = rows.map( ( r ) => `${ r.head ? `<h3 id="${ r.id }-head">${ r.head }</h3>` : '' }<div class="row"><label id="${ r.id }-name" for="${ r.id }">${ r.name }</label>${ r.min === undefined
			? `<button id="${ r.id }" type="button" role="switch" aria-labelledby="${ r.id }-name" aria-describedby="${ r.id }-hint"></button>`
			: `<output for="${ r.id }"></output><input id="${ r.id }" type="range" min="${ r.min }" max="${ r.max }" step="${ r.step }" aria-describedby="${ r.id }-hint">` }<small id="${ r.id }-hint"></small></div>` ).join( '' );
		for ( const r of rows ) {

			if ( r.min === undefined ) $( r.id ).addEventListener( 'click', () => this.change( r, ! r.get() ) );
			else $( r.id ).addEventListener( 'input', () => this.change( r, + $( r.id ).value ) );

		}

	}

	get open() { return ! $( 'settings' ).hidden; }

	change( r, v ) { r.set( v ); this.fill(); }

	fill() {

		// A section without any row to be seen has no title either
		this.rows.forEach( ( r, i ) => { if ( r.head ) { const end = this.rows.findIndex( ( q, k ) => k > i && q.head ); $( r.id + '-head' ).hidden = this.rows.slice( i, end < 0 ? undefined : end ).every( ( q ) => q.hide?.() ); } } );
		for ( const r of this.rows ) {

			const el = $( r.id ), v = r.get();
			el.parentElement.hidden = !! r.hide?.();
			if ( r.min === undefined ) { el.setAttribute( 'aria-checked', String( v ) ); el.textContent = v ? 'On' : 'Off'; }
			else { el.value = v; el.setAttribute( 'aria-valuetext', el.parentElement.querySelector( 'output' ).textContent = r.show( v ) ); }
			$( r.id + '-hint' ).textContent = typeof r.hint === 'function' ? r.hint() : r.hint;

		}

	}

	show( on ) {

		if ( on === this.open ) return;
		$( 'settings' ).hidden = ! on;
		$( 'menu' ).inert = $( 'pause' ).inert = on;
		if ( on ) { this.fill(); $( this.shown[ 0 ].id ).focus( { preventScroll: true } ); } else document.activeElement?.blur();
		this.toggled( on );

	}

	get shown() { return this.rows.filter( ( r ) => ! r.hide?.() ); }

	// Keyboard and gamepad: up and down pick a row, left and right change it. The focus is the choice
	nav( dir ) {

		const rows = this.shown, n = rows.length, i = rows.findIndex( ( r ) => r.id === document.activeElement?.id ), r = rows[ i ], side = { left: - 1, right: 1 }[ dir ];
		if ( dir === 'up' || dir === 'down' ) $( rows[ i < 0 ? 0 : ( i + ( dir === 'up' ? n - 1 : 1 ) ) % n ].id ).focus();
		else if ( dir === 'back' || dir === 'settings' ) this.show( false );
		else if ( ! r ) return;
		else if ( r.min === undefined ) { if ( side || dir === 'ok' ) this.change( r, side ? side > 0 : ! r.get() ); }
		else if ( side ) this.change( r, Math.min( r.max, Math.max( r.min, r.get() + side * r.step ) ) );

	}

}
