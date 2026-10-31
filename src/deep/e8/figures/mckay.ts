import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { goldenForm, gstr, icosianUnits, mckay } from '../math';

const W = 1100, H = 300;

// Figure 3: the McKay graph of the binary icosahedral group, computed from
// its character table, which is itself found by restricting the irreducible
// representations of SU(2). The graph that comes out is the affine E8 diagram.
export function mckayFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'The McKay graph of the 120 icosians is the E₈ diagram',
		`Nodes: the irreducible representations of the binary icosahedral group, labelled by dimension. They are found McKay's way, by restricting the representations ${tex`\mathrm{Sym}^n \mathbb{C}^2`} of ${tex`\mathrm{SU}(2)`} (characters ${tex`\sin((n+1)\theta)/\sin\theta`}) to the 120 icosians and removing what is already known. Edges: ${tex`\rho_j`} is joined to ${tex`\rho_i`} when it occurs in ${tex`\mathbb{C}^2 \otimes \rho_i`}. The result is the extended ${tex`E_8`} Dynkin diagram; deleting the trivial representation leaves ${tex`E_8`} itself. Click a node for its character and its tensor rule; the table below is the full character table, every entry an element of ${tex`\mathbb{Z}[\varphi]`}.`,
	);
	const r = mckay(icosianUnits());
	const n = r.irreps.length;
	const deg = r.adjacency.map((row) => row.reduce((a, b) => a + b, 0));
	const nb = (i: number): number[] => r.adjacency[i].flatMap((x, j) => (x ? [j] : []));

	// Layout: the chain from the trivial representation through the branch node
	// to the end of the longest arm, with the remaining arm hanging below
	const triv = r.irreps.findIndex((x) => x.dim === 1);
	const branch = deg.indexOf(3);
	const pathTo = (from: number, to: number): number[] => {
		const prev = new Map<number, number>([[from, -1]]);
		const queue = [from];
		while (queue.length) {
			const a = queue.shift()!;
			for (const b of nb(a)) if (!prev.has(b)) (prev.set(b, a), queue.push(b));
		}
		const p: number[] = [];
		for (let x = to; x !== -1; x = prev.get(x)!) p.unshift(x);
		return p;
	};
	const main = pathTo(triv, branch);
	const arms = nb(branch).filter((j) => j !== main[main.length - 2]).map((j) => {
		const arm = [j];
		for (let prev = branch, cur = j; ; ) {
			const next = nb(cur).filter((x) => x !== prev);
			if (!next.length) break;
			[prev, cur] = [cur, next[0]];
			arm.push(cur);
		}
		return arm;
	}).sort((a, b) => b.length - a.length);
	const pos = new Array<[number, number]>(n);
	const DX = 110, X0 = 110, Y = 110;
	main.forEach((i, k) => (pos[i] = [X0 + k * DX, Y]));
	arms[0].forEach((i, k) => (pos[i] = [X0 + (main.length + k) * DX, Y]));
	arms[1].forEach((i, k) => (pos[i] = [X0 + (main.length - 1) * DX, Y + (k + 1) * 95]));

	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'McKay graph' }, fig.body);
	for (let i = 0; i < n; i++) for (const j of nb(i)) if (j > i) el('line', { x1: pos[i][0], y1: pos[i][1], x2: pos[j][0], y2: pos[j][1], stroke: '#4a4a5c', 'stroke-width': 2 }, svg);
	const nodes = r.irreps.map((ir, i) => {
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `representation of dimension ${ir.dim}`, style: 'cursor:pointer' }, svg);
		const c = el('circle', { cx: pos[i][0], cy: pos[i][1], r: 24, fill: '#171720', stroke: i === triv ? ink.muted : ink.gold, 'stroke-width': 2, 'stroke-dasharray': i === triv ? '4 3' : '' }, g);
		text(g, pos[i][0], pos[i][1] + 6, String(ir.dim), { 'font-size': 18, 'text-anchor': 'middle', fill: ink.text });
		text(g, pos[i][0], pos[i][1] - 32, ir.from.replace('Sym', 'Sym '), { 'font-size': 10, 'text-anchor': 'middle', fill: ink.muted });
		g.addEventListener('click', () => pick(i));
		g.addEventListener('focus', () => pick(i));
		return c;
	});
	text(svg, pos[triv][0], pos[triv][1] + 46, 'trivial (the affine node)', { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });

	// Character table
	const table = document.createElement('div');
	table.className = 'study-table e8-chars';
	const head = r.classes.map((c) => `<th>${c.size}<br><small>order ${c.order}<br>Re = ${gstr(c.re)}</small></th>`).join('');
	const rows = r.irreps.map((ir, i) => `<tr data-i="${i}"><th>${ir.dim}</th>${ir.chi.map((x) => `<td>${goldenForm(x)}</td>`).join('')}</tr>`).join('');
	table.innerHTML = `<table><thead><tr><th>dim \\ class</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
	fig.body.appendChild(table);

	const out = readout(fig.controls);
	function pick(i: number): void {
		const ns = nb(i);
		nodes.forEach((c, k) => {
			c.setAttribute('fill', k === i ? '#3a2f12' : ns.includes(k) ? '#14302a' : '#171720');
		});
		table.querySelectorAll('tr[data-i]').forEach((tr) => tr.classList.toggle('on', Number((tr as HTMLElement).dataset.i) === i));
		const d = r.irreps[i].dim;
		out.innerHTML = `ℂ² ⊗ ρ<sub>${d}</sub> = ${ns.map((j) => `ρ<sub>${r.irreps[j].dim}</sub>`).join(' ⊕ ')}  ·  dimensions: 2 × ${d} = ${ns.map((j) => r.irreps[j].dim).join(' + ')} = ${ns.reduce((s, j) => s + r.irreps[j].dim, 0)}  ·  Σ dim² = ${r.irreps.map((x) => `${x.dim}²`).join(' + ')} = ${r.sumSquares} = |2I|`;
	}
	pick(branch);
}
