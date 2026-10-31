import { readout } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { primeFactors, route, type Route } from '../math';

const LAST = 122;

export const ROUTES: { key: Route; color: string; label: string; who: string }[] = [
	{ key: 4, color: '#5fd3a6', label: '4 | n', who: 'Fermat’s descent (figure 1); in Mathlib' },
	{ key: 3, color: '#6fb3f2', label: '3 | n', who: 'Euler (1770); in Mathlib' },
	{ key: 5, color: '#b48cf2', label: '5 | n', who: 'Dirichlet and Legendre (1825); the Lean proof uses a descent in ℤ[(1+√5)/2]' },
	{ key: 7, color: '#e09ad0', label: '7, 11 or 13 | n', who: 'Kummer’s theorem for regular primes (1847); in Lean via flt-regular' },
	{ key: 'frey', color: '#f2c14e', label: 'only primes ≥ 17', who: 'the Frey curve, Ribet and Wiles (this page, sections 4–6)' },
];
const colorOf = (r: Route): string => ROUTES.find((x) => x.key === (r === 11 || r === 13 ? 7 : r))!.color;

// Figure 2: every exponent n ≥ 3 is a multiple of 4 or of an odd prime, and
// a solution for n is a solution for that divisor
export function exponentsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Every exponent reduces to 4 or an odd prime',
		`If ${tex`a^n + b^n = c^n`} and ${tex`d \mid n`}, then ${tex`(a^{n/d})^d + (b^{n/d})^d = (c^{n/d})^d`}. Every ${tex`n \ge 3`} is divisible by 4 or by an odd prime, so it is enough to prove the theorem for ${tex`n = 4`} and for odd primes ${tex`p`}. Each cell is coloured by the case that disposes of it, in the order the 2026 Lean proof checks them: first 4, then 3, 5, 7, 11, 13, and only an exponent with no such divisor goes to the Frey curve. Gold cells are the exponents classical methods never covered in general. Choose a cell for its factorisation.`,
	);
	const legend = document.createElement('div');
	legend.className = 'flt-legend';
	legend.innerHTML = ROUTES.map((r) => `<span><i style="background:${r.color}"></i>${r.label}</span>`).join('');
	fig.body.appendChild(legend);
	const cells = document.createElement('div');
	cells.className = 'flt-cells';
	fig.body.appendChild(cells);
	const out = readout(fig.controls);
	const buttons: HTMLButtonElement[] = [];
	const show = (n: number): void => {
		const { route: r, d } = route(n);
		const fs = primeFactors(n);
		let k = n, parts: string[] = [];
		for (const p of fs) {
			let e = 0;
			while (k % p === 0) {
				k /= p;
				e++;
			}
			parts.push(e > 1 ? `${p}^${e}` : String(p));
		}
		const info = ROUTES.find((x) => x.key === (r === 11 || r === 13 ? 7 : r))!;
		out.textContent = `n = ${n} = ${parts.join('·')}. A solution for n gives one for d = ${d}: ${info.who}.`;
		buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 3 === n)));
	};
	for (let n = 3; n <= LAST; n++) {
		const b = document.createElement('button');
		b.textContent = String(n);
		b.style.setProperty('--c', colorOf(route(n).route));
		b.addEventListener('click', () => show(n));
		b.addEventListener('mouseenter', () => show(n));
		cells.appendChild(b);
		buttons.push(b);
	}
	const counts = ROUTES.map((r) => {
		let c = 0;
		for (let n = 3; n <= LAST; n++) if (colorOf(route(n).route) === r.color) c++;
		return c;
	});
	const tally = document.createElement('p');
	tally.className = 'study-note';
	tally.textContent = `Of the ${LAST - 2} exponents shown: ${ROUTES.map((r, i) => `${counts[i]} by ${r.label}`).join(', ')}.`;
	fig.body.appendChild(tally);
	show(34);
}
