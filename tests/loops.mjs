// The loops (js/loops.js): who gets through, who falls off, and that the way through the air fits together
import { TRACKS, buildTrack } from '../js/track.js';
import { VEHICLES } from '../js/cars.js';
import { Car, STEP } from '../js/car.js';
import { setupValues } from '../js/setup.js';
import { REAL } from '../js/specs.js';
import { COIL, LOOP, placed } from '../js/loops.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Drives a lap as fast as the bends allow, nitro only before and in the loops
export function lap(track, vid, { real, nitro, pace = Infinity }) {

	const car = new Car(track, setupValues(VEHICLES[vid].set, 'original'), VEHICLES[vid].hull), falls = [], seen = [], speeds = [], N = track.length;
	if (real) car.mount(REAL[vid]);
	let was = null, jump = 0;
	for (let t = 0; t < 60; t += STEP) {

		const { s, side } = car.where, near = track.loops.map((L) => ((L.s - s + 30) % N + N) % N), d = Math.min(...near) - 30;
		const look = 7 + car.speed * 0.35, lane = d < 55 ? -LOOP.lane : 0, there = track.at(s + look);
		const want = car.loop ? wrap(car.loop.p.yaw + Math.atan2(side, 12) - car.yaw) : wrap(Math.atan2(there.x - Math.cos(there.yaw) * lane - car.x, there.z + Math.sin(there.yaw) * lane - car.z) - car.yaw);
		const turn = Math.max(...[0, 0.3, 0.6].map((k) => Math.abs(track.turnAt(s + car.speed * k)))), most = turn ? Math.sqrt((real ? REAL[vid].grip * 12 : 15) / turn) : 99;
		const before = car.loop;
		car.step({ x: Math.max(-1, Math.min(1, -want * 2.5)), z: car.speed > Math.min(pace, car.loop ? 99 : most) ? -0.4 : 1, nitro: nitro && (!!car.loop || d < 25) });
		const at = placed(car, 0.5, 0) || { x: car.prev.x, y: car.prev.y - 0.5, z: car.prev.z };
		if (was && car.event !== 'respawn') jump = Math.max(jump, Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) - Math.hypot(car.speed, car.vy) * STEP);
		was = car.event === 'respawn' ? null : at;
		if (car.event === 'fall') falls.push(before);
		if (car.loop && !before) { seen.push(car.loop); speeds.push(Math.round(car.speed * 9)); }
		if (falls.length && car.event === 'respawn' && before !== track.loops[0] && falls.at(-1) === track.loops[1]) return { falls, seen, speeds, t, jump };
		if (falls.length > 1) return { falls, seen, speeds, t, jump };
		if (seen.includes(track.loops[1]) && !car.loop && !car.falling && s > track.startS - 20 && s < track.startS) return { falls, seen, speeds, t, jump };

	}
	return { falls, seen, speeds, t: 99, jump, lost: [car.where.s | 0, car.speed | 0] };

}

// Where the way to a turn-off leads (js/loops.js, Coil), d m ahead: over to its beginning, onto it, and back to the course
function turnOff(track, s, d) {

	const N = track.length, after = (from) => ((s + d - from) % N + N) % N;
	for (const L of track.loops) {

		const long = COIL.turn * L.sb, [there, back] = L.ways;
		for (const [w, from] of [[there, L.s - long], [back, L.s + L.gain]]) { const q = after(from) / long * (w.length - 1); if (q < w.length - 1) { const a = w[q | 0], b = w[(q | 0) + 1], f = q % 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } }
		const e = after(L.s - long) - N;
		if (e > -110) { const p = track.at(s + d), o = track.at(L.s - long), k = 1 + e / 110, m = k * k * (3 - 2 * k); return [p.x + (there[0][0] - o.x) * m, p.z + (there[0][1] - o.z) * m]; }
		const u = after(L.s);
		if (u < L.gain * 0.3) return [L.p.x + L.sin * (u + 5), L.p.z + L.cos * (u + 5)];

	}

}

// Drives the track with the corkscrew and the ceiling until both are behind it. For each: 'ok', where it fell as share of the way, or nothing.
// straight: stays on the course
export function coils(track, vid, { real, nitro, straight }) {

	const car = new Car(track, setupValues(VEHICLES[vid].set, 'original'), VEHICLES[vid].hull), got = [], N = track.length;
	if (real) car.mount(REAL[vid]);
	for (let t = 0; t < 60 && !(got[0] && got[1]); t += STEP) {

		const { s, side } = car.where, L = car.loop, d = Math.min(...track.loops.map((o) => ((o.s - s + 60) % N + N) % N)) - 60, look = 7 + car.speed * 0.35, mid = track.at(s + look), there = !straight && turnOff(track, s, look) || [mid.x, mid.z];
		const want = L ? wrap(L.p.yaw + Math.atan2(side, 12) - car.yaw) : wrap(Math.atan2(there[0] - car.x, there[1] - car.z) - car.yaw), turn = Math.max(...[0, 0.3, 0.6].map((k) => Math.abs(track.turnAt(s + car.speed * k))));
		const most = turn ? Math.sqrt((real ? REAL[vid].grip * 12 : 15) / turn) : 99;
		car.step({ x: Math.max(-1, Math.min(1, -want * 2.5)), z: !L && car.speed > most ? -0.4 : 1, nitro: nitro && (!!L || d < 10) });
		if (straight && car.loop) return ['on it'];
		if (!L || car.loop) continue;
		const i = track.loops.indexOf(L);
		if (car.event === 'fall') { got[i] ||= L.unroll(car.x, car.z)[0] / L.len; car.placeAt(L.s + L.gain + 60); } else if (car.where.s > L.s + 9) got[i] ||= 'ok';

	}
	return got;

}

export function coilTest(id, check) {

	const track = buildTrack(TRACKS[id]), [screw, roof] = track.loops, name = `${TRACKS[id].name}: `, dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
	for (const L of track.loops) {

		const a = L.frame(0), b = L.frame(L.len), top = L.frame(L.len / 2), [u, side] = L.unroll(b.x, b.z);
		check(Math.abs(a.y) + Math.abs(b.y) < 0.02 && Math.hypot(...L.unroll(a.x, a.z)) < 0.01 && Math.hypot(u - L.out, side - L.over) < 0.01 && top.up[1] < -0.99, name + 'a coil does not begin and end on the ground, or is not upside down in the middle');
		// Straight on is straight on: nothing stretches, nowhere does the road bend to the side
		for (const v of [-L.half, 0, L.half]) for (let u = 0.1; u < L.len; u += 0.1) {

			const p = L.frame(u - 0.1, v), q = L.frame(u, v), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), bend = dot(q.ahead.map((k, i) => k - p.ahead[i]), q.right) / 0.1;
			if (Math.abs(d - 0.1) > 0.001 || Math.abs(bend) > 0.002) { check(false, `${name}the road stretches or bends to the side at ${u.toFixed(1)} m`); break; }

		}

	}
	// The corkscrew needs speed only, the ceiling wings: with the realistic physics those of the racing cars, some of them only on nitro
	for (const [vid, real, nitro, first, second] of [['grandprix', true, false, true, true], ['nachtschicht', true, false, true, false], ['nachtschicht', true, true, true, true], ['elfer', true, true, true, true], ['kobra', true, false, false, false], ['kobra', true, true, true, false], ['stromer', true, true, true, false], ['nachtschicht', false, false, true, true], ['buggy', false, true, true, false]]) {

		const got = coils(track, vid, { real, nitro }), as = `${vid}, ${real ? 'realistic' : 'simple'} physics${nitro ? ' on nitro' : ''}`;
		check((got[0] === 'ok') === first && (got[1] === 'ok') === second, `${name}${as}: ${got}`);
		if (!second) check(got[1] > 0.15 && got[1] < 0.75, `${name}${as}: should fall off the ceiling, not ${got[1]}`);

	}
	// Nobody gets on by just staying on the course
	for (const real of [true, false]) for (const vid of ['nachtschicht', 'ape', 'gliederzug']) check(!coils(track, vid, { real, nitro: true, straight: true }).length, `${name}${vid} gets on the turn-off driving straight on`);
	console.log(`\n${TRACKS[id].name}: corkscrew ${screw.high.toFixed(0)} m high, ceiling of ${(roof.len - (roof.wide - 22) / roof.sb - roof.lap * 2).toFixed(0)} m, ${roof.high.toFixed(0)} m high`);

}

// Alone it prints the whole table: node tests/loops.mjs
export function loopTest(id, check) {

	const track = buildTrack(TRACKS[id]), [small, huge] = track.loops, name = `${TRACKS[id].name}: `, through = (r) => !r.falls.length && !r.lost && r.seen.length === 2;
	// The road of a loop begins and ends on the course, beside itself, and never tears
	for (const L of track.loops) {

		const a = L.frame(0), b = L.frame(L.len), top = L.frame(L.len / 2);
		check(Math.abs(a.y) + Math.abs(b.y) < 0.01 && Math.abs(top.y - L.high) < 0.05 && top.up[1] < -0.99 && Math.abs(L.unroll(b.x, b.z)[1] - LOOP.lane * 2) < 0.01, name + 'a loop is out of shape');
		for (let u = 0.1; u < L.len; u += 0.1) { const p = L.frame(u - 0.1), q = L.frame(u), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (d < 0.095 || d > 0.107) { check(false, `${name}the road stretches at ${u.toFixed(1)} m`); break; } }

	}
	// Everybody gets round with the simple physics on nitro, with the realistic one only who is fast. Without a jump in the picture
	for (const [vid, real, nitro, ok] of [['ape', false, true, true], ['pappe', false, true, true], ['gliederzug', false, true, true], ['buggy', false, false, true], ['nachtschicht', true, false, true], ['traube', true, true, true], ['grandprix', true, false, true], ['kobra', true, true, true], ['kobra', true, false, false], ['buggy', true, true, false], ['ape', true, true, false]]) {

		const r = lap(track, vid, { real, nitro });
		check(through(r) === ok, `${name}${vid} ${ok ? 'does not get through' : 'gets through'}, ${real ? 'realistic' : 'simple'} physics${nitro ? ' on nitro' : ''}: ${r.speeds} km/h`);
		if (ok) check(r.jump < 0.06, `${name}${vid} jumps ${r.jump.toFixed(2)} m`);

	}
	// Whoever comes off lies on the ground first and starts again with a run-up, not behind the loop
	const car = new Car(track, setupValues(VEHICLES.buggy.set, 'original'), VEHICLES.buggy.hull);
	car.mount(REAL.buggy);
	const go = (v) => { car.loop = null; car.placeAt(huge.s - 9, -LOOP.lane); car.shift(0, 0, huge.sin * v, huge.cos * v); };
	go(32);
	let fell = 0, back = 0, flat = false;
	for (let t = 0; t < 12 && !back; t += STEP) { car.step({ x: 0, z: car.falling ? 0 : 1 }); if (car.event === 'fall') fell = car.y; if (car.tumble && car.grounded) flat = true; if (car.event === 'respawn') back = car.where.s; }
	check(fell > 5 && flat && Math.abs(back - (huge.s - LOOP.back)) < 2, `${name}fell from ${fell.toFixed(1)} m, lay on the ground: ${flat}, starts again at ${back.toFixed(0)} m`);
	// Too slow even for the wall: rolls back down
	go(18);
	let high = 0, out = false;
	for (let t = 0; t < 12 && !out; t += STEP) { car.step({ x: 0, z: 0 }); if (car.loop) high = Math.max(high, placed(car, 0.5).y); else if (high) out = !car.falling && car.where.s < huge.s; }
	check(high > 1 && out, `${name}does not roll back, ${high.toFixed(1)} m high`);
	console.log(`\n${TRACKS[id].name}: loops of ${small.high} and ${huge.high} m, fell from ${fell.toFixed(1)} m, rolled back from ${high.toFixed(1)} m`);

}

if (process.argv[1].endsWith('loops.mjs')) {

	const track = buildTrack(TRACKS.salto);
	console.log(track.length, track.startS, track.loops.map((L) => [L.s, L.len, L.out, 1 / L.tight(0), 1 / L.tight(L.len / 2)].map((v) => v.toFixed(1)).join(' ')), track.blocks.map((b) => [b.s, b.w, b.pass].map((v) => v.toFixed(1)).join(' ')));
	for (const vid of Object.keys(VEHICLES)) console.log(vid.padEnd(12), [true, false].flatMap((real) => [false, true].map((nitro) => { const r = lap(track, vid, { real, nitro }); return `${real ? 'real' : 'ball'}${nitro ? '+N' : '  '} ${r.t.toFixed(1)} ${track.loops.map((L) => !r.seen.includes(L) ? '-' : r.falls.includes(L) ? 'X' : 'o').join('')} ${r.speeds} j${r.jump.toFixed(2)} ${r.lost || ''}`.padEnd(30); })).join('|'));

}
