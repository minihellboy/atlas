import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { footHtml, heroThumb, ladderHtml, tocHtml, trackReading, type Sections } from '../page';
import { entries } from '../../timeline/entries';
import { zeta as zetaThumb } from '../../overview/thumbs/analysis';
import { amplifierFigure, continuationFigure, mobiusFigure, stripFigure, zeroWave } from './figures';
import { technicalSections, proofMapHtml, arithmeticHtml, harmonicHtml, inductionHtml, mellinHtml, strongerHtml, frontierHtml, mountTechnical } from './technical';
import '../deep.css';
import '../study.css';
import './quasirh.css';

const BASE = import.meta.env.BASE_URL;
const COMMIT = '4eaee87548250b2682affda7d05d947c05554bae';
const GH = `https://github.com/openai/math/blob/${COMMIT}/`;
const LONG = `${GH}preprints/The-Quasi-Riemann-Hypothesis-September-30-2026/paper.pdf`;
const SHORT = `${GH}preprints/The-Quasi-Riemann-Hypothesis-October-5-2026/paper2.pdf`;
const LEAN = `${GH}lean/OAI/NumberTheory/DirichletL/Nonvanishing.lean`;
const ext = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text} ↗</a>`;
const source = (href: string, text: string) => `<p class="source-note">Read the argument · ${ext(href, text)}</p>`;
const technical = new Map(technicalSections);
const sections: Sections = [
  ['statement', 'A fixed gap from the edge'], ['proof-map', technical.get('proof-map')!],
  ['primes', 'Zeros are frequencies'], ['cancellation', 'Turn zeros into cancellation'],
  ['family', 'Why a family helps'], ['arithmetic', technical.get('arithmetic')!],
  ['amplification', 'The fraction 11/12'], ['machinery', 'Inside the difficult estimate'],
  ['harmonic', technical.get('harmonic')!], ['scale-induction', technical.get('scale-induction')!],
  ['mellin', technical.get('mellin')!], ['seven-eighths', 'What changes for 7/8'],
  ['local-to-global', technical.get('local-to-global')!], ['lean', 'Read the formal theorem'],
  ['frontier', technical.get('frontier')!], ['sources', 'Evidence & original sources'],
];
mountNav('deep', 'quasirh');
const entry = entries.find((e) => e.id === 'quasirh')!;
const app = document.getElementById('app')!;
app.classList.add('quasirh-page');
app.innerHTML = `
<div class="progress"></div>
<header class="deep-hero">
  <div>
    <p class="eyebrow"><a href="${BASE}timeline/#quasirh">Timeline 2026</a> · Deep dive · Number theory · October 2026</p>
    <h1>The quasi-Riemann hypothesis</h1>
    <p class="dek">A fixed gap from the edge of the critical strip, at every height. Follow the argument through Möbius cancellation, sixth-power amplification and cubic theta functions, then work through the analytic machinery, inspect the released Lean proof, and explore the current research frontier.</p>
    <dl class="facts">
      <dt>Theorem</dt><dd>Every nontrivial zero of ${tex`\zeta(s)`} lies in ${tex`1/8\le\operatorname{Re}s\le7/8`}; full RH remains open.</dd>
      <dt>Papers</dt><dd>${ext(LONG, 'September 30: 7/8')} · ${ext(SHORT, 'October 5: 11/12')}</dd>
      <dt>Status</dt><dd>${ladderHtml(entry)}</dd>
      <dt>Review</dt><dd>Sources and selected calculations checked November 15. No local Lean rebuild or independent certification of the full proof.</dd>
      <dt>Read</dt><dd><a href="#proof-map">Follow the proof</a> · <a href="#arithmetic">Compute the arithmetic</a> · <a href="#frontier">Research frontier</a></dd>
      <dt>Lab</dt><dd><a href="${BASE}lab/#zeta">Explore the 3D zeta surface →</a></dd>
    </dl>
  </div>
  <div class="hero-thumb" aria-label="Zeta domain coloring, zero-free bands and Hardy Z"></div>
</header>
<div class="doc">
${tocHtml(sections)}
<article>
<section id="statement">
  <h2><small>1</small>One gap. Every height.</h2>
  <p class="lead">A trillion zeros in the right place cannot tell us where the next one will be. A zero-free half-plane is a statement with no last case.</p>
  <p>For ${tex`\operatorname{Re}s>1`}, the Riemann zeta function is both a sum over integers and a product over primes:</p>
  ${texBlock`\zeta(s)=\sum_{n\ge1}n^{-s}=\prod_p(1-p^{-s})^{-1}.`}
  <p>Analytic continuation extends it to the complex plane, with a simple pole at ${tex`s=1`}. The Euler product does <em>not</em> converge everywhere after this continuation. The trivial zeros are ${tex`-2,-4,-6,\ldots`}; all other zeros lie in ${tex`0<\operatorname{Re}s<1`}. The functional equation and complex conjugation reflect a nontrivial zero ${tex`\rho`} to ${tex`1-\overline\rho`}.</p>
  <div class="aside"><b>The original September 30 theorem · Theorem 1.1</b>${texBlock`\zeta(s)\ne0\quad\text{for}\quad\operatorname{Re}s>\frac78,\qquad s\ne1.`}<p>Consequently every nontrivial zero satisfies ${tex`\frac18\le\operatorname{Re}\rho\le\frac78`}. The boundary is included in the possible-zero strip. The pole at 1 is allowed.</p></div>
  <p>Quasi-RH means that <em>some</em> fixed boundary ${tex`\theta<1`} works. It does not mean specifically ${tex`7/8`}. Both papers state something stronger in scope: the same boundary for every Dirichlet ${tex`L`}–function and every finite-order Hecke ${tex`L`}–function over ${tex`\Q(\sqrt{-3})`}. The shorter paper obtains ${tex`11/12`}. Full RH would put all the nontrivial zeros on ${tex`\operatorname{Re}s=1/2`}, and remains open.</p>
  <p>A classical zero-free region narrows as the height increases. A fixed strip does not. The theorem’s exponent is independent of the character and its conductor; that does not mean every intermediate estimate has a character-independent constant.</p>
  ${source(LONG, 'Long paper, Theorem 1.1 and pp. 4–7')}
  ${source(SHORT, 'Shorter paper, Theorem 1.1, p. 2')}
  <div id="strip-figure"></div>
</section>
${proofMapHtml}
<section id="primes">
  <h2><small>2</small>Zeros are frequencies in the primes.</h2>
  <p>Count prime powers with their logarithmic weights: ${tex`\psi(x)=\sum_{p^k\le x}\log p`}. Its main term is ${tex`x`}. In the explicit formula, a zero ${tex`\rho=\beta+i\gamma`} contributes ${tex`-x^\rho/\rho`}. Pair it with its conjugate and a real oscillation appears:</p>
  ${texBlock`-2\operatorname{Re}\frac{x^{\beta+i\gamma}}{\beta+i\gamma}=-\frac{2x^\beta}{\beta^2+\gamma^2}\bigl[\beta\cos(\gamma\log x)+\gamma\sin(\gamma\log x)\bigr].`}
  <p>The imaginary part sets the frequency on a logarithmic scale. The real part controls the size. A zero near the right edge could support a larger fluctuation relative to ${tex`x`}.</p>
  <div id="wave-figure"></div>
  <p>An off-line zero would also force its reflected pair at real part ${tex`1-\beta`}. This figure isolates one conjugate pair so that its frequency and size can be read separately.</p>
  <p>The full explicit formula involves all nontrivial zeros, a specified summation procedure, the pole, and additional elementary terms. It takes estimates on that whole expression to obtain a prime-counting error bound. The shorter paper’s Corollary 1.2 states an ${tex`x^{11/12}\log x`} error for primes in reduced arithmetic progressions, uniformly for ${tex`q\le x`}. The single wave above explains the role of an exponent; it does not prove that corollary.</p>
  ${source(SHORT, 'Shorter paper, p. 2, Corollary 1.2')}
</section>
<section id="cancellation">
  <h2><small>3</small>A zero becomes a pole of the reciprocal.</h2>
  <p>The Möbius function records prime factorization. It is zero when a square of a prime divides ${tex`n`}; otherwise it is ${tex`(-1)^r`}, where ${tex`r`} is the number of prime factors, with ${tex`\mu(1)=1`}. Expanding the reciprocal Euler product gives</p>
  ${texBlock`\frac1{\zeta(s)}=\prod_p(1-p^{-s})=\sum_{n\ge1}\frac{\mu(n)}{n^s}\qquad(\operatorname{Re}s>1).`}
  <p>Absolute convergence gives this identity to the right of 1. If positive and negative terms cancel strongly enough, the series reaches further left. Writing ${tex`M(x)=\sum_{n\le x}\mu(n)`}, partial summation initially gives</p>
  ${texBlock`\frac1{\zeta(s)}=s\int_1^\infty M(x)x^{-s-1}\,dx\qquad(\operatorname{Re}s>1).`}
  <p>If ${tex`M(x)=O(x^\alpha)`}, the integral is holomorphic for ${tex`\operatorname{Re}s>\alpha`}. A zero of zeta there would force a pole in its reciprocal, contradicting this continuation. Bounds ${tex`M(x)=O_\varepsilon(x^{1/2+\varepsilon})`} for every ${tex`\varepsilon>0`} are equivalent to RH.</p>
  <div id="mobius-figure"></div>
  <p>The tempting bound ${tex`|M(x)|\le\sqrt{x}`} for every ${tex`x`} is stronger than RH and is false: ${ext('https://www-users.cse.umn.edu/~odlyzko/doc/arch/mertens.disproof.pdf', 'Odlyzko and te Riele disproved the Mertens conjecture in 1985')}. The dashed curves are a scale comparison. The positive ${tex`\varepsilon`} loss and its implied constant matter in the statement equivalent to RH.</p>
  <details class="proof-detail"><summary>The paper’s precise version: choose a test function that sees the zero</summary><p>The short proof uses a smooth sum ${tex`A_1(D)`}, not this sharp integer cutoff. A bound ${tex`A_1(D)\ll_{\nu,W,\varepsilon}D^{11/12+\varepsilon}`} for every smooth compactly supported ${tex`W`} makes ${tex`M_W(s)=\int_0^\infty A_1(D)D^{-s-1}\,dD`} holomorphic for ${tex`\operatorname{Re}s>11/12`}. For each point in that half-plane, choose ${tex`\varepsilon`} smaller than its distance from the boundary; compact support makes the sum vanish for sufficiently small ${tex`D`}. Initially, for ${tex`\operatorname{Re}s>1`}, termwise integration gives ${tex`M_W(s)=\widehat W(s)/L_K^S(s,\nu)`}, where ${tex`\widehat W(s)=\int_0^\infty W(t)t^{s-1}\,dt`}.</p><p>If ${tex`\rho`} were a zero with ${tex`\operatorname{Re}\rho>11/12`}, choose ${tex`W(t)=t^{-\rho}\phi(t)`}, with ${tex`\phi\ge0`} smooth, nonzero and supported in ${tex`(1,2)`}. Then ${tex`\widehat W(\rho)=\int_1^2\phi(t)\,dt/t>0`}. Continuing the identity ${tex`L_K^S M_W=\widehat W`} to ${tex`\rho`} gives zero on the left and a positive number on the right. The superscript ${tex`S`} removes finitely many Euler factors; those factors are nonzero in this half-plane. The quantifier “for every smooth weight” prevents a zero from hiding behind a vanishing Mellin transform.</p></details>
  ${source(SHORT, 'Shorter paper, §3, pp. 11–12')}
</section>
<section id="family">
  <h2><small>4</small>Make one difficult sum part of a family.</h2>
  <p>The proof works in the Eisenstein integers ${tex`\mathcal O=\Z[\omega]`}, where ${tex`\omega=e^{2\pi i/3}`}. These form a triangular lattice in the complex plane. Their norm is ${tex`N(a+b\omega)=a^2-ab+b^2`}. This field contains the sixth roots of unity, so sixth-power residue characters naturally take values at the six vertices of a regular hexagon.</p>
  <div class="study-eq">${texBlock`A_u(D)=\sum_{\mathfrak n}\mu(\mathfrak n)\nu(\mathfrak n)\chi_{\mathfrak n}(u)\,W\!\left(\frac{N\mathfrak n}{D}\right).`}<p><b>Read the symbols.</b> ${tex`D`} is the size of the ideals being counted; ${tex`W`} selects a smooth window; ${tex`\nu`} is the fixed target Hecke character; ${tex`\chi_{\mathfrak n}`} is a sextic residue character. The sum omits finitely many bad primes, including those above 2 and 3 and those in the conductor. At ${tex`u=1`} we recover the target sum.</p></div>
  <p>Here ${tex`p`} is a primary generator of a prime ideal outside the excluded set. A character multiplies values when it multiplies inputs. When ${tex`p`} is coprime to ${tex`\mathfrak n`}, ${tex`\chi_{\mathfrak n}(p^6)=\chi_{\mathfrak n}(p)^6=1`}; otherwise its value is zero. Thus the rows ${tex`u=p^6`} are almost copies of ${tex`u=1`}: they lose only terms divisible by ${tex`(p)`}. If ${tex`Np\asymp Y`}, there are ${tex`O_W(D/Y)`} such terms.</p>
  ${texBlock`A_{p^6}(D)=A_1(D)+O(D/Y).`}
  <p>The extra family is useful because it comes with transformations that the isolated sum lacks. Its total squared size can be estimated using Fourier analysis and theta functions. Crucially, the family includes both ordinary rows and these highly correlated sixth-power rows.</p>
  <details class="proof-detail"><summary>Why ideals, and what does “primary” mean?</summary><p>Ideals let the sum track prime factorization in the number field. The Eisenstein integers are a Euclidean ring, so every ideal is principal. An ideal coprime to 3 has a unique generator congruent to 1 modulo 3: multiplying a generator by one of the six units selects this <em>primary</em> representative. This fixes the residue-symbol convention and counts each ideal once. The ideal Möbius function is zero on ideals divisible by a prime-ideal square and is ${tex`(-1)^r`} on products of ${tex`r`} distinct prime ideals.</p></details>
  <div class="aside">The heuristic is “many copies cannot all be large inside a small energy budget.” It is not an independence assumption. Those copies are deliberately dependent.</div>
  ${source(SHORT, 'Shorter paper, §2.2, equations (2.2)–(2.4)')}
</section>
${arithmeticHtml}
<section id="amplification">
  <h2><small>5</small>Now the fraction appears.</h2>
  <p>The main estimate of the short paper is Proposition 3.1. With ${tex`H=D^{1+\vartheta}`} and fixed ${tex`0<\vartheta\le1/10`}, it asserts</p>
  ${texBlock`\sum_{0<Nu\le H}|A_u(D)|^2\ll_{\nu,W,\vartheta,\varepsilon}D^{1+\varepsilon}H.`}
  <p>There are roughly ${tex`H`} rows, so this bounds the average square by ${tex`D^{1+\varepsilon}`} up to a constant. Among those rows sit about ${tex`H^{1/6}/\log H`} prime sixth powers. Each almost repeats our target. Keeping just these nonnegative terms in the total energy and controlling the missing multiples yields</p>
  ${texBlock`|A_1(D)|^2\ll D^{1+\varepsilon}H^{5/6}+D^2H^{-1/3}.`}
  <div id="amplifier-figure"></div>
  <p>Substitute ${tex`H=D^{1+\vartheta}`} and take square roots. The first exponent is ${tex`11/12+5\vartheta/12`}; the second is ${tex`5/6-\vartheta/6`}. For each desired positive loss, choose a sufficiently small positive ${tex`\vartheta`}. This gives ${tex`A_1(D)\ll D^{11/12+\varepsilon}`} for every ${tex`\varepsilon>0`}. The Mellin argument then excludes every zero strictly to the right of ${tex`11/12`}.</p>
  <p>We have checked this exponent calculation directly. It is the last short calculation after a much harder estimate, not a substitute for that estimate.</p>
</section>
<section id="machinery">
  <h2><small>6</small>Four changes of language.</h2>
  <p class="lead">Integers become Fourier coefficients. Sixth-order characters become quadratic ones. An estimate that was out of reach becomes accessible—but only after every extra term is accounted for.</p>
  <div class="proof-steps">
    <details class="proof-detail" open><summary><span>01</span> Poisson summation: rows become frequencies</summary><p>Expand the square of ${tex`A_u`} and apply Poisson summation in the lattice variable ${tex`u`}. Finite Fourier transforms of the residue characters produce Gauss sums. A Gauss–Jacobi identity combines the Möbius coefficient with a sextic Gauss sum to give a cubic Gauss coefficient, up to controlled phases. Shared prime factors and zero values on nonunits must be retained. <span class="step-ref">§4, Lemma 4.1 and Proposition 4.5.</span></p></details>
    <details class="proof-detail"><summary><span>02</span> Complete the coefficients into a theta function</summary><p>The cubic coefficients occur in Kubota’s cubic theta function. Its symmetry transforms the sum, but applies to a completed set of indices ${tex`nb^3`}, with ${tex`n`} squarefree—not just to ${tex`b=1`}. Including the cube factors lets the proof use this automorphic transformation. This cubic theta function is different from the Riemann–Siegel phase ${tex`\theta(t)`} used in the 3D lab. <span class="step-ref">§2.4; §6 and Appendix A.2.</span></p></details>
    <details class="proof-detail"><summary><span>03</span> Reflection leaves a quadratic character</summary><p>At the relevant primes the character powers combine as ${tex`\chi^{-1}\chi^{-2}=\chi^{-3}=\chi^3`}. Since ${tex`\chi^6=1`} on units, ${tex`\chi^3`} is quadratic. A quadratic large sieve bounds a family’s mean square with a favorable row-plus-column cost. In the schematic squarefree setting the transformed length is about ${tex`H^2/X`}, and the completed mean-square bound is ${tex`\sum_h|T_h(X)|^2\ll(HX)^\varepsilon(H+H^2/X)`}. <span class="step-ref">Equations (2.13)–(2.15); Proposition 5.2.</span></p></details>
    <details class="proof-detail"><summary><span>04</span> Remove the cubes without losing the estimate</summary><p>A small completed sum need not have a small ${tex`b=1`} part: different cube contributions could cancel. The proof uses Möbius inversion, treats short cube divisors directly, and transfers the remaining terms to smaller scales. Simply deleting the extra terms would leave a gap.</p><p>The precise mean square has a row range ${tex`H`}, column range ${tex`X`}, and auxiliary range ${tex`F`}. Put ${tex`\Sigma=XF`} and suppose ${tex`H\le\Sigma D^{-\kappa}`} for fixed ${tex`\kappa>0`}. The cube-divisor cutoff and two Poisson transforms give new parameters with ${tex`H'<D^{-2\kappa}H`} and ${tex`H'/\Sigma'\le H/\Sigma`}. Thus the hypothesis survives and the row range strictly shrinks. After finitely many steps it reaches ${tex`H\le1`}, where elementary counting suffices. The derivative order of the smooth weight can grow with that finite number of steps. <span class="step-ref">Equations (2.16)–(2.21); Lemma 5.3, Proposition 5.4 and §5.5, pp. 19–22.</span></p></details>
  </div>
  <p>Finally, the result returns from the Eisenstein field to ordinary Dirichlet functions. Up to finitely many nonvanishing Euler factors,</p>
  ${texBlock`L_K(s,\chi\circ N)=L(s,\chi)L(s,\chi\chi_{-3}).`}
  <p>If the product is nonzero, each factor is nonzero, away from possible poles. The case ${tex`s=1`} is handled separately by the usual Dirichlet nonvanishing theorem. This field extension is a tool that exposes useful symmetries; the conclusion still includes the original zeta function.</p>
  ${source(SHORT, 'Shorter paper, §§2–7 and Appendix A')}
</section>
${harmonicHtml}
${inductionHtml}
${mellinHtml}
<section id="seven-eighths">
  <h2><small>7</small>7/8 needs a different probe.</h2>
  <p>The 199-page September paper has two stages. Part I already reaches ${tex`11/12`}. Part II changes the sum being studied: it introduces selected prime factors to cancel an unwanted local Euler contribution, uses unequal averaging scales, and proves additional moment bounds. The 49-page October paper is a separate, shorter route to the weaker boundary.</p>
  <div class="study-table"><table class="history"><thead><tr><th>Proof ingredient</th><th>Long paper, Part I</th><th>Long paper, Part II</th></tr></thead><tbody><tr><td>Boundary</td><td>11/12</td><td>7/8</td></tr><tr><td>Probe</td><td>Balanced base sum</td><td>Prime-compensated sum</td></tr><tr><td>Mellin power</td><td>${tex`Z^{s-2/3}`}</td><td>${tex`Z^{s-11/16}`}</td></tr><tr><td>Row information</td><td>Large inverse polynomial</td><td>Large inverse and plain polynomials</td></tr><tr><td>Additional estimates</td><td>Sextic-sieve row count</td><td>Marked inverse second moments and plain fourth moments</td></tr></tbody></table></div>
  <p>Both stages compare two descriptions of the same normalized sum: a direct bound obtained by reflection, and a Poisson expansion containing a Mellin integral of the target reciprocal ${tex`1/L`}. If the errors have a positive power saving, that reciprocal can be continued farther left than the supposed rightmost zeros.</p>
  <details class="proof-detail"><summary>Why “the rightmost zero” is not assumed to exist</summary><p>The proof defines ${tex`\beta_*`} as the supremum of ${tex`1/2`} and the real parts of zeros across the whole primitive Hecke family. It need not be attained. If ${tex`\beta_*`} exceeds the proposed boundary, the comparison continues each reciprocal a common positive distance to the left of ${tex`\beta_*`}, contradicting the definition of the supremum. The positive exponent margins must be independent of the target character; multiplicative constants and starting scales may depend on it. This distinction is explicit in §2.</p></details>
  <p>The final exponent comparison has a particularly readable form in the Lean development. Write ${tex`S(x)`} for the reciprocal Mellin signal and ${tex`J(x)`} for its arithmetic probe. Assuming ${tex`\beta_*>7/8`}, the construction must supply uniform positive ${tex`\omega,\sigma`} with ${tex`\omega<\beta_*-7/8`} such that</p>
  ${texBlock`J(x)=O(x^{3/16+\omega}),\qquad J(x)-S(x)=O(x^{\beta_*-11/16-\sigma}).`}
  <p>The triangle inequality then bounds ${tex`S`} by the larger of those powers. Since ${tex`7/8-11/16=3/16`}, both fit strictly below ${tex`\beta_*-11/16`}:</p>
  ${texBlock`\delta=\min\{\beta_*-7/8-\omega,\,\sigma\}>0,\qquad S(x)=O(x^{\beta_*-11/16-\delta}).`}
  <div id="continuation-figure"></div>
  <p>This comparison concerns the <em>same</em> signal in both estimates. In the inspected Lean proof its numerator contains a nonvanishing Gaussian factor and a correction ${tex`H(s)`} satisfying ${tex`|H(s)-1|\le1/2`}. These conditions stop a zero of the denominator from being canceled by a numerator zero. The growth estimate gives analytic continuation to ${tex`\operatorname{Re}s>\beta_*-\delta`}, incompatible with the defining supremum.</p>
  <details class="proof-detail"><summary>A finite piece of the 7/8 proof checked exactly</summary><p>Lemma 20.2, equation (20.9), is a polynomial positivity certificate for the final endpoint exponent. With ${tex`y=1/2-x`}, ${tex`0\le y\le1/2`} and the lemma’s separate parameter ${tex`0\le\delta\le5/6`}, its decomposition contains a positive square plus nonnegative terms. We expanded both sides using exact rational arithmetic: all 12 nonzero coefficients match. The resulting bound is ${tex`-E_*\ge49/440640>1/10000`}.</p><p>This certifies that finite algebraic step and its numerical margin. The preceding moment bounds, contour estimates, and later allocation of errors are additional obligations. The ${tex`\delta`} in that lemma is not the continuation gap in the figure above.</p></details>
  <p>The mean-square inductions and uniform contour estimates are substantive parts of the proof. Our reading checks their role and selected algebraic consequences; it does not independently re-prove all of those analytic estimates. In particular, replacing sixth powers by fourth powers in the preceding illustration is <em>not</em> the paper’s ${tex`7/8`} argument.</p>
  ${source(LONG, 'Long paper, §2; §§12–20; Lemma 20.2')}
</section>
${strongerHtml}
<section id="lean">
  <h2><small>8</small>Follow the theorem, not just the filename.</h2>
  <p>The publisher supplies a Lean development for the stronger result. This is the theorem in the <em>actual solution</em>, with its proof term:</p>
  <pre><code>theorem riemannZeta_ne_zero_of_seven_eighths_lt_re
    {s : ℂ} (hs : (7 / 8 : ℝ) &lt; s.re) : riemannZeta s ≠ 0 :=
  SevenEighths.ProbeFinalAssemblyUnconditional.zeta_nonzero s hs</code></pre>
  <p><code>s : ℂ</code> means any complex input; <code>hs</code> supplies the strict real-part inequality. The expression after <code>:=</code> applies an imported theorem to that input and hypothesis. Its brevity comes from the work already proved in its dependencies. ${ext(`${LEAN}#L28`, 'Read this declaration in context')}.</p>
  <div class="lean-path"><span>${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Detector/FinalAssemblyUnconditional.lean`, 'Final assembly')}</span><span>${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Detector/FinalAssemblyCertifiedBands.lean`, 'Certified bands')}</span><span>${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Detector/FinalAssemblyChosenData.lean`, 'Chosen moment bounds')}</span><span>${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Hecke/CommonProbe.lean`, 'Common probe')}</span><span>${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Hecke/SignalIdentity.lean`, 'Analytic identity')}</span></div>
  <p>Follow those links to see how the assumptions are discharged. The final assembly instantiates the moment bounds; the chosen-data argument absorbs polynomial height losses; the common probe supplies a uniform positive gap below the zero supremum. The analytic identity excludes a zero in that gap. Finally, ${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Hecke/Dirichlet.lean`, 'the Hecke-to-Dirichlet bridge')} transfers nonvanishing through a product identity and specializes to zeta. The proof’s concluding supremum argument is readable without understanding every preceding estimate.</p>
  <div id="lean-browser"></div>
  <details class="proof-detail"><summary>Why a second file with the same theorem contains “sorry”</summary><p>The ${ext(`${GH}lean/ComparatorChallenges/QuasiRiemannHypothesis.lean`, 'comparator challenge')} declares the target proposition with an intentional <code>sorry</code> placeholder. The ${ext(`${GH}lean/ComparatorChallenges/QuasiRiemannHypothesis.json`, 'comparison configuration')} points to <code>OAI.NumberTheory.DirichletL.Nonvanishing</code> as the solution module. The challenge is a specification to compare against; its placeholder is not the proof term shown above.</p><p>The configuration permits only <code>propext</code>, <code>Quot.sound</code>, and <code>Classical.choice</code>, and sets <code>enable_nanoda</code> to <code>false</code>. These are settings for the check, not a successful check log. Reading the challenge alone, or searching for <code>sorry</code>, cannot establish whether the submitted proof passes.</p></details>
  <details class="proof-detail"><summary>Why the Lean statement has no “s ≠ 1”</summary><p>Mathlib’s <code>riemannZeta</code> is a total function: it has a defined value even at the classical pole. The ${ext(`${GH}lean/OAI/NumberTheory/DirichletL/Hecke/Dirichlet.lean#L170`, 'zeta specialization')} handles ${tex`s=1`} separately using <code>riemannZeta_one_ne_zero</code>. The pinned ${ext('https://github.com/leanprover-community/mathlib4/blob/d13f23b723b8a846827a245b89c10fc7d3f11612/Mathlib/NumberTheory/LSeries/RiemannZeta.lean', 'Mathlib definition')} explicitly documents this convention. A nonzero assigned value does not make zeta analytic at its pole. Our analytic statement therefore retains ${tex`s\ne1`}.</p></details>
  <p>The publisher’s scope document covers zeta, Dirichlet functions, and finite-order Hecke functions over ${tex`\Q(\sqrt{-3})`}. It excludes the paper’s later applications. Its Landau–Siegel statement is a uniform positive gap ${tex`1-\beta\ge c/\log q`}; it does not say that every real zero anywhere in ${tex`(0,1)`} disappears.</p>
  <div class="aside note"><b>What we actually inspected.</b> We downloaded all 2,926 files in the pinned <code>DirichletL</code> subtree—about 25 MB—and checked each against its upstream Git blob hash. The main theorem’s import graph reaches 2,924 OAI modules and 251 distinct external imports. We read the final proof chain above; a token scan of the subtree found no explicit <code>sorry</code>, <code>admit</code>, <code>axiom</code>, or <code>unsafe</code>. An import graph is not a declaration-level dependency audit. We have not compiled the development, run the comparator, inspected its compiled axiom dependencies, or independently certified every analytic estimate.</div>
  <details class="proof-detail"><summary>Reproduce the formal check: versions, prerequisites, commands</summary><p>Start from a complete <code>openai/math</code> checkout at commit <code>${COMMIT}</code>. It pins Lean <code>v4.34.1</code> and Mathlib <code>d13f23b723b8a846827a245b89c10fc7d3f11612</code>. The publisher requires <code>comparator</code>, <code>landrun</code>, and <code>lean4export</code> on your path, then gives these commands from the checkout’s <code>lean/</code> directory:</p><pre><code>lake update
lake exe cache get
lake env comparator ComparatorChallenges/QuasiRiemannHypothesis.json</code></pre><p>${ext(`${GH}lean/ComparatorChallenges/README.md`, 'Publisher’s verification instructions')} · ${ext(`${GH}lean/README.md`, 'Build notes')}. The local download in <code>research/papers/quasirh-lean/</code> includes source URLs, SHA-256 hashes, and the import graph. It is a source snapshot, not a standalone build tree: external libraries and the full checkout’s compatibility patches are still required. The listed external imports include Mathlib, Lean, PrimeNumberTheoremAnd, and RellichKondrachov. These commands have not been run for this page.</p></details>
  ${source(`${GH}lean/docs/003.md`, 'Publisher’s formalization scope and comparator links')}
</section>
${frontierHtml}
<section id="sources">
  <h2><small>9</small>The evidence, close at hand.</h2>
  <ol class="sources">
    <li>${ext(SHORT, 'The Quasi-Riemann Hypothesis')} — October 5, 2026, 49 pages. Start with §2, then §3. Boundary 11/12; written with human assistance.</li>
    <li>${ext(LONG, 'A zero-free half-plane Re s > 7/8')} — September 30, 2026, 199 pages. Overview pp. 5–7; common continuation principle §2; refined argument Part II.</li>
    <li>${ext(LEAN, 'DirichletL / Nonvanishing.lean')} — the actual solution. Follow its imports into the proof; the challenge statement is a separate file.</li>
  </ol>
  <p class="source-note">All publisher links are pinned to commit <code>${COMMIT}</code>. ${ext(`${GH}lean/ComparatorChallenges/QuasiRiemannHypothesis.json`, 'Comparator configuration')} · ${ext(`${GH}lean/ComparatorChallenges/README.md`, 'Verification instructions')} · ${ext(`${GH}lean/docs/003.md`, 'Formalization scope')}.</p>
  <p>For context, ${ext('https://www.quantamagazine.org/ai-proved-the-quasi-riemann-hypothesis-what-happens-now-20261019/', 'Quanta’s October 19 report')} distinguishes the long formalized ${tex`7/8`} result from the shorter ${tex`11/12`} argument studied by human experts. Peer review, expert understanding, a released formalization, and a locally reproduced formal check are different kinds of evidence.</p>
  <p>The plotted zeros are found numerically on the critical line. A sign change detects a zero of odd multiplicity; it cannot certify that there are no even-multiplicity or off-line zeros. A finite plot also says nothing on its own about arbitrarily large heights.</p>
</section>
</article></div>
${footHtml('quasirh')}`;
heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, zetaThumb);
stripFigure(document.getElementById('strip-figure')!);
zeroWave(document.getElementById('wave-figure')!);
mobiusFigure(document.getElementById('mobius-figure')!);
amplifierFigure(document.getElementById('amplifier-figure')!);
continuationFigure(document.getElementById('continuation-figure')!);
mountTechnical();
app.querySelectorAll('article > section > h2 > small').forEach((el, i) => { el.textContent = String(i + 1); });
app.querySelectorAll('.fig-head > b').forEach((el, i) => { el.textContent = `Figure ${i + 1}`; });
trackReading(app, sections);
