import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { C, label, num, paintWarp, serif, stage, type Grid } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 440;
const X0 = -1.2, X1 = 0.8; // the strip's width in x
const YMAX = 3 * Math.PI; // tallest strip
const DOM = { x: 70, y: 40, h: 360 }; // domain panel: y ∈ [−YMAX/2, YMAX/2] over h px
const S = DOM.h / YMAX; // px per unit in the domain
const IMG = { x: 330, y: 40, s: 360 }; // image panel, world [−R, R]²
const R = 2.4;

// The complex exponential as a map of the plane
const expMap = (x: number, y: number, out: number[]): number[] => {
	const r = Math.exp(x);
	out[0] = r * Math.cos(y);
	out[1] = r * Math.sin(y);
	return out;
};

// Figure 1: the exponential map is a local diffeomorphism everywhere (det J =
// e^{2x} > 0) and still wraps a tall strip around the origin more than once.
export function expFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'Locally invertible everywhere, globally not: the exponential map',
		`Left: a strip of the plane, cut into cells; right: its image under ${tex`(x, y) \mapsto (e^x \cos y, e^x \sin y)`}, the complex exponential ${tex`z \mapsto e^z`}. The Jacobian determinant is ${tex`e^{2x}`}, never zero, so every small enough cell is mapped one-to-one: the inverse function theorem holds at every point. But as soon as the strip is taller than ${tex`2\pi`} its image wraps around the origin and overlaps itself (cells from the second turn are drawn in amber), and the two white points, a height ${tex`2\pi`} apart, land on the same spot. The exponential is not a polynomial. The Jacobian conjecture asked whether polynomials can do this.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const dom = canvas(DOM.x, DOM.y, (X1 - X0) * S, DOM.h, Math.round((X1 - X0) * S * 2));
	const img = canvas(IMG.x, IMG.y, IMG.s, IMG.s, IMG.s * 2);
	const dctx = dom.getContext('2d')!, ictx = img.getContext('2d')!;

	// Frames and labels
	el('rect', { x: DOM.x, y: DOM.y, width: (X1 - X0) * S, height: DOM.h, fill: 'none', stroke: C.axis }, svg);
	el('rect', { x: IMG.x, y: IMG.y, width: IMG.s, height: IMG.s, fill: 'none', stroke: C.axis }, svg);
	label(svg, DOM.x + ((X1 - X0) * S) / 2, 26, 'the strip (x, y)', 12, C.text, { ...serif, 'text-anchor': 'middle' });
	label(svg, IMG.x + IMG.s / 2, 26, 'its image (eˣ cos y, eˣ sin y)', 12, C.text, { ...serif, 'text-anchor': 'middle' });
	const DY = (y: number): number => DOM.y + DOM.h / 2 - y * S;
	for (const k of [-1, 0, 1]) {
		el('line', { x1: DOM.x - 6, x2: DOM.x, y1: DY(k * Math.PI), y2: DY(k * Math.PI), stroke: C.axis }, svg);
		label(svg, DOM.x - 9, DY(k * Math.PI) + 4, k ? `${k < 0 ? '−' : ''}π` : '0', 10, C.dim, { 'text-anchor': 'end' });
	}
	label(svg, DOM.x, DOM.y + DOM.h + 16, `x ∈ [${num(X0, 1)}, ${num(X1, 1)}]`, 10, C.dim);
	const IX = (x: number): number => IMG.x + ((x + R) / (2 * R)) * IMG.s;
	const IY = (y: number): number => IMG.y + ((R - y) / (2 * R)) * IMG.s;
	el('circle', { cx: IX(0), cy: IY(0), r: 3, fill: 'none', stroke: C.muted }, svg);
	label(svg, IMG.x + IMG.s / 2, IMG.y + IMG.s + 16, 'the small circle is the origin, which eᶻ never reaches', 10, C.dim, { 'text-anchor': 'middle' });
	el('path', { d: `M${DOM.x + (X1 - X0) * S + 30} ${H / 2 - 10}h${IMG.x - DOM.x - (X1 - X0) * S - 60}`, stroke: C.dim, 'stroke-width': 1.5, 'marker-end': 'url(#jac-exp-arrow)' }, svg);
	const defs = el('defs', {}, svg);
	const mk = el('marker', { id: 'jac-exp-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: C.dim }, mk);
	label(svg, (DOM.x + (X1 - X0) * S + IMG.x) / 2, H / 2 - 18, 'exp', 12, C.muted, { ...serif, 'text-anchor': 'middle' });

	// Strip outline in the domain, marked points
	const strip = el('rect', { x: DOM.x, width: (X1 - X0) * S, fill: 'none', stroke: C.text, 'stroke-width': 1.5 }, svg);
	const pts = [0, 1].map(() => el('circle', { r: 5, fill: '#fff', stroke: '#0b0b0f', 'stroke-width': 1.5 }, svg));
	const link = el('line', { stroke: '#fff', 'stroke-dasharray': '3 4', 'stroke-opacity': 0.7 }, svg);
	const imgPts = [0, 1].map((k) => el('circle', { r: k ? 9 : 5, fill: k ? 'none' : '#fff', stroke: k ? '#fff' : '#0b0b0f', 'stroke-width': 1.5 }, svg));

	// Info column
	const T = { x: 760, y: 70 };
	label(svg, T.x, T.y - 24, 'the derivative', 10, C.dim);
	const info = Array.from({ length: 9 }, (_, i) => label(svg, T.x, T.y + i * 22, '', 12, i < 3 ? '#e8dcb8' : C.text));
	info[0].textContent = 'J = [ eˣcos y  −eˣsin y ]';
	info[1].textContent = '[ eˣsin y   eˣcos y ]';
	info[1].setAttribute('x', String(T.x + 29));
	info[0].style.whiteSpace = info[1].style.whiteSpace = 'pre';
	info[2].textContent = 'det J = e²ˣ  > 0 everywhere';

	let height = Math.PI * (2 - 0.8 * Math.cos(2)), phase = 0, playing = true;
	const grid = (): Grid => ({ x0: X0, y0: -height / 2, w: X1 - X0, h: height, nx: 8, ny: Math.max(2, Math.round(height / (Math.PI / 8))) });
	const colour = (g: Grid) => (i: number, j: number): string => {
		const y = g.y0 + (j + 0.5) * (g.h / g.ny);
		const turn = Math.floor((y + height / 2) / (2 * Math.PI)); // 0 for the first 2π of the strip
		const even = (i + j) % 2 === 0;
		return turn === 0 ? `hsla(${205 + 30 * (i / g.nx)} 55% ${even ? 52 : 38}% / 0.62)` : `hsla(${38 + 10 * (i / g.nx)} 85% ${even ? 58 : 44}% / 0.62)`;
	};

	function draw(): void {
		const g = grid();
		strip.setAttribute('y', String(DY(height / 2)));
		strip.setAttribute('height', String(height * S));
		paintWarp(dctx, (x, y, o) => ((o[0] = x), (o[1] = y), o), g, { x0: X0, x1: X1, y0: -YMAX / 2, y1: YMAX / 2 }, colour(g), 2);
		paintWarp(ictx, expMap, g, { x0: -R, x1: R, y0: -R, y1: R }, colour(g), 10);
		// Two points 2π apart, when both fit in the strip
		const x = -0.35 + 0.45 * Math.sin(phase * 0.7);
		const fits = height > 2 * Math.PI;
		const y = fits ? -height / 2 + (height - 2 * Math.PI) * (0.5 + 0.5 * Math.sin(phase)) : -height / 2 + height * (0.5 + 0.5 * Math.sin(phase));
		const Px = DOM.x + (x - X0) * S;
		pts[0].setAttribute('cx', String(Px));
		pts[0].setAttribute('cy', String(DY(y)));
		pts[1].setAttribute('cx', String(Px));
		pts[1].setAttribute('cy', String(DY(y + 2 * Math.PI)));
		pts[1].setAttribute('visibility', fits ? 'visible' : 'hidden');
		link.setAttribute('x1', String(Px));
		link.setAttribute('x2', String(Px));
		link.setAttribute('y1', String(DY(y)));
		link.setAttribute('y2', String(DY(y + 2 * Math.PI)));
		link.setAttribute('visibility', fits ? 'visible' : 'hidden');
		const p = expMap(x, y, [0, 0]);
		for (const c of imgPts) {
			c.setAttribute('cx', String(IX(p[0])));
			c.setAttribute('cy', String(IY(p[1])));
		}
		imgPts[1].setAttribute('visibility', fits ? 'visible' : 'hidden');
		const det = Math.exp(2 * x);
		info[4].textContent = `at the white point: det J = ${det.toFixed(4)}`;
		info[5].textContent = `strip height ${(height / Math.PI).toFixed(2)}π`;
		info[6].textContent = fits ? `turns around 0: ${(height / (2 * Math.PI)).toFixed(2)}` : 'image: one sector, one-to-one';
		info[6].setAttribute('fill', fits ? C.accent : C.green);
		info[7].textContent = fits ? `exp(x, y) = exp(x, y + 2π) = ${'(' + num(p[0], 3) + ', ' + num(p[1], 3) + ')'}` : '';
		info[8].textContent = fits ? 'locally invertible, globally not' : '';
		info[8].setAttribute('fill', C.red);
		out.textContent = `${g.nx * g.ny} cells`;
	}

	const play = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	const hs = slider(fig.controls, 'strip height', { min: 0.5, max: 3, step: 0.05, value: height / Math.PI, format: (v) => `${v.toFixed(2)}π` }, (v) => {
		height = v * Math.PI;
		playing = false;
		play.textContent = 'Play';
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	draw();
	let clock = 8; // start with the strip already wrapped
	whenVisible(svg, (_t, dt) => {
		phase += dt * 0.9;
		if (!playing) return draw();
		clock += dt;
		// the height breathes between 1.2π and 2.8π, so the wrap comes and goes
		height = Math.PI * (2 - 0.8 * Math.cos(clock * 0.25));
		hs.value = String(height / Math.PI);
		(hs.nextElementSibling as HTMLOutputElement).textContent = `${(height / Math.PI).toFixed(2)}π`;
		draw();
	});
}
