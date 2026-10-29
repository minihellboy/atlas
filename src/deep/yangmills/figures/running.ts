import { el, text } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { alphaOneLoop, b0, b1, latticeSpacing } from '../math';
import { curvePath, legend, plotFrame } from './draw';

const W = 1100, H = 420;
const MZ = 91.19, ALPHA_MZ = 0.118;

const sup = (n: number): string => String(n).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
const pow10 = (v: number): string => {
	const e = Math.round(Math.log10(v));
	return e === 0 ? '1' : e === 1 ? '10' : `10${sup(e)}`;
};

// Figure 5: asymptotic freedom. Left, one-loop running of α = g²/4π for SU(N)
// with n_f quark flavours; right, what it means for the lattice: the bare
// coupling that keeps physics fixed goes to zero as the spacing does.
export function runningFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Asymptotic freedom, and what it does to the lattice',
		`Left: one-loop running, ${tex`\mu\, d\alpha/d\mu = -(\beta_0/2\pi)\, \alpha^2`} with ${tex`\beta_0 = (11N - 2n_f)/3`}, for ${tex`\mathrm{SU}(N)`} with ${tex`n_f`} quark flavours. Every curve is pinned at ${tex`\alpha = 0.118`} at ${tex`\mu = 91.19`} GeV, the measured strong coupling at the Z mass, so that shapes can be compared; only ${tex`N = 3`} is the real strong force, and real quark thresholds and higher loops are ignored. Gluons (the ${tex`11N`}) screen the coupling into weakness at high energy, quarks (the ${tex`-2n_f`}) push the other way, and above ${tex`n_f = 11N/2`} freedom is lost. Right: the same mechanism on the lattice. To hold physics fixed while the spacing ${tex`a`} shrinks, the bare coupling must fall as asymptotic freedom dictates, so ${tex`\beta = 4/g^2 \to \infty`} in the continuum limit: two-loop asymptotic scaling for pure ${tex`\mathrm{SU}(2)`}, ${tex`a\Lambda = (b_0 g^2)^{-b_1/2b_0^2}\, e^{-1/(2 b_0 g^2)}`}.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);

	// --- Running coupling ---------------------------------------------------------
	const MU0 = 0.3, MU1 = 1e16;
	const A = plotFrame(svg, {
		x0: 64, y0: 54, w: 560, h: 290, xmin: MU0, xmax: MU1, ymin: 0, ymax: 0.6, logx: true,
		xticks: [1, 1e2, 1e4, 1e6, 1e8, 1e10, 1e12, 1e14, 1e16], yticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
		xlabel: 'energy scale μ (GeV)', ylabel: 'α = g²/4π', title: 'Running of the coupling, one loop', xfmt: pow10, yfmt: (v) => v.toFixed(1),
	});
	el('line', { x1: A.X(MZ), x2: A.X(MZ), y1: A.y0, y2: A.y0 + A.h, stroke: '#3a3a48', 'stroke-dasharray': '2 3' }, A.g);
	text(A.g, A.X(MZ) + 4, A.y0 + A.h - 6, 'Z mass', { 'font-size': 10, fill: '#6a6a7a' });
	const ref = el('path', { fill: 'none', stroke: '#5c5c6c', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, svg);
	const curve = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2.4 }, svg);
	const verdict = text(svg, A.x0 + A.w - 12, A.y0 + 26, '', { 'font-size': 14, 'font-family': 'Georgia, serif', 'text-anchor': 'end' });
	const coef = text(svg, A.x0 + A.w - 12, A.y0 + 46, '', { 'font-size': 11, fill: '#b8b8c6', 'text-anchor': 'end' });
	const coef2 = text(svg, A.x0 + A.w - 12, A.y0 + 62, '', { 'font-size': 11, fill: '#8a8a9a', 'text-anchor': 'end' });
	legend(svg, A.x0 + A.w - 330, A.y0 + 90, '#f2c14e', 'your choice of N and n_f');
	legend(svg, A.x0 + A.w - 140, A.y0 + 90, '#5c5c6c', 'SU(3), n_f = 5', true);

	// --- Lattice spacing ---------------------------------------------------------------
	const B0 = 1.8, B1 = 4;
	const aRef = latticeSpacing(2, 2.3);
	const Bp = plotFrame(svg, {
		x0: 720, y0: 54, w: 350, h: 290, xmin: B0, xmax: B1, ymin: 1e-3, ymax: 5, logy: true,
		xticks: [2, 2.5, 3, 3.5, 4], yticks: [1e-3, 1e-2, 1e-1, 1], xlabel: 'β = 4/g²', ylabel: 'lattice spacing a(β) / a(2.3), SU(2)', title: 'The continuum limit is β → ∞',
		yfmt: (v) => (v >= 1 ? String(v) : `10${sup(Math.round(Math.log10(v)))}`), xfmt: (v) => v.toFixed(1),
	});
	el('path', { d: curvePath(Bp, (b) => latticeSpacing(2, b) / aRef, B0, B1), fill: 'none', stroke: '#5fd3a6', 'stroke-width': 2.2 }, Bp.g);
	const dot = el('circle', { r: 5, fill: '#5fd3a6', stroke: '#0b0b0f', 'stroke-width': 1.5 }, svg);
	const lab1 = text(svg, 0, 0, '', { 'font-size': 11, fill: '#e4e4ee' });
	const lab2 = text(svg, 0, 0, '', { 'font-size': 11, fill: '#b8b8c6' });

	let N = 3, nf = 6, beta = 2.8;

	function draw(): void {
		ref.setAttribute('d', curvePath(A, (m) => alphaOneLoop(3, 5, ALPHA_MZ, MZ, m), MU0, MU1, 300, true));
		curve.setAttribute('d', curvePath(A, (m) => alphaOneLoop(N, nf, ALPHA_MZ, MZ, m), MU0, MU1, 300, true));
		const B = (11 * N - 2 * nf) / 3;
		const free = B > 0;
		verdict.textContent = free ? 'asymptotically free: α → 0 as μ → ∞' : B === 0 ? 'β₀ = 0: no running at one loop' : 'not asymptotically free: α grows with μ';
		verdict.setAttribute('fill', free ? '#5fd3a6' : '#f07a6e');
		coef.textContent = `β₀ = (11·${N} − 2·${nf})/3 = ${B.toFixed(2)},  b₀ = β₀/16π² = ${b0(N, nf).toFixed(5)}`;
		coef2.textContent = `SU(${N}) loses asymptotic freedom above n_f = ${(11 * N) / 2}`;
		const r = latticeSpacing(2, beta) / aRef;
		dot.setAttribute('cx', String(Bp.X(beta)));
		dot.setAttribute('cy', String(Bp.Y(r)));
		lab1.setAttribute('x', String(Bp.x0 + 12)), lab1.setAttribute('y', String(Bp.y0 + Bp.h - 30));
		lab2.setAttribute('x', String(Bp.x0 + 12)), lab2.setAttribute('y', String(Bp.y0 + Bp.h - 13));
		lab1.textContent = `β = ${beta.toFixed(2)}: g² = ${(4 / beta).toFixed(2)}, a = ${r < 0.01 ? r.toExponential(1) : r.toFixed(3)} × a(2.3)`;
		const sites = r ** -4;
		lab2.textContent = `a fixed physical box needs ${sites < 1e4 ? sites.toFixed(sites < 10 ? 2 : 0) : sites.toExponential(1)} × the sites of β = 2.3`;
		status.textContent = `SU(2), two loops: b₀ = ${b0(2, 0).toFixed(5)}, b₁ = ${b1(2, 0).toExponential(3)} · a halves every Δβ ≈ ${(Math.log(2) / ((1 / (2 * b0(2, 0))) / 4)).toFixed(2)} (one loop)`;
	}

	slider(fig.controls, 'N (SU(N))', { min: 2, max: 6, step: 1, value: N }, (v) => {
		N = v;
		draw();
	});
	slider(fig.controls, 'n_f quark flavours', { min: 0, max: 24, step: 1, value: nf }, (v) => {
		nf = v;
		draw();
	});
	slider(fig.controls, 'lattice β', { min: B0, max: B1, step: 0.05, value: beta, format: (v) => v.toFixed(2) }, (v) => {
		beta = v;
		draw();
	});
	spacer(fig.controls);
	const status = readout(fig.controls);
	draw();
}
