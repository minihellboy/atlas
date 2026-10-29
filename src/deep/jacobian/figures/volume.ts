import * as THREE from 'three';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { preimages, type V3 } from '../math';
import { SHEET } from './common';
import { dotTexture, frame, glass, meshVolume, onceNear, quarticSurface, titles, twin, type Box } from './scene3';
import { tex } from '../../../tex';

const HEIGHT = 520;
const T: V3 = [-0.25, 0, 0]; // the centre of the target ball: Q = −4 there
const SRC: Box = { min: [-2.5, -2.5, -1], max: [2.5, 2.5, 12.5] };
const TGT: Box = { min: [-0.62, -0.5, -0.5], max: [0.3, 0.5, 0.5] };
const NPTS = 6000;

// ∇Q for the membrane's normals
const gradQ = (a: number, b: number, c: number): [number, number, number] => [54 * a * c * c - 18 * b * c + 16, -18 * a * c + 3 * b * b * c - 2 * b, 54 * a * a * c - 18 * a * b + b * b * b];

// Figure 5: the preimage of a ball. Every point of a ball around (−1/4, 0, 0)
// has three preimages; the preimage of the ball is three pieces, each with
// half the ball's volume, measured from meshes, not from det J.
export function volumeFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'The preimage of a ball: three pieces, each half its volume',
		`Right: a ball of radius ${tex`\rho`} around ${tex`(-1/4, 0, 0)`} in target space, filled with 6,000 random points, and the violet surface ${tex`Q = 0`}, which touches the sphere of radius ${tex`\tfrac14`} at the origin. Left: the three preimages of each point, found by solving the cubic of section 6 and coloured by sheet (preimages sorted by x). The glass shells are the preimages of the ball's boundary sphere: each of its 1,617 vertices is pulled back through the same sheet, which gives three closed triangle meshes, and their volumes are measured directly. Each is half the ball's volume, with orientation reversed, so the preimage of the ball has ${tex`3/2`} of its volume; the small deviations are the error of the triangulation, which grows as the pieces stretch. The middle piece, near ${tex`(0, 0, -1/4)`}, stays small and round; the outer two are long, because there ${tex`F`} squeezes hard in one direction. Grow the ball towards the surface ${tex`Q = 0`} and the outer pieces stretch further and further: at ${tex`\rho = \tfrac14`} they reach infinity.`,
	);
	const tw = twin(fig.body, HEIGHT, {
		left: [new THREE.Vector3(0, 0, 5.6), 21],
		right: [new THREE.Vector3(-0.16, 0, 0), 2.7],
	});
	frame(tw, 'left', SRC, ['x', 'y', 'z'], [[-2, 0, 2], [-2, 0, 2], [0, 4, 8, 12]]);
	frame(tw, 'right', TGT, ['a', 'b', 'c'], [[-0.5, -0.25, 0], [-0.5, 0, 0.5], [-0.5, 0, 0.5]]);
	titles(tw, 'source: the preimage, in three pieces', 'target: a ball around (−¼, 0, 0)');

	// The membrane Q = 0 in the target box
	const membrane = new THREE.Mesh(new THREE.BufferGeometry(), glass('#b48cf2', 0.2));
	onceNear(fig.root, () => (membrane.geometry = quarticSurface(TGT, 120, gradQ)));
	membrane.renderOrder = 2;
	tw.right.scene.add(membrane);
	const origin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 10), new THREE.MeshBasicMaterial({ color: '#b48cf2' }));
	tw.right.scene.add(origin);
	tw.tag('right', 'origin, on Q = 0', 'pt').at(new THREE.Vector3(0, 0, 0.06));
	tw.tag('right', 'Q = 0', 'axis').at(new THREE.Vector3(0.02, 0.32, 0.38));
	const centre = new THREE.Mesh(new THREE.SphereGeometry(0.01, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
	centre.position.set(...T);
	tw.right.scene.add(centre);

	// The ball's boundary sphere and its three pulled-back shells
	const unit = new THREE.SphereGeometry(1, 48, 32);
	const base = unit.attributes.position.array as Float32Array;
	const index = unit.index!.array;
	const nv = base.length / 3;
	const sphere = new THREE.Mesh(unit.clone(), glass('#d6d6e0', 0.14));
	sphere.renderOrder = 3;
	tw.right.scene.add(sphere);
	const shells = SHEET.map((c) => {
		const m = new THREE.Mesh(unit.clone(), glass(c, 0.22));
		m.renderOrder = 3;
		tw.left.scene.add(m);
		return m;
	});
	const pieceTags = SHEET.map(() => tw.tag('left', '', 'pt'));

	// Random points in the unit ball, fixed once; their images scale with ρ
	const dirs: V3[] = [];
	while (dirs.length < NPTS) {
		const d: V3 = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
		if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] <= 1) dirs.push(d);
	}
	const mat = (color: string, size: number): THREE.PointsMaterial =>
		new THREE.PointsMaterial({ color, size, sizeAttenuation: false, map: dotTexture(), transparent: true, alphaTest: 0.2, depthWrite: false });
	const tgtPts = new THREE.Points(new THREE.BufferGeometry(), mat('#e8e8f0', 2.5));
	tw.right.scene.add(tgtPts);
	const srcPts = SHEET.map((c) => {
		const p = new THREE.Points(new THREE.BufferGeometry(), mat(c, 2.5));
		tw.left.scene.add(p);
		return p;
	});

	let rho = 0.12;
	const vols = [0, 0, 0];
	let failed = 0, pending = true;
	let shown = 0; // points revealed so far: they stream in after each change

	const tp = new Float32Array(NPTS * 3), sp = SHEET.map(() => new Float32Array(NPTS * 3));
	function rebuild(): void {
		failed = 0;
		// Shells: pull the sphere's vertices back sheet by sheet
		const s = sphere.geometry.attributes.position as THREE.BufferAttribute;
		const out = shells.map((m) => m.geometry.attributes.position as THREE.BufferAttribute);
		for (let i = 0; i < nv; i++) {
			const q: V3 = [T[0] + rho * base[3 * i], T[1] + rho * base[3 * i + 1], T[2] + rho * base[3 * i + 2]];
			s.setXYZ(i, ...q);
			const pre = preimages(...q);
			if (pre.length !== 3) failed++;
			for (let k = 0; k < 3; k++) out[k].setXYZ(i, ...(pre[k] ?? pre[0] ?? q));
		}
		s.needsUpdate = true;
		sphere.geometry.computeVertexNormals();
		sphere.geometry.computeBoundingSphere();
		const vb = meshVolume(s.array, index);
		shells.forEach((m, k) => {
			out[k].needsUpdate = true;
			m.geometry.computeVertexNormals();
			m.geometry.computeBoundingSphere();
			vols[k] = meshVolume(out[k].array, index) / vb;
			m.geometry.computeBoundingBox();
			const bb = m.geometry.boundingBox!;
			pieceTags[k].el.textContent = ['sheet 1', 'sheet 2, near (0, 0, −¼)', 'sheet 3'][k];
			// sheet 1 labelled at its top end, sheet 3 at its bottom end, so the labels never meet
			pieceTags[k].at(k === 1 ? new THREE.Vector3(0.3, 0, -0.6) : new THREE.Vector3(k ? bb.max.x : bb.min.x, k ? bb.min.y : bb.max.y, k ? bb.min.z - 0.4 : bb.max.z + 0.4));
		});
		shown = 0;
		pending = false;
	}

	// Stream the interior points: a few hundred preimage solves per frame
	function stream(n: number): void {
		const end = Math.min(NPTS, shown + n);
		for (let i = shown; i < end; i++) {
			const d = dirs[i];
			const q: V3 = [T[0] + rho * d[0], T[1] + rho * d[1], T[2] + rho * d[2]];
			tp.set(q, 3 * i);
			const pre = preimages(...q);
			for (let k = 0; k < 3; k++) sp[k].set(pre.length === 3 ? pre[k] : [NaN, NaN, NaN], 3 * i);
		}
		shown = end;
		tgtPts.geometry.setAttribute('position', new THREE.BufferAttribute(tp.slice(0, 3 * shown), 3));
		srcPts.forEach((p, k) => p.geometry.setAttribute('position', new THREE.BufferAttribute(sp[k].slice(0, 3 * shown), 3)));
	}

	let playing = false, dir = 1;
	const play = button(fig.controls, 'Grow the ball', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Grow the ball';
	});
	const rs = slider(fig.controls, 'radius ρ', { min: 0.02, max: 0.245, step: 0.005, value: rho, format: (v) => v.toFixed(3) }, (v) => {
		rho = v;
		pending = true;
		playing = false;
		play.textContent = 'Grow the ball';
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	const panel = document.createElement('div');
	panel.className = 'jac-panel';
	fig.body.appendChild(panel);

	let acc = 0;
	whenVisible(tw.renderer.domElement, (_t, dt) => {
		if (playing) {
			// step ρ in small increments, a few times a second (each step re-solves the shells)
			acc += dt;
			if (acc > 0.12) {
				acc = 0;
				rho += dir * 0.005;
				if (rho >= 0.245) (rho = 0.245), (dir = -1);
				if (rho <= 0.04) (rho = 0.04), (dir = 1);
				rs.value = String(rho);
				(rs.nextElementSibling as HTMLOutputElement).textContent = rho.toFixed(3);
				pending = true;
			}
		}
		if (pending) rebuild();
		if (shown < NPTS) stream(playing ? 400 : 800);
		tw.render();
		const len = (k: number): number => {
			const bb = shells[k].geometry.boundingBox!;
			return bb.max.distanceTo(bb.min);
		};
		panel.innerHTML = `<div class="blk">
			<div class="h">volume of each piece ÷ volume of the ball</div>
			${vols.map((v, k) => `<div><i style="background:${SHEET[k]}"></i>sheet ${k + 1}: <b>${v.toFixed(4)}</b> <span class="dim">· extent ${len(k).toFixed(2)}</span></div>`).join('')}
			</div><div class="blk">
			<div class="h">the whole preimage</div>
			<div>total: <b>${(vols[0] + vols[1] + vols[2]).toFixed(4)}</b> <span class="dim">(expected −3/2)</span></div>
			<div class="dim">distance from the ball to Q = 0: ${(0.25 - rho).toFixed(3)}</div>
			${failed ? `<div class="dim">${failed} boundary vertices unresolved</div>` : ''}</div>`;
		out.textContent = `ρ = ${rho.toFixed(3)} · ${shown.toLocaleString('en')} interior points · ${(shown * 3).toLocaleString('en')} preimages`;
	});
}
