// Who sits in the open cars, so far the lady in the Vanilla Cabriolet (the user's idea and wish): like a toy, a large head and
// hardly a face. Her hands stay on the steering wheel, she looks where she steers, her head sways with the load of the
// springs, the ends of her scarf flutter in the wind. Display only; the driver's view hides her with the car
import * as THREE from 'three';

export const RIDER = {
	turn: 0.85, look: 0.45,        // rad at full lock: steering wheel, head
	nod: [0.35, 0.6],              // share of the swing of the loose load (WOBBLE.cone): along, across
	ease: 9,                       // how quickly she steers (per s)
	arm: [0.165, 0.165],           // m, upper arm and forearm
	wind: 26,                      // m/s from which the ends of the scarf fly level
	hang: -1.05, fly: 0.12,        // rad, their lean when standing and at that speed
	flap: 0.3, beat: [7, 24],      // rad, how far they flutter, and how fast (rad/s), standing and at that speed
};

// Colours of the lady, in the style of the films of the sixties (the user's wish): dark brown hair pinned up, a raspberry scarf with white dots, white sunglasses and gloves, a mint green dress
export const LADY = { skin: '#f3c39d', hair: '#3a2016', scarf: '#e0215f', dots: '#ffffff', dress: '#3fc9b0', gloves: '#fffaf0', frame: '#ffffff', lens: '#2a1a3a', liner: '#17121a', lips: '#d8203a' };

const UP = new THREE.Vector3(0, 1, 0), hand = new THREE.Vector3(), way = new THREE.Vector3(), bend = new THREE.Vector3();

export class Rider {

	// k: the kit of the car (cars.js). seat: [x, y, z] of the hips, helm: the steering wheel, which turns around its own z, grip: its radius
	constructor(k, [x, y, z], helm, grip, look = LADY) {

		const { add, ball, bundle, body } = k, group = (px, py, pz, parent) => { const g = new THREE.Group(); g.position.set(px, py, pz); parent.add(g); return g; };
		Object.assign(this, { helm, grip, steer: 0, time: 0, arms: [], tails: [] });
		const me = this.root = group(x, y, z, body);
		// Dress, neck, pearls
		const waist = add(new THREE.CylinderGeometry(0.085, 0.1, 0.22, 9), look.dress, 0, 0.1, 0.02, me); waist.scale.z = 0.75; waist.rotation.x = -0.16;
		const chest = add(new THREE.CapsuleGeometry(0.062, 0.105, 3, 9).rotateZ(Math.PI / 2), look.dress, 0, 0.215, -0.002, me); chest.scale.y = 0.95;
		add(new THREE.CylinderGeometry(0.035, 0.042, 0.11, 8), look.skin, 0, 0.29, -0.015, me);
		bundle(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2; return new THREE.IcosahedronGeometry(0.0105, 0).translate(Math.cos(a) * 0.056, 0.277 + Math.cos(a - Math.PI / 2) * -0.008, -0.012 + Math.sin(a) * 0.056); }), look.dots, me);
		const lap = add(new THREE.CapsuleGeometry(0.075, 0.16, 3, 8).rotateX(Math.PI / 2), look.dress, 0, 0.005, 0.1, me); lap.scale.x = 1.5;

		// The head turns around the top of the neck
		const head = this.head = group(0, 0.33, -0.015, me), r = 0.122, H = 0.09;
		ball(r, 0, H, 0, look.skin, 1.06, head);
		ball(0.015, 0, H - 0.018, r + 0.002, look.skin, 1, head);
		const lips = ball(0.021, 0, H - 0.062, r * 0.88, look.lips, 0.55, head); lips.scale.z = 0.5;
		// The scarf leaves the face free: a sphere without its cap, that looks forwards and a little down
		const tilt = 0.24, cap = r + 0.014, open = 0.98, turn = new THREE.Matrix4().makeRotationX(Math.PI / 2 + tilt), squeeze = new THREE.Matrix4().makeScale(1, 1.08, 1);
		const scarf = add(new THREE.SphereGeometry(cap, 16, 9, 0, Math.PI * 2, open, Math.PI - open).applyMatrix4(turn).applyMatrix4(squeeze), look.scarf, 0, H, 0, head);
		scarf.material.side = THREE.DoubleSide;
		// Dots all over it, spread like the seeds of a sunflower
		const dots = [], n = 46;
		for (let i = 0; i < n; i++) {

			const c = 1 - (i + 0.5) / n * 2, a = i * 2.39996;
			if (Math.acos(c) < open + 0.16) continue;
			way.set(Math.sqrt(1 - c * c) * Math.cos(a), c, Math.sqrt(1 - c * c) * Math.sin(a)).applyMatrix4(turn);
			dots.push(new THREE.CircleGeometry(0.0125, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(bend.set(0, 0, 1), way)).translate(way.x * (cap + 0.0015), way.y * (cap + 0.0015), way.z * (cap + 0.0015)).applyMatrix4(squeeze));

		}
		const spots = bundle(dots, look.dots, head); spots.position.y = H; spots.castShadow = false;
		// Hair pinned up below the scarf, a wave of it above the forehead
		const bun = ball(0.09, 0, H + 0.075, -0.062, look.scarf, 0.85, head); bun.scale.x = 1.05;
		const wave = [[0.092, 0.03, 0.058, 0.022], [0.082, 0.066, 0.07, 0.027], [0.054, 0.092, 0.078, 0.031], [0.018, 0.102, 0.078, 0.033], [-0.02, 0.098, 0.08, 0.031], [-0.054, 0.082, 0.079, 0.028], [-0.08, 0.056, 0.072, 0.024], [-0.093, 0.025, 0.06, 0.02]];
		bundle(wave.map(([px, py, pz, w]) => new THREE.IcosahedronGeometry(w, 1).scale(1.25, 0.9, 0.9).translate(px, H + py, pz)), look.hair, head);
		// Sunglasses, large and pointed outwards
		for (const s of [-1, 1]) {

			const eye = group(s * 0.05, H + 0.018, r * 0.93, head); eye.rotation.y = s * 0.36;
			const rim = add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 12).rotateX(Math.PI / 2), look.frame, 0, 0, 0, eye); rim.scale.y = 0.86;
			const line = add(new THREE.ConeGeometry(0.0075, 0.032, 4), look.liner, s * 0.056, 0.003, -0.014, eye); line.rotation.z = -s * 1.15;   // eyeliner, all there is to see of it
			const glass = k.gloss(add(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 12).rotateX(Math.PI / 2), look.lens, 0, 0, 0.002, eye), '#ffffff', 40); glass.scale.y = 0.84;
			const wing = add(new THREE.ConeGeometry(0.018, 0.045, 5), look.frame, s * 0.043, 0.027, -0.002, eye); wing.rotation.z = -s * 0.95;

		}
		add(new THREE.BoxGeometry(0.03, 0.01, 0.012), look.frame, 0, H + 0.024, r + 0.004, head);
		// The knot in the nape and its two ends, each a chain of three pieces that get narrower
		ball(0.028, 0, H - 0.068, -cap * 0.9, look.scarf, 0.85, head);
		for (const s of [-1, 1]) {

			let on = group(s * 0.012, H - 0.068, -cap * 0.95, head);
			for (let i = 0; i < 3; i++) {

				const w = [0.04, 0.068, 0.05][i], v = [0.068, 0.05, 0.006][i], l = 0.085, shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [v / 2, l], [-v / 2, l]].map((p) => new THREE.Vector2(...p)));
				const flat = add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), look.scarf, 0, 0, 0, on); flat.material.side = THREE.DoubleSide;
				if (i < 2) { const dot = add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.003, 7), look.dots, 0, 0, -l * 0.55, on); dot.castShadow = false; }
				this.tails.push({ g: on, i, s });
				if (i < 2) on = group(0, 0, -l, on);

			}

		}

		// Arms: sleeve and forearm in a glove, from the shoulder to a hand on the wheel
		for (const s of [-1, 1]) {

			const [up, low] = RIDER.arm, limb = (r0, r1, l, color) => add(new THREE.CylinderGeometry(r1, r0, l, 7).translate(0, l / 2, 0), color, 0, 0, 0, body);
			ball(0.043, x + s * 0.1, y + 0.215, z - 0.002, look.dress);
			this.arms.push({ s, from: new THREE.Vector3(x + s * 0.105, y + 0.212, z), up: limb(0.036, 0.029, up, look.dress), low: limb(0.026, 0.021, low, look.gloves), elbow: ball(0.03, 0, 0, 0, look.dress), fist: ball(0.03, 0, 0, 0, look.gloves) });

		}
		this.rest();

	}

	// As built: at a standstill, wheels straight
	rest() { this.steer = 0; this.time = 0; this.place(null, 0); }

	// steer: 1 is full lock to the right, load: the loose load of the springs, speed in m/s
	step(steer, load, speed, dt) {

		this.steer += (steer - this.steer) * (1 - Math.exp(-RIDER.ease * dt));
		const wind = Math.min(1, speed / RIDER.wind);
		this.time = (this.time + dt * (RIDER.beat[0] + (RIDER.beat[1] - RIDER.beat[0]) * wind)) % (Math.PI * 200);
		this.place(load, wind);

	}

	place(load, wind) {

		const { steer, time, helm, head } = this, { nod, hang, fly, flap } = RIDER;
		helm.rotation.z = steer * RIDER.turn;
		head.rotation.set(load ? load.cone[0] * nod[0] : 0, -steer * RIDER.look, load ? load.cone[1] * nod[1] : 0, 'YXZ');
		for (const { g, i, s } of this.tails) {

			const wave = Math.sin(time - i * 1.1 + s * 0.8) * flap * Math.sqrt(wind);
			g.rotation.set((i ? 0.06 : hang + (fly - hang) * Math.sqrt(wind)) + wave * (0.5 + i * 0.3), i ? wave * 0.4 * s : s * (0.3 + 0.12 * wind), 0);

		}
		helm.updateMatrix();
		for (const a of this.arms) this.reach(a);

	}

	// Both parts of an arm keep their length, the elbow gives way outwards and down
	reach({ s, from, up, low, elbow, fist }) {

		const [a, b] = RIDER.arm;
		hand.set(s * this.grip * 0.97, this.grip * 0.25, -0.008).applyMatrix4(this.helm.matrix);
		const d = Math.min(way.subVectors(hand, from).length(), (a + b) * 0.999), along = (d * d + a * a - b * b) / (2 * d);
		way.normalize();
		bend.set(s * 0.75, -1, -0.1); bend.addScaledVector(way, -bend.dot(way)).normalize();
		elbow.position.copy(from).addScaledVector(way, along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
		up.position.copy(from); up.quaternion.setFromUnitVectors(UP, bend.subVectors(elbow.position, from).normalize());
		low.position.copy(elbow.position); low.quaternion.setFromUnitVectors(UP, bend.subVectors(hand, elbow.position).normalize());
		fist.position.copy(hand);

	}

}
