// The fog of the candles on screen (smoke.js): clouds of candy floss, one mesh for all. They clear by leaving out more
// and more pixels, which needs no sorting and suits the coarse picture, and close to the camera they are
// gone, otherwise the player would be the one who sees nothing. What comes out of the tail there are puffs of main.js.
import * as THREE from 'three';
import { SMOKE } from './smoke.js';

const NEAR = [ 7, 20 ];        // m from the camera from where on and up to where they get denser

export class SmokeView {

	constructor( scene, smoke ) {

		this.smoke = smoke; this.o = new THREE.Object3D(); this.tone = new THREE.Color();
		const geo = new THREE.IcosahedronGeometry( 1, 1 ), mat = new THREE.MeshPhongMaterial( { flatShading: true, shininess: 0, specular: '#000000', emissive: '#6a5f78', emissiveIntensity: 0.55 } );
		this.thick = new THREE.InstancedBufferAttribute( new Float32Array( SMOKE.most ), 1 ).setUsage( THREE.DynamicDrawUsage );
		geo.setAttribute( 'thick', this.thick );
		mat.onBeforeCompile = ( s ) => {

			s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nattribute float thick;\nvarying float vThick;' ).replace( '#include <project_vertex>', '#include <project_vertex>\nvThick = thick;' );
			s.fragmentShader = s.fragmentShader.replace( '#include <common>', `#include <common>
				varying float vThick;
				float sieve( vec2 p ) { vec2 a = mod( p, 2. ), b = mod( floor( p / 2. ), 2. ); return ( mod( a.x * 2. + a.y * 3., 4. ) * 4. + mod( b.x * 2. + b.y * 3., 4. ) + .5 ) / 16.; }` )
				.replace( '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
				if ( sieve( floor( gl_FragCoord.xy ) ) > vThick * smoothstep( ${ NEAR[ 0 ].toFixed( 1 ) }, ${ NEAR[ 1 ].toFixed( 1 ) }, length( vViewPosition ) ) ) discard;` );

		};
		this.mesh = new THREE.InstancedMesh( geo, mat, SMOKE.most );
		this.mesh.setColorAt( 0, this.tone.set( '#ffffff' ) );
		this.mesh.count = 0; this.mesh.frustumCulled = false; scene.add( this.mesh );

	}

	update( dt ) {

		const t = this.t = ( this.t || 0 ) + dt;
		const { smoke, mesh, o } = this, { puffs } = smoke;
		if ( ! puffs.length && ! mesh.count ) return;
		mesh.count = puffs.length;
		puffs.forEach( ( p, i ) => {

			// Each one a little different, drifting and rolling slowly
			const a = p.n * 2.4, b = ( p.n * 0.618 ) % 1, r = smoke.radius( p ), off = r * 0.4;
			o.position.set( p.x + Math.sin( a ) * off, p.y + r * 0.1 + b * r * 0.3 + p.t * 0.02, p.z + Math.cos( a ) * off );
			o.rotation.set( 0, a * 1.7 + t * 0.1 * ( b - 0.5 ), 0 );   // flat, a bank rather than a ball
			o.scale.set( r * ( 0.85 + b * 0.35 ), r * ( 0.5 + b * 0.15 ), r );
			o.updateMatrix(); mesh.setMatrixAt( i, o.matrix );
			mesh.setColorAt( i, this.tone.set( [ '#fff6fb', '#ffe3f1', '#e6ecff', '#fff6fb' ][ p.n % 4 ] ) );
			this.thick.setX( i, smoke.strength( p ) * Math.min( 1, 0.4 + p.t * 2 ) );

		} );
		mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = this.thick.needsUpdate = true;

	}

}
