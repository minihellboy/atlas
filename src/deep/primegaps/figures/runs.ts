import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { factorial, KNOWN_RECORDS, MR_PROVEN_BELOW, primesUpTo, primeNeighbours, primorial } from '../math';
import { fmtInt, svgIn } from '../plot';

// Figure 2: the two classical runs of composites, n! + 2, …, n! + n and
// P(x) + 2, …, P(x) + x, each number with the small prime that divides it;
// the true primes around the run (Miller–Rabin), the run length against
// log X, and where a gap that long first occurs
export function runsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Runs of composites you can write down',
		`Top row: the run ${tex`M + 2, \dots, M + m`}, where ${tex`M = m!`} or ${tex`M = P(m) = \prod_{p \le m} p`}; each cell shows a prime ${tex`p \le m`} dividing ${tex`M + k`}, because ${tex`p`} divides both ${tex`k`} and ${tex`M`}. The strip extends to the true primes on either side (found by Miller–Rabin; a proof below ${tex`3.3 \cdot 10^{24}`}, a probable-prime test above). The run has length about ${tex`m`}, while ${tex`\log m! \approx m \log m`} and ${tex`\log P(m) \approx m`}: the factorial run is only ${tex`\log X / \log\log X`} long, shorter than the average gap, and the primorial run is about ${tex`\log X`}, the average. Gaps that long occur at far smaller numbers, as the last readout shows. Every improvement on this page starts from the primorial version.`,
	);
	const body = document.createElement('div');
	body.className = 'pg-scroll';
	fig.body.appendChild(body);
	const W = 980, H = 150;
	const svg = svgIn(body, W, H, 'A run of consecutive composites with their prime divisors');
	svg.style.minWidth = '640px';
	let mode = 0, m = 12;
	const out = readout(fig.controls);

	function draw(): void {
		svg.replaceChildren();
		const M = mode === 0 ? factorial(m) : primorial(m);
		const { below, above } = primeNeighbours(M + 2n);
		const runLen = m - 1;
		const logX = Number(M.toString().length) * Math.LN10 + Math.log(Number('0.' + M.toString().slice(0, 15)));
		const span = Number(above - below);
		const cells = Math.min(span + 1, 90);
		// centre the window on the run if the gap is wider than the window
		const runStart = M + 2n;
		const off = span + 1 > cells ? Number(runStart - below) - Math.floor((cells - runLen) / 2) : 0;
		const start = below + BigInt(Math.max(0, off));
		const cw = (W - 20) / cells;
		const ps = primesUpTo(Math.max(2, m));
		for (let i = 0; i < cells; i++) {
			const v = start + BigInt(i);
			const k = v - M;
			const inRun = k >= 2n && k <= BigInt(m);
			const isP = v === below || v === above;
			const x = 10 + i * cw;
			el('rect', { x: x + 0.5, y: 34, width: cw - 1, height: 40, rx: 2, fill: isP ? '#3a2f12' : inRun ? '#1b2a3a' : '#17171f', stroke: isP ? ink.gold : inRun ? ink.blue : ink.line }, svg);
			if (isP) text(svg, x + cw / 2, 58, 'p', { 'font-size': 12, 'text-anchor': 'middle', fill: ink.gold });
			else if (inRun && cw > 9) {
				const f = ps.find((p) => k % BigInt(p) === 0n)!;
				text(svg, x + cw / 2, 58, String(f), { 'font-size': cw > 16 ? 11 : 8, 'text-anchor': 'middle', fill: ink.blue });
			}
		}
		text(svg, 10, 22, `M = ${mode === 0 ? `${m}!` : `P(${m})`} = ${M.toString().length > 40 ? M.toString().slice(0, 18) + '…' + M.toString().slice(-6) + ` (${M.toString().length} digits)` : fmtInt(M)}`, { 'font-size': 13, fill: ink.text });
		text(svg, 10, 96, below > M ? `previous prime M + ${below - M}` : `previous prime M − ${fmtInt(M - below)}`, { 'font-size': 12, fill: ink.gold });
		text(svg, W - 10, 96, `next prime M + ${fmtInt(above - M)}`, { 'font-size': 12, fill: ink.gold, 'text-anchor': 'end' });
		if (span + 1 > cells) text(svg, W / 2, 96, `window of ${cells} around the run; full gap ${span}`, { 'font-size': 12, fill: ink.muted, 'text-anchor': 'middle' });
		text(svg, 10, 124, `run M+2 … M+${m}: ${runLen} composites, each divisible by a prime ≤ ${m}`, { 'font-size': 12, fill: ink.blue });
		const first = KNOWN_RECORDS.find(([, g]) => g >= runLen);
		const firstTrue = KNOWN_RECORDS.find(([, g]) => g >= span);
		const proven = above < MR_PROVEN_BELOW;
		out.textContent = `run length ${runLen}; log X ≈ ${logX.toFixed(1)}; run / log X = ${(runLen / logX).toFixed(2)}. True gap around the run: ${span} (${(span / logX).toFixed(2)} × log X)${proven ? '' : ', endpoints probable primes'}. A gap ≥ ${runLen} first occurs after ${first ? fmtInt(first[0]) : 'beyond 1.3·10⁹'}${firstTrue ? `; a gap ≥ ${span} first occurs after ${fmtInt(firstTrue[0])}` : ''}.`;
	}
	select(fig.controls, 'Run', ['m! + 2, …, m! + m', 'P(m) + 2, …, P(m) + m'], (i) => {
		mode = i;
		draw();
	});
	slider(fig.controls, 'm', { min: 3, max: 40, step: 1, value: m }, (v) => {
		m = v;
		draw();
	});
	fig.controls.appendChild(out);
	draw();
}
