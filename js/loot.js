// Coins and power-ups. Coins raise the top speed until the end of the lap, power-ups go onto a
// stack in the car, and usePower sets off the one on top. The rules come without graphics, so that the test driver can check them.
import * as THREE from 'three';
import { offset } from './track.js';
import { padCoins } from './dash.js';
import { rise } from './decks.js';
import { SHADES } from './shades.js';

export const LOOT = {
	reach: 2,          // m around the car in which it picks things up
	magnetReach: 9,    // the same with a magnet
	magnetTime: 12,    // seconds
	rocketTime: 4,
	back: 15,          // seconds until something collected is back
	coinPoints: 50,    // times combo
	coinSpeed: 0.003,  // share of top speed per coin
	coinMax: 50,       // more coins only earn points
	rocketSpeed: 1.35, // multiple of top speed
	foreseen: 0.6,     // s an item is hidden because somebody else's car (net.js) seems to have got it, until its computer says so
	tie: 0.1,          // s: whoever comes no later than that behind it gets one as well, nobody can tell over the net
	stack: 5,          // power-ups that fit into the car, any more stay on the road
};

export const POWERS = { nitro: 'Full Tank', rocket: 'Rocket', magnet: 'Coin Magnet', oil: 'Oil Slick', iskandy: 'Iskandy Missile', stinger: 'Stingerbread Missile', smoke: 'Candyfloss Fog' };
const PEACE = { oil: 'nitro', iskandy: 'rocket' };   // instead of weapons in races without fighting

// Rows from the track data become single items with a position
export function placeLoot( track ) {

	return [ ...( track.def.loot || [] ).flatMap( ( l ) => {

		const B = l.deck !== undefined ? track.decks[ l.deck ] : l.branch === undefined ? null : track.branches[ l.branch ], n = l.count || 1;
		const mid = B ? B.base + B.len * l.at : track.onLeg( l );
		return Array.from( { length: n }, ( _, i ) => {

			const s = mid + ( i - ( n - 1 ) / 2 ) * ( l.spacing || 5 ), p = track.at( s );
			const d = ( l.side || 0 ) + Math.sin( i / Math.max( 1, n - 1 ) * Math.PI * 2 ) * ( l.swing || 0 ), [ x, z ] = offset( p, d );
			return { kind: l.kind, s, x, y: rise( p, d ) + ( track.knobs?.at( x, z, s ) || 0 ) + 0.95 + ( l.lift || 0 ), z, gone: 0 };

		} );

	} ), ...padCoins( track ) ];

}

export class Loot {

	// extra: more items, see stash.js. back: s until one is back, if not as usual
	constructor( track, fight = true, extra = [] ) { this.items = [ ...placeLoot( track ), ...extra.map( ( q ) => ( { ...q } ) ) ]; if ( ! fight ) for ( const q of this.items ) q.kind = PEACE[ q.kind ] || q.kind; }
	reset() { for ( const q of this.items ) q.gone = q.hint = 0; }
	// While the helicopter is up, one place in the city holds the only missile against it instead of oil (sky in stash.js)
	sky( up, random = Math.random ) {

		if ( up === !! this.up ) return;
		this.up = up;
		const all = this.items.filter( ( q ) => q.sky ), one = up && all[ random() * all.length | 0 ];
		for ( const q of this.items ) if ( q.sky !== undefined ) { q.off = q.sky !== ( !! one && q.x === one.x && q.z === one.z ); if ( q.sky ) q.gone = 0; }

	}

	tick( dt ) { for ( const q of this.items ) { if ( q.gone > 0 ) q.gone -= dt; if (q.hint > 0) q.hint -= dt; } }

	reaches({ x, y, z, magnet }, q) {

		const dx = q.x - x, dz = q.z - z, reach = q.kind === 'coin' && magnet > 0 ? LOOT.magnetReach : LOOT.reach;
		return dx * dx + dz * dz <= reach * reach && Math.abs(q.y - y) <= 3;

	}

	// A car driven on another computer: what it seems to get is out of sight at once, took follows
	foresee(car, full) {

		if (!car.falling) for (const q of this.items) if (!(q.gone > 0 || q.hint > 0) && (q.kind === 'coin' || !full) && this.reaches(car, q)) q.hint = LOOT.foreseen;

	}

	took(i, late) { const q = this.items[i]; if (q) { q.gone = Math.max(q.gone, LOOT.back - late); q.hint = 0; } }

	// Everything within reach goes to this car. style books the points. Returns the numbers of the items, if any
	collect( car, style ) {

		let got = null;
		if ( car.falling ) return got;
		for ( const q of this.items ) {

			if ( q.gone > 0 || q.off || q.hint > 0 && q.hint < LOOT.foreseen - LOOT.tie || ! this.reaches(car, q) ) continue;
			if ( q.kind !== 'coin' && q.kind !== 'shades' && q.kind !== 'biscuit' && car.stack.length >= LOOT.stack ) continue;
			q.gone = q.back || LOOT.back;
			const kind = q.kind === 'nitro' && ! car.tuning.nitroTime ? 'rocket' : q.kind;   // cars without a tank get a rocket instead
			if ( kind === 'coin' ) car.coins ++; else if ( kind === 'shades' ) car.shades = SHADES.time; else if ( kind !== 'biscuit' ) car.stack.push( kind );
			style.loot( kind, car );
			(got ||= []).push(this.items.indexOf(q));

		}

		return got;

	}

}

// Sets off the power-up on top of the stack. Returns which one, or nothing
export function usePower( car, style ) {

	if ( car.falling || ! car.stack.length ) return;
	const kind = car.stack.pop();
	if ( kind === 'nitro' ) car.nitro = 1;
	else if ( kind === 'magnet' ) car.magnet += LOOT.magnetTime;
	else if ( kind === 'rocket' ) car.rocket += LOOT.rocketTime;
	else car.fired = kind;   // Arms takes over
	style.on( 'used', { kind } );
	return kind;

}

// The stack on screen, the top one first and with the button that sets it off
export function showStack( el, { stack }, button ) {

	const now = `${ button } ${ stack }`;
	if ( el.dataset.now === now ) return;
	el.dataset.now = now;
	el.replaceChildren( ...stack.toReversed().map( ( kind, i ) => {

		const row = document.createElement( 'div' );
		row.className = kind; row.textContent = POWERS[ kind ];
		if ( ! i ) row.prepend( Object.assign( document.createElement( 'kbd' ), { textContent: button } ) );
		return row;

	} ) );

}

// Shows the items: spinning coins as one instanced mesh, power-ups as small models
export class LootView {

	// far: m from the car within which power-ups are drawn
	constructor( scene, loot, far = Infinity ) {

		this.loot = loot; this.far = far; this.t = 0; this.o = new THREE.Object3D();
		this.gone = null;   // the replay has its own idea of what has been collected: s per item, in the order of loot.items
		this.n = new Map( loot.items.map( ( q, i ) => [ q, i ] ) );
		this.coins = loot.items.filter( ( q ) => q.kind === 'coin' );
		this.powers = loot.items.filter( ( q ) => q.kind !== 'coin' ).map( ( q ) => { const m = model( q.kind ); m.position.set( q.x, q.y + 0.3, q.z ); scene.add( m ); return { q, m }; } );
		if ( ! this.coins.length ) return;
		const lit = ( color ) => new THREE.MeshLambertMaterial( { color, flatShading: true, emissive: color, emissiveIntensity: 0.35 } );
		this.rim = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.62, 0.62, 0.16, 12 ).rotateX( Math.PI / 2 ), lit( '#ffc21f' ), this.coins.length );
		this.face = new THREE.InstancedMesh( new THREE.CylinderGeometry( 0.42, 0.42, 0.2, 6 ).rotateX( Math.PI / 2 ), lit( '#fff08a' ), this.coins.length );
		for ( const m of [ this.rim, this.face ] ) { m.frustumCulled = false; m.castShadow = true; scene.add( m ); }

	}

	update( dt, car = null ) {

		this.t += dt;
		const left = ( q ) => this.gone ? this.gone[ this.n.get( q ) ] : q.gone > 0 ? q.gone : q.hint > 0 ? 1 : 0;
		this.coins.forEach( ( q, i ) => {

			// Shrinks away when collected, grows back before it can be taken again
			const gone = left( q ), k = gone > 0 ? Math.max( 0, 1 - gone ) * 0.6 : 1;
			this.o.position.set( q.x, q.y + Math.sin( this.t * 3 + i ) * 0.1, q.z );
			this.o.rotation.y = this.t * 3 + i * 0.5; this.o.scale.setScalar( k ); this.o.updateMatrix();
			this.rim.setMatrixAt( i, this.o.matrix ); this.face.setMatrixAt( i, this.o.matrix );

		} );
		if ( this.rim ) this.rim.instanceMatrix.needsUpdate = this.face.instanceMatrix.needsUpdate = true;
		for ( const { q, m } of this.powers ) { m.visible = left( q ) <= 0 && ! q.off && ( ! car || Math.hypot( q.x - car.x, q.z - car.z ) < this.far ); m.rotation.y = this.t * 2; m.position.y = q.y + 0.35 + Math.sin( this.t * 2.5 ) * 0.15; }

	}

}

export function model( kind ) {

	const g = new THREE.Group(), put = ( geo, color, x = 0, y = 0, z = 0 ) => {

		const m = new THREE.Mesh( geo, new THREE.MeshLambertMaterial( { color, flatShading: true, emissive: color, emissiveIntensity: 0.25 } ) );
		m.position.set( x, y, z ); m.castShadow = true; g.add( m );
		return m;

	};

	if ( kind === 'nitro' ) {

		put( new THREE.CylinderGeometry( 0.5, 0.5, 1.3, 9 ), '#1fa8ff' ); put( new THREE.CylinderGeometry( 0.53, 0.53, 0.35, 9 ), '#fff6fb' );
		put( new THREE.CylinderGeometry( 0.18, 0.45, 0.35, 9 ), '#1fa8ff', 0, 0.8 ); put( new THREE.CylinderGeometry( 0.2, 0.2, 0.25, 7 ), '#ffe135', 0, 1.05 );

	} else if ( kind === 'rocket' ) {

		put( new THREE.CylinderGeometry( 0.42, 0.42, 1.2, 9 ), '#fff6fb' ); put( new THREE.ConeGeometry( 0.44, 0.7, 9 ), '#ff2f4e', 0, 0.95 );
		for ( const a of [ 0, 1, 2 ] ) { const f = put( new THREE.BoxGeometry( 0.12, 0.6, 0.5 ), '#ff2f4e', Math.sin( a * 2.094 ) * 0.55, - 0.45, Math.cos( a * 2.094 ) * 0.55 ); f.rotation.y = a * 2.094; }
		put( new THREE.ConeGeometry( 0.3, 0.7, 7 ).rotateX( Math.PI ), '#ff8a1f', 0, - 0.95 );

	} else if ( kind === 'oil' ) {

		put( new THREE.CylinderGeometry( 0.55, 0.55, 1.3, 10 ), '#3a2a5c' );
		for ( const y of [ - 0.62, 0, 0.62 ] ) put( new THREE.CylinderGeometry( 0.6, 0.6, 0.12, 10 ), '#ffe135', 0, y );
		put( new THREE.IcosahedronGeometry( 0.26, 0 ), '#17101f', 0, 0.98 ); put( new THREE.ConeGeometry( 0.2, 0.4, 6 ), '#17101f', 0, 1.24 );

	} else if ( kind === 'iskandy' ) {

		// A candy cane with a warhead
		for ( let i = 0; i < 5; i ++ ) put( new THREE.CylinderGeometry( 0.3, 0.3, 0.32, 9 ), i % 2 ? '#fff6fb' : '#ff3fa4', 0, - 0.65 + i * 0.32 );
		put( new THREE.ConeGeometry( 0.31, 0.95, 9 ), '#a8f03a', 0, 1.26 );
		for ( let a = 0; a < 4; a ++ ) { const f = put( new THREE.BoxGeometry( 0.08, 0.45, 0.4 ), '#a8f03a', Math.sin( a * Math.PI / 2 ) * 0.42, - 0.62, Math.cos( a * Math.PI / 2 ) * 0.42 ); f.rotation.y = a * Math.PI / 2; }
		put( new THREE.ConeGeometry( 0.22, 0.6, 7 ).rotateX( Math.PI ), '#ff8a1f', 0, - 1.1 );

	} else if ( kind === 'smoke' ) {

		// A tin on a stick with candy floss coming out of the top
		put( new THREE.CylinderGeometry( 0.36, 0.36, 0.95, 10 ), '#8a7bff', 0, - 0.25 );
		for ( const y of [ - 0.68, 0.18 ] ) put( new THREE.CylinderGeometry( 0.41, 0.41, 0.13, 10 ), '#fff6fb', 0, y );
		put( new THREE.CylinderGeometry( 0.37, 0.37, 0.2, 10 ), '#ffe135', 0, - 0.25 );
		for ( const [ x, y, z, r, c ] of [ [ 0, 0.6, 0, 0.42, '#ffb8dc' ], [ 0.3, 0.85, 0.1, 0.32, '#ffe3f1' ], [ - 0.26, 0.92, - 0.1, 0.34, '#ffd0e8' ], [ 0.02, 1.22, 0.04, 0.27, '#ffb8dc' ] ] ) put( new THREE.IcosahedronGeometry( r, 0 ), c, x, y, z );

	} else if ( kind === 'biscuit' ) {

		// Butter biscuit with a toothed edge and dimples, in gold
		put( new THREE.BoxGeometry( 1.5, 1.05, 0.2 ), '#ffc21f' );
		for ( const e of [ - 1, 1 ] ) { for ( let i = 0; i < 7; i ++ ) put( new THREE.BoxGeometry( 0.14, 0.14, 0.2 ), '#ffd84a', - 0.66 + i * 0.22, e * 0.56 ); for ( let i = 0; i < 5; i ++ ) put( new THREE.BoxGeometry( 0.14, 0.14, 0.2 ), '#ffd84a', e * 0.79, - 0.44 + i * 0.22 ); }
		for ( let i = 0; i < 12; i ++ ) put( new THREE.BoxGeometry( 0.09, 0.09, 0.24 ), '#b9780a', - 0.48 + i % 4 * 0.32, - 0.3 + ( i / 4 | 0 ) * 0.3 );

	} else if ( kind === 'shades' ) {

		// Seen from both sides, wide enough to notice
		for ( const x of [ - 0.48, 0.48 ] ) { put( new THREE.BoxGeometry( 0.8, 0.5, 0.12 ), '#17101f', x, 0 ); put( new THREE.BoxGeometry( 0.56, 0.3, 0.16 ), '#3a2a5c', x, - 0.02 ); put( new THREE.BoxGeometry( 0.1, 0.1, 0.9 ), '#17101f', x * 1.75, 0.14, - 0.45 ); }
		put( new THREE.BoxGeometry( 0.3, 0.12, 0.12 ), '#17101f', 0, 0.12 );

	} else if ( kind === 'stinger' ) {

		// Slim, of gingerbread with icing
		put( new THREE.CylinderGeometry( 0.2, 0.2, 1.7, 8 ), '#b5652b' ); put( new THREE.ConeGeometry( 0.2, 0.45, 8 ), '#ff2f4e', 0, 1.07 );
		for ( const y of [ - 0.5, 0.05, 0.6 ] ) put( new THREE.CylinderGeometry( 0.23, 0.23, 0.12, 8 ), '#fff6fb', 0, y );
		for ( const [ y, r ] of [ [ - 0.75, 0.32 ], [ 0.75, 0.26 ] ] ) for ( let a = 0; a < 4; a ++ ) { const f = put( new THREE.BoxGeometry( 0.06, 0.28, 0.3 ), '#ffe135', Math.sin( a * Math.PI / 2 ) * r, y, Math.cos( a * Math.PI / 2 ) * r ); f.rotation.y = a * Math.PI / 2; }

	} else {

		put( new THREE.TorusGeometry( 0.55, 0.2, 6, 10, Math.PI ).rotateZ( Math.PI ), '#ff2f4e' );
		for ( const x of [ - 0.55, 0.55 ] ) { put( new THREE.CylinderGeometry( 0.2, 0.2, 0.5, 6 ), '#ff2f4e', x, 0.25 ); put( new THREE.CylinderGeometry( 0.21, 0.21, 0.25, 6 ), '#fff6fb', x, 0.6 ); }

	}

	return g;

}
