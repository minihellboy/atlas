import { el } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { extent3, lines3, voxelLayer, type Config3, type Lines3 } from '../math';
import type { Job, Reply } from '../worker';
import { C, CONFIG_COLOR, frame, label, multColour, num, onceNear, polyline, svgWithCanvas } from './common';

const W = 1100, H = 600, EXPS = [3, 4, 5, 6, 7];
const CONFIGS: [Config3, string][] = [
	['product', 'product of two Perron trees'],
	['bush', 'bush: all through one point'],
	['hairbrush', 'hairbrush: all meet one line'],
	['random', 'random positions'],
];

// Figure 3: unions of δ-tubes in ℝ³, one per direction of a patch, by voxel counting
export function tubes3Figure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Tubes in space: one per direction, and the volume of their union',
		`Directions ${tex`(a, b, 1)`} with ${tex`a, b`} on a grid of spacing ${tex`\delta`} in ${tex`[-\tan 30°, \tan 30°]`}, one tube of radius ${tex`\delta/2`} and height 1 in each, so ${tex`\sum|T| \approx 1`}. Four ways to place them: the <b>product</b> of two Perron trees (the line of slope ${tex`a`} in a tree in the ${tex`xz`}-plane times the line of slope ${tex`b`} in a tree in the ${tex`yz`}-plane, so every horizontal section is a product of two tree sections); a <b>bush</b> through one point; a <b>hairbrush</b> meeting one horizontal line; <b>random</b> positions. Left: the horizontal section at the chosen <b>height</b>, coloured by multiplicity. Right: the volume of the union against ${tex`\delta`} on logarithmic axes, computed in a background thread by counting voxels of size ${tex`\delta/4 \times \delta/4 \times \delta/2`}. A union of volume ${tex`\delta^{3-d}`} has dimension ${tex`d`} at that scale; the dashed guides have the slopes of ${tex`d = 2`} (the bush bound), ${tex`5/2`} (Wolff's hairbrush bound) and ${tex`3`} (Wang–Zahl), drawn through the product's first point.`,
	);
	const { svg, canvases } = svgWithCanvas(wideHost(fig.body, 760), W, H, [{ x: 20, y: 50, w: 480, h: 480, px: 560 }]);
	const [canvas] = canvases;
	const overlay = el('g', {}, svg);
	const out = readout(fig.controls);
	const status = readout(fig.controls);
	let config: Config3 = 'product', e = 5, z = 0.5;
	const results = new Map<string, Extract<Reply, { config: Config3 }>>();
	type VolumeReply = Extract<Reply, { config: Config3 }>;
	const linesCache = new Map<string, Lines3>();
	const getLines = (c: Config3, ex: number): Lines3 => {
		const key = `${c}:${ex}`;
		let L = linesCache.get(key);
		if (!L) linesCache.set(key, (L = lines3(c, 2 ** -ex, 2)));
		return L;
	};

	function drawSlice(): void {
		const delta = 2 ** -e, L = getLines(config, e);
		const R = Math.max(1.1, extent3(L, delta));
		const layer = voxelLayer(L, delta, z, R);
		let max = 0, count = 0;
		for (const m of layer.mult) {
			if (m > max) max = m;
			if (m) count++;
		}
		const ctx = canvas.getContext('2d')!;
		const img = ctx.createImageData(canvas.width, canvas.height);
		const V = 1.1; // shown window [−V, V]²
		for (let j = 0; j < canvas.height; j++)
			for (let i = 0; i < canvas.width; i++) {
				const x = -V + ((i + 0.5) / canvas.width) * 2 * V, y = V - ((j + 0.5) / canvas.height) * 2 * V;
				const ci = Math.floor((x - layer.x0) / layer.px), cj = Math.floor((y - layer.x0) / layer.px);
				const m = ci >= 0 && cj >= 0 && ci < layer.w && cj < layer.w ? layer.mult[cj * layer.w + ci] : 0;
				const c = multColour(m, max), o = 4 * (j * canvas.width + i);
				img.data.set(c, o);
			}
		ctx.putImageData(img, 0, 0);
		return void Object.assign(sliceStats, { area: count * layer.px * layer.px, max });
	}
	const sliceStats = { area: 0, max: 0 };

	function drawOverlay(): void {
		overlay.replaceChildren();
		label(overlay, 20, 32, `${CONFIGS.find((c) => c[0] === config)![1]} · δ = 1/${2 ** e} · section at height ${z.toFixed(2)}`, 14, C.text);
		el('rect', { x: 20, y: 50, width: 480, height: 480, fill: 'none', stroke: C.axis }, overlay);
		const f = frame(overlay, { x: 620, y: 50, w: 400, h: 420 }, [EXPS[0], EXPS[EXPS.length - 1]], [-1.5, 0.2], {
			x: EXPS.map((x) => [x, `1/${2 ** x}`] as [number, string]),
			y: [-1.5, -1, -0.5, 0].map((v) => [v, num(10 ** v, 2)] as [number, string]),
			xLabel: 'δ (logarithmic)',
			yLabel: 'volume of the union (logarithmic)',
		});
		const first = results.get(`product:${EXPS[0]}`);
		if (first) {
			const y0 = Math.log10(first.volume);
			for (const [d, name] of [[2, 'd = 2'], [2.5, 'd = 5/2'], [3, 'd = 3']] as [number, string][]) {
				// slope −(3 − d) in log₁₀ volume per halving of δ, cut off at the bottom of the plot
				const k = (3 - d) * Math.log10(2), xEnd = EXPS[EXPS.length - 1];
				const x1 = k > 0 ? Math.min(xEnd, EXPS[0] + (y0 + 1.5) / k) : xEnd, y1 = y0 - k * (x1 - EXPS[0]);
				polyline(overlay, [[f.x(EXPS[0]), f.y(y0)], [f.x(x1), f.y(y1)]], C.dim, { 'stroke-dasharray': '6 5', 'stroke-width': 1.3 });
				label(overlay, f.x(x1) + (x1 < xEnd ? -4 : 4), f.y(y1) + (x1 < xEnd ? -6 : 4), name, 11, C.dim, x1 < xEnd ? { 'text-anchor': 'end' } : {});
			}
		}
		for (const [c] of CONFIGS) {
			const have = EXPS.filter((x) => results.has(`${c}:${x}`));
			const pts = have.map((x) => [f.x(x), f.y(Math.log10(results.get(`${c}:${x}`)!.volume))] as [number, number]);
			if (!pts.length) continue;
			polyline(overlay, pts, CONFIG_COLOR[c], { opacity: c === config ? 1 : 0.5 });
			for (const [x, y] of pts) el('circle', { cx: x, cy: y, r: c === config ? 4 : 2.5, fill: CONFIG_COLOR[c] }, overlay);
		}
		CONFIGS.forEach(([c, name], i) => {
			el('rect', { x: 620 + (i % 2) * 220, y: 512 + Math.floor(i / 2) * 20, width: 12, height: 3, fill: CONFIG_COLOR[c] }, overlay);
			label(overlay, 638 + (i % 2) * 220, 518 + Math.floor(i / 2) * 20, name.split(':')[0], 11, CONFIG_COLOR[c]);
		});
	}

	function show(): void {
		drawSlice();
		drawOverlay();
		const r = results.get(`${config}:${e}`);
		const sect = `section area ${num(sliceStats.area, 4)}, at most ${sliceStats.max} tubes through one point of it`;
		out.textContent = r
			? `N = ${r.n} tubes · Σ|T| = ${num(r.tubeVolume, 3)} · |⋃T| = ${num(r.volume, 4)} · average multiplicity Σ|T|/|⋃T| = ${num(r.tubeVolume / r.volume, 2)} · most tubes through one voxel: ${r.maxMult} · ${sect}`
			: `N = ${getLines(config, e).n} tubes · ${sect} · volume still being computed`;
	}

	select(fig.controls, 'arrangement', CONFIGS.map((c) => c[1]), (i) => {
		config = CONFIGS[i][0];
		show();
	});
	slider(fig.controls, 'δ', { min: EXPS[0], max: EXPS[EXPS.length - 1], step: 1, value: e, format: (v) => `1/${2 ** v}` }, (v) => {
		e = v;
		show();
	});
	slider(fig.controls, 'height', { min: 0.01, max: 0.99, step: 0.01, value: z, format: (v) => v.toFixed(2) }, (v) => {
		z = v;
		show();
	});

	onceNear(fig.root, () => {
		show();
		const worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		const t0 = performance.now();
		status.textContent = 'Counting voxels in a background thread…';
		worker.onmessage = (ev: MessageEvent<Reply>) => {
			const r = ev.data as VolumeReply | { done: true };
			if ('done' in r) {
				status.textContent = `All ${results.size} volumes computed in ${((performance.now() - t0) / 1000).toFixed(1)} s.`;
				worker.terminate();
				return;
			}
			results.set(`${r.config}:${r.exp}`, r);
			status.textContent = `Computed ${results.size} of ${EXPS.length * CONFIGS.length} volumes (latest: ${r.config}, δ = 1/${2 ** r.exp}, ${Math.round(r.ms)} ms).`;
			show();
		};
		worker.postMessage({ type: 'volumes', configs: CONFIGS.map((c) => c[0]), exps: EXPS, seed: 2 } satisfies Job);
	});
}
