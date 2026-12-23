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

	// on( art, daten ): 'award' | 'drift' | 'driftSecond' | 'rush' | 'rushEnd' | 'trap' | 'lost' | 'cost' | 'scrape'
	constructor( on ) { this.on = on; this.reset(); }

	reset() { Object.assign( this, { points: 0, combo: 1, timer: 0, rush: 0, rushPoints: 0, rushTop: 0, best: - Infinity, traps: new Set(), takeoff: null, drift: 0, driftBoost: 0, gap: 0, scrape: 0, scraped: 0, clean: 0, shock: 0, impact: null } ); }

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
		this.combo = 1; this.timer = 0; this.rush = this.rushPoints = 0; this.takeoff = null; this.drift = this.driftBoost = this.gap = 0;

	}

	// Strafe: Punkte abziehen, nie unter null
	pay( name, cost, detail = '' ) {

		cost = Math.min( this.points, round( cost ) );
		this.points -= cost;
		this.on( 'cost', { name, cost, detail } );

	}

	// Leitplanken und Schikanen. Rückgabe: schrammt das Auto gerade?
	contact( car, dt ) {

		const { rail, block } = car.touching;
		this.shock = Math.max( 0, this.shock - dt );

		// Aufprall: nach der ersten Berührung noch kurz messen, dann nach der größten Wucht strafen
		if ( ( rail || block ) && ! this.shock && ! this.impact && car.hit > ( block ? 3 : STYLE.crash ) ) this.impact = { left: 4, hit: 0, block: false };
		if ( this.impact ) {

			const m = this.impact;
			m.hit = Math.max( m.hit, car.hit ); m.block ||= block;
			if ( -- m.left > 0 ) return true;
			this.impact = null;
			this.shock = 0.8;
			this.lose();
			if ( m.block ) this.pay( 'Schikane gerammt!', 100 + 25 * m.hit, 'Combo weg' );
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

	// Quadratisch mit der Dauer, dazu der Nitroanteil
	driftValue() { return STYLE.driftPoints * this.drift ** 2 * ( 1 + ( STYLE.driftNitro - 1 ) * this.driftBoost / this.drift ); }

	// progress: gefahrene Strecke; Belohnungen gibt es nur auf neuem Weg, nicht fürs Zurücksetzen
	step( car, progress, dt ) {

		const ratio = car.speed * KMH / TUNING.topSpeed, fresh = progress > this.best;
		if ( car.event === 'fall' ) { this.lose(); this.pay( 'Abgestürzt!', this.points * STYLE.fallCost, 'Bergungskosten' ); return; }
		if ( car.event === 'respawn' ) { this.lose(); return; }
		const scraping = this.contact( car, dt );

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
		const sliding = ! scraping && car.grounded && car.where.road && fresh && car.speed > STYLE.driftSpeed && Math.abs( car.slip ) > STYLE.driftSlip;
		if ( sliding ) {

			const before = Math.floor( this.drift );
			this.drift += dt; this.gap = 0;
			if ( car.boost ) this.driftBoost += dt;
			if ( this.drift > STYLE.driftMin && this.combo > 1 ) this.timer = Math.max( this.timer, 2 );
			if ( this.drift > STYLE.driftMin ) this.on( 'drift', { time: this.drift, gain: round( this.driftValue() ) * this.combo, boost: car.boost } );
			if ( Math.floor( this.drift ) > before && this.drift > STYLE.driftMin ) this.on( 'driftSecond', { second: Math.floor( this.drift ) } );

		} else if ( this.drift && ( this.gap += dt ) > STYLE.driftGrace ) {

			const time = this.drift, value = this.driftValue(), hot = this.driftBoost, sec = ( v ) => v.toFixed( 1 ).replace( '.', ',' );
			this.drift = this.driftBoost = this.gap = 0;
			if ( time > STYLE.driftMin ) this.award( ( hot >= 0.5 ? 'Nitro-' : '' ) + DRIFTS.find( ( d ) => time >= d[ 0 ] )[ 1 ], value, Math.min( 0.35, 0.02 * time ** 2 ), car, `${ sec( time ) } s quer${ hot >= 0.1 ? `, ${ sec( hot ) } s auf Nitro` : '' }`, time >= STYLE.driftCombo );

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
