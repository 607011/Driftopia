// Sugar points: rewards drifts, jumps, high speed and speed camera photos.
// Every reward raises the combo factor and tops up a little nitro.

import { LOOT, POWERS } from './loot.js';
import { FAR } from './track.js';
import { Fade, Parking, STUNT } from './stunt.js';
import { SOCCER } from './soccer.js';
import { DASH } from './dash.js';
import { MAZE } from './maze.js';

export const STYLE = {
	minAir: 0.45,       // seconds of air time from which a jump counts
	driftSlip: 0.38,    // slip angle in radians from which it is a drift
	driftSpeed: 6,      // and minimum speed in m/s
	driftGrace: 0.4,    // how long the drift may break off, for example when switching sides in S-bends
	driftMin: 1.5,      // seconds from which it counts; every corner has shorter slides
	driftCombo: 2.5,    // seconds from which it also raises the combo
	driftPoints: 50,    // points = driftPoints * seconds²
	driftSpiral: 5,     // in the car park spiral a drift is credited after so many seconds and starts afresh
	driftNitro: 2,      // factor if the whole drift runs on nitro; otherwise proportional
	driftAngle: 80,     // degrees (90 = fully sideways) from which the angle earns extra:
	driftDouble: 10,    // points double for every so many additional degrees
	donutPoints: 250,   // n donuts in a row earn donutPoints * n² in total
	donutRock: 5,       // factor for a donut around the rock
	donutTight: 3,      // factor for the tightest donut, the widest counts once
	donutSpin: [ 1.5, 8 ],   // spins: driven radius in m for the full bonus and for none
	donutNitro: 3,      // factor if the whole donut runs on nitro; otherwise proportional
	donutTime: 20,      // seconds on the donut clock, starting with the first spin
	donutRate: 1.1,     // minimum rate of turn in rad/s
	donutBack: 0.75,    // share of it in reverse gear, where heavy vehicles turn more slowly
	orbitRate: 0.3,     // around the rock: minimum orbiting speed in rad/s
	orbitSlide: 0.4,    // the share of the orbit during which the car has to slide
	donutGap: 0.6,      // how long the spinning may falter
	limboPoints: 12,    // per degree of drift angle when passing under a parked lorry
	limboSlip: 0.35,    // rad, from which it counts as sideways
	gatePoints: 40,     // the nth slalom gate in a row earns gatePoints * n times combo,
	gateMax: 10,        // up to this n
	gateCombo: 5,       // every so many in a row raise the combo
	gateNitro: 0.04,
	rushFrom: 1.1,      // speed rush from this multiple of top speed
	comboTime: 10,      // seconds within which the next reward has to come
	comboMax: 6,
	crash: 6.5,         // force in m/s from which a contact is a crash
	fallCost: 0.1,      // share of the points that falling off costs
	scrapeCost: 200,    // points per second of scraping at 180 km/h
	scrapeStep: 0.5,    // after so many seconds of scraping the combo drops one level
};

const KMH = 9;
const JUMPS = [ [ 1.5, 'Moon Flight' ], [ 1.15, 'Giant Leap' ], [ 0.8, 'Big Jump' ], [ 0, 'Hop' ] ];
const DRIFTS = [ [ 6, 'Endless Drift' ], [ 4.5, 'Sugar Slingshot' ], [ 3.5, 'Powerslide' ], [ 2.5, 'Juicy Drift' ], [ 0, 'Drift' ] ];
const round = ( v ) => Math.round( v / 10 ) * 10;

const OPEN = { x: 0, z: 0, rock: 0, outer: 0 };

export class Style {

	// on( kind, data ): 'award' | 'drift' | 'driftSecond' | 'rush' | 'rushEnd' | 'trap' | 'lost' | 'cost' | 'scrape' | 'donut' | 'donutEnd' | 'gate' | 'limbo' | 'park' | 'goal' | 'gatecrash' | 'dash' | 'biscuit'
	constructor( on ) { this.on = on; this.reset(); }

	reset() { Object.assign( this, { points: 0, combo: 1, timer: 0, rush: 0, rushPoints: 0, rushTop: 0, best: - Infinity, traps: new Set(), takeoff: null, drift: 0, driftBoost: 0, driftWide: 0, driftTop: 0, gap: 0, scrape: 0, scraped: 0, clean: 0, shock: 0, impact: null, spin: 0, donuts: 0, donutSum: 0, orbit: 0, orbitSlide: 0, orbitWide: 0, orbitHot: 0, orbitBack: 0, spinPath: 0, spinHot: 0, spinBack: 0, whirl: 0, angle: 0, spinGap: 0, place: null, fades: new Fade(), parking: new Parking(), donutClock: STYLE.donutTime, crowd: 0, look: false, lots: new Fade(), biscuits: 0, lastYaw: null, sliding: false } ); this.clearGates(); }

	award( name, base, nitro, car, detail, chain = true ) {

		const gain = round( base ) * this.combo;
		this.points += gain;
		car.nitro = Math.min( 1, car.nitro + nitro );
		this.on( 'award', { name, gain, combo: this.combo, nitro, detail } );
		if ( ! chain ) return gain;
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 );
		this.timer = STYLE.comboTime;
		return gain;

	}

	// Coins and power-ups (loot.js). Coins keep a combo alive but do not raise it
	loot( kind, car ) {

		if ( kind === 'shades' ) { this.on( 'shades' ); return; }
		if ( kind === 'biscuit' ) {

			const n = ++ this.biscuits, of = car.track.city.treats.length;
			if ( n < of ) this.award( 'Golden Biscuit', MAZE.first * n, 0.3, car, `${ n } of ${ of }` ); else this.jackpot( 'All the Biscuits!', MAZE.all + MAZE.first * n, car, `${ of } of ${ of }, not a crumb left` );
			this.on( 'biscuit', { n, of } );
			return;

		}
		if ( kind !== 'coin' ) { this.award( POWERS[ kind ], 200, 0, car, 'Stashed for later' ); this.on( 'power', { kind } ); return; }
		this.points += LOOT.coinPoints * this.combo;
		if ( this.combo > 1 ) this.timer = Math.max( this.timer, STYLE.comboTime * 0.5 );
		this.on( 'coin', { coins: car.coins } );

	}

	lose() {

		if ( this.combo > 1 || this.rush || this.drift > STYLE.driftMin ) this.on( 'lost' );
		this.combo = 1; this.timer = 0; this.rush = this.rushPoints = 0; this.takeoff = null; this.clearDonuts(); this.drift = this.driftBoost = this.driftWide = this.driftTop = this.gap = 0;

	}

	// Penalty: deduct points, never below zero
	pay( name, cost, detail = '' ) {

		cost = Math.min( this.points, round( cost ) );
		this.points -= cost;
		this.on( 'cost', { name, cost, detail } );

	}

	// Rails and chicanes. Returns whether the car is scraping right now.
	contact( car, dt ) {

		const { rail, rock } = car.touching, block = car.touching.block || rock;
		const chicane = car.touching.block && car.track.blocks.some( ( b ) => Math.abs( b.s - car.where.s ) < 8 );   // not a crash cushion at a fork
		this.shock = Math.max( 0, this.shock - dt );

		// Impact: keep measuring briefly after first contact, then punish by the greatest force
		if ( ( rail || block ) && ! this.shock && ! this.impact && car.hit > ( block ? 3 : STYLE.crash ) ) this.impact = { left: 4, hit: 0, block: false, rock: false, chicane: false };
		if ( this.impact ) {

			const m = this.impact;
			m.hit = Math.max( m.hit, car.hit ); m.block ||= block; m.rock ||= rock; m.chicane ||= chicane;
			if ( -- m.left > 0 ) return true;
			this.impact = null;
			this.shock = 0.8;
			this.lose();
			if ( m.block ) this.pay( m.rock ? 'Hit the rock!' : 'Hit the chicane!', 100 + 25 * m.hit, 'Combo lost' );
			else this.pay( 'Crash!', 50 + 15 * m.hit, 'Combo lost' );
			this.on( 'crash', { power: Math.min( 1, m.hit / 14 ), block: m.block, chicane: m.chicane } );
			return true;

		}

		if ( ( rail || block ) && car.speed > 2.5 ) {

			const steps = Math.floor( this.scrape / STYLE.scrapeStep );
			this.scrape += dt; this.clean = 0;
			const cost = Math.min( this.points, STYLE.scrapeCost * car.speed / 20 * dt );
			this.points -= cost; this.scraped += cost;
			if ( Math.floor( this.scrape / STYLE.scrapeStep ) > steps ) this.combo = Math.max( 1, this.combo - 1 );
			if ( this.scrape > 0.12 ) this.on( 'scrape', { cost: Math.round( this.scraped ), speed: car.speed, chicane } );
			return this.scrape > 0.12;

		}

		// Short gaps still belong to the same scrape
		if ( this.scrape && ( this.clean += dt ) > 0.35 ) { this.scrape = this.scraped = this.clean = 0; this.points = Math.round( this.points ); }
		return false;

	}

	// Where points go against the clock (stunt.js), a feat pays less and less at the same place, but not while practising
	fade( car, key ) { return car.track.stunt?.time ? this.fades.next( key ) : 1; }

	// The ring to drive a donut around, or on open tarmac just a spot to spin on
	ring( car ) {

		if ( car.track.city ) return car.track.city.yard( car.x, car.z );
		const near = car.track.stunt.rings.find( ( r ) => Math.hypot( car.x - r.x, car.z - r.z ) < r.outer );
		return near ? near.place ??= { ...near, rock: near.inner } : OPEN;

	}

	// Donuts on the donut area. Two kinds: spin (the car turns once around itself)
	// and rock donut (once around the rock while drifting). The nth in a row
	// earns 2n-1 shares, so the total grows with n². The tighter, the more (donutTight). The clock only runs while spinning.
	donut( car, dt, scraping ) {

		const free = !! car.track.stunt || !! car.track.city, was = this.place;
		const a = this.place = free ? this.ring( car ) : car.track.arenas.find( ( p ) => car.where.s > p.s0 && car.where.s < p.s1 ) || this.place;
		if ( ! a ) { if ( was ) this.endDonuts(); this.lastYaw = null; return; }
		this.free = free;
		if ( free && a !== was ) this.orbit = this.orbitSlide = this.orbitWide = this.orbitHot = this.orbitBack = 0;
		const wrap = ( v ) => Math.atan2( Math.sin( v ), Math.cos( v ) ), full = Math.PI * 2;
		const dx = car.x - a.x, dz = car.z - a.z, angle = Math.atan2( dx, dz );
		const turn = this.lastYaw === null ? 0 : car.yaw - this.lastYaw, along = this.lastYaw === null || ( free && a !== was ) ? 0 : wrap( angle - this.angle );
		this.lastYaw = car.yaw; this.angle = angle;

		const ready = car.where.road && ( free || car.where.s > a.s0 && car.where.s < a.s1 ) && car.grounded && ! scraping && car.speed > 2 && this.donutClock > 0;
		const spinning = ready && Math.abs( turn ) / dt > STYLE.donutRate * ( car.throttle < 0 ? STYLE.donutBack : 1 );
		const orbiting = ready && a.rock > 0 && Math.hypot( dx, dz ) < a.outer - 1 && Math.abs( along ) / dt > STYLE.orbitRate;
		const dir = this.whirl || ( spinning ? Math.sign( turn ) : orbiting ? Math.sign( along ) : 0 );

		// Keep counting as long as it goes round in the same direction
		const spinOn = spinning && turn * dir > 0, orbitOn = orbiting && along * dir > 0;
		if ( ! dir ) return;
		this.whirl = dir;
		if ( spinOn ) { this.spin += Math.abs( turn ); this.spinPath += car.speed * dt; if ( car.boost ) this.spinHot += Math.abs( turn ); if ( car.throttle < 0 ) this.spinBack += Math.abs( turn ); }
		if ( orbitOn ) {

			this.orbit += Math.abs( along );
			this.orbitWide += Math.hypot( dx, dz ) * Math.abs( along );
			if ( car.boost ) this.orbitHot += Math.abs( along );
			if ( car.throttle < 0 ) this.orbitBack += Math.abs( along );
			const ahead = car.vx * Math.sin( car.yaw ) + car.vz * Math.cos( car.yaw );
			if ( ahead < 0 || Math.abs( car.slip ) > 0.3 ) this.orbitSlide += Math.abs( along );

		}

		if ( spinOn || orbitOn ) {

			this.spinGap = 0;
			if ( this.donuts || Math.max( this.spin, this.orbit ) > Math.PI ) { this.donutClock = Math.max( 0, this.donutClock - dt ); if ( this.combo > 1 ) this.timer = Math.max( this.timer, 2 ); }

		} else if ( ! ready || ( this.spinGap += dt ) > ( this.orbit > 1 ? STYLE.donutGap * 2 : STYLE.donutGap ) ) { this.endDonuts(); return; }

		if ( this.orbit >= full ) {

			// Tight means: close to the rock on average, relative to the width of the donut
			const slid = this.orbitSlide / this.orbit >= STYLE.orbitSlide, radius = this.orbitWide / this.orbit, hot = this.orbitHot / this.orbit, back = this.orbitBack / this.orbit;
			this.spin = this.spinPath = this.spinHot = this.spinBack = this.orbit = this.orbitSlide = this.orbitWide = this.orbitHot = this.orbitBack = 0;
			if ( slid ) this.countDonut( car, true, hot, back, radius, a.rock + 1, a.outer - 1 );

		} else if ( this.spin >= full && ( this.orbit < full * 0.55 || this.spin > full * 1.5 ) ) {   // otherwise an orbit of the rock is in progress

			const radius = this.spinPath / this.spin, hot = this.spinHot / this.spin, back = this.spinBack / this.spin;
			this.spin -= full; this.spinPath = radius * this.spin; this.spinHot = hot * this.spin; this.spinBack = back * this.spin;
			this.countDonut( car, false, hot, back, radius, ...STYLE.donutSpin );

		}

	}

	// City: nothing but the donuts in the backyards. Hitting something ends the series, but costs nothing
	yard( car, dt ) {

		if ( car.event || car.falling ) { this.clearDonuts(); this.lastYaw = null; return; }
		this.donut( car, dt, !! ( car.touching.rail || car.touching.block ) );

	}

	// hot: share on nitro (0 to 1); near, far: radius for the full bonus and for none
	countDonut( car, rock, hot, back, radius, near, far ) {

		const tight = 1 + ( STYLE.donutTight - 1 ) * Math.min( 1, Math.max( 0, ( far - radius ) / ( far - near ) ) );
		const boost = 1 + ( STYLE.donutNitro - 1 ) * hot;
		const n = ++ this.donuts, gain = round( STYLE.donutPoints * ( this.free ? this.fades[ car.track.city ? 'again' : 'next' ]( this.place ) : 2 * n - 1 ) * ( rock ? STYLE.donutRock : 1 ) * tight * boost ) * this.combo * 2 ** this.crowd;   // crowd: patrol cars watching, see hunt.js
		this.points += gain; this.donutSum += gain;
		car.nitro = Math.min( 1, car.nitro + 0.05 );
		this.on( 'donut', { n, gain, rock, crowd: this.crowd, radius, tight, hot, back, boost, clock: this.donutClock } );

	}

	clearDonuts() {

		if ( this.free ) this.donutClock = STYLE.donutTime;

		this.spin = this.spinPath = this.spinHot = this.spinBack = this.orbit = this.orbitSlide = this.orbitWide = this.orbitHot = this.orbitBack = this.donuts = this.donutSum = this.spinGap = this.whirl = 0;

	}

	// Circuit: every lap counts for itself
	newLap() { this.points = 0; this.fades = new Fade(); this.lots = new Fade(); this.traps.clear(); this.clearGates(); }

	// gateLog[ i ]: whether gate i was hit, one entry for each one behind the car
	clearGates() { this.limboDone = new Set(); this.limboLast = - 1; this.limboFrom = null; this.gateLog = []; this.gateRow = this.gateHits = 0; this.gateFrom = null; }

	// Parked lorries: for going under them sideways, in either direction. Again only after coming out properly
	limbo( car, scraping ) {

		const L = car.track.limbo, { s, side } = car.where, from = this.limboFrom;
		if ( ! L?.length ) return;
		this.limboFrom = s;
		if ( this.limboLast >= 0 && Math.abs( s - L[ this.limboLast ].s ) > 8 ) this.limboLast = - 1;
		const i = from === null ? - 1 : L.findIndex( ( l ) => ( from < l.s ) !== ( s < l.s ) && Math.abs( s - from ) < 6 && Math.abs( side ) < l.h + 1 );
		if ( i < 0 || i === this.limboLast || scraping || ! car.where.road || car.speed < STYLE.driftSpeed || Math.abs( car.skid ) < STYLE.limboSlip ) return;
		this.limboDone.add( i ); this.limboLast = i;
		const deg = Math.round( Math.abs( car.skid ) * 180 / Math.PI );
		this.award( 'Limbo Drift', STYLE.limboPoints * deg * this.fade( car, 'limbo' + i ), 0.15, car, `${ deg }° under the lorry, ${ this.limboDone.size } of ${ L.length }` );
		this.on( 'limbo', { i, deg, done: this.limboDone.size, total: L.length } );

	}

	// Slalom gates: judged once, on crossing their line, also in the air
	slalom( car ) {

		const G = car.track.gates, { s, side } = car.where, from = this.gateFrom;
		if ( ! G?.length || s >= FAR ) return;   // not on a side road
		this.gateFrom = s;
		// Against the clock there is no order to keep and none to miss
		if ( car.track.stunt ) {

			G.forEach( ( g, i ) => { if ( ! this.gateLog[ i ] && from !== null && ( from < g.s ) !== ( s < g.s ) && Math.abs( s - from ) < 6 && Math.abs( side - g.side ) < g.half ) { this.gateLog[ i ] = true; this.passGate( car, i ); } } );
			return;

		}

		while ( this.gateLog.length < G.length && s >= G[ this.gateLog.length ].s ) {

			const i = this.gateLog.length, g = G[ i ], hit = from !== null && from < g.s && s - from < 6 && car.where.road && Math.abs( side - g.side ) < g.half;
			this.gateLog.push( hit );
			this.passGate( car, i, hit );

		}

	}

	passGate( car, i, hit = true ) {

		let gain = 0;
		if ( hit ) {

			this.gateHits ++; this.gateRow ++;
			gain = STYLE.gatePoints * Math.min( STYLE.gateMax, this.gateRow ) * this.combo;
			this.points += gain;
			car.nitro = Math.min( 1, car.nitro + STYLE.gateNitro );
			if ( this.gateRow % STYLE.gateCombo === 0 ) { this.combo = Math.min( STYLE.comboMax, this.combo + 1 ); this.timer = STYLE.comboTime; }
			else if ( this.combo > 1 ) this.timer = Math.max( this.timer, STYLE.comboTime * 0.5 );

		} else this.gateRow = 0;
		this.on( 'gate', { i, hit, gain, row: this.gateRow, hits: this.gateHits, total: car.track.gates.length, combo: this.combo } );

	}

	// Reverse or sideways into a marked bay (stunt.js). In a city the same bay is worth less until the car has been in another one,
	// and every patrol car watching doubles the points. look: the driver is looking back, set by main.js. Returns whether it has parked
	park( car, dt ) {

		const p = this.parking.step( car, dt, this.look );
		if ( ! p ) return false;
		const city = !! car.track.city, { crowd } = this, share = city ? this.lots.again( p.i ) : this.fade( car, `park${ p.i }${ p.kind }` );
		const say = [ p.fit > 0.7 ? 'Perfect fit!' : p.fit > 0.35 ? 'Neatly done' : 'Only just in', city && p.kind === 'back' && 'And strictly forbidden!', p.look && `Eyes on the wall: ×${ STUNT.look[ 0 ] }`, city && crowd && `${ crowd } patrol car${ crowd > 1 ? 's' : '' } watching: ×${ 2 ** crowd }!` ];
		this.award( STUNT.names[ p.kind ], STUNT.points[ p.kind ] * ( 0.5 + 0.5 * p.fit ) * share * ( p.look ? STUNT.look[ 0 ] : 1 ) * ( city ? 2 ** crowd : 1 ), p.kind === 'nose' ? 0 : 0.4, car, say.filter( Boolean ).join( '   ' ), p.kind !== 'nose' );
		this.on( 'park', { ...p, share, city } );
		return true;

	}

	// Sherbet strips: a little for each, much more for crossing one sideways
	shove( car ) {

		const deg = Math.round( Math.abs( car.skid ) * 180 / Math.PI ), wide = Math.abs( car.skid ) > DASH.slip, hot = car.dash?.pace >= DASH.hot;
		if ( wide ) this.award( 'Sherbet Slide', DASH.points + DASH.drift * deg, 0.08, car, `${ deg }° across the strip` );
		else { this.points += DASH.points * this.combo; if ( this.combo > 1 ) this.timer = Math.max( this.timer, STYLE.comboTime * 0.5 ); }
		this.on( 'dash', { wide, hot, gain: DASH.points * this.combo } );

	}

	// Fixed points for the really big things, whatever the combo
	jackpot( name, points, car, detail ) {

		const gain = round( points );
		this.points += gain; car.nitro = 1;
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 ); this.timer = STYLE.comboTime;
		this.on( 'award', { name, gain, combo: 1, nitro: 1, detail, big: true } );

	}

	// Gate and football, see soccer.js
	play( car ) {

		const P = SOCCER.points;
		for ( const f of car.soccer.feats ) {

			if ( f.kind === 'out' ) continue;
			if ( f.kind === 'goal' ) {

				// The further it rolled on its own, the better, and best of all off the flank in a drift
				const shot = f.roll > 3 ? `from ${ Math.round( f.roll ) } m` : 'pushed over the line';
				this.jackpot( f.flank ? 'SIDEWAYS GOOOAL!' : 'GOOOAL!', P.goal * ( f.flank ? SOCCER.flank[ 0 ] : 1 ) * ( 1 + f.roll / SOCCER.roll ) * this.fade( car, 'goal' ), car, `${ f.flank ? 'Off the flank, ' : '' }${ shot }${ f.n > 1 ? `, number ${ f.n }` : '' }` );

			} else if ( f.torn ) this.jackpot( 'Gatecrasher!', P.torn, car, 'Right off its hinges' );
			else this.award( 'Knock Knock', P.open, 0.1, car, 'Next time, do not brake' );
			this.on( f.kind === 'goal' ? 'goal' : 'gatecrash', f );

		}

	}

	endDonuts() {

		const n = this.donuts, total = this.donutSum, over = this.donutClock <= 0;
		this.clearDonuts();
		if ( ! n ) return;
		this.on( 'donutEnd', { n, total, over } );
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 );
		this.timer = STYLE.comboTime;

	}

	// Quadratic in duration, plus nitro share and angle, both averaged over the drift
	driftValue() { return STYLE.driftPoints * this.drift ** 2 * this.driftWide / this.drift * ( 1 + ( STYLE.driftNitro - 1 ) * this.driftBoost / this.drift ); }

	// progress: distance driven; rewards are only given on new ground, not for resetting
	step( car, progress, dt ) {

		const ratio = car.speed * KMH / car.tuning.topSpeed, fresh = progress > this.best || !! car.track.stunt;   // against the clock all ground is good ground
		if ( car.event ) this.lastYaw = null;
		this.sliding = false;
		if ( car.event === 'fall' ) { this.lose(); if ( this.pushed ) this.pay( car.sunk ? 'Pushed into the lake!' : 'Shoved over the edge!', 0 ); else if ( car.sunk ) this.pay( 'Splash!', this.points * STYLE.fallCost, 'Towing costs' ); else this.pay( 'You fell off!', this.points * STYLE.fallCost, 'Recovery costs' ); return; }   // pushed: by a rival, see fight.js
		if ( car.event === 'respawn' ) { this.lose(); return; }
		const scraping = this.contact( car, dt );
		if ( ! car.twirl ) this.donut( car, dt, scraping );
		this.slalom( car );
		if ( car.twirl ) { this.lastYaw = null; return; }   // spun by oil or a missile: no feat of the driver
		this.limbo( car, scraping );
		if ( car.dashed && fresh ) this.shove( car );
		if ( car.track.stunt ) this.park( car, dt );
		if ( car.soccer ) this.play( car );

		// Jump: only counts after a clean landing on the road
		if ( ! car.grounded && ! this.takeoff ) this.takeoff = { x: car.x, z: car.z, fresh };
		if ( car.grounded && this.takeoff ) {

			const t = this.takeoff, air = car.landed;
			this.takeoff = null;
			if ( air >= STYLE.minAir && t.fresh && car.where.road && ! car.falling ) {

				const far = Math.hypot( car.x - t.x, car.z - t.z );
				this.award( JUMPS.find( ( j ) => air >= j[ 0 ] )[ 1 ], 250 * air ** 1.6 * this.fade( car, `jump${ Math.round( t.x / 30 ) },${ Math.round( t.z / 30 ) }` ), Math.min( 0.4, 0.22 * air ), car, `${ air.toFixed( 1 ) } s, ${ Math.round( far ) } m far` );

			}

		}

		// Drift: points grow with the square of the duration, so one long drift beats many short ones.
		// Only credited when it ends: crash before that and you get nothing.
		// Rolling backwards or driving in reverse is not a drift.
		const wide = car.sideways, across = Math.abs( car.skid ) > STYLE.driftSlip && ( wide < Math.PI / 2 || car.throttle >= 0 );
		const G = car.track.garage, full = G && this.drift >= STYLE.driftSpiral && car.where.s > G.s0 && car.where.s < G.s1;
		this.sliding = ! scraping && ! this.donuts && car.grounded && car.where.road && fresh && car.speed > STYLE.driftSpeed && across;   // also for badges.js
		const sliding = this.sliding && ! full;
		if ( sliding ) {

			const before = Math.floor( this.drift );
			const deg = wide * 180 / Math.PI;
			this.drift += dt; this.gap = 0;
			this.driftWide += dt * 2 ** Math.max( 0, ( deg - STYLE.driftAngle ) / STYLE.driftDouble );
			this.driftTop = Math.max( this.driftTop, deg );
			if ( car.boost ) this.driftBoost += dt;
			if ( this.drift > STYLE.driftMin && this.combo > 1 ) this.timer = Math.max( this.timer, 2 );
			if ( this.drift > STYLE.driftMin ) this.on( 'drift', { time: this.drift, gain: round( this.driftValue() ) * this.combo, boost: car.boost, deg, factor: this.driftWide / this.drift } );
			if ( Math.floor( this.drift ) > before && this.drift > STYLE.driftMin ) this.on( 'driftSecond', { second: Math.floor( this.drift ) } );

		} else if ( this.drift && ( this.gap += dt ) > STYLE.driftGrace ) {

			const time = this.drift, value = this.driftValue(), hot = this.driftBoost, top = this.driftTop, factor = this.driftWide / time, sec = ( v ) => v.toFixed( 1 );
			this.drift = this.driftBoost = this.driftWide = this.driftTop = this.gap = 0;
			if ( time > STYLE.driftMin ) this.award( ( hot >= 0.5 ? 'Nitro ' : '' ) + DRIFTS.find( ( d ) => time >= d[ 0 ] )[ 1 ], value, Math.min( 0.35, 0.02 * time ** 2 ), car, `${ sec( time ) } s sideways${ hot >= 0.1 ? `, ${ sec( hot ) } s on nitro` : '' }, up to ${ Math.round( top ) }°${ factor >= 1.05 ? `, angle ×${ sec( factor ) }` : '' }`, time >= STYLE.driftCombo );

		}

		// Speed rush: runs while the car is faster than its top speed
		if ( ratio > STYLE.rushFrom && fresh && car.where.road ) {

			this.rush += dt;
			this.rushTop = Math.max( this.rushTop, car.speed * KMH );
			this.rushPoints += ( 100 + ( ratio - STYLE.rushFrom ) * 1000 ) * dt;
			this.timer = Math.max( this.timer, STYLE.comboTime * 0.5 );
			if ( this.rush > 0.4 && this.drift < STYLE.driftMin ) this.on( 'rush', { gain: round( this.rushPoints ) * this.combo, kmh: Math.round( car.speed * KMH ) } );

		} else if ( this.rush ) {

			const { rush, rushPoints, rushTop } = this;
			this.rush = this.rushPoints = this.rushTop = 0;
			this.on( 'rushEnd' );
			if ( rush > 0.4 ) this.award( 'Speed Rush', rushPoints, Math.min( 0.2, rush * 0.07 ), car, `up to ${ Math.round( rushTop ) } km/h` );

		}

		// Speed camera: once per run or lap
		const traps = car.track.traps, s = car.where.s;
		if ( car.track.stunt ) for ( const i of this.traps ) if ( Math.abs( s - traps[ i ].s ) > 40 ) this.traps.delete( i );   // again from the next visit
		for ( let i = 0; i < traps.length; i ++ ) if ( car.where.road && Math.abs( car.where.side ) < car.where.half + 2 && ! this.traps.has( i ) && s >= traps[ i ].s && s < traps[ i ].s + 6 ) {

			this.traps.add( i );
			const kmh = Math.round( car.speed * KMH );
			this.on( 'trap', { i, kmh, back: car.throttle < 0 && car.sideways > 2.6, air: car.airTime > 0.2 } );   // back: in reverse gear, not just spinning. air: a real jump, not just a hop
			if ( ratio > 0.7 ) this.award( 'Flashed!', ( 100 + Math.max( 0, ratio - 0.8 ) * 1000 ) * this.fade( car, 'trap' + i ), 0.08, car, `${ kmh } km/h` );

		}

		this.best = Math.max( this.best, progress );
		if ( this.timer > 0 && ! this.takeoff && ( this.timer -= dt ) <= 0 ) this.combo = 1;

	}

}
