import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { classValue, delta, pt, qstr, searchCell, squareClass, tunnell, twoDescent, mulberry, type Point } from '../math';
import { short } from './plot';

// Figure 7: complete 2-descent on the congruent-number curves
// y² = x³ − n²x = x(x − n)(x + n). Every cell (d1, d2) of the finite group
// G × G is a candidate value of δ(P) = (x, x − n) mod squares; local
// conditions at ∞, 2 and the odd primes of n cut it down to the 2-Selmer
// group; rational points light up their cells.

const NS = [5, 6, 7, 17, 23, 34, 41, 73, 157, 210];

export function descentFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'2-descent: the Selmer group bounds the rank from above',
		`On ${tex`E_n : y^2 = x(x - n)(x + n)`} every rational point ${tex`P = (x, y)`} has ${tex`x`} and ${tex`x - n`} equal, up to rational squares, to products of ${tex`-1`}, 2 and the primes dividing ${tex`n`}. So ${tex`\delta(P) = (x, x - n) \bmod (\mathbb{Q}^\times)^2`} lands in a finite grid of cells ${tex`(d_1, d_2)`}, and ${tex`\delta`} is a homomorphism with kernel ${tex`2E(\mathbb{Q})`}. The image of ${tex`E(\mathbb{Q})/2E(\mathbb{Q})`} has ${tex`2^{r+2}`} cells. Each cell is a curve ${tex`x = d_1u^2,\ x - n = d_2v^2,\ x + n = d_1d_2w^2`}; it can only have a rational point if it has a real point and a ${tex`p`}-adic point for every ${tex`p`}. Grey cells fail such a test (the label says where: ${tex`\infty`}, 2 or an odd ${tex`p \mid n`}); those tests are exact, from the local images ${tex`\delta(E(\mathbb{Q}_v))`}, whose sizes are known. The survivors form the <b>2-Selmer group</b>, so ${tex`r \le \dim \mathrm{Sel}_2 - 2`}. Green cells contain the image of a rational point found by searching inside the cells (descent halves the digits one must search). Amber cells pass every local test yet hold no point found: either a point is just too large, or the cell is an element of ${tex`Ш[2]`}, a genuine failure of the local-global principle. For ${tex`n = 17`} and ${tex`n = 73`} Tunnell's counts prove the rank is 0, so their amber cells are ${tex`Ш[2]`}.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Cells (d₁, d₂)');
	const right = panel(grid, 'What each cell holds');
	const svg = el('svg', { viewBox: '0 0 500 470', role: 'img', 'aria-label': 'Grid of 2-descent cells' }, left);
	const list = document.createElement('div');
	list.className = 'study-table ell-table';
	right.appendChild(list);
	const out = readout(fig.controls);
	const tun = readout(fig.controls);

	function show(n: number): void {
		const e: [bigint, bigint, bigint] = [0n, BigInt(n), BigInt(-n)];
		const D = twoDescent(e, mulberry(n));
		const k = D.S.length;
		const cls = (a: Parameters<typeof squareClass>[0]): number[] | null => squareClass(a, D.S);
		// rational points: search each Selmer cell, then take the span
		const span = new Map<string, number[]>();
		const z = new Array(2 * k).fill(0);
		span.set(z.join(''), z);
		const found = new Map<string, Point>();
		const addGen = (g: number[]): void => {
			for (const v of [...span.values()]) {
				const w = v.map((b, i) => b ^ g[i]);
				span.set(w.join(''), w);
			}
		};
		for (const T of [pt(0, 0), pt(n, 0), pt(-n, 0)]) {
			const d = delta(e, T, cls)!;
			found.set(d.join(''), T);
			if (!span.has(d.join(''))) addGen(d);
		}
		for (const v of D.selmer) {
			if (span.has(v.join(''))) continue;
			const P = searchCell(e, classValue(v.slice(0, k), D.S), classValue(v.slice(k), D.S), 120);
			if (P) {
				const d = delta(e, P, cls)!;
				found.set(d.join(''), P);
				addGen(d);
			}
		}
		// grid: rows d1, columns d2, both ordered by |value| with sign
		const G = Array.from({ length: 1 << k }, (_, m) => Array.from({ length: k }, (_, i) => (m >> i) & 1));
		G.sort((a, b) => {
			const va = Number(classValue(a, D.S)), vb = Number(classValue(b, D.S));
			return Math.abs(va) - Math.abs(vb) || vb - va;
		});
		svg.replaceChildren();
		const m = G.length, X0 = 58, Y0 = 46, C = Math.min(52, 430 / m);
		const fs = m > 16 ? 8 : m > 8 ? 10 : 12;
		G.forEach((d2, j) => text(svg, X0 + (j + 0.5) * C, Y0 - 8, String(classValue(d2, D.S)), { 'font-size': fs, 'text-anchor': 'middle', fill: ink.muted }));
		text(svg, X0 + (m * C) / 2, 14, 'd₂ (class of x − n)', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
		text(svg, 8, Y0 + (m * C) / 2, 'd₁', { 'font-size': 12, fill: ink.muted });
		const cellOf = new Map(D.cells.map((c) => [c.v.join(''), c]));
		let amber = 0;
		G.forEach((d1, i) => {
			text(svg, X0 - 6, Y0 + (i + 0.5) * C + 4, String(classValue(d1, D.S)), { 'font-size': fs, 'text-anchor': 'end', fill: ink.muted });
			G.forEach((d2, j) => {
				const v = [...d1, ...d2], key = v.join('');
				const c = cellOf.get(key)!;
				const lit = span.has(key);
				if (c.failsAt === null && !lit) amber++;
				const fill = lit ? ink.green : c.failsAt === null ? ink.gold : '#1c1c26';
				el('rect', { x: X0 + j * C + 1, y: Y0 + i * C + 1, width: C - 2, height: C - 2, rx: 2, fill, 'fill-opacity': lit || c.failsAt === null ? 0.85 : 1 }, svg);
				if (c.failsAt !== null && C >= 18) text(svg, X0 + (j + 0.5) * C, Y0 + (i + 0.5) * C + 4, c.failsAt === 0 ? '∞' : String(c.failsAt), { 'font-size': Math.min(11, C * 0.4), 'text-anchor': 'middle', fill: '#5a5a6a' });
			});
		});
		const ly = Y0 + m * C + 22;
		svg.setAttribute('viewBox', `0 0 500 ${ly + 10}`);
		const legend: [string, string][] = [
			[ink.green, 'rational point'],
			[ink.gold, 'Selmer, none found'],
			['#1c1c26', 'fails locally (where)'],
		];
		legend.forEach(([c, t], i) => {
			el('rect', { x: X0 - 50 + i * 150, y: ly - 10, width: 12, height: 12, fill: c, stroke: ink.line }, svg);
			text(svg, X0 - 50 + i * 150 + 17, ly, t, { 'font-size': 11, fill: ink.muted });
		});
		// right panel: the points found and the local image sizes
		const rows = [...found.entries()].map(([key, P]) => {
			const v = key.split('').map(Number);
			return `<tr><td>(${classValue(v.slice(0, k), D.S)}, ${classValue(v.slice(k), D.S)})</td><td>${P && P.y.n === 0n ? `(${qstr(P.x)}, 0)` : P ? `x = ${short(qstr(P.x), 9)}` : 'O'}</td></tr>`;
		});
		list.innerHTML = `<p class="study-note">S = {${D.S.join(', ')}}: ${(1 << k) ** 2} cells. Local images δ(E(Q_v)): ${D.local.map((l) => `${l.place === 0 ? '∞' : `Q_${l.place}`}: ${l.image.length}`).join(', ')}.</p><table><thead><tr><th>cell</th><th>point (2-torsion or found)</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
		const sel = D.selmer.length, img = span.size;
		const dimSel = Math.log2(sel), dimImg = Math.log2(img);
		out.textContent = `n = ${n}: |Sel₂| = ${sel} (dimension ${dimSel}), image of found points and torsion = ${img} cells, so ${dimImg - 2} ≤ rank ≤ ${dimSel - 2}${amber ? `; ${amber} amber cells` : '; the bounds meet: rank = ' + (dimImg - 2)}`;
		const t = tunnell(n);
		const equal = t.B === 2 * t.A;
		tun.textContent = `Tunnell (${n % 2 ? 'odd n: A = #{2x²+y²+32z² = n}, B = #{2x²+y²+8z² = n}' : 'even n: A = #{4x²+y²+32z² = n/2}, B = #{4x²+y²+8z² = n/2}'}): A = ${t.A}, B = ${t.B}. ${equal ? 'B = 2A: consistent with positive rank (and implies it if BSD holds).' : `B ≠ 2A, so L(E_n, 1) ≠ 0 and the rank is 0 (Coates–Wiles); here Ш[2] has order ${sel / img}.`}`;
	}

	const s = select(fig.controls, 'n', NS.map(String), (i) => show(NS[i]));
	s.selectedIndex = NS.indexOf(34);
	fig.controls.append(out, tun);
	show(34);
}
