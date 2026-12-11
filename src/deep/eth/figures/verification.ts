import { tex, texBlock } from '../../../tex';
import { button } from '../../figure';
import { select, studyFigure } from '../../study';
import { ETH_URL } from '../sources';

const link = (url: string, title: string): string => `<a href="${url}" target="_blank" rel="noopener">${title} ↗</a>`;
const BASE = import.meta.env.BASE_URL;
const SOURCE = ETH_URL.bridgeSource.replace('/tree/', '/blob/');

interface Stage { title: string; sub: string; equation: string; body: string; url: string; label: string }

export function verificationFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Verification map', 'From supplied proof to the ETH conclusion',
		'Dated evidence, not a live checker. The original releases have independent replay reports. The later bridge records describe modified proof ports checked in Lean 4.36.0-rc2, with the modifications listed. Toledo authors the bridges with AI assistance and operates the audit; this is not a second-party replication of his own bridge work. Select any stage to inspect its scope.');
	fig.body.before(fig.controls);
	let route = 0, active = 3;
	const heading = document.createElement('div'); heading.className = 'eth-chain-heading';
	const rail = document.createElement('ol'); rail.className = 'eth-chain'; rail.setAttribute('aria-label', 'Formal proof chain');
	const panel = document.createElement('div'); panel.className = 'eth-inspector'; panel.setAttribute('aria-live', 'polite');
	const receipt = document.createElement('div'); receipt.className = 'eth-chain-receipt';
	fig.body.append(heading, rail, panel, receipt);
	function stages(): Stage[] {
		const openai = route === 0;
		return [
			{ title: 'Supplied proof', sub: openai ? 'Exact count + SAT + space' : 'Main theorem + ETHIsFalse', equation: openai ? String.raw`\#F\text{ computed in }\operatorname{poly}(L)\,2^{O(n(\log\log n)^2/\sqrt{\log n})}` : String.raw`\texttt{MainResults.ethIsFalse}:\ \texttt{ETHIsFalse}`,
				body: openai ? 'Final.lean supplies the proof that the comparator matches against its challenge. The challenge’s sorry is a placeholder for the requested result; the submitted proof has to discharge that result with the permitted axioms. This endpoint already has a subexponential exponent.' : 'Solution.lean proves both the quantitative MainTheorem and ETHIsFalse, using the imported proof development. A short final proof term can depend on thousands of proved lemmas; it is not an assumption of the result.', url: openai ? ETH_URL.final : ETH_URL.anthropicSolution, label: 'Read the original proof endpoint' },
			{ title: 'Port and replay', sub: 'One Lean environment', equation: String.raw`\text{same target}\quad+\quad\text{rechecked proof}`,
				body: openai ? 'The OpenAI proof and Hawkley bridges were ported together: 3,190 of 3,210 files are byte-identical to the recorded inputs, with 20 edits listed. The record reports acceptance against OpenAI’s unchanged challenge in the newer environment. Rebuilding the whole chain removes the earlier gap between Lean versions.' : 'The Anthropic dependency closure was ported: 762 of 809 files are byte-identical, with 47 edits listed. MainResults.lean is unchanged. The record reports six accepting comparator checkers and a fresh Lean replay. Porting requires rechecking; matching theorem names alone would not establish compatibility.', url: `${SOURCE}/${openai ? 'OpenAIEth' : 'AnthropicEth'}/PORT.md`, label: 'Inspect the port ledger' },
			{ title: 'Proved bridge', sub: openai ? 'Hawkley’s links → C2' : 'C2: model + encoding', equation: String.raw`\texttt{MainResults.ETHIsFalse}\ \Longrightarrow\ \neg\mathrm{ETH}_{\mathrm{cslib}}`,
				body: (openai ? 'Hawkley’s links first derive Anthropic’s ETHIsFalse from OpenAI’s proof. ' : '') + 'The C2 bridge then supplies a machine simulation and input conversion to the shared binary multitape model. It handles arbitrary variable labels and repeated input, and charges polynomial input overhead. These steps are theorems in the composed chain, rather than an informal appeal to model equivalence.', url: `${SOURCE}/EthBridge/${openai ? 'OpenAIChain' : 'AnthropicChain'}.lean`, label: 'Read the composed Lean theorem' },
			{ title: 'ETH is false', sub: 'Shared formal target', equation: String.raw`\begin{gathered}\forall\delta>0\ \exists M_\delta,c,e\ \forall F:\\ T_{M_\delta}(F)\le c\,2^{\delta n}(L+1)^e+c\end{gathered}`,
				body: 'In this reading, F ranges over 3-CNF formulas, n counts distinct occurring variables, L is the binary input length, and Mδ correctly decides satisfiability. The machine and constants may depend on δ but are fixed before F. This is the negation of the positive-rate ETH definition. The original quantitative algorithms give more than this endpoint alone states.', url: `${SOURCE}/EthBridge/Anthropic.lean`, label: 'Inspect the bridge’s target and definitions' },
		];
	}
	function update(): void {
		const s = stages()[active];
		rail.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
		panel.innerHTML = `<span class="eth-kicker">${route === 0 ? 'OpenAI' : 'Anthropic'} · stage ${active + 1} of 4</span><h3>${s.title}</h3><div class="study-eq">${texBlock`${s.equation}`}</div><p>${s.body}</p>${link(s.url, s.label)}`;
	}
	function draw(): void {
		const openai = route === 0;
		heading.innerHTML = `<p class="eth-kicker">${openai ? '5' : '4'} November 2026 · published replay record</p><p>Different proof routes. <em>The same ETH definition.</em></p>`;
		rail.replaceChildren();
		stages().forEach((s, i) => {
			const li = document.createElement('li'); rail.append(li);
			const b = button(li, '', () => { active = i; update(); }); b.dataset.stage = String(i);
			b.innerHTML = `<span class="eth-stage-number">0${i + 1}</span><strong>${s.title}</strong><small>${s.sub}</small>`;
		});
		receipt.innerHTML = `<div><span>Reported acceptance</span><strong>${openai ? '4 named configurations' : '6 comparator checkers'}</strong></div><div><span>Permitted axioms</span><strong>propext · choice · quotient soundness</strong></div><p>${openai ? 'The shipped OpenAI-chain checkers hit stack or fuel limits in some configurations. The four named reruns accepted; a resource stop is not a proof rejection.' : 'The Anthropic-chain record also reports nanoda acceptance and fresh replay. Checker counts describe configurations, not votes or a numerical confidence score.'}</p><p>${link(openai ? ETH_URL.openaiChain : ETH_URL.anthropicChain, 'Full replay record')} · <a href="${BASE}research/eth/${openai ? 'openai' : 'anthropic'}-chain-report.json" download>Saved report snapshot ↓</a></p>`;
		update();
	}
	select(fig.controls, 'Proof chain', ['OpenAI → Hawkley → C2 → ETH', 'Anthropic → C2 → ETH'], i => { route = i; draw(); });
	draw();
}

export function statementFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Theorem reader', 'Small changes in a statement change what is proved',
		'These comparisons explain statement review; they are not allegations of defects in the ETH proofs. A kernel checks every inference for the stated proposition. Reading the definitions identifies which mathematical proposition that is. The later bridges formalize the model and encoding conversions discussed here.');
	const entries = [
		{ tab: 'Quantifiers', heading: 'Choose the machine before seeing the formula', left: String.raw`\exists M\ \forall F`, right: String.raw`\forall F\ \exists M_F`, leftLabel: 'An algorithm for the problem', rightLabel: 'A separate machine for each input',
			body: 'The left order requires one finite program that works for every allowed formula. The right order could choose a machine that simply prints the answer to that one formula. Both are meaningful logical statements; only the left establishes a general algorithm. The actual quantitative theorems choose their machine before the input.', detail: `The shared ETH endpoint has ${tex`\forall\delta>0\ \exists M_\delta\ \forall F`}. A rate may select a machine; an input may not. OpenAI’s fixed-width quantitative theorem further gives one machine with a subexponential rate function.` },
		{ tab: 'Input size', heading: 'Three variables can have very large names', left: String.raw`F=(x_2\lor\neg x_{10^6}\lor x_7)`, right: String.raw`n=3,\qquad L=|\operatorname{encCNF}(F)|`, leftLabel: 'Logical input', rightLabel: 'Two different size measures',
			body: 'The largest variable label is not the number of variables. Repeating this clause many times changes the input length without changing satisfiability or the three occurring variables. A bound polynomial in L can pay to read, relabel and deduplicate the input; a bound only in n cannot ignore an arbitrarily long input.', detail: 'The bridge’s target allows arbitrary labels and repeated clauses or literals. Its input conversion connects that representation to the normalized input of the original proof, with its cost included.' },
		{ tab: 'Machine cost', heading: 'A simulation must preserve the rate quantifiers', left: String.raw`T(n)=2^{\eta n}`, right: String.raw`T(n)^p=2^{p\eta n}`, leftLabel: 'Source machine', rightLabel: 'A degree-p simulation',
			body: 'If p is fixed, choose η = δ/p to meet any target rate δ. If all you know is that each machine has some polynomial simulation, and its degree may grow as η shrinks, this argument needs more work: p(η)η need not tend to zero. The dependence matters when the source machine is itself chosen as a function of the rate.', detail: 'The bridge development controls the simulation overhead uniformly in the source machine’s rate choice. For a single fixed machine with a 2^{o(n)} bound, any fixed polynomial time overhead still preserves subexponential time.' },
		{ tab: 'Proof vs tests', heading: 'A proof covers the quantified inputs', left: String.raw`\forall F:\ \operatorname{output}(M,F)=\#F`, right: String.raw`\forall F\in\mathcal S:\ \operatorname{output}(M,F)=\#F`, leftLabel: 'Universal theorem', rightLabel: 'A finite test collection S',
			body: 'Lean checks a proof term that establishes the universal proposition. It does not enumerate a few formulas and extrapolate. Our SAT bench and finite identity labs are experiments; the supplied Lean derivations are mathematical proofs. Independent kernels check the same formal derivation using separately implemented verification code.', detail: 'Axioms still belong to the statement’s foundation. The cited records report only propext, Classical.choice and Quot.sound, not sorryAx or an assumption that ETH is false. Human re-proof is not an additional axiom.' },
	];
	const rail = document.createElement('div'); rail.className = 'eth-evidence-rail'; rail.setAttribute('aria-label', 'Theorem reading topics');
	const panel = document.createElement('div'); panel.className = 'eth-statement-panel'; panel.setAttribute('aria-live', 'polite'); fig.body.append(rail, panel);
	function draw(i: number): void {
		const e = entries[i]; rail.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
		panel.innerHTML = `<h3>${e.heading}</h3><div class="eth-contract-pair"><div><span>${e.leftLabel}</span>${texBlock`${e.left}`}</div><div><span>${e.rightLabel}</span>${texBlock`${e.right}`}</div></div><p>${e.body}</p><p class="study-note">${e.detail}</p><p>${link(i === 3 ? ETH_URL.leanReference : ETH_URL.bridgeSource, i === 3 ? 'Lean’s account of proof terms' : 'Read the formal bridge development')}</p>`;
	}
	entries.forEach((e, i) => button(rail, e.tab, () => draw(i))); draw(0);
}
