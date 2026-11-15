import { el, text } from '../../overview/thumbs/svg';
import { button, readout, slider, wideHost } from '../../deep/figure';
import { ink, studyFigure } from '../../deep/study';
import { tex } from '../../tex';

const W = 1100, H = 450;

// ‖A‖ and the numerical radius of A = [[−d, c], [0, d]] (real d, c ≥ 0)
export function twoByTwo(d: number, c: number): { norm: number; radius: number; a: number; b: number } {
	const fro = 2 * d * d + c * c, det = d * d;
	const norm = Math.sqrt((fro + Math.sqrt(Math.max(0, fro * fro - 4 * det * det))) / 2);
	// W(A) is the ellipse with foci ±d, minor axis c, major axis √(4d² + c²)
	const a = Math.sqrt(4 * d * d + c * c) / 2, b = c / 2;
	return { norm, radius: a, a, b };
}

// Figure 1: the numerical range of a 2 × 2 matrix is an ellipse with the eigenvalues as foci
export function ellipseFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Two by two: an ellipse around the eigenvalues',
		`For ${tex`A = \left(\begin{smallmatrix}-d & c\\ 0 & d\end{smallmatrix}\right)`} the dots are values ${tex`x^*Ax`} for random unit vectors ${tex`x \in \mathbb{C}^2`}, and the curve is the ellipse with foci at the eigenvalues ${tex`\pm d`} and minor axis ${tex`c`}. The dots fill it exactly: this is the <b>elliptical range theorem</b>. The off-diagonal entry ${tex`c`} measures how far the eigenvectors are from perpendicular. At ${tex`c = 0`} the matrix is normal and the ellipse collapses to the segment between the eigenvalues. Bring the eigenvalues together, ${tex`d \to 0`}, and the ellipse becomes a disc of radius ${tex`c/2`} while ${tex`\|A\| = c`}: the ratio of the norm to the largest ${tex`|z|`} on ${tex`W(A)`} reaches 2. That is Crouzeix's inequality for ${tex`p(z) = z`}, and within this family the only way to reach the constant.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Numerical range of a two by two matrix' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let d = 0.6, c = 1.2, seed = 1;

	function draw(): void {
		g.replaceChildren();
		const CX = 300, CY = 232, S = 165;
		const { norm, radius, a, b } = twoByTwo(d, c);
		el('line', { x1: CX - 280, y1: CY, x2: CX + 280, y2: CY, stroke: '#30303d' }, g);
		el('line', { x1: CX, y1: CY - 200, x2: CX, y2: CY + 200, stroke: '#30303d' }, g);
		// samples x*Ax for random unit x = (cos t, e^{iφ} sin t): −d cos²t + d sin²t + c·cos t·sin t·e^{iφ}
		let s = seed * 7919;
		const rnd = (): number => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
		let dots = '', worst = 0;
		for (let k = 0; k < 900; k++) {
			const t = Math.acos(Math.sqrt(rnd())), phi = 2 * Math.PI * rnd();
			const re = -d * Math.cos(t) ** 2 + d * Math.sin(t) ** 2 + c * Math.cos(t) * Math.sin(t) * Math.cos(phi);
			const im = c * Math.cos(t) * Math.sin(t) * Math.sin(phi);
			worst = Math.max(worst, a > 0 && b > 0 ? (re / a) ** 2 + (im / b) ** 2 : 0);
			dots += `M${(CX + S * re).toFixed(1)},${(CY - S * im).toFixed(1)}h0.01`;
		}
		el('path', { d: dots, stroke: ink.blue, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.75 }, g);
		el('ellipse', { cx: CX, cy: CY, rx: Math.max(0.5, S * a), ry: Math.max(0.5, S * b), fill: 'none', stroke: '#e4e4ee', 'stroke-width': 2 }, g);
		el('circle', { cx: CX, cy: CY, r: S * norm / 2, fill: 'none', stroke: ink.red, 'stroke-width': 1.4, 'stroke-dasharray': '5 5' }, g);
		for (const x of [-d, d]) el('circle', { cx: CX + S * x, cy: CY, r: 5.5, fill: ink.gold }, g);
		text(g, 30, 28, 'W(A) in the complex plane', { 'font-size': 14, fill: ink.text });
		const ratio = radius > 1e-9 ? norm / radius : 0;
		const lines: [string, string, number][] = [
			[`eigenvalues ±${d.toFixed(2)} (gold), c = ${c.toFixed(2)}`, ink.text, 15],
			[`semi-axes ${a.toFixed(3)} and ${b.toFixed(3)}`, ink.text, 14],
			[`numerical radius w(A) = ${radius.toFixed(4)}`, ink.text, 14],
			[`‖A‖ = ${norm.toFixed(4)}`, ink.text, 14],
			[`‖A‖ / w(A) = ${ratio.toFixed(4)}`, ratio > 1.99 ? ink.gold : ink.green, 17],
			['red dashed circle: radius ‖A‖/2', ink.red, 13],
			['the ellipse always reaches it or beyond', ink.muted, 13],
		];
		lines.forEach(([str, col, f], k) => text(g, 640, 110 + k * 36, str, { 'font-size': f, fill: col }));
		out.textContent = `${worst <= 1 + 1e-9 ? '✓' : '✗'} all 900 sampled values lie inside the ellipse (largest (x/a)² + (y/b)² = ${worst.toFixed(6)})   ·   ‖A‖ ≤ 2·w(A) always, with equality only at d = 0`;
	}
	slider(fig.controls, 'eigenvalues ±d', { min: 0, max: 1, step: 0.01, value: d, format: (v) => v.toFixed(2) }, (v) => {
		d = v;
		draw();
	});
	slider(fig.controls, 'coupling c', { min: 0, max: 2, step: 0.01, value: c, format: (v) => v.toFixed(2) }, (v) => {
		c = v;
		draw();
	});
	button(fig.controls, 'New samples', () => {
		seed += 1;
		draw();
	});
	draw();
}
