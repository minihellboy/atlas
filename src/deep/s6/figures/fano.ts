import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { derivationDimension, FANO, quatUnit, unitMul } from '../math';

const W = 1100, H = 440;
const SUB = '₀₁₂₃₄₅₆₇';

// Figure 2: the Fano plane as the multiplication table of the octonions.
// Click two imaginary units for their product; three units off a line show
// non-associativity. Below: the derivation algebra, computed by exact rank.
export function fanoFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'The octonions on seven points',
		`The seven imaginary units ${tex`e_1, \dots, e_7`} are the points of the Fano plane, the smallest projective plane: seven lines (six straight, one circle) of three points each. On every line the three units multiply like ${tex`\mathbf{i}, \mathbf{j}, \mathbf{k}`}: following the arrow, ${tex`e_a e_b = e_c`}; against it, ${tex`e_b e_a = -e_c`}. Each line spans a copy of ${tex`\mathbb{H}`}. Click two points to multiply, or a third point off their line to compare ${tex`(e_a e_b) e_c`} with ${tex`e_a(e_b e_c)`}: they differ by a sign. The automorphisms of this table form the exceptional Lie group ${tex`G_2`}; the page finds the dimension of its Lie algebra, the derivations ${tex`D(xy) = D(x)y + xD(y)`}, as the null space of an integer linear system.`,
	);
	// Vertices 5 (top), 6, 3; midpoints 1 (on 5–6), 4 (on 3–6), 2 (on 3–5); centre 7
	const cx = 330, cy = 250, R = 170;
	const P: Record<number, [number, number]> = {};
	const vtx = (a: number): [number, number] => [cx + R * Math.cos(a), cy - R * Math.sin(a)];
	P[5] = vtx(Math.PI / 2);
	P[3] = vtx(Math.PI / 2 + (2 * Math.PI) / 3);
	P[6] = vtx(Math.PI / 2 + (4 * Math.PI) / 3);
	const mid = (a: number, b: number): [number, number] => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
	P[1] = mid(5, 6);
	P[4] = mid(3, 6);
	P[2] = mid(3, 5);
	P[7] = [cx, cy];
	const r0 = R / 2; // incircle through the midpoints

	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Fano plane' }, wideHost(fig.body, 640));
	const lineG = el('g', {}, svg);
	const lineEls = new Map<string, SVGElement>();
	const arrowHead = (x: number, y: number, dx: number, dy: number, g: SVGElement): void => {
		const l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
		el('path', { d: `M${x + 7 * ux},${y + 7 * uy} L${x - 5 * ux - 5 * uy},${y - 5 * uy + 5 * ux} L${x - 5 * ux + 5 * uy},${y - 5 * uy - 5 * ux} z`, fill: ink.muted }, g);
	};
	for (const line of FANO) {
		const key = line.join(',');
		const g = el('g', {}, lineG);
		const onCircle = line.every((p) => [1, 2, 4].includes(p));
		if (onCircle) {
			el('circle', { cx, cy, r: r0, fill: 'none', stroke: '#3a3a4c', 'stroke-width': 2 }, g);
			// Orientation: is a → b → c counterclockwise (in screen terms) around the centre?
			const ang = (p: number): number => Math.atan2(-(P[p][1] - cy), P[p][0] - cx);
			const [a, b] = line;
			const d = ((ang(b) - ang(a)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
			const ccw = d < Math.PI;
			for (const p of line) {
				const t = ang(p) + (ccw ? 1 : -1) * (Math.PI / 3);
				arrowHead(cx + r0 * Math.cos(t), cy - r0 * Math.sin(t), (ccw ? -1 : 1) * Math.sin(t), (ccw ? -1 : 1) * Math.cos(t), g);
			}
		} else {
			// Geometric order: the end points are the two farthest apart
			const pairs: [number, number][] = [[line[0], line[1]], [line[1], line[2]], [line[0], line[2]]];
			const dist = (a: number, b: number): number => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
			const [s, e] = pairs.sort((u, v) => dist(v[0], v[1]) - dist(u[0], u[1]))[0];
			const m = line.find((p) => p !== s && p !== e)!;
			el('line', { x1: P[s][0], y1: P[s][1], x2: P[e][0], y2: P[e][1], stroke: '#3a3a4c', 'stroke-width': 2 }, g);
			// The cycle s → m → e follows the line's order iff unitMul(s, m) lands on e with sign +
			const forward = unitMul(s, m)[0] === 1;
			const [from, to] = forward ? [s, e] : [e, s];
			const dx = P[to][0] - P[from][0], dy = P[to][1] - P[from][1];
			for (const f of [0.27, 0.73]) arrowHead(P[from][0] + f * dx, P[from][1] + f * dy, dx, dy, g);
		}
		lineEls.set(key, g);
	}
	let picked: number[] = [];
	const dots = new Map<number, SVGCircleElement>();
	for (let p = 1; p <= 7; p++) {
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `e${p}`, style: 'cursor:pointer' }, svg);
		dots.set(p, el('circle', { cx: P[p][0], cy: P[p][1], r: 19, fill: '#171720', stroke: ink.muted, 'stroke-width': 2 }, g));
		text(g, P[p][0], P[p][1] + 5, `e${SUB[p]}`, { 'font-size': 15, 'text-anchor': 'middle', fill: ink.text, 'pointer-events': 'none' });
		g.addEventListener('click', () => pick(p));
		g.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && pick(p));
	}

	// Right side: the result and the derivation dimensions
	const RX = 620;
	const res = el('g', {}, svg);
	const dO = derivationDimension(7, unitMul), dH = derivationDimension(3, quatUnit);
	text(svg, RX, 330, 'derivations, D(xy) = D(x)y + xD(y), exact rank:', { 'font-size': 13, fill: ink.muted });
	text(svg, RX, 356, `ℍ: dimension ${dH}  = so(3), rotations of Im ℍ`, { 'font-size': 14, fill: ink.text });
	text(svg, RX, 380, `𝕆: dimension ${dO} = g₂, inside so(7) of dimension 21`, { 'font-size': 14, fill: ink.gold });

	const u = (i: number): string => `e${SUB[i]}`;
	const term = ([s, k]: [number, number]): string => `${s < 0 ? '−' : ''}${k ? u(k) : '1'}`;
	function show(): void {
		res.replaceChildren();
		dots.forEach((c, p) => {
			const k = picked.indexOf(p);
			c.setAttribute('stroke', k >= 0 ? [ink.gold, ink.green, ink.blue][k] : ink.muted);
			c.setAttribute('fill', k >= 0 ? '#22222e' : '#171720');
		});
		lineEls.forEach((g) => g.setAttribute('opacity', '1'));
		const lines: [string, string][] = [];
		if (picked.length >= 2) {
			const [a, b] = picked;
			const ab = unitMul(a, b), ba = unitMul(b, a);
			const line = FANO.find((l) => l.includes(a) && l.includes(b))!;
			lineEls.forEach((g, key) => g.setAttribute('opacity', key === line.join(',') ? '1' : '0.3'));
			lines.push([`${u(a)} · ${u(b)} = ${term(ab)}`, ink.gold], [`${u(b)} · ${u(a)} = ${term(ba)}`, ink.muted]);
			if (picked.length === 3) {
				const c = picked[2];
				const left = unitMul(ab[1], c), right = unitMul(a, unitMul(b, c)[1]);
				const L: [number, number] = [ab[0] * left[0], left[1]];
				const Rr: [number, number] = [unitMul(b, c)[0] * right[0], right[1]];
				const onLine = line.includes(c);
				lines.push([`(${u(a)}${u(b)})${u(c)} = ${term(L)}`, ink.green], [`${u(a)}(${u(b)}${u(c)}) = ${term(Rr)}`, ink.blue]);
				lines.push([onLine ? 'same line: a copy of ℍ, associative' : L[0] === -Rr[0] && L[1] === Rr[1] ? 'off the line: the two differ by a sign' : '', onLine ? ink.muted : ink.red]);
			} else lines.push(['pick a third point to test associativity', ink.muted]);
		} else lines.push([picked.length ? 'pick a second point' : 'pick two points to multiply', ink.muted]);
		lines.forEach(([s, c], k) => text(res, RX, 90 + k * 34, s, { 'font-size': k < 2 ? 22 : 17, fill: c }));
	}
	function pick(p: number): void {
		if (picked.includes(p) || picked.length === 3) picked = [];
		picked.push(p);
		show();
	}
	button(fig.controls, 'Clear', () => {
		picked = [];
		show();
	});
	const out = readout(fig.controls);
	out.textContent = `7 lines × 6 ordered pairs = 42 products e_a e_b (a ≠ b), each ±e_c; e_a² = −1. The 343 × 49 system for D has rank ${49 - dO}, so 49 − ${49 - dO} = ${dO} free parameters.`;
	picked = [1, 2, 3];
	show();
}
