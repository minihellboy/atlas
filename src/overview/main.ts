import { findDemo, sectionDemos, statusLabel } from '../demos';
import { mountNav } from '../nav';
import { fourcolor, kakeya, unitdistance, zeta } from './thumbs/analysis';
import { condorcet, percolation, vortex } from './thumbs/misc';
import { belt, hopf, slerp, symplectic } from './thumbs/rotations';
import type { Thumb } from './thumbs/svg';
import { runThumbs, type Running } from './runner';
import './overview.css';

const BASE = import.meta.env.BASE_URL;

// Old links pointed at /#name before the lab moved to /lab/
const legacy = location.hash.slice(1);
if (findDemo(legacy)) location.replace(`${BASE}lab/#${legacy}`);

const thumbs: Record<string, Thumb> = { slerp, hopf, belt, symplectic, zeta, unitdistance, kakeya, fourcolor, percolation, vortex, condorcet };

mountNav('overview', null, 'lab');

const demos = sectionDemos('lab');

const app = document.getElementById('app')!;
app.innerHTML = `
	<header>
		<h1>Quaternions Lab</h1>
		<p>${demos.length} interactive three.js demos, from rotations and the Hopf fibration to problems in the 2026 research news. Click a card to open it. <a class="tl-link" href="${BASE}timeline/">Timeline 2026 →</a></p>
		<div class="legend">
			<span class="badge classical">classical</span>
			<span class="badge preprint">preprint</span>
			<span class="badge claim">claim</span>
		</div>
	</header>
	<div class="grid"></div>`;
const grid = app.querySelector<HTMLDivElement>('.grid')!;

// --- Cards -------------------------------------------------------------------

const running: Running[] = [];

for (const demo of demos) {
	const card = document.createElement('a');
	card.className = 'card';
	card.href = `${BASE}lab/#${demo.name}`;
	card.innerHTML = `
		<div class="thumb"></div>
		<div class="meta">
			<div class="row"><h2>${demo.title}</h2><span class="topic">${demo.topic}</span></div>
			<p>${demo.blurb}</p>
			<div class="row small"><span class="badge ${demo.status}">${statusLabel[demo.status]}</span><span class="context">${demo.context}</span></div>
		</div>`;
	grid.appendChild(card);

	try {
		const update = thumbs[demo.name](card.querySelector<HTMLDivElement>('.thumb')!);
		running.push({ card, update });
	} catch (error) {
		console.error(`thumbnail ${demo.name} failed`, error);
	}
}

const about = document.createElement('div');
about.className = 'card about';
about.innerHTML = `
	<h2>About this lab</h2>
	<p>Every demo runs in one shared three.js renderer at <code>/lab/#name</code>; the bar on top switches between them.</p>
	<p>The key math of each demo is checked numerically (zeros of ζ against mpmath, colorings re-validated, exact lattice counts, …).</p>
	<p><span class="badge classical">classical</span> textbook mathematics ·
	<span class="badge preprint">preprint</span> recent, not yet peer reviewed ·
	<span class="badge claim">claim</span> announced (often AI-assisted), pending verification. Demos illustrate these results; they do not reproduce their proofs.</p>`;
grid.appendChild(about);

// --- Animation ---------------------------------------------------------------

runThumbs(running);
