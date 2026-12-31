// Which weather a track can have, chosen from a list on the level page: dry, rain (rain.js) or snow (snow.js). Without graphics.
import { modeOf } from './lists.js';

// By how much snow stretches the medal times, measured on all of these tracks. Less for the slow, nothing for knobbly tyres
export const SNOWPAR = { usual: 1.07, ape: 1.02, pappe: 1.03, kaefer: 1 };

export const WEATHER = {
	dry: { name: 'Dry', note: 'Nothing but sugar in the air' },
	rain: { name: 'Rain', by: 'in the rain', note: 'Slippery, with spray and puddles' },
	snow: { name: 'Snow', by: 'in the snow', note: 'White all over, gentle slides' },
};

// Rain only where the track is made for it. Snow on every race track under an open sky, except for the piste, which has its own, and the oval,
// where nobody would hold on to the bank
export const skies = (def) => ['dry', ...(def.rain ? ['rain'] : []), ...(modeOf(def) === 'race' && !def.snow && !def.oval && !def.school && !def.loops ? ['snow'] : [])];

export class Forecast {

	// store: get, set. One choice for all tracks, but tracks with rain: 'on' remember their own
	constructor(store) {

		this.store = store;
		// There used to be a switch for the rain
		if (store.get('weather') === null && store.get('rain') === '1') store.set('weather', 'rain');

	}

	key(id, def) { return def.rain === 'on' ? `weather.${id}` : 'weather'; }

	of(id, def) {

		const kept = this.store.get(this.key(id, def)) ?? (def.rain === 'on' ? this.store.get(`rain.${id}`) === '0' ? 'dry' : 'rain' : 'dry');
		return skies(def).includes(kept) ? kept : 'dry';

	}

	set(id, def, kind) { if (skies(def).includes(kind)) this.store.set(this.key(id, def), kind); }

	next(id, def) { const L = skies(def); this.set(id, def, L[(L.indexOf(this.of(id, def)) + 1) % L.length]); }

}
