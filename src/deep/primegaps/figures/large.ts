import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { isPrimeSmall, largePrimeStage, mulberry32, primesUpTo, rankinStages, type RankinStages, type Strategy } from '../math';
import { axes, fmtInt, legend, polyline, svgIn } from '../plot';

const XS = [1000, 2000, 5000];
const WS = [2, 3, 5, 7];
const STRATS: [Strategy | 'zero', string, string][] = [
	['zero', 'class 0', ink.muted],
	['uniform', 'uniform random class', ink.red],
	['occupied', 'random class with ≥ 1 survivor', ink.blue],
	['richest', 'a class with the most survivors', ink.gold],
];

// Figure 6: the last stage. After the zeros and the greedy medium primes,
// each prime in (x/2, x] chooses one class. A class mod p meets [1, y] in at
// most ⌈y/p⌉ ≤ 2y/x numbers, so the whole game is to hit classes that hold
// several survivors. Curves: survivors left as the large primes are used.
export function largeFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'The large primes: choose classes that hold several survivors',
		`The survivors of Figure 5's first two stages, computed explicitly on ${tex`[1, y]`} (zeros for ${tex`p \le w`} and ${tex`z < p \le x/2`}, then each prime in ${tex`(w, z]`} greedily). Each prime ${tex`p \in (x/2, x]`} now picks one class. A class mod ${tex`p`} contains at most ${tex`\lceil y/p \rceil`} numbers of ${tex`[1, y]`}, so there are about ${tex`p`} classes and only a handful of survivors per prime. <b>Class 0</b> kills only ${tex`p`} itself, the old mop-up. A <b>uniform random</b> class almost always holds nothing. Choosing among classes that hold survivors does better, and taking a class with the <i>most</i> survivors does best. That last choice is what Maynard's sieve weights make possible for the primes in a real construction, where nobody can list the survivors: they produce many residue classes ${tex`q \bmod p`} for which ${tex`q + h_1 p, \dots, q + h_r p`} contains many primes. The curves show survivors remaining as the large primes are spent; the readout counts how many fresh primes ${tex`> x`} would still be needed.`,
	);
	// Narrow screens: legend under the plot so the labels keep their size
	const narrow = host.clientWidth < 640;
	const W = narrow ? 520 : 980, H = narrow ? 420 : 330;
	const svg = svgIn(fig.body, W, H, 'Survivors remaining as the large primes choose classes');
	let x = 2000, kappa = 4, w = 2, zFrac = 1, seed = 1;
	let stages: RankinStages | null = null;
	const out = readout(fig.controls);

	function draw(): void {
		const y = Math.round(kappa * x);
		const zPrimes = primesUpTo(Math.floor(x / 2)).filter((p) => p > w);
		const z = zPrimes[Math.max(0, Math.round(zFrac * (zPrimes.length - 1)))];
		if (!stages || stages.x !== x || stages.y !== y || stages.w !== w || stages.z !== z) stages = rankinStages(x, y, w, z, isPrimeSmall);
		const s = stages;
		svg.replaceChildren();
		const n0 = s.stage2.length;
		const ymax = Math.max(10, Math.ceil(n0 / 50) * 50);
		const a = axes(svg, { l: 52, t: 26, w: narrow ? W - 72 : W - 300, h: narrow ? H - 150 : H - 66 }, [0, s.large.length], [0, ymax], {
			xticks: Array.from({ length: 6 }, (_, i) => Math.round((i * s.large.length) / 5)),
			yticks: Array.from({ length: 6 }, (_, i) => Math.round((i * ymax) / 5)),
			xlabel: `large primes used (of ${s.large.length} in (x/2, x])`,
			ylabel: 'survivors',
		});
		const finals: string[] = [];
		for (const [id, label, color] of STRATS) {
			let curve: number[], left: number[];
			if (id === 'zero') {
				left = s.stage2.slice();
				curve = [left.length];
				for (const p of s.large) {
					left = left.filter((n) => n !== p);
					curve.push(left.length);
				}
			} else {
				const r = largePrimeStage(s.stage2, s.large, id, mulberry32(seed * 7919 + id.length));
				curve = r.curve;
				left = r.left;
			}
			polyline(a, curve.map((v, i) => [i, v]), { stroke: color, 'stroke-width': 2 });
			const pr = left.filter(isPrimeSmall).length;
			finals.push(`${label}: ${left.length} left (${pr} primes, ${left.length - pr} composites)`);
		}
		legend(svg, narrow ? 60 : W - 236, narrow ? H - 76 : 44, STRATS.map(([, label, color]) => [label, color]), 11.5);
		const comp = s.stage2.filter((n) => !isPrimeSmall(n)).length;
		out.textContent = `x = ${fmtInt(x)}, y = ${fmtInt(y)}, w = ${w}, z = ${z}. Survivors before this stage: ${n0} (${n0 - comp} primes, ${comp} composites or 1). After the large primes: ${finals.join('; ')}. Each leftover needs its own prime > x.`;
	}

	select(fig.controls, 'x', XS.map((v) => `x = ${fmtInt(v)}`), (i) => {
		x = XS[i];
		draw();
	}).selectedIndex = 1;
	select(fig.controls, 'w', WS.map(String), (i) => {
		w = WS[i];
		draw();
	});
	slider(fig.controls, 'y / x', { min: 2, max: 4, step: 0.25, value: kappa, format: (v) => v.toFixed(2) }, (v) => {
		kappa = v;
		draw();
	});
	slider(fig.controls, 'z (fraction of primes ≤ x/2)', { min: 0, max: 1, step: 0.05, value: zFrac, format: (v) => v.toFixed(2) }, (v) => {
		zFrac = v;
		draw();
	});
	button(fig.controls, 'New random choices', () => {
		seed++;
		draw();
	});
	fig.controls.appendChild(out);
	draw();
}
