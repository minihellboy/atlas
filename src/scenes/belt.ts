import * as THREE from 'three';
import type { DemoSetup } from '../types';

// The belt (Dirac) trick. A belt joins a fixed plate to an object; at length
// parameter u ∈ [0, 1] its cross-section has orientation F(u), a unit
// quaternion with F(0) = 1 (the plate). So the belt is a path in S³ starting
// at 1, and in SO(3) = S³/±1 it is a path from the identity to the object's
// orientation. Once the object is back at its start orientation, F(1) = ±1:
//
//   F(1) = +1  the belt is a closed loop in S³; S³ is simply connected, so
//              the loop can be shrunk to the point 1 while F(0) and F(1) stay
//              put — the belt untwists without moving the object's orientation
//   F(1) = −1  the belt is a path from 1 to −1 in S³; its endpoint can never
//              jump to +1, so no continuous deformation removes the twist
//
// Twisting by θ about n gives F(u) = cos(θu/2) + n sin(θu/2): 360° ends at −1,
// 720° is a full great circle through 1. Hence π₁(SO(3)) = Z/2.

const TAU = 2 * Math.PI;

// --- Belt families (pure math, also used by the numeric check) --------------

// Unit pure quaternions (= unit vectors). The twist axis is the belt direction
export const AXIS_N = { x: 1, y: 0, z: 0 };
// Direction the shrinking circles bulge into
export const AXIS_M = { x: 0, y: 0, z: 1 };

export interface BeltState {
	// false: F(u) = cos(θu/2) + n sin(θu/2), a twist by `angle` about n
	// true:  F(u) = shrinking circle through 1 with parameter `alpha`
	shrink: boolean;
	angle: number;
	nx: number;
	ny: number;
	nz: number;
	alpha: number;
	stage: string;
}

export function createState(): BeltState {
	return { shrink: false, angle: 0, nx: 1, ny: 0, nz: 0, alpha: 0, stage: '' };
}

// Writes F(u) as (x, y, z, w) into out[o..o+3]
//
// Shrinking circles: in the great 2-sphere S³ ∩ span{1, n, m}, cut by the
// plane ⟨x, ν⟩ = sin α with ν = cos α·m + sin α·1. That plane contains 1 and
// the direction n, so every circle passes through 1 tangent to n:
//   F(φ) = (sin²α + cos²α cos φ) + n cos α sin φ + m sin α cos α (1 − cos φ)
// with φ = 2πu. |F| = 1 for all α, φ; F(0) = F(2π) = 1 for all α;
// α = 0 is the great circle (the 720° twist), α = π/2 the constant loop 1.
export function beltFrame(s: BeltState, u: number, out: Float32Array | number[], o: number): void {
	if (s.shrink) {
		const a = Math.sin(s.alpha);
		const b = Math.cos(s.alpha);
		const c = Math.cos(TAU * u);
		const sn = Math.sin(TAU * u);
		const w = a * a + b * b * c;
		const kn = b * sn;
		const km = a * b * (1 - c);
		out[o] = kn * AXIS_N.x + km * AXIS_M.x;
		out[o + 1] = kn * AXIS_N.y + km * AXIS_M.y;
		out[o + 2] = kn * AXIS_N.z + km * AXIS_M.z;
		out[o + 3] = w;
	} else {
		const half = 0.5 * s.angle * u;
		const sh = Math.sin(half);
		out[o] = s.nx * sh;
		out[o + 1] = s.ny * sh;
		out[o + 2] = s.nz * sh;
		out[o + 3] = Math.cos(half);
	}
}

const smooth = (a: number, b: number, x: number): number => {
	const s = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
	return s * s * (3 - 2 * s);
};

// Max tilt of the twist axis while "trying" to undo the 360° twist
const TILT = THREE.MathUtils.degToRad(55);

// The animation script: phase ∈ [0, 1) → belt state. Both scripts start and
// end with the flat belt, so they loop seamlessly
export function stateAt(mode: string, phase: number, s: BeltState): void {
	s.nx = AXIS_N.x;
	s.ny = AXIS_N.y;
	s.nz = AXIS_N.z;
	s.alpha = 0;
	s.shrink = false;

	if (mode === '720°') {
		if (phase < 0.47) {
			// The object turns 720° about the belt axis, twisting the belt twice
			s.angle = 2 * TAU * smooth(0, 0.4, phase);
			s.stage = phase < 0.4 ? 'Object rotates 720° — the belt gets two full twists' : 'Object back at its start orientation; belt = great circle through 1 in S³';
		} else {
			// Shrink the great circle to the point 1: α from 0 to π/2
			s.shrink = true;
			s.angle = 2 * TAU;
			s.alpha = 0.5 * Math.PI * smooth(0.47, 0.9, phase);
			s.stage = phase < 0.9 ? 'Homotopy: shrink the loop through smaller circles through 1 — the object only translates, it never rotates' : 'Untwisted! A 720° rotation is contractible';
		}
	} else {
		if (phase < 0.35) {
			s.angle = TAU * smooth(0, 0.3, phase);
			s.stage = phase < 0.3 ? 'Object rotates 360° — the belt gets one full twist' : 'Object back at its start orientation, but the belt ends at −1 in S³';
		} else if (phase < 0.8) {
			// Every 360° twist about any axis n is a half great circle from
			// 1 to −1. Wobble the axis around a cone: the belt moves, the
			// endpoint −1 cannot
			s.angle = TAU;
			const k = smooth(0.35, 0.75, phase);
			const beta = TILT * Math.sin(Math.PI * k);
			const gamma = TAU * k;
			const sb = Math.sin(beta);
			s.nx = Math.cos(beta);
			s.ny = sb * Math.cos(gamma);
			s.nz = sb * Math.sin(gamma);
			s.stage = phase < 0.75 ? 'Deforming: tilt the twist axis around — the path still ends at −1, the twist never goes away' : 'Still one full twist';
		} else {
			s.angle = TAU * (1 - smooth(0.8, 1, phase));
			s.stage = 'The only way out: rotate the object back';
		}
	}
}

// Rotation vector (axis · angle, angle ∈ [0, π]) of the rotation q, using
// the representative with w ≥ 0. Writes to out[o..o+2], returns |v|
export function rotationVector(q: Float32Array | number[], i: number, out: Float32Array | number[], o: number): number {
	let x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3];
	if (w < 0) {
		x = -x;
		y = -y;
		z = -z;
		w = -w;
	}
	const sn = Math.hypot(x, y, z);
	const angle = 2 * Math.atan2(sn, w);
	const k = sn > 1e-9 ? angle / sn : 2;
	out[o] = x * k;
	out[o + 1] = y * k;
	out[o + 2] = z * k;
	return angle;
}

// Rotate (vx, vy, vz) by unit quaternion q[i..i+3]; v' = v + 2w(r×v) + 2r×(r×v)
function rotate(q: Float32Array, i: number, vx: number, vy: number, vz: number, out: Float32Array, o: number): void {
	const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3];
	const tx = 2 * (y * vz - z * vy);
	const ty = 2 * (z * vx - x * vz);
	const tz = 2 * (x * vy - y * vx);
	out[o] = vx + w * tx + (y * tz - z * ty);
	out[o + 1] = vy + w * ty + (z * tx - x * tz);
	out[o + 2] = vz + w * tz + (x * ty - y * tx);
}

// --- Demo --------------------------------------------------------------------

const SEGMENTS = 200;
const LENGTH = 4;
const CUBE = 0.7;

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(0.5, 3.2, 6.5);
	controls.target.set(0, -0.2, 0);
	scene.background = new THREE.Color(0x0e0e12);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, 1.6));
	const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
	dirLight.position.set(2, 5, 3);
	scene.add(dirLight);

	const grid = new THREE.GridHelper(12, 12, 0x2c2c36, 0x1c1c24);
	grid.position.y = -1.6;
	scene.add(grid);

	const params = {
		mode: '720°',
		play: true,
		phase: 0,
		speed: 0.06,
		width: 0.5,
		showBall: true,
	};

	const state = createState();
	const n = SEGMENTS + 1;
	const frames = new Float32Array(n * 4); // F(u_i) as (x, y, z, w)
	const centre = new Float32Array(n * 3);
	const tangent = new Float32Array(n * 3);
	const across = new Float32Array(n * 3); // width direction F·ẑ
	const up = new Float32Array(n * 3); // ribbon normal F·ŷ
	const anchor = new THREE.Vector3(-LENGTH / 2, 0, 0);

	// --- Plate, cube, belt -------------------------------------------------------

	const plate = new THREE.Mesh(
		new THREE.BoxGeometry(0.12, 1.3, 1.3),
		new THREE.MeshStandardMaterial({ color: 0x55585f, roughness: 0.7, metalness: 0.2 })
	);
	plate.position.set(anchor.x - 0.06, 0, 0);
	scene.add(plate);

	// Distinct face colours make the cube's orientation readable
	const faceColors = [0xe0524d, 0x7a2a28, 0x5cc46a, 0x2b5e33, 0x4f8cff, 0x253f78];
	const cube = new THREE.Mesh(
		new THREE.BoxGeometry(CUBE, CUBE, CUBE),
		faceColors.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45 }))
	);
	scene.add(cube);

	// Ribbon: two vertices per sample, rewritten in place every frame
	const beltGeometry = new THREE.BufferGeometry();
	const positions = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3);
	const normals = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3);
	const colors = new Float32Array(n * 2 * 3);
	positions.setUsage(THREE.DynamicDrawUsage);
	normals.setUsage(THREE.DynamicDrawUsage);

	const colorStart = new THREE.Color(0xffc04a);
	const colorEnd = new THREE.Color(0xff3d7f);
	const tmpColor = new THREE.Color();
	for (let i = 0; i < n; i++) {
		tmpColor.lerpColors(colorStart, colorEnd, i / SEGMENTS);
		colors.set([tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b], i * 6);
	}

	// Winding chosen so the front face points along +F·ŷ
	const index: number[] = [];
	for (let i = 0; i < SEGMENTS; i++) {
		const l0 = 2 * i, r0 = 2 * i + 1, l1 = 2 * i + 2, r1 = 2 * i + 3;
		index.push(l0, r0, l1, r0, r1, l1);
	}
	beltGeometry.setIndex(index);
	beltGeometry.setAttribute('position', positions);
	beltGeometry.setAttribute('normal', normals);
	beltGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

	// Front (warm gradient) and back (blue) differ, so every half twist shows
	const beltFront = new THREE.Mesh(beltGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.FrontSide }));
	const beltBack = new THREE.Mesh(beltGeometry, new THREE.MeshStandardMaterial({ color: 0x3d78c4, roughness: 0.55, side: THREE.BackSide }));
	beltFront.frustumCulled = beltBack.frustumCulled = false;
	scene.add(beltFront, beltBack);

	// Dark edges along both borders
	const edgeGeometry = new THREE.BufferGeometry();
	const edgePositions = new THREE.BufferAttribute(new Float32Array(SEGMENTS * 2 * 2 * 3), 3);
	edgePositions.setUsage(THREE.DynamicDrawUsage);
	edgeGeometry.setAttribute('position', edgePositions);
	const edges = new THREE.LineSegments(edgeGeometry, new THREE.LineBasicMaterial({ color: 0x15151a }));
	edges.frustumCulled = false;
	scene.add(edges);

	// --- Rotation ball inset (SO(3) ≅ RP³) ---------------------------------------

	// Rotation by angle θ ≤ π about axis a ↦ the point θa / π of the unit ball.
	// Antipodal boundary points are the same rotation (by π about ±a), so a path
	// leaving through the boundary re-enters at the opposite point
	const ballScene = new THREE.Scene();
	ballScene.background = new THREE.Color(0x16161d);
	const ballCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);

	ballScene.add(
		new THREE.Mesh(
			new THREE.SphereGeometry(1, 48, 24),
			new THREE.MeshBasicMaterial({ color: 0x5a6aa0, transparent: true, opacity: 0.08, depthWrite: false })
		),
		new THREE.LineSegments(
			new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 8)),
			new THREE.LineBasicMaterial({ color: 0x44445c, transparent: true, opacity: 0.8 })
		),
		new THREE.AxesHelper(1)
	);

	const ballGeometry = new THREE.BufferGeometry();
	const ballPositions = new THREE.BufferAttribute(new Float32Array(SEGMENTS * 2 * 3), 3);
	ballPositions.setUsage(THREE.DynamicDrawUsage);
	const ballColors = new Float32Array(SEGMENTS * 2 * 3);
	for (let i = 0; i < SEGMENTS; i++) {
		tmpColor.lerpColors(colorStart, colorEnd, i / SEGMENTS);
		ballColors.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 6);
		tmpColor.lerpColors(colorStart, colorEnd, (i + 1) / SEGMENTS);
		ballColors.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 6 + 3);
	}
	ballGeometry.setAttribute('position', ballPositions);
	ballGeometry.setAttribute('color', new THREE.BufferAttribute(ballColors, 3));
	const ballCurve = new THREE.LineSegments(ballGeometry, new THREE.LineBasicMaterial({ vertexColors: true }));
	ballCurve.frustumCulled = false;
	ballScene.add(ballCurve);

	// Identity (centre) and the object's orientation (end of the path)
	const dotGeometry = new THREE.SphereGeometry(0.035, 12, 8);
	const startDot = new THREE.Mesh(dotGeometry, new THREE.MeshBasicMaterial({ color: colorStart }));
	const endDot = new THREE.Mesh(dotGeometry, new THREE.MeshBasicMaterial({ color: colorEnd }));
	endDot.scale.setScalar(1.4);
	ballScene.add(startDot, endDot);

	// Boundary crossings: a pair of identified antipodal points per crossing,
	// joined by a faint chord through the centre
	const MAX_CROSSINGS = 4;
	const crossDots = new THREE.InstancedMesh(
		new THREE.SphereGeometry(0.05, 12, 8),
		new THREE.MeshBasicMaterial({ color: 0xffffff }),
		MAX_CROSSINGS * 2
	);
	crossDots.frustumCulled = false;
	const chordGeometry = new THREE.BufferGeometry();
	const chordPositions = new THREE.BufferAttribute(new Float32Array(MAX_CROSSINGS * 2 * 3), 3);
	chordGeometry.setAttribute('position', chordPositions);
	const chords = new THREE.LineSegments(
		chordGeometry,
		new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })
	);
	chords.frustumCulled = false;
	ballScene.add(crossDots, chords);

	// --- Caption -----------------------------------------------------------------

	const caption = document.createElement('div');
	caption.style.cssText =
		'position:absolute;bottom:14px;right:16px;max-width:min(560px,60vw);text-align:right;' +
		'pointer-events:none;color:#ddd;text-shadow:0 1px 3px #000';
	document.body.appendChild(caption);
	let lastCaption = '';

	// Label above the rotation ball inset
	const ballLabel = document.createElement('div');
	ballLabel.style.cssText = 'position:absolute;left:14px;pointer-events:none;color:#aab;font-size:12px;line-height:1.3';
	ballLabel.innerHTML =
		'Rotation ball: θ·axis, radius π<br>antipodal boundary points = same rotation<br>' +
		'<span style="color:#fff">●</span> pairs mark where the belt crosses';
	document.body.appendChild(ballLabel);
	let labelSize = 0;

	const readout = { crossings: '0', end: '+1' };

	// --- Update ------------------------------------------------------------------

	const rv = new Float32Array(n * 3); // rotation vectors / π
	const crossMatrix = new THREE.Matrix4();

	function rebuild(): void {
		stateAt(params.mode, params.phase, state);

		for (let i = 0; i < n; i++) {
			const i3 = i * 3;
			beltFrame(state, i / SEGMENTS, frames, i * 4);
			rotate(frames, i * 4, 1, 0, 0, tangent, i3);
			rotate(frames, i * 4, 0, 0, 1, across, i3);
			rotate(frames, i * 4, 0, 1, 0, up, i3);
		}

		// Centre line integrates the tangent F·x̂ (trapezoid rule), so the
		// ribbon is a genuine developable strip whose normal is exactly F·ŷ
		const du = LENGTH / SEGMENTS;
		centre[0] = anchor.x;
		centre[1] = anchor.y;
		centre[2] = anchor.z;
		for (let i = 1; i < n; i++) {
			for (let k = 0; k < 3; k++) {
				centre[i * 3 + k] = centre[(i - 1) * 3 + k] + 0.5 * du * (tangent[(i - 1) * 3 + k] + tangent[i * 3 + k]);
			}
		}

		const half = 0.5 * params.width;
		const p = positions.array as Float32Array;
		const nn = normals.array as Float32Array;
		const e = edgePositions.array as Float32Array;
		for (let i = 0; i < n; i++) {
			const i3 = i * 3;
			for (let k = 0; k < 3; k++) {
				p[i * 6 + k] = centre[i3 + k] - half * across[i3 + k];
				p[i * 6 + 3 + k] = centre[i3 + k] + half * across[i3 + k];
				nn[i * 6 + k] = nn[i * 6 + 3 + k] = up[i3 + k];
			}
		}
		for (let i = 0; i < SEGMENTS; i++) {
			for (let k = 0; k < 3; k++) {
				e[i * 12 + k] = p[i * 6 + k];
				e[i * 12 + 3 + k] = p[i * 6 + 6 + k];
				e[i * 12 + 6 + k] = p[i * 6 + 3 + k];
				e[i * 12 + 9 + k] = p[i * 6 + 9 + k];
			}
		}
		positions.needsUpdate = normals.needsUpdate = edgePositions.needsUpdate = true;

		// Cube glued to the belt end with orientation F(1)
		const last = SEGMENTS * 4;
		cube.quaternion.set(frames[last], frames[last + 1], frames[last + 2], frames[last + 3]);
		const l3 = SEGMENTS * 3;
		cube.position.set(
			centre[l3] + 0.5 * CUBE * tangent[l3],
			centre[l3 + 1] + 0.5 * CUBE * tangent[l3 + 1],
			centre[l3 + 2] + 0.5 * CUBE * tangent[l3 + 2]
		);

		updateBall();

		readout.end = frames[last + 3] > 0.999 ? '+1' : frames[last + 3] < -0.999 ? '−1' : '—';
		if (state.stage !== lastCaption) {
			lastCaption = state.stage;
			caption.textContent = state.stage;
		}
	}

	function updateBall(): void {
		for (let i = 0; i < n; i++) {
			rotationVector(frames, i * 4, rv, i * 3);
			rv[i * 3] /= Math.PI;
			rv[i * 3 + 1] /= Math.PI;
			rv[i * 3 + 2] /= Math.PI;
		}

		const b = ballPositions.array as Float32Array;
		const c = chordPositions.array as Float32Array;
		let crossings = 0;
		for (let i = 0; i < SEGMENTS; i++) {
			const a3 = i * 3, b3 = (i + 1) * 3;
			// w changes sign ⇔ the path passes through a rotation by π,
			// i.e. the w ≥ 0 representative jumps to the antipodal point
			const jump = frames[i * 4 + 3] * frames[(i + 1) * 4 + 3] < 0;
			for (let k = 0; k < 3; k++) {
				b[i * 6 + k] = rv[a3 + k];
				b[i * 6 + 3 + k] = jump ? rv[a3 + k] : rv[b3 + k];
			}
			if (jump && crossings < MAX_CROSSINGS) {
				crossMatrix.makeTranslation(rv[a3], rv[a3 + 1], rv[a3 + 2]);
				crossDots.setMatrixAt(2 * crossings, crossMatrix);
				crossMatrix.makeTranslation(rv[b3], rv[b3 + 1], rv[b3 + 2]);
				crossDots.setMatrixAt(2 * crossings + 1, crossMatrix);
				for (let k = 0; k < 3; k++) {
					c[crossings * 6 + k] = rv[a3 + k];
					c[crossings * 6 + 3 + k] = rv[b3 + k];
				}
				crossings++;
			}
		}
		crossDots.count = crossings * 2;
		crossDots.instanceMatrix.needsUpdate = true;
		chordGeometry.setDrawRange(0, crossings * 2);
		chordPositions.needsUpdate = true;
		ballPositions.needsUpdate = true;

		const l3 = SEGMENTS * 3;
		endDot.position.set(rv[l3], rv[l3 + 1], rv[l3 + 2]);
		readout.crossings = String(crossings);
	}

	// --- GUI ---------------------------------------------------------------------

	const playback = gui.addFolder('Belt trick');
	playback.add(params, 'mode', ['720°', '360°']).onChange(rebuild);
	playback.add(params, 'play');
	playback.add(params, 'phase', 0, 1, 0.001).listen().onChange(rebuild);
	playback.add(params, 'speed', 0.01, 0.3, 0.01);
	playback.add(params, 'width', 0.1, 1, 0.01).name('belt width').onChange(rebuild);
	playback.add(params, 'showBall').name('show rotation ball').onChange((v: boolean) => {
		ballLabel.style.display = v ? '' : 'none';
	});

	const info = gui.addFolder('Path in S³');
	info.add(readout, 'end').name('F(1) in S³').disable().listen();
	info.add(readout, 'crossings').name('ball crossings').disable().listen();

	rebuild();

	// --- Frame -------------------------------------------------------------------

	return {
		update(delta) {
			if (!params.play) return;
			params.phase = (params.phase + delta * params.speed) % 1;
			rebuild();
		},

		render() {
			renderer.setScissorTest(false);
			renderer.render(scene, camera);

			if (!params.showBall) return;

			// Inset in the bottom-left corner, viewed from the same direction so
			// rotation-vector axes line up with world axes
			const size = Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.36);
			if (size !== labelSize) {
				labelSize = size;
				ballLabel.style.bottom = `${size + 18}px`;
			}
			ballCamera.position.copy(camera.position).sub(controls.target).normalize().multiplyScalar(4.4);
			ballCamera.up.copy(camera.up);
			ballCamera.lookAt(0, 0, 0);

			renderer.setViewport(12, 12, size, size);
			renderer.setScissor(12, 12, size, size);
			renderer.setScissorTest(true);
			renderer.render(ballScene, ballCamera);

			renderer.setScissorTest(false);
			renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
		},
	};
};
