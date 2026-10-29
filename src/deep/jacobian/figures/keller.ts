import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { C, label, num, paintWarp, serif, shoelace, stage, warpCell, type Grid } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 440;
const DOM = { x: 24, y: 58, s: 330 }; // domain [−1, 1]²
const IMG = { x: 392, y: 40, s: 370 }; // image [−R, R]²
const R = 1.9;
const N = 12;
const HI = { i: 8, j: 7 }; // the measured cell

// A tame Keller map of the plane: K = Rθ ∘ S₂ ∘ S₁ with the shears
//   S₁(x, y) = (x, y + a x²),  S₂(x, y) = (x + b y², y)
// Each factor has Jacobian determinant 1, so K does, and K⁻¹ = S₁⁻¹ ∘ S₂⁻¹ ∘ Rθ⁻¹
// is again polynomial: S₁⁻¹(x, y) = (x, y − a x²), S₂⁻¹(x, y) = (x − b y², y).
interface Params {
	a: number;
	b: number;
	th: number;
}

function forward(p: Params, x: number, y: number, out: number[]): number[] {
	const y1 = y + p.a * x * x;
	const x2 = x + p.b * y1 * y1;
	const c = Math.cos(p.th), s = Math.sin(p.th);
	out[0] = c * x2 - s * y1;
	out[1] = s * x2 + c * y1;
	return out;
}

function inverse(p: Params, u: number, v: number, out: number[]): number[] {
	const c = Math.cos(p.th), s = Math.sin(p.th);
	const x2 = c * u + s * v, y1 = -s * u + c * v; // Rθ⁻¹
	const x = x2 - p.b * y1 * y1; // S₂⁻¹
	out[0] = x;
	out[1] = y1 - p.a * x * x; // S₁⁻¹
	return out;
}

// det J by the chain rule: det Rθ · det J_S₂ · det J_S₁, each evaluated as a
// 2 × 2 determinant from its partial derivatives (all three are 1 identically)
function detJ(p: Params, x: number, y: number): number {
	const y1 = y + p.a * x * x;
	const s1 = [1, 0, 2 * p.a * x, 1]; // ∂(x, y1)/∂(x, y)
	const s2 = [1, 2 * p.b * y1, 0, 1]; // ∂(x2, y1)/∂(x, y1)
	const mul = (m: number[], n: number[]): number[] => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3]];
	const c = Math.cos(p.th), s = Math.sin(p.th);
	const J = mul([c, -s, s, c], mul(s2, s1));
	return J[0] * J[3] - J[1] * J[2];
}

// Figure 2: a polynomial map of the plane with det J ≡ 1, its inverse, and a
// measured cell.
export function kellerFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'A Keller map of the plane: every cell keeps its area',
		`The square ${tex`[-1, 1]^2`} cut into 144 cells (left) and its image (right) under ${tex`K = R_\theta \circ S_2 \circ S_1`}, two polynomial shears followed by a rotation. The grid is badly distorted, yet the Jacobian determinant is 1 at every point, so every cell keeps its area: the outlined one is measured by the shoelace formula on 256 boundary points. This ${tex`K`} is invertible, and its inverse is again a polynomial map: undo the factors in reverse order. Move the pointer over either panel to see a point and its partner. In the plane, maps built like this are the only polynomial automorphisms there are (Jung, van der Kulk); whether every polynomial map of the plane with constant non-zero Jacobian determinant is invertible is still unknown.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const dctx = canvas(DOM.x, DOM.y, DOM.s, DOM.s, DOM.s * 2).getContext('2d')!;
	const ictx = canvas(IMG.x, IMG.y, IMG.s, IMG.s, IMG.s * 2).getContext('2d')!;
	el('rect', { x: DOM.x, y: DOM.y, width: DOM.s, height: DOM.s, fill: 'none', stroke: C.axis }, svg);
	el('rect', { x: IMG.x, y: IMG.y, width: IMG.s, height: IMG.s, fill: 'none', stroke: C.axis }, svg);
	label(svg, DOM.x + DOM.s / 2, DOM.y - 14, 'the square [−1, 1]²', 12, C.text, { ...serif, 'text-anchor': 'middle' });
	label(svg, IMG.x + IMG.s / 2, 26, 'its image under K', 12, C.text, { ...serif, 'text-anchor': 'middle' });
	const DX = (x: number): number => DOM.x + ((x + 1) / 2) * DOM.s, DY = (y: number): number => DOM.y + ((1 - y) / 2) * DOM.s;
	const IX = (x: number): number => IMG.x + ((x + R) / (2 * R)) * IMG.s, IY = (y: number): number => IMG.y + ((R - y) / (2 * R)) * IMG.s;
	const hiDom = el('rect', { fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }, svg);
	const hiImg = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }, svg);
	const pDom = el('circle', { r: 5, fill: C.accent, stroke: '#0b0b0f', 'stroke-width': 1.5 }, svg);
	const pImg = el('circle', { r: 5, fill: C.accent, stroke: '#0b0b0f', 'stroke-width': 1.5 }, svg);

	// Info column
	const T = { x: 796, y: 60 };
	const lines: [string, string][] = [
		['S₁(x, y) = (x, y + a·x²)', '#e8dcb8'],
		['S₂(x, y) = (x + b·y², y)', '#e8dcb8'],
		['K = Rθ ∘ S₂ ∘ S₁, det J ≡ 1', '#e8dcb8'],
		['K⁻¹ = S₁⁻¹ ∘ S₂⁻¹ ∘ Rθ⁻¹, with', C.muted],
		['S₁⁻¹(x, y) = (x, y − a·x²)', C.muted],
		['S₂⁻¹(x, y) = (x − b·y², y)', C.muted],
	];
	lines.forEach(([s, c], i) => label(svg, T.x, T.y + i * 21 + (i >= 3 ? 10 : 0), s, 12, c));
	const info = Array.from({ length: 7 }, (_, i) => label(svg, T.x, T.y + 158 + i * 21, '', 12, C.text));

	const p: Params = { a: 0.5, b: 0.35, th: 0.2 };
	let playing = true, clock = 0, hover: { side: 'dom' | 'img'; x: number; y: number } | null = null;
	const g: Grid = { x0: -1, y0: -1, w: 2, h: 2, nx: N, ny: N };
	const colour = (i: number, j: number): string => {
		if (i === HI.i && j === HI.j) return 'hsl(42 90% 60%)';
		const even = (i + j) % 2 === 0;
		return `hsl(${200 + 110 * (i / N) - 50 * (j / N)} ${even ? 55 : 45}% ${even ? 46 : 30}%)`;
	};
	const f = (x: number, y: number, o: number[]): number[] => forward(p, x, y, o);

	function draw(): void {
		paintWarp(dctx, (x, y, o) => ((o[0] = x), (o[1] = y), o), g, { x0: -1, x1: 1, y0: -1, y1: 1 }, colour, 1);
		paintWarp(ictx, f, g, { x0: -R, x1: R, y0: -R, y1: R }, colour, 10);
		const h = 2 / N, cx = -1 + HI.i * h, cy = -1 + HI.j * h;
		hiDom.setAttribute('x', String(DX(cx)));
		hiDom.setAttribute('y', String(DY(cy + h)));
		hiDom.setAttribute('width', String((h / 2) * DOM.s));
		hiDom.setAttribute('height', String((h / 2) * DOM.s));
		const b = warpCell(f, cx, cy, h, h, 64);
		let d = '';
		for (let k = 0; k < b.length; k += 2) d += `${k ? 'L' : 'M'}${IX(b[k]).toFixed(1)} ${IY(b[k + 1]).toFixed(1)}`;
		hiImg.setAttribute('d', d + 'Z');
		const area = shoelace(b);

		// The tracked point: under the pointer, or wandering
		let x: number, y: number;
		const q = [0, 0];
		if (hover?.side === 'img') [x, y] = inverse(p, hover.x, hover.y, q);
		else if (hover) [x, y] = [hover.x, hover.y];
		else [x, y] = [0.7 * Math.cos(clock * 0.6), 0.7 * Math.sin(clock * 0.9)];
		const k = forward(p, x, y, [0, 0]);
		const back = inverse(p, k[0], k[1], [0, 0]);
		pDom.setAttribute('cx', String(DX(x)));
		pDom.setAttribute('cy', String(DY(y)));
		pImg.setAttribute('cx', String(IX(k[0])));
		pImg.setAttribute('cy', String(IY(k[1])));
		const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
		pDom.setAttribute('visibility', inside ? 'visible' : 'hidden');

		info[0].textContent = `a = ${num(p.a, 2)},  b = ${num(p.b, 2)},  θ = ${num(p.th, 2)}`;
		info[1].textContent = `outlined cell, area now ${area.toFixed(6)}`;
		info[1].setAttribute('fill', C.accent);
		info[2].textContent = `outlined cell, area before ${(h * h).toFixed(6)}`;
		info[2].setAttribute('fill', C.muted);
		info[3].textContent = `point p = (${num(x, 3)}, ${num(y, 3)})${inside ? '' : ', outside'}`;
		info[4].textContent = `K(p) = (${num(k[0], 3)}, ${num(k[1], 3)})`;
		info[5].textContent = `det J at p = ${detJ(p, x, y).toFixed(6)}`;
		info[5].setAttribute('fill', C.green);
		info[6].textContent = `|K⁻¹(K(p)) − p| = ${Math.hypot(back[0] - x, back[1] - y).toExponential(1)}`;
		info[6].setAttribute('fill', C.muted);
		out.textContent = `degree of K: ${p.a && p.b ? 4 : p.a || p.b ? 2 : 1} · degree of K⁻¹: ${p.a && p.b ? 4 : p.a || p.b ? 2 : 1}`;
	}

	svg.addEventListener('pointermove', (e) => {
		const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
		if (q.x >= DOM.x && q.x <= DOM.x + DOM.s && q.y >= DOM.y && q.y <= DOM.y + DOM.s) hover = { side: 'dom', x: ((q.x - DOM.x) / DOM.s) * 2 - 1, y: 1 - ((q.y - DOM.y) / DOM.s) * 2 };
		else if (q.x >= IMG.x && q.x <= IMG.x + IMG.s && q.y >= IMG.y && q.y <= IMG.y + IMG.s) hover = { side: 'img', x: ((q.x - IMG.x) / IMG.s) * 2 * R - R, y: R - ((q.y - IMG.y) / IMG.s) * 2 * R };
		else hover = null;
		draw();
	});
	svg.addEventListener('pointerleave', () => {
		hover = null;
		draw();
	});

	const play = button(fig.controls, 'Pause', (bt) => {
		playing = !playing;
		bt.textContent = playing ? 'Pause' : 'Play';
	});
	const stop = (): void => {
		playing = false;
		play.textContent = 'Play';
	};
	const sa = slider(fig.controls, 'a', { min: -0.7, max: 0.7, step: 0.01, value: p.a, format: (v) => num(v, 2) }, (v) => ((p.a = v), stop(), draw()));
	const sb = slider(fig.controls, 'b', { min: -0.5, max: 0.5, step: 0.01, value: p.b, format: (v) => num(v, 2) }, (v) => ((p.b = v), stop(), draw()));
	const st = slider(fig.controls, 'θ', { min: -0.8, max: 0.8, step: 0.01, value: p.th, format: (v) => num(v, 2) }, (v) => ((p.th = v), stop(), draw()));
	spacer(fig.controls);
	const out = readout(fig.controls);
	const sync = (s: HTMLInputElement, v: number): void => {
		s.value = String(v);
		(s.nextElementSibling as HTMLOutputElement).textContent = num(v, 2);
	};

	draw();
	whenVisible(svg, (_t, dt) => {
		clock += dt;
		if (playing) {
			p.a = 0.65 * Math.sin(clock * 0.45);
			p.b = 0.45 * Math.sin(clock * 0.45 * 1.37 + 1.1);
			p.th = 0.35 * Math.sin(clock * 0.21);
			sync(sa, p.a);
			sync(sb, p.b);
			sync(st, p.th);
		}
		draw();
	});
}
