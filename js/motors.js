// Engines taken from recordings, no audio files: what one working cycle sounds like at the exhaust port, and the
// colour that exhaust and surroundings add. Only the cycle goes along with the revs, the colour stays where it
// is. That is why it still sounds like an engine far away from the revs of the recording, not like a tape that
// runs too slowly. The numbers come from tools/synthi.html, which plays its engines with the same functions.

const CYCLE = 1024, CYCLES = 40, TAPS = 1024;   // samples per working cycle, cycles until it repeats, length of the colour
export const COLOUR = { from: 40, to: 16000 };  // Hz, the points lie evenly spread over the pitches

// M: { rpm (of the recording), colour: [ dB … ], waves: [ [ cos, sin, cos, sin … ] ] (one pair per harmonic of the
// cycle, all equally loud on average = 1000 ), air: share of the noise above the last harmonic }
export function motorLoop( ctx, M, random = Math.random ) {

	const count = M.waves[ 0 ].length / 2, buf = ctx.createBuffer( 1, CYCLE * CYCLES, ctx.sampleRate ), d = buf.getChannelData( 0 );
	const draw = ( from ) => ( w ) => Float32Array.from( { length: CYCLE }, ( _, i ) => {

		const u = 2 * Math.PI * i / CYCLE, c = Math.cos( u ), s = Math.sin( u );
		let p = 1, q = 0, v = 0;
		for ( let k = 0; k < count; k ++ ) { const h = p * c - q * s; q = p * s + q * c; p = h; if ( k >= from ) v += ( w[ k * 2 ] * p + w[ k * 2 + 1 ] * q ) / 1000; }
		return v;

	} );
	const full = M.waves.map( draw( 0 ) ), sharp = M.waves.map( draw( count >> 2 ) );
	// The hiss of the gas comes in gusts, wherever the bangs are
	const gust = sharp.map( ( w ) => {

		const wide = CYCLE >> 6, g = w.map( ( _, i ) => { let s = 0; for ( let k = - wide; k <= wide; k ++ ) s += w[ ( i + k + CYCLE ) % CYCLE ] ** 2; return s; } ), mean = g.reduce( ( a, v ) => a + v, 0 ) / CYCLE || 1;
		return g.map( ( v ) => Math.sqrt( v / mean ) );

	} );
	const n = d.length, hiss = Float32Array.from( d, () => ( random() * 2 - 1 ) * Math.sqrt( 1.5 * CYCLE / 2 ) ), wide = Math.round( CYCLE / count / 2 );
	// Through the waves and back again, so that beginning and end meet
	for ( let i = 0, sum = 0; i < n; i ++ ) {

		if ( ! i ) for ( let k = - wide; k <= wide; k ++ ) sum += hiss[ ( k + n ) % n ];
		else sum += hiss[ ( i + wide ) % n ] - hiss[ ( i - wide - 1 + n ) % n ];
		const u = ( 1 - Math.abs( 1 - 2 * i / n ) ) * ( full.length - 1 ), a = Math.min( full.length - 2, Math.floor( u ) ), t = u - a, j = i % CYCLE;
		const mix = ( L ) => L[ a ][ j ] * ( 1 - t ) + L[ a + 1 ][ j ] * t;
		d[ i ] = mix( full ) + ( hiss[ i ] - sum / ( wide * 2 + 1 ) ) * mix( gust ) * M.air;

	}

	let max = 0;
	for ( const v of d ) max = Math.max( max, Math.abs( v ) );
	for ( let i = 0; i < n; i ++ ) d[ i ] /= max;
	return buf;

}

// playbackRate of the loop at these revs
export const motorRate = ( ctx, rpm ) => rpm / 120 * CYCLE / ctx.sampleRate;

// Colour in dB at a pitch
export function colourAt( colour, f ) {

	const u = Math.min( 1, Math.max( 0, Math.log( Math.max( 1, f ) / COLOUR.from ) / Math.log( COLOUR.to / COLOUR.from ) ) ) * ( colour.length - 1 ), i = Math.min( colour.length - 2, Math.floor( u ) );
	return colour[ i ] + ( colour[ i + 1 ] - colour[ i ] ) * ( u - i );

}

// The colour as a filter
export function motorColour( ctx, M ) {

	const buf = ctx.createBuffer( 1, TAPS, ctx.sampleRate ), d = buf.getChannelData( 0 ), half = TAPS / 2;
	const gain = Float64Array.from( { length: half }, ( _, k ) => { const f = k * ctx.sampleRate / TAPS; return 10 ** ( colourAt( M.colour, f ) / 20 ) * Math.min( 1, f / COLOUR.from ) ** 2; } );
	for ( let i = 0; i < TAPS; i ++ ) {

		// Turning on by a fixed angle is much quicker than a cosine each time
		const u = 2 * Math.PI * ( i - half ) / TAPS, c = Math.cos( u ), s = Math.sin( u );
		let p = 1, q = 0, v = 0;
		for ( let k = 1; k < half; k ++ ) { const h = p * c - q * s; q = p * s + q * c; p = h; v += gain[ k ] * p; }
		d[ i ] = v * ( 0.5 - 0.5 * Math.cos( 2 * Math.PI * i / TAPS ) );

	}

	const power = Math.sqrt( d.reduce( ( a, v ) => a + v * v, 0 ) );
	for ( let i = 0; i < TAPS; i ++ ) d[ i ] /= power;
	const node = ctx.createConvolver();
	node.normalize = false; node.buffer = buf;
	return node;

}

// V8 of a desert racer at full throttle, passing by. Modelled on a clip of a trophy truck
export const MOTORS = {
	baja: {
		rpm: 6780, air: 0.6,
		colour: [ -23.5, -18, -12.5, -7, -3.5, -2, -2.5, 0, 0, -0.5, -0.5, -3, -6, -7.5, -9.5, -10, -9, -11, -12.5, -13.5, -15.5, -19, -22, -23.5, -24.5, -29, -34, -37.5, -40.5, -43.5, -48, -53.5 ],
		waves: [
			[ 419, -66, -543, 232, -1046, 918, 970, 171, -955, -239, -416, -209, 131, -89, -371, 642, -283, -24, -36, 23, -15, -351, 365, 456, -550, -280, 1430, 477, -486, -534, -2257, -283, -491, -248, -239, -136, -335, 231, 0, -212, -19, 627, -1816, 1915, 1223, -309, 572, -445, 261, -478, 363, -748, -1129, -781, 1170, -70, -652, -612, -461, -277, -131, 253, -63, -81, 1268, 657, 107, -88, -319, -154, 1190, 360, -728, -763, -464, -281, -581, -1329, 435, -245, 630, 1274, -45, -360, 579, -1157, 587, -847, -984, -1747, -229, -1782, -898, -1302, 571, -438, -257, 869, -1126, -82, -251, 1780, 874, -639, 195, -759, -176, -529, -560, -246, 660, -433, -925, 416, -235, -211, -143, 215, 460, -339, -590, 590, 1092, -2134, -1002, -2355, 480, -405 ],
			[ 233, -72, -525, 352, -1305, 248, 816, 1296, -916, -414, -141, 77, -232, -77, -61, -1506, -201, -257, 1106, -774, -594, -455, 76, 234, -243, -88, 594, 252, -57, 100, -1689, 1110, -1030, 97, -650, -1108, -198, 52, -524, 30, 331, -274, 126, 2031, 573, -117, 170, -567, 145, -429, 424, -1480, -1308, 190, 210, -70, 438, 162, -743, 228, 18, 70, -474, -255, 1324, -615, 746, -226, -271, -31, 951, 674, -433, 620, -248, -62, -144, -300, -317, -510, 1175, 435, -61, -61, -111, -158, -2191, -1614, -892, -1046, -464, 392, -1761, -185, 231, -500, 280, 20, -434, -165, 737, 505, 728, -279, -850, 349, -266, 199, -878, -541, -46, -504, -442, 186, 118, -24, 240, 168, 122, -243, -395, -247, -1419, 722, -578, -1106, -25, 305 ],
			[ 447, -247, -288, 273, -1240, -189, -720, 1184, -790, -573, -12, 74, 54, -146, 1393, -316, -37, 188, 643, -180, -477, -393, 587, -148, 216, 754, 1174, -648, -377, 745, -2704, 1851, -824, 663, -1048, -272, 507, 165, -228, -290, -103, -342, 1041, 2042, -56, -334, -407, -293, -190, -703, -127, -127, -46, 1342, -877, -1193, -412, 568, -300, 978, 642, -303, -463, -232, 826, -586, 222, -323, 107, 407, 23, -932, -84, 566, 483, 649, -524, 269, -184, 637, 565, -1278, -155, 233, -1036, 486, -961, -1619, -1141, 1931, -201, 1315, 304, 1063, -433, 276, 756, -225, -147, 209, -490, -895, -1149, -564, -132, 617, -224, 717, 251, 1846, -347, 46, 118, -565, -96, 693, -121, -243, 468, -123, -746, 621, 653, 502, 304, 1064, -1049, -256 ],
			[ 409, 283, -317, 331, -878, -1072, -969, -37, -76, -749, 193, 59, -74, 13, 1271, -341, -681, -33, 712, -1119, -613, -249, 660, -164, -280, 612, -229, -971, 220, 637, -1260, 1186, -635, 1218, -933, -472, 71, 1267, -50, 648, -104, -163, 1017, 2109, -961, -526, -698, -151, -199, -317, -490, -392, 525, 918, -736, -520, 642, 375, 851, 1329, 181, -9, -413, 75, -29, -973, 516, -516, -844, 1184, -604, -279, -37, 948, 963, 234, 398, 879, -637, 449, -909, -1076, -47, -237, -396, -1023, -842, -1255, 984, 1432, 279, 186, 271, 348, -181, 763, -332, -1038, 486, -42, -1549, -645, 175, -547, 534, 401, -113, 136, 1266, 483, -678, 444, -428, -499, 410, -869, -319, -907, -446, -124, -100, 350, 51, -606, 1020, -26, -103, -360 ],
			[ 140, 16, -61, 224, -108, -1158, -916, 63, -211, 36, 146, 98, -41, 161, 225, -1318, -354, 4, 1278, -641, -864, -482, 612, -194, 26, 139, 482, -1534, -387, 665, -1751, 1000, -140, 1070, -465, 908, 1589, 835, -80, -253, -45, -161, 1100, 604, -292, -97, -221, 614, -475, -1134, -816, -75, 260, 697, -355, 71, 164, 132, 599, 359, 178, -329, -286, 379, -661, -1793, -271, 211, 886, 651, -781, -351, -360, 527, 342, 165, 120, 94, 268, 846, -237, -474, -449, 139, -565, 645, -958, 773, 612, 1015, 291, -55, 1135, -38, 491, 79, -1386, 469, 334, 209, -787, -425, -563, 779, 572, 44, 627, -291, 819, -68, 185, -23, -141, 23, -525, -310, -1115, -218, 74, 590, -99, -174, -201, 326, 734, -861, -639, -562 ],
			[ 300, 150, -193, 374, 248, -982, -955, -76, 216, -2, 147, 129, -3, 61, -21, -596, -40, 206, 975, -346, -883, -291, 116, -86, -591, 897, 697, -1285, -253, 459, -1962, 1527, 221, 101, 189, 733, 810, 75, -682, 254, -511, -240, 1026, 986, -636, 7, -824, 28, -888, -1090, -591, 140, 657, 1065, -695, -255, 384, 56, 1558, 875, 165, -225, -459, 729, 0, -905, -426, 29, -204, 734, -130, -962, -378, 1396, -12, -363, 626, 728, -40, 767, -1204, -1360, 253, 565, -295, 0, -791, 921, 1395, 723, 1084, 280, 218, 1708, -415, 340, -235, 117, -264, 304, -1605, 855, -445, 1358, 647, 173, 22, 44, 1673, -268, 408, 363, -345, -230, 234, -748, -1330, 0, 892, 916, 905, 489, 990, -2053, 1748, -549, -1538, 202 ],
		],
	},
};
