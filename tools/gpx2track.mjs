// Macht aus einem GPX-Track die Eckenliste für js/track.js (offene Strecke).
// Aufruf: node tools/gpx2track.mjs datei.gpx [Maßstab] [Höhe in m] [Kurven]
// Verkleinert, überzeichnet dabei die Kurven (Faktor), weitet zu enge Kehren auf, rückt Serpentinen auseinander und
// dreht die Strecke so, dass sie auf der Minikarte quer liegt.
import { readFileSync } from 'node:fs';

const [ file, scale = 6, climb = 300, curves = 1.7 ] = process.argv.slice( 2 );
const STEP = 3, RADIUS = 11, APART = 19, EPS = 0.9;
const xml = readFileSync( file, 'utf8' );
const raw = [ ...xml.matchAll( /<(?:trkpt|rtept)\s+lat="([-\d.]+)"\s+lon="([-\d.]+)"[^>]*>\s*<ele>([-\d.]+)/g ) ].map( ( m ) => m.slice( 1 ).map( Number ) );
const [ lat0, lon0 ] = raw[ 0 ], east = Math.cos( lat0 * Math.PI / 180 ) * 111320;

// Osten und Norden in Metern, dann um 90 Grad gedreht (ohne Spiegelung)
const P = raw.map( ( [ a, o, h ] ) => ( { x: ( a - lat0 ) * 110990 / scale, z: ( o - lon0 ) * east / scale, h } ) );
const dist = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );
const mix = ( a, b, u ) => ( { x: a.x + ( b.x - a.x ) * u, z: a.z + ( b.z - a.z ) * u, h: a.h + ( b.h - a.h ) * u } );

function resample( Q, step ) {

	let total = 0;
	const s = Q.map( ( q, i ) => total += i ? dist( Q[ i - 1 ], q ) : 0 ), n = Math.round( total / step ), out = [];
	for ( let k = 0, i = 0; k <= n; k ++ ) { const d = total * k / n; while ( i < Q.length - 2 && s[ i + 1 ] < d ) i ++; out.push( mix( Q[ i ], Q[ i + 1 ], Math.min( 1, ( d - s[ i ] ) / ( s[ i + 1 ] - s[ i ] || 1 ) ) ) ); }
	return out;

}

const smooth = ( Q, times, keys ) => { for ( let t = 0; t < times; t ++ ) Q = Q.map( ( q, i ) => { if ( ! i || i === Q.length - 1 ) return q; const r = { ...q }; for ( const k of keys ) r[ k ] = ( Q[ i - 1 ][ k ] + 2 * q[ k ] + Q[ i + 1 ][ k ] ) / 4; return r; } ); return Q; };

// Überzeichnen: Abweichung vom groben Verlauf vergrößern, sonst verschwinden die Serpentinen
const fine = smooth( resample( P, STEP ), 2, [ 'x', 'z' ] ), coarse = smooth( fine, 700, [ 'x', 'z' ] );
let Q = resample( fine.map( ( q, i ) => ( { x: coarse[ i ].x + ( q.x - coarse[ i ].x ) * curves, z: coarse[ i ].z + ( q.z - coarse[ i ].z ) * curves, h: q.h } ) ), STEP );
for ( let round = 0; round < 900; round ++ ) {

	const N = Q.length, M = Q.map( () => [ 0, 0 ] );
	// Krümmung begrenzen: Punkt zur Mitte der Nachbarn ziehen
	for ( const w of [ 1, 2, 3 ] ) for ( let i = w; i < N - w; i ++ ) {

		const a = Q[ i - w ], b = Q[ i + w ], q = Q[ i ], mx = ( a.x + b.x ) / 2 - q.x, mz = ( a.z + b.z ) / 2 - q.z, sag = Math.hypot( mx, mz ), max = ( w * STEP ) ** 2 / 2 / RADIUS;
		if ( sag > max ) { const k = 0.4 * ( 1 - max / sag ); M[ i ][ 0 ] += mx * k; M[ i ][ 1 ] += mz * k; }

	}

	// Nachbarspuren auseinanderschieben
	const gap = Math.ceil( Math.PI * RADIUS * 1.25 / STEP );
	for ( let i = 0; i < N; i ++ ) for ( let j = i + gap; j < N; j ++ ) {

		const dx = Q[ j ].x - Q[ i ].x, dz = Q[ j ].z - Q[ i ].z, d = Math.hypot( dx, dz );
		if ( d > 300 ) { j += Math.floor( ( d - 300 ) / STEP / 1.5 ); continue; }
		if ( d >= APART || ! d ) continue;
		const k = 0.12 * ( APART - d ) / d;
		M[ i ][ 0 ] -= dx * k; M[ i ][ 1 ] -= dz * k; M[ j ][ 0 ] += dx * k; M[ j ][ 1 ] += dz * k;

	}

	Q.forEach( ( q, i ) => { const l = Math.hypot( ...M[ i ] ), k = l > 0.6 ? 0.6 / l : 1; q.x += M[ i ][ 0 ] * k; q.z += M[ i ][ 1 ] * k; } );
	if ( round % 5 === 0 ) Q = resample( Q, STEP );

}

Q = smooth( Q, 250, [ 'h' ] );

// Vereinfachen (Douglas-Peucker)
const keep = new Set( [ 0, Q.length - 1 ] );
( function split( a, b ) {

	let far = 0, at = 0;
	const l = dist( Q[ a ], Q[ b ] ) || 1;
	for ( let i = a + 1; i < b; i ++ ) { const d = Math.abs( ( Q[ b ].x - Q[ a ].x ) * ( Q[ a ].z - Q[ i ].z ) - ( Q[ a ].x - Q[ i ].x ) * ( Q[ b ].z - Q[ a ].z ) ) / l; if ( d > far ) { far = d; at = i; } }
	if ( far > EPS ) { keep.add( at ); split( a, at ); split( at, b ); }

} )( 0, Q.length - 1 );
let V = [ ...keep ].sort( ( a, b ) => a - b ).map( ( i ) => Q[ i ] );

// Radien: so groß, wie es die angrenzenden Geraden erlauben
const lo = Math.min( ...Q.map( ( q ) => q.h ) ), hi = Math.max( ...Q.map( ( q ) => q.h ) );
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
let tight = Infinity;
const corners = V.map( ( v, i ) => {

	let r = 0;
	if ( i && i < V.length - 1 ) {

		const turn = Math.abs( wrap( Math.atan2( V[ i + 1 ].x - v.x, V[ i + 1 ].z - v.z ) - Math.atan2( v.x - V[ i - 1 ].x, v.z - V[ i - 1 ].z ) ) );
		const room = Math.min( dist( V[ i - 1 ], v ), dist( v, V[ i + 1 ] ) ) * 0.48;
		r = Math.min( 50, room / Math.tan( Math.max( 0.01, turn ) / 2 ) );
		tight = Math.min( tight, r );

	}

	return [ v.x, v.z, r, ( v.h - lo ) / ( hi - lo ) * climb ].map( ( n ) => Math.round( n * 10 ) / 10 );

} );
console.error( `${ corners.length } Ecken, engster Radius ${ tight.toFixed( 1 ) } m` );
console.log( corners.map( ( c ) => `			[ ${ c.join( ', ' ).replace( /-(?=\d)/g, '- ' ) } ],` ).join( '\n' ) );
