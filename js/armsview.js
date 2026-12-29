// Oil slicks, Iskandy missiles and explosions on screen. The rules are in arms.js
import * as THREE from 'three';
import { model } from './loot.js';
import { ARMS } from './arms.js';
import { WRECK } from './wreck.js';

const UP = new THREE.Vector3( 0, 1, 0 );

export class ArmsView {

	constructor( scene, arms, fx ) {

		Object.assign( this, { scene, arms, fx, t: 0, oil: new Map(), missiles: new Map(), rising: new Map(), booms: [], way: new THREE.Vector3() } );
		// A puddle with a wavy edge and a rainbow sheen
		const blob = ( r, n, y, seed ) => {

			const shape = new THREE.Shape( Array.from( { length: n }, ( _, i ) => { const a = i / n * Math.PI * 2, k = r * ( 0.88 + 0.08 * Math.sin( a * 2 + seed ) + 0.07 * Math.sin( a * 3 + seed * 2 ) ); return new THREE.Vector2( Math.cos( a ) * k, Math.sin( a ) * k ); } ) );
			return new THREE.ShapeGeometry( shape ).rotateX( - Math.PI / 2 ).translate( 0, y, 0 );

		};

		const skin = ( color ) => new THREE.MeshLambertMaterial( { color, emissive: color, emissiveIntensity: 0.25 } );
		this.puddle = [ [ blob( ARMS.oilRadius, 22, 0.06, 2.4 ), skin( '#17101f' ) ], [ blob( ARMS.oilRadius * 0.66, 18, 0.075, 3.7 ), skin( '#5b2f9c' ) ], [ blob( ARMS.oilRadius * 0.45, 16, 0.09, 1.9 ), skin( '#1f8fa8' ) ], [ blob( ARMS.oilRadius * 0.22, 12, 0.105, 2.9 ), skin( '#d8d04a' ) ] ];
		this.ring = new THREE.RingGeometry( ARMS.blast * 0.8, ARMS.blast, 24 ).rotateX( - Math.PI / 2 );
		this.wide = new THREE.RingGeometry( 0.94, 1, 40 ).rotateX( - Math.PI / 2 );   // of the large blast in a city
		this.ball = new THREE.IcosahedronGeometry( 1, 1 );

	}

	// at: { x, y, z }, sky: fireworks instead of an impact
	boom( at, sky = false, smoke = 40 ) {

		const colors = sky ? [ '#ff3fa4', '#ffe135', '#3ad8ff', '#a8f03a' ] : [ '#fff6fb', '#ffe135', '#ff8a1f', '#ff2f4e' ];
		colors.forEach( ( color, i ) => {

			const m = new THREE.Mesh( this.ball, new THREE.MeshBasicMaterial( { color, transparent: true } ) ), a = i * 1.7;
			m.position.set( at.x + Math.sin( a ) * i * ( sky ? 1.4 : 0.5 ), at.y + 0.6 + i * 0.4, at.z + Math.cos( a ) * i * ( sky ? 1.4 : 0.5 ) );
			this.scene.add( m );
			this.booms.push( { m, t: - i * 0.05, size: ( sky ? 3 : ARMS.blast ) * ( 1 - i * 0.12 ) } );

		} );
		for ( let i = 0; i < smoke; i ++ ) this.fx.puff( at.x + ( Math.random() - 0.5 ) * 4, at.y + Math.random() * 2, at.z + ( Math.random() - 0.5 ) * 4, 2.4 );

	}

	// In a city: a wave over the ground as far as it reaches, and a burst for every patrol car. hits: where they were
	blast( at, hits ) {

		this.boom( at );
		for ( const h of hits ) if ( Math.hypot( h.x - at.x, h.z - at.z ) > 1 ) this.boom( h, false, 10 );
		[ '#fff6fb', '#ff8a1f' ].forEach( ( color, i ) => {

			const m = new THREE.Mesh( this.wide, new THREE.MeshBasicMaterial( { color, transparent: true, depthWrite: false } ) );
			m.position.set( at.x, at.y + 0.2 + i * 0.05, at.z );
			this.scene.add( m );
			this.booms.push( { m, t: - i * 0.07, size: ARMS.crush[ 0 ] } );

		} );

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

			const g = model( 'iskandy' ), ring = new THREE.Mesh( arms.track.city ? this.wide : this.ring, new THREE.MeshBasicMaterial( { color: '#ffe135', transparent: true, opacity: 0.8, depthWrite: false } ) );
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
			ring.scale.setScalar( arms.track.city ? ARMS.crush[ 0 ] : m.locked ? 1 : 1.25 + 0.2 * Math.sin( this.t * 14 ) );

		}

		// The ones against the helicopter
		this.sync( this.rising, arms.rising, () => { const g = model( 'stinger' ); return { parts: [ g ], g }; } );
		for ( const [ m, { g } ] of this.rising ) {

			g.position.set( m.x, m.y, m.z );
			this.way.set( m.x - m.last.x, m.y - m.last.y, m.z - m.last.z );
			if ( this.way.lengthSq() > 1e-6 ) g.quaternion.setFromUnitVectors( UP, this.way.normalize() );
			this.fx.puff( m.x, m.y - 0.8, m.z, 1.2 );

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

// The parts of patrol cars that were blown up: one mesh per wreck, its corners are moved along with the parts
export class WreckView {

	constructor( scene, wrecks, fx ) { Object.assign( this, { scene, wrecks, fx, shown: new Map(), q: new THREE.Quaternion(), v: new THREE.Vector3(), skin: new THREE.MeshLambertMaterial( { vertexColors: true, flatShading: true, side: THREE.DoubleSide } ) } ); }

	make( w ) {

		const { bits } = this.wrecks, col = [], geo = new THREE.BufferGeometry();
		for ( const b of bits ) { const soot = Math.random() < 0.4 ? 0.3 : 1; for ( const c of b.col ) col.push( c * soot ); }
		geo.setAttribute( 'position', new THREE.BufferAttribute( new Float32Array( col.length ), 3 ) ); geo.setAttribute( 'color', new THREE.Float32BufferAttribute( col, 3 ) );
		const m = new THREE.Mesh( geo, this.skin );
		m.castShadow = true; m.frustumCulled = false;
		this.scene.add( m );
		return m;

	}

	update() {

		const { shown, wrecks: { list, bits }, q, v } = this;
		for ( const [ w, m ] of shown ) if ( ! list.includes( w ) ) { m.removeFromParent(); m.geometry.dispose(); shown.delete( w ); }
		for ( const w of list ) {

			const fresh = ! shown.has( w ), fade = Math.min( 1, ( WRECK.stay + WRECK.fade - w.t ) / WRECK.fade );
			if ( fresh ) shown.set( w, this.make( w ) );
			if ( ! fresh && fade === 1 && w.parts.every( ( p ) => ! p.body || p.body.sleeping ) && w.still ) continue;
			w.still = w.parts.every( ( p ) => ! p.body || p.body.sleeping );
			const at = shown.get( w ).geometry.attributes.position;
			let k = 0;
			w.parts.forEach( ( { body }, i ) => {

				const { pos } = bits[ i ], size = body ? Math.max( 0, fade ) : 0;
				if ( body ) q.fromArray( body.quaternion );
				for ( let j = 0; j < pos.length; j += 3 ) {

					if ( body ) v.set( pos[ j ] * size, pos[ j + 1 ] * size, pos[ j + 2 ] * size ).applyQuaternion( q ).add( { x: body.position[ 0 ], y: body.position[ 1 ], z: body.position[ 2 ] } ); else v.set( 0, - 50, 0 );
					at.array[ k ++ ] = v.x; at.array[ k ++ ] = v.y; at.array[ k ++ ] = v.z;

				}

				// Some of them trail smoke
				if ( body && i % 3 === 0 && w.t < 1.6 && Math.random() < 0.5 ) this.fx.puff( ...body.position, 1.3 );

			} );
			at.needsUpdate = true;

		}

	}

}
