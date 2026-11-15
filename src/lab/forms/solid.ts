import * as THREE from 'three';
import * as D from './dec3';
import type { Cochain, Complex, Deg, Num, V3 } from './dec3';
import { arrows, clear, colourMap, diverging, GOLD, lines, LOOP_COLORS, RED, robust, triangles, tubes } from './draw';
import type { Host, World } from './host';
import { action, type Fact, group, num, type PanelData, type Part, PART_COLOR, pick, range, tabs, toggle } from './ui';

// The solid: a meshed region of space with the whole chain
// Ω⁰ --grad--> Ω¹ --curl--> Ω² --div--> Ω³ on tetrahedra (dec3.ts). The tab
// chooses the degree; the slice cuts the solid open and carries the arrows of
// a 1- or 2-form; a ball (or a disc in the slice, for 1-forms) is the region
// on which the panel checks the matching Stokes theorem, exactly in
// rationals. 1- and 2-forms are split ω = dα + δβ + h like on the surface.

export type Region = 'cube' | 'torus' | 'tunnel';
export type Arrows = 'cube' | 'tet' | 'cells';
export interface SolidParams {
	region: Region;
	n: number;
	degree: Deg;
	field: string; // a source id, or 'h<k>-<i>' for the harmonic basis
	part: Part;
	axis: 0 | 1 | 2;
	level: number;
	radius: number;
	arrows: Arrows;
	loops: boolean;
	grow: boolean;
}
export interface SolidApi extends World {
	readonly params: Readonly<SolidParams>;
	set(patch: Partial<SolidParams>): void;
	applyD(): void;
	reset(): void;
}

const REGIONS: [Region, string][] = [['cube', 'cube'], ['torus', '3-torus T³'], ['tunnel', 'cube with a tunnel']];
const DEGREES: [string, string][] = [['0', '0 · functions'], ['1', '1 · circulations'], ['2', '2 · fluxes'], ['3', '3 · densities']];
const OPERATOR = ['grad', 'curl', 'div'];
const CELLS = ['vertices', 'edges', 'faces', 'tetrahedra'];
const CENTRE: Record<Region, V3> = { cube: [0, 0, 0], torus: [0, 0, 0], tunnel: [0.62, 0, 0] };
const AXES = 'xyz';
const SUB = '₀₁₂₃';
const TRI: [number, number, number][] = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
const PAIRS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];

// An exact value when it is a small fraction, else a decimal
function fmt(v: Num): string {
	if (v.q && v.q.d < 1000000n && v.q.n < 10n ** 12n && v.q.n > -(10n ** 12n)) {
		const s = D.qstr(v.q);
		return v.q.d === 1n ? s : `${s} ≈ ${num(v.x)}`;
	}
	return num(v.x);
}
const agree = (a: Num, b: Num): Fact =>
	a.q && b.q
		? D.qeq(a.q, b.q)
			? { k: 'equal', v: '✓ as rationals', tone: 'ok' }
			: { k: 'equal', v: '✗', tone: 'bad' }
		: { k: 'equal', v: `✓ to ${Math.abs(a.x - b.x).toExponential(0)}`, tone: Math.abs(a.x - b.x) < 1e-9 * Math.max(1, Math.abs(a.x)) ? 'ok' : 'bad' };

export function mountSolid(host: Host): SolidApi {
	const { scene, camera, canvas, panel } = host;
	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2;
	world.scale.setScalar(1.45);
	scene.add(world);
	const overlay = new THREE.Group();
	world.add(overlay);
	// An invisible copy of the slice, for clicks
	const sliceHit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
	world.add(sliceHit);

	const params: SolidParams = { region: 'cube', n: 6, degree: 2, field: 'source', part: 'form', axis: 2, level: 3, radius: 0.7, arrows: 'cube', loops: true, grow: false };
	let cx!: Complex, hom!: D.Homology, circ!: ReturnType<typeof D.circumDegeneracy>;
	let stars: D.Stars | null = null;
	let harmonic: Partial<Record<1 | 2, { name: string; h: Float64Array }[]>> = {};
	let current!: Cochain;
	let label = '', origin = 'source', dCount = 0, notice = '';
	let hodge: D.Hodge | null = null;
	let commuteOk: boolean | undefined;
	let centre: V3 = [...CENTRE.cube];
	const getStars = (): D.Stars => (stars ??= D.barycentricStars(cx));
	const getHarmonic = (k: 1 | 2): { name: string; h: Float64Array }[] => (harmonic[k] ??= D.harmonicBasis(cx, getStars(), k));
	const sourceOf = (id: string): D.Source | undefined => D.SOURCES.find((s) => s.id === id);

	function fieldOptions(): [string, string][] {
		const k = params.degree;
		const out: [string, string][] = D.SOURCES.filter((s) => s.deg === k && s.meshes.includes(cx.kind)).map((s) => [s.id, s.name]);
		if ((k === 1 || k === 2) && hom.betti[k] > 0) D.cohomologyReps(cx, k).forEach((r, i) => out.push([`h${k}-${i}`, `harmonic h${i + 1} (the class of ${r.name})`]));
		return out;
	}

	// --- Controls ------------------------------------------------------------------------------

	const degreeTabs = tabs(host.tabs, 'degree', DEGREES, String(params.degree), (v) => api.set({ degree: Number(v) as Deg }));
	const what = group(host.bar);
	const regionPick = pick(what, 'region', REGIONS, params.region, (v) => api.set({ region: v }));
	const fieldPick = pick(what, 'field', [], params.field, (v) => api.set({ field: v }));
	const nRange = range(what, 'mesh', { min: 3, max: 8, step: 1, value: params.n }, null, (v) => api.set({ n: v }));
	const ops = group(host.bar);
	const dButton = action(ops, 'apply d', 'Take the exterior derivative: one degree up', () => api.applyD());
	const resetButton = action(ops, 'reset', 'Back to the sampled field', () => api.reset());
	const view = group(host.bar);
	const axisPick = pick(view, 'slice ⟂', [['0', 'x'], ['1', 'y'], ['2', 'z']], String(params.axis), (v) => api.set({ axis: Number(v) as 0 | 1 | 2 }));
	const levelRange = range(view, 'at', { min: 0, max: params.n, step: 1, value: params.level }, (v) => api.set({ level: v }));
	const arrowsPick = pick<Arrows>(view, 'arrows', [['cube', 'one per cube'], ['tet', 'one per tetrahedron'], ['cells', 'values on cells']], params.arrows, (v) => api.set({ arrows: v }));
	const loopsT = toggle(view, 'loops', 'Loops that bound no surface in the region: the generators of H₁', () => api.set({ loops: !params.loops }));
	const radiusR = range(view, 'region', { min: 0.05, max: 2, step: 0.01, value: params.radius, format: (v) => v.toFixed(2) }, (v) => {
		params.radius = v;
		params.grow = false;
		growT.set(false);
		draw();
	});
	const growT = toggle(view, 'grow', 'Grow and shrink the region', () => api.set({ grow: !params.grow }));

	function syncControls(): void {
		degreeTabs.set(String(params.degree));
		regionPick.set(params.region);
		fieldPick.setOptions(fieldOptions(), params.field);
		nRange.set(params.n);
		const k = current.deg;
		dButton.innerHTML = k < 3 ? `apply d <small>→ ${OPERATOR[k]}</small>` : 'apply d';
		dButton.disabled = k === 3;
		resetButton.disabled = dCount === 0;
		axisPick.set(String(params.axis));
		levelRange.set(params.level, cx.periodic ? params.n - 1 : params.n);
		arrowsPick.set(params.arrows);
		arrowsPick.el.hidden = !(k === 1 || k === 2);
		loopsT.el.hidden = k !== 1;
		loopsT.set(params.loops);
		radiusR.set(params.radius);
		growT.set(params.grow);
		if (host.isActive())
			host.hint(k === 0 || k === 3 ? 'drag to turn · the solid is cut open at the slice · click the slice to move the region' : 'drag to turn · click the slice to move the region');
	}

	// --- State ------------------------------------------------------------------------------------

	function buildMesh(): void {
		cx = D.build(params.region, params.n);
		hom = D.homology(cx);
		circ = D.circumDegeneracy(cx);
		stars = null;
		harmonic = {};
		params.level = Math.min(params.level, cx.periodic ? params.n - 1 : params.n);
		refreshField();
	}
	function refreshField(): void {
		const opts = fieldOptions();
		if (!opts.some(([id]) => id === params.field)) params.field = opts[0][0];
		resetField();
	}
	function resetField(): void {
		const s = sourceOf(params.field);
		if (s) {
			current = s.sample(cx);
			label = s.name;
			commuteOk = D.commutes(cx, s);
		} else {
			const [kk, i] = params.field.slice(1).split('-').map(Number) as [1 | 2, number];
			const b = getHarmonic(kk)[i];
			current = { deg: kk, x: b.h };
			label = `harmonic h${i + 1} (the class of ${b.name})`;
			commuteOk = undefined;
		}
		origin = params.field;
		dCount = 0;
		notice = '';
		decompose();
	}
	function decompose(): void {
		hodge = current.deg === 1 || current.deg === 2 ? D.hodge(cx, getStars(), current) : null;
		if (!hodge) params.part = 'form';
	}
	const displayed = (): Float64Array => (!hodge || params.part === 'form' ? current.x : hodge[params.part]);
	const displayedCochain = (): Cochain => (hodge && params.part !== 'form' ? { deg: current.deg, x: displayed() } : current);

	// --- Drawing ----------------------------------------------------------------------------------

	const h = (): number => 2 / cx.n;
	const planeCoord = (): number => (2 * params.level) / cx.n - 1;
	// On T³ a simplex may be stored at the translate x = 1 of the plane x = −1; bring it to the slice
	const toPlane = (pts: V3[]): V3[] =>
		!cx.periodic
			? pts
			: pts.map((p) => {
					const q = [...p] as V3;
					if (Math.abs(q[params.axis] - planeCoord()) > 1) q[params.axis] -= 2 * Math.sign(q[params.axis] - planeCoord());
					return q;
				});
	const edgeArrow = ({ i, s }: { i: number; s: number }): [V3, V3] => {
		const [p, q] = D.edgePts(cx, i);
		return (s > 0 ? [p, q] : [q, p]) as [V3, V3];
	};

	function box(): void {
		const segs: [V3, V3][] = [];
		for (const a of [0, 1, 2])
			for (const s of [-1, 1])
				for (const t of [-1, 1]) {
					const p: V3 = [0, 0, 0], q: V3 = [0, 0, 0];
					const [b, c] = [0, 1, 2].filter((x) => x !== a);
					p[a] = -1;
					q[a] = 1;
					p[b] = q[b] = s;
					p[c] = q[c] = t;
					segs.push([p, q]);
				}
		lines(overlay, segs, cx.periodic ? 0x8a8aa6 : 0x5a5a6e, cx.periodic ? 0.9 : 0.8);
		if (cx.hole) {
			const [a, b] = cx.hole.map((i) => (2 * i) / cx.n - 1);
			const sq: [number, number][] = [[a, a], [b, a], [b, b], [a, b]];
			const segs2: [V3, V3][] = [];
			sq.forEach(([x, y], i) => {
				const [x2, y2] = sq[(i + 1) % 4];
				segs2.push([[x, y, -1], [x, y, 1]], [[x, y, -1], [x2, y2, -1]], [[x, y, 1], [x2, y2, 1]]);
			});
			lines(overlay, segs2, 0x9a7a52, 0.9);
		}
		const o: V3 = [-1.12, -1.12, -1.12];
		[0xd06060, 0x60b070, 0x6080d0].forEach((col, a) => {
			const e: V3 = [...o] as V3;
			e[a] += 0.35;
			lines(overlay, [[o, e]], col);
		});
	}
	function slicePlane(): void {
		const a = params.axis, s = planeCoord();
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
		triangles(overlay, [[quad[0], quad[1], quad[2]], [quad[0], quad[2], quad[3]]], [[col, col, col], [col, col, col]], { opacity: 0.07 });
		lines(overlay, quad.map((p, i) => [p, quad[(i + 1) % 4]] as [V3, V3]), 0x8fa0c0, 0.5);
	}
	function placeSliceHit(): void {
		const s = planeCoord();
		sliceHit.position.set(0, 0, 0);
		sliceHit.rotation.set(0, 0, 0);
		if (params.axis === 2) sliceHit.position.z = s;
		else if (params.axis === 0) (sliceHit.rotation.y = Math.PI / 2, (sliceHit.position.x = s));
		else (sliceHit.rotation.x = Math.PI / 2, (sliceHit.position.y = s));
	}
	// The tetrahedra on the kept side of the slice, as a solid
	function solidBody(colourOf: (t: number, local: number) => THREE.Color): void {
		const a = params.axis, s = planeCoord();
		const kept = new Uint8Array(cx.tets.length);
		cx.tets.forEach((_, t) => (kept[t] = D.centroid(D.tetPts(cx, t))[a] < s + 1e-9 ? 1 : 0));
		const tris: V3[][] = [], cols: THREE.Color[][] = [], wire: [V3, V3][] = [];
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
		triangles(overlay, tris, cols);
		lines(overlay, wire, 0x000000, 0.22);
	}
	// A ball of tetrahedra: faint edges, boundary faces translucent (coloured by outward flux for 2-forms)
	function region(tets: number[], Dv: D.Divergence | null): void {
		const inR = new Set(tets);
		const out = new Map<number, number>();
		if (Dv) for (const { i, s } of Dv.boundary) out.set(i, s);
		const W = displayedCochain();
		const fluxDens = Dv ? Dv.boundary.map(({ i, s }) => (s * W.x[i]) / D.norm(D.areaVec(cx, i))) : [];
		const sc = robust(fluxDens);
		const dens = new Map(Dv ? Dv.boundary.map(({ i }, j) => [i, fluxDens[j]]) : []);
		const tris: V3[][] = [], cols: THREE.Color[][] = [], wire: [V3, V3][] = [];
		const edgeSet = new Set<number>();
		const gold = new THREE.Color(GOLD);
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
				const c = Dv ? diverging(dens.get(f)! / sc).lerp(gold, 0.12) : gold;
				cols.push([c, c, c]);
			});
		}
		lines(overlay, wire, GOLD, 0.16);
		triangles(overlay, tris, cols, { opacity: Dv ? 0.42 : 0.26 });
	}
	function monopole(withString: boolean): void {
		const m = D.monopoleAt(cx);
		const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: RED }));
		ball.position.set(...m);
		overlay.add(ball);
		if (!withString) return;
		tubes(overlay, [[m, [m[0], m[1], -1]]], RED, 0.008);
		if (current.deg === 2) {
			const red = new THREE.Color(RED);
			const fs = D.diracStringFaces(cx);
			triangles(overlay, fs.map(({ face }) => D.facePts(cx, face)), fs.map(() => [red, red, red]), { opacity: 0.8, onTop: true });
		}
	}
	// Arrows for a 1- or 2-form near the slice, coloured from dark to the colour of the part shown
	function fieldArrows(k: 1 | 2, w: Float64Array): void {
		const a = params.axis, s = planeCoord(), hh = h();
		const list: { p: V3; v: V3 }[] = [];
		if (params.arrows === 'cube') {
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
		} else if (params.arrows === 'tet') {
			cx.tets.forEach((_, t) => {
				const ctr = D.centroid(D.tetPts(cx, t));
				let dz = ctr[a] - s;
				if (cx.periodic) dz -= 2 * Math.round(dz / 2);
				if (Math.abs(dz) > hh) return;
				list.push({ p: ctr, v: k === 1 ? D.whitney1(cx, t, w) : D.whitney2(cx, t, w) });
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
		if (D.maxAbs(w) <= 1e-9 * Math.max(1e-300, D.maxAbs(current.x))) return; // a part that is zero up to rounding
		const mags = list.map((x) => D.norm(x.v));
		const sc = robust(mags, 0.8);
		const L = (0.95 * hh) / sc;
		const hi = new THREE.Color(PART_COLOR[params.part]), lo = hi.clone().multiplyScalar(0.3);
		const out: { p: V3; v: V3; c: THREE.Color }[] = [];
		list.forEach(({ p, v }, i) => {
			let len = mags[i] * L;
			if (len < 0.08 * hh) return;
			len = Math.min(len, 1.5 * hh);
			out.push({ p, v: D.scale(v, len / mags[i]), c: lo.clone().lerp(hi, Math.min(1, mags[i] / sc) ** 0.8) });
		});
		arrows(overlay, out, 0.038 * hh);
	}

	const sumOf = (w: Cochain, terms: { i: number; s: number }[]): Num => {
		let x = 0;
		for (const { i, s } of terms) x += s * w.x[i];
		if (!w.q) return { x };
		const qv = D.qsum(terms.map(({ i, s }) => D.qscale(w.q![i], s)));
		return { x: D.qnum(qv), q: qv };
	};

	function draw(): void {
		if (!host.isActive()) return;
		clear(overlay);
		box();
		placeSliceHit();
		const k = current.deg;
		const w = displayed(), W = displayedCochain();
		const src = sourceOf(origin);
		const [V, E, F, T] = D.counts(cx);
		const facts: Fact[] = [];
		let foot = '';
		let legend: PanelData['legend'] = { ramp: 'none', text: '' };

		if (k === 0 || k === 3) {
			const vals = Array.from(w);
			if (k === 0) {
				const cm = colourMap(vals);
				solidBody((t, i) => cm.colour(w[cx.tets[t].v[i]]));
				const a = D.nearestVertex(cx, [1, -1, -1]), b = D.nearestVertex(cx, centre);
				const steps = D.edgePath(cx, a, b);
				const df = D.d(cx, W);
				const vs = D.pathVerts(cx, a, steps);
				tubes(overlay, steps.map(edgeArrow), GOLD, 0.012, true);
				const end = vs[vs.length - 1];
				const fb: Num = W.q ? { x: D.qnum(D.qsub(W.q[end], W.q[a])), q: D.qsub(W.q[end], W.q[a]) } : { x: W.x[end] - W.x[a] };
				const sum = D.pathSum(df, steps);
				facts.push({ k: 'Σ df along the path', v: fmt(sum) }, { k: 'f(end) − f(start)', v: fmt(fb) }, agree(sum, fb), { k: 'path', v: `${steps.length} edges, corner to region centre`, tone: 'muted' });
				foot = 'The fundamental theorem for gradients: ∫ df along a path is f at its ends. Apply d to get the gradient as a 1-form.';
				legend = { ramp: cm.ramp, lo: num(cm.lo, 1, 2), hi: num(cm.hi, 1, 2), text: 'Colour: the value at each vertex. Everything beyond the slice is cut away. Gold: the path.' };
			} else {
				const densV = vals.map((v, t) => (v * cx.tets[t].o) / D.tetVolume(cx));
				const cm = colourMap(densV);
				solidBody((t) => cm.colour(densV[t]));
				const tets = D.ball(cx, centre, params.radius);
				region(tets, null);
				const sumR = sumOf(W, tets.map((t) => ({ i: t, s: cx.tets[t].o })));
				const total = sumOf(W, cx.tets.map((t, i) => ({ i, s: t.o })));
				facts.push({ k: '∫ ρ over the region', v: fmt(sumR) }, { k: `∫ ρ over the ${cx.name}`, v: fmt(total) }, { k: 'region', v: `${tets.length} tetrahedra`, tone: 'muted' });
				foot =
					cx.kind === 'torus'
						? `b₃ = 1 on T³: a 3-form is d of a 2-form exactly when its total is 0${Math.abs(total.x) < 1e-12 ? ', as here' : ''}. A closed 3-manifold has no net source.`
						: 'b₃ = 0 here: every 3-form is d of a 2-form. There are no 4-cells, so d of a 3-form is 0.';
				legend = { ramp: cm.ramp, lo: num(cm.lo, 1, 2), hi: num(cm.hi, 1, 2), text: 'Colour: the density in each tetrahedron. Gold: the region.' };
			}
		} else {
			slicePlane();
			fieldArrows(k, w);
			if (k === 1) {
				const faces = D.patch(cx, params.axis, params.level, centre, params.radius);
				const S = D.stokesPatch(cx, W, faces);
				const gold = new THREE.Color(GOLD);
				triangles(overlay, faces.map(({ i }) => toPlane(D.facePts(cx, i))), faces.map(() => [gold, gold, gold]), { opacity: 0.32 });
				tubes(overlay, S.boundary.map(({ i, s }) => { const [p, q] = toPlane(D.edgePts(cx, i)); return (s > 0 ? [p, q] : [q, p]) as [V3, V3]; }), GOLD, 0.011, true);
				facts.push({ k: 'Σ dω over the disc', v: fmt(S.interior) }, { k: '∮ ω around it', v: fmt(S.circulation) }, agree(S.interior, S.circulation));
				if (params.loops) {
					const cyc = D.cycles(cx, params.axis === 2 ? params.level : Math.floor(cx.n / 2));
					cyc.forEach((Lp, j) => {
						const c = LOOP_COLORS[j % LOOP_COLORS.length];
						tubes(overlay, Lp.steps.map(edgeArrow), c, 0.009, true);
						facts.push({ k: `<span style="color:#${new THREE.Color(c).getHexString()}">∮</span> ${Lp.name}`, v: fmt(D.pathSum(W, Lp.steps)) });
					});
				}
				foot =
					cx.kind === 'cube'
						? 'b₁ = 0: every closed 1-form on the cube is exact, so h = 0.'
						: cx.kind === 'torus'
							? 'b₁ = 3: a closed form is exact exactly when its periods round the x-, y- and z-loops vanish.'
							: 'b₁ = 1: the loop round the tunnel bounds no surface in the region, and the harmonic field circulates round it.';
				if (origin === 'dirac') monopole(true);
				legend = { ramp: 'none', text: 'Arrows: the field near the slice. Gold: a disc in the slice and its boundary. Coloured: loops that bound nothing.' };
			} else {
				const tets = D.ball(cx, centre, params.radius);
				const Dv = D.divergence(cx, W, tets);
				region(tets, Dv);
				facts.push({ k: '∫ div F over the ball', v: fmt(Dv.interior) }, { k: '∮ F·n out of it', v: fmt(Dv.flux) }, agree(Dv.interior, Dv.flux));
				if (cx.kind === 'torus') {
					[0, 1, 2].forEach((a) => facts.push({ k: `flux through the ${AXES[a]}-torus`, v: fmt(sumOf(W, D.patch(cx, a, params.level, [0, 0, 0], 99))) }));
				}
				foot = cx.kind === 'torus' ? 'b₂ = 3: a divergence-free flux is a curl exactly when its fluxes through the three 2-tori vanish.' : `b₂ = 0: every divergence-free flux on the ${cx.name} is a curl.`;
				if (origin === 'monopole' || origin === 'dirac') {
					monopole(origin === 'dirac');
					foot =
						origin === 'monopole'
							? 'Each face flux is the solid angle it subtends: d₂B is 4π in the one tetrahedron holding the charge (red), 0 elsewhere.'
							: 'd₁A equals B except on the faces the Dirac string pierces (red), where it is off by 4π.';
				}
				legend = { ramp: 'diverging', lo: 'in', hi: 'out', text: 'Arrows: the flux near the slice. Ball: the region, its faces coloured by outward flux.' };
			}
		}
		if (src?.poly && commuteOk !== undefined && dCount <= 1) {
			const cells = CELLS[Math.min(3, k + (dCount === 0 ? 1 : 0))];
			facts.push({ k: 'sampling commutes with d', v: `${commuteOk ? '✓' : '✗'} on all ${cells}`, tone: commuteOk ? 'ok' : 'bad' });
		}
		if (dCount >= 2) facts.push({ k: 'd∘d', v: current.q ? (current.q.every(D.qzero) ? '✓ every entry exactly 0' : '✗ nonzero') : `max |entry| ${D.maxAbs(current.x).toExponential(1)}`, tone: current.q && current.q.every(D.qzero) ? 'ok' : 'muted' });
		if (hodge) facts.push({ k: 'parts orthogonal', v: `✓ to ${hodge.residuals.orth.toExponential(0)}`, tone: hodge.residuals.orth < 1e-8 ? 'ok' : 'bad' });

		const nrm = hodge?.norms;
		panel.render({
			title: `${label}`,
			note: `A ${k}-form on the ${cx.name}${src && dCount === 0 ? `: ${src.note}` : ''}.`,
			split: nrm ? { total: nrm[0] ** 2, exact: nrm[1] ** 2, coexact: nrm[2] ** 2, harmonic: nrm[3] ** 2, part: params.part } : undefined,
			facts,
			foot: notice || foot,
			complex: {
				dims: [V, E, F, T],
				ranks: hom.ranks,
				names: CELLS,
				chi: D.euler(cx),
				star: `Ranks are exact, over ℚ. The Hodge star is the barycentric one: the circumcentric star of this mesh vanishes on ${circ.zeroEdges} edges and ${circ.zeroFaces} faces.`,
			},
			legend,
		});
	}

	// --- Pointer: click the slice to move the region ---------------------------------------------

	const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
	let down: { x: number; y: number } | null = null;
	canvas.addEventListener('pointerdown', (e) => host.isActive() && (down = { x: e.clientX, y: e.clientY }));
	canvas.addEventListener('pointerup', (e) => {
		if (!host.isActive() || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
		const r = canvas.getBoundingClientRect();
		ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, camera);
		const hit = ray.intersectObject(sliceHit)[0];
		if (!hit) return;
		const p = world.worldToLocal(hit.point.clone());
		centre = [p.x, p.y, p.z].map((x) => Math.max(-1, Math.min(1, x))) as V3;
		centre[params.axis] = planeCoord();
		draw();
	});

	// --- The world ------------------------------------------------------------------------------

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let phase = 0, stepClock = 0;
	const api: SolidApi = {
		get params() {
			return params;
		},
		get part() {
			return params.part;
		},
		home: { position: new THREE.Vector3(3.0, 3.3, 4.1).multiplyScalar(host.narrow ? 1.8 : 1), target: new THREE.Vector3() },
		setPart(p) {
			if (hodge) api.set({ part: p });
		},
		show(on) {
			world.visible = on;
			if (on) {
				syncControls();
				draw();
			}
		},
		frame(dt) {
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
			radiusR.set(params.radius);
			draw();
		},
		set(patch) {
			const regionChanged = (patch.region !== undefined && patch.region !== params.region) || (patch.n !== undefined && patch.n !== params.n);
			const degreeChanged = patch.degree !== undefined && patch.degree !== current.deg;
			const fieldChanged = patch.field !== undefined && patch.field !== params.field;
			if (patch.region && patch.region !== params.region) centre = [...CENTRE[patch.region]];
			if (patch.grow) phase = Math.acos(Math.max(-1, Math.min(1, 1 - (2 * (params.radius - 0.1)) / 1.7)));
			Object.assign(params, patch);
			if (regionChanged) buildMesh();
			else if (degreeChanged) refreshField();
			else if (fieldChanged) resetField();
			if (patch.part && !hodge) params.part = 'form';
			syncControls();
			draw();
		},
		applyD() {
			if (current.deg === 3) {
				notice = 'd of a 3-form is 0: there are no 4-dimensional cells for it to live on.';
				return draw();
			}
			const k = current.deg;
			current = D.d(cx, current.q && params.part === 'form' ? current : { deg: k, x: displayed() });
			label = `d${SUB[k]}(${label}) = ${OPERATOR[k]}`;
			dCount++;
			notice = '';
			params.degree = current.deg;
			params.part = 'form';
			decompose();
			syncControls();
			draw();
		},
		reset() {
			params.part = 'form';
			params.field = origin;
			params.degree = sourceOf(origin)?.deg ?? (Number(origin[1]) as Deg);
			resetField();
			syncControls();
			draw();
		},
	};
	buildMesh();
	return api;
}
