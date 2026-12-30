// Odd jobs for the boss (tracks with jobs): a shift is one job after the other, each pays more than the one before and
// makes the police more nervous (watch.js). What is earned only counts once the shift is over: in the headquarters one
// can call it a day or take one more. Whoever is busted loses nearly everything. Without graphics.
import { PATH } from './city.js';
import { VEHICLES } from './cars.js';
import { lengthOf } from './satnav.js';

export const JOBS = {
	times: [ 1, 1.5, 2, 3, 4, 5 ],   // pay by the number of the job, one more with each further one
	nerves: 0.12,         // so much more suspicious with every job
	tip: 0.1,             // share of the pot left after an arrest
	base: [ 400, 3 ],     // pay: for a start, and per metre, by the way the sat nav leads: along the one-way streets
	pace: 15,             // m/s that are fast enough for full pay, times the par of the vehicle
	melt: [ 2.5, 0.4 ],   // so many times as long, and only this share of it is left
	hot: 1.8,             // pay and suspicion for hot goods
	reach: 7, still: 1.6, load: 0.8,   // m from the address, m/s at most and s until the goods are in or out
	slices: 8, spill: [ 0.6, 4, 0.9 ],   // cake: slices, rad of sliding and m/s of a bump that cost one, s until the next
	gate: [ 24, 2.5 ],    // m from which the gate of the headquarters opens, s nobody may have seen the car before
	apart: 55,            // m between two addresses
	far: [ 180, 620 ],    // m from the headquarters, as the crow flies
};

// goods: what is in the car. from: shop in the track data or 'any' address. to: 'home' or 'any'. pay: factor, patience: for the time
export const KINDS = {
	pizza: { name: 'Pizza Run', goods: 'the pizza', at: 'Pizzeria Quattro Formidabili', from: 'pizza', to: 'home', pay: 1, patience: 1, brief: 'The boss is hungry, and he hates cold pizza' },
	case: { name: 'The Suitcase', goods: 'the suitcase', from: 'any', to: 'any', pay: 1.15, patience: 1, brief: 'Pick it up, drop it off, do not look inside' },
	cake: { name: 'Wedding Cake', goods: 'the cake', at: 'Cake My Day Bakery', from: 'cake', to: 'any', pay: 1.7, patience: 1.35, brief: 'Every slide and every bump costs a slice' },
};

const gap = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );

export class Jobs {

	// on( kind, data ): 'offer' (in the headquarters, choose now) | 'take' (job) | 'loaded' | 'delivered' | 'slice' (slices left) | 'ruined' (why)
	// | 'paid' ({ pay, pot }) | 'refuge' (in the headquarters, the job goes on) | 'gate' (shut or not) | 'shutout' (the police are watching) | 'over' ({ pot, n, busted })
	constructor( track, hunt, on = () => {}, random = Math.random ) {

		Object.assign( this, { track, city: track.city, hunt, on, random } );
		this.hq = this.city.shops.find( ( s ) => s.hq );
		this.gates = this.city.gates.filter( ( g ) => g.shop === this.hq );
		this.addresses = addresses( this.city, hunt.net );
		this.reset();

	}

	reset() { Object.assign( this, { state: 'home', job: null, done: 0, pot: 0, carrying: false, slices: 0, sore: 0, still: 0, left: 0, out: null, told: false, paid: 0, failed: false, last: '' } ); this.offers = this.offer(); }

	get over() { return this.state === 'over'; }
	get n() { return this.done + 1; }
	get times() { const T = JOBS.times; return T[ this.done ] ?? T.at( - 1 ) + this.done - T.length + 1; }

	place( [ x, z ] ) { return this.addresses.reduce( ( a, b ) => gap( b, { x, z } ) < gap( a, { x, z } ) ? b : a ); }

	// A tame one and a hot one, never of the same kind, nor of the one before. Nobody starts with a cake
	offer() {

		const any = ( L ) => L[ this.random() * L.length | 0 ], kinds = Object.keys( KINDS ).filter( ( k ) => k !== this.last ), tame = any( this.last ? kinds : [ 'pizza', 'case' ] );
		return [ this.make( tame, false ), this.make( any( kinds.filter( ( k ) => k !== tame ) ), true ) ];

	}

	make( kind, hot ) {

		const K = KINDS[ kind ], { hq, track: { def } } = this, [ near, far ] = JOBS.far, L = this.addresses.filter( ( a ) => gap( a, hq ) > near && gap( a, hq ) < far ), any = ( not ) => { const M = not ? L.filter( ( a ) => gap( a, not ) > near ) : L; return M[ this.random() * M.length | 0 ]; };
		const from = K.from === 'any' ? any() : { ...this.place( def.jobs[ K.from ] ), at: K.at }, to = K.to === 'home' ? { x: hq.x, z: hq.z, name: 'Headquarters', home: true } : any( from );
		const way = ( a, b ) => { const P = this.hunt.net.route( a, b, true ); return P ? lengthOf( P ) : gap( a, b ) * 1.4; }, len = way( hq, from ) + way( from, to ), [ base, per ] = JOBS.base;
		return { kind, ...K, hot, from, to, len, full: Math.round( ( base + per * len ) * K.pay * ( hot ? JOBS.hot : 1 ) * this.times / 50 ) * 50, time: 0, par: len / JOBS.pace * K.patience * ( VEHICLES[ this.hunt.player.vehicle ]?.par || 1 ) };

	}

	// What the job is worth right now
	get pay() {

		const J = this.job;
		if ( ! J ) return 0;
		const [ long, least ] = JOBS.melt, late = Math.max( 0, Math.min( 1, ( J.time / J.par - 1 ) / ( long - 1 ) ) );
		return Math.round( J.full * ( 1 - late * ( 1 - least ) ) * ( J.kind === 'cake' ? this.slices / JOBS.slices : 1 ) / 10 ) * 10;

	}

	// Where to go: { x, z, name, at }, the headquarters once there is nothing left to do outside
	get target() { const J = this.job; return ! J || this.over ? null : this.state === 'fetch' ? J.from : this.state === 'bring' ? J.to : { x: this.hq.x, z: this.hq.z, name: 'Headquarters', home: true }; }

	// i: 0 or 1 of the offers. The way out is ahead of the car
	take( i ) {

		if ( this.state !== 'home' || ! this.offers[ i ] ) return false;
		Object.assign( this, { job: this.offers[ i ], state: 'fetch', carrying: false, slices: JOBS.slices, told: false } );
		Object.assign( this.hunt, { strict: ( 1 + JOBS.nerves * this.done ) * ( this.job.hot ? JOBS.hot ** 0.5 : 1 ), warned: null } );
		this.hunt.cars = this.hunt.beatCars( this.done );
		this.leave();
		this.on( 'take', this.job );
		return true;

	}

	quit() { if ( this.state !== 'home' ) return false; this.state = 'over'; this.on( 'over', { pot: this.pot, n: this.done, busted: false } ); return true; }

	// Arrested: only a tip is left
	bust() { if ( this.over ) return; this.state = 'over'; this.pot = Math.round( this.pot * JOBS.tip / 10 ) * 10; this.on( 'over', { pot: this.pot, n: this.done, busted: true } ); }

	leave() {

		const { car } = this.hunt.player, { yaw } = this.hq, ahead = Math.cos( car.yaw - yaw ) > 0 ? 1 : - 1;
		this.out = this.gates.find( ( g ) => g.e === ahead );
		this.bar( this.out, false );

	}

	bar( g, shut ) { if ( g.shut === shut ) return; this.city.bar( shut, g ); if ( shut ) this.hunt.aside( g ); this.on( 'gate', shut ); }

	inside( car ) { return this.city.shop( car.x, car.z ) === this.hq; }

	// The gates: open for whoever leaves, and for whoever comes home without the police behind him
	doors( car, dt ) {

		const { city, hunt } = this, inside = this.inside( car );
		if ( this.out ) { if ( ! inside && city.before( this.out, car.x, car.z ) > 5 ) { this.bar( this.out, true ); this.out = null; } return; }
		if ( inside ) {

			const open = this.gates.find( ( g ) => ! g.shut );
			if ( open && city.before( open, car.x, car.z ) > - 2.6 ) return;
			if ( open ) { this.bar( open, true ); this.arrive(); }
			else if ( this.left > 0 && ( this.left -= dt ) <= 0 ) this.leave();
			return;

		}

		const [ far, unseen ] = JOBS.gate, watched = hunt.wanted && ( hunt.unseen < unseen || hunt.chopper.here && ! hunt.chopper.down && hunt.chopper.sees );
		for ( const g of this.gates ) {

			const d = city.before( g, car.x, car.z ), near = d > 0 && gap( car, g ) < far;
			if ( near && watched ) { if ( ! this.told ) { this.told = true; this.on( 'shutout' ); } }
			if ( near && ! watched ) { this.told = false; this.bar( g, false ); }
			else if ( gap( car, g ) > 5 ) this.bar( g, true );

		}

	}

	// Safe behind the gate
	arrive() {

		const { hunt } = this, J = this.job, there = this.state === 'back' || this.state === 'bring' && J.to.home;
		hunt.forget( true ); hunt.warned = null;
		if ( ! there ) { this.left = 3; this.on( 'refuge' ); return; }
		// paid, failed: how the last one went
		Object.assign( this, { last: J.kind, paid: J.ruined ? 0 : this.pay, failed: !! J.ruined } );
		if ( ! J.ruined ) { const { pay } = this; this.pot += pay; this.done ++; this.on( 'paid', { pay, pot: this.pot, job: J } ); }
		Object.assign( this, { state: 'home', job: null, carrying: false } );
		this.offers = this.offer();
		this.on( 'offer', this.offers );

	}

	ruin( why ) { this.job.ruined = why; this.state = 'back'; this.carrying = false; this.on( 'ruined', why ); }

	// Once per physics step, after the police
	step( dt ) {

		const { hunt, job: J } = this, { car } = hunt.player;
		if ( this.over || this.state === 'home' || hunt.done ) return;
		if ( this.state !== 'back' ) J.time += dt;
		this.sore = Math.max( 0, this.sore - dt );
		if ( this.carrying ) {

			if ( car.sunk || car.event === 'respawn' ) { this.ruin( 'Soaked' ); return; }
			const [ slide, bump, again ] = JOBS.spill;
			if ( J.kind === 'cake' && ! this.sore && ( car.hit > bump || car.grounded && car.speed > 8 && Math.abs( car.slip ) > slide ) ) {

				this.sore = again; this.slices --;
				this.on( 'slice', this.slices );
				if ( ! this.slices ) { this.ruin( 'Nothing but crumbs' ); return; }

			}

		}

		this.doors( car, dt );
		const T = this.target;
		if ( ! T || T.home ) { this.still = 0; return; }
		this.still = gap( car, T ) < JOBS.reach && car.speed < JOBS.still && ! car.falling ? this.still + dt : 0;
		if ( this.still < JOBS.load ) return;
		this.still = 0;
		if ( this.state === 'fetch' ) { this.state = 'bring'; this.carrying = true; this.on( 'loaded', J ); }
		else { this.state = 'back'; this.carrying = false; this.on( 'delivered', { job: J, pay: this.pay } ); }

	}

}

// Places in the streets with a name and a house next to them, spread over the city. Not where a street just ends
export function addresses( city, net ) {

	const out = [];
	for ( const n of net.town ) {

		if ( ! net.legal.has( n ) || ! n.out.some( ( o ) => o.road ) || n.out.length > 6 || out.some( ( a ) => gap( a, n ) < JOBS.apart ) || city.railed( n.x, n.z, 2.5 ) || city.spanned( n.x, n.z ) || city.ceiling( n.x, n.z ) < 99 ) continue;
		const [ name ] = city.named( n.x, n.z ), road = city.roads.at( n.x, n.z ).some( ( o ) => o.street.name === name && ! ( o.street.flags & PATH ) );
		let house = false;
		for ( let i = 0; i < 12 && ! house; i ++ ) for ( const r of [ 7, 11, 15 ] ) house ||= !! city.house( n.x + Math.sin( i * Math.PI / 6 ) * r, n.z + Math.cos( i * Math.PI / 6 ) * r );
		if ( name && road && house ) out.push( { x: n.x, z: n.z, name } );

	}

	return out;

}
