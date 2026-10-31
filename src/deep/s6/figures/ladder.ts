import { button, readout } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cdReport } from '../math';

// Figure 1: the Cayley–Dickson ladder ℝ → ℂ → ℍ → 𝕆 → 𝕊, with each property
// tested on random integer triples in exact arithmetic
export function ladderFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Doubling ℝ four times: what each step costs',
		`Each algebra is pairs of the one before, multiplied by ${tex`(a, b)(c, d) = (ac - \bar d b,\ da + b\bar c)`}. Every cell tests one law on random integer vectors ${tex`x, y, z`} with entries in ${tex`\{-3, \dots, 3\}`}, all in exact integer arithmetic, and reports how many of the trials violate it. Commutativity goes at ${tex`\mathbb{H}`}, associativity at ${tex`\mathbb{O}`}, and at the sedenions ${tex`\mathbb{S}`} both alternativity and the norm identity ${tex`|xy| = |x||y|`} go too, along with division: there are nonzero ${tex`x, y`} with ${tex`xy = 0`}. Hurwitz (1898): ${tex`\mathbb{R}, \mathbb{C}, \mathbb{H}, \mathbb{O}`} are the only normed division algebras.`,
	);
	const table = document.createElement('div');
	table.className = 'study-table s6-ladder';
	fig.body.appendChild(table);
	const out = readout(fig.controls);
	let seed = 7;
	const LAWS: [string, string, keyof ReturnType<typeof cdReport>][] = [
		['xy = yx', 'commutative', 'commutative'],
		['(xy)z = x(yz)', 'associative', 'associative'],
		['x(xy) = (xx)y', 'alternative', 'alternative'],
		['|xy|² = |x|²|y|²', 'normed', 'composition'],
	];
	function run(): void {
		const reports = [0, 1, 2, 3, 4].map((k) => cdReport(k, 300, seed));
		const cell = (fails: number, trials: number): string =>
			fails === 0 ? `<td class="ok">✓ 0 / ${trials}</td>` : `<td class="bad">✗ ${fails} / ${trials}</td>`;
		table.innerHTML = `<table><thead><tr><th>algebra</th><th>dim</th>${LAWS.map(([f, n]) => `<th>${n}<br><small>${f}</small></th>`).join('')}</tr></thead><tbody>${reports
			.map((r) => `<tr><th>${r.name}</th><td>${r.dim}</td>${LAWS.map(([, , k]) => cell(r[k] as number, r.trials)).join('')}</tr>`)
			.join('')}</tbody></table>`;
		const [x, y] = reports[4].zeroDivisor!;
		const sub = (i: number): string => String(i).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join('');
		const name = (v: number[]): string =>
			v.flatMap((t, i) => (t ? [`${t > 0 ? '+' : '−'} e${sub(i)}`] : [])).join(' ').replace(/^\+ /, '');
		out.textContent = `sedenion zero divisor, found by search: (${name(x)}) · (${name(y)}) = 0, although both factors have norm √2  ·  seed ${seed}`;
	}
	button(fig.controls, 'New random trials', () => {
		seed = (seed * 7919 + 13) % 100003;
		run();
	});
	run();
}
