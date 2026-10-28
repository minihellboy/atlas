import { crouzeixRatio, makeBoundary, numericalRange, shift, type Poly } from '../../scenes/crouzeix/math';
import { H, W, type Thumb } from '../../overview/thumbs/svg';

// Crouzeix: a 3×3 matrix A(t) = S₃ + diag(eigenvalues turning around 0) and
// p(z) = z² − c(t). Left: arg p in colour, |p| shaded, the numerical range W(A)
// in cyan, the level curves |p| = max_W |p| (white) and |p| = 2·max_W |p| (red),
// all recomputed every frame. Right: the live ratio ‖p(A)‖ / max_W |p| on a
// gauge marked 1, 2 and 1 + √2. At t = 0 (A = S₃, p = z²) it equals 2 exactly.

const GX = 84, GY = 72; // field grid over the plane panel
const PX = 210; // plane panel width (viewBox units)
const CX = 104, CY = 92, SC = 74; // plane centre and px per unit

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	const dpr = 2;
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	host.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	ctx.scale(dpr, dpr);

	const field = document.createElement('canvas');
	field.width = GX;
	field.height = GY;
	const fctx = field.getContext('2d')!;
	const image = fctx.createImageData(GX, GY);
	const r = new Float32Array((GX + 1) * (GY + 1)); // |p| / max_W |p| at cell corners

	const A = shift(3);
	const p: Poly = { re: Float64Array.of(0, 0, 1), im: Float64Array.of(0, 0, 0) };
	const boundary = makeBoundary(64);
	const toX = (x: number): number => CX + x * SC;
	const toY = (y: number): number => CY - y * SC;
	let shown = 0;
	// Lookup tables: hue wheel for arg p, brightness band per octave of |p|
	const HUES = 256, BANDS = 32;
	const hueR = new Float32Array(HUES), hueG = new Float32Array(HUES), hueB = new Float32Array(HUES);
	for (let k = 0; k < HUES; k++) {
		const h = (2 * Math.PI * k) / HUES;
		hueR[k] = 255 * (0.6 + 0.3 * Math.cos(h));
		hueG[k] = 255 * (0.6 + 0.3 * Math.cos(h - 0.33 * 2 * Math.PI));
		hueB[k] = 255 * (0.6 + 0.3 * Math.cos(h - 0.67 * 2 * Math.PI));
	}
	const band = new Float32Array(BANDS);
	for (let k = 0; k < BANDS; k++) band[k] = 0.82 + 0.18 * Math.cos((2 * Math.PI * k) / BANDS);
	const pts = new Float64Array(8);
	const CUTS = 16; // every 4th of the 64 support lines, for the inside-W shading
	const cutC = new Float64Array(CUTS), cutS = new Float64Array(CUTS), cutH = new Float64Array(CUTS);

	// Marching squares on r for one level, as one path
	function contour(level: number): void {
		ctx.beginPath();
		const sx = PX / GX, sy = H / GY;
		for (let j = 0; j < GY; j++) {
			for (let i = 0; i < GX; i++) {
				const a = r[j * (GX + 1) + i] - level, b = r[j * (GX + 1) + i + 1] - level;
				const c = r[(j + 1) * (GX + 1) + i + 1] - level, d = r[(j + 1) * (GX + 1) + i] - level;
				let np = 0;
				if (a < 0 !== b < 0) {
					pts[np++] = (i + a / (a - b)) * sx;
					pts[np++] = j * sy;
				}
				if (b < 0 !== c < 0) {
					pts[np++] = (i + 1) * sx;
					pts[np++] = (j + b / (b - c)) * sy;
				}
				if (c < 0 !== d < 0) {
					pts[np++] = (i + 1 - c / (c - d)) * sx;
					pts[np++] = (j + 1) * sy;
				}
				if (d < 0 !== a < 0) {
					pts[np++] = i * sx;
					pts[np++] = (j + 1 - d / (d - a)) * sy;
				}
				for (let k = 0; k + 3 < np; k += 4) {
					ctx.moveTo(pts[k], pts[k + 1]);
					ctx.lineTo(pts[k + 2], pts[k + 3]);
				}
			}
		}
		ctx.stroke();
	}

	return (time) => {
		const t = time * 0.55;
		const e = 0.25 * (1 - Math.cos(t)); // eigenvalue radius 0 … 0.5
		for (let k = 0; k < 3; k++) {
			const a = t * 0.7 + (2 * Math.PI * k) / 3;
			A.re[k * 4] = e * Math.cos(a);
			A.im[k * 4] = e * Math.sin(a);
		}
		p.re[0] = -0.5 * e * Math.cos(t * 0.5);
		p.im[0] = -0.5 * e * Math.sin(t * 0.5);
		numericalRange(A, boundary);
		const ev = crouzeixRatio(p, A, boundary, 6);
		const M = ev.maxW;
		shown = ev.ratio;

		// Field: hue = arg p, brightness steps in log|p|, brighter inside W
		const data = image.data;
		for (let k = 0; k < CUTS; k++) {
			cutC[k] = Math.cos(boundary.theta[k * 4]);
			cutS[k] = Math.sin(boundary.theta[k * 4]);
			cutH[k] = boundary.support[k * 4];
		}
		// p(z) = z² + c₀, evaluated inline
		const c0r = p.re[0], c0i = p.im[0];
		const invM = 1 / M;
		for (let j = 0; j <= GY; j++) {
			const y = (CY - (j * H) / GY) / SC;
			for (let i = 0; i <= GX; i++) {
				const x = ((i * PX) / GX - CX) / SC;
				const vr = x * x - y * y + c0r, vi = 2 * x * y + c0i;
				const rr = Math.sqrt(vr * vr + vi * vi) * invM;
				r[j * (GX + 1) + i] = rr;
				if (i === GX || j === GY) continue;
				let inside = true;
				for (let k = 0; k < CUTS; k++) {
					if (x * cutC[k] - y * cutS[k] > cutH[k]) {
						inside = false;
						break;
					}
				}
				const hi = (((Math.atan2(vi, vr) * (HUES / (2 * Math.PI))) | 0) + HUES) % HUES;
				const bi = ((Math.log(rr + 1e-9) * (BANDS / Math.LN2)) | 0) % BANDS;
				const shade = band[bi < 0 ? bi + BANDS : bi] * (inside ? 0.85 : 0.3) * (rr > 2.5 ? Math.max(0, 1 - (rr - 2.5) * 0.25) : 1);
				const o = (j * GX + i) * 4;
				data[o] = shade * hueR[hi];
				data[o + 1] = shade * hueG[hi];
				data[o + 2] = shade * hueB[hi];
				data[o + 3] = 255;
			}
		}
		fctx.putImageData(image, 0, 0);

		ctx.fillStyle = '#0d0d12';
		ctx.fillRect(0, 0, W, H);
		ctx.imageSmoothingEnabled = true;
		const half = 0.5 * (PX / GX); // pixel centres sit half a cell in
		ctx.drawImage(field, -half, -0.5 * (H / GY), PX, H);

		// unit circle and axes
		ctx.lineWidth = 0.6;
		ctx.strokeStyle = 'rgba(255,255,255,0.18)';
		ctx.beginPath();
		ctx.moveTo(0, CY);
		ctx.lineTo(PX, CY);
		ctx.moveTo(CX, 0);
		ctx.lineTo(CX, H);
		ctx.stroke();

		// level curves |p| = 2·max (red) and |p| = max (white)
		ctx.lineWidth = 1.1;
		ctx.strokeStyle = '#ff4d5e';
		contour(2);
		ctx.strokeStyle = 'rgba(255,255,255,0.9)';
		contour(1);

		// W(A)
		ctx.beginPath();
		for (let k = 0; k < boundary.count; k++) {
			const X = toX(boundary.x[k]), Y = toY(boundary.y[k]);
			if (k === 0) ctx.moveTo(X, Y);
			else ctx.lineTo(X, Y);
		}
		ctx.closePath();
		ctx.strokeStyle = 'rgba(86,214,255,0.25)';
		ctx.lineWidth = 5;
		ctx.stroke();
		ctx.strokeStyle = '#7fe3ff';
		ctx.lineWidth = 1.8;
		ctx.stroke();

		// eigenvalues (diagonal of the triangular A) and the max point of |p| on W
		ctx.fillStyle = '#ff9a3c';
		for (let k = 0; k < 3; k++) {
			ctx.beginPath();
			ctx.arc(toX(A.re[k * 4]), toY(A.im[k * 4]), 2.2, 0, 2 * Math.PI);
			ctx.fill();
		}
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(toX(ev.argmax.x), toY(ev.argmax.y), 2.4, 0, 2 * Math.PI);
		ctx.fill();

		ctx.font = '8px ui-monospace, monospace';
		ctx.fillStyle = '#7fe3ff';
		ctx.textAlign = 'left';
		ctx.fillText('W(A)', 6, 12);
		ctx.fillStyle = '#c8c8d4';
		ctx.fillText('|p| = max_W', 6, 22);
		ctx.fillStyle = '#ff4d5e';
		ctx.fillText('|p| = 2·max_W', 6, 32);

		// Gauge
		ctx.fillStyle = '#0d0d12';
		ctx.fillRect(PX, 0, W - PX, H);
		ctx.strokeStyle = '#23232e';
		ctx.beginPath();
		ctx.moveTo(PX + 0.5, 0);
		ctx.lineTo(PX + 0.5, H);
		ctx.stroke();
		const G0 = 160, G1 = 26, gx = 236, gw = 12;
		const gy = (v: number): number => G0 - (v / 2.6) * (G0 - G1);
		ctx.fillStyle = '#1b1b26';
		ctx.fillRect(gx, G1, gw, G0 - G1);
		const grad = ctx.createLinearGradient(0, G0, 0, G1);
		grad.addColorStop(0, '#3b6cff');
		grad.addColorStop(0.38, '#56d6ff');
		grad.addColorStop(0.72, '#ffc14d');
		grad.addColorStop(0.78, '#ff4d5e');
		ctx.fillStyle = grad;
		ctx.fillRect(gx, gy(shown), gw, G0 - gy(shown));
		const mark = (v: number, color: string, label: string): void => {
			ctx.strokeStyle = color;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(gx - 4, gy(v));
			ctx.lineTo(gx + gw + 4, gy(v));
			ctx.stroke();
			ctx.fillStyle = color;
			ctx.fillText(label, gx + gw + 7, gy(v) + 3);
		};
		mark(1, '#8a8a9a', '1');
		mark(2, '#ff4d5e', '2');
		mark(1 + Math.SQRT2, '#a88bff', '1+√2');
		ctx.fillStyle = '#ffc14d';
		ctx.beginPath();
		ctx.moveTo(gx - 3, gy(shown));
		ctx.lineTo(gx - 9, gy(shown) - 4);
		ctx.lineTo(gx - 9, gy(shown) + 4);
		ctx.fill();
		ctx.font = '8px ui-monospace, monospace';
		ctx.fillStyle = '#9a9aaa';
		ctx.fillText('‖p(A)‖/max_W|p|', 218, 14);
		ctx.font = 'bold 12px ui-monospace, monospace';
		ctx.fillStyle = '#ffc14d';
		ctx.fillText(shown.toFixed(3), 268, 100);
		ctx.font = '8px ui-monospace, monospace';
		ctx.fillStyle = shown <= 2.001 ? '#7fdc9a' : '#ff4d5e';
		ctx.fillText(shown > 1.9995 ? '= 2' : '≤ 2', 268, 112);
		if (shown > 1.9995) {
			ctx.fillStyle = '#9a9aaa';
			ctx.fillText('A = S₃', 268, 124);
			ctx.fillText('p = z²', 268, 134);
		}
		ctx.fillStyle = '#6a6a7a';
		ctx.fillText('p = z² − c', 218, H - 6);
	};
};
