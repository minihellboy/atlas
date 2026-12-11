import { tex, texBlock } from '../../tex';
import { ETH_URL } from './sources';
const BASE = import.meta.env.BASE_URL;

export const connectionsChapter = `<section id="connections">
	<h2><small>Connections</small>What survives a change of representation?</h2>
	<p class="lead">The verification story and the algorithmic story share a question: can we change the representation while preserving the property we care about?</p>
	<h3 class="eth-subheading">1. A formal bridge resembles a verified compiler—with a cost obligation</h3>
	<p>A compiler translates a program into another language. A correctness theorem relates the observable behavior before and after translation. <a href="${ETH_URL.compcert}" target="_blank" rel="noopener">CompCert’s semantic-preservation theorem</a> is a concrete example. An ETH bridge similarly translates machines and encodings, but its conclusion also needs a quantitative time bound. Producing the right answer and preserving the required rate are separate proof obligations.</p>
	<div class="eth-contract-pair"><div><span>Semantics</span>${texBlock`\operatorname{answer}(M',\operatorname{enc}'F)=\operatorname{answer}(M,\operatorname{enc}F)`}</div><div><span>Resources</span>${texBlock`T_{M'}(F)\le\operatorname{poly}(L+T_M(F))`}</div></div>
	<p>These equations are a schematic specification, not quoted bridge theorem types. The actual C2 development proves input preparation and a controlled simulation. For a family of machines indexed by the target exponential rate, the simulation degree must be controlled across that family, as the <a href="#fig-statement">theorem reader</a> explains. CompCert itself is not used by these ETH proofs.</p>
	<h3 class="eth-subheading">2. A slower machine and a larger problem spend different resources</h3>
	<p>Write ${tex`T(n)=2^{g(n)}`}, with ${tex`g(n)=n(\log\log n)^r/\sqrt{\log n}`}. Simulating a fixed machine with a fixed polynomial overhead ${tex`T^p`} multiplies its exponent by ${tex`p`}. Reducing a size-${tex`s`} problem to ${tex`n(s)`} SAT variables substitutes a new argument into that exponent:</p>
	<div class="study-eq">${texBlock`\frac{\log_2 T_{\mathrm{transferred}}(s)}s\ \approx\ p\,\frac{g(n(s))}{s}.`}</div>
	<p>For ${tex`n(s)=s(\log s)^b`} and fixed ${tex`p`}, the right side is asymptotic to ${tex`p(\log s)^{b-1/2}(\log\log s)^r`}. Thus ${tex`b<1/2`} preserves a subexponential guarantee; ${tex`b=1/2`} already consumes it for ${tex`r=1,2`}. This diagnoses the strength of the transferred upper bound, not an impossibility result for the problem.</p>
	<div id="fig-transport"></div>
	<p>The connection explains both why a polynomial machine simulation is adequate and why a generic polynomial-time reduction is not enough. The <a href="#ntime">new Cook–Levin construction</a> matters precisely because it controls this bill. Weak ETH’s <a href="#frontier">fixed-power-saving barriers</a> tolerate different reduction losses.</p>
	<h3 class="eth-subheading">3. Counting is a partition function; sampling is conditioning</h3>
	<p>A clause indicator ${tex`\Phi_e(x)\in\{0,1\}`} acts as a local compatibility factor. The global sum</p>
	<div class="study-eq">${texBlock`Z=\sum_{x\in\{0,1\}^n}\prod_e\Phi_e(x)=\#F`}</div>
	<p>is a partition function for a system of hard constraints. If ${tex`Z>0`}, normalizing the product gives the uniform distribution on satisfying assignments. Conditional counts are marginal partition functions, so the <a href="#sampling">count-to-sample lab</a> is exact conditioning. Tensor contraction and variable elimination are different ways to organize the same sum; their order can radically change the intermediate cost.</p>
	<p>The new algorithms use exact algebraic decompositions whose intermediate terms can be signed. Those terms are not probabilities: cancellation preserves the final nonnegative count. This connects the <a href="#hermite">interpolation lab</a> and <a href="#anthropic">network rewriting</a>, without implying that every weighted partition function has the same time bound.</p>
	<h3 class="eth-subheading">4. The eight-square identity connects this page to octonions</h3>
	<p>For octonions, ${tex`N(ab)=N(a)N(b)`} says that the product of two sums of eight squares is again a sum of eight squares. The <a href="#fig-octonion">Anthropic identity lab</a> checks the specialized signed identity used to rewrite crossing consistency constraints. The same normed algebra appears in this site’s <a href="${BASE}deep/spin/#octonions">Spin(8) and triality study</a>. This is a concrete shared algebraic structure; it does not mean that triality alone proves the SAT runtime bound.</p>
	<p class="study-note">The compiler comparison and the rate-budget derivation are explanatory connections made here. The SAT constructions and their guarantees come from the linked papers and formal statements. For another direction, see how <a href="#implications">faster satisfiability algorithms can yield circuit lower bounds</a>.</p>
</section>`;
