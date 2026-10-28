import * as THREE from 'three';
import type { DemoSetup } from '../types';
import {
	type PerronTree,
	type Vec2,
	PSI_START,
	autoAlpha,
	deltoidNeedle,
	deltoidPoint,
	inUnion,
	perronTree,
	triangleForDirection,
	unionArea,
} from './kakeya/geometry';

// Kakeya's needle problem (1917): what is the smallest area of a planar region
// in which a unit needle can be turned around through 180°? A disk of
// diameter 1 works (area π/4), Kakeya's deltoid does better (π/8), and
// Besicovitch showed there is no positive minimum at all. The related
// "Kakeya sets" — sets containing a unit segment in every direction — can
// even have measure zero. In R³ the question becomes how *small* such a set
// can be in the sense of dimension; see the 3D part.

const OMEGA = Math.PI / 8; // needle turning speed (rad/s): 180° in 8 s
const JUMP_SPEED = 0.35; // needle translation speed (units/s)
const MAX_K = 10;
const MAX_TRIANGLES = 3 << MAX_K;
const MAX_TUBES = 3000;
const AREA_ROWS = 800;

const DISK_AREA = Math.PI / 4;
const DELTOID_AREA = Math.PI / 8;
const BALL_VOLUME = Math.PI / 6;

const smoothstep = (u: number): number => u * u * (3 - 2 * u);

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	scene.background = new THREE.Color(0x0d0e12);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, 1.6));
	const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
	dirLight.position.set(2, 3, 2);
	scene.add(dirLight);

	const params = {
		part: '2D needle',
		shape: 'Perron tree',
		k: 6,
		alpha: autoAlpha(6),
		directions: '180° (3 trees)',
		slide: 1,
		play: true,
		speed: 1,
		tubes: 800,
		tubeRadius: 0.004,
		squeeze: 0,
	};

	// --- Overlay text ------------------------------------------------------------

	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		maxWidth: '380px',
		padding: '10px 12px',
		background: 'rgba(16, 17, 24, 0.82)',
		border: '1px solid #2a2c38',
		borderRadius: '6px',
		pointerEvents: 'none',
		fontSize: '12.5px',
		lineHeight: '1.45',
	} satisfies Partial<CSSStyleDeclaration>);
	document.body.appendChild(panel);

	// --- 2D: shapes ----------------------------------------------------------------

	// Nudged right so the text panel does not cover the set
	const group2D = new THREE.Group();
	group2D.position.x = 0.2;
	scene.add(group2D);

	const fillColor = 0x2f5f9e;
	const edgeColor = 0x7fb2ff;

	const disk = new THREE.Group();
	disk.add(
		new THREE.Mesh(new THREE.CircleGeometry(0.5, 128), new THREE.MeshBasicMaterial({ color: fillColor })),
		new THREE.LineLoop(
			new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(0, 0, 0.5, 0, 2 * Math.PI, false).getPoints(128)),
			new THREE.LineBasicMaterial({ color: edgeColor })
		)
	);
	group2D.add(disk);

	// Deltoid outline as a polygon; its shoelace area is the numeric readout
	const deltoid = new THREE.Group();
	const deltoidPts: THREE.Vector2[] = [];
	const p2: Vec2 = { x: 0, y: 0 };
	const DELTOID_SAMPLES = 720;
	let deltoidShoelace = 0;
	for (let i = 0; i < DELTOID_SAMPLES; i++) {
		deltoidPoint((2 * Math.PI * i) / DELTOID_SAMPLES, p2);
		deltoidPts.push(new THREE.Vector2(p2.x, p2.y));
	}
	for (let i = 0; i < DELTOID_SAMPLES; i++) {
		const a = deltoidPts[i];
		const b = deltoidPts[(i + 1) % DELTOID_SAMPLES];
		deltoidShoelace += (a.x * b.y - b.x * a.y) / 2;
	}
	deltoid.add(
		new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(deltoidPts)), new THREE.MeshBasicMaterial({ color: fillColor })),
		new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(deltoidPts), new THREE.LineBasicMaterial({ color: edgeColor }))
	);
	// Tangency point of the needle with the curve
	const tangentDot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), new THREE.MeshBasicMaterial({ color: 0xffd060 }));
	tangentDot.position.z = 0.003;
	deltoid.add(tangentDot);
	group2D.add(deltoid);

	// Perron tree: one triangle list, every thin triangle coloured by direction
	const perronGeometry = new THREE.BufferGeometry();
	perronGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRIANGLES * 9), 3));
	perronGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_TRIANGLES * 9), 3));
	const perronMesh = new THREE.Mesh(perronGeometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
	perronMesh.frustumCulled = false;
	group2D.add(perronMesh);

	// Outline of the thin triangle the needle is currently in
	const activeGeometry = new THREE.BufferGeometry();
	activeGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
	const activeOutline = new THREE.LineLoop(activeGeometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
	activeOutline.frustumCulled = false;
	activeOutline.position.z = 0.002;
	group2D.add(activeOutline);

	// The needle: a thin unit rectangle from its start point along +x
	const needleGeometry = new THREE.PlaneGeometry(1, 0.014).translate(0.5, 0, 0);
	const needleMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const needle = new THREE.Mesh(needleGeometry, needleMaterial);
	needle.position.z = 0.004;
	group2D.add(needle);
	const needleColor = new THREE.Color(0xffffff);
	const jumpColor = new THREE.Color(0xff9a3c);

	// --- Perron tree state ---------------------------------------------------------

	let tree: PerronTree = perronTree(0, 1, 1);
	let treeCount = 0; // triangles in use (1 or 3 trees)
	let treeArea = 0;
	let startArea = 0;
	let coverage = '';

	// Timeline for the needle: [turn in triangle 0, jump, turn in triangle 1, jump, ...]
	let timeline = new Float64Array(0);
	let period = 1;

	const tmpColor = new THREE.Color();

	function rebuildPerron(fast = false): void {
		const copies = params.directions.startsWith('180') ? 3 : 1;
		tree = perronTree(params.k, params.alpha, params.slide);
		treeCount = (tree.count / 3) * copies;

		const positions = perronGeometry.attributes.position as THREE.BufferAttribute;
		const colors = perronGeometry.attributes.color as THREE.BufferAttribute;
		for (let t = 0; t < treeCount; t++) {
			// Hue follows the direction fan so the overlapping pieces stay readable
			const hue = (0.62 + (0.8 * (t + 0.5)) / tree.count) % 1;
			tmpColor.setHSL(hue, 0.55, 0.5);
			for (let v = 0; v < 3; v++) {
				positions.setXYZ(t * 3 + v, tree.triangles[t * 6 + 2 * v], tree.triangles[t * 6 + 2 * v + 1], 0);
				colors.setXYZ(t * 3 + v, tmpColor.r, tmpColor.g, tmpColor.b);
			}
		}
		positions.needsUpdate = true;
		colors.needsUpdate = true;
		perronGeometry.setDrawRange(0, treeCount * 3);

		treeArea = unionArea(tree.triangles, treeCount, fast ? 200 : AREA_ROWS);
		// The plain equilateral triangle(s) before splitting, for comparison
		const plain = perronTree(0, 1, 1);
		startArea = unionArea(plain.triangles, copies, 400);

		if (!fast) {
			// Independent check: for sampled directions the unit needle from the
			// apex of its thin triangle lies in the union
			const samples = 180 * copies;
			const range = (Math.PI / 3) * copies;
			let ok = 0;
			for (let i = 0; i < samples; i++) {
				const psi = PSI_START + (range * (i + 0.5)) / samples;
				const t = triangleForDirection(tree, psi);
				const ax = tree.triangles[t * 6];
				const ay = tree.triangles[t * 6 + 1];
				let inside = true;
				for (let s = 0; s <= 1.0001 && inside; s += 0.1) {
					inside = inUnion(tree.triangles, treeCount, ax + s * Math.cos(psi), ay + s * Math.sin(psi));
				}
				if (inside) ok++;
			}
			coverage = `${ok}/${samples}`;
		}

		// Needle timeline: turning time ∝ angle, jump time ∝ distance
		timeline = new Float64Array(2 * treeCount);
		let time = 0;
		for (let i = 0; i < treeCount; i++) {
			time += (tree.psiHi[i] - tree.psiLo[i]) / OMEGA;
			timeline[2 * i] = time;
			jumpTarget(i, jumpTo);
			const d = Math.hypot(jumpTo.x - tree.triangles[i * 6], jumpTo.y - tree.triangles[i * 6 + 1]);
			time += d / JUMP_SPEED;
			timeline[2 * i + 1] = time;
		}
		period = Math.max(time, 1e-3);

		updateText();
	}

	// Where the needle's start point goes after finishing triangle i. After the
	// last triangle of the 180° set, direction ψ0 + π is the needle of
	// triangle 0 traversed backwards, so it restarts from that needle's far end
	const jumpTo: Vec2 = { x: 0, y: 0 };
	function jumpTarget(i: number, out: Vec2): void {
		if (i + 1 < treeCount) {
			out.x = tree.triangles[(i + 1) * 6];
			out.y = tree.triangles[(i + 1) * 6 + 1];
		} else if (treeCount === tree.count) {
			out.x = tree.triangles[0] + Math.cos(PSI_START);
			out.y = tree.triangles[1] + Math.sin(PSI_START);
		} else {
			// 60° set: no wrap-around, the loop just restarts
			out.x = tree.triangles[i * 6];
			out.y = tree.triangles[i * 6 + 1];
		}
	}

	// --- 2D needle motion ----------------------------------------------------------

	let time = 0;
	const a2: Vec2 = { x: 0, y: 0 };
	const b2: Vec2 = { x: 0, y: 0 };
	let activeIndex = -1;

	function placeNeedle(x: number, y: number, psi: number, jumping: boolean): void {
		needle.position.x = x;
		needle.position.y = y;
		needle.rotation.z = psi;
		needleMaterial.color.copy(jumping ? jumpColor : needleColor);
	}

	function update2D(): void {
		switch (params.shape) {
			case 'disk': {
				// Rotate about the centre
				const psi = (OMEGA * time) % Math.PI;
				placeNeedle(-0.5 * Math.cos(psi), -0.5 * Math.sin(psi), psi, false);
				break;
			}
			case 'deltoid': {
				// t ∈ [0, 2π] turns the tangent chord by π
				const t = ((2 * OMEGA * time) % Math.PI) * 2;
				deltoidNeedle(t, a2, b2);
				placeNeedle(a2.x, a2.y, Math.atan2(b2.y - a2.y, b2.x - a2.x), false);
				deltoidPoint(t, p2);
				tangentDot.position.x = p2.x;
				tangentDot.position.y = p2.y;
				break;
			}
			default: {
				const tt = time % period;
				// Binary search for the current timeline segment
				let lo = 0;
				let hi = timeline.length - 1;
				while (lo < hi) {
					const mid = (lo + hi) >> 1;
					if (tt > timeline[mid]) lo = mid + 1;
					else hi = mid;
				}
				const i = lo >> 1;
				const segStart = lo > 0 ? timeline[lo - 1] : 0;
				const segLength = timeline[lo] - segStart;
				const u = segLength > 0 ? Math.min((tt - segStart) / segLength, 1) : 1;
				const ax = tree.triangles[i * 6];
				const ay = tree.triangles[i * 6 + 1];

				if ((lo & 1) === 0) {
					// Turning about the apex inside thin triangle i
					placeNeedle(ax, ay, tree.psiLo[i] + u * (tree.psiHi[i] - tree.psiLo[i]), false);
				} else {
					// Parallel jump to the next triangle's apex
					jumpTarget(i, jumpTo);
					const s = smoothstep(u);
					placeNeedle(ax + s * (jumpTo.x - ax), ay + s * (jumpTo.y - ay), tree.psiHi[i], true);
				}

				if (i !== activeIndex) {
					activeIndex = i;
					const pos = activeGeometry.attributes.position as THREE.BufferAttribute;
					for (let v = 0; v < 3; v++) pos.setXYZ(v, tree.triangles[i * 6 + 2 * v], tree.triangles[i * 6 + 2 * v + 1], 0);
					pos.needsUpdate = true;
				}
			}
		}
	}

	// --- 3D: tubes -----------------------------------------------------------------

	// z is "up" inside this group, like the formulas
	const group3D = new THREE.Group();
	group3D.rotation.x = -Math.PI / 2;
	scene.add(group3D);

	// Unit-radius cylinder along y; radius is applied through the instance scale
	const tubeGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false);
	const tubes = new THREE.InstancedMesh(tubeGeometry, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 }), MAX_TUBES);
	tubes.frustumCulled = false;
	group3D.add(tubes);

	// Per tube: orientation (direction on the upper hemisphere) and centre in the prism
	const tubeTargets = new Float32Array(MAX_TUBES * 3);
	const tubeQuats: THREE.Quaternion[] = [];
	for (let i = 0; i < MAX_TUBES; i++) tubeQuats.push(new THREE.Quaternion());

	// Reference shapes: the ball of radius ½ and the prism K × [−½, ½]
	const ball = new THREE.LineSegments(
		new THREE.WireframeGeometry(new THREE.SphereGeometry(0.5, 24, 12)),
		new THREE.LineBasicMaterial({ color: 0x5a6a90, transparent: true, opacity: 0.35 })
	);
	group3D.add(ball);

	const prismGeometry = new THREE.BufferGeometry();
	prismGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRIANGLES * 9), 3));
	const floor = new THREE.Mesh(prismGeometry, new THREE.MeshBasicMaterial({ color: 0x2f5f9e, side: THREE.DoubleSide }));
	floor.position.z = -0.5;
	// Equal depth fails a Less test, so overlapping triangles blend only once
	const ceiling = new THREE.Mesh(
		prismGeometry,
		new THREE.MeshBasicMaterial({ color: 0x7fb2ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthFunc: THREE.LessDepth })
	);
	ceiling.position.z = 0.5;
	floor.frustumCulled = ceiling.frustumCulled = false;
	group3D.add(floor, ceiling);

	let tree3D: PerronTree = tree;
	let area3D = 0;

	function rebuildPrism(): void {
		tree3D = perronTree(params.k, params.alpha, 1);
		const pos = prismGeometry.attributes.position as THREE.BufferAttribute;
		for (let t = 0; t < tree3D.count; t++) {
			for (let v = 0; v < 3; v++) pos.setXYZ(t * 3 + v, tree3D.triangles[t * 6 + 2 * v], tree3D.triangles[t * 6 + 2 * v + 1], 0);
		}
		pos.needsUpdate = true;
		prismGeometry.setDrawRange(0, tree3D.count * 3);
		area3D = unionArea(tree3D.triangles, tree3D.count, AREA_ROWS);
		layoutTubes();
	}

	// A unit tube in direction d = (a, b, c), c ≥ 0, has horizontal shadow of
	// length √(a² + b²) ≤ 1 in direction (a, b) and vertical extent c ≤ 1. So if
	// it is centred over the midpoint of the planar unit needle of direction
	// (a, b) in K, at height 0, it lies inside the prism K × [−½, ½].
	const Y = new THREE.Vector3(0, 1, 0);
	const dir = new THREE.Vector3();

	function layoutTubes(): void {
		const n = params.tubes;
		const golden = Math.PI * (3 - Math.sqrt(5));
		for (let i = 0; i < n; i++) {
			// Fibonacci points on the upper hemisphere
			const z = (i + 0.5) / n;
			const r = Math.sqrt(1 - z * z);
			const phi = i * golden;
			dir.set(r * Math.cos(phi), r * Math.sin(phi), z);
			tubeQuats[i].setFromUnitVectors(Y, dir);

			// Line direction φ mod π, moved into the trees' range [ψ0, ψ0 + π)
			let psi = phi - PSI_START;
			psi = PSI_START + (psi - Math.PI * Math.floor(psi / Math.PI));
			const t = triangleForDirection(tree3D, psi);
			tubeTargets[i * 3] = tree3D.triangles[t * 6] + 0.5 * Math.cos(psi);
			tubeTargets[i * 3 + 1] = tree3D.triangles[t * 6 + 1] + 0.5 * Math.sin(psi);
			tubeTargets[i * 3 + 2] = 0;

			tmpColor.setHSL((phi / (2 * Math.PI)) % 1, 0.6, 0.38 + 0.3 * z);
			tubes.setColorAt(i, tmpColor);
		}
		tubes.count = n;
		if (tubes.instanceColor) tubes.instanceColor.needsUpdate = true;
		updateTubes();
		updateText();
	}

	const matrix = new THREE.Matrix4();
	const position = new THREE.Vector3();
	const scale = new THREE.Vector3();

	function updateTubes(): void {
		const s = smoothstep(params.squeeze);
		scale.set(params.tubeRadius, 1, params.tubeRadius);
		for (let i = 0; i < params.tubes; i++) {
			position.set(tubeTargets[i * 3] * s, tubeTargets[i * 3 + 1] * s, 0);
			matrix.compose(position, tubeQuats[i], scale);
			tubes.setMatrixAt(i, matrix);
		}
		tubes.instanceMatrix.needsUpdate = true;
		ball.visible = s < 0.999;
		(ball.material as THREE.LineBasicMaterial).opacity = 0.35 * (1 - s);
		floor.visible = ceiling.visible = s > 0.001;
		(ceiling.material as THREE.MeshBasicMaterial).opacity = 0.18 * s;
	}

	// --- Text --------------------------------------------------------------------

	const fmt = (x: number): string => x.toFixed(3);

	function updateText(): void {
		let html = '';
		if (params.part === '3D tubes') {
			html = `<b>Kakeya sets in R³</b> &mdash; a unit segment in every direction (${params.tubes} sampled).<br>
				<b>Bush</b>: all through one point &rArr; ball of radius &frac12;, volume &pi;/6 &asymp; ${fmt(BALL_VOLUME)}.<br>
				<b>Squeezed</b>: the tube in direction (a,&thinsp;b,&thinsp;c) sits over the planar needle of direction (a,&thinsp;b) in the
				Perron set K (depth k&nbsp;=&nbsp;${params.k}), so all lie in K&thinsp;&times;&thinsp;[&minus;&frac12;,&thinsp;&frac12;]: volume = area(K) = ${fmt(area3D)}.
				With a measure-zero planar Kakeya set this volume is 0.<br><br>
				Volume can vanish &mdash; dimension cannot. Hong Wang (2026 Fields Medal) and Joshua Zahl (2025 preprint, arXiv:2502.17655) proved
				the 3D Kakeya conjecture: every Kakeya set in R³ has Hausdorff and Minkowski dimension 3.
				This prism is 3-dimensional for an easy reason (planar Kakeya sets have dimension 2, Davies 1971);
				ruling out every cleverer arrangement is the hard part, and is <i>not</i> what is drawn here.`;
		} else if (params.shape === 'disk') {
			html = `<b>Disk of diameter 1</b>: turn the needle about its midpoint.<br>Area &pi;/4 &asymp; ${fmt(DISK_AREA)}.`;
		} else if (params.shape === 'deltoid') {
			html = `<b>Kakeya's deltoid</b> (1917): three-cusped hypocycloid, rolling radius &frac14;. The needle stays tangent to the
				curve (yellow dot) with both ends on it, and turns 180° as the tangent point goes once round.<br>
				Area &pi;/8 &asymp; ${fmt(DELTOID_AREA)} (polygon: ${fmt(deltoidShoelace)}), half the disk.`;
		} else {
			const trees = treeCount === tree.count ? 'three trees rotated by 60° cover 180°' : 'one tree covers a 60° fan';
			html = `<b>Perron tree</b> (Besicovitch 1928, Perron 1928, Schoenberg 1962): split an equilateral triangle of height 1 into
				2<sup>${params.k}</sup> thin triangles and slide them sideways to overlap (factor &alpha; = ${params.alpha.toFixed(3)});
				${trees}. Sliding never removes a direction, so a unit needle still fits for every direction
				(checked: ${coverage} sampled).<br>
				<b>Area of union: ${fmt(treeArea)}</b> (before sliding ${fmt(startArea)}; disk ${fmt(DISK_AREA)}, deltoid ${fmt(DELTOID_AREA)}).<br>
				The needle turns inside one thin triangle, then <span style="color:#ff9a3c">jumps</span> parallel to itself to the next.
				Such jumps can be made inside extra area as small as we like (Pál joins, not drawn), so the area needed to turn a needle
				has no positive minimum. The decay is slow (&asymp; log k / k), and must be: thickened Kakeya sets keep area &gt;~ 1/log(1/&delta;) (Córdoba).`;
		}
		panel.innerHTML = html;
	}

	// --- Part switching ------------------------------------------------------------

	function applyPart(): void {
		const is3D = params.part === '3D tubes';
		group2D.visible = !is3D;
		group3D.visible = is3D;
		if (is3D) {
			controls.enableRotate = true;
			controls.target.set(-0.25, 0, 0);
			camera.position.set(1.15, 1.0, 1.75);
		} else {
			controls.enableRotate = false;
			controls.target.set(0, 0, 0);
			camera.position.set(0, 0, 2.0);
		}
		camera.up.set(0, 1, 0);
		controls.update();
		applyShape();
	}

	function applyShape(): void {
		disk.visible = params.shape === 'disk';
		deltoid.visible = params.shape === 'deltoid';
		perronMesh.visible = activeOutline.visible = params.shape === 'Perron tree';
		updateText();
	}

	// --- GUI -----------------------------------------------------------------------

	gui.add(params, 'part', ['2D needle', '3D tubes']).onChange(applyPart);

	const folder2D = gui.addFolder('Needle (2D)');
	folder2D.add(params, 'shape', ['disk', 'deltoid', 'Perron tree']).onChange(applyShape);
	folder2D
		.add(params, 'k', 0, MAX_K, 1)
		.name('depth k')
		.onFinishChange(() => {
			params.alpha = autoAlpha(params.k);
			activeIndex = -1;
			rebuildPerron();
			rebuildPrism();
		});
	folder2D
		.add(params, 'alpha', 0.5, 0.99, 0.001)
		.name('overlap α')
		.listen()
		.onChange(() => rebuildPerron(true))
		.onFinishChange(() => {
			rebuildPerron();
			rebuildPrism();
		});
	folder2D.add(params, 'directions', ['180° (3 trees)', '60° (1 tree)']).onChange(() => {
		activeIndex = -1;
		rebuildPerron();
	});
	folder2D
		.add(params, 'slide', 0, 1, 0.01)
		.name('slide (assemble)')
		.onChange(() => rebuildPerron(true))
		.onFinishChange(() => rebuildPerron());

	const anim = gui.addFolder('Animation');
	anim.add(params, 'play');
	anim.add(params, 'speed', 0, 4, 0.05);

	const folder3D = gui.addFolder('Tubes (3D)');
	folder3D.add(params, 'tubes', 50, MAX_TUBES, 10).name('number of tubes').onFinishChange(layoutTubes);
	folder3D.add(params, 'tubeRadius', 0.001, 0.02, 0.001).name('tube radius').onChange(updateTubes);
	folder3D.add(params, 'squeeze', 0, 1, 0.01).name('bush → squeezed').listen().onChange(updateTubes);

	rebuildPerron();
	rebuildPrism();
	applyPart();

	// --- Frame -------------------------------------------------------------------

	let squeezePhase = 0;

	return {
		update(delta) {
			if (params.part === '3D tubes') {
				if (params.play) {
					// Bush → squeezed and back, pausing at both ends
					squeezePhase = (squeezePhase + delta * params.speed * 0.08) % 1;
					const u = squeezePhase < 0.5 ? squeezePhase * 2 : 2 - squeezePhase * 2;
					params.squeeze = Math.min(Math.max((u - 0.15) / 0.7, 0), 1);
					updateTubes();
				}
			} else {
				if (params.play) time += delta * params.speed;
				update2D();
			}
		},
	};
};
