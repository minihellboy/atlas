import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';
import {
	Adversary,
	clampToDisk,
	convexHull,
	CriticalSolver,
	insideHull,
	makePreset,
	mulberry32,
	sendovDistances,
	type PresetName,
} from './sendov/poly';

// Sendov's conjecture (Sendov 1958; proved 2026): if every root of a complex
// polynomial p lies in the closed unit disk, then every root has a critical
// point (a root of p′) at distance ≤ 1.
//
// Two layers share the complex plane z = x + iy ↦ world (x, ·, −y):
//  • the plate (y = 0): unit disk, roots (draggable), critical points, the
//    link from each root to its nearest critical point, the unit circle
//    around the worst root, the convex hull of the roots (Gauss–Lucas);
//  • the landscape below: height F·tanh(log|p(z)| / F), colored by arg p.
//    log|p| is harmonic off the roots, so apart from the pits (roots) its
//    only stationary points are saddles, and these are exactly the critical
//    points of p with p ≠ 0. tanh is monotone, so it keeps them.
// Critical points come from the Aberth–Ehrlich iteration on p′ (poly.ts).

const MAXN = 12;
const R_DOM = 1.6; // landscape domain radius
const F = 2; // tanh compression of log|p|
const CIRCLE_SEG = 96;

const COL_ROOT = new THREE.Color(0xff7a5c);
const COL_WORST = new THREE.Color(0xffd166);
const COL_CRIT = new THREE.Color(0x63e6ff);
const COL_HULL = new THREE.Color(0xb39cff);

// Link color by distance: teal (0) -> yellow (0.7) -> red (1)
function distColor(d: number, out: THREE.Color): THREE.Color {
	const a = new THREE.Color(0x3fd0c9), b = new THREE.Color(0xffd166), c = new THREE.Color(0xff5a5f);
	if (d < 0.7) return out.copy(a).lerp(b, d / 0.7);
	return out.copy(b).lerp(c, Math.min(1, (d - 0.7) / 0.3));
}

// Fat line segments with a fixed capacity, updated in place every frame
class DynLines {
	readonly mesh: LineSegments2;
	readonly pos: Float32Array;
	readonly col?: Float32Array;
	private geometry: LineSegmentsGeometry;
	constructor(max: number, material: LineMaterial, colors = false) {
		this.pos = new Float32Array(max * 6);
		this.geometry = new LineSegmentsGeometry().setPositions(this.pos);
		if (colors) {
			this.col = new Float32Array(max * 6);
			this.geometry.setColors(this.col);
		}
		this.mesh = new LineSegments2(this.geometry, material);
		this.mesh.frustumCulled = false;
	}
	commit(count: number): void {
		this.geometry.instanceCount = count;
		(this.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
		if (this.col) (this.geometry.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
	}
}

const landscapeVertex = /* glsl */ `
	uniform vec2 uRoots[${MAXN}];
	uniform int uN;
	uniform float uScale;
	uniform float uOffset;
	varying vec2 vZ;
	void main() {
		vec2 z = vec2(position.x, -position.z);
		vZ = z;
		float h = 0.0;
		for (int k = 0; k < ${MAXN}; k++) {
			if (k >= uN) break;
			vec2 d = z - uRoots[k];
			h += 0.5 * log(dot(d, d) + 1e-12);
		}
		float y = uOffset + uScale * ${F.toFixed(1)} * tanh(clamp(h / ${F.toFixed(1)}, -9.0, 9.0));
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, y, position.z, 1.0);
	}
`;

const landscapeFragment = /* glsl */ `
	uniform vec2 uRoots[${MAXN}];
	uniform int uN;
	uniform float uScale;
	uniform float uContours;
	uniform vec3 uLight;
	varying vec2 vZ;
	vec3 palette(float t) {
		return 0.48 + 0.32 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
	}
	float isoline(float c, float width) {
		float fw = fwidth(c);
		float f = abs(fract(c - 0.5) - 0.5) / max(fw * width, 1e-6);
		return (1.0 - clamp(f, 0.0, 1.0)) * smoothstep(0.5, 0.15, fw);
	}
	void main() {
		vec2 z = vZ;
		float h = 0.0;
		vec2 g = vec2(0.0);
		vec2 ph = vec2(1.0, 0.0);
		for (int k = 0; k < ${MAXN}; k++) {
			if (k >= uN) break;
			vec2 d = z - uRoots[k];
			float dd = dot(d, d) + 1e-12;
			h += 0.5 * log(dd);
			g += d / dd; // gradient of log|z - r|
			vec2 u = d * inversesqrt(dd);
			ph = vec2(ph.x * u.x - ph.y * u.y, ph.x * u.y + ph.y * u.x);
		}
		float t = tanh(clamp(h / ${F.toFixed(1)}, -9.0, 9.0));
		vec2 dg = uScale * (1.0 - t * t) * g;
		vec3 N = normalize(vec3(-dg.x, 1.0, dg.y));
		float arg = atan(ph.y, ph.x) / 6.28318 + 0.5;
		vec3 base = palette(arg);
		float diff = max(dot(N, uLight), 0.0);
		vec3 V = normalize(vec3(0.0, 1.0, 0.6));
		float spec = pow(max(dot(N, normalize(uLight + V)), 0.0), 40.0);
		vec3 col = base * (0.3 + 0.8 * diff) + 0.25 * spec;
		// level curves of log|p| (dark) and of arg p (light): the latter are the
		// steepest-descent lines into the pits, and they cross at the saddles
		col = mix(col, col * 0.35, uContours * 0.8 * isoline(h / 0.5 + 0.5, 1.2));
		col = mix(col, vec3(1.0), uContours * 0.18 * isoline(arg * float(uN) * 2.0, 1.0));
		float r = length(z);
		col *= mix(1.0, 0.55, smoothstep(1.0, 1.03, r));
		float ring = 1.0 - smoothstep(0.0, 1.5 * fwidth(r), abs(r - 1.0));
		col = mix(col, vec3(0.95), 0.6 * ring);
		col *= smoothstep(${R_DOM.toFixed(2)}, ${(R_DOM - 0.12).toFixed(2)}, r);
		gl_FragColor = vec4(col, 1.0);
	}
`;

type Mode = 'idle' | 'wander' | 'adversary';

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	scene.background = new THREE.Color(0x0b0d12);
	camera.position.set(0, 2.35, 2.9);
	controls.target.set(0, -0.5, 0);
	controls.update();

	scene.add(new THREE.HemisphereLight(0xffffff, 0x303644, 1.4));
	const sun = new THREE.DirectionalLight(0xffffff, 1.8);
	sun.position.set(2, 4, 3);
	scene.add(sun);

	const params = {
		degree: 7,
		preset: 'random' as PresetName,
		wander: true,
		wanderSpeed: 0.35,
		view3d: true,
		heightScale: 0.35,
		contours: true,
		circles: true,
		links: true,
		hull: true,
		landscape: true,
		autoRotate: false,
	};

	// --- State -----------------------------------------------------------------------

	let n = params.degree;
	let seed = 3;
	const roots = new Float64Array(2 * MAXN);
	const target = new Float64Array(2 * MAXN);
	let easeRate = 6;
	// Finite-time glide to exact targets (exponential easing never lands exactly,
	// and near zⁿ − 1 a perturbation δ already splits the critical points by ~δ^{1/(n−1)})
	const glideFrom = new Float64Array(2 * MAXN);
	let glideT = 1;
	function glide(dest: ArrayLike<number>): void {
		glideFrom.set(roots);
		target.set(dest);
		glideT = 0;
	}
	let mode: Mode = params.wander ? 'wander' : 'idle';
	let wanderTime = 0;
	let dragging = -1;
	let hover = -1;
	const solver = new CriticalSolver();
	let crit: Float64Array = new Float64Array(0);
	let dist = sendovDistances(roots, 1, crit);
	let hull: number[] = [];
	let hullOk = 0;
	let adversary: Adversary | null = null;
	let advBudget = 0;
	let advNote = '';
	const record = { D: 0, n: 0 };

	// Smooth random path per root for the wander mode
	const wanderPar: number[][] = [];
	const wr = mulberry32(99);
	for (let k = 0; k < MAXN; k++) wanderPar.push(Array.from({ length: 10 }, () => wr()));
	function wanderTarget(k: number, t: number, out: Float64Array): void {
		const p = wanderPar[k];
		const f1 = 0.35 + 0.5 * p[0], f2 = 0.35 + 0.5 * p[1], f3 = 0.9 + 0.8 * p[2], f4 = 0.9 + 0.8 * p[3];
		let x = 0.78 * Math.cos(f1 * t + 6.28 * p[4]) + 0.32 * Math.cos(f3 * t + 6.28 * p[5]);
		let y = 0.78 * Math.sin(f2 * t + 6.28 * p[6]) + 0.32 * Math.sin(f4 * t + 6.28 * p[7]);
		const m = Math.hypot(x, y);
		if (m > 1) {
			x /= m;
			y /= m;
		}
		out[2 * k] = x;
		out[2 * k + 1] = y;
	}

	function applyPreset(): void {
		const r = makePreset(params.preset, n, mulberry32(seed * 7919 + n));
		stopAdversary();
		glide(r);
		if (mode === 'wander') {
			params.wander = false;
			mode = 'idle';
		}
	}

	function setDegree(m: number): void {
		const rand = mulberry32(seed * 31 + m);
		for (let k = n; k < m; k++) {
			// new roots grow out of the centroid toward a random point of the disk
			let cx = 0, cy = 0;
			for (let j = 0; j < n; j++) {
				cx += roots[2 * j];
				cy += roots[2 * j + 1];
			}
			roots[2 * k] = cx / n + 0.01 * (rand() - 0.5);
			roots[2 * k + 1] = cy / n + 0.01 * (rand() - 0.5);
			const rad = Math.sqrt(rand()), t = 6.283 * rand();
			target[2 * k] = rad * Math.cos(t);
			target[2 * k + 1] = rad * Math.sin(t);
		}
		n = m;
		stopAdversary();
		glide(target);
		if (mode === 'idle' && (params.preset === 'roots of unity' || params.preset === 'zⁿ − z' || params.preset === 'near-extremal')) applyPreset();
	}

	// --- Landscape ---------------------------------------------------------------------

	const uniforms = {
		uRoots: { value: Array.from({ length: MAXN }, () => new THREE.Vector2()) },
		uN: { value: n },
		uScale: { value: params.heightScale },
		uOffset: { value: 0 },
		uContours: { value: 1 },
		uLight: { value: new THREE.Vector3(0.45, 0.8, 0.4).normalize() },
	};
	const landscapeGeometry = (() => {
		const rings = 150, segs = 280;
		const pos: number[] = [0, 0, 0];
		const index: number[] = [];
		for (let i = 1; i <= rings; i++) {
			const r = R_DOM * Math.pow(i / rings, 0.9);
			for (let j = 0; j < segs; j++) {
				const t = (2 * Math.PI * j) / segs;
				pos.push(r * Math.cos(t), 0, -r * Math.sin(t));
			}
		}
		const at = (i: number, j: number): number => 1 + (i - 1) * segs + (j % segs);
		for (let j = 0; j < segs; j++) index.push(0, at(1, j), at(1, j + 1));
		for (let i = 1; i < rings; i++)
			for (let j = 0; j < segs; j++) {
				index.push(at(i, j), at(i + 1, j), at(i + 1, j + 1));
				index.push(at(i, j), at(i + 1, j + 1), at(i, j + 1));
			}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setIndex(index);
		return g;
	})();
	const landscape = new THREE.Mesh(
		landscapeGeometry,
		new THREE.ShaderMaterial({ uniforms, vertexShader: landscapeVertex, fragmentShader: landscapeFragment, side: THREE.DoubleSide })
	);
	landscape.frustumCulled = false;
	scene.add(landscape);

	let scaleNow = params.heightScale; // animated toward 0 in 2D view
	const offsetFor = (s: number): number => -0.14 - s * F;
	function heightAt(x: number, y: number): number {
		let h = 0;
		for (let k = 0; k < n; k++) h += 0.5 * Math.log((x - roots[2 * k]) ** 2 + (y - roots[2 * k + 1]) ** 2 + 1e-12);
		return offsetFor(scaleNow) + scaleNow * F * Math.tanh(Math.max(-9, Math.min(9, h / F)));
	}

	// --- Plate -------------------------------------------------------------------------

	const plate = new THREE.Group();
	scene.add(plate);
	const disk = new THREE.Mesh(
		new THREE.CircleGeometry(1, 128).rotateX(-Math.PI / 2),
		new THREE.MeshBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })
	);
	plate.add(disk);

	const circlePts = (cx: number, cy: number, r: number, out: Float32Array, o: number, y = 0.003): number => {
		for (let s = 0; s < CIRCLE_SEG; s++) {
			const a = (2 * Math.PI * s) / CIRCLE_SEG, b = (2 * Math.PI * (s + 1)) / CIRCLE_SEG;
			out[o++] = cx + r * Math.cos(a);
			out[o++] = y;
			out[o++] = -(cy + r * Math.sin(a));
			out[o++] = cx + r * Math.cos(b);
			out[o++] = y;
			out[o++] = -(cy + r * Math.sin(b));
		}
		return o;
	};
	{
		// unit circle and axes
		const unit = new DynLines(CIRCLE_SEG, new LineMaterial({ color: 0xffffff, linewidth: 2.2 }));
		circlePts(0, 0, 1, unit.pos, 0);
		unit.commit(CIRCLE_SEG);
		plate.add(unit.mesh);
		const axes = new DynLines(2, new LineMaterial({ color: 0xffffff, linewidth: 1, transparent: true, opacity: 0.18 }));
		axes.pos.set([-R_DOM, 0.001, 0, R_DOM, 0.001, 0, 0, 0.001, -R_DOM, 0, 0.001, R_DOM]);
		axes.commit(2);
		plate.add(axes.mesh);
	}

	const circlesAll = new DynLines(MAXN * CIRCLE_SEG, new LineMaterial({ color: 0x8fa3d6, linewidth: 1, transparent: true, opacity: 0.28, depthWrite: false }));
	const worstCircle = new DynLines(CIRCLE_SEG, new LineMaterial({ color: COL_WORST.getHex(), linewidth: 2.6 }));
	const links = new DynLines(MAXN, new LineMaterial({ vertexColors: true, linewidth: 3 }), true);
	const hullLines = new DynLines(MAXN, new LineMaterial({ color: COL_HULL.getHex(), linewidth: 1.6, transparent: true, opacity: 0.8 }));
	const drops = new DynLines(2 * MAXN, new LineMaterial({ vertexColors: true, linewidth: 1.2, transparent: true, opacity: 0.55, depthWrite: false }), true);
	plate.add(circlesAll.mesh, worstCircle.mesh, hullLines.mesh, links.mesh);
	scene.add(drops.mesh);

	const hullFillPos = new Float32Array(MAXN * 9);
	const hullFillGeometry = new THREE.BufferGeometry();
	hullFillGeometry.setAttribute('position', new THREE.BufferAttribute(hullFillPos, 3));
	const hullFill = new THREE.Mesh(
		hullFillGeometry,
		new THREE.MeshBasicMaterial({ color: COL_HULL, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide })
	);
	hullFill.frustumCulled = false;
	plate.add(hullFill);

	const rootMesh = new THREE.InstancedMesh(
		new THREE.SphereGeometry(0.048, 24, 16),
		new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, emissive: 0x2a0d06 }),
		MAXN
	);
	const critMesh = new THREE.InstancedMesh(
		new THREE.OctahedronGeometry(0.04),
		new THREE.MeshStandardMaterial({ color: COL_CRIT, roughness: 0.3, emissive: 0x0b4a58 }),
		MAXN
	);
	const saddleMesh = new THREE.InstancedMesh(
		new THREE.TorusGeometry(0.05, 0.012, 8, 32).rotateX(Math.PI / 2),
		new THREE.MeshBasicMaterial({ color: COL_CRIT }),
		MAXN
	);
	const pitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 16, 10), new THREE.MeshBasicMaterial({ color: COL_ROOT }), MAXN);
	const halo = new THREE.Mesh(
		new THREE.RingGeometry(0.075, 0.095, 40).rotateX(-Math.PI / 2),
		new THREE.MeshBasicMaterial({ color: COL_WORST, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
	);
	scene.add(rootMesh, critMesh, saddleMesh, pitMesh, halo);

	// --- Overlays ------------------------------------------------------------------------

	const label = document.createElement('div');
	Object.assign(label.style, {
		position: 'absolute',
		font: '600 12px/1 ui-monospace, monospace',
		color: '#0b0d12',
		background: '#ffd166',
		padding: '3px 5px',
		borderRadius: '4px',
		pointerEvents: 'none',
		transform: 'translate(-50%, -50%)',
		whiteSpace: 'nowrap',
	});
	document.body.appendChild(label);

	const hud = document.createElement('div');
	Object.assign(hud.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '330px',
		padding: '10px 12px',
		background: 'rgba(11, 13, 18, 0.84)',
		border: '1px solid #262b36',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
	});
	document.body.appendChild(hud);
	const hudText = document.createElement('div');
	hud.appendChild(hudText);
	const chart = document.createElement('canvas');
	const CW = 330, CH = 84;
	chart.width = CW * 2;
	chart.height = CH * 2;
	Object.assign(chart.style, { width: `${CW}px`, height: `${CH}px`, display: 'block', margin: '6px 0 2px' });
	hud.appendChild(chart);
	const ctx = chart.getContext('2d')!;
	const hudStatus = document.createElement('div');
	hud.appendChild(hudStatus);
	const about = document.createElement('details');
	about.innerHTML = `
		<summary style="cursor:pointer;color:#9aa1ad;margin-top:6px">what you see</summary>
		<div style="color:#9aa1ad;font-size:11px;margin-top:4px">
			<b style="color:#ff7a5c">●</b> roots z<sub>k</sub> of p, draggable inside |z| &le; 1.
			<b style="color:#63e6ff">◆</b> critical points (roots of p&prime;), computed live by the Aberth&ndash;Ehrlich iteration.
			Each root is linked to its nearest critical point; the theorem says every link has length &le; 1,
			i.e. the unit circle around each root (<b style="color:#ffd166">gold</b>: the worst root) contains a critical point.<br>
			Below: the landscape of log|p(z)| (height squashed by tanh, which keeps stationary points), colored by arg p.
			log|p| is harmonic away from the roots, so besides the pits at the roots its only stationary points are saddles
			(<b style="color:#63e6ff">○</b>): exactly the critical points that are not also roots.
			Dark curves: |p| = const; light curves: arg p = const.<br>
			<b style="color:#b39cff">Violet</b>: convex hull of the roots, which contains every critical point (Gauss&ndash;Lucas).<br>
			z<sup>n</sup> &minus; 1 is the equality case: all n &minus; 1 critical points sit at 0, every root at distance exactly 1.
			&ldquo;Try to break it&rdquo; runs simulated annealing on the roots to maximise the worst distance.
			It never exceeds 1; for larger n it often stalls near z<sup>n</sup> &minus; z (worst root at 0, D = n<sup>&minus;1/(n&minus;1)</sup>).<br>
			An illustration of the statement, not of the 2026 proof. Numerics: an m-fold cluster of critical points is
			only determined to ~&epsilon;<sup>1/m</sup> in double precision; clusters at that rounding level are drawn at their centroid.
		</div>`;
	hud.appendChild(about);

	const history = new Float32Array(360);
	let histLen = 0, histAcc = 0;

	function drawChart(): void {
		const s = 2;
		ctx.setTransform(s, 0, 0, s, 0, 0);
		ctx.clearRect(0, 0, CW, CH);
		const top = 10, bottom = CH - 14;
		const yOf = (d: number): number => bottom - (d / 1.1) * (bottom - top);
		// per-root bars
		const bw = 120;
		const step = bw / MAXN;
		ctx.font = '9px ui-monospace, monospace';
		ctx.fillStyle = '#6f7684';
		ctx.fillText('per root', 0, CH - 3);
		const c = new THREE.Color();
		for (let k = 0; k < n; k++) {
			const d = dist.d[k];
			distColor(d, c);
			ctx.fillStyle = k === dist.worst ? '#ffd166' : `#${c.getHexString()}`;
			const x = k * step + 1;
			ctx.fillRect(x, yOf(d), step - 2.5, bottom - yOf(d));
		}
		// history of the max
		const hx0 = bw + 18, hw = CW - hx0 - 4;
		ctx.fillStyle = '#6f7684';
		ctx.fillText('max over roots, last 12 s', hx0, CH - 3);
		ctx.strokeStyle = '#ffd166';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		for (let i = 0; i < histLen; i++) {
			const x = hx0 + hw - ((histLen - 1 - i) / (history.length - 1)) * hw;
			const y = yOf(history[(histStart + i) % history.length]);
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
		// the bound
		ctx.strokeStyle = '#ff5a5f';
		ctx.setLineDash([4, 3]);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, yOf(1));
		ctx.lineTo(CW, yOf(1));
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.fillStyle = '#ff5a5f';
		ctx.fillText('1', CW - 8, yOf(1) - 3);
		ctx.strokeStyle = '#2a2f3a';
		ctx.beginPath();
		ctx.moveTo(0, bottom + 0.5);
		ctx.lineTo(CW, bottom + 0.5);
		ctx.stroke();
	}
	let histStart = 0;
	function pushHistory(v: number): void {
		if (histLen < history.length) history[histLen++] = v;
		else {
			history[histStart] = v;
			histStart = (histStart + 1) % history.length;
		}
	}

	function updateHud(): void {
		const D = dist.max;
		const w = dist.worst;
		const zr = roots[2 * w], zi = roots[2 * w + 1];
		const fmtz = (x: number, y: number): string => `${x.toFixed(2)} ${y < 0 ? '−' : '+'} ${Math.abs(y).toFixed(2)}i`;
		hudText.innerHTML = `
			<div style="font-weight:600;color:#fff;margin-bottom:3px">Sendov's conjecture &mdash; a theorem since 2026</div>
			<div>p(z) = &prod;(z &minus; z<sub>k</sub>), degree ${n}, all |z<sub>k</sub>| &le; 1 &middot; ${n - 1} critical points</div>
			<div style="margin-top:4px;font:13px ui-monospace, monospace">max<sub>k</sub> dist(z<sub>k</sub>, crit) =
				<b style="color:#ffd166;font-size:15px">${D.toFixed(4)}</b> <span style="color:#7fd67a">&le; 1</span></div>
			<div style="color:#9aa1ad">worst root z = ${fmtz(zr, zi)} (|z| = ${Math.hypot(zr, zi).toFixed(3)})</div>`;
		const glOk = hullOk === n - 1;
		hudStatus.innerHTML = `
			<div>Gauss&ndash;Lucas: ${hullOk}/${n - 1} critical points in the hull ${glOk ? '<span style="color:#7fd67a">✓</span>' : '<span style="color:#ff6b6b">✗</span>'}</div>
			${advNote ? `<div style="color:#ffb38a">${advNote}</div>` : ''}
			${record.n ? `<div style="color:#9aa1ad">largest D seen by the adversary this session: ${record.D.toFixed(5)} (n = ${record.n})</div>` : ''}`;
	}

	// --- Adversary -----------------------------------------------------------------------

	function startAdversary(): void {
		if (dragging >= 0) return;
		params.wander = false;
		mode = 'adversary';
		// Start from the current roots, unless they are already (near) extremal
		const start = dist.max > 0.999 ? makePreset('random', n, mulberry32(seed * 101)) : roots;
		adversary = new Adversary(start, n, seed++ * 13 + 1, 30000);
		advBudget = 0;
		easeRate = 14;
	}
	function stopAdversary(): void {
		if (!adversary) return;
		finishAdversary();
	}
	function finishAdversary(): void {
		if (!adversary) return;
		const a = adversary;
		glide(a.best);
		if (a.bestD > record.D) {
			record.D = a.bestD;
			record.n = a.n;
		}
		advNote = `annealing ${a.done ? 'finished' : 'stopped'}: best D = ${a.bestD.toFixed(5)} after ${a.steps} trials (never above 1)`;
		adversary = null;
		if (mode === 'adversary') mode = 'idle';
	}

	// --- Interaction ---------------------------------------------------------------------

	const canvas = renderer.domElement;
	const raycaster = new THREE.Raycaster();
	const ndc = new THREE.Vector2();
	const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
	const hit = new THREE.Vector3();
	const tmpV = new THREE.Vector3();

	function screenOf(x: number, y: number, z: number, out: THREE.Vector2): THREE.Vector2 {
		tmpV.set(x, y, z).project(camera);
		const rect = canvas.getBoundingClientRect();
		return out.set(rect.left + ((tmpV.x + 1) / 2) * rect.width, rect.top + ((1 - tmpV.y) / 2) * rect.height);
	}
	const sp = new THREE.Vector2();
	function pickRoot(ev: PointerEvent): number {
		let best = -1, bd = 16;
		for (let k = 0; k < n; k++) {
			screenOf(roots[2 * k], 0, -roots[2 * k + 1], sp);
			const d = Math.hypot(sp.x - ev.clientX, sp.y - ev.clientY);
			if (d < bd) {
				bd = d;
				best = k;
			}
		}
		return best;
	}
	function planePoint(ev: PointerEvent): boolean {
		const rect = canvas.getBoundingClientRect();
		ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(ndc, camera);
		return raycaster.ray.intersectPlane(plane, hit) !== null;
	}

	canvas.addEventListener(
		'pointerdown',
		(ev) => {
			if (ev.button !== 0) return;
			const k = pickRoot(ev);
			if (k < 0) return;
			dragging = k;
			controls.enabled = false;
			canvas.setPointerCapture(ev.pointerId);
			if (mode === 'adversary') stopAdversary();
		},
		{ capture: true }
	);
	canvas.addEventListener('pointermove', (ev) => {
		if (dragging >= 0) {
			if (planePoint(ev)) {
				roots[2 * dragging] = target[2 * dragging] = hit.x;
				roots[2 * dragging + 1] = target[2 * dragging + 1] = -hit.z;
				clampToDisk(roots, dragging);
				clampToDisk(target, dragging);
			}
			return;
		}
		const h = pickRoot(ev);
		if (h !== hover) {
			hover = h;
			canvas.style.cursor = h >= 0 ? 'grab' : '';
		}
	});
	const endDrag = (): void => {
		if (dragging < 0) return;
		dragging = -1;
		controls.enabled = true;
	};
	canvas.addEventListener('pointerup', endDrag);
	canvas.addEventListener('pointercancel', endDrag);

	// --- GUI -----------------------------------------------------------------------------

	const polyFolder = gui.addFolder('Polynomial');
	polyFolder
		.add(params, 'degree', 2, MAXN, 1)
		.name('degree n')
		.onChange((m: number) => setDegree(m));
	polyFolder
		.add(params, 'preset', ['roots of unity', 'zⁿ − z', 'random', 'clustered', 'boundary root', 'two clusters', 'near-extremal'])
		.name('preset')
		.onChange(applyPreset);
	polyFolder
		.add(
			{
				again: () => {
					seed++;
					applyPreset();
				},
			},
			'again'
		)
		.name('new sample of preset');

	const motionFolder = gui.addFolder('Motion');
	motionFolder
		.add(params, 'wander')
		.name('wander')
		.listen()
		.onChange((v: boolean) => {
			if (v) {
				stopAdversary();
				mode = 'wander';
				easeRate = 1.5;
			} else if (mode === 'wander') mode = 'idle';
		});
	motionFolder.add(params, 'wanderSpeed', 0.05, 1.5, 0.01).name('wander speed');
	motionFolder
		.add(
			{
				breakIt: () => (adversary ? stopAdversary() : startAdversary()),
			},
			'breakIt'
		)
		.name('try to break it (anneal) / stop');

	const viewFolder = gui.addFolder('View');
	viewFolder.add(params, 'view3d').name('3D landscape').onChange(startCameraMove);
	viewFolder.add(params, 'heightScale', 0.08, 0.8, 0.01).name('height scale');
	viewFolder.add(params, 'landscape').name('show landscape');
	viewFolder.add(params, 'contours').name('contours');
	viewFolder.add(params, 'circles').name('unit circles');
	viewFolder.add(params, 'links').name('nearest links');
	viewFolder.add(params, 'hull').name('convex hull');
	viewFolder.add(params, 'autoRotate').name('auto-rotate');

	// Camera moves between the 3D view and the top-down 2D view
	let camMove = 1;
	const camFrom = new THREE.Vector3(), camTo = new THREE.Vector3();
	const tgtFrom = new THREE.Vector3(), tgtTo = new THREE.Vector3();
	function startCameraMove(): void {
		camFrom.copy(camera.position);
		tgtFrom.copy(controls.target);
		if (params.view3d) {
			camTo.set(0, 2.35, 2.9);
			tgtTo.set(0, -0.5, 0);
		} else {
			camTo.set(0, 4.4, 0.001);
			tgtTo.set(0, -0.1, 0);
		}
		camMove = 0;
		controls.enableRotate = params.view3d;
	}

	// --- Start -------------------------------------------------------------------------

	{
		const r = makePreset('random', n, mulberry32(seed * 7919 + n));
		roots.set(r);
		target.set(r);
	}
	if (mode === 'wander') {
		for (let k = 0; k < n; k++) wanderTarget(k, 0, target);
		roots.set(target);
	}

	const m4 = new THREE.Matrix4();
	const pitY = new Float64Array(MAXN);
	const col = new THREE.Color();
	const v2 = new THREE.Vector2();

	function updateVisuals(): void {
		const s = scaleNow;
		uniforms.uN.value = n;
		uniforms.uScale.value = s;
		uniforms.uOffset.value = offsetFor(s);
		uniforms.uContours.value = params.contours ? 1 : 0;
		for (let k = 0; k < n; k++) uniforms.uRoots.value[k].set(roots[2 * k], roots[2 * k + 1]);
		landscape.visible = params.landscape;

		const w = dist.worst;
		// roots
		rootMesh.count = n;
		pitMesh.count = n;
		for (let k = 0; k < n; k++) {
			const x = roots[2 * k], z = -roots[2 * k + 1];
			const sc = k === dragging ? 1.35 : k === hover ? 1.2 : 1;
			m4.makeScale(sc, sc, sc).setPosition(x, 0.0, z);
			rootMesh.setMatrixAt(k, m4);
			rootMesh.setColorAt(k, k === w ? COL_WORST : COL_ROOT);
			// the mesh cannot resolve the bottom of a log pit, so mark it where it can
			pitY[k] = heightAt(roots[2 * k] + 0.03, roots[2 * k + 1]);
			m4.makeTranslation(x, pitY[k], z);
			pitMesh.setMatrixAt(k, m4);
		}
		rootMesh.instanceMatrix.needsUpdate = true;
		rootMesh.instanceColor!.needsUpdate = true;
		pitMesh.instanceMatrix.needsUpdate = true;
		pitMesh.visible = params.landscape && s > 0.02;
		halo.position.set(roots[2 * w], 0.004, -roots[2 * w + 1]);
		halo.scale.setScalar(1 + 0.12 * Math.sin(performance.now() / 180));

		// critical points and their saddles
		const m = n - 1;
		critMesh.count = m;
		saddleMesh.count = m;
		let o = 0;
		for (let j = 0; j < m; j++) {
			const x = crit[2 * j], y = crit[2 * j + 1];
			m4.makeTranslation(x, 0, -y);
			critMesh.setMatrixAt(j, m4);
			const hy = heightAt(x, y);
			m4.makeTranslation(x, hy + 0.004, -y);
			saddleMesh.setMatrixAt(j, m4);
			drops.pos.set([x, 0, -y, x, hy, -y], o * 6);
			drops.col!.set([COL_CRIT.r, COL_CRIT.g, COL_CRIT.b, COL_CRIT.r, COL_CRIT.g, COL_CRIT.b], o * 6);
			o++;
		}
		for (let k = 0; k < n; k++) {
			const x = roots[2 * k], z = -roots[2 * k + 1];
			drops.pos.set([x, 0, z, x, pitY[k], z], o * 6);
			drops.col!.set([COL_ROOT.r, COL_ROOT.g, COL_ROOT.b, COL_ROOT.r * 0.5, COL_ROOT.g * 0.5, COL_ROOT.b * 0.5], o * 6);
			o++;
		}
		drops.commit(o);
		drops.mesh.visible = params.landscape && s > 0.02;
		saddleMesh.visible = params.landscape && s > 0.02;
		critMesh.instanceMatrix.needsUpdate = true;
		saddleMesh.instanceMatrix.needsUpdate = true;

		// unit circles
		let c = 0;
		if (params.circles) for (let k = 0; k < n; k++) if (k !== w) c = circlePts(roots[2 * k], roots[2 * k + 1], 1, circlesAll.pos, c, 0.002);
		circlesAll.commit(c / 6);
		circlePts(roots[2 * w], roots[2 * w + 1], 1, worstCircle.pos, 0, 0.005);
		worstCircle.commit(CIRCLE_SEG);

		// links
		for (let k = 0; k < n; k++) {
			const j = dist.nearest[k];
			links.pos.set([roots[2 * k], 0.006, -roots[2 * k + 1], crit[2 * j], 0.006, -crit[2 * j + 1]], k * 6);
			distColor(dist.d[k], col);
			links.col!.set([col.r, col.g, col.b, col.r, col.g, col.b], k * 6);
		}
		links.commit(n);
		links.mesh.visible = params.links;

		// hull
		const hcount = hull.length;
		for (let i = 0; i < hcount; i++) {
			const a = hull[i], b = hull[(i + 1) % hcount];
			hullLines.pos.set([roots[2 * a], 0.004, -roots[2 * a + 1], roots[2 * b], 0.004, -roots[2 * b + 1]], i * 6);
			hullFillPos.set([roots[2 * hull[0]], 0.001, -roots[2 * hull[0] + 1], roots[2 * a], 0.001, -roots[2 * a + 1], roots[2 * b], 0.001, -roots[2 * b + 1]], i * 9);
		}
		hullLines.commit(hcount >= 2 ? hcount : 0);
		hullFillGeometry.setDrawRange(0, hcount >= 3 ? hcount * 3 : 0);
		(hullFillGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
		hullLines.mesh.visible = hullFill.visible = params.hull;

		// distance label at the middle of the worst link
		const j = dist.nearest[w];
		screenOf((roots[2 * w] + crit[2 * j]) / 2, 0.01, -(roots[2 * w + 1] + crit[2 * j + 1]) / 2, v2);
		label.style.left = `${v2.x}px`;
		label.style.top = `${v2.y}px`;
		label.textContent = dist.max.toFixed(3);
	}

	let hudTimer = 0;

	return {
		update(delta) {
			const dt = Math.min(delta, 0.05);

			// targets
			if (mode === 'wander') {
				wanderTime += dt * params.wanderSpeed;
				for (let k = 0; k < n; k++) if (k !== dragging) wanderTarget(k, wanderTime, target);
				easeRate = Math.min(6, easeRate + dt * 2);
			} else if (mode === 'adversary' && adversary) {
				advBudget += dt * 5000;
				const steps = Math.floor(advBudget);
				advBudget -= steps;
				adversary.step(steps);
				target.set(adversary.x);
				advNote = `annealing&hellip; ${adversary.steps}/${adversary.total} trials, current ${adversary.cur.toFixed(4)}, best ${adversary.bestD.toFixed(5)}`;
				if (adversary.done) finishAdversary();
			}

			// move roots toward their targets
			if (glideT < 1 && mode === 'idle') {
				glideT = Math.min(1, glideT + dt / 0.9);
				const e = glideT * glideT * (3 - 2 * glideT);
				for (let k = 0; k < 2 * n; k++) if (k >> 1 !== dragging) roots[k] = glideT === 1 ? target[k] : glideFrom[k] + (target[k] - glideFrom[k]) * e;
			} else {
				const t = 1 - Math.exp(-dt * easeRate);
				for (let k = 0; k < n; k++) {
					if (k === dragging) continue;
					roots[2 * k] += (target[2 * k] - roots[2 * k]) * t;
					roots[2 * k + 1] += (target[2 * k + 1] - roots[2 * k + 1]) * t;
					clampToDisk(roots, k);
				}
			}

			// the math
			crit = solver.solve(roots, n);
			dist = sendovDistances(roots, n, crit, dist);
			hull = convexHull(roots, n);
			hullOk = 0;
			for (let j = 0; j < n - 1; j++) if (insideHull(roots, hull, crit[2 * j], crit[2 * j + 1], 1e-7)) hullOk++;

			// view transitions
			const goal = params.view3d ? params.heightScale : 0;
			scaleNow += (goal - scaleNow) * (1 - Math.exp(-dt * 4));
			if (camMove < 1) {
				camMove = Math.min(1, camMove + dt / 1.1);
				const e = camMove * camMove * (3 - 2 * camMove);
				camera.position.lerpVectors(camFrom, camTo, e);
				controls.target.lerpVectors(tgtFrom, tgtTo, e);
			}
			controls.autoRotate = params.autoRotate && dragging < 0;
			controls.autoRotateSpeed = 0.6;

			updateVisuals();

			histAcc += dt;
			if (histAcc >= 1 / 30) {
				histAcc = 0;
				pushHistory(dist.max);
			}
			drawChart();
			hudTimer -= dt;
			if (hudTimer <= 0) {
				updateHud();
				hudTimer = 0.1;
			}
		},
	};
};
