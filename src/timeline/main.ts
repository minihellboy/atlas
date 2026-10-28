import { findDemo } from '../demos';
import { mountNav } from '../nav';
import { runThumbs, type Running } from '../overview/runner';
import { fourcolor, kakeya, unitdistance, zeta } from '../overview/thumbs/analysis';
import { condorcet, percolation, vortex } from '../overview/thumbs/misc';
import { belt, hopf, slerp, symplectic } from '../overview/thumbs/rotations';
import type { Thumb } from '../overview/thumbs/svg';
import { entries, kindLabel, originLabel, type Area, type Entry, type Ladder, type Origin } from './entries';
import './timeline.css';

const BASE = import.meta.env.BASE_URL;
const TODAY = '2026-10-28';

mountNav('timeline', null, 'timeline');

// Timeline thumbnails are discovered by file name (src/timeline/thumbs/<name>.ts
// exporting `thumb`); the overview's thumbnails can be reused by name too
const modules = import.meta.glob<{ thumb: Thumb }>('./thumbs/*.ts', { eager: true });
const thumbs: Record<string, Thumb> = { slerp, hopf, belt, symplectic, zeta, unitdistance, kakeya, fourcolor, percolation, vortex, condorcet };
for (const path in modules) thumbs[path.slice('./thumbs/'.length, -'.ts'.length)] = modules[path].thumb;

const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (date: string): number => Number(date.slice(5, 7)) - 1;
const day = (date: string): number => Number(date.slice(8, 10));
const dateLabel = (e: Entry): string => (e.approx ? MONTHS[month(e.date)].slice(0, 3) : `${MONTHS[month(e.date)].slice(0, 3)} ${day(e.date)}`);

// Position in the year, 0..1, for the ribbon
const yearPos = (date: string): number => (month(date) + (day(date) - 0.5) / 31) / 12;

const RUNGS: [keyof Ladder, string, string][] = [
	['announced', 'announced', 'preprint, announcement or public post'],
	['checked', 'checked', 'independent experts reviewed or re-proved it in public'],
	['formalized', 'Lean', 'machine-checked proof'],
	['published', 'published', 'peer-reviewed journal version'],
];

const AREAS: Area[] = ['Number theory', 'Combinatorics', 'Geometry', 'Analysis', 'Probability', 'Physics & PDE', 'Algebra', 'Complexity'];
const ORIGINS: Origin[] = ['human', 'ai-assisted', 'ai'];

// --- Page --------------------------------------------------------------------

const count = (pred: (e: Entry) => boolean): number => entries.filter(pred).length;

const app = document.getElementById('app')!;
app.innerHTML = `
	<header class="hero">
		<div class="hero-text">
			<p class="eyebrow">Timeline · January – October 2026</p>
			<h1>A year of proofs</h1>
			<p class="lede">${entries.length} results from 2026, each with where it stands: announced, checked by experts, machine-checked in Lean, or published.
			${count((e) => !!e.demo)} have an interactive demo in the lab. ${count((e) => e.origin !== 'human')} involved AI.</p>
		</div>
		<div class="ladder-legend">
			${RUNGS.map(([, label, help], i) => `<div><span class="rung on r${i}"></span><b>${label}</b><span>${help}</span></div>`).join('')}
		</div>
	</header>
	<div class="ribbon">
		<div class="track">
			${MONTHS.map((m, i) => `<span class="month" style="left:${(i / 12) * 100}%">${m.slice(0, 3)}</span>`).join('')}
			<span class="today" style="left:${yearPos(TODAY) * 100}%" title="today, ${TODAY}"></span>
			<span class="cursor"></span>
		</div>
		<div class="filters">
			<div class="chips" data-group="area">${AREAS.filter((a) => entries.some((e) => e.area === a))
				.map((a) => `<button data-value="${a}">${a}</button>`)
				.join('')}</div>
			<div class="chips" data-group="origin">${ORIGINS.map((o) => `<button data-value="${o}" class="o-${o}">${originLabel[o]}</button>`).join('')}</div>
			<button class="toggle" data-group="demo">with demo</button>
		</div>
	</div>
	<main class="spine"></main>
	<footer>Statuses are a snapshot of public reporting on ${TODAY}; they are not a verdict on any proof. Demos illustrate the statements, not the proofs.</footer>`;

const spine = app.querySelector<HTMLElement>('.spine')!;
const track = app.querySelector<HTMLElement>('.track')!;
const running: Running[] = [];
const cards = new Map<string, HTMLElement>();

// Entries on the same day sit side by side in the ribbon
const sameDay = new Map<string, number>();

let currentMonth = -1;
for (const e of sorted) {
	const m = month(e.date);
	if (m !== currentMonth) {
		currentMonth = m;
		const h = document.createElement('h2');
		h.className = 'month-head';
		h.innerHTML = `<span>${MONTHS[m]}</span>`;
		h.dataset.month = String(m);
		spine.appendChild(h);
	}
	const card = renderEntry(e);
	spine.appendChild(card);
	cards.set(e.id, card);

	const dot = document.createElement('a');
	dot.className = `dot k-${e.kind} o-${e.origin}`;
	dot.href = `#${e.id}`;
	const x = yearPos(e.date);
	dot.style.left = `${x * 100}%`;
	const k = sameDay.get(e.date) ?? 0;
	sameDay.set(e.date, k + 1);
	dot.style.setProperty('--shift', `${k * 11}px`);
	dot.title = `${dateLabel(e)} · ${e.title}`;
	dot.dataset.id = e.id;
	track.appendChild(dot);
}

function renderEntry(e: Entry): HTMLElement {
	const article = document.createElement('article');
	article.className = `entry k-${e.kind} o-${e.origin}`;
	article.id = e.id;
	article.dataset.area = e.area;
	article.dataset.origin = e.origin;
	article.dataset.demo = e.demo ? '1' : '';

	const demo = e.demo ? findDemo(e.demo) : undefined;
	// The thumbnail opens the deep dive if there is one, else the lab demo
	const href = e.deep ? `${BASE}deep/${e.deep}/` : demo ? `${BASE}lab/#${demo.name}` : '';
	const thumb = e.thumb ? thumbs[e.thumb] : undefined;
	const ladder = RUNGS.map(([key, label, help], i) => `<span class="rung r${i} ${e.ladder[key] ? 'on' : ''}" title="${help}">${label}</span>`).join('');

	article.innerHTML = `
		<div class="when"><time datetime="${e.date}">${dateLabel(e)}</time><span class="node"></span></div>
		<div class="body ${thumb ? 'has-thumb' : ''}">
			<div class="text">
				<div class="tags"><span class="kind">${kindLabel[e.kind]}</span><span>${e.area}</span><span class="origin">${originLabel[e.origin]}</span></div>
				<h3>${e.title}</h3>
				<p class="statement">${e.statement}</p>
				<p class="story">${e.story}</p>
				<p class="who">${e.who}</p>
				<div class="ladder">${ladder}</div>
				${e.caveat ? `<p class="caveat">${e.caveat}</p>` : ''}
				<div class="links">
					${e.deep ? `<a class="open" href="${BASE}deep/${e.deep}/">Deep dive →</a>` : ''}
					${demo ? `<a class="open" href="${BASE}lab/#${demo.name}">Open demo: ${demo.title} →</a>` : ''}
					${e.sources.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label} ↗</a>`).join('')}
				</div>
			</div>
			${thumb ? `<${href ? `a href="${href}"` : 'div'} class="thumb"></${href ? 'a' : 'div'}>` : ''}
		</div>`;

	if (thumb) {
		try {
			running.push({ card: article, update: thumb(article.querySelector<HTMLElement>('.thumb')!) });
		} catch (error) {
			console.error(`thumbnail ${e.thumb} failed`, error);
		}
	}
	return article;
}

runThumbs(running);

// --- Filters -----------------------------------------------------------------

const active = { area: new Set<string>(), origin: new Set<string>(), demo: false };

function applyFilters(): void {
	for (const e of sorted) {
		const show =
			(active.area.size === 0 || active.area.has(e.area)) &&
			(active.origin.size === 0 || active.origin.has(e.origin)) &&
			(!active.demo || !!e.demo);
		cards.get(e.id)!.hidden = !show;
		track.querySelector<HTMLElement>(`.dot[data-id="${e.id}"]`)!.classList.toggle('off', !show);
	}
	// Hide month headings with nothing visible under them
	for (const h of spine.querySelectorAll<HTMLElement>('.month-head')) {
		let next = h.nextElementSibling as HTMLElement | null;
		let any = false;
		while (next && !next.classList.contains('month-head')) {
			if (!next.hidden) any = true;
			next = next.nextElementSibling as HTMLElement | null;
		}
		h.hidden = !any;
	}
}

for (const button of app.querySelectorAll<HTMLButtonElement>('.filters button')) {
	button.addEventListener('click', () => {
		const group = button.closest<HTMLElement>('[data-group]')!.dataset.group as 'area' | 'origin' | 'demo';
		if (group === 'demo') active.demo = !active.demo;
		else {
			const set = active[group];
			const value = button.dataset.value!;
			if (set.has(value)) set.delete(value);
			else set.add(value);
		}
		button.classList.toggle('on');
		applyFilters();
	});
}

// --- Ribbon cursor follows the entry nearest the top of the viewport ----------

const cursor = track.querySelector<HTMLElement>('.cursor')!;

function syncCursor(): void {
	const line = 160;
	let best: Entry | undefined;
	for (const e of sorted) {
		const card = cards.get(e.id)!;
		if (card.hidden) continue;
		if (card.getBoundingClientRect().top <= line + 40 || !best) best = e;
	}
	if (!best) return;
	cursor.style.left = `${yearPos(best.date) * 100}%`;
	for (const dot of track.querySelectorAll<HTMLElement>('.dot')) dot.classList.toggle('current', dot.dataset.id === best.id);
}

window.addEventListener('scroll', syncCursor, { passive: true });
syncCursor();
