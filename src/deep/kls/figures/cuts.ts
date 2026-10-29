import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { clipHalf, convexHull, eig2, halvingCut, moments, regularPolygon, rng, type FlatCut, type Pt } from '../math';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 430;
const BODY = { cx: 215, cy: 215, s: 150 }; // world [-1.3, 1.3] -> about 390 px
const G = { x0: 540, x1: 1070, y0: 46, y1: 300 };
const NT = 180;

const PRESETS: [string, () => Pt[]][] = [
	['Pentagon', () => convexHull([[-1.1, -0.35], [0.2, -0.75], [1.15, -0.2], [0.65, 0.55], [-0.75, 0.45]])],
	['Square', () => regularPolygon(4, 1.05, Math.PI / 4)],
	['Triangle', () => regularPolygon(3, 1.15, Math.PI / 2)],
	['Hexagon', () => regularPolygon(6, 1.05)],
	['Disc', () => regularPolygon(72, 1)],
	['Needle', () => regularPolygon(72, 1, 0, 1.22, 0.16)],
	['Random', () => {
		const r = rng(Date.now() % 100000);
		return convexHull(Array.from({ length: 9 }, () => [2.2 * r() - 1.1, 1.6 * r() - 0.8] as Pt));
	}],
];

export function cutsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'Halving a convex body with straight cuts',
		`For each direction ${tex`\theta`} the yellow line splits the area exactly in half (found by bisection on its offset). Its cost is the Cheeger ratio ${tex`h = (\text{cut length} / \text{area}) / \tfrac12`}. The blue curve is ${tex`h\cdot\sigma_\theta`}, where ${tex`\sigma_\theta`} is the spread of the body across the cut; for every convex body in every dimension it stays inside the green band ${tex`[1/\sqrt{3}, \sqrt{2}]`}, because the one-dimensional shadow of a convex body is log-concave. The yellow curve is ${tex`h\cdot\sigma_{\max}`}, the cost measured against the body's largest spread: it is smallest when the cut runs across the long axis. Drag the corners.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const X = (x: number): number => BODY.cx + x * BODY.s;
	const Y = (y: number): number => BODY.cy - y * BODY.s;

	const bodyG = el('g', {}, svg);
	const halfA = el('path', { fill: '#3f6f9a', 'fill-opacity': 0.55 }, bodyG);
	const halfB = el('path', { fill: '#7a5a9a', 'fill-opacity': 0.55 }, bodyG);
	const outline = el('path', { fill: 'none', stroke: '#8a8aa0', 'stroke-width': 1.2 }, bodyG);
	const ellipse = el('ellipse', { fill: 'none', stroke: C.dim, 'stroke-dasharray': '3 4' }, bodyG);
	const cutLine = el('line', { stroke: C.accent, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, bodyG);
	const handles = el('g', {}, svg);
	label(svg, 24, 24, 'dashed: the covariance ellipse (2σ)', 10, C.dim);

	const chart = el('g', {}, svg);
	const curves = el('g', {}, svg);
	const cursor = el('g', {}, svg);
	const vline = el('line', { y1: G.y0, y2: G.y1, stroke: C.text, 'stroke-opacity': 0.4 }, cursor);
	const dotS = el('circle', { r: 4.5, fill: C.blue }, cursor);
	const dotM = el('circle', { r: 4.5, fill: C.accent }, cursor);
	const bestMark = el('circle', { r: 6, fill: 'none', stroke: C.green, 'stroke-width': 2 }, svg);
	const info = Array.from({ length: 4 }, (_, i) => label(svg, G.x0, G.y1 + 52 + i * 19, '', 12, i === 3 ? C.green : C.text));

	let poly = PRESETS[0][1]();
	let theta = 0.35, auto = true;
	let table: FlatCut[] = [], mom = moments(poly), sMax = 1, yMax = 2;

	const px = (deg: number): number => G.x0 + (deg / 180) * (G.x1 - G.x0);
	const py = (v: number): number => G.y1 - (v / yMax) * (G.y1 - G.y0);

	function rebuild(withHandles = true): void {
		mom = moments(poly);
		const e = eig2(mom.cov);
		sMax = Math.sqrt(e.l1);
		table = Array.from({ length: NT }, (_, i) => halvingCut(poly, (i / NT) * Math.PI, mom));
		yMax = Math.max(2, Math.ceil(Math.max(...table.map((c) => c.h * sMax)) * 1.1 * 2) / 2);

		outline.setAttribute('d', pathD(poly.flatMap(([x, y]) => [X(x), Y(y)]), true));
		ellipse.setAttribute('cx', String(X(mom.mean[0])));
		ellipse.setAttribute('cy', String(Y(mom.mean[1])));
		ellipse.setAttribute('rx', String(2 * sMax * BODY.s));
		ellipse.setAttribute('ry', String(2 * Math.sqrt(Math.max(0, e.l2)) * BODY.s));
		ellipse.setAttribute('transform', `rotate(${(-Math.atan2(e.v[1], e.v[0]) * 180) / Math.PI} ${X(mom.mean[0])} ${Y(mom.mean[1])})`);

		if (withHandles) {
			handles.replaceChildren();
			if (poly.length <= 14) poly.forEach((p, i) => handle(p, i));
		}

		chart.replaceChildren();
		const yt: [number, string][] = [];
		for (let v = 0; v <= yMax + 1e-9; v += yMax > 4 ? 1 : 0.5) yt.push([v, v.toFixed(1)]);
		axes(chart, G, [0, 45, 90, 135, 180].map((d) => [d, `${d}°`]), yt, px, py);
		el('rect', { x: G.x0, width: G.x1 - G.x0, y: py(Math.SQRT2), height: py(1 / Math.sqrt(3)) - py(Math.SQRT2), fill: C.green, 'fill-opacity': 0.08 }, chart);
		for (const v of [1 / Math.sqrt(3), Math.SQRT2]) el('line', { x1: G.x0, x2: G.x1, y1: py(v), y2: py(v), stroke: C.green, 'stroke-opacity': 0.5, 'stroke-dasharray': '4 4' }, chart);
		label(chart, G.x1 - 4, py(Math.SQRT2) - 5, '√2', 10, C.green, { 'text-anchor': 'end' });
		label(chart, G.x1 - 4, py(1 / Math.sqrt(3)) + 13, '1/√3', 10, C.green, { 'text-anchor': 'end' });
		label(chart, G.x0, G.y0 - 18, 'cost of the halving cut, as a function of its direction θ', 13, C.text, serif);
		label(chart, G.x1, G.y1 + 32, 'direction θ of the cut\'s normal →', 10, C.muted, { 'text-anchor': 'end' });

		curves.replaceChildren();
		const curve = (f: (c: FlatCut) => number, color: string): void => {
			const pts = table.flatMap((c, i) => [px((i / NT) * 180), py(f(c))]);
			pts.push(px(180), py(f(table[0])));
			el('path', { d: pathD(pts), fill: 'none', stroke: color, 'stroke-width': 2 }, curves);
		};
		curve((c) => c.h * c.sigma, C.blue);
		curve((c) => c.h * sMax, C.accent);
		label(curves, G.x0 + 8, G.y1 + 32, '— h·σθ', 11, C.blue);
		label(curves, G.x0 + 82, G.y1 + 32, '— h·σmax', 11, C.accent);

		const best = table.reduce((b, c) => (c.h < b.h ? c : b));
		bestMark.setAttribute('cx', String(px((best.theta * 180) / Math.PI)));
		bestMark.setAttribute('cy', String(py(best.h * sMax)));
		const worst = table.reduce((b, c) => (c.h > b.h ? c : b));
		info[3].textContent = `best straight cut: θ = ${((best.theta * 180) / Math.PI).toFixed(0)}°, h·σmax = ${(best.h * sMax).toFixed(3)}  ·  worst: ${(worst.h * sMax).toFixed(2)}`;
		draw();
	}

	function handle(p: Pt, i: number): void {
		const c = el('circle', { cx: X(p[0]), cy: Y(p[1]), r: 7, fill: '#d6d6e0', 'fill-opacity': 0.15, stroke: '#d6d6e0', 'stroke-width': 1.5 }, handles);
		c.style.cursor = 'grab';
		c.addEventListener('pointerdown', (ev) => {
			ev.preventDefault();
			c.setPointerCapture(ev.pointerId);
			const pts = poly.map((v) => [...v] as Pt);
			const move = (e: PointerEvent): void => {
				const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
				pts[i] = [Math.max(-1.35, Math.min(1.35, (q.x - BODY.cx) / BODY.s)), Math.max(-1.35, Math.min(1.35, (BODY.cy - q.y) / BODY.s))];
				const hull = convexHull(pts);
				if (hull.length < 3 || moments(hull).area < 0.05) return;
				c.setAttribute('cx', String(X(pts[i][0])));
				c.setAttribute('cy', String(Y(pts[i][1])));
				poly = hull;
				rebuild(false);
			};
			const up = (): void => {
				c.removeEventListener('pointermove', move);
				rebuild(true); // corners that fell inside the hull disappear
			};
			c.addEventListener('pointermove', move);
			c.addEventListener('pointerup', up, { once: true });
		});
	}

	function draw(): void {
		const i = Math.round((theta / Math.PI) * NT) % NT;
		const c = table[i];
		const u: Pt = [Math.cos(c.theta), Math.sin(c.theta)];
		const a = clipHalf(poly, u, c.s);
		const b = clipHalf(poly, [-u[0], -u[1]], -c.s);
		halfA.setAttribute('d', pathD(a.flatMap(([x, y]) => [X(x), Y(y)]), true));
		halfB.setAttribute('d', pathD(b.flatMap(([x, y]) => [X(x), Y(y)]), true));
		cutLine.setAttribute('x1', String(X(c.ends[0][0])));
		cutLine.setAttribute('y1', String(Y(c.ends[0][1])));
		cutLine.setAttribute('x2', String(X(c.ends[1][0])));
		cutLine.setAttribute('y2', String(Y(c.ends[1][1])));
		const deg = (i / NT) * 180;
		vline.setAttribute('x1', String(px(deg)));
		vline.setAttribute('x2', String(px(deg)));
		dotS.setAttribute('cx', String(px(deg)));
		dotS.setAttribute('cy', String(py(c.h * c.sigma)));
		dotM.setAttribute('cx', String(px(deg)));
		dotM.setAttribute('cy', String(py(c.h * sMax)));
		const A = Math.abs(mom.area);
		info[0].textContent = `θ = ${deg.toFixed(0)}° · cut length ${c.length.toFixed(3)} · halves: ${(Math.abs(moments(a).area) / A).toFixed(4)} and ${(Math.abs(moments(b).area) / A).toFixed(4)} of the area`;
		info[1].textContent = `h = (${c.length.toFixed(3)} / ${A.toFixed(3)}) / ½ = ${c.h.toFixed(3)}   ·   σθ = ${c.sigma.toFixed(3)}, σmax = ${sMax.toFixed(3)}`;
		info[2].textContent = `h·σθ = ${(c.h * c.sigma).toFixed(3)}  (in [0.577, 1.414])   ·   h·σmax = ${(c.h * sMax).toFixed(3)}`;
		out.textContent = `${poly.length} corners · area ${A.toFixed(3)}`;
	}

	for (const [name, make] of PRESETS)
		button(fig.controls, name, () => {
			poly = make();
			rebuild();
		});
	const play = button(fig.controls, 'Pause', (b) => {
		auto = !auto;
		b.textContent = auto ? 'Pause' : 'Rotate';
	});
	const thetaInput = slider(fig.controls, 'θ', { min: 0, max: 179, step: 1, value: 20, format: (v) => `${v}°` }, (v) => {
		auto = false;
		play.textContent = 'Rotate';
		theta = (v / 180) * Math.PI;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	rebuild();
	whenVisible(svg, (_t, dt) => {
		if (!auto) return;
		theta = (theta + dt * 0.35) % Math.PI;
		thetaInput.value = String(Math.round((theta * 180) / Math.PI) % 180);
		(thetaInput.nextElementSibling as HTMLOutputElement).textContent = `${thetaInput.value}°`;
		draw();
	});
}
