import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { emZ, gramIndexBelow, gramPoint, meanSpacing, rsZ, signChangeZeros, smoothN } from '../math';
import { axes, hline, svgIn, whenNear } from '../plot';

// Figure 2: Hardy's Z(t) by the Riemann–Siegel formula over a window of about
// thirty mean spacings at any height up to 10⁶, its sign changes (zeros on the
// line), and the Gram points g_n coloured by whether Gram's law (−1)^n Z(g_n) > 0
// holds there.
export function hardyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Hardy’s Z(t): zeros on the line are sign changes',
		`${tex`Z(t) = e^{i\vartheta(t)}\zeta(\tfrac12 + it)`} is real, so every zero of odd multiplicity on the critical line is a place where the curve crosses the axis (white dots). The curve is computed live by the Riemann–Siegel formula: the main sum of ${tex`\lfloor\sqrt{t/2\pi}\rfloor`} cosines plus the correction terms ${tex`C_0, \dots, C_4`}; the selector drops corrections to show how much each contributes, and the readout compares with a direct Euler–Maclaurin evaluation where that is affordable. Ticks below the axis are the Gram points ${tex`g_n`}, where ${tex`\vartheta(g_n) = n\pi`}: green where Gram's law ${tex`(-1)^n Z(g_n) > 0`} holds, red where it fails. The first failure is at ${tex`g_{126} \approx 282.455`}; set the height there. The last line of the readout compares the sign changes in the window with the Riemann–von Mangoldt count ${tex`\vartheta(t)/\pi + 1`} across it.`,
	);
	const narrow = host.clientWidth < 640;
	const W = narrow ? 420 : 920, H = narrow ? 330 : 300;
	const svg = svgIn(fig.body, W, H, 'Hardy Z function with zeros and Gram points');
	const out = readout(fig.controls);
	let logT = Math.log10(270);
	let terms = 5;

	const draw = (): void => {
		const T0 = 10 ** logT;
		const span = 30 * meanSpacing(T0);
		const T1 = T0 + span;
		const n = narrow ? 700 : 1100;
		const ts: number[] = [], zs: number[] = [];
		let zmax = 0;
		for (let i = 0; i <= n; i++) {
			const t = T0 + (span * i) / n;
			const z = rsZ(t, terms);
			ts.push(t);
			zs.push(z);
			zmax = Math.max(zmax, Math.abs(z));
		}
		const ylim = Math.max(1, Math.ceil(zmax));
		svg.replaceChildren();
		const a = axes(svg, { l: 44, t: 16, w: W - 60, h: H - 56 }, [T0, T1], [-ylim, ylim], {
			xticks: niceTicks(T0, T1, narrow ? 4 : 7),
			yticks: [-ylim, 0, ylim],
			xfmt: (v) => fmtT(v),
			xlabel: 't',
		});
		hline(a, 0, { stroke: ink.muted, 'stroke-opacity': 0.6 });
		let d = '';
		ts.forEach((t, i) => (d += `${i ? 'L' : 'M'}${a.X(t).toFixed(1)},${a.Y(zs[i]).toFixed(1)}`));
		el('path', { d, fill: 'none', stroke: ink.gold, 'stroke-width': 1.6 }, a.g);
		const zeros = signChangeZeros(T0, T1, (t) => rsZ(t, terms), 16);
		for (const z of zeros) el('circle', { cx: a.X(z), cy: a.Y(0), r: 3.2, fill: '#fff' }, a.g);
		// Gram points in the window
		const n0 = gramIndexBelow(T0) + 1, n1 = gramIndexBelow(T1);
		const bad: number[] = [];
		for (let k = n0; k <= n1; k++) {
			const g = gramPoint(k);
			const ok = (k % 2 === 0 ? 1 : -1) * rsZ(g, terms) > 0;
			if (!ok) bad.push(k);
			el('line', { x1: a.X(g), x2: a.X(g), y1: a.Y(0) + 4, y2: a.Y(0) + 12, stroke: ok ? ink.green : ink.red, 'stroke-width': ok ? 1.2 : 2.4 }, a.g);
			if (!ok) text(a.g, a.X(g), a.Y(0) + 24, `g${k}`, { 'font-size': 10, fill: ink.red, 'text-anchor': 'middle' });
		}
		const expected = smoothN(T1) - smoothN(T0);
		let check = '';
		if (T0 < 3e4) {
			const tm = T0 + span / 3;
			check = ` |Z_RS − Z_EM| at t = ${tm.toFixed(2)}: ${Math.abs(rsZ(tm, terms) - emZ(tm)).toExponential(1)}.`;
		}
		out.innerHTML = `t ∈ [${fmtT(T0)}, ${fmtT(T1)}]: ${zeros.length} sign changes; ${n1 - n0 + 1} Gram points, ${bad.length ? `<span class="bad">Gram’s law fails at ${bad.map((k) => 'g' + k).join(', ')}</span>` : 'Gram’s law holds at all of them'}. Main sum has ${Math.floor(Math.sqrt(T0 / (2 * Math.PI)))} terms.${check}<br>ϑ/π + 1 increases by ${expected.toFixed(2)} across the window; the difference from the number of sign changes is S(T₁) − S(T₀), always small.`;
	};
	slider(fig.controls, 'height t', { min: 1, max: 6, step: 0.001, value: logT, format: (v) => fmtT(10 ** v) }, (v) => {
		logT = v;
		draw();
	});
	const sel = select(fig.controls, 'Riemann–Siegel terms', ['main sum only', '+ C₀', '+ C₀, C₁', '+ C₀ … C₂', '+ C₀ … C₃', '+ C₀ … C₄'], (i) => {
		terms = i;
		draw();
	});
	sel.selectedIndex = 5;
	fig.controls.appendChild(out);
	whenNear(host, draw);
}

export const fmtT = (v: number): string => (v >= 1e4 ? Math.round(v).toLocaleString('en') : v >= 100 ? v.toFixed(1) : v.toFixed(2));

export function niceTicks(a: number, b: number, n: number): number[] {
	const raw = (b - a) / n;
	const p = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
	const out: number[] = [];
	for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
	return out;
}
