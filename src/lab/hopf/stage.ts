import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { button, slider, spacer } from '../../deep/figure';
import { tex } from '../../tex';
import { select } from '../controls';
import {
	LineBatch,
	PRESETS,
	Z,
	baseColor,
	fiberStart,
	latDeg,
	lonDeg,
	pathLength,
	presetPoints,
	project,
	resamplePath,
	type Preset,
} from './fibration';

// The Hopf fibration as two linked views: the fibres in S³ (projected to R³)
// and their base points on S². Clicking the sphere adds a fibre, drawing on
// it adds the fibres over a path (a torus for a closed loop), and hovering
// either view highlights the matching fibre and point in both.
//
// mountStage() wires up the markup built by main.ts (#total-view, #base-view,
// their control rows and #probe) and returns a small API through which the
// "Try" scripts drive the same views.

export interface FiberGroup {
	kind: 'preset' | 'point' | 'path';
	points: THREE.Vector3[];
	path?: THREE.Vector3[]; // as drawn
	closed?: boolean;
	label?: string; // shown in the probe instead of the default
}

export interface Stage {
	root: HTMLElement;
	clear(): void;
	setPreset(preset: Preset, opts?: { rings?: number; perRing?: number; latitude?: number }): void;
	add(points: THREE.Vector3[], opts?: { path?: THREE.Vector3[]; closed?: boolean; label?: string }): FiberGroup;
	move(g: FiberGroup, points: THREE.Vector3[], path?: THREE.Vector3[]): void;
	indexOf(g: FiberGroup, k?: number): number;
	highlight(index: number): void;
	setRotate(on: boolean): void;
	setAngle(deg: number): void;
	setTracer(on: boolean): void;
	orbit(radians: number): void;
	resetView(): void;
	caption(html: string | null, onStop?: () => void): void;
	onUser(cb: () => void): void;
}

export function mountStage(): Stage {
	// --- Views -----------------------------------------------------------------------

	interface View {
		host: HTMLElement;
		renderer: THREE.WebGLRenderer;
		scene: THREE.Scene;
		camera: THREE.PerspectiveCamera;
		controls: OrbitControls;
	}

	function makeView(host: HTMLElement, fov: number, far: number, background: number): View {
		const renderer = new THREE.WebGLRenderer({ antialias: true });
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		host.prepend(renderer.domElement);
		const scene = new THREE.Scene();
		scene.background = new THREE.Color(background);
		const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, far);
		const controls = new OrbitControls(camera, renderer.domElement);
		controls.enableDamping = true;
		const resize = (): void => {
			const w = Math.max(1, host.clientWidth);
			const h = Math.max(1, host.clientHeight);
			renderer.setSize(w, h);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
		};
		new ResizeObserver(resize).observe(host);
		resize();
		return { host, renderer, scene, camera, controls };
	}

	const total = makeView(document.getElementById('total-view')!, 50, 200, 0x0b0b10);
	const base = makeView(document.getElementById('base-view')!, 35, 20, 0x111117);
	total.camera.position.set(0, 7, 6);
	// The sphere faces the viewer near its equator; the fibres are seen from above
	base.camera.position.set(0, Math.sin(0.17), Math.cos(0.17)).multiplyScalar(3.9);
	base.controls.enablePan = false;
	base.controls.minDistance = 2.4;
	base.controls.maxDistance = 7;

	// Both groups use z as "up", like the formulas
	const fiberGroup = new THREE.Group();
	fiberGroup.rotation.x = -Math.PI / 2;
	total.scene.add(fiberGroup);
	const baseGroup = new THREE.Group();
	baseGroup.rotation.x = -Math.PI / 2;
	base.scene.add(baseGroup);
	base.scene.updateMatrixWorld();

	const pointer = new THREE.Vector2();
	const raycaster = new THREE.Raycaster();
	raycaster.params.Line2 = { threshold: 6 };

	function aim(view: View, e: PointerEvent): void {
		const r = view.renderer.domElement.getBoundingClientRect();
		pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
		raycaster.setFromCamera(pointer, view.camera);
	}

	// --- State -------------------------------------------------------------------------

	const SEGMENTS = 128;

	const params = {
		preset: 'nested tori' as Preset,
		rings: 5,
		perRing: 24,
		latitude: -30,
		rotate: false,
		speed: 0.25,
		angle: 0, // degrees; the view rotation of S³ has period 720°
		tracer: false,
		tracerSpeed: 0.3,
		mode: 'point' as 'point' | 'path',
		link: true,
	};

	let presetGroup: FiberGroup = { kind: 'preset', points: [] };
	const userGroups: FiberGroup[] = [];

	// Flattened over all groups, one entry per fibre
	let basePts: THREE.Vector3[] = [];
	let colors: THREE.Color[] = [];
	let starts: THREE.Quaternion[] = [];
	let owners: FiberGroup[] = [];

	let dirty = true;
	let hover = -1;

	// --- Total space: the fibres ---------------------------------------------------------

	const fiberMaterial = new LineMaterial({ vertexColors: true, linewidth: 2, transparent: true });
	const fibers = new LineBatch(fiberMaterial);
	const hoverMaterial = new LineMaterial({ linewidth: 5 });
	const hoverFiber = new LineBatch(hoverMaterial);
	hoverFiber.allocate(1, SEGMENTS, true, [new THREE.Color()]);
	hoverFiber.mesh.visible = false;
	fiberGroup.add(fibers.mesh, hoverFiber.mesh);

	// --- Base: the sphere, painted with the colour map ----------------------------------

	const sphereGeometry = new THREE.SphereGeometry(1, 96, 48);
	{
		// The colour depends only on position, so the y-up vertices of
		// SphereGeometry can be read as z-up points directly
		const position = sphereGeometry.attributes.position as THREE.BufferAttribute;
		const paint = new Float32Array(position.count * 3);
		const p = new THREE.Vector3();
		const c = new THREE.Color();
		for (let i = 0; i < position.count; i++) {
			baseColor(p.fromBufferAttribute(position, i).normalize(), c).multiplyScalar(0.36);
			paint.set([c.r, c.g, c.b], i * 3);
		}
		sphereGeometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
	}
	const sphere = new THREE.Mesh(sphereGeometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
	baseGroup.add(sphere);

	// Graticule in z-up coordinates: latitudes every 30°, meridians every 30°
	{
		const v: number[] = [];
		const push = (a: THREE.Vector3, b: THREE.Vector3): void => {
			v.push(a.x, a.y, a.z, b.x, b.y, b.z);
		};
		const at = (lat: number, lon: number): THREE.Vector3 => {
			const la = THREE.MathUtils.degToRad(lat);
			const lo = THREE.MathUtils.degToRad(lon);
			return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)).multiplyScalar(1.002);
		};
		for (let lat = -60; lat <= 60; lat += 30) for (let lon = 0; lon < 360; lon += 4) push(at(lat, lon), at(lat, lon + 4));
		for (let lon = 0; lon < 360; lon += 30) for (let lat = -90; lat < 90; lat += 4) push(at(lat, lon), at(lat + 4, lon));
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
		baseGroup.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x050508, transparent: true, opacity: 0.5 })));
	}

	// North pole: the fibre at infinity
	const pole = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.05, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
	pole.position.copy(Z).multiplyScalar(1.004);
	baseGroup.add(pole);

	// Dots with a dark rim, so they read on top of the painted sphere: the rim is
	// the back faces of a larger sphere, which show only around the dot
	const dotMaterial = new THREE.MeshBasicMaterial({ transparent: true });
	const rimMaterial = new THREE.MeshBasicMaterial({ color: 0x08080c, transparent: true, side: THREE.BackSide });
	const dotGeometry = new THREE.SphereGeometry(0.032, 12, 8);
	const rimGeometry = new THREE.SphereGeometry(0.046, 12, 8);
	let dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, 1);
	let rims = new THREE.InstancedMesh(rimGeometry, rimMaterial, 1);

	const pathLines = new THREE.Group();
	baseGroup.add(pathLines);
	const pathMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });

	// The highlight ring lives in world space, facing out of the sphere. It draws
	// through the sphere, dimmed while its point is on the far side, since the
	// fibre being hovered often belongs to a point out of sight
	const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthTest: false });
	const ring = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.082, 32), ringMaterial);
	ring.renderOrder = 1;
	ring.visible = false;
	// The highlighted point itself stays solid while the others dim
	const hoverDotMaterial = new THREE.MeshBasicMaterial();
	const hoverDot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), hoverDotMaterial);
	hoverDot.visible = false;
	base.scene.add(hoverDot);
	base.scene.add(ring);

	// Live preview while drawing a path
	const PREVIEW_MAX = 4096;
	const previewGeometry = new THREE.BufferGeometry();
	previewGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PREVIEW_MAX * 3), 3));
	previewGeometry.setDrawRange(0, 0);
	const preview = new THREE.Line(previewGeometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
	preview.frustumCulled = false;
	baseGroup.add(preview);

	function rebuild(): void {
		presetGroup = { kind: 'preset', points: presetPoints(params.preset, params.rings, params.perRing, params.latitude) };
		refresh();
	}

	// Flatten the groups and rebuild everything that depends on the fibre list
	function refresh(): void {
		basePts = [];
		colors = [];
		starts = [];
		owners = [];
		for (const g of [presetGroup, ...userGroups]) {
			for (const p of g.points) {
				basePts.push(p);
				colors.push(baseColor(p));
				starts.push(fiberStart(p));
				owners.push(g);
			}
		}
		fibers.allocate(basePts.length, SEGMENTS, true, colors);

		baseGroup.remove(dots, rims);
		dots.dispose();
		rims.dispose();
		const n = Math.max(basePts.length, 1);
		dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, n);
		rims = new THREE.InstancedMesh(rimGeometry, rimMaterial, n);
		dots.count = rims.count = basePts.length;
		const m = new THREE.Matrix4();
		basePts.forEach((p, i) => {
			m.makeTranslation(p.x, p.y, p.z);
			dots.setMatrixAt(i, m);
			rims.setMatrixAt(i, m);
			dots.setColorAt(i, colors[i]);
		});
		baseGroup.add(rims, dots);

		refreshPaths();

		hover = -2; // force setHover to refresh
		setHover(-1);
		undoButton.disabled = userGroups.length === 0;
		dirty = true;
	}

	function addGroup(g: FiberGroup): void {
		userGroups.push(g);
		refresh();
	}

	// Path lines over the drawn groups on the sphere
	function refreshPaths(): void {
		for (const line of pathLines.children as THREE.Line[]) line.geometry.dispose();
		pathLines.clear();
		for (const g of userGroups) {
			if (!g.path) continue;
			const pts = (g.closed ? [...g.path, g.path[0]] : g.path).map((p) => p.clone().multiplyScalar(1.006));
			pathLines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), pathMaterial));
		}
	}

	// Move the points of a group in place (same count), for animations; a
	// different count rebuilds everything
	function moveGroup(g: FiberGroup, points: THREE.Vector3[], path?: THREE.Vector3[]): void {
		if (path) g.path = path;
		if (points.length !== g.points.length) {
			g.points = points;
			refresh();
			return;
		}
		g.points = points;
		const first = owners.indexOf(g);
		if (first < 0) return;
		const m = new THREE.Matrix4();
		points.forEach((p, k) => {
			const i = first + k;
			basePts[i] = p;
			baseColor(p, colors[i]);
			starts[i] = fiberStart(p);
			m.makeTranslation(p.x, p.y, p.z);
			dots.setMatrixAt(i, m);
			rims.setMatrixAt(i, m);
			dots.setColorAt(i, colors[i]);
		});
		dots.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
		if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
		fibers.recolor(colors);
		if (path) refreshPaths();
		if (hover >= first && hover < first + points.length) {
			const h = hover;
			hover = -2;
			setHover(h);
		}
		dirty = true;
	}

	// --- Hover linking -------------------------------------------------------------------

	const probe = document.getElementById('probe')!;
	const fmt = (x: number): string => (Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2));
	const signed = (x: number, unit: string): string => `${x < 0 ? '-' : '+'} ${fmt(Math.abs(x))}${unit}`;

	function setHover(i: number): void {
		if (i === hover) return;
		hover = i;
		const on = i >= 0;
		fiberMaterial.opacity = on ? 0.16 : 1;
		dotMaterial.opacity = rimMaterial.opacity = on ? 0.3 : 1;
		hoverFiber.mesh.visible = ring.visible = hoverDot.visible = on;

		if (!on) {
			probe.innerHTML = `<span class="hint">${basePts.length} fibre${basePts.length === 1 ? '' : 's'}. Hover a fibre or a point to pair them up; ${params.mode === 'point' ? 'click the sphere to add one' : 'drag on the sphere to draw a path'}.</span>`;
			return;
		}

		const p = basePts[i];
		hoverMaterial.color.copy(colors[i]).offsetHSL(0, 0, 0.12);
		const world = baseGroup.localToWorld(p.clone().multiplyScalar(1.004));
		ring.position.copy(world);
		hoverDot.position.copy(world);
		hoverDotMaterial.color.copy(colors[i]);
		ring.lookAt(world.clone().multiplyScalar(2));

		const q = starts[i];
		const g = owners[i];
		const group = g.label
			? g.label
			: g.kind === 'path'
				? `One of ${g.points.length} fibres over a drawn ${g.closed ? 'loop; together they form a torus' : 'path; together they form a band'}.`
				: g.kind === 'point'
					? 'Added by a click.'
					: `From the preset <i>${params.preset}</i>.`;
		const north = latDeg(p) > 80 ? ' Close to the north pole, so the fibre passes near q = 1 and is drawn huge.' : '';
		probe.innerHTML = `
			<div class="row"><span class="swatch" style="background:#${colors[i].getHexString()}"></span><span>fibre over lat <b>${latDeg(p).toFixed(1)}°</b>, lon <b>${lonDeg(p).toFixed(1)}°</b></span></div>
			<div class="row">${tex`q_0 = ${fmt(q.w)} ${signed(q.x, '\\,\\mathbf i')} ${signed(q.y, '\\,\\mathbf j')} ${signed(q.z, '\\,\\mathbf k')}`}</div>
			<div class="row">${tex`\{\, q_0\, e^{\mathbf k \varphi} : \varphi \in [0, 2\pi) \,\}`}</div>
			<div class="note">${group}${north}</div>`;
	}

	// --- 4D view rotation -----------------------------------------------------------------

	// Any rotation of S³ is q -> a·q·b. Left multiplication alone just permutes
	// fibers (it rotates S²); the right factor makes the picture tumble in 4D
	const viewLeft = new THREE.Quaternion();
	const viewRight = new THREE.Quaternion();
	const leftAxis = new THREE.Vector3(0, 1, 1).normalize();
	const rightAxis = new THREE.Vector3(1, 0, 0);

	function updateView(): void {
		const theta = THREE.MathUtils.degToRad(params.angle);
		viewLeft.setFromAxisAngle(leftAxis, theta);
		viewRight.setFromAxisAngle(rightAxis, theta * 0.61);
	}

	const phases = Array.from({ length: SEGMENTS }, (_, k) => {
		const phi = (2 * Math.PI * k) / SEGMENTS;
		return { cos: Math.cos(phi), sin: Math.sin(phi) };
	});
	const fiberQ = new THREE.Quaternion();
	const phaseQ = new THREE.Quaternion();

	// Point φ_k on the fiber starting at q0, rotated into view and projected
	function fiberPoint(q0: THREE.Quaternion, k: number, out: THREE.Vector3): boolean {
		const { cos, sin } = phases[k];
		phaseQ.set(0, 0, sin, cos); // e^(kφ)
		fiberQ.multiplyQuaternions(q0, phaseQ);
		fiberQ.premultiply(viewLeft).multiply(viewRight);
		return project(fiberQ, out);
	}

	// --- Slerp tracer ----------------------------------------------------------------------

	// A slerp path is a great-circle arc in S³. We follow q(t) along it,
	// highlight the fiber through q(t), and show its image q(t)·ẑ on S²
	const TRACER_POINTS = 97;
	const qA = new THREE.Quaternion();
	const qB = new THREE.Quaternion();
	const qT = new THREE.Quaternion();
	let tracerPhase = 0;

	const white = new THREE.Color(0xffffff);
	const tracerPath = new LineBatch(new LineMaterial({ color: 0xffffff, linewidth: 3 }));
	tracerPath.allocate(1, TRACER_POINTS, false, [white]);
	const tracerFiber = new LineBatch(new LineMaterial({ color: 0xffffff, linewidth: 4, transparent: true, opacity: 0.9 }));
	tracerFiber.allocate(1, SEGMENTS, true, [white]);
	const marker = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	fiberGroup.add(tracerPath.mesh, tracerFiber.mesh, marker);

	const baseMarker = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const basePathGeometry = new THREE.BufferGeometry();
	basePathGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRACER_POINTS * 3), 3));
	const basePath = new THREE.Line(basePathGeometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
	baseGroup.add(baseMarker, basePath);

	const tmpQ = new THREE.Quaternion();
	const tmpV = new THREE.Vector3();

	function newTracerPath(): void {
		qA.random();
		qB.random();
		const positions = basePathGeometry.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < TRACER_POINTS; i++) {
			tmpQ.slerpQuaternions(qA, qB, i / (TRACER_POINTS - 1));
			tmpV.copy(Z).applyQuaternion(tmpQ).multiplyScalar(1.01);
			positions.setXYZ(i, tmpV.x, tmpV.y, tmpV.z);
		}
		positions.needsUpdate = true;
	}

	function updateTracer(): void {
		const visible = params.tracer;
		tracerPath.mesh.visible = tracerFiber.mesh.visible = marker.visible = visible;
		baseMarker.visible = basePath.visible = visible;
		if (!visible) return;

		const t = 0.5 - 0.5 * Math.cos(tracerPhase * Math.PI);
		qT.slerpQuaternions(qA, qB, t);

		tracerPath.update((_, i, out) => {
			tmpQ.slerpQuaternions(qA, qB, i / (TRACER_POINTS - 1));
			tmpQ.premultiply(viewLeft).multiply(viewRight);
			return project(tmpQ, out);
		});
		tracerFiber.update((_, k, out) => fiberPoint(qT, k, out));

		tmpQ.copy(qT).premultiply(viewLeft).multiply(viewRight);
		marker.visible = project(tmpQ, marker.position);
		baseMarker.position.copy(Z).applyQuaternion(qT).multiplyScalar(1.01);
	}

	// --- Controls ----------------------------------------------------------------------------

	const totalControls = document.getElementById('total-controls')!;
	const baseControls = document.getElementById('base-controls')!;

	const presetSelect = select(totalControls, 'preset', PRESETS, params.preset, (v) => {
		params.preset = v;
		showPresetSliders();
		rebuild();
	});
	const ringsInput = slider(totalControls, 'rings', { min: 1, max: 10, step: 1, value: params.rings }, (v) => {
		params.rings = v;
		rebuild();
	});
	const perRingInput = slider(totalControls, 'per ring', { min: 3, max: 64, step: 1, value: params.perRing }, (v) => {
		params.perRing = v;
		rebuild();
	});
	const latitudeInput = slider(totalControls, 'latitude', { min: -85, max: 85, step: 1, value: params.latitude, format: (v) => `${v}°` }, (v) => {
		params.latitude = v;
		rebuild();
	});

	function showPresetSliders(): void {
		const show = (input: HTMLInputElement, on: boolean): void => {
			input.parentElement!.hidden = !on;
		};
		show(ringsInput, params.preset === 'nested tori' || params.preset === 'fibonacci');
		show(perRingInput, params.preset !== 'empty');
		show(latitudeInput, params.preset === 'single torus');
	}
	showPresetSliders();

	spacer(totalControls);

	const rotateButton = button(totalControls, 'rotate S³', (b) => {
		params.rotate = !params.rotate;
		b.classList.toggle('on', params.rotate);
	});
	rotateButton.title = 'Turn S³ by q ↦ a q b';
	const angleInput = slider(totalControls, 'angle', { min: 0, max: 720, step: 1, value: params.angle, format: (v) => `${Math.round(v)}°` }, (v) => {
		params.angle = v;
		dirty = true;
	});
	const angleOutput = angleInput.nextElementSibling as HTMLOutputElement;

	const tracerButton = button(totalControls, 'slerp tracer', (b) => {
		params.tracer = !params.tracer;
		b.classList.toggle('on', params.tracer);
		newPathButton.hidden = !params.tracer;
	});
	const newPathButton = button(totalControls, 'new path', () => newTracerPath());
	newPathButton.hidden = true;

	const modeButtons = (['point', 'path'] as const).map((mode) =>
		button(baseControls, mode === 'point' ? 'add point' : 'draw path', () => {
			params.mode = mode;
			for (const [b, m] of modeButtons) b.classList.toggle('on', m === params.mode);
			base.renderer.domElement.style.cursor = mode === 'path' ? 'crosshair' : '';
			if (hover < 0) {
				hover = -2;
				setHover(-1);
			}
		}),
	).map((b, i) => [b, (['point', 'path'] as const)[i]] as const);
	modeButtons[0][0].classList.add('on');

	spacer(baseControls);
	const undoButton = button(baseControls, 'undo', () => {
		userGroups.pop();
		refresh();
	});
	button(baseControls, 'clear', () => {
		userGroups.length = 0;
		params.preset = 'empty';
		presetSelect.value = 'empty';
		showPresetSliders();
		rebuild();
	});
	const linkButton = button(totalControls, 'link views', (b) => {
		params.link = !params.link;
		b.classList.toggle('on', params.link);
		if (params.link) {
			driver = total;
			syncCameras();
		}
	});
	linkButton.classList.add('on');
	linkButton.title = 'Turn both views together about the vertical axis: turning S² about its axis turns the fibres about theirs';

	// --- Linked cameras ----------------------------------------------------------------------

	// Turning S² about its axis by θ is conjugation q ↦ a q ā with a = e^(kθ/2):
	// it maps the fibre over p to the fibre over the turned point and turns the
	// projected picture about the vertical axis by the same θ. So the views share
	// that one angle (the azimuth), and each keeps its own elevation and distance.
	// Only the view being dragged drives
	let driver: View | null = null;
	for (const v of [total, base]) v.controls.addEventListener('start', () => (driver = v));
	const driverAngles = new THREE.Spherical();
	const otherAngles = new THREE.Spherical();

	function syncCameras(): void {
		if (!params.link || !driver) return;
		const other = driver === total ? base : total;
		driverAngles.setFromVector3(tmpV.copy(driver.camera.position).sub(driver.controls.target));
		otherAngles.setFromVector3(tmpV.copy(other.camera.position).sub(other.controls.target));
		otherAngles.theta = driverAngles.theta;
		other.camera.position.setFromSpherical(otherAngles).add(other.controls.target);
	}

	// --- Pointer: total view ---------------------------------------------------------------

	let totalPointer: PointerEvent | null = null;
	let totalDragging = false;
	let pickTotal = false;
	const totalCanvas = total.renderer.domElement;

	totalCanvas.addEventListener('pointermove', (e) => {
		totalPointer = e;
		pickTotal = !totalDragging;
	});
	totalCanvas.addEventListener('pointerdown', () => {
		totalDragging = true;
	});
	addEventListener('pointerup', () => {
		if (totalDragging && totalPointer) pickTotal = true;
		totalDragging = false;
	});
	totalCanvas.addEventListener('pointerleave', () => {
		totalPointer = null;
		if (!totalDragging) setHover(-1);
	});

	function pickFiber(): void {
		if (!totalPointer || basePts.length === 0) return;
		aim(total, totalPointer);
		const hit = raycaster.intersectObject(fibers.mesh, false)[0];
		setHover(hit?.faceIndex != null ? fibers.lineOf(hit.faceIndex) : -1);
	}

	// --- Pointer: base view ----------------------------------------------------------------

	const baseHost = base.host;
	const baseCanvas = base.renderer.domElement;

	function pickSphere(e: PointerEvent): THREE.Vector3 | null {
		aim(base, e);
		const hit = raycaster.intersectObject(sphere, false)[0];
		return hit ? baseGroup.worldToLocal(hit.point.clone()).normalize() : null;
	}

	// The dot nearest to p within a few degrees, or -1
	function nearestDot(p: THREE.Vector3): number {
		let best = -1;
		let bestDot = Math.cos(0.08);
		basePts.forEach((q, i) => {
			const d = q.dot(p);
			if (d > bestDot) {
				bestDot = d;
				best = i;
			}
		});
		return best;
	}

	let press: { x: number; y: number; drawing: THREE.Vector3[] | null } | null = null;

	function showPreview(path: THREE.Vector3[]): void {
		const positions = previewGeometry.attributes.position as THREE.BufferAttribute;
		const n = Math.min(path.length, PREVIEW_MAX);
		for (let i = 0; i < n; i++) positions.setXYZ(i, path[i].x * 1.006, path[i].y * 1.006, path[i].z * 1.006);
		positions.needsUpdate = true;
		previewGeometry.setDrawRange(0, n);
	}

	function finishPath(path: THREE.Vector3[]): void {
		previewGeometry.setDrawRange(0, 0);
		const L = pathLength(path);
		if (path.length < 3 || L < 0.08) {
			addGroup({ kind: 'point', points: [path[0]] });
			return;
		}
		// A path that ends near its start is a loop
		const closed = L > 0.8 && path[0].angleTo(path[path.length - 1]) < Math.max(0.2, 0.08 * L);
		const n = THREE.MathUtils.clamp(Math.round(L / 0.11), 8, 72);
		addGroup({ kind: 'path', points: resamplePath(path, n, closed), path, closed });
	}

	// Capture phase on the host runs before OrbitControls' listener on the canvas,
	// so drawing can switch the controls off before they start a rotation
	baseHost.addEventListener(
		'pointerdown',
		(e) => {
			if (e.button !== 0) return;
			const p = pickSphere(e);
			press = { x: e.clientX, y: e.clientY, drawing: null };
			if (params.mode === 'path' && p) {
				press.drawing = [p];
				base.controls.enabled = false;
				baseCanvas.setPointerCapture(e.pointerId);
			}
		},
		{ capture: true },
	);

	baseCanvas.addEventListener('pointermove', (e) => {
		if (press?.drawing) {
			const p = pickSphere(e);
			const last = press.drawing[press.drawing.length - 1];
			if (p && p.angleTo(last) > 0.012) {
				press.drawing.push(p);
				showPreview(press.drawing);
			}
			return;
		}
		if (e.buttons !== 0) return;
		const p = pickSphere(e);
		setHover(p ? nearestDot(p) : -1);
	});

	baseCanvas.addEventListener('pointerup', (e) => {
		if (!press) return;
		const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5;
		if (press.drawing) {
			finishPath(press.drawing);
			base.controls.enabled = true;
		} else if (!moved) {
			const p = pickSphere(e);
			if (p) addGroup({ kind: 'point', points: [p] });
		}
		press = null;
	});

	baseCanvas.addEventListener('pointerleave', () => {
		if (!press) setHover(-1);
	});

	// --- Frame -------------------------------------------------------------------------------

	rebuild();
	newTracerPath();

	const timer = new THREE.Timer();

	total.renderer.setAnimationLoop((timestamp) => {
		timer.update(timestamp);
		const delta = timer.getDelta();

		if (params.rotate && params.speed > 0) {
			params.angle = (params.angle + delta * params.speed * 60) % 720;
			angleInput.value = String(params.angle);
			angleOutput.textContent = `${Math.round(params.angle)}°`;
			dirty = true;
		}
		updateView();

		if (dirty) {
			fibers.update((line, k, out) => fiberPoint(starts[line], k, out));
			dirty = false;
			// The fibres moved under a resting pointer
			if (totalPointer && !totalDragging) pickTotal = true;
		}

		if (params.tracer) tracerPhase += delta * params.tracerSpeed;
		updateTracer();

		// The driving view first, so the other one follows within the same frame
		const [first, second] = driver === base ? [base, total] : [total, base];
		first.controls.update();
		syncCameras();
		second.controls.update();

		if (pickTotal) {
			pickTotal = false;
			pickFiber();
		}
		if (hover >= 0) {
			hoverFiber.update((_, k, out) => fiberPoint(starts[hover], k, out));
			const facing = tmpV.copy(base.camera.position).sub(ring.position).dot(ring.position) > 0;
			ringMaterial.opacity = facing ? 1 : 0.4;
		}

		total.renderer.render(total.scene, total.camera);
		base.renderer.render(base.scene, base.camera);
	});

	// --- API for the Try scripts -------------------------------------------------------------

	const captionEl = document.createElement('div');
	captionEl.className = 'try-caption';
	captionEl.hidden = true;
	captionEl.innerHTML = '<div class="text"></div><button type="button">stop</button>';
	total.host.appendChild(captionEl);
	let stopCaption: (() => void) | undefined;
	captionEl.querySelector('button')!.addEventListener('click', () => stopCaption?.());

	// Real input on the stage (not script calls) ends a running script
	const userCallbacks: (() => void)[] = [];
	const user = (e: Event): void => {
		if (!e.isTrusted || captionEl.contains(e.target as Node)) return;
		for (const cb of userCallbacks) cb();
	};
	for (const el of [total.host, base.host]) el.addEventListener('pointerdown', user, { capture: true });
	for (const el of [totalControls, baseControls]) {
		el.addEventListener('input', user, { capture: true });
		el.addEventListener('click', user, { capture: true });
	}
	total.host.addEventListener('wheel', user, { capture: true, passive: true });

	const setSlider = (input: HTMLInputElement, v: number, format: (v: number) => string = String): void => {
		input.value = String(v);
		(input.nextElementSibling as HTMLOutputElement).textContent = format(v);
	};
	const home = total.camera.position.clone();
	const baseHome = base.camera.position.clone();

	return {
		root: document.querySelector<HTMLElement>('.stage')!,
		clear() {
			userGroups.length = 0;
			this.setTracer(false);
			this.setRotate(false);
			this.setAngle(0);
			this.setPreset('empty');
		},
		setPreset(preset, opts = {}) {
			params.preset = preset;
			if (opts.rings !== undefined) setSlider(ringsInput, (params.rings = opts.rings));
			if (opts.perRing !== undefined) setSlider(perRingInput, (params.perRing = opts.perRing));
			if (opts.latitude !== undefined) setSlider(latitudeInput, (params.latitude = opts.latitude), (v) => `${v}°`);
			presetSelect.value = preset;
			showPresetSliders();
			rebuild();
		},
		add(points, opts = {}) {
			const g: FiberGroup = { kind: opts.path ? 'path' : 'point', points, ...opts };
			addGroup(g);
			return g;
		},
		move: moveGroup,
		indexOf(g, k = 0) {
			const i = owners.indexOf(g);
			return i < 0 ? -1 : i + k;
		},
		highlight(i) {
			setHover(i);
		},
		setRotate(on) {
			params.rotate = on;
			rotateButton.classList.toggle('on', on);
		},
		setAngle(deg) {
			params.angle = ((deg % 720) + 720) % 720;
			setSlider(angleInput, params.angle, (v) => `${Math.round(v)}°`);
			dirty = true;
		},
		setTracer(on) {
			if (params.tracer !== on) tracerButton.click();
		},
		orbit(radians) {
			total.camera.position.sub(total.controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), radians).add(total.controls.target);
			driver = total;
		},
		resetView() {
			total.controls.target.set(0, 0, 0);
			total.camera.position.copy(home);
			base.camera.position.copy(baseHome);
			driver = total;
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
}
