// Sherbet strips: fields on the road that shove a car forwards, far beyond its top speed. They push
// where the nose points, not where the arrows do. Rules (values in DASH), placing and the look.
import * as THREE from 'three';
import { offset } from './track.js';
import { rise } from './decks.js';

export const DASH = {
	time: 0.8,       // seconds the shove lasts
	push: 45,        // m/s²
	pace: 26,        // m/s it leads up to; whoever is faster already gains nothing
	hot: 35,         // the same for those who cross it on nitro or with a rocket
	reach: 0.4,      // m beside the strip that still count
	points: 60,      // for each strip, times combo
	drift: 6,        // on top per degree of drift angle
	slip: 0.3,       // rad, from which it counts as sideways
};

// Strips from the track data: { leg or deck, at, count, spacing, side, swing, width, length, pace, hot, coins }
export function placePads( track ) {

	return ( track.def.pads || [] ).flatMap( ( q ) => {

		const D = q.deck === undefined ? null : track.decks[ q.deck ], n = q.count || 1, mid = D ? D.base + D.sub.onLeg( q ) : track.onLeg( q );
		return Array.from( { length: n }, ( _, i ) => {

			const s = mid + ( i - ( n - 1 ) / 2 ) * ( q.spacing || 12 );
			return { s, side: ( q.side || 0 ) + ( i % 2 ? - 1 : 1 ) * ( q.swing || 0 ), width: q.width || 3.2, length: q.length || 6, pace: q.pace || DASH.pace, hot: q.hot || q.pace || DASH.hot, coins: q.coins ?? 2, ...( { x: track.at( s ).x, z: track.at( s ).z } ) };

		} );

	} ).map( ( p, i ) => ( { ...p, i } ) );

}

// City: a strip before every ramp over the river, so that every car gets across. No course there, so a place instead of s
export const cityPads = ( city ) => city.jumps.map( ( j, i ) => {

	const length = 14, mid = - j.length - length / 2 + 6, at = ( u, d ) => [ j.x + Math.sin( j.yaw ) * ( mid + u ) + Math.cos( j.yaw ) * d, j.z + Math.cos( j.yaw ) * ( mid + u ) - Math.sin( j.yaw ) * d ], [ x, z ] = at( 0, 0 );
	return { i, x, z, yaw: j.yaw, width: 4, length, pace: j.pace, hot: j.pace, coins: 0, spot: ( u, d ) => { const [ a, b ] = at( u, d ); return [ a, ( city.jump( a, b )?.y || 0 ) + 0.07, b ]; } };

} );

// Coins lie in a row on every strip, see placeLoot
export const padCoins = ( track ) => ( track.pads || [] ).flatMap( ( q ) => Array.from( { length: q.coins }, ( _, i ) => {

	const s = q.s + ( i - ( q.coins - 1 ) / 2 ) * q.length / q.coins, p = track.at( s ), [ x, z ] = offset( p, q.side );
	return { kind: 'coin', s, x, y: rise( p, q.side ) + 0.95, z, gone: 0 };

} ) );

// Which strip is this car on?
function under( { track, where: g, grounded, yaw, x, z } ) {

	if ( ! grounded || ! g.road ) return null;
	if ( track.city ) return track.pads.find( ( p ) => { const sin = Math.sin( p.yaw ), cos = Math.cos( p.yaw ), dx = x - p.x, dz = z - p.z; return Math.abs( dx * sin + dz * cos ) < p.length / 2 && Math.abs( dx * cos - dz * sin ) < p.width / 2 + DASH.reach && Math.cos( yaw - p.yaw ) > 0.5; } );
	const q = track.pads.find( ( p ) => Math.abs( p.s - g.s ) < p.length / 2 && Math.abs( p.side - g.side ) < p.width / 2 + DASH.reach );
	return q && Math.cos( yaw - ( g.roadYaw ?? g.yaw ) ) > 0 ? q : null;   // against the arrows nothing happens

}

// Every physics step, before the car moves. Sets car.dash ( { left, pace, pad } ) and car.dashed, the strip it has just reached
export function dash( car, dt ) {

	const q = under( car );
	car.dashed = q && q !== car.dash?.pad ? q : null;
	if ( q ) car.dash = { left: DASH.time, pad: q, pace: Math.max( car.boost || car.rocket ? q.hot : q.pace, car.dash?.pad === q ? car.dash.pace : 0 ) };
	else if ( car.dash && car.grounded && ( car.dash.left -= dt ) <= 0 ) car.dash = null;   // the clock stands still in the air
	if ( ! car.dash || ! car.grounded || car.twirl ) return;
	const fx = Math.sin( car.yaw ), fz = Math.cos( car.yaw ), v = car.vx * fx + car.vz * fz, k = Math.min( DASH.push * dt, car.dash.pace - v );
	if ( k <= 0 ) return;
	car.shift( 0, 0, fx * k, fz * k );
	return v + k;   // the wheels have to keep up

}

// The strips on screen: sherbet with arrows that run and glow
export class DashView {

	constructor( scene, track, { pixels, mat, glow, run } ) {

		const tex = pixels( 16, 16, ( px ) => {

			px( '#ff3fa4', 0, 0, 16, 16 );
			for ( let x = 0; x < 16; x ++ ) { const y = Math.abs( x - 7.5 ) | 0; px( '#fff6fb', x, y + 1, 1, 2 ); px( '#ffe135', x, y + 3, 1, 3 ); }
			px( '#1fe0ff', 0, 0, 1, 16 ); px( '#1fe0ff', 15, 0, 1, 16 );

		} );
		run( tex, 'y', - 2.4 );
		const skin = glow( 1, { map: tex, flatShading: false, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide } ), pos = [], uv = [], idx = [];
		for ( const q of track.pads ) {

			const n = Math.ceil( q.length ), first = pos.length / 3;
			for ( let i = 0; i <= n; i ++ ) {

				const u = ( i / n - 0.5 ) * q.length, p = q.spot || track.at( q.s + u );
				for ( const e of [ - 1, 1 ] ) { if ( q.spot ) pos.push( ...q.spot( u, e * q.width / 2 ) ); else { const d = q.side + e * q.width / 2, [ x, z ] = offset( p, d ); pos.push( x, rise( p, d ) + 0.07, z ); } uv.push( ( e + 1 ) / 2, u / 3 ); }
				if ( i ) { const a = first + i * 2 - 2; idx.push( a, a + 1, a + 2, a + 1, a + 3, a + 2 ); }

			}

		}

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) );
		g.setIndex( idx ); g.computeVertexNormals();
		scene.add( new THREE.Mesh( g, skin ) );

	}

}
