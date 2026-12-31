// Models are kept and used again: after a drive freshen has to put them back to how they were built

import { VEHICLES, buildCar, buildGhost, freshen } from '../js/cars.js';

const look = (c) => { const all = []; c.root.traverse((o) => all.push(...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.visible, ...o.material?.color?.toArray() || [], ...o.material?.emissive?.toArray() || [], o.material?.emissiveIntensity, o.material?.opacity)); return all.join(); };

export function modelTest(check) {

	for (const id in VEHICLES) for (const build of [buildCar, buildGhost]) {

		const c = build(id), before = look(c), fresh = freshen(c);
		c.root.traverse((o) => { o.position.x += 1; o.rotation.y += 0.5; o.scale.y *= 2; o.visible = false; o.material?.color?.set('#123456'); o.material?.emissive?.set('#ffffff'); });
		check(look(c) !== before, `${id}: nothing has changed`);
		fresh();
		check(look(c) === before, `${id}: does not look like new after a drive`);

	}

}
