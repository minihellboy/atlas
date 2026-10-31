import { el, text, view } from '../../../overview/thumbs/svg';
import { slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { coeffsFromForm, expm, expPair, formFromCoeffs, formNorm2, hodge, hodgeMatrix, intRank, matAdd, matDiff, eye, norm, PAIR_NAMES, pfaffian, quaternionicForms, so4, splitForm, type Vec } from '../math';
import { fmt, matHtml, quatStr, resHtml } from './util';

// Figure 4: Λ²ℝ⁴ = Λ²₊ ⊕ Λ²₋. A 2-form, equivalently a generator of rotations,
// is split by the Hodge star; the halves are left multiplication by an
// imaginary quaternion a and right multiplication by b, and the rotation it
// generates turns by |a| + |b| and |a| − |b|.
export function twoFormsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Splitting a 2-form with the Hodge star',
		`A 2-form ${tex`\omega = \sum_{i<j} \Omega_{ij}\, e_i \wedge e_j`} on ${tex`\mathbb{R}^4`} is the same data as an antisymmetric matrix ${tex`\Omega`}, the generator of the rotations ${tex`e^{t\Omega}`}. Set its six coefficients with the sliders. The Hodge star, computed here from the Levi-Civita symbol, splits ${tex`\Omega`} into a self-dual half ${tex`\Omega_+ = \tfrac12(\Omega + {\star}\Omega)`} and an anti-self-dual half ${tex`\Omega_-`}. The readout checks that ${tex`\Omega_+`} is left multiplication ${tex`v \mapsto a v`} by an imaginary quaternion ${tex`a`} and that ${tex`\Omega_-`} is ${tex`v \mapsto -v b`}. The two arrows show ${tex`a`} and ${tex`b`} in ${tex`\operatorname{Im}\mathbb{H} = \mathbb{R}^3`}. So ${tex`e^{\Omega}`} is ${tex`v \mapsto e^{a} v e^{-b}`}, and its two rotation angles are ${tex`|a| + |b|`} and ${tex`|a| - |b|`}. A single plane such as ${tex`e_0 \wedge e_1`} has equal halves: that is the condition ${tex`\omega \wedge \omega = 0`}. The preset ${tex`dx \wedge d\bar x`} and ${tex`d\bar x \wedge dx`} are the quaternion-valued forms behind the instanton (their ${tex`\mathbf{i}`}-components). Each lies entirely in one half.`,
	);
	fig.body.classList.add('study-grid');
	const left = panel(fig.body, 'Ω, its dual and its two halves');
	const right = panel(fig.body, 'The halves as quaternions a and b');
	const mats = document.createElement('div');
	mats.className = 'spin-mats';
	left.appendChild(mats);
	const svg = el('svg', { viewBox: '0 0 460 250', role: 'img', 'aria-label': 'self-dual and anti-self-dual parts as arrows' }, right);
	const out = document.createElement('div');
	out.className = 'spin-readout';
	right.appendChild(out);

	const H = hodgeMatrix();
	const plusDim = 6 - intRank(matAdd(H, eye(6), -1));
	const minusDim = 6 - intRank(matAdd(H, eye(6)));
	const hodgeNote = document.createElement('div');
	hodgeNote.className = 'spin-hodge';
	hodgeNote.innerHTML = `${matHtml(H, { d: 0, label: '∗ on e₀₁, e₀₂, e₀₃, e₂₃, e₃₁, e₁₂' })}<p class="m">∗² = 1: ${resHtml(matDiff(H.map((r) => H[0].map((_, j) => r.reduce((s, x, k) => s + x * H[k][j], 0))), eye(6)))}<br>eigenvalue +1: dimension ${plusDim}<br>eigenvalue −1: dimension ${minusDim}<br>(exact ranks)</p>`;
	left.appendChild(hodgeNote);

	const forms = quaternionicForms();
	const PRESETS: [string, Vec][] = [
		['generic', [0.9, -0.3, 0.5, 0.2, 0.6, -0.4]],
		['e₀ ∧ e₁: one plane', [1, 0, 0, 0, 0, 0]],
		['e₀₁ + e₂₃: self-dual', [1, 0, 0, 1, 0, 0]],
		['e₀₁ − e₂₃: anti-self-dual', [1, 0, 0, -1, 0, 0]],
		['e₀₁ + 0.4 e₂₃: double', [1, 0, 0, 0.4, 0, 0]],
		['dx ∧ dx̄, i-part (÷2)', coeffsFromForm(forms.dxdxbar[0]).map((x) => x / 2)],
		['dx̄ ∧ dx, i-part (÷2)', coeffsFromForm(forms.dxbardx[0]).map((x) => x / 2)],
	];
	let c: Vec = PRESETS[0][1].slice();

	const cx = [115, 345], cy = 128, R = 92;
	const P = (v: Vec, o: number[]): number[] => view(v[0], v[2], v[1], 0.6, 0.35, o);
	[0, 1].forEach((k) => {
		el('circle', { cx: cx[k], cy, r: R, fill: '#14141c', stroke: '#2c2c3a' }, svg);
		for (const e of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
			const p = P(e, [0, 0, 0]);
			el('line', { x1: cx[k], y1: cy, x2: cx[k] + R * 0.95 * p[0], y2: cy - R * 0.95 * p[1], stroke: '#2f2f3d' }, svg);
			text(svg, cx[k] + R * 1.02 * p[0] - 3, cy - R * 1.02 * p[1] + 4, ['i', 'j', 'k'][e.indexOf(1)], { 'font-size': 14, fill: ink.muted });
		}
		text(svg, cx[k], 18, k ? 'Λ²₋: Ω₋ = −R_b' : 'Λ²₊: Ω₊ = L_a', { 'font-size': 16, 'text-anchor': 'middle', fill: k ? ink.blue : ink.gold });
	});
	const dyn = el('g', {}, svg); // above the discs

	function arrow(k: number, v: Vec, color: string, scale: number): void {
		const p = P(v.map((x) => x * scale), [0, 0, 0]);
		const x1 = cx[k] + R * p[0], y1 = cy - R * p[1];
		el('line', { x1: cx[k], y1: cy, x2: x1, y2: y1, stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, dyn);
		el('circle', { cx: x1, cy: y1, r: 5, fill: color }, dyn);
	}

	function draw(): void {
		const O = formFromCoeffs(c);
		const S = hodge(O);
		const sp = splitForm(O);
		mats.innerHTML = [
			matHtml(O, { label: 'Ω', heat: true }),
			matHtml(S, { label: '∗Ω', heat: true }),
			matHtml(sp.plus, { label: 'Ω₊ = (Ω + ∗Ω)/2', heat: true }),
			matHtml(sp.minus, { label: 'Ω₋ = (Ω − ∗Ω)/2', heat: true }),
		].join('');
		const a = sp.a.slice(1), b = sp.b.slice(1);
		const la = norm(a), lb = norm(b);
		const scale = 1 / Math.max(1, la, lb);
		dyn.replaceChildren();
		if (la > 1e-12) arrow(0, a, ink.gold, scale);
		if (lb > 1e-12) arrow(1, b, ink.blue, scale);
		text(dyn, cx[0], cy + R + 22, `|a| = ${fmt(la)}`, { 'font-size': 16, 'text-anchor': 'middle', fill: ink.text });
		text(dyn, cx[1], cy + R + 22, `|b| = ${fmt(lb)}`, { 'font-size': 16, 'text-anchor': 'middle', fill: ink.text });
		const [ea, eb] = expPair(sp.a, sp.b);
		const expErr = matDiff(expm(O), so4(ea, eb));
		const wedge = 2 * pfaffian(O);
		const simple = Math.abs(la - lb) < 1e-9;
		const kind = la < 1e-12 && lb < 1e-12 ? 'zero' : lb < 1e-12 ? 'purely self-dual: e^Ω is left isoclinic' : la < 1e-12 ? 'purely anti-self-dual: e^Ω is right isoclinic' : simple ? 'simple: a single plane, ω ∧ ω = 0' : 'a double rotation';
		out.innerHTML = `
			<p>a = ${quatStr(sp.a)}, &nbsp;Ω₊ − L<sub>a</sub>: ${resHtml(sp.residualL)}</p>
			<p>b = ${quatStr(sp.b)}, &nbsp;Ω₋ + R<sub>b</sub>: ${resHtml(sp.residualR)}</p>
			<p>e<sup>Ω</sup> vs v ↦ e<sup>a</sup> v e<sup>−b</sup>: ${resHtml(expErr)}</p>
			<p>angles of e<sup>Ω</sup>: |a| + |b| = ${fmt(la + lb)}, |a| − |b| = ${fmt(la - lb)} rad</p>
			<p>ω ∧ ω = 2 Pf(Ω) vol = ${fmt(wedge)} vol<br>|ω₊|² − |ω₋|² = ${fmt(formNorm2(sp.plus) - formNorm2(sp.minus))}, 2(|a|² − |b|²) = ${fmt(2 * (la * la - lb * lb))}</p>
			<p><b>${kind}</b></p>`;
	}

	const inputs: HTMLInputElement[] = [];
	select(fig.controls, 'Preset', PRESETS.map(([s]) => s), (i) => {
		c = PRESETS[i][1].slice();
		inputs.forEach((inp, k) => {
			inp.value = String(c[k]);
			inp.nextElementSibling!.textContent = fmt(c[k], 2);
		});
		draw();
	});
	PAIR_NAMES.forEach((name, k) => {
		inputs.push(slider(fig.controls, name, { min: -1.5, max: 1.5, step: 0.01, value: c[k], format: (v) => fmt(v, 2) }, (v) => {
			c[k] = v;
			draw();
		}));
	});
	draw();
}
