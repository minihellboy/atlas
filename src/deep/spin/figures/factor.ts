import { button, readout } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { col, CONJ, det, factorSO4, leftMat, matDiff, matMul, qconj, qneg, qunit, randomOrthogonal, rotationAngles, so4, trace, qangle } from '../math';
import { deg, fmt, matHtml, quatStr, resHtml } from './util';

// Figure 3: the derivation of Spin(4) = S³ × S³ run on a random orthogonal
// 4 × 4 matrix: p = A(1), B = p̄A fixes 1, B = rot(r), (q_L, q_R) = (p r, r).
// A reflection fails at the third step, and is repaired by conjugation.
export function factorFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Factoring a rotation of ℝ⁴ into two quaternions',
		`The argument of this section, applied to a random orthogonal matrix ${tex`A`} (Haar-distributed, from Gram–Schmidt on Gaussian entries). Step 1 reads off ${tex`p = A(1)`}. Step 2 multiplies by ${tex`\bar p`} on the left, which fixes ${tex`1`}, so the lower 3 × 3 block is an orthogonal map of ${tex`\operatorname{Im}\mathbb{H}`}. If its determinant is ${tex`+1`} it is a rotation, which by Section 1 is ${tex`v \mapsto r v \bar r`} for a unit quaternion ${tex`r`} found from the block. Then ${tex`A(v) = p\,r\,v\,\bar r`}, so ${tex`q_L = pr`} and ${tex`q_R = r`}. The residual compares the rebuilt matrix with ${tex`A`} entry by entry. Switch to a reflection (${tex`\det A = -1`}) and Step 3 fails, because the block has determinant ${tex`-1`} and is not ${tex`v \mapsto r v \bar r`} for any ${tex`r`}. Composing with conjugation ${tex`v \mapsto \bar v`} first repairs it: every reflection of ${tex`\mathbb{R}^4`} is ${tex`v \mapsto q_L \bar v \bar q_R`}.`,
	);
	const out = document.createElement('div');
	out.className = 'spin-steps';
	fig.body.appendChild(out);
	let seed = 4;
	let reflect = false;

	function draw(): void {
		const A = randomOrthogonal(4, seed, reflect ? -1 : 1);
		const p = qunit(col(A, 0));
		const B = matMul(leftMat(qconj(p)), A);
		const B3 = B.slice(1).map((r) => r.slice(1));
		const d3 = det(B3);
		const f = factorSO4(A);
		const M = so4(f.qL, f.qR);
		const rebuilt = reflect ? matMul(M, CONJ) : M;
		const [al, be] = rotationAngles(f.qL, f.qR);
		const step = (n: string, title: string, inner: string): string => `<div class="spin-step"><div class="spin-step-head"><b>${n}</b> ${title}</div>${inner}</div>`;
		const parts = [
			step('0', `A, det A = ${fmt(det(A), 6)}`, matHtml(A, { d: 3, heat: true })),
			step('1', 'p = A(1), the first column', `<p class="m">p = ${quatStr(p)}<br>|p| = ${fmt(Math.hypot(...p), 12)}</p>`),
			step('2', 'B = p̄ A fixes 1', `${matHtml(B, { d: 3, heat: true })}<p class="m">det of the 3 × 3 block = <b class="${d3 > 0 ? 'ok' : 'bad'}">${fmt(d3, 6)}</b></p>`),
			reflect
				? step('3', 'the block is a reflection: no r exists', `<p class="m bad">det = −1, while every v ↦ r v r̄ has det +1.</p><p class="m">Repair: factor A ∘ conj instead, which has det +1.</p><p class="m">r = ${quatStr(f.r)}</p>`)
				: step('3', 'the block is v ↦ r v r̄', `<p class="m">r = ${quatStr(f.r)}<br>rotation of Im ℍ by 2θ = ${deg(2 * qangle(f.r))}</p>`),
			step('4', reflect ? 'A(v) = q_L v̄ q̄_R' : 'A(v) = q_L v q̄_R', `<p class="m">q<sub>L</sub> = p r = ${quatStr(f.qL)}<br>q<sub>R</sub> = r = ${quatStr(f.qR)}</p>${matHtml(rebuilt, { d: 3, heat: true })}<p class="m">max |A − rebuilt| = ${resHtml(matDiff(A, rebuilt))}</p>`),
		];
		const flip = matDiff(A, reflect ? matMul(so4(qneg(f.qL), qneg(f.qR)), CONJ) : so4(qneg(f.qL), qneg(f.qR)));
		const half = matDiff(A, reflect ? matMul(so4(qneg(f.qL), f.qR), CONJ) : so4(qneg(f.qL), f.qR));
		const angles = reflect
			? ''
			: `<p>Rotation angles θ<sub>L</sub> ± θ<sub>R</sub> = ${deg(al)}, ${deg(be)}. Check: tr A = ${fmt(trace(A), 6)}, 2 cos α + 2 cos β = ${fmt(2 * Math.cos(al) + 2 * Math.cos(be), 6)}.</p>`;
		out.innerHTML = `<div class="spin-step-row">${parts.join('<span class="spin-arrow">→</span>')}</div>
			<div class="spin-readout"><p>The kernel: (−q<sub>L</sub>, −q<sub>R</sub>) gives the same matrix, max error ${resHtml(flip)}; flipping one sign only, (−q<sub>L</sub>, q<sub>R</sub>), gives −A, error <b class="bad">${fmt(half, 3)}</b>. So each rotation has exactly two preimages in S³ × S³.</p>${angles}</div>`;
	}

	button(fig.controls, 'New random A', () => {
		seed = (seed * 48271) % 2147483647;
		draw();
	});
	const refl = button(fig.controls, 'Reflection (det −1)', (b) => {
		reflect = !reflect;
		b.classList.toggle('on', reflect);
		draw();
	});
	refl.setAttribute('aria-pressed', 'false');
	readout(fig.controls).textContent = 'Each click draws a new Haar-random matrix and runs the four steps; nothing is precomputed.';
	draw();
}
