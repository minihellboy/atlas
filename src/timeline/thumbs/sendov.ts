import { CriticalSolver, sendovDistances } from '../../scenes/sendov/poly';
import type { Thumb } from '../../overview/thumbs/svg';

// Sendov: six roots drift inside the unit disk over a soft domain colouring
// of p (hue = arg p). Critical points (roots of p′) are computed live; each
// root is linked to its nearest one, and the unit circle around the worst
// root always catches a critical point. Every few seconds the roots glide
// into zⁿ − 1, the equality case, where all critical points meet at 0.

const N = 6;
const PERIOD = 14; // seconds per cycle: wander, glide to zⁿ − 1, hold, glide back

function wander(k: number, t: number, out: Float64Array): void {
	const a = 0.37 + 0.13 * k, b = 0.29 + 0.11 * ((k * 5) % 7), c = 1.1 + 0.17 * k;
	let x = 0.75 * Math.cos(a * t + 1.7 * k) + 0.3 * Math.cos(c * t + 0.9 * k);
	let y = 0.75 * Math.sin(b * t + 2.3 * k + 0.5) + 0.3 * Math.sin(1.3 * c * t + 0.4 * k);
	const m = Math.hypot(x, y);
	if (m > 1) {
		x /= m;
		y /= m;
	}
	out[2 * k] = x;
	out[2 * k + 1] = y;
}

const distRamp = (d: number): string => {
	// teal -> yellow -> red, as in the lab demo
	const lerp = (a: number[], b: number[], t: number): string =>
		`rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
	const A = [63, 208, 201], B = [255, 209, 102], C = [255, 90, 95];
	return d < 0.7 ? lerp(A, B, d / 0.7) : lerp(B, C, Math.min(1, (d - 0.7) / 0.3));
};

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 360;
	Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
	host.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;

	// low-res phase field, upscaled with smoothing
	const GW = 80, GH = 45;
	let frame = 0;
	const field = document.createElement('canvas');
	field.width = GW;
	field.height = GH;
	const fctx = field.getContext('2d')!;
	const img = fctx.createImageData(GW, GH);

	const CX = 106, CY = 92, R = 58; // unit disk in the 320×180 frame
	const toX = (x: number): number => CX + R * x;
	const toY = (y: number): number => CY - R * y;

	const roots = new Float64Array(2 * N);
	const w = new Float64Array(2 * N);
	const solver = new CriticalSolver();
	let dist = sendovDistances(roots, 1, new Float64Array(0));
	const hist: number[] = [];

	function paintField(): void {
		const d = img.data;
		for (let j = 0; j < GH; j++) {
			const y = (CY - ((j + 0.5) / GH) * 180) / R;
			for (let i = 0; i < GW; i++) {
				const x = (((i + 0.5) / GW) * 320 - CX) / R;
				let pr = 1, pi = 0, lg = 0;
				for (let k = 0; k < N; k++) {
					const ar = x - roots[2 * k], ai = y - roots[2 * k + 1];
					const m2 = ar * ar + ai * ai + 1e-18;
					const m = Math.sqrt(m2);
					lg += 0.5 * Math.log(m2);
					const nr = (pr * ar - pi * ai) / m, ni = (pr * ai + pi * ar) / m;
					pr = nr;
					pi = ni;
				}
				const h = Math.atan2(pi, pr) / (2 * Math.PI) + 0.5;
				const band = 0.75 + 0.25 * (lg / 0.7 - Math.floor(lg / 0.7));
				const inside = x * x + y * y <= 1 ? 1 : 0.45;
				const v = 0.5 * band * inside;
				const o = (j * GW + i) * 4;
				d[o] = 255 * v * (0.5 + 0.45 * Math.cos(2 * Math.PI * h));
				d[o + 1] = 255 * v * (0.5 + 0.45 * Math.cos(2 * Math.PI * (h - 0.33)));
				d[o + 2] = 255 * v * (0.5 + 0.45 * Math.cos(2 * Math.PI * (h - 0.67)));
				d[o + 3] = 255;
			}
		}
		fctx.putImageData(img, 0, 0);
	}

	return (time: number) => {
		// position in the cycle
		const t = time % PERIOD;
		const s = t < 8 ? 0 : t < 9.5 ? (t - 8) / 1.5 : t < 12 ? 1 : 1 - (t - 12) / 2;
		const e = s * s * (3 - 2 * s);
		const rot = 0.15 * time;
		for (let k = 0; k < N; k++) {
			wander(k, time * 0.6, w);
			const ux = Math.cos(rot + (2 * Math.PI * k) / N), uy = Math.sin(rot + (2 * Math.PI * k) / N);
			roots[2 * k] = e === 1 ? ux : w[2 * k] + (ux - w[2 * k]) * e;
			roots[2 * k + 1] = e === 1 ? uy : w[2 * k + 1] + (uy - w[2 * k + 1]) * e;
		}
		const crit = solver.solve(roots, N);
		dist = sendovDistances(roots, N, crit, dist);
		hist.push(dist.max);
		if (hist.length > 150) hist.shift();

		// domain colouring of p over the frame (every other frame): hue = arg p,
		// brightness steps with log|p|
		if (frame++ % 2 === 0) paintField();

		ctx.setTransform(2, 0, 0, 2, 0, 0);
		ctx.fillStyle = '#0d0d12';
		ctx.fillRect(0, 0, 320, 180);
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(field, 0, 0, 320, 180);

		// unit disk
		ctx.strokeStyle = 'rgba(255,255,255,0.9)';
		ctx.lineWidth = 1.3;
		ctx.beginPath();
		ctx.arc(CX, CY, R, 0, 2 * Math.PI);
		ctx.stroke();

		// unit circle around the worst root
		const wk = dist.worst;
		const wx = toX(roots[2 * wk]), wy = toY(roots[2 * wk + 1]);
		ctx.strokeStyle = '#ffd166';
		ctx.lineWidth = 1.4;
		ctx.setLineDash([]);
		ctx.beginPath();
		ctx.arc(wx, wy, R, 0, 2 * Math.PI);
		ctx.stroke();
		ctx.fillStyle = 'rgba(255,209,102,0.06)';
		ctx.fill();

		// links root -> nearest critical point
		ctx.lineWidth = 1.6;
		for (let k = 0; k < N; k++) {
			const j = dist.nearest[k];
			ctx.strokeStyle = distRamp(dist.d[k]);
			ctx.beginPath();
			ctx.moveTo(toX(roots[2 * k]), toY(roots[2 * k + 1]));
			ctx.lineTo(toX(crit[2 * j]), toY(crit[2 * j + 1]));
			ctx.stroke();
		}
		// critical points
		ctx.fillStyle = '#63e6ff';
		for (let j = 0; j < N - 1; j++) {
			const x = toX(crit[2 * j]), y = toY(crit[2 * j + 1]);
			ctx.beginPath();
			ctx.moveTo(x, y - 3.4);
			ctx.lineTo(x + 3.4, y);
			ctx.lineTo(x, y + 3.4);
			ctx.lineTo(x - 3.4, y);
			ctx.closePath();
			ctx.fill();
		}
		// roots
		for (let k = 0; k < N; k++) {
			ctx.fillStyle = k === wk ? '#ffd166' : '#ff7a5c';
			ctx.beginPath();
			ctx.arc(toX(roots[2 * k]), toY(roots[2 * k + 1]), k === wk ? 4 : 3.4, 0, 2 * Math.PI);
			ctx.fill();
			ctx.strokeStyle = '#0d0d12';
			ctx.lineWidth = 0.8;
			ctx.stroke();
		}

		// readout panel
		const PX = 216, PW = 88;
		ctx.fillStyle = 'rgba(13,13,18,0.82)';
		ctx.fillRect(PX - 8, 14, PW + 16, 152);
		ctx.font = '9px ui-monospace, monospace';
		ctx.fillStyle = '#9a9aaa';
		ctx.fillText('worst distance', PX, 30);
		ctx.font = '600 20px ui-monospace, monospace';
		ctx.fillStyle = '#ffd166';
		ctx.fillText(dist.max.toFixed(3), PX, 56);
		ctx.font = '10px ui-monospace, monospace';
		ctx.fillStyle = '#7fd67a';
		ctx.fillText('≤ 1', PX + 66, 56);

		// gauge
		const GY = 66, GWd = PW;
		ctx.fillStyle = '#23232d';
		ctx.fillRect(PX, GY, GWd, 6);
		ctx.fillStyle = distRamp(dist.max);
		ctx.fillRect(PX, GY, (GWd * Math.min(dist.max, 1.1)) / 1.1, 6);
		ctx.fillStyle = '#ff5a5f';
		ctx.fillRect(PX + GWd / 1.1 - 0.5, GY - 3, 1.2, 12);

		// history
		const HY0 = 84, HY1 = 140;
		const hy = (v: number): number => HY1 - (v / 1.1) * (HY1 - HY0);
		ctx.strokeStyle = 'rgba(255,90,95,0.7)';
		ctx.setLineDash([3, 2]);
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.moveTo(PX, hy(1));
		ctx.lineTo(PX + PW, hy(1));
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.strokeStyle = '#ffd166';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		for (let i = 0; i < hist.length; i++) {
			const x = PX + PW - ((hist.length - 1 - i) / 149) * PW;
			if (i === 0) ctx.moveTo(x, hy(hist[i]));
			else ctx.lineTo(x, hy(hist[i]));
		}
		ctx.stroke();
		ctx.font = '9px ui-monospace, monospace';
		ctx.fillStyle = '#9a9aaa';
		ctx.fillText(e === 1 ? 'equality: zⁿ−1' : 'root → crit. pt', PX, 158);

		ctx.fillStyle = '#9a9aaa';
		ctx.fillText('Sendov', 8, 14);
	};
};
