import { smooth, type Thumb } from '../../overview/thumbs/svg';
import { clear, createCanvas, label, mulberry32 } from '../illustrations/canvas';

// "Percolation dies at criticality": θ(p_c) = 0, no infinite cluster at p_c.
// Left: critical bond percolation on Z² (p = p_c = 1/2, the case settled by
// Harris and Kesten), with the cluster of the origin explored layer by layer
// until the exploration dies out: the cluster is finite. Right: θ(p), the
// probability that the origin's cluster is infinite, is continuous at p_c
// (schematic shape: 0 up to p_c, then rising continuously).
export const thumb: Thumb = (host) => {
	const ctx = createCanvas(host);
	const NX = 41, NY = 33, SP = 4.9, OX = 8, OY = 10;
	const V = NX * NY;
	const origin = Math.floor(NY / 2) * NX + Math.floor(NX / 2);
	const right = new Uint8Array(V); // edge to x+1 open
	const down = new Uint8Array(V); // edge to y+1 open
	const dist = new Int32Array(V);
	let maxDist = 0, size = 0, seed = 1;

	// Sample configurations until the origin's cluster is sizeable but finite
	// inside the window (i.e. it does not touch the boundary)
	function sample(): void {
		for (;;) {
			const rng = mulberry32(seed++ * 7919);
			for (let i = 0; i < V; i++) {
				right[i] = rng() < 0.5 ? 1 : 0;
				down[i] = rng() < 0.5 ? 1 : 0;
			}
			dist.fill(-1);
			dist[origin] = 0;
			const queue = [origin];
			let touches = false;
			for (let h = 0; h < queue.length; h++) {
				const v = queue[h];
				const x = v % NX, y = (v - x) / NX;
				if (x === 0 || y === 0 || x === NX - 1 || y === NY - 1) touches = true;
				const nbrs: number[] = [];
				if (x + 1 < NX && right[v]) nbrs.push(v + 1);
				if (x > 0 && right[v - 1]) nbrs.push(v - 1);
				if (y + 1 < NY && down[v]) nbrs.push(v + NX);
				if (y > 0 && down[v - NX]) nbrs.push(v - NX);
				for (const u of nbrs)
					if (dist[u] < 0) {
						dist[u] = dist[v] + 1;
						queue.push(u);
					}
			}
			size = queue.length;
			maxDist = dist[queue[queue.length - 1]];
			if (!touches && size >= 70 && maxDist >= 25) return;
		}
	}
	sample();

	const X = (v: number): number => OX + (v % NX) * SP;
	const Y = (v: number): number => OY + Math.floor(v / NX) * SP;
	let runStart = 0;
	const RATE = 14; // layers per second

	// θ(p) panel
	const PX0 = 236, PX1 = 310, PY0 = 68, PY1 = 124;
	const pX = (p: number): number => PX0 + ((p - 0.3) / 0.5) * (PX1 - PX0);
	const tY = (t: number): number => PY1 - t * (PY1 - PY0);
	const theta = (p: number): number => (p <= 0.5 ? 0 : Math.sqrt((p - 0.5) / 0.5));

	return (time) => {
		let t = time - runStart;
		const runLength = maxDist / RATE + 2.2;
		if (t > runLength) {
			sample();
			runStart = time;
			t = 0;
		}
		const front = t * RATE;
		clear(ctx);

		// All open edges, faint
		ctx.strokeStyle = 'rgba(91, 107, 140, 0.45)';
		ctx.lineWidth = 0.7;
		ctx.beginPath();
		for (let v = 0; v < V; v++) {
			const x = v % NX;
			if (x + 1 < NX && right[v]) {
				ctx.moveTo(X(v), Y(v));
				ctx.lineTo(X(v + 1), Y(v));
			}
			if (v + NX < V && down[v]) {
				ctx.moveTo(X(v), Y(v));
				ctx.lineTo(X(v), Y(v + NX));
			}
		}
		ctx.stroke();

		// The explored part of the origin's cluster: old layers warm, the frontier
		// white; edges batched into a few paths by age
		ctx.lineWidth = 1.6;
		ctx.lineCap = 'round';
		const BUCKETS = 8;
		const paths = Array.from({ length: BUCKETS }, () => new Path2D());
		for (let v = 0; v < V; v++) {
			if (dist[v] < 0 || dist[v] > front) continue;
			const x = v % NX;
			const age = front - dist[v];
			const path = paths[age < 1.5 ? 0 : Math.min(BUCKETS - 1, 1 + Math.floor((age - 1.5) / 4))];
			if (x + 1 < NX && right[v] && dist[v + 1] >= 0 && dist[v + 1] <= front) {
				path.moveTo(X(v), Y(v));
				path.lineTo(X(v + 1), Y(v));
			}
			if (v + NX < V && down[v] && dist[v + NX] >= 0 && dist[v + NX] <= front) {
				path.moveTo(X(v), Y(v));
				path.lineTo(X(v), Y(v + NX));
			}
		}
		for (let k = 0; k < BUCKETS; k++) {
			ctx.strokeStyle = k === 0 ? '#ffffff' : `hsl(${30 + 4 * k} 90% ${70 - 3 * k}%)`;
			ctx.stroke(paths[k]);
		}
		ctx.fillStyle = '#e2574c';
		ctx.beginPath();
		ctx.arc(X(origin), Y(origin), 2.4, 0, 2 * Math.PI);
		ctx.fill();

		const died = front > maxDist + 0.5;
		let reached = 0;
		for (let v = 0; v < V; v++) if (dist[v] >= 0 && dist[v] <= front) reached++;
		label(ctx, 214, 18, 'Z², p = p_c = 1/2', '#e4e4ea');
		label(ctx, 214, 31, died ? `cluster of 0 died:` : 'cluster of 0 growing', died ? '#f2b84a' : '#9a9aaa', 8);
		label(ctx, 214, 42, died ? `${size} sites, finite` : `${reached} site${reached === 1 ? '' : 's'}, step ${Math.floor(front)}`, died ? '#f2b84a' : '#9a9aaa', 8);

		// θ(p) curve, continuous at p_c
		ctx.strokeStyle = '#3a3a48';
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.moveTo(PX0, PY0 - 2);
		ctx.lineTo(PX0, PY1);
		ctx.lineTo(PX1, PY1);
		ctx.stroke();
		ctx.strokeStyle = '#8ab4dc';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		for (let k = 0; k <= 80; k++) {
			const p = 0.3 + (0.5 * k) / 80;
			if (k === 0) ctx.moveTo(pX(p), tY(theta(p)));
			else ctx.lineTo(pX(p), tY(theta(p)));
		}
		ctx.stroke();
		const pulse = 0.5 + 0.5 * Math.sin(time * 4);
		ctx.fillStyle = `rgba(226, 87, 76, ${0.6 + 0.4 * pulse})`;
		ctx.beginPath();
		ctx.arc(pX(0.5), tY(0), 2.6 + smooth(pulse), 0, 2 * Math.PI);
		ctx.fill();
		label(ctx, PX0 - 2, PY0 - 6, 'θ(p), schematic', '#9a9aaa', 8);
		label(ctx, pX(0.5), PY1 + 10, 'p_c', '#e2574c', 8, 'center');
		label(ctx, PX1, PY1 + 10, 'p', '#6a6a7a', 8, 'right');
		label(ctx, 214, 146, 'θ(p_c) = 0 in Z^d:', '#e4e4ea', 8.5);
		label(ctx, 214, 158, 'd=2, d≥11 known', '#9a9aaa', 8);
		label(ctx, 214, 170, '3 ≤ d ≤ 10: claimed 2026', '#f2c14e', 8);
	};
};
