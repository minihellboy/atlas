import type { DemoSetup } from './types';

// Registry of all demos, shared by the nav bar, the overview and the lab.
// The order is the overview's reading order (row by row).

export type Status = 'classical' | 'preprint' | 'claim';

export interface DemoMeta {
	name: string; // URL hash in /lab/#name
	label: string; // short nav label
	title: string;
	topic: string;
	blurb: string; // one or two lines for the overview card
	status: Status;
	context: string; // what the status refers to
	info: string; // HTML line shown on top of the lab view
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
		load: () => import('./scenes/slerp'),
	},
	{
		name: 'hopf',
		label: 'Hopf',
		title: 'Hopf fibration',
		topic: 'Topology',
		blurb: 'S³ → S²: every point of the sphere lifts to a circle of quaternions; linked tori in R³.',
		status: 'classical',
		context: 'Hopf 1931',
		info: 'Hopf fibration &mdash; each circle is the set of unit quaternions that rotate ẑ to one point of S²',
		load: () => import('./scenes/hopf'),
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
		load: () => import('./scenes/belt'),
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
		load: () => import('./scenes/symplectic'),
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
		load: () => import('./scenes/zeta'),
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
		load: () => import('./scenes/unitdistance'),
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
		load: () => import('./scenes/kakeya'),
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
		load: () => import('./scenes/fourcolor'),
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
		load: () => import('./scenes/percolation'),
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
		load: () => import('./scenes/vortex'),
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
		load: () => import('./scenes/condorcet'),
	},
];

export const findDemo = (name: string): DemoMeta | undefined => demos.find((d) => d.name === name);

export const statusLabel: Record<Status, string> = {
	classical: 'classical',
	preprint: 'preprint',
	claim: 'claim',
};
