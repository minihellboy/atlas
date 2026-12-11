import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { reduceTau, tauOf } from '../math';

const W = 1100, H = 440;

// Figure 1: one dimension down. ℂ*/α^ℤ is an annulus with its two boundary
// circles glued by z ↦ αz, an elliptic curve; in the coordinate ζ = log z/2πi
// it is ℂ/(ℤ + ℤτ).
export function annulusFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'One dimension down: a punctured plane divided by a dilation',
		`Left: the punctured plane ${tex`\mathbb{C}^*`} with the map ${tex`z \mapsto \alpha z`}. Every point has exactly one representative in the shaded annulus ${tex`1 \le |z| < |\alpha|`}, and the inner circle is glued to the outer one, with a twist by ${tex`\arg\alpha`}: each coloured dot on the inner circle is the same point as the dot of that colour on the outer circle, and the spirals are the paths ${tex`\alpha^s z`}. The result is a torus. Right: the same quotient in the coordinate ${tex`\zeta = \log z / 2\pi i`}, where going once around the origin is the period 1 and multiplying by ${tex`\alpha`} is the period ${tex`\tau`}. Every elliptic curve arises this way, from ${tex`\alpha = e^{-2\pi i\tau}`}. As ${tex`|\alpha| \to \infty`} the annulus grows without bound and the torus pinches: the degeneration at the cusp on the S⁶ page.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'An annulus glued to a torus, and its period lattice' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let modulus = 2.4, arg = 0.7;
	const HUES = [ink.gold, ink.green, ink.red, '#b48cf2', ink.blue, '#e89bd0'];

	function draw(): void {
		g.replaceChildren();
		const CX = 250, CY = 228, R = 190 / modulus; // outer radius fixed at 190
		el('circle', { cx: CX, cy: CY, r: 190, fill: 'rgba(111,179,242,0.10)', stroke: ink.blue, 'stroke-width': 2 }, g);
		el('circle', { cx: CX, cy: CY, r: R, fill: '#111117', stroke: ink.blue, 'stroke-width': 2 }, g);
		el('circle', { cx: CX, cy: CY, r: 2.5, fill: 'none', stroke: ink.muted }, g);
		text(g, CX + 6, CY + 14, '0', { 'font-size': 12 });
		HUES.forEach((color, k) => {
			const phi = (2 * Math.PI * k) / HUES.length + 0.3;
			let d = '';
			for (let i = 0; i <= 60; i++) {
				const s = i / 60, r = R * modulus ** s, a = phi + s * arg;
				d += `${i ? 'L' : 'M'}${(CX + r * Math.cos(a)).toFixed(1)},${(CY - r * Math.sin(a)).toFixed(1)}`;
			}
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.4, opacity: 0.7 }, g);
			el('circle', { cx: CX + R * Math.cos(phi), cy: CY - R * Math.sin(phi), r: 5.5, fill: color }, g);
			el('circle', { cx: CX + 190 * Math.cos(phi + arg), cy: CY - 190 * Math.sin(phi + arg), r: 5.5, fill: color }, g);
		});
		text(g, 30, 28, 'ℂ* / α^ℤ', { 'font-size': 15, fill: ink.text });

		const tau = tauOf([modulus * Math.cos(arg), modulus * Math.sin(arg)]);
		const red = reduceTau(tau);
		// scale the picture so the shortest lattice vector is about 36 px
		let shortest = Infinity;
		for (let m = -12; m <= 12; m++) for (let n = 0; n <= 60; n++) if (m || n) shortest = Math.min(shortest, Math.hypot(m + n * tau[0], n * tau[1]));
		const LX = 800, LY = 250, LS = 36 / shortest;
		const P = (m: number, n: number): [number, number] => [LX + LS * (m + n * tau[0]), LY - LS * n * tau[1]];
		el('clipPath', { id: 'hs-ann-clip' }, g).appendChild(el('rect', { x: 540, y: 40, width: 530, height: 380 }));
		const lat = el('g', { 'clip-path': 'url(#hs-ann-clip)' }, g);
		const [o, a, b, c] = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
		el('path', { d: `M${o}L${a}L${b}L${c}Z`, fill: 'rgba(111,179,242,0.10)', stroke: ink.blue, 'stroke-width': 1.6 }, lat);
		for (let n = -70; n <= 70; n++) {
			const shift = Math.round(-n * tau[0]);
			for (let m = shift - 14; m <= shift + 14; m++) {
				const [x, y] = P(m, n);
				if (x < 535 || x > 1075 || y < 35 || y > 425) continue;
				el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: m === 0 && n === 0 ? 4.5 : 3, fill: m === 0 && n === 0 ? ink.text : ink.muted }, lat);
			}
		}
		text(lat, a[0] + 8, a[1] + 16, '1', { 'font-size': 14, fill: ink.text });
		text(lat, c[0] + 8, c[1] - 8, 'τ', { 'font-size': 15, fill: ink.gold });
		el('circle', { cx: c[0], cy: c[1], r: 5, fill: ink.gold }, lat);
		text(g, 545, 28, 'ℂ / (ℤ + ℤτ),  ζ = log z / 2πi', { 'font-size': 15, fill: ink.text });
		const f = (z: number[]): string => `${z[0].toFixed(3)} ${z[1] < 0 ? '−' : '+'} ${Math.abs(z[1]).toFixed(3)} i`;
		out.textContent = `α = ${modulus.toFixed(2)}·e^{${arg.toFixed(2)} i}   τ = log(1/α)/2πi = ${f(tau)}   ·   in the modular fundamental domain: ${f(red)}`;
	}
	slider(fig.controls, '|α|', { min: 1.15, max: 8, step: 0.01, value: modulus, format: (v) => v.toFixed(2) }, (v) => {
		modulus = v;
		draw();
	});
	slider(fig.controls, 'arg α', { min: -3.14, max: 3.14, step: 0.01, value: arg, format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°` }, (v) => {
		arg = v;
		draw();
	});
	draw();
}
