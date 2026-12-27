// Traffic lights of a city: junctions, stop lines, phases, and who runs a red light. Without graphics, those
// are in cityview.js. Where they stand comes from the map, the phases are made up.
import { PATH, ONEWAY } from './city.js';

export const LIGHTS = {
	green: 6.5, amber: 1.5, cycle: 16,   // s; the other direction has its turn half a cycle later
	near: 32,          // m, signals closer together than this belong to one junction
	slow: 5,           // m/s, whoever creeps across gets nothing
	pause: 20,         // s until the same junction pays again
	base: 300, speed: 20,   // points for a red light, and for every m/s on top
	watched: 2,        // times as much in front of the police
	nitro: 0.12,       // nitro on top
	combo: 20,         // s within which the next red light raises the combo
};

const CARS = new Set( [ 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk', 'trunk_link' ] );
const dist = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] );

export class Lights {

	// lines: { x, z, yaw (of those who drive in), half, group, junction }
	constructor( city ) {

		this.city = city; this.clock = 0; this.junctions = []; this.lines = [];
		const roads = city.streets.filter( ( s ) => ! ( s.flags & PATH ) && CARS.has( s.kind ) ), groups = [];
		for ( const s of city.signals ) { const g = groups.find( ( g ) => g.some( ( q ) => dist( q, s ) < LIGHTS.near ) ); if ( g ) g.push( s ); else groups.push( [ s ] ); }
		for ( const signals of groups ) {

			const mid = [ 0, 1 ].map( ( k ) => signals.reduce( ( a, p ) => a + p[ k ], 0 ) / signals.length ), knots = this.knots( roads, mid );
			// Around a real junction a ring, wherever a road comes in there is a stop line. Otherwise the signal of a crossing for pedestrians
			let lines = [];
			if ( knots.length ) {

				const c = [ 0, 1 ].map( ( k ) => knots.reduce( ( a, p ) => a + p[ k ], 0 ) / knots.length ), r = Math.max( ...knots.map( ( p ) => dist( p, c ) + p[ 2 ] / 2 ) ) + 3;
				lines = this.ring( roads, c, r );

			}

			if ( lines.length < 2 ) lines = signals.flatMap( ( p ) => this.across( roads, p ) );
			lines = lines.filter( ( l, i ) => city.on( city.roads, l.x, l.z ) && ! city.sinks( l.x, l.z ) && ! city.house( l.x, l.z ) && ! lines.slice( 0, i ).some( ( o ) => Math.hypot( o.x - l.x, o.z - l.z ) < 2.5 && Math.cos( o.yaw - l.yaw ) > 0.5 ) );
			if ( ! lines.length ) continue;
			// Two rings may overlap: then it is one junction
			let j = this.junctions.find( ( j ) => j.lines.some( ( o ) => lines.some( ( l ) => Math.hypot( o.x - l.x, o.z - l.z ) < 9 ) ) );
			if ( j ) lines = lines.filter( ( l ) => ! j.lines.some( ( o ) => Math.hypot( o.x - l.x, o.z - l.z ) < 9 && Math.cos( o.yaw - l.yaw ) > 0.5 ) );
			else this.junctions.push( j = { shift: this.junctions.length * 5.3 % LIGHTS.cycle, main: lines.reduce( ( a, b ) => b.half > a.half ? b : a ).yaw, lines: [], paid: - 99 } );
			for ( const l of lines ) { l.group = Math.abs( Math.cos( l.yaw - j.main ) ) > Math.SQRT1_2 ? 0 : 1; l.junction = j; l.pole = this.pole( l ); j.lines.push( l ); this.lines.push( l ); }

		}

		this.was = null;

	}

	// Where the post stands: on the right of the road, on the left if there is a house, [ x, z ]
	pole( { x, z, yaw, half } ) {

		const { city } = this, at = ( t ) => [ x - Math.cos( yaw ) * t, z + Math.sin( yaw ) * t ];
		for ( const t of [ half + 0.8, - half - 0.8, half + 0.3, - half - 0.3, ...Array.from( { length: 40 }, ( _, i ) => ( half + 1 + ( i >> 1 ) * 0.5 ) * ( i % 2 ? - 1 : 1 ) ) ] ) { const p = at( t ); if ( ! city.house( ...p ) && ! city.sinks( ...p ) && ! city.railed( ...p ) && ! city.on( city.roads, ...p ) ) return p; }
		return at( half + 0.3 );

	}

	// Places near a signal where roads meet, with the width of the widest one: [ x, z, width ]
	knots( roads, mid ) {

		const found = new Map();
		for ( const s of roads ) s.P.forEach( ( p, i ) => {

			if ( dist( p, mid ) > 24 ) return;
			const key = p.join(), k = found.get( key ) || { p, arms: 0, width: 0 };
			k.arms += i && i < s.P.length - 1 ? 2 : 1; k.width = Math.max( k.width, s.width );
			found.set( key, k );

		} );
		return [ ...found.values() ].filter( ( k ) => k.arms > 2 ).map( ( k ) => [ ...k.p, k.width ] );

	}

	// Where roads come in over a circle
	ring( roads, c, r ) {

		const out = [];
		for ( const s of roads ) for ( let i = 1; i < s.P.length; i ++ ) {

			const a = s.P[ i - 1 ], b = s.P[ i ], dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], fx = a[ 0 ] - c[ 0 ], fz = a[ 1 ] - c[ 1 ], A = dx * dx + dz * dz, B = fx * dx + fz * dz, D = B * B - A * ( fx * fx + fz * fz - r * r );
			if ( ! A || D < 0 ) continue;
			for ( const e of [ - 1, 1 ] ) {

				const u = ( - B + e * Math.sqrt( D ) ) / A;
				if ( u < 0 || u >= 1 || e > 0 && s.flags & ONEWAY ) continue;   // e > 0: leaves the circle
				out.push( { x: a[ 0 ] + dx * u, z: a[ 1 ] + dz * u, yaw: Math.atan2( dx, dz ) + ( e > 0 ? Math.PI : 0 ), half: s.width / 2, oneway: !! ( s.flags & ONEWAY ) } );

			}

		}

		return out;

	}

	across( roads, p ) {

		let best = null, most = 4;
		for ( const s of roads ) for ( let i = 1; i < s.P.length; i ++ ) {

			const a = s.P[ i - 1 ], b = s.P[ i ], dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], u = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dz ) / ( dx * dx + dz * dz || 1 ) ) ), q = [ a[ 0 ] + dx * u, a[ 1 ] + dz * u ];
			if ( dist( p, q ) < most ) { most = dist( p, q ); best = { x: q[ 0 ], z: q[ 1 ], yaw: Math.atan2( dx, dz ), half: s.width / 2, oneway: !! ( s.flags & ONEWAY ) }; }

		}

		return ! best ? [] : best.oneway ? [ best ] : [ best, { ...best, yaw: best.yaw + Math.PI } ];

	}

	// 'green' | 'amber' | 'red'
	state( { group, junction } ) {

		const t = ( this.clock + junction.shift + group * LIGHTS.cycle / 2 ) % LIGHTS.cycle;
		return t < LIGHTS.green ? 'green' : t < LIGHTS.green + LIGHTS.amber ? 'amber' : 'red';

	}

	// Once per physics step. Returns { points, kmh, watched } if this car has just run a red light worth something
	step( dt, car, watched = false ) {

		const from = this.was;
		this.clock += dt;
		this.was = { x: car.x, z: car.z };
		if ( ! from || car.falling || car.speed < LIGHTS.slow || Math.hypot( car.x - from.x, car.z - from.z ) > 3 ) return null;
		for ( const l of this.lines ) {

			if ( Math.abs( car.x - l.x ) > 12 || Math.abs( car.z - l.z ) > 12 ) continue;
			const sin = Math.sin( l.yaw ), cos = Math.cos( l.yaw ), ahead = ( p ) => ( p.x - l.x ) * sin + ( p.z - l.z ) * cos;
			if ( ahead( from ) >= 0 || ahead( car ) < 0 || Math.abs( ( car.x - l.x ) * cos - ( car.z - l.z ) * sin ) > l.half + 1 || this.state( l ) !== 'red' ) continue;
			if ( this.clock - l.junction.paid < LIGHTS.pause ) return null;
			l.junction.paid = this.clock;
			return { points: ( LIGHTS.base + LIGHTS.speed * car.speed ) * ( watched ? LIGHTS.watched : 1 ), kmh: Math.round( car.speed * 9 ), watched };

		}

		return null;

	}

	reset() { this.was = null; for ( const j of this.junctions ) j.paid = - 99; }

}
