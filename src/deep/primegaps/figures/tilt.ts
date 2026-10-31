import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { ink, studyFigure } from '../../study';
import { mulberry32, primesUpTo, tiltBeta, tiltF, tiltedA, tiltedDraw } from '../math';
import { axes, curve, fmtInt, legend, svgIn } from '../plot';

// Figure 7: the first 2026 idea, the tilted residue law, on [X, 2X] with
// X = 30 000. After 0 mod p for p ≤ w, the survivors are the primes and the
// composites with all prime factors in (w, X/2]. Each prime in (w, X/2]
// then takes class 0 with probability 1 − (p − 1)β_p and each other class
// with probability β_p, where β/(1 − β) = f(p)/(p − 1) and f(p) = p^{−t/log X}.
// Exact law: n survives with probability A · ∏_{p | n} f(p). Curves: the
// exact expected survivors; dots: a Monte Carlo run of the actual sieve.
export function tiltFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'The tilted sieve: bias every class choice towards 0',
		`The interval is ${tex`[X, 2X]`} with ${tex`X = 30\,000`}. Classes ${tex`0 \bmod p`} for ${tex`p \le w = 11`} leave the primes and the composites whose prime factors all lie in ${tex`(w, X/2]`}. Every prime ${tex`w < p \le X/2`} then picks ${tex`a_p = 0`} with probability ${tex`1 - (p-1)\beta_p`} and each nonzero class with probability ${tex`\beta_p`}, where ${tex`\beta_p/(1-\beta_p) = f(p)/(p-1)`} and ${tex`f(p) = p^{-t/\log X}`}. A number ${tex`n`} survives ${tex`p`} with probability ${tex`(p-1)\beta_p`} if ${tex`p \mid n`} (class 0 must be avoided) and ${tex`1 - \beta_p`} otherwise, so exactly ${tex`\Pr[n \text{ survives}] = A \prod_{p \mid n} f(p)`} with ${tex`A = \prod_p (1 - \beta_p)`}. At ${tex`t = 0`} the choice is uniform and primes and composites survive equally. As ${tex`t`} grows, composites (whose ${tex`f(n) \approx e^{-t}`}) are suppressed relative to primes, while ${tex`A`}, the survival rate of a prime, grows. Curves: exact expectations. Dots: the mean over random runs of the actual sieve, which should sit on the curves.`,
	);
	const narrow = host.clientWidth < 640;
	const W = narrow ? 520 : 980, H = narrow ? 410 : 330;
	const svg = svgIn(fig.body, W, H, 'Expected surviving primes and composites against the tilt t');
	const X = 30000, w = 11, L = Math.log(X);
	const primes = primesUpTo(X / 2).filter((p) => p > w);
	const spf = new Uint32Array(2 * X + 1);
	for (let p = 2; p <= 2 * X; p++) {
		if (spf[p]) continue;
		for (let m = p; m <= 2 * X; m += p) if (!spf[m]) spf[m] = p;
	}
	const P: number[] = [], C: number[] = [];
	const radLog: number[] = []; // log rad(n) for each composite
	for (let n = X; n <= 2 * X; n++) {
		if (spf[n] <= w) continue;
		if (spf[n] === n) P.push(n);
		else {
			C.push(n);
			let m = n, last = 0, s = 0;
			while (m > 1) {
				const p = spf[m];
				if (p !== last) s += Math.log(p);
				last = p;
				m /= p;
			}
			radLog.push(s);
		}
	}
	const expected = (t: number): { A: number; eP: number; eC: number } => {
		const A = tiltedA(primes, t, L);
		let sf = 0;
		for (const r of radLog) sf += Math.exp((-t / L) * r);
		return { A, eP: A * P.length, eC: A * sf };
	};
	let t = 3, trials = 200, seed = 1;
	let mc: { p: number; c: number; t: number } | null = null;
	const out = readout(fig.controls);

	function simulate(): void {
		const rng = mulberry32(seed);
		const stamp = new Int32Array(X + 1).fill(-1);
		let sp = 0, sc = 0;
		for (let k = 0; k < trials; k++) {
			const cls = tiltedDraw(primes, t, L, rng);
			primes.forEach((p, i) => {
				const a = cls[i];
				// first n ≥ X with n ≡ a (mod p)
				let n = X + ((((a - X) % p) + p) % p);
				for (; n <= 2 * X; n += p) stamp[n - X] = k;
			});
			for (const n of P) if (stamp[n - X] !== k) sp++;
			for (const n of C) if (stamp[n - X] !== k) sc++;
		}
		mc = { p: sp / trials, c: sc / trials, t };
	}

	function draw(): void {
		svg.replaceChildren();
		const a = axes(svg, { l: 56, t: 24, w: narrow ? W - 76 : W - 330, h: narrow ? H - 140 : H - 64 }, [0, 10], [0.1, 1e4], {
			ylog: true,
			xticks: [0, 2, 4, 6, 8, 10],
			yticks: [0.1, 1, 10, 100, 1000, 1e4],
			yfmt: (v) => (v < 1 ? '0.1' : fmtInt(v)),
			xlabel: 't (tilt)',
			ylabel: 'expected survivors in [X, 2X]',
		});
		curve(a, (s) => expected(s).eP, 0, 10, { stroke: ink.blue, 'stroke-width': 2 }, false, 80);
		curve(a, (s) => expected(s).eC, 0, 10, { stroke: ink.red, 'stroke-width': 2 }, false, 80);
		el('line', { x1: a.X(t), x2: a.X(t), y1: a.box.t, y2: a.box.t + a.box.h, stroke: ink.text, 'stroke-opacity': 0.35 }, a.g);
		if (mc && mc.t === t) {
			if (mc.p > 0) el('circle', { cx: a.X(t), cy: a.Y(mc.p), r: 5, fill: 'none', stroke: ink.blue, 'stroke-width': 2 }, a.g);
			if (mc.c > 0) el('circle', { cx: a.X(t), cy: a.Y(mc.c), r: 5, fill: 'none', stroke: ink.red, 'stroke-width': 2 }, a.g);
		}
		legend(svg, narrow ? 60 : W - 260, narrow ? H - 64 : 44, [
			[`primes (${fmtInt(P.length)} at the start)`, ink.blue],
			[`composites (${fmtInt(C.length)} at the start)`, ink.red],
			['○ mean of random runs', ink.text],
		], 11.5);
		const e = expected(t);
		const p0 = primes[0];
		out.textContent = `t = ${t.toFixed(2)}: A = ${e.A.toPrecision(3)} (a prime survives with this probability); expected survivors ${e.eP.toFixed(1)} primes, ${e.eC.toFixed(1)} composites. ${mc && mc.t === t ? `Mean of ${trials} runs: ${mc.p.toFixed(1)} primes, ${mc.c.toFixed(1)} composites.` : ''} At p = ${p0}: P(a_p = 0) = ${(1 - (p0 - 1) * tiltBeta(p0, tiltF(p0, t, L))).toFixed(3)}.`;
	}

	let timer = 0;
	slider(fig.controls, 't', { min: 0, max: 10, step: 0.25, value: t, format: (v) => v.toFixed(2) }, (v) => {
		t = v;
		draw();
		clearTimeout(timer);
		timer = window.setTimeout(() => {
			simulate();
			draw();
		}, 120);
	});
	button(fig.controls, 'Run again', () => {
		seed++;
		simulate();
		draw();
	});
	fig.controls.appendChild(out);
	simulate();
	draw();
}
