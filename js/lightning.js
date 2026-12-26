// Lightning instead of flames: what an electric car gets for a nitro. Jagged arcs that crawl over the
// bodywork, some fork, some strike the ground. Every bolt has its own rhythm, so nothing flashes as a whole.
import * as THREE from 'three';

export const BOLTS = {
	count: 16, parts: 8,       // bolts, straight pieces in each
	life: [ 0.05, 0.16 ],      // s until a bolt strikes anew somewhere else
	off: [ 0.04, 0.26 ],       // m, how far it stands off the bodywork
	core: 0.024, glow: 0.065,  // m, half width of the white core and of the blue around it
};

const rnd = ( a, b ) => a + Math.random() * ( b - a );
const p = new THREE.Vector3(), q = new THREE.Vector3(), along = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3(), helper = new THREE.Vector3( 0.3, 0.9, 0.2 ).normalize();

export class Lightning {

	// ribs: the cross-sections that shell returns, from nose to tail
	constructor( ribs, body ) {

		this.ribs = ribs;
		this.group = new THREE.Group(); this.group.visible = false;
		body.add( this.group );
		this.bolts = Array.from( { length: BOLTS.count }, () => ( { left: 0, points: Array.from( { length: BOLTS.parts + 1 }, () => new THREE.Vector3() ) } ) );
		// Two crossed ribbons per piece, so that a bolt can be seen from everywhere
		this.skins = [ [ BOLTS.glow, '#3f6bff', 0.5 ], [ BOLTS.core, '#eefaff', 1 ] ].map( ( [ width, color, opacity ], i ) => {

			const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute( new Float32Array( BOLTS.count * BOLTS.parts * 36 ), 3 );
			a.setUsage( THREE.DynamicDrawUsage ); g.setAttribute( 'position', a );
			const m = new THREE.Mesh( g, new THREE.MeshBasicMaterial( { color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, side: THREE.DoubleSide, fog: false } ) );
			m.frustumCulled = false; m.renderOrder = i;
			this.group.add( m );
			return { a, width };

		} );

	}

	// A point around the car. z: lengthways, v: - 6 to 6 from the left sill over the roof to the right one
	around( z, v, off, out ) {

		const { ribs } = this;
		let i = 0;
		while ( i < ribs.length - 2 && ribs[ i + 1 ][ 0 ][ 2 ] > z ) i ++;
		const from = ribs[ i ][ 0 ][ 2 ], t = Math.min( 1, Math.max( 0, ( z - from ) / ( ribs[ i + 1 ][ 0 ][ 2 ] - from ) ) );
		const w = 6 - Math.min( 6, Math.abs( v ) ), j = Math.min( 5, Math.floor( w ) ), u = w - j;
		const at = ( k ) => { const a = ribs[ i ][ j ][ k ] + ( ribs[ i ][ j + 1 ][ k ] - ribs[ i ][ j ][ k ] ) * u, b = ribs[ i + 1 ][ j ][ k ] + ( ribs[ i + 1 ][ j + 1 ][ k ] - ribs[ i + 1 ][ j ][ k ] ) * u; return a + ( b - a ) * t; };
		const x = at( 0 ), y = at( 1 ), far = Math.hypot( x, y - 0.45 ) || 1;
		return out.set( ( x + x / far * off ) * ( Math.sign( v ) || 1 ), y + ( y - 0.45 ) / far * off, z + Math.sign( z ) * Math.max( 0, Math.abs( z ) - 1.3 ) * off );

	}

	strike( bolt, k ) {

		const { points } = bolt, n = points.length - 1, nose = this.ribs[ 0 ][ 0 ][ 2 ], tail = this.ribs.at( - 1 )[ 0 ][ 2 ];
		bolt.left = rnd( ...BOLTS.life );
		if ( k % 4 === 3 ) {   // down to the road, from anywhere along the flank

			const side = Math.random() < 0.5 ? - 1 : 1, z = rnd( tail, nose );
			this.around( z, side * rnd( 3.5, 5 ), 0.03, points[ 0 ] );
			q.set( side * rnd( 0.85, 1.25 ), 0.03, z + rnd( - 0.35, 0.35 ) );
			for ( let i = 1; i <= n; i ++ ) points[ i ].lerpVectors( points[ 0 ], q, i / n ).add( p.set( rnd( - 1, 1 ), rnd( - 0.4, 0.4 ), rnd( - 1, 1 ) ).multiplyScalar( i < n ? 0.08 : 0 ) );
			return;

		}

		if ( k % 8 === 5 ) {   // straight across the tail, where the chase camera looks

			const side = Math.random() < 0.5 ? - 1 : 1, y = rnd( 0.4, 0.75 ), rise = rnd( - 0.25, 0.25 );
			for ( let i = 0; i <= n; i ++ ) points[ i ].set( side * ( i / n - 0.5 ) * 1.1, y + rise * i / n + rnd( - 0.07, 0.07 ), tail - rnd( 0.04, 0.14 ) );
			return;

		}

		// Over the bodywork: a start, a direction and a lot of restlessness
		const back = k % 4 === 1;   // these play around the tail
		let z = back ? rnd( tail, tail + 0.5 ) : rnd( tail, nose ), v = rnd( - 5, 5 );
		const dz = ( back ? 0.1 : rnd( 0.4, 1.5 ) ) * ( z > 0 ? - 1 : 1 ) / n, dv = rnd( back ? 4 : 1, back ? 8 : 5 ) * ( v > 0 ? - 1 : 1 ) / n;
		for ( let i = 0; i <= n; i ++ ) {

			this.around( z, v, i % n ? rnd( ...BOLTS.off ) : 0, points[ i ] );
			z = Math.min( nose, Math.max( tail, z + dz + rnd( - 0.12, 0.12 ) ) ); v = Math.min( 5.5, Math.max( - 5.5, v + dv + rnd( - 0.5, 0.5 ) ) );

		}

		// Every now and then it forks off another one
		if ( k % 4 === 2 ) { const d = p.subVectors( this.bolts[ k - 1 ].points[ n >> 1 ], points[ 0 ] ); if ( d.length() < 0.9 ) for ( let i = 0; i <= n; i ++ ) points[ i ].addScaledVector( d, 1 - i / n ); }

	}

	// power: 0 to 1, how many of them there are
	update( power, dt ) {

		this.group.visible = power > 0.05;
		if ( ! this.group.visible ) return;
		this.bolts.forEach( ( b, k ) => {

			if ( ( b.left -= dt ) > 0 ) return;
			this.strike( b, k );
			const on = k < power * BOLTS.count && Math.random() < 0.85;   // a gap now and then
			for ( const { a, width } of this.skins ) this.draw( a, k, b.points, on ? width : 0 );

		} );

	}

	draw( a, k, points, width ) {

		let o = k * BOLTS.parts * 12;
		const put = ( v, w, s ) => a.setXYZ( o ++, v.x + w.x * s, v.y + w.y * s, v.z + w.z * s );
		for ( let i = 0; i < BOLTS.parts; i ++ ) {

			const from = points[ i ], to = points[ i + 1 ], w0 = width * ( i ? 1 : 0.3 ), w1 = width * ( i < BOLTS.parts - 1 ? 1 : 0.3 );   // pointed at both ends
			along.subVectors( to, from ).normalize();
			one.crossVectors( along, helper ).normalize(); two.crossVectors( along, one );
			for ( const w of [ one, two ] ) { put( from, w, w0 ); put( from, w, - w0 ); put( to, w, w1 ); put( to, w, w1 ); put( from, w, - w0 ); put( to, w, - w1 ); }

		}

		a.needsUpdate = true;

	}

}
