// The loops on screen (js/loops.js): road inside, sticks of rock outside, rails, and a gantry of candy canes that seems to hold it all up
import * as THREE from 'three';

const LOOK = { step: 0.7, thick: 0.35, rail: 0.55, back: 0.5, post: 0.38, strip: 1.1 };   // m: pieces, of the road, of the rails and how far they stand behind the edge, of the posts, width of a strip around a tube

export function buildLoops(track, scene, { add, mat, glow, grain, pixels, run, rnd, C }) {

	const picture = grain(64, 64, (px, speck) => {

		px(C.road, 0, 0, 64, 64);
		for (let i = 0; i < 40; i++) speck(i % 2 ? C.roadDark : C.roadLight, rnd() * 61 | 0, rnd() * 61 | 0, 2, 3);
		for (let y = 0; y < 64; y += 16) for (const x of [0, 59]) { px(C.white, x, y, 5, 8); px(C.pink, x, y + 8, 5, 8); }

	});
	// Arrows up the middle: this is the way, whatever it looks like
	const arrows = run(pixels(16, 16, (px) => { for (let x = 0; x < 16; x++) px(C.yellow, x, (Math.abs(x - 7.5) | 0) + 3, 1, 5); }), 'y', -1.2);
	const stripes = pixels(8, 8, (px) => { px(C.white, 0, 0, 8, 8); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) px(C.red, (i + k) % 8, i); });
	stripes.repeat.set(2, 8);

	for (const L of track.loops) {

		const n = Math.ceil(L.len / LOOK.step), rows = Array.from({ length: n + 1 }, (_, i) => i * L.len / n);
		// A band along the loop between two points of its section, [side, height] each
		const band = (a, b, long, rowsOf = rows, tint = null) => {

			const pos = [], uv = [], col = [], idx = [];
			// Around a tube the road is hollow across as well, so it takes several strips side by side
			const cuts = L.dir ? Math.ceil(Math.abs(b[0] - a[0]) / LOOK.strip) || 1 : 1, at = (e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
			for (let c = 0; c < cuts; c++) { const first = pos.length / 3, ends = [c / cuts, (c + 1) / cuts], pair = ends.map(at); rowsOf.forEach((u, i) => {

				if (tint && i) {   // pieces of their own, for stripes with hard edges

					const tone = tint(i), k = pos.length / 3;
					for (const v of [rowsOf[i - 1], u]) for (const q of pair) { const f = L.frame(v, ...q); pos.push(f.x, f.y, f.z); col.push(tone.r, tone.g, tone.b); uv.push(0, 0); }
					idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);

				} else if (!tint) {

					for (const [e, q] of pair.entries()) { const f = L.frame(u, ...q); pos.push(f.x, f.y, f.z); uv.push(ends[e], u / long); }
					if (i) { const k = first + i * 2 - 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }

				}

			}); }
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
			if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
			g.setIndex(idx); g.computeVertexNormals();
			return g;

		};
		const { half } = L, out = half + LOOK.back, side = THREE.DoubleSide, colors = (list) => { const c = list.map((v) => new THREE.Color(v)); return (i) => c[(i >> 1) % c.length]; };
		add(band([-half, 0.03], [half, 0.03], L.len / Math.round(L.len / 8)), mat({ map: picture, flatShading: false, side }));
		add(band([-0.8, 0.05], [0.8, 0.05], 2.4, rows.filter((u) => u > 1 && u < L.len - 1)), glow(0.6, { map: arrows, alphaTest: 0.5, flatShading: false, side }), false);
		add(band([-out, -LOOK.thick], [out, -LOOK.thick], 1, rows, colors([C.pink, C.white, C.yellow, C.white, C.blue, C.white])), mat({ vertexColors: true, side }));
		for (const s of [-1, 1]) for (const [a, b] of [[[s * half, 0], [s * half, LOOK.rail]], [[s * half, LOOK.rail], [s * out, LOOK.rail]], [[s * out, LOOK.rail], [s * out, -LOOK.thick]]]) add(band(a, b, 1, rows, colors([C.red, C.white])), mat({ vertexColors: true, side }));

		// A turn-off: arrows and lines on the ground lead there and back onto the course
		for (const way of L.ways || []) {

			const strip = (a, b, long) => {

				const pos = [], uv = [], idx = [];
				let s = 0;
				way.forEach(([x, z, yaw], i) => {

					if (i) s += Math.hypot(x - way[i - 1][0], z - way[i - 1][1]);
					for (const [e, q] of [a, b].entries()) { pos.push(x - Math.cos(yaw) * q, L.p.y + 0.05, z + Math.sin(yaw) * q); uv.push(e, s / long); }
					if (i) { const k = i * 2 - 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }

				});
				const g = new THREE.BufferGeometry();
				g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
				return g;

			};
			add(strip(-0.8, 0.8, 2.4), glow(0.6, { map: arrows, alphaTest: 0.5, flatShading: false, side }), false);
			for (const s of [-1, 1]) add(strip(s * half - 0.12, s * half + 0.12, 1), mat({ color: C.white, side }), false);

		}

		for (const { x, z, yaw, top, wide } of L.posts) {

		// Gantry: two canes beside the road, a bar right above the top, a cherry on it
		const g = new THREE.Group(), cane = mat({ map: stripes }), tall = top - L.p.y + LOOK.thick + LOOK.post * 2;
		for (const s of [-1, 1]) {

			const post = new THREE.Mesh(new THREE.CylinderGeometry(LOOK.post, LOOK.post * 1.3, tall + 1, 8), cane), knob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), glow(0.8, { color: C.yellow }));
			post.position.set(s * wide, (tall - 1) / 2, 0); knob.position.set(s * wide, tall + 0.3, 0); g.add(post, knob);

		}
		const bar = new THREE.Mesh(new THREE.CylinderGeometry(LOOK.post, LOOK.post, wide * 2, 8).rotateZ(Math.PI / 2), cane), cherry = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), glow(0.5, { color: C.red })), stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.6, 5), mat({ color: C.lime }));
		bar.position.y = tall - LOOK.post; cherry.position.y = tall + 1.2; stalk.position.set(0.25, tall + 3.2, 0); stalk.rotation.z = -0.3;
		g.add(bar, cherry, stalk);
		g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
		g.position.set(x, L.p.y, z); g.rotation.y = yaw;
		scene.add(g);

		}

	}

}
