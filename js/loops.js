// Loops (tracks with loops): the road stands up, goes over its own head and comes down again beside itself. Without graphics.
// The physics never learns of it: inside, the car drives on straight ahead on a flat road as long as the loop is (rolled out), and only the
// pull of gravity turns around it, plus what the bend presses it onto the road. Then x, z and yaw of the car belong to that road, and
// frame() says where it really is. Behind the loop the car is moved back to where the road touches down
export const LOOP = {
	half: 3.3,       // half the width of the road in there, m
	lane: 3.8,       // m from the middle of the course: up on the left, down on the right
	round: 0.35,     // how much gentler the bend is at the foot than at the top, as share. A plain circle would hit like a wall
	hold: -0.4,      // cosine of the slope up to which a car stays on the road however slow it is, and rolls back down. Beyond it falls
	off: 0.3,        // m above the road from which on the tyres have lost it for good
	back: 75,        // m before the foot where a car starts again that has come off
	linger: 0.9,     // s longer than usual until it is put back, the landing is worth seeing
	seat: [1.05, 0.4],   // from where one watches a fall: to the side and up, as share of the height
};
// Turn-offs wound around a tube
export const COIL = {
	half: 4.2,       // half the width of the road, m
	ease: 0.3,       // share of a wall at both ends in which the bend sets in
	turn: 80,        // m radius of the bend that leads there, and back
	head: 0.6,       // share of the angle a car may point off the strip and still gets on. Whoever drives straight on stays on the course
	back: 60,        // m before that bend where a car starts again
	posts: [0.4, 0.5, 0.6], wide: 23,   // where the gantries stand, share of the way, and how far beside the course
	seat: [-19, 0.45, 26],   // from where one watches a fall: m to the side, up as share of the height, m further on
};
const soft = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

export class Loop {

	half = LOOP.half; hold = LOOP.hold;
	back = LOOP.back;   // m before it where a car starts again
	lane = LOOP.lane; over = LOOP.lane * 2;   // m it begins to the left of the course, and ends further to the right

	// p: the course where the loop begins, high: m at the top
	constructor(p, high) {

		// How the bend grows and shrinks again along the way (0 to 1), rolled up once with length 1 and then blown up to the height
		const n = 1200, bend = (v) => LOOP.round + (1 - LOOP.round) * Math.sin(Math.PI * v) ** 2, all = Math.PI * 2 / ((1 + LOOP.round) / 2);
		const shape = [[0, 0, 0]];
		let a = 0, x = 0, y = 0;
		for (let i = 0; i < n; i++) { a += bend((i + 0.5) / n) * all / n; const m = a - bend((i + 0.5) / n) * all / n / 2; x += Math.cos(m) / n; y += Math.sin(m) / n; shape.push([x, y, a]); }
		this.len = high / Math.max(...shape.map((q) => q[1]));
		Object.assign(this, { p, high, n, shape, sin: Math.sin(p.yaw), cos: Math.cos(p.yaw), out: x * this.len, tight: (u) => u < 0 || u > this.len ? 0 : bend(u / this.len) * all / this.len });

	}

	// Metres along the rolled out road and to the right of its middle
	unroll(x, z) { const dx = x - this.p.x, dz = z - this.p.z; return [dx * this.sin + dz * this.cos, -dx * this.cos + dz * this.sin + this.lane]; }

	// Along the course, up, and how far the road has turned over. Flat before and behind
	curve(u) {

		if (u <= 0) return [u, 0, 0];
		if (u >= this.len) return [this.out + u - this.len, 0, Math.PI * 2];
		const f = u / this.len * this.n, i = Math.min(this.n - 1, Math.floor(f)), [p, q] = [this.shape[i], this.shape[i + 1]], k = f - i;
		return [(p[0] + (q[0] - p[0]) * k) * this.len, (p[1] + (q[1] - p[1]) * k) * this.len, p[2] + (q[2] - p[2]) * k];

	}

	// The real place u m along, side m to the right and h m above the road, with the directions ahead, up and right there
	frame(u, side = 0, h = 0) {

		const [x, y, a] = this.curve(u), { sin, cos, p, len } = this, v = u / len, w = (v - 0.1) / 0.8, across = LOOP.lane * 2 * soft(w), drift = Math.atan(w > 0 && w < 1 ? LOOP.lane * 2 * 6 * w * (1 - w) / 0.8 / len : 0);
		const sa = Math.sin(a), ca = Math.cos(a), sd = Math.sin(drift), cd = Math.cos(drift), up = [-sin * sa, ca, -cos * sa];
		const ahead = [sin * ca * cd - cos * sd, sa * cd, cos * ca * cd + sin * sd], right = [-cos * cd - sin * ca * sd, -sa * sd, sin * cd - cos * ca * sd];
		const mid = across - LOOP.lane;
		return { x: p.x + sin * x - cos * mid + right[0] * side + up[0] * h, y: p.y + y + right[1] * side + up[1] * h, z: p.z + cos * x + sin * mid + right[2] * side + up[2] * h, ahead, up, right };

	}

	// Does it mean to get on?
	heads({ vx, vz }) { return !this.dir || Math.abs(Math.atan2(vz * this.sin - vx * this.cos, vx * this.sin + vz * this.cos)) < COIL.head * Math.asin(this.sb); }

	// Which way is down there: how much of gravity presses onto the road (1 on the flat), pulls back and pulls to the left
	lean(u) { const a = this.curve(u)[2]; return [Math.cos(a), Math.sin(a), 0]; }

	// Where posts hold it up
	get posts() { const { x, y, z } = this.frame(this.len / 2); return [{ x, z, yaw: this.p.yaw, top: y, wide: this.lane + this.half + 2.1 }]; }

	// The best seat to watch somebody fall who was at u
	seat() { const { p, sin, cos, high, out } = this, side = LOOP.lane + 8 + high * LOOP.seat[0], back = out / 2 - high * 0.45; return { x: p.x + sin * back - cos * side, y: p.y + 3 + high * LOOP.seat[1], z: p.z + cos * back + sin * side }; }

	// What track.ground says elsewhere
	ground(x, z) {

		const [u, side] = this.unroll(x, z), { p } = this, share = Math.min(1, Math.max(0, u / this.len));
		return { index: this.index, s: this.s + (this.gain ?? this.out) * share, side, half: this.half, y: p.y, roadY: p.y, yaw: p.yaw, roadYaw: p.yaw, slope: 0, road: true, loop: true, u };

	}

}

// A turn-off that winds itself up into a corkscrew: a straight strip of road laid askew around a tube, like paper around a pencil. So whoever
// drives straight on stays in the middle, no force is left out, and rolling it out is exact. The tube lies along the course: off to the right,
// up the wall, over the course to the other side, down again and back onto it. angle: between strip and course, in rad, side: the
// smallest radius of the walls, roof: m the strip takes across up there, bend: rad it turns meanwhile (0 = a flat ceiling), left: mirrored
export class Coil extends Loop {

	half = COIL.half; hold = 0; lane = 0;

	constructor(axis, { angle, side, roof, bend = 0, left = false }) {

		super(axis, 1);
		const { ease, half } = COIL, dir = this.dir = left ? -1 : 1, sb = this.sb = Math.sin(angle), cb = this.cb = Math.cos(angle), k1 = 1 / side, k2 = bend / roof;
		// Across the tube: how much it bends after w m. Softly from the ground to the wall, on to the roof, and the same back
		const rise = (Math.PI - bend / 2) / (k1 * (1 - ease) + k2 * ease / 2), all = this.wide = rise * 2 + roof;
		const wall = (q) => q < ease ? k1 * q / ease : q > 1 - ease ? k2 + (k1 - k2) * (1 - q) / ease : k1;
		this.k = (w) => { w = Math.min(w, all - w); return w <= 0 ? 0 : w < rise ? wall(w / rise) : k2; };
		const n = this.n;
		let a = 0, x = 0, y = 0;
		this.shape = [[0, 0, 0]];
		for (let i = 0; i < n; i++) { const d = this.k((i + 0.5) * all / n) * all / n; a += d; x += Math.cos(a - d / 2) * all / n; y += Math.sin(a - d / 2) * all / n; this.shape.push([x, y, a]); }
		this.high = this.shape[n / 2][1]; this.sag = y;   // what is missing at the end from adding up, next to nothing
		// The strip begins where its whole width is still flat, and ends likewise. x is negative: it comes down on the other side
		this.lap = (half + 0.6) * cb / sb; this.len = all / sb + this.lap * 2;
		const far = this.len * cb, across = x + this.lap * 2 * sb, begin = -x / 2 - this.lap * sb;
		this.axis = axis; this.gain = far; this.begin = begin;
		this.out = far * cb + across * sb; this.over = dir * (across * cb - far * sb);
		this.p = { ...axis, yaw: axis.yaw - dir * angle, ...this.off(0, begin) };
		this.sin = Math.sin(this.p.yaw); this.cos = Math.cos(this.p.yaw);
		// The way there and back: a bend from the course and onto it again, [x, z, yaw]
		const arc = (sign) => Array.from({ length: 25 }, (_, i) => { const b = angle * i / 24, r = COIL.turn, o = this.off(sign < 0 ? r * (Math.sin(b) - sb) : far + r * (sb - Math.sin(b)), sign < 0 ? begin + r * (cb - Math.cos(b)) : begin + across + r * (Math.cos(b) - cb)); return [o.x, o.z, axis.yaw - dir * b]; });
		this.ways = [arc(-1), arc(1).reverse()];
		this.back = COIL.back + COIL.turn * sb;
		this.tight = (u, side = 0) => sb * sb * this.k(this.across(u, side));

	}

	// l m along the course, n m from its middle to the side of the turn-off
	off(l, n) { const { axis: { x, z, yaw }, dir } = this, s = Math.sin(yaw), c = Math.cos(yaw); return { x: x + s * l - c * n * dir, z: z + c * l + s * n * dir }; }

	across(u, side) { return (u - this.lap) * this.sb + side * this.dir * this.cb; }

	// Across the tube, up, how far it has turned over
	section(w) {

		const { wide, n, shape } = this;
		if (w <= 0) return [w, 0, 0];
		if (w >= wide) return [shape[n][0] + w - wide, 0, Math.PI * 2];
		const f = w / wide * n, i = Math.min(n - 1, Math.floor(f)), [p, q] = [shape[i], shape[i + 1]], k = f - i;
		return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - this.sag * w / wide, p[2] + (q[2] - p[2]) * k];

	}

	curve(u) { return this.section(this.across(u, 0)); }

	frame(u, side = 0, h = 0) {

		const { sb, cb, dir, begin, lap, axis } = this, s = side * dir, [x, y, a] = this.section(this.across(u, side)), sa = Math.sin(a), ca = Math.cos(a), sin = Math.sin(axis.yaw), cos = Math.cos(axis.yaw);
		// Along the tube, across it, up, made into directions of the world
		const world = (l, r, v) => [sin * l - cos * r * dir, v, cos * l + sin * r * dir], ahead = world(cb, sb * ca, sb * sa), right = world(-sb * dir, cb * ca * dir, cb * sa * dir), up = world(0, -sa, ca);
		const o = this.off(u * cb - s * sb, begin + lap * sb + x);
		return { x: o.x + up[0] * h, y: axis.y + y + up[1] * h, z: o.z + up[2] * h, ahead, up, right };

	}

	lean(u, side = 0) { const a = this.section(this.across(u, side))[2]; return [Math.cos(a), Math.sin(a) * this.sb, Math.sin(a) * this.cb * this.dir]; }

	// Posts on both sides of everything, square to the course
	get posts() { return COIL.posts.map((v) => { const f = this.frame(this.len * v), l = this.len * v * this.cb; return { ...this.off(l, 0), yaw: this.axis.yaw, top: Math.max(f.y, this.high), wide: COIL.wide }; }); }

	seat(u) { return { ...this.off(u * this.cb + COIL.seat[2], COIL.seat[0]), y: this.axis.y + this.high * COIL.seat[1] }; }

}

export function placeLoops(track, list = []) {

	return list.map((o) => { const s = track.onLeg(o), L = o.angle ? new Coil(track.at(s), o) : new Loop(track.at(s), o.high); return Object.assign(L, { s, index: track.indexAt(s) }); });

}

// Pull of gravity on a car in there, in m/s² beyond what it is on the flat: along the road, across to the right, and away from it (negative presses)
export function pull(car, g) {

	const [u, side] = car.loop.unroll(car.x, car.z), [down, back, left] = car.loop.lean(u, side), v = car.vx * car.loop.sin + car.vz * car.loop.cos;
	const lift = g - g * down - v * v * car.loop.tight(u, side);
	return { along: -g * back, across: -g * left, lift: down > car.loop.hold ? Math.min(lift, g - 1) : lift };

}

// After every step: into a loop, out of it, off it. Returns true when the car has been moved
export function travel(car, R) {

	const { loop, prev } = car;
	if (!loop) {

		if (car.falling) return false;
		for (const L of car.track.loops) {

			const [u, side] = L.unroll(car.x, car.z), [u0] = L.unroll(prev.x, prev.z);
			if (Math.abs(car.y - R - L.p.y) > 0.6) continue;
			if (u0 < 0 && u >= 0 && u < 3 && Math.abs(side) < L.half + 0.45 && L.heads(car)) { car.loop = L; return false; }
			// The wrong way: backwards up the end
			if (u0 > L.out && u <= L.out && u > L.out - 3 && Math.abs(side - L.over) < L.half + 0.45) { move(car, L, L.len - L.out, -L.over); car.loop = L; return true; }

		}
		return false;

	}
	const [u, side] = loop.unroll(car.x, car.z);
	if (u < 0) { car.loop = null; return false; }
	if (u > loop.len) { car.loop = null; move(car, loop, loop.out - loop.len, loop.over); return true; }
	// Hit so hard that it went through the rail? Back onto the road
	const over = Math.abs(side) - loop.half + 0.3;
	if (over > 0) {

		const d = Math.sign(side), out = (car.vz * loop.sin - car.vx * loop.cos) * d, r = -d * over, v = out > 0 ? -d * out * 1.2 : 0;
		car.x -= loop.cos * r; car.z += loop.sin * r; car.vx -= loop.cos * v; car.vz += loop.sin * v;
		return true;

	}
	const h = car.y - R - loop.p.y;
	if (h < LOOP.off || loop.lean(u, side)[0] > loop.hold) return false;

	// Off it: from here on the car flies through the real world, and goes on turning over as it did
	const f = loop.frame(u, side, h + R), a = car.vx * loop.sin + car.vz * loop.cos, r = -car.vx * loop.cos + car.vz * loop.sin, turn = car.yaw - loop.p.yaw;
	const mix = (p, q, m, n) => p.map((v, i) => v * m + q[i] * n);
	car.loop = null;
	car.tumble = { ahead: mix(f.ahead, f.right, Math.cos(turn), -Math.sin(turn)), up: f.up, rate: a * loop.tight(u, side) * Math.cos(turn), seat: loop.seat(u), loop, lie: 0 };
	[car.vx, car.vy, car.vz] = [0, 1, 2].map((i) => f.ahead[i] * a + f.right[i] * r + f.up[i] * car.vy);
	[car.x, car.y, car.z] = [f.x, Math.max(R, f.y), f.z];
	if (car.tumble.ahead[1] ** 2 < 0.99) car.yaw = Math.atan2(car.tumble.ahead[0], car.tumble.ahead[2]);
	Object.assign(car, { prev: { x: car.x, y: car.y, z: car.z, yaw: car.yaw }, falling: 1e-3, event: 'fall', trail: [], safeS: track(car, loop.s - loop.back) });
	return true;

}
const track = (car, s) => (s + car.track.length) % car.track.length;

function move(car, L, along, right) {

	const dx = L.sin * along - L.cos * right, dz = L.cos * along + L.sin * right;
	car.x += dx; car.z += dz; car.prev = { ...car.prev, x: car.prev.x + dx, z: car.prev.z + dz };

}

// A car that has come off turns over in the air until it lies on something
export function tumble(car, dt) {

	const T = car.tumble, landed = car.grounded, w = T.rate * dt, c = Math.cos(w), s = Math.sin(w);
	if (landed) {

		// Onto its wheels, or its roof
		const to = [0, T.up[1] < 0 ? -1 : 1, 0], k = 1 - Math.exp(-14 * dt);
		T.rate = 0; T.lie += (1 - T.lie) * k;   // on its roof it lies higher than on its wheels
		T.up = unit(T.up.map((v, i) => v + (to[i] - v) * k));

	} else { const { ahead: a, up: u } = T; T.ahead = a.map((v, i) => v * c + u[i] * s); T.up = u.map((v, i) => v * c - a[i] * s); }
	const d = T.ahead.reduce((n, v, i) => n + v * T.up[i], 0);
	T.ahead = unit(T.ahead.map((v, i) => v - T.up[i] * d));

}

// While falling the road of the loop is in the way as well: the car slides down along the inside of it. Returns true when it has been moved
export function bounce(car) {

	const { loop: L } = car.tumble, y = car.y - L.p.y, u = (car.x - L.p.x) * L.sin + (car.z - L.p.z) * L.cos, v = car.vx * L.sin + car.vz * L.cos;
	let a = 0, b = L.len / 2;
	if (L.dir || car.grounded || y > L.high - 1) return false;   // nothing in the way below a coil
	for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (L.curve(m)[1] < y) a = m; else b = m; }
	const wide = L.curve(a)[0] - L.out / 2 - 0.7, d = u - L.out / 2;   // how far the road is from the middle at this height, the same to both sides
	if (wide < 1 || Math.abs(d) < wide) return false;
	const to = Math.sign(d) * wide - d, stop = v * d > 0 ? -v * 1.2 : 0;
	car.x += L.sin * to; car.z += L.cos * to; car.vx += L.sin * stop; car.vz += L.cos * stop;
	return true;

}
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
export const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

// Where a car really is: x, y, z on the road below it and its directions. Null on the usual road. t: between the last two steps, 0 to 1
export function placed(car, R, t = 1) {

	const p = car.prev, mid = (k) => p[k] + (car[k] - p[k]) * t;
	if (car.tumble) { const { ahead, up } = car.tumble, high = R - (1 - up[1]) * 0.35 * car.tumble.lie; return { x: mid('x') - up[0] * high, y: mid('y') - up[1] * high, z: mid('z') - up[2] * high, ahead, up, right: cross(ahead, up) }; }
	const { loop } = car;
	if (!loop) return null;
	const [u, side] = loop.unroll(mid('x'), mid('z')), f = loop.frame(u, side, mid('y') - R - loop.p.y), a = mid('yaw') - loop.p.yaw, c = Math.cos(a), s = Math.sin(a);
	return { ...f, u, side, ahead: f.ahead.map((v, i) => v * c - f.right[i] * s), right: f.right.map((v, i) => v * c + f.ahead[i] * s) };

}
