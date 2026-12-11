import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { report } from '../threefold';

const W = 1100, H = 440;

// Figure 16: the E₂ page of the Leray spectral sequence of Y → P¹ in total
// degree ≤ 3, and the three differentials that empty it when |p| = 1
export function lerayFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 16',
		'The Leray spectral sequence: three arrows that cancel everything',
		`The cohomology of ${tex`Y`} is assembled from ${tex`E_2^{i,k} = H^i(\mathbb{P}^1, R^kf_*\Z)`}: column ${tex`i`} is cohomology of the base, row ${tex`k`} the degree-${tex`k`} cohomology of the fibres. Column 0 holds the classes on a fibre that are fixed by the monodromy and extend over all three special fibres: the multiples ${tex`12\psi`}, ${tex`2\xi`}, ${tex`2\theta`}, where ${tex`12 = \operatorname{lcm}(3, 4)`} comes from the two multiple fibres. Column 2 holds the coinvariants, one copy of ${tex`\Z`} in each of rows 0 to 2, and column 1 is zero there; the two cells marked with a dot are not needed. The differential ${tex`d_2`} goes two columns right and one row down, and on each generator it is multiplication by ${tex`p = 4m + 3n`}. With ${tex`|p| = 1`} all three are isomorphisms, so nothing survives in degrees 1, 2, 3; Poincaré duality gives degrees 4 and 5.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'E2 page of the Leray spectral sequence' }, wideHost(fig.body, 760));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let page: 2 | 3 = 2;
	const r = report();

	const X0 = 110, Y0 = 360, CW = 238, CH = 84;
	const centre = (i: number, k: number): [number, number] => [X0 + i * CW + CW / 2, Y0 - k * CH - CH / 2];
	const E2: Record<string, string> = {
		'0,0': 'ℤ', '1,0': '0', '2,0': 'ℤ·ω',
		'0,1': '12ℤ·ψ', '1,1': '0', '2,1': 'ℤ·ω[e₁* − e₂*]',
		'0,2': '2ℤ·ξ', '1,2': '0', '2,2': 'ℤ·ω[(e₁* − e₂*)∧ψ]',
		'0,3': '2ℤ·θ', '1,3': '·', '2,3': '·',
	};
	const b2 = button(fig.controls, 'E₂', () => { page = 2; draw(); });
	const b3 = button(fig.controls, 'E₃ = E∞ in degrees ≤ 3', () => { page = 3; draw(); });

	function draw(): void {
		b2.classList.toggle('on', page === 2);
		b3.classList.toggle('on', page === 3);
		g.replaceChildren();
		el('defs', {}, g).innerHTML = `<marker id="s6-leray-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="${ink.gold}"/></marker>`;
		for (let i = 0; i < 3; i++) text(g, centre(i, 0)[0], Y0 + 26, `i = ${i}`, { 'font-size': 13, 'text-anchor': 'middle' });
		for (let k = 0; k < 4; k++) text(g, X0 - 16, centre(0, k)[1] + 4, `k = ${k}`, { 'font-size': 13, 'text-anchor': 'end' });
		text(g, X0 + 1.5 * CW, Y0 + 50, 'Hⁱ(ℙ¹, ·)', { 'font-size': 13, 'text-anchor': 'middle', fill: ink.text });
		el('line', { x1: X0, y1: Y0, x2: X0 + 3 * CW, y2: Y0, stroke: '#4a4a5c', 'stroke-width': 1.5 }, g);
		el('line', { x1: X0, y1: Y0, x2: X0, y2: Y0 - 4 * CH, stroke: '#4a4a5c', 'stroke-width': 1.5 }, g);
		for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
			const [x, y] = centre(i, k);
			const key = `${i},${k}`;
			const killed = page === 3 && ((i === 0 && k >= 1) || (i === 2 && k <= 2));
			const label = killed ? '0' : E2[key];
			const live = label !== '0' && label !== '·';
			el('rect', { x: x - CW / 2 + 5, y: y - CH / 2 + 5, width: CW - 10, height: CH - 10, rx: 8, fill: live ? '#171720' : 'none', stroke: live ? '#3a3a4a' : '#22222c', 'stroke-width': 1.2 }, g);
			text(g, x, y + 6, label, { 'font-size': live ? 17 : 15, 'text-anchor': 'middle', fill: live ? (page === 3 ? ink.green : ink.text) : ink.muted, 'font-family': 'Georgia, serif' });
		}
		if (page === 2)
			for (const [k, label] of [[1, '12ψ ↦ p·ω'], [2, '2ξ ↦ −p·ω[e₁* − e₂*]'], [3, '2θ ↦ p·ω[(e₁* − e₂*)∧ψ]']] as [number, string][]) {
				const [x1, y1] = centre(0, k), [x2, y2] = centre(2, k - 1);
				el('line', { x1: x1 + 78, y1: y1 + 12, x2: x2 - 112, y2: y2 - 14, stroke: ink.gold, 'stroke-width': 2, 'marker-end': 'url(#s6-leray-arrow)' }, g);
				const mx = (x1 + x2) / 2 - 16, my = (y1 + y2) / 2 - 2;
				el('rect', { x: mx - 102, y: my - 14, width: 204, height: 22, rx: 4, fill: '#0e0e14', opacity: 0.94 }, g);
				text(g, mx, my + 2, `d₂: ${label}`, { 'font-size': 12.5, 'text-anchor': 'middle', fill: ink.gold });
			}
		const RX = 848;
		const side: [string, string][] = page === 2
			? [['index of the classes that', ink.muted], ['extend over each fibre:', ink.muted], ['        ψ   ξ   θ', ink.text], ['t = 0   3   1   1', ink.blue], ['t = 1   4   2   2', ink.green], ['t = ∞   1   1   1', ink.gold], ['lcm:   12   2   2', ink.text]]
			: [['H⁰(Y) = ℤ', ink.green], ['H¹ = H² = H³ = 0', ink.green], ['H⁴ = H⁵ = 0 by duality', ink.muted], ['H⁶(Y) = ℤ', ink.green], ['', ink.text], ['an integral homology', ink.text], ['six-sphere', ink.text]];
		side.forEach(([s, c], k) => text(g, RX, 70 + k * 30, s, { 'font-size': 13, fill: c, style: 'white-space:pre' }));
	}
	const checked = r.invariants.every((b) => b.length === 1) && r.coinvariants.every((f) => f.filter((d) => d === 0).length === 1) && Math.abs(r.xiClass) === 12 && r.h1.every(Boolean);
	out.textContent = `${checked ? '✓' : '✗'} recomputed on this page: the invariants ℤψ, ℤξ, ℤθ; the coinvariants ℤ with [ξ] = 12·generator; column 1 = 0; Gram determinants ${r.local.gram2.map((m) => Math.abs(m[0][0] * m[1][1] - m[0][1] * m[1][0])).join(' and ')} behind the indices. The extension indices at the bielliptic fibres are taken from the paper (Lemma 7.4).`;
	draw();
}
