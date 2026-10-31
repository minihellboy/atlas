import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, panel, playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { add, certifier, curve, digits, familyCurve, isomorphic, kernel, mul, pt, ptEq, qstr, type Certificate, type Point } from '../math';
import { families, records } from '../records';
import { axes, short } from './plot';

// Figure 6: the rank records since 1938 (Dujella's table), and for every
// record whose points are public, the lower bound re-proved in the browser:
// points checked on the curve exactly, then characters mod p until the
// F_ℓ-matrix has full rank

// rank ≥, year, who: Dujella, "History of elliptic curves rank records"
const HISTORY: [number, number, string][] = [
	[3, 1938, 'Billing'],
	[4, 1945, 'Wiman'],
	[6, 1974, 'Penney–Pomerance'],
	[7, 1975, 'Penney–Pomerance'],
	[8, 1977, 'Grunewald–Zimmert'],
	[9, 1977, 'Brumer–Kramer'],
	[12, 1982, 'Mestre'],
	[14, 1986, 'Mestre'],
	[15, 1992, 'Mestre'],
	[17, 1992, 'Nagao'],
	[19, 1992, 'Fermigier'],
	[20, 1993, 'Nagao'],
	[21, 1994, 'Nagao–Kouya'],
	[22, 1997, 'Fermigier'],
	[23, 1998, 'Martin–McMillen'],
	[24, 2000, 'Martin–McMillen'],
	[28, 2006, 'Elkies'],
	[29, 2024, 'Elkies–Klagsbrun'],
	[30, 2026, 'Alpöge–Howell'],
	[31, 2026, 'Alpöge–Howell'],
	[32, 2026, 'Elkies–Klagsbrun–Li'],
];

const MAX_ROWS = 34;

// Mestre's 1982 list is not 2-saturated: two combinations of the listed
// points are twice a rational point (found offline by solving x(2R) = x(Q)
// to high precision and recognising the rational root; checked live here)
const HALVES: Record<number, [number[], [string, string]][]> = {
	1: [
		[[1, 4, 5, 7, 9, 10], ['38756', '-2294721']],
		[[1, 4, 5, 8, 11], ['208314', '88938858']],
	],
};

export function certifyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'Rank records, re-certified in your browser',
		`Left: the record lower bounds for the rank of a curve over ${tex`\mathbb{Q}`} since 1938 (Dujella's table). Click a filled dot to load that curve and its published points (from the ICARM leaderboard). Right: the proof that the points are independent. Every point is first checked on the curve in exact arithmetic. Then, at good primes ${tex`p`}, a character ${tex`\chi : E(\mathbb{F}_p) \to \mathbb{Z}/\ell`} is evaluated on the reductions; each row of the matrix is one character, each column one point. A relation ${tex`\sum m_i P_i = 0`} with not all ${tex`m_i`} divisible by ${tex`\ell`} would make the columns dependent mod ${tex`\ell`} in every row, so once the matrix has full rank (and ${tex`E(\mathbb{Q})`} has no ${tex`\ell`}-torsion, also certified mod ${tex`p`}) the points are independent and the rank is at least their number. For ${tex`\ell = 2`} the characters are Legendre symbols of ${tex`x(P) - r`} at roots ${tex`r`} of the cubic, the 2-descent map over ${tex`\mathbb{F}_p`}. The method only sees the points modulo ${tex`\ell E(\mathbb{Q})`}: Mestre's 1982 and 1992 lists stall at ${tex`\ell = 2`} and need ${tex`\ell = 3`}. <i>Plant a relation</i> replaces the last point by ${tex`P_1 + P_2`}; the rank then stops one short however many primes are tried, and the leftover kernel names the relation.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Record ranks');
	const right = panel(grid, 'Characters mod p');
	const s1 = el('svg', { viewBox: '0 0 500 340', role: 'img', 'aria-label': 'Rank records by year' }, left);
	const s2 = el('svg', { viewBox: '0 0 500 340', role: 'img', 'aria-label': 'Character matrix over a finite field' }, right);
	const g1 = el('g', {}, s1), g2 = el('g', {}, s2);
	const info = readout(fig.controls);
	const r1 = readout(fig.controls);
	const r2 = readout(fig.controls);
	const r3 = readout(fig.controls);

	let rec = records.find((r) => r.rank === 31)!;
	let ell = 2;
	let plant = false;
	let run: ReturnType<typeof certifier>;
	let pts: Point[] = [];
	let stalled = false;

	function load(full: boolean): void {
		const E = curve(rec.ainvs);
		pts = rec.points.map(([x, y]) => pt(x, y));
		if (plant) pts[pts.length - 1] = add(E, pts[0], pts[1]);
		run = certifier(E, pts, { ell, maxPrime: ell === 2 ? 3000 : 6000 });
		stalled = false;
		if (full) while (!run.done() && run.step());
		if (full && !run.done()) stalled = true;
		drawHistory();
		drawMatrix();
		// specialisation check for the 2026 curves
		const fam = families[rec.id];
		const lines: string[] = [];
		if (fam) {
			const u2 = isomorphic(familyCurve(fam), E);
			lines.push(`specialisation check: the posted family at T = ${fam.T[0]}/${fam.T[1]} gives a curve isomorphic to this one over Q: ${u2 ? `✓ (u² = ${short(qstr(u2), 6)})` : '✗'}`);
		}
		const maxd = Math.max(...pts.map((P) => (P ? Math.max(digits(P.x.n), digits(P.x.d)) : 0)));
		info.textContent = `${rec.who} (${rec.year}), leaderboard curve #${rec.id}: a₄ has ${digits(BigInt(rec.ainvs[3]))} digits, a₆ has ${digits(BigInt(rec.ainvs[4]))}; the largest point x-coordinate has ${maxd}. ${lines.join(' ')}`;
	}

	function drawHistory(): void {
		g1.replaceChildren();
		const a = axes(g1, { x0: 40, y0: 26, w: 440, h: 268 }, [1935, 2030], [0, 34], { xticks: [1940, 1960, 1980, 2000, 2020], yticks: [0, 10, 20, 30], xlabel: 'year', ylabel: 'rank ≥' });
		// the staircase
		let d = `M${a.X(1938)},${a.Y(3)}`;
		for (const [r, y] of HISTORY.slice(1)) d += `H${a.X(y)}V${a.Y(r)}`;
		d += `H${a.X(2026.8)}`;
		el('path', { d, fill: 'none', stroke: ink.muted, 'stroke-width': 1.2 }, g1);
		el('line', { x1: a.X(1935), x2: a.X(2030), y1: a.Y(21), y2: a.Y(21), stroke: ink.green, 'stroke-dasharray': '5 4', 'stroke-opacity': 0.8 }, g1);
		text(g1, a.X(1937), a.Y(21) + 15, 'PPVW heuristic: only finitely', { 'font-size': 11, fill: ink.green });
		text(g1, a.X(1937), a.Y(21) + 29, 'many curves of rank > 21', { 'font-size': 11, fill: ink.green });
		const byRank = new Map(records.map((r) => [r.rank, r]));
		HISTORY.forEach(([r, y, who], i) => {
			const R = byRank.get(r);
			// spread the 2026 trio and the 1992 cluster slightly
			const dx = y === 2026 ? (r - 31) * 1.2 : y === 1992 ? (r - 17) * 0.5 : y === 1977 ? (r - 8.5) * 1.2 : 0;
			const c = el('circle', { cx: a.X(y + dx), cy: a.Y(r), r: R === rec ? 7 : 5, fill: R ? (R === rec ? ink.red : ink.gold) : '#0b0b0f', stroke: R ? ink.gold : ink.muted, 'stroke-width': 1.5, style: R ? 'cursor:pointer' : '' }, g1);
			const t = el('title', {}, c);
			t.textContent = `rank ≥ ${r}, ${who} ${y}${R ? ' (click to certify)' : ''}`;
			if (R)
				c.addEventListener('click', () => {
					rec = R;
					sel.selectedIndex = records.indexOf(R);
					load(true);
				});
			if (r === 28 || r === 29 || i === 0) text(g1, a.X(y + dx) - 8, a.Y(r) - 6, String(r), { 'font-size': 11, fill: ink.text, 'text-anchor': 'end' });
			if (r === 32) text(g1, a.X(y + dx) - 26, a.Y(r) - 4, '30–32', { 'font-size': 11, fill: ink.text, 'text-anchor': 'end' });
		});
	}

	function drawMatrix(): void {
		g2.replaceChildren();
		const c: Certificate = run.cert;
		const n = pts.length;
		const rows = c.rows.slice(-MAX_ROWS);
		const X0 = 64, Y0 = 26, cw = Math.min(12, 370 / n), ch = Math.min(8.4, 290 / MAX_ROWS);
		for (let j = 0; j < n; j++) if ((j % 5 === 0 && j < n - 2) || j === n - 1) text(g2, X0 + (j + 0.5) * cw, Y0 - 6, `P${j + 1}`, { 'font-size': 9, 'text-anchor': 'middle', fill: ink.muted });
		const colors = ['#1a1a24', ink.gold, ink.green];
		rows.forEach((row, i) => {
			const y = Y0 + i * ch;
			row.bits.forEach((b, j) => el('rect', { x: X0 + j * cw + 0.5, y: y + 0.5, width: cw - 1, height: ch - 1, fill: colors[b] }, g2));
			if (i % 3 === 0 || row.gain) text(g2, X0 - 6, y + ch - 1, `${row.p}`, { 'font-size': 8, 'text-anchor': 'end', fill: row.gain ? ink.green : ink.muted });
		});
		// rank bar
		const by = Y0 + MAX_ROWS * ch + 14;
		el('rect', { x: X0, y: by, width: n * cw, height: 10, fill: 'none', stroke: ink.line }, g2);
		el('rect', { x: X0, y: by, width: c.rank * cw, height: 10, fill: c.rank === n ? ink.green : ink.blue }, g2);
		text(g2, X0 + n * cw + 6, by + 9, `${c.rank} / ${n}`, { 'font-size': 12, fill: c.rank === n ? ink.green : ink.text });
		text(g2, 6, by + 9, 'rank', { 'font-size': 11, fill: ink.muted });
		const okPts = c.onCurve.filter(Boolean).length;
		r1.textContent = `points on the curve (exact): ${okPts}/${n} ${okPts === n ? '✓' : '✗'};  E(Q)[${c.ell}] = 0: ${c.noTorsion ? `certified at p = ${c.noTorsion} ✓` : '…'}`;
		const ps = c.rows.map((r) => r.p);
		r2.textContent = `F_${c.ell} rank ${c.rank} of ${n} after ${c.rows.length} characters at ${new Set(ps).size} primes (${ps[0] ?? '–'} … ${ps.at(-1) ?? '–'})${c.rank === n && c.noTorsion ? `: the ${n} points are independent, so rank E(Q) ≥ ${n} ✓` : ''}`;
		if (stalled) {
			const k = kernel(c).map((v) => v.map((m, i) => (m ? `${m === 1 ? '' : m}P${i + 1}` : '')).filter(Boolean).join(' + '));
			const E = curve(rec.ainvs);
			const halves = c.ell === 2 && !plant ? (HALVES[rec.id] ?? []) : [];
			const why = halves.map(([idx, [x, y]]) => {
				const sum = idx.reduce<Point>((acc, i) => add(E, acc, pts[i - 1]), null);
				const ok = ptEq(mul(E, 2, pt(x, y)), sum);
				return `${idx.map((i) => `P${i}`).join(' + ')} = 2·(${x}, ${y}) ${ok ? '✓ exact' : '✗'}`;
			});
			r3.textContent = `stalled below full rank after every good prime up to ${ps.at(-1)}; the remaining kernel mod ${c.ell}: ${k.join(';  ')}${plant ? ' (the planted relation)' : why.length ? `. These are twice rational points: ${why.join(';  ')}. Characters mod 2 cannot see them; ℓ = 3 can.` : '. Characters mod ℓ cannot separate points whose combination is an ℓ-th multiple; try the other ℓ.'}`;
		} else r3.textContent = '';
	}

	const sel = select(fig.controls, 'Curve', records.map((r) => `rank ${r.rank}: ${r.who}, ${r.year}`), (i) => {
		rec = records[i];
		load(true);
	});
	sel.selectedIndex = records.indexOf(rec);
	select(fig.controls, 'ℓ', ['2 (quadratic characters)', '3 (needs N_p)'], (i) => {
		ell = i ? 3 : 2;
		load(true);
	});
	select(fig.controls, 'Points', ['as published', 'plant a relation: last := P₁ + P₂'], (i) => {
		plant = i === 1;
		load(true);
	});
	button(fig.controls, 'Restart', () => load(false));
	button(fig.controls, 'Step', () => {
		if (!run.done() && !run.step()) stalled = true;
		drawMatrix();
	});
	let acc = 0;
	playback(fig.controls, fig.root, (dt) => {
		acc += dt;
		if (acc < 0.12) return;
		acc = 0;
		if (run.done() || stalled) return;
		if (!run.step()) stalled = true;
		drawMatrix();
	});
	fig.controls.append(info, r1, r2, r3);
	load(true);
}
