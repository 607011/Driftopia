// Made-up sponsors: on the walls of the speedway and as stickers on the stock car. No real ones, not even nearly.
// [ name, what it says below, colour behind, colour of the letters, colour of the little picture, its shape ]
export const BRANDS = [
	[ 'GUMZILLA', 'TYRES THAT STICK', '#17171f', '#ffe135', '#ff3fa4', 'ring' ],
	[ 'FIZZOLINE', '102 OCTANE SODA', '#ff2f4e', '#ffffff', '#ffe135', 'drop' ],
	[ 'NOUGAT & SONS', 'INSURES ANYTHING', '#fff6e6', '#7a3b18', '#ff8a1f', 'block' ],
	[ 'LICK IT', 'GLASS CLEANER', '#1fa8ff', '#ffffff', '#ff3fa4', 'pop' ],
	[ 'SLICKORICE', 'RACING OIL', '#ffe135', '#17171f', '#17171f', 'drop' ],
	[ 'BRITTLE', 'BRAKES. MOSTLY.', '#2b2450', '#ff8a1f', '#ffe135', 'block' ],
	[ 'WAFER WIRELESS', 'NO BARS, JUST SNACKS', '#ff3fa4', '#ffffff', '#ffe9b8', 'block' ],
	[ 'TOOTH FAIRY', 'WE BUY WHAT IS LEFT', '#8ff0d8', '#35137a', '#ffffff', 'star' ],
	[ 'MARSH & MELLOW', 'SOFT WALLS SINCE LAP 2', '#ffffff', '#ff3fa4', '#1fa8ff', 'block' ],
	[ 'TOFFEE TOOLS', 'FITS NOTHING ELSE', '#8a4a1c', '#ffe9b8', '#ffc21f', 'star' ],
	[ 'SOUR POWER', 'BATTERIES', '#5cc81e', '#ffffff', '#ffe135', 'star' ],
	[ 'TURN LEFT', 'THE ONLY MAP YOU NEED', '#ffe135', '#ff2f4e', '#ff2f4e', 'ring' ],
	[ 'DRIFTOPIA', 'LIFE IS SWEETER SIDEWAYS', '#6a3df0', '#ffe135', '#ff3fa4', 'ring' ],
	[ 'GRANNY\'S', 'EMERGENCY COOKIES', '#c9e8ff', '#c0392b', '#8a4a1c', 'ring' ],
];

// Paints one into w x h at x, y. plain: only the name, for small stickers
export function paintBrand( g, [ name, line, back, ink, spot, shape ], x, y, w, h, plain ) {

	const font = ( px ) => { g.font = `700 ${ px }px "Pixelify Sans", monospace`; };
	const fit = ( text, px, room ) => { font( px ); const long = g.measureText( text ).width; if ( long > room ) font( px * room / long ); return Math.min( long, room ); };
	g.save(); g.translate( x, y );
	g.fillStyle = back; g.fillRect( 0, 0, w, h );
	const r = h * 0.3, cx = h * 0.52, cy = h / 2, blob = ( a, b, k, color ) => { g.fillStyle = color; g.beginPath(); g.arc( a, b, k, 0, 7 ); g.fill(); };
	if ( ! plain ) {

		if ( shape === 'ring' ) { blob( cx, cy, r, spot ); blob( cx, cy, r * 0.42, back ); }
		else if ( shape === 'drop' ) { blob( cx, cy + r * 0.25, r * 0.72, spot ); g.beginPath(); g.moveTo( cx, cy - r * 1.1 ); g.lineTo( cx + r * 0.62, cy ); g.lineTo( cx - r * 0.62, cy ); g.fill(); }
		else if ( shape === 'pop' ) { g.fillStyle = '#ffffff'; g.fillRect( cx - r * 0.09, cy, r * 0.18, r * 1.2 ); blob( cx, cy - r * 0.25, r * 0.75, spot ); blob( cx, cy - r * 0.25, r * 0.3, '#ffffff' ); }
		else if ( shape === 'star' ) { g.fillStyle = spot; g.beginPath(); for ( let i = 0; i < 10; i ++ ) { const a = i / 5 * Math.PI, k = i % 2 ? r * 0.45 : r * 1.1; g.lineTo( cx + Math.sin( a ) * k, cy - Math.cos( a ) * k ); } g.fill(); }
		else { g.fillStyle = spot; g.fillRect( cx - r * 0.8, cy - r * 0.6, r * 1.6, r * 1.2 ); g.fillStyle = back; g.fillRect( cx - r * 0.05, cy - r * 0.6, r * 0.14, r * 1.2 ); g.fillRect( cx - r * 0.8, cy - r * 0.07, r * 1.6, r * 0.14 ); }

	}
	const from = plain ? w * 0.05 : h * 1.02, room = w - from - w * 0.04;
	g.textBaseline = 'middle'; g.textAlign = plain ? 'center' : 'left'; g.fillStyle = ink;
	fit( name, plain ? h * 0.85 : h * 0.6, room ); g.fillText( name, plain ? w / 2 : from, plain ? h * 0.52 : h * 0.4 );
	if ( ! plain ) { fit( line, h * 0.27, room ); g.fillText( line, from, h * 0.8 ); }
	g.restore();

}
