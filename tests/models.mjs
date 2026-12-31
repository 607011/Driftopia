// Models are kept and used again: after a drive freshen has to put them back to how they were built

import { RIDER } from '../js/riders.js';
import { VEHICLES, buildCar, buildGhost, freshen } from '../js/cars.js';

const look = (c) => { const all = []; c.root.traverse((o) => all.push(...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.visible, ...o.material?.color?.toArray() || [], ...o.material?.emissive?.toArray() || [], o.material?.emissiveIntensity, o.material?.opacity)); return all.join(); };

export function modelTest(check) {

	// Hands stay on the steering wheel however far it is turned, the arms neither stretch nor come off
	const { rider } = buildCar('cabrio'), long = RIDER.arm[0] + RIDER.arm[1];
	for (let s = -1; s <= 1; s += 0.1) {

		rider.steer = s; rider.place(null, 0);
		for (const a of rider.arms) {

			const grip = a.fist.position.distanceTo(rider.helm.position), far = a.fist.position.distanceTo(a.from);
			check(Math.abs(grip - rider.grip) < 0.012 && far < long, `cabrio: a hand has let go of the wheel: ${grip.toFixed(3)}, ${far.toFixed(3)}`);
			check(Math.abs(a.elbow.position.distanceTo(a.fist.position) - RIDER.arm[1]) < 0.002, 'cabrio: an arm has come apart');

		}

	}

	for (const id in VEHICLES) for (const build of [buildCar, buildGhost]) {

		const c = build(id), before = look(c), fresh = freshen(c);
		c.root.traverse((o) => { o.position.x += 1; o.rotation.y += 0.5; o.scale.y *= 2; o.visible = false; o.material?.color?.set('#123456'); o.material?.emissive?.set('#ffffff'); });
		check(look(c) !== before, `${id}: nothing has changed`);
		fresh();
		check(look(c) === before, `${id}: does not look like new after a drive`);

	}

}
