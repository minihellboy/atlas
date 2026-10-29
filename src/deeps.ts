// The deep dives (/deep/<name>/), kept free of imports so the nav bar can
// list them without pulling in the timeline or the thumbnails

export interface DeepMeta {
	name: string; // /deep/<name>/
	title: string;
	label: string; // short name for the nav strip
	question: string; // the one question the page answers
	blurb: string;
	date: string; // of the main entry, for ordering
	entries: string[]; // timeline entry ids; the first is the main one
	thumb: string;
	thread?: string; // several entries telling one story share a thread name
}

export const deeps: DeepMeta[] = [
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
];
