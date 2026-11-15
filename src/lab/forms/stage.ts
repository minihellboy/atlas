import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, slider } from '../../deep/figure';
import type { LabBridge } from '../bridge';
import type { TryStage } from '../tries';
import { PART, renderComplex } from './complex';
import * as D from './dec';
import { Flow } from './flow';

// The forms stage: one surface, one 1-form on it, seen four ways. Stokes on a
// region; the Hodge decomposition ω = dα + δβ + h, drawn as particles that
// follow each part; the tree–cotree that counts the holes; a 0-form summed
// along a path. Dragging with the brush draws a closed 1-form (the crossing
// cochain of the stroke); hovering an edge shows its column of d₀ and row of
// d₁. The aside draws the chain complex and the numbers. The solid switch
// swaps the view for the 3D scene (src/scenes/forms3d.ts) in a frame.
//
// mountStage() wires up the markup built by main.ts and returns the API the
// Try scripts use.

export type Mode = 'stokes' | 'hodge' | 'trees' | 'path';
export type Part = 'form' | 'exact' | 'coexact' | 'harmonic';
export type Space = 'surface' | 'solid';

export interface Params {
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

export interface FormsStage extends TryStage {
	readonly params: Readonly<Params>;
	set(patch: Partial<Params>): void;
	space(s: Space): void;
	solid(): Promise<LabBridge>;
	drawCurve(curve: (t: number) => D.V3, opts?: { samples?: number; closed?: boolean }): void;
	clearDrawing(): void;
	centre(p: D.V3): void;
	orbit(radians: number): void;
	resetView(): void;
	info(): { betti1: number; energy: D.Hodge['energy']; zeros: { plus: number; minus: number; sum: number } };
}

const BASE = import.meta.env.BASE_URL;
const SURFACES: [D.SurfaceName, string][] = [['hill', 'hill (a disc)'], ['sphere', 'sphere'], ['torus', 'torus'], ['pretzel', 'genus two']];
const MODES: [Mode, string][] = [['hodge', 'Hodge decomposition'], ['stokes', 'Stokes on a region'], ['trees', 'tree and cotree'], ['path', '∫ df along a path']];
const PARTS: [Part, string][] = [['form', 'ω, the whole form'], ['exact', 'dα, exact part'], ['coexact', 'δβ, co-exact part'], ['harmonic', 'h, harmonic part']];
const RMAX: Record<D.SurfaceName, number> = { hill: 4.2, torus: 4.8, sphere: 2.05, pretzel: 5.4 };
const CENTRE: Record<D.SurfaceName, D.V3> = { hill: [0.4, -0.3, 0.8], torus: [1.7, 0, 0.65], sphere: [0, 0, 1], pretzel: [-1.12, -1, 0.4] };
const SCALE: Record<D.SurfaceName, number> = { hill: 1, torus: 1, sphere: 1.9, pretzel: 1 };
const TRAIL_COLOR: Record<Part, number> = { form: 0xffffff, exact: 0xd2e9ff, coexact: 0xc6ffe6, harmonic: 0xffffff };
const LOOP_COLORS = [0x5fd3a6, 0x6fb3f2, 0xd88ce0, 0xf07a6e];
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number): string => String(n).replace(/\d/g, (d) => SUB[+d]);

const fmt = (x: number): string => (Number.isNaN(x) ? '—' : Math.abs(x) < 5e-13 ? '0' : x.toFixed(6));
const pct = (v: number, tot: number): string => `${((100 * v) / Math.max(tot, 1e-30)).toFixed(v / Math.max(tot, 1e-30) < 0.001 && v > 1e-24 ? 3 : 1)}%`;

export function mountStage(): FormsStage {
	const view = document.getElementById('forms-view')!;
	const controlsRow = document.getElementById('forms-controls')!;
	const complexHost = document.getElementById('complex')!;
	const readout = document.getElementById('forms-readout')!;
	const probe = document.getElementById('probe')!;
	const legend = document.getElementById('forms-legend')!;
	const tag = view.querySelector<HTMLElement>('.tag')!;
	const narrow = innerWidth < 700;

	// --- View ---------------------------------------------------------------------------

	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	view.prepend(renderer.domElement);
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x0e0e14);
	const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	const HOME = new THREE.Vector3(0, 4.4, 6.6).multiplyScalar(narrow ? 1.35 : 1);
	camera.position.copy(HOME);
	const resize = (): void => {
		const w = Math.max(1, view.clientWidth), h = Math.max(1, view.clientHeight);
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(view);
	resize();
	scene.add(new THREE.AmbientLight(0xffffff, 1.1));
	const sun = new THREE.DirectionalLight(0xffffff, 2.0);
	sun.position.set(3, 6, 4);
	scene.add(sun);
	const rim = new THREE.DirectionalLight(0x8fb0ff, 0.7);
	rim.position.set(-4, -2, -3);
	scene.add(rim);

	// Math lives in z-up coordinates; the group turns it to three.js's y-up
	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2;
	scene.add(world);
	const surfaceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
	const surfaceMesh = new THREE.Mesh(new THREE.BufferGeometry(), surfaceMat);
	world.add(surfaceMesh);
	const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 }));
	world.add(wire);
	const overlay = new THREE.Group();
	world.add(overlay);
	const hoverGroup = new THREE.Group();
	world.add(hoverGroup);
	const flow = new Flow(narrow ? 1100 : 2600);
	world.add(flow.object);
	const strokeLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf2c14e }));
	strokeLine.renderOrder = 3;
	world.add(strokeLine);

	// --- State --------------------------------------------------------------------------

	const params: Params = {
		surface: 'torus',
		form: 'mixed',
		mode: 'hodge',
		part: 'form',
		resolution: 18,
		radius: 1.2,
		grow: false,
		flow: true,
		zeros: false,
		stacks: false,
		brush: false,
	};
	let space: Space = 'surface';
	let mesh!: D.Mesh;
	let st!: D.Stars;
	let tc!: D.TreeCotree;
	let defect: Float64Array = new Float64Array(0);
	let inc: number[][] = [];
	let meanEdge = 0.2;
	let basis: Float64Array[] | null = null;
	let drawn: Float64Array = new Float64Array(0);
	let strokes: number[][] = [];
	let omega: Float64Array = new Float64Array(0);
	let domega: Float64Array = new Float64Array(0);
	let hod!: D.Hodge;
	let partW: Float64Array = new Float64Array(0);
	let faceX: Float64Array = new Float64Array(0);
	let zeroIdx: Float64Array = new Float64Array(0);
	let centre: D.V3 = CENTRE[params.surface];
	let pathEnds: [number, number] = [0, 0];
	let pickedEnd = 0;
	let root = 0;

	// --- Controls ----------------------------------------------------------------------

	function choice<T extends string>(label: string, options: [T, string][], value: T, onChange: (v: T) => void): HTMLSelectElement {
		const wrap = document.createElement('label');
		wrap.textContent = label;
		const input = document.createElement('select');
		const fill = (opts: [T, string][], v: T): void => {
			input.replaceChildren(...opts.map(([val, text]) => new Option(text, val, val === v, val === v)));
		};
		fill(options, value);
		(input as HTMLSelectElement & { fill: typeof fill }).fill = fill;
		input.addEventListener('change', () => onChange(input.value as T));
		wrap.appendChild(input);
		controlsRow.appendChild(wrap);
		return input;
	}
	const refill = <T extends string>(s: HTMLSelectElement, opts: [T, string][], v: T): void => (s as HTMLSelectElement & { fill: (o: [T, string][], v: T) => void }).fill(opts, v);
	const spaceSelect = choice<Space>('space', [['surface', 'surfaces (2D)'], ['solid', 'solids (3D)']], 'surface', (v) => setSpace(v));
	const twoD: HTMLElement[] = [];
	const surfaceSelect = choice<D.SurfaceName>('surface', SURFACES, params.surface, (v) => api.set({ surface: v }));
	const formSelect = choice<string>('1-form', [], params.form, (v) => api.set({ form: v }));
	const modeSelect = choice<Mode>('show', MODES, params.mode, (v) => api.set({ mode: v }));
	const partSelect = choice<Part>('part', PARTS, params.part, (v) => api.set({ part: v }));
	twoD.push(...[surfaceSelect, formSelect, modeSelect, partSelect].map((s) => s.parentElement!));
	const radiusInput = slider(controlsRow, 'radius', { min: 0.05, max: RMAX[params.surface], step: 0.01, value: params.radius, format: (v) => v.toFixed(2) }, (v) => {
		params.radius = v;
		params.grow = false;
		growButton.classList.remove('on');
		draw();
	});
	const growButton = button(controlsRow, 'grow', () => api.set({ grow: !params.grow }));
	const resInput = slider(controlsRow, 'mesh', { min: 6, max: 34, step: 1, value: params.resolution }, () => {});
	resInput.addEventListener('change', () => api.set({ resolution: Number(resInput.value) }));
	const brushButton = button(controlsRow, '✎ draw', () => api.set({ brush: !params.brush }));
	const clearButton = button(controlsRow, 'clear drawing', () => api.clearDrawing());
	const flowButton = button(controlsRow, 'flow', () => api.set({ flow: !params.flow }));
	const zerosButton = button(controlsRow, 'zeros', () => api.set({ zeros: !params.zeros }));
	const stacksButton = button(controlsRow, 'stacks', () => api.set({ stacks: !params.stacks }));
	twoD.push(radiusInput.parentElement!, growButton, resInput.parentElement!, brushButton, clearButton, flowButton, zerosButton, stacksButton);
	stacksButton.title = 'The part shown as a stack of layers (Needham): its integral along a curve is the number of layers crossed';
	brushButton.title = 'Drag across the surface to draw. A stroke that ends near its start closes up into a loop: a closed 1-form.';
	flowButton.title = 'Particles following the vector field of the part shown';
	zerosButton.title = 'Zeros of that field with their Poincaré–Hopf index';

	function syncControls(): void {
		surfaceSelect.value = params.surface;
		refill(formSelect, formOptions(), params.form);
		modeSelect.value = params.mode;
		partSelect.value = params.part;
		partSelect.parentElement!.hidden = params.mode !== 'hodge';
		const stokes = params.mode === 'stokes';
		radiusInput.parentElement!.hidden = !stokes;
		growButton.hidden = !stokes;
		radiusInput.max = String(RMAX[params.surface]);
		radiusInput.value = String(params.radius);
		(radiusInput.nextElementSibling as HTMLOutputElement).textContent = params.radius.toFixed(2);
		resInput.value = String(params.resolution);
		(resInput.nextElementSibling as HTMLOutputElement).textContent = String(params.resolution);
		growButton.classList.toggle('on', params.grow);
		brushButton.classList.toggle('on', params.brush);
		flowButton.classList.toggle('on', params.flow);
		zerosButton.classList.toggle('on', params.zeros);
		stacksButton.classList.toggle('on', params.stacks);
		const fieldModes = params.mode === 'hodge';
		flowButton.hidden = !fieldModes;
		zerosButton.hidden = !fieldModes;
		stacksButton.hidden = !fieldModes;
		clearButton.disabled = !strokes.length;
		controls.enabled = !params.brush;
		view.classList.toggle('brush', params.brush);
		if (space === 'solid') for (const c of twoD) c.hidden = true;
	}

	function formOptions(): [string, string][] {
		const opts: [string, string][] = D.FORMS_FOR[params.surface].map((k) => [k, D.FORMS[k].name]);
		const g = generatorCount();
		for (let i = 0; i < g; i++) opts.push([`h:${i}`, `harmonic basis h${subscript(i + 1)}`]);
		opts.push(['drawn', strokes.length ? 'drawn by hand' : 'drawn by hand (use ✎ draw)']);
		return opts;
	}
	const generatorCount = (): number => tc?.dualLoops.length ?? 0;

	// --- Building and computing -----------------------------------------------------------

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

	function harmonicBasis(): Float64Array[] {
		if (!basis)
			basis = tc.dualLoops.map((faces) => {
				const z = new Float64Array(mesh.edges.length);
				D.addCrossings(mesh, z, faces);
				return D.harmonicOfClosed(mesh, st, z);
			});
		return basis;
	}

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
		partW = params.part === 'form' ? omega : params.part === 'exact' ? hod.exact : params.part === 'coexact' ? hod.coexact : hod.harmonic;
		faceX = D.sharp(mesh, partW);
		const ref = Math.sqrt(hod.energy.total / Math.max(1e-30, mesh.tris.reduce((s, _, t) => s + D.triArea(mesh, t), 0)));
		zeroIdx = params.zeros ? D.indices(mesh, faceX, defect, inc, 1e-7 * Math.max(ref, 1e-30)) : new Float64Array(0);
		flow.setField(D.vertexField(mesh, faceX), TRAIL_COLOR[params.part]);
		draw();
	}

	// --- Drawing helpers ------------------------------------------------------------------

	const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
	const coneGeo = new THREE.ConeGeometry(1, 1, 12);
	const ballGeo = new THREE.SphereGeometry(1, 16, 12);
	const up = new THREE.Vector3(0, 1, 0);
	function tubes(group: THREE.Group, segs: [D.V3, D.V3][], color: THREE.ColorRepresentation, radius: number, arrows = false): void {
		if (!segs.length) return;
		const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: new THREE.Color(color).multiplyScalar(0.3) });
		const tm = new THREE.InstancedMesh(tubeGeo, mat, segs.length);
		const cm = arrows ? new THREE.InstancedMesh(coneGeo, mat, segs.length) : null;
		const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
		segs.forEach(([p0, p1], i) => {
			a.set(...p0);
			b.set(...p1);
			d.subVectors(b, a);
			const len = d.length();
			q.setFromUnitVectors(up, d.clone().normalize());
			m4.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(radius, len, radius));
			tm.setMatrixAt(i, m4);
			if (cm) {
				const s = Math.min(radius * 2.2, len * 0.22);
				m4.compose(a.clone().lerp(b, 0.62), q, new THREE.Vector3(s, s * 1.8, s));
				cm.setMatrixAt(i, m4);
			}
		});
		group.add(tm);
		if (cm) group.add(cm);
	}
	function balls(group: THREE.Group, pts: D.V3[], color: THREE.ColorRepresentation, radius: number): void {
		if (!pts.length) return;
		const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: new THREE.Color(color).multiplyScalar(0.35) });
		const im = new THREE.InstancedMesh(ballGeo, mat, pts.length);
		const m4 = new THREE.Matrix4();
		pts.forEach((p, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(...p), new THREE.Quaternion(), new THREE.Vector3(radius, radius, radius))));
		group.add(im);
	}
	function lines(group: THREE.Group, segs: [D.V3, D.V3][], color: THREE.ColorRepresentation, opacity = 1): void {
		if (!segs.length) return;
		const a = new Float32Array(segs.length * 6);
		segs.forEach(([p, q], i) => (a.set(p, 6 * i), a.set(q, 6 * i + 3)));
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(a, 3));
		const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
		l.renderOrder = 1;
		group.add(l);
	}
	function clear(group: THREE.Group): void {
		for (const c of [...group.children]) {
			group.remove(c);
			const o = c as THREE.Mesh;
			(o.material as THREE.Material).dispose();
			if (o instanceof THREE.InstancedMesh) o.dispose();
			else o.geometry.dispose();
		}
	}
	const lift = (v: number, s = 0.5): D.V3 => {
		// a vertex pushed a little off the surface, along its normal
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

	const NEG = new THREE.Color(0x3d7bd9), ZERO = new THREE.Color(0x2c2c38), POS = new THREE.Color(0xe0683f), GOLD = new THREE.Color(0xf2c14e), DIM = new THREE.Color(0x0e0e14);
	const robust = (xs: ArrayLike<number>): number => {
		const s = Array.from(xs, Math.abs).sort((a, b) => a - b);
		return Math.max(1e-12, s[Math.floor(0.95 * (s.length - 1))] ?? 1);
	};
	// Colour each triangle corner by a value; diverging (blue, grey, orange) or sequential (grey to gold)
	function paint(value: (t: number, k: number) => number, scale: number, opts: { sequential?: boolean; region?: Uint8Array; dim?: number } = {}): void {
		const col = surfaceMesh.geometry.getAttribute('color') as THREE.BufferAttribute;
		const c = new THREE.Color();
		for (let t = 0; t < mesh.tris.length; t++)
			for (let k = 0; k < 3; k++) {
				const v = Math.max(-1, Math.min(1, value(t, k) / scale));
				if (opts.sequential) c.copy(ZERO).lerp(GOLD, Math.abs(v) ** 0.8);
				else c.copy(ZERO).lerp(v < 0 ? NEG : POS, Math.abs(v) ** 0.7);
				if (opts.region?.[t]) c.lerp(GOLD, 0.2).offsetHSL(0, 0, 0.05);
				if (opts.dim) c.lerp(DIM, opts.dim);
				col.setXYZ(3 * t + k, c.r, c.g, c.b);
			}
		col.needsUpdate = true;
	}

	function generators(): { name: string; verts: number[] }[] {
		if (params.surface === 'torus' && mesh.cycles) return mesh.cycles.map((c, i) => ({ name: i ? 'b (meridian)' : 'a (longitude)', verts: c.verts }));
		return tc.loops.map((verts, i) => ({ name: `γ${subscript(i + 1)}`, verts }));
	}

	// --- Drawing the current mode ------------------------------------------------------------

	function draw(): void {
		if (space !== 'surface') return; // the solids own the panel; drawn again on the way back
		clear(overlay);
		const lines_: string[] = [];
		const closed = D.isClosed(mesh);
		const V = mesh.pos.length, E = mesh.edges.length, F = mesh.tris.length;
		const b1 = E - (V - 1) - (F - (closed ? 1 : 0));
		const surfName = SURFACES.find(([k]) => k === params.surface)![1];
		const formName = formOptions().find(([k]) => k === params.form)?.[1] ?? params.form;
		const smooth = D.FORMS[params.form] ?? null;
		const showFlow = params.mode === 'hodge' && params.flow;
		flow.object.visible = showFlow;
		const density = (t: number): number => domega[t] / D.triArea(mesh, t);
		wire.visible = params.mode !== 'trees' || F < 3000;

		// Strokes drawn by hand stay visible whenever the drawn form is selected
		if (params.form === 'drawn') for (const s of strokes) tubes(overlay, faceSegs(s), 0xf2c14e, 0.09 * meanEdge);

		renderComplex(complexHost, {
			dims: [V, E, F],
			ranks: [V - 1, F - (closed ? 1 : 0)],
			names: ['vertices: 0-forms, functions', 'edges: 1-forms, circulations', 'faces: 2-forms, fluxes'],
			energy: hod.energy,
		});

		if (params.mode === 'path') {
			const fv = mesh.pos.map(D.potential);
			paint((t, k) => fv[mesh.tris[t][k]], robust(fv));
			const path = D.edgePath(mesh, pathEnds[0], pathEnds[1]);
			let sum = 0;
			for (let i = 0; i + 1 < path.length; i++) sum += fv[path[i + 1]] - fv[path[i]];
			tubes(overlay, loopSegs(path), 0xf2c14e, 0.1 * meanEdge, true);
			balls(overlay, [lift(pathEnds[0]), lift(pathEnds[1])], 0xf2c14e, 0.25 * meanEdge);
			tag.innerHTML = `<b>A 0-form</b> f on the ${surfName}, summed along a path`;
			lines_.push(
				`<b>f = sin 1.3x · cos 0.9y + 0.6z</b>; df on an edge is f(head) − f(tail)`,
				`path of ${path.length - 1} edges`,
				`Σ df = <b>${fmt(sum)}</b>`,
				`f(end) − f(start) = <b>${fmt(fv[pathEnds[1]] - fv[pathEnds[0]])}</b>`,
				`<span class="note">Stokes in dimension one: the inside of the path cancels. Click two vertices to choose the ends.</span>`,
			);
			legend.innerHTML = `Colour: the 0-form ${'f'}, blue low, orange high. The gold path is a 1-chain; ${'df'} on it telescopes to the values at its ends.`;
		} else if (params.mode === 'trees') {
			paint(() => 0, 1);
			const rootV = tc.root;
			const treeSegs: [D.V3, D.V3][] = [], coSegs: [D.V3, D.V3][] = [];
			mesh.edges.forEach(([a, b], e) => {
				if (tc.tree[e]) treeSegs.push([lift(a, 0.3), lift(b, 0.3)]);
				else if (tc.cotree[e]) {
					const [f, g] = mesh.edgeTris[e];
					const mid = D.scale(D.add(lift(a, 0.3), lift(b, 0.3)), 0.5);
					coSegs.push([liftC(f), mid]);
					if (g !== undefined) coSegs.push([mid, liftC(g)]);
				}
			});
			lines(overlay, treeSegs, 0x6fb3f2, 0.9);
			lines(overlay, coSegs, 0x5fd3a6, 0.75);
			tubes(overlay, tc.leftover.map((e) => [lift(mesh.edges[e][0], 1.2), lift(mesh.edges[e][1], 1.2)] as [D.V3, D.V3]), 0xf2c14e, 0.22 * meanEdge);
			tc.loops.forEach((verts, i) => tubes(overlay, loopSegs(verts), LOOP_COLORS[i % LOOP_COLORS.length], 0.07 * meanEdge));
			balls(overlay, [lift(rootV)], 0xffffff, 0.35 * meanEdge);
			const T = tc.tree.reduce((s, x) => s + x, 0), C = tc.cotree.reduce((s, x) => s + x, 0);
			tag.innerHTML = `<b>Tree and cotree</b> on the ${surfName}: the edges in neither count the holes`;
			lines_.push(
				`tree T: <b>${T}</b> edges = V − 1, every vertex once`,
				`cotree C: <b>${C}</b> edges = F − ${closed ? 1 : 0}${closed ? '' : ' + 1 (through the outside)'}`,
				`left over: <b style="color:#f2c14e">${tc.leftover.length}</b> = E − T − C = ${E} − ${T} − ${C}`,
				`so b₁ = ${tc.leftover.length}, and χ = V − E + F = ${D.euler(mesh)} = 2 − 2g${closed ? ` gives g = ${(2 - D.euler(mesh)) / 2}` : ''}`,
			);
			if (tc.loops.length) {
				const gens = tc.dualLoops.map((fl) => {
					const z = new Float64Array(E);
					D.addCrossings(mesh, z, fl);
					return z;
				});
				const P = tc.loops.map((L) => gens.map((z) => Math.round(D.loopIntegral(mesh, z, L))));
				lines_.push(`<span class="note">Each gold edge closes a loop in T (coloured) and a loop in C. The crossings of the C-loops are closed 1-forms; their integrals around the T-loops are intersection numbers:</span>`);
				lines_.push(`<span class="matrix">${P.map((row) => row.map((x) => (x < 0 ? '−' : ' ') + Math.abs(x)).join(' ')).join('<br>')}</span>`);
			}
			lines_.push(`<span class="note">Click a vertex to move the root (white).</span>`);
			legend.innerHTML = `Blue: the tree ${'T'}, shortest paths from the root. Green: the cotree ${'C'} of dual edges, through face centres. Gold: the edges in neither, one per generator of ${'H₁'}; each closes the coloured loop of the same index.`;
		} else if (params.mode === 'stokes') {
			const faces = D.region(mesh, centre, params.radius);
			const inR = new Uint8Array(F);
			for (const t of faces) inR[t] = 1;
			const s = D.stokes(mesh, smooth, omega, domega, faces);
			paint((t) => density(t), robust(Array.from({ length: F }, (_, t) => density(t))), { region: inR });
			tubes(
				overlay,
				s.boundary.map(({ edge, sign }) => {
					const [a, b] = mesh.edges[edge];
					return (sign > 0 ? [lift(a), lift(b)] : [lift(b), lift(a)]) as [D.V3, D.V3];
				}),
				0xf2c14e,
				0.06 * meanEdge,
				true,
			);
			let note = 'Interior edges cancel in pairs, so the two sums agree to rounding.';
			if (params.form === 'monopole' || params.form === 'monopoleS') {
				const z = params.form === 'monopole' ? -1 : 1;
				tubes(overlay, [[[0, 0, z], [0, 0, 1.9 * z]]], 0xf07a6e, 0.03);
				note = s.boundary.length
					? `Grow the cap over the ${z < 0 ? 'south' : 'north'} pole: the boundary shrinks, the circulation tends to 2π.`
					: `The whole sphere: no boundary, so the discrete sum is 0, but the flux is 2π. The missing 2π sits on the faces at the ${z < 0 ? 'south' : 'north'} pole, where A is singular: the Dirac string (red).`;
			}
			if (params.form === 'angle' || params.form === 'lefthole') note = 'A closed form: every region gives 0. Hodge mode shows why it is still not exact.';
			tag.innerHTML = `<b>Stokes</b> on the ${surfName}: ∫<sub>R</sub> dω = ∮<sub>∂R</sub> ω, edge by edge`;
			lines_.push(
				`<b style="color:#f2c14e">${formName}</b>${smooth ? `: ${smooth.note}` : ''}`,
				`region R: ${faces.length} faces, ∂R: ${s.boundary.length} edges`,
				`Σ<sub>R</sub> dω = <b>${fmt(s.interior)}</b>`,
				`∮<sub>∂R</sub> ω = <b>${fmt(s.circulation)}</b>`,
				`difference ${Math.abs(s.interior - s.circulation).toExponential(1)}`,
			);
			if (smooth?.curl) lines_.push(`smooth flux ∫∫ curl A·n = ${fmt(s.flux)}`);
			lines_.push(`<span class="note">${note} Click the surface to move the region.</span>`);
			legend.innerHTML = `Faces: ${'dω'} per unit area, blue negative, orange positive. Gold: the region ${'R'} and its boundary ${'∂R'}, oriented so that ${'R'} is on the left.`;
		} else {
			// Hodge decomposition
			const dim = showFlow ? (params.part === 'harmonic' ? 0.55 : 0.35) : 0;
			const e = hod.energy;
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
			if (params.part === 'harmonic' || params.part === 'form') gens.forEach((g, i) => tubes(overlay, loopSegs(g.verts), LOOP_COLORS[i % LOOP_COLORS.length], 0.06 * meanEdge));
			if (params.zeros) {
				const plus: D.V3[] = [], minus: D.V3[] = [], more: D.V3[] = [];
				zeroIdx.forEach((x, v) => (x === 1 ? plus : x === -1 ? minus : x && !Number.isNaN(x) ? more : null)?.push(lift(v, 1)));
				balls(overlay, plus, 0x5fd3a6, 0.3 * meanEdge);
				balls(overlay, minus, 0xf07a6e, 0.3 * meanEdge);
				balls(overlay, more, 0xf2c14e, 0.4 * meanEdge);
			}
			let stackNote = '';
			if (params.stacks) {
				const dPart = D.dOf(mesh, partW);
				let wmax = 0, dmax = 0;
				for (const x of partW) wmax = Math.max(wmax, Math.abs(x));
				for (const x of dPart) dmax = Math.max(dmax, Math.abs(x));
				if (dmax > 1e-8 * Math.max(wmax, 1e-30)) {
					const open = dPart.reduce((n, x) => n + (Math.abs(x) > 1e-8 * wmax ? 1 : 0), 0);
					stackNote = `stacks: this part is not closed (dω ≠ 0 on ${open} faces), so its layers cannot join up: they end in those faces, and dω counts the ends. Show dα or h, or a closed form.`;
				} else {
					const periods = gens.map((g) => Math.abs(D.loopIntegral(mesh, partW, g.verts))).filter((x) => x > 1e-9);
					const pmax = periods.length ? Math.max(...periods) : 0;
					const st = D.stacks(mesh, partW, (range) => {
						const base = Math.max(range, pmax) / 24 || 1;
						return pmax ? pmax / Math.max(1, Math.round(pmax / base)) : base;
					});
					// the surface has a polygon offset, so lines lying on it stay in front
					lines(overlay, st.segs, params.part === 'exact' ? 0xd2e9ff : 0xfff3c4);
					stackNote = `stacks: a layer every Δ = ${st.step.toPrecision(4)}. The integral along any curve is Δ × (signed number of layers it crosses)` + (pmax ? `; once round a hole that is ${Math.round(pmax / st.step)} layers` : '') + '.';
				}
			}
			const partName = PARTS.find(([k]) => k === params.part)![1];
			tag.innerHTML = `<b>ω = dα + δβ + h</b> on the ${surfName} · showing ${partName}`;
			lines_.push(
				`<b style="color:#f2c14e">${formName}</b>${smooth ? `: ${smooth.note}` : ''}`,
				`‖ω‖² = ${e.total.toPrecision(6)}`,
				`<span style="color:${PART.exact}">‖dα‖² = ${e.exact.toPrecision(6)}</span> (${pct(e.exact, e.total)})`,
				`<span style="color:${PART.coexact}">‖δβ‖² = ${e.coexact.toPrecision(6)}</span> (${pct(e.coexact, e.total)})`,
				`<span style="color:${PART.harmonic}">‖h‖² = ${e.harmonic.toPrecision(6)}</span> (${pct(e.harmonic, e.total)})`,
				`the three parts are orthogonal: largest overlap ${hod.overlap.toExponential(1)} of ‖ω‖²`,
			);
			if (gens.length) {
				const isClosedForm = Math.max(0, ...Array.from(domega, Math.abs)) < 1e-9;
				lines_.push(`periods${isClosedForm ? '' : ' (ω is not closed: its periods depend on the loop, those of h do not)'}:`);
				gens.forEach((g, i) => {
					const c = '#' + new THREE.Color(LOOP_COLORS[i % LOOP_COLORS.length]).getHexString();
					lines_.push(`<span style="color:${c}">∮<sub>${g.name}</sub></span> ω = ${fmt(D.loopIntegral(mesh, omega, g.verts))} · h = ${fmt(D.loopIntegral(mesh, hod.harmonic, g.verts))}`);
				});
			}
			if (params.zeros) {
				let p = 0, m = 0, sum = 0, unknown = 0;
				zeroIdx.forEach((x) => (Number.isNaN(x) ? unknown++ : (sum += x, x > 0 ? (p += x) : (m -= x))));
				const interior = closed ? `= χ = ${D.euler(mesh)}` : '(interior vertices only: on a surface with boundary the sum also counts the boundary)';
				lines_.push(unknown === V ? `zeros: the field vanishes here` : `zeros: <span style="color:#5fd3a6">${p} × (+1)</span>, <span style="color:#f07a6e">${m} × (−1)</span>; Σ index = <b>${sum}</b> ${interior}${unknown ? ` · ${unknown} vertices where the field is 0` : ''}`);
			}
			if (stackNote) lines_.push(`<span class="note">${stackNote}</span>`);
			if (!b1 && params.part === 'harmonic') lines_.push(`<span class="note">b₁ = 0 here, so h = 0: every closed form is exact.</span>`);
			legend.innerHTML = {
				form: `Colour: ${'dω'} per unit area, the vorticity. ${showFlow ? 'Particles follow the whole field ω.' : ''}`,
				exact: `Colour: the potential α, blue low, orange high. ${showFlow ? 'The flow is its gradient: from blue to orange, no swirls.' : ''}`,
				coexact: `Colour: the stream function β. ${showFlow ? 'The flow runs along its level lines: swirls, no sources or sinks.' : ''}`,
				harmonic: `Colour: the speed of h. ${showFlow ? 'Neither sources nor swirls: a flow that exists only because the surface has holes.' : ''}`,
			}[params.part] + (params.stacks ? ' Lines: the stack of the part shown, its level curves, one per Δ.' : '') + (params.zeros ? ' Dots: zeros of the field, green index +1 (source, sink or centre), red −1 (saddle).' : '') + (gens.length && (params.part === 'harmonic' || params.part === 'form') ? ' Coloured loops: the cycles the periods are taken around.' : '');
		}
		readout.innerHTML = lines_.map((l) => `<div>${l}</div>`).join('');
	}

	// --- Pointer: hover stencil, clicks, the brush ----------------------------------------------

	const ray = new THREE.Raycaster();
	const ndc = new THREE.Vector2();
	function hit(e: PointerEvent): { t: number; p: D.V3 } | null {
		const r = renderer.domElement.getBoundingClientRect();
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
		if (space !== 'surface') return;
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
		if (e < 0) {
			probe.innerHTML = `<div class="hint">Hover an edge to see its column of d₀ and its row of d₁. ${params.brush ? 'Drag to draw: a stroke that ends where it began is a closed 1-form.' : ''}</div>`;
			return;
		}
		const [a, b] = mesh.edges[e];
		tubes(hoverGroup, [[lift(a, 1.5), lift(b, 1.5)]], 0xffffff, 0.07 * meanEdge, true);
		balls(hoverGroup, [lift(a, 1.5)], 0x3d7bd9, 0.16 * meanEdge);
		balls(hoverGroup, [lift(b, 1.5)], 0xe0683f, 0.16 * meanEdge);
		const faces = mesh.edgeTris[e];
		const rows = faces.map((t) => {
			const k = mesh.triEdges[t].indexOf(e);
			const s = mesh.triSigns[t][k];
			const [x, y, z] = mesh.tris[t];
			lines(hoverGroup, [[lift(x, 1.5), lift(y, 1.5)], [lift(y, 1.5), lift(z, 1.5)], [lift(z, 1.5), lift(x, 1.5)]], s > 0 ? 0xffb38a : 0x9fc3ff);
			return `<span style="color:${s > 0 ? '#ffb38a' : '#9fc3ff'}">${s > 0 ? '+1' : '−1'}</span> in face ${t}, where dω = ${fmt(domega[t])}`;
		});
		probe.innerHTML =
			`<div class="row"><b>edge ${e}</b> from vertex <span style="color:#7fa8ff">${a}</span> to <span style="color:#ff9a6e">${b}</span></div>` +
			`<div>ω = ${fmt(omega[e])} = <span style="color:${PART.exact}">${fmt(hod.exact[e])}</span> + <span style="color:${PART.coexact}">${fmt(hod.coexact[e])}</span> + <span style="color:${PART.harmonic}">${fmt(hod.harmonic[e])}</span></div>` +
			`<div class="note">column of d₀: −1 at its tail, +1 at its head, so (dα)(e) = α(${b}) − α(${a})</div>` +
			`<div class="note">row of d₁ᵀ: ${rows.join('; ')}${faces.length === 1 ? ' (a boundary edge)' : ''}</div>`;
	}

	let down: { x: number; y: number } | null = null;
	let stroke: number[] | null = null;
	const el = renderer.domElement;
	el.addEventListener('pointerdown', (e) => {
		down = { x: e.clientX, y: e.clientY };
		if (params.brush && space === 'surface') {
			const h = hit(e);
			if (h) {
				stroke = [h.t];
				el.setPointerCapture(e.pointerId);
				updateStroke();
			}
		}
	});
	el.addEventListener('pointermove', (e) => {
		if (stroke) {
			const h = hit(e);
			if (h && h.t !== stroke[stroke.length - 1]) {
				const path = D.facePath(mesh, stroke[stroke.length - 1], h.t, 12 * meanEdge);
				if (path.length) stroke.push(...path.slice(1));
				updateStroke();
			}
			return;
		}
		if (e.buttons) return;
		setHover(hit(e));
	});
	el.addEventListener('pointerleave', () => !stroke && setHover(null));
	el.addEventListener('pointerup', (e) => {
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
	function finishStroke(faces: number[]): void {
		if (faces.length < 3) return;
		const first = faces[0], last = faces[faces.length - 1];
		if (faces.length > 8 && D.norm(D.sub(D.centroid(mesh, first), D.centroid(mesh, last))) < 4 * meanEdge) {
			const back = D.facePath(mesh, last, first);
			faces = [...faces, ...back.slice(1)];
		}
		D.addCrossings(mesh, drawn, faces);
		strokes.push(faces);
		params.form = 'drawn';
		syncControls();
		compute();
	}

	// --- Solid: the 3D scene in a frame --------------------------------------------------------

	let frame: HTMLIFrameElement | null = null;
	const bridgeOf = (): LabBridge | undefined => (frame?.contentWindow as (Window & { __lab?: LabBridge }) | null)?.__lab;
	const hooked = new WeakSet<LabBridge>();
	function bridge(): Promise<LabBridge> {
		return new Promise((resolve) => {
			const poll = (): void => {
				const b = bridgeOf();
				if (b) {
					if (!hooked.has(b)) {
						hooked.add(b);
						b.onUser(() => userCallbacks.forEach((f) => f()));
					}
					resolve(b);
				} else setTimeout(poll, 60);
			};
			poll();
		});
	}
	let solidTimer = 0;
	function solidPanel(): void {
		const b = bridgeOf();
		if (!b || space !== 'solid') return;
		const nums = (s: unknown): number[] => (String(s).match(/-?\d+/g) ?? []).map(Number);
		const dims = nums(b.get('V · E · F · T')), ranks = nums(b.get('rank d₀ · d₁ · d₂')), betti = nums(b.get('Betti b₀…b₃'));
		if (dims.length === 4 && ranks.length === 3)
			renderComplex(complexHost, { dims, ranks, names: ['vertices: functions', 'edges: circulations', 'faces: fluxes', 'tetrahedra: densities'] });
		readout.innerHTML = [
			`<div>V · E · F · T = ${dims.join(' · ')}</div>`,
			`<div>rank d₀ · d₁ · d₂ = ${ranks.join(' · ')} (exact, over ℚ)</div>`,
			`<div>Betti numbers b₀…b₃ = <b style="color:#f2c14e">(${betti.join(', ')})</b></div>`,
			`<div>χ = V − E + F − T = ${String(b.get('χ = V − E + F − T'))}</div>`,
			`<div>d∘d = 0: ${String(b.get('d∘d = 0'))}</div>`,
		].join('');
	}
	function setSpace(s: Space): void {
		if (s === space) return;
		space = s;
		spaceSelect.value = s;
		const solid = s === 'solid';
		history.replaceState(null, '', solid ? '#solid' : location.pathname + location.search);
		if (solid && !frame) {
			frame = document.createElement('iframe');
			frame.title = 'grad, curl and div on a tetrahedral mesh: interactive scene';
			frame.src = `${BASE}lab/?embed=1#forms3d`;
			frame.allow = 'fullscreen';
			frame.className = 'solid-frame';
			view.appendChild(frame);
		}
		if (frame) frame.hidden = !solid;
		renderer.domElement.hidden = solid;
		view.classList.toggle('frame', solid);
		for (const c of twoD) c.hidden = solid;
		if (solid) {
			tag.innerHTML = `<b>A meshed region of space</b>: 0-, 1-, 2- and 3-forms on vertices, edges, faces and tetrahedra`;
			probe.innerHTML = `<div class="hint">The scene's own controls are in the panel at the top right of the view: region, degree k, apply d, Hodge decompose.</div>`;
			legend.innerHTML = `The same complex one dimension up: ${'Ω⁰ → Ω¹ → Ω² → Ω³'} with d₀ = grad, d₁ = curl, d₂ = div, as integer matrices on tetrahedra. Values are exact rationals.`;
			readout.innerHTML = '<div class="note">loading the scene…</div>';
			void bridge().then(solidPanel);
			solidTimer = window.setInterval(solidPanel, 700);
		} else {
			clearInterval(solidTimer);
			syncControls();
			draw();
			setHover(null);
		}
	}

	// --- Frame loop -----------------------------------------------------------------------------

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let phase = 0;
	const timer = new THREE.Timer();
	renderer.setAnimationLoop((time) => {
		if (space !== 'surface') return;
		timer.update(time);
		const dt = timer.getDelta();
		if (params.grow && params.mode === 'stokes') {
			phase += dt * (reduced.matches ? 0.12 : 0.35);
			params.radius = 0.05 + (RMAX[params.surface] - 0.05) * (0.5 - 0.5 * Math.cos(phase));
			radiusInput.value = String(params.radius);
			(radiusInput.nextElementSibling as HTMLOutputElement).textContent = params.radius.toFixed(2);
			draw();
		}
		if (flow.object.visible && !reduced.matches) flow.update(dt);
		controls.update();
		renderer.render(scene, camera);
	});

	// --- API for the Try scripts ------------------------------------------------------------------

	const captionEl = document.createElement('div');
	captionEl.className = 'try-caption';
	captionEl.hidden = true;
	captionEl.innerHTML = '<div class="text"></div><button type="button">stop</button>';
	view.appendChild(captionEl);
	let stopCaption: (() => void) | undefined;
	captionEl.querySelector('button')!.addEventListener('click', () => stopCaption?.());
	const userCallbacks: (() => void)[] = [];
	const user = (e: Event): void => {
		if (!e.isTrusted || captionEl.contains(e.target as Node)) return;
		for (const cb of userCallbacks) cb();
	};
	view.addEventListener('pointerdown', user, { capture: true });
	view.addEventListener('wheel', user, { capture: true, passive: true });
	controlsRow.addEventListener('input', user, { capture: true });
	controlsRow.addEventListener('click', user, { capture: true });

	const api: FormsStage = {
		root: document.querySelector<HTMLElement>('.stage')!,
		get params() {
			return params;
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
		space: setSpace,
		async solid() {
			setSpace('solid');
			return bridge();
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
			let faces = [nearest(curve(0))];
			for (let i = 1; i <= samples; i++) {
				const t = nearest(curve(i / samples));
				if (t !== faces[faces.length - 1]) faces.push(...D.facePath(mesh, faces[faces.length - 1], t).slice(1));
			}
			if (closed && faces[faces.length - 1] !== faces[0]) faces.push(...D.facePath(mesh, faces[faces.length - 1], faces[0]).slice(1));
			D.addCrossings(mesh, drawn, faces);
			strokes.push(faces);
			params.form = 'drawn';
			compute();
			syncControls();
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
		orbit(radians) {
			camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), radians).add(controls.target);
		},
		resetView() {
			controls.target.set(0, 0, 0);
			camera.position.copy(HOME);
		},
		info() {
			let plus = 0, minus = 0, sum = 0;
			zeroIdx.forEach((x) => !Number.isNaN(x) && ((sum += x), x > 0 ? (plus += x) : (minus -= x)));
			return { betti1: tc.leftover.length, energy: hod.energy, zeros: { plus, minus, sum } };
		},
		caption(html, onStop) {
			captionEl.hidden = html === null;
			if (html !== null) captionEl.querySelector('.text')!.innerHTML = html;
			stopCaption = onStop;
		},
		onUser(cb) {
			userCallbacks.push(cb);
		},
	};

	build();
	syncControls();
	setHover(null);
	if (/^#(solid|forms3d)$/.test(location.hash)) setSpace('solid');
	return api;
}
