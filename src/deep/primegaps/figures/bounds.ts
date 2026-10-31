import { el, text } from '../../../overview/thumbs/svg';
import { tex, renderTex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { BOUNDS, iterated } from '../math';
import { axes, curve, legend, svgIn } from '../plot';

const COLORS: Record<string, string> = {
	westzynthius: '#7a7a8c',
	erdos: '#9a8fb8',
	rankin: ink.green,
	fgkmt: ink.blue,
	gpt56: ink.gold,
	astra: ink.red,
	mp: '#c8c8d8',
	cramer: '#e8a0c8',
};

// Figure 8: the shapes of the bounds, G(X)/log X up to unknown constants,
// as functions of s = log₁₀ log X, so that X can be e^{10^{1000}}. The
// formulas only make sense once L₄ = log log log log X is positive (X above
// e^{e^e} ≈ e^{15.15}); the shaded strip marks where L₄ < 1.
export function boundsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'How far apart the bounds are, on a scale where they mean something',
		`Each proved or claimed bound has the form ${tex`G(X) \ge c \cdot \log X \cdot (\text{a ratio of iterated logarithms})`}, written here with ${tex`L_k`} the ${tex`k`}-fold iterated logarithm of ${tex`X`}. The chart plots ${tex`\log_{10}`} of that ratio, with the unknown constants set to 1, against ${tex`s = \log_{10}\log X`}: at the right edge ${tex`X = e^{10^{1000}}`}, a number with about ${tex`4 \cdot 10^{999}`} digits. In the shaded strip ${tex`L_4 < 1`}, which means ${tex`X < e^{e^{e^e}} \approx e^{3.8 \cdot 10^6}`}; there the formulas are artefacts of their asymptotic form (a bound divided by ${tex`L_4`} is not large because ${tex`L_4`} is small). The gaps between the curves are what each paper gained: FGKMT gained ${tex`L_3`} over Rankin, the August 2026 argument a further ${tex`L_3/L_4^2`}, and the September claim ${tex`L_2`} over Rankin by a different route. The dashed ${tex`L_2^2`} is roughly the limit of arguments that cover a whole interval, that is, of lower bounds for Jacobsthal's function, if the Maier–Pomerance conjecture holds; the September argument only covers most of the interval, so that limit need not apply to it. Cramér's ${tex`L_1`} leaves the chart almost at once.`,
	);
	const left = panel(fig.body, 'log₁₀ (G / log X), constants ignored');
	const right = panel(fig.body, 'At the chosen scale');
	right.classList.add('pg-below');
	const narrow = host.clientWidth < 640;
	const W = narrow ? 520 : 900, H = narrow ? 400 : 380;
	const svg = svgIn(left, W, H, 'Bounds on large prime gaps against log log X');
	const table = document.createElement('div');
	table.className = 'pg-table pg-bounds';
	right.appendChild(table);
	let s = 50;
	const S0 = 1.5, S1 = 1000;
	const out = readout(fig.controls);

	table.innerHTML = `<table><thead><tr><th>bound</th><th>G / log X</th><th>value</th><th>÷ Rankin</th></tr></thead><tbody>${BOUNDS.map(
		(b) => `<tr data-id="${b.id}"><td><span style="color:${COLORS[b.id]}">●</span> ${b.label} <small>${b.year}${b.kind === 'claimed' ? ', claimed' : b.kind === 'conjecture' ? ', conjecture' : b.kind === 'limit' ? ', heuristic limit' : ''}</small></td><td>${renderTex(b.tex)}</td><td class="v"></td><td class="r"></td></tr>`,
	).join('')}</tbody></table>`;

	function draw(): void {
		svg.replaceChildren();
		const a = axes(svg, { l: 46, t: 24, w: W - 66, h: H - 70 }, [S0, S1], [-0.5, 7], {
			xlog: true,
			xticks: [2, 5, 10, 20, 50, 100, 200, 500, 1000],
			yticks: [0, 1, 2, 3, 4, 5, 6, 7],
			xlabel: 's = log₁₀ log X',
		});
		// L4 < 1 strip: s < log10(e^{e^e})
		const sL4 = Math.log10(Math.exp(Math.exp(Math.E)));
		el('rect', { x: a.X(S0), y: a.box.t, width: a.X(sL4) - a.X(S0), height: a.box.h, fill: '#ffffff', 'fill-opacity': 0.05 }, a.g);
		text(a.g, a.X(Math.sqrt(S0 * sL4)), a.box.t + a.box.h - 8, 'L₄ < 1', { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });
		for (const b of BOUNDS) {
			curve(a, (v) => {
				const L = iterated(v);
				return L.L4 > 0 ? b.log10(L.L2, L.L3, L.L4, L.L1log10) : NaN;
			}, Math.max(S0, 1.2), S1, { stroke: COLORS[b.id], 'stroke-width': b.id === 'gpt56' || b.id === 'astra' ? 2.4 : 1.6, 'stroke-dasharray': b.kind === 'proved' ? '' : b.kind === 'claimed' ? '' : '5 4' }, true, 300);
		}
		el('line', { x1: a.X(s), x2: a.X(s), y1: a.box.t, y2: a.box.t + a.box.h, stroke: ink.text, 'stroke-opacity': 0.4 }, a.g);
		legend(svg, narrow ? 70 : 250, 44, BOUNDS.filter((b) => ['rankin', 'fgkmt', 'gpt56', 'astra', 'mp'].includes(b.id)).map((b) => [b.label, COLORS[b.id], b.kind === 'limit' ? '5 4' : undefined]), 11);
		const L = iterated(s);
		const rk = BOUNDS.find((b) => b.id === 'rankin')!.log10(L.L2, L.L3, L.L4, L.L1log10);
		for (const b of BOUNDS) {
			const row = table.querySelector<HTMLTableRowElement>(`tr[data-id="${b.id}"]`)!;
			const v = b.log10(L.L2, L.L3, L.L4, L.L1log10);
			row.querySelector('.v')!.textContent = fmt(v);
			row.querySelector('.r')!.textContent = fmt(v - rk);
		}
		out.textContent = `s = ${s.toFixed(1)}: log X = 10^${s.toFixed(1)}, L₂ = ${L.L2.toFixed(2)}, L₃ = ${L.L3.toFixed(3)}, L₄ = ${L.L4.toFixed(3)}.`;
	}
	const fmt = (lg10: number): string => {
		if (!Number.isFinite(lg10)) return '–';
		if (lg10 > 6) return `10^${lg10.toFixed(1)}`;
		const v = 10 ** lg10;
		return v >= 100 ? Math.round(v).toLocaleString('en') : v.toPrecision(3);
	};
	slider(fig.controls, 's = log₁₀ log X', { min: Math.log10(S0), max: Math.log10(S1), step: 0.01, value: Math.log10(s), format: (v) => (10 ** v).toFixed(1) }, (v) => {
		s = 10 ** v;
		draw();
	});
	fig.controls.appendChild(out);
	draw();
}
