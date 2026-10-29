import { deepDemos, deepEntry, deeps, findEntry, thumbs } from '../content';
import { mountNav } from '../nav';
import { runThumbs, type Running } from '../overview/runner';
import { kindLabel } from '../timeline/entries';
import { ladderHtml } from './page';
import './deep.css';
import './index.css';

// /deep/: every deep dive with its question, status and the timeline cards
// and lab demos it connects to

const BASE = import.meta.env.BASE_URL;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (date: string): string => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

mountNav('deep');

const app = document.getElementById('app')!;
app.innerHTML = `
	<header class="deep-hero index-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/">Timeline 2026</a> · Deep dives</p>
			<h1>Deep dives</h1>
			<p class="dek">Long pages on single results from the 2026 timeline, each built around figures that compute the mathematics in the browser: solvers, lattices, reductions and counterexamples, checked against what the papers predict. Each page says plainly what is proved, what is only claimed, and who has checked it.</p>
		</div>
	</header>
	<main class="deep-list"></main>`;

const list = app.querySelector<HTMLElement>('.deep-list')!;
const running: Running[] = [];

for (const deep of [...deeps].sort((a, b) => b.date.localeCompare(a.date))) {
	const entry = deepEntry(deep);
	const cards = deep.entries.map((id) => findEntry(id)!).sort((a, b) => a.date.localeCompare(b.date));
	const demos = deepDemos(deep);
	const row = document.createElement('article');
	row.className = 'deep-row';
	row.innerHTML = `
		<a class="thumb" href="${BASE}deep/${deep.name}/" aria-label="${deep.title}"></a>
		<div class="text">
			<p class="eyebrow">${kindLabel[entry.kind]} · ${entry.area} · ${longDate(deep.date)}</p>
			<h2><a href="${BASE}deep/${deep.name}/">${deep.title}</a></h2>
			<p class="question">${deep.question}</p>
			<p class="blurb">${deep.blurb}</p>
			${ladderHtml(entry)}
			<div class="links">
				<a class="open" href="${BASE}deep/${deep.name}/">Read →</a>
				${cards.map((e) => `<a href="${BASE}timeline/#${e.id}">Timeline: ${e.title}</a>`).join('')}
				${demos.map((d) => `<a href="${BASE}lab/#${d.name}">Lab: ${d.title}</a>`).join('')}
			</div>
		</div>`;
	list.appendChild(row);
	try {
		running.push({ card: row, update: thumbs[deep.thumb](row.querySelector<HTMLElement>('.thumb')!) });
	} catch (error) {
		console.error(`thumbnail ${deep.thumb} failed`, error);
	}
}

runThumbs(running);
