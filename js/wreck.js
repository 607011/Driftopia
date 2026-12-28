// What is left of a patrol car after a missile: its parts fly, bounce off houses, get pushed around by the
// cars and sink in rivers, all of that in the scrapyard of the street lamps (lamps.js). Without graphics,
// WreckView in armsview.js shows them.
import { rigidBody, box, MotionType, MotionQuality } from 'crashcat';

export const WRECK = {
	out: [ 3, 9 ],     // m/s away from the middle
	up: [ 5, 13 ],     // m/s upwards
	spin: 11,          // rad/s at most, around every axis
	keep: 0.6,         // share of the speed of the car the parts go on with
	stay: 25,          // s until they are cleared away
	fade: 0.6,         // s that takes
	most: 6,           // wrecks at once, the oldest goes first
	least: 0.05,       // m, half the thickness of the thinnest part
};

export class Wrecks {

	// bits: the parts of the vehicle, { at: middle, half: half the size } from the ground below its middle, see carBits in cars.js
	constructor( lamps, bits, random = Math.random ) { Object.assign( this, { lamps, bits, random, list: [] } ); }

	// The scrapyard was cleared along with the lamps
	reset() { this.list = []; }

	// car: where it was and how fast. Returns the wreck, { t, parts: [ { body, gone (in the river) } ] }
	blow( car ) {

		while ( this.list.length >= WRECK.most ) this.clear( this.list[ 0 ] );
		const { world, layers } = this.lamps.yard, { random } = this, c = Math.cos( car.yaw ), s = Math.sin( car.yaw ), any = ( [ a, b ] ) => a + ( b - a ) * random(), low = car.y - 0.5;
		const parts = this.bits.map( ( { at: [ x, y, z ], half } ) => {

			const dx = x * c + z * s, dz = z * c - x * s, d = Math.hypot( dx, dz ), a = d > 0.15 ? Math.atan2( dx, dz ) + ( random() - 0.5 ) * 0.9 : random() * Math.PI * 2, out = any( WRECK.out ), turn = () => ( random() * 2 - 1 ) * WRECK.spin;
			const body = rigidBody.create( world, {
				motionType: MotionType.DYNAMIC, objectLayer: layers.BITS, shape: box.create( { halfExtents: half.map( ( h ) => Math.max( WRECK.least, h ) ), convexRadius: 0.01 } ), mass: 20,
				position: [ car.x + dx, Math.max( low + y, 0.1 ), car.z + dz ], quaternion: [ 0, Math.sin( car.yaw / 2 ), 0, Math.cos( car.yaw / 2 ) ],
				friction: 0.6, restitution: 0.35, linearDamping: 0.1, angularDamping: 0.3, gravityFactor: 1.4, motionQuality: MotionQuality.LINEAR_CAST,
			} );
			rigidBody.setLinearVelocity( world, body, [ car.vx * WRECK.keep + Math.sin( a ) * out, any( WRECK.up ), car.vz * WRECK.keep + Math.cos( a ) * out ] );
			rigidBody.setAngularVelocity( world, body, [ turn(), turn(), turn() ] );
			const p = { body };
			this.lamps.scrap.push( p );
			return p;

		} );
		const w = { t: 0, parts };
		this.list.push( w );
		return w;

	}

	step( dt ) { for ( const w of [ ...this.list ] ) if ( ( w.t += dt ) > WRECK.stay + WRECK.fade ) this.clear( w ); }

	clear( w ) {

		this.list.splice( this.list.indexOf( w ), 1 );
		for ( const p of w.parts ) if ( p.body ) this.lamps.drop( p );

	}

}
