import * as THREE from 'three';
import type { DemoSetup } from '../types';

// Inviscid vortex filaments. Vorticity is concentrated on closed curves C_f
// with circulation Γ_f and is carried by the flow (Helmholtz), so each node
// moves with the velocity induced by all filaments through the Biot–Savart law
//
//   u(x) = Γ/4π ∮ dy × (x − y) / |x − y|³
//
// For a curved line this diverges logarithmically on the filament itself, so
// the kernel is regularized with a core: |r|³ → (|r|² + δ²)^(3/2)
// (Rosenhead–Moore). Integrating that kernel exactly over a straight segment
// A→B, with r1 = x − A, r2 = x − B, r0 = B − A and ρ = √(|r|² + δ²), gives
//
//   u = Γ/4π · (r1 × r2) · r0·(r1/ρ1 − r2/ρ2) / (|r1 × r2|² + δ²|r0|²)
//
// A node gets nothing from the two segments it sits on (r1 × r2 = 0); its
// self-induced motion comes from the curvature of the rest of the loop.
//
// For a ring of radius R this model moves at Γ/4πR · (ln(8R/δ) − 1). Kelvin's
// ring with a uniform-vorticity core of radius a moves at
// Γ/4πR · (ln(8R/a) − 1/4), so the two agree for δ = a·e^(−3/4) — that is
// how the "core a" slider is mapped onto δ.

const FOUR_PI = 4 * Math.PI;
const MAX_FILAMENTS = 4;
export const CORE_TO_DELTA = Math.exp(-0.75);

// --- Filament system -----------------------------------------------------------

export class FilamentSystem {
	readonly capacity: number;
	// Node positions xyz, packed filament after filament
	pos: Float64Array;
	// Velocity at the start of the last step (also the RK stage k1)
	vel: Float64Array;
	readonly start = new Int32Array(MAX_FILAMENTS);
	readonly count = new Int32Array(MAX_FILAMENTS);
	readonly sign = new Float64Array(MAX_FILAMENTS); // ±1 per filament
	filamentCount = 0;
	nodeCount = 0;

	gamma = 1; // circulation magnitude
	delta = 0.1 * CORE_TO_DELTA; // Rosenhead–Moore regularization length
	spacing = 0.07; // target segment length for remeshing
	time = 0;

	private tmp: Float64Array;
	private k: Float64Array;
	private acc: Float64Array;
	private remeshBuf: Float64Array;
	private keepBuf: Float64Array;

	constructor(capacity: number) {
		this.capacity = capacity;
		this.pos = new Float64Array(capacity * 3);
		this.vel = new Float64Array(capacity * 3);
		this.tmp = new Float64Array(capacity * 3);
		this.k = new Float64Array(capacity * 3);
		this.acc = new Float64Array(capacity * 3);
		this.remeshBuf = new Float64Array(capacity * 3);
		this.keepBuf = new Float64Array(capacity * 3);
	}

	clear(): void {
		this.filamentCount = 0;
		this.nodeCount = 0;
		this.time = 0;
		this.vel.fill(0);
	}

	// points: flat xyz of a closed curve (last node connects back to the first)
	addFilament(points: ArrayLike<number>, sign: number): void {
		const n = points.length / 3;
		const f = this.filamentCount++;
		this.start[f] = this.nodeCount;
		this.count[f] = n;
		this.sign[f] = sign;
		for (let i = 0; i < n * 3; i++) this.pos[this.nodeCount * 3 + i] = points[i];
		this.nodeCount += n;
	}

	// Velocity induced by the filaments with nodes `src` at nT points `targets`
	induce(src: Float64Array, targets: Float64Array, nT: number, out: Float64Array): void {
		const d2 = this.delta * this.delta;
		const fc = this.filamentCount;

		for (let t = 0; t < nT; t++) {
			const px = targets[t * 3];
			const py = targets[t * 3 + 1];
			const pz = targets[t * 3 + 2];
			let ux = 0;
			let uy = 0;
			let uz = 0;

			for (let f = 0; f < fc; f++) {
				const s = this.start[f];
				const e = s + this.count[f];
				const g = (this.sign[f] * this.gamma) / FOUR_PI;
				let fx = 0;
				let fy = 0;
				let fz = 0;

				// r1 of segment j is r2 of segment j−1, so carry it along
				const last = (e - 1) * 3;
				let r1x = px - src[last];
				let r1y = py - src[last + 1];
				let r1z = pz - src[last + 2];
				let r1sq = r1x * r1x + r1y * r1y + r1z * r1z;
				let rho1 = Math.sqrt(r1sq + d2);

				for (let j = s; j < e; j++) {
					const b = j * 3;
					const r2x = px - src[b];
					const r2y = py - src[b + 1];
					const r2z = pz - src[b + 2];
					const r2sq = r2x * r2x + r2y * r2y + r2z * r2z;
					const rho2 = Math.sqrt(r2sq + d2);

					// r0 = B − A = r1 − r2
					const r0x = r1x - r2x;
					const r0y = r1y - r2y;
					const r0z = r1z - r2z;

					const cx = r1y * r2z - r1z * r2y;
					const cy = r1z * r2x - r1x * r2z;
					const cz = r1x * r2y - r1y * r2x;
					const denom = cx * cx + cy * cy + cz * cz + d2 * (r0x * r0x + r0y * r0y + r0z * r0z);

					if (denom > 1e-30) {
						const proj = (r0x * r1x + r0y * r1y + r0z * r1z) / rho1 - (r0x * r2x + r0y * r2y + r0z * r2z) / rho2;
						const k = proj / denom;
						fx += k * cx;
						fy += k * cy;
						fz += k * cz;
					}

					r1x = r2x;
					r1y = r2y;
					r1z = r2z;
					r1sq = r2sq;
					rho1 = rho2;
				}

				ux += g * fx;
				uy += g * fy;
				uz += g * fz;
			}

			out[t * 3] = ux;
			out[t * 3 + 1] = uy;
			out[t * 3 + 2] = uz;
		}
	}

	// One classical RK4 step; filaments are material lines, dx/dt = u(x).
	// Small Kelvin waves on a filament are pure oscillations (eigenvalues on
	// the imaginary axis), which the midpoint rule slowly amplifies whatever
	// the step size; RK4's stability region contains a stretch of that axis.
	step(dt: number): void {
		const n = this.nodeCount * 3;
		const { pos, vel, tmp, k, acc } = this;

		this.induce(pos, pos, this.nodeCount, vel);
		for (let i = 0; i < n; i++) {
			acc[i] = vel[i];
			tmp[i] = pos[i] + 0.5 * dt * vel[i];
		}
		this.induce(tmp, tmp, this.nodeCount, k);
		for (let i = 0; i < n; i++) {
			acc[i] += 2 * k[i];
			tmp[i] = pos[i] + 0.5 * dt * k[i];
		}
		this.induce(tmp, tmp, this.nodeCount, k);
		for (let i = 0; i < n; i++) {
			acc[i] += 2 * k[i];
			tmp[i] = pos[i] + dt * k[i];
		}
		this.induce(tmp, tmp, this.nodeCount, k);
		for (let i = 0; i < n; i++) pos[i] += (dt / 6) * (acc[i] + k[i]);

		this.time += dt;
	}

	// Spacing the remesher will use: the target, or coarser once stretching
	// has made the filaments too long for the node budget
	effectiveSpacing(): number {
		return Math.max(this.spacing, (this.totalLength() / this.capacity) * 1.25);
	}

	// Smallest distance between two nodes that are not near-neighbours along
	// the same filament — when this drops below the core size, cores overlap
	// and a real flow would reconnect
	minSeparation(): number {
		const p = this.pos;
		let best = Infinity;
		for (let f = 0; f < this.filamentCount; f++) {
			const s = this.start[f];
			const n = this.count[f];
			for (let i = s; i < s + n; i++) {
				const x = p[i * 3];
				const y = p[i * 3 + 1];
				const z = p[i * 3 + 2];
				for (let j = i + 1; j < this.nodeCount; j++) {
					if (j < s + n) {
						const d = j - i;
						if (d <= 3 || d >= n - 3) continue;
					}
					const dx = p[j * 3] - x;
					const dy = p[j * 3 + 1] - y;
					const dz = p[j * 3 + 2] - z;
					const d2 = dx * dx + dy * dy + dz * dz;
					if (d2 < best) best = d2;
				}
			}
		}
		return Math.sqrt(best);
	}

	// Total filament length, used to coarsen the spacing when stretching
	// would otherwise exceed the node budget
	totalLength(): number {
		let L = 0;
		for (let f = 0; f < this.filamentCount; f++) {
			const s = this.start[f];
			const n = this.count[f];
			for (let i = 0; i < n; i++) L += dist(this.pos, s + i, s + ((i + 1) % n));
		}
		return L;
	}

	// Keep segment lengths within [0.5h, 1.5h]: drop nodes that crowd their
	// predecessor, then split long segments with the 4-point interpolating
	// stencil (−P0 + 9P1 + 9P2 − P3)/16, which is exact for cubics
	remesh(): void {
		const h = this.effectiveSpacing();
		const minLen = 0.5 * h;
		const maxLen = 1.5 * h;
		const keep = this.keepBuf;
		const out = this.remeshBuf;
		let outCount = 0;

		for (let f = 0; f < this.filamentCount; f++) {
			const s = this.start[f];
			const n = this.count[f];

			// Merge pass
			let m = 0;
			copyNode(this.pos, s, keep, m++);
			for (let i = 1; i < n; i++) {
				if (dist2(this.pos, s + i, keep, m - 1) >= minLen * minLen) copyNode(this.pos, s + i, keep, m++);
			}
			while (m > 4 && dist2(keep, m - 1, keep, 0) < minLen * minLen) m--;

			// Split pass
			const first = outCount;
			for (let i = 0; i < m; i++) {
				copyNode(keep, i, out, outCount++);
				const i0 = (i - 1 + m) % m;
				const i2 = (i + 1) % m;
				const i3 = (i + 2) % m;
				if (dist2(keep, i, keep, i2) > maxLen * maxLen && outCount < this.capacity - m) {
					const o = outCount * 3;
					for (let c = 0; c < 3; c++) {
						out[o + c] = (-keep[i0 * 3 + c] + 9 * keep[i * 3 + c] + 9 * keep[i2 * 3 + c] - keep[i3 * 3 + c]) / 16;
					}
					outCount++;
				}
			}

			this.start[f] = first;
			this.count[f] = outCount - first;
		}

		this.nodeCount = outCount;
		this.pos.set(out.subarray(0, outCount * 3));
	}

	// Hydrodynamic impulse I = ½ Σ Γ_f ∮ x × dx, an invariant of inviscid flow
	impulse(out: THREE.Vector3): THREE.Vector3 {
		out.set(0, 0, 0);
		const p = this.pos;
		for (let f = 0; f < this.filamentCount; f++) {
			const s = this.start[f];
			const n = this.count[f];
			const g = 0.5 * this.sign[f] * this.gamma;
			for (let i = 0; i < n; i++) {
				const a = (s + i) * 3;
				const b = (s + ((i + 1) % n)) * 3;
				const mx = 0.5 * (p[a] + p[b]);
				const my = 0.5 * (p[a + 1] + p[b + 1]);
				const mz = 0.5 * (p[a + 2] + p[b + 2]);
				const dx = p[b] - p[a];
				const dy = p[b + 1] - p[a + 1];
				const dz = p[b + 2] - p[a + 2];
				out.x += g * (my * dz - mz * dy);
				out.y += g * (mz * dx - mx * dz);
				out.z += g * (mx * dy - my * dx);
			}
		}
		return out;
	}

	// Length-weighted centroid of filament f (or of all filaments if f < 0);
	// unlike the node average it does not jump when remeshing adds nodes
	centroid(f: number, out: THREE.Vector3): THREE.Vector3 {
		out.set(0, 0, 0);
		let L = 0;
		const p = this.pos;
		const f0 = f < 0 ? 0 : f;
		const f1 = f < 0 ? this.filamentCount : f + 1;
		for (let g = f0; g < f1; g++) {
			const s = this.start[g];
			const n = this.count[g];
			for (let i = 0; i < n; i++) {
				const a = s + i;
				const b = s + ((i + 1) % n);
				const l = dist(p, a, b);
				out.x += 0.5 * l * (p[a * 3] + p[b * 3]);
				out.y += 0.5 * l * (p[a * 3 + 1] + p[b * 3 + 1]);
				out.z += 0.5 * l * (p[a * 3 + 2] + p[b * 3 + 2]);
				L += l;
			}
		}
		return L > 0 ? out.multiplyScalar(1 / L) : out;
	}

	// Mean distance of filament f's nodes from the x axis through its centroid
	meanRadius(f: number, c: THREE.Vector3): number {
		const s = this.start[f];
		const n = this.count[f];
		let r = 0;
		for (let i = s; i < s + n; i++) r += Math.hypot(this.pos[i * 3 + 1] - c.y, this.pos[i * 3 + 2] - c.z);
		return r / n;
	}
}

function dist2(a: Float64Array, i: number, b: Float64Array, j: number): number {
	const dx = a[i * 3] - b[j * 3];
	const dy = a[i * 3 + 1] - b[j * 3 + 1];
	const dz = a[i * 3 + 2] - b[j * 3 + 2];
	return dx * dx + dy * dy + dz * dz;
}

function dist(a: Float64Array, i: number, j: number): number {
	return Math.sqrt(dist2(a, i, a, j));
}

function copyNode(src: Float64Array, i: number, dst: Float64Array, j: number): void {
	dst[j * 3] = src[i * 3];
	dst[j * 3 + 1] = src[i * 3 + 1];
	dst[j * 3 + 2] = src[i * 3 + 2];
}

// --- Initial conditions --------------------------------------------------------

// A ring around the x axis, so Γ > 0 propagates it towards +x (the flow
// through the ring's hole points along +x). An optional bump of azimuthal
// mode m displaces it radially and axially to seed Kelvin waves.
export function ringPoints(cx: number, R: number, n: number, eps = 0, mode = 0, phase = 0): Float64Array {
	const p = new Float64Array(n * 3);
	for (let i = 0; i < n; i++) {
		const th = (2 * Math.PI * i) / n;
		const w = eps * Math.cos(mode * th + phase);
		const r = R * (1 + w);
		p[i * 3] = cx + R * w;
		p[i * 3 + 1] = r * Math.cos(th);
		p[i * 3 + 2] = r * Math.sin(th);
	}
	return p;
}

// Torus knot winding w times around the x axis while circling the torus
// tube k times; (3,2) is a trefoil. Thin torus knots of this kind travel and
// rotate almost rigidly for a while (Kida 1981; Ricca et al. 1999) but are
// eventually unstable — in this model they hold for ~20 time units at
// r = 0.25 before strands collide, whereas the (2,3) winding of the same knot
// fails within a few.
export function torusKnotPoints(w: number, k: number, R: number, r: number, n: number): Float64Array {
	const p = new Float64Array(n * 3);
	for (let i = 0; i < n; i++) {
		const t = (2 * Math.PI * i) / n;
		const rho = R + r * Math.cos(k * t);
		p[i * 3] = r * Math.sin(k * t);
		p[i * 3 + 1] = rho * Math.cos(w * t);
		p[i * 3 + 2] = rho * Math.sin(w * t);
	}
	return p;
}

// --- Demo ----------------------------------------------------------------------

const CAPACITY = 512; // node budget; the cost per step is O(N²)
const TUBE_SIDES = 10;
const MAX_TRACERS = 4000;

const NOTES_HTML = `
<b>What you are seeing.</b> An <i>illustration</i> of inviscid vortex-filament
dynamics: closed lines of concentrated vorticity moving in their own
regularized Biot&ndash;Savart velocity field (Rosenhead&ndash;Moore core, fixed
core size). Reconnection, viscosity and core deformation are <b>not</b>
modelled: when two strands come within half a core radius of each other,
where a real flow would reconnect, the simulation pauses.<br><br>
<b>Context (claims, not established results).</b> In Sept 2026, preprints by
Buckmaster, Alp&ouml;ge et al. report finite-time blowup with smooth forcing for
3D Euler, 2D Boussinesq and porous-medium equations, with Lean-formalized
proofs; OpenAI separately claims forced 3D Navier&ndash;Stokes blowup. Blowup
scenarios involve vorticity concentrating and being stretched without bound.
This demo is <b>not</b> a simulation of any of those constructions.
`;

const COLOR_NOTES: Record<string, string> = {
	stretching: 'Colour: local stretching rate (1/ℓ)dℓ/dt &mdash; <span style="color:#ff7a4d">red = stretched</span>, <span style="color:#6f9bff">blue = compressed</span>.',
	curvature: 'Colour: curvature |κ| &mdash; dark = straight, yellow = tightly bent.',
	filament: 'Colour: one hue per filament; warm = Γ &gt; 0, cool = Γ &lt; 0.',
};

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	// Filaments travel along +x; look at them from three-quarters behind
	camera.position.set(-3.2, 2.2, 4.2);
	controls.target.set(0.6, 0, 0);
	scene.background = new THREE.Color(0x0a0b10);

	scene.add(new THREE.HemisphereLight(0xdde6ff, 0x202030, 1.6));
	const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
	dirLight.position.set(3, 6, 4);
	camera.add(dirLight); // light follows the view so tubes always read well
	scene.add(camera);

	const grid = new THREE.GridHelper(40, 40, 0x2a2e3a, 0x1a1d26);
	grid.position.y = -2.5;
	scene.add(grid);

	const params = {
		preset: 'leapfrogging rings',
		playing: true,
		speed: 1.5, // simulation time per second
		maxStep: 0.04,
		gamma: 1,
		core: 0.1, // physical core radius a
		spacing: 0.07,
		perturb: 0.02,
		mode: 5,
		colorMode: 'stretching',
		tubeScale: 0.6,
		tracers: true,
		tracerCount: 1200,
		follow: true,
		notes: true,
	};

	const sys = new FilamentSystem(CAPACITY);

	// --- Presets -------------------------------------------------------------------

	function nodesFor(length: number): number {
		return Math.max(24, Math.round(length / params.spacing));
	}

	function reset(): void {
		sys.clear();
		const { perturb: eps, mode } = params;
		switch (params.preset) {
			case 'single ring':
				sys.addFilament(ringPoints(0, 1, nodesFor(2 * Math.PI), eps, mode), 1);
				break;
			case 'leapfrogging rings':
				// Same sign: the rear ring is squeezed and sped up through the front
				// ring, which in turn widens and slows down, and they swap roles
				sys.addFilament(ringPoints(-0.35, 1, nodesFor(2 * Math.PI), eps, mode), 1);
				sys.addFilament(ringPoints(0.35, 1, nodesFor(2 * Math.PI), eps, mode, 1.3), 1);
				break;
			case 'head-on collision':
				// Opposite signs: they approach, stall and stretch radially outwards
				sys.addFilament(ringPoints(-1.2, 1, nodesFor(2 * Math.PI), eps, mode), 1);
				sys.addFilament(ringPoints(1.2, 1, nodesFor(2 * Math.PI), eps, mode, 0.7), -1);
				break;
			case 'trefoil knot':
				sys.addFilament(torusKnotPoints(3, 2, 1, 0.25, nodesFor(19)), 1);
				break;
		}
		sys.remesh();
		sys.induce(sys.pos, sys.pos, sys.nodeCount, sys.vel);

		// Bring a followed camera back along with the restarted filaments
		sys.centroid(-1, centroid);
		if (params.follow) {
			follow.subVectors(centroid, lastCentroid);
			camera.position.add(follow);
			controls.target.add(follow);
		}
		lastCentroid.copy(centroid);
		lastAxial = centroid.x;
		setGuard('');
		params.playing = true;
		measuredU = 0;
		impulse0 = sys.impulse(tmpV).length();
		stretchScale = 0.05;
		seedAllTracers();
		updateMeshes();
	}

	// --- Tube mesh -----------------------------------------------------------------

	// One closed tube per filament, rebuilt in place every frame. Frames are
	// propagated by projection (≈ rotation-minimizing) and the leftover twist
	// where the loop closes is spread evenly along the filament.
	const tubeGeometry = new THREE.BufferGeometry();
	const tubeVerts = CAPACITY * TUBE_SIDES;
	const tubePos = new Float32Array(tubeVerts * 3);
	const tubeNormal = new Float32Array(tubeVerts * 3);
	const tubeColor = new Float32Array(tubeVerts * 3);
	const tubeIndex = new Uint32Array(tubeVerts * 6);
	tubeGeometry.setAttribute('position', new THREE.BufferAttribute(tubePos, 3).setUsage(THREE.DynamicDrawUsage));
	tubeGeometry.setAttribute('normal', new THREE.BufferAttribute(tubeNormal, 3).setUsage(THREE.DynamicDrawUsage));
	tubeGeometry.setAttribute('color', new THREE.BufferAttribute(tubeColor, 3).setUsage(THREE.DynamicDrawUsage));
	tubeGeometry.setIndex(new THREE.BufferAttribute(tubeIndex, 1).setUsage(THREE.DynamicDrawUsage));
	const tubes = new THREE.Mesh(
		tubeGeometry,
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 })
	);
	tubes.frustumCulled = false;
	scene.add(tubes);

	const frameN = new Float64Array(CAPACITY * 3);
	const tangent = new Float64Array(CAPACITY * 3);
	const nodeColor = new Float32Array(CAPACITY * 3);
	const cosS = new Float64Array(TUBE_SIDES);
	const sinS = new Float64Array(TUBE_SIDES);
	for (let k = 0; k < TUBE_SIDES; k++) {
		cosS[k] = Math.cos((2 * Math.PI * k) / TUBE_SIDES);
		sinS[k] = Math.sin((2 * Math.PI * k) / TUBE_SIDES);
	}
	let indexedNodes = -1;

	function rebuildIndex(): void {
		let o = 0;
		for (let f = 0; f < sys.filamentCount; f++) {
			const s = sys.start[f];
			const n = sys.count[f];
			for (let i = 0; i < n; i++) {
				const a = (s + i) * TUBE_SIDES;
				const b = (s + ((i + 1) % n)) * TUBE_SIDES;
				for (let k = 0; k < TUBE_SIDES; k++) {
					const k1 = (k + 1) % TUBE_SIDES;
					tubeIndex[o++] = a + k;
					tubeIndex[o++] = b + k;
					tubeIndex[o++] = a + k1;
					tubeIndex[o++] = a + k1;
					tubeIndex[o++] = b + k;
					tubeIndex[o++] = b + k1;
				}
			}
		}
		tubeGeometry.index!.needsUpdate = true;
		tubeGeometry.setDrawRange(0, o);
	}

	function updateTubes(): void {
		// Index topology only depends on the per-filament node counts
		let signature = sys.nodeCount;
		for (let f = 0; f < sys.filamentCount; f++) signature = signature * 31 + sys.count[f];
		if (signature !== indexedNodes) {
			rebuildIndex();
			indexedNodes = signature;
		}

		const p = sys.pos;
		const radius = params.core * params.tubeScale;

		for (let f = 0; f < sys.filamentCount; f++) {
			const s = sys.start[f];
			const n = sys.count[f];

			// Central-difference tangents
			for (let i = 0; i < n; i++) {
				const a = (s + ((i - 1 + n) % n)) * 3;
				const b = (s + ((i + 1) % n)) * 3;
				const tx = p[b] - p[a];
				const ty = p[b + 1] - p[a + 1];
				const tz = p[b + 2] - p[a + 2];
				const l = Math.hypot(tx, ty, tz) || 1;
				const o = (s + i) * 3;
				tangent[o] = tx / l;
				tangent[o + 1] = ty / l;
				tangent[o + 2] = tz / l;
			}

			// Initial normal: any unit vector ⟂ T0
			const t0 = s * 3;
			let nx = Math.abs(tangent[t0]) < 0.9 ? 1 : 0;
			let ny = 1 - nx;
			let nz = 0;
			for (let i = 0; i <= n; i++) {
				const o = (s + (i % n)) * 3;
				const tx = tangent[o];
				const ty = tangent[o + 1];
				const tz = tangent[o + 2];
				const d = nx * tx + ny * ty + nz * tz;
				nx -= d * tx;
				ny -= d * ty;
				nz -= d * tz;
				const l = Math.hypot(nx, ny, nz) || 1;
				nx /= l;
				ny /= l;
				nz /= l;
				if (i < n) {
					frameN[o] = nx;
					frameN[o + 1] = ny;
					frameN[o + 2] = nz;
				}
			}

			// Closure twist: angle from N0 to the propagated normal, about T0
			const n0x = frameN[t0];
			const n0y = frameN[t0 + 1];
			const n0z = frameN[t0 + 2];
			const crossT =
				(n0y * nz - n0z * ny) * tangent[t0] + (n0z * nx - n0x * nz) * tangent[t0 + 1] + (n0x * ny - n0y * nx) * tangent[t0 + 2];
			const twist = Math.atan2(crossT, n0x * nx + n0y * ny + n0z * nz);

			for (let i = 0; i < n; i++) {
				const o = (s + i) * 3;
				const tx = tangent[o];
				const ty = tangent[o + 1];
				const tz = tangent[o + 2];
				// Undo the twist progressively: rotate N by −twist·i/n about T
				const ang = (-twist * i) / n;
				const c = Math.cos(ang);
				const sn = Math.sin(ang);
				let ax = frameN[o];
				let ay = frameN[o + 1];
				let az = frameN[o + 2];
				let bx = ty * az - tz * ay;
				let by = tz * ax - tx * az;
				let bz = tx * ay - ty * ax;
				const rx = c * ax + sn * bx;
				const ry = c * ay + sn * by;
				const rz = c * az + sn * bz;
				bx = c * bx - sn * ax;
				by = c * by - sn * ay;
				bz = c * bz - sn * az;
				ax = rx;
				ay = ry;
				az = rz;

				const cr = nodeColor[o];
				const cg = nodeColor[o + 1];
				const cb = nodeColor[o + 2];
				for (let k = 0; k < TUBE_SIDES; k++) {
					const vx = cosS[k] * ax + sinS[k] * bx;
					const vy = cosS[k] * ay + sinS[k] * by;
					const vz = cosS[k] * az + sinS[k] * bz;
					const v = ((s + i) * TUBE_SIDES + k) * 3;
					tubePos[v] = p[o] + radius * vx;
					tubePos[v + 1] = p[o + 1] + radius * vy;
					tubePos[v + 2] = p[o + 2] + radius * vz;
					tubeNormal[v] = vx;
					tubeNormal[v + 1] = vy;
					tubeNormal[v + 2] = vz;
					tubeColor[v] = cr;
					tubeColor[v + 1] = cg;
					tubeColor[v + 2] = cb;
				}
			}
		}

		tubeGeometry.attributes.position.needsUpdate = true;
		tubeGeometry.attributes.normal.needsUpdate = true;
		tubeGeometry.attributes.color.needsUpdate = true;
	}

	// --- Colouring -------------------------------------------------------------------

	const cA = new THREE.Color();
	const cB = new THREE.Color();
	const STRETCH_NEG = new THREE.Color(0x3d6dff);
	const STRETCH_MID = new THREE.Color(0xd8d8de);
	const STRETCH_POS = new THREE.Color(0xff4a1c);
	const CURV_STOPS = [new THREE.Color(0x2a1850), new THREE.Color(0xb3305c), new THREE.Color(0xff9a3d), new THREE.Color(0xfff2a0)];
	const FIL_POS = [new THREE.Color(0xff8a3d), new THREE.Color(0xffd04d), new THREE.Color(0xff5a7a)];
	const FIL_NEG = [new THREE.Color(0x4da6ff), new THREE.Color(0x5ee0c8), new THREE.Color(0x9a7dff)];
	let stretchScale = 0.05;
	let maxStretch = 0;
	let maxCurvature = 0;

	function setNodeColor(o: number, c: THREE.Color): void {
		nodeColor[o] = c.r;
		nodeColor[o + 1] = c.g;
		nodeColor[o + 2] = c.b;
	}

	// Segment stretching rate (1/ℓ) dℓ/dt = Δu·Δx / |Δx|², averaged onto nodes
	function segmentStretch(a: number, b: number): number {
		const p = sys.pos;
		const v = sys.vel;
		const dx = p[b * 3] - p[a * 3];
		const dy = p[b * 3 + 1] - p[a * 3 + 1];
		const dz = p[b * 3 + 2] - p[a * 3 + 2];
		const du = (v[b * 3] - v[a * 3]) * dx + (v[b * 3 + 1] - v[a * 3 + 1]) * dy + (v[b * 3 + 2] - v[a * 3 + 2]) * dz;
		return du / (dx * dx + dy * dy + dz * dz);
	}

	// Menger curvature of three consecutive nodes: 4·area / (|a||b||c|)
	function curvature(i0: number, i1: number, i2: number): number {
		const p = sys.pos;
		const ax = p[i1 * 3] - p[i0 * 3];
		const ay = p[i1 * 3 + 1] - p[i0 * 3 + 1];
		const az = p[i1 * 3 + 2] - p[i0 * 3 + 2];
		const bx = p[i2 * 3] - p[i1 * 3];
		const by = p[i2 * 3 + 1] - p[i1 * 3 + 1];
		const bz = p[i2 * 3 + 2] - p[i1 * 3 + 2];
		const cross = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
		const la = Math.hypot(ax, ay, az);
		const lb = Math.hypot(bx, by, bz);
		const lc = Math.hypot(ax + bx, ay + by, az + bz);
		return (2 * cross) / (la * lb * lc + 1e-12);
	}

	function updateColors(): void {
		maxStretch = 0;
		maxCurvature = 0;
		for (let f = 0; f < sys.filamentCount; f++) {
			const s = sys.start[f];
			const n = sys.count[f];
			for (let i = 0; i < n; i++) {
				const prev = s + ((i - 1 + n) % n);
				const cur = s + i;
				const next = s + ((i + 1) % n);
				const o = cur * 3;

				const rate = 0.5 * (segmentStretch(prev, cur) + segmentStretch(cur, next));
				const kappa = curvature(prev, cur, next);
				maxStretch = Math.max(maxStretch, Math.abs(rate));
				maxCurvature = Math.max(maxCurvature, kappa);

				if (params.colorMode === 'stretching') {
					const t = THREE.MathUtils.clamp(rate / stretchScale, -1, 1);
					setNodeColor(o, cA.copy(STRETCH_MID).lerp(t < 0 ? STRETCH_NEG : STRETCH_POS, Math.abs(t)));
				} else if (params.colorMode === 'curvature') {
					// Log scale so a unit ring (κ = 1) and tight knots both read
					const t = THREE.MathUtils.clamp(Math.log1p(kappa) / Math.log1p(6), 0, 0.999) * (CURV_STOPS.length - 1);
					const j = Math.floor(t);
					setNodeColor(o, cA.copy(CURV_STOPS[j]).lerp(CURV_STOPS[j + 1], t - j));
				} else {
					const palette = sys.sign[f] > 0 ? FIL_POS : FIL_NEG;
					const shade = 0.85 + 0.15 * Math.cos((6 * Math.PI * i) / n);
					setNodeColor(o, cB.copy(palette[f % palette.length]).multiplyScalar(shade));
				}
			}
		}

		// Auto-range the stretching colour scale, with a floor so a steady ring
		// (zero stretching up to round-off) stays neutral
		stretchScale += (Math.max(maxStretch, 0.05) - stretchScale) * 0.05;
	}

	// --- Tracers -------------------------------------------------------------------

	// Passive particles advected by the same Biot–Savart field, seeded in a thin
	// sheath around the cores and recycled after a while, for a smoke look
	const tracerPos = new Float64Array(MAX_TRACERS * 3);
	const tracerMid = new Float64Array(MAX_TRACERS * 3);
	const tracerVel = new Float64Array(MAX_TRACERS * 3);
	const tracerAge = new Float64Array(MAX_TRACERS);
	const tracerLife = new Float64Array(MAX_TRACERS);
	const tracerGeometry = new THREE.BufferGeometry();
	const tracerPosF = new Float32Array(MAX_TRACERS * 3);
	const tracerColF = new Float32Array(MAX_TRACERS * 3);
	tracerGeometry.setAttribute('position', new THREE.BufferAttribute(tracerPosF, 3).setUsage(THREE.DynamicDrawUsage));
	tracerGeometry.setAttribute('color', new THREE.BufferAttribute(tracerColF, 3).setUsage(THREE.DynamicDrawUsage));

	const sprite = (() => {
		const c = document.createElement('canvas');
		c.width = c.height = 64;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 64, 64);
		return new THREE.CanvasTexture(c);
	})();

	const tracerPoints = new THREE.Points(
		tracerGeometry,
		new THREE.PointsMaterial({
			size: 0.07,
			map: sprite,
			vertexColors: true,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		})
	);
	tracerPoints.frustumCulled = false;
	scene.add(tracerPoints);

	function seedTracer(i: number, age: number): void {
		if (sys.nodeCount === 0) return;
		const node = Math.floor(Math.random() * sys.nodeCount);
		const p = sys.pos;
		// Random direction ⟂ to the local tangent (approximated by the next node)
		const f = filamentOf(node);
		const s = sys.start[f];
		const n = sys.count[f];
		const next = s + ((node - s + 1) % n);
		let tx = p[next * 3] - p[node * 3];
		let ty = p[next * 3 + 1] - p[node * 3 + 1];
		let tz = p[next * 3 + 2] - p[node * 3 + 2];
		const tl = Math.hypot(tx, ty, tz) || 1;
		tx /= tl;
		ty /= tl;
		tz /= tl;
		let rx = Math.random() - 0.5;
		let ry = Math.random() - 0.5;
		let rz = Math.random() - 0.5;
		const d = rx * tx + ry * ty + rz * tz;
		rx -= d * tx;
		ry -= d * ty;
		rz -= d * tz;
		const rl = Math.hypot(rx, ry, rz) || 1;
		const rad = params.core * (1.2 + 2.5 * Math.random() ** 2);
		const along = Math.random();
		tracerPos[i * 3] = p[node * 3] + along * (p[next * 3] - p[node * 3]) + (rad * rx) / rl;
		tracerPos[i * 3 + 1] = p[node * 3 + 1] + along * (p[next * 3 + 1] - p[node * 3 + 1]) + (rad * ry) / rl;
		tracerPos[i * 3 + 2] = p[node * 3 + 2] + along * (p[next * 3 + 2] - p[node * 3 + 2]) + (rad * rz) / rl;
		tracerAge[i] = age;
		tracerLife[i] = 5 + 7 * Math.random();
	}

	function filamentOf(node: number): number {
		for (let f = sys.filamentCount - 1; f > 0; f--) if (node >= sys.start[f]) return f;
		return 0;
	}

	function seedAllTracers(): void {
		// Stagger ages so recycling does not happen in bursts
		for (let i = 0; i < MAX_TRACERS; i++) {
			seedTracer(i, 0);
			tracerAge[i] = Math.random() * tracerLife[i] * 0.8;
		}
	}

	function advectTracers(dt: number): void {
		const n = params.tracerCount;
		// Midpoint rule in the (frozen) filament field of this frame
		sys.induce(sys.pos, tracerPos, n, tracerVel);
		for (let i = 0; i < n * 3; i++) tracerMid[i] = tracerPos[i] + 0.5 * dt * tracerVel[i];
		sys.induce(sys.pos, tracerMid, n, tracerVel);
		for (let i = 0; i < n * 3; i++) tracerPos[i] += dt * tracerVel[i];

		for (let i = 0; i < n; i++) {
			tracerAge[i] += dt;
			const dx = tracerPos[i * 3] - lastCentroid.x;
			const dy = tracerPos[i * 3 + 1] - lastCentroid.y;
			const dz = tracerPos[i * 3 + 2] - lastCentroid.z;
			if (tracerAge[i] > tracerLife[i] || dx * dx + dy * dy + dz * dz > 64) seedTracer(i, 0);
		}
	}

	function updateTracerGeometry(): void {
		const n = params.tracerCount;
		for (let i = 0; i < n; i++) {
			// Fade in quickly, fade out towards the end of life
			const u = tracerAge[i] / tracerLife[i];
			const fade = Math.min(1, u * 8) * Math.min(1, (1 - u) * 3) * 0.5;
			tracerPosF[i * 3] = tracerPos[i * 3];
			tracerPosF[i * 3 + 1] = tracerPos[i * 3 + 1];
			tracerPosF[i * 3 + 2] = tracerPos[i * 3 + 2];
			tracerColF[i * 3] = 0.65 * fade;
			tracerColF[i * 3 + 1] = 0.78 * fade;
			tracerColF[i * 3 + 2] = 1.0 * fade;
		}
		tracerGeometry.setDrawRange(0, n);
		tracerGeometry.attributes.position.needsUpdate = true;
		tracerGeometry.attributes.color.needsUpdate = true;
	}

	// --- Diagnostics ---------------------------------------------------------------

	const tmpV = new THREE.Vector3();
	const centroid = new THREE.Vector3();
	const lastCentroid = new THREE.Vector3();
	const follow = new THREE.Vector3();
	let lastAxial = 0;
	let measuredU = 0;
	let impulse0 = 0;
	let readoutTimer = 0;

	// The model stops being meaningful when cores overlap (reconnection) or
	// the node budget can no longer resolve the stretched filaments, so the
	// simulation pauses there instead of producing a tangle
	let guard = '';
	const status = document.createElement('div');
	Object.assign(status.style, {
		position: 'absolute',
		top: '34px',
		width: '100%',
		textAlign: 'center',
		color: '#ffb070',
		pointerEvents: 'none',
	});
	document.body.appendChild(status);

	function setGuard(message: string): void {
		guard = message;
		status.textContent = message;
		if (message) params.playing = false;
	}

	function checkGuard(): void {
		if (guard) return;
		if (sys.minSeparation() < 0.5 * params.core) {
			setGuard(
				'Paused: two strands are closer than half a core radius. A real flow would reconnect here, which this model cannot do. (Play continues anyway.)'
			);
		} else if (sys.effectiveSpacing() > 1.5 * params.spacing) {
			setGuard('Paused: stretching has outgrown the node budget, so resolution is degrading. (Play continues anyway.)');
		}
	}

	const readout = { time: '0', nodes: '0', speed: '—', kelvin: '—', impulse: '—', stretch: '0' };

	function updateReadout(): void {
		readout.time = sys.time.toFixed(2);
		readout.nodes = String(sys.nodeCount);
		readout.speed = measuredU.toFixed(3);
		if (params.preset === 'single ring') {
			// Kelvin: U = Γ/4πR (ln(8R/a) − 1/4) for a uniform-vorticity core
			const R = sys.meanRadius(0, centroid);
			const U = (sys.gamma / (FOUR_PI * R)) * (Math.log((8 * R) / params.core) - 0.25);
			readout.kelvin = U.toFixed(3);
		} else readout.kelvin = '— (single ring only)';
		const I = sys.impulse(tmpV).length();
		readout.impulse = impulse0 > 1e-9 ? `${I.toFixed(3)} (${(((I - impulse0) / impulse0) * 100).toFixed(2)}%)` : I.toExponential(1);
		readout.stretch = maxStretch.toFixed(3);
	}

	function updateMeshes(): void {
		updateColors();
		updateTubes();
		updateTracerGeometry();
		tracerPoints.visible = params.tracers;
	}

	// --- Notes overlay -------------------------------------------------------------

	const notes = document.createElement('div');
	Object.assign(notes.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		maxWidth: '400px',
		padding: '10px 12px',
		background: 'rgba(12, 14, 20, 0.78)',
		border: '1px solid #2a2e3a',
		borderRadius: '6px',
		fontSize: '11.5px',
		lineHeight: '1.4',
		color: '#c8ccd6',
	});
	document.body.appendChild(notes);
	const colorNote = document.createElement('div');
	colorNote.style.marginTop = '8px';

	function updateNotes(): void {
		notes.style.display = params.notes ? '' : 'none';
		notes.innerHTML = NOTES_HTML;
		colorNote.innerHTML = COLOR_NOTES[params.colorMode];
		notes.appendChild(colorNote);
	}

	// --- GUI -----------------------------------------------------------------------

	const simFolder = gui.addFolder('Simulation');
	simFolder.add(params, 'preset', ['single ring', 'leapfrogging rings', 'head-on collision', 'trefoil knot']).onChange(() => {
		reset();
		// The collision spreads radially, so start further back
		const distance = params.preset === 'head-on collision' ? 9.5 : 5.6;
		camera.position.sub(controls.target).setLength(distance).add(controls.target);
	});
	simFolder.add(params, 'playing').name('play').listen();
	simFolder.add({ reset }, 'reset');
	simFolder.add(params, 'speed', 0, 4, 0.05).name('sim time / s');
	simFolder.add(params, 'maxStep', 0.005, 0.06, 0.001).name('max time step');
	simFolder.add(params, 'gamma', 0.2, 3, 0.05).name('circulation Γ').onChange((g: number) => {
		sys.gamma = g;
		impulse0 = sys.impulse(tmpV).length();
	});
	simFolder.add(params, 'core', 0.03, 0.3, 0.005).name('core radius a').onChange((a: number) => {
		sys.delta = a * CORE_TO_DELTA;
	});
	simFolder.add(params, 'spacing', 0.04, 0.15, 0.005).name('node spacing').onChange((h: number) => {
		sys.spacing = h;
	});
	simFolder.add(params, 'perturb', 0, 0.1, 0.005).name('perturbation (reset)');
	simFolder.add(params, 'mode', 0, 12, 1).name('wave mode (reset)');

	const displayFolder = gui.addFolder('Display');
	displayFolder.add(params, 'colorMode', ['stretching', 'curvature', 'filament']).name('colour').onChange(updateNotes);
	displayFolder.add(params, 'tubeScale', 0.2, 1.5, 0.05).name('tube radius ×a');
	displayFolder.add(params, 'tracers').name('tracers').onChange(() => {
		tracerPoints.visible = params.tracers;
	});
	displayFolder.add(params, 'tracerCount', 0, MAX_TRACERS, 100).name('tracer count');
	displayFolder.add(params, 'follow').name('follow camera');
	displayFolder.add(params, 'notes').name('show notes').onChange(updateNotes);

	const readFolder = gui.addFolder('Readout');
	readFolder.add(readout, 'time').name('time').listen().disable();
	readFolder.add(readout, 'nodes').name('nodes').listen().disable();
	readFolder.add(readout, 'speed').name('axial speed').listen().disable();
	readFolder.add(readout, 'kelvin').name('Kelvin speed').listen().disable();
	readFolder.add(readout, 'impulse').name('|impulse| (drift)').listen().disable();
	readFolder.add(readout, 'stretch').name('max stretch rate').listen().disable();

	sys.gamma = params.gamma;
	sys.delta = params.core * CORE_TO_DELTA;
	sys.spacing = params.spacing;
	updateNotes();
	reset();
	updateReadout();

	// --- Frame -----------------------------------------------------------------------

	return {
		update(delta) {
			// Avoid huge steps after the tab was in the background
			const frameDt = Math.min(delta, 1 / 20) * params.speed;

			if (params.playing && frameDt > 0) {
				const steps = Math.min(4, Math.ceil(frameDt / params.maxStep));
				const dt = Math.min(frameDt / steps, params.maxStep);
				for (let i = 0; i < steps; i++) {
					sys.remesh();
					sys.step(dt);
				}

				// Axial (x) speed of the whole system, smoothed
				sys.centroid(-1, centroid);
				const u = (centroid.x - lastAxial) / (dt * steps);
				measuredU += (u - measuredU) * 0.1;
				lastAxial = centroid.x;

				if (params.follow) {
					follow.subVectors(centroid, lastCentroid);
					camera.position.add(follow);
					controls.target.add(follow);
				}
				lastCentroid.copy(centroid);

				if (params.tracers) advectTracers(dt * steps);
				checkGuard();
			}

			grid.position.x = Math.round(controls.target.x);
			grid.position.z = Math.round(controls.target.z);

			updateMeshes();

			readoutTimer -= delta;
			if (readoutTimer <= 0) {
				updateReadout();
				readoutTimer = 0.25;
			}
		},
	};
};
