import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { beigelTarui, hExpansion, mod, parityCount, polyEval, type ParitySystem } from '../algebra';
import { rng } from '../sat';
import { C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 440;

function randomSystem(n: number, eqs: number, seed: number): ParitySystem {
	const r = rng(seed);
	return {
		n,
		eqs: Array.from({ length: eqs }, () =>
			Array.from({ length: 2 + Math.floor(r() * 3) }, () => {
				const vs = new Set<number>();
				const d = 1 + Math.floor(r() * 3);
				while (vs.size < d) vs.add(Math.floor(r() * n));
				return [...vs].sort((a, b) => a - b);
			}),
		),
	};
}

export function parityFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 8',
		'Parity tests as integer polynomials: the Beigel–Tarui lift, run exactly',
		`Left: ${tex`p_\ell(Y) = (1 - Y)^\ell \sum_{j<\ell} \binom{\ell+j-1}{j} Y^j`} is ${tex`\equiv 1 \bmod 2^\ell`} at every even integer and ${tex`\equiv 0`} at every odd one (§5.1, Lemma 5.1), computed here with exact big integers; below, its expansion ${tex`\sum e_j(Y)\cdot h(Y)^j`} in powers of ${tex`h = Y(Y - 1)`}, which is even at every integer. Right: a random system of equations over ${tex`\F_2`}. For each of the ${tex`2^n`} assignments the integer ${tex`L_i = \text{number of monomials equal to } 1`} goes into ${tex`p_\ell`}, the factors are multiplied keeping fewer than ${tex`\ell`} copies of ${tex`h`} in total (a term with ${tex`\ell`} copies is divisible by ${tex`2^\ell`}), and the result is reduced ${tex`\bmod 2^\ell`} with ${tex`\ell = n + 1`}. The sum is exactly the number of common zeros, while the product's degree stays linear in ${tex`n`}.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const g = el('g', {}, svg);
	let l = 4, seed = 2;
	const n = 8, eqs = 7;

	function update(): void {
		g.replaceChildren();
		// --- Left: residues of p_ℓ(y)
		const p = beigelTarui(l), M = 1n << BigInt(l);
		label(g, 30, 34, `p_ℓ with ℓ = ${l}: degree ${p.length - 1}, residues mod 2^ℓ = ${M}`, 13, C.text, serif);
		const cw = 30;
		for (let y = -4; y <= 11; y++) {
			const x = 30 + (y + 4) * cw;
			const v = mod(polyEval(p, BigInt(y)), M);
			el('rect', { x, y: 52, width: cw - 3, height: 28, rx: 3, fill: v === 1n ? C.green : v === 0n ? '#2a2a36' : C.red, 'fill-opacity': v === 1n ? 0.75 : 1 }, g);
			label(g, x + (cw - 3) / 2, 71, String(v), 12, v === 1n ? '#0b0b0f' : C.text, { 'text-anchor': 'middle' });
			label(g, x + (cw - 3) / 2, 96, String(y), 10, C.dim, { 'text-anchor': 'middle' });
		}
		label(g, 30, 116, 'y →  (green: p_ℓ(y) ≡ 1, dark: ≡ 0; even y are the passing tests)', 10, C.dim);
		const raw = polyEval(p, 6n).toString();
		label(g, 30, 140, `e.g. p_${l}(6) = ${raw.length > 34 ? raw.slice(0, 32) + '…' : raw}`, 11, C.muted);
		const e = hExpansion(p);
		label(g, 30, 172, 'h-expansion: p_ℓ = Σ_j (a_j + b_j·Y)·h(Y)^j', 12, C.text, serif);
		e.slice(0, 6).forEach(([a, b], j) => label(g, 30, 194 + j * 19, `j = ${j}:  a = ${a},  b = ${b}`, 11, C.muted));
		if (e.length > 6) label(g, 30, 194 + 6 * 19, `… ${e.length - 6} more (one per j < ℓ)`, 11, C.dim);

		// --- Right: a random system and its exact count
		const sys = randomSystem(n, eqs, seed);
		const X = 560;
		label(g, X, 34, `${eqs} equations over F₂ in x₀ … x₇`, 13, C.text, serif);
		sys.eqs.forEach((eq, i) => {
			const s = eq.map((mono) => mono.map((v) => `x${v}`).join('')).join(' + ');
			label(g, X, 58 + i * 19, `${s} = 0`, 11, C.muted);
		});
		const L = n + 1;
		const out = parityCount(sys, L);
		const vals = out.perX.map(Number);
		const y0 = 58 + eqs * 19 + 18;
		// 256 assignments as a 32 × 8 strip
		const cs = 15;
		vals.forEach((v, x) => {
			el('rect', { x: X + (x % 32) * cs, y: y0 + Math.floor(x / 32) * cs, width: cs - 2, height: cs - 2, fill: v === 1 ? C.green : v === 0 ? '#22222c' : C.red }, g);
		});
		const yb = y0 + 8 * cs + 22;
		const ok = Number(out.truncated) === out.direct && vals.every((v) => v === 0 || v === 1);
		label(g, X, yb, `per-assignment value mod 2^${L}: only 0 and 1 occur (${vals.filter((v) => v === 1).length} ones)`, 11, C.muted);
		label(g, X, yb + 22, `Σ mod 2^${L} = ${out.truncated}   ·   direct count of common zeros = ${out.direct}`, 13, ok ? C.green : C.red, serif);
		label(g, X, yb + 44, `degree: full product ≤ k·m·(2ℓ−1) = ${3 * eqs * (2 * L - 1)}, truncated ≤ k(m + 2(ℓ−1)) = ${3 * (eqs + 2 * (L - 1))}`, 11, C.muted);
	}

	slider(fig.controls, 'ℓ', { min: 1, max: 10, step: 1, value: l }, (v) => {
		l = v;
		update();
	});
	button(fig.controls, 'New system', () => {
		seed++;
		update();
	});
	spacer(fig.controls);
	readout(fig.controls).textContent = 'exact BigInt arithmetic';
	update();
}
