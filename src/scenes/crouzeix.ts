import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { DemoSetup } from '../types';
import {
	cmat,
	copyMat,
	crouzeixRatio,
	eigenvalues,
	gauss,
	makeBoundary,
	mulberry32,
	numericalRadius,
	numericalRange,
	polyAbs,
	polyEval,
	randomMat,
	randomUnitary,
	scaleMat,
	shift,
	unitaryConj,
	type Boundary,
	type CMat,
	type Evaluation,
	type Poly,
} from './crouzeix/math';

// Crouzeix's conjecture (proof reported Jul 2026): for every square matrix A and
// polynomial p,   ‖p(A)‖₂ ≤ 2 · max_{z ∈ W(A)} |p(z)|,
// where W(A) = { x*Ax : ‖x‖ = 1 } is the numerical range. Crouzeix–Palencia
// (2017) had the constant 1 + √2; the 2×2 Jordan block with p(z) = z shows 2
// cannot be lowered.
//
// The scene: the complex plane is the floor. Over it, the graph of
// r(z) = |p(z)| / max_W |p| (height ∝ r, compressed above r = 2.6), coloured by
// arg p(z). W(A) is the bright region, extruded as a glass column. Rings on the
// column: r = 1 (white; the graph inside W stays below it), the measured
// ‖p(A)‖ / max_W |p| (gold), the proven bound 2 (red) and 1 + √2 (violet).
// The theorem says the gold ring never rises above the red one.
//
// A is normalised to numerical radius 1 (only so the picture keeps its size);
// p is applied to the normalised A. All numbers are computed live: ∂W by the
// rotation method (top eigenvector of the Hermitian part of e^{iθ}A, complex
// Jacobi), ‖p(A)‖ = σ_max via Jacobi on p(A)*p(A).

const S = 1.85; // world units per unit of the complex plane
const HALF = 1.8; // plotted square: |Re z|, |Im z| ≤ HALF
const H0 = 0.95; // world height of r = 1
const G = 181; // surface grid
const NB = 256; // boundary directions
const NCUT = 48; // support lines used for the inside-W shading
const SQRT2P1 = 1 + Math.SQRT2;
const LIN = 3.2; // height is linear in r up to here (beyond the cut)
const CAP = 0.8;
const CUT = 3.0; // the surface shows the sublevel set { |p| ≤ CUT · max_W |p| }

const heightOf = (r: number): number => (r <= LIN ? r : LIN + CAP * Math.tanh((r - LIN) / CAP));

type Preset = 'Jordan block 2×2 (extremal)' | 'Breathing Jordan' | 'Shift n×n' | 'Normal matrix' | 'Random n×n';
const PRESETS: Preset[] = ['Jordan block 2×2 (extremal)', 'Breathing Jordan', 'Shift n×n', 'Normal matrix', 'Random n×n'];
type Adversary = 'off' | 'climb p' | 'climb p and A';

const COLORS = {
	w: new THREE.Color(0x56d6ff),
	one: new THREE.Color(0xffffff),
	gold: new THREE.Color(0xffc14d),
	two: new THREE.Color(0xff4d5e),
	cp: new THREE.Color(0xa88bff),
	eig: new THREE.Color(0xff9a3c),
};
const css = (c: THREE.Color): string => `#${c.getHexString()}`;

// --- Fat closed curves updated in place ------------------------------------------

class Loop {
	readonly mesh: LineSegments2;
	private positions: Float32Array;
	constructor(
		readonly count: number,
		material: LineMaterial
	) {
		const geometry = new LineSegmentsGeometry();
		this.positions = new Float32Array(count * 6);
		geometry.setPositions(this.positions);
		this.mesh = new LineSegments2(geometry, material);
		this.mesh.frustumCulled = false;
	}
	set(xs: ArrayLike<number>, ys: ArrayLike<number>, zs: ArrayLike<number> | number): void {
		const p = this.positions;
		const n = this.count;
		for (let k = 0; k < n; k++) {
			const k2 = (k + 1) % n;
			const y0 = typeof zs === 'number' ? zs : zs[k];
			const y1 = typeof zs === 'number' ? zs : zs[k2];
			p[k * 6] = xs[k];
			p[k * 6 + 1] = y0;
			p[k * 6 + 2] = ys[k];
			p[k * 6 + 3] = xs[k2];
			p[k * 6 + 4] = y1;
			p[k * 6 + 5] = ys[k2];
		}
		const attr = this.mesh.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
		attr.data.needsUpdate = true;
		this.mesh.geometry.computeBoundingSphere();
	}
}

// --- Shaders ------------------------------------------------------------------------

const surfaceVert = /* glsl */ `
attribute float aR;
attribute vec2 aPhase;
attribute float aIn;
varying float vR;
varying vec2 vPhase;
varying float vIn;
varying vec3 vNormal;
varying vec3 vView;
void main() {
	vR = aR;
	vPhase = aPhase;
	vIn = aIn;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	vNormal = normalize(normalMatrix * normal);
	vView = -mv.xyz;
	gl_Position = projectionMatrix * mv;
}`;

const surfaceFrag = /* glsl */ `
uniform float uMode; // 0 phase, 1 height
uniform float uRatio;
uniform float uCut;
uniform vec3 uBg;
varying float vR;
varying vec2 vPhase;
varying float vIn;
varying vec3 vNormal;
varying vec3 vView;
vec3 palette(float t) {
	// smooth cyclic palette (cosine form)
	return 0.5 + 0.5 * cos(6.2831853 * (vec3(0.0, 0.33, 0.67) + t));
}
float line(float v, float w) {
	float d = abs(v) / max(fwidth(v), 1e-5);
	return 1.0 - smoothstep(w - 0.5, w + 0.5, d);
}
void main() {
	float hue = atan(vPhase.y, vPhase.x) / 6.2831853;
	vec3 base;
	if (uMode < 0.5) base = pow(mix(vec3(0.5), palette(hue), 0.85), vec3(2.2)) * 1.15;
	else base = pow(mix(vec3(0.10, 0.18, 0.45), vec3(1.0, 0.75, 0.35), clamp(vR / 2.0, 0.0, 1.0)), vec3(2.2));
	// brightness steps with log|p| (domain colouring style)
	float lg = log2(max(vR, 1e-6)) * 2.0;
	base *= 0.78 + 0.22 * fract(lg);
	// outside W: darker and desaturated
	float inside = vIn;
	vec3 col = mix(mix(vec3(dot(base, vec3(0.33))), base, 0.5) * 0.22, base, inside);

	vec3 n = normalize(vNormal);
	if (!gl_FrontFacing) n = -n;
	vec3 l = normalize(vec3(0.4, 0.9, 0.3));
	vec3 v = normalize(vView);
	float diff = 0.35 + 0.65 * max(dot(n, l), 0.0);
	float spec = pow(max(dot(reflect(-l, n), v), 0.0), 24.0) * 0.25;
	col = col * diff + spec;

	// level curves of r = |p| / max_W |p|
	float fine = line(fract(vR * 5.0 + 0.5) - 0.5, 0.6) * (vR < 2.6 ? 1.0 : 0.0);
	col = mix(col, col * 0.55, fine * 0.6);
	col = mix(col, vec3(1.0), line(vR - 1.0, 1.4) * 0.95);
	col = mix(col, vec3(1.0, 0.3, 0.37), line(vR - 2.0, 1.2) * 0.9);
	col = mix(col, vec3(1.0, 0.76, 0.3), line(vR - uRatio, 1.0) * 0.8);

	// fade the steep outside towards the background
	if (vR > uCut) discard;
	float edge = smoothstep(uCut - 0.12, uCut, vR);
	col = mix(col, vec3(0.35, 0.55, 0.8), edge * 0.7);
	float rim = pow(1.0 - abs(dot(n, v)), 3.0);
	col += rim * 0.08 * inside;
	gl_FragColor = vec4(col, 1.0);
	#include <colorspace_fragment>
}`;

const wallVert = /* glsl */ `
attribute float aT;
varying float vT;
void main() {
	vT = aT;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const wallFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
void main() {
	float a = uOpacity * (0.55 * (1.0 - vT) + 0.12) * (1.0 - smoothstep(0.92, 1.0, vT));
	gl_FragColor = vec4(uColor * a, 1.0);
}`;

const floorFrag = /* glsl */ `
varying vec2 vXY;
uniform float uScale;
float grid(float v, float step) {
	float x = v / step;
	float d = abs(fract(x - 0.5) - 0.5) / fwidth(x);
	return 1.0 - min(d, 1.0);
}
void main() {
	vec2 z = vXY / uScale;
	float g = max(grid(z.x, 0.25), grid(z.y, 0.25)) * 0.35;
	float axes = max(1.0 - min(abs(z.x) / fwidth(z.x), 1.0), 1.0 - min(abs(z.y) / fwidth(z.y), 1.0));
	float rr = length(z);
	float circle = 1.0 - min(abs(rr - 1.0) / fwidth(rr), 1.0);
	float fade = 1.0 - smoothstep(1.2, 2.2, rr);
	vec3 col = vec3(0.004, 0.0045, 0.007) + vec3(0.025, 0.03, 0.045) * g * fade + vec3(0.06, 0.07, 0.1) * axes * fade + vec3(0.03, 0.08, 0.12) * circle;
	gl_FragColor = vec4(col, 1.0);
	#include <colorspace_fragment>
}`;

// --- Demo ------------------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	const bg = new THREE.Color(0x07080c);
	scene.background = bg;

	const params = {
		preset: 'Breathing Jordan' as Preset,
		n: 4,
		degree: 3,
		morph: true,
		amplitude: 0.35,
		speed: 0.5,
		adversary: 'off' as Adversary,
		relief: 1,
		color: 'phase' as 'phase' | 'height',
		column: true,
		labels: true,
		autoRotate: false,
		seed: 1,
	};

	// --- State ----------------------------------------------------------------------

	let base: CMat = shift(2);
	let morphB: CMat = cmat(2);
	let morphC: CMat = cmat(2);
	let p: Poly = { re: Float64Array.of(0, 1), im: Float64Array.of(0, 0) };
	let time = 0;
	let dirty = true;
	let aCur: CMat = cmat(2);
	const boundary = makeBoundary(NB);
	const searchBoundary = makeBoundary(128);
	let evaluation: Evaluation = { norm: 0, maxW: 1, ratio: 0, argmax: { value: 1, x: 0, y: 0 } };
	let bestSeen = 0;
	let reliefTarget = 1;

	// --- Scene objects ----------------------------------------------------------------

	// Floor: grid, axes, unit circle
	const floor = new THREE.Mesh(
		new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
		new THREE.ShaderMaterial({
			uniforms: { uScale: { value: S } },
			vertexShader: `varying vec2 vXY; void main(){ vXY = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
			fragmentShader: floorFrag,
		})
	);
	floor.position.y = -0.01;
	scene.add(floor);

	// Surface
	const gx = new Float32Array(G * G);
	const gy = new Float32Array(G * G);
	const absP = new Float32Array(G * G);
	const surfGeo = new THREE.PlaneGeometry(2 * HALF * S, 2 * HALF * S, G - 1, G - 1).rotateX(-Math.PI / 2);
	const sPos = surfGeo.attributes.position as THREE.BufferAttribute;
	for (let k = 0; k < G * G; k++) {
		gx[k] = sPos.getX(k) / S;
		gy[k] = -sPos.getZ(k) / S;
	}
	const aR = new THREE.BufferAttribute(new Float32Array(G * G), 1);
	const aPhase = new THREE.BufferAttribute(new Float32Array(G * G * 2), 2);
	const aIn = new THREE.BufferAttribute(new Float32Array(G * G), 1);
	for (const at of [aR, aPhase, aIn, sPos, surfGeo.attributes.normal as THREE.BufferAttribute]) at.setUsage(THREE.DynamicDrawUsage);
	surfGeo.setAttribute('aR', aR);
	surfGeo.setAttribute('aPhase', aPhase);
	surfGeo.setAttribute('aIn', aIn);
	const surfMat = new THREE.ShaderMaterial({
		uniforms: { uMode: { value: 0 }, uRatio: { value: 1 }, uCut: { value: CUT }, uBg: { value: bg } },
		vertexShader: surfaceVert,
		fragmentShader: surfaceFrag,
		side: THREE.DoubleSide,
	});
	const surface = new THREE.Mesh(surfGeo, surfMat);
	surface.frustumCulled = false;
	scene.add(surface);

	// Dark skirt around the surface so one cannot look under its raised rim
	const rim: number[] = [];
	for (let j = 0; j < G - 1; j++) rim.push(j); // top row
	for (let i = 0; i < G - 1; i++) rim.push(i * G + G - 1); // right column
	for (let j = G - 1; j > 0; j--) rim.push((G - 1) * G + j); // bottom row
	for (let i = G - 1; i > 0; i--) rim.push(i * G); // left column
	const skirtPos = new Float32Array((rim.length + 1) * 6);
	const skirtIdx: number[] = [];
	for (let k = 0; k < rim.length; k++) skirtIdx.push(2 * k, 2 * k + 2, 2 * k + 1, 2 * k + 1, 2 * k + 2, 2 * k + 3);
	const skirtGeo = new THREE.BufferGeometry();
	skirtGeo.setIndex(skirtIdx);
	skirtGeo.setAttribute('position', new THREE.BufferAttribute(skirtPos, 3).setUsage(THREE.DynamicDrawUsage));
	const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshBasicMaterial({ color: 0x0c0d13, side: THREE.DoubleSide }));
	skirt.frustumCulled = false;
	scene.add(skirt);
	function updateSkirt(): void {
		const pos = sPos.array as Float32Array;
		for (let k = 0; k <= rim.length; k++) {
			const v = rim[k % rim.length];
			const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2];
			skirtPos.set([x, -0.01, z, x, (aR.array as Float32Array)[v] < CUT ? y : -0.01, z], 6 * k);
		}
		skirtGeo.attributes.position.needsUpdate = true;
	}

	// Column over W (additive glass)
	const wallGeo = new THREE.BufferGeometry();
	const wallPos = new Float32Array((NB + 1) * 2 * 3);
	const wallT = new Float32Array((NB + 1) * 2);
	for (let k = 0; k <= NB; k++) {
		wallT[2 * k] = 0;
		wallT[2 * k + 1] = 1;
	}
	const wallIdx: number[] = [];
	for (let k = 0; k < NB; k++) {
		const a = 2 * k, b = 2 * k + 1, c = 2 * k + 2, d = 2 * k + 3;
		wallIdx.push(a, c, b, b, c, d);
	}
	wallGeo.setIndex(wallIdx);
	wallGeo.setAttribute('position', new THREE.BufferAttribute(wallPos, 3).setUsage(THREE.DynamicDrawUsage));
	wallGeo.setAttribute('aT', new THREE.BufferAttribute(wallT, 1));
	const wallMat = new THREE.ShaderMaterial({
		uniforms: { uColor: { value: COLORS.w.clone() }, uOpacity: { value: 0.32 } },
		vertexShader: wallVert,
		fragmentShader: wallFrag,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
	});
	const wall = new THREE.Mesh(wallGeo, wallMat);
	wall.frustumCulled = false;
	wall.renderOrder = 2;
	scene.add(wall);

	// Curves
	const lineMat = (color: THREE.Color, width: number, opacity = 1, dashed = false): LineMaterial => {
		const m = new LineMaterial({ color: color.getHex(), linewidth: width, transparent: opacity < 1, opacity, dashed, dashSize: 0.08, gapSize: 0.06 });
		return m;
	};
	const floorLoop = new Loop(NB, lineMat(COLORS.w, 3));
	const liftLoop = new Loop(NB, lineMat(COLORS.w.clone().lerp(COLORS.one, 0.4), 2.2));
	const ringOne = new Loop(NB, lineMat(COLORS.one, 2.2, 0.9));
	const ringGold = new Loop(NB, lineMat(COLORS.gold, 3.6));
	const ringTwo = new Loop(NB, lineMat(COLORS.two, 3));
	const ringCp = new Loop(NB, lineMat(COLORS.cp, 1.6, 0.7));
	for (const l of [floorLoop, liftLoop, ringOne, ringGold, ringTwo, ringCp]) scene.add(l.mesh);
	ringCp.mesh.renderOrder = 3;

	// Max point of |p| on W, eigenvalues
	const glowTex = (() => {
		const c = document.createElement('canvas');
		c.width = c.height = 64;
		const g = c.getContext('2d')!;
		const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
		grd.addColorStop(0, 'rgba(255,255,255,1)');
		grd.addColorStop(0.25, 'rgba(255,255,255,0.6)');
		grd.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grd;
		g.fillRect(0, 0, 64, 64);
		return new THREE.CanvasTexture(c);
	})();
	const maxDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const maxGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
	maxGlow.scale.setScalar(0.32);
	maxDot.add(maxGlow);
	scene.add(maxDot);
	const maxStem = new THREE.Line(
		new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
		new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.6 })
	);
	scene.add(maxStem);

	const eigMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.eig }), 6);
	eigMesh.frustumCulled = false;
	scene.add(eigMesh);
	const eigGlows: THREE.Sprite[] = [];
	for (let i = 0; i < 6; i++) {
		const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: COLORS.eig, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
		s.scale.setScalar(0.26);
		scene.add(s);
		eigGlows.push(s);
	}

	// Ring labels
	const labelRenderer = new CSS2DRenderer();
	labelRenderer.setSize(window.innerWidth, window.innerHeight);
	Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
	document.body.appendChild(labelRenderer.domElement);
	const makeLabel = (color: THREE.Color): CSS2DObject => {
		const div = document.createElement('div');
		Object.assign(div.style, {
			font: '11px/1.2 ui-monospace, monospace',
			color: css(color),
			textShadow: '0 0 4px #000, 0 0 2px #000',
			whiteSpace: 'nowrap',
			transform: 'translate(10px, 0)',
		});
		const obj = new CSS2DObject(div);
		obj.center.set(0, 0.5);
		scene.add(obj);
		return obj;
	};
	const labOne = makeLabel(COLORS.one);
	const labGold = makeLabel(COLORS.gold);
	const labTwo = makeLabel(COLORS.two);
	const labCp = makeLabel(COLORS.cp);
	labOne.element.textContent = 'max over W of |p|  (r = 1)';
	labTwo.element.textContent = '2 · max  (Crouzeix, proved 2026)';
	labCp.element.textContent = '(1+√2) · max  (Crouzeix–Palencia 2017)';

	// --- Postprocessing ------------------------------------------------------------------

	const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
	composer.setPixelRatio(renderer.getPixelRatio());
	composer.setSize(window.innerWidth, window.innerHeight);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.5, 0.82);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	window.addEventListener('resize', () => {
		composer.setSize(window.innerWidth, window.innerHeight);
		labelRenderer.setSize(window.innerWidth, window.innerHeight);
	});

	// --- Overlay ----------------------------------------------------------------------

	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '390px',
		padding: '10px 12px',
		background: 'rgba(12,13,19,0.86)',
		border: '1px solid #262a38',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	const head = document.createElement('div');
	const PW = 390, PH = 132;
	const plot = document.createElement('canvas');
	plot.width = PW * devicePixelRatio;
	plot.height = PH * devicePixelRatio;
	Object.assign(plot.style, { width: `${PW}px`, height: `${PH}px`, display: 'block', margin: '6px 0 4px' });
	const stats = document.createElement('div');
	Object.assign(stats.style, { font: '11.5px/1.5 ui-monospace, monospace' });
	const note = document.createElement('div');
	Object.assign(note.style, { marginTop: '6px', fontSize: '11px', color: '#8a90a0' });
	note.innerHTML =
		'<b style="color:#cfd3dc">What you see.</b> Floor = complex plane (unit circle drawn). ' +
		`<span style="color:${css(COLORS.w)}">Cyan</span>: the numerical range W(A) = {x*Ax : ‖x‖ = 1}, convex, containing the ` +
		`<span style="color:${css(COLORS.eig)}">eigenvalues</span>. Surface: height ∝ |p(z)| / max<sub>W</sub>|p| (drawn where |p| ≤ 3·max<sub>W</sub>|p|), hue = arg p(z). ` +
		'Over W it stays under the white ring; the <span style="color:#ffc14d">gold ring</span> is ‖p(A)‖ on the same scale. ' +
		'Theorem: gold never passes <span style="color:#ff4d5e">red (2)</span>. Jordan block + p(z) = z hits 2 exactly. ' +
		'A is rescaled to numerical radius 1; all values computed live (∂W sampled at 256 directions, so max<sub>W</sub> is accurate to ~1e-6). ' +
		'Illustration of the statement, not of the proof.';
	panel.append(head, plot, stats, note);
	document.body.appendChild(panel);
	const g2 = plot.getContext('2d')!;
	g2.scale(devicePixelRatio, devicePixelRatio);

	const HIST = 600;
	const hist = new Float32Array(HIST).fill(NaN);
	let histHead = 0;
	let histAcc = 0;

	function drawPlot(): void {
		g2.clearRect(0, 0, PW, PH);
		// Gauge: 0 .. 2.6
		const gx0 = 8, gx1 = PW - 14, gy = 30;
		const X = (v: number): number => gx0 + (Math.min(v, 2.6) / 2.6) * (gx1 - gx0);
		g2.fillStyle = '#1b1e2a';
		g2.fillRect(gx0, gy - 6, gx1 - gx0, 12);
		const grad = g2.createLinearGradient(gx0, 0, gx1, 0);
		grad.addColorStop(0, '#3b6cff');
		grad.addColorStop(0.38, '#56d6ff');
		grad.addColorStop(0.7, '#ffc14d');
		grad.addColorStop(0.77, '#ff4d5e');
		g2.fillStyle = grad;
		g2.fillRect(gx0, gy - 6, X(evaluation.ratio) - gx0, 12);
		const mark = (v: number, color: string, label: string, above: boolean): void => {
			g2.strokeStyle = color;
			g2.lineWidth = 1.5;
			g2.beginPath();
			g2.moveTo(X(v), gy - 10);
			g2.lineTo(X(v), gy + 10);
			g2.stroke();
			g2.fillStyle = color;
			g2.font = '10px ui-monospace, monospace';
			g2.textAlign = 'center';
			g2.fillText(label, X(v), above ? gy - 13 : gy + 20);
		};
		mark(1, '#d8dbe4', '1  normal A', true);
		mark(2, '#ff4d5e', '2', true);
		mark(SQRT2P1, '#a88bff', '1+√2', true);
		g2.fillStyle = '#ffc14d';
		g2.beginPath();
		const x = X(evaluation.ratio);
		g2.moveTo(x, gy + 7);
		g2.lineTo(x - 5, gy + 15);
		g2.lineTo(x + 5, gy + 15);
		g2.fill();
		if (bestSeen > 0) {
			g2.strokeStyle = 'rgba(255,193,77,0.6)';
			g2.setLineDash([2, 2]);
			g2.beginPath();
			g2.moveTo(X(bestSeen), gy - 7);
			g2.lineTo(X(bestSeen), gy + 7);
			g2.stroke();
			g2.setLineDash([]);
		}
		// History
		const hy0 = 58, hy1 = PH - 4;
		const Y = (v: number): number => hy1 - (Math.min(v, 2.6) / 2.6) * (hy1 - hy0);
		g2.fillStyle = '#12141c';
		g2.fillRect(gx0, hy0, gx1 - gx0, hy1 - hy0);
		for (const [v, c] of [
			[1, '#4a4f60'],
			[2, '#ff4d5e'],
			[SQRT2P1, '#6b5aa8'],
		] as [number, string][]) {
			g2.strokeStyle = c;
			g2.lineWidth = 1;
			g2.setLineDash(v === 2 ? [] : [3, 3]);
			g2.beginPath();
			g2.moveTo(gx0, Y(v));
			g2.lineTo(gx1, Y(v));
			g2.stroke();
		}
		g2.setLineDash([]);
		g2.strokeStyle = '#ffc14d';
		g2.lineWidth = 1.5;
		g2.beginPath();
		let pen = false;
		for (let i = 0; i < HIST; i++) {
			const v = hist[(histHead + i) % HIST];
			if (Number.isNaN(v)) {
				pen = false;
				continue;
			}
			const px = gx0 + (i / (HIST - 1)) * (gx1 - gx0);
			if (pen) g2.lineTo(px, Y(v));
			else g2.moveTo(px, Y(v));
			pen = true;
		}
		g2.stroke();
		g2.fillStyle = '#7d8392';
		g2.font = '10px ui-monospace, monospace';
		g2.textAlign = 'left';
		g2.fillText('ratio over the last 20 s', gx0 + 4, hy0 + 11);
	}

	const fmtC = (re: number, im: number): string => {
		if (Math.abs(im) < 5e-3) return re.toFixed(2);
		if (Math.abs(re) < 5e-3) return `${im.toFixed(2)}i`;
		return `(${re.toFixed(2)}${im < 0 ? '−' : '+'}${Math.abs(im).toFixed(2)}i)`;
	};
	function polyText(): string {
		const d = p.re.length - 1;
		const terms: string[] = [];
		for (let k = d; k >= 0; k--) {
			if (Math.hypot(p.re[k], p.im[k]) < 5e-3) continue;
			const c = fmtC(p.re[k], p.im[k]);
			const zk = k === 0 ? '' : k === 1 ? 'z' : `z${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`;
			terms.push(k > 0 && c === '1.00' ? zk : `${c}${zk}`);
		}
		const s = terms.join(' + ') || '0';
		return s.length > 54 ? `degree ${d}, complex coefficients` : s;
	}

	function updateText(): void {
		const r = evaluation.ratio;
		head.innerHTML =
			`<span style="font-size:13px"><b>‖p(A)‖ ≤ 2 · max<sub>z∈W(A)</sub> |p(z)|</b></span>` +
			`<span style="float:right;color:#8a90a0">n = ${aCur.n}</span>`;
		const ok = r <= 2 + 1e-9;
		stats.innerHTML =
			`p(z) = ${polyText()}<br>` +
			`‖p(A)‖₂ = ${evaluation.norm.toPrecision(6)} &nbsp; max<sub>W</sub>|p| = ${evaluation.maxW.toPrecision(6)}<br>` +
			`ratio = <b style="color:#ffc14d;font-size:13px">${r.toFixed(5)}</b> ` +
			`<span style="color:${ok ? '#7fdc9a' : '#ff4d5e'}">${ok ? '≤ 2 ✓' : '> 2 ?! (sampling)'}</span>` +
			` &nbsp; <span style="color:#8a90a0">best seen ${bestSeen.toFixed(5)}</span>`;
	}

	// --- Construction of A and p --------------------------------------------------------

	function randomPoly(d: number, rand: () => number): Poly {
		const re = new Float64Array(d + 1), im = new Float64Array(d + 1);
		// roots scattered around the unit disk give interesting landscapes
		const roots: [number, number][] = [];
		for (let k = 0; k < d; k++) {
			const r = 1.1 * Math.sqrt(rand()), a = 2 * Math.PI * rand();
			roots.push([r * Math.cos(a), r * Math.sin(a)]);
		}
		re[0] = 1;
		for (const [xr, xi] of roots) {
			// multiply by (z − root)
			for (let k = d; k >= 0; k--) {
				const prevR = k > 0 ? re[k - 1] : 0, prevI = k > 0 ? im[k - 1] : 0;
				const nr = prevR - (xr * re[k] - xi * im[k]);
				const ni = prevI - (xr * im[k] + xi * re[k]);
				re[k] = nr;
				im[k] = ni;
			}
		}
		return { re, im };
	}

	function identityPoly(): Poly {
		return { re: Float64Array.of(0, 1), im: Float64Array.of(0, 0) };
	}

	function randomDirection(n: number, rand: () => number): CMat {
		const m = randomMat(n, rand);
		let f = 0;
		for (let k = 0; k < n * n; k++) f += m.re[k] ** 2 + m.im[k] ** 2;
		return scaleMat(m, 1 / Math.sqrt(f));
	}

	function applyPreset(): void {
		const rand = mulberry32(params.seed * 7919 + 13);
		const n = params.preset.includes('Jordan') ? 2 : params.n;
		const fro = (m: CMat): number => {
			let f = 0;
			for (let k = 0; k < m.re.length; k++) f += m.re[k] ** 2 + m.im[k] ** 2;
			return Math.sqrt(f);
		};
		if (params.preset === 'Normal matrix') {
			const u = randomUnitary(n, rand);
			const er: number[] = [], ei: number[] = [];
			for (let i = 0; i < n; i++) {
				er.push(gauss(rand));
				ei.push(gauss(rand));
			}
			base = unitaryConj(u, er, ei);
			// morph inside the normal matrices with the same eigenbasis
			const dir = (): CMat => {
				const r: number[] = [], i: number[] = [];
				for (let k = 0; k < n; k++) {
					r.push(gauss(rand));
					i.push(gauss(rand));
				}
				const m = unitaryConj(u, r, i);
				return scaleMat(m, 1 / fro(m));
			};
			morphB = dir();
			morphC = dir();
		} else {
			base = params.preset === 'Random n×n' ? randomMat(n, rand) : shift(n);
			morphB = randomDirection(n, rand);
			morphC = randomDirection(n, rand);
		}
		const scale = fro(base);
		scaleMat(morphB, scale);
		scaleMat(morphC, scale);
		if (params.preset === 'Jordan block 2×2 (extremal)') params.morph = false;
		if (params.preset === 'Breathing Jordan') params.morph = true;
		if (params.preset.includes('Jordan') || params.preset === 'Shift n×n') {
			p = identityPoly();
			params.degree = 1;
		} else p = randomPoly(params.degree, rand);
		bestSeen = 0;
		hist.fill(NaN);
		fieldDirty = true;
		dirty = true;
		gui.controllersRecursive().forEach((c) => c.updateDisplay());
	}

	// A(t) = (base + amplitude · (cos φ B + sin φ C)), then rescaled to w(A) = 1
	function currentRaw(out: CMat): CMat {
		const n = base.n;
		const amp = params.morph ? params.amplitude : 0;
		const c = amp * Math.cos(time), s = amp * Math.sin(time);
		for (let k = 0; k < n * n; k++) {
			out.re[k] = base.re[k] + c * morphB.re[k] + s * morphC.re[k];
			out.im[k] = base.im[k] + c * morphB.im[k] + s * morphC.im[k];
		}
		return out;
	}

	// Boundary of W(raw), then rescale both to numerical radius 1
	function normalise(raw: CMat, b: Boundary): number {
		numericalRange(raw, b);
		const w = Math.max(numericalRadius(b), 1e-9);
		for (let k = 0; k < b.count; k++) {
			b.x[k] /= w;
			b.y[k] /= w;
			b.support[k] /= w;
		}
		scaleMat(raw, 1 / w);
		return w;
	}

	// --- Adversary: (1+1)-ES hill climbing on the ratio ------------------------------------

	const advRand = mulberry32(99);
	let sigma = 0.15;
	let advRatio = 0;
	function advReset(): void {
		sigma = 0.15;
		advRatio = 0;
	}

	function evalCandidate(pc: Poly, a: CMat, b: Boundary): number {
		return crouzeixRatio(pc, a, b, 8).ratio;
	}

	function adversaryStep(budgetMs: number): void {
		const t0 = performance.now();
		const withA = params.adversary === 'climb p and A';
		const n = base.n;
		// incumbent (re-evaluated: W may be moving under it)
		if (withA) {
			const raw = copyMat(base);
			normalise(raw, searchBoundary);
			advRatio = evalCandidate(p, raw, searchBoundary);
		} else advRatio = evalCandidate(p, aCur, boundary);
		let iters = 0;
		while (performance.now() - t0 < budgetMs || iters === 0) {
			iters++;
			const d = p.re.length;
			let pn = 0;
			for (let k = 0; k < d; k++) pn += p.re[k] ** 2 + p.im[k] ** 2;
			pn = Math.sqrt(pn);
			const pc: Poly = { re: new Float64Array(d), im: new Float64Array(d) };
			for (let k = 0; k < d; k++) {
				pc.re[k] = p.re[k] + sigma * pn * gauss(advRand);
				pc.im[k] = p.im[k] + sigma * pn * gauss(advRand);
			}
			let r: number;
			let rawC: CMat | null = null;
			if (withA) {
				rawC = copyMat(base);
				let f = 0;
				for (let k = 0; k < n * n; k++) f += base.re[k] ** 2 + base.im[k] ** 2;
				const sa = sigma * Math.sqrt(f / (n * n));
				for (let k = 0; k < n * n; k++) {
					rawC.re[k] += sa * gauss(advRand);
					rawC.im[k] += sa * gauss(advRand);
				}
				const raw = copyMat(rawC);
				normalise(raw, searchBoundary);
				r = evalCandidate(pc, raw, searchBoundary);
			} else r = evalCandidate(pc, aCur, boundary);
			if (r > advRatio) {
				advRatio = r;
				p = pc;
				if (rawC) {
					// keep the raw matrix at a fixed scale
					let f = 0;
					for (let k = 0; k < n * n; k++) f += rawC.re[k] ** 2 + rawC.im[k] ** 2;
					base = scaleMat(rawC, 1 / Math.sqrt(f));
				}
				sigma = Math.min(sigma * 1.6, 0.5);
			} else sigma = Math.max(sigma * 0.93, 2e-4);
		}
		// normalise p (the ratio is scale invariant)
		let pn = 0;
		for (let k = 0; k < p.re.length; k++) pn = Math.max(pn, Math.hypot(p.re[k], p.im[k]));
		for (let k = 0; k < p.re.length; k++) {
			p.re[k] /= pn;
			p.im[k] /= pn;
		}
		fieldDirty = true;
		dirty = true;
	}

	// --- Field and geometry updates ---------------------------------------------------------

	let fieldDirty = true;
	const tmp2 = [0, 0];
	function computeField(): void {
		const ph = aPhase.array as Float32Array;
		for (let k = 0; k < G * G; k++) {
			polyEval(p, gx[k], gy[k], tmp2);
			const m = Math.hypot(tmp2[0], tmp2[1]);
			absP[k] = m;
			ph[2 * k] = m > 0 ? tmp2[0] / m : 1;
			ph[2 * k + 1] = m > 0 ? tmp2[1] / m : 0;
		}
		aPhase.needsUpdate = true;
		fieldDirty = false;
	}

	const cutC = new Float64Array(NCUT), cutS = new Float64Array(NCUT), cutH = new Float64Array(NCUT);
	const heights = new Float32Array(G * G);
	function updateSurface(relief: number): void {
		const M = Math.max(evaluation.maxW, 1e-12);
		const pos = sPos.array as Float32Array;
		const rr = aR.array as Float32Array;
		const inn = aIn.array as Float32Array;
		const step = NB / NCUT;
		for (let j = 0; j < NCUT; j++) {
			const k = j * step;
			cutC[j] = Math.cos(boundary.theta[k]);
			cutS[j] = Math.sin(boundary.theta[k]);
			cutH[j] = boundary.support[k];
		}
		for (let k = 0; k < G * G; k++) {
			const r = absP[k] / M;
			rr[k] = r;
			const h = heightOf(r) * H0 * relief;
			heights[k] = h;
			pos[3 * k + 1] = h;
			const x = gx[k], y = gy[k];
			let d = -Infinity;
			for (let j = 0; j < NCUT; j++) {
				const v = x * cutC[j] - y * cutS[j] - cutH[j];
				if (v > d) d = v;
			}
			inn[k] = d < -0.012 ? 1 : d > 0.012 ? 0 : 0.5 - d / 0.024;
		}
		// normals by central differences
		const nor = (surfGeo.attributes.normal as THREE.BufferAttribute).array as Float32Array;
		const dx = (2 * HALF * S) / (G - 1);
		for (let i = 0; i < G; i++) {
			for (let j = 0; j < G; j++) {
				const k = i * G + j;
				const hl = heights[i * G + Math.max(j - 1, 0)], hr = heights[i * G + Math.min(j + 1, G - 1)];
				const hu = heights[Math.max(i - 1, 0) * G + j], hd = heights[Math.min(i + 1, G - 1) * G + j];
				// rows run along −z (top of the plane = far side)
				let nx = -(hr - hl) / (2 * dx), nz = -(hd - hu) / (2 * dx), ny = 1;
				const l = Math.hypot(nx, ny, nz);
				nx /= l;
				nz /= l;
				nor[3 * k] = nx;
				nor[3 * k + 1] = ny / l;
				nor[3 * k + 2] = nz;
			}
		}
		sPos.needsUpdate = true;
		aR.needsUpdate = true;
		aIn.needsUpdate = true;
		(surfGeo.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
		updateSkirt();
	}

	const wx = new Float32Array(NB), wz = new Float32Array(NB), wh = new Float32Array(NB);
	function updateCurves(relief: number): void {
		const M = Math.max(evaluation.maxW, 1e-12);
		for (let k = 0; k < NB; k++) {
			wx[k] = boundary.x[k] * S;
			wz[k] = -boundary.y[k] * S;
			wh[k] = heightOf(polyAbs(p, boundary.x[k], boundary.y[k]) / M) * H0 * relief + 0.012;
		}
		floorLoop.set(wx, wz, 0.005);
		liftLoop.set(wx, wz, wh);
		const show = relief > 0.05;
		const top = 2.0 * H0 * relief;
		ringOne.set(wx, wz, H0 * relief);
		ringGold.set(wx, wz, Math.min(heightOf(evaluation.ratio), LIN) * H0 * relief);
		ringTwo.set(wx, wz, top);
		ringCp.set(wx, wz, SQRT2P1 * H0 * relief);
		for (const l of [ringOne, ringGold, ringTwo, ringCp]) l.mesh.visible = show && params.column;
		ringGold.mesh.visible = show;
		for (let k = 0; k <= NB; k++) {
			const kk = k % NB;
			wallPos.set([wx[kk], 0, wz[kk], wx[kk], SQRT2P1 * H0 * relief * 1.04, wz[kk]], 6 * k);
		}
		wall.geometry.attributes.position.needsUpdate = true;
		wall.visible = show && params.column;

		// labels at the right-most boundary point
		let kr = 0;
		for (let k = 1; k < NB; k++) if (wx[k] - 0.3 * wz[k] > wx[kr] - 0.3 * wz[kr]) kr = k;
		const lx = wx[kr] + 0.05, lz = wz[kr];
		labOne.position.set(lx, H0 * relief, lz);
		labGold.position.set(lx, Math.min(heightOf(evaluation.ratio), LIN) * H0 * relief, lz);
		labTwo.position.set(lx, top, lz);
		labCp.position.set(lx, SQRT2P1 * H0 * relief, lz);
		labGold.element.textContent = `‖p(A)‖ = ${evaluation.ratio.toFixed(4)} · max`;
		// avoid overlapping labels: hide "max" label when gold sits on it
		const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.16;
		labOne.visible = show && params.labels && params.column && !near(evaluation.ratio, 1);
		labTwo.visible = show && params.labels && params.column && !near(evaluation.ratio, 2);
		labCp.visible = show && params.labels && params.column;
		labGold.visible = show && params.labels;

		// max point and its stem
		const mx = evaluation.argmax.x * S, mz = -evaluation.argmax.y * S;
		maxDot.position.set(mx, H0 * relief + 0.012, mz);
		maxStem.position.set(mx, 0, mz);
		maxStem.scale.set(1, Math.max(H0 * relief, 1e-3), 1);
		maxStem.computeLineDistances();
	}

	const eigM = new THREE.Matrix4();
	function updateEigen(relief: number): void {
		const e = eigenvalues(aCur);
		const M = Math.max(evaluation.maxW, 1e-12);
		for (let i = 0; i < 6; i++) {
			if (i < aCur.n) {
				const x = e.re[i] * S, z = -e.im[i] * S;
				const y = heightOf(polyAbs(p, e.re[i], e.im[i]) / M) * H0 * relief + 0.03;
				eigM.makeTranslation(x, y, z);
				eigGlows[i].position.set(x, y, z);
				eigGlows[i].visible = true;
			} else {
				eigM.makeScale(0, 0, 0);
				eigGlows[i].visible = false;
			}
			eigMesh.setMatrixAt(i, eigM);
		}
		eigMesh.instanceMatrix.needsUpdate = true;
	}

	// --- Frame -------------------------------------------------------------------------

	let lastRelief = -1;
	function recompute(): void {
		const raw = currentRaw(cmat(base.n));
		normalise(raw, boundary);
		aCur = raw;
		evaluation = crouzeixRatio(p, aCur, boundary, 24);
		bestSeen = Math.max(bestSeen, evaluation.ratio);
	}

	// --- GUI --------------------------------------------------------------------------------

	const fM = gui.addFolder('Matrix A');
	fM.add(params, 'preset', PRESETS).name('preset').onChange(() => applyPreset());
	fM.add(params, 'n', 2, 6, 1).name('n (shift, normal, random)').onFinishChange(() => {
		if (params.preset.includes('Jordan')) params.preset = 'Random n×n';
		applyPreset();
	});
	fM.add(
		{
			newA: () => {
				params.seed++;
				const keep = p;
				applyPreset();
				if (!params.preset.includes('Jordan') && params.preset !== 'Shift n×n') p = keep;
				fieldDirty = true;
			},
		},
		'newA'
	).name('new random A');
	const fP = gui.addFolder('Polynomial p');
	fP.add(params, 'degree', 1, 8, 1).name('degree').onFinishChange(() => {
		p = randomPoly(params.degree, mulberry32(params.seed * 31 + params.degree));
		fieldDirty = true;
		dirty = true;
		bestSeen = 0;
	});
	fP.add(
		{
			rnd: () => {
				params.seed++;
				p = randomPoly(params.degree, mulberry32(params.seed * 31 + params.degree));
				fieldDirty = true;
				dirty = true;
				bestSeen = 0;
			},
		},
		'rnd'
	).name('random p (roots in the disk)');
	fP.add(
		{
			z: () => {
				p = identityPoly();
				params.degree = 1;
				fieldDirty = true;
				dirty = true;
				bestSeen = 0;
				gui.controllersRecursive().forEach((c) => c.updateDisplay());
			},
		},
		'z'
	).name('p(z) = z');
	fP.add(params, 'adversary', ['off', 'climb p', 'climb p and A'] as Adversary[])
		.name('adversary')
		.onChange((v: Adversary) => {
			advReset();
			if (v === 'climb p and A') {
				base = currentRaw(cmat(base.n));
				params.morph = false;
				gui.controllersRecursive().forEach((c) => c.updateDisplay());
			}
		});

	const fA = gui.addFolder('Animation');
	fA.add(params, 'morph').name('morph A (W breathes)').onChange(() => (dirty = true));
	fA.add(params, 'amplitude', 0, 1, 0.01).name('morph amplitude').onChange(() => (dirty = true));
	fA.add(params, 'speed', 0, 2, 0.01).name('speed');
	fA.add(params, 'autoRotate').name('auto-rotate camera');

	const fV = gui.addFolder('View');
	fV.add(params, 'color', ['phase', 'height']).name('surface colour').onChange((v: string) => (surfMat.uniforms.uMode.value = v === 'phase' ? 0 : 1));
	fV.add(params, 'column').name('column + rings').onChange(() => (dirty = true));
	fV.add(params, 'labels').name('ring labels').onChange(() => (dirty = true));
	fV.add({ toggle: () => (reliefTarget = reliefTarget > 0.5 ? 0 : 1) }, 'toggle').name('3D ⇄ flat map');

	// --- Start ------------------------------------------------------------------------

	applyPreset();
	camera.position.set(3.9, 6.0, 6.0);
	controls.target.set(0, 0.85, 0);
	controls.autoRotateSpeed = 0.6;
	controls.update();

	return {
		update(delta) {
			const dt = Math.min(delta, 0.1);
			controls.autoRotate = params.autoRotate;
			if (params.morph && params.speed > 0) {
				time += dt * params.speed;
				dirty = true;
			}
			if (params.adversary === 'climb p and A' && params.morph) {
				base = currentRaw(cmat(base.n));
				params.morph = false;
				gui.controllersRecursive().forEach((c) => c.updateDisplay());
			}
			if (params.adversary !== 'off') adversaryStep(params.adversary === 'climb p' ? 6 : 8);
			if (dirty) recompute();
			if (fieldDirty) computeField();
			params.relief += (reliefTarget - params.relief) * Math.min(1, dt * 3);
			if (Math.abs(params.relief - reliefTarget) < 1e-3) params.relief = reliefTarget;
			if (dirty || params.relief !== lastRelief) {
				updateSurface(params.relief);
				updateCurves(params.relief);
				updateEigen(params.relief);
				surfMat.uniforms.uRatio.value = evaluation.ratio;
				lastRelief = params.relief;
			}
			dirty = false;
			histAcc += dt;
			if (histAcc >= 1 / 30) {
				histAcc = 0;
				hist[histHead] = evaluation.ratio;
				histHead = (histHead + 1) % HIST;
			}
			drawPlot();
			updateText();
		},
		render() {
			composer.render();
			labelRenderer.render(scene, camera);
		},
	};
};
