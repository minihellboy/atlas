import { el } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { conicKakeya, dvirBound, fmul, fsub, gf, minimalPlaneSearch, planeKakeya, planeLine, planeMinimum, rng, type GF } from '../math';
import { C, label } from './common';

const W = 1100, H = 560;
const QS = [3, 4, 5, 7, 8, 9, 11, 13];
const MULT = ['#2a2a36', C.green, C.blue, C.gold, C.red, C.pink, C.violet];

// Figure 4: build a Kakeya set in the plane over F_q one line per direction
export function ffBuilderFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'A Kakeya set over a finite field, one line per direction',
		`The plane ${tex`\F_q^2`} has ${tex`q + 1`} directions: slopes ${tex`m \in \F_q`} and the vertical. Pick a direction on the right, then click any point: the line of that direction through the point is added and the next direction becomes active. Points are coloured by how many chosen lines pass through them (green 1, blue 2, gold 3, red 4 or more). The count is checked against Faber's incidence formula ${tex`|K| = q(q+1)/2 + \sigma`}, ${tex`\sigma = \sum_A \binom{m_A - 1}{2}`}, and against the minimum found by Blokhuis and Mazzocca. <b>Search</b> runs an exhaustive branch-and-bound over all choices (lines of slope 0 and ∞ through the origin, by translation) and reports the smallest ${tex`\sigma`}. Field elements are numbered ${tex`0, \dots, q-1`}; for ${tex`q = 4, 8, 9`} these are polynomials over ${tex`\F_2`} or ${tex`\F_3`} read as base-${tex`p`} digits, so lines need not look straight.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A grid of points of the finite plane with lines chosen' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let q = 5, F: GF = gf(q), c: number[] = conicKakeya(F), active = 0, searchNote = '';

	function setQ(nq: number): void {
		q = nq;
		F = gf(q);
		c = conicKakeya(F);
		active = 0;
		searchNote = '';
		draw();
	}

	function draw(): void {
		g.replaceChildren();
		const K = planeKakeya(F, c);
		const S = Math.min(80, 460 / q), X0 = 60, Y0 = 40 + 460;
		const P = (x: number, y: number): [number, number] => [X0 + (x + 0.5) * S, Y0 - (y + 0.5) * S];
		el('rect', { x: X0, y: Y0 - q * S, width: q * S, height: q * S, fill: '#111117', stroke: C.axis }, g);
		for (let i = 0; i < q; i++) {
			label(g, P(i, 0)[0], Y0 + 16, String(i), 10, C.dim, { 'text-anchor': 'middle' });
			label(g, X0 - 8, P(0, i)[1] + 4, String(i), 10, C.dim, { 'text-anchor': 'end' });
		}
		label(g, X0 + (q * S) / 2, Y0 + 34, 'x', 12, C.muted, { 'text-anchor': 'middle' });
		label(g, X0 - 28, Y0 - (q * S) / 2, 'y', 12, C.muted);
		const hi = new Set(planeLine(F, active, c[active]));
		for (let y = 0; y < q; y++)
			for (let x = 0; x < q; x++) {
				const idx = x + q * y, m = K.mult[idx];
				const [cx, cy] = P(x, y);
				const dot = el('circle', { cx, cy, r: Math.max(3, S * 0.28), fill: MULT[Math.min(m, 4)], stroke: hi.has(idx) ? C.text : 'none', 'stroke-width': 2, cursor: 'pointer' }, g);
				dot.addEventListener('click', () => {
					c[active] = active === q ? x : fsub(F, y, fmul(F, active, x));
					active = (active + 1) % (q + 1);
					searchNote = '';
					draw();
				});
			}
		// direction chips
		const cols = q + 1 > 8 ? 2 : 1, perCol = Math.ceil((q + 1) / cols);
		label(g, 600, 40, 'direction (click to make active) and its chosen line', 12, C.muted);
		for (let m = 0; m <= q; m++) {
			const col = Math.floor(m / perCol), row = m % perCol;
			const x = 600 + col * 240, y = 56 + row * Math.min(34, 460 / perCol);
			const chip = el('g', { cursor: 'pointer' }, g);
			el('rect', { x, y, width: 228, height: Math.min(28, 440 / perCol), rx: 4, fill: m === active ? '#1d2a26' : '#15151c', stroke: m === active ? C.green : C.axis }, chip);
			const eq = m === q ? `vertical: x = ${c[m]}` : `slope ${m}: y = ${m === 0 ? '' : m === 1 ? 'x + ' : `${m}x + `}${c[m]}`;
			label(chip, x + 10, y + Math.min(19, 300 / perCol), eq, Math.min(13, 260 / perCol + 4), m === active ? C.text : C.muted);
			chip.addEventListener('click', () => {
				active = m;
				draw();
			});
		}
		const min = planeMinimum(q);
		out.textContent = `q = ${q}: |K| = ${K.size} points; q(q+1)/2 + σ = ${(q * (q + 1)) / 2} + ${K.sigma} = ${(q * (q + 1)) / 2 + K.sigma} (Faber) · minimum ${min} = q(q+1)/2${q % 2 ? ' + (q−1)/2' : ''} (Blokhuis–Mazzocca${q % 2 ? '' : ': a dual hyperoval'}) · Dvir's bound C(q+1, 2) = ${dvirBound(q, 2)} · all q² = ${q * q}${searchNote ? ' · ' + searchNote : ''}`;
	}

	select(fig.controls, 'q', QS.map(String), (i) => setQ(QS[i]));
	(fig.controls.querySelector('select') as HTMLSelectElement).value = String(QS.indexOf(q));
	button(fig.controls, 'Minimal example', () => {
		c = conicKakeya(F);
		searchNote = q % 2 ? 'tangents to the parabola y = x², and x = 0' : 'the lines y = mx + m² and x = 0, no three concurrent';
		draw();
	});
	button(fig.controls, 'Bush', () => {
		c = c.map(() => 0);
		searchNote = 'every line through the origin: q² points';
		draw();
	});
	button(fig.controls, 'Random', () => {
		const r = rng(Math.floor(Math.random() * 1e9));
		c = c.map(() => Math.floor(r() * q));
		searchNote = '';
		draw();
	});
	button(fig.controls, 'Search', () => {
		if (q > 9) {
			searchNote = 'search is offered for q ≤ 9 (it grows like q^(q−1))';
			draw();
			return;
		}
		const known = planeKakeya(F, conicKakeya(F)).sigma;
		const t0 = performance.now();
		const r = minimalPlaneSearch(F, known + 1);
		if (r.example) c = r.example;
		searchNote = `search: smallest σ = ${r.sigma}, so the minimum is ${(q * (q + 1)) / 2 + r.sigma} (${r.nodes.toLocaleString('en')} nodes, ${Math.round(performance.now() - t0)} ms)`;
		draw();
	});
	draw();
}
