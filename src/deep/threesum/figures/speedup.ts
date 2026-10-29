import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { figure, readout, slider, spacer } from '../../figure';
import { crossover, speed } from '../math';

const W = 1100, H = 380;

// Speedup over the textbook bound, in bits (log₂ of the factor), against
// log₂ n, both on log axes. Constant factors are ignored throughout.
export function speedupFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		`How big must ${tex`n`} be before ${tex`n^{0.0008}`} beats the old log factors?`,
		`Speedup over ${tex`n^2`} (3SUM) and ${tex`n^3`} (APSP), as ${tex`\log_2`} of the factor, ignoring every constant. The polynomial savings win only once ${tex`n`} has over ten thousand digits (3SUM) or over a million (APSP), far beyond any computer, and the new algorithms hide large constants too. The point is not speed: an exponent below 2 or 3 means the hypotheses are false.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const panels = [
		{ title: '3SUM: n² vs …', poly: speed.sum3Poly, log: speed.sum3Log, polyLabel: 'n^0.0008 (2026)', logLabel: '≈ log² n (Chan 2018)', x0: 60 },
		{ title: 'APSP: n³ vs …', poly: speed.apspPoly, log: speed.apspLog, polyLabel: 'n^0.0005 (2026)', logLabel: '2^√(log n) (Williams 2014)', x0: 600 },
	];
	const PW = 460, Y0 = 56, Y1 = 300;
	const LX0 = 1, LX1 = 7.3; // log₁₀(log₂ n)
	const LY0 = -2, LY1 = 4; // log₁₀(bits)
	const px = (x0: number, lx: number): number => x0 + ((lx - LX0) / (LX1 - LX0)) * PW;
	const py = (bits: number): number => {
		const l = Math.log10(Math.max(bits, 10 ** LY0));
		return Y1 - ((l - LY0) / (LY1 - LY0)) * (Y1 - Y0);
	};

	const markers = panels.map((p) => {
		const g = el('g', {}, svg);
		text(g, p.x0, 20, p.title, { 'font-size': 14, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
		for (let e = LY0; e <= LY1; e++) {
			el('line', { x1: p.x0, x2: p.x0 + PW, y1: py(10 ** e), y2: py(10 ** e), stroke: '#1e1e28' }, g);
			text(g, p.x0 - 6, py(10 ** e) + 3, e >= 0 ? `${10 ** e}` : `${10 ** e}`, { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
		}
		for (let e = 1; e <= 7; e++) {
			el('line', { x1: px(p.x0, e), x2: px(p.x0, e), y1: Y0, y2: Y1, stroke: '#1e1e28' }, g);
			text(g, px(p.x0, e), Y1 + 14, `2^(10^${e})`, { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
		}
		text(g, p.x0 + PW, Y1 + 30, 'n →', { 'font-size': 10, 'text-anchor': 'end', fill: '#8a8a9a' });
		text(g, p.x0 - 44, Y0 - 14, 'speedup, bits', { 'font-size': 9, fill: '#8a8a9a' });
		// Reference sizes
		for (const [lx, label] of [[Math.log10(30), 'a billion'], [Math.log10(266), '10^80']] as [number, string][]) {
			el('line', { x1: px(p.x0, lx), x2: px(p.x0, lx), y1: Y0, y2: Y1, stroke: '#3a3a48', 'stroke-dasharray': '2 3' }, g);
			text(g, px(p.x0, lx) + 3, Y0 + 10, label, { 'font-size': 9, fill: '#6a6a7a' });
		}
		const curve = (f: (x: number) => number, color: string): void => {
			let d = '';
			for (let i = 0; i <= 200; i++) {
				const lx = LX0 + (i / 200) * (LX1 - LX0);
				d += `${i ? 'L' : 'M'}${px(p.x0, lx).toFixed(1)} ${py(f(10 ** lx)).toFixed(1)}`;
			}
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': 2 }, g);
		};
		curve(p.log, '#6fb3f2');
		curve(p.poly, '#f2c14e');
		const cross = crossover(p.poly, p.log);
		el('circle', { cx: px(p.x0, Math.log10(cross)), cy: py(p.poly(cross)), r: 5, fill: 'none', stroke: '#f07a6e', 'stroke-width': 2 }, g);
		text(g, px(p.x0, Math.log10(cross)) - 8, py(p.poly(cross)) - 10, `crossover n ≈ 2^${Math.round(cross).toLocaleString('en')}`, { 'font-size': 10, 'text-anchor': 'end', fill: '#f07a6e' });
		text(g, p.x0 + 6, Y1 + 46, '— ' + p.polyLabel, { 'font-size': 11, fill: '#f2c14e' });
		text(g, p.x0 + 200, Y1 + 46, '— ' + p.logLabel, { 'font-size': 11, fill: '#6fb3f2' });
		const cursor = el('line', { y1: Y0, y2: Y1, stroke: '#e4e4ee', 'stroke-opacity': 0.5 }, g);
		const dots = [el('circle', { r: 4, fill: '#f2c14e' }, g), el('circle', { r: 4, fill: '#6fb3f2' }, g)];
		return { p, cursor, dots };
	});

	const out = readout(fig.controls);
	const factor = (bits: number): string => (bits < 20 ? `×${(2 ** bits).toPrecision(3)}` : `×2^${bits.toFixed(0)}`);
	const update = (lx: number): void => {
		const x = 10 ** lx;
		for (const m of markers) {
			const X = px(m.p.x0, lx);
			m.cursor.setAttribute('x1', String(X));
			m.cursor.setAttribute('x2', String(X));
			m.dots[0].setAttribute('cx', String(X));
			m.dots[0].setAttribute('cy', String(py(m.p.poly(x))));
			m.dots[1].setAttribute('cx', String(X));
			m.dots[1].setAttribute('cy', String(py(m.p.log(x))));
		}
		out.innerHTML = `n = 2^${Math.round(x).toLocaleString('en')} · 3SUM: new ${factor(speed.sum3Poly(x))}, old ${factor(speed.sum3Log(x))} · APSP: new ${factor(speed.apspPoly(x))}, old ${factor(speed.apspLog(x))}`;
	};
	slider(fig.controls, 'log₂ n', { min: LX0, max: LX1, step: 0.01, value: Math.log10(30), format: (v) => Math.round(10 ** v).toLocaleString('en') }, update);
	spacer(fig.controls);
	fig.controls.appendChild(out);
	update(Math.log10(30));
}
