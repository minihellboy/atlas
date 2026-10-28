import type * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type GUI from 'lil-gui';

export interface SceneContext {
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	gui: GUI;
}

export interface Demo {
	// Called once per frame before rendering; delta in seconds
	update?(delta: number): void;
	// Replaces the default renderer.render(scene, camera)
	render?(): void;
}

export type DemoSetup = (ctx: SceneContext) => Demo;
