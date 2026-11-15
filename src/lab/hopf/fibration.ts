import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import type { LineMaterial } from 'three/addons/lines/LineMaterial.js';

// Hopf map S³ -> S²: a unit quaternion q maps to the point q·k·q̄, i.e. where
// the rotation q sends the z axis. The preimage (fiber) of a point p is the
// great circle { q0·e^(kφ) : φ ∈ [0, 2π) } with q0 any rotation taking ẑ to p,
// because rotations about z leave ẑ fixed. Fibers are drawn in R³ via
// stereographic projection from q = 1, which sends great circles to circles;
// the fiber of the north pole passes through q = 1 and becomes the z axis.
//
// Coordinates are z-up throughout, like the formulas; the page rotates its
// groups by -90° about x so that z shows as screen up.

export const Z = new THREE.Vector3(0, 0, 1);

// Points further out than this are treated as "at infinity" and not drawn
const FAR = 60;

// Stereographic projection S³ -> R³ from the pole w = 1
export function project(q: THREE.Quaternion, out: THREE.Vector3): boolean {
	const d = 1 - q.w;
	if (d < 1e-6) return false;
	out.set(q.x / d, q.y / d, q.z / d);
	return out.lengthSq() < FAR * FAR;
}

// A rotation taking ẑ to p: the start q0 of the fiber over p
export const fiberStart = (p: THREE.Vector3): THREE.Quaternion => new THREE.Quaternion().setFromUnitVectors(Z, p);

// --- Points and colours on S² -------------------------------------------------

export const fromLatLon = (latDeg: number, lon: number): THREE.Vector3 => {
	const lat = THREE.MathUtils.degToRad(latDeg);
	return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
};

export const latDeg = (p: THREE.Vector3): number => THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(p.z, -1, 1)));
export const lonDeg = (p: THREE.Vector3): number => (THREE.MathUtils.radToDeg(Math.atan2(p.y, p.x)) + 360) % 360;

// Hue is longitude, lightness latitude: the same map paints the base sphere,
// so a fiber has the colour of its point
export function baseColor(p: THREE.Vector3, out = new THREE.Color()): THREE.Color {
	const hue = Math.atan2(p.y, p.x) / (2 * Math.PI);
	return out.setHSL(((hue % 1) + 1) % 1, 0.8, 0.35 + 0.3 * ((latDeg(p) + 90) / 180));
}

export const PRESETS = ['nested tori', 'single torus', 'meridian', 'fibonacci', 'empty'] as const;
export type Preset = (typeof PRESETS)[number];

export function presetPoints(preset: Preset, rings: number, perRing: number, latitude: number): THREE.Vector3[] {
	const points: THREE.Vector3[] = [];
	switch (preset) {
		case 'single torus':
			for (let i = 0; i < perRing; i++) points.push(fromLatLon(latitude, (2 * Math.PI * i) / perRing));
			break;
		case 'nested tori':
			for (let r = 0; r < rings; r++) {
				// Northern latitudes give huge circles, so keep the tori mostly south
				const lat = -80 + (110 * (r + 0.5)) / rings;
				for (let i = 0; i < perRing; i++) points.push(fromLatLon(lat, (2 * Math.PI * i) / perRing + r * 0.3));
			}
			break;
		case 'meridian':
			for (let i = 0; i < perRing; i++) points.push(fromLatLon(-88 + (176 * i) / (perRing - 1), 0));
			break;
		case 'fibonacci': {
			const n = rings * perRing;
			const golden = Math.PI * (3 - Math.sqrt(5));
			for (let i = 0; i < n; i++) {
				const z = -1 + (2 * (i + 0.5)) / n;
				if (z > 0.95) continue; // fibers near the north pole are huge circles
				points.push(fromLatLon(THREE.MathUtils.radToDeg(Math.asin(z)), i * golden));
			}
			break;
		}
		case 'empty':
			break;
	}
	return points;
}

// Resample a polyline of unit vectors on S² to n points evenly spaced in arc
// length; a closed path wraps around and does not repeat its first point
export function resamplePath(path: THREE.Vector3[], n: number, closed: boolean): THREE.Vector3[] {
	const pts = closed ? [...path, path[0]] : path;
	const cum = [0];
	for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i - 1].angleTo(pts[i]));
	const total = cum[cum.length - 1];
	const out: THREE.Vector3[] = [];
	const count = closed ? n : n - 1;
	let j = 1;
	for (let k = 0; k < n; k++) {
		const s = (total * k) / count;
		while (j < pts.length - 1 && cum[j] < s) j++;
		const span = cum[j] - cum[j - 1];
		const t = span > 0 ? (s - cum[j - 1]) / span : 0;
		out.push(pts[j - 1].clone().lerp(pts[j], THREE.MathUtils.clamp(t, 0, 1)).normalize());
	}
	return out;
}

export const pathLength = (path: THREE.Vector3[]): number => {
	let L = 0;
	for (let i = 1; i < path.length; i++) L += path[i - 1].angleTo(path[i]);
	return L;
};

// --- Fat line batch ----------------------------------------------------------

// Many polylines in a single LineSegments2, with vertex positions rewritten
// in place every frame so the 4D view rotation stays cheap
export class LineBatch {
	readonly mesh: LineSegments2;
	private segments = new Float32Array(0);
	private points = new Float32Array(0);
	private valid = new Uint8Array(0);
	private lineCount = 0;
	private pointCount = 0;
	private closed = false;

	constructor(material: LineMaterial) {
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
		this.mesh.frustumCulled = false;
	}

	get segmentsPerLine(): number {
		return this.closed ? this.pointCount : this.pointCount - 1;
	}

	allocate(lineCount: number, pointCount: number, closed: boolean, colors: THREE.Color[]): void {
		this.lineCount = lineCount;
		this.pointCount = pointCount;
		this.closed = closed;

		const segmentsPerLine = this.segmentsPerLine;
		const segmentCount = lineCount * segmentsPerLine;
		this.segments = new Float32Array(segmentCount * 6);
		this.points = new Float32Array(lineCount * pointCount * 3);
		this.valid = new Uint8Array(lineCount * pointCount);

		const colorArray = new Float32Array(segmentCount * 6);
		for (let l = 0; l < lineCount; l++) {
			const c = colors[l] ?? colors[0];
			for (let s = 0; s < segmentsPerLine; s++) {
				const o = (l * segmentsPerLine + s) * 6;
				colorArray.set([c.r, c.g, c.b, c.r, c.g, c.b], o);
			}
		}

		this.mesh.geometry.dispose();
		const geometry = new LineSegmentsGeometry();
		geometry.setPositions(this.segments);
		geometry.setColors(colorArray);
		this.mesh.geometry = geometry;
		this.mesh.visible = lineCount > 0;
	}

	// New colours for the same lines, without reallocating
	recolor(colors: THREE.Color[]): void {
		const attr = this.mesh.geometry.attributes.instanceColorStart as THREE.InterleavedBufferAttribute | undefined;
		if (!attr) return;
		const array = attr.data.array as Float32Array;
		const segmentsPerLine = this.segmentsPerLine;
		for (let l = 0; l < this.lineCount; l++) {
			const c = colors[l];
			for (let s = 0; s < segmentsPerLine; s++) array.set([c.r, c.g, c.b, c.r, c.g, c.b], (l * segmentsPerLine + s) * 6);
		}
		attr.data.needsUpdate = true;
	}

	// fill(line, point, out) writes a projected point and returns false if it is at infinity
	update(fill: (line: number, point: number, out: THREE.Vector3) => boolean): void {
		if (this.lineCount === 0) return;
		const { points, valid, segments, lineCount, pointCount } = this;
		const v = _v;

		for (let l = 0; l < lineCount; l++) {
			for (let p = 0; p < pointCount; p++) {
				const i = l * pointCount + p;
				valid[i] = fill(l, p, v) ? 1 : 0;
				points[i * 3] = v.x;
				points[i * 3 + 1] = v.y;
				points[i * 3 + 2] = v.z;
			}
		}

		// A segment touching a point at infinity collapses onto a finite point
		// of the same line, where it hides under the neighbouring segment
		const segmentsPerLine = this.segmentsPerLine;
		for (let l = 0; l < lineCount; l++) {
			const first = l * pointCount;
			let fallback = first;
			for (let p = first; p < first + pointCount; p++) {
				if (valid[p]) {
					fallback = p;
					break;
				}
			}

			for (let s = 0; s < segmentsPerLine; s++) {
				let a = first + s;
				let b = first + ((s + 1) % pointCount);
				if (!valid[a] || !valid[b]) {
					a = b = valid[a] ? a : valid[b] ? b : fallback;
				}
				const o = (l * segmentsPerLine + s) * 6;
				segments.set(points.subarray(a * 3, a * 3 + 3), o);
				segments.set(points.subarray(b * 3, b * 3 + 3), o + 3);
			}
		}

		const geometry = this.mesh.geometry;
		(geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
		// Raycasting tests these first, so they have to follow the moving lines
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
	}

	// The line a raycast hit on this batch belongs to
	lineOf(faceIndex: number): number {
		return Math.floor(faceIndex / this.segmentsPerLine);
	}
}

const _v = new THREE.Vector3();
