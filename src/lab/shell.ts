import * as THREE from 'three';
import { deepsFor, demoEntries } from '../content';
import { ladderHtml, mountFigure } from '../deep/page';
import { findDemo, statusLabel } from '../demos';
import { mountNav } from '../nav';
import { gluePunctuation, texify } from '../tex';
import type { LabBridge } from './bridge';
import type { FrameStage, LabPage } from './content';
import { captionBox, mountTries } from './tries';
import '../deep/deep.css';
import '../deep/study.css';
import './lab.css';

// The page of one lab demo, lab/<name>/: the scene runs embedded as the stage
// (src/main.ts with ?embed), with a legend beside it; below are Try cards that
// script it, notes, computed figures and connections. The page's content
// comes from pages/<name>.ts; its status and sources from the timeline.

const BASE = import.meta.env.BASE_URL;
const name = location.pathname.split('/').filter(Boolean).pop()!;
const demo = findDemo(name);
const pages = import.meta.glob<{ page: LabPage }>('./pages/*.ts');
const load = pages[`./pages/${name}.ts`];
if (!demo || !load) throw new Error(`no lab page for "${name}"`);
const { page } = await load();

mountNav('lab', demo.name, `three r${THREE.REVISION}`);
document.title = `${demo.title} · Atlas`;

const entries = demoEntries(demo.name);
const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="lab-page">
		<div class="lab-top">
			<header class="lab-head">
				<h1>${demo.title}</h1>
				<p>${page.lede}</p>
				<span class="lab-status">${statusLabel[demo.status]} · ${demo.context}</span>
			</header>
			<section class="stage">
				<div class="lab-panel total">
					<div class="view frame" id="frame-view">
						<iframe title="${demo.title}: interactive scene" src="${BASE}lab/?embed=1#${demo.name}" allow="fullscreen"></iframe>
						<div class="tag">${page.tag}</div>
					</div>
					<div class="controls">
						<span>drag to turn · scroll to zoom · right-drag to pan</span>
						<span class="spacer"></span>
						<button type="button" id="frame-reset">Reset scene</button>
						<button type="button" id="frame-full">Full screen</button>
					</div>
				</div>
				<aside class="lab-panel base">
					<div class="lab-panel-head"><b>Reading the picture</b></div>
					<ul class="key">${page.legend.map(([color, html]) => `<li><i style="background:${color}"></i><span>${html}</span></li>`).join('')}</ul>
					<div class="lab-panel-head"><b>Controls</b><span>panel at the top right of the view</span></div>
					<p class="legend plain">${page.controls}</p>
				</aside>
			</section>
		</div>

		${page.tries?.length ? `
		<section class="lab-section" id="try">
			<h2>Try it</h2>
			<p class="lab-lead">Each card runs a short scene in the view above, with a caption saying what to look at. Touch the view or press stop to take over.</p>
			<div class="try-grid"></div>
		</section>` : ''}

		<section class="lab-section lab-notes">
			${page.notes.map(([title, html]) => `<div><h2>${title}</h2>${html}</div>`).join('')}
		</section>

		${page.figures?.length ? `
		<section class="lab-section lab-figures">
			<h2>Going further</h2>
			<p class="lab-lead">${page.figuresLead ?? 'Figures that take one idea from the view above further, and compute what they show.'}</p>
			${page.figures.map(([id]) => `<div id="${id}"></div>`).join('')}
		</section>` : ''}

		${entries.length ? `
		<section class="lab-section lab-results">
			<h2>On the 2026 timeline</h2>
			${entries.map((e) => {
				const dives = deepsFor(e.id);
				return `<article class="lab-result">
					<h3><a href="${BASE}timeline/#${e.id}">${e.title}</a></h3>
					<p>${texify(e.statement)}</p>
					<p class="who">${e.who}${e.caveat ? ` · ${texify(e.caveat)}` : ''}</p>
					${ladderHtml(e)}
					<p class="links">${dives.map((d) => `<a href="${BASE}deep/${d.name}/">Deep dive: ${d.title}</a> · `).join('')}${e.sources.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`).join(' · ')}</p>
				</article>`;
			}).join('')}
			<p class="lab-lead">The scene illustrates the statement. It does not reproduce the proof.</p>
		</section>` : ''}

		<section class="lab-section connections">
			<h2>Connections</h2>
			<dl>${page.connections.map(([term, html]) => `<dt>${term}</dt><dd>${html}</dd>`).join('')}</dl>
		</section>
	</div>`;

// --- the stage -------------------------------------------------------------------

const view = app.querySelector<HTMLElement>('#frame-view')!;
const frame = view.querySelector('iframe')!;
const users: (() => void)[] = [];
const bridge = (): LabBridge | undefined => (frame.contentWindow as (Window & { __lab?: LabBridge }) | null)?.__lab;
// The scene sets window.__lab once it is running; a reload replaces it
// Bridges of documents that a reset is unloading
const stale = new WeakSet<LabBridge>();
function lab(): Promise<LabBridge> {
	return new Promise((resolve) => {
		const poll = (): void => {
			const b = bridge();
			if (b && !stale.has(b)) {
				if (!hooked.has(b)) {
					hooked.add(b);
					b.onUser(() => users.forEach((f) => f()));
				}
				resolve(b);
			} else setTimeout(poll, 60);
		};
		poll();
	});
}
const hooked = new WeakSet<LabBridge>();
void lab();

const stage: FrameStage = { root: view, caption: captionBox(view), onUser: (f) => void users.push(f), lab };

app.querySelector('#frame-reset')!.addEventListener('click', () => {
	users.forEach((f) => f());
	const old = bridge();
	if (old) stale.add(old);
	frame.contentWindow?.location.reload();
	void lab();
});
// Not every browser lets an element go full screen (iPhone Safari does not)
const full = app.querySelector<HTMLButtonElement>('#frame-full')!;
if (typeof frame.requestFullscreen !== 'function') full.hidden = true;
else full.addEventListener('click', () => void frame.requestFullscreen().catch(() => {}));

if (page.tries?.length) mountTries(stage, app.querySelector<HTMLElement>('.try-grid')!, page.tries);
for (const [id, mount] of page.figures ?? []) mountFigure(id, mount);
gluePunctuation(app);
