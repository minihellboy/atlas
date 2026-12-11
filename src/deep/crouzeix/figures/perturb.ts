import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, slider } from '../../figure';
import { select, studyFigure } from '../../study';
import { contourSegments, grcar, jordan, mulberry32, randomGaussian, toeplitz, toMsg, type CMat } from '../math';
import type { Job, Reply } from '../worker';
import { axesCross, C, drawEigs, label, num, planeView, sci, spawn, TE_17_7, whenNear, type PlaneView } from './common';

const PRESETS: { name: string; make: () => CMat; view: [number, number, number] }[] = [
	{ name: 'Jordan block, n = 12', make: () => jordan(12), view: [0, 0, 1.25] },
	{ name: 'Grcar, n = 32', make: () => grcar(32), view: [1.2, 0, 2.6] },
	{ name: 'Toeplitz z⁻¹ + z²/4, n = 32', make: () => toeplitz(32, { [-1]: 1, 2: 0.25 }), view: [0, 0, 1.9] },
	{ name: 'Trefethen–Embree (17.7)', make: TE_17_7, view: [-2.6, -0.5, 3.6] },
	{ name: 'Random, n = 32', make: () => randomGaussian(32, mulberry32(4)), view: [0, 0, 1.7] },
];

// Figure 2: the ε-pseudospectrum as the union of the spectra of all A + E with
// ‖E‖ ≤ ε. Random perturbations of norm exactly ε, their eigenvalues computed by
// the QR algorithm in a worker, fall inside the level curve σ_min(zI − A) = ε.
export function perturbFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Pseudospectra are where perturbed eigenvalues go',
		`For each of up to 600 random complex matrices ${tex`E`}, scaled to ${tex`\|E\| = \varepsilon`}, the eigenvalues of ${tex`A + E`} (small blue dots) are computed by the shifted QR algorithm in a background worker. The orange curve is the level set ${tex`\sigma_{\min}(zI - A) = \varepsilon`} from the same grid computation as Figure 1. Every perturbed eigenvalue lies inside it, as the definition requires, and the readout checks this point by point. For the Jordan block the eigenvalues move a distance of order ${tex`\varepsilon^{1/n}`}: at ${tex`\varepsilon = 10^{-8}`} and ${tex`n = 12`} that is ${tex`10^{-2/3} \approx 0.2`}, about ${tex`2 \times 10^7`} times the size of the perturbation. For the random matrix they barely move.`,
	);
	const grid = document.createElement('div');
	grid.className = 'cz-grid';
	fig.body.appendChild(grid);
	const S = 520;
	const BOX = { l: 44, t: 10, w: 466, h: 466 };
	const svg = el('svg', { viewBox: `0 0 ${S} ${S + 14}`, role: 'img', 'aria-label': 'Eigenvalues of random perturbations and a pseudospectrum' }, grid);
	const side = document.createElement('div');
	side.className = 'cz-side';
	grid.appendChild(side);

	let preset = 0;
	let logEps = -8;
	let A = PRESETS[0].make();
	let view: PlaneView;
	let values: Float32Array | null = null;
	let meta: Extract<Reply, { type: 'meta' }> | null = null;
	const res = 110;
	const cloud: number[] = [];
	let worst = 0, far = 0, done = false, count = 0;
	let worker: Worker | null = null;
	let gridId = 0, pertId = 0, seed = 1;

	function setView(): void {
		svg.replaceChildren();
		const [cx, cy, h] = PRESETS[preset].view;
		view = planeView(svg, BOX, [cx, cy], h);
	}

	function startGrid(): void {
		values = null;
		meta = null;
		gridId++;
		const [x0, x1, y0, y1] = view.range;
		const job: Job = { type: 'grid', id: gridId, mat: toMsg(A), box: [x0, x1, y0, y1], nx: res, ny: res };
		worker!.postMessage(job);
	}

	function startPerturb(more = false): void {
		if (!more) {
			cloud.length = 0;
			worst = far = 0;
			count = 0;
		}
		done = false;
		pertId++;
		seed++;
		const per = A.n > 16 ? 150 : 300;
		count += per;
		const job: Job = { type: 'perturb', id: pertId, mat: toMsg(A), eps: 10 ** logEps, count: per, seed };
		worker!.postMessage(job);
	}

	function onReply(r: Reply): void {
		if (r.type === 'meta' && r.id === gridId) meta = r;
		else if (r.type === 'rows' && r.id === gridId) {
			values ??= new Float32Array(res * res);
			values.set(r.values, r.row0 * res);
		} else if (r.type === 'perturb' && r.id === pertId) {
			for (let k = 0; k < r.re.length; k++) cloud.push(r.re[k], r.im[k]);
			worst = Math.max(worst, r.worst);
			far = Math.max(far, r.far);
			done = r.done;
		} else return;
		draw();
	}

	function draw(): void {
		view.g.replaceChildren();
		axesCross(view);
		if (values) {
			const sx = view.box.w / (res - 1), sy = view.box.h / (res - 1);
			const seg = contourSegments(values, res, res, logEps);
			let d = '';
			for (let k = 0; k < seg.length; k += 4) d += `M${(view.box.l + seg[k] * sx).toFixed(1)},${(view.box.t + seg[k + 1] * sy).toFixed(1)}L${(view.box.l + seg[k + 2] * sx).toFixed(1)},${(view.box.t + seg[k + 3] * sy).toFixed(1)}`;
			el('path', { d, stroke: '#f0a04e', 'stroke-width': 1.6, fill: 'none' }, view.g);
		}
		let d = '';
		for (let k = 0; k < cloud.length; k += 2) {
			const x = view.X(cloud[k]), y = view.Y(cloud[k + 1]);
			if (x < BOX.l || x > BOX.l + BOX.w || y < BOX.t || y > BOX.t + BOX.h) continue;
			d += `M${x.toFixed(1)},${y.toFixed(1)}h0.01`;
		}
		el('path', { d, stroke: C.blue, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.7 }, view.g);
		if (meta) drawEigs(view, meta.eigRe, meta.eigIm, 3.2);
		if (!values) label(view.g, BOX.l + 10, BOX.t + 20, 'computing σ_min on the grid…', 12, C.muted);
		const eps = 10 ** logEps;
		const n = A.n;
		const kappa = meta?.kappa ?? NaN;
		side.innerHTML = `<h3>${PRESETS[preset].name}</h3>
			<dl>
				<dt>ε</dt><dd>${sci(eps, 0)}</dd>
				<dt>perturbations</dt><dd>${cloud.length / 2 / n} of ${count}${done ? '' : ' …'}</dd>
				<dt>largest move</dt><dd>${cloud.length ? sci(far, 2) : '…'} ${cloud.length ? `= ${num(far / eps, 1)} ε` : ''}</dd>
				${preset === 0 ? `<dt>ε^(1/n)</dt><dd>${num(eps ** (1 / n), 4)}</dd>` : ''}
				<dt>Bauer–Fike εκ(V)</dt><dd>${meta ? (Number.isFinite(kappa) ? sci(eps * kappa, 2) : '∞: no bound') : '…'}</dd>
				<dt>max σ_min(zI−A)/ε</dt><dd>${cloud.length ? `${num(worst, 4)} <span class="${worst <= 1 + 1e-6 ? 'cz-ok' : 'cz-bad'}">${worst <= 1 + 1e-6 ? '✓ all inside σ_ε(A)' : '✗'}</span>` : '…'}</dd>
			</dl>
			<ul class="cz-key"><li><i class="dot" style="background:${C.gold}"></i>eigenvalues of A</li><li><i class="dot" style="background:${C.blue}"></i>eigenvalues of A + E, ‖E‖ = ε</li><li><i style="background:#f0a04e"></i>σ_min(zI − A) = ε</li></ul>`;
	}

	select(fig.controls, 'matrix', PRESETS.map((p) => p.name), (i) => {
		preset = i;
		A = PRESETS[i].make();
		setView();
		startGrid();
		startPerturb();
		draw();
	});
	slider(fig.controls, 'ε', { min: -10, max: -1, step: 1, value: logEps, format: (v) => `10${v < 0 ? '⁻' : ''}${String(Math.abs(v)).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}` }, (v) => {
		logEps = v;
		if (worker) startPerturb();
		draw();
	});
	button(fig.controls, 'More perturbations', () => {
		if (worker && count < 600 * (A.n > 16 ? 0.5 : 1) + 1) startPerturb(true);
	});

	setView();
	draw();
	whenNear(fig.root, () => {
		worker = spawn();
		worker.onmessage = (e: MessageEvent<Reply>) => onReply(e.data);
		startGrid();
		startPerturb();
	});
}
