import { wideHost } from '../../figure';
import { el, text } from '../../../overview/thumbs/svg';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { greedyParts, jCoefficients, MONSTER_DIMS, MOONSHINE, orderFromFactors, SPORADICS, type Family } from '../math';

const W = 1100, H = 400;
const COLORS: Record<Family, string> = { Mathieu: ink.blue, Leech: ink.green, Monster: ink.gold, Pariah: ink.red };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => (n === 1 ? '' : String(n).split('').map((d) => SUP[Number(d)]).join(''));

// Figure 7: the 26 sporadic groups in their families (the happy family of
// 20 inside the Monster in three generations, and the 6 pariahs), each order
// computed from its factorisation; below, the first coefficients of j split
// into dimensions of Monster representations
export function sporadicFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'Twenty-six sporadic groups, and the Monster in the coefficients of j',
		`Every finite simple group is cyclic of prime order, alternating, of Lie type, or one of 26 exceptions. Twenty of these live inside the Monster, in Griess's three generations: the Mathieu groups (codes, the Golay code above), the Leech lattice groups, and the other sections of the Monster. Six pariahs do not. Arrows show where each generation is built from the last. Click a group for its order, computed here from the prime factorisation and checked against the published value. Below: McKay's 1978 observation, with ${tex`j`} expanded from ${tex`E_4^3/\Delta`} in exact integer arithmetic, through ${tex`q^4`}. The decompositions are those of the moonshine module (Conway–Norton; McKay–Strauss), and at ${tex`q^4`} the number alone stops being enough: splitting it greedily into the largest dimensions also sums correctly, but gives the wrong representation.`,
	);
	fig.controls.style.display = 'none';
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The sporadic groups' }, wideHost(fig.body));
	const cols: [Family, string, number][] = [['Mathieu', 'I · codes', 80], ['Leech', 'II · Leech lattice', 330], ['Monster', 'III · the Monster', 580], ['Pariah', 'pariahs', 900]];
	const boxes = new Map<string, SVGRectElement>();
	for (const [fam, title, x] of cols) {
		const gs = SPORADICS.filter((g) => g.family === fam);
		text(svg, x + 60, 30, title, { 'font-size': 13, 'text-anchor': 'middle', fill: COLORS[fam] });
		gs.forEach((g, k) => {
			const y = 48 + k * 40;
			const node = el('g', { tabindex: 0, role: 'button', 'aria-label': g.name, style: 'cursor:pointer' }, svg);
			const digits = orderFromFactors(g.factors).toString().length;
			const r = el('rect', { x, y, width: 120, height: 30, rx: 6, fill: '#171720', stroke: COLORS[fam], 'stroke-width': 1.3 }, node);
			// Bar: number of digits of the order, up to 54 for the Monster
			el('rect', { x: x + 2, y: y + 25, width: (116 * digits) / 54, height: 3, fill: COLORS[fam], 'fill-opacity': 0.6 }, node);
			text(node, x + 60, y + 19, g.name, { 'font-size': 14, 'text-anchor': 'middle', fill: ink.text });
			node.addEventListener('click', () => pick(g.name));
			node.addEventListener('focus', () => pick(g.name));
			boxes.set(g.name, r);
		});
	}
	const arrow = (x1: number, y1: number, x2: number, y2: number, label: string): void => {
		el('path', { d: `M${x1},${y1} L${x2},${y2}`, stroke: ink.muted, 'stroke-width': 1.2, fill: 'none', 'marker-end': 'url(#e8arrow)' }, svg);
		// Labels run along the arrow, 6 px above it, so they never cross the line or a box
		const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
		const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
		text(svg, mx, my - 6, label, { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted, transform: `rotate(${deg.toFixed(1)} ${mx} ${my})` });
	};
	const defs = el('defs', {}, svg);
	const mk = el('marker', { id: 'e8arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
	el('path', { d: 'M0,0 L10,5 L0,10 z', fill: ink.muted }, mk);
	arrow(204, 223, 326, 75, 'Golay → Leech');
	arrow(454, 63, 576, 63, 'moonshine module');
	text(svg, W / 2, H - 12, 'bar under each name: number of decimal digits of the order (the Monster has 54)', { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });

	const detail = document.createElement('div');
	detail.className = 'e8-group';
	fig.body.appendChild(detail);
	function pick(name: string): void {
		const g = SPORADICS.find((s) => s.name === name)!;
		boxes.forEach((r, n) => r.setAttribute('fill', n === name ? '#2a2a38' : '#171720'));
		const ord = orderFromFactors(g.factors);
		const ok = ord.toString() === g.order;
		detail.innerHTML = `<b style="color:${COLORS[g.family]}">${g.name}</b> · ${g.found}<br>order ${g.factors.map(([p, e]) => `${p}${sup(e)}`).join(' · ')} = <span class="e8-num">${ord.toLocaleString('en')}</span> ${ok ? '<span class="ok">✓ matches the ATLAS</span>' : '<span class="bad">✗</span>'}<br><span class="dim">${g.lives}</span>`;
	}
	pick('M');

	const j = jCoefficients(6);
	const names = MONSTER_DIMS.map((d) => d.toLocaleString('en'));
	const sum = (parts: [number, number][]): bigint => parts.reduce((a, [m, k]) => a + BigInt(m) * MONSTER_DIMS[k], 0n);
	const split = (parts: [number, number][]): string => parts.map(([m, k]) => `${m > 1 ? `${m} × ` : ''}${names[k]}`).join(' + ');
	const moon = document.createElement('div');
	moon.className = 'study-table e8-moon';
	moon.innerHTML = `<table><thead><tr><th>q-power</th><th>coefficient of j(τ) = E₄³/Δ</th><th>as dimensions of Monster representations</th><th></th></tr></thead><tbody>
		<tr><td>q⁻¹</td><td>${j[0]}</td><td></td><td></td></tr>
		<tr><td>q⁰</td><td>${j[1]}</td><td>(the constant, usually dropped: J = j − 744)</td><td></td></tr>
		${MOONSHINE.map(({ n, parts }) => {
			const ok = sum(parts) === j[n + 1];
			const greedy = greedyParts(j[n + 1]);
			const same = greedy.length === parts.length && greedy.every(([m, k], i) => m === parts[i][0] && k === parts[i][1]);
			const row = `<tr><td>q${sup(n)}</td><td class="e8-num">${j[n + 1].toLocaleString('en')}</td><td>${split(parts)}</td><td class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</td></tr>`;
			if (same) return row;
			const gOk = sum(greedy) === j[n + 1];
			return `${row}<tr class="e8-greedy"><td colspan="4">Greedy split of q${sup(n)}, largest dimension first: ${split(greedy)} ${gOk ? '= the same total' : '≠ the total'}, but the wrong module. The dimensions are not independent: ${names[0]} − ${names[2]} + ${names[3]} + ${names[4]} − ${names[5]} = ${sum([[1, 0], [1, 3], [1, 4]]) - sum([[1, 2], [1, 5]])}.</td></tr>`;
		}).join('')}
	</tbody></table>`;
	fig.body.appendChild(moon);
}
