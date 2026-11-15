import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { whenVisible } from '../../../deep/figure';
import { LineBatch, baseColor } from '../fibration';

// One canvas per figure: a main 3D view with orbit controls and, optionally,
// a base sphere S² in a square on the right (an inset on phones) that turns
// with the main view's azimuth. Both groups are z-up like the formulas.
// Frames run only while the figure is on screen.

export interface FigView {
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	group: THREE.Group; // z-up, main view
	side: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; group: THREE.Group } | null;
	frame(cb: (dt: number) => void): void;
}

export function figView(body: HTMLElement, opts: { height: number; camera: [number, number, number]; side?: boolean; fov?: number }): FigView {
	body.style.padding = '0';
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	renderer.domElement.style.display = 'block';
	renderer.domElement.style.touchAction = 'none';
	body.appendChild(renderer.domElement);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(opts.fov ?? 40, 2, 0.05, 400);
	camera.position.set(...opts.camera);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.enablePan = false;
	controls.zoomToCursor = false;
	const group = new THREE.Group();
	group.rotation.x = -Math.PI / 2;
	scene.add(group);

	let side: FigView['side'] = null;
	if (opts.side) {
		const s = new THREE.Scene();
		const c = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
		const g = new THREE.Group();
		g.rotation.x = -Math.PI / 2;
		s.add(g);
		g.add(paintedSphere());
		side = { scene: s, camera: c, group: g };
	}

	let w = 1;
	let h = 1;
	// Main view and side square in CSS pixels: [x, y from bottom, width, height]
	let mainRect = [0, 0, 1, 1];
	let sideRect = [0, 0, 1, 1];
	const resize = (): void => {
		w = Math.max(1, body.clientWidth);
		h = Math.round(Math.min(opts.height, Math.max(300, w * 0.75)));
		renderer.setSize(w, h);
		if (side) {
			if (w < 640) {
				const s = Math.round(w * 0.36);
				mainRect = [0, 0, w, h];
				sideRect = [w - s - 6, 6, s, s];
			} else {
				const s = Math.round(Math.min(h * 0.86, w * 0.34));
				mainRect = [0, 0, w - s - 12, h];
				sideRect = [w - s - 12, Math.round((h - s) / 2), s, s];
			}
		} else mainRect = [0, 0, w, h];
		camera.aspect = mainRect[2] / mainRect[3];
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(body);
	resize();

	const callbacks: ((dt: number) => void)[] = [];
	const angles = new THREE.Spherical();
	const v = new THREE.Vector3();
	whenVisible(body, (_, dt) => {
		for (const cb of callbacks) cb(dt);
		controls.update();
		renderer.setScissorTest(true);
		renderer.setViewport(mainRect[0], mainRect[1], mainRect[2], mainRect[3]);
		renderer.setScissor(mainRect[0], mainRect[1], mainRect[2], mainRect[3]);
		renderer.render(scene, camera);
		if (side) {
			// Same azimuth as the main view, a fixed low elevation
			angles.setFromVector3(v.copy(camera.position).sub(controls.target));
			angles.set(4.3, 1.35, angles.theta);
			side.camera.position.setFromSpherical(angles);
			side.camera.lookAt(0, 0, 0);
			renderer.setViewport(sideRect[0], sideRect[1], sideRect[2], sideRect[3]);
			renderer.setScissor(sideRect[0], sideRect[1], sideRect[2], sideRect[3]);
			renderer.render(side.scene, side.camera);
		}
		renderer.setScissorTest(false);
	});

	return { scene, camera, controls, group, side, frame: (cb) => callbacks.push(cb) };
}

// The base sphere painted with the fibre colour map, dimmed, with a graticule
export function paintedSphere(): THREE.Group {
	const g = new THREE.Group();
	const geometry = new THREE.SphereGeometry(1, 64, 32);
	const position = geometry.attributes.position as THREE.BufferAttribute;
	const paint = new Float32Array(position.count * 3);
	const p = new THREE.Vector3();
	const c = new THREE.Color();
	for (let i = 0; i < position.count; i++) {
		baseColor(p.fromBufferAttribute(position, i).normalize(), c).multiplyScalar(0.3);
		paint.set([c.r, c.g, c.b], i * 3);
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
	g.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true })));

	const v: number[] = [];
	const at = (lat: number, lon: number): number[] => {
		const la = (lat * Math.PI) / 180;
		const lo = (lon * Math.PI) / 180;
		return [Math.cos(la) * Math.cos(lo) * 1.003, Math.cos(la) * Math.sin(lo) * 1.003, Math.sin(la) * 1.003];
	};
	for (let lat = -60; lat <= 60; lat += 30) for (let lon = 0; lon < 360; lon += 6) v.push(...at(lat, lon), ...at(lat, lon + 6));
	for (let lon = 0; lon < 360; lon += 30) for (let lat = -90; lat < 90; lat += 6) v.push(...at(lat, lon), ...at(lat + 6, lon));
	const lines = new THREE.BufferGeometry();
	lines.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
	g.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })));
	return g;
}

// A fat polyline (closed or open) whose points are rewritten on demand
export function fatLine(n: number, closed: boolean, color: THREE.ColorRepresentation, width = 3, opacity = 1): LineBatch {
	const batch = new LineBatch(new LineMaterial({ color, linewidth: width, transparent: opacity < 1, opacity }));
	batch.allocate(1, n, closed, [new THREE.Color(color)]);
	return batch;
}

export const dot = (radius: number, color: THREE.ColorRepresentation): THREE.Mesh =>
	new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color }));

// A thin line on the sphere through the given unit vectors
export function sphereLine(points: THREE.Vector3[], color: THREE.ColorRepresentation, closed = false): THREE.Line {
	const pts = (closed ? [...points, points[0]] : points).map((p) => p.clone().multiplyScalar(1.01));
	return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color }));
}
