import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { babs, bgcd, frey, valuation, type Frey } from '../math';

const PS = [5, 7, 11, 13];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => String(n).split('').map((d) => SUP[Number(d)]).join('');

// A long integer as its leading digits and length
function big(n: bigint): string {
	const s = babs(n).toString();
	const sign = n < 0n ? '−' : '';
	return s.length <= 22 ? sign + babs(n).toLocaleString('en') : `${sign}${s[0]}.${s.slice(1, 5)}·10${sup(s.length - 1)} (${s.length} digits)`;
}
const factored = (rows: Frey['rows']): string => rows.map((r) => `${r.l}${r.v > 1 ? sup(r.v) : ''}`).join(' · ');

// Figure 3: the Frey curve of a^p + b^p = C. The integral model, its exact
// discriminant and c₄, semistability, and the prime-by-prime test that
// decides which primes Ribet's theorem removes from the level.
export function freyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'The Frey curve of a near miss',
		`Choose coprime ${tex`a`} (odd) and ${tex`b`} (even) and a prime ${tex`p \ge 5`}, and put ${tex`C = a^p + b^p`}. If ${tex`C`} were a ${tex`p`}-th power this would be a counterexample to Fermat; it never is, so the figure shows the curve a counterexample would produce, computed from the near miss. After normalising so that ${tex`A \equiv -1 \pmod 4`} and ${tex`32 \mid B`}, the curve ${tex`y^2 = x(x - A)(x + B)`} has the integral model in the left panel, with discriminant exactly ${tex`(ABC)^2/2^8`} and ${tex`\gcd(c_4, \Delta) = 1`}: semistable at every prime. The table applies the criterion behind Ribet's theorem: the mod-${tex`p`} picture of the curve is unramified at ${tex`\ell`} exactly when ${tex`p`} divides the exponent of ${tex`\ell`} in ${tex`\Delta`}. For a genuine solution every odd exponent is ${tex`2p\,v_\ell(abc)`}, so every odd prime goes and the level collapses to 2. Here only the primes of ${tex`C`} can stay, and they stay because ${tex`C`} is not a ${tex`p`}-th power.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'The curve');
	const right = panel(grid, 'Level lowering, prime by prime');
	const info = document.createElement('div');
	info.className = 'flt-eqs';
	left.appendChild(info);
	const svg = el('svg', { viewBox: '0 0 500 200', role: 'img', 'aria-label': 'Real points of the Frey curve, rescaled' }, left);
	const table = document.createElement('div');
	table.className = 'study-table';
	right.appendChild(table);
	const verdict = document.createElement('div');
	verdict.className = 'flt-verdict';
	right.appendChild(verdict);

	let a = 3, b = 2, p = 5;
	const out = readout(fig.controls);

	function plot(f: Frey): void {
		svg.replaceChildren();
		const s = Number(babs(f.A) > babs(f.B) ? babs(f.A) > babs(f.C) ? babs(f.A) : babs(f.C) : babs(f.B) > babs(f.C) ? babs(f.B) : babs(f.C));
		const roots = [0, Number(f.A) / s, -Number(f.B) / s].sort((x, y) => x - y);
		const g = (x: number): number => (x - roots[0]) * (x - roots[1]) * (x - roots[2]);
		const x0 = roots[0] - 0.25, x1 = roots[2] + 0.55;
		let ymax = 0;
		for (let x = x0; x <= x1; x += 0.005) ymax = Math.max(ymax, Math.sqrt(Math.max(0, g(x))));
		const X = (x: number): number => 20 + ((x - x0) / (x1 - x0)) * 460;
		const Y = (y: number): number => 100 - (y / ymax) * 88;
		el('line', { x1: 20, x2: 480, y1: 100, y2: 100, stroke: ink.line }, svg);
		const branch = (lo: number, hi: number, closed: boolean): string => {
			const up: string[] = [], dn: string[] = [];
			for (let i = 0; i <= 200; i++) {
				const t = closed ? (1 - Math.cos((Math.PI * i) / 200)) / 2 : (1 - Math.cos((Math.PI * i) / 400));
				const x = lo + (hi - lo) * t;
				const y = Math.sqrt(Math.max(0, g(x)));
				up.push(`${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
				dn.unshift(`${X(x).toFixed(1)},${Y(-y).toFixed(1)}`);
			}
			return closed ? `M${up.join('L')}L${dn.join('L')}Z` : `M${dn.join('L')}L${up.join('L')}`;
		};
		el('path', { d: branch(roots[0], roots[1], true), fill: 'none', stroke: ink.blue, 'stroke-width': 1.8 }, svg);
		el('path', { d: branch(roots[2], x1, false), fill: 'none', stroke: ink.blue, 'stroke-width': 1.8 }, svg);
		const names = new Map<number, string>([[0, '0'], [Number(f.A) / s, 'A'], [-Number(f.B) / s, '−B']]);
		for (const r of roots) {
			el('circle', { cx: X(r), cy: 100, r: 3.5, fill: ink.gold }, svg);
			text(svg, X(r) + (r === roots[2] ? 8 : -6), 116, names.get(r) ?? '', { 'font-size': 12, 'text-anchor': r === roots[2] ? 'start' : 'end', fill: ink.gold });
		}
		text(svg, 480, 194, 'real points of y² = x(x − A)(x + B), rescaled', { 'font-size': 10, 'text-anchor': 'end', fill: ink.muted });
	}

	function draw(): void {
		if (bgcd(BigInt(a), BigInt(b)) !== 1n) {
			info.innerHTML = `<p class="flt-dim">a = ${a} and b = ${b} share a factor; a primitive solution has gcd(a, b) = 1.</p>`;
			table.innerHTML = '';
			verdict.innerHTML = '';
			svg.replaceChildren();
			out.textContent = '';
			return;
		}
		const f = frey(BigInt(a), BigInt(b), p);
		const [, a2, , a4] = f.model;
		const swapped = f.A !== BigInt(a) ** BigInt(p);
		const P = BigInt(p);
		info.innerHTML = `
			<p><span class="flt-k">near miss</span>${a}${sup(p)} + ${b}${sup(p)} = ${big(BigInt(a) ** P + BigInt(b) ** P)}; between ${f.cRoot}${sup(p)} and ${f.cRoot + 1n}${sup(p)}, ${f.isPower ? '<b class="bad">a p-th power!</b>' : 'not a p-th power'}</p>
			<p><span class="flt-k">A, B, C</span>${swapped ? `a${sup(p)} ≡ 1 (mod 4), so A = −(a${sup(p)} + b${sup(p)}) and C = −a${sup(p)}` : `A = a${sup(p)} ≡ 3 (mod 4), B = b${sup(p)}, C = A + B`}</p>
			<p><span class="flt-k">model</span>y² + xy = x³ + a₂x² + a₄x</p>
			<p><span class="flt-k"></span>a₂ = (B − A − 1)/4 = ${big(a2)}<br><span class="flt-k"></span>a₄ = −AB/16 = ${big(a4)}</p>
			<p><span class="flt-k">Δ</span>${big(f.inv.disc)} = ${factored(f.rows)}</p>
			<p><span class="flt-k">check</span>2⁸·Δ = (ABC)² ${f.inv.disc * 256n === (f.A * f.B * f.C) ** 2n ? '<b class="ok">✓</b>' : '<b class="bad">✗</b>'} &nbsp; Legendre form: 16(ABC)² ${f.legendreDisc === 16n * (f.A * f.B * f.C) ** 2n ? '<b class="ok">✓</b>' : '<b class="bad">✗</b>'}</p>
			<p><span class="flt-k">c₄</span>A² + AB + B² = ${big(f.inv.c4)}; gcd(c₄, Δ) = ${bgcd(f.inv.c4, f.inv.disc)} ${f.semistable ? '<b class="ok">semistable</b>' : '<b class="bad">not semistable</b>'}</p>
			<p><span class="flt-k">conductor</span>N = rad(ABC) = ${f.conductor.toLocaleString('en')}</p>`;
		const rows = f.rows.map((r) => {
			const inA = f.a % r.l === 0n || f.b % r.l === 0n;
			const genuine = r.l === 2n ? `2p·v₂(b) − 8 = ${2 * p * valuation(f.b, 2n) - 8}` : inA ? `2p·${valuation(f.a * f.b, r.l)} = ${r.v}` : `2p·v(c)`;
			const status = r.removable ? '<td class="ok">removed</td>' : r.l === 2n ? '<td class="flt-gold">stays</td>' : '<td class="bad">stays</td>';
			return `<tr><td>${r.l}</td><td>${r.divides}</td><td>${r.v}</td><td>${r.v % p === 0 ? '✓' : '✗'}</td>${status}<td class="flt-dim">${genuine}</td></tr>`;
		}).join('');
		table.innerHTML = `<table class="flt-table"><thead><tr><th>ℓ</th><th>divides</th><th>v<sub>ℓ</sub>(Δ)</th><th>${p} | v</th><th>Ribet</th><th>for a genuine solution</th></tr></thead><tbody>${rows}</tbody></table>`;
		verdict.innerHTML = `<p>Level after lowering: <b>${f.serreLevel.toLocaleString('en')}</b> (from ${f.conductor.toLocaleString('en')}).</p><p class="flt-dim">For a genuine solution the same table would end at level <b class="flt-gold">2</b>, and weight-2 cusp forms of level 2 do not exist (section 6).</p>`;
		plot(f);
		out.textContent = `Szpiro ratio log|Δ| / log N = ${f.szpiro.toFixed(2)}. For a genuine solution it would be at least about 2p = ${2 * p}; Szpiro’s conjecture (open) predicts at most 6 + ε for all but finitely many curves.`;
	}

	slider(fig.controls, 'a', { min: 1, max: 31, step: 2, value: a }, (v) => {
		a = v;
		draw();
	});
	slider(fig.controls, 'b', { min: 2, max: 30, step: 2, value: b }, (v) => {
		b = v;
		draw();
	});
	select(fig.controls, 'p', PS.map(String), (i) => {
		p = PS[i];
		draw();
	});
	draw();
}
