import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { bmod, countBSGS, curve, invariants, mulberry, primes, reduceShort, shortModel, type Curve } from '../math';
import { records } from '../records';
import { axes, chunked, polyline } from './plot';

// Figure 5: a_p for every good prime up to X. Left, a_p/2√p against p: the
// Hasse bound is the frame. Right, the histogram against the Sato–Tate
// semicircle (non-CM) or the CM distribution.

interface Case {
	name: string;
	E: Curve;
	cm: boolean;
}

const rec31 = records.find((r) => r.rank === 31)!;
const CASES: Case[] = [
	{ name: '37a1: y² + y = x³ − x (no CM)', E: curve([0, 0, 1, -1, 0]), cm: false },
	{ name: '11a3: y² + y = x³ − x² (no CM)', E: curve([0, -1, 1, 0, 0]), cm: false },
	{ name: 'rank-31 curve (no CM)', E: curve(rec31.ainvs), cm: false },
	{ name: 'y² = x³ − x (CM by ℤ[i])', E: curve([-1, 0]), cm: true },
	{ name: 'y² = x³ + 1 (CM by ℤ[ω])', E: curve([0, 1]), cm: true },
];

const XMAX = 100000;
const BINS = 30;

export function satoTateFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Hasse’s bound and the Sato–Tate distribution',
		`For each prime ${tex`p \le 10^5`} of good reduction, ${tex`N_p`} is counted exactly (baby-step giant-step: find an ${tex`M`} in the Hasse interval with ${tex`MP = O`} for random points ${tex`P`}) and ${tex`t_p = a_p/2\sqrt p`} plotted. Left: every dot lies in ${tex`[-1, 1]`}; that is Hasse's theorem, the Riemann hypothesis for the curve over ${tex`\mathbb{F}_p`}. Right: how the ${tex`t_p`} are distributed. Writing ${tex`a_p = 2\sqrt p\cos\theta_p`}, Sato and Tate predicted for curves without complex multiplication the density ${tex`\tfrac{2}{\pi}\sin^2\theta`} on ${tex`[0, \pi]`}, which is the semicircle ${tex`\tfrac{2}{\pi}\sqrt{1 - t^2}`} drawn in gold; this is now a theorem. Curves with complex multiplication behave differently: ${tex`a_p = 0`} for the half of the primes that are inert in the CM field, and the angles of the rest are uniform, giving a spike at 0 plus the arcsine density ${tex`\tfrac{1}{2\pi}(1 - t^2)^{-1/2}`}. The moments in the readout tell the two apart: ${tex`\mathbb{E}[(a_p/\sqrt p)^4]`} tends to 2 (Sato–Tate) or 3 (CM).`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'a_p / 2√p against p');
	const right = panel(grid, 'Distribution of a_p / 2√p');
	const s1 = el('svg', { viewBox: '0 0 500 300', role: 'img', 'aria-label': 'Normalised traces against p' }, left);
	const s2 = el('svg', { viewBox: '0 0 500 300', role: 'img', 'aria-label': 'Histogram of normalised traces' }, right);
	const g1 = el('g', {}, s1), g2 = el('g', {}, s2);
	const out = readout(fig.controls);
	let stop: () => void = () => {};
	let C = CASES[0];
	let ps: number[] = [], ts: number[] = [];

	function start(): void {
		stop();
		ps = [];
		ts = [];
		const s = shortModel(C.E), { disc } = invariants(C.E);
		const list = primes(XMAX, 5);
		const rnd = mulberry(5);
		let k = 0;
		stop = chunked(
			() => {
				if (k >= list.length) return true;
				const p = list[k++];
				if (bmod(disc.n, p) === 0 || bmod(disc.d, p) === 0) return false;
				const Ep = reduceShort(s.A, s.B, p);
				if (!Ep) return false;
				const N = countBSGS(Ep, rnd);
				ps.push(p);
				ts.push((p + 1 - N) / (2 * Math.sqrt(p)));
				return false;
			},
			draw,
		);
	}

	function draw(): void {
		g1.replaceChildren();
		g2.replaceChildren();
		const lx = (p: number): number => Math.log10(p);
		const a1 = axes(g1, { x0: 50, y0: 16, w: 430, h: 240 }, [lx(5), 5], [-1.15, 1.15], { xticks: [1, 2, 3, 4, 5], xfmt: (v) => `10${'⁰¹²³⁴⁵'[v]}`, yticks: [-1, 0, 1], xlabel: 'p (log scale)' });
		for (const v of [-1, 1]) el('line', { x1: a1.X(lx(5)), x2: a1.X(5), y1: a1.Y(v), y2: a1.Y(v), stroke: ink.red, 'stroke-dasharray': '4 3' }, g1);
		// thin the scatter for drawing; every value is still in the statistics
		const step = Math.max(1, Math.floor(ps.length / 2500));
		let d = '';
		for (let i = 0; i < ps.length; i += step) d += `M${a1.X(lx(ps[i])).toFixed(1)},${a1.Y(ts[i]).toFixed(1)}h0.01`;
		el('path', { d, stroke: ink.blue, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-opacity': 0.7 }, g1);
		text(g1, a1.X(5) - 4, a1.Y(1) - 5, 'Hasse: |a_p| ≤ 2√p', { 'font-size': 12, fill: ink.red, 'text-anchor': 'end' });

		const counts = new Array(BINS).fill(0);
		for (const t of ts) counts[Math.min(BINS - 1, Math.max(0, Math.floor(((t + 1) / 2) * BINS)))]++;
		const n = ts.length || 1;
		const dens = counts.map((c) => (c / n) * (BINS / 2));
		const ymax = C.cm ? 1.6 : 0.9;
		const a2 = axes(g2, { x0: 46, y0: 16, w: 430, h: 240 }, [-1, 1], [0, ymax], { xticks: [-1, -0.5, 0, 0.5, 1], yticks: [0, 0.5, 1, 1.5].filter((v) => v <= ymax), xlabel: 't = a_p / 2√p' });
		dens.forEach((v, i) => {
			const x0 = a2.X(-1 + (2 * i) / BINS), x1 = a2.X(-1 + (2 * (i + 1)) / BINS);
			const top = Math.min(v, ymax);
			el('rect', { x: x0 + 0.5, y: a2.Y(top), width: x1 - x0 - 1, height: a2.Y(0) - a2.Y(top), fill: ink.blue, 'fill-opacity': 0.65 }, g2);
			if (v > ymax) text(g2, (x0 + x1) / 2, a2.Y(ymax) + 12, `${v.toFixed(1)}↑`, { 'font-size': 11, 'text-anchor': 'middle', fill: ink.text });
		});
		const semi: [number, number][] = [];
		const arcs: [number, number][] = [];
		for (let t = -0.999; t <= 0.999; t += 0.01) {
			semi.push([a2.X(t), a2.Y((2 / Math.PI) * Math.sqrt(1 - t * t))]);
			arcs.push([a2.X(t), a2.Y(Math.min(ymax, 1 / (2 * Math.PI * Math.sqrt(1 - t * t))))]);
		}
		polyline(g2, semi, { stroke: ink.gold, 'stroke-width': 2, 'stroke-opacity': C.cm ? 0.35 : 1 });
		if (C.cm) {
			polyline(g2, arcs, { stroke: ink.green, 'stroke-width': 2 });
			text(g2, a2.X(-0.9), a2.Y(ymax) + 28, 'CM: ½δ₀ + arcsine/2', { 'font-size': 12, fill: ink.green });
		}
		text(g2, C.cm ? a2.X(-0.9) : a2.X(0.98), a2.Y(ymax) + 12, 'Sato–Tate (2/π)√(1−t²)', { 'font-size': 12, fill: ink.gold, 'text-anchor': C.cm ? 'start' : 'end', 'fill-opacity': C.cm ? 0.6 : 1 });

		let m2 = 0, m4 = 0, worst = 0;
		for (const t of ts) {
			const x2 = 4 * t * t;
			m2 += x2;
			m4 += x2 * x2;
			worst = Math.max(worst, Math.abs(t));
		}
		out.textContent = `${ts.length.toLocaleString('en')} good primes up to ${(ps.at(-1) ?? 0).toLocaleString('en')}${ps.length && ps.at(-1)! < XMAX - 100 ? ' (counting…)' : ''};  max |a_p|/2√p = ${worst.toFixed(4)} ${worst <= 1 ? '≤ 1 ✓' : '✗'};  mean (a_p/√p)² = ${(m2 / n).toFixed(3)} (→ 1);  mean (a_p/√p)⁴ = ${(m4 / n).toFixed(3)} (→ 2 without CM, 3 with)`;
	}

	select(fig.controls, 'Curve', CASES.map((c) => c.name), (i) => {
		C = CASES[i];
		start();
	});
	fig.controls.append(out);
	// start counting when the figure first comes into view
	new IntersectionObserver((entries, obs) => {
		if (entries[0].isIntersecting) {
			obs.disconnect();
			start();
		}
	}).observe(fig.root);
	draw();
}
