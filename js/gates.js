// Slalom gates on screen: two bendy poles with flags and a line in the snow. The points are in
// style.js. For single player and multiplayer.
import * as THREE from 'three';
import { offset } from './track.js';
import { chilliPod } from './spice.js';

const TONES = [ '#ff3fa4', '#1fa8ff' ], HOT = [ '#e0261b', '#ff8a1f' ], STALK = '#3f8f35', HIT = '#a8f03a', MISSED = '#8d8aa8';
const REACH = 0.95;   // m around a pole in which a car knocks it over

export class GateView {

	constructor( scene, track ) {

		this.gates = track.gates; this.o = new THREE.Object3D(); this.t = 0; this.seen = []; this.hot = !! track.def.spice;
		const n = this.gates.length;
		if ( ! n ) return;
		const lit = () => new THREE.MeshLambertMaterial( { flatShading: true } );
		const make = ( geo, count ) => { const m = new THREE.InstancedMesh( geo, lit(), count ); m.castShadow = true; m.frustumCulled = false; scene.add( m ); return m; };
		if ( this.hot ) {   // chillies, standing on their stalks

			this.pole = make( chilliPod( 0.15, 0.2 ).rotateX( Math.PI ).scale( 2.7, 2.7, 2.7 ).translate( 0, 1.4, 0 ), n * 2 );
			this.flag = make( new THREE.ConeGeometry( 0.55, 0.6, 6 ).translate( 0, 0.15, 0 ), n * 2 );

		} else {

			this.pole = make( new THREE.CylinderGeometry( 0.09, 0.11, 2.9, 6 ).translate( 0, 1.35, 0 ), n * 2 );
			this.flag = make( new THREE.BoxGeometry( 1.15, 0.85, 0.06 ).translate( 0.62, 2.25, 0 ), n * 2 );

		}

		this.line = make( new THREE.BoxGeometry( 1, 0.05, 0.4 ), n );
		this.line.castShadow = false;
		this.poles = this.gates.flatMap( ( g, i ) => [ - 1, 1 ].map( ( end ) => { const [ x, z ] = offset( { ...g }, end * g.half ); return { g, i, end, x, z, bend: 0, v: 0, dir: 0 }; } ) );
		this.gates.forEach( ( g, i ) => { const o = this.o; o.position.set( g.x, g.y + 0.02, g.z ); o.rotation.set( 0, g.yaw, 0 ); o.scale.set( g.half * 2, 1, 1 ); o.updateMatrix(); this.line.setMatrixAt( i, o.matrix ); } );
		this.o.scale.setScalar( 1 ); this.o.rotation.order = 'YXZ';
		this.color = new THREE.Color();
		this.paint( [] );

	}

	// log[ i ]: true = passed, false = missed, undefined = still to come
	paint( log ) {

		this.seen = log.slice();
		const c = this.color, set = ( m, i, tone ) => m.setColorAt( i, c.set( tone ) );
		this.gates.forEach( ( g, i ) => { const tone = log[ i ] === true ? HIT : log[ i ] === false ? MISSED : ( this.hot ? HOT : TONES )[ i % 2 ]; set( this.line, i, tone ); for ( const k of [ 0, 1 ] ) { set( this.flag, i * 2 + k, this.hot ? STALK : tone ); set( this.pole, i * 2 + k, tone ); } } );
		for ( const m of [ this.pole, this.flag, this.line ] ) m.instanceColor.needsUpdate = true;

	}

	// cars: everyone who can knock poles over. log: colours the gates, single player only
	update( dt, cars, log = this.seen ) {

		if ( ! this.poles ) return;
		if ( log.length !== this.seen.length || log.some( ( v, i ) => v !== this.seen[ i ] ) ) this.paint( log );
		this.t += dt;
		const { o } = this;
		this.poles.forEach( ( p, i ) => {

			for ( const car of cars ) if ( Math.abs( car.y - 0.5 - p.g.y ) < 1.6 && ( car.x - p.x ) ** 2 + ( car.z - p.z ) ** 2 < REACH ** 2 && car.speed > 1 ) { p.v = Math.min( 14, 4 + car.speed * 0.4 ); p.dir = Math.atan2( car.vx, car.vz ); }
			// Springs back up and swings a little; small steps, or a slow picture would shake it apart
			for ( let left = Math.min( dt, 0.1 ); left > 0; left -= 1 / 60 ) { const h = Math.min( left, 1 / 60 ); p.v += ( - 90 * p.bend - 5 * p.v ) * h; p.bend = Math.max( - 1.3, Math.min( 1.3, p.bend + p.v * h ) ); }
			// Tilt in driving direction, then turn the flag outwards
			o.position.set( p.x, p.g.y, p.z );
			o.quaternion.setFromAxisAngle( AXIS.set( Math.cos( p.dir ), 0, - Math.sin( p.dir ) ), p.bend );
			o.quaternion.multiply( TURN.setFromAxisAngle( UP, p.g.yaw + ( p.end > 0 ? Math.PI : 0 ) + Math.sin( this.t * 3 + i ) * 0.12 ) );
			o.updateMatrix();
			this.pole.setMatrixAt( i, o.matrix ); this.flag.setMatrixAt( i, o.matrix );

		} );
		this.pole.instanceMatrix.needsUpdate = this.flag.instanceMatrix.needsUpdate = true;

	}

}

const UP = new THREE.Vector3( 0, 1, 0 ), AXIS = new THREE.Vector3(), TURN = new THREE.Quaternion();
