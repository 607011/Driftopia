// False trails (decoy.js), called by testfahrt.mjs for all cities: patrol cars close by follow tyre marks in a column,
// those that end up at the end of a false trail pay, and a car really can lay one.
import { TRACKS, buildTrack } from '../js/track.js';
import { Car, STEP } from '../js/car.js';
import { setupValues, Suspension } from '../js/setup.js';
import { VEHICLES } from '../js/cars.js';
import { HUNT, Hunt } from '../js/hunt.js';
import { DECOY } from '../js/decoy.js';
import { SAY } from '../js/quips.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function decoyTest(id, check) {

	const track = buildTrack(TRACKS[id]), city = track.city.open();
	let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
	const chase = () => {

		const car = new Car(track, setupValues(VEHICLES.buggy.set, 'original'), VEHICLES.buggy.hull), paid = [];
		car.begin();
		const hunt = new Hunt(track, { car, springs: new Suspension(), vehicle: 'buggy' }, (kind, d) => { if (kind === 'fooled') paid.push(d); }, rnd);
		hunt.idle = () => {};   // no calls from passers-by
		hunt.hover = () => {};
		return { car, hunt, paid };

	};
	const { net } = chase().hunt;

	// Straight dead ends, 70 m long, and a place out of sight from there
	const ends = [];
	for (const e of net.town) {

		if (e.out.length !== 1 || ends.some((o) => gap(o.e, e) < 60)) continue;
		for (let i = 0; i < 16; i ++) {

			const yaw = i * Math.PI / 8, a = { x: e.x - Math.sin(yaw) * 70, z: e.z - Math.cos(yaw) * 70 };
			if (net.clear(a.x, a.z, e.x, e.z, 1.4)) { ends.push({ e, a, yaw }); break; }

		}

	}

	check(ends.length > 2, `${id}: only ${ends.length} dead ends for a false trail`);

	// So many patrol cars at the beginning of a trail, the car put elsewhere. ahead: where the marks point, as if it had just driven on
	const follow = (hunt, car, { e, a, yaw }, n, ahead = false) => {

		const sx = Math.sin(yaw), cz = Math.cos(yaw);
		hunt.running = true; hunt.clock = HUNT.start; hunt.sent = 99; hunt.spots = () => false;
		hunt.learn(a.x, a.z, sx, cz, hunt.clock, 0);
		for (let d = 0; d <= 70; d += 2) hunt.trail.push({ x: a.x + sx * d, z: a.z + cz * d, dx: sx * 9, dz: cz * 9, at: hunt.clock + 0.1 + d * 0.05, laid: 0 });
		const d = ahead ? 110 : 20;
		car.put({ x: a.x + sx * d, y: 0, z: a.z + cz * d, yaw, s: 0 });
		hunt.cops.slice(0, n).forEach((c, i) => { c.here = true; c.nr = i; c.car.gone = false; c.car.put({ x: a.x - sx * 7 * i, y: 0, z: a.z - cz * 7 * i, yaw, s: 0 }); c.springs.reset(); c.pilot.reset(); });
		hunt.decoys.judge(hunt.trail, car);
		car.put({ x: car.x, y: -50, z: car.z, yaw, s: 0 }); car.step = () => {};   // out of their way
		const mark = hunt.trail.at(-1);
		for (let t = 0; t < 20; t += STEP) { hunt.ticks ++; hunt.clock += STEP; hunt.watch(); hunt.out.forEach((c) => { c.car.step(c.pilot.steer(hunt.aim(c, c.i))); hunt.fall(c); }); }
		return mark;

	};
	const counts = [];
	for (const end of ends.slice(0, 6)) {

		const one = chase(); follow(one.hunt, one.car, end, 4);
		counts.push(one.paid.length);
		check(one.paid.every((p, i) => p.n === i + 1 && p.points === DECOY.points * (i + 1)), `${id}: false trail pays ${one.paid.map((p) => p.points).join()}`);
		const on = chase(); follow(on.hunt, on.car, end, 4, true);
		check(!on.paid.length, `${id}: whoever just drives on is paid for a false trail`);

	}

	check(counts.filter((n) => n > 1).length >= counts.length / 2, `${id}: patrol cars that fall for a false trail: ${counts}`);

	// The same dead end wears off until another one was used
	const { decoys } = chase().hunt, far = { x: 1e4, z: 0 }, pay = (x) => decoys.fool({ x, z: 0, decoy: true }, 1, far).points;
	check([pay(0), pay(5), pay(500), pay(0)].join() === [1, 0.5, 1, 1].map((k) => k * DECOY.points).join(), `${id}: dead ends do not wear off as they should`);

	// Can it be done? In at speed, full brakes, back out without any marks
	let done = 0, wide = 0;
	for (const { a, yaw } of ends) {

		const { car, hunt } = chase();
		car.put({ x: a.x, y: 0, z: a.z, yaw, s: 0 });
		const at = () => (car.x - a.x) * Math.sin(yaw) + (car.z - a.z) * Math.cos(yaw);
		const go = (x, z) => { car.step({ x, z, nitro: false }); hunt.clock += STEP; hunt.watch(); };
		for (let t = 0; t < 8 && at() < 42; t += STEP) go(0, 1);
		for (let t = 0; t < 4 && car.speed > 0.5; t += STEP) go(0, -1);
		const mark = hunt.trail.at(-1);
		for (let t = 0; t < 12 && mark && gap(mark, car) < DECOY.back + 2; t += STEP) go(0, -0.5);
		if (!mark) continue;
		wide ++;
		if (mark.decoy && hunt.trail.at(-1) === mark) done ++;

	}

	check(done > 0, `${id}: nobody can lay a false trail`);
	check(SAY.fooled, 'The talking screen says nothing about false trails');
	console.log(`  ${ends.length} straight dead ends, patrol cars of four fooled there: ${counts.join(', ')}; laid for real in ${done} of ${wide}`);

}
