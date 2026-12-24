// Coins and power-ups. Coins raise the top speed until the end of the lap, power-ups work
// at once. The rules come without graphics, so that the test driver can check them.
import * as THREE from 'three';
import { offset } from './track.js';

export const LOOT = {
	reach: 2,          // m around the car in which it picks things up
	magnetReach: 9,    // the same with a magnet
	magnetTime: 12,    // seconds
	rocketTime: 4,
	back: 15,          // seconds until something collected is back
	coinPoints: 50,    // times combo
	coinSpeed: 0.003,  // share of top speed per coin
	coinMax: 50,       // more coins only earn points
	rocketSpeed: 1.35, // multiple of top speed
};

export const POWERS = { nitro: 'Full Tank', rocket: 'Rocket', magnet: 'Coin Magnet' };

// Rows from the track data become single items with a position
export function placeLoot( track ) {

	return ( track.def.loot || [] ).flatMap( ( l ) => {

		const B = l.branch === undefined ? null : track.branches[ l.branch ], n = l.count || 1;
		const mid = B ? B.base + B.len * l.at : track.onLeg( l );
		return Array.from( { length: n }, ( _, i ) => {

			const s = mid + ( i - ( n - 1 ) / 2 ) * ( l.spacing || 5 ), p = track.at( s );
			const [ x, z ] = offset( p, ( l.side || 0 ) + Math.sin( i / Math.max( 1, n - 1 ) * Math.PI * 2 ) * ( l.swing || 0 ) );
			return { kind: l.kind, s, x, y: p.y + 0.95, z, gone: 0 };

		} );

	} );

}

export class Loot {

	constructor( track ) { this.items = placeLoot( track ); }
	reset() { for ( const q of this.items ) q.gone = 0; }
	tick( dt ) { for ( const q of this.items ) if ( q.gone > 0 ) q.gone -= dt; }

	// Everything within reach goes to this car. style books the points
	collect( car, style ) {

		if ( car.falling ) return;
		for ( const q of this.items ) {

			if ( q.gone > 0 ) continue;
			const dx = q.x - car.x, dz = q.z - car.z, reach = q.kind === 'coin' && car.magnet > 0 ? LOOT.magnetReach : LOOT.reach;
			if ( dx * dx + dz * dz > reach * reach || Math.abs( q.y - car.y ) > 3 ) continue;
			q.gone = LOOT.back;
			if ( q.kind === 'coin' ) car.coins ++;
			else if ( q.kind === 'magnet' ) car.magnet = LOOT.magnetTime;
			else if ( q.kind === 'nitro' && car.tuning.nitroTime ) car.nitro = 1;
			else car.rocket = LOOT.rocketTime;   // also instead of nitro, for cars without a tank
			style.loot( q.kind, car );

		}

	}

}

// Shows the items: spinning coins as one instanced mesh, power-ups as small models
export class LootView {

	constructor( scene, loot ) {

		this.loot = loot; this.t = 0; this.o = new THREE.Object3D();
		this.coins = loot.items.filter( ( q ) => q.kind === 'coin' );
		this.powers = loot.items.filter( ( q ) => q.kind !== 'coin' ).map( ( q ) => { const m = model( q.kind ); m.position.set( q.x, q.y + 0.3, q.z ); scene.add( m ); return { q, m }; } );
		if ( ! this.coins.length ) return;
		const lit = ( color ) => new THREE.MeshLambertMaterial( { color, flatShading: true, emissive: color, emissiveIntensity: 0.35 } );
		this.rim = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.62, 0.62, 0.16, 12 ).rotateX( Math.PI / 2 ), lit( '#ffc21f' ), this.coins.length );
		this.face = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.42, 0.42, 0.2, 6 ).rotateX( Math.PI / 2 ), lit( '#fff08a' ), this.coins.length );
		for ( const m of [ this.rim, this.face ] ) { m.frustumCulled = false; m.castShadow = true; scene.add( m ); }

	}

	update( dt ) {

		this.t += dt;
		this.coins.forEach( ( q, i ) => {

			// Shrinks away when collected, grows back before it can be taken again
			const k = q.gone > 0 ? Math.max( 0, 1 - q.gone ) * 0.6 : 1;
			this.o.position.set( q.x, q.y + Math.sin( this.t * 3 + i ) * 0.1, q.z );
			this.o.rotation.y = this.t * 3 + i * 0.5; this.o.scale.setScalar( k ); this.o.updateMatrix();
			this.rim.setMatrixAt( i, this.o.matrix ); this.face.setMatrixAt( i, this.o.matrix );

		} );
		if ( this.rim ) this.rim.instanceMatrix.needsUpdate = this.face.instanceMatrix.needsUpdate = true;
		for ( const { q, m } of this.powers ) { m.visible = q.gone <= 0; m.rotation.y = this.t * 2; m.position.y = q.y + 0.35 + Math.sin( this.t * 2.5 ) * 0.15; }

	}

}

function model( kind ) {

	const g = new THREE.Group(), put = ( geo, color, x = 0, y = 0, z = 0 ) => {

		const m = new THREE.Mesh( geo, new THREE.MeshLambertMaterial( { color, flatShading: true, emissive: color, emissiveIntensity: 0.25 } ) );
		m.position.set( x, y, z ); m.castShadow = true; g.add( m );
		return m;

	};

	if ( kind === 'nitro' ) {

		put( new THREE.CylinderGeometry( 0.5, 0.5, 1.3, 9 ), '#1fa8ff' ); put( new THREE.CylinderGeometry( 0.53, 0.53, 0.35, 9 ), '#fff6fb' );
		put( new THREE.CylinderGeometry( 0.18, 0.45, 0.35, 9 ), '#1fa8ff', 0, 0.8 ); put( new THREE.CylinderGeometry( 0.2, 0.2, 0.25, 7 ), '#ffe135', 0, 1.05 );

	} else if ( kind === 'rocket' ) {

		put( new THREE.CylinderGeometry( 0.42, 0.42, 1.2, 9 ), '#fff6fb' ); put( new THREE.ConeGeometry( 0.44, 0.7, 9 ), '#ff2f4e', 0, 0.95 );
		for ( const a of [ 0, 1, 2 ] ) { const f = put( new THREE.BoxGeometry( 0.12, 0.6, 0.5 ), '#ff2f4e', Math.sin( a * 2.094 ) * 0.55, - 0.45, Math.cos( a * 2.094 ) * 0.55 ); f.rotation.y = a * 2.094; }
		put( new THREE.ConeGeometry( 0.3, 0.7, 7 ).rotateX( Math.PI ), '#ff8a1f', 0, - 0.95 );

	} else {

		put( new THREE.TorusGeometry( 0.55, 0.2, 6, 10, Math.PI ).rotateZ( Math.PI ), '#ff2f4e' );
		for ( const x of [ - 0.55, 0.55 ] ) { put( new THREE.CylinderGeometry( 0.2, 0.2, 0.5, 6 ), '#ff2f4e', x, 0.25 ); put( new THREE.CylinderGeometry( 0.21, 0.21, 0.25, 6 ), '#fff6fb', x, 0.6 ); }

	}

	return g;

}
