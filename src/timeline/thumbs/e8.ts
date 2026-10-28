import type { Thumb } from '../../overview/thumbs/svg';
import { smooth } from '../../overview/thumbs/svg';
import { clear, createCanvas, label } from '../illustrations/canvas';
import { coxeterElement, coxeterPlane, dot, e8Roots, nearestPairs } from '../illustrations/e8';

// The 240 roots of E8 projected to the Coxeter plane (8 rings of 30, 30-fold
// symmetry), then rotated in R⁸ to the invariant planes of the other
// exponents m = 7, 11, 13 of the Coxeter element and back. Faint edges join
// roots at inner product 1 (56 neighbours each). Colour = ring in the m = 1 plane.
export const thumb: Thumb = (host) => {
	const ctx = createCanvas(host);
	const roots = e8Roots();
	const pairs = nearestPairs(roots);
	const c = coxeterElement();
	const EXPONENTS = [1, 7, 11, 13];
	const planes = EXPONENTS.map((m) => coxeterPlane(c, m));

	// Ring index of each root in the Coxeter plane (m = 1)
	const [u0, w0] = planes[0];
	const radii = roots.map((r) => Math.hypot(dot(r, u0), dot(r, w0)));
	const levels = [...new Set(radii.map((r) => r.toFixed(5)))].sort();
	const ring = radii.map((r) => levels.indexOf(r.toFixed(5)));
	const colors = levels.map((_, k) => {
		const f = k / (levels.length - 1);
		return `hsl(${(200 + 300 * f) % 360} 80% ${62 - 8 * f}%)`;
	});

	const N = roots.length;
	const px = new Float64Array(N);
	const py = new Float64Array(N);
	const cx = 160, cy = 91, S = 66;
	const HOLD = 3.2, MOVE = 2.6;

	return (time) => {
		const period = HOLD + MOVE;
		const cycle = time / period;
		const i = Math.floor(cycle) % EXPONENTS.length;
		const j = (i + 1) % EXPONENTS.length;
		const f = smooth(Math.max(0, (cycle - Math.floor(cycle)) * period - HOLD) / MOVE);
		const th = (f * Math.PI) / 2;
		const [ua, wa] = planes[i];
		const [ub, wb] = planes[j];
		const ca = Math.cos(th), sa = Math.sin(th);
		// Rotation of the projection plane inside R⁸ (all four vectors orthonormal)
		const spin = time * 0.06;
		const cs = Math.cos(spin), ss = Math.sin(spin);
		for (let r = 0; r < N; r++) {
			const v = roots[r];
			let x = 0, y = 0;
			for (let k = 0; k < 8; k++) {
				x += v[k] * (ca * ua[k] + sa * ub[k]);
				y += v[k] * (ca * wa[k] + sa * wb[k]);
			}
			px[r] = cx + S * (cs * x - ss * y);
			py[r] = cy + S * (ss * x + cs * y);
		}

		clear(ctx);
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = 'rgba(150, 170, 255, 0.11)';
		ctx.beginPath();
		for (let e = 0; e < pairs.length; e += 2) {
			ctx.moveTo(px[pairs[e]], py[pairs[e]]);
			ctx.lineTo(px[pairs[e + 1]], py[pairs[e + 1]]);
		}
		ctx.stroke();
		for (let k = 0; k < colors.length; k++) {
			ctx.fillStyle = colors[k];
			ctx.beginPath();
			for (let r = 0; r < N; r++) {
				if (ring[r] !== k) continue;
				ctx.moveTo(px[r] + 1.7, py[r]);
				ctx.arc(px[r], py[r], 1.7, 0, 2 * Math.PI);
			}
			ctx.fill();
		}

		label(ctx, 10, 16, 'E₈ · 240 roots, |r|² = 2');
		label(ctx, 10, 28, '56 nearest neighbours each', '#6a6a7a', 8);
		const moving = f > 0.001 && f < 0.999;
		const mNow = EXPONENTS[f < 0.5 ? i : j];
		label(ctx, 10, 168, moving ? `rotating in R⁸: m=${EXPONENTS[i]} → ${EXPONENTS[j]}` : mNow === 1 ? 'Coxeter plane · h = 30' : `invariant plane, exponent m = ${mNow}`, '#e4e4ea');
		label(ctx, 310, 16, 'optimal packing', '#9a9aaa', 9, 'right');
		label(ctx, 310, 28, 'density π⁴/384', '#f2c14e', 9, 'right');
		label(ctx, 310, 168, 'Lean ✓ 2026', '#5fad56', 9, 'right');
	};
};
