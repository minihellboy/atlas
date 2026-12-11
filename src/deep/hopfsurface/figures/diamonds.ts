import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { hodgeNumbers } from '../../s6/figures/hodge';
import { DIAMONDS, type Diamond } from '../math';

const W = 1100, H = 430;

// Figure 2: Hodge diamonds of two Kähler surfaces, the Hopf surface, and the
// complex six-sphere of 2026, each against its Betti numbers
export function diamondsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Hodge numbers: what a Kähler metric would force',
		`The entry in position ${tex`(p, q)`} is ${tex`h^{p,q} = \dim H^q(X, \Omega^p)`}, the number of independent ${tex`\bar\partial`}-closed forms of that type modulo exact ones. On a compact Kähler manifold two things hold: the diamond is symmetric, ${tex`h^{p,q} = h^{q,p}`}, and row ${tex`k`} adds up to the Betti number ${tex`b_k`}. Symmetry makes ${tex`b_1 = 2h^{1,0}`} even. The Hopf surface has ${tex`b_1 = 1`}. Its one class in degree 1 is the ${tex`(0,1)`}-form ${tex`\bar\partial \log|z|^2`}, which is closed and invariant under dilations but is not ${tex`\bar\partial`} of any function on the quotient, because ${tex`\log|z|^2`} is not invariant. There is no holomorphic 1-form to match it. The complex six-sphere repeats the pattern one dimension up.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Hodge diamonds compared' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const s6 = hodgeNumbers(1).map((row) => row.map((c) => c.value));
	const all: Diamond[] = [...DIAMONDS, { name: 'complex S⁶ (2026)', n: 3, h: s6, betti: [1, 0, 0, 0, 0, 0, 1], note: 'With the expected value h¹² = 1. Not symmetric, and the rows exceed the Betti numbers: see the S⁶ page, Figure 17.' }];
	let pick = 2;
	const buttons = all.map((d, i) => button(fig.controls, d.name, () => { pick = i; draw(); }));

	function draw(): void {
		buttons.forEach((b, i) => b.classList.toggle('on', i === pick));
		g.replaceChildren();
		const d = all[pick];
		const rows = 2 * d.n + 1;
		const DY = Math.min(70, 340 / (rows - 1)), DX = d.n === 2 ? 96 : 80, CX = 330, TOP = 50;
		text(g, 700, 24, 'Σ row', { 'font-size': 13, 'text-anchor': 'middle' });
		text(g, 790, 24, 'bₖ', { 'font-size': 13, 'text-anchor': 'middle' });
		let symmetric = true, sums = true;
		for (let k = 0; k < rows; k++) {
			const y = TOP + k * DY;
			let sum = 0;
			for (let p = 0; p <= d.n; p++) {
				const q = k - p;
				if (q < 0 || q > d.n) continue;
				const value = d.h[p][q], mirror = d.h[q][p];
				sum += value;
				if (value !== mirror) symmetric = false;
				const x = CX + (q - p) * DX;
				const color = value !== mirror ? ink.red : ink.text;
				el('rect', { x: x - 34, y: y - 19, width: 68, height: 38, rx: 7, fill: '#171720', stroke: value !== mirror ? ink.red : '#3a3a4a', 'stroke-width': value !== mirror ? 2 : 1.2 }, g);
				text(g, x - 26, y - 5, `${p},${q}`, { 'font-size': 10.5 });
				text(g, x + 6, y + 10, String(value), { 'font-size': 20, 'text-anchor': 'middle', fill: color });
			}
			const match = sum === d.betti[k];
			if (!match) sums = false;
			text(g, 22, y + 5, `k = ${k}`, { 'font-size': 13 });
			text(g, 700, y + 6, String(sum), { 'font-size': 17, 'text-anchor': 'middle', fill: match ? ink.text : ink.red });
			text(g, 745, y + 6, match ? '=' : '≠', { 'font-size': 15, 'text-anchor': 'middle', fill: match ? ink.muted : ink.red });
			text(g, 790, y + 6, String(d.betti[k]), { 'font-size': 17, 'text-anchor': 'middle', fill: ink.text });
		}
		const lines: [string, string][] = [
			[d.name, ink.text],
			[`${symmetric ? '✓' : '✗'} symmetric: h(p,q) = h(q,p)`, symmetric ? ink.green : ink.red],
			[`${sums ? '✓' : '✗'} rows add up to Betti numbers`, sums ? ink.green : ink.red],
			[`b₁ = ${d.betti[1]} is ${d.betti[1] % 2 ? 'odd' : 'even'},  b₂ = ${d.betti[2]}`, ink.text],
			[symmetric && sums ? 'consistent with a Kähler metric' : 'no Kähler metric can exist', symmetric && sums ? ink.green : ink.red],
		];
		lines.forEach(([s, c], k) => text(g, 850, 110 + k * 36, s, { 'font-size': k ? 13.5 : 16, fill: c }));
		out.textContent = d.note;
	}
	draw();
}
