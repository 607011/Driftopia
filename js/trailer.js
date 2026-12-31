// Trailer: hangs on the tractor by its kingpin and is dragged along. It cuts corners, swings out,
// takes off and folds up by itself, but does not act on the tractor. A chain has several links:
// the drawbar with the turntable is one, the trailer standing on it the next.
// spec: { hitch: kingpin behind the centre of the tractor, length: from there to the axles,
// tail: end of the whole chain behind the centre, nose: front end of the tractor, discs: for
// bumping, their distances from the kingpin, fold: largest bend in rad, next: spec of the next
// link, which hangs above the axles of this one }, all in m
import * as THREE from 'three';

const TRAILER = {
	hold: 7,         // how firmly the wheels resist sliding sideways, per second
	grip: 15,        // the most they can manage, in m/s²
	slick: 0.55,     // share of it left on a wet road and on snow
	fold: 1.35,      // rad, then the trailer touches the cab; unless the spec says otherwise
	room: 0.75,      // half the width, keeps the tail inside the rails
};
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const clamp = ( v, m ) => Math.min( m, Math.max( - m, v ) );

const up = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), m4 = new THREE.Matrix4(), quat = new THREE.Quaternion();

export class Trailer {

	constructor( spec ) { this.spec = { hitch: 0, discs: [], fold: TRAILER.fold, ...spec }; this.next = spec.next ? new Trailer( spec.next ) : null; this.reset(); }

	links() { return [ this, ...this.next?.links() || [] ]; }

	reset() { this.at = null; this.next?.reset(); }

	// What the next link sees as its tractor
	lead( car ) { return { x: this.x, y: this.y + 0.5, z: this.z, yaw: this.yaw, yawRate: this.rate, slope: car.slope, wet: car.wet, snowy: car.snowy, track: car.track, tuning: car.tuning, where: this.where, loop: car.loop }; }

	// Straight behind the car, at rest
	place( car ) {

		const { hitch, length } = this.spec, reach = hitch + length, x = car.x - Math.sin( car.yaw ) * reach, z = car.z - Math.cos( car.yaw ) * reach;
		const g = car.track?.ground( x, z, car.where.index );
		Object.assign( this, { yaw: car.yaw, rate: 0, slide: 0, tilt: 0, tip: 0, vy: 0, index: g?.index, where: g, y: g ? g.y : car.y - 0.5 - ( car.slope || 0 ) * reach, x, z, v: null } );
		this.at = this.pin( car );
		this.prev = { yaw: this.yaw, y: this.y };
		this.next?.place( this.lead( car ) );

	}

	pin( car ) { return [ car.x - Math.sin( car.yaw ) * this.spec.hitch, car.z - Math.cos( car.yaw ) * this.spec.hitch ]; }

	// Once per physics step. The ghost has no track, only its slope
	step( car, dt ) {

		if ( dt <= 0 ) return;
		this.move( car, dt );
		this.next?.step( this.lead( car ), dt );

	}

	move( car, dt ) {

		const { length, fold } = this.spec, track = car.track;
		const p = this.pin( car );
		if ( ! this.at || Math.hypot( p[ 0 ] - this.at[ 0 ], p[ 1 ] - this.at[ 1 ] ) > 4 ) { this.place( car ); return; }
		this.prev = { yaw: this.yaw, y: this.y };

		// How the kingpin moves, across the trailer
		const v = [ ( p[ 0 ] - this.at[ 0 ] ) / dt, ( p[ 1 ] - this.at[ 1 ] ) / dt ], old = this.v || v, nx = Math.cos( this.yaw ), nz = - Math.sin( this.yaw );
		this.at = p; this.v = v;
		const pull = clamp( ( ( v[ 0 ] - old[ 0 ] ) * nx + ( v[ 1 ] - old[ 1 ] ) * nz ) / dt, 60 );
		this.slide = v[ 0 ] * nx + v[ 1 ] * nz - length * this.rate;   // of the trailer's wheels
		if ( track?.decks ) {   // below or above? It stays on the deck of its tractor, however far it swings out

			const { deck, index } = car.where;
			this.index = deck === undefined ? track.level( this.x, this.z, this.y, this.index ) : track.samples[ this.index ]?.sec === deck + 1 ? this.index : index;

		}

		const floor = () => { if (car.loop) return car.loop.ground(this.x, this.z); const g = track.ground( this.x, this.z, this.index ); return track.knobs?.list.length ? track.knobs.carry( g, this.x, this.z, this.yaw ) : g; };
		const air = track && this.y - floor().y > 0.15;
		const grip = air ? 0 : TRAILER.grip * ( car.wet || car.snowy ? TRAILER.slick : 1 );
		this.rate = clamp( this.rate + ( pull + clamp( this.slide * TRAILER.hold, grip ) ) / length * dt, 8 );
		this.yaw += this.rate * dt;

		const turn = ( fold ) => {

			const bend = wrap( this.yaw - car.yaw );
			if ( Math.abs( bend ) <= fold ) return;
			this.yaw = car.yaw + clamp( bend, fold );
			const cab = car.yawRate || 0;
			if ( ( this.rate - cab ) * bend > 0 ) this.rate = cab;

		};
		const drag = () => { this.x = p[ 0 ] - Math.sin( this.yaw ) * length; this.z = p[ 1 ] - Math.cos( this.yaw ) * length; };
		turn( fold ); drag();
		if ( ! track ) { this.y = car.y - 0.5 - ( car.slope || 0 ) * ( length + this.spec.hitch ); return; }

		// The rail holds the tail back
		let g = floor();
		const over = Math.abs( g.side ) - g.half + TRAILER.room, side = Math.sign( g.side );
		if ( !car.loop && over > 0 && over < 3 && Math.abs( car.where.side ) < car.where.half && track.hasWall( g, side ) ) {

			const yaw = g.roadYaw ?? g.yaw, x = this.x + Math.cos( yaw ) * over * side, z = this.z - Math.sin( yaw ) * over * side, was = this.yaw;
			this.yaw += wrap( Math.atan2( p[ 0 ] - x, p[ 1 ] - z ) - this.yaw );
			if ( ( this.yaw - was ) * this.rate < 0 ) this.rate *= 0.3;
			turn( fold + 0.2 ); drag();   // the rail is harder than the cab
			g = floor();

		}

		// On the ground or in flight
		this.index = g.index; this.where = g;
		this.vy -= 9.81 * car.tuning.gravity * dt;
		this.y += this.vy * dt;
		if ( this.y <= g.y ) { this.y = g.y; this.vy = Math.min( 12, Math.max( - 20, ( g.y - this.prev.y ) / dt ) ); }
		// Across a slope it leans with the road
		const tilt = this.y - g.y < 0.15 && g.slope ? g.slope * Math.sin( g.yaw - this.yaw ) : 0;
		const tip = this.y - g.y < 0.15 && g.tip || 0;
		this.tilt += tip - ( this.tip || 0 ); this.tip = tip;   // at once over the bumps of knobs.js
		this.tilt += ( tilt + tip - this.tilt ) * Math.min( 1, 20 * dt );

	}

	// Discs for bumping, along the trailer: position, velocity and heading
	discs() { return this.at ? [ ...this.spec.discs.map( ( d ) => [ this.at[ 0 ] - Math.sin( this.yaw ) * d, this.at[ 1 ] - Math.cos( this.yaw ) * d, ( this.v?.[ 0 ] || 0 ) - Math.cos( this.yaw ) * this.rate * d, ( this.v?.[ 1 ] || 0 ) + Math.sin( this.yaw ) * this.rate * d, this.yaw ] ), ...this.next?.discs() || [] ] : []; }

	// In a loop (loops.js) every link reaches from what it hangs on to where its axles stand on the bent road. u, side: the tractor there.
	// Falling out of one, everything stays in line
	bend({ root, trailer }, car, roll, t, { u, side }) {

		const { loop } = car, at = root.position.clone(), turn = root.quaternion.clone();
		let yaw = car.prev.yaw + wrap(car.yaw - car.prev.yaw) * t - (loop?.p.yaw || 0);
		for (let link = this, part = trailer; link; link = link.next, part = part.next) {

			const { group, box, h } = part, { z } = group.position, { prev } = link;
			box.rotation.z = roll;
			if (!loop) { group.quaternion.identity(); continue; }
			at.add(up.copy(group.position).applyQuaternion(turn));
			u += Math.cos(yaw) * z; side -= Math.sin(yaw) * z;   // where it hangs
			yaw = prev.yaw + wrap(link.yaw - prev.yaw) * t - loop.p.yaw;
			const { length } = link.spec, f = loop.frame(u - Math.cos(yaw) * length, side + Math.sin(yaw) * length, h);
			fwd.set(at.x - f.x, at.y - f.y, at.z - f.z).normalize();
			right.crossVectors(up.set(...f.up), fwd).normalize(); up.crossVectors(fwd, right);
			quat.setFromRotationMatrix(m4.makeBasis(right, up, fwd));
			group.quaternion.copy(turn).invert().multiply(quat);
			turn.copy(quat);

		}

	}

	// Turn the model between two steps (t = 0..1), after its tractor has been placed
	pose( { root, trailer }, car, roll, t, placed ) {

		if ( ! this.at ) this.place( car );
		if (placed) { this.bend({ root, trailer }, car, roll, t, placed); return; }
		const at = root.position.clone(), turn = root.quaternion.clone();   // of what the link hangs on
		for ( let link = this, part = trailer; link; link = link.next, part = part.next ) {

			const { group, box, h } = part, { prev } = link, yaw = prev.yaw + wrap( link.yaw - prev.yaw ) * t, y = prev.y + ( link.y - prev.y ) * t;
			at.add( up.copy( group.position ).applyQuaternion( turn ) );
			const rise = clamp( ( at.y - h - y ) / link.spec.length, 1 );
			fwd.set( Math.sin( yaw ), rise, Math.cos( yaw ) ).normalize();
			right.set( Math.cos( yaw ), link.tilt, - Math.sin( yaw ) );
			up.crossVectors( fwd, right ).normalize(); right.crossVectors( up, fwd );
			quat.setFromRotationMatrix( m4.makeBasis( right, up, fwd ) );
			group.quaternion.copy( turn ).invert().multiply( quat );
			turn.copy( quat );
			box.rotation.z = roll;

		}

	}

}
