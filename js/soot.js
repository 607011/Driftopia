// Black smoke from the chimney of the smoker (`rauchlaster`), all the time, whether it stands or drives. Standing it goes
// straight up, driving it stays behind and becomes a plume, the flatter the faster. Display only: the police see
// right through it, their fog is smoke.js. It clears quickly and is gone close to the camera, like that fog.
import * as THREE from 'three';
import { sieved } from './smokeview.js';

export const SOOT = {
	time: 13, way: 1.5,        // puffs per second, and per metre driven
	stay: 2.4, haste: 0.07,    // how long one lasts in s, less with the speed in m/s
	rise: 1.5, drag: 0.12,     // how fast it rises in m/s, share of the car's speed it takes along
	size: [ 0.1, 0.65 ],       // radius fresh out of the chimney and in the end
	near: [ 2.5, 6.5 ],        // m from the camera from where on and up to where it gets denser
	most: 120,                 // puffs per chimney
};

const mouth = new THREE.Vector3(), TONES = [ '#0d0b0f', '#1a161c', '#262029' ].map( ( c ) => new THREE.Color( c ) );

export class Soot {

	constructor( scene, chimneys = 1 ) {

		this.puffs = []; this.most = SOOT.most * chimneys; this.from = new WeakMap(); this.n = 0; this.o = new THREE.Object3D();
		this.mesh = sieved( new THREE.IcosahedronGeometry( 1, 0 ), this.most, SOOT.near, { emissive: '#0a080c' } );
		scene.add( this.mesh );

	}

	// What comes out of this model's chimney, if it has one. lit: not under water
	feed( model, dt, lit = true ) {

		if ( ! this.from.has( model ) ) this.from.set( model, { pipe: model.body.getObjectByName( 'chimney' ), due: 0 } );
		const f = this.from.get( model );
		if ( ! f.pipe || dt <= 0 ) return;
		f.pipe.updateWorldMatrix( true, false ); f.pipe.localToWorld( mouth.set( 0, 0.27, 0 ) );
		const { x, y, z } = mouth, dx = x - f.x, dy = y - f.y, dz = z - f.z, way = Math.hypot( dx, dy, dz );
		Object.assign( f, { x, y, z } );
		if ( ! lit || ! ( way < 6 ) ) return;   // the first time, or put somewhere else
		const speed = way / dt, first = f.due;
		f.due += dt * SOOT.time + way * SOOT.way;
		for ( let k = Math.floor( first ) + 1; k <= f.due; k ++ ) {

			const back = 1 - ( k - first ) / ( f.due - first ), take = SOOT.drag / dt, n = this.n ++;   // spread along the way since the last picture
			if ( this.puffs.length >= this.most ) this.puffs.shift();
			this.puffs.push( { n, x: x - dx * back, y: y - dy * back, z: z - dz * back, vx: dx * take + Math.sin( n * 2.4 ) * 0.22, vz: dz * take + Math.cos( n * 2.4 ) * 0.22, t: back * dt, stay: SOOT.stay / ( 1 + speed * SOOT.haste ) } );

		}
		f.due %= 1;

	}

	update( dt ) {

		const { mesh, o } = this, [ small, large ] = SOOT.size;
		if ( ! this.puffs.length && ! mesh.count ) return;
		for ( const p of this.puffs ) { p.t += dt; p.x += p.vx * dt; p.y += SOOT.rise * dt; p.z += p.vz * dt; }
		this.puffs = this.puffs.filter( ( p ) => p.t < p.stay );
		mesh.count = this.puffs.length;
		this.puffs.forEach( ( p, i ) => {

			const u = p.t / p.stay;
			o.position.set( p.x, p.y, p.z ); o.rotation.set( p.n * 1.3, p.n * 2.1 + p.t, 0 ); o.scale.setScalar( small + ( large - small ) * Math.sqrt( u ) ); o.updateMatrix();
			mesh.setMatrixAt( i, o.matrix ); mesh.setColorAt( i, TONES[ p.n % 3 ] ); mesh.thick.setX( i, ( 1 - u ) ** 1.4 );

		} );
		mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = mesh.thick.needsUpdate = true;

	}

}
