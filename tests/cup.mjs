// The stock car race (js/cup.js): slipstream, spins, starting grid, and whole races with twelve computer drivers.
import { Race, LEVELS } from '../js/race.js';
import { STEP } from '../js/car.js';
import { CUP, LIVERIES, called } from '../js/cup.js';
import { BRANDS } from '../js/brands.js';

export function cupTest( track, check, levels = [ 0, 3, 6 ] ) {

	const people = ( n ) => Array.from( { length: 4 }, ( _, i ) => ( { vehicle: [ 'buggy', 'ape', 'sattelzug', 'formel' ][ i ], human: i < n } ) ), say = ( text, on ) => check( on, `Stock car race: ${ text }` );
	const start = ( level, on, rough = true, n = 0 ) => { const race = new Race( track, people( n ), on, level, rough, true ); return race; };

	// Everybody the same car, in colours and with a number of their own
	{

		const race = start( 3, () => {}, true, 4 ), { racers } = race;
		say( 'wrong field', racers.length === CUP.field && LIVERIES.length >= CUP.field && racers.every( ( r ) => r.vehicle === CUP.car && ! r.car.tuning.nitroTime ) );
		say( 'two cars look alike', new Set( LIVERIES.map( ( l ) => l.no ) ).size === LIVERIES.length && new Set( LIVERIES.map( called ) ).size === LIVERIES.length && LIVERIES.every( ( l ) => BRANDS[ l.brand ] ) );
		say( 'humans do not start from the back', Math.max( ...racers.filter( ( r ) => r.human ).map( ( r ) => r.progress ) ) < Math.min( ...racers.filter( ( r ) => ! r.human ).map( ( r ) => r.progress ) ) );
		let near = 99;
		for ( const a of racers ) for ( const b of racers ) if ( a !== b ) near = Math.min( near, Math.hypot( a.car.x - b.car.x, a.car.z - b.car.z ) );
		say( `the grid is too tight, ${ near.toFixed( 1 ) } m`, near > 4 );
		say( 'there is loot', ! race.loot.items.length );

	}

	// A short steering for a fine touch, but enough to turn round after a spin
	{

		const { car } = start( 3, () => {} ).racers[ 0 ], from = car.yaw;
		let t = 0;
		for ( ; t < 6 && Math.abs( Math.atan2( Math.sin( car.yaw - from ), Math.cos( car.yaw - from ) ) ) < 2.8; t += STEP ) car.step( { x: - 1, z: 0.6 } );
		say( `the steering is wrong: ${ car.rack }, half a turn takes ${ t.toFixed( 1 ) } s`, car.rack < 0.8 && t < 4 );

	}

	// Three cars on their own: one ahead, one right behind it, one alone. No level of the computer is involved
	{

		const race = start( 6, () => {} ), { racers, pack } = race, [ lead, tail, lone ] = racers, STRAIGHT = track.startS + 5;
		for ( const [ i, r ] of racers.entries() ) { const s = ( STRAIGHT + ( i === 0 ? 0 : i === 1 ? - 7 : - 60 - i * 9 ) + track.length ) % track.length; r.car.placeAt( s, i > 2 ? 6 : 0 ); r.progress = s > track.length / 2 ? s - track.length : s; }
		pack.racers = [ lead, tail, lone ];
		for ( const r of pack.racers ) { const { car } = r, v = 33; car.nudge( 0, 0, Math.sin( car.yaw ) * v, Math.cos( car.yaw ) * v ); car.step( { x: 0, z: 1 } ); }
		for ( let t = 0; t < 1.5; t += STEP ) pack.step( STEP );
		say( `no slipstream: ${ tail.car.draft }`, tail.car.draft > CUP.gain * 0.8 && lead.car.draft === 0 && lone.car.draft === 0 );
		tail.car.where.side += 4;   // pulls out: the swing lasts for a moment
		for ( let t = 0; t < 0.5; t += STEP ) pack.step( STEP );
		const after = tail.car.draft;
		for ( let t = 0; t < 2; t += STEP ) pack.step( STEP );
		say( `the swing is wrong: ${ after }, ${ tail.car.draft }`, after > CUP.gain * 0.4 && tail.car.draft === 0 );
		tail.car.where.side -= 4; tail.progress = lead.progress - 3.6;
		for ( let t = 0; t < 1; t += STEP ) pack.step( STEP );
		say( 'pushing does not help the one in front', lead.car.draft > 0 && lead.car.draft < tail.car.draft );

	}

	// Into the corner of a tail: only hard, only with fight mode, never straight from behind
	const knock = ( aside, by, rough = true ) => {

		const race = start( 3, () => {}, rough ), [ a, b ] = race.racers, s = track.startS + 20;
		b.car.placeAt( s, 0 ); a.car.placeAt( s - 2.9, aside ); b.progress = 20; a.progress = 17.1;
		b.car.vx = b.car.vz = 0; a.car.vx = Math.sin( b.car.yaw ) * by; a.car.vz = Math.cos( b.car.yaw ) * by;
		race.pack.touch( a, b, Math.sin( b.car.yaw ), Math.cos( b.car.yaw ) );
		return !! b.car.twirl && ! a.car.twirl;

	};
	say( 'spins are wrong', knock( 0.8, 8 ) && knock( - 0.8, 8 ) && ! knock( 0, 8 ) && ! knock( 0.8, 2 ) && ! knock( 0.8, 8, false ) );

	for ( const level of levels ) {

		let spins = 0, falls = 0, resets = 0, out = 0, passes = 0, last = null, drafted = 0, n = 0;
		const race = start( level, ( kind, r, d ) => { if ( kind === 'fight' && d.kind === 'spin' ) spins ++; } );
		const wins = new Set();
		while ( race.finished < CUP.field && race.time < 420 ) {

			race.step();
			for ( const { car } of race.racers ) {

				if ( car.event === 'fall' ) falls ++;
				if ( car.event === 'respawn' ) resets ++;
				out = Math.max( out, Math.abs( car.where.side ) - car.where.half );

			}

			if ( race.finished || ++ n % 30 ) continue;
			const now = race.order().map( ( r ) => r.i );
			wins.add( now[ 0 ] );
			drafted += race.racers.filter( ( r ) => r.tow > 0.3 ).length / CUP.field;
			if ( last ) now.forEach( ( i, k ) => { if ( last.indexOf( i ) > k ) passes ++; } );
			last = now;

		}

		const order = race.order(), first = order[ 0 ].time, gap = order.at( - 1 ).time - first;
		console.log( `  Stock car race   ${ LEVELS[ level ].name.padEnd( 13 ) }${ first.toFixed( 1 ) } s, the last one ${ gap.toFixed( 1 ) } s later, ${ passes } times overtaken, ${ wins.size } leaders, ${ spins } spins, ${ falls } falls, ${ resets } resets, slipstream ${ Math.round( drafted / ( n / 30 ) * 100 ) } %` );
		say( `only ${ race.finished } of ${ CUP.field } finished on level ${ level }`, race.finished === CUP.field && order.every( ( r, i ) => r.place === i + 1 ) );
		say( `boring on level ${ level }: ${ passes } times overtaken, ${ wins.size } leaders`, passes > 60 && wins.size > 2 && gap < 30 );
		say( `chaos on level ${ level }: ${ spins } spins, ${ falls } falls, ${ resets } resets, ${ out.toFixed( 2 ) } m beyond the wall`, spins < 30 && ! falls && resets < 4 && out < 0.3 );

	}

}
