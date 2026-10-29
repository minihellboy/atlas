import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { branchFactor, cubicRoots, preimages, quartic } from '../math';
import { C, label, num, serif, SHEET, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 470;
const P = { x0: 70, x1: 650, y0: 36, y1: 416 }; // plot box
const A = [-1, 1], B = [-2.5, 2.5]; // a across, b up
const RES = 2; // canvas pixels per SVG unit
const GRID = [232, 152]; // marching-squares grid for the curve Q = 0

const px = (a: number): number => P.x0 + ((a - A[0]) / (A[1] - A[0])) * (P.x1 - P.x0);
const py = (b: number): number => P.y1 - ((b - B[0]) / (B[1] - B[0])) * (P.y1 - P.y0);

// Segments of the zero set of f on a grid over the plot (marching squares)
function zeroSet(f: (a: number, b: number) => number): string {
	const [nx, ny] = GRID;
	const v = new Float64Array((nx + 1) * (ny + 1));
	const at = (i: number, j: number): [number, number] => [A[0] + ((A[1] - A[0]) * i) / nx, B[0] + ((B[1] - B[0]) * j) / ny];
	for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(...at(i, j));
	let d = '';
	const cross = (i0: number, j0: number, i1: number, j1: number): [number, number] => {
		const s = v[j0 * (nx + 1) + i0], t = v[j1 * (nx + 1) + i1], u = s / (s - t);
		const [a0, b0] = at(i0, j0), [a1, b1] = at(i1, j1);
		return [px(a0 + u * (a1 - a0)), py(b0 + u * (b1 - b0))];
	};
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
			const pts: [number, number][] = [];
			for (let e = 0; e < 4; e++) {
				const [p, q] = [c[e], c[(e + 1) % 4]];
				if (v[p[1] * (nx + 1) + p[0]] > 0 !== v[q[1] * (nx + 1) + q[0]] > 0) pts.push(cross(p[0], p[1], q[0], q[1]));
			}
			for (let k = 0; k + 1 < pts.length; k += 2) d += `M${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}L${pts[k + 1][0].toFixed(1)} ${pts[k + 1][1].toFixed(1)}`;
		}
	return d;
}

// Figure 6: a slice c = const of target space, coloured by the number of real
// preimages, with the walls Q = 0 and the harmless surface 27ac² − 9bc + 8 = 0.
export function countFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'How many real points map to (a, b, c)?',
		`A slice of target space at fixed ${tex`c`}. Green: ${tex`Q < 0`}, three real preimages; violet: ${tex`Q > 0`}, one. The faint bands are level sets of ${tex`\log|Q|`}. The white curve is ${tex`Q = 0`}, where the count jumps: two preimages escape to infinity there (section 7). The dashed yellow line is ${tex`27ac^2 - 9bc + 8 = 0`}, where the cubic's discriminant also vanishes; crossing it changes nothing, because there two preimages merely share their ${tex`x`}-coordinate. The red ring, when it is in view, is the point ${tex`(4/(27c^2), 4/(3c), c)`}: there the cubic degenerates to ${tex`-2c = 0`}, so it has no preimage at all, real or complex. Hover to solve the cubic at a point and list its real preimages, coloured by sheet. At ${tex`c = 0`} the slice shows the parabola ${tex`a = b^2/16`}, and ${tex`(-1/4, 0, 0)`} is the white dot.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0, (P.x1 - P.x0) * RES);
	const ctx = cv.getContext('2d')!;
	const img = ctx.createImageData(cv.width, cv.height);
	el('rect', { x: P.x0, y: P.y0, width: P.x1 - P.x0, height: P.y1 - P.y0, fill: 'none', stroke: C.axis }, svg);
	for (const a of [-1, -0.5, 0, 0.5, 1]) label(svg, px(a), P.y1 + 16, num(a, 1), 10, C.dim, { 'text-anchor': 'middle' });
	for (const b of [-2, -1, 0, 1, 2]) label(svg, P.x0 - 8, py(b) + 4, num(b, 0), 10, C.dim, { 'text-anchor': 'end' });
	label(svg, P.x1, P.y1 + 34, 'a →', 12, C.muted, { ...serif, 'text-anchor': 'end' });
	label(svg, P.x0 - 34, P.y0 + 10, 'b', 12, C.muted, serif);
	const title = label(svg, P.x0, P.y0 - 12, '', 13, C.text, serif);
	const qPath = el('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8 }, svg);
	const gLine = el('line', { stroke: C.accent, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, svg);
	const clip = el('clipPath', { id: 'jac-count-clip' }, svg);
	el('rect', { x: P.x0, y: P.y0, width: P.x1 - P.x0, height: P.y1 - P.y0 }, clip);
	gLine.setAttribute('clip-path', 'url(#jac-count-clip)');
	const missing = el('circle', { r: 6, fill: 'none', stroke: C.red, 'stroke-width': 2 }, svg);
	const special = el('circle', { r: 4, fill: '#fff' }, svg);
	const cursor = el('g', {}, svg);
	el('circle', { r: 5, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }, cursor);

	// Legend and info column
	const L = { x: 690, y: 50 };
	el('rect', { x: L.x, y: L.y - 9, width: 12, height: 12, fill: 'rgb(60,150,120)' }, svg);
	label(svg, L.x + 20, L.y + 1, 'Q < 0: three real preimages', 12, C.text);
	el('rect', { x: L.x, y: L.y + 13, width: 12, height: 12, fill: 'rgb(92,70,128)' }, svg);
	label(svg, L.x + 20, L.y + 23, 'Q > 0: one real preimage', 12, C.text);
	el('line', { x1: L.x, x2: L.x + 12, y1: L.y + 41, y2: L.y + 41, stroke: '#fff', 'stroke-width': 2 }, svg);
	label(svg, L.x + 20, L.y + 45, 'Q = 0: two preimages at infinity', 12, C.text);
	el('line', { x1: L.x, x2: L.x + 12, y1: L.y + 63, y2: L.y + 63, stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, svg);
	label(svg, L.x + 20, L.y + 67, '27ac² − 9bc + 8 = 0: double root of the cubic', 12, C.text);
	el('circle', { cx: L.x + 6, cy: L.y + 85, r: 5, fill: 'none', stroke: C.red, 'stroke-width': 2 }, svg);
	label(svg, L.x + 20, L.y + 89, 'not in the image of F', 12, C.text);
	const info = Array.from({ length: 9 }, (_, i) => label(svg, L.x, L.y + 132 + i * 21, '', 12, C.text));

	let c = 0.5, playing = false, clock = 0;
	let hover: [number, number] | null = null;

	function paint(): void {
		const { width: w, height: h, } = cv;
		const d = img.data;
		for (let j = 0; j < h; j++) {
			const b = B[1] - ((j + 0.5) / h) * (B[1] - B[0]);
			for (let i = 0; i < w; i++) {
				const a = A[0] + ((i + 0.5) / w) * (A[1] - A[0]);
				const q = quartic(a, b, c);
				// bands of log|Q| give the field some texture
				const band = 0.5 + 0.5 * Math.cos(2 * Math.PI * Math.log2(Math.abs(q) + 1e-12));
				const k = 4 * (j * w + i);
				if (q < 0) {
					d[k] = 34 + 16 * band;
					d[k + 1] = 92 + 34 * band;
					d[k + 2] = 76 + 26 * band;
				} else {
					d[k] = 48 + 20 * band;
					d[k + 1] = 36 + 14 * band;
					d[k + 2] = 70 + 30 * band;
				}
				d[k + 3] = 255;
			}
		}
		ctx.putImageData(img, 0, 0);
		qPath.setAttribute('d', zeroSet((a, b) => quartic(a, b, c)));
		// 27ac² − 9bc + 8 = 0 is the line a = (9bc − 8)/(27c²) in this slice
		if (Math.abs(c) > 1e-3) {
			const a = (b: number): number => (9 * b * c - 8) / (27 * c * c);
			gLine.setAttribute('x1', String(px(a(B[0]))));
			gLine.setAttribute('y1', String(py(B[0])));
			gLine.setAttribute('x2', String(px(a(B[1]))));
			gLine.setAttribute('y2', String(py(B[1])));
			gLine.setAttribute('visibility', 'visible');
		} else gLine.setAttribute('visibility', 'hidden');
		// The point where Q = 0 and 4 − 3bc = 0 together: no preimage
		const ma = 4 / (27 * c * c), mb = 4 / (3 * c);
		const inView = Math.abs(c) > 1e-3 && ma >= A[0] && ma <= A[1] && mb >= B[0] && mb <= B[1];
		missing.setAttribute('cx', String(px(ma)));
		missing.setAttribute('cy', String(py(mb)));
		missing.setAttribute('visibility', inView ? 'visible' : 'hidden');
		special.setAttribute('cx', String(px(-0.25)));
		special.setAttribute('cy', String(py(0)));
		special.setAttribute('visibility', Math.abs(c) < 0.005 ? 'visible' : 'hidden');
		title.textContent = `the slice c = ${num(c, 2)}`;
		describe();
	}

	function describe(): void {
		const [a, b] = hover ?? (Math.abs(c) < 0.005 ? [-0.25, 0] : [-0.4, 0.6]);
		cursor.setAttribute('transform', `translate(${px(a)} ${py(b)})`);
		const q = quartic(a, b, c), g = branchFactor(a, b, c);
		const roots = cubicRoots(q, 4 - 3 * b * c, -2 * c);
		const pre = preimages(a, b, c);
		const root = (r: { re: number; im: number }): string => (r.im === 0 ? num(r.re, 3) : `${num(r.re, 3)} ${r.im < 0 ? '−' : '+'} ${num(Math.abs(r.im), 3)}i`);
		info[0].textContent = `${hover ? 'pointer' : 'example'}: (a, b, c) = (${num(a, 3)}, ${num(b, 3)}, ${num(c, 2)})`;
		info[1].textContent = `Q = ${num(q, 4)} · 27ac² − 9bc + 8 = ${num(g, 3)}`;
		info[2].textContent = `cubic: ${num(q, 3)}·x³ + ${num(4 - 3 * b * c, 3)}·x ${c > 0 ? '−' : '+'} ${num(Math.abs(2 * c), 3)} = 0`;
		info[3].textContent = `roots x: ${roots.map(root).join(',  ')}`;
		info[4].textContent = `real preimages: ${pre.length}`;
		info[4].setAttribute('fill', pre.length === 3 ? C.green : C.violet);
		for (let k = 0; k < 3; k++) {
			const p = pre[k];
			info[5 + k].textContent = p ? `  (${num(p[0], 3)}, ${num(p[1], 3)}, ${num(p[2], 3)})` : '';
			info[5 + k].setAttribute('fill', pre.length === 3 ? SHEET[k] : C.text);
		}
		out.textContent = hover ? '' : 'hover over the slice';
	}

	svg.addEventListener('pointermove', (e) => {
		const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
		if (p.x < P.x0 || p.x > P.x1 || p.y < P.y0 || p.y > P.y1) hover = null;
		else hover = [A[0] + ((p.x - P.x0) / (P.x1 - P.x0)) * (A[1] - A[0]), B[1] - ((p.y - P.y0) / (P.y1 - P.y0)) * (B[1] - B[0])];
		describe();
	});
	svg.addEventListener('pointerleave', () => {
		hover = null;
		describe();
	});

	const play = button(fig.controls, 'Sweep c', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Sweep c';
	});
	const cs = slider(fig.controls, 'c', { min: -1.5, max: 1.5, step: 0.01, value: c, format: (v) => num(v, 2) }, (v) => {
		c = v;
		playing = false;
		play.textContent = 'Sweep c';
		paint();
	});
	button(fig.controls, 'c = 0', () => {
		c = 0;
		cs.value = '0';
		(cs.nextElementSibling as HTMLOutputElement).textContent = '0.00';
		paint();
	});
	button(fig.controls, 'c = 2/3', () => {
		c = 2 / 3;
		cs.value = String(c);
		(cs.nextElementSibling as HTMLOutputElement).textContent = num(c, 2);
		paint();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	paint();
	whenVisible(svg, (_t, dt) => {
		if (!playing) return;
		clock += dt;
		c = 1.4 * Math.sin(clock * 0.25);
		cs.value = String(c);
		(cs.nextElementSibling as HTMLOutputElement).textContent = num(c, 2);
		paint();
	});
}
