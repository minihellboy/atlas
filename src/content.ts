import { demos, findDemo, type DemoMeta } from './demos';
import type { Thumb } from './overview/thumbs/svg';
import { fourcolor, kakeya, unitdistance, zeta } from './overview/thumbs/analysis';
import { condorcet, percolation, vortex } from './overview/thumbs/misc';
import { belt, hopf, slerp, symplectic } from './overview/thumbs/rotations';
import { deeps, type DeepMeta } from './deeps';
import { entries, type Entry } from './timeline/entries';

// One registry for the three views of a topic: the timeline card (what
// happened, where it stands), the lab demo (play with it) and the deep dive
// (understand it). Entries name their demos; deep dives name their entries;
// everything else (counts, cross-links, related lists) is derived here.

export { deeps, type DeepMeta } from './deeps';

// --- Thumbnails -----------------------------------------------------------------

// The overview's demo thumbnails plus every src/timeline/thumbs/<name>.ts
// (exporting `thumb`); names never collide
const modules = import.meta.glob<{ thumb: Thumb }>('./timeline/thumbs/*.ts', { eager: true });
export const thumbs: Record<string, Thumb> = { slerp, hopf, belt, symplectic, zeta, unitdistance, kakeya, fourcolor, percolation, vortex, condorcet };
for (const path in modules) thumbs[path.slice('./timeline/thumbs/'.length, -'.ts'.length)] = modules[path].thumb;

// A demo's thumbnail: the overview one if it has one, else the timeline one of the same name
export const demoThumb = (demo: DemoMeta): Thumb | undefined => thumbs[demo.name];

// --- Lookups --------------------------------------------------------------------

export const findDeep = (name: string): DeepMeta | undefined => deeps.find((d) => d.name === name);

export const findEntry = (id: string): Entry | undefined => entries.find((e) => e.id === id);

export const deepFor = (entryId: string): DeepMeta | undefined => deeps.find((d) => d.entries.includes(entryId));

// Every deep dive an entry links to: the one it belongs to first, then the
// foundations pages that explain its background
export const deepsFor = (entryId: string): DeepMeta[] => {
	const main = deepFor(entryId);
	return [...(main ? [main] : []), ...deeps.filter((d) => d !== main && d.explains?.includes(entryId))];
};

export const entryDemos = (e: Entry): DemoMeta[] => (e.demos ?? []).map((name) => findDemo(name)!).filter(Boolean);

export const demoEntries = (demoName: string): Entry[] => entries.filter((e) => e.demos?.includes(demoName));

// The main entry of a deep dive carries its status ladder; foundations pages have none
export const deepEntry = (deep: DeepMeta): Entry | undefined => (deep.entries.length ? findEntry(deep.entries[0]) : undefined);

// Demos linked to a deep dive through its entries or named directly, without repeats
export const deepDemos = (deep: DeepMeta): DemoMeta[] => [
	...new Set([...deep.entries.flatMap((id) => entryDemos(findEntry(id)!)), ...(deep.demos ?? []).map((name) => findDemo(name)!).filter(Boolean)]),
];

// Entries that are results (asides comment on a thread and are not counted)
export const results = entries.filter((e) => !e.aside);

export { demos, entries };
