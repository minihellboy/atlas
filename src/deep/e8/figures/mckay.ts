import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import {
	affineType, cartan, charName, columnsAreEigenvectors, cycName, det, finiteArms, mckayData, orthogonality, sub, su2Group, symPowers, tensorPowers,
	type Diagram, type Family, type McKay,
} from '../su2';

// Figure 3: the McKay correspondence for every finite subgroup of SU(2). Pick
// a group; its elements are closed exactly over a cyclotomic field, its
// character table is computed by the Burnside–Dixon method and certified by
// the orthogonality relations in ℤ[ζ_M], and the McKay graph comes out as an
// extended Dynkin diagram. The walk slider tensors with V (or takes Sym^k V)
// one step at a time, so the multiplicities spread along the edges.

const FAMILIES: { family: Family; label: string; nMax: number; n0: number }[] = [
	{ family: 'cyclic', label: 'cyclic Cₙ', nMax: 12, n0: 6 },
	{ family: 'dihedral', label: 'binary dihedral BD₄ₙ', nMax: 10, n0: 3 },
	{ family: '2T', label: '2T, order 24 (Hurwitz units)', nMax: 0, n0: 0 },
	{ family: '2O', label: '2O, order 48', nMax: 0, n0: 0 },
	{ family: '2I', label: '2I, order 120 (icosians)', nMax: 0, n0: 0 },
];
const MODES = ['V^⊗k (tensor powers)', 'Sym^k V (McKay’s ladder)'];
const KMAX = [16, 30];
const ORDER_INK = [ink.muted, ink.text, ink.red, ink.blue, ink.green, ink.gold, '#c792ea', '#f6a560', '#7fdbca', '#ff9cac', '#a3be8c', '#b48ead'];

interface Built {
	d: McKay;
	type: Diagram;
	pos: [number, number][]; // grid units
	ortho: { rows: boolean; columns: boolean };
	eigen: boolean;
	arms: [number, number, number] | null;
}

const cache = new Map<string, Built>();
function build(family: Family, n: number): Built {
	const key = `${family}${n}`;
	let b = cache.get(key);
	if (!b) {
		const d = mckayData(su2Group({ family, n }));
		const type = affineType(d.A);
		if (!type) throw new Error('McKay graph is not an extended Dynkin diagram');
		b = { d, type, pos: layout(d.A), ortho: orthogonality(d), eigen: columnsAreEigenvectors(d), arms: family === 'cyclic' ? null : finiteArms(d.A, 0) };
		cache.set(key, b);
	}
	return b;
}

const nbrs = (A: number[][], i: number): number[] => A[i].flatMap((x, j) => (x ? [j] : []));

// Dynkin layout: a cycle on a circle; a tree as its longest path from the
// trivial node, with the remaining arms hanging below (a second one above)
function layout(A: number[][]): [number, number][] {
	const k = A.length;
	const edges = A.flat().reduce((a, b) => a + b, 0) / 2;
	const pos = new Array<[number, number]>(k);
	if (k === 2) return [[0, 0], [1.4, 0]];
	if (edges === k) {
		const seq = [0];
		for (let prev = -1, cur = 0; ; ) {
			const next = nbrs(A, cur).find((j) => j !== prev)!;
			if (next === 0) break;
			seq.push(next);
			[prev, cur] = [cur, next];
		}
		const rad = 1.05 / (2 * Math.sin(Math.PI / k));
		seq.forEach((i, t) => {
			const a = Math.PI + (2 * Math.PI * t) / k;
			pos[i] = [rad + rad * Math.cos(a), rad * Math.sin(a)];
		});
		return pos;
	}
	const dist = A.map(() => -1), prev = A.map(() => -1);
	dist[0] = 0;
	for (const q = [0]; q.length; ) {
		const a = q.shift()!;
		for (const b of nbrs(A, a)) if (dist[b] < 0) { dist[b] = dist[a] + 1; prev[b] = a; q.push(b); }
	}
	let far = 0;
	dist.forEach((x, i) => { if (x > dist[far]) far = i; });
	const spine: number[] = [];
	for (let x = far; x >= 0; x = prev[x]) spine.unshift(x);
	const onSpine = new Set(spine);
	spine.forEach((s, col) => {
		pos[s] = [col, 0];
		nbrs(A, s).filter((j) => !onSpine.has(j)).forEach((j, h) => {
			const dir = h === 0 ? 1 : -1;
			for (let p = s, cur = j, row = 1; cur >= 0; row++) {
				pos[cur] = [col, dir * row];
				const nx = nbrs(A, cur).find((t) => t !== p);
				[p, cur] = [cur, nx ?? -1];
			}
		});
	});
	return pos;
}

const fsSym = (fs: number): string => (fs === 1 ? 'ℝ' : fs === 0 ? 'ℂ' : 'ℍ');
const rho = (i: number): string => `ρ${sub(i)}`;

export function mckayFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Every finite group of unit quaternions walks an ADE diagram',
		`Pick a group. Top: its McKay graph, one node per irreducible representation ${tex`\rho_i`} with its dimension inside, and an edge ${tex`\rho_i - \rho_j`} when ${tex`\rho_j \subset V \otimes \rho_i`}, ${tex`V = \mathbb{C}^2`} the defining representation. The slider applies ${tex`V \otimes`} again and again: the green numbers are the multiplicities of each ${tex`\rho_i`} in ${tex`V^{\otimes k}`} (the number of walks of length ${tex`k`} from the trivial node) or in ${tex`\mathrm{Sym}^k V`}, which is how McKay found the representations; a gold trivial node in the Sym mode is a polynomial invariant of degree ${tex`k`}. Middle: the group elements, stacked by conjugacy class at their rotation angle ${tex`\theta`} (${tex`\operatorname{tr} g = 2\cos\theta`}), coloured by order. Click a class: its column of the character table, written on the nodes in blue, is an eigenvector of the graph with eigenvalue ${tex`\operatorname{tr} g`}. Bottom: the character table, every entry exact (${tex`\omega = e^{2\pi i/3}`}, ${tex`\zeta_n = e^{2\pi i/n}`}, ${tex`\varphi`} the golden ratio); the last column says whether ${tex`\rho`} is real (ℝ), complex (ℂ) or quaternionic (ℍ).`,
	);

	let fi = 4, mode = 0, k = 2, selNode = -1, selClass = -1;
	const nOf = FAMILIES.map((f) => f.n0);
	let cur: Built;

	const graphHost = document.createElement('div');
	const stripHost = document.createElement('div');
	const note = document.createElement('p');
	note.className = 'study-note e8-mckay-note';
	const table = document.createElement('div');
	table.className = 'study-table e8-chars';
	fig.body.append(graphHost, note, stripHost, table);

	const famSel = select(fig.controls, 'group ', FAMILIES.map((f) => f.label), (i) => {
		fi = i;
		syncN();
		rebuild();
	});
	famSel.selectedIndex = fi;
	const nIn = slider(fig.controls, 'n ', { min: 2, max: 12, step: 1, value: 6 }, (v) => {
		nOf[fi] = v;
		rebuild();
	});
	const nOut = nIn.nextElementSibling as HTMLOutputElement;
	select(fig.controls, 'walk ', MODES, (i) => {
		mode = i;
		syncK();
		selClass = -1;
		update();
	});
	const kIn = slider(fig.controls, 'k ', { min: 0, max: KMAX[0], step: 1, value: k }, (v) => {
		k = v;
		selClass = -1;
		update();
	});
	const kOut = kIn.nextElementSibling as HTMLOutputElement;
	let acc = 0;
	playback(fig.controls, fig.root, (dt) => {
		acc += dt;
		if (acc < 0.8) return;
		acc = 0;
		k = k >= KMAX[mode] ? 0 : k + 1;
		selClass = -1;
		syncK();
		update();
	});
	const out = readout(fig.controls);

	function syncN(): void {
		const f = FAMILIES[fi];
		(nIn.parentElement as HTMLElement).style.display = f.nMax ? '' : 'none';
		if (f.nMax) {
			nIn.max = String(f.nMax);
			nIn.value = String(nOf[fi]);
			nOut.textContent = String(nOf[fi]);
		}
	}
	function syncK(): void {
		k = Math.min(k, KMAX[mode]);
		kIn.max = String(KMAX[mode]);
		kIn.value = String(k);
		kOut.textContent = String(k);
	}

	let nodeEls: { g: SVGGElement; c: SVGCircleElement; below: SVGTextElement }[] = [];
	let edgeEls: { i: number; j: number; line: SVGElement[] }[] = [];
	let classEls: SVGGElement[] = [];

	function rebuild(): void {
		const f = FAMILIES[fi];
		cur = build(f.family, f.nMax ? nOf[fi] : 0);
		selNode = -1;
		selClass = -1;
		drawGraph();
		drawStrip();
		drawTable();
		drawNote();
		update();
	}

	function drawGraph(): void {
		const { d, pos, type } = cur;
		graphHost.textContent = '';
		// Narrow screens get a tighter grid and larger type, so labels stay legible once scaled down
		const narrow = fig.body.clientWidth < 640;
		const DX = narrow ? 64 : 104, DY = narrow ? 76 : 92, R = narrow ? 21 : 23;
		const f = narrow ? { dim: 22, lab: 15, mult: 16, title: 24, sub: 15 } : { dim: 20, lab: 11, mult: 13, title: 20, sub: 12 };
		const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1]);
		const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
		const contentW = (maxX - minX) * DX + 2 * (R + 44);
		const W = Math.max(narrow ? 360 : 900, contentW);
		const top = narrow ? 124 : 104, H = top + (maxY - minY) * DY + R + 50;
		const ox = (W - (maxX - minX) * DX) / 2 - minX * DX, oy = top - minY * DY;
		const P = (i: number): [number, number] => [ox + pos[i][0] * DX, oy + pos[i][1] * DY];
		const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `McKay graph of ${d.group.name}: the extended Dynkin diagram ${type.label}` }, graphHost);
		text(svg, 14, 28, `${d.group.name}  →  ${type.label}`, { 'font-size': f.title, fill: ink.gold });
		text(svg, 14, 28 + f.sub + 8, `${d.irreps.length} irreducibles, ${d.group.elems.length} elements`, { 'font-size': f.sub, fill: ink.muted });
		edgeEls = [];
		for (let i = 0; i < d.A.length; i++)
			for (let j = i + 1; j < d.A.length; j++) {
				if (!d.A[i][j]) continue;
				const [x1, y1] = P(i), [x2, y2] = P(j);
				const lines: SVGElement[] = [];
				for (let m = 0; m < d.A[i][j]; m++) {
					const off = (m - (d.A[i][j] - 1) / 2) * 8;
					lines.push(el('line', { x1, y1: y1 + off, x2, y2: y2 + off, stroke: '#4a4a5c', 'stroke-width': 2 }, svg));
				}
				edgeEls.push({ i, j, line: lines });
			}
		// Labels go above and below a node unless an edge runs that way; on a cycle, outwards
		const cycle = d.A.length > 2 && d.A.flat().reduce((a, b) => a + b, 0) / 2 === d.A.length;
		const cxm = xs.reduce((a, b) => a + b, 0) / xs.length, cym = ys.reduce((a, b) => a + b, 0) / ys.length;
		nodeEls = d.irreps.map((ir, i) => {
			const [x, y] = P(i);
			const vert = (sgn: number): boolean => nbrs(d.A, i).some((j) => Math.abs(pos[j][0] - pos[i][0]) < 1e-9 && Math.sign(pos[j][1] - pos[i][1]) === sgn);
			const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `${rho(i)}, dimension ${ir.dim}`, style: 'cursor:pointer' }, svg);
			const c = el('circle', { cx: x, cy: y, r: R, fill: '#171720', stroke: i === 0 ? ink.muted : ink.gold, 'stroke-width': 2, 'stroke-dasharray': i === 0 ? '4 3' : '' }, g);
			text(g, x, y + f.dim * 0.35, String(ir.dim), { 'font-size': f.dim, 'text-anchor': 'middle', fill: ink.text });
			const name = i === 0 ? (narrow ? 'ρ₀' : 'ρ₀ trivial') : i === d.V ? `${rho(i)} = V` : rho(i);
			const nameAttrs = { 'font-size': f.lab, fill: i === d.V ? ink.blue : ink.muted };
			let below: SVGTextElement;
			if (cycle) {
				const ux = pos[i][0] - cxm, uy = pos[i][1] - cym, len = Math.hypot(ux, uy) || 1;
				const lx = x + (ux / len) * (R + 10), ly = y + (uy / len) * (R + 10);
				text(g, lx, ly + f.lab * 0.35, name, { ...nameAttrs, 'text-anchor': ux > 0.1 ? 'start' : ux < -0.1 ? 'end' : 'middle' });
				// multiplicities sit on the inside of the ring
				const ix = x - (ux / len) * (R + 16), iy = y - (uy / len) * (R + 14);
				below = text(g, ix, iy + f.mult * 0.35, '', { 'font-size': f.mult, 'text-anchor': 'middle', fill: ink.green });
			} else {
				if (vert(-1)) text(g, x + R + 5, y - R + f.lab * 0.4, name, { ...nameAttrs, 'text-anchor': 'start' });
				else text(g, x, y - R - 8, name, { ...nameAttrs, 'text-anchor': 'middle' });
				below = vert(1)
					? text(g, x + R + 5, y + R + 2, '', { 'font-size': f.mult, 'text-anchor': 'start', fill: ink.green })
					: text(g, x, y + R + f.mult + 4, '', { 'font-size': f.mult, 'text-anchor': 'middle', fill: ink.green });
			}
			g.addEventListener('click', () => { selNode = selNode === i ? -1 : i; update(); });
			g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selNode = selNode === i ? -1 : i; update(); } });
			return { g, c, below };
		});
	}

	function drawStrip(): void {
		const { d } = cur;
		stripHost.textContent = '';
		const narrow = fig.body.clientWidth < 640;
		const W = narrow ? 560 : 1100, X0 = narrow ? 66 : 80, X1 = W - X0, STEP = narrow ? 9 : 7, PER = narrow ? 12 : 10, DOT = narrow ? 3.4 : 2.6;
		const fs = narrow ? 15 : 12, BASE = 34 + PER * STEP, H = BASE + 34 + 2 * fs;
		const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'group elements by conjugacy class and rotation angle' }, stripHost);
		text(svg, 14, 18, `the ${d.group.elems.length} elements, by class, at rotation angle θ`, { 'font-size': fs, fill: ink.muted });
		el('line', { x1: X0, y1: BASE + 6, x2: X1, y2: BASE + 6, stroke: ink.line, 'stroke-width': 1.5 }, svg);
		text(svg, X0, BASE + 28 + 2 * fs, 'θ = 0 (tr 2)', { 'font-size': fs - 1, 'text-anchor': 'start', fill: ink.muted });
		text(svg, X1, BASE + 28 + 2 * fs, 'θ = π (tr −2)', { 'font-size': fs - 1, 'text-anchor': 'end', fill: ink.muted });
		text(svg, 4, BASE + 10 + fs, 'order', { 'font-size': fs - 2, fill: ink.muted });
		const orders = [...new Set(d.classes.map((c) => c.order))].sort((a, b) => a - b);
		// classes at the same angle sit side by side
		const groups = new Map<number, number[]>();
		d.classes.forEach((c, r) => {
			const key = Math.round(c.angle * 1e6);
			groups.set(key, [...(groups.get(key) ?? []), r]);
		});
		classEls = new Array(d.classes.length);
		for (const rs of groups.values()) {
			const widths = rs.map((r) => Math.ceil(d.classes[r].size / PER) * STEP);
			const total = widths.reduce((a, b) => a + b, 0) + (rs.length - 1) * 6;
			const cx = X0 + (d.classes[rs[0]].angle / Math.PI) * (X1 - X0);
			let x = cx - total / 2;
			rs.forEach((r, t) => {
				const C = d.classes[r];
				const col = ORDER_INK[orders.indexOf(C.order) % ORDER_INK.length];
				const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `class of ${C.size} elements of order ${C.order}`, style: 'cursor:pointer' }, svg);
				el('rect', { x: x - 3, y: BASE - PER * STEP - 2, width: widths[t] + 6, height: PER * STEP + 12, fill: 'transparent', rx: 4 }, g);
				for (let e = 0; e < C.size; e++)
					el('circle', { cx: x + STEP / 2 + Math.floor(e / PER) * STEP, cy: BASE - (e % PER) * STEP, r: DOT, fill: col }, g);
				g.addEventListener('click', () => { selClass = selClass === r ? -1 : r; update(); });
				g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selClass = selClass === r ? -1 : r; update(); } });
				classEls[r] = g;
				x += widths[t] + 6;
			});
			text(svg, cx, BASE + 10 + fs, String(d.classes[rs[0]].order), { 'font-size': fs, 'text-anchor': 'middle', fill: ORDER_INK[orders.indexOf(d.classes[rs[0]].order) % ORDER_INK.length] });
		}
	}

	function drawTable(): void {
		const { d } = cur;
		const K = d.group.K;
		const head = d.classes.map((C, r) => `<th data-c="${r}">${C.size}<br><small>order ${C.order}<br>tr ${cycName(K, C.trace)}</small></th>`).join('');
		const rows = d.irreps.map((ir, i) => `<tr data-i="${i}"><th>${rho(i)}${i === d.V ? ' = V' : ''}</th><td class="e8-dim">${ir.dim}</td>${ir.chi.map((x, r) => `<td data-c="${r}">${charName(K, x, ir.eig[r])}</td>`).join('')}<td class="e8-fs">${fsSym(ir.fs)}</td></tr>`).join('');
		table.innerHTML = `<table><thead><tr><th>class size</th><th>dim</th>${head}<th>type</th></tr></thead><tbody>${rows}</tbody></table>`;
		table.querySelectorAll<HTMLElement>('th[data-c]').forEach((th) => {
			th.style.cursor = 'pointer';
			th.addEventListener('click', () => { const r = Number(th.dataset.c); selClass = selClass === r ? -1 : r; update(); });
		});
	}

	function drawNote(): void {
		const { d, type, ortho, eigen, arms } = cur;
		const dims = d.irreps.map((x) => x.dim);
		const null2 = d.irreps.every((ri, i) => 2 * ri.dim === d.irreps.reduce((a, rj, j) => a + d.A[i][j] * rj.dim, 0));
		const ok = (b: boolean): string => (b ? '✓' : '✗');
		const parts = [
			`${d.classes.length} classes = ${d.irreps.length} irreducibles`,
			`Σ d² = ${dims.map((x) => `${x}²`).join(' + ')} = ${dims.reduce((a, x) => a + x * x, 0)} = |G|`,
			`orthogonality: rows ${ok(ortho.rows)} columns ${ok(ortho.columns)}, exact in ℤ[ζ${sub(d.group.K.M)}] (Dixon prime p = ${d.prime})`,
			`2dᵢ = Σ neighbours ${ok(null2)}`,
			`columns are eigenvectors ${ok(eigen)}`,
			`Σ dᵢ = ${dims.reduce((a, x) => a + x, 0)} = h(${type.family}${sub(type.rank)}), the Coxeter number`,
		];
		if (arms) {
			const [p, q, r] = arms;
			const dt = det(cartan(d.A.slice(1).map((row) => row.slice(1))));
			parts.push(`delete ρ₀: the tree T${sub(p)},${sub(q)},${sub(r)} with det(2I − A) = ${dt}, and 4pqr/det = 4·${p * q * r}/${dt} = ${(4 * p * q * r) / dt} = |G|`);
		}
		if (d.V < 0) parts.push('V = L ⊕ L⁻¹ splits into two characters for a cyclic group, and the graph is still defined');
		note.textContent = parts.join(' · ');
	}

	function update(): void {
		const { d } = cur;
		const K = d.group.K;
		const walk = (mode === 0 ? tensorPowers : symPowers)(d.A, k)[k];
		const total = walk.reduce((a, m, i) => a + m * d.irreps[i].dim, 0);
		const ns = selNode >= 0 ? nbrs(d.A, selNode) : [];
		nodeEls.forEach(({ c, below }, i) => {
			const m = walk[i];
			const share = (m * d.irreps[i].dim) / total;
			let fill = m ? `rgba(95, 211, 166, ${(0.15 + 0.6 * Math.sqrt(share)).toFixed(3)})` : '#171720';
			if (mode === 1 && i === 0 && m) fill = 'rgba(242, 193, 78, 0.55)';
			if (selNode === i) fill = '#3a2f12';
			c.setAttribute('fill', fill);
			c.setAttribute('stroke-width', selNode === i || ns.includes(i) ? '3.5' : '2');
			if (selClass >= 0) {
				below.textContent = charName(K, d.irreps[i].chi[selClass], d.irreps[i].eig[selClass]);
				below.setAttribute('fill', ink.blue);
			} else {
				below.textContent = m ? `×${m}` : '';
				below.setAttribute('fill', mode === 1 && i === 0 ? ink.gold : ink.green);
			}
		});
		edgeEls.forEach(({ i, j, line }) => {
			const on = selNode >= 0 && (i === selNode || j === selNode);
			line.forEach((l) => { l.setAttribute('stroke', on ? ink.gold : '#4a4a5c'); l.setAttribute('stroke-width', on ? '3' : '2'); });
		});
		classEls.forEach((g, r) => g.querySelector('rect')!.setAttribute('fill', r === selClass ? 'rgba(111, 179, 242, 0.18)' : 'transparent'));
		table.querySelectorAll<HTMLElement>('tr[data-i]').forEach((tr) => tr.classList.toggle('on', Number(tr.dataset.i) === selNode));
		table.querySelectorAll<HTMLElement>('[data-c]').forEach((td) => td.classList.toggle('col-on', Number(td.dataset.c) === selClass));

		const lines: string[] = [];
		const terms = walk.flatMap((m, i) => (m ? [`${m > 1 ? m : ''}${rho(i)}`] : [])).join(' ⊕ ');
		const sum = walk.flatMap((m, i) => (m ? [`${m}·${d.irreps[i].dim}`] : [])).join(' + ');
		const lhs = mode === 0 ? `V<sup>⊗${k}</sup>` : `Sym<sup>${k}</sup>V`;
		lines.push(`${lhs} = ${terms}  ·  dim ${mode === 0 ? `2<sup>${k}</sup>` : `${k} + 1`} = ${sum.length > 120 ? '…' : sum} = ${total}`);
		if (mode === 1) {
			const inv = symPowers(d.A, KMAX[1]).flatMap((m, j) => (m[0] ? [m[0] > 1 ? `${j} (×${m[0]})` : String(j)] : []));
			lines.push(`invariant polynomials on ℂ² (trivial node lit) in degrees ${inv.join(', ')}${inv.length ? '' : ' none'} up to ${KMAX[1]}`);
		}
		if (selNode >= 0) {
			const di = d.irreps[selNode].dim;
			lines.push(`V ⊗ ${rho(selNode)} = ${ns.map((j) => `${d.A[selNode][j] > 1 ? d.A[selNode][j] : ''}${rho(j)}`).join(' ⊕ ')}  ·  2 × ${di} = ${ns.map((j) => `${d.A[selNode][j] > 1 ? `${d.A[selNode][j]}·` : ''}${d.irreps[j].dim}`).join(' + ')}`);
		}
		if (selClass >= 0) {
			const C = d.classes[selClass];
			lines.push(`class of ${C.size} element${C.size > 1 ? 's' : ''} of order ${C.order}, tr g = ${cycName(K, C.trace)}: at every node, the sum of the neighbours’ blue values is ${cycName(K, C.trace)} times the node’s own`);
		}
		out.innerHTML = lines.join('<br>');
	}

	syncN();
	syncK();
	rebuild();
	let wasNarrow = fig.body.clientWidth < 640;
	addEventListener('resize', () => {
		const narrow = fig.body.clientWidth < 640;
		if (narrow === wasNarrow) return;
		wasNarrow = narrow;
		drawGraph();
		drawStrip();
		update();
	});
}
