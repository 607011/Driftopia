// Night: faint moonlight, headlights, and a few things that glow by themselves.
// Laid over a finished world; the day is not touched.
import * as THREE from 'three';
import { pixels } from './world.js';
import { LampLight } from './glow.js';

export const NIGHT = {
	moon: 0.1,           // brightness of the moon, casts the shadows
	sky: 0.05,           // glow from all sides, keeps silhouettes visible
	haze: [ 20, 170 ],   // m, from where to where everything sinks into the dark
	lean: 0.45,          // share by which the headlights follow the direction of travel in a drift
	glow: 0.7,           // factor for boards, arches and posts
	flash: 5,            // how quickly the light of a speed camera fades
};

// Headlights: brightness, half cone angle in radians, reach in m
const LAMPS = {
	buggy: [ 1, 0.5, 75 ], muscle: [ 1.1, 0.46, 85 ], kart: [ 0.7, 0.54, 55 ],
	eiswagen: [ 1, 0.56, 70 ], zitrusbus: [ 1.25, 0.66, 75 ], formel: [ 1.35, 0.34, 120 ],
	grandprix: [ 1.5, 0.34, 135 ], raid: [ 1.35, 0.6, 90 ], gruppeb: [ 1.5, 0.5, 110 ],
	pfefferpony: [ 1.4, 0.48, 100 ], rauchlaster: [ 1.4, 0.54, 95 ],
	rhabarber: [ 1.35, 0.5, 105 ], elfer: [ 1.45, 0.44, 115 ], zehner: [ 1.5, 0.45, 120 ], nachtschicht: [ 1.6, 0.46, 125 ], van: [ 1.45, 0.64, 85 ], familie: [ 1.2, 0.52, 90 ], stromer: [ 1.4, 0.5, 110 ], kirsche: [ 1.25, 0.52, 95 ], marmelade: [ 1.05, 0.54, 80 ], pappe: [ 0.8, 0.58, 60 ], ram: [ 1.45, 0.52, 100 ], cabrio: [ 1.1, 0.54, 85 ], duese: [ 1.2, 0.5, 90 ], ape: [ 0.8, 0.6, 55 ], streife: [ 1.3, 0.52, 95 ], verfolger: [ 1.4, 0.5, 105 ],
	sattelzug: [ 1.35, 0.64, 80 ], gliederzug: [ 1.35, 0.64, 80 ],
};

const SKY = '#060923', HAZE = '#070a26';

function starrySky() {

	return pixels( 1024, 512, ( px ) => {

		for ( let y = 0; y < 512; y ++ ) px( y < 120 ? '#03051a' : y < 192 ? '#04071e' : y < 240 ? SKY : HAZE, 0, y, 1024 );
		for ( let i = 0; i < 700; i ++ ) px( [ '#ffffff', '#b9ccff', '#ffd9ef', '#6d7fc4' ][ i % 4 ], Math.random() * 1022 | 0, 20 + Math.random() * 215 | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2 );

	} );

}

export class Night {

	// cars: [ { model, vehicle } ]. A single car gets two beams, several get one each: lights are expensive
	// lamps: street lamps of a city
	constructor( scene, world, cars, lamps = null ) {

		this.world = world; this.white = 0;
		const { sun, hemi, dome } = world;
		sun.color.set( '#9db8ff' ); sun.intensity = NIGHT.moon;
		hemi.color.set( '#7f98ff' ); hemi.groundColor.set( '#3a2c78' );
		scene.fog.color.set( HAZE ); [ scene.fog.near, scene.fog.far ] = NIGHT.haze;

		dome.material.map.dispose();
		dome.material.map = starrySky();
		dome.material.map.generateMipmaps = false; dome.material.map.minFilter = THREE.NearestFilter;
		const moon = new THREE.Mesh( new THREE.CircleGeometry( 17, 14 ), new THREE.MeshBasicMaterial( { color: '#fff6d6', fog: false } ) );
		moon.position.set( 32, 55, - 26 ).setLength( 395 );   // where its light comes from
		moon.lookAt( 0, 0, 0 );
		dome.add( moon );

		// Things that glow: userData.glow is set in world.js
		const done = new Set();
		scene.traverse( ( { material: m } ) => {

			if ( m?.userData.far ) m.color.set( '#1a2140' );   // snow caps in the moonlight
			if ( ! m?.userData.glow || done.has( m ) ) return;
			done.add( m );
			m.emissive.set( '#ffffff' ); if ( m.map ) m.emissiveMap = m.userData.lit || m.map; else m.emissive.copy( m.color );
			m.emissiveIntensity = m.userData.glow * NIGHT.glow;
			m.needsUpdate = true;

		} );
		this.nitro = new THREE.Color( '#ff6fe0' ); this.bolt = new THREE.Color( '#7ab4ff' ); this.stop = new THREE.Color( '#ff1a2e' );
		this.rigs = cars.map( ( { model, vehicle, beams: count = cars.length > 1 ? 1 : 2 } ) => {

			this.lamps( model );

			// The beams start higher up and further back than the lamps: at lamp height they would only graze the road
			const [ power, angle, reach ] = LAMPS[ vehicle ], sides = count === 1 ? [ 0 ] : [ - 1, 1 ], full = power * 80 * ( count === 1 ? 1.7 : 1 );
			const beams = sides.map( ( side ) => {

				const l = new THREE.SpotLight( '#fff0c4', full, reach, angle, 0.8, 0.85 );
				l.userData.side = side;
				scene.add( l, l.target );
				return l;

			} );
			// One light at the rear for nitro and brakes; always present, because switching lights on and off recompiles all materials
			const rear = new THREE.PointLight( '#ff3fd0', 0, 26, 1.2 );
			scene.add( rear );
			return { model, beams, rear, full, reach };

		} );
		if ( lamps ) this.streets = new LampLight( scene, lamps, world.lamps );
		this.update( cars.map( () => ( { skid: 0 } ) ), 0 );

	}

	// Headlamps glow, also those of cars without beams
	lamps( model ) { model.root.traverse( ( { material: m } ) => { if ( m?.emissive && m.color.getHexString() === 'fffbd0' ) m.emissive.copy( m.color ); } ); this.streets?.touch( model.root ); }

	// cars in the same order as for the constructor
	update( cars, dt ) {

		this.rigs.forEach( ( rig, i ) => this.shine( rig, cars[ i ] ) );
		this.white = Math.max( 0, this.white - dt * NIGHT.flash * Math.max( 0.15, this.white ) );
		this.world.hemi.intensity = NIGHT.sky + this.white * 3;

	}

	shine( { model, beams, rear, full, reach }, car ) {

		if ( car.gone ) { for ( const l of [ ...beams, rear ] ) l.intensity = 0; return; }   // the police before they turn up
		const { root, flare = 0 } = model, m = root.matrixWorld, lean = Math.max( - 1, Math.min( 1, car.skid ) ) * NIGHT.lean;
		root.updateMatrixWorld();
		for ( const l of beams ) {

			const { side } = l.userData, a = side * 0.1 - lean;
			l.position.set( side * 0.45, 2.5, 0.3 ).applyMatrix4( m );
			l.target.position.set( side * 0.45 + Math.sin( a ) * 20, 0.6, 0.3 + Math.cos( a ) * 20 ).applyMatrix4( m );
			l.intensity = full * ( 1 + flare * 0.4 );   // nitro is the high beam
			l.distance = reach * ( 1 + flare * 0.5 );

		}

		let tow = model.trailer;
		while ( tow?.next ) tow = tow.next;
		rear.position.set( 0, 1.3, tow ? - 4.6 : - 2.4 ).applyMatrix4( tow ? tow.group.matrixWorld : m );
		rear.color.copy( flare > 0.05 ? model.electric ? this.bolt : this.nitro : this.stop );
		rear.intensity = flare > 0.05 ? flare * ( 20 + Math.random() * 8 ) : car.braking ? 7 : 0;

	}

	// The flash of a speed camera briefly turns night into day
	flash() { this.white = 1; this.world.hemi.intensity = NIGHT.sky + 3; }

}
