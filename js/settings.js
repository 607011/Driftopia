// Settings on the start screen: switches and sliders, for mouse, keyboard and gamepad.
const $ = ( id ) => document.getElementById( id );

export class Settings {

	// rows: { id, name, hint, get(), set( v ), show( v ), min, max, step }; without min it is a switch.
	// hint and show may be functions. toggled( on ) reports opening and closing
	constructor( rows, toggled ) {

		Object.assign( this, { rows, toggled } );
		$( 'setrows' ).innerHTML = rows.map( ( r ) => `<div class="row"><label id="${ r.id }-name" for="${ r.id }">${ r.name }</label>${ r.min === undefined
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

		for ( const r of this.rows ) {

			const el = $( r.id ), v = r.get();
			if ( r.min === undefined ) { el.setAttribute( 'aria-checked', String( v ) ); el.textContent = v ? 'On' : 'Off'; }
			else { el.value = v; el.setAttribute( 'aria-valuetext', el.parentElement.querySelector( 'output' ).textContent = r.show( v ) ); }
			$( r.id + '-hint' ).textContent = typeof r.hint === 'function' ? r.hint() : r.hint;

		}

	}

	show( on ) {

		if ( on === this.open ) return;
		$( 'settings' ).hidden = ! on;
		$( 'menu' ).inert = on;
		this.toggled( on );
		if ( on ) { this.fill(); $( this.rows[ 0 ].id ).focus( { preventScroll: true } ); } else document.activeElement?.blur();

	}

	// Keyboard and gamepad: up and down pick a row, left and right change it. The focus is the choice
	nav( dir ) {

		const n = this.rows.length, i = this.rows.findIndex( ( r ) => r.id === document.activeElement?.id ), r = this.rows[ i ], side = { left: - 1, right: 1 }[ dir ];
		if ( dir === 'up' || dir === 'down' ) $( this.rows[ i < 0 ? 0 : ( i + ( dir === 'up' ? n - 1 : 1 ) ) % n ].id ).focus();
		else if ( dir === 'back' || dir === 'settings' ) this.show( false );
		else if ( ! r ) return;
		else if ( r.min === undefined ) { if ( side || dir === 'ok' ) this.change( r, side ? side > 0 : ! r.get() ); }
		else if ( side ) this.change( r, Math.min( r.max, Math.max( r.min, r.get() + side * r.step ) ) );

	}

}
