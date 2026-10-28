import { buildSphereMap, lloydStep, mulberry32, randomSpherePoints } from '../../scenes/fourcolor/geometry';
import { fourColor, type ColorEvent } from '../../scenes/fourcolor/coloring';
import { autoAlpha, deltoidNeedle, deltoidPoint, perronTree, unionArea, type Vec2 } from '../../scenes/kakeya/geometry';
import { bestNorm, makePoints, patchHistogram, unitPairs } from '../../scenes/unitdistance/counting';
import { criticalZeros, hardyZ, zetaGrid } from '../../scenes/zeta/math';
import { createSvg, el, H, hsl, pathD, pingPong, smooth, text, view, W, type Thumb } from './svg';

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
	const k = (n: number): number => (n + h * 12) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
	return [f(0) * 255, f(8) * 255, f(4) * 255];
}

// --- Zeta --------------------------------------------------------------------

// Domain colouring of ζ over Re s ∈ [−1, 2], Im s ∈ [0, 50] (hue = arg ζ,
// brightness steps each time |ζ| doubles), the zero-free bands narrowing from
// the proven strip to the claimed ones, and Hardy's Z(t) traced below
export const zeta: Thumb = (host) => {
	const svg = createSvg(host);
	const T = 50;
	const X0 = 14, X1 = 306, Y0 = 22, Y1 = 104;
	const nS = 60, nT = 260;

	const sigmas = new Float64Array(nS);
	const ts = new Float64Array(nT);
	for (let i = 0; i < nS; i++) sigmas[i] = -1 + (3 * i) / (nS - 1);
	for (let j = 0; j < nT; j++) ts[j] = 0.05 + ((T - 0.05) * j) / (nT - 1);
	const re = new Float64Array(nS * nT);
	const im = new Float64Array(nS * nT);
	zetaGrid(sigmas, ts, re, im);

	// Image rows run from σ = 2 (top) to σ = −1, columns along t
	const canvas = document.createElement('canvas');
	canvas.width = nT;
	canvas.height = nS;
	const ctx = canvas.getContext('2d')!;
	const image = ctx.createImageData(nT, nS);
	for (let i = 0; i < nS; i++) {
		for (let j = 0; j < nT; j++) {
			const k = j * nS + i;
			const mag = Math.hypot(re[k], im[k]);
			const step = Math.log2(Math.max(mag, 1e-9));
			const [r, g, b] = hslToRgb(Math.atan2(im[k], re[k]) / (2 * Math.PI) + 1, 0.7, 0.28 + 0.2 * (step - Math.floor(step)));
			const o = ((nS - 1 - i) * nT + j) * 4;
			image.data[o] = r;
			image.data[o + 1] = g;
			image.data[o + 2] = b;
			image.data[o + 3] = 255;
		}
	}
	ctx.putImageData(image, 0, 0);
	el('image', { href: canvas.toDataURL(), x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, preserveAspectRatio: 'none' }, svg);

	const sy = (sigma: number): number => Y0 + ((2 - sigma) / 3) * (Y1 - Y0);
	const tx = (t: number): number => X0 + (t / T) * (X1 - X0);

	const band = el('rect', { x: X0, width: X1 - X0, fill: '#ffb347', 'fill-opacity': 0.14, stroke: '#ffb347', 'stroke-width': 1.2 }, svg);
	el('line', { x1: X0, x2: X1, y1: sy(0.5), y2: sy(0.5), stroke: '#fff', 'stroke-opacity': 0.6, 'stroke-dasharray': '2 3' }, svg);
	for (const z of criticalZeros(T)) el('circle', { cx: tx(z), cy: sy(0.5), r: 2.2, fill: '#fff' }, svg);
	const label = text(svg, 10, 15, '');

	// Hardy Z(t): real on the critical line, sign changes are the zeros
	const ZY = 146, ZS = 7;
	const zxy: number[] = [];
	for (let j = 0; j <= 300; j++) {
		const t = 0.05 + (T * j) / 300;
		zxy.push(tx(t), ZY - Math.max(-3.5, Math.min(3.5, hardyZ(t))) * ZS);
	}
	el('line', { x1: X0, x2: X1, y1: ZY, y2: ZY, stroke: '#3a3a48' }, svg);
	el('path', { d: pathD(zxy), fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.3 }, svg);
	text(svg, X1 - 30, H - 6, 'Z(t)', { fill: '#f2c14e' });
	const cursor = el('line', { y1: Y0, y2: H - 8, stroke: '#fff', 'stroke-opacity': 0.35 }, svg);
	const dot = el('circle', { r: 3, fill: '#f2c14e', stroke: '#fff' }, svg);

	const STAGES: [number, string][] = [
		[0, '0 < Re s < 1 · proven'],
		[1 / 12, '[1/12, 11/12] · claimed 2026'],
		[1 / 8, '[1/8, 7/8] · claimed 2026'],
	];

	return (time) => {
		// Hold each stage, then ease into the next
		const cycle = (time / 2.6) % STAGES.length;
		const i = Math.floor(cycle);
		const f = smooth(Math.max(0, (cycle - i - 0.6) / 0.4));
		const a = STAGES[i][0] + (STAGES[(i + 1) % STAGES.length][0] - STAGES[i][0]) * f;
		band.setAttribute('y', sy(1 - a).toFixed(1));
		band.setAttribute('height', (sy(a) - sy(1 - a)).toFixed(1));
		label.textContent = STAGES[f < 0.5 ? i : (i + 1) % STAGES.length][1];

		const t = 0.05 + ((time / 12) % 1) * T;
		const x = tx(t);
		cursor.setAttribute('x1', x.toFixed(1));
		cursor.setAttribute('x2', x.toFixed(1));
		dot.setAttribute('cx', x.toFixed(1));
		dot.setAttribute('cy', (ZY - Math.max(-3.5, Math.min(3.5, hardyZ(t))) * ZS).toFixed(1));
	};
};

// --- Unit distances ----------------------------------------------------------

// The 8×8 grid rescaled so its most popular squared distance m is 1: all unit
// pairs drawn, and the unit circle visiting one point after another
export const unitdistance: Thumb = (host) => {
	const svg = createSvg(host);
	const k = 8;
	const { m } = bestNorm(patchHistogram('square', k));
	const points = makePoints('square', k);
	const pairs = unitPairs('square', points, m);
	const S = 19, ox = 50, oy = 24;
	const px = (i: number): number => ox + points[2 * i] * S;
	const py = (i: number): number => oy + points[2 * i + 1] * S;

	const edges = el('g', { 'stroke-width': 0.8, 'stroke-opacity': 0.55 }, svg);
	for (let e = 0; e < pairs.length; e += 2) {
		const p = pairs[e], q = pairs[e + 1];
		const angle = Math.atan2(py(q) - py(p), px(q) - px(p));
		el('line', { x1: px(p), y1: py(p), x2: px(q), y2: py(q), stroke: hsl(angle / Math.PI, 0.7, 0.62) }, edges);
	}
	const highlight = el('path', { stroke: '#fff', 'stroke-width': 1.6, fill: 'none' }, svg);
	const ring = el('circle', { r: Math.sqrt(m) * S, fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.3 }, svg);
	const n = points.length / 2;
	const dots = Array.from({ length: n }, (_, i) => el('circle', { cx: px(i), cy: py(i), r: 2.2, fill: '#8a8fa8' }, svg));

	const right = 230;
	text(svg, right, 40, `n = ${n} points`, { 'font-size': 10 });
	text(svg, right, 56, `unit = √${m} steps`, { 'font-size': 10 });
	text(svg, right, 72, `${pairs.length / 2} unit pairs`, { 'font-size': 10, fill: '#e4e4ea' });
	text(svg, right, 100, 'upper bound', { 'font-size': 9 });
	text(svg, right, 112, 'O(n^4/3)', { 'font-size': 9, fill: '#e2574c' });
	text(svg, right, 134, 'n^(1+δ) claimed', { 'font-size': 9 });
	text(svg, right, 146, 'May 2026', { 'font-size': 9, fill: '#5fad56' });

	const neighbours: number[][] = Array.from({ length: n }, () => []);
	for (let e = 0; e < pairs.length; e += 2) {
		neighbours[pairs[e]].push(pairs[e + 1]);
		neighbours[pairs[e + 1]].push(pairs[e]);
	}
	// Visit the best-connected points, row by row
	const order = Array.from({ length: n }, (_, i) => i)
		.sort((p, q) => neighbours[q].length - neighbours[p].length)
		.slice(0, 16)
		.sort((p, q) => p - q);
	let last = -1;

	return (time) => {
		const c = order[Math.floor(time / 0.9) % order.length];
		if (c === last) return;
		if (last >= 0) {
			dots[last].setAttribute('r', '2.2');
			for (const q of neighbours[last]) dots[q].setAttribute('fill', '#8a8fa8');
		}
		last = c;
		ring.setAttribute('cx', String(px(c)));
		ring.setAttribute('cy', String(py(c)));
		dots[c].setAttribute('r', '3.6');
		let d = '';
		for (const q of neighbours[c]) {
			d += `M${px(c)} ${py(c)}L${px(q)} ${py(q)}`;
			dots[q].setAttribute('fill', '#ffffff');
		}
		highlight.setAttribute('d', d);
	};
};

// --- Kakeya ------------------------------------------------------------------

// Left: the unit needle turning inside Kakeya's deltoid (tangent chord, with a
// fading trail). Right: a depth-4 Perron tree assembling as its thin triangles slide
export const kakeya: Thumb = (host) => {
	const svg = createSvg(host);
	const DX = 88, DY = 98, DS = 92;
	const P: Vec2 = { x: 0, y: 0 };
	const A: Vec2 = { x: 0, y: 0 };
	const B: Vec2 = { x: 0, y: 0 };

	const outline: number[] = [];
	for (let k = 0; k <= 180; k++) {
		deltoidPoint((k / 180) * 2 * Math.PI, P);
		outline.push(DX + DS * P.x, DY - DS * P.y);
	}
	el('path', { d: pathD(outline, true), fill: '#2a2a3a', stroke: '#6d6d85', 'stroke-width': 1 }, svg);
	const TRAIL = 22;
	const trail = Array.from({ length: TRAIL }, (_, i) =>
		el('line', { stroke: hsl(0.55, 0.6, 0.6), 'stroke-opacity': (0.35 * (TRAIL - i)) / TRAIL, 'stroke-width': 1 }, svg)
	);
	const needle = el('line', { stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
	const touch = el('circle', { r: 3, fill: '#f2c14e' }, svg);
	text(svg, 10, 16, 'deltoid, area π/8');

	const k = 4;
	const alpha = autoAlpha(k);
	const TX = 238, TY = 100, TS = 92;
	const first = perronTree(k, alpha, 0);
	const tris = Array.from({ length: first.count }, (_, i) =>
		el('polygon', { fill: hsl(Math.floor(i / (first.count / 3)) / 3 + 0.05, 0.7, 0.58, 0.35), stroke: 'none' }, svg)
	);
	const areaLabel = text(svg, 196, 16, '');

	return (time) => {
		for (let i = TRAIL - 1; i >= 0; i--) {
			deltoidNeedle(time * 0.55 - i * 0.05, A, B);
			const line = i === 0 ? needle : trail[i];
			line.setAttribute('x1', (DX + DS * A.x).toFixed(1));
			line.setAttribute('y1', (DY - DS * A.y).toFixed(1));
			line.setAttribute('x2', (DX + DS * B.x).toFixed(1));
			line.setAttribute('y2', (DY - DS * B.y).toFixed(1));
		}
		deltoidPoint(time * 0.55, P);
		touch.setAttribute('cx', (DX + DS * P.x).toFixed(1));
		touch.setAttribute('cy', (DY - DS * P.y).toFixed(1));

		const slide = smooth(pingPong(time, 8));
		const tree = perronTree(k, alpha, slide);
		const t = tree.triangles;
		for (let i = 0; i < tree.count; i++) {
			const o = i * 6;
			tris[i].setAttribute(
				'points',
				`${TX + TS * t[o]},${TY - TS * t[o + 1]} ${TX + TS * t[o + 2]},${TY - TS * t[o + 3]} ${TX + TS * t[o + 4]},${TY - TS * t[o + 5]}`
			);
		}
		areaLabel.textContent = `Perron tree, area ${unionArea(t, tree.count, 160).toFixed(3)}`;
	};
};

// --- Four colors -------------------------------------------------------------

// The real coloring run (smallest-last greedy + Kempe swaps) replayed on a
// turning sphere: countries fill in, swapped chains flash white
export const fourcolor: Thumb = (host) => {
	const svg = createSvg(host);
	const PALETTE: [number, number, number][] = [
		[0xe2, 0x57, 0x4c],
		[0xf2, 0xc1, 0x4e],
		[0x5f, 0xad, 0x56],
		[0x4d, 0x7e, 0xa8],
	];
	const UNCOLORED: [number, number, number] = [0x2a, 0x2a, 0x34];
	const FLASH: [number, number, number] = [0xf4, 0xf4, 0xf8];

	const rng = mulberry32(11);
	let map = buildSphereMap(randomSpherePoints(240, rng));
	for (let s = 0; s < 3; s++) map = buildSphereMap(lloydStep(map));
	const { events } = fourColor(map.adjStart, map.adj, rng);
	const n = map.n;

	const R = 74, cx = W / 2, cy = H / 2 + 3;
	el('circle', { cx, cy, r: R + 1.5, fill: '#08080c' }, svg);
	const cells = Array.from({ length: n }, () => el('polygon', { stroke: '#0b0b10', 'stroke-width': 0.7 }, svg));
	const label = text(svg, 10, 16, '');

	const state = new Int8Array(n);
	const flashUntil = new Float64Array(n);
	let applied = 0;
	let runStart = -Infinity;
	const RATE = events.length / 9; // whole run in ~9 s, then a short hold
	const v: number[] = [];

	const apply = (e: ColorEvent, time: number): void => {
		if (e.kind === 'color') state[e.v] = e.color;
		else if (e.kind === 'kempe') {
			for (const u of e.chain) {
				state[u] = state[u] === e.a ? e.b : state[u] === e.b ? e.a : state[u];
				flashUntil[u] = time + 0.35;
			}
		} else state.fill(-1);
	};

	return (time) => {
		if (time - runStart > 9 + 3) {
			state.fill(-1);
			flashUntil.fill(0);
			applied = 0;
			runStart = time;
		}
		const due = Math.min(events.length, Math.floor((time - runStart) * RATE));
		for (; applied < due; applied++) apply(events[applied], time);

		const yaw = time * 0.3;
		const pitch = 0.35;
		const P = map.points, C = map.centers;
		for (let i = 0; i < n; i++) {
			view(P[i * 3], P[i * 3 + 2], P[i * 3 + 1], yaw, pitch, v);
			if (v[2] < 0.05) {
				cells[i].setAttribute('display', 'none');
				continue;
			}
			const depth = v[2];
			let pts = '';
			for (let k = map.adjStart[i]; k < map.adjStart[i + 1]; k++) {
				const f = map.cellFaces[k];
				view(C[f * 3], C[f * 3 + 2], C[f * 3 + 1], yaw, pitch, v);
				pts += `${(cx + R * v[0]).toFixed(1)},${(cy - R * v[1]).toFixed(1)} `;
			}
			const base = flashUntil[i] > time ? FLASH : state[i] < 0 ? UNCOLORED : PALETTE[state[i]];
			const shade = 0.45 + 0.55 * depth;
			cells[i].setAttribute('display', 'inline');
			cells[i].setAttribute('points', pts);
			cells[i].setAttribute('fill', `rgb(${base[0] * shade},${base[1] * shade},${base[2] * shade})`);
		}

		let colored = 0;
		for (let i = 0; i < n; i++) if (state[i] >= 0) colored++;
		label.textContent = `${colored} / ${n} countries`;
	};
};
