import { el } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { autoAlpha, HALF_BASE, perronTree, treeAreaScan, treeBound, triangleOf, TRIANGLE_AREA, type Tree } from '../math';
import { C, frame, label, num, onceNear, polyline } from './common';
import type { Job, Reply } from '../worker';

const W = 1100, H = 520, KMAX = 9;
const RULES: [string, (k: number) => number][] = [
	['α fitted to k (the lab’s rule)', autoAlpha],
	['α = 0.70 at every depth', () => 0.7],
	['α = 0.85 at every depth', () => 0.85],
	['α = 0.95 at every depth', () => 0.95],
];

// Figure 1: the Perron tree at depth k, its exact area, and the needle.
export function perronFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Sprouting a Perron tree, with its area computed exactly',
		`Left: an equilateral triangle of height 1 (it holds a unit segment in every direction within 60°) cut into ${tex`2^k`} thin triangles, each slid sideways. The slider <b>assemble</b> runs the slides from 0 to their full length; translations keep every direction, and the overlaps eat the area. The gold segment is a unit needle in the chosen <b>direction</b>, drawn from the apex of the thin triangle that holds it. Right: the area of the union in units of the original triangle, computed exactly for every depth (green), against the upper bound ${tex`\alpha^{2k} + 2(1-\alpha)^2\sum_{j\le k}\alpha^{2(j-1)}`} from the halving lemma (dashed). The exact area is the integral of the length of the horizontal sections; each section is a union of intervals whose ends move linearly with height, so the integrand is linear between consecutive crossings of two ends, and the midpoint rule is exact on each piece. A midpoint rule on 4000 sections is shown as a check.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A Perron tree and its area against depth' }, wideHost(fig.body, 760));
	const treeG = el('g', {}, svg);
	const chartG = el('g', {}, svg);
	const out = readout(fig.controls);
	let k = 5, slide = 1, rule = 0, psi = 0.3; // psi ∈ [0, 1] across the fan
	const cache = new Map<string, { area: number; pieces: number }>();
	const exact = (kk: number, r: number): { area: number; pieces: number } | undefined => cache.get(`${kk}:${r}`);

	function drawTree(): void {
		treeG.replaceChildren();
		const alpha = RULES[rule][1](k);
		const t: Tree = perronTree(k, alpha, slide);
		const full = perronTree(k, alpha, 1);
		let lo = -HALF_BASE, hi = HALF_BASE;
		for (let i = 0; i < full.apex.length; i++) {
			lo = Math.min(lo, full.x0[i], full.apex[i]);
			hi = Math.max(hi, full.x1[i], full.apex[i]);
		}
		const S = Math.min(400, 500 / (hi - lo)), OX = 300 - ((lo + hi) / 2) * S, OY = 470;
		const P = (x: number, y: number): string => `${(OX + x * S).toFixed(1)},${(OY - y * S).toFixed(1)}`;
		label(treeG, 40, 30, `depth k = ${k}: ${1 << k} thin triangles, α = ${alpha.toFixed(3)}`, 14, C.text);
		const n = t.apex.length;
		const fillOp = Math.max(0.12, Math.min(0.5, 6 / Math.sqrt(n)));
		for (let i = 0; i < n; i++)
			el('polygon', { points: `${P(t.apex[i], 1)} ${P(t.x0[i], 0)} ${P(t.x1[i], 0)}`, fill: `rgba(95,211,166,${fillOp})`, stroke: n <= 64 ? 'rgba(95,211,166,0.8)' : 'none', 'stroke-width': 0.6 }, treeG);
		el('line', { x1: OX + lo * S - 10, x2: OX + hi * S + 10, y1: OY, y2: OY, stroke: C.axis }, treeG);
		// the needle: base offset a across the fan, from the apex of its triangle
		const a = -HALF_BASE + psi * 2 * HALF_BASE;
		const i = triangleOf(k, a);
		const len = Math.hypot(a, 1), ex = t.apex[i] + a / len, ey = 1 - 1 / len;
		el('polygon', { points: `${P(t.apex[i], 1)} ${P(t.x0[i], 0)} ${P(t.x1[i], 0)}`, fill: 'rgba(242,193,78,0.25)', stroke: C.gold, 'stroke-width': 1 }, treeG);
		el('line', { x1: OX + t.apex[i] * S, y1: OY - S, x2: OX + ex * S, y2: OY - ey * S, stroke: C.gold, 'stroke-width': 3, 'stroke-linecap': 'round' }, treeG);
		label(treeG, 40, 500, `the needle at ${Math.round((Math.atan2(1, -a) * 180) / Math.PI)}° lies in thin triangle ${i + 1} of ${n}`, 12, C.gold);
	}

	function drawChart(): void {
		chartG.replaceChildren();
		const f = frame(chartG, { x: 650, y: 60, w: 410, h: 380 }, [0, KMAX], [0, 1], {
			x: Array.from({ length: KMAX + 1 }, (_, i) => [i, String(i)] as [number, string]),
			y: [0, 0.25, 0.5, 0.75, 1].map((v) => [v, v.toFixed(2)] as [number, string]),
			xLabel: 'depth k (number of halvings)',
			yLabel: 'area of the union / area of the triangle',
		});
		const ks = Array.from({ length: KMAX + 1 }, (_, i) => i);
		polyline(chartG, ks.map((kk) => [f.x(kk), f.y(Math.min(1, treeBound(kk, RULES[rule][1](kk))))]), C.muted, { 'stroke-dasharray': '5 4', 'stroke-width': 1.5 });
		const pts = ks.filter((kk) => exact(kk, rule)).map((kk) => [f.x(kk), f.y(exact(kk, rule)!.area / TRIANGLE_AREA)] as [number, number]);
		polyline(chartG, pts, C.green);
		for (const [x, y] of pts) el('circle', { cx: x, cy: y, r: 3.5, fill: C.green }, chartG);
		const cur = exact(k, rule);
		if (cur) el('circle', { cx: f.x(k), cy: f.y(cur.area / TRIANGLE_AREA), r: 7, fill: 'none', stroke: C.gold, 'stroke-width': 2 }, chartG);
		label(chartG, 840, 130, '— exact area   - - lemma bound', 12, C.muted);
	}

	function update(): void {
		drawTree();
		drawChart();
		const alpha = RULES[rule][1](k);
		const e = exact(k, rule);
		const scan = treeAreaScan(perronTree(k, alpha, 1), 4000);
		const sl = slide < 1 ? treeAreaScan(perronTree(k, alpha, slide), 1500) / TRIANGLE_AREA : NaN;
		out.textContent = e
			? `k = ${k}: exact area ${num(e.area / TRIANGLE_AREA, 6)}·|T| (${e.pieces} linear pieces) · midpoint check ${num(scan / TRIANGLE_AREA, 6)} · lemma bound ${num(treeBound(k, alpha), 4)}${slide < 1 ? ` · at this stage of assembly ≈ ${num(sl, 4)}` : ''} · three rotated trees (all 180°) have area at most ${num((3 * e.area), 4)}`
			: 'computing…';
	}

	// exact areas for every depth, computed in a worker (depth 9 has about
	// 2·10⁶ crossings to sort); small depths come back first
	let worker: Worker | null = null;
	const asked = new Set<string>();
	function fill(): void {
		if (!worker) {
			worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
			worker.onmessage = (e: MessageEvent<Reply>) => {
				const r = e.data;
				if (!('key' in r)) return;
				cache.set(r.key, { area: r.area, pieces: r.pieces });
				update();
			};
		}
		for (let kk = 0; kk <= KMAX; kk++) {
			const key = `${kk}:${rule}`;
			if (asked.has(key)) continue;
			asked.add(key);
			worker.postMessage({ type: 'perron', key, k: kk, alpha: RULES[rule][1](kk) } satisfies Job);
		}
	}

	slider(fig.controls, 'depth k', { min: 0, max: KMAX, step: 1, value: k }, (v) => {
		k = v;
		update();
	});
	const slideInput = slider(fig.controls, 'assemble', { min: 0, max: 1, step: 0.01, value: slide, format: (v) => v.toFixed(2) }, (v) => {
		slide = v;
		update();
	});
	const dirInput = slider(fig.controls, 'direction', { min: 0, max: 1, step: 0.001, value: psi, format: (v) => `${Math.round((Math.atan2(1, HALF_BASE - v * 2 * HALF_BASE) * 180) / Math.PI)}°` }, (v) => {
		psi = v;
		drawTree();
	});
	select(fig.controls, 'α', RULES.map((r) => r[0]), (i) => {
		rule = i;
		fill();
	});
	let phase = 0;
	playback(fig.controls, fig.root, (dt) => {
		phase = (phase + dt / 8) % 2;
		psi = phase < 1 ? phase : 2 - phase;
		dirInput.value = String(psi);
		dirInput.dispatchEvent(new Event('input'));
	});
	void slideInput;
	update();
	onceNear(fig.root, fill);
}
