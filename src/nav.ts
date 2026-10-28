import { sectionDemos, type Section } from './demos';
import './nav.css';

// One-line top bar shared by the overview, the timeline and the lab: brand,
// the two pages, then the demos of the current section
const BASE = import.meta.env.BASE_URL;

export const NAV_HEIGHT = 36;

export type Page = 'overview' | 'timeline' | 'lab' | 'deep';

export function mountNav(page: Page, current: string | null, section: Section, note = ''): HTMLElement {
	const nav = document.createElement('nav');
	nav.className = 'topnav';

	const link = (parent: Element, href: string, label: string, active: boolean, className = ''): HTMLAnchorElement => {
		const a = document.createElement('a');
		a.href = href;
		a.innerHTML = label;
		a.className = [className, active ? 'active' : ''].filter(Boolean).join(' ');
		parent.appendChild(a);
		return a;
	};

	link(nav, BASE, '<b>Quaternions</b> Lab', false, 'brand');

	const pages = document.createElement('div');
	pages.className = 'pages';
	link(pages, BASE, 'Overview', page === 'overview');
	link(pages, `${BASE}timeline/`, 'Timeline 2026', page === 'timeline' || page === 'deep');
	nav.appendChild(pages);

	const links = document.createElement('div');
	links.className = 'links';
	for (const demo of sectionDemos(section)) {
		link(links, `${BASE}lab/#${demo.name}`, demo.label, demo.name === current).title = demo.title;
	}
	nav.appendChild(links);

	if (note) {
		const span = document.createElement('span');
		span.className = 'note';
		span.textContent = note;
		nav.appendChild(span);
	}

	document.body.prepend(nav);
	return nav;
}
