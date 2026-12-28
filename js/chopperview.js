// The police helicopter on screen, after an MD 902: five blades, no tail rotor, air blown out of the boom instead.
// Its livery is painted as one picture per side and laid over the hull from the flank. That one comes after the
// detailed vehicles; after the blocky ones flies one of a few plain blocks (buildBlocks). Rules in chopper.js.
import * as THREE from 'three';

const WHITE = '#f4f3ee', GREEN = '#16936c', DARK = '#1b1c26', GLASS = '#2a3346', GREY = '#8d93a0';
export const BEAM = { wide: 3.6, day: [ 0.03, 0.16 ], night: [ 0.1, 0.5 ] };   // m, radius of the light on the ground; how strong cone and spot are

// The picture is drawn in the coordinates of a photo from the left: 151 px per metre, the rotor at 760, the ground at 900
const PX = 151, AT = [ 760, 900 ], BOX = [ 270, 500, 1510, 340 ], SCALE = 0.25;

function livery( side ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = Math.round( BOX[ 2 ] * SCALE ); canvas.height = Math.round( BOX[ 3 ] * SCALE );
	const g = canvas.getContext( '2d' );
	g.fillStyle = WHITE; g.fillRect( 0, 0, canvas.width, canvas.height );
	if ( side < 0 ) { g.translate( canvas.width, 0 ); g.scale( - 1, 1 ); }   // the right side: nose to the right
	g.scale( SCALE, SCALE ); g.translate( - BOX[ 0 ], - BOX[ 1 ] );
	const area = ( color, ...p ) => { g.fillStyle = color; g.beginPath(); p.forEach( ( [ x, y ] ) => g.lineTo( x, y ) ); g.fill(); };
	const lower = [ [ 1790, 662 ], [ 1090, 626 ], [ 1000, 626 ], [ 930, 650 ], [ 840, 735 ], [ 755, 830 ] ];
	area( GREEN, [ 520, 830 ], [ 650, 722 ], [ 790, 622 ], [ 850, 586 ], [ 920, 570 ], [ 1090, 500 ], [ 1790, 500 ], ...lower );
	g.strokeStyle = GREEN; g.lineWidth = 8; g.beginPath(); lower.forEach( ( [ x, y ] ) => g.lineTo( x + 10, y + 16 ) ); g.stroke();
	// Glass: windscreen, chin, door, cabin
	area( GLASS, [ 250, 668 ], [ 250, 500 ], [ 450, 500 ], [ 535, 500 ], [ 527, 548 ], [ 440, 585 ], [ 380, 642 ] );
	area( GLASS, [ 260, 670 ], [ 382, 652 ], [ 352, 745 ], [ 300, 770 ] );
	for ( const p of [ [ [ 380, 710 ], [ 428, 612 ], [ 480, 572 ], [ 527, 566 ], [ 502, 650 ], [ 452, 696 ] ], [ [ 593, 657 ], [ 628, 570 ], [ 767, 578 ], [ 762, 652 ] ] ] ) area( DARK, ...p );
	g.strokeStyle = '#c9c9c4'; g.lineWidth = 4;
	for ( const x of [ 572, 775 ] ) { g.beginPath(); g.moveTo( x, 560 ); g.lineTo( x, 790 ); g.stroke(); }
	area( '#f2c230', [ 478, 735 ], [ 512, 685 ], [ 530, 685 ], [ 496, 735 ] );
	// Lettering, readable from both sides
	const write = ( text, x, y, size, tilt ) => { g.save(); g.translate( x, y ); g.rotate( tilt ); g.scale( side, 1 ); g.fillStyle = '#ffffff'; g.font = `bold ${ size }px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText( text, 0, 0 ); g.restore(); };
	write( 'Polizei', 768, 706, 72, - 0.72 );
	write( 'D-ONUT', 1300, 612, 48, 0.02 );
	const map = new THREE.CanvasTexture( canvas );
	map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
	return map;

}

const lambert = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } );

// A hull over cross-sections [ z, bottom, top, half width ]. side: only this half, with the picture laid over it
function loft( sections, side = 0, square = 0.75 ) {

	const N = side ? 8 : 16, pos = [], uv = [], ring = ( [ z, low, top, w ] ) => Array.from( { length: N + 1 }, ( _, i ) => {

		const a = side ? - Math.PI / 2 + i / N * Math.PI : i / N * Math.PI * 2, c = Math.cos( a ), s = Math.sin( a );
		return [ Math.sign( c ) * Math.abs( c ) ** square * w * ( side || 1 ), ( low + top ) / 2 + Math.sign( s ) * Math.abs( s ) ** square * ( top - low ) / 2, z ];

	} );
	const put = ( [ x, y, z ] ) => { const u = ( AT[ 0 ] - z * PX - BOX[ 0 ] ) / BOX[ 2 ]; pos.push( x, y, z ); uv.push( side < 0 ? 1 - u : u, 1 - ( AT[ 1 ] - y * PX - BOX[ 1 ] ) / BOX[ 3 ] ); };
	const rings = sections.map( ring );
	for ( let i = 0; i < rings.length - 1; i ++ ) for ( let k = 0; k < N; k ++ ) { const a = rings[ i ], b = rings[ i + 1 ]; for ( const p of [ a[ k ], b[ k ], b[ k + 1 ], a[ k ], b[ k + 1 ], a[ k + 1 ] ] ) put( p ); }
	for ( const [ r, s ] of [ [ rings[ 0 ], sections[ 0 ] ], [ rings.at( - 1 ), sections.at( - 1 ) ] ] ) for ( let k = 0; k < N; k ++ ) for ( const p of [ r[ k ], r[ k + 1 ], [ 0, ( s[ 1 ] + s[ 2 ] ) / 2, s[ 0 ] ] ] ) put( p );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uv, 2 ) ); g.computeVertexNormals();
	return g;

}

export function buildChopper() {

	const root = new THREE.Group(), body = new THREE.Group(), rotor = new THREE.Group();
	root.add( body );
	const add = ( g, color, x = 0, y = 0, z = 0, to = body ) => { const m = new THREE.Mesh( g, color.isMaterial ? color : lambert( { color, side: THREE.DoubleSide } ) ); m.position.set( x, y, z ); m.castShadow = true; to.add( m ); return m; };
	const box = ( w, h, l, x, y, z, color, to ) => add( new THREE.BoxGeometry( w, h, l ), color, x, y, z, to );
	const rod = ( r, a, b, color ) => { const p = new THREE.Vector3( ...a ), q = new THREE.Vector3( ...b ), m = add( new THREE.CylinderGeometry( r, r, p.distanceTo( q ), 6 ).rotateX( Math.PI / 2 ), color ); m.position.copy( p ).lerp( q, 0.5 ); m.lookAt( q ); };

	const hull = [
		[ 3.2, 1.25, 1.5, 0.14 ], [ 3.02, 1.0, 1.78, 0.42 ], [ 2.6, 0.78, 2.1, 0.7 ], [ 2, 0.6, 2.38, 0.86 ], [ 1.4, 0.52, 2.46, 0.92 ], [ 0.4, 0.5, 2.46, 0.94 ], [ - 0.5, 0.52, 2.43, 0.93 ],
		[ - 1.2, 0.7, 2.36, 0.84 ], [ - 1.75, 1.08, 2.28, 0.62 ], [ - 2.2, 1.48, 2.18, 0.36 ], [ - 4, 1.42, 2.08, 0.33 ], [ - 5.7, 1.3, 1.97, 0.32 ], [ - 6.5, 1.28, 1.95, 0.32 ], [ - 6.66, 1.38, 1.86, 0.22 ],
	];
	for ( const s of [ 1, - 1 ] ) add( loft( hull, s ), lambert( { map: livery( s ), side: THREE.DoubleSide } ) );
	// The slot the air comes out of instead of a tail rotor
	box( 0.5, 0.2, 0.42, 0, 1.36, - 6.3, DARK );

	// Hump with the gearbox, an engine on either side of it
	add( loft( [ [ 1.55, 2.36, 2.44, 0.3 ], [ 0.85, 2.3, 2.86, 0.5 ], [ 0.4, 2.3, 3.14, 0.46 ], [ - 0.45, 2.3, 3.16, 0.46 ], [ - 0.85, 2.3, 2.98, 0.5 ], [ - 1.8, 2.2, 2.76, 0.5 ], [ - 2.4, 2.1, 2.4, 0.34 ] ] ), WHITE );
	for ( const s of [ - 1, 1 ] ) {

		add( loft( [ [ - 0.15, 2.4, 2.86, 0.24 ], [ - 0.45, 2.32, 2.96, 0.32 ], [ - 1.4, 2.3, 2.9, 0.32 ], [ - 2, 2.3, 2.74, 0.26 ] ], 0, 1 ), WHITE, s * 0.52 );
		add( new THREE.CylinderGeometry( 0.2, 0.2, 0.05, 10 ).rotateX( Math.PI / 2 ), DARK, s * 0.54, 2.63, - 0.12 );
		add( new THREE.CylinderGeometry( 0.19, 0.17, 0.3, 10 ).rotateX( Math.PI / 2 ).rotateY( - s * 0.6 ), '#6b4a35', s * 0.64, 2.54, - 1.92 );
		add( new THREE.CylinderGeometry( 0.15, 0.15, 0.31, 10 ).rotateX( Math.PI / 2 ).rotateY( - s * 0.6 ), '#0b0b10', s * 0.645, 2.54, - 1.925 );
		[ '#15151a', '#d8282f', '#f2c230' ].forEach( ( c, i ) => box( 0.01, 0.07, 0.32, s * 0.845, 2.7 - i * 0.07, - 1.05, c ) );
		// Fins at the ends of the tailplane, leaning back
		const fin = new THREE.Shape( [ [ 5.1, 1.2 ], [ 4.75, 1.32 ], [ 5.25, 2.1 ], [ 5.35, 2.86 ], [ 5.55, 2.95 ], [ 5.95, 2.88 ], [ 5.8, 2.1 ], [ 5.5, 1.3 ] ].map( ( [ z, y ] ) => new THREE.Vector2( z, y ) ) );
		add( new THREE.ExtrudeGeometry( fin, { depth: 0.07, bevelEnabled: false } ).rotateY( Math.PI / 2 ), GREEN, s * 1.18 - 0.035 );
		box( 0.08, 0.1, 0.7, s * 1.18, 1.98, - 5.42, WHITE ).rotation.x = - 0.6;
		// Skids
		rod( 0.05, [ s * 1.02, 0.06, 2 ], [ s * 1.02, 0.06, - 0.95 ], DARK ); rod( 0.05, [ s * 1.02, 0.06, 2 ], [ s * 1.02, 0.36, 2.3 ], DARK );
		for ( const z of [ 1.6, - 0.35 ] ) rod( 0.045, [ s * 1.02, 0.08, z ], [ s * 0.55, 0.6, z ], DARK );
		box( 0.1, 0.06, 2.8, s * 0.9, 0.62, 0.85, DARK );

	}

	box( 2.36, 0.07, 0.5, 0, 1.98, - 5.42, GREEN );
	// Searchlight under the nose
	const lamp = add( new THREE.CylinderGeometry( 0.17, 0.17, 0.5, 10 ).rotateX( Math.PI / 2 ), DARK, 0.3, 0.55, 2.75 ); lamp.rotation.x = 0.7;
	rod( 0.04, [ 0.3, 0.65, 2.7 ], [ 0.3, 0.95, 2.5 ], DARK );
	const glow = ( color, x, y, z ) => { const m = add( new THREE.IcosahedronGeometry( 0.09, 0 ), new THREE.MeshBasicMaterial( { color } ), x, y, z ); m.castShadow = false; return m; };
	const lights = [ glow( '#ff2a3a', 0, 2.05, - 6.1 ), glow( '#3f8cff', 0, 0.44, 0.3 ) ];
	glow( '#ff2a3a', 1.26, 1.98, - 5.2 ); glow( '#35e06a', - 1.26, 1.98, - 5.2 );

	// Hub and five blades, a little droopy, and the disc they blur into
	add( new THREE.CylinderGeometry( 0.08, 0.1, 0.6, 8 ), GREY, 0, 3.35 );
	rotor.position.y = 3.68; body.add( rotor );
	add( new THREE.CylinderGeometry( 0.24, 0.3, 0.14, 10 ), WHITE, 0, 0, 0, rotor );
	for ( let i = 0; i < 5; i ++ ) {

		const arm = new THREE.Group(); arm.rotation.y = i / 5 * Math.PI * 2; rotor.add( arm );
		box( 0.16, 0.07, 1.1, 0, 0.02, 0.6, WHITE, arm );
		const blade = box( 0.27, 0.03, 4.1, 0, - 0.04, 3.1, '#d9dade', arm ); blade.rotation.x = 0.03;
		box( 0.28, 0.034, 0.25, 0, - 0.1, 5.02, '#f2b230', arm );

	}

	const disc = new THREE.Mesh( new THREE.CircleGeometry( 5.15, 32 ).rotateX( - Math.PI / 2 ), new THREE.MeshBasicMaterial( { color: '#c9ccd8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide } ) );
	disc.position.y = 3.64; body.add( disc );
	return { root, body, rotor, disc, lights, lamp };

}

// The same in the look of the simple cars: blocks, flat colours, four fat blades
export function buildBlocks() {

	const root = new THREE.Group(), body = new THREE.Group(), rotor = new THREE.Group();
	root.add( body );
	const box = ( w, h, l, x, y, z, color, to = body, basic ) => { const m = new THREE.Mesh( new THREE.BoxGeometry( w, h, l ), basic ? new THREE.MeshBasicMaterial( { color } ) : lambert( { color } ) ); m.position.set( x, y, z ); m.castShadow = ! basic; to.add( m ); return m; };
	const W = '#fff6fb', G = '#16b07c', D = '#241640', B = '#8fdcf0';
	// Cabin with a glass nose, engine on top, boom
	box( 1.9, 1.7, 3, 0, 1.45, 0.1, W ); box( 1.7, 0.75, 1.1, 0, 1.0, 2.0, W ); box( 1.74, 0.95, 0.9, 0, 1.75, 1.95, B ).rotation.x = 0.25;
	box( 1.94, 0.65, 0.8, 0, 1.8, 0.95, B ); box( 1.94, 0.65, 0.8, 0, 1.8, - 0.05, B );
	box( 1.2, 0.6, 2.4, 0, 2.55, - 0.4, W ); for ( const s of [ - 1, 1 ] ) box( 0.36, 0.36, 0.3, s * 0.36, 2.55, - 1.7, D );
	box( 0.7, 0.7, 4.4, 0, 1.85, - 3.5, W );
	// The green stripe climbs up the flank and runs on along the boom
	[ [ 0.75, 0.8 ], [ 0.35, 1.0 ], [ - 0.05, 1.2 ], [ - 0.45, 1.45 ], [ - 0.85, 1.7 ], [ - 1.2, 1.9 ] ].forEach( ( [ z, y ] ) => box( 1.96, 0.42, 0.42, 0, y, z, G ) );
	box( 0.76, 0.36, 4.42, 0, 1.98, - 3.52, G );
	box( 2.5, 0.12, 0.6, 0, 2.05, - 5.1, G ); for ( const s of [ - 1, 1 ] ) box( 0.14, 1.5, 0.7, s * 1.25, 2.1, - 5.2, G );
	for ( const s of [ - 1, 1 ] ) { box( 0.14, 0.14, 3.2, s * 0.95, 0.07, 0.4, D ); for ( const z of [ 1.2, - 0.5 ] ) box( 0.12, 0.6, 0.12, s * 0.9, 0.38, z, D ); }
	const lamp = box( 0.4, 0.4, 0.5, 0, 0.5, 2.2, D ); lamp.rotation.x = 0.7;
	const lights = [ box( 0.2, 0.2, 0.2, 0, 2.3, - 5.5, '#ff2a3a', body, true ), box( 0.24, 0.16, 0.24, 0, 0.55, 0.2, '#3f8cff', body, true ) ];
	box( 0.24, 0.5, 0.24, 0, 3.05, 0, D ); rotor.position.y = 3.35; body.add( rotor );
	box( 0.6, 0.18, 0.6, 0, 0, 0, D, rotor );
	for ( const a of [ 0, 1 ] ) { const arm = new THREE.Group(); arm.rotation.y = a * Math.PI / 2; rotor.add( arm ); box( 0.4, 0.08, 9.6, 0, 0, 0, D, arm ); for ( const e of [ - 1, 1 ] ) box( 0.41, 0.09, 0.6, 0, 0, e * 4.5, '#ffd84a', arm ); }
	const disc = new THREE.Mesh( new THREE.CircleGeometry( 4.8, 16 ).rotateX( - Math.PI / 2 ), new THREE.MeshBasicMaterial( { color: '#c9ccd8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide } ) );
	disc.position.y = 3.3; body.add( disc );
	return { root, body, rotor, disc, lights, lamp };

}

export class ChopperView {

	// fine: the detailed one
	constructor( scene, chopper, night = false, fine = true, fx = null ) {

		const m = fine ? buildChopper() : buildBlocks(), [ cone, spot ] = night ? BEAM.night : BEAM.day;
		Object.assign( this, { scene, fx, crew: [], chopper, m, time: 0, spot: new THREE.Vector3(), from: new THREE.Vector3(), lean: [ 0, 0 ], was: false } );
		if ( night ) m.disc.material.opacity = 0.04;
		if ( night && ! fine ) m.root.traverse( ( { material: a } ) => { if ( a?.emissive ) { a.emissive.copy( a.color ); a.emissiveIntensity = 0.45; } } );   // or it would be a black shadow in the sky
		// The light: a cone from the lamp to the ground, and the bright circle there
		const light = ( opacity ) => new THREE.MeshBasicMaterial( { color: '#fff6d0', transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false } );
		this.cone = new THREE.Mesh( new THREE.CylinderGeometry( 0.12, BEAM.wide, 1, 20, 1, true ).translate( 0, - 0.5, 0 ).rotateX( - Math.PI / 2 ), light( cone ) );
		this.pool = new THREE.Mesh( new THREE.CircleGeometry( BEAM.wide, 24 ).rotateX( - Math.PI / 2 ), light( spot ) );
		this.all = [ m.root, this.cone, this.pool ];
		for ( const o of this.all ) { o.visible = false; o.frustumCulled = false; scene.add( o ); }

	}

	// car: where the light points while the helicopter sees it, otherwise it searches around the last place
	update( dt, car ) {

		const { chopper: c, m } = this;
		this.float( dt );
		for ( const o of this.all ) o.visible = c.here;
		if ( ! c.here ) { this.was = false; return; }
		this.time += dt;
		// Nose down when speeding up, and into the bend
		const sin = Math.sin( c.yaw ), cos = Math.cos( c.yaw ), k = Math.min( 1, dt * 3 ), most = ( v ) => Math.max( - 0.4, Math.min( 0.4, v ) );
		this.lean[ 0 ] += ( most( ( c.ax * sin + c.az * cos ) * 0.02 + ( c.vx * sin + c.vz * cos ) * 0.004 ) - this.lean[ 0 ] ) * k;
		this.lean[ 1 ] += ( most( ( c.ax * cos - c.az * sin ) * - 0.02 ) - this.lean[ 1 ] ) * k;
		m.root.position.set( c.x, c.y + Math.sin( this.time * 1.3 ) * 0.3, c.z ); m.root.rotation.y = c.yaw;
		if ( c.down ) {

			// Shot down: on its side, smoking, the crew bails out
			if ( ! this.crew.length ) for ( const s of [ - 1, 1 ] ) this.crew.push( this.chute( c, s ) );
			const k = Math.min( 1, c.down );
			m.body.rotation.set( 0.5 * k, 0, 0.7 * k );
			for ( let i = 0; i < 3; i ++ ) this.fx?.puff( c.x + ( Math.random() - 0.5 ) * 2, c.y + 1.5 + Math.random() * 2, c.z + ( Math.random() - 0.5 ) * 2, 2.6 );
			m.rotor.rotation.y += dt * 9; m.lights[ 0 ].visible = m.lights[ 1 ].visible = false;
			this.cone.visible = this.pool.visible = false; this.was = false;
			return;

		}

		m.body.rotation.set( this.lean[ 0 ], 0, this.lean[ 1 ] );
		m.rotor.rotation.y += dt * 23;
		m.lights[ 0 ].visible = this.time % 1 < 0.12; m.lights[ 1 ].visible = ( this.time + 0.5 ) % 1 < 0.5;
		const { spot, from } = this, reach = c.sees ? 0 : 7;
		if ( c.sees || ! this.was ) { this.seen = [ car.x, car.z ]; this.was = true; }
		const x = this.seen[ 0 ] + Math.sin( this.time * 0.9 ) * reach, z = this.seen[ 1 ] + Math.sin( this.time * 1.3 ) * reach, q = Math.min( 1, dt * 7 );
		if ( spot.distanceTo( from ) > 200 || ! spot.lengthSq() ) spot.set( x, 0.12, z ); else spot.set( spot.x + ( x - spot.x ) * q, 0.12, spot.z + ( z - spot.z ) * q );
		m.root.updateMatrixWorld( true ); m.lamp.getWorldPosition( from );
		this.pool.position.copy( spot );
		this.cone.position.copy( from ); this.cone.lookAt( spot ); this.cone.scale.set( 1, 1, from.distanceTo( spot ) );
		this.cone.visible = this.pool.visible = from.distanceTo( spot ) < 130;

	}

	// Somebody on a striped parachute
	chute( c, s ) {

		const g = new THREE.Group(), put = ( geo, color, y ) => { const m = new THREE.Mesh( geo, new THREE.MeshLambertMaterial( { color, flatShading: true, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.3 } ) ); m.position.y = y; g.add( m ); return m; };
		for ( let i = 0; i < 8; i ++ ) put( new THREE.SphereGeometry( 1.7, 1, 4, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2 ), i % 2 ? '#fff6fb' : '#ff3fa4', 2.2 );
		for ( let i = 0; i < 4; i ++ ) { const a = i * Math.PI / 2, l = put( new THREE.CylinderGeometry( 0.02, 0.02, 2.5, 3 ), '#fff6fb', 1.1 ); l.position.x = Math.sin( a ) * 0.8; l.position.z = Math.cos( a ) * 0.8; l.rotation.set( Math.cos( a ) * 0.7, 0, - Math.sin( a ) * 0.7 ); }
		put( new THREE.BoxGeometry( 0.5, 0.75, 0.35 ), '#16b07c', - 0.3 ); put( new THREE.BoxGeometry( 0.36, 0.36, 0.36 ), '#ffd9b8', 0.28 ); put( new THREE.BoxGeometry( 0.42, 0.16, 0.42 ), '#fff6fb', 0.5 );
		g.position.set( c.x + s * 3, c.y, c.z + s * 2 );
		this.scene.add( g );
		return { g, s, t: 0 };

	}

	// They float down to the street or onto a roof, and are gone a little later
	float( dt ) {

		this.crew = this.crew.filter( ( q ) => {

			const p = q.g.position, floor = this.chopper.city.roof( p.x, p.z ) + 0.7;
			q.t += dt;
			if ( p.y > floor ) { p.x += q.s * dt * 1.2; p.y = Math.max( floor, p.y - dt * 3.6 ); q.g.rotation.z = Math.sin( q.t * 1.6 + q.s ) * 0.18; q.last = q.t; }
			if ( q.t - ( q.last ?? 0 ) < 3 ) return true;
			this.scene.remove( q.g );
			return false;

		} );

	}

}
