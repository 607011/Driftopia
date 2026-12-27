// Fetches the tram tracks of a city track from OpenStreetMap, to go with tools/osm2city.mjs (same origin and area).
// Usage: node tools/osm2rails.mjs [file.json] > js/hannover-rails.js    file.json: keep the answer of the server there and reuse it
// Points stay as they are in the map: tracks join where they share one, so nothing may be left out.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const LAT = 52.37257, LON = 9.72239, AREA = [ - 530, 250, - 260, 360 ], REST = 75;
const kx = 111320 * Math.cos( LAT * Math.PI / 180 ), kz = 111132;
const [ X0, X1, Z0, Z1 ] = [ AREA[ 0 ] - REST, AREA[ 1 ] + REST, AREA[ 2 ] - REST, AREA[ 3 ] + REST ];

const file = process.argv[ 2 ];
let j = file && existsSync( file ) && JSON.parse( readFileSync( file, 'utf8' ) );
if ( ! j ) {

	const box = [ LAT - Z1 / kz, LON + X0 / kx, LAT - Z0 / kz, LON + X1 / kx ].map( ( v ) => v.toFixed( 5 ) ).join();
	const q = `[out:json][timeout:60][bbox:${ box }];(way[railway~"^(tram|light_rail)$"];node[railway=tram_stop];);out geom;`;
	for ( let n = 0; ! j && n < 6; n ++ ) {

		const r = await fetch( 'https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'osm-map-tool/1.0' }, body: new URLSearchParams( { data: q } ) } );
		if ( r.ok ) j = await r.json(); else { console.error( 'overpass', r.status ); await new Promise( ( f ) => setTimeout( f, 12000 ) ); }

	}

	if ( ! j ) process.exit( 1 );
	if ( file ) writeFileSync( file, JSON.stringify( j ) );

}

const xy = ( q ) => [ ( q.lon - LON ) * kx, - ( q.lat - LAT ) * kz ], near = ( [ x, z ] ) => x > X0 && x < X1 && z > Z0 && z < Z1;
const pack = ( P ) => { let a = 0, b = 0; return P.flatMap( ( [ x, z ] ) => { const u = Math.round( x * 10 ), v = Math.round( z * 10 ), r = [ u - a, v - b ]; a = u; b = v; return r; } ); };
const ways = j.elements.filter( ( e ) => e.type === 'way' && /^(tram|light_rail)$/.test( e.tags?.railway ) && e.tags.tunnel !== 'yes' ).map( ( e ) => ( { yard: e.tags.service ? 1 : 0, one: e.tags.oneway === 'yes' ? 1 : 0, P: e.geometry.filter( Boolean ).map( xy ) } ) ).filter( ( w ) => w.P.some( near ) );
const stops = j.elements.filter( ( e ) => e.type === 'node' && e.tags?.railway === 'tram_stop' && near( xy( e ) ) );
console.log( `// Tram tracks in Hannover, Calenberger Neustadt. Made by tools/osm2rails.mjs, do not edit by hand.
// © OpenStreetMap contributors, Open Database License (ODbL), https://www.openstreetmap.org/copyright
// All lengths in decimetres, every point relative to the one before.
export const RAILS = {
	// 1 in the depot, 1 only in this direction, points
	ways: [
${ ways.map( ( w ) => `\t\t${ JSON.stringify( [ w.yard, w.one, pack( w.P ) ] ) },\n` ).join( '' ) }	],
	stops: ${ JSON.stringify( pack( stops.map( xy ) ) ) },
	names: ${ JSON.stringify( stops.map( ( e ) => e.tags.name ) ) },
};` );
console.error( `${ ways.length } tracks, ${ stops.length } stops` );
