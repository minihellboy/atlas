import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { dot, TARGETS, v, type V3 } from '../math';
import { C, end, label, mid } from './common';

const W = 1100, H = 436;
const NMAX = 127; // steps shown
const ROWS = 7; // targets shown
const X0 = 268, CW = 6.4, Y0 = 70, RH = 30;

// Longest run of nonzero weights among w[1..]
function longestRun(w: number[]): { len: number; at: number } {
	let run = 0, best = 0, at = 1;
	for (let n = 1; n < w.length; n++) {
		run = w[n] !== 0 ? run + 1 : 0;
		if (run > best) {
			best = run;
			at = n - run + 1;
		}
	}
	return { len: best, at };
}

// Figure 5: the toy schedule. Rows are linear elements x = c·a, columns the
// steps n; a cell is dark where the weight ⟨c, v_n⟩ of x vanishes. x^k = 0 iff
// every k consecutive weights include a zero. Each listed element dies, with
// period 2^(s+1); the curve f(t) = a₀ + t a₁ + t² a₂ for t a variable never
// does: ⟨(1, t, t²), v_n⟩ is a nonzero polynomial for every n.
export function scheduleFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Every listed element dies; the curve through them does not',
		`A toy, for linear elements only. A combination ${tex`x = c_0 a_0 + c_1 a_1 + c_2 a_2`} is again a weighted shift, with weight ${tex`\langle c, v_n\rangle`} at step ${tex`n`}, so ${tex`x^k = 0`} exactly when every ${tex`k`} consecutive weights include a zero (Figure 4). Here the elements are put in a list, and step ${tex`n`} is given to list entry ${tex`s`}, where ${tex`2^s`} is the largest power of 2 dividing ${tex`n`}: ${tex`v_n`} is chosen orthogonal to that entry. Entry ${tex`s`} then gets a zero every ${tex`2^{s+1}`} steps and is nilpotent of index at most ${tex`2^{s+1}`}; entry 0 is ${tex`a_0`}, so ${tex`a_0^2 = 0`}. Over a countable field all of ${tex`F^3`} can be put in such a list. But ${tex`f = a_0 + t\,a_1 + t^2 a_2`} with ${tex`t`} a variable has weight ${tex`p_n(t)`}, a nonzero polynomial at every step (bottom row): ${tex`f`} is not nilpotent, although each value ${tex`f(t)`} with ${tex`t`} in ${tex`F`} is somewhere in the list. Dark cells are exact zeros, computed in integers. The real construction must also kill every product of ${tex`a_0, a_1, a_2`} and every sum of them; that is the hard part of the paper (its Sections 3–5).`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const stat = el('g', {}, svg), dyn = el('g', {}, svg);

	const weights = (c: V3): number[] => {
		const w = [0];
		for (let n = 1; n <= NMAX; n++) w.push(dot(c, v(n)));
		return w;
	};

	// Column ruler
	label(stat, X0, Y0 - 30, 'step n →', 10, C.dim);
	for (const n of [1, 16, 32, 48, 64, 80, 96, 112, 127]) label(stat, X0 + (n - 0.5) * CW, Y0 - 10, String(n), 9, C.dim, mid);
	label(stat, 24, Y0 - 30, 'element x of the list', 10, C.dim);
	label(stat, X0 - 12, Y0 - 30, 'x is 0 from', 10, C.dim, end);

	let sel = 1, t = 3, phase = 0, playing = true;
	const rowY = (r: number): number => Y0 + r * RH;
	const TROW = ROWS + 0.5, PROW = ROWS + 1.6;

	const drawRow = (g: Element, r: number, w: number[], color: string): void => {
		for (let n = 1; n <= NMAX; n++)
			el('rect', { x: X0 + (n - 1) * CW + 0.3, y: rowY(r) + 4, width: CW - 0.6, height: RH - 8, fill: w[n] === 0 ? '#0b0b0f' : color, 'fill-opacity': w[n] === 0 ? 1 : 0.55, stroke: w[n] === 0 ? C.red : 'none', 'stroke-width': 0.6 }, g);
	};

	const rows = TARGETS.slice(0, ROWS).map((tg, s) => {
		const w = weights(tg.c);
		const g = el('g', { cursor: 'pointer' }, stat);
		el('rect', { x: 16, y: rowY(s) + 2, width: W - 32, height: RH - 4, rx: 4, fill: 'transparent' }, g).classList.add('koe-rowbg');
		label(g, 24, rowY(s) + 19, `${s}  ${tg.name}`, 12, C.text);
		label(g, X0 - 12, rowY(s) + 19, `x${sup(2 ** (s + 1))} = 0`, 11, C.green, end);
		drawRow(g, s, w, C.blue);
		g.addEventListener('click', () => {
			sel = s;
			phase = 0;
			draw();
		});
		return { w, g };
	});

	// Polynomial row: never zero
	label(stat, 24, rowY(PROW) + 19, 'f(t), t a variable', 12, C.text);
	label(stat, X0 - 12, rowY(PROW) + 19, 'never', 11, C.red, end);
	for (let n = 1; n <= NMAX; n++) el('rect', { x: X0 + (n - 1) * CW + 0.3, y: rowY(PROW) + 4, width: CW - 0.6, height: RH - 8, fill: C.green, 'fill-opacity': 0.55 }, stat);
	label(stat, X0, rowY(PROW) + RH + 14, 'weight pₙ(t) = vₙ(0) + vₙ(1)t + vₙ(2)t² is a nonzero polynomial at every step, since vₙ ≠ 0: no window of any length contains a zero', 10.5, C.muted);

	const bracket = el('rect', { y: 0, height: 0, fill: 'none', stroke: C.accent, 'stroke-width': 2, rx: 2 }, svg);
	const runMark = el('rect', { y: 0, height: 0, fill: 'none', stroke: C.red, 'stroke-width': 1.5, 'stroke-dasharray': '3 2', rx: 2 }, svg);

	function draw(): void {
		dyn.replaceChildren();
		rows.forEach((r, s) => r.g.querySelector('.koe-rowbg')!.setAttribute('fill', s === sel ? 'rgba(242,193,78,0.07)' : 'transparent'));
		// the t row
		const c: V3 = [1, t, t * t];
		const w = weights(c);
		const idx = TARGETS.findIndex((tg) => tg.c[0] === c[0] && tg.c[1] === c[1] && tg.c[2] === c[2]);
		label(dyn, 24, rowY(TROW) + 19, `f(${t}) = ${TARGETS[idx].name}`, 11.5, C.text);
		label(dyn, X0 - 12, rowY(TROW) + 19, `x${sup(2 ** (idx + 1))} = 0`, 11, C.violet, end);
		drawRow(dyn, TROW, w, C.violet);
		const sw = rows[sel].w, run = longestRun(sw);
		const k = run.len + 1;
		runMark.setAttribute('x', String(X0 + (run.at - 1) * CW - 1));
		runMark.setAttribute('width', String(run.len * CW + 2));
		runMark.setAttribute('y', String(rowY(sel) + 1));
		runMark.setAttribute('height', String(RH - 2));
		bracket.setAttribute('width', String(k * CW + 2));
		bracket.setAttribute('y', String(rowY(sel) + 1));
		bracket.setAttribute('height', String(RH - 2));
		out.textContent = `${TARGETS[sel].name}: longest zero-free run ${run.len} (dashed) ⇒ x${sup(run.len)} ≠ 0 but x${sup(k)} = 0: every window of ${k} (yellow) holds a zero`;
		tOut.textContent = idx < ROWS ? `f(${t}) is entry ${idx} of the list: it dies` : `f(${t}) is entry ${idx}: its first guaranteed zero is at n = ${2 ** idx}, beyond this view${w.some((x, n) => n > 0 && x === 0) ? '; the zeros shown are accidental' : ''}`;
	}

	whenVisible(svg, (_t, dt) => {
		if (playing) phase += dt;
		const k = longestRun(rows[sel].w).len + 1;
		const span = NMAX - k + 1;
		const pos = 1 + (Math.floor(phase * 12) % span);
		bracket.setAttribute('x', String(X0 + (pos - 1) * CW - 1));
	});

	slider(fig.controls, 't =', { min: -3, max: 3, step: 1, value: t, format: String }, (x) => {
		t = x;
		draw();
	});
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	const tOut = readout(fig.controls);
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}

const sup = (n: number): string => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
