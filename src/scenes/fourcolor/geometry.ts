// Spherical Voronoi map from sites on the unit sphere.
//
// For points on a sphere, the convex hull IS the spherical Delaunay
// triangulation: the plane of a hull face cuts the sphere in the face's
// circumcircle, and "no point beyond the plane" is exactly "no point inside
// the circumcircle". The Voronoi vertex of a face is its circumcenter, i.e.
// the outward face normal pushed onto the sphere. Countries = Voronoi cells,
// and two countries share a border iff their sites share a hull edge.

// --- Seeded random numbers ---------------------------------------------------

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Uniform on S²: z uniform in [-1, 1] and longitude uniform (Archimedes)
export function randomSpherePoints(n: number, rng: () => number): Float64Array {
	const p = new Float64Array(n * 3);
	for (let i = 0; i < n; i++) {
		const z = 2 * rng() - 1;
		const phi = 2 * Math.PI * rng();
		const r = Math.sqrt(1 - z * z);
		p[i * 3] = r * Math.cos(phi);
		p[i * 3 + 1] = r * Math.sin(phi);
		p[i * 3 + 2] = z;
	}
	return p;
}

// --- Convex hull (incremental) -----------------------------------------------

// Faces are stored counter-clockwise seen from outside, so the plane normal
// (b - a) × (c - a) points away from the origin. Returns the live faces as
// vertex triples. Every point on the sphere is a hull vertex (barring exact
// duplicates), so the result has 2n - 4 faces.
export function sphericalDelaunay(points: Float64Array): Int32Array {
	const n = points.length / 3;
	if (n < 4) throw new Error('need at least 4 points');

	let cap = 2 * n + 64;
	let fv = new Int32Array(cap * 3);
	let plane = new Float64Array(cap * 4); // nx, ny, nz, d with n·x = d on the face
	let alive = new Uint8Array(cap);
	let seen = new Int32Array(cap); // BFS stamp
	let faceCount = 0;
	const edgeFace = new Map<number, number>(); // directed edge u->v (key u*n+v) -> face

	const P = points;

	function grow(): void {
		cap *= 2;
		const fv2 = new Int32Array(cap * 3);
		fv2.set(fv);
		fv = fv2;
		const pl2 = new Float64Array(cap * 4);
		pl2.set(plane);
		plane = pl2;
		const al2 = new Uint8Array(cap);
		al2.set(alive);
		alive = al2;
		const se2 = new Int32Array(cap);
		se2.set(seen);
		seen = se2;
	}

	function addFace(a: number, b: number, c: number): number {
		if (faceCount === cap) grow();
		const f = faceCount++;
		fv[f * 3] = a;
		fv[f * 3 + 1] = b;
		fv[f * 3 + 2] = c;
		const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
		const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
		const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
		const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		// Normalise so the visibility tolerance is scale independent
		const len = Math.hypot(nx, ny, nz) || 1;
		plane[f * 4] = nx / len;
		plane[f * 4 + 1] = ny / len;
		plane[f * 4 + 2] = nz / len;
		plane[f * 4 + 3] = (nx * ax + ny * ay + nz * az) / len;
		alive[f] = 1;
		seen[f] = -1;
		edgeFace.set(a * n + b, f);
		edgeFace.set(b * n + c, f);
		edgeFace.set(c * n + a, f);
		return f;
	}

	// Signed distance of point p above the plane of face f
	const height = (f: number, p: number): number =>
		plane[f * 4] * P[p * 3] + plane[f * 4 + 1] * P[p * 3 + 1] + plane[f * 4 + 2] * P[p * 3 + 2] - plane[f * 4 + 3];

	const EPS = 1e-12;

	// Initial tetrahedron from the first four points, faces oriented away from
	// its centroid
	const cx = (P[0] + P[3] + P[6] + P[9]) / 4;
	const cy = (P[1] + P[4] + P[7] + P[10]) / 4;
	const cz = (P[2] + P[5] + P[8] + P[11]) / 4;
	for (const [a, b, c] of [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]) {
		// Sign of ((b - a) × (c - a)) · (centroid - a): positive = facing inwards
		const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
		const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
		const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
		const h = (uy * vz - uz * vy) * (cx - ax) + (uz * vx - ux * vz) * (cy - ay) + (ux * vy - uy * vx) * (cz - az);
		if (h > 0) addFace(a, c, b);
		else addFace(a, b, c);
	}

	// Insert the rest in a spatially coherent order (latitude bands, snaking in
	// longitude), so the newest faces are usually the ones the next point sees
	const rest: number[] = [];
	for (let i = 4; i < n; i++) rest.push(i);
	const bands = Math.max(1, Math.round(Math.sqrt(n / 2)));
	const key = new Float64Array(n);
	for (const i of rest) {
		const band = Math.min(bands - 1, Math.floor(((P[i * 3 + 2] + 1) / 2) * bands));
		let lon = Math.atan2(P[i * 3 + 1], P[i * 3]) / (2 * Math.PI) + 0.5;
		if (band % 2) lon = 1 - lon;
		key[i] = band + lon;
	}
	rest.sort((a, b) => key[a] - key[b]);

	const stack: number[] = [];
	const visible: number[] = [];
	const horizon: number[] = [];

	for (const p of rest) {
		// Find one face that p can see
		let start = -1;
		for (let f = faceCount - 1; f >= 0; f--) {
			if (alive[f] && height(f, p) > EPS) {
				start = f;
				break;
			}
		}
		if (start < 0) continue; // duplicate point; it is simply not a country

		// The visible faces form a connected cap: flood fill from start
		stack.length = visible.length = horizon.length = 0;
		stack.push(start);
		seen[start] = p;
		while (stack.length) {
			const f = stack.pop()!;
			visible.push(f);
			for (let k = 0; k < 3; k++) {
				const u = fv[f * 3 + k];
				const v = fv[f * 3 + ((k + 1) % 3)];
				const g = edgeFace.get(v * n + u)!;
				if (seen[g] === p) continue;
				if (height(g, p) > EPS) {
					seen[g] = p;
					stack.push(g);
				} else {
					horizon.push(u, v);
				}
			}
		}

		// Faces seen twice by the loop above are fine: "seen" stops repeats of
		// visible faces, and horizon edges belong to exactly one visible face
		for (const f of visible) {
			alive[f] = 0;
			for (let k = 0; k < 3; k++) {
				const u = fv[f * 3 + k];
				const v = fv[f * 3 + ((k + 1) % 3)];
				if (edgeFace.get(u * n + v) === f) edgeFace.delete(u * n + v);
			}
		}

		// Cone from p to the horizon; u->v keeps its direction so the new faces
		// are glued consistently to the faces beyond the horizon
		for (let h = 0; h < horizon.length; h += 2) addFace(horizon[h], horizon[h + 1], p);
	}

	let live = 0;
	for (let f = 0; f < faceCount; f++) live += alive[f];
	const tris = new Int32Array(live * 3);
	let o = 0;
	for (let f = 0; f < faceCount; f++) {
		if (!alive[f]) continue;
		tris[o++] = fv[f * 3];
		tris[o++] = fv[f * 3 + 1];
		tris[o++] = fv[f * 3 + 2];
	}
	return tris;
}

// --- Voronoi map ---------------------------------------------------------------

export interface SphereMap {
	n: number;
	points: Float64Array; // sites (unit vectors), 3 per country
	triangles: Int32Array; // Delaunay faces, 3 per face
	centers: Float64Array; // Voronoi vertex (spherical circumcenter) per face
	// Neighbours of country i, in cyclic order: adj[adjStart[i] .. adjStart[i+1])
	adjStart: Int32Array;
	adj: Int32Array;
	// cellFaces[adjStart[i] + k] is the face containing the directed edge
	// i -> adj[k]; it sits between neighbours k-1 and k, so the corners of
	// country i are the centers of its faces in this order, and the border
	// with neighbour k runs from cellFaces[k] to cellFaces[k+1]
	cellFaces: Int32Array;
}

export function buildSphereMap(points: Float64Array): SphereMap {
	const n = points.length / 3;
	const triangles = sphericalDelaunay(points);
	const F = triangles.length / 3;

	const centers = new Float64Array(F * 3);
	const edgeFace = new Map<number, number>();
	const anyFace = new Int32Array(n).fill(-1);
	for (let f = 0; f < F; f++) {
		const a = triangles[f * 3], b = triangles[f * 3 + 1], c = triangles[f * 3 + 2];
		edgeFace.set(a * n + b, f);
		edgeFace.set(b * n + c, f);
		edgeFace.set(c * n + a, f);
		anyFace[a] = anyFace[b] = anyFace[c] = f;

		const ax = points[a * 3], ay = points[a * 3 + 1], az = points[a * 3 + 2];
		const ux = points[b * 3] - ax, uy = points[b * 3 + 1] - ay, uz = points[b * 3 + 2] - az;
		const vx = points[c * 3] - ax, vy = points[c * 3 + 1] - ay, vz = points[c * 3 + 2] - az;
		const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		const len = Math.hypot(nx, ny, nz) || 1;
		centers[f * 3] = nx / len;
		centers[f * 3 + 1] = ny / len;
		centers[f * 3 + 2] = nz / len;
	}

	// Each face contributes one directed edge out of each of its vertices, so
	// the degree of i is the number of faces around it
	const adjStart = new Int32Array(n + 1);
	for (let k = 0; k < triangles.length; k++) adjStart[triangles[k] + 1]++;
	for (let i = 0; i < n; i++) adjStart[i + 1] += adjStart[i];
	const adj = new Int32Array(adjStart[n]);
	const cellFaces = new Int32Array(adjStart[n]);

	const nextAfter = (f: number, i: number): number => {
		const t = f * 3;
		return triangles[t] === i ? triangles[t + 1] : triangles[t + 1] === i ? triangles[t + 2] : triangles[t];
	};

	for (let i = 0; i < n; i++) {
		let f = anyFace[i];
		if (f < 0) continue; // dropped duplicate
		let o = adjStart[i];
		const first = f;
		// Walk around i: face f holds i -> a; the face across that edge holds
		// a -> i and therefore i -> x for the next neighbour x
		do {
			const a = nextAfter(f, i);
			adj[o] = a;
			cellFaces[o] = f;
			o++;
			f = edgeFace.get(a * n + i)!;
		} while (f !== first && o < adjStart[i + 1]);
	}

	return { n, points, triangles, centers, adjStart, adj, cellFaces };
}

// One step of Lloyd relaxation: move each site to the centroid of its cell.
// The cell is fanned into triangles (site, corner k, corner k+1) and the
// area-weighted planar centroid is pushed back onto the sphere, a good
// approximation of the true spherical centroid for small cells.
export function lloydStep(map: SphereMap): Float64Array {
	const { n, points, centers, adjStart, cellFaces } = map;
	const out = new Float64Array(n * 3);
	for (let i = 0; i < n; i++) {
		const sx = points[i * 3], sy = points[i * 3 + 1], sz = points[i * 3 + 2];
		let mx = 0, my = 0, mz = 0;
		const s = adjStart[i], e = adjStart[i + 1];
		for (let k = s; k < e; k++) {
			const f0 = cellFaces[k] * 3;
			const f1 = cellFaces[k + 1 < e ? k + 1 : s] * 3;
			const ax = centers[f0] - sx, ay = centers[f0 + 1] - sy, az = centers[f0 + 2] - sz;
			const bx = centers[f1] - sx, by = centers[f1 + 1] - sy, bz = centers[f1 + 2] - sz;
			const area = 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
			mx += (area * (sx + centers[f0] + centers[f1])) / 3;
			my += (area * (sy + centers[f0 + 1] + centers[f1 + 1])) / 3;
			mz += (area * (sz + centers[f0 + 2] + centers[f1 + 2])) / 3;
		}
		const len = Math.hypot(mx, my, mz);
		if (len > 0) {
			out[i * 3] = mx / len;
			out[i * 3 + 1] = my / len;
			out[i * 3 + 2] = mz / len;
		} else {
			out[i * 3] = sx;
			out[i * 3 + 1] = sy;
			out[i * 3 + 2] = sz;
		}
	}
	return out;
}
