// The rear-view mirror of the chase: what comes from behind, the wrong way round like in a real one.
// Folds down as soon as the police are on the road. The rim flashes blue while they see the car and red
// before a dangerous crash (Hunt.threat), and the glass is cracked while the car is damaged (hunt.warned).
// In its corner stands how many patrol cars are after the car.
import * as THREE from 'three';

export const MIRROR = {
	wide: [ 0.36, 0.5 ],   // width as a share of that of the window, but at most this share of its height
	shape: 3.6,            // width to height
	fov: 55,               // degrees from left to right
	eye: [ 0.9, 1.1 ],     // m ahead of the middle of the car, so that a car on the bumper can be seen, and above the road
	gap: 10,               // px to the upper edge of the window
	every: 2,              // the picture in it is only drawn every so many frames
	fold: 7,               // how quickly it folds down and up
	blink: [ 500, 160 ],   // ms, blue and red
};

export class Mirror {

	// frame: the element around it, with a canvas for the cracks
	constructor( renderer, frame, tube ) {

		const cam = new THREE.PerspectiveCamera( 20, MIRROR.shape, 0.1, 430 );
		const target = new THREE.WebGLRenderTarget( 1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, type: THREE.HalfFloatType } );
		const g = new THREE.PlaneGeometry( 2, 2 ), uv = g.attributes.uv;
		for ( let i = 0; i < uv.count; i ++ ) uv.setX( i, 1 - uv.getX( i ) );
		const glass = new THREE.Scene();
		glass.add( new THREE.Mesh( g, new THREE.MeshBasicMaterial( { map: target.texture, fog: false, depthTest: false, depthWrite: false } ) ) );
		cam.fov = 2 * Math.atan( Math.tan( MIRROR.fov * Math.PI / 360 ) / MIRROR.shape ) * 180 / Math.PI;
		cam.updateProjectionMatrix();
		Object.assign( this, { renderer, frame, tube, cam, target, glass, flat: new THREE.OrthographicCamera( - 1, 1, 1, - 1, - 1, 1 ), down: 0, n: 0, size: new THREE.Vector2(), look: '' } );
		this.crack( frame.querySelector( 'canvas' ) );

	}

	// Always the same crack, in pixels as coarse as everything else
	crack( cv ) {

		const c = cv.getContext( '2d' ), w = cv.width = 144, h = cv.height = 40, x = 104, y = 16;
		const line = ( P, color, d = 0 ) => { c.fillStyle = color; for ( let i = 1; i < P.length; i ++ ) { const [ a, b ] = P[ i - 1 ], [ p, q ] = P[ i ], n = Math.max( Math.abs( p - a ), Math.abs( q - b ), 1 ); for ( let k = 0; k <= n; k ++ ) c.fillRect( Math.round( a + ( p - a ) * k / n ) + d, Math.round( b + ( q - b ) * k / n ) + d, 1, 1 ); } };
		const cracks = [ [ [ x, y ], [ 88, 9 ], [ 70, 12 ], [ 52, 3 ], [ 47, 0 ] ], [ [ x, y ], [ 92, 24 ], [ 80, 27 ], [ 66, h ] ], [ [ x, y ], [ 107, 7 ], [ 103, 0 ] ], [ [ x, y ], [ 118, 11 ], [ 128, 13 ], [ w, 5 ] ], [ [ x, y ], [ 113, 25 ], [ 111, 32 ], [ 119, h ] ], [ [ 88, 9 ], [ 92, 24 ], [ 113, 25 ], [ 118, 11 ], [ 107, 7 ], [ 88, 9 ] ], [ [ 70, 12 ], [ 80, 27 ] ] ];
		for ( const P of cracks ) line( P, 'rgba(53,19,122,.75)', 1 );
		for ( const P of cracks ) line( P, '#fff6fb' );

	}

	// on: whether it should be there. at: { x, y, z } of the car on the screen, yaw: where it is heading. hide: the car itself
	draw( scene, on, at, yaw, hide, dt, { seen = false, threat = false, cracked = false, cops = 0 } = {} ) {

		const { renderer, frame, cam, target, size } = this;
		this.down = Math.max( 0, Math.min( 1, this.down + ( ( on ? 1.02 : - 0.02 ) - this.down ) * ( 1 - Math.exp( - MIRROR.fold * dt ) ) ) );
		frame.hidden = ! this.down;
		if ( ! this.down ) { this.n = 0; return; }

		// On the same coarse pixels as the rest of the picture
		renderer.getSize( size );
		const k = innerHeight / size.y, w = Math.round( Math.min( MIRROR.wide[ 0 ] * innerWidth, MIRROR.wide[ 1 ] * innerHeight ) / k ), h = Math.round( w / MIRROR.shape ), x = Math.round( ( size.x - w ) / 2 ), y = Math.round( MIRROR.gap / k - ( 1 - this.down ) * ( h + 2 * MIRROR.gap / k ) );
		const blink = ( ms ) => performance.now() % ms < ms / 2, rim = threat ? blink( MIRROR.blink[ 1 ] ) ? 'red' : '' : seen && blink( MIRROR.blink[ 0 ] ) ? 'blue' : '', look = [ x, y, w, h, k, rim, cracked, cops, this.tube.on ].join();
		if ( look !== this.look ) {

			this.look = look;
			// On the old television the picture bends, the frame goes along
			const on = ( a, b ) => { const [ u, v ] = this.tube.bend( a / size.x * 2 - 1, b / size.y * 2 - 1 ); return [ ( u + 1 ) / 2 * innerWidth, ( v + 1 ) / 2 * innerHeight ]; };
			const [ left ] = on( x, y + h / 2 ), [ right ] = on( x + w, y + h / 2 ), [ , top ] = on( x + w / 2, y ), [ , low ] = on( x + w / 2, y + h );
			Object.assign( frame.style, { left: `${ left }px`, top: `${ top }px`, width: `${ right - left }px`, height: `${ low - top }px` } );
			frame.className = `hud ${ rim }`;
			frame.firstElementChild.hidden = ! cracked;
			if ( cops ) frame.lastElementChild.textContent = `${ cops }🚓`;   // the last number stays while it folds up
			frame.style.fontSize = `${ Math.max( 14, h * k * 0.24 ) }px`;

		}

		if ( this.n ++ % MIRROR.every === 0 ) {

			if ( target.width !== w || target.height !== h ) target.setSize( w, h );
			const [ ahead, up ] = MIRROR.eye, sin = Math.sin( yaw ), cos = Math.cos( yaw ), was = hide.visible, { shadowMap } = renderer;
			cam.position.set( at.x + sin * ahead, at.y + up, at.z + cos * ahead );
			cam.lookAt( at.x - sin * 20, at.y + up - 0.5, at.z - cos * 20 );
			// The shadows are there already, and nothing has moved since
			hide.visible = shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false;
			renderer.setRenderTarget( target );
			renderer.render( scene, cam );
			renderer.setRenderTarget( null );
			hide.visible = was; shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = true;

		}

		renderer.autoClear = false;
		renderer.setViewport( x, size.y - y - h, w, h );
		renderer.render( this.glass, this.flat );
		renderer.setViewport( 0, 0, size.x, size.y );
		renderer.autoClear = true;

	}

}
