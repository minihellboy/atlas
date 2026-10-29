import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { big, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 430;
const L = { cx: 200, cy: 215, s: 25, n: 7 }; // lattice panel: a, b ∈ [−7, 7]
const U = { cx: 610, cy: 215, r: 165 }; // unit circle panel
const TOUR: [number, number][] = [[2, 1], [3, 2], [4, 1], [1, 2], [5, 2], [3, 1], [4, 3], [5, 4], [6, 1], [1, 1], [2, 3], [6, 5]];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

// Figure 2: dividing a Gaussian integer by its conjugate. u = α/ᾱ = α²/N(α) has
// |u| = 1 exactly, and its coordinates are a Pythagorean triple over N(α).
export function gaussianFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'Dividing by the conjugate puts a number on the unit circle',
		`Left: the Gaussian integers ${tex`\Z[i]`}. Pick ${tex`\alpha = a + bi`} (click a point); its conjugate ${tex`\bar\alpha = a - bi`} is its mirror image. Right: ${tex`u = \alpha/\bar\alpha = \alpha^2/(a^2 + b^2)`}. Its angle is twice the angle of ${tex`\alpha`} and its length is exactly 1, because ${tex`|\alpha| = |\bar\alpha|`}. Writing it out gives a Pythagorean triple: ${tex`(a^2 - b^2)^2 + (2ab)^2 = (a^2 + b^2)^2`}. The faint dots are every ${tex`u`} with ${tex`a^2 + b^2`} up to the slider value; they fill the circle densely, yet only the eight-pointed star of ${tex`\pm 1, \pm i`} is made of algebraic integers. Unit-modulus numbers need denominators, and the denominators are where the counting will happen.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);

	// --- lattice panel
	const lat = el('g', {}, svg);
	const X = (a: number): number => L.cx + a * L.s;
	const Y = (b: number): number => L.cy - b * L.s;
	el('line', { x1: X(-L.n) - 8, x2: X(L.n) + 8, y1: L.cy, y2: L.cy, stroke: C.axis }, lat);
	el('line', { y1: Y(-L.n) + 8, y2: Y(L.n) - 8, x1: L.cx, x2: L.cx, stroke: C.axis }, lat);
	label(svg, X(-L.n) - 8, 20, 'the Gaussian integers a + bi', 12, C.text, serif);
	label(lat, X(L.n) + 4, L.cy - 6, 'Re', 10, C.dim);
	label(lat, L.cx + 6, Y(L.n) - 2, 'Im', 10, C.dim);
	const vecs = el('g', {}, svg);
	const dots = el('g', {}, svg);
	for (let a = -L.n; a <= L.n; a++)
		for (let b = -L.n; b <= L.n; b++) {
			el('circle', { cx: X(a), cy: Y(b), r: 2.2, fill: '#6a6a7a' }, dots);
			const hit = el('circle', { cx: X(a), cy: Y(b), r: 10, fill: 'transparent' }, dots);
			hit.style.cursor = 'pointer';
			hit.addEventListener('click', () => {
				if (a === 0 && b === 0) return;
				pick(a, b, true);
			});
		}

	// --- unit circle panel
	const ug = el('g', {}, svg);
	label(svg, U.cx - U.r, 20, 'u = α / ᾱ on the unit circle', 12, C.text, serif);
	el('circle', { cx: U.cx, cy: U.cy, r: U.r, fill: 'none', stroke: '#3a3a48', 'stroke-width': 1.2 }, ug);
	el('line', { x1: U.cx - U.r - 14, x2: U.cx + U.r + 14, y1: U.cy, y2: U.cy, stroke: C.grid }, ug);
	el('line', { y1: U.cy - U.r - 14, y2: U.cy + U.r + 14, x1: U.cx, x2: U.cx, stroke: C.grid }, ug);
	const cloud = el('g', {}, svg);
	const arcs = el('g', {}, svg);
	const hiG = el('g', {}, svg);

	const info = Array.from({ length: 9 }, (_, i) => label(svg, 818, 70 + i * 24, '', i === 4 ? 13 : 12, i === 4 ? C.eq : C.text));

	let a = 2, b = 1, maxN = 200, tour = true, phase = 0, ti = 0;

	function drawCloud(): void {
		cloud.replaceChildren();
		const seen = new Set<string>();
		for (let p = 1; p * p <= maxN; p++)
			for (let q = -p; q <= p; q++) {
				const N = p * p + q * q;
				if (N > maxN || gcd(p, q) !== 1) continue;
				const x = (p * p - q * q) / N, y = (2 * p * q) / N;
				for (const [s, t] of [[x, y], [-x, -y], [-y, x], [y, -x]]) {
					const kk = `${s.toFixed(9)},${t.toFixed(9)}`;
					if (seen.has(kk)) continue;
					seen.add(kk);
					el('circle', { cx: U.cx + s * U.r, cy: U.cy - t * U.r, r: 1.6, fill: '#6fb3f2', 'fill-opacity': 0.45 }, cloud);
				}
			}
		for (const [s, t] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) el('circle', { cx: U.cx + s * U.r, cy: U.cy - t * U.r, r: 4, fill: 'none', stroke: C.green, 'stroke-width': 1.5 }, cloud);
		out.textContent = `${big(seen.size)} points u with a² + b² ≤ ${maxN}; 4 of them (green) are algebraic integers`;
	}

	function pick(na: number, nb: number, user = false): void {
		a = na;
		b = nb;
		phase = 0;
		if (user && tour) toggle.click();
		draw();
	}

	function draw(): void {
		vecs.replaceChildren();
		const arrow = (x: number, y: number, col: string): void => {
			el('line', { x1: L.cx, y1: L.cy, x2: X(x), y2: Y(y), stroke: col, 'stroke-width': 2.2 }, vecs);
			el('circle', { cx: X(x), cy: Y(y), r: 5, fill: col }, vecs);
		};
		arrow(a, -b, C.blue);
		arrow(a, b, C.accent);
		label(vecs, X(a) + 8, Y(b) - 6, 'α', 14, C.accent, serif);
		label(vecs, X(a) + 8, Y(-b) + 16, 'ᾱ', 14, C.blue, serif);

		const N = a * a + b * b, re = a * a - b * b, im = 2 * a * b;
		const th = Math.atan2(b, a);
		const thu = 2 * th;
		// Arcs: arg α on a small circle, arg u = 2 arg α on the unit circle, growing with phase
		arcs.replaceChildren();
		const f = Math.min(1, phase);
		const arc = (r: number, t1: number, col: string, w: number): void => {
			const n = 48, pts: string[] = [];
			for (let i = 0; i <= n; i++) {
				const t = (t1 * i) / n;
				pts.push(`${i ? 'L' : 'M'}${(U.cx + r * Math.cos(t)).toFixed(1)} ${(U.cy - r * Math.sin(t)).toFixed(1)}`);
			}
			el('path', { d: pts.join(''), fill: 'none', stroke: col, 'stroke-width': w }, arcs);
		};
		arc(38, th, C.accent, 1.5);
		arc(U.r, thu * f, C.accent, 3);
		label(arcs, U.cx + 46 * Math.cos(th / 2), U.cy - 46 * Math.sin(th / 2) + 4, 'θ', 12, C.accent, serif);

		hiG.replaceChildren();
		const ux = U.cx + U.r * Math.cos(thu * f), uy = U.cy - U.r * Math.sin(thu * f);
		el('line', { x1: U.cx, y1: U.cy, x2: ux, y2: uy, stroke: C.accent, 'stroke-opacity': 0.6 }, hiG);
		el('line', { x1: U.cx, y1: U.cy, x2: U.cx + U.r * (re / N), y2: U.cy - U.r * (-im / N), stroke: C.blue, 'stroke-opacity': 0.35, 'stroke-dasharray': '3 3' }, hiG);
		el('circle', { cx: U.cx + U.r * (re / N), cy: U.cy + U.r * (im / N), r: 5, fill: 'none', stroke: C.blue, 'stroke-width': 1.5 }, hiG);
		el('circle', { cx: ux, cy: uy, r: 6, fill: C.accent }, hiG);
		label(hiG, ux + 10 * Math.cos(thu), uy - 10 * Math.sin(thu) + 4, f >= 1 ? 'u' : '', 14, C.accent, { ...serif, 'text-anchor': Math.cos(thu) < 0 ? 'end' : 'start' });
		label(hiG, U.cx + (U.r + 12) * (re / N), U.cy + (U.r + 12) * (im / N) + 4, 'ū', 13, C.blue, { ...serif, 'text-anchor': re < 0 ? 'end' : 'start' });

		const z = (x: number, y: number): string => `${x}${y < 0 ? ' − ' : ' + '}${Math.abs(y) === 1 ? '' : Math.abs(y)}i`;
		info[0].textContent = `α = ${z(a, b)},  ᾱ = ${z(a, -b)}`;
		info[1].textContent = `N(α) = α·ᾱ = ${a}² + ${b}² = ${N}`;
		info[2].textContent = `α² = ${z(re, im)}`;
		info[3].textContent = `u = α/ᾱ = α²/N(α) = (${z(re, im)}) / ${N}`;
		info[4].textContent = `${re}² + ${im}² = ${N}²   (${re * re} + ${im * im} = ${N * N})`;
		info[5].textContent = `arg u = 2θ = ${((thu * 180) / Math.PI).toFixed(2)}°,  |u| = 1 exactly`;
		info[6].textContent = gcd(a, b) === 1 ? `denominator ${N}: u is not an` : `gcd(a, b) = ${gcd(a, b)}: the same u`;
		info[7].textContent = gcd(a, b) === 1 ? 'algebraic integer' : 'as a smaller α';
		info[8].textContent = 'ū = 1/u: the other embedding';
		for (const i of [6, 7, 8]) info[i].setAttribute('fill', C.muted);
	}

	const toggle = button(fig.controls, 'Pause tour', (bt) => {
		tour = !tour;
		bt.textContent = tour ? 'Pause tour' : 'Resume tour';
	});
	slider(fig.controls, 'points with a² + b² ≤', { min: 25, max: 2000, step: 25, value: maxN, format: (v) => String(v) }, (v) => {
		maxN = v;
		drawCloud();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	drawCloud();
	draw();

	whenVisible(svg, (_t, dt) => {
		if (phase < 1) {
			phase = Math.min(1, phase + dt * 0.9);
			draw();
		} else if (tour) {
			phase += dt * 0.9;
			if (phase > 3.2) {
				ti = (ti + 1) % TOUR.length;
				pick(...TOUR[ti]);
			}
		}
	});
}
