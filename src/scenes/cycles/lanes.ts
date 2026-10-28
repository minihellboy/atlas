// Geometry of the two "lanes" of each edge: the two cycles covering an edge
// run as parallel strands on either side of it. Pure math, no three.js.

import type { Cycle } from './cdc';

// Unit vector across each edge, tangent to the shape: cross(edge direction,
// direction from the centroid to the edge midpoint)
export function laneDirections(pos: ArrayLike<number>, edges: [number, number][]): Float64Array {
	const out = new Float64Array(edges.length * 3);
	edges.forEach(([u, v], e) => {
		const dx = pos[3 * v] - pos[3 * u], dy = pos[3 * v + 1] - pos[3 * u + 1], dz = pos[3 * v + 2] - pos[3 * u + 2];
		let mx = (pos[3 * u] + pos[3 * v]) / 2, my = (pos[3 * u + 1] + pos[3 * v + 1]) / 2, mz = (pos[3 * u + 2] + pos[3 * v + 2]) / 2;
		if (Math.hypot(mx, my, mz) < 1e-6) [mx, my, mz] = [0, 1, 0];
		let px = dy * mz - dz * my, py = dz * mx - dx * mz, pz = dx * my - dy * mx;
		let l = Math.hypot(px, py, pz);
		if (l < 1e-6) {
			// edge points at the centroid: use any perpendicular
			px = dy;
			py = -dx;
			pz = 0;
			l = Math.hypot(px, py, pz) || 1;
		}
		out[3 * e] = px / l;
		out[3 * e + 1] = py / l;
		out[3 * e + 2] = pz / l;
	});
	return out;
}

// The first cycle (in display order) through an edge takes lane +1, the second lane −1
export function assignLanes(cycles: Cycle[], m: number): number[][] {
	const seen = new Int32Array(m);
	return cycles.map((c) => c.edges.map((e) => (seen[e]++ === 0 ? 1 : -1)));
}

export interface CyclePath {
	points: Float64Array; // closed polyline (last point connects to the first)
	arc: Float64Array; // cumulative length at each point, arc[0] = 0
	length: number; // total length including the closing segment
	edgeMid: number[]; // arc fraction at the middle of each edge of the cycle
}

// Polyline along the cycle: straight runs offset into the edge's lane, joined
// at each vertex by a quadratic Bézier through the vertex (shifted by the mean
// of the two lane offsets) so the strand turns smoothly
export function cyclePath(
	pos: ArrayLike<number>,
	cycle: Cycle,
	lanes: number[],
	dirs: ArrayLike<number>,
	width: number,
	trim = 0.16,
	stepsEdge = 10,
	stepsCorner = 6
): CyclePath {
	const L = cycle.verts.length;
	const pts: number[] = [];
	const mids: number[] = []; // point index of each edge middle
	const off = (i: number, k: number): number => dirs[3 * cycle.edges[i] + k] * lanes[i] * width;
	const P = (v: number, k: number): number => pos[3 * v + k];
	for (let i = 0; i < L; i++) {
		const a = cycle.verts[i], b = cycle.verts[(i + 1) % L];
		const len = Math.hypot(P(b, 0) - P(a, 0), P(b, 1) - P(a, 1), P(b, 2) - P(a, 2));
		const t0 = Math.min(0.35, trim / len), t1 = 1 - t0;
		// straight run
		for (let s = 0; s <= stepsEdge; s++) {
			const t = t0 + ((t1 - t0) * s) / stepsEdge;
			if (s === stepsEdge >> 1) mids.push(pts.length / 3);
			for (let k = 0; k < 3; k++) pts.push(P(a, k) + (P(b, k) - P(a, k)) * t + off(i, k));
		}
		// corner at b towards the next edge
		const j = (i + 1) % L;
		const c = cycle.verts[(j + 1) % L];
		const lenN = Math.hypot(P(c, 0) - P(b, 0), P(c, 1) - P(b, 1), P(c, 2) - P(b, 2));
		const u0 = Math.min(0.35, trim / lenN);
		const start = [0, 1, 2].map((k) => P(a, k) + (P(b, k) - P(a, k)) * t1 + off(i, k));
		const end = [0, 1, 2].map((k) => P(b, k) + (P(c, k) - P(b, k)) * u0 + off(j, k));
		const ctrl = [0, 1, 2].map((k) => P(b, k) + (off(i, k) + off(j, k)) * 0.5);
		for (let s = 1; s < stepsCorner; s++) {
			const t = s / stepsCorner;
			for (let k = 0; k < 3; k++) pts.push((1 - t) * (1 - t) * start[k] + 2 * (1 - t) * t * ctrl[k] + t * t * end[k]);
		}
	}
	const N = pts.length / 3;
	const arc = new Float64Array(N);
	for (let i = 1; i < N; i++) arc[i] = arc[i - 1] + Math.hypot(pts[3 * i] - pts[3 * i - 3], pts[3 * i + 1] - pts[3 * i - 2], pts[3 * i + 2] - pts[3 * i - 1]);
	const length = arc[N - 1] + Math.hypot(pts[0] - pts[3 * N - 3], pts[1] - pts[3 * N - 2], pts[2] - pts[3 * N - 1]);
	return { points: Float64Array.from(pts), arc, length, edgeMid: mids.map((i) => arc[i] / length) };
}
