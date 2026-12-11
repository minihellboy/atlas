import { el, pathD } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { chart, ink, label, select, studyFigure } from '../../study';
import { frontierRatios, segmentationBudget } from '../research';

export function frontierFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Research lab A', 'Subexponential still leaves room for Weak ETH',
		'Compare exponent shapes g(n)/n, with unit constants and polynomial factors suppressed. L = ln n; the horizontal axis is log₁₀ L. Gold is the displayed exponent, blue is n^(1−ε)/n. Both vanish, but the blue curve eventually vanishes much faster. Values below 10⁻⁶ are clipped. These are bounds to compare, not measured runtimes or lower bounds.');
	const svg = chart(fig.body, 'Normalized displayed exponent versus a fixed power saving in the exponent', 330);
	const out = readout(fig.controls); out.setAttribute('aria-live', 'polite');
	let epsilon = 0.1, r = 1, cursor = 3;
	const X = (x: number): number => 58 + (x - 1) / 5 * 410, Y = (y: number): number => 257 - (Math.max(-6, Math.min(1, y)) + 6) / 7 * 205;
	function draw(): void {
		svg.replaceChildren();
		for (const y of [0, -2, -4, -6]) { el('line', { x1: 58, x2: 468, y1: Y(y), y2: Y(y), stroke: ink.line }, svg); label(svg, 4, Y(y) + 4, `10^${y}`, ink.muted, 11); }
		for (const x of [1, 2, 3, 4, 5, 6]) label(svg, X(x) - 10, 281, `10^${x}`, ink.muted, 11);
		for (const [key, color] of [['claimed', ink.gold], ['weak', ink.blue]] as const) {
			const pts = Array.from({ length: 181 }, (_, j) => { const x = 1 + 5 * j / 180; return [X(x), Y(frontierRatios(10 ** x, epsilon, r)[key] / Math.LN10)]; }).flat();
			el('path', { d: pathD(pts), fill: 'none', stroke: color, 'stroke-width': 2.4 }, svg);
		}
		el('line', { x1: X(cursor), x2: X(cursor), y1: 48, y2: 257, stroke: ink.muted, 'stroke-dasharray': '3 4' }, svg);
		label(svg, 58, 22, 'gold: (ln L)^r / √L', ink.gold, 12); label(svg, 285, 22, 'blue: exp(−εL)', ink.blue, 12);
		label(svg, 58, 310, 'L = ln n →  (n = exp(L))', ink.muted, 12);
		const f = frontierRatios(10 ** cursor, epsilon, r);
		out.textContent = `At ln n = ${(10 ** cursor).toPrecision(3)}, log₁₀(g(n) / n^(1−ε)) = ${(f.gap / Math.LN10).toFixed(2)}. ${f.gap > 0 ? 'The displayed exponent is larger at this scale.' : 'Finite-scale ordering; the displayed exponent is eventually larger.'}`;
	}
	select(fig.controls, 'Exponent model', ['Paper · r = 1', 'OpenAI Lean · r = 2'], (i) => { r = i + 1; draw(); });
	slider(fig.controls, 'Fixed ε', { min: 0.01, max: 0.5, step: 0.01, value: epsilon }, (v) => { epsilon = v; draw(); });
	slider(fig.controls, 'log₁₀(ln n)', { min: 1, max: 6, step: 0.05, value: cursor }, (v) => { cursor = v; draw(); }); fig.controls.append(out); draw();
}

export function segmentationFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Research lab B', 'Pay for branching; save on the encoding',
		'A parameter model for the generalized Cook–Levin reduction (Strassle–Subercaseaux, November 2026). Set b = (ln t)^β. Enumerating 2^{O(t/b)} subinstances adds t/b to the exponent. The normalized solver term is 1/√ln t for circuit-CSP, or ln b/√ln(t ln b) for the 3-CNF route. Constants and polynomial work are suppressed. Arity, density and circuit-size conditions still need the paper’s theorem.');
	const svg = chart(fig.body, 'Branching and solving contributions to the exponent divided by t', 300);
	const out = readout(fig.controls); out.setAttribute('aria-live', 'polite');
	let L = 1e4, beta = 0.5, csp = true;
	function draw(): void {
		svg.replaceChildren(); const b = segmentationBudget(L, beta, csp);
		const x = (v: number): number => 100 + Math.min(1, v) * 355;
		for (const [i, name, value, color] of [[0, 'Branch', b.branch, ink.blue], [1, 'Solve', b.solve, ink.green], [2, 'Total', b.total, ink.gold]] as const) {
			const y = 58 + i * 66; label(svg, 10, y + 18, name, ink.text, 12);
			el('rect', { x: 100, y, width: 355, height: 25, rx: 3, fill: '#1c1c28' }, svg);
			el('rect', { x: 100, y, width: x(value) - 100, height: 25, rx: 3, fill: color }, svg);
			label(svg, 100, y + 43, value.toPrecision(4) + (value > 1 ? ' · clipped at 1' : ''), color, 11);
		}
		label(svg, 100, 24, 'Exponent / t · linear scale', ink.muted, 12);
		label(svg, 100, 282, '1 = the reference exponential 2^t', ink.muted, 12);
		out.textContent = `ln t = ${L.toPrecision(3)} · ln b = ${b.logB.toFixed(3)} · modeled normalized exponent = ${b.total.toPrecision(4)}. ${csp ? 'The CSP route keeps O(t) variables.' : 'The 3-CNF route uses O(t ln b) variables.'}`;
	}
	select(fig.controls, 'Reduction target', ['Circuit-CSP', '3-CNF'], (i) => { csp = i === 0; draw(); });
	slider(fig.controls, 'log₁₀(ln t)', { min: 1, max: 6, step: 0.1, value: 4 }, (v) => { L = 10 ** v; draw(); });
	slider(fig.controls, 'Block exponent β', { min: 0.1, max: 2, step: 0.05, value: beta }, (v) => { beta = v; draw(); }); fig.controls.append(out); draw();
}
