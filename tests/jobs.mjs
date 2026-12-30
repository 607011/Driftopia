// The odd jobs: whole shifts, driven by the driver of the police. Every address can be reached, every vehicle gets in and
// out of the headquarters, the police only mind what they see, and nobody gets in with them right behind
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { TRACKS, buildTrack } from '../js/track.js';
import { Pilot } from '../js/streets.js';
import { Jobs, JOBS } from '../js/jobs.js';
import { CRIMES, Watch, WATCH } from '../js/watch.js';
import { lengthOf, nextTurn } from '../js/satnav.js';

const dice = ( seed ) => () => { seed = ( seed * 1664525 + 1013904223 ) >>> 0; return seed / 2 ** 32; };
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const gap = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );

export function jobsTest( id, check, cars = Object.keys( VEHICLES ) ) {

	const track = buildTrack( TRACKS[ id ] ), city = track.city.open(), log = [];
	const start = ( vid, seed = 1 ) => {

		const car = new Car( track, setupValues( VEHICLES[ vid ].set, 'original' ), VEHICLES[ vid ].hull ), calls = [], random = dice( seed );
		car.free = true; car.begin();
		const hunt = new Watch( track, { car, springs: new Suspension( VEHICLES[ vid ].trailer ), vehicle: vid }, ( kind, d ) => { calls.push( [ kind, d ] ); if ( kind === 'busted' ) jobs.bust(); }, random );
		const jobs = new Jobs( track, hunt, ( kind, d ) => calls.push( [ kind, d ] ), random ), pilot = new Pilot( hunt.net, car );
		const step = ( pedals ) => { car.step( pedals ); hunt.step(); jobs.step( STEP ); if ( city.lights.step( STEP, car, false ) ) hunt.commit( 'red' ); };
		const count = ( kind ) => calls.filter( ( c ) => c[ 0 ] === kind ).length;
		return { car, hunt, jobs, pilot, step, calls, count };

	};

	// Drives to the address, stops there; into the headquarters straight through one of the gates
	const drive = ( g, most, until ) => {

		const { car, jobs, pilot, step } = g, { hq } = jobs, end = ( e, d ) => ( { x: hq.x + Math.sin( hq.yaw ) * e * d, z: hq.z + Math.cos( hq.yaw ) * e * d } );
		let t = 0, lined = 0, turn = 0, tries = 0, spot = { x: car.x, z: car.z }, since = 0, creep = null, best = Infinity, goal = null, tick = 0;
		for ( ; t < most && ! until(); t += STEP ) {

			const T = jobs.target, along = car.vx * Math.sin( car.yaw ) + car.vz * Math.cos( car.yaw ), halt = { x: 0, z: - Math.sign( along ) * Math.min( 1, Math.abs( along ) / 3 ) };
			let p;
			if ( jobs.inside( car ) && ! jobs.out && lined < 0 ) p = halt;
			else if ( jobs.out ) { p = pilot.steer( end( jobs.out.e, 24 ) ); lined = 0; }
			else if ( T?.home ) {

				// Along the middle line of the hall, towards a point a little ahead; from too far aside once more from further out
				const u = ( car.x - hq.x ) * Math.sin( hq.yaw ) + ( car.z - hq.z ) * Math.cos( hq.yaw ), v = ( car.x - hq.x ) * Math.cos( hq.yaw ) - ( car.z - hq.z ) * Math.sin( hq.yaw ), side = Math.sign( u );
				// No luck for a while: try the other gate
				if ( Math.hypot( u, v ) < 40 ) tries += STEP;
				const e = lined || tries % 40 < 20 ? side : - side;
				const off = Math.abs( Math.cos( car.yaw - hq.yaw ) + e );
				if ( ! lined && Math.abs( u ) < 26 && Math.abs( v ) < 5 && off < 0.35 ) lined = 1;
				if ( lined > 0 && Math.abs( u ) < 15 && Math.abs( u ) > 8 && Math.abs( v ) > 1.6 ) lined = 0;
				// Turned round out there, if need be
				if ( gap( car, end( e, 24 ) ) < 6 ) turn = 1; else if ( lined || Math.abs( u ) < 13 ) turn = 0;
				p = pilot.steer( lined ? end( e, Math.abs( u ) - 7 ) : end( e, turn ? 10 : 24 ) );
				if ( turn && car.speed > 5 ) p = { ...p, z: - 0.4 };
				if ( lined ) p = { ...p, z: car.speed > 5 ? - 0.5 : 0.5 };
				if ( jobs.inside( car ) && Math.abs( u ) < 2.5 ) { p = halt; lined = - 1; }

			} else { p = pilot.steer( T ); if ( gap( car, T ) < JOBS.reach - 1.5 ) p = halt; else if ( gap( car, T ) < 26 && car.speed > 4 + gap( car, T ) * 0.4 ) p = { ...p, z: - 0.7 }; }
			// Too fast for a narrow passage and round and round in front of it: slowly from one corner to the next
			if ( creep ) {

				while ( creep.length && gap( car, { x: creep[ 0 ][ 0 ], z: creep[ 0 ][ 1 ] } ) < 3.5 ) creep.shift();
				if ( ! creep.length || gap( car, spot ) > 70 || t - since > 45 ) { creep = null; best = Infinity; since = t; }
				else { const off = wrap( Math.atan2( creep[ 0 ][ 0 ] - car.x, creep[ 0 ][ 1 ] - car.z ) - car.yaw ); p = { x: Math.max( - 1, Math.min( 1, - off * 2 ) ), z: car.speed < 4 ? 0.6 : 0 }; }

			} else if ( tick ++ % 120 === 0 ) {

				// No closer by the way that is left
				const way = g.hunt.net.route( car, T ), left = way?.len ?? Infinity;
				if ( goal !== T.name || left < best - 8 || jobs.out || left < 40 ) { goal = T.name; best = left; since = t; }
				else if ( t - since > 6 && way ) { creep = way.slice( 1 ); spot = { x: car.x, z: car.z }; since = t; }

			}
			if ( jobs.carrying && jobs.job.kind === 'cake' && car.speed > 11 ) p = { ...p, z: - 0.3 };
			step( p );

		}

		return t;

	};

	// ---------- Every vehicle: out, fetch, bring, back in ----------
	const names = new Set(), pace = [], cakes = [];
	for ( const [ i, vid ] of cars.entries() ) {

		const g = start( vid, i + 1 ), { jobs, hunt, car, pilot } = g;
		hunt.calm = true;   // here only the way matters
		check( jobs.inside( car ) && jobs.offers.length === 2 && jobs.offers[ 0 ].kind !== jobs.offers[ 1 ].kind && jobs.offers[ 1 ].hot, `${ id }: no choice of jobs` );
		check( jobs.gates.length === 2 && jobs.gates.every( ( q ) => q.shut ), `${ id }: the headquarters is not shut` );
		for ( let k = 0; k < 2; k ++ ) {

			jobs.take( ( i + k ) % 2 );
			pilot.nerve = jobs.job.kind === 'cake' ? 0.6 : 1;   // with the cake on board it takes its time
			const J = jobs.job; drive( g, 340, () => jobs.state === 'home' );
			names.add( J.kind );
			check( jobs.state === 'home', `${ id }: ${ vid } does not get ${ J.goods } home, ${ jobs.state } at ${ car.x | 0 }, ${ car.z | 0 } for ${ jobs.target?.name } ${ jobs.target?.x | 0 }, ${ jobs.target?.z | 0 }` );
			if ( jobs.state !== 'home' ) break;
			if ( J.kind === 'cake' ) cakes.push( J.ruined ? 0 : jobs.slices );
			pace.push( J.time / J.par ); log.push( `${ vid } ${ J.kind }${ J.hot ? ' hot' : '' } ${ J.len | 0 } m ${ J.time | 0 }/${ J.par | 0 } s ${ J.full } ${ J.ruined || `${ jobs.pot }` }` );

		}

	}
	check( ! cakes.length || Math.max( ...cakes ) >= JOBS.slices / 2, `${ id }: nobody brings a cake home, slices left: ${ cakes }` );
	pace.sort( ( a, b ) => a - b );
	return { log, pace, names, start, drive, city };

}

export function watchTest( id, check, kit ) {

	const { start, drive } = kit;
	// ---------- Suspicion ----------
	{

		const g = start( 'buggy', 5 ), { hunt, jobs, car, step } = g;
		jobs.take( 0 );
		drive( g, 12, () => false );
		for ( const c of hunt.out ) c.sees = false;
		hunt.heat = 0; hunt.commit( 'red' ); check( hunt.heat === 0, `${ id }: a red light nobody saw is held against the player` );
		hunt.commit( 'lamp' ); check( Math.abs( hunt.heat - CRIMES.lamp[ 1 ] * hunt.strict ) < 1e-9, `${ id }: nobody hears a lamp fall` );
		check( ! hunt.after.length && ! hunt.wanted, `${ id }: the police are after somebody who has done nothing` );
		hunt.heat = 1.2; for ( let t = 0; t < 12 && ! hunt.after.length; t += STEP ) step( { x: 0, z: 0 } );
		check( hunt.after.length === 1, `${ id }: with a suspicion of 1 there are ${ hunt.after.length } patrol cars after the car` );
		hunt.heat = 3.5; for ( let t = 0; t < 25 && hunt.after.length < 3 && ! hunt.done; t += STEP ) { hunt.heat = 3.5; hunt.held = 0; step( { x: 0, z: 0 } ); }
		check( hunt.after.length === 3, `${ id }: with a suspicion of 3 there are ${ hunt.after.length }` );
		// They see the car in front of the gate: it stays shut
		const { hq } = jobs, e = 1; car.put( { x: hq.x + Math.sin( hq.yaw ) * 14 * e, y: 0, z: hq.z + Math.cos( hq.yaw ) * 14 * e, yaw: hq.yaw + Math.PI, s: 0 } );
		jobs.out = null; hunt.unseen = 0; jobs.doors( car, STEP );
		check( jobs.gates.every( ( q ) => q.shut ) && g.count( 'shutout' ) === 1, `${ id }: the gate opens in front of the police` );
		hunt.unseen = 10; hunt.chopper.here = false; jobs.doors( car, STEP );
		check( jobs.gates.some( ( q ) => ! q.shut ), `${ id }: the gate stays shut although nobody is looking` );
		hunt.forget( true ); check( ! hunt.after.length && hunt.heat === 0, `${ id }: still wanted in the headquarters` );
		// Caught
		jobs.pot = 10000; hunt.on( 'busted', 1 ); check( jobs.over && jobs.pot === 10000 * JOBS.tip, `${ id }: ${ jobs.pot } left after an arrest` );

	}

	// ---------- The sat nav: the right way round, and along the one-way streets ----------
	{

		const { hunt: { net }, jobs } = start( 'buggy', 2 ), { hq } = jobs, bare = { around: () => [], city: { yards: [], named: () => [ 'Test' ] } };
		// yaw 0 looks along z, x is then on the left
		const left = nextTurn( [ [ 0, 0 ], [ 0, 60 ], [ 80, 60 ] ], { yaw: 0 }, bare ), right = nextTurn( [ [ 0, 0 ], [ 0, 60 ], [ - 80, 60 ] ], { yaw: 0 }, bare ), on = nextTurn( [ [ 0, 0 ], [ 0, 90 ] ], { yaw: 0 }, bare );
		check( left.kind === 'left' && right.kind === 'right' && Math.abs( left.gap - 60 ) <= 4 && on.kind === 'arrive' && Math.abs( on.gap - 90 ) < 1, `sat nav: ${ [ left, right, on ].map( ( h ) => `${ h.kind } ${ h.gap }` ) }` );
		check( nextTurn( [ [ 0, 0 ], [ 0, 60 ] ], { yaw: Math.PI }, bare ).kind === 'back', 'sat nav: does not say when to turn round' );
		let against = 0, all = 0;
		for ( const a of jobs.addresses ) for ( const [ from, to ] of [ [ hq, a ], [ a, hq ] ] ) {

			const way = net.route( from, to, true );
			check( way && nextTurn( way, { yaw: 0 }, net ), `${ id }: no way to ${ a.name }` );
			for ( let i = 2; i < way.length - 1; i ++ ) if ( net.wrong( ...way[ i - 1 ], ...way[ i ] ) ) against += lengthOf( way.slice( i - 1, i + 1 ) );
			all += lengthOf( way );

		}
		check( against < all * 0.02, `${ id }: the sat nav leads ${ against | 0 } of ${ all | 0 } m against the traffic` );

	}

	// ---------- Shaken off without the headquarters ----------
	{

		const g = start( 'buggy', 9 ), { hunt, jobs, step, car } = g;
		jobs.take( 0 ); drive( g, 6, () => false );
		hunt.heat = 1.3; for ( let t = 0; t < 12 && ! hunt.after.length; t += STEP ) step( { x: 0, z: 0 } );
		for ( const c of hunt.after ) { hunt.wreck( c ); } hunt.next = 1e9;
		let t = 0; for ( ; t < 40 && hunt.wanted; t += STEP ) step( { x: 0, z: 0 } );
		check( ! hunt.wanted, `${ id }: they never give up` );
		check( car.speed < 1 && ! hunt.done, `${ id }: arrested without police` );

	}

	// ---------- The cake ----------
	{

		const g = start( 'buggy', 3 ), { hunt, jobs, car } = g;
		jobs.offers = [ jobs.make( 'cake', false ) ]; jobs.take( 0 ); Object.assign( jobs, { state: 'bring', carrying: true } );
		const full = jobs.pay; car.hit = 9; jobs.step( STEP );
		check( jobs.slices === JOBS.slices - 1 && jobs.pay < full, `${ id }: a crash does not harm the cake` );
		for ( let i = 0; i < 20 && ! jobs.job.ruined; i ++ ) { car.hit = 9; jobs.sore = 0; jobs.step( STEP ); }
		check( jobs.state === 'back' && ! jobs.carrying, `${ id }: the cake cannot be ruined` );
		void hunt;

	}

	check( WATCH.off < 1, 'the police would give up at once' );

}
