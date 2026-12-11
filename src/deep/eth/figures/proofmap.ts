import { tex, texBlock } from '../../../tex';
import { button } from '../../figure';
import { select, studyFigure } from '../../study';
import { ETH_URL } from '../sources';

interface Step { title: string; input: string; mechanism: string; output: string; equation: string; link: string; location: string }
const OPENAI: Step[] = [
	{ title: 'Encode the count', input: 'A bounded-occurrence formula.', mechanism: 'Clause indicators turn logical conjunction into multiplication.', output: 'An exact polynomial sum.', equation: String.raw`\#F=\sum_{x\in\{0,1\}^n}\prod_e\Phi_e(x)`, link: '#algorithm', location: 'Paper §2; degree ≤ 3n in this special case.' },
	{ title: 'Design a deformation', input: 'Occurrences assigned to different groups.', mechanism: 'A low-degree polynomial in commuting swaps controls cross-group dependence.', output: 'Replacement forms equal the original variables at zero.', equation: String.raw`M_0=\left(\prod_s\Pi_s\right)f\!\left(\tfrac12\sum_s(I-\Pi_s)\right)`, link: '#fig-swaps', location: '§4; inspect support and exceptional eigenspaces.' },
	{ title: 'Condition on measurements', input: 'A designed interpolation point t.', mechanism: 'Enumerate shared measurements; groups then separate.', output: 'Small local sums multiplied and accumulated.', equation: String.raw`H(t)=\sum_y\prod_g B_{t,g}(y)`, link: '#fig-costs', location: 'Lemma 3.2; charge both measurement tuples and group size.' },
	{ title: 'Recover the value at zero', input: 'Taylor coefficients at Q points.', mechanism: 'Enough multiplicity determines the polynomial uniquely.', output: 'The original exact count H(0).', equation: String.raw`\deg H\le3nR<QJ`, link: '#hermite', location: 'Hermite interpolation; coefficient computation has a separate cost.' },
	{ title: 'Handle general density', input: 'An arbitrary fixed-width formula.', mechanism: 'Sparsification and parity tests reduce dense input to controlled factors.', output: 'The squared-loglog exponent of the Lean theorem.', equation: String.raw`\rho(n)=\frac{n(\log\log n)^2}{\sqrt{\log n}}`, link: '#general', location: '§§5–6, Proposition 6.4; formal theorem scope in 378.md.' },
	{ title: 'Sharpen the paper bound', input: 'Boolean tensor networks.', mechanism: 'Appendix D changes the engine and manages interpolation multiplicities.', output: 'A better paper theorem, with polynomial space.', equation: String.raw`2^{O(s/\sqrt{\log s})}`, link: '#claim', location: 'Theorem D.1; s counts wires. This sharper exponent is not the OpenAI comparator theorem.' },
];
const ANTHROPIC: Step[] = [
	{ title: 'Build the network', input: 'Clause tables and consistency constraints.', mechanism: 'Summing internal bits counts assignments.', output: 'An exact tensor contraction.', equation: String.raw`Z=\sum_{\text{wire bits}}\prod_v T_v`, link: '#anthropic', location: 'Paper §2; equality constraints must enforce consistent copies.' },
	{ title: 'Expose crossing edges', input: 'Nodes arranged in a grid.', mechanism: 'Grid rectangles identify crossing consistency tests.', output: 'Local algebraic identities can act on the crossing.', equation: String.raw`[x=v]\,[y=u]`, link: '#anthropic', location: 'A schematic local factor; the full identity needs signed coefficients.' },
	{ title: 'Rewrite exactly', input: 'A crossing pair of edges.', mechanism: 'The eight-square identity produces row and column terms.', output: 'A signed sum, not a probabilistic approximation.', equation: String.raw`2[x=v][y=u]=\mathcal R(x,y,u,v)+\mathcal C(x,y,u,v)`, link: '#fig-octonion', location: 'The finite lab checks all 4,096 settings of the specialized identity.' },
	{ title: 'Merge in different directions', input: 'Row-factored and column-factored terms.', mechanism: 'Different summands use different contraction orders.', output: 'A recurrence with smaller exponent coefficients.', equation: String.raw`e_\ell=\left(\frac{11}{12}+\frac2{K_{\ell-1}}\right)e_{\ell-1}+\frac5{K_{\ell-1}}`, link: '#anthropic', location: 'This escapes a model requiring one fixed contraction order.' },
	{ title: 'Track the quantifiers', input: 'Recursion level and input size.', mechanism: 'A fixed depth reaches each fixed ε; a growing depth needs uniform cost control.', output: 'The quantitative Main Theorem is a stronger statement.', equation: String.raw`\forall\varepsilon\ \exists A_\varepsilon\quad\ne\quad\exists A\ \forall\varepsilon`, link: '#quantifiers', location: 'Do not infer a uniform algorithm merely by exchanging quantifiers.' },
	{ title: 'Read the formal endpoint', input: 'A finite-stack machine and an encoded formula.', mechanism: 'The final proof discharges MainResults.MainTheorem.', output: 'One machine, one constant, and explicit input conditions.', equation: String.raw`2^{C\min\{km/\sqrt{\log m},\ k^2n\log\log n/\sqrt{\log n}\}}`, link: '#lean', location: 'n ≥ 4, m ≥ 2, k ≥ 1, no repeated clauses, every variable occurs.' },
];

export function proofmapFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof atlas', 'Two routes from Boolean logic to algebraic compression',
		'Choose a proof and a step. Each entry separates the input, the mathematical operation, and its output. This map summarizes dependencies; the linked experiments illustrate individual identities. None is a browser implementation of the full subexponential algorithm.');
	let route = OPENAI, active = 0;
	const rail = document.createElement('ol'); rail.className = 'eth-step-rail'; rail.setAttribute('aria-label', 'Proof steps');
	const panel = document.createElement('div'); panel.className = 'eth-inspector'; panel.setAttribute('aria-live', 'polite'); fig.body.append(rail, panel);
	function draw(): void {
		rail.replaceChildren();
		route.forEach((s, i) => { const li = document.createElement('li'); rail.append(li); const b = button(li, `${i + 1}. ${s.title}`, () => { active = i; update(); }); b.dataset.step = String(i); }); update();
	}
	function update(): void {
		rail.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
		const s = route[active];
		panel.innerHTML = `<span class="eth-kicker">${route === OPENAI ? 'OpenAI' : 'Anthropic'} · ${active + 1} / ${route.length}</span><h3>${s.title}</h3><div class="study-eq">${texBlock`${s.equation}`}</div><dl><dt>Input</dt><dd>${s.input}</dd><dt>Operation</dt><dd>${s.mechanism}</dd><dt>Output</dt><dd>${s.output}</dd></dl><p class="study-note">${s.location}</p><a href="${s.link}">Open the explanation →</a> · <a href="${route === OPENAI ? ETH_URL.paper : ETH_URL.anthropicPdf}" target="_blank" rel="noopener">Primary paper</a>`;
	}
	select(fig.controls, 'Proof route', ['OpenAI · deformation and interpolation', 'Anthropic · rewriting and recursion'], (i) => { route = i === 0 ? OPENAI : ANTHROPIC; active = 0; draw(); }); draw();
}

export function evidenceFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Evidence desk', 'Four different questions behind “verified”',
		'Review snapshot: 15 November 2026. A successful kernel check establishes the formal theorem relative to its axioms and checker; it does not require a second, line-by-line human proof. This page inspected statements and published receipts, but has not rerun the ETH Lean builds. That is a limit of this site’s audit, not evidence of a defect in the proofs.');
	const records = [
		{ title: 'Paper statement', status: 'Primary sources inspected', body: `Both papers state exact counting algorithms. OpenAI’s paper and Lean endpoint have different log-log factors. The table above keeps them separate. A displayed ${tex`O(\cdot)`} bound supplies no benchmark or usable crossover constant.`, url: ETH_URL.scope, label: 'Read the formalization scope' },
		{ title: 'Kernel replay', status: 'Independent reports available', body: 'Busnello reports acceptance of the pinned OpenAI challenge by Lean on October 28 and of Anthropic’s challenge by Lean and nanoda on October 30. Toledo separately reports both original proofs accepted by both kernels, with only the standard axioms. These checks verify derivations for all inputs quantified by the theorem, rather than testing a finite sample of SAT instances.', url: 'https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-kernel.json', label: 'Inspect the two-kernel replay record' },
		{ title: 'Meaning of the theorem', status: 'Formal bridges now reported', body: 'The original statements specify their own machine models and encodings. November 4–5 reports describe ported proofs and formal bridges from both labs to complexitylib’s ETH on cslib’s multitape machine, each checked in one Lean environment. The author supplies port ledgers and checker records, and discloses that the bridge author and audit operator are the same person. These are reported checks, not a replay performed by this site.', url: 'https://carlostoledo.co/reports/eth-chain.html', label: 'Read the bridge report, scope and limitations' },
		{ title: 'Human understanding', status: 'Explanations, not an extra proof axiom', body: 'O’Donnell, Sellke and Kintali have public expositions. Researchers want to understand why the algebra works, which ideas generalize, and whether the bounds can improve. This explanatory work is valuable even after a theorem is formally established. Lack of a separate human re-proof is not itself a mathematical objection to an accepted formal proof.', url: ETH_URL.expositions, label: 'Browse the community’s exposition index' },
	];
	const rail = document.createElement('div'); rail.className = 'eth-evidence-rail';
	const detail = document.createElement('div'); detail.className = 'eth-inspector'; detail.setAttribute('aria-live', 'polite'); fig.body.append(rail, detail);
	function draw(i: number): void { const r = records[i]; rail.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); detail.innerHTML = `<span class="eth-kicker">${r.status}</span><h3>${r.title}</h3><p>${r.body}</p><a href="${r.url}" target="_blank" rel="noopener">${r.label} →</a>`; }
	records.forEach((r, i) => button(rail, `${i + 1}. ${r.title}`, () => draw(i))); draw(1);
}
