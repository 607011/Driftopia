// Multiplayer over the net: getting in by invitation code, the room, starting together. The race itself runs in
// versus.js, where the others are cars with a Far (net.js). One player per computer. Only the first one in the room
// chooses the track and starts, as on one screen. Loot and fight mode (the first player's setting) as there. No computer drivers, no replay yet.
import { STEP } from './car.js';
import { VEHICLES } from './cars.js';
import { CODE, Line, NET, codeIn, pack, serverFor } from './net.js';
import { showKeys } from './pads.js';
import { sunlight } from './sun.js';
import { TRACKS } from './track.js';
import { WEATHER, skies } from './weather.js';

const $ = (id) => document.getElementById(id);
const ONLINE = {
	patience: 30,   // s to wait for those who are still building the track
	ahead: 700,     // ms from the signal to the countdown, so that it is there in time
	late: 0.25,     // s behind the clock: up to that it is caught up, beyond that it is lost
	verdict: 0.6,   // s after the finish until the place is announced: somebody faster may still be on the line
};
const REFUSED = { unknown: 'There is no race with this code', full: 'This race is full', busy: 'Too many races right now, try again later', version: 'You have different versions of the game. Reload the page' };
const number = (v, a, b, usual) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : usual;
const known = (list, id) => typeof id === 'string' && Object.hasOwn(list, id);

export const server = () => serverFor(location);

export class Online {

	// versus: whose pages and race are used. code: from an invitation, if there is one
	constructor(versus, vehicle, code = '') {

		Object.assign(this, { versus, vehicle, line: null, code: '', me: 0, leader: 0, cars: new Map(), round: 0, news: '', ready: new Set(), hosting: false });
		this.text = [...code]; this.letter = Math.min(code.length, CODE.length - 1);
		this.typed = (e) => this.type(e); this.pasted = (e) => { const got = versus.mode === 'door' && codeIn(e.clipboardData.getData('text')); if (got) { e.preventDefault(); this.text = [...got]; this.hosting = false; this.show(); } };
		addEventListener('keydown', this.typed, true);   // ahead of the keys for the menus, some of which are letters
		addEventListener('paste', this.pasted);
	}

	get whole() { return this.text.filter(Boolean).length === CODE.length; }
	get leads() { return this.me === this.leader; }
	get versusRacing() { return ['race', 'loading'].includes(this.versus.mode); }
	name(no) { return `Player ${no + 1}`; }

	// ---------- The door ----------
	type(e) {

		if (this.versus.mode !== 'door' || this.versus.host.busy() || e.ctrlKey || e.metaKey || e.altKey) return;
		const c = e.key.toUpperCase();
		if (e.key === 'Backspace' && this.text.length) { this.text.pop(); this.letter = this.text.length; }
		else if (c.length === 1 && CODE.letters.includes(c)) { if (!e.repeat && this.text.length < CODE.length) { this.text.push(c); this.letter = Math.min(this.text.length, CODE.length - 1); } }
		else if (c.length !== 1 || c === ' ') return;
		e.preventDefault(); e.stopImmediatePropagation();
		this.news = ''; this.hosting = false; this.show();

	}

	// The page has two halves: joining a race and organizing one
	turnTo(hosting) { if (this.waiting || this.hosting === hosting) return; this.hosting = hosting; this.news = ''; this.show(); }

	// With the d-pad: up and down for the letter, left and right for the place, and beyond the last one to the other half
	turn(what) {

		if (this.hosting) { if (what === 'left') this.turnTo(false); return; }
		if (what === 'right' && this.letter >= Math.min(CODE.length - 1, this.text.length)) { this.turnTo(true); return; }

		const { letters, length } = CODE;
		if (what === 'left') this.letter = Math.max(0, this.letter - 1);
		else if (what === 'right') this.letter = Math.min(length - 1, this.text.length, this.letter + 1);
		else this.text[this.letter] = this.text[this.letter] ? letters[(letters.indexOf(this.text[this.letter]) + (what === 'up' ? letters.length - 1 : 1)) % letters.length] : letters[0];
		this.news = ''; this.show();

	}

	connect(first) {

		this.refused = false;
		if (this.line && !this.line.dead) { this.line.again(first === 'join' ? this.text.join('') : ''); return; }
		this.line = new Line(server(), (kind, m) => this.hear(kind, m));
		if (first === 'join') this.line.join(this.text.join('')); else this.line.open();

	}

	open() { if (this.waiting) return; this.waiting = this.hosting = true; this.news = 'Setting up your race…'; this.connect('open'); this.show(); }
	join() { if (this.waiting) return; this.hosting = false; if (!this.whole) { this.news = 'Enter the code from your invitation first'; this.show(); return; } this.waiting = true; this.news = 'Knocking…'; this.connect('join'); this.show(); }

	// For good: back to the main menu
	leave() { removeEventListener('keydown', this.typed, true); removeEventListener('paste', this.pasted); this.line?.close(); }

	// Back to the door, the room is gone
	out(news) {

		const { versus } = this;
		this.line?.close(); this.line = null;
		Object.assign(this, { code: '', waiting: false, begin: 0, news, cars: new Map() });
		if (versus.mode === 'loading') { this.lost = true; return; }   // as soon as the track is done
		this.text = []; this.letter = 0; this.lost = false;
		versus.page('door');

	}

	// ---------- What the others say ----------
	hear(kind, m) {

		const { versus } = this;
		if (kind === 'state') { if (m.round === this.round && versus.mode === 'race') this.racer(m.seat)?.net?.hear(m); }
		else if (kind === 'dead') { if (this.code) this.out('The line went dead'); else { this.waiting = false; if (!this.refused) this.news = 'The server does not answer'; this.refused = false; versus.show(); } }
		else if (kind === 'no') { this.waiting = false; this.refused = true; this.news = REFUSED[m.why] || 'No'; versus.show(); }
		else if (kind === 'room') {

			Object.assign(this, { waiting: false, news: '', code: m.code, me: m.you, leader: m.leader });
			for (const no of m.seats) this.cars.set(no, no === m.you ? this.vehicle : 'buggy');
			this.line.say({ k: 'car', vehicle: this.vehicle });
			versus.page('lobby');

		} else if (kind === 'peer') this.peer(m);
		else if (kind === 'say' && m.d) this.heard(m.from, m.d);

	}

	peer({ seat, here, leader }) {

		const { versus } = this;
		this.leader = leader;
		if (here) { this.cars.set(seat, 'buggy'); this.line.say({ k: 'car', vehicle: this.vehicle }); this.sync(); }
		else {

			this.cars.delete(seat); this.ready.delete(seat);
			const r = this.racer(seat);
			if (r) { r.lost = true; r.model.root.visible = r.tag.visible = false; versus.shout(`${this.name(seat)} has left`); if (versus.over) versus.result(); }
			this.check();

		}
		if (!this.versusRacing) { if (versus.mode === 'track' && this.leads) versus.page('lobby'); else { this.sit(); versus.show(); } }

	}

	heard(from, d) {

		const { versus } = this, r = this.racer(from), now = d.round === this.round;
		if (d.k === 'car' && known(VEHICLES, d.vehicle)) { this.cars.set(from, d.vehicle); if (!this.versusRacing) { this.sit(); versus.show(); } }
		else if (d.k === 'ready' && now) { this.ready.add(from); this.check(); }
		else if (d.k === 'finish' && now && r && Number.isFinite(d.time)) { r.style.points = number(d.points, 0, 1e9, 0); r.fight = number(d.fight, 0, 1e9, 0); versus.race.arrived(r, Math.max(0, d.time)); }
		else if (['took', 'pay', 'oil', 'slip', 'launch'].includes(d.k)) { if (now && r && versus.mode === 'race') versus.race.hear(r, d); }
		else if (from !== this.leader) return;   // the rest is up to the first player
		else if (d.k === 'page') {

			this.busy = !!d.busy;
			if (versus.courses.includes(d.track)) versus.trackId = d.track;
			if (this.busy) { if (!this.versusRacing) versus.show(); }
			else if (versus.mode === 'loading') this.next = d;
			else if (versus.mode === (d.track ? 'track' : 'lobby')) versus.show(); else versus.page(d.track ? 'track' : 'lobby');

		} else if (d.k === 'load') this.load(d);
		else if (d.k === 'go' && now && Number.isFinite(d.at)) this.go(d.at);

	}

	// Everybody sees the page the first player is on
	sync() {

		const { mode, trackId } = this.versus;
		if (this.code && this.leads) this.line.say({ k: 'page', busy: this.versusRacing, track: mode === 'track' ? trackId : null });

	}

	// ---------- The room ----------
	// Who sits where, for versus.js: in the order of the seats. who: keyboard or gamepad, only for the player at this computer
	sit() {

		const { versus } = this, who = versus.seats.find((s) => s.who !== null)?.who ?? 'keys';
		versus.seats = [...this.cars].sort((a, b) => a[0] - b[0]).map(([no, vehicle]) => ({ no, vehicle, far: no !== this.me, who: no === this.me ? who : null }));

	}

	racer(no) { const { race, seats } = this.versus; return race ? race.racers[seats.findIndex((s) => s.no === no)] : null; }

	show() {

		const { versus } = this, door = versus.mode === 'door', pad = versus.humans()[0]?.who !== 'keys';
		$('lobby').classList.toggle('door', door);
		$('code').replaceChildren(...Array.from({ length: CODE.length }, (_, i) => Object.assign(document.createElement('i'), { textContent: (door ? this.text : this.code)[i] || '', className: door && !this.hosting && i === this.letter ? 'on' : '' })));
		$('vstitle').textContent = 'Online';
		$('codesay').textContent = door ? 'Enter the code from your invitation' : this.leads ? 'Send this code to your friends' : 'Only with this code can anybody join';
		$('vsgo').textContent = 'Choose track';
		$('vsgo').disabled = !this.leads;
		$('codeopen').textContent = door ? 'Join' : 'Copy invitation';
		$('codeopen').disabled = door && (!this.whole || !!this.waiting); $('codehost').disabled = !!this.waiting;
		$('invite').classList.toggle('on', door && !this.hosting); $('organize').classList.toggle('on', this.hosting);
		$('vsback').dataset.key = 1; $('vsgo').dataset.key = 0; $('codeopen').dataset.key = !door ? 3 : this.hosting ? '' : 0; $('codehost').dataset.key = this.hosting ? 0 : 3;
		$('vshint').textContent = this.news || (door ? 'Race your friends, each at their own computer'
			: this.busy ? 'They are driving right now. You are in the next race'
			: `${this.cars.size < 2 ? 'Waiting for your friends. ' : ''}◄ ► to change your vehicle. ${this.leads ? 'You choose the track' : `${this.name(this.leader)} chooses the track`}`);
		if (!door) versus.showSeats();
		$('vsback').textContent = door ? 'Back' : 'Leave';
		showKeys();
		if (!pad) for (const id of ['vsback', 'vsgo', 'codeopen', 'codehost']) delete $(id).dataset.cap;

	}

	async invite() {

		const link = `${location.origin}${location.pathname}#join-${this.code}`;
		try { await navigator.clipboard.writeText(link); this.news = 'Copied! Now send it to your friends'; } catch { this.news = link; }
		if (this.versus.mode === 'lobby') this.show();
		clearTimeout(this.fade); this.fade = setTimeout(() => { this.news = ''; if (this.versus.mode === 'lobby') this.show(); }, 6000);

	}

	// One press on the door page or in the room
	act(what) {

		const { versus } = this;
		if (versus.mode === 'door') {

			if (what === 'back' || what === 'select') versus.close();
			else if (this.waiting) return;
			else if (what === 'dice') this.open();
			else if (what === 'ok' || what === 'start') { if (this.hosting) this.open(); else this.join(); }
			else if (['left', 'right', 'up', 'down'].includes(what)) this.turn(what);
			return;

		}
		if (what === 'back' || what === 'select') versus.close();
		else if (what === 'left' || what === 'right') {

			const all = versus.host.cars(), i = all.indexOf(this.vehicle) + (what === 'left' ? -1 : 1);
			this.vehicle = all.at(i % all.length); this.cars.set(this.me, this.vehicle);
			this.line.say({ k: 'car', vehicle: this.vehicle });
			this.sit(); this.show();

		} else if (what === 'ok' || what === 'start') { if (this.leads) versus.pickTrack(); }
		else if (what === 'dice') this.invite();
		else if (what === 'aid') versus.turnAid(versus.humans()[0].who, 'share');
		else if (what === 'pedals') versus.turnAid(versus.humans()[0].who, 'gas', 'brake');

	}

	// ---------- Starting ----------
	// Only the first player: which track, what light and weather, who drives what
	start() {

		const { versus } = this, { host, trackId } = versus;
		this.sit();
		const d = { k: 'load', round: this.round % 250 + 1, track: trackId, fight: versus.fight, sky: host.weather(trackId), sun: host.sun(), cars: versus.seats.map((s) => [s.no, s.vehicle]) };
		this.line.say(d); this.load(d);

	}

	load(d) {

		const { versus } = this;
		if (versus.mode === 'loading') { this.next = d; return; }
		const cars = Array.isArray(d.cars) ? d.cars.filter((q) => Array.isArray(q) && this.cars.has(q[0]) && known(VEHICLES, q[1])) : [];
		if (!versus.courses.includes(d.track) || !cars.some((q) => q[0] === this.me)) { this.busy = true; versus.show(); return; }
		Object.assign(this, { round: d.round, begin: 0, busy: false, next: null, verdict: 0 });
		this.ready.clear(); this.fight = d.fight !== false;
		this.cars = new Map([...this.cars, ...cars]);
		const inside = this.cars;
		this.cars = new Map(cars); this.sit(); this.cars = inside;   // whoever has come in just now has to wait
		this.sky = skies(TRACKS[d.track]).includes(d.sky) ? d.sky : 'dry';
		this.light = sunlight({ hour: number(d.sun?.hour, 0, 24, 12), day: number(d.sun?.day, 1, 366, 172), lat: number(d.sun?.lat, -90, 90, 52) });
		versus.trackId = d.track;
		versus.launch();

	}

	get weather() { return known(WEATHER, this.sky) ? this.sky : 'dry'; }

	// The track is built, at this computer
	loaded() {

		const { versus, next } = this;
		// The loader has to finish first
		if (this.lost) { setTimeout(() => this.out(this.news)); return; }
		if (next) { setTimeout(() => { if (versus.net !== this || this.next !== next) return; this.next = null; if (next.k === 'load') this.load(next); else versus.page(next.track ? 'track' : 'lobby'); }); return; }
		for (const s of versus.seats) if (!this.cars.has(s.no)) this.peer({ seat: s.no, here: false, leader: this.leader });
		const { round } = this;
		versus.race.tell = (d) => this.line?.say({ ...d, round });
		this.since = performance.now();
		this.ready.add(this.me);
		this.line.say({ k: 'ready', round: this.round });
		this.check();

	}

	// Everybody there? Then the first player gives the signal
	check(late = false) {

		const { versus } = this;
		if (!this.leads || this.begin || versus.mode !== 'race' || !this.ready.has(this.me)) return;
		if (!late && versus.seats.some((s) => this.cars.has(s.no) && !this.ready.has(s.no))) return;
		const at = this.line.now() + ONLINE.ahead;
		this.line.say({ k: 'go', round: this.round, at }); this.go(at);

	}

	go(at) { if (!this.begin) this.begin = at - this.line.offset; }   // from here on the clock of this computer

	// ---------- Driving ----------
	// How much time the race has to go on in this frame. All follow the same clock, small gaps are caught up unnoticed
	due(dt) {

		const { versus, begin } = this, { race } = versus, now = performance.now();
		if (!begin) {

			versus.say(versus.humans().map(() => this.racer(this.me))[0], 'Waiting for the others…', 0.2);
			if (now - this.since > ONLINE.patience * 1000) this.check(true);
			return 0;

		}
		const gone = (now - begin) / 1000;
		if (gone < 0) return 0;
		const gap = gone - (3 - race.wait + race.time + versus.acc + dt);
		if (gap > ONLINE.late) { race.skip(gap); return dt; }
		return dt + Math.max(-0.1 * dt, Math.min(0.1 * dt, gap));

	}

	// After every step of the race
	stepped() {

		const { race } = this.versus, r = this.racer(this.me);
		r.hard = Math.max(r.hard, r.car.landed); r.wet = Math.max(r.wet, r.car.splash);
		this.n = (this.n || 0) + 1;
		if (this.n % NET.every === 0) this.line?.state(pack(r, this.round, race.time, race.racers));
		if (this.verdict > 0 && (this.verdict -= STEP) <= 0) this.versus.announce(r);

	}

	finished(r) { this.line?.say({ k: 'finish', round: this.round, time: r.time, points: r.style.points, fight: r.fight }); this.verdict = ONLINE.verdict; }

}
