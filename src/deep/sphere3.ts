// Points and weighted circle orbits on S³ ⊂ ℂ², free of DOM code so the tests can load it

export type V4 = [number, number, number, number];

// The point (cos η·e^{iα}, sin η·e^{iβ}) of S³, as (Re z, Im z, Re w, Im w)
export const spherePoint = (eta: number, alpha: number, beta: number): V4 =>
	[Math.cos(eta) * Math.cos(alpha), Math.cos(eta) * Math.sin(alpha), Math.sin(eta) * Math.cos(beta), Math.sin(eta) * Math.sin(beta)];

// The orbit of λ·(z, w) = (λᵖz, λ^q w) through (η, 0, β₀), at λ = e^{is}
export const orbitPoint = (p: number, q: number, eta: number, beta0: number, s: number): V4 => spherePoint(eta, p * s, beta0 + q * s);
