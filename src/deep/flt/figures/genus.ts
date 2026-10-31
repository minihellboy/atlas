import { readout } from '../../figure';
import { panel, studyFigure } from '../../study';
import { renderTex, tex } from '../../../tex';
import { genus, NEWFORMS, primeFactors } from '../math';

const COLORS = ['#5fd3a6', '#f2c14e', '#6fb3f2', '#8a7cf0', '#b48cf2', '#d08ad8', '#e07aa8', '#f07a6e'];
const colorOf = (g: number): string => COLORS[Math.min(g, COLORS.length - 1)];

// Figure 5: the genus of X₀(N) = dim S₂(Γ₀(N)) for N ≤ 100, from the index,
// the elliptic points and the cusps. Level 2 has genus 0, so no cusp form
// of weight 2 and level 2 exists, and the Frey curve has nowhere to go.
export function genusFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Weight-2 cusp forms of level N: there are none at level 2',
		`The weight-2 cusp forms on ${tex`\Gamma_0(N)`} are the holomorphic differentials on the modular curve ${tex`X_0(N)`}, so their dimension is its genus. The genus comes from the covering ${tex`X_0(N) \to X(1)`} by Riemann–Hurwitz: ${tex`g = 1 + \mu/12 - \nu_2/4 - \nu_3/3 - \nu_\infty/2`}, with ${tex`\mu`} the index of ${tex`\Gamma_0(N)`}, ${tex`\nu_2`} and ${tex`\nu_3`} the elliptic points of order 2 and 3, and ${tex`\nu_\infty`} the cusps. Each cell is one level, coloured by genus; the fifteen green cells have no cusp forms at all. Choose a level for the computation. Level 11 has genus 1, and its one form is the η-product of figure 4. Level 2 has genus 0, and that is where Ribet's theorem sends the Frey curve.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Genus of X₀(N), N ≤ 100');
	const right = panel(grid, 'The computation');
	const cells = document.createElement('div');
	cells.className = 'flt-cells flt-cells10';
	left.appendChild(cells);
	const legend = document.createElement('div');
	legend.className = 'flt-legend';
	legend.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map((g) => `<span><i style="background:${colorOf(g)}"></i>${g === 7 ? 'g ≥ 7' : `g = ${g}`}</span>`).join('');
	left.appendChild(legend);
	const calc = document.createElement('div');
	calc.className = 'flt-calc';
	right.appendChild(calc);
	const out = readout(fig.controls);

	const rows = Array.from({ length: 100 }, (_, i) => genus(i + 1));
	const buttons = rows.map((r) => {
		const b = document.createElement('button');
		b.textContent = String(r.N);
		b.style.setProperty('--c', colorOf(r.g));
		b.title = `N = ${r.N}: genus ${r.g}`;
		b.addEventListener('click', () => show(r.N));
		cells.appendChild(b);
		return b;
	});

	function show(N: number): void {
		const r = rows[N - 1];
		buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === N)));
		const ps = primeFactors(N);
		const muTex = N === 1 ? '1' : `${N}${ps.map((p) => `\\left(1 + \\tfrac1{${p}}\\right)`).join('')} = ${r.mu}`;
		const divisors = Array.from({ length: N }, (_, i) => i + 1).filter((d) => N % d === 0);
		const form = NEWFORMS.find((f) => f.level === N);
		calc.innerHTML = `
			<p><span class="flt-k">index</span>${renderTex(`\\mu = ${muTex}`)}</p>
			<p><span class="flt-k">order 2</span>${renderTex(`\\nu_2 = ${r.nu2}`)} <small>solutions of x² + 1 ≡ 0 (mod ${N})${N % 4 === 0 ? '; 0 since 4 | N' : ''}</small></p>
			<p><span class="flt-k">order 3</span>${renderTex(`\\nu_3 = ${r.nu3}`)} <small>solutions of x² + x + 1 ≡ 0 (mod ${N})${N % 9 === 0 ? '; 0 since 9 | N' : ''}</small></p>
			<p><span class="flt-k">cusps</span>${renderTex(`\\nu_\\infty = \\textstyle\\sum_{d \\mid N} \\varphi(\\gcd(d, N/d)) = ${r.cusps}`)} <small>${divisors.length} divisors</small></p>
			<p class="flt-big">${renderTex(`g = 1 + \\frac{${r.mu}}{12} - \\frac{${r.nu2}}{4} - \\frac{${r.nu3}}{3} - \\frac{${r.cusps}}{2} = ${r.g}`)}</p>
			<p>${r.g === 0 ? `<b class="ok">S₂(Γ₀(${N})) = 0.</b> ${N === 2 ? 'A Frey curve would need a newform here. There is none: contradiction.' : 'No weight-2 cusp form, so (by the modularity theorem) no elliptic curve over ℚ has conductor ' + N + '.'}` : `dim S₂(Γ₀(${N})) = ${r.g}.${form ? ` It contains the η-product ${renderTex(form.etaTex)}, the form of curve ${form.label} in figure 4.` : ''}`}</p>`;
		out.textContent = `N = ${N}: 12g = 12 + μ − 3ν₂ − 4ν₃ − 6ν∞ = 12 + ${r.mu} − ${3 * r.nu2} − ${4 * r.nu3} − ${6 * r.cusps} = ${r.twelveG}.`;
	}

	const table = document.createElement('details');
	table.className = 'proof-detail flt-genus-table';
	table.innerHTML = `<summary>The full table, N = 1 to 100</summary><div class="study-table"><table class="flt-table"><thead><tr><th>N</th><th>μ</th><th>ν₂</th><th>ν₃</th><th>ν∞</th><th>g</th></tr></thead><tbody>${rows
		.map((r) => `<tr><td>${r.N}</td><td>${r.mu}</td><td>${r.nu2}</td><td>${r.nu3}</td><td>${r.cusps}</td><td style="color:${colorOf(r.g)}">${r.g}</td></tr>`)
		.join('')}</tbody></table></div>`;
	fig.body.appendChild(table);
	show(2);
}
