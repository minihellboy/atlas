import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, slider, spacer } from '../../deep/figure';
import { tex } from '../../tex';
import { select } from '../controls';
import { captionBox, type TryStage } from '../tries';
import { angularVelocity, conj, dot, interpolate, type Method, METHODS, mul, nearer, neg, norm, normalize, PAIRS, type Q, randomUnit, rotate, rotationAngle, rotationVector, type V3 } from './math';

// The slerp stage: two linked views of one interpolation. Left, a craft
// turning from pose A to pose B, with the path of its nose on a sphere and
// the axis it is turning about. Right, the same path in the ball of
// rotations: the point θ·n for a rotation by θ about n, radius π, opposite
// surface points identified. Turning one view turns the other.

export interface State {
	pair: number; // index into PAIRS, or −1 for a random pair
	a: Q;
	b: Q;
	method: Method;
	t: number;
	shortWay: boolean;
	centred: boolean; // draw q₀⁻¹q in the ball, so the start sits at the centre
	compare: boolean; // keep the slerp path visible beside another method's
	playing: boolean;
}

export interface SlerpStage extends TryStage {
	state: State;
	set(patch: Partial<State>): void;
	resetView(): void;
}

const BLUE = 0x6fb3f2, GOLD = 0xf2c14e, GREEN = 0x5fd3a6, WHITE = 0xe4e4ee, DIM = 0x3a3a4a;
const NOSE = 1.75; // radius of the sphere the nose moves on
const toThree = (q: Q, out: THREE.Quaternion): THREE.Quaternion => out.set(q[1], q[2], q[3], q[0]);
const deg = (x: number): string => `${((x * 180) / Math.PI).toFixed(1)}°`;
const fmt = (q: Q): string => `(${q.map((x) => (x < 0 ? '−' : ' ') + Math.abs(x).toFixed(3)).join(', ')})`;

interface View {
	host: HTMLElement;
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	distance: number;
}

function makeView(host: HTMLElement, distance: number): View {
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	host.prepend(renderer.domElement);
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x0e0e14);
	const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enablePan = false;
	controls.enableDamping = true;
	controls.minDistance = distance * 0.6;
	controls.maxDistance = distance * 1.8;
	const resize = (): void => {
		const w = host.clientWidth, h = host.clientHeight;
		if (!w || !h) return;
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(host);
	resize();
	return { host, renderer, scene, camera, controls, distance };
}

// A small craft pointing along +x: fuselage, wings and a fin, so that every orientation reads differently
function craft(wire: number | null): THREE.Object3D {
	const g = new THREE.Group();
	const tri = (points: number[], color: number): void => {
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
		geo.computeVertexNormals();
		if (wire !== null) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: wire, transparent: true, opacity: 0.8 })));
		else g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide, flatShading: true })));
	};
	// fuselage: a slim four-sided spindle
	const nose = [1.25, 0, 0], tail = [-0.9, 0, 0];
	const ring = [[0, 0.16, 0], [0, 0, 0.2], [0, -0.12, 0], [0, 0, -0.2]];
	const body: number[] = [];
	for (let k = 0; k < 4; k++) body.push(...nose, ...ring[k], ...ring[(k + 1) % 4], ...tail, ...ring[(k + 1) % 4], ...ring[k]);
	tri(body, 0xd6d6e0);
	tri([0.35, 0, 0.18, -0.75, 0, 1.05, -0.6, 0, 0.18, 0.35, 0, -0.18, -0.6, 0, -0.18, -0.75, 0, -1.05], BLUE); // wings in the xz-plane
	tri([-0.35, 0.1, 0, -0.95, 0.62, 0, -0.85, 0.1, 0], GOLD); // fin, up along +y
	return g;
}

function line(color: number, opacity = 1, dashed = false): THREE.Line {
	const mat = dashed ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.05, gapSize: 0.04 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
	return new THREE.Line(new THREE.BufferGeometry(), mat);
}
function setLine(l: THREE.Line | THREE.LineSegments, points: number[]): void {
	l.geometry.dispose();
	l.geometry = new THREE.BufferGeometry();
	l.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
	if ((l.material as THREE.Material).type === 'LineDashedMaterial') l.computeLineDistances();
}
function circle(radius: number, normal: 'x' | 'y' | 'z', color: number, opacity: number): THREE.Line {
	const pts: number[] = [];
	for (let i = 0; i <= 96; i++) {
		const a = (2 * Math.PI * i) / 96, c = radius * Math.cos(a), s = radius * Math.sin(a);
		pts.push(...(normal === 'x' ? [0, c, s] : normal === 'y' ? [c, 0, s] : [c, s, 0]));
	}
	const l = line(color, opacity);
	setLine(l, pts);
	return l;
}
const dotMesh = (color: number, r: number): THREE.Mesh => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color }));

export function mountStage(): SlerpStage {
	const objectHost = document.getElementById('object-view')!, ballHost = document.getElementById('ball-view')!;
	const probe = document.getElementById('probe')!;
	const left = makeView(objectHost, 8.4), right = makeView(ballHost, 3.7);

	// --- left: the object -----------------------------------------------------------
	left.scene.add(new THREE.HemisphereLight(0xffffff, 0x30303c, 1.5));
	const sun = new THREE.DirectionalLight(0xffffff, 2.2);
	sun.position.set(3, 5, 4);
	left.scene.add(sun);
	for (const n of ['x', 'y', 'z'] as const) left.scene.add(circle(NOSE, n, DIM, 0.55));
	const plane = craft(null), ghostA = craft(BLUE), ghostB = craft(GOLD);
	left.scene.add(plane, ghostA, ghostB);
	const trail = line(GREEN), trailRef = line(WHITE, 0.45, true);
	const noseDot = dotMesh(GREEN, 0.055), noseA = dotMesh(BLUE, 0.05), noseB = dotMesh(GOLD, 0.05);
	const axisNow = line(GOLD), axisFixed = line(WHITE, 0.35, true);
	left.scene.add(trail, trailRef, noseDot, noseA, noseB, axisNow, axisFixed);

	// --- right: the ball of rotations ---------------------------------------------------
	right.scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x5a6aa0, transparent: true, opacity: 0.07, depthWrite: false })));
	for (const n of ['x', 'y', 'z'] as const) right.scene.add(circle(1, n, 0x44445c, 0.9));
	const axes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: DIM }));
	setLine(axes, [-1, 0, 0, 1, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, -1, 0, 0, 1]);
	right.scene.add(axes);
	const path = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: GREEN }));
	const pathRef = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: WHITE, transparent: true, opacity: 0.4 }));
	const ticks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: GREEN, size: 0.045 }));
	const jump = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xf07a6e, dashSize: 0.04, gapSize: 0.04 }));
	const ballNow = dotMesh(WHITE, 0.04), ballA = dotMesh(BLUE, 0.045), ballB = dotMesh(GOLD, 0.045), centre = dotMesh(DIM, 0.02);
	right.scene.add(path, pathRef, ticks, jump, ballNow, ballA, ballB, centre);

	// --- linked cameras -----------------------------------------------------------------
	const home = new THREE.Vector3(0.55, 0.42, 0.72).normalize();
	const place = (v: View, dir: THREE.Vector3): void => {
		v.camera.position.copy(dir).multiplyScalar(v.distance);
		v.camera.lookAt(0, 0, 0);
		v.controls.update();
	};
	let syncing = false;
	const link = (from: View, to: View): void => {
		from.controls.addEventListener('change', () => {
			if (syncing) return;
			syncing = true;
			// same direction, the other view's own distance (its zoom is independent)
			const distance = to.camera.position.length() || to.distance;
			to.camera.position.copy(from.camera.position).normalize().multiplyScalar(distance);
			to.camera.up.copy(from.camera.up);
			to.camera.lookAt(0, 0, 0);
			syncing = false;
		});
	};
	link(left, right);
	link(right, left);
	place(left, home);
	place(right, home);

	// --- state --------------------------------------------------------------------------
	const state: State = { pair: 0, a: PAIRS[0].a, b: PAIRS[0].b, method: 'slerp', t: 0, shortWay: true, centred: false, compare: true, playing: false };
	let seed = 7;
	let dirty = true;
	const users: (() => void)[] = [];
	// The end of the path: the representative of pose B nearer to q₀ for the short way, the farther one for the long way
	const target = (): Q => {
		const near = nearer(state.a, state.b);
		return state.shortWay ? near : neg(near);
	};
	const at = (method: Method, t: number): Q => interpolate(method, state.a, target(), t);
	const inBall = (q: Q): V3 => {
		const v = rotationVector(state.centred ? mul(conj(state.a), normalize(q)) : normalize(q));
		return [v[0] / Math.PI, v[1] / Math.PI, v[2] / Math.PI];
	};

	function ballPath(method: Method): { segments: number[]; jumps: number[] } {
		const segments: number[] = [], jumps: number[] = [];
		const N = 240;
		let prev = inBall(at(method, 0));
		for (let i = 1; i <= N; i++) {
			const p = inBall(at(method, i / N));
			// a long step means the path left through the surface and came back at the opposite point
			if (Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) > 0.6) jumps.push(...prev, ...p);
			else segments.push(...prev, ...p);
			prev = p;
		}
		return { segments, jumps };
	}

	function rebuild(): void {
		const N = 160;
		const nose = (method: Method): number[] => {
			const pts: number[] = [];
			for (let i = 0; i <= N; i++) pts.push(...rotate(normalize(at(method, i / N)), [NOSE, 0, 0]));
			return pts;
		};
		setLine(trail, nose(state.method));
		const showRef = state.compare && state.method !== 'slerp';
		trailRef.visible = pathRef.visible = showRef;
		if (showRef) {
			setLine(trailRef, nose('slerp'));
			setLine(pathRef, ballPath('slerp').segments);
		}
		const { segments, jumps } = ballPath(state.method);
		setLine(path, segments);
		setLine(jump, jumps);
		jump.computeLineDistances();
		const tk: number[] = [];
		for (let i = 0; i <= 16; i++) tk.push(...inBall(at(state.method, i / 16)));
		ticks.geometry.dispose();
		ticks.geometry = new THREE.BufferGeometry();
		ticks.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tk, 3));

		toThree(state.a, ghostA.quaternion);
		toThree(normalize(target()), ghostB.quaternion);
		noseA.position.set(...rotate(state.a, [NOSE, 0, 0]));
		noseB.position.set(...rotate(normalize(target()), [NOSE, 0, 0]));
		ballA.position.set(...inBall(state.a));
		ballB.position.set(...inBall(target()));
		// the fixed axis of the single rotation taking A to B
		const d = rotationVector(mul(normalize(target()), conj(state.a)));
		const len = Math.hypot(...d) || 1;
		setLine(axisFixed, [(-2.4 * d[0]) / len, (-2.4 * d[1]) / len, (-2.4 * d[2]) / len, (2.4 * d[0]) / len, (2.4 * d[1]) / len, (2.4 * d[2]) / len]);
		axisFixed.computeLineDistances();
	}

	function frame(): void {
		const raw = at(state.method, state.t), q = normalize(raw);
		toThree(q, plane.quaternion);
		// a plain lerp is not a unit quaternion: as a linear map it rotates and shrinks by |q|²
		plane.scale.setScalar(state.method === 'lerp' ? dot(raw, raw) : 1);
		noseDot.position.set(...rotate(q, [NOSE, 0, 0]));
		ballNow.position.set(...inBall(q));
		const w = angularVelocity((t) => at(state.method, t), Math.min(0.999, Math.max(0.001, state.t)));
		const speed = Math.hypot(...w);
		const k = speed > 1e-6 ? 2.1 / speed : 0;
		setLine(axisNow, [-w[0] * k, -w[1] * k, -w[2] * k, w[0] * k, w[1] * k, w[2] * k]);

		const total = rotationAngle(state.a, target());
		const turned = 2 * Math.acos(Math.min(1, Math.abs(dot(state.a, q))));
		const flipped = state.shortWay && dot(state.a, state.b) < 0;
		const long = !state.shortWay;
		probe.innerHTML = `
			<div class="row"><i class="swatch" style="background:#6fb3f2"></i><b>${tex`q_0`}</b><code>${fmt(state.a)}</code></div>
			<div class="row"><i class="swatch" style="background:#f2c14e"></i><b>${tex`q_1`}</b><code>${fmt(target())}</code></div>
			<div class="row"><i class="swatch" style="background:#5fd3a6"></i><b>${tex`q(t)`}</b><code>${fmt(raw)}</code></div>
			<div class="note">${tex`q_0\cdot q_1`} = ${dot(state.a, target()).toFixed(3)}${flipped ? `, after replacing ${tex`q_1`} by ${tex`-q_1`}` : ''} · ${long ? 'the long way: ' : ''}${deg(long ? 2 * Math.PI - total : total)} between the poses</div>
			<div class="note">${tex`|q(t)|`} = ${norm(raw).toFixed(4)} · turned ${deg(turned)} from the start · turning at ${deg(speed)} per unit of ${tex`t`}</div>`;
	}

	const loop = (now: number): void => {
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if (state.playing) {
			state.t += dt * 0.22 * direction;
			if (state.t >= 1) [state.t, direction] = [1, -1];
			if (state.t <= 0) [state.t, direction] = [0, 1];
			tSlider.value = String(state.t);
			tSlider.nextElementSibling!.textContent = state.t.toFixed(2);
		}
		if (dirty) {
			rebuild();
			dirty = false;
		}
		// The probe (KaTeX) and the axis line change only with the state
		const key = `${state.a}|${state.b}|${state.method}|${state.t}|${state.shortWay}|${state.centred}|${state.compare}`;
		if (key !== lastKey) {
			frame();
			lastKey = key;
		}
		for (const v of [left, right]) {
			v.controls.update();
			v.renderer.render(v.scene, v.camera);
		}
		requestAnimationFrame(loop);
	};
	let last = performance.now(), direction = 1, lastKey = '';

	// --- controls -----------------------------------------------------------------------
	const oc = document.getElementById('object-controls')!, bc = document.getElementById('ball-controls')!;
	const methodSelect = select(oc, 'method', METHODS, state.method, (v) => set({ method: v }));
	const tSlider = slider(oc, 't', { min: 0, max: 1, step: 0.001, value: 0, format: (v) => v.toFixed(2) }, (v) => set({ t: v, playing: false }));
	const playButton = button(oc, '▶ Play', () => set({ playing: !state.playing }));
	spacer(oc);
	const shortButton = button(oc, 'short way', () => set({ shortWay: !state.shortWay }));
	const compareButton = button(oc, 'compare with slerp', () => set({ compare: !state.compare }));
	const pairSelect = select(bc, 'poses', [...PAIRS.map((p) => p.name), 'random pair'], PAIRS[0].name, (v) => {
		const i = PAIRS.findIndex((p) => p.name === v);
		if (i >= 0) set({ pair: i, a: PAIRS[i].a, b: PAIRS[i].b, t: 0 });
		else set({ pair: -1, a: randomUnit(seed++), b: randomUnit(seed++ + 500), t: 0 });
	});
	button(bc, 'New random pair', () => set({ pair: -1, a: randomUnit(seed++), b: randomUnit(seed++ + 500), t: 0 }));
	const centreButton = button(bc, 'centre on start', () => set({ centred: !state.centred }));

	function paint(): void {
		methodSelect.value = state.method;
		tSlider.value = String(state.t);
		tSlider.nextElementSibling!.textContent = state.t.toFixed(2);
		playButton.textContent = state.playing ? '❚❚ Pause' : '▶ Play';
		shortButton.classList.toggle('on', state.shortWay);
		compareButton.classList.toggle('on', state.compare);
		centreButton.classList.toggle('on', state.centred);
		pairSelect.selectedIndex = state.pair < 0 ? PAIRS.length : state.pair;
	}
	function set(patch: Partial<State>): void {
		const before = [state.a, state.b, state.method, state.shortWay, state.centred, state.compare];
		Object.assign(state, patch);
		if ([state.a, state.b, state.method, state.shortWay, state.centred, state.compare].some((x, i) => x !== before[i])) dirty = true;
		paint();
	}

	for (const el of [objectHost, ballHost, oc, bc]) for (const type of ['pointerdown', 'wheel', 'keydown'] as const) el.addEventListener(type, (e) => e.isTrusted && !(e.target as Element).closest?.('.try-caption') && users.forEach((f) => f()), { capture: true, passive: true });

	paint();
	requestAnimationFrame(loop);
	return {
		root: objectHost,
		caption: captionBox(objectHost),
		onUser: (f) => void users.push(f),
		state,
		set,
		resetView() {
			left.camera.up.set(0, 1, 0);
			right.camera.up.set(0, 1, 0);
			place(left, home);
			place(right, home);
		},
	};
}
