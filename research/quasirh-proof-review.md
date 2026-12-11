# Quasi-Riemann: proof-reading notes and finite checks

Checked 15 November 2026 against publisher commit
`4eaee87548250b2682affda7d05d947c05554bae`. This is a targeted audit of the
statements, proof organization, extraction of the 11/12 exponent, the continuation
argument and the final finite 7/8 certificate. It is **not** an independent
verification of every analytic lemma in the 49- and 199-page manuscripts.

## Sources and exact scope

- [September 30 manuscript, 199 pages](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/preprints/The-Quasi-Riemann-Hypothesis-September-30-2026/paper.pdf):
  Theorem 1.1, p.4, asserts nonvanishing for every finite-order Hecke L-function
  over Q(sqrt(-3)) and every Dirichlet L-function in Re(s)>7/8, allowing the
  principal pole at s=1. It does not exclude zeros on Re(s)=7/8.
- [October 5 manuscript, 49 pages](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/preprints/The-Quasi-Riemann-Hypothesis-October-5-2026/paper2.pdf):
  Theorem 1.1, p.2, asserts the corresponding half-plane Re(s)>11/12. This is a
  separate, shorter proof with a different presentation, not the stronger theorem.
- Local downloaded PDFs and extracted texts: `research/papers/quasirh/`.
  `manifest.json` records their immutable URLs and SHA-256 hashes.

For zeta, the functional equation and conjugation convert Re(s)>theta
nonvanishing into `1-theta <= Re(rho) <= theta` for nontrivial zeros. Thus the
closed band boundaries in the visualization are correct. This is not the full RH,
which requires Re(rho)=1/2. The theorem's width is independent of height and
character conductor; constants in intermediate estimates may depend on a fixed
character. Uniform width and uniform numerical implied constants are different.

## A teaching route through the shorter proof

### 1. Turn nonvanishing into cancellation

For Re(s)>1, the Euler product has reciprocal

`1/L_K(s,nu) = sum_n mu(n) nu(n) / N(n)^s`.

The ideal Möbius function is zero on ideals divisible by a prime square and
alternates sign with the number of distinct prime factors. The problem becomes
showing that its smoothed signed sum is substantially smaller than its number of
terms. For a smooth compactly supported W, let

`A_1(D) = sum_n mu(n) nu(n) W(N(n)/D)`.

Finite excluded Euler factors are part of the precise definition. They are
nonzero in Re(s)>0 and do not change the target zero-free region. The desired
bound is `A_1(D) = O(D^(11/12+epsilon))` for every epsilon>0.

This is a useful explanatory bridge: a zero of L is a pole of its reciprocal;
enough cancellation makes a Mellin integral for that reciprocal holomorphic in a
larger region. A numerical partial sum cannot prove the necessary all-scale bound.

### 2. Make many copies of the difficult sum

The arithmetic is in the Eisenstein integers `O=Z[omega]`, omega a primitive cube
root of unity, with norm `N(a+b omega)=a^2-ab+b^2`. Sextic characters take values
among the sixth roots of unity on units and are **zero on nonunits**. Introduce

`A_u(D) = sum_n mu(n) nu(n) (u/n)_6 W(N(n)/D)`.

Proposition 3.1, p.11, proves the crucial mean-square estimate for
`H=D^(1+vartheta)`, `0<vartheta<=1/10`:

`sum_(0<N(u)<=H) |A_u(D)|^2 << D^(1+epsilon) H`.

Heuristically, there are order-H rows and each has mean squared size order-D,
the scale of square-root cancellation. This is a proved analytic input of the
manuscript, not an assumption of probabilistic independence.

For a prime ideal with primary generator p, the row u=p^6 has character value
one unless p divides n, where it has value zero. Hence, for N(p) near Y,

`A_(p^6)(D) = A_1(D) + O(D/Y)`.

There are order `Y/log(Y)` such primes, and their sixth powers fit in the row
range if `Y=H^(1/6)`. Those rows are many approximate copies of the same signal.
Their nonnegative squared magnitudes must fit inside the total mean-square bound.
This is the source of the saving; taking the absolute value of each term before
summing would destroy it.

### 3. Derive 11/12, including the error

Equation (3.2), p.11, after absorbing logarithms into D^epsilon, gives

`|A_1(D)|^2 << D^(2+vartheta+epsilon)/Y + D^2/Y^2`

`= D^(11/6+5 vartheta/6+epsilon) + D^(5/3-vartheta/3)`.

After taking square roots, the first exponent is `11/12+5 vartheta/12`, and the
second is `5/6-vartheta/6`. The first dominates. Given any requested positive
exponent loss, choose vartheta small enough and then choose the loss in the
mean-square estimate. Do not substitute vartheta=0 into Proposition 3.1: it
requires a strictly positive value, and the recursion depth worsens as it shrinks.

The arithmetic behind the limit is `1/2 + (5/6)/2 = 11/12`. It does **not** say
that replacing sixth powers with fourth powers yields 7/8; one would need an
entirely different family estimate for that manipulation to be legitimate.

### 4. Why does the mean-square estimate hold?

The short paper's §§4–7 carry the real difficulty:

1. Expand the square and apply Poisson summation to the row variable. The finite
   Fourier transforms produce sextic Gauss sums. Gauss–Jacobi identities convert
   the Möbius coefficients into cubic Gauss-sum coefficients. Shared divisors of
   columns introduce extra indices that cannot simply be dropped.
2. Recognize these coefficients in Kubota's cubic theta function. Its automorphic
   transformation is available for completed indices `n b^3`, not just squarefree
   n. Completing the index set supplies that transformation law.
3. Under the theta transform, the key local character becomes quadratic:
   `chi^(-1) chi^(-2) = chi^(-3) = chi^3`. This is equation (2.14), p.7; the exact
   local cases and zero-on-nonunit factors are in (6.5), p.24. The quadratic large
   sieve is stronger here than the generic higher-order estimate.
4. Remove the added cube factors by Möbius inversion. Completion is a sum whose
   terms can cancel: bounding the complete sum does not bound its b=1 part.
   Equation (2.18), p.8, and (5.8), p.19, perform the actual inversion.
5. Small cube divisors are controlled directly by the completed estimate. Larger
   divisors are transferred to smaller mean squares using two Poisson transforms.
   The full family includes an auxiliary squarefree index f; the simplified
   two-parameter diagram should be explicitly labeled as the outline.

The completed estimate is Proposition 5.2, p.19, proved in §6. The transfer is
Proposition 5.4, p.21, proved in §7. These are substantive analytic bottlenecks,
not consequences of the elementary amplification illustration.

### 5. The recursion is organized to terminate

The precise family E(H,X,F) uses the target size Sigma=XF and hypothesis
`H <= Sigma D^(-kappa)`. Proposition 5.4 supplies smaller parameters with

`H' <= H L/(Sigma F)`, `H'/Sigma' <= H/Sigma`, and `Sigma' <= L`.

The cube cutoff is `H_c^3=min(X,X^2/H^2)`. In a nonempty remainder,
`L=X/N(b)^3` and `N(b)>H_c`, so

`H' < H(H/Sigma)^2 <= D^(-2 kappa) H`.

Section 5.5, pp.21–22, proves the result by induction in successive ranges
`H <= D^(j kappa)`, starting with H<=1 where counting suffices. The base range,
strict decrease, enlarged support interval and derivative-order increase are all
explicit. The inspected argument does not simply assume the same estimate at
the same scale. This checks the induction structure, not all hypotheses of its
two analytic inputs.

### 6. Close the analytic loop

Section 3, p.12, gives a particularly clean contradiction. If rho were a zero
with Re(rho)>11/12, choose a nonzero nonnegative smooth phi supported in (1,2)
and `W(y)=y^(-rho) phi(y)`. Then `W_hat(rho)=integral phi(y)dy/y>0`.

The cancellation bound makes
`M_W(s)=integral_0^infinity A_1(D) D^(-s) dD/D` holomorphic in Re(s)>11/12.
Initially in Re(s)>1, termwise integration identifies it with
`W_hat(s)/L_K^S(s,nu)`. Meromorphic continuation gives
`L_K^S(s,nu) M_W(s)=W_hat(s)` throughout the larger half-plane. At rho the left
side is zero and the right side is positive, a contradiction. The custom W
prevents an accidental cancellation of the proposed pole by a zero of W_hat.

Base change then transfers to Dirichlet L-functions through
`L_K(s,chi o N)=L(s,chi)L(s,chi chi_-3)` up to nonzero local factors. The possible
principal pole at s=1 is handled separately using classical nonvanishing.

## What changes in the stronger paper?

The September 30 manuscript first proves an 11/12 half-plane in Part I, then
uses it in Part II. Its 7/8 proof is not the short manuscript's amplification
argument with new constants.

- A completed cubic-theta probe has two representations: a reflected expression
  that can be bounded directly and a Poisson expression containing the reciprocal
  of the target L-function in its principal row.
- Part II uses selected prime factors to cancel an unwanted local Euler
  contribution, changes the two averaging scales, and controls nonprincipal rows
  by two distinct estimates: an inverse second moment (§17) and a moment of
  products of plain polynomials (§18). These use separate finite inductions.
- The zero detector supplies both a large inverse polynomial and a large plain
  polynomial with the same character and height. Their simultaneous constraints
  reduce the permissible row count (§19).
- The final combination must preserve every power saving and the order in which
  constants, prime slots, height cutoffs and derivative orders are chosen (§20).

Proposition 2.1, pp.8–9, states the common analytic principle. If beta_star is the
supremum of the rightmost zero locations over the whole character family, the
probe J and reciprocal signal f obey bounds with exponents
`C(sigma_0)+omega` and `C(beta_star)-sigma`, respectively. Here
`0<omega<beta_star-sigma_0` and sigma>0 must be independent of the target.
Then f gains a common positive exponent and Mellin inversion continues every
reciprocal across a common distance to the left of beta_star. Some family's zero
must lie in that distance by the definition of supremum, giving a contradiction.
No assumption that the supremum is attained is needed. The proof explicitly uses
Fourier inversion on Re(s)=2 rather than moving a contour across an unknown zero.

The affine shifts differ: Part I has `C(s)=s-2/3`, so `C(11/12)=1/4`; Part II has
`C(s)=s-11/16`, so `C(7/8)=3/16`. Treating their normalized probes as identical
would conceal a real part of the stronger proof.

## A finite piece of the stronger argument checked exactly

Lemma 20.2, pp.192–193, gives a polynomial positivity certificate for the ideal
endpoint exponent. Set `y=1/2-x`, `v=51+41y`, with `0<=y<=1/2` and
`0<=delta<=5/6`. Its equation (20.9) decomposes `10368 v J (-E*)` into a positive
square expression and terms that are nonnegative on that rectangle. In particular,
`9-13y>=5/2`, `v<=17(3+5y)` and `J<=5/2` yield

`-E* >= 49/440640 > 1/10000`.

`quasirh-proof-checks.py` independently expands both sides as bivariate
polynomials over exact rational numbers. All 12 nonzero coefficients agree. It
also checks the 11/12 exponent arithmetic and the two Mellin shifts. This is an
exact check of a finite calculation. It does not prove the moment bounds, row
counts or analytic error estimates feeding the certificate.

Proposition 20.3, pp.194–197, allocates the remaining errors before choosing the
target, then permits target-dependent height parameters and thresholds. This
distinction is essential to the common-family contradiction; a saving that shrank
arbitrarily with the target would not suffice.

## Audit conclusion and exposition boundaries

No contradiction was found in the inspected amplification, Mellin continuation,
induction structure, statement-to-band conversion or exact endpoint polynomial.
This targeted reading does not certify either complete proof. In particular the
theta cusp calculation, common-divisor bookkeeping, all uniformity assertions in
the transfer and moment lemmas, and the full dependency chain of the Lean proof
require their own checks. The separate Lean audit records what was fetched and
whether any formal build was actually run.

The page should let readers inspect three different things: a numerical zeta
picture, exact elementary mechanisms that explain an exponent, and the original
analytic/formal proof sources. A finite picture of zeros and a positive polynomial
certificate are useful, inspectable parts of the explanation, but neither stands
in for the full theorem.
