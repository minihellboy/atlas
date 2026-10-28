import { mulberry32 } from '../../scenes/fourcolor/geometry';
import { createSvg, el, H, hsl, pathD, text, view, W, type Thumb } from './svg';

// --- Percolation -------------------------------------------------------------

// 2D bond percolation (p_c = 1/2 exactly on Z², Kesten 1980) as a flat stand-in
// for the 3D demo. Each edge keeps one random label U and is open iff U < p,
// so sweeping p grows and shrinks the clusters monotonically.
export const percolation: Thumb = (host) => {
	const svg = createSvg(host);
	const NX = 30, NY = 15, S = 10, ox = 15, oy = 22;
	const rng = mulberry32(5);

	const ea: number[] = [];
	const eb: number[] = [];
	for (let y = 0; y < NY; y++) {
		for (let x = 0; x < NX; x++) {
			const i = y * NX + x;
			if (x + 1 < NX) ea.push(i), eb.push(i + 1);
			if (y + 1 < NY) ea.push(i), eb.push(i + NX);
		}
	}
	const E = ea.length;
	const label = Float64Array.from({ length: E }, () => rng());
	const parent = new Int32Array(NX * NY);
	const size = new Int32Array(NX * NY);
	const find = (i: number): number => {
		while (parent[i] !== i) i = parent[i] = parent[parent[i]];
		return i;
	};
	const nx = (i: number): number => ox + (i % NX) * S;
	const ny = (i: number): number => oy + Math.floor(i / NX) * S;

	const rest = el('path', { stroke: '#5b6b8c', 'stroke-width': 1, 'stroke-opacity': 0.7, fill: 'none' }, svg);
	const giant = el('path', { stroke: '#f2b84a', 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none' }, svg);
	const info = text(svg, 10, 15, '');
	// p gauge with the critical value marked
	const GX0 = 196, GX1 = 306, GY = 12;
	el('line', { x1: GX0, x2: GX1, y1: GY, y2: GY, stroke: '#3a3a48', 'stroke-width': 2 }, svg);
	el('line', { x1: (GX0 + GX1) / 2, x2: (GX0 + GX1) / 2, y1: GY - 5, y2: GY + 5, stroke: '#e2574c' }, svg);
	const knob = el('circle', { cy: GY, r: 3.5, fill: '#fff' }, svg);

	return (time) => {
		const p = 0.5 + 0.16 * Math.sin(time * 0.45);
		for (let i = 0; i < parent.length; i++) {
			parent[i] = i;
			size[i] = 1;
		}
		for (let e = 0; e < E; e++) {
			if (label[e] >= p) continue;
			let a = find(ea[e]), b = find(eb[e]);
			if (a === b) continue;
			if (size[a] < size[b]) [a, b] = [b, a];
			parent[b] = a;
			size[a] += size[b];
		}
		let best = 0;
		for (let i = 0; i < parent.length; i++) if (find(i) === i && size[i] > size[best]) best = i;
		best = find(best);

		let dGiant = '';
		let dRest = '';
		for (let e = 0; e < E; e++) {
			if (label[e] >= p) continue;
			const seg = `M${nx(ea[e])} ${ny(ea[e])}L${nx(eb[e])} ${ny(eb[e])}`;
			if (find(ea[e]) === best) dGiant += seg;
			else dRest += seg;
		}
		giant.setAttribute('d', dGiant);
		rest.setAttribute('d', dRest);
		info.textContent = `p = ${p.toFixed(3)}  largest ${size[best]} / ${NX * NY}`;
		knob.setAttribute('cx', (GX0 + ((p - 0.3) / 0.4) * (GX1 - GX0)).toFixed(1));
	};
};

// --- Vortex rings ------------------------------------------------------------

// Two coaxial rings leapfrogging, drawn kinematically (the lab simulates the
// real Biot–Savart dynamics): the rear ring contracts, speeds up and slips
// through the front one, which widens and slows. Red = stretching, blue = shrinking.
export const vortex: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = W / 2, cy = H / 2 + 6, scale = 52;
	const rings = [0, 1].map(() => ({
		back: el('path', { fill: 'none', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.45 }, svg),
		front: el('path', { fill: 'none', 'stroke-width': 6.5, 'stroke-linecap': 'round' }, svg),
	}));
	// Tracers swirl around each ring's core (poloidal motion)
	const TRACERS = 140;
	const rng = mulberry32(3);
	const tracers = Array.from({ length: TRACERS }, (_, i) => ({
		ring: i % 2,
		alpha: rng() * Math.PI * 2,
		beta: rng() * Math.PI * 2,
		rho: 0.12 + rng() * 0.22,
		dot: el('circle', { r: 0.9 + rng() * 0.6, fill: '#c9d3ea', 'fill-opacity': 0.5 }, svg),
	}));
	text(svg, 10, 16, 'leapfrogging vortex rings');

	const v: number[] = [];
	// Ring axis along screen x, tilted towards the viewer so rings read as ellipses
	const point = (x: number, r: number, a: number): number[] => {
		view(x, r * Math.sin(a), r * Math.cos(a), -1.15, 0.22, v);
		return [cx + scale * v[0], cy - scale * v[1], v[2]];
	};

	return (time) => {
		const phi = time * 0.7;
		const state = [
			{ r: 1 + 0.32 * Math.cos(phi), x: 0.75 * Math.sin(phi), dr: -Math.sin(phi) },
			{ r: 1 - 0.32 * Math.cos(phi), x: -0.75 * Math.sin(phi), dr: Math.sin(phi) },
		];
		state.forEach((s, i) => {
			const front: number[] = [];
			const back: number[] = [];
			for (let k = 0; k <= 64; k++) {
				const [x, y, z] = point(s.x, s.r, (k / 64) * Math.PI * 2);
				(z >= 0 ? front : back).push(x, y);
				(z >= 0 ? back : front).push(NaN, NaN);
			}
			const color = s.dr > 0 ? hsl(0.01, 0.75, 0.42 + 0.18 * s.dr) : hsl(0.62, 0.55, 0.5 - 0.15 * s.dr);
			rings[i].front.setAttribute('d', pathD(front));
			rings[i].back.setAttribute('d', pathD(back));
			rings[i].front.setAttribute('stroke', color);
			rings[i].back.setAttribute('stroke', color);
		});

		for (const t of tracers) {
			const s = state[t.ring];
			const beta = t.beta + time * 2.2;
			const a = t.alpha + time * 0.05;
			const [x, y] = point(s.x + t.rho * Math.cos(beta), s.r + t.rho * Math.sin(beta), a);
			t.dot.setAttribute('cx', x.toFixed(1));
			t.dot.setAttribute('cy', y.toFixed(1));
		}
	};
};

// --- Condorcet ---------------------------------------------------------------

// Left: a Möbius band with a walker carrying a crosswise flag that comes back
// flipped after one lap. Right: the majority cycle A > B > C > A of the
// classic profile ABC, BCA, CAB (each pair won 2 to 1)
export const condorcet: Thumb = (host) => {
	const svg = createSvg(host);
	const MX = 98, MY = 96, MS = 50;
	const RULINGS = 64;
	const rulings = Array.from({ length: RULINGS }, (_, i) =>
		el('line', { stroke: hsl(i / RULINGS, 0.55, 0.55), 'stroke-width': 1.4 }, svg)
	);
	const edge = el('path', { fill: 'none', stroke: '#d8d8e4', 'stroke-width': 1 }, svg);
	const flag = el('line', { stroke: '#ffe066', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
	const walker = el('circle', { r: 3.5, fill: '#ffe066' }, svg);
	text(svg, 10, 16, 'Möbius band: flag flips per lap');

	// Triangle with cyclic majority arrows
	const T = { A: [236, 40], B: [290, 128], C: [182, 128] } as const;
	const defs = el('defs', {}, svg);
	const marker = el('marker', { id: 'cd-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: '#e2574c' }, marker);
	const arrows = (
		[
			['A', 'B'],
			['B', 'C'],
			['C', 'A'],
		] as const
	).map(([p, q]) => {
		const [x0, y0] = T[p];
		const [x1, y1] = T[q];
		const ux = (x1 - x0) / Math.hypot(x1 - x0, y1 - y0), uy = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0);
		return el('line', { x1: x0 + ux * 13, y1: y0 + uy * 13, x2: x1 - ux * 13, y2: y1 - uy * 13, stroke: '#e2574c', 'stroke-width': 2, 'marker-end': 'url(#cd-arrow)' }, svg);
	});
	for (const [name, [x, y]] of Object.entries(T)) {
		el('circle', { cx: x, cy: y, r: 9, fill: '#e9e9f0' }, svg);
		text(svg, x - 3.2, y + 3.5, name, { fill: '#111', 'font-size': 10, 'font-weight': 700, 'font-family': 'system-ui, sans-serif' });
	}
	text(svg, 196, 160, 'each pair won 2 : 1', { 'font-size': 9 });
	text(svg, 186, 172, 'majority is cyclic', { 'font-size': 9, fill: '#e2574c' });

	const v: number[] = [];
	const band = (u: number, w: number, yaw: number): number[] => {
		const r = 1 + 0.42 * w * Math.cos(u / 2);
		view(r * Math.cos(u), 0.42 * w * Math.sin(u / 2), r * Math.sin(u), yaw, 0.55, v);
		return [MX + MS * v[0], MY - MS * v[1], v[2]];
	};

	return (time) => {
		const yaw = time * 0.18;
		for (let i = 0; i < RULINGS; i++) {
			const u = (i / RULINGS) * Math.PI * 2;
			const [x0, y0, z0] = band(u, -1, yaw);
			const [x1, y1, z1] = band(u, 1, yaw);
			rulings[i].setAttribute('x1', x0.toFixed(1));
			rulings[i].setAttribute('y1', y0.toFixed(1));
			rulings[i].setAttribute('x2', x1.toFixed(1));
			rulings[i].setAttribute('y2', y1.toFixed(1));
			rulings[i].setAttribute('stroke-opacity', (0.35 + 0.35 * (z0 + z1 + 2) / 4).toFixed(2));
		}
		// The boundary is a single closed curve: w = 1 traced over u ∈ [0, 4π]
		const xy: number[] = [];
		for (let k = 0; k <= 160; k++) {
			const [x, y] = band((k / 160) * Math.PI * 4, 1, yaw);
			xy.push(x, y);
		}
		edge.setAttribute('d', pathD(xy));

		const u = (time * 0.7) % (Math.PI * 4);
		const [wx, wy] = band(u, 0, yaw);
		const [fx, fy] = band(u, 0.85, yaw);
		walker.setAttribute('cx', wx.toFixed(1));
		walker.setAttribute('cy', wy.toFixed(1));
		flag.setAttribute('x1', wx.toFixed(1));
		flag.setAttribute('y1', wy.toFixed(1));
		flag.setAttribute('x2', fx.toFixed(1));
		flag.setAttribute('y2', fy.toFixed(1));

		const pulse = Math.floor(time / 0.8) % 3;
		arrows.forEach((a, i) => a.setAttribute('stroke-width', i === pulse ? '3.2' : '1.8'));
	};
};
