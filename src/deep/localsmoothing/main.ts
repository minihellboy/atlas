import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/localsmoothing';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { capsFigure } from './figures/caps';
import { circlesFigure } from './figures/circles';
import { determinantFigure } from './figures/determinant';
import { exponentsFigure } from './figures/exponents';
import { focusFigure } from './figures/focus';
import { lightRayFigure } from './figures/lightray';
import { quatFigure } from './figures/quat';
import { scalingFigure } from './figures/scaling';
import { shellsFigure } from './figures/shells';
import { webFigure } from './figures/web';
import '../deep.css';
import './localsmoothing.css';

// Deep dive: Sogge's local smoothing conjecture for the Euclidean wave
// equation, claimed in every dimension by OpenAI (paper dated 25 October 2026,
// announced 26 October), with its consequences and the September precursors

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'localsmoothing')!;
mountNav('deep', 'localsmoothing');

const GH = 'https://github.com/openai/math';
const URL = {
	paper: `${GH}/tree/main/preprints/Local-smoothing-for-the-Euclidean-wave-equation-October-25-2026`,
	lean: `${GH}/blob/main/lean/ComparatorChallenges/LocalSmoothing.lean`,
	solution: `${GH}/blob/main/lean/OAI/Analysis/Fourier/LocalSmoothing/Comparator.lean`,
	leanDir: `${GH}/tree/main/lean/OAI/Analysis/Fourier/LocalSmoothing`,
	kakeya3: `${GH}/tree/main/preprints/The-Kakeya-maximal-conjecture-in-three-dimensions-September-23-2026`,
	restriction: `${GH}/tree/main/preprints/Elliptic-capacity-propagation-and-Fourier-restriction-to-the-sphere-September-24-2026`,
	smoothing3: `${GH}/tree/main/preprints/Critical-local-smoothing-for-the-three-dimensional-wave-equation-September-24-2026`,
	kakeya4: `${GH}/tree/main/preprints/Every-four-dimensional-Kakeya-set-has-full-Hausdorff-dimension-September-24-2026`,
	aljazeera: 'https://www.aljazeera.com/economy/2026/10/27/ai-makes-discoveries-in-mathematics-computer-science-physics-openai-says',
	yourstory: 'https://yourstory.com/ai-story/openai-ai-breakthroughs-math-physics-cs',
	gwz: 'https://arxiv.org/abs/1909.10693',
	ghlw: 'https://arxiv.org/abs/2502.05973',
	wz: 'https://arxiv.org/abs/2502.17655',
	wiki: 'https://en.wikipedia.org/wiki/Kakeya_set',
	lab: `${BASE}lab/#kakeya`,
	eth: `${BASE}deep/eth/#lean`,
};
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['focus', 'A wave that focuses'],
	['question', "Sogge's question"],
	['chain', 'From waves to Kakeya'],
	['history', 'Thirty-five years of partial results'],
	['lightray', 'Imaginary light rays'],
	['quaternions', 'A positive tensor in quaternions'],
	['determinant', 'Where 2n/(n−1) comes from'],
	['circles', 'Two circles, two logarithms'],
	['sharp', 'Sharpness: the focusing example'],
	['scales', 'Every scale, then an application'],
	['status', 'Preprints, Lean and status'],
	['sources', 'Sources'],
];

// The Lean comparator statements, verbatim, with their line numbers in
// lean/ComparatorChallenges/LocalSmoothing.lean
interface LeanBlock {
	start: number;
	lines: string[];
}

const LEAN_LS: LeanBlock[] = [
	{
		start: 17,
		lines: [
			"abbrev Space (n : ℕ) := EuclideanSpace ℝ (Fin n)",
			"",
			"def angularFourier {n : ℕ} (f : Space n → ℂ) (ξ : Space n) : ℂ :=",
			"  ∫ x, Complex.exp (-Complex.I * ((inner ℝ x ξ : ℝ) : ℂ)) * f x",
			"",
			"def angularInverse {n : ℕ} (g : Space n → ℂ) (x : Space n) : ℂ :=",
			"  (((2 * Real.pi) ^ n)⁻¹ : ℝ) •",
			"    ∫ ξ, Complex.exp (Complex.I * ((inner ℝ x ξ : ℝ) : ℂ)) * g ξ",
			"",
			"def halfWaveIntegral {n : ℕ} (t : ℝ) (f : Space n → ℂ) : Space n → ℂ :=",
			"  angularInverse (fun ξ ↦ Complex.exp (-Complex.I * (t * ‖ξ‖ : ℝ)) *",
			"    angularFourier f ξ)",
			"",
			"def besselPotential {n : ℕ} (s : ℝ) (f : Space n → ℂ) : Space n → ℂ :=",
			"  angularInverse (fun ξ ↦ ((1 + ‖ξ‖ ^ 2) ^ (s / 2) : ℝ) • angularFourier f ξ)",
			"",
			"def observationMeasure (n : ℕ) : Measure (Space n × ℝ) :=",
			"  volume.prod (volume.restrict (Set.Icc 1 2))",
		],
	},
	{
		start: 83,
		lines: [
			"/-- Local smoothing for every finite `p ≥ 2`, including zero loss at `p = 2`. -/",
			"theorem euclidean_local_smoothing :",
			"    ∀ n : ℕ, 2 ≤ n → ∀ p ε : ℝ, 2 ≤ p → (0 < ε ∨ (p = 2 ∧ ε = 0)) →",
			"      ∃ C : ℝ, 0 < C ∧ ∀ f : SchwartzMap (Space n) ℂ,",
			"        MemLp (besselPotential (max 0 (((n : ℝ) - 1) / 2 - n / p) + ε) f)",
			"          (ENNReal.ofReal p) ∧",
			"        MemLp (fun z : Space n × ℝ ↦ halfWaveIntegral z.2 f z.1)",
			"          (ENNReal.ofReal p) (observationMeasure n) ∧",
			"        eLpNorm (fun z : Space n × ℝ ↦ halfWaveIntegral z.2 f z.1)",
			"          (ENNReal.ofReal p) (observationMeasure n) ≤",
			"        ENNReal.ofReal C *",
			"          eLpNorm (besselPotential (max 0 (((n : ℝ) - 1) / 2 - n / p) + ε) f)",
			"            (ENNReal.ofReal p) volume := by",
			"  sorry",
		],
	},
];

const LEAN_KAKEYA: LeanBlock[] = [
	{
		start: 38,
		lines: [
			"/-- Surface measure on the unit sphere, viewed as a measure on ambient space. -/",
			"def sphereMeasure (n : ℕ) : Measure (Space n) :=",
			"  (volume : Measure (Space n)).toSphere.map Subtype.val",
		],
	},
	{
		start: 54,
		lines: [
			"def unitSegment {n : ℕ} (ω x : Space n) : Set (Space n) :=",
			"  {y | ∃ t ∈ Set.Icc (- (1 / 2 : ℝ)) (1 / 2), y = x + t • ω}",
			"",
			"/-- Open radius-`δ` neighbourhood of the unit segment in direction `ω`. -/",
			"def tube {n : ℕ} (δ : ℝ) (ω x : Space n) : Set (Space n) :=",
			"  ⋃ t ∈ Set.Icc (- (1 / 2 : ℝ)) (1 / 2), Metric.ball (x + t • ω) δ",
			"",
			"def kakeyaMaximal {n : ℕ} (δ : ℝ) (f : Space n → ℂ) (ω : Space n) : ℝ≥0∞ :=",
			"  ⨆ x : Space n,",
			"    (∫⁻ y in tube δ ω x, ‖f y‖ₑ) / volume (tube δ ω x)",
			"",
			"def IsKakeyaSet {n : ℕ} (F : Set (Space n)) : Prop :=",
			"  ∀ ω : Space n, ‖ω‖ = 1 → ∃ x, unitSegment ω x ⊆ F",
		],
	},
	{
		start: 119,
		lines: [
			"/-- Kakeya maximal bounds with every positive epsilon loss, uniformly in scale. -/",
			"theorem kakeya_maximal :",
			"    ∀ n : ℕ, 2 ≤ n → ∀ ε : ℝ, 0 < ε → ∃ C : ℝ, 0 < C ∧",
			"      ∀ δ : ℝ, 0 < δ → δ ≤ 1 → ∀ f : Space n → ℂ, MemLp f n →",
			"        MemLp (kakeyaMaximal δ f) n (sphereMeasure n) ∧",
			"        eLpNorm (kakeyaMaximal δ f) n (sphereMeasure n) ≤",
			"          ENNReal.ofReal (C * δ ^ (-ε)) * eLpNorm f n volume := by",
			"  sorry",
			"",
			"/-- Every Kakeya set has full Hausdorff dimension; no measurability is assumed. -/",
			"theorem kakeya :",
			"    ∀ n : ℕ, 2 ≤ n → ∀ F : Set (Space n), IsKakeyaSet F → dimH F = n := by",
			"  sorry",
		],
	},
];

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const leanHtml = (blocks: LeanBlock[]): string =>
	blocks
		.map((b) =>
			b.lines
				.map((line, i) => {
					const body = esc(line)
						.replace(/(\/--.*-\/)/, '<span class="c">$1</span>')
						.replace(/\b(theorem|def|abbrev|by|sorry|fun)\b/g, '<span class="k">$1</span>');
					return `<span class="n">${b.start + i}</span>${body}`;
				})
				.join('\n'),
		)
		.join('\n<span class="n">⋮</span>\n');

// Recurring symbols
const pc = tex`p_c = \tfrac{2n}{n-1}`;
const U = tex`U(T) = e^{-iT|D|}`;

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#localsmoothing">Timeline 2026</a> · Deep dive · Analysis · 26 October 2026</p>
			<h1>Local smoothing in every dimension</h1>
			<p class="dek">Send a wave inwards from a sphere and it piles up at the centre: at the instant of focus its ${tex`L^p`} norm can be far larger than it was. Averaged over a stretch of time the damage is smaller, and in 1991 Christopher Sogge conjectured exactly how much smaller. On 26 October 2026 OpenAI announced a 59-page proof in every dimension, from which the Bochner–Riesz and Kakeya conjectures and most of Fourier restriction follow. Six headline statements are checked in Lean; the paper has not been refereed.</p>
			<dl class="facts">
				<dt>Paper</dt><dd>${a(URL.paper, 'Local smoothing for the Euclidean wave equation')} · OpenAI · 59 pages · dated 25 October 2026</dd>
				<dt>Result</dt><dd>Theorem 1.1: ${tex`\|e^{-iT|D|}f\|_{L^p(\R^n\times[1,2])} \le C_{n,p,\eps}\|J^{s_+(p)+\eps}f\|_{L^p(\R^n)}`}<br>for ${tex`n \ge 2`}, ${tex`2 \le p < \infty`}, ${tex`\eps > 0`}, with ${tex`s_+(p) = \max\big(0, \tfrac{n-1}{2} - \tfrac np\big)`} and ${tex`J = (1-\Delta)^{1/2}`}</dd>
				<dt>Also proved</dt><dd>Bochner–Riesz, with maximal means · Stein's square function · restriction for the sphere, cone and paraboloid in the open range · Kakeya and Nikodym maximal bounds · every Kakeya set has full Hausdorff dimension · local smoothing for Schrödinger</dd>
				<dt>Method</dt><dd>An imaginary shift along light rays filters waves by direction; a positive divergence-free tensor in quaternionic coordinates is paired with a quaternionic Monge–Ampère equation on fibres</dd>
				<dt>Lean</dt><dd>${a(URL.lean, 'Six comparator theorems')}: local smoothing, Bochner–Riesz, spherical restriction, Kakeya maximal, Kakeya sets, Stein square function · no <code>sorry</code>, standard axioms only</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}<span class="lsm-caveat">${texify(entry.caveat ?? '')}</span></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="focus">
				<h2><small>1</small>A wave that focuses</h2>
				<p class="lead">A ring of loudspeakers fires one pulse inwards and the sound meets at the centre, all at once. That instant is where estimates for waves in ${tex`L^p`} break down, and how badly they break is the subject of this page.</p>
				<p>Write ${tex`|D| = \sqrt{-\Delta}`} and ${U} for the half-wave propagator: in Fourier variables it multiplies ${tex`\hat f(\xi)`} by ${tex`e^{-iT|\xi|}`}, so each plane wave ${tex`e^{iX\cdot\xi}`} moves with speed one in the direction of ${tex`\xi`}. Solutions of the wave equation ${tex`\partial_T^2 u = \Delta u`} are sums of ${tex`U(T)f`} and ${tex`U(-T)g`}. Since ${tex`|e^{-iT|\xi|}| = 1`}, Plancherel says ${tex`\|U(T)f\|_2 = \|f\|_2`}: the ${tex`L^2`} mass never changes. The usual wave energy also involves time and space derivatives. Other ${tex`L^p`} norms do.</p>
				<p>The worst case is a spherical wave arriving from a thin shell. Take frequencies of size ${tex`N`} and data on a shell of radius ${tex`3/2`} and thickness about ${tex`1/N`}, phased so that every piece moves inwards. At ${tex`T = 3/2`} all of it reaches a ball of radius about ${tex`1/N`} around the origin. A count of volumes says what happens to the norms. With ${tex`\|f\|_2 = 1`}, the amplitude is about ${tex`N^{1/2}`} on the shell, whose volume is about ${tex`1/N`}, and about ${tex`N^{n/2}`} at the focus, a ball of volume about ${tex`N^{-n}`}. So for ${tex`p > 2`}</p>
				<div class="lsm-eq">${texBlock`\frac{\|U(\tfrac32)f\|_p}{\|f\|_p} \approx \frac{N^{n/2}\cdot N^{-n/p}}{N^{1/2}\cdot N^{-1/p}} = N^{(n-1)(\frac12 - \frac1p)}.`}</div>
				<p>Here is that wave, computed. The data are the ones the paper uses to prove its lower bound (Proposition 8.1): ${tex`\hat f_N(\xi) = e^{3i|\xi|/2}\psi(|\xi|/N)`} with a smooth bump ${tex`\psi`} supported in ${tex`(5/4, 7/4)`}.</p>
				<div id="fig-focus"></div>
				<p>The factor ${tex`N^{(n-1)(1/2-1/p)}`} is the truth at a fixed time. Peral and Miyachi proved in 1980 that ${tex`\|U(T)f\|_p \lesssim \|J^sf\|_p`} holds for ${tex`s = (n-1)(\tfrac12 - \tfrac1p)`}, ${tex`J = (1-\Delta)^{1/2}`}, and the focusing wave shows no smaller ${tex`s`} works. Losing derivatives is the price of the focus. But the peak lasts only a time of order ${tex`1/N`}; a time ${tex`u`} away from it the wave is spread over a sphere of radius ${tex`u`}, and its ${tex`L^p`} norm is smaller by about ${tex`u^{(n-1)(1/2-1/p)}`}. If one measures the wave in ${tex`L^p`} of space <i>and</i> time over ${tex`1 \le T \le 2`}, the focus is a small part of the integral, and the loss should be smaller. That is local smoothing.</p>
			</section>

			<section id="question">
				<h2><small>2</small>Sogge's question</h2>
				<p class="lead">How many derivatives does a wave cost when it is averaged over a unit of time?</p>
				<p>Sogge asked this in 1991, in a paper on maximal functions in the plane. The answer he conjectured, now Theorem 1.1 of the October paper, is:</p>
				<div class="lsm-eq lsm-thm"><small>Theorem 1.1 (Euclidean local smoothing)</small>For ${tex`n \ge 2`}, ${tex`2 \le p < \infty`} and ${tex`\eps > 0`},${texBlock`\|U(T)f\|_{L^p(\R^n\times I)} \le C_{n,p,\eps}\,\|J^{s_+(p)+\eps}f\|_{L^p(\R^n)}, \qquad I = [1,2], \qquad s_+(p) = \max\Big(0, \frac{n-1}{2} - \frac np\Big).`}At ${tex`p = 2`} one can take ${tex`\eps = 0`}.</div>
				<p>The paper puts the comparison with the fixed-time order in two sentences: "for ${tex`p \ge p_c = 2n/(n-1)`}, averaging in time gains every amount less than ${tex`1/p`} over the fixed-time estimate. For ${tex`2 < p < p_c`}, arbitrarily small positive regularity suffices." Below the <b>critical exponent</b> ${pc} the time average removes the loss altogether, up to ${tex`\eps`}. Above it, a gain of exactly ${tex`1/p`} is the most one can hope for, and the focusing wave shows it is the most there is (section 9).</p>
				<div id="fig-exponents"></div>
				<p>All the difficulty sits at ${tex`p = p_c`}. An estimate there with any loss smaller than a power of ${tex`N`} is enough: interpolating it with the ${tex`L^2`} identity at ${tex`p = 2`} and with an elementary bound at ${tex`p = \infty`} (a sum over caps of width ${tex`N^{-1/2}`}) gives every other ${tex`p`}, and the arbitrary ${tex`\eps`} pays for summing over frequencies. The paper's main estimate is exactly that, with a logarithmic loss:</p>
				<div class="lsm-eq"><small>Theorem 1.2 (critical annular estimate)</small>${texBlock`\|U(T)P_Nf\|_{L^{p_c}(\R^n\times I)} \le C_{n,\varphi}\,[\log(2+N)]^{2/p_c}\,\|f\|_{L^{p_c}(\R^n)}, \qquad P_N = \varphi(D/N).`}</div>
				<p>The ${tex`\eps`} cannot be removed in general: at ${tex`p = p_c`} the focusing wave forces a factor ${tex`(\log N)^{1/p_c}`}, so the optimal power of the logarithm in Theorem 1.2 lies between ${tex`1/p_c`} and ${tex`2/p_c`}, as the paper notes. With any angular regularity of the data the power ${tex`1/p_c`} suffices (Appendix B).</p>
			</section>

			<section id="chain">
				<h2><small>3</small>From waves to Kakeya</h2>
				<p class="lead">Local smoothing sits at the top of a ladder of conjectures in harmonic analysis. Each rung is about how badly oscillation can concentrate, and each is implied by the one above.</p>
				<ul>
					<li><b>Bochner–Riesz.</b> Cutting off the Fourier transform sharply at the ball ${tex`|\xi| \le R`} is unbounded on ${tex`L^p`} for every ${tex`p \ne 2`} (Fefferman's ball multiplier theorem, 1971). Rounding the cut-off to ${tex`(1-|\xi|^2/R^2)_+^\alpha`} helps; the conjectured strict sufficient range for boundedness on ${tex`L^p`} is ${tex`\alpha > \max\{0, n|1/p - 1/2| - 1/2\}`}. Sogge observed that local smoothing implies this, because averaging a wave in time against an oscillating weight selects a thin shell of frequencies.</li>
					<li><b>Fourier restriction.</b> The extension ${tex`Eg(X) = \int_{S^{n-1}} e^{iX\cdot\omega}g(\omega)\,d\sigma(\omega)`} of a function on the sphere is a superposition of plane waves of one frequency. Stein's question is for which ${tex`a, b`} it maps ${tex`L^a(S^{n-1})`} to ${tex`L^b(\R^n)`}; the conjecture is ${tex`b > 2n/(n-1)`} and ${tex`b > \tfrac{n+1}{n-1}a'`}. An incoming spherical wave whose amplitude varies with direction looks, near its focus, exactly like ${tex`Eg`}.</li>
					<li><b>Kakeya.</b> A Kakeya set contains a unit segment in every direction. Besicovitch showed such sets can have measure zero; the conjecture is that they still have full dimension ${tex`n`}. Its quantitative form bounds the <b>Kakeya maximal function</b> ${tex`K_\delta f(\omega)`}, the largest average of ${tex`|f|`} over a ${tex`1 \times \delta`} tube in direction ${tex`\omega`}, from ${tex`L^n`} to ${tex`L^n(S^{n-1})`} with loss ${tex`\delta^{-\eps}`}. The link to restriction: a wave packet from a small cap of the sphere is concentrated on a tube. The <a href="${BASE}deep/kakeya/">Kakeya deep dive</a> follows this rung on its own: finite fields, Dvir’s proof and the Wang–Zahl theorem.</li>
				</ul>
				<p>In the plane all of this has been known for decades, and local smoothing itself since Guth, Wang and Zhang (2020). In three dimensions the Kakeya set conjecture fell only in 2025, to Hong Wang and Joshua Zahl; everything else was open in ${tex`n \ge 3`} until 2026. The October paper proves the top rung and walks down the ladder:</p>
				<div id="fig-web"></div>
				<p>The step from restriction to Kakeya is short enough to show. Put independent random signs ${tex`\eps_j`} on functions supported in disjoint caps of radius ${tex`\delta`}. The expected value of ${tex`|\sum_j \eps_j Eh_j|^2`} is ${tex`\sum_j |Eh_j|^2`}, because the cross terms average to zero, and with a modulation each ${tex`|Eh_j|`} is about the area of the cap on a tube of length ${tex`\delta^{-2}`} and width ${tex`\delta^{-1}`} (rescaled below to length 1 and width ${tex`\delta`}). So an ${tex`L^p`} bound for ${tex`E`} becomes an ${tex`L^{p/2}`} bound for sums of indicator functions of tubes (Lemma 9.4), which is the dual form of the Kakeya maximal bound. This is the argument of Beckner, Carbery, Semmes and Soria (1989) and of Bourgain (1991):</p>
				<div id="fig-caps"></div>
				<p>Squaring doubles the power of the logarithm, so the wave estimate with power ${tex`2/p_c`} gives ${tex`\|K_\delta f\|_{L^n(S^{n-1})} \le C_n[\log(2/\delta)]^{4/p_c}\|f\|_{L^n(\R^n)}`} (Corollary 9.1), much better than ${tex`\delta^{-\eps}`}. A Kakeya set then has ${tex`\delta`}-neighbourhoods of volume at least a constant times ${tex`[\log(1/\delta)]^{-2(n-1)}`}, and a covering argument across scales gives Hausdorff dimension ${tex`n`}, with no measurability assumption on the set. The ${a(URL.lab, 'Kakeya demo in the lab')} shows how small such sets can be in the plane.</p>
				<div class="aside">The paper does not go through the classical implication "Bochner–Riesz implies restriction" (Tao, 1999); it derives restriction from the wave directly (Lemma 9.2), which keeps track of the logarithm. Restriction is obtained in the interior of the conjectured range: the endpoint ${tex`b = 2n/(n-1)`} is not claimed.</div>
			</section>

			<section id="history">
				<h2><small>4</small>Thirty-five years of partial results</h2>
				<p>The paper's own account (its section 1.2) is the basis of this table. "Full gain" means every gain below ${tex`1/p`}, that is ${tex`s_+(p) + \eps`} for every ${tex`\eps`}.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Range</th></tr>
					<tr><td>1980</td><td>Peral; Miyachi: the sharp fixed-time ${tex`L^p`} order ${tex`(n-1)|\tfrac12 - \tfrac1p|`} (Seeger–Sogge–Stein extend it to Fourier integral operators, 1991)</td><td class="bound">fixed time</td></tr>
					<tr><td>1986</td><td>Bourgain: maximal averages over circles are bounded on ${tex`L^p(\R^2)`}, ${tex`p > 2`}; the problem grew out of this</td><td class="bound">${tex`n = 2`}</td></tr>
					<tr><td>1991</td><td>Sogge: the conjecture, and a positive gain for every ${tex`p > 2`} in the plane</td><td class="bound">${tex`n = 2`}</td></tr>
					<tr><td>1992</td><td>Mockenhaupt–Seeger–Sogge: the circular maximal theorem via angular square functions; later, local smoothing for Fourier integral operators under a curvature condition</td><td class="bound">${tex`n = 2`}</td></tr>
					<tr><td>2000</td><td>Wolff: full gain for ${tex`p > 74`}, by splitting a neighbourhood of the cone into thin sectors and inducting on scales; Łaba–Wolff (2002) take the method to higher dimensions</td><td class="bound">${tex`n = 2`}, ${tex`p > 74`}</td></tr>
					<tr><td>2011</td><td>Heo–Nazarov–Seeger: radial Fourier multipliers give the exact gain ${tex`1/p`}, with no extra loss</td><td class="bound">${tex`n \ge 4`}, ${tex`p > \tfrac{2(n-1)}{n-3}`}</td></tr>
					<tr><td>2015</td><td>Bourgain–Demeter: cone decoupling gives the full gain</td><td class="bound">${tex`p \ge \tfrac{2(n+1)}{n-1}`}</td></tr>
					<tr><td>2020</td><td>Guth–Wang–Zhang: a sharp square function estimate for the cone in ${tex`\R^3`}; the critical ${tex`p = 4`} in the plane</td><td class="bound">${tex`n = 2`}, all ${tex`p`}</td></tr>
					<tr><td>2023</td><td>Gao–Liu–Miao–Xi: at ${tex`n = p = 3`}, every gain below ${tex`2/9`}, against the conjectured ${tex`1/3`}</td><td class="bound">${tex`n = 3`}, ${tex`p = 3`}</td></tr>
					<tr><td>2025</td><td>Gan–He–Li–Wu: the full gain up to an arbitrarily small loss for ${tex`p \ge 10/3`} in ${tex`\R^3`}, also on compact Riemannian 3-manifolds; at ${tex`p = 3`} this interpolates to every gain below ${tex`1/4`}</td><td class="bound">${tex`n = 3`}, ${tex`p \ge \tfrac{10}{3}`}</td></tr>
					<tr><td>2026</td><td>OpenAI, 24 September (preprint, 165 pp): the critical estimate in three dimensions</td><td class="bound">${tex`n = 3`}, all ${tex`p`}</td></tr>
					<tr class="now"><td>2026</td><td>OpenAI, 25 October (preprint, 59 pp): every dimension</td><td class="bound">all ${tex`n`}, all ${tex`p`}</td></tr>
				</table>
				<p>Two features of this history stand out. The common difficulty was, in the paper's words, "to put waves moving in different directions back together": every method split the wave into pieces travelling in different directions and fought to control their interaction, by induction on scales, by decoupling, or by square functions. And the curved world is different. On some three-dimensional Riemannian manifolds gains close to ${tex`1/p`} need ${tex`p \ge 10/3`} (Minicozzi–Sogge), while the Euclidean critical exponent is ${tex`3`}. A Euclidean proof has to use something about flat space that curved spaces lack.</p>
			</section>

			<section id="lightray">
				<h2><small>5</small>Imaginary light rays</h2>
				<p class="lead">To see a focus one has to square the wave after adding up its pieces. Squaring piece by piece throws away the interference that makes the focus.</p>
				<p>That is the trap the October paper sets out to avoid. Its first device sorts plane waves by direction without cutting the wave into pieces: evaluate the wave at a complex point. A mode ${tex`e^{i(X\cdot\xi - T|\xi|)}`} is an entire function of ${tex`(T, X)`}. Move to ${tex`(T - i\ell, X - i\ell\omega)`} with ${tex`\ell > 0`} and ${tex`|\omega| = 1`}, a step along the light ray in direction ${tex`\omega`} but in imaginary time, and the mode is multiplied by</p>
				<div class="lsm-eq">${texBlock`e^{\ell(\xi\cdot\omega - |\xi|)} = \exp\Big[-\frac{\ell|\xi|}{2}\,\big|\omega - \hat\xi\big|^2\Big], \qquad \hat\xi = \xi/|\xi|,`}</div>
				<p>since ${tex`|\omega - \hat\xi|^2 = 2 - 2\omega\cdot\hat\xi`}. The factor is 1 for waves moving in direction ${tex`\omega`} and a Gaussian in the angle for the rest, of angular width ${tex`(N\ell)^{-1/2}`} at frequency ${tex`N`}. Nothing has been squared: the continued wave is still the sum of its modes, interference included.</p>
				<div id="fig-lightray"></div>
				<p>The rest of the construction turns this into conserved quantities. In null coordinates ${tex`t = (T+b)/\sqrt2`}, ${tex`s_0 = (b-T)/\sqrt2`}, with ${tex`b`} the coordinate along the centre of a frequency cap and ${tex`x`} the other ${tex`d = n-1`}, the wave operator is ${tex`2\partial_t\partial_{s_0} + \Delta_x`}; at a fixed frequency ${tex`\kappa`} in ${tex`s_0`} this is the Schrödinger operator ${tex`2i\kappa\partial_t + \Delta_x`}. The paper writes it as a symmetric first-order system ${tex`P = \sum_\mu C^\mu\partial_{X_\mu}`} and observes that the system supplies the light rays itself: the quadratic flux ${tex`q(w)^\mu = w^tC^\mu w/2`} of the polarization ${tex`E(v) = (1, v)`} of a mode is ${tex`(|\xi|, \xi)/\kappa`}, a light ray, and the sum of the fluxes of two real states ${tex`w_1, w_2`} is the imaginary displacement. In the paper's summary: "Two flows built from the continued wave then give a positive semidefinite tensor. Each of its real columns has zero divergence, and its time component still detects the original wave on the chosen cap."</p>
				<div class="lsm-eq"><small>Lemma 2.1 (a positive conserved tensor)</small>${texBlock`B = \operatorname{Re}\sum_{\ell=1}^{2} \bar Z_\ell \otimes Z_\ell \quad\text{is symmetric, } B \ge 0, \text{ and every column of } B \text{ has zero divergence.}`}</div>
				<p>Positivity is the unusual part. The ordinary energy-momentum tensor of a wave need not be positive in two or more space dimensions (Serre), and positive divergence-free tensors are exactly what Serre's compensated integrability pairs with a Monge–Ampère potential. For Klein–Gordon waves Kaiser had found a conserved current with nonnegative time density by integrating over imaginary displacements; here the continued wave gives a whole positive tensor.</p>
			</section>

			<section id="quaternions">
				<h2><small>6</small>A positive tensor in quaternions</h2>
				<p class="lead">The tensor lives on real spacetime plus two auxiliary real coordinates for every spacetime coordinate. Three real numbers per coordinate: quaternions with no ${tex`k`}-part.</p>
				<p>The quaternions ${tex`\H`} have units ${tex`i, j, k`} with ${tex`i^2 = j^2 = k^2 = -1`}, ${tex`ij = k`}, ${tex`ki = j`}. The paper identifies the Fourier imaginary unit with ${tex`i`}, so Fourier amplitudes live in ${tex`\C_i`}, and writes every quaternion uniquely as ${tex`\alpha + k\beta`} with ${tex`\alpha, \beta \in \C_i`}; the two planes are orthogonal for ${tex`\langle u, v\rangle = \operatorname{Re}(u\bar v)`}. The auxiliary variables come in a second complex plane ${tex`\C_k = \{a + kb\}`}, and each spacetime coordinate becomes a triple</p>
				<div class="lsm-eq">${texBlock`z_\mu = X_\mu + P_\mu i \in D = \operatorname{span}_\R(1, i, j), \qquad P_\mu = p + kq \in \C_k, \quad P_\mu i = p\,i + q\,j.`}</div>
				<p>A quaternionic Hermitian matrix ${tex`A`} on spacetime indices becomes a real symmetric tensor on the triples, ${tex`A^{\R}_{\mu\alpha,\nu\beta} = \operatorname{Re}(\bar e_\alpha A_{\mu\nu}e_\beta)`} with ${tex`(e_0, e_1, e_2) = (1, i, j)`}. For a rank-one ${tex`A = \chi\chi^*`} this is the Gram matrix of the rows ${tex`\bar e_\alpha\chi_\mu`}: over each ${tex`\mu`} three rows ${tex`Q, -iQ, -jQ`} with ${tex`Q = \chi_\mu`}. The wave current of Proposition 2.2 has exactly this form, ${tex`A_0 = \chi\chi^*`} with</p>
				<div class="lsm-eq"><small>Proposition 2.2 (the wave current)</small>${texBlock`\chi = \sum_{\kappa, v} V^v\,\iota_e(u_{\kappa,v})\,m_{\kappa,v}, \qquad m_{\kappa,v} = (\kappa/y)^{d/2}\exp\Big(-\frac{\kappa y}{2}|W - v|^2\Big),`}<small>a sum over the modes of the wave, each with a Gaussian window in transverse frequency; ${tex`A_0 = \chi\chi^* \ge 0`}, ${tex`(\partial\Phi)A_0 = 0`}, and each column of ${tex`(A_0)^{\R}`} has zero divergence</small></div>
				<p>The amplitudes ${tex`u_{\kappa,v}`} are summed inside ${tex`\chi`} before the square ${tex`\chi\chi^*`} is taken, so interference survives. At ${tex`W = 0`} the time component is exactly the squared modulus of the wave with a Gaussian weight on each mode; for a single ${tex`\kappa`}, the paper notes, the null component is up to normalization a Husimi density. One step of the proof identifies the column after a change of coordinates, and it uses a fact the next figure checks: "Multiply every row on the right by the same unit quaternion ${tex`(gi)^{-1}`}; this preserves their Gram matrix."</p>
				<div id="fig-quat"></div>
				<p>Why quaternions? The tensor has to be paired with a Hessian, and the natural Hessian on functions of triples is quaternionic: ${tex`H_{ab}(u) = \sum_{\alpha,\beta} e_\alpha\bar e_\beta\,\partial_{a\alpha}\partial_{b\beta}u`}, a Hermitian quaternionic matrix with ${tex`\operatorname{tr} H(u) = \Delta u`}. Its determinant is the <b>Moore determinant</b>, the product of the real eigenvalues counted with quaternionic multiplicity, and its cofactor matrix has divergence-free columns (Lemma 3.3; Alesker proved this for positive definite Hessians, and the paper gives a polynomial proof that also covers three slots and indefinite Hessians). Two divergence-free objects, the wave current and the cofactor, can then be integrated by parts against each other. One more fact matters below: for a holomorphic ${tex`F`}, ${tex`H(|F|^2) = 4J^*J`}, so the Hessian of ${tex`|\Phi|^2`} for one complex function ${tex`\Phi`} has rank one.</p>
			</section>

			<section id="determinant">
				<h2><small>7</small>Where ${tex`2n/(n-1)`} comes from</h2>
				<p class="lead">The exponent ${tex`p_c`} appears in the proof as a determinant, ${tex`(\beta + \alpha)\alpha^{n-1}`}.</p>
				<p>Fix a point ${tex`(T, \tau)`} of physical time and the two auxiliary times, and let the remaining variables range over a bounded fibre. Write ${tex`\mu > 0`} for the time component of the (regularized) current, and ${tex`\Phi`} for a complex scalar that is constant along the current. On each fibre the paper solves a <b>quaternionic Monge–Ampère equation</b> with a large parameter ${tex`\lambda`}:</p>
				<div class="lsm-eq">${texBlock`\det H_{\mathrm{fib}}\big(\lambda|\Phi|^2 + u\big) = \lambda\mu, \qquad u\big|_{\partial} = 0, \qquad H_{\mathrm{fib}}(\lambda|\Phi|^2 + u) > 0.`}</div>
				<p>The background ${tex`\lambda|\Phi|^2`} costs nothing in the conservation law, because the current is tangent to the level sets of ${tex`\Phi`}; but in the determinant it supplies one direction of curvature. Its spatial Hessian has a single non-zero eigenvalue ${tex`\beta \approx \lambda`}. The paper's introduction then explains the exponent in four sentences, which the figure computes:</p>
				<div class="aside">"Adding ${tex`\alpha I`} to this background changes its determinant to ${tex`(\beta + \alpha)\alpha^{n-1}`}, where ${tex`\beta \asymp \lambda`}. Thus density ${tex`\mu \ge m`} on a small ball forces the depth of ${tex`u`} at its center to be at least a constant times the squared radius times ${tex`m^{1/(n-1)}`}, in the range of the construction. The integral ${tex`\int(-u)\mu`} detects the power ${tex`m^{n/(n-1)}`}. Since ${tex`\mu`} recovers a square of the wave, the resulting exponent is ${tex`2n/(n-1)`}."</div>
				<div id="fig-determinant"></div>
				<p>Without the background the same comparison would give ${tex`\alpha \approx (\lambda m)^{1/n}`}, a different power. The rank-one background is what puts ${tex`n - 1`}, and not ${tex`n`}, in the denominator. In two dimensions there is a shortcut: Appendix D replaces the determinant equation by a linear Dirichlet problem on a disk.</p>
				<p>The rest of the construction, summarized from sections 4 and 5: the depth is measured by ${tex`X_0 = \int(-u)\mu`} over the fibre. Differentiating in ${tex`(T, \tau)`} produces the full determinant, which has no sign, so the paper adds a correction ${tex`E_z(u) = \lambda^{-1}\int u\int_0^1 \det D_{\theta u}\,d\theta`}, the quaternionic counterpart of the Aubin–Mabuchi energy of Kähler geometry. The corrected energy ${tex`\mathcal F = X_0 + E_z(u)`} satisfies ${tex`\tfrac{n-1}{n+1}X_0 \le \mathcal F \le \tfrac{n}{n+1}X_0`} (Lemma 4.3), and its Laplacian in the three variables ${tex`(T, \tau)`} is bounded above by the wave flux through the side of the fibre alone (Proposition 4.2): the cofactor contributes no boundary term, because its normal–normal coefficient vanishes. On that side the Gaussian windows are exponentially small. Section 5 turns this into three inequalities, with ${tex`h = 1/N`}, ${tex`a = Kh`} and ${tex`s = |\tau|`}:</p>
				<div class="lsm-eq">${texBlock`\mathcal F(0, \tau) \le Ca^2\|f\|_{p_c}^{p_c} \ (|\tau| = 4a), \qquad \mathcal F(T, \tau) \ge ca^2\|U(T)f\|_{p_c}^{p_c} \ (|\tau| = 2a), \qquad \Delta_{T,\tau}\mathcal F \le Cs^{-2}e^{-cs/h}\,\mathcal F.`}</div>
			</section>

			<section id="circles">
				<h2><small>8</small>Two circles, two logarithms</h2>
				<p class="lead">What is left is a scalar problem in three variables: carry a lower bound from one small circle in the ${tex`\tau`}-plane to another.</p>
				<p>The energy controls the wave on the circle ${tex`|\tau| = 2a`} at times ${tex`1 \le T \le 2`}, and is controlled by the data on ${tex`|\tau| = 4a`} at ${tex`T = 0`}. The two sets are not comparable directly. The paper carries the bound out to ${tex`|\tau| = 1`}, where a fixed neighbourhood connects the two time intervals (a Harnack inequality), and back in to ${tex`|\tau| = 4a`}. Because the potential ${tex`Cs^{-2}e^{-cs/h}`} is negligible away from ${tex`s \approx h`}, both passages behave like harmonic functions, and "a radial harmonic function in the plane is affine in the logarithm of its radius. Each passage thus loses an inverse logarithm."</p>
				<div id="fig-circles"></div>
				<p>Lemma 6.1 makes this rigorous for supersolutions with a potential, and Remark 6.2 shows the two losses are not an artefact: with zero potential the function ${tex`E(T, s) = (1 - \cos T)p(s) + L(s) - g(s)`} built there from ${tex`p(s) = \log(3/s)/D`} and ${tex`g(s) = s^2(1 + \log(3/s))/(4D)`} is nonnegative, satisfies ${tex`\Delta_{T,\tau}E = (\cos T - 1)p \le 0`}, equals ${tex`1 - \cos T`} on the inner circle, and has ${tex`E(0, r) \le 9\log(r/b)/(4D^2)`}. The figure evaluates it. Put together, the paper's chain of inequalities for one cap on a torus, with ${tex`\|f\|_2 = 1`} and ${tex`H`} the circular mean of ${tex`\mathcal F`}, reads</p>
				<div class="lsm-eq">${texBlock`\int_1^2 \|U(T)f\|_p^p\,dT \lesssim a^{-2}\int_1^2 H(T, 2a)\,dT \lesssim [\log(2/h)]^2\,a^{-2}H(0, 4a) \lesssim [\log(2/h)]^2\,\|f\|_p^p,`}</div>
				<p>and its ${tex`p`}-th root is Theorem 1.2's ${tex`[\log(2+N)]^{2/p_c}`}. Section 7 then removes the spatial period (the wave kernel is tiny at distance more than 3 for ${tex`1 \le T \le 2`}), sums a fixed number of caps, interpolates, and sums the dyadic frequency annuli, the ${tex`\eps`} in Theorem 1.1 absorbing the logarithms.</p>
			</section>

			<section id="sharp">
				<h2><small>9</small>Sharpness: the focusing example</h2>
				<p>Why ${tex`s_+(p)`} and not less? Return to the wave of figure 1. On the outgoing shell at distance ${tex`u`} from the focus, ${tex`A/N \le u \le 1/4`}, the paper's stationary-phase formula (8.3) shows the wave has size ${tex`N^{(n+1)/2}u^{-(n-1)/2}`} on a shell of thickness ${tex`1/N`}. Integrating the ${tex`p`}-th power over these shells and dividing by ${tex`\|f_N\|_p^p \lesssim N^{p(n+1)/2 - 1}`} leaves</p>
				<div class="lsm-eq">${texBlock`\frac{\|U(t)f_N\|^p_{L^p(\R^n\times I)}}{\|f_N\|^p_p} \gtrsim \int_{A/N}^{1/4} u^{\,d - dp/2}\,du, \qquad d = n-1.`}</div>
				<p>The exponent ${tex`d - dp/2`} equals ${tex`-1`} exactly when ${tex`p = p_c`}. Below ${tex`p_c`} the integral is bounded, above it it is ${tex`\approx N^{dp/2 - d - 1}`}, and at ${tex`p_c`} it is ${tex`\log N`}: every dyadic distance from the focus between one wavelength and unit distance contributes the same. That is Proposition 8.1: the ratio is ${tex`\gtrsim 1`}, ${tex`(\log N)^{1/p_c}`}, or ${tex`N^{d/2 - n/p}`} in the three ranges, so no Sobolev order below ${tex`s_+(p)`} can work. A second example (Proposition 8.2), transporting disjoint packets into overlapping tubes in the geometry of Fefferman's ball multiplier example, shows the logarithm at ${tex`p_c`} survives even in the weak-type norm.</p>
				<div id="fig-scaling"></div>
				<p>The Kakeya side has its own sharpness check. The function ${tex`|X|^{-1}`} on ${tex`2\delta < |X| < 1/2`} has ${tex`L^n`} norm about ${tex`[\log(1/\delta)]^{1/n}`}, but its average on every tube through the origin is about ${tex`\log(1/\delta)`}, so the power of the logarithm in the Kakeya maximal bound must be at least ${tex`1 - 1/n`}. The paper gets ${tex`4/p_c = 2(1 - 1/n)`}, off by a factor of two. Squaring doubles whatever power the wave estimate has; as the paper notes, a wave estimate with the power ${tex`1/p_c`} that the focusing example allows, for arbitrary data, would give the sharp Kakeya logarithm.</p>
			</section>

			<section id="scales">
				<h2><small>Proof mechanism</small>Every scale, then an application</h2>
				<p class="lead">At the critical exponent, the obstruction is the sum of equally expensive scales around the focus.</p>
				<p>Put ${tex`r=|T-3/2|`}. Away from the unresolved core, the incoming shell has amplitude proportional to ${tex`r^{-(n-1)/2}`} and shell volume proportional to ${tex`r^{n-1}`}. After normalizing by the initial ${tex`L^p`} mass, its contribution to the spacetime ${tex`p`}-th power is modeled by</p>
				<div class="study-eq">${texBlock`\int_{1/N}^1 r^{-a}\,dr,\qquad a=(n-1)\left(\frac p2-1\right).`}</div>
				<p>At ${tex`p_c=2n/(n-1)`}, ${tex`a=1`}. Every interval ${tex`[2^{-j-1},2^{-j}]`} contributes ${tex`\log2`}. There are about ${tex`\log_2N`} such intervals, so the norm needs at least ${tex`(\log N)^{1/p_c}`}. Above the critical exponent, the same integral gives the power ${tex`N^{(a-1)/p}=N^{(n-1)/2-n/p}`}. Below it the integral stays bounded. This is one calculation that explains the entire kink in the regularity diagram.</p>
				<div id="fig-shells"></div>
				<details class="proof-detail"><summary>Why a logarithmic obstruction still permits every positive loss</summary>
					<p>For any ${tex`\eps>0`} and fixed ${tex`b>0`}, ${tex`(\log N)^b\le C_{\eps,b}N^\eps`}. Setting ${tex`y=\log N`}, maximize ${tex`y^be^{-\eps y}`}: it peaks at ${tex`y=b/\eps`}, with value ${tex`(b/(e\eps))^b`}. Thus arbitrarily small positive regularity can absorb a logarithm; zero regularity cannot.</p>
					<p>This is an annular comparison. To recover the full Sobolev estimate, one must also sum frequency pieces. A small remaining power makes that sum converge, after the appropriate decomposition and interpolation. The constant deteriorates as the loss tends to zero. “Every positive loss” therefore cannot be replaced by “no loss” in a numerical experiment or a theorem statement.</p>
					<p>The lower example produces log power ${tex`1/p_c`}; the paper proves upper power ${tex`2/p_c`} through two annulus comparisons in the auxiliary plane. Showing equal shell masses does not prove that upper estimate or settle the gap. The existing two-circle figure visualizes the separate upper-bound mechanism.</p>
				</details>
				<div class="study-table"><table class="history">
					<tr><th>Technical setting</th><th>What the estimate explains</th><th>Additional work needed</th></tr>
					<tr><td>Wave solvers</td><td>A huge fixed-time peak may occupy a short time interval. Track spacetime norms, resolution and the smallest resolved wavelength together.</td><td>Discretization error, boundary reflections and variable wave speed are outside the Euclidean theorem.</td></tr>
					<tr><td>Fourier filtering</td><td>Time integration with an oscillating weight selects frequency shells. This is the bridge from wave estimates to Bochner–Riesz means.</td><td>Strict exponent ranges and the regularity of the cutoff still matter; a sharp ball cutoff is a different operator.</td></tr>
					<tr><td>Imaging and ray geometry</td><td>Fourier caps make tubes; many directions can overlap in a small region. Restriction and Kakeya estimates constrain this concentration.</td><td>A connection to stability analysis; a reconstruction algorithm for measured data needs a separate argument.</td></tr>
				</table></div>
				<p>The comparison with <a href="${BASE}deep/eth/#transfers">SAT exponent budgets</a> is useful: both arguments keep track of a small saving that can be spent later. In waves the saving must pay for summing scales; in algorithms it must pay for encoding and repeated calls. Dropping those costs can erase the result.</p>
				<p class="study-note">Primary location: the October 25 manuscript, Proposition 8.1 and Sections 6–9. This integral model isolates the lower-bound mechanism; the earlier Fourier-integration figure computes an actual bandlimited radial wave.</p>
			</section>

			<section id="status">
				<h2><small>10</small>Preprints, Lean and status</h2>
				<p><b>The September preprints.</b> A month before the October paper, OpenAI's math release posted four long preprints, each settling one case. None is formalized or refereed.</p>
				<table class="history">
					<tr><th>Date</th><th>Preprint</th><th>Claim</th></tr>
					<tr><td>23 Sep</td><td>${a(URL.kakeya3, 'The Kakeya maximal conjecture in three dimensions')} · 97 pp</td><td>"For every ${tex`\eps > 0`}, the maximal average over unit tubes of radius ${tex`\delta`} maps ${tex`L^3(\R^3)`} to ${tex`L^3(S^2)`} with norm at most ${tex`C_\eps\delta^{-\eps}`}."</td></tr>
					<tr><td>24 Sep</td><td>${a(URL.restriction, 'Elliptic capacity propagation and Fourier restriction to the sphere')} · 103 pp</td><td>The extension operator maps ${tex`L^\infty(S^2)`} to ${tex`L^p(\R^3)`} for every ${tex`p > 3`}: "the full conjectured open range, and the threshold ${tex`p = 3`} is sharp."</td></tr>
					<tr><td>24 Sep</td><td>${a(URL.smoothing3, 'Critical local smoothing for the three-dimensional wave equation')} · 165 pp</td><td>The critical ${tex`L^3`} estimate with every positive Sobolev loss, resolving Sogge's conjecture in dimension three.</td></tr>
					<tr><td>24 Sep</td><td>${a(URL.kakeya4, 'Every four-dimensional Kakeya set has full Hausdorff dimension')} · 175 pp</td><td>"No compactness or regularity assumption is imposed on the set or its witnessing line family."</td></tr>
				</table>
				<p>The October paper cites three of them (the ${tex`\R^3`} maximal bound, the ${tex`\R^4`} dimension theorem and the ${tex`S^2`} restriction estimate) as separate results; its own argument recovers all four statements, in every dimension.</p>
				<p id="lean"><b>What Lean checks.</b> The comparator challenge ${a(URL.lean, 'LocalSmoothing.lean')} states six theorems with <code>sorry</code> and "no definition holes"; Lean's Comparator tool checks that the solution file ${a(URL.solution, 'Comparator.lean')} proves exactly these statements with no <code>sorry</code> and only the axioms <code>propext</code>, <code>Quot.sound</code> and <code>Classical.choice</code>. The ${a(URL.leanDir, 'LocalSmoothing')} folder alone holds 73 Lean files; the proofs draw on the library's wider Fourier-analysis development, 683 files in all under <code>OAI/Analysis/Fourier</code>. Here is the main statement, verbatim with its line numbers, and the definitions it uses:</p>
				<pre class="lsm-lean">${leanHtml(LEAN_LS)}</pre>
				<ol class="lsm-lean-notes">
					<li><span>17</span><span><b>Space.</b> ${tex`\R^n`} with its Euclidean structure; Lebesgue measure is Mathlib's <code>volume</code>.</span></li>
					<li><span>19–24</span><span><b>Fourier convention.</b> ${tex`\hat f(\xi) = \int e^{-ix\cdot\xi}f(x)\,dx`} and inverse factor ${tex`(2\pi)^{-n}`}, the "angular frequency" convention of the paper (section 1.3). Both are Bochner integrals.</span></li>
					<li><span>26–28</span><span><b>The half wave.</b> ${tex`\texttt{halfWaveIntegral}\ t\ f = \mathcal F^{-1}[e^{-it|\xi|}\hat f]`}, which is ${tex`U(t)f`}, defined through Fourier integrals rather than as the solution of a PDE.</span></li>
					<li><span>30–31</span><span><b>Derivatives.</b> The Bessel potential ${tex`J^sf = \mathcal F^{-1}[(1+|\xi|^2)^{s/2}\hat f]`}.</span></li>
					<li><span>33–34</span><span><b>Time window.</b> Lebesgue measure on ${tex`\R^n \times [1, 2]`}: the ${tex`I`} of Theorem 1.1.</span></li>
					<li><span>85</span><span><b>Range.</b> Every ${tex`n \ge 2`}, every real ${tex`p \ge 2`} (so ${tex`p < \infty`} automatically), and either ${tex`\eps > 0`} or the lossless case ${tex`p = 2`}, ${tex`\eps = 0`}.</span></li>
					<li><span>86</span><span><b>One constant for all data.</b> ${tex`C > 0`} depends only on ${tex`n, p, \eps`}, and the data range over Schwartz functions, as in the paper.</span></li>
					<li><span>87–90</span><span><b>Finiteness.</b> ${tex`J^{s_+(p)+\eps}f \in L^p`} and the wave is in ${tex`L^p(\R^n \times [1,2])`}, so the inequality below is between finite numbers.</span></li>
					<li><span>91–95</span><span><b>The estimate.</b> ${tex`\|U(t)f\|_{L^p(\R^n\times[1,2])} \le C\,\|J^{\max(0,(n-1)/2 - n/p)+\eps}f\|_{L^p(\R^n)}`}: inequality (1.1), with ${tex`s_+(p)`} written out.</span></li>
				</ol>
				<p>And the Kakeya statements, with the definitions of tubes, the maximal function and Kakeya sets:</p>
				<pre class="lsm-lean">${leanHtml(LEAN_KAKEYA)}</pre>
				<ol class="lsm-lean-notes">
					<li><span>38–40</span><span><b>Surface measure</b> on ${tex`S^{n-1}`}, from Lebesgue measure by Mathlib's <code>toSphere</code> construction, pushed into ${tex`\R^n`}.</span></li>
					<li><span>54–59</span><span><b>Segments and tubes.</b> The unit segment ${tex`\{x + t\omega : |t| \le 1/2\}`} and its open ${tex`\delta`}-neighbourhood, a union of open balls.</span></li>
					<li><span>61–63</span><span><b>The maximal function.</b> ${tex`K_\delta f(\omega) = \sup_x |T|^{-1}\int_T |f|`} over tubes in direction ${tex`\omega`}, valued in ${tex`[0, \infty]`}.</span></li>
					<li><span>65–66</span><span><b>Kakeya set.</b> For every unit vector there is a whole unit segment in that direction inside ${tex`F`}. Nothing else is assumed about ${tex`F`}.</span></li>
					<li><span>120–125</span><span><b>Kakeya maximal.</b> ${tex`\|K_\delta f\|_{L^n(S^{n-1})} \le C_\eps\delta^{-\eps}\|f\|_{L^n(\R^n)}`} for ${tex`0 < \delta \le 1`}. This is the classical form of the conjecture, weaker than the paper's logarithmic Corollary 9.1.</span></li>
					<li><span>129–130</span><span><b>Kakeya sets.</b> ${tex`\dim_H F = n`} for every Kakeya set ${tex`F \subset \R^n`}, ${tex`n \ge 2`}. As the docstring says, no measurability is assumed: arbitrary subsets.</span></li>
				</ol>
				<p>The other four theorems state Bochner–Riesz boundedness for ${tex`\alpha > \max(n|1/p - 1/2| - 1/2, 0)`} and all ${tex`1 \le p \le \infty`}, spherical extension in the strict mixed range ${tex`b > 2n/(n-1)`}, ${tex`b > \tfrac{n+1}{n-1}a'`}, and Stein's square-function bound for ${tex`\alpha > \max(1/2, n(1/2 - 1/p))`}, defined with the actual radial derivative. <b>Not</b> in the formal statements: Theorem 1.2 and its logarithm, the logarithmic Kakeya and Nikodym bounds, the maximal Bochner–Riesz estimate, the cone, the paraboloid and Schrödinger, and the sharpness examples (although the folder has a <code>Sharpness</code> subfolder). As with ${a(URL.eth, 'the ETH claim')}, a green check certifies exactly the six statements above; here they are short and conventional, which is the best case for reading them against the paper.</p>
				<p><b>Status.</b> OpenAI announced the result on 26 October 2026, together with a claimed disproof of the Exponential Time Hypothesis and a claimed existence proof for Yang–Mills theory. According to OpenAI, the natural-language proof is dated 18 October and the Lean proof 19 October; the paper is dated 25 October. As of 29 October it is not peer reviewed, and an external audit has reportedly begun. In press coverage Alex Iosevich (Rochester) called it a "historic development".</p>
				<div class="columns">
					<div class="panel" style="--c: var(--accent)">
						<h3>Claimed</h3>
						<ul>
							<li>Local smoothing for the Euclidean wave equation in every ${tex`n \ge 2`}, with a logarithmic critical estimate</li>
							<li>Bochner–Riesz (also maximal), Stein's square function, restriction for sphere, cone and paraboloid in the open range, Schrödinger local smoothing</li>
							<li>Kakeya and Nikodym maximal bounds with a logarithmic loss; full Hausdorff dimension of all Kakeya sets</li>
							<li>Six of these statements machine-checked in Lean against a fixed comparator file</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Still open or unchecked</h3>
						<ul>
							<li>Independent human verification of the 59-page argument and of the September preprints</li>
							<li>The sharp power of the logarithm at ${tex`p_c`}, between ${tex`1/p_c`} and ${tex`2/p_c`}; the endpoints of the restriction and Bochner–Riesz ranges, which are not claimed</li>
							<li>Variable coefficients: on curved manifolds the problem is different, and some metrics need ${tex`p \ge 10/3`}</li>
							<li>The sharp logarithm in the Kakeya maximal bound, power ${tex`1 - 1/n`}; it would follow from a wave estimate with power ${tex`1/p_c`} for all data</li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources</h2>
				<ol class="sources">
					<li>OpenAI, ${a(URL.paper, 'Local smoothing for the Euclidean wave equation')}, preprint, 25 October 2026 (59 pp). Quotations on this page are from it.</li>
					<li>OpenAI, ${a(URL.lean, 'lean/ComparatorChallenges/LocalSmoothing.lean')} (statements) and ${a(URL.solution, 'OAI/Analysis/Fourier/LocalSmoothing/Comparator.lean')} (solution).</li>
					<li>OpenAI, ${a(URL.kakeya3, 'The Kakeya maximal conjecture in three dimensions')}, 23 September 2026.</li>
					<li>OpenAI, ${a(URL.restriction, 'Elliptic capacity propagation and Fourier restriction to the sphere')}, 24 September 2026.</li>
					<li>OpenAI, ${a(URL.smoothing3, 'Critical local smoothing for the three-dimensional wave equation')}, 24 September 2026.</li>
					<li>OpenAI, ${a(URL.kakeya4, 'Every four-dimensional Kakeya set has full Hausdorff dimension')}, 24 September 2026.</li>
					<li>${a(URL.aljazeera, 'AI makes discoveries in mathematics, computer science, physics, OpenAI says')}, Al Jazeera, 27 October 2026.</li>
					<li>${a(URL.yourstory, 'Coverage of the OpenAI announcement')}, YourStory, October 2026.</li>
					<li>C. D. Sogge, Propagation of singularities and maximal functions in the plane, Invent. Math. 104 (1991).</li>
					<li>L. Guth, H. Wang, R. Zhang, ${a(URL.gwz, 'A sharp square function estimate for the cone in ℝ³')}, Ann. of Math. 192 (2020).</li>
					<li>J. Bourgain, C. Demeter, The proof of the ℓ² decoupling conjecture, Ann. of Math. 182 (2015).</li>
					<li>T. Wolff, Local smoothing type estimates on L<sup>p</sup> for large p, GAFA 10 (2000); I. Łaba, T. Wolff, A local smoothing estimate in higher dimensions, J. Anal. Math. 88 (2002).</li>
					<li>Y. Heo, F. Nazarov, A. Seeger, Radial Fourier multipliers in high dimensions, Acta Math. 206 (2011).</li>
					<li>C. Gao, B. Liu, C. Miao, Y. Xi, Improved local smoothing estimate for the wave equation in higher dimensions, J. Funct. Anal. 284 (2023).</li>
					<li>S. Gan, D. He, X. Li, S. Wu, ${a(URL.ghlw, 'On local smoothing estimates for wave equations')}, arXiv:2502.05973.</li>
					<li>H. Wang, J. Zahl, ${a(URL.wz, 'Volume estimates for unions of convex sets, and the Kakeya set conjecture in three dimensions')}, arXiv:2502.17655 (2025).</li>
					<li>T. Tao, The Bochner–Riesz conjecture implies the restriction conjecture, Duke Math. J. 96 (1999).</li>
					<li>${a(URL.wiki, 'Kakeya set')}, Wikipedia.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The figures compute what they show, in the browser. Figures 1 and 9 evaluate the focusing wave by radial Fourier integration (the transform of the sphere tabulated per dimension; ${tex`L^2`} conservation holds to about 0.1%, a check shown in figure 1); at small ${tex`N`} the data's own Fourier tail reaches the origin, which is why figure 9 starts at ${tex`N = 32`}. Figure 5 evaluates every plane wave at complex points; figure 6 uses exact quaternion arithmetic; figures 7 and 8 solve the stated equations exactly (bisection, closed forms, quadrature). Figures 3 and 4 summarize the paper; the status colours in figure 3 for dimensions before 2026 are our reading of the literature. Descriptions of sections 2–7 of the paper are summaries; consult the paper for the precise hypotheses.</p>
			</section>
		</article>
	</div>
	${footHtml('localsmoothing')}`;

mountFigure('fig-focus', focusFigure);
mountFigure('fig-exponents', exponentsFigure);
mountFigure('fig-web', webFigure);
mountFigure('fig-caps', capsFigure);
mountFigure('fig-lightray', lightRayFigure);
mountFigure('fig-quat', quatFigure);
mountFigure('fig-determinant', determinantFigure);
mountFigure('fig-circles', circlesFigure);
mountFigure('fig-scaling', scalingFigure);
mountFigure('fig-shells', shellsFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
