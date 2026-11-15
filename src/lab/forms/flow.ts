import * as THREE from 'three';
import { type Mesh, triArea } from './dec';

// Particles drifting along the vector field of a 1-form on a triangulated
// surface. The field is given at the vertices and interpolated across each
// triangle, with its normal part removed. A particle that leaves its triangle
// is put on the crossed edge and carried into the neighbour; one that leaves
// the surface, stalls or grows old is reborn somewhere random (by area).
// Each draws a short fading trail.

const TRAIL = 14;

export class Flow {
	readonly object: THREE.LineSegments;
	private mesh: Mesh | null = null;
	private field: Float64Array = new Float64Array(0); // 3 per vertex
	private normals = new Float64Array(0); // unit normal per face
	private cdf = new Float64Array(0);
	private n: number;
	private face: Int32Array;
	private p: Float64Array; // current position, 3 per particle
	private trail: Float32Array; // TRAIL positions per particle, a ring
	private head: Int32Array;
	private filled: Int32Array;
	private age: Float32Array;
	private life: Float32Array;
	private positions: Float32Array;
	private colors: Float32Array;
	private ref = 1; // typical speed of the field
	private stride = 1; // distance per second at the typical speed
	private lift = 0.004;
	private color = new THREE.Color(0xffffff);
	private neighbour: Int32Array = new Int32Array(0); // across edge k of face t, 3 per face

	constructor(n: number) {
		this.n = n;
		this.face = new Int32Array(n);
		this.p = new Float64Array(3 * n);
		this.trail = new Float32Array(3 * TRAIL * n);
		this.head = new Int32Array(n);
		this.filled = new Int32Array(n);
		this.age = new Float32Array(n);
		this.life = new Float32Array(n);
		this.positions = new Float32Array(n * (TRAIL - 1) * 6);
		this.colors = new Float32Array(n * (TRAIL - 1) * 8);
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
		g.setAttribute('color', new THREE.BufferAttribute(this.colors, 4).setUsage(THREE.DynamicDrawUsage));
		this.object = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
		this.object.frustumCulled = false;
		this.object.renderOrder = 2;
	}

	setMesh(m: Mesh): void {
		this.mesh = m;
		const F = m.tris.length;
		this.normals = new Float64Array(3 * F);
		this.cdf = new Float64Array(F);
		this.neighbour = new Int32Array(3 * F).fill(-1);
		let acc = 0, len = 0;
		const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
		for (const p of m.pos) for (let k = 0; k < 3; k++) (lo[k] = Math.min(lo[k], p[k]), hi[k] = Math.max(hi[k], p[k]));
		m.tris.forEach(([a, b, c], t) => {
			const pa = m.pos[a], pb = m.pos[b], pc = m.pos[c];
			const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
			const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
			const l = Math.hypot(nx, ny, nz) || 1;
			this.normals.set([nx / l, ny / l, nz / l], 3 * t);
			acc += triArea(m, t);
			this.cdf[t] = acc;
			// Edge k runs from corner k to corner k + 1 and is opposite corner k + 2
			for (let k = 0; k < 3; k++) {
				const e = m.triEdges[t][k];
				this.neighbour[3 * t + k] = m.edgeTris[e].find((s) => s !== t) ?? -1;
			}
		});
		for (const [a, b] of m.edges) len += Math.hypot(m.pos[a][0] - m.pos[b][0], m.pos[a][1] - m.pos[b][1], m.pos[a][2] - m.pos[b][2]);
		const mean = len / m.edges.length;
		this.stride = 0.17 * Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
		this.lift = 0.06 * mean;
		for (let i = 0; i < this.n; i++) this.spawn(i, Math.random());
	}

	// The field at the vertices, 3 numbers each; the colour of the trails
	setField(field: Float64Array, color: THREE.ColorRepresentation): void {
		this.field = field;
		this.color.set(color);
		const speeds: number[] = [];
		for (let v = 0; v < field.length / 3; v++) speeds.push(Math.hypot(field[3 * v], field[3 * v + 1], field[3 * v + 2]));
		speeds.sort((x, y) => x - y);
		this.ref = Math.max(1e-12, speeds[Math.floor(0.9 * (speeds.length - 1))] ?? 1);
	}

	private spawn(i: number, ageFraction = 0): void {
		const m = this.mesh!;
		const total = this.cdf[this.cdf.length - 1];
		const x = Math.random() * total;
		let lo = 0, hi = this.cdf.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (this.cdf[mid] < x) lo = mid + 1;
			else hi = mid;
		}
		let r1 = Math.random(), r2 = Math.random();
		if (r1 + r2 > 1) (r1 = 1 - r1, r2 = 1 - r2);
		const [a, b, c] = m.tris[lo].map((v) => m.pos[v]);
		for (let k = 0; k < 3; k++) this.p[3 * i + k] = a[k] + r1 * (b[k] - a[k]) + r2 * (c[k] - a[k]);
		this.face[i] = lo;
		this.life[i] = 2.5 + 3 * Math.random();
		this.age[i] = ageFraction * this.life[i];
		this.filled[i] = 0;
		this.head[i] = 0;
		this.record(i);
	}

	private record(i: number): void {
		const t = this.face[i];
		const h = (this.head[i] + 1) % TRAIL;
		this.head[i] = h;
		for (let k = 0; k < 3; k++) this.trail[3 * (TRAIL * i + h) + k] = this.p[3 * i + k] + this.lift * this.normals[3 * t + k];
		this.filled[i] = Math.min(TRAIL, this.filled[i] + 1);
	}

	// Barycentric coordinates of p in face t (after projecting to its plane)
	private bary(t: number, x: number, y: number, z: number, out: number[]): void {
		const m = this.mesh!;
		const [a, b, c] = m.tris[t].map((v) => m.pos[v]);
		const v0 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v2 = [x - a[0], y - a[1], z - a[2]];
		const d00 = v0[0] * v0[0] + v0[1] * v0[1] + v0[2] * v0[2], d01 = v0[0] * v1[0] + v0[1] * v1[1] + v0[2] * v1[2], d11 = v1[0] * v1[0] + v1[1] * v1[1] + v1[2] * v1[2];
		const d20 = v2[0] * v0[0] + v2[1] * v0[1] + v2[2] * v0[2], d21 = v2[0] * v1[0] + v2[1] * v1[1] + v2[2] * v1[2];
		const den = d00 * d11 - d01 * d01 || 1;
		const v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den;
		out[0] = 1 - v - w;
		out[1] = v;
		out[2] = w;
	}

	update(dt: number): void {
		const m = this.mesh;
		if (!m || !this.field.length) return;
		dt = Math.min(dt, 0.05);
		const lam = [0, 0, 0], lam2 = [0, 0, 0];
		for (let i = 0; i < this.n; i++) {
			this.age[i] += dt;
			if (this.age[i] > this.life[i]) {
				this.spawn(i);
				continue;
			}
			let t = this.face[i];
			const x = this.p[3 * i], y = this.p[3 * i + 1], z = this.p[3 * i + 2];
			this.bary(t, x, y, z, lam);
			const tr = m.tris[t];
			let vx = 0, vy = 0, vz = 0;
			for (let k = 0; k < 3; k++) {
				const l = Math.max(0, lam[k]);
				vx += l * this.field[3 * tr[k]];
				vy += l * this.field[3 * tr[k] + 1];
				vz += l * this.field[3 * tr[k] + 2];
			}
			const nx = this.normals[3 * t], ny = this.normals[3 * t + 1], nz = this.normals[3 * t + 2];
			const vn = vx * nx + vy * ny + vz * nz;
			vx -= vn * nx;
			vy -= vn * ny;
			vz -= vn * nz;
			const speed = Math.hypot(vx, vy, vz) / this.ref;
			if (speed < 0.02 && this.age[i] > 0.6) this.age[i] += 4 * dt; // stalled: fade out sooner
			const k = (Math.min(speed, 1.6) / Math.max(speed, 1e-9)) * (this.stride / this.ref) * dt;
			let px = x + k * vx, py = y + k * vy, pz = z + k * vz;
			this.bary(t, px, py, pz, lam2);
			const out = lam2.indexOf(Math.min(...lam2));
			if (lam2[out] < 0) {
				// Leave through the edge opposite corner `out`, at the point where that coordinate reaches 0
				const s = Math.max(0, Math.min(1, lam[out] / Math.max(1e-12, lam[out] - lam2[out]))); // in [0, 1] even if p had drifted out
				px = x + s * (px - x);
				py = y + s * (py - y);
				pz = z + s * (pz - z);
				const next = this.neighbour[3 * t + ((out + 1) % 3)];
				if (next < 0) {
					this.spawn(i);
					continue;
				}
				t = next;
				this.face[i] = t;
			}
			this.p[3 * i] = px;
			this.p[3 * i + 1] = py;
			this.p[3 * i + 2] = pz;
			this.record(i);
		}
		this.write();
	}

	private write(): void {
		const P = this.positions, C = this.colors;
		const { r, g, b } = this.color;
		let o = 0, q = 0;
		for (let i = 0; i < this.n; i++) {
			const f = this.filled[i];
			const fade = Math.min(1, this.age[i] / 0.4, (this.life[i] - this.age[i]) / 0.6);
			for (let s = 0; s < TRAIL - 1; s++) {
				const valid = s + 1 < f;
				const i0 = (this.head[i] - s + TRAIL) % TRAIL, i1 = (this.head[i] - s - 1 + TRAIL) % TRAIL;
				const b0 = 3 * (TRAIL * i + i0), b1 = 3 * (TRAIL * i + (valid ? i1 : i0));
				P[o++] = this.trail[b0];
				P[o++] = this.trail[b0 + 1];
				P[o++] = this.trail[b0 + 2];
				P[o++] = this.trail[b1];
				P[o++] = this.trail[b1 + 1];
				P[o++] = this.trail[b1 + 2];
				const a0 = valid ? fade * (1 - s / (TRAIL - 1)) : 0, a1 = valid ? fade * (1 - (s + 1) / (TRAIL - 1)) : 0;
				C[q++] = r; C[q++] = g; C[q++] = b; C[q++] = a0;
				C[q++] = r; C[q++] = g; C[q++] = b; C[q++] = a1;
			}
		}
		const geo = this.object.geometry;
		geo.getAttribute('position').needsUpdate = true;
		geo.getAttribute('color').needsUpdate = true;
	}
}
