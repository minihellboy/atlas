import { tex, texBlock } from '../../tex';
import { figure } from '../figure';
import type { Sections } from '../page';
import lean from './lean-sources.json';
import { latticeWorkbench, characterWorkbench, familyWorkbench, poissonWorkbench, cubesWorkbench, quadraticWorkbench, recursionWorkbench, mellinWorkbench, compensationWorkbench, witnessesWorkbench, certificateWorkbench, densityWorkbench, notationHtml } from './workbenches';

const commit = '4eaee87548250b2682affda7d05d947c05554bae';
const root = `https://raw.githubusercontent.com/openai/math/${commit}/preprints/`;
const short = `${root}The-Quasi-Riemann-Hypothesis-October-5-2026/paper2.pdf`;
const long = `${root}The-Quasi-Riemann-Hypothesis-September-30-2026/paper.pdf`;
const link = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
const ref = (which: 'short' | 'long', page: number, label: string) => `<p class="source-note">${link(`${which === 'short' ? short : long}#page=${page}`, `${which === 'short' ? 'October paper' : 'September paper'} · ${label}`)}</p>`;
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const section = (id: string, title: string, body: string) => `<section id="${id}"><h2><small></small>${title}</h2>${body}</section>`;

export const technicalSections: Sections = [
  ['proof-map', 'The proof dependency map'], ['arithmetic', 'Eisenstein arithmetic in motion'],
  ['harmonic', 'Fourier analysis & completion'], ['scale-induction', 'A terminating scale induction'],
  ['mellin', 'The analytic continuation workbench'], ['local-to-global', 'Inside the stronger argument'],
  ['frontier', 'Research beyond the proof'],
];

export const proofMapHtml = section('proof-map', 'Read the proof as a dependency structure.', `
<p class="lead">The endpoint fraction is short arithmetic. The work lies in constructing an estimate strong enough, with the right uniformity, to make that arithmetic legal.</p>
<p>Choose a route, then inspect each node’s input, output and remaining obligation. The arrows express the exposition’s logical dependencies. They are not a generated graph of Lean proof terms. On narrow screens, scroll wide diagrams sideways to keep the labels readable. The two papers take different routes; the formal development has its own organization.</p>
<div id="proof-map-workbench"></div>
${notationHtml}
<div class="aside"><b>Three levels of evidence.</b> The ideal arithmetic and finite convolution identities below are directly computable. The analytic estimates quantify over unbounded scales and whole families. A successful kernel check would verify a formal proof term against its definitions and axioms. Each level answers a different question.</div>`);

export const arithmeticHtml = section('arithmetic', 'The arithmetic is visible before it is asymptotic.', `
<h3>The triangular lattice and its ideal classes</h3>
<p>Write an Eisenstein integer as ${tex`a+b\omega`}. Multiplication uses ${tex`\omega^2=-1-\omega`}; conjugation sends it to ${tex`(a-b)-b\omega`}. The six units rotate a generator through the same principal ideal. Coprimality to 3 permits the unique representative ${tex`a\equiv1,\ b\equiv0\pmod3`}.</p>
${texBlock`(a+b\omega)(c+d\omega)=(ac-bd)+(ad+bc-bd)\omega.`}
<div id="lattice-workbench"></div>
<p>Rational primes behave differently here: 3 ramifies, primes ${tex`p\equiv1\pmod3`} split into two prime ideals of norm ${tex`p`}, and primes ${tex`p\equiv2\pmod3`} remain prime with ideal norm ${tex`p^2`}. For example, the two primary primes of norm 7 are ${tex`1+3\omega`} and ${tex`-2-3\omega`}; the primary generator above 5 is ${tex`-5`}, of norm 25. Counting rational primes alone would count the wrong family.</p>
${ref('short', 4, '§2.1–2.2, conventions and family')}
<h3>One local character, completely explicit</h3>
<p>For a prime ideal ${tex`\mathfrak p`} away from 2 and 3, its residue field has ${tex`Q=N\mathfrak p`} elements. The sextic symbol is the unique sixth root of unity congruent to ${tex`u^{(Q-1)/6}`} modulo ${tex`\mathfrak p`}, with value zero when ${tex`u\in\mathfrak p`}. At ${tex`\pi=1+3\omega`}, reduction sends ${tex`\omega\mapsto2`} in ${tex`\mathbf F_7`}; the root ${tex`1+\omega`} maps to 3.</p>
${texBlock`3^k\bmod7:\quad1,3,2,6,4,5;\qquad\chi_\pi(3^k)=e^{\pi i k/3}.`}
<div id="character-workbench"></div>
<details class="proof-detail"><summary>Why does the Gauss sum have size √p?</summary><p>Let ${tex`\chi`} be nontrivial and ${tex`a\ne0`}. Expanding the square, substituting ${tex`x=ty`}, and using additive orthogonality gives</p>${texBlock`|\tau_a|^2=\sum_{t\ne0}\chi(t)\sum_{y\ne0}e_p(ay(t-1))=(p-1)-\sum_{t\ne1}\chi(t)=p.`}<p>This identity uses every residue class. A truncated character sum has no such automatic square-root formula. In the paper the exact phases and common-divisor factors of Gauss sums must also be tracked; knowing only their magnitudes loses essential information.</p></details>
${ref('long', 11, '§4.1; Lemma 4.2, local Gauss identities')}
<h3>The family is a real computation</h3>
<p>Here the target character is trivial and the smooth window is ${tex`W(t)=\exp(4-1/((t-1)(2-t)))`} for ${tex`1<t<2`}, extended by zero. Enumerate primary ideals, factor them, discard prime-square divisibility, and multiply their local sextic symbols. This is the actual finite sum ${tex`A_u(D)`} for these choices.</p>
<div id="family-workbench"></div>
<p>At each prime sixth power the identity is sharper than a heuristic:</p>
${texBlock`A_1(D)-A_{p^6}(D)=\sum_{p\mid\mathfrak n}\mu(\mathfrak n)\,W(N\mathfrak n/D).`}
<p>The omitted terms explain the copy error. They can have either sign. To turn this finite identity into ${tex`O(D/Np)`}, one needs a uniform count of divisible ideals in the smooth support. To turn many copies into a saving, one needs the full mean square over ${tex`0<Nu\le H`}, not a selected sample of rows.</p>
${ref('short', 5, 'equations (2.2)–(2.5); Proposition 3.1')}`);

export const harmonicHtml = section('harmonic', 'Fourier duality, then the right completion.', `
<h3>Poisson summation has a scale and a covolume</h3>
<p>For ${tex`\Lambda=\mathbf Z[\omega]\subset\mathbf R^2`} and Fourier convention ${tex`\widehat f(\xi)=\int f(x)e^{-2\pi i x\cdot\xi}\,dx`}, the dual basis is ${tex`(1,1/\sqrt3),(0,2/\sqrt3)`}. The covolume is ${tex`\sqrt3/2`}. A Gaussian gives an exact model of the exchange:</p>
${texBlock`\sum_{v\in\Lambda}e^{-\pi t|v|^2}=\frac{2}{\sqrt3\,t}\sum_{\xi\in\Lambda^*}e^{-\pi|\xi|^2/t}.`}
<div id="poisson-workbench"></div>
<p>The paper applies Poisson summation to character-twisted, smooth lattice sums. Residue classes introduce finite Fourier transforms—the Gauss sums above. Conductor factors, additive phases and the zero frequency remain part of the transformed expression. The Gaussian experiment explains dual scales; it does not provide the required cubic-theta transformation.</p>
${ref('short', 12, '§4, Poisson reduction and common divisors')}
<h3>Why completing a theta coefficient is reversible, but not free</h3>
<p>The automorphic symmetry belongs to the completed sum, which includes indices ${tex`nb^3`}. Write ${tex`P_h(X)=X^{-1/2}B_h(X)`}. The outline’s completion and inversion have the shape</p>
${texBlock`T_h(X)=\sum_b\frac{w_h(b)}{Nb}P_h\!\left(\frac{X}{(Nb)^3}\right),\qquad P_h(X)=\sum_d\frac{\mu(d)w_h(d)}{Nd}T_h\!\left(\frac{X}{(Nd)^3}\right).`}
<div id="cubes-workbench"></div>
<details class="proof-detail"><summary>Derive the inverse by collecting a single divisor</summary><p>Substitute the first sum into the second. For ${tex`c=db`}, multiplicativity gives the coefficient</p>${texBlock`\frac{w_h(c)}{Nc}\sum_{d\mid c}\mu(d)=\begin{cases}1&c=1,\\0&c\ne1.\end{cases}`}
<p>The finite model makes this cancellation literal. In the analytic argument, one also has to justify rearrangement, retain the coprimality masks, and control every remaining scale. Bounding ${tex`T_h`} and deleting all ${tex`b\ne1`} terms does not perform this inversion.</p></details>
${ref('short', 8, '(2.16)–(2.18); §5.2, equation (5.8)')}
<h3>The useful character is quadratic after reflection</h3>
${texBlock`\chi^{-1}\chi^{-2}=\chi^{-3}=\chi^3,\qquad (\chi^3)^2=1\quad\text{on units}.`}
<p>The theta reflection contributes one factor, the original twist another. Their product is quadratic. This lets the proof invoke a stronger large-sieve estimate. In operator language, if ${tex`C_{h,n}=\chi_h(n)`}, the problem is to control ${tex`\|C\|_{\mathrm{op}}^2`} uniformly for all coefficient vectors, rather than merely one convenient sum.</p>
<div id="quadratic-workbench"></div>
<p>For the schematic squarefree family, the transformed length is ${tex`H^2/X`}; the quadratic large sieve gives the row-plus-column scale ${tex`(HX)^\varepsilon(H+H^2/X)`}. The completed estimate is Proposition 5.2. The precise proof additionally tracks fixed ray classes and shared divisors. The phase identity above does not supply those estimates by itself.</p>
${ref('short', 19, 'Proposition 5.2; §6, especially (6.5)')}`);

export const inductionHtml = section('scale-induction', 'A recursion needs an invariant and a base case.', `
<p>Let ${tex`E(H,X,F)`} denote the three-parameter family mean square in the paper. Its induction region is ${tex`H\le XF D^{-\kappa}`}, with fixed positive ${tex`\kappa`}. The auxiliary variable ${tex`F`} records arithmetic information introduced by common divisors; suppressing it conceals the invariant.</p>
${texBlock`H_c^3=\min\{X,X^2/H^2\},\quad L=X/(Nb)^3,\quad H'\le\frac{HL}{\Sigma F},\quad\frac{H'}{\Sigma'}\le\frac H\Sigma,\quad\Sigma'\le L,\quad\Sigma=XF.`}
<div id="recursion-workbench"></div>
<p>For a nonempty tail with ${tex`Nb>H_c`}, the transfer implies ${tex`H'<H(H/\Sigma)^2\le D^{-2\kappa}H`}. Small cube divisors use the completed estimate directly. Large cube divisors reduce the row range while preserving admissibility. The base range ${tex`H\le1`} is controlled by counting.</p>
<details class="proof-detail"><summary>Where the quantifiers matter</summary><p>Fix the desired final loss, then choose a positive induction margin and a finite number of scale bands. Smooth support intervals and derivative requirements must survive every transfer. The proof may ask for a larger, but still finite, derivative order after more stages. One cannot put ${tex`\kappa=0`} in the argument: the strict contraction disappears. Likewise, constants can deteriorate as the extra averaging exponent ${tex`\vartheta`} tends to zero.</p><p>The short proof formulates induction on bands ${tex`H\le D^{j\kappa}`}. The figure shows the consequence of the stronger decrement ${tex`2\kappa`} for one branch. It does not replace the paper’s bookkeeping of all branches and analytic errors.</p></details>
${ref('short', 19, 'Lemma 5.3, Proposition 5.4 and §5.5, pp. 19–22')}`);

export const mellinHtml = section('mellin', 'The zero is excluded by an analytic identity.', `
<p>Suppose the family argument gives ${tex`A_1(D)\ll_{\nu,W,\varepsilon}D^{\alpha+\varepsilon}`} for every smooth compactly supported weight and every positive ${tex`\varepsilon`}, with ${tex`\alpha=11/12`}. The transform</p>
${texBlock`M_W(s)=\int_0^\infty A_1(D)D^{-s}\,\frac{dD}{D}`}
<p>is holomorphic on ${tex`\operatorname{Re}s>\alpha`}. On each compact subset choose ${tex`\varepsilon`} smaller than its distance to the boundary. The resulting integrable majorant also controls derivatives, since powers of ${tex`\log D`} cost arbitrarily small powers of ${tex`D`}. At the lower endpoint the sum vanishes for sufficiently small ${tex`D`}.</p>
<div class="study-eq">${texBlock`\operatorname{Re}s>1:\quad M_W(s)=\widehat W(s)\sum_{\mathfrak n}\frac{\mu(\mathfrak n)\nu(\mathfrak n)}{(N\mathfrak n)^s}=\frac{\widehat W(s)}{L_K^S(s,\nu)}.`}<p>Absolute convergence justifies interchange in the initial half-plane. The identity theorem then continues ${tex`L_K^S M_W=\widehat W`}; it does not assume the reciprocal is already regular at a proposed zero.</p></div>
<div id="mellin-workbench"></div>
<p>If ${tex`L_K^S(\rho,\nu)=0`}, take ${tex`W_\rho(t)=t^{-\rho}\phi(t)`}. This depends on the proposed zero, which is allowed by the “every weight” hypothesis. Then ${tex`\widehat W_\rho(\rho)>0`}. The continued identity forces it to equal zero. The argument also excludes zeros of higher multiplicity, because it never depends on a sign change. For a principal character, the identity is continued meromorphically across the allowed pole at 1; the proposed zero is a regular point of ${tex`L_K^S`}.</p>
<details class="proof-detail"><summary>A contour shift is not the justification here</summary><p>Merely shifting a contour for ${tex`1/L`} across an unknown region would beg the question: zeros of ${tex`L`} are precisely its possible poles. This argument first constructs a holomorphic function from a convergent integral and then identifies it in a region where the series is valid. The long paper’s common-signal principle uses Fourier inversion on a safe vertical line and an analogous analytic-identity argument. In both routes, nonvanishing of the numerator is an explicit obligation.</p></details>
${ref('short', 11, '§3, final Mellin contradiction, pp. 11–12')}
${ref('long', 8, 'Proposition 2.1, common continuation principle')}`);

export const strongerHtml = section('local-to-global', 'The stronger probe has local and global constraints.', `
<h3>Prime compensation removes a leading term</h3>
<p>At a selected prime of norm ${tex`Q`}, the physical probe is modified by a two-term operator:</p>
${texBlock`\overline{\eta(p)}\,I_{\eta;p}(X,Y,ZQ)-Q^{-3/2}I_\eta(X/Q,Y/Q,Z).`}
<p>The first term restricts the completed index to multiples of the prime. The selected prime slots have disjoint supports, and rescaling one slot must preserve the original sizes of the others. In an unramified row put ${tex`v=\chi_p(u)\ne0`} and ${tex`W=vQ^{-w}`}. A key local cancellation is</p>
${texBlock`-v^{-1}+(v^{-1}-Q^{-w})+(v^{-1}-Q^{-w})\frac{W}{1-W}=0.`}
<div id="compensation-workbench"></div>
<details class="proof-detail"><summary>The full correction still has an error—and a quotient to remove</summary><p>Set ${tex`V=Q^{-6z}`}, ${tex`D=\eta(p)\overline v Q^{-s}`} and ${tex`P=(1-V)^{-1}+W/(1-W)+P^*`}. The raw multiplier is ${tex`B=\overline{\eta(p)}Q^sP^*/P-Q^{-w}`}. Define ${tex`H=P(1-V)(1-W)/(1-D)`} and ${tex`E=P^*+D`}. The proof uses a quotient-free expression ${tex`G=HB`} where the quotient is defined and continues ${tex`G`} itself:</p>
${texBlock`G=\frac{(\overline{\eta(p)}Q^s-Q^{-w})(1-V)(1-W)P^*-Q^{-w}(1-VW)}{1-D}.`}
${texBlock`G+\overline vH=\frac{(1-V)(1-W)}{1-D}\left[(\overline v-Q^{-w})\left(\frac V{1-V}-D\right)+(\overline{\eta(p)}Q^s+\overline v-Q^{-w})E\right].`}
<p>Thus one may not divide globally by a possibly vanishing correction ${tex`H`}. In the algebraic specialization ${tex`Q=25,\ v=\eta(p)=1,\ s=w=z=1`}, the local formula gives ${tex`B\approx-1.0383361063`} and ${tex`G+H\approx-0.0383999998`}. The entire factor is not exactly its leading term. Proposition 16.1 controls the residual uniformly; rows with ${tex`p\mid u`} require separate zero masks and valuation cases.</p></details>
${ref('long', 86, '(12.5), prime-slot operator')}${ref('long', 108, '§16.1, (16.1)–(16.8); residual estimate')}
<h3>One character and one height must produce both witnesses</h3>
<p>Zero detection supplies a large inverse polynomial and a large plain polynomial at the same character and twist height. Their smooth ideal sums have different coefficients: the inverse one includes ${tex`\mu(\mathfrak n)`}; the plain one does not. The second-moment budget for the inverse witness and fourth-moment budget for the plain witness restrict the same set of rows.</p>
<div id="witnesses-workbench"></div>
<details class="proof-detail"><summary>The actual moment capacities and row-count exponents</summary><p>Suppressing arbitrarily small losses, the detector gives ${tex`|M_r|^2\gtrsim U^{\delta r}`} and ${tex`|S_m|^2\gtrsim U^{\delta m}`}, with ${tex`r\le t,\ r+m\ge t,\ 0\le m\le1/2,\ 1\le t\le3/2`}. Selected prime slots of total length exponent ${tex`z`} contribute squared amplitude ${tex`U^{2qz}`}, where ${tex`0\le q\le\delta/2`}.</p>
<div class="study-table"><table class="history"><thead><tr><th>Moment input</th><th>Admissible scales</th><th>Row-count exponent</th></tr></thead><tbody><tr><td>Inverse second moment, §17</td><td>${tex`r+2z<1,\quad2r+8z<3`}, with fixed positive margins</td><td>${tex`1-\delta r-2qz`}</td></tr><tr><td>Plain fourth moment, §18</td><td>${tex`2m+6\kappa z\le1`}, ${tex`\kappa=2\beta_*-1`}</td><td>${tex`1-2\delta m-2qz`}</td></tr></tbody></table></div>
<p>The plain exponent contains ${tex`2\delta m`} because its denominator is ${tex`|S_m|^4`}. Slot coefficients, disjointness, individual shortness, and exclusions of a fixed exceptional family are additional hypotheses. Capacities are constrained by all inequalities, not just an attractive endpoint. In the short inverse range ${tex`1/2\le r<1`}, the supremal inverse capacity is ${tex`(1-r)/2`}; use a strict decrement. The plain capacity is ${tex`(1-2m)/(6\kappa)`}. Zero-capacity cases use separate unmarked estimates.</p>
<p>For example, ${tex`\delta=1/2,\ q/\delta=1/4,\ \beta_*=7/8+1/100,\ r=359/455,\ m=187/455`} give limiting row exponents about 0.579121 and 0.579378. A strictly admissible inverse choice is slightly weaker. The difference records the genuine dependence on ${tex`\kappa`}; it must not be erased before the final error allocation.</p></details>
${ref('long', 59, 'Proposition 8.3; Lemmas 17.1 and 18.1; Proposition 19.2')}
<h3>The final margin has an algebraic certificate</h3>
<p>The endpoint compares two row-count branches. With ${tex`\alpha=5/6`}, define ${tex`D_x=3-17x/9`}, ${tex`P_x=(2-8x/9)(1-x)`} and ${tex`J=(\alpha-\delta)D_x+\delta P_x`}. The increasing branch ${tex`L(t)=1-\delta+(\alpha-\delta)(t-1)`} meets the decreasing branch ${tex`R_{\rm short}(t)=1-\delta+\delta P_x(3/2-t)/D_x`} at</p>
${texBlock`t_*=1+\frac{\delta P_x}{2J},\quad R_*=1-\delta+\frac{(5/6-\delta)\delta P_x}{2J},\quad E_*=-\frac1{48}+\frac{2\delta}3+\frac{x\delta}6-\frac{13}{16}(1-R_*).`}
<div id="certificate-workbench"></div>
<details class="proof-detail"><summary>Read the positivity certificate term by term</summary><p>On ${tex`0\le x\le1/2,\ 0\le\delta\le5/6`}, put ${tex`y=1/2-x`} and ${tex`v=51+41y`}. Equation (20.9) states</p>
${texBlock`10368vJ(-E_*)=(3+5y)\bigl[(4v\delta-79)^2+49\bigr]+4y\left[4v\delta\bigl((1+3y)(15+32y)\delta+9-13y\bigr)+265+3485y\right].`}
<p>The first block is strictly positive. Every factor in the second is nonnegative: in particular ${tex`9-13y\ge5/2`}. Since ${tex`v\le17(3+5y)`} and ${tex`0<J\le5/2`}, division yields ${tex`-E_*\ge49/440640>1/10000`}. The repository checks all polynomial coefficients with exact rational arithmetic. The heatmap cannot establish this continuous-domain claim.</p><p>${tex`R_*`} is the ideal baseline. The actual row count has an additional ${tex`(\beta_*-7/8)/4`} and small losses. Proposition 20.3 chooses the uniform margins before target-dependent heights and thresholds. This is where the finite algebraic margin must pay for the analytic errors.</p></details>
${ref('long', 192, 'Lemma 20.2, (20.8)–(20.9); Proposition 20.3')}`);

export const frontierHtml = section('frontier', 'Questions at the current research frontier.', `
<p class="lead">The next questions concern more than moving a vertical line: how large values concentrate, which arithmetic families carry coherent phases, and which parts of an analytic argument can be certified.</p>
<p class="source-note">Selected primary-source snapshot · checked 15 November 2026. Publication and preprint status are stated separately. This is not an exhaustive ranking of the strongest known estimates.</p>
<h3>Large values and zero density</h3>
<p>Guth and Maynard’s <em>New large value estimates for Dirichlet polynomials</em> appeared online in <em>Annals of Mathematics</em> in March 2026. Its Theorem 1.2 bounds ${tex`N(\sigma,T)`}, the number of zeta zeros with ${tex`\operatorname{Re}\rho\ge\sigma,\ |\operatorname{Im}\rho|\le T`}, by</p>
${texBlock`N(\sigma,T)\le T^{15(1-\sigma)/(3+5\sigma)+o(1)}.`}
<div id="density-workbench"></div>
<p><b>Research connection.</b> Large-value estimates constrain how often a Dirichlet polynomial can be unusually large. They feed zero detectors and estimates for primes in short intervals. The often-quoted exponent ${tex`13/25`} in this work describes a particular large-value count, not ${tex`N(3/4,T)`}; the latter exponent here is ${tex`5/9`}.</p>
<p class="source-note">${link('https://annals.math.princeton.edu/2026/203-2/p06', 'Published article')} · ${link('https://arxiv.org/html/2405.20552v2#S1', 'Primary text, Theorems 1.1–1.2')}</p>
<h3>Higher-order characters are not perfectly orthogonal</h3>
<p>De Faveri–Dunn–Hoffstein’s July 2026 preprint proves lower bounds for cubic and quartic large sieves. At balanced scales, coherent directions produce sizes at least ${tex`X^{4/3-\varepsilon}`} and ${tex`X^{5/4-\varepsilon}`}, respectively. A generic ${tex`X^{1+\varepsilon}`} orthogonality heuristic fails.</p>
<p>De Faveri’s October 2026 preprint supplies an upper bound over a fixed number field ${tex`K\supset\mathbf Q(\zeta_n)`}, containing the ${tex`n`}th roots of unity. For the paper’s constructed Hecke family on ${tex`n`}th-power-free ideals coprime to a fixed bad-prime set ${tex`S`}, ${tex`\Theta_n`} is the squared operator norm. With this data fixed and ${tex`n\ge3`}, it gives</p>
${texBlock`\Theta_n(A,B)\ll_\varepsilon(AB)^\varepsilon\left(A+B+A^{1-1/n}B^{2/n}+A^{2/n}B^{1-1/n}\right).`}
<p><b>Research connection.</b> The cubic and quartic exponents match the corresponding lower bounds. The quasi-RH proof must exploit its particular Möbius weights and transformed structure. A useful further question is how these coherent terms interact with conductor-ordered moments, particularly beyond order three.</p>
<p class="source-note">${link('https://arxiv.org/html/2607.07911v2#S1.SS1', 'July lower bounds, Theorems 1.1–1.2')} · ${link('https://arxiv.org/html/2610.04045v1#S1.SS1', 'October upper bound, Theorem 1.1')}</p>
<h3>Change the field, change the mechanism</h3>
<p>Xin Hang Ji’s November 12, 2026 preprint claims a zero-free region ${tex`\operatorname{Re}s>599/600`} for ${tex`\zeta_{\mathbf Q(i)}`}, and consequently for ${tex`\zeta`}, away from the pole. It uses quartic Gauss sums over Gaussian integers, two Poisson transformations, and a quartic Kubota functional equation. This threshold is weaker than ${tex`7/8`}; the interest is a different route and the narrower target of one fixed Dedekind zeta function.</p>
<p><b>Research question.</b> Which steps require cubic theta coefficients, and which express a reusable principle about reciprocal signals and reflected averages? Treat this very recent preprint as a claim to study: its complete proof has not been independently checked for this page.</p>
<p class="source-note">${link('https://arxiv.org/html/2611.16665v1#S1', 'November 12 preprint, Theorem 1.1 and proof outline')}</p>
<h3>Finite-height certification and unbounded theorems</h3>
<p>Loeffler–Stoll’s 2025 formalization develops zeta and Dirichlet ${tex`L`}–function foundations in Lean. Mercuri–Mehta’s November 10, 2026 <code>v1-1e8</code> release reports kernel certification of RH up to ${tex`T=100{,}000{,}300`}. Its architecture combines certified sign changes with Turing’s method to establish completeness below a cutoff.</p>
<p>A finite-height certificate and a fixed zero-free strip make different assertions: one locates every zero in a bounded region exactly on the line; the other constrains all heights to a wider strip. Both are stronger evidence than plotting sampled zeros. We have not rebuilt that release. Its trust-model documentation distinguishes kernel checking, native computation, retained proof artifacts, and comparator limitations.</p>
<p class="source-note">${link('https://afm.episciences.org/15954', 'Loeffler–Stoll, published 2025')} · ${link('https://github.com/smmercuri/zeta/releases/tag/v1-1e8', 'November 2026 release')} · ${link('https://github.com/smmercuri/zeta/blob/v1-1e8/README.md#trust-model', 'Architecture and trust model')}</p>
<details class="proof-detail"><summary>A research reading programme</summary><ol><li>Re-derive the completed coefficient transformation, retaining the ramified cases and the fixed ray-class phases.</li><li>Track every constant through the scale induction: identify which depend on the target character and which exponent margins must be shared.</li><li>Compare the cubic and quartic routes at the level of local factors and transformed spectral data, rather than swapping an amplification power.</li><li>Reproduce a full formal build and inspect axiom dependencies, then map a narrow analytic lemma to its paper proof and definitions.</li></ol><p>These are concrete directions for further understanding. They are not claims that improving the theorem is reduced to one of the slider calculations.</p></details>`);

type Node = { label: string; need: string; gain: string; obligation: string; target: string; source: string };
const shortNodes: Node[] = [
  { label: 'Arithmetic family', need: 'Primary ideals, sextic symbols, smooth W, fixed ν; bad primes excluded.', gain: 'A₁ sits among a family Aᵤ. Prime sixth powers repeat it up to missing multiples.', obligation: 'Keep zero values on nonunits and the O(D/Np) error.', target: 'arithmetic', source: 'Short §2.2, (2.2)–(2.4)' },
  { label: 'Poisson reduction', need: 'Expanded mean square and smooth lattice weights.', gain: 'Gauss sums and cubic coefficients, with common-divisor indices retained.', obligation: 'Control zero frequencies, conductor factors and transforms.', target: 'harmonic', source: 'Short §4' },
  { label: 'Completed theta bound', need: 'Cube-completed coefficients and the exact reflection law.', gain: 'A quadratic character family admits the completed mean-square estimate.', obligation: 'The automorphic transformation and quadratic large sieve are substantive inputs.', target: 'harmonic', source: 'Short Proposition 5.2; §6' },
  { label: 'Remove the cubes', need: 'Möbius inversion and two-Poisson transfer, Σ = XF.', gain: 'Large cube divisors reduce H; small ones use the completed bound.', obligation: 'Preserve H/Σ ≤ D^(−κ), smoothness, support and a finite base case.', target: 'scale-induction', source: 'Short Lemma 5.3; Proposition 5.4; §5.5' },
  { label: 'Family energy', need: 'The completed estimate and terminating scale induction.', gain: 'Σ|Aᵤ|² ≪ D^(1+ε)H, H = D^(1+ϑ), 0 < ϑ ≤ 1/10.', obligation: 'Constants may depend on ν, W, ϑ and ε.', target: 'amplification', source: 'Short Proposition 3.1' },
  { label: '11/12 cancellation', need: 'Many prime-sixth-power copies within the full row range.', gain: 'A₁(D) ≪ D^(11/12+ε) for every positive ε.', obligation: 'Choose ϑ > 0; include the copy error and prime-counting logarithms.', target: 'amplification', source: 'Short §3, (3.2)' },
  { label: 'Mellin contradiction', need: 'Cancellation for every W, and a test weight tailored to ρ.', gain: 'A holomorphic reciprocal signal forbids zeros with Re ρ > 11/12.', obligation: 'Prove the initial identity and nonzero numerator before continuation.', target: 'mellin', source: 'Short §3, pp. 11–12' },
];
const longNodes: Node[] = [
  { label: 'Uniform family boundary', need: 'β* is the supremum across the primitive Hecke family.', gain: 'A common positive continuation distance would contradict the supremum.', obligation: 'Do not assume a rightmost zero exists.', target: 'seven-eighths', source: 'Long §2, Proposition 2.1' },
  { label: 'Compensated probe', need: 'Cubic-theta reflection and selected prime-slot operations.', gain: 'A new probe with asymmetric scales and a canceled local main term.', obligation: 'Use conjugate phases, quotient-free corrections and local error estimates.', target: 'local-to-global', source: 'Long §§12–16' },
  { label: 'Two moment bounds', need: 'Inverse and plain witnesses at the same row and height.', gain: 'Two simultaneous restrictions on the number of exceptional rows.', obligation: 'Respect slot capacities, finite exceptions and strict margins.', target: 'witnesses-workbench', source: 'Long §§17–19' },
  { label: 'Positive endpoint margin', need: 'Optimized row count, ideal crossing and uniform error budgets.', gain: 'An exact certificate gives −E* > 1/10000 before analytic losses.', obligation: 'Pay for every loss; δ in the certificate is not the continuation gap.', target: 'certificate-workbench', source: 'Long Lemma 20.2; Proposition 20.3' },
  { label: 'Same-signal comparison', need: 'J = O(x^(3/16+ω)) and J−S = O(x^(β*−11/16−σ)).', gain: 'S improves by δ = min(β*−7/8−ω, σ) > 0.', obligation: 'The exponent margins are uniform across targets; constants need not be.', target: 'seven-eighths', source: 'Long §2; §20; formal CommonProbe interface' },
  { label: 'Continuation and transfer', need: 'A nonvanishing numerator, analytic identity, and base change.', gain: 'β* ≤ 7/8, then nonvanishing for Dirichlet L-functions and zeta.', obligation: 'Handle imprimitive factors and the pole/totalization convention.', target: 'lean', source: 'Long §3; Lean Hecke/SignalIdentity and Hecke/Dirichlet' },
];

function proofMap(host: HTMLElement): void {
  const f = figure(host, 'Proof map', 'Follow the assumptions into the conclusion', 'Reading map curated from the pinned sources. Each node links to a workbench and a paper location; a formal import relation is not asserted.');
  f.root.classList.add('quasirh-figure');
  const routes = [['short', '11/12 · shorter paper'], ['long', '7/8 · stronger paper']] as const;
  let nodes = shortNodes, chosen = 0;
  f.controls.innerHTML = routes.map(([id, title]) => `<button data-route="${id}" aria-pressed="${id === 'short'}" class="${id === 'short' ? 'on' : ''}">${title}</button>`).join('');
  function draw() {
    const n = nodes[chosen];
    f.body.innerHTML = `<ol class="proof-route">${nodes.map((v, i) => `<li><button data-node="${i}" aria-pressed="${i === chosen}" class="${i === chosen ? 'on' : ''}"><small>${String(i + 1).padStart(2, '0')}</small>${v.label}</button></li>`).join('')}</ol><div class="proof-inspector" role="region" aria-label="Selected proof step"><h3>${n.label}</h3><dl><dt>Input</dt><dd>${n.need}</dd><dt>Output</dt><dd>${n.gain}</dd><dt>To justify</dt><dd>${n.obligation}</dd><dt>Source</dt><dd>${n.source}</dd></dl><a href="#${n.target}">Open the explanation →</a></div>`;
    f.body.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.addEventListener('click', () => { chosen = +b.dataset.node!; draw(); f.body.querySelector<HTMLButtonElement>(`[data-node="${chosen}"]`)!.focus({ preventScroll: true }); }));
  }
  f.controls.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.addEventListener('click', () => {
    nodes = b.dataset.route === 'short' ? shortNodes : longNodes; chosen = 0;
    f.controls.querySelectorAll('button').forEach(other => { other.classList.toggle('on', other === b); other.setAttribute('aria-pressed', String(other === b)); }); draw();
  }));
  draw();
}

function leanBrowser(host: HTMLElement): void {
  const f = figure(host, 'Source browser', 'Inspect the declaration and its paper counterpart', `Ten exact source excerpts, pinned to ${commit.slice(0, 12)}. Source and excerpt hashes checked; no local Lean build or compiled axiom audit. Excerpts are ${link(`${import.meta.env.BASE_URL}licenses/openai-math-Apache-2.0.txt`, 'Apache-2.0 licensed')}.`);
  f.root.classList.add('quasirh-figure', 'study-figure');
  f.controls.innerHTML = `<label>Proof step <select aria-label="Lean proof step">${lean.entries.map(e => `<option value="${e.id}">${e.label}</option>`).join('')}</select></label>`;
  function draw() {
    const e = lean.entries.find(e => e.id === f.controls.querySelector('select')!.value)!;
    f.body.innerHTML = `<h3>${escapeHtml(e.label)}</h3><p class="lean-location">${link(e.url, `${e.path}:${e.lineStart}–${e.lineEnd}`)}</p><pre class="lean-source"><code>${e.excerpt.trimEnd().split('\n').map((s, i) => `<span class="source-line"><span class="line-number" aria-hidden="true">${e.lineStart + i}</span>${escapeHtml(s)}</span>`).join('')}</code></pre><p><b>Role.</b> ${escapeHtml(e.role)}</p><p><b>Assumptions and conventions.</b> ${e.assumptions.map(escapeHtml).join(' ')}</p><p><b>Paper counterpart.</b> ${link(e.paper.url, escapeHtml(e.paper.location))}. ${escapeHtml(e.mappingCaveat)}</p><details class="proof-detail"><summary>Source identity and excerpt scope</summary><p>Excerpt kind: <code>${escapeHtml(e.excerptKind)}</code>. Surrounding imports, namespace and variable declarations remain in the linked full source.</p><p>Full-file SHA-256: <code>${e.sourceSha256}</code></p><p>Excerpt SHA-256: <code>${e.excerptSha256}</code></p><p>Declaration names: ${e.declarations.map(d => `<code>${escapeHtml(d)}</code>`).join(', ')}.</p></details>`;
  }
  f.controls.querySelector('select')!.addEventListener('change', draw); draw();
}

export function mountTechnical(): void {
  const figures: [string, (host: HTMLElement) => void][] = [
    ['proof-map-workbench', proofMap], ['lattice-workbench', latticeWorkbench], ['character-workbench', characterWorkbench],
    ['family-workbench', familyWorkbench], ['poisson-workbench', poissonWorkbench], ['cubes-workbench', cubesWorkbench],
    ['quadratic-workbench', quadraticWorkbench], ['recursion-workbench', recursionWorkbench], ['mellin-workbench', mellinWorkbench],
    ['compensation-workbench', compensationWorkbench], ['witnesses-workbench', witnessesWorkbench], ['certificate-workbench', certificateWorkbench],
    ['lean-browser', leanBrowser], ['density-workbench', densityWorkbench],
  ];
  for (const [id, mount] of figures) mount(document.getElementById(id)!);
}
