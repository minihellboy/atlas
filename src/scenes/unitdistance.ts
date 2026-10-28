import * as THREE from 'three';
import type { DemoSetup } from '../types';
import {
	bestNorm,
	bruteHistogram,
	circleVectors,
	latticeSeries,
	makePoints,
	patchHistogram,
	randomBoxSide,
	randomSeries,
	unitPairs,
	type LatticeName,
	type SeriesPoint,
} from './unitdistance/counting';

// Erdős unit distance problem: u(n) = the largest number of pairs at distance
// exactly 1 among n points in the plane.
//
// Lower bound (Erdős 1946): take the √n×√n integer grid and the integer m
// with the most representations m = a² + b². Scaling the grid by 1/√m makes
// all those pairs unit pairs, and choosing m as a product of many primes
// ≡ 1 (mod 4) gives n^(1 + c/log log n) of them. The triangular lattice works
// the same way with the Eisenstein norm a² + ab + b² (primes ≡ 1 mod 3).
// Upper bound (Spencer–Szemerédi–Trotter 1984): u(n) = O(n^(4/3)).
//
// Everything below is counted exactly in integer lattice coordinates (see
// counting.ts); floats are only used to place points on screen.

const SIZE = 10; // world-space extent of the point set
const SQRT3_2 = Math.sqrt(3) / 2;

const LABELS: Record<LatticeName, string> = {
	square: 'square grid Z² (a² + b²)',
	triangular: 'triangular lattice Z[ω] (a² + ab + b²)',
	random: 'random subset of a 2k×2k grid',
};

const COLORS = {
	square: '#4fa3ff',
	triangular: '#ffa94f',
	random: '#a0a0b0',
	linear: '#8a8a8a',
	upper: '#ff5c7a',
	claim: '#5cdb95',
};

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	// Aim left of centre so the set sits beside the overlay panel
	camera.position.set(-2.6, 11, 8.2);
	controls.target.set(-2.6, 0, 0.4);
	scene.background = new THREE.Color(0x0b0b10);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, 2.2));
	const sun = new THREE.DirectionalLight(0xffffff, 1.2);
	sun.position.set(3, 8, 4);
	scene.add(sun);

	const params = {
		lattice: 'square' as LatticeName,
		k: 16,
		autoM: true,
		m: 65,
		seed: 1,
		showEdges: true,
		showCircle: true,
		showChart: true,
		sway: true,
	};

	// The plane: everything lives in a group so it can tilt gently as a whole
	const plane = new THREE.Group();
	scene.add(plane);

	const floor = new THREE.Mesh(
		new THREE.PlaneGeometry(SIZE * 1.25, SIZE * 1.25),
		new THREE.MeshLambertMaterial({ color: 0x15151d })
	);
	floor.rotation.x = -Math.PI / 2;
	floor.position.y = -0.02;
	plane.add(floor);

	// --- Points, edges, unit circle --------------------------------------------

	const dotGeometry = new THREE.SphereGeometry(1, 12, 8);
	const dotMaterial = new THREE.MeshLambertMaterial();
	let dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, 1);
	plane.add(dots);

	// Additive blending makes directions where many edges overlap glow
	const edgeMaterial = new THREE.LineBasicMaterial({
		vertexColors: true,
		transparent: true,
		blending: THREE.AdditiveBlending,
		depthWrite: false,
	});
	const edges = new THREE.LineSegments(new THREE.BufferGeometry(), edgeMaterial);
	edges.position.y = 0.01;
	plane.add(edges);

	// Circle of radius √m (= 1 after rescaling) around one central point: every
	// point it passes through is a unit-distance neighbour. A thin ring mesh,
	// rebuilt per configuration so its width stays constant on screen
	const circle = new THREE.Mesh(
		new THREE.BufferGeometry(),
		new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.85, depthWrite: false })
	);
	plane.add(circle);

	// Screen position of lattice coordinates (i, j) for the current set
	let step = 1;
	let center = new THREE.Vector2();
	function place(lattice: LatticeName, i: number, j: number, out: THREE.Vector3): THREE.Vector3 {
		const x = lattice === 'triangular' ? i + j / 2 : i;
		const y = lattice === 'triangular' ? j * SQRT3_2 : j;
		return out.set((x - center.x) * step, 0, -(y - center.y) * step);
	}

	// --- State of the current configuration -------------------------------------

	const stats = { n: 0, m: 1, count: 0, onCircle: 0, rOfM: 0 };

	function rebuild(): void {
		const { lattice, k } = params;
		const points = makePoints(lattice, k, params.seed);
		const n = k * k;

		// Fit the set into SIZE world units
		if (lattice === 'square') {
			step = SIZE / Math.max(k - 1, 1);
			center = new THREE.Vector2((k - 1) / 2, (k - 1) / 2);
		} else if (lattice === 'triangular') {
			step = SIZE / Math.max(1.5 * (k - 1), 1);
			center = new THREE.Vector2(0.75 * (k - 1), ((k - 1) / 2) * SQRT3_2);
		} else {
			const s = randomBoxSide(k);
			step = SIZE / (s - 1);
			center = new THREE.Vector2((s - 1) / 2, (s - 1) / 2);
		}

		// Best m: the squared distance shared by the most pairs. The lattices use
		// the O(k²) overlap formula; the random set has to be brute-forced
		if (params.autoM) {
			if (lattice === 'random') {
				const s = randomBoxSide(k);
				params.m = bestNorm(bruteHistogram(lattice, points, 2 * (s - 1) * (s - 1))).m;
			} else {
				params.m = bestNorm(patchHistogram(lattice, k)).m;
			}
			mController.updateDisplay();
		}
		const m = params.m;

		// Exact pairs for the chosen m (this is also the count shown)
		const pairs = unitPairs(lattice, points, m);
		const pairCount = pairs.length / 2;

		// --- Edge geometry, coloured by direction (mod 180°) ---
		const positions = new Float32Array(pairCount * 6);
		const colors = new Float32Array(pairCount * 6);
		const a = new THREE.Vector3();
		const b = new THREE.Vector3();
		const c = new THREE.Color();
		// Keep the glow readable: dim edges in proportion to the total edge length
		// per unit area, so dense configurations do not saturate to white
		const area = lattice === 'triangular' ? (k - 1) ** 2 * SQRT3_2 * step * step : SIZE * SIZE;
		const coverage = (pairCount * Math.sqrt(m) * step) / Math.max(area, 1e-6);
		const brightness = THREE.MathUtils.clamp(15 / Math.max(coverage, 1e-6), 0.04, 1);
		for (let e = 0; e < pairCount; e++) {
			const p = pairs[2 * e];
			const q = pairs[2 * e + 1];
			place(lattice, points[2 * p], points[2 * p + 1], a);
			place(lattice, points[2 * q], points[2 * q + 1], b);
			positions.set([a.x, a.y, a.z, b.x, b.y, b.z], e * 6);
			const angle = Math.atan2(b.z - a.z, b.x - a.x);
			const hue = (((angle / Math.PI) % 1) + 1) % 1;
			c.setHSL(hue, 0.85, 0.55).multiplyScalar(brightness);
			colors.set([c.r, c.g, c.b, c.r, c.g, c.b], e * 6);
		}
		edges.geometry.dispose();
		const edgeGeometry = new THREE.BufferGeometry();
		edgeGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		edgeGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		edges.geometry = edgeGeometry;

		// --- Pick the point closest to the middle and mark its neighbours ---
		let hub = 0;
		let hubDist = Infinity;
		for (let p = 0; p < n; p++) {
			place(lattice, points[2 * p], points[2 * p + 1], a);
			const d = a.x * a.x + a.z * a.z;
			if (d < hubDist) {
				hubDist = d;
				hub = p;
			}
		}
		const neighbour = new Uint8Array(n);
		for (let e = 0; e < pairCount; e++) {
			if (pairs[2 * e] === hub) neighbour[pairs[2 * e + 1]] = 1;
			if (pairs[2 * e + 1] === hub) neighbour[pairs[2 * e]] = 1;
		}

		place(lattice, points[2 * hub], points[2 * hub + 1], a);
		circle.position.x = a.x;
		circle.position.z = a.z;
		const unit = Math.sqrt(m) * step;
		circle.geometry.dispose();
		circle.geometry = new THREE.RingGeometry(unit - 0.018, unit + 0.018, 256).rotateX(-Math.PI / 2);
		circle.position.y = 0.02;

		// --- Dots ---
		plane.remove(dots);
		dots.dispose();
		dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, n);
		const radius = Math.min(0.08, 0.15 * step);
		const matrix = new THREE.Matrix4();
		const base = new THREE.Color(0x9aa4c0);
		const highlight = new THREE.Color(0xffffff);
		const hubColor = new THREE.Color(0xffd54f);
		let onCircle = 0;
		for (let p = 0; p < n; p++) {
			place(lattice, points[2 * p], points[2 * p + 1], a);
			const special = params.showCircle && (p === hub || neighbour[p] === 1);
			const r = special ? radius * 1.8 : radius;
			matrix.makeScale(r, r, r).setPosition(a.x, 0, a.z);
			dots.setMatrixAt(p, matrix);
			dots.setColorAt(p, p === hub && params.showCircle ? hubColor : special ? highlight : base);
			onCircle += neighbour[p];
		}
		plane.add(dots);

		// r(m) for the infinite lattice; the random set is a subset of Z²
		const rOfM = circleVectors(lattice, m).length / 2;

		Object.assign(stats, { n, m, count: pairCount, onCircle, rOfM });
		applyVisibility();
		updatePanel();
		drawChart();
	}

	function applyVisibility(): void {
		edges.visible = params.showEdges;
		circle.visible = params.showCircle;
		chartWrap.style.display = params.showChart ? 'block' : 'none';
	}

	// --- Overlay panel: explanation, live counts, log–log chart -----------------

	const panel = document.createElement('div');
	panel.style.cssText =
		'position:absolute;left:12px;bottom:12px;width:380px;max-width:calc(100vw - 24px);padding:10px 12px;' +
		'background:rgba(16,16,24,0.88);border:1px solid #2a2a38;border-radius:6px;font-size:12px;line-height:1.45;';
	document.body.appendChild(panel);

	const text = document.createElement('div');
	panel.appendChild(text);

	const chartWrap = document.createElement('div');
	chartWrap.style.marginTop = '8px';
	panel.appendChild(chartWrap);

	const CHART_W = 380;
	const CHART_H = 250;
	const chart = document.createElement('canvas');
	const dpr = window.devicePixelRatio || 1;
	chart.width = CHART_W * dpr;
	chart.height = CHART_H * dpr;
	chart.style.cssText = `width:${CHART_W}px;max-width:100%;height:auto;`;
	chartWrap.appendChild(chart);

	const note = document.createElement('div');
	note.style.cssText = 'color:#8a8a99;font-size:11px;margin-top:4px;';
	note.innerHTML =
		'Dashed lines show slopes only (scaled to pass through the first data point). ' +
		'<b style="color:' + COLORS.claim + '">Claim, May 2026</b>: OpenAI reported an AI-found construction from ' +
		'algebraic number theory with u(n) ≳ n<sup>1+δ</sup>, δ ≈ 0.014, reportedly checked by external ' +
		'mathematicians &mdash; it would disprove Erdős’s conjecture u(n) = n<sup>1+o(1)</sup>. ' +
		'It is <i>not</i> reproduced here: in this range the lattices are far above that line anyway; the claim is about n → ∞.';
	chartWrap.appendChild(note);

	function updatePanel(): void {
		const { n, m, count, onCircle, rOfM } = stats;
		const exponent = count > 0 && n > 1 ? (Math.log(count) / Math.log(n)).toFixed(3) : '&ndash;';
		const lattice = params.lattice;
		const form = lattice === 'triangular' ? 'a² + ab + b²' : 'a² + b²';
		text.innerHTML =
			'<b>Erdős unit distance problem</b>: how many of the n(n−1)/2 pairs among n points can be at distance exactly 1? ' +
			'Known: n<sup>1+c/log log n</sup> ≲ u(n) = O(n<sup>4/3</sup>).<br>' +
			`<span style="color:${COLORS[lattice]}">■</span> ${LABELS[lattice]}, n = ${n}<br>` +
			`unit = √${m} lattice steps (${form} = ${m}${params.autoM ? ', the most popular value' : ', manual'})<br>` +
			`<b>${count.toLocaleString()}</b> unit-distance pairs (exact) &nbsp;·&nbsp; avg degree ${(n ? (2 * count) / n : 0).toFixed(2)}` +
			` &nbsp;·&nbsp; log E / log n = ${exponent}<br>` +
			`circle: r(${m}) = ${rOfM} lattice points at distance √${m}; ${onCircle} of them in the set`;
	}

	// Chart data: computed once (≈ 50 ms)
	const squareSeries = latticeSeries('square', 400, 26);
	const triSeries = latticeSeries('triangular', 400, 26);
	const randSeries = randomSeries([2, 3, 4, 6, 8, 11, 16, 22, 32, 45, 60]);

	function drawChart(): void {
		if (!params.showChart) return;
		const g = chart.getContext('2d')!;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, CHART_W, CHART_H);

		const L = 44;
		const R = 8;
		const T = 8;
		const B = 30;
		const xMin = Math.log10(4);
		const xMax = Math.log10(160000);
		const yMin = 0;
		const yMax = 7;
		const X = (n: number): number => L + ((Math.log10(n) - xMin) / (xMax - xMin)) * (CHART_W - L - R);
		const Y = (e: number): number => CHART_H - B - ((Math.log10(e) - yMin) / (yMax - yMin)) * (CHART_H - T - B);

		// Grid and tick labels at powers of ten
		g.font = '10px system-ui, sans-serif';
		g.fillStyle = '#8a8a99';
		g.strokeStyle = '#262632';
		g.lineWidth = 1;
		g.textAlign = 'center';
		for (let p = 1; p <= 5; p++) {
			const x = X(10 ** p);
			g.beginPath();
			g.moveTo(x, T);
			g.lineTo(x, CHART_H - B);
			g.stroke();
			g.fillText(`10${superscript(p)}`, x, CHART_H - B + 13);
		}
		g.textAlign = 'right';
		for (let p = yMin; p <= yMax; p++) {
			const y = Y(10 ** p);
			g.beginPath();
			g.moveTo(L, y);
			g.lineTo(CHART_W - R, y);
			g.stroke();
			g.fillText(`10${superscript(p)}`, L - 4, y + 3);
		}
		g.textAlign = 'center';
		g.fillText('n (points)', (L + CHART_W - R) / 2, CHART_H - 4);
		g.save();
		g.translate(10, (T + CHART_H - B) / 2);
		g.rotate(-Math.PI / 2);
		g.fillText('max unit-distance pairs', 0, 0);
		g.restore();

		// Reference slopes through the first square-grid point
		const n0 = squareSeries[0].n;
		const e0 = squareSeries[0].count;
		const reference = (exp: number, color: string): void => {
			g.strokeStyle = color;
			g.setLineDash([5, 4]);
			g.beginPath();
			for (let s = 0; s <= 40; s++) {
				const n = 10 ** (xMin + ((xMax - xMin) * s) / 40);
				const e = e0 * (n / n0) ** exp;
				if (s === 0) g.moveTo(X(n), Y(e));
				else g.lineTo(X(n), Y(e));
			}
			g.stroke();
			g.setLineDash([]);
		};
		reference(4 / 3, COLORS.upper);
		reference(1, COLORS.linear);
		reference(1.014, COLORS.claim);

		// Data
		const series = (data: SeriesPoint[], color: string): void => {
			g.strokeStyle = color;
			g.fillStyle = color;
			g.lineWidth = 1.5;
			g.beginPath();
			data.forEach((d, i) => (i === 0 ? g.moveTo(X(d.n), Y(d.count)) : g.lineTo(X(d.n), Y(d.count))));
			g.stroke();
			for (const d of data) {
				g.beginPath();
				g.arc(X(d.n), Y(d.count), 2, 0, 2 * Math.PI);
				g.fill();
			}
			g.lineWidth = 1;
		};
		series(randSeries, COLORS.random);
		series(squareSeries, COLORS.square);
		series(triSeries, COLORS.triangular);

		// Legend
		g.textAlign = 'left';
		const legend: [string, string, boolean][] = [
			[COLORS.triangular, 'triangular lattice (best m)', false],
			[COLORS.square, 'square grid (best m)', false],
			[COLORS.random, 'random grid subset (best m)', false],
			[COLORS.upper, 'n^(4/3): SST upper bound shape', true],
			[COLORS.claim, 'n^1.014: claimed 2026 lower bound (shape only)', true],
			[COLORS.linear, 'n', true],
		];
		legend.forEach(([color, label, dashed], i) => {
			const y = T + 8 + i * 13;
			g.fillStyle = color;
			if (dashed) {
				g.fillRect(L + 6, y, 5, 2);
				g.fillRect(L + 14, y, 5, 2);
			} else {
				g.fillRect(L + 6, y - 1, 13, 3);
			}
			g.fillText(label, L + 24, y + 4);
		});

		// The configuration currently on screen
		if (stats.count > 0) {
			g.strokeStyle = '#ffffff';
			g.lineWidth = 1.5;
			g.beginPath();
			g.arc(X(stats.n), Y(stats.count), 5, 0, 2 * Math.PI);
			g.stroke();
			g.lineWidth = 1;
		}
	}

	function superscript(p: number): string {
		return String(p)
			.split('')
			.map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
			.join('');
	}

	// --- GUI ---------------------------------------------------------------------

	const pointsFolder = gui.addFolder('Points');
	pointsFolder.add(params, 'lattice', ['square', 'triangular', 'random']).onChange(rebuild);
	pointsFolder.add(params, 'k', 2, 60, 1).name('grid side k (n = k²)').onChange(rebuild);
	pointsFolder.add(
		{
			reshuffle: () => {
				params.seed++;
				if (params.lattice === 'random') rebuild();
			},
		},
		'reshuffle'
	).name('reshuffle random set');

	const distanceFolder = gui.addFolder('Unit distance');
	distanceFolder.add(params, 'autoM').name('best m (auto)').onChange(rebuild);
	const mController = distanceFolder.add(params, 'm', 1, 2000, 1).name('m (unit = √m)').onChange(() => {
		params.autoM = false;
		distanceFolder.controllers[0].updateDisplay();
		rebuild();
	});

	const viewFolder = gui.addFolder('View');
	viewFolder.add(params, 'showEdges').name('show edges').onChange(applyVisibility);
	viewFolder.add(params, 'showCircle').name('show unit circle').onChange(rebuild);
	viewFolder.add(params, 'showChart').name('show chart').onChange(() => {
		applyVisibility();
		drawChart();
	});
	viewFolder.add(params, 'sway').name('gentle tilt');

	rebuild();

	// --- Frame -------------------------------------------------------------------

	let time = 0;
	return {
		update(delta) {
			if (!params.sway) return;
			time += delta;
			plane.rotation.x = 0.06 * Math.sin(time * 0.35);
			plane.rotation.z = 0.05 * Math.sin(time * 0.23 + 1);
		},
	};
};
