// Tyre marks in the chase: patrol cars close by follow them one behind the other, as in the films, and whoever lays them
// into a dead end and rolls back without leaving any gets points for every patrol car that falls for it (both the
// user's ideas). hunt.js asks for the places in the column and reports who has arrived. Without graphics.
import { Fade } from './stunt.js';

export const DECOY = {
	convoy: [ 5, 110 ],   // so many patrol cars at most follow a trail, from up to so many m away. All others cut off the way
	space: 8,             // m between them
	there: 10,            // m, that close to its place at the end of the trail a patrol car has fallen for it
	back: 30,             // m the car has to be back from the end, without any marks in between, until the trail is a false one
	turn: 0.5,            // and how far back: 0 is off to the side, 1 straight back
	points: 1000,         // for the first one on a trail, twice as much for the second, and so on
	same: 40,             // m, ends closer together than that count as the same dead end, it wears off until another one was used
};

const gap = ( a, b ) => Math.hypot( a.x - b.x, a.z - b.z );

export class Decoys {

	constructor() { this.reset(); }

	reset() { this.fade = new Fade(); this.ends = []; this.judged = null; }

	// Once per step: did the car turn back where the marks end? Then the last one of them is a decoy
	judge(trail, car) {

		const m = trail.at(-1);
		if (!m || m === this.judged) return;
		const d = gap(m, car);
		if (car.falling) { this.judged = m; return; }   // put back somewhere else, that is no trick
		if (d < DECOY.back) return;
		this.judged = m;
		m.decoy = (car.x - m.x) * m.dx + (car.z - m.z) * m.dz < -DECOY.turn * d * Math.hypot(m.dx, m.dz);

	}

	// The place for number n of the column, as long as mark m is the freshest one they have found
	place(trail, m, n) {

		let i = trail.indexOf(m), left = n * DECOY.space, p = m;
		for (; i > 0 && left > 0; i --) { const q = trail[i - 1], d = gap(p, q); if (d > 15) break; left -= d; p = q; }   // no further than these marks go
		return p;

	}

	// Patrol car c has reached the end of a trail. Returns { points, n } if that was a false one: n is how many it has fooled so far
	fool(m, c, car) {

		if (!m.decoy || gap(m, car) < DECOY.back || m.fooled?.has(c)) return null;
		if (!m.fooled) {

			let end = this.ends.find((e) => gap(e, m) < DECOY.same);
			if (!end) this.ends.push(end = { x: m.x, z: m.z });
			m.fooled = new Set(); m.worth = this.fade.again(end);

		}

		m.fooled.add(c);
		return { points: Math.round(DECOY.points * m.fooled.size * m.worth), n: m.fooled.size };

	}

}
