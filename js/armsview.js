// Oil slicks, Iskandy missiles and explosions on screen. The rules are in arms.js
import * as THREE from 'three';
import { model } from './loot.js';
import { ARMS } from './arms.js';

const UP = new THREE.Vector3( 0, 1, 0 );

export class ArmsView {

	constructor( scene, arms, fx ) {

		Object.assign( this, { scene, arms, fx, t: 0, oil: new Map(), missiles: new Map(), booms: [], way: new THREE.Vector3() } );
		// A puddle with a wavy edge and a rainbow sheen
		const blob = ( r, n, y, seed ) => {

			const shape = new THREE.Shape( Array.from( { length: n }, ( _, i ) => { const a = i / n * Math.PI * 2, k = r * ( 0.88 + 0.08 * Math.sin( a * 2 + seed ) + 0.07 * Math.sin( a * 3 + seed * 2 ) ); return new THREE.Vector2( Math.cos( a ) * k, Math.sin( a ) * k ); } ) );
			return new THREE.ShapeGeometry( shape ).rotateX( - Math.PI / 2 ).translate( 0, y, 0 );

		};

		const skin = ( color ) => new THREE.MeshLambertMaterial( { color, emissive: color, emissiveIntensity: 0.25 } );
		this.puddle = [ [ blob( ARMS.oilRadius, 22, 0.06, 2.4 ), skin( '#17101f' ) ], [ blob( ARMS.oilRadius * 0.66, 18, 0.075, 3.7 ), skin( '#5b2f9c' ) ], [ blob( ARMS.oilRadius * 0.45, 16, 0.09, 1.9 ), skin( '#1f8fa8' ) ], [ blob( ARMS.oilRadius * 0.22, 12, 0.105, 2.9 ), skin( '#d8d04a' ) ] ];
		this.ring = new THREE.RingGeometry( ARMS.blast * 0.8, ARMS.blast, 24 ).rotateX( - Math.PI / 2 );
		this.ball = new THREE.IcosahedronGeometry( 1, 1 );

	}

	// at: { x, y, z }, sky: fireworks instead of an impact
	boom( at, sky = false ) {

		const colors = sky ? [ '#ff3fa4', '#ffe135', '#3ad8ff', '#a8f03a' ] : [ '#fff6fb', '#ffe135', '#ff8a1f', '#ff2f4e' ];
		colors.forEach( ( color, i ) => {

			const m = new THREE.Mesh( this.ball, new THREE.MeshBasicMaterial( { color, transparent: true } ) ), a = i * 1.7;
			m.position.set( at.x + Math.sin( a ) * i * ( sky ? 1.4 : 0.5 ), at.y + 0.6 + i * 0.4, at.z + Math.cos( a ) * i * ( sky ? 1.4 : 0.5 ) );
			this.scene.add( m );
			this.booms.push( { m, t: - i * 0.05, size: ( sky ? 3 : ARMS.blast ) * ( 1 - i * 0.12 ) } );

		} );
		for ( let i = 0; i < 40; i ++ ) this.fx.puff( at.x + ( Math.random() - 0.5 ) * 4, at.y + Math.random() * 2, at.z + ( Math.random() - 0.5 ) * 4, 2.4 );

	}

	// One object on screen for each in the list, gone with it
	sync( map, list, make ) {

		for ( const [ q, o ] of map ) if ( ! list.includes( q ) ) { this.scene.remove( ...o.parts ); map.delete( q ); }
		for ( const q of list ) if ( ! map.has( q ) ) { const o = make( q ); this.scene.add( ...o.parts ); map.set( q, o ); }

	}

	update( dt ) {

		const { arms } = this;
		this.t += dt;
		this.sync( this.oil, arms.slicks, ( o ) => {

			const g = new THREE.Group();
			for ( const [ geo, mat ] of this.puddle ) { const m = new THREE.Mesh( geo, mat ); m.receiveShadow = true; g.add( m ); }
			g.position.set( o.x, o.y, o.z ); g.rotation.set( - Math.atan( o.slope ), o.yaw, 0, 'YXZ' );
			return { parts: [ g ], g };

		} );
		// Spreads quickly, shrinks with every car that goes through and before it dries up
		for ( const [ o, { g } ] of this.oil ) { const age = arms.time - o.time; g.scale.setScalar( Math.max( 0.01, Math.min( 1, age * 4, ( ARMS.oilTime - age ) / 2 ) * ( 0.7 + 0.1 * o.hits ) ) ); }

		this.sync( this.missiles, arms.missiles, () => {

			const g = model( 'iskandy' ), ring = new THREE.Mesh( this.ring, new THREE.MeshBasicMaterial( { color: '#ffe135', transparent: true, opacity: 0.8, depthWrite: false } ) );
			return { parts: [ g, ring ], g, ring };

		} );
		for ( const [ m, { g, ring } ] of this.missiles ) {

			g.position.set( m.x, m.y, m.z );
			this.way.set( m.x - m.last.x, m.y - m.last.y, m.z - m.last.z );
			if ( this.way.lengthSq() > 1e-6 ) g.quaternion.setFromUnitVectors( UP, this.way.normalize() );
			this.fx.puff( m.x, m.y - 0.6, m.z, 1.6 );
			// Where it will come down: yellow while it still follows, then red and closing in
			ring.visible = !! m.target;
			ring.position.set( m.aim.x, m.aim.y + 0.14, m.aim.z );
			ring.material.color.set( m.locked ? '#ff2f4e' : '#ffe135' );
			ring.scale.setScalar( m.locked ? 1 : 1.25 + 0.2 * Math.sin( this.t * 14 ) );

		}

		this.booms = this.booms.filter( ( b ) => {

			const u = Math.max( 0, ( b.t += dt ) / 0.55 );
			b.m.scale.setScalar( Math.max( 0.01, b.size * Math.sqrt( u ) ) ); b.m.material.opacity = Math.max( 0, 1 - u );
			if ( u < 1 ) return true;
			this.scene.remove( b.m ); b.m.material.dispose();
			return false;

		} );

	}

}
