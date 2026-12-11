import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button } from '../../figure';
import { select, studyFigure } from '../../study';
import { contourSegments, distToRange, normalPart, parseMatrix, schur, sigmaMinTriangular, toMsg, type CMat, type Schur } from '../math';
import type { Job, RangeMsg, Reply } from '../worker';
import { axesCross, big, C, drawEigs, heatColour, label, levelColour, num, planeView, sci, spawn, spectrumPresets, whenNear, type PlaneView } from './common';

const LEVELS = [-1, -2, -3, -4, -5, -6, -7, -8, -9, -10];

// Figure 1: one matrix, three regions. σ_min(zI − A) on a grid in a worker, its
// level curves (the ε-pseudospectra), the eigenvalues, and W(A) by Johnson's
// rotation; hover for the resolvent bounds at a point; the normal matrix with
// the same eigenvalues for contrast.
export function regionsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'One matrix, three regions',
		`Gold dots: the eigenvalues. Shading and coloured curves: ${tex`\sigma_{\min}(zI - A)`}, computed on a grid in the background (a Schur factorisation once, then inverse Lanczos at every point). The curves are its level sets at ${tex`\varepsilon = 10^{-1}, 10^{-2}, \dots`}: the boundaries of the ${tex`\varepsilon`}-pseudospectra, nested, the outermost being ${tex`10^{-1}`}. Blue: the numerical range ${tex`W(A)`}, traced by the top eigenvectors of ${tex`\tfrac12(e^{i\theta}A + e^{-i\theta}A^*)`}. Move over the plane to read ${tex`\sigma_{\min}(zI - A)`} against the distance to the spectrum and the distance to ${tex`W(A)`}. <b>Normal matrix</b> replaces ${tex`A = QTQ^*`} by ${tex`Q\,\mathrm{diag}(T)\,Q^*`}: the same eigenvalues with orthogonal eigenvectors. The pseudospectra shrink to discs of radius ${tex`\varepsilon`} and ${tex`W(A)`} to the convex hull of the eigenvalues.`,
	);
	const grid = document.createElement('div');
	grid.className = 'cz-grid';
	fig.body.appendChild(grid);
	const stageWrap = document.createElement('div');
	stageWrap.className = 'cz-stage';
	grid.appendChild(stageWrap);
	const side = document.createElement('div');
	side.className = 'cz-side';
	grid.appendChild(side);

	const S = 520;
	const BOX = { l: 44, t: 10, w: 466, h: 466 };
	const canvas = document.createElement('canvas');
	Object.assign(canvas.style, { left: `${(BOX.l / S) * 100}%`, top: `${(BOX.t / (S + 14)) * 100}%`, width: `${(BOX.w / S) * 100}%`, height: `${(BOX.h / (S + 14)) * 100}%` });
	stageWrap.appendChild(canvas);
	const svg = el('svg', { viewBox: `0 0 ${S} ${S + 14}`, role: 'img', 'aria-label': 'Spectrum, pseudospectra and numerical range in the complex plane' }, stageWrap);

	let presetIndex = 1;
	let normal = false;
	let base: CMat = spectrumPresets[presetIndex].make();
	let custom = '0 1 0; 0 0 1; 0.001 0 0';
	let A: CMat = base;
	let sch: Schur | null = null;
	let view: PlaneView | null = null;
	let values: Float32Array | null = null;
	let meta: Extract<Reply, { type: 'meta' }> | null = null;
	let res = 0;
	let worker: Worker | null = null;
	let jobId = 0;
	let status = 'waiting to scroll into view';
	let hover: [number, number] | null = null;

	const info = document.createElement('div');
	side.appendChild(info);
	const editWrap = document.createElement('div');
	side.appendChild(editWrap);
	const key = document.createElement('ul');
	key.className = 'cz-key';
	key.innerHTML = `<li><i class="dot" style="background:${C.gold}"></i>eigenvalues</li><li><i style="background:${C.blue}"></i>${tex`\partial W(A)`}, the numerical range</li><li>${tex`\sigma_{\min}(zI-A) = 10^{-k}`}, from the outside in, k = ${LEVELS.map((l) => `<b style="color:${levelColour(l)};font-weight:500">${-l}</b>`).join(' ')}</li>`;
	side.appendChild(key);

	function viewFor(range: RangeMsg, eigRe: number[], eigIm: number[]): [number, number, number] {
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		const take = (x: number, y: number): void => {
			x0 = Math.min(x0, x);
			x1 = Math.max(x1, x);
			y0 = Math.min(y0, y);
			y1 = Math.max(y1, y);
		};
		range.x.forEach((x, k) => take(x, range.y[k]));
		eigRe.forEach((x, k) => take(x, eigIm[k]));
		const half = Math.max(x1 - x0, y1 - y0, 0.2) * 0.62 + 0.15;
		return [(x0 + x1) / 2, (y0 + y1) / 2, half];
	}

	function start(): void {
		A = normal ? normalPart(schur(base)) : base;
		sch = null;
		values = null;
		meta = null;
		jobId++;
		status = 'computing the numerical range and eigenvalues…';
		draw();
		worker ??= spawn();
		worker.onmessage = (e: MessageEvent<Reply>) => onReply(e.data);
		// a first pass only for the view box: the worker answers 'meta' first
		post();
	}

	function post(): void {
		if (!worker) return;
		res = A.n > 16 ? 96 : 128;
		const box: [number, number, number, number] = view ? [view.range[0], view.range[1], view.range[2], view.range[3]] : [-1, 1, -1, 1];
		const job: Job = { type: 'grid', id: jobId, mat: toMsg(A), box, nx: res, ny: res };
		worker.postMessage(job);
	}

	let needRegrid = false;
	function onReply(r: Reply): void {
		if (r.id !== jobId) return;
		if (r.type === 'meta') {
			meta = r;
			const [cx, cy, half] = viewFor(r.range, r.eigRe, r.eigIm);
			const same = view && Math.abs(view.range[0] - (cx - half)) < 1e-9 && Math.abs(view.range[1] - (cx + half)) < 1e-9 && Math.abs(view.range[2] - (cy - half)) < 1e-9;
			if (!same) {
				svg.replaceChildren();
				view = planeView(svg, BOX, [cx, cy], half);
				needRegrid = true;
			}
			status = 'computing σ_min(zI − A) on the grid…';
			draw();
		} else if (r.type === 'rows') {
			if (needRegrid) {
				// the job used the previous box: restart with the right one
				needRegrid = false;
				jobId++;
				values = null;
				post();
				return;
			}
			values ??= new Float32Array(res * res);
			values.set(r.values, r.row0 * res);
			status = r.done ? `grid of ${res} × ${res} points in ${(r.ms / 1000).toFixed(1)} s` : `σ_min on the grid: ${Math.round(((r.row0 + r.values.length / res) / res) * 100)}%`;
			paintHeat(r.done);
			draw();
		}
	}

	function paintHeat(final: boolean): void {
		if (!values || !view) return;
		canvas.width = res;
		canvas.height = res;
		const ctx = canvas.getContext('2d')!;
		const img = ctx.createImageData(res, res);
		const hi = Math.log10(view.range[1] - view.range[0]);
		for (let k = 0; k < res * res; k++) {
			const v = values[k];
			const [r, g, b] = v === 0 && !final ? [11, 11, 15] : heatColour(v, -10, hi);
			img.data[4 * k] = r;
			img.data[4 * k + 1] = g;
			img.data[4 * k + 2] = b;
			img.data[4 * k + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
	}

	function draw(): void {
		if (!view) {
			svg.replaceChildren();
			label(svg, 20, 40, status, 13, C.muted);
			renderInfo();
			return;
		}
		view.g.replaceChildren();
		axesCross(view);
		if (values) {
			const sx = view.box.w / (res - 1), sy = view.box.h / (res - 1);
			for (const lv of LEVELS) {
				const seg = contourSegments(values, res, res, lv);
				let d = '';
				for (let k = 0; k < seg.length; k += 4) d += `M${(view.box.l + seg[k] * sx).toFixed(1)},${(view.box.t + seg[k + 1] * sy).toFixed(1)}L${(view.box.l + seg[k + 2] * sx).toFixed(1)},${(view.box.t + seg[k + 3] * sy).toFixed(1)}`;
				if (d) el('path', { d, stroke: levelColour(lv), 'stroke-width': 1.2, fill: 'none', 'stroke-linecap': 'round' }, view.g);
			}
		}
		if (meta) {
			const d = meta.range.x.map((x, k) => `${k ? 'L' : 'M'}${view!.X(x).toFixed(1)},${view!.Y(meta!.range.y[k]).toFixed(1)}`).join('') + 'Z';
			el('path', { d, fill: 'none', stroke: C.blue, 'stroke-width': 2 }, view.g);
			drawEigs(view, meta.eigRe, meta.eigIm, 3.4);
		}
		if (hover) {
			const [x, y] = hover;
			el('circle', { cx: view.X(x), cy: view.Y(y), r: 4, fill: 'none', stroke: '#fff', 'stroke-width': 1.4 }, view.g);
		}
		renderInfo();
	}

	function renderInfo(): void {
		const p = spectrumPresets[presetIndex];
		let hoverRows = '<dt>pointer</dt><dd>move over the plane</dd>';
		if (hover && meta) {
			const [x, y] = hover;
			sch ??= schur(A);
			const smin = sigmaMinTriangular(sch.t, x, y);
			let dl = Infinity;
			meta.eigRe.forEach((er, k) => (dl = Math.min(dl, Math.hypot(x - er, y - meta!.eigIm[k]))));
			const dW = distToRange({ count: meta.range.x.length, x: Float64Array.from(meta.range.x), y: Float64Array.from(meta.range.y), theta: new Float64Array(0), support: new Float64Array(0) }, x, y);
			const ok = smin >= dW - 1e-9;
			hoverRows = `<dt>z</dt><dd>${num(x, 3)} ${y < 0 ? '−' : '+'} ${num(Math.abs(y), 3)}i</dd>
				<dt>σ_min(zI − A)</dt><dd>${sci(smin, 3)}</dd>
				<dt>dist(z, spectrum)</dt><dd>${sci(dl, 3)}</dd>
				<dt>dist(z, W(A))</dt><dd>${dW === 0 ? '0 (inside)' : sci(dW, 3)} <span class="${ok ? 'cz-ok' : 'cz-bad'}">${dW === 0 ? '' : ok ? '✓ σ_min ≥ dist' : '✗'}</span></dd>
				<dt>so z ∈ σ_ε for</dt><dd>every ε > ${sci(smin, 2)}</dd>`;
		}
		info.innerHTML = `<h3>${normal ? 'Normal matrix with the same eigenvalues' : p.name}</h3>
			<p class="study-note">${normal ? 'Q·diag(T)·Q*, where A = QTQ* is the Schur form of the matrix chosen.' : p.note}</p>
			<dl>
				<dt>n</dt><dd>${A.n}</dd>
				<dt>‖A‖</dt><dd>${meta ? num(meta.norm, 4) : '…'}</dd>
				<dt>κ(V)</dt><dd>${meta ? (Number.isFinite(meta.kappa) ? big(meta.kappa) : '∞ (not diagonalisable, numerically)') : '…'}</dd>
				<dt>numerical radius</dt><dd>${meta ? num(meta.range.radius, 4) : '…'}</dd>
				<dt>numerical abscissa</dt><dd>${meta ? num(meta.range.abscissa, 4) : '…'}</dd>
				<dt>spectral abscissa</dt><dd>${meta ? num(Math.max(...meta.eigRe), 4) : '…'}</dd>
				${hoverRows}
			</dl>
			<p class="cz-status">${status}</p>`;
	}

	const resetNormal = (): void => {
		normal = false;
		normalButton.textContent = 'Normal matrix';
		normalButton.classList.remove('on');
	};
	const pick = (i: number): void => {
		presetIndex = i;
		resetNormal();
		editWrap.style.display = i === spectrumPresets.length - 1 ? '' : 'none';
		base = i === spectrumPresets.length - 1 ? (parseMatrix(custom) ?? spectrumPresets[i].make()) : spectrumPresets[i].make();
		view = null;
		start();
	};
	select(fig.controls, 'matrix', spectrumPresets.map((p) => p.name), pick).selectedIndex = presetIndex;
	const normalButton = button(fig.controls, 'Normal matrix', (b) => {
		normal = !normal;
		b.textContent = normal ? 'Original matrix' : 'Normal matrix';
		b.classList.toggle('on', normal);
		view = null;
		start();
	});

	// the editable matrix
	editWrap.style.display = 'none';
	editWrap.innerHTML = `<label class="study-note" for="cz-edit">Rows separated by “;”, entries like 2, −1.5, 3i or 1+2i (n ≤ 8).</label>`;
	const ta = document.createElement('textarea');
	ta.className = 'cz-edit';
	ta.id = 'cz-edit';
	ta.value = custom;
	ta.spellcheck = false;
	editWrap.appendChild(ta);
	const msg = document.createElement('span');
	msg.className = 'cz-status';
	button(editWrap, 'Apply', () => {
		const m = parseMatrix(ta.value);
		if (!m) {
			msg.textContent = ' could not read a square matrix of size at most 8';
			return;
		}
		msg.textContent = '';
		custom = ta.value;
		base = m;
		resetNormal();
		view = null;
		start();
	});
	editWrap.appendChild(msg);

	svg.addEventListener('pointermove', (e) => {
		if (!view) return;
		const r = svg.getBoundingClientRect();
		const px = ((e.clientX - r.left) / r.width) * S, py = ((e.clientY - r.top) / r.height) * (S + 14);
		if (px < BOX.l || px > BOX.l + BOX.w || py < BOX.t || py > BOX.t + BOX.h) return;
		hover = view.toComplex(px, py);
		draw();
	});
	svg.addEventListener('pointerleave', () => {
		hover = null;
		draw();
	});

	draw();
	whenNear(fig.root, start);
}
