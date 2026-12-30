// Video of a replay: the browser packs picture and sound while the replay runs, so it takes as long as the replay.
// Nothing leaves the computer. The picture is drawn onto a canvas of its own, so it has the same size in every window
// and what is written on it. Used by rerun.js.
export const FILM = {
	rows: 720, most: 1720,       // px high, px wide at most
	fps: 60, rate: 10e6, sound: 192e3,
	title: 3,                    // s for which it says what this is
	kinds: [ 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp8,opus', 'video/webm' ],   // the first one the browser can do. MP4 plays everywhere
};

const kind = () => typeof MediaRecorder === 'undefined' || ! HTMLCanvasElement.prototype.captureStream ? null : FILM.kinds.find( ( k ) => MediaRecorder.isTypeSupported( k ) ) || null;

export class Film {

	static get possible() { return !! kind(); }

	// aspect: width by height, tap: { stream, close } with the sound (surround.js) or null
	constructor( aspect, tap ) {

		const h = Math.floor( Math.min( FILM.rows, FILM.most / aspect ) / 2 ) * 2, w = Math.round( h * aspect / 2 ) * 2, cv = this.canvas = Object.assign( document.createElement( 'canvas' ), { width: w, height: h } );
		this.g = cv.getContext( '2d', { alpha: false } );
		this.g.fillRect( 0, 0, w, h );
		this.tap = tap; this.time = 0; this.bits = []; this.type = kind();
		this.stream = cv.captureStream( FILM.fps );
		for ( const t of tap?.stream.getAudioTracks() || [] ) this.stream.addTrack( t );
		const r = this.recorder = new MediaRecorder( this.stream, { mimeType: this.type, videoBitsPerSecond: FILM.rate, audioBitsPerSecond: FILM.sound } );
		r.ondataavailable = ( e ) => { if ( e.data.size ) this.bits.push( e.data ); };
		this.done = new Promise( ( ok, fail ) => { r.onstop = () => { this.close(); ok( new Blob( this.bits, { type: this.type.split( ';' )[ 0 ] } ) ); }; r.onerror = ( e ) => { this.close(); fail( e.error ); }; } );
		this.done.catch( () => {} );
		r.start( 1000 );
		// While the page is hidden nothing is drawn, the film waits as well
		this.away = () => { if ( document.hidden ) { if ( r.state === 'recording' ) r.pause(); } else if ( r.state === 'paused' ) r.resume(); };
		document.addEventListener( 'visibilitychange', this.away );

	}

	get end() { return this.type.startsWith( 'video/mp4' ) ? 'mp4' : 'webm'; }

	// Right after drawing. from: the canvas with the picture, title: two lines for the beginning, say: what is happening
	take( from, title, say, dt ) {

		const { g, canvas: { width: w, height: h } } = this, u = h / 100;
		this.time += dt; this.due = ( this.due || 0 ) + dt;
		if ( this.due < 0.9 / FILM.fps ) return;   // a faster screen would only make the file bigger
		this.due = Math.max( 0, Math.min( this.due - 1 / FILM.fps, 1 / FILM.fps ) );
		g.imageSmoothingEnabled = from.height > h;   // the coarse pixels stay sharp
		g.drawImage( from, 0, 0, w, h );
		const write = ( text, size, x, y, color ) => { g.font = `700 ${ size * u }px "Pixelify Sans", monospace`; g.lineJoin = 'round'; g.lineWidth = size * u * 0.22; g.strokeStyle = '#35137a'; g.strokeText( text, x, y ); g.fillStyle = color; g.fillText( text, x, y ); };
		g.globalAlpha = Math.max( 0, Math.min( 1, ( FILM.title - this.time ) * 2 ) );
		if ( g.globalAlpha ) { g.textAlign = 'left'; write( title[ 0 ], 8, 5 * u, 14 * u, '#ffe135' ); write( title[ 1 ], 4.4, 5 * u, 20.5 * u, '#fff6fb' ); }
		g.globalAlpha = 1;
		if ( say ) { g.textAlign = 'center'; write( say, 5.4, w / 2, 92 * u, '#fff6fb' ); }

	}

	// Resolves to the finished video
	stop() { if ( this.recorder.state !== 'inactive' ) this.recorder.stop(); return this.done; }

	close() { document.removeEventListener( 'visibilitychange', this.away ); this.tap?.close(); this.stream.getTracks().forEach( ( t ) => t.stop() ); }

}
