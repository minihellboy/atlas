import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { pCrit, sFixed, sPlus } from '../math';
import { axes, C, label, lin, serif, stage } from './common';

// Figure 2: Sogge's conjecture in the (1/p, s) plane. The fixed-time order
// (n−1)(1/2 − 1/p) against the threshold s₊(p) = max(0, (n−1)/2 − n/p); for
// p ≥ p_c the vertical gap is exactly 1/p. The thick part of the s₊ line is
// the range of p in which the full gain (s₊(p) + ε for every ε) was known by
// the chosen date, following Section 1.2 of the October paper.

const W = 1100, H = 470;
const G = { x0: 74, x1: 590, y0: 46, y1: 392 };

interface Mark {
	when: number; // index into STEPS
	who: string;
	what: (n: number) => string | null; // null: not about dimension n
	full?: (n: number) => number | null; // full gain for all p ≥ this value (2: every p)
	strict?: boolean;
	partial?: (n: number) => [p: number, s: number] | null; // a known order s at a single p
}

const STEPS = ['1980', '1991', '2000', '2002', '2011', '2015', '2020', '2023', '2025', 'Sep 2026', 'Oct 2026'];

const MARKS: Mark[] = [
	{ when: 0, who: 'Peral; Miyachi', what: () => 'fixed-time order (n−1)(1/2 − 1/p), sharp' },
	{ when: 1, who: 'Sogge', what: (n) => (n === 2 ? 'the conjecture; a positive gain for every p > 2' : 'the conjecture, for all n') },
	{ when: 2, who: 'Wolff', what: (n) => (n === 2 ? 'every gain below 1/p for p > 74' : null), full: (n) => (n === 2 ? 74 : null), strict: true },
	{ when: 3, who: 'Łaba–Wolff', what: (n) => (n >= 3 ? "Wolff's argument in higher dimensions" : null) },
	{ when: 4, who: 'Heo–Nazarov–Seeger', what: (n) => (n >= 4 ? `exact gain 1/p for p > ${fmtP((2 * (n - 1)) / (n - 3))}` : null), full: (n) => (n >= 4 ? (2 * (n - 1)) / (n - 3) : null), strict: true },
	{ when: 5, who: 'Bourgain–Demeter', what: (n) => `decoupling: p ≥ ${fmtP((2 * (n + 1)) / (n - 1))}`, full: (n) => (2 * (n + 1)) / (n - 1) },
	{ when: 6, who: 'Guth–Wang–Zhang', what: (n) => (n === 2 ? 'p = 4 = p_c: the plane is done' : null), full: (n) => (n === 2 ? 2 : null) },
	{ when: 7, who: 'Gao–Liu–Miao–Xi', what: (n) => (n === 3 ? 'p = 3: every gain below 2/9 (of 1/3)' : null), partial: (n) => (n === 3 ? [3, 1 / 3 - 2 / 9] : null) },
	{ when: 8, who: 'Gan–He–Li–Wu', what: (n) => (n === 3 ? 'p ≥ 10/3; at p = 3 every gain below 1/4' : null), full: (n) => (n === 3 ? 10 / 3 : null), partial: (n) => (n === 3 ? [3, 1 / 3 - 1 / 4] : null) },
	{ when: 9, who: 'OpenAI, 24 Sep (claim)', what: (n) => (n === 3 ? 'p = 3 = p_c: all of n = 3' : null), full: (n) => (n === 3 ? 2 : null) },
	{ when: 10, who: 'OpenAI, 25 Oct (claim)', what: () => 'every n ≥ 2, every p', full: () => 2 },
];

function fmtP(p: number): string {
	const r = Math.round(p * 3);
	if (Math.abs(p - Math.round(p)) < 1e-9) return String(Math.round(p));
	if (Math.abs(p * 3 - r) < 1e-9) return `${r}/3`;
	return p.toFixed(2);
}

export function exponentsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'How many derivatives a wave costs, at one time and on average',
		`Horizontal axis ${tex`1/p`}, from ${tex`p = \infty`} on the left to ${tex`p = 2`} on the right; vertical axis the Sobolev order ${tex`s`}. Blue: the sharp fixed-time order ${tex`(n-1)(\tfrac12 - \tfrac1p)`}. Amber: Sogge's threshold ${tex`s_+(p)`}, which is 0 to the right of ${tex`1/p_c`}. For ${tex`p \ge p_c`} the gap is exactly ${tex`1/p`}. The thick green part of the amber line is the range where the full gain was known by the chosen date; open circles are partial results at a single ${tex`p`}. Ranges follow Section 1.2 of the October paper; 2026 entries are claims.`,
	);
	const { svg } = stage(fig.body, W, H);
	const back = el('g', {}, svg);
	const front = el('g', {}, svg);
	const list = el('g', {}, svg);
	let n = 3, p = 6, step = STEPS.length - 1;

	const draw = (): void => {
		back.replaceChildren();
		front.replaceChildren();
		list.replaceChildren();
		const top = Math.max(0.5, (n - 1) / 2);
		const px = lin(0, 0.5, G.x0, G.x1), py = lin(0, top * 1.08, G.y1, G.y0);
		const pc = pCrit(n);
		const yt: [number, string][] = [];
		for (let s = 0; s <= top * 1.08 + 1e-9; s += top > 1.2 ? 0.5 : 0.25) yt.push([s, String(+s.toFixed(2))]);
		axes(back, G, [[0, '0'], [0.1, '0.1'], [0.2, '0.2'], [0.3, '0.3'], [0.4, '0.4'], [0.5, '1/2']], yt, px, py);
		label(back, G.x0, G.y0 - 18, `Sobolev order s,  n = ${n}`, 13, C.text, serif);
		label(back, G.x1, G.y1 + 32, '1/p →', 10, C.muted, { 'text-anchor': 'end' });
		label(back, G.x0, G.y1 + 32, 'p = ∞', 10, C.dim);
		// The gain region
		const gain: number[] = [];
		for (let k = 0; k <= 100; k++) {
			const x = (0.5 * k) / 100;
			gain.push(px(x), py(sFixed(n, 1 / Math.max(x, 1e-9))));
		}
		for (let k = 100; k >= 0; k--) {
			const x = (0.5 * k) / 100;
			gain.push(px(x), py(sPlus(n, 1 / Math.max(x, 1e-9))));
		}
		el('path', { d: pathD(gain, true), fill: 'rgba(95,211,166,0.07)' }, back);
		el('line', { x1: px(0), y1: py((n - 1) / 2), x2: px(0.5), y2: py(0), stroke: C.blue, 'stroke-width': 2 }, back);
		el('path', { d: pathD([px(0), py((n - 1) / 2), px(1 / pc), py(0), px(0.5), py(0)]), fill: 'none', stroke: C.accent, 'stroke-width': 2 }, back);
		el('line', { x1: px(1 / pc), x2: px(1 / pc), y1: G.y0, y2: G.y1, stroke: C.accent, 'stroke-dasharray': '3 4', 'stroke-opacity': 0.6 }, back);
		label(back, px(1 / pc) + 5, G.y0 + 12, `p_c = 2n/(n−1) = ${fmtP(pc)}`, 11, C.accent);
		// legend in the empty lower-left corner
		[['fixed time: (n−1)(1/2 − 1/p)', C.blue], ['averaged over 1 ≤ t ≤ 2: s₊(p)', C.accent], ['full gain known by the date', C.green]].forEach(([s, c], i) => {
			const y = G.y1 - 58 + 18 * i;
			el('line', { x1: G.x0 + 14, x2: G.x0 + 36, y1: y - 4, y2: y - 4, stroke: c, 'stroke-width': i === 2 ? 5 : 2 }, back);
			label(back, G.x0 + 44, y, s, 11, c);
		});

		// Known full-gain range and partial points at this date
		let best: number | null = null, strict = false;
		const partials: [number, number, string][] = [];
		for (const m of MARKS) {
			if (m.when > step) continue;
			const f = m.full?.(n);
			if (f != null && (best === null || f < best || (f === best && !m.strict))) {
				best = f;
				strict = !!m.strict;
			}
			const q = m.partial?.(n);
			if (q) partials.push([q[0], q[1], m.who]);
		}
		if (best !== null) {
			const x1 = 1 / best;
			const pts: number[] = [];
			for (let k = 0; k <= 60; k++) {
				const x = (x1 * k) / 60;
				pts.push(px(x), py(sPlus(n, 1 / Math.max(x, 1e-9))));
			}
			el('path', { d: pathD(pts), fill: 'none', stroke: C.green, 'stroke-width': 6, 'stroke-opacity': 0.8, 'stroke-linecap': 'round' }, front);
			if (best > 2) el('circle', { cx: px(x1), cy: py(sPlus(n, best)), r: 5, fill: strict ? '#111117' : C.green, stroke: C.green, 'stroke-width': 2 }, front);
		}
		// Only the latest partial result at each p is drawn
		const seen = new Set<number>();
		for (const [q, s, who] of partials.reverse()) {
			if (seen.has(q) || (best !== null && q >= best)) continue;
			seen.add(q);
			el('circle', { cx: px(1 / q), cy: py(s), r: 5, fill: 'none', stroke: C.violet, 'stroke-width': 2 }, front);
			label(front, px(1 / q) + 9, py(s) + 4, `${who}: s > ${fmtFrac(s)}`, 10, C.violet);
		}

		// Current p: the two orders and the gap
		const x = 1 / p, a = sFixed(n, p), b = sPlus(n, p);
		el('line', { x1: px(x), x2: px(x), y1: G.y0, y2: G.y1, stroke: C.text, 'stroke-opacity': 0.25 }, front);
		el('line', { x1: px(x), x2: px(x), y1: py(a), y2: py(b), stroke: C.green, 'stroke-width': 2.5 }, front);
		el('circle', { cx: px(x), cy: py(a), r: 4, fill: C.blue }, front);
		el('circle', { cx: px(x), cy: py(b), r: 4, fill: C.accent }, front);
		label(front, px(x) + 8, (py(a) + py(b)) / 2 + 4, `gain ${(a - b).toFixed(3)}`, 11, C.green);

		// The list of milestones
		const LX = 650;
		label(list, LX, G.y0 - 18, `Milestones, as seen in dimension n = ${n}`, 13, C.text, serif);
		let y = G.y0 + 10;
		for (const m of MARKS) {
			const what = m.what(n);
			if (!what) continue;
			const on = m.when <= step;
			const col = on ? (m.when >= 9 ? C.green : C.text) : C.dim;
			label(list, LX, y, STEPS[m.when], 11, on ? C.muted : C.dim);
			label(list, LX + 74, y, m.who, 11, col);
			label(list, LX + 74, y + 14, what, 10.5, on ? '#e8dcb8' : C.dim);
			y += 33;
		}
		out.textContent = `p = ${p.toFixed(2)}: fixed-time ${a.toFixed(3)}, averaged s₊ = ${b.toFixed(3)}, gain ${(a - b).toFixed(3)}${p >= pc ? ` = 1/p` : ` < 1/p = ${(1 / p).toFixed(3)}`} · full gain known by ${STEPS[step]}: ${best === null ? 'nowhere' : best === 2 ? 'every p' : `p ${strict ? '>' : '≥'} ${fmtP(best)}`}`;
	};

	slider(fig.controls, 'n', { min: 2, max: 6, step: 1, value: n }, (v) => {
		n = v;
		draw();
	});
	slider(fig.controls, 'p', { min: 2, max: 20, step: 0.05, value: p, format: (v) => v.toFixed(2) }, (v) => {
		p = v;
		draw();
	});
	slider(fig.controls, 'known by', { min: 0, max: STEPS.length - 1, step: 1, value: step, format: (v) => STEPS[v] }, (v) => {
		step = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}

function fmtFrac(s: number): string {
	for (const d of [2, 3, 4, 6, 8, 9, 12, 18, 24, 36]) {
		const k = Math.round(s * d);
		if (Math.abs(s * d - k) < 1e-9) return `${k}/${d}`;
	}
	return s.toFixed(3);
}
