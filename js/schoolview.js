// The tutorial on screen: signs across the road, which swing up as the car goes under them, the painted
// lines through the S-bends, and the license at the end. Rules in school.js.
import * as THREE from 'three';
import { offset } from './track.js';
import { SCHOOL, LINES } from './school.js';
import { padButton } from './pads.js';

const FONT = '"Pixelify Sans", monospace', TONES = { lime: '#a8f03a', yellow: '#ffe135', red: '#ff4a62', white: '#fff6fb', night: '#35137a', pink: '#ff3fa4', green: '#1c7a4c' };
const OF = { safe: 'lime', smooth: 'yellow', brave: 'red', scenic: 'white' };
const W = 256, H = 80, LOW = 3, WIDE = 13, TALL = WIDE * H / W;   // picture in pixels, lower edge and size of a sign in m

// Names of the controls, for whatever is in use: keyboard, gamepad or the wheel
export function controls( pad, wheel ) {

	if ( ! pad ) return { gas: '\u2191', brake: '\u2193', steer: '\u2190 \u2192', nitro: 'SPACE', power: 'Q', reset: 'R', menu: 'ESC' };
	return { gas: padButton( 7 ), brake: padButton( 6 ), steer: wheel ? 'turn it' : 'left stick', nitro: padButton( 1 ), power: padButton( 3 ), reset: padButton( 4 ), menu: padButton( 9 ).toUpperCase() };

}

export class SchoolView {

	constructor( scene, track, school ) {

		Object.assign( this, { track, school, keys: controls(), signs: [] } );
		const mat = ( o ) => new THREE.MeshLambertMaterial( { flatShading: true, ...o } ), pole = new THREE.CylinderGeometry( 0.2, 0.2, LOW + TALL + 0.6, 7 ), bar = new THREE.CylinderGeometry( 0.14, 0.14, WIDE + 1, 6 ).rotateZ( Math.PI / 2 ), pink = mat( { color: TONES.pink } ), white = mat( { color: TONES.white } );
		for ( const q of track.school.signs ) {

			const p = track.at( q.s ), g = new THREE.Group(), flap = new THREE.Group(), cv = document.createElement( 'canvas' );
			cv.width = W; cv.height = H;
			const map = new THREE.CanvasTexture( cv );
			map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
			// Lit by itself, so that it can be read against the light as well
			const face = new THREE.Mesh( new THREE.PlaneGeometry( WIDE, TALL ).rotateY( Math.PI ).translate( 0, - TALL / 2, - 0.08 ), new THREE.MeshBasicMaterial( { map, fog: false } ) );
			const back = new THREE.Mesh( new THREE.BoxGeometry( WIDE + 0.2, TALL + 0.2, 0.1 ).translate( 0, - TALL / 2, 0 ), pink );
			back.castShadow = true;
			flap.add( face, back ); flap.position.y = LOW + TALL;
			const top = new THREE.Mesh( bar, white ); top.position.y = LOW + TALL + 0.1;
			g.add( flap, top );
			const out = Math.max( WIDE / 2 + 0.3, track.halfAt( q.s ) + 1 );
			for ( const x of [ - out, out ] ) { const m = new THREE.Mesh( pole, white ); m.position.set( x, ( LOW + TALL + 0.6 ) / 2 - 0.3, 0 ); m.castShadow = true; g.add( m ); }
			g.position.set( p.x, p.y, p.z ); g.rotation.y = p.yaw;
			scene.add( g );
			this.signs.push( { q, flap, map, g: cv.getContext( '2d' ), swing: 0 } );

		}

		for ( const b of track.school.bends ) for ( const [ over, tone ] of [ [ null, 'lime' ], [ - SCHOOL.near, 'yellow' ], [ SCHOOL.brave, 'red' ] ] ) scene.add( this.stripe( b, over, tone ) );
		this.paint();

	}

	// Painted line, a little above road and grass. Dashes, so that it does not look like the edge of the road
	stripe( b, over, tone ) {

		const { track } = this, pos = [], idx = [], from = b.apexes[ 0 ].s - b.reach - 4, to = b.apexes[ 1 ].s + b.reach + 4, lift = { lime: 0.05, yellow: 0.055, red: 0.06 }[ tone ];
		for ( let s = from, n = 0; s <= to; s += 0.5, n ++ ) {

			const p = track.at( s ), d = over === null ? 0 : track.school.swerve( b, s, over );
			for ( const e of [ - 0.2, 0.2 ] ) { const [ x, z ] = offset( p, d + e ); pos.push( x, p.y + lift, z ); }
			if ( n && n % 6 < 5 ) { const a = n * 2 - 2; idx.push( a, a + 1, a + 2, a + 1, a + 3, a + 2 ); }

		}

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setIndex( idx ); g.computeVertexNormals();
		const m = new THREE.Mesh( g, new THREE.MeshLambertMaterial( { color: TONES[ tone ], emissive: TONES[ tone ], emissiveIntensity: 0.25, side: THREE.DoubleSide } ) );
		m.receiveShadow = true;
		return m;

	}

	// What a sign says: head, then words with their colours
	words( { head = '', text = '', tones, result } ) {

		const { school, keys } = this, L = school.lines, fill = ( t ) => t.replace( /\{(\w+)\}/g, ( _, k ) => keys[ k ] ?? school.speeds[ k ] ?? '---' );
		if ( ! result ) return [ fill( head ), tones || [ [ fill( text ), 'white' ] ] ];
		const l = L[ result ], first = L.bend, say = ( v ) => `${ LINES[ v.kind ] } ${ v.time.toFixed( 2 ) } s`;
		if ( ! l ) return [ 'YOUR LINE', [ [ '---', 'white' ] ] ];
		if ( result === 'bend' || ! first ) return [ `YOUR LINE: ${ LINES[ l.kind ].toUpperCase() }`, [ [ `${ l.time.toFixed( 2 ) } s`, OF[ l.kind ] ] ] ];
		return [ l.time < first.time ? `${ ( first.time - l.time ).toFixed( 2 ) } s FASTER` : 'NO FASTER THIS TIME', [ [ say( first ), OF[ first.kind ] ], [ say( l ), OF[ l.kind ] ] ] ];

	}

	paint() {

		for ( const v of this.signs ) {

			const { q, g, map } = v, say = this.words( q ), [ head, words ] = say, stamp = JSON.stringify( say );
			if ( stamp === v.stamp ) continue;
			v.stamp = stamp;
			const line = ( t, x, y, size, color, room ) => { g.font = `700 ${ size }px ${ FONT }`; g.fillStyle = color; g.fillText( t, x, y, room ); };
			g.textAlign = 'center'; g.textBaseline = 'middle';
			g.fillStyle = TONES.white; g.fillRect( 0, 0, W, H );
			g.fillStyle = TONES.night; g.fillRect( 3, 3, W - 6, H - 6 );
			line( head, W / 2, 28, 30, TONES.yellow, W - 20 );
			words.forEach( ( [ t, tone ], i ) => line( t, W * ( i + 0.5 ) / words.length, 58, 21, TONES[ tone ], W / words.length - 12 ) );
			map.needsUpdate = true;

		}

	}

	// Up out of the way of the camera while the car goes under, and down again behind it
	update( dt, car, keys ) {

		this.keys = keys;
		this.paint();   // only what has changed
		for ( const v of this.signs ) {

			const d = car.where.s - v.q.s, open = d > - 5 && d < 25 ? 1 : 0;
			v.swing += ( open - v.swing ) * ( 1 - Math.exp( - 14 * dt ) );
			v.flap.rotation.x = v.swing * 1.9;

		}

	}

}

const $ = ( id ) => document.getElementById( id );

// The license: { img, kmh, time, bends }, as it is kept in the storage
export function showLicense( box, d ) {

	box.replaceChildren();
	const el = ( tag, text, cls = '' ) => Object.assign( document.createElement( tag ), { textContent: text, className: cls } ), facts = document.createElement( 'dl' ), side = document.createElement( 'div' );
	const row = ( k, v ) => facts.append( el( 'dt', k ), el( 'dd', v ) );
	row( 'Class', 'D, for Drifting' );
	row( 'Issued', new Date( d.time ).toLocaleDateString( 'en-GB' ) );
	if ( d.kmh ) row( 'Photo taken at', `${ d.kmh } km/h` );
	if ( d.bends ) row( 'Line of choice', d.bends );
	row( 'Valid', 'Until the sugar runs out' );
	if ( typeof d.img === 'string' && d.img.startsWith( 'data:image/' ) ) side.append( Object.assign( new Image(), { src: d.img, alt: 'Speed camera photo' } ) ); else side.append( el( 'div', '?', 'noface' ) );
	box.append( el( 'strong', 'Driftopia Driver\u2019s License' ), side, facts );

}

export const licenseOpen = () => ! $( 'license' ).hidden;
