import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { DemoSetup } from '../types';
import {
	body2,
	body3,
	Climber,
	ehrhartBound,
	extremalSimplex,
	matchedPoints,
	mulberry32,
	randomCandidate,
	slack,
	type Body,
	type Vec,
} from './ehrhart/geometry';

// Ehrhart's volume conjecture: a convex body K ⊂ Rⁿ whose centroid is a
// lattice point and the only interior lattice point has vol(K) ≤ (n+1)ⁿ/n!,
// with equality for the simplex conv{−𝟙, −𝟙 + (n+1)eᵢ} (n = 3: volume 32/3,
// n = 2: area 9/2). We draw Z³ around the body, classify every lattice point
// against the facet half-spaces (interior / boundary / outside), compute the
// volume and centroid exactly from the hull (tetrahedra from an inner point),
// and let a random search try to beat the bound. It never can; it is an
// illustration, not the 2026 proof.

type Mode = 'extremal simplex' | 'hill-climb search' | 'random bodies' | 'cube [−1,1]³' | 'prism Δ₂ × [−1,1]';
const MODES: Mode[] = ['extremal simplex', 'hill-climb search', 'random bodies', 'cube [−1,1]³', 'prism Δ₂ × [−1,1]'];

const BOUND3 = ehrhartBound(3); // 32/3
const BOUND2 = ehrhartBound(2); // 9/2
const LMIN = -4;
const LMAX = 5;

const GOLD = new THREE.Color(0xffc24d);
const RED = new THREE.Color(0xff3d5a);
const CYAN = new THREE.Color(0x58e1ff);
const DIM = new THREE.Color(0x7d8cb0);

const smooth = (x: number): number => x * x * (3 - 2 * x);

// Fixed shapes, both dimensions (the 2D panel shows the planar analogue)
function fixedShape(mode: Mode, dim: number): Vec[] {
	if (mode === 'cube [−1,1]³') {
		const pts: Vec[] = [];
		for (let i = 0; i < 1 << dim; i++) pts.push(Array.from({ length: dim }, (_, k) => ((i >> k) & 1 ? 1 : -1)));
		return pts;
	}
	if (mode === 'prism Δ₂ × [−1,1]') {
		const tri = extremalSimplex(2);
		return dim === 2 ? tri : [...tri.map((v) => [v[0], v[1], -1]), ...tri.map((v) => [v[0], v[1], 1])];
	}
	return extremalSimplex(dim);
}

// Shape of the display: a visual morph between vertex lists (nearest-point
// pairs interpolated, then the convex hull). Only the end states are candidates
class Morph {
	from: Vec[];
	to: Vec[];
	t = 1;
	duration = 1;
	constructor(pts: Vec[]) {
		this.from = pts;
		this.to = pts;
	}
	retarget(to: Vec[], current: Vec[], duration: number): void {
		this.from = current;
		this.to = to;
		this.t = 0;
		this.duration = duration;
	}
	snap(to: Vec[]): void {
		this.from = this.to = to;
		this.t = 1;
	}
	advance(delta: number): boolean {
		if (this.t >= 1) return false;
		this.t = Math.min(1, this.t + delta / this.duration);
		return true;
	}
	points(): Vec[] {
		return matchedPoints(this.from, this.to, smooth(this.t));
	}
}

function haloTexture(): THREE.Texture {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grad.addColorStop(0, 'rgba(255,255,255,1)');
	grad.addColorStop(0.25, 'rgba(255,255,255,0.45)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	const background = new THREE.Color(0x07080d);
	scene.background = background;
	scene.fog = new THREE.Fog(background, 14, 34);

	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.7;
	scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a1420, 0.6));
	const sun = new THREE.DirectionalLight(0xffffff, 1.4);
	sun.position.set(4, 8, 6);
	scene.add(sun);

	camera.position.set(-5.5, 6.0, 13.5);
	controls.target.set(0.6, 0.4, 0.6);
	controls.autoRotateSpeed = 0.6;

	const params = {
		mode: 'extremal simplex' as Mode,
		scale: 1,
		playing: true,
		stepsPerFrame: 20,
		rotate: true,
		ghost: true,
		showOutside: true,
		notes: true,
	};

	// --- Lattice Z³ --------------------------------------------------------------

	const side = LMAX - LMIN + 1;
	const COUNT = side ** 3;
	const lattice = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 2), new THREE.MeshBasicMaterial({ toneMapped: false }), COUNT);
	const latticePos: Vec[] = [];
	const dummy = new THREE.Object3D();
	for (let x = LMIN; x <= LMAX; x++)
		for (let y = LMIN; y <= LMAX; y++)
			for (let z = LMIN; z <= LMAX; z++) {
				latticePos.push([x, y, z]);
			}
	lattice.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
	scene.add(lattice);

	const halo = new THREE.Sprite(
		new THREE.SpriteMaterial({ map: haloTexture(), color: GOLD, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35, toneMapped: false })
	);
	halo.scale.setScalar(0.9);
	halo.renderOrder = 5;
	scene.add(halo);

	// --- Glass body ---------------------------------------------------------------

	const MAX_TRIS = 1200;
	const bodyGeometry = new THREE.BufferGeometry();
	const bodyPos = new Float32Array(MAX_TRIS * 9);
	const bodyNrm = new Float32Array(MAX_TRIS * 9);
	bodyGeometry.setAttribute('position', new THREE.BufferAttribute(bodyPos, 3));
	bodyGeometry.setAttribute('normal', new THREE.BufferAttribute(bodyNrm, 3));
	const glass = (side: THREE.Side, opacity: number): THREE.MeshPhysicalMaterial =>
		new THREE.MeshPhysicalMaterial({
			color: 0x6fb8ff,
			metalness: 0,
			roughness: 0.06,
			clearcoat: 1,
			clearcoatRoughness: 0.05,
			iridescence: 0.7,
			iridescenceIOR: 1.6,
			transparent: true,
			opacity,
			side,
			depthWrite: false,
			envMapIntensity: 0.9,
		});
	const back = new THREE.Mesh(bodyGeometry, glass(THREE.BackSide, 0.08));
	const front = new THREE.Mesh(bodyGeometry, glass(THREE.FrontSide, 0.14));
	back.renderOrder = 1;
	front.renderOrder = 2;
	back.frustumCulled = front.frustumCulled = false;
	scene.add(back, front);

	const edgeMaterial = new LineMaterial({ color: 0xa8eeff, linewidth: 1.8, toneMapped: false });
	const edges = new LineSegments2(new LineSegmentsGeometry(), edgeMaterial);
	edges.renderOrder = 3;
	scene.add(edges);

	// The extremal simplex as a faint reference
	const ghostMaterial = new LineMaterial({ color: 0xffc24d, linewidth: 1.2, transparent: true, opacity: 0.35, depthWrite: false });
	const ghost = new LineSegments2(new LineSegmentsGeometry(), ghostMaterial);
	{
		const S = extremalSimplex(3);
		const seg: number[] = [];
		for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) seg.push(...S[i], ...S[j]);
		ghost.geometry.setPositions(seg);
	}
	scene.add(ghost);

	// Centroid crosshair
	const crossMaterial = new LineMaterial({ color: 0xffffff, linewidth: 2, toneMapped: false });
	const cross = new LineSegments2(new LineSegmentsGeometry(), crossMaterial);
	cross.geometry.setPositions([-0.3, 0, 0, 0.3, 0, 0, 0, -0.3, 0, 0, 0.3, 0, 0, 0, -0.3, 0, 0, 0.3]);
	cross.renderOrder = 4;
	scene.add(cross);

	// Faint box around the lattice window
	const box = new THREE.LineSegments(
		new THREE.EdgesGeometry(new THREE.BoxGeometry(side - 0.4, side - 0.4, side - 0.4)),
		new THREE.LineBasicMaterial({ color: 0x232838 })
	);
	box.position.setScalar((LMIN + LMAX) / 2);
	scene.add(box);

	// --- Bloom -----------------------------------------------------------------------

	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.45, 0.82);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	window.addEventListener('resize', () => composer.setSize(innerWidth, innerHeight));

	const resolution = new THREE.Vector2();
	const syncResolution = (): void => {
		renderer.getSize(resolution);
		for (const m of [edgeMaterial, ghostMaterial, crossMaterial]) m.resolution.copy(resolution);
	};

	// --- Overlay -----------------------------------------------------------------------

	const PANEL_W = 340;
	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: `${PANEL_W}px`,
		padding: '10px 12px',
		background: 'rgba(10,12,18,0.86)',
		border: '1px solid #262b3a',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	const stats = document.createElement('div');
	const mkCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
		const c = document.createElement('canvas');
		c.width = w * devicePixelRatio;
		c.height = h * devicePixelRatio;
		Object.assign(c.style, { width: `${w}px`, height: `${h}px`, display: 'block', marginTop: '6px' });
		const g = c.getContext('2d')!;
		g.scale(devicePixelRatio, devicePixelRatio);
		return [c, g];
	};
	const GH = 58;
	const [gaugeCanvas, gg] = mkCanvas(PANEL_W, GH);
	const P2 = 170;
	const [planeCanvas, pg] = mkCanvas(PANEL_W, P2);
	const note = document.createElement('div');
	Object.assign(note.style, { marginTop: '6px', fontSize: '11px', color: '#8a90a0' });
	note.innerHTML =
		'<b style="color:#cfd3dc">What you see.</b> Z³ near the body; ' +
		'<span style="color:#ffc24d">gold</span> = the origin, which is the centroid (white cross) and must be the only interior lattice point; ' +
		'<span style="color:#58e1ff">cyan</span> = lattice points on the boundary (allowed); ' +
		'<span style="color:#ff3d5a">red</span> = extra interior points (hypothesis fails). Below: the planar case, bound 9/2. ' +
		'Volume, centroid and lattice counts are exact hull computations (1e-7 tolerance). ' +
		'The search is a random hill-climber that blows each body up about its centroid until a lattice point would enter: a numerical illustration, not the proof. ' +
		'Classical: n = 2 and simplices (Ehrhart). General upper bound: 2026, with a Lean proof. The equality case is open.';
	panel.append(stats, gaugeCanvas, planeCanvas, note);
	document.body.appendChild(panel);

	// --- State -----------------------------------------------------------------------------

	const rng = mulberry32(2026);
	let climber3: Climber | null = null;
	let climber2: Climber | null = null;
	let seedCounter = 1;
	const morph3 = new Morph(extremalSimplex(3));
	const morph2 = new Morph(extremalSimplex(2));
	let shown3: Body = body3(extremalSimplex(3))!;
	let shown2: Body = body2(extremalSimplex(2))!;
	let target3: Body | null = null; // the body the morph is heading to (for the search)
	let target2: Body | null = null;
	// The candidate being shown: every check and number refers to it. The glass
	// shape morphs toward it (in-between Minkowski shapes are not candidates)
	let goal3: Body = shown3;
	let goal2: Body = shown2;
	const go3 = (verts: Vec[], duration: number): void => {
		goal3 = body3(verts)!;
		if (duration > 0) morph3.retarget(verts, shown3.verts, duration);
		else morph3.snap(verts);
	};
	const go2 = (verts: Vec[], duration: number): void => {
		goal2 = body2(verts)!;
		if (duration > 0) morph2.retarget(verts, shown2.verts, duration);
		else morph2.snap(verts);
	};
	let randomTimer = 0;
	let dirty = true;
	const history: number[] = []; // volumes shown in search/random modes
	const history2: number[] = [];
	let best3 = 0;
	let best2 = 0;

	function scaledShape(dim: number): Vec[] {
		return fixedShape(params.mode, dim).map((v) => v.map((x) => x * params.scale));
	}

	function enterMode(): void {
		history.length = history2.length = 0;
		best3 = best2 = 0;
		target3 = target2 = null;
		randomTimer = 0;
		const isFixed = params.mode !== 'hill-climb search' && params.mode !== 'random bodies';
		scaleCtl.show(isFixed);
		// The search finds bodies in any orientation, so the fixed ghost would mislead there
		params.ghost = isFixed;
		ghostCtl.updateDisplay();
		if (isFixed) {
			go3(scaledShape(3), 1.2);
			go2(scaledShape(2), 1.2);
		} else if (params.mode === 'hill-climb search') {
			restartSearch();
		} else {
			nextRandom();
		}
		dirty = true;
	}

	function restartSearch(): void {
		seedCounter++;
		climber3 = new Climber(3, 1000 + seedCounter);
		climber2 = new Climber(2, 2000 + seedCounter);
		history.length = history2.length = 0;
		best3 = best2 = 0;
		pushSearchTargets(1.0);
	}

	function pushSearchTargets(duration: number): void {
		if (!climber3 || !climber2) return;
		if (climber3.current !== target3 && morph3.t >= 1) {
			target3 = climber3.current;
			go3(target3.verts, duration);
			history.push(target3.volume);
			best3 = Math.max(best3, target3.volume);
		}
		if (climber2.current !== target2 && morph2.t >= 1) {
			target2 = climber2.current;
			go2(target2.verts, duration);
			history2.push(target2.volume);
			best2 = Math.max(best2, target2.volume);
		}
		if (history.length > 240) history.shift();
		if (history2.length > 240) history2.shift();
	}

	function nextRandom(): void {
		const b3 = randomCandidate(rng, 3);
		const b2 = randomCandidate(rng, 2);
		go3(b3.verts, 1.1);
		go2(b2.verts, 1.1);
		history.push(b3.volume);
		history2.push(b2.volume);
		best3 = Math.max(best3, b3.volume);
		best2 = Math.max(best2, b2.volume);
		if (history.length > 60) history.shift();
		if (history2.length > 60) history2.shift();
	}

	// --- Rebuild the 3D display from the current morph ------------------------------------

	let counts = { interior: 0, boundary: 0, extra: 0 };
	const tmpColor = new THREE.Color();

	function rebuild3(): void {
		const b = body3(morph3.points());
		if (!b) return;
		shown3 = b;

		// Triangles (flat shaded)
		const nTri = Math.min(b.faces.length, MAX_TRIS);
		for (let f = 0; f < nTri; f++) {
			const n = b.normals[f];
			for (let k = 0; k < 3; k++) {
				const v = b.verts[b.faces[f][k]];
				bodyPos.set(v, f * 9 + k * 3);
				bodyNrm.set(n, f * 9 + k * 3);
			}
		}
		bodyGeometry.setDrawRange(0, nTri * 3);
		bodyGeometry.attributes.position.needsUpdate = true;
		bodyGeometry.attributes.normal.needsUpdate = true;
		bodyGeometry.computeBoundingSphere();

		// Feature edges: skip the diagonals inside coplanar facets
		const owner = new Map<string, number>();
		b.faces.forEach((t, f) => {
			for (let k = 0; k < 3; k++) owner.set(`${t[k]},${t[(k + 1) % 3]}`, f);
		});
		const seg: number[] = [];
		b.faces.forEach((t, f) => {
			for (let k = 0; k < 3; k++) {
				const a = t[k], c = t[(k + 1) % 3];
				if (a > c) continue;
				const g = owner.get(`${c},${a}`);
				const na = b.normals[f];
				const nb = g === undefined ? na : b.normals[g];
				if (g !== undefined && na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2] > 1 - 1e-7) continue;
				seg.push(...b.verts[a], ...b.verts[c]);
			}
		});
		edges.geometry.dispose();
		edges.geometry = new LineSegmentsGeometry().setPositions(seg);

		// Classify every lattice point in the window
		let interior = 0, boundary = 0, extra = 0;
		const tol = 1e-7;
		for (let i = 0; i < COUNT; i++) {
			const p = latticePos[i];
			const s = slack(goal3, p);
			const isOrigin = p[0] === 0 && p[1] === 0 && p[2] === 0;
			let r = 0.75;
			if (s < -tol) {
				interior++;
				if (isOrigin) {
					tmpColor.copy(GOLD).multiplyScalar(1.15);
					r = 2.4;
				} else {
					extra++;
					tmpColor.copy(RED).multiplyScalar(2);
					r = 1.9;
				}
			} else if (s <= tol) {
				boundary++;
				tmpColor.copy(CYAN).multiplyScalar(isOrigin ? 2.2 : 1.5);
				r = 1.45;
			} else {
				const glow = params.showOutside ? 0.06 + 0.55 * Math.exp(-1.8 * s) : 0;
				tmpColor.copy(DIM).multiplyScalar(glow);
				r = params.showOutside ? 0.6 + 0.4 * Math.exp(-1.8 * s) : 0;
			}
			dummy.position.set(p[0], p[1], p[2]);
			dummy.scale.setScalar(r);
			dummy.updateMatrix();
			lattice.setMatrixAt(i, dummy.matrix);
			lattice.setColorAt(i, tmpColor);
		}
		lattice.instanceMatrix.needsUpdate = true;
		lattice.instanceColor!.needsUpdate = true;
		counts = { interior, boundary, extra };

		cross.position.set(goal3.centroid[0], goal3.centroid[1], goal3.centroid[2]);
		edgeMaterial.color.copy(extra ? RED : new THREE.Color(0xa8eeff)).multiplyScalar(1.2);
	}

	function rebuild2(): void {
		const b = body2(morph2.points());
		if (b) shown2 = b;
	}

	// --- Overlay drawing --------------------------------------------------------------------

	const fmt = (x: number, d = 3): string => (Math.abs(x) < 5e-4 ? 0 : x).toFixed(d);

	function drawStats(): void {
		const b = goal3;
		const ok = counts.extra === 0 && Math.hypot(...b.centroid) < 1e-6;
		const morphing = morph3.t < 1;
		const pct = (100 * b.volume) / BOUND3;
		stats.innerHTML =
			`<b style="color:#fff">n = 3</b> &middot; ${params.mode}${morphing ? ' <span style="color:#7d8392">(glass morphing toward it)</span>' : ''}<br>` +
			`vol(K) = <b style="color:#a8eeff">${b.volume.toFixed(4)}</b> &nbsp;/&nbsp; (n+1)<sup>n</sup>/n! = 32/3 &asymp; ${BOUND3.toFixed(4)} &nbsp;(${pct.toFixed(1)}%)<br>` +
			`centroid (${b.centroid.map((c) => fmt(c)).join(', ')}) &nbsp;&middot;&nbsp; ${b.verts.length} vertices<br>` +
			`interior lattice points: <b style="color:${counts.extra ? '#ff3d5a' : '#ffc24d'}">${counts.interior}</b>` +
			(counts.extra ? ` &mdash; <span style="color:#ff3d5a">${counts.extra} besides 0: hypothesis fails</span>` : ' (the centroid)') +
			` &nbsp;&middot;&nbsp; boundary: <span style="color:#58e1ff">${counts.boundary}</span><br>` +
			(ok ? '<span style="color:#7fd38a">hypothesis holds &rArr; bound applies</span>' : '<span style="color:#ff8a5a">hypothesis fails &rArr; no bound</span>') +
			(climber3 && params.mode === 'hill-climb search'
				? ` &nbsp;&middot;&nbsp; search: ${climber3.steps.toLocaleString()} steps, ${climber3.restarts} restarts, best ${climber3.best.volume.toFixed(3)}`
				: '');
	}

	function drawGauge(): void {
		const g = gg;
		g.clearRect(0, 0, PANEL_W, GH);
		const x0 = 0, x1 = PANEL_W - 4, top = 4, barH = 12;
		const vMax = BOUND3 * 1.25;
		const X = (v: number): number => x0 + (Math.min(v, vMax) / vMax) * (x1 - x0);
		g.fillStyle = '#1a1e2a';
		g.fillRect(x0, top, x1 - x0, barH);
		const v = goal3.volume;
		const over = v > BOUND3 + 1e-6;
		const grad = g.createLinearGradient(x0, 0, X(v), 0);
		grad.addColorStop(0, '#2b6c9a');
		grad.addColorStop(1, over ? '#ff3d5a' : '#a8eeff');
		g.fillStyle = grad;
		g.fillRect(x0, top, X(v) - x0, barH);
		// Bound
		g.fillStyle = '#ffc24d';
		g.fillRect(X(BOUND3) - 1, top - 3, 2, barH + 6);
		g.font = '10px ui-monospace, monospace';
		g.textAlign = 'left';
		g.fillText('32/3', X(BOUND3) + 4, top + 10);
		if (best3 > 0) {
			g.fillStyle = '#fff';
			g.fillRect(X(best3) - 0.5, top - 2, 1, barH + 4);
		}

		// History of shown volumes
		const hy0 = top + barH + 8, hy1 = GH - 2;
		const Y = (vol: number): number => hy1 - (Math.min(vol, vMax) / vMax) * (hy1 - hy0) * 1.0;
		g.strokeStyle = 'rgba(255,194,77,0.5)';
		g.setLineDash([3, 3]);
		g.beginPath();
		g.moveTo(x0, Y(BOUND3));
		g.lineTo(x1, Y(BOUND3));
		g.stroke();
		g.setLineDash([]);
		if (history.length > 1) {
			g.strokeStyle = '#a8eeff';
			g.lineWidth = 1.3;
			g.beginPath();
			const n = Math.max(history.length - 1, 1);
			history.forEach((vol, i) => {
				const x = x0 + (i / n) * (x1 - x0);
				if (i === 0) g.moveTo(x, Y(vol));
				else g.lineTo(x, Y(vol));
			});
			g.stroke();
			g.lineWidth = 1;
		} else {
			g.fillStyle = '#5a6070';
			g.fillText('volume history (search / random modes)', x0 + 4, hy1 - 4);
		}
	}

	function drawPlane(): void {
		const g = pg;
		g.clearRect(0, 0, PANEL_W, P2);
		const S = 21; // px per unit
		const ox = 3.2 * S, oy = P2 - 3.2 * S; // origin pixel; window ≈ [-3.2, 4.9]²
		const X = (x: number): number => ox + x * S;
		const Y = (y: number): number => oy - y * S;
		g.save();
		g.beginPath();
		g.rect(0, 0, P2, P2);
		g.clip();
		g.fillStyle = '#0c0f16';
		g.fillRect(0, 0, P2, P2);

		const b = goal2; // checks refer to the candidate, the outline to the morph
		const shape = shown2;
		// Body
		g.beginPath();
		shape.verts.forEach((v, i) => (i ? g.lineTo(X(v[0]), Y(v[1])) : g.moveTo(X(v[0]), Y(v[1]))));
		g.closePath();
		g.fillStyle = 'rgba(88,225,255,0.16)';
		g.fill();
		let extra = 0;
		for (let x = -4; x <= 6; x++) for (let y = -4; y <= 6; y++) {
			const s = slack(b, [x, y]);
			if (s < -1e-7 && (x || y)) extra++;
		}
		g.strokeStyle = extra ? '#ff3d5a' : '#a8eeff';
		g.lineWidth = 1.6;
		g.stroke();
		// Ghost 9/2 triangle
		if (params.ghost) {
			g.setLineDash([3, 3]);
			g.strokeStyle = 'rgba(255,194,77,0.6)';
			g.lineWidth = 1;
			g.beginPath();
			extremalSimplex(2).forEach((v, i) => (i ? g.lineTo(X(v[0]), Y(v[1])) : g.moveTo(X(v[0]), Y(v[1]))));
			g.closePath();
			g.stroke();
			g.setLineDash([]);
		}
		// Lattice points
		for (let x = -4; x <= 6; x++) for (let y = -4; y <= 6; y++) {
			const s = slack(b, [x, y]);
			let color = 'rgba(125,140,176,0.35)', r = 1.3;
			if (s < -1e-7) (color = x || y ? '#ff3d5a' : '#ffc24d'), (r = x || y ? 2.6 : 3.2);
			else if (s <= 1e-7) (color = '#58e1ff'), (r = 2.2);
			g.fillStyle = color;
			g.beginPath();
			g.arc(X(x), Y(y), r, 0, Math.PI * 2);
			g.fill();
		}
		// Centroid
		const cx = X(b.centroid[0]), cy = Y(b.centroid[1]);
		g.strokeStyle = '#fff';
		g.lineWidth = 1.2;
		g.beginPath();
		g.moveTo(cx - 5, cy);
		g.lineTo(cx + 5, cy);
		g.moveTo(cx, cy - 5);
		g.lineTo(cx, cy + 5);
		g.stroke();
		g.restore();

		// Right column: area gauge
		const rx = P2 + 12;
		g.fillStyle = '#fff';
		g.font = 'bold 12px system-ui, sans-serif';
		g.textAlign = 'left';
		g.fillText('n = 2 (planar case)', rx, 14);
		g.font = '11px ui-monospace, monospace';
		g.fillStyle = '#a8eeff';
		g.fillText(`area  ${b.volume.toFixed(4)}`, rx, 32);
		g.fillStyle = '#ffc24d';
		g.fillText(`bound 9/2 = 4.5`, rx, 46);
		g.fillStyle = extra ? '#ff3d5a' : '#7fd38a';
		g.fillText(extra ? `${extra} extra interior pts` : 'only 0 inside ✓', rx, 60);
		g.fillStyle = '#7d8392';
		g.fillText(`centroid ${fmt(b.centroid[0], 2)}, ${fmt(b.centroid[1], 2)}`, rx, 74);

		const bx = rx + 4, by0 = 86, by1 = P2 - 6, bw = 14;
		const vMax = BOUND2 * 1.25;
		const BY = (v: number): number => by1 - (Math.min(v, vMax) / vMax) * (by1 - by0);
		g.fillStyle = '#1a1e2a';
		g.fillRect(bx, by0, bw, by1 - by0);
		g.fillStyle = extra ? '#ff3d5a' : '#58e1ff';
		g.fillRect(bx, BY(b.volume), bw, by1 - BY(b.volume));
		g.fillStyle = '#ffc24d';
		g.fillRect(bx - 4, BY(BOUND2) - 1, bw + 8, 2);
		g.fillText('9/2', bx + bw + 8, BY(BOUND2) + 4);
		if (best2 > 0) {
			g.fillStyle = '#fff';
			g.fillRect(bx - 2, BY(best2) - 0.5, bw + 4, 1);
		}
		// Planar history sparkline
		if (history2.length > 1) {
			const hx0 = bx + bw + 34, hx1 = PANEL_W - 4;
			g.strokeStyle = 'rgba(255,194,77,0.45)';
			g.setLineDash([2, 3]);
			g.beginPath();
			g.moveTo(hx0, BY(BOUND2));
			g.lineTo(hx1, BY(BOUND2));
			g.stroke();
			g.setLineDash([]);
			g.strokeStyle = '#a8eeff';
			g.beginPath();
			const n = history2.length - 1;
			history2.forEach((v, i) => {
				const x = hx0 + (i / n) * (hx1 - hx0);
				if (i === 0) g.moveTo(x, BY(v));
				else g.lineTo(x, BY(v));
			});
			g.stroke();
		}
	}

	// --- GUI ------------------------------------------------------------------------------

	gui.add(params, 'mode', MODES).name('body').onChange(enterMode);
	const scaleCtl = gui
		.add(params, 'scale', 0.5, 1.15, 0.005)
		.name('scale about centroid')
		.onChange(() => {
			go3(scaledShape(3), 0);
			go2(scaledShape(2), 0);
			dirty = true;
		});
	gui.add(params, 'playing').name('play');
	gui.add(params, 'stepsPerFrame', 1, 60, 1).name('search steps / frame');
	gui.add({ restart: () => (params.mode === 'hill-climb search' ? restartSearch() : enterMode()) }, 'restart').name('restart / new body');
	const view = gui.addFolder('View');
	view.add(params, 'rotate').name('auto-rotate');
	const ghostCtl = view.add(params, 'ghost').name('ghost extremal simplex');
	view.add(params, 'showOutside').name('outside lattice points').onChange(() => (dirty = true));
	view.add(params, 'notes').name('what you see').onChange((v: boolean) => (note.style.display = v ? 'block' : 'none'));
	view.add(bloom, 'strength', 0, 2, 0.05).name('glow');

	let time = 0;

	return {
		update(delta) {
			time += delta;
			controls.autoRotate = params.rotate;
			ghost.visible = params.ghost;
			syncResolution();

			if (params.playing) {
				if (params.mode === 'hill-climb search' && climber3 && climber2) {
					for (let i = 0; i < params.stepsPerFrame; i++) {
						climber3.step();
						climber2.step();
					}
					pushSearchTargets(0.45);
				} else if (params.mode === 'random bodies') {
					randomTimer += delta;
					if (randomTimer > 2.4) {
						randomTimer = 0;
						nextRandom();
					}
				}
			}

			if (morph3.advance(delta)) dirty = true;
			if (morph2.advance(delta)) rebuild2();
			if (dirty) {
				rebuild3();
				rebuild2();
				dirty = false;
			}

			const pulse = 1 + 0.12 * Math.sin(time * 3);
			halo.scale.setScalar(0.75 * pulse);
			halo.material.color.copy(counts.extra ? RED : GOLD);

			drawStats();
			drawGauge();
			drawPlane();
		},
		render() {
			composer.render();
		},
	};
};
