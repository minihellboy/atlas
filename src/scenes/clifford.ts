import * as THREE from 'three';
import type { DemoSetup } from '../types';
import { CL3, E12, E13, E23, gradePart, invariants, mul, quatRotate, rotor, sandwich, toQuaternion, type MV } from './clifford/algebra';

// Geometric algebra of R³. A plane through the origin is a unit bivector B
// (an oriented disc); B² = −1, so R = e^{−Bθ/2} = cos θ/2 − B sin θ/2, and
// v ↦ R v R̃ rotates by θ in that plane. Rotors form the even subalgebra
// Cl⁺(3, 0), which is the quaternions: composing rotations multiplies rotors,
// and a full turn sends R to −1. The panel computes the invariants of
// Cl(p, q) that repeat with period 8 in p − q (Bott periodicity).

const PLANES: Record<string, number[]> = {
	'e₁e₂ (normal e₃)': [0, 0, 1],
	'e₂e₃ (normal e₁)': [1, 0, 0],
	'e₃e₁ (normal e₂)': [0, 1, 0],
	tilted: [0.45, 0.8, 0.4],
};
const V0 = [1.5, 0.35, 0.9];
const DEG = Math.PI / 180;

const unit = (v: number[]): number[] => {
	const l = Math.hypot(...v);
	return v.map((x) => x / l);
};
const f3 = (x: number): string => (Math.abs(x) < 5e-13 ? '0' : x.toFixed(3)).replace('-', '−');
const vec = (x: MV): number[] => [x[1], x[2], x[4]];

function arrow(color: THREE.ColorRepresentation, radius = 0.035): THREE.Group {
	const g = new THREE.Group();
	const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: new THREE.Color(color).multiplyScalar(0.2) });
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), mat);
	const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.8, 0.22, 16), mat);
	g.add(shaft, head);
	g.userData = { shaft, head };
	return g;
}
function setArrow(g: THREE.Group, to: number[]): void {
	const d = new THREE.Vector3(...to);
	const len = d.length();
	const { shaft, head } = g.userData as { shaft: THREE.Mesh; head: THREE.Mesh };
	shaft.scale.set(1, Math.max(0.001, len - 0.22), 1);
	shaft.position.set(0, (len - 0.22) / 2, 0);
	head.position.set(0, len - 0.11, 0);
	g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

// An oriented disc in the plane with unit normal n: translucent fill, rim, and
// arrows circulating in the positive sense (right-handed about n)
function disc(color: THREE.ColorRepresentation, radius: number): THREE.Group {
	const g = new THREE.Group();
	const fill = new THREE.Mesh(
		new THREE.CircleGeometry(radius, 64),
		new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }),
	);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color }));
	g.add(fill, rim);
	const coneMat = new THREE.MeshBasicMaterial({ color });
	for (let k = 0; k < 6; k++) {
		const a = (2 * Math.PI * k) / 6;
		const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 12), coneMat);
		c.position.set(radius * Math.cos(a), radius * Math.sin(a), 0);
		c.rotation.z = a; // cone points along +y, turned to the tangent (−sin a, cos a)
		g.add(c);
	}
	return g;
}
const orientDisc = (g: THREE.Group, n: number[]): void => {
	g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
};

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	// Phones: camera further back, smaller type, panel closed, and the Bott
	// table off at first (it would cover the caption); the panel turns it on
	const narrow = innerWidth < 700;
	camera.position.set(3.6, 2.8, 4.6).multiplyScalar(narrow ? 1.6 : 1);
	controls.target.set(0, narrow ? -1.2 : 0, 0);
	scene.background = new THREE.Color(0x111117);
	scene.add(new THREE.AmbientLight(0xffffff, 1.3));
	const sun = new THREE.DirectionalLight(0xffffff, 2);
	sun.position.set(3, 5, 4);
	scene.add(sun);

	// Axes e₁ (red), e₂ (green), e₃ (blue)
	const axisColors = [0xf07a6e, 0x5fd3a6, 0x6fb3f2];
	axisColors.forEach((c, i) => {
		const pts = [new THREE.Vector3(), new THREE.Vector3()];
		pts[1].setComponent(i, 2.2);
		scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.6 })));
	});

	const params = {
		plane: 'e₁e₂ (normal e₃)',
		theta: 120,
		animate: true,
		compose: false,
		plane2: 'e₂e₃ (normal e₁)',
		theta2: 90,
		table: !narrow,
	};

	const B1 = disc(0xf2c14e, 1.7), B2 = disc(0xb48cf2, 1.45), B12 = disc(0xffffff, 1.95);
	scene.add(B1, B2, B12);
	const vArrow = arrow(0xd6d6e0), wArrow = arrow(0x5fd3a6, 0.045), uArrow = arrow(0xb48cf2, 0.04);
	scene.add(vArrow, wArrow, uArrow);
	const trailGeo = new THREE.BufferGeometry();
	const trail = new THREE.Line(trailGeo, new THREE.LineDashedMaterial({ color: 0x5fd3a6, dashSize: 0.06, gapSize: 0.05 }));
	scene.add(trail);

	const caption = document.createElement('div');
	caption.style.cssText =
		`position:absolute;bottom:14px;right:${narrow ? 12 : 16}px;max-width:${narrow ? 'calc(100vw - 24px)' : 'min(600px,70vw)'};text-align:right;pointer-events:none;` +
		`color:#ddd;text-shadow:0 1px 3px #000;font:${narrow ? '11px/1.45' : '13px/1.6'} ui-monospace,monospace`;
	document.body.appendChild(caption);

	const table = document.createElement('div');
	table.style.cssText =
		'position:absolute;left:14px;bottom:14px;padding:10px 12px;background:rgba(11,11,15,0.86);border:1px solid #23232d;' +
		`border-radius:6px;font:${narrow ? '10px/1.45' : '12px/1.55'} ui-monospace,monospace;color:#c8c8d4;pointer-events:none;max-width:calc(100vw - 28px)`;
	document.body.appendChild(table);
	{
		const rows = Array.from({ length: 9 }, (_, n) => [invariants(0, n), invariants(n, 0)]);
		const cell = (iv: ReturnType<typeof invariants>): string =>
			`<td style="padding:1px 10px;color:${iv.consistent ? '#e4e4ee' : '#f07a6e'}">${iv.label}</td><td style="color:#7a7a8a;padding-right:8px">${iv.centre === 2 ? (iv.I2 > 0 ? 'I²=+1' : 'I²=−1') : ''}</td>`;
		table.innerHTML =
			`<div style="color:#f2c14e;margin-bottom:4px">Bott periodicity: Cl(p, q) by (p − q) mod 8</div>` +
			`<table style="border-collapse:collapse"><tr style="color:#7a7a8a"><td>n</td><td style="padding:1px 10px">Cl(0, n): eᵢ² = −1</td><td></td><td style="padding:1px 10px">Cl(n, 0): eᵢ² = +1</td><td></td></tr>` +
			rows.map(([a, b], n) => `<tr><td>${n}</td>${cell(a)}${cell(b)}</tr>`).join('') +
			`</table><div style="color:#7a7a8a;margin-top:4px;max-width:440px">centre and I² = (e₁⋯eₙ)² computed from the blade products; odd n has centre span(1, I), split in two when I² = +1. Cl(0, 8) = Mat(16, ℝ): from here the table repeats, tensored with Mat(16, ℝ).</div>`;
	}

	function update(): void {
		const n1 = unit(PLANES[params.plane]), n2 = unit(PLANES[params.plane2]);
		const th1 = params.theta * DEG;
		const th2 = params.theta2 * DEG;
		const R1 = rotor(n1, th1);
		const R2 = rotor(n2, th2);
		const R = params.compose ? mul(CL3, R2, R1) : R1;
		const w = sandwich(R, V0);
		orientDisc(B1, n1);
		orientDisc(B2, n2);
		B2.visible = params.compose;
		uArrow.visible = params.compose;
		setArrow(vArrow, V0);
		setArrow(wArrow, vec(w));
		const mid = vec(sandwich(R1, V0));
		setArrow(uArrow, mid);

		// Composite plane: R = cos(φ/2) − B sin(φ/2)
		const s = Math.hypot(R[E23], R[E13], R[E12]);
		B12.visible = params.compose && s > 1e-9;
		let compTxt = '';
		if (params.compose) {
			const nC = [-R[E23] / s, R[E13] / s, -R[E12] / s];
			orientDisc(B12, nC);
			const phi = 2 * Math.atan2(s, R[0]);
			const deg = phi / DEG;
			compTxt = `<br><span style="color:#b48cf2">R₂R₁</span>: one rotation by ${deg.toFixed(1)}° in the white plane, normal (${nC.map(f3).join(', ')})${deg > 180.05 ? `, the same rotation as ${(360 - deg).toFixed(1)}° about the opposite normal, with rotor −R` : ''}`;
		}

		// Trail: the tip of v under R(t), t from 0 to the current angle (first rotor only when not composing)
		const pts: THREE.Vector3[] = [];
		const steps = 96;
		for (let k = 0; k <= steps; k++) {
			const Rt = rotor(n1, (th1 * k) / steps);
			pts.push(new THREE.Vector3(...vec(sandwich(Rt, V0))));
		}
		trailGeo.setFromPoints(pts);
		trail.computeLineDistances();
		trail.visible = !params.compose;

		const q = toQuaternion(R);
		const viaQ = quatRotate(q, V0);
		const err = Math.hypot(...viaQ.map((x, i) => x - vec(w)[i]));
		const junk = [0, 2, 3].reduce((acc, g) => acc + Math.hypot(...gradePart(w, g)), 0);
		const sign = Math.abs(R[0] + 1) < 1e-9 ? ' <b style="color:#f07a6e">R = −1</b>: every vector is back, the rotor is not (Spin(3) → SO(3) is 2 : 1, the belt trick)' : Math.abs(R[0] - 1) < 1e-9 && params.theta > 1 ? ' <b style="color:#5fd3a6">R = +1</b> after 720°' : '';
		const B = `${f3(n1[0])} e₂₃ + ${f3(n1[1])} e₃₁ + ${f3(n1[2])} e₁₂`;
		caption.innerHTML =
			`<span style="color:#f2c14e">B = ${B}</span>, B² = −1 · θ = ${params.theta.toFixed(0)}°<br>` +
			`R = e<sup>−Bθ/2</sup> = cos θ/2 − sin θ/2 · B = ${f3(Math.cos(th1 / 2))} ${Math.sin(th1 / 2) < -5e-13 ? '+' : '−'} ${f3(Math.abs(Math.sin(th1 / 2)))} B${sign}<br>` +
			`<span style="color:#5fd3a6">R v R̃</span> = (${vec(w).map(f3).join(', ')}) · grades 0, 2, 3 of the product: ${junk < 1e-12 ? '0 ✓' : junk.toExponential(1)}<br>` +
			`as a quaternion (i = e₃e₂, j = e₁e₃, k = e₂e₁): q = ${q.map(f3).join(', ')} · q v q̄ agrees to ${err.toExponential(0)}` +
			compTxt;
	}

	gui.add(params, 'plane', Object.keys(PLANES)).name('bivector B').onChange(update);
	gui.add(params, 'theta', 0, 720, 1).name('θ (degrees)').onChange(update).listen();
	gui.add(params, 'animate').name('turn');
	const f2 = gui.addFolder('Compose two rotors');
	f2.add(params, 'compose').name('R₂R₁').onChange(update);
	f2.add(params, 'plane2', Object.keys(PLANES)).name('second plane').onChange(update);
	f2.add(params, 'theta2', 0, 720, 1).name('second θ').onChange(update);
	gui.add(params, 'table').name('Bott table').onChange((v: boolean) => (table.style.display = v ? '' : 'none'));
	table.style.display = params.table ? '' : 'none';
	if (narrow) gui.close();

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	if (reduced.matches) params.animate = false;
	update();

	return {
		update(dt) {
			if (!params.animate) return;
			params.theta = (params.theta + dt * 40) % 720;
			update();
		},
	};
};
