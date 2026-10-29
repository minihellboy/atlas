import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { embed, expi, qmul, windowPoints, zmul, type Z4 } from '../math';
import { C, choice } from './common';
import { tex } from '../../../tex';

const HEIGHT = 470;
const RHO = Math.SQRT2; // the Clifford torus |z₁| = |z₂| = 1 lies on the 3-sphere of radius √2
const LAT_R = 2.2; // lattice window |σ₁|, |σ₂| ≤ 2.2
const PERSP = 5; // 4D perspective distance for the lattice view

interface Elt {
	name: string;
	c: Z4; // numerator in the basis 1, ζ, ζ², ζ³
	D: number; // denominator
	tex: string;
	note: string;
}

// Unit-modulus elements of ℚ(ζ₈), checked: a² + b² + c² + d² = D² and ab + bc + cd − ad = 0
const ELTS: Elt[] = [
	{ name: 'ζ', c: [0, 1, 0, 0], D: 1, tex: 'ζ = e<sup>iπ/4</sup>', note: 'a root of unity: Λ maps onto itself' },
	{ name: '(3+4i)/5', c: [3, 0, 4, 0], D: 5, tex: '(3 + 4ζ²)/5 = (3 + 4i)/5', note: 'from ℚ(i): θ₂ = −θ₁, q_L = 1 (right-isoclinic)' },
	{ name: '(−1+2√−2)/3', c: [-1, 2, 0, 2], D: 3, tex: '(−1 + 2ζ + 2ζ³)/3 = (−1 + 2√−2)/3', note: 'from ℚ(√−2): θ₂ = θ₁, q_R = 1 (left-isoclinic)' },
	{ name: 'product /15', c: [-3, -2, -4, 14], D: 15, tex: '(−3 − 2ζ − 4ζ² + 14ζ³)/15', note: 'the product of the last two: a general double rotation' },
	{ name: '/17', c: [-3, 10, 12, -6], D: 17, tex: '(−3 + 10ζ + 12ζ² − 6ζ³)/17', note: '17 splits into four primes of ℚ(ζ₈); angles unrelated' },
];

// Generators for the cloud of unit-modulus points on the torus
const GENS: [Z4, number][] = [[[-1, 2, 0, 2], 3], [[3, 0, 4, 0], 5], [[15, 0, 8, 0], 17], [[1, 12, 0, 12], 17]];

const angles = (c: Z4, D: number): [number, number] => {
	const e = embed(c[0], c[1], c[2], c[3], 1 / D);
	return [Math.atan2(e[1], e[0]), Math.atan2(e[3], e[2])];
};
const deg = (t: number): string => `${((t * 180) / Math.PI).toFixed(2)}°`;

// Stereographic projection of the 3-sphere of radius √2 from (0, 0, 0, √2);
// (Re z₁, Im z₁) is the horizontal plane, Re z₂ points up
function stereo(v: ArrayLike<number>, out: THREE.Vector3, k = 0.82): THREE.Vector3 {
	const s = (k * RHO) / (RHO - v[3]);
	return out.set(v[0] * s, v[2] * s, -v[1] * s);
}
function persp(v: ArrayLike<number>, out: THREE.Vector3, k = 0.75): THREE.Vector3 {
	const s = (k * PERSP) / (PERSP - v[3]);
	return out.set(v[0] * s, v[2] * s, -v[1] * s);
}

// Figure 3: one number, every embedding. u ∈ ℚ(ζ₈) with |σ₁(u)| = |σ₂(u)| = 1
// acts on ℂ² = ℝ⁴ = ℍ by a double rotation, v ↦ q_L v q_R.
export function fourDFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		`One number, two embeddings, one rotation of ${tex`\R^4`}`,
		`${tex`K = \Q(\zeta_8)`} has two complex embeddings ${tex`\sigma_1, \sigma_2`}, so it sits in ${tex`\C^2 = \R^4`}, which we read as the quaternions ${tex`\H`} via ${tex`(z_1, z_2) \mapsto z_1 + z_2 j`}. A number ${tex`u`} with ${tex`|\sigma_1(u)| = |\sigma_2(u)| = 1`} multiplies the first coordinate by ${tex`e^{i\theta_1}`} and the second by ${tex`e^{i\theta_2}`}: a double rotation. As a quaternion map it is ${tex`v \mapsto q_L\, v\, q_R`} with ${tex`q_L = e^{i(\theta_1+\theta_2)/2}`}, ${tex`q_R = e^{i(\theta_1-\theta_2)/2}`}. <b>Torus view</b>: the points ${tex`\sigma(u)`} of unit-modulus numbers all lie on the Clifford torus ${tex`|z_1| = |z_2| = 1`}, shown by stereographic projection; the white bead runs through the powers ${tex`u, u^2, u^3, \dots`} (a dot at each). <b>Lattice view</b>: the points of ${tex`\mathcal{O}_K = \Z[\zeta_8]`} in a window, in 4D perspective (colour = the fourth coordinate), turned by ${tex`u^t`} for ${tex`t`} from 0 to 1. Each point keeps both ${tex`|z_1|`} and ${tex`|z_2|`}. Only a root of unity maps the lattice to itself; for the others the readout counts, exactly, which points land on lattice points. Drag to turn.`,
	);
	const body = fig.body;
	body.classList.add('ud-3d');
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	body.appendChild(renderer.domElement);
	const panel = document.createElement('div');
	panel.className = 'ud-panel';
	body.appendChild(panel);
	const inset = el('svg', { class: 'ud-inset', viewBox: '0 0 240 128' }, body);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 100);
	camera.position.set(0.5, 4.4, 7.2);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;
	controls.autoRotate = true;
	controls.autoRotateSpeed = 0.5;
	controls.target.set(0.8, -0.1, 0);
	controls.update();
	scene.add(new THREE.AmbientLight('#ffffff', 1.2));
	const sun = new THREE.DirectionalLight('#ffffff', 1.8);
	sun.position.set(3, 6, 4);
	scene.add(sun);

	const tmp = new THREE.Vector3();
	const v4 = [0, 0, 0, 0];
	const torusPoint = (t1: number, t2: number, out: THREE.Vector3): THREE.Vector3 => {
		v4[0] = Math.cos(t1);
		v4[1] = Math.sin(t1);
		v4[2] = Math.cos(t2);
		v4[3] = Math.sin(t2);
		return stereo(v4, out);
	};

	// --- Torus view -------------------------------------------------------------------
	const torusG = new THREE.Group();
	scene.add(torusG);
	{
		const N1 = 96, N2 = 64;
		const pos: number[] = [], idx: number[] = [];
		for (let i = 0; i <= N1; i++)
			for (let j = 0; j <= N2; j++) {
				torusPoint((2 * Math.PI * i) / N1, (2 * Math.PI * j) / N2, tmp);
				pos.push(tmp.x, tmp.y, tmp.z);
			}
		for (let i = 0; i < N1; i++)
			for (let j = 0; j < N2; j++) {
				const a = i * (N2 + 1) + j, b = a + N2 + 1;
				idx.push(a, b, a + 1, b, b + 1, a + 1);
			}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		torusG.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#2d3b5c', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 })));
		// θ₁-circles (σ₁ turns) in yellow, θ₂-circles (σ₂ turns) in blue
		const ring = (f: (s: number) => [number, number], color: string): void => {
			const pts: THREE.Vector3[] = [];
			for (let s = 0; s <= 128; s++) {
				const [a, b] = f((2 * Math.PI * s) / 128);
				pts.push(torusPoint(a, b, new THREE.Vector3()));
			}
			torusG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.22 })));
		};
		for (let k = 0; k < 12; k++) ring((s) => [s, (2 * Math.PI * k) / 12], C.accent);
		for (let k = 0; k < 12; k++) ring((s) => [(2 * Math.PI * k) / 12, s], C.blue);

		// The cloud: ζ^j g₁^a g₂^b g₃^c g₄^d for |a|, |b|, |c|, |d| ≤ 2, as angle pairs
		const ga = GENS.map(([c, D]) => angles(c, D));
		const cloud: number[] = [];
		for (let j = 0; j < 8; j++)
			for (let a = -2; a <= 2; a++)
				for (let b = -2; b <= 2; b++)
					for (let c = -2; c <= 2; c++)
						for (let d = -2; d <= 2; d++) {
							const n = [a, b, c, d];
							let t1 = (j * Math.PI) / 4, t2 = (3 * j * Math.PI) / 4;
							n.forEach((e, i) => {
								t1 += e * ga[i][0];
								t2 += e * ga[i][1];
							});
							torusPoint(t1, t2, tmp);
							cloud.push(tmp.x, tmp.y, tmp.z);
						}
		const cg = new THREE.BufferGeometry();
		cg.setAttribute('position', new THREE.Float32BufferAttribute(cloud, 3));
		torusG.add(new THREE.Points(cg, new THREE.PointsMaterial({ color: '#8da2c8', size: 0.035, transparent: true, opacity: 0.6 })));
	}
	const bead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#777777' }));
	torusG.add(bead);
	const TRAIL = 1400;
	const trailGeo = new THREE.BufferGeometry();
	trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
	torusG.add(new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#ffffff' })));
	const POW = 16;
	const powGeo = new THREE.SphereGeometry(0.07, 14, 10);
	const powMat = new THREE.MeshStandardMaterial({ color: C.accent, emissive: '#6a4a10' });
	const powers = Array.from({ length: POW }, () => {
		const m = new THREE.Mesh(powGeo, powMat);
		torusG.add(m);
		return m;
	});

	// --- Lattice view -----------------------------------------------------------------
	const latG = new THREE.Group();
	scene.add(latG);
	const lat = windowPoints(1, LAT_R, LAT_R);
	const nLat = lat.length / 4;
	const base: number[][] = [];
	for (let i = 0; i < nLat; i++) base.push(embed(lat[4 * i], lat[4 * i + 1], lat[4 * i + 2], lat[4 * i + 3]));
	const ghostGeo = new THREE.BufferGeometry();
	const ghostPos = new Float32Array(nLat * 3);
	base.forEach((v, i) => persp(v, tmp).toArray(ghostPos, 3 * i));
	ghostGeo.setAttribute('position', new THREE.BufferAttribute(ghostPos, 3));
	latG.add(new THREE.Points(ghostGeo, new THREE.PointsMaterial({ color: '#5c5c6c', size: 0.09 })));
	const moveGeo = new THREE.BufferGeometry();
	moveGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nLat * 3), 3));
	moveGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nLat * 3), 3));
	latG.add(new THREE.Points(moveGeo, new THREE.PointsMaterial({ size: 0.13, vertexColors: true })));
	const PATH = 40;
	const pathGeo = new THREE.BufferGeometry();
	pathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nLat * PATH * 2 * 3), 3));
	latG.add(new THREE.LineSegments(pathGeo, new THREE.LineBasicMaterial({ color: '#6fb3f2', transparent: true, opacity: 0.3 })));
	const origin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
	latG.add(origin);
	const col = new THREE.Color();

	// --- Inset: the two complex planes ------------------------------------------------------
	const IC = [{ cx: 58, name: 'σ₁ plane' }, { cx: 182, name: 'σ₂ plane' }];
	const insetDots = IC.map(({ cx, name }) => {
		el('circle', { cx, cy: 62, r: 40, fill: 'none', stroke: '#3a3a48' }, inset);
		el('line', { x1: cx - 46, x2: cx + 46, y1: 62, y2: 62, stroke: '#23232d' }, inset);
		el('line', { x1: cx, x2: cx, y1: 16, y2: 108, stroke: '#23232d' }, inset);
		const t = el('text', { x: cx, y: 124, 'text-anchor': 'middle', 'font-size': 11, fill: '#8a8a9a', 'font-family': 'ui-monospace, monospace' }, inset);
		t.textContent = name;
		const arc = el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 2 }, inset);
		const ray = el('line', { x1: cx, y1: 62, stroke: '#ffffff', 'stroke-opacity': 0.5 }, inset);
		const dot = el('circle', { r: 4.5, fill: '#ffffff' }, inset);
		return { cx, arc, ray, dot };
	});

	// --- State ---------------------------------------------------------------------------
	let elt = ELTS[1], mode: 'torus' | 'lattice' = 'torus', playing = true, speed = 1;
	let th1 = 0, th2 = 0, al = 0, be = 0, clock = 0, landed = 0;

	function setElt(e: Elt): void {
		elt = e;
		[th1, th2] = angles(e.c, e.D);
		al = (th1 + th2) / 2;
		be = (th1 - th2) / 2;
		clock = 0;
		// Exactly which lattice points land on lattice points: c·x ≡ 0 mod D
		landed = 0;
		for (let i = 0; i < nLat; i++) if (zmul(e.c, lat.subarray(4 * i, 4 * i + 4)).every((v) => v % e.D === 0)) landed++;
		// Paths of the lattice points under u^t, t ∈ [0, 1]
		const P = pathGeo.attributes.position as THREE.BufferAttribute;
		const a = new THREE.Vector3(), b = new THREE.Vector3();
		const w: number[] = [0, 0, 0, 0], ql: number[] = [0, 0, 0, 0];
		for (let i = 0; i < nLat; i++)
			for (let s = 0; s < PATH; s++) {
				persp(qmul(qmul(expi((al * s) / PATH), base[i], ql), expi((be * s) / PATH), w), a);
				persp(qmul(qmul(expi((al * (s + 1)) / PATH), base[i], ql), expi((be * (s + 1)) / PATH), w), b);
				a.toArray(P.array as Float32Array, 3 * (2 * (i * PATH + s)));
				b.toArray(P.array as Float32Array, 3 * (2 * (i * PATH + s) + 1));
			}
		P.needsUpdate = true;
		for (let n = 0; n < POW; n++) torusPoint(n * th1, n * th2, powers[n].position);
		trailGeo.setDrawRange(0, 0);
	}

	function setMode(m: 'torus' | 'lattice'): void {
		mode = m;
		torusG.visible = m === 'torus';
		latG.visible = m === 'lattice';
		clock = 0;
		trailGeo.setDrawRange(0, 0);
	}

	const fq = (t: number): string => `${Math.cos(t).toFixed(3)} ${Math.sin(t) < 0 ? '−' : '+'} ${Math.abs(Math.sin(t)).toFixed(3)}i`;
	function updatePanel(t: number): void {
		const e1 = embed(elt.c[0], elt.c[1], elt.c[2], elt.c[3], 1 / elt.D);
		panel.innerHTML = `<div><b>u</b> = ${elt.tex}</div>
			<div><b>σ₁(u)</b> = e<sup>iθ₁</sup>, θ₁ = ${deg(th1)}, |σ₁(u)| = ${Math.hypot(e1[0], e1[1]).toFixed(12)}</div>
			<div><b>σ₂(u)</b> = e<sup>iθ₂</sup>, θ₂ = ${deg(th2)}, |σ₂(u)| = ${Math.hypot(e1[2], e1[3]).toFixed(12)}</div>
			<div class="sep"></div>
			<div><b>q_L</b> = e<sup>i(θ₁+θ₂)/2</sup> = ${fq(al)}</div>
			<div><b>q_R</b> = e<sup>i(θ₁−θ₂)/2</sup> = ${fq(be)}</div>
			<div>v ↦ q_L v q_R on ℍ = ℂ ⊕ ℂj</div>
			<div class="dim">${elt.note}</div>
			${mode === 'lattice' ? `<div class="sep"></div><div>t = ${t.toFixed(2)} · ${nLat} points of ℤ[ζ₈] in the window</div><div>at t = 1: ${landed} of ${nLat} land on lattice points</div>` : `<div class="sep"></div><div>bead at u<sup>${t.toFixed(2)}</sup> · dots: u⁰ … u<sup>${POW - 1}</sup></div>`}`;
	}

	function updateInset(t: number): void {
		insetDots.forEach(({ cx, arc, ray, dot }, k) => {
			const th = (k === 0 ? th1 : th2) * t;
			const x = cx + 40 * Math.cos(th), y = 62 - 40 * Math.sin(th);
			dot.setAttribute('cx', String(x));
			dot.setAttribute('cy', String(y));
			ray.setAttribute('x2', String(x));
			ray.setAttribute('y2', String(y));
			const ft = mode === 'torus' ? t - Math.floor(t) : t;
			const a0 = (k === 0 ? th1 : th2) * (t - ft);
			const pts: string[] = [];
			for (let s = 0; s <= 30; s++) {
				const tt = a0 + ((k === 0 ? th1 : th2) * ft * s) / 30;
				pts.push(`${s ? 'L' : 'M'}${(cx + 46 * Math.cos(tt)).toFixed(1)} ${(62 - 46 * Math.sin(tt)).toFixed(1)}`);
			}
			arc.setAttribute('d', pts.join(''));
		});
	}

	function resize(): void {
		const w = Math.max(320, body.clientWidth - 36);
		renderer.setSize(w, HEIGHT);
		camera.aspect = w / HEIGHT;
		camera.updateProjectionMatrix();
	}
	new ResizeObserver(resize).observe(body);
	resize();

	choice(fig.controls, [['Clifford torus', 'torus'], ['Lattice ℤ[ζ₈]', 'lattice']] as [string, 'torus' | 'lattice'][], mode, setMode);
	choice(fig.controls, ELTS.map((e) => [`u = ${e.name}`, e] as [string, Elt]), elt, setElt);
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	slider(fig.controls, 'speed', { min: 0.25, max: 3, step: 0.25, value: speed, format: (x) => `${x}×` }, (x) => (speed = x));
	spacer(fig.controls);
	const status = readout(fig.controls);

	setElt(elt);
	setMode(mode);

	const q1: number[] = [0, 0, 0, 0], q2: number[] = [0, 0, 0, 0];
	whenVisible(renderer.domElement, (_t, dt) => {
		if (playing) clock += dt * speed * (mode === 'torus' ? 0.45 : 0.4);
		let t: number;
		if (mode === 'torus') {
			if (clock > POW - 1) {
				clock = 0;
				trailGeo.setDrawRange(0, 0);
			}
			t = clock;
			torusPoint(th1 * t, th2 * t, bead.position);
			// trail: the path u^s, s ∈ [0, t]
			const n = Math.min(TRAIL, Math.ceil(t * 80) + 1);
			const P = trailGeo.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < n; i++) torusPoint((th1 * t * i) / (n - 1 || 1), (th2 * t * i) / (n - 1 || 1), tmp).toArray(P.array as Float32Array, 3 * i);
			P.needsUpdate = true;
			trailGeo.setDrawRange(0, n);
			powers.forEach((m, k) => (m.visible = k <= t));
		} else {
			const cyc = clock % 1.6; // 1 to turn, 0.6 to hold
			t = Math.min(1, cyc);
			const s = t * t * (3 - 2 * t);
			const P = moveGeo.attributes.position as THREE.BufferAttribute, Cl = moveGeo.attributes.color as THREE.BufferAttribute;
			const ql = expi(al * s), qr = expi(be * s);
			for (let i = 0; i < nLat; i++) {
				const w = qmul(qmul(ql, base[i], q1), qr, q2);
				persp(w, tmp).toArray(P.array as Float32Array, 3 * i);
				col.setHSL(0.6 - 0.12 * (w[3] / LAT_R), 0.75, 0.62 + 0.12 * (w[3] / LAT_R));
				col.toArray(Cl.array as Float32Array, 3 * i);
			}
			P.needsUpdate = true;
			Cl.needsUpdate = true;
			t = s;
		}
		controls.update();
		renderer.render(scene, camera);
		updatePanel(t);
		updateInset(t);
		status.textContent = `θ₁ = ${deg(th1)}, θ₂ = ${deg(th2)} · q_L angle ${deg(al)}, q_R angle ${deg(be)}`;
	});
}
