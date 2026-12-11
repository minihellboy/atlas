import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { slider } from '../../figure';
import { panel, playback, select, studyFigure } from '../../study';
import { choiCrouzeix, eigHermitian, eigs, fromRows, gauss, hermitianPart, jordan, mulberry32, numericalAbscissa, randomGaussian, rangeOf, schur, shifted, sigmaMinTriangular, spectralAbscissa, type CMat } from '../math';
import { axesCross, C, chartAxes, drawEigs, drawRange, label, legend, line, num, planeView, pow10, powTicks, svgIn, TE_17_7, whenNear } from './common';

const PRESETS: { name: string; make: () => CMat }[] = [
	{ name: 'Trefethen–Embree (17.7)', make: TE_17_7 },
	{ name: '[[−1, 4], [0, −2]]', make: () => fromRows([[-1, 4], [0, -2]]) },
	{ name: '−I + Jordan, n = 4', make: () => shifted(jordan(4), -1) },
	{ name: 'Choi–Crouzeix Ξ₄ − 1/2', make: () => shifted(choiCrouzeix(4), -0.5) },
	{ name: 'Random, n = 6', make: () => shifted(randomGaussian(6, mulberry32(8)), -0.6) },
];

// Figure 3: Johnson's algorithm. Rotate, take the top eigenvector of the
// Hermitian part, and the Rayleigh quotient is a boundary point of W(A) with a
// supporting line. Right: the ε-pseudospectral abscissa minus ε, which runs from
// the spectral abscissa (ε → 0) to the numerical abscissa (ε → ∞).
export function rangeFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'The numerical range from supporting lines, and from very large pseudospectra',
		`Left: for each angle ${tex`\theta`} the largest eigenvalue ${tex`\lambda_{\max}`} of ${tex`H_\theta = \tfrac12(e^{i\theta}A + e^{-i\theta}A^*)`} is the support function of ${tex`W(A)`} in the direction ${tex`e^{-i\theta}`}: every point of ${tex`W(A)`} lies on one side of the dashed line, and the Rayleigh quotient ${tex`x^*Ax`} of a top eigenvector ${tex`x`} (white) lies on it. Sweeping ${tex`\theta`} traces the boundary (Johnson 1978). Grey dots are ${tex`x^*Ax`} for random unit vectors ${tex`x`}. Right: the ${tex`\varepsilon`}-pseudospectral abscissa ${tex`\alpha_\varepsilon(A) = \max\{\mathrm{Re}\,z : \sigma_{\min}(zI - A) \le \varepsilon\}`} minus ${tex`\varepsilon`}, computed by minimising ${tex`\sigma_{\min}`} along vertical lines. It rises from the spectral abscissa ${tex`\alpha(A)`} at small ${tex`\varepsilon`} to the numerical abscissa ${tex`\omega(A)`} at large ${tex`\varepsilon`} (Trefethen–Embree, Theorem 17.4): the spectrum is the limit of the pseudospectra as ${tex`\varepsilon \to 0`}, the numerical range is their limit as ${tex`\varepsilon \to \infty`}.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Supporting lines');
	const right = panel(grid, 'α_ε(A) − ε against ε');
	const S = 480;
	const BOX = { l: 44, t: 10, w: 426, h: 426 };
	const svgL = el('svg', { viewBox: `0 0 ${S} ${S - 26}`, role: 'img', 'aria-label': 'Numerical range traced by supporting lines' }, left);
	const W = 480, H = 380;
	const svgR = svgIn(right, W, H, 'Pseudospectral abscissa minus epsilon against epsilon');
	const out = document.createElement('p');
	out.className = 'cz-status';
	fig.body.appendChild(out);

	let A = PRESETS[0].make();
	let theta = 0.6;
	let range = rangeOf(A, 360);
	let ev = eigs(A);
	let cloud: number[] = [];
	let curve: [number, number][] = [];
	let omega = 0, alpha = 0;

	function prepare(): void {
		range = rangeOf(A, 360);
		ev = eigs(A);
		omega = numericalAbscissa(A);
		alpha = spectralAbscissa(ev);
		const rand = mulberry32(3);
		cloud = [];
		const n = A.n;
		for (let s = 0; s < 1500; s++) {
			const xr = Array.from({ length: n }, () => gauss(rand)), xi = Array.from({ length: n }, () => gauss(rand));
			const nn = Math.sqrt(xr.reduce((t, v, i) => t + v * v + xi[i] * xi[i], 0));
			let zr = 0, zi = 0;
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					const ar = A.re[i * n + j], ai = A.im[i * n + j];
					// conj(x_i) a_ij x_j
					const yr = ar * xr[j] - ai * xi[j], yi = ar * xi[j] + ai * xr[j];
					zr += xr[i] * yr + xi[i] * yi;
					zi += xr[i] * yi - xi[i] * yr;
				}
			cloud.push(zr / (nn * nn), zi / (nn * nn));
		}
		// α_ε − ε from g(x) = min_y σ_min(x + iy − A) for x to the right of the spectrum
		const sch = schur(A);
		const ys: number[] = [];
		let ymin = Infinity, ymax = -Infinity;
		for (let k = 0; k < range.b.count; k++) {
			ymin = Math.min(ymin, range.b.y[k]);
			ymax = Math.max(ymax, range.b.y[k]);
		}
		const span = Math.max(ymax - ymin, 1);
		for (let k = 0; k <= 160; k++) ys.push(ymin - 0.5 * span + (2 * span * k) / 160);
		const g = (x: number): number => {
			let best = Infinity, by = 0;
			for (const y of ys) {
				const v = sigmaMinTriangular(sch.t, x, y);
				if (v < best) {
					best = v;
					by = y;
				}
			}
			// golden-section refinement in y
			let a = by - (2 * span) / 160, b = by + (2 * span) / 160;
			const gr = (Math.sqrt(5) - 1) / 2;
			for (let it = 0; it < 30; it++) {
				const c = b - gr * (b - a), d = a + gr * (b - a);
				if (sigmaMinTriangular(sch.t, x, c) < sigmaMinTriangular(sch.t, x, d)) b = d;
				else a = c;
			}
			return Math.min(best, sigmaMinTriangular(sch.t, x, (a + b) / 2));
		};
		curve = [];
		let runMax = -Infinity;
		for (let k = 0; k <= 70; k++) {
			const x = alpha + 10 ** (-4 + (7.5 * k) / 70);
			const eps = g(x);
			runMax = Math.max(runMax, x - eps);
			curve.push([eps, runMax]);
		}
	}

	function drawLeft(): void {
		svgL.replaceChildren();
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		for (let k = 0; k < range.b.count; k++) {
			x0 = Math.min(x0, range.b.x[k]);
			x1 = Math.max(x1, range.b.x[k]);
			y0 = Math.min(y0, range.b.y[k]);
			y1 = Math.max(y1, range.b.y[k]);
		}
		const half = Math.max(x1 - x0, y1 - y0) * 0.62 + 0.1;
		const v = planeView(svgL, BOX, [(x0 + x1) / 2, (y0 + y1) / 2], half);
		axesCross(v);
		let d = '';
		for (let k = 0; k < cloud.length; k += 2) d += `M${v.X(cloud[k]).toFixed(1)},${v.Y(cloud[k + 1]).toFixed(1)}h0.01`;
		el('path', { d, stroke: C.muted, 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.45 }, v.g);
		// the part of the boundary traced so far: θ from 0 down to −θ (the sweep direction of the boundary)
		const count = range.b.count;
		const upto = Math.round((theta / (2 * Math.PI)) * count);
		drawRange(v, range.b, { fill: 'rgba(111, 179, 242, 0.06)', stroke: C.blue, 'stroke-opacity': 0.25, 'stroke-width': 1 });
		// boundary sample k has outward normal e^{2πik/count}; the current point has
		// normal e^{−iθ}, so the arc traced so far runs from index count − upto to count
		let traced = '';
		for (let j = 0; j <= upto && j <= count; j++) {
			const k = (count - j) % count;
			traced += `${j ? 'L' : 'M'}${v.X(range.b.x[k]).toFixed(1)},${v.Y(range.b.y[k]).toFixed(1)}`;
		}
		el('path', { d: traced, fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, v.g);
		drawEigs(v, ev.re, ev.im, 3.6);
		// supporting line for the current angle: outward normal e^{−iθ}
		const th = theta;
		const h = hermitianPart(A, th);
		const { values, v: vecs } = eigHermitian(h);
		const n = A.n;
		const lam = values[n - 1];
		let zr = 0, zi = 0;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const xr = vecs.re[i * n + n - 1], xi = -vecs.im[i * n + n - 1];
				const ar = A.re[i * n + j], ai = A.im[i * n + j];
				const yr = vecs.re[j * n + n - 1], yi = vecs.im[j * n + n - 1];
				const pr = ar * yr - ai * yi, pi = ar * yi + ai * yr;
				zr += xr * pr - xi * pi;
				zi += xr * pi + xi * pr;
			}
		const nx = Math.cos(th), ny = -Math.sin(th);
		const L = 3 * half;
		const px = lam * nx, py = lam * ny;
		el('line', { x1: v.X(px - L * ny), y1: v.Y(py + L * nx), x2: v.X(px + L * ny), y2: v.Y(py - L * nx), stroke: '#e4e4ee', 'stroke-width': 1.2, 'stroke-dasharray': '6 5' }, v.g);
		el('line', { x1: v.X(zr), y1: v.Y(zi), x2: v.X(zr + 0.18 * half * nx), y2: v.Y(zi + 0.18 * half * ny), stroke: C.gold, 'stroke-width': 1.6 }, v.g);
		el('circle', { cx: v.X(zr), cy: v.Y(zi), r: 5, fill: '#fff' }, v.g);
		label(v.g, BOX.l + 8, BOX.t + 18, `θ = ${num(theta, 2)}   λ_max(H_θ) = ${num(lam, 4)}`, 12, C.text);
		out.textContent = `x*Ax = ${num(zr, 4)} ${zi < 0 ? '−' : '+'} ${num(Math.abs(zi), 4)}i, and Re(e^(iθ)·x*Ax) = ${num(zr * Math.cos(th) - zi * Math.sin(th), 6)} equals λ_max = ${num(lam, 6)}   ·   ω(A) = λ_max(H₀) = ${num(omega, 4)}, α(A) = ${num(alpha, 4)}`;
	}

	function drawRight(): void {
		svgR.replaceChildren();
		const lo = Math.min(alpha, omega), hi = Math.max(alpha, omega);
		const pad = Math.max(0.15 * (hi - lo), 0.1);
		const yr: [number, number] = [lo - pad, hi + pad];
		const step = niceTick((yr[1] - yr[0]) / 5);
		const yt: number[] = [];
		for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1]; y += step) yt.push(Number(y.toFixed(10)));
		const c = chartAxes(svgR, { l: 52, t: 26, w: W - 72, h: H - 72 }, [1e-4, 1e4], yr, {
			xlog: true,
			xticks: powTicks(1e-4, 1e4, 2),
			yticks: yt,
			xfmt: pow10,
			xlabel: 'ε',
			ylabel: 'α_ε(A) − ε',
		});
		line(c, [[1e-4, omega], [1e4, omega]], { stroke: C.blue, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
		line(c, [[1e-4, alpha], [1e4, alpha]], { stroke: C.gold, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
		line(c, curve.filter(([e]) => e >= 1e-4 && e <= 1e4), { stroke: C.green, 'stroke-width': 2.2 });
		legend(svgR, W - 250, H - 150, [
			['α_ε(A) − ε, computed', C.green],
			[`ω(A) = ${num(omega, 3)}, numerical abscissa`, C.blue, '6 4'],
			[`α(A) = ${num(alpha, 3)}, spectral abscissa`, C.gold, '6 4'],
		]);
	}

	const niceTick = (raw: number): number => {
		const e = 10 ** Math.floor(Math.log10(raw));
		const m = raw / e;
		return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
	};

	select(fig.controls, 'matrix', PRESETS.map((p) => p.name), (i) => {
		A = PRESETS[i].make();
		prepare();
		drawLeft();
		drawRight();
	});
	const th = slider(fig.controls, 'θ', { min: 0, max: 6.28, step: 0.01, value: theta, format: (v) => v.toFixed(2) }, (v) => {
		theta = v;
		drawLeft();
	});
	playback(fig.controls, fig.root, (dt) => {
		theta = (theta + 0.6 * dt) % (2 * Math.PI);
		th.value = String(theta);
		(th.nextElementSibling as HTMLOutputElement).textContent = theta.toFixed(2);
		drawLeft();
	});
	whenNear(fig.root, () => {
		prepare();
		drawLeft();
		drawRight();
	});
}
