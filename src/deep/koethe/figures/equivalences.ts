import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, spacer, whenVisible } from '../../figure';
import { C, label, mid, serif } from './common';

const W = 1100, H = 520;

interface Node {
	id: string;
	x: number;
	y: number;
	w: number;
	lines: string[];
	tag: string;
	info: string;
	kind: 'kothe' | 'stronger' | 'known' | 'new';
}

const BH = 52; // box height
const CX = 330, CW = 400; // the column of equivalent statements

const NODES: Node[] = [
	{ id: 'k1', x: CX, y: 40, w: CW, kind: 'kothe', tag: 'Köthe 1930', lines: ['The sum of two nil left ideals is nil'], info: 'Köthe’s conjecture as usually stated. In a commutative ring it is easy: if xᵃ = 0 and yᵇ = 0 then (x + y)ᵃ⁺ᵇ⁻¹ = 0 by the binomial theorem. Without commutativity there is no such formula.' },
	{ id: 'k2', x: CX, y: 128, w: CW, kind: 'kothe', tag: 'equivalent', lines: ['No nonzero nil ideal ⇒ no nonzero', 'nil one-sided ideal'], info: 'The original shape of the question: if a ring has no nonzero nil two-sided ideal, can it still have a nonzero nil left (or right) ideal? Equivalently, every nil one-sided ideal lies in the largest nil two-sided ideal.' },
	{ id: 'k3', x: CX, y: 216, w: CW, kind: 'kothe', tag: 'Krempa 1972', lines: ['M₂(N) is nil for every nil ring N'], info: 'Pass from a nil ring N to 2 × 2 matrices over it. Is every such matrix nilpotent? Krempa showed this is equivalent to Köthe’s conjecture. The 2026 counterexample hits exactly here: W = [[b² + c, bc], [b, c]] ∈ M₂(N) is not nilpotent.' },
	{ id: 'k4', x: CX, y: 304, w: CW, kind: 'kothe', tag: 'equivalent', lines: ['Mₙ(N) is nil for every nil N and every n'], info: 'The same with n × n matrices. One size failing is enough to make all of these fail.' },
	{ id: 'k5', x: CX, y: 392, w: CW, kind: 'kothe', tag: 'Krempa 1972', lines: ['N[x] is Jacobson radical', 'for every nil ring N'], info: 'Polynomials over a nil ring. Jacobson radical means every element p has a quasi-inverse: 1 − p is invertible in the unitization. Krempa: equivalent to Köthe’s conjecture.' },
	{ id: 'am', x: 30, y: 392, w: 240, kind: 'stronger', tag: 'Amitsur’s question', lines: ['N[x] is nil for every', 'nil ring N'], info: 'Stronger than the box to its right: a nil ring is Jacobson radical. Smoktunowicz (2000) built a nil ring N with N[x] not nil, so this stronger statement is false. That did not decide Köthe: N[x] could still be Jacobson radical.' },
	{ id: 'un', x: 800, y: 40, w: 270, kind: 'known', tag: 'Amitsur', lines: ['True for algebras over', 'uncountable fields'], info: 'Over an uncountable field Köthe’s conjecture holds, a consequence of Amitsur’s work. So a counterexample cannot be an algebra over an uncountable field. The 2026 construction works over any countable field F.' },
	{ id: 'nt', x: 800, y: 128, w: 270, kind: 'known', tag: 'classical', lines: ['True for commutative rings', 'and Noetherian rings'], info: 'Commutative: by the binomial theorem. Left Noetherian: Levitzki’s theorem makes every nil one-sided ideal nilpotent, and sums of nilpotent left ideals are nilpotent. Counterexamples must be far from both.' },
	{ id: 'gs', x: 800, y: 216, w: 270, kind: 'known', tag: 'Golod–Shafarevich 1964', lines: ['Finitely generated nil algebras', 'that are not nilpotent'], info: 'The classical source of strange nil rings (the Kurosh problem). The 2026 paper does not use it: it builds its nil algebra from weighted shifts on an infinite staircase.' },
	{ id: 'cx', x: 800, y: 392, w: 270, kind: 'new', tag: 'September 2026', lines: ['N = F⟨b, c⟩₊ nil, but W ∈ M₂(N)', 'is not nilpotent'], info: 'Adamczewski, Böhmler, Marczinzik (arXiv:2609.07996): a nil algebra on two generators over a countable field with a 2 × 2 matrix that is not nilpotent. Greenfeld, King and Vendramin (arXiv:2609.15080) gave an independent counterexample via point modules.' },
];

const COLOR: Record<Node['kind'], string> = { kothe: C.blue, stronger: C.violet, known: C.green, new: C.red };

// Figure 3: the web of equivalent forms. Clicking a box explains it; the
// button sends the 2026 counterexample into M₂(N) and lets the failure run
// along the equivalences.
export function equivalencesFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'One conjecture, many faces',
		'The blue column lists statements known to be equivalent to Köthe’s conjecture (the matrix and polynomial forms are due to Krempa, 1972); each is a statement about all rings, or all nil rings. On the left, a stronger statement: it implies the column, and Smoktunowicz showed in 2000 that it is false. On the right, what was known to be true and the classical source of nil rings. Click a box for details; the button applies the 2026 counterexample, which breaks the matrix form directly, and the equivalences carry the failure to every other face.',
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const defs = el('defs', {}, svg);
	const mk = el('marker', { id: 'koe-arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: C.muted }, mk);
	const mkR = el('marker', { id: 'koe-arr-r', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: C.red }, mkR);

	const byId = new Map(NODES.map((n) => [n.id, n]));
	const links = el('g', {}, svg);
	// ⟺ between consecutive boxes of the column
	const eqs: SVGGElement[] = [];
	for (let i = 1; i <= 4; i++) {
		const a = byId.get(`k${i}`)!, b = byId.get(`k${i + 1}`)!;
		const g = el('g', {}, links);
		el('line', { x1: CX + CW / 2, x2: CX + CW / 2, y1: a.y + BH + 4, y2: b.y - 4, stroke: C.muted, 'stroke-width': 1.5, 'marker-start': 'url(#koe-arr)', 'marker-end': 'url(#koe-arr)' }, g);
		eqs.push(g);
	}
	label(links, CX + CW / 2 + 12, 128 + BH + 22, '⟺ equivalent', 10, C.dim);
	// stronger ⇒ k5
	el('line', { x1: 270 + 4, x2: CX - 6, y1: 392 + BH / 2, y2: 392 + BH / 2, stroke: C.violet, 'stroke-width': 1.5, 'marker-end': 'url(#koe-arr)' }, links);
	label(links, 300, 392 + BH / 2 - 8, '⇒', 13, C.violet, mid);
	label(links, 30, 392 + BH + 22, 'false: Smoktunowicz 2000', 11, C.violet);
	// counterexample → k3
	const hit = el('path', { d: `M${800 + 135} ${392 - 4} C ${800 + 135} 330, ${CX + CW + 120} ${216 + BH / 2}, ${CX + CW + 6} ${216 + BH / 2}`, fill: 'none', stroke: C.red, 'stroke-width': 2, 'stroke-dasharray': '6 5', 'marker-end': 'url(#koe-arr-r)', opacity: 0.35 }, links);
	// a light bracket marking the right-hand facts
	label(svg, 800, 26, 'known before 2026', 10, C.dim);
	label(svg, CX, 26, 'equivalent to Köthe’s conjecture', 10, C.dim);

	const boxes = new Map<string, { rect: SVGRectElement; tag: SVGTextElement; verdict: SVGTextElement }>();
	for (const n of NODES) {
		const g = el('g', { cursor: 'pointer' }, svg);
		const rect = el('rect', { x: n.x, y: n.y, width: n.w, height: BH, rx: 7, fill: '#15151c', stroke: COLOR[n.kind], 'stroke-opacity': 0.7, 'stroke-width': 1.3 }, g);
		const tag = label(g, n.x + 10, n.y + 14, n.tag, 9.5, COLOR[n.kind]);
		n.lines.forEach((l, i) => label(g, n.x + 10, n.y + (n.lines.length === 1 ? 36 : 30 + i * 15), l, 13, C.text, serif));
		const verdict = label(g, n.x + n.w - 10, n.y + 14, '', 9.5, C.red, { 'text-anchor': 'end' });
		g.addEventListener('click', () => select(n.id));
		boxes.set(n.id, { rect, tag, verdict });
	}
	boxes.get('am')!.verdict.textContent = 'false';
	boxes.get('am')!.verdict.setAttribute('fill', C.violet);
	for (const id of ['un', 'nt', 'gs']) {
		boxes.get(id)!.verdict.textContent = 'true';
		boxes.get(id)!.verdict.setAttribute('fill', C.green);
	}

	const infoBox = el('foreignObject', { x: 30, y: 40, width: 270, height: 330 }, svg);
	const info = document.createElement('div');
	info.className = 'koe-info';
	infoBox.appendChild(info);
	let selected = 'k1';
	function select(id: string): void {
		selected = id;
		const n = byId.get(id)!;
		info.innerHTML = `<b style="color:${COLOR[n.kind]}">${n.lines.join(' ')}</b><br>${n.info}`;
		for (const [k, b] of boxes) b.rect.setAttribute('stroke-width', k === selected ? '2.6' : '1.3');
	}
	select('k1');

	// The falsification wave: k3 first, then outward along the column
	const ORDER = ['k3', 'k2', 'k4', 'k1', 'k5'];
	let wave = -1; // seconds since applied, −1 = not applied
	const apply = button(fig.controls, 'Apply the 2026 counterexample', () => {
		wave = wave < 0 ? 0 : -1;
		apply.classList.toggle('on', wave >= 0);
		if (wave < 0) paint(-1);
		select(wave >= 0 ? 'cx' : 'k1');
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	out.textContent = 'click a box';

	function paint(t: number): void {
		hit.setAttribute('opacity', t < 0 ? '0.35' : '1');
		ORDER.forEach((id, i) => {
			const on = t >= 0.6 + 0.45 * i;
			const b = boxes.get(id)!;
			b.rect.setAttribute('stroke', on ? C.red : C.blue);
			b.rect.setAttribute('fill', on ? 'rgba(240,122,110,0.08)' : '#15151c');
			b.tag.setAttribute('fill', on ? C.red : C.blue);
			b.verdict.textContent = on ? 'false' : '';
		});
		const done = ORDER.filter((_, i) => t >= 0.6 + 0.45 * i).length;
		out.textContent = t < 0 ? 'click a box' : `${done} of 5 equivalent forms refuted`;
	}
	whenVisible(svg, (_t, dt) => {
		if (wave >= 0 && wave < 4) {
			wave += dt;
			paint(wave);
		}
	});
	paint(-1);
}
