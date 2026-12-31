// Races over the net (js/net.js) without a net: two races, each with one driver of its own and the other one's car,
// joined by a line with lag, jitter and gaps. Do both see the same race?
import { STEP } from '../js/car.js';
import { drive } from '../js/driver.js';
import { NET, codeIn, pack, serverFor, unpack } from '../js/net.js';
import { Race } from '../js/race.js';
import { TRACKS, buildTrack } from '../js/track.js';
import { VEHICLES } from '../js/cars.js';
import { LOOT, usePower } from '../js/loot.js';
import { craves } from '../js/driver.js';

const CARS = ['buggy', 'gruppeb'];

// The first one just drives, the second one catches up or waits, and then swerves into it again and again
export function chase(r, other, rams) {

	if (!rams) return drive(r.car, { courage: 12, line: 0, nitro: false });
	const gap = other.progress - r.progress, near = Math.abs(gap) < 5, wave = Math.floor(r.progress / 60) % 2;
	return drive(r.car, { courage: Math.max(6, Math.min(30, 12 + gap * 1.5)), line: 0, nitro: false, own: near && wave ? other.car.where.side : other.car.where.side > 0 ? -2.5 : 2.5 });

}

// lag, jitter: ms one way. ram: the second driver goes for the first one, wherever it sees it.
// Returns how far the other car was from where it really was, at the same time
export function overTheNet(id, { lag = 60, jitter = 40, most = 400, ram = false, cars = CARS } = {}) {

	const track = buildTrack(TRACKS[id]), races = cars.map((_, me) => new Race(track, cars.map((vehicle, i) => ({ vehicle, human: i === me, far: i !== me })), () => {}, 1, false));
	const post = [[], []], was = [new Map(), new Map()], off = [], leaps = [], pushed = [0, 0];
	let seed = 7, k = 0;
	const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
	for (const race of races) { race.loot.items = []; for (const r of race.racers) r.jumps = r.hard = r.wet = 0; }
	// How hard each car is pushed at its own computer, all shoves together
	races.forEach((race, me) => {

		const { car, vehicle } = race.racers[me], { nudge } = car;
		car.nudge = (dx, dz, x, z) => { pushed[me] += Math.hypot(x, z) * VEHICLES[vehicle].hull.mass; nudge.call(car, dx, dz, x, z); };

	});
	for (; k * STEP < most && races.some((race) => race.finished < 2); k ++) {

		const now = k * STEP;
		races.forEach((race, me) => {

			const r = race.racers[me], other = race.racers[1 - me], late = post[me];
			while (late.length && late[0].due <= now) { const { data, done } = late.shift(); if (data) { const s = unpack(data); if (s) other.net.hear(s); } else race.arrived(other, done); }
			r.input = ram ? chase(r, other, me) : drive(r.car, { courage: 15 + me * 12, line: 1 });
			const before = [other.car.x, other.car.z], { done } = r;
			race.step();
			if (race.wait) return;
			r.hard = Math.max(r.hard, r.car.landed); r.wet = Math.max(r.wet, r.car.splash);
			if (r.car.event === 'respawn') r.jumps ++;
			was[me].set(Math.round(race.time / STEP), [r.car.x, r.car.y, r.car.z, r.jumps]);
			// Words and state share the line, nothing overtakes
			const send = (what) => { const to = post[1 - me]; to.push({ ...what, due: Math.max(to.at(-1)?.due || 0, now + (lag + jitter * chance()) / 1000) }); };
			if (k % NET.every === 0) send({ data: pack(r, 1, race.time, race.racers) });
			if (r.done && !done) send({ done: r.time });
			if (race.time < 1 || other.done) return;
			const [x, y, z, jumps] = was[1 - me].get(Math.round(race.time / STEP)) || [];
			if (x !== undefined && jumps === other.net.last.jumps) off.push(Math.hypot(other.car.x - x, other.car.z - z) + Math.max(0, Math.abs(other.car.y - y) - 0.5));
			if (other.car.event !== 'respawn') leaps.push(Math.hypot(other.car.x - before[0], other.car.z - before[1]) - other.car.speed * STEP);

		});

	}

	off.sort((a, b) => a - b); leaps.sort((a, b) => a - b);
	const at = (list, q) => list[Math.floor((list.length - 1) * q)];
	return { races, seconds: k * STEP, half: at(off, 0.5), most: at(off, 0.99), leap: at(leaps, 0.999), pushed, n: off.length };

}

// Three computers, everybody picks up what lies there and uses it. Returns the races and what happened on each of them:
// taken [ item, by, time ], and per kind of news from the weapons and the fight mode how often
export function lootOverTheNet(id, { lag = 60, jitter = 40, most = 90, fight = true, cars = ['buggy', 'gruppeb', 'ape'], courage = [15, 15, 15] } = {}) {

	const track = buildTrack(TRACKS[id]), taken = [], seen = cars.map(() => ({})), paid = cars.map(() => 0), post = cars.map(() => []), last = cars.map(() => cars.map(() => 0));
	const races = cars.map((_, me) => new Race(track, cars.map((vehicle, i) => ({ vehicle, human: i === me, far: i !== me })), (kind, r, d) => {

		const n = kind === 'arms' || kind === 'fight' ? `${kind} ${d.kind} ${r.i}` : '';
		if (n) seen[me][n] = (seen[me][n] || 0) + 1;
		if (kind === 'fight' && r.i === me) paid[me] += d.gain;

	}, 1, fight));
	let seed = 11, k = 0, hidden = 0;
	const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
	const send = (me, what) => cars.forEach((_, i) => { if (i !== me) { last[me][i] = Math.max(last[me][i], k * STEP + (lag + jitter * chance()) / 1000); post[i].push({ ...what, me, due: last[me][i] }); } });
	races.forEach((race, me) => {

		for (const r of race.racers) r.jumps = r.hard = r.wet = 0;
		race.tell = (d) => { if (d.k === 'took') for (const i of d.items) taken.push([i, me, d.t]); send(me, { d: JSON.stringify(d) }); };

	});
	for (; k * STEP < most; k ++) races.forEach((race, me) => {

		const r = race.racers[me], now = k * STEP, there = post[me].filter((q) => q.due <= now);
		post[me] = post[me].filter((q) => q.due > now);
		for (const q of there) if (q.d) race.hear(race.racers[q.me], JSON.parse(q.d)); else race.racers[q.me].net.hear(unpack(q.data));
		r.input = drive(r.car, { courage: courage[me], line: 0, own: (me - 1) * 1.2 });
		if (!race.wait && !r.done && (['oil', 'iskandy'].includes(r.car.stack.at(-1)) ? race.shoots(r) : craves(r.car))) usePower(r.car, r.style);
		const was = race.loot.items.map((q) => q.hint > 0);
		race.step();
		race.loot.items.forEach((q, i) => { if (was[i] && !(q.hint > 0) && !(q.gone > 0)) hidden ++; });
		if (race.wait) return;
		if (r.car.event === 'respawn') r.jumps ++;
		if (k % NET.every === 0) send(me, { data: pack(r, 1, race.time, race.racers) });

	});
	return { races, taken, seen, paid, hidden };

}

export function onlineTest(check) {

	for (const id of ['zuckerschleife', 'brauseseen']) {

		const { races, half, most, leap, n } = overTheNet(id), name = `Over the net, ${TRACKS[id].name}`;
		check(n > 1000 && races.every((race) => race.finished === 2), `${name}: not everybody arrived on both sides`);
		const say = (race) => race.racers.map((r) => `${r.place} ${r.time.toFixed(2)}`).join();
		check(say(races[0]) === say(races[1]), `${name}: two results, ${say(races[0])} and ${say(races[1])}`);
		check(half < 0.35 && most < 3, `${name}: the other car is ${half.toFixed(2)} m off, at worst ${most.toFixed(2)}`);
		check(leap < 0.5, `${name}: the other car jumps by ${leap.toFixed(2)} m`);

	}

	// Bumping: what one gets, the other one gets, as on one screen. The first pair is about as heavy, the second is a lorry and an Ape
	for (const [cars, lag] of [[CARS, 5], [CARS, 60], [CARS, 120], [['sattelzug', 'ape'], 60], [['ape', 'sattelzug'], 60]]) {

		const { half, leap, pushed: [a, b] } = overTheNet('knallbonbon', { lag, jitter: lag / 2, most: 90, ram: true, cars }), name = `Bumping over the net, ${cars.join(' and ')}, ${lag} ms`;
		check(Math.min(a, b) > 5, `${name}: hardly any, ${a.toFixed(1)} and ${b.toFixed(1)}`);
		check(Math.abs(a - b) < 0.3 * Math.max(a, b), `${name}: not the same for both, ${a.toFixed(1)} and ${b.toFixed(1)}`);
		check(half < 0.5 && leap < 0.5, `${name}: the other car is ${half.toFixed(2)} m off and jumps by ${leap.toFixed(2)}`);

	}

	// Coins, power-ups and weapons: everything belongs to one player only, and all see the same oil, missiles and hits
	for (const [cars, fight] of [[['buggy', 'gruppeb', 'ape'], true], [['buggy', 'buggy', 'buggy'], true], [['buggy', 'gruppeb', 'ape'], false]]) {

		const { races, taken, seen, paid } = lootOverTheNet('knallbonbon', { cars, fight, most: cars[1] === 'buggy' ? 45 : 75 }), name = `Loot over the net, ${cars.join(', ')}${fight ? '' : ', no fighting'}`;
		taken.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
		check(taken.length > 15, `${name}: only ${taken.length} items taken`);
		taken.forEach(([i, , t], n) => { const before = taken[n - 1]; if (before?.[0] === i && t - before[2] < LOOT.back - 0.1) check(t - before[2] <= LOOT.tie + STEP, `${name}: item ${i} taken twice, ${(t - before[2]).toFixed(2)} s apart`); });
		races[0].loot.items.forEach((q, i) => { const gone = races.map((race) => Math.max(0, race.loot.items[i].gone)); if (Math.max(...gone) < LOOT.back - 0.5) check(Math.max(...gone) - Math.min(...gone) < LOOT.tie * 2, `${name}: item ${i} is back at ${gone.map((v) => v.toFixed(2))}`); });
		const all = [...new Set(seen.flatMap(Object.keys))];
		if (!fight) check(!all.length, `${name}: ${all}`);
		else check(all.some((n) => n.startsWith('arms launch')) && all.some((n) => n.startsWith('arms oil')), `${name}: no weapons used`);
		for (const n of all) {

			const times = seen.map((q) => q[n] || 0), by = +n.at(-1);
			if (n.startsWith('arms')) check(Math.max(...times) - Math.min(...times) <= 1, `${name}: ${n} seen ${times} times`);
			else if (!n.startsWith('fight ram')) check(Math.abs(times.reduce((a, b) => a + b) - 2 * times[by]) <= 1, `${name}: ${n} paid ${times} times`);

		}
		if (fight) check(paid.some((v) => v > 0) && races.every((race, i) => Math.abs((race.racers[i].fight || 0) - paid[i]) < 1), `${name}: fight points ${paid}`);

	}

	// Nobody runs into a car whose line has gone dead
	const race = new Race(buildTrack(TRACKS.zuckerschleife), [{ vehicle: 'buggy', human: true }, { vehicle: 'ape', far: true }], () => {}, 1, false), [me, him] = race.racers;
	while (race.wait) race.step();
	him.net.hear(unpack(pack(him, 1, race.time)));
	me.car.placeAt(him.car.where.s, him.car.where.side);
	for (let i = 0; i < 60; i ++) { me.input = { x: 0, z: 0 }; if (i === 30) me.push.x = me.push.z = 0; race.step(); }
	check(!me.push.x && !me.push.z, 'A car without news still bumps');

	// Rubbish from the net is not a car
	const r = { car: { x: 1, y: 2, z: 3, where: { y: 1, index: 4 } }, progress: 5, jumps: 0 }, good = pack(r, 3, 1.5);
	check(unpack(good)?.x === 1 && unpack(good).round === 3, 'What was sent is not what arrives');
	check(!unpack(good.slice(4)) && !unpack(new ArrayBuffer(0)), 'Half a car passes for one');
	for (const d of [{ k: 'took', items: 5 }, { k: 'took', items: [-1, 1e9, 'x', null] }, { k: 'oil', x: 1 }, { k: 'slip' }, { k: 'launch', from: null, aim: 3 }, { k: 'launch', from: { x: 'a' }, aim: {}, flight: 1 }, { k: 'pay', by: 0, name: 'toString', base: 1e9 }, { k: 'pay', by: 0, name: 'Oiled', base: 1e9 }]) race.hear(him, { ...d, t: 1 });
	check(!race.arms.slicks.length && !race.arms.missiles.length && !race.loot.items.some((q) => q.gone > 0), 'Rubbish from the net has an effect');
	for (const bad of [NaN, Infinity, 1e9]) { const a = new Float32Array(good.slice(0)); a[2] = bad; check(!unpack(a.buffer), `A car at ${bad} passes for one`); }

	check(codeIn(' abc234 ') === 'ABC234' && codeIn('Come! http://localhost:8000/#join-ABC234') === 'ABC234' && !codeIn('ABC23') && !codeIn('ABC10O') && !codeIn(''), 'Invitation codes are not read as they should be');
	check(serverFor({ protocol: 'http:', hostname: '192.168.1.5' }) === `ws://192.168.1.5:${NET.port}/ws` && serverFor({ protocol: 'https:', hostname: 'example.org' }) === NET.server, 'Wrong server');

}
