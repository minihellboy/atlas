import { slider } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { degree, multiples, onSurface, show } from '../surface';

// Figure 11: the multiples nP of the generating section, in exact arithmetic
// over ℚ(t), with the intersection numbers that give the linearisation of
// the translation by 6P exactly one zero.
export function sectionsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 11',
		'The section P and its multiples, computed exactly',
		`${tex`P = (0,\ \sqrt2\,t^2(t-1))`} is a point of the curve over ${tex`\mathbb{Q}(\sqrt2)(t)`}, that is, a section of ${tex`S \to \mathbb{P}^1`}. Each row adds ${tex`P`} once more with the chord-and-tangent formulas, in exact rational-function arithmetic, and reads off three things: how often ${tex`nP`} meets the zero section ${tex`O`} (half the degree of the denominator of ${tex`x`}, plus a term at ${tex`t = \infty`}); and whether it passes through the singular point of the Weierstrass fibre over ${tex`t = 0`} and over ${tex`t = 1`}, which means it meets a component of the Kodaira fibre away from ${tex`O`}. Shioda's height formula ${tex`\langle Q, Q\rangle = 2 + 2\,(Q\cdot O) - \tfrac43[\mathrm{IV}^*] - \tfrac12[\mathrm{III}]`} must then return ${tex`n^2\langle P, P\rangle = n^2/6`}. The last column confirms it. Only multiples of 6 stay on the identity component of both fibres, which is why the construction translates by ${tex`6P`}.`,
	);
	const table = document.createElement('div');
	table.className = 'study-table s6-data';
	fig.body.appendChild(table);
	const note = document.createElement('p');
	note.className = 's6-note';
	fig.body.appendChild(note);

	// nine rows cost a few hundred milliseconds; compute once, on the first request for more than the default
	let all = multiples(7);
	let valid = all.every((r) => onSurface(r.point));
	function draw(count: number): void {
		if (count > all.length) {
			all = multiples(9);
			valid = all.every((r) => onSurface(r.point));
		}
		const rows = all.slice(0, count);
		const mark = (off: boolean): string => (off ? '<td class="bad">off O</td>' : '<td class="ok">identity</td>');
		table.innerHTML = `<table><thead><tr><th>n</th><th>x(nP)</th><th>degrees</th><th>(nP · O)</th><th>over t = 0</th><th>over t = 1</th><th>6·height</th><th>n²</th></tr></thead><tbody>${rows
			.map((r) => {
				const x = r.point!.x;
				const terms = r.n <= 4 ? Infinity : 2;
				const frac = degree(x.d) === 0 && x.d[0] === 1n ? show(x.n) : `(${show(x.n, 80, terms)}) / (${show(x.d, 80, terms)})`;
				return `<tr class="${r.n === 6 ? 'now' : ''}"><th>${r.n}</th><td class="left">${frac}</td><td>${Math.max(0, r.degrees[0])} / ${r.degrees[1]}</td><td>${r.meetsO}</td>${mark(r.offIdentity[0])}${mark(r.offIdentity[1])}<td>${r.sixHeight}</td><td class="${r.sixHeight === r.n * r.n ? 'ok' : 'bad'}">${r.n * r.n} ${r.sixHeight === r.n * r.n ? '✓' : '✗'}</td></tr>`;
			})
			.join('')}</tbody></table>`;
		const at = (n: number): number | undefined => rows[n - 1]?.meetsO;
		note.innerHTML =
			`${valid ? '✓' : '✗'} every nP satisfies the equation of S identically in t. ` +
			(count >= 6
				? `With M = 𝒪(P − O) and L = Hom(t*₆ₚM, M): deg L = (O − P)·(6P) + (P − O)·O = ((6P·O) − (5P·O)) + (0 − O²) = (${at(6)} − ${at(5)}) + (0 + 1) = <b>${at(6)! - at(5)! + 1}</b>, using P·(6P) = (5P·O) and O² = −1. One zero, over a single point of the base.`
				: 'Show six rows to see the degree computation of Lemma 2.1.');
	}
	slider(fig.controls, 'rows', { min: 3, max: 9, step: 1, value: 7 }, draw);
	draw(7);
}
