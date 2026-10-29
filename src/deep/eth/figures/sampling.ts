import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { chart, ink, label, panel, playback, select, studyFigure } from '../../study';
import type { CNF } from '../sat';
import { leafProbabilities, prefixCounts, unrank } from '../transfers';

const FORMULAS: CNF[] = [
	{ n: 3, clauses: [[1, 2, 3]] },
	{ n: 4, clauses: [[1, 2], [-1, 3], [2, 4]] },
	{ n: 3, clauses: [[1], [-1]] },
];

export function samplingFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab A', 'Turn an exact count into an unbiased solution',
		`At each node the number is the count of satisfying completions. Choose a child with probability child count / parent count; these ratios telescope to ${tex`1/\#F`} at every satisfying leaf. Choosing uniformly between feasible branches (blue bars) is generally biased. This small oracle enumerates the truth table, not the claimed subexponential algorithm. Play visits ranks in order; Draw sample uses a uniform random integer with rejection to avoid modulo bias.`);
	fig.body.classList.add('study-grid');
	const leftPanel = panel(fig.body, 'A tree of conditional counts');
	const formula = document.createElement('p'); formula.className = 'study-note'; leftPanel.appendChild(formula);
	const left = chart(leftPanel, 'Conditional counts for every Boolean assignment prefix', 320);
	const right = chart(panel(fig.body, 'Probability of each satisfying assignment'), 'Uniform count-weighted probabilities versus fair feasible-branch probabilities', 320);
	let preset = 0, rank = 0, elapsed = 0;
	let counts = prefixCounts(FORMULAS[preset]);
	const out = readout(fig.controls);
	function draw(): void {
		const f = FORMULAS[preset], total = counts.get('')!;
		rank = Math.min(rank, Math.max(0, total - 1));
		const sample = total ? unrank(counts, rank) : '';
		formula.textContent = f.clauses.map((c) => '(' + c.map((l) => `${l < 0 ? '¬' : ''}x${Math.abs(l)}`).join(' ∨ ') + ')').join(' ∧ ');
		left.replaceChildren(); right.replaceChildren();
		const X = (p: string): number => 25 + ((p ? parseInt(p, 2) : 0) + 0.5) / 2 ** p.length * 450;
		const Y = (p: string): number => 28 + p.length * 61;
		for (const [prefix, count] of [...counts].sort((a, b) => a[0].length - b[0].length)) {
			const active = total > 0 && sample.startsWith(prefix);
			if (prefix) { const parent = prefix.slice(0, -1); el('line', { x1: X(parent), y1: Y(parent), x2: X(prefix), y2: Y(prefix), stroke: active ? ink.gold : ink.line, 'stroke-width': active ? 2 : 1 }, left); }
			el('circle', { cx: X(prefix), cy: Y(prefix), r: 9, fill: count === 0 ? '#382027' : active ? '#3d331a' : '#1b2c32', stroke: active ? ink.gold : ink.line }, left);
			const t = label(left, X(prefix), Y(prefix) + 4, String(count), count ? ink.text : ink.red, 10); t.setAttribute('text-anchor', 'middle');
		}
		label(left, 20, 308, total ? `rank ${rank} → assignment ${sample}` : 'No satisfying leaf: sampling is undefined', total ? ink.gold : ink.red, 12);
		const exact = leafProbabilities(counts, true), fair = leafProbabilities(counts, false);
		const leaves = [...exact.keys()], peak = Math.max(0.2, ...exact.values(), ...fair.values());
		leaves.forEach((leaf, j) => {
			const width = 440 / leaves.length, x = 35 + j * width;
			for (const [probability, dx, color] of [[exact.get(leaf)!, 0, ink.green], [fair.get(leaf)!, width * 0.4, ink.blue]] as const) {
				const height = probability / peak * 200;
				el('rect', { x: x + dx, y: 250 - height, width: width * 0.32, height, fill: color }, right);
			}
			const t = label(right, x + width * 0.35, 275, leaf, leaf === sample ? ink.gold : ink.muted, 10); t.setAttribute('text-anchor', 'middle');
		});
		label(right, 35, 24, total ? `green: 1/${total} each   blue: fair branches` : 'Unsatisfiable formula', ink.text, 12);
		label(right, 35, 308, 'Equal branch probabilities need not give equal leaves', ink.muted, 11);
		range.max = String(Math.max(0, total - 1)); range.value = String(rank); range.disabled = !total;
		range.parentElement!.querySelector('output')!.textContent = String(rank);
		drawButton.disabled = !total;
		out.textContent = total ? `#F = ${total} · selected assignment = ${sample} · weighted probability = ${(1 / total).toFixed(5)} · fair-branch probability = ${fair.get(sample)!.toFixed(5)} · every rank maps to one satisfying assignment` : '#F = 0 · no witness or uniform satisfying distribution exists';
		left.setAttribute('aria-label', out.textContent);
	}
	select(fig.controls, 'Formula', ['One 3-clause · 7 solutions', 'Four variables · interacting clauses', 'Unsatisfiable'], (i) => { preset = i; rank = 0; counts = prefixCounts(FORMULAS[i]); draw(); });
	const range = slider(fig.controls, 'Solution rank', { min: 0, max: 6, step: 1, value: 0 }, (v) => { rank = v; draw(); });
	const drawButton = button(fig.controls, 'Draw sample', () => {
		const total = counts.get('')!; if (!total) return;
		const limit = Math.floor(2 ** 32 / total) * total, word = new Uint32Array(1);
		do { crypto.getRandomValues(word); } while (word[0] >= limit);
		rank = word[0] % total; draw();
	});
	playback(fig.controls, fig.root, (dt) => { elapsed += dt; if (elapsed > 0.8) { elapsed = 0; rank = (rank + 1) % Math.max(1, counts.get('')!); draw(); } });
	fig.controls.appendChild(out); draw();
}
