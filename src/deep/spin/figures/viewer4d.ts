import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, readout, slider, whenVisible } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { applyPair, d4Weights, dot, invariantPlanes, qexp, qmul, qunit, rotationAngles, so4, trace, type Q, type Rep } from '../math';
import { deg, fmt, matHtml, quatStr } from './util';

const HEIGHT = 470;
const SEG = 16; // samples per arc
const CLIP = 3.4; // hide projected points beyond this radius
const TRAIL = 40;

const REP_COLOR: Record<Rep, string> = { V: '#f2c14e', 'S+': '#5fd3a6', 'S-': '#6fb3f2' };
const SUM_COLOR = '#f07a6e';
const DIFF_COLOR = '#b48cf2';
const AXES: [string, number[]][] = [['i', [1, 0, 0]], ['j', [0, 1, 0]], ['k', [0, 0, 1]], ['(i+j+k)/√3', [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]]];

interface Poly {
	name: string;
	v: Q[];
	color: string[];
	edges: [number, number][];
	cells: [number, number][]; // edges of the three inscribed 16-cells (24-cell only)
}

// The three polytopes as unit quaternions. The frame c moves a deep hole of
// each to the projection pole −1 (v ↦ c v, an isometry), so the static
// picture has no vertex at infinity; conjugation v ↦ q v q̄ still fixes ±1.
function polytopes(): Poly[] {
	const W = d4Weights();
	const all = W.map((w) => w.v2.map((x) => x / 2) as Q);
	const reps = W.map((w) => w.rep);
	const pick = (keep: (r: Rep) => boolean, hole: number[]): { v: Q[]; color: string[] } => {
		const c = qunit(hole.map((x, i) => (i ? x : -x))); // c = −h̄, so c h = −1
		const idx = reps.flatMap((r, i) => (keep(r) ? [i] : []));
		return { v: idx.map((i) => qmul(c, all[i])), color: idx.map((i) => REP_COLOR[reps[i]]) };
	};
	const edgesAt = (v: Q[], d: number): [number, number][] => {
		const e: [number, number][] = [];
		for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) if (Math.abs(dot(v[a], v[b]) - d) < 1e-9) e.push([a, b]);
		return e;
	};
	const c24 = pick(() => true, [1, 1, 0, 0]);
	const tess = pick((r) => r !== 'V', [1, 0, 0, 0]);
	const c16 = pick((r) => r === 'V', [0.5, 0.5, 0.5, 0.5]);
	return [
		{ name: '24-cell (V ∪ S₊ ∪ S₋)', ...c24, edges: edgesAt(c24.v, 0.5), cells: edgesAt(c24.v, 0).filter(([a, b]) => c24.color[a] === c24.color[b]) },
		{ name: 'tesseract (S₊ ∪ S₋)', ...tess, edges: edgesAt(tess.v, 0.5), cells: [] },
		{ name: '16-cell (V)', ...c16, edges: edgesAt(c16.v, 0), cells: [] },
	];
}

// Figure 2: rotations of ℝ⁴ = ℍ as pairs of unit quaternions, applied to the
// 24-cell, tesseract or 16-cell and projected stereographically from −1.
export function viewerFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'A rotation of four-space is two unit quaternions',
		`Each vertex is a unit quaternion ${tex`v`}, moved by ${tex`v \mapsto q_L\, v\, \bar q_R`} with ${tex`q_L = e^{\theta_L \mathbf{n}}`} and ${tex`q_R = e^{\theta_R \mathbf{m}}`}, then projected stereographically from ${tex`-1`} (edges are great-circle arcs, so they project to circles). The two coloured circles are the invariant planes: points on the red one turn by ${tex`\theta_L + \theta_R`}, points on the violet one by ${tex`\theta_L - \theta_R`}. Try the presets. <b>Left isoclinic</b> (${tex`\theta_R = 0`}): both angles are equal and every point moves by exactly ${tex`\theta_L`}, along a great circle. These are the Clifford translations. <b>Simple</b> (${tex`\theta_L = \theta_R`}): the violet plane is fixed pointwise. With the same axis on both sides it is ${tex`v \mapsto q v \bar q`}: ${tex`\pm 1`} stay put and the picture turns rigidly, as an ordinary rotation of space. On the 24-cell the colours mark its three inscribed 16-cells, which reappear in Figure 5 as the weights of ${tex`V`}, ${tex`S_+`} and ${tex`S_-`}. Drag to turn the view.`,
	);
	const body = fig.body;
	body.style.padding = '0';
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	body.appendChild(renderer.domElement);
	renderer.domElement.style.display = 'block';
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 200);
	camera.position.set(0.5, 1.0, 5.4);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;

	const polys = polytopes();
	let poly = polys[0];
	let thL = 0.5, thR = 0.2;
	let nL = AXES[0][1], nR = AXES[1][1];
	let rate: [number, number] = [0.3, 0.12];
	let showCells = false, showTrails = true;

	const edgeMat = new THREE.LineBasicMaterial({ color: '#8a90ad', transparent: true, opacity: 0.4 });
	const cellMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 });
	const trailMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 });
	const planeMat = new THREE.LineBasicMaterial({ vertexColors: true });
	// Round points: a soft disc texture drawn once
	const disc = document.createElement('canvas');
	disc.width = disc.height = 64;
	const dctx = disc.getContext('2d')!;
	dctx.fillStyle = '#fff';
	dctx.beginPath();
	dctx.arc(32, 32, 28, 0, 2 * Math.PI);
	dctx.fill();
	const pointMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.3, map: new THREE.CanvasTexture(disc), alphaTest: 0.5, transparent: true });
	const mk = <T extends THREE.Object3D>(o: T): T => (scene.add(o), o);
	const edgeLines = mk(new THREE.LineSegments(new THREE.BufferGeometry(), edgeMat));
	const cellLines = mk(new THREE.LineSegments(new THREE.BufferGeometry(), cellMat));
	const trailLines = mk(new THREE.LineSegments(new THREE.BufferGeometry(), trailMat));
	const planeLines = mk(new THREE.LineSegments(new THREE.BufferGeometry(), planeMat));
	const points = mk(new THREE.Points(new THREE.BufferGeometry(), pointMat));

	const alloc = (obj: THREE.LineSegments | THREE.Points, n: number, colors?: Float32Array): void => {
		obj.geometry.dispose();
		obj.geometry = new THREE.BufferGeometry();
		obj.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
		if (colors) obj.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	};
	const colorArray = (n: number, at: (k: number) => string): Float32Array => {
		const a = new Float32Array(n * 3);
		const c = new THREE.Color();
		for (let k = 0; k < n; k++) {
			c.set(at(k));
			a.set([c.r, c.g, c.b], 3 * k);
		}
		return a;
	};

	function choose(i: number): void {
		poly = polys[i];
		alloc(edgeLines, poly.edges.length * SEG * 2);
		alloc(cellLines, poly.cells.length * SEG * 2, colorArray(poly.cells.length * SEG * 2, (k) => poly.color[poly.cells[Math.floor(k / (SEG * 2))][0]]));
		alloc(trailLines, poly.v.length * TRAIL * 2, colorArray(poly.v.length * TRAIL * 2, (k) => poly.color[Math.floor(k / (TRAIL * 2))]));
		alloc(points, poly.v.length, colorArray(poly.v.length, (k) => poly.color[k]));
		alloc(planeLines, 2 * 160 * 2, colorArray(2 * 160 * 2, (k) => (k < 320 ? SUM_COLOR : DIFF_COLOR)));
		update();
	}

	// Stereographic projection from −1; returns the radius (Infinity at the pole)
	function project(q: number[], target: Float32Array, k: number): number {
		const d = 1 + q[0];
		if (d < 1e-6) {
			target.set([0, 0, 1e4], k);
			return Infinity;
		}
		const s = 1.25 / d;
		target[k] = q[1] * s;
		target[k + 1] = q[3] * s;
		target[k + 2] = -q[2] * s;
		return Math.hypot(q[1], q[2], q[3]) * s;
	}

	// Write a polyline of 4D points as clipped segments
	function segments(path: number[][], pos: Float32Array, k: number): number {
		const a = new Float32Array(3), b = new Float32Array(3);
		let ra = project(path[0], a, 0);
		for (let s = 1; s < path.length; s++) {
			const rb = project(path[s], b, 0);
			const ok = ra < CLIP && rb < CLIP;
			pos.set(ok ? a : b, k);
			pos.set(b, k + 3);
			k += 6;
			a.set(b);
			ra = rb;
		}
		return k;
	}
	const arc = (A: number[], B: number[]): number[][] => {
		const om = Math.acos(Math.max(-1, Math.min(1, dot(A, B))));
		return Array.from({ length: SEG + 1 }, (_, s) => {
			const u = s / SEG;
			const wa = Math.sin((1 - u) * om) / Math.sin(om), wb = Math.sin(u * om) / Math.sin(om);
			return A.map((x, i) => wa * x + wb * B[i]);
		});
	};

	const info = document.createElement('div');
	info.className = 'spin-viewer-info';
	fig.controls.after(info);

	function update(): void {
		const qL = qexp(thL, nL), qR = qexp(thR, nR);
		const V = poly.v.map((v) => applyPair(qL, qR, v));
		const posOf = (o: THREE.Object3D & { geometry: THREE.BufferGeometry }): Float32Array => o.geometry.getAttribute('position').array as Float32Array;
		let k = 0;
		const pe = posOf(edgeLines);
		for (const [a, b] of poly.edges) k = segments(arc(V[a], V[b]), pe, k);
		k = 0;
		const pc = posOf(cellLines);
		for (const [a, b] of poly.cells) k = segments(arc(V[a], V[b]), pc, k);
		cellLines.visible = showCells && poly.cells.length > 0;
		// Trails: the one-parameter path s ↦ (e^{sθ_L n}, e^{sθ_R m}), s ∈ [0, 1]
		k = 0;
		const pt = posOf(trailLines);
		for (const v of poly.v) {
			const path = Array.from({ length: TRAIL + 1 }, (_, s) => applyPair(qexp((thL * s) / TRAIL, nL), qexp((thR * s) / TRAIL, nR), v));
			k = segments(path, pt, k);
		}
		trailLines.visible = showTrails;
		// Invariant planes as great circles
		const P = invariantPlanes(nL, nR);
		k = 0;
		const pp = posOf(planeLines);
		for (const [u, w] of [P.sum, P.diff]) {
			const path = Array.from({ length: 161 }, (_, s) => {
				const t = (2 * Math.PI * s) / 160;
				return u.map((x, i) => Math.cos(t) * x + Math.sin(t) * w[i]);
			});
			k = segments(path, pp, k);
		}
		const pts = posOf(points);
		V.forEach((v, i) => {
			if (project(v, pts, 3 * i) > CLIP) pts.set([0, 0, 1e4], 3 * i);
		});
		for (const o of [edgeLines, cellLines, trailLines, planeLines, points]) o.geometry.getAttribute('position').needsUpdate = true;

		// Readouts
		const [al, be] = rotationAngles(qL, qR);
		const M = so4(qL, qR);
		const moves = poly.v.map((v, i) => Math.acos(Math.max(-1, Math.min(1, dot(v, V[i])))));
		const lo = Math.min(...moves), hi = Math.max(...moves);
		const kind = Math.abs(thR) < 1e-9 && Math.abs(thL) > 1e-9
			? 'left isoclinic: every point moves by the same angle θ_L along a great circle (a Clifford translation)'
			: Math.abs(thL) < 1e-9 && Math.abs(thR) > 1e-9
				? 'right isoclinic: every point moves by θ_R; with axis k these circles are the fibres of the lab’s Hopf map'
				: Math.abs(Math.cos(thL) - Math.cos(thR)) < 1e-9
					? `simple: one plane is fixed pointwise${nL === nR ? '; same axis, so this is v ↦ q v q̄, a rotation of Im ℍ' : ''}`
					: 'double rotation: two angles, only the origin is fixed';
		info.innerHTML = `
			<div><p>q<sub>L</sub> = ${quatStr(qL)}<br>q<sub>R</sub> = ${quatStr(qR)}</p>
			<p><span style="color:${SUM_COLOR}">θ<sub>L</sub> + θ<sub>R</sub> = ${deg(al)}</span> · <span style="color:${DIFF_COLOR}">θ<sub>L</sub> − θ<sub>R</sub> = ${deg(be)}</span></p>
			<p>tr M = ${fmt(trace(M))} = 4 cos θ<sub>L</sub> cos θ<sub>R</sub> = ${fmt(4 * qL[0] * qR[0])} = 2 cos α + 2 cos β = ${fmt(2 * Math.cos(al) + 2 * Math.cos(be))}</p>
			<p>vertices move by ${deg(lo)} … ${deg(hi)}<br>${kind}</p></div>
			${matHtml(M, { label: 'M = matrix of v ↦ q_L v q̄_R', d: 3 })}`;
	}

	select(fig.controls, 'Polytope', polys.map((p) => p.name), (i) => choose(i));
	const fmtA = (v: number): string => deg(v, 0);
	const sL = slider(fig.controls, 'θ_L', { min: -Math.PI, max: Math.PI, step: 0.01, value: thL, format: fmtA }, (v) => ((thL = v), update()));
	select(fig.controls, 'n', AXES.map(([s]) => s), (i) => ((nL = AXES[i][1]), update()));
	const sR = slider(fig.controls, 'θ_R', { min: -Math.PI, max: Math.PI, step: 0.01, value: thR, format: fmtA }, (v) => ((thR = v), update()));
	const selR = select(fig.controls, 'm', AXES.map(([s]) => s), (i) => ((nR = AXES[i][1]), update()));
	const wrap = (x: number): number => Math.atan2(Math.sin(x), Math.cos(x));
	const setAngles = (a: number, b: number): void => {
		thL = wrap(a);
		thR = wrap(b);
		sL.value = String(thL);
		sR.value = String(thR);
		sL.nextElementSibling!.textContent = fmtA(thL);
		sR.nextElementSibling!.textContent = fmtA(thR);
		update();
	};
	const preset = (label: string, a: number, b: number, r: [number, number], sameAxis = false): void => {
		button(fig.controls, label, () => {
			rate = r;
			if (sameAxis) {
				nR = nL;
				selR.selectedIndex = AXES.findIndex(([, v]) => v === nL);
			}
			setAngles(a, b);
		});
	};
	preset('Left isoclinic', 0.6, 0, [0.3, 0]);
	preset('Right isoclinic', 0, 0.6, [0, 0.3]);
	preset('Simple', 0.6, 0.6, [0.3, 0.3]);
	preset('q v q̄', 0.6, 0.6, [0.3, 0.3], true);
	preset('Double 5:2', 0.5, 0.2, [0.3, 0.12]);
	button(fig.controls, '16-cells', (b) => {
		showCells = !showCells;
		b.classList.toggle('on', showCells);
		update();
	});
	const trailB = button(fig.controls, 'Paths', (b) => {
		showTrails = !showTrails;
		b.classList.toggle('on', showTrails);
		update();
	});
	trailB.classList.add('on');
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let playing = false;
	const play = button(fig.controls, 'Play', () => {
		playing = !playing;
		paint();
	});
	const paint = (): void => {
		play.disabled = reduced.matches;
		play.textContent = reduced.matches ? 'Motion reduced' : playing ? 'Pause' : 'Play';
	};
	reduced.addEventListener('change', () => ((playing = false), paint()));
	paint();
	readout(fig.controls).textContent = 'Play advances θ_L and θ_R at the preset’s rates; the sliders follow.';
	selR.selectedIndex = 1;
	choose(0);

	const resize = (): void => {
		const w = body.clientWidth;
		const h = Math.min(HEIGHT, Math.max(320, w * 0.85));
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(body);
	resize();

	whenVisible(body, (_, dt) => {
		if (playing && !reduced.matches) setAngles(thL + rate[0] * dt, thR + rate[1] * dt);
		controls.update();
		renderer.render(scene, camera);
	});
}
