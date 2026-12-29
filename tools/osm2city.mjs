// Fetches a part of a city from OpenStreetMap and turns it into the data of a city track (js/city.js).
// Usage: node tools/osm2city.mjs [place] [file.json] > js/hannover.js    place: hannover (as without one) or burgdorf, see PLACES
// file.json: keep the answer of the server there and reuse it
// Scale 1:1. Street widths are the real ones and stay that way: the width tag where there is one, otherwise
// the same street elsewhere, otherwise lanes times lane width, otherwise the usual width of its kind (RASt 06).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// lat, lon: origin, x to the east, z to the south. area: where one can drive, x from, to, z from, to
// land: open country as well, with fields, woods, tracks, streams, railway and power lines. Everything is level there, bridges and tunnels are just roads
const PLACES = {
	hannover: { title: 'Hannover, Calenberger Neustadt', lat: 52.37257, lon: 9.72239, area: [ - 530, 250, - 260, 360 ] },
	burgdorf: { title: 'Burgdorf (Region Hannover)', lat: 52.453, lon: 10.00674, area: [ - 4350, 4350, - 2600, 2600 ], land: true },
};
const args = process.argv.slice( 2 ), id = PLACES[ args[ 0 ] ] ? args.shift() : 'hannover', { title, lat: LAT, lon: LON, area: AREA, land = false } = PLACES[ id ];
const REST = 75;                            // m of backdrop around it
const kx = 111320 * Math.cos( LAT * Math.PI / 180 ), kz = 111132;
const [ X0, X1, Z0, Z1 ] = [ AREA[ 0 ] - REST, AREA[ 1 ] + REST, AREA[ 2 ] - REST, AREA[ 3 ] + REST ];

const LANE = { trunk: 3.75, trunk_link: 4, primary_link: 4, tertiary: 3.25, secondary: 3.25, primary: 3.5, tertiary_link: 3.5 }, PARKED = 2;   // m per lane, per row of cars parked on the road
const WIDTH = { trunk: [ 8, 8.5 ], primary: [ 7.5, 4 ], secondary: [ 6.5, 3.5 ], trunk_link: [ 7, 4.5 ], primary_link: [ 7, 4.5 ], secondary_link: [ 6.5, 4 ], tertiary: [ 6.5, 3.5 ], residential: [ 5.5, 4 ], living_street: [ 4.75, 3.5 ], unclassified: [ 5.5, 4 ], tertiary_link: [ 6.5, 3.5 ], service: [ 3.5, 3.5 ], pedestrian: [ 5, 5 ], track: [ 3, 3 ], footway: [ 2, 2 ], path: [ 2.5, 2.5 ], cycleway: [ 2, 2 ], steps: [ 2, 2 ] };   // both ways, one way
const FOOT = [ 'footway', 'path', 'cycleway', 'steps' ];

const file = args[ 0 ];
let j = file && existsSync( file ) && JSON.parse( readFileSync( file, 'utf8' ) );
if ( ! j ) {

	const box = [ LAT - Z1 / kz, LON + X0 / kx, LAT - Z0 / kz, LON + X1 / kx ].map( ( v ) => v.toFixed( 5 ) ).join();
	const q = `[out:json][timeout:90][bbox:${ box }];(way[highway];way[building];relation[building];way["building:part"];relation["building:part"];way[natural=water];relation[natural=water];way[man_made=bridge];relation[man_made=bridge];
way[landuse~"grass|meadow|forest|village_green|recreation_ground"];way[leisure~"park|garden|playground|pitch"];way[natural~"scrub|wood"];way[amenity=parking];way[railway=tram];node[natural=tree];node[highway=traffic_signals];${ land ? 'way[waterway~"^(river|stream|canal)$"];way[railway=rail];way[power=line];node[power=tower];way[landuse~"residential|industrial|retail|commercial|farmyard|allotments|cemetery"];relation[landuse=forest];' : '' });out geom;`;
	for ( let n = 0; ! j && n < 6; n ++ ) {

		const r = await fetch( 'https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'osm-map-tool/1.0' }, body: new URLSearchParams( { data: q } ) } );
		if ( r.ok ) j = await r.json(); else { console.error( 'overpass', r.status ); await new Promise( ( f ) => setTimeout( f, 12000 ) ); }

	}

	if ( ! j ) process.exit( 1 );
	if ( file ) writeFileSync( file, JSON.stringify( j ) );

}

const xy = ( q ) => [ ( q.lon - LON ) * kx, - ( q.lat - LAT ) * kz ];
const inside = ( x, z, P ) => { let c = false; for ( let i = 0, k = P.length - 1; i < P.length; k = i ++ ) { const [ a, b ] = P[ i ], [ d, e ] = P[ k ]; if ( b > z !== e > z && x < ( d - a ) * ( z - b ) / ( e - b ) + a ) c = ! c; } return c; };
const area = ( P ) => P.reduce( ( s, [ a, b ], i ) => { const [ c, d ] = P[ ( i + 1 ) % P.length ]; return s + a * d - c * b; }, 0 ) / 2;
const near = ( P ) => P.some( ( [ x, z ] ) => x > X0 && x < X1 && z > Z0 && z < Z1 );
const closed = ( P ) => P.length > 3 && Math.hypot( P[ 0 ][ 0 ] - P.at( - 1 )[ 0 ], P[ 0 ][ 1 ] - P.at( - 1 )[ 1 ] ) < 0.05;

// Douglas-Peucker, e in m
function slim( P, e ) {

	if ( P.length < 3 ) return P;
	const [ a, b ] = P[ 0 ], [ c, d ] = P.at( - 1 ), l = Math.hypot( c - a, d - b );
	let far = 0, at = 0;
	for ( let i = 1; i < P.length - 1; i ++ ) { const [ x, z ] = P[ i ], h = l > 0.01 ? Math.abs( ( x - a ) * ( d - b ) - ( z - b ) * ( c - a ) ) / l : Math.hypot( x - a, z - b ); if ( h > far ) { far = h; at = i; } }
	return far < e ? [ P[ 0 ], P.at( - 1 ) ] : [ ...slim( P.slice( 0, at + 1 ), e ), ...slim( P.slice( at ), e ).slice( 1 ) ];

}

// Ring without the double point. Going along it, the inside is on the right (seen from above, north at the top), for courtyards on the left
function ring( P, hole = false, e = 0.25 ) { const R = slim( P, e ).slice( 0, - 1 ); return ( area( R ) < 0 ) === hole ? R.reverse() : R; }

// Cut a polygon down to the area with its backdrop
function clip( P ) {

	for ( const [ axis, sign, at ] of [ [ 0, 1, X0 ], [ 0, - 1, X1 ], [ 1, 1, Z0 ], [ 1, - 1, Z1 ] ] ) {

		const Q = [], f = ( p ) => ( p[ axis ] - at ) * sign;
		P.forEach( ( b, i ) => { const a = P.at( i - 1 ), u = f( a ), v = f( b ); if ( u * v < 0 ) { const t = u / ( u - v ); Q.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); } if ( v >= 0 ) Q.push( b ); } );
		P = Q;

	}

	return P;

}

// Rings of a relation: join its ways
function rings( e, role ) {

	const parts = e.members.filter( ( m ) => m.geometry && ( m.role || 'outer' ) === role ).map( ( m ) => m.geometry.filter( Boolean ).map( xy ) ), out = [];
	while ( parts.length ) {

		let P = parts.shift();
		for ( let i = 0; ! closed( P ) && i < parts.length; i ++ ) for ( const Q of [ parts[ i ], [ ...parts[ i ] ].reverse() ] ) if ( Math.hypot( Q[ 0 ][ 0 ] - P.at( - 1 )[ 0 ], Q[ 0 ][ 1 ] - P.at( - 1 )[ 1 ] ) < 0.05 ) { P = [ ...P, ...Q.slice( 1 ) ]; parts.splice( i, 1 ); i = - 1; break; }
		if ( closed( P ) ) out.push( P );

	}

	return out;

}

const shapes = ( e ) => {

	if ( e.type === 'node' || ! e.geometry && ! e.members ) return [];
	if ( e.type === 'way' ) { const P = e.geometry.filter( Boolean ).map( xy ); return closed( P ) ? [ [ P ] ] : []; }
	const inner = rings( e, 'inner' );
	return rings( e, 'outer' ).map( ( o ) => [ o, ...inner.filter( ( h ) => inside( ...h[ 0 ], o ) ) ] );

};
const num = ( v ) => { const n = parseFloat( v ); return Number.isFinite( n ) ? n : null; };

// ---------- Houses ----------
const all = [], E = j.elements;
for ( const e of E ) {

	const t = e.tags || {}, part = !! t[ 'building:part' ] && ! t.building;
	if ( ! t.building && ! part || t.location === 'underground' || num( t.layer ) < 0 || t.type === 'building' || t.building === 'no' || t[ 'building:part' ] === 'no' ) continue;
	const roof = [ 'roof', 'carport' ].includes( t.building || t[ 'building:part' ] ), from = num( t.min_height ) ?? ( num( t[ 'building:min_level' ] ) || 0 ) * 3;
	const levels = num( t[ 'building:levels' ] ), high = num( t.height ) ?? ( levels ? levels * 3.1 + ( num( t[ 'roof:levels' ] ) || 0 ) * 2.5 + 0.8 : [ 'garage', 'garages', 'shed', 'kiosk' ].includes( t.building ) ? 2.8 : roof ? 4 : part ? null : land ? 7.5 : 11 );
	if ( high === null ) continue;
	const base = roof && ! from ? Math.max( 0, high - 0.5 ) : from;
	for ( const s of shapes( e ) ) if ( near( s[ 0 ] ) && Math.abs( area( s[ 0 ] ) ) > 4 ) all.push( { part, base, high: Math.max( high, base + 0.4 ), s, size: Math.abs( area( s[ 0 ] ) ), id: e.id } );

}

// Parts describe a building better than its outline, if they cover it
const outlines = all.filter( ( h ) => ! h.part ), parts = all.filter( ( h ) => h.part ), houses = [ ...parts ];
for ( const o of outlines ) {

	const P = o.s[ 0 ], xs = P.map( ( p ) => p[ 0 ] ), zs = P.map( ( p ) => p[ 1 ] ), mine = parts.filter( ( h ) => h.base < 2.5 && h.s[ 0 ].some( ( p ) => inside( ...p, P ) ) );
	let n = 0, hit = 0;
	if ( mine.length ) for ( let i = 0; i < 40; i ++ ) for ( let k = 0; k < 40; k ++ ) {

		const x = Math.min( ...xs ) + ( Math.max( ...xs ) - Math.min( ...xs ) ) * ( i + 0.5 ) / 40, z = Math.min( ...zs ) + ( Math.max( ...zs ) - Math.min( ...zs ) ) * ( k + 0.5 ) / 40;
		if ( inside( x, z, P ) && ! o.s.slice( 1 ).some( ( h ) => inside( x, z, h ) ) ) { n ++; if ( mine.some( ( h ) => inside( x, z, h.s[ 0 ] ) ) ) hit ++; }

	}

	if ( ! n || hit / n < 0.75 ) houses.push( o );   // what stands on stilts does not replace the podium below

}

// A tower hovering a little above its podium comes down onto it
for ( const h of houses ) if ( h.base >= 2.5 ) {

	const [ x, z ] = h.s[ 0 ].reduce( ( [ a, b ], [ c, d ] ) => [ a + c / h.s[ 0 ].length, b + d / h.s[ 0 ].length ], [ 0, 0 ] );
	const under = Math.max( ...houses.filter( ( q ) => q !== h && q.base < h.base && q.high < h.base && inside( x, z, q.s[ 0 ] ) ).map( ( q ) => q.high ), 0 );
	if ( under && h.base - under < 6 ) h.base = under;

}

// ---------- Streets ----------
const streets = [], ways = E.filter( ( e ) => e.type === 'way' && e.tags?.highway && e.geometry && ! /proposed|construction|corridor|elevator|platform|bus_stop/.test( e.tags.highway ) );
const single = ( t ) => t.oneway === 'yes' || t.junction === 'roundabout';   // the map takes it for granted there
const known = new Map();   // widths of the same street elsewhere
for ( const { tags: t } of ways ) if ( t.name && num( t.width ) ) { const k = `${ t.name }|${ t.highway }|${ single( t ) }`; known.set( k, [ ...known.get( k ) || [], num( t.width ) ] ); }
const how = { tag: 0, same: 0, lanes: 0, kind: 0 };
function widthOf( t, length ) {

	const say = ( k, w ) => { how[ k ] += length; return w; }, one = single( t ), w = num( t.width ), n = num( t.lanes );
	if ( w ) return say( 'tag', w );
	const rows = [ 'left', 'right' ].filter( ( s ) => [ t[ `parking:${ s }` ], t[ 'parking:both' ] ].includes( 'lane' ) ).length * PARKED;
	if ( n ) return say( 'lanes', n * ( LANE[ t.highway ] || 2.75 ) + ( n === 1 ? 0.25 : 0 ) + rows );
	const same = known.get( `${ t.name }|${ t.highway }|${ one }` );
	if ( t.name && same ) return say( 'same', same.sort( ( a, b ) => a - b )[ same.length >> 1 ] );
	return say( 'kind', ( WIDTH[ t.highway ] || [ 3.5, 3.5 ] )[ one ? 1 : 0 ] + rows );

}

// Junctions stay when a street is slimmed down, otherwise the police (js/streets.js) could not turn off there
const used = new Map();
for ( const w of ways ) for ( const n of new Set( w.nodes || [] ) ) used.set( n, ( used.get( n ) || 0 ) + 1 );
function slimStreet( e, P ) {

	const cuts = [ 0, ...P.keys().filter( ( i ) => i && i < P.length - 1 && used.get( e.nodes?.[ i ] ) > 1 ), P.length - 1 ];
	return cuts.slice( 1 ).reduce( ( out, to, i ) => [ ...out, ...slim( P.slice( cuts[ i ], to + 1 ), 0.1 ).slice( 1 ) ], [ P[ 0 ] ] );

}

const squares = [];
for ( const e of ways ) {

	const t = e.tags, P = e.geometry.filter( Boolean ).map( xy ), foot = FOOT.includes( t.highway );
	if ( land && ( t.footway === 'sidewalk' || t.footway === 'crossing' || t.service === 'driveway' && ! t.name || t.service === 'parking_aisle' ) ) continue;
	if ( ! near( P ) || ! land && t.tunnel === 'yes' || ! land && num( t.layer ) < 0 && t.tunnel !== 'building_passage' || t.indoor === 'yes' ) continue;
	if ( t.area === 'yes' && closed( P ) ) { squares.push( P ); continue; }
	let length = 0; for ( let i = 1; i < P.length; i ++ ) length += Math.hypot( P[ i ][ 0 ] - P[ i - 1 ][ 0 ], P[ i ][ 1 ] - P[ i - 1 ][ 1 ] );
	// Flags: 1 path, 2 bridge, 4 passage through a house, 8 one way
	streets.push( { width: widthOf( t, foot ? 0 : length ), flags: ( foot ? 1 : 0 ) + ( t.bridge && t.bridge !== 'no' ? 2 : 0 ) + ( t.tunnel === 'building_passage' || t.covered === 'yes' ? 4 : 0 ) + ( single( t ) ? 8 : 0 ), lanes: foot || t.highway === 'service' ? 0 : num( t.lanes ) || ( single( t ) ? 1 : /tertiary|residential/.test( t.highway ) ? 2 : 0 ), kind: land && t.highway === 'track' && ( t.tracktype === 'grade1' || /asphalt|concrete|paved|paving_stones|sett/.test( t.surface || '' ) ) ? 'lane' : t.highway, name: t.name || '', P: slimStreet( e, P ) } );

}

// Houses standing on a road nobody marked as a passage. Low ones are nothing but a roof above it
const LOW = 5.3;
for ( const s of streets ) if ( ! ( s.flags & 5 ) || s.flags & 4 ) for ( const h of houses ) if ( h.base < 2.5 ) for ( let i = 1; i < s.P.length; i ++ ) {

	const [ a, b ] = s.P[ i - 1 ], [ c, d ] = s.P[ i ];
	for ( let u = 0.1; u < 1; u += 0.2 ) if ( inside( a + ( c - a ) * u, b + ( d - b ) * u, h.s[ 0 ] ) && ! h.s.slice( 1 ).some( ( q ) => inside( a + ( c - a ) * u, b + ( d - b ) * u, q ) ) ) { if ( h.high < LOW ) { h.base = 3.4; h.high = Math.max( 3.9, h.high ); } else if ( ! ( s.flags & 1 ) ) s.flags |= 4; }

}

// ---------- The rest ----------
const water = [], green = [], parking = [], bridges = [], tram = [], built = [], woods = [], brooks = [], railway = [], power = [];
for ( const e of E ) {

	const t = e.tags || {};
	if ( e.type === 'node' ) continue;
	if ( t.railway === 'tram' ) { const P = e.geometry.filter( Boolean ).map( xy ); if ( near( P ) && t.tunnel !== 'yes' ) tram.push( slim( P, 0.1 ) ); continue; }
	if ( land && ( t.waterway || t.railway === 'rail' || t.power === 'line' ) ) {

		const P = e.geometry.filter( Boolean ).map( xy );
		if ( ! near( P ) || t.waterway && /yes|culvert/.test( t.tunnel || '' ) || t.service === 'siding' && t.railway ) continue;
		// Masts have to stay where they are: they are the points of their line
		if ( t.power ) power.push( P ); else if ( t.railway ) railway.push( slim( P, 0.15 ) ); else brooks.push( [ num( t.width ) ?? ( t.waterway === 'stream' ? 1.5 : 6 ), slim( P, 0.4 ) ] );
		continue;

	}

	if ( t.building || t[ 'building:part' ] || t.highway ) continue;
	if ( land && /residential|industrial|retail|commercial|farmyard/.test( t.landuse || '' ) ) { for ( const s of shapes( e ) ) { const P = clip( slim( ring( s[ 0 ], false, 0.3 ), 1 ) ); if ( P.length > 2 ) built.push( P ); } continue; }
	if ( land && ( t.landuse === 'forest' || t.natural === 'wood' ) ) { for ( const s of shapes( e ) ) { const P = clip( slim( ring( s[ 0 ], false, 0.3 ), 1 ) ); if ( P.length > 2 ) woods.push( P ); } continue; }
	const to = t.natural === 'water' ? water : t.man_made === 'bridge' ? bridges : t.amenity === 'parking' ? /underground|multi|rooftop/.test( t.parking ) ? null : parking : t.landuse || t.leisure || t.natural ? green : null;
	if ( to ) for ( const s of shapes( e ) ) { const P = clip( ring( s[ 0 ], false, 0.3 ) ); if ( P.length > 2 && Math.abs( area( P ) ) > 8 ) to.push( P ); }

}

const nodes = ( test ) => E.filter( ( e ) => e.type === 'node' && test( e.tags || {} ) ).map( ( e ) => xy( e ) ).filter( ( p ) => near( [ p ] ) );
const trees = nodes( ( t ) => t.natural === 'tree' ), signals = nodes( ( t ) => t.highway === 'traffic_signals' );

// ---------- Write: decimetres, every point relative to the one before ----------
const pack = ( P ) => { let a = 0, b = 0; return P.flatMap( ( [ x, z ] ) => { const u = Math.round( x * 10 ), v = Math.round( z * 10 ), r = [ u - a, v - b ]; a = u; b = v; return r; } ); };
const list = ( name, L ) => `\t${ name }: [\n${ L.map( ( v ) => `\t\t${ JSON.stringify( v ) },\n` ).join( '' ) }\t],\n`;
console.log( `// ${ title }. Made by tools/osm2city.mjs, do not edit by hand.
// © OpenStreetMap contributors, Open Database License (ODbL), https://www.openstreetmap.org/copyright
// All lengths in decimetres, every point relative to the one before.
export const ${ id.toUpperCase() } = {
	area: ${ JSON.stringify( AREA ) },   // m
	rest: ${ REST },
	// width, flags (1 path, 2 bridge, 4 passage through a house, 8 one way), lanes, kind, name, points
${ list( 'streets', streets.map( ( s ) => [ Math.round( s.width * 10 ), s.flags, s.lanes, s.kind, s.name, pack( s.P ) ] ) ) }	// top, bottom, outline, courtyards
${ list( 'houses', houses.map( ( h ) => [ Math.round( h.high * 10 ), Math.round( h.base * 10 ), pack( ring( h.s[ 0 ] ) ), ...h.s.slice( 1 ).map( ( q ) => pack( ring( q, true ) ) ) ] ).filter( ( h ) => h[ 2 ].length > 5 ) ) }${ list( 'water', water.map( pack ) ) }${ list( 'bridges', bridges.map( pack ) ) }${ list( 'green', green.map( pack ) ) }${ list( 'squares', squares.map( ( P ) => pack( ring( P ) ) ) ) }${ list( 'parking', parking.map( pack ) ) }${ list( 'tram', tram.map( pack ) ) }	trees: ${ JSON.stringify( pack( trees ) ) },
	signals: ${ JSON.stringify( pack( signals ) ) },
${ land ? `	// built-up areas, woods, streams with their width, railway tracks, power lines (a mast at every point)
${ list( 'built', built.map( pack ) ) }${ list( 'woods', woods.map( pack ) ) }${ list( 'brooks', brooks.map( ( [ w, P ] ) => [ Math.round( w * 10 ), pack( P ) ] ) ) }${ list( 'railway', railway.map( pack ) ) }${ list( 'power', power.map( pack ) ) }` : '' }};` );
console.error( `${ streets.length } streets, ${ houses.length } houses, ${ water.length } waters, ${ bridges.length } bridges, ${ trees.length } trees, ${ signals.length } signals${ land ? `, ${ built.length } built-up areas, ${ woods.length } woods, ${ brooks.length } streams, ${ railway.length } railway tracks, ${ power.length } power lines` : '' }. Width of the roads by m:`, Object.fromEntries( Object.entries( how ).map( ( [ k, v ] ) => [ k, Math.round( v ) ] ) ) );
