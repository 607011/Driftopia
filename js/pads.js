// Names of the gamepad buttons, matching the connected gamepad. The numbers are the
// browser's standard layout and go by position: 0 is always the bottom button, which
// is labelled A on Xbox, ✕ on PlayStation and B on Nintendo.
const NAMES = {
	generic: [ 'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start' ],
	xbox: [ 'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu' ],
	playstation: [ '✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options' ],
	dualsense: [ '✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options' ],
	// Joy-Con in the wheel, lying on its side
	wheelleft: [ '◄', '▼', '▲', '►', 'L', 'SR', 'SL', '◄', 'Capture', '−' ],
	wheelright: [ 'A', 'X', 'B', 'Y', 'R', 'SR', 'SL', 'A', 'Home', '+' ],
	nintendo: [ 'B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+' ],
};
const UP_DOWN = 12, STICK = 11;   // pressing the right stick

// The id contains the maker's number, or at least a telling name
export function padKind( id ) {

	if ( id.startsWith( 'joywheel' ) ) return id === 'joywheel left' ? 'wheelleft' : 'wheelright';
	if ( /360/.test( id ) ) return 'generic';   // still says Back and Start
	if ( /045e|xbox|xinput/i.test( id ) ) return 'xbox';
	if ( /0ce6|0df2|dualsense/i.test( id ) ) return 'dualsense';
	if ( /054c|sony|dualshock|playstation|^wireless controller/i.test( id ) ) return 'playstation';
	if ( /057e|nintendo|joy-con|pro controller/i.test( id ) ) return 'nintendo';
	return 'generic';

}

let current = '';   // id of the first connected gamepad, empty without one

export const padButton = ( i, id = current ) => i === UP_DOWN ? '▲▼' : i === STICK ? 'right stick' : NAMES[ padKind( id ) ][ i ];

// data-key: badge on a button, only with a gamepad. data-name: button name in running text.
export function showKeys() {

	document.body.dataset.pad = current && padKind( current );
	for ( const el of document.querySelectorAll( '[data-key]' ) ) {

		if ( current && el.dataset.key ) el.dataset.cap = padButton( + el.dataset.key ); else delete el.dataset.cap;

	}

	for ( const el of document.querySelectorAll( '[data-name]' ) ) el.textContent = padButton( + el.dataset.name );

}

// Returns whether the gamepad has changed
export function usePad( id ) {

	if ( id === current ) return false;
	current = id;
	showKeys();
	return true;

}
