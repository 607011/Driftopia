// Where the sound comes out: stereo as ever, six channels (5.1) if the audio output has them, or those six
// folded into two for a receiver that unfolds them again (Dolby Pro Logic II), which works over any stereo cable.
// The own car plays in front, everybody else from where they are, rain falls all around. In 5.1 the browser
// hands out plain channels, it cannot encode Dolby Digital.

export const SURROUND = {
	own: [ 0.8, 0.8, 0.45, 0.5, 0.25, 0.25 ],   // the own car, per channel
	deep: 110,        // Hz, the subwoofer gets nothing above
	rain: [ 0.8, 0.031, 0.047 ],   // share of the rain at the back, and s of delay left and right, or it would seem to come from one place
	matrix: { centre: 0.7071, same: 0.8718, other: 0.49, taps: 1023, level: 0.85 },   // Pro Logic II: shares of the centre and of the speakers at the back on either side, length of the filter that turns the phase
	test: 0.4,        // s per speaker
};

// Channels in the order browsers want them, with the angle to the right where the speaker stands
export const [ L, R, C, LFE, SL, SR ] = [ 0, 1, 2, 3, 4, 5 ];
const RING = [ [ SL, - 110 ], [ L, - 30 ], [ C, 0 ], [ R, 30 ], [ SR, 110 ], [ SL, 250 ] ].map( ( [ ch, a ] ) => [ ch, a * Math.PI / 180 ] );

// How loud something is in each of the six channels. right, ahead: its direction. near: 0 right here, 1 far enough to have one.
// Always the same power altogether
export function spread( right, ahead, near = 1 ) {

	let a = Math.atan2( right, ahead );
	if ( a < RING[ 0 ][ 1 ] ) a += Math.PI * 2;
	const out = [ 0, 0, 0, 0, 0, 0 ], i = Math.max( 1, RING.findIndex( ( [ , b ] ) => a <= b ) ), [ p, from ] = RING[ i - 1 ], [ q, to ] = RING[ i ], u = ( a - from ) / ( to - from ) * Math.PI / 2;
	out[ p ] = Math.cos( u ); out[ q ] = Math.sin( u );
	return out.map( ( g, ch ) => ch === LFE ? 0 : Math.sqrt( near * g * g + ( 1 - near ) / 5 ) );

}

export const OUTPUTS = [ 'stereo', 'logic', 'six' ];

// A filter that turns the phase of everything by 90 degrees, half its length late (Hilbert)
function quarterTurn( ctx ) {

	const n = SURROUND.matrix.taps, mid = ( n - 1 ) / 2, buf = ctx.createBuffer( 1, n, ctx.sampleRate ), d = buf.getChannelData( 0 ), node = ctx.createConvolver();
	for ( let i = 0; i < n; i ++ ) { const k = i - mid; d[ i ] = k % 2 ? 2 / ( Math.PI * k ) * ( 0.54 + 0.46 * Math.cos( Math.PI * k / mid ) ) : 0; }
	node.normalize = false; node.buffer = buf;
	return node;

}

const rooms = new WeakMap();

// One per audio context. Sounds connect to: own (one's own car and all signals), stereo and ring (the others, both ways at once), back (rain)
class Room {

	constructor( ctx ) {

		const gain = ( v = 1 ) => { const g = ctx.createGain(); g.gain.value = v; return g; };
		Object.assign( this, { ctx, wanted: 'six', mode: null, own: gain(), stereo: gain(), ring: gain(), back: gain(), six: gain(), two: gain( SURROUND.matrix.level ) } );

		// The own car in all six channels
		const mono = gain(), all = ctx.createChannelMerger( 6 ), deep = ctx.createBiquadFilter();
		mono.channelCount = 1; mono.channelCountMode = 'explicit';
		deep.type = 'lowpass'; deep.frequency.value = SURROUND.deep;
		this.own.connect( mono ); mono.connect( deep );
		SURROUND.own.forEach( ( v, ch ) => { const g = gain( v ); ( ch === LFE ? deep : mono ).connect( g ); g.connect( all, 0, ch ); } );
		for ( const [ ch, wait ] of [ [ SL, SURROUND.rain[ 1 ] ], [ SR, SURROUND.rain[ 2 ] ] ] ) { const d = ctx.createDelay( 0.1 ); d.delayTime.value = wait; this.back.connect( d ); d.connect( all, 0, ch ); }
		all.connect( this.six ); this.ring.connect( this.six );

		// Folded for Pro Logic: the back goes to both sides in opposite phase, which is how the receiver tells it from the front
		const { centre, same, other, taps } = SURROUND.matrix, split = ctx.createChannelSplitter( 6 ), sides = ctx.createChannelMerger( 2 );
		split.channelCount = 6;
		this.unfold = () => { this.six.connect( split ); this.unfold = null; };   // costs nothing until somebody wants it
		for ( const [ side, front, near, far, sign ] of [ [ 0, L, SL, SR, 1 ], [ 1, R, SR, SL, - 1 ] ] ) {

			const late = ctx.createDelay( 0.1 ), turn = quarterTurn( ctx );
			late.delayTime.value = ( taps - 1 ) / 2 / ctx.sampleRate;
			for ( const [ ch, v, to ] of [ [ front, 1, late ], [ C, centre, late ], [ near, same * sign, turn ], [ far, other * sign, turn ] ] ) { const g = gain( v ); split.connect( g, ch ); g.connect( to ); }
			late.connect( sides, 0, side ); turn.connect( sides, 0, side );

		}

		sides.connect( this.two );
		this.check();

	}

	// Channels the output has at the moment
	get most() { return this.ctx.destination.maxChannelCount; }
	// Is there anything at the back?
	get on() { return this.mode !== 'stereo'; }
	get able() { return this.most >= 6; }

	// Another output may have been plugged in, or the setting changed. Returns whether something is different
	check() {

		const mode = this.wanted === 'six' && ! this.able ? 'stereo' : this.wanted, six = mode === 'six', out = this.ctx.destination;
		if ( mode === this.mode && ( ! six || out.channelCount === 6 ) ) return false;
		for ( const g of [ this.own, this.stereo, this.six, this.two ] ) try { g.disconnect( out ); } catch { /* was not connected */ }
		try {

			out.channelCount = six ? 6 : Math.min( 2, this.most );
			out.channelInterpretation = six ? 'discrete' : 'speakers';
			this.mode = mode;

		} catch ( e ) { console.warn( 'No surround sound:', e ); this.mode = 'stereo'; }
		if ( this.mode === 'six' ) this.six.connect( out );
		else if ( this.mode === 'logic' ) { this.unfold?.(); this.two.connect( out ); }
		else { this.own.connect( out ); this.stereo.connect( out ); }
		return true;

	}

	// A beep from every speaker in turns, all the way round
	test() {

		if ( ! this.on ) return;
		const c = this.ctx, all = c.createChannelMerger( 6 );
		this.beeps?.disconnect(); this.beeps = all;
		all.connect( this.six );
		[ L, C, R, SR, SL ].forEach( ( ch, i ) => {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + 0.1 + i * SURROUND.test;
			o.type = 'triangle'; o.frequency.value = 523 * 2 ** ( [ 0, 4, 7, 12, 16 ][ i ] / 12 );
			g.gain.setValueAtTime( 0.35 * this.level, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + SURROUND.test * 0.9 );
			o.connect( g ).connect( all, 0, ch ); o.start( t ); o.stop( t + SURROUND.test );
			if ( i === 4 ) o.onended = () => all.disconnect();

		} );

	}

	level = 1;   // volume of the test

}

export function room( ctx ) { if ( ! rooms.has( ctx ) ) rooms.set( ctx, new Room( ctx ) ); return rooms.get( ctx ); }

// Everything one hears in stereo, as a stream for a recording (film.js)
export function tap( ctx ) {

	const { own, stereo } = room( ctx ), out = ctx.createMediaStreamDestination();
	own.connect( out ); stereo.connect( out );
	return { stream: out.stream, close() { try { own.disconnect( out ); stereo.disconnect( out ); } catch { /* closed already */ } } };

}

// Common output for the other cars: however many crowd around, together they stay below one's own engine.
// Limiters only know two channels, so the ring takes one for the front, one for the middle and one for the back
export function crowd( ctx ) {

	const { stereo, ring } = room( ctx ), limiter = ( to ) => {

		const limit = ctx.createDynamicsCompressor(), out = ctx.createGain();
		limit.threshold.value = - 14; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = 0.002;
		out.gain.value = 0.5;   // the browser makes up for the limiting by itself, and too much so
		limit.connect( out ); to( out );
		return limit;

	};
	const all = ctx.createChannelMerger( 6 ), split = ctx.createChannelSplitter( 6 ), six = ctx.createChannelMerger( 6 );
	all.connect( split ); six.connect( ring );
	for ( const pair of [ [ L, R ], [ C ], [ SL, SR ] ] ) {

		const two = ctx.createChannelMerger( 2 ), apart = ctx.createChannelSplitter( 2 );
		two.connect( limiter( ( out ) => out.connect( apart ) ) );
		pair.forEach( ( ch, i ) => { split.connect( two, ch, i ); apart.connect( six, i, ch ); } );

	}

	return { stereo: limiter( ( out ) => out.connect( stereo ) ), ring: all };

}
