// Takes a recording apart into engines, tones that glide and fade and bands of noise with an envelope each, and
// plays them again with the same Web Audio nodes as js/sound.js. Not part of the game, used by synthi.html.
// Without a page: whoever calls analyse() brings a function that renders a model into samples.

import { COLOUR, colourAt } from '../js/motors.js';

export const SYNTHI = {
	hop: 256,              // samples between two looks at the sound
	low: 40, high: 16000,  // Hz, the range of the bands
	window: 2048,          // samples per look for the tones
	above: 5,              // times stronger than its surroundings, that makes a tone
	least: 0.075,          // s a tone has to last
	drift: 0.035,          // share its pitch may change from one look to the next
	floor: 60,             // dB below the loudest moment nothing counts any more
	rounds: 5,             // corrections by comparing the copy with the original
};

const db = ( v ) => 20 * Math.log10( Math.max( v, 1e-9 ) ), undb = ( d ) => 10 ** ( d / 20 );
const median = ( a ) => { const s = Float64Array.from( a ).sort(); return s[ s.length >> 1 ] || 0; };

// ---------- Spectra ----------
const twiddles = new Map(), windows = new Map();

export function fft( re, im, back = false ) {

	const n = re.length;
	if ( ! twiddles.has( n ) ) twiddles.set( n, [ Float64Array.from( { length: n / 2 }, ( _, i ) => Math.cos( 2 * Math.PI * i / n ) ), Float64Array.from( { length: n / 2 }, ( _, i ) => Math.sin( 2 * Math.PI * i / n ) ) ] );
	const [ C, S ] = twiddles.get( n ), sign = back ? 1 : - 1;
	for ( let i = 1, j = 0; i < n; i ++ ) {

		let bit = n >> 1;
		for ( ; j & bit; bit >>= 1 ) j ^= bit;
		j ^= bit;
		if ( i < j ) { [ re[ i ], re[ j ] ] = [ re[ j ], re[ i ] ]; [ im[ i ], im[ j ] ] = [ im[ j ], im[ i ] ]; }

	}

	for ( let len = 2; len <= n; len <<= 1 ) for ( let i = 0, half = len >> 1, step = n / len; i < n; i += len ) for ( let k = 0; k < half; k ++ ) {

		const a = i + k, b = a + half, c = C[ k * step ], s = sign * S[ k * step ], r = re[ b ] * c - im[ b ] * s, m = re[ b ] * s + im[ b ] * c;
		re[ b ] = re[ a ] - r; im[ b ] = im[ a ] - m; re[ a ] += r; im[ a ] += m;

	}

	if ( back ) for ( let i = 0; i < n; i ++ ) { re[ i ] /= n; im[ i ] /= n; }

}

const hann = ( n ) => windows.get( n ) || windows.set( n, Float64Array.from( { length: n }, ( _, i ) => 0.5 - 0.5 * Math.cos( 2 * Math.PI * i / n ) ) ).get( n );
export const looks = ( x ) => Math.floor( x.length / SYNTHI.hop ) + 1;

// each( frame, re, im ) for every look, centred on frame * hop. pad: times as many bins, only interpolated
export function spectra( x, size, each, pad = 1 ) {

	const w = hann( size ), re = new Float64Array( size * pad ), im = new Float64Array( size * pad );
	for ( let f = 0; f < looks( x ); f ++ ) {

		re.fill( 0 ); im.fill( 0 );
		const from = f * SYNTHI.hop - size / 2;
		for ( let i = 0; i < size; i ++ ) re[ i ] = ( x[ from + i ] || 0 ) * w[ i ];
		fft( re, im );
		each( f, re, im );

	}

}

// ---------- Noise ----------
// Bands side by side, evenly spread over the pitches: { f, q, from, to }
export function spread( n, rate ) {

	const top = Math.min( SYNTHI.high, rate * 0.42 ), r = ( top / SYNTHI.low ) ** ( 1 / n );
	return Array.from( { length: n }, ( _, i ) => { const from = SYNTHI.low * r ** i, to = from * r; return { from, to, f: Math.sqrt( from * to ), q: 0.7 * Math.sqrt( r ) / ( r - 1 ) }; } );

}

// How loud (RMS) each band is at every look. Low bands need long looks, high ones can do with short ones.
// Noise is restless by nature, a running median calms it down and leaves the attack alone
export function levels( x, rate, bands ) {

	const out = bands.map( () => new Float64Array( looks( x ) ) ), sizes = new Map();
	bands.forEach( ( b, i ) => {

		const size = Math.max( 256, Math.min( 4096, 2 ** Math.ceil( Math.log2( 2.5 * rate / ( b.to - b.from ) ) ) ) );
		sizes.set( size, [ ...sizes.get( size ) || [], i ] );

	} );
	for ( const [ size, list ] of sizes ) {

		const scale = 2 / ( size * hann( size ).reduce( ( a, v ) => a + v * v, 0 ) );
		spectra( x, size, ( f, re, im ) => {

			for ( const i of list ) {

				// Bins on the edge count by their share
				const a = bands[ i ].from * size / rate, b = bands[ i ].to * size / rate;
				let sum = 0;
				for ( let k = Math.round( a ); k <= Math.round( b ); k ++ ) sum += ( re[ k ] ** 2 + im[ k ] ** 2 ) * Math.max( 0, Math.min( b, k + 0.5 ) - Math.max( a, k - 0.5 ) );
				out[ i ][ f ] = Math.sqrt( sum * scale );

			}

		} );

	}

	return out.map( ( l, i ) => { const half = Math.ceil( Math.min( 0.06, Math.max( 0.009, 4 / ( bands[ i ].to - bands[ i ].from ) ) ) * rate / SYNTHI.hop ); return l.map( ( _, f ) => median( l.subarray( Math.max( 0, f - half ), f + half + 1 ) ) ); } );

}

// ---------- Tones ----------
// Peaks of all looks, joined to tracks: { at (first look), f: [ Hz ], a: [ amplitude ] }, the strongest first
export function tracks( x, rate, most ) {

	const { window: size, above, least, drift, hop } = SYNTHI, pad = 2, bin = rate / size / pad, gain = 2 / hann( size ).reduce( ( a, v ) => a + v, 0 ), done = [];
	let live = [], loud = 0;
	const mag = new Float64Array( size * pad / 2 ), end = Math.min( mag.length - 2, SYNTHI.high / bin | 0 );
	spectra( x, size, ( n, re, im ) => {

		for ( let k = 0; k < mag.length; k ++ ) mag[ k ] = Math.hypot( re[ k ], im[ k ] ) * gain;
		const peaks = [];
		for ( let k = 3; k < end; k ++ ) {

			if ( mag[ k ] <= mag[ k - 1 ] || mag[ k ] < mag[ k + 1 ] || mag[ k ] < loud * undb( - SYNTHI.floor ) || mag[ k ] < 1e-5 ) continue;
			if ( mag[ k ] < above * median( mag.subarray( Math.max( 0, k - 40 ), k + 41 ) ) ) continue;
			const a = db( mag[ k - 1 ] ), b = db( mag[ k ] ), c = db( mag[ k + 1 ] ), off = 0.5 * ( a - c ) / ( a - 2 * b + c || 1 );
			peaks.push( { f: ( k + off ) * bin, a: undb( b - 0.25 * ( a - c ) * off ) } );
			loud = Math.max( loud, mag[ k ] );

		}

		// A strong tone has echoes to both sides that are none
		for ( const p of peaks ) p.echo = peaks.some( ( q ) => q.a > p.a * 14 && Math.abs( q.f - p.f ) < 9 * bin * pad );
		// The strongest tracks choose first
		for ( const t of live.sort( ( p, q ) => q.a.at( - 1 ) - p.a.at( - 1 ) ) ) {

			const f = t.f.at( - 1 ), near = Math.max( bin * 1.5, f * drift ), p = peaks.filter( ( p ) => ! p.used && ! p.echo && Math.abs( p.f - f ) < near ).sort( ( p, q ) => Math.abs( p.f - f ) - Math.abs( q.f - f ) )[ 0 ];
			if ( p ) { p.used = true; t.f.push( p.f ); t.a.push( p.a ); t.miss = 0; } else { t.f.push( f ); t.a.push( t.a.at( - 1 ) * 0.7 ); t.miss ++; }

		}

		done.push( ...live.filter( ( t ) => t.miss > 2 ) ); live = live.filter( ( t ) => t.miss <= 2 );
		for ( const p of peaks ) if ( ! p.used && ! p.echo ) live.push( { at: n, f: [ p.f ], a: [ p.a ], miss: 0 } );

	}, pad );
	const power = ( t ) => t.a.reduce( ( s, v ) => s + v * v, 0 );
	return [ ...done, ...live ].map( ( t ) => { const n = t.f.length - t.miss; return { at: t.at, f: t.f.slice( 0, n ), a: t.a.slice( 0, n ) }; } )
		.filter( ( t ) => t.f.length * hop / rate >= least && Math.max( ...t.a ) > loud * undb( - 45 ) ).sort( ( p, q ) => power( q ) - power( p ) ).slice( 0, most );

}

// The same sound without these tones: their peaks are pressed down to what surrounds them
export function without( x, rate, tones ) {

	const { window: size, hop } = SYNTHI, out = new Float32Array( x.length ), scale = hop / ( size / 2 ), lobe = 2.6, bin = rate / size;
	spectra( x, size, ( n, re, im ) => {

		const mag = Float64Array.from( { length: size / 2 }, ( _, k ) => Math.hypot( re[ k ], im[ k ] ) );
		for ( const t of tones ) {

			const i = n - t.at;
			if ( i < - 4 || i >= t.f.length + 4 ) continue;
			const c = t.f[ Math.max( 0, Math.min( t.f.length - 1, i ) ) ] / bin, floor = median( mag.subarray( Math.max( 0, Math.round( c - 24 ) ), Math.round( c + 25 ) ) );
			for ( let k = Math.max( 1, Math.ceil( c - lobe ) ); k <= c + lobe && k < size / 2; k ++ ) {

				const s = Math.min( 1, floor / ( mag[ k ] || 1 ) );
				if ( s === 1 || mag[ k ] === 0 ) continue;
				re[ k ] *= s; im[ k ] *= s; re[ size - k ] = re[ k ]; im[ size - k ] = - im[ k ]; mag[ k ] *= s;

			}

		}

		const r = re.slice(), m = im.slice(), from = n * hop - size / 2;
		fft( r, m, true );
		for ( let i = Math.max( 0, - from ); i < size && from + i < out.length; i ++ ) out[ from + i ] += r[ i ] * scale;

	} );
	return out;

}

// Amplitude of these tones in a sound, look by look
function amplitudes( x, rate, tones ) {

	const { window: size } = SYNTHI, pad = 2, bin = rate / size / pad, gain = 2 / hann( size ).reduce( ( a, v ) => a + v, 0 ), out = tones.map( ( t ) => new Float64Array( t.f.length ) );
	spectra( x, size, ( n, re, im ) => tones.forEach( ( t, j ) => {

		const i = n - t.at;
		if ( i < 0 || i >= t.f.length ) return;
		const c = Math.round( t.f[ i ] / bin );
		for ( let k = Math.max( 0, c - 1 ); k <= c + 1; k ++ ) out[ j ][ i ] = Math.max( out[ j ][ i ], Math.hypot( re[ k ], im[ k ] ) * gain );

	} ), pad );
	return out;

}

// ---------- Few numbers instead of many ----------
// Leaves out every point that lies close enough to the line between its neighbours. Lines in dB are exponential ramps
export function thin( t, v, most ) {

	const keep = new Set( [ 0, v.length - 1 ] ), cut = ( a, b ) => {

		let far = most, at = - 1;
		for ( let i = a + 1; i < b; i ++ ) { const d = Math.abs( v[ i ] - v[ a ] - ( v[ b ] - v[ a ] ) * ( t[ i ] - t[ a ] ) / ( t[ b ] - t[ a ] ) ); if ( d > far ) { far = d; at = i; } }
		if ( at > 0 ) { keep.add( at ); cut( a, at ); cut( at, b ); }

	};
	cut( 0, v.length - 1 );
	return [ ...keep ].sort( ( a, b ) => a - b );

}

// Takes the trembling out of an envelope in dB, but leaves attacks alone: averages pairs of neighbours on both
// sides, the less the further they are from the middle one. Slopes stay what they are
export function calm( v, wide, off = 5 ) {

	return Array.from( v, ( m, i ) => {

		let sum = m, n = 1;
		for ( let k = 1; k <= Math.min( wide, i, v.length - 1 - i ); k ++ ) {

			const a = v[ i - k ], b = v[ i + k ], w = Math.exp( 0 - ( ( ( a + b ) / 2 - m ) / off ) ** 2 - ( ( a - b ) / ( 2 * off + k * 2 ) ) ** 2 );
			sum += ( a + b ) / 2 * w; n += w;

		}

		return sum / n;

	} );

}

const short = ( v, n = 3 ) => + v.toPrecision( n ), ms = ( t ) => Math.round( t * 1000 ) / 1000;

// ---------- Engines ----------
// The sound of an engine repeats with every working cycle (two revolutions of a four-stroke), and so all its
// tones are multiples of one pitch: far too many and too close together for tracks(), which takes them for noise.
// So the pitch is looked for that explains them all at once, and then everything is measured in step with it.
const ENGINE = { hop: 64, look: 0.01, range: 1.35, fine: 0.002, cycles: 4.5, knot: 0.025, lags: 14, centres: [ 14, 22, 34, 53, 82, 125 ] };

// Pitch of a comb of harmonics at every look: { f: [ Hz ], score }. about: Hz, roughly
function comb( x, rate, about ) {

	const { look, range, fine, cycles, lags } = ENGINE, size = 2 ** Math.round( Math.log2( cycles * rate / about ) ), n = size * 4, bin = rate / n, w = hann( size );
	const F = Array.from( { length: Math.ceil( 2 * Math.log( range ) / fine ) }, ( _, i ) => about / range * Math.exp( i * fine ) ), back = [], re = new Float64Array( n ), im = new Float64Array( n ), L = new Float64Array( n / 2 );
	const orders = Math.max( 8, Math.min( 40, 2500 / about | 0 ) ), full = Array.from( { length: orders }, ( _, i ) => 1 / Math.sqrt( i + 1 ) ).reduce( ( a, v ) => a + v, 0 );
	let best = null, looks = 0;
	for ( let c = 0; c < x.length; c += look * rate, looks ++ ) {

		re.fill( 0 ); im.fill( 0 );
		for ( let i = 0, from = Math.round( c ) - size / 2; i < size; i ++ ) re[ i ] = ( x[ from + i ] || 0 ) * w[ i ];
		fft( re, im );
		let top = 1e-9;
		for ( let k = 0; k < L.length; k ++ ) top = Math.max( top, L[ k ] = Math.hypot( re[ k ], im[ k ] ) );
		for ( let k = 0; k < L.length; k ++ ) L[ k ] = Math.log( L[ k ] + top * 1e-3 );
		// Loud at the multiples and quiet half way between them: that rules out half and double the pitch
		const S = F.map( ( f ) => { let s = 0; for ( let k = 1; k <= orders; k ++ ) s += ( L[ Math.round( k * f / bin ) ] - 0.5 * L[ Math.round( ( k - 0.5 ) * f / bin ) ] - 0.5 * L[ Math.round( ( k + 0.5 ) * f / bin ) ] ) / Math.sqrt( k ); return s / full; } );
		if ( ! best ) { best = S; continue; }
		const from = new Int32Array( F.length );
		best = S.map( ( s, i ) => { let m = - Infinity; for ( let j = Math.max( 0, i - lags ); j <= Math.min( F.length - 1, i + lags ); j ++ ) { const v = best[ j ] - 600 * ( ( i - j ) * fine ) ** 2; if ( v > m ) { m = v; from[ i ] = j; } } return m + s; } );
		back.push( from );

	}

	const score = Math.max( ...best ); let i = best.indexOf( score );
	const f = [ F[ i ] ];
	for ( const b of back.reverse() ) f.push( F[ i = b[ i ] ] );
	return { f: f.reverse(), score: score / looks };

}

// Harmonics in step with the phase, summed up over blocks: [ [ re, im ] ]
function lockin( x, phase, orders ) {

	const { hop } = ENGINE, n = Math.ceil( x.length / hop ), out = Array.from( { length: orders }, () => [ new Float64Array( n ), new Float64Array( n ) ] );
	for ( let i = 0; i < x.length; i ++ ) {

		const c = Math.cos( phase[ i ] ), s = - Math.sin( phase[ i ] ), b = i / hop | 0;
		let a = x[ i ], d = 0;
		for ( const [ re, im ] of out ) { const h = a * c - d * s; d = a * s + d * c; a = h; re[ b ] += a; im[ b ] += d; }

	}

	return out;

}

function smooth( v, half ) {

	const w = Array.from( { length: half * 2 + 1 }, ( _, i ) => 0.5 - 0.5 * Math.cos( Math.PI * ( i + 1 ) / ( half + 1 ) ) );
	return v.map( ( _, i ) => { let s = 0, n = 0; for ( let k = Math.max( 0, i - half ); k <= Math.min( v.length - 1, i + half ); k ++ ) { s += v[ k ] * w[ k - i + half ]; n += w[ k - i + half ]; } return s / n; } );

}

// Phase of the player at every sample, by the curve it gets
function course( f, length, rate ) {

	const out = new Float64Array( length ); let j = 0, sum = 0;
	for ( let i = 0; i < length; i ++ ) {

		const t = i / rate;
		while ( j < f.length - 4 && t >= f[ j + 2 ] ) j += 2;
		out[ i ] = sum;
		sum += 2 * Math.PI * f[ j + 1 ] * ( f[ j + 3 ] / f[ j + 1 ] ) ** Math.min( 1, ( t - f[ j ] ) / ( f[ j + 2 ] - f[ j ] ) ) / rate;

	}

	return out;

}

// harmonics: how many. about: working cycles per second, 0 looks for it. step: s from one wave to the next.
// Returns { engine (see replay.js), rest (what does not belong to it), copy, score (above about 0.8 it is an engine) }
export function engineOf( x, rate, harmonics, about = 0, step = 0.07 ) {

	const { hop, look, knot, centres } = ENGINE, long = x.length / rate;
	const track = ( about ? [ about ] : centres ).map( ( c ) => comb( x, rate, c ) ).sort( ( a, b ) => b.score - a.score )[ 0 ];
	const read = ( v, u ) => { const i = Math.max( 0, Math.min( v.length - 2, Math.floor( u ) ) ), t = Math.max( 0, Math.min( 1, u - i ) ); return v[ i ] * ( 1 - t ) + v[ i + 1 ] * t; };
	const blocks = Math.ceil( x.length / hop ), f = Float64Array.from( { length: blocks }, ( _, b ) => read( track.f, ( b + 0.5 ) * hop / rate / look ) ), mean = f.reduce( ( a, v ) => a + v, 0 ) / blocks;
	const most = Math.min( harmonics, Math.floor( rate * 0.42 / Math.max( ...f ) ) ), wide = Math.round( 2 / mean * rate / hop ), gentle = Math.round( Math.max( 0.025, 1 / mean ) * rate / hop );

	// The turning of the harmonics against the assumed pitch shows how far it is off, the high ones most precisely
	for ( const orders of [ 12, 12, 12, 30, 30, 30, 60, 60, 60 ] ) {

		const phase = new Float64Array( x.length ), up = new Float64Array( blocks ), down = new Float64Array( blocks );
		for ( let i = 1; i < x.length; i ++ ) phase[ i ] = phase[ i - 1 ] + 2 * Math.PI * read( f, i / hop - 0.5 ) / rate;
		lockin( x, phase, Math.min( orders, most ) ).forEach( ( [ re, im ], n ) => {

			const a = smooth( re, wide ), b = smooth( im, wide );
			for ( let i = 1; i < blocks; i ++ ) { const c = a[ i ] * a[ i - 1 ] + b[ i ] * b[ i - 1 ], s = b[ i ] * a[ i - 1 ] - a[ i ] * b[ i - 1 ], w = ( a[ i ] ** 2 + b[ i ] ** 2 ) * ( n + 1 ); up[ i ] += Math.atan2( s, c ) * w; down[ i ] += w * ( n + 1 ); }

		} );
		const u = smooth( up, gentle ), d = smooth( down, gentle );
		for ( let i = 0; i < blocks; i ++ ) f[ i ] += 0.8 * u[ i ] / ( d[ i ] || 1 ) * rate / hop / 2 / Math.PI;

	}

	const knots = Math.ceil( long / knot ), curve = Array.from( { length: knots + 1 }, ( _, i ) => [ ms( Math.min( long, i * knot ) ), short( read( f, i * knot * rate / hop - 0.5 ), 5 ) ] ).filter( ( [ t ], i, a ) => ! i || t > a[ i - 1 ][ 0 ] ).flat(), phase = course( curve, x.length, rate );

	// Every harmonic goes in straight lines from wave to wave: least squares, a few times over what is still left
	step = ms( Math.max( step, 2.5 / mean ) );
	const count = Math.max( 2, Math.ceil( long / step - 0.4 ) + 1 ), gap = step * rate, diag = new Float64Array( count ), side = new Float64Array( count ), waves = Array.from( { length: count }, () => new Float64Array( most * 2 ) ), rest = Float32Array.from( x );
	const share = ( i ) => { const u = i / gap, j = Math.min( count - 2, Math.floor( u ) ); return [ j, Math.min( 1, u - j ) ]; };
	for ( let i = 0; i < x.length; i ++ ) { const [ j, t ] = share( i ); diag[ j ] += ( 1 - t ) ** 2; diag[ j + 1 ] += t * t; side[ j ] += t * ( 1 - t ); }
	for ( let round = 0; round < 4; round ++ ) {

		const add = Array.from( { length: count }, () => new Float64Array( most * 2 ) );
		for ( let i = 0; i < x.length; i ++ ) {

			const [ j, t ] = share( i ), c = Math.cos( phase[ i ] ), s = Math.sin( phase[ i ] ), v = rest[ i ] * 2, A = add[ j ], B = add[ j + 1 ];
			for ( let k = 0, p = c, q = s; k < most * 2; k += 2 ) { A[ k ] += v * p * ( 1 - t ); A[ k + 1 ] += v * q * ( 1 - t ); B[ k ] += v * p * t; B[ k + 1 ] += v * q * t; const h = p * c - q * s; q = p * s + q * c; p = h; }

		}

		for ( let k = 0; k < most * 2; k ++ ) {

			const d = diag.slice(), r = add.map( ( a ) => a[ k ] );
			for ( let j = 1; j < count; j ++ ) { const m = side[ j - 1 ] / ( d[ j - 1 ] || 1 ); d[ j ] -= m * side[ j - 1 ]; r[ j ] -= m * r[ j - 1 ]; }
			for ( let j = count - 1; j >= 0; j -- ) { r[ j ] = ( r[ j ] - ( j < count - 1 ? side[ j ] * r[ j + 1 ] : 0 ) ) / ( d[ j ] || 1 ); add[ j ][ k ] = r[ j ]; }

		}

		waves.forEach( ( w, j ) => w.forEach( ( _, k ) => { w[ k ] += add[ j ][ k ]; } ) );
		for ( let i = 0; i < x.length; i ++ ) {

			const [ j, t ] = share( i ), c = Math.cos( phase[ i ] ), s = Math.sin( phase[ i ] ), A = add[ j ], B = add[ j + 1 ]; let sum = 0;
			for ( let k = 0, p = c, q = s; k < most * 2; k += 2 ) { sum += ( A[ k ] + ( B[ k ] - A[ k ] ) * t ) * p + ( A[ k + 1 ] + ( B[ k + 1 ] - A[ k + 1 ] ) * t ) * q; const h = p * c - q * s; q = p * s + q * c; p = h; }
			rest[ i ] -= sum;

		}

	}

	const level = short( Math.max( 1e-6, ...waves.map( ( w ) => w.reduce( ( a, v ) => Math.max( a, Math.abs( v ) ), 0 ) ) ) );
	return { engine: { f: curve, step, level, waves: waves.map( ( w ) => Array.from( w, ( v ) => Math.round( v / level * 1000 ) ) ) }, rest, copy: x.map( ( v, i ) => v - rest[ i ] ), score: track.score };

}

// From a recorded engine to one that can be revved, see js/motors.js. engine: from engineOf, x: the recording.
// Takes the steadiest stretch, because there the harmonics are measured best. loose: single cycles instead,
// as many as waves, spread over the recording, for an engine that never runs the same way twice (idle)
export function motorOf( engine, x, rate, { waves = 6, points = 32, loose = false } = {} ) {

	const { f, step } = engine, at = ( t ) => { let j = 0; while ( j < f.length - 4 && t > f[ j + 2 ] ) j += 2; const u = Math.max( 0, Math.min( 1, ( t - f[ j ] ) / ( f[ j + 2 ] - f[ j ] ) ) ); return f[ j + 1 ] + ( f[ j + 3 ] - f[ j + 1 ] ) * u; };
	const revs = engine.waves.map( ( _, j ) => at( j * step ) ), most = Math.min( waves, engine.waves.length );
	let from = 0, least = Infinity;
	for ( let j = 0; j + most <= revs.length; j ++ ) { const l = revs.slice( j, j + most ), d = Math.max( ...l ) / Math.min( ...l ) + ( j === 0 || j + most === revs.length ? 1 : 0 ); if ( d < least ) { least = d; from = j; } }

	// Colour: how loud the pitches are, over half an octave each so that no harmonic stands out
	const size = 8192, P = new Float64Array( size / 2 ); let n = 0;
	spectra( x, size, ( i, re, im ) => { if ( i % 4 ) return; n ++; for ( let k = 1; k < P.length; k ++ ) P[ k ] += re[ k ] ** 2 + im[ k ] ** 2; } );
	const loud = ( hz ) => { let s = 0, w = 0; for ( let k = Math.max( 1, Math.floor( hz * 0.45 * size / rate ) ); k < Math.min( P.length, hz * 2.2 * size / rate ); k ++ ) { const g = Math.exp( - 0.5 * ( Math.log2( k * rate / size / hz ) / 0.22 ) ** 2 ); s += P[ k ] * g; w += g; } return 10 * Math.log10( s / ( w || 1 ) / n + 1e-12 ); };
	const raw = Array.from( { length: points }, ( _, i ) => loud( COLOUR.from * ( COLOUR.to / COLOUR.from ) ** ( i / ( points - 1 ) ) ) ), top = Math.max( ...raw ), colour = raw.map( ( v ) => Math.round( Math.max( - 70, v - top ) * 2 ) / 2 );

	// Cycles without it, all harmonics about equally loud
	if ( loose ) {

		const phase = course( f, x.length, rate ), long = 2 * Math.PI, count = Math.floor( phase.at( - 1 ) / long ), marks = [ 0 ], orders = engine.waves[ 0 ].length / 2;
		phase.forEach( ( p, i ) => { if ( p >= marks.length * long ) marks.push( i ); } );
		const cycles = Array.from( { length: waves }, ( _, j ) => Math.floor( ( j + 0.5 ) * count / waves ) ).map( ( c ) => {

			const w = new Float64Array( orders * 2 ), n = marks[ c + 1 ] - marks[ c ];
			for ( let i = marks[ c ]; i < marks[ c + 1 ]; i ++ ) for ( let k = 0; k < orders; k ++ ) { const a = ( k + 1 ) * phase[ i ]; w[ k * 2 ] += x[ i ] * Math.cos( a ) * 2 / n; w[ k * 2 + 1 ] += x[ i ] * Math.sin( a ) * 2 / n; }
			return { w: Array.from( w ), f: rate / n };

		} );
		const plain = cycles.map( ( { w, f } ) => w.map( ( v, k ) => v / undb( colourAt( colour, ( ( k >> 1 ) + 1 ) * f ) ) ) ), all = Math.sqrt( plain.flat().reduce( ( a, v ) => a + v * v, 0 ) / plain.flat().length * 2 );
		return { rpm: Math.round( cycles.reduce( ( a, c ) => a + c.f, 0 ) / waves * 12 ) * 10, air: 0.6, loose, colour, waves: plain.map( ( w ) => w.map( ( v ) => Math.round( v / all * 1000 ) ) ) };

	}

	const plain = engine.waves.slice( from, from + most ).map( ( w, j ) => w.map( ( v, k ) => v / undb( colourAt( colour, ( ( k >> 1 ) + 1 ) * revs[ from + j ] ) ) ) );
	const all = Math.sqrt( plain.flat().reduce( ( a, v ) => a + v * v, 0 ) / plain.flat().length * 2 );
	return { rpm: Math.round( revs.slice( from, from + most ).reduce( ( a, v ) => a + v, 0 ) / most * 12 ) * 10, air: 0.6, colour, waves: plain.map( ( w ) => w.map( ( v ) => Math.round( v / all * 1000 ) ) ) };

}

// ---------- The other way round: plays a model, the same player as in the game ----------
export { replay } from '../js/replay.js';
export { motorColour, motorLoop, motorRate } from '../js/motors.js';

// ---------- Recording to model ----------
// x: samples, one channel. render( model ): promise of the samples of a model, as long as x. detail: dB the
// envelopes may be off. Returns { model, tones, noise } (the last two: samples of the two parts of the original)
// harmonics: of an engine, 0 if there is none. about: its speed, see engineOf
export async function analyse( x, rate, { bands = 14, tones = 8, detail = 2, harmonics = 0, about = 0 } = {}, render, progress = () => {} ) {

	const long = x.length / rate, { hop, rounds, floor } = SYNTHI, time = ( n ) => Math.min( long, n * hop / rate );
	progress( 0.02, 'Listening to the engine' );
	const motor = harmonics ? engineOf( x, rate, harmonics, about ) : null;
	if ( motor ) x = motor.rest;
	progress( 0.05, 'Looking for tones' );
	const found = tones ? tracks( x, rate, tones ) : [], rest = found.length ? without( x, rate, found ) : x;
	const B = spread( bands, rate ), goal = levels( rest, rate, B ), wish = found.map( ( t ) => Float64Array.from( t.a ) );
	const boost = B.map( ( b ) => 1 / ( 0.577 * Math.sqrt( 0.8 * ( b.to - b.from ) / ( rate / 2 ) ) ) );   // a narrow band lets little noise through, so its gain is higher than its level
	const gains = goal.map( ( l, i ) => l.map( ( v ) => v * boost[ i ] ) ), amps = wish.map( ( a ) => a.slice() );
	const top = Math.max( 1e-6, ...goal.map( ( l ) => Math.max( ...l ) ), ...wish.map( ( a ) => Math.max( ...a ) ) ), quiet = top * undb( - floor );

	const env = ( v, at, least, off ) => {

		const t = Array.from( v, ( _, i ) => time( at + i ) ), raw = Array.from( v, ( g ) => Math.max( db( g ), db( least ) ) ), wide = Math.round( 0.09 * rate / hop ), d = off ? calm( calm( raw, wide ), wide ) : raw;
		return thin( t, d, off ).flatMap( ( i ) => [ ms( t[ i ] ), short( undb( d[ i ] ) ) ] );

	};
	const build = ( off, which ) => ( {
		long: ms( long ),
		bands: which === 'tones' ? [] : B.map( ( b, i ) => {

			// Over once it cannot be heard next to the rest any more
			const last = goal[ i ].findLastIndex( ( v ) => v > quiet ) + 2;
			return Math.max( ...goal[ i ] ) > quiet * 3 ? [ Math.round( b.f ), short( b.q ), env( gains[ i ].slice( 0, last ), 0, quiet * boost[ i ], off ) ] : null;

		} ).filter( Boolean ),
		tones: which === 'noise' ? [] : found.map( ( t, i ) => {

			const at = Array.from( t.f, ( _, k ) => time( t.at + k ) ), cents = Array.from( t.f, ( v ) => 1200 * Math.log2( v ) ), f = off ? calm( cents, 6, 100 ) : cents;
			// Low tones cannot be measured as precisely
			return [ thin( at, f, off ? Math.max( 25, 1200 * Math.log2( 1 + 0.12 * rate / SYNTHI.window / median( t.f ) ) ) : 0 ).flatMap( ( k ) => [ ms( at[ k ] ), short( 2 ** ( f[ k ] / 1200 ), 4 ) ] ), env( amps[ i ], t.at, quiet * 0.5, off ) ];

		} ).filter( ( [ , e ] ) => e.at( - 2 ) > e[ 0 ] ),
	} );
	// tail: looks at the end that see beyond it, they go along with the one before
	const nudge = ( now, want, is, least, tail = 0 ) => {

		const by = calm( Array.from( want, ( v, i ) => v > least ? Math.max( - 10, Math.min( 10, db( v ) - db( is[ i ] ) ) ) : 0 ), 8, 4 );   // the copy trembles as well
		for ( let i = 0; i < now.length; i ++ ) now[ i ] *= undb( by[ Math.max( 0, Math.min( i, now.length - 1 - tail ) ) ] * 0.7 );

	};

	// The filters overlap and the looks blur, so the copy is measured the same way and corrected
	for ( let r = 0; r < rounds; r ++ ) {

		progress( 0.15 + 0.75 * r / rounds, `Comparing, round ${ r + 1 } of ${ rounds }` );
		levels( await render( build( 0, 'noise' ) ), rate, B ).forEach( ( is, i ) => nudge( gains[ i ], goal[ i ], is, quiet ) );
		if ( found.length ) amplitudes( await render( build( 0, 'tones' ) ), rate, found ).forEach( ( is, i ) => nudge( amps[ i ], wish[ i ], is, quiet, 4 ) );

	}

	progress( 1, 'Done' );
	return { model: { ...build( detail ), ...motor && { engine: motor.engine } }, noise: rest, found, score: motor?.score };

}

// How far apart are two sounds? Mean difference in dB, over all pitches and moments that can be heard
export function apart( x, y, rate ) {

	const B = spread( 20, rate ), a = levels( x, rate, B ), b = levels( y, rate, B ), top = Math.max( ...a.map( ( l ) => Math.max( ...l ) ) ) * undb( - 45 );
	let sum = 0, n = 0;
	a.forEach( ( l, i ) => l.forEach( ( v, f ) => { if ( v > top || b[ i ][ f ] > top ) { sum += Math.abs( db( Math.max( v, top ) ) - db( Math.max( b[ i ][ f ], top ) ) ); n ++; } } ) );
	return n ? sum / n : 0;

}

export const count = ( m ) => 1 + m.bands.reduce( ( a, b ) => a + 2 + b[ 2 ].length, 0 ) + m.tones.reduce( ( a, t ) => a + t[ 0 ].length + t[ 1 ].length, 0 ) + ( m.engine ? 2 + m.engine.f.length + m.engine.waves.flat().length : 0 );

// ---------- Examples to try out, their numbers are known ----------
export const EXAMPLES = {
	clang: { name: 'Clang', long: 1.4, at: ( t, noise ) => [ [ 523, 0.3, 0.35 ], [ 1187, 0.22, 0.22 ], [ 1931, 0.16, 0.15 ], [ 3340, 0.1, 0.1 ] ].reduce( ( a, [ f, v, d ] ) => a + v * Math.exp( - t / d ) * Math.sin( 2 * Math.PI * f * t ), 0 ) + 0.25 * noise * Math.exp( - t / 0.012 ) },
	boom: { name: 'Boom', long: 1.8, at: ( t, noise, s ) => { s.a = ( s.a ?? 0 ) + ( noise - ( s.a ?? 0 ) ) * ( 0.03 + 0.5 * Math.exp( - t / 0.05 ) ); return 1.6 * s.a * Math.exp( - t / 0.32 ) + 0.5 * Math.exp( - t / 0.25 ) * Math.sin( 2 * Math.PI * ( 38 * t + 9 * ( 1 - Math.exp( - t / 0.1 ) ) ) ); } },
	siren: { name: 'Siren', long: 2, at: ( t, noise ) => ( 0.35 * Math.sin( 2 * Math.PI * ( 750 * t - 250 / Math.PI * Math.cos( Math.PI * t ) ) ) + 0.02 * noise ) * Math.min( 1, t * 40, ( 2 - t ) * 20 ) },
};

// A V8 that revs up: eight bangs per cycle, not two alike
EXAMPLES.engine = { name: 'Engine', long: 1.5, harmonics: 60, at: ( t, noise ) => {

	const turn = 40 * t + 8 * t * t; let v = 0.02 * noise;
	for ( let k = 1; k <= 48; k ++ ) v += 0.35 * ( k % 8 ? 0.25 + 0.2 * Math.sin( k * 2.3 ) : 0.8 ) * k ** - 0.7 * Math.sin( 2 * Math.PI * k * turn + k * k * 0.9 );
	return v * Math.min( 1, t * 50, ( 1.5 - t ) * 20 );

} };

export function example( id, rate, random = Math.random ) {

	const { long, at } = EXAMPLES[ id ], state = {};
	return Float32Array.from( { length: Math.round( long * rate ) }, ( _, i ) => at( i / rate, random() * 2 - 1, state ) );

}
