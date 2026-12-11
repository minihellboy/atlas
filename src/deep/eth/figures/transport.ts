import { el, pathD } from '../../../overview/thumbs/svg';
import { tex, texBlock } from '../../../tex';
import { readout, slider } from '../../figure';
import { chart, ink, label, select, studyFigure } from '../../study';
import { transferRatio } from '../transfers';

const CASES = [
	{ name: 'Linear · n = 3s', equation: String.raw`n(s)=3s`, a: 3, power: 1, logs: 0 },
	{ name: 'Mild growth · n = s (ln s)¼', equation: String.raw`n(s)=s(\log s)^{1/4}`, a: 1, power: 1, logs: .25 },
	{ name: 'Boundary · n = s √ln s', equation: String.raw`n(s)=s\sqrt{\log s}`, a: 1, power: 1, logs: .5 },
	{ name: 'Logarithmic growth · n = s ln s', equation: String.raw`n(s)=s\log s`, a: 1, power: 1, logs: 1 },
	{ name: 'Quadratic · n = s²', equation: String.raw`n(s)=s^2`, a: 1, power: 2, logs: 0 },
];

export function transportFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Transfer lab', 'A polynomial slowdown is not a polynomial increase in variables',
		'Compare exponent budgets, not measured runtimes. Here g(n) = n(ln ln n)^r/√ln n, with unit leading constant. The green curve is g(s)/s; gold is p·g(n(s))/s. The fixed simulation power p changes a constant, while variable growth can change the limit. Assume polynomial encoding work and polynomial encoded length in s; their log-time contributions divided by s vanish. Values outside the plotted range are clipped.');
	fig.body.before(fig.controls);
	let choice = 0, p = 2, r = 2, cursor = 3;
	const grid = document.createElement('div'); grid.className = 'eth-lab-grid'; fig.body.append(grid);
	const plot = document.createElement('div'); grid.append(plot);
	const svg = chart(plot, 'Original and transferred exponents divided by source size', 340);
	const panel = document.createElement('div'); panel.className = 'eth-inspector'; panel.setAttribute('aria-live', 'polite'); grid.append(panel);
	const out = readout(fig.controls);
	const X = (v: number): number => 62 + (v - 1) / 7 * 410;
	const Y = (v: number): number => 267 - (Math.max(-4, Math.min(6, v)) + 4) / 10 * 210;
	function draw(): void {
		const c = CASES[choice], keeps = c.power === 1 && c.logs < .5;
		const ratio = (L: number): number => Math.log(p) + transferRatio(L, c.a, c.power, c.logs, r);
		svg.replaceChildren();
		for (const y of [-4, -2, 0, 2, 4, 6]) {
			el('line', { x1: 62, x2: 472, y1: Y(y), y2: Y(y), stroke: ink.line }, svg);
			label(svg, 4, Y(y) + 4, `10^${y}`, ink.muted, 11);
		}
		for (const x of [1, 2, 4, 6, 8]) label(svg, X(x) - 12, 291, `10^${x}`, ink.muted, 11);
		for (const [color, f] of [[ink.green, (L: number) => transferRatio(L, 1, 1, 0, r)], [ink.gold, ratio]] as const) {
			const xy = Array.from({ length: 211 }, (_, i) => { const x = 1 + i / 30; return [X(x), Y(f(10 ** x) / Math.LN10)]; }).flat();
			el('path', { d: pathD(xy), stroke: color, 'stroke-width': 2.5, fill: 'none' }, svg);
		}
		el('line', { x1: X(cursor), x2: X(cursor), y1: 57, y2: 267, stroke: ink.muted, 'stroke-dasharray': '4 4' }, svg);
		label(svg, 62, 20, 'green: original exponent / s', ink.green, 12);
		label(svg, 62, 40, 'gold: after reduction + simulation', ink.gold, 12);
		label(svg, 62, 324, 'ln s →  (s = exp(ln s))', ink.muted, 11);
		const logRatio = ratio(10 ** cursor) / Math.LN10;
		panel.innerHTML = `<span class="eth-kicker">Asymptotic conclusion for this bound</span><h3>${keeps ? 'The saving survives' : 'This bound loses the saving'}</h3><div class="study-eq">${texBlock`${c.equation}`}</div><p>${keeps ? `For every fixed ${tex`p`}, the normalized exponent tends to zero. A larger simulation power delays the saving but preserves the limit.` : `The normalized upper-bound exponent does not tend to zero. This transfer no longer certifies ${tex`2^{o(s)}`} time; it does not prove that a better algorithm is impossible.`}</p><p>${choice === 2 ? `At this boundary the budget grows like ${tex`p(\log\log s)^r`}, so the surviving log-log numerator matters.` : `Changing ${tex`p`} keeps the input-size map fixed. Changing the reduction changes the argument of ${tex`g`}.`}</p><p class="eth-verdict">At the cursor: log₁₀ budget = ${logRatio.toFixed(3)}</p>`;
		out.textContent = `ln s = ${(10 ** cursor).toPrecision(3)} · p = ${p} · r = ${r} · ${logRatio > 6 || logRatio < -4 ? 'gold curve clipped here' : 'gold curve within plotted range'}`;
	}
	select(fig.controls, 'Variable growth', CASES.map(c => c.name), i => { choice = i; draw(); });
	const mode = select(fig.controls, 'Exponent', ['Paper shape · r = 1', 'OpenAI Lean shape · r = 2'], i => { r = i + 1; draw(); }); mode.value = '1';
	slider(fig.controls, 'Fixed simulation power p', { min: 1, max: 10, step: 1, value: p }, v => { p = v; draw(); });
	slider(fig.controls, 'log₁₀(ln s)', { min: 1, max: 8, step: .1, value: cursor }, v => { cursor = v; draw(); });
	fig.controls.append(out); draw();
}
