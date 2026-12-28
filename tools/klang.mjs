// Takes a recording apart into tones that glide and fade and bands of noise with an envelope each, and
// plays them again with the same Web Audio nodes as js/sound.js. Not part of the game, used by klang.html.
// Without a page: whoever calls analyse() brings a function that renders a model into samples.

export const KLANG = {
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
export const looks = ( x ) => Math.floor( x.length / KLANG.hop ) + 1;

// each( frame, re, im ) for every look, centred on frame * hop. pad: times as many bins, only interpolated
export function spectra( x, size, each, pad = 1 ) {

	const w = hann( size ), re = new Float64Array( size * pad ), im = new Float64Array( size * pad );
	for ( let f = 0; f < looks( x ); f ++ ) {

		re.fill( 0 ); im.fill( 0 );
		const from = f * KLANG.hop - size / 2;
		for ( let i = 0; i < size; i ++ ) re[ i ] = ( x[ from + i ] || 0 ) * w[ i ];
		fft( re, im );
		each( f, re, im );

	}

}

// ---------- Noise ----------
// Bands side by side, evenly spread over the pitches: { f, q, from, to }
export function spread( n, rate ) {

	const top = Math.min( KLANG.high, rate * 0.42 ), r = ( top / KLANG.low ) ** ( 1 / n );
	return Array.from( { length: n }, ( _, i ) => { const from = KLANG.low * r ** i, to = from * r; return { from, to, f: Math.sqrt( from * to ), q: 0.7 * Math.sqrt( r ) / ( r - 1 ) }; } );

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

	return out.map( ( l, i ) => { const half = Math.ceil( Math.min( 0.06, Math.max( 0.009, 4 / ( bands[ i ].to - bands[ i ].from ) ) ) * rate / KLANG.hop ); return l.map( ( _, f ) => median( l.subarray( Math.max( 0, f - half ), f + half + 1 ) ) ); } );

}

// ---------- Tones ----------
// Peaks of all looks, joined to tracks: { at (first look), f: [ Hz ], a: [ amplitude ] }, the strongest first
export function tracks( x, rate, most ) {

	const { window: size, above, least, drift, hop } = KLANG, pad = 2, bin = rate / size / pad, gain = 2 / hann( size ).reduce( ( a, v ) => a + v, 0 ), done = [];
	let live = [], loud = 0;
	const mag = new Float64Array( size * pad / 2 ), end = Math.min( mag.length - 2, KLANG.high / bin | 0 );
	spectra( x, size, ( n, re, im ) => {

		for ( let k = 0; k < mag.length; k ++ ) mag[ k ] = Math.hypot( re[ k ], im[ k ] ) * gain;
		const peaks = [];
		for ( let k = 3; k < end; k ++ ) {

			if ( mag[ k ] <= mag[ k - 1 ] || mag[ k ] < mag[ k + 1 ] || mag[ k ] < loud * undb( - KLANG.floor ) || mag[ k ] < 1e-5 ) continue;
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

	const { window: size, hop } = KLANG, out = new Float32Array( x.length ), scale = hop / ( size / 2 ), lobe = 2.6, bin = rate / size;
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

	const { window: size } = KLANG, pad = 2, bin = rate / size / pad, gain = 2 / hann( size ).reduce( ( a, v ) => a + v, 0 ), out = tones.map( ( t ) => new Float64Array( t.f.length ) );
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

// ---------- The other way round: plays a model. This is what goes into the game ----------
// m: { long (s), bands: [ [ Hz, Q, [ s, level, s, level … ] ] ], tones: [ [ [ s, Hz … ], [ s, level … ] ] ] }
// noise: a buffer of white noise, at least a second. pitch: 2 is an octave higher and half as long
export function replay( ctx, to, noise, m, t = ctx.currentTime, pitch = 1, loud = 1 ) {

	const curve = ( p, L, k ) => { p.setValueAtTime( L[ 1 ] * k, t + L[ 0 ] / pitch ); for ( let i = 2; i < L.length; i += 2 ) p.exponentialRampToValueAtTime( L[ i + 1 ] * k, t + L[ i ] / pitch ); };
	const voice = ( s, env ) => { const g = ctx.createGain(); g.gain.value = 0; curve( g.gain, env, loud ); g.gain.linearRampToValueAtTime( 0, t + env.at( - 2 ) / pitch + 0.02 ); s.connect( g ).connect( to ); };
	for ( const [ f, q, env ] of m.bands ) {

		const s = ctx.createBufferSource();
		let last = s;
		s.buffer = noise; s.loop = true;
		for ( let i = 0; i < 2; i ++ ) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = Math.min( f * pitch, ctx.sampleRate * 0.45 ); b.Q.value = q; last = last.connect( b ); }
		voice( last, env );
		s.start( t, Math.random() * noise.duration ); s.stop( t + env.at( - 2 ) / pitch + 0.02 );

	}

	for ( const [ f, env ] of m.tones ) {

		const o = ctx.createOscillator();
		curve( o.frequency, f, pitch ); voice( o, env );
		o.start( t + env[ 0 ] / pitch ); o.stop( t + env.at( - 2 ) / pitch + 0.02 );

	}

}

// ---------- Recording to model ----------
// x: samples, one channel. render( model ): promise of the samples of a model, as long as x. detail: dB the
// envelopes may be off. Returns { model, tones, noise } (the last two: samples of the two parts of the original)
export async function analyse( x, rate, { bands = 14, tones = 8, detail = 2 } = {}, render, progress = () => {} ) {

	const long = x.length / rate, { hop, rounds, floor } = KLANG, time = ( n ) => Math.min( long, n * hop / rate );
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
			return [ thin( at, f, off ? Math.max( 25, 1200 * Math.log2( 1 + 0.12 * rate / KLANG.window / median( t.f ) ) ) : 0 ).flatMap( ( k ) => [ ms( at[ k ] ), short( 2 ** ( f[ k ] / 1200 ), 4 ) ] ), env( amps[ i ], t.at, quiet * 0.5, off ) ];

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
	return { model: build( detail ), noise: rest, found };

}

// How far apart are two sounds? Mean difference in dB, over all pitches and moments that can be heard
export function apart( x, y, rate ) {

	const B = spread( 20, rate ), a = levels( x, rate, B ), b = levels( y, rate, B ), top = Math.max( ...a.map( ( l ) => Math.max( ...l ) ) ) * undb( - 45 );
	let sum = 0, n = 0;
	a.forEach( ( l, i ) => l.forEach( ( v, f ) => { if ( v > top || b[ i ][ f ] > top ) { sum += Math.abs( db( Math.max( v, top ) ) - db( Math.max( b[ i ][ f ], top ) ) ); n ++; } } ) );
	return n ? sum / n : 0;

}

export const count = ( m ) => 1 + m.bands.reduce( ( a, b ) => a + 2 + b[ 2 ].length, 0 ) + m.tones.reduce( ( a, t ) => a + t[ 0 ].length + t[ 1 ].length, 0 );

// ---------- Examples to try out, their numbers are known ----------
export const EXAMPLES = {
	clang: { name: 'Clang', long: 1.4, at: ( t, noise ) => [ [ 523, 0.3, 0.35 ], [ 1187, 0.22, 0.22 ], [ 1931, 0.16, 0.15 ], [ 3340, 0.1, 0.1 ] ].reduce( ( a, [ f, v, d ] ) => a + v * Math.exp( - t / d ) * Math.sin( 2 * Math.PI * f * t ), 0 ) + 0.25 * noise * Math.exp( - t / 0.012 ) },
	boom: { name: 'Boom', long: 1.8, at: ( t, noise, s ) => { s.a = ( s.a ?? 0 ) + ( noise - ( s.a ?? 0 ) ) * ( 0.03 + 0.5 * Math.exp( - t / 0.05 ) ); return 1.6 * s.a * Math.exp( - t / 0.32 ) + 0.5 * Math.exp( - t / 0.25 ) * Math.sin( 2 * Math.PI * ( 38 * t + 9 * ( 1 - Math.exp( - t / 0.1 ) ) ) ); } },
	siren: { name: 'Siren', long: 2, at: ( t, noise ) => ( 0.35 * Math.sin( 2 * Math.PI * ( 750 * t - 250 / Math.PI * Math.cos( Math.PI * t ) ) ) + 0.02 * noise ) * Math.min( 1, t * 40, ( 2 - t ) * 20 ) },
};

export function example( id, rate, random = Math.random ) {

	const { long, at } = EXAMPLES[ id ], state = {};
	return Float32Array.from( { length: Math.round( long * rate ) }, ( _, i ) => at( i / rate, random() * 2 - 1, state ) );

}
