import * as THREE from 'three';
import type { DemoSetup } from '../types';
import * as D from './forms3d/dec3';
import type { Cochain, Complex, Deg, Num, V3 } from './forms3d/dec3';

// Discrete exterior calculus on tetrahedral meshes of 3-dimensional regions:
// the whole chain 0-forms → 1-forms → 2-forms → 3-forms with d₀ = grad,
// d₁ = curl, d₂ = div as integer incidence matrices. Three regions: a cube
// (b = 1, 0, 0, 0), the 3-torus T³ made by gluing opposite faces
// (1, 3, 3, 1) and a cube with a tunnel (1, 1, 0, 0). Polynomial fields are
// sampled exactly, so the divergence theorem, Stokes' theorem and the
// fundamental theorem for gradients hold as identities between rationals.
// The Hodge decomposition ω = dα + δβ + h uses a diagonal barycentric star;
// its harmonic part sees exactly the Betti numbers.

const MESHES: Record<string, D.MeshKind> = { cube: 'cube', '3-torus T³': 'torus', 'cube with a tunnel': 'tunnel' };
const DEGREES: Record<string, Deg> = { '0: functions on vertices': 0, '1: circulation on edges': 1, '2: flux through faces': 2, '3: density in tetrahedra': 3 };
const COMPONENTS = ['ω (the whole form)', 'dα (exact part)', 'δβ (co-exact part)', 'h (harmonic part)'];
const ARROWS = ['Whitney field, one arrow per cube', 'Whitney field at every tet centre', 'values on edges / faces in the plane'];
const AXES = ['x', 'y', 'z'];
const OPERATOR = ['grad', 'curl', 'div'];
const KSIMPLEX = ['vertices', 'edges', 'faces', 'tetrahedra'];
const CENTRE: Record<D.MeshKind, V3> = { cube: [0, 0, 0], torus: [0, 0, 0], tunnel: [0.62, 0, 0] };

const NEG = new THREE.Color(0x3d7bd9), ZERO = new THREE.Color(0x30303c), POS = new THREE.Color(0xe0683f);
const GOLD = 0xf2c14e, RED = 0xf07a6e;
const ARROW_LO = new THREE.Color(0x2b6f80), ARROW_HI = new THREE.Color(0xa6f5d2);
const LOOP_COLOURS = [0x5fd3a6, 0x6fb3f2, 0xd88ce0];
const MINOR = '\u0001'; // marks caption lines left out on narrow screens (the panel shows them)

const f6 = (x: number): string => (Math.abs(x) < 5e-13 ? '0' : x.toFixed(6)).replace('-', '−');
const short = (x: number): string => `${Number(x.toFixed(4))}`.replace('-', '−');
const sci = (x: number): string => (x === 0 ? '0' : x.toExponential(1).replace('-', '−'));
function fmt(v: Num): string {
	if (v.q && v.q.d < 1000000n && v.q.n < 10n ** 12n && v.q.n > -(10n ** 12n)) {
		const s = D.qstr(v.q);
		return v.q.d === 1n ? s : `${s} ≈ ${f6(v.x)}`;
	}
	return f6(v.x);
}
const agree = (a: Num, b: Num): string =>
	a.q && b.q ? (D.qeq(a.q, b.q) ? '<span style="color:#5fd3a6">equal as rationals ✓</span>' : '<span style="color:#f07a6e">differ ✗</span>') : `difference ${sci(Math.abs(a.x - b.x))}`;
const robust = (xs: number[], pct = 0.95): number => {
	if (!xs.length) return 1;
	const s = xs.map(Math.abs).sort((a, b) => a - b);
	return Math.max(1e-12, s[Math.floor(pct * (s.length - 1))]);
};
const diverging = (v: number, out: THREE.Color): THREE.Color => {
	const t = Math.max(-1, Math.min(1, v));
	return out.copy(ZERO).lerp(t < 0 ? NEG : POS, Math.abs(t) ** 0.7);
};
// A colour map for a list of values: diverging about 0 when both signs matter,
// else sequential from the smallest to the largest value
const SEQ = [new THREE.Color(0x1d2240), new THREE.Color(0x5b3a8c), new THREE.Color(0xe0683f), new THREE.Color(0xf6d06e)];
function colourMap(vals: number[]): { colour: (v: number) => THREE.Color; legend: string } {
	const lo = Math.min(...vals), hi = Math.max(...vals);
	const sc = robust(vals);
	if (Math.min(-lo, hi) > 0.05 * sc) return { colour: (v) => diverging(v / sc, new THREE.Color()), legend: 'orange +, blue −, dark 0' };
	const span = hi - lo || 1;
	return {
		colour: (v) => {
			const t = Math.max(0, Math.min(1, (v - lo) / span)) * (SEQ.length - 1);
			const i = Math.min(SEQ.length - 2, Math.floor(t));
			return SEQ[i].clone().lerp(SEQ[i + 1], t - i);
		},
		legend: `dark ${short(lo)} → yellow ${short(hi)}`,
	};
}

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	// Phones: step back and aim below the box, so it sits above the caption
	const narrow = innerWidth < 600;
	camera.position.set(3.0, 3.3, 4.1).multiplyScalar(narrow ? 1.8 : 1);
	controls.target.set(0, narrow ? -1.1 : 0, 0);
	scene.background = new THREE.Color(0x111117);
	scene.add(new THREE.AmbientLight(0xffffff, 1.25));
	const sun = new THREE.DirectionalLight(0xffffff, 2.1);
	sun.position.set(3, 6, 4);
	scene.add(sun);

	// Mathematics in z-up coordinates on [−1, 1]³; the group turns it to three.js's y-up
	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2;
	world.scale.setScalar(1.45);
	scene.add(world);
	const overlay = new THREE.Group();
	world.add(overlay);

	const caption = document.createElement('div');
	caption.style.cssText =
		'position:absolute;bottom:14px;left:16px;max-width:min(640px,calc(100vw - 32px));pointer-events:none;' +
		`color:#ddd;text-shadow:0 1px 3px #000;font:${narrow ? '11px/1.4' : '13px/1.55'} ui-monospace,monospace`;
	document.body.appendChild(caption);

	const params = {
		mesh: 'cube',
		n: 6,
		degree: '2: flux through faces',
		field: 'source',
		component: COMPONENTS[0],
		axis: 'z',
		level: 3,
		cx: 0,
		cy: 0,
		cz: 0,
		radius: 0.7,
		arrows: ARROWS[0],
		arrowScale: 1,
		loops: true,
		grow: false,
	};
	const deg = (): Deg => DEGREES[params.degree];
	const degName = (k: Deg): string => Object.keys(DEGREES).find((s) => DEGREES[s] === k)!;

	// --- State ------------------------------------------------------------------------
	let cx: Complex;
	let hom: D.Homology;
	let circ: ReturnType<typeof D.circumDegeneracy>;
	let stars: D.Stars | null = null;
	const harmonic: Partial<Record<1 | 2, { name: string; h: Float64Array }[]>> = {};
	let current: Cochain;
	let label = '';
	let origin = 'source'; // the source the current cochain came from
	let dCount = 0;
	let hodge: D.Hodge | null = null;
	let commuteOk: boolean | undefined;
	let notice = '';

	const getStars = (): D.Stars => (stars ??= D.barycentricStars(cx));
	const getHarmonic = (k: 1 | 2): { name: string; h: Float64Array }[] => (harmonic[k] ??= D.harmonicBasis(cx, getStars(), k));

	// Field options for the mesh and degree: the sources, plus the harmonic basis where b_k > 0
	function fieldOptions(): Record<string, string> {
		const k = deg();
		const out: Record<string, string> = {};
		for (const s of D.SOURCES) if (s.deg === k && s.meshes.includes(cx.kind)) out[s.name] = s.id;
		if ((k === 1 || k === 2) && hom.betti[k] > 0)
			D.cohomologyReps(cx, k).forEach((r, i) => (out[`harmonic h${i + 1} (class of ${r.name})`] = `h${k}-${i}`));
		return out;
	}
	const sourceOf = (id: string): D.Source | undefined => D.SOURCES.find((s) => s.id === id);

	function buildMesh(): void {
		const kind = MESHES[params.mesh];
		cx = D.build(kind, params.n);
		hom = D.homology(cx);
		circ = D.circumDegeneracy(cx);
		stars = null;
		delete harmonic[1];
		delete harmonic[2];
		levelCtrl.max(cx.periodic ? params.n - 1 : params.n);
		params.level = Math.min(Math.round(params.n / 2), cx.periodic ? params.n - 1 : params.n);
		const [V, E, F, T] = D.counts(cx);
		info.cells = `${V} · ${E} · ${F} · ${T}`;
		info.chi = `${D.euler(cx)}`;
		info.betti = `(${hom.betti.join(', ')})`;
		info.ranks = hom.ranks.join(' · ');
		info.dd = D.ddZero(cx, 0) && D.ddZero(cx, 1) ? '✓ all integer entries 0' : '✗';
		info.circ = `${circ.zeroEdges} E · ${circ.zeroFaces} F`;
		refreshFields();
	}

	function refreshFields(): void {
		const opts = fieldOptions();
		if (!Object.values(opts).includes(params.field)) params.field = Object.values(opts)[0];
		fieldCtrl = fieldCtrl.options(opts).onChange(resetField);
		fieldCtrl.name('field');
		resetField();
	}

	function resetField(): void {
		const id = params.field;
		const k = deg();
		const s = sourceOf(id);
		if (s) {
			current = s.sample(cx);
			label = s.name;
			commuteOk = D.commutes(cx, s);
		} else {
			const i = Number(id.split('-')[1]);
			const kk = k as 1 | 2;
			const b = getHarmonic(kk)[i];
			current = { deg: kk, x: b.h };
			label = `harmonic h${i + 1} (class of ${b.name})`;
			commuteOk = undefined;
		}
		origin = id;
		dCount = 0;
		hodge = null;
		notice = '';
		params.component = COMPONENTS[0];
		syncGui();
		draw();
	}

	function applyD(): void {
		if (current.deg === 3) {
			notice = 'd of a 3-form is 0: there are no 4-dimensional cells for it to live on.';
			draw();
			return;
		}
		const k = current.deg;
		current = D.d(cx, current.q ? current : { deg: k, x: displayed() });
		label = `d${'₀₁₂'[k]}(${label}) = ${OPERATOR[k]}`;
		dCount++;
		hodge = null;
		notice = '';
		params.degree = degName(current.deg);
		params.component = COMPONENTS[0];
		syncGui();
		draw();
	}

	function decompose(): void {
		if (current.deg !== 1 && current.deg !== 2) {
			notice = 'The Hodge decomposition is shown for 1- and 2-forms (for 0- and 3-forms it reduces to constants plus the rest).';
			draw();
			return;
		}
		hodge = D.hodge(cx, getStars(), current);
		params.component = COMPONENTS[3];
		syncGui();
		draw();
	}

	// The cochain on screen: the form, or one part of its Hodge decomposition
	function displayed(): Float64Array {
		if (!hodge) return current.x;
		const i = COMPONENTS.indexOf(params.component);
		return i === 1 ? hodge.exact : i === 2 ? hodge.coexact : i === 3 ? hodge.harmonic : current.x;
	}
	const displayedCochain = (): Cochain => (hodge && params.component !== COMPONENTS[0] ? { deg: current.deg, x: displayed() } : current);

	// --- Drawing helpers --------------------------------------------------------------

	function clearOverlay(): void {
		for (const c of [...overlay.children]) {
			overlay.remove(c);
			c.traverse((o) => {
				const m = o as THREE.Mesh;
				m.geometry?.dispose();
				const mat = m.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
				else mat?.dispose();
			});
		}
	}
	const h = (): number => 2 / cx.n;
	const planeCoord = (): number => (2 * params.level) / cx.n - 1;
	const axisIdx = (): number => AXES.indexOf(params.axis);
	const centre = (): V3 => [params.cx, params.cy, params.cz];

	function lines(segs: [V3, V3][], color: THREE.ColorRepresentation, opacity: number): void {
		if (!segs.length) return;
		const p = new Float32Array(segs.length * 6);
		segs.forEach(([a, b], i) => (p.set(a, 6 * i), p.set(b, 6 * i + 3)));
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		overlay.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })));
	}

	const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
	const coneGeo = new THREE.ConeGeometry(1, 1, 12);
	const up = new THREE.Vector3(0, 1, 0);
	// Arrows centred at p with vector v; instanced shafts and heads with per-instance colours
	function arrows(list: { p: V3; v: V3; c: THREE.Color }[], radius: number, onTop = false): void {
		if (!list.length) return;
		const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0, depthTest: !onTop });
		const shafts = new THREE.InstancedMesh(tubeGeo, mat, list.length);
		const heads = new THREE.InstancedMesh(coneGeo, mat.clone(), list.length);
		const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), dir = new THREE.Vector3(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
		list.forEach(({ p, v, c }, i) => {
			const len = Math.hypot(...v);
			dir.set(...v).divideScalar(len || 1);
			qt.setFromUnitVectors(up, dir);
			const head = Math.min(0.42 * len, radius * 5.5);
			const headR = Math.min(radius * 2.6, 0.45 * head);
			const tail = new THREE.Vector3(...p).addScaledVector(dir, -len / 2);
			pos.copy(tail).addScaledVector(dir, (len - head) / 2);
			m4.compose(pos, qt, sc.set(radius, Math.max(1e-4, len - head), radius));
			shafts.setMatrixAt(i, m4);
			pos.copy(tail).addScaledVector(dir, len - head / 2);
			m4.compose(pos, qt, sc.set(headR, head, headR));
			heads.setMatrixAt(i, m4);
			shafts.setColorAt(i, c);
			heads.setColorAt(i, c);
		});
		if (onTop) (shafts.renderOrder = 10, (heads.renderOrder = 10));
		overlay.add(shafts, heads);
	}
	// Edge segments drawn as tubes with an arrowhead each (paths, boundaries, loops)
	function tubes(segs: [V3, V3][], color: number, radius: number, onTop = false): void {
		const c = new THREE.Color(color);
		arrows(segs.map(([a, b]) => ({ p: D.scale(D.add(a, b), 0.5), v: D.sub(b, a), c })), radius, onTop);
	}

	function triangles(tris: V3[][], colours: THREE.Color[][], opts: { opacity?: number; flat?: boolean } = {}): void {
		if (!tris.length) return;
		const p = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
		tris.forEach((t, i) => t.forEach((v, k) => (p.set(v, 9 * i + 3 * k), col.set([colours[i][k].r, colours[i][k].g, colours[i][k].b], 9 * i + 3 * k))));
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.computeVertexNormals();
		const op = opts.opacity ?? 1;
		const mat = new THREE.MeshStandardMaterial({
			vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, flatShading: opts.flat ?? true,
			transparent: op < 1, opacity: op, depthWrite: op >= 1,
		});
		const mesh = new THREE.Mesh(g, mat);
		if (op < 1) mesh.renderOrder = 5;
		overlay.add(mesh);
	}

	// On T³ a simplex may be stored at the translate x = 1 of the plane x = −1; bring it to the slice
	const toPlane = (pts: V3[]): V3[] => {
		if (!cx.periodic) return pts;
		const a = axisIdx();
		return pts.map((p) => {
			const q = [...p] as V3;
			if (Math.abs(q[a] - planeCoord()) > 1) q[a] -= 2 * Math.sign(q[a] - planeCoord());
			return q;
		});
	};

	function frame(): void {
		const box: [V3, V3][] = [];
		for (const a of [0, 1, 2])
			for (const s of [-1, 1])
				for (const t of [-1, 1]) {
					const p: V3 = [0, 0, 0], q: V3 = [0, 0, 0];
					const [b, c] = [0, 1, 2].filter((x) => x !== a);
					p[a] = -1;
					q[a] = 1;
					p[b] = q[b] = s;
					p[c] = q[c] = t;
					box.push([p, q]);
				}
		lines(box, cx.periodic ? 0x8a8aa6 : 0x5a5a6e, cx.periodic ? 0.9 : 0.8);
		if (cx.hole) {
			const [a, b] = cx.hole.map((i) => (2 * i) / cx.n - 1);
			const sq: [number, number][] = [[a, a], [b, a], [b, b], [a, b]];
			const segs: [V3, V3][] = [];
			sq.forEach(([x, y], i) => {
				const [x2, y2] = sq[(i + 1) % 4];
				segs.push([[x, y, -1], [x, y, 1]], [[x, y, -1], [x2, y2, -1]], [[x, y, 1], [x2, y2, 1]]);
			});
			lines(segs, 0x9a7a52, 0.9);
		}
		// Axis stubs at the corner: x red, y green, z blue
		const o: V3 = [-1.12, -1.12, -1.12];
		[0xd06060, 0x60b070, 0x6080d0].forEach((col, a) => {
			const e: V3 = [...o] as V3;
			e[a] += 0.35;
			lines([[o, e]], col, 1);
		});
	}

	// The slice plane, as a faint quad
	function slicePlane(): void {
		const a = axisIdx(), s = planeCoord();
		const [b, c] = [0, 1, 2].filter((x) => x !== a);
		const corner = (u: number, v: number): V3 => {
			const p: V3 = [0, 0, 0];
			p[a] = s;
			p[b] = u;
			p[c] = v;
			return p;
		};
		const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
		const col = new THREE.Color(0x8fa0c0);
		triangles([[quad[0], quad[1], quad[2]], [quad[0], quad[2], quad[3]]], [[col, col, col], [col, col, col]], { opacity: 0.07 });
		lines(quad.map((p, i) => [p, quad[(i + 1) % 4]] as [V3, V3]), 0x8fa0c0, 0.5);
	}

	// Tetrahedra on the kept side of the slice, drawn as a solid: only faces not shared by two kept tets
	function solid(colourOf: (t: number, local: number) => THREE.Color): void {
		const a = axisIdx(), s = planeCoord();
		const kept = new Uint8Array(cx.tets.length);
		cx.tets.forEach((_, t) => (kept[t] = D.centroid(D.tetPts(cx, t))[a] < s + 1e-9 ? 1 : 0));
		const tris: V3[][] = [], cols: THREE.Color[][] = [], wire: [V3, V3][] = [];
		const TRI: [number, number, number][] = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
		cx.tets.forEach((tet, t) => {
			if (!kept[t]) return;
			const p = D.tetPts(cx, t);
			tet.f.forEach((f, m) => {
				const other = cx.faceTets[f].find((u) => u !== t);
				if (other !== undefined && kept[other]) return;
				const tri = TRI[m];
				tris.push(tri.map((i) => p[i]));
				cols.push(tri.map((i) => colourOf(t, i)));
				wire.push([p[tri[0]], p[tri[1]]], [p[tri[1]], p[tri[2]]], [p[tri[2]], p[tri[0]]]);
			});
		});
		triangles(tris, cols, { flat: true });
		lines(wire, 0x000000, 0.22);
	}

	// --- The scene, by degree -----------------------------------------------------------

	function draw(): void {
		clearOverlay();
		frame();
		const k = current.deg;
		const w = displayed();
		const W = displayedCochain();
		const lines_: string[] = [];
		const src = sourceOf(origin);
		const [V, E, F, T] = D.counts(cx);
		lines_.push(`<b style="color:#f2c14e">${label}</b> · ${k}-form on the ${cx.name}, n = ${cx.n}`);
		if (src && dCount === 0) lines_.push(src.note);
		lines_.push(`${MINOR}V − E + F − T = ${V} − ${E} + ${F} − ${T} = <b>${D.euler(cx)}</b> · Betti (${hom.betti.join(', ')}) from exact ranks · d∘d = 0 on integer incidences ✓`);
		if (src?.poly && commuteOk !== undefined && dCount <= 1)
			lines_.push(`${MINOR}sampling commutes with d: d(R ω) = R(dω) on all ${(k === 0 && dCount === 0) || (k === 1 && dCount === 1) ? E : (k === 1 && dCount === 0) || (k === 2 && dCount === 1) ? F : T} ${KSIMPLEX[dCount === 0 ? k + 1 : k]}, exactly ${commuteOk ? '✓' : '✗'}`);
		if (dCount >= 2) lines_.push(`this is d∘d of a ${k - 2}-form: ${current.q ? (current.q.every(D.qzero) ? 'every entry is exactly 0 ✓' : 'nonzero ✗') : `max |entry| = ${sci(D.maxAbs(current.x))}`}`);

		let note = '';
		if (k === 0 || k === 3) {
			const vals = Array.from(w);
			let legend: string;
			if (k === 0) {
				const cm = colourMap(vals);
				solid((t, i) => cm.colour(w[cx.tets[t].v[i]]));
				legend = cm.legend;
			} else {
				const dens = vals.map((v, t) => (v * cx.tets[t].o) / D.tetVolume(cx));
				const cm = colourMap(dens);
				solid((t) => cm.colour(dens[t]));
				legend = cm.legend;
			}
			lines_.push(`colour: ${k === 0 ? 'the value at each vertex, interpolated' : 'density ∫<sub>T</sub> ρ / vol(T) in each tetrahedron'} (${legend}); everything with ${params.axis} above the slice is cut away`);
			if (k === 0) {
				// Fundamental theorem along an edge path
				const a = D.nearestVertex(cx, [1, -1, -1]), b = D.nearestVertex(cx, centre());
				const steps = D.edgePath(cx, a, b);
				const df = D.d(cx, W);
				const vs = D.pathVerts(cx, a, steps);
				tubes(steps.map(({ i, s }) => { const [p, q] = D.edgePts(cx, i); return (s > 0 ? [p, q] : [q, p]) as [V3, V3]; }), GOLD, 0.012, true);
				const fb: Num = W.q ? { x: D.qnum(D.qsub(W.q[vs[vs.length - 1]], W.q[a])), q: D.qsub(W.q[vs[vs.length - 1]], W.q[a]) } : { x: W.x[vs[vs.length - 1]] - W.x[a] };
				const sum = D.pathSum(df, steps);
				lines_.push(`path of ${steps.length} edges from the corner (1, −1, −1) to the region centre: Σ df = <b>${fmt(sum)}</b> · f(end) − f(start) = <b>${fmt(fb)}</b> · ${agree(sum, fb)}`);
				note = 'Stokes in dimension 1: ∫_γ df = f(∂γ). The path is drawn on top of the solid. Apply d to get the gradient as a 1-form.';
			} else {
				const tets = D.ball(cx, centre(), params.radius);
				drawRegion(tets, null);
				const terms = tets.map((t) => ({ i: t, s: cx.tets[t].o }));
				const sumR = sumOf(W, terms);
				const total = sumOf(W, cx.tets.map((t, i) => ({ i, s: t.o })));
				lines_.push(`region: ${tets.length} tetrahedra · ∫<sub>R</sub> ρ = <b>${fmt(sumR)}</b> · over the whole ${cx.name}: <b>${fmt(total)}</b>`);
				note =
					cx.kind === 'torus'
						? `b₃ = 1 on T³: a 3-form is d of something exactly when its total is 0${Math.abs(total.x) < 1e-12 ? ' — this one is' : ''}. A closed 3-manifold has no net source.`
						: `b₃ = 0 here: every 3-form is d of a 2-form, and there are no 4-cells, so d of a 3-form is 0.`;
			}
		} else {
			slicePlane();
			drawArrows(k, w);
			if (k === 1) {
				const faces = D.patch(cx, axisIdx(), params.level, centre(), params.radius);
				const S = D.stokesPatch(cx, W, faces);
				const gold = new THREE.Color(GOLD);
				triangles(faces.map(({ i }) => toPlane(D.facePts(cx, i))), faces.map(() => [gold, gold, gold]), { opacity: 0.32 });
				tubes(S.boundary.map(({ i, s }) => { const [p, q] = toPlane(D.edgePts(cx, i)); return (s > 0 ? [p, q] : [q, p]) as [V3, V3]; }), GOLD, 0.011);
				lines_.push(`disc in the plane ${params.axis} = ${f6(planeCoord())}: ${faces.length} faces, normal +${params.axis}, boundary ${S.boundary.length} edges`);
				lines_.push(`Σ<sub>faces</sub> dA = <b>${fmt(S.interior)}</b> · ∮<sub>∂</sub> A = <b>${fmt(S.circulation)}</b> · ${agree(S.interior, S.circulation)}`);
				if (params.loops) {
					const cyc = D.cycles(cx, params.axis === 'z' ? params.level : Math.floor(cx.n / 2));
					const rows = cyc.map((L, j) => {
						tubes(L.steps.map(({ i, s }) => { const [p, q] = D.edgePts(cx, i); return (s > 0 ? [p, q] : [q, p]) as [V3, V3]; }), LOOP_COLOURS[j], 0.009);
						return `<span style="color:#${new THREE.Color(LOOP_COLOURS[j]).getHexString()}">${L.name}</span> ∮ = ${fmt(D.pathSum(W, L.steps))}`;
					});
					if (rows.length) lines_.push(`periods on the loops that bound nothing: ${rows.join(' · ')}`);
				}
				note =
					cx.kind === 'cube'
						? 'b₁ = 0: every closed 1-form on the cube is exact, so its harmonic part is 0.'
						: cx.kind === 'torus'
							? 'b₁ = 3: a closed form is exact exactly when its periods on the x-, y- and z-loops vanish. dx, dy, dz are harmonic.'
							: 'b₁ = 1: the loop around the tunnel bounds no surface in the region. The harmonic field circulates around it.';
				if (origin === 'dirac') drawMonopole(true);
			} else {
				const tets = D.ball(cx, centre(), params.radius);
				const Dv = D.divergence(cx, W, tets);
				drawRegion(tets, Dv);
				lines_.push(`region: ${tets.length / 6} cubes = ${tets.length} tetrahedra, ${Dv.boundary.length} boundary faces (colour: outward flux, orange out, blue in)${origin === 'monopole' ? ' · 4π = 12.566371' : ''}`);
				lines_.push(`Σ<sub>T</sub> d₂F = ∫<sub>R</sub> div F = <b>${fmt(Dv.interior)}</b> · ∮<sub>∂R</sub> F·n = <b>${fmt(Dv.flux)}</b> · ${agree(Dv.interior, Dv.flux)}`);
				if (cx.kind === 'torus') {
					const per = [0, 1, 2].map((a) => fmt(sumOf(W, D.patch(cx, a, params.level, [0, 0, 0], 99))));
					lines_.push(`flux through the coordinate 2-tori at level ${params.level} (closed, bound nothing): x: ${per[0]} · y: ${per[1]} · z: ${per[2]}`);
				}
				note =
					cx.kind === 'torus'
						? 'b₂ = 3: a divergence-free flux is a curl exactly when its fluxes through the three 2-tori vanish. dx∧dy has flux 4.'
						: `b₂ = 0: every divergence-free flux on the ${cx.name} is a curl.`;
				if (origin === 'monopole' || origin === 'dirac') {
					drawMonopole(origin === 'dirac');
					note =
						origin === 'monopole'
							? 'Each face flux is the solid angle it subtends: d₂B is 4π in the one tetrahedron holding the charge (red) and 0 elsewhere.'
							: 'd₁A equals B except on the faces the Dirac string pierces (red), where it is off by 4π. That is why d₂(d₁A) = 0 everywhere, charge or not.';
				}
			}
		}
		if (hodge) {
			const [a, b, c, d] = hodge.norms;
			const r = hodge.residuals;
			lines_.push(
				`Hodge: ‖ω‖ = ${a.toFixed(4)}, ‖dα‖ = ${b.toFixed(4)}, ‖δβ‖ = ${c.toFixed(4)}, ‖h‖ = ${d.toFixed(4)} (norm of the star)<br>` +
					`residuals: |dh| ${sci(r.dh)}, |δh| ${sci(r.deltah)}, orthogonality ${sci(r.orth)} · harmonic ${k}-forms here: b${'₁₂'[k - 1]} = ${hom.betti[k]}`,
			);
			lines_.push(
				`${MINOR}<span style="color:#999">Hodge star: the diagonal star of the barycentric dual. The circumcentric one is degenerate here: each Kuhn tetrahedron's ` +
					`circumcentre is the midpoint of its long diagonal, so the six in a cube share one, and that star would vanish on ${circ.zeroEdges} edges and ${circ.zeroFaces} faces. ` +
					`The harmonic forms depend on the star; how many there are does not.</span>`,
			);
		}
		if (notice) lines_.push(`<span style="color:#f07a6e">${notice}</span>`);
		lines_.push(`<span style="color:#999">${note}</span>`);
		lines_.push(`${MINOR}<span style="color:#999">The same calculus on surfaces, with the monopole on S²: <a href="#forms" style="pointer-events:auto;color:#6fb3f2">#forms</a></span>`);
		caption.innerHTML = lines_.filter((l) => !(narrow && l.startsWith(MINOR))).map((l) => l.replace(MINOR, '')).join('<br>');
	}

	const sumOf = (w: Cochain, terms: { i: number; s: number }[]): Num => {
		let x = 0;
		for (const { i, s } of terms) x += s * w.x[i];
		if (!w.q) return { x };
		const qv = D.qsum(terms.map(({ i, s }) => D.qscale(w.q![i], s)));
		return { x: D.qnum(qv), q: qv };
	};

	// Arrows for a 1- or 2-form near the slice plane
	function drawArrows(k: 1 | 2, w: Float64Array): void {
		const a = axisIdx(), s = planeCoord(), hh = h();
		const list: { p: V3; v: V3 }[] = [];
		if (params.arrows === ARROWS[0]) {
			// The layer of cubes just above the plane (just below at the top); the six
			// Whitney vectors of a cube's tetrahedra, averaged, at the cube's centre
			const layer = cx.periodic || params.level < cx.n ? params.level : cx.n - 1;
			const acc = new Map<number, { p: V3; v: V3; m: number }>();
			cx.tets.forEach((_, t) => {
				const c0 = cx.tets[t].w[0];
				if (c0[a] !== layer) return;
				const key = c0[0] * 4096 + c0[1] * 64 + c0[2];
				const u = k === 1 ? D.whitney1(cx, t, w) : D.whitney2(cx, t, w);
				const e = acc.get(key);
				if (e) (e.v = D.add(e.v, u), e.m++);
				else acc.set(key, { p: D.add(D.coord(cx, c0), [hh / 2, hh / 2, hh / 2]), v: u, m: 1 });
			});
			for (const { p, v, m } of acc.values()) list.push({ p, v: D.scale(v, 1 / m) });
		} else if (params.arrows === ARROWS[1]) {
			cx.tets.forEach((_, t) => {
				const ctr = D.centroid(D.tetPts(cx, t));
				let dz = ctr[a] - s;
				if (cx.periodic) dz -= 2 * Math.round(dz / 2);
				if (Math.abs(dz) > hh) return;
				const u = k === 1 ? D.whitney1(cx, t, w) : D.whitney2(cx, t, w);
				list.push({ p: ctr, v: u });
			});
		} else if (k === 1) {
			cx.edges.forEach((e, i) => {
				if (!e.w.every((x) => (cx.periodic ? x[a] % cx.n : x[a]) === params.level)) return;
				const [p, q] = toPlane(D.edgePts(cx, i));
				const d = D.sub(q, p), len = D.norm(d);
				list.push({ p: D.scale(D.add(p, q), 0.5), v: D.scale(d, w[i] / (len * len)) });
			});
		} else {
			cx.faces.forEach((f, i) => {
				if (!f.w.every((x) => (cx.periodic ? x[a] % cx.n : x[a]) === params.level)) return;
				const pts = toPlane(D.facePts(cx, i));
				const av = D.areaVec(cx, i), ar = D.norm(av);
				list.push({ p: D.centroid(pts), v: D.scale(av, w[i] / (ar * ar)) });
			});
		}
		// Length ∝ |value| up to a cap, so one singular cell (the monopole) does not shrink the rest
		const mags = list.map((x) => D.norm(x.v));
		const sc = robust(mags, 0.8);
		// A part that is zero up to rounding (h on the cube, say) is not magnified into noise
		if (D.maxAbs(w) <= 1e-9 * Math.max(1e-300, D.maxAbs(current.x))) return;
		const L = (0.95 * hh * params.arrowScale) / sc;
		const out: { p: V3; v: V3; c: THREE.Color }[] = [];
		list.forEach(({ p, v }, i) => {
			let len = mags[i] * L;
			if (len < 0.08 * hh) return;
			len = Math.min(len, 1.5 * hh * params.arrowScale);
			const c = ARROW_LO.clone().lerp(ARROW_HI, Math.min(1, mags[i] / sc) ** 0.8);
			out.push({ p, v: D.scale(v, len / mags[i]), c });
		});
		arrows(out, 0.038 * hh);
	}

	// A ball of tetrahedra: faint edges, boundary faces translucent (coloured by outward flux for 2-forms)
	function drawRegion(tets: number[], Dv: D.Divergence | null): void {
		const inR = new Set(tets);
		const out = new Map<number, number>();
		if (Dv) for (const { i, s } of Dv.boundary) out.set(i, s);
		const W = displayedCochain();
		const fluxDens = Dv ? Dv.boundary.map(({ i, s }) => (s * W.x[i]) / D.norm(D.areaVec(cx, i))) : [];
		const sc = robust(fluxDens);
		const dens = new Map(Dv ? Dv.boundary.map(({ i }, j) => [i, fluxDens[j]]) : []);
		const tris: V3[][] = [], cols: THREE.Color[][] = [];
		const edgeSet = new Set<number>();
		const wire: [V3, V3][] = [];
		const gold = new THREE.Color(GOLD);
		const TRI: [number, number, number][] = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
		const PAIRS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
		for (const t of tets) {
			const p = D.tetPts(cx, t);
			cx.tets[t].e.forEach((e, j) => {
				if (edgeSet.has(e)) return;
				edgeSet.add(e);
				wire.push([p[PAIRS[j][0]], p[PAIRS[j][1]]]);
			});
			cx.tets[t].f.forEach((f, m) => {
				const isBoundary = Dv ? out.has(f) : !cx.faceTets[f].every((u) => inR.has(u)) || cx.faceTets[f].length === 1;
				if (!isBoundary) return;
				tris.push(TRI[m].map((i) => p[i]));
				const c = Dv ? diverging(dens.get(f)! / sc, new THREE.Color()).lerp(gold, 0.12) : gold;
				cols.push([c, c, c]);
			});
		}
		lines(wire, GOLD, 0.16);
		triangles(tris, cols, { opacity: Dv ? 0.42 : 0.26 });
	}

	function drawMonopole(withString: boolean): void {
		const m = D.monopoleAt(cx);
		const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: RED }));
		ball.position.set(...m);
		overlay.add(ball);
		if (!withString) return;
		tubes([[m, [m[0], m[1], -1]]], RED, 0.008, true);
		if (current.deg === 2) {
			const red = new THREE.Color(RED);
			const fs = D.diracStringFaces(cx);
			triangles(fs.map(({ face }) => D.facePts(cx, face)), fs.map(() => [red, red, red]), { opacity: 0.8 });
			const mesh = overlay.children[overlay.children.length - 1] as THREE.Mesh;
			(mesh.material as THREE.Material).depthTest = false;
			mesh.renderOrder = 12;
		}
	}

	// --- GUI --------------------------------------------------------------------------

	const info = { cells: '', chi: '', betti: '', ranks: '', dd: '', star: 'barycentric, diagonal', circ: '' };
	gui.add(params, 'mesh', Object.keys(MESHES)).name('region').onChange(() => {
		const c = CENTRE[MESHES[params.mesh]];
		[params.cx, params.cy, params.cz] = c;
		buildMesh();
	});
	gui.add(params, 'n', 3, 8, 1).name('resolution n').onFinishChange(() => buildMesh());
	gui.add(params, 'degree', Object.keys(DEGREES)).name('degree k').onChange(() => refreshFields());
	let fieldCtrl = gui.add(params, 'field', {}).name('field');
	gui.add({ applyD }, 'applyD').name('apply d  (grad → curl → div)');
	gui.add({ resetField }, 'resetField').name('reset to the sampled field');
	gui.add({ decompose }, 'decompose').name('Hodge decompose ω = dα + δβ + h');
	const compCtrl = gui.add(params, 'component', COMPONENTS).name('show').onChange(() => draw());

	const view = gui.addFolder('slice and arrows');
	view.add(params, 'axis', AXES).name('slice normal').onChange(() => draw());
	const levelCtrl = view.add(params, 'level', 0, params.n, 1).name('slice level').onChange(() => draw());
	view.add(params, 'arrows', ARROWS).onChange(() => draw());
	view.add(params, 'arrowScale', 0.3, 2.5, 0.05).name('arrow scale').onChange(() => draw());
	view.add(params, 'loops').name('show H₁ loops').onChange(() => draw());

	const reg = gui.addFolder('region');
	reg.add(params, 'radius', 0.05, 2, 0.01).name('size (radius)').onChange(() => draw()).listen();
	reg.add(params, 'cx', -1, 1, 0.01).name('centre x').onChange(() => draw()).listen();
	reg.add(params, 'cy', -1, 1, 0.01).name('centre y').onChange(() => draw()).listen();
	reg.add(params, 'cz', -1, 1, 0.01).name('centre z').onChange(() => draw()).listen();
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	const growCtrl = reg.add(params, 'grow').name('grow and shrink');
	const labelGrow = (): void => void growCtrl.name(reduced.matches ? 'grow (in steps: reduced motion)' : 'grow and shrink');
	labelGrow();
	reduced.addEventListener('change', labelGrow);

	const cplx = gui.addFolder('complex (exact)');
	cplx.add(info, 'cells').name('V · E · F · T').disable().listen();
	cplx.add(info, 'chi').name('χ = V − E + F − T').disable().listen();
	cplx.add(info, 'betti').name('Betti b₀…b₃').disable().listen();
	cplx.add(info, 'ranks').name('rank d₀ · d₁ · d₂').disable().listen();
	cplx.add(info, 'dd').name('d∘d = 0').disable().listen();
	cplx.add(info, 'star').name('Hodge star ⋆').disable().listen();
	cplx.add(info, 'circ').name('circumcentric ⋆ zeros').disable().listen();
	if (innerWidth < 700) (view.close(), reg.close(), cplx.close());
	if (narrow) gui.close();

	function syncGui(): void {
		compCtrl.show(!!hodge);
		gui.controllersRecursive().forEach((c) => c.updateDisplay());
	}

	buildMesh();

	let phase = 0, stepClock = 0;
	return {
		update(dt) {
			if (!params.grow) return;
			if (reduced.matches) {
				stepClock += dt;
				if (stepClock < 1.6) return;
				stepClock = 0;
				params.radius = params.radius >= 1.9 ? 0.2 : Math.round((params.radius + 0.3) * 100) / 100;
			} else {
				phase += dt * 0.3;
				params.radius = 0.1 + 1.7 * (0.5 - 0.5 * Math.cos(phase));
			}
			draw();
		},
	};
};
