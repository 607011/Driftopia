// Rain: grey sky, drops, splashes and a wet road. Laid over a finished world like night.js, and
// goes together with it. On every track but the tutorial, in multiplayer only on tracks with rain: 'on'. What it does to the car: WET in setup.js.
import * as THREE from 'three';
import { pixels, ribbon } from './world.js';
import { offset } from './track.js';
import { rise } from './decks.js';

export const RAIN = {
	drops: 900,
	box: [ 44, 22, 44 ],   // m, the drops fall in a box around the camera
	fall: 26,              // m/s
	wind: [ 5, 2 ],        // m/s
	streak: 1 / 45,        // s, exposure time: how long a drop is drawn
	longest: 2.5,          // m of it at most
	pale: [ 0.75, 0.3 ],   // opacity of the drops next to the camera and at the edge of the box
	close: 260, closeBox: [ 12, 9, 12 ],   // more of them right in front of the camera, m
	width: 0.03, bright: 0.7,              // m, and their opacity
	sun: 0.3, sky: 0.72,   // share of the light that gets through the clouds
	haze: [ 25, 210 ],     // m, from where to where everything sinks into the rain
	splashes: 220,         // per second, on the road around the car
	spray: 90,             // per second, behind the wheels at 180 km/h
};

const CLOUDS = [ '#8f93b4', '#9da1c0', '#a9adca' ], HAZE = '#aeb2cc';
const DARK = [ '#0a0d20', '#0d1128', '#111530' ], DARKHAZE = '#0a0d22';
const mod = ( a, n ) => ( ( a % n ) + n ) % n;

export function cloudySky( [ top, mid, low ], haze ) {

	return pixels( 512, 256, ( px ) => {

		for ( let y = 0; y < 256; y ++ ) px( y < 60 ? top : y < 92 ? mid : y < 112 ? low : haze, 0, y, 512 );
		for ( let i = 0; i < 260; i ++ ) {

			const w = 18 + Math.random() * 60 | 0, x = Math.random() * ( 512 - w ) | 0, y = 24 + Math.random() * 78 | 0;
			px( [ top, mid, low ][ i % 3 ], x, y, w, 2 + Math.random() * 4 | 0 );

		}

	} );

}

export class Rain {

	// night: 0 to 1, how dark it is (sun.js)
	constructor( scene, world, track, fx, night, cars = 1 ) {

		Object.assign( this, { track, due: 0, sprayDue: 0, i: 0 } );
		const { sun, hemi, dome } = world, mix = ( a, b ) => new THREE.Color( a ).lerp( new THREE.Color( b ), night ), clouds = CLOUDS.map( ( c, i ) => `#${ mix( c, DARK[ i ] ).getHexString() }` ), haze = `#${ mix( HAZE, DARKHAZE ).getHexString() }`, part = ( day, dark ) => day + ( dark - day ) * night, { fog } = scene;
		sun.intensity *= part( RAIN.sun, 1 ); world.ambient = hemi.intensity *= part( RAIN.sky, 1 ); hemi.color.lerp( new THREE.Color( '#dfe4ff' ), 1 - night );
		fog.near = part( RAIN.haze[ 0 ], fog.near ); fog.far = part( RAIN.haze[ 1 ], fog.far * 0.8 );
		scene.fog.color.set( haze );
		for ( const o of dome.children ) o.visible = false;   // neither sun nor moon behind the clouds
		dome.material.map.dispose();
		dome.material.map = cloudySky( clouds, haze );
		dome.material.map.generateMipmaps = false; dome.material.map.minFilter = THREE.NearestFilter;

		// The road gets darker, with pale patches where the water stands. The shine picks up the headlights
		for ( const m of [ ...world.roads, ...world.byways || [] ] ) m.color.multiplyScalar( 0.68 );
		const water = pixels( 80, 128, ( px ) => { for ( let i = 0; i < 46; i ++ ) { const w = 3 + Math.random() * 12 | 0, x = 6 + Math.random() * ( 66 - w ) | 0, y = 2 + Math.random() * 120 | 0; px( '#ffffff', x, y, w, 2 ); px( '#ffffff', x + 1, y - 1, w - 2, 4 ); } } );
		const sheen = new THREE.MeshPhongMaterial( { map: water, color: mix( '#c3caf0', '#5a6cb0' ), specular: '#ffffff', shininess: 25, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
		// A city has no course for it to lie on
		if (!track.city) for (const [from, to, lift] of [[0, track.length, 0.02], ...track.branches.map((B) => [B.base, B.base + B.len, -0.01])]) {

			const wet = new THREE.Mesh(ribbon(track, from, to, 0.6, lift, 16), sheen);
			wet.receiveShadow = true;
			scene.add(wet);

		}

		// Drift smoke turns into spray, tyre marks hardly show
		const c = [ '#ffffff', '#dfe8ff', '#c8d6ff', '#eef3ff' ].map( ( x ) => new THREE.Color( x ) );
		for ( let i = 0; i < fx.N; i ++ ) fx.dust.setColorAt( i, c[ i % 4 ] );
		fx.dust.instanceColor.needsUpdate = true;
		fx.marks.material.opacity *= 0.4;
		this.fx = fx;

		// Drops: fixed points that get wrapped around the camera. Far ones are lines, paler with the distance, close ones
		// are strips with a real width, they give the rain its depth
		const layer = ( n, box, corners ) => {

			const g = new THREE.BufferGeometry(), at = ( k ) => new THREE.BufferAttribute( new Float32Array( n * corners * k ), k ).setUsage( THREE.DynamicDrawUsage ), pos = at( 3 ), color = at( 4 );
			g.setAttribute( 'position', pos ); g.setAttribute( 'color', color );
			return { g, pos, color, box, drops: Array.from( { length: n }, () => [ ...box.map( ( l ) => Math.random() * l ), 0.85 + Math.random() * 0.3 ] ) };

		};
		const paint = { color: mix( '#f4f7ff', '#6f82c8' ), vertexColors: true, transparent: true, depthWrite: false };
		this.strength = part( 1, 0.6 );
		this.far = layer( RAIN.drops, RAIN.box, 2 ); this.near = layer( RAIN.close, RAIN.closeBox, 4 );
		this.near.g.setIndex( Array.from( { length: RAIN.close }, ( _, i ) => [ 0, 1, 2, 2, 1, 3 ].map( ( k ) => i * 4 + k ) ).flat() );
		this.curtains = [ new THREE.LineSegments( this.far.g, new THREE.LineBasicMaterial( paint ) ), new THREE.Mesh( this.near.g, new THREE.MeshBasicMaterial( { ...paint, side: THREE.DoubleSide } ) ) ];
		for ( const m of this.curtains ) { m.frustumCulled = false; scene.add( m ); }
		this.eyes = new Map();   // how each camera moved since its last picture

		// Splashes on the road
		this.splash = new THREE.InstancedMesh( new THREE.BoxGeometry( 0.16, 0.1, 0.16 ), new THREE.MeshLambertMaterial( { color: '#e6edff' } ), 60 * cars );
		this.splash.frustumCulled = false;
		this.p = Array.from( { length: 60 * cars }, () => ( { life: 0 } ) );
		this.o = new THREE.Object3D();
		scene.add( this.splash );
		this.t = 0;

	}

	update( car, camera, dt ) { this.tick( [ car ], dt ); this.fall( camera ); }

	// The drops as this camera sees them, once per pane
	fall( camera ) {

		const { track } = this;
		camera.updateMatrixWorld();
		const now = camera.matrixWorld, c = camera.position, [ wx, wz ] = RAIN.wind;
		this.curtains[1].visible = !track.city || track.city.ceiling(c.x, c.z) > c.y + 40;   // no drops on the lens in a passage
		let eye = this.eyes.get( camera );
		if ( ! eye ) this.eyes.set( camera, eye = { was: now.clone(), turn: new THREE.Matrix4(), t: this.t, dt: 1 / 60 } );
		if ( this.t > eye.t ) {

			// A drop hanging in the air seems to move from turn * p to p. Not across a cut
			eye.dt = this.t - eye.t; eye.t = this.t;
			if ( Math.hypot( now.elements[ 12 ] - eye.was.elements[ 12 ], now.elements[ 14 ] - eye.was.elements[ 14 ] ) < 150 * eye.dt + 0.5 ) eye.turn.multiplyMatrices( now, eye.was.invert() ); else eye.turn.identity();
			eye.was.copy( now );

		}

		const m = eye.turn.elements, e = now.elements, share = RAIN.streak / eye.dt, p = [ 0, 0, 0 ], q = [ 0, 0, 0 ];
		// Head p and tail q of a drop: where it was a moment ago as seen by the camera, however that moves or turns
		const place = ( [ x, y, z, k ], [ w, h, d ], mx, my, mz ) => {

			const v = RAIN.fall * k;
			p[ 0 ] = mx - w / 2 + mod( x + wx * this.t - mx, w ); p[ 1 ] = my - h / 2 + mod( y - v * this.t - my, h ); p[ 2 ] = mz - d / 2 + mod( z + wz * this.t - mz, d );
			const a = p[ 0 ] - wx * eye.dt, b = p[ 1 ] + v * eye.dt, g = p[ 2 ] - wz * eye.dt;
			for ( let i = 0; i < 3; i ++ ) q[ i ] = ( m[ i ] * a + m[ i + 4 ] * b + m[ i + 8 ] * g + m[ i + 12 ] - p[ i ] ) * share;
			const l = Math.hypot( ...q ), cut = Math.min( 1, RAIN.longest / l );
			for ( let i = 0; i < 3; i ++ ) q[ i ] = p[ i ] + q[ i ] * cut;

		};

		const { far, near } = this;
		far.drops.forEach( ( drop, i ) => {

			place( drop, far.box, c.x, c.y, c.z );
			far.pos.array.set( p, i * 6 ); far.pos.array.set( q, i * 6 + 3 );
			const r = Math.hypot( p[ 0 ] - c.x, p[ 1 ] - c.y, p[ 2 ] - c.z ), alpha = this.strength * ( RAIN.pale[ 0 ] + ( RAIN.pale[ 1 ] - RAIN.pale[ 0 ] ) * Math.min( 1, r / far.box[ 0 ] * 2 ) );
			far.color.array.fill( 1, i * 8, i * 8 + 8 ); far.color.array[ i * 8 + 3 ] = alpha; far.color.array[ i * 8 + 7 ] = alpha * 0.4;

		} );

		// The close ones fall in front of the camera, it looks along - z
		const [ w, h, d ] = near.box, ahead = d / 2 - 1, mx = c.x - e[ 8 ] * ahead, my = c.y - e[ 9 ] * ahead, mz = c.z - e[ 10 ] * ahead;
		near.drops.forEach( ( drop, i ) => {

			place( drop, near.box, mx, my, mz );
			// A strip that turns its flat side towards the camera
			const [ ux, uy, uz ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ], q[ 2 ] - p[ 2 ] ], [ dx, dy, dz ] = [ p[ 0 ] - c.x, p[ 1 ] - c.y, p[ 2 ] - c.z ];
			let sx = uy * dz - uz * dy, sy = uz * dx - ux * dz, sz = ux * dy - uy * dx;
			const l = RAIN.width / 2 / ( Math.hypot( sx, sy, sz ) || 1 ), r = Math.hypot( dx, dy, dz ), P = near.pos.array, j = i * 12;
			sx *= l; sy *= l; sz *= l;
			for ( const [ n, o, s ] of [ [ 0, p, 1 ], [ 3, p, - 1 ], [ 6, q, 1 ], [ 9, q, - 1 ] ] ) { P[ j + n ] = o[ 0 ] + sx * s; P[ j + n + 1 ] = o[ 1 ] + sy * s; P[ j + n + 2 ] = o[ 2 ] + sz * s; }
			// Nothing pops up at the edge of the box, and nothing slaps right against the lens
			const edge = 1 - Math.max( Math.abs( p[ 0 ] - mx ) / w, Math.abs( p[ 1 ] - my ) / h, Math.abs( p[ 2 ] - mz ) / d ) * 2, alpha = this.strength * RAIN.bright * Math.min( 1, edge * 4 ) * Math.min( 1, Math.max( 0, r - 0.8 ) );
			near.color.array.fill( 1, i * 16, i * 16 + 16 );
			for ( let n = 0; n < 4; n ++ ) near.color.array[ i * 16 + n * 4 + 3 ] = n < 2 ? alpha : alpha * 0.3;   // tails fade out

		} );
		for ( const o of [ far, near ] ) o.pos.needsUpdate = o.color.needsUpdate = true;

	}

	// Everything on the road
	tick( cars, dt ) {

		this.t += dt;
		const { track, o } = this;
		for ( const car of cars ) for ( this.due += dt * RAIN.splashes; this.due >= 1; this.due -- ) {

			// Around the car where one may drive anywhere, otherwise on the road ahead
			if (car.loop) continue;
			if (track.city || track.def.stunt) {

				const a = car.yaw + (Math.random() - 0.5) * 2.4, d = 2 + Math.random() * 26, x = car.x + Math.sin(a) * d, z = car.z + Math.cos(a) * d;
				if (!track.city || track.city.ceiling(x, z) > 90) this.p[this.i++ % this.p.length] = { x, y: car.where.y + 0.06, z, life: 1 };
				continue;

			}
			const s = track.ahead( car.where.s, Math.random() * 34 - 6, car.route ), p = track.at( s ), side = ( Math.random() * 2 - 1 ) * ( track.halfAt( s ) - 0.4 ), [ x, z ] = offset( p, side );
			this.p[ this.i ++ % this.p.length ] = { x, y: rise( p, side ) + 0.06, z, life: 1 };

		}

		this.p.forEach( ( p, i ) => {

			p.life = Math.max( 0, p.life - dt * 6 );
			o.position.set( p.x || 0, ( p.y || 0 ) + ( 1 - p.life ) * 0.18, p.z || 0 ); o.scale.setScalar( p.life ); o.updateMatrix();
			this.splash.setMatrixAt( i, o.matrix );

		} );
		this.splash.instanceMatrix.needsUpdate = true;

		// Spray behind the rear wheels
		for ( const car of cars ) if ( car.grounded && ! car.loop && car.speed > 6 ) for ( this.sprayDue += dt * RAIN.spray * Math.min( 1.5, car.speed / 20 ); this.sprayDue >= 1; this.sprayDue -- ) {

			const side = Math.random() < 0.5 ? - 0.5 : 0.5, sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw );
			this.fx.puff( car.x - sin * 0.9 - cos * side, car.y - 0.5, car.z - cos * 0.9 + sin * side, 0.7 );

		}

	}

}
