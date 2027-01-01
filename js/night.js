// Night, from sunset on: headlights, and a few things that glow by themselves. Laid over a finished world after
// daylight.js, which sees to sky and moonlight; the day is not touched.
import * as THREE from 'three';
import { LampLight } from './glow.js';

export const NIGHT = {
	moon: 0.1,           // brightness of the moon, casts the shadows
	sky: 0.05,           // glow from all sides, keeps silhouettes visible
	haze: [ 20, 170 ],   // m, from where to where everything sinks into the dark
	lean: 0.45,          // share by which the headlights follow the direction of travel in a drift
	inside: 0.07,        // share of the light at the rear in the driver's view, otherwise it floods the cockpit
	glow: 0.7,           // factor for boards, arches and posts
	flood: { sun: 2.3, sky: 1.35, haze: 420, color: '#f6f4ff', soon: 4 },   // floodlights of a stadium: from above, from all sides, how far one can see (m), how much sooner than the dark they are at full power. No car has headlights then (the user's explicit wish)
	flash: 5,            // how quickly the light of a speed camera fades
};

// Headlights: brightness, half cone angle in radians, reach in m
const LAMPS = {
	buggy: [ 1, 0.5, 75 ], muscle: [ 1.1, 0.46, 85 ],
	eiswagen: [ 1, 0.56, 70 ], zitrusbus: [ 1.25, 0.66, 75 ], formel: [ 1.35, 0.34, 120 ],
	grandprix: [ 1.5, 0.34, 135 ], raid: [ 1.35, 0.6, 90 ], gruppeb: [ 1.5, 0.5, 110 ],
	pfefferpony: [ 1.4, 0.48, 100 ], rauchlaster: [ 1.4, 0.54, 95 ],
	rhabarber: [ 1.35, 0.5, 105 ], kobra: [ 1.05, 0.52, 85 ], elfer: [ 1.45, 0.44, 115 ], zehner: [ 1.5, 0.45, 120 ], minze: [ 1.45, 0.46, 115 ], nachtschicht: [ 1.6, 0.46, 125 ], van: [ 1.45, 0.64, 85 ], familie: [ 1.2, 0.52, 90 ], stromer: [ 1.4, 0.5, 110 ], kirsche: [ 1.25, 0.52, 95 ], marmelade: [ 1.05, 0.54, 80 ], kaefer: [ 1.6, 0.6, 110 ], pappe: [ 0.8, 0.58, 60 ], ram: [ 1.45, 0.52, 100 ], cabrio: [ 1.1, 0.54, 85 ], duese: [ 1.2, 0.5, 90 ], ape: [ 0.8, 0.6, 55 ], streife: [ 1.3, 0.52, 95 ], verfolger: [ 1.4, 0.5, 105 ],
	matcha: [1.2, 0.54, 90], saeure: [1.5, 0.48, 110], dumango: [1.6, 0.58, 105], traube: [1.6, 0.46, 125], stockcar: [1.3, 0.42, 110], sattelzug: [ 1.35, 0.64, 80 ], gliederzug: [ 1.35, 0.64, 80 ],
};

export class Night {

	// cars: [ { model, vehicle } ]. A single car gets two beams, several get one each: lights are expensive
	// lamps: street lamps of a city
	// dark: 0 to 1, see sun.js. At dusk everything glows less, there is still light enough
	constructor( scene, world, cars, lamps = null, dark = 1 ) {

		this.world = world; this.white = 0; this.inside = false;   // inside: the first car is seen from its driver's seat
		const k = 0.3 + 0.7 * dark;
		// Things that glow: userData.glow is set in world.js
		const done = new Set();
		scene.traverse( ( { material: m } ) => {

			if ( ! m?.userData.glow || done.has( m ) ) return;
			done.add( m );
			m.emissive.set( '#ffffff' ); if ( m.map ) m.emissiveMap = m.userData.lit || m.map; else m.emissive.copy( m.color );
			m.emissiveIntensity = m.userData.glow * NIGHT.glow * k;
			m.needsUpdate = true;

		} );
		this.nitro = new THREE.Color( '#ff6fe0' ); this.bolt = new THREE.Color( '#7ab4ff' ); this.stop = new THREE.Color( '#ff1a2e' );
		this.rigs = cars.map( ( { model, vehicle, beams: count = cars.length > 1 ? 1 : 2 } ) => {

			this.lamps( model );

			// The beams start higher up and further back than the lamps: at lamp height they would only graze the road
			const [ power, angle, reach ] = LAMPS[ vehicle ], sides = world.flood ? [] : count === 1 ? [ 0 ] : [ - 1, 1 ], full = power * 80 * ( count === 1 ? 1.7 : 1 );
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
		if ( lamps ) this.streets = new LampLight( scene, lamps, world.lamps, k );
		this.update( cars.map( () => ( { skid: 0 } ) ), 0 );

	}

	// Headlamps glow, also those of cars without beams
	lamps( model ) { if ( ! this.world.flood ) model.root.traverse( ( { material: m } ) => { if ( m?.emissive && m.color.getHexString() === 'fffbd0' ) m.emissive.copy( m.color ); } ); this.streets?.touch( model.root ); }

	// cars in the same order as for the constructor
	update( cars, dt ) {

		this.rigs.forEach( ( rig, i ) => this.shine( rig, cars[ i ], this.inside && ! i ? NIGHT.inside : 1 ) );
		this.white = Math.max( 0, this.white - dt * NIGHT.flash * Math.max( 0.15, this.white ) );
		this.world.hemi.intensity = this.world.ambient + this.white * 3;

	}

	shine( { model, beams, rear, full, reach }, car, back = 1 ) {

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
		rear.intensity = back * ( flare > 0.05 ? flare * ( 20 + Math.random() * 8 ) : car.braking ? 7 : 0 );

	}

	// The flash of a speed camera briefly turns night into day
	flash() { this.white = 1; this.world.hemi.intensity = this.world.ambient + 3; }

}
