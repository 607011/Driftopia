// The data sheet of the vehicles, for the vehicle page and for picking rivals that match. Without graphics.
import { VEHICLES } from './cars.js';
import { REAL } from './specs.js';
import { setupValues } from './setup.js';

// 0 to 100 km/h in s (0: never gets there), braking from 100 in m, top speed in km/h without nitro. The round ones at the end
// have the figures of the real cars (raw-data/cars.csv), the others were measured with realistic physics: `node tests/figures.mjs`
export const FIGURES = {
	buggy: [ 6.6, 41, 175 ],
	muscle: [ 8.7, 48, 221 ],
	eiswagen: [ 15.1, 51, 162 ],
	zitrusbus: [ 29.6, 49, 140 ],
	sattelzug: [ 31.6, 50, 137 ],
	gliederzug: [ 40.5, 49, 132 ],
	formel: [ 3.9, 25, 242 ],
	grandprix: [ 2.7, 20, 395 ],
	raid: [ 4.8, 48, 189 ],
	ape: [ 13.7, 47, 108 ],
	streife: [ 9.5, 45, 203 ],
	gruppeb: [ 3.3, 36, 206 ],
	rauchlaster: [ 6.7, 39, 217 ],
	ram: [ 4.9, 43, 218 ],
	pfefferpony: [ 3.2, 40, 228 ],
	duese: [ 3.8, 56, 233 ],
	pappe: [ 21, 64, 108 ],
	marmelade: [ 17.5, 55, 150 ],
	van: [ 11, 52, 155 ],
	kaefer: [ 6.5, 50, 172 ],
	matcha: [9.2, 47, 185],
	cabrio: [ 11.7, 52, 195 ],
	familie: [ 10.2, 39, 196 ],
	kirsche: [ 9.6, 34.6, 208 ],
	kobra: [ 4.9, 44, 227 ],
	rhabarber: [ 5, 34, 269 ],
	dumango: [3.7, 36, 290],
	nachtschicht: [ 3, 28, 290 ],
	elfer: [ 3.1, 28, 290 ],
	zehner: [ 3.4, 33, 320 ],
	stockcar: [ 3.5, 33, 320 ],
	stromer: [ 2.1, 35, 322 ],
	minze: [ 3.9, 34, 330 ],
	saeure: [1.7, 37, 346],
	traube: [2.3, 30, 375],
};

// Everything the page shows. grip, loose: in g, loose only for tyres made for it. ps, nm: from the curve where there is no figure
export function facts( id ) {

	const [ zero, stop, top ] = FIGURES[ id ], S = REAL[ id ], peak = ( f ) => Math.round( Math.max( ...S.torque.map( f ) ) );
	return {
		zero, stop, top, mass: S.mass, grip: S.grip, loose: S.claws || 0, abs: !! S.abs, esp: !! S.esp, nitro: setupValues( VEHICLES[ id ].set, 'original' ).nitroTime,
		ps: S.ps || peak( ( [ rpm, nm ] ) => rpm * nm / 7022 ), nm: S.nm || peak( ( [ , nm ] ) => nm ),
		drive: S.split === 1 ? 'front' : S.split ? 'all' : 'rear',
	};

}

// Rivals for the free seats in multiplayer. widths: how far their figures may be from those of the first player's car, one
// after the other with every roll, there and back again. least: so many of the closest ones are always in the draw, for
// cars that have hardly any like them.
// scale: how much of a difference in each figure counts as one
export const RIVALS = { widths: [ 0.8, 1.6, 3, 1.6 ], names: [ 'evenly matched', 'mixed', 'anything goes', 'mixed' ], least: [ 5, 8, 12, 8 ], scale: { par: 0.07, top: 0.25, zero: 0.5, grip: 0.3 } };

// Two cars compared: 0 is the same. par is the pace around a whole lap, so it counts most
export function apart( a, b ) {

	const [ p, q ] = [ a, b ].map( ( id ) => { const f = facts( id ); return { par: VEHICLES[ id ].par, top: Math.log( f.top ), zero: Math.log( f.zero || 60 ), grip: f.grip }; } );
	return Math.sqrt( Object.entries( RIVALS.scale ).reduce( ( sum, [ k, s ] ) => sum + ( ( p[ k ] - q[ k ] ) / s ) ** 2, 0 ) / 2 );

}

// n of the cars in the list that suit the given one, step: how often it has been rolled. now: what is there, comes up again
// only if there is nothing else. Fewer than n only if the list is too short
export function rivals( id, list, n, step = 0, now = [], random = Math.random ) {

	const near = list.filter( ( q ) => q !== id ).map( ( q ) => [ q, apart( id, q ) ] ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] );
	const k = step % RIVALS.widths.length, pool = near.filter( ( [ , d ], i ) => d <= RIVALS.widths[ k ] || i < RIVALS.least[ k ] ).map( ( [ q ] ) => q );
	const mixed = pool.map( ( q ) => [ q, random() ] ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).map( ( [ q ] ) => q ), got = mixed.slice( 0, n );
	if ( got.length && mixed.length > n && got.every( ( q ) => now.includes( q ) ) ) got[ 0 ] = mixed[ n ];   // a roll always changes something
	return got;

}
