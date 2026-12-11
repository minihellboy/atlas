import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { axes, hline, svgIn } from '../plot';

// Figure 1: the proven proportion of zeros on the critical line, 1942–2026, each
// point linked to its paper; RH-conditional constants and the limits of the 2026
// method as horizontal references.

interface Rec {
	year: number;
	kappa?: number; // on the line, with multiplicity
	simple?: number; // simple and on the line
	who: string;
	note: string;
	href: string;
	route: 'mollifier' | 'pair';
}

export const RECORDS: Rec[] = [
	{ year: 1942, kappa: 0.02, who: 'Selberg', note: 'a positive proportion, “a very small positive percent” (Young)', href: '', route: 'mollifier' },
	{ year: 1974, kappa: 0.342, simple: 0.342, who: 'Levinson', note: 'more than one third; 0.3420 in Feng’s account. The zeros are simple (Heath-Brown 1979, Selberg)', href: 'https://doi.org/10.1016/0001-8708(74)90074-7', route: 'mollifier' },
	{ year: 1983, kappa: 0.3658, who: 'Conrey', note: 'general P and Q, θ = 1/2', href: 'https://doi.org/10.1016/0022-314X(83)90031-8', route: 'mollifier' },
	{ year: 1989, kappa: 0.4088, simple: 0.4013, who: 'Conrey', note: 'θ = 4/7 via Deshouillers–Iwaniec', href: 'https://doi.org/10.1515/crll.1989.399.1', route: 'mollifier' },
	{ year: 2011, kappa: 0.4105, simple: 0.4058, who: 'Bui–Conrey–Young', note: 'two-piece mollifier', href: 'https://arxiv.org/abs/1002.4127v2', route: 'mollifier' },
	{ year: 2012, kappa: 0.4128, who: 'Feng', note: 'Feng’s mollifier at θ₂ = 1/2; admissibility of that length shown by Pratt–Robles (2018)', href: 'https://arxiv.org/abs/1003.0059v2', route: 'mollifier' },
	{ year: 2020, kappa: 0.417293, simple: 0.407511, who: 'Pratt–Robles–Zaharescu–Zeindler', note: 'Feng’s pieces at θ = 4/7; “more than five-twelfths”', href: 'https://arxiv.org/abs/1802.10521v3', route: 'mollifier' },
	{ year: 2026.62, kappa: 0.6725, simple: 0.6725, who: 'Claude; Alpöge–Furman', note: '2/3, and 0.67250 with the Montgomery–Taylor window; no mollifier', href: 'https://arxiv.org/abs/2608.13637v2', route: 'pair' },
];

const REFS: [number, string, string][] = [
	[2 / 3, 'Montgomery 1973, on RH: ⅔ simple', ink.muted],
	[0.6792, 'Chirre–Gonçalves–de Laat 2020, on RH: 0.6792 simple', ink.muted],
	[0.682, 'ceiling of the 2026 method ≈ 0.682 (Alpöge–Furman §7.2)', ink.red],
];

export function recordsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'The proven share of zeros on the line',
		`Lower bounds for ${tex`\kappa = \liminf N_0(T)/N(T)`} (zeros on the line, counted with multiplicity) or, with the selector, ${tex`\kappa^* `} (zeros that are also simple). Blue points come from mollifier methods (Selberg's, then Levinson's), the gold point from Montgomery's pair-correlation method made unconditional in 2026. Every point links to its paper; hover or tap for the note. The grey lines are constants known only on the Riemann hypothesis; the red line is the most that the 2026 argument can give with pair-correlation information of Fourier support 1, by the computation in section 7.2 of Alpöge–Furman. Selberg's 1942 proportion is positive but small and not usually quoted; it is drawn at an arbitrary small height. Later 2026 preprints claiming slightly more (0.6735) are discussed in section 10 and are not plotted.`,
	);
	const narrow = host.clientWidth < 640;
	const W = narrow ? 400 : 920, H = narrow ? 380 : 380;
	const svg = svgIn(fig.body, W, H, 'Proportion of zeta zeros proven on the critical line, by year');
	const out = readout(fig.controls);
	let mode: 'kappa' | 'simple' = 'kappa';
	const fs = narrow ? 11 : 11.5;
	// label offsets [dx, dy, anchor] chosen by hand for the crowded cluster near 0.41
	const place: Record<string, [number, number, string]> = {
		1942: [8, -9, 'start'],
		1974: [-8, -10, 'end'],
		1983: [6, 18, 'start'],
		1989: [-8, -12, 'end'],
		2011: [-10, 20, 'end'],
		2012: [0, -14, 'middle'],
		2020: [0, -30, 'middle'],
		2026.62: [-10, 20, 'end'],
	};
	const short: Record<string, string> = { 'Pratt–Robles–Zaharescu–Zeindler': 'PRZZ', 'Bui–Conrey–Young': 'BCY', 'Claude; Alpöge–Furman': '2026' };

	const draw = (): void => {
		svg.replaceChildren();
		const a = axes(svg, { l: 40, t: 20, w: W - 56, h: H - 64 }, [1938, 2030], [0, 0.8], {
			xticks: narrow ? [1940, 1980, 2020] : [1940, 1960, 1980, 2000, 2020],
			yticks: [0, 0.2, 0.4, 0.6, 0.8],
			yfmt: (v) => `${Math.round(v * 100)}%`,
			xlabel: 'year',
		});
		// reference lines, labelled in a key in the empty upper-left region
		REFS.forEach(([y, label, c], i) => {
			hline(a, y, { stroke: c, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.7 });
			const ky = a.Y(0.6) + i * (fs + 6);
			el('line', { x1: a.X(1941), x2: a.X(1941) + 16, y1: ky - 4, y2: ky - 4, stroke: c, 'stroke-dasharray': '4 3' }, a.g);
			text(a.g, a.X(1941) + 22, ky, narrow ? label.replace(' (Alpöge–Furman §7.2)', '').replace('Chirre–Gonçalves–de Laat', 'CGdL') : label, { 'font-size': fs - 1, fill: c });
		});
		hline(a, 5 / 12, { stroke: ink.blue, 'stroke-dasharray': '1 4', 'stroke-opacity': 0.6 });
		text(a.g, a.box.l + 6, a.Y(5 / 12) - 5, '5/12', { 'font-size': 10, fill: ink.blue });
		const pts = RECORDS.filter((r) => (mode === 'kappa' ? r.kappa : r.simple) !== undefined);
		let d = '';
		pts.forEach((r, i) => {
			const v = (mode === 'kappa' ? r.kappa : r.simple)!;
			d += `${i ? 'L' : 'M'}${a.X(r.year).toFixed(1)},${a.Y(v).toFixed(1)}`;
		});
		el('path', { d, fill: 'none', stroke: ink.blue, 'stroke-opacity': 0.4 }, a.g);
		for (const r of pts) {
			const v = (mode === 'kappa' ? r.kappa : r.simple)!;
			const link = r.href ? el('a', { href: r.href, target: '_blank', rel: 'noopener' }, a.g) : el('g', {}, a.g);
			const c = r.route === 'pair' ? ink.gold : ink.blue;
			const circ = el('circle', { cx: a.X(r.year), cy: a.Y(v), r: 6, fill: c, stroke: '#0b0b0f', 'stroke-width': 1.5, tabindex: 0 }, link);
			el('title', {}, circ).textContent = `${r.who} (${Math.floor(r.year)}): ${r.note}`;
			const lab = r.year === 1942 ? '> 0' : String(v);
			const name = r.who.split(';')[0];
			const who = narrow ? (short[r.who] ?? name) : r.year > 2025 ? 'Claude; Alpöge–Furman' : short[r.who] === 'PRZZ' ? 'PRZZ' : name;
			const [dx, dy, anchor] = place[String(r.year)] ?? [8, -9, 'start'];
			text(a.g, a.X(r.year) + dx, a.Y(v) + dy, `${who} ${lab}`, { 'font-size': fs, fill: c, 'text-anchor': anchor });
			const show = (): void => {
				out.innerHTML = `<b>${r.who}</b>, ${Math.floor(r.year)}: ${mode === 'kappa' ? 'κ' : 'κ*'} ≥ ${r.year === 1942 ? '(positive)' : v}. ${r.note}.`;
			};
			circ.addEventListener('mouseenter', show);
			circ.addEventListener('focus', show);
		}
	};
	select(fig.controls, 'Count', ['on the line (κ)', 'simple and on the line (κ*)'], (i) => {
		mode = i ? 'simple' : 'kappa';
		draw();
	});
	fig.controls.appendChild(out);
	out.textContent = 'Hover or tap a point for its source.';
	draw();
}
