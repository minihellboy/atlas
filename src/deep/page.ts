import type { Thumb } from '../overview/thumbs/svg';
import { labHref } from '../demos';
import { deepDemos, deeps, findDeep, findEntry } from '../content';
import type { Entry } from '../timeline/entries';
import { gluePunctuation } from '../tex';
import { whenVisible } from './figure';

// Page scaffolding shared by the deep dives: the status ladder from the
// timeline entry, the contents list, figure mounting, the hero thumbnail and
// the reading progress / active-section tracking

export type Sections = [id: string, title: string][];

const RUNGS: [keyof Entry['ladder'], string][] = [
	['announced', 'announced'],
	['checked', 'checked'],
	['formalized', 'Lean'],
	['published', 'published'],
];

export const ladderHtml = (entry: Entry | undefined): string =>
	!entry
		? '<div class="ladder"><span class="rung foundations on">foundations</span></div>'
		: `<div class="ladder">${RUNGS.map(([k, label], i) => `<span class="rung r${i} ${entry.ladder[k] ? 'on' : ''}">${label}</span>`).join('')}</div>`;

export const tocHtml = (sections: Sections): string =>
	`<nav class="toc"><p>Contents</p><ol>${sections.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>`;

// A failing figure logs and leaves the rest of the page intact
export function mountFigure(id: string, fn: (host: HTMLElement) => void): void {
	try {
		fn(document.getElementById(id)!);
	} catch (error) {
		console.error(`figure ${id} failed`, error);
	}
}

const BASE = import.meta.env.BASE_URL;

// Closing block shared by every deep dive: its timeline cards, its lab demos
// and the other deep dives
export function footHtml(name: string): string {
	const deep = findDeep(name)!;
	const cards = [...deep.entries, ...(deep.explains ?? [])].map((id) => findEntry(id)!).sort((a, b) => a.date.localeCompare(b.date));
	const demos = deepDemos(deep);
	const others = deeps.filter((d) => d !== deep);
	const col = (title: string, items: string[]): string => (items.length ? `<div><p>${title}</p>${items.join('')}</div>` : '');
	return `
	<footer class="deep-foot">
		<div class="related">
			${deep.kind === 'foundations' ? col('Foundations', [`<span>${deep.area ?? 'Background'}: classical mathematics behind the timeline’s results</span>`]) : ''}
			${col(deep.thread ? `Timeline · ${deep.thread}` : 'Timeline', cards.map((e) => `<a href="${BASE}timeline/#${e.id}">${e.title}</a>`))}
			${col('In the lab', demos.map((d) => `<a href="${labHref(d)}">${d.title}</a>`))}
			${col('Other deep dives', others.map((d) => `<a href="${BASE}deep/${d.name}/">${d.title}</a>`))}
		</div>
		<a class="back" href="${BASE}deep/">← All deep dives</a>
	</footer>`;
}

export function heroThumb(host: HTMLElement, thumb: Thumb): void {
	const update = thumb(host);
	// Reduced motion: one still frame, as on the overview and the timeline
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) update(3);
	else whenVisible(host, (t) => update(t));
}

// Expects a .progress bar and a .toc built by tocHtml inside app; called last,
// once the figures are mounted, so it also tidies line breaks around formulas
export function trackReading(app: HTMLElement, sections: Sections): void {
	gluePunctuation(app);
	const progress = app.querySelector<HTMLElement>('.progress')!;
	const tocLinks = new Map([...app.querySelectorAll<HTMLAnchorElement>('.toc a')].map((a) => [a.hash.slice(1), a]));
	const onScroll = (): void => {
		const max = document.documentElement.scrollHeight - innerHeight;
		progress.style.width = `${(scrollY / Math.max(1, max)) * 100}%`;
		let current = sections[0][0];
		for (const [id] of sections) if (document.getElementById(id)!.getBoundingClientRect().top < 140) current = id;
		for (const [id, a] of tocLinks) a.classList.toggle('active', id === current);
	};
	addEventListener('scroll', onScroll, { passive: true });
	onScroll();
}
