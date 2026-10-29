import { el, pathD } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { chart, ink, label, select, studyFigure } from '../../study';
import { transferRatio } from '../transfers';

export function transfersFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab B', 'A reduction spends the speedup before the solver starts',
		'The vertical quantity is b(n(s))/s for b(n) = n(log log n)^r/√log n. A subexponential guarantee in source size s requires this ratio to tend to zero. Green: n = 3s. Blue: n = s log s. Red: n = s². Unit constants are chosen only to compare asymptotic shapes; the theorem has unknown constants and polynomial input-size overhead. Curves above the chart are clipped and labeled. These values are not predicted runtimes.');
	const svg = chart(fig.body, 'Normalized exponent after linear, logarithmic and quadratic variable growth', 330);
	const out = readout(fig.controls);
	let scale = 2, r = 1;
	const reductions = [{ a: 3, power: 1, logs: 0, color: ink.green, name: 'n = 3s' }, { a: 1, power: 1, logs: 1, color: ink.blue, name: 'n = s log s' }, { a: 1, power: 2, logs: 0, color: ink.red, name: 'n = s²' }];
	const X = (v: number): number => 60 + (v - 1) / 6 * 420;
	const Y = (logRatio: number): number => 262 - (Math.max(-3, Math.min(8, logRatio)) + 3) / 11 * 215;
	function draw(): void {
		svg.replaceChildren();
		for (const logRatio of [-3, 0, 4, 8]) {
			el('line', { x1: 60, x2: 480, y1: Y(logRatio), y2: Y(logRatio), stroke: ink.line }, svg);
			label(svg, 8, Y(logRatio) + 4, `10^${logRatio}`, ink.muted, 11);
		}
		for (const v of [1, 3, 5, 7]) label(svg, X(v) - 14, 284, `10^${v}`, ink.muted, 11);
		for (const reduction of reductions) {
			const xy: number[] = [];
			for (let j = 0; j <= 180; j++) { const v = 1 + j / 30; xy.push(X(v), Y(transferRatio(10 ** v, reduction.a, reduction.power, reduction.logs, r) / Math.LN10)); }
			el('path', { d: pathD(xy), fill: 'none', stroke: reduction.color, 'stroke-width': 2 }, svg);
		}
		el('line', { x1: X(scale), x2: X(scale), y1: 47, y2: 262, stroke: ink.gold, 'stroke-dasharray': '4 4' }, svg);
		label(svg, 60, 22, 'b(n(s)) / s · log scale; red exceeds plot', ink.text, 12);
		label(svg, 60, 310, 'ln s →  (already enormous source sizes)', ink.muted, 11);
		const format = (ln: number): string => ln < 20 ? Math.exp(ln).toPrecision(4) : `exp(${ln.toExponential(2)})`;
		out.textContent = `r = ${r} · ln s = ${(10 ** scale).toPrecision(3)} · ` + reductions.map((d) => `${d.name}: ${format(transferRatio(10 ** scale, d.a, d.power, d.logs, r))}`).join(' · ');
		svg.setAttribute('aria-label', out.textContent);
	}
	select(fig.controls, 'Exponent model', ['Paper: r = 1', 'Lean: r = 2'], (i) => { r = i + 1; draw(); });
	slider(fig.controls, 'log₁₀(ln source size)', { min: 1, max: 7, step: 0.05, value: scale }, (v) => { scale = v; draw(); });
	fig.controls.appendChild(out); draw();
}
