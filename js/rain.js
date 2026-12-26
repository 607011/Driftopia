// Rain: grey sky, drops, splashes and a wet road. Laid over a finished world like night.js, and
// goes together with it. In multiplayer only on tracks with rain: 'on'. What it does to the car: WET in setup.js.
import * as THREE from 'three';
import { pixels, ribbon } from './world.js';
import { offset } from './track.js';

export const RAIN = {
	drops: 900,
	box: [ 44, 22, 44 ],   // m, the drops fall in a box around the camera
	fall: 26,              // m/s
	wind: [ 5, 2 ],        // m/s
	streak: 1 / 45,        // s, exposure time: how long a drop is drawn
	sun: 0.3, sky: 0.72,   // share of the light that gets through the clouds
	haze: [ 25, 210 ],     // m, from where to where everything sinks into the rain
	splashes: 220,         // per second, on the road around the car
	spray: 90,             // per second, behind the wheels at 180 km/h
};

const CLOUDS = [ '#8f93b4', '#9da1c0', '#a9adca' ], HAZE = '#aeb2cc';
const DARK = [ '#0a0d20', '#0d1128', '#111530' ], DARKHAZE = '#0a0d22';
const mod = ( a, n ) => ( ( a % n ) + n ) % n;

function cloudySky( [ top, mid, low ], haze ) {

	return pixels( 512, 256, ( px ) => {

		for ( let y = 0; y < 256; y ++ ) px( y < 60 ? top : y < 92 ? mid : y < 112 ? low : haze, 0, y, 512 );
		for ( let i = 0; i < 260; i ++ ) {

			const w = 18 + Math.random() * 60 | 0, x = Math.random() * ( 512 - w ) | 0, y = 24 + Math.random() * 78 | 0;
			px( [ top, mid, low ][ i % 3 ], x, y, w, 2 + Math.random() * 4 | 0 );

		}

	} );

}

export class Rain {

	constructor( scene, world, track, fx, night, cars = 1 ) {

		Object.assign( this, { track, due: 0, sprayDue: 0, i: 0 } );
		const { sun, hemi, dome } = world, [ clouds, haze ] = night ? [ DARK, DARKHAZE ] : [ CLOUDS, HAZE ];
		if ( night ) scene.fog.far *= 0.8;   // the light belongs to night.js
		else { sun.intensity *= RAIN.sun; hemi.intensity *= RAIN.sky; hemi.color.set( '#dfe4ff' ); [ scene.fog.near, scene.fog.far ] = RAIN.haze; }
		scene.fog.color.set( haze );
		for ( const o of dome.children ) o.visible = false;   // no moon behind the clouds
		dome.material.map.dispose();
		dome.material.map = cloudySky( clouds, haze );
		dome.material.map.generateMipmaps = false; dome.material.map.minFilter = THREE.NearestFilter;

		// The road gets darker, with pale patches where the water stands. The shine picks up the headlights
		for ( const m of world.roads ) m.color.multiplyScalar( 0.68 );
		const water = pixels( 80, 128, ( px ) => { for ( let i = 0; i < 46; i ++ ) { const w = 3 + Math.random() * 12 | 0, x = 6 + Math.random() * ( 66 - w ) | 0, y = 2 + Math.random() * 120 | 0; px( '#ffffff', x, y, w, 2 ); px( '#ffffff', x + 1, y - 1, w - 2, 4 ); } } );
		const sheen = new THREE.MeshPhongMaterial( { map: water, color: night ? '#5a6cb0' : '#c3caf0', specular: '#ffffff', shininess: 25, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
		const wet = new THREE.Mesh( ribbon( track, 0, track.length, 0.6, 0.02, 16 ), sheen );
		wet.receiveShadow = true;
		scene.add( wet );

		// Drift smoke turns into spray, tyre marks hardly show
		const c = [ '#ffffff', '#dfe8ff', '#c8d6ff', '#eef3ff' ].map( ( x ) => new THREE.Color( x ) );
		for ( let i = 0; i < fx.N; i ++ ) fx.dust.setColorAt( i, c[ i % 4 ] );
		fx.dust.instanceColor.needsUpdate = true;
		fx.marks.material.opacity *= 0.4;
		this.fx = fx;

		// Drops: fixed points that get wrapped around the camera, each drawn as a line
		const [ w, h, d ] = RAIN.box;
		this.drops = Array.from( { length: RAIN.drops }, () => [ Math.random() * w, Math.random() * h, Math.random() * d, 0.85 + Math.random() * 0.3 ] );
		this.pos = new THREE.BufferAttribute( new Float32Array( RAIN.drops * 6 ), 3 ).setUsage( THREE.DynamicDrawUsage );
		this.lines = new THREE.LineSegments( new THREE.BufferGeometry().setAttribute( 'position', this.pos ), new THREE.LineBasicMaterial( { color: night ? '#6f82c8' : '#f4f7ff', transparent: true, opacity: night ? 0.4 : 0.6, depthWrite: false } ) );
		this.lines.frustumCulled = false;
		scene.add( this.lines );

		// Splashes on the road
		this.splash = new THREE.InstancedMesh( new THREE.BoxGeometry( 0.16, 0.1, 0.16 ), new THREE.MeshLambertMaterial( { color: '#e6edff' } ), 60 * cars );
		this.splash.frustumCulled = false;
		this.p = Array.from( { length: 60 * cars }, () => ( { life: 0 } ) );
		this.o = new THREE.Object3D();
		scene.add( this.splash );
		this.t = 0;

	}

	update( car, camera, dt ) { this.tick( [ car ], dt ); this.fall( car, camera ); }

	// The drops as this camera sees them, once per pane
	fall( car, camera ) {

		const { pos: { array: a }, drops } = this, [ w, h, d ] = RAIN.box, [ wx, wz ] = RAIN.wind, c = camera.position;
		drops.forEach( ( [ x, y, z, k ], i ) => {

			// World-fixed position, wrapped into the box around the camera
			const px = c.x - w / 2 + mod( x + wx * this.t - c.x, w ), py = c.y - h / 2 + mod( y - RAIN.fall * k * this.t - c.y, h ), pz = c.z - d / 2 + mod( z + wz * this.t - c.z, d );
			// The faster you go, the more the drops come at you
			const e = RAIN.streak, j = i * 6;
			a[ j ] = px; a[ j + 1 ] = py; a[ j + 2 ] = pz;
			a[ j + 3 ] = px - ( wx - car.vx ) * e; a[ j + 4 ] = py + RAIN.fall * k * e; a[ j + 5 ] = pz - ( wz - car.vz ) * e;

		} );
		this.pos.needsUpdate = true;

	}

	// Everything on the road
	tick( cars, dt ) {

		this.t += dt;
		const { track, o } = this;
		for ( const car of cars ) for ( this.due += dt * RAIN.splashes; this.due >= 1; this.due -- ) {

			const s = track.ahead( car.where.s, Math.random() * 34 - 6, car.route ), p = track.at( s ), [ x, z ] = offset( p, ( Math.random() * 2 - 1 ) * ( track.halfAt( s ) - 0.4 ) );
			this.p[ this.i ++ % this.p.length ] = { x, y: p.y + 0.06, z, life: 1 };

		}

		this.p.forEach( ( p, i ) => {

			p.life = Math.max( 0, p.life - dt * 6 );
			o.position.set( p.x || 0, ( p.y || 0 ) + ( 1 - p.life ) * 0.18, p.z || 0 ); o.scale.setScalar( p.life ); o.updateMatrix();
			this.splash.setMatrixAt( i, o.matrix );

		} );
		this.splash.instanceMatrix.needsUpdate = true;

		// Spray behind the rear wheels
		for ( const car of cars ) if ( car.grounded && car.speed > 6 ) for ( this.sprayDue += dt * RAIN.spray * Math.min( 1.5, car.speed / 20 ); this.sprayDue >= 1; this.sprayDue -- ) {

			const side = Math.random() < 0.5 ? - 0.5 : 0.5, sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
			this.fx.puff( car.x - sin * 0.9 - cos * side, car.y - 0.5, car.z - cos * 0.9 + sin * side, 0.7 );

		}

	}

}
