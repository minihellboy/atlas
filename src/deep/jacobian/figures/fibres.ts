import * as THREE from 'three';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { cubicRoots, F, jac, preimages, quartic, type V3 } from '../math';
import { num, SHEET } from './common';
import { frame, glass, isosurface, onceNear, quarticSurface, titles, twin, type Box } from './scene3';
import { tex } from '../../../tex';

const HEIGHT = 540;
const SRC: Box = { min: [-4, -4, -2], max: [4, 4, 14] };
const TGT: Box = { min: [-0.8, -1.5, -1.5], max: [0.6, 1.5, 1.5] };
const TRAIL = 160;

const gradQ = (a: number, b: number, c: number): [number, number, number] => [54 * a * c * c - 18 * b * c + 16, -18 * a * c + 3 * b * b * c - 2 * b, 54 * a * a * c - 18 * a * b + b * b * b];

// Q ∘ F on source space and its gradient Jᵀ·∇Q(F): the surface where one
// preimage is about to lose (or gain) its two partners
const f3 = [0, 0, 0];
const QF = (x: number, y: number, z: number): number => {
	F(x, y, z, f3);
	return quartic(f3[0], f3[1], f3[2]);
};
const gradQF = (x: number, y: number, z: number): [number, number, number] => {
	F(x, y, z, f3);
	const g = gradQ(f3[0], f3[1], f3[2]), J = jac(x, y, z);
	return [0, 1, 2].map((j) => g[0] * J[j] + g[1] * J[3 + j] + g[2] * J[6 + j]) as [number, number, number];
};

interface Path {
	name: string;
	at: (t: number) => V3; // t ∈ [0, 1), closed
	period: number; // seconds per lap
}

const PATHS: Path[] = [
	{
		// along the a-axis: the preimages of (a, 0, 0) are (0, 0, a) and, for a < 0, ±(1/(2√−a), −3√−a, ·) with z = −26a
		name: 'Along the a-axis',
		at: (t) => [-0.05 - 0.25 * Math.cos(2 * Math.PI * t), 0, 0],
		period: 16,
	},
	{
		name: 'A loop',
		at: (t) => {
			const th = 2 * Math.PI * t;
			return [-0.1 + 0.3 * Math.cos(th), 0.8 * Math.sin(th), 0.3 * Math.sin(2 * th)];
		},
		period: 22,
	},
	{
		// through (4/27, 4/3, 1): Q = 0 and 4 − 3bc = 0 there, so the cubic is −2 = 0
		name: 'Through a missing point',
		at: (t) => {
			const s = 0.3 * Math.sin(2 * Math.PI * t);
			return [4 / 27 + s * 0.3, 4 / 3 + s * 0.5, 1 + s * 0.4];
		},
		period: 18,
	},
];

interface Track {
	slot: number; // colour and mesh slot, 0..2
	pos: V3;
	trail: V3[];
}

// Figure 7: the fibre explorer. A target point moves through target space;
// its real preimages, found from the cubic, move in source space. Crossing
// Q = 0, two of them run off to infinity or come back from it.
export function fibresFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		'Following a fibre: preimages that leave through infinity',
		`Right: target space with the quartic surface ${tex`Q = 0`} (violet glass) and the curve ${tex`(4/(27c^2), 4/(3c), c)`}, drawn in red, of points that ${tex`F`} misses entirely. Left: source space, where every real preimage of the white target point is shown, recomputed each frame from the cubic, with its recent trail; each keeps its colour while it exists. When the target crosses ${tex`Q = 0`} from the green side (${tex`Q < 0`}) to the violet side (${tex`Q > 0`}), two preimages accelerate away and leave through infinity; going back, they return from infinity. They never meet, because ${tex`F`} has no folds. Preimages outside the box are marked on its wall with their distance from the origin. The faint surface on the left, ${tex`Q(F(x, y, z)) = 0`}, is where the surviving preimage is at the moment its partners escape. <b>Along the a-axis</b> everything is explicit; <b>Through a missing point</b> passes ${tex`(4/27, 4/3, 1)`}, where even the last preimage leaves. In <b>Free</b> mode the sliders move the target. Drag to turn both views.`,
	);
	const tw = twin(fig.body, HEIGHT, {
		left: [new THREE.Vector3(0, 0, 5.5), 30],
		right: [new THREE.Vector3(-0.1, 0, 0), 6.4],
		dir: new THREE.Vector3(1.0, -1.35, 0.55),
	});
	frame(tw, 'left', SRC, ['x', 'y', 'z'], [[-4, 0, 4], [-4, 0, 4], [0, 4, 8, 12]]);
	frame(tw, 'right', TGT, ['a', 'b', 'c'], [[-0.5, 0, 0.5], [-1, 0, 1], [-1, 0, 1]]);
	titles(tw, 'source: the real preimages', 'target: (a, b, c) and the surface Q = 0');

	// Target space: the membrane, the missing curve, the a-axis
	const membrane = new THREE.Mesh(new THREE.BufferGeometry(), glass('#b48cf2', 0.2));
	membrane.renderOrder = 2;
	tw.right.scene.add(membrane);
	const missPts: THREE.Vector3[] = [];
	for (let c = 0.89; c <= 1.5; c += 0.01) missPts.push(new THREE.Vector3(4 / (27 * c * c), 4 / (3 * c), c));
	tw.right.scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(missPts), 60, 0.012, 8), new THREE.MeshBasicMaterial({ color: '#f07a6e' })));
	tw.tag('right', 'missed by F', 'pt').at(missPts[Math.floor(missPts.length * 0.75)]);
	tw.tag('right', 'Q = 0', 'axis').at(new THREE.Vector3(0.05, -1.2, 1.0));
	tw.right.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(TGT.min[0], 0, 0), new THREE.Vector3(TGT.max[0], 0, 0)]), new THREE.LineBasicMaterial({ color: '#3a3a4a' })));
	const targetMark = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.4 }));
	tw.right.scene.add(targetMark);
	const pathGeo = new THREE.BufferGeometry();
	const pathLine = new THREE.Line(pathGeo, new THREE.LineBasicMaterial({ color: '#d6d6e0', transparent: true, opacity: 0.45 }));
	tw.right.scene.add(pathLine);

	// Source space: the surface Q∘F = 0, the preimages and their trails
	const srcMembrane = new THREE.Mesh(new THREE.BufferGeometry(), glass('#b48cf2', 0.06));
	// both surfaces take a few hundred milliseconds: build them when the figure comes near
	onceNear(fig.root, () => {
		membrane.geometry = quarticSurface(TGT, 180, gradQ);
		srcMembrane.geometry = isosurface(QF, gradQF, SRC, 72);
	});
	srcMembrane.renderOrder = 2;
	tw.left.scene.add(srcMembrane);
	const dots = SHEET.map((c) => {
		const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4 }));
		tw.left.scene.add(m);
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
		const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.75 }));
		line.frustumCulled = false;
		tw.left.scene.add(line);
		const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 16), new THREE.MeshBasicMaterial({ color: c }));
		tw.left.scene.add(cone);
		return { m, line, cone, tag: tw.tag('left', '', 'far') };
	});

	let tracks: Track[] = [];
	let mode = 0, t = 0, playing = true, speed = 1;
	const free: V3 = [-0.25, 0, 0];
	let target: V3 = PATHS[0].at(0);

	function drawPath(): void {
		const pts = mode < PATHS.length ? Array.from({ length: 241 }, (_, i) => new THREE.Vector3(...PATHS[mode].at(i / 240))) : [];
		pathGeo.setFromPoints(pts);
	}

	// Match the new preimages to the live tracks (nearest first); the rest are born or escape
	function update(): void {
		const pre = preimages(...target);
		const pairs: [number, number, number][] = [];
		tracks.forEach((tr, i) => pre.forEach((p, j) => pairs.push([Math.hypot(p[0] - tr.pos[0], p[1] - tr.pos[1], p[2] - tr.pos[2]), i, j])));
		pairs.sort((s, u) => s[0] - u[0]);
		const usedT = new Set<number>(), usedP = new Set<number>();
		const next: Track[] = [];
		for (const [d, i, j] of pairs) {
			if (usedT.has(i) || usedP.has(j)) continue;
			if (d > 1.5 + 0.5 * Math.hypot(...tracks[i].pos)) continue; // a jump: not the same preimage
			usedT.add(i);
			usedP.add(j);
			const tr = tracks[i];
			tr.pos = pre[j];
			tr.trail.push(pre[j]);
			if (tr.trail.length > TRAIL) tr.trail.shift();
			next.push(tr);
		}
		pre.forEach((p, j) => {
			if (usedP.has(j)) return;
			const slot = [0, 1, 2].find((s) => !next.some((tr) => tr.slot === s))!;
			next.push({ slot, pos: p, trail: [p] });
		});
		tracks = next;
	}

	// Where the segment from the box centre to p leaves the box (p itself if inside)
	const centre = new THREE.Vector3(...SRC.min).add(new THREE.Vector3(...SRC.max)).multiplyScalar(0.5);
	function clampToBox(p: V3): [THREE.Vector3, boolean] {
		let s = 1;
		for (let k = 0; k < 3; k++) {
			const d = p[k] - centre.getComponent(k);
			const lim = d > 0 ? SRC.max[k] - centre.getComponent(k) : SRC.min[k] - centre.getComponent(k);
			if (Math.abs(d) > 1e-12) s = Math.min(s, lim / d);
		}
		const v = new THREE.Vector3(...p).sub(centre).multiplyScalar(s).add(centre);
		return [v, s < 1];
	}

	function render(): void {
		targetMark.position.set(...target);
		dots.forEach((d, s) => {
			const tr = tracks.find((u) => u.slot === s);
			d.m.visible = d.line.visible = d.cone.visible = !!tr;
			d.tag.at(null);
			if (!tr) return;
			const [p, outside] = clampToBox(tr.pos);
			d.m.visible = !outside;
			d.m.position.copy(p);
			d.cone.visible = outside;
			if (outside) {
				d.cone.position.copy(p);
				d.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...tr.pos).sub(centre).normalize());
				d.tag.el.textContent = `|p| = ${num(Math.hypot(...tr.pos), 1)}`;
				d.tag.at(p);
			}
			const arr = d.line.geometry.attributes.position as THREE.BufferAttribute;
			const pts = tr.trail.map((q) => clampToBox(q)[0]);
			pts.forEach((q, i) => arr.setXYZ(i, q.x, q.y, q.z));
			arr.needsUpdate = true;
			d.line.geometry.setDrawRange(0, pts.length);
		});
		tw.render();

		const [a, b, c] = target;
		const q = quartic(a, b, c);
		const roots = cubicRoots(q, 4 - 3 * b * c, -2 * c);
		const root = (r: { re: number; im: number }): string => (r.im === 0 ? num(r.re, 3) : `${num(r.re, 2)}${r.im < 0 ? '−' : '+'}${num(Math.abs(r.im), 2)}i`);
		const sorted = [...tracks].sort((u, v) => u.pos[0] - v.pos[0]);
		panel.innerHTML = `<div class="blk">
			<div class="h">target</div>
			<div>(a, b, c) = <b>(${num(a, 3)}, ${num(b, 3)}, ${num(c, 3)})</b></div>
			<div>Q = <b style="color:${q < 0 ? '#5fd3a6' : '#b48cf2'}">${num(q, 4)}</b> <span class="dim">· 4 − 3bc = ${num(4 - 3 * b * c, 3)}</span></div>
			<div>roots x: ${roots.length ? roots.map(root).join(', ') : '<b>none</b>'}</div>
			</div><div class="blk">
			<div class="h">${tracks.length} real preimage${tracks.length === 1 ? '' : 's'}</div>
			${sorted.map((tr) => `<div><i style="background:${SHEET[tr.slot]}"></i>(${tr.pos.map((v) => num(v, 2)).join(', ')}) <span class="dim">|p| ${num(Math.hypot(...tr.pos), 1)}</span></div>`).join('') || '<div class="dim">none: this point is not in the image</div>'}</div>`;
		out.textContent = mode < PATHS.length ? `${PATHS[mode].name.toLowerCase()} · lap ${(t * 100).toFixed(0)}%` : 'free target';
	}

	// --- Controls
	const modeBtns: HTMLButtonElement[] = [];
	const setMode = (m: number): void => {
		mode = m;
		modeBtns.forEach((b, i) => b.classList.toggle('on', i === m));
		tracks = [];
		t = 0;
		target = m < PATHS.length ? PATHS[m].at(0) : [...free];
		drawPath();
		update();
	};
	PATHS.forEach((p, i) => modeBtns.push(button(fig.controls, p.name, () => setMode(i))));
	modeBtns.push(button(fig.controls, 'Free', () => setMode(PATHS.length)));
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	slider(fig.controls, 'speed', { min: 0.25, max: 2, step: 0.25, value: 1, format: (v) => `${v}×` }, (v) => (speed = v));
	const freeSliders = (['a', 'b', 'c'] as const).map((name, k) =>
		slider(fig.controls, name, { min: TGT.min[k], max: TGT.max[k], step: 0.005, value: free[k], format: (v) => num(v, 3) }, (v) => {
			free[k] = v;
			if (mode !== PATHS.length) setMode(PATHS.length);
			target = [...free];
			update();
		}),
	);
	spacer(fig.controls);
	const out = readout(fig.controls);
	const panel = document.createElement('div');
	panel.className = 'jac-panel';
	fig.body.appendChild(panel);

	setMode(0);
	whenVisible(tw.renderer.domElement, (_t, dt) => {
		if (playing && mode < PATHS.length) {
			// sub-steps keep the tracking smooth when preimages move fast
			const steps = 6;
			for (let i = 0; i < steps; i++) {
				t = (t + (dt * speed) / PATHS[mode].period / steps) % 1;
				target = PATHS[mode].at(t);
				update();
			}
			target.forEach((v, k) => {
				freeSliders[k].value = String(v);
				(freeSliders[k].nextElementSibling as HTMLOutputElement).textContent = num(v, 3);
			});
			free.splice(0, 3, ...target);
		}
		render();
	});
}
