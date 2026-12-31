// Hollows and fog of Soda Springs: checked with the track

import { FAR, TRACKS, buildTrack } from '../js/track.js';
import { misty } from '../js/mist.js';

export function mistTest(check) {

	const track = buildTrack(TRACKS.brauseseen), { high } = TRACKS.brauseseen.vale, S = track.samples;
	for (const w of track.water) {

		const deep = [-1, 1].map((e) => Math.max(...Array.from({ length: 60 }, (_, i) => track.at((e < 0 ? w.s0 : w.s1) + e * (i + 20)).b)));
		check(Math.min(...deep) > high * 0.6 && Math.abs(track.at(w.s0).b) < 0.01 && Math.abs(track.at(w.s1).b) < 0.01, `Hollows: ${deep.map((y) => y.toFixed(1))} m around the water at ${w.s0.toFixed()}`);

	}
	check(S.every((p) => Math.abs(p.b) < high + 0.05), 'Hollows: the road leaves the land');
	// Nowhere may the land come through the road
	let over = -9;
	for (const p of S) if (track.inWater(p.x, p.z) < -3) for (const d of [-1, 0, 1]) over = Math.max(over, track.terrain(p.x - Math.cos(p.yaw) * d * p.h, p.z + Math.sin(p.yaw) * d * p.h)[0] - p.b);
	check(over < -0.05, `Hollows: the land comes ${over.toFixed(2)} m close to the surface of the road`);
	// Fog in the rivers, none on the heights nor at the big jump
	const thick = (s) => { const p = track.at(s); return misty(track, p.x, p.y + 3, p.z); };
	check(track.water.filter((w) => !w.deep).every((w) => thick((w.s0 + w.s1) / 2) > 0.95) && !thick(track.startS) && !thick(track.lakes[0].s0) && S.filter((p) => p.s < FAR && misty(track, p.x, p.y + 3, p.z) > 0.5).length < 90, 'Fog: in the wrong place');

}
