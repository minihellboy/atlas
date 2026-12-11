import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, figure, readout, slider, wideHost } from '../../figure';
import { backwardCluster, circuitRank, wrapDelta, type Cluster, type CollisionLog } from '../math';
import { C, canvasIn, choice, gridIn, makeWorker, panelIn, whenNear } from '../plot';
import type { Job, Reply } from '../worker';

type LogReply = Extract<Reply, { type: 'log' }>;
const LAMBDA = 0.08;
const WMAX = 4;

// Figure 4: the backward collision history of one disk, from an actual run.
// Left: the molecule (Deng–Hani–Ma's diagram): one vertical line per disk, time
// running down into the past, one atom per collision; tree atoms recruit a new
// disk, recollision atoms (red) close a cycle. Right: the same disks' paths on
// the torus. Optional horizontal lines cut the history into time layers.
export function treeFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Everything that touched one disk: its collision tree',
		`A gas of ${tex`N`} disks with mean free path ${tex`\lambda = 0.08`} runs in equilibrium and every collision is logged. Pick a disk at the final time ${tex`t`} and go back a time ${tex`W`}: each collision of a disk already in the set with one outside brings the outsider in (blue atoms), because from then on it can influence the chosen disk. A collision between two disks already in the set closes a cycle: a <b>recollision</b> (red). <b>Left</b>: the history as a diagram, one vertical line per disk in the order they joined, the past downward, one horizontal atom per collision. This is the picture that Deng, Hani and Ma call a molecule; its number of independent cycles ${tex`\rho = \#\text{bonds} - \#\text{atoms} + \#\text{components}`} is recomputed from the graph and shown beside the count of red atoms. <b>Right</b>: the same disks' straight paths, from the moment each joins back to ${tex`t - W`}, the chosen disk in white (its final position is the white dot), magnified to fit with a bar one mean free path long. <b>Layers</b> cuts ${tex`[t-W, t]`} into equal time layers, as Deng–Hani–Ma do, and counts atoms and recollisions in each. With more disks at the same ${tex`\lambda`} the disks are smaller and red atoms become rarer; with a longer window the tree grows roughly exponentially and red atoms appear.`,
	);
	const grid = gridIn(fig.body, 'h6-tree');
	const pL = panelIn(grid, 'The molecule: past ↓');
	const pR = panelIn(grid, 'The paths on the torus');
	const scroller = wideHost(pL, 560);
	const svg = el('svg', { viewBox: '0 0 600 380', role: 'img', 'aria-label': 'Collision history diagram' }, scroller);
	const R = canvasIn(pR, 1);
	const info = document.createElement('div');
	info.className = 'h6-note';
	fig.body.appendChild(info);

	let N = 1500;
	let W = 2.5;
	let layers = 1;
	let root = 0;
	let data: LogReply | null = null;
	let log: CollisionLog | null = null;
	let cluster: Cluster | null = null;
	let worker: Worker | null = null;
	const out = readout(fig.controls);

	choice<string>(fig.controls, [['500', 'N = 500'], ['1500', 'N = 1500'], ['5000', 'N = 5000']], '1500', (v) => {
		N = Number(v);
		load();
	});
	button(fig.controls, 'another disk', () => {
		if (!data) return;
		root = (root + 1 + Math.floor(Math.random() * (data.N - 1))) % data.N;
		update();
	});
	button(fig.controls, 'find a recollision', () => {
		if (!data || !log) return;
		for (let k = 1; k <= data.N; k++) {
			const p = (root + k) % data.N;
			if (backwardCluster(log, p, data.tEnd, W * data.tau).rho > 0) {
				root = p;
				break;
			}
		}
		update();
	});
	slider(fig.controls, 'window W', { min: 0.5, max: WMAX, step: 0.25, value: W, format: (v) => `${v} τ` }, (v) => {
		W = v;
		update();
	});
	slider(fig.controls, 'layers', { min: 1, max: 6, step: 1, value: layers }, (v) => {
		layers = v;
		update();
	});

	function load(): void {
		worker?.terminate();
		worker = makeWorker();
		out.textContent = 'simulating…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type !== 'log') return;
			data = e.data;
			log = {
				t: Array.from(data.t),
				i: Array.from(data.i),
				j: Array.from(data.j),
				xi: Array.from(data.xi),
				yi: Array.from(data.yi),
				xj: Array.from(data.xj),
				yj: Array.from(data.yj),
				vi: Array.from(data.vi),
				vj: Array.from(data.vj),
			};
			root = 0;
			update();
		};
		const job: Job = { type: 'log', N, lambda: LAMBDA, seed: 5, window: WMAX };
		worker.postMessage(job);
	}

	function update(): void {
		if (!data || !log) return;
		cluster = backwardCluster(log, root, data.tEnd, W * data.tau);
		drawMolecule();
		drawPaths();
		const rank = circuitRank(cluster.atoms);
		const rep = cluster.atoms.filter((a) => a.repeat).length;
		out.textContent = `disk #${root} · ${cluster.members.length} disks · ${cluster.atoms.length} atoms · ${cluster.rho} recollisions (circuit rank ${rank})`;
		const L = layers, tS = data.tEnd - W * data.tau, h = (W * data.tau) / L;
		const rowsHtml = Array.from({ length: L }, (_, l) => {
			const lo = tS + l * h, hi = lo + h;
			const at = cluster!.atoms.filter((a) => a.t >= lo && a.t < hi + (l === L - 1 ? 1e-12 : 0));
			return `<td>${at.length}</td><td class="${at.some((a) => a.recollision) ? 'bad' : ''}">${at.filter((a) => a.recollision).length}</td>`;
		});
		info.innerHTML = `${data.N.toLocaleString('en')} disks, diameter ε = ${data.eps.toExponential(2)}, ${data.t.length.toLocaleString('en')} collisions logged. Pairs meeting twice in this history: ${rep}${rep < cluster.rho ? '; the other recollisions close cycles through three or more disks' : ''}.${
			L > 1
				? `<table class="h6-small"><thead><tr><th>layer (oldest first)</th>${rowsHtml.map((_, l) => `<th colspan="2">${l + 1}</th>`).join('')}</tr><tr><th></th>${rowsHtml.map(() => '<th>atoms</th><th>recoll.</th>').join('')}</tr></thead><tbody><tr><td></td>${rowsHtml.join('')}</tr></tbody></table>`
				: ''
		}`;
	}

	function drawMolecule(): void {
		const cl = cluster!;
		const d = data!;
		const m = cl.members.length;
		const dx = Math.max(7, Math.min(28, 520 / Math.max(1, m)));
		const Wd = Math.max(600, 50 + dx * m + 20);
		const H = 380, top = 30, bot = 350;
		svg.setAttribute('viewBox', `0 0 ${Wd} ${H}`);
		(scroller as HTMLElement).style.setProperty('--fig-min', `${Math.max(560, Wd * 0.75)}px`);
		svg.replaceChildren();
		const tS = d.tEnd - W * d.tau;
		const Y = (t: number): number => top + ((d.tEnd - t) / (d.tEnd - tS)) * (bot - top);
		const X = (o: number): number => 40 + o * dx;
		// layers
		for (let l = 0; l <= layers; l++) {
			const t = tS + (l * (d.tEnd - tS)) / layers;
			el('line', { x1: 30, x2: Wd - 10, y1: Y(t), y2: Y(t), stroke: l === 0 || l === layers ? C.line : '#4a3260', 'stroke-dasharray': l === 0 || l === layers ? '' : '6 4' }, svg);
		}
		text(svg, 4, top + 4, 't', { 'font-size': 11, fill: C.muted });
		text(svg, 4, bot + 4, 't−W', { 'font-size': 10, fill: C.muted });
		const order = new Map(cl.members.map((mm) => [mm.id, mm.order]));
		for (const mm of cl.members) {
			el('line', { x1: X(mm.order), x2: X(mm.order), y1: mm.order === 0 ? top - 14 : Y(mm.join), y2: bot, stroke: mm.order === 0 ? '#fff' : hue(mm.order), 'stroke-width': mm.order === 0 ? 2 : 1.2, opacity: 0.85 }, svg);
		}
		for (const a of cl.atoms) {
			const xa = X(order.get(a.i)!), xb = X(order.get(a.j)!), y = Y(a.t);
			const col = a.recollision ? C.red : C.blue;
			el('line', { x1: xa, x2: xb, y1: y, y2: y, stroke: col, 'stroke-width': a.recollision ? 2.4 : 1.4 }, svg);
			el('circle', { cx: xa, cy: y, r: a.recollision ? 3.4 : 2.4, fill: col }, svg);
			el('circle', { cx: xb, cy: y, r: a.recollision ? 3.4 : 2.4, fill: col }, svg);
		}
		text(svg, X(0) + 4, top - 6, `disk #${cl.root}`, { 'font-size': 11, fill: '#fff' });
	}

	function drawPaths(): void {
		const cl = cluster!;
		const d = data!, L = log!;
		const { w } = R.resize();
		const ctx = R.ctx;
		ctx.fillStyle = '#0b0b0f';
		ctx.fillRect(0, 0, w, w);
		ctx.strokeStyle = C.line;
		ctx.strokeRect(0.5, 0.5, w - 1, w - 1);
		const tS = d.tEnd - W * d.tau;
		const byDisk = new Map<number, number[]>(); // log indices of each member's atoms, latest first
		for (const a of cl.atoms) {
			for (const p of [a.i, a.j]) {
				if (!byDisk.has(p)) byDisk.set(p, []);
				byDisk.get(p)!.push(a.k);
			}
		}
		const posAt = (k: number, p: number): [number, number, number, number] =>
			L.i[k] === p ? [L.xi[k], L.yi[k], L.vi[2 * k], L.vi[2 * k + 1]] : [L.xj[k], L.yj[k], L.vj[2 * k], L.vj[2 * k + 1]];
		const segs: { pts: [number, number][]; col: string; lw: number }[] = [];
		for (const mm of cl.members) {
			const ks = byDisk.get(mm.id) ?? [];
			const pts: [number, number][] = [];
			// Start: the root at the final time, others at their joining atom
			let cur: [number, number];
			if (mm.order === 0) {
				cur = [d.pos[2 * mm.id], d.pos[2 * mm.id + 1]];
				pts.push(cur);
				if (ks.length) {
					// the segment after the latest atom carries the final velocity
					const vx = d.vel[2 * mm.id], vy = d.vel[2 * mm.id + 1];
					const dt = d.tEnd - L.t[ks[0]];
					cur = [cur[0] - vx * dt, cur[1] - vy * dt];
					pts.push(cur);
				}
			} else {
				const [x, y] = posAt(ks[0], mm.id);
				cur = [x, y];
				pts.push(cur);
			}
			if (mm.order === 0 && !ks.length) {
				const vx = d.vel[2 * mm.id], vy = d.vel[2 * mm.id + 1];
				pts.push([cur[0] - vx * (d.tEnd - tS), cur[1] - vy * (d.tEnd - tS)]);
			}
			for (let idx = 0; idx < ks.length; idx++) {
				const k = ks[idx];
				const [, , vx, vy] = posAt(k, mm.id); // velocity before atom k, i.e. on the segment below it
				const tPrev = idx + 1 < ks.length ? L.t[ks[idx + 1]] : tS;
				cur = [cur[0] - vx * (L.t[k] - tPrev), cur[1] - vy * (L.t[k] - tPrev)];
				pts.push(cur);
			}
			segs.push({ pts, col: mm.order === 0 ? '#ffffff' : hue(mm.order), lw: mm.order === 0 ? 2.2 : 1.2 });
		}
		// unwrap everything to the periodic image nearest the chosen disk's final position, then zoom to fit
		const r0x = d.pos[2 * cl.root], r0y = d.pos[2 * cl.root + 1];
		for (const sg of segs) {
			const [x0, y0] = sg.pts[0];
			const sx = r0x + wrapDelta(x0 - r0x) - x0, sy = r0y + wrapDelta(y0 - r0y) - y0;
			sg.pts = sg.pts.map(([x, y]) => [x + sx, y + sy]);
		}
		const dots = cl.atoms.map((a) => {
			const [x, y] = posAt(a.k, a.i);
			return { x: r0x + wrapDelta(x - r0x), y: r0y + wrapDelta(y - r0y), red: a.recollision };
		});
		let x0 = r0x, x1 = r0x, y0 = r0y, y1 = r0y;
		for (const sg of segs) for (const [x, y] of sg.pts) {
			x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
		}
		const ext = Math.max(x1 - x0, y1 - y0, 2 * LAMBDA);
		const sc = (0.86 * w) / ext, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
		const PX = (x: number): number => w / 2 + (x - cx) * sc, PY = (y: number): number => w / 2 - (y - cy) * sc;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, w);
		ctx.clip();
		for (const sg of segs.slice().reverse()) {
			ctx.strokeStyle = sg.col;
			ctx.lineWidth = sg.lw;
			ctx.globalAlpha = sg.lw > 2 ? 1 : 0.8;
			ctx.beginPath();
			sg.pts.forEach(([x, y], i) => (i ? ctx.lineTo(PX(x), PY(y)) : ctx.moveTo(PX(x), PY(y))));
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		for (const dd of dots) {
			ctx.fillStyle = dd.red ? C.red : C.blue;
			ctx.beginPath();
			ctx.arc(PX(dd.x), PY(dd.y), dd.red ? 4 : 2.4, 0, 2 * Math.PI);
			ctx.fill();
		}
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(PX(r0x), PY(r0y), 4, 0, 2 * Math.PI);
		ctx.fill();
		ctx.restore();
		// scale bar: one mean free path
		const bar = LAMBDA * sc;
		ctx.strokeStyle = C.muted;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(8, w - 22);
		ctx.lineTo(8 + bar, w - 22);
		ctx.stroke();
		ctx.fillStyle = C.muted;
		ctx.font = '11px ui-monospace, monospace';
		ctx.fillText(`one mean free path; the box is ${Math.round(1 / LAMBDA)} wide`, 8, w - 8);
	}

	whenNear(fig.root, load);
}

const hue = (o: number): string => `hsl(${(o * 47) % 360} 55% 62%)`;
