import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { S, smoothN } from '../math';
import { axes, curve, dot, hline, legend, svgIn, vline, whenNear, work } from '../plot';

// Figure 4: N(T) three ways. The staircase of sign changes of Z found on the line,
// the smooth Riemann–von Mangoldt term ϑ(T)/π + 1, and S(T) = (1/π) arg ζ(1/2 + iT)
// computed independently from ζ. When staircase − smooth equals S at every
// checked height, every zero up to that height has been found on the line.
const TMAX = 1000;

export function countFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Sign changes against the total count',
		`Top: the number of sign changes of ${tex`Z`} in ${tex`(0, t]`} (gold staircase) and the smooth part ${tex`\vartheta(t)/\pi + 1`} of the Riemann–von Mangoldt formula (blue), near the chosen height. Bottom: their difference over ${tex`0 < t \le ${TMAX}`} (gold), and, as dots, ${tex`S(t) = \frac1\pi \arg\zeta(\tfrac12 + it)`} computed directly from ${tex`\zeta`} by following its phase from ${tex`2 + it`}. The formula ${tex`N(t) = \vartheta(t)/\pi + 1 + S(t)`} counts every zero in the strip, with multiplicity. Where the dots sit on the gold curve, the zeros found on the line account for all of them. Any zero off the line, or any pair of zeros the sign changes missed, would open a gap of at least one between the two. The zeros are found in a worker, by Euler–Maclaurin below ${tex`t = 250`} and by Riemann–Siegel above.`,
	);
	const top = panel(fig.body, 'N(t) near the chosen height');
	const bottom = panel(fig.body, 'staircase − smooth part, and S(t) from arg ζ');
	const narrow = host.clientWidth < 640;
	const W = narrow ? 420 : 920;
	const svgTop = svgIn(top, W, 250, 'Zero counting staircase against the smooth Riemann-von Mangoldt term');
	const svgBot = svgIn(bottom, W, 210, 'S(t) computed two ways');
	const out = readout(fig.controls);
	let zeros: number[] = [];
	let T = 282;
	const sCache = new Map<number, number>();
	const sAt = (t: number): number => {
		let v = sCache.get(t);
		if (v === undefined) {
			v = S(t);
			sCache.set(t, v);
		}
		return v;
	};
	const countTo = (t: number): number => {
		let lo = 0, hi = zeros.length;
		while (lo < hi) {
			const m = (lo + hi) >> 1;
			if (zeros[m] <= t) lo = m + 1;
			else hi = m;
		}
		return lo;
	};

	const draw = (): void => {
		svgTop.replaceChildren();
		svgBot.replaceChildren();
		const span = 40;
		const a0 = Math.max(0, T - span), a1 = Math.max(T, span);
		const n0 = smoothN(Math.max(a0, 1)), n1 = smoothN(a1) + 1;
		const a = axes(svgTop, { l: 46, t: 14, w: W - 64, h: 200 }, [a0, a1], [Math.floor(Math.max(0, n0 - 1)), Math.ceil(n1)], {
			xticks: ticks(a0, a1, narrow ? 4 : 8),
			yticks: ticks(Math.max(0, n0 - 1), n1, 5),
			xlabel: 't',
		});
		curve(a, (t) => smoothN(Math.max(t, 1)), Math.max(a0, 1), a1, { stroke: ink.blue, 'stroke-width': 1.6 });
		let d = '', prev = countTo(a0);
		d = `M${a.X(a0)},${a.Y(prev)}`;
		for (const z of zeros) if (z > a0 && z <= a1) {
			d += `H${a.X(z).toFixed(1)}V${a.Y(prev + 1).toFixed(1)}`;
			prev++;
		}
		d += `H${a.X(a1)}`;
		el('path', { d, fill: 'none', stroke: ink.gold, 'stroke-width': 1.8 }, a.g);
		vline(a, T, { stroke: ink.text, 'stroke-opacity': 0.35 });
		legend(svgTop, 70, 34, [['sign changes of Z', ink.gold], ['ϑ(t)/π + 1', ink.blue]]);

		const b = axes(svgBot, { l: 46, t: 12, w: W - 64, h: 160 }, [0, TMAX], [-1.5, 1.5], { xticks: [0, 200, 400, 600, 800, 1000], yticks: [-1, 0, 1], xlabel: 't' });
		hline(b, 0, { stroke: ink.muted, 'stroke-opacity': 0.5 });
		const pts: string[] = [];
		const step = 0.5;
		for (let t = 1; t <= TMAX; t += step) pts.push(`${pts.length ? 'L' : 'M'}${b.X(t).toFixed(1)},${b.Y(countTo(t) - smoothN(t)).toFixed(1)}`);
		el('path', { d: pts.join(''), fill: 'none', stroke: ink.gold, 'stroke-width': 0.9 }, b.g);
		for (let t = 20; t <= TMAX; t += narrow ? 20 : 10) {
			const tt = t + 0.37; // avoid landing on a zero
			dot(b, tt, sAt(tt), 2.4, ink.blue);
		}
		vline(b, T, { stroke: ink.text, 'stroke-opacity': 0.35 });
		const n = countTo(T), s = sAt(T), sm = smoothN(T);
		const N = Math.round(sm + s);
		out.innerHTML = `At t = ${T.toFixed(2)}: ${n} sign changes; ϑ/π + 1 = ${sm.toFixed(4)}, S = ${s.toFixed(4)}, so N(t) = ${(sm + s).toFixed(4)} = ${N}. ${n === N ? '<span class="ok">All zeros up to this height are on the line.</span>' : '<span class="bad">Mismatch.</span>'} Largest |S| sampled: ${Math.max(...[...sCache.values()].map(Math.abs)).toFixed(3)}.`;
	};

	slider(fig.controls, 'height t', { min: 20, max: TMAX, step: 0.01, value: T, format: (v) => v.toFixed(1) }, (v) => {
		T = v;
		if (zeros.length) draw();
	});
	fig.controls.appendChild(out);
	out.textContent = 'Computing zeros up to 1000…';
	whenNear(host, async () => {
		const r = await work<{ zeros: number[]; ms: number }>({ type: 'zeros', t0: 1, t1: TMAX + 1 });
		zeros = r.zeros;
		draw();
	});
}

function ticks(a: number, b: number, n: number): number[] {
	const raw = (b - a) / n;
	const p = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
	const out: number[] = [];
	for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(8));
	return out;
}
