import { el, pathD } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { chart, ink, label, panel, playback, select, studyFigure } from '../../study';
import { focusingShells } from '../shells';

export function shellsFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab', 'Every octave contributes: see the critical logarithm being built',
		`The radial scale model for the focusing example: the ${tex`p`}-th power of the norm ratio is comparable to ${tex`\int_{1/N}^1 r^{-a}\,dr`}, where ${tex`a=(n-1)(p/2-1)`}. Bars integrate this model exactly over dyadic shells; the PDE comparison has unspecified constants. At ${tex`p=p_c`} every shell contributes ${tex`\log2`}, so ${tex`\log N`} accumulates. The tiny core ${tex`r<1/N`} is omitted: it adds bounded mass at criticality and the same power at supercritical exponents. The paper’s upper logarithm is not computed by this model.`);
	fig.body.classList.add('study-grid');
	const left = chart(panel(fig.body, 'Mass per distance octave'), 'Contributions to the p-th power from successive focusing shells');
	const right = chart(panel(fig.body, 'The accumulated norm cost'), 'Norm cost of the radial focusing model versus number of octaves');
	let n = 3, offset = 0, octaves = 16;
	const out = readout(fig.controls);
	function draw(): void {
		const pc = 2 * n / (n - 1), p = pc + offset, s = focusingShells(n, p, octaves);
		left.replaceChildren(); right.replaceChildren();
		const max = Math.max(...s.masses), width = 430 / octaves;
		s.masses.forEach((mass, j) => {
			const height = 190 * mass / max;
			el('rect', { x: 45 + j * width, y: 244 - height, width: width - 3, height, rx: 2, fill: Math.abs(offset) < 1e-9 ? ink.gold : offset < 0 ? ink.blue : ink.red }, left);
			if (j % 4 === 0) label(left, 45 + j * width, 265, String(j), ink.muted, 11);
		});
		label(left, 45, 24, `a = ${s.a.toFixed(4)} · bars scaled to max`, ink.text, 12);
		label(left, 45, 287, 'j → radius from 2^(−j−1) to 2^(−j)', ink.muted, 11);
		const samples = Array.from({ length: 24 }, (_, j) => focusingShells(n, p, j + 1).norm);
		const peak = Math.max(...samples), X = (j: number): number => 45 + (j - 1) / 23 * 430;
		const Y = (value: number): number => 244 - value / peak * 190;
		el('path', { d: pathD(samples.flatMap((v, j) => [X(j + 1), Y(v)])), fill: 'none', stroke: ink.green, 'stroke-width': 2 }, right);
		el('circle', { cx: X(octaves), cy: Y(s.norm), r: 5, fill: ink.gold }, right);
		for (const j of [1, 8, 16, 24]) label(right, X(j) - 3, 265, String(j), ink.muted, 11);
		label(right, 45, 24, offset === 0 ? 'critical growth: (J log 2)^(1/p)' : offset < 0 ? 'subcritical: the sum stays bounded' : `supercritical power: N^${s.sobolev.toFixed(4)}`, ink.text, 12);
		label(right, 45, 287, 'J = number of octaves, N = 2^J →', ink.muted, 11);
		out.textContent = `n = ${n} · p_c = ${pc.toFixed(5)} · p = ${p.toFixed(5)} · J = ${octaves} · integral = ${s.total.toPrecision(5)} · norm model = ${s.norm.toPrecision(5)} · ${offset === 0 ? 'equal mass at every scale; a zero-loss endpoint cannot hold' : offset < 0 ? 'the outer scales dominate' : 'the finest scales dominate'}`;
		left.setAttribute('aria-label', out.textContent);
	}
	select(fig.controls, 'Dimension n', ['2', '3', '4', '6'], (i) => { n = [2, 3, 4, 6][i]; draw(); }).selectedIndex = 1;
	const power = slider(fig.controls, 'p − p_c', { min: -0.3, max: 0.8, step: 0.01, value: offset }, (v) => { offset = v; draw(); });
	button(fig.controls, 'Critical exponent', () => { power.value = '0'; power.dispatchEvent(new Event('input')); });
	const range = slider(fig.controls, 'Frequency octaves J', { min: 4, max: 24, step: 1, value: octaves }, (v) => { octaves = v; draw(); });
	let timer = 0;
	playback(fig.controls, fig.root, (dt) => { timer += dt; if (timer > 0.5) { timer = 0; range.value = String(octaves === 24 ? 4 : octaves + 1); range.dispatchEvent(new Event('input')); } });
	fig.controls.appendChild(out); draw();
}
