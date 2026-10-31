import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { descentChain, gcd, isqrt, isSquare, tallyTriples } from '../math';

const M = 100; // grid shows every primitive triple with m ≤ M
const W = 500, H = 340, X0 = 40, Y0 = 12, PW = 444, PH = 290;

const PRESETS: [string, number, number][] = [
	['(5, 4): the 3-4-5 triangle', 5, 4],
	['(17, 8): fails only at m', 17, 8],
	['(25, 24): fails only at s', 25, 24],
	['(97, 72): fails only at m', 97, 72],
	['(41, 40): fails at r and at m', 41, 40],
	['(8, 3): odd leg not a square', 8, 3],
];

const sq = (v: bigint): string => (isSquare(v) ? `${v} = ${isqrt(v)}²` : `${v}, not a square`);
const mark = (ok: boolean): string => `<b class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</b>`;

// Figure 1: Fermat's descent for x⁴ + y⁴ = z², run on Euclid's parameters.
// Left: every primitive Pythagorean triple with m ≤ 100, marked by which legs
// are squares. Right: the chain of forced squares for the chosen (m, n).
export function descentFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Fermat’s descent: a solution would force a smaller one',
		`A solution of ${tex`x^4 + y^4 = z^2`} is a Pythagorean triple ${tex`(x^2, y^2, z)`} whose two legs are both squares. Every primitive triple is ${tex`(m^2 - n^2,\ 2mn,\ m^2 + n^2)`} for coprime ${tex`m > n`} of opposite parity, one dot per triple on the left. Gold dots have a square odd leg, blue dots a square even leg, green rings a square hypotenuse. No dot is both gold and blue, and the right panel shows why: the conditions force ${tex`r`}, ${tex`s`} and ${tex`r^2 + s^2`} to be squares, which is a new solution with ${tex`w \le \sqrt{m} < z`}. Pick a triple to see the chain of forced squares and where it breaks. All arithmetic is exact (BigInt).`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, `Primitive triples, m ≤ ${M}`);
	const right = panel(grid, 'The forced squares');

	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Primitive Pythagorean triples by Euclid parameters' }, left);
	const X = (m: number): number => X0 + ((m - 1) / M) * PW;
	const Y = (n: number): number => Y0 + PH - (n / M) * PH;
	for (const t of [20, 40, 60, 80, 100]) {
		el('line', { x1: X(t), x2: X(t), y1: Y0, y2: Y0 + PH, stroke: ink.line }, svg);
		el('line', { x1: X0, x2: X0 + PW, y1: Y(t), y2: Y(t), stroke: ink.line }, svg);
		text(svg, X(t), Y0 + PH + 16, String(t), { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });
		text(svg, X0 - 6, Y(t) + 4, String(t), { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
	}
	text(svg, X0 + PW / 2, Y0 + PH + 34, 'm', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, 12, Y0 + PH / 2, 'n', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	const dots = el('g', {}, svg);
	const isSq = (k: number): boolean => Math.round(Math.sqrt(k)) ** 2 === k;
	for (let m = 2; m <= M; m++)
		for (let n = 1 + (m % 2); n < m; n += 2) {
			if (gcd(m, n) !== 1) continue;
			const a = isSq(m * m - n * n), b = isSq(2 * m * n), c = isSq(m * m + n * n);
			const fill = a ? ink.gold : b ? ink.blue : '#4a4a5a';
			el('circle', { cx: X(m), cy: Y(n), r: a || b ? 3 : 1.6, fill }, dots);
			if (c) el('circle', { cx: X(m), cy: Y(n), r: 5, fill: 'none', stroke: ink.green, 'stroke-width': 1.2 }, dots);
		}
	const ring = el('circle', { r: 7, fill: 'none', stroke: ink.text, 'stroke-width': 1.6 }, svg);
	const legend = el('g', {}, svg);
	const leg: [string, string][] = [[ink.gold, 'odd leg square'], [ink.blue, 'even leg square']];
	leg.forEach(([c, s], i) => {
		el('circle', { cx: X0 + 12, cy: Y0 + 12 + i * 17, r: 4, fill: c }, legend);
		text(legend, X0 + 22, Y0 + 16 + i * 17, s, { 'font-size': 11, fill: ink.text });
	});
	el('circle', { cx: X0 + 12, cy: Y0 + 46, r: 5, fill: 'none', stroke: ink.green }, legend);
	text(legend, X0 + 22, Y0 + 50, 'hypotenuse square', { 'font-size': 11, fill: ink.text });

	const chainBox = document.createElement('div');
	chainBox.className = 'flt-chain';
	right.appendChild(chainBox);

	let m = 17, n = 8;
	const out = readout(fig.controls);
	const tally = tallyTriples(1500);

	function draw(): void {
		ring.setAttribute('cx', String(X(m)));
		ring.setAttribute('cy', String(Y(n)));
		ring.style.display = m <= M ? '' : 'none';
		if (gcd(m, n) !== 1 || (m - n) % 2 === 0) {
			chainBox.innerHTML = `<p class="flt-dim">(m, n) = (${m}, ${n}) is not a valid choice: m and n must be coprime and of opposite parity.</p>`;
			return;
		}
		const c = descentChain(BigInt(m), BigInt(n));
		const [Xl, Yl, Z] = c.triple;
		const rows: string[] = [];
		rows.push(`<p><span class="flt-step">Start</span>(m, n) = (${m}, ${n}) gives the triple (${Xl}, ${Yl}, ${Z}). A solution would need it to be (x², y², z).</p>`);
		rows.push(`<p><span class="flt-step">1</span>${mark(c.checks[0].ok)} x² = m² − n² = ${sq(Xl)}</p>`);
		if (c.rs) {
			const [r, s] = c.rs;
			const x = isqrt(Xl);
			rows.push(`<p><span class="flt-step">2</span>Then (x, n, m) = (${x}, ${n}, ${m}) is itself a primitive triple, so n = 2rs and m = r² + s² with (r, s) = (${r}, ${s}).</p>`);
			rows.push(`<p><span class="flt-step">3</span>y² = 2mn = 4·r·s·(r² + s²), three pairwise coprime factors, so each must be a square:</p>`);
			rows.push(`<p class="flt-sub">${mark(c.checks[1].ok)} r = ${sq(r)}<br>${mark(c.checks[2].ok)} s = ${sq(s)}<br>${mark(c.checks[3].ok)} m = r² + s² = ${sq(BigInt(m))}</p>`);
		} else rows.push(`<p class="flt-sub flt-dim">Step 1 fails, so the chain stops: this triple is not (x², y², z) for any x.</p>`);
		const last = c.checks[c.checks.length - 1];
		rows.push(`<p><span class="flt-step">Check</span>${mark(last.ok)} y² = 2mn = ${sq(Yl)}</p>`);
		if (c.smaller) {
			const [u, v, w] = c.smaller;
			rows.push(`<p class="ok">Every check passed: (u, v, w) = (${u}, ${v}, ${w}) with u⁴ + v⁴ = w² and w &lt; z.</p>`);
		} else {
			const passed = c.checks.filter((k) => k.ok).length;
			rows.push(`<p class="flt-dim">${passed} of ${c.checks.length} conditions hold. If all did, (u, v, w) = (√r, √s, √m) would solve u⁴ + v⁴ = w² with w ≤ √m &lt; z, and repeating forever would give an infinite decreasing sequence of positive integers.</p>`);
		}
		chainBox.innerHTML = rows.join('');
	}

	const presetSel = select(fig.controls, 'Example', PRESETS.map((p) => p[0]), (i) => {
		[, m, n] = PRESETS[i];
		mSlider.value = String(m);
		nSlider.value = String(n);
		mSlider.dispatchEvent(new Event('sync'));
		draw();
	});
	presetSel.selectedIndex = 1;
	const mSlider = slider(fig.controls, 'm', { min: 2, max: 200, step: 1, value: m }, (v) => {
		m = v;
		if (n >= m) {
			n = m - 1;
			nSlider.value = String(n);
			nSlider.nextElementSibling!.textContent = String(n);
		}
		draw();
	});
	const nSlider = slider(fig.controls, 'n', { min: 1, max: 199, step: 1, value: n }, (v) => {
		n = Math.min(v, m - 1);
		draw();
	});
	mSlider.addEventListener('sync', () => {
		mSlider.nextElementSibling!.textContent = String(m);
		nSlider.nextElementSibling!.textContent = String(n);
	});
	svg.addEventListener('click', (ev) => {
		const pt = svg.createSVGPoint();
		pt.x = ev.clientX;
		pt.y = ev.clientY;
		const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
		let best = Infinity;
		for (let mm = 2; mm <= M; mm++)
			for (let nn = 1 + (mm % 2); nn < mm; nn += 2) {
				if (gcd(mm, nn) !== 1) continue;
				const d = (X(mm) - p.x) ** 2 + (Y(nn) - p.y) ** 2;
				if (d < best) {
					best = d;
					m = mm;
					n = nn;
				}
			}
		mSlider.value = String(m);
		nSlider.value = String(n);
		mSlider.dispatchEvent(new Event('sync'));
		draw();
	});
	out.textContent = `Exhaustive count, m ≤ 1500: ${tally.triples.toLocaleString('en')} primitive triples; odd leg a square in ${tally.oddSquare}, even leg a square in ${tally.evenSquare}, hypotenuse a square in ${tally.hypSquare}; both legs squares in ${tally.both}.`;
	draw();
}
