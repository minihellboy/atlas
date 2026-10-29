import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, spacer } from '../../figure';

// The 2026 chronology as a four-lane timeline. Every event carries the source
// it was taken from; quotes are verbatim from that source.

type Lane = 'ba' | 'oai' | 'com' | 'pap';

interface Event {
	date: string; // YYYY-MM-DD
	lane: Lane;
	title: string;
	body: string;
	quote?: string;
	src: [string, string][];
}

export const LANES: Record<Lane, { label: string; color: string }> = {
	ba: { label: 'Buckmaster & Alpöge', color: '#f2c14e' },
	oai: { label: 'OpenAI', color: '#6fb3f2' },
	com: { label: 'Community & institutions', color: '#5fd3a6' },
	pap: { label: 'Follow-up papers', color: '#b48cf2' },
};

const S = {
	statement: ['Buckmaster, statement (PDF)', 'https://cims.nyu.edu/~tristanb/statement.pdf'],
	toot: ['Buckmaster on Mastodon', 'https://mastodon.social/@tristanbuckmaster/117233413705701198'],
	ethics: ['Buckmaster on Mastodon', 'https://mastodon.social/@tristanbuckmaster/117236471352470303'],
	openai: ['OpenAI, On the Navier–Stokes Millennium Prize Problem', 'https://openai.com/index/navier-stokes-solution/'],
	paper: ['OpenAI, Finite time blowup for Navier–Stokes (PDF)', 'https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf'],
	repo: ['openai/NavierStokesAndEuler (Lean)', 'https://github.com/openai/NavierStokesAndEuler'],
	wiki: ['Wikipedia: Navier–Stokes priority controversy', 'https://en.wikipedia.org/wiki/Navier%E2%80%93Stokes_priority_controversy'],
	taoBlog: ['Tao, What\'s new (blog)', 'https://terrytao.wordpress.com/2026/09/07/finite-time-blowup-with-smooth-forcing-term-for-the-incompressible-porous-medium-boussinesq-and-incompressible-euler-equations/'],
	taoToot: ['Tao on Mathstodon', 'https://mathstodon.xyz/@tao/117233527638291447'],
	taoToot2: ['Tao on Mathstodon', 'https://mathstodon.xyz/@tao/117237322160500501'],
	taoToot3: ['Tao on Mathstodon', 'https://mathstodon.xyz/@tao/117234157753860650'],
	clay: ['Clay Mathematics Institute', 'https://www.claymath.org/news/navier-stokes-announcement/'],
	quanta: ['Quanta Magazine', 'https://www.quantamagazine.org/ai-has-solved-one-of-maths-1-million-millennium-prize-problems-20260908/'],
	sciam: ['Scientific American', 'https://www.scientificamerican.com/article/openais-blockbuster-navier-stokes-proof-isnt-what-we-thought-it-was/'],
	unite: ['Unite.AI', 'https://www.unite.ai/buckmaster-and-alpoge-post-ai-fluid-blowup-proofs-dispute-openai-contact/'],
	audit: ['arXiv:2610.08144', 'https://arxiv.org/abs/2610.08144'],
	ipm: ['arXiv:2609.16470', 'https://arxiv.org/abs/2609.16470'],
	ccn: ['arXiv:2609.10262', 'https://arxiv.org/abs/2609.10262'],
	civ: ['arXiv:2609.20803', 'https://arxiv.org/abs/2609.20803'],
	lr: ['arXiv:2609.35406', 'https://arxiv.org/abs/2609.35406'],
} satisfies Record<string, [string, string]>;

export const EVENTS: Event[] = [
	{ date: '2026-08-15', lane: 'ba', title: 'Smooth-forced blowup for Boussinesq and Euler', body: 'After most of a year of slow progress, including IPM with smooth forcing, the two obtain their main results with heavy LLM assistance.', quote: 'on August 15th, we obtained the blow up results, with smooth forcing, for both Boussinesq and Euler.', src: [S.statement] },
	{ date: '2026-08-22', lane: 'ba', title: 'Checked in Lean', body: 'The model-generated proof is formalised; the next weeks go into making it readable.', quote: 'I can say the first LLM generated proof Levent sent me was the most horrendous I have ever read; we verified it on Lean on August 22nd.', src: [S.statement] },
	{ date: '2026-08-28', lane: 'oai', title: 'A new internal model', body: 'OpenAI starts training the model that will be used for the run.', quote: 'Since August 28 we have been training a new internal model that has exhibited unprecedented performance in our benchmarks, including mathematics.', src: [S.openai] },
	{ date: '2026-08-31', lane: 'ba', title: '"Augustus Mirabilis"', body: 'Alpöge posts the phrase on X. According to Wikipedia, Bubeck later cited it as what led OpenAI to believe that Anthropic had solved at least one Millennium problem.', src: [S.wiki] },
	{ date: '2026-09-01', lane: 'oai', title: 'OpenAI launches its Millennium-problem effort', body: 'Prompted by rumours, OpenAI points coordinated agent groups at all open Millennium problems, with separate groups on the (A)/(B) and (C)/(D) variants of Navier–Stokes. An Euler sub-problem is solved first (about 100 agents, about 50 hours) and the agents are then redirected to Navier–Stokes.', quote: 'On Tuesday, September 1, we heard rumors that two Millennium Prize problems had been resolved.', src: [S.openai] },
	{ date: '2026-09-02', lane: 'ba', title: 'Alpöge contacts OpenAI', body: 'Having received tips that information about the pair\'s progress had reached OpenAI, Alpöge writes to OpenAI on the night of 2 September, as he later posted on X (reported by Wikipedia).', src: [S.wiki] },
	{ date: '2026-09-03', lane: 'ba', title: 'Buckmaster emails a mathematician at OpenAI', body: 'He says the work is a personal collaboration, not an Anthropic project, and will be posted shortly with its formalisation. The reply the same day asks for details "to avoid competing" and offers compute.', quote: 'We intentionally decided against rushing out a Lean certificate alongside an unpolished preprint.', src: [S.statement] },
	{ date: '2026-09-05', lane: 'oai', title: 'The agents reach a resolution', body: 'The group that solved it had on the order of 10,000 concurrent agents; across the effort, 2.7 million messages and about 130 billion output tokens went into Navier–Stokes.', quote: 'The agents arrived at their resolution on Saturday, September 5, about 88 hours after the first agents were launched.', src: [S.openai] },
	{ date: '2026-09-06', lane: 'oai', title: 'Lean done; OpenAI reaches out', body: 'Lean formalisation took a further 17 hours. OpenAI\'s account of the contact:', quote: 'we reached out to them to offer a concurrent release of our result and to recognize their priority in a joint announcement.', src: [S.openai] },
	{ date: '2026-09-06', lane: 'ba', title: 'Two calls with OpenAI', body: 'Buckmaster\'s account: he is told an internal model proved forced Navier–Stokes blowup; as the call goes on it emerges that a team prompted the model and worked up from easier problems; he is offered a sequenced release, or a sole-authored write-up of OpenAI\'s result, and Bubeck wants Alpöge removed from authorship. He declines both. Bubeck later disputed parts of this account and apologised for his choice of words (reported by Wikipedia).', quote: 'Two proposals were offered to me. … I declined both offers.', src: [S.statement, S.wiki] },
	{ date: '2026-09-07', lane: 'ba', title: 'Statement and three preprints posted', body: 'Euler (112 pages), Boussinesq (76) and IPM (57), with Lean code, posted just before midnight New York time (03:58 UTC on 8 September). Buckmaster credits the program to Córdoba and Martínez-Zoroa and explains the early release.', quote: 'Today, Levent Alpöge and I have made public three results: finite-time blowup with smooth forcing for incompressible porous media, for Boussinesq, and for 3d incompressible Euler.', src: [S.toot, S.statement] },
	{ date: '2026-09-07', lane: 'com', title: 'Tao: "A remarkable achievement"', body: 'Blog post dated 7 September and a Mathstodon thread a few hours later.', quote: 'There does not seem to be anything in principle preventing the methods from extending all the way to Navier-Stokes', src: [S.taoBlog, S.taoToot] },
	{ date: '2026-09-07', lane: 'pap', title: 'A PINN candidate for unforced Euler', body: 'Ganeshram, Duruisseaux and Anandkumar report a numerically stable candidate blowup profile for unforced Euler on ℝ³ found with a physics-informed neural network; Tao notes that a rigorous proof of its stability is still lacking.', src: [S.taoToot3] },
	{ date: '2026-09-08', lane: 'oai', title: 'OpenAI announces Navier–Stokes blowup', body: 'A blog post, the paper "Finite time blowup for Navier–Stokes" (166 pages in its revised version, which added references to Córdoba–Martínez-Zoroa), a 57-page Euler companion and the Lean repository. The post recognises the pair\'s priority on forced Euler and says OpenAI will not claim the prize.', quote: 'This resolves the Navier–Stokes Millennium Prize problem by establishing statement “C” (and also “D”) in the official Millennium Prize formulation.', src: [S.openai, S.paper, S.repo, S.wiki] },
	{ date: '2026-09-08', lane: 'oai', title: 'Bubeck and Altman respond', body: 'Per Wikipedia: Bubeck disputed parts of Buckmaster\'s version of events on X and apologised for his wording; Altman said OpenAI had contacted the pair in good faith and that the two groups\' methods "appear to be different".', src: [S.wiki] },
	{ date: '2026-09-08', lane: 'ba', title: '"Is it ethical…?"', body: 'Buckmaster quotes OpenAI\'s "Since August 28" sentence and reads it as training on data from after the pair\'s result.', quote: 'Is it ethical to use customer\'s data to try to scoop their customer?', src: [S.ethics] },
	{ date: '2026-09-08', lane: 'com', title: 'Fefferman, in Quanta', body: 'The author of the official problem statement calls Córdoba and Martínez-Zoroa the heroes of the story.', quote: 'I was thrilled that the problem was solved', src: [S.quanta] },
	{ date: '2026-09-08', lane: 'com', title: 'Tao on rumours and open science', body: 'A second thread, on how AI changes which problems are worth working on.', quote: 'We have now seen that even the rumor of someone working on a problem can trigger a massive amount of AI-powered effort to flatten it before the original research project has time to reach its full potential.', src: [S.taoToot2] },
	{ date: '2026-09-09', lane: 'pap', title: 'Blowup forces are dense', body: 'Cao, Chi and Nie start from OpenAI\'s compact blowup solution and plant it next to any given smooth solution; with zero initial velocity, blowup forces are dense in L¹<sub>t</sub>H<sup>s</sup><sub>x</sub> exactly when s &lt; 1/2. With its own Lean project.', src: [S.ccn] },
	{ date: '2026-09-10', lane: 'oai', title: 'OpenAI updates its post', body: 'After an internal investigation. The Lean repository\'s second commit (f9e8bc5), the one the October audit examines, is also dated 10 September.', quote: 'Following an investigation, we have confirmed that Buckmaster’s Codex prompts over the two months preceding this announcement and paper on September 8, 2026, could not have influenced the system in any way, including through training.', src: [S.openai, S.repo] },
	{ date: '2026-09-11', lane: 'com', title: 'The Clay Institute', body: 'The Millennium Prize page now lists Navier–Stokes under "Active problems". Clay\'s president Martin Bridson had stressed that a solution must appear in peer-reviewed form and then be scrutinised further (Nature, via Wikipedia).', quote: 'The process is deliberately unhurried, but we will provide updates.', src: [S.clay, S.wiki] },
	{ date: '2026-09-11', lane: 'com', title: '"A Severe Misalignment of AI in Mathematics"', body: 'An open letter from Fields medallists (24 at publication, 28 later, per Wikipedia) against AI companies treating open problems as benchmarks. Quoted in the October audit:', quote: 'But solving problems is only a tool and proxy for achieving the primary goal of conceptual understanding and insight.', src: [S.wiki, S.audit] },
	{ date: '2026-09-13', lane: 'oai', title: 'No user inputs after 3 July', body: 'An OpenAI spokesperson tells the Washington Post that no user inputs submitted after 3 July could have influenced the system (reported by Wikipedia).', src: [S.wiki] },
	{ date: '2026-09-15', lane: 'ba', title: 'The IPM paper on arXiv', body: 'Alpöge, Buckmaster and Coiculescu: IPM blowup on 𝕋² with a uniformly space-time smooth force. "LLM-assisted and Lean formalized proof."', src: [S.ipm] },
	{ date: '2026-09-17', lane: 'pap', title: 'What the force must look like', body: 'Constantin, Ignatova and Vicol prove that for constructions like OpenAI\'s (anisotropic Type II bounds, exact axisymmetry in the core) the force can neither vanish identically near the singular point nor be real analytic in space.', src: [S.civ] },
	{ date: '2026-09-28', lane: 'pap', title: 'A readable Part I', body: 'Lei and Ren rewrite the profile construction of OpenAI\'s paper, with a new linear model for the inner core; Part II on the oscillatory pulses is announced. Not to be submitted to a journal.', quote: 'We regard OpenAI\'s work as a major advance on the Navier-Stokes Millennium Prize Problem.', src: [S.lr] },
	{ date: '2026-10-06', lane: 'pap', title: '"Navier-Stokes lost in translation"', body: 'Bastounis, Circelli and Hansen compare OpenAI\'s Lean code with the paper and find places where Lean proves different or weaker intermediate statements by different arguments. They make no claim about whether the paper\'s proof is correct.', quote: 'we show that the formalised Lean proof does not correspond to the NL proof of blow-up of solutions to the Navier-Stokes equations.', src: [S.audit] },
	{ date: '2026-10-13', lane: 'com', title: 'Scientific American: different methods after all', body: 'Several groups working through the OpenAI paper say it does not follow the Córdoba–Martínez-Zoroa program, though it exploits the same smooth-force route. Camillo De Lellis: "I honestly don’t see a factual resolution of this."', quote: 'the resemblance between the two groups’ methods now seems merely skin-deep.', src: [S.sciam] },
];

// Piecewise-linear date scale: late August compressed, 1–13 September wide, then compressed
const SEGMENTS: [string, string, number][] = [
	['2026-08-13', '2026-09-01', 190],
	['2026-09-01', '2026-09-14', 560],
	['2026-09-14', '2026-10-31', 270],
];
const day = (iso: string): number => Date.parse(iso + 'T00:00:00Z') / 86400000;

export function sagaFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 9',
		'August–October 2026, in four lanes',
		'Choose an event from the list, click a dot, or use Previous and Next to read its sources. With a dot focused, use the arrow keys, Home or End. Early September has an expanded date scale. Dates follow the cited accounts; the New York late-night release on 7 September was on 8 September in UTC. The two accounts of the calls on 6 September are presented separately.',
	);
	const W = 1100, LANE_Y: Record<Lane, number> = { ba: 64, oai: 112, com: 160, pap: 208 }, X0 = 76, AXIS = 244;
	const scroller = document.createElement('div');
	scroller.className = 'saga-scroll';
	scroller.tabIndex = 0;
	scroller.setAttribute('role', 'region');
	scroller.setAttribute('aria-label', 'Timeline chart; scroll horizontally or use the event list below');
	fig.body.appendChild(scroller);
	const svg = el('svg', { viewBox: `0 0 ${W} 280`, role: 'group', 'aria-label': 'Events from August to October 2026' }, scroller);
	const detail = document.createElement('div');
	detail.className = 'saga-detail';
	detail.setAttribute('role', 'region');
	detail.setAttribute('aria-label', 'Selected timeline event');
	detail.setAttribute('aria-live', 'polite');
	fig.body.appendChild(detail);

	const xOf = (iso: string): number => {
		let x = X0;
		const d = day(iso);
		for (const [a, b, w] of SEGMENTS) {
			const da = day(a), db = day(b);
			if (d < db) return x + ((d - da) / (db - da)) * w;
			x += w;
		}
		return x;
	};
	const total = SEGMENTS.reduce((s, x) => s + x[2], 0);
	// Shaded wide segment
	el('rect', { x: xOf('2026-09-01'), y: 36, width: SEGMENTS[1][2], height: AXIS - 36, fill: '#ffffff', 'fill-opacity': 0.02 }, svg);
	for (const [lane, y] of Object.entries(LANE_Y) as [Lane, number][]) {
		el('line', { x1: X0, x2: X0 + total, y1: y, y2: y, stroke: '#23232d' }, svg);
		text(svg, 8, y - 12, LANES[lane].label, { 'font-size': 11, fill: LANES[lane].color });
	}
	el('line', { x1: X0, x2: X0 + total, y1: AXIS, y2: AXIS, stroke: '#3a3a48' }, svg);
	// Ticks
	const ticks = ['2026-08-15', '2026-08-22', '2026-09-01', '2026-09-03', '2026-09-05', '2026-09-07', '2026-09-08', '2026-09-09', '2026-09-11', '2026-09-13', '2026-09-15', '2026-10-01', '2026-10-15'];
	const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	for (const t of ticks) {
		const x = xOf(t);
		el('line', { x1: x, x2: x, y1: AXIS, y2: AXIS + 5, stroke: '#5c5c6c' }, svg);
		el('line', { x1: x, x2: x, y1: 40, y2: AXIS, stroke: '#1a1a22' }, svg);
		const [, m, d] = t.split('-').map(Number);
		text(svg, x, AXIS + 17, `${d} ${MONTH[m - 1]}`, { 'font-size': 10, 'text-anchor': 'middle', fill: '#8a8a9a' });
	}
	for (const b of ['2026-09-01', '2026-09-14']) {
		const x = xOf(b);
		text(svg, x, 32, '⋮', { 'font-size': 12, 'text-anchor': 'middle', fill: '#4a4a5a' });
	}
	const today = xOf('2026-10-29');
	el('line', { x1: today, x2: today, y1: 40, y2: AXIS, stroke: '#f07a6e', 'stroke-dasharray': '2 3', 'stroke-opacity': 0.6 }, svg);
	text(svg, today, AXIS + 17, '29 Oct: as of', { 'font-size': 9.5, 'text-anchor': 'end', fill: '#f07a6e' });
	text(svg, xOf('2026-09-01') + 4, 28, '1–13 September: expanded scale', { 'font-size': 9.5, fill: '#8a8a9a' });

	// Dots, offset when several share a day and lane
	const counts = new Map<string, number>();
	const marks = EVENTS.map((ev, i) => {
		const key = ev.date + ev.lane, k = counts.get(key) ?? 0;
		counts.set(key, k + 1);
		const same = EVENTS.filter((e) => e.date === ev.date && e.lane === ev.lane).length;
		const x = xOf(ev.date) + (k - (same - 1) / 2) * 12;
		const g = el('g', { class: 'ev', role: 'button', tabindex: i === 0 ? 0 : -1, 'aria-label': `${ev.date}: ${ev.title}`, 'aria-pressed': 'false' }, svg);
		el('title', {}, g).textContent = `${ev.date.slice(8)}/${ev.date.slice(5, 7)} · ${ev.title}`;
		const halo = el('circle', { cx: x, cy: LANE_Y[ev.lane], r: 10, fill: LANES[ev.lane].color, 'fill-opacity': 0 }, g);
		el('circle', { cx: x, cy: LANE_Y[ev.lane], r: 5, fill: LANES[ev.lane].color, stroke: '#0b0b0f', 'stroke-width': 1.5 }, g);
		g.addEventListener('click', () => show(i));
		g.addEventListener('focus', () => { if (current !== i) show(i); });
		g.addEventListener('keydown', (event) => {
			let next = i;
			if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = Math.min(EVENTS.length - 1, i + 1);
			else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = Math.max(0, i - 1);
			else if (event.key === 'Home') next = 0;
			else if (event.key === 'End') next = EVENTS.length - 1;
			else if (event.key !== 'Enter' && event.key !== ' ') return;
			event.preventDefault();
			show(next);
			marks[next].g.focus({ preventScroll: true });
		});
		return { halo, g, x };
	});

	let current = 0;
	function show(i: number): void {
		current = i;
		marks.forEach(({ halo, g }, j) => {
			halo.setAttribute('fill-opacity', j === i ? '0.3' : '0');
			g.setAttribute('tabindex', j === i ? '0' : '-1');
			g.setAttribute('aria-pressed', String(j === i));
		});
		const ev = EVENTS[i], [y, m, d] = ev.date.split('-').map(Number);
		detail.style.setProperty('--c', LANES[ev.lane].color);
		detail.innerHTML = `<span class="when">${d} ${MONTH[m - 1]} ${y} · ${LANES[ev.lane].label}</span><h3>${ev.title}</h3><div>${ev.body}</div>${ev.quote ? `<blockquote>“${ev.quote}”</blockquote>` : ''}<div class="src">Source: ${ev.src.map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`).join(' · ')}</div>`;
		pos.textContent = `${i + 1} / ${EVENTS.length}`;
		eventSelect.value = String(i);
		previous.disabled = i === 0;
		next.disabled = i === EVENTS.length - 1;
		// Keep the selected dot visible without moving the page or stealing focus.
		scroller.scrollLeft = marks[i].x / W * svg.getBoundingClientRect().width - scroller.clientWidth / 2;
	}
	const eventLabel = document.createElement('label');
	eventLabel.textContent = 'Event';
	const eventSelect = document.createElement('select');
	eventSelect.setAttribute('aria-label', 'Timeline event');
	EVENTS.forEach((ev, i) => eventSelect.add(new Option(`${ev.date} · ${ev.title}`, String(i))));
	eventSelect.addEventListener('change', () => show(Number(eventSelect.value)));
	eventLabel.appendChild(eventSelect);
	fig.controls.appendChild(eventLabel);
	const previous = button(fig.controls, '← Previous', () => show(Math.max(0, current - 1)));
	const next = button(fig.controls, 'Next →', () => show(Math.min(EVENTS.length - 1, current + 1)));
	spacer(fig.controls);
	const pos = readout(fig.controls);
	show(0);
}
