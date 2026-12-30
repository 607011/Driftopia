// The sat nav of the modern cars: what comes next on the way to the address (nextTurn, without graphics), and its
// picture (paintNav): the map turned so that ahead is up, the way, above it the turn, how far it is and into which
// street. Where to go is the business of whoever asks, so far the odd jobs. The screens are in cockpit.js (navi)

export const SATNAV = {
	step: 2,          // m between two looks at the way
	arm: [ 4, 15 ],   // m before and after a corner from which its direction is taken
	least: 0.55,      // rad, less is straight on
	slight: 0.95, sharp: 2,   // rad, up to and from which a turn is called that
	clear: 1.2,       // rad, more than that is always worth a word
	back: 2.4,        // rad off the way: turn round
	look: 700,        // m ahead
	fork: [ 14, 21, 28 ], room: 7,   // m behind a corner, and m around that, where another street makes it a turn and not just a bend
	circle: 38,       // m around the middle of a roundabout where going on to the left is no turn
	zoom: [ 0.8, 1.35 ],   // pixels per m on a screen 200 wide, on the move and close to a turn
	at: 0.76,         // where the car is, from the top
	ease: 6,          // how quickly the map follows the car, per s
};

const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
export const lengthOf = ( P ) => P.reduce( ( l, p, i ) => i ? l + Math.hypot( p[ 0 ] - P[ i - 1 ][ 0 ], p[ 1 ] - P[ i - 1 ][ 1 ] ) : 0, 0 );

// way: [ x, z ] from the car to the address (StreetNet.route). Returns { kind: 'left' | 'right' | 'back' | 'arrive', size: 'slight' | '' | 'sharp', turn (rad, left is positive), gap (m), street }
export function nextTurn( way, car, net ) {

	if ( ! way || way.length < 2 ) return null;
	const N = SATNAV, D = N.step, all = lengthOf( way ), P = [];
	for ( let i = 1, s = 0, from = 0; i < way.length && s <= N.look; i ++ ) {

		const [ a, b ] = way[ i - 1 ], [ c, d ] = way[ i ], l = Math.hypot( c - a, d - b );
		for ( ; s <= from + l && s <= N.look; s += D ) { const u = l ? ( s - from ) / l : 0; P.push( [ a + ( c - a ) * u, b + ( d - b ) * u ] ); }
		from += l;

	}

	const [ near, far ] = N.arm.map( ( m ) => Math.round( m / D ) ), dir = ( i, k ) => { const a = P[ Math.max( 0, i ) ], b = P[ Math.min( P.length - 1, k ) ]; return Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); };
	// before a corner at the very beginning the car says where it comes from
	const turn = ( i ) => wrap( dir( i + near, i + far ) - ( i < far ? car.yaw : dir( i - far, i - near ) ) );
	if ( P.length > far && Math.abs( wrap( dir( near, far ) - car.yaw ) ) > N.back ) return { kind: 'back', size: '', turn: Math.PI, gap: 0, street: '' };
	for ( let i = 0; i < P.length - far; i ++ ) {

		if ( Math.abs( turn( i ) ) < N.least ) continue;
		const side = Math.sign( turn( i ) );
		let top = i;
		while ( i < P.length - far && turn( i ) * side >= N.least ) { if ( turn( i ) * side > turn( top ) * side ) top = i; i ++; }
		// Is there any other way to go?
		const from = top < far ? car.yaw : dir( top - far, top - near ), [ x, z ] = P[ top ], size = Math.abs( turn( top ) );
		const street = ( a ) => N.fork.some( ( on ) => net.around( x + Math.sin( a ) * on, z + Math.cos( a ) * on, N.room ).some( ( n ) => n.out.some( ( o ) => o.road ) ) );
		if ( side > 0 && net.city.yards.some( ( y ) => y.open && Math.hypot( y.x - x, y.z - z ) < N.circle ) ) continue;
		if ( size < N.clear && ! street( from ) && ! street( from - side * Math.PI / 2 ) ) continue;
		const [ a, b ] = P[ Math.min( P.length - 1, top + far ) ];
		return { kind: side > 0 ? 'left' : 'right', size: size < N.slight ? 'slight' : size > N.sharp ? 'sharp' : '', turn: turn( top ), gap: top * D, street: net.city.named( a, b )[ 0 ] || '' };

	}

	return { kind: 'arrive', size: '', turn: 0, gap: all, street: '' };

}

const far = ( m ) => m < 8 ? 'Now' : `${ m < 100 ? Math.round( m / 10 ) * 10 : Math.round( m / 50 ) * 50 } m`;

// An arrow around the corner, r is half its size
function arrow( c, { kind, turn }, x, y, r, color ) {

	c.save(); c.translate( x, y ); c.strokeStyle = c.fillStyle = color; c.lineWidth = r * 0.36; c.lineJoin = 'round'; c.lineCap = 'butt';
	if ( kind === 'arrive' ) {

		// A flag
		c.fillRect( - r * 0.6, - r, r * 0.22, r * 2 );
		for ( let i = 0; i < 4; i ++ ) for ( let k = 0; k < 3; k ++ ) { c.fillStyle = ( i + k ) % 2 ? '#14101f' : color; c.fillRect( - r * 0.38 + i * r * 0.34, - r + k * r * 0.34, r * 0.34, r * 0.34 ); }

	} else if ( kind === 'back' ) {

		c.beginPath(); c.moveTo( r * 0.5, r ); c.lineTo( r * 0.5, - r * 0.3 ); c.arc( 0, - r * 0.3, r * 0.5, 0, Math.PI, true ); c.lineTo( - r * 0.5, r * 0.3 ); c.stroke();
		c.beginPath(); c.moveTo( - r * 0.5, r ); c.lineTo( - r * 1.05, r * 0.25 ); c.lineTo( r * 0.05, r * 0.25 ); c.fill();

	} else {

		const side = Math.sign( turn ), ex = - side * Math.sin( Math.abs( turn ) ), ey = - Math.cos( turn ), px = side * r * 0.35, tail = r * 0.75;
		c.beginPath(); c.moveTo( px, r ); c.lineTo( px, 0 ); c.lineTo( px + ex * tail, ey * tail ); c.stroke();
		const tx = px + ex * r * 1.35, ty = ey * r * 1.35, bx = px + ex * tail * 0.95, by = ey * tail * 0.95, w = r * 0.58;
		c.beginPath(); c.moveTo( tx, ty ); c.lineTo( bx - ey * w, by + ex * w ); c.lineTo( bx + ey * w, by - ex * w ); c.fill();

	}
	c.restore();

}

export class SatNav {

	constructor() { Object.assign( this, { yaw: null, zoom: SATNAV.zoom[ 0 ] } ); }

	// s: { car, plan: { cv, k, x, z } (map of a city: canvas, its pixels per m, the corner) or road: Path2D and wide (m), way, hint, tone, target, dots: [ { x, z, color } ], street }
	paint( c, w, h, s, dt ) {

		const { car, plan, way, hint, tone, target } = s, N = SATNAV, near = hint && hint.gap < 70, share = 1 - Math.exp( - N.ease * dt );
		this.yaw = this.yaw === null ? car.yaw : this.yaw + wrap( car.yaw - this.yaw ) * share;
		this.zoom += ( N.zoom[ + !! near ] - this.zoom ) * share * 0.4;
		const k = this.zoom * w / 200, top = Math.round( h * 0.38 ), cy = Math.round( h * N.at ), font = ( v ) => `700 ${ Math.round( v ) }px "Pixelify Sans", monospace`;
		c.setTransform( 1, 0, 0, 1, 0, 0 );
		c.fillStyle = '#2b1a63'; c.fillRect( 0, 0, w, h );
		c.save();
		c.translate( w / 2, cy ); c.rotate( this.yaw - Math.PI ); c.scale( k, k ); c.translate( - car.x, - car.z );
		c.lineJoin = c.lineCap = 'round';
		if ( plan ) c.drawImage( plan.cv, plan.x, plan.z, plan.cv.width / plan.k, plan.cv.height / plan.k );
		else for ( const [ v, color ] of [ [ s.wide + 5, '#14101f' ], [ s.wide, '#fff6fb' ] ] ) { c.lineWidth = v; c.strokeStyle = color; c.stroke( s.road ); }
		if ( way ) for ( const [ v, color ] of [ [ 11, '#14101f' ], [ 7, tone ] ] ) { c.lineWidth = v; c.strokeStyle = color; c.beginPath(); for ( const p of way ) c.lineTo( ...p ); c.stroke(); }
		if ( target ) for ( const [ r, color ] of [ [ 10, '#14101f' ], [ 7.5, '#ffffff' ], [ 4, tone ] ] ) { c.fillStyle = color; c.beginPath(); c.arc( target.x, target.z, r, 0, 7 ); c.fill(); }
		for ( const { x, z, color } of s.dots || [] ) for ( const [ r, v ] of [ [ 6, '#14101f' ], [ 4.4, color ] ] ) { c.fillStyle = v; c.beginPath(); c.arc( x, z, r, 0, 7 ); c.fill(); }
		c.restore();
		// The car
		for ( const [ r, color ] of [ [ 0.085, '#14101f' ], [ 0.06, '#ff3b4e' ] ] ) { const q = r * h; c.fillStyle = color; c.beginPath(); c.moveTo( w / 2, cy - q * 1.25 ); c.lineTo( w / 2 + q, cy + q ); c.lineTo( w / 2, cy + q * 0.45 ); c.lineTo( w / 2 - q, cy + q ); c.fill(); }

		const text = ( t, x, y, size, color, most ) => { c.font = font( size ); c.fillStyle = color; c.fillText( t, x, y, most ); };
		c.textBaseline = 'middle'; c.textAlign = 'left';
		if ( hint ) {

			const { kind, gap } = hint, x = w * 0.27;
			c.fillStyle = '#0f7a4a'; c.fillRect( 0, 0, w, top ); c.fillStyle = '#14101f'; c.fillRect( 0, top, w, 2 );
			arrow( c, hint, w * 0.13, top * 0.52, top * 0.34, '#ffffff' );
			text( kind === 'back' ? 'Turn round' : far( gap ), x, top * 0.29, top * 0.52, '#ffffff', w - x - 4 );
			text( kind === 'arrive' ? target?.name || '' : kind === 'back' ? 'if you can' : hint.street, x, top * 0.75, top * 0.42, '#d8ffe8', w - x - 4 );

		} else if ( s.street ) { c.fillStyle = '#14101f'; c.fillRect( 0, 0, w, h * 0.2 ); c.textAlign = 'center'; text( s.street, w / 2, h * 0.105, h * 0.15, '#ffffff', w - 8 ); }

	}

}
