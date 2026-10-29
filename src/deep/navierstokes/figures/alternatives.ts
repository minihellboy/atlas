import { button, figure, spacer } from '../../figure';
import { tex } from '../../../tex';
import { setSelected } from '../figure-ui';

// The Clay problem's four alternatives, and the neighbouring equations, as a
// grid of (equation, domain) × (no force, smooth force). Each cell records
// what is proved, claimed or open according to the sources cited on the page.

type Status = 'regular' | 'proved' | 'claimed' | 'open' | 'none';

const STATUS: Record<Status, { label: string; color: string }> = {
	regular: { label: 'globally regular (proved)', color: 'var(--green)' },
	proved: { label: 'blowup proved earlier', color: 'var(--red)' },
	claimed: { label: 'blowup claimed (2026); Lean certificate available; review ongoing', color: 'var(--accent)' },
	open: { label: 'open', color: 'var(--muted)' },
	none: { label: 'not addressed here', color: 'var(--muted)' },
};

interface Cell {
	status: Status;
	short: string;
	clay?: string;
	title: string;
	body: string;
	src: string;
}

interface Row {
	name: string;
	sub: string;
	clay: boolean;
	cells: [Cell, Cell];
}

const ARXIV = (id: string): string => `<a href="https://arxiv.org/abs/${id}" target="_blank" rel="noopener">arXiv:${id}</a>`;
const FEFF = '<a href="https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf" target="_blank" rel="noopener">Fefferman, official problem description</a>';
const OAI_NS = '<a href="https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf" target="_blank" rel="noopener">OpenAI, Finite time blowup for Navier–Stokes</a>';
const OAI_E = '<a href="https://cdn.openai.com/pdf/315b36cd-ec98-4023-8342-93345194ece1/euler.pdf" target="_blank" rel="noopener">OpenAI, Finite time blowup for the Euler equation</a>';
const BA_E = '<a href="https://cims.nyu.edu/~tristanb/euler.pdf" target="_blank" rel="noopener">Alpöge–Buckmaster, Blowup for the Euler equations with smooth forcing</a>';
const BA_S = '<a href="https://cims.nyu.edu/~tristanb/statement.pdf" target="_blank" rel="noopener">Buckmaster\'s statement</a>';

const OPEN_A = (where: string, letter: string): Cell => ({
	status: 'open',
	short: 'Every smooth start stays smooth?',
	clay: letter,
	title: `(${letter}) Existence and smoothness on ${where}`,
	body: `Clay's positive alternative: with ν &gt; 0 and <b>no force</b>, every smooth, divergence-free initial velocity${letter === 'A' ? ' decaying as in condition (4)' : ' that is periodic'} has a smooth solution for all time${letter === 'A' ? ' with bounded energy' : ''}. Known for small data and for short times. None of the 2026 papers addresses it: a blowup driven by a force does not show that unforced flows can blow up.`,
	src: FEFF,
});

const ROWS: Row[] = [
	{
		name: 'Navier–Stokes on ℝ³',
		sub: 'ν > 0, whole space',
		clay: true,
		cells: [
			OPEN_A('ℝ³', 'A'),
			{
				status: 'claimed',
				short: 'From rest; smooth force',
				clay: 'C',
				title: '(C) Breakdown on ℝ³',
				body: 'Theorem 1.1 of the OpenAI paper: for every ν &gt; 0 there are a force f ∈ C<sub>c</sub><sup>∞</sup>(ℝ³ × (0, ∞)) and a smooth solution on [0, 1) starting from rest, supported in a fixed compact set, with bounded kinetic energy and lim sup ‖u(t)‖<sub>∞</sub> = ∞ as t ↑ 1. So no smooth global solution with bounded energy exists. Formalised in Lean as the Comparator challenge <code>navier_stokes_breakdown_R3</code>. Not yet independently refereed.',
				src: OAI_NS,
			},
		],
	},
	{
		name: 'Navier–Stokes on the torus',
		sub: 'ν > 0, ℝ³/ℤ³',
		clay: true,
		cells: [
			OPEN_A('ℝ³/ℤ³', 'B'),
			{
				status: 'claimed',
				short: 'Periodic case',
				clay: 'D',
				title: '(D) Breakdown on ℝ³/ℤ³',
				body: 'Corollary 10.6 rescales the compactly supported construction into a periodic cell and periodises it. Its force is smooth, spatially periodic, and compactly supported in time, so it satisfies Clay’s temporal decay condition (9). There is no global smooth periodic solution. Lean target: <code>navier_stokes_breakdown_periodic</code>.',
				src: OAI_NS,
			},
		],
	},
	{
		name: 'Euler on ℝ³',
		sub: 'ν = 0, not a prize problem',
		clay: false,
		cells: [
			{
				status: 'claimed',
				short: 'OpenAI companion: smooth, compactly supported data',
				title: 'Unforced Euler blowup from smooth data',
				body: 'The companion paper constructs smooth, compactly supported, divergence-free initial velocity on ℝ³ whose unforced Euler solution has lim sup ‖∇u‖<sub>∞</sub> = ∞ and ∫‖curl u‖<sub>∞</sub> dt = ∞ at a finite time, also checked in Lean. Earlier rigorous results needed rougher data: Elgindi (2019, C<sup>1,α</sup>), Córdoba–Martínez-Zoroa–Zheng (2023, smooth away from one point).',
				src: OAI_E,
			},
			{
				status: 'claimed',
				short: 'Buckmaster–Alpöge, 7 Sep 2026: force smooth through the blowup time',
				title: 'Forced Euler blowup with a smooth force',
				body: 'Axisymmetric initial velocity and force supported in a fixed solid torus; the force is smooth in space and time up to and including the blowup time; the vorticity blows up in L<sup>∞</sup> and its time integral diverges. 112 pages, checked in Lean. It continues Córdoba–Martínez-Zoroa (2023), whose force was only C<sup>1,1/2−ε</sup>.',
				src: BA_E,
			},
		],
	},
	{
		name: 'Euler in a cylinder',
		sub: 'with a solid wall',
		clay: false,
		cells: [
			{
				status: 'proved',
				short: 'Chen–Hou 2022/23, computer-assisted',
				title: 'Euler blowup at a boundary',
				body: 'Chen and Hou proved stable, nearly self-similar blowup for smooth data in an axially periodic cylinder with an impermeable wall, the scenario Luo and Hou had found numerically in 2013, combining analysis with rigorous computer-verified estimates. The wall is essential to the mechanism, which is why it does not touch the whole-space problem.',
				src: `${ARXIV('2210.07191')}, ${ARXIV('2305.05660')}`,
			},
			{ status: 'none', short: '—', title: 'Not considered', body: 'This comparison concerns the known unforced blowup construction at a wall; it makes no general claim that all flows in a cylinder blow up.', src: '' },
		],
	},
	{
		name: 'Hypodissipative Navier–Stokes',
		sub: 'weaker viscosity (−Δ)^γ',
		clay: false,
		cells: [
			{ status: 'none', short: '—', title: 'Unforced', body: 'No result claimed in the sources used here.', src: '' },
			{
				status: 'proved',
				short: 'Córdoba–Martínez-Zoroa–Zheng 2024, rough force; smooth force announced, unreleased',
				title: 'Forced hypodissipative blowup',
				body: 'Córdoba, Martínez-Zoroa and Zheng proved blowup for small dissipation orders with a force in L<sup>1</sup><sub>t</sub>C<sup>1,ε</sup><sub>x</sub> ∩ L<sup>∞</sup><sub>t</sub>L<sup>2</sup><sub>x</sub>. Buckmaster wrote on 7 September that he and Alpöge "believe we also have blowup for hypo-dissipative Navier-Stokes" with smooth forcing, but were not releasing it because the Lean verification had not finished.',
				src: `${ARXIV('2407.06776')}; ${BA_S}`,
			},
		],
	},
	{
		name: 'Averaged Navier–Stokes',
		sub: 'Tao\'s modified nonlinearity',
		clay: false,
		cells: [
			{
				status: 'proved',
				short: 'Tao 2016',
				title: 'Blowup for an averaged equation',
				body: 'Tao replaced the nonlinearity by an average that keeps the energy identity and constructed finite-time blowup. Energy estimates shared by the two equations cannot establish regularity for the original equation on their own; its additional structure matters.',
				src: ARXIV('1402.0290'),
			},
			{ status: 'none', short: '—', title: 'Not considered', body: 'The point of Tao\'s model is the unforced equation.', src: '' },
		],
	},
	{
		name: 'Two dimensions',
		sub: 'Navier–Stokes and Euler',
		clay: false,
		cells: [
			{
				status: 'regular',
				short: 'Regular for all time (Figure 1)',
				title: 'Two-dimensional flows are globally regular',
				body: 'Fefferman: "In two dimensions, the analogues of assertions (A) and (B) have been known for a long time (Ladyzhenskaya), also for the more difficult case of the Euler equations." Vorticity is transported, never stretched.',
				src: FEFF,
			},
			{
				status: 'regular',
				short: 'Regular with a smooth force too',
				title: 'A smooth force does not help in 2D',
				body: 'The same argument works with a smooth, decaying force added: in two dimensions the force only feeds in vorticity at a bounded rate, and nothing amplifies it. (A standard fact; the sources on this page do not discuss the forced 2D case.)',
				src: '',
			},
		],
	},
];

export function alternativesFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'The four Clay alternatives, and where the 2026 papers land',
		`Fefferman's problem statement asks for a proof of any one of four statements: (A) or (B), smoothness for every unforced flow on ${tex`\R^3`} or the torus, or (C) or (D), breakdown for some smooth force. The two halves are not negations of each other: (C) can be true while (A) is also true. OpenAI's paper claims (C) and (D); the unforced question stays open. Click a cell for details; the lower rows are related equations that are not prize problems.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'alt-wrap';
	fig.body.appendChild(wrap);
	const left = document.createElement('div');
	wrap.appendChild(left);
	const table = document.createElement('table');
	table.className = 'alt';
	left.appendChild(table);
	const legend = document.createElement('div');
	legend.className = 'legend';
	legend.innerHTML = (Object.keys(STATUS) as Status[])
		.filter((s) => s !== 'none')
		.map((s) => `<span style="--c:${STATUS[s].color}">${STATUS[s].label}</span>`)
		.join('');
	left.appendChild(legend);
	const detail = document.createElement('div');
	detail.className = 'alt-detail';
	detail.id = 'ns-alternative-detail';
	detail.setAttribute('role', 'region');
	detail.setAttribute('aria-label', 'Selected alternative details');
	detail.setAttribute('aria-live', 'polite');
	wrap.appendChild(detail);

	let showAll = false;
	let selected: Cell = ROWS[0].cells[1];
	const choices = new Map<Cell, HTMLButtonElement>();

	function select(cell: Cell): void {
		selected = cell;
		for (const [candidate, b] of choices) {
			setSelected(b, candidate === cell);
			b.parentElement!.classList.toggle('sel', candidate === cell);
		}
		const s = STATUS[cell.status];
		detail.style.borderTop = `2px solid ${s.color}`;
		detail.innerHTML = `<h3>${cell.title}</h3><p style="color:${s.color};font:11px var(--mono);text-transform:uppercase;letter-spacing:.05em">${s.label}</p><p>${cell.body}</p>${cell.src ? `<p class="src">Source: ${cell.src}</p>` : ''}`;
	}

	function render(): void {
		const rows = ROWS.filter((r) => showAll || r.clay);
		choices.clear();
		table.innerHTML = `<caption class="sr-only">Compare unforced and forced equations. Select an alternative to read its statement and source.</caption><thead><tr><th scope="col">Setting</th><th scope="col">No force (f ≡ 0)</th><th scope="col">Force allowed</th></tr></thead><tbody></tbody>`;
		for (const row of rows) {
			const tr = document.createElement('tr');
			tr.innerHTML = `<th class="row" scope="row">${row.name}<small>${row.sub}</small></th>`;
			for (const cell of row.cells) {
				const td = document.createElement('td');
				td.style.setProperty('--c', STATUS[cell.status].color);
				const choice = document.createElement('button');
				choice.type = 'button';
				choice.className = 'alt-choice';
				choice.setAttribute('aria-controls', detail.id);
				choice.innerHTML = `${cell.clay ? `<span class="clay">${cell.clay}</span> ` : ''}<span class="tag">${cell.status === 'claimed' ? 'Claimed (2026)' : cell.status === 'none' ? '' : STATUS[cell.status].label.split(' (')[0]}</span> <span>${cell.short}</span>`;
				choice.setAttribute('aria-label', `${choice.textContent}. ${row.name}: ${cell.title}`);
				choice.addEventListener('click', () => select(cell));
				choices.set(cell, choice);
				td.appendChild(choice);
				tr.appendChild(td);
			}
			table.querySelector('tbody')!.appendChild(tr);
		}
		if (!choices.has(selected)) selected = ROWS[0].cells[1];
		select(selected);
	}

	const clay = button(fig.controls, 'The prize problem', () => {
		showAll = false;
		setSelected(clay, true);
		setSelected(all, false);
		render();
	});
	const all = button(fig.controls, 'Neighbouring equations too', () => {
		showAll = true;
		setSelected(all, true);
		setSelected(clay, false);
		render();
	});
	setSelected(clay, true);
	setSelected(all, false);
	spacer(fig.controls);
	const note = document.createElement('span');
	note.className = 'readout';
	note.textContent = 'Select a cell to read its statement and source. Keyboard: Tab, then Enter or Space.';
	fig.controls.appendChild(note);
	render();
}
