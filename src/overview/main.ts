import { deepEntry, deeps, demoThumb, results, thumbs, type DeepMeta } from '../content';
import { findDemo, labHref, sectionDemos, statusLabel, type DemoMeta } from '../demos';
import { mountNav } from '../nav';
import { ladderHtml } from '../deep/page';
import { runThumbs, type Running } from './runner';
import './overview.css';

// The hub: the deep dives, every lab demo (classical and 2026) and a strip of
// the 2026 timeline

const BASE = import.meta.env.BASE_URL;

// Old links pointed at /#name before the lab moved to /lab/
const legacy = location.hash.slice(1);
const legacyDemo = findDemo(legacy);
if (legacyDemo) location.replace(labHref(legacyDemo));

mountNav('overview');

const classical = sectionDemos('lab');
const recent = sectionDemos('timeline');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const yearPos = (date: string): number => (Number(date.slice(5, 7)) - 1 + (Number(date.slice(8, 10)) - 0.5) / 31) / 12;

const app = document.getElementById('app')!;
app.innerHTML = `
	<header>
		<h1>Quaternions Lab</h1>
		<p>${deeps.length} deep dives, ${classical.length + recent.length} interactive three.js demos and a timeline of ${results.length} results from 2026: from rotations and the Hopf fibration to this year's research news.</p>
		<div class="legend">
			<span class="badge classical">classical</span>
			<span class="badge preprint">preprint</span>
			<span class="badge claim">claim</span>
		</div>
	</header>

	<section id="deep">
		<h2 class="band"><a href="${BASE}deep/">Deep dives</a><span>long pages, computed figures</span></h2>
		<div class="deep-band"></div>
	</section>

	<section id="demos">
		<h2 class="band">Lab · classical<span>${classical.length} demos</span></h2>
		<div class="grid classical"></div>
		<h2 class="band">Lab · from the 2026 timeline<span>${recent.length} demos</span></h2>
		<div class="grid recent"></div>
	</section>

	<section id="timeline">
		<h2 class="band"><a href="${BASE}timeline/">Timeline 2026</a><span>${results.length} results · ${results.filter((e) => e.origin !== 'human').length} involved AI</span></h2>
		<a class="strip" href="${BASE}timeline/">
			${MONTHS.map((m, i) => `<span class="month" style="left:${(i / 12) * 100}%">${m}</span>`).join('')}
		</a>
	</section>`;

const running: Running[] = [];
const animate = (card: Element, host: HTMLElement, name: string): void => {
	const thumb = thumbs[name];
	if (!thumb) return;
	try {
		running.push({ card, update: thumb(host) });
	} catch (error) {
		console.error(`thumbnail ${name} failed`, error);
	}
};

// --- Deep dives ------------------------------------------------------------------

const band = app.querySelector<HTMLElement>('.deep-band')!;
// Dated deep dives newest first, then the foundations pages
const byDate = (a: DeepMeta, b: DeepMeta): number => Number(!!a.kind) - Number(!!b.kind) || b.date.localeCompare(a.date);
for (const deep of [...deeps].sort(byDate)) {
	const card = document.createElement('a');
	card.className = 'card deep';
	card.href = `${BASE}deep/${deep.name}/`;
	card.innerHTML = `
		<div class="thumb"></div>
		<div class="meta">
			<h2>${deep.title}</h2>
			<p class="question">${deep.question}</p>
			${ladderHtml(deepEntry(deep))}
		</div>`;
	band.appendChild(card);
	animate(card, card.querySelector<HTMLElement>('.thumb')!, deep.thumb);
}

// --- Demos -----------------------------------------------------------------------

function demoCard(demo: DemoMeta): HTMLElement {
	const card = document.createElement('a');
	card.className = 'card';
	card.href = labHref(demo);
	card.innerHTML = `
		<div class="thumb"></div>
		<div class="meta">
			<div class="row"><h2>${demo.title}</h2><span class="topic">${demo.topic}</span></div>
			<p>${demo.blurb}</p>
			<div class="row small"><span class="badge ${demo.status}">${statusLabel[demo.status]}</span><span class="context">${demo.context}</span></div>
		</div>`;
	if (demoThumb(demo)) animate(card, card.querySelector<HTMLElement>('.thumb')!, demo.name);
	return card;
}

const classicalGrid = app.querySelector<HTMLElement>('.grid.classical')!;
for (const demo of classical) classicalGrid.appendChild(demoCard(demo));

const about = document.createElement('div');
about.className = 'card about';
about.innerHTML = `
	<h2>About this lab</h2>
	<p>Every demo has its own page at <code>/lab/name/</code>: the scene as a stage, a legend for the picture, Try cards that run short scripted scenes, notes with the mathematics, and connections to the rest of the site. The Lab menu on top lists them all.</p>
	<p>The key math of each demo is checked numerically (zeros of ζ against mpmath, colorings re-validated, exact lattice counts, …).</p>
	<p><span class="badge classical">classical</span> textbook mathematics ·
	<span class="badge preprint">preprint</span> recent, not yet peer reviewed ·
	<span class="badge claim">claim</span> announced (often AI-assisted), pending verification. Demos illustrate these results; they do not reproduce their proofs.</p>`;
classicalGrid.appendChild(about);

const recentGrid = app.querySelector<HTMLElement>('.grid.recent')!;
for (const demo of recent) recentGrid.appendChild(demoCard(demo));

// --- Timeline strip: one dot per result, stacked when dates collide ---------------

const strip = app.querySelector<HTMLElement>('.strip')!;
const stack = new Map<string, number>();
for (const e of [...results].sort((a, b) => a.date.localeCompare(b.date))) {
	const k = stack.get(e.date) ?? 0;
	stack.set(e.date, k + 1);
	const dot = document.createElement('span');
	dot.className = `dot k-${e.kind}`;
	dot.style.left = `${yearPos(e.date) * 100}%`;
	dot.style.bottom = `${8 + k * 12}px`;
	dot.title = `${e.date} · ${e.title}`;
	strip.appendChild(dot);
}

runThumbs(running);
