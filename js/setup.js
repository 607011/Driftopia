// Abstimmung des Autos: Regler, Voreinstellungen und Federung.
// Fahrzeuge (cars.js) überschreiben die Grundwerte.
export const TUNING = {
	topSpeed: 180,      // km/h in der Ebene
	accel: 1.5,         // wie schnell der Motor auf das Gas anspricht
	brake: 8,           // wie schnell der Antrieb beim Bremsen wegfällt
	brakeForce: 6,      // Bremskraft in m/s² bei voll getretenem Pedal
	steer: 2.7,         // Lenkrate
	steerResponse: 5,
	grip: 4,            // höher = weniger Rutschen, Höchsttempo bleibt gleich
	friction: 5,        // Haftgrenze des Reifens; ab etwa 1 spürbar, darunter Eis
	downforce: 0,       // Anpressdruck in m/s² bei 180 km/h, wächst quadratisch
	gravity: 1.5,       // niedriger = weitere Sprünge
	airSteer: 0.45,     // Lenkwirkung in der Luft
	nitroSpeed: 1.32,   // Faktor auf die Höchstgeschwindigkeit
	nitroPush: 9,       // Schub in m/s²
	nitroTime: 2.4,     // Sekunden mit vollem Tank
	nitroRefill: 16,    // Sekunden bis voll, einfach so
	nitroDrift: 5,      // Sekunden bis voll beim Rutschen
	hillDrag: 1.3,      // zusätzliche Bremswirkung von Steigungen
	fallTime: 1.6,      // Sekunden vom Absturz bis zum Zurücksetzen
	springRate: 2.6,    // Federhärte als Eigenfrequenz in Hz
	springDamping: 0.35, // 0 = schwingt ewig, 1 = gar nicht
};

const BASE = { ...TUNING };

export const PRESETS = {
	original: { name: 'Serie', set: {} },
	grip: { name: 'Grip', set: { grip: 7.5, friction: 2.5, downforce: 14, steer: 2.5, brakeForce: 9, springRate: 4.6, springDamping: 0.6 } },
	drift: { name: 'Drift', set: { grip: 2.9, steer: 3.1, accel: 1.8, springRate: 1.9, springDamping: 0.25 } },
	eis: { name: 'Eis', set: { grip: 2.6, friction: 1.4, downforce: 2, steer: 2.5, brakeForce: 2, hillDrag: 0.1, springRate: 2.2 } },
};

// Fahrzeugwerte, darauf die Voreinstellung im Verhältnis zum Grundwert
export function setupValues( vehicleSet, preset ) {

	const v = { ...BASE, ...vehicleSet };
	for ( const [ k, x ] of Object.entries( PRESETS[ preset ].set ) ) v[ k ] = BASE[ k ] ? v[ k ] * x / BASE[ k ] : v[ k ] + x;
	for ( const [ k, , min, max ] of SLIDERS ) v[ k ] = Math.min( max, Math.max( min, v[ k ] ) );
	return v;

}

// Regler der Werkstatt: [ Schlüssel, Name, min, max, Schritt, Einheit ]
export const SLIDERS = [
	[ 'topSpeed', 'Höchsttempo', 100, 300, 5, ' km/h' ],
	[ 'accel', 'Beschleunigung', 0.6, 3, 0.1, '' ],
	[ 'brakeForce', 'Bremskraft', 0, 15, 0.5, '' ],
	[ 'steer', 'Lenkung', 1.5, 4.5, 0.1, '' ],
	[ 'grip', 'Grip', 2, 10, 0.1, '' ],
	[ 'friction', 'Reibung', 0.6, 5, 0.05, '' ],
	[ 'downforce', 'Abtrieb', 0, 25, 1, '' ],
	[ 'gravity', 'Schwerkraft', 0.6, 3, 0.1, '' ],
	[ 'nitroPush', 'Nitroschub', 0, 25, 1, '' ],
	[ 'springRate', 'Federhärte', 1, 7, 0.1, ' Hz' ],
	[ 'springDamping', 'Dämpfung', 0.05, 1.2, 0.05, '' ],
];

// Sichtbare Federung: drei gedämpfte Federn für Einfedern, Nicken und Wanken,
// angeregt von den echten Beschleunigungen des Autos. Rein optisch.
const clamp = ( v, m ) => Math.min( m, Math.max( - m, v ) );

export class Suspension {

	constructor() { this.reset(); }

	reset() { Object.assign( this, { y: 0, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, along: 0, side: 0, up: 0, last: null } ); }

	step( car, dt ) {

		const sin = Math.sin( car.yaw ), cos = Math.cos( car.yaw ), l = this.last;
		this.last = [ car.vx, car.vy, car.vz ];
		if ( ! l ) return;

		// Beschleunigungen im Fahrzeugsystem, geglättet
		const ax = ( car.vx - l[ 0 ] ) / dt, ay = ( car.vy - l[ 1 ] ) / dt, az = ( car.vz - l[ 2 ] ) / dt, k = 1 - Math.exp( - 14 * dt );
		this.along += ( clamp( ax * sin + az * cos, 30 ) - this.along ) * k;
		this.side += ( clamp( - ax * cos + az * sin, 30 ) - this.side ) * k;   // rechts positiv
		this.up += ( ( car.grounded ? clamp( ay, 25 ) : - 12 ) - this.up ) * k;
		if ( car.landed ) this.vy -= Math.min( 2.4, 1 + car.landed * 1.6 );

		const T = car.tuning, w = Math.PI * 2 * T.springRate, d = 2 * T.springDamping * w;
		const spring = ( x, v, force, limit ) => {

			v += ( - w * w * x - d * v + force ) * dt;
			x += v * dt;
			if ( Math.abs( x ) > limit ) { x = clamp( x, limit ); v *= - 0.2; }   // Anschlag
			return [ x, v ];

		};

		[ this.y, this.vy ] = spring( this.y, this.vy, - this.up * 0.9, 0.17 );
		[ this.pitch, this.vp ] = spring( this.pitch, this.vp, - this.along * 1.7, 0.16 );
		[ this.roll, this.vr ] = spring( this.roll, this.vr, - this.side * 1.9, 0.2 );

	}

}
