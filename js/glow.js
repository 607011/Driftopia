// The light of the street lamps at night. Hundreds of real lights would be far too many, so it is painted into
// one picture of the city from above, and everything solid looks up there how bright it is where it stands.
import * as THREE from 'three';

export const GLOW = {
	reach: 13,        // m around a lamp
	power: 1.3,       // brightness right below it
	color: '#ffd592',
	high: [ 4, 11 ],  // m, above the lamps it fades between these heights
	fine: 1,          // pixels per metre
	halo: 5,        // m, size of the shine around the lamp itself
	most: [ 2000, 640, 110 ],   // m, larger areas get a picture of so many m around the car only, painted anew after so many m
};

// The same for all materials, also for those of the cars, which move on to other tracks: there the power is 0
const shared = { lampMap: { value: null }, lampPower: { value: 0 }, lampArea: { value: new THREE.Vector4( 0, 0, 1, 1 ) } };

export function lampsOff() { shared.lampPower.value = 0; shared.lampMap.value = null; }

function patch( shader ) {

	Object.assign( shader.uniforms, shared );
	shader.vertexShader = shader.vertexShader.replace( 'void main() {', 'varying vec3 vLamp;\nvoid main() {' ).replace( '#include <project_vertex>', `#include <project_vertex>
	vec4 lampAt = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		lampAt = instanceMatrix * lampAt;
	#endif
	vLamp = ( modelMatrix * lampAt ).xyz;` );
	shader.fragmentShader = shader.fragmentShader.replace( 'void main() {', 'varying vec3 vLamp;\nuniform sampler2D lampMap;\nuniform float lampPower;\nuniform vec4 lampArea;\nvoid main() {' ).replace( '#include <lights_fragment_begin>', `#include <lights_fragment_begin>
	irradiance += texture2D( lampMap, ( vLamp.xz - lampArea.xy ) / lampArea.zw ).rgb * lampPower * ( 1.0 - smoothstep( ${ GLOW.high[ 0 ].toFixed( 1 ) }, ${ GLOW.high[ 1 ].toFixed( 1 ) }, vLamp.y ) ) * ( 0.65 + 0.35 * dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );` );

}

export class LampLight {

	// lamps: see lamps.js
	constructor( scene, lamps, { sweet, height } ) {

		const [ most, some ] = GLOW.most, whole = lamps.city.area, { start } = lamps.city, r = GLOW.reach;
		this.roams = whole[ 1 ] - whole[ 0 ] > most;
		const [ x0, x1, z0, z1 ] = this.roams ? [ start.x - some / 2, start.x + some / 2, start.z - some / 2, start.z + some / 2 ] : whole, k = GLOW.fine, canvas = document.createElement( 'canvas' );
		Object.assign( this, { lamps, x0: x0 - r, z0: z0 - r } );
		canvas.width = ( x1 - x0 + r * 2 ) * k; canvas.height = ( z1 - z0 + r * 2 ) * k;
		this.g = canvas.getContext( '2d' );
		this.g.setTransform( k, 0, 0, k, - this.x0 * k, - this.z0 * k );
		this.map = new THREE.CanvasTexture( canvas );
		this.map.flipY = false; this.map.generateMipmaps = false; this.map.minFilter = THREE.LinearFilter;
		shared.lampMap.value = this.map; shared.lampPower.value = GLOW.power * Math.PI; shared.lampArea.value.set( this.x0, this.z0, x1 - x0 + r * 2, z1 - z0 + r * 2 );
		this.paint();
		sweet.fog = false; sweet.userData.lit = this.map;   // goes when the scene goes

		// A halo around each of them, to be seen from afar
		const dot = document.createElement( 'canvas' ), d = dot.getContext( '2d' ), soft = d.createRadialGradient( 16, 16, 0, 16, 16, 16 );
		dot.width = dot.height = 32;
		soft.addColorStop( 0, 'rgba(255,214,140,1)' ); soft.addColorStop( 0.25, 'rgba(255,190,100,0.35)' ); soft.addColorStop( 1, 'rgba(255,170,80,0)' );
		d.fillStyle = soft; d.fillRect( 0, 0, 32, 32 );
		this.spots = new THREE.BufferAttribute( new Float32Array( lamps.list.flatMap( ( p ) => [ p.head[ 0 ], height, p.head[ 1 ] ] ) ), 3 );
		this.halo = new THREE.Points( new THREE.BufferGeometry().setAttribute( 'position', this.spots ), new THREE.PointsMaterial( { map: new THREE.CanvasTexture( dot ), size: GLOW.halo, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } ) );
		this.halo.frustumCulled = false; this.height = height;
		scene.add( this.halo );
		this.touch( scene );

	}

	// The picture goes along with the car, if it does not show the whole area
	move( x, z ) {

		const [ , some, far ] = GLOW.most, { g } = this, k = GLOW.fine, half = some / 2 + GLOW.reach;
		if ( ! this.roams || Math.hypot( x - this.x0 - half, z - this.z0 - half ) < far ) return;
		this.x0 = Math.round( x - half ); this.z0 = Math.round( z - half );
		g.setTransform( k, 0, 0, k, - this.x0 * k, - this.z0 * k );
		shared.lampArea.value.set( this.x0, this.z0, half * 2, half * 2 );
		this.paint();

	}

	// Everything below this node gets the light, also what joins later
	touch( root ) {

		root.traverse( ( { material: m } ) => { if ( m?.isMeshLambertMaterial && m.onBeforeCompile !== patch ) { m.onBeforeCompile = patch; m.needsUpdate = true; } } );

	}

	// These have just gone out or on again
	change( L ) { for ( const p of L ) { this.paint( p ); this.spots.setY( p.i, p.down ? - 99 : this.height ); } this.spots.needsUpdate = true; }

	// around: only the part lit by this lamp
	paint( around = null ) {

		const { g, lamps, map } = this, r = GLOW.reach, c = new THREE.Color( GLOW.color ), rgb = ( v ) => [ c.r, c.g, c.b ].map( ( q ) => Math.round( q * v * 255 ) ).join();
		const [ x, z, w, h ] = around ? [ Math.floor( around.head[ 0 ] - r ), Math.floor( around.head[ 1 ] - r ), r * 2 + 2, r * 2 + 2 ] : [ this.x0, this.z0, 1e4, 1e4 ];
		g.save(); g.beginPath(); g.rect( x, z, w, h ); g.clip();
		g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect( x, z, w, h );
		g.globalCompositeOperation = 'lighter';
		for ( const p of lamps.list ) {

			const [ a, b ] = p.head;
			if ( this.roams && ( a < this.x0 - r || b < this.z0 - r || a > this.x0 + GLOW.most[ 1 ] + r * 3 || b > this.z0 + GLOW.most[ 1 ] + r * 3 ) ) continue;
			if ( p.down || around && Math.max( Math.abs( a - around.head[ 0 ] ), Math.abs( b - around.head[ 1 ] ) ) > r * 2 + 2 ) continue;
			const light = g.createRadialGradient( a, b, 0, a, b, r );
			for ( const u of [ 0, 0.15, 0.3, 0.45, 0.6, 0.8, 1 ] ) light.addColorStop( u, `rgb(${ rgb( 0.75 * ( 1 - u * u ) ** 2 / ( 1 + 3 * u * u ) ) })` );
			g.fillStyle = light; g.fillRect( a - r, b - r, r * 2, r * 2 );

		}

		g.restore();
		if ( this.roams ) { g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeRect( this.x0, this.z0, GLOW.most[ 1 ] + r * 2, GLOW.most[ 1 ] + r * 2 ); }   // beyond its edge it goes on as dark
		map.needsUpdate = true;

	}

}
