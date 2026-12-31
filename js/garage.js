// Showroom for picking a vehicle: the car turns on a cake stand.
import { discharge, wobble } from './view.js';
import * as THREE from 'three';
import { C } from './world.js';
import { Soot } from './soot.js';

const SPIN = { idle: 0.55, hand: 3.6, ease: 9 };   // rad/s by itself and at most with the stick, how quickly it changes (per s)
// A closer look with the brake trigger: how far the camera stays off the corners of the car at least, how far above the middle of
// its height it is then (m), what is left of the turning, how quickly it follows (per s)
const CLOSE = { gap: 0.95, above: 0.7, turn: 0.3, ease: 7 };

// How far the car reaches from the axis of the turntable, and how high the middle of it is. Without flames and all else that is hidden
function size(root) {

	const all = new THREE.Box3(), one = new THREE.Box3();
	root.removeFromParent(); root.updateMatrixWorld(true);
	root.traverseVisible((o) => { if (o.isMesh && o.castShadow) all.union(one.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); });
	const { min, max } = all;
	return { reach: Math.hypot(Math.max(max.x, -min.x), Math.max(max.z, -min.z)), mid: max.y / 2 };

}

export function buildGarage() {

	const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera( 34, 1, 0.1, 100 ), table = new THREE.Group(), cake = new THREE.Group();
	const mat = ( color ) => new THREE.MeshLambertMaterial( { color, flatShading: true } );
	const add = ( geo, color, x, y, z, parent = scene ) => { const m = new THREE.Mesh( geo, mat( color ) ); m.position.set( x, y, z ); m.castShadow = m.receiveShadow = true; parent.add( m ); return m; };

	scene.background = new THREE.Color( C.fog );
	scene.fog = new THREE.Fog( C.fog, 14, 34 );
	const sun = new THREE.DirectionalLight( '#fff4d8', 2.4 );
	sun.position.set( - 5, 9, 6 );
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar( 1024 );
	Object.assign( sun.shadow.camera, { left: - 6, right: 6, top: 6, bottom: - 6, near: 1, far: 25 } );
	sun.shadow.bias = - 0.002;
	scene.add( sun, new THREE.HemisphereLight( '#ffffff', '#ffb0e0', 2 ) );

	const floor = add( new THREE.PlaneGeometry( 90, 90 ), '#5df0b0', 0, - 2.2, 0 );
	floor.rotation.x = - Math.PI / 2;

	// Cake with icing and cherries
	scene.add( table ); table.add( cake );
	add( new THREE.CylinderGeometry( 0.35, 0.9, 1.4, 12 ), C.white, 0, - 1.5, 0 );
	add( new THREE.CylinderGeometry( 2.9, 2.7, 0.18, 24 ), C.white, 0, - 0.72, 0, cake );
	add( new THREE.CylinderGeometry( 2.45, 2.45, 0.6, 24 ), '#ffc36e', 0, - 0.36, 0, cake );
	add( new THREE.CylinderGeometry( 2.5, 2.5, 0.14, 24 ), C.pink, 0, - 0.07, 0, cake );
	for ( let i = 0; i < 14; i ++ ) {

		const a = i / 14 * Math.PI * 2, h = 0.22 + ( i * 7 % 5 ) * 0.07;
		add( new THREE.CylinderGeometry( 0.17, 0.12, h, 7 ), C.pink, Math.cos( a ) * 2.38, - 0.1 - h / 2, Math.sin( a ) * 2.38, cake );
		add( new THREE.IcosahedronGeometry( 0.12, 1 ), i % 2 ? C.red : C.white, Math.cos( a + 0.2 ) * 2.25, 0.08, Math.sin( a + 0.2 ) * 2.25, cake );

	}

	// Backdrop
	const candy = [ C.pink, C.yellow, C.blue, C.lime, C.orange ];
	for ( let i = 0; i < 26; i ++ ) {

		const a = Math.PI * ( 0.95 + i / 26 * 1.1 ), d = 9 + ( i * 37 % 11 ) * 0.9, x = Math.cos( a ) * d, z = Math.sin( a ) * d, s = 0.7 + ( i * 13 % 7 ) * 0.13;
		if ( i % 3 ) {

			add( new THREE.CylinderGeometry( 0.1, 0.1, 3 * s, 6 ), C.white, x, - 2.2 + 1.5 * s, z );
			add( new THREE.CylinderGeometry( 1.1 * s, 1.1 * s, 0.34, 14 ).rotateX( Math.PI / 2 ), candy[ i % 5 ], x, - 2.2 + 3.6 * s, z );
			add( new THREE.CylinderGeometry( 0.6 * s, 0.6 * s, 0.4, 12 ).rotateX( Math.PI / 2 ), C.white, x, - 2.2 + 3.6 * s, z );

		} else add( new THREE.LatheGeometry( [ [ 1.3, 0 ], [ 1, 1.1 ], [ 0.6, 1.8 ], [ 0, 2 ] ].map( ( p ) => new THREE.Vector2( ...p ) ), 9 ), candy[ i % 5 ], x, - 2.2, z );

	}

	const soot = new Soot( scene );
	let hop = 0, zoom = 0, spin = 0, body = null;
	const far = new THREE.Vector3(), close = new THREE.Vector3();
	return {
		scene,
		show( model ) { discharge( model ); model.brake( false ); for ( const f of model.flames ) f.visible = false; model.zap( 0 ); model.body.position.y = 0; model.body.rotation.set( 0, 0, 0 ); wobble( model, null ); model.rider?.rest(); model.root.position.set( 0, 0, model.middle ); for ( let p = model.trailer; p; p = p.next ) p.group.quaternion.identity(); cake.scale.x = cake.scale.z = Math.max( 1, model.span / 4.9 );   // nobody hangs over the edge
		 model.root.quaternion.identity(); body = size(model.root); table.add( model.root ); hop = 1; },
		// near: how far the camera has moved in, 0 to 1, hand: turned by hand, -1 to 1, to the right the near side goes to the right
		render( renderer, model, dt, still, near = 0, hand = 0 ) {

			const wide = innerWidth > 760, w = innerWidth, h = innerHeight;
			zoom += (near - zoom) * (1 - Math.exp(-CLOSE.ease * dt));
			const slow = 1 - zoom * (1 - CLOSE.turn);
			spin += ((hand ? hand * SPIN.hand : still ? 0 : SPIN.idle) * slow - spin) * (1 - Math.exp(-SPIN.ease * dt));
			table.rotation.y += spin * dt;
			hop = Math.max( 0, hop - dt * 2.4 );
			model.root.position.y = Math.abs( Math.sin( hop * Math.PI ) ) * 0.5;
			for ( const wh of model.wheels ) if ( wh.front ) wh.hub.rotation.y = Math.sin( performance.now() / 900 ) * 0.25;
			if ( ! still ) for ( const f of model.fans ) f.rotation.z += dt * 5;
			model.siren( ! still, performance.now() / 1000 );
			soot.feed( model, dt ); soot.update( dt );
			camera.aspect = w / h;
			camera.fov = wide ? 34 : 46;
			// Move the car into the free half of the picture: left of or above the text
			if ( wide ) camera.setViewOffset( w, h, w * 0.17, h * 0.02, w, h ); else camera.setViewOffset( w, h, 0, h * 0.25, w, h );
			far.set( 0, 2.9, 10.4 ).multiplyScalar( 1 + model.middle * 0.16 );   // back off for a long vehicle
			camera.position.lerpVectors(far, close.set(0, body.mid + CLOSE.above, body.reach + CLOSE.gap), zoom);
			camera.lookAt(0, 0.75 + (body.mid - 0.75) * zoom, 0);
			camera.updateProjectionMatrix();
			renderer.render( scene, camera );

		},
	};

}
