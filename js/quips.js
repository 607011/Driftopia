// The loose tongue of the Candy Buggy: snappy remarks on the driving and on what goes on around the car, in the chase
// and in the Gymkhana. In races it reads the pace notes (notes.js) and only talks in between (CoDriver). Fed with what Style and Hunt report (hear),
// looks out of the window itself for the rest (watch). Shown on a screen in the cockpit (cockpit.js). Without graphics.

export const QUIPS = {
	stay: 3.2,        // s on the screen
	least: 1.3,       // s until something less important than the one before may take over
	calm: 7,          // s without a word until it comments on what it sees
	again: 25,        // s until the same sight is worth another word
	letters: 10,      // per line, there are three lines
	long: 2,          // s a sight has to last
	race: { stay: 2, least: 0.9, fresh: 1.5, photo: 4, near: [ 1.1, 12 ], weave: 2.4, stuck: 0.8, again: 4 },   // s a remark stays in a race, s that a note leaves it, s it may wait for its turn, s the one about a photo may, a note is pressing so close: s, m at least, times as far before a chicane, s at a standstill against a block, s until the next word about blocks
};

// By what happened: how important (0 to 3), then the remarks, a slash is a new line
const SAY = {
	// Style, by the kind of event
	crash: [ 1, 'THAT WAS/SOLID.', 'I HAVE/FEELINGS,/YOU KNOW', 'PAINT IS/EXPENSIVE', 'OUCH. MY/GOOD/SIDE', 'BRAKES:/MIDDLE/PEDAL' ],
	// In a race only, at the blocks of a chicane: run into, brushed, stuck
	chicane: [ 2, 'IT DID/NOT MOVE.', 'I DID SAY/CHICANE', 'AROUND!/NOT/THROUGH!', 'BLOCK: 1/US: 0', 'IT HAS/ARROWS,/YOU KNOW', 'WHO PUT A/WALL IN/THE ROAD?' ],
	brushed: [ 1, 'BREATHE/IN!', 'WE ARE/WIDER THAN/THAT', 'ICING ON/MY DOORS', 'THAT WAS/MY MIRROR' ],
	stuck: [ 2, 'STUCK?/TRY/REVERSE', 'PUSHING/WILL NOT/HELP', 'SHALL I/CALL/SOMEONE?', 'WE LIVE/HERE NOW' ],
	scrape: [ 0, 'SCRATCHY', 'THAT WALL/LIKES YOU', 'FREE/PEELING' ],
	lost: [ 0, 'THERE GOES/THE COMBO', 'WE HAD/A COMBO.', 'ALL THAT/WORK...' ],
	donutEnd: [ 1, 'I AM/DIZZY', 'ROUND AND/ROUND AND/WHY?', 'GLAZED OR/FILLED?', 'NEXT TIME/A STRAIGHT/LINE?' ],
	trap: [ 2, 'HOPE U/SMILED', 'NICE CAR', 'SMILE!', 'SAY/CHEESE-/CAKE!', 'MY HAIR/WAS A/MESS', 'MY BAD/SIDE,/THANKS', 'ONE FOR/THE ALBUM' ],
	limbo: [ 2, 'MIND/MY ROOF!', 'HOW LOW/CAN WE/GO?', 'TRUCKERS/HATE US' ],
	goal: [ 3, 'GOAL! AND/NO HANDS', 'SIGN ME/UP, COACH' ],
	gatecrash: [ 2, 'IT SAID/PULL', 'WE HAVE/A KEY,/YOU KNOW' ],
	fall: [ 3, 'THAT WAS/NOT THE/ROAD', 'GRAVITY:/1, US: 0', 'MIND THE/EDGE. OH.', 'I SAID/BRAKE!', 'NICE VIEW/ON THE/WAY DOWN' ],
	splash: [ 3, 'I AM NOT/A BOAT', 'BLUB BLUB', 'MY SEATS/ARE/SOAKED' ],
	respawn: [ 3, 'AS GOOD/AS NEW!', 'TAKE TWO!', 'WE NEVER/SPEAK/OF THIS', 'AGAIN,/WITH/ROAD', 'WHO PAYS/FOR THE/CRANE?' ],
	dash: [ 0, 'TICKLISH!', 'FIZZY/FEET' ],
	shades: [ 2, 'NOW WE/ARE BOTH/COOL' ],
	biscuit: [ 2, 'CRUMBS ON/MY SEATS!', 'SHARE?', 'BUTTERY' ],
	// Style, by the name of the reward
	'Drift': [ 0, 'WAS THAT/ON/PURPOSE?', 'CUTE.', 'A SLIDE./BARELY.', 'OOPS?', 'WARMING/UP?' ],
	'Juicy Drift': [ 0, 'NOT BAD./FOR YOU.', 'TASTY', 'EXTRA/JUICY', 'MORE/PULP!' ],
	'Powerslide': [ 1, 'SHOW-OFF', 'MY TYRES/SEND A/BILL', 'SIDEWAYS/IS A WAY', 'SMELLS/LIKE/CARAMEL' ],
	'Sugar Slingshot': [ 1, 'STEERING/IS SO/LAST YEAR', 'I SAW/THAT./NICE.', 'WINDOW/SEAT,/PLEASE', 'WHEEEEE!' ],
	'Endless Drift': [ 2, 'WE DO GO/FORWARDS/TOO', 'ARE WE/THERE/YET?', 'THE CRAB/IS PROUD/OF YOU' ],
	'Hop': [ 0, 'BOING', 'A SPEED/BUMP?', 'HOPPLA!', 'TINY/WINGS' ],
	'Big Jump': [ 1, 'I AM NOT/A PLANE', 'MY POOR/SPRINGS', 'LANDING:/6 OUT/OF 10', 'DO THAT/AGAIN!' ],
	'Giant Leap': [ 2, 'CABIN/CREW, SEATS/PLEASE', 'I CAN SEE/MY GARAGE', 'BIRDS SAY/HELLO' ],
	'Moon Flight': [ 2, 'HOUSTON?', 'NO SNACKS/ON THIS/FLIGHT?', 'WE HAVE/LANDED./CLAP!' ],
	'Speed Rush': [ 0, 'FASTER/THAN MY/LAWYER', 'BLURRY./I LIKE IT' ],
	'Reverse Parking': [ 2, 'SMOOTH.', 'WHO ARE/YOU AND/SINCE WHEN', 'MIND THE/WALL' ],
	'Drift Parking': [ 2, 'VALET/OF THE/YEAR', 'INSURANCE/SAW THAT' ],
	'Parked. How Sensible': [ 2, 'YAWN.', 'MY MUM/PARKS/LIKE THAT' ],
	'Red Light': [ 1, 'IT WAS/PINK.', 'RED MEANS/WHAT/AGAIN?', 'COLOUR/BLIND?', 'I SAW/NOTHING' ],
	'Lamp Down': [ 1, 'IT JUMPED/OUT AT US', 'WHO PUT/THAT/THERE?', 'BRIGHT/IDEA...' ],
	'Lights Out': [ 1, 'WHO TURNED/OFF THE/LIGHT?', 'GOOD/NIGHT' ],
	'River Jump': [ 2, 'BRIDGES/ARE FOR/BUSES', 'DRY FEET./LUCKY.' ],
	'Cheeky River Jump': [ 3, 'WAVE TO/THE NICE/OFFICERS' ],
	'Soggy Pursuit': [ 3, 'THEY/NEEDED/A WASH', 'BLUB BLUB' ],
	'Footbridge': [ 1, 'WE ARE/A BICYCLE./DING.', 'MIND THE/DUCKS' ],
	'Cheeky Footbridge': [ 2, 'TOO WIDE/FOR THEM' ],
	// The police
	come: [ 2, 'FRIENDS/OF YOURS?', 'THEY SEEM/UPSET', 'MORE BLUE/LIGHTS.' ],
	spotted: [ 2, 'ACT/NATURAL', 'THEY SEE/US. HI!', 'DRIVE!/DRIVE!' ],
	shaken: [ 3, 'WHO?/WHERE?/GONE.', 'AMATEURS', 'TOO SWEET/FOR THEM' ],
	marks: [ 2, 'YOU LEFT/A TRAIL,/GENIUS', 'LESS/RUBBER?' ],
	fooled: [3, 'GOOD DOG./WRONG/TREE', 'I SMELL/A HERRING', 'THEY/FELL/FOR IT'],
	neighbours: [ 3, 'THEY DO/NOT LIKE/DONUTS', 'SOMEBODY/TOLD/ON US' ],
	loiter: [ 3, 'WE LOOK/SUSPICIOUS' ],
	warned: [ 3, 'I NEED/A DOCTOR', 'WORKSHOP./NOW./PLEASE.' ],
	mended: [ 3, 'NEW ME!', 'I FEEL/PRETTY' ],
	ram: [ 2, 'PARDON,/OFFICER', 'THAT WAS/RUDE. DO/IT AGAIN' ],
	sunk: [ 3, 'THEY/NEEDED/A WASH', 'GLUG' ],
	sweep: [ 3, 'QUIET,/ISN\'T IT?' ],
	chopper: [ 3, 'ALL THIS/FOR US?', 'THEY SENT/A FAN' ],
	crashed: [ 3, 'NOTHING/TO SEE/HERE' ],
	radio: [ 0, 'THEY KNOW/THE STREET', 'NOSY FAN/UP THERE' ],
	nabbed: [ 3, 'I NEVER/MET THIS/DRIVER' ],
	freed: [ 3, 'THAT WAS/NOT IN/MY MANUAL' ],
	// What it sees for itself
	held: [ 3, 'GO GO/GO GO GO!', 'THEY WANT/A HUG' ],
	wrong: [ 1, 'ALL THE/OTHERS ARE/WRONG', 'ONE WAY./OURS.' ],
	tram: [ 2, 'THE TRAM/HATES US', 'DING DING/YOURSELF' ],
	hidden: [ 0, 'SHHH...', 'I AM/A BUSH' ],
	hurry: [ 2, 'TICK/TOCK', 'HOME,/SUGAR!' ],
	back: [ 1, 'BEEP/BEEP/BEEP', 'I HAVE/A FRONT,/TOO' ],
	stand: [ 0, 'PETROL IS/FOR/DRIVING', 'NAP TIME?', 'HELLO?/ANYBODY/IN?' ],
	fast: [ 0, 'FASTER/THAN MY/LAWYER', 'WHERE IS/THE FIRE?' ],
	slow: [ 0, 'SNAILS/OVERTAKE/US', 'SUNDAY/DRIVE?' ],
	dry: [ 0, 'OUT OF/FIZZ', 'I AM/THIRSTY' ],
};
export { SAY };

export class Quips {

	constructor( random = Math.random ) { this.random = random; this.bags = new Map(); this.reset(); }

	reset() { Object.assign( this, { say: null, rank: 0, age: 0, quiet: 0, seen: new Map(), since: new Map(), now: 0, far: 0 } ); }

	// From Style and Hunt. Rewards go by their name, everything else by its kind
	hear( kind, d ) {

		if ( kind === 'award' && d.name === 'Shaken off' ) return;   // the hunt has said so already
		this.tell( kind === 'award' ? d.name.replace( /^Nitro (?=.*(Drift|Slingshot|slide))/, '' ) : kind );

	}

	// Every remark of a sort comes once before any of them comes again
	tell( key ) {

		if ( ! Object.hasOwn( SAY, key ) ) return false;
		const [ rank, ...all ] = SAY[ key ];
		if ( this.say && ( rank < this.rank || rank === this.rank && this.age < QUIPS.least ) ) return false;
		let bag = this.bags.get( key );
		if ( ! bag?.length ) this.bags.set( key, bag = all.filter( ( q ) => all.length < 2 || q !== this.last?.[ key ] ) );   // never the same twice running
		const q = bag.splice( this.random() * bag.length | 0, 1 )[ 0 ];
		( this.last ||= {} )[ key ] = q; this.say = q.split( '/' );
		this.rank = rank; this.age = this.quiet = 0;
		return true;

	}

	// What it sees, the most pressing first
	sights( car, { hunt, shift } = {} ) {

		const { city } = car.track, on = [], chase = hunt && ! hunt.calm && ! hunt.done, back = car.throttle < 0 && ! car.braking && car.speed > 2, far = city?.oneway?.far || 0;
		if ( chase && hunt.held > 0.3 ) on.push( 'held' );
		if ( shift?.running && shift.left < 12 ) on.push( 'hurry' );
		if ( city?.trams?.trams.some( ( t ) => t.kept > 3 ) ) on.push( 'tram' );
		if ( far > 25 && far !== this.far ) on.push( 'wrong' );
		this.far = far;
		if ( back ) on.push( 'back' );
		if ( chase && hunt.running && hunt.out.length && ! hunt.seen && car.speed < 3 ) on.push( 'hidden' );
		else if ( car.speed < 0.5 ) on.push( 'stand' );
		if ( car.speed * 9 > 160 ) on.push( 'fast' );
		else if ( ! back && car.speed > 1 && car.speed * 9 < 30 ) on.push( 'slow' );
		if ( car.tuning.nitroTime && car.nitro < 0.03 ) on.push( 'dry' );
		return on;

	}

	// One step of the clock. What to show now: { say: up to three lines } or null
	read( car, dt, around ) {

		this.now += dt; this.age += dt; this.quiet += dt;
		if ( this.say && this.age > QUIPS.stay ) { this.say = null; this.rank = 0; }
		const on = this.sights( car, around );
		for ( const key of this.since.keys() ) if ( ! on.includes( key ) ) this.since.delete( key );
		for ( const key of on ) {

			if ( ! this.since.has( key ) ) this.since.set( key, this.now );
			const pressing = SAY[ key ][ 0 ] > 1;
			if ( this.now - this.since.get( key ) < ( pressing ? 0.3 : QUIPS.long ) || ! pressing && this.quiet < QUIPS.calm ) continue;
			if ( this.now - ( this.seen.get( key ) ?? - 99 ) < QUIPS.again ) continue;
			if ( this.tell( key ) ) { this.seen.set( key, this.now ); break; }

		}
		return this.say && { say: this.say };

	}

}

// What it remarks on in a race: jumps, drifts, falling off and being put back, speed cameras and chicanes (the user's wishes), all else is up to the notes
const TALK = [ 'Hop', 'Big Jump', 'Giant Leap', 'Moon Flight', 'Drift', 'Juicy Drift', 'Powerslide', 'Sugar Slingshot', 'Endless Drift' ];

// In a race: the pace notes, and remarks wherever no note is pressing. Those after a fall always get through, the car
// has only just been put back
export class CoDriver {

	constructor( notes, random ) { this.notes = notes; this.quips = new Quips( random ); this.reset(); }

	reset() { this.notes.reset(); this.quips.reset(); Object.assign( this, { queue: [], now: null, stood: 0, hush: 0 } ); }

	// One remark, or null
	pick( key ) { const { quips } = this; quips.say = null; quips.rank = 0; return quips.tell( key ) ? { say: quips.say, rank: quips.rank, age: 0, sure: quips.rank > 2 } : null; }

	hear( kind, d ) {

		// Nobody sees the screen during the fall, the view is from outside then. So both wait until the car is back
		if ( kind === 'cost' && /fell off|edge|Splash|lake/.test( d.name ) ) { this.now = null; this.queue = [ this.pick( /Splash|lake/.test( d.name ) ? 'splash' : 'fall' ), this.pick( 'respawn' ) ]; return; }
		if ( kind === 'trap' && ! this.queue.some( ( q ) => q.sure ) && ! this.now?.sure ) { this.now = null; this.queue = [ { ...this.pick( 'trap' ), wait: QUIPS.race.photo } ]; return; }
		if ( kind === 'crash' && d?.chicane ) return this.block( 'chicane' );
		if ( kind === 'scrape' && d?.chicane ) return this.block( 'brushed' );
		const name = kind === 'award' && d.name.replace( /^Nitro /, '' );
		if ( ! TALK.includes( name ) || this.queue.some( ( q ) => q.sure ) || this.now?.sure ) return;
		const next = this.pick( name );
		if ( ! this.now && ! this.queue.length || next.rank >= ( this.now || this.queue[ 0 ] ).rank ) { this.queue = [ next ]; if ( this.now && this.now.age >= QUIPS.race.least ) this.now = null; }

	}

	// About a chicane, right away, but not all the time
	block( key ) {

		if ( this.hush > 0 || this.queue.some( ( q ) => q.sure ) || this.now?.sure ) return;
		this.hush = QUIPS.race.again; this.now = null; this.queue = [ { ...this.pick( key ), sure: true } ];

	}

	// The same as Notes.read
	read( car, dt ) {

		const R = QUIPS.race, note = this.notes.read( car, dt );
		this.hush -= dt;
		this.stood = car.speed < 1.5 && car.touching?.block ? this.stood + dt : car.speed < 1.5 ? this.stood : 0;
		if ( this.stood > R.stuck ) { this.stood = 0; this.block( 'stuck' ); }
		const pressing = note && ( note.say || note.lost || note.brake || note.gap > 0 && note.gap < Math.max( R.near[ 1 ], car.speed * R.near[ 0 ] ) * ( note.now.kind === 'chicane' ? R.weave : 1 ) );
		if ( this.now && ( ( this.now.age += dt ) > R.stay || pressing && ! this.now.sure && ( note.brake || note.say || note.lost || this.now.age > R.least ) ) ) this.now = null;
		if ( ! this.now && this.queue.length ) {

			const q = this.queue[ 0 ];
			if ( q.sure || ! pressing ) { this.now = this.queue.shift(); this.now.age = 0; }
			else if ( ( q.age += dt ) > ( q.wait || R.fresh ) ) this.queue.shift();

		}
		return this.now ? { say: this.now.say } : note;

	}

}
