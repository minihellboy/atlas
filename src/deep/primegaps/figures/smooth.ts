import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { dickman, dickmanTable, largestPrimeFactors, primesUpTo, rankinBest } from '../math';
import { axes, curve, fmtInt, legend, polyline, pow10, svgIn } from '../plot';

// Figure 5. Left: smooth numbers are rare. Ψ(X, X^{1/u})/X counted for
// X = 10⁶, against Dickman's ρ(u) and Rankin's upper bound. Right: Rankin's
// trade-off. Classes 0 mod p for p ≤ w and z < p ≤ x/2 leave the primes in
// (x/2, y] and the smooth numbers; uniformly random classes for w < p ≤ z
// leave a fraction ∏(1 − 1/p) of them on average; the primes in (x/2, x]
// can each remove one. The argument certifies Y(x) ≥ y wherever the
// expected count is at most the number of those primes.
export function smoothFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Rankin’s trick: let the smooth numbers do the work',
		`Left: the proportion of ${tex`n \le X = 10^6`} whose prime factors are all at most ${tex`X^{1/u}`}, counted with a largest-prime-factor sieve (gold), against Dickman's ${tex`\rho(u)`} (solved numerically from ${tex`u\rho'(u) = -\rho(u-1)`}) and Rankin's bound ${tex`\Psi(X, y) \le X^\sigma \prod_{p \le y} (1 - p^{-\sigma})^{-1}`} at the best ${tex`\sigma`} (blue). Dickman's theorem ${tex`\Psi(X, X^{1/u}) \sim X\rho(u)`}, with ${tex`\rho(u) = u^{-(1+o(1))u}`}, is for fixed ${tex`u`} as ${tex`X \to \infty`}; at ${tex`X = 10^6`} and ${tex`u \ge 4`} the bound ${tex`X^{1/u} \le 31`} is so small that the counts sit well above it. Right: Rankin's construction on ${tex`[1, y]`} with real counts. Classes ${tex`0 \bmod p`} for ${tex`p \le w`} and for ${tex`z < p \le x/2`} leave only the primes in ${tex`(x/2, y]`} and the numbers whose prime factors all lie in ${tex`(w, z]`} (when ${tex`y < wx/2`}; otherwise also a few products with a factor above ${tex`x/2`}). Uniformly random classes for ${tex`w < p \le z`} keep each survivor with probability exactly ${tex`\prod_{w < p \le z} (1 - 1/p)`}, so some choice does at least that well. The primes in ${tex`(x/2, x]`} then remove one survivor each. Where the expected count (white) is below that budget (green), the argument proves ${tex`Y(x) \ge y`}. Small ${tex`z`} kills the smooth numbers but leaves the large primes nearly untouched; large ${tex`z`} does the reverse. At computable sizes the gain is a constant factor (the best these sliders reach is ${tex`Y(10^6) \ge 2\cdot 10^6`}, against the trivial ${tex`x`}), and the best ${tex`w`} is 2: the iterated logarithms that make the method win are still below 1 here.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Smooth numbers are rare');
	const right = panel(grid, 'Rankin’s balance');
	const W = 520, H = 340;
	const svgL = svgIn(left, W, H, 'Proportion of smooth numbers against u');
	const svgR = svgIn(right, W, H, 'Survivors of the Erdős–Rankin sieve against z');
	const ctlL = document.createElement('div');
	ctlL.className = 'controls pg-inner';
	left.appendChild(ctlL);
	const outL = readout(ctlL);
	const ctlR = document.createElement('div');
	ctlR.className = 'controls pg-inner';
	right.appendChild(ctlR);

	// --- left -------------------------------------------------------------------
	const X = 1_000_000;
	const lpf = largestPrimeFactors(X);
	const cum = new Uint32Array(X + 1);
	for (let n = 1; n <= X; n++) cum[lpf[n]]++;
	for (let v = 1; v <= X; v++) cum[v] += cum[v - 1];
	const psiX = (y: number): number => cum[Math.min(X, Math.floor(y))];
	const primesX = primesUpTo(X);
	const rho = dickmanTable(8);
	const rankinPts: [number, number][] = [];
	for (let v = 1; v <= 7.001; v += 0.25) rankinPts.push([v, rankinBest(X, X ** (1 / v), primesX).bound / X]);
	let u = 3;

	function drawLeft(): void {
		svgL.replaceChildren();
		const a = axes(svgL, { l: 52, t: 24, w: W - 72, h: H - 70 }, [1, 7], [1e-6, 1], {
			ylog: true,
			xticks: [1, 2, 3, 4, 5, 6, 7],
			yticks: [1e-6, 1e-4, 1e-2, 1],
			yfmt: (v) => (v === 1 ? '1' : pow10(v)),
			xlabel: 'u',
			ylabel: 'Ψ(X, X^(1/u)) / X',
		});
		curve(a, (v) => dickman(v, rho), 1, 7, { stroke: ink.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
		polyline(a, rankinPts, { stroke: ink.blue, 'stroke-width': 1.5 });
		for (let v = 1; v <= 7.001; v += 0.25) {
			const f = psiX(X ** (1 / v)) / X;
			if (f > 0) el('circle', { cx: a.X(v), cy: a.Y(f), r: 3, fill: ink.gold }, a.g);
		}
		el('line', { x1: a.X(u), x2: a.X(u), y1: a.box.t, y2: a.box.t + a.box.h, stroke: ink.text, 'stroke-opacity': 0.4 }, a.g);
		legend(svgL, W - 200, 50, [
			['Ψ counted', ink.gold],
			['X ρ(u) (Dickman)', ink.muted, '5 4'],
			['Rankin’s bound', ink.blue],
		]);
		const y = X ** (1 / u);
		const rb = rankinBest(X, y, primesX);
		outL.textContent = `u = ${u.toFixed(2)}, y = X^(1/u) = ${fmtInt(Math.floor(y))}: Ψ(X, y) = ${fmtInt(psiX(y))}; X ρ(u) = ${fmtInt(Math.round(X * dickman(u, rho)))}; Rankin's bound ${fmtInt(Math.round(rb.bound))} at σ = ${rb.sigma.toFixed(3)}.`;
	}
	slider(ctlL, 'u', { min: 1, max: 7, step: 0.05, value: u, format: (v) => v.toFixed(2) }, (v) => {
		u = v;
		drawLeft();
	});
	ctlL.appendChild(outL);

	// --- right ------------------------------------------------------------------
	const XS = [1e4, 1e5, 1e6];
	const WS = [2, 3, 5, 7, 11, 13];
	let x = 1e5, kappa = 1.5, w = 2;
	let data: { zs: number[]; total: number[]; expected: number[]; large: number; budget: number } | null = null;
	const outR = readout(ctlR);

	function compute(): void {
		const y = Math.floor(kappa * x);
		const half = x / 2;
		// smallest prime factor table up to y
		const spf = new Uint32Array(y + 1);
		for (let p = 2; p <= y; p++) {
			if (spf[p]) continue;
			for (let m = p; m <= y; m += p) if (!spf[m]) spf[m] = p;
		}
		// g(n) = largest prime factor of n that is ≤ x/2 (0 if none), for n with spf(n) > w
		const hist = new Uint32Array(Math.floor(half) + 1);
		let large = 0, none = 0;
		for (let n = 1; n <= y; n++) {
			if (n > 1 && spf[n] <= w) continue;
			let m = n, g = 0;
			while (m > 1) {
				const p = spf[m];
				if (p <= half) g = p;
				m = Math.floor(m / p);
			}
			if (g === 0) {
				none++;
				if (n > 1 && spf[n] === n) large++;
			} else hist[g]++;
		}
		const primes = primesUpTo(Math.floor(half));
		const zs: number[] = [], total: number[] = [], expected: number[] = [];
		let acc = none, prod = 1;
		for (const p of primes) {
			if (p <= w) continue;
			acc += hist[p];
			prod *= 1 - 1 / p;
			zs.push(p);
			total.push(acc);
			expected.push(acc * prod);
		}
		const budget = primesUpTo(x).filter((p) => p > half).length;
		data = { zs, total, expected, large, budget };
	}

	function drawRight(): void {
		if (!data) compute();
		const d = data!;
		svgR.replaceChildren();
		const y = Math.floor(kappa * x);
		const ymax = 10 ** Math.ceil(Math.log10(Math.max(...d.total) * 1.1));
		const a = axes(svgR, { l: 56, t: 24, w: W - 76, h: H - 70 }, [w + 1, x / 2], [Math.max(1, d.budget / 100), ymax], {
			xlog: true,
			ylog: true,
			xticks: [10, 100, 1e3, 1e4, 1e5].filter((v) => v > w && v <= x / 2),
			yticks: [1e1, 1e2, 1e3, 1e4, 1e5, 1e6, 1e7].filter((v) => v >= d.budget / 100 && v <= ymax),
			xfmt: pow10,
			yfmt: pow10,
			xlabel: 'z',
			ylabel: 'survivors in [1, y]',
		});
		const pts = (arr: number[]): [number, number][] => d.zs.map((z, i) => [z, arr[i]]);
		polyline(a, pts(d.total), { stroke: ink.gold, 'stroke-width': 1.6 });
		polyline(a, d.zs.map((z) => [z, d.large]), { stroke: ink.blue, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' });
		polyline(a, pts(d.expected), { stroke: ink.text, 'stroke-width': 2 });
		polyline(a, [[w + 1, d.budget], [x / 2, d.budget]], { stroke: ink.green, 'stroke-width': 1.6 });
		// best z
		let bi = 0;
		d.expected.forEach((v, i) => { if (v < d.expected[bi]) bi = i; });
		el('circle', { cx: a.X(d.zs[bi]), cy: a.Y(d.expected[bi]), r: 4, fill: d.expected[bi] <= d.budget ? ink.green : ink.red }, a.g);
		legend(svgR, 70, H - 128, [
			['after zeros: all survivors', ink.gold],
			['  of which primes in (x/2, y]', ink.blue, '4 3'],
			['expected after random (w, z]', ink.text],
			['budget: primes in (x/2, x]', ink.green],
		], 11);
		text(svgR, W - 16, H - 52, `y = ${fmtInt(y)}`, { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
		const ok = d.expected[bi] <= d.budget;
		outR.textContent = `x = ${fmtInt(x)}, y = ${kappa}x, w = ${w}. Best z = ${fmtInt(d.zs[bi])}: ${fmtInt(d.total[bi])} survive the zeros (${fmtInt(d.large)} large primes), ${fmtInt(Math.round(d.expected[bi]))} expected after the random classes, budget ${fmtInt(d.budget)}. ${ok ? `The argument proves Y(${fmtInt(x)}) ≥ ${fmtInt(y)}.` : 'Not enough: the argument fails at this y.'}`;
	}

	select(ctlR, 'x', XS.map((v) => `x = ${pow10(v)}`), (i) => {
		x = XS[i];
		data = null;
		drawRight();
	}).selectedIndex = 1;
	select(ctlR, 'w', WS.map(String), (i) => {
		w = WS[i];
		data = null;
		drawRight();
	}).selectedIndex = 0;
	slider(ctlR, 'y / x', { min: 1, max: 3, step: 0.25, value: kappa, format: (v) => v.toFixed(2) }, (v) => {
		kappa = v;
		data = null;
		drawRight();
	});
	ctlR.appendChild(outR);
	fig.controls.style.display = 'none';
	drawLeft();
	drawRight();
}
