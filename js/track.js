// Track data and geometry. Deliberately without Three.js and without physics,
// so that an editor and a generator can use the same format later.
//
// corners: [x, z, radius, height]  corner points in driving direction, rounded with the
//          radius. The height (default 0) runs smoothly in between.
// open:    true = hill climb from A to B instead of a circuit. The first and last corner
//          are then the ends; add finish and splits (split times).
// rails:   open tracks only: corners with a guard rail on the outside. Otherwise a drop!
// mountain: shape of the mountain the road hugs. With follow, the mountain follows the
//          track and falls away into the valley between follow[ 0 ] and follow[ 1 ] metres from it.
// altitude: real altitude above sea level at the bottom and top, for display only.
// features: height profile on the straights. leg i is the straight BEFORE corner i,
//          at (0..1) the position of the middle, or of the edge for ramps.
//          dip = hollow; it digs into the mountain together with the terrain.
// arenas:  donut areas, very wide sections with guard rails (see style.js),
//          rock = radius of the rock in the middle, outer = outer radius of the donut,
//          ease = length of the transitions, icing = colour of the icing.
// bridge:  section you can drive under; its height comes from the corners. The rest
//          of the elevated road stands on an embankment. Only without mountain.
// pretzel: [ x, z ] of a giant pretzel as a landmark.
// nature:  true = firs, rock and snow instead of the candy world.
// night:   true = can be driven at night (prototype, see night.js).
// practice: practice track. The donut clock restarts with every series, but only the
//          best series per area and lap counts.
// widths:  sections with a different width, length = length including soft transitions.
// chicanes: count blocks alternating from left and right, gap = clear passage.
export const TRACKS = {
	zuckerschleife: {
		name: 'Sugar Loop',
		text: 'Fast circuit with a ramp and a hairpin',
		medals: [ 45, 49, 56 ],   // gold, silver, bronze in seconds
		width: 10,
		start: { leg: 0, at: 0.2 },
		traps: [ { leg: 0, at: 0.93 }, { leg: 8, at: 0.94 } ],   // speed cameras
		corners: [
			[ 95, 0, 28 ],     // fast right
			[ 95, 72, 15 ],    // medium right
			[ 40, 72, 12 ],    // tight right
			[ 40, 34, 11 ],    // tight left
			[ - 26, 34, 8 ],   // hairpin, part 1
			[ - 26, 50, 8 ],   // hairpin, part 2
			[ 6, 50, 10 ],
			[ 6, 108, 16 ],
			[ - 95, 96, 38 ],  // long bend
			[ - 95, 0, 30 ],
		],
		features: [
			{ type: 'ramp', leg: 0, at: 0.52, height: 2.1, length: 10 },
			{ type: 'hill', leg: 4, at: 0.45, height: 1.8, length: 22 },
			{ type: 'hill', leg: 8, at: 0.28, height: 1.5, length: 14 },
			{ type: 'hill', leg: 8, at: 0.7, height: 1.5, length: 14 },
		],
	},
	eisgipfel: {
		name: 'Ice Peak',
		text: 'Hill climb with sheer drops, dips and chicanes',
		night: true,
		medals: [ 148, 165, 195 ],
		rev: 5,   // increase when the track changes: old best times are then void
		open: true,
		width: 9.5,
		start: { leg: 1, at: 0.08 },
		splits: [ { leg: 9, at: 0.1 }, { leg: 17, at: 0.5 }, { leg: 26, at: 0.5 }, { leg: 31, at: 0.2 }, { leg: 41, at: 0.05 } ],
		finish: { leg: 44, at: 0.78 },
		traps: [ { leg: 11, at: 0.46 }, { leg: 27, at: 0.47 }, { leg: 39, at: 0.5 }, { leg: 42, at: 0.05 } ],   // speed cameras
		corners: [
			[ - 115, - 60, 0, 0 ],   // start in the lollipop forest
			[ 70, - 62, 16, 6 ],
			[ 70, - 24, 16, 11 ],
			[ 30, - 26, 17, 14 ],   // S-bend in the lollipop forest
			[ 13.75, - 4, 17, 17 ],
			[ - 17.5, - 4, 17, 20 ],
			[ - 33.75, - 26, 17, 23 ],
			[ - 86.25, - 22, 11, 30 ],   // hairpin
			[ - 86.25, 6, 11, 33 ],
			[ - 50, 10, 30, 38 ],
			[ - 10, 26, 30, 45 ],
			[ 83.75, 30, 10, 57 ],   // big dip, then a hairpin without a guard rail
			[ 83.75, 54, 10, 60.5 ],
			[ 43.75, 54, 18, 66 ],   // S-bend in the mint ice
			[ 27.5, 77, 18, 72 ],
			[ - 3.75, 77, 18, 77 ],
			[ - 20, 56, 18, 82 ],
			[ - 38, 57, 8, 85 ],   // bus stop chicane: quickly out and back in
			[ - 45, 66, 8, 86.5 ],
			[ - 60, 66, 8, 88 ],
			[ - 67, 59, 8, 89 ],
			[ - 86, 60, 10, 92 ],   // hairpin
			[ - 86, 84, 10, 95.5 ],
			[ - 50, 88, 25, 100 ],
			[ - 20, 104, 25, 107 ],
			[ 83.75, 108, 10, 147 ],   // steep wall, no guard rail at the top
			[ 83.75, 133, 10, 150 ],
			[ - 10, 130, 20, 157 ],   // second dip
			[ - 30, 151, 20, 162 ],
			[ - 83.75, 147, 11, 171 ],   // hairpin
			[ - 83.75, 173, 11, 175 ],
			[ - 43.75, 173, 17, 180 ],   // S-bend in the snow
			[ - 27.5, 194, 17, 185 ],
			[ 3.75, 194, 17, 190 ],
			[ 20, 173, 17, 195 ],
			[ 76.25, 173, 14, 205 ],
			[ 76.25, 217, 14, 212 ],
			[ 58, 217, 10, 212.5 ],    // donut area: level, hence two points of equal height
			[ 8, 217, 10, 212.5 ],
			[ - 62, 217, 16, 224 ],    // foresummit
			[ - 62, 252, 16, 226 ],
			[ 22, 258, 70, 205 ],      // long descent
			[ 135, 250, 15, 176 ],     // chicane, then a tight switchback in the valley
			[ 135, 287, 15, 179 ],
			[ - 62, 287, 0, 242 ],     // final climb to the summit
		],
		rails: [ 1, 2, 7, 8, 17, 18, 19, 20, 21, 22, 29, 30, 42 ],
		features: [
			{ type: 'ramp', leg: 1, at: 0.35, height: 1.8, length: 10 },
			{ type: 'dip', leg: 11, at: 0.4, height: 8, length: 60 },
			{ type: 'dip', leg: 27, at: 0.42, height: 9, length: 62 },
			{ type: 'hill', leg: 35, at: 0.5, height: 1.3, length: 16 },
			{ type: 'dip', leg: 39, at: 0.5, height: 6, length: 46 },
			{ type: 'hill', leg: 41, at: 0.45, height: 1.6, length: 20 },
		],
		chicanes: [
			{ leg: 1, at: 0.76, count: 3, spacing: 19, gap: 6 },
			{ leg: 25, at: 0.42, count: 3, spacing: 20, gap: 6.2 },
			{ leg: 42, at: 0.68, count: 3, spacing: 21, gap: 6.2 },   // at the end of the descent
		],
		widths: [
			{ leg: 1, at: 0.76, width: 13, length: 78 },     // room for the chicane
			{ leg: 11, at: 0.42, width: 6.4, length: 64 },   // bottleneck in the dip
			{ leg: 12, at: 0.5, width: 13, length: 54 },     // wide hairpin
			{ leg: 25, at: 0.42, width: 13.5, length: 84 },
			{ leg: 27, at: 0.42, width: 13, length: 70 },    // jump table after the second dip
			{ leg: 33, at: 0.5, width: 6.6, length: 74 },    // narrow S in the snow
			{ leg: 42, at: 0.68, width: 13.5, length: 90 },
			{ leg: 44, at: 0.84, width: 14, length: 90 },    // finish plateau
		],
		arenas: [ { leg: 38, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 } ],
		mountain: { height: 244, z0: - 40, z1: 290, side: [ 92, 150 ], back: [ 308, 380 ] },
	},
	pikespeak: {
		name: 'Pikes Peak',
		text: 'The race to the clouds: real course, real firs, hardly any guard rails',
		nature: true,
		medals: [ 212, 238, 280 ],
		open: true,
		width: 9.5,
		altitude: [ 2857, 4301 ],
		start: { leg: 1, at: 0.4 },
		splits: [ { leg: 55, at: 0.5 }, { leg: 105, at: 0.5 }, { leg: 141, at: 0.1 }, { leg: 174, at: 0.5 } ],   // 2 and 3: Glen Cove, Devil's Playground
		finish: { leg: 208, at: 0.3 },
		traps: [ { leg: 60, at: 0.05 }, { leg: 94, at: 0.6 }, { leg: 126, at: 0.5 }, { leg: 158, at: 0.5 } ],   // speed cameras
		// From the GPX track of the real hill climb, see tools/gpx2track.mjs. Start and finish extended by hand.
		corners: [
			[ 38, 8, 0, 0 ], [ - 28.3, 2.9, 26.6, 0.8 ], [ - 37.2, 2.7, 24.7, 1 ], [ - 59.6, - 5.9, 50, 1.9 ], [ - 77.6, - 16.6, 13.1, 2.6 ], [ - 81, - 21.5, 18.3, 2.7 ],
			[ - 82.7, - 27.3, 23.3, 2.8 ], [ - 83.6, - 45.2, 28.7, 3 ], [ - 81.4, - 53.9, 48.4, 3.1 ], [ - 71.4, - 75.7, 45.2, 3 ], [ - 69.4, - 87.5, 20.2, 3 ], [ - 71.5, - 96.2, 30.6, 3.1 ],
			[ - 79, - 109.2, 46.2, 3.3 ], [ - 87.3, - 117.7, 33.4, 3.5 ], [ - 98, - 123, 21.2, 3.8 ], [ - 106.9, - 123.6, 40.2, 4 ], [ - 133.6, - 119.5, 17, 4.7 ], [ - 139.5, - 120.5, 12.1, 4.9 ],
			[ - 144.2, - 124.1, 12.6, 5 ], [ - 147, - 129.4, 16, 5.2 ], [ - 148.1, - 138.3, 23.8, 5.4 ], [ - 142, - 164.5, 29.8, 6.3 ], [ - 143.8, - 176.3, 50, 6.6 ], [ - 151.2, - 195.9, 50, 7.2 ],
			[ - 162.9, - 209.6, 50, 7.5 ], [ - 171, - 225.6, 39.5, 7.6 ], [ - 176.6, - 232.5, 19.7, 7.6 ], [ - 184.6, - 236.5, 43.5, 7.5 ], [ - 204.9, - 242, 50, 7.5 ], [ - 225.9, - 253.4, 42, 7.8 ],
			[ - 243.8, - 255, 25.9, 8.1 ], [ - 249.5, - 256.9, 11.9, 8.3 ], [ - 255.8, - 263.1, 16.2, 8.6 ], [ - 260.6, - 280.4, 36.3, 9.3 ], [ - 264.9, - 288.2, 14.4, 9.7 ], [ - 272.7, - 292.3, 18.5, 10.2 ],
			[ - 290.7, - 293, 15.4, 11.1 ], [ - 298.1, - 297.8, 11.3, 11.5 ], [ - 300.9, - 303, 24, 11.9 ], [ - 305.6, - 320.4, 22.6, 13 ], [ - 310.9, - 327.5, 14.3, 13.7 ], [ - 319.2, - 330.6, 22.9, 14.4 ],
			[ - 343.1, - 330.3, 21, 16.3 ], [ - 351.4, - 333.7, 28.9, 17 ], [ - 358.3, - 339.4, 34.9, 17.7 ], [ - 365.5, - 349, 50, 18.6 ], [ - 373.1, - 365.3, 50, 19.9 ], [ - 376.2, - 376.9, 50, 20.8 ],
			[ - 377.9, - 394.8, 26, 22.3 ], [ - 381.5, - 402.9, 13.6, 23.1 ], [ - 389.1, - 407.5, 24.9, 24 ], [ - 409.5, - 411.8, 12.7, 26.3 ], [ - 414.2, - 415.4, 18.3, 27 ], [ - 417.7, - 420.3, 15.2, 27.6 ],
			[ - 420.4, - 431.9, 39, 29 ], [ - 419.1, - 455.9, 50, 31.5 ], [ - 419.9, - 464.8, 25.4, 32.4 ], [ - 424.9, - 475.7, 29.5, 33.6 ], [ - 433.6, - 483.9, 43.5, 34.8 ], [ - 446.8, - 491, 50, 36.1 ],
			[ - 483, - 505.3, 50, 39.4 ], [ - 491.8, - 507.5, 31.7, 40.2 ], [ - 500.7, - 507.3, 22.1, 40.9 ], [ - 508.9, - 503.8, 28, 41.7 ], [ - 529.4, - 486.3, 50, 44.2 ], [ - 550.3, - 474.4, 50, 46.9 ],
			[ - 570, - 456.1, 17.2, 50.5 ], [ - 575.4, - 453.7, 13.5, 51.4 ], [ - 581.4, - 453.7, 13.3, 52.2 ], [ - 586.8, - 456.1, 17.7, 53.1 ], [ - 602.3, - 470.2, 50, 56 ], [ - 624.8, - 485.2, 49.3, 59.4 ],
			[ - 634.3, - 496.6, 17.7, 61.1 ], [ - 636.3, - 505.3, 14.2, 62.1 ], [ - 635.2, - 511.2, 16.4, 62.7 ], [ - 630.7, - 518.9, 46.4, 63.7 ], [ - 621, - 530.3, 27.8, 65.4 ], [ - 617.5, - 538.5, 13.8, 66.4 ],
			[ - 619.1, - 547.1, 8.4, 67.5 ], [ - 623.5, - 551.1, 10.5, 68.3 ], [ - 629.3, - 552.3, 12.8, 69.1 ], [ - 635.1, - 550.9, 18.5, 69.9 ], [ - 653, - 540.2, 12.4, 73 ], [ - 659, - 539.7, 13.8, 73.9 ],
			[ - 664.6, - 541.6, 15.2, 74.8 ], [ - 683.1, - 556.8, 50, 78.2 ], [ - 711.3, - 573.8, 50, 82.5 ], [ - 721.7, - 584.6, 50, 84.3 ], [ - 735.9, - 603.9, 29.9, 87.6 ], [ - 743, - 609.3, 15, 89 ],
			[ - 748.8, - 611, 17.7, 89.9 ], [ - 754.7, - 610.7, 21, 90.9 ], [ - 777.5, - 603.2, 50, 94.8 ], [ - 824.4, - 593.3, 50, 101.1 ], [ - 866.4, - 590.7, 49, 106 ], [ - 875.3, - 591.7, 18.3, 107.3 ],
			[ - 880.7, - 594.1, 18.1, 108.1 ], [ - 885.1, - 598.2, 19.3, 109.1 ], [ - 892.8, - 611, 36.2, 111.6 ], [ - 899, - 617.4, 23.4, 113.3 ], [ - 918, - 626.2, 50, 117.4 ], [ - 933, - 636.2, 28.1, 120.8 ],
			[ - 941.6, - 638.6, 22.7, 122.5 ], [ - 953.5, - 637.5, 50, 124.4 ], [ - 987.8, - 626.6, 50, 129 ], [ - 1008.6, - 623.4, 50, 131.2 ], [ - 1032.4, - 625, 50, 133.9 ], [ - 1060.2, - 636, 13.4, 138.1 ],
			[ - 1068.8, - 633.9, 13.1, 139.4 ], [ - 1074.6, - 627.2, 36.4, 140.8 ], [ - 1091.2, - 595.3, 32.3, 145.8 ], [ - 1093.1, - 586.6, 11.6, 146.8 ], [ - 1091.5, - 580.9, 12.5, 147.5 ], [ - 1087.6, - 576.4, 15.2, 148.2 ],
			[ - 1082.3, - 573.6, 15.9, 148.8 ], [ - 1052.6, - 569.8, 50, 152.2 ], [ - 1035.9, - 563.4, 32.4, 154.6 ], [ - 1028.6, - 558.2, 36.9, 156 ], [ - 1022.7, - 551.4, 14.4, 157.6 ], [ - 1020.9, - 545.8, 10.6, 158.7 ],
			[ - 1022, - 540, 9.9, 159.8 ], [ - 1026.1, - 535.7, 10.4, 161 ], [ - 1031.8, - 534, 15, 162.2 ], [ - 1052.7, - 535.9, 50, 166.1 ], [ - 1064.6, - 535.4, 50, 168.1 ], [ - 1103.2, - 529.5, 50, 174.1 ],
			[ - 1117.5, - 525.2, 34.1, 176.6 ], [ - 1125.2, - 520.5, 50, 178.2 ], [ - 1152.9, - 497.5, 40.7, 184.8 ], [ - 1158.4, - 490.4, 36.7, 186.4 ], [ - 1167.2, - 471.4, 19.4, 190.5 ], [ - 1171.1, - 466.9, 13.4, 191.8 ],
			[ - 1176.5, - 464.5, 11.2, 193.1 ], [ - 1182.4, - 464.9, 13.6, 194.5 ], [ - 1187.7, - 467.6, 19.2, 195.9 ], [ - 1209.1, - 488.6, 45.5, 203.4 ], [ - 1215.3, - 498.9, 50, 206.4 ], [ - 1226, - 526.8, 18.8, 213.3 ],
			[ - 1229.7, - 531.5, 18.2, 214.6 ], [ - 1234.6, - 534.9, 11.7, 215.8 ], [ - 1246.4, - 536.2, 35.3, 218.2 ], [ - 1296.3, - 525.8, 50, 225.3 ], [ - 1311.2, - 524.2, 50, 226.3 ], [ - 1329, - 526.5, 50, 227.1 ],
			[ - 1360.6, - 536, 50, 227.7 ], [ - 1372.6, - 537, 34, 227.8 ], [ - 1381.4, - 535.5, 33.2, 227.8 ], [ - 1392.3, - 530.5, 47, 227.8 ], [ - 1401.7, - 523.1, 44.5, 227.7 ], [ - 1407.5, - 516.2, 50, 227.6 ],
			[ - 1412.1, - 508.5, 48.3, 227.4 ], [ - 1416.3, - 497.3, 50, 227.2 ], [ - 1423.2, - 455.9, 21.4, 226.8 ], [ - 1428, - 448.4, 18.4, 226.9 ], [ - 1435.6, - 443.7, 21.3, 227.1 ], [ - 1444.4, - 442.3, 36.5, 227.5 ],
			[ - 1453.4, - 443, 49.8, 228 ], [ - 1497, - 454.2, 50, 231.4 ], [ - 1511.9, - 454.8, 25.9, 232.6 ], [ - 1520.5, - 452.2, 29.5, 233.3 ], [ - 1528, - 447.3, 29.5, 233.9 ], [ - 1543.5, - 429, 50, 235.2 ],
			[ - 1550.2, - 423.1, 20.2, 235.6 ], [ - 1561.5, - 419.6, 20.8, 236 ], [ - 1573.1, - 422.3, 39.4, 236.4 ], [ - 1601.6, - 438.7, 20.9, 237.1 ], [ - 1610.5, - 439.7, 19.5, 237.3 ], [ - 1619, - 436.9, 19.1, 237.5 ],
			[ - 1627.7, - 428.7, 39.7, 237.7 ], [ - 1635.2, - 415.8, 50, 237.9 ], [ - 1639.2, - 404.5, 43.6, 238 ], [ - 1640.2, - 392.6, 28.6, 238.1 ], [ - 1638.3, - 383.8, 31.2, 238.2 ], [ - 1632.6, - 373.2, 44, 238.2 ],
			[ - 1606.1, - 344.7, 50, 238.3 ], [ - 1598.1, - 332.1, 26.3, 238.6 ], [ - 1596.1, - 323.3, 33.9, 238.9 ], [ - 1596.2, - 314.4, 32.1, 239.4 ], [ - 1602.1, - 294.3, 21, 240.7 ], [ - 1607.8, - 287.4, 13.3, 241.5 ],
			[ - 1616.3, - 285.1, 12.1, 242.3 ], [ - 1624.5, - 288.6, 29, 243.2 ], [ - 1642.8, - 303.9, 16.9, 245.8 ], [ - 1651.6, - 305.7, 14.4, 246.8 ], [ - 1659.8, - 302.4, 16.6, 247.7 ], [ - 1669.3, - 290.9, 46.3, 249.3 ],
			[ - 1674.9, - 277.1, 17.8, 250.9 ], [ - 1674.1, - 268.2, 31.4, 251.8 ], [ - 1667.8, - 251.4, 18.6, 253.6 ], [ - 1668.6, - 242.6, 14.4, 254.4 ], [ - 1674.1, - 235.6, 18.8, 255.3 ], [ - 1682.2, - 231.6, 32.8, 256.2 ],
			[ - 1708.7, - 226.4, 50, 258.9 ], [ - 1739.6, - 215.1, 50, 262.4 ], [ - 1823.6, - 216.5, 50, 272.2 ], [ - 1835.3, - 214.4, 22.6, 273.7 ], [ - 1843, - 209.7, 21.5, 274.8 ], [ - 1848.2, - 202.5, 26.1, 275.9 ],
			[ - 1851.7, - 191, 50, 277.4 ], [ - 1858.8, - 146.6, 31.1, 284.1 ], [ - 1857.8, - 137.7, 10.6, 285.6 ], [ - 1851.1, - 132.1, 9.6, 287.2 ], [ - 1842.4, - 133.2, 10.2, 288.9 ], [ - 1823.9, - 156.6, 13, 293.9 ],
			[ - 1815.5, - 159, 8, 295.3 ], [ - 1810, - 156.6, 10.1, 296.2 ], [ - 1806.6, - 151.8, 8.8, 297 ], [ - 1806.8, - 136.9, 48, 298.9 ], [ - 1802, - 78, 0, 300 ],
		],
		rails: [ 16, 17, 18, 39, 51, 52, 53, 66, 67, 68, 71, 72, 76, 77, 78, 79, 80, 81, 107, 116, 117, 118, 119, 120, 121, 165, 166, 177, 178, 179, 182, 183, 184, 203, 204, 205 ],
		features: [
			{ type: 'ramp', leg: 60, at: 0.5, height: 1.5, length: 10 },
			{ type: 'hill', leg: 93, at: 0.5, height: 1.4, length: 18 },
			{ type: 'ramp', leg: 125, at: 0.45, height: 1.5, length: 10 },
			{ type: 'dip', leg: 141, at: 0.5, height: 5, length: 46 },
			{ type: 'ramp', leg: 152, at: 0.4, height: 1.6, length: 10 },
			{ type: 'hill', leg: 199, at: 0.5, height: 1.3, length: 18 },
		],
		chicanes: [ { leg: 194, at: 0.55, count: 3, spacing: 20, gap: 6.2 } ],
		widths: [
			{ leg: 141, at: 0.5, width: 6.8, length: 50 },   // bottleneck in the dip
			{ leg: 194, at: 0.55, width: 13.5, length: 84 },
			{ leg: 208, at: 0.6, width: 14, length: 60 },    // summit plateau
		],
		mountain: { height: 300, follow: [ 70, 190 ] },
	},
	zuckerbrezel: {
		name: 'Sugar Pretzel',
		text: 'A figure eight with a bridge: first under it, then over it',
		medals: [ 39.5, 43, 49 ],
		width: 11,
		start: { leg: 0, at: 0.17 },
		traps: [ { leg: 0, at: 0.88 } ],
		corners: [
			[ 66, 44, 20, 0 ],       // under the bridge, then up the right-hand loop
			[ 116, 40, 16, 1.6 ],
			[ 122, - 40, 18, 5.4 ],
			[ 66, - 44, 18, 7 ],     // at the top: bridge
			[ - 66, 44, 20, 7 ],
			[ - 122, 40, 16, 5.4 ],  // down the left-hand loop
			[ - 116, - 40, 16, 1.4 ],
			[ - 66, - 44, 18, 0 ],
		],
		features: [
			{ type: 'ramp', leg: 6, at: 0.5, height: 1.7, length: 10 },
			{ type: 'hill', leg: 2, at: 0.5, height: 1.2, length: 18 },
		],
		bridge: { leg: 4, at: 0.5, length: 46 },
		pretzel: [ 88, 0 ],
	},
	kringelschule: {
		name: 'Donut School',
		text: 'Short practice lap with three donut areas: small, medium, huge',
		medals: [ 22.5, 24.5, 28 ],
		practice: true,
		width: 10,
		start: { leg: 0, at: 0.14 },
		corners: [
			[ 124, 0, 13 ],
			[ 62, 108, 13 ],
			[ 0, 0, 13 ],
		],
		features: [],
		arenas: [
			{ leg: 0, at: 0.66, width: 25, length: 44, rock: 1.5, outer: 10, icing: 'lime' },
			{ leg: 1, at: 0.5, width: 35, length: 56, rock: 3, outer: 15 },
			{ leg: 2, at: 0.5, width: 47, length: 74, rock: 5.5, outer: 21, ease: 18, icing: 'blue' },
		],
	},
};

const STEP = 1;
const wrap = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

export function buildTrack( def ) {

	const n = def.corners.length;
	const half = def.width / 2, open = !! def.open;

	// 1. Round the corners
	const C = def.corners.map( ( [ x, z, r, h = 0 ], i ) => {

		if ( open && ( i === 0 || i === n - 1 ) ) {

			const [ ax, az ] = def.corners[ i ? i - 1 : 0 ], [ bx, bz ] = def.corners[ i || 1 ];
			const yaw = Math.atan2( bx - ax, bz - az );
			return { x, z, r: 0, h, inYaw: yaw, outYaw: yaw, turn: 0, cut: 0 };

		}

		const [ px, pz ] = def.corners[ ( i + n - 1 ) % n ];
		const [ qx, qz ] = def.corners[ ( i + 1 ) % n ];
		const inYaw = Math.atan2( x - px, z - pz ), outYaw = Math.atan2( qx - x, qz - z );
		const turn = wrap( outYaw - inYaw );
		return { x, z, r, h, inYaw, outYaw, turn, cut: r * Math.tan( Math.abs( turn ) / 2 ) };

	} );

	// 2. Chain straights and arcs together
	const pieces = [], legs = [], arcs = [], knots = [];
	let s = 0;

	C.forEach( ( c, i ) => {

		if ( open && i === 0 ) { legs.push( { s: 0, len: 0 } ); arcs.push( [ 0, 0 ] ); knots.push( [ 0, c.h ] ); return; }
		const p = C[ ( i + n - 1 ) % n ];
		const len = Math.hypot( c.x - p.x, c.z - p.z ) - p.cut - c.cut;
		if ( len < - 0.01 ) throw new Error( `Straight ${ i } is too short for the radii` );

		const sin = Math.sin( c.inYaw ), cos = Math.cos( c.inYaw );
		legs.push( { s, len } );
		pieces.push( { s, len, x: p.x + sin * p.cut, z: p.z + cos * p.cut, yaw: c.inYaw, k: 0 } );
		s += len;

		const arc = c.r * Math.abs( c.turn );
		arcs.push( [ s, s + arc ] );
		knots.push( [ s + arc / 2, c.h ] );
		if ( ! arc ) return;
		pieces.push( { s, len: arc, x: c.x - sin * c.cut, z: c.z - cos * c.cut, yaw: c.inYaw, k: Math.sign( c.turn ) / c.r } );
		s += arc;

	} );

	const length = s;
	const onLeg = ( { leg, at } ) => legs[ leg ].s + legs[ leg ].len * at;

	const features = def.features.map( ( f ) => {

		const c = onLeg( f );
		return f.type === 'ramp' ? { ...f, s0: c - f.length, s1: c } : { ...f, s0: c - f.length / 2, s1: c + f.length / 2 };

	} );

	// Base height: monotone cubic curve through the corner heights, without overshoot
	const rise = knots.some( ( k ) => k[ 1 ] !== 0 );
	if ( ! open ) { const [ a, b ] = [ knots[ 0 ], knots[ n - 1 ] ]; knots.unshift( [ b[ 0 ] - length, b[ 1 ] ] ); knots.push( [ a[ 0 ] + length, a[ 1 ] ] ); }
	const sec = knots.slice( 1 ).map( ( k, i ) => ( k[ 1 ] - knots[ i ][ 1 ] ) / ( k[ 0 ] - knots[ i ][ 0 ] ) );
	const tan = knots.map( ( _, i ) => {

		const a = sec[ i - 1 ] ?? sec[ i ], b = sec[ i ] ?? a;
		return a * b <= 0 ? 0 : 2 * a * b / ( a + b );

	} );

	const dips = features.filter( ( f ) => f.type === 'dip' ), bumps = features.filter( ( f ) => f.type !== 'dip' );

	function base( s ) {   // [ height, slope ] including dips

		const r = grade( s );
		for ( const f of dips ) if ( s > f.s0 && s < f.s1 ) {

			const l = f.s1 - f.s0, a = ( s - f.s0 ) / l * Math.PI * 2;
			r[ 0 ] -= f.height * ( 1 - Math.cos( a ) ) / 2;
			r[ 1 ] -= f.height * Math.PI / l * Math.sin( a );

		}

		return r;

	}

	function grade( s ) {

		if ( ! rise ) return [ 0, 0 ];
		let i = 0;
		for ( let hi = knots.length - 2; i < hi; ) { const m = ( i + hi ) >> 1; if ( knots[ m + 1 ][ 0 ] < s ) i = m + 1; else hi = m; }
		const [ s0, h0 ] = knots[ i ], [ s1, h1 ] = knots[ i + 1 ], l = s1 - s0, u = Math.min( 1, Math.max( 0, ( s - s0 ) / l ) );
		const a = tan[ i ] * l, b = tan[ i + 1 ] * l, d = h0 - h1;
		return [
			h0 + a * u + ( - 3 * d - 2 * a - b ) * u * u + ( 2 * d + a + b ) * u ** 3,
			( a + 2 * ( - 3 * d - 2 * a - b ) * u + 3 * ( 2 * d + a + b ) * u * u ) / l,
		];

	}

	function heightAt( s ) {

		let y = base( s )[ 0 ];
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const u = ( s - f.s0 ) / ( f.s1 - f.s0 );
			y += f.height * ( f.type === 'ramp' ? u ** 1.6 : ( 1 - Math.cos( u * Math.PI * 2 ) ) / 2 );

		}

		return y;

	}

	function slopeAt( s ) {   // exact derivative, so that ramp edges stay clean

		let k = base( s )[ 1 ];
		for ( const f of bumps ) {

			if ( s < f.s0 || s > f.s1 ) continue;
			const l = f.s1 - f.s0, u = ( s - f.s0 ) / l;
			k += f.height / l * ( f.type === 'ramp' ? 1.6 * u ** 0.6 : Math.PI * Math.sin( u * Math.PI * 2 ) );

		}

		return k;

	}

	function at( s ) {

		s = open ? Math.min( length, Math.max( 0, s ) ) : ( ( s % length ) + length ) % length;
		let i = 0;
		for ( let hi = pieces.length - 1; i < hi; ) { const m = ( i + hi + 1 ) >> 1; if ( pieces[ m ].s <= s ) i = m; else hi = m - 1; }
		const p = pieces[ i ];
		const d = s - p.s, y = heightAt( s ), b = base( s )[ 0 ];
		if ( p.k === 0 ) return { s, b, x: p.x + Math.sin( p.yaw ) * d, y, z: p.z + Math.cos( p.yaw ) * d, yaw: p.yaw, k: 0 };
		const yaw = p.yaw + p.k * d;
		return { s, b, x: p.x + ( Math.cos( p.yaw ) - Math.cos( yaw ) ) / p.k, y, z: p.z + ( Math.sin( yaw ) - Math.sin( p.yaw ) ) / p.k, yaw, k: p.k };

	}

	// Half the road width at position s
	const widths = [ ...( def.widths || [] ), ...( def.arenas || [] ) ].map( ( w ) => ( { d: ( w.width - def.width ) / 2, c: onLeg( w ), l: w.length / 2, ease: w.ease || 14 } ) );
	function halfAt( s ) {

		let h = half;
		for ( const w of widths ) {

			const u = Math.min( 1, Math.max( 0, ( w.l - Math.abs( s - w.c ) ) / Math.min( w.ease, w.l ) ) );
			h += w.d * u * u * ( 3 - 2 * u );

		}

		return h;

	}

	// 3. Sampling. Twice at ramp edges, to create a real edge.
	const stops = [];
	const count = Math.round( length / STEP );
	for ( let i = 0; i < count + open; i ++ ) stops.push( i * length / count );
	for ( const f of features ) if ( f.type === 'ramp' ) stops.push( f.s1 - 0.001, f.s1 + 0.02 );
	stops.sort( ( a, b ) => a - b );
	const samples = stops.map( ( s ) => Object.assign( at( s ), { h: halfAt( s ) } ) );

	// Nearest point on the centre line. hint = last index: only search nearby,
	// so that hairpins do not make you jump to the neighbouring lane.
	function locate( x, z, hint = - 1 ) {

		const N = samples.length;
		let best = 0, bd = Infinity;
		const from = hint < 0 ? 0 : hint - 12, to = hint < 0 ? N : hint + 13;
		for ( let j = from; j < to; j ++ ) {

			if ( open && ( j < 0 || j >= N ) ) continue;
			const i = ( j + N ) % N, p = samples[ i ];
			const d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
			if ( d < bd ) { bd = d; best = i; }

		}

		const p = samples[ best ];
		const dx = x - p.x, dz = z - p.z;
		const along = dx * Math.sin( p.yaw ) + dz * Math.cos( p.yaw );
		const side = - dx * Math.cos( p.yaw ) + dz * Math.sin( p.yaw );   // right is positive
		const s = open ? Math.min( length, Math.max( 0, p.s + along ) ) : ( p.s + along + length ) % length;
		return { index: best, s, side, half: halfAt( s ), y: heightAt( s ), yaw: p.yaw, slope: slopeAt( s ), road: true };

	}

	// Sample at a position s, as a hint for locate: at bridges two lie on top of each other
	const indexAt = ( s ) => { const i = samples.findIndex( ( p ) => p.s >= s ); return i < 0 ? samples.length - 1 : i; };

	// 4. Terrain: at road height next to the road, the mountain shape further away. Between
	// two switchbacks this naturally creates a wall or a slope.
	const smooth = ( a, b, v ) => { const u = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return u * u * ( 3 - 2 * u ); };
	const GROUND = - 0.3, SHOULDER = 2.8, GROUP = 24;

	// Mountain along the track: rough course every 20 m, plus one box per section
	const follow = def.mountain?.follow, spine = [], boxes = [];
	if ( follow ) {

		for ( let i = 0; i < samples.length; i += 20 ) {

			const l = samples.slice( Math.max( 0, i - 60 ), i + 61 ), avg = ( k ) => l.reduce( ( a, p ) => a + p[ k ], 0 ) / l.length;
			const a = l[ 0 ], b = l.at( - 1 ), yaw = Math.atan2( b.x - a.x, b.z - a.z );
			// tilt: the slope is on the left at times, on the right at others
			spine.push( { x: avg( 'x' ), z: avg( 'z' ), b: avg( 'b' ), sin: Math.sin( yaw ), cos: Math.cos( yaw ), tilt: Math.sin( i / 170 ) } );

		}

		for ( let g = 0; g < samples.length; g += GROUP ) {

			const l = samples.slice( g, g + GROUP ), xs = l.map( ( p ) => p.x ), zs = l.map( ( p ) => p.z );
			boxes.push( [ Math.min( ...xs ), Math.max( ...xs ), Math.min( ...zs ), Math.max( ...zs ) ] );

		}

	}

	const apart = ( [ x0, x1, z0, z1 ], x, z ) => Math.hypot( Math.max( x0 - x, 0, x - x1 ), Math.max( z0 - z, 0, z - z1 ) );

	function ridge( x, z, bump ) {

		let w = 0, h = 0, t = 0, near = Infinity;
		for ( const p of spine ) {

			const dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz, k = 1 / ( d + 500 ) ** 2;
			w += k; h += p.b * k; near = Math.min( near, d );
			t += ( dz * p.sin - dx * p.cos ) * p.tilt * k;

		}

		h /= w;
		const slant = Math.max( - 40, Math.min( 40, t / w * 1.1 ) );
		return GROUND + Math.max( 0, h + ( slant + bump ) * Math.min( 1, h / 30 ) ) * ( 1 - smooth( ...follow, Math.sqrt( near ) + bump * 3 ) );

	}

	function mountain( x, z ) {

		const m = def.mountain;
		if ( ! m ) return GROUND;
		const bump = Math.sin( x * 0.09 + z * 0.05 ) * 2.2 + Math.sin( z * 0.13 - x * 0.04 ) * 1.8;
		if ( follow ) return ridge( x, z, bump );
		const f = Math.min( 1, Math.max( 0, ( z - m.z0 ) / ( m.z1 - m.z0 ) ) );
		const k = ( 1 - smooth( ...m.side, Math.abs( x ) + bump * 2 ) ) * ( 1 - smooth( ...m.back, z + bump * 2 ) );
		return GROUND + ( m.height * f + bump * Math.min( 1, f * 6 ) ) * k;

	}

	function terrain( x, z ) {   // [ height, distance to the road edge ]

		if ( ! def.mountain ) return [ GROUND, 99 ];
		let w = 1 / 216, h = mountain( x, z ) * w, near = Infinity;
		for ( let g = 0; g < samples.length; g += GROUP ) {

			if ( follow && apart( boxes[ g / GROUP ], x, z ) > 70 ) continue;   // does not count any more this far away
			let bd = Infinity, best = null, at = 0;
			for ( let i = g, e = Math.min( g + GROUP, samples.length ); i < e; i ++ ) {

				const p = samples[ i ], d = ( p.x - x ) ** 2 + ( p.z - z ) ** 2;
				if ( d < bd ) { bd = d; best = p; at = i; }

			}

			// Only count genuine nearest points, not the end of a section
			// whose neighbouring section is closer
			const q = samples[ at === g ? g - 1 : at + 1 ];
			if ( q && ( at === g || at === g + GROUP - 1 ) && ( q.x - x ) ** 2 + ( q.z - z ) ** 2 < bd ) continue;

			const dist = Math.sqrt( bd ), d = Math.max( 0.02, dist - best.h - SHOULDER ), k = 1 / d ** 3;
			const along = ( x - best.x ) * Math.sin( best.yaw ) + ( z - best.z ) * Math.cos( best.yaw );
			h += ( base( Math.min( length, Math.max( 0, best.s + Math.max( - 1, Math.min( 1, along ) ) ) ) )[ 0 ] - 0.06 ) * k;
			w += k;
			near = Math.min( near, dist - best.h );

		}

		return [ h / w, near ];

	}

	// Ground for the physics: road or terrain. yaw/slope = direction and
	// strength of the steepest ascent.
	function ground( x, z, hint ) {

		const g = locate( x, z, hint );
		g.roadY = g.y; g.roadYaw = g.yaw;
		if ( ! def.mountain || Math.abs( g.side ) <= g.half + 0.4 ) return g;
		const e = 0.3, y = terrain( x, z )[ 0 ];
		const gx = ( terrain( x + e, z )[ 0 ] - terrain( x - e, z )[ 0 ] ) / ( 2 * e ), gz = ( terrain( x, z + e )[ 0 ] - terrain( x, z - e )[ 0 ] ) / ( 2 * e );
		return Object.assign( g, { road: false, y, yaw: Math.atan2( gx, gz ), slope: Math.min( 4, Math.hypot( gx, gz ) ) } );

	}

	const arenas = ( def.arenas || [] ).map( ( a ) => {

		const s = onLeg( a ), { x, y, z } = at( s );
		return { s, s0: s - a.length / 2, s1: s + a.length / 2, x, y, z, rock: a.rock || 0, outer: a.outer, icing: a.icing || 'pink' };

	} );

	const bridge = def.bridge ? { s0: onLeg( def.bridge ) - def.bridge.length / 2, s1: onLeg( def.bridge ) + def.bridge.length / 2 } : null;

	// Chicane blocks
	const blocks = [], zones = [];
	for ( const c of def.chicanes || [] ) {

		const mid = onLeg( c ), reach = ( c.count - 1 ) / 2 * c.spacing;
		zones.push( [ mid - reach - 9, mid + reach + 9 ] );
		for ( let i = 0; i < c.count; i ++ ) {

			const s = mid - reach + i * c.spacing, p = at( s ), h = halfAt( s ), side = i % 2 ? - 1 : 1, w = h * 2 - c.gap;
			const [ x, z ] = offset( p, side * ( h - w / 2 ) );
			blocks.push( { s, side, w, x, z, y: p.y, yaw: p.yaw, pass: - side * ( h - c.gap / 2 ) } );

		}

	}

	const traps = ( def.traps || [] ).map( ( t ) => { const s = onLeg( t ); return { s, h: halfAt( s ), ...at( s ) }; } );

	// Guard rails: everywhere on circuits, on hill climbs only at the listed corners and at the finish
	const finishS = open ? onLeg( def.finish ) : null;
	function hasWall( p, side ) {

		if ( ! open ) return true;
		if ( p.s > finishS - 4 || p.s < 6 || arenas.some( ( a ) => p.s > a.s0 - 3 && p.s < a.s1 + 3 ) || zones.some( ( z ) => p.s > z[ 0 ] && p.s < z[ 1 ] ) ) return true;
		return def.rails.some( ( i ) => side === ( C[ i ].turn > 0 ? 1 : - 1 ) && p.s > arcs[ i ][ 0 ] - 9 && p.s < arcs[ i ][ 1 ] + 7 );

	}

	return {
		def, open, name: def.name, half, length, samples, features, at, heightAt, locate, indexAt, ground, terrain, hasWall, halfAt, blocks, traps, arenas, bridge,
		startS: onLeg( def.start ), finishS, splits: ( def.splits || [] ).map( onLeg ),
	};

}

// Point beside the centre line, right is positive
export const offset = ( p, d ) => [ p.x - Math.cos( p.yaw ) * d, p.z + Math.sin( p.yaw ) * d ];
