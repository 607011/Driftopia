// The picture as on an old television (switch in the settings): bulging like a cushion, with faint scan lines.
// The game draws as always. A second canvas on top of it shows that picture through the glass, in the full
// resolution of the screen, because neither a curve nor a line would fit on the coarse pixels.
// Only the picture bends, what is written on it stays flat. Costs nothing while it is off.
export const TUBE = {
	bulge: 0.026,        // how far the corners are drawn in, as a share of half the picture. The middle of each edge stays put
	lines: 0.07,         // how much darker it is between two lines, 0 to 1
	count: 210,          // lines from top to bottom, whatever the resolution of the picture. Fewer are higher
	pitch: 3,            // px of the screen a line needs at least, finer ones flicker
	soft: 0.3,           // how far a pixel runs into the one beside it, as a share of its width
	shade: 0.24,         // vignette: how much darker the corners are. The middle of each edge gets a third of it, the middle of the picture nothing
	corner: 0.03,        // radius of the rounded corners, as a share of the height
	most: 2160,          // rows it is drawn with at most
};

const vertex = `attribute vec2 p; varying vec2 at; void main() { at = p; gl_Position = vec4( p, 0., 1. ); }`;
const fragment = `precision highp float;
varying vec2 at;
uniform sampler2D map;
uniform vec2 size, px;       // pixels of the picture, pixels of the picture per pixel of the screen
uniform float rows, aspect;

// Hard pixels with an edge just as wide as needed, otherwise they come out uneven along the curve
vec2 snap( vec2 q, vec2 edge ) { vec2 i = floor( q + 0.5 ), d = q - i; return i + clamp( d / edge, -0.5, 0.5 ); }

void main() {

	vec2 c = at * ( 1. + ${ TUBE.bulge.toFixed( 4 ) } * at.yx * at.yx ), uv = c * 0.5 + 0.5;
	vec3 col = texture2D( map, snap( uv * size, max( px, vec2( ${ TUBE.soft.toFixed( 3 ) }, 0. ) ) ) / size ).rgb;
	// Darkest between the lines, the rest a little brighter, so the picture as a whole stays as bright as it was
	col *= 1. - ${ ( TUBE.lines / 2 ).toFixed( 4 ) } * cos( uv.y * rows * 6.2831853 );
	float far = dot( c, c ) * 0.5; col *= 1. - ${ TUBE.shade.toFixed( 3 ) } * far * sqrt( far );
	const float r = ${ ( TUBE.corner * 2 ).toFixed( 4 ) };
	vec2 k = abs( c ) * vec2( aspect, 1. ) - vec2( aspect, 1. ) + r;
	float out_ = length( max( k, 0. ) ) + min( max( k.x, k.y ), 0. ) - r, blur = 2. * px.y / size.y;
	gl_FragColor = vec4( col * ( 1. - smoothstep( - blur, blur, out_ ) ), 1. );

}`;

export class Tube {

	// from: the canvas the game draws on, to: the one on top of it
	constructor( renderer, to ) { Object.assign( this, { renderer, from: renderer.domElement, to, gl: null, on: false, seen: - 1 } ); }

	set( on ) {

		if ( on && ! this.gl ) on = this.build();
		this.on = on; this.to.hidden = ! on; this.seen = - 1;

	}

	build() {

		const gl = this.gl = this.to.getContext( 'webgl', { alpha: false, antialias: false, depth: false, stencil: false } );
		if ( ! gl ) return false;
		const setUp = () => {

			const prog = gl.createProgram();
			for ( const [ kind, code ] of [ [ gl.VERTEX_SHADER, vertex ], [ gl.FRAGMENT_SHADER, fragment ] ] ) { const s = gl.createShader( kind ); gl.shaderSource( s, code ); gl.compileShader( s ); gl.attachShader( prog, s ); }
			gl.linkProgram( prog );
			if ( ! gl.getProgramParameter( prog, gl.LINK_STATUS ) ) { console.warn( 'tube', gl.getProgramInfoLog( prog ) ); return false; }
			gl.useProgram( prog );
			gl.bindBuffer( gl.ARRAY_BUFFER, gl.createBuffer() ); gl.bufferData( gl.ARRAY_BUFFER, new Float32Array( [ - 1, - 1, 3, - 1, - 1, 3 ] ), gl.STATIC_DRAW );
			gl.bindAttribLocation( prog, 0, 'p' );
			const a = gl.getAttribLocation( prog, 'p' ); gl.enableVertexAttribArray( a ); gl.vertexAttribPointer( a, 2, gl.FLOAT, false, 0, 0 );
			gl.bindTexture( gl.TEXTURE_2D, gl.createTexture() );
			for ( const [ k, v ] of [ [ gl.TEXTURE_MIN_FILTER, gl.LINEAR ], [ gl.TEXTURE_MAG_FILTER, gl.LINEAR ], [ gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE ], [ gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE ] ] ) gl.texParameteri( gl.TEXTURE_2D, k, v );
			gl.pixelStorei( gl.UNPACK_FLIP_Y_WEBGL, true );
			this.at = Object.fromEntries( [ 'size', 'px', 'rows', 'aspect' ].map( ( n ) => [ n, gl.getUniformLocation( prog, n ) ] ) );
			return true;

		};
		this.to.addEventListener( 'webglcontextlost', ( e ) => e.preventDefault() );
		this.to.addEventListener( 'webglcontextrestored', setUp );
		return setUp();

	}

	// Right after drawing, the browser throws the picture away once it is on the screen. Nothing new, nothing to do
	show() {

		const { gl, from, to, at, renderer: { info: { render } } } = this;
		if ( ! this.on || render.frame === this.seen || gl.isContextLost() ) return;
		this.seen = render.frame;
		const k = Math.min( Math.max( 1, devicePixelRatio ), TUBE.most / innerHeight ), w = Math.round( innerWidth * k ), h = Math.round( innerHeight * k );
		if ( to.width !== w || to.height !== h ) { to.width = w; to.height = h; gl.viewport( 0, 0, w, h ); }
		gl.texImage2D( gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from );
		gl.uniform2f( at.size, from.width, from.height );
		gl.uniform2f( at.px, from.width / w, from.height / h );
		gl.uniform1f( at.rows, Math.min( TUBE.count, h / TUBE.pitch ) );
		gl.uniform1f( at.aspect, w / h );
		gl.drawArrays( gl.TRIANGLES, 0, 3 );

	}

	// Where on the screen a point of the picture ends up. Both from - 1 to 1, 0 is the middle
	bend( x, y ) {

		if ( ! this.on ) return [ x, y ];
		let u = x, v = y;
		for ( let i = 0; i < 4; i ++ ) { u = x / ( 1 + TUBE.bulge * v * v ); v = y / ( 1 + TUBE.bulge * u * u ); }
		return [ u, v ];

	}

}
