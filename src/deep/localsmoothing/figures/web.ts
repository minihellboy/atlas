import { el } from '../../../overview/thumbs/svg';
import { figure, readout, spacer } from '../../figure';
import { tex } from '../../../tex';
import { C, choice, label, serif, stage } from './common';

// Figure 3: what implies what. Nodes are the conjectures the October paper
// claims; arrows are the implications it uses (solid) or classical ones it
// mentions (dashed). Each node carries three badges, for n = 2, n = 3 and
// n ≥ 4, coloured by status at the chosen date.

const W = 1100, H = 470;
const BW = 196, BH = 62;

type St = 'K' | 'C' | 'I' | 'P' | 'O' | 'U';
const ST: Record<St, [string, string]> = {
	K: [C.green, 'proved'],
	C: [C.accent, 'claimed in a 2026 OpenAI preprint'],
	I: ['#8f7a3e', 'implied by a 2026 claim'],
	P: [C.violet, 'partly claimed'],
	O: ['#2a2a36', 'open'],
	U: ['#16161e', 'not tracked here'],
};

interface Node {
	id: string;
	title: string;
	sub: string;
	x: number;
	y: number;
	st: [St, St, St][]; // per era: n = 2, n = 3, n ≥ 4
	detail: string;
}

const NODES: Node[] = [
	{
		id: 'ls', title: 'Local smoothing', sub: 'Theorems 1.1, 1.2', x: 130, y: 236,
		st: [['K', 'O', 'O'], ['K', 'C', 'O'], ['K', 'C', 'C']],
		detail: `${tex`\|e^{-it|D|}f\|_{L^p(\R^n\times[1,2])} \lesssim \|J^{s_+(p)+\eps}f\|_p`}. Plane: Guth–Wang–Zhang (2020). ${tex`n = 3`}: OpenAI's 24 September preprint (165 pp). All ${tex`n`}: the 25 October paper, through the critical annular estimate with ${tex`[\log(2+N)]^{2/p_c}`}.`,
	},
	{
		id: 'br', title: 'Bochner–Riesz', sub: 'Theorem 10.1, with maximal means', x: 420, y: 92,
		st: [['K', 'O', 'O'], ['K', 'I', 'O'], ['K', 'C', 'C']],
		detail: `${tex`(1-|\xi|^2/R^2)_+^\alpha`} is bounded on ${tex`L^p`} for ${tex`\alpha > \max\{0, n|1/p - 1/2| - 1/2\}`}, uniformly in ${tex`R`}; for ${tex`2 \le p < \infty`} the maximal mean is bounded for ${tex`\alpha > s_+(p)`}, giving almost everywhere convergence. Plane: Carleson–Sjölin (1972).`,
	},
	{
		id: 'sq', title: "Stein's square function", sub: 'Theorem 11.1', x: 700, y: 92,
		st: [['K', 'O', 'O'], ['K', 'I', 'O'], ['K', 'C', 'C']],
		detail: `${tex`G_\alpha f = \big(\int_0^\infty |r\partial_r B^\alpha_r f|^2\,dr/r\big)^{1/2}`} is bounded on ${tex`L^p`}, ${tex`2 \le p < \infty`}, for ${tex`\alpha > \max\{1/2, n(1/2 - 1/p)\}`}. Plane: Carbery (1983). Before 2026 in ${tex`n \ge 3`}: Lee–Rogers–Seeger for ${tex`p \ge 2 + 4/n`}, Gan–Jing–Wu ${tex`p \ge 13/4`} in ${tex`\R^3`}, Gan–Oh–Wu for ${tex`n \ge 4`}.`,
	},
	{
		id: 'rs', title: 'Restriction (sphere)', sub: 'Lemma 9.2, Corollary 9.3', x: 420, y: 318,
		st: [['K', 'O', 'O'], ['K', 'P', 'O'], ['K', 'C', 'C']],
		detail: `Extension ${tex`L^a(S^{n-1}) \to L^b(\R^n)`} for ${tex`b > 2n/(n-1)`} and ${tex`b > \tfrac{n+1}{n-1}a'`}: the interior of the conjectured range, no endpoints. September: bounded data on ${tex`S^2`}, ${tex`L^\infty \to L^p`} for every ${tex`p > 3`} (103 pp). Plane: Fefferman (1970), Zygmund (1974).`,
	},
	{
		id: 'cp', title: 'Cone, paraboloid, Schrödinger', sub: 'Corollaries 9.3, 12.1', x: 700, y: 404,
		st: [['U', 'U', 'U'], ['U', 'U', 'U'], ['C', 'C', 'C']],
		detail: `Restriction for the truncated cone by slicing (Nicola's argument); for the compact paraboloid by parabolic rescaling of a small cap; and local smoothing for ${tex`e^{it\Delta}`} in ${tex`n-1`} space dimensions with the exact Sobolev order above its critical exponent. Earlier low-dimensional status is not tracked in this figure.`,
	},
	{
		id: 'km', title: 'Kakeya maximal', sub: 'Corollary 9.1', x: 700, y: 262,
		st: [['K', 'O', 'O'], ['K', 'C', 'O'], ['K', 'C', 'C']],
		detail: `${tex`\|K_\delta f\|_{L^n(S^{n-1})} \le C_n[\log(2/\delta)]^{4/p_c}\|f\|_{L^n(\R^n)}`}: a logarithmic loss, stronger than the conjectured ${tex`C_\eps\delta^{-\eps}`}. Plane: Córdoba (1977). ${tex`n = 3`}: OpenAI's 23 September preprint (97 pp), with ${tex`\delta^{-\eps}`}.`,
	},
	{
		id: 'ks', title: 'Kakeya sets', sub: 'full Hausdorff dimension', x: 970, y: 196,
		st: [['K', 'K', 'O'], ['K', 'K', 'P'], ['K', 'K', 'C']],
		detail: `Every set containing a unit segment in every direction has Hausdorff dimension ${tex`n`}; no compactness or measurability is assumed. Plane: Davies (1971). ${tex`\R^3`}: Wang–Zahl (2025). ${tex`\R^4`}: OpenAI's 24 September preprint (175 pp). The October paper even gives infinite measure for the gauge ${tex`r^n[\log(1/r)]^{2(n-1)}[\log\log(1/r)]^\gamma`}, ${tex`\gamma > n-1`}.`,
	},
	{
		id: 'nk', title: 'Nikodym maximal', sub: 'estimate (9.7)', x: 970, y: 330,
		st: [['K', 'O', 'O'], ['K', 'I', 'O'], ['K', 'C', 'C']],
		detail: `The same logarithmic bound for averages over tubes through a given point, by a projective change of variables. Kakeya and Nikodym maximal bounds are equivalent (Tao 1999), so the plane is classical and the September ${tex`n = 3`} Kakeya claim implies ${tex`n = 3`} here.`,
	},
];

interface Edge {
	a: string;
	b: string;
	dashed?: boolean;
	text: string;
}

const EDGES: Edge[] = [
	{ a: 'ls', b: 'br', text: `Averaging waves in time against ${tex`e^{itr}`} selects a thin shell in frequency (Sogge 1991; reductions of Beltran–Hickman–Sogge). Section 10.` },
	{ a: 'ls', b: 'sq', text: 'The rescaled wave estimate (10.3) over long times, kept inside a square integral in the radius. Section 11.' },
	{ a: 'ls', b: 'rs', text: 'An incoming spherical wave with amplitude varying by direction: near the focus, rescaling recovers the extension of that amplitude (Lemma 9.2). Logarithmic power preserved.' },
	{ a: 'br', b: 'rs', dashed: true, text: `Classical: the Bochner–Riesz conjecture implies the restriction conjecture (Tao 1999). The paper instead goes from the wave directly.` },
	{ a: 'rs', b: 'km', text: 'Random signs on disjoint caps: the expected square of the sum is the sum of squares, and each cap is a tube (Lemma 9.4). The logarithmic power doubles. Figure 4.' },
	{ a: 'rs', b: 'cp', text: 'Slicing the cone into spheres; rescaling a small cap of the sphere into the paraboloid, then the Fresnel formula.' },
	{ a: 'km', b: 'ks', text: 'Group a ball cover by scale; on every segment the covered length is controlled by the maximal function (Keich-style argument). Gives dimension n.' },
	{ a: 'km', b: 'nk', text: 'A projective map sends lines through a point to parallel lines. Section 9.4.' },
];

const ERAS = ['before 23 Sep 2026', 'after the September preprints', 'after 25 Oct 2026'];

export function webFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'From one wave estimate to six conjectures',
		`Solid arrows: implications the October paper proves or uses; dashed: a classical implication it cites. The three badges on each node are dimensions ${tex`n = 2`}, ${tex`n = 3`} and ${tex`n \ge 4`}. Click a node or an arrow for the statement and the route. "Proved" includes Wang–Zahl's 2025 Kakeya theorem in ${tex`\R^3`}, which is widely accepted; every 2026 entry is an unrefereed claim.`,
	);
	const { svg } = stage(fig.body, W, H);
	const defs = el('defs', {}, svg);
	const mk = el('marker', { id: 'lsm-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
	el('path', { d: 'M0 0L10 5L0 10z', fill: C.muted }, mk);
	const edgeG = el('g', {}, svg), nodeG = el('g', {}, svg);
	const detail = document.createElement('div');
	detail.className = 'lsm-detail';
	fig.body.appendChild(detail);
	let era = 2;
	let selected: string = 'ls';

	const pos = new Map(NODES.map((nd) => [nd.id, nd]));
	// Point where the segment from the centre of a box towards (tx, ty) leaves the box
	const exitPt = (nd: Node, tx: number, ty: number): [number, number] => {
		const dx = tx - nd.x, dy = ty - nd.y;
		const s = Math.min(BW / 2 / Math.abs(dx || 1e-9), BH / 2 / Math.abs(dy || 1e-9));
		return [nd.x + dx * s, nd.y + dy * s];
	};

	const edgeEls = EDGES.map((e, i) => {
		const A = pos.get(e.a)!, B = pos.get(e.b)!;
		const [x1, y1] = exitPt(A, B.x, B.y);
		const [x2, y2] = exitPt(B, A.x, A.y);
		const d = `M${x1} ${y1}L${x2} ${y2}`;
		const hit = el('path', { d, stroke: 'transparent', 'stroke-width': 16, fill: 'none', style: 'cursor:pointer' }, edgeG);
		const line = el('path', { d, stroke: C.muted, 'stroke-width': 1.6, fill: 'none', 'marker-end': 'url(#lsm-arrow)', ...(e.dashed ? { 'stroke-dasharray': '6 5' } : {}) }, edgeG);
		hit.addEventListener('click', () => {
			selected = `e${i}`;
			draw();
		});
		return line;
	});

	const nodeEls = NODES.map((nd) => {
		const g = el('g', { style: 'cursor:pointer' }, nodeG);
		const box = el('rect', { x: nd.x - BW / 2, y: nd.y - BH / 2, width: BW, height: BH, rx: 7, fill: '#15151d', stroke: C.axis }, g);
		label(g, nd.x - BW / 2 + 12, nd.y - 9, nd.title, 14, C.text, serif);
		label(g, nd.x - BW / 2 + 12, nd.y + 8, nd.sub, 10, C.dim);
		const badges = [0, 1, 2].map((k) => {
			const bx = nd.x - BW / 2 + 12 + k * 40;
			const r = el('rect', { x: bx, y: nd.y + 15, width: 36, height: 11, rx: 2 }, g);
			const t = label(g, bx + 18, nd.y + 24, ['n=2', 'n=3', 'n≥4'][k], 8.5, '#0b0b0f', { 'text-anchor': 'middle' });
			return [r, t] as const;
		});
		g.addEventListener('click', () => {
			selected = nd.id;
			draw();
		});
		return { box, badges };
	});

	// Legend
	const LG = el('g', {}, svg);
	let lx = 30;
	(['K', 'C', 'I', 'P', 'O'] as St[]).forEach((s) => {
		el('rect', { x: lx, y: H - 22, width: 14, height: 10, rx: 2, fill: ST[s][0], stroke: s === 'O' ? C.axis : 'none' }, LG);
		label(LG, lx + 20, H - 13, ST[s][1], 10, C.muted);
		lx += 20 + ST[s][1].length * 6.2 + 28;
	});

	const draw = (): void => {
		NODES.forEach((nd, i) => {
			const { box, badges } = nodeEls[i];
			box.setAttribute('stroke', selected === nd.id ? C.accent : C.axis);
			box.setAttribute('stroke-width', selected === nd.id ? '2' : '1');
			nd.st[era].forEach((s, k) => {
				badges[k][0].setAttribute('fill', ST[s][0]);
				badges[k][0].setAttribute('stroke', s === 'O' || s === 'U' ? C.axis : 'none');
				badges[k][1].setAttribute('fill', s === 'O' || s === 'U' ? C.dim : '#0b0b0f');
			});
		});
		EDGES.forEach((_, i) => {
			edgeEls[i].setAttribute('stroke', selected === `e${i}` ? C.accent : C.muted);
			edgeEls[i].setAttribute('stroke-width', selected === `e${i}` ? '2.6' : '1.6');
		});
		if (selected.startsWith('e')) {
			const e = EDGES[Number(selected.slice(1))];
			detail.innerHTML = `<b>${pos.get(e.a)!.title} → ${pos.get(e.b)!.title}</b> ${e.text}`;
		} else {
			const nd = pos.get(selected)!;
			const words: Record<St, string> = { K: 'proved', C: 'claimed (2026 preprint)', I: 'implied by a 2026 claim', P: 'partly claimed', O: 'open', U: 'not tracked' };
			const st = nd.st[era].map((s, k) => `${['n = 2', 'n = 3', 'n ≥ 4'][k]}: ${words[s]}`).join(' · ');
			detail.innerHTML = `<b>${nd.title}</b> ${nd.detail}<div class="lsm-detail-st">${ERAS[era]}: ${st}</div>`;
		}
		const cells = NODES.flatMap((nd) => nd.st[era]).filter((x) => x !== 'U');
		out.textContent = `${ERAS[era]}: ${cells.filter((x) => x === 'O').length} of ${cells.length} tracked cells open`;
	};

	choice<number>(fig.controls, ERAS.map((s, i) => [i, s] as [number, string]), era, (v) => {
		era = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}
