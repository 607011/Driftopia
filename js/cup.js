// The stock car race: what multiplayer on an oval is (the user's idea). Everybody drives the same car, each in colours and with a number of
// their own, without nitro and loot. What counts instead is the slipstream: closer behind somebody else a car gets
// faster, keeps that for a moment after pulling out, and pushes the one in front along. Rules, colours and the
// computer drivers, without graphics; run by Race.
import { drive } from './driver.js';
import { BRANDS } from './brands.js';

export const CUP = {
	car: 'stockcar', field: 12, laps: 8, humans: 8,   // humans: the place on the grid of the first of them, everybody starts from the back
	row: 4.6, aside: 2.2,                    // m between two rows, and from the middle
	reach: [ 4, 28 ], wide: 2.4,             // m behind another one: full slipstream up to here, none from there on; and sideways
	gain: 0.085,                             // more top speed in a full slipstream
	push: [ 4.2, 0.9, 0.03 ],                // somebody that close behind, no further aside, gives the one in front that much more
	rise: 2.2, fade: 0.65,                   // per s: how quickly it comes, and how long the swing lasts
	hit: { closing: 5, corner: [ 0.4, 1.25 ], time: 1.1, points: 500 },   // m/s and m off the middle: a nose into the corner of a tail turns it round. Straight from behind never does
	lanes: [ 6.4, 3.4, 0.4, - 2.6 ],         // m from the middle to the inside
	pace: [ 0.9, 0.925, 0.95, 0.965, 0.98, 0.99, 1 ],   // how far the computer opens the throttle, per level of LEVELS
	form: 0.006,                             // and how much that differs between them and in the course of a race
};

// Colours: mark on the map and in lists, b body, bonnet, r nose, blobs: the four on the flank, n number, edge around it. brand: see BRANDS, style: see jawSkin
export const LIVERIES = [
	{ no: 77, mark: '#ffc81a', brand: 12, style: 'blobs' },   // the one of the vehicle page, colours: JAW in cars.js
	{ no: 23, mark: '#4f8cff', brand: 3, style: 'dots', b: '#1d63d8', bonnet: '#ff4fa8', r: '#ff4fa8', blobs: [ '#ff4fa8', '#ffffff', '#7fd4ff', '#ff4fa8' ], n: '#ffffff', edge: '#0d1a4a' },
	{ no: 5, mark: '#4fd05a', brand: 10, style: 'band', b: '#2fae3a', bonnet: '#d8f23a', r: '#14151b', blobs: [ '#d8f23a', '#14151b', '#d8f23a', '#14151b' ], n: '#14151b', edge: '#ffffff' },
	{ no: 42, mark: '#ff5a5a', brand: 1, style: 'wave', b: '#f4f4f0', bonnet: '#e8202c', r: '#e8202c', blobs: [ '#e8202c', '#ff8a1c', '#e8202c', '#ffc81a' ], n: '#e8202c', edge: '#14151b' },
	{ no: 88, mark: '#ff6fc0', brand: 0, style: 'blobs', b: '#ff6fc0', bonnet: '#8a3fd0', r: '#8a3fd0', blobs: [ '#6fe0ff', '#8a3fd0', '#ffffff', '#6fe0ff' ], n: '#ffe14a', edge: '#3a1468' },
	{ no: 9, mark: '#a8a8b8', brand: 4, style: 'band', b: '#17181f', bonnet: '#17181f', r: '#e8202c', blobs: [ '#e8202c', '#ffc81a', '#e8202c', '#ffc81a' ], n: '#ffc81a', edge: '#e8202c' },
	{ no: 31, mark: '#ff8a1c', brand: 9, style: 'wave', b: '#ff8a1c', bonnet: '#6a3a1c', r: '#6a3a1c', blobs: [ '#6a3a1c', '#ffd98a', '#6a3a1c', '#ffd98a' ], n: '#ffffff', edge: '#4a2410' },
	{ no: 64, mark: '#8fe8d0', brand: 7, style: 'dots', b: '#8fe8d0', bonnet: '#ffffff', r: '#ffffff', blobs: [ '#ffffff', '#ff8ac4', '#ffffff', '#2a9a8a' ], n: '#ff4f94', edge: '#ffffff' },
	{ no: 18, mark: '#b070ff', brand: 5, style: 'band', b: '#8a3fd0', bonnet: '#ff9a3c', r: '#ff9a3c', blobs: [ '#ff9a3c', '#ffffff', '#ff9a3c', '#ffffff' ], n: '#ffffff', edge: '#3a1468' },
	{ no: 3, mark: '#e03a50', brand: 13, style: 'dots', b: '#c81e3a', bonnet: '#fff0d0', r: '#fff0d0', blobs: [ '#fff0d0', '#ffc81a', '#fff0d0', '#fff0d0' ], n: '#fff0d0', edge: '#5a0a18' },
	{ no: 11, mark: '#2ab8e8', brand: 6, style: 'wave', b: '#2ab8e8', bonnet: '#ffe14a', r: '#ffe14a', blobs: [ '#ffe14a', '#1c3f9a', '#ffe14a', '#1c3f9a' ], n: '#1c3f9a', edge: '#ffffff' },
	{ no: 55, mark: '#fbe9f2', brand: 8, style: 'blobs', b: '#fbe9f2', bonnet: '#7ac8f0', r: '#ff9ac8', blobs: [ '#ff9ac8', '#7ac8f0', '#c8a0f0', '#ffd98a' ], n: '#e0408a', edge: '#ffffff' },
];

// What a car goes by, after its sponsor
export const called = ( { no, brand } ) => `#${ no } ${ BRANDS[ brand ][ 0 ].toLowerCase().replace( /(^|[ &])[a-z]/g, ( c ) => c.toUpperCase() ) }`;

// How full the slipstream is on the display, pushes included
export const drawn = ( car ) => Math.min( 1, car.draft / CUP.gain );

// Is this a track for it?
export const isCup = ( track ) => !! track.bowl;

// Where number i starts: humans from the back, the computer in front of them. [ m ahead of the line, sideways ]
export function slot( i, n = CUP.field ) {

	const k = i < 4 ? Math.min( CUP.humans, n - 4 ) + i : i - 4;
	return [ - 5 - Math.floor( k / 2 ) * CUP.row, k % 2 ? CUP.aside : - CUP.aside ];

}

const ease = ( u ) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * ( 3 - 2 * u );

export class Pack {

	// on( attacker, victim ): spun round
	constructor( track, racers, level, rough, on = () => {} ) {

		Object.assign( this, { track, racers, level, rough, on, time: 0 } );
		racers.forEach( ( r ) => Object.assign( r, { tow: 0, pushed: 0, lane: 1 + r.i % 3, think: r.i * 0.05, own: r.car.where.side, mood: r.i * 2.4 } ) );

	}

	// m from a to b along the road, the short way round: somebody a lap behind gives a slipstream as well
	gap( a, b ) { const L = this.track.length, d = ( ( b.progress - a.progress ) % L + L ) % L; return d > L / 2 ? d - L : d; }

	// Before the cars move: who is in whose slipstream?
	step( dt ) {

		this.time += dt;
		const { racers } = this, [ near, far ] = CUP.reach, [ close, narrow, extra ] = CUP.push;
		for ( const r of racers ) r.pushed = 0, r.pull = 0;
		for ( const r of racers ) for ( const q of racers ) if ( q !== r && ! q.car.falling && ! r.car.falling && q.car.speed > 8 ) {

			const d = this.gap( r, q ), aside = Math.abs( q.car.where.side - r.car.where.side );
			if ( d <= 0 || d > far || aside > CUP.wide ) continue;
			r.pull = Math.max( r.pull, ease( ( far - d ) / ( far - near ) ) * ease( ( CUP.wide - aside ) / ( CUP.wide * 0.7 ) ) );
			if ( d < close && aside < narrow ) q.pushed = 1;

		}

		for ( const r of racers ) {

			r.tow += Math.max( - CUP.fade * dt, Math.min( CUP.rise * dt, r.pull - r.tow ) );
			const more = r.tow * CUP.gain + r.pushed * extra;
			r.car.draft += Math.max( - CUP.fade * CUP.gain * dt, Math.min( CUP.rise * CUP.gain * dt, more - r.car.draft ) );

		}

	}

	// a and b touch, n points from a to b: a nose in the corner of a tail turns the car round
	touch( a, b, nx, nz ) {

		if ( ! this.rough ) return;
		const { hit } = CUP, closing = ( a.car.vx - b.car.vx ) * nx + ( a.car.vz - b.car.vz ) * nz;
		if ( closing < hit.closing ) return;
		const [ r, victim ] = this.gap( a, b ) > 0 ? [ a, b ] : [ b, a ], { car } = victim, dx = r.car.x - car.x, dz = r.car.z - car.z;
		const back = - dx * Math.sin( car.yaw ) - dz * Math.cos( car.yaw ), left = dx * Math.cos( car.yaw ) - dz * Math.sin( car.yaw );
		if ( car.twirl || victim.done || r.done || back < 1.2 || Math.abs( left ) < hit.corner[ 0 ] || Math.abs( left ) > hit.corner[ 1 ] ) return;
		car.spinOut( hit.time, 1, Math.sign( left ) );
		this.on( r, victim );

	}

	// A computer driver: stays low, sits in the slipstream, pulls out when it is about to run into somebody
	steer( r ) {

		const { car } = r, { lanes, pace, form } = CUP, inn = this.track.bowl.in, now = car.where.side * inn;
		let ahead = null, clear = 99;
		const others = this.racers.filter( ( q ) => q !== r ).map( ( q ) => ( { q, d: this.gap( r, q ), at: q.car.where.side * inn, faster: car.speed - q.car.speed } ) ).filter( ( o ) => o.d > - 14 && o.d < 45 );
		for ( const o of others ) if ( o.d > 0 && o.d < clear && Math.abs( o.at - now ) < 1.5 ) { clear = o.d; ahead = o; }

		if ( ( r.think -= 1 / 60 ) <= 0 ) {

			r.think = 0.25;
			const cost = lanes.map( ( at, i ) => {

				let c = i * 1.1 - ( i === r.lane ? 0.9 : 0 );
				for ( const o of others ) if ( Math.abs( o.at - at ) < 1.9 ) {

					if ( Math.abs( o.d ) < 4 ) c += 9;
					else if ( o.d > 0 ) c += o.faster > 0.5 && o.d < 5 + o.faster * 3.5 ? 3.2 + o.faster * 0.2 : o.faster > - 3 && o.d < 22 ? - 0.7 : 0;
					else if ( o.d > - 9 && o.faster < - 1 ) c += 2.5;   // nobody cuts in front of a faster one

				}

				return c + Math.abs( at - now ) * 0.12;

			} );
			r.lane = r.done ? lanes.length - 1 : cost.indexOf( Math.min( ...cost ) );

		}

		// Over to that lane, unless somebody is in the way
		let to = lanes[ r.lane ];
		for ( const o of others ) if ( Math.abs( o.d ) < 3.9 && ( o.at - now ) * ( to - now ) > 0 && Math.abs( o.at - now ) < 2.6 ) to = o.at - Math.sign( o.at - now ) * 1.75;
		r.own += Math.max( - 0.075, Math.min( 0.075, to * inn - r.own ) );

		const humans = this.racers.filter( ( q ) => q.human && ! q.done ), lead = humans.length ? r.progress - Math.max( ...humans.map( ( q ) => q.progress ) ) : 0;
		let z = Math.min( 1, pace[ this.level ] * ( 1 + form * ( Math.sin( this.time * 0.21 + r.mood ) + Math.sin( r.mood * 3 ) ) ) - Math.max( 0, Math.min( 0.05, ( lead - 40 ) / 3000 ) ) );
		if ( r.done ) z = 0.72;
		else if ( ahead && ahead.faster > 1 && clear < 3.8 + ahead.faster * 1.4 ) z = ahead.faster > 4 ? - 0.6 : 0.4;   // off the throttle rather than into the tail
		return { ...drive( car, { courage: 120, own: r.own, nitro: false } ), z, nitro: false };

	}

}
