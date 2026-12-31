// Snow as weather (weather.js), laid over a finished world like rain.js and with the same interface: whatever looks up turns white, the road
// is packed down with two lanes of tracks, flakes come down. Not to be confused with the piste (snow: true), which is built that way. What it
// does to the car: SNOW in setup.js, car.snowy.
import * as THREE from 'three';
import { cloudySky } from './rain.js';

export const FLAKES = {
	count: 4200,
	box: [44, 20, 44],     // m, they fall in a box around the camera
	fall: 2.6,             // m/s
	wind: [1.6, 0.7],      // m/s
	size: [0.035, 0.075],  // m
	streak: 1 / 90,        // s, exposure time
	longest: 0.9,          // m a flake gets drawn out at most
	sway: 0.35,            // m to and fro
	sun: 0.62, sky: 1.02,   // share of the light that gets through the clouds
	haze: [40, 270],       // m
	cover: [0.42, 0.72],   // how far a surface looks up, 0 to 1, for the first snow to stay and for all of it
	deep: 0.95,            // share of the white where it lies
	road: [0.8, 0.4],      // the same on the road and in the tracks
	marks: '#7f9cc8',
};

const CLOUDS = ['#c3cbe0', '#cfd6e8', '#dbe0ee'], HAZE = '#dde2f0';
const DARK = ['#0d1128', '#121732', '#191f3e'], DARKHAZE = '#10152c';

const num = (v) => v.toFixed(3), VARY = 'varying vec3 vSnowAt;\n', NOISE = 'float snowDust(vec2 p) { p = floor(p); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
function patch(shader, cover) {

	shader.vertexShader = shader.vertexShader.replace('void main() {', VARY + 'void main() {').replace('#include <project_vertex>', `#include <project_vertex>
	vec4 snowAt = vec4(transformed, 1.0);
	#ifdef USE_INSTANCING
		snowAt = instanceMatrix * snowAt;
	#endif
	vSnowAt = (modelMatrix * snowAt).xyz;`);
	shader.fragmentShader = shader.fragmentShader.replace('void main() {', VARY + NOISE + 'void main() {').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	float snowUp = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), grainy = snowDust(vSnowAt.xz * 5.0) - 0.5, patchy = snowDust(vSnowAt.xz * 0.7) - 0.5;
	${cover}`);

}
// Two functions of their own: three.js tells the programs apart by their text
const onLand = (shader) => patch(shader, `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 1.0) * (1.0 + grainy * 0.05 + patchy * 0.03), smoothstep(${num(FLAKES.cover[0])}, ${num(FLAKES.cover[1])}, snowUp + grainy * 0.16) * ${num(FLAKES.deep)});`);
const onRoad = (shader) => patch(shader, `
	#ifdef USE_MAP
		float across = abs(vMapUv.x - 0.5), lane = 1.0 - smoothstep(0.05, 0.1, abs(across - 0.2) + grainy * 0.03), edge = step(0.43, across);
	#else
		float across = 0.0, lane = 0.0, edge = 0.0;
	#endif
	float packed = mix(${num(FLAKES.road[0])}, ${num(FLAKES.road[1])}, lane) + grainy * 0.22 + patchy * 0.12;
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.81, 0.95), clamp(packed * (1.0 - edge * 0.55), 0.0, 1.0) * smoothstep(0.2, 0.5, snowUp));`);

export class Snowfall {

	// night: 0 to 1, how dark it is (sun.js). spare: what stays clean, the cars
	constructor(scene, world, track, fx, night, spare = []) {

		const { sun, hemi, dome } = world, mix = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), night), part = (day, dark) => day + (dark - day) * night, { fog } = scene;
		Object.assign(this, { snow: true, t: 0, eyes: new Map() });
		const clouds = CLOUDS.map((c, i) => `#${mix(c, DARK[i]).getHexString()}`), haze = `#${mix(HAZE, DARKHAZE).getHexString()}`;
		sun.intensity *= part(FLAKES.sun, 1); world.ambient = hemi.intensity *= part(FLAKES.sky, 1); hemi.color.lerp(new THREE.Color('#eaf0ff'), 1 - night); hemi.groundColor.lerp(new THREE.Color('#cfd6ee'), (1 - night) * 0.8);
		fog.near = part(FLAKES.haze[0], fog.near); fog.far = part(FLAKES.haze[1], fog.far * 0.8); fog.color.set(haze);
		for (const o of dome.children) o.visible = false;   // neither sun nor moon behind the clouds
		dome.material.map.dispose();
		dome.material.map = cloudySky(clouds, haze);
		dome.material.map.generateMipmaps = false; dome.material.map.minFilter = THREE.NearestFilter;

		// White on everything solid. Not on what glows, moves on its own like the arrows, or belongs to the cars
		const clean = new Set([fx.dust, fx.marks]), roads = new Set(world.roads);
		for (const root of spare) root.traverse((o) => clean.add(o));
		scene.traverse((o) => {

			if (clean.has(o)) return;
			for (const m of [o.material].flat()) {

				if (!m?.isMeshLambertMaterial || m.transparent || m.fog === false || m.emissiveMap || m.userData.glow || m.userData.bare) continue;
				m.onBeforeCompile = roads.has(m) ? onRoad : onLand; m.needsUpdate = true;

			}

		});

		// Powder instead of drift smoke, grooves instead of rubber
		const c = ['#ffffff', '#eef3ff', '#dbe7ff', '#f6f9ff'].map((x) => new THREE.Color(x));
		for (let i = 0; i < fx.N; i++) fx.dust.setColorAt(i, c[i % 4]);
		fx.dust.instanceColor.needsUpdate = true;
		fx.marks.material.color.set(FLAKES.marks).multiplyScalar(1 - 0.96 * night);

		// Flakes: fixed points wrapped around the camera, each a small square drawn out along its way. All of it is done by the graphics card
		const g = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(FLAKES.count * 4).map(() => Math.random());
		g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
		g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = FLAKES.count;
		this.u = { time: { value: 0 }, eye: { value: new THREE.Vector3() }, turn: { value: new THREE.Matrix4() }, back: { value: 1 / 60 }, share: { value: 1 }, color: { value: mix('#ffffff', '#8fa0d8') } };
		this.flakes = new THREE.Mesh(g, new THREE.ShaderMaterial({
			uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
			vertexShader: `
				attribute vec4 seed;
				uniform float time, back, share; uniform vec3 eye; uniform mat4 turn;
				varying float vAlpha;
				void main() {
					vec3 box = vec3(${FLAKES.box.map(num).join()}), way = vec3(${num(FLAKES.wind[0])}, ${num(-FLAKES.fall)}, ${num(FLAKES.wind[1])}) * (0.7 + 0.6 * seed.w);
					vec3 p = seed.xyz * box + way * time + vec3(sin(time * (1.0 + seed.x) + seed.y * 40.0), 0.0, cos(time * (0.8 + seed.z) + seed.x * 40.0)) * ${num(FLAKES.sway)};
					p = eye + mod(p - eye, box) - box * 0.5;
					// Where it seems to come from: a moment ago, as the camera saw it then
					vec3 q = (turn * vec4(p - way * back, 1.0)).xyz, d = (q - p) * share;
					d *= min(1.0, ${num(FLAKES.longest)} / max(length(d), 0.0001));
					vec4 a = viewMatrix * vec4(p, 1.0); vec2 e = (viewMatrix * vec4(d, 0.0)).xy;
					float l = length(e), size = mix(${num(FLAKES.size[0])}, ${num(FLAKES.size[1])}, seed.w);
					vec2 along = l > 0.001 ? e / l : vec2(0.0, 1.0), beside = vec2(-along.y, along.x);
					a.xy += beside * position.x * size * 0.5 + along * (position.y * (l + size) - size * 0.5);
					vec3 far = abs(p - eye) / box * 2.0;
					// Nothing pops up at the edge of the box or slaps against the lens, and what is drawn out gets paler
					vAlpha = clamp((1.0 - max(far.x, max(far.y, far.z))) * 4.0, 0.0, 1.0) * clamp(-a.z - 0.8, 0.0, 1.0) * mix(1.0, 0.45, clamp(l * 2.0, 0.0, 1.0));
					gl_Position = projectionMatrix * a;
				}`,
			fragmentShader: 'uniform vec3 color; varying float vAlpha;\nvoid main() { gl_FragColor = vec4(color, vAlpha * 0.9);\n#include <colorspace_fragment>\n}',
		}));
		this.flakes.frustumCulled = false;
		scene.add(this.flakes);

	}

	update(car, camera, dt) { this.tick([car], dt); this.fall(camera); }

	tick(cars, dt) { this.t += dt; }

	// The flakes as this camera sees them, once per pane. A flake hanging in the air seems to move from turn * p to p, but not across a cut
	fall(camera) {

		camera.updateMatrixWorld();
		const now = camera.matrixWorld;
		let eye = this.eyes.get(camera);
		if (!eye) this.eyes.set(camera, eye = { was: now.clone(), turn: new THREE.Matrix4(), t: this.t, dt: 1 / 60 });
		if (this.t > eye.t) {

			eye.dt = this.t - eye.t; eye.t = this.t;
			if (Math.hypot(now.elements[12] - eye.was.elements[12], now.elements[14] - eye.was.elements[14]) < 150 * eye.dt + 0.5) eye.turn.multiplyMatrices(now, eye.was.invert()); else eye.turn.identity();
			eye.was.copy(now);

		}
		const { u } = this;
		u.time.value = this.t; u.eye.value.copy(camera.position); u.turn.value.copy(eye.turn); u.back.value = eye.dt; u.share.value = FLAKES.streak / eye.dt;

	}

}
