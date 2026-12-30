// The light of the day on screen, by the height of the sun (sun.js): sky, sun or moon, haze, shadows. Laid over a
// finished world, before night.js and rain.js.
import * as THREE from 'three';
import { pixels } from './world.js';
import { NIGHT } from './night.js';
import { SUN } from './sun.js';

const TOP = '#060923', HAZE = '#070a26', ROWS = 64, COLS = 64;
const DUSK = [ '#5b45a8', '#ff6a94', '#ffa14d' ];   // zenith, half way down, horizon
const mix = ( a, b, k ) => new THREE.Color( a ).lerp( new THREE.Color( b ), k );
const starry = ( y ) => y < 120 ? '#03051a' : y < 192 ? '#04071e' : y < 240 ? TOP : HAZE;   // y of 512

// bands: the six colours of the day. The glow of a low sun is strongest around it, at the horizon
function sky( bands, L ) {

	const flat = Math.hypot( L.x, L.z ) || 1;
	return pixels( 1024, 512, ( px ) => {

		for ( let r = 0; r < ROWS; r ++ ) {

			const y = r * 8, t = Math.min( 1, y / 256 ), day = bands[ Math.min( 5, Math.max( 0, Math.floor( ( Math.floor( y / 16 ) - 3 ) / 2.2 ) ) ) ];
			const dusk = t < 0.6 ? mix( DUSK[ 0 ], DUSK[ 1 ], t / 0.6 ) : mix( DUSK[ 1 ], DUSK[ 2 ], ( t - 0.6 ) / 0.4 );
			for ( let c = 0; c < COLS; c ++ ) {

				const a = ( c + 0.5 ) / COLS * Math.PI * 2, near = Math.max( 0, ( L.z * Math.sin( a ) - L.x * Math.cos( a ) ) / flat ) ** 2;
				const lit = L.warm * ( 0.3 + 0.6 * near ) * ( 0.35 + 0.65 * t );
				px( `#${ mix( day, dusk, lit ).lerp( new THREE.Color( starry( y ) ), L.dark * ( 1 - 0.6 * L.warm * near * t ) ).getHexString() }`, c * 16, y, 16, 8 );

			}

		}

		if ( L.dark > 0.3 ) for ( let i = 0; i < 700 * L.dark; i ++ ) px( [ '#ffffff', '#b9ccff', '#ffd9ef', '#6d7fc4' ][ i % 4 ], Math.random() * 1022 | 0, 20 + Math.random() * 215 | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2 );

	} );

}

// L: see sunlight in sun.js
export function daylight( scene, world, L ) {

	const { sun, hemi, dome, aim } = world, { warm, dark, high } = L, { fog } = scene, moon = high < - 1;
	// Light from the sun, or from the moon once it is gone. A low one stands further off, or high houses would be behind it
	const dir = moon ? new THREE.Vector3( ...SUN.moon ).normalize() : new THREE.Vector3( L.x, 0, L.z ).setLength( Math.cos( Math.max( SUN.least, high ) * Math.PI / 180 ) ).setY( Math.sin( Math.max( SUN.least, high ) * Math.PI / 180 ) );
	if ( world.flood && moon ) dir.set( dir.x * 0.3, 1, dir.z * 0.3 ).normalize();   // floodlights shine from above, on both sides of a banked bend
	const far = Math.min( 220, Math.max( 69, 25 * Math.hypot( dir.x, dir.z ) / dir.y ) ), { shadow } = sun;
	aim.copy( dir ).multiplyScalar( far );
	shadow.camera.far = far + 61; shadow.camera.updateProjectionMatrix();
	shadow.bias = - 0.258 / ( shadow.camera.far - 1 );   // the same in metres
	shadow.normalBias = high < 35 && ! moon ? 0.08 : 0;   // or flat ground would shade itself
	sun.color = moon ? new THREE.Color( '#9db8ff' ) : mix( '#fff4d8', '#ff9a4d', warm * 0.8 );
	sun.intensity = moon ? NIGHT.moon * dark : sun.intensity * L.shine;
	world.ambient = hemi.intensity = hemi.intensity * L.sky + NIGHT.sky * dark;   // night.js and rain.js go by it
	hemi.color.lerp( new THREE.Color( '#ffc4b8' ), warm * 0.5 ).lerp( new THREE.Color( '#7f98ff' ), dark );
	hemi.groundColor.lerp( new THREE.Color( '#3a2c78' ), dark );
	fog.color.lerp( new THREE.Color( '#ff9d7a' ), warm * 0.5 ).lerp( new THREE.Color( HAZE ), dark );
	fog.near += ( NIGHT.haze[ 0 ] - fog.near ) * dark; fog.far += ( NIGHT.haze[ 1 ] - fog.far ) * dark;
	if ( world.flood && dark ) {

		// They are switched on, not turned up with the dark
		const F = NIGHT.flood, white = new THREE.Color( F.color ), on = Math.min( 1, dark * F.soon ), more = ( v, by ) => v + ( Math.max( v, by ) - v ) * on;
		sun.intensity = more( sun.intensity, F.sun ); sun.color.lerp( white, on * 0.9 ); hemi.color.lerp( white, on * 0.85 );
		world.ambient = hemi.intensity = more( hemi.intensity, F.sky );
		fog.far = more( fog.far, F.haze );
		scene.getObjectByName( 'floodlight' ).visible = true;

	}
	if ( warm || dark ) {

		dome.material.map.dispose();
		dome.material.map = sky( world.sky, L );
		dome.material.map.generateMipmaps = false; dome.material.map.minFilter = THREE.NearestFilter;

	}

	const disc = ( r, color, v ) => { const m = new THREE.Mesh( new THREE.CircleGeometry( r, 14 ), new THREE.MeshBasicMaterial( { color, fog: false } ) ); m.position.copy( v ).setLength( 395 ); m.lookAt( 0, 0, 0 ); dome.add( m ); };
	if ( high > - 4 ) disc( 19, mix( '#fffbe0', '#ffe04a', warm ), new THREE.Vector3( L.x, L.y, L.z ) );
	if ( dark > 0.3 ) disc( 17, '#fff6d6', new THREE.Vector3( ...SUN.moon ) );
	// Snow caps and the like are unlit
	if ( warm || dark ) scene.traverse( ( { material: m } ) => { if ( m?.userData?.far ) m.color.lerp( new THREE.Color( '#ff9a7a' ), warm * 0.35 ).lerp( new THREE.Color( '#1a2140' ), dark ); } );

}
