import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';

const W = 1100, H = 430;

interface Stage {
	name: string;
	space: string;
	dim: string;
	generic: [string, string];
	zero: [string, string];
	one: [string, string];
	inf: [string, string] | null; // null: nothing lies over ∞ at this stage
	compact: boolean;
	note: string;
}

const STAGES: Stage[] = [
	{
		name: 'S', space: 'S, a rational elliptic surface', dim: 'complex dimension 2',
		generic: ['elliptic curve', 'ℂ / (ℤ + ℤτ)'], zero: ['type IV*', 'seven rational curves'], one: ['type III', 'two tangent curves'], inf: ['type I₁', 'a nodal curve'],
		compact: true, note: 'An algebraic surface: the blow-up of the plane at nine points. Everything after this step leaves algebraic geometry.',
	},
	{
		name: 'M×', space: 'M×, the ℂ*-bundle of the line bundle M = 𝒪(P − O)', dim: 'complex dimension 3',
		generic: ['ℂ*-bundle over E', 'ℂ² / ℤ³'], zero: ['ℂ*-bundle', 'over IV*'], one: ['ℂ*-bundle', 'over III'], inf: ['ℂ*-bundle', 'over I₁'],
		compact: false, note: 'Not compact: each fibre of M× → S is a punctured line. Its fibre over t is a semiabelian variety with π₁ = ℤ³.',
	},
	{
		name: 'X°(u)', space: 'X°(u) = M× / ℤ over the affine line', dim: 'complex dimension 3',
		generic: ['complex 2-torus', 'ℂ² / ℤ⁴'], zero: ['singular fibre', 'from IV*'], one: ['singular fibre', 'from III'], inf: null,
		compact: false, note: 'ℤ acts by translation by −6P on S, lifted to M× by u·φ. The lift φ vanishes over t = ∞, so that fibre has to be left out.',
	},
	{
		name: 'X(u)', space: 'X(u), filled in over ∞ by a Mumford degeneration', dim: 'complex dimension 3',
		generic: ['complex 2-torus', 'ℂ² / ℤ⁴'], zero: ['singular fibre', 'from IV*'], one: ['singular fibre', 'from III'], inf: ['glued dP₆', 'Euler number 2'],
		compact: true, note: 'Compact, with a holomorphic section, but its fundamental group is infinite: the circle of the ℂ*-bundle survives.',
	},
	{
		name: 'Y', space: 'Y, after logarithmic transforms at 0 and 1', dim: 'complex dimension 3',
		generic: ['complex 2-torus', 'ℂ² / ℤ⁴'], zero: ['3 × bielliptic', 'multiple fibre'], one: ['4 × bielliptic', 'multiple fibre'], inf: ['glued dP₆', 'Euler number 2'],
		compact: true, note: 'Simply connected with the homology of a sphere when the twists satisfy |4m + 3n| = 1: diffeomorphic to S⁶.',
	},
];

// Figure 9: the five stages of the construction as fibrations over the t-line
export function fibrationFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 9',
		'Five spaces over the same Riemann sphere',
		`Each stage is a family of spaces over the ${tex`t`}-line ${tex`\mathbb{P}^1`}; the cards show the fibre over a general point and over the three special points ${tex`0, 1, \infty`}. Step through the construction: an elliptic surface, a ${tex`\mathbb{C}^*`}-bundle over it, a quotient by ${tex`\Z`} that turns every general fibre into a compact 2-torus, a toric filling at ${tex`\infty`}, and two logarithmic transforms. Stages with a dashed outline are not compact.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The construction as a sequence of fibrations over the projective line' }, wideHost(fig.body, 760));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const XS = { zero: 170, one: 420, gen: 660, inf: 920 };
	let stage = 4;
	const buttons = STAGES.map((s, i) => button(fig.controls, s.name, () => { stage = i; draw(); }));

	function card(x: number, lines: [string, string] | null, color: string, label: string): void {
		const y = 110, w = 190, h = 150;
		el('line', { x1: x, y1: y + h, x2: x, y2: 352, stroke: lines ? color : '#30303d', 'stroke-width': 1.5, 'stroke-dasharray': lines ? 'none' : '4 5' }, g);
		el('circle', { cx: x, cy: 356, r: 5, fill: lines ? color : '#30303d' }, g);
		text(g, x, 386, label, { 'font-size': 15, 'text-anchor': 'middle', fill: ink.text });
		if (!lines) {
			text(g, x, y + h / 2, 'no fibre yet', { 'font-size': 14, 'text-anchor': 'middle', fill: ink.muted });
			return;
		}
		el('rect', { x: x - w / 2, y, width: w, height: h, rx: 10, fill: '#171720', stroke: color, 'stroke-width': 1.6 }, g);
		text(g, x, y + 62, lines[0], { 'font-size': 17, 'text-anchor': 'middle', fill: color, 'font-family': 'Georgia, serif' });
		text(g, x, y + 92, lines[1], { 'font-size': 14, 'text-anchor': 'middle', fill: ink.muted });
	}

	function draw(): void {
		const s = STAGES[stage];
		buttons.forEach((b, i) => b.classList.toggle('on', i === stage));
		g.replaceChildren();
		el('rect', { x: 30, y: 44, width: W - 60, height: 260, rx: 16, fill: 'none', stroke: s.compact ? '#3a3a4a' : ink.muted, 'stroke-width': 1.2, 'stroke-dasharray': s.compact ? 'none' : '7 6' }, g);
		text(g, 50, 32, `${s.space}  ·  ${s.dim}  ·  ${s.compact ? 'compact' : 'not compact'}`, { 'font-size': 15, fill: ink.text });
		el('line', { x1: 60, y1: 356, x2: W - 60, y2: 356, stroke: '#4a4a5c', 'stroke-width': 2 }, g);
		text(g, W - 56, 361, 'ℙ¹', { 'font-size': 15, fill: ink.muted });
		card(XS.zero, s.zero, ink.blue, 't = 0');
		card(XS.one, s.one, ink.green, 't = 1');
		card(XS.gen, s.generic, ink.text, 'general t');
		card(XS.inf, s.inf, ink.gold, 't = ∞');
		text(g, XS.zero, 410, 'monodromy of order 3', { 'font-size': 12, 'text-anchor': 'middle' });
		text(g, XS.one, 410, 'monodromy of order 4', { 'font-size': 12, 'text-anchor': 'middle' });
		text(g, XS.inf, 410, 'unipotent monodromy', { 'font-size': 12, 'text-anchor': 'middle' });
		out.textContent = s.note;
	}
	draw();
}
