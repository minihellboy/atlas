import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { e8Counts, eisenstein, leechTheta, sigma, thetaAt } from '../math';

const W = 560, H = 360;

// Figure 5: theta series. Left: E8 vectors counted norm by norm against the
// Eisenstein series E4; the Leech series E4³ − 720Δ. Right: the functional
// equation θ(i/t) = t^{k} θ(it) (Poisson summation for a self-dual lattice),
// both sides evaluated from the coefficients.
export function thetaFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Counting lattice vectors gives a modular form',
		`Left: the number of ${tex`E_8`} vectors of norm ${tex`2n`}, counted directly (integer vectors with even coordinate sum, plus half-integer ones), against the coefficients ${tex`240\,\sigma_3(n)`} of the Eisenstein series ${tex`E_4`}. They agree for every ${tex`n`}, because the space of modular forms of weight 4 is one-dimensional. The Leech column is ${tex`E_4^3 - 720\Delta`}, the only weight-12 form starting ${tex`1 + 0q`}: no vectors of norm 2, and 196,560 of norm 4. Right: the theta function ${tex`\theta(it) = \sum_n c_n e^{-2\pi n t}`} satisfies ${tex`\theta(i/t) = t^{k}\,\theta(it)`} (${tex`k = 4`} for ${tex`E_8`}, 12 for Leech). That is Poisson summation over a lattice that is its own dual, and it is the identity Viazovska's magic function is built to exploit. Both sides are evaluated from the same coefficients.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Vectors by norm');
	const right = panel(grid, 'Self-duality: θ(i/t) = tᵏ θ(it)');

	const N = 9;
	const e8 = e8Counts(N), e4 = eisenstein(4, N), leech = leechTheta(N);
	const fmt = (x: bigint): string => x.toLocaleString('en');
	const rows = Array.from({ length: N }, (_, n) =>
		`<tr><td>${2 * n}</td><td>${fmt(e8[n])}</td><td>${n ? `240·${sigma(3, n)}` : '1'}</td><td class="${e8[n] === e4[n] ? 'ok' : 'bad'}">${e8[n] === e4[n] ? '✓' : '✗'}</td><td>${fmt(leech[n])}</td></tr>`,
	).join('');
	const table = document.createElement('div');
	table.className = 'study-table';
	table.innerHTML = `<table class="e8-theta"><thead><tr><th>norm</th><th>E₈ counted</th><th>240σ₃(n)</th><th></th><th>Leech</th></tr></thead><tbody>${rows}</tbody></table>`;
	left.appendChild(table);

	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Functional equation of the theta series' }, right);
	const X0 = 60, Y0 = 20, PW = 470, PH = 280;
	const T0 = 0.35, T1 = 2.5;
	const big = { e8: e8Counts(40), leech: leechTheta(40) };
	let which: 'e8' | 'leech' = 'e8';
	let tCur = 0.7;
	const g = el('g', {}, svg);
	const out = readout(fig.controls);

	function draw(): void {
		g.replaceChildren();
		const c = big[which], k = which === 'e8' ? 4 : 12;
		const f = (t: number): number => Math.log10(thetaAt(c, t));
		const ymax = f(T0) * 1.05, ymin = 0;
		const X = (t: number): number => X0 + ((t - T0) / (T1 - T0)) * PW;
		const Y = (v: number): number => Y0 + ((ymax - v) / (ymax - ymin)) * PH;
		for (const t of [0.5, 1, 1.5, 2, 2.5]) text(g, X(t), Y0 + PH + 18, String(t), { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
		text(g, X0 + PW / 2, Y0 + PH + 38, 't', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
		const yt = Math.ceil(ymax / 4);
		for (let v = 0; v <= ymax; v += yt) {
			el('line', { x1: X0, x2: X0 + PW, y1: Y(v), y2: Y(v), stroke: ink.line }, g);
			text(g, X0 - 8, Y(v) + 4, `10${String(v).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`, { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
		}
		el('line', { x1: X(1), x2: X(1), y1: Y0, y2: Y0 + PH, stroke: ink.line, 'stroke-dasharray': '3 3' }, g);
		let a = '', b = '';
		for (let t = T0; t <= T1 + 1e-9; t += 0.01) {
			a += `${a ? 'L' : 'M'}${X(t).toFixed(1)},${Y(Math.log10(thetaAt(c, 1 / t))).toFixed(1)}`;
			b += `${b ? 'L' : 'M'}${X(t).toFixed(1)},${Y(Math.log10(t ** k * thetaAt(c, t))).toFixed(1)}`;
		}
		el('path', { d: a, fill: 'none', stroke: ink.gold, 'stroke-width': 5, 'stroke-opacity': 0.5 }, g);
		el('path', { d: b, fill: 'none', stroke: ink.green, 'stroke-width': 1.6 }, g);
		el('line', { x1: X(tCur), x2: X(tCur), y1: Y0, y2: Y0 + PH, stroke: ink.text, 'stroke-opacity': 0.4 }, g);
		text(g, X0 + PW - 4, Y0 + 16, 'θ(i/t)', { 'font-size': 12, 'text-anchor': 'end', fill: ink.gold });
		text(g, X0 + PW - 4, Y0 + 34, `t${k === 4 ? '⁴' : '¹²'} θ(it)`, { 'font-size': 12, 'text-anchor': 'end', fill: ink.green });
		const lhs = thetaAt(c, 1 / tCur), rhs = tCur ** k * thetaAt(c, tCur);
		out.textContent = `t = ${tCur.toFixed(2)}:  θ(i/t) = ${lhs.toPrecision(14)}   tᵏ θ(it) = ${rhs.toPrecision(14)}   relative difference ${Math.abs(lhs / rhs - 1).toExponential(1)} (40 coefficients)`;
	}
	select(fig.controls, 'Lattice', ['E₈ (weight 4)', 'Leech (weight 12)'], (i) => {
		which = i ? 'leech' : 'e8';
		draw();
	});
	slider(fig.controls, 't', { min: T0, max: T1, step: 0.01, value: tCur, format: (v) => v.toFixed(2) }, (v) => {
		tCur = v;
		draw();
	});
	draw();
}
