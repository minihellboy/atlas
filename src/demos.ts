import type { DemoSetup } from './types';

// Registry of all demos, shared by the nav bar, the overview, the timeline and
// the lab. The order is the overview's reading order (row by row).

export type Status = 'classical' | 'preprint' | 'claim';
export type Section = 'lab' | 'timeline';

// Scene modules are discovered by file name, so src/scenes/<name>.ts is all a
// new demo needs besides its entry below
const scenes = import.meta.glob<{ setup: DemoSetup }>('./scenes/*.ts');

const scene = (name: string) => (): Promise<{ setup: DemoSetup }> => {
	const load = scenes[`./scenes/${name}.ts`];
	return load ? load() : Promise.reject(new Error(`scene "${name}" not found`));
};

export interface DemoMeta {
	name: string; // URL hash in /lab/#name
	label: string; // short nav label
	title: string;
	topic: string;
	blurb: string; // one or two lines for the overview card
	status: Status;
	context: string; // what the status refers to
	info: string; // HTML line shown on top of the lab view
	section: Section; // lab: the original grid; timeline: demos for the 2026 timeline
	load: () => Promise<{ setup: DemoSetup }>;
}

export const demos: DemoMeta[] = [
	{
		name: 'slerp',
		label: 'Slerp',
		title: 'Quaternion slerp',
		topic: 'Rotations',
		blurb: 'Interpolate between two orientations along a great circle of S³; short vs long path.',
		status: 'classical',
		context: 'Shoemake 1985',
		info: 'Quaternion slerp &mdash; drag to orbit, tweak in the panel',
		section: 'lab',
		load: scene('slerp'),
	},
	{
		name: 'hopf',
		label: 'Hopf',
		title: 'Hopf fibration',
		topic: 'Topology',
		blurb: 'S³ → S²: every point of the sphere lifts to a circle of quaternions; linked tori in R³.',
		status: 'classical',
		context: 'Hopf 1931',
		info: 'Hopf fibration &mdash; each circle is the set of unit quaternions that rotate ẑ to one point of S²; the same formula over ℍ and 𝕆 in <a href="#hopf8" style="pointer-events:auto;color:#6fb3f2">#hopf8</a>',
		section: 'lab',
		load: scene('hopf'),
	},
	{
		name: 'hopf8',
		label: 'Hopf ℍ, 𝕆',
		title: 'Hopf fibrations over ℂ, ℍ and 𝕆',
		topic: 'Topology',
		blurb: 'S¹⁵ → S⁸ with 7-sphere fibres: octonionic lines, not orbits; linking number one; S¹, S³, S⁷ framed by multiplication.',
		status: 'classical',
		context: 'Hopf 1931, Adams 1960',
		info: 'Hopf fibrations over ℂ, ℍ, 𝕆 &mdash; (a, b) ↦ (2 ā b, |a|² − |b|²); the fibre over a point is the line {(α, α s)}, a great S<sup>d−1</sup>',
		section: 'lab',
		load: scene('hopf8'),
	},
	{
		name: 'belt',
		label: 'Belt trick',
		title: 'Belt trick',
		topic: 'Topology',
		blurb: 'π₁(SO(3)) = Z/2: a 720° twist untwists with the object held fixed, a 360° one cannot.',
		status: 'classical',
		context: 'Dirac',
		info: 'Belt trick &mdash; π₁(SO(3)) = Z/2: a 360° twist cannot be undone with the object held fixed, a 720° twist can',
		section: 'lab',
		load: scene('belt'),
	},
	{
		name: 'clifford',
		label: 'Clifford',
		title: 'Rotors and Clifford algebras',
		topic: 'Algebra',
		blurb: 'Planes as bivectors, rotations as R v R̃ with R = exp(−Bθ/2): the even half of Cl(3) is ℍ, and the algebras repeat mod 8.',
		status: 'classical',
		context: 'Clifford 1878, Bott 1959',
		info: 'Rotors &mdash; a plane is a bivector B with B² = −1; R = e<sup>−Bθ/2</sup> rotates by v ↦ R v R̃, and 360° gives R = −1',
		section: 'lab',
		load: scene('clifford'),
	},
	{
		name: 'symplectic',
		label: 'Standard map',
		title: 'Chirikov standard map',
		topic: 'Dynamics',
		blurb: 'Area-preserving chaos on the torus: KAM circles break near K ≈ 0.9716.',
		status: 'classical',
		context: 'Chirikov, Greene',
		info: 'Chirikov standard map &mdash; an area-preserving (symplectic) map of the torus; click the surface to add an orbit',
		section: 'lab',
		load: scene('symplectic'),
	},
	{
		name: 'forms',
		label: 'Forms',
		title: 'Differential forms and Stokes',
		topic: 'Differential geometry',
		blurb: 'Forms as numbers on edges and faces: Stokes holds edge by edge, dθ is closed but not exact, and the Hopf monopole hides 2π.',
		status: 'classical',
		context: 'Stokes, Cartan, de Rham',
		info: 'Differential forms &mdash; a 1-form is its integral along every edge, dα its sum around every face; click the surface to move the region',
		section: 'lab',
		load: scene('forms'),
	},
	{
		name: 'forms3d',
		label: 'Forms 3D',
		title: 'grad, curl, div as cochains',
		topic: 'Differential geometry',
		blurb: 'The de Rham chain on tetrahedral meshes: exact divergence and Stokes theorems, Betti numbers of the cube, T³ and a tunnel, and harmonic fields.',
		status: 'classical',
		context: 'Whitney 1957, Dodziuk 1976',
		info: 'Forms in 3D &mdash; grad, curl, div as integer matrices on tetrahedra',
		section: 'lab',
		load: scene('forms3d'),
	},
	{
		name: 'zeta',
		label: 'Zeta',
		title: 'Riemann zeta strip',
		topic: 'Number theory',
		blurb: 'log|ζ| over the critical strip, zeros via Hardy Z(t), proven and claimed zero-free bands.',
		status: 'claim',
		context: 'quasi-RH claimed Oct 2026',
		info: 'Riemann zeta over the critical strip &mdash; height log|&zeta;(s)|, hue arg &zeta;(s); white dots are zeros on Re s = &frac12;',
		section: 'lab',
		load: scene('zeta'),
	},
	{
		name: 'unitdistance',
		label: 'Unit distance',
		title: 'Erdős unit distances',
		topic: 'Discrete geometry',
		blurb: 'How many pairs of n points can be exactly 1 apart? Lattices, exact counts, n^(4/3).',
		status: 'claim',
		context: 'disproof claimed May 2026',
		info: 'Erdős unit distance problem &mdash; lattices rescaled so their most popular distance √m is 1; pairs counted exactly',
		section: 'lab',
		load: scene('unitdistance'),
	},
	{
		name: 'kakeya',
		label: 'Kakeya',
		title: 'Kakeya needle',
		topic: 'Harmonic analysis',
		blurb: 'Turn a unit needle in ever smaller area (deltoid, Perron tree); tubes in every direction of R³.',
		status: 'preprint',
		context: 'Wang–Zahl 2025, Fields 2026',
		info: 'Kakeya needle problem &mdash; turning a unit needle in ever smaller area, and Kakeya sets in R³',
		section: 'lab',
		load: scene('kakeya'),
	},
	{
		name: 'fourcolor',
		label: 'Four colors',
		title: 'Four-coloring',
		topic: 'Graph theory',
		blurb: 'A spherical Voronoi map coloured step by step with greedy order and Kempe chain swaps.',
		status: 'preprint',
		context: 'new proof, arXiv 2026',
		info: 'Four-coloring a map on the sphere &mdash; greedy + Kempe chain swaps on a spherical Voronoi map',
		section: 'lab',
		load: scene('fourcolor'),
	},
	{
		name: 'percolation',
		label: 'Percolation',
		title: 'Percolation on Z³',
		topic: 'Probability',
		blurb: 'Open edges merge into a spanning cluster as p crosses p_c ≈ 0.2488; θ_L(p) curve.',
		status: 'preprint',
		context: 'sharpness, arXiv 2026',
		info: 'Percolation on Z³ &mdash; open edges in an L³ box, largest cluster in gold; θ<sub>L</sub>(p) jumps near p<sub>c</sub> (≈ 0.2488 bond, 0.3116 site)',
		section: 'lab',
		load: scene('percolation'),
	},
	{
		name: 'vortex',
		label: 'Vortex',
		title: 'Vortex filaments',
		topic: 'Fluid dynamics',
		blurb: 'Regularized Biot–Savart: self-propelling and leapfrogging rings, a knotted filament.',
		status: 'preprint',
		context: 'blowup preprints & claims 2026',
		info: 'Vortex filaments &mdash; regularized Biot&ndash;Savart dynamics of concentrated vorticity (an illustration, not a blowup simulation)',
		section: 'lab',
		load: scene('vortex'),
	},
	{
		name: 'condorcet',
		label: 'Condorcet',
		title: "Condorcet's paradox",
		topic: 'Social choice',
		blurb: 'Transitive voters, cyclic majority; the octahedron of pairwise statements and a Möbius band.',
		status: 'preprint',
		context: 'arXiv 2601.07283',
		info: "Condorcet's paradox &mdash; transitive voters, cyclic majority; click stacks to add voters (shift+click removes)",
		section: 'lab',
		load: scene('condorcet'),
	},
	// --- 2026 timeline -------------------------------------------------------
	{
		name: 'graham',
		label: 'Graham',
		title: 'Graham rearrangement',
		topic: 'Additive combinatorics',
		blurb: 'Order nonzero residues mod p so that all partial sums are distinct; random order + repair.',
		status: 'preprint',
		context: 'Sauermann–Pham, Feb 2026',
		info: "Graham's rearrangement conjecture &mdash; every set of nonzero residues mod p has an ordering with distinct partial sums (proved for large p)",
		section: 'timeline',
		load: scene('graham'),
	},
	{
		name: 'cycles',
		label: 'Cycle cover',
		title: 'Cycle double cover',
		topic: 'Graph theory',
		blurb: 'Every bridgeless graph has a family of cycles covering each edge exactly twice.',
		status: 'preprint',
		context: 'OpenAI, Jul 2026, Lean',
		info: 'Cycle double cover &mdash; a list of cycles that uses every edge of a bridgeless graph exactly twice',
		section: 'timeline',
		load: scene('cycles'),
	},
	{
		name: 'boltzmann',
		label: 'Boltzmann',
		title: 'Hard spheres → Boltzmann',
		topic: 'Kinetic theory',
		blurb: "Elastic billiard balls forget their start: speeds relax to Maxwell, Boltzmann's H falls.",
		status: 'classical',
		context: 'Deng–Hani–Ma, Fields 2026',
		info: 'Hard-sphere gas &mdash; reversible collisions, irreversible statistics: the speed histogram relaxes to the Maxwell&ndash;Boltzmann law',
		section: 'timeline',
		load: scene('boltzmann'),
	},
	{
		name: 'crouzeix',
		label: 'Crouzeix',
		title: "Crouzeix's conjecture",
		topic: 'Matrix analysis',
		blurb: '‖p(A)‖ ≤ 2·max over the numerical range W(A) of |p|, for every polynomial p.',
		status: 'preprint',
		context: 'S. Jin, Jul 2026',
		info: "Crouzeix's conjecture &mdash; the numerical range W(A) controls every polynomial in A up to the factor 2",
		section: 'timeline',
		load: scene('crouzeix'),
	},
	{
		name: 'ehrhart',
		label: 'Ehrhart',
		title: 'Ehrhart volume bound',
		topic: 'Geometry of numbers',
		blurb: 'Convex bodies whose centroid is their only interior lattice point have volume ≤ (n+1)ⁿ/n!.',
		status: 'preprint',
		context: 'upper bound, Aug 2026, Lean',
		info: "Ehrhart's volume conjecture &mdash; a convex body whose centroid is its only interior lattice point has volume at most (n+1)<sup>n</sup>/n!",
		section: 'timeline',
		load: scene('ehrhart'),
	},
	{
		name: 'sendov',
		label: 'Sendov',
		title: "Sendov's conjecture",
		topic: 'Complex analysis',
		blurb: 'Roots in the unit disk: each root has a critical point within distance 1.',
		status: 'preprint',
		context: 'Aug 2026, Lean; Tao',
		info: "Sendov's conjecture &mdash; if all roots of p lie in |z| &le; 1, every root has a root of p&prime; within distance 1. Drag the roots",
		section: 'timeline',
		load: scene('sendov'),
	},
	{
		name: 'sandwich',
		label: 'Sandwich',
		title: 'Sandwich conjecture',
		topic: 'Random graphs',
		blurb: 'A random regular graph squeezed between two binomial random graphs, layer by layer.',
		status: 'preprint',
		context: 'Montgomery–Behague–Iľkovič',
		info: 'Sandwich conjecture &mdash; G(n,p<sub>1</sub>) &sube; G<sub>n,d</sub> &sube; G(n,p<sub>2</sub>), coupled edge by edge',
		section: 'timeline',
		load: scene('sandwich'),
	},
];

export const sectionDemos = (section: Section): DemoMeta[] => demos.filter((d) => d.section === section);

export const findDemo = (name: string): DemoMeta | undefined => demos.find((d) => d.name === name);

export const statusLabel: Record<Status, string> = {
	classical: 'classical',
	preprint: 'preprint',
	claim: 'claim',
};
