import { el } from '../../../overview/thumbs/svg';
import { figure } from '../../figure';
import { C, label } from './common';

// Consequences of the supplied counting theorems; evidence reviewed 15 November 2026.
type Status = 'refuted' | 'standing' | 'faster' | 'unsupported' | 'supported' | 'survives' | 'new';
interface Node {
	id: string;
	col: number;
	row: number;
	name: string;
	sub: string;
	status: Status;
	text: string; // statement, reduction and verdict (HTML)
}

const STATUS: Record<Status, [string, string]> = {
	refuted: [C.red, 'refuted by the cited result'],
	standing: [C.blue, 'weaker hypothesis, not refuted'],
	faster: [C.green, 'faster algorithm follows'],
	unsupported: [C.accent, 'ETH/SETH basis removed'],
	supported: ['#8fb8de', 'still follows from a surviving hypothesis'],
	survives: [C.muted, 'unaffected'],
	new: [C.violet, 'new consequence'],
};

const NODES: Node[] = [
	// Hypotheses
	{ id: 'seth', col: 0, row: 0, name: 'SETH', sub: 'k-SAT needs 2^{(1−o(1))n}', status: 'refuted', text: '<b>Strong ETH</b> (Impagliazzo–Paturi 1999/2001; Calabro–Impagliazzo–Paturi 2009): for every ε &gt; 0 some k has no 2<sup>(1−ε)n</sup> algorithm for k-SAT. SETH implies ETH, so a 2<sup>o(n)</sup> algorithm for 3-SAT refutes both. Both papers state this.' },
	{ id: 'eth', col: 0, row: 1, name: 'ETH', sub: '3-SAT needs 2^{Ω(n)}', status: 'refuted', text: '<b>ETH</b>: for some δ &gt; 0 no deterministic algorithm solves 3-SAT in time 2<sup>δn</sup>. Equivalently s₃ &gt; 0. The counting theorems give s₃ = 0, indeed a single 2<sup>o(n)</sup> algorithm. The bounded-error randomized version falls too (OpenAI §1.1.1).' },
	{ id: 'sharp', col: 0, row: 2, name: '#ETH', sub: 'counting 3-SAT needs 2^{Ω(n)}', status: 'refuted', text: '<b>#ETH</b> (Dell, Husfeldt, Marx, Taslaman, Wahlén 2014): exact counting for 3-CNF needs 2<sup>Ω(n)</sup>. Both algorithms count, so this falls directly.' },
	{ id: 'gap', col: 0, row: 3, name: 'Gap-ETH', sub: 'approximate 3-SAT needs 2^{Ω(n)}', status: 'refuted', text: '<b>Gap-ETH</b> (Dinur 2016; Manurangsi–Raghavendra 2017): no 2<sup>γn</sup> algorithm tells satisfiable 3-CNFs from those where every assignment violates a δ fraction of clauses, even with m = O(n). Deciding satisfiability exactly solves the promise problem, so it falls (OpenAI §1.1.1).' },
	{ id: 'nseth', col: 0, row: 4, name: 'NSETH', sub: 'nondeterministic SETH', status: 'refuted', text: '<b>NSETH</b> (Carmosino et al. 2016): k-UNSAT has no nondeterministic 2<sup>(1−ε)n</sup> algorithm for large k. A deterministic count decides unsatisfiability too, so it falls (OpenAI §1.1.1). Williams had already refuted the Merlin–Arthur version in 2016.' },
	{ id: 'cnf', col: 0, row: 5, name: 'CNF-SAT hypothesis', sub: 'unbounded clause width', status: 'standing', text: '<b>CNF-SAT with clauses of any width</b> has no 2<sup>(1−δ)n</sup>·poly(n, m) algorithm. Implied by SETH but weaker. The quantitative theorems are for each <i>fixed</i> k, so this hypothesis is not refuted (OpenAI §1.1.3), and several SETH lower bounds already follow from it.' },
	{ id: 'ov', col: 0, row: 6, name: 'OV conjecture', sub: 'OV needs N^{2−o(1)} time', status: 'standing', text: '<b>Orthogonal Vectors</b>: given two sets of N Boolean vectors of dimension d = ω(log N), is there an orthogonal pair? No N<sup>2−ε</sup>poly(d) algorithm. SETH implies it (Williams 2005: split the variables in half, one vector per half-assignment), but refuting SETH does not refute OVC. The Anthropic paper says explicitly that its theorem does not refute it.' },
	// ETH-based consequences
	{ id: 'graphs', col: 1, row: 0, name: '3-Col, Ind. Set, VC, DS', sub: '2^{o(n)} lower bounds', status: 'faster', text: '<b>Consequences of the counting theorems:</b> 3-coloring has a width-3 encoding with 3n variables and 4n + 3m clauses. Binary edge constraints encode independent sets or vertex covers; prescribing their size needs an additional cardinality argument, not just those clauses. Dense graphs need not have O(n) clauses. <b>Dominating Set is different:</b> neighborhood clauses can be arbitrarily wide. Anthropic Corollary 7 uses branching to obtain bounded-width instances and an algorithm for each fixed positive exponential rate. Prescribed-size counts require the additional arguments there. See the technical-consequences section.' },
	{ id: 'ham', col: 1, row: 1, name: 'Hamiltonian cycle', sub: '2^{o(n)} lower bound', status: 'unsupported', text: '<b>Lower bound:</b> under ETH, no 2<sup>o(n)</sup> algorithm on n vertices. If ETH fails, that particular premise is removed. <b>Transfer limit:</b> the displayed SAT encoding argument does not give a faster Hamiltonian-cycle algorithm. Even an O(n log n)-variable encoding would consume this particular square-root-logarithmic saving. This is a statement about the transfer shown here, not a claim that no other algorithm can exist.' },
	{ id: 'clique', col: 1, row: 2, name: 'k-Clique', sub: 'no f(k)·n^{o(k)}', status: 'unsupported', text: '<b>Lower bound</b> (Chen, Huang, Kanj, Xia 2006): under ETH, no f(k)n<sup>o(k)</sup> algorithm for k-Clique. <b>Now</b>: unsupported. Nothing in the papers gives an n<sup>o(k)</sup> algorithm; a direct SAT encoding and these variable-based bounds do not provide the required running time as a function of the clique parameter and graph size.' },
	{ id: 'planar', col: 1, row: 3, name: 'Planar problems', sub: '2^{o(√n)} lower bounds', status: 'unsupported', text: '<b>Lower bound</b>: planar 3-Coloring, Independent Set, Hamiltonian cycle etc. have no 2<sup>o(√n)</sup> algorithm under ETH; the reduction from sparse 3-SAT through crossover gadgets has quadratic blowup. <b>Now</b>: unsupported. The displayed linear-size SAT transfers for coloring and independent-set counting give a bound weaker than known 2<sup>O(√n)</sup> separator algorithms. No improved planar bound, including for Hamiltonian cycle, follows from this map.' },
	{ id: 'tw', col: 1, row: 4, name: 'Treewidth CSP, W[1]', sub: 'parameterized lower bounds', status: 'unsupported', text: '<b>Lower bounds</b>: Marx (2010), "Can you beat treewidth?": binary CSP and partitioned subgraph isomorphism have no f(G)·n<sup>o(tw/log tw)</sup> algorithm under ETH; many tight parameterized bounds (Lokshtanov–Marx–Saurabh survey) rest on ETH. <b>Now</b>: unsupported, case by case; no algorithm follows automatically.' },
	{ id: 'match', col: 1, row: 5, name: '#Perfect matchings', sub: 'no 2^{o(v)} under #ETH', status: 'faster', text: '<b>Lower bound</b> (Curticapean 2018): under #ETH, counting perfect matchings needs 2<sup>Ω(v)</sup> even in bipartite graphs with O(v) edges. <b>Now</b>: OpenAI Corollary 1.3 counts perfect matchings deterministically in 2<sup>o(v+e)</sup> and polynomial space (one variable per edge, a linear-size circuit, count-preserving Tseitin encoding).' },
	{ id: 'gapcons', col: 1, row: 6, name: 'FPT inapproximability', sub: 'Clique, Dominating Set', status: 'unsupported', text: '<b>Lower bounds</b> (Chalermsook et al. 2020): under Gap-ETH no nontrivial fixed-parameter approximation for Clique (ratio o(OPT)) or Dominating Set; hardness of Label Cover and dense CSPs (Dinur; Manurangsi–Raghavendra). <b>Now</b>: unsupported. Conversely OpenAI Corollary 1.2 gives arbitrarily accurate Max-k-SAT approximations in subexponential time.' },
	{ id: 'barrier', col: 1, row: 7, name: 'NSETH barriers', sub: 'no SAT → 3SUM/APSP reductions', status: 'unsupported', text: '<b>Barrier</b> (Carmosino et al. 2016): under NSETH, deterministic fine-grained reductions from SAT to 3SUM or APSP cannot exist; also used by Li (2021) for diameter approximation. <b>Now</b>: the barrier argument has lost its premise.' },
	// SETH-based
	{ id: 'split', col: 2, row: 0, name: 'Set Splitting (sets ≤ k)', sub: 'SETH-tight bounds', status: 'faster', text: '<b>Lower bound</b> (Cygan et al. 2016): SETH-tight bounds for Hitting Set and Set Splitting. <b>Now</b>: for sets of size at most k there is a reduction <i>to</i> k-SAT with one variable per element (two clauses per set), so OpenAI §1.1.3 notes subexponential time in the universe size.' },
	{ id: 'subset', col: 2, row: 1, name: 'Subset Sum', sub: 'no T^{1−ε}·2^{o(n)}', status: 'unsupported', text: '<b>Lower bound</b> (Abboud, Bringmann, Hermelin, Shabtay 2019): under SETH no T<sup>1−ε</sup>2<sup>o(n)</sup> algorithm for Subset Sum with target T, and similar for Bicriteria Path. <b>Now</b>: SETH no longer supports it; neither paper gives a faster Subset Sum algorithm.' },
	{ id: 'twis', col: 2, row: 2, name: 'IS / DS by treewidth', sub: '(2−ε)^tw, (3−ε)^tw', status: 'supported', text: '<b>Lower bound</b> (Lokshtanov–Marx–Saurabh 2018): treewidth DP for Independent Set and Dominating Set cannot be improved to (2−ε)<sup>tw</sup>, (3−ε)<sup>tw</sup>. <b>Now</b>: these also follow from the unbounded-width CNF-SAT hypothesis, which is not refuted (OpenAI §1.1.3).' },
	{ id: 'frechet', col: 2, row: 3, name: 'Fréchet distance', sub: 'no n^{2−ε}', status: 'supported', text: '<b>Lower bound</b> (Bringmann 2014): no n<sup>2−ε</sup> algorithm for the discrete Fréchet distance. <b>Now</b>: also follows from the CNF-SAT hypothesis (OpenAI §1.1.3), so still supported.' },
	{ id: 'diam', col: 2, row: 4, name: 'Diameter approximation', sub: 'no (3/2−ε) in m^{2−δ}', status: 'supported', text: '<b>Lower bound</b> (Roditty–Vassilevska Williams 2013): on sparse graphs a (3/2 − ε)-approximation of the diameter needs m<sup>2−o(1)</sup> time. <b>Now</b>: also follows from the CNF-SAT hypothesis (OpenAI §1.1.3).' },
	{ id: 'dyn', col: 2, row: 5, name: 'Dynamic reachability', sub: 'SCC sizes under updates', status: 'unsupported', text: '<b>Lower bounds</b> (Abboud–Vassilevska Williams 2014): maintaining reachability counts or the largest SCC under updates. <b>Now</b>: OpenAI lists these among SETH applications whose basis is removed; whether each also follows from OVC must be checked case by case.' },
	{ id: 'edit', col: 2, row: 6, name: 'Edit distance', sub: 'no n^{2−ε}', status: 'supported', text: '<b>Lower bound</b> (Backurs–Indyk 2015/2018): no n<sup>2−ε</sup> algorithm for edit distance. Their reduction starts from Orthogonal Vectors, and the Anthropic paper lists it among bounds that rest on OV, which neither claim refutes.' },
	{ id: 'lcs', col: 2, row: 7, name: 'LCS, regex matching', sub: 'no n^{2−ε}', status: 'supported', text: '<b>Lower bounds</b> (Bringmann–Künnemann 2015; Backurs–Indyk 2016): longest common subsequence and regular-expression matching. <b>Now</b>: both follow from OVC (OpenAI §1.1.3), so still supported.' },
	// Survivors and new results
	{ id: 'pnp', col: 3, row: 0, name: 'P vs NP', sub: 'untouched', status: 'survives', text: '<b>P ≠ NP</b> is untouched. ETH implies P ≠ NP, but its failure does not imply P = NP: 2<sup>n/√log n</sup> is still superpolynomial. Both papers distinguish these questions.' },
	{ id: 'nph', col: 3, row: 1, name: 'NP-hardness', sub: 'polynomial reductions', status: 'survives', text: '<b>NP-hardness</b> results are unconditional statements about polynomial-time reductions and are unaffected. Note also (OpenAI §1): 2<sup>o(n)</sup> bounds do not transfer through general polynomial-time reductions, so NP problems do not all become subexponential.' },
	{ id: 'res', col: 3, row: 2, name: 'Proof-system lower bounds', sub: 'e.g. regular resolution', status: 'survives', text: '<b>Unconditional</b> exponential lower bounds for restricted proof systems, such as regular resolution, still hold; the algorithm is not a resolution-style search (OpenAI §1.1.1). Every unconditional lower bound is untouched by definition.' },
	{ id: 'sum3', col: 3, row: 3, name: '3SUM, APSP hypotheses', sub: 'claimed broken 5 Oct', status: 'refuted', text: '<b>Separately</b>, on 5 October 2026 Alman and Vassilevska Williams posted truly subquadratic 3SUM and truly subcubic APSP (found by Claude). That is a different argument, through fast matrix multiplication; see the 3SUM deep dive.' },
	{ id: 'circ', col: 3, row: 4, name: 'Circuit lower bound', sub: 'E^NP ⊄ linear size', status: 'new', text: '<b>New</b>: by Williams\'s algorithms-to-lower-bounds theorem, a fast SAT algorithm gives circuit lower bounds. OpenAI Corollary 1.4: some L ∈ E<sup>NP</sup> needs more than c·n√log n gates infinitely often; the Anthropic paper: E<sup>NP</sup> has no linear-size circuits. The previous best for E<sup>NP</sup> over the full binary basis was 3.1n − o(n) (Li–Yang 2022).' },
	{ id: 'maxsat', col: 3, row: 5, name: 'Max-k-SAT, preimages', sub: 'subexponential algorithms', status: 'new', text: '<b>New</b> (OpenAI Corollaries 1.2 and C.2): arbitrarily accurate Max-k-SAT approximation in 2<sup>O(ρ(n))</sup>; exact preimage counting and inversion for Boolean maps of constant output locality, including local versions of Goldreich\'s candidate one-way functions, in 2<sup>o(n)</sup> (which does not break one-wayness against polynomial time).' },
];

const EDGES: [string, string][] = [
	['seth', 'eth'], ['gap', 'eth'], ['eth', 'sharp'], ['seth', 'cnf'], ['seth', 'ov'],
	['eth', 'graphs'], ['eth', 'ham'], ['eth', 'clique'], ['eth', 'planar'], ['eth', 'tw'],
	['sharp', 'match'], ['gap', 'gapcons'], ['nseth', 'barrier'],
	['seth', 'split'], ['seth', 'subset'], ['seth', 'twis'], ['seth', 'frechet'], ['seth', 'diam'], ['seth', 'dyn'],
	['cnf', 'twis'], ['cnf', 'frechet'], ['cnf', 'diam'], ['ov', 'edit'], ['ov', 'lcs'],
];

const W = 1100, H = 540;
const COLX = [46, 312, 588, 864];
const NW = 210, NH = 46, ROW = 58, Y0 = 42;

export function webFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 10',
		'After ETH: consequences and surviving assumptions',
		'An arrow from a hypothesis to a problem means "the hypothesis implies this lower bound". If the hypothesis falls the lower bound loses its basis, shown in gold, but the problem gets faster only when a reduction runs the other way, from the problem to fixed-width SAT with few variables, shown in green. Light blue bounds still follow from a weaker hypothesis that survives. Reviewed 15 November 2026; the proof-chain map records the formal evidence. The corollaries here follow the papers and reductions, not a claim that every box has its own Lean formalization. “Not refuted” does not mean proved true; the sources are the related-work sections of both papers. Click a box.',
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const detail = document.createElement('div');
	detail.className = 'eth-detail';
	detail.setAttribute('aria-live', 'polite');
	fig.body.appendChild(detail);
	const heads = ['HYPOTHESES', 'BUILT ON ETH, #ETH, GAP-ETH, NSETH', 'BUILT ON SETH, CNF-SAT, OV', 'UNAFFECTED, OR NEW'];
	heads.forEach((h, i) => label(svg, COLX[i], 20, h, 9, C.dim));
	const pos = new Map<string, { x: number; y: number }>(NODES.map((n) => [n.id, { x: COLX[n.col], y: Y0 + n.row * ROW }]));
	const edgeEls = EDGES.map(([a, b]) => {
		const p = pos.get(a)!, q = pos.get(b)!;
		const sameCol = p.x === q.x;
		const x1 = sameCol ? p.x + 8 : p.x + NW, y1 = p.y + NH / 2, x2 = sameCol ? q.x + 8 : q.x, y2 = q.y + NH / 2;
		const d = sameCol ? `M${x1} ${y1} C${x1 - 30} ${y1}, ${x2 - 30} ${y2}, ${x2} ${y2}` : `M${x1} ${y1} C${x1 + 40} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}`;
		return { a, b, path: el('path', { d, fill: 'none', stroke: C.axis, 'stroke-width': 1.2 }, svg) };
	});
	const boxes = NODES.map((n) => {
		const { x, y } = pos.get(n.id)!;
		const gEl = el('g', { style: 'cursor: pointer', role: 'button', tabindex: 0, 'aria-label': n.name, 'aria-pressed': 'false' }, svg);
		const [color] = STATUS[n.status];
		const rect = el('rect', { x, y, width: NW, height: NH, rx: 6, fill: C.card, stroke: color, 'stroke-width': 1.4 }, gEl);
		el('rect', { x, y, width: 4, height: NH, rx: 2, fill: color }, gEl);
		label(gEl, x + 12, y + 19, n.name, 12, C.text);
		label(gEl, x + 12, y + 35, n.sub, 10, C.muted);
		gEl.addEventListener('click', () => select(n.id));
		gEl.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(n.id); } });
		return { n, rect, gEl };
	});
	// Legend
	(Object.keys(STATUS) as Status[]).forEach((s, i) => {
		const x = COLX[3], y = Y0 + 6 * ROW + 20 + i * 16;
		el('rect', { x, y: y - 8, width: 8, height: 8, fill: STATUS[s][0] }, svg);
		label(svg, x + 13, y, STATUS[s][1].replace('hypothesis ', '').replace('lower bound ', 'bound ').replace('still follows from a surviving hypothesis', 'still supported').replace('faster algorithm follows', 'gets faster').replace('weaker hypothesis, not refuted', 'not refuted'), 9, C.muted);
	});

	function select(id: string): void {
		const n = NODES.find((x) => x.id === id)!;
		// Ancestors along the arrows
		const up = new Set([id]);
		for (let changed = true; changed; ) {
			changed = false;
			for (const [a, b] of EDGES)
				if (up.has(b) && !up.has(a)) {
					up.add(a);
					changed = true;
				}
		}
		for (const e of edgeEls) {
			const on = up.has(e.a) && up.has(e.b);
			e.path.setAttribute('stroke', on ? C.text : C.axis);
			e.path.setAttribute('stroke-width', on ? '2' : '1.2');
		}
		for (const b of boxes) { b.rect.setAttribute('fill', up.has(b.n.id) ? '#1b1b25' : C.card); b.gEl.setAttribute('aria-pressed', String(b.n.id === id)); }
		const [color, word] = STATUS[n.status];
		detail.innerHTML = `<span class="tag" style="--c:${color}">${word}</span> <b>${n.name}</b> · ${n.text}`;
	}
	select('ham');
}
