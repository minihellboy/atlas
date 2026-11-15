import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { TryStage } from '../tries';
import type { V3 } from './dec';
import type { Host, World } from './host';
import { mountSolid, type SolidApi, type SolidParams } from './solid';
import { mountSurface, type SurfaceApi, type SurfaceParams } from './surface';
import { Panel, tabs } from './ui';

// The forms stage: one view, one control bar, one side panel, and two worlds
// behind a Surface | Solid switch. The surface (surface.ts) carries a 1-form
// on a triangulated surface; the solid (solid.ts) the whole chain from
// functions to densities on a tetrahedral mesh. Both describe themselves to
// the same panel. mountStage() returns the API the Try scripts use.

export type Space = 'surface' | 'solid';

export interface FormsStage extends TryStage {
	readonly params: Readonly<SurfaceParams>;
	set(patch: Partial<SurfaceParams>): void;
	space(s: Space): void;
	drawCurve(curve: (t: number) => V3, opts?: { samples?: number; closed?: boolean }): void;
	clearDrawing(): void;
	centre(p: V3): void;
	orbit(radians: number): void;
	resetView(): void;
	info(): ReturnType<SurfaceApi['info']>;
	readonly solidParams: Readonly<SolidParams>;
	set3(patch: Partial<SolidParams>): void;
	applyD(): void;
	reset3(): void;
}

export function mountStage(): FormsStage {
	const view = document.getElementById('forms-view')!;
	const top = document.getElementById('forms-top')!;
	const bar = document.getElementById('forms-bar')!;
	const tag = view.querySelector<HTMLElement>('.tag')!;
	const narrow = innerWidth < 700;

	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	view.prepend(renderer.domElement);
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x0e0e14);
	const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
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
	const rim = new THREE.DirectionalLight(0x8fb0ff, 0.7);
	rim.position.set(-4, -2, -3);
	scene.add(sun, rim);

	let space: Space = /^#(solid|forms3d)$/.test(location.hash) ? 'solid' : 'surface';
	const panel = new Panel(document.getElementById('forms-panel')!, (p) => worldOf(space).setPart(p));

	const spaceTabs = tabs(top, 'space', [['surface', 'Surface'], ['solid', 'Solid <small>3D</small>']], space, (s) => setSpace(s));
	spaceTabs.el.classList.add('fs-space');
	const slot = (parent: HTMLElement, cls: string): HTMLElement => {
		const el = document.createElement('div');
		el.className = cls;
		parent.appendChild(el);
		return el;
	};
	const hostFor = (s: Space): Host => ({
		scene,
		camera,
		controls,
		canvas: renderer.domElement,
		panel,
		narrow,
		hint: (html) => void (tag.innerHTML = html),
		tabs: slot(top, 'fs-world-tabs'),
		bar: slot(bar, 'fs-world-bar'),
		isActive: () => space === s,
	});
	const hosts = { surface: hostFor('surface'), solid: hostFor('solid') };
	const surface = mountSurface(hosts.surface);
	const solid = mountSolid(hosts.solid);
	const worldOf = (s: Space): World => (s === 'surface' ? surface : solid);

	// Each world keeps its own camera pose
	const poses = new Map<Space, { position: THREE.Vector3; target: THREE.Vector3 }>();
	function enter(s: Space): void {
		for (const k of ['surface', 'solid'] as Space[]) {
			hosts[k].tabs.hidden = hosts[k].bar.hidden = k !== s;
			worldOf(k).show(k === s);
		}
		const pose = poses.get(s) ?? worldOf(s).home;
		camera.position.copy(pose.position);
		controls.target.copy(pose.target);
		panel.probe(null);
	}
	function setSpace(s: Space): void {
		if (s === space) return;
		poses.set(space, { position: camera.position.clone(), target: controls.target.clone() });
		space = s;
		spaceTabs.set(s);
		history.replaceState(null, '', s === 'solid' ? '#solid' : location.pathname + location.search);
		enter(s);
	}

	const timer = new THREE.Timer();
	renderer.setAnimationLoop((time) => {
		timer.update(time);
		worldOf(space).frame(timer.getDelta());
		controls.update();
		renderer.render(scene, camera);
	});

	// --- Captions and taking over -------------------------------------------------------------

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
	for (const el of [top, bar, document.getElementById('forms-panel')!]) {
		el.addEventListener('input', user, { capture: true });
		el.addEventListener('click', user, { capture: true });
	}

	const api: FormsStage = {
		root: document.querySelector<HTMLElement>('.stage')!,
		get params() {
			return surface.params;
		},
		set: (patch) => {
			setSpace('surface');
			surface.set(patch);
		},
		space: setSpace,
		drawCurve: (curve, opts) => surface.drawCurve(curve, opts),
		clearDrawing: () => surface.clearDrawing(),
		centre: (p) => surface.centre(p),
		orbit(radians) {
			camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), radians).add(controls.target);
		},
		resetView() {
			const home = worldOf(space).home;
			camera.position.copy(home.position);
			controls.target.copy(home.target);
		},
		info: () => surface.info(),
		get solidParams() {
			return solid.params;
		},
		set3: (patch) => {
			setSpace('solid');
			solid.set(patch);
		},
		applyD: () => solid.applyD(),
		reset3: () => solid.reset(),
		caption(html, onStop) {
			captionEl.hidden = html === null;
			if (html !== null) captionEl.querySelector('.text')!.innerHTML = html;
			stopCaption = onStop;
		},
		onUser(cb) {
			userCallbacks.push(cb);
		},
	};
	enter(space);
	return api;
}

export type { SurfaceApi, SolidApi };
