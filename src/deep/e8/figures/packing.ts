import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { ballVolume, density, PACKINGS } from '../math';

const W = 1100, H = 430;
const X0 = 80, Y0 = 30, PW = 680, PH = 330;
const NMAX = 25, YMIN = -3.2, YMAX = 0.2;

// ζ(n) for the Minkowski–Hlawka bound
const zeta = (n: number): number => {
	let s = 0;
	for (let k = 1; k < 2000; k++) s += k ** -n;
	return s;
};

const STATUS_COLOR = { proved: ink.gold, lattice: ink.blue, record: ink.muted };

// Figure 1: the density of the best known packings, dimension by dimension,
// computed from the centre densities and the volume of the unit ball
export function packingFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'How much of space the best packings fill',
		`Density ${tex`\Delta_n = \delta_n V_n`}: the centre density ${tex`\delta_n`} (one ball of radius 1 per ${tex`1/\delta_n`} units of volume) times the volume ${tex`V_n = \pi^{n/2}/\Gamma(n/2+1)`} of the unit ball, on a log scale. Gold: proved optimal among all packings. Blue: proved optimal among lattice packings only. Grey: the best known. The dashed curve is the Minkowski–Hlawka bound ${tex`\zeta(n)/2^{n-1}`}: some lattice always does at least this well. Dimensions 8 and 24 stand far above it. Hover a point.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Packing density by dimension' }, wideHost(fig.body, 640));
	const X = (n: number): number => X0 + (n / NMAX) * PW;
	const Y = (v: number): number => Y0 + ((YMAX - v) / (YMAX - YMIN)) * PH;

	for (let k = -3; k <= 0; k++) {
		el('line', { x1: X0, x2: X0 + PW, y1: Y(k), y2: Y(k), stroke: ink.line }, svg);
		text(svg, X0 - 10, Y(k) + 4, k === 0 ? '1' : `10${'⁻'}${'⁰¹²³'[-k]}`, { 'font-size': 12, 'text-anchor': 'end', fill: ink.muted });
	}
	for (const n of [1, 2, 3, 4, 8, 12, 16, 20, 24]) text(svg, X(n), Y0 + PH + 18, String(n), { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, X0 + PW / 2, Y0 + PH + 40, 'dimension n', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, X0 - 60, Y0 - 10, 'density Δₙ', { 'font-size': 12, fill: ink.muted });

	let d = '';
	for (let n = 2; n <= 24; n += 0.25) {
		const v = Math.log10(zeta(Math.max(1.0001, n)) / 2 ** (n - 1));
		if (v >= YMIN) d += `${d ? 'L' : 'M'}${X(n).toFixed(1)},${Y(v).toFixed(1)}`;
	}
	el('path', { d, fill: 'none', stroke: ink.muted, 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }, svg);
	text(svg, X(7.6), Y(Math.log10(zeta(7) / 2 ** 6)) + 4, 'Minkowski–Hlawka', { 'font-size': 11, fill: ink.muted });

	const info = el('g', {}, svg);
	const detail = (i: number): void => {
		const p = PACKINGS[i];
		info.replaceChildren();
		const lines = [
			`n = ${p.n}: ${p.name}`,
			`centre density δ = ${p.delta.toPrecision(5)}`,
			`ball volume Vₙ = ${ballVolume(p.n).toPrecision(5)}`,
			`density Δ = ${density(p.n, p.delta).toPrecision(5)}`,
			p.status === 'proved' ? 'optimal among all packings' : p.status === 'lattice' ? 'optimal among lattices' : 'best known',
			p.who ?? '',
		];
		lines.forEach((s, k) => text(info, X0 + PW + 40, Y0 + 40 + k * 24, s, { 'font-size': k === 0 ? 15 : 13, fill: k === 0 ? STATUS_COLOR[p.status] : ink.text }));
	};

	PACKINGS.forEach((p, i) => {
		const cx = X(p.n), cy = Y(Math.log10(density(p.n, p.delta)));
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `${p.name}` }, svg);
		el('circle', { cx, cy, r: 14, fill: 'transparent' }, g);
		el('circle', { cx, cy, r: p.status === 'proved' ? 7 : 5, fill: STATUS_COLOR[p.status], stroke: '#111117', 'stroke-width': 1.5 }, g);
		if ([1, 2, 3, 8, 24].includes(p.n)) text(svg, cx + 10, cy - 10, p.name.split(' ')[0], { 'font-size': 12, fill: STATUS_COLOR[p.status] });
		g.addEventListener('mouseenter', () => detail(i));
		g.addEventListener('focus', () => detail(i));
	});
	detail(7);
	const r = readout(fig.controls);
	r.textContent = `E₈: Δ = π⁴/384 = ${(Math.PI ** 4 / 384).toFixed(5)}  ·  Leech: Δ = π¹²/12! = ${(Math.PI ** 12 / 479001600).toFixed(6)}  ·  Kepler (n = 3): π/√18 = ${(Math.PI / Math.sqrt(18)).toFixed(5)}`;
}
