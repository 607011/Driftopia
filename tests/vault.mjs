// Ice Peak: on nitro the Meringue S clears all three blocks of the first chicane in one jump (the user's wish), with both
// kinds of physics; without nitro it does not. Called by testfahrt.mjs
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { REAL } from '../js/specs.js';
import { VEHICLES } from '../js/cars.js';

export function vaultTest(check) {

	const track = buildTrack(TRACKS.eisgipfel), lip = track.features.find((f) => f.type === 'ramp').s1, [, , last] = track.blocks;
	// Straight on, full throttle, nitro `from` m after the start. Returns m beyond the last block where it lands, or null
	const jump = (id, real, from) => {

		const car = new Car(track, setupValues(VEHICLES[id].set, 'original'), VEHICLES[id].hull);
		if (real) car.mount(REAL[id]);
		car.begin();
		const start = car.where.s;
		for (let t = 0; t < 12; t += STEP) {

			car.step({ x: 0, z: 1, nitro: car.where.s - start >= from });
			if (car.touching.block || car.falling) return null;
			if (car.where.s > lip + 2 && car.grounded) return car.where.s > last.s ? car.where.s - last.s : null;

		}
		return null;

	};
	const all = [0, 10, 20, 30, 40], far = (id, real) => all.map((from) => jump(id, real, from)).filter((d) => d !== null);
	const simple = far('stromer', false), real = far('stromer', true);
	check(simple.length >= 4, `Ice Peak: the Meringue S clears the first chicane in ${simple.length} of ${all.length} tries only`);
	check(real.length > 0, 'Ice Peak: with realistic physics the Meringue S never clears the first chicane');
	check(jump('stromer', false, Infinity) === null, 'Ice Peak: the Meringue S clears the first chicane without nitro');
	const others = Object.keys(VEHICLES).filter((id) => id !== 'stromer' && far(id, false).length);
	console.log(`  first chicane in one jump: Meringue S ${simple.length} of ${all.length} tries, realistic ${real.length}; also ${others.join(', ')}`);

}
