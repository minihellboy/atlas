import { button, readout } from '../../figure';
import { panel, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { bitHas, dotSum, g24, gramRankModP, jenrichCliques, partition, sumSum } from '../math';

interface Stage {
	name: string;
	points: number;
	dim: number;
	who: string;
	keep: (part: number) => boolean; // part 0, 1, 2 = B₁, B₂, B₃; 3 = C
	why: string;
}

// Figure 8: the 416 × 416 adjacency matrix of G₂(4), ordered by the partition
// B₁ | B₂ | B₃ | C (C by Jenrich's 64 five-cliques), and the three dimension
// drops 65 → 64 → 63 that the record holders used
export function dropFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'One partition, three records: 416 points in ℝ⁶⁵, 352 in ℝ⁶⁴, 320 + 1 in ℝ⁶³',
		`The adjacency matrix of ${tex`G_2(4)`}, a white pixel for each edge, with the vertices ordered ${tex`B_1 \mid B_2 \mid B_3 \mid C`}. The blocks between different ${tex`B_i`} are empty, and every block has constant row sums (shown in the table): the partition is <b>equitable</b>. That is what makes the sums ${tex`S_i = \sum_{y \in B_i} x_y`} useful: a vertex of ${tex`C`} has 8 neighbours and 24 non-neighbours in each ${tex`B_i`}, so ${tex`x_c \cdot S_i = 8 \cdot 18 - 24 \cdot 6 = 0`}. Inside ${tex`C`} the vertices are ordered by 64 disjoint 5-cliques (the small squares on the diagonal), found in the page; they show that the 320 points alone could be cut into ${tex`64 = 63 + 1`} pieces. Step through the stages; the dimension is certified twice, by an explicit orthogonal complement and by the exact rank of the Gram matrix modulo the prime 1,000,003.`,
	);
	const g = g24();
	const P = partition(g);
	const J = jenrichCliques(g, P.C);
	const order = [...P.B[0], ...P.B[1], ...P.B[2], ...J.flat()];
	const partOf = new Map<number, number>();
	P.B.forEach((b, i) => b.forEach((v) => partOf.set(v, i)));
	P.C.forEach((v) => partOf.set(v, 3));

	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const lp = panel(grid, 'Adjacency, ordered by the partition');
	const rp = panel(grid, 'Stage');
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 416;
	canvas.className = 'borsuk-matrix';
	lp.appendChild(canvas);
	const legend = document.createElement('p');
	legend.className = 'study-note';
	legend.textContent = 'B₁ | B₂ | B₃ (32 each) | C (320, in 64 five-cliques)';
	lp.appendChild(legend);
	const card = document.createElement('div');
	card.className = 'borsuk-stage';
	rp.appendChild(card);
	const quot = document.createElement('div');
	quot.className = 'borsuk-quotient';
	rp.appendChild(quot);
	const names = ['B₁', 'B₂', 'B₃', 'C'];
	quot.innerHTML = `<table><thead><tr><th>neighbours in →</th>${names.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${P.quotient.map((r, i) => `<tr><th>from ${names[i]}</th>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

	const SS = P.B.map((a) => P.B.map((b) => sumSum(g, a, b)));
	const allC = P.C.every((c) => P.B.every((Bi) => dotSum(g, c, Bi) === 0));
	const allB1 = P.B[0].every((x) => dotSum(g, x, P.B[1]) === dotSum(g, x, P.B[2]));
	const uu = SS[1][1] - 2 * SS[1][2] + SS[2][2];
	const STAGES: Stage[] = [
		{ name: 'Bondarenko 2013', points: 416, dim: 65, who: 'all of V', keep: () => true, why: `G = 96I + 24A − 6J satisfies G² = 576G, so rank G = tr G / 576 = 416·90/576 = 65.` },
		{ name: 'Jenrich–Brouwer 2013/14', points: 352, dim: 64, who: 'B₁ ∪ C', keep: (k) => k === 0 || k === 3, why: `u = S₂ − S₃ has u·u = ${uu.toLocaleString('en')} = 64·576 ≠ 0, and u·x = 0 for every x in B₁ ∪ C ${allB1 && allC ? '✓' : '✗'}: the 352 points lie in the hyperplane u⊥.` },
		{ name: 'Jenrich 2014 (not a counterexample)', points: 320, dim: 63, who: 'C', keep: (k) => k === 3, why: `x_c ⟂ S₁, S₂, S₃ for all 320 c ${allC ? '✓' : '✗'}; the Gram matrix of the S_i is [[12288, −6144, −6144], …] with eigenvalues 0, 18432, 18432, so they span a plane and C lies in its 63-dimensional complement. But C splits into the 64 five-cliques: 64 pieces suffice.` },
		{ name: 'Grinsztajn 2026', points: 321, dim: 63, who: 'C ∪ {p}', keep: (k) => k === 3, why: `Add p = t·z_b with z_b = x_b − S₁/32 for a vertex b of B₁: z_b ⟂ S₁, S₂, S₃, so p is in the same 63-dimensional space (Figure 9). Now 321 > 5·64.` },
	];
	const ranks = new Map<number, number>();
	let stage = 0;
	const out = readout(fig.controls);

	function draw(): void {
		const ctx = canvas.getContext('2d')!;
		const img = ctx.createImageData(416, 416);
		const st = STAGES[stage];
		for (let i = 0; i < 416; i++)
			for (let j = 0; j < 416; j++) {
				const a = order[i], b = order[j];
				const on = bitHas(g.adj, a, b);
				const kept = st.keep(partOf.get(a)!) && st.keep(partOf.get(b)!);
				const o = (i * 416 + j) * 4;
				const base = on ? (kept ? 235 : 70) : kept ? 26 : 14;
				img.data[o] = base;
				img.data[o + 1] = base;
				img.data[o + 2] = on ? base : base + 6;
				img.data[o + 3] = 255;
			}
		// Block boundaries
		for (const cut of [32, 64, 96]) for (let t = 0; t < 416; t++) for (const [i, j] of [[cut, t], [t, cut]]) {
			const o = (i * 416 + j) * 4;
			img.data[o] = 242;
			img.data[o + 1] = 193;
			img.data[o + 2] = 78;
		}
		ctx.putImageData(img, 0, 0);
	}

	function paint(): void {
		const st = STAGES[stage];
		draw();
		const lower = Math.ceil(st.points / 5);
		const beats = lower > st.dim + 1;
		const verts = STAGES[stage].keep(0) ? (stage === 0 ? [...Array(416).keys()] : [...P.B[0], ...P.C]) : P.C;
		const rank = ranks.get(stage === 3 ? 2 : stage);
		const rankTxt = rank === undefined ? 'computing…' : String(rank);
		card.innerHTML = `
			<p class="borsuk-stage-name">${st.name}</p>
			<dl>
				<dt>points</dt><dd>${st.points} (${st.who})</dd>
				<dt>dimension</dt><dd>${st.dim} · Gram rank mod 1,000,003 of the ${verts.length} graph points: ${rankTxt}</dd>
				<dt>largest piece</dt><dd>5 (a clique; Figure 7)</dd>
				<dt>pieces needed</dt><dd>≥ ⌈${st.points}/5⌉ = <b>${lower}</b> vs n + 1 = ${st.dim + 1}</dd>
				<dt>verdict</dt><dd class="${beats ? 'ok' : 'bad'}">${beats ? `counterexample in dimension ${st.dim}` : stage === 2 ? 'exactly 64 = n + 1: not a counterexample' : '—'}</dd>
			</dl>
			<p class="study-note">${st.why}</p>`;
		out.textContent = `stage ${stage + 1} of 4 · S₁·S₁ = ${SS[0][0]}, S₁·S₂ = ${SS[0][1]} · ${J.length} disjoint 5-cliques cover ${new Set(J.flat()).size} of the 320 vertices of C`;
		if (rank === undefined) {
			const key = stage === 3 ? 2 : stage;
			setTimeout(() => {
				ranks.set(key, gramRankModP(g, verts));
				paint();
			}, 30);
		}
	}

	const btns = STAGES.map((s, i) =>
		button(fig.controls, `${s.points} in ℝ${String(s.dim).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`, () => {
			stage = i;
			btns.forEach((b, k) => b.classList.toggle('on', k === i));
			paint();
		}),
	);
	btns[0].classList.add('on');
	paint();
}
