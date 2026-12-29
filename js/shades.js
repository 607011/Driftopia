// Easter egg after the film They Live: a pair of sunglasses hidden near the giant sign of a city (shades in its
// order in the track data). Whoever picks it up wears it for a while: the world gets darker, and the sign shows
// what it really means (truths in ORDER, ads.js). The rules of picking up are in loot.js, car.shades is the time left.
import * as THREE from 'three';
import { ORDER } from './ads.js';

export const SHADES = {
	time: 120,        // s they stay on
	dark: 0.36,       // how much light they take away
	fade: 0.35,       // s to put them on or take them off
	tint: '#0b1410',
	stare: 5,         // s the sign has to be in view in one go for the badge
	far: 110,         // m from which it can still be read
};

// Items for Loot. Back as soon as the last pair is worn out
export function hiddenShades( city ) {

	const at = city?.order?.shades;
	return at && ORDER.truths ? [ { kind: 'shades', s: 0, x: at[ 0 ], y: 0.95, z: at[ 1 ], gone: 0, back: SHADES.time } ] : [];

}

// Has the player had the sign in view through the glasses for long enough? camera: the one the picture is drawn with
export class Stare {

	constructor() { this.time = 0; this.p = new THREE.Vector3(); }
	step( dt, city, car, camera ) {

		this.time = car.shades > 0 && ! car.falling && this.sees( city, camera ) ? this.time + dt : 0;
		return this.time >= SHADES.stare;

	}

	sees( city, camera ) {

		const { x, z, yaw } = city.order, { x: ex, y: ey, z: ez } = camera.position, y = ORDER.low + ORDER.high / 2, d = Math.hypot( ex - x, ez - z );
		// Close enough, not from the side, all of its width in the picture, and no house in between
		if ( d < 1 || d > SHADES.far || Math.abs( ( ex - x ) * Math.sin( yaw ) + ( ez - z ) * Math.cos( yaw ) ) < d * 0.3 ) return false;
		for ( const e of [ - 0.45, 0.45 ] ) {

			const { p } = this, u = x + Math.cos( yaw ) * ORDER.wide * e, v = z - Math.sin( yaw ) * ORDER.wide * e;
			p.set( u, y, v ).project( camera );
			if ( Math.abs( p.x ) > 1 || Math.abs( p.y ) > 1 || p.z > 1 || city.sight( ex, ez, u, v, ey, y ) < 1 ) return false;

		}
		return true;

	}

}

// Darkens the picture itself, not the page: the display stays bright, mirror and screenshots get dark as well
export class ShadesView {

	constructor( scene ) {

		this.on = 0;
		this.glass = new THREE.Mesh( new THREE.PlaneGeometry( 2, 2 ), new THREE.ShaderMaterial( {
			uniforms: { tint: { value: new THREE.Color( SHADES.tint ) }, dark: { value: 0 } },
			vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
			fragmentShader: 'uniform vec3 tint; uniform float dark; void main() { gl_FragColor = vec4( tint, dark ); }',
			transparent: true, depthTest: false, depthWrite: false, fog: false
		} ) );
		this.glass.frustumCulled = false; this.glass.renderOrder = 1e6; this.glass.visible = false;
		scene.add( this.glass );

	}

	update( dt, car ) {

		this.on = Math.max( 0, Math.min( 1, this.on + ( car.shades > 0 ? dt : - dt ) / SHADES.fade ) );
		this.glass.visible = this.on > 0;
		this.glass.material.uniforms.dark.value = this.on * SHADES.dark;

	}

}
