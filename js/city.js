// A real city to roam freely (tracks with city): what is where, what stops a car, how far the camera
// can see. Without graphics, those are in cityview.js. The data come from OpenStreetMap, see
// tools/osm2city.mjs. Scale 1:1, streets have their real width.
import { Lights } from './lights.js';
import { Lamps } from './lamps.js';
import { Ads, ORDER } from './ads.js';
import { Trams } from './trams.js';
import { Footbridges } from './footbridges.js';
import { OneWay } from './oneway.js';
import { Leaps } from './leaps.js';
import { Land } from './land.js';
import { Floors } from './floors.js';

export const CITY = {
	river: - 3,       // m, surface of the water below the street
	bed: - 7,         // m, where a sunken car comes to rest
	arch: 4.5,        // m, height of the passages through houses
	rail: 1.1,        // m, railings of the bridges
	reach: 34,        // m around the car in which walls are solid
	stride: 8,        // m driven until those are looked up again
	lawn: 0.3,        // share of the usual drag beside the road
	hall: { long: 14, half: 3.2, wall: 0.4, high: 5.4 },   // m, the drive-thru workshop: length, half its width inside, walls, height
	gate: [ 0.3, 0.25 ],   // m, its gate: thickness, how far inside the end
	lot: { pitch: 3.1, back: 2.6 },   // m, parking bays: from one to the next, and from the wall to the middle
	stack: 1.3,       // m, radius of the stack of donuts in a backyard
	tall: 40,         // m, nobody jumps over a wall
};

const CELL = 20, THICK = 0.5;
export const PATH = 1, BRIDGE = 2, PASSAGE = 4, ONEWAY = 8;   // flags of a street

export const unpack = ( a ) => { const out = []; let x = 0, z = 0; for ( let i = 0; i < a.length; i += 2 ) out.push( [ ( x += a[ i ] ) / 10, ( z += a[ i + 1 ] ) / 10 ] ); return out; };
const frame = ( P ) => { const b = [ Infinity, - Infinity, Infinity, - Infinity ]; for ( const [ x, z ] of P ) { b[ 0 ] = Math.min( b[ 0 ], x ); b[ 1 ] = Math.max( b[ 1 ], x ); b[ 2 ] = Math.min( b[ 2 ], z ); b[ 3 ] = Math.max( b[ 3 ], z ); } return b; };
export const shape = ( ...rings ) => ( { rings, box: frame( rings[ 0 ] ) } );

function inRing( x, z, P ) {

	let c = false;
	for ( let i = 0, k = P.length - 1; i < P.length; k = i ++ ) { const a = P[ i ], b = P[ k ]; if ( a[ 1 ] > z !== b[ 1 ] > z && x < ( b[ 0 ] - a[ 0 ] ) * ( z - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) c = ! c; }
	return c;

}

export const within = ( { box: b, rings }, x, z ) => x >= b[ 0 ] && x <= b[ 1 ] && z >= b[ 2 ] && z <= b[ 3 ] && inRing( x, z, rings[ 0 ] ) && ! rings.some( ( r, i ) => i && inRing( x, z, r ) );

// Distance of a place from the segment a-b
export function away( x, z, [ a, b ], [ c, d ] ) {

	const dx = c - a, dz = d - b, u = Math.max( 0, Math.min( 1, ( ( x - a ) * dx + ( z - b ) * dz ) / ( dx * dx + dz * dz || 1 ) ) );
	return Math.hypot( x - a - dx * u, z - b - dz * u );

}

// Things sorted into squares, so that only what is close has to be looked at
export class Grid {

	constructor() { this.cells = new Map(); }

	add( o, [ x0, x1, z0, z1 ] ) { for ( let i = Math.floor( x0 / CELL ); i <= Math.floor( x1 / CELL ); i ++ ) for ( let k = Math.floor( z0 / CELL ); k <= Math.floor( z1 / CELL ); k ++ ) { const n = i * 4096 + k, c = this.cells.get( n ); if ( c ) c.push( o ); else this.cells.set( n, [ o ] ); } }

	at( x, z ) { return this.cells.get( Math.floor( x / CELL ) * 4096 + Math.floor( z / CELL ) ) || []; }

	around( x0, x1, z0, z1 ) { const out = new Set(); for ( let i = Math.floor( x0 / CELL ); i <= Math.floor( x1 / CELL ); i ++ ) for ( let k = Math.floor( z0 / CELL ); k <= Math.floor( z1 / CELL ); k ++ ) for ( const o of this.cells.get( i * 4096 + k ) || [] ) out.add( o ); return out; }

}

export class City {

	// jumps: ramps on the bank, { x, z, yaw } of the lip, height, length, pace of the strip that leads up
	// yards: places to drive donuts, { x, z, outer } with a stack of donuts in the middle, firm ground and no trees.
	// Hidden from the streets, except with open
	// shops: drive-thru workshops, { x, z, yaw } of the middle, open at both ends. gate: the end with a gate, 1 ahead or - 1 behind
	// lots: rows of parking bays with their back to a wall, { x, z, yaw } of the middle of it, yaw points away from the wall, count
	// treats: golden biscuits, [ x, z ], see maze.js
	// rails, trams: tracks and lines, see trams.js
	// order: the giant sign, { x, z, yaw }, see ORDER in ads.js
	// name: when there is no street around. station: where the police come from, { x, z }, otherwise from anywhere out of sight
	// flyovers, parks: roads above the street, see floors.js
	// field: m, squares to explore, see explore.js. closed, warnings: see land.js
	constructor( { data, name = 'Hannover', station = null, field = 0, closed = [], warnings = [], flyovers = [], parks = [], start, jumps = [], yards = [], shops = [], lots = [], treats = [], rails = null, trams = [], places = [], order = null } ) {

		this.rails = rails; this.lines = trams; this.places = places; this.order = order;

		Object.assign( this, { name, station, field, blocks: { closed, warnings }, above: { flyovers, parks } } );
		this.start = start;
		this.jumps = jumps.map( ( j ) => ( { height: 4, length: 14, half: 2.6, ...j } ) );
		this.yards = yards.map( ( y ) => ( { ...y, rock: CITY.stack } ) );
		this.shops = shops; this.lots = lots; this.treats = treats;
		const { pitch, back } = CITY.lot;
		this.bays = lots.flatMap( ( { x, z, yaw, count } ) => Array.from( { length: count }, ( _, i ) => { const u = ( i - ( count - 1 ) / 2 ) * pitch; return { x: x + Math.sin( yaw ) * back + Math.cos( yaw ) * u, z: z + Math.cos( yaw ) * back - Math.sin( yaw ) * u, yaw, soot: 0 }; } ) );   // soot: times somebody has reversed in
		this.area = data.area; this.rest = data.rest;
		this.streets = data.streets.map( ( [ width, flags, lanes, kind, name, P ] ) => ( { width: width / 10, flags, lanes, kind, name, P: unpack( P ) } ) );
		this.water = data.water.map( ( P ) => shape( unpack( P ) ) );
		this.data = data;

	}

	// Everything else is only worked out once somebody drives here
	open() {

		if ( this.houses ) return this;
		const { data } = this, many = ( L ) => L.map( ( P ) => shape( unpack( P ) ) );
		this.houses = data.houses.map( ( [ high, base, ...rings ] ) => ( { high: high / 10, base: base / 10, ...shape( ...rings.map( unpack ) ) } ) );
		this.spans = many( data.bridges ); this.green = many( data.green ); this.squares = many( data.squares ); this.parking = many( data.parking );
		this.signals = unpack( data.signals );

		this.floors = this.above.flyovers.length || this.above.parks.length ? new Floors( this, this.above ) : null;
		this.houses = this.houses.filter( ( h ) => ! this.floors?.parks.some( ( p ) => within( p.plate, ( h.box[ 0 ] + h.box[ 1 ] ) / 2, ( h.box[ 2 ] + h.box[ 3 ] ) / 2 ) ) );
		this.land = data.built ? new Land( this, data, this.blocks ) : null;   // first, it makes bridges and rivers
		this.housing = new Grid(); this.lawns = new Grid(); this.archways = new Grid(); this.decks = new Grid();
		for ( const h of this.houses ) this.housing.add( h, h.box );
		for ( const g of this.green ) this.lawns.add( g, g.box );
		this.roads = new Grid();   // road surface on the lawn stays road
		for ( const s of this.streets ) for ( let i = 1; i < s.P.length; i ++ ) {

			const a = s.P[ i - 1 ], b = s.P[ i ], o = { a, b, half: s.width / 2, street: s }, box = this.grown( a, b, o.half + 1 );
			this.roads.add( o, box );
			if ( s.flags & PASSAGE ) this.archways.add( o, box );
			if ( s.flags & BRIDGE ) this.decks.add( o, box );

		}

		this.trams = this.rails && new Trams( this, { ways: this.rails.ways.map( ( [ yard, one, P ] ) => ( { yard, one, P: unpack( P ) } ) ), stops: unpack( this.rails.stops ), names: this.rails.names }, this.lines );
		this.trees = unpack( data.trees ).filter( ( p ) => ! this.railed( ...p, 2.2 ) ).filter( ( [ x, z ] ) => ! this.house( x, z ) && ! this.sinks( x, z ) && ! this.yard( x, z, 4 ) );   // room for the camera as well
		this.lights = new Lights( this );
		this.lamps = new Lamps( this );
		this.trams?.signs();
		this.footbridges = new Footbridges( this );
		this.oneway = new OneWay( this );
		this.leaps = new Leaps( this );
		this.build();
		this.ads = new Ads( this );
		return this;

	}

	grown( [ a, b ], [ c, d ], r ) { return [ Math.min( a, c ) - r, Math.max( a, c ) + r, Math.min( b, d ) - r, Math.max( b, d ) + r ]; }

	// The house standing on this place, those on stilts do not count
	house( x, z ) { return this.housing.at( x, z ).find( ( h ) => h.base < 2.5 && within( h, x, z ) ); }

	yard( x, z, spare = 0 ) { return this.yards.find( ( y ) => Math.hypot( x - y.x, z - y.z ) < y.outer + spare ); }

	// The workshop a place is in. spare: m less at both ends
	shop( x, z, spare = 0 ) {

		const { long, half } = CITY.hall;
		return this.shops.find( ( { x: a, z: b, yaw } ) => { const s = Math.sin( yaw ), c = Math.cos( yaw ); return Math.abs( ( x - a ) * s + ( z - b ) * c ) < long / 2 - spare && Math.abs( ( x - a ) * c - ( z - b ) * s ) < half; } );

	}

	on( grid, x, z, spare = 0, not = null ) { return grid.at( x, z ).find( ( o ) => o !== not && away( x, z, o.a, o.b ) < o.half + spare ); }

	spanned( x, z ) { return this.spans.some( ( s ) => within( s, x, z ) ) || !! this.on( this.decks, x, z ); }

	// On the tracks, or so close to their middle
	railed( x, z, r = 1.9 ) { return !! this.trams?.at( x, z, r ); }

	wet( x, z ) { return this.water.some( ( w ) => within( w, x, z ) ); }

	sinks( x, z ) { return this.wet( x, z ) && ! this.spanned( x, z ); }

	// Height and slope of a ramp at a place, null beside it. It curves up, so that there is no edge at the bottom
	jump( x, z ) {

		for ( const j of this.jumps ) {

			const sin = Math.sin( j.yaw ), cos = Math.cos( j.yaw ), s = ( x - j.x ) * sin + ( z - j.z ) * cos, u = 1 + s / j.length;
			if ( u > 0 && s <= 0 && Math.abs( ( x - j.x ) * cos - ( z - j.z ) * sin ) < j.half ) return { j, y: j.height * u ** 1.5, slope: 1.5 * j.height / j.length * Math.sqrt( u ) };

		}

		return null;

	}

	// Ground for the physics. s and side mean nothing here: no lane, no edge, no rails
	// hint: number of the surface the car is on, see floors.js
	ground( x, z, hint = 0 ) {

		const above = this.floors?.ground( x, z, hint );
		if ( above ) { const [ index, { y, slope, yaw } ] = above; return { index, s: 0, side: 0, half: 1000, y, yaw, slope, roadY: y, roadYaw: yaw, road: true, loose: 0 }; }
		const up = this.jump( x, z );
		if ( up ) return { index: 0, s: 0, side: 0, half: 1000, y: up.y, yaw: up.j.yaw, slope: up.slope, roadY: up.y, roadYaw: up.j.yaw, road: true, loose: 0, jump: up.j };
		if ( this.sinks( x, z ) ) return this.river( { index: 0, s: 0, side: 0, half: 1000 } );
		if ( this.land ) return { index: 0, s: 0, side: 0, half: 1000, y: 0, yaw: 0, slope: 0, roadY: 0, roadYaw: 0, road: true, loose: this.yard( x, z ) ? 0 : this.land.drag( x, z ) };
		const loose = this.lawns.at( x, z ).some( ( g ) => within( g, x, z ) ) && ! this.on( this.roads, x, z ) && ! this.yard( x, z ) ? CITY.lawn : 0;
		return { index: 0, s: 0, side: 0, half: 1000, y: 0, yaw: 0, slope: 0, roadY: 0, roadYaw: 0, road: true, loose };

	}

	river( g ) { return Object.assign( g, { y: CITY.bed, yaw: 0, slope: 0, roadY: 0, roadYaw: 0, road: false, lake: true } ); }

	// Height of the ceiling above a place, Infinity under the open sky
	// y: height of whoever looks up
	ceiling( x, z, y = 0 ) {

		if ( this.shop( x, z ) || this.on( this.archways, x, z ) && this.house( x, z ) ) return CITY.arch;
		let low = this.floors ? this.floors.ceiling( x, z, y ) : Infinity;
		for ( const h of this.housing.at( x, z ) ) if ( h.base >= 2.5 && h.base < low && within( h, x, z ) ) low = h.base;
		return low;

	}

	// Name of the street here, the last one if there is none
	street( x, z ) {

		return this.last = this.named( x, z )[ 0 ] || this.last || this.name;

	}

	// The names of all streets here, several on a crossing, none in a backyard
	named( x, z ) { return this.roads.at( x, z ).filter( ( o ) => o.street.name && away( x, z, o.a, o.b ) < o.half + 1 ).sort( ( p, q ) => ( p.street.flags & PATH ) - ( q.street.flags & PATH ) ).map( ( o ) => o.street.name ); }

	// Height of the highest roof above a place, 0 on the street
	roof( x, z ) { return this.housing.at( x, z ).reduce( ( y, h ) => h.high > y && within( h, x, z ) ? h.high : y, 0 ); }

	// Is a car at (x, z) in view from up in the air at (hx, hz), hy m high?
	overlooks( hx, hz, hy, x, z, y = 0 ) { return this.ceiling( x, z, y ) > hy && this.sight( x, z, hx, hz, y + 1, hy ) === 1; }

	// The stretches of a line on which test holds, as [ from, to ] in m
	stretches( a, b, test, step = 0.1 ) {

		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), n = Math.max( 1, Math.ceil( l / step ) ), out = [];
		let from = - 1;
		for ( let i = 0; i <= n; i ++ ) {

			const u = ( i + 0.5 ) / n, ok = i < n && test( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u );
			if ( ok && from < 0 ) from = i;
			if ( ! ok && from >= 0 ) { out.push( [ from / n * l, i / n * l ] ); from = - 1; }

		}

		return out;

	}

	// walls: everything that stops a car, { x, z, yaw, w, l, from, to } with heights in m. fronts: walls of houses to be drawn
	build() {

		this.walls = []; this.fronts = []; this.rails = []; this.quays = []; this.sides = [];
		this.near = new Grid();
		const [ x0, x1, z0, z1 ] = this.area;
		// The line a-b is the visible side, the thickness goes to the right of it (into the house) or, with 0, to both
		const put = ( a, b, w, from, to, kind, into = 1 ) => {

			const dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dz );
			if ( l < 0.05 || Math.max( a[ 0 ], b[ 0 ] ) < x0 - 5 || Math.min( a[ 0 ], b[ 0 ] ) > x1 + 5 || Math.max( a[ 1 ], b[ 1 ] ) < z0 - 5 || Math.min( a[ 1 ], b[ 1 ] ) > z1 + 5 ) return;
			const o = { x: ( a[ 0 ] + b[ 0 ] ) / 2 + dz / l * w / 2 * into, z: ( a[ 1 ] + b[ 1 ] ) / 2 - dx / l * w / 2 * into, yaw: Math.atan2( dx, dz ), w, l, from, to, kind, a, b };
			this.walls.push( o ); this.near.add( o, this.grown( a, b, w ) );

		};
		const cut = ( a, b, [ s, e ] ) => { const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), at = ( u ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * u / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * u / l ]; return [ at( s ), at( e ) ]; };

		// Houses, open where a passage goes through
		for ( const h of this.houses ) for ( const R of h.rings ) R.forEach( ( a, i ) => {

			const b = R[ ( i + 1 ) % R.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), arches = h.base < 2.5 ? [ ...this.archways.around( ...this.grown( a, b, 0.1 ) ) ] : [];
			const solid = arches.length ? this.stretches( a, b, ( x, z ) => ! arches.some( ( o ) => away( x, z, o.a, o.b ) < o.half ) ) : [ [ 0, l ] ];
			let at = 0;
			for ( const s of [ ...solid, [ l, l ] ] ) {

				if ( s[ 0 ] > at + 0.05 ) this.fronts.push( { h, a, b, from: at, to: s[ 0 ], open: true } );
				if ( s[ 1 ] > s[ 0 ] ) { this.fronts.push( { h, a, b, from: s[ 0 ], to: s[ 1 ] } ); if ( h.base < 2.5 ) put( ...cut( a, b, s ), THICK, 0, Math.max( h.high, 0.5 ), 'house' ); }
				at = s[ 1 ];

			}

		} );

		// Walls along the passages, inside the house
		for ( const o of new Set( [ ...this.archways.cells.values() ].flat() ) ) {

			const l = Math.hypot( o.b[ 0 ] - o.a[ 0 ], o.b[ 1 ] - o.a[ 1 ] ), ux = ( o.b[ 0 ] - o.a[ 0 ] ) / l, uz = ( o.b[ 1 ] - o.a[ 1 ] ) / l;
			if ( ! l ) continue;
			for ( const e of [ - 1, 1 ] ) {

				// Seen along a-b the house is on the right
				const p = [ o.a[ 0 ] - ux * o.half + uz * e * o.half, o.a[ 1 ] - uz * o.half - ux * e * o.half ], q = [ p[ 0 ] + ux * ( l + o.half * 2 ), p[ 1 ] + uz * ( l + o.half * 2 ) ], [ a, b ] = e > 0 ? [ p, q ] : [ q, p ];
				for ( const s of this.stretches( a, b, ( x, z ) => this.house( x, z ) && ! this.archways.at( x, z ).some( ( k ) => away( x, z, k.a, k.b ) < k.half - 0.05 ) ) ) { const c = cut( a, b, s ); put( ...c, 0.3, 0, CITY.arch, 'arch' ); this.sides.push( c ); }

			}

			// A dead end inside the house
			for ( const [ end, k ] of [ [ o.a, - 1 ], [ o.b, 1 ] ] ) {

				const mx = end[ 0 ] + ux * k * o.half, mz = end[ 1 ] + uz * k * o.half, a = [ mx - uz * k * o.half, mz + ux * k * o.half ], b = [ mx + uz * k * o.half, mz - ux * k * o.half ];
				for ( const s of this.stretches( a, b, ( x, z ) => this.house( x, z ) && ! this.archways.at( x, z ).some( ( q ) => q !== o && away( x, z, q.a, q.b ) < q.half ) ) ) { const c = cut( a, b, s ); put( ...c, 0.3, 0, CITY.arch, 'arch', 0 ); this.sides.push( c, [ c[ 1 ], c[ 0 ] ] ); }

			}

		}

		// Quays: below the street, so that nobody comes up under the bank. Outlines have the water on their right
		for ( const w of this.water ) { const R = w.rings[ 0 ]; R.forEach( ( a, i ) => { const b = R[ ( i + 1 ) % R.length ]; put( a, b, THICK, CITY.bed - 1, - 0.06, 'quay', - 1 ); this.quays.push( [ a, b ] ); } ); }

		// Railings, wherever the edge of a bridge has water beside it
		const rail = ( a, b ) => {

			const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), nx = ( b[ 1 ] - a[ 1 ] ) / l, nz = - ( b[ 0 ] - a[ 0 ] ) / l;
			for ( const s of this.stretches( a, b, ( x, z ) => [ - 1, 1 ].some( ( e ) => this.sinks( x + nx * e * 0.4, z + nz * e * 0.4 ) ) ) ) { const c = cut( a, b, s ); put( ...c, 0.24, - 1, CITY.rail, 'rail', 0 ); this.rails.push( c ); }

		};

		for ( const s of this.spans ) s.rings[ 0 ].forEach( ( a, i, R ) => rail( a, R[ ( i + 1 ) % R.length ] ) );
		for ( const o of new Set( [ ...this.decks.cells.values() ].flat() ) ) {

			const l = Math.hypot( o.b[ 0 ] - o.a[ 0 ], o.b[ 1 ] - o.a[ 1 ] ), ox = ( o.b[ 1 ] - o.a[ 1 ] ) / l * o.half, oz = - ( o.b[ 0 ] - o.a[ 0 ] ) / l * o.half;
			if ( l ) for ( const e of [ - 1, 1 ] ) { const a = [ o.a[ 0 ] + ox * e, o.a[ 1 ] + oz * e ], b = [ o.b[ 0 ] + ox * e, o.b[ 1 ] + oz * e ]; if ( ! this.spans.some( ( s ) => within( s, ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ) ) ) rail( a, b ); }

		}

		for ( const [ x, z ] of this.trees ) put( [ x, z - 0.2 ], [ x, z + 0.2 ], 0.4, 0, 4, 'tree', 0 );

		this.floors?.build( put );
		this.land?.build( put );
		for ( const { pole: [ x, z ] } of this.lights.lines ) put( [ x, z - 0.1 ], [ x, z + 0.1 ], 0.2, 0, 3.4, 'pole', 0 );
		for ( const { x, z } of this.trams?.boards || [] ) put( [ x, z - 0.1 ], [ x, z + 0.1 ], 0.2, 0, 3, 'pole', 0 );

		if ( this.order ) {

			const { x, z, yaw } = this.order, s = Math.sin( yaw ) * ORDER.mast / 2, c = Math.cos( yaw ) * ORDER.mast / 2;
			put( [ x - s, z - c ], [ x + s, z + c ], ORDER.mast, 0, ORDER.low, 'pole', 0 );

		}

		// The flanks of the ramps are solid, in steps just below the surface
		for ( const j of this.jumps ) for ( const e of [ - 1, 1 ] ) for ( let i = 1; i < 10; i ++ ) {

			const at = ( u ) => { const s = ( u - 1 ) * j.length, t = e * ( j.half + 0.1 ); return [ j.x + Math.sin( j.yaw ) * s + Math.cos( j.yaw ) * t, j.z + Math.cos( j.yaw ) * s - Math.sin( j.yaw ) * t ]; };
			put( at( i / 10 ), at( ( i + 1 ) / 10 ), 0.2, 0, Math.max( 0.1, j.height * ( i / 10 ) ** 1.5 - 0.1 ), 'jump', 0 );

		}

		// The stacks of donuts in the backyards: bars across each other, nearly round
		for ( const { x, z, rock } of this.yards ) for ( let i = 0; i < 4; i ++ ) {

			const c = Math.cos( i * Math.PI / 4 ) * rock, s = Math.sin( i * Math.PI / 4 ) * rock;
			put( [ x - s, z - c ], [ x + s, z + c ], rock * 0.8, 0, 2, 'stack', 0 );

		}

		// The side walls of the workshops
		const { long, half, wall, high } = CITY.hall;
		for ( const { x, z, yaw } of this.shops ) for ( const e of [ - 1, 1 ] ) {

			const at = ( s, t = e * ( half + wall / 2 ) ) => [ x + Math.sin( yaw ) * s + Math.cos( yaw ) * t, z + Math.cos( yaw ) * s - Math.sin( yaw ) * t ];
			put( at( - long / 2 ), at( long / 2 ), wall, 0, high, 'shop', 0 );

		}

		// Their gates: walls that are not there while they are open
		this.gates = []; this.turns = 0;
		for ( const shop of this.shops ) if ( shop.gate ) {

			const { x, z, yaw, gate: e } = shop, [ thick, deep ] = CITY.gate, s = Math.sin( yaw ), c = Math.cos( yaw ), u = e * ( long / 2 - deep - thick / 2 ), at = ( t ) => [ x + s * u + c * t, z + c * u - s * t ];
			put( at( - half ), at( half ), thick, 0, high, 'gate', 0 );
			this.gates.push( Object.assign( this.walls.at( - 1 ), { shop, e, u } ) );

		}

		this.bar( false );

		// The edge of the world
		const C = [ [ x0, z0 ], [ x1, z0 ], [ x1, z1 ], [ x0, z1 ] ];
		this.edge = C.map( ( a, i ) => [ a, C[ ( i + 1 ) % 4 ] ] );
		for ( const [ a, b ] of this.edge ) put( a, b, 2, CITY.bed - 1, CITY.tall, 'edge', 1 );

	}

	// Shuts or opens the gate of a workshop, or all. turns: tells the cars that their walls have changed
	bar( shut, shop = null ) { for ( const g of this.gates || [] ) if ( ( ! shop || g.shop === shop ) && g.shut !== shut ) { g.shut = shut; g.to = shut ? CITY.hall.high : - 1; this.turns ++; } }

	// m from a gate, negative inside the workshop
	before( g, x, z ) { return ( ( x - g.shop.x ) * Math.sin( g.shop.yaw ) + ( z - g.shop.z ) * Math.cos( g.shop.yaw ) - g.u ) * g.e; }

	// Walls that are solid for a car here
	around( x, z, r = CITY.reach ) { const near = this.near.around( x - r, x + r, z - r, z + r ); for ( const g of this.gates ) if ( ! g.shut ) near.delete( g ); return near; }

	// How much of the way from the car (x, z) to the camera at height y is free, 0 to 1
	// ty: height of the other end, if the line of sight rises or falls
	sight( x, z, tx, tz, y, ty = y ) {

		let free = 1;
		const dx = tx - x, dz = tz - z;
		const cross = ( { a, b, from, to } ) => {

			const ex = b[ 0 ] - a[ 0 ], ez = b[ 1 ] - a[ 1 ], n = dx * ez - dz * ex;
			if ( Math.abs( n ) < 1e-9 ) return;
			const u = ( ( a[ 0 ] - x ) * ez - ( a[ 1 ] - z ) * ex ) / n, v = ( ( a[ 0 ] - x ) * dz - ( a[ 1 ] - z ) * dx ) / n;
			if ( u > 0 && u < free && v >= 0 && v <= 1 && to > y + ( ty - y ) * u - 0.4 && ( from < 1 || from < y + ( ty - y ) * u + 0.4 ) ) free = u;

		};
		for ( const o of this.near.around( Math.min( x, tx ), Math.max( x, tx ), Math.min( z, tz ), Math.max( z, tz ) ) ) if ( o.to > Math.min( y, ty ) - 0.4 && ! [ 'tree', 'jump', 'pole', 'stack' ].includes( o.kind ) ) cross( o );
		return free;

	}

}
