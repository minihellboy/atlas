import * as THREE from 'three';

// Drawing helpers shared by the surface and the solid: tubes and arrows as
// instanced meshes, balls, line segments, coloured triangles, and the colour
// maps. Everything is added to a group the caller owns and clears.

export type P3 = [number, number, number];

export const NEG = new THREE.Color(0x3d7bd9), ZERO = new THREE.Color(0x2c2c38), POS = new THREE.Color(0xe0683f);
export const GOLD = 0xf2c14e, RED = 0xf07a6e, WHITE = 0xffffff;
export const LOOP_COLORS = [0x5fd3a6, 0x6fb3f2, 0xd88ce0, 0xf07a6e];

const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
const coneGeo = new THREE.ConeGeometry(1, 1, 12);
const ballGeo = new THREE.SphereGeometry(1, 16, 12);
const UP = new THREE.Vector3(0, 1, 0);

const material = (color: THREE.ColorRepresentation, onTop = false): THREE.MeshStandardMaterial =>
	new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: new THREE.Color(color).multiplyScalar(0.3), depthTest: !onTop });

// Segments as tubes, with an arrowhead at 62% when arrows is set
export function tubes(group: THREE.Object3D, segs: [P3, P3][], color: THREE.ColorRepresentation, radius: number, arrows = false): void {
	if (!segs.length) return;
	const mat = material(color);
	const tm = new THREE.InstancedMesh(tubeGeo, mat, segs.length);
	const cm = arrows ? new THREE.InstancedMesh(coneGeo, mat, segs.length) : null;
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), s3 = new THREE.Vector3();
	segs.forEach(([p0, p1], i) => {
		a.set(...p0);
		b.set(...p1);
		d.subVectors(b, a);
		const len = d.length();
		q.setFromUnitVectors(UP, d.clone().normalize());
		tm.setMatrixAt(i, m4.compose(a.clone().add(b).multiplyScalar(0.5), q, s3.set(radius, len, radius)));
		if (cm) {
			const s = Math.min(radius * 2.2, len * 0.22);
			cm.setMatrixAt(i, m4.compose(a.clone().lerp(b, 0.62), q, s3.set(s, s * 1.8, s)));
		}
	});
	group.add(tm);
	if (cm) group.add(cm);
}

// Arrows centred at p with vector v, one colour each
export function arrows(group: THREE.Object3D, list: { p: P3; v: P3; c: THREE.Color }[], radius: number, onTop = false): void {
	if (!list.length) return;
	const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0, depthTest: !onTop });
	const shafts = new THREE.InstancedMesh(tubeGeo, mat, list.length);
	const heads = new THREE.InstancedMesh(coneGeo, mat, list.length);
	const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), dir = new THREE.Vector3(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
	list.forEach(({ p, v, c }, i) => {
		const len = Math.hypot(...v);
		dir.set(...v).divideScalar(len || 1);
		qt.setFromUnitVectors(UP, dir);
		const head = Math.min(0.42 * len, radius * 5.5);
		const headR = Math.min(radius * 2.6, 0.45 * head);
		const tail = new THREE.Vector3(...p).addScaledVector(dir, -len / 2);
		pos.copy(tail).addScaledVector(dir, (len - head) / 2);
		shafts.setMatrixAt(i, m4.compose(pos, qt, sc.set(radius, Math.max(1e-4, len - head), radius)));
		pos.copy(tail).addScaledVector(dir, len - head / 2);
		heads.setMatrixAt(i, m4.compose(pos, qt, sc.set(headR, head, headR)));
		shafts.setColorAt(i, c);
		heads.setColorAt(i, c);
	});
	if (onTop) shafts.renderOrder = heads.renderOrder = 10;
	group.add(shafts, heads);
}

export function balls(group: THREE.Object3D, pts: P3[], color: THREE.ColorRepresentation, radius: number): void {
	if (!pts.length) return;
	const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: new THREE.Color(color).multiplyScalar(0.35) });
	const im = new THREE.InstancedMesh(ballGeo, mat, pts.length);
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(radius, radius, radius);
	pts.forEach((p, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(...p), q, s)));
	group.add(im);
}

export function lines(group: THREE.Object3D, segs: [P3, P3][], color: THREE.ColorRepresentation, opacity = 1): void {
	if (!segs.length) return;
	const a = new Float32Array(segs.length * 6);
	segs.forEach(([p, q], i) => (a.set(p, 6 * i), a.set(q, 6 * i + 3)));
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(a, 3));
	const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
	l.renderOrder = 1;
	group.add(l);
}

export function triangles(group: THREE.Object3D, tris: P3[][], colours: THREE.Color[][], opts: { opacity?: number; onTop?: boolean } = {}): THREE.Mesh | null {
	if (!tris.length) return null;
	const p = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
	tris.forEach((t, i) => t.forEach((v, k) => (p.set(v, 9 * i + 3 * k), col.set([colours[i][k].r, colours[i][k].g, colours[i][k].b], 9 * i + 3 * k))));
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(p, 3));
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.computeVertexNormals();
	const op = opts.opacity ?? 1;
	const mesh = new THREE.Mesh(
		g,
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, flatShading: true, transparent: op < 1, opacity: op, depthWrite: op >= 1, depthTest: !opts.onTop }),
	);
	if (op < 1) mesh.renderOrder = 5;
	if (opts.onTop) mesh.renderOrder = 12;
	group.add(mesh);
	return mesh;
}

// Dispose of everything in a group (geometries shared by instanced meshes are module-level and kept)
export function clear(group: THREE.Object3D): void {
	for (const c of [...group.children]) {
		group.remove(c);
		c.traverse((o) => {
			const m = o as THREE.Mesh;
			const mat = m.material as THREE.Material | THREE.Material[] | undefined;
			if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
			else mat?.dispose();
			if (o instanceof THREE.InstancedMesh) o.dispose();
			else if (m.geometry && m.geometry !== tubeGeo && m.geometry !== coneGeo && m.geometry !== ballGeo) m.geometry.dispose();
		});
	}
}

// --- Colour maps ------------------------------------------------------------------------

// The 95th percentile of |x|: a scale that one huge value cannot flatten
export function robust(xs: ArrayLike<number>, pct = 0.95): number {
	const s = Array.from(xs, Math.abs).sort((a, b) => a - b);
	return Math.max(1e-12, s[Math.floor(pct * (s.length - 1))] ?? 1);
}
export const diverging = (v: number, out = new THREE.Color()): THREE.Color => {
	const t = Math.max(-1, Math.min(1, v));
	return out.copy(ZERO).lerp(t < 0 ? NEG : POS, Math.abs(t) ** 0.7);
};
const SEQ = [new THREE.Color(0x1d2240), new THREE.Color(0x5b3a8c), new THREE.Color(0xe0683f), new THREE.Color(0xf6d06e)];
export const sequential = (t: number, out = new THREE.Color()): THREE.Color => {
	const u = Math.max(0, Math.min(1, t)) * (SEQ.length - 1);
	const i = Math.min(SEQ.length - 2, Math.floor(u));
	return out.copy(SEQ[i]).lerp(SEQ[i + 1], u - i);
};
// Diverging about 0 when both signs matter, else sequential from the smallest to the largest value
export function colourMap(vals: number[]): { colour: (v: number) => THREE.Color; ramp: 'diverging' | 'sequential'; lo: number; hi: number } {
	const lo = Math.min(...vals), hi = Math.max(...vals);
	const sc = robust(vals);
	if (Math.min(-lo, hi) > 0.05 * sc) return { colour: (v) => diverging(v / sc), ramp: 'diverging', lo: -sc, hi: sc };
	const span = hi - lo || 1;
	return { colour: (v) => sequential((v - lo) / span), ramp: 'sequential', lo, hi };
}
