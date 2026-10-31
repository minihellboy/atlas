import { el, text } from '../../../overview/thumbs/svg';
import { ink } from '../../study';
import { bidegreeDim } from '../forms';

// The (p, q) diamond shared by figures 6 and 8. Row k = p + q runs top to
// bottom and Λ^{p,q} sits at horizontal offset q − p, so d, which raises the
// degree by one, points from a row into the next: μ three steps left, ∂ one
// left, ∂̄ one right, μ̄ three right.

export const DW = 520, DH = 470;

export interface Diamond {
	n: number;
	at: (p: number, q: number) => [number, number];
	cell: (p: number, q: number) => SVGRectElement | undefined;
	cw: number;
	ch: number;
	layer: SVGGElement; // drawn above the cells, for arrows and marks
	id: string;
}

export function drawDiamond(svg: SVGSVGElement, id: string, n: number, onPick?: (p: number, q: number) => void): Diamond {
	svg.replaceChildren();
	const rows = 2 * n + 1;
	const dy = Math.min(84, (DH - 70) / (rows - 1 || 1));
	const dx = Math.min(100, (DW - 120) / (2 * n || 1));
	const cw = Math.min(96, 1.5 * dx), ch = Math.min(34, 0.48 * dy);
	const at = (p: number, q: number): [number, number] => [DW / 2 + (q - p) * dx, 36 + (p + q) * dy];
	const cells = new Map<string, SVGRectElement>();
	el('defs', {}, svg).innerHTML = ['gold', 'green', 'blue', 'red', 'muted'].map((c) =>
		`<marker id="${id}-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${ink[c as keyof typeof ink]}"/></marker>`).join('');
	text(svg, 14, 20, 'k = p + q', { 'font-size': 13, fill: ink.muted });
	for (let k = 0; k < rows; k++) text(svg, 14, 36 + k * dy + 4, String(k), { 'font-size': 13, fill: ink.muted });
	text(svg, 14, DH - 12, `dim = C(${n},p)·C(${n},q)`, { 'font-size': 12, fill: ink.muted });
	for (let p = 0; p <= n; p++)
		for (let q = 0; q <= n; q++) {
			const [x, y] = at(p, q);
			const g = el('g', onPick ? { tabindex: 0, role: 'button', 'aria-label': `bidegree ${p}, ${q}`, style: 'cursor:pointer' } : {}, svg);
			const r = el('rect', { x: x - cw / 2, y: y - ch / 2, width: cw, height: ch, rx: 6, fill: '#171720', stroke: '#3a3a4a', 'stroke-width': 1.4 }, g);
			text(g, x - cw / 2 + 8, y + 4, `${p},${q}`, { 'font-size': 13, fill: ink.muted, 'pointer-events': 'none' });
			text(g, x + cw / 2 - 9, y + 5.5, String(bidegreeDim(n, p, q)), { 'font-size': 18, 'text-anchor': 'end', fill: ink.text, 'pointer-events': 'none' });
			cells.set(`${p},${q}`, r);
			if (onPick) {
				g.addEventListener('click', () => onPick(p, q));
				g.addEventListener('keydown', (e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						onPick(p, q);
					}
				});
			}
		}
	const layer = el('g', { 'pointer-events': 'none' }, svg);
	return { n, at, cell: (p, q) => cells.get(`${p},${q}`), cw, ch, layer, id };
}

export const exists = (n: number, p: number, q: number): boolean => p >= 0 && q >= 0 && p <= n && q <= n;

// An arrow between two cells, ending at the target's edge; bend > 0 curves it
export function arrow(D: Diamond, from: [number, number], to: [number, number], color: keyof typeof ink, opts: { dashed?: boolean; bend?: number; label?: string; width?: number } = {}): void {
	const [x1, y1] = D.at(...from), [x2, y2] = D.at(...to);
	const sx = x1 + Math.sign(x2 - x1) * Math.min(D.cw / 2 - 6, Math.abs(x2 - x1) / 2) * 0.6;
	const a: [number, number] = [sx, y1 + D.ch / 2];
	const b: [number, number] = [x2 - Math.sign(x2 - x1) * Math.min(D.cw / 2 - 6, Math.abs(x2 - x1) / 2) * 0.4, y2 - D.ch / 2 - 2];
	const bend = opts.bend ?? 0;
	const mx = (a[0] + b[0]) / 2 + bend * (b[1] - a[1]), my = (a[1] + b[1]) / 2 - bend * (b[0] - a[0]);
	el('path', {
		d: `M${a[0].toFixed(1)},${a[1].toFixed(1)}Q${mx.toFixed(1)},${my.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`,
		fill: 'none', stroke: ink[color], 'stroke-width': opts.width ?? 2.2, 'stroke-dasharray': opts.dashed ? '5 4' : 'none', 'marker-end': `url(#${D.id}-${color})`, opacity: opts.dashed ? 0.6 : 1,
	}, D.layer);
	if (opts.label) {
		const lx = 0.25 * a[0] + 0.5 * mx + 0.25 * b[0], ly = 0.25 * a[1] + 0.5 * my + 0.25 * b[1];
		const len = opts.label.replace(/\u0304/g, '').length;
		el('rect', { x: lx - 5 - 4.6 * len, y: ly - 11, width: 10 + 9.2 * len, height: 19, rx: 4, fill: '#0e0e14', opacity: 0.92 }, D.layer);
		overlined(text(D.layer, lx, ly + 4, '', { 'font-size': 15, 'text-anchor': 'middle', fill: ink[color], 'font-family': 'Georgia, serif' }), opts.label);
	}
}

// Monospace fonts draw a combining macron badly; put each barred letter
// (∂̄, μ̄) in a tspan with an overline instead
export function overlined(node: SVGTextElement, label: string): SVGTextElement {
	node.textContent = '';
	for (const m of label.matchAll(/(.)(\u0304?)/gu)) {
		const t = el('tspan', m[2] ? { 'text-decoration': 'overline' } : {}, node);
		t.textContent = m[1];
	}
	return node;
}

export function mark(D: Diamond, p: number, q: number, color: string, fill: string): void {
	const r = D.cell(p, q);
	if (!r) return;
	r.setAttribute('stroke', color);
	r.setAttribute('stroke-width', '2.6');
	r.setAttribute('fill', fill);
}
