import { deepDemos, deepEntry, deeps, findEntry, thumbs } from '../content';
import { labHref } from '../demos';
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
	<section class="study-paths" aria-labelledby="study-paths-title">
		<p class="eyebrow">Research snapshots · 29 October–15 November 2026</p>
		<h2 id="study-paths-title">Follow the mechanism</h2>
		<p>Read a theorem through the operation that makes its proof work. These paths connect exact experiments, the missing uniform estimate, and consequences for computing.</p>
		<div class="study-path-grid">
			<a href="${BASE}deep/quasirh/#amplification"><b>Amplify a common signal</b><span>Sixth powers → cancellation → a zero-free half-plane</span></a>
			<a href="${BASE}deep/threesum/#wanted"><b>Compute only what is needed</b><span>Sparse outputs → bilinear identities → graph algorithms</span></a>
			<a href="${BASE}deep/kls/#proof"><b>Control every observable</b><span>Tilts → cumulants → spectral gaps → sampling</span></a>
			<a href="${BASE}deep/localsmoothing/#question"><b>Account for every scale</b><span>Focusing → logarithms → regularity → Fourier analysis</span></a>
			<a href="${BASE}deep/eth/#web"><b>Track the size of a reduction</b><span>Counting → encodings → which speedups transfer</span></a>
		</div>
		<p class="study-scope">Source manifests pin twenty-two primary PDFs. The quasi-RH study also includes a downloaded Lean source snapshot and exact checks of selected proof calculations. These are targeted reviews, with no independent full proof certification or local Lean rebuild. Each deep dive links its original sources.</p>
	</section>
	<main class="deep-list"></main>
	<section class="foundations-head" hidden>
		<h2>Foundations</h2>
		<p>Classical mathematics that several of the 2026 results stand on, written the same way: figures that compute it.</p>
	</section>
	<main class="deep-list foundations-list"></main>`;

const list = app.querySelector<HTMLElement>('.deep-list')!;
const foundations = app.querySelector<HTMLElement>('.foundations-list')!;
const running: Running[] = [];

for (const deep of [...deeps].sort((a, b) => b.date.localeCompare(a.date))) {
	const entry = deepEntry(deep);
	const eyebrow = entry ? `${kindLabel[entry.kind]} · ${entry.area} · ${longDate(deep.date)}` : `Foundations · ${deep.area ?? 'Background'}`;
	const cards = [...deep.entries, ...(deep.explains ?? [])].map((id) => findEntry(id)!).sort((a, b) => a.date.localeCompare(b.date));
	const demos = deepDemos(deep);
	const row = document.createElement('article');
	row.className = 'deep-row';
	row.innerHTML = `
		<a class="thumb" href="${BASE}deep/${deep.name}/" aria-label="${deep.title}"></a>
		<div class="text">
			<p class="eyebrow">${eyebrow}</p>
			<h2><a href="${BASE}deep/${deep.name}/">${deep.title}</a></h2>
			<p class="question">${deep.question}</p>
			<p class="blurb">${deep.blurb}</p>
			${ladderHtml(entry)}
			<div class="links">
				<a class="open" href="${BASE}deep/${deep.name}/">Read →</a>
				${cards.map((e) => `<a href="${BASE}timeline/#${e.id}">Timeline: ${e.title}</a>`).join('')}
				${demos.map((d) => `<a href="${labHref(d)}">Lab: ${d.title}</a>`).join('')}
			</div>
		</div>`;
	if (entry) list.appendChild(row);
	else {
		foundations.appendChild(row);
		app.querySelector<HTMLElement>('.foundations-head')!.hidden = false;
	}
	try {
		running.push({ card: row, update: thumbs[deep.thumb](row.querySelector<HTMLElement>('.thumb')!) });
	} catch (error) {
		console.error(`thumbnail ${deep.thumb} failed`, error);
	}
}

runThumbs(running);
