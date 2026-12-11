import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { certificate, gramMatrix, hs2, kernelCos, rankTraceRHS, symEig, trace, windowCos, windowR, type Pt } from '../pair';
import { signChangeZeros, smoothN } from '../math';
import { frameThrottle, svgIn, whenNear } from '../plot';

// Figure 10: the 2026 inequality on a finite configuration. N points with mean
// spacing 1; some merged into double zeros, some pushed off the line in conjugate
// pairs. Lamzouri's bound 2N − Σ K(z − s)² against the true number of simple
// zeros on the line, and the Alpöge–Furman matrix with its rank–trace inequality.
const N = 40;

export function certificateFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 10',
		'The 2026 inequality on a configuration you can break',
		`Forty points with mean spacing 1 stand in for zeros (in units of mean spacing). Start from the actual zeros of ${tex`\zeta`} above ${tex`t = 1000`} or from an evenly spaced lattice, then merge neighbours into double zeros or push zeros off the line as conjugate pairs ${tex`x \pm i\delta`}. Lamzouri's Proposition 2.1 says that for any finite conjugation-invariant multiset ${tex`Z`}, the number of simple real points is at least ${tex`2|Z| - \sum_{z,s\in Z}K(z-s)^2`}, with ${tex`K`} the normalised Fourier transform of the window (Figure 9). The readout computes both sides. An off-line pair costs a lot because ${tex`K(\pm 2i\delta)^2`} grows like ${tex`\cosh`}; a double zero costs because it pairs with itself four times. The bars are the eigenvalues of the Alpöge–Furman matrix ${tex`\tilde G`} built from the same points with ${tex`d = 40`} modulated copies of the window: on-line zeros add rank-one positive pieces, off-line pairs add a piece with one positive and one negative eigenvalue (red bars are negative). Their Lemma 3.2 is checked with ${tex`P`} the part from simple on-line points and ${tex`Q`} the rest. For the zeros of ${tex`\zeta`}, the theorem replaces ${tex`\sum K^2`} by Montgomery's asymptotic ${tex`R(\psi)N`}; nothing in it needs to know where the points are.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const p1 = panel(grid, 'the configuration');
	const p2 = panel(grid, 'eigenvalues of G̃');
	const s1 = svgIn(p1, 440, 220, 'Configuration of points in the plane');
	const s2 = svgIn(p2, 440, 220, 'Eigenvalues of the Alpöge–Furman matrix');
	const out = readout(fig.controls);
	let base = 0, doubles = 0, pairs = 2, depth = 0.4, a = Math.SQRT2;
	let zetaPts: number[] | null = null;

	const basePoints = (): number[] => {
		if (base === 1) return Array.from({ length: N }, (_, i) => i + 0.5);
		if (!zetaPts) {
			const zs = signChangeZeros(1000, 1100).slice(0, N);
			const x0 = smoothN(zs[0]) - 0.5;
			zetaPts = zs.map((t) => smoothN(t) - x0);
		}
		return zetaPts;
	};

	const build = (): Pt[] => {
		const xs = basePoints();
		const pts: Pt[] = [];
		// spread the modifications evenly through the row
		const used = new Set<number>();
		const pick = (k: number, total: number) => Math.round(((k + 0.5) * N) / total);
		for (let k = 0; k < doubles; k++) {
			const i = Math.min(N - 2, pick(k, doubles + pairs) & ~1);
			if (used.has(i) || used.has(i + 1)) continue;
			used.add(i);
			used.add(i + 1);
			pts.push({ x: 0.5 * (xs[i] + xs[i + 1]), y: 0, m: 2 });
		}
		for (let k = 0; k < pairs; k++) {
			let i = Math.min(N - 2, pick(k + doubles, doubles + pairs) & ~1);
			while ((used.has(i) || used.has(i + 1)) && i < N - 2) i += 2;
			if (used.has(i) || used.has(i + 1)) continue;
			used.add(i);
			used.add(i + 1);
			pts.push({ x: 0.5 * (xs[i] + xs[i + 1]), y: depth, m: 1 });
		}
		xs.forEach((x, i) => {
			if (!used.has(i)) pts.push({ x, y: 0, m: 1 });
		});
		return pts;
	};

	const draw = (): void => {
		const Z = build();
		const K = kernelCos(a);
		const c = certificate(Z, K);
		// configuration plot
		s1.replaceChildren();
		const X = (x: number) => 20 + (x / N) * 400, Y = (y: number) => 110 - y * 70;
		el('line', { x1: 10, x2: 430, y1: 110, y2: 110, stroke: ink.muted }, s1);
		text(s1, 14, 20, 'horizontal: Re s = ½ · vertical: offset δ', { 'font-size': 10.5, fill: ink.muted });
		for (const p of Z) {
			const col = p.y !== 0 ? ink.red : p.m > 1 ? ink.blue : ink.gold;
			for (const sgn of p.y ? [1, -1] : [1]) el('circle', { cx: X(p.x), cy: Y(sgn * p.y), r: p.m > 1 ? 5.5 : 3.5, fill: col, 'fill-opacity': p.m > 1 ? 0.5 : 1, stroke: col }, s1);
		}
		text(s1, 14, 210, 'gold: simple · blue: double · red: off the line', { 'font-size': 10.5, fill: ink.muted });

		// AF matrix
		const { G, P1 } = gramMatrix(Z, windowCos(a), N, 120);
		const Q = G.map((r, i) => r.map((v, j) => v - P1[i][j]) as Float64Array);
		const ev = symEig(G);
		const evQ = symEig(Q);
		const bQ = evQ.filter((v) => v > 1e-9).length;
		const r = Z.filter((p) => p.y === 0 && p.m === 1).length;
		const rhs = rankTraceRHS(P1, Q, bQ);
		s2.replaceChildren();
		const top = Math.max(2, ...ev), bot = Math.min(-0.5, ...ev);
		const H = 180, y0 = 10 + (top / (top - bot)) * H;
		const bw = 400 / ev.length;
		ev.forEach((v, i) => {
			const h = (Math.abs(v) / (top - bot)) * H;
			el('rect', { x: 24 + i * bw, y: v >= 0 ? y0 - h : y0, width: bw - 1.5, height: Math.max(0.5, h), fill: v >= 0 ? ink.gold : ink.red }, s2);
		});
		el('line', { x1: 20, x2: 430, y1: y0, y2: y0, stroke: ink.muted }, s2);
		text(s2, 20, 212, `tr G̃ = ${trace(G).toFixed(2)},  ‖G̃‖²_HS = ${hs2(G).toFixed(2)},  ${ev.filter((v) => v < -1e-9).length} negative`, { 'font-size': 10.5, fill: ink.muted });

		const ok = c.bound <= c.simpleReal + 1e-9 && c.distinctBound <= c.distinct + 1e-9;
		out.innerHTML = `|Z| = ${c.N} with multiplicity; Σ K(z − s)² = ${c.energy.toFixed(3)} (${(c.energy / c.N).toFixed(3)} per point, against R(ψ) = ${windowR(windowCos(a)).toFixed(3)} for the zeros of ζ). Lamzouri: simple real ≥ 2|Z| − ΣK² = <b>${c.bound.toFixed(2)}</b>; true count <b>${c.simpleReal}</b>. Distinct ≥ (3|Z| − ΣK²)/2 = ${c.distinctBound.toFixed(2)}; true ${c.distinct}. ${ok ? '<span class="ok">Both bounds hold.</span>' : '<span class="bad">A bound fails.</span>'}<br>Rank–trace (AF Lemma 3.2): r = ${r} ≥ 2 tr P + 4 tr Q − 4b − ‖P + Q‖² = ${rhs.toFixed(2)} with b = n₊(Q) = ${bQ}. ${r >= rhs - 1e-6 ? '<span class="ok">Holds.</span>' : '<span class="bad">Fails.</span>'}`;
	};
	const later = frameThrottle(draw);
	select(fig.controls, 'Start from', ['zeros of ζ above t = 1000', 'evenly spaced lattice'], (i) => {
		base = i;
		later();
	});
	slider(fig.controls, 'double zeros', { min: 0, max: 8, step: 1, value: doubles, format: (v) => String(v) }, (v) => {
		doubles = v;
		later();
	});
	slider(fig.controls, 'off-line pairs', { min: 0, max: 8, step: 1, value: pairs, format: (v) => String(v) }, (v) => {
		pairs = v;
		later();
	});
	slider(fig.controls, 'depth δ', { min: 0.02, max: 1.2, step: 0.01, value: depth, format: (v) => v.toFixed(2) }, (v) => {
		depth = v;
		later();
	});
	slider(fig.controls, 'window a', { min: 0, max: 3, step: 0.01, value: a, format: (v) => v.toFixed(2) }, (v) => {
		a = v;
		later();
	});
	fig.controls.appendChild(out);
	whenNear(host, draw);
}
