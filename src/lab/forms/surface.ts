import * as THREE from 'three';
import * as D from './dec';
import { balls, clear, GOLD, lines, LOOP_COLORS, NEG, POS, RED, robust, tubes, ZERO } from './draw';
import { Flow } from './flow';
import type { Host, World } from './host';
import { action, type Fact, group, num, type PanelData, type Part, PART_COLOR, PART_NAME, pick, range, tabs, toggle } from './ui';

// The surface: one triangulated surface and one 1-form on it, seen four ways.
// Hodge: ω = dα + δβ + h, each part as particles over its own scalar field,
// with Needham's stacks and the zeros of the field. Stokes on a region. Holes:
// the tree and cotree that count them. Path: a 0-form summed along a path.
// The brush draws a closed 1-form (the crossing cochain of the stroke), and
// hovering an edge shows its column of d₀ and row of d₁.

export type Mode = 'hodge' | 'stokes' | 'trees' | 'path';
export interface SurfaceParams {
	surface: D.SurfaceName;
	form: string; // a key of D.FORMS, 'drawn', or 'h:<i>' for the harmonic basis
	mode: Mode;
	part: Part;
	resolution: number;
	radius: number;
	grow: boolean;
	flow: boolean;
	zeros: boolean;
	stacks: boolean;
	brush: boolean;
}
export interface SurfaceApi extends World {
	readonly params: Readonly<SurfaceParams>;
	set(patch: Partial<SurfaceParams>): void;
	drawCurve(curve: (t: number) => D.V3, opts?: { samples?: number; closed?: boolean }): void;
	clearDrawing(): void;
	centre(p: D.V3): void;
	info(): { betti1: number; energy: D.Hodge['energy']; zeros: { plus: number; minus: number; sum: number } };
}

const SURFACES: [D.SurfaceName, string][] = [['hill', 'hill (a disc)'], ['sphere', 'sphere'], ['torus', 'torus'], ['pretzel', 'genus two']];
const MODES: [Mode, string][] = [['hodge', 'Hodge split'], ['stokes', 'Stokes'], ['trees', 'Holes'], ['path', 'Path']];
const RMAX: Record<D.SurfaceName, number> = { hill: 4.2, torus: 4.8, sphere: 2.05, pretzel: 5.4 };
const CENTRE: Record<D.SurfaceName, D.V3> = { hill: [0.4, -0.3, 0.8], torus: [1.7, 0, 0.65], sphere: [0, 0, 1], pretzel: [-1.12, -1, 0.4] };
const SCALE: Record<D.SurfaceName, number> = { hill: 1, torus: 1, sphere: 1.9, pretzel: 1 };
const TRAIL_COLOR: Record<Part, number> = { form: 0xffffff, exact: 0xd2e9ff, coexact: 0xc6ffe6, harmonic: 0xffffff };
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number): string => String(n).replace(/\d/g, (d) => SUBS[+d]);
const hex = (c: number): string => '#' + new THREE.Color(c).getHexString();

export function mountSurface(host: Host): SurfaceApi {
	const { scene, camera, canvas, panel } = host;
	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2; // math in z-up coordinates
	scene.add(world);
	const surfaceMesh = new THREE.Mesh(
		new THREE.BufferGeometry(),
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
	);
	world.add(surfaceMesh);
	const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 }));
	world.add(wire);
	const overlay = new THREE.Group(), hoverGroup = new THREE.Group();
	world.add(overlay, hoverGroup);
	const flow = new Flow(host.narrow ? 1100 : 2600);
	world.add(flow.object);
	const strokeLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: GOLD }));
	strokeLine.renderOrder = 3;
	world.add(strokeLine);

	const params: SurfaceParams = { surface: 'torus', form: 'mixed', mode: 'hodge', part: 'form', resolution: 18, radius: 1.2, grow: false, flow: true, zeros: false, stacks: false, brush: false };
	let mesh!: D.Mesh, st!: D.Stars, tc!: D.TreeCotree, hod!: D.Hodge;
	let defect: Float64Array = new Float64Array(0), inc: number[][] = [], meanEdge = 0.2;
	let basis: Float64Array[] | null = null;
	let drawn: Float64Array = new Float64Array(0), strokes: number[][] = [];
	let omega: Float64Array = new Float64Array(0), domega: Float64Array = new Float64Array(0);
	let partW: Float64Array = new Float64Array(0), faceX: Float64Array = new Float64Array(0), zeroIdx: Float64Array = new Float64Array(0);
	let centre: D.V3 = CENTRE[params.surface];
	let pathEnds: [number, number] = [0, 0], pickedEnd = 0, root = 0;

	// --- Controls ---------------------------------------------------------------------------

	const modeTabs = tabs(host.tabs, 'view', MODES, params.mode, (v) => api.set({ mode: v }));
	const what = group(host.bar);
	const surfacePick = pick(what, 'surface', SURFACES, params.surface, (v) => api.set({ surface: v }));
	const formPick = pick(what, '1-form', [], params.form, (v) => api.set({ form: v }));
	const meshRange = range(what, 'mesh', { min: 6, max: 34, step: 1, value: params.resolution }, null, (v) => api.set({ resolution: v }));
	const opts = group(host.bar);
	const flowT = toggle(opts, 'particles', 'Particles that follow the field of the part shown', () => api.set({ flow: !params.flow }));
	const stacksT = toggle(opts, 'stacks', "The part shown as a stack of layers (Needham): its integral along a curve is the number of layers crossed", () => api.set({ stacks: !params.stacks }));
	const zerosT = toggle(opts, 'zeros', 'Zeros of the field, with their Poincaré–Hopf index', () => api.set({ zeros: !params.zeros }));
	const radiusR = range(opts, 'region', { min: 0.05, max: RMAX[params.surface], step: 0.01, value: params.radius, format: (v) => v.toFixed(2) }, (v) => {
		params.radius = v;
		params.grow = false;
		growT.set(false);
		draw();
	});
	const growT = toggle(opts, 'grow', 'Grow and shrink the region', () => api.set({ grow: !params.grow }));
	const pen = group(host.bar);
	const brushT = toggle(pen, '✎ draw', 'Drag across the surface to draw. A stroke that ends near its start closes into a loop: a closed 1-form.', () => api.set({ brush: !params.brush }));
	const clearB = action(pen, 'clear', 'Remove the strokes drawn by hand', () => api.clearDrawing());

	function syncControls(): void {
		modeTabs.set(params.mode);
		surfacePick.set(params.surface);
		formPick.setOptions(formOptions(), params.form);
		meshRange.set(params.resolution);
		const hodge = params.mode === 'hodge', stokes = params.mode === 'stokes';
		for (const t of [flowT, stacksT, zerosT]) t.el.hidden = !hodge;
		radiusR.el.hidden = growT.el.hidden = !stokes;
		radiusR.set(params.radius, RMAX[params.surface]);
		flowT.set(params.flow);
		stacksT.set(params.stacks);
		zerosT.set(params.zeros);
		growT.set(params.grow);
		brushT.set(params.brush);
		clearB.disabled = !strokes.length;
		formPick.el.hidden = params.mode === 'trees' || params.mode === 'path';
		host.controls.enabled = !params.brush;
		canvas.classList.toggle('brush', params.brush);
		hint();
	}
	function hint(): void {
		if (!host.isActive()) return;
		host.hint(
			params.brush
				? '<b>Drawing</b> · drag across the surface; end near the start to close the loop'
				: { hodge: 'drag to turn · hover an edge to see its row and column of d', stokes: 'click the surface to move the region', trees: 'click a vertex to move the root', path: 'click two vertices to choose the ends' }[params.mode],
		);
	}

	function formOptions(): [string, string][] {
		const o: [string, string][] = D.FORMS_FOR[params.surface].map((k) => [k, D.FORMS[k].name]);
		for (let i = 0; i < (tc?.dualLoops.length ?? 0); i++) o.push([`h:${i}`, `harmonic basis h${subscript(i + 1)}`]);
		o.push(['drawn', strokes.length ? 'drawn by hand' : 'drawn by hand (use ✎ draw)']);
		return o;
	}

	// --- Building and computing ---------------------------------------------------------------

	function build(): void {
		mesh = D.surface(params.surface, params.resolution);
		st = D.stars(mesh, 'barycentric');
		tc = D.treeCotree(mesh, Math.min(root, mesh.pos.length - 1));
		defect = D.angleDefects(mesh).defect;
		inc = D.incidentFaces(mesh);
		basis = null;
		drawn = new Float64Array(mesh.edges.length);
		strokes = [];
		pathEnds = [0, mesh.pos.length - 1];
		meanEdge = mesh.edges.reduce((s, [a, b]) => s + D.norm(D.sub(mesh.pos[a], mesh.pos[b])), 0) / mesh.edges.length;
		world.scale.setScalar(SCALE[params.surface]);
		const normals: D.V3[] = mesh.pos.map(() => [0, 0, 0]);
		mesh.tris.forEach(([a, b, c]) => {
			const n = D.cross(D.sub(mesh.pos[b], mesh.pos[a]), D.sub(mesh.pos[c], mesh.pos[a]));
			for (const v of [a, b, c]) normals[v] = D.add(normals[v], n);
		});
		const p = new Float32Array(mesh.tris.length * 9), nn = new Float32Array(mesh.tris.length * 9);
		mesh.tris.forEach((tr, t) =>
			tr.forEach((v, k) => {
				p.set(mesh.pos[v], 9 * t + 3 * k);
				nn.set(D.scale(normals[v], 1 / (D.norm(normals[v]) || 1)), 9 * t + 3 * k);
			}),
		);
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
		g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length), 3));
		surfaceMesh.geometry.dispose();
		surfaceMesh.geometry = g;
		const w = new Float32Array(mesh.edges.length * 6);
		mesh.edges.forEach(([a, b], e) => (w.set(mesh.pos[a], 6 * e), w.set(mesh.pos[b], 6 * e + 3)));
		wire.geometry.dispose();
		wire.geometry = new THREE.BufferGeometry();
		wire.geometry.setAttribute('position', new THREE.BufferAttribute(w, 3));
		flow.setMesh(mesh);
		if (!formOptions().some(([k]) => k === params.form)) params.form = D.FORMS_FOR[params.surface][0];
		compute();
	}

	const harmonicBasis = (): Float64Array[] =>
		(basis ??= tc.dualLoops.map((faces) => {
			const z = new Float64Array(mesh.edges.length);
			D.addCrossings(mesh, z, faces);
			return D.harmonicOfClosed(mesh, st, z);
		}));

	function formCochain(): Float64Array {
		if (params.form === 'drawn') return Float64Array.from(drawn);
		if (params.form.startsWith('h:')) return Float64Array.from(harmonicBasis()[Number(params.form.slice(2))] ?? new Float64Array(mesh.edges.length));
		return D.cochain1(mesh, D.FORMS[params.form]);
	}
	function compute(): void {
		omega = formCochain();
		domega = D.dOf(mesh, omega);
		hod = D.hodge(mesh, st, omega);
		field();
	}
	// The cochain of the part shown, its Whitney field and the zeros of that field
	function field(): void {
		partW = params.part === 'form' ? omega : hod[params.part];
		faceX = D.sharp(mesh, partW);
		const area = mesh.tris.reduce((s, _, t) => s + D.triArea(mesh, t), 0);
		const ref = Math.sqrt(hod.energy.total / Math.max(1e-30, area));
		zeroIdx = params.zeros ? D.indices(mesh, faceX, defect, inc, 1e-7 * Math.max(ref, 1e-30)) : new Float64Array(0);
		flow.setField(D.vertexField(mesh, faceX), TRAIL_COLOR[params.part]);
		draw();
	}

	// --- Drawing ---------------------------------------------------------------------------

	const lift = (v: number, s = 0.5): D.V3 => {
		const n = inc[v].reduce<D.V3>((acc, t) => {
			const [a, b, c] = mesh.tris[t];
			return D.add(acc, D.cross(D.sub(mesh.pos[b], mesh.pos[a]), D.sub(mesh.pos[c], mesh.pos[a])));
		}, [0, 0, 0]);
		return D.add(mesh.pos[v], D.scale(n, (s * 0.1 * meanEdge) / (D.norm(n) || 1)));
	};
	const liftC = (t: number): D.V3 => {
		const [a, b, c] = mesh.tris[t];
		const n = D.cross(D.sub(mesh.pos[b], mesh.pos[a]), D.sub(mesh.pos[c], mesh.pos[a]));
		return D.add(D.centroid(mesh, t), D.scale(n, (0.06 * meanEdge) / (D.norm(n) || 1)));
	};
	const loopSegs = (verts: number[]): [D.V3, D.V3][] => verts.slice(1).map((v, i) => [lift(verts[i]), lift(v)]);
	const faceSegs = (faces: number[]): [D.V3, D.V3][] => faces.slice(1).map((t, i) => [liftC(faces[i]), liftC(t)]);

	const GOLDC = new THREE.Color(GOLD), DIM = new THREE.Color(0x0e0e14);
	function paint(value: (t: number, k: number) => number, scale: number, opts: { sequential?: boolean; region?: Uint8Array; dim?: number } = {}): void {
		const col = surfaceMesh.geometry.getAttribute('color') as THREE.BufferAttribute;
		const c = new THREE.Color();
		for (let t = 0; t < mesh.tris.length; t++)
			for (let k = 0; k < 3; k++) {
				const v = Math.max(-1, Math.min(1, value(t, k) / scale));
				if (opts.sequential) c.copy(ZERO).lerp(GOLDC, Math.abs(v) ** 0.8);
				else c.copy(ZERO).lerp(v < 0 ? NEG : POS, Math.abs(v) ** 0.7);
				if (opts.region?.[t]) c.lerp(GOLDC, 0.2).offsetHSL(0, 0, 0.05);
				if (opts.dim) c.lerp(DIM, opts.dim);
				col.setXYZ(3 * t + k, c.r, c.g, c.b);
			}
		col.needsUpdate = true;
	}
	const generators = (): { name: string; verts: number[] }[] =>
		params.surface === 'torus' && mesh.cycles
			? mesh.cycles.map((c, i) => ({ name: i ? 'b' : 'a', verts: c.verts }))
			: tc.loops.map((verts, i) => ({ name: `γ${subscript(i + 1)}`, verts }));

	function draw(): void {
		if (!host.isActive()) return;
		clear(overlay);
		const closed = D.isClosed(mesh);
		const V = mesh.pos.length, E = mesh.edges.length, F = mesh.tris.length;
		const surfName = SURFACES.find(([k]) => k === params.surface)![1];
		const formName = formOptions().find(([k]) => k === params.form)?.[1] ?? params.form;
		const smooth = D.FORMS[params.form] ?? null;
		const showFlow = params.mode === 'hodge' && params.flow;
		flow.object.visible = showFlow;
		const density = (t: number): number => domega[t] / D.triArea(mesh, t);
		wire.visible = params.mode !== 'trees' || F < 3000;
		if (params.form === 'drawn' && params.mode !== 'trees' && params.mode !== 'path') for (const s of strokes) tubes(overlay, faceSegs(s), GOLD, 0.09 * meanEdge);

		const e = hod.energy;
		const data: PanelData = {
			title: formName,
			note: smooth ? `${smooth.note[0].toUpperCase()}${smooth.note.slice(1)}.` : params.form === 'drawn' ? 'Each edge a stroke crosses gets ±1, by the direction of the crossing.' : params.form.startsWith('h:') ? 'A harmonic form from the tree and cotree: closed, co-closed, period ±1 around one hole.' : undefined,
			split: { ...e, part: params.part },
			facts: [],
			complex: { dims: [V, E, F], ranks: [V - 1, F - (closed ? 1 : 0)], names: ['vertices', 'edges', 'faces'], chi: D.euler(mesh) },
			legend: { ramp: 'none', text: '' },
		};
		const facts = data.facts;
		const ok = (x: number, ref: number): Fact['tone'] => (Math.abs(x) <= 1e-9 * Math.max(1, Math.abs(ref)) ? 'ok' : 'bad');

		if (params.mode === 'path') {
			const fv = mesh.pos.map(D.potential);
			paint((t, k) => fv[mesh.tris[t][k]], robust(fv));
			const path = D.edgePath(mesh, pathEnds[0], pathEnds[1]);
			let sum = 0;
			for (let i = 0; i + 1 < path.length; i++) sum += fv[path[i + 1]] - fv[path[i]];
			const ends = fv[pathEnds[1]] - fv[pathEnds[0]];
			tubes(overlay, loopSegs(path), GOLD, 0.1 * meanEdge, true);
			balls(overlay, [lift(pathEnds[0]), lift(pathEnds[1])], GOLD, 0.25 * meanEdge);
			data.title = 'f = sin 1.3x · cos 0.9y + 0.6z';
			data.note = `A 0-form, a number at every vertex; df on an edge is f(head) − f(tail).`;
			data.split = undefined;
			facts.push(
				{ k: `Σ df along the path`, v: num(sum) },
				{ k: `f(end) − f(start)`, v: num(ends) },
				{ k: 'equal', v: `✓ to ${Math.abs(sum - ends).toExponential(0)}`, tone: ok(sum - ends, ends) },
				{ k: 'path', v: `${path.length - 1} edges`, tone: 'muted' },
			);
			data.foot = 'Stokes in dimension one: everything inside the path cancels and only the two ends are left.';
			data.legend = { ramp: 'diverging', lo: 'low', hi: 'high', text: 'Colour: the 0-form f. Gold: the path, a 1-chain.' };
		} else if (params.mode === 'trees') {
			paint(() => 0, 1);
			const treeSegs: [D.V3, D.V3][] = [], coSegs: [D.V3, D.V3][] = [];
			mesh.edges.forEach(([a, b], ed) => {
				if (tc.tree[ed]) treeSegs.push([lift(a, 0.3), lift(b, 0.3)]);
				else if (tc.cotree[ed]) {
					const [f, g] = mesh.edgeTris[ed];
					const mid = D.scale(D.add(lift(a, 0.3), lift(b, 0.3)), 0.5);
					coSegs.push([liftC(f), mid]);
					if (g !== undefined) coSegs.push([mid, liftC(g)]);
				}
			});
			lines(overlay, treeSegs, 0x6fb3f2, 0.9);
			lines(overlay, coSegs, 0x5fd3a6, 0.75);
			tubes(overlay, tc.leftover.map((ed) => [lift(mesh.edges[ed][0], 1.2), lift(mesh.edges[ed][1], 1.2)] as [D.V3, D.V3]), GOLD, 0.22 * meanEdge);
			tc.loops.forEach((verts, i) => tubes(overlay, loopSegs(verts), LOOP_COLORS[i % LOOP_COLORS.length], 0.07 * meanEdge));
			balls(overlay, [lift(tc.root)], 0xffffff, 0.35 * meanEdge);
			const T = tc.tree.reduce((s, x) => s + x, 0), C = tc.cotree.reduce((s, x) => s + x, 0);
			data.title = `How many holes has the ${surfName}?`;
			data.note = `A tree through the vertices and a tree through the faces use up every edge but ${closed ? '2g' : 'b₁'}.`;
			data.split = undefined;
			facts.push(
				{ k: 'edges', v: `${E}` },
				{ k: '<span style="color:#6fb3f2">tree</span>, V − 1', v: `${T}` },
				{ k: `<span style="color:#5fd3a6">cotree</span>, F − ${closed ? 1 : 0}`, v: `${C}` },
				{ k: 'left over = b₁', v: `${tc.leftover.length}`, tone: 'gold' },
			);
			if (closed) facts.push({ k: 'genus g', v: `${(2 - D.euler(mesh)) / 2}` });
			if (tc.loops.length) {
				const gens = tc.dualLoops.map((fl) => {
					const z = new Float64Array(E);
					D.addCrossings(mesh, z, fl);
					return z;
				});
				const P = tc.loops.map((L) => gens.map((z) => Math.round(D.loopIntegral(mesh, z, L))));
				facts.push({ k: 'intersections', v: `<span class="fp-matrix">${P.map((row) => row.map((x) => (x < 0 ? '−' : ' ') + Math.abs(x)).join(' ')).join('<br>')}</span>` });
				data.foot = 'Each gold edge closes one loop of the tree (coloured) and one of the cotree. Crossing a cotree loop is a closed 1-form; integrated round the tree loops it counts intersections.';
			}
			data.legend = { ramp: 'none', text: 'Blue: the tree, shortest paths from the root (white). Green: the cotree, through the face centres. Gold: the edges in neither.' };
		} else if (params.mode === 'stokes') {
			const faces = D.region(mesh, centre, params.radius);
			const inR = new Uint8Array(F);
			for (const t of faces) inR[t] = 1;
			const s = D.stokes(mesh, smooth, omega, domega, faces);
			paint((t) => density(t), robust(Array.from({ length: F }, (_, t) => density(t))), { region: inR });
			tubes(overlay, s.boundary.map(({ edge, sign }) => { const [a, b] = mesh.edges[edge]; return (sign > 0 ? [lift(a), lift(b)] : [lift(b), lift(a)]) as [D.V3, D.V3]; }), GOLD, 0.06 * meanEdge, true);
			let foot = 'Inside R every edge is counted twice with opposite signs, so only the boundary survives.';
			if (params.form === 'monopole' || params.form === 'monopoleS') {
				const z = params.form === 'monopole' ? -1 : 1;
				tubes(overlay, [[[0, 0, z], [0, 0, 1.9 * z]]], RED, 0.03);
				foot = s.boundary.length
					? `Grow the cap over the ${z < 0 ? 'south' : 'north'} pole: the circulation tends to 2π.`
					: `The whole sphere has no boundary, so the sum is 0, yet the flux is 2π: the missing 2π sits at the ${z < 0 ? 'south' : 'north'} pole, on the Dirac string (red).`;
			}
			if (params.form === 'angle' || params.form === 'lefthole') foot = 'A closed form gives 0 on every region. The Hodge split shows why it is still not exact.';
			facts.push(
				{ k: 'Σ dω over R', v: num(s.interior) },
				{ k: '∮ ω around ∂R', v: num(s.circulation) },
				{ k: 'equal', v: `✓ to ${Math.abs(s.interior - s.circulation).toExponential(0)}`, tone: ok(s.interior - s.circulation, s.interior) },
			);
			if (smooth?.curl) facts.push({ k: 'smooth flux ∫∫ dω', v: num(s.flux), tone: 'muted' });
			facts.push({ k: 'R', v: `${faces.length} faces, ${s.boundary.length} boundary edges`, tone: 'muted' });
			data.foot = foot;
			data.legend = { ramp: 'diverging', lo: '−', hi: '+', text: 'Colour: dω per unit area. Gold: the region R and its boundary, oriented with R on the left.' };
		} else {
			const dim = showFlow ? (params.part === 'harmonic' ? 0.55 : 0.35) : 0;
			if (params.part === 'exact') paint((t, k) => hod.alpha[mesh.tris[t][k]], robust(hod.alpha), { dim });
			else if (params.part === 'coexact') {
				const bv = new Float64Array(V);
				mesh.pos.forEach((_, v) => (bv[v] = inc[v].reduce((s, t) => s + hod.beta[t] / D.triArea(mesh, t), 0) / Math.max(1, inc[v].length)));
				paint((t, k) => bv[mesh.tris[t][k]], robust(bv), { dim });
			} else if (params.part === 'harmonic') {
				const speed = Array.from({ length: F }, (_, t) => Math.hypot(faceX[3 * t], faceX[3 * t + 1], faceX[3 * t + 2]));
				const top = Math.max(1e-12, ...speed);
				paint((t) => (e.harmonic > 1e-20 * Math.max(e.total, 1e-30) ? speed[t] : 0), top, { sequential: true, dim });
			} else paint((t) => density(t), robust(Array.from({ length: F }, (_, t) => density(t))), { dim });
			const gens = closed ? generators() : [];
			const showLoops = gens.length && (params.part === 'harmonic' || params.part === 'form');
			if (showLoops) gens.forEach((g, i) => tubes(overlay, loopSegs(g.verts), LOOP_COLORS[i % LOOP_COLORS.length], 0.06 * meanEdge));
			if (params.zeros) {
				const plus: D.V3[] = [], minus: D.V3[] = [], more: D.V3[] = [];
				zeroIdx.forEach((x, v) => (x === 1 ? plus : x === -1 ? minus : x && !Number.isNaN(x) ? more : null)?.push(lift(v, 1)));
				balls(overlay, plus, 0x5fd3a6, 0.3 * meanEdge);
				balls(overlay, minus, RED, 0.3 * meanEdge);
				balls(overlay, more, GOLD, 0.4 * meanEdge);
			}
			facts.push({ k: 'parts orthogonal', v: `✓ to ${hod.overlap.toExponential(0)}`, tone: hod.overlap < 1e-8 ? 'ok' : 'bad' });
			if (gens.length) {
				const closedForm = Math.max(0, ...Array.from(domega, Math.abs)) < 1e-9;
				for (const [i, g] of gens.entries()) {
					const c = hex(LOOP_COLORS[i % LOOP_COLORS.length]);
					const w = D.loopIntegral(mesh, omega, g.verts), h = D.loopIntegral(mesh, hod.harmonic, g.verts);
					facts.push({ k: `<span style="color:${c}">∮<sub>${g.name}</sub></span> ω · h`, v: `${num(w, 1, 4)} · ${num(h, 1, 4)}` });
				}
				data.foot = closedForm ? 'ω is closed, so its periods are those of h: they see only the topology.' : 'ω is not closed, so its periods change with the loop; those of h do not.';
			} else if (params.part === 'harmonic') data.foot = 'b₁ = 0 here, so h = 0: every closed form is exact.';
			if (params.zeros) {
				let p = 0, m = 0, sum = 0, unknown = 0;
				zeroIdx.forEach((x) => (Number.isNaN(x) ? unknown++ : ((sum += x), x > 0 ? (p += x) : (m -= x))));
				if (unknown === V) facts.push({ k: 'zeros', v: 'the field is 0', tone: 'muted' });
				else {
					facts.push({ k: 'zeros', v: `<span style="color:#5fd3a6">${p} × (+1)</span> · <span style="color:#f07a6e">${m} × (−1)</span>` });
					facts.push({ k: 'Σ index', v: closed ? `${sum} = χ ✓` : `${sum} (inside only)`, tone: closed ? (sum === D.euler(mesh) ? 'ok' : 'bad') : 'muted' });
				}
			}
			if (params.stacks) {
				const dPart = D.dOf(mesh, partW);
				let wmax = 0, dmax = 0;
				for (const x of partW) wmax = Math.max(wmax, Math.abs(x));
				for (const x of dPart) dmax = Math.max(dmax, Math.abs(x));
				if (dmax > 1e-8 * Math.max(wmax, 1e-30)) {
					const open = dPart.reduce((n, x) => n + (Math.abs(x) > 1e-8 * wmax ? 1 : 0), 0);
					facts.push({ k: 'stacks', v: `not closed: layers end in ${open} faces`, tone: 'muted' });
					data.foot = `${PART_NAME[params.part][0]} is not closed, so its layers cannot join: dω counts where they end. Pick dα or h, or a closed form.`;
				} else {
					const periods = gens.map((g) => Math.abs(D.loopIntegral(mesh, partW, g.verts))).filter((x) => x > 1e-9);
					const pmax = periods.length ? Math.max(...periods) : 0;
					const stk = D.stacks(mesh, partW, (rangeV) => {
						const base = Math.max(rangeV, pmax) / 24 || 1;
						return pmax ? pmax / Math.max(1, Math.round(pmax / base)) : base;
					});
					lines(overlay, stk.segs, params.part === 'exact' ? 0xd2e9ff : 0xfff3c4);
					facts.push({ k: 'stacks', v: `a layer every ${stk.step.toPrecision(3)}${pmax ? ` · ${Math.round(pmax / stk.step)} round a hole` : ''}` });
				}
			}
			const showing = {
				form: { ramp: 'diverging', lo: '−', hi: '+', text: 'Colour: dω per unit area, the vorticity.' },
				exact: { ramp: 'diverging', lo: 'low', hi: 'high', text: 'Colour: the potential α. Its gradient flows from low to high, with no swirls.' },
				coexact: { ramp: 'diverging', lo: '−', hi: '+', text: 'Colour: the stream function β. The flow runs along its level lines, with no sources.' },
				harmonic: { ramp: 'sequential', lo: 'slow', hi: 'fast', text: 'Colour: the speed of h. No sources and no swirls: it exists only because of the holes.' },
			}[params.part] as PanelData['legend'];
			data.legend = {
				...showing,
				text:
					showing.text +
					(showFlow ? ' Particles follow the field shown.' : '') +
					(params.stacks ? ' Lines: its stack of layers.' : '') +
					(params.zeros ? ' Dots: zeros, green +1, red −1 (saddles).' : '') +
					(showLoops ? ' Coloured loops: where the periods are taken.' : ''),
			};
		}
		panel.render(data);
	}

	// --- Pointer: hover stencil, clicks, the brush ----------------------------------------------

	const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
	function hit(e: PointerEvent): { t: number; p: D.V3 } | null {
		const r = canvas.getBoundingClientRect();
		ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, camera);
		const h = ray.intersectObject(surfaceMesh)[0];
		if (!h || h.faceIndex == null) return null;
		const p = world.worldToLocal(h.point.clone());
		return { t: h.faceIndex, p: [p.x, p.y, p.z] };
	}
	const nearestVertex = (p: D.V3, t: number): number => mesh.tris[t].reduce((best, v) => (D.norm(D.sub(mesh.pos[v], p)) < D.norm(D.sub(mesh.pos[best], p)) ? v : best));

	let hoverEdge = -1;
	function setHover(h: { t: number; p: D.V3 } | null): void {
		let e = -1;
		if (h) {
			let best = Infinity;
			for (const ed of mesh.triEdges[h.t]) {
				const [a, b] = mesh.edges[ed];
				const ab = D.sub(mesh.pos[b], mesh.pos[a]);
				const s = Math.max(0, Math.min(1, D.dot(D.sub(h.p, mesh.pos[a]), ab) / D.dot(ab, ab)));
				const d = D.norm(D.sub(h.p, D.add(mesh.pos[a], D.scale(ab, s))));
				if (d < best) (best = d, e = ed);
			}
		}
		if (e === hoverEdge) return;
		hoverEdge = e;
		clear(hoverGroup);
		if (e < 0) return panel.probe(null);
		const [a, b] = mesh.edges[e];
		tubes(hoverGroup, [[lift(a, 1.5), lift(b, 1.5)]], 0xffffff, 0.07 * meanEdge, true);
		balls(hoverGroup, [lift(a, 1.5)], 0x3d7bd9, 0.16 * meanEdge);
		balls(hoverGroup, [lift(b, 1.5)], 0xe0683f, 0.16 * meanEdge);
		const rows = mesh.edgeTris[e].map((t) => {
			const s = mesh.triSigns[t][mesh.triEdges[t].indexOf(e)];
			const [x, y, z] = mesh.tris[t];
			lines(hoverGroup, [[lift(x, 1.5), lift(y, 1.5)], [lift(y, 1.5), lift(z, 1.5)], [lift(z, 1.5), lift(x, 1.5)]], s > 0 ? 0xffb38a : 0x9fc3ff);
			return `<span style="color:${s > 0 ? '#ffb38a' : '#9fc3ff'}">${s > 0 ? '+1' : '−1'}</span> in face ${t} (dω = ${num(domega[t], 1, 4)})`;
		});
		const ref = Math.abs(omega[e]) || 1;
		panel.probe(
			`<h4>Edge ${e}: from <span style="color:#7fa8ff">${a}</span> to <span style="color:#ff9a6e">${b}</span></h4>` +
				`<p>ω = ${num(omega[e], 1, 4)} = <span style="color:${PART_COLOR.exact}">${num(hod.exact[e], ref, 4)}</span> + <span style="color:${PART_COLOR.coexact}">${num(hod.coexact[e], ref, 4)}</span> + <span style="color:${PART_COLOR.harmonic}">${num(hod.harmonic[e], ref, 4)}</span></p>` +
				`<p class="fp-small">Column of d₀: −1 at the tail, +1 at the head. Row of d₁: ${rows.join(', ')}${rows.length === 1 ? ', a boundary edge' : ''}.</p>`,
		);
	}

	let down: { x: number; y: number } | null = null;
	let stroke: number[] | null = null;
	canvas.addEventListener('pointerdown', (e) => {
		if (!host.isActive()) return;
		down = { x: e.clientX, y: e.clientY };
		if (params.brush) {
			const h = hit(e);
			if (h) {
				stroke = [h.t];
				canvas.setPointerCapture(e.pointerId);
				updateStroke();
			}
		}
	});
	canvas.addEventListener('pointermove', (e) => {
		if (!host.isActive()) return;
		if (stroke) {
			const h = hit(e);
			if (h && h.t !== stroke[stroke.length - 1]) {
				const path = D.facePath(mesh, stroke[stroke.length - 1], h.t, 12 * meanEdge);
				if (path.length) stroke.push(...path.slice(1));
				updateStroke();
			}
			return;
		}
		if (!e.buttons) setHover(hit(e));
	});
	canvas.addEventListener('pointerleave', () => host.isActive() && !stroke && setHover(null));
	canvas.addEventListener('pointerup', (e) => {
		if (!host.isActive()) return;
		if (stroke) {
			finishStroke(stroke);
			stroke = null;
			updateStroke();
			return;
		}
		if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
		const h = hit(e);
		if (!h) return;
		if (params.mode === 'stokes') {
			centre = h.p;
			draw();
		} else if (params.mode === 'path') {
			pathEnds[pickedEnd] = nearestVertex(h.p, h.t);
			pickedEnd = 1 - pickedEnd;
			draw();
		} else if (params.mode === 'trees') {
			root = nearestVertex(h.p, h.t);
			tc = D.treeCotree(mesh, root);
			basis = null;
			if (params.form.startsWith('h:')) compute();
			else draw();
		}
	});
	function updateStroke(): void {
		const pts = stroke ? stroke.map(liftC) : [];
		strokeLine.geometry.dispose();
		strokeLine.geometry = new THREE.BufferGeometry();
		strokeLine.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
	}
	function addStroke(faces: number[]): void {
		D.addCrossings(mesh, drawn, faces);
		strokes.push(faces);
		params.form = 'drawn';
		syncControls();
		compute();
	}
	function finishStroke(faces: number[]): void {
		if (faces.length < 3) return;
		const first = faces[0], last = faces[faces.length - 1];
		if (faces.length > 8 && D.norm(D.sub(D.centroid(mesh, first), D.centroid(mesh, last))) < 4 * meanEdge) faces = [...faces, ...D.facePath(mesh, last, first).slice(1)];
		addStroke(faces);
	}

	// --- The world ------------------------------------------------------------------------------

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let phase = 0;
	const api: SurfaceApi = {
		get params() {
			return params;
		},
		get part() {
			return params.part;
		},
		home: { position: new THREE.Vector3(0, 4.4, 6.6).multiplyScalar(host.narrow ? 1.35 : 1), target: new THREE.Vector3() },
		setPart(p) {
			api.set({ part: p, mode: params.mode === 'hodge' || params.mode === 'stokes' ? 'hodge' : params.mode });
		},
		show(on) {
			world.visible = on;
			if (on) {
				syncControls();
				draw();
			} else {
				clear(hoverGroup);
				hoverEdge = -1;
			}
		},
		frame(dt) {
			if (params.grow && params.mode === 'stokes') {
				phase += dt * (reduced.matches ? 0.12 : 0.35);
				params.radius = 0.05 + (RMAX[params.surface] - 0.05) * (0.5 - 0.5 * Math.cos(phase));
				radiusR.set(params.radius);
				draw();
			}
			if (flow.object.visible && !reduced.matches) flow.update(dt);
		},
		set(patch) {
			const rebuild = (patch.surface !== undefined && patch.surface !== params.surface) || (patch.resolution !== undefined && patch.resolution !== params.resolution);
			const recompute = patch.form !== undefined && patch.form !== params.form;
			const refield = (patch.part !== undefined && patch.part !== params.part) || (patch.zeros !== undefined && patch.zeros !== params.zeros);
			if (patch.surface && patch.surface !== params.surface) {
				centre = CENTRE[patch.surface];
				root = 0;
				if (!patch.form) params.form = D.FORMS_FOR[patch.surface][0];
				params.radius = Math.min(params.radius, RMAX[patch.surface]);
			}
			if (patch.grow) phase = Math.acos(Math.max(-1, Math.min(1, 1 - (2 * (params.radius - 0.05)) / (RMAX[patch.surface ?? params.surface] - 0.05))));
			Object.assign(params, patch);
			if (params.mode !== 'stokes') params.grow = false;
			if (rebuild) build();
			else if (recompute) compute();
			else if (refield) field();
			else draw();
			syncControls();
			setHover(null);
		},
		drawCurve(curve, { samples = 160, closed = true } = {}) {
			const cen = mesh.tris.map((_, t) => D.centroid(mesh, t));
			const nearest = (p: D.V3): number => {
				let best = 0, bd = Infinity;
				cen.forEach((c, t) => {
					const d = D.norm(D.sub(c, p));
					if (d < bd) (bd = d, best = t);
				});
				return best;
			};
			const faces = [nearest(curve(0))];
			for (let i = 1; i <= samples; i++) {
				const t = nearest(curve(i / samples));
				if (t !== faces[faces.length - 1]) faces.push(...D.facePath(mesh, faces[faces.length - 1], t).slice(1));
			}
			if (closed && faces[faces.length - 1] !== faces[0]) faces.push(...D.facePath(mesh, faces[faces.length - 1], faces[0]).slice(1));
			addStroke(faces);
		},
		clearDrawing() {
			drawn = new Float64Array(mesh.edges.length);
			strokes = [];
			if (params.form === 'drawn') compute();
			else draw();
			syncControls();
		},
		centre(p) {
			centre = p;
			draw();
		},
		info() {
			let plus = 0, minus = 0, sum = 0;
			zeroIdx.forEach((x) => !Number.isNaN(x) && ((sum += x), x > 0 ? (plus += x) : (minus -= x)));
			return { betti1: tc.leftover.length, energy: hod.energy, zeros: { plus, minus, sum } };
		},
	};
	build();
	syncControls();
	return api;
}
