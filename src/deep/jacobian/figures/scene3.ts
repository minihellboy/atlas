import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// three.js scaffolding for the Jacobian figures: one canvas split into a
// source panel (x, y, z) and a target panel (a, b, c) = F(x, y, z) whose
// cameras turn together, HTML labels over both, a glass isosurface built by
// marching tetrahedra, and the signed volume of a closed triangle mesh.
// Mathematical coordinates are used as they are, with z (or c) pointing up.

export type Box = { min: [number, number, number]; max: [number, number, number] };

export interface Panel {
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	target: THREE.Vector3;
	dist: number;
}

export interface Twin {
	renderer: THREE.WebGLRenderer;
	left: Panel;
	right: Panel;
	overlay: HTMLElement;
	// An HTML label pinned to a 3D point of one panel
	tag: (side: 'left' | 'right', text: string, cls?: string) => { el: HTMLSpanElement; at: (p: THREE.Vector3 | null) => void };
	render: () => void;
	width: () => number;
}

function panel(target: THREE.Vector3, dist: number): Panel {
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 400);
	camera.up.set(0, 0, 1);
	scene.add(new THREE.AmbientLight('#ffffff', 1.0));
	const sun = new THREE.DirectionalLight('#ffffff', 2.0);
	sun.position.set(4, -6, 9);
	scene.add(sun);
	const rim = new THREE.DirectionalLight('#8fb6ff', 0.7);
	rim.position.set(-6, 5, -3);
	scene.add(rim);
	return { scene, camera, target, dist };
}

export function twin(body: HTMLElement, height: number, view: { left: [THREE.Vector3, number]; right: [THREE.Vector3, number]; dir?: THREE.Vector3 }): Twin {
	body.classList.add('jac-3d');
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#0f0f15');
	renderer.setScissorTest(true);
	body.appendChild(renderer.domElement);
	const overlay = document.createElement('div');
	overlay.className = 'jac-overlay';
	overlay.style.height = `${height}px`;
	body.appendChild(overlay);
	const divider = document.createElement('div');
	divider.className = 'jac-divider';
	overlay.appendChild(divider);

	const left = panel(...view.left), right = panel(...view.right);
	// The left camera is driven by OrbitControls; the right one copies its direction
	const dir = (view.dir ?? new THREE.Vector3(0.9, -1.25, 0.75)).clone().normalize();
	left.camera.position.copy(left.target).addScaledVector(dir, left.dist);
	const controls = new OrbitControls(left.camera, renderer.domElement);
	controls.target.copy(left.target);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;
	controls.rotateSpeed = 0.7;
	controls.update();

	let W = 600;
	const resize = (): void => {
		W = Math.max(320, body.clientWidth - 36);
		renderer.setSize(W, height);
		for (const p of [left, right]) {
			p.camera.aspect = W / 2 / height;
			p.camera.updateProjectionMatrix();
		}
	};
	new ResizeObserver(resize).observe(body);
	resize();

	const tags: { el: HTMLSpanElement; side: 'left' | 'right'; p: THREE.Vector3 | null }[] = [];
	const v = new THREE.Vector3();
	const place = (t: (typeof tags)[number]): void => {
		const pn = t.side === 'left' ? left : right;
		if (!t.p) {
			t.el.style.visibility = 'hidden';
			return;
		}
		v.copy(t.p).project(pn.camera);
		const off = t.side === 'left' ? 0 : W / 2;
		const x = off + ((v.x + 1) / 2) * (W / 2), y = ((1 - v.y) / 2) * height;
		const inside = v.z < 1 && x > off + 4 && x < off + W / 2 - 4 && y > 4 && y < height - 4;
		t.el.style.visibility = inside ? 'visible' : 'hidden';
		t.el.style.transform = `translate(${x + 8}px, ${y - 8}px) translate(0, -50%)`;
	};

	return {
		renderer,
		left,
		right,
		overlay,
		tag(side, text, cls) {
			const el = document.createElement('span');
			el.innerHTML = text;
			if (cls) el.className = cls;
			overlay.appendChild(el);
			const t = { el, side, p: null as THREE.Vector3 | null };
			tags.push(t);
			return { el, at: (p) => ((t.p = p ? p.clone() : null), place(t)) };
		},
		render() {
			controls.update();
			const d = left.camera.position.clone().sub(left.target).normalize();
			right.camera.position.copy(right.target).addScaledVector(d, right.dist);
			right.camera.up.copy(left.camera.up);
			right.camera.lookAt(right.target);
			left.camera.position.copy(left.target).addScaledVector(d, left.dist);
			left.camera.lookAt(left.target);
			const h = height;
			renderer.setViewport(0, 0, W / 2, h);
			renderer.setScissor(0, 0, W / 2, h);
			renderer.render(left.scene, left.camera);
			renderer.setViewport(W / 2, 0, W / 2, h);
			renderer.setScissor(W / 2, 0, W / 2, h);
			renderer.render(right.scene, right.camera);
			for (const t of tags) place(t);
		},
		width: () => W,
	};
}

// Run fn once, when el first comes near the viewport (for expensive meshes)
export function onceNear(el: Element, fn: () => void): void {
	const io = new IntersectionObserver(
		([e]) => {
			if (!e.isIntersecting) return;
			io.disconnect();
			fn();
		},
		{ rootMargin: '600px 0px' },
	);
	io.observe(el);
}

// Fixed captions in the top-left corner of each panel
export function titles(tw: Twin, left: string, right: string): void {
	[left, right].forEach((t, i) => {
		const el = document.createElement('span');
		el.className = 'title';
		el.innerHTML = t;
		el.style.left = i ? 'calc(50% + 14px)' : '14px';
		tw.overlay.appendChild(el);
	});
}

// A wire box with tick labels along its three edges through the corner min
export function frame(tw: Twin, side: 'left' | 'right', box: Box, names: [string, string, string], ticks: number[][]): void {
	const pn = side === 'left' ? tw.left : tw.right;
	const [x0, y0, z0] = box.min, [x1, y1, z1] = box.max;
	const pts: number[] = [];
	const seg = (a: number[], b: number[]): void => void pts.push(...a, ...b);
	for (const y of [y0, y1]) for (const z of [z0, z1]) seg([x0, y, z], [x1, y, z]);
	for (const x of [x0, x1]) for (const z of [z0, z1]) seg([x, y0, z], [x, y1, z]);
	for (const x of [x0, x1]) for (const y of [y0, y1]) seg([x, y, z0], [x, y, z1]);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
	pn.scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2e2e3c' })));
	// Tick labels on the edges x: (·, y0, z0), y: (x1, ·, z0), z: (x0, y0, ·)
	const at = [(t: number) => new THREE.Vector3(t, y0, z0), (t: number) => new THREE.Vector3(x1, t, z0), (t: number) => new THREE.Vector3(x0, y0, t)];
	ticks.forEach((ts, k) => {
		for (const t of ts) tw.tag(side, fmtTick(t), 'tick').at(at[k](t));
		const mid = (box.min[k] + box.max[k]) / 2;
		tw.tag(side, names[k], 'axis').at(at[k](ts.length ? (ts[ts.length - 1] + mid) / 2 + 0.0001 : mid));
	});
}

const fmtTick = (t: number): string => (t < 0 ? '−' : '') + String(Math.abs(Math.round(t * 100) / 100));

// --- Isosurface by marching tetrahedra --------------------------------------------------
// Each grid cube is split into six tetrahedra around its main diagonal; each
// tetrahedron contributes 0, 1 or 2 triangles where f changes sign. Normals
// come from the analytic gradient.

const CUBE = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const TETS = [[0, 6, 1, 2], [0, 6, 2, 3], [0, 6, 3, 7], [0, 6, 7, 4], [0, 6, 4, 5], [0, 6, 5, 1]];

export function isosurface(
	f: (x: number, y: number, z: number) => number,
	grad: (x: number, y: number, z: number) => [number, number, number],
	box: Box,
	n: number,
): THREE.BufferGeometry {
	const [nx, ny, nz] = [n, n, n];
	const h = box.max.map((m, i) => (m - box.min[i]) / n);
	const idx = (i: number, j: number, k: number): number => (k * (ny + 1) + j) * (nx + 1) + i;
	const val = new Float64Array((nx + 1) * (ny + 1) * (nz + 1));
	for (let k = 0; k <= nz; k++)
		for (let j = 0; j <= ny; j++)
			for (let i = 0; i <= nx; i++) val[idx(i, j, k)] = f(box.min[0] + i * h[0], box.min[1] + j * h[1], box.min[2] + k * h[2]);
	const pos: number[] = [], nor: number[] = [];
	const P = [0, 0, 0, 0].map(() => [0, 0, 0]), V = [0, 0, 0, 0];
	const cross = (a: number, b: number): void => {
		const t = V[a] / (V[a] - V[b]);
		const x = P[a][0] + t * (P[b][0] - P[a][0]), y = P[a][1] + t * (P[b][1] - P[a][1]), z = P[a][2] + t * (P[b][2] - P[a][2]);
		pos.push(x, y, z);
		const g = grad(x, y, z), l = Math.hypot(...g) || 1;
		nor.push(g[0] / l, g[1] / l, g[2] / l);
	};
	for (let k = 0; k < nz; k++)
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const cv = CUBE.map(([a, b, c]) => val[idx(i + a, j + b, k + c)]);
				if (cv.every((s) => s > 0) || cv.every((s) => s <= 0)) continue;
				for (const t of TETS) {
					let mask = 0;
					t.forEach((c, q) => {
						const [a, b, cc] = CUBE[c];
						P[q] = [box.min[0] + (i + a) * h[0], box.min[1] + (j + b) * h[1], box.min[2] + (k + cc) * h[2]];
						V[q] = cv[c];
						if (V[q] > 0) mask |= 1 << q;
					});
					if (mask === 0 || mask === 15) continue;
					const inside = [0, 1, 2, 3].filter((q) => mask & (1 << q));
					const outside = [0, 1, 2, 3].filter((q) => !(mask & (1 << q)));
					if (inside.length === 1 || outside.length === 1) {
						const [lone, rest] = inside.length === 1 ? [inside[0], outside] : [outside[0], inside];
						for (const r of rest) cross(lone, r);
					} else {
						const [a, b] = inside, [c, d] = outside;
						cross(a, c), cross(a, d), cross(b, d);
						cross(a, c), cross(b, d), cross(b, c);
					}
				}
			}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	return g;
}

export function glass(color: string, opacity: number): THREE.MeshStandardMaterial {
	return new THREE.MeshStandardMaterial({
		color,
		emissive: color,
		emissiveIntensity: 0.12,
		roughness: 0.35,
		metalness: 0.0,
		transparent: true,
		opacity,
		side: THREE.DoubleSide,
		depthWrite: false,
	});
}

// Signed volume enclosed by an indexed triangle mesh (divergence theorem)
export function meshVolume(pos: ArrayLike<number>, index: ArrayLike<number>): number {
	let v = 0;
	for (let t = 0; t < index.length; t += 3) {
		const a = 3 * index[t], b = 3 * index[t + 1], c = 3 * index[t + 2];
		v +=
			pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) -
			pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) +
			pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
	}
	return v / 6;
}

// A soft round sprite texture for point clouds
let dotTex: THREE.Texture | null = null;
export function dotTexture(): THREE.Texture {
	if (dotTex) return dotTex;
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d')!;
	const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	grd.addColorStop(0, 'rgba(255,255,255,1)');
	grd.addColorStop(0.45, 'rgba(255,255,255,0.85)');
	grd.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 64, 64);
	dotTex = new THREE.CanvasTexture(c);
	return dotTex;
}

// --- The quartic surface Q = 0, from its two explicit sheets -----------------------------
// Q is quadratic in a: 27c²·a² + (16 − 18w)·a + b²(w − 1) = 0 with w = bc, and its
// discriminant is 4(4 − 3w)³. So Q = 0 is the union of two graphs a = r±(b, c) over
// the region w ≤ 4/3, which meet along its boundary. Each grid triangle in the
// (b, c)-plane is clipped to w ≤ 4/3 and to the box's a-range, then lifted.

function sheet(b: number, c: number, sign: 1 | -1): number {
	const w = b * c, B = 16 - 18 * w, C = b * b * (w - 1);
	const sq = 2 * Math.pow(Math.max(0, 4 - 3 * w), 1.5);
	// (−B ± √D)/(54c²) loses everything as c → 0; there use the equivalent 2C/(−B ∓ √D)
	return Math.abs(c) > 0.05 ? (-B + sign * sq) / (54 * c * c) : (2 * C) / (-B - sign * sq);
}

type P2 = [number, number, number]; // b, c and a clip value

function clip(poly: P2[], f: (p: P2) => number, refresh: (p: P2) => P2): P2[] {
	const out: P2[] = [];
	for (let i = 0; i < poly.length; i++) {
		const p = poly[i], q = poly[(i + 1) % poly.length];
		const fp = f(p), fq = f(q);
		if (fp >= 0) out.push(p);
		if (fp >= 0 !== fq >= 0) {
			const t = fp / (fp - fq);
			out.push(refresh([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]));
		}
	}
	return out;
}

export function quarticSurface(box: Box, n: number, gradQ: (a: number, b: number, c: number) => [number, number, number]): THREE.BufferGeometry {
	const pos: number[] = [], nor: number[] = [];
	const [a0, b0, c0] = box.min, [a1, b1, c1] = box.max;
	for (const sign of [1, -1] as const) {
		const lift = (p: P2): P2 => [p[0], p[1], sheet(p[0], p[1], sign)];
		for (let j = 0; j < n; j++)
			for (let i = 0; i < n; i++) {
				const B0 = b0 + ((b1 - b0) * i) / n, B1 = b0 + ((b1 - b0) * (i + 1)) / n;
				const C0 = c0 + ((c1 - c0) * j) / n, C1 = c0 + ((c1 - c0) * (j + 1)) / n;
				for (const tri of [[[B0, C0], [B1, C0], [B1, C1]], [[B0, C0], [B1, C1], [B0, C1]]]) {
					// keep w ≤ 4/3 (the clip value is a placeholder until lifted)
					let poly = clip(tri.map(([b, c]) => [b, c, 0] as P2), (p) => 4 / 3 - p[0] * p[1], (p) => p);
					if (poly.length < 3) continue;
					poly = poly.map(lift);
					poly = clip(poly, (p) => p[2] - a0, lift);
					poly = clip(poly, (p) => a1 - p[2], lift);
					for (let k = 1; k + 1 < poly.length; k++)
						for (const p of [poly[0], poly[k], poly[k + 1]]) {
							pos.push(p[2], p[0], p[1]);
							const g = gradQ(p[2], p[0], p[1]), l = Math.hypot(...g) || 1;
							nor.push(g[0] / l, g[1] / l, g[2] / l);
						}
				}
			}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	return g;
}
