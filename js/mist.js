// Fog banks over the rivers (tracks with mist): flat wisps that drift with the water, and a haze that closes in on every
// camera inside one and opens up again behind it. It is the same for everybody and does nothing to the cars.
import * as THREE from 'three';

export const MIST = {
	reach: 17,            // m from the bank where it ends
	top: [4.5, 9],        // m above the water: full up to here, gone from there on
	view: [1, 48],        // m, the haze in the thick of it
	pale: 0.55,           // how much whiter than the usual haze, by day
	moon: '#46518f',      // its colour at night
	veil: 130,            // m from the camera, hides sky and clouds, which know no haze
	every: 2.6, wide: 9,    // m along the river between two wisps, and how far they stray from the banks
	size: [5, 11], flat: 0.24,    // m, half as long as they are, and height by length
	high: [0.4, 3.6],     // m above the water
	thick: 0.48,          // opacity of a single one, they add up
	near: [5, 24],        // m from the camera, thinner in between, or they would hide the road
	drift: 0.7,           // m/s
};

const smooth = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };

// How thick it is at this place, 0 to 1
export function misty(track, x, y, z) {

	if (!track.def.mist) return 0;
	return smooth(-MIST.reach, 0, track.inWater(x, z, track.def.water.filter((w) => !w.deep))) * (1 - smooth(...MIST.top, y));

}

export class Mist {

	constructor(scene, track, rnd) {

		Object.assign(this, { scene, track, base: null, o: new THREE.Object3D() });
		this.wisps = [];
		for (const { path, deep } of track.def.water) if (!deep) {

			const legs = path.slice(1).map((b, i) => ({ a: path[i], b, l: Math.hypot(b[0] - path[i][0], b[1] - path[i][1]) })), long = legs.reduce((s, q) => s + q.l, 0);
			for (let s = 0; s < long; s += MIST.every) this.wisps.push({ legs, long, s, side: rnd() * 2 - 1, high: rnd(), size: MIST.size[0] + rnd() * (MIST.size[1] - MIST.size[0]), turn: rnd() * 0.6 - 0.3, n: rnd() * 6.3 });

		}
		const geo = new THREE.CylinderGeometry(0.82, 1, 2, 9), mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
		this.thick = new THREE.InstancedBufferAttribute(new Float32Array(this.wisps.length), 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('thick', this.thick);
		mat.onBeforeCompile = (s) => {

			s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float thick;\nvarying float vThick;')
				.replace('#include <project_vertex>', `#include <project_vertex>\nvThick = thick * smoothstep( ${MIST.near[0].toFixed(1)}, ${MIST.near[1].toFixed(1)}, length( mvPosition.xyz ) );`);
			s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThick;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vThick;\n#include <opaque_fragment>');

		};
		this.mesh = new THREE.InstancedMesh(geo, mat, this.wisps.length); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;   // after the water, which is transparent as well
		this.mesh.name = 'mist'; scene.add(this.mesh);
		this.veil = new THREE.Mesh(new THREE.SphereGeometry(MIST.veil, 16, 10), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
		this.veil.visible = false; this.veil.renderOrder = 1; scene.add(this.veil);
		this.update(0);

	}

	update(t) {

		const { mesh, o } = this;
		this.wisps.forEach((w, i) => {

			let s = (w.s + t * MIST.drift) % w.long; const u = s / w.long;
			const q = w.legs.find((q) => s < q.l || (s -= q.l, false)) || w.legs.at(-1), k = s / q.l, { a, b } = q;
			const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), d = w.side * ((a[2] + (b[2] - a[2]) * k) / 2 + MIST.wide) + Math.sin(t * 0.13 + w.n) * 1.5;
			o.position.set(a[0] + (b[0] - a[0]) * k - Math.cos(yaw) * d, MIST.high[0] + (MIST.high[1] - MIST.high[0]) * w.high + Math.sin(t * 0.2 + w.n * 2) * 0.25, a[1] + (b[1] - a[1]) * k + Math.sin(yaw) * d);
			o.position.y = Math.max(o.position.y, this.track.terrain(o.position.x, o.position.z)[0] + 0.5);
			o.rotation.set(0, yaw + w.turn, 0); o.scale.set(w.size * 0.5, w.size * MIST.flat / 2, w.size); o.updateMatrix();
			mesh.setMatrixAt(i, o.matrix);
			this.thick.setX(i, MIST.thick * Math.min(1, u * 12, (1 - u) * 12));

		});
		mesh.instanceMatrix.needsUpdate = this.thick.needsUpdate = true;

	}

	// Right before every picture: the haze as this camera is in it. Day, night and weather have set theirs by then
	see(camera) {

		const { fog } = this.scene, { veil } = this;
		if (!this.base) {

			const { near, far, color } = fog, light = Math.max(color.r, color.g, color.b);
			this.base = { near, far, color: color.clone() }; this.tone = color.clone().lerp(new THREE.Color(light, light, light), MIST.pale);
			this.tone.lerp(new THREE.Color('#ffffff'), MIST.pale * light * 0.6).lerp(new THREE.Color(MIST.moon), Math.max(0, 1 - light / 0.4));   // the haze of the night is all but black
			this.mesh.material.color.copy(this.tone);

		}
		const { base } = this, p = camera.position, k = misty(this.track, p.x, p.y, p.z);
		// Shares of what one can see, not metres, otherwise it would close in all at once at the end
		fog.near = base.near + (MIST.view[0] - base.near) * k; fog.far = 1 / (1 / base.far + (1 / MIST.view[1] - 1 / base.far) * k);
		fog.color.copy(base.color).lerp(this.tone, k);
		veil.visible = k > 0.01; veil.position.copy(p); veil.material.opacity = k; veil.material.color.copy(this.tone);

	}

}
