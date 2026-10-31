// The deep dives (/deep/<name>/), kept free of imports so the nav bar can
// list them without pulling in the timeline or the thumbnails

export interface DeepMeta {
	name: string; // /deep/<name>/
	title: string;
	label: string; // short name for the nav strip
	question: string; // the one question the page answers
	blurb: string;
	date: string; // of the main entry, for ordering
	entries: string[]; // timeline entry ids; the first is the main one (empty for foundations)
	thumb: string;
	thread?: string; // several entries telling one story share a thread name
	// Foundations pages explain classical background rather than a 2026
	// result: they have no timeline entry, no status ladder, an area of their
	// own and may name lab demos directly
	kind?: 'foundations';
	area?: string;
	demos?: string[];
}

export const deeps: DeepMeta[] = [
	{
		name: 'e8',
		title: 'Why E₈?',
		label: 'E₈',
		question: 'Why do E<sub>8</sub> and the Leech lattice pack spheres best, and what do 120 golden quaternions and the Monster have to do with it?',
		blurb: 'Hurwitz integers and icosians, the 600-cell, the McKay graph, E₈ from 240 icosians, theta series and the magic function, the Golay code, the Leech lattice and moonshine.',
		date: '2026-03-15',
		entries: ['e8'],
		thumb: 'e8',
	},
	{
		name: 's6',
		title: 'Is the 6-sphere complex?',
		label: 'S⁶',
		question: 'Which spheres can be complex manifolds, why do the octonions give S<sup>6</sup> a structure that is almost but not quite complex, and what was claimed in August 2026?',
		blurb: 'The Cayley–Dickson ladder, the Fano plane and G₂, J(v) = x × v on S² and S⁶, holomorphic spheres, and the Nijenhuis tensor, computed at a point and found again in complex forms as the piece of d that makes ∂̄² ≠ 0.',
		date: '2026-08-24',
		entries: ['s6'],
		thumb: 's6',
	},
	{
		name: 'elliptic',
		title: 'Elliptic curves of rank ≥ 31',
		label: 'Rank 31',
		question: 'How do you prove that 31 rational points on a cubic curve are independent, and why is proving there are no more so much harder?',
		blurb: 'The chord-and-tangent law, heights, Mazur’s fifteen torsion groups, E(𝔽ₚ) and Sato–Tate, every rank record re-certified by characters mod p, 2-Selmer groups and Ш, Mestre–Nagao sums.',
		date: '2026-08-23',
		entries: ['elliptic'],
		thumb: 'elliptic',
	},
	{
		name: 'unitdistance',
		title: 'The unit distance conjecture falls',
		label: 'Unit distance',
		question: 'How can n points in the plane have n<sup>1+ε</sup> pairs at distance exactly 1, beating every grid?',
		blurb: 'Erdős’s grid, CM fields of growing degree, unit-modulus elements in every embedding, and the shadow of a high-dimensional lattice.',
		date: '2026-05-15',
		entries: ['unitdistance'],
		thumb: 'unitdistance',
	},
	{
		name: 'borsuk',
		title: 'Sixty-four pieces are not enough',
		label: 'Borsuk',
		question: 'Why can a set in ℝ<sup>63</sup> need 65 pieces of smaller diameter, and how did one extra point lower the record from 64?',
		blurb: 'Pál’s hexagon, diameter graphs, x ⊗ x and Frankl–Wilson, exact record counts, the G₂(4) graph built from PG(2, 16), and the 321st point in ℚ(√222).',
		date: '2026-05-26',
		entries: ['borsuk'],
		thumb: 'borsuk',
	},
	{
		name: 'jacobian',
		title: 'The Jacobian conjecture fails in dimension 3',
		label: 'Jacobian',
		question: 'How can a polynomial map preserve volume everywhere and still cover space three times?',
		blurb: 'An explicit degree-7 map of ℂ³ with Jacobian −2 that sends three points to one; its fibres, a cubic and the surface where preimages escape to infinity.',
		date: '2026-07-20',
		entries: ['jacobian'],
		thumb: 'jacobian',
	},
	{
		name: 'koethe',
		title: 'Köthe’s conjecture is false',
		label: 'Köthe',
		question: 'How can two nil left ideals add up to something that is not nil?',
		blurb: 'Weighted shifts on an infinite staircase, a nil algebra on two generators, and a 2×2 matrix whose powers never die.',
		date: '2026-09-14',
		entries: ['kothe'],
		thumb: 'koethe',
	},
	{
		name: 'navierstokes',
		title: 'Finite-time blowup for Navier–Stokes',
		label: 'Navier–Stokes',
		question: 'Two AI-assisted teams, twelve hours apart: what was proved about forced fluid blowup, and what did the Lean files certify?',
		blurb: 'Forced blowup for Euler and Navier–Stokes, the priority dispute, and the gap between paper and Lean statement.',
		date: '2026-09-07',
		entries: ['navierstokes', 'eulerforced', 'translation'],
		thumb: 'blowup',
		thread: 'Navier–Stokes saga',
	},
	{
		name: 'kls',
		title: 'The KLS conjecture',
		label: 'KLS',
		question: 'Why can every convex body be cut almost optimally by a hyperplane, in every dimension?',
		blurb: 'A flat cut is nearly the best cut of a convex body, by a factor independent of dimension; proved by two groups in October 2026.',
		date: '2026-10-04',
		entries: ['kls'],
		thumb: 'kls',
	},
	{
		name: 'threesum',
		title: 'Truly subquadratic 3SUM',
		label: '3SUM',
		question: 'How did 3SUM and all-pairs shortest paths fall below their conjectured barriers?',
		blurb: 'Saving n^0.0008 breaks two load-bearing conjectures of fine-grained complexity; the reductions and what falls with them.',
		date: '2026-10-05',
		entries: ['threesum'],
		thumb: 'threesum',
	},
	{
		name: 'localsmoothing',
		title: 'Local smoothing in every dimension',
		label: 'Local smoothing',
		question: 'How much does a focusing wave really grow, and how did a quaternionic Monge–Ampère equation answer it in every dimension?',
		blurb: 'Sogge’s conjecture and the chain to Bochner–Riesz, restriction and Kakeya; imaginary light rays, a positive conserved tensor, and the determinant that produces 2n/(n−1).',
		date: '2026-10-26',
		entries: ['localsmoothing', 'harmonic3d'],
		thumb: 'localsmoothing',
		thread: 'Local smoothing',
	},
	{
		name: 'eth',
		title: 'The Exponential Time Hypothesis',
		label: 'ETH',
		question: 'Two labs claim 3-SAT in 2<sup>o(n)</sup> time. What exactly is proved, and what does it buy an engineer?',
		blurb: 'A live SAT bench, the Lean statement line by line, both algorithms in miniature, and the crossover points.',
		date: '2026-10-26',
		entries: ['eth'],
		thumb: 'eth',
	},
	{
		name: 'yangmills',
		title: 'Yang–Mills and QCD exist',
		label: 'Yang–Mills',
		question: 'What does it mean for a quantum gauge theory to exist, and what was claimed in October 2026?',
		blurb: 'Lattice gauge fields with SU(2) (unit quaternion) links, what "exists" means, and why the mass gap is still open.',
		date: '2026-10-26',
		entries: ['yangmills'],
		thumb: 'yangmills',
	},
	{
		name: 'spin',
		title: 'Spin(4) = S³ × S³ and triality',
		label: 'Spin(4)',
		question: 'Why is every rotation of four-space a pair of unit quaternions, and why does Spin(8) have three different 8-dimensional representations that a symmetry permutes?',
		blurb: 'The double cover S³ → SO(3), v ↦ q_L v q̄_R factored from a random matrix, two angles and Clifford translations, self-dual 2-forms and the instanton, the D₄ diagram turning, and g(xy) = g₁(x) g₂(y) solved live.',
		date: '2026-10-31',
		entries: [],
		thumb: 'spin',
		kind: 'foundations',
		area: 'Geometry',
		demos: ['slerp', 'belt', 'clifford', 'hopf', 'hopf8'],
	},
	{
		name: 'flt',
		title: 'Fermat’s Last Theorem, end to end',
		label: 'FLT',
		question: 'How does an equation about whole numbers turn into a statement about elliptic curves and modular forms, and what did the 2026 Lean proof actually check?',
		blurb: 'Fermat’s descent, the Frey curve and its discriminant, point counts matching η-products, level lowering to Γ₀(2) where the genus is 0, and the dependency graph of the formal proof.',
		date: '2026-09-04',
		entries: ['flt'],
		thumb: 'fermat',
	},
	{
		name: 'primegaps',
		title: 'Large gaps between primes',
		label: 'Prime gaps',
		question: 'How do you prove that consecutive primes can be far apart, and what changed in a sieve that had stood since 1938?',
		blurb: 'Record gaps from a live sieve, covering an interval with residue classes, Jacobsthal’s function computed exactly, Rankin’s smooth numbers, and the 2026 tilted sieve.',
		date: '2026-08-26',
		entries: ['primegaps'],
		thumb: 'primegaps',
	},
];
