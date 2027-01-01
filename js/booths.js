// The driver's view of the blocky vehicles, made up (the user's wish), and of the marmelade, the matcha, the cabrio, the van and the stromer, after photos: the same as the cabins in cockpit.js, only
// that everything inside is placed from the eyes of the driver: x to the left, y up, z ahead. Values of the eyes are COCKPIT.eyes in view.js
import * as THREE from 'three';
import { tube, twice, brick, nightSkin, NIGHT, limeSkin, LIME, teaSkin, teaHorns, HAND, teacup, TEA, vanillaSkin, lolly, VANILLA, MERINGUE, mirrored, VEHICLES } from './cars.js';
import { C } from './world.js';
import { COCKPIT } from './view.js';

const { PI } = Math, DARK = '#0c0b11', CHROME = '#d3d8e4', GLASS = '#9fc4e8', FONT = '"Jersey 10", monospace';
const small = (unit, red = 9) => ({ most: 1, step: 0.25, named: 9, red, unit, small: true });
const oil = (o) => Math.min(0.85, 0.25 + o.rpm / 7000), volts = (o) => 0.55 + Math.min(0.2, o.rpm / 20000), nitro = (o) => o.nitro, heat = (o) => o.heat, kmh = (o) => o.kmh, revs = (o) => o.rpm / 1000;

// What all of them need. After this the middle of the body is where the eyes are, `out` still goes by the ground, for what is outside
function inside(k, f, id) {

	const { box, add, gloss, slab, bundle, body } = k, [H, Z, X = 0] = COCKPIT.eyes[id];
	body.position.set(0, H, Z);
	const out = f.group(0, -H, -Z), shiny = (m, power = 50) => gloss(m, '#ffffff', power);
	const round = (r, l, x, y, z, color, parent, basic) => add(new THREE.CylinderGeometry(r, r, l, 18).rotateX(PI / 2), color, x, y, z, parent, basic);
	const ring = (r, thick, x, y, z, color, lean = 0, parent) => { const m = shiny(add(new THREE.TorusGeometry(r, thick, 6, 24), color, x, y, z, parent)); m.rotation.x = lean; return m; };
	const ball = (r, x, y, z, color, parent) => shiny(add(new THREE.SphereGeometry(r, 10, 8), color, x, y, z, parent), 40);
	const pole = (r, h, x, y, z, color, parent, top = r) => add(new THREE.CylinderGeometry(top, r, h, 12), color, x, y, z, parent);   // upright
	const T = { ...k, ...f, X, out, shiny, round, ring, ball, pole, front: 0.47, high: -0.2, lean: 0.12 };

	// The dashboard, w wide: its upper edge at `high`, `front` ahead, leaning away from the driver. `on` is where its front is at a height
	T.on = (y) => T.front - (T.high - y) * Math.tan(T.lean);
	T.dash = (w, color, { front = 0.47, high = -0.2, lean = 0.12, deep = 0.66, drop = 0.4, x = 0 } = {}) => {

		Object.assign(T, { front, high, lean });
		return slab(w, [[deep, high - 0.03], [front + 0.05, high], [front + 0.012, high], [front, high - 0.012], [T.on(high - drop), high - drop], [deep, high - drop]], color, x);

	};
	T.flat = (w, h, x, y, l, color, basic) => { const m = box(w, h, l, x, y, T.on(y) - l / 2, color, undefined, basic); m.rotation.x = T.lean; return m; };   // on the front of the dashboard, l thick
	T.clock = (r, x, y, scale, of, rim = CHROME, thick = 0.004) => { round(r + 0.003, 0.008, x, y, T.on(y) - 0.002, DARK).rotation.x = T.lean; ring(r + 0.002, thick, x, y, T.on(y) - 0.006, rim, T.lean); f.gauge(r, x, y, T.on(y) - 0.008, T.lean, scale, of); };
	T.map = (w, h, x, y, rim, edge = 0.012) => { T.flat(w + edge * 2, h + edge * 2, x, y, 0.014, rim); f.screen(w, h, x, y, T.on(y) - 0.0155, T.lean); };
	T.words = (text, w, h, x, y, z, lean, ink = '#1b1c25', back = '#fff6e0', size = 0.62) => f.sticker(w, h, x, y, z, lean, (c, W, HH) => {

		const lines = [text].flat();
		if (back) { c.fillStyle = back; c.fillRect(0, 0, W, HH); }
		c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${ Math.round(HH / lines.length * size) }px ${ FONT }`;
		lines.forEach((l, i) => c.fillText(l, W / 2, HH * (i + 0.54) / lines.length, W - 6));

	}, 900);
	T.label = (text, w, h, x, y, ink, back, size) => T.words(text, w, h, x, y, T.on(y) - 0.004, T.lean, ink, back, size);
	T.pipe = (r, color, ...points) => shiny(bundle(tube(r, ...points), color));
	// Something that dangles from ( x, y, z ), on a thread so long
	T.hang = (x, y, z, long, color = '#f2e9ff') => { const g = f.moving.charm = f.group(x, y, z); g.userData = { side: 0, fore: 0, vs: 0, vf: 0, pace: 0 }; box(0.002, long, 0.002, 0, -long / 2, 0, color, g); return f.group(0, -long, 0, g); };
	// Pillars, roof, doors, mirrors. half: how wide, low and high: the windscreen, from z0 below to z1 above
	T.cage = ({ half = 0.52, low = -0.2, high = 0.17, z0 = 0.6, z1 = 0.3, thick = 0.034, color, lining = color, door = color, roof = true, mirror = true, big = 1 }) => {

		for (const s of [-1, 1]) {

			slab(thick, [[z0 + 0.05, low], [z0, low], [z1, high], [z1 + 0.05, high]], color, s * half);
			box(0.04, 0.03, 1.1, s * (half + 0.01), low - 0.015, z0 - 0.55, color); box(0.03, 0.42, 1.1, s * (half + 0.012), low - 0.24, z0 - 0.55, door);
			if (mirror) { box(0.08, 0.018, 0.02, s * (half + 0.05), low + 0.02, z0 - 0.08, DARK); box(0.105, 0.075 * big, 0.04, s * (half + 0.12), low + 0.02 + 0.03 * big, z0 - 0.08, DARK); box(0.09, 0.06 * big, 0.006, s * (half + 0.12), low + 0.02 + 0.03 * big, z0 - 0.102, GLASS); }

		}
		if (roof) { box(half * 2 + 0.06, 0.03, 0.9, 0, high + 0.015, z1 - 0.42, lining); box(half * 2, 0.03, 0.03, 0, high - 0.005, z1 + 0.02, color); }

	};
	T.mirror = (x, y, z, color = DARK, w = 0.15) => { box(w, 0.04, 0.016, x, y, z, color); box(w - 0.014, 0.028, 0.004, x, y, z - 0.009, GLASS); box(0.007, 0.06, 0.007, x, y + 0.04, z + 0.004, DARK); };
	T.floor = (color, w = 1.05) => box(w, 0.02, 1.4, 0, -0.75, 0, color);
	T.keys = (list, x, y, gap, size = 0.018) => list.forEach((color, i) => { T.flat(size, size * 0.7, x - i * gap, y, 0.008, color, true); });   // little lit buttons
	return T;

}

const spokes = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i / n * PI * 2);
// A sweet in its wrapper, lying across
const bonbon = ({ add }, r, x, y, z, color, parent) => { add(new THREE.SphereGeometry(r, 8, 6), color, x, y, z, parent); for (const s of [-1, 1]) add(new THREE.ConeGeometry(r * 0.8, r * 1.1, 5).rotateZ(s * PI / 2), color, x + s * r * 1.35, y, z, parent); };
const donut = ({ add }, r, x, y, z, icing, parent, flat = true) => { const g = new THREE.Group(); g.position.set(x, y, z); if (flat) g.rotation.x = PI / 2; parent.add(g); add(new THREE.TorusGeometry(r, r * 0.5, 7, 14), '#d99a4e', 0, 0, 0.0, g); add(new THREE.TorusGeometry(r, r * 0.46, 7, 14), icing, 0, 0, -r * 0.12, g); return g; };

export const BOOTHS = {

	// After two photos from the user of the cockpit of such a racing car: a wheel like a board with two horns, a display full of little boxes under a hood, the
	// silver cage, an air hose, switches everywhere. Nobody sleeps in here, and the car makes sure of it
	nachtschicht(k, f) {

		const T = inside(k, f, 'nachtschicht'), { box, add, bundle, slab, out, body, X, shiny, round, ring, flat, on, group, ball } = T, soft = '#3a3b43', dark = '#141419', carbon = '#26272f', silver = '#a9adb8', y = NIGHT.y, { sound } = VEHICLES.nachtschicht;
		const matt = (m) => k.gloss(m, '#6b6d78', 8), had = body.children.length;
		nightSkin(k, true); out.add(...body.children.slice(had));

		// The dashboard: broad and matt, an arch over the display, a dark shelf for a passenger that does not exist
		matt(T.dash(1.08, soft, { front: 0.485, high: -0.2, lean: 0.14, deep: 0.62 })); T.floor(DARK);
		bundle([0.36, 0.05, -0.12, -0.29, -0.44].map((x) => brick(0.1, 0.002, 0.005, x, -0.1995, 0.575)), dark);
		const arch = [[-0.175, -0.3], [-0.17, -0.218], [-0.148, -0.172], [-0.1, -0.153], [0, -0.147], [0.1, -0.153], [0.148, -0.172], [0.17, -0.218], [0.175, -0.3]], hood = new THREE.Shape([...arch, ...[...arch].reverse().map(([x, v]) => [x * 0.9, v - 0.014])].map(([x, v]) => new THREE.Vector2(x + X, v)));
		matt(add(new THREE.ExtrudeGeometry(hood, { depth: 0.12, bevelEnabled: false }), '#44454e', 0, 0, 0.432));
		flat(0.3, 0.12, X, -0.25, 0.004, '#2b2c33'); flat(0.012, 0.022, X + 0.105, -0.245, 0.007, dark);
		shiny(flat(0.206, 0.132, X, -0.24, 0.022, '#1c1d23'));
		f.live(0.194, 0.12, X, -0.238, on(-0.238) - 0.0235, T.lean, (c, W, H, o) => {

			const font = (h) => { c.font = `700 ${h}px ${FONT}`; }, share = o.rpm / 7600;
			c.fillStyle = '#07080c'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
			// Lights that say when the next gear is due
			for (let i = 0; i < 10; i++) { const n = Math.min(i, 9 - i), lit = share > 0.62 + n * 0.07, all = share > 0.97 && o.time * 12 % 2 < 1; c.fillStyle = all ? '#5b8cff' : lit ? ['#35e060', '#35e060', '#ffc21f', '#ff3b3b', '#ff3b3b'][n] : '#2a2c36'; c.fillRect(W / 2 + (i - 5) * 21 + 3, 4, 14, 9); }
			// Engine speed, or what it has to say on nitro
			if (o.boost) { c.fillStyle = '#2f6bff'; c.fillRect(6, 18, W - 12, 28); c.fillStyle = '#ffffff'; font(30); c.textAlign = 'center'; c.fillText('NAP CANCELLED', W / 2, 42, W - 20); } else {

				c.fillStyle = '#1f222e'; c.fillRect(6, 24, W - 12, 18); c.fillStyle = share > 0.94 ? '#ff3b3b' : '#2f6bff'; c.fillRect(6, 24, (W - 12) * Math.min(1, o.rpm / 8000), 18);
				for (let i = 0; i <= 8; i++) { c.fillStyle = i > 6 ? '#ff5a5a' : '#d8dcea'; c.fillRect(6 + i * (W - 15) / 8, 18, 4, 12); }

			}
			const cell = (value, x, at, w, h, size, color = '#ffffff', edge = '#5a5f70') => { c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(x, at, w, h); c.textAlign = 'center'; c.fillStyle = color; font(size); c.fillText(value, x + w / 2, at + h / 2 + size * 0.3, w - 8); };
			// With realistic physics the gearbox knows, otherwise whichever fits engine and road speed as in sound.js
			const gear = o.gas < 0 && !o.brake ? 'R' : o.kmh < 3 ? 'N' : o.gear > 0 ? o.gear : sound.gears.map((top, i) => [Math.abs(o.rpm - sound.idle - (sound.redline - sound.idle) * o.kmh / 180 / top), i + 1]).sort((p, q) => p[0] - q[0])[0][1];
			cell(gear, 6, 52, 46, 56, 62, '#ffd23a', '#c9a040');
			// How warm it is, and how long the driver has been awake
			cell(Math.round(o.kmh), 59, 52, 118, 56, 66); cell(Math.round(60 + o.heat * 45) + '°', 184, 52, W - 190, 25, 27, o.heat > 0.85 ? '#ff5a5a' : '#6ff0ff'); const s = Math.floor(o.time); cell(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 184, 83, W - 190, 25, 27, '#e9ff3a');
			// Grape juice
			c.fillStyle = '#2a1745'; c.fillRect(6, H - 40, W - 12, 24); c.fillStyle = o.boost ? '#ff3fd0' : o.nitro < 0.15 ? '#ff3b4c' : '#b46bff'; c.fillRect(6, H - 40, (W - 12) * o.nitro, 24); for (let i = 1; i < 8; i++) { c.fillStyle = '#07080c'; c.fillRect(6 + i * (W - 12) / 8, H - 40, 3, 24); }

		}, 1300);

		// Beside it the small map on a bracket, the shelf with the hose that blows cold air at the driver
		flat(0.02, 0.05, -0.03, -0.29, 0.01, dark); T.map(0.112, 0.08, -0.035, -0.242, '#1c1d23', 0.006);
		flat(0.3, 0.088, -0.31, -0.25, 0.003, '#08080b'); matt(flat(0.32, 0.01, -0.31, -0.203, 0.012, '#44454e'));
		const hose = group(-0.36, -0.235, 0.46); hose.rotation.set(0.35, -0.5, 0, 'YXZ'); shiny(round(0.034, 0.13, 0, 0, 0, '#34363f', hose)); bundle([-0.04, -0.02, 0, 0.02, 0.04].map((z) => new THREE.TorusGeometry(0.034, 0.0022, 4, 16).translate(0, 0, z)), '#4c4f5b', hose); ring(0.034, 0.005, 0, 0, -0.065, DARK, 0, hose); round(0.029, 0.004, 0, 0, -0.065, '#050507', hose);
		// A red figure and rocker switches below
		shiny(flat(0.29, 0.038, -0.14, -0.318, 0.006, carbon)); flat(0.024, 0.032, -0.012, -0.318, 0.01, '#0a0a0e'); T.label('1', 0.018, 0.024, -0.012, -0.316, '#ff3a2a', null, 1.1).position.z -= 0.008;
		for (const [i, c] of [dark, dark, '#ff2f3e', dark, dark].entries()) shiny(flat(0.015, 0.026, -0.05 - i * 0.036, -0.318, 0.012, c));

		// The board with its knobs, every group in a frame of its own colour
		const desk = group(-0.215, -0.372, 0.425); desk.rotation.x = 0.85; box(0.24, 0.13, 0.02, 0, 0, 0.011, dark, desk);
		const frame = (x, v, w, h, c) => bundle([brick(w, 0.0022, 0.002, x, v + h / 2, 0), brick(w, 0.0022, 0.002, x, v - h / 2, 0), brick(0.0022, h, 0.002, x + w / 2, v, 0), brick(0.0022, h, 0.002, x - w / 2, v, 0)], c, desk, true), knob = (x, v, c, big) => { round(big ? 0.0105 : 0.008, 0.004, x, v, -0.002, silver, desk); shiny(round(big ? 0.0075 : 0.005, big ? 0.018 : 0.009, x, v, big ? -0.01 : -0.005, c, desk)); };
		const tag = (text, x, v, w = 0.05) => { const m = T.words(text, w, 0.011, x, v, -0.0012, 0, '#f2f5ff', null, 1); desk.add(m); };
		for (const [x, c, name] of [[0.076, y, 'ABS'], [0.006, '#3f8fff', 'TC']]) { frame(x, 0.024, 0.062, 0.062, c); knob(x + 0.014, 0.037, c, true); knob(x - 0.014, 0.033, dark); tag(name, x, 0.007); }
		frame(-0.068, 0.024, 0.062, 0.062, '#ff3b4c'); shiny(box(0.03, 0.022, 0.014, -0.068, 0.036, -0.007, '#d81f30', desk)); tag('NAP OFF', -0.068, 0.007, 0.056);
		frame(0.076, -0.04, 0.062, 0.04, '#ffffff'); frame(0.006, -0.04, 0.062, 0.04, '#3f8fff'); tag('R', 0.09, -0.04, 0.02); knob(0.064, -0.04, '#ffffff'); knob(0.006, -0.04, '#ff3b4c'); knob(-0.056, -0.04, dark); knob(-0.082, -0.04, dark);

		// Column with its yellow ring, lever for the lights, cable
		matt(bundle(tube(0.034, [X, -0.33, 0.46], [X, -0.3, 0.4]), carbon)); const collar = ring(0.03, 0.006, X, -0.288, 0.39, '#ffb21f', 0.4); bundle([0.5, 1.57, 2.64].map((a) => new THREE.SphereGeometry(0.0035, 6, 4).translate(Math.cos(a) * 0.03, Math.sin(a) * 0.03, -0.006)), CHROME, collar);
		T.pipe(0.0055, dark, [X - 0.03, -0.285, 0.43], [X - 0.12, -0.278, 0.42]); T.pipe(0.0095, dark, [X - 0.12, -0.278, 0.42], [X - 0.17, -0.272, 0.412]);
		T.pipe(0.0035, dark, [X - 0.075, -0.3, 0.45], [X - 0.1, -0.275, 0.43], [X - 0.085, -0.255, 0.44]); T.pipe(0.0045, '#ffd21f', [X - 0.097, -0.273, 0.432], [X - 0.09, -0.262, 0.436]);

		// The wheel: a plate with two horns and grips, no rim. The moon in the middle
		const g = f.yoke(X, -0.243, 0.35, 0.3, 0.45), half = [[0.045, 0.014], [0.066, 0.024], [0.08, 0.05], [0.092, 0.076], [0.112, 0.085], [0.132, 0.076], [0.136, 0.05], [0.122, 0.02], [0.118, -0.03], [0.1, -0.058], [0.07, -0.05], [0.045, -0.062]];
		const board = k.plate([...half, ...half.map(([x, v]) => [-x, v]).reverse()].reverse(), -0.006, '#23242c', 0.011); g.add(board); matt(board);
		for (const s of [-1, 1]) {

			matt(bundle(tube(0.0145, [s * 0.126, 0.07, 0], [s * 0.142, 0.04, 0], [s * 0.143, -0.015, 0], [s * 0.128, -0.056, 0], [s * 0.104, -0.06, 0]), '#33343c', g));
			for (const [x, v, r, l] of [[0.113, 0.066, '#d9a83c', '#2f7bff'], [0.095, 0.036, '#e9ebf2', '#15151b'], [0.088, 0.008, '#15151b', '#15151b'], [0.07, -0.018, '#1f9d84', '#ff3b4c'], [0.092, -0.036, '#b8683a', '#33343c']]) { round(0.0105, 0.003, s * x, v, -0.0075, s > 0 ? r : l, g); shiny(round(0.0048, 0.01, s * x, v, -0.011, s < 0 && x === 0.095 ? '#ff2f3e' : '#08080b', g)); }
			bundle([[0.052, 0.006], [0.05, -0.046], [0.08, 0.034]].map(([x, v]) => new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 6).rotateX(PI / 2).translate(s * x, v, -0.0075)), silver, g);
			shiny(box(0.05, 0.022, 0.004, s * 0.105, 0.03, 0.016, carbon, g));   // paddles

		}
		round(0.029, 0.004, 0, -0.016, -0.008, '#0c0c11', g); ring(0.028, 0.0025, 0, -0.016, -0.01, CHROME, 0, g);
		const crescent = (r) => { const m = new THREE.Shape(); m.absarc(0, 0, r, PI * 0.35, PI * 1.65, false); m.absarc(r * 0.59, 0, r * 0.9, PI * 1.55, PI * 0.45, true); return m; };
		shiny(add(new THREE.ExtrudeGeometry(crescent(0.02), { depth: 0.003, bevelEnabled: false }), y, -0.004, -0.016, -0.0135, g));

		// The cage in silver, thin sheets with holes between it and the pillar
		T.cage({ half: 0.5, low: -0.2, high: 0.165, z0: 0.6, z1: 0.27, thick: 0.03, color: dark, lining: '#1d1e24', door: carbon, mirror: false });
		shiny(bundle([...twice(0.02, [0.455, -0.42, 0.44], [0.452, -0.2, 0.475], [0.405, 0.13, 0.245], [0.4, 0.14, -0.2]), ...tube(0.018, [-0.405, 0.142, 0.245], [0.405, 0.142, 0.245])], silver));
		for (const s of [-1, 1]) {

			shiny(bundle(tube(0.006, ...Array.from({ length: 8 }, (_, i) => { const u = 0.08 + i * 0.115; return i % 2 ? [s * (0.452 - u * 0.047), -0.2 + u * 0.33, 0.475 - u * 0.23] : [s * 0.5, -0.2 + u * 0.365, 0.6 - u * 0.33]; })), '#8b8f9b'));
			round(0.021, 0.006, s * 0.452, -0.196, 0.452, dark);
			shiny(add(new THREE.SphereGeometry(0.062, 12, 8), NIGHT.b, s * 0.63, -0.125, 0.52)).scale.set(1.25, 0.75, 0.8); box(0.12, 0.066, 0.006, s * 0.63, -0.125, 0.468, GLASS); box(0.09, 0.016, 0.03, s * 0.55, -0.175, 0.52, dark);

		}
		// Red strap at the door, to get out in a hurry
		shiny(round(0.015, 0.016, 0.44, -0.245, 0.36, '#d81f30')); T.pipe(0.006, '#d81f30', [0.44, -0.25, 0.37], [0.425, -0.32, 0.36]);
		T.mirror(-0.05, 0.09, 0.35, dark, 0.17);
		const d = T.hang(-0.05, 0.068, 0.342, 0.03, '#f2e9ff'); shiny(add(new THREE.ExtrudeGeometry(crescent(0.019), { depth: 0.006, bevelEnabled: false }), y, 0, -0.018, -0.003, d)); add(new THREE.ConeGeometry(0.0125, 0.026, 8), NIGHT.u, -0.007, 0.005, 0, d).rotation.z = 0.45; ball(0.005, -0.014, 0.018, 0, NIGHT.w, d);   // it wears a nightcap
		f.wiper(0.3, -0.18, 0.61, 0.42, 0.9);

	},

	// After two photos from the user of an American van of the nineties: light grey, oak wherever there was room for it, teal plush, a tower in the
	// middle with a tray for the drinks. One sits high up and far away from everything
	van(k, f) {

		const T = inside(k, f, 'van'), { box, add, bundle, X, shiny, round, flat, clock, on, group, pole, ball } = T, grey = '#a4a7b6', pale = '#b6b9c6', shade = '#7f8292', black = '#17171c', oak = '#b87339', grain = '#8d5226', teal = '#157f8c', plush = '#1b98a6';
		T.dash(1.14, grey, { front: 0.56, high: -0.205, lean: 0.12, deep: 0.84, drop: 0.45 }); T.floor(teal, 1.14);
		box(1.14, 0.006, 0.2, 0, -0.203, 0.72, shade);
		// Wood with its grain, screwed on
		const wood = (w, h, x, y, l = 0.012, n = 4) => { shiny(flat(w, h, x, y, l, oak), 24); if (n) bundle(Array.from({ length: n }, (_, i) => { const at = y - h / 2 + h * (i + 0.6) / n; return brick(w * (0.62 + (i * 37 % 5) * 0.07), 0.0018, 0.001, x + (i % 2 ? 0.04 : -0.05) * w, at, on(at) - l - 0.0004, T.lean); }), grain); };
		const vent = (w, h, x, y, n, upright) => { flat(w, h, x, y, 0.009, black); bundle(Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n - 0.5, at = upright ? y + u * (h - 0.014) : y; return upright ? brick(w - 0.014, 0.004, 0.01, x, at, on(at) - 0.011, 0.5) : brick(0.004, h - 0.01, 0.01, x + u * (w - 0.01), at, on(at) - 0.011, T.lean); }), '#3f404a'); };
		vent(0.062, 0.135, 0.497, -0.295, 9, true);

		// The panel. Behind the window on its left the speed and four small ones: fuel, warmth, volts, oil
		wood(0.37, 0.14, X - 0.005, -0.291, 0.012, 7); for (const x of [0.172, -0.182]) for (const y of [-0.232, -0.35]) round(0.0045, 0.004, X + x, y, on(y) - 0.013, '#5b4a3a');
		T.front -= 0.012; flat(0.2, 0.114, X + 0.06, -0.29, 0.004, black); T.front -= 0.004;
		clock(0.05, X + 0.104, -0.29, { most: 180, step: 10, named: 4, red: 999, unit: 'km/h', plain: true }, kmh, '#3a3b45', 0.003);
		for (const [i, [name, of]] of [['N', nitro], ['H', heat], ['V', volts], ['O', oil]].entries()) clock(0.0215, X + 0.026 - i % 2 * 0.05, i < 2 ? -0.264 : -0.317, small(name, name === 'H' ? 0.9 : 9), of, '#3a3b45', 0.002);
		for (const x of [-0.083, -0.146]) { round(0.0235, 0.006, X + x, -0.257, on(-0.257), black); round(0.012, 0.018, X + x, -0.257, on(-0.257) - 0.008, '#34353f'); box(0.003, 0.014, 0.004, X + x, -0.257, on(-0.257) - 0.018, '#e8ebf4'); }
		flat(0.112, 0.042, X - 0.115, -0.321, 0.005, black); T.label('COLD       HOT', 0.1, 0.012, X - 0.115, -0.312, '#d8dbe6', null, 0.95); T.front -= 0.006;
		for (const [w, x, c] of [[0.045, -0.092, '#3f8fff'], [0.045, -0.138, '#ff4a3a']]) flat(w, 0.004, X + x, -0.328, 0.002, c, true); flat(0.006, 0.012, X - 0.104, -0.328, 0.006, '#f2f5ff');
		T.front += 0.022;

		// The tower: wood, two vents, the small map where the radio was, wood, a lid, and the tray
		const M = -0.06;
		k.slab(0.27, [[0.84, -0.225], [0.6, -0.19], [0.548, -0.19], [0.536, -0.2], [0.505, -0.46], [0.84, -0.46]], pale, M); Object.assign(T, { front: 0.538, high: -0.19, lean: 0.12 });
		wood(0.21, 0.014, M, -0.208, 0.012, 2); for (const x of [-0.052, 0.052]) vent(0.1, 0.036, M + x, -0.236, 13);
		flat(0.21, 0.084, M, -0.3, 0.006, black); T.front -= 0.006; f.screen(0.116, 0.078, M - 0.005, -0.301, on(-0.301) - 0.0015, T.lean);
		for (const y of [-0.28, -0.32]) { shiny(round(0.0115, 0.016, M + 0.079, y, on(y) - 0.008, '#33343e')); round(0.005, 0.018, M + 0.079, y, on(y) - 0.009, CHROME); } for (let i = 0; i < 4; i ++) flat(0.018, 0.012, M - 0.084, -0.272 - i * 0.0195, 0.005, i ? '#3c3d48' : '#20d8c8', !i);
		T.front += 0.006;
		const tray = new THREE.Shape([[0.128, 0.0], [0.128, 0.055], [0.1, 0.092], [-0.1, 0.092], [-0.128, 0.055], [-0.128, 0]].map(([x, z]) => new THREE.Vector2(x, z)));
		for (const x of [-0.078, 0.078]) tray.holes.push(new THREE.Path().absarc(x, 0.046, 0.029, 0, PI * 2)); tray.holes.push(new THREE.Path([[-0.03, 0.03], [0.03, 0.03], [0.03, 0.042], [-0.03, 0.042]].map((p) => new THREE.Vector2(...p))));
		shiny(add(new THREE.ExtrudeGeometry(tray, { depth: 0.014, bevelEnabled: false, curveSegments: 10 }).rotateX(-PI / 2), oak, M, -0.358, 0.53), 24);
		// A huckleberry shake in it, with cream and a straw
		const cup = group(M + 0.078, -0.355, 0.484); cup.scale.setScalar(0.85); pole(0.021, 0.075, 0, 0.012, 0, '#eef1fa', cup, 0.027); pole(0.0245, 0.022, 0, 0.018, 0, '#5a48c8', cup, 0.0262); ball(0.026, 0, 0.052, 0, '#cdb8ff', cup).scale.y = 0.65; ball(0.008, 0.004, 0.071, -0.004, '#3b3fa8', cup); pole(0.0032, 0.075, 0.012, 0.085, 0.004, C.pink, cup).rotation.z = -0.2;

		// The passenger has a soft pad, a wooden strip and a vent
		k.slab(0.34, [[0.84, -0.225], [0.6, -0.196], [0.55, -0.202], [0.532, -0.225], [0.53, -0.34], [0.57, -0.42], [0.84, -0.42]], pale, -0.385); Object.assign(T, { front: 0.535, high: -0.2, lean: 0.03 });
		wood(0.25, 0.018, -0.36, -0.315, 0.012, 2); vent(0.036, 0.085, -0.525, -0.268, 6, true);

		// The wheel: thick, brown grey, a pad like a cushion, the spokes hang down from it. The lever of the automatic sits on the column
		const skin = '#3b3835', g = f.wheel(0.19, 0.0125, X, -0.352, 0.405, 0.42, skin, '#6a655f'), part = (points, z, color, depth) => { const m = k.plate(points, z, color, depth); g.add(m); return shiny(m, 20); };
		for (const s of [-1, 1]) for (const arm of [[[0.055, -0.03], [0.184, -0.038], [0.186, -0.002], [0.06, 0.03]], [[0.02, -0.05], [0.083, -0.172], [0.122, -0.146], [0.066, -0.03]]]) part((s > 0 ? arm : [...arm].reverse()).map(([x, y]) => [s * x, y]), -0.004, skin, 0.012);
		part([[-0.052, -0.066], [0.052, -0.066], [0.076, -0.03], [0.066, 0.034], [0.044, 0.05], [-0.044, 0.05], [-0.066, 0.034], [-0.076, -0.03]], -0.018, '#45423e', 0.026);
		part([[-0.042, -0.056], [0.042, -0.056], [0.06, -0.026], [0.052, 0.028], [0.036, 0.04], [-0.036, 0.04], [-0.052, 0.028], [-0.06, -0.026]], -0.022, '#4d4a45', 0.006);
		g.add(T.words('HUCKLEBERRY', 0.085, 0.014, 0, -0.012, -0.0228, 0, '#1c1a18', null, 1));
		pole(0.03, 0.1, X, -0.375, 0.45, black).rotation.x = 1.2;
		T.pipe(0.0055, black, [X - 0.03, -0.32, 0.46], [X - 0.115, -0.268, 0.47], [X - 0.185, -0.212, 0.455]); shiny(bundle(tube(0.0085, [X - 0.16, -0.232, 0.46], [X - 0.192, -0.206, 0.4535]), black));
		T.pipe(0.007, '#5d606c', [X + 0.04, -0.34, 0.45], [X + 0.19, -0.34, 0.43]);

		T.cage({ half: 0.555, low: -0.215, high: 0.2, z0: 0.72, z1: 0.36, thick: 0.036, color: teal, lining: '#10616c', door: plush, big: 2 });
		for (const s of [-1, 1]) { shiny(box(0.03, 0.022, 0.8, s * 0.545, -0.285, 0.14, oak), 24); box(0.115, 0.145, 0.03, s * 0.675, -0.135, 0.652, CHROME); }
		box(1.06, 0.03, 0.012, 0, 0.176, 0.385, '#0d4a54');
		T.mirror(0, 0.115, 0.42, black, 0.17);
		// Three berries on their twig
		const d = T.hang(0, 0.095, 0.41, 0.03); for (const [x, y, c] of [[-0.012, -0.012, '#3b3fa8'], [0.012, -0.015, '#4c55c8'], [0.001, -0.034, '#33348f']]) { ball(0.0125, x, y, 0, c, d); round(0.004, 0.003, x, y - 0.003, -0.012, '#20205e', d); } for (const s of [-1, 1]) box(0.02, 0.009, 0.003, s * 0.011, 0.005, 0, '#3fae3a', d).rotation.z = s * 0.4;
		f.wiper(0.47, -0.2, 0.74, 0.42, 0.7); f.wiper(-0.02, -0.2, 0.74, 0.42, 0.7);

	},

	// After three photos from the user: nothing but a yoke and two displays, walnut from door to door, everything else white. The big screen has the small
	// map and the games in it. They only run while the car is parked, as in the real one
	stromer(k, f) {

		const T = inside(k, f, 'stromer'), { box, add, bundle, slab, out, body, X, shiny, round, flat, on, group, ball, pole } = T, { b, sheen, front } = MERINGUE;
		const white = '#eef0f5', black = '#14151b', soft = '#24262e', grip = '#2b2d35', silver = '#b9bfca', wood = '#6e4128', grain = '#4c2a1a', lit = '#dfe6f5', had = body.children.length;
		const matt = (m) => k.gloss(m, '#6b6d78', 8), hide = (m) => k.gloss(m, '#ffffff', 14);
		k.shell(front, () => b, b, sheen, 26); out.add(...body.children.slice(had));

		// The dashboard: dark on top, a strip of walnut all along, white leather below it, and dark again down to the floor
		matt(T.dash(1.12, soft, { front: 0.5, high: -0.2, lean: 0.1, deep: 0.7, drop: 0.5 })); T.floor(black);
		const strip = (top, low, thick, color) => slab(1.1, [[T.on(top), top], [T.on(top) - thick, top - 0.003], [T.on(low) - thick, low + 0.003], [T.on(low), low]], color);
		shiny(strip(-0.214, -0.247, 0.014, wood), 30); hide(strip(-0.25, -0.33, 0.026, white)); shiny(strip(-0.2465, -0.2505, 0.02, silver));
		bundle(Array.from({ length: 26 }, (_, i) => { const y = -0.219 - (i * 7 % 13) * 0.0019, l = 0.06 + (i * 5 % 7) * 0.016; return brick(l, 0.0012, 0.001, -0.5 + i * 0.04, y, on(y) - 0.0145, T.lean); }), grain);
		bundle([brick(1.08, 0.0016, 0.004, 0, -0.2045, 0.512)], black);

		// The hood over the display behind the yoke: wide and flat, falling off towards the middle
		const arch = [[0.185, -0.262], [0.182, -0.205], [0.155, -0.166], [0.1, -0.15], [-0.06, -0.15], [-0.115, -0.162], [-0.152, -0.196], [-0.158, -0.262]], inner = arch.map(([x, y]) => [x * 0.93, y - 0.012]);
		matt(add(new THREE.ExtrudeGeometry(new THREE.Shape([...arch, ...inner.reverse()].map(([x, y]) => new THREE.Vector2(x + X, y))), { depth: 0.13, bevelEnabled: false }), soft, 0, 0, 0.428));
		add(new THREE.ShapeGeometry(new THREE.Shape(arch.map(([x, y]) => new THREE.Vector2(x + X, y)))).rotateY(PI).scale(-1, 1, 1), '#07080c', 0, 0, 0.486, undefined, true).material.side = THREE.DoubleSide;
		let way = 0;
		f.live(0.284, 0.086, X + 0.012, -0.21, 0.469, T.lean, (c, W, H, o) => {

			const font = (h) => { c.font = `700 ${ h }px ${ FONT }`; }, M = W / 2, top = 20;
			c.fillStyle = '#07080c'; c.fillRect(0, 0, W, H);
			// The road ahead with its lines, and the car itself on it, its brake lights, too
			c.fillStyle = '#1b1e29'; c.beginPath(); c.moveTo(M - 12, top); c.lineTo(M + 12, top); c.lineTo(M + 62, H); c.lineTo(M - 62, H); c.fill();
			way = o.way * 0.12;
			for (let i = 0; i < 6; i ++) { const u = ((i + way) % 6) / 6, v = u * u, y = top + v * (H - top); c.fillStyle = '#8a93ad'; for (const s of [-1, 1]) c.fillRect(M + s * (4 + 20 * v) - 1, y, 1 + 2 * v, 2 + 8 * v); }
			const y = 51, dab = (x, v, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(M + x - w / 2), v, w, h); };
			dab(0, y - 13, 20, 7, '#2c3a4d'); dab(0, y - 15, 15, 3, '#f7f9fd'); dab(0, y - 7, 32, 11, '#f7f9fd'); dab(0, y + 3, 30, 3, '#101218'); for (const s of [-1, 1]) { dab(s * 12, y - 5, 7, 3, o.brake ? '#ff2a3c' : '#8c1420'); dab(s * 12, y + 5, 6, 4, '#101218'); }
			if (o.boost) for (let i = 0; i < 4; i ++) dab(Math.sin(o.time * 31 + i * 2) * 15, y + 8 + i * 3, 3, 3, i % 2 ? '#8fe8ff' : '#ffffff');
			// Speed on the left, the battery, which is the nitro, on the right. Below both what it takes or gives back
			c.textAlign = 'center'; c.fillStyle = '#ffffff'; font(36); c.fillText(Math.round(o.kmh), 60, 38); font(13); c.fillStyle = '#8a93ad'; c.fillText('km/h', 60, 51);
			const B = W - 84, charge = Math.max(0, Math.min(1, o.nitro)); c.fillStyle = '#8a93ad'; c.fillRect(B, 14, 50, 20); c.fillRect(B + 50, 20, 3, 8); c.fillStyle = '#07080c'; c.fillRect(B + 2, 16, 46, 16); c.fillStyle = o.boost ? '#6ff0ff' : charge < 0.2 ? '#ff4a5a' : '#4fe08a'; c.fillRect(B + 3, 17, Math.round(44 * charge), 14);
			c.fillStyle = '#ffffff'; font(17); c.fillText(o.boost ? 'LUDICROUS' : `${ Math.round(charge * 100) } %`, B + 25, 51);
			c.fillStyle = '#242838'; c.fillRect(30, 62, 60, 4); c.fillStyle = o.gas < 0 ? '#4fe08a' : '#ffffff'; c.fillRect(o.gas < 0 ? 60 + 30 * o.gas : 60, 62, 30 * Math.abs(o.gas), 4);
			c.fillStyle = '#242838'; c.fillRect(B - 5, 62, 60, 4); c.fillStyle = '#ffb52e'; c.fillRect(B - 5, 62, 60 * Math.min(1, o.heat), 4);

		});

		// What there is to play, all home-made: icon of each, about 20 pixels high, around the middle
		const put = (c, color, ...L) => { c.fillStyle = color; for (const [x, y, w, h] of L) c.fillRect(x, y, w, h); }, disc = (c, color, x, y, r, a = 0, e = 7) => { c.fillStyle = color; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, e); c.fill(); };
		const games = [
			['THE WAFFLER', 'WILD CRUNCH', '#5a6478', (c) => { for (const s of [-1, 1]) { c.save(); c.rotate(s * 0.7); put(c, '#dfe4ee', [-1, -14, 3, 22]); put(c, '#7a3b1c', [-4, 6, 9, 2]); c.restore(); } put(c, '#e9a84c', [-7, -6, 14, 14]); put(c, '#a8641f', [-3, -6, 1, 14], [2, -6, 1, 14], [-7, -2, 14, 1], [-7, 3, 14, 1]); }],
			['CAT DESSERT', 'NINE SCOOPS', '#2f8fd0', (c) => { put(c, '#ffb13a', [-8, -5, 16, 12], [-8, -10, 4, 5], [4, -10, 4, 5]); put(c, '#1b1c25', [-5, -2, 2, 4], [3, -2, 2, 4]); put(c, '#ff7ab8', [-1, 2, 2, 2]); }],
			['FLANOUT', 'SHELTER', '#7a8a4a', (c) => { put(c, '#ffd66a', [-7, -4, 14, 11]); put(c, '#9a4a18', [-6, -7, 12, 4], [-7, -3, 2, 4], [3, -3, 2, 6]); put(c, '#eef1fa', [-10, 7, 20, 2]); }],
			['CUPCAKEHEAD', 'DON\'T DEAL WITH THE BAKER', '#ffd21f', (c) => { put(c, '#c83a4a', [-6, 1, 12, 8]); disc(c, '#fff2f8', 0, -2, 8, PI, PI * 2); put(c, '#fff2f8', [-9, -2, 18, 3]); disc(c, '#e0142c', 0, -11, 3); put(c, '#1b1c25', [-4, 3, 2, 3], [2, 3, 2, 3]); }],
			['STARJELLY', 'VALLEY', '#2a8a5a', (c) => { disc(c, '#c86bff', 0, 4, 9, PI, PI * 2); put(c, '#c86bff', [-9, 3, 18, 5]); put(c, '#f0c8ff', [-5, -2, 3, 3]); put(c, '#ffe14a', [-1, -11, 2, 6], [-3, -9, 6, 2]); }],
			['DRIFTOPIA', 'YOU ARE HERE', '#ff6fb5', (c) => { put(c, '#d8202a', [-10, -2, 20, 6]); put(c, '#ffffff', [-5, -7, 10, 5]); disc(c, '#1b1c25', -6, 5, 3.5); disc(c, '#1b1c25', 6, 5, 3.5); }],
		];
		const Y = -0.232, Z = 0.436, lean = 0.1, S = -0.108;
		const frame = box(0.292, 0.182, 0.012, S, Y, Z + 0.008, black); frame.rotation.x = lean; shiny(frame); const edge = box(0.297, 0.187, 0.006, S, Y, Z + 0.012, silver); edge.rotation.x = lean; shiny(edge); box(0.08, 0.06, 0.05, S, Y, Z + 0.04, black);
		let rolled = 0, stood = 0;
		f.live(0.28, 0.17, S, Y, Z, lean, (c, W, H, o) => {

			const font = (h) => { c.font = `700 ${ h }px ${ FONT }`; }, at = (x, y, size, draw) => { c.save(); c.translate(x, y); c.scale(size, size); draw(c); c.restore(); };
			if (o.kmh > 2) rolled = o.time; stood = o.time - rolled;
			const n = Math.floor(o.time / 7) % games.length, [name, more, color, icon] = games[n], x0 = 134, w = W - x0 - 7;
			c.fillStyle = '#0d0e14'; c.fillRect(0, 0, W, H); c.textAlign = 'left'; c.fillStyle = '#8a93ad'; font(11); c.fillText('P R N D', 8, 10); c.textAlign = 'right'; c.fillText('21°', W - 8, 10);
			c.save(); c.beginPath(); c.rect(x0, 14, w, 88); c.clip();
			if (stood > 2) {   // parked: somebody plays, a biscuit with a mouth after the dots, a marshmallow after the biscuit

				const u = stood * 34 % (w + 70), eat = Math.abs(Math.sin(o.time * 9)) * 0.7;
				c.fillStyle = '#05050c'; c.fillRect(x0, 14, w, 88); c.fillStyle = '#3a4cff'; c.fillRect(x0 + 2, 38, w - 4, 2); c.fillRect(x0 + 2, 76, w - 4, 2);
				for (let i = 0; i < 9; i ++) if (i * 13 + 6 > u - 2) disc(c, '#ffd6a0', x0 + i * 13 + 6, 58, 2);
				disc(c, '#ffc23a', x0 + u, 58, 11, eat, PI * 2 - eat); put(c, '#ff9ad0', [x0 + u - 46, 48, 19, 20]); put(c, '#ffffff', [x0 + u - 41, 52, 4, 6], [x0 + u - 33, 52, 4, 6]); put(c, '#1b1c25', [x0 + u - 39, 54, 2, 3], [x0 + u - 31, 54, 2, 3]);
				c.textAlign = 'center'; font(15); c.fillStyle = '#ffffff'; c.fillText(`1UP  ${ Math.floor(stood * 34 / 13) * 10 }`, x0 + w / 2, 30);

			} else {

				c.fillStyle = color; c.fillRect(x0, 14, w, 88); c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(x0, 62, w, 40); at(x0 + w / 2, 40, 1.75, icon);
				c.textAlign = 'center'; c.fillStyle = '#ffffff'; font(20); c.fillText(name, x0 + w / 2, 79, w - 6); font(12); c.fillText(more, x0 + w / 2, 90, w - 6); c.fillStyle = '#ffe14a'; font(10); c.fillText('PLAY IN PARK', x0 + w / 2, 100);

			}
			c.restore();
			const step = (W - 14) / games.length;
			games.forEach(([, , back, draw], i) => { const x = 7 + i * step; c.fillStyle = i === n ? '#ffffff' : '#0d0e14'; c.fillRect(x, 106, step - 3, 31); c.fillStyle = back; c.fillRect(x + 1, 107, step - 5, 29); at(x + (step - 3) / 2, 122, 0.95, draw); });
			put(c, '#c8cede', [W / 2 - 42, 142, 11, 7], [W / 2 - 15, 145, 11, 4], [W / 2 - 13, 142, 7, 3], [W / 2 + 12, 142, 4, 7], [W / 2 + 18, 142, 4, 7], [W / 2 + 38, 142, 10, 2], [W / 2 + 38, 147, 10, 2]);
			c.textAlign = 'left'; c.fillStyle = '#c8cede'; font(11); c.fillText('◂ 21 ▸', 8, 149); c.textAlign = 'right'; c.fillText('◂ 21 ▸', W - 8, 149);

		});
		f.screen(0.134, 0.097, S + 0.14 - 0.0075 - 0.067, Y + 0.085 - 0.0155 - 0.0485, Z + 0.021 * Math.tan(lean) - 0.002, lean);

		// Below it the shelf for two phones, walnut, and the white armrest
		matt(slab(0.2, [[0.5, -0.34], [0.46, -0.345], [0.43, -0.44], [0.34, -0.47], [0.34, -0.7], [0.5, -0.7]], grip, S)); shiny(box(0.17, 0.004, 0.006, S, -0.345, 0.458, silver));
		for (const s of [-1, 1]) { const m = box(0.07, 0.1, 0.006, S + s * 0.043, -0.392, 0.437, '#0a0b10'); m.rotation.x = 0.3; }
		shiny(box(0.19, 0.02, 0.22, S, -0.475, 0.23, wood), 30); hide(box(0.2, 0.06, 0.4, S, -0.465, -0.08, white));

		// The yoke: two horns, a flat bar below, a pad that gets narrower downwards with a dab of meringue on it
		const g = f.yoke(X, -0.262, 0.375, 0.32, 1.25), part = (points, z, color, depth) => { const m = k.plate(points, z, color, depth); g.add(m); return matt(m); };
		const side = [[0.112, 0.064, 0], [0.124, 0.084, 0], [0.142, 0.088, 0], [0.155, 0.07, 0], [0.16, 0.02, 0], [0.158, -0.04, 0], [0.146, -0.078, 0], [0.118, -0.093, 0], [0, -0.096, 0]];
		matt(bundle(twice(0.0145, ...side), grip, g)); g.scale.set(0.86, 0.9, 0.9);
		for (const s of [-1, 1]) {

			part([[0.04, 0.05], [0.118, 0.056], [0.152, 0.04], [0.154, 0.006], [0.05, 0.012]].map(([x, y]) => [s * x, y]), -0.007, soft, 0.012);
			shiny(bundle(tube(0.0022, [s * 0.056, 0.01, -0.009], [s * 0.15, 0.005, -0.009]), silver, g));
			shiny(round(0.0085, 0.01, s * 0.094, 0.032, -0.01, '#4a4d59', g)); box(0.004, 0.015, 0.004, s * 0.094, 0.032, -0.017, silver, g);
			for (const [x, y] of [[0.128, 0.036], [0.128, 0.02], [0.07, 0.038]]) { const m = add(new THREE.CircleGeometry(0.0042, 3).rotateY(PI), lit, s * x, y, -0.0085, g, true); m.rotation.z = s > 0 ? 0 : PI; }

		}
		shiny(part([[-0.053, 0.052], [-0.043, 0.063], [0.043, 0.063], [0.053, 0.052], [0.05, 0.004], [0.036, -0.094], [-0.036, -0.094], [-0.05, 0.004]], -0.014, '#1d1f26', 0.022), 20);
		shiny(part([[-0.05, 0.05], [-0.041, 0.059], [0.041, 0.059], [0.05, 0.05], [0.045, 0.0], [0.034, -0.032], [-0.034, -0.032], [-0.045, 0.0]], -0.022, grip, 0.01), 20);
		shiny(bundle([-1, 1].flatMap((s) => tube(0.0018, [s * 0.05, 0.0, -0.0155], [s * 0.036, -0.092, -0.0155])), silver, g));
		const dab = (parent, r, x, y, z, flatter = 1) => { const m = group(x, y, z, parent); m.scale.z = flatter; for (const [i, [q, h]] of [[1, 0], [0.8, 0.55], [0.52, 1.05]].entries()) { const e = add(new THREE.TorusGeometry(r * q * 0.6, r * 0.42, 6, 12).rotateX(PI / 2), i === 1 ? '#ffd7ec' : '#ffffff', 0, r * h, 0, m); shiny(e, 20); } shiny(add(new THREE.ConeGeometry(r * 0.4, r * 0.9, 8), '#ffffff', 0, r * 1.65, 0, m), 20); return m; };
		dab(g, 0.0125, 0, 0.005, -0.024, 0.35);
		matt(bundle(tube(0.024, [X, -0.285, 0.395], [X, -0.315, 0.52]), black));

		// Around it: dark pillars, frameless mirror, white doors with walnut, and a meringue on a thread
		T.cage({ half: 0.53, low: -0.2, high: 0.17, z0: 0.68, z1: 0.27, thick: 0.04, color: '#3a3c46', door: white, roof: false, mirror: false });
		for (const s of [-1, 1]) { shiny(box(0.02, 0.03, 0.9, s * 0.52, -0.25, 0.1, wood), 30); box(0.07, 0.016, 0.03, s * 0.57, -0.165, 0.56, black); k.gloss(box(0.115, 0.08, 0.05, s * 0.655, -0.135, 0.55, b), sheen, 26); box(0.1, 0.066, 0.006, s * 0.655, -0.135, 0.522, GLASS); }
		box(1.1, 0.03, 0.06, 0, 0.185, 0.29, '#3a3c46');
		shiny(box(0.16, 0.044, 0.012, 0, 0.118, 0.4, black)); shiny(box(0.154, 0.038, 0.004, 0, 0.118, 0.393, GLASS)); box(0.02, 0.05, 0.014, 0, 0.16, 0.405, black);
		dab(T.hang(0, 0.096, 0.4, 0.038), 0.014, 0, -0.03, 0);
		f.wiper(0.46, -0.19, 0.7, 0.42, 0.95); f.wiper(-0.01, -0.19, 0.7, 0.42, 0.95);

	},

	// All liquorice: a black dashboard of twisted sticks, allsorts for buttons, the rev counter out on the bonnet, behind it the supercharger
	muscle(k, f) {

		const T = inside(k, f, 'muscle'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole } = T, black = '#2b1d3a', soft = '#171020', w = C.white;
		// The bonnet as outside
		shiny(box(1.1, 0.16, 0.81, 0, 0.68, 0.82, black, out)); for (const x of [-0.17, 0.17]) box(0.18, 0.02, 0.83, x, 0.77, 0.82, C.pink, out);
		shiny(box(0.36, 0.16, 0.4, 0, 0.84, 0.75, '#e9e6f4', out)); bundle(Array.from({ length: 6 }, (_, i) => brick(0.37, 0.165, 0.012, 0, 0.84, 0.58 + i * 0.066)), '#a8a2bd', out);
		round(0.05, 0.09, 0.36, 0.915, 0.62, DARK, out); box(0.03, 0.12, 0.05, 0.36, 0.82, 0.62, DARK, out); f.gauge(0.045, 0.36, 0.915 - 1.08, 0.773, 0, { most: 7, step: 0.5, named: 1, red: 6, unit: 'RPM', plain: true }, revs);   // on the bonnet, as they did it then

		T.dash(1.04, soft, { high: -0.21 }); T.floor(DARK);
		for (const [i, y] of [-0.235, -0.36].entries()) shiny(bundle(Array.from({ length: 34 }, (_, j) => brick(0.036, 0.013, 0.013, 0.5 - j * 0.0303, y, on(y) - 0.004, 0, 0, i ? 0.6 : -0.6)), '#3c2752'), 30);   // twisted sticks
		clock(0.047, X + 0.062, -0.297, { most: 240, step: 20, named: 3, red: 999, unit: 'km/h', plain: true }, kmh, C.pink, 0.006);
		clock(0.047, X - 0.062, -0.297, { most: 1, step: 0.125, named: 99, red: 9, unit: 'FIZZ', plain: true }, nitro, C.yellow, 0.006);
		clock(0.026, X + 0.15, -0.29, small('H', 0.9), heat, '#7fe3ff'); clock(0.026, X - 0.15, -0.29, small('O'), oil, '#7fe3ff');
		T.map(0.135, 0.092, -0.09, -0.298, C.pink);
		// Allsorts as knobs: layers of coconut and liquorice
		for (const [i, c] of [C.pink, C.yellow, '#7fe3ff', '#ff9a3a'].entries()) for (let j = 0; j < 5; j ++) { const y = -0.29, x = -0.235 - i * 0.052; box(0.034, 0.034, 0.007, x, y, on(y) - 0.004 - j * 0.007, j % 2 ? soft : c); }
		T.label('LICKETY SPLIT', 0.19, 0.022, -0.315, -0.336, C.pink, null, 0.95);

		// The wheel: one stick bent round, an allsort in the middle
		const g = f.wheel(0.136, 0.0105, X, -0.272, 0.345, 0.32, '#1c1328', C.pink);
		shiny(bundle(spokes(40).map((a) => brick(0.022, 0.006, 0.023, Math.cos(a) * 0.136, Math.sin(a) * 0.136, 0, 0, 0, a + 0.7)), '#4a3163', g), 40);
		for (const a of [0, PI, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.12, 0.024, 0.006, 0.072, 0, 0.004, CHROME, arm)); for (const x of [0.055, 0.08, 0.105]) round(0.006, 0.008, x, 0, 0.003, DARK, arm); }
		round(0.036, 0.02, 0, 0, 0, C.pink, g); round(0.024, 0.024, 0, 0, -0.001, DARK, g); round(0.011, 0.028, 0, 0, -0.002, w, g);
		// The gear lever: a stick of liquorice in pink and black
		box(0.2, 0.1, 0.5, -0.02, -0.56, 0.2, soft); shiny(bundle(Array.from({ length: 9 }, (_, i) => new THREE.CylinderGeometry(0.0115, 0.0115, 0.011, 8).translate(-0.02 + i * 0.001, -0.5 + i * 0.0215, 0.33 + i * 0.003)), C.pink)); shiny(bundle(Array.from({ length: 9 }, (_, i) => new THREE.CylinderGeometry(0.0115, 0.0115, 0.0105, 8).translate(-0.02 + i * 0.001, -0.489 + i * 0.0215, 0.33 + i * 0.003)), soft));
		T.ball(0.021, -0.012, -0.303, 0.357, w);

		T.cage({ half: 0.5, low: -0.21, high: 0.17, z0: 0.61, z1: 0.24, color: black, lining: '#3a2850', door: soft });
		for (const x of [-0.17, 0.17]) box(0.16, 0.004, 0.8, x, 0.168, -0.14, C.pink);
		T.mirror(-0.02, 0.1, 0.33); f.dice(-0.02, 0.075, 0.32, C.pink, C.yellow);
		f.wiper(0.44, -0.2, 0.63, 0.4, 0.75); f.wiper(0.02, -0.2, 0.63, 0.4, 0.75);

	},

	// A counter on wheels: a dashboard of wafer, scoops around the gauges, cones and a till, the box with the jingle, awning above the windscreen
	eiswagen(k, f) {

		const T = inside(k, f, 'eiswagen'), { box, add, bundle, X, shiny, round, flat, clock, on, group, pole, ball } = T, mint = '#8ff0cc', wafer = '#f0b468', edge = '#c98338', w = C.white;
		shiny(T.dash(1.1, mint, { front: 0.5, high: -0.215, lean: 0.16, deep: 0.8 })); T.floor('#5a2a86', 1.1);
		box(1.1, 0.018, 0.05, 0, -0.207, 0.53, w);
		// Wafer all across
		flat(1.08, 0.125, 0, -0.31, 0.006, wafer); bundle([...Array.from({ length: 27 }, (_, i) => brick(0.005, 0.125, 0.006, 0.52 - i * 0.04, -0.31, on(-0.31) - 0.007, T.lean)), ...[0, 1, 2, 3].map((i) => brick(1.08, 0.005, 0.006, 0, -0.26 - i * 0.033, on(-0.26 - i * 0.033) - 0.007, T.lean))], edge);
		T.front -= 0.005;
		// Gauges as scoops, with a rim that has melted a little
		const scoop = (r, x, y, color, scale, of) => { clock(r, x, y, scale, of, color, 0.011); for (const [a, l] of [[-0.02, 0.02], [0.018, 0.03], [0.034, 0.014]]) box(0.013, l, 0.012, x + a, y - r - l / 2, on(y - r) - 0.012, color); };
		scoop(0.047, X, -0.292, C.pink, { most: 200, step: 20, named: 2, red: 999, unit: 'km/h', pale: true }, kmh);
		scoop(0.028, X + 0.105, -0.3, '#fff3c0', small('N'), nitro); scoop(0.028, X - 0.105, -0.3, '#b98cff', small('H', 0.9), heat);
		f.leds(12, X, -0.2, 0.503, 0.017, '#ff5fb0', '#ffe0ef');   // sprinkles
		T.map(0.13, 0.09, 0.005, -0.3, C.pink);
		// The jingle, and what it costs
		flat(0.12, 0.09, -0.155, -0.3, 0.02, '#ff9ccc'); T.words('JINGLES', 0.1, 0.02, -0.155, -0.272, on(-0.272) - 0.0225, T.lean, '#5a2a86', null, 0.95);
		for (let i = 0; i < 6; i ++) { const y = -0.297 - (i > 2 ? 0.026 : 0); T.round(0.0095, 0.012, -0.12 - i % 3 * 0.035, y, on(y) - 0.026, ['#ffd23a', '#6ff0ff', '#8fe36a', '#ff3b5c', '#ffffff', '#b98cff'][i], undefined, true); }
		T.words(['1 SCOOP  1', '2 SCOOPS 2', 'ALL     99'], 0.12, 0.088, -0.295, -0.3, on(-0.3) - 0.009, T.lean, '#5a2a86', '#fffbe8', 0.8);
		// On top: cones in a rack, a cup with spoons, a bell
		for (const [i, c] of [C.pink, w, mint].entries()) { const x = -0.22 - i * 0.085; T.ring(0.026, 0.004, x, -0.13, 0.6, CHROME).rotation.x = PI / 2; add(new THREE.ConeGeometry(0.026, 0.09, 9).rotateX(PI), wafer, x, -0.153, 0.6); ball(0.03, x, -0.095, 0.6, c); if (i === 1) ball(0.01, x, -0.06, 0.6, C.red); }
		box(0.27, 0.006, 0.02, -0.305, -0.131, 0.632, CHROME);
		shiny(add(new THREE.SphereGeometry(0.03, 12, 6, 0, PI * 2, 0, PI / 2), '#ffd23a', 0.03, -0.2, 0.555)); ball(0.006, 0.03, -0.167, 0.555, CHROME);
		pole(0.018, 0.05, 0.42, -0.172, 0.56, C.pink, undefined, 0.024); for (const [i, c] of ['#6ff0ff', '#ffd23a', '#8fe36a'].entries()) box(0.007, 0.07, 0.003, 0.412 + i * 0.009, -0.13, 0.56, c).rotation.z = (i - 1) * 0.25;

		// A large thin wheel, white, with a cone from above in the middle
		const g = f.wheel(0.16, 0.0085, X, -0.292, 0.35, 0.5, w, C.pink);
		for (const a of [0.35, PI - 0.35, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; box(0.15, 0.017, 0.008, 0.08, 0, 0.004, mint, arm); }
		round(0.044, 0.018, 0, 0, 0, C.pink, g); round(0.034, 0.02, 0, 0, -0.002, '#fff3c0', g); ball(0.01, 0, 0, -0.014, C.red, g);
		T.pipe(0.0055, CHROME, [X - 0.03, -0.31, 0.42], [X - 0.17, -0.27, 0.4]); ball(0.014, X - 0.175, -0.268, 0.4, C.pink);

		T.cage({ half: 0.545, low: -0.22, high: 0.19, z0: 0.68, z1: 0.52, color: w, lining: '#ffe6f2', door: mint, big: 1.7 });
		// The awning, with scallops
		for (let i = 0; i < 12; i ++) { const c = i % 2 ? w : C.pink, x = -0.5 + i * 0.091; box(0.091, 0.034, 0.006, x, 0.165, 0.5, c); add(new THREE.CircleGeometry(0.0455, 10, PI, PI).rotateY(PI), c, x, 0.149, 0.5).material.side = THREE.DoubleSide; }
		// A cherry on its stalk
		const d = T.hang(-0.09, 0.13, 0.46, 0.07, '#4f9a2a'); ball(0.021, 0, -0.018, 0, C.red, d); ball(0.005, 0.008, -0.01, -0.017, '#ffc0cc', d); box(0.022, 0.003, 0.012, 0.012, 0.002, 0, '#6fc23a', d).rotation.z = 0.5;
		f.wiper(0.5, -0.2, 0.69, 0.45, 0.4); f.wiper(0, -0.2, 0.69, 0.45, 0.4);

	},

	// The bus: a flat wheel as large as a table, an orange slice in the middle, a dashboard bent round the driver, the box for tickets and rules on signs
	zitrusbus(k, f) {

		const T = inside(k, f, 'zitrusbus'), { box, add, bundle, X, shiny, round, flat, clock, on, group, pole, ball } = T, lemon = '#ffe11f', peel = '#f5b800', soft = '#3b4152', grey = '#565d72', w = C.white;
		T.dash(1.28, grey, { front: 0.55, high: -0.25, lean: 0.35, deep: 0.8 }); T.floor('#2b1650', 1.28);
		box(1.28, 0.02, 0.05, 0, -0.243, 0.58, C.lime);
		// The desk of the driver, higher than the rest
		k.slab(0.52, [[0.72, -0.24], [0.6, -0.205], [0.545, -0.205], [0.53, -0.22], [0.43, -0.44], [0.72, -0.44]], soft, X); Object.assign(T, { front: 0.531, high: -0.215, lean: 0.42 });
		clock(0.055, X, -0.3, { most: 160, step: 10, named: 4, red: 999, unit: 'km/h', plain: true }, kmh, lemon, 0.005);
		clock(0.031, X + 0.105, -0.285, small('N'), nitro, C.orange); clock(0.031, X - 0.105, -0.285, small('H', 0.9), heat, C.orange);
		for (const s of [-1, 1]) T.keys(['#8fe36a', '#ffd23a', '#ff3b5c'], X + s * 0.19 + 0.026, -0.265, 0.026); T.keys(['#6ff0ff', '#ffffff', '#ff9a3a'], X + 0.216, -0.3, 0.026); T.keys(['#6ff0ff', '#ffffff', '#ff9a3a'], X - 0.164, -0.3, 0.026);
		T.words('DOORS', 0.07, 0.016, X - 0.19, -0.24, on(-0.24) - 0.003, T.lean, '#f2f5ff', null, 1);
		// The timetable is the small map; beside it the tickets, with one sticking out, and a dish for the change
		Object.assign(T, { front: 0.55, high: -0.25, lean: 0.35 });
		box(0.17, 0.128, 0.03, -0.115, -0.245, 0.56, DARK).rotation.x = 0.2; f.screen(0.152, 0.11, -0.115, -0.245, 0.543, 0.2);
		shiny(box(0.13, 0.16, 0.12, -0.3, -0.26, 0.57, lemon)); box(0.1, 0.05, 0.004, -0.3, -0.215, 0.508, '#24123f'); T.words('1 LEMON', 0.09, 0.03, -0.3, -0.215, 0.505, 0, '#8fe36a', '#101a10', 0.8);
		box(0.07, 0.012, 0.004, -0.3, -0.262, 0.508, DARK); box(0.05, 0.05, 0.002, -0.3, -0.288, 0.503, '#fffbe8'); bundle([0, 1, 2].map((i) => brick(0.036, 0.003, 0.002, -0.3, -0.28 - i * 0.009, 0.501)), '#8a8494');
		round(0.045, 0.008, -0.48, -0.245, 0.56, CHROME).rotation.x = PI / 2; for (const [i, c] of ['#ffd23a', '#d3d8e4', '#e39a4e', '#ffd23a'].entries()) round(0.011, 0.004, -0.465 - i * 0.012, -0.238, 0.545 + i % 2 * 0.025, c).rotation.x = PI / 2;
		// A microphone on its neck
		T.pipe(0.004, DARK, [X + 0.27, -0.22, 0.58], [X + 0.29, -0.12, 0.54], [X + 0.25, -0.06, 0.47]); ball(0.014, X + 0.245, -0.055, 0.46, DARK);

		const g = f.wheel(0.2, 0.0115, X, -0.335, 0.36, 0.95, '#2a2d3a', lemon), pulp = '#ff9a1f';
		for (const a of [0.5, PI - 0.5, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; box(0.18, 0.022, 0.01, 0.1, 0, 0.006, '#2a2d3a', arm); }
		round(0.068, 0.02, 0, 0, 0, pulp, g); round(0.062, 0.022, 0, 0, -0.001, '#fff3d8', g); bundle(spokes(8).map((a) => { const c = new THREE.CircleGeometry(0.05, 4, -0.33, 0.66).rotateY(PI); c.translate(-0.006, 0, 0); return c.rotateZ(a).translate(0, 0, -0.0135); }), pulp, g);

		T.cage({ half: 0.64, low: -0.27, high: 0.24, z0: 0.74, z1: 0.68, thick: 0.05, color: lemon, lining: w, door: peel, mirror: false });
		// Mirrors that hang down like ears, sun blind, signs for the passengers
		for (const s of [-1, 1]) { T.pipe(0.01, DARK, [s * 0.62, 0.22, 0.74], [s * 0.56, 0.2, 0.86], [s * 0.56, 0.13, 0.87]); box(0.12, 0.22, 0.04, s * 0.56, 0.05, 0.87, DARK); box(0.105, 0.13, 0.006, s * 0.56, 0.085, 0.848, GLASS); box(0.105, 0.06, 0.006, s * 0.56, -0.02, 0.848, GLASS); }
		box(0.6, 0.085, 0.006, 0.28, 0.2, 0.66, '#2f8f4a'); box(0.6, 0.008, 0.01, 0.28, 0.157, 0.66, w);   // the blind
		T.words(['PLEASE DO NOT', 'SQUEEZE THE DRIVER'], 0.32, 0.062, 0.3, 0.198, 0.655, 0, '#24123f', lemon, 0.78);
		// A lemon with its leaf
		const d = T.hang(-0.02, 0.2, 0.62, 0.07); const l = shiny(add(new THREE.SphereGeometry(0.024, 10, 8), lemon, 0, -0.024, 0, d)); l.scale.y = 1.25; box(0.026, 0.004, 0.014, 0.014, 0.004, 0, '#54c21c', d).rotation.z = 0.5;
		// The bar to hold on to, beside the driver
		T.pipe(0.012, lemon, [-0.06, -0.7, 0.3], [-0.06, -0.38, 0.32], [-0.5, -0.36, 0.34]);
		f.wiper(0.55, -0.24, 0.76, 0.52, 0.12); f.wiper(0.02, -0.24, 0.76, 0.52, 0.12);

	},

	// The trucker's living room: a dashboard broken off a bar of chocolate, a fringe with pompoms, the radio on its curly lead, a cord for the horn, a marshmallow that rides along
	sattelzug(k, f) {

		const T = inside(k, f, 'sattelzug'), { box, add, bundle, X, shiny, round, flat, clock, on, group, pole, ball } = T, choc = '#5b2a16', milk = '#8a4a28', berry = '#e8337f', gold = '#ffc93c', w = C.white;
		T.dash(1.14, choc, { front: 0.55, high: -0.23, lean: 0.25, deep: 0.8, drop: 0.5 }); T.floor('#2a1420', 1.2);
		// Pieces of the bar on the shelf and below the gauges, icing that has run over the edge
		shiny(bundle(Array.from({ length: 18 }, (_, i) => i < 9 ? brick(0.112, 0.012, 0.09, -0.496 + i * 0.124, -0.226, 0.63) : brick(0.112, 0.06, 0.012, -0.496 + (i - 9) * 0.124, -0.412, on(-0.412) - 0.006, T.lean)), milk), 25);
		shiny(box(1.14, 0.02, 0.03, 0, -0.232, 0.556, C.pink)); bundle(Array.from({ length: 24 }, (_, i) => { const h = 0.014 + (i * 5 % 4) * 0.009, y = -0.24 - h / 2; return brick(0.03, h, 0.012, -0.55 + i * 0.0478, y, on(y) - 0.006, T.lean); }), C.pink);
		clock(0.047, X + 0.056, -0.315, { most: 160, step: 20, named: 2, red: 999, unit: 'km/h', pale: true }, kmh, gold); clock(0.047, X - 0.056, -0.315, { most: 3, step: 0.25, named: 4, red: 2.5, unit: 'x1000', pale: true }, revs, gold);
		for (const [i, [unit, of]] of [['N', nitro], ['H', heat], ['O', oil], ['V', volts]].entries()) clock(0.0225, X + (i < 2 ? 0.135 + i * 0.056 : -0.135 - (i - 2) * 0.056), -0.31, small(unit), of, gold);
		T.map(0.14, 0.096, -0.1, -0.325, gold); T.keys(['#ff9a3a', '#ff9a3a', '#ffd23a', '#ff3b5c', '#8fe36a', '#6ff0ff'], -0.21, -0.295, 0.028); T.keys(['#ffffff', '#ffd23a', '#ff9a3a', '#ff9a3a', '#6ff0ff', '#8fe36a'], -0.21, -0.325, 0.028);
		T.label(['ROCKY'], 0.16, 0.034, -0.27, -0.362, berry, '#fff0d8', 0.95);   // the name plate
		// A marshmallow with a face, on its own little cushion
		box(0.075, 0.012, 0.06, -0.2, -0.213, 0.62, berry); const mm = pole(0.026, 0.05, -0.2, -0.182, 0.62, w); mm.rotation.y = 0.3; for (const s of [-1, 1]) box(0.006, 0.009, 0.003, -0.192 + s * 0.009, -0.172, 0.5935, DARK); box(0.014, 0.003, 0.003, -0.192, -0.187, 0.5935, berry);
		// A mug of cocoa
		pole(0.024, 0.055, -0.33, -0.19, 0.61, '#6ff0ff'); pole(0.02, 0.002, -0.33, -0.162, 0.61, choc); T.ring(0.016, 0.004, -0.36, -0.19, 0.61, '#6ff0ff');

		const g = f.wheel(0.19, 0.0115, X, -0.33, 0.37, 0.75, choc, gold);
		for (const a of [0.1, PI - 0.1, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.17, 0.026, 0.008, 0.095, 0, 0.006, CHROME, arm)); }
		shiny(box(0.09, 0.09, 0.02, 0, 0, 0, choc, g)); for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) shiny(box(0.038, 0.038, 0.01, x * 0.021, y * 0.021, -0.014, milk, g), 25);
		ball(0.017, 0.12, 0.147, -0.022, berry, g);   // the knob for turning with one hand
		// Gear lever with its splitter
		T.pipe(0.007, CHROME, [-0.06, -0.62, 0.36], [-0.02, -0.46, 0.42], [-0.02, -0.36, 0.435]); ball(0.022, -0.02, -0.348, 0.437, C.red);

		T.cage({ half: 0.58, low: -0.24, high: 0.2, z0: 0.7, z1: 0.62, thick: 0.05, color: berry, lining: '#ff9ccc', door: choc, big: 2.4 });
		bundle(Array.from({ length: 23 }, (_, i) => brick(0.046, 0.04, 0.008, -0.53 + i * 0.048, 0.175, 0.585)), berry); for (const odd of [0, 1]) bundle(Array.from({ length: 12 - odd }, (_, i) => new THREE.SphereGeometry(0.0105, 7, 5).translate(-0.53 + (i * 2 + odd) * 0.048, 0.144 - odd * 0.008, 0.585)), odd ? gold : w);
		// Radio under the roof, its microphone on a curly lead, the cord of the horn
		box(0.2, 0.055, 0.1, -0.13, 0.165, 0.52, DARK); T.words('CH 19', 0.07, 0.028, -0.085, 0.168, 0.469, 0, '#ff4a4a', '#240608', 0.9); for (const x of [-0.16, -0.2]) round(0.012, 0.014, x, 0.168, 0.466, CHROME);
		bundle(tube(0.0035, ...Array.from({ length: 40 }, (_, i) => [-0.045 + Math.cos(i * 1.3) * 0.009 + i * 0.0014, 0.135 - Math.sin(i / 39 * PI) * 0.09, 0.49 + Math.sin(i * 1.3) * 0.009])), DARK); box(0.034, 0.05, 0.022, 0.015, 0.12, 0.49, DARK);
		T.pipe(0.003, gold, [0.5, 0.2, 0.5], [0.44, 0.09, 0.5]); T.ring(0.014, 0.004, 0.437, 0.075, 0.5, gold);
		// Cherries
		const d = T.hang(-0.24, 0.13, 0.55, 0.05, '#4f9a2a'); for (const s of [-1, 1]) { box(0.002, 0.03, 0.002, s * 0.009, -0.012, 0, '#4f9a2a', d).rotation.z = s * 0.6; ball(0.016, s * 0.019, -0.036, 0, C.red, d); }
		f.wiper(0.52, -0.22, 0.72, 0.48, 0.18); f.wiper(0.02, -0.22, 0.72, 0.48, 0.18);

	},

	// Everything that can be had for money: pistachio leather quilted with gold, a huge screen in a golden frame, the tallest tower in the world as an ornament, a chandelier, a sky full of stars
	gliederzug(k, f) {

		const T = inside(k, f, 'gliederzug'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole, ball } = T, green = '#a6cf3a', deep = '#6f9427', choc = '#4a2010', gold = '#ffc93c', cream = '#fff3d6';
		// The long bonnet with its golden strip and the pistachio
		shiny(box(0.66, 0.1, 0.6, 0, 1, 1.4, green, out)).rotation.x = 0.05; shiny(box(0.08, 0.03, 0.6, 0, 1.06, 1.4, gold, out)).rotation.x = 0.05; box(0.8, 0.5, 0.6, 0, 0.72, 1.4, green, out);
		add(new THREE.SphereGeometry(0.07, 8, 6).scale(0.8, 0.9, 1.5), '#8a6a3a', 0, 1.1, 1.64, out); add(new THREE.SphereGeometry(0.055, 8, 6).scale(0.8, 0.9, 1.5), green, 0, 1.13, 1.62, out);
		for (const s of [-1, 1]) { box(0.32, 0.08, 0.62, s * 0.56, 0.78, 1.26, green, out); const l = add(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10).rotateX(PI / 2), gold, s * 0.55, 0.9, 1.52, out); shiny(l); }

		T.dash(1.14, choc, { front: 0.54, high: -0.225, lean: 0.2, deep: 0.76, drop: 0.5 }); T.floor(choc, 1.2);
		// Quilted leather on top and below, with golden seams and studs
		shiny(box(1.14, 0.014, 0.2, 0, -0.221, 0.655, green), 20); shiny(box(1.14, 0.008, 0.012, 0, -0.226, 0.54, gold));
		bundle(Array.from({ length: 19 }, (_, i) => [-1, 1].map((s) => brick(0.004, 0.003, 0.2, -0.54 + i * 0.06, -0.213, 0.655, 0, s * 0.3))).flat(), deep);
		shiny(flat(1.14, 0.09, 0, -0.42, 0.01, green), 20); bundle(Array.from({ length: 19 }, (_, i) => [-1, 1].map((s) => brick(0.003, 0.1, 0.003, -0.54 + i * 0.06, -0.42, on(-0.42) - 0.011, T.lean, 0, s * 0.58))).flat(), gold);
		clock(0.05, X + 0.058, -0.305, { most: 160, step: 20, named: 2, red: 999, unit: 'km/h', pale: true }, kmh, gold, 0.007); clock(0.05, X - 0.058, -0.305, { most: 1, step: 0.125, named: 99, red: 9, unit: 'FIZZ', pale: true }, nitro, gold, 0.007);
		clock(0.026, X + 0.148, -0.3, small('H', 0.9), heat, gold, 0.005); clock(0.026, X - 0.148, -0.3, small('O'), oil, gold, 0.005);
		shiny(flat(0.22, 0.146, -0.13, -0.305, 0.016, gold)); f.screen(0.194, 0.122, -0.13, -0.305, on(-0.305) - 0.0175, T.lean); for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) ball(0.009, -0.13 + x * 0.103, -0.305 + y * 0.066, on(-0.305) - 0.016, '#ff5fb0');
		T.label(['24 K', 'PISTACHIO'], 0.13, 0.06, -0.385, -0.3, gold, choc, 0.85); f.leds(8, -0.385, -0.35, on(-0.35) - 0.004, 0.016, '#d8ff6a', '#3a4a16');
		// The tower, and nuts in a golden bowl
		for (const [r, h, y] of [[0.026, 0.04, -0.195], [0.019, 0.05, -0.155], [0.012, 0.06, -0.105], [0.004, 0.09, -0.04]]) shiny(pole(r, h, -0.34, y, 0.64, gold, undefined, r * 0.8));
		shiny(pole(0.026, 0.03, -0.46, -0.2, 0.63, gold, undefined, 0.045)); for (let i = 0; i < 7; i ++) add(new THREE.SphereGeometry(0.0115, 6, 5).scale(1.4, 1, 1), i % 2 ? green : '#c9a266', -0.46 + Math.cos(i * 2.4) * 0.022, -0.18 + (i % 3) * 0.004, 0.63 + Math.sin(i * 2.4) * 0.022);

		const g = f.wheel(0.185, 0.012, X, -0.32, 0.36, 0.7, green, gold);
		shiny(add(new THREE.TorusGeometry(0.17, 0.003, 5, 26), gold, 0, 0, 0, g)); for (const a of [0.45, PI - 0.45, -0.95, PI + 0.95]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.165, 0.016, 0.008, 0.09, 0, 0.005, gold, arm)); }
		shiny(round(0.05, 0.018, 0, 0, 0, gold, g)); round(0.041, 0.02, 0, 0, -0.001, choc, g); add(new THREE.SphereGeometry(0.02, 8, 6).scale(1.4, 1, 0.5), green, 0, 0, -0.012, g); box(0.05, 0.003, 0.004, 0, 0, -0.022, '#c9a266', g);
		T.pipe(0.008, gold, [-0.04, -0.62, 0.36], [-0.01, -0.37, 0.42]); ball(0.024, -0.01, -0.345, 0.425, '#ff5fb0');

		T.cage({ half: 0.575, low: -0.23, high: 0.21, z0: 0.68, z1: 0.6, thick: 0.05, color: green, lining: '#1a1440', door: deep, big: 2.4 });
		bundle(Array.from({ length: 60 }, (_, i) => brick(0.005, 0.003, 0.005, (i * 0.377 % 1 - 0.5) * 1.06, 0.209, 0.56 - (i * 0.619 % 1) * 0.7)), '#fff6c0', undefined, true);
		bundle(Array.from({ length: 34 }, (_, i) => brick(0.006, 0.03 + (i % 3) * 0.007, 0.006, -0.53 + i * 0.0321, 0.18, 0.575)), gold);   // golden fringe
		// The chandelier
		const d = T.hang(-0.03, 0.2, 0.52, 0.05, gold); shiny(add(new THREE.TorusGeometry(0.034, 0.003, 5, 16).rotateX(PI / 2), gold, 0, -0.014, 0, d)); ball(0.01, 0, -0.004, 0, gold, d); bundle([0, PI / 2].map((a) => brick(0.066, 0.003, 0.003, 0, -0.012, 0, 0, a)), gold, d);
		for (const a of spokes(6)) { const x = Math.cos(a) * 0.034, z = Math.sin(a) * 0.034; add(new THREE.OctahedronGeometry(0.007), '#e8fbff', x, -0.03, z, d, true).scale.y = 1.7; box(0.004, 0.012, 0.004, x, -0.006, z, cream, d); add(new THREE.OctahedronGeometry(0.0045), '#ffd23a', x, 0.004, z, d, true).scale.y = 1.6; }
		add(new THREE.OctahedronGeometry(0.011), '#ffd0f0', 0, -0.034, 0, d, true).scale.y = 1.8;
		f.wiper(0.52, -0.21, 0.7, 0.48, 0.18); f.wiper(0.02, -0.21, 0.7, 0.48, 0.18);

	},

	// A bottle to sit in: a white tub, the only display is in the wheel (speed, what is left of the fizz), to the left and right bubbles rise in two tubes, in front the wheels steer
	formel(k, f) {

		const T = inside(k, f, 'formel'), { box, add, bundle, out, shiny, round, group, slab } = T, w = '#f7f8ff', cy = '#19d3ff', ink = '#2a1a6e';
		// Nose, front wing, wheels
		shiny(box(0.34, 0.16, 0.9, 0, 0.3, 0.95, w, out)); box(0.24, 0.1, 0.4, 0, 0.26, 1.5, C.pink, out); box(0.08, 0.006, 0.88, 0, 0.383, 0.95, cy, out, true); box(1.3, 0.05, 0.3, 0, 0.16, 1.6, cy, out); for (const s of [-1, 1]) box(0.05, 0.18, 0.36, s * 0.64, 0.22, 1.58, C.pink, out);
		k.axle(0.98, 0.62, 0.31, 0.3, '#24123f', cy, true); for (const { w: tyre } of k.wheels) for (const x of [-0.08, 0.08]) add(new THREE.TorusGeometry(0.3, 0.012, 4, 10).rotateY(PI / 2), cy, x, 0, 0, tyre);
		for (const s of [-1, 1]) bundle([...tube(0.011, [s * 0.16, 0.36, 0.86], [s * 0.5, 0.33, 0.98], [s * 0.16, 0.36, 1.1]), ...tube(0.011, [s * 0.16, 0.26, 0.86], [s * 0.5, 0.24, 0.98], [s * 0.16, 0.26, 1.1])], ink, out);
		// The tub: a rim round the driver, a cowl that rises to a small screen
		shiny(slab(0.5, [[0.78, -0.33], [0.62, -0.215], [0.52, -0.185], [0.48, -0.2], [0.5, -0.5], [0.78, -0.5]], w)); box(0.34, 0.012, 0.02, 0, -0.184, 0.515, C.pink); box(0.05, 0.004, 0.22, 0, -0.205, 0.64, cy, undefined, true).rotation.x = 0.35;
		const glass = slab(0.36, [[0.62, -0.215], [0.612, -0.215], [0.545, -0.135], [0.553, -0.135]], '#bff4ff'); Object.assign(glass.material, { transparent: true, opacity: 0.35, depthWrite: false });
		for (const s of [-1, 1]) {

			shiny(box(0.07, 0.3, 0.9, s * 0.265, -0.37, 0.1, w)); shiny(add(new THREE.CylinderGeometry(0.036, 0.036, 0.9, 10).rotateX(PI / 2), ink, s * 0.262, -0.22, 0.1));   // padding
			box(0.34, 0.24, 0.7, s * 0.44, -0.46, -0.05, cy); box(0.36, 0.02, 0.6, s * 0.44, -0.335, -0.05, C.pink, undefined, true);
			T.pipe(0.007, ink, [s * 0.28, -0.24, 0.5], [s * 0.37, -0.16, 0.52]); box(0.12, 0.045, 0.03, s * 0.4, -0.145, 0.52, C.pink); box(0.108, 0.034, 0.005, s * 0.4, -0.145, 0.5025, GLASS);

		}
		// Two bottles with bubbles, showing the tank. The words above them come and go
		const tubeOf = (s) => f.live(0.036, 0.11, s * 0.202, -0.262, 0.468, 0.1, (c, W, H, o) => {

			c.fillStyle = '#0b1440'; c.fillRect(0, 0, W, H); const top = H - 3 - (H - 8) * o.nitro; c.fillStyle = o.boost ? '#ff6fd0' : cy; c.fillRect(2, top, W - 4, H - top - 2);
			c.fillStyle = '#ffffff'; for (let i = 0; i < 12; i ++) { const u = (i * 0.37 + o.time * (0.25 + (o.boost ? 1.2 : 0) + i % 3 * 0.1)) % 1, y = H - 3 - u * (H - top - 2); c.fillRect(Math.round(4 + (i * 7 % (W - 9)) + Math.sin(u * 9 + i) * 1.5), Math.round(y), 2 + i % 2, 2 + i % 2); }
			c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, W - 1, H - 1);

		});
		tubeOf(1); tubeOf(-1);

		// The wheel is all there is: flat above and below, handles in cyan, the display, buttons like drops of soda
		const g = f.yoke(0, -0.208, 0.35, 0.25, 1.3), board = k.plate([[-0.085, -0.055], [-0.098, 0.03], [-0.075, 0.056], [0.075, 0.056], [0.098, 0.03], [0.085, -0.055], [0.05, -0.068], [-0.05, -0.068]], -0.008, ink, 0.016); g.add(board); shiny(board);
		for (const s of [-1, 1]) { const m = shiny(bundle(tube(0.0135, [s * 0.09, 0.052, 0], [s * 0.122, 0.036, 0], [s * 0.126, -0.03, 0], [s * 0.098, -0.066, 0]), cy, g), 30); m.position.z = -0.002; for (const [i, c] of ['#ff5fb0', '#ffd23a', '#8fe36a'].entries()) round(0.0075, 0.014, s * 0.083, 0.03 - i * 0.027, -0.006, c, g, true); }
		g.add(f.live(0.128, 0.074, 0, 0.008, -0.0092, 0, (c, W, H, o) => {

			c.fillStyle = '#060a22'; c.fillRect(0, 0, W, H); const n = 12, on = Math.min(1, o.kmh / 300) * n;
			for (let i = 0; i < n; i ++) { c.fillStyle = i < on ? i < 6 ? '#19d3ff' : i < 10 ? '#ff5fb0' : '#ffd23a' : '#1a2350'; c.fillRect(4 + i * (W - 8) / n, 4, (W - 8) / n - 2, 7); }
			c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.font = `700 36px ${ FONT }`; c.fillText(Math.round(o.kmh), W * 0.36, H * 0.52); c.font = `700 11px ${ FONT }`; c.fillStyle = '#8fb8ff'; c.fillText('km/h', W * 0.36, H * 0.86);
			c.fillStyle = o.boost ? '#ff6fd0' : '#19d3ff'; c.font = `700 23px ${ FONT }`; c.fillText(Math.round(o.nitro * 100), W * 0.81, H * 0.5); c.font = `700 11px ${ FONT }`; c.fillText(o.boost ? 'SHAKEN' : 'FIZZ %', W * 0.81, H * 0.76);

		}));
		for (const [i, c] of ['#6ff0ff', '#ffffff', '#ff9a3a'].entries()) round(0.009, 0.01, (i - 1) * 0.036, -0.047, -0.007, c, g);
		f.screen(0.086, 0.06, 0, -0.158, 0.505, 0.15); box(0.094, 0.068, 0.006, 0, -0.158, 0.51, DARK).rotation.x = 0.15;   // the small map on the cowl
		// Halo: a hoop above the eyes, held by one thin leg
		shiny(bundle([...twice(0.019, [0, 0.105, 0.5], [0.12, 0.112, 0.46], [0.25, 0.115, 0.28], [0.29, 0.1, 0]), ...tube(0.0085, [0, 0.105, 0.5], [0, -0.2, 0.6])], ink), 40); bundle(twice(0.005, [0, 0.082, 0.49], [0.118, 0.089, 0.45], [0.246, 0.092, 0.27]), cy, undefined, true);
		for (const s of [-1, 1]) for (const p of [[0.12, 0.112, 0.46], [0.25, 0.115, 0.28]]) add(new THREE.SphereGeometry(0.02, 8, 6), ink, s * p[0], p[1], p[2]); box(0.6, 0.02, 1, 0, -0.62, 0.1, DARK);

	},

	// As hot as cinnamon: a red tub, a wheel full of buttons, lights for changing up, the leg of the halo right in the middle. No nitro, so there is a warning instead of a tank
	// After a photo from the user of the cockpit of such a racing car: a round wheel in suede with a yellow mark at the top, carbon pads with coloured buttons,
	// a tall board of switches, a silver air vent, a sign for the marshals. The more nitro, the more sour
	elfer(k, f) {

		const T = inside(k, f, 'elfer'), { box, add, bundle, out, body, X, shiny, round, ring, flat, on, group } = T, soft = '#33343b', dark = '#141419', carbon = '#26272f', white = '#dfe2e8', { sound } = VEHICLES.elfer;
		const matt = (m) => k.gloss(m, '#6b6d78', 8), had = body.children.length;
		limeSkin(k, true); out.add(...body.children.slice(had));

		// Dashboard with a hood over the display
		matt(T.dash(1.08, soft, { front: 0.485, high: -0.2, lean: 0.14, deep: 0.66 })); T.floor(DARK);
		const arch = [[-0.15, -0.3], [-0.146, -0.205], [-0.12, -0.168], [0, -0.158], [0.12, -0.168], [0.146, -0.205], [0.15, -0.3]], hood = new THREE.Shape([...arch, ...[...arch].reverse().map(([x, v]) => [x * 0.91, v - 0.013])].map(([x, v]) => new THREE.Vector2(x + X, v)));
		matt(add(new THREE.ExtrudeGeometry(hood, { depth: 0.13, bevelEnabled: false }), '#3d3e47', 0, 0, 0.425));
		shiny(flat(0.232, 0.122, X, -0.236, 0.022, '#1c1d23'));
		f.live(0.206, 0.108, X, -0.233, on(-0.233) - 0.0235, T.lean, (c, W, H, o) => {

			const font = (h) => { c.font = `700 ${h}px ${FONT}`; }, share = o.rpm / sound.redline;
			c.fillStyle = '#07080c'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'center';
			// Round lights that fill up from both sides
			for (let i = 0; i < 12; i++) { const n = Math.min(i, 11 - i), all = share > 0.97 && o.time * 12 % 2 < 1; c.fillStyle = all ? '#5b8cff' : share > 0.6 + n * 0.065 ? ['#35e060', '#35e060', '#ffe135', '#ffe135', '#ff3b3b', '#ff3b3b'][n] : '#2a2c36'; c.beginPath(); c.arc(W / 2 + (i - 5.5) * 20, 9, 7, 0, 7); c.fill(); }
			const cell = (value, x, at, w, h, size, color = '#ffffff', edge = '#5a5f70') => { c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(x, at, w, h); c.fillStyle = color; font(size); c.fillText(value, x + w / 2, at + h / 2 + size * 0.3, w - 8); };
			const gear = o.gas < 0 && !o.brake ? 'R' : o.kmh < 3 ? 'N' : o.gear > 0 ? o.gear : sound.gears.map((top, i) => [Math.abs(o.rpm - sound.idle - (sound.redline - sound.idle) * o.kmh / 180 / top), i + 1]).sort((p, q) => p[0] - q[0])[0][1];
			const top = 24, high = H - 66; cell(Math.round(o.kmh), 6, top, 116, high, 68); cell(gear, 129, top, 52, high, 68, '#dcf51e', '#8fb01a');
			// How sour it is right now, and the engine speed
			cell('pH ' + Math.max(0.5, 4.5 - o.heat * 2.5 - (o.boost ? 1 : 0)).toFixed(1), 188, top, W - 194, high / 2 - 3, 27, '#6fe03a'); cell(Math.round(o.rpm / 100) * 100, 188, top + high / 2 + 3, W - 194, high / 2 - 3, 27, share > 0.94 ? '#ff5a5a' : '#6ff0ff');
			// Lime juice
			if (o.boost && o.time * 3 % 2 < 1.4) { c.fillStyle = '#dcf51e'; c.fillRect(6, H - 35, W - 12, 28); c.fillStyle = '#07080c'; font(30); c.fillText('PUCKER UP!', W / 2, H - 11, W - 20); } else {

				c.fillStyle = '#1c3310'; c.fillRect(6, H - 35, W - 12, 28); c.fillStyle = o.nitro < 0.15 ? '#ff3b4c' : '#a8f03a'; c.fillRect(6, H - 35, (W - 12) * o.nitro, 28);
				for (let i = 1; i < 10; i++) { c.fillStyle = '#07080c'; c.fillRect(6 + i * (W - 12) / 10, H - 35, 3, 28); }

			}

		}, 1300);

		// To the right: the small map, a silver vent with a red loop, what the driver may answer
		T.map(0.112, 0.08, X - 0.215, -0.246, '#1c1d23', 0.006);
		const VX = X - 0.318, VZ = on(-0.236); shiny(round(0.03, 0.05, VX, -0.236, VZ - 0.015, '#b9bdc8')); ring(0.028, 0.0045, VX, -0.236, VZ - 0.04, '#e4e7ee'); round(0.025, 0.002, VX, -0.236, VZ - 0.041, '#08080b'); shiny(add(new THREE.SphereGeometry(0.013, 10, 8), '#8b8f9b', VX, -0.236, VZ - 0.036));
		T.pipe(0.0035, '#e0202f', [VX - 0.028, -0.203, 0.47], [VX - 0.036, -0.245, 0.43], [VX - 0.05, -0.262, 0.43], [VX - 0.056, -0.235, 0.45], [VX - 0.05, -0.2, 0.48]);
		T.label(['LEFT: SOUR', 'RIGHT: SOURER', 'LIGHTS: PUCKER UP'], 0.135, 0.062, X - 0.49, -0.238, '#f2f5ff', '#101015', 0.95);

		// The tall board: rows of switches, three dials in coloured rings, buttons
		const desk = group(X - 0.36, -0.348, 0.43); desk.rotation.x = 0.8;
		const board = k.plate([[-0.1, 0.1], [-0.07, -0.13], [0.07, -0.13], [0.1, 0.1]], 0, carbon, 0.018); desk.add(board); matt(board);
		bundle([[0.1, 0.1, 0.07, -0.13], [-0.1, 0.1, -0.07, -0.13]].flatMap(([a, b, c, e]) => tube(0.0018, [a, b, -0.001], [c, e, -0.001])), '#6f7380', desk);
		bundle([0.062, 0.036].flatMap((v) => [-0.066, -0.033, 0, 0.033, 0.066].map((x) => new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 8).rotateX(PI / 2).translate(x, v, -0.002))), '#9a9eaa', desk);
		bundle([0.062, 0.036].flatMap((v, j) => [-0.066, -0.033, 0, 0.033, 0.066].map((x, i) => brick(0.004, 0.013, 0.012, x, v + ((i + j) % 2 ? 0.004 : -0.004), -0.008, (i + j) % 2 ? -0.5 : 0.5))), white, desk);
		for (const [x, c] of [[0.052, '#38a8ff'], [0, '#ff3b3b'], [-0.052, '#ffe135']]) { round(0.0165, 0.004, x, 0.0, -0.002, c, desk); shiny(round(0.0105, 0.016, x, 0.0, -0.008, '#0c0c11', desk)); box(0.0022, 0.009, 0.002, x, 0.005, -0.017, white, desk); }
		for (const [x, v, c] of [[0.05, -0.045, '#ffb21f'], [0.018, -0.045, '#ffffff'], [-0.018, -0.045, '#35d060'], [0.046, 0.086, '#ff2f3e'], [-0.05, 0.086, '#ff2f3e']]) shiny(round(0.0085, 0.01, x, v, -0.005, c, desk));
		shiny(add(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 3).rotateX(PI / 2), '#ff2f3e', -0.05, -0.045, -0.004, desk));

		// Column, then the wheel: flat at the bottom, in suede, a yellow mark at the top, a pad of carbon beside every spoke
		matt(bundle(tube(0.034, [X, -0.33, 0.47], [X, -0.285, 0.39]), carbon));
		const g = f.yoke(X, -0.257, 0.35, 0.26, 1.4), R = 0.142, rim = Array.from({ length: 23 }, (_, i) => { const a = -PI / 2 + 0.62 + i / 22 * (PI * 2 - 1.24); return [Math.cos(a) * R, Math.sin(a) * R, 0]; });
		matt(bundle(tube(0.0148, ...rim, rim[0]), '#2c2d34', g)); bundle([-0.05, 0, 0.05].map((a) => new THREE.CylinderGeometry(0.0156, 0.0156, 0.0078, 12).rotateZ(PI / 2 - a).translate(Math.sin(a) * R, Math.cos(a) * R, 0)), '#ffd21f', g);
		const hub = k.plate([[-0.132, 0.012], [-0.06, 0.03], [0.06, 0.03], [0.132, 0.012], [0.132, -0.012], [0.05, -0.036], [0.034, -0.122], [-0.034, -0.122], [-0.05, -0.036], [-0.132, -0.012]].reverse(), -0.006, '#1b1c22', 0.01); g.add(hub); matt(hub);
		for (const s of [-1, 1]) {

			for (const o of [[[0.045, 0.026], [0.115, 0.016], [0.1, 0.056], [0.075, 0.062]], [[0.046, -0.034], [0.12, -0.016], [0.108, -0.066], [0.072, -0.088], [0.042, -0.07]]]) { const pad = k.plate(s > 0 ? o : mirrored(o), -0.009, '#34363f', 0.006); g.add(pad); shiny(pad, 30); }
			for (const [x, v, left, right] of [[0.094, 0.044, '#1fbf6a', '#ff9a1f'], [0.074, 0.05, '#38b6ff', '#101015'], [0.098, 0.021, '#9a9eaa', '#9a9eaa'], [0.106, -0.029, '#ff2f3e', '#38b6ff'], [0.098, -0.047, '#ff2f3e', '#1fbf6a'], [0.082, -0.06, '#ffe135', '#ffe135']]) { round(0.0088, 0.003, s * x, v, -0.0105, '#0c0c11', g); shiny(round(0.0064, 0.009, s * x, v, -0.013, s > 0 ? left : right, g)); }
			round(0.0135, 0.004, s * 0.062, -0.068, -0.011, s > 0 ? '#ff8a1f' : '#3fe04a', g); shiny(round(0.0085, 0.014, s * 0.062, -0.068, -0.016, '#0c0c11', g));
			shiny(box(0.05, 0.022, 0.004, s * 0.09, 0.03, 0.018, carbon, g));   // paddles

		}
		bundle([[0.036, 0.018], [-0.036, 0.018], [0.036, -0.026], [-0.036, -0.026]].map(([x, v]) => new THREE.CylinderGeometry(0.003, 0.003, 0.002, 6).rotateX(PI / 2).translate(x, v, -0.0075)), '#9a9eaa', g);
		// Which way is forward, and a slice of lime for a badge
		g.add(T.words('FRONT', 0.05, 0.013, 0, 0.021, -0.0075, 0, '#ffffff', null, 1));
		const slice = (r, x, y, z, parent, part = PI * 2) => {

			for (const [q, c, l] of [[1, LIME.deep, 0], [0.88, '#fbfff0', 0.0012]]) add(new THREE.CylinderGeometry(r * q, r * q, 0.004 + l * 2, 20, 1, false, 0, part).rotateX(PI / 2), c, x, y, z, parent);
			const n = Math.round(part / PI * 4); bundle(Array.from({ length: n }, (_, i) => { const a = -PI / 2 + (i + 0.5) / 8 * PI * 2; return new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.0085, 4, 1, false, i / 8 * PI * 2 + 0.07, PI / 4 - 0.14).rotateX(PI / 2).translate(0, 0, 0); }), '#a8ea3a', parent).position.set(x, y, z);

		};
		slice(0.017, 0, -0.008, -0.0085, g);

		// The cage in white with its cross at the door, a net on the far side, violet mirrors
		T.cage({ half: 0.5, low: -0.2, high: 0.165, z0: 0.62, z1: 0.27, thick: 0.03, color: LIME.b, lining: '#1d1e24', door: carbon, mirror: false });
		shiny(bundle([...twice(0.02, [0.455, -0.42, 0.44], [0.452, -0.2, 0.475], [0.405, 0.13, 0.245], [0.4, 0.14, -0.2]), ...tube(0.018, [-0.405, 0.142, 0.245], [0.405, 0.142, 0.245]), ...tube(0.018, [0.455, -0.24, 0.45], [0.46, -0.5, 0.05]), ...tube(0.018, [0.455, -0.5, 0.42], [0.46, -0.3, 0.05])], white));
		for (const s of [-1, 1]) {

			round(0.026, 0.012, s * 0.452, -0.2, 0.46, '#c9ccd4');
			shiny(add(new THREE.SphereGeometry(0.062, 12, 8), LIME.v, s * 0.63, -0.14, 0.55)).scale.set(1.25, 0.75, 0.8); box(0.12, 0.066, 0.006, s * 0.63, -0.14, 0.498, GLASS); box(0.09, 0.016, 0.03, s * 0.55, -0.19, 0.55, dark);

		}
		bundle([0, 1, 2, 3].flatMap((i) => tube(0.0055, [-0.26 - i * 0.008, -0.185, 0.53], [-0.43, -0.13 + i * 0.075, 0.44 - i * 0.05])), '#7f929c');
		shiny(round(0.017, 0.03, 0.43, -0.175, 0.43, '#c9ccd4')); round(0.01, 0.032, 0.43, -0.175, 0.43, DARK); T.pipe(0.006, '#e0202f', [0.43, -0.19, 0.42], [0.422, -0.24, 0.415], [0.41, -0.3, 0.42]);
		T.mirror(X - 0.25, 0.09, 0.35, dark, 0.17);
		// Half a slice on a thread, and it pulls a face
		const d = T.hang(X - 0.25, 0.068, 0.342, 0.03, '#f2e9ff'), half = group(0, -0.001, 0, d); half.rotation.z = PI / 2; slice(0.026, 0, 0, 0, half, PI);
		for (const s of [-1, 1]) { const brow = box(0.008, 0.0022, 0.002, s * 0.007, -0.0075, -0.0055, dark, d); brow.rotation.z = -s * 0.5; }
		add(new THREE.TorusGeometry(0.003, 0.0012, 5, 10), '#ff3b5c', 0, -0.0145, -0.0055, d);
		f.wiper(X, -0.18, 0.63, 0.42, 0.9);

	},

	grandprix(k, f) {

		const T = inside(k, f, 'grandprix'), { box, add, bundle, out, shiny, round, ring, slab } = T, red = '#e8112d', hot = '#ff7a1a', dark = '#1c1430', w = C.white, carbon = '#23222e';
		for (const [width, h, l, y, z] of [[0.44, 0.2, 0.4, 0.36, 0.83], [0.34, 0.16, 0.5, 0.33, 1.24], [0.24, 0.12, 0.42, 0.29, 1.66]]) shiny(box(width, h, l, 0, y, z, red, out));
		box(0.12, 0.02, 1.15, 0, 0.455, 1.15, w, out).rotation.x = 0.09; box(1.44, 0.04, 0.26, 0, 0.14, 1.84, w, out);
		for (const s of [-1, 1]) { box(0.5, 0.04, 0.16, s * 0.46, 0.2, 1.72, red, out); box(0.46, 0.04, 0.12, s * 0.46, 0.26, 1.62, hot, out); box(0.04, 0.2, 0.42, s * 0.72, 0.2, 1.76, red, out); bundle([...tube(0.011, [s * 0.2, 0.42, 0.98], [s * 0.52, 0.34, 1.12], [s * 0.18, 0.4, 1.26]), ...tube(0.011, [s * 0.2, 0.3, 0.98], [s * 0.52, 0.25, 1.12], [s * 0.18, 0.28, 1.26])], dark, out); }
		k.axle(1.12, 0.64, 0.32, 0.32, dark, C.yellow, true); for (const { w: tyre } of k.wheels) for (const x of [-0.11, 0.11]) add(new THREE.TorusGeometry(0.31, 0.014, 4, 10).rotateY(PI / 2), C.yellow, x, 0, 0, tyre);

		// The tub, its edge padded, flaps of cinnamon sticks tied to the left, mirrors
		shiny(slab(0.5, [[0.8, -0.3], [0.62, -0.21], [0.52, -0.192], [0.47, -0.215], [0.5, -0.5], [0.8, -0.5]], red)); box(0.12, 0.004, 0.13, 0, -0.201, 0.6, w).rotation.x = 0.15;
		for (const s of [-1, 1]) {

			shiny(box(0.07, 0.3, 0.9, s * 0.265, -0.38, 0.1, red)); shiny(add(new THREE.CylinderGeometry(0.036, 0.036, 0.88, 10).rotateX(PI / 2), carbon, s * 0.258, -0.23, 0.08)); box(0.006, 0.05, 0.4, s * 0.302, -0.3, 0.2, w);
			box(0.32, 0.28, 0.62, s * 0.46, -0.44, 0.04, red); box(0.24, 0.02, 0.5, s * 0.46, -0.292, 0.04, hot);
			T.pipe(0.007, carbon, [s * 0.28, -0.24, 0.42], [s * 0.38, -0.15, 0.45]); shiny(box(0.125, 0.05, 0.035, s * 0.42, -0.132, 0.45, red)); box(0.112, 0.038, 0.005, s * 0.42, -0.132, 0.43, GLASS);

		}
		for (let i = 0; i < 3; i ++) { const y = -0.196 + (i === 2 ? 0.016 : 0), x = -0.15 + (i === 1 ? 0.02 : i === 2 ? 0.01 : 0); const m = add(new THREE.CylinderGeometry(0.009, 0.009, 0.085, 9).rotateX(PI / 2), '#a8562a', x, y + 0.008, 0.545); add(new THREE.CircleGeometry(0.004, 6).rotateY(PI), '#4a2010', x, y + 0.008, 0.502); m.rotation.y = 0.1 * i; }
		ring(0.02, 0.003, -0.14, -0.184, 0.54, hot);

		// The wheel: a butterfly of carbon, handles in orange suede, ten things to press and three to turn
		const g = f.yoke(0, -0.215, 0.345, 0.25, 1.5), board = k.plate([[-0.08, -0.05], [-0.108, -0.02], [-0.108, 0.036], [-0.07, 0.062], [0.07, 0.062], [0.108, 0.036], [0.108, -0.02], [0.08, -0.05], [0.036, -0.068], [-0.036, -0.068]], -0.008, carbon, 0.016); g.add(board); shiny(board, 30);
		for (const s of [-1, 1]) { shiny(bundle(tube(0.0145, [s * 0.098, 0.056, 0], [s * 0.128, 0.046, 0], [s * 0.136, 0.0, 0], [s * 0.122, -0.05, 0], [s * 0.088, -0.056, 0]), hot, g), 12); for (const [i, [x, y, c]] of [[0.088, 0.042, '#35d060'], [0.092, 0.018, '#2f7bff'], [0.092, -0.006, '#ffd23a'], [0.076, -0.03, '#ffffff'], [0.05, -0.046, '#ff3b5c']].entries()) round(0.0072, 0.014, s * x, y, -0.007, s > 0 || i ? c : '#ff5fb0', g, true); }
		for (const [x, c] of [[-0.03, '#ffd23a'], [0, '#ff3b5c'], [0.03, '#6ff0ff']]) { shiny(round(0.012, 0.014, x, -0.036, -0.008, DARK, g)); box(0.003, 0.01, 0.003, x, -0.032, -0.0165, c, g, true); }
		g.add(f.live(0.125, 0.068, 0, 0.017, -0.0092, 0, (c, W, H, o) => {

			c.fillStyle = '#0a0a10'; c.fillRect(0, 0, W, H);
			const n = 13, on = (o.rpm - 7000) / 8300 * n, flash = o.rpm > 14900 && o.time * 14 % 2 < 1;
			for (let i = 0; i < n; i ++) { c.fillStyle = flash ? '#6f8cff' : i < on ? i < 5 ? '#35d060' : i < 10 ? '#ff3b3b' : '#6f8cff' : '#24242e'; c.beginPath(); c.arc(8 + i * (W - 16) / (n - 1), 8, 3.4, 0, 7); c.fill(); }
			c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.font = `700 34px ${ FONT }`; c.fillText(Math.round(o.kmh), W * 0.35, H * 0.55); c.fillStyle = '#ffb27a'; c.font = `700 11px ${ FONT }`; c.fillText('km/h', W * 0.35, H * 0.87);
			c.fillStyle = '#ffd23a'; c.font = `700 14px ${ FONT }`; c.fillText(Math.round(o.rpm / 100) * 100, W * 0.8, H * 0.42); c.fillStyle = '#8a3020'; c.fillRect(W * 0.64, H * 0.58, W * 0.33, 25); c.fillStyle = '#ffd0b0'; c.font = `700 11px ${ FONT }`; c.fillText(o.slip > 0.3 ? 'TOO' : 'EXTRA', W * 0.805, H * 0.68); c.fillText('HOT', W * 0.805, H * 0.86);

		}));
		f.screen(0.08, 0.056, 0.13, -0.16, 0.52, 0.15); box(0.088, 0.064, 0.006, 0.13, -0.16, 0.525, DARK).rotation.x = 0.15; box(0.012, 0.04, 0.01, 0.13, -0.2, 0.53, DARK);
		// Halo
		shiny(bundle([...twice(0.021, [0, 0.1, 0.47], [0.12, 0.105, 0.43], [0.25, 0.11, 0.25], [0.29, 0.1, 0])], dark), 40); for (const p of [[0, 0.1, 0.47], [0.12, 0.105, 0.43], [-0.12, 0.105, 0.43], [0.25, 0.11, 0.25], [-0.25, 0.11, 0.25]]) shiny(add(new THREE.SphereGeometry(0.0225, 8, 6), dark, ...p), 40); shiny(slab(0.013, [[0.45, 0.1], [0.5, 0.1], [0.66, -0.21], [0.58, -0.21]], dark)); box(0.09, 0.02, 0.004, 0, 0.1, 0.445, red);
		box(0.6, 0.02, 1, 0, -0.62, 0.1, DARK);

	},

	// For two weeks in the dunes: a dashboard of nougat suede, the small map as a roadbook between its rolls, compass, digits for the co-driver, sand in the corners, biscuits on board
	raid(k, f) {

		const T = inside(k, f, 'raid'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole, ball } = T, choc = '#5b2a16', cream = '#ffedd0', gold = '#ffab2e', nougat = '#c08a56', sand = '#f0c98a', dark = '#2a1420';
		shiny(box(0.94, 0.2, 0.68, 0, 0.84, 0.85, choc, out)).rotation.x = 0.1; for (const x of [-0.2, 0.2]) box(0.12, 0.03, 0.66, x, 0.94, 0.86, cream, out).rotation.x = 0.1;
		for (const s of [-1, 1]) box(0.32, 0.08, 0.9, s * 0.64, 1.0, 0.88, gold, out).rotation.x = 0.08;

		T.dash(0.98, nougat, { front: 0.47, high: -0.205, lean: 0.1, deep: 0.62 }); T.floor(dark);
		bundle([0, 1, 2, 3, 4, 5, 6, 7].map((i) => brick(0.004, 0.004, 0.09, -0.42 + i * 0.12, -0.2045, 0.57)), choc); flat(0.98, 0.012, 0, -0.226, 0.006, cream);   // seams
		// Sheet with the instruments, the round ones tilted so that the red line is on top, as racers do
		shiny(flat(0.36, 0.105, X, -0.293, 0.006, dark));
		clock(0.045, X, -0.293, { most: 8, step: 0.5, named: 2, red: 6.5, unit: 'x1000', plain: true }, revs, gold); for (const [x, unit, of] of [[0.085, 'N', nitro], [0.143, 'H', heat], [-0.085, 'O', oil], [-0.143, 'V', volts]]) clock(0.025, X + x, -0.293, small(unit), of, gold);
		// The digits in the middle, for both to see
		shiny(flat(0.1, 0.052, -0.045, -0.262, 0.03, DARK)); f.figures(0.062, 0.05, -0.045, -0.262, on(-0.262) - 0.0315, T.lean, '#ffb52e', false); T.label('TRIP TO SNACK', 0.1, 0.017, -0.045, -0.3, cream, null, 1); T.keys(['#ff3b5c', '#8fe36a', '#ffd23a'], -0.02, -0.323, 0.026);
		// The roadbook: two rolls, the way between them
		const R = -0.2; shiny(flat(0.17, 0.155, R, -0.262, 0.022, '#8f929e')); for (const y of [-0.192, -0.332]) { shiny(add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.15, 10).rotateZ(PI / 2), cream, R, y, on(y) - 0.026)); shiny(add(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 8).rotateZ(PI / 2), DARK, R + 0.095, y, on(y) - 0.026)); }
		f.screen(0.146, 0.118, R, -0.262, on(-0.262) - 0.0235, T.lean);
		// Compass in its bowl, biscuits, sand that has found its way in
		pole(0.024, 0.02, 0.0, -0.197, 0.55, DARK); shiny(ball(0.022, 0.0, -0.18, 0.55, '#ff8a3a')); box(0.045, 0.003, 0.003, 0, -0.178, 0.5285, cream);
		for (let i = 0; i < 4; i ++) { box(0.075, 0.009, 0.055, -0.33 + i * 0.004, -0.197 + i * 0.01, 0.55, i % 2 ? '#e3ad62' : '#d2954a').rotation.y = i * 0.14; } box(0.02, 0.05, 0.062, -0.35, -0.184, 0.55, C.pink);
		for (const [x, z, s] of [[0.44, 0.6, 1], [-0.45, 0.6, 1.2], [0.3, 0.63, 0.5]]) add(new THREE.SphereGeometry(0.05, 7, 5).scale(1.6, 0.45, 0.8), sand, x, -0.206, z).scale.setScalar(s);
		// The bar the co-driver holds on to
		shiny(bundle(tube(0.011, [-0.31, -0.36, 0.44], [-0.32, -0.325, 0.39], [-0.44, -0.325, 0.39], [-0.45, -0.36, 0.44]), gold));

		const g = f.wheel(0.132, 0.0125, X, -0.27, 0.34, 0.3, '#3a1c10', gold);
		for (const a of [0, PI, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.11, 0.022, 0.006, 0.07, 0, 0.004, gold, arm)); round(0.0055, 0.008, 0.065, 0, 0.003, dark, arm); round(0.0055, 0.008, 0.09, 0, 0.003, dark, arm); }
		round(0.036, 0.02, 0, 0, 0, choc, g); const nut = ball(0.019, 0, 0, -0.01, '#b87a3e', g); nut.scale.z = 0.5; round(0.009, 0.004, 0, 0.012, -0.018, '#e2bd8a', g);
		T.pipe(0.008, CHROME, [-0.01, -0.6, 0.32], [-0.02, -0.4, 0.36], [-0.02, -0.335, 0.37]); ball(0.02, -0.02, -0.322, 0.372, gold);
		T.pipe(0.006, '#ff3b30', [0.06, -0.6, 0.32], [0.045, -0.36, 0.375]); ball(0.012, 0.045, -0.35, 0.376, DARK);

		T.cage({ half: 0.47, low: -0.2, high: 0.165, z0: 0.6, z1: 0.38, color: choc, lining: nougat, door: nougat });
		shiny(bundle([...twice(0.015, [0.43, -0.4, 0.56], [0.42, -0.2, 0.5], [0.4, 0.145, 0.31]), ...tube(0.015, [0.4, 0.145, 0.31], [-0.4, 0.145, 0.31]), ...tube(0.012, [0.4, 0.145, 0.31], [-0.3, 0.155, -0.2])], cream)); bundle(twice(0.021, [0.418, -0.12, 0.485], [0.406, 0.05, 0.38]), dark);
		T.mirror(-0.04, 0.09, 0.42);
		// A camel of biscuit
		const d = T.hang(-0.04, 0.066, 0.41, 0.04), camel = new THREE.Shape([[-22, -30], [-22, -8], [-26, 0], [-22, 10], [-15, 13], [-10, 22], [-4, 24], [1, 16], [5, 14], [9, 23], [15, 23], [19, 13], [25, 10], [31, 22], [37, 28], [46, 25], [46, 20], [39, 19], [34, 6], [25, -4], [20, -8], [20, -30], [15, -30], [14, -10], [-14, -10], [-17, -30]].map(([x, y]) => new THREE.Vector2(x * 0.0011, y * 0.0011 - 0.026)));
		add(new THREE.ExtrudeGeometry(camel, { depth: 0.007, bevelEnabled: false }), '#e3ad62', 0, 0, -0.003, d); d.rotation.y = 0.25;
		f.wiper(0.42, -0.195, 0.62, 0.38, 0.6); f.wiper(0.02, -0.195, 0.62, 0.38, 0.6);

	},

	// Handlebars, one gauge, one honeycomb for a dashboard, a daisy in a vase. More is not needed
	ape(k, f) {

		const T = inside(k, f, 'ape'), { box, add, bundle, X, shiny, round, ring, flat, on, group, pole, ball } = T, y = '#ffc52e', dy = '#e8a417', d = '#2b1c12', w = '#fff6e0', honey = '#f79a16';
		shiny(T.dash(0.8, y, { front: 0.44, high: -0.215, lean: 0.05, deep: 0.56 })); T.floor(d, 0.9);
		// Combs, some of them full
		const cells = (full) => Array.from({ length: 30 }, (_, i) => [i % 10, Math.floor(i / 10), i]).filter(([a, b, i]) => (i * 7 % 5 < 2) === full && Math.abs(-0.33 + a * 0.0735 + b % 2 * 0.036) > 0.085).map(([a, b]) => new THREE.CylinderGeometry(0.034, 0.034, 0.006, 6).rotateX(PI / 2).translate(-0.33 + a * 0.0735 + b % 2 * 0.036, -0.258 - b * 0.063, on(-0.258 - b * 0.063) - 0.003));
		bundle(cells(false), dy); shiny(bundle(cells(true), honey)); 
		// The one gauge, as large as a honey pot, a drop for the nitro in it
		shiny(round(0.074, 0.05, 0, -0.244, 0.43, y)); ring(0.071, 0.006, 0, -0.244, 0.4025, CHROME, 0.05); f.gauge(0.068, 0, -0.244, 0.3985, 0.05, { most: 120, step: 10, named: 2, red: 80, unit: 'km/h', pale: true }, kmh);
		T.clock(0.026, 0.12, -0.262, small('N'), nitro, w); T.clock(0.026, -0.12, -0.262, small('H', 0.9), heat, w);
		// The map, held by a clothes peg, on a card
		box(0.142, 0.108, 0.005, -0.245, -0.25, 0.425, w).rotation.x = 0.08; f.screen(0.126, 0.09, -0.245, -0.25, 0.4215, 0.08); box(0.014, 0.045, 0.02, -0.245, -0.195, 0.424, '#c98846');
		T.words('BEE BACK SOON', 0.13, 0.024, 0.24, -0.245, on(-0.245) - 0.0085, T.lean, d, w, 0.85);
		// Handlebars with a lever each, the left grip changes gear
		const g = f.yoke(0, -0.272, 0.345, 0.2, 0.75);
		shiny(bundle(tube(0.0115, [-0.2, 0.012, -0.05], [-0.09, 0.0, 0], [0.09, 0.0, 0], [0.2, 0.012, -0.05]), CHROME, g)); shiny(box(0.1, 0.034, 0.036, 0, 0, 0.002, y, g)); add(new THREE.CylinderGeometry(0.013, 0.013, 0.005, 6).rotateX(PI / 2), d, 0, 0, -0.018, g);
		for (const s of [-1, 1]) { bundle(tube(0.0175, [s * 0.15, 0.007, -0.03], [s * 0.245, 0.017, -0.072]), d, g); bundle([0, 1, 2].map((i) => brick(0.012, 0.037, 0.037, s * (0.165 + i * 0.028), 0.0085 + i * 0.003, -0.0365 - i * 0.0125, 0, s * 0.42)), y, g); shiny(bundle(tube(0.0045, [s * 0.12, 0.0, 0.0], [s * 0.15, 0.002, 0.012], [s * 0.24, 0.012, -0.032]), CHROME, g)); }
		round(0.008, 0.012, 0.062, 0.012, -0.02, C.red, g); round(0.008, 0.012, -0.062, 0.012, -0.02, '#8fe36a', g);
		// A vase with a daisy, a little pot of honey with its dipper
		pole(0.009, 0.05, 0.31, -0.19, 0.5, '#8fdcf0', undefined, 0.014); T.pipe(0.0025, '#4f9a2a', [0.31, -0.18, 0.5], [0.315, -0.1, 0.495]); bundle(spokes(8).map((a) => brick(0.022, 0.009, 0.003, 0.315 + Math.cos(a) * 0.017, -0.092 + Math.sin(a) * 0.017, 0.492, 0, 0, a)), '#ffffff'); round(0.009, 0.006, 0.315, -0.092, 0.489, y);
		pole(0.026, 0.045, -0.12, -0.192, 0.51, honey); pole(0.028, 0.01, -0.12, -0.167, 0.51, C.red); pole(0.0265, 0.018, -0.12, -0.194, 0.51, w); T.pipe(0.003, '#a86b34', [-0.12, -0.17, 0.51], [-0.105, -0.115, 0.505]);

		T.cage({ half: 0.41, low: -0.21, high: 0.13, z0: 0.5, z1: 0.46, thick: 0.032, color: y, lining: w, door: dy, big: 1.2 });
		// The bee
		const b = T.hang(0.12, 0.11, 0.43, 0.06); for (const [x, c] of [[-0.018, y], [-0.006, d], [0.006, y], [0.018, d]]) add(new THREE.CylinderGeometry(0.016 - Math.abs(x) * 0.25, 0.016 - Math.abs(x) * 0.25, 0.0125, 9).rotateZ(PI / 2), c, x, -0.012, 0, b); ball(0.011, 0.03, -0.011, 0, d, b); ball(0.0035, 0.034, -0.008, -0.009, '#ffffff', b);
		for (const s of [-1, 1]) { const m = add(new THREE.SphereGeometry(0.014, 7, 5).scale(0.7, 0.2, 1.3), '#dff6ff', 0, 0.006, s * 0.014, b); m.rotation.x = s * -0.5; } b.rotation.y = 0.4;
		f.wiper(0.14, -0.195, 0.52, 0.32, 0.1);

	},

	// Eighties patrol: a sofa of a dashboard in blue, red digits, radio, siren box, a lollipop locked in the rack and the evidence, a box of donuts, on top
	streife(k, f) {

		const T = inside(k, f, 'streife'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole, ball } = T, b = '#1d1b26', blue = '#2c3a63', soft = '#3d4d7d', wood = '#8a5a34', w = '#f7f5ef';
		shiny(box(1.2, 0.08, 0.86, 0, 0.7, 0.98, b, out)); for (const s of [-1, 1]) box(0.012, 0.006, 0.84, s * 0.38, 0.742, 0.98, '#3a3750', out); box(0.46, 0.05, 0.08, 0, 0.76, 1.6, DARK, out); for (const s of [-1, 1]) box(0.07, 0.12, 0.1, s * 0.2, 0.72, 1.6, DARK, out);

		T.dash(1.08, blue, { front: 0.48, high: -0.21, lean: 0.06, deep: 0.66 }); T.floor(b, 1.1);
		box(1.08, 0.03, 0.03, 0, -0.217, 0.487, soft); flat(1.08, 0.085, 0, -0.288, 0.006, wood); for (const y of [-0.243, -0.333]) shiny(flat(1.08, 0.005, 0, y, 0.009, CHROME)); bundle([0, 1, 2, 3].map((i) => brick(1.08, 0.002, 0.002, 0, -0.262 - i * 0.017, on(-0.262 - i * 0.017) - 0.0065)), '#6d4425');
		// A wide window with digits, bars for the tank
		shiny(flat(0.27, 0.086, X, -0.288, 0.007, DARK)); f.figures(0.09, 0.078, X, -0.287, on(-0.287) - 0.0085, T.lean, '#ff3b30');
		T.front -= 0.005; clock(0.028, X + 0.09, -0.288, small('N'), nitro); clock(0.028, X - 0.09, -0.288, small('H', 0.9), heat); T.front += 0.005; f.leds(9, X, -0.226, 0.468, 0.022, '#5fb4ff', '#1a2540');
		// The terminal on its arm
		shiny(box(0.18, 0.14, 0.07, -0.085, -0.232, 0.465, '#cfc8b4')); box(0.155, 0.108, 0.006, -0.085, -0.224, 0.43, DARK); f.screen(0.142, 0.096, -0.085, -0.224, 0.426, 0); T.keys(['#8fe36a', '#8fe36a', '#ffb52e'], -0.04, -0.2925, 0.02);
		// Box for the siren, radio with its microphone
		shiny(box(0.13, 0.055, 0.05, -0.25, -0.272, 0.455, DARK)); for (const [i, c] of ['#5fb4ff', '#ffffff', '#ff3a2e'].entries()) box(0.026, 0.018, 0.006, -0.215 - i * 0.034, -0.262, 0.428, c, undefined, true); T.words('WAIL YELP YUM', 0.11, 0.015, -0.25, -0.287, 0.4285, 0, '#f2f5ff', null, 1);
		bundle(tube(0.003, ...Array.from({ length: 34 }, (_, i) => [-0.02 + Math.cos(i * 1.3) * 0.008, -0.33 - Math.sin(i / 33 * PI) * 0.08, 0.41 + Math.sin(i * 1.3) * 0.008 - i * 0.001])), DARK);
		// The evidence
		const pink = '#ff9ccc'; box(0.17, 0.03, 0.11, -0.27, -0.192, 0.6, pink); box(0.156, 0.01, 0.096, -0.27, -0.181, 0.6, w); const lid = box(0.17, 0.1, 0.006, -0.27, -0.13, 0.66, pink); lid.rotation.x = 0.25; T.words(['EVIDENCE'], 0.14, 0.03, -0.27, -0.13, 0.655, 0.25, '#b0306a', null, 0.9);
		for (const [i, c] of ['#ff6fb5', '#6b3318', w, '#8ff0cc', '#ffd23a'].entries()) donut(k, 0.0165, -0.215 - (i % 3) * 0.052 - (i > 2 ? 0.02 : 0), -0.172, i > 2 ? 0.575 : 0.62, c, k.body);
		pole(0.02, 0.06, -0.06, -0.17, 0.58, w, undefined, 0.025); pole(0.026, 0.008, -0.06, -0.138, 0.58, '#6b3318'); box(0.052, 0.022, 0.052, -0.06, -0.17, 0.58, '#d99a4e');

		// A pad of tickets, the top one filled in already (the user's idea, and no pencil)
		const lean = 0.8, pad = group(0.115, -0.165, 0.557); pad.rotation.x = lean; box(0.108, 0.108, 0.006, 0, 0, 0.012, '#8a5a34', pad); box(0.1, 0.1, 0.014, 0, 0, 0.002, '#dfe6f7', pad); box(0.1, 0.012, 0.016, 0, 0.045, 0.002, '#c4202c', pad);
		f.sticker(0.1, 0.09, 0.115, -0.165 - 0.006 * Math.cos(lean) + 0.0065 * Math.sin(lean), 0.557 - 0.006 * Math.sin(lean) - 0.0065 * Math.cos(lean), lean, (c, W, H) => {

			const line = (text, y, size, ink) => { c.fillStyle = ink; c.font = `700 ${ Math.round(H * size) }px ${ FONT }`; c.fillText(text, W / 2, H * y, W - 6); };
			c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
			line('TICKET', 0.15, 0.28, '#e0252f'); c.fillStyle = '#dbe4f7'; c.fillRect(W * 0.04, H * 0.28, W * 0.92, H * 0.47); line('TOO', 0.4, 0.26, '#1c2f73'); line('SWEET', 0.63, 0.26, '#1c2f73'); line('1 DONUT', 0.88, 0.21, '#e0252f');

		}, 1000);

		// A thin wheel with two spokes, the donut badge in the middle, lever on the column
		const g = f.wheel(0.145, 0.0095, X, -0.28, 0.345, 0.35, b, CHROME); shiny(box(0.27, 0.036, 0.012, 0, -0.012, 0.002, soft, g)); shiny(box(0.1, 0.07, 0.02, 0, -0.006, 0, blue, g)); donut(k, 0.017, 0, 0, -0.014, '#ff6fb5', g, false);
		T.pipe(0.0055, CHROME, [X - 0.03, -0.3, 0.42], [X - 0.19, -0.25, 0.4]); ball(0.012, X - 0.195, -0.248, 0.4, b);

		// In the rack by the door: a lollipop, large calibre
		shiny(pole(0.0065, 0.3, 0.435, -0.4, 0.42, w)); shiny(box(0.05, 0.022, 0.04, 0.435, -0.31, 0.43, CHROME)); const lolly = group(0.435, -0.225, 0.42); shiny(round(0.044, 0.02, 0, 0, 0, '#ff3a2e', lolly)); for (const r of [0.032, 0.02, 0.008]) T.ring(r, 0.0035, 0, 0, -0.01, w, 0, lolly);

		T.cage({ half: 0.5, low: -0.21, high: 0.165, z0: 0.62, z1: 0.27, color: w, lining: '#9aa3bd', door: blue });
		// Handle of the spotlight, visor, a badge on a chain
		shiny(round(0.012, 0.09, 0.47, -0.1, 0.5, CHROME)); shiny(ball(0.05, 0.56, -0.1, 0.62, CHROME)); T.pipe(0.007, DARK, [0.47, -0.1, 0.46], [0.47, -0.15, 0.44]);
		box(0.3, 0.05, 0.01, X + 0.03, 0.125, 0.3, soft).rotation.x = 0.9;
		T.mirror(-0.05, 0.095, 0.33);
		const c = T.hang(-0.05, 0.07, 0.32, 0.045, CHROME); const star = new THREE.Shape(spokes(10, PI / 2).map((a, i) => { const r = i % 2 ? 0.0135 : 0.025; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r - 0.02); })); shiny(add(new THREE.ExtrudeGeometry(star, { depth: 0.004, bevelEnabled: false }), '#ffd23a', 0, 0, 0, c)); round(0.008, 0.008, 0, -0.02, 0.001, '#ff6fb5', c);
		f.wiper(0.44, -0.2, 0.64, 0.4, 0.75); f.wiper(0.02, -0.2, 0.64, 0.4, 0.75);

	},

	// Bare as a rally car is: a white sheet with bonbons for fuses, the needle of the big turbo right in front, stripes in three colours, spotlights on the bonnet
	gruppeb(k, f) {

		const T = inside(k, f, 'gruppeb'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole, ball } = T, w = C.white, dark = '#1f1633', o = '#ff7a1a', p = C.pink, y = C.yellow, three = [y, o, p];
		shiny(box(1.02, 0.1, 0.66, 0, 0.62, 0.75, w, out)); for (const [i, c] of three.entries()) box(0.13, 0.012, 0.66, 0.14 + i * 0.13, 0.672, 0.75, c, out); for (let i = 0; i < 3; i ++) box(0.34, 0.012, 0.05, -0.24, 0.672, 0.66 + i * 0.12, dark, out);
		for (const x of [-0.33, -0.11, 0.11, 0.33]) { shiny(add(new THREE.SphereGeometry(0.1, 10, 6, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2).scale(1, 1, 0.7), y, x, 0.72, 1.12, out)); }
		for (const s of [-1, 1]) box(0.24, 0.12, 0.7, s * 0.61, 0.68, 0.72, w, out);

		T.dash(0.98, '#e4dff0', { front: 0.465, high: -0.205, lean: 0.1, deep: 0.62 }); T.floor(dark);
		box(0.98, 0.014, 0.15, 0, -0.201, 0.55, dark);   // felt against the glare
		// Stripes across the panel, over the wheel they turn upwards
		for (const [i, c] of three.entries()) flat(0.98, 0.012, 0, -0.345 - i * 0.014, 0.004, c);
		clock(0.052, X, -0.288, { most: 3, step: 0.25, named: 4, red: 2.5, unit: 'TURBO', pale: true }, (s) => Math.max(0, (s.rpm - 1500) / 2100), y, 0.007);
		clock(0.036, X + 0.102, -0.28, { most: 9, step: 1, named: 3, red: 7, unit: 'RPM', plain: true }, revs, o); clock(0.036, X - 0.102, -0.28, { most: 240, step: 20, named: 4, red: 999, unit: 'km/h', plain: true }, kmh, p);
		clock(0.021, X + 0.17, -0.245, small('H', 0.9), heat); clock(0.021, X + 0.17, -0.3, small('O'), oil); clock(0.021, X - 0.166, -0.245, small('N'), nitro);
		T.map(0.128, 0.088, -0.065, -0.272, dark);
		// Fuses: bonbons in two rows, each with its name. One is missing
		flat(0.2, 0.105, -0.262, -0.275, 0.004, dark); for (let i = 0; i < 10; i ++) { const x = -0.182 - i % 5 * 0.04, yy = -0.252 - (i > 4 ? 0.046 : 0); if (i !== 7) bonbon(k, 0.0085, x, yy, on(yy) - 0.011, [y, o, p, '#6ff0ff', '#8fe36a'][(i * 3) % 5]); }
		T.words('WIPE  HORN  LAMP  PUMP  LUCK', 0.2, 0.016, -0.262, -0.275, on(-0.275) - 0.0055, T.lean, w, null, 0.85);
		// Switches with covers, a trip counter in the hands of the co-driver, his papers
		for (let i = 0; i < 3; i ++) { shiny(box(0.022, 0.03, 0.02, 0.012 - i * 0.03 - 0.01, -0.335, on(-0.335) - 0.012, C.red)); }
		box(0.15, 0.11, 0.008, -0.31, -0.175, 0.53, '#c98846').rotation.x = 0.35; T.words(['LEFT 3 LONG', 'DO NOT LICK', 'RIGHT 5'], 0.138, 0.094, -0.31, -0.175, 0.5255, 0.35, '#24123f', '#fffbe8', 0.8); shiny(box(0.04, 0.014, 0.012, -0.31, -0.126, 0.545, CHROME));

		// A deep suede wheel, yellow on top, three spokes with holes, a wrapped bonbon for the horn
		const g = f.wheel(0.13, 0.013, X, -0.265, 0.335, 0.22, dark, y);
		for (const [i, a] of [0, PI, -PI / 2].entries()) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.11, 0.026, 0.006, 0.07, 0, 0.004, three[i], arm)); for (const x of [0.055, 0.08, 0.103]) round(0.0065, 0.008, x, 0, 0.003, dark, arm); }
		round(0.034, 0.024, 0, 0, 0, dark, g); bonbon(k, 0.015, 0, 0, -0.012, p, g);
		// Gear lever, long and close to the wheel, the handbrake standing up beside it
		T.pipe(0.007, CHROME, [0.0, -0.6, 0.3], [0.015, -0.29, 0.35]); ball(0.02, 0.016, -0.272, 0.352, w); T.pipe(0.009, o, [-0.06, -0.62, 0.3], [-0.055, -0.33, 0.37]); bundle(tube(0.014, [-0.056, -0.38, 0.358], [-0.055, -0.31, 0.375]), dark);

		T.cage({ half: 0.47, low: -0.2, high: 0.16, z0: 0.6, z1: 0.26, color: w, lining: '#f1ecff', door: '#e4dff0' });
		shiny(bundle([...twice(0.015, [0.42, -0.4, 0.56], [0.415, -0.2, 0.49], [0.39, 0.14, 0.24]), ...tube(0.015, [0.39, 0.14, 0.24], [-0.39, 0.14, 0.24]), ...twice(0.013, [0.42, -0.42, 0.42], [0.45, -0.32, -0.3])], o)); bundle(twice(0.021, [0.412, -0.1, 0.46], [0.398, 0.05, 0.32]), dark);
		for (const [i, c] of three.entries()) box(0.05, 0.003, 0.7, X + 0.06 - i * 0.055, 0.158, -0.12, c);
		T.mirror(-0.03, 0.09, 0.31, dark, 0.2);
		// A small bell of chocolate, for luck
		const d = T.hang(-0.03, 0.066, 0.3, 0.04, p); add(new THREE.ConeGeometry(0.021, 0.036, 10), y, 0, -0.018, 0, d); ball(0.0065, 0, -0.038, 0, o, d); box(0.03, 0.007, 0.006, 0, 0, 0, p, d);
		f.wiper(0.4, -0.195, 0.62, 0.36, 0.75); f.wiper(0.0, -0.195, 0.62, 0.36, 0.75);

	},

	// A smokehouse on the road: gingham on the dashboard, a pair of scales for the speed, a thermometer from rare to done, sauces, a sausage for a gear lever, chillies on the mirror
	rauchlaster(k, f) {

		const T = inside(k, f, 'rauchlaster'), { box, add, bundle, out, X, shiny, round, ring, flat, clock, on, group, pole, ball } = T, c = '#b8391c', cream = '#f4e3bd', d = '#1c1512', steel = '#4a4a50', wood = '#9a6236';
		shiny(box(1.16, 0.12, 0.78, 0, 0.74, 1.02, c, out)); box(0.3, 0.03, 0.78, 0, 0.8, 1.02, cream, out); shiny(box(0.36, 0.16, 0.36, 0, 0.86, 1.04, steel, out)); bundle([0, 1, 2, 3, 4].map((i) => brick(0.37, 0.165, 0.014, 0, 0.862, 0.9 + i * 0.07)), CHROME, out);
		for (const s of [-1, 1]) shiny(box(0.28, 0.2, 0.86, s * 0.69, 0.6, 0.92, c, out));

		shiny(T.dash(1.08, c, { front: 0.48, high: -0.215, lean: 0.08, deep: 0.68 })); T.floor(d, 1.1);
		// The cloth: squares in red, white and in between, hanging over the edge a little
		const size = 0.036, cloth = [[], []]; for (let i = 0; i < 30; i ++) for (let j = 0; j < 5; j ++) { const kind = i % 2 + j % 2; if (kind) cloth[kind - 1].push(brick(size, 0.003, size, -0.522 + i * size, -0.2125, 0.5 + j * size)); }
		box(1.08, 0.004, 0.19, 0, -0.2145, 0.575, '#fff6ea'); bundle(cloth[0], '#e88a7a'); bundle(cloth[1], '#cf2f22'); for (let i = 0; i < 30; i ++) box(size, 0.02, 0.004, -0.522 + i * size, -0.224, 0.476, i % 2 ? '#cf2f22' : '#fff6ea');
		flat(1.08, 0.1, 0, -0.298, 0.006, wood); bundle([0, 1, 2].map((i) => brick(1.08, 0.003, 0.003, 0, -0.274 - i * 0.026, on(-0.274 - i * 0.026) - 0.0065)), '#6d4222'); for (const yy of [-0.246, -0.35]) shiny(flat(1.08, 0.006, 0, yy, 0.01, CHROME));
		T.front -= 0.003;
		// Butcher's scales for the speed
		clock(0.054, X, -0.297, { most: 240, step: 20, named: 3, red: 999, unit: 'km/h', pale: true }, kmh, CHROME, 0.007);
		clock(0.033, X + 0.105, -0.297, small('N'), nitro, CHROME, 0.005); clock(0.033, X - 0.105, -0.297, small('O'), oil, CHROME, 0.005);
		// How well it is done: goes by the heat
		flat(0.062, 0.1, 0.034, -0.298, 0.006, cream); T.words(['DONE', 'PINK', 'RARE'], 0.058, 0.094, 0.034, -0.298, on(-0.298) - 0.0075, T.lean, c, null, 0.85);
		// The map is the menu, on a wooden board with a handle
		shiny(flat(0.19, 0.128, -0.1, -0.29, 0.016, '#c98f56')); flat(0.05, 0.034, -0.215, -0.29, 0.016, '#c98f56'); f.screen(0.15, 0.102, -0.1, -0.29, on(-0.29) - 0.0175, T.lean); round(0.008, 0.004, -0.222, -0.29, on(-0.29) - 0.018, d);
		T.words(["TODAY'S", 'SPECIAL:', 'SMOKE'], 0.1, 0.082, -0.302, -0.298, on(-0.298) - 0.009, T.lean, cream, '#26352c', 0.8);
		// Sauces in their rack, salt and pepper, tongs
		for (const [i, col] of ['#d42a1c', '#ffc72e', '#5a2412'].entries()) { const x = -0.06 - i * 0.052; pole(0.018, 0.06, x, -0.18, 0.61, col); shiny(add(new THREE.ConeGeometry(0.014, 0.034, 9), col, x, -0.134, 0.61)); } box(0.17, 0.012, 0.05, -0.112, -0.192, 0.6, CHROME);
		for (const [x, col] of [[-0.29, '#ffffff'], [-0.33, d]]) { pole(0.013, 0.036, x, -0.192, 0.6, col); shiny(add(new THREE.SphereGeometry(0.0135, 8, 5, 0, PI * 2, 0, PI / 2), CHROME, x, -0.174, 0.6)); }
		for (const s of [-1, 1]) shiny(box(0.17, 0.004, 0.008, 0.395, -0.207, 0.59 + s * 0.009, CHROME)).rotation.y = s * 0.09;

		// The wheel: a pretzel stick bent round, with grains of salt. A steak for the horn
		const g = f.wheel(0.148, 0.0125, X, -0.283, 0.345, 0.38, '#8a4a1e', cream);
		bundle(Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 0.148 + (i % 3 - 1) * 0.006; return brick(0.006, 0.005, 0.005, Math.cos(a) * r, Math.sin(a) * r, -0.0115, i, i * 2, i * 3); }), '#fffdf5', g);
		for (const a of [0.12, PI - 0.12, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.13, 0.02, 0.007, 0.075, 0, 0.004, CHROME, arm)); }
		const steak = (scale, color, z) => { const m = add(new THREE.ExtrudeGeometry(new THREE.Shape([[-46, -6], [-40, 20], [-16, 32], [14, 28], [40, 34], [50, 14], [38, -8], [16, -18], [-4, -32], [-30, -28]].map(([a, b]) => new THREE.Vector2(a * 0.001 * scale, b * 0.001 * scale))), { depth: 0.008, bevelEnabled: false }), color, 0, 0, z, g); return m; }; steak(1.12, cream, -0.008); steak(1, '#a83a2a', -0.0105); ball(0.009, 0.024, 0.014, -0.009, cream, g).scale.z = 0.5; bundle([-1, 0, 1].map((i) => brick(0.044, 0.004, 0.002, -0.012 + i * 0.004, 0.002 + i * 0.013, -0.0112, 0, 0, 0.5)), '#4a1810', g);
		// A sausage on a fork
		T.pipe(0.006, CHROME, [-0.0, -0.6, 0.3], [-0.0, -0.33, 0.36]); shiny(bundle(tube(0.0165, [-0.03, -0.316, 0.36], [-0.01, -0.306, 0.36], [0.012, -0.306, 0.36], [0.032, -0.316, 0.36]), '#a8442a'), 30); for (const s of [-1, 1]) ball(0.0165, s * 0.031, -0.316, 0.36, '#a8442a');

		T.cage({ half: 0.5, low: -0.21, high: 0.165, z0: 0.62, z1: 0.32, color: c, lining: cream, door: c });
		T.mirror(-0.04, 0.09, 0.38);
		// A string of chillies
		const s = T.hang(-0.04, 0.066, 0.37, 0.03, '#4f7a2a'); for (let i = 0; i < 6; i ++) { const m = shiny(add(new THREE.ConeGeometry(0.0075, 0.042, 7).rotateX(PI).translate(0, -0.02, 0), i % 3 ? '#e0241c' : '#ff7a1a', 0, -0.004 - i * 0.011, 0, s)); m.rotation.set(0.2, i * 2.1, (i % 2 ? 1 : -1) * 0.75); } box(0.006, 0.07, 0.006, 0, -0.03, 0, '#4f7a2a', s);
		f.wiper(0.44, -0.205, 0.65, 0.4, 0.7); f.wiper(0.02, -0.205, 0.65, 0.4, 0.7);

	},

	// The only one here after photos from the user: a saloon of the seventies. Four gauges in wood, a large thin wheel with one broad bar, pressed with scrolls, two round vents on top,
	// a strip of wood and chrome for the passenger, a visor full of little holes, doors in caramel. The badge is a pot of marmalade
	marmelade(k, f) {

		const T = inside(k, f, 'marmelade'), { box, add, bundle, out, body, X, shiny, round, ring, flat, clock, on, group, pole, ball } = T, b = '#a5331a', black = '#1b1a1f', soft = '#2a292f', wood = '#8a4f22', grain = '#6a3814', beige = '#cbb48e', caramel = '#a35a26';
		const had = body.children.length;
		k.shell([[1.24, 0.5, 0.32, 0.53, 0.42, 0.535, 0.56, 0.52, 0.67, 0.48, 0.7, 0.3, 0.705, 0, 0.71], [1.18, 0.52, 0.28, 0.55, 0.4, 0.555, 0.58, 0.54, 0.695, 0.5, 0.725, 0.32, 0.73, 0, 0.735], [0.8, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.705, 0.51, 0.735, 0.34, 0.74, 0, 0.75], [0.48, 0.53, 0.24, 0.56, 0.38, 0.565, 0.59, 0.545, 0.71, 0.515, 0.74, 0.46, 0.75, 0, 0.765]], () => b, b, '#ff8a55', 20);
		out.add(...body.children.slice(had)); box(0.02, 0.012, 0.6, 0, 0.752, 0.88, '#8f2d12', out); for (const s of [-1, 1]) box(0.2, 0.012, 0.03, s * 0.2, 0.75, 0.62, black, out);

		shiny(T.dash(1.0, black, { front: 0.475, high: -0.195, lean: 0.1, deep: 0.64 }), 12); T.floor('#121015');
		flat(1.0, 0.006, 0, -0.222, 0.004, soft); flat(1.0, 0.004, 0, -0.35, 0.006, CHROME);
		// The wood with its round end, a chrome line around it. From the left: tank, how warm it is, engine speed, speed
		const panel = (grow, color, l) => { const w = 0.3 + grow * 2, h = 0.098 + grow * 2, r = h * 0.42, x = X + 0.025; for (const m of [flat(w - r * 2, h, x, -0.278, l, color), flat(w, h - r * 2, x, -0.278, l, color), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => { const c = round(r, l, x + i * (w / 2 - r), -0.278 + j * (h / 2 - r), 0, color), y = -0.278 + j * (h / 2 - r); c.position.z = on(y) - l / 2; c.rotation.x = T.lean; return c; }))]) shiny(m, 30); };
		panel(0.0035, CHROME, 0.004); panel(0, wood, 0.006); bundle(Array.from({ length: 6 }, (_, i) => { const y = -0.24 - i * 0.0155; return brick(0.25 - (i % 3) * 0.03, 0.0022, 0.001, X + 0.025 + (i % 2 ? 0.012 : -0.01), y, on(y) - 0.0062, T.lean); }), grain);
		clock(0.022, X + 0.145, -0.286, small('N'), nitro); clock(0.022, X + 0.092, -0.286, small('H', 0.9), heat);
		clock(0.04, X + 0.022, -0.276, { most: 8, step: 0.5, named: 2, red: 6, unit: 'x1000', plain: true }, revs, CHROME, 0.005); clock(0.04, X - 0.068, -0.276, { most: 180, step: 10, named: 4, red: 999, unit: 'km/h', plain: true }, kmh, CHROME, 0.005);
		// Knob of the choke, the little clock
		shiny(round(0.009, 0.03, X + 0.12, -0.352, on(-0.352) - 0.015, black)); clock(0.02, X - 0.155, -0.262, small('V'), volts);
		// Two round vents on top, turned towards the seats
		k.slab(0.26, [[0.62, -0.2], [0.58, -0.168], [0.545, -0.168], [0.487, -0.196]], black, -0.065);
		for (const x of [-0.005, -0.125]) {

			const v = group(x, -0.186, 0.511); v.rotation.set(1.05, 0, 0); round(0.041, 0.03, 0, 0, 0.012, soft, v); ring(0.039, 0.0045, 0, 0, -0.004, '#4a4952', 0, v); round(0.036, 0.004, 0, 0, -0.003, '#08080b', v);
			bundle([-2, -1, 0, 1, 2].map((i) => brick(2 * Math.sqrt(0.034 ** 2 - (i * 0.0125) ** 2), 0.005, 0.006, 0, i * 0.0125, -0.006)), '#3b3a43', v); shiny(round(0.006, 0.008, 0, 0, -0.01, CHROME, v));

		}
		// Middle: the small map in a chrome frame where the radio was, its keys, sliders for the heating
		T.map(0.128, 0.088, -0.065, -0.296, CHROME, 0.007); for (let i = 0; i < 5; i ++) shiny(flat(0.02, 0.013, -0.017 - i * 0.024, -0.361, 0.014, CHROME));
		// The passenger looks at wood between chrome, above the lid
		flat(0.33, 0.026, -0.322, -0.25, 0.006, wood); for (const y of [-0.235, -0.265]) shiny(flat(0.335, 0.004, -0.322, y, 0.009, CHROME)); flat(0.3, 0.08, -0.322, -0.315, 0.006, soft); shiny(flat(0.03, 0.01, -0.322, -0.29, 0.012, CHROME));

		// The wheel: thin, large, hardly dished, across it the bar, chrome at both ends
		const g = f.wheel(0.158, 0.0075, X, -0.252, 0.365, 0.28, black, '#3a3942');
		const bar = (w0, w1, h0, h1, z, color, l, s = 0) => { const pts = s ? [[w0, -h0], [w1, -h1], [w1, h1], [w0, h0]].map(([x, y]) => [x * s, y]) : [[-w1, -h1], [-w0, -h0], [w0, -h0], [w1, -h1], [w1, h1], [w0, h0], [-w0, h0], [-w1, h1]]; const m = k.plate(pts.map(([x, y]) => [x, y - 0.012]), z, color, l); g.add(m); return shiny(m, 24); };
		bar(0.05, 0.112, 0.029, 0.018, -0.012, soft, 0.016); for (const s of [-1, 1]) { bar(0.112, 0.152, 0.0165, 0.009, -0.008, CHROME, 0.01, s); bar(0.12, 0.148, 0.007, 0.004, -0.0095, black, 0.002, s); }
		// Scrolls, as if pressed into the leather
		const curls = []; for (const s of [-1, 1]) for (const [x, y, r, from, len] of [[0.034, 0.002, 0.0095, 0, 5], [0.054, -0.007, 0.009, 2.5, 5], [0.073, 0.003, 0.0075, 0, 5], [0.089, -0.005, 0.006, 2.5, 5]]) { const c = new THREE.TorusGeometry(r, 0.0016, 4, 14, len).rotateZ(from); if (s < 0) c.rotateY(PI); curls.push(c.translate(s * x, y - 0.012, -0.0125)); }
		bundle(curls, '#55535f', g); shiny(box(0.026, 0.034, 0.004, 0, -0.012, -0.013, CHROME, g)); box(0.021, 0.029, 0.004, 0, -0.012, -0.0145, '#c4202c', g); round(0.0075, 0.004, 0, -0.0145, -0.017, '#ff9a1f', g); box(0.013, 0.004, 0.003, 0, -0.004, -0.0165, '#fff3d8', g);
		T.pipe(0.0045, CHROME, [X + 0.03, -0.325, 0.44], [X + 0.18, -0.318, 0.42]); ball(0.008, X + 0.182, -0.318, 0.42, black);
		// Gear lever with its boot in orange, on the console
		box(0.17, 0.12, 0.4, -0.03, -0.55, 0.3, black); pole(0.045, 0.07, -0.03, -0.46, 0.38, '#c4501f', undefined, 0.012); T.pipe(0.0055, CHROME, [-0.03, -0.44, 0.38], [-0.02, -0.345, 0.385]); ball(0.017, -0.02, -0.333, 0.386, black);

		T.cage({ half: 0.47, low: -0.2, high: 0.165, z0: 0.61, z1: 0.35, thick: 0.026, color: black, lining: beige, door: caramel });
		for (const s of [-1, 1]) { shiny(box(0.012, 0.006, 0.9, s * 0.458, -0.27, 0.05, CHROME)); shiny(box(0.112, 0.082, 0.02, s * 0.59, -0.15, 0.54, CHROME)); }
		// The visors, with their holes
		for (const x of [X, -0.235]) { const v = group(x, 0.128, 0.345); v.rotation.x = -0.75; shiny(box(0.33, 0.085, 0.012, 0, 0, 0, beige, v), 8); bundle(Array.from({ length: 84 }, (_, i) => brick(0.0032, 0.0032, 0.001, -0.15 + i % 14 * 0.023, -0.032 + Math.floor(i / 14) * 0.0128, -0.0064)), '#8f7a58', v); }
		T.mirror(-0.02, 0.055, 0.41, black, 0.14);
		// A small pot of marmalade
		const d = T.hang(-0.02, 0.034, 0.4, 0.035); pole(0.015, 0.026, 0, -0.02, 0, '#ff8a1f', d); pole(0.0155, 0.011, 0, -0.021, 0, '#fff6e0', d); pole(0.0165, 0.007, 0, -0.004, 0, C.red, d);
		f.wiper(0.42, -0.19, 0.63, 0.36, 0.65); f.wiper(0.02, -0.19, 0.63, 0.36, 0.65);

	},

	// After photos from the user of the first hot hatchback: two clocks and the radio in one box that sits on the dashboard, a wheel with three spokes of metal and a deep dish,
	// two small gauges in the console, a gear knob like a golf ball, the tartan of the seats on the visors. The small map has the place of the radio, the horns hang from the mirror
	matcha(k, f) {

		const T = inside(k, f, 'matcha'), { box, add, bundle, slab, out, body, X, shiny, round, ring, flat, clock, on, group, pole, ball } = T, { silver } = TEA, black = '#1c1c20', soft = '#2a2a2f', panel = '#101114', grain = '#3a3a41';
		const matt = (m) => k.gloss(m, '#5a5c66', 8), had = body.children.length;
		teaHorns(k, teaSkin(k, true).skin); out.add(...body.children.slice(had));
		out.position.y -= TEA.low;
		for (const s of [-1, 1]) box(0.008, 0.008, 0.74, s * 0.34, 0.717, 0.851, '#535a2f', out).rotation.x = 0.085;
		bundle(Array.from({ length: 16 }, (_, i) => brick(0.014, 0.004, 0.022, (i - 7.5) * 0.026, 0.777, 0.498, 0.14)), DARK, out);

		matt(T.dash(1.02, black, { front: 0.48, high: -0.215, lean: 0.1, deep: 0.62, drop: 0.24 })); T.floor('#0f0f12');
		bundle([0.3, 0, -0.3].map((x) => brick(0.22, 0.002, 0.012, x, -0.2145, 0.565)), DARK);
		// The box: a raised rim around a flat black panel, from the driver to the middle
		const M = 0.045, W = 0.43, y0 = -0.318, y1 = -0.19, m = (y0 + y1) / 2, h = y1 - y0;
		matt(slab(W + 0.03, [[0.56, -0.2], [0.53, y1 + 0.016], [0.452, y1 + 0.014], [0.44, y1 + 0.004], [0.456, y1 - 0.002], [0.49, -0.215], [0.56, -0.23]], soft, M));
		for (const s of [-1, 1]) matt(slab(0.015, [[0.5, y1 + 0.01], [0.445, y1 + 0.01], [0.44, y1], [0.452, y0], [0.5, y0]], soft, M + s * (W / 2 + 0.0075)));
		matt(box(W + 0.03, 0.012, 0.03, M, y0 - 0.004, on(y0) - 0.012, soft)); shiny(flat(W, h, M, m, 0.003, panel), 20);
		// Engine speed and speed, a switch on their left, warning lights above
		clock(0.05, X + 0.012, -0.254, { most: 8, step: 1, named: 2, red: 7, unit: 'x1000', plain: true }, revs, '#2c2d33', 0.003);
		clock(0.05, X - 0.1, -0.254, { most: 220, step: 20, named: 2, red: 999, unit: 'km/h', plain: true }, kmh, '#2c2d33', 0.003);
		shiny(flat(0.02, 0.026, X + 0.0835 - 0.012, -0.236, 0.01, '#26272d')); T.keys(['#ff3b30', '#ff3b30'], X + 0.076, -0.285, 0.013, 0.01); T.keys(['#35d060', '#4f8dff', '#ffb21f'], X - 0.03, -0.2, 0.014, 0.008);
		// Where the radio was: hazard lights on top, the small map, two knobs, a slider for the heating
		T.keys(['#ff3024'], -0.03, -0.202, 0.03, 0.022); shiny(flat(0.026, 0.014, -0.085, -0.202, 0.008, '#2b2c32')); shiny(flat(0.026, 0.014, -0.125, -0.202, 0.008, '#2b2c32'));
		T.map(0.112, 0.08, -0.085, -0.259, silver, 0.003); for (const x of [-0.016, -0.156]) { shiny(round(0.0085, 0.014, x, -0.282, on(-0.282) - 0.009, '#33343b')); shiny(round(0.005, 0.016, x, -0.282, on(-0.282) - 0.0095, silver)); }
		flat(0.12, 0.003, -0.085, -0.31, 0.006, '#5b5d66'); shiny(flat(0.009, 0.012, -0.055, -0.31, 0.014, silver));
		// Vents at the doors, a shelf for the passenger with a line of light along it
		for (const x of [0.435, -0.44]) { matt(flat(0.12, 0.062, x, -0.256, 0.006, soft)); flat(0.106, 0.05, x, -0.256, 0.009, '#08080a'); bundle([-2, -1, 0, 1, 2].map((i) => brick(0.104, 0.0035, 0.008, x, -0.256 + i * 0.01, on(-0.256 + i * 0.01) - 0.009, 0.5)), grain); }
		matt(flat(0.17, 0.075, -0.285, -0.26, 0.004, soft)); flat(0.36, 0.004, -0.33, -0.322, 0.008, silver); matt(flat(0.33, 0.1, -0.345, -0.385, 0.012, soft));

		// Console with two small gauges: how hot the tea is, how much of it is left
		matt(slab(0.17, [[0.52, -0.33], [0.468, -0.335], [0.452, -0.44], [0.36, -0.52], [0.1, -0.56], [0.1, -0.75], [0.52, -0.75]], black, -0.085));
		const well = group(-0.085, -0.39, 0.456); well.rotation.x = 0.12; box(0.14, 0.062, 0.006, 0, 0, 0.002, panel, well);
		for (const [x, scale, of] of [[0.034, small('N'), nitro], [-0.034, small('H', 0.9), heat]]) { round(0.0275, 0.01, -0.085 + x, -0.39, 0.452, DARK).rotation.x = 0.12; ring(0.0265, 0.003, -0.085 + x, -0.39, 0.446, '#8b8f98', 0.12); f.gauge(0.025, -0.085 + x, -0.39, 0.444, 0.12, scale, of); }
		pole(0.04, 0.06, -0.085, -0.5, 0.33, '#0c0c0f', undefined, 0.012); T.pipe(0.005, silver, [-0.085, -0.475, 0.33], [-0.08, -0.4, 0.335]);
		ball(0.021, -0.08, -0.383, 0.336, '#16161a'); bundle(Array.from({ length: 46 }, (_, i) => { const v = 1 - (i + 0.5) / 46 * 2, r = Math.sqrt(1 - v * v), a = i * 2.39996; return new THREE.SphereGeometry(0.0021, 4, 3).translate(-0.08 + Math.cos(a) * r * 0.0205, -0.383 + v * 0.0205, 0.336 + Math.sin(a) * r * 0.0205); }), '#4a4b54');

		// The wheel: thick and black, three metal spokes with a slot each, a deep round pad with the cup at the bottom
		const g = f.wheel(0.15, 0.0115, X, -0.262, 0.35, 0.3, '#1d1d21', '#3a3a41'), hoop = add(new THREE.TorusGeometry(0.15, 0.0045, 5, 32), '#33343a', 0, 0, -0.009, g); matt(hoop);
		for (const a of [0, PI, -PI / 2]) {

			const arm = group(0, 0, 0, g), shape = new THREE.Shape([[0.035, -0.021], [0.142, -0.0165], [0.146, 0], [0.142, 0.0165], [0.035, 0.021]].map(([x, y]) => new THREE.Vector2(x, y)));
			shape.holes.push(new THREE.Path([[0.066, -0.0075], [0.066, 0.0075], [0.112, 0.006], [0.116, 0], [0.112, -0.006]].map(([x, y]) => new THREE.Vector2(x, y))));
			arm.rotation.z = a; shiny(add(new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false }), '#c4c8cf', 0, 0, -0.004, arm), 40);
			matt(add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.024, 10).rotateZ(PI / 2), '#1d1d21', 0.146, 0, 0, arm));

		}
		matt(round(0.052, 0.026, 0, 0, -0.012, '#222227', g)); matt(add(new THREE.TorusGeometry(0.041, 0.011, 7, 24), '#2a2a30', 0, 0, -0.026, g)); round(0.032, 0.002, 0, 0, -0.026, '#0b0b0d', g); teacup(k, 0.034, 0, -0.003, -0.03, PI, g);
		matt(bundle(tube(0.034, [X, -0.33, 0.46], [X, -0.285, 0.385]), black));
		T.pipe(0.0048, black, [X + 0.03, -0.29, 0.42], [X + 0.17, -0.27, 0.41]); T.pipe(0.0048, black, [X - 0.03, -0.29, 0.42], [X - 0.17, -0.27, 0.41]);

		T.cage({ half: 0.48, low: -0.21, high: 0.125, z0: 0.58, z1: 0.26, thick: 0.026, color: TEA.b, lining: '#d8d4c6', door: '#1b1b1f' });
		for (const s of [-1, 1]) { matt(box(0.012, 0.05, 0.2, s * 0.455, -0.4, 0.02, soft)); shiny(box(0.012, 0.02, 0.07, s * 0.458, -0.29, 0.12, '#33343b')); }
		// The tartan of its seats, on the visors as well, otherwise nobody would see it: red and yellow lines on black
		for (const x of [X, -0.235]) {

			const v = group(x, 0.084, 0.252); v.rotation.x = -0.35; matt(box(0.33, 0.056, 0.012, 0, 0, 0, black, v));
			const cloth = f.sticker(0.318, 0.046, 0, 0, -0.0068, 0, (c, w, H) => {

				c.fillStyle = '#17171c'; c.fillRect(0, 0, w, H);
				const n = 22; for (const [at, wide, color] of [[3, 7, '#d0202c99'], [15, 2, '#e8404acc'], [20, 1, '#e2c93a']]) { c.fillStyle = color; for (let i = at; i < w; i += n) c.fillRect(i, 0, wide, H); for (let i = at; i < H; i += n) c.fillRect(0, i, w, wide); }

			});
			v.add(cloth);

		}
		T.mirror(-0.02, 0.05, 0.36, black, 0.14);
		// The horns once more (the user's wish), the same from both sides, on a string between the fingers
		const t = T.hang(-0.02, 0.03, 0.35, 0.05, '#f7f4e8'), size = 0.075;
		for (const [color, layer, points] of HAND) { const deep = 0.004 + layer * 0.0016; add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(-u * size, (v - 0.62) * size))), { depth: deep, bevelEnabled: false }), color, 0, 0, -deep / 2, t); }
		f.wiper(0.42, -0.19, 0.6, 0.36, 0.75); f.wiper(0.02, -0.19, 0.6, 0.36, 0.75);

	},

	// After five photos from the user of such a convertible, but in the colours of this one: walnut and chrome, padded caramel leather above and below, two clocks in wooden pods with a
	// tall glass between them (here the small map), the big ivory wheel with its chrome horn ring, lever on the column, radio with five keys, a square clock (here the nitro) and a car phone
	cabrio(k, f) {

		const T = inside(k, f, 'cabrio'), { box, add, bundle, out, body, X, shiny, round, ring, flat, on, group, ball } = T, { c, d, chrome, tan, seam, white, wood } = VANILLA, black = '#17161b';
		const leather = (m) => k.gloss(m, '#8a6a50', 10), polish = (m) => k.gloss(m, '#ffd9b8', 60), had = body.children.length;
		const eyes = body.position.clone(); body.position.set(0, 0, 0); vanillaSkin(k, true); body.position.copy(eyes);   // strips point the wrong way on a body that has been moved
		out.add(...body.children.slice(had));
		for (const s of [-1, 1]) { const m = ball(0.045, s * 0.62, 0.84, 0.3, chrome, out); m.scale.z = 0.7; add(new THREE.CircleGeometry(0.036, 14).rotateY(PI), GLASS, s * 0.62, 0.84, 0.267, out); shiny(box(0.014, 0.08, 0.014, s * 0.6, 0.79, 0.31, chrome, out)); }

		// Along x: a roll of leather, r thick, from x0 to x1
		const roll = (r, x0, x1, y, z, flatter = 1) => { const m = leather(add(new THREE.CylinderGeometry(r, r, x1 - x0, 14).rotateZ(PI / 2), tan, (x0 + x1) / 2, y, z)); m.scale.y = flatter; return m; };
		// Streaks in the wood: n of them on a front w wide and h high
		const grain = (n, w, h, x, y, z, lean = 0) => { for (const [color, o] of [['#34130c', 0], ['#7d3b20', 0.5]]) bundle(Array.from({ length: n }, (_, i) => { const l = w * (0.25 + (i * 0.37 + o) % 0.45), v = ((i + o + 0.25) / n - 0.5) * h * 0.94; return brick(l, h * 0.022 + 0.0006, 0.001, x + ((i * 0.618 + o) % 1 - 0.5) * (w - l), y + v, z + v * Math.tan(lean), lean); }), color); };

		// Sill of wood below the windscreen with its vents, the wooden front, leather above and below it
		polish(k.slab(1.06, [[0.66, -0.225], [0.6, -0.202], [0.53, -0.2], [0.53, -0.26], [0.66, -0.26]], wood)); T.floor(black);
		bundle([-0.12, -0.33].map((x) => brick(0.16, 0.004, 0.022, x, -0.199, 0.585)), '#34130c'); bundle([-0.12, -0.33].flatMap((x) => [-3, -2, -1, 0, 1, 2, 3].map((i) => brick(0.004, 0.006, 0.02, x + i * 0.02, -0.198, 0.585))), wood);
		polish(T.dash(1.04, wood, { front: 0.485, high: -0.235, lean: 0.12, deep: 0.62, drop: 0.2 }));
		grain(7, 0.5, 0.07, -0.27, -0.298, on(-0.298) - 0.0005, 0.12); grain(6, 0.32, 0.06, 0.35, -0.305, on(-0.305) - 0.0005, 0.12);
		roll(0.03, -0.52, X - 0.155, -0.226, 0.487, 0.85); roll(0.03, X + 0.155, 0.52, -0.226, 0.487, 0.85); roll(0.032, -0.52, 0.52, -0.367, 0.462, 0.9);
		const line = (x0, x1, y, t = 0.004) => shiny(flat(x1 - x0, t, (x0 + x1) / 2, y, 0.008, chrome));
		line(-0.52, 0.52, -0.337); for (const y of [-0.2535, -0.26]) { line(-0.52, -0.2, y, 0.0035); line(X + 0.16, 0.52, y, 0.0035); }

		// Two pods of wood, a bridge between them with the glass
		const Y = -0.205, face = 0.446;
		for (const s of [-1, 1]) {

			const x = X + s * 0.094;
			polish(round(0.062, 0.12, x, Y, 0.512, wood)); polish(add(new THREE.TorusGeometry(0.0585, 0.0065, 7, 26), '#7d3b20', x, Y, 0.452)); round(0.054, 0.004, x, Y, 0.4505, d); ring(0.0515, 0.0032, x, Y, face - 0.001, chrome, 0);

		}
		f.gauge(0.05, X + 0.094, Y, face, 0, { most: 7, step: 0.5, named: 2, red: 6, unit: 'x1000', plain: true }, revs);
		f.gauge(0.05, X - 0.094, Y, face, 0, { most: 240, step: 20, named: 2, red: 999, unit: 'km/h', plain: true }, kmh);
		polish(box(0.13, 0.112, 0.1, X, Y - 0.004, 0.505, wood)); shiny(box(0.081, 0.108, 0.006, X, Y - 0.002, 0.4535, chrome)); f.screen(0.075, 0.102, X, Y - 0.002, 0.4495, 0);
		// Left: vent, light switch and a knob; which gear the lever is in, on its little plate
		const knob = (x, y, r = 0.0085) => { shiny(round(r * 1.25, 0.004, x, y, on(y) - 0.002, chrome)); shiny(round(r * 0.8, 0.018, x, y, on(y) - 0.01, black)); shiny(round(r * 0.5, 0.004, x, y, on(y) - 0.02, chrome)); };
		const vent = (x) => { round(0.02, 0.004, x, -0.298, on(-0.298) - 0.001, '#0b0a0d'); ring(0.021, 0.0032, x, -0.298, on(-0.298) - 0.003, chrome, 0.12); const m = shiny(flat(0.038, 0.004, x, -0.298, 0.006, chrome)); m.rotation.z = 0.35; };
		vent(0.47); vent(-0.47); knob(0.415, -0.3); knob(0.382, -0.3, 0.006);
		shiny(flat(0.078, 0.02, X + 0.085, -0.292, 0.005, chrome)); T.label('P R N 4 3 2', 0.07, 0.014, X + 0.085, -0.292, '#fff6e0', '#17161b', 0.95).position.z -= 0.0025;

		// The middle: levers of the heating with their red ends, the radio, the square gauge
		const M = -0.045;
		shiny(flat(0.176, 0.03, M, -0.268, 0.005, chrome)); for (const y of [-0.262, -0.275]) flat(0.14, 0.004, M, y, 0.0065, '#0b0a0d');
		for (const [s, y] of [[1, -0.262], [-1, -0.275]]) flat(0.01, 0.007, M + s * 0.08, y, 0.0068, '#ff3024'); bundle([[0.045, -0.262], [-0.03, -0.262], [0.01, -0.275], [-0.055, -0.275]].map(([x, y]) => brick(0.009, 0.011, 0.014, M + x, y, on(y) - 0.01)), black);
		shiny(flat(0.15, 0.044, M, -0.311, 0.004, chrome)); flat(0.143, 0.038, M, -0.311, 0.0055, black); shiny(flat(0.092, 0.036, M, -0.311, 0.0065, chrome));
		flat(0.082, 0.015, M, -0.303, 0.0078, '#f3dfa0', true); bundle(Array.from({ length: 11 }, (_, i) => brick(0.0012, i % 5 ? 0.004 : 0.008, 0.001, M + (i - 5) * 0.007, -0.303, on(-0.303) - 0.0082)), '#5b2a18'); flat(0.0016, 0.014, M + 0.012, -0.303, 0.0094, '#ff3024', true);
		for (let i = 0; i < 5; i++) flat(0.014, 0.0105, M + (2 - i) * 0.017, -0.321, 0.013, white);
		for (const s of [-1, 1]) knob(M + s * 0.059, -0.311, 0.009);
		shiny(flat(0.058, 0.058, -0.175, -0.3, 0.006, chrome)); flat(0.051, 0.051, -0.175, -0.3, 0.0075, d); f.gauge(0.025, -0.175, -0.3, on(-0.3) - 0.0085, 0.12, small('N'), nitro);
		// Glove box: gaps, a lock, and a badge that says what the car runs on
		bundle([-0.215, -0.415].map((x) => brick(0.0025, 0.072, 0.003, x, -0.299, on(-0.299) - 0.0005, 0.12)), '#1d0a06'); shiny(round(0.008, 0.006, -0.315, -0.275, on(-0.275) - 0.003, chrome)); round(0.004, 0.007, -0.315, -0.275, on(-0.275) - 0.0035, black);

		// Below the lower roll the control unit of the phone, and the phone itself on the tunnel, with its curly cord
		k.gloss(box(0.15, 0.05, 0.05, M, -0.424, 0.45, '#2a2528'), '#6a6266', 8); for (let i = 0; i < 6; i++) shiny(round(0.006, 0.012, M + 0.055 - i * 0.015, -0.424, 0.421, chrome)); shiny(round(0.015, 0.01, M - 0.052, -0.424, 0.422, black));
		const phone = group(M - 0.01, -0.44, 0.33); phone.rotation.set(-0.5, 0.35, 0);
		shiny(box(0.05, 0.02, 0.16, 0, -0.02, 0, black, phone)); shiny(add(new THREE.CapsuleGeometry(0.013, 0.12, 3, 8).rotateX(PI / 2), black, 0, 0.018, 0, phone)); for (const s of [-1, 1]) shiny(add(new THREE.CylinderGeometry(0.02, 0.024, 0.026, 10), black, 0, 0.004, s * 0.062, phone));
		bundle(Array.from({ length: 12 }, (_, i) => new THREE.TorusGeometry(0.008, 0.0024, 4, 8).translate(M - 0.03 - i * 0.004, -0.5, 0.27 - i * 0.007)), black);

		// The wheel: large, thin and ivory, one bar across it, the pad with the lollipop, below it the horn ring
		const g = f.wheel(0.162, 0.0082, X, -0.272, 0.345, 0.36, white, white);
		shiny(g.children[0], 70);
		for (const s of [-1, 1]) shiny(bundle(tube(0.0105, [s * 0.04, -0.014, 0.008], [s * 0.1, -0.012, 0.004], [s * 0.16, 0.004, 0]), white, g));
		shiny(add(new THREE.CylinderGeometry(0.05, 0.057, 0.024, 22).rotateX(-PI / 2), white, 0, 0, -0.012, g)); shiny(add(new THREE.TorusGeometry(0.056, 0.0036, 6, 26), chrome, 0, 0, -0.006, g)); leather(round(0.043, 0.004, 0, 0, -0.0245, tan, g)); lolly(k, 0, -0.0275, 0.02, g);
		const horn = shiny(add(new THREE.TorusGeometry(0.104, 0.0036, 6, 30), chrome, 0, -0.012, -0.009, g)); horn.scale.y = 0.93;
		shiny(bundle(tube(0.03, [X, -0.33, 0.46], [X, -0.285, 0.375]), black));
		// The lever on the column: chrome, with a black knob
		T.pipe(0.0042, chrome, [X - 0.02, -0.3, 0.405], [X - 0.15, -0.243, 0.395]); const grip = shiny(add(new THREE.CapsuleGeometry(0.0095, 0.028, 3, 9), black, X - 0.163, -0.237, 0.394)); grip.rotation.z = 1.15;
		T.pipe(0.0035, chrome, [X + 0.03, -0.3, 0.405], [X + 0.15, -0.285, 0.4]); shiny(add(new THREE.SphereGeometry(0.008, 8, 6), black, X + 0.152, -0.285, 0.4));

		// Windscreen in chrome, wooden posts inside, vent windows, no roof: visors of leather, a chrome mirror
		const foot = [0.5, -0.21, 0.6], corner = [0.47, 0.145, 0.33];
		shiny(bundle([...twice(0.0125, foot, corner), ...tube(0.012, corner, [0, 0.155, 0.35], [-corner[0], corner[1], corner[2]]), ...tube(0.008, foot, [0, -0.2, 0.665], [-foot[0], foot[1], foot[2]]), ...twice(0.007, [0.51, -0.215, 0.53], [0.48, 0.12, 0.29]), ...twice(0.009, [0.48, 0.12, 0.29], [0.515, -0.215, 0.27])], chrome));
		polish(bundle([...twice(0.012, [0.485, -0.205, 0.585], [0.455, 0.135, 0.32]), ...tube(0.011, [0.455, 0.137, 0.318], [0, 0.146, 0.338], [-0.455, 0.137, 0.318])], wood));
		for (const x of [X, -0.22]) { const v = group(x, 0.142, 0.29); v.rotation.x = -0.75; leather(box(0.3, 0.046, 0.012, 0, 0, 0, tan, v)); box(0.29, 0.0022, 0.0125, 0, -0.018, 0, seam, v); }
		for (const s of [-1, 1]) {

			leather(box(0.055, 0.03, 0.95, s * 0.53, -0.232, 0.1, tan)); box(0.05, 0.016, 0.95, s * 0.575, -0.238, 0.1, c); leather(box(0.02, 0.4, 0.95, s * 0.535, -0.44, 0.1, tan)); shiny(box(0.008, 0.007, 0.93, s * 0.522, -0.262, 0.1, chrome));
			shiny(box(0.012, 0.012, 0.06, s * 0.52, -0.32, 0.27, chrome)); shiny(add(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12).rotateZ(PI / 2), black, s * 0.52, -0.315, 0.2));

		}
		T.mirror(-0.02, 0.08, 0.33, chrome, 0.13);
		// From it hangs a cone with a scoop of vanilla
		const t = T.hang(-0.02, 0.05, 0.325, 0.05, '#f7f4e8'); add(new THREE.ConeGeometry(0.0125, 0.034, 9).rotateX(PI), '#d99a4e', 0, -0.03, 0, t); add(new THREE.SphereGeometry(0.0145, 9, 7), '#fff0c0', 0, -0.007, 0, t); add(new THREE.SphereGeometry(0.0045, 7, 5), '#e0203c', 0, 0.009, 0, t);
		f.wiper(0.44, -0.2, 0.67, 0.38, 0.72); f.wiper(0.02, -0.2, 0.67, 0.38, 0.72);

	},

	// A horse, as far as a car can be one: saddle leather with stitches, horseshoes round the gauges, a pepper mill for a gear lever, a bucket of sugar, and a carrot on a stick to keep it going
	pfefferpony(k, f) {

		const T = inside(k, f, 'pfefferpony'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, pole, ball } = T, b = '#2b2b30', leather = '#8a4a22', deep = '#5c2e14', thread = '#f0d9a8', w = '#f3efe4', r = '#e0261b', brass = '#e0b040', chrome = '#c9c9d2';
		// Bonnet, splinters, trumpets and turbos as outside, a little lower or one sees nothing else
		shiny(box(1.06, 0.14, 0.94, 0, 0.64, 0.78, b, out)); for (const [x, z, a] of [[-0.4, 0.45, 0.5], [0.4, 1.1, -0.6], [0.42, 0.45, 0.9], [-0.42, 1.05, -0.4]]) box(0.07, 0.012, 0.36, x, 0.712, z, w, out).rotation.y = a;
		shiny(bundle([0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => new THREE.CylinderGeometry(0.055, 0.04, 0.2, 9).translate(s * 0.09, 0.74, 0.46 + i * 0.13))), chrome, out)); bundle([0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => new THREE.CylinderGeometry(0.044, 0.044, 0.004, 9).translate(s * 0.09, 0.84, 0.46 + i * 0.13))), DARK, out);
		for (const s of [-1, 1]) { shiny(add(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12).rotateZ(PI / 2), chrome, s * 0.27, 0.78, 0.94, out)); shiny(add(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 12).rotateX(PI / 2), r, s * 0.27, 0.78, 1.05, out)); }

		T.dash(1.04, leather, { front: 0.48, high: -0.21, lean: 0.08, deep: 0.64 }); T.floor(DARK);
		const stitches = (y) => bundle(Array.from({ length: 50 }, (_, i) => brick(0.012, 0.003, 0.002, 0.49 - i * 0.02, y, on(y) - 0.001, T.lean)), thread);
		flat(1.04, 0.012, 0, -0.247, 0.004, deep); stitches(-0.236); stitches(-0.258); stitches(-0.352);
		// Gauges in horseshoes, open below, with their nails
		const shoe = (size, x, y, scale, of) => {

			clock(size, x, y, scale, of, DARK, 0.001);
			const g = group(x, y, on(y) - 0.006), wide = size + 0.009; g.rotation.x = T.lean;
			shiny(add(new THREE.TorusGeometry(wide, 0.0085, 5, 22, PI * 1.62).rotateZ(-PI * 0.31), chrome, 0, 0, 0, g), 40);
			for (const s of [-1, 1]) shiny(box(0.017, 0.012, 0.014, s * wide * Math.cos(PI * 0.31), -wide * Math.sin(PI * 0.31), 0, chrome, g));
			bundle(Array.from({ length: 7 }, (_, i) => { const a = PI * (-0.2 + i * 1.4 / 6); return brick(0.005, 0.005, 0.003, Math.cos(a) * wide, Math.sin(a) * wide, -0.0085, 0, 0, a); }), DARK, g);

		};
		shoe(0.042, X + 0.056, -0.298, { most: 240, step: 20, named: 3, red: 999, unit: 'km/h', plain: true }, kmh); shoe(0.042, X - 0.056, -0.298, { most: 7, step: 0.5, named: 2, red: 5.5, unit: 'HOOVES', plain: true }, revs);
		clock(0.024, X + 0.143, -0.296, small('N'), nitro, brass); clock(0.024, X - 0.143, -0.296, small('H', 0.9), heat, brass);
		T.map(0.118, 0.084, -0.075, -0.3, brass, 0.008); for (const x of [-1, 1]) for (const y of [-1, 1]) ball(0.004, -0.075 + x * 0.062, -0.3 + y * 0.045, on(-0.3 + y * 0.045) - 0.015, brass);
		// The lid of the passenger is a saddlebag with a buckle
		flat(0.26, 0.09, -0.3, -0.31, 0.02, deep); flat(0.27, 0.045, -0.3, -0.284, 0.03, '#a45a2a'); flat(0.022, 0.07, -0.3, -0.3, 0.034, deep); shiny(flat(0.034, 0.022, -0.3, -0.312, 0.04, brass)); flat(0.02, 0.01, -0.3, -0.312, 0.042, deep);

		// The wheel: leather with a seam, a horseshoe in the middle and in it a peppercorn
		const g = f.wheel(0.14, 0.0095, X, -0.275, 0.345, 0.32, deep, thread);
		bundle(spokes(36).map((a) => brick(0.004, 0.009, 0.004, Math.cos(a) * 0.131, Math.sin(a) * 0.131, -0.004, 0, 0, a)), thread, g);
		for (const a of [0, PI, -PI / 2]) { const arm = group(0, 0, 0, g); arm.rotation.z = a; shiny(box(0.105, 0.022, 0.006, 0.082, 0, 0.004, chrome, arm)); for (const x of [0.065, 0.088, 0.111]) round(0.0055, 0.008, x, 0, 0.003, DARK, arm); }
		round(0.04, 0.014, 0, 0, 0.002, leather, g); shiny(add(new THREE.TorusGeometry(0.026, 0.0065, 5, 18, PI * 1.5).rotateZ(-PI / 4), brass, 0, 0.002, -0.009, g)); const corn = add(new THREE.DodecahedronGeometry(0.012), '#17151a', 0, 0.002, -0.01, g); shiny(corn, 20);
		// The gear lever: a pepper mill, turned from cherry wood
		const mill = group(0.025, -0.385, 0.41), wood = '#a8431f'; box(0.12, 0.06, 0.3, 0, -0.05, -0.02, DARK, mill);
		for (const [bottom, top, h, y, c] of [[0.021, 0.016, 0.04, 0, wood], [0.016, 0.013, 0.024, 0.032, wood], [0.018, 0.018, 0.006, 0.047, brass], [0.013, 0.02, 0.026, 0.063, wood], [0.02, 0.012, 0.016, 0.084, wood]]) shiny(pole(bottom, h, 0, y, 0, c, mill, top), 30);
		ball(0.009, 0, 0.098, 0, brass, mill); shiny(box(0.044, 0.004, 0.008, 0.018, 0.108, 0, brass, mill)); pole(0.0055, 0.018, 0.037, 0.119, 0, wood, mill);
		// On top: a bucket of sugar cubes, a shaker that has seen better roads
		const pail = group(-0.17, -0.172, 0.56); shiny(pole(0.034, 0.066, 0, 0, 0, '#9fb0bf', pail, 0.045)); pole(0.041, 0.004, 0, 0.032, 0, '#5d6a78', pail); bundle([[0, 0.04, 0, 0.3], [0.02, 0.038, 0.012, 0.9], [-0.02, 0.038, 0.008, 0.1], [0.006, 0.038, -0.022, 0.6], [-0.004, 0.055, 0.004, 1.1]].map(([x, y, z, a]) => brick(0.019, 0.019, 0.019, x, y, z, 0.2, a, 0.1)), '#ffffff', pail);
		T.words(['HORSES', 'ONLY'], 0.08, 0.042, -0.17, -0.174, 0.514, -0.16, '#5c2e14', '#ffe9b0', 0.86);
		const pot = group(-0.285, -0.185, 0.57); pot.rotation.z = 0.12; pole(0.017, 0.045, 0, 0, 0, '#e8edf4', pot, 0.014); bundle([0, 1, 2].map((i) => brick(0.0145 + i * 0.001, 0.012, 0.002, 0, -0.012 + i * 0.001, -0.0165)), DARK, pot); ball(0.0145, 0, 0.024, 0, chrome, pot); bundle(Array.from({ length: 16 }, (_, i) => brick(0.004, 0.003, 0.004, Math.sin(i * 2.4) * 0.05 - 0.005, -0.021, Math.cos(i * 1.7) * 0.03 - 0.02)), DARK, pot);

		T.cage({ half: 0.5, low: -0.21, high: 0.165, z0: 0.62, z1: 0.26, color: b, lining: '#a98a62', door: leather });
		// The visor says what every rider knows
		const lid = box(0.31, 0.056, 0.01, X, 0.125, 0.3, leather); lid.rotation.x = 0.3; T.words('HOLD YOUR HORSES', 0.29, 0.036, X, 0.1235, 0.2935, 0.3, thread, null, 0.86);
		T.mirror(-0.06, 0.095, 0.33);
		// First prize, at a show nobody else came to
		const rose = group(0.004, 0.07, 0.314); for (const s of [-1, 1]) box(0.013, 0.05, 0.002, s * 0.009, -0.03, 0.003, r, rose).rotation.z = s * 0.22; bundle(spokes(12).map((a) => brick(0.014, 0.011, 0.004, Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0, 0, 0, a)), r, rose); round(0.0145, 0.006, 0, 0, -0.001, w, rose); box(0.0035, 0.014, 0.002, 0, 0, -0.0045, r, rose);
		// The carrot, out of reach for good
		T.pipe(0.007, '#c99a5a', [-0.16, 0.19, 0.36], [-0.07, 0.165, 0.7], [0.0, 0.12, 1.02]); const c = T.hang(0, 0.12, 1.02, 0.07); shiny(add(new THREE.CylinderGeometry(0.03, 0.004, 0.15, 9), '#ff7a1c', 0, -0.085, 0, c), 15); bundle([0, 1, 2].map((i) => new THREE.CylinderGeometry(0.031 - i * 0.007, 0.03 - i * 0.007, 0.003, 9).translate(0, -0.03 - i * 0.04, 0)), '#c9540c', c); bundle([-0.5, -0.15, 0.2, 0.55].map((a) => brick(0.009, 0.06, 0.009, a * -0.045, 0.012, 0, a * 0.4, 0, a)), '#4fb03a', c);
		f.wiper(0.44, -0.2, 0.64, 0.4, 0.75); f.wiper(0.02, -0.2, 0.64, 0.4, 0.75);

	},

	// A sensible hatchback, grey and tartan, into which somebody has riveted what was left of an airliner. The display flies: horizon, speed, thrust, fuel. Popping candy hops with the turbine, the levers go with the throttle
	duese(k, f) {

		const T = inside(k, f, 'duese'), { box, add, bundle, out, X, shiny, round, flat, clock, on, group, ball } = T, c = '#2476e8', grey = '#474b57', soft = '#33363f', steel = '#aab2bf', r = '#ff2f3e', y0 = '#ffd23a', w = '#f4f6fb';
		shiny(box(1.06, 0.12, 0.7, 0, 0.72, 0.72, c, out)).rotation.x = 0.08; box(0.02, 0.012, 0.66, 0, 0.785, 0.72, '#1a5bbd', out).rotation.x = 0.08;
		shiny(bundle(tube(0.009, [-0.3, 0.76, 0.92], [-0.3, 0.84, 0.92], [-0.3, 0.84, 1.1]), r, out));   // what every aircraft has on its nose

		T.dash(1.06, grey, { front: 0.48, high: -0.205, lean: 0.08, deep: 0.64 }); T.floor(soft);
		f.sticker(1.04, 0.024, 0, -0.227, on(-0.227) - 0.002, T.lean, (p, W, H) => {   // tartan

			p.fillStyle = '#23252e'; p.fillRect(0, 0, W, H);
			for (let x = 0; x < W; x += 24) { p.fillStyle = '#8d93a3'; p.fillRect(x, 0, 6, H); p.fillStyle = r; p.fillRect(x + 14, 0, 2, H); }
			p.globalAlpha = 0.6; p.fillStyle = '#8d93a3'; p.fillRect(0, 4, W, 5); p.fillStyle = r; p.fillRect(0, 13, W, 2);

		});
		// The panel, riveted on
		shiny(flat(0.35, 0.114, X, -0.299, 0.008, steel), 30); bundle([-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => { const y = -0.299 + s * 0.052; return brick(0.006, 0.006, 0.003, X - 0.168 + i * 0.042, y, on(y) - 0.0095, T.lean); })), '#6c7482');
		T.front -= 0.005; clock(0.034, X + 0.125, -0.297, { most: 100, step: 10, named: 5, red: 90, unit: 'THRUST', plain: true }, (o) => (o.spool || 0) * 100, DARK, 0.003); clock(0.034, X - 0.125, -0.297, small('H', 0.9), heat, DARK, 0.003); T.front += 0.005;
		flat(0.162, 0.1, X, -0.293, 0.012, DARK);

		// Levers of the throttle, and the candy: both are moved along with the display
		const levers = group(0.012, -0.44, 0.42), bits = [], pop = ['#ff5fb0', y0, '#6ff0ff', '#8fe36a', '#ff5fb0', '#b46bff', y0, '#6ff0ff'];
		box(0.075, 0.1, 0.12, 0.012, -0.43, 0.42, soft); for (const [i, col] of [w, r].entries()) { const x = (i - 0.5) * -0.03; shiny(box(0.007, 0.13, 0.012, x, 0.065, 0, CHROME, levers)); shiny(box(0.024, 0.02, 0.022, x, 0.138, 0, col, levers)); }
		for (const [i, col] of pop.entries()) bits.push(add(new THREE.DodecahedronGeometry(0.0075 + i % 3 * 0.0015), col, -0.105 - i * 0.017, -0.2, 0.545 + (i * 5 % 4) * 0.014, undefined, true));

		f.live(0.15, 0.09, X, -0.293, on(-0.293) - 0.014, T.lean, (p, W, H, o) => {

			levers.rotation.x = -0.35 + 0.6 * Math.max(0, o.gas); const lively = 0.012 + 0.05 * (o.spool || 0) + (o.boost ? 0.03 : 0);
			bits.forEach((m, i) => { const u = (o.time * (1.3 + i % 3 * 0.35) + i * 0.37) % 1; m.position.y = -0.198 + 4 * u * (1 - u) * lively * (0.6 + i * 5 % 4 * 0.2); m.rotation.set(o.time * 5 + i, i, 0); });
			const font = (h) => { p.font = `700 ${h}px ${ FONT }`; }, mid = W * 0.5;
			// A horizon of strawberry sky and chocolate
			p.save(); p.beginPath(); p.rect(0, 0, W, H); p.clip(); p.translate(mid, H / 2); p.rotate(-(o.roll || 0)); const dy = (o.pitch || 0) * H * 1.3;
			p.fillStyle = '#ff8cc8'; p.fillRect(-W, -H * 2 + dy, W * 2, H * 2); p.fillStyle = '#6b3a1e'; p.fillRect(-W, dy, W * 2, H * 2); p.fillStyle = '#ffffff'; p.fillRect(-W, dy - 1, W * 2, 2);
			for (const i of [-2, -1, 1, 2]) p.fillRect(-9 - 3 * Math.abs(i), dy + i * H * 0.17, 18 + 6 * Math.abs(i), 1.5); p.restore();
			p.fillStyle = y0; p.fillRect(mid - 26, H / 2 - 1, 15, 3); p.fillRect(mid + 11, H / 2 - 1, 15, 3); p.fillRect(mid - 2, H / 2 - 1, 4, 3);
			// Speed on the left, fuel on the right
			p.fillStyle = 'rgba(8,10,20,.86)'; p.fillRect(0, 0, W * 0.32, H); p.fillRect(W * 0.8, 0, W * 0.2, H);
			p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#ffffff'; font(24); p.fillText(Math.round(o.kmh), W * 0.16, H * 0.46); font(11); p.fillStyle = '#9fe8ff'; p.fillText('km/h', W * 0.16, H * 0.72);
			const n = 9; for (let i = 0; i < n; i ++) { p.fillStyle = (i + 0.3) / n < o.nitro ? o.boost ? '#ff3fd0' : i < 2 ? r : '#7dffb0' : '#2a3040'; p.fillRect(W * 0.84, H - 17 - i * 7, W * 0.12, 5); } font(10); p.fillStyle = '#ffffff'; p.fillText('FUEL', W * 0.9, H - 6);
			if (o.boost || o.pitch > 0.3) { p.fillStyle = r; p.fillRect(W * 0.34, 3, W * 0.44, 14); p.fillStyle = '#ffffff'; font(12); p.fillText(o.boost ? 'WHEEE' : 'TOO HIGH', W * 0.56, 11); }

		}, 900);

		T.map(0.104, 0.078, -0.078, -0.3, steel, 0.008); T.keys([y0, '#8fe36a', r], -0.159, -0.262, 0.024);
		// For the passenger: a handle in yellow and black, and a paper bag
		T.words(['EJECT', 'PASSENGER'], 0.078, 0.036, -0.183, -0.294, on(-0.294) - 0.003, T.lean, w, r, 0.86);
		const pull = group(-0.183, -0.332, on(-0.332) - 0.012); for (const [i, a] of spokes(16).entries()) shiny(add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.011, 7).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)).translate(Math.cos(a) * 0.024, Math.sin(a) * 0.016, 0), i % 2 ? DARK : y0, 0, 0, 0, pull), 20);
		flat(0.06, 0.11, -0.256, -0.29, 0.016, '#efe3c8'); flat(0.056, 0.012, -0.256, -0.241, 0.022, '#d8c8a2'); T.words(['JUST', 'IN', 'CASE'], 0.054, 0.064, -0.256, -0.288, on(-0.288) - 0.0175, T.lean, '#8a5a34', null, 0.86);

		// The horns, with a checklist clipped on
		const g = f.yoke(X, -0.283, 0.35, 0.2, 0.75); shiny(bundle(twice(0.0115, [0.02, 0, 0], [0.098, 0.002, 0], [0.128, 0.024, 0], [0.132, 0.088, 0]), soft, g), 30); for (const s of [-1, 1]) { ball(0.0125, s * 0.132, 0.09, 0, soft, g); round(0.006, 0.01, s * 0.131, 0.076, -0.012, s > 0 ? r : y0, g); }
		shiny(box(0.1, 0.044, 0.02, 0, 0.008, 0.002, soft, g)); g.add(T.words('1 POP  2 ROCK', 0.094, 0.021, 0, 0.018, -0.0095, 0, '#1c2f73', w, 0.86)); T.pipe(0.016, soft, [X, -0.31, 0.36], [X, -0.4, 0.5]);

		// On top: the bag the candy comes from, a paper aeroplane
		const bag = group(-0.285, -0.16, 0.585); bag.rotation.set(0.15, 0, 0.1); shiny(box(0.09, 0.09, 0.016, 0, 0, 0, '#7a3bd6', bag), 30); box(0.09, 0.008, 0.018, 0, 0.042, 0, y0, bag); bag.add(T.words(['POP', 'POP!'], 0.08, 0.062, 0, -0.003, -0.0095, 0, y0, null, 0.95));
		const dart = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.06, 0.035, 0.012, -0.045, 0.006, 0.008, -0.045, 0, 0, 0.06, -0.006, 0.008, -0.045, -0.035, 0.012, -0.045, 0, 0, 0.06, 0.006, 0.008, -0.045, 0, -0.014, -0.045, 0, 0, 0.06, 0, -0.014, -0.045, -0.006, 0.008, -0.045], 3)); dart.computeVertexNormals();
		const fly = add(dart, w, 0.385, -0.178, 0.555); fly.material.side = THREE.DoubleSide; fly.rotation.set(-0.35, -0.7, 0.1);

		T.cage({ half: 0.5, low: -0.205, high: 0.17, z0: 0.6, z1: 0.27, color: c, lining: '#c9ced8', door: grey });
		// Over the windscreen: switches nobody has explained, and the two signs
		const roof = group(-0.02, 0.128, 0.3); roof.rotation.x = -0.35; shiny(box(0.62, 0.052, 0.014, 0.02, 0, 0, soft, roof), 20);
		bundle(Array.from({ length: 12 }, (_, i) => brick(0.005, 0.016, 0.006, 0.055 - i % 6 * 0.019, 0.012 - Math.floor(i / 6) * 0.024, -0.011, i * 5 % 3 ? 0.5 : -0.5)), CHROME, roof); for (const [i, col] of ['#8fe36a', y0, '#8fe36a', r].entries()) box(0.009, 0.009, 0.004, -0.065, 0.018 - i * 0.012, -0.008, col, roof, true);
		roof.add(T.words(['FASTEN', 'SEAT BELTS'], 0.112, 0.044, 0.26, 0, -0.0085, 0, '#ffb52e', '#15110a', 0.86)); roof.add(T.words(['NO SENSIBLE', 'DRIVING'], 0.118, 0.044, 0.136, 0, -0.0085, 0, '#ff5a4a', '#1a0a0a', 0.86));
		T.mirror(-0.09, 0.075, 0.34, DARK, 0.14);
		const tag = T.hang(-0.09, 0.054, 0.335, 0.025); box(0.074, 0.056, 0.003, 0, -0.028, 0.002, r, tag); tag.add(T.words(['REMOVE', 'BEFORE', 'FLIGHT'], 0.07, 0.054, 0, -0.028, -0.001, 0, w, null, 0.92));
		f.wiper(0.42, -0.195, 0.62, 0.38, 0.72); f.wiper(0.02, -0.195, 0.62, 0.38, 0.72);

	},
};
