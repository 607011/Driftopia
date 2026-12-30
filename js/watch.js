// The police of the odd jobs (jobs.js): a few patrol cars on their rounds that take no notice of anybody who behaves.
// Whoever does not gets suspicious, a lot if one of them sees it, a little if only passers-by do, and what nobody
// notices never happened. From 1 on one of them is after the car, from 2 on two and so on. Out of sight the suspicion
// wears off, in the headquarters at once. Without graphics.
import { STEP } from './car.js';
import { Hunt } from './hunt.js';
import { tail } from './smoke.js';

export const WATCH = {
	cars: 3,              // patrol cars on their rounds,
	more: 1,              // and so many more with every job
	most: 9,              // as far as suspicion goes, and patrol cars after the car
	off: 0.5,             // below this they give up
	cool: [ 4, 0.04, 0.06 ],   // s out of sight until it wears off, per s while nobody is after the car, and while somebody is
	grow: 0.02,           // per s while they see the car they are after
	call: 5,              // s until the next patrol car joins in
	near: 260,            // m, from further away nobody comes, a new one turns up instead
	fast: 160 / 9,        // m/s, speeding, if a patrol car sees it
	chopper: 5,           // from here on the helicopter comes, too, and stays until the car is in the headquarters
	zeal: 35,             // s of a usual hunt they are worked up by per degree of suspicion
	rest: 1.5,            // s until the same offence counts again
};

// Suspicion if the police see it, and if they do not, what to call it, and whether somebody nearby rings the police
export const CRIMES = {
	red: [ 0.45, 0, 'Red light' ], lamp: [ 0.6, 0.2, 'Lamp down' ], sign: [ 0.35, 0.06, 'Sign down' ], wrong: [ 0.35, 0, 'Wrong way' ],
	speed: [ 0.22, 0, 'Speeding' ], bump: [ 0.7, 0.7, 'Bumped a patrol car' ], ram: [ 1, 1, 'Rammed the police' ], foot: [ 0.4, 0.1, 'Car on a footbridge' ],
	donut: [ 0.25, 0.08, 'Donuts' ], tram: [ 0.4, 0.25, 'Tram held up' ], missile: [ 2, 1.2, 'Blew something up' ],
};

const gap = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );

export class Watch extends Hunt {

	// on: as with Hunt, and 'crime' ({ kind, name, seen, gain, heat }) | 'clear' (they have given up)
	constructor( track, player, on = () => {}, random ) {

		super( track, player, on, random );
		this.on = ( kind, d ) => { on( kind, d ); if ( kind === 'bump' && d > 3 ) this.commit( 'bump' ); else if ( kind === 'ram' ) this.commit( 'ram' ); };

	}

	reset( easy = false ) {

		super.reset( easy );
		// heat: suspicion. strict: how much more of it than at the beginning. wanted: is anybody after the car?
		Object.assign( this, { heat: 0, strict: 1, cars: WATCH.cars, wanted: false, next: 0, crimes: new Map() } );
		for ( const g of this.city.gates || [] ) if ( g.shop.hq ) this.city.bar( true, g );

	}

	get after() { return this.out.filter( ( c ) => c.on ); }
	get zeal() { return this.heat * WATCH.zeal; }
	get level() { return Math.min( WATCH.most, Math.floor( this.heat ) ); }
	// Does anybody of the police see the car right now?
	get watched() { return this.out.some( ( c ) => c.sees ) || !! this.chopper.sees && this.chopper.here && ! this.chopper.down; }

	commit( kind ) {

		if ( this.calm || this.done || this.clock - ( this.crimes.get( kind ) ?? - 99 ) < WATCH.rest ) return;
		const [ seen, unseen, name ] = CRIMES[ kind ], watched = this.watched, gain = ( watched ? seen : unseen ) * this.strict, { car } = this.player;
		if ( ! gain ) return;
		this.crimes.set( kind, this.clock );
		this.heat = Math.min( WATCH.most, this.heat + gain );
		this.quiet = 0;
		// Whoever called says where it was
		if ( this.heat >= 1 ) this.learn( car.x, car.z, car.vx, car.vz, this.clock );
		this.on( 'crime', { kind, name, seen: watched, gain, heat: this.heat } );

	}

	// In a backyard nobody minds the first few donuts
	donut( yard ) { const n = ( this.noise.get( yard ) || 0 ) + 1; this.noise.set( yard, n ); if ( n > 3 ) this.commit( 'donut' ); }

	step() {

		const { player } = this, { car } = player;
		if ( ! this.running ) { if ( car.speed < 1 || this.done ) return; this.running = true; this.on( 'go' ); }
		this.ticks ++; this.clock += STEP;
		if ( this.calm ) { this.stroll(); return; }
		this.smoke.step( STEP, car, tail( player.vehicle ) );
		this.hover();
		if ( this.nabbed ) this.plead();
		if ( ! this.done ) {

			// In the river with the police around: they fish the car out
			if ( car.sunk && this.wanted ) { car.drowned = this.drowned = true; this.bust(); return; }
			this.time += STEP;
			for ( const c of this.out ) if ( ! c.on && ( this.ticks + c.i ) % 6 === 0 ) c.sees = this.spots( c );
			if ( car.speed > WATCH.fast && ! this.wanted && this.out.some( ( c ) => c.sees ) ) this.commit( 'speed' );
			this.simmer();
			this.recruit();
			this.watch();
			this.mend();

		}

		this.stroll( this.cars );
		this.press();

	}

	simmer() {

		const [ wait, idle, hot ] = WATCH.cool;
		this.quiet = this.watched ? 0 : ( this.quiet || 0 ) + STEP;
		if ( this.wanted && ! this.quiet ) this.heat = Math.min( WATCH.most, this.heat + WATCH.grow * this.strict * STEP );
		if ( this.quiet > wait ) this.heat = Math.max( 0, this.heat - ( this.wanted ? hot : idle ) * STEP );
		if ( ! this.wanted && this.heat >= 1 ) { this.wanted = true; this.next = 0; }
		if ( this.wanted && this.heat < WATCH.off ) this.forget();

	}

	// They are called off and go on with their rounds. home: safe in the headquarters, nothing left of it
	forget( home = false ) {

		const { net } = this, was = this.wanted;
		if ( home ) { this.heat = 0; this.chopper.reset(); }
		Object.assign( this, { wanted: false, held: 0, known: null, spot: null, shaken: false, unseen: 99 } ); this.saw.clear();
		for ( const c of this.after ) {

			const n = net.around( c.car.x, c.car.z, 250 ).find( ( q ) => net.legal.has( q ) );
			c.on = c.sees = false; c.goal = c.clue = null; c.wait = 0; c.car.siren = false; c.quarter = n ? net.legal.get( n ) : 0; c.pilot.reset();

		}

		if ( was ) this.on( 'clear' );

	}

	// One more after the car, as long as it is suspicious enough: whoever sees it, otherwise whoever is close, otherwise a new one
	recruit() {

		const { car } = this.player;
		if ( ! this.wanted || this.after.length >= Math.max( 1, this.level ) || ( this.next -= STEP ) > 0 ) return;
		if ( ! this.known ) this.learn( car.x, car.z, car.vx, car.vz, this.clock );
		const free = this.out.filter( ( c ) => ! c.on && ! ( c.daze > 0 ) && gap( c.car, this.known ) < WATCH.near ).sort( ( a, b ) => b.sees - a.sees || gap( a.car, this.known ) - gap( b.car, this.known ) );
		let cop = free[ 0 ];
		if ( ! cop ) {

			cop = this.cops.find( ( c ) => ! c.here ) || this.enlist();
			if ( ! this.turnUp( cop, 70, 150 + this.wider ) ) { this.wider += 5; this.next = 0.05; return; }
			this.wider = 0;

		}

		cop.on = true; cop.quarter = undefined; cop.goal = cop.clue = null; cop.pilot.reset(); cop.nr = this.sent ++;
		this.next = WATCH.call;
		this.on( 'come', this.after.length );

	}

	// So many on their rounds after so many jobs
	beatCars( n ) { return Math.min( WATCH.most, WATCH.cars + WATCH.more * n ); }

	// Too many on their rounds after a hunt: whoever is out of sight goes home
	stroll( cars ) {

		const { net, player: { car } } = this;
		if ( cars && this.ticks % 60 === 0 ) { const idle = this.out.filter( ( c ) => ! c.on ); if ( idle.length > cars ) { const c = idle.find( ( q ) => gap( q.car, car ) > 80 && ! net.clear( q.car.x, q.car.z, car.x, car.z, 0 ) ); if ( c ) this.rest( c ); } }
		super.stroll( cars );

	}

	// Not by the clock, only for the big fish
	hover() {

		const { chopper, player: { car } } = this;
		if ( ! chopper.here ) { if ( this.done || this.level < WATCH.chopper || this.clock < ( chopper.due ?? 0 ) ) return; chopper.come( car ); this.on( 'chopper', chopper.due !== null ); }
		super.hover();

	}

	// The headquarters repairs as well
	mend() { const { car } = this.player; if ( ! this.city.shop( car.x, car.z )?.hq ) super.mend(); else this.mending = 0; }

	stun( cop, kind ) { super.stun( cop, kind ); if ( kind === 'missile' ) this.commit( 'missile' ); }

}
