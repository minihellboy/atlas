import type { Thumb } from '../../overview/thumbs/svg';
import { clear, createCanvas, label } from '../illustrations/canvas';
import { jacobian, polygonArea, warpedCell } from '../illustrations/jacobian';

// Illustration: a checkerboard pushed through F = S2 ∘ S1, a composition of
// polynomial shears with det J ≡ 1. Every cell keeps its area (one cell is
// measured live by the shoelace formula). The 2026 counterexample is a map
// C³ → C³ with constant Jacobian that is NOT invertible; this one is.
export const thumb: Thumb = (host) => {
	const ctx = createCanvas(host);
	const N = 10, h = 0.22, X0 = -1.1, K = 6;
	const cell = new Float64Array(8 * K);
	const fine = new Float64Array(8 * 96);
	const cx = 100, cy = 92, S = 62;
	const HI = { i: 7, j: 6 };

	return (time) => {
		const a = 0.55 * Math.sin(time * 0.5);
		const b = 0.42 * Math.sin(time * 0.5 * 1.37 + 1.1);
		clear(ctx);
		ctx.save();
		ctx.beginPath();
		ctx.rect(4, 4, 198, 172);
		ctx.clip();
		let hiArea = 0;
		let hiPts: Float64Array | null = null;
		const grid = new Path2D();
		for (let i = 0; i < N; i++) {
			for (let j = 0; j < N; j++) {
				warpedCell(a, b, X0 + i * h, X0 + j * h, h, K, cell);
				ctx.beginPath();
				for (let k = 0; k < cell.length; k += 2) {
					const x = cx + S * cell[k], y = cy - S * cell[k + 1];
					if (k === 0) {
						ctx.moveTo(x, y);
						grid.moveTo(x, y);
					} else {
						ctx.lineTo(x, y);
						grid.lineTo(x, y);
					}
				}
				ctx.closePath();
				grid.closePath();
				const isHi = i === HI.i && j === HI.j;
				const even = (i + j) % 2 === 0;
				const hue = 200 + 120 * (i / N) - 60 * (j / N);
				ctx.fillStyle = isHi ? 'hsl(42 90% 60%)' : `hsl(${hue} ${even ? 55 : 45}% ${even ? 46 : 30}%)`;
				ctx.fill();
				if (isHi) {
					hiPts = warpedCell(a, b, X0 + i * h, X0 + j * h, h, 96, fine);
					hiArea = polygonArea(hiPts);
				}
			}
		}
		ctx.strokeStyle = 'rgba(13,13,18,0.7)';
		ctx.lineWidth = 0.6;
		ctx.stroke(grid);
		if (hiPts) {
			ctx.beginPath();
			for (let k = 0; k < hiPts.length; k += 2) ctx.lineTo(cx + S * hiPts[k], cy - S * hiPts[k + 1]);
			ctx.closePath();
			ctx.strokeStyle = '#fff';
			ctx.lineWidth = 1.2;
			ctx.stroke();
		}
		ctx.restore();

		// det J at a wandering point, computed from the exact partial derivatives
		const px = 0.8 * Math.cos(time * 0.9), py = 0.8 * Math.sin(time * 1.3);
		const [j11, j12, j21, j22] = jacobian(a, b, px, py);
		const det = j11 * j22 - j12 * j21;

		const R = 212;
		label(ctx, R, 18, 'F = shear ∘ shear', '#e4e4ea');
		label(ctx, R, 31, '(x, y+ax²) then', '#6a6a7a', 8);
		label(ctx, R, 42, '(x+by², y)', '#6a6a7a', 8);
		label(ctx, R, 62, `det J = ${det.toFixed(4)}`, '#5fad56');
		label(ctx, R, 76, `cell area ${hiArea.toFixed(4)}`, '#f2c14e');
		label(ctx, R, 88, `       was ${(h * h).toFixed(4)}`, '#6a6a7a', 8);
		label(ctx, R, 118, '2026: det J ≡ −2', '#e2574c');
		label(ctx, R, 130, 'but NOT invertible,', '#e2574c');
		label(ctx, R, 142, 'in C³ → C³', '#e2574c');
		label(ctx, R, 170, 'illustration (R²)', '#5c5c6c', 8);
	};
};
