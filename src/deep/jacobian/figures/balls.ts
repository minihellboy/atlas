import * as THREE from 'three';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { F, preimages, type V3 } from '../math';
import { num, SHEET } from './common';
import { frame, glass, meshVolume, titles, twin, type Box } from './scene3';
import { tex } from '../../../tex';

const HEIGHT = 500;
const SRC: Box = { min: [-1.8, -2.2, -1], max: [1.8, 2.2, 9.5] };
const TGT: Box = { min: [-1.2, -2.2, -2.2], max: [0.6, 2.2, 2.2] };
const S_MIN = 0.36, S_MAX = 0.6;

// The three points over (−s², 0, 0), sorted by x: −γ(s), (0, 0, −s²), γ(s)
// with γ(s) = (1/(2s), −3s, 26s²)
const triple = (s: number): V3[] => [[-1 / (2 * s), 3 * s, 26 * s * s], [0, 0, -s * s], [1 / (2 * s), -3 * s, 26 * s * s]];

// Figure 4: balls around the three points of one fibre and their images,
// which all contain the common image point. Each image has twice the volume
// (|det J| = 2); together they cover less than the sum, because they overlap.
export function ballsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Three balls, three images, one shared point',
		`Left, source space: balls of radius ${tex`r`} around the three points ${tex`(-1/(2s), 3s, 26s^2)`}, ${tex`(0, 0, -s^2)`} and ${tex`(1/(2s), -3s, 26s^2)`}, and the curves they travel along as ${tex`s`} varies (${tex`s = \tfrac12`} gives the announced points). Right, target space: the image of each ball under ${tex`F`}, computed by pushing a sphere of 24,320 triangles through ${tex`F`}. All three images contain the single point ${tex`(-s^2, 0, 0)`} on the ${tex`a`}-axis. Each image is a smooth deformed ball with exactly twice the volume of its source; the readout measures the triangle meshes and gets ${tex`-2`}, up to the error of the triangulation (from a few parts in ten thousand for small balls to 0.2% at ${tex`r = 0.25`}); the sign records that ${tex`F`} reverses orientation. The middle ball stays nearly round; the outer two are flattened into wide sheets, since there ${tex`J`} stretches by about 10 in one direction and squeezes by about 50 in another. When the animation holds still, the figure estimates how much the three images overlap, by sampling each ball (since ${tex`|\det J|`} is constant, uniform points in a ball go to uniform points in its image) and counting, for each image point, how many of the balls contain one of its preimages. Drag to turn both views.`,
	);
	const tw = twin(fig.body, HEIGHT, {
		left: [new THREE.Vector3(0, 0, 4.2), 21],
		right: [new THREE.Vector3(-0.3, 0, 0), 8.6],
	});
	frame(tw, 'left', SRC, ['x', 'y', 'z'], [[-1, 0, 1], [-2, 0, 2], [0, 3, 6, 9]]);
	frame(tw, 'right', TGT, ['a', 'b', 'c'], [[-1, 0], [-2, 0, 2], [-2, 0, 2]]);
	titles(tw, 'source space (x, y, z)', 'target space (a, b, c) = F(x, y, z)');

	// The family curves in source space, and the a-axis in target space
	const curvePts = (k: number): THREE.Vector3[] => Array.from({ length: 80 }, (_, i) => new THREE.Vector3(...triple(0.33 + (i / 79) * 0.32)[k]));
	for (let k = 0; k < 3; k++)
		tw.left.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePts(k)), new THREE.LineBasicMaterial({ color: SHEET[k], transparent: true, opacity: 0.45 })));
	tw.right.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.2, 0, 0), new THREE.Vector3(0.6, 0, 0)]), new THREE.LineBasicMaterial({ color: '#8a8a9a' })));
	const hitMark = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
	tw.right.scene.add(hitMark);
	const hitTag = tw.tag('right', '', 'pt');

	// One unit sphere, reused: source balls are scaled copies, images are pushed through F
	const unit = new THREE.SphereGeometry(1, 128, 96); // 24,320 triangles
	const base = unit.attributes.position.array as Float32Array;
	const index = unit.index!.array;
	const balls = SHEET.map((c) => {
		const src = new THREE.Mesh(unit.clone(), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.15 }));
		const img = new THREE.Mesh(unit.clone(), glass(c, 0.42));
		const edge = new THREE.Mesh(img.geometry, new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.08 }));
		tw.left.scene.add(src);
		tw.right.scene.add(img, edge);
		return { src, img, tag: tw.tag('left', '', 'pt') };
	});

	let s = 0.5, r = 0.15, playing = true;
	const ratios: number[] = [0, 0, 0];
	let centres = triple(s);

	function rebuild(): void {
		centres = triple(s);
		const f = [0, 0, 0];
		balls.forEach((b, k) => {
			const c = centres[k];
			const sp = b.src.geometry.attributes.position as THREE.BufferAttribute;
			const ip = b.img.geometry.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < base.length; i += 3) {
				const x = c[0] + r * base[i], y = c[1] + r * base[i + 1], z = c[2] + r * base[i + 2];
				sp.array[i] = x;
				sp.array[i + 1] = y;
				sp.array[i + 2] = z;
				F(x, y, z, f);
				ip.array[i] = f[0];
				ip.array[i + 1] = f[1];
				ip.array[i + 2] = f[2];
			}
			sp.needsUpdate = ip.needsUpdate = true;
			b.src.geometry.computeVertexNormals();
			b.img.geometry.computeVertexNormals();
			b.src.geometry.computeBoundingSphere();
			b.img.geometry.computeBoundingSphere();
			ratios[k] = meshVolume(ip.array, index) / meshVolume(sp.array, index);
			b.tag.el.textContent = ['−γ(s)', '(0, 0, −s²)', 'γ(s)'][k];
			b.tag.at(new THREE.Vector3(...c).add(new THREE.Vector3(0, 0, r + 0.25)));
		});
		hitMark.position.set(-s * s, 0, 0);
		hitTag.el.textContent = `(−s², 0, 0) = (${num(-s * s, 3)}, 0, 0)`;
		hitTag.at(new THREE.Vector3(-s * s, 0, 0.3));
		resetOverlap();
	}

	// --- Overlap: vol(∪ images) = Σᵢ ∫ over image i of 1/m, where m(q) counts the balls
	// holding a preimage of q. Uniform points of ball i map to uniform points of image i.
	let sumInv = [0, 0, 0], count = 0, hist = [0, 0, 0, 0];
	function resetOverlap(): void {
		sumInv = [0, 0, 0];
		count = 0;
		hist = [0, 0, 0, 0];
	}
	function sampleOverlap(n: number): void {
		const f = [0, 0, 0];
		for (let t = 0; t < n; t++) {
			for (let k = 0; k < 3; k++) {
				let d: V3;
				do d = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
				while (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > 1);
				const c = centres[k];
				F(c[0] + r * d[0], c[1] + r * d[1], c[2] + r * d[2], f);
				let m = 0;
				for (const p of preimages(f[0], f[1], f[2])) if (centres.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= r)) m++;
				m = Math.max(1, m); // the point itself is always one; guards against a lost root
				sumInv[k] += 1 / m;
				hist[m]++;
			}
			count++;
		}
	}

	// --- Motion: glide between values of s, hold still to measure
	const STOPS = [0.5, 0.4, 0.57, 0.45, 0.6, 0.38];
	let stop = 0, phase = 0; // phase in [0, 1) glides, [1, 1 + HOLD) holds
	const GLIDE = 2.6, HOLD = 4.5;

	const play = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	const ss = slider(fig.controls, 's', { min: S_MIN, max: S_MAX, step: 0.01, value: s, format: (v) => v.toFixed(2) }, (v) => {
		s = v;
		playing = false;
		play.textContent = 'Play';
		rebuild();
	});
	slider(fig.controls, 'radius r', { min: 0.04, max: 0.25, step: 0.01, value: r, format: (v) => v.toFixed(2) }, (v) => {
		r = v;
		rebuild();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	const panel = document.createElement('div');
	panel.className = 'jac-panel';
	fig.body.appendChild(panel);

	rebuild();
	whenVisible(tw.renderer.domElement, (_t, dt) => {
		let moving = false;
		if (playing) {
			phase += dt / (phase < 1 ? GLIDE : 1);
			if (phase < 1) {
				const a = STOPS[stop], b = STOPS[(stop + 1) % STOPS.length], e = phase * phase * (3 - 2 * phase);
				s = a + (b - a) * e;
				moving = true;
				ss.value = String(s);
				(ss.nextElementSibling as HTMLOutputElement).textContent = s.toFixed(2);
				rebuild();
			} else if (phase >= 1 + HOLD) {
				phase = 0;
				stop = (stop + 1) % STOPS.length;
			}
		}
		if (!moving && count < 4000) sampleOverlap(60);
		tw.render();
		const V = (4 / 3) * Math.PI * r * r * r;
		const union = count ? (2 * (sumInv[0] + sumInv[1] + sumInv[2])) / count : NaN;
		const tot = hist[1] + hist[2] + hist[3] || 1;
		panel.innerHTML = `<div class="blk">
			<div class="h">volume of each image ÷ volume of its ball</div>
			${ratios.map((q, k) => `<div><i style="background:${SHEET[k]}"></i>${['−γ(s)', '(0, 0, −s²)', 'γ(s)'][k]}: <b>${q.toFixed(4)}</b></div>`).join('')}
			</div><div class="blk">
			<div class="h">overlap of the three images, in units of one ball V</div>
			<div>sum of the three: <b>6 V</b></div>
			<div>covered (union): <b>${count ? `${union.toFixed(2)} V` : '…'}</b> ${count && count < 4000 ? `<span class="dim">(${count * 3} samples)</span>` : count ? '<span class="dim">(12,000 samples)</span>' : ''}</div>
			<div class="dim">sampled image points lying in one image only: ${((100 * hist[1]) / tot).toFixed(0)}%, in two: ${((100 * hist[2]) / tot).toFixed(0)}%, in all three: ${((100 * hist[3]) / tot).toFixed(0)}%</div></div>`;
		out.textContent = `s = ${s.toFixed(3)} · r = ${r.toFixed(2)} · ball volume V = ${V.toExponential(2)}`;
	});
}
