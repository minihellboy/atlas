import { el } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { renderTex, tex } from '../../../tex';
import { bidegreeDim, muBarMatrix, muBarRanks, S2AC, S2CubedAC, S6AC, type AlmostComplex } from '../forms';
import { arrow, drawDiamond, DH, DW, exists, mark } from './diamond';

// Figure 8: the four components of d on the (p, q) diamond. μ and μ̄ are
// algebraic; their ranks on each Λ^{p,q} are computed at a point from μ̄ on
// Λ^{1,0} (Figure 7) extended as a derivation. The second mode shows the
// three routes from Λ^{p,q} to Λ^{p,q+2} whose sum is the (0, 2) part of d².

const MANIFOLDS: [string, AlmostComplex, boolean][] = [
	['S⁶ (octonionic J)', S6AC, false],
	['S² × S² × S² (complex)', S2CubedAC, true],
	['S² = ℂP¹', S2AC, true],
];

// d² = 0 sorted by the bidegree shift of each piece
const IDENTITIES: [string, string][] = [
	['(4,−2)', '\\mu^2 = 0'],
	['(3,−1)', '\\mu\\partial + \\partial\\mu = 0'],
	['(2,0)', '\\partial^2 + \\mu\\bar\\partial + \\bar\\partial\\mu = 0'],
	['(1,1)', '\\partial\\bar\\partial + \\bar\\partial\\partial + \\mu\\bar\\mu + \\bar\\mu\\mu = 0'],
	['(0,2)', '\\bar\\partial^2 + \\partial\\bar\\mu + \\bar\\mu\\partial = 0'],
	['(−1,3)', '\\bar\\mu\\bar\\partial + \\bar\\partial\\bar\\mu = 0'],
	['(−2,4)', '\\bar\\mu^2 = 0'],
];

export function arrowsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'Four arrows out of every cell: d = μ + ∂ + ∂̄ + μ̄',
		`Pick a cell ${tex`\Lambda^{p,q}`}. For an almost complex ${tex`J`}, ${tex`d`} of a ${tex`(p,q)`}-form can land in four cells of the next row: ${tex`\partial`} and ${tex`\bar\partial`} (differential operators, as on ${tex`\mathbb{C}^n`}) and the outer pair ${tex`\mu`}, ${tex`\bar\mu`}, which are <b>algebraic</b>: ${tex`\bar\mu(f\alpha) = f\,\bar\mu\alpha`}, so they act pointwise like matrices. The number on a ${tex`\bar\mu`} or ${tex`\mu`} arrow is its rank at a point of ${tex`S^6`}, computed by extending ${tex`\bar\mu : \Lambda^{1,0} \to \Lambda^{0,2}`} from Figure 7 as a derivation; ${tex`\mu`} has the rank of ${tex`\bar\mu`} on the mirror cell, since it is the complex conjugate. On a complex manifold both are zero (dashed). The second mode shows why ${tex`\bar\partial^2 \neq 0`} on ${tex`S^6`}: three two-step routes lead from ${tex`\Lambda^{p,q}`} to ${tex`\Lambda^{p,q+2}`}, and ${tex`d^2 = 0`} says their sum is zero, so ${tex`\bar\partial^2 = -(\partial\bar\mu + \bar\mu\partial)`}.`,
	);
	fig.body.classList.add('s6-cf');
	const svg = el('svg', { viewBox: `0 0 ${DW} ${DH}`, role: 'img', 'aria-label': 'Components of d on the (p, q) diamond' }, fig.body);
	const panel = document.createElement('div');
	panel.className = 's6-cf-out';
	fig.body.appendChild(panel);
	const out = readout(fig.controls);

	let which = 0;
	let routes = false;
	let sel: [number, number] = [1, 0];

	// μ̄ ranks at one point of S⁶ (G₂ acts transitively, so any point will do)
	const x = S6AC.point(5), B = S6AC.basis(x, 5);
	const { m, pairs } = muBarMatrix(S6AC, x, B);
	const s6Ranks = muBarRanks(3, m, pairs);

	function draw(): void {
		const [, M, integrable] = MANIFOLDS[which];
		const n = M.n;
		if (!exists(n, ...sel)) sel = [Math.min(sel[0], n), Math.min(sel[1], n)];
		const [p, q] = sel;
		const D = drawDiamond(svg, 's6ar', n, (pp, qq) => {
			sel = [pp, qq];
			draw();
		});
		const rankBar = (pp: number, qq: number): number => (integrable ? 0 : s6Ranks[pp][qq]);
		const rankMu = (pp: number, qq: number): number => (integrable ? 0 : s6Ranks[qq][pp]);
		mark(D, p, q, ink.gold, '#2a2412');
		const lines: string[] = [];
		if (!routes) {
			const go = (dp: number, dq: number, color: 'blue' | 'green' | 'red', name: string, texName: string, rank?: number): void => {
				const t: [number, number] = [p + dp, q + dq];
				if (!exists(n, ...t)) {
					lines.push(`<p class="dim">${renderTex(`${texName}`)} → ${renderTex(`\\Lambda^{${t[0]},${t[1]}}`)}: no such cell</p>`);
					return;
				}
				const zero = rank === 0;
				mark(D, t[0], t[1], zero ? '#5c5c6c' : ink[color], '#171720');
				arrow(D, sel, t, zero ? 'muted' : color, { label: rank === undefined ? name : `${name} ${rank}`, dashed: zero });
				lines.push(`<p>${renderTex(`${texName} : \\Lambda^{${p},${q}} \\to \\Lambda^{${t[0]},${t[1]}}`)} ${rank === undefined ? '<span class="s6-cf-note">differential operator</span>' : `<span class="s6-cf-note">algebraic, rank ${rank} (dims ${bidegreeDim(n, p, q)} → ${bidegreeDim(n, t[0], t[1])})</span>`}</p>`);
			};
			go(2, -1, 'red', 'μ', '\\mu', rankMu(p, q));
			go(1, 0, 'blue', '∂', '\\partial');
			go(0, 1, 'green', '∂̄', '\\bar\\partial');
			go(-1, 2, 'red', 'μ̄', '\\bar\\mu', rankBar(p, q));
		} else {
			const t: [number, number] = [p, q + 2];
			if (exists(n, ...t)) {
				mark(D, t[0], t[1], ink.red, '#2b1715');
				const via: [[number, number], string, 'green' | 'blue' | 'red', boolean][] = [
					[[p, q + 1], renderTex('\\bar\\partial \\text{ then } \\bar\\partial'), 'green', true],
					[[p + 1, q], renderTex('\\partial \\text{ then } \\bar\\mu'), 'blue', !integrable && rankBar(p + 1, q) > 0],
					[[p - 1, q + 2], renderTex('\\bar\\mu \\text{ then } \\partial'), 'red', !integrable && rankBar(p, q) > 0],
				];
				for (const [mid, name, color, live] of via) {
					if (!exists(n, ...mid)) {
						lines.push(`<p class="dim">${name}: passes through ${renderTex(`\\Lambda^{${mid[0]},${mid[1]}}`)}, which does not exist</p>`);
						continue;
					}
					mark(D, mid[0], mid[1], live ? ink[color] : '#5c5c6c', '#171720');
					arrow(D, sel, mid, live ? color : 'muted', { dashed: !live });
					arrow(D, mid, t, live ? color : 'muted', { dashed: !live });
					lines.push(`<p><span style="color:${live ? ink[color] : ink.muted}">●</span> ${name} via ${renderTex(`\\Lambda^{${mid[0]},${mid[1]}}`)}${live ? '' : ` <span class="s6-cf-note">zero: ${renderTex('\\bar\\mu = 0')} here</span>`}</p>`);
				}
			} else lines.push(`<p class="dim">${renderTex(`\\Lambda^{${p},${q + 2}}`)} does not exist: ${renderTex(`q + 2 > n`)}</p>`);
		}
		const hi = routes ? '(0,2)' : '';
		const ids = IDENTITIES.map(([shift, s]) => `<li class="${shift === hi ? 'on' : ''}"><span class="s6-cf-shift">${shift}</span>${renderTex(s)}</li>`).join('');
		const hodge = which === 2
			? `<p class="s6-cf-note">Dolbeault cohomology of ${renderTex('\\mathbb{CP}^1')}: ${renderTex('h^{0,0} = h^{1,1} = 1')}, ${renderTex('h^{1,0} = h^{0,1} = 0')}, matching ${renderTex('b_0 = b_2 = 1')} of the 2-sphere.</p>`
			: '';
		panel.innerHTML = `<p class="s6-cf-head">${MANIFOLDS[which][0]}: ${routes ? `routes ${renderTex(`\\Lambda^{${p},${q}} \\to \\Lambda^{${p},${q + 2}}`)}` : `d out of ${renderTex(`\\Lambda^{${p},${q}}`)}`}</p>${lines.join('')}<p class="s6-cf-sub">${renderTex('d^2 = 0')}, sorted by bidegree shift:</p><ul class="s6-cf-ids">${ids}</ul>${hodge}`;
		out.textContent = integrable
			? n === 1 ? 'complex dimension 1: μ and μ̄ have nowhere to go, d = ∂ + ∂̄, ∂̄² = 0' : 'integrable: μ = μ̄ = 0, so d = ∂ + ∂̄ and ∂̄² = 0'
			: `octonionic J at one point: μ̄ has rank ${s6Ranks[1][0]} on Λ¹·⁰, ${s6Ranks[1][1]} on Λ¹·¹, ${s6Ranks[2][0]} on Λ²·⁰, ${s6Ranks[2][1]} on Λ²·¹, ${s6Ranks[3][0]} on Λ³·⁰, ${s6Ranks[3][1]} on Λ³·¹; nonzero wherever its target exists`;
	}

	select(fig.controls, 'Manifold', MANIFOLDS.map((x) => x[0]), (i) => {
		which = i;
		draw();
	});
	select(fig.controls, 'Show', ['arrows of d out of the cell', 'two-step routes to (p, q + 2)'], (i) => {
		routes = i === 1;
		if (routes && sel[1] + 2 > MANIFOLDS[which][1].n) sel = [sel[0], 0];
		draw();
	});
	draw();
}
