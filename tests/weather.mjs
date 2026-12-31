// Weather: which track offers what and what is remembered, and every vehicle through rain and snow without a fall, with a medal within reach
import { TRACKS } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { VEHICLES } from '../js/cars.js';
import { setupValues } from '../js/setup.js';
import { drive } from '../js/driver.js';
import { LEVELS, manner } from '../js/race.js';
import { readKey } from '../js/scores.js';
import { Forecast, SNOWPAR, skies } from '../js/weather.js';

export function forecastTest(check) {

	const book = (data = {}) => ({ data, get: (k) => data[k] ?? null, set(k, v) { data[k] = v; } }), sky = (f, id) => f.of(id, TRACKS[id]), set = (f, id, kind) => f.set(id, TRACKS[id], kind);
	const none = ['puderpiste', 'zuckerdose', 'fahrschule', 'gymkhana', 'kringelschule', 'butterkeks'].filter((id) => skies(TRACKS[id]).includes('snow'));
	check(!none.length, `Snow does not belong on ${none}`);
	check(`${skies(TRACKS.eisgipfel)}|${skies(TRACKS.zuckerschleife)}` === 'dry,rain,snow|dry,rain,snow', 'Weather: wrong choice on Ice Peak or Sugar Loop');

	const f = new Forecast(book());
	check(sky(f, 'eisgipfel') === 'dry' && sky(f, 'karamellgewitter') === 'rain', 'Weather: not as built on the first visit');
	set(f, 'eisgipfel', 'rain');
	check(Object.keys(TRACKS).every((id) => sky(f, id) === (TRACKS[id].school ? 'dry' : 'rain')), 'Weather: rain belongs everywhere but into the tutorial');
	set(f, 'butterkeks', 'snow');
	check(sky(f, 'eisgipfel') === 'rain', 'Weather: took a choice the track does not have');
	set(f, 'karamellgewitter', 'snow'); set(f, 'zuckerschleife', 'dry');
	check(sky(f, 'karamellgewitter') === 'snow' && sky(f, 'eisgipfel') === 'dry', 'Weather: Toffee Thunder does not keep its own');
	const old = new Forecast(book({ rain: '1', 'rain.karamellgewitter': '0' }));
	check(sky(old, 'eisgipfel') === 'rain' && sky(old, 'karamellgewitter') === 'dry', 'Weather: the old switches are forgotten');
	const key = readKey('best.eisgipfel.1.ram.night.snow', Object.keys(VEHICLES));
	check(key.snow && key.night && key.vehicle === 'ram' && key.setup === 'original', 'Weather: highscores do not understand snow');

}

// Rain on Ice Peak and in Toffee Thunder has a test of its own in testfahrt.mjs. Stunt tracks have no laps
export function skyTest(id, track, check, share) { if (track.def.stunt) return; for (const kind of ['rain', 'snow']) if (skies(track.def).includes(kind) && (kind === 'snow' || id !== 'eisgipfel' && track.def.rain !== 'on')) through(kind, id, track, check, share); }

function through(kind, id, track, check, share) {

	const { def } = track, ids = Object.keys(VEHICLES), snow = kind === 'snow';
	const goal = track.open ? track.finishS - track.startS : track.length;
	const run = (vid, how) => {

		const car = Object.assign(new Car(track, setupValues(VEHICLES[vid].set, 'original'), VEHICLES[vid].hull), { route: track.branches.map(() => false) });
		car.wet = !snow; car.snowy = snow || !!def.snow;
		let time = 0, falls = 0, done = -6, last = track.progress(car.where.s);
		while (done < goal && time < 400) {

			car.step(drive(car, how));
			const s = track.progress(car.where.s);
			let d = s - last;
			if (!track.open && Math.abs(d) > track.length / 2) d -= Math.sign(d) * track.length;
			done += d; last = s;
			if (done > 0) time += STEP;
			if (car.event === 'fall') falls++;

		}
		return { time, falls };

	};
	const times = [];
	ids.forEach((vid, i) => {

		if (!share.has('laps', i, ids.length)) return;
		const { time, falls } = run(vid, { courage: 10 }), most = def.medals[2] * VEHICLES[vid].par * (def.rain === 'on' ? 1 : snow ? SNOWPAR[vid] ?? SNOWPAR.usual : VEHICLES[vid].wetPar);
		times.push(`${vid} ${time.toFixed(0)}`);
		check(time < 400 && !falls, `${vid} does not make it through the ${kind} on ${id}: ${time.toFixed(1)} s, ${falls} falls`);
		check(time < most, `${vid} wins no medal in the ${kind} on ${id}: ${time.toFixed(1)} s, bronze ${most.toFixed(1)}`);
		// Where it snows in multiplayer as well, the computer has to cope at its best
		if (def.rain === 'on') for (const level of LEVELS.filter((l) => l.trained)) { const r = run(vid, manner(track, vid, level)); check(!r.falls && r.time < 400, `${vid} falls off in the snow on ${id} on level ${level.name}`); }

	});
	if (times.length) console.log(`\n${def.name} in the ${kind}, s: ${times.join(', ')}`);

}
