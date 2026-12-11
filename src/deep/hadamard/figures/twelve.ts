import { button, readout } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { SLOTS } from '../data';
import { build2026, check, generators, pafSum, rowSum } from '../math';

// Structure of the twelve matrices as analysed by Egan, Kotsireas, London and
// Ó Catháin (arXiv:2610.27175v2, Tables 1 and 2); the last columns are filled
// in by this page for the nine cyclic orders
const PAPER: Record<number, { group: string; P: string; U: string; orbits: string }> = {
	668: { group: 'ℤ₁₆₆', P: '−4', U: '1', orbits: '166' },
	716: { group: 'ℤ₁₇₈', P: '−4', U: '1', orbits: '178' },
	892: { group: 'ℤ₂₂₃', P: '0', U: '3', orbits: '75' },
	1132: { group: 'ℤ₂₈₃', P: '0', U: '3', orbits: '95' },
	1244: { group: 'ℤ₃₁₁', P: '0', U: '5', orbits: '63' },
	1388: { group: 'ℤ₂ × ℤ₃ × ℤ₅₇', P: '−20, +4', U: '6', orbits: '70' },
	1436: { group: 'ℤ₂² × ℤ₈ × ℤ₁₁', P: '−28, +4', U: '5', orbits: '96' },
	1676: { group: 'ℤ₄₁₈', P: '−4', U: '15', orbits: '42' },
	1772: { group: 'ℤ₄₄₂', P: '−4', U: '12', orbits: '50' },
	1916: { group: 'ℤ₂² × ℤ₁₁₉', P: '−12, +4', U: '12 / 4', orbits: '46 / 128' },
	1948: { group: 'ℤ₄₈₇', P: '0', U: '9', orbits: '55' },
	1964: { group: 'ℤ₄₉₁', P: '0', U: '7', orbits: '71' },
};

// Figure 6: the twelve orders, their structure, and this page's own check of nine of them
export function twelveFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'The twelve matrices',
		`Columns two to seven are the analysis of Egan, Kotsireas, London and Ó Catháin: the order is ${tex`n = 4v + b`}, with four generators on a group ${tex`G`} of order ${tex`v`} and a border of width ${tex`b`}; ${tex`\sum P`} is the constant value of the summed autocorrelation (two values for the three non-cyclic groups: on and off a subgroup); ${tex`|U|`} is the order of a group of multipliers under which the generators are invariant, and the number of orbits is the number of signs that were actually free in the search. The row sums and the verdict are computed here from the published signs, for the nine matrices over cyclic groups. The other three need the layout of a wider border, which this page has not reconstructed; the paper reports verifying all twelve.`,
	);
	const wrap = document.createElement('div');
	wrap.className = 'had-scroll';
	fig.body.appendChild(wrap);
	const out = readout(fig.controls);
	const verdict = new Map<number, string>();

	function draw(): void {
		wrap.innerHTML = `<table class="had-twelve"><thead><tr><th>n</th><th>n / 4</th><th>b</th><th class="left">G</th><th>v</th><th>Σ P</th><th>|U|</th><th>orbits</th><th class="left">row sums (computed)</th><th class="left">Σ P (computed)</th><th class="left">H·Hᵀ = n·I</th></tr></thead><tbody>${SLOTS.map((s) => {
			const p = PAPER[s.order];
			let sums = '—', value = '—';
			if (s.cyclic) {
				const X = generators(s.order), v = X[0].length;
				const values = new Set<number>();
				for (let d = 1; d < v; d++) values.add(pafSum(X, d));
				sums = X.map(rowSum).join(', ');
				value = [...values].join(', ').replace(/-/g, '−');
			}
			const state = verdict.get(s.order) ?? (s.cyclic ? 'not run yet' : 'not reconstructed');
			return `<tr><th>${s.order}</th><td>${s.order / 4}</td><td>${s.border}</td><td class="left">${p.group}</td><td>${s.signs / 4}</td><td>${p.P}</td><td>${p.U}</td><td>${p.orbits}</td><td class="left">${sums}</td><td class="left">${value}</td><td class="left ${state.startsWith('✓') ? 'ok' : state.startsWith('✗') ? 'bad' : ''}">${state}</td></tr>`;
		}).join('')}</tbody></table>`;
	}

	button(fig.controls, 'Check all nine', (b) => {
		b.disabled = true;
		const todo = SLOTS.filter((s) => s.cyclic).map((s) => s.order);
		let pairs = 0;
		const t0 = performance.now();
		const step = (): void => {
			const order = todo.shift();
			if (order === undefined) {
				out.textContent = `${pairs.toLocaleString('en')} row pairs checked in ${((performance.now() - t0) / 1000).toFixed(1)} s`;
				b.disabled = false;
				return;
			}
			const result = check(build2026(order));
			pairs += result.pairs;
			verdict.set(order, result.hadamard ? `✓ ${result.pairs.toLocaleString('en')} pairs` : `✗ ${result.bad} pairs fail`);
			draw();
			setTimeout(step, 10);
		};
		step();
	});
	draw();
}
