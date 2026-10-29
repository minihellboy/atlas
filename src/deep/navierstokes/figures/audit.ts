import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { splitSvg } from './split';
import { auditPoly } from '../math';
import { setSelected } from '../figure-ui';

const H = 375, KMAX = 512;

// Cumulative lattice sums S(K) for K = 1..KMAX, built shell by shell (|k|∞ = K)
function cumulative(p: number, lean: boolean): Float64Array {
	const out = new Float64Array(KMAX + 1);
	const w = (a: number, b: number): number => (lean ? 1 + Math.abs(a) + Math.abs(b) : 1 + Math.hypot(a, b)) ** -p;
	let s = 0;
	for (let K = 1; K <= KMAX; K++) {
		for (let a = -K; a <= K; a++) s += w(a, K) + w(a, -K);
		for (let b = -K + 1; b <= K - 1; b++) s += w(K, b) + w(-K, b);
		out[K] = s;
	}
	return out;
}

export function auditFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 10',
		'Lean is not the paper: two of the audit\'s examples, recomputed',
		`First panel: the audit's warm-up (its Example 2.1): the claim ${tex`p(x) = x^3 - x^2 - x + 1 \ge 0`} for ${tex`x \ge -1`} with a wrong proof, "roots ${tex`-1`} (double) and 1, so ${tex`p = (x-1)(x+1)^2`}". That polynomial is not ${tex`p`} (red); the correct factorisation is ${tex`(x-1)^2(x+1)`} (green, on top of ${tex`p`}). Asked to formalise the wrong argument, a model produced a correct Lean proof with the right factorisation: Lean accepted a proof, but not the one written. Second panel: the audit's Example 3.1 from OpenAI's paper: bounding ${tex`N^{-1}F`} through its Fourier series needs ${tex`\sum (1+|k|)^{1-j}`} to converge over ${tex`k\in\Z^2`}, where ${tex`j`} is the number of derivatives spent beyond the output's. The paper spends ${tex`j = 4`} (sum of ${tex`(1+|k|)^{-3}`}); the cited Lean lemma spends ${tex`j = 5`}, with the series ${tex`\sum (1+|k_1|+|k_2|)^{-4}`}. Both are valid; Lean's statement is weaker. Partial sums are computed here over the square ${tex`|k|_\infty \le K`}.`,
	);
	const [svgA, svgB] = splitSvg(fig.body, H, [[0, 600], [575, 525]]);
	// --- Panel A: the polynomial
	const A = { x0: 50, x1: 500, y0: 34, y1: 280 }, XA = [-1.6, 2.4], YA = [-3, 4.5];
	const ax = (x: number): number => A.x0 + ((x - XA[0]) / (XA[1] - XA[0])) * (A.x1 - A.x0);
	const ay = (y: number): number => A.y1 - ((Math.max(YA[0] - 5, Math.min(YA[1] + 5, y)) - YA[0]) / (YA[1] - YA[0])) * (A.y1 - A.y0);
	text(svgA, A.x0, 18, 'A wrong proof, a correct Lean proof (Example 2.1)', { 'font-size': 12, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	el('rect', { x: ax(-1), y: A.y0, width: ax(XA[1]) - ax(-1), height: A.y1 - A.y0, fill: '#ffffff', 'fill-opacity': 0.025 }, svgA);
	for (let y = -3; y <= 4; y++) {
		el('line', { x1: A.x0, x2: A.x1, y1: ay(y), y2: ay(y), stroke: y === 0 ? '#3a3a48' : '#1c1c26' }, svgA);
		text(svgA, A.x0 - 6, ay(y) + 3, String(y), { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
	}
	for (let x = -1; x <= 2; x++) {
		el('line', { x1: ax(x), x2: ax(x), y1: A.y0, y2: A.y1, stroke: x === 0 ? '#3a3a48' : '#1c1c26' }, svgA);
		text(svgA, ax(x), A.y1 + 14, String(x), { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
	}
	text(svgA, ax(-1) + 4, A.y0 + 12, 'x ≥ −1', { 'font-size': 9.5, fill: '#8a8a9a' });
	const curve = (f: (x: number) => number): string => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const x = XA[0] + (i / 200) * (XA[1] - XA[0]);
			d += `${i ? 'L' : 'M'}${ax(x).toFixed(1)} ${ay(f(x)).toFixed(1)}`;
		}
		return d;
	};
	const clip = el('clipPath', { id: 'audit-clip' }, el('defs', {}, svgA));
	el('rect', { x: A.x0, y: A.y0, width: A.x1 - A.x0, height: A.y1 - A.y0 }, clip);
	const plotG = el('g', { 'clip-path': 'url(#audit-clip)' }, svgA);
	const claimedPath = el('path', { d: curve(auditPoly.claimed), fill: 'none', stroke: '#f07a6e', 'stroke-width': 2, 'stroke-dasharray': '6 4' }, plotG);
	el('path', { d: curve(auditPoly.p), fill: 'none', stroke: '#e4e4ee', 'stroke-width': 6, 'stroke-opacity': 0.35 }, plotG);
	const correctPath = el('path', { d: curve(auditPoly.correct), fill: 'none', stroke: '#5fd3a6', 'stroke-width': 1.8 }, plotG);
	const legA = [
		['p(x) = x³ − x² − x + 1', '#e4e4ee'],
		['NL proof: (x − 1)(x + 1)²', '#f07a6e'],
		['Lean proof: (x − 1)²(x + 1)', '#5fd3a6'],
	];
	legA.forEach(([l, c], i) => {
		const y = A.y1 + 34 + i * 19;
		el('line', { x1: A.x0, x2: A.x0 + 14, y1: y, y2: y, stroke: c, 'stroke-width': i ? 2 : 5, 'stroke-opacity': i ? 1 : 0.45 }, svgA);
		text(svgA, A.x0 + 22, y + 4, l, { 'font-size': 12, fill: '#c6c6d2' });
	});

	// --- Panel B: partial sums
	const B = { x0: 640, x1: 1080, y0: 34, y1: 280 }, LK = Math.log10(KMAX), LY = [-0.6, 3.6];
	const bx = (K: number): number => B.x0 + (Math.log10(K) / LK) * (B.x1 - B.x0);
	const by = (v: number): number => B.y1 - ((Math.max(LY[0], Math.min(LY[1], Math.log10(v))) - LY[0]) / (LY[1] - LY[0])) * (B.y1 - B.y0);
	text(svgB, B.x0, 18, 'Does the Fourier series sum? (Example 3.1)', { 'font-size': 12, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	for (let e = 0; e <= 3; e++) {
		el('line', { x1: B.x0, x2: B.x1, y1: by(10 ** e), y2: by(10 ** e), stroke: '#1c1c26' }, svgB);
		text(svgB, B.x0 - 6, by(10 ** e) + 3, String(10 ** e), { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
	}
	for (const K of [1, 4, 16, 64, 256]) {
		el('line', { x1: bx(K), x2: bx(K), y1: B.y0, y2: B.y1, stroke: '#1c1c26' }, svgB);
		text(svgB, bx(K), B.y1 + 14, String(K), { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
	}
	text(svgB, B.x1, B.y1 + 30, 'K, frequencies |k|∞ ≤ K', { 'font-size': 10, 'text-anchor': 'end', fill: '#8a8a9a' });
	text(svgB, B.x0 + 6, B.y0 + 12, 'partial sum S(K), log scale', { 'font-size': 9.5, fill: '#8a8a9a' });
	const sums = new Map<number, Float64Array>();
	const series = (p: number): Float64Array => {
		if (!sums.has(p)) sums.set(p, cumulative(p, false));
		return sums.get(p)!;
	};
	const leanSeries = cumulative(4, true);
	const pathOf = (S: Float64Array): string => {
		let d = '';
		for (let K = 1; K <= KMAX; K = Math.max(K + 1, Math.round(K * 1.08))) d += `${d ? 'L' : 'M'}${bx(K).toFixed(1)} ${by(S[K]).toFixed(1)}`;
		return `${d}L${bx(KMAX).toFixed(1)} ${by(S[KMAX]).toFixed(1)}`;
	};
	const fixed = [
		{ S: series(3), color: '#e4e4ee', label: 'paper, j = 4: Σ(1+|k|)^−3', dash: '' },
		{ S: leanSeries, color: '#6fb3f2', label: 'Lean, j = 5: Σ(1+|k₁|+|k₂|)^−4', dash: '' },
	];
	fixed.forEach((f, i) => {
		el('path', { d: pathOf(f.S), fill: 'none', stroke: f.color, 'stroke-width': 1.6, 'stroke-dasharray': f.dash, 'stroke-opacity': 0.8 }, svgB);
		text(svgB, B.x1 - 4, by(f.S[KMAX]) + (i ? 14 : -6), f.label, { 'font-size': 10, fill: f.color, 'text-anchor': 'end' });
	});
	const userPath = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2.4 }, svgB);
	const userLabel = text(svgB, 0, 0, '', { 'font-size': 10.5, fill: '#f2c14e' });

	let j = 3, show: 'nl' | 'lean' | 'both' = 'both';
	function drawA(): void {
		claimedPath.setAttribute('stroke-opacity', show === 'lean' ? '0.15' : '1');
		correctPath.setAttribute('stroke-opacity', show === 'nl' ? '0.15' : '1');
	}
	function drawB(): void {
		const S = series(j - 1);
		userPath.setAttribute('d', pathOf(S));
		const growing = j - 1 <= 2;
		userLabel.setAttribute('x', String(B.x0 + 6));
		userLabel.setAttribute('y', String(B.y0 + 30));
		userLabel.textContent = `your j = ${j}: Σ(1+|k|)^${1 - j} ${growing ? 'keeps growing: diverges' : 'levels off: converges'}`;
		let maxNL = 0, maxOK = 0;
		for (let x = -1; x <= 2; x += 0.001) {
			maxNL = Math.max(maxNL, Math.abs(auditPoly.p(x) - auditPoly.claimed(x)));
			maxOK = Math.max(maxOK, Math.abs(auditPoly.p(x) - auditPoly.correct(x)));
		}
		out.textContent = `on [−1, 2]: max |p − NL factorisation| = ${maxNL.toFixed(3)}, max |p − Lean factorisation| = ${maxOK.toExponential(1)} · S(${KMAX}) for j = ${j}: ${S[KMAX].toFixed(4)} (S(256) = ${S[256].toFixed(4)})`;
	}

	const modes: ['nl' | 'lean' | 'both', string][] = [['both', 'Compare both'], ['nl', 'Written proof’s factorisation'], ['lean', 'Lean proof’s factorisation']];
	const mb = modes.map(([m, label]) => {
		const b = button(fig.controls, label, () => {
			show = m;
			mb.forEach((x) => setSelected(x, x === b));
			drawA();
		});
		setSelected(b, m === show);
		return b;
	});
	slider(fig.controls, 'extra derivatives j', { min: 2, max: 6, step: 1, value: j }, (v) => {
		j = v;
		drawB();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	drawA();
	drawB();

	const cmp = document.createElement('div');
	cmp.className = 'audit-cmp';
	cmp.innerHTML = `
		<div style="--c: var(--accent)"><h3>Example 3.1 · Lemma 8.6, eq. (8.19)</h3>
			Paper: <span class="f">${tex`\|N^{-1}F\|_{C^m} \le C_m \|F\|_{C^{m+4}}`}</span>
			Lean, <code>norm_derivativeWord_inverse_le</code> (NavierStokes/SmoothFamilyTorusInverse.lean, commit f9e8bc5), read as the audit reads it: <span class="f">${tex`\|N^{-1}F\|_{C^m} \le K_m \|F\|_{C^{m+5}}`}</span>
			The audit finds the same ${tex`m+5`} pattern in other declarations: the Lean results are weaker than the paper's.</div>
		<div style="--c: var(--blue)"><h3>Example 3.3 · pressure-flux bound (10.19), in Lemma 10.5</h3>
			Paper (for a.e. ${tex`t`}): <span class="f">${tex`\displaystyle \Big|\int \pi\, w\cdot\nabla\chi_R\Big| \le \frac{C_T}{R}\Big[(B_R+1)B_R^{1/2} + R^{-3/4}B_R^{3/4}\Big]`}</span>
			Lean, <code>exists_uniform_actual_pressure_flux_bound</code> (NavierStokes/R3/PressureFlux.lean), for every ${tex`t`}: <span class="f">${tex`\displaystyle \Big|\int \pi\, w\cdot\nabla\chi_R\Big| \le C_T\Big[(B_R^{1/2}+1)\Big(\frac{A_R}{R} + \frac{1}{R^2}\Big) + R^{-7/4}B_R^{3/4}\Big]`}</span>
			Here ${tex`A_R`} is a localised ${tex`L^2`} norm of ${tex`\nabla w`} and ${tex`B_R`} a localised ${tex`L^6`} norm of ${tex`w`}. A different bound by a different route: Sobolev embedding and ${tex`L^2`} bounds for the Riesz transforms instead of ${tex`L^{3/2}`}, other Hölder exponents.</div>`;
	fig.body.appendChild(cmp);
}
