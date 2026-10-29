import { deeps } from './deeps';
import { findDemo, sectionDemos } from './demos';
import './nav.css';

// One-line top bar shared by every page: brand, Overview, Timeline, the Deep
// and Lab menus (everything, on every page), then a strip for the current
// context: the demos of the current section in the lab, the deep dives on a
// deep page
const BASE = import.meta.env.BASE_URL;

export const NAV_HEIGHT = 36;

export type Page = 'overview' | 'timeline' | 'lab' | 'deep';

export function mountNav(page: Page, current: string | null = null, note = ''): HTMLElement {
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

	// A page link with a drop-down list; hover or keyboard focus opens it
	const menu = (parent: Element, href: string, label: string, active: boolean, fill: (drop: HTMLElement) => void): void => {
		const wrap = document.createElement('div');
		wrap.className = 'menu';
		link(wrap, href, `${label}<span class="caret">▾</span>`, active);
		const drop = document.createElement('div');
		drop.className = 'drop';
		fill(drop);
		wrap.appendChild(drop);
		parent.appendChild(wrap);
	};
	const heading = (parent: Element, text: string): void => {
		const h = document.createElement('p');
		h.textContent = text;
		parent.appendChild(h);
	};

	link(nav, BASE, '<b>Quaternions</b> Lab', false, 'brand');

	const pages = document.createElement('div');
	pages.className = 'pages';
	link(pages, BASE, 'Overview', page === 'overview');
	link(pages, `${BASE}timeline/`, 'Timeline 2026', page === 'timeline');
	menu(pages, `${BASE}deep/`, 'Deep dives', page === 'deep', (drop) => {
		for (const d of deeps) link(drop, `${BASE}deep/${d.name}/`, d.title, page === 'deep' && d.name === current);
		link(drop, `${BASE}deep/`, 'All deep dives →', page === 'deep' && !current, 'all');
	});
	menu(pages, `${BASE}#demos`, 'Lab', page === 'lab', (drop) => {
		drop.classList.add('cols');
		for (const [section, label] of [['lab', 'Classical'], ['timeline', '2026']] as const) {
			const col = document.createElement('div');
			heading(col, label);
			for (const d of sectionDemos(section)) link(col, `${BASE}lab/#${d.name}`, d.title, page === 'lab' && d.name === current);
			drop.appendChild(col);
		}
	});
	nav.appendChild(pages);

	const links = document.createElement('div');
	links.className = 'links';
	if (page === 'lab' && current) {
		for (const demo of sectionDemos(findDemo(current)?.section ?? 'lab')) {
			link(links, `${BASE}lab/#${demo.name}`, demo.label, demo.name === current).title = demo.title;
		}
	} else if (page === 'deep') {
		for (const d of deeps) link(links, `${BASE}deep/${d.name}/`, d.label, d.name === current).title = d.title;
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
