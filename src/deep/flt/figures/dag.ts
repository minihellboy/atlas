import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, select, studyFigure } from '../../study';

type Lean = 'full' | 'restricted' | 'absent';

interface Node {
	id: string;
	col: number;
	row: number;
	title: string;
	sub: string;
	deps: string[];
	year: number;
	what: string; // the mathematical statement
	lean: Lean;
	leanNote: string; // what the 2026 development proves, from its PROOF-PATH.md
}

// The proof of FLT as a dependency graph. Statements are classical; the
// Lean column paraphrases the "exact strength" notes in the 2026
// repository's PROOF-PATH.md (anthropics/fermats-last-theorem).
const NODES: Node[] = [
	{ id: 'pyth', col: 0, row: 0, title: 'Pythagorean triples', sub: 'Euclid', year: -300, deps: [], what: 'Every primitive solution of X² + Y² = Z² is (m² − n², 2mn, m² + n²), up to swapping the legs.', lean: 'full', leanNote: 'In Mathlib.' },
	{ id: 'frey', col: 1, row: 0, title: 'Frey curve', sub: 'Hellegouarch, Frey 1986', year: 1986, deps: [], what: 'From aᵖ + bᵖ = cᵖ, the curve y² = x(x − aᵖ)(x + bᵖ), with discriminant 16(abc)²ᵖ.', lean: 'full', leanNote: 'Defined with the normalisation a ≡ 3 (mod 4), b even, as the integral model of figure 3; adapted from the Imperial FLT project.' },
	{ id: 'lt', col: 2, row: 0, title: 'Langlands–Tunnell', sub: '1980–81', year: 1981, deps: [], what: 'Odd 2-dimensional complex Galois representations with soluble image are modular (weight 1). Wiles uses it to start from a mod-3 representation that is known to be modular.', lean: 'restricted', leanNote: 'Only the octahedral case Wiles needs: surjective mod-3 representations with cyclotomic determinant, with an explicit lift. Automorphy of general odd representations with soluble image is not proved.' },
	{ id: 'n4', col: 0, row: 1, title: 'n = 4', sub: 'Fermat, descent', year: 1640, deps: ['pyth'], what: 'x⁴ + y⁴ = z² has no solution in positive integers (figure 1).', lean: 'full', leanNote: 'In Mathlib.' },
	{ id: 'mazur', col: 1, row: 1, title: 'Eisenstein ideal', sub: 'Mazur 1977', year: 1977, deps: [], what: 'Mazur classified the torsion of elliptic curves over ℚ and their rational isogenies of prime degree. Combined with the Frey curve’s rational 2-torsion, this rules out a Galois-stable line in E[p] (Serre).', lean: 'restricted', leanNote: 'Mazur’s Eisenstein-ideal argument only as needed for Frey curves with p ≥ 17, which the repository describes as by far the largest part of that step. Mazur’s general theorems on isogenies and torsion are not formalised.' },
	{ id: 'tw', col: 2, row: 1, title: 'R = T', sub: 'Wiles; Taylor–Wiles 1995', year: 1995, deps: [], what: 'A modularity lifting theorem: if the mod-p representation of a semistable curve is irreducible and modular, the curve is modular (p = 3, 5).', lean: 'restricted', leanNote: 'Two modularity lifting statements for semistable curves, at p = 3 and at p ∈ {3, 5}, each with level conditions. The unconditional versions are not proved.' },
	{ id: 'n3', col: 0, row: 2, title: 'n = 3', sub: 'Euler 1770', year: 1770, deps: [], what: 'x³ + y³ = z³ has no solution in positive integers; Euler’s published argument has a gap, repaired later.', lean: 'full', leanNote: 'In Mathlib.' },
	{ id: 'semi', col: 1, row: 2, title: 'Semistable', sub: 'gcd(c₄, Δ) = 1', year: 1986, deps: ['frey'], what: 'The Frey curve has multiplicative or good reduction at every prime, and conductor rad(abc) (figure 3).', lean: 'full', leanNote: 'A direct computation with the integral model.' },
	{ id: 'wiles', col: 2, row: 2, title: 'Semistable ⇒ modular', sub: 'Wiles 1995', year: 1995, deps: ['lt', 'tw', 'semi'], what: 'Every semistable elliptic curve over ℚ is modular: its a_p are the Hecke eigenvalues of a weight-2 newform of level N (figure 4). Uses the 3–5 switch when the mod-3 representation is reducible.', lean: 'restricted', leanNote: 'Every semistable integral model with Δ ≠ 0 is modular in the sense that its a_ℓ match a weight-2 eigenform on some Γ₀(N) at good primes. Non-semistable curves, modular parametrisations and L-functions are not addressed.' },
	{ id: 'kummer', col: 0, row: 3, title: 'Regular primes', sub: 'Kummer 1847', year: 1847, deps: [], what: 'FLT holds for every prime p that does not divide the class number of ℚ(ζₚ). The regular primes include 3, 5, 7, 11, 13; the first irregular prime is 37.', lean: 'full', leanNote: 'From the flt-regular project (Best, Birkbeck, Brasca, Rodriguez Boidi, van de Velde, Yang), with new proofs that the rings of integers of ℚ(ζ₇), ℚ(ζ₁₁), ℚ(ζ₁₃) are principal.' },
	{ id: 'irred', col: 1, row: 3, title: 'E[p] irreducible', sub: 'Serre, via Mazur', year: 1987, deps: ['mazur', 'semi'], what: 'For p ≥ 5 the action of Galois on the p-torsion E[p] of the Frey curve has no invariant line (Serre 1987, using Mazur).', lean: 'restricted', leanNote: 'Proved for Frey curves only; for p = 5, 7, 11, 13 the case is vacuous because those exponents are settled directly.' },
	{ id: 'bcdt', col: 2, row: 3, title: 'All curves modular', sub: 'BCDT 2001', year: 2001, deps: ['wiles'], what: 'Breuil, Conrad, Diamond and Taylor removed the semistability hypothesis. Not needed for FLT: the Frey curve is semistable.', lean: 'absent', leanNote: 'Not formalised, and not needed.' },
	{ id: 'small', col: 0, row: 4, title: 'p = 5, 7, 11, 13', sub: '1825–1847', year: 1847, deps: ['kummer'], what: 'The small primes, which the Lean proof settles before reaching the Frey curve.', lean: 'full', leanNote: 'p = 5 by a self-contained descent in ℤ[(1 + √5)/2]; 7, 11 and 13 by Kummer’s theorem.' },
	{ id: 'ribet', col: 1, row: 4, title: 'Level lowering', sub: 'Ribet 1990', year: 1990, deps: ['irred', 'wiles', 'semi'], what: 'If ρ̄ is irreducible and comes from a newform of level N, it comes from one of level N/ℓ whenever ℓ exactly divides N and ρ̄ is unramified at ℓ (finite at ℓ = p); for a curve with multiplicative reduction at ℓ that means p | v_ℓ(Δ). For the Frey curve this ends at level 2 (figure 3).', lean: 'restricted', leanNote: 'For the Frey representation at squarefree levels supported on the primes of abc, as a congruence of traces modulo a prime above p: odd primes via Čerednik–Drinfeld, p itself by a Mazur–Ribet step. Ribet’s theorem for general mod-p representations is not formalised.' },
	{ id: 'genus', col: 2, row: 4, title: 'Genus of X₀(2) = 0', sub: 'Riemann–Hurwitz', year: 1880, deps: [], what: 'dim S₂(Γ₀(N)) is the genus of X₀(N), and X₀(2) has genus 0 (figure 5).', lean: 'absent', leanNote: 'Not used: the Lean proof shows S₂(Γ₀(2)) = 0 directly from Mathlib’s modular forms, not through the genus.' },
	{ id: 'nofrey', col: 1, row: 5, title: 'No Frey curve', sub: 'contradiction', year: 1995, deps: ['ribet', 's2'], what: 'Level lowering produces a nonzero weight-2 cusp form of level 2, and there is none. So aᵖ + bᵖ = cᵖ has no solution for p ≥ 5 (p ≥ 17 in the Lean proof).', lean: 'full', leanNote: 'Assembled from irreducibility, modularity, level lowering and S₂(Γ₀(2)) = 0.' },
	{ id: 's2', col: 2, row: 5, title: 'S₂(Γ₀(2)) = 0', sub: 'no forms of level 2', year: 1880, deps: ['genus'], what: 'There is no nonzero weight-2 cusp form on Γ₀(2).', lean: 'full', leanNote: 'Proved from Mathlib alone.' },
	{ id: 'reduce', col: 1, row: 6, title: 'Reduce to 4 and p', sub: 'divisors of n', year: 1640, deps: ['n4', 'n3', 'small', 'nofrey'], what: 'A solution for n gives one for every divisor of n, and every n ≥ 3 has a divisor 4 or an odd prime (figure 2).', lean: 'full', leanNote: 'Mathlib’s reduction to exponent 4 and odd primes.' },
	{ id: 'flt', col: 1, row: 7, title: 'Fermat’s Last Theorem', sub: 'Wiles 1995', year: 1995, deps: ['reduce'], what: 'aⁿ + bⁿ ≠ cⁿ for positive integers a, b, c and n ≥ 3.', lean: 'full', leanNote: 'theorem fermat_last_theorem, depending on the axioms propext, Classical.choice and Quot.sound only, with no sorry; its statement was compared with Mathlib’s FermatLastTheorem by the comparator tool.' },
];

const W = 512, NW = 152, NH = 42, CX = [92, 256, 420], RY = (r: number): number => 30 + r * 72;
const LEAN_COLOR: Record<Lean, string> = { full: ink.green, restricted: ink.gold, absent: '#6a6a7a' };
const LEAN_LABEL: Record<Lean, string> = { full: 'formalised as stated', restricted: 'formalised in the special case FLT needs', absent: 'not formalised' };
const eraColor = (y: number): string => (y < 1900 ? '#8a7cf0' : y < 1990 ? ink.blue : ink.gold);

// Figure 6: the architecture of the proof, as a graph of theorems
export function dagFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'What depends on what',
		`The proof as a directed graph: an arrow runs from a result to the results that use it. Choose a node to light up everything it depends on and to read what it says. Colour by era, or by what the 2026 Lean development proves: green for results formalised as stated, gold for results formalised only in the special case the proof uses, grey for results it does not formalise. Choosing <b>Fermat’s Last Theorem</b> lights the whole proof; the one node left dark is the full modularity theorem of 2001, which FLT does not need. The Lean notes paraphrase the repository’s own account of the exact strength of each step; this page has not rebuilt the development.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${RY(7) + 34}`, role: 'img', 'aria-label': 'Dependency graph of the proof of Fermat’s Last Theorem', class: 'flt-dag' }, fig.body);
	const detail = document.createElement('div');
	detail.className = 'flt-detail';
	fig.body.appendChild(detail);
	const byId = new Map(NODES.map((n) => [n.id, n]));
	const edgeG = el('g', {}, svg), nodeG = el('g', {}, svg);
	const edges: { from: string; to: string; path: SVGPathElement }[] = [];
	for (const n of NODES)
		for (const d of n.deps) {
			const a = byId.get(d)!;
			const x1 = CX[a.col], y1 = RY(a.row) + NH / 2, x2 = CX[n.col], y2 = RY(n.row) - NH / 2;
			const my = (y1 + y2) / 2;
			// Long edges from the left column run down a bus along the left margin
			const bus = a.col === 0 && n.col === 1 && n.row - a.row > 1;
			const ym = RY(a.row), yt = RY(n.row), xl = CX[0] - NW / 2;
			const route = bus
				? `M${xl},${ym} L8,${ym} L8,${yt} L${CX[1] - NW / 2 - 5},${yt}`
				: `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2 - 5}`;
			const path = el('path', { d: route, fill: 'none', stroke: ink.muted, 'stroke-width': 1.3, 'marker-end': 'url(#flt-arrow)', 'stroke-dasharray': n.id === 'bcdt' ? '4 3' : '' }, edgeG);
			edges.push({ from: d, to: n.id, path });
		}
	const defs = el('defs', {}, svg);
	const marker = el('marker', { id: 'flt-arrow', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0,0 L10,5 L0,10 z', fill: ink.muted }, marker);
	const boxes = new Map<string, { g: SVGGElement; rect: SVGRectElement }>();
	for (const n of NODES) {
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': n.title, class: 'flt-node' }, nodeG);
		const rect = el('rect', { x: CX[n.col] - NW / 2, y: RY(n.row) - NH / 2, width: NW, height: NH, rx: 6, fill: '#15151d', 'stroke-width': 1.6 }, g);
		text(g, CX[n.col], RY(n.row) - 3, n.title, { 'font-size': 12.5, 'text-anchor': 'middle', fill: ink.text, 'font-family': 'system-ui, sans-serif' });
		text(g, CX[n.col], RY(n.row) + 13, n.sub, { 'font-size': 10, 'text-anchor': 'middle', fill: ink.muted });
		g.addEventListener('click', () => choose(n.id));
		g.addEventListener('keydown', (e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				choose(n.id);
			}
		});
		boxes.set(n.id, { g, rect });
	}
	let mode: 'lean' | 'era' = 'lean';
	let current = 'flt';
	const out = readout(fig.controls);

	function ancestors(id: string, acc = new Set<string>()): Set<string> {
		acc.add(id);
		for (const d of byId.get(id)!.deps) if (!acc.has(d)) ancestors(d, acc);
		return acc;
	}

	function choose(id: string): void {
		current = id;
		const lit = ancestors(id);
		for (const n of NODES) {
			const { g, rect } = boxes.get(n.id)!;
			rect.setAttribute('stroke', mode === 'lean' ? LEAN_COLOR[n.lean] : eraColor(n.year));
			rect.setAttribute('fill', n.id === id ? '#262633' : '#15151d');
			g.style.opacity = lit.has(n.id) ? '1' : '0.32';
		}
		for (const e of edges) {
			const on = lit.has(e.to) && lit.has(e.from);
			e.path.style.opacity = on ? '1' : '0.18';
			e.path.setAttribute('stroke', on ? ink.text : ink.muted);
		}
		const n = byId.get(id)!;
		detail.innerHTML = `<h4>${n.title} <small>${n.sub}</small></h4><p>${n.what}</p><p class="flt-lean"><b style="color:${LEAN_COLOR[n.lean]}">2026 Lean: ${LEAN_LABEL[n.lean]}.</b> ${n.leanNote}</p>`;
		const used = NODES.filter((m) => !lit.has(m.id)).map((m) => m.title);
		out.textContent = `${n.title} rests on ${lit.size - 1} other node${lit.size === 2 ? '' : 's'}${used.length ? `; not needed: ${used.length > 4 ? `${used.length} nodes` : used.join(', ')}` : ''}.`;
	}

	const legend = document.createElement('div');
	legend.className = 'flt-legend';
	fig.body.insertBefore(legend, svg);
	const paintLegend = (): void => {
		const items: [string, string][] = mode === 'lean'
			? (Object.keys(LEAN_LABEL) as Lean[]).map((k) => [LEAN_COLOR[k], LEAN_LABEL[k]])
			: [[eraColor(1800), 'before 1900'], [eraColor(1950), '1900–1989'], [eraColor(1995), '1990 on']];
		legend.innerHTML = items.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('');
	};
	select(fig.controls, 'Colour by', ['2026 Lean coverage', 'era'], (i) => {
		mode = i ? 'era' : 'lean';
		paintLegend();
		choose(current);
	});
	paintLegend();
	choose('flt');
}
