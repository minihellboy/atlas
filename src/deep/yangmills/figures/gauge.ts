import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { Lattice, qconj, qmul, qslerp, randomSU2, rng, type Q } from '../math';
import { makeGlyph, plaqColor, setGlyph, zColor, type Glyph } from './draw';

const W = 1100, H = 500;
const L = 5;
const ANIM = 0.8; // seconds

const fq = (q: ArrayLike<number>): string => {
	const c = (v: number, i: number): string => (i === 0 ? v.toFixed(3) : `${v < 0 ? '−' : '+'} ${Math.abs(v).toFixed(3)}${'·ijk'[i]}`);
	return [0, 1, 2, 3].map((i) => c(q[i], i)).join(' ');
};

// Figure 2: gauge transformations. The field shown is G_s U⁰_μ(s) Ḡ_{s+μ}
// for a fixed configuration U⁰ and a gauge function G that you edit by
// clicking sites. Every intermediate frame of the animation is itself a
// gauge transformation (G slerps from old to new), so the plaquette numbers
// are recomputed from the drawn links on every frame and never move.
export function gaugeFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'Gauge transformations change every link and no physics',
		`Click a site to apply a random ${tex`g \in \mathrm{SU}(2)`} there: the links leaving it become ${tex`gU`}, the links entering it ${tex`Ug^{-1}`}. The four links move, the numbers in the squares (${tex`\operatorname{Re} U_p`}, recomputed from the drawn links every frame) do not. The plaquette quaternion itself rotates, ${tex`U_p \to g U_p g^{-1}`}, but only for the square whose base corner (lower left, where its loop starts) you clicked: its arrow turns, its real part stays. "Axial gauge" chooses ${tex`g`} at every site to set ${L * L - 1} links on a spanning tree to exactly 1, showing how much of the field is pure bookkeeping. The lattice is periodic (hollow sites are copies).`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const C = 84, OX = 40, OY = 30;
	const r = rng(54);

	// A fixed physical configuration U⁰ (heat bath at β = 3, moderately ordered)
	const base = new Lattice(2, L, 31);
	const disp = new Lattice(2, L, 1);
	const newField = (): void => {
		base.hot();
		for (let i = 0; i < 25; i++) base.sweep(3);
	};
	newField();

	const G: Q[] = Array.from({ length: base.V }, () => [1, 0, 0, 0]);
	let from: Q[] = G.map((q) => [...q] as Q), to: Q[] = G.map((q) => [...q] as Q);
	let t = 1;
	let last: { site: number; g: Q; before: Q[]; corner: Q } | null = null;
	let ref: number[] = [];
	let maxDev = 0;

	const px = (x: number): number => OX + x * C;
	const py = (y: number): number => OY + (L - y) * C;

	const gSq = el('g', {}, svg), gLinks = el('g', {}, svg), gSites = el('g', {}, svg);
	const squares: SVGRectElement[] = [], nums: SVGTextElement[] = [], pglyph: Glyph[] = [];
	const glyphs: Glyph[][] = [[], []];
	for (let s = 0; s < base.V; s++) {
		const [x, y] = base.coords(s);
		squares.push(el('rect', { x: px(x) + 3, y: py(y + 1) + 3, width: C - 6, height: C - 6, rx: 4 }, gSq));
		nums.push(text(gSq, px(x) + C / 2, py(y) - 14, '', { 'font-size': 13, 'text-anchor': 'middle', fill: '#f0f0f6' }));
		const g = makeGlyph(gSq, px(x) + C / 2 - 0.01, py(y) - C / 2 - 4, px(x) + C / 2 + 0.01, py(y) - C / 2 - 4, 0.01, 22);
		g.line.setAttribute('stroke-opacity', '0');
		pglyph.push(g);
		glyphs[0].push(makeGlyph(gLinks, px(x), py(y), px(x + 1), py(y), 3, 20));
		glyphs[1].push(makeGlyph(gLinks, px(x), py(y), px(x), py(y + 1), 3, 20));
	}
	// Sites: real ones clickable, image ones (x = L or y = L) hollow
	const siteDots: SVGCircleElement[] = [];
	for (let y = 0; y <= L; y++)
		for (let x = 0; x <= L; x++) {
			const real = x < L && y < L;
			const c = el('circle', { cx: px(x), cy: py(y), r: real ? 7 : 5, fill: real ? '#d6d6e0' : '#111117', stroke: '#8a8a9a', 'stroke-width': 1.2 }, gSites);
			const s = base.site([x, y]);
			c.style.cursor = 'pointer';
			c.addEventListener('click', () => transformAt(s));
			if (real) siteDots[s] = c;
		}

	// Info panel
	const IX = OX + L * C + 50;
	const info = el('g', {}, svg);
	const line = (y: number, s = '', attrs = {}): SVGTextElement => text(info, IX, y, s, { 'font-size': 12, fill: '#b8b8c6', ...attrs });
	const title = line(42, 'Click any site.', { 'font-size': 14, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	const gLine = line(68);
	const rows = [0, 1, 2, 3].map((k) => [line(100 + k * 52, '', { fill: '#8a8a9a', 'font-size': 11 }), line(117 + k * 52), line(133 + k * 52, '', { fill: '#e8dcb8' })]);
	const pTitle = line(320, '', { fill: '#8a8a9a', 'font-size': 11 });
	const pBefore = line(337), pAfter = line(353, '', { fill: '#e8dcb8' });
	const devLine = line(392, '', { 'font-size': 13 });
	const note = line(412, '', { fill: '#8a8a9a', 'font-size': 11 });
	const key = el('g', {}, svg);
	text(key, IX, 452, 'arrows: (x, y) part of the quaternion · colour: z', { 'font-size': 11, fill: '#8a8a9a' });
	[-0.9, 0, 0.9].forEach((z, i) => {
		el('circle', { cx: IX + 6 + i * 78, cy: 470, r: 5, fill: zColor(z) }, key);
		text(key, IX + 16 + i * 78, 474, ['z < 0', 'z ≈ 0', 'z > 0'][i], { 'font-size': 11, fill: '#6a6a7a' });
	});

	function current(): Q[] {
		const e = t >= 1 ? 1 : t * t * (3 - 2 * t);
		return G.map((_, s) => qslerp(from[s], to[s], e, false));
	}

	function apply(g: Q[]): void {
		for (let s = 0; s < base.V; s++)
			for (let m = 0; m < 2; m++) disp.setLink(s, m, qmul(qmul(g[s], base.link(s, m)), qconj(g[base.up(s, m)])));
	}

	function snapshotRef(): void {
		ref = Array.from({ length: base.V }, (_, s) => base.plaquette(s, 0, 1)[0]);
		maxDev = 0;
	}

	function animateTo(target: Q[]): void {
		from = current();
		to = target;
		t = 0;
	}

	function transformAt(s: number): void {
		const g = randomSU2(r);
		const cur = current();
		apply(cur);
		const [x, y] = base.coords(s);
		const before = [disp.link(s, 0), disp.link(s, 1), disp.link(base.down(s, 0), 0), disp.link(base.down(s, 1), 1)];
		last = { site: s, g, before, corner: disp.plaquette(s, 0, 1) };
		title.textContent = `Gauge transformation at site (${x}, ${y})`;
		animateTo(cur.map((q, k) => (k === s ? qmul(g, q) : q)));
	}

	function draw(): void {
		const cur = current();
		apply(cur);
		for (let s = 0; s < base.V; s++) {
			const p = disp.plaquette(s, 0, 1);
			maxDev = Math.max(maxDev, Math.abs(p[0] - ref[s]));
			squares[s].setAttribute('fill', plaqColor(p[0]));
			nums[s].textContent = p[0].toFixed(4);
			nums[s].setAttribute('fill', p[0] > 0.55 ? '#f0f0f6' : '#111117');
			setGlyph(pglyph[s], p);
			setGlyph(glyphs[0][s], disp.link(s, 0));
			setGlyph(glyphs[1][s], disp.link(s, 1));
			siteDots[s].setAttribute('fill', last && last.site === s ? '#f2c14e' : '#d6d6e0');
		}
		if (last) {
			const s = last.site;
			gLine.textContent = `g = ${fq(last.g)}`;
			const after = [disp.link(s, 0), disp.link(s, 1), disp.link(base.down(s, 0), 0), disp.link(base.down(s, 1), 1)];
			const names = ['link leaving along x: U → g U', 'link leaving along y: U → g U', 'link arriving along x: U → U g⁻¹', 'link arriving along y: U → U g⁻¹'];
			rows.forEach(([a, b, c], k) => {
				a.textContent = names[k];
				b.textContent = `was  ${fq(last!.before[k])}`;
				c.textContent = `now  ${fq(after[k])}`;
			});
			const [x, y] = base.coords(s);
			pTitle.textContent = `plaquette based at (${x}, ${y}): U_p → g U_p g⁻¹`;
			pBefore.textContent = `was  ${fq(last.corner)}`;
			pAfter.textContent = `now  ${fq(disp.plaquette(s, 0, 1))}`;
		} else {
			gLine.textContent = title.textContent?.startsWith('Axial') ? 'tree links: exactly 1 (bright line, no arrow)' : 'g is drawn uniformly from SU(2) = S³.';
			rows.forEach((row) => row.forEach((t) => (t.textContent = '')));
			pTitle.textContent = pBefore.textContent = pAfter.textContent = '';
		}
		const moved = current().some((q) => Math.abs(q[0] - 1) > 1e-12);
		devLine.textContent = `max |Δ Re U_p| over all ${base.V} plaquettes, all frames: ${maxDev.toExponential(1)}`;
		devLine.setAttribute('fill', maxDev < 1e-12 ? '#5fd3a6' : '#f07a6e');
		note.textContent = moved ? 'floating-point rounding only; the identity Re(g U_p g⁻¹) = Re U_p is exact' : 'no gauge transformation applied yet';
		status.textContent = t < 1 ? 'transforming…' : 'idle';
	}

	button(fig.controls, 'Random gauge everywhere', () => {
		last = null;
		title.textContent = 'Random g at every site';
		animateTo(G.map(() => randomSU2(r)));
	});
	button(fig.controls, 'Axial gauge', () => {
		// Spanning tree: the y-links of column 0 (except the wrap) and all
		// x-links except the wrap in every row. G_{s+μ} = G_s U⁰_μ(s) sets them to 1.
		const target: Q[] = G.map(() => [1, 0, 0, 0]);
		for (let y = 1; y < L; y++) target[base.site([0, y])] = qmul(target[base.site([0, y - 1])], base.link(base.site([0, y - 1]), 1));
		for (let y = 0; y < L; y++)
			for (let x = 1; x < L; x++) target[base.site([x, y])] = qmul(target[base.site([x - 1, y])], base.link(base.site([x - 1, y]), 0));
		last = null;
		title.textContent = `Axial gauge: ${L * L - 1} tree links set to 1`;
		animateTo(target);
	});
	button(fig.controls, 'Undo all', () => {
		last = null;
		title.textContent = 'Back to the original gauge';
		animateTo(G.map(() => [1, 0, 0, 0]));
	});
	button(fig.controls, 'New field', () => {
		newField();
		last = null;
		title.textContent = 'Click any site.';
		from = to = G.map(() => [1, 0, 0, 0]);
		t = 1;
		snapshotRef();
		draw();
	});
	spacer(fig.controls);
	const status = readout(fig.controls);

	snapshotRef();
	draw();
	whenVisible(svg, (_time, dt) => {
		if (t >= 1) return;
		t = Math.min(1, t + dt / ANIM);
		draw();
	});
}
