import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';
import { zetaGrid, hardyZ, criticalZeros } from './zeta/math';

// The Riemann zeta function ζ(s) = Σ n^(-s), continued analytically to all
// s ≠ 1, drawn over the rectangle Re s ∈ [−1, 2], Im s ∈ [0, T]. Height is
// log|ζ| (or |ζ|), hue is arg ζ (domain coloring), so every zero shows up as a
// pit where all hues meet, and the pole at s = 1 as a spike.
//
// Zeros ρ come in mirror pairs ρ ↔ 1 − ρ̄ (functional equation + conjugation),
// symmetric about the critical line Re s = 1/2. A zero-free half-plane
// Re s > 1 − a therefore confines all nontrivial zeros to the band a ≤ Re ≤ 1 − a,
// which is what the translucent walls show.

// --- Layout ------------------------------------------------------------------

const SIGMA_MIN = -1;
const SIGMA_MAX = 2;
const LENGTH_T = 30; // world length of the Im s axis, whatever T is
const SCALE_SIGMA = 4; // world units per unit of Re s
const LOG_LO = -2.5; // log|ζ| clamp; zeros sit at the bottom
const LOG_HI = 3.5;
const LIN_HI = 6; // |ζ| clamp in linear mode
const LIN_SCALE = 0.6;
const T_MAX = 80;
const Z_SAMPLES_PER_UNIT = 10;

const sigmaToZ = (sigma: number): number => (sigma - 0.5) * SCALE_SIGMA;

// --- Bands -------------------------------------------------------------------

interface BandInfo {
	a: number; // zeros confined to a ≤ Re s ≤ 1 − a
	color: number;
}

const CLASSICAL: BandInfo = { a: 0, color: 0xe8e8f0 };
const CLAIM_12: BandInfo = { a: 1 / 12, color: 0xffb347 };
const CLAIM_8: BandInfo = { a: 1 / 8, color: 0xff5fa2 };
const RH: BandInfo = { a: 1 / 2, color: 0x5fe0ff };
const STAGES = [CLASSICAL, CLAIM_12, CLAIM_8, RH];

// Surface vertex positions, laid out as in zetaGrid (index = j·nS + i)
interface SurfaceData {
	pos: Float32Array;
	nS: number;
	nT: number;
}

const MAX_T_SAMPLES = T_MAX * 12 * 2 + 1; // T_MAX at the highest resolution

// A fat polyline lying on the surface along Re s = σ, interpolated between
// grid columns so σ need not be a grid value. Buffers are sized once, so it
// can be re-draped every frame without allocating.
class DrapeLine {
	readonly mesh: LineSegments2;
	sigma = 0;
	private segments: Float32Array;

	constructor(material: LineMaterial) {
		const geometry = new LineSegmentsGeometry();
		this.segments = new Float32Array((MAX_T_SAMPLES - 1) * 6);
		geometry.setPositions(this.segments);
		this.mesh = new LineSegments2(geometry, material);
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 1;
	}

	update({ pos, nS, nT }: SurfaceData, lift = 0.04): void {
		const u = THREE.MathUtils.clamp(((this.sigma - SIGMA_MIN) / (SIGMA_MAX - SIGMA_MIN)) * (nS - 1), 0, nS - 1);
		const i0 = Math.min(Math.floor(u), nS - 2);
		const f = u - i0;
		const z = sigmaToZ(this.sigma);
		const seg = this.segments;

		let px = 0;
		let py = 0;
		for (let j = 0; j < nT; j++) {
			const k = (j * nS + i0) * 3;
			const x = pos[k];
			const y = pos[k + 1] * (1 - f) + pos[k + 4] * f + lift;
			if (j > 0) {
				const o = (j - 1) * 6;
				seg[o] = px;
				seg[o + 1] = py;
				seg[o + 2] = z;
				seg[o + 3] = x;
				seg[o + 4] = y;
				seg[o + 5] = z;
			}
			px = x;
			py = y;
		}

		const geometry = this.mesh.geometry;
		geometry.instanceCount = nT - 1;
		(geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
	}
}

// Zeros confined to a ≤ Re s ≤ 1 − a: two translucent vertical walls plus
// their footprints draped on the surface
class BandWalls {
	readonly group = new THREE.Group();
	readonly material: THREE.MeshBasicMaterial;
	readonly edgeMaterial: THREE.LineBasicMaterial;
	readonly lineMaterial: LineMaterial;
	readonly drapes: DrapeLine[] = [];
	private walls: THREE.Mesh[] = [];

	constructor(color: number, opacity: number) {
		this.material = new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity,
			side: THREE.DoubleSide,
			depthWrite: false,
		});
		this.edgeMaterial = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 });
		this.lineMaterial = new LineMaterial({ color, linewidth: 3 });
		const plane = new THREE.PlaneGeometry(1, 1);
		const edges = new THREE.EdgesGeometry(plane);
		for (let k = 0; k < 2; k++) {
			const wall = new THREE.Mesh(plane, this.material);
			wall.add(new THREE.LineSegments(edges, this.edgeMaterial));
			wall.renderOrder = 2;
			this.walls.push(wall);
			const drape = new DrapeLine(this.lineMaterial);
			this.drapes.push(drape);
			this.group.add(wall, drape.mesh);
		}
	}

	setA(a: number, surface: SurfaceData): void {
		this.walls[0].position.z = sigmaToZ(a);
		this.walls[1].position.z = sigmaToZ(1 - a);
		this.drapes[0].sigma = a;
		this.drapes[1].sigma = 1 - a;
		// Lift the drapes a little more than the strip lines so they win ties
		for (const drape of this.drapes) drape.update(surface, 0.07);
	}

	setRange(yMin: number, yMax: number): void {
		for (const wall of this.walls) {
			wall.scale.set(LENGTH_T, yMax - yMin, 1);
			wall.position.y = 0.5 * (yMin + yMax);
		}
	}

	setColor(color: THREE.Color): void {
		this.material.color.copy(color);
		this.edgeMaterial.color.copy(color);
		this.lineMaterial.color.copy(color);
	}
}

// --- Labels ------------------------------------------------------------------

function makeLabel(text: string, color = '#ccc', size = 11): CSS2DObject {
	const div = document.createElement('div');
	div.textContent = text;
	div.style.cssText = `color:${color};font:${size}px/1 system-ui,sans-serif;text-shadow:0 0 3px #000,0 0 2px #000;white-space:nowrap;`;
	return new CSS2DObject(div);
}

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(-2, 16, 30);
	controls.target.set(3, -3, 2);
	camera.far = 400;
	camera.updateProjectionMatrix();
	scene.background = new THREE.Color(0x0b0b10);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.0));
	const sun = new THREE.DirectionalLight(0xffffff, 1.3);
	sun.position.set(-6, 12, 8);
	scene.add(sun);

	const params = {
		T: 60,
		resolution: 1,
		height: 'log|ζ|',
		heightScale: 0.7,
		contours: 0.6,
		showZeros: true,
		zeroLabels: true,
		showZ: true,
		zAmplitude: 0.5,
		classical: true,
		claim12: true,
		claim8: true,
		animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		speed: 1,
	};

	// Labels live in a CSS overlay drawn after the WebGL pass
	const labelRenderer = new CSS2DRenderer();
	labelRenderer.setSize(window.innerWidth, window.innerHeight);
	labelRenderer.domElement.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;';
	document.body.appendChild(labelRenderer.domElement);
	window.addEventListener('resize', () => labelRenderer.setSize(window.innerWidth, window.innerHeight));

	// --- Surface -----------------------------------------------------------------

	const geometry = new THREE.BufferGeometry();
	const surface = new THREE.Mesh(
		geometry,
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide })
	);
	scene.add(surface);

	let nS = 0; // samples along Re s
	let nT = 0; // samples along Im s
	let sigmas = new Float64Array(0);
	let ts = new Float64Array(0);
	let valRe = new Float64Array(0);
	let valIm = new Float64Array(0);

	const tToX = (t: number): number => -LENGTH_T / 2 + (t / params.T) * LENGTH_T;

	// Height of the surface for a value of |ζ|
	function heightOf(abs: number): number {
		if (params.height === 'log|ζ|') {
			const l = Math.log(abs);
			return THREE.MathUtils.clamp(l, LOG_LO, LOG_HI) * params.heightScale;
		}
		return Math.min(abs, LIN_HI) * LIN_SCALE * params.heightScale;
	}

	function heightRange(): [number, number] {
		return params.height === 'log|ζ|'
			? [LOG_LO * params.heightScale, LOG_HI * params.heightScale]
			: [0, LIN_HI * LIN_SCALE * params.heightScale];
	}

	// Evaluate ζ on the grid; only needed when T or the resolution changes
	function evaluate(): void {
		// A multiple of 6 segments puts Re s = 0, 1/2 and 1 exactly on grid lines
		nS = 6 * Math.round(25 * params.resolution) + 1;
		nT = Math.round(params.T * 12 * params.resolution) + 1;

		sigmas = new Float64Array(nS);
		for (let i = 0; i < nS; i++) sigmas[i] = SIGMA_MIN + ((SIGMA_MAX - SIGMA_MIN) * i) / (nS - 1);
		ts = new Float64Array(nT);
		for (let j = 0; j < nT; j++) ts[j] = (params.T * j) / (nT - 1);

		valRe = new Float64Array(nS * nT);
		valIm = new Float64Array(nS * nT);
		zetaGrid(sigmas, ts, valRe, valIm);

		const count = nS * nT;
		// Release buffers before replacing attributes. Normals must be resized too:
		// computeVertexNormals() otherwise reuses the previous, possibly shorter array.
		geometry.dispose();
		geometry.deleteAttribute('normal');
		geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
		geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));

		const index = new Uint32Array((nS - 1) * (nT - 1) * 6);
		let o = 0;
		for (let j = 0; j < nT - 1; j++) {
			for (let i = 0; i < nS - 1; i++) {
				const a = j * nS + i;
				const b = a + nS; // next t
				const c = a + 1; // next σ
				const d = b + 1;
				// Counter-clockwise seen from +y
				index[o++] = a;
				index[o++] = c;
				index[o++] = b;
				index[o++] = c;
				index[o++] = d;
				index[o++] = b;
			}
		}
		geometry.setIndex(new THREE.BufferAttribute(index, 1));

		surfaceData.pos = geometry.attributes.position.array as Float32Array;
		surfaceData.nS = nS;
		surfaceData.nT = nT;
	}

	const color = new THREE.Color();

	// Heights and domain colors from the stored values
	function shade(updateHeights = true): void {
		const position = geometry.attributes.position as THREE.BufferAttribute;
		const colors = geometry.attributes.color as THREE.BufferAttribute;
		const pos = position.array as Float32Array;
		const col = colors.array as Float32Array;

		for (let j = 0; j < nT; j++) {
			const x = tToX(ts[j]);
			for (let i = 0; i < nS; i++) {
				const k = j * nS + i;
				const re = valRe[k];
				const im = valIm[k];
				const abs = Math.hypot(re, im);

				if (updateHeights) {
					pos[k * 3] = x;
					pos[k * 3 + 1] = heightOf(abs);
					pos[k * 3 + 2] = sigmaToZ(sigmas[i]);
				}

				// Hue = arg ζ; lightness ramps within each doubling of |ζ|,
				// giving the contour rings of classic domain coloring
				const hue = Math.atan2(im, re) / (2 * Math.PI) + 1;
				const l2 = Math.log2(abs);
				// At an exact zero log2|ζ| is −∞, so its fractional part is undefined.
				const ramp = Number.isFinite(l2) ? l2 - Math.floor(l2) : 0.5;
				const light = 0.42 + params.contours * 0.22 * (ramp - 0.5);
				color.setHSL(hue % 1, abs === 0 ? 0 : 0.9, light);
				col[k * 3] = color.r;
				col[k * 3 + 1] = color.g;
				col[k * 3 + 2] = color.b;
			}
		}

		colors.needsUpdate = true;
		if (updateHeights) {
			position.needsUpdate = true;
			geometry.computeVertexNormals();
			geometry.computeBoundingSphere();
			for (const line of stripLines) line.update(surfaceData);
			drapeBands();
		}
	}

	// --- Lines on the surface along Re s = 0, 1/2, 1 ---------------------------------

	const surfaceData: SurfaceData = { pos: new Float32Array(0), nS: 0, nT: 0 };

	const edgeLineMaterial = new LineMaterial({ color: 0x8a8a98, linewidth: 1.5 });
	const criticalLineMaterial = new LineMaterial({ color: 0xffffff, linewidth: 2.5 });
	const stripLines = [
		new DrapeLine(edgeLineMaterial),
		new DrapeLine(criticalLineMaterial),
		new DrapeLine(edgeLineMaterial),
	];
	stripLines.forEach((line, k) => {
		line.sigma = k / 2;
		scene.add(line.mesh);
	});

	// --- Zeros, pole and Hardy Z(t) --------------------------------------------------

	// Z(t) = e^(iθ(t)) ζ(1/2 + it) is real with |Z| = |ζ| on the critical line;
	// drawn in the vertical plane above Re s = 1/2 around a baseline
	const zGroup = new THREE.Group();
	scene.add(zGroup);

	const zMaxPoints = T_MAX * Z_SAMPLES_PER_UNIT + 1;
	const zCurveGeometry = new THREE.BufferGeometry();
	zCurveGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(zMaxPoints * 3), 3));
	const zCurve = new THREE.Line(zCurveGeometry, new THREE.LineBasicMaterial({ color: 0xffe066 }));
	zCurve.frustumCulled = false;
	const zBaselineGeometry = new THREE.BufferGeometry();
	zBaselineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
	const zBaseline = new THREE.Line(zBaselineGeometry, new THREE.LineBasicMaterial({ color: 0x77705a }));
	zGroup.add(zCurve, zBaseline);
	const zTitle = makeLabel('Hardy Z(t) on Re s = ½  (sign changes locate zeros)', '#ffe066', 12);
	zGroup.add(zTitle);

	let zValues = new Float64Array(0);
	let zeros: number[] = [];

	const zeroMarkers = new THREE.InstancedMesh(
		new THREE.SphereGeometry(0.16, 16, 10),
		new THREE.MeshBasicMaterial({ color: 0xffffff }),
		64
	);
	zeroMarkers.frustumCulled = false;
	scene.add(zeroMarkers);

	// Dashed drops from each sign change of Z down to the pit on the surface
	const dropGeometry = new THREE.BufferGeometry();
	dropGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3));
	dropGeometry.setAttribute('lineDistance', new THREE.BufferAttribute(new Float32Array(64 * 2), 1));
	const drops = new THREE.LineSegments(
		dropGeometry,
		new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.2, gapSize: 0.15, transparent: true, opacity: 0.45 })
	);
	drops.frustumCulled = false;
	scene.add(drops);

	const zeroLabelGroup = new THREE.Group();
	scene.add(zeroLabelGroup);

	// The pole's spike is clamped like everything else, so flag it with a post
	const poleLabel = makeLabel('pole at s = 1', '#fff', 12);
	const polePostGeometry = new THREE.BufferGeometry();
	polePostGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
	const polePost = new THREE.Line(polePostGeometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
	polePost.frustumCulled = false;
	scene.add(poleLabel, polePost);

	function zBaseY(): number {
		return heightRange()[1] + 2;
	}

	function computeCriticalLine(): void {
		const n = Math.round(params.T * Z_SAMPLES_PER_UNIT) + 1;
		zValues = new Float64Array(n);
		for (let k = 0; k < n; k++) zValues[k] = hardyZ((params.T * k) / (n - 1));
		zeros = criticalZeros(params.T);

		zeroLabelGroup.clear();
		for (const gamma of zeros) zeroLabelGroup.add(makeLabel(gamma.toFixed(2), '#fff', 10));
	}

	function layoutCriticalLine(): void {
		const base = zBaseY();
		const n = zValues.length;
		const attribute = zCurveGeometry.attributes.position as THREE.BufferAttribute;
		for (let k = 0; k < n; k++) {
			attribute.setXYZ(k, tToX((params.T * k) / (n - 1)), base + zValues[k] * params.zAmplitude, 0);
		}
		attribute.needsUpdate = true;
		zCurveGeometry.setDrawRange(0, n);

		const baseAttribute = zBaselineGeometry.attributes.position as THREE.BufferAttribute;
		baseAttribute.setXYZ(0, -LENGTH_T / 2, base, 0);
		baseAttribute.setXYZ(1, LENGTH_T / 2, base, 0);
		baseAttribute.needsUpdate = true;
		zTitle.position.set(-LENGTH_T / 2 + 6.5, base + 3.2, 0);

		// Zeros sit at the bottom of the clamped surface
		const pit = heightRange()[0];
		const m = new THREE.Matrix4();
		const dropAttribute = dropGeometry.attributes.position as THREE.BufferAttribute;
		const dropDistances = dropGeometry.attributes.lineDistance as THREE.BufferAttribute;
		const count = Math.min(zeros.length, 64);
		for (let k = 0; k < count; k++) {
			const x = tToX(zeros[k]);
			zeroMarkers.setMatrixAt(k, m.makeTranslation(x, pit, 0));
			dropAttribute.setXYZ(2 * k, x, base, 0);
			dropAttribute.setXYZ(2 * k + 1, x, pit, 0);
			dropDistances.setX(2 * k, 0);
			dropDistances.setX(2 * k + 1, base - pit);
			zeroLabelGroup.children[k].position.set(x, base + 0.45, 0);
		}
		zeroMarkers.count = count;
		zeroMarkers.instanceMatrix.needsUpdate = true;
		dropAttribute.needsUpdate = true;
		dropDistances.needsUpdate = true;
		dropGeometry.setDrawRange(0, count * 2);

		const top = heightRange()[1];
		const postAttribute = polePostGeometry.attributes.position as THREE.BufferAttribute;
		postAttribute.setXYZ(0, tToX(0), top, sigmaToZ(1));
		postAttribute.setXYZ(1, tToX(0), top + 3, sigmaToZ(1));
		postAttribute.needsUpdate = true;
		poleLabel.position.set(tToX(0), top + 3.4, sigmaToZ(1));
		updateVisibility();
	}

	// --- Axes ----------------------------------------------------------------------

	const axisGroup = new THREE.Group();
	scene.add(axisGroup);
	const tickMaterial = new THREE.LineBasicMaterial({ color: 0x555566 });

	function buildAxes(): void {
		for (const child of axisGroup.children) if (child instanceof THREE.LineSegments) child.geometry.dispose();
		axisGroup.clear();
		const y = heightRange()[0] - 0.1;
		const front = sigmaToZ(SIGMA_MAX) + 0.4;
		const left = -LENGTH_T / 2 - 0.4;
		const points: number[] = [];

		const step = params.T > 40 ? 10 : 5;
		for (let t = 0; t <= params.T + 1e-9; t += step) {
			const x = tToX(t);
			points.push(x, y, front - 0.4, x, y, front);
			const label = makeLabel(String(t));
			label.position.set(x, y, front + 0.5);
			axisGroup.add(label);
		}
		const tTitle = makeLabel('Im s  →', '#999', 12);
		tTitle.position.set(LENGTH_T / 2 + 1.6, y, front + 0.5);
		axisGroup.add(tTitle);

		for (const [sigma, text] of [
			[-1, '−1'],
			[0, '0'],
			[0.5, '½'],
			[1, '1'],
			[2, '2'],
		] as const) {
			const z = sigmaToZ(sigma);
			points.push(left + 0.4, y, z, left, y, z);
			const label = makeLabel(text);
			label.position.set(left - 0.4, y, z);
			axisGroup.add(label);
		}
		const sTitle = makeLabel('Re s', '#999', 12);
		sTitle.position.set(left - 0.6, y, sigmaToZ(SIGMA_MAX) + 1.2);
		axisGroup.add(sTitle);

		const ticks = new THREE.BufferGeometry();
		ticks.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
		axisGroup.add(new THREE.LineSegments(ticks, tickMaterial));
	}

	// --- Bands -------------------------------------------------------------------------

	const bandClassical = new BandWalls(CLASSICAL.color, 0.05);
	const band12 = new BandWalls(CLAIM_12.color, 0.08);
	const band8 = new BandWalls(CLAIM_8.color, 0.08);
	const bandAnim = new BandWalls(CLASSICAL.color, 0.1);
	let animA = 0;

	function drapeBands(): void {
		bandClassical.setA(CLASSICAL.a, surfaceData);
		band12.setA(CLAIM_12.a, surfaceData);
		band8.setA(CLAIM_8.a, surfaceData);
		bandAnim.setA(animA, surfaceData);
	}
	scene.add(bandClassical.group, band12.group, band8.group, bandAnim.group);

	function layoutBands(): void {
		const [lo, hi] = heightRange();
		for (const band of [bandClassical, band12, band8, bandAnim]) band.setRange(lo - 0.1, hi + 0.3);
	}

	// --- Legend --------------------------------------------------------------------------

	const legend = document.createElement('div');
	legend.style.cssText =
		'position:absolute;left:12px;bottom:12px;max-width:min(360px,calc(100vw - 24px));padding:8px 10px;' +
		'background:rgba(16,16,24,0.82);border:1px solid #2a2a38;border-radius:6px;font:11px/1.35 system-ui,sans-serif;color:#ccc;';
	const swatch = (c: number): string =>
		`<span style="display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:2px;background:#${c.toString(16).padStart(6, '0')}"></span>`;
	const rows = [
		`${swatch(CLASSICAL.color)}<b>0 &lt; Re s &lt; 1</b> &mdash; proven for nontrivial zeros. Euler product for Re s &gt; 1; boundary nonvanishing (1896) and the functional equation. Trivial zeros: −2, −4, …`,
		`${swatch(CLAIM_12.color)}<b>1/12 &le; Re s &le; 11/12</b> &mdash; <i>claim</i>`,
		`${swatch(CLAIM_8.color)}<b>1/8 &le; Re s &le; 7/8</b> &mdash; <i>claim</i> ("quasi-Riemann hypothesis")`,
		`${swatch(RH.color)}<b>Re s = 1/2</b> &mdash; Riemann hypothesis, <i>open</i>`,
	];
	legend.innerHTML =
		'<div style="font-weight:600;margin-bottom:4px;color:#eee">Where can the nontrivial zeros be?</div>' +
		rows.map((r, i) => `<div data-row="${i}" style="margin:2px 0">${r}</div>`).join('') +
		'<div style="margin-top:6px;color:#e9b872"><b>Two original preprints:</b> September 30 (7/8; Lean sources released) and October 5 (11/12; shorter proof). Source review: 2026-11-15; no local Lean rebuild. ' +
		`<a href="${import.meta.env.BASE_URL}deep/quasirh/" style="color:#8ad6bf">Read the proof study and original sources →</a></div>` +
		'<div style="margin-top:6px;color:#aaa">Walls only illustrate the statements, not their proofs. Surface: ζ by Euler&ndash;Maclaurin, hue = arg ζ, height = <span data-height></span> (clamped). ' +
		'Dots: numerical sign-changing zeros of Z(t). This scan cannot rule out off-line or even-multiplicity zeros. Re s is stretched ×' +
		'<span data-stretch></span>' +
		' relative to Im s.</div>';
	document.body.appendChild(legend);
	const legendRows = Array.from(legend.querySelectorAll<HTMLDivElement>('[data-row]'));
	const heightNote = legend.querySelector<HTMLElement>('[data-height]')!;
	const stretchNote = legend.querySelector<HTMLElement>('[data-stretch]')!;

	function updateStretchNote(): void {
		heightNote.textContent = params.height;
		stretchNote.textContent = ((SCALE_SIGMA * params.T) / LENGTH_T).toFixed(2).replace(/\.?0+$/, '');
	}

	// --- Band animation -------------------------------------------------------------------

	// Each stage holds, then the walls slide inward to the next statement
	const HOLD = 2.4;
	const MOVE = 1.6;
	let animTime = 0;
	const stageColor = new THREE.Color();
	const nextColor = new THREE.Color();

	function updateAnimation(): void {
		const period = HOLD + MOVE;
		const total = period * STAGES.length;
		const time = animTime % total;
		const stage = Math.min(Math.floor(time / period), STAGES.length - 1);
		const local = time - stage * period;
		const next = (stage + 1) % STAGES.length;

		// The last stage jumps back to the start instead of sliding outward
		const f = local < HOLD || next === 0 ? 0 : THREE.MathUtils.smoothstep(local - HOLD, 0, MOVE);
		animA = THREE.MathUtils.lerp(STAGES[stage].a, STAGES[next].a, f);
		bandAnim.setA(animA, surfaceData);
		stageColor.setHex(STAGES[stage].color);
		nextColor.setHex(STAGES[next].color);
		bandAnim.setColor(stageColor.lerp(nextColor, f));

		const active = f < 0.5 ? stage : next;
		for (let i = 0; i < legendRows.length; i++) legendRows[i].style.opacity = i === active ? '1' : '0.45';
	}

	function updateVisibility(): void {
		bandClassical.group.visible = params.classical && !params.animate;
		band12.group.visible = params.claim12 && !params.animate;
		band8.group.visible = params.claim8 && !params.animate;
		bandAnim.group.visible = params.animate;
		if (!params.animate) for (const row of legendRows) row.style.opacity = '1';

		zeroMarkers.visible = drops.visible = params.showZeros;
		zeroLabelGroup.visible = params.showZeros && params.zeroLabels;
		zGroup.visible = params.showZ;
	}

	// --- GUI -------------------------------------------------------------------------------

	function rebuildAll(): void {
		evaluate();
		computeCriticalLine();
		restyle();
		updateStretchNote();
	}

	function restyle(): void {
		shade();
		layoutCriticalLine();
		layoutBands();
		buildAxes();
		updateStretchNote();
	}

	const surfaceFolder = gui.addFolder('Surface');
	surfaceFolder.add(params, 'T', 10, T_MAX, 1).name('Im s range T').onFinishChange(rebuildAll);
	surfaceFolder.add(params, 'resolution', 0.5, 2, 0.25).onFinishChange(rebuildAll);
	surfaceFolder.add(params, 'height', ['log|ζ|', '|ζ|']).onChange(restyle);
	surfaceFolder.add(params, 'heightScale', 0.2, 2, 0.05).name('height scale').onChange(restyle);
	surfaceFolder.add(params, 'contours', 0, 1, 0.05).name('|ζ| contours').onChange(() => shade(false));

	const zerosFolder = gui.addFolder('Critical line');
	zerosFolder.add(params, 'showZeros').name('show zeros').onChange(updateVisibility);
	zerosFolder.add(params, 'zeroLabels').name('zero heights').onChange(updateVisibility);
	zerosFolder.add(params, 'showZ').name('Hardy Z(t)').onChange(updateVisibility);
	zerosFolder.add(params, 'zAmplitude', 0.1, 1.5, 0.05).name('Z(t) scale').onChange(layoutCriticalLine);

	const bandsFolder = gui.addFolder('Zero-free regions');
	bandsFolder.add(params, 'animate').name('animate narrowing').onChange(updateVisibility);
	bandsFolder.add(params, 'speed', 0.1, 3, 0.1);
	bandsFolder.add(params, 'classical').name('0 < Re < 1 (proven)').onChange(updateVisibility);
	bandsFolder.add(params, 'claim12').name('[1/12, 11/12] (claim)').onChange(updateVisibility);
	bandsFolder.add(params, 'claim8').name('[1/8, 7/8] (claim)').onChange(updateVisibility);

	rebuildAll();
	updateVisibility();

	// --- Frame ---------------------------------------------------------------------------

	return {
		update(delta) {
			if (params.animate) {
				// The first frame's delta can be slightly negative (rAF timestamps
				// predate the timer), so never let the clock run backwards
				animTime += Math.max(delta, 0) * params.speed;
				updateAnimation();
			}
		},

		render() {
			renderer.render(scene, camera);
			labelRenderer.render(scene, camera);
		},
	};
};
