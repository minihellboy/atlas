# Hilbert's sixth (/deep/hilbert6/): sources

What was read for the page, with versions, and which claims come from where.

## Primary sources read in full text (PDF, layout text)

- **Deng, Hani, Ma, "Long time derivation of the Boltzmann equation from hard sphere dynamics", arXiv:2408.07818v3** (https://arxiv.org/abs/2408.07818v3; v1 14 Aug 2024, v2 14 Nov 2024, v3 18 Jul 2025).
  - Theorem 1 (R^d, d >= 2, grand canonical ensemble, the bound by eps^theta, uniform in t <= t_fin and s <= |log eps|): the aside in Section 7.
  - Remark 1.5: t_fin below t_sing; t_fin ~ log|log eps| for global solutions; the canonical ensemble also works with a longer proof. Used in Sections 7 and 10.
  - Section 1.3 (time layering 1.3.1, cumulants 1.3.2 and (1.20)-(1.21), the reversibility obstruction to induction in a Banach norm 1.3.3, partial time expansion, molecules 1.3.4, the counting and size bounds (1.23)-(1.24) and truncation with Lambda and Gamma 1.3.5, cutting and the elementary molecules {3}, {33}, {4} 1.3.6): the method subsections of Section 7.
  - Definitions 3.1 and 3.13 (molecule; recollision number as circuit rank): Sections 4-5 and Figures 4-5.
  - Section 1.4.3 (fluctuations as a future direction): Section 10.
- **Deng, Hani, Ma, "Hilbert's sixth problem: derivation of fluid equations via Boltzmann's kinetic theory", arXiv:2503.01800v1** (https://arxiv.org/abs/2503.01800v1; 3 Mar 2025).
  - Section 1.1: both Hilbert quotations (the second is the one on the page), the role of Grad, the survey "restricted to either short times, or small (near-vacuum) solutions, or various linearized settings", and the argument that the hydrodynamic limit needs a long-time derivation.
  - Theorem 1 (T^d, d = 2, 3; condition (1.16) on alpha, A, t_fin); Remark 1.5(1) (d >= 4 believed true), 1.5(2) (improving t_fin seems hard).
  - Proposition 1.6 (Gallagher-Tristani: incompressible NSF, alpha = 1/delta, times delta^{-1} T_fin, error delta^{3/2}); Theorem 2 (empirical u, rho in probability, velocity cut-off eps^{-kappa}, condition (1.24), E(N) ~ eps^{-(d-1)} delta^{-1}).
  - Proposition 1.8 (Caflisch / Guo-Jang-Jiang Hilbert expansion F0...F6); Theorem 3 (compressible Euler, error O(delta)). The paper refers to "the Euler equation (1.19)" in Theorem 3, apparently meaning (1.40).
  - Section 1.4 (torus: double collisions, failure of the Burago-Ferleger-Kononenko bound).
  - Reference list: bibliographic details for Lanford 1975, Illner-Pulvirenti 1986/1989, Hilbert 1912, Nishida 1978, Caflisch 1980, De Masi-Esposito-Lebowitz 1989, Bardos-Ukai 1991, Bardos-Golse-Levermore 1991/1993, Golse-Saint-Raymond 2004, Guo-Jang-Jiang 2009, Gallagher-Tristani 2020, Bodineau-Gallagher-Saint-Raymond 2017. These are cited on the page as listed there; the originals were not read.
- **Gallagher, Saint-Raymond, Texier, "From Newton to Boltzmann: hard spheres and short-range potentials", arXiv:1208.5753v2** (https://arxiv.org/abs/1208.5753v2; v1 28 Aug 2012, v2 15 Jan 2013).
  - Abstract ("a fraction of the average time of first collision"); Theorem 4 (hard spheres, convergence in the sense of observables); formula (6.2.1) (iterated Duhamel); Remark 5.1.5 (explicit lower bound on the time); Section 15.1 (the time restriction comes from the uniform a priori estimates, not the term-by-term convergence). Section 6 of the page.

## Read in abstract only (arXiv API)

- Hua, arXiv:2609.29566v2 (periodic long-time limit, d >= 4).
- Deng, Jiang, Wu, arXiv:2611.20208v1 (short-range potentials; "boxes"; multi-particle collisions).
- Bruned, Clarisse, arXiv:2609.38061v1 (molecule reduction as a Kruskal-type traversal).
- Gao, arXiv:2504.06297v1 (comment: dilute limit, argues the problem remains open for dense fluids).
- Bodineau, Gallagher, Saint-Raymond, Simonella, arXiv:2201.04514v1 (long-time fluctuations at equilibrium).

## Numerical constants and other references

- Montanero, Santos, arXiv:cond-mat/0002398v1: the converged Boltzmann viscosity of hard disks, 1.022 (mkT/pi)^{1/2}/(2 sigma), citing Gass (1971), and the Enskog viscosity formula used in `etaEnskog2D`. Gass, J. Chem. Phys. 54 (1971) 1898-1902 confirmed by search, not read.
- Henderson, Mol. Phys. 30 (1975) 971-972: Z = (1 + eta^2/8)/(1 - eta)^2 for hard disks, from which chi = (1 - 7 phi/16)/(1 - phi)^2. Confirmed by search.
- Bird, Phys. Fluids 6 (1963) 1518; Wagner, J. Stat. Phys. 66 (1992) 1011-1044: confirmed by search.
- First Sonine viscosity: eta_0 = (d+2) Gamma(d/2)/(8 pi^{(d-1)/2}) sqrt(T)/eps^{d-1}, i.e. 5/(16 eps^2) sqrt(T/pi) in 3D (the classical Chapman-Cowling value) and 1/(2 eps) sqrt(T/pi) in 2D. Verified independently by Monte Carlo of the linearised collision integral (nu_eta/nu = 1 in 2D, 4/5 in 3D), which the page and the tests recompute.
- Chapman-Cowling, Cercignani-Illner-Pulvirenti, Enskog 1922 and Maxwell 1860 are cited for standard background; their texts were not consulted for this page.

## What the figures recompute

Event-driven hard-disk dynamics on the unit torus (math.ts `DiskGas`), Bird's no-time-counter DSMC (`HomogeneousDSMC`), backward clusters and circuit ranks, the Lanford bound and branching probabilities, the collision integral, and the shear-wave viscosity. Nothing on the page tests the estimates of the theorems.

## entries.ts

The 'fields' entry (2026-07-23) says Deng with Hani and Ma proved hard spheres obey the Boltzmann equation for as long as its solution exists, Lanford had only short times, and carried this to the fluid equations. Consistent with the sources above; no discrepancy found.
