// Ice Peak: on nitro the Meringue S clears all three blocks of the first and of the third chicane in one jump (the user's wish),
// with both kinds of physics; without nitro not the first one. Called by testfahrt.mjs
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { REAL } from '../js/specs.js';
import { VEHICLES } from '../js/cars.js';
import { drive } from '../js/driver.js';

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
	// The third: arrives like the computer drivers, nitro `on` m before the lip, brakes as soon as it is down and has to get round the hairpin
	const ramp = track.features.filter((f) => f.type === 'ramp')[1].s1, [first, , end] = track.blocks.slice(6);
	let bend = end.s;
	while (Math.abs(track.turnAt(bend)) < 0.03) bend ++;
	const leap = (real, on) => {

		const car = new Car(track, setupValues(VEHICLES.stromer.set, 'original'), VEHICLES.stromer.hull);
		if (real) car.mount(REAL.stromer);
		car.begin(); car.placeAt(first.s - 260, 0);
		let down = false;
		for (let t = 0; t < 30; t += STEP) {

			const { s } = car.where, d = drive(car, { nitro: false }), nitro = s > ramp - on;
			if (down) car.step(car.speed * 9 > 110 && s < bend + 4 ? { x: d.x, z: -1 } : d);
			else car.step(s > ramp - 30 ? { x: d.x * 0.3, z: 1, nitro } : { ...d, nitro });
			if (car.touching.block || car.falling || car.event) return false;
			if (!down && s > ramp + 3 && car.grounded) { if (s < end.s) return false; down = true; }
			if (s > bend + 60) return true;

		}
		return false;

	};
	const [soft, hard] = [false, true].map((real) => [30, 45, 60, 75, 90].filter((on) => leap(real, on)));
	check(soft.length >= 3, `Ice Peak: the Meringue S clears the third chicane in ${soft.length} of 5 tries only`);
	check(hard.length > 0, 'Ice Peak: with realistic physics the Meringue S never clears the third chicane');
	console.log(`  third chicane and round the hairpin: nitro ${soft.join(', ')} m before the lip, realistic ${hard.join(', ')}`);
	const others = Object.keys(VEHICLES).filter((id) => id !== 'stromer' && far(id, false).length);
	console.log(`  first chicane in one jump: Meringue S ${simple.length} of ${all.length} tries, realistic ${real.length}; also ${others.join(', ')}`);

}
