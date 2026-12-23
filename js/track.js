// Streckendaten und Geometrie. Bewusst ohne Three.js und ohne Physik,
// damit Editor und Generator später dasselbe Format benutzen können.
//
// corners: [x, z, radius, höhe]  Eckpunkte in Fahrtrichtung, mit dem Radius
//          ausgerundet. Die Höhe (Standard 0) verläuft dazwischen weich.
// open:    true = Bergrennen von A nach B statt Rundkurs. Erste und letzte Ecke
//          sind dann die Enden; dazu finish und splits (Zwischenzeiten).
// rails:   nur bei offenen Strecken: Ecken mit Leitplanke außen. Sonst Abgrund!
// mountain: Form des Bergs, an den sich die Straße schmiegt.
// features: Höhenprofil auf den Geraden. leg i ist die Gerade VOR Ecke i,
//          at (0..1) die Position der Mitte bzw. bei Schanzen der Kante.
//          dip = Senke; sie gräbt sich samt Gelände in den Berg.
// arenas:  Donut-Plätze, sehr breite Abschnitte mit Leitplanken (siehe style.js),
//          rock = Radius des Felsens in der Mitte, outer = Außenradius des Donuts,
//          ease = Länge der Übergänge, icing = Farbe des Zuckergusses.
// practice: Übungsstrecke. Die Donut-Uhr startet mit jeder Serie neu, dafür zählt
//          je Platz und Runde nur die beste Serie.
// widths:  Abschnitte mit anderer Breite, length = Länge samt weicher Übergänge.
// chicanes: count Blöcke abwechselnd von links und rechts, gap = freie Durchfahrt.
export const TRACKS = {
	zuckerschleife: {
		name: 'Zuckerschleife',
		text: 'Schneller Rundkurs mit Schanze und Haarnadel',
		medals: [ 45, 49, 56 ],   // Gold, Silber, Bronze in Sekunden
		width: 10,
		start: { leg: 0, at: 0.2 },
		traps: [ { leg: 0, at: 0.93 }, { leg: 8, at: 0.94 } ],   // Blitzer
		corners: [
			[ 95, 0, 28 ],     // schnelle Rechts
			[ 95, 72, 15 ],    // mittlere Rechts
			[ 40, 72, 12 ],    // enge Rechts
			[ 40, 34, 11 ],    // enge Links
			[ - 26, 34, 8 ],   // Haarnadel, Teil 1
			[ - 26, 50, 8 ],   // Haarnadel, Teil 2
			[ 6, 50, 10 ],
			[ 6, 108, 16 ],
			[ - 95, 96, 38 ],  // langer Bogen
			[ - 95, 0, 30 ],
		],
		features: [
			{ type: 'ramp', leg: 0, at: 0.52, height: 2.1, length: 10 },
			{ type: 'hill', leg: 4, at: 0.45, height: 1.8, length: 22 },
			{ type: 'hill', leg: 8, at: 0.28, height: 1.5, length: 14 },
			{ type: 'hill', leg: 8, at: 0.7, height: 1.5, length: 14 },
		],
	},
	eisgipfel: {
		name: 'Eisgipfel',
		text: 'Bergrennen mit Abgründen, Senken und Schikanen',
		medals: [ 148, 165, 195 ],
		rev: 5,   // bei Streckenänderungen erhöhen: alte Bestzeiten gelten dann nicht mehr
		open: true,
		width: 9.5,
		start: { leg: 1, at: 0.08 },
		splits: [ { leg: 9, at: 0.1 }, { leg: 17, at: 0.5 }, { leg: 26, at: 0.5 }, { leg: 31, at: 0.2 }, { leg: 41, at: 0.05 } ],
		finish: { leg: 44, at: 0.78 },
		traps: [ { leg: 11, at: 0.46 }, { leg: 27, at: 0.47 }, { leg: 39, at: 0.5 }, { leg: 42, at: 0.05 } ],   // Blitzer
		corners: [
			[ - 115, - 60, 0, 0 ],   // Start im Lutscherwald
			[ 70, - 62, 16, 6 ],
			[ 70, - 24, 16, 11 ],
			[ 30, - 26, 17, 14 ],   // S-Kurve im Lutscherwald
			[ 13.75, - 4, 17, 17 ],
			[ - 17.5, - 4, 17, 20 ],
			[ - 33.75, - 26, 17, 23 ],
			[ - 86.25, - 22, 11, 30 ],   // Haarnadel
			[ - 86.25, 6, 11, 33 ],
			[ - 50, 10, 30, 38 ],
			[ - 10, 26, 30, 45 ],
			[ 83.75, 30, 10, 57 ],   // große Senke, dann Haarnadel ohne Leitplanke
			[ 83.75, 54, 10, 60.5 ],
			[ 43.75, 54, 18, 66 ],   // S-Kurve im Minzeis
			[ 27.5, 77, 18, 72 ],
			[ - 3.75, 77, 18, 77 ],
			[ - 20, 56, 18, 82 ],
			[ - 38, 57, 8, 85 ],   // Bushaltestellen-Schikane: kurz raus und wieder rein
			[ - 45, 66, 8, 86.5 ],
			[ - 60, 66, 8, 88 ],
			[ - 67, 59, 8, 89 ],
			[ - 86, 60, 10, 92 ],   // Haarnadel
			[ - 86, 84, 10, 95.5 ],
			[ - 50, 88, 25, 100 ],
			[ - 20, 104, 25, 107 ],
			[ 83.75, 108, 10, 147 ],   // Steilwand, oben keine Leitplanke
			[ 83.75, 133, 10, 150 ],
			[ - 10, 130, 20, 157 ],   // zweite Senke
			[ - 30, 151, 20, 162 ],
			[ - 83.75, 147, 11, 171 ],   // Haarnadel
			[ - 83.75, 173, 11, 175 ],
			[ - 43.75, 173, 17, 180 ],   // S-Kurve im Schnee
			[ - 27.5, 194, 17, 185 ],
			[ 3.75, 194, 17, 190 ],
			[ 20, 173, 17, 195 ],
			[ 76.25, 173, 14, 205 ],
			[ 76.25, 217, 14, 212 ],
			[ 58, 217, 10, 212.5 ],    // Donut-Platz: eben, deshalb zwei Punkte gleicher Höhe
			[ 8, 217, 10, 212.5 ],
			[ - 62, 217, 16, 224 ],    // Vorgipfel
			[ - 62, 252, 16, 226 ],
			[ 22, 258, 70, 205 ],      // langes Gefälle
			[ 135, 250, 15, 176 ],     // Schikane, dann enge Kehre im Tal
			[ 135, 287, 15, 179 ],
			[ - 62, 287, 0, 242 ],     // Schlussanstieg zum Gipfel
		],
		rails: [ 1, 2, 7, 8, 17, 18, 19, 20, 21, 22, 29, 30, 42 ],
		features: [
			{ type: 'ramp', leg: 1, at: 0.35, height: 1.8, length: 10 },
			{ type: 'dip', leg: 11, at: 0.4, height: 8, length: 60 },
			{ type: 'dip', leg: 27, at: 0.42, height: 9, length: 62 },
			{ type: 'hill', leg: 35, at: 0.5, height: 1.3, length: 16 },
			{ type: 'dip', leg: 39, at: 0.5, height: 6, length: 46 },
			{ type: 'hill', leg: 41, at: 0.45, height: 1.6, length: 20 },
		],
		chicanes: [
			{ leg: 1, at: 0.76, count: 3, spacing: 19, gap: 6 },
			{ leg: 25, at: 0.42, count: 3, spacing: 20, gap: 6.2 },
			{ leg: 42, at: 0.68, count: 3, spacing: 21, gap: 6.2 },   // am Ende des Gefälles
		],
		widths: [
			{ leg: 1, at: 0.76, width: 13, length: 78 },     // Platz für die Schikane
			{ leg: 11, at: 0.42, width: 6.4, length: 64 },   // Nadelöhr in der Senke
			{ leg: 12, at: 0.5, width: 13, length: 54 },     // breite Haarnadel
			{ leg: 25, at: 0.42, width: 13.5, length: 84 },
			{ leg: 27, at: 0.42, width: 13, length: 70 },    // Schanzentisch nach der zweiten Senke
			{ leg: 33, at: 0.5, width: 6.6, length: 74 },    // schmales S im Schnee
			{ leg: 42, at: 0.68, width: 13.5, length: 90 },
			{ leg: 44, at: 0.84, width: 14, length: 90 },    // Zielplateau
		],
		arenas: [ { leg: 38, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 } ],
		mountain: { height: 244, z0: - 40, z1: 290, side: [ 92, 150 ], back: [ 308, 380 ] },
	},
	kringelschule: {
		name: 'Kringelschule',
		text: 'Kurze Übungsrunde mit drei Donut-Plätzen: klein, mittel, riesig',
		medals: [ 22.5, 24.5, 28 ],
		practice: true,
		width: 10,
		start: { leg: 0, at: 0.14 },
		corners: [
			[ 124, 0, 13 ],
			[ 62, 108, 13 ],
			[ 0, 0, 13 ],
		],
		features: [],
		arenas: [
			{ leg: 0, at: 0.66, width: 25, length: 44, rock: 1.5, outer: 10, icing: 'lime' },
			{ leg: 1, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 },
			{ leg: 2, at: 0.5, width: 47, length: 74, rock: 5.5, outer: 21, ease: 18, icing: 'blue' },
		],
	},
};

const STEP = 1;
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

export function buildTrack( def ) {

	const n = def.corners.length;
	const half = def.width / 2, open = !! def.open;

	// 1. Ecken ausrunden
	const C = def.corners.map( ( [ x, z, r, h = 0 ], i ) => {

		if ( open && ( i === 0 || i === n - 1 ) ) {

			const [ ax, az ] = def.corners[ i ? i - 1 : 0 ], [ bx, bz ] = def.corners[ i || 1 ];
			const yaw = Math.atan2( bx - ax, bz - az );
			return { x, z, r: 0, h, inYaw: yaw, outYaw: yaw, turn: 0, cut: 0 };

		}

		const [ px, pz ] = def.corners[ ( i + n - 1 ) % n ];
		const [ qx, qz ] = def.corners[ ( i + 1 ) % n ];
		const inYaw = Math.atan2( x - px, z - pz ), outYaw = Math.atan2( qx - x, qz - z );
		const turn = wrap( outYaw - inYaw );
		return { x, z, r, h, inYaw, outYaw, turn, cut: r * Math.tan( Math.abs( turn ) / 2 ) };

	} );

	// 2. Geraden und Bögen aneinanderhängen
	const pieces = [], legs = [], arcs = [], knots = [];
	let s = 0;

	C.forEach( ( c, i ) => {

		if ( open && i === 0 ) { legs.push( { s: 0, len: 0 } ); arcs.push( [ 0, 0 ] ); knots.push( [ 0, c.h ] ); return; }
		const p = C[ ( i + n - 1 ) % n ];
		const len = Math.hypot( c.x - p.x, c.z - p.z ) - p.cut - c.cut;
		if ( len < - 0.01 ) throw new Error( `Gerade ${ i } ist zu kurz für die Radien` );

		const sin = Math.sin( c.inYaw ), cos = Math.cos( c.inYaw );
		legs.push( { s, len } );
		pieces.push( { s, len, x: p.x + sin * p.cut, z: p.z + cos * p.cut, yaw: c.inYaw, k: 0 } );
		s += len;

		const arc = c.r * Math.abs( c.turn );
		arcs.push( [ s, s + arc ] );
		knots.push( [ s + arc / 2, c.h ] );
		if ( ! arc ) return;
		pieces.push( { s, len: arc, x: c.x - sin * c.cut, z: c.z - cos * c.cut, yaw: c.inYaw, k: Math.sign( c.turn ) / c.r } );
		s += arc;

	} );

	const length = s;
	const onLeg = ( { leg, at } ) => legs[ leg ].s + legs[ leg ].len * at;

	const features = def.features.map( ( f ) => {

		const c = onLeg( f );
		return f.type === 'ramp' ? { ...f, s0: c - f.length, s1: c } : { ...f, s0: c - f.length / 2, s1: c + f.length / 2 };

	} );

	// Grundhöhe: monotone kubische Kurve durch die Eckenhöhen, ohne Überschwinger
	const rise = knots.some( ( k ) => k[ 1 ] !== 0 );
	if ( ! open ) { const [ a, b ] = [ knots[ 0 ], knots[ n - 1 ] ]; knots.unshift( [ b[ 0 ] - length, b[ 1 ] ] ); knots.push( [ a[ 0 ] + length, a[ 1 ] ] ); }
	const sec = knots.slice( 1 ).map( ( k, i ) => ( k[ 1 ] - knots[ i ][ 1 ] ) / ( k[ 0 ] - knots[ i ][ 0 ] ) );
	const tan = knots.map( ( _, i ) => {

		const a = sec[ i - 1 ] ?? sec[ i ], b = sec[ i ] ?? a;
		return a * b <= 0 ? 0 : 2 * a * b / ( a + b );

	} );

	const dips = features.filter( ( f ) => f.type === 'dip' ), bumps = features.filter( ( f ) => f.type !== 'dip' );

	function base( s ) {   // [ Höhe, Steigung ] samt Senken

		const r = grade( s );
		for ( const f of dips ) if ( s > f.s0 && s < f.s1 ) {

			const l = f.s1 - f.s0, a = ( s - f.s0 ) / l * Math.PI * 2;
			r[ 0 ] -= f.height * ( 1 - Math.cos( a ) ) / 2;
			r[ 1 ] -= f.height * Math.PI / l * Math.sin( a );

		}

		return r;

	}

	function grade( s ) {

		if ( ! rise ) return [ 0, 0 ];
		let i = 0;
		while ( i < knots.length - 2 && knots[ i + 1 ][ 0 ] < s ) i ++;
		const [ s0, h0 ] = knots[ i ], [ s1, h1 ] = knots[ i + 1 ], l = s1 - s0, u = Math.min( 1, Math.max( 0, ( s - s0 ) / l ) );
		const a = tan[ i ] * l, b = tan[ i + 1 ] * l, d = h0 - h1;
		return [
			h0 + a * u + ( - 3 * d - 2 * a - b ) * u * u + ( 2 * d + a + b ) * u ** 3,
			( a + 2 * ( - 3 * d - 2 * a - b ) * u + 3 * ( 2 * d + a + b ) * u * u ) / l,
		];

	}

	function heightAt( s ) {

		let y = base( s )[ 0 ];
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const u = ( s - f.s0 ) / ( f.s1 - f.s0 );
			y += f.height * ( f.type === 'ramp' ? u ** 1.6 : ( 1 - Math.cos( u * Math.PI * 2 ) ) / 2 );

		}

		return y;

	}

	function slopeAt( s ) {   // exakte Ableitung, damit Schanzenkanten sauber bleiben

		let k = base( s )[ 1 ];
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const l = f.s1 - f.s0, u = ( s - f.s0 ) / l;
			k += f.height / l * ( f.type === 'ramp' ? 1.6 * u ** 0.6 : Math.PI * Math.sin( u * Math.PI * 2 ) );

		}

		return k;

	}

	function at( s ) {

		s = open ? Math.min( length, Math.max( 0, s ) ) : ( ( s % length ) + length ) % length;
		let p = pieces[ 0 ];
		for ( const q of pieces ) if ( q.s <= s ) p = q;
		const d = s - p.s, y = heightAt( s ), b = base( s )[ 0 ];
		if ( p.k === 0 ) return { s, b, x: p.x + Math.sin( p.yaw ) * d, y, z: p.z + Math.cos( p.yaw ) * d, yaw: p.yaw, k: 0 };
		const yaw = p.yaw + p.k * d;
		return { s, b, x: p.x + ( Math.cos( p.yaw ) - Math.cos( yaw ) ) / p.k, y, z: p.z + ( Math.sin( yaw ) - Math.sin( p.yaw ) ) / p.k, yaw, k: p.k };

	}

	// Halbe Fahrbahnbreite an der Stelle s
	const widths = [ ...( def.widths || [] ), ...( def.arenas || [] ) ].map( ( w ) => ( { d: ( w.width - def.width ) / 2, c: onLeg( w ), l: w.length / 2, ease: w.ease || 14 } ) );
	function halfAt( s ) {

		let h = half;
		for ( const w of widths ) {

			const u = Math.min( 1, Math.max( 0, ( w.l - Math.abs( s - w.c ) ) / Math.min( w.ease, w.l ) ) );
			h += w.d * u * u * ( 3 - 2 * u );

		}

		return h;

	}

	// 3. Abtasten. An Schanzenkanten doppelt, damit eine echte Kante entsteht.
	const stops = [];
	const count = Math.round( length / STEP );
	for ( let i = 0; i < count + open; i ++ ) stops.push( i * length / count );
	for ( const f of features ) if ( f.type === 'ramp' ) stops.push( f.s1 - 0.001, f.s1 + 0.02 );
	stops.sort( ( a, b ) => a - b );
	const samples = stops.map( ( s ) => Object.assign( at( s ), { h: halfAt( s ) } ) );

	// Nächste Stelle auf der Mittellinie. hint = letzter Index: nur in der Nähe suchen,
	// damit man an der Haarnadel nicht auf die Nachbarspur springt.
	function locate( x, z, hint = - 1 ) {

		const N = samples.length;
		let best = 0, bd = Infinity;
		const from = hint < 0 ? 0 : hint - 12, to = hint < 0 ? N : hint + 13;
		for ( let j = from; j < to; j ++ ) {

			if ( open && ( j < 0 || j >= N ) ) continue;
			const i = ( j + N ) % N, p = samples[ i ];
			const d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
			if ( d < bd ) { bd = d; best = i; }

		}

		const p = samples[ best ];
		const dx = x - p.x, dz = z - p.z;
		const along = dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw );
		const side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );   // rechts positiv
		const s = open ? Math.min( length, Math.max( 0, p.s + along ) ) : ( p.s + along + length ) % length;
		return { index: best, s, side, half: halfAt( s ), y: heightAt( s ), yaw: p.yaw, slope: slopeAt( s ), road: true };

	}

	// 4. Gelände: an der Straße auf Straßenhöhe, weiter weg die Bergform. Zwischen
	// zwei Serpentinen entsteht so von selbst eine Wand bzw. ein Abhang.
	const smooth = ( a, b, v ) => { const u = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return u * u * ( 3 - 2 * u ); };
	const GROUND = - 0.3, SHOULDER = 2.8, GROUP = 24;

	function mountain( x, z ) {

		const m = def.mountain;
		if ( ! m ) return GROUND;
		const bump = Math.sin( x * 0.09 + z * 0.05 ) * 2.2 + Math.sin( z * 0.13 - x * 0.04 ) * 1.8;
		const f = Math.min( 1, Math.max( 0, ( z - m.z0 ) / ( m.z1 - m.z0 ) ) );
		const k = ( 1 - smooth( ...m.side, Math.abs( x ) + bump * 2 ) ) * ( 1 - smooth( ...m.back, z + bump * 2 ) );
		return GROUND + ( m.height * f + bump * Math.min( 1, f * 6 ) ) * k;

	}

	function terrain( x, z ) {   // [ Höhe, Abstand zum Fahrbahnrand ]

		if ( ! def.mountain ) return [ GROUND, 99 ];
		let w = 1 / 216, h = mountain( x, z ) * w, near = Infinity;
		for ( let g = 0; g < samples.length; g += GROUP ) {

			let bd = Infinity, best = null, at = 0;
			for ( let i = g, e = Math.min( g + GROUP, samples.length ); i < e; i ++ ) {

				const p = samples[ i ], d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
				if ( d < bd ) { bd = d; best = p; at = i; }

			}

			// Nur echte Nahpunkte zählen, nicht das Ende eines Abschnitts,
			// dessen Nachbarabschnitt näher liegt
			const q = samples[ at === g ? g - 1 : at + 1 ];
			if ( q && ( at === g || at === g + GROUP - 1 ) && ( q.x - x ) ** 2 + ( q.z - z ) ** 2 < bd ) continue;

			const dist = Math.sqrt( bd ), d = Math.max( 0.02, dist - best.h - SHOULDER ), k = 1 / d ** 3;
			const along = ( x - best.x ) * Math.sin( best.yaw ) + ( z - best.z ) * Math.cos( best.yaw );
			h += ( base( Math.min( length, Math.max( 0, best.s + Math.max( - 1, Math.min( 1, along ) ) ) ) )[ 0 ] - 0.06 ) * k;
			w += k;
			near = Math.min( near, dist - best.h );

		}

		return [ h / w, near ];

	}

	// Untergrund für die Physik: Fahrbahn oder Gelände. yaw/slope = Richtung und
	// Stärke des steilsten Anstiegs.
	function ground( x, z, hint ) {

		const g = locate( x, z, hint );
		g.roadY = g.y; g.roadYaw = g.yaw;
		if ( ! def.mountain || Math.abs( g.side ) <= g.half + 0.4 ) return g;
		const e = 0.3, y = terrain( x, z )[ 0 ];
		const gx = ( terrain( x + e, z )[ 0 ] - terrain( x - e, z )[ 0 ] ) / ( 2 * e ), gz = ( terrain( x, z + e )[ 0 ] - terrain( x, z - e )[ 0 ] ) / ( 2 * e );
		return Object.assign( g, { road: false, y, yaw: Math.atan2( gx, gz ), slope: Math.min( 4, Math.hypot( gx, gz ) ) } );

	}

	const arenas = ( def.arenas || [] ).map( ( a ) => {

		const s = onLeg( a ), { x, y, z } = at( s );
		return { s, s0: s - a.length / 2, s1: s + a.length / 2, x, y, z, rock: a.rock || 0, outer: a.outer, icing: a.icing || 'pink' };

	} );

	// Schikanenblöcke
	const blocks = [], zones = [];
	for ( const c of def.chicanes || [] ) {

		const mid = onLeg( c ), reach = ( c.count - 1 ) / 2 * c.spacing;
		zones.push( [ mid - reach - 9, mid + reach + 9 ] );
		for ( let i = 0; i < c.count; i ++ ) {

			const s = mid - reach + i * c.spacing, p = at( s ), h = halfAt( s ), side = i % 2 ? - 1 : 1, w = h * 2 - c.gap;
			const [ x, z ] = offset( p, side * ( h - w / 2 ) );
			blocks.push( { s, side, w, x, z, y: p.y, yaw: p.yaw, pass: - side * ( h - c.gap / 2 ) } );

		}

	}

	const traps = ( def.traps || [] ).map( ( t ) => { const s = onLeg( t ); return { s, h: halfAt( s ), ...at( s ) }; } );

	// Leitplanken: Rundkurse überall, Bergrennen nur an den genannten Ecken und am Ziel
	const finishS = open ? onLeg( def.finish ) : null;
	function hasWall( p, side ) {

		if ( ! open ) return true;
		if ( p.s > finishS - 4 || p.s < 6 || arenas.some( ( a ) => p.s > a.s0 - 3 && p.s < a.s1 + 3 ) || zones.some( ( z ) => p.s > z[ 0 ] && p.s < z[ 1 ] ) ) return true;
		return def.rails.some( ( i ) => side === ( C[ i ].turn > 0 ? 1 : - 1 ) && p.s > arcs[ i ][ 0 ] - 9 && p.s < arcs[ i ][ 1 ] + 7 );

	}

	return {
		def, open, name: def.name, half, length, samples, features, at, heightAt, locate, ground, terrain, hasWall, halfAt, blocks, traps, arenas,
		startS: onLeg( def.start ), finishS, splits: ( def.splits || [] ).map( onLeg ),
	};

}

// Punkt seitlich der Mittellinie, rechts positiv
export const offset = ( p, d ) => [ p.x - Math.cos( p.yaw ) * d, p.z + Math.sin( p.yaw ) * d ];
