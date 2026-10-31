import { el } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { renderTex, tex } from '../../../tex';
import { addForms, del, delbar, formOf, formTex, isZero, randomForm, types, type Form, type OpStats, type Term } from '../forms';
import { arrow, drawDiamond, DH, DW, exists, mark } from './diamond';

// Figure 6: polynomial forms on ℂⁿ with Gaussian-integer coefficients (BigInt),
// placed on the (p, q) diamond. ∂ and ∂̄ are applied exactly, and ∂̄∂̄ω is
// shown to vanish by cancellation of the terms it generates.

const term = (c: [number, number], a: number[], b: number[], I: number, J: number): Term => ({ c: [BigInt(c[0]), BigInt(c[1])], a, b, I, J });
const zeros = (n: number): number[] => new Array<number>(n).fill(0);
const unitVec = (n: number, k: number, e = 1): number[] => zeros(n).map((_, i) => (i === k ? e : 0));
const all = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

const PRESETS: [string, (n: number) => Form][] = [
	['z₁ z̄₁ z̄₂², a function (z₁ z̄₁³ on ℂ¹)', (n) => formOf(n, [term([1, 0], unitVec(n, 0), zeros(n).map((_, k) => (k === 0 ? 1 : 0) + (k === Math.min(1, n - 1) ? 2 : 0)), 0, 0)])],
	['|z|², a function', (n) => formOf(n, all(n).map((k) => term([1, 0], unitVec(n, k), unitVec(n, k), 0, 0)))],
	['Σ z_k dz̄_k = ∂̄|z|²', (n) => formOf(n, all(n).map((k) => term([1, 0], unitVec(n, k), zeros(n), 0, 1 << k)))],
	['z̄₁² z_n dz̄_n', (n) => formOf(n, [term([1, 0], unitVec(n, n - 1), unitVec(n, 0, 2), 0, 1 << (n - 1))])],
	['i Σ dz_k ∧ dz̄_k (twice the Kähler form)', (n) => formOf(n, all(n).map((k) => term([0, 1], zeros(n), zeros(n), 1 << k, 1 << k)))],
	['z₁ z̄₁ dz₁ (a (1,0)-form)', (n) => formOf(n, [term([1, 0], unitVec(n, 0), unitVec(n, 0), 1, 0)])],
];

export function dolbeaultFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'Forms on ℂⁿ, sorted by type: ∂̄∂̄ω = 0 by cancellation',
		`Each cell of the diamond is a space ${tex`\Lambda^{p,q}`} of forms with ${tex`p`} factors ${tex`dz`} and ${tex`q`} factors ${tex`d\bar z`}; the number in it is its complex dimension ${tex`\binom{n}{p}\binom{n}{q}`}, and row ${tex`k`} adds up to ${tex`\binom{2n}{k}`}, the dimension of all ${tex`k`}-forms. The chosen form ${tex`\omega`} (gold) has polynomial coefficients in ${tex`z, \bar z`} with Gaussian-integer coefficients, and everything is computed exactly in BigInt. ${tex`\partial`} moves it one step down-left (blue) and ${tex`\bar\partial`} one step down-right (green), and nothing else is possible on ${tex`\mathbb{C}^n`}: ${tex`d = \partial + \bar\partial`}. Applying ${tex`\bar\partial`} twice generates terms ${tex`\frac{\partial^2 f}{\partial\bar z_j\partial\bar z_k}\,d\bar z_j\wedge d\bar z_k`}, and they cancel in pairs, because the second derivative is symmetric in ${tex`j, k`} and the wedge is antisymmetric. Click any cell for a random form of that type.`,
	);
	fig.body.classList.add('s6-cf');
	const svg = el('svg', { viewBox: `0 0 ${DW} ${DH}`, role: 'img', 'aria-label': 'The (p, q) diamond of forms on ℂⁿ' }, fig.body);
	const panel = document.createElement('div');
	panel.className = 's6-cf-out';
	fig.body.appendChild(panel);
	const out = readout(fig.controls);

	let n = 3;
	let preset = 0;
	let omega: Form = PRESETS[0][1](n);
	let label = PRESETS[0][0];
	let seed = 11;

	const line = (_: string, value: string, color: string, note = ''): string =>
		`<p><span class="s6-cf-dot" style="color:${color}">●</span> ${value}${note ? ` <span class="s6-cf-note">${note}</span>` : ''}</p>`;
	const typeTex = (f: Form): string => (isZero(f) ? '' : types(f).map(([p, q]) => renderTex(`\\Lambda^{${p},${q}}`)).join(', '));
	const count = (s: OpStats): string => `${s.generated} term${s.generated === 1 ? '' : 's'} generated, all cancel`;

	function draw(): void {
		const pq = types(omega);
		const [p, q] = pq.length === 1 ? pq[0] : [-1, -1];
		const D = drawDiamond(svg, 's6cf', n, (pp, qq) => {
			seed = (seed * 7919 + 13) % 100003;
			omega = randomForm(n, pp, qq, seed, n === 1 ? 2 : 3);
			label = `random (${pp},${qq})-form`;
			draw();
		});
		const dO = del(omega), bO = delbar(omega);
		const sBB: OpStats = { generated: 0 }, sDD: OpStats = { generated: 0 }, sMix: OpStats = { generated: 0 };
		const bb = delbar(bO, sBB);
		const dd = del(dO, sDD);
		const mix = addForms(del(bO, sMix), delbar(dO, sMix));
		if (p >= 0) {
			mark(D, p, q, ink.gold, '#2a2412');
			if (exists(n, p + 1, q)) {
				mark(D, p + 1, q, ink.blue, '#142231');
				arrow(D, [p, q], [p + 1, q], 'blue', { label: '∂' });
			}
			if (exists(n, p, q + 1)) {
				mark(D, p, q + 1, ink.green, '#152b25');
				arrow(D, [p, q], [p, q + 1], 'green', { label: '∂̄' });
				if (exists(n, p, q + 2)) {
					mark(D, p, q + 2, ink.red, '#2b1715');
					arrow(D, [p, q + 1], [p, q + 2], 'red', { label: '∂̄ → 0', dashed: true });
				}
			}
		}
		const rows = [
			line('ω', `${renderTex(`\\omega = ${formTex(omega)}`)}`, ink.gold, typeTex(omega)),
			line('∂ω', renderTex(`\\partial\\omega = ${formTex(dO)}`), ink.blue, typeTex(dO)),
			line('∂̄ω', renderTex(`\\bar\\partial\\omega = ${formTex(bO)}`), ink.green, typeTex(bO)),
			line('∂̄∂̄ω', renderTex(`\\bar\\partial\\bar\\partial\\omega = ${formTex(bb)}`), isZero(bb) ? ink.green : ink.red, sBB.generated ? count(sBB) : q + 2 > n ? `no room: ${renderTex(`q + 2 > n`)}` : 'nothing to cancel'),
			line('∂∂ω', renderTex(`\\partial\\partial\\omega = ${formTex(dd)}`), isZero(dd) ? ink.green : ink.red, sDD.generated ? count(sDD) : ''),
			line('∂∂̄+∂̄∂', renderTex(`(\\partial\\bar\\partial + \\bar\\partial\\partial)\\,\\omega = ${formTex(mix)}`), isZero(mix) ? ink.green : ink.red, sMix.generated ? count(sMix) : ''),
		];
		panel.innerHTML = `<p class="s6-cf-head">${label} on ${renderTex(`\\mathbb{C}^{${n}}`)}</p>${rows.join('')}`;
		const ok = isZero(bb) && isZero(dd) && isZero(mix);
		out.textContent = `${ok ? '✓' : '✗'} ∂̄² = 0, ∂² = 0, ∂∂̄ + ∂̄∂ = 0 exactly (${sBB.generated + sDD.generated + sMix.generated} generated terms cancelled), so d² = (∂ + ∂̄)² = 0 and the Dolbeault complex exists`;
	}

	select(fig.controls, 'n', ['ℂ³', 'ℂ²', 'ℂ¹'], (i) => {
		n = 3 - i;
		omega = PRESETS[preset][1](n);
		label = PRESETS[preset][0];
		draw();
	});
	const pick = select(fig.controls, 'Form', PRESETS.map((x) => x[0]), (i) => {
		preset = i;
		omega = PRESETS[i][1](n);
		label = PRESETS[i][0];
		draw();
	});
	button(fig.controls, 'Random form', () => {
		seed = (seed * 7919 + 13) % 100003;
		const p = seed % (n + 1), q = Math.floor(seed / 7) % (n + 1);
		omega = randomForm(n, p, q, seed, n === 1 ? 2 : 3);
		label = `random (${p},${q})-form`;
		pick.selectedIndex = -1;
		draw();
	});
	draw();
}
