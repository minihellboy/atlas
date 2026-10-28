import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';

// Hopf map S³ -> S²: a unit quaternion q maps to the point q·ẑ·q̄, i.e. where
// the rotation q sends the z axis. The preimage (fiber) of a point p is the
// great circle { q0·e^(kφ) : φ ∈ [0, 2π) } with q0 any rotation taking ẑ to p,
// because rotations about z leave ẑ fixed. Fibers are drawn in R³ via
// stereographic projection from q = 1, which sends great circles to circles;
// the fiber of the north pole passes through q = 1 and becomes the z axis.

const Z = new THREE.Vector3(0, 0, 1);

// Points further out than this are treated as "at infinity" and not drawn
const FAR = 60;

// Stereographic projection S³ -> R³ from the pole w = 1
function project(q: THREE.Quaternion, out: THREE.Vector3): boolean {
	const d = 1 - q.w;
	if (d < 1e-6) return false;
	out.set(q.x / d, q.y / d, q.z / d);
	return out.lengthSq() < FAR * FAR;
}

// --- Fat line batch ----------------------------------------------------------

// Many polylines in a single LineSegments2, with vertex positions rewritten
// in place every frame so the 4D view rotation stays cheap
class LineBatch {
	readonly mesh: LineSegments2;
	private segments = new Float32Array(0);
	private points = new Float32Array(0);
	private valid = new Uint8Array(0);
	private lineCount = 0;
	private pointCount = 0;
	private closed = false;

	constructor(material: LineMaterial) {
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
		this.mesh.frustumCulled = false;
	}

	allocate(lineCount: number, pointCount: number, closed: boolean, colors: THREE.Color[]): void {
		this.lineCount = lineCount;
		this.pointCount = pointCount;
		this.closed = closed;

		const segmentsPerLine = closed ? pointCount : pointCount - 1;
		const segmentCount = lineCount * segmentsPerLine;
		this.segments = new Float32Array(segmentCount * 6);
		this.points = new Float32Array(lineCount * pointCount * 3);
		this.valid = new Uint8Array(lineCount * pointCount);

		const colorArray = new Float32Array(segmentCount * 6);
		for (let l = 0; l < lineCount; l++) {
			const c = colors[l];
			for (let s = 0; s < segmentsPerLine; s++) {
				const o = (l * segmentsPerLine + s) * 6;
				colorArray.set([c.r, c.g, c.b, c.r, c.g, c.b], o);
			}
		}

		this.mesh.geometry.dispose();
		const geometry = new LineSegmentsGeometry();
		geometry.setPositions(this.segments);
		geometry.setColors(colorArray);
		this.mesh.geometry = geometry;
	}

	// fill(line, point, out) writes a projected point and returns false if it is at infinity
	update(fill: (line: number, point: number, out: THREE.Vector3) => boolean): void {
		const { points, valid, segments, lineCount, pointCount, closed } = this;
		const v = _v;

		for (let l = 0; l < lineCount; l++) {
			for (let p = 0; p < pointCount; p++) {
				const i = l * pointCount + p;
				valid[i] = fill(l, p, v) ? 1 : 0;
				points[i * 3] = v.x;
				points[i * 3 + 1] = v.y;
				points[i * 3 + 2] = v.z;
			}
		}

		// A segment touching a point at infinity collapses onto a finite point
		// of the same line, where it hides under the neighbouring segment
		const segmentsPerLine = closed ? pointCount : pointCount - 1;
		for (let l = 0; l < lineCount; l++) {
			const first = l * pointCount;
			let fallback = first;
			for (let p = first; p < first + pointCount; p++) {
				if (valid[p]) {
					fallback = p;
					break;
				}
			}

			for (let s = 0; s < segmentsPerLine; s++) {
				let a = first + s;
				let b = first + ((s + 1) % pointCount);
				if (!valid[a] || !valid[b]) {
					a = b = valid[a] ? a : valid[b] ? b : fallback;
				}
				const o = (l * segmentsPerLine + s) * 6;
				segments.set(points.subarray(a * 3, a * 3 + 3), o);
				segments.set(points.subarray(b * 3, b * 3 + 3), o + 3);
			}
		}

		const start = this.mesh.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
		start.data.needsUpdate = true;
	}
}

const _v = new THREE.Vector3();

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(0, 7, 6);
	scene.background = new THREE.Color(0x0b0b10);

	const params = {
		preset: 'nested tori',
		rings: 5,
		perRing: 24,
		latitude: -30,
		segments: 128,
		linewidth: 2,
		rotate4D: false,
		speed: 0.25,
		angle: 0, // degrees; the view rotation of S³ has period 720°
		tracer: true,
		tracerSpeed: 0.3,
		showBase: true,
	};

	// Both the fibers and the base sphere use z as "up", like the formulas above
	const fiberGroup = new THREE.Group();
	fiberGroup.rotation.x = -Math.PI / 2;
	scene.add(fiberGroup);

	const fiberMaterial = new LineMaterial({ vertexColors: true, linewidth: params.linewidth });
	const fibers = new LineBatch(fiberMaterial);
	fiberGroup.add(fibers.mesh);

	// --- Base sphere inset (S²) ------------------------------------------------

	const baseScene = new THREE.Scene();
	baseScene.background = new THREE.Color(0x18181f);
	const baseCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);

	const baseGroup = new THREE.Group();
	baseGroup.rotation.x = -Math.PI / 2;
	baseScene.add(baseGroup);

	const sphereGeometry = new THREE.SphereGeometry(1, 32, 16);
	baseGroup.add(
		new THREE.Mesh(sphereGeometry, new THREE.MeshBasicMaterial({ color: 0x24242e })),
		new THREE.LineSegments(
			new THREE.WireframeGeometry(new THREE.SphereGeometry(1.002, 24, 12)),
			new THREE.LineBasicMaterial({ color: 0x3a3a48 })
		)
	);

	const dotGeometry = new THREE.SphereGeometry(0.04, 12, 8);
	const dotMaterial = new THREE.MeshBasicMaterial();
	let baseDots = new THREE.InstancedMesh(dotGeometry, dotMaterial, 1);
	baseGroup.add(baseDots);

	// --- Fiber layout ------------------------------------------------------------

	let fiberStarts: THREE.Quaternion[] = []; // q0 per fiber
	const phases: { cos: number; sin: number }[] = [];

	function basePoints(): { points: THREE.Vector3[]; colors: THREE.Color[] } {
		const points: THREE.Vector3[] = [];
		const colors: THREE.Color[] = [];

		const add = (latDeg: number, lon: number): void => {
			const lat = THREE.MathUtils.degToRad(latDeg);
			points.push(new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)));
			const hue = lon / (2 * Math.PI);
			colors.push(new THREE.Color().setHSL(((hue % 1) + 1) % 1, 0.8, 0.35 + 0.3 * ((latDeg + 90) / 180)));
		};

		switch (params.preset) {
			case 'single torus':
				for (let i = 0; i < params.perRing; i++) add(params.latitude, (2 * Math.PI * i) / params.perRing);
				break;
			case 'nested tori':
				for (let r = 0; r < params.rings; r++) {
					// Northern latitudes give huge circles, so keep the tori mostly south
					const lat = -80 + (110 * (r + 0.5)) / params.rings;
					for (let i = 0; i < params.perRing; i++) add(lat, (2 * Math.PI * i) / params.perRing + r * 0.3);
				}
				break;
			case 'meridian':
				for (let i = 0; i < params.perRing; i++) add(-88 + (176 * i) / (params.perRing - 1), 0);
				break;
			case 'fibonacci': {
				const n = params.rings * params.perRing;
				const golden = Math.PI * (3 - Math.sqrt(5));
				for (let i = 0; i < n; i++) {
					const z = -1 + (2 * (i + 0.5)) / n;
					if (z > 0.95) continue; // fibers near the north pole are huge circles
					add(THREE.MathUtils.radToDeg(Math.asin(z)), i * golden);
				}
				break;
			}
		}

		return { points, colors };
	}

	function rebuild(): void {
		const { points, colors } = basePoints();

		fiberStarts = points.map((p) => new THREE.Quaternion().setFromUnitVectors(Z, p));

		phases.length = 0;
		for (let k = 0; k < params.segments; k++) {
			const phi = (2 * Math.PI * k) / params.segments;
			phases.push({ cos: Math.cos(phi), sin: Math.sin(phi) });
		}

		fibers.allocate(points.length, params.segments, true, colors);

		baseGroup.remove(baseDots);
		baseDots.dispose();
		baseDots = new THREE.InstancedMesh(dotGeometry, dotMaterial, Math.max(points.length, 1));
		baseDots.count = points.length;
		const m = new THREE.Matrix4();
		points.forEach((p, i) => {
			baseDots.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
			baseDots.setColorAt(i, colors[i]);
		});
		baseGroup.add(baseDots);

		dirty = true;
	}

	// --- View rotation of S³ ---------------------------------------------------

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

	// --- Slerp tracer --------------------------------------------------------------

	// A slerp path is a great-circle arc in S³. We follow q(t) along it,
	// highlight the fiber through q(t), and show its image q(t)·ẑ on S²
	const TRACER_POINTS = 97;
	const qA = new THREE.Quaternion();
	const qB = new THREE.Quaternion();
	const qT = new THREE.Quaternion();
	let tracerPhase = 0;

	const pathBatch = new LineBatch(new LineMaterial({ color: 0xffffff, linewidth: 3 }));
	pathBatch.allocate(1, TRACER_POINTS, false, [new THREE.Color(0xffffff)]);
	const activeFiber = new LineBatch(new LineMaterial({ color: 0xffffff, linewidth: 4, transparent: true, opacity: 0.9 }));
	const marker = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	fiberGroup.add(pathBatch.mesh, activeFiber.mesh, marker);

	const baseMarker = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const basePathGeometry = new THREE.BufferGeometry();
	basePathGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRACER_POINTS * 3), 3));
	const basePath = new THREE.Line(basePathGeometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
	baseGroup.add(baseMarker, basePath);

	const tmpQ = new THREE.Quaternion();
	const tmpV = new THREE.Vector3();

	function newPath(): void {
		qA.random();
		qB.random();
		const positions = basePathGeometry.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < TRACER_POINTS; i++) {
			tmpQ.slerpQuaternions(qA, qB, i / (TRACER_POINTS - 1));
			tmpV.copy(Z).applyQuaternion(tmpQ).multiplyScalar(1.01);
			positions.setXYZ(i, tmpV.x, tmpV.y, tmpV.z);
		}
		positions.needsUpdate = true;
		dirty = true;
	}

	activeFiber.allocate(1, params.segments, true, [new THREE.Color(0xffffff)]);

	function updateTracer(): void {
		const visible = params.tracer;
		pathBatch.mesh.visible = activeFiber.mesh.visible = marker.visible = visible;
		baseMarker.visible = basePath.visible = visible;
		if (!visible) return;

		const t = 0.5 - 0.5 * Math.cos(tracerPhase * Math.PI);
		qT.slerpQuaternions(qA, qB, t);

		pathBatch.update((_, i, out) => {
			tmpQ.slerpQuaternions(qA, qB, i / (TRACER_POINTS - 1));
			tmpQ.premultiply(viewLeft).multiply(viewRight);
			return project(tmpQ, out);
		});

		activeFiber.update((_, k, out) => fiberPoint(qT, k, out));

		tmpQ.copy(qT).premultiply(viewLeft).multiply(viewRight);
		marker.visible = project(tmpQ, marker.position);

		baseMarker.position.copy(Z).applyQuaternion(qT).multiplyScalar(1.01);
	}

	// --- GUI ---------------------------------------------------------------------

	let dirty = true;
	const markDirty = (): void => {
		dirty = true;
	};

	const layout = gui.addFolder('Fibers');
	layout.add(params, 'preset', ['nested tori', 'single torus', 'meridian', 'fibonacci']).onChange(rebuild);
	layout.add(params, 'rings', 1, 10, 1).onChange(rebuild);
	layout.add(params, 'perRing', 3, 64, 1).name('per ring').onChange(rebuild);
	layout.add(params, 'latitude', -85, 85, 1).name('latitude (single)').onChange(rebuild);
	layout.add(params, 'segments', 32, 256, 16).onChange(() => {
		rebuild();
		activeFiber.allocate(1, params.segments, true, [new THREE.Color(0xffffff)]);
	});
	layout.add(params, 'linewidth', 0.5, 6, 0.5).onChange((w: number) => {
		fiberMaterial.linewidth = w;
	});

	const view = gui.addFolder('4D view');
	view.add(params, 'rotate4D').name('rotate S³');
	view.add(params, 'speed', 0, 1, 0.01);
	view.add(params, 'angle', 0, 720, 0.1).listen().onChange(markDirty);

	const tracerFolder = gui.addFolder('Slerp tracer');
	tracerFolder.add(params, 'tracer').name('show').onChange(markDirty);
	tracerFolder.add(params, 'tracerSpeed', 0, 1, 0.01).name('speed');
	tracerFolder.add({ newPath }, 'newPath').name('new random path');
	tracerFolder.add(params, 'showBase').name('show S² inset');

	rebuild();
	newPath();

	// --- Frame -------------------------------------------------------------------

	return {
		update(delta) {
			if (params.rotate4D && params.speed > 0) {
				params.angle = (params.angle + delta * params.speed * 60) % 720;
				dirty = true;
			}

			updateView();

			if (dirty) {
				fibers.update((line, k, out) => fiberPoint(fiberStarts[line], k, out));
				dirty = false;
			}

			if (params.tracer) tracerPhase += delta * params.tracerSpeed;
			updateTracer();
		},

		render() {
			renderer.setScissorTest(false);
			renderer.render(scene, camera);

			if (!params.showBase) return;

			// Inset in the bottom-left corner, viewed from the same direction
			const size = Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.3);
			baseCamera.position.copy(camera.position).sub(controls.target).normalize().multiplyScalar(4.2);
			baseCamera.up.copy(camera.up);
			baseCamera.lookAt(0, 0, 0);

			renderer.setViewport(12, 12, size, size);
			renderer.setScissor(12, 12, size, size);
			renderer.setScissorTest(true);
			renderer.render(baseScene, baseCamera);

			renderer.setScissorTest(false);
			renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
		},
	};
};
