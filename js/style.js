// Zuckerpunkte: belohnt Sprünge, hohes Tempo und Blitzerfotos.
// Jede Belohnung erhöht den Combo-Faktor und füllt etwas Nitro nach.
import { TUNING } from './setup.js';

export const STYLE = {
	minAir: 0.45,       // Sekunden Flugzeit, ab denen ein Sprung zählt
	rushFrom: 1.1,      // Temporausch ab diesem Vielfachen des Höchsttempos
	comboTime: 10,      // Sekunden, in denen die nächste Belohnung kommen muss
	comboMax: 6,
	crash: 4.5,         // Tempoverlust in m/s in einem Schritt, der die Combo beendet
};

const KMH = 9;
const JUMPS = [ [ 1.5, 'Mondflug' ], [ 1.15, 'Riesensatz' ], [ 0.8, 'Satter Sprung' ], [ 0, 'Hüpfer' ] ];
const round = ( v ) => Math.round( v / 10 ) * 10;

export class Style {

	// on( art, daten ): 'award' | 'rush' | 'rushEnd' | 'trap' | 'lost'
	constructor( on ) { this.on = on; this.reset(); }

	reset() { Object.assign( this, { points: 0, combo: 1, timer: 0, rush: 0, rushPoints: 0, rushTop: 0, best: - Infinity, speed: 0, traps: new Set(), takeoff: null } ); }

	award( name, base, nitro, car, detail ) {

		const gain = round( base ) * this.combo;
		this.points += gain;
		car.nitro = Math.min( 1, car.nitro + nitro );
		this.on( 'award', { name, gain, combo: this.combo, nitro, detail } );
		this.combo = Math.min( STYLE.comboMax, this.combo + 1 );
		this.timer = STYLE.comboTime;

	}

	lose() {

		if ( this.combo > 1 || this.rush ) this.on( 'lost' );
		this.combo = 1; this.timer = 0; this.rush = this.rushPoints = 0; this.takeoff = null;

	}

	// progress: gefahrene Strecke; Belohnungen gibt es nur auf neuem Weg, nicht fürs Zurücksetzen
	step( car, progress, dt ) {

		const drop = this.speed - car.speed, ratio = car.speed * KMH / TUNING.topSpeed, fresh = progress > this.best;
		this.speed = car.speed;
		if ( car.event === 'fall' || car.event === 'respawn' || drop > STYLE.crash ) { this.lose(); return; }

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

		// Temporausch: läuft, solange das Auto schneller ist als sein Höchsttempo
		if ( ratio > STYLE.rushFrom && fresh && car.where.road ) {

			this.rush += dt;
			this.rushTop = Math.max( this.rushTop, car.speed * KMH );
			this.rushPoints += ( 100 + ( ratio - STYLE.rushFrom ) * 1000 ) * dt;
			this.timer = Math.max( this.timer, STYLE.comboTime * 0.5 );
			if ( this.rush > 0.4 ) this.on( 'rush', { gain: round( this.rushPoints ) * this.combo, kmh: Math.round( car.speed * KMH ) } );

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
