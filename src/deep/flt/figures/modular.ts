import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { renderTex, tex } from '../../../tex';
import { ap, countPoints, etaProduct, NEWFORMS, points, primesBelow } from '../math';

const MAXB = 1000;
const GRID_PRIMES = primesBelow(62);
const ALL_PRIMES = primesBelow(MAXB + 1);

const curveTex = (E: bigint[]): string => {
	const [a1, a2, a3, a4, a6] = E.map(Number);
	const term = (c: number, s: string, first = false): string => (c === 0 ? '' : `${c < 0 ? ' - ' : first ? '' : ' + '}${Math.abs(c) === 1 && s ? '' : Math.abs(c)}${s}`);
	const lhs = `y^2${term(a1, 'xy')}${term(a3, 'y')}`;
	const rhs = `x^3${term(a2, 'x^2')}${term(a4, 'x')}${term(a6, '')}`;
	return `${lhs} = ${rhs}`;
};

// Figure 4: modularity made visible. Count points of an elliptic curve mod p,
// form a_p = p + 1 − #E(𝔽_p), and compare with the q-expansion of an
// η-product computed independently by Euler's pentagonal theorem.
export function modularFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Counting points mod p reproduces a modular form',
		`Left: the solutions of the curve's equation over ${tex`\mathbb{F}_p`}, one dot per point, plus the point at infinity. Their number is ${tex`p + 1 - a_p`}, and Hasse's theorem bounds ${tex`|a_p| \le 2\sqrt p`}. Right: ${tex`a_p / 2\sqrt p`} for every prime up to the bound, from point counts (bars) and from the coefficient of ${tex`q^p`} in an η-product (dots), the two computed by unrelated methods. When curve and form have the same level the dots sit exactly on the bars, at good and bad primes alike, and that is the modularity theorem for this curve. Pick a form of a different level and they disagree almost everywhere (red). The curves of conductor 27, 32 and 36 have complex multiplication, by ${tex`\mathbb{Q}(\sqrt{-3})`}, ${tex`\mathbb{Q}(i)`} and ${tex`\mathbb{Q}(\sqrt{-3})`}, so ${tex`a_p = 0`} at every prime inert in that field: half of all primes, in density.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Points over 𝔽ₚ');
	const right = panel(grid, 'aₚ from points, against the form');
	const eqBox = document.createElement('p');
	eqBox.className = 'flt-eq';
	left.appendChild(eqBox);
	const svgL = el('svg', { viewBox: '0 0 400 400', role: 'img', 'aria-label': 'Points of the curve over a finite field' }, left);
	const formBox = document.createElement('p');
	formBox.className = 'flt-eq';
	right.appendChild(formBox);
	const svgR = el('svg', { viewBox: '0 0 500 280', role: 'img', 'aria-label': 'Normalised a_p from point counts and from the eta product' }, right);
	const qBox = document.createElement('p');
	qBox.className = 'flt-q';
	right.appendChild(qBox);

	const cache = new Map<number, bigint[]>();
	const coeffs = (i: number): bigint[] => {
		if (!cache.has(i)) cache.set(i, etaProduct(NEWFORMS[i].eta, MAXB));
		return cache.get(i)!;
	};
	let ci = 0, fi = 0, pi = 4, bound = 200;
	const out = readout(fig.controls);

	function drawPoints(): void {
		const E = NEWFORMS[ci].curve, p = GRID_PRIMES[pi];
		svgL.replaceChildren();
		const S = 360, o = 30, cell = S / p;
		el('rect', { x: o, y: 6, width: S, height: S, fill: 'none', stroke: ink.line }, svgL);
		for (const t of [0, Math.floor((p - 1) / 2), p - 1]) {
			text(svgL, o + (t + 0.5) * cell, S + 22, String(t), { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });
			text(svgL, o - 6, 6 + S - (t + 0.5) * cell + 4, String(t), { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
		}
		text(svgL, o + S / 2, S + 38, 'x', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
		text(svgL, 10, 6 + S / 2, 'y', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
		const r = Math.max(1.4, Math.min(cell * 0.38, 7));
		for (const [x, y] of points(E, p)) el('circle', { cx: o + (x + 0.5) * cell, cy: 6 + S - (y + 0.5) * cell, r, fill: ink.blue }, svgL);
	}

	function drawChart(): void {
		const c = coeffs(fi), E = NEWFORMS[ci].curve;
		svgR.replaceChildren();
		const X0 = 40, Y0 = 14, PW = 450, PH = 220;
		const X = (p: number): number => X0 + (p / bound) * PW;
		const Y = (v: number): number => Y0 + PH / 2 - (v * PH) / 2;
		for (const v of [-1, 0, 1]) {
			el('line', { x1: X0, x2: X0 + PW, y1: Y(v), y2: Y(v), stroke: ink.line, 'stroke-dasharray': v ? '3 3' : '' }, svgR);
			text(svgR, X0 - 6, Y(v) + 4, v ? (v > 0 ? '+1' : '−1') : '0', { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
		}
		for (let t = 0; t <= bound; t += bound / 4) text(svgR, X(t), Y0 + PH + 18, String(t), { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });
		text(svgR, X0 + PW, Y0 + PH + 36, 'p', { 'font-size': 12, 'text-anchor': 'end', fill: ink.muted });
		const ps = ALL_PRIMES.filter((p) => p <= bound);
		const bw = Math.max(1, Math.min(4, (PW / ps.length) * 0.5));
		let agree = 0;
		for (const p of ps) {
			const a = ap(E, p), s = 2 * Math.sqrt(p);
			el('line', { x1: X(p), x2: X(p), y1: Y(0), y2: Y(a / s), stroke: ink.blue, 'stroke-width': bw, 'stroke-opacity': 0.75 }, svgR);
			const ok = BigInt(a) === c[p];
			if (ok) agree++;
			el('circle', { cx: X(p), cy: Y(Number(c[p]) / s), r: ps.length > 100 ? 1.8 : 2.6, fill: ok ? ink.gold : ink.red }, svgR);
		}
		const p = GRID_PRIMES[pi];
		const n = countPoints(E, p), a = p + 1 - n;
		out.textContent = `p = ${p}: #E(𝔽ₚ) = ${n} (${n - 1} affine + ∞), so aₚ = ${p} + 1 − ${n} = ${a}; coefficient of q^${p} = ${c[p]} ${BigInt(a) === c[p] ? '✓' : '✗'}.   Up to ${bound}: ${agree} of ${ps.length} primes agree.`;
	}

	function drawText(): void {
		const f = NEWFORMS[fi], E = NEWFORMS[ci];
		eqBox.innerHTML = `${E.label}: ${renderTex(curveTex(E.curve))}`;
		const prod = f.eta.map(([d, e]) => `(1 - q^{${d === 1 ? '' : d}n})${e > 1 ? `^${e}` : ''}`).join('');
		const lead = f.eta.reduce((t, [d, e]) => t + d * e, 0) / 24;
		formBox.innerHTML = `level ${f.level}: ${renderTex(`${f.etaTex} = q${lead > 1 ? `^{${lead}}` : ''}\\prod_{n\\ge1}${prod}`)}`;
		const c = coeffs(fi);
		const terms: string[] = [];
		for (let k = 1; k <= 16; k++) {
			const v = Number(c[k]);
			if (!v) continue;
			const mono = k === 1 ? 'q' : `q^{${k}}`;
			terms.push(`${terms.length ? (v < 0 ? ' - ' : ' + ') : v < 0 ? '-' : ''}${Math.abs(v) === 1 ? '' : Math.abs(v)}${mono}`);
		}
		qBox.innerHTML = renderTex(`${terms.join('')} + \\cdots`);
	}

	const all = (): void => {
		drawText();
		drawPoints();
		drawChart();
	};
	const curveSel = select(fig.controls, 'Curve', NEWFORMS.map((f) => f.label), (i) => {
		ci = i;
		fi = i;
		formSel.selectedIndex = i;
		all();
	});
	const formSel = select(fig.controls, 'Form', NEWFORMS.map((f) => `level ${f.level}`), (i) => {
		fi = i;
		all();
	});
	curveSel.selectedIndex = 0;
	slider(fig.controls, 'p', { min: 0, max: GRID_PRIMES.length - 1, step: 1, value: pi, format: (v) => String(GRID_PRIMES[v]) }, (v) => {
		pi = v;
		drawPoints();
		drawChart();
	});
	slider(fig.controls, 'up to', { min: 100, max: MAXB, step: 100, value: bound }, (v) => {
		bound = v;
		drawChart();
	});
	all();
}
