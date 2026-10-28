import * as THREE from 'three';
import type { DemoSetup } from '../types';
import {
	TWO_PI,
	BEND_EPS,
	createOrbits,
	seedOrbit,
	seedPoint,
	stepOrbit,
	lyapunov,
	morphShape,
	morphPoint,
	type Orbits,
	type MorphShape,
} from './symplectic/math';

// Chirikov standard map on the torus T² = (R/2πZ)²:
//   p' = p + K sin θ,   θ' = θ + p'   (mod 2π)
// A kicked rotor: θ is the rotor angle, p its angular momentum, K the kick
// strength. det J = 1, so the map preserves area; in two dimensions an
// area-preserving map is the same thing as a symplectic one.
//
// Each orbit is a few thousand iterates of one initial condition. Regular
// orbits trace out invariant curves (KAM circles, or island chains around
// stable periodic orbits); chaotic ones fill 2D regions. Iteration is done
// progressively on the CPU in float64, a fixed budget of points per frame,
// and the GPU only morphs the stored (θ, p) between the flat square and the
// torus.

// Flat square side, and the torus it rolls up into
const SIDE = 6;
const MAJOR = 2.1;
const MINOR = 0.95;

const MAX_ORBITS = 1000;
const USER_SLOTS = 32; // clicked orbits, kept in a ring buffer
const TEX_W = 256; // per-orbit color lookup texture
const TEX_H = Math.ceil((MAX_ORBITS + USER_SLOTS) / TEX_W);

// Greene's (1979) numerically determined breakup of the golden-mean circle
const K_GREENE = 0.971635;

const K_PRESETS: Record<string, number> = {
	'0 (integrable)': 0,
	'0.5 (KAM circles + islands)': 0.5,
	'≈0.9716 (last KAM circle)': K_GREENE,
	'1.5 (global chaos)': 1.5,
	'4.5 ((π, 0) unstable)': 4.5,
	'7 (mostly chaotic)': 7,
};

// --- Colors ------------------------------------------------------------------

// Colors go straight to the (sRGB) canvas, so they are kept in sRGB here
function hsl(h: number, s: number, l: number, out: number[]): void {
	const a = s * Math.min(l, 1 - l);
	for (let i = 0; i < 3; i++) {
		const k = (([0, 8, 4][i] + h * 12) % 12);
		out[i] = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
	}
}

// Regular (blue) -> chaotic (red)
const RAMP = [
	[0.2, 0.36, 0.85],
	[0.2, 0.75, 0.72],
	[0.96, 0.82, 0.3],
	[0.95, 0.3, 0.24],
];
function ramp(t: number, out: number[]): void {
	t = Math.min(Math.max(t, 0), 1) * (RAMP.length - 1);
	const i = Math.min(Math.floor(t), RAMP.length - 2);
	const f = t - i;
	for (let c = 0; c < 3; c++) out[c] = RAMP[i][c] + (RAMP[i + 1][c] - RAMP[i][c]) * f;
}

// --- Shaders -----------------------------------------------------------------

// The vertex id tells us which orbit a point belongs to: the main cloud is
// stored iteration-major (all orbits' step n, then step n + 1, ...) so a
// growing drawRange fills every orbit at once; clicked orbits are stored
// orbit-major, one block of `iters` points each
const pointVertex = /* glsl */ `
	uniform sampler2D uColors;
	uniform int uOrbits;
	uniform int uIters;
	uniform int uBase;
	uniform bool uOrbitMajor;
	uniform float uSize;
	uniform float uA1;
	uniform float uA2;
	uniform float uLp;
	uniform float uLt;
	uniform vec2 uOff;
	varying vec3 vColor;

	// Same as morphPoint() in symplectic/math.ts
	vec3 morph(vec2 uv) {
		float y = uv.y * uLp;
		float z = 0.0;
		if (uA1 >= ${BEND_EPS}) {
			float rho = uLp / uA1;
			y = rho * sin(uA1 * uv.y);
			z = -rho * (1.0 - cos(uA1 * uv.y));
		}
		float x = uv.x * uLt;
		if (uA2 >= ${BEND_EPS}) {
			float rb = uLt / uA2;
			float phi = uA2 * uv.x;
			float d = rb + y;
			x = d * sin(phi);
			y = d * cos(phi) - rb;
		}
		return vec3(x, y + uOff.x, z + uOff.y);
	}

	void main() {
		int orbit = uOrbitMajor ? uBase + gl_VertexID / uIters : gl_VertexID % uOrbits;
		vColor = texelFetch(uColors, ivec2(orbit % ${TEX_W}, orbit / ${TEX_W}), 0).rgb;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(morph(position.xy), 1.0);
		gl_PointSize = uSize;
	}
`;

const pointFragment = /* glsl */ `
	uniform float uSize;
	varying vec3 vColor;
	void main() {
		if (uSize > 2.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
		gl_FragColor = vec4(vColor, 1.0);
	}
`;

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	// Slightly off-centre so the notes panel does not cover the square
	camera.position.set(-0.8, -2.6, 10.4);
	controls.target.set(-0.8, 0, 0);
	scene.background = new THREE.Color(0x0b0b10);

	const params = {
		preset: '≈0.9716 (last KAM circle)',
		K: K_GREENE,
		orbits: 300,
		iterations: 2000,
		pointsPerFrame: 40000,
		view: 'square',
		morph: 0,
		morphSpeed: 0.5,
		colorMode: 'orbit',
		pointSize: 1.5,
		surface: true,
		notes: true,
	};

	// --- Orbit state (CPU, float64) ----------------------------------------------

	let orbits: Orbits = createOrbits(0);
	let filled = 0; // iterates stored per orbit so far

	// Clicked orbits are computed in one go when spawned (or when K changes)
	const userOrbits = createOrbits(USER_SLOTS);
	const userSeeds: [number, number][] = [];
	let userNext = 0;

	// --- Color lookup texture, one texel per orbit -------------------------------

	const colorData = new Uint8Array(TEX_W * TEX_H * 4);
	const colorTexture = new THREE.DataTexture(colorData, TEX_W, TEX_H, THREE.RGBAFormat);
	colorTexture.needsUpdate = true;

	// Uniform objects shared by both point materials
	const shared = {
		uColors: { value: colorTexture },
		uSize: { value: 1 },
		uA1: { value: 0 },
		uA2: { value: 0 },
		uLp: { value: SIDE },
		uLt: { value: SIDE },
		uOff: { value: new THREE.Vector2() },
	};

	const mainMaterial = new THREE.ShaderMaterial({
		uniforms: {
			...shared,
			uOrbits: { value: 1 },
			uIters: { value: 1 },
			uBase: { value: 0 },
			uOrbitMajor: { value: false },
		},
		vertexShader: pointVertex,
		fragmentShader: pointFragment,
	});

	const userSize = { value: 3 };
	const userMaterial = new THREE.ShaderMaterial({
		uniforms: {
			...shared,
			uSize: userSize,
			uOrbits: { value: 1 },
			uIters: { value: 1 },
			uBase: { value: MAX_ORBITS },
			uOrbitMajor: { value: true },
		},
		vertexShader: pointVertex,
		fragmentShader: pointFragment,
	});

	const mainPoints = new THREE.Points(new THREE.BufferGeometry(), mainMaterial);
	const userPoints = new THREE.Points(new THREE.BufferGeometry(), userMaterial);
	mainPoints.frustumCulled = userPoints.frustumCulled = false;
	userPoints.renderOrder = 1;
	// Everything lives in one group, which tips back as the square rolls up so
	// the finished torus is seen at an angle instead of straight down its axis
	const content = new THREE.Group();
	scene.add(content);
	content.add(mainPoints, userPoints);

	let mainPositions = new Float32Array(0);
	let userPositions = new Float32Array(0);

	// (θ, p) -> normalised (u, v) in [-1/2, 1/2)², the coordinates the shader morphs
	function writePoint(array: Float32Array, index: number, theta: number, p: number): void {
		array[index * 2] = theta / TWO_PI - 0.5;
		array[index * 2 + 1] = p / TWO_PI;
	}

	function allocate(): void {
		const n = params.orbits;
		const m = params.iterations;

		orbits = createOrbits(n);
		mainPositions = new Float32Array(n * m * 2);
		userPositions = new Float32Array(USER_SLOTS * m * 2);

		for (const [points, array] of [
			[mainPoints, mainPositions],
			[userPoints, userPositions],
		] as const) {
			points.geometry.dispose();
			const geometry = new THREE.BufferGeometry();
			const attribute = new THREE.BufferAttribute(array, 2);
			attribute.setUsage(THREE.DynamicDrawUsage);
			geometry.setAttribute('position', attribute);
			// Positions are 2D (u, v) and only become 3D in the shader, so the
			// bounding sphere (used for sorting) is set by hand to cover the torus
			geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIDE);
			points.geometry = geometry;
		}

		mainMaterial.uniforms.uOrbits.value = n;
		mainMaterial.uniforms.uIters.value = m;
		userMaterial.uniforms.uIters.value = m;

		reset();
	}

	function reset(): void {
		const n = params.orbits;
		for (let i = 0; i < n; i++) {
			const [theta, p] = seedPoint(i);
			seedOrbit(orbits, i, theta, p);
			writePoint(mainPositions, i, orbits.theta[i], orbits.p[i]);
		}
		filled = 1;
		const attribute = mainPoints.geometry.attributes.position as THREE.BufferAttribute;
		attribute.clearUpdateRanges();
		attribute.addUpdateRange(0, n * 2);
		attribute.needsUpdate = true;
		mainPoints.geometry.setDrawRange(0, n);

		for (let s = 0; s < userSeeds.length; s++) computeUserOrbit(s);
		const userAttribute = userPoints.geometry.attributes.position as THREE.BufferAttribute;
		userAttribute.needsUpdate = true;
		userPoints.geometry.setDrawRange(0, userSeeds.length * params.iterations);

		updateColors();
	}

	function computeUserOrbit(slot: number): void {
		const m = params.iterations;
		const [theta, p] = userSeeds[slot];
		seedOrbit(userOrbits, slot, theta, p);
		const base = slot * m;
		writePoint(userPositions, base, userOrbits.theta[slot], userOrbits.p[slot]);
		for (let k = 1; k < m; k++) {
			stepOrbit(userOrbits, slot, params.K);
			writePoint(userPositions, base + k, userOrbits.theta[slot], userOrbits.p[slot]);
		}
	}

	function spawn(theta: number, p: number): void {
		const slot = userNext;
		userSeeds[slot] = [theta, p];
		userNext = (userNext + 1) % USER_SLOTS;

		computeUserOrbit(slot);
		const m = params.iterations;
		const attribute = userPoints.geometry.attributes.position as THREE.BufferAttribute;
		attribute.addUpdateRange(slot * m * 2, m * 2);
		attribute.needsUpdate = true;
		userPoints.geometry.setDrawRange(0, userSeeds.length * m);
		updateColors();
	}

	function clearUser(): void {
		userSeeds.length = 0;
		userNext = 0;
		userPoints.geometry.setDrawRange(0, 0);
	}

	// Progressive iteration: a fixed budget of new points per frame, spread
	// evenly over all orbits so the whole picture sharpens together
	function iterate(): void {
		const n = params.orbits;
		const m = params.iterations;
		if (filled >= m) return;

		const steps = Math.min(m - filled, Math.max(1, Math.floor(params.pointsPerFrame / n)));
		const K = params.K;
		const start = filled * n;

		for (let s = 0; s < steps; s++) {
			const offset = filled * n;
			for (let i = 0; i < n; i++) {
				stepOrbit(orbits, i, K);
				writePoint(mainPositions, offset + i, orbits.theta[i], orbits.p[i]);
			}
			filled++;
		}

		const attribute = mainPoints.geometry.attributes.position as THREE.BufferAttribute;
		attribute.addUpdateRange(start * 2, (filled * n - start) * 2);
		attribute.needsUpdate = true;
		mainPoints.geometry.setDrawRange(0, filled * n);
		updateColors();
	}

	// --- Coloring ------------------------------------------------------------------

	const readout = { points: '', lyapunov: '', regime: '' };
	const rgb = [0, 0, 0];

	function setTexel(index: number): void {
		const o = index * 4;
		colorData[o] = Math.round(rgb[0] * 255);
		colorData[o + 1] = Math.round(rgb[1] * 255);
		colorData[o + 2] = Math.round(rgb[2] * 255);
		colorData[o + 3] = 255;
	}

	// Finite-time Lyapunov exponent λ_n = (1/n) log |J_n ··· J_1 v|. Regular
	// orbits decay towards 0 (like log n / n), chaotic ones settle at λ > 0.
	// The color scale is relative to the largest current value, with a floor
	// so a fully regular picture stays blue. (Over short times λ_n can even be
	// slightly negative, while the tangent vector turns towards the expanding
	// direction; that is clamped to 0.)
	function updateColors(): void {
		const n = params.orbits;
		let maxL = 0;
		let sumL = 0;
		for (let i = 0; i < n; i++) {
			const l = lyapunov(orbits, i);
			maxL = Math.max(maxL, l);
			sumL += l;
		}
		for (let s = 0; s < userSeeds.length; s++) maxL = Math.max(maxL, lyapunov(userOrbits, s));
		const scale = Math.max(0.2, maxL);

		const byLyapunov = params.colorMode === 'lyapunov';
		for (let i = 0; i < n; i++) {
			if (byLyapunov) ramp(Math.sqrt(Math.max(0, lyapunov(orbits, i)) / scale), rgb);
			else hsl((i * 0.618034) % 1, 0.7, 0.6, rgb);
			setTexel(i);
		}
		for (let s = 0; s < userSeeds.length; s++) {
			if (byLyapunov) ramp(Math.sqrt(Math.max(0, lyapunov(userOrbits, s)) / scale), rgb);
			else rgb[0] = rgb[1] = rgb[2] = 1;
			setTexel(MAX_ORBITS + s);
		}
		colorTexture.needsUpdate = true;

		readout.points = `${(filled * n).toLocaleString()} / ${(n * params.iterations).toLocaleString()}`;
		readout.lyapunov = `max ${maxL.toFixed(3)}, mean ${(sumL / n).toFixed(3)}`;
	}

	function updateRegime(): void {
		const K = params.K;
		const ln = K > 0 ? ` · ln(K/2) = ${Math.log(K / 2).toFixed(2)}` : '';
		if (K === 0) readout.regime = 'integrable: p is conserved';
		else if (Math.abs(K - K_GREENE) < 5e-4) readout.regime = 'critical: last KAM circle breaking';
		else if (K < K_GREENE) readout.regime = 'rotational KAM circles survive';
		else if (K < 4) readout.regime = 'no rotational circle (K > ≈0.9716)';
		else readout.regime = `(π, 0) hyperbolic (K > 4)${ln}`;
	}

	// --- Surface, seams and labels --------------------------------------------------

	// A dark backing surface that morphs with the points; it hides the far
	// side of the torus and is what clicks are raycast against
	const GU = 128;
	const GV = 64;
	const surfaceGeometry = new THREE.PlaneGeometry(1, 1, GU, GV); // supplies uv + index
	const surfacePositions = surfaceGeometry.attributes.position as THREE.BufferAttribute;
	const surfaceUV = surfaceGeometry.attributes.uv as THREE.BufferAttribute;
	const surface = new THREE.Mesh(
		surfaceGeometry,
		new THREE.MeshBasicMaterial({
			color: 0x15151d,
			side: THREE.DoubleSide,
			polygonOffset: true,
			polygonOffsetFactor: 1,
			polygonOffsetUnits: 1,
		})
	);
	content.add(surface);

	// The four edges of the square; on the torus they become the two seam circles
	const SEAM_SEGMENTS = 128;
	const seamPositions = new Float32Array(4 * SEAM_SEGMENTS * 2 * 3);
	const seamGeometry = new THREE.BufferGeometry();
	seamGeometry.setAttribute('position', new THREE.BufferAttribute(seamPositions, 3));
	const seams = new THREE.LineSegments(seamGeometry, new THREE.LineBasicMaterial({ color: 0x4a4a5c }));
	seams.frustumCulled = false;
	content.add(seams);

	function makeLabel(text: string, x: number, y: number, size = 0.32): THREE.Sprite {
		const canvas = document.createElement('canvas');
		canvas.width = 128;
		canvas.height = 64;
		const ctx = canvas.getContext('2d')!;
		ctx.font = 'italic 40px Georgia, serif';
		ctx.fillStyle = '#9a9ab0';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(text, 64, 32);
		const texture = new THREE.CanvasTexture(canvas);
		texture.colorSpace = THREE.SRGBColorSpace;
		const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
		sprite.scale.set(size * 2, size, 1);
		sprite.position.set(x, y, 0);
		return sprite;
	}

	const h = SIDE / 2;
	const labels = new THREE.Group();
	labels.add(
		makeLabel('θ', 0, -h - 0.4, 0.42),
		makeLabel('p', -h - 0.45, 0, 0.42),
		makeLabel('0', -h, -h - 0.3),
		makeLabel('2π', h, -h - 0.3),
		makeLabel('−π', -h - 0.4, -h),
		makeLabel('π', -h - 0.3, h)
	);
	content.add(labels);

	const shape: MorphShape = { a1: 0, a2: 0, lp: SIDE, lt: SIDE, offY: 0, offZ: 0 };
	let shapeMorph = -1;

	function updateShape(): void {
		if (params.morph === shapeMorph) return;
		shapeMorph = params.morph;
		const m = params.morph;
		content.rotation.x = -0.5 * m * m * (3 - 2 * m);
		morphShape(params.morph, SIDE, MAJOR, MINOR, shape);

		shared.uA1.value = shape.a1;
		shared.uA2.value = shape.a2;
		shared.uLp.value = shape.lp;
		shared.uLt.value = shape.lt;
		shared.uOff.value.set(shape.offY, shape.offZ);

		const pos = surfacePositions.array as Float32Array;
		for (let i = 0; i < surfacePositions.count; i++) {
			morphPoint(surfaceUV.getX(i) - 0.5, surfaceUV.getY(i) - 0.5, shape, pos, i * 3);
		}
		surfacePositions.needsUpdate = true;
		surfaceGeometry.computeBoundingSphere();

		// Edges u = ±1/2 (constant θ) and v = ±1/2 (constant p)
		let o = 0;
		for (let e = 0; e < 4; e++) {
			const fixed = e % 2 === 0 ? -0.5 : 0.5;
			for (let k = 0; k < 2 * SEAM_SEGMENTS; k++) {
				// Segment endpoints s and s + 1, as consecutive vertex pairs
				const t = (((k + 1) >> 1) / SEAM_SEGMENTS) - 0.5;
				if (e < 2) morphPoint(fixed, t, shape, seamPositions, o);
				else morphPoint(t, fixed, shape, seamPositions, o);
				o += 3;
			}
		}
		seamGeometry.attributes.position.needsUpdate = true;

		const fade = 1 - Math.min(params.morph * 8, 1);
		labels.visible = fade > 0.01;
		for (const label of labels.children) ((label as THREE.Sprite).material as THREE.SpriteMaterial).opacity = fade;
	}

	// --- Click to spawn an orbit ------------------------------------------------------

	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	const down = new THREE.Vector2();

	renderer.domElement.addEventListener('pointerdown', (event) => {
		down.set(event.clientX, event.clientY);
	});
	renderer.domElement.addEventListener('pointerup', (event) => {
		// A click, not the end of an orbit drag
		if (event.button !== 0 || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4) return;
		const rect = renderer.domElement.getBoundingClientRect();
		pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(pointer, camera);
		const hit = raycaster.intersectObject(surface)[0];
		if (!hit?.uv) return;
		// Surface uv = (u + 1/2, v + 1/2)
		spawn(TWO_PI * hit.uv.x, TWO_PI * (hit.uv.y - 0.5));
	});

	// --- Notes overlay ------------------------------------------------------------------

	const notes = document.createElement('div');
	notes.style.cssText =
		'position:absolute;left:12px;bottom:12px;max-width:340px;padding:8px 10px;border-radius:6px;' +
		'background:rgba(12,12,18,0.82);font-size:11.5px;line-height:1.4;pointer-events:none;color:#c8c8d4';
	notes.innerHTML = `
		<b>Standard map on T²</b>: p′ = p + K sin θ, θ′ = θ + p′ (mod 2π).
		det J = 1: it preserves area, which in 2D is exactly being symplectic.<br>
		<b>K = 0</b>: each circle p = const is invariant. <b>Small K</b> (KAM): most survive, deformed;
		resonances open island chains in thin chaotic layers.<br>
		<b>K ≈ 0.9716</b> (Greene, numerical): the last rotational invariant circle breaks and
		chaotic orbits can drift through all p.<br>
		<b>K &gt; 4</b>: (π, 0) turns hyperbolic; for large K, λ ≈ ln(K/2) (Chirikov).<br>
		<div id="sym-legend" style="margin:6px 0 2px;display:none">
			<div style="height:8px;border-radius:2px;background:linear-gradient(90deg,${RAMP.map(
				(c) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`
			).join(',')})"></div>
			<div style="display:flex;justify-content:space-between;opacity:0.8">
				<span>λ ≈ 0 regular</span><span>finite-time Lyapunov exponent</span><span>chaotic</span>
			</div>
		</div>
		<span style="opacity:0.6">Click the surface to add a (white) orbit.
		Context only: symplectic topology (holomorphic curves, Floer theory &mdash; John Pardon's field,
		2026 Fields Medal) studies such maps in higher dimensions. Nothing here computes holomorphic
		curves; this is classical 2D Hamiltonian dynamics.</span>`;
	document.body.appendChild(notes);
	const legend = notes.querySelector<HTMLDivElement>('#sym-legend')!;

	function updateOverlay(): void {
		notes.style.display = params.notes ? 'block' : 'none';
		legend.style.display = params.colorMode === 'lyapunov' ? 'block' : 'none';
	}

	// --- GUI ------------------------------------------------------------------------------

	const onK = (): void => {
		updateRegime();
		reset();
	};

	const mapFolder = gui.addFolder('Standard map');
	const presetController = mapFolder
		.add(params, 'preset', Object.keys(K_PRESETS))
		.name('K preset')
		.onChange((name: string) => {
			params.K = K_PRESETS[name];
			kController.updateDisplay();
			onK();
		});
	// Dragging K by hand clears the preset unless it lands exactly on one
	const kController = mapFolder.add(params, 'K', 0, 8, 0.0001).onChange(() => {
		params.preset = Object.keys(K_PRESETS).find((name) => K_PRESETS[name] === params.K) ?? '';
		presetController.updateDisplay();
		onK();
	});
	mapFolder.add(params, 'orbits', 20, MAX_ORBITS, 10).onFinishChange(allocate);
	mapFolder.add(params, 'iterations', 100, 5000, 100).onFinishChange(allocate);
	mapFolder.add(params, 'pointsPerFrame', 5000, 200000, 5000).name('points / frame');
	mapFolder.add({ reset }, 'reset').name('restart iteration');
	mapFolder.add({ clearUser }, 'clearUser').name('clear clicked orbits');

	const viewFolder = gui.addFolder('View');
	viewFolder.add(params, 'view', ['square', 'torus', 'animate', 'manual']).listen();
	viewFolder
		.add(params, 'morph', 0, 1, 0.001)
		.listen()
		.onChange(() => {
			params.view = 'manual';
		});
	viewFolder.add(params, 'morphSpeed', 0.1, 2, 0.05).name('morph speed');
	viewFolder.add(params, 'colorMode', ['orbit', 'lyapunov']).name('color').onChange(() => {
		updateColors();
		updateOverlay();
	});
	viewFolder.add(params, 'pointSize', 1, 6, 0.5).name('point size');
	viewFolder.add(params, 'surface').name('backing surface').onChange((v: boolean) => {
		surface.visible = v;
	});
	viewFolder.add(params, 'notes').name('show notes').onChange(updateOverlay);

	const info = gui.addFolder('Readout');
	info.add(readout, 'points').listen().disable();
	info.add(readout, 'lyapunov').name('FTLE λ').listen().disable();
	info.add(readout, 'regime').listen().disable();

	allocate();
	updateRegime();
	updateOverlay();

	// --- Frame ---------------------------------------------------------------------------

	let animPhase = 0;

	return {
		update(delta) {
			iterate();

			// Morph toward the chosen view at a constant rate; 'animate' ping-pongs
			if (params.view === 'animate') {
				animPhase += delta * params.morphSpeed * 0.5;
				params.morph = 0.5 - 0.5 * Math.cos(animPhase * Math.PI);
			} else if (params.view !== 'manual') {
				const target = params.view === 'torus' ? 1 : 0;
				const step = delta * params.morphSpeed;
				params.morph += Math.max(-step, Math.min(step, target - params.morph));
				animPhase = Math.acos(1 - 2 * params.morph) / Math.PI;
			}
			updateShape();

			const pr = renderer.getPixelRatio();
			shared.uSize.value = params.pointSize * pr;
			userSize.value = (params.pointSize + 1.5) * pr;
		},
	};
};
