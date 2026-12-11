import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { slider } from '../../figure';
import { panel, select, studyFigure } from '../../study';
import { crouzeixPalencia, numericalRadius, type CMat, type CPReport, type Poly } from '../math';
import { C, chartAxes, label, legend, line, num, sci, svgIn, whenNear } from './common';
import { PAIRS } from './cp';

const TERMS = 9;

// Figure 8: the quantities in Lorist and Schwenninger's Lemma 1, computed for
// T = f(A) through the double-layer representation: m_n = Re⟨E_n Tⁿx, x⟩ with
// E_n = α(fⁿ)(A), the telescoping terms κm_n − m_{n+1}, the error vector u, and
// the region of (κ, ‖u‖²) that inequalities (3) and (4) leave open.
export function lsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'Lorist and Schwenninger’s lemma, evaluated',
		`The same pairs and domains as Figure 7. With ${tex`T = f(A)`}, ${tex`\kappa = \|T\|`} and ${tex`x`} a unit vector with ${tex`T^*Tx = \kappa^2 x`}, the operators ${tex`E_n = 2\Phi(f^n)^* - T^{*n}`} are computed as the Cauchy transforms ${tex`\alpha(f^n)(A)`} by quadrature on ${tex`\partial\Omega`}. Left: ${tex`m_n = \mathrm{Re}\langle E_n T^n x, x\rangle`} (gold) and the differences ${tex`\kappa m_n - m_{n+1}`} (green), which the lemma bounds below by ${tex`-\|u\|^2/(\kappa(\kappa-1))`} when ${tex`\kappa > 1`} (red). Right: for the computed ${tex`m_1`}, the shaded set of ${tex`(\kappa, \|u\|^2)`} allowed by inequality (3), ${tex`\kappa m_1 \ge -\|u\|^2/(\kappa-1)^2`}, and inequality (4), ${tex`\|u\|^2 \le 2\kappa^2 - \kappa m_1 - \kappa^3`}. Whatever the sign of ${tex`m_1`}, the set ends at ${tex`\kappa = 2`} or before; the dot is the computed pair. Outlines show the same set for ${tex`m_1 = -1, -0.3, 0, 0.5`}. When ${tex`m_1 \ge 0`} inequality (4) alone gives ${tex`\kappa \le 1 + \sqrt{1 - m_1}`}; the pair with ${tex`m_1 < 0`} is one where (3), the new ingredient, is needed.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'mₙ and the telescoping terms');
	const right = panel(grid, 'what (3) and (4) allow');
	const W = 480, H = 360;
	const svgL = svgIn(left, W, H, 'The sequence m_n and the telescoping differences');
	const svgR = svgIn(right, W, H, 'Region allowed by the two inequalities');
	const table = document.createElement('div');
	table.className = 'cz-table';
	fig.body.appendChild(table);

	let pi = 3;
	let A: CMat = PAIRS[pi].a();
	let P: Poly = PAIRS[pi].p();
	let s = -1.3;
	let r: CPReport;

	function compute(): void {
		const scale = Math.max(numericalRadius(A, 120), 0.2);
		r = crouzeixPalencia(A, P, 10 ** s * scale, TERMS, 0.015 * scale);
		draw();
	}

	function draw(): void {
		const k = r.kappa, ms = r.m;
		const d = ms.slice(0, TERMS - 1).map((v, i) => k * v - ms[i + 1]);
		const lb = k > 1 ? -r.u2 / (k * (k - 1)) : NaN;
		// left
		svgL.replaceChildren();
		const vals = [...ms, ...d, 0];
		let lo = Math.min(...vals), hi = Math.max(...vals);
		if (Number.isFinite(lb) && lb > lo - Math.max(0.5, hi - lo)) lo = Math.min(lo, lb);
		const pad = Math.max(0.05, 0.12 * (hi - lo));
		lo -= pad;
		hi += pad;
		const step = niceStep((hi - lo) / 5);
		const yt: number[] = [];
		for (let y = Math.ceil(lo / step) * step; y <= hi; y += step) yt.push(Number(y.toFixed(10)));
		const ch = chartAxes(svgL, { l: 56, t: 26, w: W - 76, h: H - 70 }, [0.4, TERMS + 0.6], [lo, hi], {
			xticks: Array.from({ length: TERMS }, (_, i) => i + 1),
			yticks: yt,
			xlabel: 'n',
		});
		line(ch, [[0.4, 0], [TERMS + 0.6, 0]], { stroke: C.muted });
		if (Number.isFinite(lb) && lb >= lo) line(ch, [[0.4, lb], [TERMS + 0.6, lb]], { stroke: C.red, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
		ms.forEach((v, i) => {
			const x = ch.X(i + 1) - 7;
			el('rect', { x: x - 5, y: Math.min(ch.Y(0), ch.Y(v)), width: 9, height: Math.max(1, Math.abs(ch.Y(v) - ch.Y(0))), fill: C.gold }, ch.g);
		});
		d.forEach((v, i) => {
			const x = ch.X(i + 1) + 3;
			el('rect', { x, y: Math.min(ch.Y(0), ch.Y(v)), width: 9, height: Math.max(1, Math.abs(ch.Y(v) - ch.Y(0))), fill: C.green }, ch.g);
		});
		legend(svgL, 150, 48, [
			['mₙ = Re⟨Eₙ Tⁿx, x⟩', C.gold],
			['κ mₙ − mₙ₊₁', C.green],
			...(Number.isFinite(lb) ? ([[`−‖u‖²/(κ(κ−1))${lb < lo ? ` = ${num(lb, 3)}, below the chart` : ''}`, C.red, '6 4']] as [string, string, string][]) : []),
		]);
		if (!Number.isFinite(lb)) label(svgL, ch.box.l + 8, ch.box.t + ch.box.h - 10, 'κ ≤ 1: nothing to prove for this pair', 11.5, C.muted);
		// right
		svgR.replaceChildren();
		const m1 = ms[0];
		const kmax = 2.6;
		const region = (m: number): { k: number; lo: number; hi: number }[] => {
			const out: { k: number; lo: number; hi: number }[] = [];
			for (let i = 0; i <= 400; i++) {
				const kk = 1 + 1e-6 + ((kmax - 1) * i) / 400;
				const up = 2 * kk * kk - kk * m - kk ** 3;
				const low = Math.max(0, -kk * m * (kk - 1) ** 2);
				if (up >= low) out.push({ k: kk, lo: low, hi: up });
			}
			return out;
		};
		const regs = [-1, -0.3, 0, 0.5].map(region);
		const mine = region(m1);
		let ymax = Math.max(r.u2, ...mine.map((q) => q.hi), ...regs.flat().map((q) => q.hi)) * 1.1;
		ymax = Math.max(ymax, 0.5);
		const st = niceStep(ymax / 4);
		const yt2: number[] = [];
		for (let y = 0; y <= ymax; y += st) yt2.push(Number(y.toFixed(10)));
		const c2 = chartAxes(svgR, { l: 56, t: 26, w: W - 76, h: H - 70 }, [0.8, kmax], [0, ymax], {
			xticks: [1, 1.5, 2, 2.5],
			yticks: yt2,
			xlabel: 'κ = ‖f(A)‖',
			ylabel: '‖u‖²',
		});
		for (const g of regs) {
			if (!g.length) continue;
			const dd = g.map((q, i) => `${i ? 'L' : 'M'}${c2.X(q.k).toFixed(1)},${c2.Y(q.hi).toFixed(1)}`).join('') + g.slice().reverse().map((q) => `L${c2.X(q.k).toFixed(1)},${c2.Y(q.lo).toFixed(1)}`).join('') + 'Z';
			el('path', { d: dd, fill: 'none', stroke: C.muted, 'stroke-opacity': 0.5 }, c2.g);
		}
		if (mine.length) {
			const dd = mine.map((q, i) => `${i ? 'L' : 'M'}${c2.X(q.k).toFixed(1)},${c2.Y(q.hi).toFixed(1)}`).join('') + mine.slice().reverse().map((q) => `L${c2.X(q.k).toFixed(1)},${c2.Y(q.lo).toFixed(1)}`).join('') + 'Z';
			el('path', { d: dd, fill: 'rgba(95, 211, 166, 0.22)', stroke: C.green, 'stroke-width': 1.6 }, c2.g);
		}
		line(c2, [[2, 0], [2, ymax]], { stroke: C.red, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
		line(c2, [[1 + Math.SQRT2, 0], [1 + Math.SQRT2, ymax]], { stroke: C.violet, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' });
		label(c2.g, c2.X(2) + 4, c2.box.t + 12, 'κ = 2', 11, C.red);
		label(c2.g, c2.X(1 + Math.SQRT2) + 4, c2.box.t + 12, '1 + √2', 11, C.violet);
		if (k > 0.8) el('circle', { cx: c2.X(Math.min(k, kmax)), cy: c2.Y(Math.min(r.u2, ymax)), r: 5, fill: '#fff', stroke: C.green, 'stroke-width': 2 }, c2.g);
		label(c2.g, c2.box.l + 8, c2.box.t + c2.box.h - 10, `shaded: m₁ = ${num(m1, 4)}`, 11.5, C.green);
		// table
		const ok = (b: boolean): string => `<span class="${b ? 'cz-ok' : 'cz-bad'}">${b ? '✓' : '✗'}</span>`;
		const rows: [string, string, string][] = [
			['κ = ‖f(A)‖', num(k, 6), ''],
			['m₁ = Re⟨(f·α(f))(A)x, x⟩', num(m1, 6), m1 < 0 ? '<span class="cz-bad">negative</span>' : ''],
			['‖u‖² (computed as an integral over ∂Ω)', num(r.u2, 6), ''],
			['(4): 2κ² − κm₁ − κ³', num(r.upper4, 6), ok(r.u2 <= r.upper4 + 1e-6)],
			['(3): κm₁ ≥ −‖u‖²/(κ−1)²', k > 1 ? `${num(r.telescope, 4)} ≥ ${num(-r.u2 / (k - 1) ** 2, 4)}` : 'κ ≤ 1', k > 1 ? ok(r.telescope >= -r.u2 / (k - 1) ** 2 - 1e-6) : ''],
			['Remark 2(i): 1 + √(1 − m₁)', m1 <= 1 ? num(r.remarkBound, 6) : '—', m1 <= 1 ? ok(k <= r.remarkBound + 1e-6) : ''],
			['smallest κmₙ − mₙ₊₁', Math.min(...d).toFixed(5), Number.isFinite(lb) ? ok(Math.min(...d) >= lb - 1e-6) : ''],
		];
		table.innerHTML = `<p class="study-note">${PAIRS[pi].name}; δ = ${sci(10 ** s * Math.max(numericalRadius(A, 60), 0.2), 2)}, ${r.contour.x.length} boundary points.</p><table><tbody>${rows.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>`;
	}

	const niceStep = (raw: number): number => {
		const e = 10 ** Math.floor(Math.log10(raw));
		const m = raw / e;
		return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
	};

	const sel = select(fig.controls, 'pair', PAIRS.slice(0, -1).map((p) => p.name), (i) => {
		pi = i;
		A = PAIRS[i].a();
		P = PAIRS[i].p();
		compute();
	});
	sel.selectedIndex = pi;
	slider(fig.controls, 'δ / μ(A)', { min: -2.5, max: 0, step: 0.1, value: s, format: (v) => sci(10 ** v, 1) }, (v) => {
		s = v;
		compute();
	});
	whenNear(fig.root, compute);
}
