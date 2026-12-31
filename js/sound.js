// Sound is fully synthetic, no audio files.
//
// V8: a loop contains nothing but the firing pulses. Its playback rate is the
// engine speed. The fixed filters behind it are the exhaust, which is why its
// character stays the same while the engine revs up.
import { ORGONE } from './orgone.js';
import { room, spread, SURROUND } from './surround.js';
import { MOTORS, motorColour, motorLoop, motorRate } from './motors.js';
import { DEBRIS, EXPLOSION, FIREWORKS, replay } from './replay.js';

export const SOUND = {
	volume: 0.75, engine: 0.42, squeal: 1.5, pops: 1.2, nitro: 0.75, rain: 0.16, rival: 0.5, chopper: 0.3, cop: 0.35, fireworks: 0.8,
		squealFrom: 0.34, squealFull: 0.95,       // slip angle in radians
};

const BLASTS = { chopper: EXPLOSION, cop: DEBRIS, fireworks: FIREWORKS };
const MOTOR = 4.6;   // loudness of engines from recordings next to the others
const BASE_RPM = 1500, CYCLES = 24;
const clamp = ( v, a = 0, b = 1 ) => Math.min( b, Math.max( a, v ) );

// How someone hears another car. ear: { x, z, vx, vz, yaw }, yaw is where they look.
// pan: - 1 left to 1 right. right, ahead, near: the direction for surround sound, see spread. tone: cutoff in Hz, dull from afar and from behind. pitch: Doppler effect
export function hear( ear, car ) {

	const dx = car.x - ear.x, dz = car.z - ear.z, d = Math.hypot( dx, dz ) || 0.01, sin = Math.sin( ear.yaw ), cos = Math.cos( ear.yaw );
	const right = ( - dx * cos + dz * sin ) / d, ahead = ( dx * sin + dz * cos ) / d, away = ( ( car.vx - ear.vx ) * dx + ( car.vz - ear.vz ) * dz ) / d;
	return {
		gain: 1 / ( 1 + ( d / 11 ) ** 1.6 ) * clamp( ( 140 - d ) / 40 ),
		pan: right * 0.9 * Math.min( 1, d / 4 ), right, ahead, near: Math.min( 1, d / 4 ),
		tone: 14000 / ( 1 + d / 25 ) * ( 0.75 + 0.25 * ahead ),
		pitch: clamp( 1 / ( 1 + away / 160 ), 0.8, 1.25 ),
	};

}

// Firings per working cycle: [ time 0..1, volume ]
const FIRING = {
	// V8, firing order 1-8-4-3-6-5-7-2: the banks fire unevenly and one is louder -> burble
	v8: { fires: [ 0, 1, 1, 0, 1, 0, 0, 1 ].map( ( bank, i ) => [ i / 8 + bank * 0.055, bank ? 0.34 : 1 ] ), decay: 34, jitter: 0.012, wild: 0.5 },
	// V8 with a flat crankshaft: the banks take turns, perfectly even, a wail instead of a burble
	flat8: { fires: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i / 8 + (i % 2) * 0.004, i % 2 ? 0.7 : 1]), decay: 42, jitter: 0.004, wild: 0.2 },
	five: { fires: [ 0, 1, 2, 3, 4 ].map( ( i ) => [ i / 5 + [ 0, 0.012, - 0.01, 0.016, 0 ][ i ], [ 1, 0.6, 0.85, 0.5, 0.75 ][ i ] ] ), decay: 26, jitter: 0.007, wild: 0.3 },
	v10: { fires: [ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 ].map( ( i ) => [ i / 10, i % 2 ? 0.72 : 1 ] ), decay: 46, jitter: 0.003, wild: 0.14 },
	// Road-going V10, 90 degrees between the banks and two rods per crankpin: fires after 54 and 90 degrees in
	// turn, so there is a hoarse growl an octave below the scream
	odd10: { fires: [ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 ].map( ( i ) => [ i / 10 - ( i % 2 ) * 0.025, i % 2 ? 0.7 : 1 ] ), decay: 40, jitter: 0.004, wild: 0.18 },
	// Flat six: even firing, one bank a touch louder, which gives the hoarse edge to the howl
	flat6: { fires: [ 0, 1, 2, 3, 4, 5 ].map( ( i ) => [ i / 6 + ( i % 2 ) * 0.008, i % 2 ? 0.66 : 1 ] ), decay: 32, jitter: 0.004, wild: 0.2 },
	// Old straight six: perfectly even and soft, a hum rather than a bark
	six: { fires: [ 1, 0.92, 0.97, 0.9, 1, 0.94 ].map( ( loud, i ) => [ i / 6, loud ] ), decay: 22, jitter: 0.003, wild: 0.12 },
	kart: { fires: [ [ 0, 1 ], [ 0.5, 0.9 ] ], decay: 9, jitter: 0.004, wild: 0.16 },
	putt: { fires: [ [ 0, 1 ], [ 0.25, 0.55 ], [ 0.5, 0.85 ], [ 0.75, 0.6 ] ], decay: 24, jitter: 0.01, wild: 0.35 },
	// Big straight six: even firing, but no two cylinders are equally strong, which gives the slow
	// throbbing. knock: the hard combustion rattles the block, see knocking
	diesel: { fires: [ 1, 0.7, 0.86, 0.62, 0.94, 0.74 ].map( ( loud, i ) => [ i / 6, loud ] ), decay: 17, jitter: 0.006, wild: 0.22, knock: true },
	// Two-stroke twin: both cylinders fire on every turn, so four times where a four-stroke fires twice. Short,
	// bright and never twice the same. The third blow is the weakest, that is the ring-a-ding
	twostroke: { fires: [ [ 0, 1 ], [ 0.262, 0.62 ], [ 0.5, 0.88 ], [ 0.748, 0.5 ] ], decay: 30, jitter: 0.016, wild: 0.6 },
	// Straight four with a carburettor and a thin exhaust: a bit rough, one cylinder always sulks
	carb: { fires: [ 1, 0.72, 0.94, 0.6 ].map( ( loud, i ) => [ i / 4, loud ] ), decay: 20, jitter: 0.006, wild: 0.26 },
	// Two rotors, tuned, next to no silencer: each fires once per turn of the shaft, short and hard, because a port opens all at
	// once. Perfectly even at speed, a saw. brap: at idle too much burnt gas stays behind, so it catches, fades and misses, over
	// and over, once per turn of the rotors, which is three of the shaft: uneven, but never random
	rotary: { fires: [ 1, 0.9, 0.97, 0.88 ].map( ( loud, i ) => [ i / 4, loud ] ), decay: 52, jitter: 0.002, wild: 0.1, brap: [ 1, 0.86, 0.55, 0.22, 0.06, 0.1 ] },
	// Modern straight four, well wrapped up: even and soft
	four: { fires: [ 1, 0.93, 0.98, 0.9 ].map( ( loud, i ) => [ i / 4, loud ] ), decay: 15, jitter: 0.002, wild: 0.08 },
};

function firingLoop( ctx, { fires, decay, jitter, wild, knock, brap } ) {

	const cycle = 120 / BASE_RPM * ctx.sampleRate;   // one working cycle = 2 revolutions
	const n = Math.round( cycle * CYCLES ), buf = ctx.createBuffer( knock || brap ? 2 : 1, n, ctx.sampleRate ), d = buf.getChannelData( 0 ), lame = brap && buf.getChannelData( 1 );
	let beat = 0;

	for ( let c = 0; c < CYCLES; c ++ ) for ( const [ at, loud ] of fires ) {

		const t0 = ( c + at + ( Math.random() - 0.5 ) * jitter ) * cycle;
		const amp = loud * ( 1 - wild / 2 + Math.random() * wild );
		const len = cycle * Math.min( 0.9, 10 / decay );
		const share = brap ? brap[ beat ++ % brap.length ] : 0;
		if ( knock ) knocking( buf.getChannelData( 1 ), t0, amp, cycle );
		for ( let k = 0; k < len; k ++ ) {

			const u = k / cycle;
			const p = Math.min( 1, u / 0.006 ) * ( Math.exp( - u * decay ) - 0.42 * Math.exp( - u * decay * 0.44 ) );
			const hiss = ( Math.random() * 2 - 1 ) * 0.22 * Math.exp( - u * 45 );
			const i = ( Math.floor( t0 ) + k + n ) % n;
			d[ i ] += amp * ( p + hiss );
			if ( brap ) lame[ i ] += amp * share * ( p + hiss * 1.6 );

		}

	}

	for ( let ch = 0; ch < buf.numberOfChannels; ch ++ ) {

		const d = buf.getChannelData( ch );
		let mean = 0, max = 0;
		for ( const v of d ) mean += v / n;
		for ( let i = 0; i < n; i ++ ) { d[ i ] -= mean; max = Math.max( max, Math.abs( d[ i ] ) ); }
		for ( let i = 0; i < n; i ++ ) d[ i ] /= max;

	}

	return buf;

}

// Diesel knock, on the second channel so that it stays in step with the firing: a hard blow at every
// ignition and the lighter tick of the injector just before. Only the blows; what they ring is KNOCK
function knocking( d, t0, amp, cycle ) {

	const n = d.length;
	for ( const [ at, level ] of [ [ - 0.032, 0.22 ], [ 0, 1 ] ] ) {

		const hit = amp * level * ( 0.6 + Math.random() * 0.6 ), len = cycle * 0.03;
		for ( let k = 0; k < len; k ++ ) d[ ( Math.floor( t0 + at * cycle ) + k + n ) % n ] += hit * ( Math.random() * 2 - 1 ) * Math.exp( - k / cycle * 170 );

	}

}

// Resonances of block, head and valve cover: [ Hz, Q, level ]
const KNOCK = [ [ 780, 5, 0.8 ], [ 1450, 7, 1 ], [ 2350, 8, 0.8 ], [ 3900, 5, 0.4 ] ];

// Whistle of the turbos (spool in the sound of a vehicle): how quickly they spin up and down, per s, from which to which Hz
const TURBO = { up: 3, down: 5, tone: [1800, 6800], loud: 0.07 };

// Screw-type supercharger, geared to the crankshaft: its lobes mesh this many times per revolution.
// The rotors are never quite even, hence the detuned pair and the growl at the speed of the shaft
const SCREW = { from: 1500, full: 2400, mesh: 14.2, shaft: 2.36, tones: [ [ 'sawtooth', 1, 0.3 ], [ 'sawtooth', 1.006, 0.24 ], [ 'triangle', 2.003, 0.4 ], [ 'sine', 3.01, 0.3 ], [ 'sine', 4.02, 0.12 ] ] };

export class Sound {

	// far: another car, to be placed around the listener with place; the output from crowd
	constructor( ctx, spec, far = null ) {

		this.ctx = ctx;
		this.gear = 0; this.load = 0; this.shift = 0; this.overrun = 0; this.muted = false; this.pitch = 1;

		const filter = ( type, f, Q = 1, gain = 0 ) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.gain.value = gain; return b; };
		const gain = ( v ) => { const g = ctx.createGain(); g.gain.value = v; return g; };
		const chain = ( ...nodes ) => { nodes.reduce( ( a, b ) => ( a.connect( b ), b ) ); return nodes[ 0 ]; };
		const loop = ( buffer ) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.start(); return s; };

		this.master = gain( SOUND.volume );
		const limit = ctx.createDynamicsCompressor();
		limit.threshold.value = - 10; limit.ratio.value = 6;
		chain( this.master, limit );
		if ( far ) {

			this.far = { gain: gain( 0 ), tone: filter( 'lowpass', 8000, 0.5 ), pan: ctx.createStereoPanner() };
			chain( limit, this.far.tone, this.far.gain, this.far.pan, far.stereo );
			this.far.ring = spread( 0, 1 ).map( ( v, ch ) => { const g = gain( v ); this.far.gain.connect( g ); g.connect( far.ring, 0, ch ); return g; } );

		} else limit.connect( room( ctx ).own );

		this.noise = ctx.createBuffer( 1, ctx.sampleRate * 2, ctx.sampleRate );
		const nd = this.noise.getChannelData( 0 );
		for ( let i = 0; i < nd.length; i ++ ) nd[ i ] = Math.random() * 2 - 1;

		// Engine -> distortion -> exhaust resonances -> muffler
		const curve = new Float32Array( 1025 );
		for ( let i = 0; i < 1025; i ++ ) { const x = i / 512 - 1; curve[ i ] = Math.tanh( x * 2.6 + 0.25 ) - Math.tanh( 0.25 ); }
		const shaper = ctx.createWaveShaper();
		shaper.curve = curve; shaper.oversample = '2x';
		this.loop = loop;
		this.drive = gain( 0.5 );
		this.muffler = filter( 'lowpass', 600, 0.8 );
		this.engineGain = gain( 0 );
		this.exhaust = filter( 'peaking', 58, 1.3, 10 );
		this.body = [ filter( 'peaking', 128, 1.5, 9 ), filter( 'peaking', 340, 1.5, 13 ) ];
		this.edge = filter( 'highshelf', 900 );   // rasp: overtones a missing silencer lets through
		chain( this.drive, shaper, this.exhaust, ...this.body, this.edge, filter( 'highpass', 30 ), this.muffler, this.engineGain, this.master );

		// Diesel knock -> block, past the exhaust
		this.knock = gain( 0 );
		this.block = gain( 1 );
		for ( const [ f, q, level ] of KNOCK ) chain( this.block, filter( 'bandpass', f, q ), gain( level ), this.knock );
		const soft = ctx.createWaveShaper();   // rounds off the hardest blows, they would clip
		soft.curve = Float32Array.from( { length: 513 }, ( _, i ) => Math.tanh( ( i / 256 - 1 ) * 3 ) / 3 );
		chain( this.knock, soft, this.master );

		// Tyres: several narrow whistling tones, excited by noise and made to tremble
		this.squeal = gain( 0 );
		this.squeal.connect( this.master );
		const hiss = loop( this.noise );
		const wobble = gain( 45 );
		chain( loop( this.noise ), filter( 'lowpass', 22 ), gain( 14 ), wobble );
		this.tones = [ [ 1, 0.5 ], [ 1.34, 0.32 ], [ 2.03, 0.16 ] ].map( ( [ ratio, level ] ) => {

			const osc = ctx.createOscillator(), band = filter( 'bandpass', 900 * ratio, 28 );
			osc.type = 'sawtooth'; osc.frequency.value = 900 * ratio;
			wobble.connect( osc.frequency ); wobble.connect( band.frequency );
			chain( osc, gain( 0.22 * level ), filter( 'lowpass', 3400 ), this.squeal );
			hiss.connect( band );
			chain( band, gain( 3.2 * level ), this.squeal );
			osc.start();
			return { ratio, osc, band };

		} );
		chain( hiss, filter( 'bandpass', 2400, 0.7 ), gain( 0.12 ), this.squeal );
		this.voice( spec );

	}

	// Install the vehicle's sound
	voice( spec ) {

		this.spec = spec;
		this.rpm = spec.idle || 0; this.gear = 0; this.load = 0; this.overrun = 0; this.step = 0; this.next = 0;
		this.engine?.stop(); this.engine = null; this.port?.disconnect(); this.port = this.motor = null;
		for ( const m of [ this.lump, this.coast ] ) { m?.engine.stop(); m?.port.disconnect(); }
		this.lump = this.coast = null;
		this.whine?.forEach( ( w ) => w.osc.stop() ); this.whine = null;
		this.screw?.tones.forEach( ( w ) => w.osc.stop() ); this.screw?.out.disconnect(); this.screw = null;
		this.spool?.tones.forEach((w) => w.osc.stop()); this.spool?.out.disconnect(); this.spool = null;
		this.set( this.engineGain.gain, 0, 0.01 ); this.set( this.knock.gain, 0, 0.01 );

		if ( spec.type === 'turbine' ) {

			// Jet engine: roaring exhaust, a rumble you feel rather than hear, and the whistling fan on top
			const c = this.ctx, air = this.loop( this.noise ), node = ( type, f, q ) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; return { b, g }; };
			this.roar = node( 'lowpass', 300, 0.7 ); this.rumble = node( 'bandpass', 70, 1.2 ); this.hiss = node( 'bandpass', 3000, 0.8 );
			for ( const n of [ this.roar, this.rumble, this.hiss ] ) { air.connect( n.b ); n.b.connect( n.g ).connect( this.master ); }
			const fan = this.whineGain = c.createGain(); fan.gain.value = 0; fan.connect( this.master );
			this.whine = [ [ 'sine', 1, 0.5 ], [ 'triangle', 1.012, 0.25 ], [ 'sine', 1.62, 0.22 ], [ 'sine', 2.41, 0.12 ] ].map( ( [ type, ratio, level ] ) => {

				const osc = c.createOscillator(), g = c.createGain();
				osc.type = type; osc.frequency.value = 700 * ratio; g.gain.value = level;
				osc.connect( g ).connect( fan ); osc.start();
				return { osc, ratio };

			} );
			this.whine.push( { osc: air } );
			return;

		}

		if ( spec.type === 'electric' ) {

			// Electric motor: stacked tones whose pitch follows the speed directly
			// Detuned sawtooths provide dense overtones, the distortion mixes in more,
			// the odd ratios sound like gearbox and inverter.
			const c = this.ctx, sum = c.createGain(), bite = c.createWaveShaper(), air = c.createBiquadFilter(), soft = c.createBiquadFilter(), out = c.createGain();
			bite.curve = Float32Array.from( { length: 513 }, ( _, i ) => { const x = i / 256 - 1; return Math.tanh( x * 2.4 ) * 0.7 + Math.sin( x * 7 ) * 0.16; } );
			bite.oversample = '4x';
			air.type = 'peaking'; air.Q.value = 0.8; air.gain.value = 7; air.frequency.value = 3000;
			soft.type = 'lowpass'; soft.Q.value = 0.5; soft.frequency.value = 6000;
			out.gain.value = 0;
			sum.connect( bite ).connect( air ).connect( soft ).connect( out ).connect( this.master );
			this.whineGain = out; this.whineAir = air; this.whineSoft = soft;
			this.whine = [ [ 'sawtooth', 1, 0.24 ], [ 'sawtooth', 1.007, 0.2 ], [ 'sawtooth', 2.013, 0.14 ], [ 'square', 3.51, 0.07 ], [ 'sawtooth', 5.98, 0.06 ], [ 'triangle', 8.03, 0.06 ] ].map( ( [ type, ratio, level ] ) => {

				const osc = c.createOscillator(), g = c.createGain();
				osc.type = type; osc.frequency.value = 150 * ratio; g.gain.value = level;
				osc.connect( g ).connect( sum ); osc.start();
				return { osc, ratio };

			} );

			// Coil whine: quiet, high, present even at a standstill; blends into the whirr when driving
			const coil = c.createGain(), flutter = c.createGain(), slow = this.loop( this.noise ), lp = c.createBiquadFilter();
			coil.gain.value = 0; coil.connect( this.master );
			lp.type = 'lowpass'; lp.frequency.value = 9; flutter.gain.value = 260;
			slow.connect( lp ).connect( flutter );
			this.coilGain = coil;
			for ( const [ type, ratio, level ] of [ [ 'triangle', 1, 0.6 ], [ 'sine', 1.335, 0.35 ], [ 'sine', 2.67, 0.2 ] ] ) {

				const osc = c.createOscillator(), g = c.createGain();
				osc.type = type; osc.frequency.value = 2900 * ratio; g.gain.value = level;
				flutter.connect( osc.frequency );
				osc.connect( g ).connect( coil ); osc.start();
				this.whine.push( { osc, ratio, coil: true } );

			}

			this.whine.push( { osc: slow } );
			return;

		}

		this.motor = MOTORS[ spec.type ];
		if ( this.motor ) {

			// From a recording: brings its own exhaust along, so past distortion and resonances
			this.engine = this.loop( motorLoop( this.ctx, this.motor ) );
			this.engine.connect( this.port = this.ctx.createGain() ).connect( motorColour( this.ctx, this.motor ) ).connect( this.muffler );
			// The ones it idles and coasts with, in step with the first; combust fades from one to the other.
			// Past the muffler, it would swallow the valves
			const more = ( M ) => {

				if ( ! M ) return null;
				const engine = this.loop( motorLoop( this.ctx, M ) ), port = this.ctx.createGain();
				port.gain.value = 0; engine.connect( port ).connect( motorColour( this.ctx, M ) ).connect( this.engineGain );
				return { engine, port };

			};
			this.lump = more( this.motor.idle ); this.coast = more( this.motor.coast );

		} else this.engine = this.loop( firingLoop( this.ctx, FIRING[ spec.type ] ) );
		if ( this.motor ) { /* connected already */ } else if ( FIRING[ spec.type ].knock ) {

			const split = this.ctx.createChannelSplitter( 2 );
			this.engine.connect( split ); split.connect( this.drive, 0 ); split.connect( this.block, 1 );

		} else if ( FIRING[ spec.type ].brap ) {

			// Both ways of running at once, combust fades from one to the other
			const split = this.ctx.createChannelSplitter( 2 );
			this.engine.connect( split );
			this.gait = [ 0, 1 ].map( ( ch ) => { const g = this.ctx.createGain(); g.gain.value = ch; split.connect( g, ch ); g.connect( this.drive ); return g; } );

		} else this.engine.connect( this.drive );
		this.body[ 0 ].frequency.value = 128 * spec.tone;
		this.body[ 1 ].frequency.value = 340 * spec.tone;
		this.edge.gain.value = spec.rasp || 0;
		if ( spec.blower ) this.screw = this.supercharger();
		if (spec.spool) this.spool = this.turbos();

	}

	// tones -> growl of the shaft -> bite -> filters; air rushing through it on top
	supercharger() {

		const c = this.ctx, node = ( type, f, q ) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, gain = ( v ) => { const g = c.createGain(); g.gain.value = v; return g; };
		const sum = gain( 0.85 ), depth = gain( 0.22 ), bite = c.createWaveShaper(), ring = node( 'peaking', 2400, 1.4 ), bright = node( 'lowpass', 3000, 0.6 ), out = gain( 0 ), air = node( 'bandpass', 1500, 2.5 );
		bite.curve = Float32Array.from( { length: 513 }, ( _, i ) => Math.tanh( ( i / 256 - 1 ) * 1.8 ) * 0.7 ); bite.oversample = '4x';
		ring.gain.value = 8;
		sum.connect( bite ).connect( ring ).connect( node( 'highpass', 260, 0.7 ) ).connect( bright ).connect( out ).connect( this.master );
		depth.connect( sum.gain );
		const tone = ( type, ratio, level, to ) => { const osc = c.createOscillator(), g = gain( level ); osc.type = type; osc.frequency.value = 100 * ratio; osc.connect( g ).connect( to ); osc.start(); return { osc, ratio }; };
		const tones = SCREW.tones.map( ( [ type, ratio, level ] ) => tone( type, ratio, level, sum ) );
		tones.push( tone( 'triangle', SCREW.shaft / SCREW.mesh, 1, depth ) );
		const rush = this.loop( this.noise ); rush.connect( air ).connect( gain( 0.5 ) ).connect( bright );
		tones.push( { osc: rush } );
		return { tones, bright, air, out };

	}

	// Two turbos: a thin whistle, never quite in tune with each other, and the air they swallow
	turbos() {

		const c = this.ctx, out = c.createGain(), rush = this.loop(this.noise), air = c.createBiquadFilter();
		out.gain.value = 0; out.connect(this.master);
		air.type = 'bandpass'; air.Q.value = 3; rush.connect(air).connect(out);
		const tones = [[1, 0.5], [1.013, 0.4], [2.02, 0.1]].map(([ratio, level]) => { const osc = c.createOscillator(), g = c.createGain(); g.gain.value = level; osc.connect(g).connect(out); osc.start(); return { osc, ratio }; });
		return { tones: [...tones, { osc: rush }], air, out, at: 0 };

	}

	// The ice cream truck's music box, for as long as the nitro burns
	music() {

		const c = this.ctx, notes = [ 0, 4, 7, 12, 11, 7, 9, 5, 7, 4, 5, 2, 4, 7, 2, - 1 ];
		if ( this.next < c.currentTime ) this.next = c.currentTime + 0.02;
		while ( this.next < c.currentTime + 0.12 ) {

			const f = 1046.5 * 2 ** ( notes[ this.step ++ % notes.length ] / 12 ), t = this.next;
			for ( const [ k, v ] of [ [ 1, 0.2 ], [ 3.01, 0.05 ] ] ) {

				const o = c.createOscillator(), g = c.createGain();
				o.type = 'triangle'; o.frequency.value = f * k;
				g.gain.setValueAtTime( v, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + 0.32 );
				o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + 0.34 );

			}

			this.next += 0.15;

		}

	}

	// Siren for as long as the nitro burns: a slow wail that turns into a yelp after two seconds
	siren( on ) {

		const c = this.ctx, t = c.currentTime;
		if ( ! this.wail ) {

			if ( ! on ) return;
			const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
			o.type = 'sawtooth'; lp.type = 'bandpass'; lp.frequency.value = 1100; lp.Q.value = 0.8; g.gain.value = 0;
			o.connect( lp ).connect( g ).connect( this.master ); o.start();
			this.wail = { o, g, since: 0 };

		}

		const W = this.wail;
		if ( on && ! W.on ) W.since = t;
		W.on = on;
		this.set( W.g.gain, on ? 0.2 : 0, on ? 0.04 : 0.12 );
		if ( ! on ) return;
		const u = t - W.since, k = u < 2 ? 0.5 - 0.5 * Math.cos( u * Math.PI ) : ( ( u - 2 ) * 3.2 ) % 1;
		this.set( W.o.frequency, ( 620 + 780 * k ) * this.pitch, 0.02 );

	}

	// Horn when the nitro ignites: the citrus bus plays three notes, the truck blows its air horns, the Ape beeps twice
	horn() {

		const c = this.ctx, notes = this.spec.horn === 'beep' ? [ [ 740, 0, 0.1 ], [ 740, 0.16, 0.16 ] ] : this.spec.horn === 'air' ? [ [ 185, 0, 0.95 ], [ 233.1, 0.03, 0.92 ], [ 277.2, 0.05, 0.9 ] ] : [ [ 277.2, 0, 0.17 ], [ 329.6, 0.19, 0.17 ], [ 440, 0.38, 0.42 ] ];
		for ( const [ f, at, length ] of notes ) for ( const [ k, v ] of [ [ 1, 0.24 ], [ 1.005, 0.18 ], [ 2, 0.09 ] ] ) {

			const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), t = c.currentTime + at;
			o.type = 'sawtooth'; o.frequency.value = f * k; lp.type = 'lowpass'; lp.frequency.value = 1900;
			g.gain.setValueAtTime( 0.0001, t ); g.gain.linearRampToValueAtTime( v, t + 0.025 ); g.gain.setValueAtTime( v, t + length - 0.05 ); g.gain.linearRampToValueAtTime( 0.0001, t + length );
			o.connect( lp ).connect( g ).connect( this.master ); o.start( t ); o.stop( t + length + 0.02 );

		}

	}

	// Nitro: roaring noise, with a hiss on ignition and release
	jet( on, dt ) {

		if ( ! this.jetGain ) {

			const c = this.ctx, s = c.createBufferSource(), lo = c.createBiquadFilter(), hi = c.createBiquadFilter(), g = c.createGain();
			s.buffer = this.noise; s.loop = true;
			lo.type = 'bandpass'; lo.frequency.value = 500; lo.Q.value = 0.6;
			hi.type = 'highshelf'; hi.frequency.value = 2500; hi.gain.value = - 8;
			g.gain.value = 0;
			s.connect( lo ).connect( hi ).connect( g ).connect( this.master );
			s.start();
			this.jetGain = g; this.jetTone = lo;

		}

		if ( on && ! this.jetOn ) { this.burst( this.master, 0.5, 0.25, 5000 ); this.jetHeat = 0; if ( this.spec.horn ) this.horn(); }
		if ( ! on && this.jetOn ) this.burst( this.master, 0.28, 0.4, 7000 );
		this.jetOn = on;
		this.jetHeat = on ? Math.min( 1, ( this.jetHeat || 0 ) + dt * 1.2 ) : 0;
		if ( this.spec.arcs ) {   // lightning: crackles instead of roaring

			this.set( this.jetGain.gain, on ? SOUND.nitro * ( Math.random() < dt * 22 ? 1.5 : 0.12 ) : 0, 0.008 );
			this.set( this.jetTone.frequency, 1800 + Math.random() * 3200, 0.01 );
			return;

		}

		this.set( this.jetGain.gain, on ? SOUND.nitro : 0, on ? 0.04 : 0.1 );
		this.set( this.jetTone.frequency, 450 + ( this.jetHeat || 0 ) * 900, 0.08 );

	}

	// at: from hear
	place( { gain, pan, tone, pitch, right, ahead, near } ) {

		// With speakers at the back nobody has to sound dull to be behind
		if ( room( this.ctx ).on ) { tone /= 0.75 + 0.25 * ahead; spread( right, ahead, near ).forEach( ( v, ch ) => this.set( this.far.ring[ ch ].gain, v, 0.06 ) ); }

		this.set( this.far.gain.gain, gain, 0.06 ); this.set( this.far.pan.pan, pan, 0.06 ); this.set( this.far.tone.frequency, tone, 0.06 );
		this.pitch += ( pitch - this.pitch ) * 0.2;

	}

	set( param, value, tau = 0.03 ) { param.setTargetAtTime( value, this.ctx.currentTime, tau ); }

	burst( to, level, length, freq, delay = 0 ) {

		const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
		s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = freq;
		g.gain.setValueAtTime( level, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + length );
		s.connect( f ).connect( g ).connect( to );
		s.start( t, Math.random() * 1.5, length );

	}

	// Reward: bright two-note chime, higher with every combo level
	chime( step ) {

		const c = this.ctx, scale = [ 0, 2, 4, 7, 9, 12 ], root = 784 * 2 ** ( scale[ Math.min( 5, step - 1 ) ] / 12 );
		for ( const [ k, d, v ] of [ [ 1, 0, 0.16 ], [ 1.498, 0.07, 0.16 ], [ 2, 0.14, 0.12 ] ] ) {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d;
			o.type = 'square'; o.frequency.value = root * k;
			g.gain.setValueAtTime( 0.0001, t ); g.gain.linearRampToValueAtTime( v, t + 0.008 ); g.gain.exponentialRampToValueAtTime( 0.001, t + 0.22 );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + 0.24 );

		}

	}

	// Coin: short double blip, climbing within a row
	coin( n ) {

		const c = this.ctx, root = 988 * 2 ** ( [ 0, 2, 4, 5, 7, 9, 11 ][ n % 7 ] / 12 );
		for ( const [ k, d, l ] of [ [ 1, 0, 0.06 ], [ 1.335, 0.055, 0.2 ] ] ) {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d;
			o.type = 'square'; o.frequency.value = root * k;
			g.gain.setValueAtTime( 0.09, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + l );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + l + 0.02 );

		}

	}

	// Donut: small fanfare, higher with every level
	fanfare( n ) {

		const c = this.ctx, root = 392 * 2 ** ( Math.min( 12, ( n - 1 ) * 2 ) / 12 );
		[ 1, 1.26, 1.498, 2 ].forEach( ( k, i ) => {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.06;
			o.type = 'square'; o.frequency.value = root * k;
			g.gain.setValueAtTime( 0.15, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + ( i === 3 ? 0.4 : 0.12 ) );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + 0.42 );

		} );

	}

	// Scraping along the rail: rough, metallic scratching
	scratch( level ) {

		if ( ! this.scratchGain ) {

			const c = this.ctx, s = this.loop( this.noise ), a = c.createBiquadFilter(), b = c.createBiquadFilter(), g = c.createGain(), rough = c.createGain(), lfo = c.createOscillator();
			a.type = b.type = 'bandpass'; a.frequency.value = 1900; a.Q.value = 3; b.frequency.value = 3700; b.Q.value = 6;
			g.gain.value = 0; rough.gain.value = 0.6; lfo.type = 'sawtooth'; lfo.frequency.value = 43;
			const depth = c.createGain(); depth.gain.value = 0.4;
			lfo.connect( depth ).connect( rough.gain ); lfo.start();
			s.connect( a ).connect( rough ); s.connect( b ).connect( rough );
			rough.connect( g ).connect( this.master );
			this.scratchGain = g;

		}

		this.set( this.scratchGain.gain, level, level ? 0.02 : 0.06 );

	}

	// Pattering rain: a bright hiss and a dull drumming on the roof
	rain( level ) {

		if ( ! level && ! this.rainGain ) return;
		if ( ! this.rainGain ) {

			const c = this.ctx, s = this.loop( this.noise ), hiss = c.createBiquadFilter(), roof = c.createBiquadFilter(), soft = c.createGain(), g = this.rainGain = c.createGain();
			hiss.type = 'highpass'; hiss.frequency.value = 3200; roof.type = 'bandpass'; roof.frequency.value = 420; roof.Q.value = 0.6;
			soft.gain.value = 0.35; g.gain.value = 0;
			s.connect( hiss ).connect( soft ).connect( g ); s.connect( roof ).connect( g );
			g.connect( this.master );
			this.wrap = c.createGain(); this.wrap.gain.value = 0; g.connect( this.wrap ).connect( room( c ).back );   // around the listener, past the mix in front
			this.setMuted( this.muted );

		}

		this.set( this.rainGain.gain, level * SOUND.rain, 0.3 );

	}

	crash( power, block ) {

		this.burst( this.master, 0.4 + power * 0.7, 0.16 + power * 0.15, block ? 1400 : 2600 );
		this.burst( this.master, 0.25 * power, 0.35, 6000, 0.03 );
		this.thump( 0.4 + power * 0.6 );

	}

	// Tram: wheels on steel, the whine of its motors. h: see hear, null = none close by
	tram( h, v ) {

		if ( ! h && ! this.rails ) return;
		const c = this.ctx, t = c.currentTime;
		if ( ! this.rails ) {

			const node = ( type, f, q ) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, level = ( g ) => { const n = c.createGain(); n.gain.value = g; return n; };
			const r = this.rails = { out: level( 0 ), pan: c.createStereoPanner(), roll: level( 0 ), song: level( 0 ), motor: c.createOscillator(), low: node( 'lowpass', 240, 0.8 ) };
			r.motor.type = 'triangle'; r.motor.start();
			this.loop( this.noise ).connect( r.low ).connect( r.roll ).connect( r.out );
			r.motor.connect( r.song ).connect( r.out ); r.out.connect( r.pan ).connect( this.master );

		}

		const r = this.rails;
		r.out.gain.setTargetAtTime( h ? h.gain : 0, t, 0.12 );
		if ( ! h ) return;
		r.pan.pan.setTargetAtTime( Math.max( - 1, Math.min( 1, h.pan ) ), t, 0.08 );
		r.roll.gain.setTargetAtTime( Math.min( 1, v / 9 ) * 1.1, t, 0.1 ); r.low.frequency.setTargetAtTime( 120 + v * 22, t, 0.1 );
		r.song.gain.setTargetAtTime( v > 0.3 ? 0.06 : 0, t, 0.1 ); r.motor.frequency.setTargetAtTime( ( 90 + v * 48 ) * h.pitch, t, 0.08 );

	}

	// Helicopter: chopped wind and a faint turbine. h: see hear, null = none
	rotor( h ) {

		if ( ! h && ! this.blades ) return;
		const c = this.ctx, t = c.currentTime;
		if ( ! this.blades ) {

			const level = ( g ) => { const n = c.createGain(); n.gain.value = g; return n; }, low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
			const r = this.blades = { out: level( 0 ), pan: c.createStereoPanner(), chop: level( 0.5 ), beat: c.createOscillator(), whine: c.createOscillator(), low };
			const deep = level( 0.5 ), thin = level( 0.018 );
			r.beat.type = 'sawtooth'; r.beat.frequency.value = 13; r.beat.start(); r.beat.connect( deep ).connect( r.chop.gain );   // every blade is a blow of its own
			r.whine.type = 'triangle'; r.whine.frequency.value = 1150; r.whine.start(); r.whine.connect( thin ).connect( r.out );
			this.loop( this.noise ).connect( low ).connect( r.chop ).connect( r.out ); r.out.connect( r.pan ).connect( this.master );

		}

		const r = this.blades;
		r.out.gain.setTargetAtTime( h ? h.gain : 0, t, 0.15 );
		if ( ! h ) return;
		r.pan.pan.setTargetAtTime( Math.max( - 1, Math.min( 1, h.pan ) ), t, 0.1 );
		r.beat.frequency.setTargetAtTime( 13 * h.pitch, t, 0.1 ); r.whine.frequency.setTargetAtTime( 1150 * h.pitch, t, 0.1 );
		r.low.frequency.setTargetAtTime( 180 + 420 * h.gain, t, 0.15 );

	}

	// Bell of a tram, twice
	gong() {

		const c = this.ctx;
		for ( const at of [ 0, 0.22 ] ) for ( const [ f, k, long ] of [ [ 880, 0.12, 0.7 ], [ 2380, 0.07, 0.4 ], [ 4100, 0.03, 0.2 ] ] ) {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
			o.frequency.value = f; g.gain.setValueAtTime( 0, c.currentTime ); g.gain.setValueAtTime( k, t ); g.gain.exponentialRampToValueAtTime( 0.0005, t + long );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + long );

		}

	}

	// A hollow post that gets hit: a few high partials that do not fit together
	ding( pace ) {

		const c = this.ctx, t = c.currentTime, loud = Math.min( 0.16, 0.05 + pace * 0.004 );
		for ( const [ f, k, long ] of [ [ 415, 1, 0.9 ], [ 1130, 0.7, 0.6 ], [ 2210, 0.45, 0.35 ], [ 3650, 0.3, 0.2 ] ] ) {

			const o = c.createOscillator(), g = c.createGain();
			o.frequency.value = f * ( 0.96 + Math.random() * 0.08 );
			g.gain.setValueAtTime( loud * k, t ); g.gain.exponentialRampToValueAtTime( 0.0005, t + long );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + long );

		}

	}

	// Something precious is close by: three tiny bells, louder and higher the closer (near from 0 to 1)
	jingle( near ) {

		const c = this.ctx, loud = 0.012 + 0.06 * near;
		for ( const [ i, f ] of [ 1568, 2093, 2637 ].entries() ) {

			const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.055;
			o.frequency.value = f * ( 1 + near * 0.12 ); g.gain.setValueAtTime( 0.0001, c.currentTime ); g.gain.setValueAtTime( loud, t ); g.gain.exponentialRampToValueAtTime( 0.0003, t + 0.32 );
			o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + 0.34 );

		}

	}

	// One tick per full second of drifting, climbing the scale
	tick( n ) {

		const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
		o.type = 'square'; o.frequency.value = 523 * 2 ** ( [ 0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24 ][ Math.min( 10, n - 1 ) ] / 12 );
		g.gain.setValueAtTime( 0.14, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + 0.09 );
		o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + 0.1 );

	}

	shutter() { this.burst( this.master, 0.6, 0.05, 6000 ); this.burst( this.master, 0.4, 0.07, 3500, 0.09 ); }

	// Dull thud on landing
	thump( power ) {

		const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
		o.frequency.setValueAtTime( 130, t ); o.frequency.exponentialRampToValueAtTime( 38, t + 0.18 );
		g.gain.setValueAtTime( 0.55 * power, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + 0.28 );
		o.connect( g ).connect( this.master );
		o.start( t ); o.stop( t + 0.3 );
		this.burst( this.master, 0.3 * power, 0.12, 900 );

	}

	// The gate of the workshop rattles down with a bang, or up again
	rollgate( down ) { for ( let i = 0; i < 9; i ++ ) this.burst( this.master, 0.2, 0.05, down ? 2600 - i * 130 : 1500 + i * 130, i * ( down ? 0.03 : 0.06 ) ); if ( down ) { this.burst( this.master, 0.6, 0.25, 700, 0.28 ); this.slide( 'sine', 120, 40, 0.25, 0.5, 0.28 ); } }

	// Weapons (arms.js): something wet, a missile taking off, the alarm of whoever it is after, and the bang
	splat() { this.burst( this.master, 0.5, 0.12, 700 ); this.burst( this.master, 0.35, 0.3, 380, 0.07 ); this.slide( 'sine', 420, 90, 0.22, 0.22 ); }
	fizz( hot ) { this.burst( this.master, hot ? 0.5 : 0.35, hot ? 0.9 : 0.6, 5200 ); this.slide( 'sawtooth', 180, hot ? 1500 : 900, hot ? 0.55 : 0.4, 0.09 ); this.slide( 'square', 700, hot ? 2400 : 1600, 0.25, 0.05, 0.05 ); }   // sherbet strip
	// A fog candle: a pop, then a long hiss that dies down
	hiss( length ) { this.burst( this.master, 0.5, 0.08, 1800 ); this.burst( this.master, 0.3, length, 6500, 0.05 ); this.burst( this.master, 0.22, length * 0.8, 1300, 0.05 ); }
	launch() { this.burst( this.master, 0.6, 1.1, 1500 ); this.burst( this.master, 0.4, 1.4, 420, 0.1 ); this.slide( 'sawtooth', 110, 700, 1.1, 0.07 ); }
	alarm( last ) { for ( let i = 0; i < ( last ? 5 : 3 ); i ++ ) this.slide( 'square', last ? 1250 : 880, last ? 1250 : 700, last ? 0.07 : 0.16, 0.11, i * ( last ? 0.12 : 0.24 ) ); }
	boom( power ) { this.burst( this.master, 1.1 * power, 0.9, 520 ); this.burst( this.master, 0.7 * power, 0.25, 3000 ); this.slide( 'sine', 95, 26, 0.8, 0.8 * power ); }
// 'chopper' hits the ground, 'cop' blown up, 'fireworks': a missile without a target
	blast( what, power = 1 ) { replay( this.ctx, this.master, this.noise, BLASTS[ what ], this.ctx.currentTime, 1, SOUND[ what ] * power ); }

	splash( power ) { this.burst( this.master, 0.35 + 0.6 * power, 0.5, 2400 ); this.burst( this.master, 0.5 * power, 0.9, 900, 0.05 ); this.slide( 'sine', 300, 110, 0.18, 0.2 * power, 0.03 ); }

	// One note that glides from one pitch to another
	slide( type, from, to, length, level, delay = 0 ) {

		const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
		o.type = type; o.frequency.setValueAtTime( from, t ); o.frequency.exponentialRampToValueAtTime( to, t + length );
		g.gain.setValueAtTime( level, t ); g.gain.exponentialRampToValueAtTime( 0.001, t + length );
		o.connect( g ).connect( this.master ); o.start( t ); o.stop( t + length + 0.02 );

	}

	setMuted( m ) {

		const v = m ? 0 : this.volume ?? SOUND.volume;
		this.muted = m;
		this.set( this.master.gain, v );
		if ( this.wrap ) this.set( this.wrap.gain, v * SURROUND.rain[ 0 ] );

	}

	update( dt, car, input ) {

		this.jet( car.boost && ! this.spec.kickdown, dt );
		if ( car.boost && this.spec.jingle ) this.music();
		if ( this.spec.siren ) this.siren( !! car.boost || car.siren === true );
		const S = { ...SOUND, ...this.spec }, gas = car.boost ? 1 : Math.max( 0, input.z ), v = car.speed / 20;

		if ( this.spec.type === 'turbine' ) this.turbine( dt, car );
		else if ( this.whine ) this.electric( car, gas, v ); else this.combust( dt, car, gas, v, S );
		this.tyres( car, v, S );
		if ( car.orgone || this.free ) this.orgone( !! car.orgone );

	}

	// Free energy (orgone.js): a deep hum that swells, a few tones that nearly agree
	orgone( on ) {

		if ( ! this.free ) {

			const c = this.ctx, out = c.createGain(), slow = c.createOscillator(), depth = c.createGain(), sum = c.createGain();
			out.gain.value = 0; sum.gain.value = 0.6; depth.gain.value = 0.4; slow.frequency.value = ORGONE.beat;
			slow.connect( depth ).connect( sum.gain ); slow.start();
			for ( const [ type, f, level ] of [ [ 'sine', 55, 1 ], [ 'triangle', 110, 0.7 ], [ 'triangle', 110.8, 0.7 ], [ 'sine', 165.4, 0.4 ], [ 'sine', 440, 0.1 ], [ 'sine', 441.7, 0.1 ] ] ) {

				const o = c.createOscillator(), g = c.createGain();
				o.type = type; o.frequency.value = f; g.gain.value = level;
				o.connect( g ).connect( sum ); o.start();

			}
			sum.connect( out ).connect( this.master );
			this.free = out;

		}
		this.set( this.free.gain, on ? 0.09 : 0, on ? 1.2 : 0.3 );

	}

	// Follows the engine speed, not the car: it howls before the car gets going and dies away slowly
	turbine( dt, car ) {

		const n = car.spool || 0, l = this.spec.level * SOUND.engine, hot = car.boost ? 1 : 0;
		for ( const w of this.whine ) if ( w.ratio ) this.set( w.osc.frequency, ( 700 + 2100 * n ** 0.8 ) * w.ratio * this.pitch, 0.05 );
		this.set( this.whineGain.gain, l * ( 0.07 + 0.12 * n ), 0.06 );
		this.set( this.roar.b.frequency, ( 260 + 1300 * n * n + hot * 400 ) * this.pitch, 0.08 );
		this.set( this.roar.g.gain, l * ( 0.2 + 1.1 * n + hot * 0.1 ), 0.08 );
		this.set( this.rumble.g.gain, l * ( 0.5 + 3 * n + hot * 0.4 ), 0.08 );
		this.set( this.hiss.g.gain, l * ( 0.05 + 0.2 * n ), 0.08 );
		if ( hot && Math.random() < dt * 14 ) this.burst( this.master, 0.06 + Math.random() * 0.1, 0.05, 500 + Math.random() * 700 );   // crackle

	}

	electric( car, gas, v ) {

		const { tune = 1, calm } = this.spec;   // calm: a road car that hums, insulated
		const f = ( 340 + 760 * v ** 0.95 + ( car.grounded ? 0 : gas * 250 ) ) * tune;
		const coil = 2900 + this.load * 450 + Math.min( 1.5, v ) * 1500;
		for ( const w of this.whine ) if ( w.ratio ) this.set( w.osc.frequency, ( w.coil ? coil : f ) * w.ratio * this.pitch, 0.05 );
		this.set( this.coilGain.gain, this.spec.level * ( calm ? 0.004 : 0.022 + this.load * 0.012 ), 0.08 );
		this.load += ( gas - this.load ) * 0.12;
		this.set( this.whineAir.frequency, Math.min( 9000, 1800 + f * 3.2 ), 0.08 );
		this.set( this.whineSoft.frequency, Math.min( 15000, calm ? 900 + f * 1.6 + this.load * 2200 : 2600 + f * 6 + this.load * 3500 ), 0.08 );   // brighter under load
		this.set( this.whineGain.gain, this.spec.level * Math.min( 1, v * 2 ) * ( 0.1 + this.load * 0.13 ), 0.06 );

	}

	combust( dt, car, gas, v, S ) {

		// Automatic gearbox. On four wheels there is a real one, see chassis.js
		const top = S.gears[ this.gear ], real = car.chassis;
		if ( real ) { if ( real.gear !== this.gear ) this.shift = S.shift || 0.16; this.gear = real.gear; }
		else if ( car.grounded && v > top * 0.96 && this.gear < S.gears.length - 1 ) { this.gear ++; this.shift = S.shift || 0.16; }
		else if ( this.gear && v < S.gears[ this.gear - 1 ] * 0.72 ) { this.gear --; this.shift = 0.08; }
		// Kickdown instead of nitro: the gearbox drops a gear and the engine revs up, no hiss
		const kick = S.kickdown && car.boost ? 1 : 0;
		if ( S.kickdown && kick !== ( this.kick || 0 ) ) { this.kick = kick; this.shift = 0.14; }
		this.shift = Math.max( 0, this.shift - dt );

		let target = S.idle + ( S.redline - S.idle ) * clamp( v / S.gears[ this.gear ] * ( 1 + kick * 0.35 ), 0, 1.05 + kick * 0.05 );
		target = Math.max( target, S.idle + gas * ( S.redline - S.idle ) * 0.33 );
		if ( ! car.grounded && gas ) target = S.redline * 1.1;      // wheels spin freely in the air
		target += Math.min( 1, Math.abs( car.skid ) ) * gas * 500;   // and a little while sliding
		if ( real ) target = S.idle + ( real.rpm - real.spec.idle ) / ( real.spec.redline * 1.03 - real.spec.idle ) * ( S.redline - S.idle );
		this.rpm += ( target - this.rpm ) * ( 1 - Math.exp( - ( S.revs || 9 ) * dt ) );

		const before = this.load;
		this.load += ( gas * ( this.shift ? 0.25 : 1 ) - this.load ) * ( 1 - Math.exp( - 14 * dt ) );
		const r = clamp( ( this.rpm - S.idle ) / ( S.redline - S.idle ) ), l = this.load;
		this.set( this.engine.playbackRate, this.motor ? motorRate( this.ctx, this.rpm * this.pitch ) : this.rpm / BASE_RPM * this.pitch );
		if ( this.port ) {

			// The cycle is as loud at any revs, a real one is not
			const M = this.motor, slow = this.lump ? clamp( ( M.idle.until[ 1 ] - this.rpm ) / ( M.idle.until[ 1 ] - M.idle.until[ 0 ] ) ) : 0;
			const loud = MOTOR * ( 0.05 + 0.95 * this.rpm / ( M.full || M.rpm ) ) * Math.sqrt( 1 - slow ), off = this.coast ? 1 - clamp( l / M.coast.until ) : 0;
			this.set( this.port.gain, loud * Math.sqrt( 1 - off ) );
			if ( this.coast ) { this.set( this.coast.engine.playbackRate, motorRate( this.ctx, this.rpm * this.pitch, M.coast ) ); this.set( this.coast.port.gain, loud * M.coast.level * Math.sqrt( off ) ); }
			if ( this.lump ) { this.set( this.lump.engine.playbackRate, motorRate( this.ctx, this.rpm * this.pitch, M.idle ) ); this.set( this.lump.port.gain, MOTOR * M.idle.level * Math.sqrt( slow ) ); }

		}
		this.set( this.drive.gain, 0.7 + l * 0.6 + r * 0.2 );
		this.set( this.exhaust.frequency, S.tone * ( 55 + r * 38 ) );
		this.set( this.muffler.frequency, Math.min( 9000, S.tone * ( this.motor?.open || 1 ) * ( 650 + r * 650 + l * ( 750 + r * 1100 ) ) ) );
		this.set( this.engineGain.gain, S.engine * S.level * ( 0.3 + l * 0.3 + r * 0.1 ) * ( 1 + kick * 0.25 ) * this.stutter( dt, l ), S.stutter ? 0.012 : undefined );

		// A rotary smooths out as the revs rise, under load a little sooner
		if ( this.gait ) { const lame = clamp( ( 3400 - l * 900 - this.rpm ) / 1500 ); this.set( this.gait[ 0 ].gain, 1 - lame, 0.05 ); this.set( this.gait[ 1 ].gain, lame * 3.4, 0.05 ); }

		// Knocks at idle and even harder under load; coasting burns no fuel and goes quiet
		if ( S.knock ) this.set( this.knock.gain, S.engine * S.level * S.knock * ( gas < 0.1 && r > 0.25 ? 0.12 : 0.6 + l * 2 ), 0.05 );

		// Supercharger: silent at idle, fades in between `from` and `full` rpm, screams under load; off the throttle the bypass opens and it is gone
		if ( this.screw ) {

			const { tones, bright, air, out } = this.screw, f = this.rpm / 60 * SCREW.mesh * this.pitch, on = clamp( ( this.rpm - SCREW.from ) / ( SCREW.full - SCREW.from ) );
			for ( const w of tones ) if ( w.ratio ) this.set( w.osc.frequency, f * w.ratio, 0.03 );
			this.set( air.frequency, Math.min( 9000, f * 2 ), 0.05 );
			this.set( bright.frequency, 2200 + r * 3500 + l * 4500, 0.05 );
			this.set( out.gain, S.engine * S.level * S.blower * on * ( 0.07 + 0.09 * r * r + l * l * ( 0.06 + 0.5 * r ** 1.2 ) ), l > gas + 0.1 ? 0.12 : 0.05 );
			if ( gas < 0.1 && before > 0.6 && r > 0.3 && this.overrun <= 0 ) this.burst( this.master, 0.22, 0.16, 3800 );

		}

		// Turbos: need a moment to spin up, by load and revs, and are faster to let go
		if (this.spool) {

			const T = this.spool, want = l * Math.sqrt(r);
			T.at += (want - T.at) * (1 - Math.exp(-dt * (want > T.at ? TURBO.up : TURBO.down)));
			const f = TURBO.tone[0] + (TURBO.tone[1] - TURBO.tone[0]) * T.at;
			for (const w of T.tones) if (w.ratio) this.set(w.osc.frequency, f * w.ratio, 0.03);
			this.set(T.air.frequency, f * 0.7, 0.05);
			this.set(T.out.gain, S.engine * S.level * S.spool * TURBO.loud * T.at * T.at, 0.05);

		}

		// Overrun burble: irregular backfires after lifting off the throttle
		if ( S.turbo && gas < 0.1 && before > 0.6 && r > 0.3 && this.overrun <= 0 ) { this.burst( this.master, 0.3, 0.22, 5200 ); this.burst( this.master, 0.16, 0.12, 3000, 0.1 ); }   // wastegate
		if ( gas < 0.1 && before > 0.6 && r > 0.3 ) this.overrun = 0.8 + r * 1;
		if ( gas > 0.1 ) this.overrun = 0;
		if ( this.overrun > 0 && S.pops ) {

			this.overrun -= dt;
			if ( Math.random() < dt * 24 ) {

				const bang = 1 + Math.random() * 2;
				this.burst( this.exhaust, S.pops * bang, 0.05 + Math.random() * 0.06, 350 + Math.random() * 700 );
				if ( S.spit && bang > 2.1 ) { car.spit = 0.75; this.burst( this.master, 0.18, 0.05, 4200 ); }   // the big ones with a flame, see pose in view.js

			}

		}

	}

	// Two-stroke without load: too little fresh gas gets in, so it skips a beat every now and then. 1 = fires
	stutter( dt, load ) {

		if ( ! this.spec.stutter ) return 1;
		if ( ( this.skip = ( this.skip || 0 ) - dt ) < - 0.05 && load < 0.25 && Math.random() < dt * 16 ) this.skip = 0.03 + Math.random() * 0.06;
		return this.skip > 0 ? 1 - this.spec.stutter : 1;

	}

	tyres( car, v, S ) {

		const spin = car.chassis ? clamp( ( car.chassis.slide - 1.3 ) / 3 ) * 0.8 : 0;   // also wheels that spin or slide straight on
		const slide = car.grounded && ( car.speed > 4 || spin ) ? Math.max( spin, clamp( ( Math.abs( car.skid ) - S.squealFrom ) / ( S.squealFull - S.squealFrom ) ) ) * ( car.snowy ? 0.15 : car.wet ? 0.45 : 1 ) : 0;   // wet tyres hardly squeal, on snow even less
		this.set( this.squeal.gain, S.squeal * slide ** 0.8 * clamp( car.speed / 10, 0.3 ), slide ? 0.05 : 0.08 );
		const pitch = 930 + slide * 330 + Math.min( 1, v ) * 200;
		for ( const t of this.tones ) { this.set( t.osc.frequency, pitch * t.ratio, 0.06 ); this.set( t.band.frequency, pitch * t.ratio, 0.06 ); }

	}

}
