import { deepFor, deepsFor, deeps, entryDemos, findEntry, results, thumbs } from '../content';
import { labHref } from '../demos';
import { mountNav } from '../nav';
import { runThumbs, type Running } from '../overview/runner';
import { entries, kindLabel, originLabel, type Area, type Entry, type Ladder, type Origin } from './entries';
import { gluePunctuation, texify } from '../tex';
import './timeline.css';

const BASE = import.meta.env.BASE_URL;
// Statuses were last checked on SNAPSHOT; the ribbon's marker shows the real date
const SNAPSHOT = '2026-10-29';
const now = new Date();
const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

mountNav('timeline');

const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (date: string): number => Number(date.slice(5, 7)) - 1;
const day = (date: string): number => Number(date.slice(8, 10));
const dateLabel = (e: Entry): string => (e.approx ? MONTHS[month(e.date)].slice(0, 3) : `${MONTHS[month(e.date)].slice(0, 3)} ${day(e.date)}`);

// The ribbon covers whole years, from the first entry's year to the last's;
// with one year it is January to December as before
const Y0 = Number(sorted[0].date.slice(0, 4));
const NYEARS = Number(sorted[sorted.length - 1].date.slice(0, 4)) - Y0 + 1;
const MULTI = NYEARS > 1;

// Position on the ribbon, 0..1
const yearPos = (date: string): number => ((Number(date.slice(0, 4)) - Y0) * 12 + month(date) + (day(date) - 0.5) / 31) / (12 * NYEARS);
const onRibbon = (date: string): boolean => yearPos(date) >= 0 && yearPos(date) <= 1;

const RUNGS: [keyof Ladder, string, string][] = [
	['announced', 'announced', 'preprint, announcement or public post'],
	['checked', 'checked', 'independent experts reviewed or re-proved it in public'],
	['formalized', 'Lean', 'machine-checked proof'],
	['published', 'published', 'peer-reviewed journal version'],
];

const AREAS: Area[] = ['Number theory', 'Combinatorics', 'Geometry', 'Analysis', 'Probability', 'Physics & PDE', 'Algebra', 'Complexity'];
const ORIGINS: Origin[] = ['human', 'ai-assisted', 'ai'];

// --- Page --------------------------------------------------------------------

const count = (pred: (e: Entry) => boolean): number => results.filter(pred).length;

// "January – October 2026", or "November 2026 – February 2027" across years
const year = (date: string): string => date.slice(0, 4);
const first = sorted[0].date, last = sorted[sorted.length - 1].date;
const span = year(first) === year(last)
	? `${MONTHS[month(first)]} – ${MONTHS[month(last)]} ${year(last)}`
	: `${MONTHS[month(first)]} ${year(first)} – ${MONTHS[month(last)]} ${year(last)}`;
const years = year(first) === year(last) ? year(first) : `${year(first)}–${year(last)}`;

const app = document.getElementById('app')!;
app.innerHTML = `
	<header class="hero">
		<div class="hero-text">
			<p class="eyebrow">Timeline · ${span}</p>
			<h1>Recent proofs</h1>
			<p class="lede">${results.length} results from ${years}, each with where it stands: announced, checked by experts, machine-checked in Lean, or published.
			${count((e) => !!e.demos?.length)} have an interactive demo in the lab, ${count((e) => deepsFor(e.id).length > 0)} a <a href="${BASE}deep/">deep dive</a>. ${count((e) => e.origin !== 'human')} involved AI.</p>
		</div>
		<div class="ladder-legend">
			${RUNGS.map(([, label, help], i) => `<div><span class="rung on r${i}"></span><b>${label}</b><span>${help}</span></div>`).join('')}
		</div>
	</header>
	<div class="ribbon">
		<div class="track">
			${Array.from({ length: 12 * NYEARS }, (_, i) => i)
				// with several years, label January (with its year) and every third month
				.filter((i) => !MULTI || i % 3 === 0)
				.map((i) => `<span class="month" style="left:${(i / (12 * NYEARS)) * 100}%">${MULTI && i % 12 === 0 ? `${MONTHS[0].slice(0, 3)} ${Y0 + i / 12}` : MONTHS[i % 12].slice(0, 3)}</span>`)
				.join('')}
			${onRibbon(TODAY) ? `<span class="today" style="left:${yearPos(TODAY) * 100}%" title="today, ${TODAY}"></span>` : ''}
			<span class="cursor"></span>
		</div>
		<div class="filters">
			<div class="chips" data-group="area">${AREAS.filter((a) => entries.some((e) => e.area === a))
				.map((a) => `<button data-value="${a}">${a}</button>`)
				.join('')}</div>
			<div class="chips" data-group="origin">${ORIGINS.map((o) => `<button data-value="${o}" class="o-${o}">${originLabel[o]}</button>`).join('')}</div>
			<div class="toggles"><button class="toggle" data-group="demo">with demo</button><button class="toggle" data-group="deep">with deep dive</button></div>
		</div>
	</div>
	<main class="spine"></main>
	<footer>Statuses are a snapshot of public reporting on ${SNAPSHOT}; they are not a verdict on any proof. Demos illustrate the statements, not the proofs.</footer>`;

const spine = app.querySelector<HTMLElement>('.spine')!;
const track = app.querySelector<HTMLElement>('.track')!;
const running: Running[] = [];
const cards = new Map<string, HTMLElement>();

// Entries on the same day sit side by side in the ribbon
const sameDay = new Map<string, number>();

let currentMonth = '';
for (const e of sorted) {
	const m = month(e.date);
	if (e.date.slice(0, 7) !== currentMonth) {
		currentMonth = e.date.slice(0, 7);
		const h = document.createElement('h2');
		h.className = 'month-head';
		h.innerHTML = `<span>${MONTHS[m]}${MULTI ? ` ${e.date.slice(0, 4)}` : ''}</span>`;
		h.dataset.month = String(m);
		spine.appendChild(h);
	}
	const card = renderEntry(e);
	spine.appendChild(card);
	cards.set(e.id, card);

	const dot = document.createElement('a');
	dot.className = `dot k-${e.kind} o-${e.origin}${e.aside ? ' aside' : ''}`;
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
	const deep = deepFor(e.id);
	const dives = deepsFor(e.id);
	const demos = entryDemos(e);
	article.className = `entry k-${e.kind} o-${e.origin}${e.aside ? ' aside' : ''}${deep?.thread ? ' in-thread' : ''}`;
	article.id = e.id;

	// The thumbnail opens the deep dive if there is one, else the first lab demo
	const href = dives.length ? `${BASE}deep/${dives[0].name}/` : demos.length ? labHref(demos[0]) : '';
	const thumb = e.thumb ? thumbs[e.thumb] : undefined;
	const ladder = RUNGS.map(([key, label, help], i) => `<span class="rung r${i} ${e.ladder[key] ? 'on' : ''}" title="${help}">${label}</span>`).join('');

	article.innerHTML = `
		<div class="when"><time datetime="${e.date}">${dateLabel(e)}</time><span class="node"></span></div>
		<div class="body ${thumb ? 'has-thumb' : ''}">
			<div class="text">
				${deep?.thread ? threadHtml(e, deep.thread, deep.entries) : ''}
				<div class="tags"><span class="kind">${e.aside ? 'aside' : kindLabel[e.kind]}</span><span>${e.area}</span><span class="origin">${originLabel[e.origin]}</span></div>
				<h3>${e.title}</h3>
				<p class="statement">${texify(e.statement)}</p>
				<p class="story">${texify(e.story)}</p>
				<p class="who">${e.who}</p>
				<div class="ladder">${ladder}</div>
				${e.caveat ? `<p class="caveat">${texify(e.caveat)}</p>` : ''}
				<div class="links">
					${dives.map((d) => `<a class="open" href="${BASE}deep/${d.name}/">${d === deep ? 'Deep dive →' : `Background: ${d.label} →`}</a>`).join('')}
					${demos.map((d) => `<a class="open" href="${labHref(d)}">Open demo: ${d.title} →</a>`).join('')}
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
	gluePunctuation(article);
	return article;
}

// "Navier–Stokes saga · 2 of 3", with links to the other parts in date order
function threadHtml(e: Entry, thread: string, ids: string[]): string {
	const parts = ids.map((id) => findEntry(id)!).sort((a, b) => a.date.localeCompare(b.date));
	const i = parts.indexOf(e);
	return `<p class="thread"><span>${thread} · ${i + 1} of ${parts.length}</span>${parts
		.map((p, j) => (p === e ? `<b>${j + 1}</b>` : `<a href="#${p.id}" title="${p.title}">${j + 1}</a>`))
		.join('')}</p>`;
}

runThumbs(running);

// Thread lines in the ribbon: the dots of one story joined by a thin bar
for (const d of deeps) {
	if (!d.thread) continue;
	const xs = d.entries.map((id) => yearPos(findEntry(id)!.date));
	const line = document.createElement('span');
	line.className = 'thread-line';
	line.style.left = `${Math.min(...xs) * 100}%`;
	line.style.width = `${(Math.max(...xs) - Math.min(...xs)) * 100}%`;
	line.title = d.thread;
	track.prepend(line);
}

// --- Filters -----------------------------------------------------------------

const active = { area: new Set<string>(), origin: new Set<string>(), demo: false, deep: false };

function applyFilters(): void {
	for (const e of sorted) {
		const show =
			(active.area.size === 0 || active.area.has(e.area)) &&
			(active.origin.size === 0 || active.origin.has(e.origin)) &&
			(!active.demo || !!e.demos?.length) &&
			(!active.deep || deepsFor(e.id).length > 0);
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
		const group = button.closest<HTMLElement>('[data-group]')!.dataset.group as 'area' | 'origin' | 'demo' | 'deep';
		if (group === 'demo' || group === 'deep') active[group] = !active[group];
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
