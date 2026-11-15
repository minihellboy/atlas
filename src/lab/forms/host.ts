import type * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Panel, Part } from './ui';

// What the stage gives each of its two worlds (the surface and the solid),
// and what it asks of them. Each world owns a group in the scene, its own
// tabs and control bar, and describes what it shows to the shared panel.

export interface Host {
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	canvas: HTMLCanvasElement;
	panel: Panel;
	narrow: boolean;
	hint(html: string): void; // the line over the top of the view: what the pointer does here
	tabs: HTMLElement; // this world's slot in the top bar
	bar: HTMLElement; // this world's control bar under the view
	isActive(): boolean;
}

export interface World {
	readonly part: Part;
	setPart(p: Part): void;
	show(on: boolean): void;
	frame(dt: number): void;
	home: { position: THREE.Vector3; target: THREE.Vector3 };
}
