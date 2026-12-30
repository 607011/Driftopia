// The odd jobs on screen: a beam over the address, a ring to stop in, what there is to fetch floating in it, and the
// arrow of the job on the small map. The rules are in jobs.js
import * as THREE from 'three';
import { JOBS } from './jobs.js';
import { C } from './world.js';

const TONE = { pizza: '#ff8a1f', case: '#3ad8ff', cake: '#ff8fd8', home: '#a8f03a' };
export const tone = ( jobs ) => jobs.target?.home ? TONE.home : TONE[ jobs.job?.kind ] || TONE.home;

export class JobsView {

	constructor( scene, jobs ) {

		Object.assign( this, { jobs, t: 0, root: new THREE.Group(), goods: {}, was: null } );
		this.glow = new THREE.MeshBasicMaterial( { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, fog: false } );
		this.paint = new THREE.MeshBasicMaterial( { transparent: true, opacity: 0.85, depthWrite: false } );
		this.beam = new THREE.Mesh( new THREE.CylinderGeometry( 1.1, 1.1, 70, 8, 1, true ).translate( 0, 35, 0 ), this.glow );
		this.ring = new THREE.Mesh( new THREE.RingGeometry( JOBS.reach - 0.7, JOBS.reach, 28 ).rotateX( - Math.PI / 2 ), this.paint );
		this.fill = new THREE.Mesh( new THREE.CircleGeometry( JOBS.reach - 0.7, 28 ).rotateX( - Math.PI / 2 ), this.glow );   // grows while the goods are loaded
		this.ring.position.y = 0.1; this.fill.position.y = 0.09;
		this.root.add( this.beam, this.ring, this.fill );
		const box = ( g, w, h, l, x, y, z, color ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, l ), new THREE.MeshLambertMaterial( { color, emissive: color, emissiveIntensity: 0.35 } ) ); m.position.set( x, y, z ); g.add( m ); };
		const pile = ( g, r, h, y, color ) => { const m = new THREE.Mesh( new THREE.CylinderGeometry( r, r, h, 12 ), new THREE.MeshLambertMaterial( { color, emissive: color, emissiveIntensity: 0.35 } ) ); m.position.y = y; g.add( m ); };
		const pizza = this.goods.pizza = new THREE.Group(), bag = this.goods.case = new THREE.Group(), cake = this.goods.cake = new THREE.Group();
		for ( const i of [ 0, 1, 2 ] ) { box( pizza, 1.7, 0.24, 1.7, 0, i * 0.3, 0, C.white ); box( pizza, 1.72, 0.08, 0.5, 0, i * 0.3, 0, '#e8402c' ); }
		box( bag, 2, 1.3, 0.55, 0, 0.3, 0, '#7a4a2a' ); box( bag, 2.04, 0.14, 0.6, 0, 0.5, 0, C.yellow ); box( bag, 0.7, 0.14, 0.2, 0, 1.15, 0, '#2a1840' );
		pile( cake, 1.15, 0.6, 0, '#fff3e0' ); pile( cake, 0.82, 0.55, 0.55, C.pink ); pile( cake, 0.5, 0.5, 1.05, '#fff3e0' ); pile( cake, 0.16, 0.3, 1.4, '#ff2f4e' );
		for ( const g of Object.values( this.goods ) ) { g.position.y = 2.6; this.root.add( g ); }
		scene.add( this.root );

	}

	update( dt ) {

		const { jobs, root } = this, T = jobs.target;
		this.t += dt;
		root.visible = !! T;
		if ( ! T ) return;
		root.position.set( T.x, 0, T.z );
		const color = tone( jobs );
		this.glow.color.set( color ); this.paint.color.set( color );
		this.glow.opacity = 0.28 + 0.08 * Math.sin( this.t * 4 );
		this.ring.visible = ! T.home; this.fill.visible = ! T.home && jobs.still > 0;
		this.fill.scale.setScalar( Math.max( 0.01, Math.min( 1, jobs.still / JOBS.load ) ) );
		for ( const [ k, g ] of Object.entries( this.goods ) ) { g.visible = jobs.state === 'fetch' && jobs.job.kind === k; g.rotation.y = this.t * 1.6; g.position.y = 2.6 + 0.25 * Math.sin( this.t * 2.5 ); }

	}

}
