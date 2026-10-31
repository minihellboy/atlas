import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';
import {
	add,
	baseToSlope,
	cliffordFields,
	coords,
	discCertificate,
	drifts,
	exactDefects,
	fieldsDefect,
	fibrePoint,
	frameDefect,
	gaussLinking,
	gramSchmidt,
	hopf,
	inv,
	mul,
	NAMES,
	norm,
	orthogonalUnit,
	principal,
	radonHurwitz,
	randomInt,
	randomUnit,
	rng,
	scale,
	sigmaSlope,
	sliceBasis,
	split,
	sub,
	subalgebraBasis,
	unit,
	type V3,
	type Vec,
} from './hopf8/octo';

// Hopf fibrations S^{d−1} → S^{2d−1} → S^d for K = ℂ, ℍ, 𝕆 (d = 2, 4, 8),
// h(a, b) = (2 ā b, |a|² − |b|²). The fibre over a point is the line
// {(α, α s)} of slope s = a⁻¹ b, a great (d−1)-sphere. A 3-sphere cannot show
// a 7-sphere, so the picture is a slice: for W = ℂ_K ⊕ ℂ_K p ⊂ K², the fibres
// over the 2-sphere Σ = ℂ_K p ∪ {∞} ⊂ S^d meet S(W) in great circles, which
// are drawn exactly (stereographic projection of S(W)), and no other fibre
// meets S(W). For one highlighted fibre the great circle nearest to S(W)
// (spanned by the first two principal vectors) is drawn, radially projected
// onto S(W) and dimmed by its distance; tilting its base point off Σ makes
// the fibre leave the slice.

const FAR = 60;
const DEG = Math.PI / 180;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => String(n).replace(/\d/g, (c) => SUP[+c]);
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub_ = (n: number): string => String(n).replace(/\d/g, (c) => SUB[+c]);
const e = (x: number): string => (x < 1e-300 ? '0' : x >= 1e-3 ? x.toPrecision(3) : x.toExponential(0).replace('-', '−'));
const f3 = (x: number): string => (Math.abs(x) < 5e-13 ? '0' : x.toFixed(3)).replace('-', '−');
const ivec = (v: Vec): string => `(${v.map((x) => String(x).replace('-', '−')).join(', ')})`;

const ALGEBRAS: Record<string, number> = {
	'ℂ: S¹ → S³ → S²': 2,
	'ℍ: S³ → S⁷ → S⁴': 4,
	'𝕆: S⁷ → S¹⁵ → S⁸': 8,
};

// Stereographic projection of a unit 4-vector c (in the slice basis) from
// c = (1, 0, 0, 0), which lies on the fibre over the north pole of Σ; that
// fibre becomes the vertical axis
function project(c0: number, c1: number, c2: number, c3: number, out: THREE.Vector3): boolean {
	const d = 1 - c0;
	if (d < 1e-6) return false;
	out.set(c2 / d, c3 / d, c1 / d);
	return out.lengthSq() < FAR * FAR;
}

// --- Fat line batch over S³ -----------------------------------------------------------------

// Closed polylines given by unit 4-vectors and per-point colours; every
// frame the points are rotated in S³ (q ↦ L q R) and projected
class Batch {
	readonly mesh: LineSegments2;
	private pts: Float32Array = new Float32Array(0); // 4 per point: (c0, c1, c2, c3)
	private proj = new Float32Array(0);
	private valid = new Uint8Array(0);
	private segs = new Float32Array(0);
	private lines = 0;
	private per = 0;

	constructor(material: LineMaterial) {
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
		this.mesh.frustumCulled = false;
	}

	set(lines: number, per: number, pts: Float32Array, colors: Float32Array): void {
		this.lines = lines;
		this.per = per;
		this.pts = pts;
		this.proj = new Float32Array(lines * per * 3);
		this.valid = new Uint8Array(lines * per);
		this.segs = new Float32Array(lines * per * 6);
		const col = new Float32Array(lines * per * 6);
		for (let l = 0; l < lines; l++)
			for (let k = 0; k < per; k++) {
				const a = l * per + k, b = l * per + ((k + 1) % per);
				col.set(colors.subarray(a * 3, a * 3 + 3), a * 6);
				col.set(colors.subarray(b * 3, b * 3 + 3), a * 6 + 3);
			}
		this.mesh.geometry.dispose();
		const g = new LineSegmentsGeometry();
		g.setPositions(this.segs);
		g.setColors(col);
		this.mesh.geometry = g;
	}

	update(L: THREE.Quaternion, R: THREE.Quaternion): void {
		const { pts, proj, valid, segs, lines, per } = this;
		const v = _v;
		for (let i = 0; i < lines * per; i++) {
			// q = (x, y, z, w) = (c1, c2, c3, c0); rotate as L q R
			const q = rot(L, R, pts[4 * i + 1], pts[4 * i + 2], pts[4 * i + 3], pts[4 * i]);
			valid[i] = project(q[3], q[0], q[1], q[2], v) ? 1 : 0;
			proj[3 * i] = v.x;
			proj[3 * i + 1] = v.y;
			proj[3 * i + 2] = v.z;
		}
		for (let l = 0; l < lines; l++) {
			const first = l * per;
			let fallback = first;
			for (let k = first; k < first + per; k++)
				if (valid[k]) {
					fallback = k;
					break;
				}
			for (let k = 0; k < per; k++) {
				let a = first + k, b = first + ((k + 1) % per);
				if (!valid[a] || !valid[b]) a = b = valid[a] ? a : valid[b] ? b : fallback;
				segs.set(proj.subarray(3 * a, 3 * a + 3), (first + k) * 6);
				segs.set(proj.subarray(3 * b, 3 * b + 3), (first + k) * 6 + 3);
			}
		}
		const start = this.mesh.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
		if (start) start.data.needsUpdate = true;
	}
}

const _v = new THREE.Vector3();
const _q = [0, 0, 0, 0];
// L · (x, y, z, w) · R as quaternions in three.js order
function rot(L: THREE.Quaternion, R: THREE.Quaternion, x: number, y: number, z: number, w: number): number[] {
	const ax = L.w * x + L.x * w + L.y * z - L.z * y;
	const ay = L.w * y - L.x * z + L.y * w + L.z * x;
	const az = L.w * z + L.x * y - L.y * x + L.z * w;
	const aw = L.w * w - L.x * x - L.y * y - L.z * z;
	_q[0] = aw * R.x + ax * R.w + ay * R.z - az * R.y;
	_q[1] = aw * R.y - ax * R.z + ay * R.w + az * R.x;
	_q[2] = aw * R.z + ax * R.y - ay * R.x + az * R.w;
	_q[3] = aw * R.w - ax * R.x - ay * R.y - az * R.z;
	return _q;
}

// --- Demo -----------------------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(0, 7, 6.5);
	scene.background = new THREE.Color(0x0b0b10);
	const narrow = innerWidth < 700;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (narrow) camera.position.multiplyScalar(1.7);

	const params = {
		algebra: '𝕆: S⁷ → S¹⁵ → S⁸',
		preset: 'nested tori',
		rings: 4,
		perRing: 20,
		linewidth: 2,
		opacity: 0.55,
		psi: 30, // slope plane P = ℂ_{e₁} p, p = cos ψ + sin ψ e₂
		highlight: true,
		hlLat: -35,
		hlLon: 250,
		chi: 0,
		sweep: !reduced,
		rotate4D: false,
		angle: 0,
		panel: narrow ? 'none' : 'octonionic lines',
		theta: 60,
		wAngle: 90,
		seed: 1,
		fieldSeed: 1,
	};
	const dim = (): number => ALGEBRAS[params.algebra];

	const world = new THREE.Group();
	world.rotation.x = -Math.PI / 2;
	scene.add(world);
	const fiberMat = new LineMaterial({ vertexColors: true, linewidth: params.linewidth, transparent: true, opacity: params.opacity, depthWrite: false });
	const fibres = new Batch(fiberMat);
	const hlMat = new LineMaterial({ vertexColors: true, linewidth: 3.5 });
	const hl = new Batch(hlMat);
	world.add(fibres.mesh, hl.mesh);

	// --- Base inset: Σ ≅ S² inside S^d ----------------------------------------------------------

	const baseScene = new THREE.Scene();
	baseScene.background = new THREE.Color(0x18181f);
	const baseCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
	const baseGroup = new THREE.Group();
	baseGroup.rotation.x = -Math.PI / 2;
	baseScene.add(baseGroup);
	baseGroup.add(
		new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0x24242e })),
		new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.002, 24, 12)), new THREE.LineBasicMaterial({ color: 0x3a3a48 })),
	);
	const dotGeo = new THREE.SphereGeometry(0.04, 12, 8);
	let dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial(), 1);
	baseGroup.add(dots);
	const hlDot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const hlRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const refDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf2c14e }));
	baseGroup.add(hlDot, hlRing, refDot);

	// --- Overlays ----------------------------------------------------------------------------------

	const css = document.createElement('style');
	css.textContent = `
		.h8-cap{position:absolute;bottom:14px;right:16px;max-width:min(600px,62vw);text-align:right;pointer-events:none;color:#ddd;text-shadow:0 1px 3px #000;font:12px/1.55 ui-monospace,monospace}
		.h8-panel{box-sizing:border-box;position:absolute;left:12px;top:74px;width:min(430px,calc(100vw - 24px));max-height:calc(100vh - 74px - 34vh);overflow:auto;padding:10px 12px;background:rgba(11,11,15,0.88);border:1px solid #23232d;border-radius:6px;font:12px/1.5 ui-monospace,monospace;color:#c8c8d4}
		.h8-panel h4{margin:0 0 4px;color:#f2c14e;font-size:12px;font-weight:600}
		.h8-panel p{margin:4px 0}
		.h8-panel a{color:#6fb3f2}
		.h8-panel .dim{color:#7a7a8a}
		.h8-panel table{border-collapse:collapse;margin-top:4px}
		.h8-panel td{padding:0 7px 0 0;white-space:nowrap}
		.h8-panel canvas{display:block;width:100%;height:130px;margin:6px 0 2px}
		.h8-inset{position:absolute;pointer-events:none;color:#9a9aaa;font:11px ui-monospace,monospace;text-shadow:0 1px 2px #000}
		@media (max-width:700px){.h8-cap{font-size:10px;line-height:1.45;max-width:calc(100vw - 40px);right:12px;bottom:10px;padding:6px 8px;background:rgba(11,11,15,0.78);border-radius:6px}.h8-panel{top:96px;font-size:11px}}
	`;
	document.head.appendChild(css);
	const caption = document.createElement('div');
	caption.className = 'h8-cap';
	const panel = document.createElement('div');
	panel.className = 'h8-panel';
	const insetLabel = document.createElement('div');
	insetLabel.className = 'h8-inset';
	document.body.append(caption, panel, insetLabel);

	// --- Geometry of the slice ------------------------------------------------------------------

	let W: Vec[] = [];
	let p: Vec = [];
	let eOut: Vec | null = null; // a direction of K orthogonal to P, for leaving Σ
	const K = 1;
	const SEG = 128;
	let maxOff = 0;
	let hopfErr = 0;
	let basePts: { xyz: V3; color: THREE.Color }[] = [];

	function sliceSetup(): void {
		const d = dim();
		p = d === 2 ? [1, 0] : add(scale(Math.cos(params.psi * DEG), unit(d, 0)), scale(Math.sin(params.psi * DEG), unit(d, 2)));
		W = sliceBasis(d, K, p);
		eOut = d === 2 ? null : orthogonalUnit(gramSchmidt([p, mul(unit(d, K), p)]), d);
		// |h| = 1 on random points of S^{2d−1}
		const r = rng(7);
		hopfErr = 0;
		for (let t = 0; t < 500; t++) {
			const [a, b] = split(randomUnit(2 * d, r));
			hopfErr = Math.max(hopfErr, Math.abs(norm(hopf(a, b)) - 1));
		}
	}

	const circleAlpha = (d: number, j: number, ph: number): Vec => add(scale(Math.cos(ph), unit(d, 0)), scale(Math.sin(ph), unit(d, j)));

	// The slice circle of the fibre over (X, Y, Z) ∈ Σ, in slice coordinates
	function sliceCircle(xyz: V3, out: Float32Array, offset: number): void {
		const d = dim();
		const s = sigmaSlope(xyz[0], xyz[1], xyz[2], K, p);
		for (let k = 0; k < SEG; k++) {
			const { c, off } = coords(W, fibrePoint(s, circleAlpha(d, K, (2 * Math.PI * k) / SEG)));
			maxOff = Math.max(maxOff, off);
			out.set(c, offset + 4 * k);
		}
	}

	function presetPoints(): { xyz: V3; color: THREE.Color }[] {
		const pts: { xyz: V3; color: THREE.Color }[] = [];
		const addPt = (latDeg: number, lon: number): void => {
			const lat = latDeg * DEG;
			const hue = (((lon / (2 * Math.PI)) % 1) + 1) % 1;
			pts.push({
				xyz: [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)],
				color: new THREE.Color().setHSL(hue, 0.75, 0.32 + 0.3 * ((latDeg + 90) / 180)),
			});
		};
		if (params.preset === 'single torus') for (let i = 0; i < params.perRing; i++) addPt(-30, (2 * Math.PI * i) / params.perRing);
		else if (params.preset === 'nested tori')
			for (let r = 0; r < params.rings; r++) {
				const lat = -80 + (100 * (r + 0.5)) / params.rings;
				for (let i = 0; i < params.perRing; i++) addPt(lat, (2 * Math.PI * i) / params.perRing + r * 0.3);
			}
		else if (params.preset === 'meridian') for (let i = 0; i < params.perRing; i++) addPt(-88 + (150 * i) / (params.perRing - 1), 0);
		else {
			const n = params.rings * params.perRing, golden = Math.PI * (3 - Math.sqrt(5));
			for (let i = 0; i < n; i++) {
				const z = -1 + (2 * (i + 0.5)) / n;
				if (z > 0.6) continue; // northern fibres are huge circles through the far region
				addPt(Math.asin(z) / DEG, i * golden);
			}
		}
		return pts;
	}

	function rebuildFibres(): void {
		sliceSetup();
		basePts = presetPoints();
		maxOff = 0;
		const n = basePts.length;
		const pts = new Float32Array(n * SEG * 4);
		const cols = new Float32Array(n * SEG * 3);
		basePts.forEach((b, i) => {
			sliceCircle(b.xyz, pts, i * SEG * 4);
			for (let k = 0; k < SEG; k++) cols.set([b.color.r, b.color.g, b.color.b], (i * SEG + k) * 3);
		});
		fibres.set(n, SEG, pts, cols);

		baseGroup.remove(dots);
		dots.dispose();
		dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial(), Math.max(n, 1));
		dots.count = n;
		const m4 = new THREE.Matrix4();
		basePts.forEach((b, i) => {
			dots.setMatrixAt(i, m4.makeTranslation(b.xyz[0], b.xyz[1], b.xyz[2]));
			dots.setColorAt(i, b.color);
		});
		baseGroup.add(dots);
		rebuildHighlight();
	}

	// --- Highlighted fibre ----------------------------------------------------------------------

	let hlReadout = '';

	function hlXYZ(): V3 {
		const lat = params.hlLat * DEG, lon = params.hlLon * DEG;
		return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
	}

	function rebuildHighlight(): void {
		const d = dim();
		const xyz = hlXYZ();
		const chi = d === 2 ? 0 : params.chi * DEG;
		// The base point: cos χ · (point of Σ) + sin χ · (e_out, 0), on S^d
		const sigmaPart = [...add(scale(xyz[0], p), scale(xyz[1], mul(unit(d, K), p))), xyz[2]];
		const H = eOut ? add(scale(Math.cos(chi), sigmaPart), scale(Math.sin(chi), [...eOut, 0])) : sigmaPart;
		const s = baseToSlope(H);

		hlDot.position.set(xyz[0], xyz[1], xyz[2]).multiplyScalar(1.01);
		hlDot.scale.setScalar(Math.max(0.15, Math.cos(chi)));
		hlRing.position.copy(hlDot.position);
		hlRing.lookAt(hlDot.position.clone().multiplyScalar(2));
		hlRing.visible = chi > 0.5 * DEG;

		// The great circle of F_s nearest to S(W), radially projected onto S(W)
		// and dimmed by its distance: at χ = 0 it is F_s ∩ S(W) itself
		hl.mesh.visible = params.highlight;
		const pr = principal(s, W);
		const pts = new Float32Array(2 * SEG * 4);
		const cols = new Float32Array(2 * SEG * 3);
		const col = new THREE.Color();
		for (let k = 0; k < SEG; k++) {
			const ph = (2 * Math.PI * k) / SEG;
			const { c } = coords(W, add(scale(Math.cos(ph), pr.u), scale(Math.sin(ph), pr.v)));
			const r = norm(c);
			pts.set(r < 1e-6 ? [1, 0, 0, 0] : scale(1 / r, c), 4 * k);
			col.setRGB(1, 1, 1).multiplyScalar(0.12 + 0.88 * r ** 3);
			cols.set([col.r, col.g, col.b], 3 * k);
		}
		// A second fibre over Σ, gold, to link with: latitude −60°, opposite longitude
		const refLon = Math.atan2(xyz[1], xyz[0]) + Math.PI;
		const ref: V3 = [Math.cos(60 * DEG) * Math.cos(refLon), Math.cos(60 * DEG) * Math.sin(refLon), -Math.sin(60 * DEG)];
		sliceCircle(ref, pts, 4 * SEG);
		refDot.position.set(ref[0], ref[1], ref[2]).multiplyScalar(1.01);
		refDot.visible = params.highlight;
		const gold = new THREE.Color(0xf2c14e);
		for (let k = 0; k < SEG; k++) cols.set([gold.r, gold.g, gold.b], 3 * (SEG + k));
		hl.set(2, SEG, pts, cols);

		// Readouts: principal angles to W, the disc certificate, Gauss linking in the slice
		const cos = pr.cos;
		const meets = Math.abs(cos[0] - 1) < 1e-9 && Math.abs(cos[1] - 1) < 1e-9;
		const curve = (q: V3): V3[] => {
			const buf = new Float32Array(SEG * 4);
			sliceCircle(q, buf, 0);
			const out: V3[] = [];
			const v = new THREE.Vector3();
			for (let k = 0; k < SEG; k++) {
				project(buf[4 * k], buf[4 * k + 1], buf[4 * k + 2], buf[4 * k + 3], v);
				out.push([v.x, v.y, v.z]);
			}
			return out;
		};
		const lk = gaussLinking(curve(xyz), curve(ref));
		const cert = s && norm(s) > 1e-9 ? discCertificate(s) : null;
		hlReadout =
			(d === 2
				? `<span style="color:#fff">white</span>: the fibre over the highlighted point, a circle in S³<br>`
				: `<span style="color:#fff">highlight</span>: base point ${params.chi.toFixed(0)}° off Σ · principal cosines of F<sub>s</sub> to W: (${cos.map(f3).join(', ')})<br>` +
					(meets
						? `F<sub>s</sub> ∩ S(W) is the <span style="color:#fff">white</span> great circle; the rest of F<sub>s</sub> ≅ S${sup(d - 1)} is orthogonal to W (cosines 0)<br>`
						: `<span style="color:#f07a6e">F<sub>s</sub> misses S(W)</span>: its nearest great circle is ${(Math.acos(Math.min(1, cos[0])) / DEG).toFixed(1)}° away, drawn radially projected and dimmed<br>`)) +
			`linking in the slice: Gauss integral of the circle over the highlighted point of Σ${d === 2 ? '' : ' (white at χ = 0)'} and the <span style="color:#f2c14e">gold</span> one = <b>${lk.toFixed(4)}</b>` +
			(cert
				? `<br>whole fibres: F<sub>s</sub> meets the ${d}-disc spanning F₀ = {(α, 0)} in one point, |det| = ${e(Math.abs(cert.ndet))} ≠ 0 (transverse) ⇒ lk(F₀, F<sub>s</sub>) = ±1, the Hopf invariant`
				: '');
		drawCaption();
	}

	// --- Caption ---------------------------------------------------------------------------------

	function drawCaption(): void {
		const d = dim();
		const nm = NAMES[d];
		const head =
			`<b style="color:#f2c14e">${nm}</b>: (a, b) ↦ (2 ā b, |a|² − |b|²) sends S${sup(2 * d - 1)} ⊂ ${nm}² onto S${sup(d)} · 500 random points: max ||h| − 1| = ${e(hopfErr)}<br>` +
			(d === 2
				? `W = ℂ², so the slice is all of S³: every fibre is drawn (${basePts.length} circles), stereographic from (1, 0)<br>`
				: `slice S(W), W = ℂ<sub>e₁</sub> ⊕ ℂ<sub>e₁</sub>p, p = cos ψ + sin ψ e₂: the ${basePts.length} fibres over Σ = ℂ<sub>e₁</sub>p ∪ ∞ meet it in the circles shown, off W by ≤ ${e(maxOff)}<br>`);
		const what =
			d === 2
				? `<span style="color:#888">S³ is drawn faithfully; inset: the base S² with the chosen points.</span>`
				: `<span style="color:#888">Drawn: S(W) ≅ S³ stereographically, where the fibration is the complex one; for the highlighted fibre, its great circle nearest to S(W), radially projected onto S(W). Inset: Σ ≅ S² ⊂ S${sup(d)}.</span>`;
		caption.innerHTML = head + (params.highlight ? hlReadout + '<br>' : '') + what;
	}

	// --- Side panels ----------------------------------------------------------------------------

	let plotCanvas: HTMLCanvasElement | null = null;

	function octonionPanel(): void {
		const d = dim();
		const nm = NAMES[d];
		const r = rng(1000 + params.seed);
		const [a, b] = split(randomUnit(2 * d, r));
		const sub4 = subalgebraBasis(a, b);
		const wIn = sub4.length > 1 ? sub4[1] : unit(d, 1);
		const wOut = d === 8 ? orthogonalUnit(sub4, d) : d === 4 ? orthogonalUnit(gramSchmidt([unit(d, 0), wIn]), d) : null;
		const t = params.wAngle * DEG;
		const w = wOut ? add(scale(Math.cos(t), wIn), scale(Math.sin(t), wOut)) : wIn;
		const u = (th: number): Vec => add(scale(Math.cos(th), unit(d, 0)), scale(Math.sin(th), w));
		const N = 181;
		const naive: number[] = [], line: number[] = [];
		for (let i = 0; i < N; i++) {
			const dr = drifts(a, b, u((2 * Math.PI * i) / (N - 1)));
			naive.push(dr.naive);
			line.push(dr.line);
		}
		const th = params.theta * DEG;
		const here = drifts(a, b, u(th));
		const s = mul(inv(a), b);
		const ua = mul(u(th), a), ub = mul(u(th), b);
		const gap = norm(sub(ub, mul(ua, s)));
		// exact integers
		const ri = rng(77 + params.seed);
		let A: Vec, B: Vec, U: Vec, ex: { naive: Vec; line: Vec };
		do {
			A = randomInt(d, ri, 1);
			B = randomInt(d, ri, 1);
			U = randomInt(d, ri, 1);
			ex = exactDefects(A, B, U);
		} while (norm(A) === 0 || (d === 8 && ex.naive.every((x) => x === 0)));
		const maxN = Math.max(...naive), maxL = Math.max(...line);
		panel.innerHTML =
			`<h4>Which ${d - 1}-sphere is the fibre?</h4>` +
			`<p>In ℍ the fibre through (a, b) is the orbit {(u a, u b) : |u| = 1}. In 𝕆 that orbit is still a great 7-sphere, but h is not constant on it: h(ua, ub) = (2 (ā ū)(u b), …) and (ā ū)(u b) ≠ ā b once u, a, b fail to associate. The fibre is the octonionic line {(α, α s)}, s = a⁻¹b: h(α, α s) = |α|²(2s, 1 − |s|²) because ᾱ(α s) = |α|² s (alternativity). ` +
			`See <a href="https://arxiv.org/abs/math/0105155v4" target="_blank" rel="noopener">Baez, <i>The Octonions</i></a>, §3.1, where the line through (x, y) is {(α, α x⁻¹y)}, not {(αx, αy)}.</p>` +
			(d === 8
				? `<p class="dim">Random unit (a, b) ∈ 𝕆²; u(θ) = cos θ + sin θ·w, w at ${params.wAngle}° from the subalgebra generated by a and b (associative by Artin's theorem, a copy of ℍ). At 0° the orbit stays in the fibre.</p>`
				: `<p class="dim">Random unit (a, b) ∈ ${nm}²; u(θ) = cos θ + sin θ·w. ${nm} is associative, so (ā ū)(u b) = ā (ū u) b = ā b: the orbit is the fibre for every u and both curves are 0. Switch to 𝕆 to see the drift.</p>`) +
			`<canvas></canvas>` +
			`<p><span style="color:#f07a6e">|h(ua, ub) − h(a, b)|</span> max ${e(maxN)} · <span style="color:#5fd3a6">|h(ua, (ua)s) − h(a, b)|</span> max ${e(maxL)}<br>` +
			`at θ = ${params.theta}°: drift ${e(here.naive)}, line ${e(here.line)}, |ub − (ua)s| = ${e(gap)}</p>` +
			`<p>Exactly, in integers: a = ${ivec(A)}, b = ${ivec(B)}, u = ${ivec(U)}<br>` +
			`h(ua, ub) − |u|²h(a, b) = <span style="color:${ex.naive.some((x) => x) ? '#f07a6e' : '#5fd3a6'}">${ivec(ex.naive)}</span><br>` +
			`h(|a|²ua, (ua)(ā b)) − |u|²|a|⁴h(a, b) = <span style="color:#5fd3a6">${ivec(ex.line)}</span></p>`;
		plotCanvas = panel.querySelector('canvas');
		drawPlot(naive, line, th);
	}

	function drawPlot(naive: number[], line: number[], th: number): void {
		const cv = plotCanvas;
		if (!cv) return;
		const dpr = devicePixelRatio || 1;
		const Wc = cv.clientWidth || 400, Hc = cv.clientHeight || 130;
		cv.width = Wc * dpr;
		cv.height = Hc * dpr;
		const g = cv.getContext('2d')!;
		g.scale(dpr, dpr);
		const L = 34, R = 6, T = 8, Bm = 18;
		const top = Math.max(0.05, Math.max(...naive) * 1.15);
		const X = (i: number): number => L + ((Wc - L - R) * i) / (naive.length - 1);
		const Y = (v: number): number => T + (Hc - T - Bm) * (1 - v / top);
		g.font = '10px ui-monospace, monospace';
		g.strokeStyle = '#2a2a36';
		g.fillStyle = '#7a7a8a';
		for (const v of [0, top / 2, top]) {
			g.beginPath();
			g.moveTo(L, Y(v));
			g.lineTo(Wc - R, Y(v));
			g.stroke();
			g.fillText(v.toFixed(2), 2, Y(v) + 3);
		}
		['θ = 0', 'π', '2π'].forEach((t, k) => g.fillText(t, k === 2 ? Wc - R - 14 : X((k * (naive.length - 1)) / 2) - (k ? 4 : 0), Hc - 4));
		const curve = (vals: number[], color: string, width: number): void => {
			g.strokeStyle = color;
			g.lineWidth = width;
			g.beginPath();
			vals.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))));
			g.stroke();
		};
		curve(line, '#5fd3a6', 2.5);
		curve(naive, '#f07a6e', 1.8);
		const xi = (th / (2 * Math.PI)) * (naive.length - 1);
		g.strokeStyle = 'rgba(255,255,255,0.5)';
		g.lineWidth = 1;
		g.beginPath();
		g.moveTo(X(xi), T);
		g.lineTo(X(xi), Hc - Bm);
		g.stroke();
	}

	function fieldsPanel(): void {
		const r = rng(500 + params.fieldSeed);
		const rows = [2, 4, 8, 16].map((n) => {
			const x = randomUnit(n, r);
			const dfx = frameDefect(x);
			const ok = dfx < 1e-12;
			return `<tr><td>${NAMES[n]}</td><td>S${sup(n - 1)}</td><td>${n === 2 ? 'x, xe₁' : `x, xe₁, …, xe${sub_(n - 1)}`}</td><td style="color:${ok ? '#5fd3a6' : '#f07a6e'}">max |G − I| = ${e(dfx)} ${ok ? '✓' : '✗'}</td></tr>`;
		});
		const rh: string[] = [];
		for (const n of [...Array.from({ length: 16 }, (_, i) => i + 1), 32]) {
			const R = radonHurwitz(n);
			const { count, mats } = cliffordFields(n);
			const dfx = count ? fieldsDefect(mats, randomUnit(n, r)) : 0;
			const note = n === 3 ? 'hairy ball' : n === 6 ? 'S⁵: one field' : n === 2 || n === 4 || n === 8 ? 'parallelisable' : n === 16 ? 'not 15' : '';
			rh.push(
				`<tr><td>${n}</td><td>S${sup(n - 1)}</td><td>${R.odd}·2${sup(R.b)}</td><td>(${R.c}, ${R.d})</td><td><b>${R.rho - 1}</b></td><td style="color:${count === R.rho - 1 && dfx < 1e-12 ? '#5fd3a6' : '#f07a6e'}">${count} ${count === R.rho - 1 && dfx < 1e-12 ? '✓' : '✗'}</td><td class="dim">${note}</td></tr>`,
			);
		}
		panel.innerHTML =
			`<h4>Parallel fields from multiplication</h4>` +
			`<p>For |x| = 1 the vectors x eᵢ are tangent and orthonormal: ⟨x a, x b⟩ = |x|²⟨a, b⟩ because the norm is multiplicative. That frames S¹, S³, S⁷. The sedenions 𝕊 are not a composition algebra and the same recipe fails on S¹⁵. Checked at a random point:</p>` +
			`<table>${rows.join('')}</table>` +
			`<p style="margin-top:8px">The most independent fields on Sⁿ⁻¹ is ρ(n) − 1, where n = odd·2ᵇ, b = c + 4d with 0 ≤ c ≤ 3, and ρ(n) = 2ᶜ + 8d. Hurwitz and Radon built that many from Clifford modules; Adams (<a href="https://doi.org/10.2307/1970213" target="_blank" rel="noopener">1962</a>) proved there are no more. The last column builds the fields here: ρ(n) − 1 anticommuting skew matrices Aᵢ (tensor words in 2×2 matrices, period-8 doubling past n = 16), with x ↦ Aᵢx checked orthonormal at a random point.</p>` +
			`<table><tr class="dim"><td>n</td><td></td><td>odd·2ᵇ</td><td>(c, d)</td><td>ρ − 1</td><td>built</td><td></td></tr>${rh.join('')}</table>`;
	}

	function whyPanel(): void {
		panel.innerHTML =
			`<h4>Why only ℂ, ℍ, 𝕆</h4>` +
			`<p>The Hopf invariant of a map f : S²ⁿ⁻¹ → Sⁿ is the linking number of two fibres, the number the caption certifies for the fibres on screen. Each map here has Hopf invariant ±1 (Hopf <a href="https://doi.org/10.1007/BF01457962" target="_blank" rel="noopener">1931</a> for S³ → S²; Hopf <a href="https://doi.org/10.4064/fm-25-1-427-440" target="_blank" rel="noopener">1935</a>, with quaternions and Cayley numbers, for S⁷ → S⁴ and S¹⁵ → S⁸).</p>` +
			`<p>A real division algebra on ℝⁿ makes Sⁿ⁻¹ parallelisable, and through its multiplication and the Hopf construction gives a map S²ⁿ⁻¹ → Sⁿ of Hopf invariant ±1.</p>` +
			`<p><b>Bott–Milnor</b> (<a href="https://doi.org/10.1090/S0002-9904-1958-10166-4" target="_blank" rel="noopener">1958</a>) and <b>Kervaire</b> (<a href="https://doi.org/10.1073/pnas.44.3.280" target="_blank" rel="noopener">1958</a>): Sⁿ⁻¹ is parallelisable only for n = 1, 2, 4, 8, so real division algebras exist only in those dimensions. Both proofs rest on Bott periodicity; the <a href="#clifford">rotor demo</a> shows its period 8 in the Clifford algebras.</p>` +
			`<p><b>Adams</b> (<a href="https://doi.org/10.2307/1970147" target="_blank" rel="noopener">1960</a>): there is no element of Hopf invariant one in π₂ₙ₋₁(Sⁿ) unless n = 2, 4 or 8. So these three fibrations are the only maps of Hopf invariant one. Adams and Atiyah (<a href="https://doi.org/10.1093/qmath/17.1.31" target="_blank" rel="noopener">1966</a>) reproved it in eight pages with K-theory and Adams operations.</p>` +
			`<p>The price at n = 8: the unit octonions are not a group, and the fibres of S¹⁵ → S⁸ are not the orbits of multiplication by unit scalars, as they are for ℂ and ℍ (first panel). What survives is alternativity. The <a href="../deep/s6/">S⁶ deep dive</a> follows the octonions elsewhere: G₂ and the almost complex structure on S⁶.</p>`;
	}

	function drawPanel(): void {
		panel.style.display = params.panel === 'none' ? 'none' : '';
		plotCanvas = null;
		if (params.panel === 'octonionic lines') octonionPanel();
		else if (params.panel === 'vector fields') fieldsPanel();
		else if (params.panel === 'why 1, 2, 4, 8') whyPanel();
	}

	// --- GUI ------------------------------------------------------------------------------------

	let dirty = true;
	const changeAlgebra = (): void => {
		const d = dim();
		psiCtrl.enable(d > 2);
		chiCtrl.enable(d > 2);
		sweepCtrl.enable(d > 2);
		wCtrl.enable(d > 2);
		rebuildFibres();
		drawPanel();
		dirty = true;
	};
	gui.add(params, 'algebra', Object.keys(ALGEBRAS)).onChange(changeAlgebra);
	const fib = gui.addFolder('Fibres over Σ');
	fib.add(params, 'preset', ['nested tori', 'single torus', 'meridian', 'fibonacci']).onChange(() => (rebuildFibres(), (dirty = true)));
	fib.add(params, 'rings', 1, 8, 1).onChange(() => (rebuildFibres(), (dirty = true)));
	fib.add(params, 'perRing', 3, 48, 1).name('per ring').onChange(() => (rebuildFibres(), (dirty = true)));
	const psiCtrl = fib.add(params, 'psi', 0, 90, 1).name('slice ψ (°)').onChange(() => (rebuildFibres(), (dirty = true)));
	fib.add(params, 'linewidth', 0.5, 6, 0.5).onChange((w: number) => (fiberMat.linewidth = w));
	fib.add(params, 'opacity', 0.1, 1, 0.05).onChange((o: number) => (fiberMat.opacity = o));
	const hf = gui.addFolder('Highlighted fibre');
	hf.add(params, 'highlight').name('show').onChange(() => (rebuildHighlight(), (dirty = true)));
	hf.add(params, 'hlLat', -85, 60, 1).name('latitude on Σ').onChange(() => (rebuildHighlight(), (dirty = true)));
	hf.add(params, 'hlLon', 0, 360, 1).name('longitude').onChange(() => (rebuildHighlight(), (dirty = true)));
	const chiCtrl = hf.add(params, 'chi', 0, 90, 0.5).name('leave Σ: χ (°)').listen().onChange(() => (rebuildHighlight(), (dirty = true)));
	const sweepCtrl = hf.add(params, 'sweep').name('sweep χ');
	const vf = gui.addFolder('Rotate S(W)');
	vf.add(params, 'rotate4D').name('rotate');
	vf.add(params, 'angle', 0, 720, 0.5).listen().onChange(() => (dirty = true));
	gui.add(params, 'panel', ['octonionic lines', 'vector fields', 'why 1, 2, 4, 8', 'none']).onChange(drawPanel);
	const of = gui.addFolder('Octonionic lines panel');
	of.add(params, 'theta', 0, 360, 1).name('θ marker (°)').onChange(() => params.panel === 'octonionic lines' && octonionPanel());
	const wCtrl = of.add(params, 'wAngle', 0, 90, 1).name('w off ⟨a, b⟩ (°)').onChange(() => params.panel === 'octonionic lines' && octonionPanel());
	of.add({ next: () => (params.seed++, (params.panel = 'octonionic lines'), gui.controllersRecursive().forEach((c) => c.updateDisplay()), drawPanel()) }, 'next').name('new (a, b)');
	of.add({ next: () => (params.fieldSeed++, (params.panel = 'vector fields'), gui.controllersRecursive().forEach((c) => c.updateDisplay()), drawPanel()) }, 'next').name('new x (fields panel)');
	if (narrow) gui.close();

	changeAlgebra();

	// --- Frame ----------------------------------------------------------------------------------

	const L = new THREE.Quaternion(), R = new THREE.Quaternion();
	const lAxis = new THREE.Vector3(0, 1, 1).normalize(), rAxis = new THREE.Vector3(1, 0, 0);
	let sweepT = 0;
	let hlTimer = 0;
	addEventListener('resize', () => params.panel === 'octonionic lines' && octonionPanel());

	return {
		update(dt) {
			if (params.rotate4D) {
				params.angle = (params.angle + dt * 15) % 720;
				dirty = true;
			}
			if (params.sweep && dim() > 2) {
				sweepT += dt * 0.35;
				params.chi = 45 - 45 * Math.cos(sweepT);
				hlTimer += dt;
				// a rebuild costs (d − 1)·128 octonion products plus a Gauss integral
				if (hlTimer > 1 / 30) {
					hlTimer = 0;
					rebuildHighlight();
					dirty = true;
				}
			}
			if (!dirty) return;
			const th = params.angle * DEG;
			L.setFromAxisAngle(lAxis, th);
			R.setFromAxisAngle(rAxis, th * 0.61);
			fibres.update(L, R);
			hl.update(L, R);
			dirty = false;
		},
		render() {
			renderer.setScissorTest(false);
			renderer.render(scene, camera);
			// on a phone an open panel takes the place of the inset and the caption
			if (narrow) panel.style.maxHeight = `${innerHeight - 112}px`;
			insetLabel.style.display = caption.style.display = narrow && params.panel !== 'none' ? 'none' : '';
			if (narrow && params.panel !== 'none') return;
			const size = Math.floor(Math.min(innerWidth, innerHeight) * (narrow ? 0.24 : 0.28));
			const y0 = narrow ? innerHeight - 120 - size : 12;
			baseCamera.position.copy(camera.position).sub(controls.target).normalize().multiplyScalar(4.2);
			baseCamera.up.copy(camera.up);
			baseCamera.lookAt(0, 0, 0);
			renderer.setViewport(12, y0, size, size);
			renderer.setScissor(12, y0, size, size);
			renderer.setScissorTest(true);
			renderer.render(baseScene, baseCamera);
			renderer.setScissorTest(false);
			renderer.setViewport(0, 0, innerWidth, innerHeight);
			panel.style.maxHeight = `${Math.max(160, narrow ? innerHeight - 96 - 16 : innerHeight - 74 - size - 34)}px`;
			insetLabel.style.left = '16px';
			insetLabel.style.bottom = `${y0 + size - 16}px`;
			insetLabel.textContent = dim() === 2 ? 'base S²' : `Σ ≅ S² ⊂ S${sup(dim())}`;
		},
	};
};
