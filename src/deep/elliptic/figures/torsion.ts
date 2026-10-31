import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { add, integralShort, mazurExamples, mul, multiples, nagellLutz, order, pt, qstr, torsionBound, type Point } from '../math';
import { short } from './plot';

// Figure 3: Mazur's fifteen torsion groups. For each, a curve, its torsion
// points generated exactly, Nagell–Lutz on an integral model, and the bound
// from point counts mod p that proves nothing is missing

export function torsionFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'The fifteen torsion groups',
		`Mazur proved that the torsion subgroup of ${tex`E(\mathbb{Q})`} is one of these fifteen groups, and each occurs (infinitely often). Pick one. The clock shows the multiples of the generator ${tex`P`}, computed exactly, returning to ${tex`O`} after exactly ${tex`n`} steps; for ${tex`\mathbb{Z}/2 \times \mathbb{Z}/2n`} a second ring is the clock shifted by a 2-torsion point ${tex`T`} outside it. The table moves each torsion point to an integral model ${tex`y^2 = x^3 + Ax + B`} and checks <b>Nagell–Lutz</b>: integer coordinates, and ${tex`y = 0`} or ${tex`y^2 \mid 4A^3 + 27B^2`}. Why nothing else is torsion: at a prime ${tex`p \ge 3`} of good reduction, reduction mod ${tex`p`} is injective on torsion, so ${tex`\#E(\mathbb{Q})_{\rm tors}`} divides every ${tex`\#E(\mathbb{F}_p)`}. The readout prints the gcd over good primes up to 300; it equals the size of the group found, so the group is exactly the one shown. The trivial group's curve also shows the converse use of Nagell–Lutz: ${tex`(3, 5)`} has integer coordinates, but ${tex`2(3, 5)`} does not, so it has infinite order.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Multiples of the generator');
	const right = panel(grid, 'Nagell–Lutz on an integral model');
	const svg = el('svg', { viewBox: '0 0 420 380', role: 'img', 'aria-label': 'Torsion points arranged as a clock' }, left);
	const tableHost = document.createElement('div');
	tableHost.className = 'study-table ell-table';
	right.appendChild(tableHost);
	const out = readout(fig.controls);
	const ex = mazurExamples();

	function show(i: number): void {
		const e = ex[i];
		svg.replaceChildren();
		const I = integralShort(e.E);
		const cx = 210, cy = 190;
		const ringPts = (base: Point, n: number): Point[] => [null, ...multiples(e.E, base, n - 1)];
		const rings: { pts: Point[]; r: number; color: string; name: string }[] = [];
		if (e.gens.length) {
			const n = order(e.E, e.gens[0]);
			rings.push({ pts: ringPts(e.gens[0], n), r: 140, color: ink.gold, name: 'kP' });
			if (e.gens[1]) rings.push({ pts: ringPts(e.gens[0], n).map((R) => add(e.E, R, e.gens[1])), r: 92, color: ink.green, name: 'T + kP' });
		}
		if (!rings.length) {
			text(svg, cx, cy - 10, 'E(Q)_tors = {O}', { 'font-size': 18, 'text-anchor': 'middle', fill: ink.text });
			text(svg, cx, cy + 18, 'P = (3, 5) has infinite order:', { 'font-size': 13, 'text-anchor': 'middle', fill: ink.muted });
			const twoP = mul(e.E, 2, pt(3, 5))!;
			text(svg, cx, cy + 38, `2P = (${qstr(twoP.x)}, ${qstr(twoP.y)})`, { 'font-size': 13, 'text-anchor': 'middle', fill: ink.red });
		}
		for (const ring of rings) {
			const n = ring.pts.length;
			el('circle', { cx, cy, r: ring.r, fill: 'none', stroke: ink.line }, svg);
			ring.pts.forEach((R, k) => {
				const th = -Math.PI / 2 + (2 * Math.PI * k) / n;
				const x = cx + ring.r * Math.cos(th), y = cy + ring.r * Math.sin(th);
				const isO = !R;
				el('circle', { cx: x, cy: y, r: isO ? 9 : 7, fill: isO ? '#0b0b0f' : ring.color, stroke: ring.color, 'stroke-width': 2 }, svg);
				const lbl = isO ? 'O' : ring.name === 'kP' ? (k === 1 ? 'P' : `${k}P`) : k === 0 ? 'T' : `T+${k === 1 ? '' : k}P`;
				const lx = cx + (ring.r + (ring.r > 100 ? 22 : -24)) * Math.cos(th), ly = cy + (ring.r + (ring.r > 100 ? 22 : -24)) * Math.sin(th);
				text(svg, lx, ly + 4, lbl, { 'font-size': ring.r > 100 ? 13 : 11, 'text-anchor': 'middle', fill: isO ? ink.text : ring.color });
			});
		}
		text(svg, 12, 20, e.group === 'trivial' ? 'trivial group' : e.group, { 'font-size': 15, fill: ink.text });
		text(svg, 12, 372, e.label.startsWith('y') ? e.label : `Tate normal form, ${e.label}`, { 'font-size': 12, fill: ink.muted });
		// table of torsion points on the integral model
		const all: Point[] = [];
		for (const ring of rings) for (const R of ring.pts) if (R) all.push(R);
		if (!rings.length) all.push(pt(3, 5), mul(e.E, 2, pt(3, 5)));
		const D = 4n * I.A ** 3n + 27n * I.B ** 2n;
		const rows = all.map((R) => {
			const S = I.map(R)!;
			const nl = nagellLutz(I.A, I.B, S);
			const ord = order(e.E, R);
			return `<tr><td>${ord || '∞'}</td><td>${short(qstr(S.x), 6)}</td><td>${short(qstr(S.y), 6)}</td><td class="${nl.integral ? 'ok' : 'bad'}">${nl.integral ? '✓' : '✗'}</td><td class="${nl.divides ? 'ok' : 'bad'}">${S.y.n === 0n ? 'y = 0' : nl.divides ? '✓' : '✗'}</td></tr>`;
		});
		tableHost.innerHTML = `<p class="study-note">y² = x³ ${I.A < 0n ? '−' : '+'} ${short((I.A < 0n ? -I.A : I.A).toString(), 9)}x ${I.B < 0n ? '−' : '+'} ${short((I.B < 0n ? -I.B : I.B).toString(), 9)}, 4A³ + 27B² = ${short(D.toString(), 9)}</p><table><thead><tr><th>order</th><th>x</th><th>y</th><th>ℤ</th><th>y² | D</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
		const bound = torsionBound(e.E, 300);
		out.textContent = `${e.group === 'trivial' ? 'trivial group' : e.group}: ${e.order} torsion point${e.order > 1 ? 's' : ''} found (orders checked exactly); gcd of #E(F_p) over good 5 ≤ p ≤ 300 = ${bound} ${bound === e.order ? '= group order, so this is all of E(Q)_tors ✓' : ''}`;
	}

	select(fig.controls, 'Group', ex.map((e) => (e.group === 'trivial' ? 'trivial' : e.group)), show);
	fig.controls.append(out);
	show(10);
	(fig.controls.querySelector('select') as HTMLSelectElement).selectedIndex = 10;
}
