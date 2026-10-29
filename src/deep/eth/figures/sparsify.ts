import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { bruteForce, leaves, maxOccurrence, randomCNF, satisfies, sparsify, type SparseNode } from '../sat';
import { C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 470;
const T = { x0: 30, x1: 1070, y0: 46, y1: 330 };

const lit = (l: number): string => `${l < 0 ? '¬' : ''}x${Math.abs(l)}`;
const clauseStr = (c: number[]): string => (c.length ? c.map(lit).join('∨') : '⊥');

export function sparsifyFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		'Disjoint sparsification, run on a real formula',
		`The branching rule of the OpenAI paper's Appendix A (after Calabro–Impagliazzo–Paturi, made count-preserving as in Dell et al.). While some literal set ${tex`H`} sits inside at least ${tex`M^j`} clauses of width ${tex`c`}, where ${tex`j = c - |H|`} literals are left over, split the formula in two: either some literal of ${tex`H`} is true (replace those clauses by the clause ${tex`H`}), or all of ${tex`H`} is false (keep the leftovers ${tex`P_a`} and add the unit clauses ${tex`\lnot\ell`}). Every satisfying assignment survives in exactly one leaf, so the leaf counts add up to the count, and in every leaf each variable occurs a bounded number of times. Smaller ${tex`M`} means sparser leaves and more of them: in the paper ${tex`M`} grows with ${tex`n`}, giving ${tex`2^{\sigma n}`} leaves with ${tex`\sigma \to 0`}. Hover a node.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const g = el('g', {}, svg);
	const info = Array.from({ length: 4 }, (_, i) => label(svg, 30, 362 + i * 22, '', 12, i ? C.muted : C.text, i ? {} : serif));
	const hover = label(svg, 30, H - 10, 'Hover a node for its clauses.', 11, C.dim);

	let n = 10, m = 36, M = 2, seed = 3;

	function update(): void {
		g.replaceChildren();
		const f = randomCNF(n, 3, m, seed);
		const { root, nodes, truncated } = sparsify(f, M, 600);
		const ls = leaves(root);
		const total = bruteForce(f).count!;
		// Leaf counts and the partition check over all 2ⁿ assignments
		const counts = new Map<SparseNode, number>();
		for (const l of ls) counts.set(l, l.empty ? 0 : bruteForce({ n, clauses: l.clauses }).count!);
		let partition = true;
		for (let a = 0; a < 1 << n; a++) {
			const as = Array.from({ length: n }, (_, v) => ((a >> v) & 1) === 1);
			const hits = ls.reduce((s, l) => s + (!l.empty && satisfies({ n, clauses: l.clauses }, as) ? 1 : 0), 0);
			if (hits !== (satisfies(f, as) ? 1 : 0)) partition = false;
		}
		const sum = [...counts.values()].reduce((a, b) => a + b, 0);
		const occIn = maxOccurrence(n, f.clauses);
		const occOut = Math.max(...ls.map((l) => maxOccurrence(n, l.clauses)));

		// Layout: leaves evenly spaced, parents centred over their children
		let depth = 0;
		const pos = new Map<SparseNode, [number, number]>();
		let leafIndex = 0;
		const place = (node: SparseNode, d: number): number => {
			depth = Math.max(depth, d);
			let x: number;
			if (!node.children.length) x = leafIndex++;
			else x = node.children.map((c) => place(c, d + 1)).reduce((a, b) => a + b, 0) / node.children.length;
			pos.set(node, [x, d]);
			return x;
		};
		place(root, 0);
		const sx = (x: number): number => T.x0 + ((x + 0.5) / Math.max(1, leafIndex)) * (T.x1 - T.x0);
		const sy = (d: number): number => T.y0 + (d / Math.max(1, depth)) * (T.y1 - T.y0);
		const edges = el('g', {}, g);
		const dots = el('g', {}, g);
		const maxCount = Math.max(1, ...counts.values());
		const r = leafIndex > 120 ? 2.6 : leafIndex > 50 ? 3.5 : 5;
		const draw = (node: SparseNode): void => {
			const [x, d] = pos.get(node)!;
			node.children.forEach((c, i) => {
				const [cx, cd] = pos.get(c)!;
				el('line', { x1: sx(x), y1: sy(d), x2: sx(cx), y2: sy(cd), stroke: i ? C.violet : C.blue, 'stroke-opacity': 0.5 }, edges);
				draw(c);
			});
			const leaf = !node.children.length;
			const cnt = counts.get(node) ?? 0;
			const dot = el('circle', {
				cx: sx(x),
				cy: sy(d),
				r: leaf ? r : r * 0.8,
				fill: leaf ? (cnt ? C.green : node.empty ? C.red : '#2a2a36') : C.card,
				'fill-opacity': leaf && cnt ? 0.35 + (0.65 * cnt) / maxCount : 1,
				stroke: leaf ? 'none' : C.muted,
			}, dots);
			dot.addEventListener('mouseenter', () => {
				const cl = node.clauses;
				const head = leaf ? `leaf · ${cl.length} clauses · #SAT = ${cnt}${node.empty ? ' (contains ⊥)' : ''} · max occurrences ${maxOccurrence(n, cl)}` : `branch on H = {${node.H!.map(lit).join(', ')}} in width-${node.c} clauses`;
				const body = cl.map(clauseStr).join(' ∧ ');
				hover.textContent = `${head} · ${body.length > 90 ? body.slice(0, 88) + ' …' : body}`;
				hover.setAttribute('fill', C.text);
			});
		};
		draw(root);
		label(g, T.x0, T.y0 - 18, 'root: the input formula', 10, C.dim);
		label(g, T.x1, T.y0 - 18, 'blue edge: some literal of H true · violet: all of H false', 10, C.dim, { 'text-anchor': 'end' });

		info[0].textContent = `${n} variables, ${m} clauses, M = ${M}: ${nodes} nodes, ${ls.length} leaves${truncated ? ' (stopped at 600 nodes)' : ''}, depth ${depth}`;
		info[1].textContent = `Σ leaf counts = ${sum}, #SAT of the input = ${total}: ${sum === total ? 'equal' : 'DIFFERENT'}`;
		info[2].textContent = `every one of the 2^${n} = ${1 << n} assignments checked: ${partition ? 'each satisfying assignment satisfies exactly one leaf, the others none' : 'PARTITION FAILS'}`;
		info[3].textContent = `most occurrences of one variable: ${occIn} in the input, at most ${occOut} in any leaf`;
		info[1].setAttribute('fill', sum === total ? C.green : C.red);
		info[2].setAttribute('fill', partition ? C.green : C.red);
		hover.textContent = 'Hover a node for its clauses.';
		hover.setAttribute('fill', C.dim);
	}

	slider(fig.controls, 'clauses m', { min: 15, max: 60, step: 1, value: m }, (v) => {
		m = v;
		update();
	});
	slider(fig.controls, 'threshold M', { min: 2, max: 5, step: 1, value: M }, (v) => {
		M = v;
		update();
	});
	button(fig.controls, 'New formula', () => {
		seed++;
		update();
	});
	spacer(fig.controls);
	readout(fig.controls).textContent = 'n = 10 so every leaf can be counted by brute force';
	update();
}
