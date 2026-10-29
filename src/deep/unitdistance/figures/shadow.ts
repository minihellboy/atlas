import { el } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { embed, gridHistogram, shadowPairs, unitModulus, windowPoints, type Z4 } from '../math';
import { big, C, choice, dirHue, hslCss, label, serif, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 540;
const M = { x: 20, y: 40, s: 470 }; // the shadow: σ₁-plane
const S2 = { x: 530, y: 40, s: 240 }; // the hidden coordinate: σ₂-plane
const ST = { x: 820, y: 40, s: 240 }; // the set U in both coordinates
const MAXN = 70000;
const DS: [string, number][] = [['D = 1', 1], ['D = 3', 3], ['D = 5', 5], ['D = 15', 15]];
const PRIMES: Record<number, string> = { 1: 'no denominators', 3: '3 = P·P̄', 5: '5 = P·P̄', 15: '3·5 = P₃P̄₃·P₅P̄₅' };

// Figure 4: the shadow of a lattice. Λ = D⁻¹ℤ[ζ₈] ⊂ ℂ², the points of Λ in the
// polydisc |z₁| ≤ R₁, |z₂| ≤ R₂, drawn by their first coordinate. Two points
// are at distance 1 in the plane exactly when they differ by some u ∈ U.
export function shadowFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'The shadow of a lattice: unit distances from unit-modulus numbers',
		`${tex`\Lambda = D^{-1}\Z[\zeta_8]`} is a lattice in ${tex`\C^2 = \R^4`}. Keep the points with ${tex`|z_1| \le R_1`} and ${tex`|z_2| \le R_2`} (a polydisc) and look only at ${tex`z_1`} (left): ${tex`n`} points in the plane. Every ${tex`u \in \Lambda`} with ${tex`|\sigma_1(u)| = |\sigma_2(u)| = 1`} is a vector of length 1 in both planes, so ${tex`x`} and ${tex`x + u`}, when both are in the window, form a unit pair. Conversely, ${tex`|\sigma_1(x - y)| = 1`} forces ${tex`(x - y)(\bar x - \bar y) = 1`} in ${tex`K`}, so these are all the unit pairs, and the count is exact. The middle panel shows the hidden coordinate ${tex`z_2`} squeezed into its disc: that constraint is what makes the shadow a finite set. Hover a point to see its partners in both planes. With ${tex`D = 1`} only the 8 roots of unity are available; each prime that splits as ${tex`P\cdot\bar P`} multiplies ${tex`|U|`} by 3 (${tex`k = 2`}: the ideals ${tex`P^2, P\bar P, \bar P^2`}). In this fixed field of degree 4 the ratio ${tex`\text{pairs}/n`} stays bounded as the window grows (the log ratio drifts down to 1); compare the Erdős grid with the same ${tex`n`}. The real construction needs the degree to grow without bound.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(M.x, M.y, M.s, M.s, 940);
	const cv2 = canvas(S2.x, S2.y, S2.s, S2.s, 480);
	const ctx = cv.getContext('2d')!, ctx2 = cv2.getContext('2d')!;
	const title = label(svg, M.x, M.y - 14, '', 12, C.text, serif);
	label(svg, S2.x, S2.y - 14, 'hidden coordinate z₂ = σ₂(x)', 12, C.text, serif);
	label(svg, ST.x, ST.y - 14, 'the set U, in both coordinates', 12, C.text, serif);
	const starG = el('g', {}, svg);
	const hoverG = el('g', {}, svg);
	const info = Array.from({ length: 9 }, (_, i) => label(svg, S2.x, 326 + i * 23, '', 12, i === 0 ? C.eq : C.text));

	let D = 3, R1 = 3, R2 = 1;
	let pts: Int32Array = new Int32Array(0), pairs: Uint32Array = new Uint32Array(0), U: Z4[] = [];
	let z: Float64Array = new Float64Array(0); // embedded points, 4 per point
	let nbr: number[][] = [];
	let sc = 1, sc2 = 1;
	const Ucache = new Map<number, Z4[]>();

	function compute(): void {
		const est = (Math.PI ** 2 * R1 * R1 * R2 * R2 * D ** 4) / 4;
		let shrunk = false;
		if (est > MAXN) {
			// Too many points to draw: shrink R₁ (then R₂) until n ≈ π²R₁²R₂²D⁴/4 fits
			const fit = (r2: number): number => Math.floor(Math.sqrt((4 * MAXN) / (Math.PI ** 2 * r2 * r2 * D ** 4)) / 0.05) * 0.05;
			while (fit(R2) < 0.75 && R2 > 0.5) R2 = Math.max(0.5, R2 - 0.05);
			R1 = Math.max(0.75, Math.min(R1, fit(R2)));
			setSlider(r1In, R1);
			setSlider(r2In, R2);
			shrunk = true;
		}
		if (!Ucache.has(D)) Ucache.set(D, unitModulus(D));
		U = Ucache.get(D)!;
		pts = windowPoints(D, R1, R2);
		pairs = shadowPairs(pts, U);
		const wasShrunk = shrunk;
		const n = pts.length / 4;
		z = new Float64Array(4 * n);
		const e: number[] = [0, 0, 0, 0];
		for (let i = 0; i < n; i++) {
			embed(pts[4 * i], pts[4 * i + 1], pts[4 * i + 2], pts[4 * i + 3], 1 / D, e);
			z.set(e, 4 * i);
		}
		nbr = Array.from({ length: n }, () => []);
		for (let p = 0; p < pairs.length; p += 2) {
			nbr[pairs[p]].push(pairs[p + 1]);
			nbr[pairs[p + 1]].push(pairs[p]);
		}
		draw(wasShrunk);
	}

	function draw(shrunk = false): void {
		const n = pts.length / 4, np = pairs.length / 2;
		// --- main shadow
		sc = (cv.width / 2 - 14) / R1;
		const cx = cv.width / 2, cy = cv.height / 2;
		ctx.fillStyle = '#111117';
		ctx.fillRect(0, 0, cv.width, cv.height);
		ctx.strokeStyle = '#2a2a36';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(cx, cy, R1 * sc, 0, 2 * Math.PI);
		ctx.stroke();
		const alpha = Math.max(0.05, Math.min(0.7, 60 / Math.sqrt(Math.max(1, np))));
		// group by direction for colour
		const byDir = new Map<number, number[]>();
		for (let p = 0; p < pairs.length; p += 2) {
			const i = pairs[p], j = pairs[p + 1];
			const h = Math.round(dirHue(z[4 * j] - z[4 * i], z[4 * j + 1] - z[4 * i + 1]) * 720);
			let list = byDir.get(h);
			if (!list) byDir.set(h, (list = []));
			list.push(i, j);
		}
		ctx.lineWidth = 1.2;
		for (const [h, list] of byDir) {
			ctx.strokeStyle = hslCss(h / 720, 0.7, 0.62, alpha);
			ctx.beginPath();
			for (let q = 0; q < list.length; q += 2) {
				ctx.moveTo(cx + z[4 * list[q]] * sc, cy - z[4 * list[q] + 1] * sc);
				ctx.lineTo(cx + z[4 * list[q + 1]] * sc, cy - z[4 * list[q + 1] + 1] * sc);
			}
			ctx.stroke();
		}
		const r = n > 20000 ? 1.4 : n > 4000 ? 2 : 3;
		ctx.fillStyle = '#d6d6e0';
		for (let i = 0; i < n; i++) ctx.fillRect(cx + z[4 * i] * sc - r / 2, cy - z[4 * i + 1] * sc - r / 2, r, r);
		// unit scale bar
		ctx.strokeStyle = C.accent;
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(20, cv.height - 22);
		ctx.lineTo(20 + sc, cv.height - 22);
		ctx.stroke();
		ctx.fillStyle = C.accent;
		ctx.font = '22px ui-monospace, monospace';
		ctx.fillText('1', 24 + sc / 2 - 6, cv.height - 32);
		title.textContent = `the shadow z₁ = σ₁(x): ${big(n)} points, ${big(np)} unit pairs${shrunk ? ' (window shrunk to stay drawable)' : ''}`;

		// --- hidden coordinate
		sc2 = (cv2.width / 2 - 12) / Math.max(R2, 0.5) / 1.02;
		const c2 = cv2.width / 2;
		ctx2.fillStyle = '#111117';
		ctx2.fillRect(0, 0, cv2.width, cv2.height);
		ctx2.strokeStyle = '#3a3a48';
		ctx2.lineWidth = 2;
		ctx2.beginPath();
		ctx2.arc(c2, c2, R2 * sc2, 0, 2 * Math.PI);
		ctx2.stroke();
		ctx2.fillStyle = 'rgba(180, 140, 242, 0.8)';
		const r2px = n > 20000 ? 1.2 : 2;
		for (let i = 0; i < n; i++) ctx2.fillRect(c2 + z[4 * i + 2] * sc2 - r2px / 2, c2 - z[4 * i + 3] * sc2 - r2px / 2, r2px, r2px);

		// --- U in both coordinates
		starG.replaceChildren();
		const sx = ST.x + ST.s / 2, sy = ST.y + ST.s / 2, sr = ST.s / 2 - 22;
		el('rect', { x: ST.x, y: ST.y, width: ST.s, height: ST.s, fill: '#111117' }, starG);
		el('circle', { cx: sx, cy: sy, r: sr, fill: 'none', stroke: '#3a3a48' }, starG);
		const e: number[] = [0, 0, 0, 0];
		for (const u of U) {
			embed(u[0], u[1], u[2], u[3], 1 / D, e);
			el('line', { x1: sx, y1: sy, x2: sx + e[0] * sr, y2: sy - e[1] * sr, stroke: hslCss(dirHue(e[0], e[1]), 0.7, 0.62), 'stroke-opacity': 0.6 }, starG);
			el('circle', { cx: sx + e[0] * sr, cy: sy - e[1] * sr, r: 3, fill: hslCss(dirHue(e[0], e[1]), 0.7, 0.62) }, starG);
			el('circle', { cx: sx + e[2] * sr, cy: sy - e[3] * sr, r: 4.5, fill: 'none', stroke: C.violet, 'stroke-opacity': 0.8 }, starG);
		}
		label(starG, ST.x + ST.s / 2, ST.y + ST.s + 16, '● σ₁(u), coloured by direction   ○ σ₂(u)', 10, C.muted, { 'text-anchor': 'middle' });

		// --- numbers
		const k = Math.max(2, Math.round(Math.sqrt(n)));
		const gh = gridHistogram(Math.min(k, 400));
		let gbest = 0;
		for (let i = 1; i < gh.length; i++) gbest = Math.max(gbest, gh[i]);
		info[0].textContent = `Λ = ${D === 1 ? '' : `(1/${D})·`}ℤ[ζ₈],  |z₁| ≤ ${R1.toFixed(2)},  |z₂| ≤ ${R2.toFixed(2)}`;
		info[1].textContent = `U: ${U.length} unit-modulus elements of Λ  (${PRIMES[D]})`;
		info[2].textContent = `|U| = 8 roots of unity × ${U.length / 8}`;
		info[3].textContent = `n = ${big(n)} points,  ${big(np)} unit pairs`;
		info[4].textContent = `pairs / n = ${n ? (np / n).toFixed(3) : '—'}   (at most |U|/2 = ${U.length / 2})`;
		info[5].textContent = `log(pairs) / log(n) = ${np > 1 && n > 1 ? (Math.log(np) / Math.log(n)).toFixed(4) : '—'}`;
		info[6].textContent = `Erdős grid ${k} × ${k} (n = ${big(k * k)}): ${big(gbest)} pairs, ${(gbest / (k * k)).toFixed(3)} per point`;
		info[7].textContent = 'a fixed field: pairs/n is bounded, exponent → 1';
		info[8].textContent = 'hover a point: its partners, in both planes';
		for (const i of [6, 7, 8]) info[i].setAttribute('fill', C.muted);
		out.textContent = `n = ${big(n)} · ${big(np)} pairs · |U| = ${U.length}`;
		hoverG.replaceChildren();
	}

	function hover(ev: PointerEvent): void {
		const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
		hoverG.replaceChildren();
		if (q.x < M.x || q.x > M.x + M.s || q.y < M.y || q.y > M.y + M.s) return;
		const k = M.s / cv.width;
		const wx = (q.x - M.x - (M.s / 2)) / (sc * k), wy = -(q.y - M.y - M.s / 2) / (sc * k);
		const n = pts.length / 4;
		let best = -1, bd = Infinity;
		for (let i = 0; i < n; i++) {
			const d = (z[4 * i] - wx) ** 2 + (z[4 * i + 1] - wy) ** 2;
			if (d < bd) {
				bd = d;
				best = i;
			}
		}
		if (best < 0 || Math.sqrt(bd) * sc * k > 14) return;
		const P1 = (i: number): [number, number] => [M.x + M.s / 2 + z[4 * i] * sc * k, M.y + M.s / 2 - z[4 * i + 1] * sc * k];
		const k2 = S2.s / cv2.width;
		const P2 = (i: number): [number, number] => [S2.x + S2.s / 2 + z[4 * i + 2] * sc2 * k2, S2.y + S2.s / 2 - z[4 * i + 3] * sc2 * k2];
		for (const P of [P1, P2]) {
			const [ax, ay] = P(best);
			for (const j of nbr[best]) {
				const [bx, by] = P(j);
				el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: C.accent, 'stroke-width': 1.6 }, hoverG);
				el('circle', { cx: bx, cy: by, r: 3.5, fill: C.accent }, hoverG);
			}
			el('circle', { cx: ax, cy: ay, r: 5, fill: '#fff' }, hoverG);
		}
		const [ax, ay] = P1(best);
		const s = pts.subarray(4 * best, 4 * best + 4);
		const tag = label(hoverG, Math.min(ax + 12, M.x + M.s - 190), Math.max(ay - 14, M.y + 16), `x = (${Array.from(s).join(', ')})/${D}: ${nbr[best].length} partners`, 11, '#fff');
		const bb = tag.getBBox();
		hoverG.insertBefore(el('rect', { x: bb.x - 5, y: bb.y - 3, width: bb.width + 10, height: bb.height + 6, rx: 4, fill: '#0b0b0f', 'fill-opacity': 0.88, stroke: '#3a3a48' }), tag);
	}
	const setSlider = (input: HTMLInputElement, v: number): void => {
		input.value = String(v);
		(input.nextElementSibling as HTMLOutputElement).textContent = v.toFixed(2);
	};
	svg.addEventListener('pointermove', hover);
	svg.addEventListener('pointerleave', () => hoverG.replaceChildren());

	choice(fig.controls, DS, D, (v) => {
		D = v;
		if (D === 15) {
			R1 = Math.min(R1, 1);
			R2 = Math.min(R2, 0.6);
			setSlider(r1In, R1);
			setSlider(r2In, R2);
		}
		compute();
	});
	const r1In = slider(fig.controls, 'R₁', { min: 0.75, max: 4, step: 0.05, value: R1, format: (v) => v.toFixed(2) }, (v) => {
		R1 = v;
		compute();
	});
	const r2In = slider(fig.controls, 'R₂', { min: 0.5, max: 1.5, step: 0.05, value: R2, format: (v) => v.toFixed(2) }, (v) => {
		R2 = v;
		compute();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	compute();
}
