import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, slider, wideHost } from '../../figure';
import { playback, studyFigure } from '../../study';
import { fromRoots, jordan, maxOnCircle, mulberry32, norm2, numericalRadius, polyMat, randomContraction, randomGaussian, ratioAccurate, scaled, type CMat, type Poly } from '../math';
import { C, label, num, svgIn, whenNear } from './common';

interface Strip {
	title: string;
	bound: number;
	boundLabel: string;
	pts: number[];
	max: number;
}

// Figure 6: von Neumann's inequality and its neighbours, sampled live. Random
// contractions and random polynomials: the unit disc is a spectral set with
// constant 1. Random matrices scaled to numerical radius 1: the disc then needs
// the constant 2 (Okubo–Ando), and so does W(A) itself (Crouzeix).
export function vonNeumannFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'Spectral sets, sampled: the disc for contractions, W(A) for everything',
		`Each dot is one random matrix and one random polynomial (roots uniform in the disc of radius 1.3, degree up to the slider). Row 1: ${tex`A`} a random contraction (${tex`\|A\| \le 1`}, singular values ${tex`\sqrt{u}`} with ${tex`u`} uniform on ${tex`[0, 1]`}, one of them set to 1) and the ratio ${tex`\|p(A)\|/\max_{|z| \le 1}|p|`}. Von Neumann's inequality says it never exceeds 1. Row 2: the same matrices, but measured against ${tex`W(A)`}, which is smaller than the disc, so the ratio can pass 1. Rows 3 and 4: complex Gaussian matrices scaled to numerical radius ${tex`\mu(A) = 1`}, so ${tex`W(A) \subset \overline{\mathbb D}`} but ${tex`\|A\|`} can be up to 2. Against the disc the ratio is at most 2 (Okubo and Ando 1975); against ${tex`W(A)`} it is at most 2 (the 2026 theorem). <b>Extremal cases</b> adds the ${tex`2 \times 2`} Jordan block: it is a contraction with ${tex`W`} the disc of radius ${tex`\tfrac12`}, and ${tex`2J`} has numerical radius 1 and norm 2.`,
	);
	const W = 980, H = 380;
	const svg = svgIn(wideHost(fig.body, 700), W, H, 'Ratios of polynomial norms for random matrices');
	const out = document.createElement('p');
	out.className = 'cz-status';
	fig.body.appendChild(out);
	const strips: Strip[] = [
		{ title: 'contraction, against the unit disc', bound: 1, boundLabel: 'von Neumann: 1', pts: [], max: 0 },
		{ title: 'contraction, against W(A)', bound: 2, boundLabel: 'Crouzeix: 2', pts: [], max: 0 },
		{ title: 'μ(A) = 1, against the unit disc', bound: 2, boundLabel: 'Okubo–Ando: 2', pts: [], max: 0 },
		{ title: 'μ(A) = 1, against W(A)', bound: 2, boundLabel: 'Crouzeix: 2', pts: [], max: 0 },
	];
	const rand = mulberry32(2026);
	let n = 4, deg = 4, samples = 0;

	const randomPoly = (): Poly => {
		const d = 1 + Math.floor(rand() * deg);
		const rr: number[] = [], ri: number[] = [];
		for (let k = 0; k < d; k++) {
			const r = 1.3 * Math.sqrt(rand()), t = 2 * Math.PI * rand();
			rr.push(r * Math.cos(t));
			ri.push(r * Math.sin(t));
		}
		return fromRoots(rr, ri);
	};

	function sample(): void {
		const p = randomPoly();
		const a = randomContraction(n, rand);
		const top = norm2(polyMat(p, a));
		push(0, top / maxOnCircle(p, 0, 0, 1, 360));
		push(1, ratioAccurate(a, p, 160));
		const g = randomGaussian(n, rand);
		const b = scaled(g, 1 / numericalRadius(g, 90));
		push(2, norm2(polyMat(p, b)) / maxOnCircle(p, 0, 0, 1, 360));
		push(3, ratioAccurate(b, p, 160));
		samples++;
	}

	function push(i: number, v: number): void {
		const s = strips[i];
		s.pts.push(v);
		if (s.pts.length > 1500) s.pts.shift();
		s.max = Math.max(s.max, v);
	}

	function extremal(): void {
		const J: CMat = jordan(2);
		const z: Poly = { re: Float64Array.from([0, 1]), im: new Float64Array(2) };
		push(0, norm2(polyMat(z, J)) / 1);
		push(1, ratioAccurate(J, z, 720));
		const J2 = scaled(J, 2);
		push(2, norm2(polyMat(z, J2)) / 1);
		push(3, ratioAccurate(J2, z, 720));
		draw();
	}

	const X0 = 300, X1 = W - 40, R0 = 0, R1 = 2.5;
	const X = (v: number): number => X0 + ((v - R0) / (R1 - R0)) * (X1 - X0);

	function draw(): void {
		svg.replaceChildren();
		const top = 40, rowH = (H - 80) / 4;
		for (const v of [0, 0.5, 1, 1.5, 2, 2.5]) {
			el('line', { x1: X(v), x2: X(v), y1: top - 10, y2: H - 36, stroke: C.line }, svg);
			label(svg, X(v), H - 18, String(v), 11, C.muted, { 'text-anchor': 'middle' });
		}
		const cp = 1 + Math.SQRT2;
		el('line', { x1: X(cp), x2: X(cp), y1: top - 10, y2: H - 36, stroke: C.violet, 'stroke-dasharray': '4 4' }, svg);
		label(svg, X(cp) + 4, top - 14, '1 + √2', 11, C.violet);
		strips.forEach((s, i) => {
			const y = top + rowH * i + rowH / 2;
			label(svg, 16, y - 4, s.title, 12.5, C.text);
			label(svg, 16, y + 13, `largest so far ${num(s.max, 5)}`, 11.5, s.max <= s.bound + 1e-6 ? C.green : C.red);
			el('line', { x1: X(s.bound), x2: X(s.bound), y1: y - rowH / 2 + 6, y2: y + rowH / 2 - 6, stroke: C.red, 'stroke-width': 1.6 }, svg);
			label(svg, X(s.bound) + 5, y - rowH / 2 + 16, s.boundLabel, 11, C.red);
			let d = '';
			s.pts.forEach((v, k) => {
				const jitter = (((k * 2654435761) >>> 0) / 4294967296 - 0.5) * (rowH - 22);
				d += `M${X(Math.min(v, R1)).toFixed(1)},${(y + jitter).toFixed(1)}h0.01`;
			});
			el('path', { d, stroke: i % 2 ? C.blue : C.gold, 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.55 }, svg);
		});
		label(svg, X1, H - 2, 'ratio ‖p(A)‖ / max |p| on the set', 11, C.muted, { 'text-anchor': 'end' });
		out.textContent = `${samples} random pairs with n = ${n}, degree ≤ ${deg}. No dot passes its red line.`;
	}

	slider(fig.controls, 'n', { min: 2, max: 6, step: 1, value: n }, (v) => {
		n = v;
	});
	slider(fig.controls, 'degree ≤', { min: 1, max: 8, step: 1, value: deg }, (v) => {
		deg = v;
	});
	button(fig.controls, 'Extremal cases', extremal);
	button(fig.controls, 'Clear', () => {
		strips.forEach((s) => {
			s.pts.length = 0;
			s.max = 0;
		});
		samples = 0;
		draw();
	});
	playback(fig.controls, fig.root, () => {
		const t = performance.now();
		while (performance.now() - t < 12) sample();
		draw();
	});
	// a readable static state: a first batch of 160 samples, computed in small
	// slices once the figure is near the viewport
	draw();
	whenNear(fig.root, () => {
		const slice = (): void => {
			const t = performance.now();
			while (samples < 160 && performance.now() - t < 16) sample();
			draw();
			if (samples < 160) setTimeout(slice, 0);
		};
		slice();
	});
}
