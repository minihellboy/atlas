import { el } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { studyFigure } from '../../study';
import { C, label } from './common';

const W = 1100, H = 520;
const BASE = import.meta.env.BASE_URL;

type Status = 'proved' | 'claimed' | 'open';
interface Node {
	id: string;
	title: string;
	x: number;
	y: number;
	status: Status; // in ℝ³, as of December 2026
	note: string;
}

const NODES: Node[] = [
	{ id: 'ls', title: 'Local smoothing', x: 140, y: 80, status: 'claimed', note: 'Sogge (1991). Claimed in every dimension by OpenAI on 26 October 2026 (59 pages, six statements checked in Lean, not yet refereed); three dimensions alone claimed on 24 September.' },
	{ id: 'br', title: 'Bochner–Riesz', x: 140, y: 200, status: 'claimed', note: 'Sogge observed that local smoothing implies it. Among the October 2026 claims.' },
	{ id: 'res', title: 'Restriction (sphere)', x: 140, y: 320, status: 'claimed', note: 'Implied by Bochner–Riesz (Tao 1999). The October 2026 paper derives it directly from its wave estimate, in the open range.' },
	{ id: 'kmax', title: 'Kakeya maximal', x: 430, y: 320, status: 'claimed', note: 'Restriction implies it through random signs on wave packets (Beckner–Carbery–Semmes–Soria 1989, Bourgain 1991). In ℝ³: claimed in OpenAI’s September 2026 preprints and again in October; Wang–Zahl state that they do not prove it.' },
	{ id: 'wz12', title: 'Wang–Zahl volume bound', x: 430, y: 200, status: 'proved', note: 'Theorem 1.9 and Corollary 1.10 (2025); Theorem 1.2 is the special case: δ-tubes with at most 100abδ⁻² of them in any a × b × 2 prism, shaded by sets Y(T) with |Y(T)| ≥ λ|T|, have a union of volume ≥ δ^ε λ^K Σ|T|. The paper notes that the Kakeya maximal conjecture asserts this with K = 3.' },
	{ id: 'kset', title: 'Kakeya sets: dimension 3', x: 720, y: 320, status: 'proved', note: 'Wang–Zahl Theorem 1.1 (2025), Minkowski and Hausdorff. Every Kakeya maximal bound implies it.' },
	{ id: 'sticky', title: 'Sticky Kakeya', x: 980, y: 420, status: 'proved', note: 'Wang–Zahl 2022: every sticky Kakeya set in ℝ³ has Hausdorff dimension 3. A sticky set is a Kakeya set, so the full conjecture implies this special case; in the 2025 proof it is used in the other direction, as the end of the induction.' },
	{ id: 'double', title: 'Tube doubling', x: 720, y: 80, status: 'proved', note: 'Wang–Zahl Theorem 1.12: in ℝ³ the union of the 2-fold dilates of δ-tubes is at most δ^−ε times the union of the tubes. Besicovitch’s planar example shows a loss of log(1/δ)/log log(1/δ) is possible.' },
	{ id: 'keleti', title: 'Keleti: lines vs segments', x: 980, y: 200, status: 'proved', note: 'Extending segments to full lines does not raise the Hausdorff dimension of their union. Keleti–Máthé showed the Kakeya set conjecture implies it; so it holds in ℝ³ (Wang–Zahl Theorem 1.14).' },
	{ id: 'ff', title: 'Finite fields (Dvir)', x: 980, y: 320, status: 'proved', note: 'Not an implication but an analogue: |K| ≥ C(q+n−1, n) in F_qⁿ (Dvir 2008). The proof does not transfer to ℝⁿ; Section 6 explains why.' },
];

// [from, to, dashed?] meaning "from implies to"
const EDGES: [string, string, boolean?][] = [
	['ls', 'br'],
	['br', 'res'],
	['res', 'kmax'],
	['kmax', 'kset'],
	['wz12', 'kset'],
	['wz12', 'double'],
	['kset', 'sticky'],
	['kset', 'keleti'],
	['kset', 'ff', true],
];

const COLOR: Record<Status, string> = { proved: C.green, claimed: C.gold, open: C.muted };

// Figure 9: what implies what, around the Kakeya set conjecture in ℝ³
export function webFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 9',
		'Around Kakeya in ℝ³: what implies what',
		`An arrow means "implies" (the dashed one is an analogy, not an implication). Green: proved (in ℝ³ by Wang–Zahl, 2022–2025; over finite fields by Dvir). Gold: claimed in 2026, not yet independently reviewed; the <a href="${BASE}deep/localsmoothing/">local smoothing deep dive</a> follows those claims. Click a statement to light up everything it implies (blue) and everything that implies it (violet); the sets are computed by searching the graph.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A graph of implications between conjectures' }, wideHost(fig.body, 760));
	const out = readout(fig.controls);
	el('defs', {}, svg).innerHTML = `<marker id="kk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${C.muted}"/></marker>`;
	const edgeG = el('g', {}, svg), nodeG = el('g', {}, svg);
	const byId = new Map(NODES.map((n) => [n.id, n]));
	const reach = (start: string, dir: 0 | 1): Set<string> => {
		const seen = new Set<string>(), stack = [start];
		while (stack.length) {
			const v = stack.pop()!;
			for (const e of EDGES) {
				if (e[2]) continue;
				const [a, b] = dir ? [e[1], e[0]] : [e[0], e[1]];
				if (a === v && !seen.has(b)) {
					seen.add(b);
					stack.push(b);
				}
			}
		}
		return seen;
	};
	function draw(sel: string | null): void {
		edgeG.replaceChildren();
		nodeG.replaceChildren();
		const down = sel ? reach(sel, 0) : new Set<string>(), up = sel ? reach(sel, 1) : new Set<string>();
		for (const [a, b, dashed] of EDGES) {
			const A = byId.get(a)!, B = byId.get(b)!;
			const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
			// stop each edge at the border of the 210 × 52 boxes
			const t = Math.min(dx ? 109 / Math.abs(dx) : Infinity, dy ? 30 / Math.abs(dy) : Infinity) * L;
			const ox = (dx / L) * t, oy = (dy / L) * t;
			const lit = sel && ((a === sel || down.has(a)) && down.has(b) ? 'down' : (b === sel || up.has(b)) && up.has(a) ? 'up' : '');
			el('line', { x1: A.x + ox, y1: A.y + oy, x2: B.x - ox, y2: B.y - oy, stroke: lit === 'down' ? C.blue : lit === 'up' ? C.violet : C.axis, 'stroke-width': lit ? 2.4 : 1.6, 'stroke-dasharray': dashed ? '5 5' : 'none', 'marker-end': 'url(#kk-arrow)' }, edgeG);
		}
		for (const n of NODES) {
			const g = el('g', { cursor: 'pointer' }, nodeG);
			const ring = n.id === sel ? C.text : down.has(n.id) ? C.blue : up.has(n.id) ? C.violet : COLOR[n.status];
			el('rect', { x: n.x - 105, y: n.y - 26, width: 210, height: 52, rx: 8, fill: '#15151c', stroke: ring, 'stroke-width': n.id === sel ? 3 : 2 }, g);
			label(g, n.x, n.y - 3, n.title, 13, C.text, { 'text-anchor': 'middle' });
			label(g, n.x, n.y + 16, n.id === 'ff' ? 'proved over 𝔽_q' : n.status === 'proved' ? 'proved in ℝ³' : n.status === 'claimed' ? 'claimed 2026' : 'open', 11, COLOR[n.status], { 'text-anchor': 'middle' });
			g.addEventListener('click', () => {
				draw(n.id);
				const imp = [...down].map((id) => byId.get(id)!.title), by = [...up].map((id) => byId.get(id)!.title);
				out.textContent = `${n.title}. ${n.note}${imp.length ? ` · Implies: ${imp.join(', ')}.` : ''}${by.length ? ` · Implied by: ${by.join(', ')}.` : ''}`;
			});
		}
	}
	draw(null);
	out.textContent = 'Click a statement.';
}
