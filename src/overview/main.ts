import { demos, findDemo, statusLabel } from '../demos';
import { mountNav } from '../nav';
import { fourcolor, kakeya, unitdistance, zeta } from './thumbs/analysis';
import { condorcet, percolation, vortex } from './thumbs/misc';
import { belt, hopf, slerp, symplectic } from './thumbs/rotations';
import type { Thumb } from './thumbs/svg';
import './overview.css';

const BASE = import.meta.env.BASE_URL;

// Old links pointed at /#name before the lab moved to /lab/
const legacy = location.hash.slice(1);
if (findDemo(legacy)) location.replace(`${BASE}lab/#${legacy}`);

const thumbs: Record<string, Thumb> = { slerp, hopf, belt, symplectic, zeta, unitdistance, kakeya, fourcolor, percolation, vortex, condorcet };

mountNav(null);

const app = document.getElementById('app')!;
app.innerHTML = `
	<header>
		<h1>Quaternions Lab</h1>
		<p>${demos.length} interactive three.js demos, from rotations and the Hopf fibration to problems in the 2026 research news. Click a card to open it.</p>
		<div class="legend">
			<span class="badge classical">classical</span>
			<span class="badge preprint">preprint</span>
			<span class="badge claim">claim</span>
		</div>
	</header>
	<div class="grid"></div>`;
const grid = app.querySelector<HTMLDivElement>('.grid')!;

// --- Cards -------------------------------------------------------------------

interface Running {
	card: HTMLElement;
	update: (time: number) => void;
	visible: boolean;
}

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
		running.push({ card, update, visible: false });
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

// Only cards on screen animate, at ~30 fps; reduced motion renders one frame
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const observer = new IntersectionObserver((entries) => {
	for (const entry of entries) {
		const r = running.find((x) => x.card === entry.target);
		if (r) r.visible = entry.isIntersecting;
	}
});
for (const r of running) observer.observe(r.card);

const t0 = performance.now();
let last = 0;

function frame(now: number): void {
	requestAnimationFrame(frame);
	if (now - last < 1000 / 30) return;
	last = now;
	const time = (now - t0) / 1000;
	for (const r of running) {
		if (!r.visible) continue;
		try {
			r.update(time);
		} catch (error) {
			console.error(error);
			r.visible = false;
		}
	}
}

if (reduced) for (const r of running) r.update(3);
else requestAnimationFrame(frame);
