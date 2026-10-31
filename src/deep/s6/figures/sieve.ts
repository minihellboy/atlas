import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { sphereSieve } from '../math';

// Figure 3: which spheres can carry an almost complex structure
export function sieveFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Only two spheres can be almost complex',
		`Three tests, applied to ${tex`S^n`} for ${tex`n \le 16`}. <b>Even:</b> ${tex`J`} makes each tangent space a complex vector space. <b>Integrality:</b> an almost complex structure makes ${tex`TS^{2k}`} a complex vector bundle, whose top Chern class is the Euler class, ${tex`c_k[S^{2k}] = \chi(S^{2k}) = 2`}; but by Bott's integrality theorem the top Chern class of any complex bundle on ${tex`S^{2k}`} is divisible by ${tex`(k-1)!`}, which kills ${tex`k \ge 4`} (Borel and Serre reached the same conclusion in 1953 with Steenrod powers). <b>Dimension 4:</b> an almost complex 4-manifold has ${tex`c_1^2 = 2\chi + 3\sigma`}; on ${tex`S^4`}, ${tex`c_1 = 0`} because ${tex`H^2(S^4) = 0`}, yet ${tex`2\chi + 3\sigma = 4`} (Ehresmann, Hopf).`,
	);
	fig.controls.style.display = 'none';
	const rows = sphereSieve(16);
	const fact = (m: number): number => (m <= 1 ? 1 : m * fact(m - 1));
	const t = document.createElement('div');
	t.className = 'study-table s6-sieve';
	const mark = (ok: boolean, label = ''): string => `<td class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'} ${label}</td>`;
	t.innerHTML = `<table><thead><tr><th>sphere</th>${rows.map((r) => `<th class="${r.survives ? 'win' : ''}">S${String(r.n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}</th>`).join('')}</tr></thead><tbody>
		<tr><th>even dimension</th>${rows.map((r) => mark(r.even)).join('')}</tr>
		<tr><th>(k−1)! divides 2</th>${rows.map((r) => (r.even ? mark(r.divisible, `${fact(r.n / 2 - 1)}`) : '<td></td>')).join('')}</tr>
		<tr><th>c₁² = 2χ + 3σ</th>${rows.map((r) => (r.n === 4 ? mark(false, '0 ≠ 4') : '<td></td>')).join('')}</tr>
		<tr><th>almost complex</th>${rows.map((r) => `<td class="${r.survives ? 'ok win' : 'dim'}">${r.survives ? (r.n === 2 ? 'ℍ: yes' : '𝕆: yes') : '–'}</td>`).join('')}</tr>
	</tbody></table>`;
	fig.body.appendChild(t);
}
