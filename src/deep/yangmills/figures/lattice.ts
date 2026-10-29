import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { Lattice, plaq2D, plaqDensity2D, Series } from '../math';
import { curvePath, errPoint, legend, makeGlyph, plaqColor, plaqLegend, plotFrame, setGlyph, type Glyph } from './draw';

const W = 1100, H = 600;
const L = 16;
const THERM = 30; // sweeps discarded after a start or a change of β
const NB = 40; // histogram bins

// Figure 3: the centrepiece. A 16 × 16 periodic lattice of SU(2) links,
// updated by exact heat bath (+ optional overrelaxation), measured against
// the exact 2D answer ⟨½ Tr U_p⟩ = I₂(β)/I₁(β) and its plaquette density.
export function latticeFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'SU(2) lattice gauge theory, one quaternion per link',
		`A ${tex`${L} \times ${L}`} periodic lattice: ${2 * L * L} links, each a unit quaternion ${tex`U = w + x\mathbf{i} + y\mathbf{j} + z\mathbf{k}`}. Each link line is bright when ${tex`w \approx 1`} and dark when ${tex`w \approx -1`}; the arrow at its midpoint is the ${tex`(x, y)`} part of ${tex`U`}, coloured by ${tex`z`}. Squares are coloured by ${tex`\operatorname{Re} U_p`}, the real part of the product of the four links around them. Every sweep redraws every link from its exact conditional distribution (heat bath; Creutz's method for small ${tex`\beta k`}, Kennedy–Pendleton's for large). Top right: the measured mean plaquette at each ${tex`\beta`} you visit, against the exact infinite-volume result ${tex`I_2(\beta)/I_1(\beta)`}. Bottom right: the measured distribution of ${tex`\operatorname{Re} U_p`} against the exact density ${tex`\propto \sqrt{1 - a^2}\, e^{\beta a}`}. In two dimensions the plaquettes are independent, which is why this is solvable; nothing in the simulation uses that.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);

	// --- Lattice drawing --------------------------------------------------------------
	const C = 31, OX = 28, OY = 52;
	const lat = new Lattice(2, L, (Math.random() * 2 ** 31) | 0);
	lat.hot();
	text(svg, OX, 24, 'the lattice (periodic: the right edge is glued to the left, the top to the bottom)', { 'font-size': 12, fill: '#8a8a9a' });
	const squares: SVGRectElement[] = [];
	const glyphs: Glyph[][] = [[], []];
	const gq = el('g', {}, svg), gl = el('g', {}, svg);
	// Lattice y grows upwards in physics; draw row y at the bottom → top
	const px = (x: number): number => OX + x * C;
	const py = (y: number): number => OY + (L - y) * C;
	for (let s = 0; s < lat.V; s++) {
		const [x, y] = lat.coords(s);
		squares.push(el('rect', { x: px(x) + 2, y: py(y + 1) + 2, width: C - 4, height: C - 4, rx: 2 }, gq));
		glyphs[0].push(makeGlyph(gl, px(x), py(y), px(x + 1), py(y), 1.6, 9));
		glyphs[1].push(makeGlyph(gl, px(x), py(y), px(x), py(y + 1), 1.6, 9));
	}
	plaqLegend(svg, OX, OY + L * C + 30, 220);
	const glyphKey = el('g', {}, svg);
	text(glyphKey, OX + 270, OY + L * C + 25, 'link: line brightness = w · arrow = (x, y) · arrow colour = z', { 'font-size': 10, fill: '#8a8a9a' });
	const KEYX = OX + 270, KEYY = OY + L * C + 44;
	[['z < 0', -0.9], ['z ≈ 0', 0], ['z > 0', 0.9]].forEach(([lab, z], i) => {
		const g = makeGlyph(glyphKey, KEYX + i * 72, KEYY, KEYX + i * 72 + 28, KEYY, 1.6, 9);
		setGlyph(g, [0.3, 0.7, 0.2, z as number]);
		text(glyphKey, KEYX + i * 72 + 34, KEYY + 4, lab as string, { 'font-size': 10, fill: '#6a6a7a' });
	});

	// --- Plot: ⟨P⟩ vs β ----------------------------------------------------------------
	const BMAX = 12;
	const P1 = plotFrame(svg, {
		x0: 610, y0: 52, w: 460, h: 190, xmin: 0, xmax: BMAX, ymin: 0, ymax: 1,
		xticks: [0, 2, 4, 6, 8, 10, 12], yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: 'β = 4/g²', ylabel: '⟨½ Tr U_p⟩',
		yfmt: (v) => v.toFixed(2),
	});
	el('path', { d: curvePath(P1, plaq2D, 0, BMAX), fill: 'none', stroke: '#f2c14e', 'stroke-width': 2 }, P1.g);
	el('path', { d: curvePath(P1, (b) => b / 4, 0, BMAX), fill: 'none', stroke: '#5c5c6c', 'stroke-dasharray': '3 3' }, P1.g);
	el('path', { d: curvePath(P1, (b) => 1 - 3 / (2 * b), 1.5, BMAX), fill: 'none', stroke: '#5c5c6c', 'stroke-dasharray': '3 3' }, P1.g);
	text(P1.g, P1.X(3.05), P1.Y(0.81), 'β/4', { 'font-size': 10, fill: '#6a6a7a' });
	text(P1.g, P1.X(9.3), P1.Y(0.93), '1 − 3/(2β)', { 'font-size': 10, fill: '#6a6a7a' });
	legend(svg, 790, 40, '#f2c14e', 'exact: I₂(β) / I₁(β)');
	legend(svg, 960, 40, '#5fd3a6', 'measured', false, true);
	const pts = el('g', {}, svg);
	const cursor = el('line', { y1: P1.y0, y2: P1.y0 + P1.h, stroke: '#e4e4ee', 'stroke-opacity': 0.35 }, svg);

	// --- Plot: thermalisation trace -----------------------------------------------------
	const TN = 240;
	const P2 = plotFrame(svg, {
		x0: 610, y0: 300, w: 460, h: 80, xmin: 0, xmax: TN, ymin: 0, ymax: 1,
		xticks: [], yticks: [0, 0.5, 1], ylabel: 'plaquette per sweep (last 240 sweeps)', yfmt: (v) => v.toFixed(1),
	});
	const exactLine = el('line', { x1: P2.x0, x2: P2.x0 + P2.w, stroke: '#f2c14e', 'stroke-dasharray': '4 3', 'stroke-opacity': 0.8 }, svg);
	const trace = el('path', { fill: 'none', stroke: '#5fd3a6', 'stroke-width': 1.4 }, svg);
	const thermBand = el('rect', { y: P2.y0, height: P2.h, fill: '#f07a6e', 'fill-opacity': 0.08 }, svg);
	const thermText = text(svg, 0, P2.y0 + 12, '', { 'font-size': 10, fill: '#f07a6e' });

	// --- Plot: distribution of Re U_p ---------------------------------------------------
	const P3 = plotFrame(svg, {
		x0: 610, y0: 432, w: 460, h: 120, xmin: -1, xmax: 1, ymin: 0, ymax: 1,
		xticks: [-1, -0.5, 0, 0.5, 1], yticks: [], xlabel: 'Re U_p', ylabel: 'distribution of Re U_p since the last change',
	});
	const bars = Array.from({ length: NB }, (_, i) => el('rect', { x: P3.X(-1 + (2 * i) / NB) + 0.5, width: P3.w / NB - 1, fill: '#5fd3a6', 'fill-opacity': 0.55 }, svg));
	const density = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2 }, svg);
	const histNote = text(svg, P3.x0 + 8, P3.y0 + 16, '', { 'font-size': 10, fill: '#8a8a9a' });

	// --- State -----------------------------------------------------------------------------
	let beta = 2.5, perFrame = 2, orSteps = 1, playing = true;
	let sweeps = 0, sinceChange = 0;
	const series = new Map<number, Series>(); // β → plaquette measurements
	const hist = new Float64Array(NB);
	let histN = 0;
	const tr: number[] = [];
	let thermStart = 0; // index into tr where the last thermalisation began

	const changed = (): void => {
		sinceChange = 0;
		hist.fill(0);
		histN = 0;
		thermStart = tr.length;
	};

	function sweep(): void {
		lat.sweep(beta, orSteps);
		sweeps++;
		sinceChange++;
		let sum = 0;
		for (let s = 0; s < lat.V; s++) {
			const w = lat.plaquette(s, 0, 1)[0];
			sum += w;
			if (sinceChange > THERM) {
				hist[Math.min(NB - 1, Math.floor(((w + 1) / 2) * NB))]++;
				histN++;
			}
		}
		const p = sum / lat.V;
		tr.push(p);
		if (tr.length > TN) {
			tr.shift();
			thermStart--;
		}
		if (sinceChange > THERM) {
			if (!series.has(beta)) series.set(beta, new Series());
			series.get(beta)!.push(p);
		}
	}

	function draw(): void {
		for (let s = 0; s < lat.V; s++) {
			squares[s].setAttribute('fill', plaqColor(lat.plaquette(s, 0, 1)[0]));
			setGlyph(glyphs[0][s], lat.link(s, 0));
			setGlyph(glyphs[1][s], lat.link(s, 1));
		}
		// ⟨P⟩(β) points
		pts.replaceChildren();
		for (const [b, S] of series) {
			if (S.n < 2) continue;
			const m = S.mean(), e = S.error();
			errPoint(pts, P1.X(b), P1.Y(m), P1.Y(m - 2 * e), P1.Y(m + 2 * e), b === beta ? '#5fd3a6' : '#3f8f74', b === beta ? 4 : 3);
		}
		cursor.setAttribute('x1', String(P1.X(beta)));
		cursor.setAttribute('x2', String(P1.X(beta)));
		// trace
		const exact = plaq2D(beta);
		exactLine.setAttribute('y1', String(P2.Y(exact)));
		exactLine.setAttribute('y2', String(P2.Y(exact)));
		trace.setAttribute('d', tr.map((v, i) => `${i ? 'L' : 'M'}${P2.X(i + TN - tr.length).toFixed(1)} ${P2.Y(v).toFixed(1)}`).join(''));
		const t0 = Math.max(0, thermStart), t1 = Math.min(tr.length, thermStart + THERM);
		if (t1 > t0 && sinceChange <= THERM + TN) {
			const xa = P2.X(t0 + TN - tr.length), xb = P2.X(t1 + TN - tr.length);
			thermBand.setAttribute('x', String(xa));
			thermBand.setAttribute('width', String(Math.max(0, xb - xa)));
			thermText.setAttribute('x', String(xa + 4));
			thermText.textContent = xb - xa > 60 ? 'thermalising' : '';
		} else {
			thermBand.setAttribute('width', '0');
			thermText.textContent = '';
		}
		// histogram vs exact density
		const dmax = Math.max(...Array.from({ length: 101 }, (_, i) => plaqDensity2D(beta, -1 + i / 50)));
		const scale = 1 / (dmax * 1.08);
		for (let i = 0; i < NB; i++) {
			const v = histN ? (hist[i] / histN) * (NB / 2) * scale : 0;
			bars[i].setAttribute('y', String(P3.Y(v)));
			bars[i].setAttribute('height', String(Math.max(0, P3.Y(0) - P3.Y(v))));
		}
		density.setAttribute('d', curvePath(P3, (a) => plaqDensity2D(beta, a) * scale, -1, 1, 160));
		histNote.textContent = histN ? `${histN.toLocaleString('en')} plaquettes · yellow: exact density at β = ${beta}` : 'thermalising…';

		const S = series.get(beta);
		if (S && S.n >= 4) {
			const m = S.mean(), e = S.error(), z = (m - exact) / e;
			status.innerHTML = `sweep ${sweeps} · β = ${beta.toFixed(2)} · measured ${m.toFixed(4)} ± ${e.toFixed(4)} · exact ${exact.toFixed(4)} · <span class="${Math.abs(z) < 3 ? 'ok' : 'bad'}">${z >= 0 ? '+' : ''}${z.toFixed(1)}σ</span>`;
		} else status.textContent = `sweep ${sweeps} · β = ${beta.toFixed(2)} · exact ${exact.toFixed(4)} · thermalising (${Math.min(sinceChange, THERM)}/${THERM})`;
	}

	const play = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Run';
	});
	button(fig.controls, 'Step', () => {
		playing = false;
		play.textContent = 'Run';
		sweep();
		draw();
	});
	button(fig.controls, 'Hot start', () => {
		lat.hot();
		changed();
		draw();
	});
	button(fig.controls, 'Cold start', () => {
		lat.cold();
		changed();
		draw();
	});
	slider(fig.controls, 'β', { min: 0, max: BMAX, step: 0.25, value: beta, format: (v) => v.toFixed(2) }, (v) => {
		beta = v;
		changed();
		draw();
	});
	slider(fig.controls, 'sweeps/frame', { min: 1, max: 10, step: 1, value: perFrame }, (v) => (perFrame = v));
	const orb = button(fig.controls, 'Overrelaxation on', (b) => {
		orSteps = orSteps ? 0 : 1;
		b.textContent = orSteps ? 'Overrelaxation on' : 'Overrelaxation off';
		b.classList.toggle('on', orSteps > 0);
	});
	orb.classList.add('on');
	button(fig.controls, 'Clear points', () => {
		series.clear();
		changed();
		draw();
	});
	spacer(fig.controls);
	const status = readout(fig.controls);

	draw();
	whenVisible(svg, () => {
		if (!playing) return;
		for (let i = 0; i < perFrame; i++) sweep();
		draw();
	});
}
