import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';

const W = 1100, H = 440;
type Source = 'proved' | 'dual' | 'open';

// Hodge numbers of the complex six-sphere X as far as the manuscript proves
// them (Theorem, item 6), completed by Serre duality h^{p,q} = h^{3−p,3−q};
// h = h^{1,2} is not known, and h^{1,1} = h + 1 is forced by the Euler number.
export function hodgeNumbers(h: number): { value: number; source: Source }[][] {
	const proved: Record<string, number> = { '0,0': 1, '1,0': 0, '2,0': 0, '3,0': 0, '0,1': 1, '0,2': 0, '0,3': 0 };
	return [0, 1, 2, 3].map((p) => [0, 1, 2, 3].map((q) => {
		const key = `${p},${q}`, dual = `${3 - p},${3 - q}`;
		if (key in proved) return { value: proved[key], source: 'proved' as Source };
		if (dual in proved) return { value: proved[dual], source: 'dual' as Source };
		return { value: p === q ? h + 1 : h, source: 'open' as Source };
	}));
}

// Figure 17: the Hodge diamond of the complex six-sphere against its Betti numbers
export function hodgeFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 17',
		'The Hodge diamond of a complex six-sphere',
		`Row ${tex`k`} lists ${tex`h^{p,q} = \dim H^q(X, \Omega^p)`} with ${tex`p + q = k`}. Green entries are computed in the manuscript from the fibration; blue ones follow by Serre duality ${tex`h^{p,q} = h^{3-p,3-q}`}; the gold ones depend on the single unknown ${tex`h^{1,2}`}, which the slider sets (the manuscript expects 1). Whatever it is, the alternating sum is the Euler number 2, which forces ${tex`h^{1,1} = h^{1,2} + 1`}. On a compact Kähler manifold each row would add up to the Betti number on the right. Here row 1 already fails: ${tex`h^{0,1} = 1`} but ${tex`b_1 = 0`}. There is a ${tex`\bar\partial`}-closed (0,1)-form that is not ${tex`\bar\partial`}-exact, although every closed 1-form on the sphere is exact, and the Frölicher spectral sequence, which starts at these numbers and converges to de Rham cohomology, has a nonzero differential.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Hodge diamond of the complex six-sphere' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const COLOR: Record<Source, string> = { proved: ink.green, dual: ink.blue, open: ink.gold };
	const BETTI = [1, 0, 0, 0, 0, 0, 1];

	function draw(h: number): void {
		g.replaceChildren();
		const hn = hodgeNumbers(h);
		const DX = 78, DY = 56, CX = 372, TOP = 44;
		text(g, 700, 26, 'Σ row', { 'font-size': 13, 'text-anchor': 'middle' });
		text(g, 790, 26, 'bₖ(S⁶)', { 'font-size': 13, 'text-anchor': 'middle' });
		let euler = 0;
		for (let k = 0; k <= 6; k++) {
			const y = TOP + k * DY;
			let sum = 0;
			for (let p = 0; p <= 3; p++) {
				const q = k - p;
				if (q < 0 || q > 3) continue;
				const { value, source } = hn[p][q];
				sum += value;
				const x = CX + (q - p) * DX;
				el('rect', { x: x - 34, y: y - 20, width: 68, height: 40, rx: 7, fill: '#171720', stroke: COLOR[source], 'stroke-width': source === 'open' ? 2.2 : 1.3 }, g);
				text(g, x - 26, y - 6, `${p},${q}`, { 'font-size': 10.5 });
				text(g, x + 6, y + 10, String(value), { 'font-size': 20, 'text-anchor': 'middle', fill: COLOR[source] });
			}
			euler += (k % 2 ? -1 : 1) * sum;
			const match = sum === BETTI[k];
			text(g, 22, y + 5, `k = ${k}`, { 'font-size': 13 });
			text(g, 700, y + 6, String(sum), { 'font-size': 17, 'text-anchor': 'middle', fill: match ? ink.text : ink.red });
			text(g, 745, y + 6, match ? '=' : '>', { 'font-size': 15, 'text-anchor': 'middle', fill: match ? ink.muted : ink.red });
			text(g, 790, y + 6, String(BETTI[k]), { 'font-size': 17, 'text-anchor': 'middle', fill: ink.text });
		}
		const RX = 850;
		const lines: [string, string][] = [
			['● computed (direct images of 𝒪)', ink.green],
			['● Serre duality', ink.blue],
			['● h¹² open; h¹¹ = h¹² + 1', ink.gold],
			[`Σ(−1)ᵏ·row = ${euler} = e(S⁶)`, ink.text],
			['rows 1, 2, 4, 5 exceed bₖ:', ink.red],
			['not Kähler, no ∂∂̄-lemma', ink.red],
		];
		lines.forEach(([s, c], k) => text(g, RX, 110 + k * 34, s, { 'font-size': 13.5, fill: c }));
		out.textContent = `h¹² = ${h}: h¹¹ = h²² = ${h + 1}; total Hodge number ${hn.flat().reduce((s, c) => s + c.value, 0)} against total Betti number 2`;
	}
	slider(fig.controls, 'h¹² (unknown)', { min: 0, max: 3, step: 1, value: 1 }, draw);
	draw(1);
}
