import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { Lattice, plaq2D, Series, sigma2D } from '../math';
import { curvePath, errPoint, legend, plaqColor, plotFrame } from './draw';

const W = 1100, H = 480;
const L = 32;
const RMAX = 6;
const THERM = 30;

// All R × T Wilson loops (R along x, T along y, 1 ≤ R, T ≤ RMAX) averaged
// over every base site, via tables of straight-line products. Returns
// w[(R−1)·RMAX + (T−1)].
export function measureLoops(lat: Lattice, rmax: number): Float64Array {
	const V = lat.V, u = lat.u;
	const lx = new Float64Array(V * rmax * 4), ly = new Float64Array(V * rmax * 4);
	for (const [tab, m] of [[lx, 0], [ly, 1]] as [Float64Array, number][])
		for (let s = 0; s < V; s++) {
			let x = s;
			let p0 = 1, p1 = 0, p2 = 0, p3 = 0;
			for (let k = 0; k < rmax; k++) {
				const o = (x * 2 + m) * 4;
				const b0 = u[o], b1 = u[o + 1], b2 = u[o + 2], b3 = u[o + 3];
				const n0 = p0 * b0 - p1 * b1 - p2 * b2 - p3 * b3;
				const n1 = p0 * b1 + p1 * b0 + p2 * b3 - p3 * b2;
				const n2 = p0 * b2 - p1 * b3 + p2 * b0 + p3 * b1;
				const n3 = p0 * b3 + p1 * b2 - p2 * b1 + p3 * b0;
				p0 = n0, p1 = n1, p2 = n2, p3 = n3;
				tab.set([p0, p1, p2, p3], (s * rmax + k) * 4);
				x = lat.up(x, m);
			}
		}
	const shift = (s: number, m: number, k: number): number => lat.siteOffset(s, m, k);
	const out = new Float64Array(rmax * rmax);
	for (let s = 0; s < V; s++)
		for (let R = 1; R <= rmax; R++) {
			const sR = shift(s, 0, R);
			const oa = (s * rmax + R - 1) * 4;
			const a0 = lx[oa], a1 = lx[oa + 1], a2 = lx[oa + 2], a3 = lx[oa + 3];
			for (let T = 1; T <= rmax; T++) {
				const ob = (sR * rmax + T - 1) * 4;
				const b0 = ly[ob], b1 = ly[ob + 1], b2 = ly[ob + 2], b3 = ly[ob + 3];
				// p = a b
				const p0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
				const p1 = a0 * b1 + a1 * b0 + a2 * b3 - a3 * b2;
				const p2 = a0 * b2 - a1 * b3 + a2 * b0 + a3 * b1;
				const p3 = a0 * b3 + a1 * b2 - a2 * b1 + a3 * b0;
				// q = p c̄ with c the top edge (from s + Tŷ along x)
				const oc = (shift(s, 1, T) * rmax + R - 1) * 4;
				const c0 = lx[oc], c1 = -lx[oc + 1], c2 = -lx[oc + 2], c3 = -lx[oc + 3];
				const q0 = p0 * c0 - p1 * c1 - p2 * c2 - p3 * c3;
				const q1 = p0 * c1 + p1 * c0 + p2 * c3 - p3 * c2;
				const q2 = p0 * c2 - p1 * c3 + p2 * c0 + p3 * c1;
				const q3 = p0 * c3 + p1 * c2 - p2 * c1 + p3 * c0;
				// Re(q d̄) = q · d with d the left edge (from s along y)
				const od = (s * rmax + T - 1) * 4;
				out[(R - 1) * rmax + T - 1] += q0 * ly[od] + q1 * ly[od + 1] + q2 * ly[od + 2] + q3 * ly[od + 3];
			}
		}
	for (let i = 0; i < out.length; i++) out[i] /= V;
	return out;
}

// Figure 4: Wilson loops on a 32 × 32 lattice; the area law and the Creutz
// ratio against the exact 2D results W = u^{RT}, σ = −ln u, u = I₂/I₁.
export function wilsonFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Wilson loops obey an area law',
		`A ${tex`${L} \times ${L}`} lattice, heat bath plus overrelaxation. After each sweep every ${tex`R \times T`} rectangle with ${tex`R, T \le ${RMAX}`} is measured at all ${L * L} positions in both orientations (${tex`\tfrac12 \operatorname{Tr}`} of the product of ${tex`2(R + T)`} links). Middle: ${tex`-\ln W`} against the enclosed area ${tex`RT`}. Loops of the same area but different shapes (${tex`2 \times 6`} and ${tex`3 \times 4`}) land on the same point: ${tex`-\ln W`} depends on area, not perimeter. The yellow line is the exact two-dimensional result ${tex`W = u^{RT}`} with ${tex`u = I_2(\beta)/I_1(\beta)`}. Large loops drop below the statistical noise (hollow points, ${tex`W`} within ${tex`2\sigma`} of zero) long before they could deviate. Right: the Creutz ratio ${tex`\chi(R, R)`} cancels perimeter and corner terms and measures the string tension ${tex`\sigma`} directly. Click a point to show its loop on the lattice.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const lat = new Lattice(2, L, (Math.random() * 2 ** 31) | 0);
	lat.hot();

	// --- Lattice ------------------------------------------------------------------
	const C = 11, OX = 24, OY = 48;
	text(svg, OX, 24, `plaquettes of the ${L} × ${L} lattice`, { 'font-size': 12, fill: '#8a8a9a' });
	const squares: SVGRectElement[] = [];
	for (let s = 0; s < lat.V; s++) {
		const [x, y] = lat.coords(s);
		squares.push(el('rect', { x: OX + x * C + 0.5, y: OY + (L - 1 - y) * C + 0.5, width: C - 1, height: C - 1 }, svg));
	}
	const loopRect = el('rect', { fill: 'none', stroke: '#f2f2f8', 'stroke-width': 2.2 }, svg);
	const loopDot = el('circle', { r: 3.2, fill: '#f2f2f8' }, svg);
	const loopLabel = text(svg, OX, OY + L * C + 22, '', { 'font-size': 11, fill: '#b8b8c6' });

	// --- −ln W vs area -------------------------------------------------------------
	const AMAX = RMAX * RMAX, YMAX = 9;
	const P = plotFrame(svg, {
		x0: 446, y0: 48, w: 330, h: 340, xmin: 0, xmax: AMAX, ymin: 0, ymax: YMAX,
		xticks: [0, 6, 12, 18, 24, 30, 36], yticks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], xlabel: 'area RT', ylabel: '−ln W(R, T)',
	});
	const exactLine = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2 }, svg);
	const LX = P.x0 + P.w - 196, LY = P.y0 + P.h - 74;
	el('rect', { x: LX - 8, y: LY - 16, width: 200, height: 84, fill: '#111117', 'fill-opacity': 0.85 }, svg);
	legend(svg, LX, LY, '#f2c14e', 'exact: RT · (−ln u)');
	legend(svg, LX, LY + 18, '#5fd3a6', 'square loops R = T', false, true);
	legend(svg, LX, LY + 36, '#6fb3f2', 'rectangles R ≠ T', false, true);
	errPoint(svg, LX + 9, LY + 50, NaN, NaN, '#8a8a9a', 3.5, true);
	text(svg, LX + 24, LY + 54, 'in the noise: a lower bound', { 'font-size': 11, fill: '#b8b8c6' });
	const pointsG = el('g', {}, svg);
	const hit: SVGCircleElement[] = [];

	// --- Creutz ratios and σ(β) --------------------------------------------------------
	const TX = 850;
	text(svg, TX, 30, 'Creutz ratios', { 'font-size': 13, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	text(svg, TX, 50, 'χ(R,R) = −ln [W(R,R) W(R−1,R−1)', { 'font-size': 10.5, fill: '#8a8a9a', 'font-family': 'system-ui, sans-serif' });
	text(svg, TX + 54, 64, '/ W(R,R−1) W(R−1,R)]', { 'font-size': 10.5, fill: '#8a8a9a', 'font-family': 'system-ui, sans-serif' });
	const tRows = [2, 3, 4, 5].map((_, i) => text(svg, TX, 88 + i * 20, '', { 'font-size': 12, fill: '#d6d6e0', 'font-family': 'system-ui, sans-serif' }));
	const tExact = text(svg, TX, 172, '', { 'font-size': 12, fill: '#f2c14e' });
	const BMIN = 1, BMAX = 10;
	const S = plotFrame(svg, {
		x0: TX + 28, y0: 230, w: 210, h: 158, xmin: BMIN, xmax: BMAX, ymin: 0, ymax: 1.6,
		xticks: [1, 4, 7, 10], yticks: [0, 0.4, 0.8, 1.2, 1.6], xlabel: 'β', ylabel: 'string tension σ (lattice units)', yfmt: (v) => v.toFixed(1),
	});
	el('path', { d: curvePath(S, sigma2D, BMIN, BMAX), fill: 'none', stroke: '#f2c14e', 'stroke-width': 2 }, S.g);
	const sPts = el('g', {}, svg);

	// --- State -------------------------------------------------------------------------
	let beta = 4, playing = true, perFrame = 2, sinceChange = 0, sweeps = 0;
	let sel = [4, 3];
	const series = Array.from({ length: RMAX * RMAX }, () => new Series());
	const chiAt = new Map<number, [number, number]>();
	let posTick = 0;

	for (let R = 1; R <= RMAX; R++)
		for (let T = 1; T <= RMAX; T++) {
			const c = el('circle', { r: 9, fill: 'transparent' }, svg);
			c.style.cursor = 'pointer';
			c.addEventListener('click', () => {
				sel = [R, T];
				draw();
			});
			hit[(R - 1) * RMAX + T - 1] = c;
		}

	const reset = (): void => {
		series.forEach((s) => s.reset());
		sinceChange = 0;
	};

	// W and its error, symmetrised over the two orientations
	const wAt = (R: number, T: number): [number, number] => {
		const a = series[(R - 1) * RMAX + T - 1], b = series[(T - 1) * RMAX + R - 1];
		const m = (a.mean() + b.mean()) / 2;
		const e = R === T ? a.error() : Math.hypot(a.error(), b.error()) / 2;
		return [m, e];
	};

	function sweep(): void {
		lat.sweep(beta, 1);
		sweeps++;
		sinceChange++;
		if (sinceChange <= THERM) return;
		const w = measureLoops(lat, RMAX);
		for (let i = 0; i < w.length; i++) series[i].push(w[i]);
	}

	function draw(): void {
		for (let s = 0; s < lat.V; s++) squares[s].setAttribute('fill', plaqColor(lat.plaquette(s, 0, 1)[0]));
		const sig = sigma2D(beta);
		exactLine.setAttribute('d', curvePath(P, (a) => a * sig, 0, AMAX, 2));
		pointsG.replaceChildren();
		let lost = 0;
		const ready = series[0].n >= 4;
		for (let R = 1; R <= RMAX; R++)
			for (let T = R; T <= RMAX; T++) {
				const A = R * T, x = P.X(A);
				const h1 = hit[(R - 1) * RMAX + T - 1], h2 = hit[(T - 1) * RMAX + R - 1];
				if (!ready) {
					h1.setAttribute('cx', '-99'), h2.setAttribute('cx', '-99');
					continue;
				}
				const [m, e] = wAt(R, T);
				const noisy = !(m > 2 * e);
				const isSel = (sel[0] === R && sel[1] === T) || (sel[0] === T && sel[1] === R);
				const color = isSel ? '#f2f2f8' : R === T ? '#5fd3a6' : '#6fb3f2';
				if (noisy) {
					lost++;
					const y = P.Y(Math.min(YMAX, -Math.log(Math.max(2 * e, 1e-9))));
					errPoint(pointsG, x, y, NaN, NaN, color, 3.5, true);
					el('path', { d: `M${x} ${y - 6}l0 -10m-3 3l3 -3l3 3`, stroke: color, fill: 'none', 'stroke-width': 1 }, pointsG);
					h1.setAttribute('cx', String(x)), h1.setAttribute('cy', String(y));
				} else {
					const y = -Math.log(m), dy = e / m;
					errPoint(pointsG, x, P.Y(Math.min(YMAX, y)), P.Y(Math.min(YMAX, y - 2 * dy)), P.Y(Math.min(YMAX, y + 2 * dy)), color, isSel ? 4.5 : 3.5);
					h1.setAttribute('cx', String(x)), h1.setAttribute('cy', String(P.Y(Math.min(YMAX, y))));
				}
				h2.setAttribute('cx', '-99');
			}
		// Creutz ratios
		if (ready) {
			[2, 3, 4, 5].forEach((R, i) => {
				const a = wAt(R, R), b = wAt(R - 1, R - 1), c = wAt(R, R - 1);
				const ok = [a, b, c].every(([m, e]) => m > 2 * e);
				if (!ok) {
					tRows[i].textContent = `χ(${R},${R}) lost in noise`;
					tRows[i].setAttribute('fill', '#5c5c6c');
					return;
				}
				const chi = -Math.log((a[0] * b[0]) / (c[0] * c[0]));
				const err = Math.hypot(a[1] / a[0], b[1] / b[0], (2 * c[1]) / c[0]);
				tRows[i].textContent = `χ(${R},${R}) = ${chi.toFixed(3)} ± ${err.toFixed(3)}`;
				tRows[i].setAttribute('fill', '#d6d6e0');
				if (R === 2) chiAt.set(beta, [chi, err]);
			});
		} else tRows.forEach((t, i) => ((t.textContent = i ? '' : 'thermalising…'), t.setAttribute('fill', '#8a8a9a')));
		tExact.textContent = `exact σ = −ln u = ${sig.toFixed(3)}`;
		sPts.replaceChildren();
		for (const [b, [c, e]] of chiAt) errPoint(sPts, S.X(b), S.Y(c), S.Y(c - 2 * e), S.Y(c + 2 * e), b === beta ? '#5fd3a6' : '#3f8f74', b === beta ? 4 : 3);
		// The selected loop, at a slowly moving base point
		const [R, T] = sel;
		const bx = (posTick * 7) % (L - R + 1), by = (posTick * 3) % (L - T + 1);
		loopRect.setAttribute('x', String(OX + bx * C));
		loopRect.setAttribute('y', String(OY + (L - by - T) * C));
		loopRect.setAttribute('width', String(R * C));
		loopRect.setAttribute('height', String(T * C));
		loopDot.setAttribute('cx', String(OX + bx * C));
		loopDot.setAttribute('cy', String(OY + (L - by) * C));
		const [m, e] = ready ? wAt(R, T) : [NaN, NaN];
		const exact = plaq2D(beta) ** (R * T);
		loopLabel.textContent = `${R} × ${T} loop: W = ${ready ? `${m.toExponential(2)} ± ${e.toExponential(0)}` : '…'}, exact u^${R * T} = ${exact.toExponential(2)}`;
		status.textContent = `sweep ${sweeps} · ${series[0].n} measurements at β = ${beta.toFixed(1)} · σ = ${sig.toFixed(3)} · ${lost} of 21 loop sizes lost in noise`;
	}

	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Run';
	});
	slider(fig.controls, 'β', { min: BMIN, max: BMAX, step: 0.5, value: beta, format: (v) => v.toFixed(1) }, (v) => {
		beta = v;
		reset();
		draw();
	});
	slider(fig.controls, 'sweeps/frame', { min: 1, max: 8, step: 1, value: perFrame }, (v) => (perFrame = v));
	button(fig.controls, 'Hot start', () => {
		lat.hot();
		reset();
		draw();
	});
	spacer(fig.controls);
	const status = readout(fig.controls);

	draw();
	let tick = 0;
	whenVisible(svg, (_t, dt) => {
		tick += dt;
		if (tick > 1.2) {
			tick = 0;
			posTick++;
		}
		if (playing) for (let i = 0; i < perFrame; i++) sweep();
		draw();
	});
}
