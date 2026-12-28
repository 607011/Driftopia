// The debug display: frame rate, computing time, what the graphics card is given to do, memory, place.
// Frames are only counted while driving, so neither menus nor loading spoil the numbers.
export const DEBUG = {
	fresh: 250,        // ms between two updates of the numbers, otherwise nobody can read them
	mean: 1000,        // ms the frame rate is averaged over
	span: 10000,       // ms the first percentile looks back
	graph: [ 220, 44 ], // px, one column per frame
	tall: 50,          // ms at the upper edge of the graph
	good: 1000 / 60,   // ms, the line in it
	slow: 25,          // ms from which a column is red
};

const n = ( v ) => Math.round( v ).toLocaleString( 'en-GB' ), ms = ( v ) => `${ v.toFixed( 1 ) } ms`;

export class Debug {

	// el: the element for it. hud: what it has to stay below
	constructor( renderer, el, hud ) {

		el.innerHTML = '<pre></pre><canvas></canvas>';
		const cv = el.lastElementChild;
		[ cv.width, cv.height ] = DEBUG.graph;
		Object.assign( this, { renderer, el, hud, text: el.firstElementChild, c: cv.getContext( '2d' ), on: false } );
		this.clear();
		document.addEventListener( 'visibilitychange', () => { this.last = 0; } );   // nothing is drawn in the background

	}

	// times: ms per frame, the latest last. last: when the latest frame began
	clear() { Object.assign( this, { times: [], last: 0, shown: 0 } ); this.sum(); }
	sum() { Object.assign( this, { frames: 0, physics: 0, drawing: 0, calls: 0, triangles: 0 } ); }

	set( on ) {

		this.on = on;
		this.renderer.info.autoReset = ! on;   // several pictures per frame: mirror, split screen, shadows
		this.el.hidden = true;
		this.clear();

	}

	// now: when this frame begins, before: the one before, whether it was a driven one or not
	begin( now, before ) {

		if ( ! this.on ) return;
		if ( this.last && this.last === before ) { this.times.push( now - before ); this.plot( now - before ); }
		this.last = now;
		this.renderer.info.reset();
		this.from = this.mid = performance.now();

	}

	// The physics are done, now for the picture
	stepped() { if ( this.on ) this.mid = performance.now(); }

	// place: a line about where the car is
	end( place = '' ) {

		if ( ! this.on ) return;
		const t = performance.now(), { render } = this.renderer.info;
		this.frames ++;
		this.physics += this.mid - this.from;
		this.drawing += t - this.mid;
		// The mirror is only drawn every other frame: the most counts
		this.calls = Math.max( this.calls, render.calls );
		this.triangles = Math.max( this.triangles, render.triangles );
		if ( t - this.shown < DEBUG.fresh || ! this.times.length ) return;
		this.shown = t;
		this.write( place );
		this.sum();

	}

	// Frame rate, its first percentile (99 of 100 frames are at least that fast) and the slowest frame
	get rates() {

		const { times } = this;
		let all = 0, i = times.length;
		while ( i && all < DEBUG.span ) all += times[ -- i ];
		times.splice( 0, i );
		let sum = 0, k = times.length;
		while ( k && sum < DEBUG.mean ) sum += times[ -- k ];
		const sorted = Float64Array.from( times ).sort();
		return { fps: 1000 * ( times.length - k ) / sum, low: 1000 / sorted[ Math.ceil( sorted.length * 0.99 ) - 1 ], worst: Math.max( ...times.slice( k ) ) };

	}

	write( place ) {

		const { fps, low, worst } = this.rates, { memory } = this.renderer.info, cv = this.renderer.domElement, heap = performance.memory?.usedJSHeapSize;   // Chrome only
		this.text.textContent = [
			`fps      ${ n( fps ) }`,
			`P1       ${ n( low ) }`,
			`slowest  ${ ms( worst ) }`,
			`physics  ${ ms( this.physics / this.frames ) }`,
			`drawing  ${ ms( this.drawing / this.frames ) }`,
			`calls    ${ n( this.calls ) }`,
			`triang.  ${ n( this.triangles ) }`,
			heap && `memory   ${ n( heap / 2 ** 20 ) } MB`,
			`loaded   ${ n( memory.geometries ) } geom. ${ n( memory.textures ) } tex.`,
			`picture  ${ cv.width }×${ cv.height }`,
			`window   ${ innerWidth }×${ innerHeight } @${ + devicePixelRatio.toFixed( 2 ) }`,
			place,
		].filter( Boolean ).join( '\n' );
		this.el.hidden = false;
		const { bottom } = this.hud.getBoundingClientRect();   // 0 in multiplayer, where it is not there
		this.el.style.top = bottom ? `${ bottom + 8 }px` : '';

	}

	// One more column on the right, everything else moves on
	plot( t ) {

		const { c } = this, [ w, h ] = DEBUG.graph, high = ( v ) => Math.min( h, Math.max( 1, Math.round( v / DEBUG.tall * h ) ) );
		c.globalCompositeOperation = 'copy';
		c.drawImage( c.canvas, - 1, 0 );
		c.globalCompositeOperation = 'source-over';
		c.fillStyle = t > DEBUG.slow ? '#ff5a6e' : '#3ad8ff';
		c.fillRect( w - 1, h - high( t ), 1, high( t ) );
		c.fillStyle = '#ffe14d';
		c.fillRect( w - 1, h - high( DEBUG.good ), 1, 1 );

	}

}
