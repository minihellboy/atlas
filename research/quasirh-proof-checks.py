"""Exact checks of two finite calculations in the quasi-RH manuscripts.

This checks exponent arithmetic and the polynomial certificate in Lemma 20.2.
It does not check the analytic estimates that feed that certificate.
Run: python3 research/quasirh-proof-checks.py
"""

from fractions import Fraction as F


def add(*polynomials):
    result = {}
    for polynomial in polynomials:
        for key, value in polynomial.items():
            result[key] = result.get(key, 0) + value
    return {key: value for key, value in result.items() if value}


def mul(left, right):
    result = {}
    for (i, j), a in left.items():
        for (k, ell), b in right.items():
            key = (i + k, j + ell)
            result[key] = result.get(key, 0) + a * b
    return {key: value for key, value in result.items() if value}


def scale(polynomial, coefficient):
    return {key: value * coefficient for key, value in polynomial.items()}


def constant(value):
    return {(0, 0): F(value)}


# A monomial key is (power of y, power of delta).
y = {(1, 0): F(1)}
delta = {(0, 1): F(1)}
v = add(constant(51), scale(y, 41))
p = add(constant(7), scale(y, 18), scale(mul(y, y), 8))
j = add(
    constant(185), scale(y, 170),
    mul(add(constant(-138), scale(y, 12), scale(mul(y, y), 96)), delta),
)

# 10368 v J (-E*) from the preceding equation on manuscript p.193.
left = mul(v, add(
    scale(mul(j, add(constant(1), mul(add(constant(3), scale(y, 8)), delta))), 2),
    scale(mul(mul(add(constant(F(5, 6)), scale(delta, -1)), delta), p), -468),
))
square_base = add(scale(mul(v, delta), 4), constant(-79))
right = add(
    mul(add(constant(3), scale(y, 5)), add(mul(square_base, square_base), constant(49))),
    scale(mul(y, add(
        mul(scale(mul(v, delta), 4), add(
            mul(mul(add(constant(1), scale(y, 3)), add(constant(15), scale(y, 32))), delta),
            constant(9), scale(y, -13),
        )),
        constant(265), scale(y, 3485),
    )), 4),
)
assert left == right, 'Equation (20.9): polynomial coefficients differ'
assert F(49, 440640) > F(1, 10000)
print('PASS: equation (20.9), all 12 nonzero coefficients agree exactly')
print('PASS: 49/440640 > 1/10000')

# Equation (3.2) of the October 5 manuscript, including theta's coefficient.
# Test the affine coefficients exactly, rather than a grid of example values.
main_constant = (F(2) - F(1, 6)) / 2
main_theta = (F(1) - F(1, 6)) / 2
error_constant = F(1) - F(1, 6)
error_theta = -F(1, 6)
assert (main_constant, main_theta) == (F(11, 12), F(5, 12))
assert (error_constant, error_theta) == (F(5, 6), -F(1, 6))
assert main_constant > error_constant and main_theta > error_theta
print('PASS: amplification exponents 11/12 + 5 theta/12 and 5/6 - theta/6')

# The affine Mellin powers must match their respective low estimates.
assert F(11, 12) - F(2, 3) == F(1, 4)
assert F(7, 8) - F(11, 16) == F(3, 16)
assert F(17, 48) / 2 + F(1, 8) / 12 == F(3, 16)
print('PASS: Part I and Part II Mellin normalization exponents')
