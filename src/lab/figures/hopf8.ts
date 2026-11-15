import { el, text } from '../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../deep/figure';
import { ink, studyFigure } from '../../deep/study';
import { tex } from '../../tex';
import { cdConj, cdMul, norm, type Vec } from '../../deep/s6/math';

const W = 1100, H = 430;

// A random unit element of the Cayley–Dickson algebra of dimension d
function randomUnit(d: number, rnd: () => number): Vec {
	const v = Array.from({ length: d }, () => {
		// Box–Muller: Gaussian coordinates give a uniform direction
		const u = Math.max(1e-12, rnd()), w = rnd();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w);
	});
	const n = norm(v);
	return v.map((x) => x / n);
}

// The slope a⁻¹b of the pair (a, b), and of the naive orbit point (ua, ub); their distance
export function slopeDrift(u: Vec, a: Vec, b: Vec): number {
	const inv = (x: Vec): Vec => {
		const n2 = norm(x) ** 2;
		return cdConj(x).map((t) => t / n2);
	};
	const s = cdMul(inv(a), b), t = cdMul(inv(cdMul(u, a)), cdMul(u, b));
	return Math.hypot(...s.map((x, i) => x - t[i])) / (norm(s) || 1);
}

// Figure 1: is {(ua, ub)} the fibre through (a, b)? Yes over ℂ and ℍ, no over 𝕆
export function driftFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Where the octonions differ: orbits drift off the fibres',
		`Two pairs lie on the same fibre when they have the same slope ${tex`a^{-1}b`}. Multiplying a pair on the left by a unit ${tex`u`} gives ${tex`(ua, ub)`}, with slope ${tex`(ua)^{-1}(ub)`}. If multiplication is associative this is ${tex`a^{-1}u^{-1}u\,b = a^{-1}b`}: the orbit of the group of units is the fibre. The figure draws random ${tex`u, a, b`} and plots how far the slope moves. Over ${tex`\mathbb{C}`} and ${tex`\H`} it does not move, up to rounding. Over ${tex`\mathbb{O}`} it moves by an amount of order 1: the unit octonions are not a group, and the fibres of ${tex`S^{15} \to S^8`} are not its orbits. They are the lines ${tex`\{(\alpha, \alpha s)\}`}, which needs only ${tex`\alpha^{-1}(\alpha s) = s`}, true in every alternative algebra.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Slope drift under left multiplication in three algebras' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let seed = 1;

	function draw(): void {
		g.replaceChildren();
		let s = seed * 7919;
		const rnd = (): number => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
		const ALG: [string, number, string][] = [['ℂ', 2, ink.blue], ['ℍ', 4, ink.green], ['𝕆', 8, ink.gold]];
		const TRIALS = 1500, BINS = 50, X0 = 80, X1 = 780, Y0 = 350, HH = 270, TOP = 2;
		el('rect', { x: X0, y: Y0 - HH, width: X1 - X0, height: HH, fill: '#12121a', stroke: '#2c2c38' }, g);
		const stats: { name: string; max: number; mean: number; lineCheck: number }[] = [];
		ALG.forEach(([name, d, color]) => {
			const h = new Array<number>(BINS).fill(0);
			let max = 0, mean = 0, lineCheck = 0;
			for (let k = 0; k < TRIALS; k++) {
				const u = randomUnit(d, rnd), a = randomUnit(d, rnd), b = randomUnit(d, rnd);
				const drift = slopeDrift(u, a, b);
				max = Math.max(max, drift);
				mean += drift / TRIALS;
				h[Math.min(BINS - 1, Math.floor((drift / TOP) * BINS))]++;
				// along the true fibre the slope is constant: α⁻¹(αs) = s
				const slope = cdMul(cdConj(a), b), back = cdMul(cdConj(u), cdMul(u, slope));
				lineCheck = Math.max(lineCheck, Math.hypot(...slope.map((x, i) => x - back[i])));
			}
			stats.push({ name, max, mean, lineCheck });
			if (max < 1e-9) {
				el('line', { x1: X0 + 2, y1: Y0, x2: X0 + 2, y2: Y0 - HH * 0.96, stroke: color, 'stroke-width': name === 'ℂ' ? 7 : 3 }, g);
				return;
			}
			const top = Math.max(...h);
			let p = `M${X0},${Y0}`;
			h.forEach((v, i) => {
				const x = X0 + ((X1 - X0) * i) / BINS, y = Y0 - (HH * 0.9 * v) / top;
				p += `L${x.toFixed(1)},${y.toFixed(1)}L${(x + (X1 - X0) / BINS).toFixed(1)},${y.toFixed(1)}`;
			});
			el('path', { d: `${p}L${X1},${Y0}`, fill: color, 'fill-opacity': 0.16, stroke: color, 'stroke-width': 1.8 }, g);
		});
		for (const v of [0, 0.5, 1, 1.5, 2]) text(g, X0 + ((X1 - X0) * v) / TOP, Y0 + 20, v.toFixed(1), { 'font-size': 12, 'text-anchor': 'middle' });
		text(g, (X0 + X1) / 2, Y0 + 44, 'relative change of the slope:  |(ua)⁻¹(ub) − a⁻¹b| / |a⁻¹b|', { 'font-size': 13, 'text-anchor': 'middle', style: 'white-space:pre' });
		text(g, X0, Y0 - HH - 12, `${TRIALS} random triples (u, a, b) in each algebra`, { 'font-size': 14, fill: ink.text });
		stats.forEach((st, k) => {
			text(g, 820, 100 + k * 78, `${st.name}: largest drift ${st.max < 1e-9 ? st.max.toExponential(1) : st.max.toFixed(3)}`, { 'font-size': 14, fill: ALG[k][2] });
			text(g, 820, 122 + k * 78, st.max < 1e-9 ? 'orbit = fibre' : `mean ${st.mean.toFixed(3)}: orbit ≠ fibre`, { 'font-size': 13, fill: st.max < 1e-9 ? ink.muted : ink.red });
			text(g, 820, 142 + k * 78, `ū(u s) − s: ${st.lineCheck.toExponential(1)}`, { 'font-size': 12 });
		});
		out.textContent = `${stats[0].max < 1e-9 && stats[1].max < 1e-9 && stats[2].max > 0.1 ? '✓' : '✗'} associative algebras: no drift; octonions: drift of order 1   ·   ${stats.every((st) => st.lineCheck < 1e-9) ? '✓' : '✗'} in all three, ū(u s) = s: the lines {(α, αs)} are well defined`;
	}
	button(fig.controls, 'New random triples', () => {
		seed += 1;
		draw();
	});
	draw();
}
