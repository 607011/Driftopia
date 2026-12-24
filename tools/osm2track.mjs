// Fetches the Nordschleife from OpenStreetMap, adds heights and turns it into the corner list
// for js/track.js (circuit). Usage: node tools/osm2track.mjs [scale] [height in m] [curves] [width of the smoothing]
// Small corners get exaggerated, tight ones widened, neighbouring lanes moved apart, as in gpx2track.mjs.
const UA = { 'User-Agent': 'track-geometry-script' };
const NORD = [ 41395673, 1009142894, 1009142895, 799394496, 799394497, 41395681, 41395684, 799394498, 799394499, 799394500, 799394501, 799394502, 799394503, 799394504, 799394505, 799394506, 799394507, 683061813, 683061814, 41395647, 683006908, 245166664, 799394508, 799394509, 683061804, 799394510, 799394511, 799394512, 799394513, 414785755, 414785756, 799394515, 799394514, 799394516, 799394517, 799394518, 799394519, 799394520, 799394521, 799394522, 799394523, 799394524, 41395652, 683303211, 683303210, 683303209, 683303208, 41792406, 1571450724, 799394494, 799394495, 41395668, 41395670 ];
const q = `[out:json][timeout:50];way(id:${ [ ...NORD ].join() });out tags geom;`;
let j;
for ( let n = 0; ! j && n < 6; n ++ ) {
	const r = await fetch( 'https://overpass-api.de/api/interpreter', { method: 'POST', headers: UA, body: new URLSearchParams( { data: q } ) } );
	if ( r.ok ) j = await r.json(); else { console.error( 'overpass', r.status ); await new Promise( ( f ) => setTimeout( f, 12000 ) ); }
}
if ( ! j ) process.exit( 1 );
const W = Object.fromEntries( j.elements.map( ( w ) => [ w.id, w ] ) );
const chain = ( ids ) => { const P = []; for ( const id of ids ) { const w = W[ id ], g = w.geometry; const l = P.at( - 1 ); if ( l && Math.hypot( l.lat - g[ 0 ].lat, l.lon - g[ 0 ].lon ) > 2e-6 ) console.error( 'gap before', id, w.tags.name ); g.forEach( ( p, i ) => { if ( i || ! l ) P.push( { lat: p.lat, lon: p.lon, name: w.tags.name || '' } ); } ); } return P; };
const out = { nord: chain( NORD ) };
const step = ( P, d ) => { const R = [ P[ 0 ] ]; let acc = 0; for ( let i = 1; i < P.length; i ++ ) { const a = P[ i - 1 ], b = P[ i ], l = Math.hypot( ( b.lat - a.lat ) * 111200, ( b.lon - a.lon ) * 71000 ); let t = d - acc; while ( t <= l ) { R.push( { lat: a.lat + ( b.lat - a.lat ) * t / l, lon: a.lon + ( b.lon - a.lon ) * t / l, name: b.name } ); t += d; } acc = l - ( t - d ); } return R; };
out.nord = step( out.nord, 25 );
for ( const k of [ 'nord' ] ) {
	const pts = out[ k ].filter( ( _, i ) => i % 3 === 0 );
	for ( let i = 0; i < pts.length; i += 100 ) {
		const c = pts.slice( i, i + 100 );
		const r = await ( await fetch( 'https://api.opentopodata.org/v1/eudem25m', { method: 'POST', headers: { ...UA, 'Content-Type': 'application/json' }, body: JSON.stringify( { locations: c.map( ( p ) => p.lat.toFixed( 6 ) + ',' + p.lon.toFixed( 6 ) ).join( '|' ) } ) } ) ).json();
		if ( ! r.results ) { console.error( r ); process.exit( 1 ); }
		r.results.forEach( ( e, n ) => c[ n ].h = e.elevation );
		await new Promise( ( f ) => setTimeout( f, 1200 ) );
	}
	const P = out[ k ]; let last = 0;
	P.forEach( ( p, i ) => { if ( p.h !== undefined ) { for ( let n = last + 1; n < i; n ++ ) P[ n ].h = P[ last ].h + ( p.h - P[ last ].h ) * ( n - last ) / ( i - last ); last = i; } } );
	for ( let n = last + 1; n < P.length; n ++ ) P[ n ].h = P[ last ].h;
	console.error( k, P.length * 25, 'm', 'h', Math.min( ...P.map( ( p ) => p.h ) ), Math.max( ...P.map( ( p ) => p.h ) ) );
	let nm = ''; console.error( P.map( ( p, i ) => p.name !== nm ? ( nm = p.name, `${ i }:${ p.name } ${ p.h.toFixed( 0 ) }` ) : 0 ).filter( Boolean ).join( ' | ' ) );
}

const [ scale = 6, climb = 75, curves = 2.4, wide = 130 ] = process.argv.slice( 2 ).map( Number );
const STEP = 3, RADIUS = 11.5, APART = 21, EPS = 0.8;
const { nord } = out;
const lat0 = 50.355, lon0 = 6.965;
const P = nord.map( ( p ) => ( { x: - ( p.lon - lon0 ) * 71030 / scale, z: ( p.lat - lat0 ) * 111230 / scale, h: p.h, t: 0 } ) );
P.forEach( ( p, i ) => p.t = i / P.length );
const dist = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );
const cyc = ( Q, i ) => Q[ ( i + Q.length * 4 ) % Q.length ];
function resample( Q, step ) {
	const N = Q.length, s = [ 0 ]; for ( let i = 1; i <= N; i ++ ) s.push( s[ i - 1 ] + dist( Q[ i - 1 ], Q[ i % N ] ) );
	const n = Math.round( s[ N ] / step ), out = [];
	for ( let k = 0, i = 0; k < n; k ++ ) { const d = s[ N ] * k / n; while ( s[ i + 1 ] < d ) i ++; const u = ( d - s[ i ] ) / ( s[ i + 1 ] - s[ i ] || 1 ), a = Q[ i ], b = Q[ ( i + 1 ) % N ]; out.push( { x: a.x + ( b.x - a.x ) * u, z: a.z + ( b.z - a.z ) * u, h: a.h + ( b.h - a.h ) * u, t: a.t + ( ( b.t - a.t + 1.5 ) % 1 - 0.5 ) * u } ); }
	return out;
}
const smooth = ( Q, t, keys ) => { for ( ; t > 0; t -- ) Q = Q.map( ( q, i ) => { const r = { ...q }; for ( const k of keys ) r[ k ] = ( cyc( Q, i - 1 )[ k ] + 2 * q[ k ] + cyc( Q, i + 1 )[ k ] ) / 4; return r; } ); return Q; };
const fine = smooth( resample( P, STEP ), 2, [ 'x', 'z' ] ), coarse = smooth( fine, wide, [ 'x', 'z' ] );
let Q = resample( fine.map( ( q, i ) => ( { ...q, x: coarse[ i ].x + ( q.x - coarse[ i ].x ) * curves, z: coarse[ i ].z + ( q.z - coarse[ i ].z ) * curves } ) ), STEP );
for ( let round = 0; round < 700; round ++ ) {
	const N = Q.length, M = Q.map( () => [ 0, 0 ] );
	for ( const w of [ 1, 2, 3 ] ) for ( let i = 0; i < N; i ++ ) {
		const a = cyc( Q, i - w ), b = cyc( Q, i + w ), q = Q[ i ], mx = ( a.x + b.x ) / 2 - q.x, mz = ( a.z + b.z ) / 2 - q.z, sag = Math.hypot( mx, mz ), max = ( w * STEP ) ** 2 / 2 / RADIUS;
		if ( sag > max ) { const k = 0.4 * ( 1 - max / sag ); M[ i ][ 0 ] += mx * k; M[ i ][ 1 ] += mz * k; }
	}
	const gap = Math.ceil( Math.PI * RADIUS * 1.25 / STEP );
	for ( let i = 0; i < N; i ++ ) for ( let j = i + gap; j < N; j ++ ) {
		if ( i + N - j < gap ) break;
		const dx = Q[ j ].x - Q[ i ].x, dz = Q[ j ].z - Q[ i ].z, d = Math.hypot( dx, dz );
		if ( d > 300 ) { j += Math.floor( ( d - 300 ) / STEP / 1.5 ); continue; }
		if ( d >= APART || ! d ) continue;
		const k = 0.12 * ( APART - d ) / d;
		M[ i ][ 0 ] -= dx * k; M[ i ][ 1 ] -= dz * k; M[ j ][ 0 ] += dx * k; M[ j ][ 1 ] += dz * k;
	}
	Q.forEach( ( q, i ) => { const l = Math.hypot( ...M[ i ] ), k = l > 0.6 ? 0.6 / l : 1; q.x += M[ i ][ 0 ] * k; q.z += M[ i ][ 1 ] * k; } );
	if ( round % 5 === 0 ) Q = resample( Q, STEP );
}
Q = smooth( Q, 60, [ 'h' ] );
const N = Q.length, keep = new Set( [ 0, N >> 1 ] );
const split = ( a, b ) => { let far = 0, at = 0; const A = Q[ a ], B = Q[ b % N ], l = dist( A, B ) || 1; for ( let i = a + 1; i < b; i ++ ) { const d = Math.abs( ( B.x - A.x ) * ( A.z - Q[ i ].z ) - ( A.x - Q[ i ].x ) * ( B.z - A.z ) ) / l; if ( d > far ) { far = d; at = i; } } if ( far > EPS ) { keep.add( at ); split( a, at ); split( at, b ); } };
split( 0, N >> 1 ); split( N >> 1, N );
const V = [ ...keep ].sort( ( a, b ) => a - b ).map( ( i ) => Q[ i ] );
const lo = Math.min( ...Q.map( ( q ) => q.h ) ), hi = Math.max( ...Q.map( ( q ) => q.h ) ), wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
let tight = 99;
const corners = V.map( ( v, i ) => { const a = cyc( V, i - 1 ), b = cyc( V, i + 1 ), turn = Math.abs( wrap( Math.atan2( b.x - v.x, b.z - v.z ) - Math.atan2( v.x - a.x, v.z - a.z ) ) ), r = Math.min( 60, Math.min( dist( a, v ), dist( v, b ) ) * 0.48 / Math.tan( Math.max( 0.01, turn ) / 2 ) ); tight = Math.min( tight, r ); return [ v.x, v.z, r, ( v.h - lo ) / ( hi - lo ) * climb ].map( ( n ) => Math.round( n * 10 ) / 10 ); } );
const N0 = nord.length, names = [];
nord.forEach( ( p, i ) => { if ( p.name && p.name !== nord[ ( i + N0 - 1 ) % N0 ].name ) { const t = i / N0; let b = 0, bd = 9; V.forEach( ( v, k ) => { const d = Math.abs( ( v.t - t + 1.5 ) % 1 - 0.5 ); if ( d < bd ) { bd = d; b = k; } } ); names.push( [ b, p.name ] ); } } );
console.error( corners.length, 'corners, tightest', tight, 'length ~', N * STEP, 'm; heights', lo | 0, hi | 0 );
console.error( names.map( ( n ) => n.join( ' ' ) ).join( ' | ' ) );
console.log( corners.map( ( c, i ) => `\t\t\t[ ${ c.join( ', ' ).replace( /-(?=\d)/g, '- ' ) } ],${ names.filter( ( n ) => n[ 0 ] === i ).map( ( n ) => '   // ' + n[ 1 ] ).join( '' ) }` ).join( '\n' ) );
