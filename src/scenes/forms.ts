import * as THREE from 'three';
import type { DemoSetup } from '../types';
import {
	cochain1,
	ddZero,
	dOf,
	edgePath,
	euler,
	FORMS,
	FORMS_FOR,
	hill,
	loopIntegral,
	orient,
	potential,
	region,
	sphere,
	stokes,
	torus,
	triArea,
	type Mesh,
	type V3,
} from './forms/dec';

// Differential forms as cochains on a triangulated surface. A 1-form α is
// stored as its integral along every edge; dα as the signed sum around every
// triangle; Stokes' theorem ∫_R dα = ∮_∂R α then holds exactly, edge by edge.
// Three surfaces: a hill (a disc), a torus (where dθ is closed but not
// exact), and the unit sphere with the connection 1-form of the Hopf bundle,
// whose curvature integrates to 2π although the discrete sum over the closed
// sphere must be 0: the missing 2π sits on the Dirac string at the south pole.

const MODES = ['Stokes on a region', 'Cycles around the torus', '0-form: ∫ df along a path'];
const RMAX: Record<string, number> = { hill: 4.2, torus: 4.8, sphere: 2.05 };
const CENTRE: Record<string, V3> = { hill: [0.4, -0.3, 0.8], torus: [1.7, 0, 0.65], sphere: [0, 0, 1] };

const fmt = (x: number): string => (Math.abs(x) < 5e-13 ? '0' : x.toFixed(6));

export const setup: DemoSetup = ({ scene, camera, controls, gui, renderer }) => {
	// Phones: pull the camera back and aim above the centre so the surface sits
	// clear of the caption, start with the panel closed and set smaller type
	const narrow = innerWidth < 700;
	camera.position.set(0, 4.2, 6.4).multiplyScalar(narrow ? 1.75 : 1);
	controls.target.set(0, narrow ? -1.6 : 0, 0);
	scene.background = new THREE.Color(0x111117);
	scene.add(new THREE.AmbientLight(0xffffff, 1.2));
	const sun = new THREE.DirectionalLight(0xffffff, 2.2);
	sun.position.set(3, 6, 4);
	scene.add(sun);

	// Math lives in z-up coordinates; the group turns it to three.js's y-up
	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2;
	scene.add(world);

	const params = {
		surface: 'sphere',
		form: 'monopole',
		mode: MODES[0],
		resolution: 18,
		radius: 1.2,
		animate: false,
		colour: true,
	};

	const surfaceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, flatShading: true });
	const surfaceMesh = new THREE.Mesh(new THREE.BufferGeometry(), surfaceMat);
	world.add(surfaceMesh);
	const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
	world.add(wire);
	const overlay = new THREE.Group();
	world.add(overlay);

	const caption = document.createElement('div');
	caption.style.cssText =
		`position:absolute;bottom:14px;right:${narrow ? 12 : 16}px;max-width:${narrow ? 'calc(100vw - 24px)' : 'min(560px,70vw)'};text-align:right;pointer-events:none;` +
		`color:#ddd;text-shadow:0 1px 3px #000;font:${narrow ? '11px/1.45' : '13px/1.55'} ui-monospace,monospace`;
	document.body.appendChild(caption);
	// The same calculus one dimension up, on tetrahedra: grad, curl and div
	const LINK_3D =
		'<br><span style="color:#999">In 3D, with grad, curl, div and the divergence theorem on tetrahedra: ' +
		'<a href="#forms3d" style="pointer-events:auto;color:#6fb3f2">#forms3d</a></span>';

	let mesh: Mesh;
	let alpha: Float64Array = new Float64Array();
	let dalpha: Float64Array = new Float64Array();
	let centre: V3 = CENTRE[params.surface];
	let pathEnds: [number, number] = [0, 0];
	let pickedEnd = 0;

	function build(): void {
		const n = params.resolution;
		world.scale.setScalar(params.surface === 'sphere' ? 1.9 : 1);
		mesh = orient(params.surface === 'hill' ? hill(n) : params.surface === 'torus' ? torus(n) : sphere(n));
		const p = new Float32Array(mesh.tris.length * 9);
		mesh.tris.forEach((tr, t) => tr.forEach((v, k) => p.set(mesh.pos[v], 9 * t + 3 * k)));
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length), 3));
		g.computeVertexNormals();
		surfaceMesh.geometry.dispose();
		surfaceMesh.geometry = g;
		const w = new Float32Array(mesh.edges.length * 6);
		mesh.edges.forEach(([a, b], e) => (w.set(mesh.pos[a], 6 * e), w.set(mesh.pos[b], 6 * e + 3)));
		wire.geometry.dispose();
		wire.geometry = new THREE.BufferGeometry();
		wire.geometry.setAttribute('position', new THREE.BufferAttribute(w, 3));
		pathEnds = [0, mesh.pos.length - 1];
		compute();
	}

	function compute(): void {
		const f = FORMS[params.form];
		alpha = cochain1(mesh, f);
		dalpha = dOf(mesh, alpha);
		draw();
	}

	// --- Drawing helpers ------------------------------------------------------------------

	const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
	const coneGeo = new THREE.ConeGeometry(1, 1, 12);
	const up = new THREE.Vector3(0, 1, 0);
	function tubes(segs: [V3, V3][], color: THREE.ColorRepresentation, radius: number, arrows = false): void {
		if (!segs.length) return;
		const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: new THREE.Color(color).multiplyScalar(0.25) });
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
				const s = Math.min(radius * 2.2, len * 0.3);
				m4.compose(a.clone().lerp(b, 0.6), q, new THREE.Vector3(s, s * 1.8, s));
				cm.setMatrixAt(i, m4);
			}
		});
		overlay.add(tm);
		if (cm) overlay.add(cm);
	}
	function clearOverlay(): void {
		for (const c of [...overlay.children]) {
			overlay.remove(c);
			const im = c as THREE.InstancedMesh;
			(im.material as THREE.Material).dispose();
			im.dispose();
		}
	}

	const neg = new THREE.Color(0x3d7bd9), zero = new THREE.Color(0x30303c), pos = new THREE.Color(0xe0683f), gold = new THREE.Color(0xf2c14e);
	function paint(value: (t: number) => number, scale: number, inRegion?: Uint8Array): void {
		const col = surfaceMesh.geometry.getAttribute('color') as THREE.BufferAttribute;
		const c = new THREE.Color();
		for (let t = 0; t < mesh.tris.length; t++) {
			const v = params.colour ? Math.max(-1, Math.min(1, value(t) / scale)) : 0;
			c.copy(zero).lerp(v < 0 ? neg : pos, Math.abs(v) ** 0.7);
			if (inRegion?.[t]) c.lerp(gold, 0.18).offsetHSL(0, 0, 0.06);
			for (let k = 0; k < 3; k++) col.setXYZ(3 * t + k, c.r, c.g, c.b);
		}
		col.needsUpdate = true;
	}
	const robustScale = (xs: number[]): number => {
		const s = xs.map(Math.abs).sort((a, b) => a - b);
		return Math.max(1e-9, s[Math.floor(0.95 * (s.length - 1))]);
	};

	// --- Modes ---------------------------------------------------------------------------

	function draw(): void {
		clearOverlay();
		const f = FORMS[params.form];
		const header =
			`<b style="color:#f2c14e">${f.name}</b> on the ${mesh.name}: ${f.note}<br>` +
			`V − E + F = ${mesh.pos.length} − ${mesh.edges.length} + ${mesh.tris.length} = <b>${euler(mesh)}</b> · d∘d = 0 on integer incidences: ${ddZero(mesh) ? '✓' : '✗'}<br>`;
		const density = (t: number): number => dalpha[t] / triArea(mesh, t);

		if (params.mode === MODES[2]) {
			// 0-forms: colour by f, path, Σ df = f(end) − f(start)
			const fv = mesh.pos.map(potential);
			const cen = (t: number): number => (fv[mesh.tris[t][0]] + fv[mesh.tris[t][1]] + fv[mesh.tris[t][2]]) / 3;
			paint(cen, robustScale(fv));
			const path = edgePath(mesh, pathEnds[0], pathEnds[1]);
			let sum = 0;
			const segs: [V3, V3][] = [];
			for (let i = 0; i + 1 < path.length; i++) {
				sum += fv[path[i + 1]] - fv[path[i]];
				segs.push([mesh.pos[path[i]], mesh.pos[path[i + 1]]]);
			}
			tubes(segs, 0xf2c14e, 0.025, true);
			caption.innerHTML =
				`<b style="color:#f2c14e">f = sin 1.3x · cos 0.9y + 0.6z</b>, a 0-form; df(edge) = f(head) − f(tail)<br>` +
				`path of ${path.length - 1} edges · Σ df = ${fmt(sum)} · f(end) − f(start) = ${fmt(fv[pathEnds[1]] - fv[pathEnds[0]])}<br>` +
				`<span style="color:#999">Stokes in dimension 1: ∫_γ df = f(∂γ). Click the surface twice to choose the ends.</span>` + LINK_3D;
			return;
		}

		if (params.mode === MODES[1] && mesh.cycles) {
			paint(density, robustScale(Array.from(mesh.tris, (_, t) => density(t))));
			const rows = mesh.cycles.map((c, k) => {
				const segs: [V3, V3][] = [];
				for (let i = 0; i + 1 < c.verts.length; i++) segs.push([mesh.pos[c.verts[i]], mesh.pos[c.verts[i + 1]]]);
				const color = k ? 0x6fb3f2 : 0x5fd3a6;
				tubes(segs, color, 0.03, true);
				return `<span style="color:#${new THREE.Color(color).getHexString()}">${c.name}</span>: ∮ α = ${fmt(loopIntegral(mesh, alpha, c.verts))}`;
			});
			caption.innerHTML =
				header +
				rows.join('<br>') +
				`<br><span style="color:#999">${params.form === 'angle' ? 'dα = 0 on every face, yet ∮ α ≠ 0 around the hole: α is closed, not exact. The longitude has no spanning surface on the torus. H¹(T²) = ℝ².' : 'For a closed form these numbers would depend only on the homology class of the loop.'}</span>` + LINK_3D;
			return;
		}

		// Region mode
		const faces = region(mesh, centre, params.radius);
		const inR = new Uint8Array(mesh.tris.length);
		for (const t of faces) inR[t] = 1;
		const s = stokes(mesh, f, alpha, dalpha, faces);
		paint(density, robustScale(Array.from(mesh.tris, (_, t) => density(t))), inR);
		tubes(
			s.boundary.map(({ edge, sign }) => {
				const [a, b] = mesh.edges[edge];
				return (sign > 0 ? [mesh.pos[a], mesh.pos[b]] : [mesh.pos[b], mesh.pos[a]]) as [V3, V3];
			}),
			0xf2c14e,
			0.022,
			true,
		);
		let note = 'Interior edges cancel in pairs, so the two sums agree to rounding; the flux is the smooth integral the cochains approximate.';
		if (params.form === 'monopole') {
			// The Dirac string: where the potential A = ½(1 − cos θ) dφ is singular
			tubes([[[0, 0, -1], [0, 0, -1.9]]], 0xf07a6e, 0.018);
			note = s.boundary.length
				? 'Grow the cap past the south pole: the boundary shrinks, the circulation tends to 2π, the flux to 2π.'
				: 'Whole sphere: no boundary, so the discrete sum is 0, but the flux is 2π = 2π·c₁. The missing 2π sits on the faces at the south pole, where A is singular: the Dirac string (red). No single A works on all of S²; this is the Hopf bundle.';
		}
		if (params.form === 'angle') note = 'dθ is closed: every region gives 0. Switch to cycles to see why it is not exact.';
		caption.innerHTML =
			header +
			`region: ${faces.length} faces, boundary: ${s.boundary.length} edges<br>` +
			`Σ<sub>faces</sub> dα = <b>${fmt(s.interior)}</b> · ∮<sub>∂R</sub> α = <b>${fmt(s.circulation)}</b> · difference ${Math.abs(s.interior - s.circulation).toExponential(1)}<br>` +
			`∫∫<sub>R</sub> curl A · n dS = ${fmt(s.flux)}${params.form === 'monopole' ? ` (2π = ${(2 * Math.PI).toFixed(6)}; flat faces have a little less area than the sphere)` : ''}<br>` +
			`<span style="color:#999">${note} Click the surface to move the region.</span>` + LINK_3D;
	}

	// --- GUI -------------------------------------------------------------------------------

	let formCtrl = gui.add(params, 'form', FORMS_FOR[params.surface]).name('1-form').onChange(compute);
	gui.add(params, 'surface', ['hill', 'torus', 'sphere']).onChange(() => {
		params.form = FORMS_FOR[params.surface][0];
		formCtrl.destroy();
		formCtrl = gui.add(params, 'form', FORMS_FOR[params.surface]).name('1-form').onChange(compute);
		centre = CENTRE[params.surface];
		radiusCtrl.max(RMAX[params.surface]);
		params.radius = Math.min(params.radius, RMAX[params.surface]);
		radiusCtrl.updateDisplay();
		if (params.mode === MODES[1] && params.surface !== 'torus') params.mode = MODES[0];
		modeCtrl.updateDisplay();
		build();
	});
	const modeCtrl = gui.add(params, 'mode', MODES).onChange(() => {
		if (params.mode === MODES[1] && params.surface !== 'torus') {
			params.surface = 'torus';
			params.form = 'angle';
			formCtrl.destroy();
			formCtrl = gui.add(params, 'form', FORMS_FOR.torus).name('1-form').onChange(compute);
			gui.controllersRecursive().forEach((c) => c.updateDisplay());
			build();
		} else draw();
	});
	const radiusCtrl = gui.add(params, 'radius', 0.05, RMAX[params.surface], 0.01).onChange(draw).listen();
	gui.add(params, 'animate').name('grow region');
	gui.add(params, 'resolution', 6, 40, 1).onFinishChange(build);
	gui.add(params, 'colour').name('colour faces').onChange(draw);
	if (narrow) gui.close();

	// Click: move the region centre, or pick path ends
	const ray = new THREE.Raycaster();
	const ndc = new THREE.Vector2();
	let downAt = [0, 0];
	renderer.domElement.addEventListener('pointerdown', (e) => (downAt = [e.clientX, e.clientY]));
	renderer.domElement.addEventListener('pointerup', (e) => {
		if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return; // a drag, not a click
		ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
		ray.setFromCamera(ndc, camera);
		const hit = ray.intersectObject(surfaceMesh)[0];
		if (!hit) return;
		const p = world.worldToLocal(hit.point.clone());
		const local: V3 = [p.x, p.y, p.z];
		if (params.mode === MODES[2]) {
			let best = 0, bd = Infinity;
			mesh.pos.forEach((q, i) => {
				const d = Math.hypot(q[0] - local[0], q[1] - local[1], q[2] - local[2]);
				if (d < bd) (bd = d, best = i);
			});
			pathEnds[pickedEnd] = best;
			pickedEnd = 1 - pickedEnd;
		} else centre = local;
		draw();
	});

	build();

	let phase = 0;
	return {
		update(dt) {
			if (!params.animate || params.mode !== MODES[0]) return;
			phase += dt * 0.35;
			params.radius = 0.05 + (RMAX[params.surface] - 0.05) * (0.5 - 0.5 * Math.cos(phase));
			draw();
		},
	};
};
