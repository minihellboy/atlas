import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { C_MT, kernelCos, windowCos, windowR } from '../pair';
import { axes, curve, dot, hline, legend, svgIn, vline, whenNear, work } from '../plot';

// Figure 9: Montgomery's count. The window ψ_a(s) = cos(as) on [−1/2, 1/2], its
// kernel K(x)², the window constant R(ψ) (Alpöge–Furman Lemma 5.6) and the
// certificate 2 − R(ψ); then the energy per zero of actual zeros in [T, 2T].
export function windowFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 9',
		'Montgomery’s certificate: 2 − R(ψ)',
		`Choose a window ${tex`\psi_a(s) = \cos(as)`} on ${tex`[-\tfrac12, \tfrac12]`} (left, gold). Its normalised Fourier transform ${tex`K(x) = \int\psi(u)e^{-2\pi i x u}du / \int\psi`} weights pairs of zeros at distance ${tex`x`} mean spacings; ${tex`K^2`} is drawn in blue. Montgomery's theorem, now unconditional in the form of Baluyot, Goldston, Suriajaya and Turnage-Butterbaugh, gives the energy ${tex`\sum_{\gamma,\gamma'}K\big((\gamma-\gamma')\tfrac{L}{2\pi}\big)^2 \sim R(\psi)\,N`} with ${tex`R(\psi) = \big(\int\psi^2 + \iint|u-v|\psi(u)\psi(v)\big)/(\int\psi)^2`}. Middle: the certificate ${tex`2 - R(\psi_a)`} against ${tex`a`}: ${tex`\tfrac23`} for the indicator (${tex`a = 0`}), the maximum ${tex`0.67250\ldots`} at ${tex`a = \sqrt2`}, the Montgomery–Taylor window. Right: the energy per zero measured on the zeros in ${tex`[T, 2T]`} (computed in a worker, unfolded to mean spacing 1), against ${tex`R(\psi)`}. The measured values sit a few per cent below the limit at these heights; the term ${tex`T^{-2|\alpha|}\log T`} in Montgomery's formula is only approaching a delta function.`,
	);
	const grid = document.createElement('div');
	grid.className = 'cl-grid3';
	fig.body.appendChild(grid);
	const p1 = panel(grid, 'window and kernel');
	const p2 = panel(grid, '2 − R(ψₐ)');
	const p3 = panel(grid, 'energy on real zeros');
	const s1 = svgIn(p1, 320, 260, 'Window and squared kernel');
	const s2 = svgIn(p2, 320, 260, 'Certificate against window parameter');
	const table = document.createElement('div');
	table.className = 'cl-kappa-info';
	p3.appendChild(table);
	const out = readout(fig.controls);
	let a = Math.SQRT2, T = 1000;
	const Rcurve: [number, number][] = [];
	for (let i = 0; i <= 120; i++) {
		const x = (3 * i) / 120;
		Rcurve.push([x, 2 - windowR(windowCos(x))]);
	}
	let measured: { T: number; count: number; expected: number; energies: number[] } | null = null;

	const draw = (): void => {
		s1.replaceChildren();
		const A = axes(s1, { l: 34, t: 12, w: 270, h: 210 }, [-3, 3], [-0.1, 1.1], { xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: [0, 0.5, 1], xlabel: 'u or x' });
		const psi = windowCos(a);
		curve(A, (u) => psi(u), -0.5, 0.5, { stroke: ink.gold, 'stroke-width': 2 });
		const K = kernelCos(a);
		curve(A, (x) => K({ re: x, im: 0 }).re ** 2, -3, 3, { stroke: ink.blue, 'stroke-width': 1.6 }, false, 300);
		legend(s1, 210, 30, [['ψₐ(u)', ink.gold], ['K(x)²', ink.blue]], 11);

		s2.replaceChildren();
		const B = axes(s2, { l: 44, t: 12, w: 260, h: 210 }, [0, 3], [0.5, 0.7], { xticks: [0, 1, Math.SQRT2, 2, 3], yticks: [0.5, 0.55, 0.6, 2 / 3, 0.7], xfmt: (v) => (Math.abs(v - Math.SQRT2) < 1e-9 ? '√2' : String(v)), yfmt: (v) => (Math.abs(v - 2 / 3) < 1e-9 ? '⅔' : v.toFixed(2)), xlabel: 'a' });
		let d = '';
		Rcurve.forEach(([x, y], i) => (d += `${i ? 'L' : 'M'}${B.X(x).toFixed(1)},${B.Y(y).toFixed(1)}`));
		el('path', { d, fill: 'none', stroke: ink.gold, 'stroke-width': 2 }, B.g);
		hline(B, C_MT, { stroke: ink.green, 'stroke-dasharray': '3 3' });
		vline(B, a, { stroke: ink.text, 'stroke-opacity': 0.4 });
		const Ra = windowR(psi);
		dot(B, a, 2 - Ra, 4.5, '#fff');
		text(B.g, B.X(0.05), B.Y(C_MT) - 5, `0.67250 (Montgomery–Taylor)`, { 'font-size': 10.5, fill: ink.green });

		const fmt = (v: number) => v.toFixed(4);
		table.innerHTML = measured
			? `<table class="cl-table"><tr><th>zeros in (T, 2T]</th><td>${measured.count} (ϑ/π predicts ${measured.expected.toFixed(1)})</td></tr><tr><th>window</th><th>E/N measured · R(ψ)</th></tr><tr><td>indicator</td><td>${fmt(measured.energies[0])} · ${fmt(4 / 3)}</td></tr><tr><td>Montgomery–Taylor</td><td>${fmt(measured.energies[1])} · ${fmt(2 - C_MT)}</td></tr><tr><td>a = ${a.toFixed(3)}</td><td>${fmt(measured.energies[2])} · ${fmt(Ra)}</td></tr></table><p class="study-note">The certificate on these zeros: 2 − E/N = ${fmt(2 - measured.energies[2])} for the current window. The true proportion here is 1: every zero up to these heights is on the line and simple.</p>`
			: '<p class="study-note">computing zeros in a worker…</p>';
		out.innerHTML = `a = ${a.toFixed(3)}: R(ψₐ) = ${Ra.toFixed(6)}, certificate 2 − R = <b>${(2 - Ra).toFixed(6)}</b> for simple zeros on the line, (3 − R)/2 = ${((3 - Ra) / 2).toFixed(6)} for distinct zeros.`;
	};
	let job = 0;
	const measure = async (): Promise<void> => {
		const my = ++job;
		measured = null;
		draw();
		const r = await work<{ count: number; expected: number; energies: number[] }>({ type: 'energy', T, as: [0, Math.SQRT2, a] });
		if (my !== job) return;
		measured = { T, ...r };
		draw();
	};
	slider(fig.controls, 'window a', { min: 0, max: 3, step: 0.001, value: a, format: (v) => v.toFixed(3) }, (v) => {
		a = v;
		if (measured) measured = null;
		draw();
	});
	const sel = select(fig.controls, 'zeros in (T, 2T], T =', ['500', '1000', '2000', '4000'], (i) => {
		T = [500, 1000, 2000, 4000][i];
		void measure();
	});
	sel.selectedIndex = 1;
	const btn = document.createElement('button');
	btn.textContent = 'Measure this window';
	btn.addEventListener('click', () => void measure());
	fig.controls.appendChild(btn);
	fig.controls.appendChild(out);
	draw();
	whenNear(host, () => void measure());
}
