import { demos } from './demos';
import './nav.css';

// One-line top bar shared by the overview and the lab
const BASE = import.meta.env.BASE_URL;

export const NAV_HEIGHT = 36;

export function mountNav(current: string | null, note = ''): HTMLElement {
	const nav = document.createElement('nav');
	nav.className = 'topnav';

	const brand = document.createElement('a');
	brand.className = 'brand' + (current === null ? ' active' : '');
	brand.href = BASE;
	brand.innerHTML = '<b>Quaternions</b> Lab';
	nav.appendChild(brand);

	const links = document.createElement('div');
	links.className = 'links';
	for (const demo of demos) {
		const a = document.createElement('a');
		a.href = `${BASE}lab/#${demo.name}`;
		a.textContent = demo.label;
		a.title = demo.title;
		if (demo.name === current) a.className = 'active';
		links.appendChild(a);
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
