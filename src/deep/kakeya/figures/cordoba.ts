import { el } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cordoba, pairIntersections, rasterUnion, tubes2, type Config2, type Pairs, type Raster, type Tubes2 } from '../math';
import { C, CONFIG_COLOR, frame, label, later, multColour, num, onceNear, polyline, svgWithCanvas } from './common';

const W = 1100, H = 620, EXTENT = 1.05;
const CONFIGS: [Config2, string][] = [
	['perron', 'Perron trees (three, rotated)'],
	['bush', 'bush: all through one point'],
	['random', 'random positions'],
];
const EXPS = [4, 5, 6, 7, 8, 9];

interface Result {
	T: Tubes2;
	pairs: Pairs;
	raster: Raster;
	cs: { total: number; l2: number; bound: number };
}

// Figure 2: Córdoba's L² argument on actual configurations of 1 × δ tubes.
export function cordobaFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Two tubes meet in area at most δ²/sin θ, and that forces dimension 2',
		`${tex`N = \lfloor 1/\delta\rfloor`} rectangles of size ${tex`1 \times \delta`} pointing in directions ${tex`\pi/N`} apart, in one of three arrangements. Left: their union, coloured by how many rectangles cover each point (dark blue: one; gold: the most). Top right: every pair that meets, its overlap area (in units of ${tex`\delta^2`}, logarithmic) against the angle between the pair, computed exactly by clipping one rectangle against the other; no point can lie above the curve ${tex`1/\sin\theta`}, the area of the rhombus in which two strips of width ${tex`\delta`} cross. Bottom right: for each ${tex`\delta`} from ${tex`1/16`} to ${tex`1/512`}, the area of the union (solid, by pixel counting on a grid of side at most ${tex`\delta/6`}) and Córdoba's lower bound ${tex`(\sum|T|)^2/\!\int(\sum 1_T)^2`} (dashed), with ${tex`1/\ln(1/\delta)`} (dotted) for scale. The Perron arrangement loses area as ${tex`\delta`} shrinks, but no faster than the bound allows.`,
	);
	const { svg, canvases } = svgWithCanvas(wideHost(fig.body, 760), W, H, [
		{ x: 20, y: 50, w: 500, h: 500, px: 600 },
		{ x: 640, y: 50, w: 420, h: 220, px: 840 },
	]);
	const [picture, scatter] = canvases;
	const overlay = el('g', {}, svg);
	const out = readout(fig.controls);
	let config: Config2 = 'perron', e = 7;
	const results = new Map<string, Result>();

	function compute(c: Config2, ex: number): Result {
		const key = `${c}:${ex}`;
		let r = results.get(key);
		if (!r) {
			const delta = 2 ** -ex;
			const T = tubes2(c, delta, 7);
			const pairs = pairIntersections(T);
			const raster = rasterUnion(T, Math.max(delta / 6, (2 * EXTENT) / 2400), EXTENT);
			r = { T, pairs, raster, cs: cordoba(T, pairs) };
			results.set(key, r);
		}
		return r;
	}

	function drawPicture(r: Result): void {
		const ctx = picture.getContext('2d')!;
		const img = ctx.createImageData(picture.width, picture.height);
		const R = r.raster;
		for (let j = 0; j < picture.height; j++)
			for (let i = 0; i < picture.width; i++) {
				const x = -EXTENT + ((i + 0.5) / picture.width) * 2 * EXTENT, y = EXTENT - ((j + 0.5) / picture.height) * 2 * EXTENT;
				const ci = Math.floor((x - R.x0) / R.px), cj = Math.floor((y - R.y0) / R.px);
				const m = ci >= 0 && cj >= 0 && ci < R.w && cj < R.w ? R.mult[cj * R.w + ci] : 0;
				const [rr, g, b, a] = multColour(m, R.maxMult);
				const o = 4 * (j * picture.width + i);
				img.data[o] = rr;
				img.data[o + 1] = g;
				img.data[o + 2] = b;
				img.data[o + 3] = a;
			}
		ctx.putImageData(img, 0, 0);
	}

	function drawScatter(r: Result): void {
		const ctx = scatter.getContext('2d')!;
		const w = scatter.width, h = scatter.height;
		ctx.clearRect(0, 0, w, h);
		const d2 = r.T.delta ** 2, yMax = Math.log10(1 / r.T.delta) + 0.4, yMin = -1.5;
		const X = (th: number): number => (th / (Math.PI / 2)) * w, Y = (v: number): number => h - ((v - yMin) / (yMax - yMin)) * h;
		ctx.fillStyle = 'rgba(111,179,242,0.55)';
		const n = r.pairs.area.length, step = Math.max(1, Math.floor(n / 20000));
		for (let i = 0; i < n; i += step) ctx.fillRect(X(r.pairs.angle[i]) - 1, Y(Math.log10(r.pairs.area[i] / d2)) - 1, 2.2, 2.2);
		ctx.strokeStyle = C.gold;
		ctx.lineWidth = 2.5;
		ctx.beginPath();
		for (let i = 1; i <= 200; i++) {
			const th = (i / 200) * (Math.PI / 2), v = Math.log10(Math.min(1 / Math.sin(th), 1 / r.T.delta + 1));
			if (i === 1) ctx.moveTo(X(th), Y(v));
			else ctx.lineTo(X(th), Y(v));
		}
		ctx.stroke();
	}

	function drawOverlay(r: Result): void {
		overlay.replaceChildren();
		label(overlay, 20, 32, `${CONFIGS.find((c) => c[0] === config)![1]} · δ = 1/${2 ** e} · N = ${r.T.n}`, 14, C.text);
		// scatter axes
		const yMax = Math.log10(1 / r.T.delta) + 0.4, yMin = -1.5;
		const ys: [number, string][] = [];
		for (let v = -1; v <= yMax; v++) ys.push([v, v === 0 ? '1' : v === 1 ? '10' : v === -1 ? '10⁻¹' : `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[v]}`]);
		frame(overlay, { x: 640, y: 50, w: 420, h: 220 }, [0, 90], [yMin, yMax], {
			x: [0, 15, 30, 45, 60, 75, 90].map((v) => [v, `${v}°`] as [number, string]),
			y: ys,
			yLabel: 'overlap of a pair / δ²  (gold: 1/sin θ)',
		});
		// sweep
		const f = frame(overlay, { x: 640, y: 340, w: 420, h: 210 }, [EXPS[0], EXPS[EXPS.length - 1]], [0, 0.9], {
			x: EXPS.map((x) => [x, `1/${2 ** x}`] as [number, string]),
			y: [0, 0.3, 0.6, 0.9].map((v) => [v, v.toFixed(1)] as [number, string]),
			xLabel: 'δ',
			yLabel: 'area: union (solid), Córdoba bound (dashed), 1/ln(1/δ) (dotted)',
		});
		polyline(overlay, EXPS.map((x) => [f.x(x), f.y(1 / Math.log(2 ** x))]), C.dim, { 'stroke-dasharray': '2 4' });
		for (const [c] of CONFIGS) {
			const have = EXPS.filter((x) => results.has(`${c}:${x}`));
			if (!have.length) continue;
			const col = CONFIG_COLOR[c];
			polyline(overlay, have.map((x) => [f.x(x), f.y(results.get(`${c}:${x}`)!.raster.area)]), col, { opacity: c === config ? 1 : 0.45 });
			polyline(overlay, have.map((x) => [f.x(x), f.y(results.get(`${c}:${x}`)!.cs.bound)]), col, { 'stroke-dasharray': '6 4', opacity: c === config ? 1 : 0.45 });
		}
		const cur = results.get(`${config}:${e}`);
		if (cur) el('circle', { cx: f.x(e), cy: f.y(cur.raster.area), r: 6, fill: 'none', stroke: C.text, 'stroke-width': 1.5 }, overlay);
		CONFIGS.forEach(([c, name], i) => {
			el('rect', { x: 640 + i * 145, y: 598, width: 12, height: 3, fill: CONFIG_COLOR[c] }, overlay);
			label(overlay, 656 + i * 145, 604, name.split(' (')[0].split(':')[0], 11, CONFIG_COLOR[c]);
		});
	}

	function show(): void {
		const r = compute(config, e);
		drawPicture(r);
		drawScatter(r);
		drawOverlay(r);
		const meeting = r.pairs.area.length, total = (r.T.n * (r.T.n - 1)) / 2;
		out.textContent = `Σ|T| = ${num(r.cs.total, 3)} · pairs that meet: ${meeting} of ${total} · Σ_{i≠j}|T_i ∩ T_j| = ${num(r.pairs.sum, 3)} · ∫(Σ1_T)² = ${num(r.cs.l2, 3)} · Córdoba bound ${num(r.cs.bound, 3)} ≤ union ${num(r.raster.area, 3)} · most rectangles through one point: ${r.raster.maxMult}`;
	}

	select(fig.controls, 'arrangement', CONFIGS.map((c) => c[1]), (i) => {
		config = CONFIGS[i][0];
		show();
	});
	slider(fig.controls, 'δ', { min: 4, max: 9, step: 1, value: e, format: (v) => `1/${2 ** v}` }, (v) => {
		e = v;
		show();
	});
	onceNear(fig.root, async () => {
		show();
		for (const x of EXPS)
			for (const [c] of CONFIGS) {
				if (!results.has(`${c}:${x}`)) {
					compute(c, x);
					drawOverlay(compute(config, e));
					await later();
				}
			}
	});
}
