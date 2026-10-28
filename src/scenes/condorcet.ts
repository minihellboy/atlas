import * as THREE from 'three';
import type { DemoSetup } from '../types';

// Condorcet's paradox: every voter ranks A, B, C transitively, yet the
// pairwise majority can be cyclic (A beats B, B beats C, C beats A).
//
// Geometry used below. Encode a ranking by three signs, one per pair:
//   x = +1 if A > B,  y = +1 if B > C,  z = +1 if C > A   (else -1).
// The 8 sign vectors are the 8 faces of an octahedron whose 6 vertices ±e_i
// are the statements "A>B", "B>A", ... (opposite vertices contradict each
// other). Six faces are the transitive rankings; the faces (+,+,+) and
// (-,-,-) are the two cycles A>B>C>A and A>C>B>A. The six ranking faces form
// an annulus (Baryshnikov's nerve model); adding the two cycle faces closes
// it into a sphere.
//
// Pairwise majority sets each sign to the sign of the summed votes, i.e. it
// picks the octant of the voters' average sign vector — and the average of
// transitive rankings can land in a cyclic octant.

// --- Rankings ----------------------------------------------------------------

// Around the hexagon (permutohedron of S₃) neighbours differ by one adjacent swap
const RANKINGS = ['ABC', 'ACB', 'CAB', 'CBA', 'BCA', 'BAC'] as const;
type Ranking = (typeof RANKINGS)[number];

const RANK_COLORS = [0xff8a3d, 0xffd23f, 0x7bd389, 0x3fc1c9, 0x5b8cff, 0xc77dff];
const MAX_VOTERS = 12;

const PAIRS = [
	['A', 'B'],
	['B', 'C'],
	['C', 'A'],
] as const;

function prefers(r: string, x: string, y: string): boolean {
	return r.indexOf(x) < r.indexOf(y);
}

// Sign vector of a ranking, components ordered like PAIRS
const SIGNS = RANKINGS.map((r) => PAIRS.map(([x, y]) => (prefers(r, x, y) ? 1 : -1)));

const rankingName = (r: string): string => `${r[0]}>${r[1]}>${r[2]}`;

// Name of the octahedron face with sign vector s (a ranking or a cycle)
function faceName(s: number[]): string {
	if (s[0] === s[1] && s[1] === s[2]) return s[0] > 0 ? 'cycle A>B>C>A' : 'cycle A>C>B>A';
	const i = SIGNS.findIndex((v) => v[0] === s[0] && v[1] === s[1] && v[2] === s[2]);
	return `ranking ${rankingName(RANKINGS[i])}`;
}

// --- Text sprites --------------------------------------------------------------

function makeLabel(text: string, color = '#dddddd', height = 0.4, width = 256): THREE.Sprite {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = 64;
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
	sprite.scale.set((height * width) / 64, height, 1);
	sprite.userData.canvas = canvas;
	setLabel(sprite, text, color);
	return sprite;
}

// Redraws into the sprite's own canvas, so updates allocate nothing on the GPU
function setLabel(sprite: THREE.Sprite, text: string, color: string): void {
	const canvas = sprite.userData.canvas as HTMLCanvasElement;
	const ctx = canvas.getContext('2d')!;
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	ctx.font = 'bold 38px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineWidth = 7;
	ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
	ctx.strokeText(text, canvas.width / 2, 34);
	ctx.fillStyle = color;
	ctx.fillText(text, canvas.width / 2, 34);
	sprite.material.map!.needsUpdate = true;
}

// Flat arrow along +x with a flag on its +y side: a frame whose handedness
// is visible at a glance (flag on the left = counter-clockwise from above)
function makeMarker(arrowColor: number, flagColor: number, opacity: number, scale: number, renderOrder = 3): THREE.Group {
	const arrow = new THREE.Shape();
	arrow.moveTo(-0.3, -0.035);
	arrow.lineTo(0.12, -0.035);
	arrow.lineTo(0.12, -0.11);
	arrow.lineTo(0.32, 0);
	arrow.lineTo(0.12, 0.11);
	arrow.lineTo(0.12, 0.035);
	arrow.lineTo(-0.3, 0.035);
	const flag = new THREE.Shape();
	flag.moveTo(-0.3, 0.035);
	flag.lineTo(-0.1, 0.035);
	flag.lineTo(-0.3, 0.24);

	const transparent = opacity < 1;
	const material = (color: number): THREE.MeshBasicMaterial =>
		new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent, opacity, depthWrite: !transparent });

	const group = new THREE.Group();
	group.add(new THREE.Mesh(new THREE.ShapeGeometry(arrow), material(arrowColor)));
	group.add(new THREE.Mesh(new THREE.ShapeGeometry(flag), material(flagColor)));
	group.children.forEach((c) => {
		c.scale.setScalar(scale);
		// Draw after the translucent faces it sits on
		c.renderOrder = renderOrder;
	});
	group.matrixAutoUpdate = false;
	return group;
}

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(1.4, 10.5, 14);
	controls.target.set(1.4, 0.1, -0.6);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x333344, 2));
	const dirLight = new THREE.DirectionalLight(0xffffff, 2);
	dirLight.position.set(3, 8, 5);
	scene.add(dirLight);

	const params = {
		counts: Object.fromEntries(RANKINGS.map((r) => [r, 0])) as Record<Ranking, number>,
		showOctahedron: true,
		showMobius: true,
		showBand: true,
		animate: true,
		speed: 0.18,
		position: 0, // walker position in half-turns of the great circle
	};

	// --- Octahedron orientation ----------------------------------------------------

	// Turn the cycle face (+,+,+) to the top, so the six ranking faces form a
	// horizontal belt, and put ranking A>B>C at the front
	const N = new THREE.Vector3(1, 1, 1).normalize();
	const octQ = new THREE.Quaternion().setFromUnitVectors(N, new THREE.Vector3(0, 1, 0));
	const front = new THREE.Vector3(...SIGNS[0]).applyQuaternion(octQ);
	octQ.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(front.x, front.z)));

	// Each ranking's azimuth on the octahedron belt; the hexagon reuses it so
	// both pictures share the same cyclic order
	const azimuth = SIGNS.map((s) => {
		const v = new THREE.Vector3(...s).applyQuaternion(octQ);
		return Math.atan2(v.x, v.z);
	});

	// --- Profile hexagon ---------------------------------------------------------

	const HEX_R = 2.3;
	const hexGroup = new THREE.Group();
	hexGroup.position.set(-5.2, 0, -0.4);
	scene.add(hexGroup);

	const hexPos = azimuth.map((a) => new THREE.Vector3(HEX_R * Math.sin(a), 0, HEX_R * Math.cos(a)));

	const hexOutline = new THREE.LineLoop(
		new THREE.BufferGeometry().setFromPoints(hexPos),
		new THREE.LineBasicMaterial({ color: 0x555a66 })
	);
	hexGroup.add(hexOutline);

	// Classic cycle profile sits on alternate vertices: a triangle inside the hexagon
	const padGeometry = new THREE.CylinderGeometry(0.48, 0.52, 0.06, 40);
	const hitGeometry = new THREE.CylinderGeometry(0.6, 0.6, 2, 12);
	const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
	const hitMeshes: THREE.Mesh[] = [];
	const countLabels: THREE.Sprite[] = [];

	RANKINGS.forEach((r, i) => {
		const color = new THREE.Color(RANK_COLORS[i]);
		const pad = new THREE.Mesh(
			padGeometry,
			new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.35), roughness: 0.8 })
		);
		pad.position.copy(hexPos[i]).setY(0.03);
		hexGroup.add(pad);

		const hit = new THREE.Mesh(hitGeometry, hitMaterial);
		hit.position.copy(hexPos[i]).setY(1);
		hit.userData.ranking = i;
		hexGroup.add(hit);
		hitMeshes.push(hit);

		const name = makeLabel(rankingName(r), `#${color.getHexString()}`, 0.42);
		name.position.copy(hexPos[i]).multiplyScalar(1.55).setY(0.1);
		hexGroup.add(name);

		const count = makeLabel('', '#ffffff', 0.34, 128);
		hexGroup.add(count);
		countLabels.push(count);
	});

	const hexTitle = makeLabel('voter profile', '#9aa3b5', 0.45, 384);
	hexTitle.position.set(-2.4, 0.05, HEX_R + 0.6);
	hexGroup.add(hexTitle);

	const TOKEN_H = 0.13;
	const tokens = new THREE.InstancedMesh(
		new THREE.CylinderGeometry(0.36, 0.36, TOKEN_H * 0.85, 28),
		new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }),
		RANKINGS.length * MAX_VOTERS
	);
	hexGroup.add(tokens);

	// --- Majority tournament triangle --------------------------------------------

	const TRI_R = 1.6;
	const CAND_Y = 0.35;
	const triGroup = new THREE.Group();
	triGroup.position.set(0.6, 0, 1.6);
	scene.add(triGroup);

	// A at the back, then B, C clockwise seen from above, so a cycle reads as a loop
	const candPos: Record<string, THREE.Vector3> = {};
	['A', 'B', 'C'].forEach((c, i) => {
		const a = Math.PI - (2 * Math.PI * i) / 3;
		candPos[c] = new THREE.Vector3(TRI_R * Math.sin(a), CAND_Y, TRI_R * Math.cos(a));
		const ball = new THREE.Mesh(
			new THREE.SphereGeometry(0.3, 32, 16),
			new THREE.MeshStandardMaterial({ color: 0xe8e8f0, roughness: 0.35 })
		);
		ball.position.copy(candPos[c]);
		const label = makeLabel(c, '#ffffff', 0.55, 64);
		label.position.copy(candPos[c]).setY(CAND_Y + 0.6);
		triGroup.add(ball, label);
	});

	const statusRing = new THREE.Mesh(
		new THREE.RingGeometry(TRI_R + 0.55, TRI_R + 0.7, 96),
		new THREE.MeshBasicMaterial({ color: 0x666666, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
	);
	statusRing.rotation.x = -Math.PI / 2;
	statusRing.position.y = 0.01;
	triGroup.add(statusRing);

	const statusLabel = makeLabel('', '#ffffff', 0.45, 768);
	statusLabel.position.set(0, 0.05, TRI_R + 1.15);
	triGroup.add(statusLabel);

	// One arrow per pair, pointing from the majority winner to the loser
	const UP = new THREE.Vector3(0, 1, 0);
	const HEAD_LEN = 0.32;
	const shaftGeometry = new THREE.CylinderGeometry(1, 1, 1, 16);
	shaftGeometry.translate(0, 0.5, 0); // base at the origin, grows along +y
	const headGeometry = new THREE.ConeGeometry(0.17, HEAD_LEN, 24);

	const arrows = PAIRS.map(() => {
		const material = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.5 });
		const group = new THREE.Group();
		const shaft = new THREE.Mesh(shaftGeometry, material);
		const head = new THREE.Mesh(headGeometry, material);
		group.add(shaft, head);
		const label = makeLabel('', '#dddddd', 0.36, 256);
		triGroup.add(group, label);
		return { group, shaft, head, material, label };
	});

	const _from = new THREE.Vector3();
	const _to = new THREE.Vector3();
	const _dir = new THREE.Vector3();

	function setArrow(k: number, margin: number, total: number): void {
		const [x, y] = PAIRS[k];
		const arrow = arrows[k];
		const winner = margin >= 0 ? x : y;
		const loser = margin >= 0 ? y : x;
		_from.copy(candPos[winner]);
		_to.copy(candPos[loser]);
		_dir.subVectors(_to, _from).normalize();
		_from.addScaledVector(_dir, 0.42);
		_to.addScaledVector(_dir, -0.42);
		const len = _from.distanceTo(_to);

		const tie = margin === 0;
		const radius = tie ? 0.025 : 0.035 + (0.06 * Math.abs(margin)) / Math.max(total, 1);
		arrow.group.position.copy(_from);
		arrow.group.quaternion.setFromUnitVectors(UP, _dir);
		arrow.shaft.scale.set(radius, tie ? len : len - HEAD_LEN, radius);
		arrow.head.position.y = len - HEAD_LEN / 2;
		arrow.head.visible = !tie;

		// Label outside the triangle, next to the edge midpoint
		arrow.label.position.addVectors(candPos[x], candPos[y]).multiplyScalar(0.5);
		arrow.label.position.setY(0).multiplyScalar(2.05).setY(0.3);
		setLabel(
			arrow.label,
			tie ? `${x} = ${y} (tie)` : `${winner}>${loser} by ${Math.abs(margin)}`,
			tie ? '#999999' : '#ffffff'
		);
	}

	// --- Statement octahedron ------------------------------------------------------

	const OCT_R = 2.1;
	const octWorld = new THREE.Group();
	octWorld.position.set(5.6, 2.4, -1.2);
	scene.add(octWorld);
	const oct = new THREE.Group();
	oct.quaternion.copy(octQ);
	octWorld.add(oct);

	// Vertex for "sign s on pair k": the statement x>y if s = +1, y>x if s = -1
	const vertex = (k: number, s: number): THREE.Vector3 => new THREE.Vector3().setComponent(k, s * OCT_R);

	const FACES: number[][] = [...SIGNS, [1, 1, 1], [-1, -1, -1]];
	const faceMaterials = FACES.map(
		(_, i) =>
			new THREE.MeshStandardMaterial({
				color: i < 6 ? RANK_COLORS[i] : 0xff4040,
				transparent: true,
				opacity: 0.3,
				side: THREE.DoubleSide,
				depthWrite: false,
				roughness: 0.6,
				polygonOffset: true,
				polygonOffsetFactor: 1,
				polygonOffsetUnits: 1,
			})
	);
	FACES.forEach((s, i) => {
		const geometry = new THREE.BufferGeometry().setFromPoints([vertex(0, s[0]), vertex(1, s[1]), vertex(2, s[2])]);
		geometry.computeVertexNormals();
		oct.add(new THREE.Mesh(geometry, faceMaterials[i]));
	});

	// 12 edges: every pair of vertices except contradictory (antipodal) ones
	const edgePoints: THREE.Vector3[] = [];
	for (let a = 0; a < 3; a++) {
		for (let b = a + 1; b < 3; b++) {
			for (const sa of [1, -1]) for (const sb of [1, -1]) edgePoints.push(vertex(a, sa), vertex(b, sb));
		}
	}
	oct.add(
		new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edgePoints), new THREE.LineBasicMaterial({ color: 0x9098a8 }))
	);

	for (let k = 0; k < 3; k++) {
		for (const s of [1, -1]) {
			const [x, y] = PAIRS[k];
			const label = makeLabel(s > 0 ? `${x}>${y}` : `${y}>${x}`, '#cfd6e6', 0.34, 128);
			label.position.copy(vertex(k, s)).multiplyScalar(1.2);
			oct.add(label);
		}
	}

	// Cycle faces are the top and bottom of the octahedron after octQ
	const cycleLabels = [makeLabel('cycle A>B>C>A (top)', '#ff7070', 0.34, 512), makeLabel('cycle A>C>B>A (bottom)', '#ff7070', 0.34, 512)];
	cycleLabels[0].position.set(0, OCT_R * 0.58 + 0.75, 0);
	cycleLabels[1].position.set(2.2, -OCT_R * 0.58 - 0.5, 0.4);
	octWorld.add(...cycleLabels);

	const octTitle = makeLabel('statements X>Y (octahedron)', '#9aa3b5', 0.4, 640);
	octTitle.position.set(-0.6, -2.75, 1.2);
	octWorld.add(octTitle);

	// Majority face outline and the voters' average sign vector
	const outline = new THREE.LineLoop(
		new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
		new THREE.LineBasicMaterial({ color: 0xffffff })
	);
	oct.add(outline);

	const meanLine = new THREE.Line(
		new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
		new THREE.LineBasicMaterial({ color: 0xffffff })
	);
	const meanDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	oct.add(meanLine, meanDot);

	// --- Loop on ℝP²: great circle through both cycle faces ------------------------

	// The great circle through n = (1,1,1)/√3 and u ⟂ n passes from the cycle
	// face through rankings A>B>C, A>C>B to the opposite cycle face at -n.
	// Under x ~ -x (ℝP²) that half circle is a closed loop
	const U = new THREE.Vector3(1, 0, -1).normalize();
	const SIDE = new THREE.Vector3().crossVectors(N, U); // constant normal of the circle's plane
	const INV_SQRT3 = 1 / Math.sqrt(3);

	// Radial projection of a unit vector onto the octahedron surface, lifted off the face
	function toOctahedron(p: THREE.Vector3, lift: number, out: THREE.Vector3): THREE.Vector3 {
		const l1 = Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z);
		out.copy(p).multiplyScalar(OCT_R / l1);
		out.x += lift * Math.sign(p.x) * INV_SQRT3;
		out.y += lift * Math.sign(p.y) * INV_SQRT3;
		out.z += lift * Math.sign(p.z) * INV_SQRT3;
		return out;
	}

	const _p = new THREE.Vector3();
	const _q = new THREE.Vector3();
	function circlePoint(t: number, out: THREE.Vector3): THREE.Vector3 {
		return out.copy(N).multiplyScalar(Math.cos(t)).addScaledVector(U, Math.sin(t));
	}

	// Band of half-width BAND around the full great circle; it is symmetric
	// under x -> -x and its quotient is a Möbius band
	const BAND = 0.22;
	const BAND_SEG = 240;
	const bandPositions: number[] = [];
	const bandIndex: number[] = [];
	const pathPoints: THREE.Vector3[] = [];
	for (let i = 0; i <= BAND_SEG; i++) {
		const t = (2 * Math.PI * i) / BAND_SEG;
		for (const side of [-1, 1]) {
			circlePoint(t, _p).multiplyScalar(Math.cos(BAND)).addScaledVector(SIDE, side * Math.sin(BAND));
			toOctahedron(_p, 0.012, _q);
			bandPositions.push(_q.x, _q.y, _q.z);
		}
		pathPoints.push(toOctahedron(circlePoint(t, _p), 0.02, new THREE.Vector3()));
		if (i < BAND_SEG) {
			const a = 2 * i;
			bandIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
	}
	const bandGeometry = new THREE.BufferGeometry();
	bandGeometry.setAttribute('position', new THREE.Float32BufferAttribute(bandPositions, 3));
	bandGeometry.setIndex(bandIndex);
	const band = new THREE.Mesh(
		bandGeometry,
		new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
	);
	const path = new THREE.Line(
		new THREE.BufferGeometry().setFromPoints(pathPoints),
		new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8 })
	);
	oct.add(band, path);

	// Walker, its antipodal twin (the same point of ℝP²) and the start frame
	const walker = makeMarker(0xffe066, 0x40e0ff, 1, 1.2);
	const twin = makeMarker(0xffe066, 0x40e0ff, 0.7, 1.2, 2);
	const reference = makeMarker(0xffffff, 0xffffff, 0.35, 1.3, 1);
	oct.add(walker, twin, reference);

	const _t = new THREE.Vector3();
	const _s = new THREE.Vector3();
	const _nu = new THREE.Vector3();
	const _pos = new THREE.Vector3();
	const faceSigns = [0, 0, 0];
	let walkerFace = '';

	// Frame at circle parameter t: tangent T (direction of travel) and S = ν × T
	// in the plane of the current face (outward normal ν). Along the walk the
	// frame keeps its handedness, since S² is orientable. The twin is the image
	// under x -> -x, whose differential -I flips handedness w.r.t. the outward normal
	function placeWalker(t: number): void {
		circlePoint(t, _p);
		_t.copy(N).multiplyScalar(-Math.sin(t)).addScaledVector(U, Math.cos(t));
		// On an edge (a zero component) either adjacent face will do
		faceSigns[0] = Math.sign(_p.x) || 1;
		faceSigns[1] = Math.sign(_p.y) || 1;
		faceSigns[2] = Math.sign(_p.z) || 1;
		_nu.fromArray(faceSigns).multiplyScalar(INV_SQRT3);
		_t.addScaledVector(_nu, -_t.dot(_nu)).normalize();
		_s.crossVectors(_nu, _t);
		toOctahedron(_p, 0.03, _pos);

		walker.matrix.makeBasis(_t, _s, _nu).setPosition(_pos);
		walker.matrixWorldNeedsUpdate = true;
		twin.matrix.makeBasis(_t.negate(), _s.negate(), _nu.negate()).setPosition(_pos.negate());
		twin.matrixWorldNeedsUpdate = true;

		const name = faceName(faceSigns);
		if (name !== walkerFace) {
			walkerFace = name;
			walkerText.textContent = `walker on ${name}`;
		}
	}

	// --- Möbius band ---------------------------------------------------------------

	// Centre circle of radius MR; the cross direction w(φ) turns by φ/2, so after
	// one lap w(2π) = -w(0). The walker's flag points along w, like S above
	const MR = 1.25;
	const MW = 0.45;
	const mobiusWorld = new THREE.Group();
	mobiusWorld.position.set(0.4, 4.1, -3);
	// Turn the half-twist (φ = π) to the front, where it is seen face-on
	mobiusWorld.rotation.set(-1.25, 0, Math.PI / 2);
	scene.add(mobiusWorld);

	function mobiusFrame(phi: number, center: THREE.Vector3, tangent: THREE.Vector3, cross: THREE.Vector3): void {
		center.set(MR * Math.cos(phi), MR * Math.sin(phi), 0);
		tangent.set(-Math.sin(phi), Math.cos(phi), 0);
		const h = phi / 2;
		cross.set(Math.cos(h) * Math.cos(phi), Math.cos(h) * Math.sin(phi), Math.sin(h));
	}

	const MSEG = 160;
	const mobiusPositions: number[] = [];
	const mobiusIndex: number[] = [];
	const edgeLine: THREE.Vector3[] = [];
	for (let i = 0; i <= MSEG; i++) {
		mobiusFrame((2 * Math.PI * i) / MSEG, _p, _t, _s);
		for (const v of [-MW, MW]) {
			_q.copy(_p).addScaledVector(_s, v);
			mobiusPositions.push(_q.x, _q.y, _q.z);
		}
		if (i < MSEG) {
			const a = 2 * i;
			mobiusIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
	}
	// The boundary is a single closed curve that goes round twice
	for (let i = 0; i <= 2 * MSEG; i++) {
		mobiusFrame((2 * Math.PI * i) / MSEG, _p, _t, _s);
		edgeLine.push(_p.clone().addScaledVector(_s, MW));
	}
	const mobiusGeometry = new THREE.BufferGeometry();
	mobiusGeometry.setAttribute('position', new THREE.Float32BufferAttribute(mobiusPositions, 3));
	mobiusGeometry.setIndex(mobiusIndex);
	mobiusGeometry.computeVertexNormals();
	const mobiusMesh = new THREE.Mesh(
		mobiusGeometry,
		new THREE.MeshStandardMaterial({
			color: 0xffa94d,
			transparent: true,
			opacity: 0.55,
			side: THREE.DoubleSide,
			depthWrite: false,
			roughness: 0.7,
		})
	);
	mobiusWorld.add(
		mobiusMesh,
		new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgeLine), new THREE.LineBasicMaterial({ color: 0xffd8a8 }))
	);

	const mobiusWalker = makeMarker(0xffe066, 0x40e0ff, 1, 1.1);
	const mobiusReference = makeMarker(0xffffff, 0xffffff, 0.35, 1.2, 1);
	mobiusWorld.add(mobiusWalker, mobiusReference);

	const _z = new THREE.Vector3();
	function placeMobiusMarker(marker: THREE.Group, phi: number, lift: number): void {
		mobiusFrame(phi, _p, _t, _s);
		_z.crossVectors(_t, _s);
		_p.addScaledVector(_z, lift);
		marker.matrix.makeBasis(_t, _s, _z).setPosition(_p);
		marker.matrixWorldNeedsUpdate = true;
	}

	const mobiusTitle = makeLabel('neighbourhood of the loop = Möbius band', '#9aa3b5', 0.32, 768);
	mobiusTitle.position.set(0.4, 5.85, -3.4);
	scene.add(mobiusTitle);

	// --- Text panel ----------------------------------------------------------------

	const panel = document.createElement('div');
	panel.style.cssText =
		'position:absolute;left:12px;bottom:12px;max-width:min(430px,calc(100vw - 24px));padding:8px 10px;' +
		'background:rgba(10,10,16,0.82);border:1px solid #333;border-radius:6px;font-size:11.5px;line-height:1.4;color:#c8cdd8;';
	panel.innerHTML = `
		<div id="cd-status" style="font-size:14px;font-weight:600;margin-bottom:4px"></div>
		<div><b>Hexagon</b>: the 6 rankings (click a stack: +1 voter, shift+click: &minus;1).
		<b>Triangle</b>: pairwise majorities &mdash; every voter is transitive, the majority need not be.</div>
		<div><b>Octahedron</b>: vertices = statements X&gt;Y, faces = the 8 ways to settle all three pairs
		(6 rankings + 2 red cycles). Majority rule picks the octant of the voters' average (white dot).</div>
		<div style="margin-top:5px;color:#a9aec0"><b>Topology</b> &mdash; claim of the preprint arXiv:2601.07283
		(Livson, Pritam &amp; Prokopenko, 2026): gluing the two cycle faces with an orientation-reversing twist
		(which they equate with x ~ &minus;x) gives the non-orientable ℝP²; a Klein bottle if those faces stay open.
		Our illustration, not their proof: walking from one cycle face to the other is a closed loop in ℝP²,
		and the antipodal twin comes back with its flag flipped. (x ~ &minus;x also identifies each ranking with
		its reverse, e.g. A&gt;B&gt;C with C&gt;B&gt;A.)
		<span id="cd-walker" style="color:#ffe066"></span></div>`;
	document.body.appendChild(panel);
	const statusText = panel.querySelector('#cd-status') as HTMLDivElement;
	const walkerText = panel.querySelector('#cd-walker') as HTMLSpanElement;
	walkerText.style.display = 'block';

	// Start frames: walker at t = 0 on the octahedron, φ = 0 on the band
	placeWalker(0);
	reference.matrix.copy(walker.matrix);
	reference.matrixWorldNeedsUpdate = true;
	placeMobiusMarker(mobiusReference, 0, 0.01);

	// --- Profile -> majority -------------------------------------------------------

	const _m = new THREE.Matrix4();
	const _c = new THREE.Color();
	const margins = [0, 0, 0];
	let isCyclic = false;

	function recompute(): void {
		// Tokens and counts
		let index = 0;
		let total = 0;
		RANKINGS.forEach((r, i) => {
			const n = params.counts[r];
			total += n;
			_c.setHex(RANK_COLORS[i]);
			for (let j = 0; j < n; j++) {
				_m.makeTranslation(hexPos[i].x, 0.06 + TOKEN_H * (j + 0.5), hexPos[i].z);
				tokens.setMatrixAt(index, _m);
				tokens.setColorAt(index, _c);
				index++;
			}
			countLabels[i].position.copy(hexPos[i]).setY(0.35 + TOKEN_H * n);
			setLabel(countLabels[i], n > 0 ? `×${n}` : '0', n > 0 ? '#ffffff' : '#777777');
		});
		tokens.count = index;
		tokens.instanceMatrix.needsUpdate = true;
		if (tokens.instanceColor) tokens.instanceColor.needsUpdate = true;

		// Margin on pair (x, y) = #voters with x > y minus #voters with y > x
		for (let k = 0; k < 3; k++) {
			margins[k] = 0;
			RANKINGS.forEach((r, i) => (margins[k] += params.counts[r] * SIGNS[i][k]));
			setArrow(k, margins[k], total);
		}

		const decided = margins.every((m) => m !== 0);
		const cyclic = decided && Math.sign(margins[0]) === Math.sign(margins[1]) && Math.sign(margins[1]) === Math.sign(margins[2]);
		isCyclic = cyclic && total > 0;

		// Condorcet winner: beats both others strictly
		let winner = '';
		for (const c of ['A', 'B', 'C']) {
			const beatsAll = PAIRS.every(([x, y], k) => (x === c ? margins[k] > 0 : y === c ? margins[k] < 0 : true));
			if (beatsAll) winner = c;
		}

		let status: string;
		let color: number;
		if (total === 0) {
			status = 'no voters';
			color = 0x666666;
		} else if (cyclic) {
			status = 'Condorcet cycle: no majority winner';
			color = 0xff4d4d;
		} else if (winner) {
			status = `Condorcet winner: ${winner}`;
			color = 0x4dd88a;
		} else {
			status = 'ties: no strict majority winner';
			color = 0xb0b0b0;
		}
		setLabel(statusLabel, status, `#${_c.setHex(color).getHexString()}`);
		(statusRing.material as THREE.MeshBasicMaterial).color.setHex(color);
		statusText.textContent = `${total} voter${total === 1 ? '' : 's'} — ${status}`;
		statusText.style.color = `#${_c.getHexString()}`;

		for (const a of arrows) a.material.color.setHex(cyclic ? 0xff5a5a : winner ? 0x5ee39a : 0xa0a0a0);

		// Octahedron faces: rankings by voter share, majority face highlighted
		const majority = margins.map((m) => Math.sign(m));
		FACES.forEach((s, i) => {
			const isMajority = decided && s.every((v, k) => v === majority[k]);
			const share = i < 6 && total > 0 ? params.counts[RANKINGS[i]] / total : 0;
			faceMaterials[i].opacity = isMajority ? 0.92 : i < 6 ? 0.12 + 0.5 * share : 0.22;
			faceMaterials[i].emissive.setHex(isMajority ? (i < 6 ? RANK_COLORS[i] : 0xff2020) : 0x000000);
			faceMaterials[i].emissiveIntensity = isMajority ? 0.6 : 0;
		});

		outline.visible = decided;
		if (decided) {
			const pos = outline.geometry.attributes.position as THREE.BufferAttribute;
			for (let k = 0; k < 3; k++) {
				_p.set(0, 0, 0).setComponent(k, majority[k] * OCT_R);
				// Push outward along the face normal so the outline sits on top
				_p.addScaledVector(_q.set(majority[0], majority[1], majority[2]), 0.02);
				pos.setXYZ(k, _p.x, _p.y, _p.z);
			}
			pos.needsUpdate = true;
		}

		// Average of the voters' face centres (R/3)·s: its octant is the majority outcome
		const scale = total > 0 ? OCT_R / (3 * total) : 0;
		meanDot.position.set(margins[0], margins[1], margins[2]).multiplyScalar(scale);
		meanDot.visible = meanLine.visible = total > 0;
		const linePos = meanLine.geometry.attributes.position as THREE.BufferAttribute;
		linePos.setXYZ(1, meanDot.position.x, meanDot.position.y, meanDot.position.z);
		linePos.needsUpdate = true;
	}

	// --- Presets -------------------------------------------------------------------

	function setProfile(profile: Partial<Record<Ranking, number>>): void {
		for (const r of RANKINGS) params.counts[r] = profile[r] ?? 0;
		recompute();
	}

	const presets = {
		condorcet: () => setProfile({ ABC: 1, BCA: 1, CAB: 1 }),
		reverse: () => setProfile({ ACB: 1, CBA: 1, BAC: 1 }),
		lopsided: () => setProfile({ ABC: 4, BCA: 3, CAB: 2 }),
		consensus: () => setProfile({ ABC: 5, ACB: 2, BAC: 2 }),
		random: () => {
			const profile: Partial<Record<Ranking, number>> = {};
			for (const r of RANKINGS) profile[r] = Math.floor(Math.random() * 6);
			setProfile(profile);
		},
		clear: () => setProfile({}),
	};

	// --- Picking -------------------------------------------------------------------

	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	const down = new THREE.Vector2();

	renderer.domElement.addEventListener('pointerdown', (e) => down.set(e.clientX, e.clientY));
	renderer.domElement.addEventListener('pointerup', (e) => {
		if (e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; // was a drag
		pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
		raycaster.setFromCamera(pointer, camera);
		const hit = raycaster.intersectObjects(hitMeshes, false)[0];
		if (!hit) return;
		const r = RANKINGS[hit.object.userData.ranking as number];
		params.counts[r] = THREE.MathUtils.clamp(params.counts[r] + (e.shiftKey ? -1 : 1), 0, MAX_VOTERS);
		recompute();
	});

	// --- GUI -----------------------------------------------------------------------

	const votersFolder = gui.addFolder('Voters per ranking');
	RANKINGS.forEach((r) => votersFolder.add(params.counts, r, 0, MAX_VOTERS, 1).name(rankingName(r)).listen().onChange(recompute));

	const presetFolder = gui.addFolder('Presets');
	presetFolder.add(presets, 'condorcet').name('cycle ABC, BCA, CAB');
	presetFolder.add(presets, 'reverse').name('cycle ACB, CBA, BAC');
	presetFolder.add(presets, 'lopsided').name('cycle 4 / 3 / 2');
	presetFolder.add(presets, 'consensus');
	presetFolder.add(presets, 'random');
	presetFolder.add(presets, 'clear');

	const topoFolder = gui.addFolder('Topology');
	topoFolder.add(params, 'showOctahedron').name('show octahedron').onChange((v: boolean) => (octWorld.visible = v));
	topoFolder.add(params, 'showBand').name('show loop + band').onChange((v: boolean) => {
		band.visible = path.visible = walker.visible = twin.visible = reference.visible = v;
	});
	topoFolder.add(params, 'showMobius').name('show Möbius band').onChange((v: boolean) => {
		mobiusWorld.visible = mobiusTitle.visible = v;
	});
	topoFolder.add(params, 'animate').name('animate walker');
	topoFolder.add(params, 'speed', 0.02, 0.6, 0.01);
	topoFolder.add(params, 'position', 0, 2, 0.001).name('walker (half turns)').listen();

	presets.condorcet();

	// --- Loop ----------------------------------------------------------------------

	let phase = 0;
	let clock = 0;

	return {
		update(delta) {
			clock += delta;

			if (params.animate) {
				// Each half turn (cycle face -> opposite cycle face) eases in and
				// pauses at the ends, where the flipped flag is easiest to compare
				phase = (phase + delta * params.speed) % 2;
				const half = Math.floor(phase);
				const f = THREE.MathUtils.clamp((phase - half - 0.12) / 0.76, 0, 1);
				params.position = half + THREE.MathUtils.smoothstep(f, 0, 1);
			} else {
				phase = params.position;
			}

			const t = Math.PI * params.position;
			placeWalker(t);
			// One lap of the Möbius band = one half turn on the sphere = one loop in ℝP²
			placeMobiusMarker(mobiusWalker, 2 * t, 0.025);

			// Pulse the status ring while the majority is cyclic
			const ring = statusRing.material as THREE.MeshBasicMaterial;
			ring.opacity = isCyclic ? 0.55 + 0.35 * Math.sin(clock * 4) : 0.8;
		},
	};
};
