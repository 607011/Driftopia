// Decks (tracks with decks): roads that float above the main course, with nothing to hold a car on them.
// Whoever slips off lands on whatever is below. Their s begins at FAR * number like that of the forks, but
// they need no fork: a car is on a deck when it is right above it, however it got there. Without graphics.
import { FAR } from './track.js';

export const DECK = {
	thick: 0.5,     // m of candy under the road
	step: 0.25,     // so far below the surface a car still climbs onto a deck
	stay: 0.7,      // the same for one that was on it already
	over: 0.3,      // m beyond the edge until it slips off
	solid: 3.4,     // up to this height a deck stands on the ground, above it cars fit underneath
};
// m above the road from which a car clears the rail, m beyond the edge where the road ends for good, and m past
// the beginning of a deck where a driver still tries to get onto it
const ROOF = 1, LOST = 0.7, MISSED = 30;

// Height at d metres beside the middle, on a banked deck
export const rise = ( p, d ) => p.up ? p.up( d ) : p.y - ( p.bank || 0 ) * d;

// A road that leans: yaw and slope are those of the steepest ascent, as in the terrain
export function leaning( roadYaw, y, climb, bank ) {

	const sin = Math.sin( roadYaw ), cos = Math.cos( roadYaw ), gx = sin * climb + cos * bank, gz = cos * climb - sin * bank;
	return { y, yaw: Math.atan2( gx, gz ), slope: Math.hypot( gx, gz ), roadYaw, climb, bank };

}

const soft = ( v ) => { v = Math.min( 1, Math.max( 0, v ) ); return v * v * ( 3 - 2 * v ); };

// bank: { most, from, to, ease }: leans to the right by most (rise per metre, negative = to the left) between two places in m
// def.decks: { name, corners, width, features, rails (leg from which there are guard rails), bank, secret }
export function withDecks( main, build ) {

	const { length } = main, count = main.samples.length, samples = main.samples.slice(), wrapS = ( s ) => ( ( s % length ) + length ) % length;
	const decks = main.def.decks.map( ( def, n ) => {

		const last = def.corners.length - 1, sub = build( { ...def, open: true, features: def.features || [], start: { leg: 1, at: 0 }, finish: { leg: last, at: 1 }, rails: [] } );
		const base = FAR * ( n + 1 ), i0 = samples.length, len = sub.length, P = sub.samples;
		const { most = 0, from = 0, to = 0, ease = 1 } = def.bank || {}, bankAt = ( u ) => most * soft( ( u - from ) / ease ) * soft( ( to - u ) / ease );
		for ( const p of P ) samples.push( { ...p, s: p.s + base, sec: n + 1, bank: bankAt( p.s ) } );
		const a = main.locate( P[ 0 ].x, P[ 0 ].z ).s, b = main.locate( P.at( - 1 ).x, P.at( - 1 ).z ).s;   // what lies below its ends
		return { n, def, name: def.name, base, len, sub, bankAt, i0, i1: samples.length, a, b: b < a ? b + length : b, wall: def.rails === undefined ? Infinity : def.rails ? sub.onLeg( { leg: def.rails, at: 0 } ) : 0 };

	} );

	const find = ( s ) => { const D = s >= FAR / 2 ? decks[ Math.round( s / FAR ) - 1 ] : null, u = D ? s - D.base : s; return ! D ? [ null, s ] : u < 0 ? [ null, D.a + u ] : u > D.len ? [ null, D.b + u - D.len ] : [ D, u ]; };
	const pick = ( name ) => ( s ) => { const [ D, u ] = find( s ); return D ? D.sub[ name ]( u ) : main[ name ]( u ); };
	const at = ( s ) => { const [ D, u ] = find( s ); return D ? { ...D.sub.at( u ), s: D.base + u, bank: D.bankAt( u ) } : main.at( u ); };
	const progress = ( s ) => { const [ D, u ] = find( s ); return wrapS( D ? D.a + u / D.len * ( D.b - D.a ) : u ); };
	const indexAt = ( s ) => { const [ D, u ] = find( s ); return D ? D.i0 + D.sub.indexAt( u ) : main.indexAt( wrapS( u ) ); };

	// d metres further on; route[ n ] = true: takes deck n where it passes its beginning
	function ahead( s, d, route = [] ) {

		const [ D, u ] = find( s );
		if ( D ) return u + d <= D.len ? s + d : ahead( wrapS( D.b ), u + d - D.len, route );
		for ( const q of decks ) if ( route[ q.n ] ) { const rest = wrapS( q.a - u ), past = wrapS( u - q.a ); if ( past < MISSED ) return ahead( q.base + past, d, route ); if ( rest <= d ) return ahead( q.base, d - rest, route ); }
		return wrapS( u + d );

	}

	// Nearest place on a deck. Null where there is none below this point. Of several levels the highest one not above low
	// The surface at the very place counts, a banked one is higher on the outside. Samples are 1 m apart, on the outside of bends a bit more
	function over( D, x, z, low = Infinity ) {

		let best = null;
		for ( let i = D.i0; i < D.i1; i ++ ) {

			const p = samples[ i ], dx = x - p.x, dz = z - p.z;
			if ( dx > 6 || dx < - 6 || dz > 6 || dz < - 6 ) continue;
			const along = dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ), side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );
			if ( Math.abs( along ) > 0.7 || Math.abs( side ) > p.h + DECK.over || rise( p, side ) > low || ( best && rise( p, side ) < best.y - 1 ) ) continue;
			const y = rise( p, side ), far = y > ( best?.y ?? - 99 ) + 1 ? 0 : best.far;   // another level
			if ( ! best || ! far || Math.abs( along ) < far ) best = { index: i, y, far: Math.max( 1e-6, Math.abs( along ) ) };

		}

		return best;

	}

	// Where a car at this height belongs: index of the sample as a hint for ground
	function level( x, z, low, index ) {

		let best = null;
		for ( const D of decks ) {

			const on = index >= D.i0 && index < D.i1, g = over( D, x, z, low + ( on ? DECK.stay : DECK.step ) );
			if ( g && ( ! best || g.y > best.y ) ) best = g;

		}

		if ( best ) return best.index;
		return index < count ? index : main.locate( x, z ).index;

	}

	function locate( x, z, hint = - 1 ) {

		if ( hint < count ) return main.locate( x, z, hint );
		const D = decks.find( ( q ) => hint < q.i1 );
		let bd = Infinity, index = hint;
		for ( let i = Math.max( D.i0, hint - 12 ); i < Math.min( D.i1, hint + 13 ); i ++ ) { const p = samples[ i ], d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2; if ( d < bd ) { bd = d; index = i; } }
		const p = samples[ index ], dx = x - p.x, dz = z - p.z, u = Math.min( D.len, Math.max( 0, p.s - D.base + dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw ) ) );
		const side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw ), climb = D.sub.slopeAt( u ), bank = D.bankAt( u );
		const g = { index, s: D.base + u, side, half: D.sub.halfAt( u ), y: D.sub.heightAt( u ), yaw: p.yaw, slope: climb, road: true, deck: D.n };
		if ( ! bank ) return g;
		return Object.assign( g, leaning( p.yaw, g.y - bank * Math.max( - g.half - 1, Math.min( g.half + 1, side ) ), climb, bank ) );

	}

	// Beyond the rails the road is over. There is nothing out there but icing
	function ground( x, z, hint ) {

		const g = locate( x, z, hint );
		g.roadY = g.y; g.roadYaw ??= g.yaw;
		return g.deck === undefined && Math.abs( g.side ) > g.half + LOST ? Object.assign( g, { road: false, y: - 0.3, slope: 0 } ) : g;

	}

	// The low end of a deck is a wedge standing on the ground: nobody drives into it from the side
	const wedges = decks.flatMap( ( D ) => Array.from( { length: Math.floor( D.len ) }, ( _, u ) => {

		const p = at( D.base + u + 0.5 ), h = Math.min( D.sub.heightAt( u ), D.sub.heightAt( u + 1 ) ) - 0.12;
		return h > 0.2 && h < DECK.solid ? { x: p.x, z: p.z, yaw: p.yaw, w: D.sub.halfAt( u ) * 2 - 0.3, h, l: 1 } : null;

	} ).filter( Boolean ) );

	const railed = ( p, side ) => { const D = p.s >= FAR / 2 && decks[ Math.round( p.s / FAR ) - 1 ]; return D ? p.s - D.base >= D.wall : main.hasWall( p, side ); };
	return { ...main, samples, decks, sections: [ [ 0, count ], ...decks.map( ( D ) => [ D.i0, D.i1 ] ) ], wedges, at, progress, ahead, indexAt, locate, ground, level,
		features: [ ...main.features, ...decks.flatMap( ( D ) => D.sub.features.map( ( f ) => ( { ...f, s0: f.s0 + D.base, s1: f.s1 + D.base } ) ) ) ],
		turnAt: pick( 'turnAt' ), heightAt: pick( 'heightAt' ), slopeAt: pick( 'slopeAt' ), baseAt: pick( 'baseAt' ), halfAt: pick( 'halfAt' ), looseAt: pick( 'looseAt' ),
		placeName: ( s ) => find( s )[ 0 ]?.name || '', hasWall: railed, clears: ( low, g ) => low > g.roadY + ROOF,
	};

}

