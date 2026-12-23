// Zuckerpunkte: belohnt Drifts, Sprünge, hohes Tempo und Blitzerfotos.
// Jede Belohnung erhöht den Combo-Faktor und füllt etwas Nitro nach.
import { TUNING } from './setup.js';

export const STYLE = {
	minAir: 0.45,       // Sekunden Flugzeit, ab denen ein Sprung zählt
	driftSlip: 0.38,    // Rutschwinkel in Radiant, ab dem es ein Drift ist
	driftSpeed: 6,      // und Mindesttempo in m/s
	driftGrace: 0.4,    // so lange darf der Drift abreißen, etwa beim Umsetzen in S-Kurven
	driftMin: 1.5,      // Sekunden, ab denen er zählt; kürzer rutscht man in jeder Kurve
	driftCombo: 2.5,    // Sekunden, ab denen er auch die Combo erhöht
	driftPoints: 50,    // Punkte = driftPoints * Sekunden²
	driftNitro: 2,      // Faktor, wenn der ganze Drift auf Nitro läuft; sonst anteilig
	driftAngle: 80,     // Grad (90 = ganz quer), ab denen der Winkel extra zählt:
	driftDouble: 10,    // je so viele Grad mehr verdoppeln sich die Punkte
	donutPoints: 250,   // n Donuts am Stück bringen insgesamt donutPoints * n²
	donutRock: 5,       // Faktor für einen Donut rund um den Felsen
	donutTight: 3,      // Faktor für den engsten Donut, der weiteste zählt einfach
	donutSpin: [ 1.5, 8 ],   // Kringel: gefahrener Radius in m für vollen und für keinen Bonus
	donutNitro: 3,      // Faktor, wenn der ganze Donut auf Nitro läuft; sonst anteilig
	donutTime: 20,      // Sekunden auf der Donut-Uhr, ab dem ersten Kringel
	donutRate: 1.1,     // Mindestdrehrate in rad/s
	orbitRate: 0.3,     // rund um den Felsen: Mindesttempo der Umrundung in rad/s
	orbitSlide: 0.4,    // so viel der Runde muss das Auto dabei rutschen
	donutGap: 0.6,      // so lange darf das Kreiseln stocken
	rushFrom: 1.1,      // Temporausch ab diesem Vielfachen des Höchsttempos
	comboTime: 10,      // Sekunden, in denen die nächste Belohnung kommen muss
	comboMax: 6,
	crash: 6.5,         // Wucht in m/s, ab der eine Berührung ein Unfall ist
	fallCost: 0.1,      // Anteil der Punkte, den ein Absturz kostet
	scrapeCost: 200,    // Punkte je Sekunde Schrammen bei 180 km/h
	scrapeStep: 0.5,    // nach so vielen Sekunden Schrammen sinkt die Combo um eine Stufe
};

const KMH = 9;
const JUMPS = [ [ 1.5, 'Mondflug' ], [ 1.15, 'Riesensatz' ], [ 0.8, 'Satter Sprung' ], [ 0, 'Hüpfer' ] ];
const DRIFTS = [ [ 6, 'Endlosdrift' ], [ 4.5, 'Zuckerschleuder' ], [ 3.5, 'Powerslide' ], [ 2.5, 'Satter Drift' ], [ 0, 'Drift' ] ];
const round = ( v ) => Math.round( v / 10 ) * 10;

export class Style {

	// on( art, daten ): 'award' | 'drift' | 'driftSecond' | 'rush' | 'rushEnd' | 'trap' | 'lost' | 'cost' | 'scrape' | 'donut' | 'donutEnd'
	constructor( on ) { this.on = on; this.reset(); }

	reset() { Object.assign( this, { points: 0, combo: 1, timer: 0, rush: 0, rushPoints: 0, rushTop: 0, best: - Infinity, traps: new Set(), takeoff: null, drift: 0, driftBoost: 0, driftWide: 0, driftTop: 0, gap: 0, scrape: 0, scraped: 0, clean: 0, shock: 0, impact: null, spin: 0, donuts: 0, donutSum: 0, orbit: 0, orbitSlide: 0, orbitWide: 0, orbitHot: 0, spinPath: 0, spinHot: 0, whirl: 0, angle: 0, spinGap: 0, place: null, placeBest: new Map(), donutClock: STYLE.donutTime, lastYaw: null } ); }

	award( name, base, nitro, car, detail, chain = true ) {

		const gain = round( base ) * this.combo;
		this.points += gain;
		car.nitro = Math.min( 1, car.nitro + nitro );
		this.on( 'award', { name, gain, combo: this.combo, nitro, detail } );
		if ( ! chain ) return;
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 );
		this.timer = STYLE.comboTime;

	}

	lose() {

		if ( this.combo > 1 || this.rush || this.drift > STYLE.driftMin ) this.on( 'lost' );
		this.combo = 1; this.timer = 0; this.rush = this.rushPoints = 0; this.takeoff = null; this.clearDonuts(); this.drift = this.driftBoost = this.driftWide = this.driftTop = this.gap = 0;

	}

	// Strafe: Punkte abziehen, nie unter null
	pay( name, cost, detail = '' ) {

		cost = Math.min( this.points, round( cost ) );
		this.points -= cost;
		this.on( 'cost', { name, cost, detail } );

	}

	// Leitplanken und Schikanen. Rückgabe: schrammt das Auto gerade?
	contact( car, dt ) {

		const { rail, rock } = car.touching, block = car.touching.block || rock;
		this.shock = Math.max( 0, this.shock - dt );

		// Aufprall: nach der ersten Berührung noch kurz messen, dann nach der größten Wucht strafen
		if ( ( rail || block ) && ! this.shock && ! this.impact && car.hit > ( block ? 3 : STYLE.crash ) ) this.impact = { left: 4, hit: 0, block: false, rock: false };
		if ( this.impact ) {

			const m = this.impact;
			m.hit = Math.max( m.hit, car.hit ); m.block ||= block; m.rock ||= rock;
			if ( -- m.left > 0 ) return true;
			this.impact = null;
			this.shock = 0.8;
			this.lose();
			if ( m.block ) this.pay( m.rock ? 'Fels gerammt!' : 'Schikane gerammt!', 100 + 25 * m.hit, 'Combo weg' );
			else this.pay( 'Crash!', 50 + 15 * m.hit, 'Combo weg' );
			this.on( 'crash', { power: Math.min( 1, m.hit / 14 ), block: m.block } );
			return true;

		}

		if ( ( rail || block ) && car.speed > 2.5 ) {

			const steps = Math.floor( this.scrape / STYLE.scrapeStep );
			this.scrape += dt; this.clean = 0;
			const cost = Math.min( this.points, STYLE.scrapeCost * car.speed / 20 * dt );
			this.points -= cost; this.scraped += cost;
			if ( Math.floor( this.scrape / STYLE.scrapeStep ) > steps ) this.combo = Math.max( 1, this.combo - 1 );
			if ( this.scrape > 0.12 ) this.on( 'scrape', { cost: Math.round( this.scraped ), speed: car.speed } );
			return this.scrape > 0.12;

		}

		// Kurze Lücken gehören noch zur selben Schramme
		if ( this.scrape && ( this.clean += dt ) > 0.35 ) { this.scrape = this.scraped = this.clean = 0; this.points = Math.round( this.points ); }
		return false;

	}

	// Donuts auf dem Donut-Platz. Zwei Arten: Kringel (das Auto dreht sich einmal um sich
	// selbst) und Felsen-Donut (einmal driftend um den Felsen herum). Der n-te am Stück
	// bringt 2n-1 Anteile, die Summe wächst also mit n². Je enger, desto mehr (donutTight). Die Uhr läuft nur beim Kreiseln.
	donut( car, dt, scraping ) {

		const a = this.place = car.track.arenas.find( ( p ) => car.where.s > p.s0 && car.where.s < p.s1 ) || this.place;
		if ( ! a ) return;
		this.practice = !! car.track.def.practice;
		const wrap = ( v ) => Math.atan2( Math.sin( v ), Math.cos( v ) ), full = Math.PI * 2;
		const dx = car.x - a.x, dz = car.z - a.z, angle = Math.atan2( dx, dz );
		const turn = this.lastYaw === null ? 0 : car.yaw - this.lastYaw, along = this.lastYaw === null ? 0 : wrap( angle - this.angle );
		this.lastYaw = car.yaw; this.angle = angle;

		const ready = car.where.road && car.where.s > a.s0 && car.where.s < a.s1 && car.grounded && ! scraping && car.speed > 2 && this.donutClock > 0;
		const spinning = ready && Math.abs( turn ) / dt > STYLE.donutRate;
		const orbiting = ready && a.rock > 0 && Math.hypot( dx, dz ) < a.outer - 1 && Math.abs( along ) / dt > STYLE.orbitRate;
		const dir = this.whirl || ( spinning ? Math.sign( turn ) : orbiting ? Math.sign( along ) : 0 );

		// Weiterzählen, solange es in derselben Richtung herumgeht
		const spinOn = spinning && turn * dir > 0, orbitOn = orbiting && along * dir > 0;
		if ( ! dir ) return;
		this.whirl = dir;
		if ( spinOn ) { this.spin += Math.abs( turn ); this.spinPath += car.speed * dt; if ( car.boost ) this.spinHot += Math.abs( turn ); }
		if ( orbitOn ) {

			this.orbit += Math.abs( along );
			this.orbitWide += Math.hypot( dx, dz ) * Math.abs( along );
			if ( car.boost ) this.orbitHot += Math.abs( along );
			const ahead = car.vx * Math.sin( car.yaw ) + car.vz * Math.cos( car.yaw );
			if ( ahead < 0 || Math.abs( car.slip ) > 0.3 ) this.orbitSlide += Math.abs( along );

		}

		if ( spinOn || orbitOn ) {

			this.spinGap = 0;
			if ( this.donuts || Math.max( this.spin, this.orbit ) > Math.PI ) { this.donutClock = Math.max( 0, this.donutClock - dt ); if ( this.combo > 1 ) this.timer = Math.max( this.timer, 2 ); }

		} else if ( ! ready || ( this.spinGap += dt ) > ( this.orbit > 1 ? STYLE.donutGap * 2 : STYLE.donutGap ) ) { this.endDonuts(); return; }

		if ( this.orbit >= full ) {

			// Eng heißt hier: im Mittel dicht am Felsen, gemessen an der Breite des Donuts
			const slid = this.orbitSlide / this.orbit >= STYLE.orbitSlide, radius = this.orbitWide / this.orbit, hot = this.orbitHot / this.orbit;
			this.spin = this.spinPath = this.spinHot = this.orbit = this.orbitSlide = this.orbitWide = this.orbitHot = 0;
			if ( slid ) this.countDonut( car, true, hot, radius, a.rock + 1, a.outer - 1 );

		} else if ( this.spin >= full && ( this.orbit < full * 0.55 || this.spin > full * 1.5 ) ) {   // sonst läuft gerade eine Felsenrunde

			const radius = this.spinPath / this.spin, hot = this.spinHot / this.spin;
			this.spin -= full; this.spinPath = radius * this.spin; this.spinHot = hot * this.spin;
			this.countDonut( car, false, hot, radius, ...STYLE.donutSpin );

		}

	}

	// hot: Anteil auf Nitro (0 bis 1); near, far: Radius für vollen und für keinen Bonus
	countDonut( car, rock, hot, radius, near, far ) {

		const tight = 1 + ( STYLE.donutTight - 1 ) * Math.min( 1, Math.max( 0, ( far - radius ) / ( far - near ) ) );
		const boost = 1 + ( STYLE.donutNitro - 1 ) * hot;
		const n = ++ this.donuts, gain = round( STYLE.donutPoints * ( 2 * n - 1 ) * ( rock ? STYLE.donutRock : 1 ) * tight * boost ) * this.combo;
		this.points += gain; this.donutSum += gain;
		car.nitro = Math.min( 1, car.nitro + 0.05 );
		this.on( 'donut', { n, gain, rock, radius, tight, hot, boost, clock: this.donutClock } );

	}

	clearDonuts() {

		// Üben: Uhr wieder voll, und je Platz bleibt nur die beste Serie der Runde stehen
		if ( this.practice ) {

			const top = this.placeBest.get( this.place ) || 0;
			this.points = Math.max( 0, this.points - Math.min( top, this.donutSum ) );
			this.placeBest.set( this.place, Math.max( top, this.donutSum ) );
			this.donutClock = STYLE.donutTime;

		}

		this.spin = this.spinPath = this.spinHot = this.orbit = this.orbitSlide = this.orbitWide = this.orbitHot = this.donuts = this.donutSum = this.spinGap = this.whirl = 0;

	}

	// Rundkurs: jede Runde zählt für sich
	newLap() { this.points = 0; this.traps.clear(); this.placeBest.clear(); }

	endDonuts() {

		const n = this.donuts, total = this.donutSum, over = this.donutClock <= 0, best = this.practice ? this.placeBest.get( this.place ) || 0 : 0;
		this.clearDonuts();
		if ( ! n ) return;
		this.on( 'donutEnd', { n, total, over, best } );
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 );
		this.timer = STYLE.comboTime;

	}

	// Quadratisch mit der Dauer, dazu Nitroanteil und Winkel, beide über den Drift gemittelt
	driftValue() { return STYLE.driftPoints * this.drift ** 2 * this.driftWide / this.drift * ( 1 + ( STYLE.driftNitro - 1 ) * this.driftBoost / this.drift ); }

	// progress: gefahrene Strecke; Belohnungen gibt es nur auf neuem Weg, nicht fürs Zurücksetzen
	step( car, progress, dt ) {

		const ratio = car.speed * KMH / TUNING.topSpeed, fresh = progress > this.best;
		if ( car.event ) this.lastYaw = null;
		if ( car.event === 'fall' ) { this.lose(); this.pay( 'Abgestürzt!', this.points * STYLE.fallCost, 'Bergungskosten' ); return; }
		if ( car.event === 'respawn' ) { this.lose(); return; }
		const scraping = this.contact( car, dt );
		this.donut( car, dt, scraping );

		// Sprung: zählt erst nach sauberer Landung auf der Straße
		if ( ! car.grounded && ! this.takeoff ) this.takeoff = { x: car.x, z: car.z, fresh };
		if ( car.grounded && this.takeoff ) {

			const t = this.takeoff, air = car.landed;
			this.takeoff = null;
			if ( air >= STYLE.minAir && t.fresh && car.where.road && ! car.falling ) {

				const far = Math.hypot( car.x - t.x, car.z - t.z );
				this.award( JUMPS.find( ( j ) => air >= j[ 0 ] )[ 1 ], 250 * air ** 1.6, Math.min( 0.4, 0.22 * air ), car, `${ air.toFixed( 1 ).replace( '.', ',' ) } s, ${ Math.round( far ) } m weit` );

			}

		}

		// Drift: Punkte wachsen mit dem Quadrat der Dauer, ein langer schlägt also viele kurze.
		// Erst beim Beenden gutgeschrieben: Wer vorher einschlägt, bekommt nichts.
		// Rückwärts rollen oder im Rückwärtsgang fahren ist kein Drift.
		const wide = car.sideways, across = Math.abs( car.skid ) > STYLE.driftSlip && ( wide < Math.PI / 2 || car.throttle >= 0 );
		const sliding = ! scraping && ! this.donuts && car.grounded && car.where.road && fresh && car.speed > STYLE.driftSpeed && across;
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

			const time = this.drift, value = this.driftValue(), hot = this.driftBoost, top = this.driftTop, factor = this.driftWide / time, sec = ( v ) => v.toFixed( 1 ).replace( '.', ',' );
			this.drift = this.driftBoost = this.driftWide = this.driftTop = this.gap = 0;
			if ( time > STYLE.driftMin ) this.award( ( hot >= 0.5 ? 'Nitro-' : '' ) + DRIFTS.find( ( d ) => time >= d[ 0 ] )[ 1 ], value, Math.min( 0.35, 0.02 * time ** 2 ), car, `${ sec( time ) } s quer${ hot >= 0.1 ? `, ${ sec( hot ) } s auf Nitro` : '' }, bis ${ Math.round( top ) }°${ factor >= 1.05 ? `, Winkel ×${ sec( factor ) }` : '' }`, time >= STYLE.driftCombo );

		}

		// Temporausch: läuft, solange das Auto schneller ist als sein Höchsttempo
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
			if ( rush > 0.4 ) this.award( 'Temporausch', rushPoints, Math.min( 0.2, rush * 0.07 ), car, `bis ${ Math.round( rushTop ) } km/h` );

		}

		// Blitzer: einmal pro Fahrt bzw. Runde
		const traps = car.track.traps, s = car.where.s;
		for ( let i = 0; i < traps.length; i ++ ) if ( car.where.road && ! this.traps.has( i ) && s >= traps[ i ].s && s < traps[ i ].s + 6 ) {

			this.traps.add( i );
			const kmh = Math.round( car.speed * KMH );
			this.on( 'trap', { i, kmh } );
			if ( ratio > 0.7 ) this.award( 'Geblitzt!', 100 + Math.max( 0, ratio - 0.8 ) * 1000, 0.08, car, `${ kmh } km/h` );

		}

		this.best = Math.max( this.best, progress );
		if ( this.timer > 0 && ! this.takeoff && ( this.timer -= dt ) <= 0 ) this.combo = 1;

	}

}
