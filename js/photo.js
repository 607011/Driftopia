// Speed camera photo: taken from the camera's point of view, shown at the bottom left.
// For single player and, one per pane, for multiplayer.
import * as THREE from 'three';

const cam = new THREE.PerspectiveCamera( 30, 1.6, 0.1, 400 );

export const timeText = ( t ) => `${ t.toLocaleDateString( 'en-GB' ) } ${ t.toLocaleTimeString( 'en-GB', { hour: '2-digit', minute: '2-digit' } ) }`;
export const fineText = ( n ) => n ? `Fine: ${ n } lollipop${ n === 1 ? '' : 's' }` : 'Exemplary. No fine.';

export class Photo {

	constructor( figure ) {

		figure.innerHTML = '<canvas width="208" height="130" role="img" aria-label="Speed camera photo"></canvas><figcaption><b></b><span></span><span class="fine"></span></figcaption>';
		const [ speed, info, fine ] = figure.querySelector( 'figcaption' ).children;
		Object.assign( this, { figure, speed, info, fine, timer: 0, g: figure.querySelector( 'canvas' ).getContext( '2d', { willReadFrequently: true } ) } );

	}

	// Call before drawing the frame: the photo is first rendered into a corner of the canvas
	// and copied. at = position of the car, hide = objects that should not be in the picture.
	// Returns the photo for the album
	take( renderer, scene, world, { i, kmh }, at, name, topSpeed, hide = [] ) {

		const { g } = this, cv = g.canvas, size = renderer.getSize( new THREE.Vector2() );
		const w = Math.min( 208, size.x ), h = Math.min( Math.round( w / 1.6 ), size.y ), seen = hide.map( ( o ) => o.visible );
		cam.aspect = w / h;
		cam.position.set( ...world.eyes[ i ] );
		cam.lookAt( at.x, at.y + 0.75, at.z );
		// Fit the framing to the distance so that the car is always clearly visible
		cam.fov = Math.min( 60, Math.max( 18, 2 * Math.atan( 1.75 / cam.position.distanceTo( at ) ) * 180 / Math.PI ) );
		cam.updateProjectionMatrix();
		for ( const o of hide ) o.visible = false;
		world.flash( i, false );
		renderer.setScissorTest( true );
		renderer.setViewport( 0, 0, w, h ); renderer.setScissor( 0, 0, w, h );
		renderer.render( scene, cam );
		g.imageSmoothingEnabled = false;
		g.drawImage( renderer.domElement, 0, size.y - h, w, h, 0, 0, cv.width, cv.height );
		renderer.setScissorTest( false );
		renderer.setViewport( 0, 0, size.x, size.y );
		hide.forEach( ( o, k ) => { o.visible = seen[ k ]; } );
		world.flash( i, true );

		// Black and white, harsh flash contrast, grain
		const d = g.getImageData( 0, 0, cv.width, cv.height ), p = d.data;
		for ( let k = 0; k < p.length; k += 4 ) {

			const v = ( p[ k ] * 0.35 + p[ k + 1 ] * 0.5 + p[ k + 2 ] * 0.15 - 118 ) * 1.35 + 128 + ( Math.random() - 0.5 ) * 26;
			p[ k ] = p[ k + 1 ] = p[ k + 2 ] = v;

		}

		g.putImageData( d, 0, 0 );

		const now = new Date(), fine = Math.max( 0, Math.round( ( kmh / topSpeed - 0.7 ) * 14 ) );
		this.speed.textContent = `${ kmh } km/h`;
		this.info.textContent = `${ name }, ${ timeText( now ) }`;
		this.fine.textContent = fineText( fine );
		this.figure.classList.add( 'on' );
		this.timer = 4.5;
		return { img: cv.toDataURL( 'image/jpeg', 0.6 ), kmh, fine, time: now.getTime() };

	}

	update( dt ) { if ( this.timer > 0 && ( this.timer -= dt ) <= 0 ) this.hide(); }
	hide() { this.timer = 0; this.figure.classList.remove( 'on' ); }

}
