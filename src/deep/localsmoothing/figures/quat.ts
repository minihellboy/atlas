import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, figure, readout, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { gram, gramRows, QI, QJ, QK, qconj, qexp, qmul, qnorm, qscale, rng, type Quat } from '../math';
import { choice } from './common';

// Figure 6: the Gram rows of Section 2.3. For a quaternionic column χ = (χ₀, χ₁)
// the real tensor of A = χχ* is the Gram matrix of the six rows ē_α χ_µ =
// χ_µ, −iχ_µ, −jχ_µ in R⁴ = ℍ. Right multiplication of every row by one unit
// quaternion g is an isometry of ℍ applied to all rows, so the Gram matrix is
// unchanged; left multiplication χ_µ ↦ gχ_µ is not of that form and changes it.
// The 3D view is the orthogonal shadow of S³ on Im ℍ = span(i, j, k).

const H3 = 400;
const NAMES = ['Q₀', '−iQ₀', '−jQ₀', 'Q₁', '−iQ₁', '−jQ₁'];
const COLS = ['#6fb3f2', '#6fb3f2', '#6fb3f2', '#f2c14e', '#f2c14e', '#f2c14e'];

export function quatFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Three rows per coordinate, and the unit quaternion that leaves their Gram matrix alone',
		`Two quaternions ${tex`Q_0 = \chi_0`}, ${tex`Q_1 = \chi_1`} give six rows ${tex`Q, -iQ, -jQ`} in ${tex`\H = \R^4`}; the table is their Gram matrix ${tex`\operatorname{Re}(r\,\bar s)`}, which is the real tensor ${tex`\operatorname{Re}(\bar e_\alpha A_{\mu\nu} e_\beta)`} of ${tex`A = \chi\chi^*`}. <b>Right</b> multiplies every ${tex`\chi_\mu`} by ${tex`g = e^{tu}`}: each row moves on a great circle of ${tex`S^3`} (all of them Clifford parallel) and the table does not change. <b>Left</b> replaces ${tex`\chi_\mu`} by ${tex`g\chi_\mu`}: some entries pairing different ${tex`\mu`} change (cells outlined in red). The 3D view is the shadow of the unit sphere ${tex`S^3`} on ${tex`\operatorname{Im}\H`}, rows scaled to length 1; dot size grows with the real coordinate. Drag to turn.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'lsm-quat';
	fig.body.appendChild(wrap);
	const view = document.createElement('div');
	view.className = 'lsm-quat-view';
	wrap.appendChild(view);
	const side = document.createElement('div');
	side.className = 'lsm-quat-side';
	wrap.appendChild(side);

	// --- three.js scene -------------------------------------------------------------
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#0f0f15');
	view.appendChild(renderer.domElement);
	const overlay = document.createElement('div');
	overlay.className = 'lsm-overlay';
	view.appendChild(overlay);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
	camera.position.set(2.6, -3.4, 2.2);
	camera.up.set(0, 0, 1);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;
	scene.add(new THREE.AmbientLight('#ffffff', 1.1));
	const sun = new THREE.DirectionalLight('#ffffff', 1.8);
	sun.position.set(3, -4, 6);
	scene.add(sun);

	// The unit ball: three great circles and the i, j, k axes
	const circle = (f: (a: number) => THREE.Vector3, color: string, opacity = 1): THREE.Line => {
		const pts = Array.from({ length: 129 }, (_, k) => f((2 * Math.PI * k) / 128));
		const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
		scene.add(line);
		return line;
	};
	circle((a) => new THREE.Vector3(Math.cos(a), Math.sin(a), 0), '#2e2e3c');
	circle((a) => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), '#2e2e3c');
	circle((a) => new THREE.Vector3(0, Math.cos(a), Math.sin(a)), '#2e2e3c');
	const axisPts = [-1.25, 0, 0, 1.25, 0, 0, 0, -1.25, 0, 0, 1.25, 0, 0, 0, -1.25, 0, 0, 1.25];
	const axG = new THREE.BufferGeometry();
	axG.setAttribute('position', new THREE.Float32BufferAttribute(axisPts, 3));
	scene.add(new THREE.LineSegments(axG, new THREE.LineBasicMaterial({ color: '#3a3a48' })));

	const tags: { el: HTMLSpanElement; p: THREE.Vector3 }[] = [];
	const tag = (text: string, cls: string, p: THREE.Vector3): { el: HTMLSpanElement; p: THREE.Vector3 } => {
		const el = document.createElement('span');
		el.textContent = text;
		el.className = cls;
		overlay.appendChild(el);
		const t = { el, p: p.clone() };
		tags.push(t);
		return t;
	};
	tag('i', 'axis', new THREE.Vector3(1.32, 0, 0));
	tag('j', 'axis', new THREE.Vector3(0, 1.32, 0));
	tag('k', 'axis', new THREE.Vector3(0, 0, 1.32));

	const dots = COLS.map((c) => {
		const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
		scene.add(m);
		return m;
	});
	const spokes = COLS.map((c) => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
		const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.55 }));
		scene.add(l);
		return l;
	});
	const orbits = COLS.map((c) => circle(() => new THREE.Vector3(), c, 0.3));
	const labels = NAMES.map((s) => tag(s, 'pt', new THREE.Vector3()));

	// --- The algebra ----------------------------------------------------------------
	let seed = 4;
	let chi: Quat[] = [];
	let G0: number[][] = [];
	const u: Quat = [0, 0.48, 0.6, 0.64]; // unit pure quaternion, g(t) = e^{tu}
	let mode: 'right' | 'left' = 'right';
	let t = 0, playing = true;

	const rowsAt = (g: Quat): Quat[] => gramRows(chi.map((q) => (mode === 'right' ? qmul(q, g) : qmul(g, q))));

	// Gram table
	const table = document.createElement('table');
	table.className = 'lsm-gram';
	side.appendChild(table);
	const head = `<tr><th></th>${NAMES.map((s) => `<th>${s}</th>`).join('')}</tr>`;
	table.innerHTML = head + NAMES.map((s, i) => `<tr><th>${s}</th>${NAMES.map((_, j) => `<td data-i="${i}" data-j="${j}"></td>`).join('')}</tr>`).join('');
	const cells = [...table.querySelectorAll<HTMLTableCellElement>('td')];
	const checks = document.createElement('div');
	checks.className = 'lsm-checks';
	side.appendChild(checks);

	const fmt2 = (v: number): string => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2).replace('-', '−'));
	const toV = (q: Quat): THREE.Vector3 => new THREE.Vector3(q[1], q[2], q[3]);

	const newChi = (): void => {
		const R = rng(seed);
		const rq = (): Quat => {
			const q: Quat = [R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5];
			return qscale(q, (0.8 + 0.5 * R()) / qnorm(q));
		};
		chi = [rq(), rq()];
		G0 = gram(gramRows(chi));
		// Identity checks with a random c = c₁ + k c₂ ∈ ℂ_k
		const c: Quat = [R() - 0.5, 0, 0, R() - 0.5];
		const ici = qmul(qmul(qscale(QI, -1), c), QI);
		const ci = qmul(c, QI);
		const err = (a: Quat, b: Quat): number => Math.max(...a.map((x, k) => Math.abs(x - b[k])));
		const ok = (e: number): string => (e < 1e-12 ? '<span class="ok">✓</span>' : `<span class="bad">${e.toExponential(1)}</span>`);
		const f = (x: number): string => x.toFixed(2).replace('-', '−');
		checks.innerHTML = [
			`ij = k ${ok(err(qmul(QI, QJ), QK))} · ki = j ${ok(err(qmul(QK, QI), QJ))} · i² = j² = k² = −1 ${ok(Math.max(err(qmul(QI, QI), [-1, 0, 0, 0]), err(qmul(QJ, QJ), [-1, 0, 0, 0]), err(qmul(QK, QK), [-1, 0, 0, 0])))}`,
			`c = ${f(c[0])} ${c[3] < 0 ? '−' : '+'} ${Math.abs(c[3]).toFixed(2)}k ∈ ℂ_k:  −i c i = c̄ ${ok(err(ici, qconj(c)))}`,
			`P = c ∈ ℂ_k ⇒ P i = ${f(ci[1])}i ${ci[2] < 0 ? '−' : '+'} ${Math.abs(ci[2]).toFixed(2)}j ∈ span(i, j) ${ok(Math.abs(ci[0]) + Math.abs(ci[3]))}`,
		].map((s) => `<div>${s}</div>`).join('');
		setOrbits();
	};

	const setOrbits = (): void => {
		// r(t) = cos t · r(1) + sin t · r(u): every row moves on a great circle of S³
		const A = rowsAt([1, 0, 0, 0]), B = rowsAt(u);
		orbits.forEach((o, k) => {
			const s = 1 / qnorm(A[k]);
			const pts = Array.from({ length: 129 }, (_, m) => {
				const a = (2 * Math.PI * m) / 128;
				return new THREE.Vector3((A[k][1] * Math.cos(a) + B[k][1] * Math.sin(a)) * s, (A[k][2] * Math.cos(a) + B[k][2] * Math.sin(a)) * s, (A[k][3] * Math.cos(a) + B[k][3] * Math.sin(a)) * s);
			});
			o.geometry.setFromPoints(pts);
		});
	};

	const update = (): void => {
		const g = qexp(u, t);
		const rows = rowsAt(g);
		rows.forEach((r, k) => {
			const q = qscale(r, 1 / qnorm(r));
			const v = toV(q);
			dots[k].position.copy(v);
			dots[k].scale.setScalar(0.6 + 0.6 * (q[0] + 1));
			const pos = spokes[k].geometry.getAttribute('position') as THREE.BufferAttribute;
			pos.setXYZ(1, v.x, v.y, v.z);
			pos.needsUpdate = true;
			labels[k].p.copy(v).multiplyScalar(1.08);
		});
		const Gt = gram(rows);
		let dmax = 0;
		cells.forEach((cell, idx) => {
			const i = Math.floor(idx / 6), j = idx % 6;
			const v = Gt[i][j], d = Math.abs(v - G0[i][j]);
			dmax = Math.max(dmax, d);
			cell.textContent = fmt2(v);
			const a = Math.min(1, Math.abs(v) / 1.6);
			cell.style.background = v > 0 ? `rgba(242,193,78,${0.08 + 0.4 * a})` : `rgba(111,179,242,${0.08 + 0.4 * a})`;
			cell.classList.toggle('moved', d > 1e-9);
		});
		out.textContent = `g = exp(tu), t = ${(t % (2 * Math.PI)).toFixed(2)} · ${mode === 'right' ? 'χ ↦ χg' : 'χ ↦ gχ'} · max |G(t) − G(0)| = ${dmax.toExponential(1)}`;
	};

	// --- Controls and loop -------------------------------------------------------------
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	choice<'right' | 'left'>(fig.controls, [['right', 'Right: χ ↦ χg'], ['left', 'Left: χ ↦ gχ']], mode, (v) => {
		mode = v;
		setOrbits();
		update();
	});
	button(fig.controls, 'New χ', () => {
		seed++;
		newChi();
		update();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	let Wd = 600;
	const resize = (): void => {
		Wd = Math.max(260, view.clientWidth);
		const h = Math.min(H3, Math.max(280, Wd * 0.8));
		renderer.setSize(Wd, h);
		overlay.style.height = `${h}px`;
		camera.aspect = Wd / h;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(view);
	resize();

	const v = new THREE.Vector3();
	const render = (): void => {
		controls.update();
		renderer.render(scene, camera);
		const h = renderer.domElement.clientHeight;
		for (const tg of tags) {
			v.copy(tg.p).project(camera);
			const x = ((v.x + 1) / 2) * Wd, y = ((1 - v.y) / 2) * h;
			tg.el.style.transform = `translate(${x + 6}px, ${y - 6}px) translate(0, -50%)`;
		}
	};

	newChi();
	update();
	whenVisible(fig.root, (_, dt) => {
		if (playing) {
			t += dt * 0.5;
			update();
		}
		render();
	});
}
