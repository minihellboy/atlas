import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, slider } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { DIAM2, extraPoint, farDist, g24, nearDist, partition, qcmpInt, qmul, qnum, qs, qscale, rat, T_STAR, type QS } from '../math';

const W = 640, H = 400;
const L = 60, R = 620, T = 20, B = 340;
const TMAX = 1.6, Y0 = 60, Y1 = 320;

// Figure 9: the one new point. p = t·z_b sits at squared distance
// 78t² + 90 + 12t from the 240 vertices of C not adjacent to b and
// 78t² + 90 − 36t from the 80 adjacent ones. Only t = (√222 − 1)/13 makes
// the far distance exactly the diameter 192.
export function extraFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 9',
		'The 321st point: one irrational scale factor',
		`Take a vertex ${tex`b \in B_1`} and project ${tex`x_b`} into the 63-dimensional space: ${tex`z_b = x_b - \tfrac1{32}S_1`}, which has ${tex`\|z_b\|^2 = 78`} and the same inner products with ${tex`C`} as ${tex`x_b`} (18 with the 80 neighbours of ${tex`b`} in ${tex`C`}, ${tex`-6`} with the other 240). The new point is ${tex`p = t\,z_b`}. Red: its squared distance to the 240 non-neighbours, ${tex`78t^2 + 90 + 12t`}; green: to the 80 neighbours, ${tex`78t^2 + 90 - 36t`}; grey: the diameter 192 of ${tex`C`}. If ${tex`p`} is too close it has no diameter partner and joins any of the 64 cliques: 64 pieces. If it is too far it alone carries the new diameter: 2 pieces (${tex`\{p\}`} and the rest). Only at ${tex`t^* = (\sqrt{222} - 1)/13`}, where the red curve meets 192, does ${tex`p`} behave like ${tex`b`}: it is at the diameter from exactly the non-neighbours of ${tex`b`}, every smaller-diameter piece containing it is a clique together with ${tex`b`}, and 65 pieces are needed. No rational ${tex`t`} works; the comparisons in the readout are exact, in ${tex`\mathbb{Q}(\sqrt{222})`}.`,
	);
	const g = g24();
	const P = partition(g);
	const E = extraPoint(g, P);
	fig.body.classList.add('borsuk-chart');
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Distances from the new point' }, fig.body);
	const xOf = (t: number): number => L + (t / TMAX) * (R - L);
	const yOf = (d: number): number => B - ((d - Y0) / (Y1 - Y0)) * (B - T);
	for (const d of [90, 144, 192, 250, 300]) {
		el('line', { x1: L, x2: R, y1: yOf(d), y2: yOf(d), stroke: d === 192 ? '#8a8a9a' : '#24242e', 'stroke-width': d === 192 ? 2 : 1, 'stroke-dasharray': d === 144 ? '4 4' : '' }, svg);
		text(svg, L - 8, yOf(d) + 4, String(d), { 'font-size': 14, 'text-anchor': 'end', fill: ink.muted });
	}
	text(svg, L + 8, yOf(192) - 7, 'diameter of C: 192', { 'font-size': 14, fill: '#8a8a9a' });
	text(svg, L + 8, yOf(144) - 7, 'edges of C: 144', { 'font-size': 14, fill: ink.muted });
	for (const t of [0, 0.4, 0.8, 1.2, 1.6]) text(svg, xOf(t), B + 20, t.toFixed(1), { 'font-size': 14, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, (L + R) / 2, B + 44, 't', { 'font-size': 15, 'text-anchor': 'middle', fill: ink.muted });
	const curve = (f: (t: number) => number): string => {
		let d = '';
		for (let i = 0; i <= 160; i++) {
			const t = (TMAX * i) / 160;
			d += `${i ? 'L' : 'M'}${xOf(t).toFixed(1)} ${yOf(f(t)).toFixed(1)}`;
		}
		return d;
	};
	el('path', { d: curve((t) => 78 * t * t + 90 + 12 * t), fill: 'none', stroke: ink.red, 'stroke-width': 2.2 }, svg);
	el('path', { d: curve((t) => 78 * t * t + 90 - 36 * t), fill: 'none', stroke: ink.green, 'stroke-width': 2.2 }, svg);
	const ts = qnum(T_STAR);
	el('line', { x1: xOf(ts), x2: xOf(ts), y1: T, y2: B, stroke: ink.gold, 'stroke-dasharray': '3 4' }, svg);
	text(svg, xOf(ts) + 6, T + 14, 't* ≈ 1.0692', { 'font-size': 14, fill: ink.gold });
	const cursor = el('line', { y1: T, y2: B, stroke: '#ffffff', 'stroke-width': 1.2 }, svg);
	const dotFar = el('circle', { r: 5, fill: ink.red, stroke: '#ffffff' }, svg);
	const dotNear = el('circle', { r: 5, fill: ink.green, stroke: '#ffffff' }, svg);
	const zone = text(svg, L + 10, T + 16, '', { 'font-size': 15, fill: ink.text });

	const out = readout(fig.controls);
	let exact = true;
	let tNum = 1069; // thousandths, when not exact

	function paint(): void {
		const t: QS = exact ? T_STAR : qs(rat(tNum, 1000));
		const tv = qnum(t);
		const far = farDist(t), near = nearDist(t);
		const cf = qcmpInt(far, DIAM2), cn = qcmpInt(near, DIAM2);
		cursor.setAttribute('x1', String(xOf(tv)));
		cursor.setAttribute('x2', String(xOf(tv)));
		dotFar.setAttribute('cx', String(xOf(tv)));
		dotFar.setAttribute('cy', String(yOf(qnum(far))));
		dotNear.setAttribute('cx', String(xOf(tv)));
		dotNear.setAttribute('cy', String(yOf(qnum(near))));
		const norm = qscale(qmul(t, t), rat(78));
		let verdict: string;
		if (cf < 0) verdict = 'p is closer than 192 to every point: it can join any of the 64 cliques → exactly 64 pieces, no counterexample';
		else if (cf > 0) verdict = `p alone realises the new diameter ${qnum(far).toFixed(2)}: {p} and the other 320 points → 2 pieces`;
		else verdict = `p is at distance exactly 192 from the ${320 - E.neighboursInC} non-neighbours of b and closer to its ${E.neighboursInC} neighbours: pieces of smaller diameter have ≤ 5 points → ≥ ⌈321/5⌉ = 65 pieces; the 64 cliques plus {p} give exactly 65`;
		zone.textContent = cf < 0 ? 'too close: 64 pieces' : cf > 0 ? 'too far: 2 pieces' : 'exactly at the diameter: 65 pieces';
		zone.setAttribute('fill', cf === 0 ? ink.gold : ink.text);
		out.innerHTML = `t = ${exact ? '(√222 − 1)/13' : `${tNum}/1000`} · far² = ${exact ? '78t² + 90 + 12t = 192 exactly' : `${qnum(far).toFixed(3)} ${cf < 0 ? '<' : '>'} 192`} · near² = ${qnum(near).toFixed(3)} ${cn < 0 ? '< 192' : '≥ 192'} · ‖p‖² = 78t² = ${qnum(norm).toFixed(3)} (vs 90 for the x_c)<br><span class="${cf === 0 ? 'ok' : ''}">${verdict}</span>`;
	}

	const s = slider(fig.controls, 't', { min: 0, max: 1600, step: 1, value: tNum, format: (v) => (v / 1000).toFixed(3) }, (v) => {
		exact = false;
		tNum = v;
		paint();
	});
	button(fig.controls, 't = t*', () => {
		exact = true;
		s.value = String(Math.round(ts * 1000));
		(s.nextElementSibling as HTMLOutputElement).textContent = 't*';
		paint();
	});
	(s.nextElementSibling as HTMLOutputElement).textContent = 't*';
	const facts = readout(fig.controls);
	facts.textContent = `checked from the graph: x_c ⟂ S₁, S₂, S₃ for all 320 c ${E.cPerp ? '✓' : '✗'} · z_b ⟂ S₁, S₂, S₃ ${E.zPerp ? '✓' : '✗'} · ‖z_b‖² = ${Number(E.zNorm.n) / Number(E.zNorm.d)} · z_b·x_c ∈ {${[...E.zDots].join(', ')}}`;
	paint();
}
