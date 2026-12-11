# Advanced quasi-RH figures: formulas checked against the originals

Source: `openai/math` at `4eaee87548250b2682affda7d05d947c05554bae`.
Long manuscript = September 30, 199 numbered pages; short manuscript = October 5,
49 numbered pages. Page numbers below are printed manuscript page numbers. The
local PDFs are in `research/papers/quasirh/`.

**Extraction warning:** `pdftotext` loses several conjugation bars. The formulas
below for local compensation were checked against rendered pages 53 and 108–110.

## Primary generators and an actual finite sextic character

The current convention is correct: an ideal coprime to 3 has exactly one generator
congruent to 1 modulo 3 (long p.10; short p.4). In coordinates a+b omega:

```
norm(a,b) = a*a - a*b + b*b
(a,b)*(c,d) = (a*c-b*d, a*d+b*c-b*d)
primary(a,b) iff a == 1 (mod 3) and b == 0 (mod 3)
units = [(1,0),(-1,0),(0,1),(0,-1),(-1,-1),(1,1)]
```

Multiplication by the six units produces all associates. Exactly one is primary
when the norm is not divisible by 3. Examples:

- (2,0) normalizes to (-2,0), norm 4.
- (5,0) normalizes to (-5,0), norm 25.
- (3,1) normalizes to (-2,-3), norm 7.
- The conjugate of (-2,-3) is (1,3), also primary, in the other ideal above 7.

A primary prime generator can itself be a rational integer: -5 is such an example,
because 5 is inert. Avoid suggesting that prime-ideal generators are never rational.

An actual paper-compatible finite character: take pi=1+3 omega, norm 7. Reduction
mod pi sends omega to 2 in F7. The sixth root zeta6=1+omega maps to 3, which is a
primitive root of F7. Therefore

```
residue 3^k mod7, k=0..5: [1,3,2,6,4,5]
chi_pi(3^k mod7) = exp(i*pi*k/3)
chi_pi(0) = 0
```

This is the sextic symbol from long §4.1, p.11, on the rational residue classes.
Its sixth power is the unit indicator, including at exponent zero or negative
exponents under the manuscript's zero-extension convention. This model can support
both the hexagon illustration and exact Fourier-transform examples.

## Local prime compensation: exact cancellation plus an error

Long §12, equation (12.5), pp.86–87, modifies the physical probe at each selected
prime p, Q=Np, by

```
conj(eta(p)) I_{eta;p}(X,Y,Z*Q) - Q^(-3/2) I_eta(X/Q,Y/Q,Z).
```

`I_{eta;p}` restricts the completed index A to p|A. The prime slots have disjoint
supports; every slot's original size remains fixed when another slot rescales the
probe. Products of these two-term operations give the finite subset expansion.

For an unramified row p not dividing u, put v=chi_p(u), so |v|=1. Write s for
the manuscript's Mellin variable x, to distinguish it from the endpoint amplitude
ratio. The local variables are (long p.53):

```
V = Q^(-6*z)
W = v*Q^(-w)
D = eta(p)*conj(v)*Q^(-s)
P = 1/(1-V) + W/(1-W) + Pstar
H = P*(1-V)*(1-W)/(1-D)
E = Pstar + D
```

The selected multiplier, initially where the quotient is defined, is (16.1):

```
B = conj(eta(p))*Q^s*Pstar/P - Q^(-w).
```

The leading main term is **-conj(v)**, not -v. The simple cancellation inside
the derivation is

```
-conj(v) + (conj(v)-Q^(-w))
    + (conj(v)-Q^(-w))*W/(1-W) = 0,
```

because the last term equals Q^(-w). This is an exact three-vector demonstration
for any v on the sixth roots, Q>1 and real w>0. For example, v=1, Q=25, w=1
gives -1 + 24/25 + 1/25 = 0. With complex v, the same identity holds; the display
can show the three vectors closing.

**What remains:** this cancellation does not make the full expression exactly
-conj(v). There are V-, D- and E-dependent errors. Equation (16.8), pp.109–110,
gives the exact residual:

```
G + conj(v)*H = (1-V)*(1-W)/(1-D) * (
    (conj(v)-Q^(-w))*(V/(1-V)-D)
    + (conj(eta(p))*Q^s+conj(v)-Q^(-w))*E
)
```

Here G is the quotient-free replacement (16.2):

```
G = ((conj(eta(p))*Q^s-Q^(-w))*(1-V)*(1-W)*Pstar
     -Q^(-w)*(1-V*W))/(1-D).
```

On the quotient locus G=HB. Unlike B's raw formula, G remains holomorphic at
zeros of P or H in the stated Euler regions. The complete correction (16.3) is
assembled using G and the unselected H factors; globally dividing by H is not
legitimate. This is a valuable toggle: show the tempting quotient and the actual
expression the proof continues.

To calculate a full finite local example, specialize all unit phases to 1 and
s=w=z=1. This is an algebraic specialization, not a claim that a particular small
prime lies in the proof's fixed identity ray class. With V=Q^-6, W=D=Q^-1 and
R=Q^-8, the j=0 case of Lemma 7.1 (7.11), p.53, is

```
Pstar = ((R*(1-1/Q)-(Q-1)*Q^-2*V)/(1-V)-D+W*R)/(1-R).
```

All quantities are rational when Q is an integer. For Q=25:

```
H ≈ 1.001666666508845
B ≈ -1.0383361063258896
B+1 ≈ -0.03833610632588946
G+H ≈ -0.03839999983038234
```

The two formulas for G and for G+H agree exactly under rational arithmetic.
This example shows a genuine residual, rather than depicting perfect cancellation
of the entire Euler factor. As Q increases, the residual in this specialization
shrinks. The uniform analytic error bound is a further theorem, Proposition 16.1.

At ramified p|u, v=0 and the above inverse-v demonstration is inapplicable. The
main term vanishes, and the six-valuation table must be used. Do not set 1/0=0
inside these derived formulas. Keeping nonunit zero masks is essential.

## Simultaneous witnesses and their two moment budgets

The common row is a character psi, not two independent random variables. Long
Proposition 8.3, pp.59–60, produces at a selected zero two centrally normalized
polynomials with the same character and the same twist height:

```
M_r = U^(-r/2) sum_n mu(n)*psi(n)*W(n/U^r)
S_m = U^(-m/2) sum_n psi(n)*V(n/U^m).
```

The sums are over ideals, with their norm in the weights; smooth norm twists,
zero masks and fixed data are suppressed in this display. With delta=2a-1>0,
losses suppressed, the detector supplies

```
r <= t, r+m >= t, 0 <= m <= 1/2,
|M_r|^2 >= U^(delta*r), |S_m|^2 >= U^(delta*m), 1 <= t <= 3/2.
```

These are asymptotic inequalities with constants and epsilon losses, not literal
constant-one finite inequalities. The bound m<=1/2 follows by comparing the
product lower bound with the reflected upper bound involving min(m,1-m).

At row-width exponent one and selected prime-slot total length z:

- Inverse second moment, Lemma 17.1, pp.114–115:
  `sum_rows |M_r Qslots|^2 << U^(1+eps)` if `r+2z<1` and `2r+8z<3`,
  each with a fixed positive margin. Slot supports are disjoint, row-independent,
  with product-form coefficients. No mesh condition is needed for this estimate.
- Plain moment, Lemma 18.1, pp.153–154:
  `sum_rows |S_m^2 Qslots|^2 << U^(1+eps)` when `2m+6*kappa*z<=1`.
  Positive slots must be individually sufficiently short, with specified character
  coefficients, and the inducing row character lies outside a fixed finite family
  Theta. At z=0 the statement excludes only principal inducing characters and has
  no restriction on the bounded lengths. Here `kappa=2*beta_star-1` in the final
  application; replacing it everywhere by 5/6 loses a needed refinement.

If the selected slots contribute squared amplitude at least U^(2qz), dividing
these total budgets by the witnesses' squared sizes gives the row-count exponents
in Proposition 19.2, p.183:

```
R_inverse = 1 - delta*r - 2*q*z
R_plain   = 1 - 2*delta*m - 2*q*z.
```

The factor **2 delta m** comes from |S_m|^4. Using |S_m|^2 gives the wrong plain
count. Here q is mean prime amplitude, not the conductor. Its range is
`0<=q<=delta/2`. A budget diagram can show why both witnesses improve the count.

The supremal capacities are `zM=(1-r)/2` and `zP=(1-2m)/(6*kappa)`.
For the inverse estimate choose z strictly below zM; at zero capacity use the
separate unmarked bound, not the marked lemma with a vanishing margin.
For r>=1, the unmarked inverse exponent is
`1-5/6+(5/6-delta)*r`, equation (19.3), p.184.

Implementable exponent example:

```
delta=1/2, x=q/delta=1/4, Delta=beta_star-7/8=1/100,
kappa=77/100, t=6/5,
r=359/455 ≈0.789011, m=187/455≈0.410989,
zM=48/455≈0.105495, zP=270/7007≈0.038533.
```

At the supremal capacities (displayed as limits), inverse exponent is
527/910≈0.579121 and plain exponent is 40597/70070≈0.579378. A positive decrement
of the inverse capacity gives a slightly larger admissible exponent. The plain
capacity's Delta-dependence explains the small mismatch. This is parameter
accounting for the actual theorem, not a finite numerical verification of its
moment inequalities.

## Endpoint certificate and crossing diagram

Long Proposition 19.2, pp.183–185, defines alpha=5/6 and

```
Dx = 3-17*x/9
Px = (2-8*x/9)*(1-x)
Rshort(t) = 1-delta + delta*Px/Dx*(3/2-t)
L(t)      = 1-delta + (alpha-delta)*(t-1).
```

The ideal crossing (20.8), p.192, is

```
J = (alpha-delta)*Dx + delta*Px
t = 1 + delta*Px/(2*J)
Rstar = Rshort(t) = L(t)
      = 1-delta + (alpha-delta)*delta*Px/(2*J).
```

For 0<=delta<=5/6 and 0<=x<=1/2, J stays positive. At delta=5/6, t=3/2;
the zero-capacity case is handled by the unmarked moment. The actual row-count
exponent has an additional Delta/4 and arbitrarily small losses; Rstar is the
ideal baseline.

At h=13/16 the high exponent relative to C(7/8) is

```
Estar = -1/48 + 2*delta/3 + x*delta/6 - (13/16)*(1-Rstar).
```

Lemma 20.2, pp.192–193, proves a uniform margin by setting y=1/2-x and v=51+41y:

```
10368*v*J*(-Estar)
  = (3+5*y)*((4*v*delta-79)^2+49)
    +4*y*(4*v*delta*((1+3*y)*(15+32*y)*delta+9-13*y)
           +265+3485*y).
```

All terms are nonnegative; `9-13y>=5/2`, `v<=17(3+5y)` and `J<=5/2` yield
`-Estar>=49/440640>1/10000`. The existing exact polynomial script verifies all
coefficients. A graph over a grid is only illustrative; this identity proves the
inequality on the continuous rectangle. The final proof still must allocate the
analytic losses and height factors, which Proposition 20.3 does on pp.194–197.
