// The hunt (cities, single player): how long can one get away from the police? Endless, it only ends with
// the arrest, and more and more patrol cars join in. They only know what they see, tell each other by radio,
// read tyre marks and search the streets otherwise. Without graphics; main.js shows them.
import { Car, STEP } from './car.js';
import { setupValues, Suspension } from './setup.js';
import { VEHICLES } from './cars.js';
import { REAL } from './specs.js';
import { bump } from './race.js';
import { CITY } from './city.js';
import { Pilot, StreetNet } from './streets.js';
import { Chopper, CHOPPER } from './chopper.js';
import { Smoke, SMOKE, tail } from './smoke.js';
import { DECOY, Decoys } from './decoy.js';

export const HUNT = {
	start: 10,            // s of head start until the first patrol car joins in
	every: 30,            // s until one more does, again and again, there is no limit
	ready: 8,             // patrol cars made in advance, all further ones when they are needed
	from: [ 70, 150 ],    // m away at which a patrol car turns up, out of sight
	pace: 0.94,           // its top speed as a share of that of the hunted car
	rise: [ 0.00125, 1.2 ], // and how much is added to it per second, up to this share
	chase: [ 30, 0.4, 170 ], // from this distance on it gets faster, by up to this share, reached at this distance
	stroll: 0.95,         // share of that while searching
	nerve: 1.15,          // most it dares in bends, 1 is safe
	sight: 160,           // m they can see ahead
	cone: 1.2,            // rad to either side
	sense: 14,            // m in which they notice a car behind them as well, if there is no wall in between
	memory: 0.8,          // s they still know where the car went after losing sight of it
	shake: [ 4, 250 ],    // s out of sight until they are shaken off, and points for it: times the patrol cars on the road, times the square of those that had seen the car
	sweep: [ 2, 500 ],    // so many blown up at least before the last one on the road is gone, and points for it: times their number to the power of three, twice as much as shaking all of them off
	settle: [ 35, 3 ],    // whoever does not get further than so many m in so many s while they watch is going round in circles: nothing to cut off, they all come straight
	cheek: 100,           // m, every patrol car that watches a donut from within doubles its points
	patience: 10,         // donuts in one backyard until the neighbours call the police, and again with every further one
	loiter: [ 30, 100 ],  // whoever drives less than so many m in so many s, unseen by the police, gets reported as well
	lurk: 15,             // m, whoever stays within these, unseen by the police on the road, lies low
	marks: 16,            // m from which they notice tyre marks
	trail: 2000,          // physics steps of tyre marks that stay on the road, see Effects in main.js
	spread: [ 35, 7 ],    // m around the last clue that are searched, and m more per second
	drag: 1.5,            // share of its speed the hunted car loses per second while bumpers are hooked
	hook: 0.4,            // s they stay hooked after a touch
	mass: 2.4,            // tuned for pushing
	free: [ 0.15, 40, 7 ], // while the hunted car burns nitro nothing holds it: mass of a patrol car as a share of that of the hunted one, m/s² it is pushed aside with, up to so many m/s
	ram: [ 3, 150, 60, 2 ],  // ramming a patrol car from behind or from the side: from so many m/s on, points, points per m/s, s until the same car pays again
	crash: 20,            // m/s, whoever is rammed harder than this by the police is out, but the first time is forgiven
	threat: [ 1.6, 0.85, 2.6 ],   // such a crash is announced so many s ahead, from this share of its force on, if they would pass closer than so many m
	repair: 5,            // s in one go in the workshop until that is forgotten
	gate: 2.6,            // m the car has to be past the gate of the workshop before it shuts
	mercy: 2,             // s after that in which nothing counts, it is still the same crash
	daze: { oil: 3 },     // s a patrol car stays where it is after that: it sees nothing and arrests nobody
	reach: 6.5,           // m, close enough for an arrest
	slow: 5,              // m/s, slow enough for an arrest
	force: [ 0.6, 4 ],  // realistic physics: times the torque of a patrol car, so that it has about as many hp per kg as the hunted car, within these limits
	hold: 3,              // s both have to last
	grace: 2,             // s after an arrest in which an Iskandy still gets the car out of it (the user's idea), the last chance
	ease: 0.3,            // how quickly the danger fades afterwards, as a share of that
	brisk: 50 / 9,        // m/s, time only counts from this speed on. The police do not wait
	patrol: { cars: 4, pace: 60 / 9, beat: 900, room: 9, wait: 4 },   // peaceful (calm): so many patrol cars, m/s, m around the start they drive about in, m they keep from the player ahead of them, s until they look for another way
	lost: 5,              // s without headway until a patrol car is brought back onto its way
};

export const COP = 'streife';
const CALM = { lose() {}, award() {} };   // patrol cars have no points to lose when oil or a missile gets them, see arms.js
const nets = new WeakMap();   // the net only depends on the city
const gap = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );

export class Hunt {

	// player: { car, springs, vehicle }
	// on( kind, data ): 'go' | 'come' (how many) | 'shaken' ({ points, out, saw }) | 'sweep' ({ points, n }: nobody left on the road, n blown up) | 'spotted' | 'marks' | 'fooled' ({ points, n }: number n has followed a false trail to its end) | 'neighbours' (the first call from a backyard) | 'loiter' (reported for hanging around) | 'warned' (rammed too hard for the first time) | 'mending' (s to go, every second) | 'mended' | 'gate' (shut or not) | 'nabbed' (arrested, but there is hope) | 'freed' | 'busted' (time) | 'ram' ({ points, side, hit }) | 'sunk' (how many are left) | 'bump' | 'chopper' (here it comes, is it another one?) | 'crashed' (it was shot down and hits the ground: { x, y, z }) | 'radio' ({ street, news }: the helicopter reports, news unless a patrol car sees the car anyway)
	constructor( track, player, on = () => {}, random = Math.random ) {

		const { city } = track;
		if ( ! nets.has( city ) ) nets.set( city, new StreetNet( city.open() ) );
		Object.assign( this, { track, city, player, on, random, net: nets.get( city ), calm: false, hope: () => '' } );   // calm: the police only patrol, they chase nobody. hope: is there an Iskandy that may undo an arrest, '' | 'ready' | 'flying'? Set from outside
		this.smoke = new Smoke();   // of the candles, in it nobody sees anything
		this.chopper = new Chopper( city, this.smoke );
		this.decoys = new Decoys();
		this.cops = [];
		while ( this.cops.length < HUNT.ready ) this.enlist();
		this.reset();

	}

	// One more patrol car, waiting to be sent out
	enlist() {

		const car = new Car( this.track, { ...setupValues( VEHICLES[ COP ].set, 'original' ), grip: 5, steer: 3, steerResponse: 7, brakeForce: 14, nitroTime: 0 }, VEHICLES[ COP ].hull );
		car.wet = this.player.car.wet;   // the same rain for everybody
		const cop = { i: this.cops.length, vehicle: COP, style: CALM, car, hull: { ...VEHICLES[ COP ].hull, mass: HUNT.mass }, springs: new Suspension(), pilot: new Pilot( this.net, car ), pedals: { x: 0, z: 0 } };
		this.cops.push( cop );
		return this.rest( cop );

	}

	rest( cop ) { Object.assign( cop, { here: false, sunk: 0, goal: null, clue: null, post: null, hook: 0, shove: 0, sore: 0, sees: false, dizzy: undefined, hurt: null, daze: 0 } ); cop.car.siren = false; cop.car.gone = true; return cop; }

	// easy: just for looking around (debug mode). The police can do nothing to the car, the helicopter comes early, nothing counts
	reset( easy = false ) {

		Object.assign( this, { time: 0, clock: 0, ticks: 0, held: 0, still: 0, sent: 0, drowned: false, crashed: false, warned: null, mending: 0, retry: 0, wider: 0, running: false, done: false, nabbed: 0, paused: false, easy, mixed: this.calm ? 'police on patrol only' : easy } );
		// known: the latest clue, { x, z, dx, dz, at }, with the mark if it is one. unseen: s since anybody saw the car
		// lurk: lying low since, { x, z, t }. fogged: s on nitro through the fog of a candle in one go
		// spot: where the car was when it last got anywhere while being watched, { x, z, at }
		Object.assign( this, { spot: null, known: null, unseen: 99, shaken: false, lurk: null, fogged: 0, trail: [], laid: 0, been: [], noise: new Map(), rolled: [ 0 ], saw: new Set(), blown: 0 } );   // saw: who has seen the car since it was last shaken off. blown: blown up since the road was last empty
		for ( const c of this.cops ) this.rest( c );
		this.smoke.reset(); this.chopper.reset(); this.decoys.reset();
		this.city.bar( false );

	}

	get out() { return this.cops.filter( ( c ) => c.here && ! c.sunk ); }
	get seen() { return this.unseen < HUNT.memory; }
	// Nothing holds the car
	get loose() { return !! this.player.car.boost || this.easy; }
	// How many patrol cars are watching from close by
	get crowd() { return this.out.filter( ( c ) => c.sees && gap( c.car, this.player.car ) < HUNT.cheek ).length; }
	// m to the closest patrol car
	get far() { return Math.min( Infinity, ...this.out.map( ( c ) => gap( c.car, this.player.car ) ) ); }
	// Going round in circles in front of them?
	get circling() { return !! this.spot && this.clock - this.spot.at > HUNT.settle[ 1 ]; }
	// Is one of them about to ram the car dangerously, from anywhere but ahead?
	get threat() {

		const { car } = this.player, [ soon, share, wide ] = HUNT.threat;
		return ! this.done && ! this.easy && ! this.calm && ! car.falling && this.out.some( ( { car: c } ) => {

			const dx = c.x - car.x, dz = c.z - car.z, d = Math.hypot( dx, dz ) || 1, vx = car.vx - c.vx, vz = car.vz - c.vz, v = Math.hypot( vx, vz ) || 1;
			if ( c.falling || c.twirl || dx * Math.sin( car.yaw ) + dz * Math.cos( car.yaw ) > d * 0.5 ) return false;
			const closing = ( vx * dx + vz * dz ) / d;
			return closing > HUNT.crash * share && ( d - 2.5 ) / closing < soon && Math.abs( vx * dz - vz * dx ) / v < wide && this.city.sight( car.x, car.z, c.x, c.z, 1 ) === 1;

		} );

	}

	get close() { return this.seen && this.far < 25; }
	// s until the police turn up
	get wait() { return Math.max( 0, HUNT.start - this.clock ); }

	// A place near the latest clue, about so far away, and never where the player would see it pop up
	turnUp( cop, near, far ) {

		const { player: { car }, net, known: k } = this, places = net.around( k.x, k.z, far ).filter( ( n ) => n.part === net.main && gap( n, k ) > near && gap( n, car ) > near * 0.7 );
		// A few tries at a time, the next ones follow shortly. All at once would make the picture stutter
		for ( let i = 0; i < 6 && places.length; i ++ ) {

			const n = places.splice( this.random() * places.length | 0, 1 )[ 0 ];
			if ( net.clear( n.x, n.z, car.x, car.z, 0 ) || this.out.some( ( c ) => gap( c.car, n ) < 10 ) ) continue;
			if ( this.wider < 100 && ( n.x - k.x ) * k.dx + ( n.z - k.z ) * k.dz < 0 ) continue;   // rather from ahead
			const way = net.route( n, k );
			if ( ! way || way.len > far * 1.3 ) continue;
			this.place( cop, n, way );
			return true;

		}

		return false;

	}

	place( cop, n, way ) {

		const next = way.find( ( [ x, z ] ) => Math.hypot( x - n.x, z - n.z ) > 1 ) || way.at( - 1 );
		cop.car.put( { x: n.x, y: 0, z: n.z, yaw: Math.atan2( next[ 0 ] - n.x, next[ 1 ] - n.z ), s: 0 } );
		cop.springs.reset(); cop.pilot.reset(); cop.here = cop.snap = true; cop.sunk = 0; cop.car.gone = false; cop.goal = null; cop.hook = cop.shove = 0;

	}

	// Something new about the hunted car, for everybody
	// lead: how far on it may be by the time they are there, 0 for tyre marks, which are followed one by one
	learn( x, z, dx, dz, at, lead = Math.min( 45, Math.hypot( dx, dz ) * 2.5 ) ) { const l = Math.hypot( dx, dz ) || 1; this.known = { x, z, dx: dx / l, dz: dz / l, at, lead }; this.been.length = 0; }

	// A donut in a backyard. The neighbours count along, also over several series, and give the exact address
	donut( yard ) {

		if ( this.calm ) return;
		if ( this.done ) return;
		const { car } = this.player, n = ( this.noise.get( yard ) || 0 ) + 1;
		this.noise.set( yard, n );
		if ( n < HUNT.patience ) return;
		if ( ! this.seen ) this.learn( car.x, car.z, 0, 0, this.clock, 0 );
		if ( n === HUNT.patience ) this.on( 'neighbours' );

	}

	// The drive-thru workshop: after a while in there the hard ram is forgotten, and the next one is the first again.
	// Whoever leaves early has to start all over. Its gate is shut meanwhile
	mend() {

		const { car } = this.player, shop = this.city.shop( car.x, car.z );
		if ( this.warned === null || car.falling || ! shop ) { this.mending = 0; this.gate( false ); return; }
		this.gate( true, shop );
		const left = Math.ceil( HUNT.repair - this.mending - 1e-6 );
		this.mending += STEP;
		if ( this.mending >= HUNT.repair - 1e-6 ) { this.warned = null; this.mending = 0; this.gate( false ); this.on( 'mended' ); }
		else if ( Math.ceil( HUNT.repair - this.mending - 1e-6 ) < left || this.mending === STEP ) this.on( 'mending', Math.ceil( HUNT.repair - this.mending - 1e-6 ) );

	}

	// Down comes the gate as soon as the car is clear of it. A patrol car right below is pushed to the side it is on
	gate( shut, shop = null ) {

		const { city, player: { car } } = this;
		for ( const g of city.gates ) {

			if ( shut ? g.shop !== shop || g.shut || city.before( g, car.x, car.z ) > - HUNT.gate : ! g.shut ) continue;
			city.bar( shut, g.shop );
			this.on( 'gate', shut );
			if ( shut ) for ( const { car: c } of this.out ) {

				const d = city.before( g, c.x, c.z ), room = g.w / 2 + 0.6, side = d < 0 ? - 1 : 1, way = ( side * room - d ) * g.e;
				if ( Math.abs( d ) < room && Math.hypot( c.x - g.x, c.z - g.z ) < CITY.hall.half + 1 ) c.nudge( Math.sin( g.shop.yaw ) * way, Math.cos( g.shop.yaw ) * way, 0, 0 );

			}

		}

	}

	// Is a shut gate between a patrol car and the hunted one? Then they cannot touch, however close they are
	barred( c ) { const { city, player: { car } } = this; return city.gates.some( ( g ) => g.shut && Math.hypot( c.x - g.x, c.z - g.z ) < 12 && city.before( g, c.x, c.z ) > 0 !== city.before( g, car.x, car.z ) > 0 ); }

	// The helicopter: from some time on it is always there, and calls whenever the car turns into another street
	hover() {

		const { chopper, player: { car } } = this;
		if ( ! chopper.here ) { if ( this.done || this.clock < ( chopper.due ?? ( this.easy ? CHOPPER.easy : CHOPPER.from ) ) ) return; chopper.come( car ); this.on( 'chopper', chopper.due !== null ); }
		if ( chopper.down ) { if ( chopper.fall() ) { chopper.due = this.clock + CHOPPER.again[ + this.easy ]; this.on( 'crashed', chopper ); } return; }
		const street = chopper.step( car );
		if ( ! street || this.done ) return;
		const news = ! this.seen;
		if ( news ) this.learn( car.x, car.z, car.vx, car.vz, this.clock );
		this.on( 'radio', { street, news } );

	}

	// Hanging around in one place is suspicious, too. rolled: m driven in each of the last seconds, the current one at the end
	idle() {

		const { car } = this.player, { rolled } = this, [ s, least ] = HUNT.loiter;
		if ( this.seen ) { this.rolled = [ 0 ]; return; }   // the police know anyway
		rolled[ rolled.length - 1 ] += car.speed * STEP;
		if ( this.ticks % Math.round( 1 / STEP ) ) return;
		if ( rolled.length >= s && rolled.reduce( ( a, b ) => a + b ) < least ) {

			this.rolled = [ 0 ];   // the next call takes as long again
			this.learn( car.x, car.z, 0, 0, this.clock, 0 );
			this.on( 'loiter' );
			return;

		}

		rolled.push( 0 );
		if ( rolled.length > s ) rolled.shift();

	}

	// Lying low: in one place, rolling or not, while the police look for it elsewhere. Without any of them on the road the time stands still
	hide() {

		const { car } = this.player;
		if ( this.seen || car.falling ) this.lurk = null;
		else if ( ! this.lurk || gap( this.lurk, car ) > HUNT.lurk ) this.lurk = { x: car.x, z: car.z, t: 0 };
		else if ( this.out.length ) this.lurk.t += STEP;

	}

	// Does this patrol car see the hunted one? Not through walls or fog, and not far to the back
	spots( { car: c, daze } ) {

		const { car } = this.player, d = gap( c, car );
		if ( d > HUNT.sight || c.falling || daze > 0 ) return false;
		const aside = Math.atan2( car.x - c.x, car.z - c.z ) - c.yaw;
		return ( d < HUNT.sense || Math.abs( Math.atan2( Math.sin( aside ), Math.cos( aside ) ) ) < HUNT.cone ) && this.city.sight( c.x, c.z, car.x, car.z, 1 ) === 1 && ! this.smoke.hides( c, car );

	}

	// The freshest tyre marks in view that tell more than what is known already
	sniff( { car: c } ) {

		for ( let i = this.trail.length - 1; i >= 0; i -- ) {

			const m = this.trail[ i ];
			if ( m.at <= this.known.at + 0.05 ) return null;
			if ( gap( m, c ) < HUNT.marks && this.city.sight( c.x, c.z, m.x, m.z, 1 ) === 1 && ! this.smoke.hides( c, m ) ) return m;

		}

		return null;

	}

	// What everybody knows. Looking around takes time, so they take turns
	watch() {

		const { car } = this.player;
		if ( car.marks && ! car.falling ) {

			this.laid ++;
			const last = this.trail.at( - 1 );
			if ( ! last || gap( last, car ) > 2 ) this.trail.push( { x: car.x, z: car.z, dx: car.vx, dz: car.vz, at: this.clock, laid: this.laid } );

		}

		while ( this.trail.length && this.trail[ 0 ].laid < this.laid - HUNT.trail ) this.trail.shift();
		this.decoys.judge(this.trail, car);
		const { out } = this;
		if ( ! out.length ) return;
		for ( const c of out ) if ( ( this.ticks + c.i ) % 6 === 0 ) if ( c.sees = this.spots( c ) ) this.saw.add( c.nr );
		this.unseen = out.some( ( c ) => c.sees ) ? 0 : this.unseen + STEP;
		if ( this.seen ) {

			this.learn( car.x, car.z, car.vx, car.vz, this.clock );
			if ( ! this.spot || gap( this.spot, car ) > HUNT.settle[ 0 ] ) this.spot = { x: car.x, z: car.z, at: this.clock };
			if ( this.shaken ) { this.shaken = false; this.on( 'spotted' ); }
			return;

		}

		this.spot = null;
		if ( ! this.shaken && this.unseen > HUNT.shake[ 0 ] && this.saw.size ) {

			const saw = this.saw.size;
			this.shaken = true; this.saw.clear();
			this.on( 'shaken', { points: HUNT.shake[ 1 ] * out.length * saw ** 2, out: out.length, saw, fog: this.smoke.puffs.length > 0 } );

		}

		for ( const c of out ) if ( ( this.ticks + c.i * 3 ) % 12 === 0 ) {

			const m = this.sniff( c );
			if ( m ) { if ( this.shaken && this.clock - ( this.told ?? - 99 ) > 12 ) { this.told = this.clock; this.on( 'marks' ); } this.learn( m.x, m.z, m.dx, m.dz, m.at, 0 ); this.known.mark = m; }

		}

	}

	// The junction closest to a place d metres on from the latest clue
	beyond( d ) { const { x, z, dx, dz } = this.known; return this.net.around( x + dx * d, z + dz * d, 40 ).find( ( n ) => n.part === this.net.main ) || this.known; }

	// Where does this patrol car drive to? rank: 0 is the closest one
	aim( cop, rank ) {

		const { car } = this.player, { car: c, pilot } = cop, { known } = this;
		if ( this.seen ) {

			// The closest one sticks to the car, the others cut off its way, if it is on its way anywhere
			cop.clue = cop.post = null;
			if ( rank === 0 || gap( c, car ) < 30 || car.speed < 6 || this.circling ) return cop.goal = car;
			if ( cop.goal === car || ! cop.goal || ( this.ticks + cop.i * 5 ) % 30 === 0 ) cop.goal = this.beyond( 25 + 25 * rank );
			return gap( cop.goal, c ) < 12 ? cop.goal = car : cop.goal;

		}

		if ( cop.clue !== known || ! cop.goal ) {

			cop.clue = known;
			cop.post = this.post(cop);
			pilot.wait = 0;
			if (cop.post && gap(cop.post, c) > 9) return cop.goal = cop.post;
			// Straight to the clue, or to where it points if already there
			cop.goal = rank === 0 && gap( known, c ) > 9 ? known.lead > 5 ? this.beyond( known.lead ) : known : this.beyond( 20 + 25 * rank );

		} else if ( gap( cop.goal, c ) < 9 || pilot.lost > 2.5 ) { this.been.push( cop.goal ); cop.goal = this.search( cop ); pilot.wait = pilot.lost = 0; }

		return cop.goal;

	}

	// Tyre marks are followed in a column, the closest ones first. Null for whoever is not in it
	post(cop) {

		const { mark } = this.known, d = mark && gap(cop.car, mark), [most, far] = DECOY.convoy;
		if (!mark || d > far) return null;
		const n = this.out.filter((c) => c !== cop && !(c.daze > 0) && gap(c.car, mark) < d).length;
		return n < most ? this.decoys.place(this.trail, mark, n) : null;

	}

	// Has it just followed a false trail to its end?
	fall(cop) {

		const { known } = this;
		if (this.seen || !cop.post || cop.clue !== known || cop.daze > 0 || gap(cop.post, cop.car) > DECOY.there) return;
		const paid = this.decoys.fool(known.mark, cop.nr, this.player.car);
		if (paid) this.on('fooled', paid);

	}

	// Somewhere around the latest clue where nobody has looked, the further away the older it is
	search( cop ) {

		const { net, known: k, been } = this, age = this.clock - k.at, r = HUNT.spread[ 0 ] + HUNT.spread[ 1 ] * age;
		let best = null, most = - Infinity;
		for ( let i = 0; i < 16 + net.yards.length; i ++ ) {

			const n = i < net.yards.length ? net.yards[ i ] : net.town[ this.random() * net.town.length | 0 ], d = gap( n, k );   // they know the backyards
			const wide = i < net.yards.length ? 15 : 50;   // driving past is not looking inside
			const old = been.slice( - 30 ).reduce( ( a, b ) => a + Math.max( 0, 1 - gap( b, n ) / wide ), 0 ), others = this.out.reduce( ( a, c ) => a + ( c !== cop && c.goal ? Math.max( 0, 1 - gap( c.goal, n ) / 90 ) : 0 ), 0 );
			const score = - Math.max( 0, d - r ) / 25 - old - others - gap( n, cop.car ) / 250 + ( ( n.x - k.x ) * k.dx + ( n.z - k.z ) * k.dz ) / ( d + 1 ) * Math.max( 0, 1 - age / 30 );
			if ( score > most ) { most = score; best = n; }

		}

		return best;

	}

	// Once per physics step, after the player's car has moved. time is what counts for the record, clock what the police go by
	step() {

		const { player } = this, { car } = player;
		if ( ! this.running ) { if ( car.speed < 1 || this.done ) return; this.running = true; this.on( 'go' ); }
		this.ticks ++; this.clock += STEP;
		if ( this.calm ) { this.stroll(); return; }
		this.smoke.step( STEP, car, tail( player.vehicle ) );
		this.hover();
		if ( this.nabbed ) this.plead();
		if ( ! this.done ) {

			if ( car.sunk ) { car.drowned = this.drowned = true; this.bust(); return; }   // out of the game
			this.paused = !! car.falling || car.speed < HUNT.brisk;
			this.fogged = car.boost && ! this.paused && this.smoke.at( car.x, car.z ) >= SMOKE.haze ? this.fogged + STEP : 0;
			this.still = this.paused ? this.still + STEP : 0;
			if ( ! this.paused ) this.time += STEP;
			this.reinforce();
			this.watch();
			this.hide();
			this.mend();
			this.idle();

		}

		for ( const c of this.cops ) if ( c.sunk ) this.sink( c );
		const order = this.out.map( ( c ) => [ gap( c.car, car ), c ] ).sort( ( a, b ) => ( a[ 1 ].daze > 0 ) - ( b[ 1 ].daze > 0 ) || a[ 0 ] - b[ 0 ] );   // the closest one that can drive follows
		let got = false, hooked = false;
		order.forEach( ( [ far, cop ], rank ) => {

			got = this.drive( cop, rank, far ) || got;
			hooked ||= cop.hook > 0;
			if (!this.done) this.fall(cop);

		} );
		for ( let a = 0; a < order.length; a ++ ) for ( let b = a + 1; b < order.length; b ++ ) if ( gap( order[ a ][ 1 ].car, order[ b ][ 1 ].car ) < 6 ) bump( order[ a ][ 1 ], order[ b ][ 1 ] );
		if ( this.done || ! order.length ) return;
		// Otherwise a shove from behind would only help it along
		if ( hooked && ! car.falling && ! this.loose ) car.nudge( 0, 0, - car.vx * HUNT.drag * STEP, - car.vz * HUNT.drag * STEP );
		this.held = Math.max( 0, Math.min( 1, this.held + STEP / HUNT.hold * ( got && ! this.easy ? 1 : - HUNT.ease ) ) );
		if ( this.held >= 1 ) this.bust();

	}

	// Peaceful: a few patrol cars drive about, each from one place to the next, and take no notice of the player
	stroll() {

		const { net, city, player: { car } } = this, { cars, beat } = HUNT.patrol;
		this.beat ??= net.around( city.start.x, city.start.z, beat ).filter( ( n ) => net.legal.has( n ) );   // where they get by the rules, and away again
		const any = ( L ) => L[ this.random() * L.length | 0 ], some = ( quarter ) => any( this.beat.filter( ( n ) => net.legal.get( n ) === quarter ) );
		if ( this.sent < cars && ( this.retry -= STEP ) <= 0 ) {

			const cop = this.cops.find( ( c ) => ! c.here ), n = any( this.beat ), quarter = net.legal.get( n ), goal = some( quarter ), way = net.route( n, goal, true );
			this.retry = 0.1;
			// Not where the player would see it pop up, otherwise next time
			if ( way && gap( n, car ) > HUNT.from[ 0 ] && ! this.out.some( ( c ) => gap( c.car, n ) < 40 ) && ! net.clear( n.x, n.z, car.x, car.z, 0 ) ) {

				this.place( cop, n, way );
				cop.goal = goal; cop.quarter = quarter; cop.wait = 0; this.sent ++;

			}

		}

		for ( const c of this.cops ) if ( c.sunk ) { this.sink( c ); if ( ! c.here ) this.sent --; }
		const { out } = this;
		for ( const cop of out ) this.round( cop, some );
		for ( let a = 0; a < out.length; a ++ ) for ( let b = a + 1; b < out.length; b ++ ) if ( gap( out[ a ].car, out[ b ].car ) < 6 ) bump( out[ a ], out[ b ] );

	}

	// One step of a patrol car on its round
	round( cop, some ) {

		const { player } = this, { car } = player, { car: c, pilot } = cop, { pace, room, wait } = HUNT.patrol;
		this.equal( cop );
		c.siren = false; pilot.nerve = 0.9; pilot.legal = true;
		if ( ! cop.goal || gap( cop.goal, c ) < 12 ) cop.goal = some( cop.quarter );
		// Never into the player: wait for a while, then try another way
		const dx = car.x - c.x, dz = car.z - c.z, along = dx * Math.sin( c.yaw ) + dz * Math.cos( c.yaw ), aside = Math.abs( dx * Math.cos( c.yaw ) - dz * Math.sin( c.yaw ) ), blocked = along > 0 && along < room && aside < 2.6;
		cop.wait = blocked ? cop.wait + STEP : cop.wait > wait ? cop.wait - STEP : 0;
		if ( cop.wait > wait * 2 ) { cop.wait = 0; cop.goal = some( cop.quarter ); }
		if ( blocked && cop.wait < wait ) cop.pedals = { x: 0, z: c.speed > 0.5 ? - 1 : 0, nitro: false };
		else {

			const p = pilot.steer( cop.goal );
			cop.pedals = { ...p, z: c.speed > pace + 2 ? - 0.4 : c.speed > pace ? Math.min( p.z, 0 ) : Math.min( p.z, 0.7 ) };

		}

		c.step( cop.pedals );
		cop.springs.step( c, STEP );
		if ( c.sunk ) { cop.sunk = STEP; return; }
		if ( c.event === 'respawn' ) { cop.springs.reset(); pilot.reset(); cop.snap = true; }
		cop.hull.mass = HUNT.mass;
		if ( ! this.barred( c ) ) bump( player, cop, ( p, q, closing ) => this.on( 'bump', closing ) );
		if ( pilot.lost > HUNT.lost ) this.unstick( cop, gap( c, car ) );

	}

	// Contact with a patrol car, before anybody is pushed away. n points from the player to the police
	hit( cop, nx, nz ) {

		const { car } = this.player, { car: c } = cop, mine = car.vx * nx + car.vz * nz, theirs = - c.vx * nx - c.vz * nz, hit = mine + theirs, [ least, base, per, rest ] = HUNT.ram;
		if ( theirs > mine ) {

			if ( this.easy || hit <= HUNT.crash || c.twirl || cop.daze > 0 ) return;   // whoever spins on oil does not ram on purpose
			if ( this.warned === null ) { this.warned = this.clock; this.on( 'warned' ); }   // when it was forgiven
			else if ( this.clock - this.warned > HUNT.mercy ) { this.crashed = true; this.bust(); }
			return;

		}

		const nose = - nx * Math.sin( c.yaw ) - nz * Math.cos( c.yaw );   // 1: hit on its nose, - 1: on its tail
		if ( hit < least || nose > 0.7 || cop.sore > 0 ) return;
		cop.sore = rest;
		this.on( 'ram', { points: base + per * hit, side: nose > - 0.7, hit } );

	}

	// Nitro against a patrol car: out of the way with it, to the side it is on already
	part( { car: c } ) {

		const { car } = this.player, [ , push, most ] = HUNT.free, rx = - Math.cos( car.yaw ), rz = Math.sin( car.yaw );
		if ( ( c.x - car.x ) * Math.sin( car.yaw ) + ( c.z - car.z ) * Math.cos( car.yaw ) < 0 ) return;   // behind it is no bother
		const side = ( c.x - car.x ) * rx + ( c.z - car.z ) * rz < 0 ? - 1 : 1;
		if ( ( c.vx * rx + c.vz * rz ) * side < most ) c.nudge( 0, 0, rx * side * push * STEP, rz * side * push * STEP );

	}

	// Oil got this patrol car (arms.js): out of action for a while. A missile blows it up, later ones take its place
	stun( cop, kind ) {

		if ( kind === 'missile' ) { this.wreck( cop ); return; }
		cop.daze = Math.max( cop.daze, HUNT.daze[ kind ] ); cop.sees = false;

	}

	wreck( cop ) {

		this.saw.delete( cop.nr );   // a wreck cannot be shaken off
		this.rest( cop );
		this.blown ++;
		// Nobody left who knows where the car is
		if ( ! this.out.length ) { this.unseen = 99; this.spot = null; this.held = 0; }
		if ( this.nabbed ) this.free();
		if ( ! this.out.length ) this.swept();

	}

	// The road is empty: a bonus if missiles did it. Just the river does not count
	swept() {

		const n = this.blown, [ least, points ] = HUNT.sweep;
		this.blown = 0;
		if ( ! this.done && n >= least ) this.on( 'sweep', { points: points * n ** 3, n } );

	}

	bust() { this.done = true; for ( const c of this.out ) c.car.siren = 'quiet'; if ( ! this.drowned && this.hope() ) { this.nabbed = HUNT.grace; this.on( 'nabbed' ); } else this.settle( true ); }

	// The arrest is final. Without force only if one is still pending: whoever starts again meanwhile gave up
	settle( force = false ) { if ( ! force && ! this.nabbed ) return; this.nabbed = 0; this.on( 'busted', this.time ); }

	// While arrested: as long as there is hope, a missile on its way counts to the end
	plead() { this.nabbed = Math.max( 1e-6, this.nabbed - STEP ); const hope = this.hope(); if ( ! hope || hope === 'ready' && this.nabbed < STEP ) this.settle(); }

	// As if nothing had happened. After being rammed the car is still damaged
	free() {

		Object.assign( this, { nabbed: 0, done: false, held: 0, crashed: false } );
		if ( this.warned !== null ) this.warned = this.clock;
		this.on( 'freed' );

	}

	// A patrol car in the river is lost. It goes down, and after a while it is ready to be sent out again
	sink( cop ) {

		cop.car.siren = false; cop.car.drowned = true;
		cop.car.step( { x: 0, z: 0 } ); cop.springs.step( cop.car, STEP );
		if ( ( cop.sunk += STEP ) > 6 ) { cop.here = false; cop.sunk = 0; cop.car.gone = true; }

	}

	reinforce() {

		const { sent } = this;
		if ( this.clock < HUNT.start + sent * HUNT.every || ( this.retry -= STEP ) > 0 ) return;
		const cop = this.cops.find( ( c ) => ! c.here ) || this.enlist();
		const { car } = this.player;
		if ( ! this.known ) this.learn( car.x, car.z, car.vx, car.vz, this.clock );   // somebody has called the police
		this.retry = 0.05;
		if ( this.turnUp( cop, HUNT.from[ 0 ], HUNT.from[ 1 ] + this.wider ) ) { this.retry = this.wider = 0; cop.nr = this.sent ++; this.on( 'come', this.out.length ); }
		else { this.wider += 5; if ( ! sent ) this.known = null; }   // no hidden place around there: look further away, after a new call

	}

	// The same rules for everybody: with realistic physics for the player the patrol cars have it as well (the user's explicit wish)
	equal( { car: c, springs, pilot } ) {

		const { chassis } = this.player.car;
		if ( !! chassis !== !! c.chassis ) { c.mount( chassis ? REAL[ COP ] : null ); springs.reset(); pilot.look = 0; }

	}

	// One step of a patrol car. Returns whether it has got the hunted car
	drive( cop, rank, far ) {

		const { player } = this, { car } = player, { car: c, pilot } = cop, { seen } = this;
		this.equal( cop );
		if ( this.done || cop.daze > 0 ) { cop.pedals = { x: 0, z: c.speed > 1 ? - 1 : 0, nitro: false }; if ( ! this.done && ( cop.daze -= STEP ) <= 0 ) pilot.reset(); if ( ! this.done ) c.siren = false; }
		else {

			// As fast as the car it is after allows, and a little faster as time goes by
			const goal = this.aim( cop, rank ), [ near, extra, most ] = HUNT.chase, T = c.tuning, { topSpeed, accel, power } = car.meek || car.tuning;   // meek: see shock.js
			const share = ( Math.min( HUNT.rise[ 1 ], HUNT.pace + this.clock * HUNT.rise[ 0 ] ) + ( seen ? extra * Math.max( 0, Math.min( 1, ( far - near ) / ( most - near ) ) ) : 0 ) ) * ( seen ? 1 : HUNT.stroll );
			T.topSpeed = topSpeed * share; pilot.nerve = Math.min( HUNT.nerve, share ); pilot.legal = false; T.accel = Math.max( 0.9, Math.min( 2, accel * 1.05 ) );
			if ( c.chassis ) c.chassis.force = Math.max( HUNT.force[ 0 ], Math.min( HUNT.force[ 1 ], ( power || car.chassis.power ) / c.chassis.power * share ** 2 ) );
			cop.pedals = pilot.steer( goal );
			// In the fog it feels its way, unless it has the car right in front of it
			if ( far > SMOKE.near && c.speed > SMOKE.grope && this.smoke.thick( c.x, c.z ) ) cop.pedals = { ...cop.pedals, z: - 0.7, nitro: false };
			c.siren = seen ? true : 'quiet';
			// Hold it, do not push it all through town: brake after a while of shoving, and next to a car that hardly moves
			cop.shove = Math.max( 0, Math.min( 1.2, cop.shove + ( cop.hook > 0 ? STEP : - STEP ) ) );
			if ( seen && far < 5 && car.speed < 13 && ( cop.shove > 0.6 || car.speed < HUNT.slow ) ) cop.pedals = { ...cop.pedals, z: c.speed > car.speed + 0.5 || c.speed > 2 ? - 1 : Math.min( cop.pedals.z, 0.3 ) };

		}

		c.step( cop.pedals );
		cop.springs.step( c, STEP );
		if ( c.sunk ) { cop.sunk = STEP; cop.sees = false; this.on( 'sunk', this.out.length ); if ( ! this.out.length ) this.swept(); return false; }
		if ( c.event === 'respawn' ) { cop.springs.reset(); pilot.reset(); cop.snap = true; }
		cop.hook -= STEP; cop.sore -= STEP;
		cop.hull.mass = this.loose ? VEHICLES[ player.vehicle ].hull.mass * HUNT.free[ 0 ] : HUNT.mass;
		if ( ! this.barred( c ) ) bump( player, cop, ( p, q, closing ) => this.on( 'bump', closing ), ( p, q, i, j, nx, nz ) => { cop.hook = HUNT.hook; if ( ! this.done ) this.hit( cop, nx, nz ); if ( this.loose ) this.part( cop ); } );
		if ( this.done ) return false;
		if ( pilot.lost > HUNT.lost ) this.unstick( cop, far );

		// The arrest: nearly standing, with the police right beside it and no wall in between
		return far < HUNT.reach && car.speed < HUNT.slow && ! car.falling && ! c.falling && ! c.twirl && ! ( cop.daze > 0 ) && this.city.sight( car.x, car.z, c.x, c.z, 1 ) === 1;

	}

	// Hopelessly stuck: back onto the street close by, unless the player is looking
	unstick( cop, far ) {

		const { net, player: { car } } = this, { pilot, car: c } = cop;
		if ( far < 45 && pilot.lost < HUNT.lost * 2 && net.clear( car.x, car.z, c.x, c.z, 0 ) ) return;
		for ( const n of net.around( c.x, c.z, 60 ) ) {

			if ( n.part !== net.main || this.calm && net.legal.get( n ) !== cop.quarter || gap( n, c ) < 8 || gap( n, car ) < 12 || this.out.some( ( o ) => o !== cop && gap( o.car, n ) < 6 ) ) continue;
			const way = net.route( n, cop.goal || car, this.calm );
			if ( way ) { this.place( cop, n, way ); return; }

		}

		pilot.lost = 0;

	}

}
