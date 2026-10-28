import { mulberry32 } from '../../scenes/boltzmann/gas';
import { cssColor } from '../../scenes/boltzmann/colors';
import { H, W, type Thumb } from '../../overview/thumbs/svg';

// Hard disks in a box, all launched with the same speed in random
// directions. Elastic collisions (equal masses swap the normal components of
// their velocities) conserve energy exactly, yet the speed histogram spreads
// into the 2D Maxwell law, the Rayleigh density p(s) = (s/σ²) e^(−s²/2σ²)
// with σ² = ⟨|v|²⟩/2, and Boltzmann's H falls to its equilibrium value.
// The run restarts every CYCLE seconds.

const N = 150;
const R = 0.013; // disk radius, box = unit square
const V0 = 0.24; // initial speed (box widths per second)
const CYCLE = 12;
const BINS = 18;
const SMAX = 2.6; // histogram range in units of v_rms = V0
const SUB = 3; // substeps per frame

export const thumb: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	canvas.width = 2 * W;
	canvas.height = 2 * H;
	host.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	ctx.scale(2, 2);

	const x = new Float64Array(N), y = new Float64Array(N);
	const vx = new Float64Array(N), vy = new Float64Array(N);
	const hist = new Float64Array(BINS); // time-smoothed density of s / v_rms
	const hSeries: number[] = [];
	let run = -1;
	let last = 0;
	let simT = 0;
	let nextSample = 0;

	const restart = (): void => {
		const rng = mulberry32(1000 + run * 7);
		// Jittered grid, so nothing overlaps
		const m = Math.ceil(Math.sqrt(N));
		const s = (1 - 2 * R) / m;
		for (let i = 0; i < N; i++) {
			const gx = i % m, gy = Math.floor(i / m);
			x[i] = R + (gx + 0.5) * s + (rng() - 0.5) * (s - 2.2 * R);
			y[i] = R + (gy + 0.5) * s + (rng() - 0.5) * (s - 2.2 * R);
			const a = 2 * Math.PI * rng();
			vx[i] = V0 * Math.cos(a);
			vy[i] = V0 * Math.sin(a);
		}
		hist.fill(0);
		hSeries.length = 0;
		simT = 0;
		nextSample = 0;
	};

	const stepSim = (dt: number): void => {
		const d2 = 4 * R * R;
		for (let i = 0; i < N; i++) {
			x[i] += vx[i] * dt;
			y[i] += vy[i] * dt;
			// Specular walls: mirror the overshoot back inside
			if (x[i] < R) {
				x[i] = 2 * R - x[i];
				vx[i] = Math.abs(vx[i]);
			} else if (x[i] > 1 - R) {
				x[i] = 2 * (1 - R) - x[i];
				vx[i] = -Math.abs(vx[i]);
			}
			if (y[i] < R) {
				y[i] = 2 * R - y[i];
				vy[i] = Math.abs(vy[i]);
			} else if (y[i] > 1 - R) {
				y[i] = 2 * (1 - R) - y[i];
				vy[i] = -Math.abs(vy[i]);
			}
		}
		for (let i = 0; i < N; i++) {
			for (let j = i + 1; j < N; j++) {
				const dx = x[j] - x[i], dy = y[j] - y[i];
				const q = dx * dx + dy * dy;
				if (q >= d2) continue;
				const w = ((vx[j] - vx[i]) * dx + (vy[j] - vy[i]) * dy) / q;
				if (w >= 0) continue; // already separating
				vx[i] += w * dx;
				vy[i] += w * dy;
				vx[j] -= w * dx;
				vy[j] -= w * dy;
			}
		}
	};

	// H of the (isotropic) velocity density from the smoothed speed histogram:
	// H = ∫ f log f d²v = Σ p_b log(p_b / (2π s_b h)), minus the Maxwell value −log(2πeσ²)
	const deltaH = (): number => {
		const h = (SMAX * V0) / BINS;
		let total = 0;
		for (let b = 0; b < BINS; b++) total += hist[b];
		let Hv = 0;
		for (let b = 0; b < BINS; b++) {
			const p = hist[b] / total;
			if (p > 1e-9) Hv += p * Math.log(p / (2 * Math.PI * (b + 0.5) * h * h));
		}
		return Hv + Math.log(2 * Math.PI * Math.E * (V0 * V0) / 2);
	};

	// Layout (viewBox units)
	const BX = 12, BY = 22, BS = 148;
	const HX0 = 174, HX1 = 312, HY0 = 30, HY1 = 112;
	const SX0 = 174, SX1 = 312, SY0 = 134, SY1 = 166;
	const sigma2 = (V0 * V0) / 2;

	return (time) => {
		const cycle = Math.floor(time / CYCLE);
		if (cycle !== run) {
			run = cycle;
			restart();
			last = time;
		}
		const dt = Math.min(0.05, Math.max(0, time - last));
		last = time;
		for (let k = 0; k < SUB; k++) stepSim(dt / SUB);
		simT += dt;

		// Smoothed histogram of the speeds
		const a = simT < 0.05 ? 1 : 1 - Math.exp(-dt / 0.35);
		const fresh = new Float64Array(BINS);
		for (let i = 0; i < N; i++) {
			const b = Math.floor((Math.hypot(vx[i], vy[i]) / V0 / SMAX) * BINS);
			if (b < BINS) fresh[b] += 1;
		}
		for (let b = 0; b < BINS; b++) hist[b] += a * (fresh[b] - hist[b]);
		if (simT >= nextSample) {
			hSeries.push(deltaH());
			nextSample += 0.2;
		}

		ctx.clearRect(0, 0, W, H);
		ctx.font = '9px ui-monospace, monospace';

		// Box and disks
		ctx.strokeStyle = '#4a5578';
		ctx.lineWidth = 1;
		ctx.strokeRect(BX - 0.5, BY - 0.5, BS + 1, BS + 1);
		for (let i = 0; i < N; i++) {
			ctx.fillStyle = cssColor(Math.hypot(vx[i], vy[i]) / V0);
			ctx.beginPath();
			ctx.arc(BX + x[i] * BS, BY + (1 - y[i]) * BS, R * BS, 0, 2 * Math.PI);
			ctx.fill();
		}
		ctx.fillStyle = '#9a9aaa';
		ctx.font = '8px ui-monospace, monospace';
		ctx.fillText('hard disks, same |v| at t=0', BX, 15);
		ctx.font = '9px ui-monospace, monospace';

		// Histogram vs Rayleigh
		const bw = (HX1 - HX0) / BINS;
		const ds = SMAX / BINS;
		const yMax = 1.4;
		const py = (d: number): number => HY1 - (Math.min(d, yMax) / yMax) * (HY1 - HY0);
		for (let b = 0; b < BINS; b++) {
			const d = hist[b] / (N * ds);
			if (d < 1e-3) continue;
			ctx.fillStyle = cssColor((b + 0.5) * ds);
			ctx.fillRect(HX0 + b * bw + 0.4, py(d), bw - 0.8, HY1 - py(d));
		}
		ctx.strokeStyle = '#ffffff';
		ctx.lineWidth = 1.3;
		ctx.beginPath();
		for (let j = 0; j <= 60; j++) {
			const s = (SMAX * j) / 60;
			const v = s * V0;
			const d = V0 * (v / sigma2) * Math.exp((-v * v) / (2 * sigma2));
			const X = HX0 + (s / SMAX) * (HX1 - HX0);
			if (j) ctx.lineTo(X, py(d));
			else ctx.moveTo(X, py(d));
		}
		ctx.stroke();
		ctx.strokeStyle = '#3a3a48';
		ctx.beginPath();
		ctx.moveTo(HX0, HY1 + 0.5);
		ctx.lineTo(HX1, HY1 + 0.5);
		ctx.stroke();
		ctx.fillStyle = '#9a9aaa';
		ctx.fillText('speeds', HX0, 22);
		ctx.fillStyle = '#e4e4ea';
		ctx.fillText('— Rayleigh', HX1 - 52, 22);

		// ΔH(t) sparkline
		ctx.strokeStyle = '#3a3a48';
		ctx.setLineDash([2, 3]);
		ctx.beginPath();
		ctx.moveTo(SX0, SY1 + 0.5);
		ctx.lineTo(SX1, SY1 + 0.5);
		ctx.stroke();
		ctx.setLineDash([]);
		const span = 9 / 0.2; // first 9 s of the run
		const hTop = 0.8; // the start (a delta in speed) is off the top
		ctx.strokeStyle = '#5fd3c6';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		for (let j = 0; j < Math.min(hSeries.length, span + 1); j++) {
			const X = SX0 + (j / span) * (SX1 - SX0);
			const Y = SY1 - (Math.max(0, Math.min(hTop, hSeries[j])) / hTop) * (SY1 - SY0);
			if (j) ctx.lineTo(X, Y);
			else ctx.moveTo(X, Y);
		}
		ctx.stroke();
		ctx.fillStyle = '#5fd3c6';
		ctx.fillText('H(t) − H_Maxwell', SX0, SY0 - 6);
		ctx.fillStyle = '#6a6a7a';
		ctx.fillText(`t ${simT.toFixed(1)}`, SX1 - 26, SY0 - 6);
	};
};
