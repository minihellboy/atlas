import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { DemoSetup } from '../types';
import { gaussian, HardSphereGas, initialState, mulberry32, radiusFor, type Preset } from './boltzmann/gas';
import { cssColor, LUT, lutIndex } from './boltzmann/colors';
import { ksDistance, maxwellBaseline, maxwellPdf, phaseSpaceH, VelocityEntropy } from './boltzmann/stats';

// A hard-sphere gas: N elastic billiard balls in a box, simulated exactly
// (event-driven, see boltzmann/gas.ts). The microscopic dynamics is
// reversible and conserves energy, yet the statistics of the velocities
// relax irreversibly to the Maxwell–Boltzmann law and Boltzmann's H decreases.
// Lanford (1975) proved that in the Boltzmann–Grad limit (N → ∞, r → 0 with
// N r² fixed) the one-particle density follows the Boltzmann equation for a
// short time; Deng–Hani–Ma (2024) proved it for as long as the Boltzmann
// solution exists, and (2025) continued on to the fluid equations.

const MAX_N = 4000;
const DT = 0.05; // snapshot / statistics interval in simulation time
const SNAP_BYTES = 24e6; // memory for the Loschmidt snapshot ring
const BUDGET = 40000; // max events per frame (the simulation slows down rather than the page)

// --- Small canvas chart helper -------------------------------------------------------

function makeChart(parent: HTMLElement, w: number, h: number): CanvasRenderingContext2D {
	const c = document.createElement('canvas');
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	c.width = w * dpr;
	c.height = h * dpr;
	Object.assign(c.style, { width: `${w}px`, height: `${h}px`, display: 'block', marginTop: '4px' });
	parent.appendChild(c);
	const ctx = c.getContext('2d')!;
	ctx.scale(dpr, dpr);
	return ctx;
}

const FONT = '10px ui-monospace, SFMono-Regular, Menlo, monospace';

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	scene.background = new THREE.Color(0x0a0c12);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.22;
	scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1420, 0.45));
	const key = new THREE.DirectionalLight(0xffffff, 2.4);
	key.position.set(3, 5, 2);
	scene.add(key);
	const rim = new THREE.DirectionalLight(0x88aaff, 0.8);
	rim.position.set(-4, -1, -3);
	scene.add(rim);

	camera.position.set(2.7, 1.7, 3.5);
	controls.target.set(0, -0.05, 0);
	controls.autoRotateSpeed = 0.35;

	const params = {
		preset: 'same speed' as Preset,
		N: 1500,
		lambda: 0.2,
		seed: 1,
		playing: true,
		speed: 0.4, // simulation time per second
		noise: 0, // Loschmidt perturbation
		reverseAt: 0.8,
		tracer: true,
		color: 'speed' as 'speed' | 'v_x',
		rotate: true,
		box: true,
	};

	// --- Box (unit cube scaled to [-1, 1]³) --------------------------------------

	const world = new THREE.Group();
	world.scale.setScalar(2);
	world.position.setScalar(-1);
	scene.add(world);

	const glass = new THREE.Mesh(
		new THREE.BoxGeometry(1, 1, 1),
		new THREE.MeshPhysicalMaterial({
			color: 0x6f8cff,
			transparent: true,
			opacity: 0.075,
			roughness: 0.15,
			metalness: 0,
			side: THREE.BackSide,
			depthWrite: false,
		})
	);
	glass.position.setScalar(0.5);
	world.add(glass);

	const edgePos: number[] = [];
	for (let a = 0; a < 3; a++) {
		for (const u of [0, 1]) {
			for (const v of [0, 1]) {
				const p = [0, 0, 0];
				const q = [0, 0, 0];
				p[(a + 1) % 3] = q[(a + 1) % 3] = u;
				p[(a + 2) % 3] = q[(a + 2) % 3] = v;
				q[a] = 1;
				edgePos.push(...p, ...q);
			}
		}
	}
	const edgeGeo = new LineSegmentsGeometry().setPositions(edgePos);
	const edges = new LineSegments2(edgeGeo, new LineMaterial({ color: 0x9fb6ff, linewidth: 1.6, transparent: true, opacity: 0.45 }));
	world.add(edges);

	// --- Spheres -------------------------------------------------------------------

	const sphereMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.05 });
	const spheres = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), sphereMat, MAX_N);
	spheres.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	spheres.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * MAX_N), 3);
	spheres.instanceColor.setUsage(THREE.DynamicDrawUsage);
	spheres.frustumCulled = false;
	world.add(spheres);

	// Tracer: one particle drawn white, with its exact piecewise-linear path
	const trailMat = new LineMaterial({ color: 0xffffff, linewidth: 2.2, transparent: true, opacity: 0.9, vertexColors: true });
	const tracerBall = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd27a, emissiveIntensity: 0.9, roughness: 0.3 }));
	world.add(tracerBall);
	let trail: Line2 | null = null;
	const TRAIL_POINTS = 40;

	// --- HUD -----------------------------------------------------------------------

	const hud = document.createElement('div');
	Object.assign(hud.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '330px',
		padding: '8px 10px 9px',
		background: 'rgba(10, 12, 18, 0.84)',
		border: '1px solid #262b38',
		borderRadius: '6px',
		font: '11.5px/1.4 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	document.body.appendChild(hud);
	const stats = document.createElement('div');
	hud.appendChild(stats);
	const W = 330;
	const histCtx = makeChart(hud, W, 104);
	const hCtx = makeChart(hud, W, 74);
	const fieldCtx = makeChart(hud, W, 64);
	const loschCtx = makeChart(hud, W, 64);
	const about = document.createElement('div');
	Object.assign(about.style, { marginTop: '6px', color: '#8a909c', fontSize: '10.5px', lineHeight: '1.35' });
	about.innerHTML = `Exact event-driven billiards: straight flights, elastic collisions; nothing prefers a direction of time.
		Deng&ndash;Hani&ndash;Ma: as N&rarr;&infin; with N&middot;r&sup2; fixed, the one-particle density obeys the Boltzmann equation
		for as long as its solution exists (Lanford 1975: short times), and on to the fluid equations. A finite-N illustration, not the proof.
		&Delta;H = Boltzmann's H = &int;f log f minus its equilibrium value, estimated from the particles (x,v: 6D nearest neighbours; v: histogram),
		each calibrated on an exact equilibrium sample of the same size.`;
	hud.appendChild(about);

	// --- State ---------------------------------------------------------------------

	let gas!: HardSphereGas;
	let theta = 1 / 3; // kT/m = ⟨|v|²⟩/3, fixed by energy conservation
	let E0 = 1;
	let entropy!: VelocityEntropy;
	let baseline = 0; // velocity-histogram H of exact Maxwell samples (same N)
	let baselineXV = 0; // phase-space H of exact equilibrium samples (same M)
	let snaps: Float64Array[] = [];
	let snapIndex: Int32Array = new Int32Array(0); // which grid step k each ring slot holds
	let k = 0; // last grid step taken (time k·DT)
	let reverseK = -1; // grid step of the last reversal
	let reverseRequested = false;
	let autoReverseK = -1;
	let reversals: number[] = [];
	let deviation: number[] = []; // log10 rms deviation, one per DT after a reversal
	// ΔH = H − (the same estimator on an exact equilibrium sample): ≈ 0 once relaxed
	const series = { t: [] as number[], H: [] as number[], Hxv: [] as number[], ks: [] as number[] };
	const KL_M = 800; // particles used by the phase-space estimator
	const klBaseline = (N: number, r: number): number => {
		const rng = mulberry32(params.seed + 7);
		const M = Math.min(N, KL_M);
		const x = new Float64Array(3 * M), v = new Float64Array(3 * M);
		let sum = 0;
		for (let t = 0; t < 4; t++) {
			for (let j = 0; j < 3 * M; j++) {
				x[j] = r + (1 - 2 * r) * rng();
				v[j] = Math.sqrt(theta) * gaussian(rng);
			}
			sum += phaseSpaceH(x, v, M, 0.5) / 4;
		}
		return sum;
	};
	let lastKs = 1;
	const pos = new Float32Array(3 * MAX_N);
	const speeds = new Float64Array(MAX_N);
	let maxRelDE = 0;

	const reset = (): void => {
		const N = params.N;
		const r = radiusFor(N, params.lambda);
		const s = initialState(params.preset, N, r, params.seed);
		gas = new HardSphereGas(N, r, s.positions, s.velocities);
		E0 = gas.kineticEnergy();
		theta = (2 * E0) / (3 * N);
		entropy = new VelocityEntropy(theta);
		baseline = maxwellBaseline(N, theta, mulberry32(params.seed + 99), gaussian);
		baselineXV = klBaseline(N, r);
		const cap = Math.max(40, Math.min(400, Math.floor(SNAP_BYTES / (24 * N))));
		snaps = Array.from({ length: cap }, () => new Float64Array(3 * N));
		snapIndex = new Int32Array(cap).fill(-1);
		k = 0;
		reverseK = -1;
		reverseRequested = false;
		autoReverseK = -1;
		reversals = [];
		deviation = [];
		series.t.length = series.H.length = series.Hxv.length = series.ks.length = 0;
		maxRelDE = 0;
		spheres.count = N;
		takeSnapshot(0);
		gas.trail.length = 0;
		gas.trail.push(gas.x0[0], gas.x0[1], gas.x0[2]);
	};

	const sortedSpeeds = (): Float64Array => {
		const N = gas.N;
		const s = speeds.subarray(0, N);
		for (let i = 0; i < N; i++) s[i] = Math.hypot(gas.v[3 * i], gas.v[3 * i + 1], gas.v[3 * i + 2]);
		return s.sort();
	};

	const doReverse = (): void => {
		const eps = params.noise;
		const rng = mulberry32(params.seed * 7919 + k);
		gas.reverse(
			eps > 0
				? (v, j) => {
						// Tilt the velocity by an angle ~ε, keeping its speed
						const s = Math.hypot(v[j], v[j + 1], v[j + 2]);
						v[j] += eps * s * gaussian(rng);
						v[j + 1] += eps * s * gaussian(rng);
						v[j + 2] += eps * s * gaussian(rng);
						const f = s / Math.hypot(v[j], v[j + 1], v[j + 2]);
						v[j] *= f;
						v[j + 1] *= f;
						v[j + 2] *= f;
					}
				: undefined
		);
		reverseK = k;
		reversals.push(k * DT);
		deviation = [-16];
	};

	function takeSnapshot(step: number): void {
		const slot = step % snaps.length;
		gas.positionsAt(step * DT, snaps[slot]);
		snapIndex[slot] = step;

		// Statistics along the way
		lastKs = ksDistance(sortedSpeeds(), theta);
		series.t.push(step * DT);
		series.H.push(entropy.estimate(gas.v, gas.N) - baseline);
		// The 6D estimator is O(M²): every other snapshot
		series.Hxv.push(step % 2 === 0 ? phaseSpaceH(snaps[slot], gas.v, Math.min(gas.N, KL_M), 0.5) - baselineXV : NaN);
		series.ks.push(lastKs);
		if (series.t.length > 6000) for (const a of [series.t, series.H, series.Hxv, series.ks]) a.splice(0, 3000);
		maxRelDE = Math.max(maxRelDE, Math.abs(gas.kineticEnergy() / E0 - 1));

		// After a reversal, compare with the mirror-image moment before it
		if (reverseK >= 0 && step > reverseK) {
			const m = 2 * reverseK - step;
			const ms = ((m % snaps.length) + snaps.length) % snaps.length;
			if (m >= 0 && snapIndex[ms] === m) {
				const p = snaps[slot], q = snaps[ms];
				let e = 0;
				for (let j = 0; j < 3 * gas.N; j++) e += (p[j] - q[j]) ** 2;
				deviation.push(Math.log10(Math.max(1e-17, Math.sqrt(e / gas.N))));
			}
		}

		if (reverseRequested || step === autoReverseK) {
			reverseRequested = false;
			autoReverseK = -1;
			doReverse();
		}
	}

	const step = (simDt: number): void => {
		const target = gas.t + simDt;
		const start = gas.events;
		for (;;) {
			const tNext = (k + 1) * DT;
			const budget = BUDGET - (gas.events - start);
			if (budget <= 0) break;
			if (tNext > target) {
				gas.advance(target, budget);
				break;
			}
			if (!gas.advance(tNext, budget)) break;
			k++;
			takeSnapshot(k);
		}
	};

	// --- Drawing -------------------------------------------------------------------

	const updateSpheres = (): void => {
		const N = gas.N;
		gas.positionsAt(gas.t, pos);
		const m = spheres.instanceMatrix.array as Float32Array;
		const c = spheres.instanceColor!.array as Float32Array;
		const r = gas.r;
		const vrms = Math.sqrt(3 * theta);
		for (let i = 0; i < N; i++) {
			const o = 16 * i;
			m[o] = r;
			m[o + 1] = m[o + 2] = m[o + 3] = m[o + 4] = 0;
			m[o + 5] = r;
			m[o + 6] = m[o + 7] = m[o + 8] = m[o + 9] = 0;
			m[o + 10] = r;
			m[o + 11] = 0;
			m[o + 12] = pos[3 * i];
			m[o + 13] = pos[3 * i + 1];
			m[o + 14] = pos[3 * i + 2];
			m[o + 15] = 1;
			if (params.color === 'speed') {
				const s = Math.hypot(gas.v[3 * i], gas.v[3 * i + 1], gas.v[3 * i + 2]) / vrms;
				const li = 3 * lutIndex(s);
				c[3 * i] = LUT[li];
				c[3 * i + 1] = LUT[li + 1];
				c[3 * i + 2] = LUT[li + 2];
			} else {
				// Diverging: v_x < 0 blue, v_x > 0 orange
				const u = Math.max(-1, Math.min(1, gas.v[3 * i] / vrms / 1.2));
				const a = Math.abs(u);
				const [tr, tg, tb] = u < 0 ? [0.2, 0.45, 1.0] : [1.0, 0.55, 0.18];
				c[3 * i] = 0.5 + (tr - 0.5) * a;
				c[3 * i + 1] = 0.52 + (tg - 0.52) * a;
				c[3 * i + 2] = 0.58 + (tb - 0.58) * a;
			}
		}
		// The tracer replaces instance 0
		tracerBall.visible = params.tracer;
		if (params.tracer) {
			m[0] = m[5] = m[10] = 0;
			tracerBall.position.set(pos[0], pos[1], pos[2]);
			tracerBall.scale.setScalar(r * 1.3);
		}
		spheres.instanceMatrix.needsUpdate = true;
		spheres.instanceColor!.needsUpdate = true;
	};

	let trailKey = '';
	const updateTrail = (): void => {
		if (!params.tracer) {
			if (trail) trail.visible = false;
			return;
		}
		const t = gas.trail;
		const n0 = Math.max(0, t.length / 3 - TRAIL_POINTS);
		const ptsArr: number[] = [];
		for (let j = n0; j < t.length / 3; j++) ptsArr.push(t[3 * j], t[3 * j + 1], t[3 * j + 2]);
		ptsArr.push(pos[0], pos[1], pos[2]);
		if (ptsArr.length < 6) return;
		const n = ptsArr.length / 3;
		const key = `${n}:${t.length}`;
		const colors: number[] = [];
		for (let j = 0; j < n; j++) {
			const f = Math.pow(j / (n - 1), 1.5);
			colors.push(0.2 + 0.8 * f, 0.16 + 0.66 * f, 0.1 + 0.38 * f);
		}
		if (!trail || key !== trailKey) {
			if (trail) {
				world.remove(trail);
				trail.geometry.dispose();
			}
			const g = new LineGeometry();
			g.setPositions(ptsArr);
			g.setColors(colors);
			trail = new Line2(g, trailMat);
			trail.frustumCulled = false;
			world.add(trail);
			trailKey = key;
		} else {
			// Only the head moved: patch the last vertex in place
			const start = trail.geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute;
			const buf = start.data.array as Float32Array;
			const o = (n - 2) * 6 + 3;
			buf[o] = pos[0];
			buf[o + 1] = pos[1];
			buf[o + 2] = pos[2];
			start.data.needsUpdate = true;
		}
		trail.visible = true;
	};

	const drawHistogram = (): void => {
		const ctx = histCtx;
		const w = W, h = 104;
		ctx.clearRect(0, 0, w, h);
		const vrms = Math.sqrt(3 * theta);
		const BINS = 40, SM = 2.5; // speeds in units of v_rms
		const counts = new Float64Array(BINS);
		const N = gas.N;
		for (let i = 0; i < N; i++) {
			const s = Math.hypot(gas.v[3 * i], gas.v[3 * i + 1], gas.v[3 * i + 2]) / vrms;
			const b = Math.floor((s / SM) * BINS);
			if (b < BINS) counts[b]++;
		}
		const bw = SM / BINS;
		const X0 = 6, X1 = w - 6, Y0 = 16, Y1 = h - 14;
		const yMax = 1.55; // density of s / v_rms; Maxwell peaks at ≈ 1.13
		const sx = (s: number): number => X0 + (s / SM) * (X1 - X0);
		const sy = (d: number): number => Y1 - (Math.min(d, yMax) / yMax) * (Y1 - Y0);
		for (let b = 0; b < BINS; b++) {
			const d = counts[b] / (N * bw);
			if (!d) continue;
			ctx.fillStyle = cssColor((b + 0.5) * bw);
			const x = sx(b * bw) + 0.5;
			ctx.fillRect(x, sy(d), sx(bw) - X0 - 1, Y1 - sy(d));
			if (d > yMax) {
				ctx.fillStyle = '#fff';
				ctx.font = FONT;
				ctx.fillText(`▲ ${d.toFixed(0)}×`, x - 4, Y0 - 3 + 10);
			}
		}
		// Maxwell density of s / v_rms: v_rms · p(v_rms s)
		ctx.strokeStyle = '#ffffff';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		for (let j = 0; j <= 120; j++) {
			const s = (SM * j) / 120;
			const d = vrms * maxwellPdf(s * vrms, theta);
			if (j) ctx.lineTo(sx(s), sy(d));
			else ctx.moveTo(sx(s), sy(d));
		}
		ctx.stroke();
		ctx.strokeStyle = '#3a4050';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(X0, Y1 + 0.5);
		ctx.lineTo(X1, Y1 + 0.5);
		ctx.stroke();
		ctx.font = FONT;
		ctx.fillStyle = '#9aa1ad';
		ctx.fillText('|v|/v_rms', X1 - 56, h - 2);
		for (const s of [0, 1, 2]) ctx.fillText(String(s), sx(s) - 3, h - 2);
		ctx.fillStyle = '#e8eaf0';
		ctx.fillText('speed histogram', X0, 10);
		ctx.fillStyle = '#ffffff';
		ctx.fillText('— Maxwell 4πv²e^(−v²/2θ)', X1 - 162, 10);
	};

	const drawH = (): void => {
		const ctx = hCtx;
		const w = W, h = 74;
		ctx.clearRect(0, 0, w, h);
		const n = series.t.length;
		const X0 = 6, X1 = w - 6, Y0 = 16, Y1 = h - 4;
		const tMin = series.t[0] ?? 0;
		const tMax = Math.max(tMin + 1, series.t[n - 1] ?? 1);
		let lo = -0.05, hi = 0.3;
		for (let i = 0; i < n; i++) {
			for (const v of [series.H[i], series.Hxv[i]]) {
				if (Number.isNaN(v)) continue;
				lo = Math.min(lo, v);
				hi = Math.max(hi, v);
			}
		}
		hi += 0.06 * (hi - lo);
		const sx = (t: number): number => X0 + ((t - tMin) / (tMax - tMin)) * (X1 - X0);
		const sy = (v: number): number => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
		ctx.strokeStyle = '#ff8a5c';
		ctx.lineWidth = 1;
		for (const tr of reversals) {
			ctx.beginPath();
			ctx.moveTo(sx(tr) + 0.5, Y0);
			ctx.lineTo(sx(tr) + 0.5, Y1);
			ctx.stroke();
		}
		ctx.setLineDash([3, 3]);
		ctx.strokeStyle = '#6a7080';
		ctx.beginPath();
		ctx.moveTo(X0, sy(0));
		ctx.lineTo(X1, sy(0));
		ctx.stroke();
		ctx.setLineDash([]);
		const curve = (vals: number[], color: string, width: number): void => {
			ctx.strokeStyle = color;
			ctx.lineWidth = width;
			ctx.beginPath();
			let pen = false;
			for (let i = 0; i < n; i++) {
				if (Number.isNaN(vals[i])) continue;
				const x = sx(series.t[i]), y = sy(vals[i]);
				if (pen) ctx.lineTo(x, y);
				else ctx.moveTo(x, y);
				pen = true;
			}
			ctx.stroke();
		};
		curve(series.H, '#4d7ea8', 1.2);
		curve(series.Hxv, '#5fd3c6', 1.8);
		let lastXV = NaN;
		for (let i = n - 1; i >= 0 && Number.isNaN(lastXV); i--) lastXV = series.Hxv[i];
		ctx.font = FONT;
		ctx.fillStyle = '#5fd3c6';
		ctx.fillText(`ΔH(x,v) ${Number.isNaN(lastXV) ? '' : lastXV.toFixed(2)}`, X0, 10);
		ctx.fillStyle = '#7fa6d0';
		ctx.fillText(`ΔH(v) ${(series.H[n - 1] ?? 0).toFixed(2)}`, X0 + 100, 10);
		ctx.fillStyle = '#6a7080';
		ctx.fillText('- - equilibrium', X1 - 92, 10);
		ctx.fillText(`t = ${(series.t[n - 1] ?? 0).toFixed(1)}`, X1 - 44, Y0 + 9);
		ctx.fillText(`max ${hi.toFixed(1)}`, X1 - 44, Y0 + 19);
	};

	const drawFields = (): void => {
		const ctx = fieldCtx;
		const w = W, h = 64;
		ctx.clearRect(0, 0, w, h);
		const S = 12;
		const n = new Float64Array(S), u = new Float64Array(S), e = new Float64Array(S);
		const N = gas.N;
		for (let i = 0; i < N; i++) {
			const b = Math.min(S - 1, Math.max(0, Math.floor(pos[3 * i] * S)));
			n[b]++;
			u[b] += gas.v[3 * i];
			e[b] += gas.v[3 * i] ** 2 + gas.v[3 * i + 1] ** 2 + gas.v[3 * i + 2] ** 2;
		}
		const X0 = 6, X1 = w - 6, Y0 = 14, Y1 = h - 4;
		const lo = -1.2, hi = 3.2;
		const sx = (j: number): number => X0 + ((j + 0.5) / S) * (X1 - X0);
		const sy = (v: number): number => Y1 - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (Y1 - Y0);
		ctx.strokeStyle = '#2c3140';
		ctx.lineWidth = 1;
		for (const v of [0, 1]) {
			ctx.beginPath();
			ctx.moveTo(X0, sy(v) + 0.5);
			ctx.lineTo(X1, sy(v) + 0.5);
			ctx.stroke();
		}
		const line = (vals: (j: number) => number, color: string): void => {
			ctx.strokeStyle = color;
			ctx.lineWidth = 1.6;
			ctx.beginPath();
			for (let j = 0; j < S; j++) {
				const y = sy(vals(j));
				if (j) ctx.lineTo(sx(j), y);
				else ctx.moveTo(sx(j), y);
			}
			ctx.stroke();
		};
		const nbar = N / S;
		line((j) => n[j] / nbar, '#e8eaf0');
		line((j) => (n[j] ? u[j] / n[j] : 0), '#6aa8ff');
		line((j) => {
			if (n[j] < 2) return 0;
			const ux = u[j] / n[j];
			return (e[j] / n[j] - ux * ux) / 3 / theta;
		}, '#f2a64e');
		ctx.font = FONT;
		ctx.fillStyle = '#9aa1ad';
		ctx.fillText('fields across x:', X0, 10);
		ctx.fillStyle = '#e8eaf0';
		ctx.fillText('density', X0 + 104, 10);
		ctx.fillStyle = '#f2a64e';
		ctx.fillText('temperature', X0 + 158, 10);
		ctx.fillStyle = '#6aa8ff';
		ctx.fillText('flow u_x', X0 + 240, 10);
	};

	const drawLoschmidt = (): void => {
		const ctx = loschCtx;
		const w = W, h = 64;
		ctx.clearRect(0, 0, w, h);
		ctx.font = FONT;
		const X0 = 24, X1 = w - 6, Y0 = 14, Y1 = h - 4;
		if (reverseK < 0) {
			ctx.fillStyle = '#9aa1ad';
			ctx.fillText('Loschmidt: reverse all velocities (GUI) and the', 6, 22);
			ctx.fillText('gas retraces its past, until round-off grows', 6, 36);
			ctx.fillText('~10–30× per collision and chaos wins.', 6, 50);
			return;
		}
		const sMax = Math.max(1, deviation.length * DT);
		const sx = (s: number): number => X0 + (s / sMax) * (X1 - X0);
		const sy = (v: number): number => Y1 - ((Math.max(-16, Math.min(0, v)) + 16) / 16) * (Y1 - Y0);
		ctx.strokeStyle = '#2c3140';
		ctx.lineWidth = 1;
		ctx.fillStyle = '#6a7080';
		for (const v of [-16, -8, 0]) {
			ctx.beginPath();
			ctx.moveTo(X0, sy(v) + 0.5);
			ctx.lineTo(X1, sy(v) + 0.5);
			ctx.stroke();
			ctx.fillText(String(v), 0, sy(v) + 3);
		}
		ctx.strokeStyle = '#ff8a5c';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		for (let j = 0; j < deviation.length; j++) {
			if (j) ctx.lineTo(sx(j * DT), sy(deviation[j]));
			else ctx.moveTo(sx(j * DT), sy(deviation[j]));
		}
		ctx.stroke();
		const last = deviation[deviation.length - 1];
		ctx.fillStyle = '#e8eaf0';
		ctx.fillText(`log₁₀ |x(T+s) − x(T−s)|   ${last <= -15.9 ? '≈ round-off' : last.toFixed(1)}`, X0, 10);
	};

	const updateStats = (): void => {
		const N = gas.N;
		const r = gas.r;
		const phi = (N * 4 * Math.PI * r ** 3) / 3;
		const noiseLevel = 0.87 / Math.sqrt(N);
		const sinceRev = reverseK >= 0 ? gas.t - reverseK * DT : -1;
		const retrace =
			reverseK >= 0
				? sinceRev <= reverseK * DT
					? `<span style="color:#ff8a5c">reversed at t = ${(reverseK * DT).toFixed(2)}${params.noise ? ` (ε = ${params.noise})` : ''}: retracing ${sinceRev.toFixed(2)} / ${(reverseK * DT).toFixed(2)}</span>`
					: `<span style="color:#ff8a5c">reversed at t = ${(reverseK * DT).toFixed(2)}: ${
							deviation[deviation.length - 1] < -4
								? `came back to the initial state (error 10<sup>${Math.round(deviation[deviation.length - 1])}</sup>)`
								: deviation[deviation.length - 1] < -1.5
									? `came back only roughly (error 10<sup>${Math.round(deviation[deviation.length - 1])}</sup>): round-off grew at every collision`
									: 'did <b>not</b> come back &mdash; round-off was amplified by the collisions'
						}</span>`
				: '';
		stats.innerHTML = `
			<div style="font-weight:600;color:#fff;margin-bottom:2px">Hard-sphere gas &rarr; Maxwell&ndash;Boltzmann</div>
			<div>N = ${N}, r = ${r.toFixed(4)} L, mean free path &lambda; = ${params.lambda.toFixed(2)} L, volume fraction ${(100 * phi).toFixed(1)}%</div>
			<div>t = ${gas.t.toFixed(2)} &middot; ${gas.collisions.toLocaleString()} collisions (${((2 * gas.collisions) / N).toFixed(1)} per particle)</div>
			<div>energy E/E&#8320; &minus; 1 = ${maxRelDE.toExponential(1)} &middot; max |&Delta;p| per collision ${gas.maxPairMomentumError.toExponential(1)}</div>
			<div>KS distance to Maxwell <b style="color:${lastKs < 1.6 * noiseLevel ? '#7fd67a' : '#f2c14e'}">${lastKs.toFixed(3)}</b>
				<span style="color:#8a909c">(sampling noise &asymp; ${noiseLevel.toFixed(3)})</span></div>
			${retrace ? `<div>${retrace}</div>` : ''}`;
	};

	// --- GUI -------------------------------------------------------------------------

	gui.add(params, 'preset', ['same speed', 'two beams', 'hot | cold', 'corner'] as Preset[])
		.name('initial state')
		.onChange(() => {
			// The beams differ in direction, not speed
			params.color = params.preset === 'two beams' ? 'v_x' : 'speed';
			gui.controllersRecursive().forEach((c) => c.updateDisplay());
			reset();
		});
	gui.add(params, 'playing').name('play');
	gui.add(params, 'speed', 0.02, 1.5, 0.01).name('sim speed');
	gui.add({ reset }, 'reset').name('restart');
	gui.add(params, 'seed', 1, 50, 1).onFinishChange(reset);
	const bg = gui.addFolder('Boltzmann–Grad scaling (N·r² fixed)');
	bg.add(params, 'N', 250, MAX_N, 250).name('particles N').onFinishChange(reset);
	bg.add(params, 'lambda', 0.04, 0.3, 0.01).name('mean free path λ').onFinishChange(reset);
	const lo = gui.addFolder('Loschmidt reversal');
	lo.add({ rev: () => (reverseRequested = true) }, 'rev').name('reverse all velocities now');
	lo.add(params, 'noise', { 'none (round-off only)': 0, '1e-12': 1e-12, '1e-8': 1e-8, '1e-4': 1e-4 }).name('kick at reversal');
	lo.add(params, 'reverseAt', 0.2, 3, 0.05).name('experiment: reverse at t');
	lo.add(
		{
			experiment: () => {
				reset();
				autoReverseK = Math.round(params.reverseAt / DT);
				params.playing = true;
				gui.controllersRecursive().forEach((c) => c.updateDisplay());
			},
		},
		'experiment'
	).name('run experiment');
	const vf = gui.addFolder('View');
	vf.add(params, 'color', ['speed', 'v_x']).name('colour by');
	vf.add(params, 'tracer').name('tracer path');
	vf.add(params, 'rotate').name('auto-rotate');
	vf.add(params, 'box').name('glass box').onChange((v: boolean) => {
		glass.visible = v;
		edges.visible = v;
	});

	reset();
	updateSpheres();

	let statTimer = 0;
	return {
		update(delta) {
			const dt = Math.min(delta, 0.05);
			controls.autoRotate = params.rotate;
			if (params.playing) step(params.speed * dt);
			updateSpheres();
			updateTrail();
			drawHistogram();
			drawFields();
			statTimer -= delta;
			if (statTimer <= 0) {
				statTimer = 0.1;
				drawH();
				drawLoschmidt();
				updateStats();
			}
		},
	};
};
